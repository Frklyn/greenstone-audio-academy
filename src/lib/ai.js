/**
 * AI hint/feedback layer. Model names are NEVER hardcoded in the UI — they come from
 * config.ai (editable in Admin → AI settings). If no endpoint is configured, the app
 * falls back to the deterministic explanation generated from the channel list.
 *
 * Expected endpoint contract (e.g. a Firebase Function / Supabase Edge Function that
 * holds the API key server-side):
 *   POST {endpoint}  body: { model, mode, prompt }
 *   → 200 { text: string }
 */
export function resolveModel(ai, mode) {
  if (!ai) return null;
  return mode === 'detailed' ? ai.detailedModel : ai.quickModel;
}

export async function getFeedback({ ai, mode = 'quick', question, chosen, explanation, profileName }) {
  const model = resolveModel(ai, mode);
  if (!ai?.enabled || !ai?.endpoint || !model) {
    return { text: explanation, model: null, offline: true };
  }
  const prompt = [
    `You are a patient church audio trainer. Equipment profile: ${profileName}.`,
    `Question: ${question.q}`,
    `Learner chose: ${chosen}. Correct: ${question.options[question.answer]}.`,
    `Ground-truth explanation from our documentation (do not contradict or invent data beyond it): ${explanation}`,
    mode === 'detailed' ? 'Explain in 3-5 sentences with a practical tip.' : 'Give a one-sentence hint.',
  ].join('\n');
  try {
    const res = await fetch(ai.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, mode, prompt }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { text: data.text || explanation, model, offline: false };
  } catch (e) {
    return { text: explanation, model, offline: true, error: String(e.message || e) };
  }
}
