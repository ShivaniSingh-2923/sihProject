export const JOURNEY_ENGINE_VERSION = 'v1-stage-history';

export const JOURNEY_STAGES = Object.freeze([
  'ONBOARDING',
  'INVESTIGATION',
  'HEARING_TRIAL',
  'REHABILITATION',
  'COMPENSATION',
  'CASE_CLOSED'
]);

export const JOURNEY_STAGE_LABELS = Object.freeze({
  ONBOARDING: 'Onboarding',
  INVESTIGATION: 'Investigation',
  HEARING_TRIAL: 'Hearing / trial',
  REHABILITATION: 'Rehabilitation',
  COMPENSATION: 'Compensation',
  CASE_CLOSED: 'Case closed'
});

export const isJourneyStage = (stage) => JOURNEY_STAGES.includes(stage);

export const validateJourneyStage = (stage) => {
  const normalizedStage = typeof stage === 'string' ? stage.trim().toUpperCase() : '';
  return isJourneyStage(normalizedStage)
    ? { stage: normalizedStage }
    : { error: `Journey stage must be one of: ${JOURNEY_STAGES.join(', ')}.` };
};

export const serializeJourney = (journey, history = []) => ({
  current_stage: journey?.current_stage || null,
  current_stage_label: journey?.current_stage ? JOURNEY_STAGE_LABELS[journey.current_stage] : null,
  updated_at: journey?.updated_at || null,
  history: history.map((entry) => ({
    stage: entry.stage,
    stage_label: JOURNEY_STAGE_LABELS[entry.stage],
    changed_at: entry.changed_at
  })),
  engine_version: JOURNEY_ENGINE_VERSION
});

export const getJourney = (database, userId) => {
  const journey = database.prepare('SELECT current_stage, updated_at FROM case_journeys WHERE user_id = ?').get(userId);
  const history = database.prepare('SELECT stage, changed_at FROM journey_stage_history WHERE user_id = ? ORDER BY changed_at ASC, id ASC').all(userId);
  return serializeJourney(journey, history);
};