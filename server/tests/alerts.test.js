const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const pool = require('../src/db/pool');
const config = require('../src/config');
const { todayInTimeZone, addDays } = require('../src/utils/dates');
const { readingAlerts, patternAlerts } = require('../src/utils/alertRules');
const { sendAlertEmail, buildEmail } = require('../src/services/notificationService');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const today = () => todayInTimeZone(config.timeZone);
const waitForEmails = () => new Promise((resolve) => setTimeout(resolve, 150));

async function patientWithDoctor() {
  const doctor = await createUser({ name: 'Dr. Meera', email: 'meera@clinic.com', role: 'doctor' });
  const patient = await createUser({ name: 'Asha Rao' });
  await request(app).post('/api/doctors').set('Authorization', patient.auth).send({ email: 'meera@clinic.com' });
  return { doctor, patient };
}

describe('alert rules', () => {
  test.each([
    [53, 'very_low', 'urgent'],
    [40, 'very_low', 'urgent'],
    [54, 'low', 'warning'],
    [69, 'low', 'warning'],
    [251, 'very_high', 'warning'],
  ])('%i mg/dl -> %s (%s)', (value, type, severity) => {
    expect(readingAlerts(value)).toEqual([expect.objectContaining({ type, severity })]);
  });

  test.each([70, 120, 180, 250])('%i mg/dl raises no alert', (value) => {
    expect(readingAlerts(value)).toEqual([]);
  });

  test('3 or more lows or very highs in 7 days is a pattern', () => {
    expect(patternAlerts({ lows: 2, veryHighs: 2 })).toEqual([]);
    expect(patternAlerts({ lows: 3, veryHighs: 3 }).map((a) => a.type)).toEqual(['repeated_lows', 'repeated_highs']);
  });
});

describe('saving a risky reading', () => {
  test('creates an alert, tells the patient their doctor was notified, and emails the doctor', async () => {
    const { doctor, patient } = await patientWithDoctor();

    const res = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 48 });

    expect(res.status).toBe(201);
    expect(res.body.alerts).toEqual([expect.objectContaining({ type: 'very_low', severity: 'urgent', value: 48 })]);
    expect(res.body.doctorsNotified).toBe(1);

    await waitForEmails();
    const { rows } = await pool.query('SELECT doctor_id, status FROM alert_notifications');
    expect(rows).toEqual([{ doctor_id: doctor.user.id, status: 'logged' }]); // no SMTP in tests, so logged

    const list = await request(app).get('/api/alerts').set('Authorization', doctor.auth);
    expect(list.body.unread).toBe(1);
    expect(list.body.alerts[0]).toMatchObject({ patient_name: 'Asha Rao', title: 'Very low glucose', read: false });
  });

  test('a normal reading creates no alert', async () => {
    const { patient } = await patientWithDoctor();
    const res = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 140 });
    expect(res.body.alerts).toEqual([]);
  });

  test('old readings (back-filled) do not alert the doctor', async () => {
    const { patient } = await patientWithDoctor();
    const res = await addReading(patient.auth, { date: addDays(today(), -3), slot: 'after_lunch', value: 45 });
    expect(res.status).toBe(201);
    expect(res.body.alerts).toEqual([]);
  });

  test('the same problem is only alerted once, and editing to a new risky value alerts again', async () => {
    const { patient } = await patientWithDoctor();
    const created = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 60 });
    const id = created.body.reading.id;

    const same = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', patient.auth)
      .send({ date: today(), slot: 'after_lunch', value: 60 });
    const changed = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', patient.auth)
      .send({ date: today(), slot: 'after_lunch', value: 50 });

    expect(same.body.alerts).toEqual([]);
    expect(changed.body.alerts.map((a) => a.type)).toEqual(['very_low']);
  });

  test('three lows within a week also raise a "repeated lows" alert', async () => {
    const { patient } = await patientWithDoctor();
    await addReading(patient.auth, { date: addDays(today(), -4), slot: 'after_lunch', value: 65 });
    await addReading(patient.auth, { date: today(), slot: 'morning_fasting', value: 66 });
    const third = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 64 });

    expect(third.body.alerts.map((a) => a.type)).toEqual(['low', 'repeated_lows']);
  });

  test('a patient without a doctor still gets the alert, with no doctors notified', async () => {
    const patient = await createUser();
    const res = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 300 });
    expect(res.body.alerts.map((a) => a.type)).toEqual(['very_high']);
    expect(res.body.doctorsNotified).toBe(0);
  });
});

describe('doctor alert inbox', () => {
  test('mark one or all as read; other doctors cannot see or change them', async () => {
    const { doctor, patient } = await patientWithDoctor();
    const other = await createUser({ role: 'doctor' });
    await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 45 });
    await addReading(patient.auth, { date: today(), slot: 'after_dinner', value: 320 });

    const list = await request(app).get('/api/alerts').set('Authorization', doctor.auth);
    expect(list.body.unread).toBe(2);

    const forbidden = await request(app).post(`/api/alerts/${list.body.alerts[0].id}/read`).set('Authorization', other.auth);
    expect(forbidden.status).toBe(404);
    expect((await request(app).get('/api/alerts').set('Authorization', other.auth)).body.alerts).toEqual([]);

    await request(app).post(`/api/alerts/${list.body.alerts[0].id}/read`).set('Authorization', doctor.auth);
    expect((await request(app).get('/api/alerts/unread-count').set('Authorization', doctor.auth)).body.unread).toBe(1);

    await request(app).post('/api/alerts/read-all').set('Authorization', doctor.auth);
    const unread = await request(app).get('/api/alerts?unread=true').set('Authorization', doctor.auth);
    expect(unread.body.alerts).toEqual([]);

    const patients = await request(app).get('/api/patients').set('Authorization', doctor.auth);
    expect(patients.body.patients[0].unread_alerts).toBe(0);
  });

  test('patients cannot use the doctor alert routes', async () => {
    const patient = await createUser();
    expect((await request(app).get('/api/alerts').set('Authorization', patient.auth)).status).toBe(403);
  });
});

describe('alert email', () => {
  test('says who, what and when, and links to the patient', () => {
    const email = buildEmail({
      alert: { title: 'Very low glucose', message: '48 mg/dl is below 54 mg/dl.', severity: 'urgent', reading_date: '2026-10-15', slot: 'after_lunch' },
      patient: { id: 7, name: 'Asha <Rao>', email: 'asha@example.com' },
      doctor: { name: 'Dr. Meera' },
    });
    expect(email.subject).toBe('URGENT: Very low glucose – Asha <Rao>');
    expect(email.text).toContain('When: 15 Oct 2026, After lunch');
    expect(email.text).toContain('/patients/7');
    expect(email.html).toContain('Asha &lt;Rao&gt;'); // escaped in HTML
  });

  test('sending twice records one notification', async () => {
    const { doctor, patient } = await patientWithDoctor();
    const res = await addReading(patient.auth, { date: today(), slot: 'after_lunch', value: 45 });
    await waitForEmails();
    await sendAlertEmail({ alertId: res.body.alerts[0].id, doctorId: doctor.user.id });
    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM alert_notifications');
    expect(rows[0].n).toBe(1);
  });
});
