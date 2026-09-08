export const TREND_ENGINE_VERSION = 'v1-deterministic';
export const MINIMUM_DATA_POINTS = 2;
export const STABLE_VELOCITY_THRESHOLD = 1;

const millisecondsPerDay = 1000 * 60 * 60 * 24;
const formatElapsedDays = (days) => days < 0.1 ? '<0.1' : days.toFixed(1);

const normalizeHistory = (rows) => rows
  .map((row) => ({
    id: row.id,
    checkin_id: row.checkin_id,
    score: Number(row.ddi_score ?? row.score),
    calculated_at: row.calculated_at,
    journey_stage: row.journey_stage || null
  }))
  .filter((row) => Number.isFinite(row.score) && row.calculated_at && !Number.isNaN(Date.parse(row.calculated_at)))
  .sort((left, right) => {
    const timeDifference = Date.parse(left.calculated_at) - Date.parse(right.calculated_at);
    return timeDifference || Number(left.id) - Number(right.id);
  });

const insufficientResult = (history) => ({
  status: 'INSUFFICIENT_DATA',
  distress_velocity: null,
  velocity_unit: 'DDI points per day',
  data_points: history.length,
  latest: history.at(-1) || null,
  previous: history.at(-2) || null,
  explanation: `Trend and distress velocity need at least ${MINIMUM_DATA_POINTS} persisted DDI check-ins. Current history contains ${history.length}.`,
  engine_version: TREND_ENGINE_VERSION
});

export const calculateTrend = (rows = []) => {
  const history = normalizeHistory(rows);
  if (history.length < MINIMUM_DATA_POINTS) return { ...insufficientResult(history), history };

  const previous = history.at(-2);
  const latest = history.at(-1);
  const elapsedDays = (Date.parse(latest.calculated_at) - Date.parse(previous.calculated_at)) / millisecondsPerDay;
  if (elapsedDays <= 0) return { ...insufficientResult(history), history, latest, previous };

  const distressVelocity = (latest.score - previous.score) / elapsedDays;
  const roundedVelocity = Math.round(distressVelocity * 100) / 100;
  const status = roundedVelocity > STABLE_VELOCITY_THRESHOLD
    ? 'WORSENING'
    : roundedVelocity < -STABLE_VELOCITY_THRESHOLD
      ? 'IMPROVING'
      : 'STABLE';
  const direction = status === 'STABLE' ? 'has remained broadly stable' : status === 'IMPROVING' ? 'has decreased' : 'has increased';

  return {
    status,
    distress_velocity: roundedVelocity,
    velocity_unit: 'DDI points per day',
    data_points: history.length,
    latest,
    previous,
    explanation: `The DDI ${direction} from ${previous.score}/100 to ${latest.score}/100 over ${formatElapsedDays(elapsedDays)} days.`,
    engine_version: TREND_ENGINE_VERSION,
    history
  };
};

export const getTrendHistory = (database, userId) => database.prepare(`
  SELECT d.id, d.checkin_id, d.ddi_score, d.calculated_at
    , c.journey_stage
  FROM ddis d
  JOIN checkins c ON c.id = d.checkin_id
  WHERE d.user_id = ? AND c.user_id = ?
  ORDER BY d.calculated_at ASC, d.id ASC
`).all(userId, userId);