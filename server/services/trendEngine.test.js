import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTrend } from './trendEngine.js';

const point = (id, score, calculatedAt) => ({ id, checkin_id: id, ddi_score: score, calculated_at: calculatedAt });

test('one DDI point is insufficient data', () => {
  const result = calculateTrend([point(1, 40, '2026-01-01T00:00:00.000Z')]);
  assert.equal(result.status, 'INSUFFICIENT_DATA');
  assert.equal(result.distress_velocity, null);
});

test('history is chronological and worsening velocity uses the latest two points', () => {
  const result = calculateTrend([
    point(2, 60, '2026-01-03T00:00:00.000Z'),
    point(1, 40, '2026-01-01T00:00:00.000Z')
  ]);
  assert.deepEqual(result.history.map((item) => item.id), [1, 2]);
  assert.equal(result.status, 'WORSENING');
  assert.equal(result.distress_velocity, 10);
});

test('small changes are stable and negative velocity is improving', () => {
  const stable = calculateTrend([
    point(1, 50, '2026-01-01T00:00:00.000Z'),
    point(2, 51, '2026-01-03T00:00:00.000Z')
  ]);
  const improving = calculateTrend([
    point(1, 60, '2026-01-01T00:00:00.000Z'),
    point(2, 56, '2026-01-03T00:00:00.000Z')
  ]);
  assert.equal(stable.status, 'STABLE');
  assert.equal(improving.status, 'IMPROVING');
  assert.equal(improving.distress_velocity, -2);
});
 
test('keeps the journey stage attached to a trend point', () => {
   const result = calculateTrend([
   { id: 1, checkin_id: 1, ddi_score: 40, calculated_at: '2026-01-01T00:00:00.000Z', journey_stage: 'INVESTIGATION' },
   { id: 2, checkin_id: 2, ddi_score: 45, calculated_at: '2026-01-02T00:00:00.000Z', journey_stage: 'HEARING_TRIAL' }
   ]);
   assert.equal(result.latest.journey_stage, 'HEARING_TRIAL');
 });