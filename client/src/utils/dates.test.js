import { formatDate, formatRange, todayString } from './dates';

describe('date formatting', () => {
  test('formats dates like the examples in the spec', () => {
    expect(formatDate('2026-10-15')).toBe('15 Oct 2026');
    expect(formatRange('2026-10-01', '2026-10-15')).toBe('1 Oct – 15 Oct 2026');
    expect(formatRange('2026-09-01', '2026-09-30')).toBe('1 Sep – 30 Sep 2026');
    expect(formatRange('2026-10-15', '2026-10-15')).toBe('15 Oct 2026');
  });

  test('todayString uses the local date', () => {
    expect(todayString(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});
