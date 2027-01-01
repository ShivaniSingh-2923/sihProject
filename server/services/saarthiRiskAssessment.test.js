import test from 'node:test';
import assert from 'node:assert/strict';
import { assessIndirectRisk } from './saarthiRiskAssessment.js';

const jsonResponse = (content) => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content } }] })
});

test('marks indirect first-person risk when Groq returns the strict risk label', async () => {
  const result = await assessIndirectRisk({
    message: 'Everyone would be better off without me.',
    apiKey: 'test-key',
    model: 'test-model',
    fetchImpl: async () => jsonResponse('RISK')
  });

  assert.deepEqual(result, { risk: true });
});

test('does not mark a benign message when Groq returns the strict no-risk label', async () => {
  const result = await assessIndirectRisk({
    message: 'I had a difficult day but I am safe.',
    apiKey: 'test-key',
    model: 'test-model',
    fetchImpl: async () => jsonResponse('NO_RISK')
  });

  assert.deepEqual(result, { risk: false });
});

test('reports classifier failures without throwing so keyword checks remain available', async () => {
  const result = await assessIndirectRisk({
    message: 'mujhe ab aur nahi jeena',
    apiKey: 'test-key',
    model: 'test-model',
    fetchImpl: async () => {
      throw new Error('network unavailable');
    }
  });

  assert.equal(result.risk, false);
  assert.equal(result.error, 'network unavailable');
});

test('rejects ambiguous classifier output instead of treating it as a risk decision', async () => {
  const result = await assessIndirectRisk({
    message: 'I feel okay.',
    apiKey: 'test-key',
    model: 'test-model',
    fetchImpl: async () => jsonResponse('Probably NO_RISK')
  });

  assert.equal(result.risk, false);
  assert.equal(typeof result.error, 'string');
});
