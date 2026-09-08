import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecommendation } from './interventionRecommendationEngine.js';

const alert = (overrides = {}) => ({
  alert_type: 'HIGH_ATTENTION_REVIEW',
  priority: 'HIGH',
  journey_stage: 'INVESTIGATION',
  factors_json: JSON.stringify([{ signal: 'Worsening DDI trend', effect: '+20 points', reason: 'Review context.' }]),
  ...overrides
});

test('high alerts recommend priority counsellor review from real factors', () => {
  const result = createRecommendation(alert());
  assert.equal(result.recommendation_type, 'COUNSELLOR_REVIEW');
  assert.equal(result.urgency, 'PRIORITY');
  assert.equal(result.human_review_required, true);
  assert.equal(result.based_on.factors[0].signal, 'Worsening DDI trend');
});

test('moderate worsening alerts choose stage-specific case follow-up', () => {
  const result = createRecommendation(alert({ priority: 'MODERATE', alert_type: 'WORSENING_MODERATE_REVIEW', journey_stage: 'HEARING_TRIAL' }));
  assert.equal(result.recommendation_type, 'CASE_STATUS_FOLLOW_UP');
  assert.equal(result.urgency, 'PRIORITY');
});

test('rehabilitation and unknown alert conditions remain deterministic', () => {
  const journeyResult = createRecommendation(alert({ priority: 'MODERATE', alert_type: 'WORSENING_MODERATE_REVIEW', journey_stage: 'REHABILITATION' }));
  const fallbackResult = createRecommendation(alert({ priority: 'MODERATE', alert_type: 'OTHER', journey_stage: null }));
  assert.equal(journeyResult.recommendation_type, 'JOURNEY_SPECIFIC_SUPPORT');
  assert.equal(fallbackResult.recommendation_type, 'NO_ADDITIONAL_ACTION');
});

test('missing alert produces no recommendation', () => {
  assert.equal(createRecommendation(null), null);
});