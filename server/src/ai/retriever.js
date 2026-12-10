// Finds the knowledge-base passages that best match a question.
// Always uses BM25 keyword search. If EMBEDDING_MODEL is set, it also ranks passages by meaning
// (embeddings) and merges both rankings with reciprocal rank fusion.
const Bm25Index = require('./bm25');
const { expandQuery, isOnTopic } = require('./text');
const llm = require('./llmClient');
const { entries } = require('./knowledgeBase');

// Below this keyword score a passage isn't considered relevant (unless embeddings agree).
const MIN_KEYWORD_SCORE = 2.5;
const MIN_SIMILARITY = 0.6;
// With embeddings on, a keyword match also needs at least this similarity in meaning.
const MIN_SIMILARITY_WITH_KEYWORDS = 0.45;
const SYNONYM_WEIGHT = 0.5;

// Title and keywords count extra by repeating them in the indexed text.
const searchText = (e) => [e.title, e.title, e.keywords.join(' '), e.keywords.join(' '), e.summary, e.text].join(' ');
const index = new Bm25Index(entries.map((e) => ({ id: e.id, text: searchText(e) })));
const byId = new Map(entries.map((e) => [e.id, e]));

let entryVectors = null; // Promise of embeddings for every entry (computed once)

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

function keywordSearch(query) {
  const { tokens, synonyms } = expandQuery(query);
  const terms = [
    ...tokens.map((term) => ({ term, weight: 1 })),
    ...synonyms.map((term) => ({ term, weight: SYNONYM_WEIGHT })),
  ];
  return index.search(terms);
}

async function vectorSearch(query) {
  if (!llm.isEmbeddingEnabled()) return null;
  try {
    if (!entryVectors) entryVectors = llm.embed(entries.map((e) => `${e.title}. ${e.summary} ${e.text}`));
    const [vectors, [queryVector]] = await Promise.all([entryVectors, llm.embed([query])]);
    return entries
      .map((e, i) => ({ id: e.id, similarity: cosine(queryVector, vectors[i]) }))
      .sort((a, b) => b.similarity - a.similarity);
  } catch (err) {
    entryVectors = null; // try again next time
    if (process.env.NODE_ENV !== 'test') console.warn(`Embedding search unavailable: ${err.message}`);
    return null;
  }
}

/**
 * Returns up to `limit` relevant passages: [{ entry, keywordScore, similarity }], best first.
 * An empty list means the knowledge base doesn't cover the question.
 */
async function retrieve(query, { limit = 4 } = {}) {
  if (!isOnTopic(query)) return [];
  const keyword = keywordSearch(query);
  const vector = await vectorSearch(query);

  const keywordScore = new Map(keyword.map((r) => [r.id, r.score]));
  const similarity = new Map((vector || []).map((r) => [r.id, r.similarity]));
  const relevant = (id) => {
    const sim = similarity.get(id);
    if (sim !== undefined && sim >= MIN_SIMILARITY) return true;
    const keywordMatch = (keywordScore.get(id) || 0) >= MIN_KEYWORD_SCORE;
    return keywordMatch && (sim === undefined || sim >= MIN_SIMILARITY_WITH_KEYWORDS);
  };

  // Reciprocal rank fusion: 1 / (60 + rank) summed over both rankings
  const fused = new Map();
  keyword.forEach((r, rank) => fused.set(r.id, (fused.get(r.id) || 0) + 1 / (60 + rank)));
  (vector || []).forEach((r, rank) => fused.set(r.id, (fused.get(r.id) || 0) + 1 / (60 + rank)));

  return [...fused.entries()]
    .filter(([id]) => relevant(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => ({ entry: byId.get(id), keywordScore: keywordScore.get(id) || 0, similarity: similarity.get(id) ?? null }));
}

function getEntry(id) {
  return byId.get(id);
}

module.exports = { retrieve, getEntry, keywordSearch };
