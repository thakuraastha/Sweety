// Creates a demo user with sample readings for the previous month and this month (up to today).
// Safe to run more than once: the demo user is deleted and re-created each time.
const bcrypt = require('bcryptjs');
const pool = require('./pool');
const migrate = require('./migrate');
const config = require('../config');
const { todayInTimeZone, toDateString } = require('../utils/dates');
const { SLOTS } = require('../utils/slots');

const DEMO_USER = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };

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

function buildReadings(today) {
  const random = createRandom(42);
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
      let value = Math.round(min + random() * (max - min));
      if (random() < 0.03) value = 62 + Math.round(random() * 6); // an occasional low
      readings.push({ date, slot, value });
    }
  }
  return readings;
}

async function seed() {
  await migrate();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE email = $1', [DEMO_USER.email]);

    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    const userId = rows[0].id;

    const readings = buildReadings(todayInTimeZone(config.timeZone));
    for (const r of readings) {
      await client.query('INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)', [
        userId,
        r.date,
        r.slot,
        r.value,
      ]);
    }

    await client.query('COMMIT');
    console.log(`Seeded demo user ${DEMO_USER.email} (password: ${DEMO_USER.password}) with ${readings.length} readings.`);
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
