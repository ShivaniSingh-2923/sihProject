export const QUESTIONNAIRE_VERSION = 'v1';

export const QUESTIONS = [
  {
    id: 'safety',
    category: 'safety',
    options: {
      'Yes, I am in a safe space': 'SAFE',
      'I am unsure / mildly uncomfortable': 'UNCERTAIN',
      'No, I need immediate crisis guidance': 'UNSAFE'
    }
  },
  {
    id: 'support_need',
    category: 'support_need',
    options: {
      'Emotional distress & grounding': 'EMOTIONAL_GROUNDING',
      'Processing recent or past trauma': 'TRAUMA_PROCESSING',
      'Need confidential doctor/counselor advice': 'CLINICAL_ADVICE',
      'Looking for safe resources & legal clarity': 'RESOURCES_AND_CLARITY'
    }
  },
  {
    id: 'communication_preference',
    category: 'communication_preference',
    options: {
      'Gentle, text-based guided care': 'GENTLE_TEXT',
      'Direct, concise grounding exercises': 'DIRECT_GROUNDING',
      'Reflective listening & journal prompts': 'REFLECTIVE_LISTENING'
    }
  },
  {
    id: 'monitoring_pace',
    category: 'monitoring_pace',
    options: {
      'Self-paced reflection': 'SELF_PACED'
    }
  }
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));

export const validateAndStructureAnswers = (answers) => {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { error: 'Please complete all required questions.' };
  }

  const expectedKeys = new Set(QUESTIONS.map((question) => question.id));
  const submittedKeys = Object.keys(answers);
  if (submittedKeys.some((key) => !expectedKeys.has(key))) return { error: 'Invalid assessment response.' };

  const responses = QUESTIONS.map((question) => {
    const selectedOption = answers[question.id];
    if (typeof selectedOption !== 'string' || !question.options[selectedOption]) return null;
    return {
      question_id: question.id,
      selected_option: question.options[selectedOption],
      category: question.category,
      display_value: selectedOption
    };
  });

  if (responses.some((response) => response === null)) return { error: 'Please complete all required questions.' };
  return { responses };
};
