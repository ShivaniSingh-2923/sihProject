import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { createIntervention, INTERVENTION_STATUSES, INTERVENTION_TYPES, serializeIntervention, updateIntervention, validateInterventionInput } from './interventionTrackingService.js';

const createInterventionDatabase = () => {
  const database = new Database(':memory:');
  database.exec(`
    CREATE TABLE interventions (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      created_by_user_id INTEGER,
      updated_by_user_id INTEGER,
      related_alert_id INTEGER,
      recommendation_type TEXT,
      support_type TEXT,
      status TEXT,
      notes TEXT,
      outcome_summary TEXT,
      follow_up_date TEXT,
      follow_up_status TEXT,
      created_at TEXT,
      updated_at TEXT
    );
    INSERT INTO interventions VALUES (
      1, 10, 20, 20, 4, 'COUNSELLOR_REVIEW', 'COUNSELLOR_CONTACT',
      'PLANNED', NULL, NULL, NULL, 'NOT_SCHEDULED',
      '2026-09-07T00:00:00.000Z', '2026-09-07T00:00:00.000Z'
    );
  `);
  return database;
};

test('valid intervention and follow-up fields are accepted', () => {
  const result = validateInterventionInput({ support_type: 'support_check_in', status: 'planned', notes: 'Recorded support.', follow_up_date: '2026-10-01', follow_up_status: 'pending' });
  assert.equal(result.value.support_type, 'SUPPORT_CHECK_IN');
  assert.equal(result.value.status, 'PLANNED');
  assert.equal(result.value.follow_up_status, 'PENDING');
});

test('invalid type, status, and date are rejected', () => {
  const result = validateInterventionInput({ support_type: 'INVALID', status: 'UNKNOWN', follow_up_date: 'tomorrow' });
  assert.equal(result.errors.length, 3);
  assert.ok(result.errors[0].includes(INTERVENTION_TYPES.join(', ')));
  assert.ok(result.errors[1].includes(INTERVENTION_STATUSES.join(', ')));
});

test('partial updates require at least one supported field', () => {
  assert.equal(validateInterventionInput({}, { partial: true }).errors.length, 1);
});

test('support-created intervention preserves creator attribution and alert traceability', () => {
  const database = new Database(':memory:');
  database.exec(`
    CREATE TABLE alerts (id INTEGER PRIMARY KEY, user_id INTEGER, alert_type TEXT, priority TEXT, journey_stage TEXT, factors_json TEXT);
    CREATE TABLE interventions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, created_by_user_id INTEGER, updated_by_user_id INTEGER, related_alert_id INTEGER, recommendation_type TEXT, support_type TEXT, status TEXT, notes TEXT, outcome_summary TEXT, follow_up_date TEXT, follow_up_status TEXT, created_at TEXT, updated_at TEXT);
  `);
  database.prepare("INSERT INTO alerts VALUES (4, 10, 'HIGH_ATTENTION_REVIEW', 'HIGH', 'INVESTIGATION', '[]')").run();
  const result = createIntervention(database, 10, { related_alert_id: 4, recommendation_type: 'COUNSELLOR_REVIEW', support_type: 'COUNSELLOR_CONTACT', status: 'PLANNED' }, '2026-09-07T00:00:00.000Z', () => ({ recommendation_type: 'COUNSELLOR_REVIEW' }), 20);
  const serialized = serializeIntervention(result.record);
  assert.equal(serialized.created_by_user_id, 20);
  assert.equal(serialized.updated_by_user_id, 20);
  assert.equal(serialized.related_alert_id, 4);
  database.close();
});

test('partial updates persist supplied alert and recommendation fields', () => {
  const database = createInterventionDatabase();
  const result = updateIntervention(database, 10, 1, {
    related_alert_id: 8,
    recommendation_type: 'SUPPORT_CHECK_IN'
  }, '2026-09-08T00:00:00.000Z', 30);

  assert.equal(result.record.related_alert_id, 8);
  assert.equal(result.record.recommendation_type, 'SUPPORT_CHECK_IN');
  assert.equal(result.record.updated_by_user_id, 30);
  database.close();
});

test('partial updates retain omitted alert and recommendation fields', () => {
  const database = createInterventionDatabase();
  const result = updateIntervention(database, 10, 1, {
    status: 'IN_PROGRESS'
  }, '2026-09-08T00:00:00.000Z', 30);

  assert.equal(result.record.status, 'IN_PROGRESS');
  assert.equal(result.record.related_alert_id, 4);
  assert.equal(result.record.recommendation_type, 'COUNSELLOR_REVIEW');
  assert.equal(result.record.updated_by_user_id, 30);
  database.close();
});