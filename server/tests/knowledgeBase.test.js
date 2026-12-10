const { entries } = require('../src/ai/knowledgeBase');
const { SUGGESTIONS, HELP, helpFor } = require('../src/ai/suggestions');

const OFFICIAL_SITES = /^https:\/\/(www\.)?(cdc\.gov|niddk\.nih\.gov|pmc\.ncbi\.nlm\.nih\.gov|diabetes\.org|diabetesfoodhub\.org|who\.int)\//;

describe('knowledge base', () => {
  test('every entry is complete and links to an official source', () => {
    for (const entry of entries) {
      expect(entry.id).toMatch(/^[a-z0-9-]+$/);
      expect(entry.title.length).toBeGreaterThan(5);
      expect(entry.summary.length).toBeGreaterThan(20);
      expect(entry.text.length).toBeGreaterThan(20);
      expect(entry.organisation).toBeTruthy();
      expect(entry.url).toMatch(OFFICIAL_SITES);
      expect(entry.keywords.length).toBeGreaterThan(2);
    }
  });

  test('ids are unique', () => {
    const ids = entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every suggestion and help step points to a real entry', () => {
    const ids = new Set(entries.map((e) => e.id));
    for (const list of Object.values(SUGGESTIONS)) for (const s of list) expect(ids.has(s.source)).toBe(true);
    for (const help of Object.values(HELP)) expect(ids.has(help.source)).toBe(true);
  });

  test('immediate help for a very low reading gives the 15-15 rule and emergency steps', () => {
    const help = helpFor([{ type: 'very_low' }]);
    expect(help.map((h) => h.id)).toEqual(['low', 'very_low']);
    expect(help[0].text).toMatch(/15 grams/);
    expect(help[1].text).toMatch(/call 112/);
    expect(help[0].url).toMatch(OFFICIAL_SITES);
  });
});
