import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAlert, getAlertDecision, makeConditionKey } from './alertEngine.js';

test('high priority creates a human review alert', () => {
  const decision = getAlertDecision({ priority: 'HIGH', trend: 'STABLE', velocity: 0, dataStatus: 'SUFFICIENT_DATA' });
  assert.equal(decision.shouldCreate, true);
  assert.equal(decision.alertType, 'HIGH_ATTENTION_REVIEW');
});

test('low, insufficient, and non-worsening moderate states do not alert', () => {
  assert.equal(getAlertDecision({ priority: 'LOW', trend: 'WORSENING', velocity: 5, dataStatus: 'SUFFICIENT_DATA' }).shouldCreate, false);
  assert.equal(getAlertDecision({ priority: 'HIGH', trend: 'INSUFFICIENT_DATA', velocity: null, dataStatus: 'INSUFFICIENT_TREND_DATA' }).shouldCreate, false);
  assert.equal(getAlertDecision({ priority: 'MODERATE', trend: 'STABLE', velocity: 4, dataStatus: 'SUFFICIENT_DATA' }).shouldCreate, false);
});

test('moderate worsening velocity creates a distinct condition', () => {
  const first = makeConditionKey({ priority: 'MODERATE', score: 52, trend: 'WORSENING', velocity: 1.5, journeyStage: 'INVESTIGATION', latestDdiId: 2 });
  const second = makeConditionKey({ priority: 'MODERATE', score: 58, trend: 'WORSENING', velocity: 2, journeyStage: 'HEARING_TRIAL', latestDdiId: 3 });
  assert.notEqual(first, second);
  const alert = buildAlert({
    userId: 7,
    caseReference: 'AW-TEST',
    priorityResult: { priority: 'MODERATE', score: 52, data_status: 'SUFFICIENT_DATA' },
    explanation: { summary: 'Review the current context.', factors: [{ signal: 'Worsening DDI trend', effect: '+20 points', reason: 'Review context.' }] },
    trend: { status: 'WORSENING', distress_velocity: 1.5 },
    journeyStage: 'INVESTIGATION',
    latestDdiId: 2
  });
  assert.equal(alert.alert_type, 'WORSENING_MODERATE_REVIEW');
});