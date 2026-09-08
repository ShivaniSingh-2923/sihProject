export const ATTENTION_PRIORITY_ENGINE_VERSION = 'v1-transparent-rules';

export const PRIORITY_THRESHOLDS = Object.freeze({
  MODERATE: 40,
  HIGH: 70,
  INSUFFICIENT_DATA_CAP: 59
});

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));
const finiteNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : null;

const journeyWeights = Object.freeze({
  ONBOARDING: 0,
  INVESTIGATION: 3,
  HEARING_TRIAL: 5,
  REHABILITATION: 1,
  COMPENSATION: 2,
  CASE_CLOSED: 0
});

const priorityForScore = (score) => score >= PRIORITY_THRESHOLDS.HIGH
  ? 'HIGH'
  : score >= PRIORITY_THRESHOLDS.MODERATE
    ? 'MODERATE'
    : 'LOW';

const velocityContribution = (velocity) => {
  if (velocity === null) return 0;
  return velocity > 0 ? Math.min(15, velocity * 5) : Math.max(-5, velocity * 2);
};

/**
 * Score for human review attention, not diagnosis or medical risk.
 *
 * score = DDI x 0.60
 *       + worsening trend 20, improving trend -10, stable trend 0
 *       + velocity: positive points/day x 5 (capped at +15), negative x 2 (capped at -5)
 *       + journey context: hearing 5, investigation 3, compensation 2, rehabilitation 1
 *       + baseline comparison: +5 when DDI is >=10 above baseline, -5 when <=10 below
 *
 * Scores are LOW (0-39), MODERATE (40-69), or HIGH (70-100). When the trend is
 * INSUFFICIENT_DATA, the score is capped at 59 so missing history cannot become HIGH.
 */
export const calculateAttentionPriority = ({ latestDdi, trend, journey, baseline } = {}) => {
  const ddiScore = finiteNumber(latestDdi?.score ?? latestDdi?.ddi_score);
  const baselineScore = finiteNumber(baseline?.score ?? baseline?.baseline_score);
  const velocity = finiteNumber(trend?.distress_velocity);
  const hasInsufficientTrend = trend?.status === 'INSUFFICIENT_DATA' || !trend?.status;
  const factors = [];

  if (ddiScore === null) {
    return {
      priority: 'LOW',
      score: 0,
      factors: ['No persisted DDI is available yet.'],
      explanation: 'Human-attention priority is not elevated because there is no persisted DDI to review yet.',
      calculated_at: new Date().toISOString(),
      engine_version: ATTENTION_PRIORITY_ENGINE_VERSION,
      data_status: 'INSUFFICIENT_DATA'
    };
  }

  let score = ddiScore * 0.60;
  factors.push(`Latest DDI is ${ddiScore}/100.`);

  if (trend?.status === 'WORSENING') {
    score += 20;
    factors.push('Recent DDI trend is worsening.');
  } else if (trend?.status === 'IMPROVING') {
    score -= 10;
    factors.push('Recent DDI trend is improving.');
  } else if (trend?.status === 'STABLE') {
    factors.push('Recent DDI trend is stable.');
  } else {
    factors.push('More than one DDI point is needed to assess a trend.');
  }

  const velocityPoints = velocityContribution(velocity);
  if (velocity !== null && velocityPoints !== 0) {
    score += velocityPoints;
    factors.push(`DDI velocity is ${velocity > 0 ? '+' : ''}${velocity} points per day.`);
  }

  const journeyStage = journey?.current_stage;
  const journeyPoints = journeyWeights[journeyStage] || 0;
  if (journeyPoints > 0) {
    score += journeyPoints;
    factors.push(`${journeyStage.replaceAll('_', ' ')} adds contextual review weight.`);
  }

  if (baselineScore !== null) {
    const baselineDifference = ddiScore - baselineScore;
    if (baselineDifference >= 10) {
      score += 5;
      factors.push(`Latest DDI is ${Math.round(baselineDifference)} points above the baseline.`);
    } else if (baselineDifference <= -10) {
      score -= 5;
      factors.push(`Latest DDI is ${Math.abs(Math.round(baselineDifference))} points below the baseline.`);
    }
  }

  let finalScore = clamp(score);
  if (hasInsufficientTrend) {
    finalScore = Math.min(finalScore, PRIORITY_THRESHOLDS.INSUFFICIENT_DATA_CAP);
    factors.push('Priority is capped at MODERATE until enough DDI history exists for a trend.');
  }

  const priority = priorityForScore(finalScore);
  return {
    priority,
    score: finalScore,
    factors: factors.slice(0, 4),
    explanation: `This is a transparent human-attention signal based on the latest DDI, available trend and velocity, journey context, and baseline comparison when available. Current result: ${priority}.`,
    calculated_at: new Date().toISOString(),
    engine_version: ATTENTION_PRIORITY_ENGINE_VERSION,
    data_status: hasInsufficientTrend ? 'INSUFFICIENT_TREND_DATA' : 'SUFFICIENT_DATA'
  };
};