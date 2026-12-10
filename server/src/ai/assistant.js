// The question-answering assistant (retrieval-augmented generation).
// 1. Fixed safety rules (emergencies, medicine doses).
// 2. Retrieve passages from the curated, source-cited knowledge base.
// 3. If a model is configured, it writes an answer using ONLY those passages, citing them as [1], [2].
//    Answers without valid citations are rejected and replaced by the passages themselves.
// 4. Without a model, the answer is built from the passages directly.
const llm = require('./llmClient');
const safety = require('./safety');
const { retrieve } = require('./retriever');

const NOT_COVERED =
  "I don't have verified information on that in Sweety's library, so I'd rather not guess. " +
  'Please ask your doctor or care team.';

const SYSTEM_PROMPT = `You are Sweety's diabetes information assistant. Sweety is an app where people log blood glucose readings.

Rules you must follow:
1. Use ONLY the information in the numbered SOURCES. Do not add facts, numbers, foods, products or advice that are not in them.
2. Put the source number in square brackets after every sentence that states a fact, like [1] or [2][3].
3. If the SOURCES do not answer the question, reply exactly: "${NOT_COVERED}"
4. Never diagnose. Never suggest starting, stopping or changing a medicine or a dose.
5. If the person describes an emergency (very low glucose, confusion, unconsciousness, a seizure), first tell them to get emergency help.
6. You may use PATIENT DATA to make the answer personal. Never invent readings.
7. Be warm and clear. Use plain language and at most 150 words. Short paragraphs or "- " bullets. No headings.`;

function formatSources(passages) {
  return passages
    .map((p, i) => `[${i + 1}] ${p.entry.title} (${p.entry.organisation})\n${p.entry.summary}\n${p.entry.text}`)
    .join('\n\n');
}

// Numbers cited in the text, e.g. "[1]", "[2][3]", "[1, 3]"
function citedNumbers(text) {
  const numbers = new Set();
  for (const match of text.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)) {
    match[1].split(',').forEach((n) => numbers.add(Number(n.trim())));
  }
  return [...numbers];
}

function validCitations(text, sourceCount) {
  return citedNumbers(text).filter((n) => n >= 1 && n <= sourceCount);
}

function sourceList(passages) {
  return passages.map((p, i) => ({
    number: i + 1,
    id: p.entry.id,
    title: p.entry.title,
    organisation: p.entry.organisation,
    url: p.entry.url,
  }));
}

function retrievalAnswer(passages) {
  const lines = passages.slice(0, 3).map((p, i) => `- ${p.entry.summary} [${i + 1}]`);
  return [
    "Here's what Sweety's verified sources say:",
    '',
    ...lines,
    '',
    'For advice about your own treatment, please talk to your doctor.',
  ].join('\n');
}

/**
 * question: the user's message
 * history: earlier turns [{ role: 'user' | 'assistant', content }]
 * patientSummary: short text describing the patient's recent readings (optional)
 * Returns { answer, sources, mode: 'ai' | 'library' | 'none', notice }
 */
async function answer({ question, history = [], patientSummary = null }) {
  const check = safety.check(question);

  // The previous user turn helps with follow-ups like "and at night?"
  const previousUser = [...history].reverse().find((m) => m.role === 'user');
  const passages = await retrieve(previousUser ? `${question} ${previousUser.content}` : question);
  const ownPassages = passages.length ? passages : await retrieve(question);

  if (ownPassages.length === 0) {
    return { answer: NOT_COVERED, sources: [], mode: 'none', notice: check.notice };
  }

  const sources = sourceList(ownPassages);

  if (llm.isChatEnabled()) {
    try {
      const system = [
        SYSTEM_PROMPT,
        `SOURCES:\n${formatSources(ownPassages)}`,
        patientSummary ? `PATIENT DATA:\n${patientSummary}` : null,
      ]
        .filter(Boolean)
        .join('\n\n');

      const messages = [
        { role: 'system', content: system },
        ...history.slice(-4).map((m) => ({ role: m.role, content: String(m.content).slice(0, 600) })),
        { role: 'user', content: question },
      ];
      let text = await llm.chat(messages);

      if (text.includes("don't have verified information")) {
        return { answer: NOT_COVERED, sources: [], mode: 'ai', notice: check.notice };
      }
      // Small models sometimes forget the citations: ask once to add them.
      if (validCitations(text, sources.length).length === 0) {
        text = await llm.chat([
          ...messages,
          { role: 'assistant', content: text },
          {
            role: 'user',
            content:
              'Rewrite your answer so that every sentence that states a fact ends with the number of the SOURCE it ' +
              'comes from in square brackets, like [1]. Remove anything that is not in the SOURCES. Reply with the answer only.',
          },
        ]);
      }
      const cited = validCitations(text, sources.length);
      if (cited.length > 0) {
        // Remove citations to sources that don't exist, keep only the cited sources
        const cleaned = text.replace(/\[(\d+)\]/g, (m, n) => (Number(n) <= sources.length ? m : ''));
        return {
          answer: cleaned,
          sources: sources.filter((s) => cited.includes(s.number)),
          mode: 'ai',
          notice: check.notice,
        };
      }
      // Still no citations: can't show it as verified, so fall back to the passages themselves.
      if (process.env.NODE_ENV !== 'test') console.warn('AI answer had no valid citations; using library answer.');
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.warn(`AI answer failed, using library answer: ${err.message}`);
    }
  }

  return {
    answer: retrievalAnswer(ownPassages),
    sources: sources.slice(0, 3),
    mode: 'library',
    notice: check.notice,
  };
}

module.exports = { answer, citedNumbers, NOT_COVERED, SYSTEM_PROMPT };
