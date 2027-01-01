import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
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
  const onData = (chunk) => {
    if (chunk.toString().includes(`http://localhost:${port}`)) {
      child.stdout.off('data', onData);
      resolve();
    }
  };
  child.stdout.on('data', onData);
  child.once('error', reject);
});

test.before(async () => {
  serverProcess = spawn('node', ['server/index.js'], {
    cwd: root,
    env: { ...process.env, GROQ_API_KEY: '', PATH: `C:\\Program Files\\nodejs;${process.env.PATH || ''}`, PORT: String(port), DATA_DIR: temporaryDirectory, UPLOAD_DIR: path.join(temporaryDirectory, 'uploads') },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await waitForServer(serverProcess);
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
  verifiedDatabase.close();
  const doctorHeaders = { Authorization: `Bearer ${doctor.token}` };
  const assignment = await request('/support/assignments', { method: 'POST', headers: { ...doctorHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ victim_user_id: victim.user.id }) });
  assert.equal(assignment.response.status, 201);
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