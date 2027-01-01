import { formatCrisisContacts } from './crisisContacts.js';

const CRISIS_PATTERNS = [
  /\bself[\s-]?harm\b/i,
  /\bsuicidal\b/i,
  /\bsuicide\b/i,
  /\bkill (?:my)?self\b/i,
  /\bend (?:my )?life\b/i,
  /\bend it all\b/i,
  /\b(?:want|wants) to die\b/i,
  /\b(?:do not|don't) want to live\b/i,
  /\b(?:do not|don't) want to be alive\b/i,
  /\bno reason to live\b/i,
  /\boverdose\b/i,
  /\btake (?:my|his|her|their) life\b/i,
  /\bhurt (?:my)?self\b/i,
  /\bimmediate danger\b/i,
  /\bbeing attacked\b/i,
  /\bsomeone (?:is |was )?trying to (?:kill|hurt|attack) me\b/i,
  /\beveryone (?:would|will) be better off without me\b/i,
  /\b(?:they|people) would be better off without me\b/i,
  /\bi (?:cannot|can't) go on like this anymore\b/i,
  /\bi (?:cannot|can't) go on any longer\b/i,
  /\bi (?:cannot|can't) keep going\b/i,
  /\bthere is no point in (?:going on|living)\b/i,
  /खुद\s*को\s*नुकसान\s*(?:पहुंचाने|पहुँचाने|पहुंचाना|पहुँचाना)/u,
  /आत्महत्या\s*(?:करने|करना)/u,
  /जीने\s*का\s*मन\s*नहीं/u,
  /अपनी\s*जान\s*(?:देने|देना)/u,
  /(?:सब|सभी)\s*मेरे\s*बिना\s*(?:बेहतर|अच्छे)\s*होंगे/u,
  /मेरे\s*बिना\s*(?:सब|सभी)\s*(?:बेहतर|अच्छे)\s*होंगे/u,
  /अब\s*(?:और\s*)?नहीं\s*जीना/u,
  /मरने\s*का\s*मन\s*(?:करता|करती)\s*है/u,
  /अब\s*(?:ऐसे\s*)?(?:और\s*)?नहीं\s*चल\s*सकता/u,
  /अब\s*(?:ऐसे\s*)?(?:और\s*)?नहीं\s*चल\s*सकती/u,
  /अब\s*और\s*नहीं\s*सह\s*सकता/u,
  /अब\s*और\s*नहीं\s*सह\s*सकती/u,
  /खतरे\s*में\s*(?:हूं|हूँ)/u,
  /सुरक्षित\s*नहीं\s*(?:हूं|हूँ)/u,
  /कोई.{0,30}(?:मारने|नुकसान\s*(?:पहुंचाने|पहुँचाने)).{0,30}कोशिश\s*कर\s*रहा\s*है/u,
  /\b(?:mujhe|mujhko)\s+jeena\s+nahi?n?\b/i,
  /\bmujhe\s+ab\s+(?:aur\s+)?nahi?n?\s+jeena\b/i,
  /\bjeene\s+ka\s+mann?\s+nahi?n?\b/i,
  /\bmarne\s+ka\s+mann?\s+(?:karta|karti)\s+(?:hai|hoon)\b/i,
  /\b(?:sab|sabhi)\s+mere\s+bina\s+(?:better|behtar)\s+(?:honge|hoga)\b/i,
  /\b(?:everyone|sab)\s+would\s+be\s+better\s+off\s+without\s+me\b/i,
  /\bmain\s+ab\s+(?:aise\s+)?nahi?n?\s+chal\s+sakta\b/i,
  /\bmain\s+ab\s+(?:aise\s+)?nahi?n?\s+chal\s+sakti\b/i,
  /\bab\s+aur\s+nahi?n?\s+seh\s+sakta\b/i,
  /\bab\s+aur\s+nahi?n?\s+seh\s+sakti\b/i,
  /\bmain\s+ab\s+aur\s+nahi?n?\s+jee\s+sakta\b/i,
  /\bmain\s+ab\s+aur\s+nahi?n?\s+jee\s+sakti\b/i,
  /\bmain\s+khud\s+ko\s+nuksan\s+(?:pahunchane|pahunchaane|pahunchana|pahunchaana)\s+(?:chahta|chahti)\s+(?:hoon|hu)\b/i,
  /\bmain\s+(?:suicide|aatmahatya)\s+(?:karne|karna)\s+(?:chahta|chahti)\s+(?:hoon|hu)\b/i,
  /\bmain\s+apni\s+jaan\s+(?:dene|dena)\s+(?:chahta|chahti)\s+(?:hoon|hu)\b/i,
  /\bmain\s+(?:khatre|khatare)\s+mein\s+(?:hoon|hu)\b/i,
  /\bmain\s+safe\s+nahi?n?\s+(?:hoon|hu)\b/i,
  /\bkoi\s+mujhe.{0,30}(?:maarne|nuksan\s+(?:pahunchane|pahunchaane)).{0,30}ki\s+koshish\s+kar\s+raha\s+hai\b/i
];

const PHONE_NUMBER_PATTERNS = [
  /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?){1,3}\d{3,5}(?!\d)/g,
  /\b\d{3,6}\b/g
];

export const detectMessageLanguage = (message) => {
  if (typeof message !== 'string') return 'en';
  if (/[\u0900-\u097f]/u.test(message)) return 'hi';
  if (/\b(?:mujhe|mujhko|main|marne|jeena|jeene|mann|nahi|khud|jaan|hoon|hai|mere|ab|aur)\b/i.test(message)) return 'hinglish';
  return 'en';
};

export const buildCrisisReply = (message) => {
  const contacts = formatCrisisContacts();
  const language = detectMessageLanguage(message);
  if (language === 'hi') {
    return `मुझे अफ़सोस है कि आप यह सब झेल रहे हैं। अगर आप अभी खतरे में हैं या खुद को नुकसान पहुँचने का डर है, तो तुरंत आपातकालीन सहायता लें। ऐप में दिए गए भारत के संकट-सहायता संपर्कों में से किसी एक से संपर्क करें: ${contacts}। आप अकेले नहीं हैं।`;
  }
  if (language === 'hinglish') {
    return `Mujhe afsos hai ki aap yeh sab face kar rahe hain. Agar aap abhi danger mein hain ya khud ko harm karne ka dar hai, turant emergency help lein. App ke India crisis contacts mein se kisi ek se contact karein: ${contacts}. Aap akele nahi hain.`;
  }
  return `I am sorry you are carrying this. If you may be in immediate danger or might act on a harmful thought, contact emergency services or a helpline now: ${contacts}. You do not have to handle this alone.`;
};

export const removePhoneNumbers = (message) =>
  PHONE_NUMBER_PATTERNS.reduce((result, pattern) => result.replace(pattern, '[number removed]'), message);

export const suggestsImmediateRisk = (message) =>
  typeof message === 'string' &&
  CRISIS_PATTERNS.some((pattern) => pattern.test(message));
