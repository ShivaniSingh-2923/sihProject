const RISK_ASSESSMENT_PROMPT = `Assess whether the user message expresses possible current self-harm, suicide risk, not wanting to exist, being a burden, inability to continue, or immediate danger. Consider indirect language and Hindi/Hinglish. Do not mark ordinary frustration, a clearly past event, or a hypothetical as current risk. Reply with exactly RISK or NO_RISK and no other text.`;

export const assessIndirectRisk = async ({ message, apiKey, model, fetchImpl = fetch }) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: RISK_ASSESSMENT_PROMPT },
          { role: 'user', content: message }
        ],
        temperature: 0
      }),
      signal: controller.signal
    });
    if (!response.ok) return { risk: false, error: `HTTP ${response.status}` };

    const data = await response.json();
    const classification = data.choices?.[0]?.message?.content?.trim().toUpperCase();
    if (classification === 'RISK') return { risk: true };
    if (classification === 'NO_RISK') return { risk: false };
    return { risk: false, error: 'Unrecognized risk assessment response.' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { risk: false, error: error?.name === 'AbortError' ? 'Risk assessment timed out.' : message };
  } finally {
    clearTimeout(timeout);
  }
};
