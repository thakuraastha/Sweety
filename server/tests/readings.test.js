const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const { todayInTimeZone } = require('../src/utils/dates');
const config = require('../src/config');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const DATE = '2026-10-15';

function tomorrow() {
  const [y, m, d] = todayInTimeZone(config.timeZone).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

describe('POST /api/readings', () => {
  test('adds a reading', async () => {
    const { auth } = await createUser();
    const res = await addReading(auth, { date: DATE, slot: 'morning_fasting', value: 95 });

    expect(res.status).toBe(201);
    expect(res.body.reading).toMatchObject({ date: DATE, slot: 'morning_fasting', value: 95 });
  });

  test('accepts a reading for today', async () => {
    const { auth } = await createUser();
    const today = todayInTimeZone(config.timeZone);
    const res = await addReading(auth, { date: today, slot: 'after_lunch', value: 140 });
    expect(res.status).toBe(201);
  });

  test('rejects a missing value', async () => {
    const { auth } = await createUser();
    const res = await addReading(auth, { date: DATE, slot: 'after_lunch' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  test('rejects a value outside 40-600', async () => {
    const { auth } = await createUser();
    const res = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 601 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects a future date', async () => {
    const { auth } = await createUser();
    const res = await addReading(auth, { date: tomorrow(), slot: 'after_lunch', value: 120 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('allows only one reading per slot per day', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const res = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 160 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('allows at most 4 readings per day', async () => {
    const { auth } = await createUser();
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      await addReading(auth, { date: DATE, slot, value: 120 });
    }
    const res = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 130 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  test('the same slot on a different day is fine', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const res = await addReading(auth, { date: '2026-10-14', slot: 'after_lunch', value: 150 });
    expect(res.status).toBe(201);
  });
});

describe('GET /api/readings', () => {
  test('returns only the logged in user\'s readings, newest first, with pagination', async () => {
    const asha = await createUser();
    const ravi = await createUser();
    await addReading(asha.auth, { date: '2026-10-14', slot: 'after_dinner', value: 150 });
    await addReading(asha.auth, { date: '2026-10-15', slot: 'after_lunch', value: 140 });
    await addReading(asha.auth, { date: '2026-10-15', slot: 'morning_fasting', value: 100 });
    await addReading(ravi.auth, { date: '2026-10-15', slot: 'after_lunch', value: 300 });

    const res = await request(app).get('/api/readings?page=1&limit=2').set('Authorization', asha.auth);

    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => [r.date, r.slot])).toEqual([
      ['2026-10-15', 'morning_fasting'],
      ['2026-10-15', 'after_lunch'],
    ]);
    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const page2 = await request(app).get('/api/readings?page=2&limit=2').set('Authorization', asha.auth);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.data[0].date).toBe('2026-10-14');
  });

  test('rejects invalid pagination values', async () => {
    const { auth } = await createUser();
    const res = await request(app).get('/api/readings?page=0').set('Authorization', auth);
    expect(res.status).toBe(400);
  });
});

describe('GET /api/readings/days', () => {
  test('groups readings by day, newest day first, and paginates by day', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: '2026-10-13', slot: 'after_lunch', value: 150 });
    await addReading(auth, { date: '2026-10-14', slot: 'after_dinner', value: 160 });
    await addReading(auth, { date: '2026-10-15', slot: 'after_lunch', value: 141 });
    await addReading(auth, { date: '2026-10-15', slot: 'morning_fasting', value: 100 });

    const res = await request(app).get('/api/readings/days?limit=2').set('Authorization', auth);

    expect(res.status).toBe(200);
    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data.map((d) => d.date)).toEqual(['2026-10-15', '2026-10-14']);
    // Both readings of the 15th are on the same page, in slot order
    expect(res.body.data[0].readings.map((r) => r.slot)).toEqual(['morning_fasting', 'after_lunch']);
    expect(res.body.data[0].average).toBe(120.5);

    const page2 = await request(app).get('/api/readings/days?limit=2&page=2').set('Authorization', auth);
    expect(page2.body.data.map((d) => d.date)).toEqual(['2026-10-13']);
  });

  test('returns an empty list for a new user', async () => {
    const { auth } = await createUser();
    const res = await request(app).get('/api/readings/days').set('Authorization', auth);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });
});

describe('PUT and DELETE /api/readings/:id', () => {
  test('edits a reading', async () => {
    const { auth } = await createUser();
    const created = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });

    const res = await request(app)
      .put(`/api/readings/${created.body.reading.id}`)
      .set('Authorization', auth)
      .send({ date: DATE, slot: 'after_lunch', value: 175 });

    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(175);
  });

  test('editing into a slot that is already used is rejected', async () => {
    const { auth } = await createUser();
    await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const dinner = await addReading(auth, { date: DATE, slot: 'after_dinner', value: 170 });

    const res = await request(app)
      .put(`/api/readings/${dinner.body.reading.id}`)
      .set('Authorization', auth)
      .send({ date: DATE, slot: 'after_lunch', value: 170 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('deletes a reading', async () => {
    const { auth } = await createUser();
    const created = await addReading(auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const id = created.body.reading.id;

    const res = await request(app).delete(`/api/readings/${id}`).set('Authorization', auth);
    expect(res.status).toBe(204);

    const again = await request(app).get(`/api/readings/${id}`).set('Authorization', auth);
    expect(again.status).toBe(404);
  });

  test('a user cannot edit or delete someone else\'s reading', async () => {
    const owner = await createUser();
    const other = await createUser();
    const created = await addReading(owner.auth, { date: DATE, slot: 'after_lunch', value: 150 });
    const id = created.body.reading.id;

    const edit = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', other.auth)
      .send({ date: DATE, slot: 'after_lunch', value: 99 });
    const del = await request(app).delete(`/api/readings/${id}`).set('Authorization', other.auth);

    expect(edit.status).toBe(404);
    expect(del.status).toBe(404);
  });
});
