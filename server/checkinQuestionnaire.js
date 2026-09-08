export const CHECKIN_QUESTIONNAIRE_VERSION = 'v1';

export const CHECKIN_QUESTIONS = [
  {
    id: 'wellbeing',
    prompt: 'How would you describe your overall well-being today?',
    options: {
      'I am doing okay': 'OKAY',
      'I am having a difficult day': 'DIFFICULT',
      'I am finding today very difficult': 'VERY_DIFFICULT'
    }
  },
  {
    id: 'safety',
    prompt: 'How safe do you feel right now?',
    options: {
      'I feel safe': 'SAFE',
      'I feel unsure or somewhat uncomfortable': 'UNCERTAIN',
      'I do not feel safe': 'UNSAFE'
    }
  },
  {
    id: 'stress',
    prompt: 'How manageable does your stress feel right now?',
    options: {
      'Manageable': 'MANAGEABLE',
      'Somewhat difficult to manage': 'SOMEWHAT_DIFFICULT',
      'Overwhelming': 'OVERWHELMING'
    }
  },
  {
    id: 'daily_activities',
    prompt: 'How are you managing your usual day-to-day activities?',
    options: {
      'I am managing them': 'MANAGING',
      'They are more difficult than usual': 'MORE_DIFFICULT',
      'I am struggling to manage them': 'STRUGGLING'
    }
  },
  {
    id: 'support',
    prompt: 'Would additional support feel helpful today?',
    options: {
      'Not right now': 'NOT_NOW',
      'I am not sure': 'NOT_SURE',
      'Yes, I would like additional support': 'YES'
    }
  }
];

export const validateAndStructureCheckin = (answers) => {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { error: 'Please complete all required check-in questions.' };
  }

  const expectedKeys = new Set(CHECKIN_QUESTIONS.map((question) => question.id));
  if (Object.keys(answers).some((key) => !expectedKeys.has(key))) {
    return { error: 'Invalid check-in response.' };
  }

  const responses = CHECKIN_QUESTIONS.map((question) => {
    const displayValue = answers[question.id];
    if (typeof displayValue !== 'string' || !question.options[displayValue]) return null;
    return {
      question_id: question.id,
      selected_option: question.options[displayValue],
      display_value: displayValue
    };
  });

  if (responses.some((response) => response === null)) {
    return { error: 'Please complete all required check-in questions.' };
  }

  return { responses };
};

export const validateCheckinNote = (note) => {
  if (note === undefined || note === null || note === '') return { note: null };
  if (typeof note !== 'string') return { error: 'The optional note must be text.' };
  const trimmedNote = note.trim();
  if (trimmedNote.length > 1000) return { error: 'The optional note must be 1,000 characters or fewer.' };
  return { note: trimmedNote || null };
};
