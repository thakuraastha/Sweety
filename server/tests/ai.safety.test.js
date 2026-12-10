const safety = require('../src/ai/safety');
const { tokenize, expandQuery } = require('../src/ai/text');
const Bm25Index = require('../src/ai/bm25');

describe('safety checks', () => {
  test.each([
    'my mother passed out and her sugar was low',
    'he is having a seizure',
    'my sugar is 45 what do I do',
    'blood glucose reading 38 mg/dl',
    "she can't swallow",
  ])('"%s" is treated as an emergency', (q) => {
    const result = safety.check(q);
    expect(result.emergency).toBe(true);
    expect(result.notice).toMatch(/emergency number/);
  });

  test.each(['what is a good reading after lunch', 'my sugar is 140 after lunch', 'how do I stay fit'])(
    '"%s" is not an emergency',
    (q) => {
      expect(safety.check(q).emergency).toBe(false);
    }
  );

  test.each(['how many units of insulin should I take', 'can I stop metformin', 'should I double my dose'])(
    '"%s" is a medicine-dose question',
    (q) => {
      const result = safety.check(q);
      expect(result.medication).toBe(true);
      expect(result.notice).toMatch(/can't advise on medicine doses/);
    }
  );

  test('a general question about medicine timing words is not flagged without a medicine', () => {
    expect(safety.check('how much should I walk after meals').medication).toBe(false);
  });
});

describe('keyword search', () => {
  test('tokenize removes stop words and stems', () => {
    expect(tokenize('What should I eat after walking?')).toEqual(['eat', 'walk']);
  });

  test('synonyms are added to the query', () => {
    expect(expandQuery('hypo').synonyms).toEqual(expect.arrayContaining(['low']));
  });

  test('BM25 ranks the best-matching document first', () => {
    const index = new Bm25Index([
      { id: 'a', text: 'low blood glucose treatment with fast carbohydrates' },
      { id: 'b', text: 'physical activity and walking every week' },
    ]);
    const results = index.search(tokenize('walking activity').map((term) => ({ term, weight: 1 })));
    expect(results[0].id).toBe('b');
    expect(results.find((r) => r.id === 'a')).toBeUndefined();
  });
});
