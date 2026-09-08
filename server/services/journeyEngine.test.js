import test from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY_STAGES, serializeJourney, validateJourneyStage } from './journeyEngine.js';

test('accepts the supported journey stages and rejects unknown values', () => {
  assert.equal(validateJourneyStage('hearing_trial').stage, 'HEARING_TRIAL');
  assert.equal(validateJourneyStage('not-a-stage').error.includes(JOURNEY_STAGES.join(', ')), true);
});

test('serializes chronological stage history with human-readable labels', () => {
  const journey = serializeJourney(
    { current_stage: 'INVESTIGATION', updated_at: '2026-01-02T00:00:00.000Z' },
    [
      { stage: 'ONBOARDING', changed_at: '2026-01-01T00:00:00.000Z' },
      { stage: 'INVESTIGATION', changed_at: '2026-01-02T00:00:00.000Z' }
    ]
  );
  assert.equal(journey.current_stage_label, 'Investigation');
  assert.deepEqual(journey.history.map((entry) => entry.stage), ['ONBOARDING', 'INVESTIGATION']);
});