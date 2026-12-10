// A short, friendly note about the patient's findings, written by the AI model when one is configured.
// The model only rewords the findings; it may not add new advice.
const llm = require('./llmClient');

function fallbackNote(insights) {
  const top = insights.findings[0];
  if (!top) return insights.summary;
  if (top.level === 'good') return `${insights.summary} ${top.detail}`;
  return `${insights.summary} The main thing to look at: ${top.title.toLowerCase()}. The suggestions below can help, and your doctor can tell you what fits you best.`;
}

async function coachNote(insights) {
  if (!llm.isChatEnabled() || !insights.stats.count) return { note: fallbackNote(insights), mode: 'library' };

  const facts = [
    insights.summary,
    ...insights.findings.map((f) => `- ${f.title}: ${f.detail} Suggestions: ${f.suggestions.map((s) => s.text).join(' ')}`),
  ].join('\n');

  try {
    const note = await llm.chat(
      [
        {
          role: 'system',
          content:
            'You write a short note for a person tracking their blood glucose. Use ONLY the facts and suggestions given. ' +
            'Do not add new advice, numbers or foods. Never mention medicines or doses. Be warm and encouraging, ' +
            'speak to the person as "you", 2 to 3 sentences, no lists, no headings.',
        },
        { role: 'user', content: facts },
      ],
      { temperature: 0.3, maxTokens: 160 }
    );
    return { note, mode: 'ai' };
  } catch {
    return { note: fallbackNote(insights), mode: 'library' };
  }
}

module.exports = { coachNote, fallbackNote };
