import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAttentionPriority } from './attentionPriorityEngine.js';
import { explainAttentionPriority } from './explainabilityEngine.js';

const calculate = (input) => {
  const priority = calculateAttentionPriority(input);
  return { priorityResult: priority, ...input };
};

test('explanation traces worsening high priority inputs', () => {
  const explanation = explainAttentionPriority(calculate({
    latestDdi: { score: 90, level: 'ELEVATED' },
    trend: { status: 'WORSENING', distress_velocity: 4 },
    journey: { current_stage: 'HEARING_TRIAL' },
    baseline: { score: 60 }
  }));
  assert.equal(explanation.factors.some((item) => item.signal.includes('Worsening')), true);
  assert.equal(explanation.factors.some((item) => item.signal.includes('velocity')), true);
  assert.equal(explanation.data_status, 'SUFFICIENT_DATA');
});

test('improving and insufficient signals are separated from contributing factors', () => {
  const improving = explainAttentionPriority(calculate({
    latestDdi: { score: 55, level: 'MODERATE' },
    trend: { status: 'IMPROVING', distress_velocity: -2 },
    journey: { current_stage: 'ONBOARDING' },
    baseline: { score: 60 }
  }));
  assert.equal(improving.factors.some((item) => item.signal.includes('Improving')), false);
  assert.equal(improving.positive_signals.some((item) => item.signal.includes('Improving')), true);

  const insufficient = explainAttentionPriority(calculate({
    latestDdi: { score: 80, level: 'ELEVATED' },
    trend: { status: 'INSUFFICIENT_DATA', distress_velocity: null },
    journey: { current_stage: null },
    baseline: null
  }));
  assert.equal(insufficient.data_status, 'INSUFFICIENT_TREND_DATA');
  assert.equal(insufficient.positive_signals.some((item) => item.signal.includes('Insufficient')), true);
});

test('missing DDI produces an explicit non-fabricated explanation', () => {
  const explanation = explainAttentionPriority({ priorityResult: { priority: 'LOW', score: 0 }, trend: { status: 'INSUFFICIENT_DATA' } });
  assert.equal(explanation.data_status, 'INSUFFICIENT_DATA');
  assert.equal(explanation.factors[0].signal, 'DDI unavailable');
});