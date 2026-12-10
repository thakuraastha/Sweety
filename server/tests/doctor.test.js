const request = require('supertest');
const { app, setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

function shareWith(patient, email) {
  return request(app).post('/api/doctors').set('Authorization', patient.auth).send({ email });
}

describe('doctor role', () => {
  let doctor;
  let patient;

  beforeEach(async () => {
    doctor = await createUser({ name: 'Dr. Meera', email: 'meera@clinic.com', role: 'doctor' });
    patient = await createUser({ name: 'Asha' });
    await addReading(patient.auth, { date: '2026-10-15', slot: 'morning_fasting', value: 100 });
    await addReading(patient.auth, { date: '2026-10-15', slot: 'after_lunch', value: 160 });
  });

  describe('patient shares reports with a doctor', () => {
    test('adds a doctor by email and lists them', async () => {
      const res = await shareWith(patient, 'Meera@Clinic.com');
      expect(res.status).toBe(201);
      expect(res.body.doctor).toMatchObject({ name: 'Dr. Meera', email: 'meera@clinic.com' });

      const list = await request(app).get('/api/doctors').set('Authorization', patient.auth);
      expect(list.body.doctors.map((d) => d.email)).toEqual(['meera@clinic.com']);
    });

    test('rejects an email that is not a doctor account', async () => {
      const other = await createUser({ email: 'not-a-doctor@example.com' });
      const unknown = await shareWith(patient, 'nobody@example.com');
      const notDoctor = await shareWith(patient, other.user.email);

      expect(unknown.status).toBe(404);
      expect(notDoctor.status).toBe(404);
      expect(notDoctor.body.error).toBe('No doctor account found with this email.');
    });

    test('rejects adding the same doctor twice and an empty email', async () => {
      await shareWith(patient, 'meera@clinic.com');
      const again = await shareWith(patient, 'meera@clinic.com');
      const empty = await shareWith(patient, '  ');

      expect(again.status).toBe(409);
      expect(empty.status).toBe(400);
    });

    test('removing a doctor takes away their access', async () => {
      await shareWith(patient, 'meera@clinic.com');
      const removed = await request(app)
        .delete(`/api/doctors/${doctor.user.id}`)
        .set('Authorization', patient.auth);
      expect(removed.status).toBe(204);

      const report = await request(app)
        .get(`/api/patients/${patient.user.id}/reports/daily?date=2026-10-15`)
        .set('Authorization', doctor.auth);
      expect(report.status).toBe(404);
    });
  });

  describe('doctor views assigned patients', () => {
    beforeEach(() => shareWith(patient, 'meera@clinic.com'));

    test('lists assigned patients with their last reading date', async () => {
      const res = await request(app).get('/api/patients').set('Authorization', doctor.auth);

      expect(res.status).toBe(200);
      expect(res.body.patients).toEqual([
        expect.objectContaining({ id: patient.user.id, name: 'Asha', last_reading_date: '2026-10-15' }),
      ]);
    });

    test('includes a summary of the last 30 days for each patient', async () => {
      const { todayInTimeZone } = require('../src/utils/dates');
      const config = require('../src/config');
      const today = todayInTimeZone(config.timeZone);
      await addReading(patient.auth, { date: today, slot: 'morning_fasting', value: 90 });
      await addReading(patient.auth, { date: today, slot: 'after_lunch', value: 250 });

      const res = await request(app).get('/api/patients').set('Authorization', doctor.auth);
      // The two October readings are older than 30 days, so only today's two count
      expect(res.body.patients[0]).toMatchObject({
        last_reading_date: today,
        recent_count: 2,
        recent_average: 170,
        recent_in_range: 1,
        recent_very_lows: 0,
      });
    });

    test("can view an assigned patient's reports", async () => {
      const res = await request(app)
        .get(`/api/patients/${patient.user.id}/reports/daily?date=2026-10-15`)
        .set('Authorization', doctor.auth);

      expect(res.status).toBe(200);
      expect(res.body.stats).toMatchObject({ count: 2, highest: 160, lowest: 100, average: 130 });
      expect(res.body.readings).toHaveLength(2);

      const monthly = await request(app)
        .get(`/api/patients/${patient.user.id}/reports/month-to-date?date=2026-10-31`)
        .set('Authorization', doctor.auth);
      expect(monthly.body.stats.count).toBe(2);
    });

    test('cannot view a patient who is not assigned to them', async () => {
      const stranger = await createUser({ name: 'Ravi' });
      await addReading(stranger.auth, { date: '2026-10-15', slot: 'after_lunch', value: 200 });

      const info = await request(app).get(`/api/patients/${stranger.user.id}`).set('Authorization', doctor.auth);
      const report = await request(app)
        .get(`/api/patients/${stranger.user.id}/reports/daily?date=2026-10-15`)
        .set('Authorization', doctor.auth);

      expect(info.status).toBe(404);
      expect(report.status).toBe(404);
    });

    test('returns 404 for an unknown report type', async () => {
      const res = await request(app)
        .get(`/api/patients/${patient.user.id}/reports/yearly`)
        .set('Authorization', doctor.auth);
      expect(res.status).toBe(404);
    });
  });

  describe('role checks', () => {
    test('a doctor cannot record readings or use the patient report routes', async () => {
      const add = await addReading(doctor.auth, { date: '2026-10-15', slot: 'after_lunch', value: 120 });
      const reports = await request(app).get('/api/reports/daily').set('Authorization', doctor.auth);

      expect(add.status).toBe(403);
      expect(add.body.error).toBe('Only patients can do this.');
      expect(reports.status).toBe(403);
    });

    test('a patient cannot use the doctor routes', async () => {
      const res = await request(app).get('/api/patients').set('Authorization', patient.auth);
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Only doctors can do this.');
    });
  });
});
