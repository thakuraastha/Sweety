// Creates demo accounts:
//   - two patients with sample readings for the previous month and this month (up to today)
//   - a doctor who can view both patients' reports
//   - a week of reminder log entries (what the daily reminder job would have written)
// Safe to run more than once: the demo accounts are deleted and re-created each time.
const bcrypt = require('bcryptjs');
const pool = require('./pool');
const migrate = require('./migrate');
const config = require('../config');
const { todayInTimeZone, toDateString, addDays } = require('../utils/dates');
const { logDailyReminders } = require('../services/reminderService');
const { SLOTS } = require('../utils/slots');

const DEMO_PATIENTS = [
  { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234', seed: 42, offset: 0 },
  { name: 'Ravi Kumar', email: 'ravi@sweety.app', password: 'Demo@1234', seed: 7, offset: 25 },
];
const DEMO_DOCTOR = { name: 'Dr. Meera Rao', email: 'doctor@sweety.app', password: 'Doctor@1234' };

// Typical ranges per slot, so the sample data looks realistic.
const SLOT_RANGES = {
  morning_fasting: [82, 135],
  after_breakfast: [120, 205],
  after_lunch: [125, 215],
  after_dinner: [115, 225],
};

// Small seeded random number generator, so every run produces the same data.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// `offset` shifts all values up, so the second patient's numbers look different.
function buildReadings(today, seed, offset) {
  const random = createRandom(seed);
  const [year, month, day] = today.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 2, 1)); // 1st of the previous month
  const end = new Date(Date.UTC(year, month - 1, day));
  const readings = [];

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = toDateString(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    const roll = random();
    if (roll < 0.08) continue; // a few days with no readings at all

    // Most days have all 4 readings, some have only 2 or 3.
    let slots = SLOTS;
    if (roll > 0.8) slots = SLOTS.filter(() => random() > 0.4);
    if (date === today) slots = SLOTS.slice(0, 2); // today: only morning and breakfast so far

    for (const slot of slots) {
      const [min, max] = SLOT_RANGES[slot];
      let value = Math.round(min + offset + random() * (max - min));
      if (random() < 0.03) value = 62 + Math.round(random() * 6); // an occasional low
      readings.push({ date, slot, value });
    }
  }
  return readings;
}

async function createUser(client, { name, email, password }, role) {
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await client.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [name, email, passwordHash, role]
  );
  return rows[0].id;
}

async function seed() {
  await migrate();
  const today = todayInTimeZone(config.timeZone);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const emails = [...DEMO_PATIENTS.map((p) => p.email), DEMO_DOCTOR.email];
    await client.query('DELETE FROM users WHERE email = ANY($1)', [emails]);

    const doctorId = await createUser(client, DEMO_DOCTOR, 'doctor');

    for (const patient of DEMO_PATIENTS) {
      const patientId = await createUser(client, patient, 'patient');
      const readings = buildReadings(today, patient.seed, patient.offset);
      for (const r of readings) {
        await client.query('INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)', [
          patientId,
          r.date,
          r.slot,
          r.value,
        ]);
      }
      await client.query('INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)', [doctorId, patientId]);
      console.log(`Patient ${patient.email} (password: ${patient.password}) - ${readings.length} readings`);
    }

    await client.query('COMMIT');
    console.log(`Doctor  ${DEMO_DOCTOR.email} (password: ${DEMO_DOCTOR.password}) - can view both patients`);

    // Reminder history for the past week, as if the daily reminder job had been running
    let reminders = 0;
    for (let daysAgo = 7; daysAgo >= 1; daysAgo -= 1) {
      reminders += (await logDailyReminders(addDays(today, -daysAgo))).reminded;
    }
    console.log(`Reminder log: ${reminders} entries for the past 7 days`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
