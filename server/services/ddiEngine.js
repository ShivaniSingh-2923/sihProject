export const DDI_ENGINE_VERSION = 'v1-rule-based';

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));
const responseValue = (responses, questionId) => responses.find((response) => response.question_id === questionId)?.selected_option;

const wellbeingSignals = { OKAY: 25, DIFFICULT: 60, VERY_DIFFICULT: 85 };
const safetySignals = { SAFE: 0, UNCERTAIN: 50, UNSAFE: 100 };
const stressSignals = { MANAGEABLE: 20, SOMEWHAT_DIFFICULT: 60, OVERWHELMING: 90 };
const activitySignals = { MANAGING: 20, MORE_DIFFICULT: 60, STRUGGLING: 90 };
const supportSignals = { NOT_NOW: 20, NOT_SURE: 50, YES: 75 };
const textSignals = {
  NO_TEXT_SIGNAL: 0,
  SUPPORT_RELATED_SIGNAL: 30,
  MILD_CONCERN_SIGNAL: 60,
  ELEVATED_CONCERN_SIGNAL: 85
};

const levelForScore = (score) => score >= 75 ? 'ELEVATED' : score >= 50 ? 'MODERATE' : 'LOW';

export const calculateDdi = ({ baselineScore, responses, textAnalysis }) => {
  const wellbeing = wellbeingSignals[responseValue(responses, 'wellbeing')];
  const safety = safetySignals[responseValue(responses, 'safety')];
  const stress = stressSignals[responseValue(responses, 'stress')];
  const dailyActivities = activitySignals[responseValue(responses, 'daily_activities')];
  const support = supportSignals[responseValue(responses, 'support')];
  const currentSignals = [wellbeing, safety, stress, dailyActivities, support];

  if (currentSignals.some((signal) => signal === undefined)) {
    throw new Error('Cannot calculate DDI from incomplete check-in signals.');
  }

  const currentCheckinSignal = (
    wellbeing * 0.25
    + safety * 0.25
    + stress * 0.20
    + dailyActivities * 0.15
    + support * 0.15
  );
  const textSignal = textSignals[textAnalysis?.sentiment_signal] ?? 0;
  const hasBaseline = Number.isFinite(baselineScore);
  const score = clamp(
    (hasBaseline ? baselineScore * 0.20 : 0)
    + currentCheckinSignal * (hasBaseline ? 0.70 : 0.90)
    + textSignal * 0.10
  );
  const contributingIndicators = [
    `WELLBEING_${responseValue(responses, 'wellbeing')}`,
    `SAFETY_${responseValue(responses, 'safety')}`,
    `STRESS_${responseValue(responses, 'stress')}`,
    `DAILY_ACTIVITIES_${responseValue(responses, 'daily_activities')}`,
    `SUPPORT_${responseValue(responses, 'support')}`
  ];
  if (textAnalysis?.sentiment_signal && textAnalysis.sentiment_signal !== 'NO_TEXT_SIGNAL') {
    contributingIndicators.push(textAnalysis.sentiment_signal);
  }
  if (!hasBaseline) contributingIndicators.push('BASELINE_NOT_AVAILABLE');

  const explanation = hasBaseline
    ? `This monitoring signal combines the starting baseline (20%), current check-in responses (70%), and the available text signal (10%). Current check-in contribution: ${Math.round(currentCheckinSignal)}/100.`
    : `This monitoring signal uses the current check-in responses (90%) and the available text signal (10%); no baseline was available for this check-in.`;

  return {
    ddi_score: score,
    ddi_level: levelForScore(score),
    contributing_indicators: contributingIndicators,
    explanation,
    engine_version: DDI_ENGINE_VERSION,
    baseline_included: hasBaseline
  };
};
