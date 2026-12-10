const request = require('supertest');
const { analyze } = require('../src/services/insightService');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const config = require('../src/config');
const { todayInTimeZone, addDays } = require('../src/utils/dates');

const TODAY = '2026-10-30';
const SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

// days of readings: values[slot] for each day going back from TODAY
function makeReadings(days, valueFor) {
  const readings = [];
  for (let d = 0; d < days; d += 1) {
    const date = addDays(TODAY, -d);
    SLOTS.forEach((slot, i) => {
      const value = valueFor(slot, d, i);
      if (value !== null) readings.push({ date, slot, value });
    });
  }
  return readings;
}

const ids = (analysis) => analysis.findings.map((f) => f.id);

describe('analyze readings', () => {
  test('steady in-range readings: on track', () => {
    const analysis = analyze(makeReadings(20, (slot) => (slot === 'morning_fasting' ? 100 : 140)), { today: TODAY });
    expect(ids(analysis)).toEqual(['on_track']);
    expect(analysis.stats).toMatchObject({ count: 80, inRangePct: 100, low: 0 });
  });

  test('very low readings are urgent and come first', () => {
    const analysis = analyze(
      makeReadings(20, (slot, d) => (d === 2 && slot === 'after_dinner' ? 50 : d === 5 && slot === 'after_lunch' ? 65 : 120)),
      { today: TODAY }
    );
    expect(analysis.findings[0]).toMatchObject({ id: 'very_lows', level: 'urgent' });
    expect(analysis.findings[0].detail).toMatch(/2 readings were below 70.*including 1 below 54/);
  });

  test('high readings after lunch are flagged with eating and activity suggestions', () => {
    const analysis = analyze(makeReadings(20, (slot) => (slot === 'after_lunch' ? 210 : 120)), { today: TODAY });
    const finding = analysis.findings.find((f) => f.id === 'after_meal_highs');
    expect(finding.title).toBe('Readings after lunch are often high');
    expect(finding.suggestions.map((s) => s.source)).toEqual(['plate-method', 'meal-planning', 'get-active', 'physical-activity']);
  });

  test('high fasting readings point to the dawn phenomenon and the doctor', () => {
    const analysis = analyze(makeReadings(20, (slot) => (slot === 'morning_fasting' ? 150 : 130)), { today: TODAY });
    const finding = analysis.findings.find((f) => f.id === 'fasting_highs');
    expect(finding.detail).toMatch(/morning average is 150/);
    expect(finding.suggestions[0].source).toBe('morning-highs');
  });

  test('low time in range, very highs and a rising trend', () => {
    const analysis = analyze(
      makeReadings(14, (slot, d) => (d < 7 ? (slot === 'after_dinner' ? 260 : 200) : 130)),
      { today: TODAY }
    );
    expect(ids(analysis)).toEqual(expect.arrayContaining(['very_highs', 'time_in_range', 'rising']));
  });

  test('few readings: suggests logging more regularly', () => {
    const analysis = analyze(makeReadings(30, (slot, d) => (d % 5 === 0 && slot === 'morning_fasting' ? 110 : null)), {
      today: TODAY,
    });
    expect(ids(analysis)).toContain('logging');
  });

  test('no readings', () => {
    expect(ids(analyze([], { today: TODAY }))).toEqual(['no_data']);
  });
});

describe('insights API', () => {
  beforeAll(setupDb);
  beforeEach(resetDb);
  afterAll(closeDb);

  const today = () => todayInTimeZone(config.timeZone);

  test('patients get findings with numbered official sources', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: today(), slot: 'after_lunch', value: 60 });

    const res = await request(app).get('/api/insights').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatch(/1 readings, average 60 mg\/dl/);
    const lows = res.body.findings.find((f) => f.id === 'lows');
    expect(lows.suggestions[0]).toEqual({ text: expect.stringMatching(/15-15 rule/), source: 1 });
    expect(res.body.sources[0]).toMatchObject({ number: 1, id: 'treat-low-15-15', organisation: 'CDC' });
  });

  test('the coach note falls back to a plain summary without an AI model', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: today(), slot: 'after_lunch', value: 60 });
    const res = await request(app).get('/api/insights/coach').set('Authorization', auth);
    expect(res.body.mode).toBe('library');
    expect(res.body.note).toMatch(/In the last 30 days/);
  });

  test('doctors see insights only for their own patients', async () => {
    const doctor = await createUser({ email: 'dr@clinic.com', role: 'doctor' });
    const patient = await createUser();
    const stranger = await createUser();
    await request(app).post('/api/doctors').set('Authorization', patient.auth).send({ email: 'dr@clinic.com' });

    const ok = await request(app).get(`/api/patients/${patient.user.id}/insights`).set('Authorization', doctor.auth);
    const no = await request(app).get(`/api/patients/${stranger.user.id}/insights`).set('Authorization', doctor.auth);
    expect(ok.status).toBe(200);
    expect(no.status).toBe(404);
  });

  test('saving a low reading returns immediate-help steps with their source', async () => {
    const { auth } = await createUser();
    const res = await addReading(auth, { date: today(), slot: 'after_lunch', value: 62 });
    expect(res.body.help).toEqual([
      expect.objectContaining({ id: 'low', title: 'Treat it now: the 15-15 rule', organisation: 'CDC' }),
    ]);
  });

  test('rejects an invalid days value', async () => {
    const { auth } = await createUser();
    expect((await request(app).get('/api/insights?days=3').set('Authorization', auth)).status).toBe(400);
  });
});
