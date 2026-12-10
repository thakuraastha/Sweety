const { isValidDateString, todayInTimeZone, getReportRanges, addDays } = require('../src/utils/dates');

describe('getReportRanges', () => {
  test('matches the example from the spec (selected date 15 Oct 2026)', () => {
    expect(getReportRanges('2026-10-15')).toEqual({
      daily: { from: '2026-10-15', to: '2026-10-15' },
      monthToDate: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  test('previous month of January is December of the previous year', () => {
    expect(getReportRanges('2026-01-10').monthly).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('handles February in leap and non-leap years', () => {
    expect(getReportRanges('2028-03-31').monthly).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(getReportRanges('2026-03-31').monthly).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
});

describe('isValidDateString', () => {
  test.each(['2026-10-15', '2028-02-29'])('accepts %s', (value) => {
    expect(isValidDateString(value)).toBe(true);
  });

  test.each(['2026-02-30', '2026-13-01', '15-10-2026', '2026-1-5', '', null, 20261015])(
    'rejects %p',
    (value) => {
      expect(isValidDateString(value)).toBe(false);
    }
  );
});

describe('todayInTimeZone', () => {
  test('uses the given time zone to decide the date', () => {
    const instant = new Date('2026-10-15T20:00:00Z'); // already 16 Oct in India
    expect(todayInTimeZone('UTC', instant)).toBe('2026-10-15');
    expect(todayInTimeZone('Asia/Kolkata', instant)).toBe('2026-10-16');
  });
});

describe('addDays', () => {
  test('moves across month and year boundaries', () => {
    expect(addDays('2026-10-15', -29)).toBe('2026-09-16');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});
