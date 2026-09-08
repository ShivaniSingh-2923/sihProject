export const EXPLAINABILITY_ENGINE_VERSION = 'v1-attention-rules';

const formatEffect = (value) => `${value > 0 ? '+' : ''}${value} points`;
const finiteNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : null;

const factor = (signal, effect, reason) => ({
  signal,
  effect: formatEffect(effect),
  reason
});

/**
 * Explains only the deterministic Feature 8 attention-priority rules.
 * Every factor is derived from a Feature 8 input or its returned scoring factor.
 */
export const explainAttentionPriority = ({ priorityResult, latestDdi, trend, journey, baseline } = {}) => {
  const factors = [];
  const positiveSignals = [];
  const ddiScore = finiteNumber(latestDdi?.score ?? latestDdi?.ddi_score);
  const baselineScore = finiteNumber(baseline?.score ?? baseline?.baseline_score);
  const velocity = finiteNumber(trend?.distress_velocity);
  const priorityFactors = priorityResult?.factors || [];

  if (ddiScore === null) {
    return {
      summary: 'There is not enough persisted DDI information to produce an elevated attention priority.',
      factors: [{ signal: 'DDI unavailable', effect: '0 points', reason: 'No persisted DDI was available, so no DDI contribution was invented.' }],
      positive_signals: [],
      data_status: 'INSUFFICIENT_DATA',
      generated_at: new Date().toISOString(),
      version: EXPLAINABILITY_ENGINE_VERSION
    };
  }

  factors.push(factor(`DDI ${latestDdi?.level || 'signal'} at ${ddiScore}/100`, ddiScore * 0.60, 'The latest persisted DDI is the largest component of the human-attention score.'));

  if (trend?.status === 'WORSENING') {
    factors.push(factor('Worsening DDI trend', 20, 'A worsening recent trend increases the need for human review of the current context.'));
  } else if (trend?.status === 'IMPROVING') {
    positiveSignals.push(factor('Improving DDI trend', -10, 'An improving recent trend reduces the attention score contribution.'));
  } else if (trend?.status === 'STABLE') {
    positiveSignals.push(factor('Stable DDI trend', 0, 'A stable recent trend does not add attention weight.'));
  } else {
    factors.push(factor('Trend data insufficient', 0, 'More than one persisted DDI point is needed to assess a trend; no trend increase was applied.'));
  }

  if (velocity !== null) {
    const velocityEffect = velocity > 0 ? Math.min(15, velocity * 5) : Math.max(-5, velocity * 2);
    if (velocityEffect > 0) {
      factors.push(factor(`DDI velocity ${velocity > 0 ? '+' : ''}${velocity} points/day`, velocityEffect, 'A positive rate of change adds attention weight because the DDI is increasing over time.'));
    } else if (velocityEffect < 0) {
      positiveSignals.push(factor(`DDI velocity ${velocity} points/day`, velocityEffect, 'A negative rate of change reduces the attention score contribution.'));
    }
  } else {
    positiveSignals.push(factor('Velocity unavailable', 0, 'No velocity was applied because the available history cannot support one.'));
  }

  const stage = journey?.current_stage;
  const stageWeights = { HEARING_TRIAL: 5, INVESTIGATION: 3, COMPENSATION: 2, REHABILITATION: 1 };
  if (stageWeights[stage]) {
    factors.push(factor(`Journey stage ${stage.replaceAll('_', ' ')}`, stageWeights[stage], 'This stage adds a small contextual weight for human review.'));
  } else if (!stage) {
    positiveSignals.push(factor('Journey stage unavailable', 0, 'No journey-context weight was applied because no current stage is stored.'));
  }

  if (baselineScore !== null) {
    const difference = ddiScore - baselineScore;
    if (difference >= 10) factors.push(factor(`DDI ${Math.round(difference)} points above baseline`, 5, 'A material increase from the available baseline adds attention weight.'));
    else if (difference <= -10) positiveSignals.push(factor(`DDI ${Math.abs(Math.round(difference))} points below baseline`, -5, 'A material decrease from the available baseline reduces the attention score contribution.'));
  } else {
    positiveSignals.push(factor('Baseline unavailable', 0, 'No baseline comparison was applied because no persisted baseline was available.'));
  }

  if (priorityResult?.data_status === 'INSUFFICIENT_TREND_DATA') {
    positiveSignals.push(factor('Insufficient trend history', 0, 'The Feature 8 score is capped below HIGH until enough persisted DDI history exists.'));
  }

  const summary = `Priority is ${priorityResult?.priority || 'LOW'} at ${priorityResult?.score ?? 0}/100 based on the persisted DDI and available trend, velocity, journey, and baseline signals.`;
  return {
    summary,
    factors: factors.slice(0, 4),
    positive_signals: positiveSignals.slice(0, 4),
    data_status: priorityResult?.data_status || 'INSUFFICIENT_DATA',
    generated_at: new Date().toISOString(),
    version: EXPLAINABILITY_ENGINE_VERSION,
    priority_factors_used: priorityFactors
  };
};