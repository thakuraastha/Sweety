// BM25 keyword ranking (the classic search-engine scoring), small enough to read in one go.
const { tokenize } = require('./text');

class Bm25Index {
  constructor(documents, { k1 = 1.4, b = 0.75 } = {}) {
    this.k1 = k1;
    this.b = b;
    this.docs = documents.map((doc) => {
      const tokens = tokenize(doc.text);
      const counts = new Map();
      for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
      return { id: doc.id, length: tokens.length, counts };
    });
    this.avgLength = this.docs.reduce((sum, d) => sum + d.length, 0) / Math.max(1, this.docs.length);

    // How many documents contain each term
    this.docFreq = new Map();
    for (const doc of this.docs) {
      for (const term of doc.counts.keys()) this.docFreq.set(term, (this.docFreq.get(term) || 0) + 1);
    }
  }

  idf(term) {
    const n = this.docs.length;
    const df = this.docFreq.get(term) || 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  // terms: [{ term, weight }]
  search(terms) {
    const results = [];
    for (const doc of this.docs) {
      let score = 0;
      for (const { term, weight } of terms) {
        const tf = doc.counts.get(term);
        if (!tf) continue;
        const norm = tf + this.k1 * (1 - this.b + (this.b * doc.length) / this.avgLength);
        score += weight * this.idf(term) * ((tf * (this.k1 + 1)) / norm);
      }
      if (score > 0) results.push({ id: doc.id, score });
    }
    return results.sort((a, b) => b.score - a.score);
  }
}

module.exports = Bm25Index;
