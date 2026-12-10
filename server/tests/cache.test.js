const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const reportCache = require('../src/cache/reportCache');
const { MemoryStore } = require('../src/cache/stores');

beforeAll(setupDb);
beforeEach(async () => {
  await resetDb();
  reportCache.setStore(new MemoryStore());
});
afterEach(() => reportCache.setStore(null));
afterAll(closeDb);

const DATE = '2026-10-15';

function getReport(auth, type = 'month-to-date') {
  return request(app).get(`/api/reports/${type}?date=${DATE}`).set('Authorization', auth);
}

describe('report cache', () => {
  test('the second request is served from the cache', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });

    const first = await getReport(auth);
    const second = await getReport(auth);

    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body).toEqual(first.body);
  });

  test.each([
    ['adding', async (auth) => addReading(auth, { date: DATE, slot: 'after_dinner', value: 210 })],
    [
      'editing',
      async (auth, id) =>
        request(app)
          .put(`/api/readings/${id}`)
          .set('Authorization', auth)
          .send({ date: DATE, slot: 'after_lunch', value: 210 }),
    ],
    ['deleting', async (auth, id) => request(app).delete(`/api/readings/${id}`).set('Authorization', auth)],
  ])('%s a reading clears the cached reports', async (_, change) => {
    const { auth } = await createUser();
    const created = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const before = await getReport(auth);
    expect((await getReport(auth)).headers['x-cache']).toBe('HIT');

    await change(auth, created.body.reading.id);

    const after = await getReport(auth);
    expect(after.headers['x-cache']).toBe('MISS');
    expect(after.body.stats).not.toEqual(before.body.stats);
  });

  test("one user's change does not clear another user's cache", async () => {
    const asha = await createUser();
    const ravi = await createUser();
    await getReport(asha.auth);

    await addReading(ravi.auth, { date: DATE, slot: 'after_lunch', value: 150 });

    expect((await getReport(asha.auth)).headers['x-cache']).toBe('HIT');
  });

  test("a doctor viewing a patient's report uses the same cache entry", async () => {
    const doctor = await createUser({ email: 'dr@clinic.com', role: 'doctor' });
    const patient = await createUser();
    await request(app).post('/api/doctors').set('Authorization', patient.auth).send({ email: 'dr@clinic.com' });
    await getReport(patient.auth);

    const res = await request(app)
      .get(`/api/patients/${patient.user.id}/reports/month-to-date?date=${DATE}`)
      .set('Authorization', doctor.auth);

    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('HIT');
  });

  test('if the cache is down, reports still come from the database', async () => {
    const broken = {
      get: () => Promise.reject(new Error('connection refused')),
      set: () => Promise.reject(new Error('connection refused')),
      invalidateUser: () => Promise.reject(new Error('connection refused')),
      close: async () => {},
    };
    reportCache.setStore(broken);
    const { auth } = await createUser();
    const created = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });

    const res = await getReport(auth);

    expect(created.status).toBe(201); // saving a reading is not affected either
    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('OFF');
    expect(res.body.stats.count).toBe(1);
  });

  test('with no cache configured, reports work and say OFF', async () => {
    reportCache.setStore(null);
    const { auth } = await createUser();
    const res = await getReport(auth);
    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('OFF');
  });
});
