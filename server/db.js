import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const dataDirectory = path.resolve(process.env.DATA_DIR || './data');
fs.mkdirSync(dataDirectory, { recursive: true });

export const db = new Database(path.join(dataDirectory, 'safehaven.sqlite'));
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('VICTIM', 'DOCTOR', 'ADMIN')),
    display_name TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS victim_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    anonymous_user_id TEXT NOT NULL UNIQUE,
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    baseline_assessment_id INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS onboarding_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    victim_profile_id INTEGER NOT NULL UNIQUE REFERENCES victim_profiles(id) ON DELETE CASCADE,
    question_version TEXT NOT NULL,
    answers_json TEXT NOT NULL,
    indicators_json TEXT NOT NULL,
    baseline_score INTEGER,
    baseline_level TEXT,
    support_profile_json TEXT,
    explanation_json TEXT,
    flags_json TEXT,
    created_at TEXT NOT NULL,
    completed_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS doctor_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    license_number TEXT,
    specialization TEXT,
    verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS verification_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_profile_id INTEGER NOT NULL REFERENCES doctor_profiles(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    stored_path TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    uploaded_at TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    verification_note TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    last_activity_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    questionnaire_version TEXT NOT NULL,
    responses_json TEXT NOT NULL,
    note TEXT,
    journey_stage TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS text_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checkin_id INTEGER NOT NULL UNIQUE REFERENCES checkins(id) ON DELETE CASCADE,
    analysis_version TEXT NOT NULL,
    sentiment_signal TEXT NOT NULL,
    emotion_context_json TEXT NOT NULL,
    concern_indicators_json TEXT NOT NULL,
    explanation TEXT NOT NULL,
    source_text_present INTEGER NOT NULL DEFAULT 0,
    analyzed_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ddis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checkin_id INTEGER NOT NULL UNIQUE REFERENCES checkins(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ddi_score INTEGER NOT NULL,
    ddi_level TEXT NOT NULL,
    contributing_indicators_json TEXT NOT NULL,
    explanation TEXT NOT NULL,
    engine_version TEXT NOT NULL,
    baseline_included INTEGER NOT NULL DEFAULT 0,
    calculated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS case_journeys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    current_stage TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS journey_stage_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    changed_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    case_reference TEXT NOT NULL,
    condition_key TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('MODERATE', 'HIGH')),
    alert_type TEXT NOT NULL,
    title TEXT NOT NULL,
    explanation TEXT NOT NULL,
    factors_json TEXT NOT NULL,
    journey_stage TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')),
    created_at TEXT NOT NULL,
    engine_version TEXT NOT NULL,
    UNIQUE (user_id, condition_key)
  );
  CREATE TABLE IF NOT EXISTS interventions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    related_alert_id INTEGER REFERENCES alerts(id) ON DELETE SET NULL,
    recommendation_type TEXT,
    support_type TEXT NOT NULL,
    status TEXT NOT NULL,
    notes TEXT,
    outcome_summary TEXT,
    follow_up_date TEXT,
    follow_up_status TEXT NOT NULL DEFAULT 'NOT_SCHEDULED',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    victim_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    support_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'DECLINED', 'WITHDRAWN', 'ENDED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (victim_user_id, support_user_id)
  );
  CREATE TABLE IF NOT EXISTS journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

const sessionColumns = db.prepare('PRAGMA table_info(sessions)').all().map((column) => column.name);
if (!sessionColumns.includes('last_activity_at')) db.exec('ALTER TABLE sessions ADD COLUMN last_activity_at TEXT');

const supportAssignmentsSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'support_assignments'").get()?.sql || '';
if (!supportAssignmentsSql.includes("'PENDING'")) {
  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE support_assignments_with_consent (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          victim_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          support_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'DECLINED', 'WITHDRAWN', 'ENDED')),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          UNIQUE (victim_user_id, support_user_id)
        );
        INSERT INTO support_assignments_with_consent (id, victim_user_id, support_user_id, status, created_at, updated_at)
          SELECT id, victim_user_id, support_user_id,
            CASE WHEN status = 'ACTIVE' THEN 'PENDING' ELSE status END,
            created_at, updated_at
          FROM support_assignments;
        DROP TABLE support_assignments;
        ALTER TABLE support_assignments_with_consent RENAME TO support_assignments;
      `);
    })();
  } finally {
    db.pragma('foreign_keys = ON');
  }
  if (db.pragma('foreign_key_check').length > 0) throw new Error('Support assignment consent migration caused foreign-key violations.');
}

const usersTableSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()?.sql || '';
if (!usersTableSql.includes("'ADMIN'")) {
  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE users_with_admin (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('VICTIM', 'DOCTOR', 'ADMIN')),
          display_name TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          onboarding_completed INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO users_with_admin (id, email, password_hash, role, display_name, is_active, onboarding_completed, created_at, updated_at)
          SELECT id, email, password_hash, role, display_name, is_active, onboarding_completed, created_at, updated_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_with_admin RENAME TO users;
      `);
    })();
  } finally {
    db.pragma('foreign_keys = ON');
  }
  const foreignKeyViolations = db.pragma('foreign_key_check');
  if (foreignKeyViolations.length > 0) throw new Error('User role migration caused foreign-key violations.');
}

const interventionColumns = db.prepare('PRAGMA table_info(interventions)').all().map((column) => column.name);
if (!interventionColumns.includes('created_by_user_id')) db.exec('ALTER TABLE interventions ADD COLUMN created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
if (!interventionColumns.includes('updated_by_user_id')) db.exec('ALTER TABLE interventions ADD COLUMN updated_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');

const checkinColumns = db.prepare('PRAGMA table_info(checkins)').all().map((column) => column.name);
if (!checkinColumns.includes('journey_stage')) db.exec('ALTER TABLE checkins ADD COLUMN journey_stage TEXT');

const assessmentColumns = db.prepare('PRAGMA table_info(onboarding_assessments)').all().map((column) => column.name);
const addAssessmentColumn = (name, definition) => {
  if (!assessmentColumns.includes(name)) db.exec(`ALTER TABLE onboarding_assessments ADD COLUMN ${name} ${definition}`);
};
addAssessmentColumn('baseline_score', 'INTEGER');
addAssessmentColumn('baseline_level', 'TEXT');
addAssessmentColumn('support_profile_json', 'TEXT');
addAssessmentColumn('explanation_json', 'TEXT');
addAssessmentColumn('flags_json', 'TEXT');

export const now = () => new Date().toISOString();
