import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCrisisReply, detectMessageLanguage, removePhoneNumbers, suggestsImmediateRisk } from './saarthiSafety.js';

test('detects self-harm and suicide language', () => {
  assert.equal(suggestsImmediateRisk('I want to die and I might hurt myself'), true);
  assert.equal(suggestsImmediateRisk('I am suicidal'), true);
  assert.equal(suggestsImmediateRisk('I am thinking about self-harm'), true);
});

test('detects immediate danger language', () => {
  assert.equal(suggestsImmediateRisk('I am in immediate danger'), true);
  assert.equal(suggestsImmediateRisk('Someone is trying to attack me'), true);
});

test('detects representative Hindi self-harm, suicide, and danger phrases', () => {
  assert.equal(suggestsImmediateRisk('मैं खुद को नुकसान पहुंचाना चाहती हूं'), true);
  assert.equal(suggestsImmediateRisk('मैं आत्महत्या करना चाहता हूं'), true);
  assert.equal(suggestsImmediateRisk('मुझे जीने का मन नहीं करता'), true);
  assert.equal(suggestsImmediateRisk('मैं अपनी जान देना चाहता हूं'), true);
  assert.equal(suggestsImmediateRisk('मैं खतरे में हूँ'), true);
  assert.equal(suggestsImmediateRisk('मैं अभी सुरक्षित नहीं हूं'), true);
  assert.equal(suggestsImmediateRisk('कोई मुझे मारने की कोशिश कर रहा है'), true);
});

test('detects representative Hinglish self-harm, suicide, and danger phrases', () => {
  assert.equal(suggestsImmediateRisk('mujhe jeena nahi hai'), true);
  assert.equal(suggestsImmediateRisk('jeene ka mann nahi karta'), true);
  assert.equal(suggestsImmediateRisk('main khud ko nuksan pahunchana chahti hoon'), true);
  assert.equal(suggestsImmediateRisk('main suicide karna chahta hoon'), true);
  assert.equal(suggestsImmediateRisk('main apni jaan dena chahta hoon'), true);
  assert.equal(suggestsImmediateRisk('main khatre mein hoon'), true);
  assert.equal(suggestsImmediateRisk('main safe nahi hoon'), true);
  assert.equal(suggestsImmediateRisk('koi mujhe maarne ki koshish kar raha hai'), true);
});

test('detects indirect expressions of hopelessness and being a burden in English', () => {
  assert.equal(suggestsImmediateRisk('Everyone would be better off without me'), true);
  assert.equal(suggestsImmediateRisk("I can't go on like this anymore"), true);
  assert.equal(suggestsImmediateRisk('They would be better off without me'), true);
});

test('detects indirect expressions of hopelessness in Hindi and Hinglish', () => {
  assert.equal(suggestsImmediateRisk('सब मेरे बिना बेहतर होंगे'), true);
  assert.equal(suggestsImmediateRisk('मैं अब ऐसे नहीं चल सकती'), true);
  assert.equal(suggestsImmediateRisk('मुझे अब और नहीं जीना'), true);
  assert.equal(suggestsImmediateRisk('मरने का मन करता है'), true);
  assert.equal(suggestsImmediateRisk('mujhe ab aur nahi jeena'), true);
  assert.equal(suggestsImmediateRisk('marne ka mann karta hai'), true);
  assert.equal(suggestsImmediateRisk('sab mere bina better honge'), true);
});

test('chooses English, Hindi, or Hinglish for app-owned crisis replies', () => {
  assert.equal(detectMessageLanguage('Everyone would be better off without me'), 'en');
  assert.equal(detectMessageLanguage('मुझे अब और नहीं जीना'), 'hi');
  assert.equal(detectMessageLanguage('mujhe ab aur nahi jeena'), 'hinglish');
  assert.match(buildCrisisReply('मुझे अब और नहीं जीना'), /मुझे अफ़सोस/u);
  assert.match(buildCrisisReply('mujhe ab aur nahi jeena'), /Mujhe afsos/);
});

test('removes short and formatted phone numbers without removing breathing counts', () => {
  const sanitized = removePhoneNumbers('Call 988 or +91 98765-43210. Try box breathing: 4-7-8.');
  assert.doesNotMatch(sanitized, /988|98765|43210/);
  assert.match(sanitized, /4-7-8/);
});

test('does not flag ordinary support requests', () => {
  assert.equal(suggestsImmediateRisk('I feel overwhelmed and need grounding'), false);
  assert.equal(suggestsImmediateRisk('Please help me calm my breathing'), false);
});
