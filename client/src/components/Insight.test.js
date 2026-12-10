import { buildInsight } from './Insight';
import { percentages } from './TimeInRange';

const report = (average, ranges) => ({
  stats: { count: ranges.low + ranges.inRange + ranges.high, average, ranges },
});

describe('percentages', () => {
  test('splits counts into whole percentages', () => {
    expect(percentages({ low: 1, inRange: 6, high: 3 })).toEqual({ low: 10, inRange: 60, high: 30 });
    expect(percentages({ low: 0, inRange: 0, high: 0 })).toEqual({ low: 0, inRange: 0, high: 0 });
  });
});

describe('buildInsight', () => {
  test('says when the average went down compared with last month', () => {
    const insight = buildInsight(report(135, { low: 0, inRange: 8, high: 2 }), report(150, { low: 0, inRange: 5, high: 5 }));
    expect(insight.tone).toBe('better');
    expect(insight.text).toBe("Your average is 10.0% lower than last month. 80% of this month's readings are in range.");
  });

  test('says when the average went up', () => {
    const insight = buildInsight(report(165, { low: 0, inRange: 1, high: 1 }), report(150, { low: 0, inRange: 2, high: 0 }));
    expect(insight.tone).toBe('worse');
    expect(insight.text).toMatch(/^Your average is 10.0% higher than last month/);
  });

  test('handles a missing previous month and an empty current month', () => {
    expect(buildInsight(report(120, { low: 0, inRange: 1, high: 0 }), report(null, { low: 0, inRange: 0, high: 0 })).tone).toBe(
      'neutral'
    );
    expect(buildInsight(report(null, { low: 0, inRange: 0, high: 0 }), report(150, { low: 0, inRange: 1, high: 0 }))).toBeNull();
  });
});
