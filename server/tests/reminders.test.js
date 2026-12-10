const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const pool = require('../src/db/pool');
const { logDailyReminders } = require('../src/services/reminderService');
const { processReminderJob } = require('../src/jobs/reminderQueue');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const DATE = '2026-10-15';
const ALL_SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

async function remindersInDb() {
  const { rows } = await pool.query(
    `SELECT u.name, l.reminder_date AS date, l.readings_count, l.missing_slots, l.message
       FROM reminder_logs l JOIN users u ON u.id = l.user_id ORDER BY u.name`
  );
  return rows;
}

describe('daily reminder job', () => {
  test('logs a reminder only for patients with fewer than 4 readings that day', async () => {
    const complete = await createUser({ name: 'Complete Patient' });
    const partial = await createUser({ name: 'Partial Patient' });
    await createUser({ name: 'Empty Patient' });
    await createUser({ name: 'Dr. Who', role: 'doctor' }); // doctors are never reminded

    for (const slot of ALL_SLOTS) await addReading(complete.auth, { date: DATE, slot, value: 120 });
    await addReading(partial.auth, { date: DATE, slot: 'morning_fasting', value: 100 });
    await addReading(partial.auth, { date: DATE, slot: 'after_lunch', value: 160 });

    const result = await logDailyReminders(DATE);

    expect(result).toEqual({ date: DATE, reminded: 2 });
    expect(await remindersInDb()).toEqual([
      {
        name: 'Empty Patient',
        date: DATE,
        readings_count: 0,
        missing_slots: ALL_SLOTS,
        message:
          'Empty, you have 0 of 4 readings for 15 Oct 2026. Missing: Morning (fasting), After breakfast, After lunch, After dinner.',
      },
      {
        name: 'Partial Patient',
        date: DATE,
        readings_count: 2,
        missing_slots: ['after_breakfast', 'after_dinner'],
        message: 'Partial, you have 2 of 4 readings for 15 Oct 2026. Missing: After breakfast, After dinner.',
      },
    ]);
  });

  test('running the job twice for the same day keeps one entry per patient, updated', async () => {
    const patient = await createUser({ name: 'Asha' });
    await logDailyReminders(DATE);
    await addReading(patient.auth, { date: DATE, slot: 'after_lunch', value: 150 });
    await logDailyReminders(DATE);

    const rows = await remindersInDb();
    expect(rows).toHaveLength(1);
    expect(rows[0].readings_count).toBe(1);
  });

  test('the BullMQ job processor uses the date from the job, or today by default', async () => {
    await createUser({ name: 'Asha' });

    const withDate = await processReminderJob({ data: { date: DATE } });
    const withoutDate = await processReminderJob({ data: {} });

    expect(withDate).toEqual({ date: DATE, reminded: 1 });
    expect(withoutDate.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(withoutDate.date).not.toBe(DATE);
  });

  test("GET /api/reminders returns the patient's own reminders, newest first", async () => {
    const asha = await createUser({ name: 'Asha' });
    const ravi = await createUser({ name: 'Ravi' });
    await logDailyReminders('2026-10-14');
    await logDailyReminders(DATE);

    const res = await request(app).get('/api/reminders').set('Authorization', asha.auth);

    expect(res.status).toBe(200);
    expect(res.body.reminders.map((r) => r.date)).toEqual([DATE, '2026-10-14']);
    expect(res.body.reminders[0].message).toMatch(/^Asha,/);

    const doctor = await createUser({ role: 'doctor' });
    const forbidden = await request(app).get('/api/reminders').set('Authorization', doctor.auth);
    expect(forbidden.status).toBe(403);
    expect(ravi).toBeDefined();
  });
});
