const pool = require('../db/pool');
const config = require('../config');
const HttpError = require('../utils/httpError');
const { readingAlerts, patternAlerts, THRESHOLDS, PATTERN_WINDOW_DAYS } = require('../utils/alertRules');
const { addDays, todayInTimeZone } = require('../utils/dates');
const { notifyDoctors } = require('./notificationService');

const ALERT_COLUMNS = `a.id, a.patient_id, a.reading_id, a.type, a.severity, a.title, a.message, a.value,
  a.reading_date, a.slot, a.created_at`;

async function insertAlert(patientId, alert) {
  const { rows } = await pool.query(
    `INSERT INTO alerts (patient_id, reading_id, type, severity, title, message, value, reading_date, slot, dedupe_key)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING *`,
    [
      patientId,
      alert.readingId ?? null,
      alert.type,
      alert.severity,
      alert.title,
      alert.message,
      alert.value ?? null,
      alert.date,
      alert.slot ?? null,
      alert.dedupeKey,
    ]
  );
  return rows[0] || null; // null = this alert already existed
}

async function doctorIdsFor(patientId) {
  const { rows } = await pool.query('SELECT doctor_id FROM doctor_patients WHERE patient_id = $1', [patientId]);
  return rows.map((r) => r.doctor_id);
}

/**
 * Checks a just-saved reading. Creates alerts for a risky value or a risky 7-day pattern,
 * and notifies the patient's doctors. Only recent readings (today or yesterday) raise alerts,
 * so back-filling an old diary doesn't page the doctor about the past.
 * Returns { alerts, doctorsNotified }.
 */
async function evaluateReading(patientId, reading) {
  const today = todayInTimeZone(config.timeZone);
  if (reading.date < addDays(today, -1)) return { alerts: [], doctorsNotified: 0 };

  const candidates = readingAlerts(reading.value).map((a) => ({
    ...a,
    readingId: reading.id,
    value: reading.value,
    date: reading.date,
    slot: reading.slot,
    dedupeKey: `reading:${reading.id}:${a.type}:${reading.value}`,
  }));

  const { rows } = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE value < $3)::int AS lows,
            COUNT(*) FILTER (WHERE value > $4)::int AS very_highs
       FROM readings WHERE user_id = $1 AND reading_date > $2`,
    [patientId, addDays(today, -PATTERN_WINDOW_DAYS), THRESHOLDS.low, THRESHOLDS.veryHigh]
  );
  for (const a of patternAlerts({ lows: rows[0].lows, veryHighs: rows[0].very_highs })) {
    // At most one pattern alert of each kind per patient per day
    candidates.push({ ...a, date: today, dedupeKey: `pattern:${patientId}:${a.type}:${today}` });
  }

  const created = [];
  for (const candidate of candidates) {
    const alert = await insertAlert(patientId, candidate);
    if (alert) created.push(alert);
  }

  const doctorIds = created.length ? await doctorIdsFor(patientId) : [];
  if (created.length && doctorIds.length) await notifyDoctors(created, doctorIds);

  return { alerts: created, doctorsNotified: doctorIds.length };
}

// Alerts for all patients assigned to this doctor, newest first, with read state.
async function listForDoctor(doctorId, { unreadOnly = false, limit = 50 } = {}) {
  const { rows } = await pool.query(
    `SELECT ${ALERT_COLUMNS}, p.name AS patient_name, (r.alert_id IS NOT NULL) AS read
       FROM alerts a
       JOIN doctor_patients dp ON dp.patient_id = a.patient_id AND dp.doctor_id = $1
       JOIN users p ON p.id = a.patient_id
       LEFT JOIN alert_reads r ON r.alert_id = a.id AND r.doctor_id = $1
      WHERE ($2::boolean = false OR r.alert_id IS NULL)
      ORDER BY a.created_at DESC
      LIMIT $3`,
    [doctorId, unreadOnly, limit]
  );
  return rows;
}

async function unreadCount(doctorId) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
       FROM alerts a
       JOIN doctor_patients dp ON dp.patient_id = a.patient_id AND dp.doctor_id = $1
      WHERE NOT EXISTS (SELECT 1 FROM alert_reads r WHERE r.alert_id = a.id AND r.doctor_id = $1)`,
    [doctorId]
  );
  return rows[0].count;
}

async function markRead(doctorId, alertId) {
  const { rowCount } = await pool.query(
    `INSERT INTO alert_reads (alert_id, doctor_id)
     SELECT a.id, $1 FROM alerts a
       JOIN doctor_patients dp ON dp.patient_id = a.patient_id AND dp.doctor_id = $1
      WHERE a.id = $2
     ON CONFLICT DO NOTHING`,
    [doctorId, alertId]
  );
  if (rowCount === 0) {
    const exists = await pool.query(
      `SELECT 1 FROM alerts a JOIN doctor_patients dp ON dp.patient_id = a.patient_id AND dp.doctor_id = $1
        WHERE a.id = $2`,
      [doctorId, alertId]
    );
    if (!exists.rowCount) throw new HttpError(404, 'Alert not found.');
  }
}

async function markAllRead(doctorId) {
  await pool.query(
    `INSERT INTO alert_reads (alert_id, doctor_id)
     SELECT a.id, $1 FROM alerts a
       JOIN doctor_patients dp ON dp.patient_id = a.patient_id AND dp.doctor_id = $1
     ON CONFLICT DO NOTHING`,
    [doctorId]
  );
}

// The patient's own recent alerts
async function listForPatient(patientId, limit = 10) {
  const { rows } = await pool.query(
    `SELECT ${ALERT_COLUMNS} FROM alerts a WHERE a.patient_id = $1 ORDER BY a.created_at DESC LIMIT $2`,
    [patientId, limit]
  );
  return rows;
}

module.exports = { evaluateReading, listForDoctor, unreadCount, markRead, markAllRead, listForPatient };
