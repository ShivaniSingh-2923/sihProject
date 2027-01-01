import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createAuthRateLimiter } from './authRateLimit.js';
import { detectVerificationDocumentType } from './services/verificationDocumentType.js';
import { db, now } from './db.js';
import { validateAndStructureAnswers } from './questionnaire.js';
import { CHECKIN_QUESTIONNAIRE_VERSION, validateAndStructureCheckin, validateCheckinNote } from './checkinQuestionnaire.js';
import { generateBaseline } from './services/baselineEngine.js';
import { analyzeCheckinText } from './services/textAnalysisEngine.js';
import { calculateDdi } from './services/ddiEngine.js';
import { calculateTrend, getTrendHistory } from './services/trendEngine.js';
import { getJourney, serializeJourney, validateJourneyStage } from './services/journeyEngine.js';
import { calculateAttentionPriority } from './services/attentionPriorityEngine.js';
import { explainAttentionPriority } from './services/explainabilityEngine.js';
import { buildAlert, ensureAlert, serializeAlert } from './services/alertEngine.js';
import { createRecommendation } from './services/interventionRecommendationEngine.js';
import { createIntervention, getIntervention, listInterventions, serializeIntervention, updateIntervention } from './services/interventionTrackingService.js';
import { createAdminAssignment, getAssignedCases, getAssignment, getVictimAssignmentRequests, isSupportUser, serializeAssignment, updateVictimAssignmentConsent } from './services/supportAccessService.js';
import { buildCrisisReply, removePhoneNumbers, suggestsImmediateRisk } from '../shared/saarthiSafety.js';
import { assessIndirectRisk } from './services/saarthiRiskAssessment.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const app = express();
const port = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || './data/uploads');
const positiveInteger = (value, fallback) => /^\d+$/.test(String(value)) && Number(value) > 0 ? Number(value) : fallback;
const loginRateLimiter = createAuthRateLimiter({
  limit: positiveInteger(process.env.AUTH_LOGIN_RATE_LIMIT, 10),
  message: 'Too many sign-in attempts. Please try again later.'
});
const signupRateLimiter = createAuthRateLimiter({
  limit: positiveInteger(process.env.AUTH_SIGNUP_RATE_LIMIT, 5),
  message: 'Too many account creation attempts. Please try again later.'
});
const sessionIdleTimeoutMinutes = positiveInteger(process.env.SESSION_IDLE_TIMEOUT_MINUTES, 10);
const migratedSessionActivityAt = now();
const migratedSessionExpiresAt = new Date(Date.now() + sessionIdleTimeoutMinutes * 60 * 1000).toISOString();
db.prepare('UPDATE sessions SET last_activity_at = ?, expires_at = ? WHERE last_activity_at IS NULL')
  .run(migratedSessionActivityAt, migratedSessionExpiresAt);
fs.mkdirSync(uploadDirectory, { recursive: true });

app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '100kb' }));

const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 5 * 1024 * 1024 }
});

const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const passwordHash = (password, salt = crypto.randomBytes(16).toString('hex')) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, (error, derivedKey) => {
    if (error) reject(error);
    else resolve(`${salt}:${derivedKey.toString('hex')}`);
  });
});
const passwordMatches = (password, stored) => new Promise((resolve, reject) => {
  const [salt, key] = stored.split(':');
  crypto.scrypt(password, salt, 64, (error, derivedKey) => {
    if (error) reject(error);
    else resolve(crypto.timingSafeEqual(Buffer.from(key, 'hex'), derivedKey));
  });
});
const createSession = (userId) => {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = now();
  const expiresAt = new Date(Date.now() + sessionIdleTimeoutMinutes * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, last_activity_at, expires_at) VALUES (?, ?, ?, ?, ?)').run(hash(token), userId, createdAt, createdAt, expiresAt);
  return token;
};
const serializeUser = (user) => ({
  id: user.id,
  email: user.email,
  role: user.role,
  display_name: user.display_name,
  onboarding_completed: Boolean(user.onboarding_completed)
});
const getUser = (request) => {
  const authorization = request.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) return null;
  const tokenHash = hash(authorization.slice(7));
  const user = db.prepare(`
    SELECT u.*, dp.verification_status AS doctor_verification_status
    FROM users u JOIN sessions s ON s.user_id = u.id
    LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1
  `).get(tokenHash, now()) || null;
  if (user) {
    const lastActivityAt = now();
    const expiresAt = new Date(Date.now() + sessionIdleTimeoutMinutes * 60 * 1000).toISOString();
    db.prepare('UPDATE sessions SET last_activity_at = ?, expires_at = ? WHERE token_hash = ?').run(lastActivityAt, expiresAt, tokenHash);
  }
  return user;
};
const requireUser = (request, response, next) => {
  const user = getUser(request);
  if (!user) return response.status(401).json({ error: 'Authentication required.' });
  request.user = user;
  return next();
};
const roleGuard = (role) => (request, response, next) => {
  if (request.user.role !== role) return response.status(403).json({ error: 'This account cannot access this resource.' });
  return next();
};
const verifiedSupportGuard = (request, response, next) => {
  if (!isSupportUser(request.user)) return response.status(403).json({ error: 'Verified support personnel access is required.' });
  return next();
};
const makeAnonymousId = () => {
  let id;
  do id = `AW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`; while (db.prepare('SELECT 1 FROM victim_profiles WHERE anonymous_user_id = ?').get(id));
  return id;
};
const backfillBaseline = (assessment) => {
  if (!assessment || assessment.baseline_score !== null && assessment.baseline_score !== undefined) return assessment;
  let storedAnswers;
  try {
    storedAnswers = JSON.parse(assessment.answers_json);
  } catch {
    return assessment;
  }
  const answers = Array.isArray(storedAnswers)
    ? Object.fromEntries(storedAnswers.map((response) => [response.question_id, response.display_value]))
    : {
      ...storedAnswers,
      support_need: storedAnswers.support_need || storedAnswers.need,
      communication_preference: storedAnswers.communication_preference || storedAnswers.communication,
      monitoring_pace: storedAnswers.monitoring_pace || storedAnswers.pace
    };
  const validation = validateAndStructureAnswers(answers);
  if (validation.error) return assessment;
  const baseline = generateBaseline(validation.responses);
  db.prepare('UPDATE onboarding_assessments SET answers_json = ?, indicators_json = ?, baseline_score = ?, baseline_level = ?, support_profile_json = ?, explanation_json = ?, flags_json = ? WHERE id = ?')
    .run(JSON.stringify(validation.responses), JSON.stringify(baseline.indicators), baseline.baseline_score, baseline.baseline_level, JSON.stringify(baseline.support_profile), JSON.stringify(baseline.explanation), JSON.stringify(baseline.flags), assessment.id);
  return { ...assessment, ...baseline, indicators_json: JSON.stringify(baseline.indicators), support_profile_json: JSON.stringify(baseline.support_profile), explanation_json: JSON.stringify(baseline.explanation), flags_json: JSON.stringify(baseline.flags) };
};
const getVictimPayload = (user) => {
  const profile = db.prepare('SELECT * FROM victim_profiles WHERE user_id = ?').get(user.id);
  if (!profile) return { onboarding_completed: false, anonymous_user_id: null, baseline_assessment: null };
  const assessment = profile.baseline_assessment_id
    ? db.prepare('SELECT * FROM onboarding_assessments WHERE id = ?').get(profile.baseline_assessment_id)
    : null;
  const baselineAssessment = backfillBaseline(assessment);
  return {
    onboarding_completed: Boolean(profile.onboarding_completed),
    anonymous_user_id: profile.anonymous_user_id,
    baseline_assessment: baselineAssessment?.baseline_score !== null && baselineAssessment?.baseline_score !== undefined && baselineAssessment?.baseline_level ? {
      status: 'completed',
      score: baselineAssessment.baseline_score,
      level: baselineAssessment.baseline_level,
      indicators: JSON.parse(baselineAssessment.indicators_json),
      support_profile: baselineAssessment.support_profile_json ? JSON.parse(baselineAssessment.support_profile_json) : null,
      explanation: baselineAssessment.explanation_json ? JSON.parse(baselineAssessment.explanation_json) : [],
      flags: baselineAssessment.flags_json ? JSON.parse(baselineAssessment.flags_json) : [],
      completed_at: baselineAssessment.completed_at
    } : null
  };
};
const serializeCheckin = (checkin) => ({
  id: checkin.id,
  journey_stage: checkin.journey_stage || null,
  responses: JSON.parse(checkin.responses_json),
  note: checkin.note,
  analysis: checkin.analysis_id ? {
    id: checkin.analysis_id,
    analysis_version: checkin.analysis_version,
    sentiment_signal: checkin.sentiment_signal,
    emotion_context_signals: JSON.parse(checkin.emotion_context_json),
    concern_indicators: JSON.parse(checkin.concern_indicators_json),
    explanation: checkin.analysis_explanation,
    source_text_present: Boolean(checkin.source_text_present),
    analyzed_at: checkin.analyzed_at
  } : null,
  ddi: checkin.ddi_id ? {
    id: checkin.ddi_id,
    checkin_id: checkin.id,
    score: checkin.ddi_score,
    level: checkin.ddi_level,
    contributing_indicators: JSON.parse(checkin.ddi_indicators_json),
    explanation: checkin.ddi_explanation,
    engine_version: checkin.ddi_engine_version,
    baseline_included: Boolean(checkin.baseline_included),
    calculated_at: checkin.calculated_at,
    journey_stage: checkin.journey_stage || null
  } : null,
  created_at: checkin.created_at,
  updated_at: checkin.updated_at
});
const checkinSelect = `
  SELECT c.*, ta.id AS analysis_id, ta.analysis_version, ta.sentiment_signal,
    ta.emotion_context_json, ta.concern_indicators_json,
    ta.explanation AS analysis_explanation, ta.source_text_present, ta.analyzed_at,
    d.id AS ddi_id, d.ddi_score, d.ddi_level, d.contributing_indicators_json AS ddi_indicators_json,
    d.explanation AS ddi_explanation, d.engine_version AS ddi_engine_version,
    d.baseline_included, d.calculated_at, c.journey_stage
  FROM checkins c LEFT JOIN text_analyses ta ON ta.checkin_id = c.id
  LEFT JOIN ddis d ON d.checkin_id = c.id
`;
const getVictimCheckins = (userId) => db.prepare(`${checkinSelect} WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC`).all(userId).map(serializeCheckin);
const getBaselineScore = (userId) => {
  const row = db.prepare(`
    SELECT oa.baseline_score
    FROM victim_profiles vp JOIN onboarding_assessments oa ON oa.id = vp.baseline_assessment_id
    WHERE vp.user_id = ?
  `).get(userId);
  return row?.baseline_score ?? null;
};
const getCurrentJourneyStage = (userId) => db.prepare('SELECT current_stage FROM case_journeys WHERE user_id = ?').get(userId)?.current_stage || null;
const getLatestDdiForUser = (userId, checkinId) => checkinId
  ? db.prepare('SELECT ddi_score AS score, ddi_level AS level, calculated_at FROM ddis WHERE user_id = ? AND checkin_id = ?').get(userId, checkinId)
  : null;
const getVictimSignalSnapshot = (userId) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ? AND role = \'VICTIM\'').get(userId);
  if (!user) return null;
  const trend = calculateTrend(getTrendHistory(db, userId));
  const journey = getJourney(db, userId);
  const latestDdi = trend.latest ? getLatestDdiForUser(userId, trend.latest.checkin_id) : null;
  const baseline = getVictimPayload(user).baseline_assessment;
  const attentionPriority = calculateAttentionPriority({ latestDdi, trend, journey, baseline });
  const explanation = explainAttentionPriority({ priorityResult: attentionPriority, latestDdi, trend, journey, baseline });
  return { trend, journey, latestDdi, baseline, attentionPriority, explanation };
};
const reconcileVictimAlert = (userId) => {
  const snapshot = getVictimSignalSnapshot(userId);
  if (!snapshot) return null;
  const profile = db.prepare('SELECT anonymous_user_id FROM victim_profiles WHERE user_id = ?').get(userId);
  const alert = buildAlert({
    userId,
    caseReference: profile?.anonymous_user_id || `USER-${userId}`,
    priorityResult: snapshot.attentionPriority,
    explanation: snapshot.explanation,
    trend: snapshot.trend,
    journeyStage: snapshot.journey.current_stage,
    latestDdiId: snapshot.trend.latest?.id
  });
  return ensureAlert(db, alert);
};
const requireAssignedSupport = (request, response, victimUserId) => {
  if (!isSupportUser(request.user)) {
    response.status(403).json({ error: 'Support personnel access is required.' });
    return null;
  }
  const assignment = getAssignment(db, request.user.id, victimUserId);
  if (!assignment) {
    response.status(403).json({ error: 'This victim is not assigned to the authenticated support user.' });
    return null;
  }
  return assignment;
};

app.post('/api/auth/signup', signupRateLimiter, async (request, response) => {
  const { email, password, role, display_name: displayName } = request.body || {};
  const normalizedRole = String(role || '').toUpperCase();
  if (!email || !password || !['VICTIM', 'DOCTOR'].includes(normalizedRole) || String(password).length < 8) {
    return response.status(400).json({ error: 'Email, password (at least 8 characters), and a valid role are required.' });
  }
  try {
    const timestamp = now();
    const hashedPassword = await passwordHash(String(password));
    const result = db.transaction(() => {
      const userResult = db.prepare(`INSERT INTO users (email, password_hash, role, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(String(email).trim(), hashedPassword, normalizedRole, displayName || null, timestamp, timestamp);
      const userId = userResult.lastInsertRowid;
      if (normalizedRole === 'VICTIM') {
        db.prepare('INSERT INTO victim_profiles (user_id, anonymous_user_id, created_at, updated_at) VALUES (?, ?, ?, ?)').run(userId, makeAnonymousId(), timestamp, timestamp);
      } else {
        db.prepare('INSERT INTO doctor_profiles (user_id, created_at, updated_at) VALUES (?, ?, ?)').run(userId, timestamp, timestamp);
      }
      return userId;
    })();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result);
    return response.status(201).json({ user: serializeUser(user), token: createSession(user.id), victim: normalizedRole === 'VICTIM' ? getVictimPayload(user) : undefined });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return response.status(409).json({ error: 'An account with that email already exists.' });
    return response.status(500).json({ error: 'Unable to create account.' });
  }
});

app.post('/api/auth/login', loginRateLimiter, async (request, response) => {
  const { email, password, role } = request.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(String(email || '').trim(), String(role || '').toUpperCase());
  if (!user || !(await passwordMatches(String(password || ''), user.password_hash))) return response.status(401).json({ error: 'Invalid email, password, or role.' });
  return response.json({ user: serializeUser(user), token: createSession(user.id), victim: user.role === 'VICTIM' ? getVictimPayload(user) : undefined, doctor: user.role === 'DOCTOR' ? getDoctorPayload(user) : undefined });
});

const getDoctorPayload = (user) => {
  const profile = db.prepare('SELECT * FROM doctor_profiles WHERE user_id = ?').get(user.id);
  const document = profile && db.prepare('SELECT original_filename, uploaded_at, verification_status FROM verification_documents WHERE doctor_profile_id = ? ORDER BY id DESC LIMIT 1').get(profile.id);
  return { verification_status: profile?.verification_status || 'PENDING', document: document || null };
};

app.post('/api/auth/logout', requireUser, (request, response) => {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash(request.get('authorization').slice(7)));
  response.status(204).end();
});
app.get('/api/profile', requireUser, (request, response) => response.json({ user: serializeUser(request.user), victim: request.user.role === 'VICTIM' ? getVictimPayload(request.user) : undefined, doctor: request.user.role === 'DOCTOR' ? getDoctorPayload(request.user) : undefined }));
app.get('/api/onboarding/status', requireUser, roleGuard('VICTIM'), (request, response) => response.json(getVictimPayload(request.user)));
app.get('/api/victim/profile', requireUser, roleGuard('VICTIM'), (request, response) => response.json(getVictimPayload(request.user)));
app.get('/api/victim/baseline', requireUser, roleGuard('VICTIM'), (request, response) => {
  const baseline = getVictimPayload(request.user).baseline_assessment;
  if (!baseline) return response.status(404).json({ error: 'Baseline assessment is not available yet.' });
  return response.json({ baseline });
});
app.get('/api/victim/journey', requireUser, roleGuard('VICTIM'), (request, response) => response.json({ journey: getJourney(db, request.user.id) }));
app.put('/api/victim/journey/stage', requireUser, roleGuard('VICTIM'), (request, response) => {
  const validation = validateJourneyStage(request.body?.stage);
  if (validation.error) return response.status(400).json({ error: validation.error });
  const timestamp = now();
  try {
    db.transaction(() => {
      const existing = db.prepare('SELECT current_stage FROM case_journeys WHERE user_id = ?').get(request.user.id);
      if (!existing) {
        db.prepare('INSERT INTO case_journeys (user_id, current_stage, created_at, updated_at) VALUES (?, ?, ?, ?)').run(request.user.id, validation.stage, timestamp, timestamp);
      } else if (existing.current_stage !== validation.stage) {
        db.prepare('UPDATE case_journeys SET current_stage = ?, updated_at = ? WHERE user_id = ?').run(validation.stage, timestamp, request.user.id);
      }
      if (!existing || existing.current_stage !== validation.stage) {
        db.prepare('INSERT INTO journey_stage_history (user_id, stage, changed_at) VALUES (?, ?, ?)').run(request.user.id, validation.stage, timestamp);
      }
    })();
    return response.json({ journey: getJourney(db, request.user.id) });
  } catch {
    return response.status(500).json({ error: 'Unable to save the journey stage.' });
  }
});
app.post('/api/victim/checkins', requireUser, roleGuard('VICTIM'), (request, response) => {
  const answersValidation = validateAndStructureCheckin(request.body?.answers);
  if (answersValidation.error) return response.status(400).json({ error: answersValidation.error });
  const noteValidation = validateCheckinNote(request.body?.note);
  if (noteValidation.error) return response.status(400).json({ error: noteValidation.error });

  const timestamp = now();
  try {
    const result = db.transaction(() => {
      const insertResult = db.prepare(`INSERT INTO checkins (user_id, questionnaire_version, responses_json, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(request.user.id, CHECKIN_QUESTIONNAIRE_VERSION, JSON.stringify(answersValidation.responses), noteValidation.note, timestamp, timestamp);
      db.prepare('UPDATE checkins SET journey_stage = ? WHERE id = ?').run(getCurrentJourneyStage(request.user.id), insertResult.lastInsertRowid);
      const analysis = analyzeCheckinText(noteValidation.note);
      db.prepare(`INSERT INTO text_analyses (checkin_id, analysis_version, sentiment_signal, emotion_context_json, concern_indicators_json, explanation, source_text_present, analyzed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(insertResult.lastInsertRowid, analysis.analysis_version, analysis.sentiment_signal, JSON.stringify(analysis.emotion_context_signals), JSON.stringify(analysis.concern_indicators), analysis.explanation, analysis.source_text_present ? 1 : 0, timestamp);
      const ddi = calculateDdi({ baselineScore: getBaselineScore(request.user.id), responses: answersValidation.responses, textAnalysis: analysis });
      db.prepare(`INSERT INTO ddis (checkin_id, user_id, ddi_score, ddi_level, contributing_indicators_json, explanation, engine_version, baseline_included, calculated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(insertResult.lastInsertRowid, request.user.id, ddi.ddi_score, ddi.ddi_level, JSON.stringify(ddi.contributing_indicators), ddi.explanation, ddi.engine_version, ddi.baseline_included ? 1 : 0, timestamp);
      reconcileVictimAlert(request.user.id);
      return insertResult.lastInsertRowid;
    })();
    const checkin = db.prepare(`${checkinSelect} WHERE c.id = ? AND c.user_id = ?`).get(result, request.user.id);
    return response.status(201).json({ checkin: serializeCheckin(checkin) });
  } catch {
    return response.status(500).json({ error: 'Unable to save your check-in.' });
  }
});
app.get('/api/victim/checkins/latest', requireUser, roleGuard('VICTIM'), (request, response) => {
  const latest = db.prepare(`${checkinSelect} WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT 1`).get(request.user.id);
  if (!latest) return response.status(404).json({ error: 'No check-ins have been submitted yet.' });
  return response.json({ checkin: serializeCheckin(latest) });
});
app.get('/api/victim/checkins', requireUser, roleGuard('VICTIM'), (request, response) => response.json({ checkins: getVictimCheckins(request.user.id) }));
app.get('/api/victim/checkins/:checkinId/analysis', requireUser, roleGuard('VICTIM'), (request, response) => {
  const analysis = db.prepare(`${checkinSelect} WHERE c.id = ? AND c.user_id = ?`).get(request.params.checkinId, request.user.id);
  if (!analysis?.analysis_id) return response.status(404).json({ error: 'Analysis is not available for this check-in.' });
  return response.json({ analysis: serializeCheckin(analysis).analysis });
});
app.get('/api/victim/ddi', requireUser, roleGuard('VICTIM'), (request, response) => response.json({ ddi: getVictimCheckins(request.user.id).map((checkin) => checkin.ddi).filter(Boolean) }));
app.get('/api/victim/ddi/latest', requireUser, roleGuard('VICTIM'), (request, response) => {
  const latest = db.prepare(`${checkinSelect} WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT 1`).get(request.user.id);
  if (!latest?.ddi_id) return response.status(404).json({ error: 'DDI is not available yet.' });
  return response.json({ ddi: serializeCheckin(latest).ddi });
});
app.get('/api/victim/ddi/history', requireUser, roleGuard('VICTIM'), (request, response) => {
  const history = getTrendHistory(db, request.user.id);
  return response.json({ history: history.map((point) => ({ checkin_id: point.checkin_id, score: point.ddi_score, calculated_at: point.calculated_at, journey_stage: point.journey_stage || null })) });
});
app.get('/api/victim/ddi/trend', requireUser, roleGuard('VICTIM'), (request, response) => {
  const trend = calculateTrend(getTrendHistory(db, request.user.id));
  return response.json({ trend, history: trend.history.map((point) => ({ checkin_id: point.checkin_id, score: point.score, calculated_at: point.calculated_at, journey_stage: point.journey_stage || null })), latest: trend.latest });
});
app.get('/api/victim/attention-priority', requireUser, roleGuard('VICTIM'), (request, response) => {
  const trend = calculateTrend(getTrendHistory(db, request.user.id));
  const journey = getJourney(db, request.user.id);
  const latestDdi = trend.latest ? getLatestDdiForUser(request.user.id, trend.latest.checkin_id) : null;
  const baseline = getVictimPayload(request.user).baseline_assessment;
  return response.json({ attention_priority: calculateAttentionPriority({ latestDdi, trend, journey, baseline }) });
});
app.get('/api/victim/attention-priority/explanation', requireUser, roleGuard('VICTIM'), (request, response) => {
  const trend = calculateTrend(getTrendHistory(db, request.user.id));
  const journey = getJourney(db, request.user.id);
  const latestDdi = trend.latest ? getLatestDdiForUser(request.user.id, trend.latest.checkin_id) : null;
  const baseline = getVictimPayload(request.user).baseline_assessment;
  const attentionPriority = calculateAttentionPriority({ latestDdi, trend, journey, baseline });
  const explanation = explainAttentionPriority({ priorityResult: attentionPriority, latestDdi, trend, journey, baseline });
  return response.json({ attention_priority: attentionPriority, explanation });
});
app.get('/api/victim/alerts', requireUser, roleGuard('VICTIM'), (request, response) => {
  reconcileVictimAlert(request.user.id);
  const alerts = db.prepare('SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(request.user.id).map(serializeAlert);
  return response.json({ alerts });
});
app.get('/api/victim/alerts/:alertId/recommendation', requireUser, roleGuard('VICTIM'), (request, response) => {
  const alert = db.prepare('SELECT * FROM alerts WHERE id = ? AND user_id = ?').get(request.params.alertId, request.user.id);
  if (!alert) return response.status(404).json({ error: 'Alert was not found.' });
  return response.json({ recommendation: createRecommendation(alert) });
});
app.get('/api/victim/support-assignments', requireUser, roleGuard('VICTIM'), (request, response) => {
  return response.json({ assignments: getVictimAssignmentRequests(db, request.user.id) });
});
app.post('/api/victim/support-assignments/:assignmentId/consent', requireUser, roleGuard('VICTIM'), (request, response) => {
  const assignmentId = Number(request.params.assignmentId);
  if (!Number.isInteger(assignmentId) || assignmentId < 1) return response.status(400).json({ error: 'A valid assignment ID is required.' });
  const result = updateVictimAssignmentConsent(db, request.user.id, assignmentId, request.body?.action, now());
  if (result.error) return response.status(result.statusCode).json({ error: result.error });
  return response.json({
    assignment: {
      id: result.assignment.id,
      status: result.assignment.status,
      updated_at: result.assignment.updated_at
    }
  });
});
app.post('/api/admin/support-assignments', requireUser, roleGuard('ADMIN'), (request, response) => {
  const victimUserId = Number(request.body?.victim_user_id);
  const supportUserId = Number(request.body?.support_user_id);
  if (!Number.isInteger(victimUserId) || victimUserId < 1 || !Number.isInteger(supportUserId) || supportUserId < 1) {
    return response.status(400).json({ error: 'Valid victim_user_id and support_user_id values are required.' });
  }
  const result = createAdminAssignment(db, supportUserId, victimUserId, now());
  if (result.error) return response.status(404).json({ error: result.error });
  return response.status(result.created ? 201 : 200).json({ assignment: serializeAssignment(result.assignment), created: result.created });
});
app.get('/api/admin/support-assignment-options', requireUser, roleGuard('ADMIN'), (_request, response) => {
  const victims = db.prepare(`
    SELECT u.id AS user_id, vp.anonymous_user_id
    FROM users u
    JOIN victim_profiles vp ON vp.user_id = u.id
    WHERE u.role = 'VICTIM' AND u.is_active = 1
    ORDER BY vp.anonymous_user_id ASC
  `).all();
  const doctors = db.prepare(`
    SELECT u.id AS user_id, u.display_name, dp.specialization
    FROM users u
    JOIN doctor_profiles dp ON dp.user_id = u.id
    WHERE u.role = 'DOCTOR' AND u.is_active = 1 AND dp.verification_status = 'VERIFIED'
    ORDER BY u.display_name COLLATE NOCASE ASC, u.id ASC
  `).all();
  return response.json({ victims, doctors });
});
app.post('/api/support/assignments', requireUser, verifiedSupportGuard, (_request, response) => {
  return response.status(403).json({ error: 'Support assignments must be created by an administrator.' });
});
app.get('/api/support/assignments', requireUser, verifiedSupportGuard, (request, response) => response.json({ assignments: getAssignedCases(db, request.user.id).map(serializeAssignment) }));
app.get('/api/support/cases', requireUser, verifiedSupportGuard, (request, response) => {
  const cases = getAssignedCases(db, request.user.id).map((assignment) => {
    reconcileVictimAlert(assignment.victim_user_id);
    const snapshot = getVictimSignalSnapshot(assignment.victim_user_id);
    const alerts = db.prepare('SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(assignment.victim_user_id).map(serializeAlert);
    return { assignment: serializeAssignment(assignment), attention_priority: snapshot.attentionPriority, explanation: snapshot.explanation, alerts, intervention_count: db.prepare('SELECT COUNT(*) AS count FROM interventions WHERE user_id = ?').get(assignment.victim_user_id).count };
  });
  return response.json({ cases });
});
app.get('/api/support/cases/:victimUserId', requireUser, verifiedSupportGuard, (request, response) => {
  const victimUserId = Number(request.params.victimUserId);
  const assignment = requireAssignedSupport(request, response, victimUserId);
  if (!assignment) return;
  reconcileVictimAlert(victimUserId);
  const snapshot = getVictimSignalSnapshot(victimUserId);
  const alerts = db.prepare('SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(victimUserId).map(serializeAlert);
  const recommendations = alerts.map((alert) => ({ alert_id: alert.id, recommendation: createRecommendation(db.prepare('SELECT * FROM alerts WHERE id = ?').get(alert.id)) }));
  const interventions = listInterventions(db, victimUserId).map(serializeIntervention);
  return response.json({ assignment: serializeAssignment(assignment), attention_priority: snapshot.attentionPriority, explanation: snapshot.explanation, alerts, recommendations, interventions });
});
app.get('/api/support/cases/:victimUserId/alerts/:alertId/recommendation', requireUser, verifiedSupportGuard, (request, response) => {
  const victimUserId = Number(request.params.victimUserId);
  if (!requireAssignedSupport(request, response, victimUserId)) return;
  const alert = db.prepare('SELECT * FROM alerts WHERE id = ? AND user_id = ?').get(request.params.alertId, victimUserId);
  if (!alert) return response.status(404).json({ error: 'Alert was not found.' });
  return response.json({ recommendation: createRecommendation(alert) });
});
app.post('/api/support/cases/:victimUserId/interventions', requireUser, verifiedSupportGuard, (request, response) => {
  const victimUserId = Number(request.params.victimUserId);
  if (!requireAssignedSupport(request, response, victimUserId)) return;
  const result = createIntervention(db, victimUserId, request.body || {}, now(), createRecommendation, request.user.id);
  if (result.error) return response.status(result.error === 'Related alert was not found.' ? 404 : 400).json({ error: result.error });
  return response.status(result.created === false ? 200 : 201).json({ intervention: serializeIntervention(result.record), created: result.created !== false });
});
app.put('/api/support/interventions/:interventionId', requireUser, verifiedSupportGuard, (request, response) => {
  const intervention = db.prepare('SELECT * FROM interventions WHERE id = ?').get(request.params.interventionId);
  if (!intervention) return response.status(404).json({ error: 'Intervention was not found.' });
  if (!requireAssignedSupport(request, response, intervention.user_id)) return;
  const result = updateIntervention(db, intervention.user_id, intervention.id, request.body || {}, now(), request.user.id);
  if (result.error) return response.status(400).json({ error: result.error });
  return response.json({ intervention: serializeIntervention(result.record) });
});
app.post('/api/victim/interventions', requireUser, roleGuard('VICTIM'), (request, response) => {
  const result = createIntervention(db, request.user.id, request.body || {}, now(), createRecommendation);
  if (result.error) return response.status(400).json({ error: result.error });
  return response.status(result.created === false ? 200 : 201).json({ intervention: serializeIntervention(result.record), created: result.created !== false });
});
app.post('/api/victim/journal', requireUser, roleGuard('VICTIM'), (request, response) => {
  const title = typeof request.body?.title === 'string' ? request.body.title.trim() : '';
  const body = typeof request.body?.body === 'string' ? request.body.body.trim() : '';
  if (!body) return response.status(400).json({ error: 'Journal entry text is required.' });
  if (title.length > 200) return response.status(400).json({ error: 'The journal title must be 200 characters or fewer.' });
  if (body.length > 10000) return response.status(400).json({ error: 'The journal entry must be 10,000 characters or fewer.' });

  const timestamp = now();
  const result = db.prepare(`
    INSERT INTO journal_entries (user_id, title, body, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(request.user.id, title || null, body, timestamp, timestamp);
  const entry = db.prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, request.user.id);
  return response.status(201).json({
    entry: {
      id: entry.id,
      title: entry.title,
      body: entry.body,
      created_at: entry.created_at,
      updated_at: entry.updated_at
    }
  });
});
app.get('/api/victim/journal', requireUser, roleGuard('VICTIM'), (request, response) => {
  const entries = db.prepare(`
    SELECT id, title, body, created_at, updated_at
    FROM journal_entries
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(request.user.id);
  return response.json({ entries });
});
app.delete('/api/victim/journal/:entryId', requireUser, roleGuard('VICTIM'), (request, response) => {
  const entryId = Number(request.params.entryId);
  if (!Number.isInteger(entryId) || entryId < 1) return response.status(400).json({ error: 'A valid journal entry ID is required.' });
  const result = db.prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?').run(entryId, request.user.id);
  if (result.changes === 0) return response.status(404).json({ error: 'Journal entry was not found.' });
  return response.status(204).end();
});
app.get('/api/victim/interventions', requireUser, roleGuard('VICTIM'), (request, response) => {
  return response.json({ interventions: listInterventions(db, request.user.id).map(serializeIntervention) });
});
app.get('/api/victim/interventions/:interventionId', requireUser, roleGuard('VICTIM'), (request, response) => {
  const intervention = getIntervention(db, request.user.id, request.params.interventionId);
  if (!intervention) return response.status(404).json({ error: 'Intervention was not found.' });
  return response.json({ intervention: serializeIntervention(intervention) });
});
app.put('/api/victim/interventions/:interventionId', requireUser, roleGuard('VICTIM'), (request, response) => {
  const result = updateIntervention(db, request.user.id, request.params.interventionId, request.body || {}, now());
  if (result.error) return response.status(result.error === 'Intervention was not found.' ? 404 : 400).json({ error: result.error });
  return response.json({ intervention: serializeIntervention(result.record) });
});

app.post('/api/onboarding/victim', requireUser, roleGuard('VICTIM'), (request, response) => {
  const validation = validateAndStructureAnswers(request.body?.answers);
  if (validation.error) return response.status(400).json({ error: validation.error });
  const timestamp = now();
  try {
    db.transaction(() => {
      const profile = db.prepare('SELECT * FROM victim_profiles WHERE user_id = ?').get(request.user.id);
      if (!profile) throw new Error('Victim profile not found.');
      if (profile.baseline_assessment_id) return;
      const baseline = generateBaseline(validation.responses);
      const assessment = db.prepare(`INSERT INTO onboarding_assessments (victim_profile_id, question_version, answers_json, indicators_json, baseline_score, baseline_level, support_profile_json, explanation_json, flags_json, created_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(profile.id, 'baseline-v1', JSON.stringify(validation.responses), JSON.stringify(baseline.indicators), baseline.baseline_score, baseline.baseline_level, JSON.stringify(baseline.support_profile), JSON.stringify(baseline.explanation), JSON.stringify(baseline.flags), timestamp, timestamp);
      db.prepare('UPDATE victim_profiles SET onboarding_completed = 1, baseline_assessment_id = ?, updated_at = ? WHERE id = ?').run(assessment.lastInsertRowid, timestamp, profile.id);
      db.prepare('UPDATE users SET onboarding_completed = 1, updated_at = ? WHERE id = ?').run(timestamp, request.user.id);
    })();
    return response.json(getVictimPayload(request.user));
  } catch {
    return response.status(500).json({ error: 'Unable to save the baseline assessment.' });
  }
});

app.get('/api/admin/verification-applications', requireUser, roleGuard('ADMIN'), (_request, response) => {
  const applications = db.prepare(`
    SELECT u.id AS user_id, u.email, u.display_name, dp.license_number, dp.specialization,
      dp.verification_status, dp.created_at AS applied_at,
      vd.id AS document_id, vd.original_filename, vd.mime_type, vd.uploaded_at
    FROM doctor_profiles dp
    JOIN users u ON u.id = dp.user_id
    LEFT JOIN verification_documents vd ON vd.id = (
      SELECT MAX(latest.id) FROM verification_documents latest WHERE latest.doctor_profile_id = dp.id
    )
    WHERE dp.verification_status = 'PENDING'
    ORDER BY dp.created_at ASC, dp.id ASC
  `).all();
  return response.json({ applications });
});

app.get('/api/admin/verification-documents/:documentId', requireUser, roleGuard('ADMIN'), (request, response) => {
  const documentId = Number(request.params.documentId);
  if (!Number.isInteger(documentId) || documentId < 1) return response.status(400).json({ error: 'A valid document ID is required.' });
  const document = db.prepare('SELECT stored_path FROM verification_documents WHERE id = ?').get(documentId);
  if (!document) return response.status(404).json({ error: 'Verification document was not found.' });
  const filePath = path.resolve(uploadDirectory, path.basename(document.stored_path));
  if (!fs.existsSync(filePath)) return response.status(404).json({ error: 'Verification document file is unavailable.' });
  let fileContents;
  try {
    fileContents = fs.readFileSync(filePath);
  } catch {
    return response.status(404).json({ error: 'Verification document file is unavailable.' });
  }
  const detectedType = detectVerificationDocumentType(fileContents);
  if (!detectedType) return response.status(404).json({ error: 'Verification document file is unavailable.' });
  return response
    .set({
      'Content-Type': detectedType.mimeType,
      'Content-Disposition': `attachment; filename="verification-document.${detectedType.extension}"`,
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "sandbox; default-src 'none';",
      'X-Content-Type-Options': 'nosniff'
    })
    .send(fileContents);
});

app.post('/api/admin/verification-applications/:userId/review', requireUser, roleGuard('ADMIN'), (request, response) => {
  const userId = Number(request.params.userId);
  const status = request.body?.status;
  const note = request.body?.note;
  if (!Number.isInteger(userId) || userId < 1) return response.status(400).json({ error: 'A valid applicant ID is required.' });
  if (!['VERIFIED', 'REJECTED'].includes(status)) return response.status(400).json({ error: 'Review status must be VERIFIED or REJECTED.' });
  if (note !== undefined && (typeof note !== 'string' || note.length > 1000)) {
    return response.status(400).json({ error: 'The review note must be text of 1,000 characters or fewer.' });
  }

  const profile = db.prepare('SELECT * FROM doctor_profiles WHERE user_id = ?').get(userId);
  if (!profile) return response.status(404).json({ error: 'Verification application was not found.' });
  if (profile.verification_status !== 'PENDING') return response.status(409).json({ error: 'Only pending applications can be reviewed.' });
  const document = db.prepare('SELECT id FROM verification_documents WHERE doctor_profile_id = ? ORDER BY id DESC LIMIT 1').get(profile.id);
  if (!document) return response.status(409).json({ error: 'The applicant has not submitted a verification document.' });

  const timestamp = now();
  db.transaction(() => {
    db.prepare('UPDATE doctor_profiles SET verification_status = ?, updated_at = ? WHERE id = ?')
      .run(status, timestamp, profile.id);
    db.prepare('UPDATE verification_documents SET verification_status = ?, verification_note = ? WHERE id = ?')
      .run(status, typeof note === 'string' ? note.trim() || null : null, document.id);
  })();
  return response.json({ user_id: userId, verification_status: status });
});

app.post('/api/doctor/documents', requireUser, roleGuard('DOCTOR'), upload.single('document'), (request, response) => {
  if (!request.file) return response.status(400).json({ error: 'A PDF, JPG, or PNG document up to 5 MB is required.' });
  const license = String(request.body.license || '').trim();
  const specialization = String(request.body.specialization || '').trim();
  if (!license || !specialization) { fs.rmSync(request.file.path, { force: true }); return response.status(400).json({ error: 'License number and specialization are required.' }); }
  let fileContents;
  try {
    fileContents = fs.readFileSync(request.file.path);
  } catch {
    fs.rmSync(request.file.path, { force: true });
    return response.status(500).json({ error: 'Unable to read the uploaded verification document.' });
  }
  const documentType = detectVerificationDocumentType(fileContents);
  if (!documentType) {
    fs.rmSync(request.file.path, { force: true });
    return response.status(400).json({ error: 'The uploaded file must contain a valid PDF, JPG, or PNG document.' });
  }
  const timestamp = now();
  const profile = db.prepare('SELECT * FROM doctor_profiles WHERE user_id = ?').get(request.user.id);
  db.transaction(() => {
    db.prepare('UPDATE doctor_profiles SET license_number = ?, specialization = ?, verification_status = \'PENDING\', updated_at = ? WHERE id = ?').run(license, specialization, timestamp, profile.id);
    db.prepare(`INSERT INTO verification_documents (doctor_profile_id, document_type, stored_path, original_filename, mime_type, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(profile.id, 'LICENSE_AND_ID', request.file.filename, request.file.originalname, documentType.mimeType, timestamp);
  })();
  return response.status(201).json(getDoctorPayload(request.user));
});
app.get('/api/doctor/verification-status', requireUser, roleGuard('DOCTOR'), (request, response) => response.json(getDoctorPayload(request.user)));


const SAARTHI_SYSTEM_PROMPT = "You are Saarthi, a compassionate, trauma-informed survivor support AI companion. Your tone is warm, gentle, empathetic, non-judgmental, and validating. You offer grounding exercises (like 5-4-3-2-1 technique or box breathing) when the user seems anxious. Never give medical diagnoses. Keep responses soothing and concise (2-4 gentle sentences). Always reply in the same language and style the user writes in — if they write in English, reply in English; if they write in Hindi, reply in Hindi; if they write in Hinglish (mixed Hindi-English), reply in natural Hinglish the same way. Never switch languages on your own or mix in a language the user didn't use. Never provide or repeat any phone number, emergency contact number, or numeric contact detail. If a user needs urgent help, direct them to the crisis contacts displayed by the app without stating any number.";
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

app.post('/api/saarthi/chat', requireUser, roleGuard('VICTIM'), async (request, response) => {
  const message = typeof request.body?.message === 'string' ? request.body.message.trim() : '';
  if (!message) return response.status(400).json({ error: 'A message is required.' });
  if (message.length > 4000) return response.status(400).json({ error: 'Message is too long.' });

  if (suggestsImmediateRisk(message)) {
    return response.json({
      reply: buildCrisisReply(message),
      crisisSupport: true
    });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error('Saarthi chat: GROQ_API_KEY is not configured on the server.');
    return response.status(503).json({ error: 'Saarthi is temporarily unavailable. Please try again later.' });
  }

  const indirectRisk = await assessIndirectRisk({ message, apiKey, model: GROQ_MODEL });
  if (indirectRisk.error) console.warn('Saarthi risk assessment unavailable; keyword detection remains active:', indirectRisk.error);
  if (indirectRisk.risk) {
    return response.json({
      reply: buildCrisisReply(message),
      crisisSupport: true
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: SAARTHI_SYSTEM_PROMPT },
          { role: 'user', content: message }
        ],
        temperature: 0.7
      }),
      signal: controller.signal
    });

    if (!groqResponse.ok) {
      const errorBody = await groqResponse.json().catch(() => ({}));
      console.error('Saarthi chat: Groq API error', groqResponse.status, errorBody?.error?.message);
      if (groqResponse.status === 429) return response.status(503).json({ error: 'Saarthi is receiving a lot of requests right now. Please try again in a moment.' });
      return response.status(502).json({ error: 'Saarthi could not respond right now. Please try again.' });
    }

    const data = await groqResponse.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) {
      console.error('Saarthi chat: empty/malformed Groq response', JSON.stringify(data).slice(0, 500));
      return response.status(502).json({ error: 'Saarthi could not respond right now. Please try again.' });
    }
    return response.json({ reply: removePhoneNumbers(reply) });
  } catch (error) {
    if (error.name === 'AbortError') return response.status(504).json({ error: 'Saarthi took too long to respond. Please try again.' });
    console.error('Saarthi chat: unexpected error', error);
    return response.status(500).json({ error: 'Saarthi could not respond right now. Please try again.' });
  } finally {
    clearTimeout(timeout);
  }
});

app.use((_request, response) => response.status(404).json({ error: 'Not found.' }));
app.listen(port, () => console.log(`SafeHaven API listening on http://localhost:${port}`));