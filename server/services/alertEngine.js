export const ALERT_ENGINE_VERSION = 'v1-human-review-rules';
export const ALERT_STATUS = Object.freeze(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']);

const MODERATE_VELOCITY_THRESHOLD = 1;

const isModerateReviewCondition = ({ priority, trend, velocity }) => priority === 'MODERATE'
  && trend === 'WORSENING'
  && Number.isFinite(Number(velocity))
  && Number(velocity) > MODERATE_VELOCITY_THRESHOLD;

export const getAlertDecision = ({ priority, trend, velocity, dataStatus } = {}) => {
  if (dataStatus === 'INSUFFICIENT_DATA' || dataStatus === 'INSUFFICIENT_TREND_DATA' || trend === 'INSUFFICIENT_DATA' || !priority) {
    return { shouldCreate: false, reason: 'Attention data is insufficient.' };
  }
  if (priority === 'HIGH') {
    return { shouldCreate: true, alertType: 'HIGH_ATTENTION_REVIEW', title: 'Human review requested' };
  }
  if (isModerateReviewCondition({ priority, trend, velocity })) {
    return { shouldCreate: true, alertType: 'WORSENING_MODERATE_REVIEW', title: 'Human review requested' };
  }
  return { shouldCreate: false, reason: 'Current attention priority does not meet the alert rule.' };
};

export const makeConditionKey = ({ priority, score, trend, velocity, journeyStage, latestDdiId }) => [
  priority || 'NONE',
  score ?? 'NONE',
  trend || 'NONE',
  velocity ?? 'NONE',
  journeyStage || 'NONE',
  latestDdiId || 'NONE'
].join('|');

export const buildAlert = ({ userId, caseReference, priorityResult, explanation, trend, journeyStage, latestDdiId }) => {
  const decision = getAlertDecision({
    priority: priorityResult.priority,
    trend: trend.status,
    velocity: trend.distress_velocity,
    dataStatus: priorityResult.data_status
  });
  if (!decision.shouldCreate) return null;

  return {
    user_id: userId,
    case_reference: caseReference,
    condition_key: makeConditionKey({ priority: priorityResult.priority, score: priorityResult.score, trend: trend.status, velocity: trend.distress_velocity, journeyStage, latestDdiId }),
    priority: priorityResult.priority,
    alert_type: decision.alertType,
    title: decision.title,
    explanation: explanation.summary,
    factors_json: JSON.stringify(explanation.factors),
    journey_stage: journeyStage || null,
    status: 'OPEN',
    created_at: new Date().toISOString(),
    engine_version: ALERT_ENGINE_VERSION
  };
};

export const ensureAlert = (database, alert) => {
  if (!alert) return null;
  const existing = database.prepare('SELECT * FROM alerts WHERE user_id = ? AND condition_key = ?').get(alert.user_id, alert.condition_key);
  if (existing) return existing;
  const result = database.prepare(`
    INSERT INTO alerts (user_id, case_reference, condition_key, priority, alert_type, title, explanation, factors_json, journey_stage, status, created_at, engine_version)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(alert.user_id, alert.case_reference, alert.condition_key, alert.priority, alert.alert_type, alert.title, alert.explanation, alert.factors_json, alert.journey_stage, alert.status, alert.created_at, alert.engine_version);
  return database.prepare('SELECT * FROM alerts WHERE id = ?').get(result.lastInsertRowid);
};

export const serializeAlert = (alert) => ({
  id: alert.id,
  case_reference: alert.case_reference,
  priority: alert.priority,
  alert_type: alert.alert_type,
  title: alert.title,
  explanation: alert.explanation,
  factors: JSON.parse(alert.factors_json),
  journey_stage: alert.journey_stage,
  created_at: alert.created_at,
  status: alert.status,
  engine_version: alert.engine_version
});