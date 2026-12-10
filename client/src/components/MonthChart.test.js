import { toChartRows } from './MonthChart';

test('groups readings into one chart row per day with the daily average', () => {
  const rows = toChartRows([
    { date: '2026-10-02', slot: 'after_lunch', value: 150 },
    { date: '2026-10-01', slot: 'morning_fasting', value: 95 },
    { date: '2026-10-02', slot: 'morning_fasting', value: 101 },
  ]);

  expect(rows).toEqual([
    { date: '2026-10-01', label: '1 Oct', morning_fasting: 95, average: 95 },
    { date: '2026-10-02', label: '2 Oct', morning_fasting: 101, after_lunch: 150, average: 125.5 },
  ]);
});
