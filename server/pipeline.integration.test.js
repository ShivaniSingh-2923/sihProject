import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { CRISIS_CONTACTS } from '../shared/crisisContacts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4300 + Math.floor(Math.random() * 200);
const baseUrl = `http://localhost:${port}/api`;
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'safehaven-pipeline-'));
const databasePath = path.join(temporaryDirectory, 'safehaven.sqlite');
const uploadDirectory = path.join(temporaryDirectory, 'uploads');

let serverProcess;

const request = async (pathName, options = {}) => {
  const response = await fetch(`${baseUrl}${pathName}`, options);
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
};

const jsonRequest = (pathName, body, token) => request(pathName, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body)
});

const signup = async (role, suffix) => {
  const result = await jsonRequest('/auth/signup', { email: `${role.toLowerCase()}-${suffix}@example.com`, password: 'password123', role });
  assert.equal(result.response.status, 201);
  return result.body;
};

const lowAnswers = {
  wellbeing: 'I am doing okay',
  safety: 'I feel safe',
  stress: 'Manageable',
  daily_activities: 'I am managing them',
  support: 'Not right now'
};

const highAnswers = {
  wellbeing: 'I am finding today very difficult',
  safety: 'I do not feel safe',
  stress: 'Overwhelming',
  daily_activities: 'I am struggling to manage them',
  support: 'Yes, I would like additional support'
};

const submitCheckin = (token, answers, note) => jsonRequest('/victim/checkins', { answers, note }, token);

const waitForServer = (child) => new Promise((resolve, reject) => {
  const onError = (error) => reject(error);
  const onExit = (code, signal) => reject(new Error(`Server exited before becoming ready (code ${code}, signal ${signal}).`));
  const onData = (chunk) => {
    if (chunk.toString().includes(`http://localhost:${port}`)) {
      child.stdout.off('data', onData);
      child.off('error', onError);
      child.off('exit', onExit);
      resolve();
    }
  };
  child.stdout.on('data', onData);
  child.once('error', onError);
  child.once('exit', onExit);
});

test.before(async () => {
  const legacyDatabase = new Database(databasePath);
  legacyDatabase.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('VICTIM', 'DOCTOR')),
      display_name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE support_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      victim_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      support_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ENDED')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (victim_user_id, support_user_id)
    );
  `);
  legacyDatabase.prepare(`
    INSERT INTO users (id, email, password_hash, role, created_at, updated_at)
    VALUES
      (1, 'legacy-victim@example.com', 'legacy-hash', 'VICTIM', '2026-01-01', '2026-01-01'),
      (2, 'legacy-doctor-active@example.com', 'legacy-hash', 'DOCTOR', '2026-01-01', '2026-01-01'),
      (3, 'legacy-doctor-ended@example.com', 'legacy-hash', 'DOCTOR', '2026-01-01', '2026-01-01')
  `).run();
  legacyDatabase.prepare(`
    INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
    VALUES ('legacy-session', 1, '2026-01-01', '2099-01-01')
  `).run();
  legacyDatabase.prepare(`
    INSERT INTO support_assignments (id, victim_user_id, support_user_id, status, created_at, updated_at)
    VALUES
      (1, 1, 2, 'ACTIVE', '2026-01-01', '2026-01-01'),
      (2, 1, 3, 'ENDED', '2026-01-01', '2026-01-01')
  `).run();
  legacyDatabase.close();

  serverProcess = spawn('node', ['server/index.js'], {
    cwd: root,
    env: { ...process.env, GROQ_API_KEY: '', AUTH_LOGIN_RATE_LIMIT: '100', AUTH_SIGNUP_RATE_LIMIT: '100', SESSION_IDLE_TIMEOUT_MINUTES: '10', PATH: `C:\\Program Files\\nodejs;${process.env.PATH || ''}`, PORT: String(port), DATA_DIR: temporaryDirectory, UPLOAD_DIR: uploadDirectory },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await waitForServer(serverProcess);
  const migratedDatabase = new Database(databasePath);
  assert.equal(migratedDatabase.prepare('SELECT role FROM users WHERE id = 1').get().role, 'VICTIM');
  const legacySession = migratedDatabase.prepare('SELECT user_id, last_activity_at, expires_at FROM sessions WHERE token_hash = ?').get('legacy-session');
  assert.equal(legacySession.user_id, 1);
  assert.ok(legacySession.last_activity_at);
  assert.ok(Date.parse(legacySession.expires_at) > Date.now() + 9 * 60 * 1000);
  assert.deepEqual(migratedDatabase.prepare('SELECT status FROM support_assignments ORDER BY id').all().map(({ status }) => status), ['PENDING', 'ENDED']);
  assert.deepEqual(migratedDatabase.pragma('foreign_key_check'), []);
  migratedDatabase.close();
});

test.after(async () => {
  if (serverProcess && serverProcess.exitCode === null) {
    await new Promise((resolve) => {
      serverProcess.once('exit', resolve);
      serverProcess.kill();
    });
  }
  fs.rmSync(temporaryDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('authenticated activity refreshes the idle expiry and expired sessions are rejected', async () => {
  const session = await signup('VICTIM', `idle-session-${Date.now()}`);
  const tokenHash = crypto.createHash('sha256').update(session.token).digest('hex');
  const database = new Database(databasePath);

  const initialExpiry = Date.parse(database.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?').get(tokenHash).expires_at);
  assert.ok(initialExpiry > Date.now() + 9 * 60 * 1000);
  assert.ok(initialExpiry <= Date.now() + 10 * 60 * 1000);

  const nearExpiry = new Date(Date.now() + 30_000).toISOString();
  database.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(nearExpiry, tokenHash);
  const authenticatedRequest = await request('/profile', { headers: { Authorization: `Bearer ${session.token}` } });
  assert.equal(authenticatedRequest.response.status, 200);
  const refreshedExpiry = Date.parse(database.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?').get(tokenHash).expires_at);
  assert.ok(refreshedExpiry > Date.now() + 9 * 60 * 1000);

  const expiredAt = new Date(Date.now() - 1000).toISOString();
  database.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(expiredAt, tokenHash);
  const expiredRequest = await request('/profile', { headers: { Authorization: `Bearer ${session.token}` } });
  assert.equal(expiredRequest.response.status, 401);
  assert.equal(database.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?').get(tokenHash).expires_at, expiredAt);
  database.close();
});

test('logout revokes only the current server session', async () => {
  const loggedOut = await signup('VICTIM', `logout-session-${Date.now()}`);
  const stillActive = await signup('VICTIM', `other-session-${Date.now()}`);
  const tokenHash = crypto.createHash('sha256').update(loggedOut.token).digest('hex');

  const logoutResponse = await request('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${loggedOut.token}` }
  });
  assert.equal(logoutResponse.response.status, 204);
  const revokedProfile = await request('/profile', { headers: { Authorization: `Bearer ${loggedOut.token}` } });
  assert.equal(revokedProfile.response.status, 401);
  const activeProfile = await request('/profile', { headers: { Authorization: `Bearer ${stillActive.token}` } });
  assert.equal(activeProfile.response.status, 200);

  const database = new Database(databasePath);
  assert.equal(database.prepare('SELECT 1 FROM sessions WHERE token_hash = ?').get(tokenHash), undefined);
  database.close();
});

test('qualifying check-in creates an alert immediately and support can see it', async () => {
  const victim = await signup('VICTIM', `qualifying-${Date.now()}`);
  const first = await submitCheckin(victim.token, lowAnswers, 'I feel okay today.');
  assert.equal(first.response.status, 201);

  const database = new Database(databasePath);
  database.prepare("UPDATE ddis SET calculated_at = datetime(calculated_at, '-1 day') WHERE checkin_id = ?").run(first.body.checkin.id);
  database.close();

  const second = await submitCheckin(victim.token, highAnswers, 'I feel terrified and overwhelmed and I do not feel safe.');
  assert.equal(second.response.status, 201);
  assert.ok(['MILD_CONCERN_SIGNAL', 'ELEVATED_CONCERN_SIGNAL'].includes(second.body.checkin.analysis.sentiment_signal));
  assert.ok(second.body.checkin.ddi);

  const afterCheckin = new Database(databasePath);
  const alerts = afterCheckin.prepare('SELECT * FROM alerts WHERE user_id = ?').all(victim.user.id);
  afterCheckin.close();
  assert.equal(alerts.length, 1);

  const doctor = await signup('DOCTOR', `verified-${Date.now()}`);
  const verifiedDatabase = new Database(databasePath);
  verifiedDatabase.prepare("UPDATE doctor_profiles SET verification_status = 'VERIFIED' WHERE user_id = ?").run(doctor.user.id);
  verifiedDatabase.prepare(`
    INSERT INTO support_assignments (victim_user_id, support_user_id, status, created_at, updated_at)
    VALUES (?, ?, 'ACTIVE', datetime('now'), datetime('now'))
  `).run(victim.user.id, doctor.user.id);
  verifiedDatabase.close();
  const doctorHeaders = { Authorization: `Bearer ${doctor.token}` };
  const cases = await request('/support/cases', { headers: doctorHeaders });
  assert.equal(cases.response.status, 200);
  assert.equal(cases.body.cases[0].alerts.length, 1);
});

test('non-qualifying check-in does not create an alert', async () => {
  const victim = await signup('VICTIM', `nonqualifying-${Date.now()}`);
  const result = await submitCheckin(victim.token, lowAnswers, 'I feel good and stable today.');
  assert.equal(result.response.status, 201);
  const database = new Database(databasePath);
  assert.equal(database.prepare('SELECT COUNT(*) AS count FROM alerts WHERE user_id = ?').get(victim.user.id).count, 0);
  database.close();
});

test('pending, unassigned, and non-doctor support access is denied', async () => {
  const victim = await signup('VICTIM', `authorization-victim-${Date.now()}`);
  const otherVictim = await signup('VICTIM', `authorization-other-${Date.now()}`);
  const pendingDoctor = await signup('DOCTOR', `pending-${Date.now()}`);
  const pendingCases = await request('/support/cases', { headers: { Authorization: `Bearer ${pendingDoctor.token}` } });
  assert.equal(pendingCases.response.status, 403);

  const verifiedDoctor = await signup('DOCTOR', `unassigned-${Date.now()}`);
  const database = new Database(databasePath);
  database.prepare("UPDATE doctor_profiles SET verification_status = 'VERIFIED' WHERE user_id = ?").run(verifiedDoctor.user.id);
  database.close();
  const headers = { Authorization: `Bearer ${verifiedDoctor.token}` };
  const deniedSelfAssignment = await jsonRequest('/support/assignments', { victim_user_id: otherVictim.user.id }, verifiedDoctor.token);
  assert.equal(deniedSelfAssignment.response.status, 403);
  const unassigned = await request(`/support/cases/${otherVictim.user.id}`, { headers });
  assert.equal(unassigned.response.status, 403);

  const nonDoctor = await request('/support/cases', { headers: { Authorization: `Bearer ${victim.token}` } });
  assert.equal(nonDoctor.response.status, 403);
});

test('journal entries are isolated to the owning victim and inaccessible to support staff', async () => {
  const victimOne = await signup('VICTIM', `journal-one-${Date.now()}`);
  const victimTwo = await signup('VICTIM', `journal-two-${Date.now()}`);
  const doctor = await signup('DOCTOR', `journal-doctor-${Date.now()}`);

  const createdOne = await jsonRequest('/victim/journal', { title: 'First reflection', body: 'Private entry one.' }, victimOne.token);
  assert.equal(createdOne.response.status, 201);

  const createdTwo = await jsonRequest('/victim/journal', { title: 'Second reflection', body: 'Private entry two.' }, victimTwo.token);
  assert.equal(createdTwo.response.status, 201);

  const victimOneHeaders = { Authorization: `Bearer ${victimOne.token}` };
  const victimOneList = await request('/victim/journal', { headers: victimOneHeaders });
  assert.equal(victimOneList.response.status, 200);
  assert.deepEqual(victimOneList.body.entries.map((entry) => entry.id), [createdOne.body.entry.id]);

  const victimTwoList = await request('/victim/journal', { headers: { Authorization: `Bearer ${victimTwo.token}` } });
  assert.equal(victimTwoList.response.status, 200);
  assert.deepEqual(victimTwoList.body.entries.map((entry) => entry.id), [createdTwo.body.entry.id]);

  const crossOwnerDelete = await request(`/victim/journal/${createdTwo.body.entry.id}`, {
    method: 'DELETE',
    headers: victimOneHeaders
  });
  assert.equal(crossOwnerDelete.response.status, 404);

  const doctorHeaders = { Authorization: `Bearer ${doctor.token}` };
  const doctorCreate = await jsonRequest('/victim/journal', { title: 'Doctor entry', body: 'Should not be allowed.' }, doctor.token);
  assert.equal(doctorCreate.response.status, 403);
  const doctorList = await request('/victim/journal', { headers: doctorHeaders });
  assert.equal(doctorList.response.status, 403);
  const doctorDelete = await request(`/victim/journal/${createdOne.body.entry.id}`, { method: 'DELETE', headers: doctorHeaders });
  assert.equal(doctorDelete.response.status, 403);

  const deleted = await request(`/victim/journal/${createdOne.body.entry.id}`, {
    method: 'DELETE',
    headers: victimOneHeaders
  });
  assert.equal(deleted.response.status, 204);
  const afterDelete = await request('/victim/journal', { headers: victimOneHeaders });
  assert.equal(afterDelete.response.status, 200);
  assert.equal(afterDelete.body.entries.length, 0);
});

test('Doctor sessions page contains no fabricated session data', () => {
  const sessionsPage = fs.readFileSync(path.join(root, 'src/pages/DoctorSessionsPage.jsx'), 'utf8');
  assert.doesNotMatch(sessionsPage, /#SA-8492|Thank you Doctor|Type a clinical response|Connected/);
});

test('session expiry redirects to role login pages with a clear message', () => {
  for (const page of ['VictimLoginPage.jsx', 'DoctorLoginPage.jsx', 'AdminLoginPage.jsx']) {
    const source = fs.readFileSync(path.join(root, 'src/pages', page), 'utf8');
    assert.match(source, /sessionExpiredMessage/);
    assert.match(source, /role="status"/);
  }
  const api = fs.readFileSync(path.join(root, 'src/services/api.js'), 'utf8');
  assert.match(api, /safehaven:session-expired/);
});

test('unsaved journal text stays in App memory and is not written to browser storage', () => {
  const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8');
  const journal = fs.readFileSync(path.join(root, 'src/pages/VictimJournalPage.jsx'), 'utf8');
  assert.match(app, /useState\(\{ title: '', body: '' \}\)/);
  assert.match(app, /<VictimJournalPage draft=\{journalDraft\} onDraftChange=\{updateJournalDraft\} \/>/);
  assert.match(journal, /value=\{draft\.title\}/);
  assert.match(journal, /value=\{draft\.body\}/);
  assert.match(journal, /onDraftChange\(\{ title: '', body: '' \}\)/);
  assert.doesNotMatch(`${app}\n${journal}`, /localStorage|sessionStorage/);
});

test('Quick Exit starts session revocation before redirecting without waiting', () => {
  const sosModal = fs.readFileSync(path.join(root, 'src/components/SOSModal.jsx'), 'utf8');
  const quickExitHandler = sosModal.match(/const handleQuickExit = \(\) => \{([\s\S]*?)\n    \};/);
  assert.ok(quickExitHandler);
  assert.match(quickExitHandler[1], /revokeCurrentSession\(\)/);
  assert.match(quickExitHandler[1], /window\.location\.replace/);
  assert.doesNotMatch(quickExitHandler[1], /\bawait\b/);
  assert.ok(quickExitHandler[1].indexOf('revokeCurrentSession') < quickExitHandler[1].indexOf('window.location.replace'));
});

test('Saarthi returns app-owned crisis support for risk language before Groq availability', async () => {
  const victim = await signup('VICTIM', `safety-${Date.now()}`);
  const result = await jsonRequest('/saarthi/chat', { message: 'मुझे अब और नहीं जीना' }, victim.token);
  assert.equal(result.response.status, 200);
  assert.equal(result.body.crisisSupport, true);
  assert.match(result.body.reply, /मुझे अफ़सोस/u);
  for (const contact of CRISIS_CONTACTS) assert.ok(result.body.reply.includes(contact.number));
});

test('Saarthi ordinary chat failure is returned safely and still has no AI reply', async () => {
  const victim = await signup('VICTIM', `groq-failure-${Date.now()}`);
  const result = await jsonRequest('/saarthi/chat', { message: 'Please help me ground myself.' }, victim.token);
  assert.equal([502, 503, 504].includes(result.response.status), true);
  assert.equal(typeof result.body.error, 'string');
});

test('only admins can review verification documents and decisions gate support access', async () => {
  const publicAdminSignup = await jsonRequest('/auth/signup', {
    email: `public-admin-${Date.now()}@example.com`,
    password: 'password123',
    role: 'ADMIN'
  });
  assert.equal(publicAdminSignup.response.status, 400);

  const adminEmail = `bootstrap-admin-${Date.now()}@example.com`;
  const adminPassword = 'bootstrap-password-123';
  const bootstrap = spawnSync(process.execPath, ['scripts/create-admin.js'], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: adminPassword,
      DATA_DIR: temporaryDirectory,
      PATH: `C:\\Program Files\\nodejs;${process.env.PATH || ''}`
    }
  });
  assert.equal(bootstrap.status, 0, bootstrap.stderr);
  const adminLogin = await jsonRequest('/auth/login', { email: adminEmail, password: adminPassword, role: 'ADMIN' });
  assert.equal(adminLogin.response.status, 200);

  const victim = await signup('VICTIM', `review-victim-${Date.now()}`);
  const otherVictim = await signup('VICTIM', `review-other-victim-${Date.now()}`);
  const pendingDoctor = await signup('DOCTOR', `pending-review-${Date.now()}`);
  const adminHeaders = { Authorization: `Bearer ${adminLogin.body.token}` };
  const pendingHeaders = { Authorization: `Bearer ${pendingDoctor.token}` };
  const reviewSetupDatabase = new Database(databasePath);
  reviewSetupDatabase.prepare('UPDATE users SET display_name = ? WHERE id = ?').run('Dr. Consent Doctor', pendingDoctor.user.id);
  reviewSetupDatabase.close();
  const inactiveVictim = await signup('VICTIM', `inactive-option-${Date.now()}`);
  const inactiveVictimDatabase = new Database(databasePath);
  inactiveVictimDatabase.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(inactiveVictim.user.id);
  inactiveVictimDatabase.close();

  const deniedDoctorOptions = await request('/admin/support-assignment-options', { headers: pendingHeaders });
  assert.equal(deniedDoctorOptions.response.status, 403);
  const deniedVictimOptions = await request('/admin/support-assignment-options', { headers: { Authorization: `Bearer ${victim.token}` } });
  assert.equal(deniedVictimOptions.response.status, 403);
  const initialAssignmentOptions = await request('/admin/support-assignment-options', { headers: adminHeaders });
  assert.equal(initialAssignmentOptions.response.status, 200);
  const victimOption = initialAssignmentOptions.body.victims.find((item) => item.user_id === victim.user.id);
  assert.ok(victimOption);
  assert.deepEqual(Object.keys(victimOption).sort(), ['anonymous_user_id', 'user_id']);
  assert.equal(initialAssignmentOptions.body.victims.some((item) => item.user_id === inactiveVictim.user.id), false);
  assert.equal(initialAssignmentOptions.body.doctors.some((item) => item.user_id === pendingDoctor.user.id), false);

  const uploadDocument = async (doctor, {
    content = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\nstartxref\n0\n%%EOF\n'),
    browserMime = 'application/pdf',
    filename = 'license.pdf'
  } = {}) => {
    const form = new FormData();
    form.set('license', 'IND-TEST-LICENSE');
    form.set('specialization', 'Trauma Support');
    form.set('document', new Blob([content], { type: browserMime }), filename);
    return fetch(`${baseUrl}/doctor/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${doctor.token}` },
      body: form
    });
  };
  const filesBeforeInvalidUpload = fs.readdirSync(uploadDirectory).length;
  const invalidClaimedPdf = await uploadDocument(pendingDoctor, {
    content: Buffer.from('<html>not a PDF</html>'),
    browserMime: 'application/pdf',
    filename: 'spoofed.pdf'
  });
  assert.equal(invalidClaimedPdf.status, 400);
  assert.equal(fs.readdirSync(uploadDirectory).length, filesBeforeInvalidUpload);
  const uploadedPendingDocument = await uploadDocument(pendingDoctor, {
    browserMime: 'image/png',
    filename: 'license.png'
  });
  assert.equal(uploadedPendingDocument.status, 201);

  const pendingCases = await request('/support/cases', { headers: pendingHeaders });
  assert.equal(pendingCases.response.status, 403);
  const pendingVictimData = await request('/victim/journal', { headers: pendingHeaders });
  assert.equal(pendingVictimData.response.status, 403);

  const applications = await request('/admin/verification-applications', { headers: adminHeaders });
  assert.equal(applications.response.status, 200);
  const application = applications.body.applications.find((item) => item.user_id === pendingDoctor.user.id);
  assert.ok(application);
  assert.equal(Object.hasOwn(application, 'stored_path'), false);
  assert.equal(application.mime_type, 'application/pdf');

  const deniedAdminList = await request('/admin/verification-applications', { headers: pendingHeaders });
  assert.equal(deniedAdminList.response.status, 403);
  const deniedReview = await jsonRequest(`/admin/verification-applications/${pendingDoctor.user.id}/review`, { status: 'VERIFIED' }, pendingDoctor.token);
  assert.equal(deniedReview.response.status, 403);
  const deniedVictimList = await request('/admin/verification-applications', { headers: { Authorization: `Bearer ${victim.token}` } });
  assert.equal(deniedVictimList.response.status, 403);
  const deniedDocument = await fetch(`${baseUrl}/admin/verification-documents/${application.document_id}`, { headers: pendingHeaders });
  assert.equal(deniedDocument.status, 403);
  const documentDatabase = new Database(databasePath);
  documentDatabase.prepare('UPDATE verification_documents SET mime_type = ? WHERE id = ?').run('text/html', application.document_id);
  documentDatabase.close();
  const adminDocument = await fetch(`${baseUrl}/admin/verification-documents/${application.document_id}`, { headers: adminHeaders });
  assert.equal(adminDocument.status, 200);
  assert.equal((await adminDocument.text()).startsWith('%PDF-1.4'), true);
  assert.equal(adminDocument.headers.get('content-type'), 'application/pdf');
  assert.match(adminDocument.headers.get('content-disposition'), /attachment; filename="verification-document\.pdf"/);
  assert.equal(adminDocument.headers.get('cache-control'), 'private, no-store');
  assert.equal(adminDocument.headers.get('x-content-type-options'), 'nosniff');
  assert.match(adminDocument.headers.get('content-security-policy'), /sandbox/);

  const approve = await jsonRequest(`/admin/verification-applications/${pendingDoctor.user.id}/review`, { status: 'VERIFIED', note: 'Credentials checked.' }, adminLogin.body.token);
  assert.equal(approve.response.status, 200);
  const verifiedAssignmentOptions = await request('/admin/support-assignment-options', { headers: adminHeaders });
  const doctorOption = verifiedAssignmentOptions.body.doctors.find((item) => item.user_id === pendingDoctor.user.id);
  assert.ok(doctorOption);
  assert.deepEqual(Object.keys(doctorOption).sort(), ['display_name', 'specialization', 'user_id']);
  const deniedSelfAssignment = await jsonRequest('/support/assignments', { victim_user_id: victim.user.id }, pendingDoctor.token);
  assert.equal(deniedSelfAssignment.response.status, 403);
  const deniedAdminAssignment = await jsonRequest('/admin/support-assignments', {
    support_user_id: pendingDoctor.user.id,
    victim_user_id: victim.user.id
  }, pendingDoctor.token);
  assert.equal(deniedAdminAssignment.response.status, 403);
  const assignment = await jsonRequest('/admin/support-assignments', {
    support_user_id: pendingDoctor.user.id,
    victim_user_id: victim.user.id
  }, adminLogin.body.token);
  assert.equal(assignment.response.status, 201);
  assert.equal(assignment.body.assignment.status, 'PENDING');
  const victimRequests = await request('/victim/support-assignments', { headers: { Authorization: `Bearer ${victim.token}` } });
  assert.equal(victimRequests.response.status, 200);
  assert.equal(victimRequests.body.assignments.length, 1);
  assert.equal(victimRequests.body.assignments[0].doctor_name, 'Dr. Consent Doctor');
  assert.equal(victimRequests.body.assignments[0].specialization, 'Trauma Support');
  assert.equal(victimRequests.body.assignments[0].status, 'PENDING');
  assert.deepEqual(Object.keys(victimRequests.body.assignments[0]).sort(), [
    'created_at', 'doctor_name', 'id', 'specialization', 'status', 'updated_at'
  ]);
  const otherVictimRequests = await request('/victim/support-assignments', { headers: { Authorization: `Bearer ${otherVictim.token}` } });
  assert.equal(otherVictimRequests.body.assignments.length, 0);
  assert.equal((await request('/victim/support-assignments', { headers: pendingHeaders })).response.status, 403);
  assert.equal((await jsonRequest(`/victim/support-assignments/${assignment.body.assignment.id}/consent`, { action: 'accept' }, pendingDoctor.token)).response.status, 403);
  assert.equal((await jsonRequest(`/victim/support-assignments/${assignment.body.assignment.id}/consent`, { action: 'accept' }, otherVictim.token)).response.status, 404);
  const verifiedCases = await request('/support/cases', { headers: pendingHeaders });
  assert.equal(verifiedCases.response.status, 200);
  assert.equal(verifiedCases.body.cases.length, 0);
  assert.equal((await request(`/support/cases/${victim.user.id}`, { headers: pendingHeaders })).response.status, 403);

  const acceptedConsent = await jsonRequest(`/victim/support-assignments/${assignment.body.assignment.id}/consent`, { action: 'accept' }, victim.token);
  assert.equal(acceptedConsent.response.status, 200);
  assert.equal(acceptedConsent.body.assignment.status, 'ACTIVE');
  const consentedCases = await request('/support/cases', { headers: pendingHeaders });
  assert.equal(consentedCases.body.cases.length, 1);
  assert.equal(consentedCases.body.cases[0].assignment.victim_user_id, victim.user.id);

  const withdrawnConsent = await jsonRequest(`/victim/support-assignments/${assignment.body.assignment.id}/consent`, { action: 'withdraw' }, victim.token);
  assert.equal(withdrawnConsent.response.status, 200);
  assert.equal(withdrawnConsent.body.assignment.status, 'WITHDRAWN');
  assert.equal((await request('/support/cases', { headers: pendingHeaders })).body.cases.length, 0);
  assert.equal((await request(`/support/cases/${victim.user.id}`, { headers: pendingHeaders })).response.status, 403);
  assert.equal((await jsonRequest(`/support/cases/${victim.user.id}/interventions`, { support_type: 'FOLLOW_UP', status: 'PLANNED' }, pendingDoctor.token)).response.status, 403);

  const reRequested = await jsonRequest('/admin/support-assignments', {
    support_user_id: pendingDoctor.user.id,
    victim_user_id: victim.user.id
  }, adminLogin.body.token);
  assert.equal(reRequested.response.status, 200);
  assert.equal(reRequested.body.assignment.status, 'PENDING');
  const declinedConsent = await jsonRequest(`/victim/support-assignments/${assignment.body.assignment.id}/consent`, { action: 'decline' }, victim.token);
  assert.equal(declinedConsent.response.status, 200);
  assert.equal(declinedConsent.body.assignment.status, 'DECLINED');
  assert.equal((await request('/support/cases', { headers: pendingHeaders })).body.cases.length, 0);
  assert.equal((await request(`/support/cases/${victim.user.id}`, { headers: pendingHeaders })).response.status, 403);
  assert.equal((await jsonRequest(`/support/cases/${victim.user.id}/interventions`, { support_type: 'FOLLOW_UP', status: 'PLANNED' }, pendingDoctor.token)).response.status, 403);

  const rejectedDoctor = await signup('DOCTOR', `rejected-review-${Date.now()}`);
  const rejectedHeaders = { Authorization: `Bearer ${rejectedDoctor.token}` };
  assert.equal((await uploadDocument(rejectedDoctor)).status, 201);
  const reject = await jsonRequest(`/admin/verification-applications/${rejectedDoctor.user.id}/review`, { status: 'REJECTED' }, adminLogin.body.token);
  assert.equal(reject.response.status, 200);
  assert.equal((await request('/support/cases', { headers: rejectedHeaders })).response.status, 403);
  assert.equal((await request('/support/assignments', { headers: rejectedHeaders })).response.status, 403);
  assert.equal((await request('/victim/journal', { headers: rejectedHeaders })).response.status, 403);
});