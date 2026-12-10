const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

function getReport(auth, type, date) {
  return request(app).get(`/api/reports/${type}?date=${date}`).set('Authorization', auth);
}

describe('reports', () => {
  let auth;

  beforeEach(async () => {
    ({ auth } = await createUser());
    // Previous month (September)
    await addReading(auth, { date: '2026-09-01', slot: 'morning_fasting', value: 90 });
    await addReading(auth, { date: '2026-09-30', slot: 'after_dinner', value: 210 });
    // October, before and on the selected date
    await addReading(auth, { date: '2026-10-01', slot: 'after_lunch', value: 100 });
    await addReading(auth, { date: '2026-10-15', slot: 'after_lunch', value: 150 });
    await addReading(auth, { date: '2026-10-15', slot: 'morning_fasting', value: 101 });
    await addReading(auth, { date: '2026-10-15', slot: 'after_dinner', value: 180 });
    // After the selected date - must not be counted in month-to-date
    await addReading(auth, { date: '2026-10-20', slot: 'after_lunch', value: 400 });
  });

  test('daily report: stats and the readings of that day in slot order', async () => {
    const res = await getReport(auth, 'daily', '2026-10-15');

    expect(res.status).toBe(200);
    expect(res.body.range).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    // (150 + 101 + 180) / 3 = 143.666... -> 143.7
    expect(res.body.stats).toEqual({
      count: 3,
      highest: 180,
      lowest: 101,
      average: 143.7,
      ranges: { low: 0, inRange: 3, high: 0 },
    });
    expect(res.body.readings.map((r) => r.slot)).toEqual(['morning_fasting', 'after_lunch', 'after_dinner']);
  });

  test('month-to-date report: 1st of the month to the selected date', async () => {
    const res = await getReport(auth, 'month-to-date', '2026-10-15');

    expect(res.body.range).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    // (100 + 150 + 101 + 180) / 4 = 132.75 -> 132.8
    expect(res.body.stats).toEqual({
      count: 4,
      highest: 180,
      lowest: 100,
      average: 132.8,
      ranges: { low: 0, inRange: 4, high: 0 },
    });
  });

  test('monthly report: the whole previous month', async () => {
    const res = await getReport(auth, 'monthly', '2026-10-15');

    expect(res.body.range).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    // 210 is above 180, so it counts as high
    expect(res.body.stats).toEqual({
      count: 2,
      highest: 210,
      lowest: 90,
      average: 150,
      ranges: { low: 0, inRange: 1, high: 1 },
    });
  });

  test('a day without readings returns an empty report', async () => {
    const res = await getReport(auth, 'daily', '2026-10-10');

    expect(res.body.stats).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      ranges: { low: 0, inRange: 0, high: 0 },
    });
    expect(res.body.readings).toEqual([]);
  });

  test('reports only include the logged in user\'s readings', async () => {
    const other = await createUser();
    const res = await getReport(other.auth, 'month-to-date', '2026-10-15');
    expect(res.body.stats.count).toBe(0);
  });

  test('counts low, in range and high readings (70 and 180 count as in range)', async () => {
    const other = await createUser();
    for (const [slot, value] of [
      ['morning_fasting', 69],
      ['after_breakfast', 70],
      ['after_lunch', 180],
      ['after_dinner', 181],
    ]) {
      await addReading(other.auth, { date: '2026-08-10', slot, value });
    }
    const res = await getReport(other.auth, 'daily', '2026-08-10');
    expect(res.body.stats.ranges).toEqual({ low: 1, inRange: 2, high: 1 });
  });

  test('rejects an invalid date', async () => {
    const res = await getReport(auth, 'daily', '2026-02-30');
    expect(res.status).toBe(400);
  });
});
