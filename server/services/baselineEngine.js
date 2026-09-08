const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

const responseValue = (responses, questionId) => responses.find((response) => response.question_id === questionId)?.selected_option;

export const generateBaseline = (responses) => {
  const safety = responseValue(responses, 'safety');
  const supportNeed = responseValue(responses, 'support_need');
  const communication = responseValue(responses, 'communication_preference');
  const pace = responseValue(responses, 'monitoring_pace');

  const safetyConcern = { SAFE: 0, UNCERTAIN: 50, UNSAFE: 100 }[safety];
  const emotionalDistress = {
    EMOTIONAL_GROUNDING: 70,
    TRAUMA_PROCESSING: 75,
    CLINICAL_ADVICE: 55,
    RESOURCES_AND_CLARITY: 40
  }[supportNeed];
  const supportNeedScore = {
    EMOTIONAL_GROUNDING: 65,
    TRAUMA_PROCESSING: 75,
    CLINICAL_ADVICE: 85,
    RESOURCES_AND_CLARITY: 55
  }[supportNeed];
  const engagementReadiness = {
    GENTLE_TEXT: 70,
    DIRECT_GROUNDING: 80,
    REFLECTIVE_LISTENING: 65
  }[communication];

  const score = clamp(
    emotionalDistress * 0.4 + safetyConcern * 0.3 + supportNeedScore * 0.2 + (100 - engagementReadiness) * 0.1
  );
  const baselineLevel = score >= 75 ? 'HIGH' : score >= 50 ? 'MODERATE' : score >= 25 ? 'MILD' : 'LOW';
  const flags = [];
  const explanation = [];

  if (safety === 'UNSAFE') {
    flags.push('IMMEDIATE_SAFETY_CONCERN');
    explanation.push('You indicated that you need immediate crisis guidance.');
  } else if (safety === 'UNCERTAIN') {
    flags.push('SAFETY_REQUIRES_MONITORING');
    explanation.push('You indicated some uncertainty or discomfort about your current safety.');
  }
  if (emotionalDistress >= 70) explanation.push('Your selected support focus suggests a higher need for emotional grounding or trauma-informed support.');
  if (supportNeedScore >= 80) explanation.push('You indicated that confidential professional advice would be helpful.');
  if (explanation.length === 0) explanation.push('Your responses establish a starting point for personalized support and future check-ins.');

  return {
    baseline_score: score,
    baseline_level: baselineLevel,
    indicators: {
      emotional_distress: emotionalDistress,
      safety_concern: safetyConcern,
      support_need: supportNeedScore,
      engagement_readiness: engagementReadiness
    },
    flags,
    explanation,
    support_profile: {
      preferred_communication: communication,
      support_focus: [supportNeed],
      monitoring_preference: pace
    }
  };
};
