import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { createAdminAssignment, getAssignment, isSupportUser } from './supportAccessService.js';

test('existing DOCTOR role is the support-personnel role', () => {
  assert.equal(isSupportUser({ role: 'DOCTOR', doctor_verification_status: 'VERIFIED' }), true);
  assert.equal(isSupportUser({ role: 'DOCTOR', doctor_verification_status: 'PENDING' }), false);
  assert.equal(isSupportUser({ role: 'VICTIM' }), false);
  assert.equal(isSupportUser({ role: 'ADMIN' }), false);
});

test('administrator assignments require an active victim and verified support user', () => {
  const database = new Database(':memory:');
  database.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, role TEXT, is_active INTEGER);
    CREATE TABLE doctor_profiles (user_id INTEGER PRIMARY KEY, verification_status TEXT);
    CREATE TABLE victim_profiles (user_id INTEGER PRIMARY KEY, anonymous_user_id TEXT);
    CREATE TABLE support_assignments (id INTEGER PRIMARY KEY AUTOINCREMENT, victim_user_id INTEGER, support_user_id INTEGER, status TEXT, created_at TEXT, updated_at TEXT, UNIQUE(victim_user_id, support_user_id));
  `);
  database.prepare('INSERT INTO users VALUES (1, \'VICTIM\', 1), (2, \'DOCTOR\', 1), (3, \'DOCTOR\', 1)').run();
  database.prepare("INSERT INTO doctor_profiles VALUES (2, 'VERIFIED'), (3, 'PENDING')").run();
  database.prepare('INSERT INTO victim_profiles VALUES (1, \'AW-TEST\')').run();
  const result = createAdminAssignment(database, 2, 1, '2026-09-07T00:00:00.000Z');
  assert.equal(result.created, true);
  assert.equal(getAssignment(database, 2, 1).status, 'ACTIVE');
  assert.equal(getAssignment(database, 3, 1), undefined);
  assert.match(createAdminAssignment(database, 3, 1, '2026-09-07T00:00:00.000Z').error, /Verified support/);
  assert.match(createAdminAssignment(database, 2, 999, '2026-09-07T00:00:00.000Z').error, /Victim/);
  database.close();
});