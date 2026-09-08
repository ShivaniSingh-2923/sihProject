import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCheckinText, TEXT_ANALYSIS_VERSION } from './textAnalysisEngine.js';

const assertContract = (result) => {
  assert.equal(result.analysis_version, TEXT_ANALYSIS_VERSION);
  assert.equal(typeof result.sentiment_signal, 'string');
  assert.ok(Array.isArray(result.emotion_context_signals));
  assert.ok(Array.isArray(result.concern_indicators));
  assert.equal(typeof result.explanation, 'string');
  assert.equal(typeof result.source_text_present, 'boolean');
  assert.equal(typeof result.confidence, 'number');
  assert.ok(result.confidence >= 0 && result.confidence <= 1);
};

test('returns no signal for empty text', () => {
  const result = analyzeCheckinText('');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'NO_TEXT_SIGNAL');
  assert.equal(result.source_text_present, false);
  assert.equal(result.confidence, 0);
});

test('returns no signal for very short text', () => {
  const result = analyzeCheckinText('Help');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'NO_TEXT_SIGNAL');
  assert.equal(result.source_text_present, true);
});

test('classifies neutral text without a distress signal', () => {
  const result = analyzeCheckinText('I feel good and stable today.');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'NEUTRAL_TEXT_SIGNAL');
});

test('recognizes positive or improving text', () => {
  const result = analyzeCheckinText('I feel hopeful and grateful today, and things are getting better.');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'NEUTRAL_TEXT_SIGNAL');
  assert.ok(result.emotion_context_signals.includes('POSITIVE_IMPROVING_LANGUAGE'));
});

test('recognizes distress-related text', () => {
  const result = analyzeCheckinText('I feel terrified, hopeless, and overwhelmed. Nothing feels safe.');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'ELEVATED_CONCERN_SIGNAL');
  assert.ok(result.concern_indicators.some((indicator) => indicator.startsWith('NEGATIVE_SENTIMENT_TERMS:')));
  assert.ok(result.confidence > 0);
});

test('does not force an ambiguous text result', () => {
  const result = analyzeCheckinText('Today was ordinary and quiet.');
  assertContract(result);
  assert.equal(result.sentiment_signal, 'NO_TEXT_SIGNAL');
  assert.equal(result.source_text_present, true);
});