const pool = require('../db/pool');
const { SLOTS, SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../utils/slots');
const { formatDisplayDate } = require('../utils/dates');

// Patients with fewer than 4 readings on `date`, with the slots they have filled.
async function findPatientsMissingReadings(date) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name,
            COALESCE(array_agg(r.slot) FILTER (WHERE r.slot IS NOT NULL), '{}') AS slots
       FROM users u
       LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
      WHERE u.role = 'patient'
      GROUP BY u.id
     HAVING COUNT(r.id) < $2
      ORDER BY u.id`,
    [date, MAX_READINGS_PER_DAY]
  );
  return rows.map((row) => ({
    userId: row.id,
    name: row.name,
    readingsCount: row.slots.length,
    missingSlots: SLOTS.filter((slot) => !row.slots.includes(slot)),
  }));
}

function reminderMessage({ name, readingsCount, missingSlots }, date) {
  const firstName = name.split(' ')[0];
  const missing = missingSlots.map((slot) => SLOT_LABELS[slot]).join(', ');
  return `${firstName}, you have ${readingsCount} of ${MAX_READINGS_PER_DAY} readings for ${formatDisplayDate(
    date
  )}. Missing: ${missing}.`;
}

// The work done by the daily reminder job: one log entry per patient who is missing readings.
async function logDailyReminders(date) {
  const patients = await findPatientsMissingReadings(date);

  for (const patient of patients) {
    const message = reminderMessage(patient, date);
    await pool.query(
      `INSERT INTO reminder_logs (user_id, reminder_date, readings_count, missing_slots, message)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, reminder_date)
       DO UPDATE SET readings_count = EXCLUDED.readings_count,
                     missing_slots  = EXCLUDED.missing_slots,
                     message        = EXCLUDED.message,
                     created_at     = NOW()`,
      [patient.userId, date, patient.readingsCount, patient.missingSlots, message]
    );
    if (process.env.NODE_ENV !== 'test') console.log(`[reminder] ${message}`);
  }

  return { date, reminded: patients.length };
}

async function listReminders(userId, limit = 7) {
  const { rows } = await pool.query(
    `SELECT id, reminder_date AS date, readings_count, missing_slots, message, created_at
       FROM reminder_logs WHERE user_id = $1
      ORDER BY reminder_date DESC LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

module.exports = { findPatientsMissingReadings, logDailyReminders, listReminders, reminderMessage };
