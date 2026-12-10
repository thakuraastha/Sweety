// Client for any OpenAI-compatible API (OpenAI, Groq, Together, local Ollama at http://localhost:11434/v1 ...).
// Uses plain fetch, so no provider SDK is needed.
const config = require('../config');

class LlmError extends Error {}

function isChatEnabled() {
  return Boolean(config.llm.model);
}

function isEmbeddingEnabled() {
  return Boolean(config.llm.embeddingModel);
}

async function post(path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (config.llm.apiKey) headers.Authorization = `Bearer ${config.llm.apiKey}`;

  let response;
  try {
    response = await fetch(`${config.llm.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(config.llm.timeoutMs),
    });
  } catch (err) {
    throw new LlmError(`AI service unreachable: ${err.message}`);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new LlmError(`AI service error ${response.status}: ${detail.slice(0, 200)}`);
  }
  return response.json();
}

// messages: [{ role: 'system' | 'user' | 'assistant', content }]
async function chat(messages, { temperature = 0.2, maxTokens = 600 } = {}) {
  const data = await post('/chat/completions', {
    model: config.llm.model,
    messages,
    temperature,
    max_tokens: maxTokens,
  });
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new LlmError('AI service returned an empty answer.');
  return content.trim();
}

async function embed(texts) {
  const data = await post('/embeddings', { model: config.llm.embeddingModel, input: texts });
  return data.data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
}

module.exports = { chat, embed, isChatEnabled, isEmbeddingEnabled, LlmError };
