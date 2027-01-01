export const INTERVENTION_STATUSES = Object.freeze(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'FOLLOW_UP_REQUIRED', 'CLOSED']);
export const INTERVENTION_TYPES = Object.freeze(['COUNSELLOR_CONTACT', 'SUPPORT_CHECK_IN', 'CASE_STATUS_FOLLOW_UP', 'JOURNEY_SPECIFIC_SUPPORT', 'OTHER_SUPPORT']);
export const FOLLOW_UP_STATUSES = Object.freeze(['NOT_SCHEDULED', 'PENDING', 'COMPLETED', 'NOT_REQUIRED']);

const RECOMMENDATION_TYPES = new Set(['SUPPORT_CHECK_IN', 'COUNSELLOR_REVIEW', 'CASE_STATUS_FOLLOW_UP', 'JOURNEY_SPECIFIC_SUPPORT', 'NO_ADDITIONAL_ACTION']);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const normalizeEnum = (value) => typeof value === 'string' ? value.trim().toUpperCase() : '';
const validateDate = (value) => {
  if (value === null || value === undefined || value === '') return true;
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export const validateInterventionInput = (payload = {}, { partial = false } = {}) => {
  const errors = [];
  const result = {};
  if (!partial || hasOwn(payload, 'support_type')) {
    result.support_type = normalizeEnum(payload.support_type);
    if (!INTERVENTION_TYPES.includes(result.support_type)) errors.push(`support_type must be one of: ${INTERVENTION_TYPES.join(', ')}.`);
  }
  if (!partial || hasOwn(payload, 'status')) {
    result.status = normalizeEnum(payload.status);
    if (!INTERVENTION_STATUSES.includes(result.status)) errors.push(`status must be one of: ${INTERVENTION_STATUSES.join(', ')}.`);
  }
  if (hasOwn(payload, 'notes')) {
    if (payload.notes !== null && typeof payload.notes !== 'string') errors.push('notes must be text.');
    result.notes = payload.notes === null ? null : typeof payload.notes === 'string' ? payload.notes.trim() : null;
    if (result.notes && result.notes.length > 5000) errors.push('notes must be 5,000 characters or fewer.');
  }
  if (hasOwn(payload, 'outcome_summary')) {
    if (payload.outcome_summary !== null && typeof payload.outcome_summary !== 'string') errors.push('outcome_summary must be text.');
    result.outcome_summary = payload.outcome_summary === null ? null : typeof payload.outcome_summary === 'string' ? payload.outcome_summary.trim() : null;
    if (result.outcome_summary && result.outcome_summary.length > 5000) errors.push('outcome_summary must be 5,000 characters or fewer.');
  }
  if (hasOwn(payload, 'follow_up_date')) {
    result.follow_up_date = payload.follow_up_date || null;
    if (!validateDate(result.follow_up_date)) errors.push('follow_up_date must use YYYY-MM-DD.');
  }
  if (hasOwn(payload, 'follow_up_status')) {
    result.follow_up_status = normalizeEnum(payload.follow_up_status);
    if (!FOLLOW_UP_STATUSES.includes(result.follow_up_status)) errors.push(`follow_up_status must be one of: ${FOLLOW_UP_STATUSES.join(', ')}.`);
  }
  if (hasOwn(payload, 'related_alert_id')) {
    result.related_alert_id = payload.related_alert_id === null || payload.related_alert_id === '' ? null : Number(payload.related_alert_id);
    if (result.related_alert_id !== null && (!Number.isInteger(result.related_alert_id) || result.related_alert_id < 1)) errors.push('related_alert_id must be a positive integer.');
  }
  if (hasOwn(payload, 'recommendation_type')) {
    result.recommendation_type = normalizeEnum(payload.recommendation_type);
    if (!RECOMMENDATION_TYPES.has(result.recommendation_type)) errors.push('recommendation_type is not supported.');
  }
  if (partial && Object.keys(result).length === 0) errors.push('At least one intervention field is required.');
  return errors.length > 0 ? { errors } : { value: result };
};

const getOwnedAlert = (database, userId, alertId) => database.prepare('SELECT * FROM alerts WHERE id = ? AND user_id = ?').get(alertId, userId);

export const serializeIntervention = (record) => ({
  id: record.id,
  victim_user_id: record.user_id,
  created_by_user_id: record.created_by_user_id || null,
  updated_by_user_id: record.updated_by_user_id || null,
  related_alert_id: record.related_alert_id,
  recommendation_type: record.recommendation_type,
  support_type: record.support_type,
  status: record.status,
  notes: record.notes,
  outcome_summary: record.outcome_summary,
  follow_up_date: record.follow_up_date,
  follow_up_status: record.follow_up_status,
  created_at: record.created_at,
  updated_at: record.updated_at
});

export const createIntervention = (database, userId, payload, timestamp, recommendationResolver, actorUserId = userId) => {
  const validation = validateInterventionInput(payload);
  if (validation.errors) return { error: validation.errors.join(' ') };
  const input = validation.value;
  let recommendationType = input.recommendation_type || null;
  if (input.recommendation_type && !input.related_alert_id) return { error: 'recommendation_type requires related_alert_id.' };
  if (input.related_alert_id) {
    const alert = getOwnedAlert(database, userId, input.related_alert_id);
    if (!alert) return { error: 'Related alert was not found.' };
    const expected = recommendationResolver(alert)?.recommendation_type || null;
    if (recommendationType && recommendationType !== expected) return { error: 'recommendation_type does not match the related alert recommendation.' };
    recommendationType = expected;
  }
  const duplicate = database.prepare(`
    SELECT * FROM interventions
    WHERE user_id = ? AND related_alert_id IS ? AND support_type = ? AND status = ?
      AND COALESCE(notes, '') = COALESCE(?, '') AND COALESCE(follow_up_date, '') = COALESCE(?, '')
  `).get(userId, input.related_alert_id ?? null, input.support_type, input.status, input.notes ?? null, input.follow_up_date ?? null);
  if (duplicate) return { record: duplicate, created: false };
  const result = database.prepare(`
    INSERT INTO interventions (user_id, created_by_user_id, updated_by_user_id, related_alert_id, recommendation_type, support_type, status, notes, outcome_summary, follow_up_date, follow_up_status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userId, actorUserId, actorUserId, input.related_alert_id ?? null, recommendationType, input.support_type, input.status, input.notes || null, input.outcome_summary || null, input.follow_up_date || null, input.follow_up_status || 'NOT_SCHEDULED', timestamp, timestamp);
  return { record: database.prepare('SELECT * FROM interventions WHERE id = ?').get(result.lastInsertRowid), created: true };
};

export const updateIntervention = (database, userId, interventionId, payload, timestamp, actorUserId = userId) => {
  const validation = validateInterventionInput(payload, { partial: true });
  if (validation.errors) return { error: validation.errors.join(' ') };
  const existing = database.prepare('SELECT * FROM interventions WHERE id = ? AND user_id = ?').get(interventionId, userId);
  if (!existing) return { error: 'Intervention was not found.' };
  const next = { ...existing, ...validation.value };
  database.prepare(`
    UPDATE interventions SET support_type = ?, status = ?, notes = ?, outcome_summary = ?, follow_up_date = ?, follow_up_status = ?, related_alert_id = ?, recommendation_type = ?, updated_by_user_id = ?, updated_at = ?
    WHERE id = ? AND user_id = ?
  `).run(next.support_type, next.status, next.notes || null, next.outcome_summary || null, next.follow_up_date || null, next.follow_up_status || 'NOT_SCHEDULED', next.related_alert_id ?? null, next.recommendation_type ?? null, actorUserId, timestamp, interventionId, userId);
  return { record: database.prepare('SELECT * FROM interventions WHERE id = ? AND user_id = ?').get(interventionId, userId) };
};

export const listInterventions = (database, userId) => database.prepare('SELECT * FROM interventions WHERE user_id = ? ORDER BY updated_at DESC, id DESC').all(userId);
export const getIntervention = (database, userId, interventionId) => database.prepare('SELECT * FROM interventions WHERE id = ? AND user_id = ?').get(interventionId, userId);