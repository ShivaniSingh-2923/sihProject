import Sentiment from 'sentiment';

export const TEXT_ANALYSIS_VERSION = 'v2-nlp-afinn';
export const MINIMUM_ANALYZABLE_WORDS = 2;

const sentiment = new Sentiment();
const clamp = (value) => Math.max(0, Math.min(1, value));
const confidenceFromScore = (score, comparative) => clamp(Math.min(1, Math.abs(score) / 8 + Math.abs(comparative)));
const unique = (values) => [...new Set(values)];

const noSignal = (sourceTextPresent, explanation) => ({
  analysis_version: TEXT_ANALYSIS_VERSION,
  sentiment_signal: 'NO_TEXT_SIGNAL',
  emotion_context_signals: [],
  concern_indicators: [],
  explanation,
  source_text_present: sourceTextPresent,
  confidence: 0
});

export const analyzeCheckinText = (note) => {
  const text = typeof note === 'string' ? note.trim() : '';
  if (!text) return noSignal(false, 'No note was provided, so no text-based signal was generated.');

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount < MINIMUM_ANALYZABLE_WORDS) return noSignal(true, 'The note is too short for a reliable text-based signal.');

  let result;
  try {
    result = sentiment.analyze(text);
  } catch {
    return noSignal(true, 'Text analysis was unavailable for this note, so no text-based signal was generated.');
  }

  if (!result || !Number.isFinite(result.score) || !Number.isFinite(result.comparative)) {
    return noSignal(true, 'Text analysis returned insufficient data, so no text-based signal was generated.');
  }

  const negativeTerms = Array.isArray(result.negative) ? result.negative : [];
  const positiveTerms = Array.isArray(result.positive) ? result.positive : [];
  const confidence = confidenceFromScore(result.score, result.comparative);
  const emotionContextSignals = [];
  const concernIndicators = [];

  if (negativeTerms.length > 0) emotionContextSignals.push('NEGATIVE_EMOTIONAL_LANGUAGE');
  if (positiveTerms.length > 0) emotionContextSignals.push('POSITIVE_IMPROVING_LANGUAGE');
  if (negativeTerms.length > 0) concernIndicators.push(`NEGATIVE_SENTIMENT_TERMS:${unique(negativeTerms).slice(0, 5).join(',')}`);

  let sentimentSignal = 'NEUTRAL_TEXT_SIGNAL';
  let explanation = 'The NLP model found no strong positive or negative emotional signal in the note.';
  if (result.score <= -4 || result.comparative <= -0.5) {
    sentimentSignal = 'ELEVATED_CONCERN_SIGNAL';
    explanation = 'The NLP model detected a strong negative emotional signal that may benefit from human review.';
  } else if (result.score < 0 || result.comparative < -0.08) {
    sentimentSignal = 'MILD_CONCERN_SIGNAL';
    explanation = 'The NLP model detected a mild negative emotional signal that may benefit from human review.';
  } else if (result.score > 0 || result.comparative > 0.08) {
    explanation = 'The NLP model detected positive or improving emotional language; this is not a clinical assessment.';
  } else {
    return {
      ...noSignal(true, 'The NLP model found the note ambiguous, so no text-based distress signal was generated.'),
      emotion_context_signals: emotionContextSignals,
      confidence
    };
  }

  return {
    analysis_version: TEXT_ANALYSIS_VERSION,
    sentiment_signal: sentimentSignal,
    emotion_context_signals: emotionContextSignals,
    concern_indicators: concernIndicators,
    explanation,
    source_text_present: true,
    confidence
  };
};
