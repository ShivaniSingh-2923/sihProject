export const INTERVENTION_RECOMMENDATION_ENGINE_VERSION = 'v1-human-review-suggestions';

const recommendation = ({ recommendationType, title, reason, actions, urgency, alert }) => ({
  recommendation_type: recommendationType,
  title,
  reason,
  suggested_actions: actions,
  urgency,
  based_on: {
    alert_type: alert.alert_type,
    priority: alert.priority,
    journey_stage: alert.journey_stage || null,
    factors: JSON.parse(alert.factors_json)
  },
  human_review_required: true,
  version: INTERVENTION_RECOMMENDATION_ENGINE_VERSION,
  generated_at: new Date().toISOString()
});

export const createRecommendation = (alert) => {
  if (!alert) return null;
  const factors = JSON.parse(alert.factors_json);
  const factorSummary = factors.length > 0 ? factors[0].signal : 'the recorded human-review alert condition';

  if (alert.priority === 'HIGH') {
    return recommendation({
      recommendationType: 'COUNSELLOR_REVIEW',
      title: 'Arrange an authorized support review',
      reason: `The alert is HIGH and was recorded because of ${factorSummary}. An authorized support professional should review the available context.`,
      actions: [
        'Review the latest DDI, trend, velocity, and check-in context.',
        'Decide whether a direct support follow-up is appropriate.'
      ],
      urgency: 'PRIORITY',
      alert
    });
  }

  if (alert.alert_type === 'WORSENING_MODERATE_REVIEW') {
    if (['INVESTIGATION', 'HEARING_TRIAL', 'COMPENSATION'].includes(alert.journey_stage)) {
      return recommendation({
        recommendationType: 'CASE_STATUS_FOLLOW_UP',
        title: 'Review case-status context',
        reason: `The alert records a worsening moderate attention condition during ${alert.journey_stage.replaceAll('_', ' ').toLowerCase()}. An authorized reviewer can check whether current case context needs follow-up.`,
        actions: [
          'Review the latest case-status information available to the authorized team.',
          'Consider whether the victim would benefit from a support check-in.'
        ],
        urgency: 'PRIORITY',
        alert
      });
    }
    if (alert.journey_stage === 'REHABILITATION') {
      return recommendation({
        recommendationType: 'JOURNEY_SPECIFIC_SUPPORT',
        title: 'Review support for the current journey stage',
        reason: `The alert records a worsening moderate attention condition during rehabilitation. An authorized reviewer can check whether stage-appropriate support is available.`,
        actions: [
          'Review the support context already recorded for this journey stage.',
          'Consider whether an additional victim check-in would be useful.'
        ],
        urgency: 'ROUTINE',
        alert
      });
    }
    return recommendation({
      recommendationType: 'SUPPORT_CHECK_IN',
      title: 'Consider a support check-in',
      reason: `The alert records a worsening moderate attention condition, including ${factorSummary}. An authorized reviewer can consider a supportive check-in.`,
      actions: [
        'Review the latest available check-in and explanation factors.',
        'Consider offering a voluntary support check-in.'
      ],
      urgency: 'ROUTINE',
      alert
    });
  }

  return recommendation({
    recommendationType: 'NO_ADDITIONAL_ACTION',
    title: 'Continue human review as appropriate',
    reason: `The recorded alert condition does not match a more specific support rule.`,
    actions: ['Keep the alert available for authorized human review.'],
    urgency: 'ROUTINE',
    alert
  });
};