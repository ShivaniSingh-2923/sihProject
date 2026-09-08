import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAttentionPriority } from './attentionPriorityEngine.js';

const input = ({ score, status = 'STABLE', velocity = 0, stage = 'ONBOARDING', baseline = null }) => ({
  latestDdi: { score },
  trend: { status, distress_velocity: velocity },
  journey: { current_stage: stage },
  baseline: baseline === null ? null : { score: baseline }
});

test('low, moderate, and high scores are deterministic', () => {
  assert.equal(calculateAttentionPriority(input({ score: 20 })).priority, 'LOW');
  assert.equal(calculateAttentionPriority(input({ score: 60, stage: 'HEARING_TRIAL' })).priority, 'MODERATE');
  assert.equal(calculateAttentionPriority(input({ score: 90, status: 'WORSENING', velocity: 4 })).priority, 'HIGH');
});

test('worsening trend increases priority and improving trend reduces it', () => {
  const worsening = calculateAttentionPriority(input({ score: 55, status: 'WORSENING', velocity: 2 }));
  const improving = calculateAttentionPriority(input({ score: 55, status: 'IMPROVING', velocity: -2 }));
  assert.ok(worsening.score > improving.score);
  assert.notEqual(improving.priority, 'HIGH');
});

test('insufficient trend data is explicit and cannot produce high priority', () => {
  const result = calculateAttentionPriority({ latestDdi: { score: 100 }, trend: { status: 'INSUFFICIENT_DATA', distress_velocity: null }, journey: { current_stage: 'HEARING_TRIAL' } });
  assert.equal(result.data_status, 'INSUFFICIENT_TREND_DATA');
  assert.notEqual(result.priority, 'HIGH');
  assert.ok(result.factors.some((factor) => factor.includes('capped')));
});

test('no DDI returns low priority without inventing a score', () => {
  const result = calculateAttentionPriority({ trend: { status: 'INSUFFICIENT_DATA' }, journey: { current_stage: 'INVESTIGATION' } });
  assert.equal(result.priority, 'LOW');
  assert.equal(result.score, 0);
  assert.equal(result.data_status, 'INSUFFICIENT_DATA');
});