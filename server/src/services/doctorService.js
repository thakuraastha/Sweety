const pool = require('../db/pool');
const HttpError = require('../utils/httpError');
const config = require('../config');
const { addDays, todayInTimeZone } = require('../utils/dates');
const { LOW_BELOW, HIGH_ABOVE } = require('../utils/ranges');

// ----- Patient side: choose which doctors can see my reports -----

async function listDoctors(patientId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, dp.created_at AS assigned_at
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.doctor_id
      WHERE dp.patient_id = $1
      ORDER BY u.name`,
    [patientId]
  );
  return rows;
}

async function addDoctor(patientId, email) {
  const { rows } = await pool.query(`SELECT id, name, email FROM users WHERE email = $1 AND role = 'doctor'`, [
    email,
  ]);
  const doctor = rows[0];
  if (!doctor) throw new HttpError(404, 'No doctor account found with this email.');

  const result = await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING RETURNING created_at`,
    [doctor.id, patientId]
  );
  if (result.rowCount === 0) throw new HttpError(409, 'This doctor can already see your reports.');

  return { ...doctor, assigned_at: result.rows[0].created_at };
}

async function removeDoctor(patientId, doctorId) {
  const { rowCount } = await pool.query('DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [
    doctorId,
    patientId,
  ]);
  if (rowCount === 0) throw new HttpError(404, 'Doctor not found.');
}

// ----- Doctor side: patients assigned to me -----

// Each patient with a summary of the last 30 days, so the doctor can see at a glance who needs attention.
async function listPatients(doctorId) {
  const since = addDays(todayInTimeZone(config.timeZone), -29);
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, dp.created_at AS assigned_at,
            s.last_reading_date, s.recent_count, s.recent_average, s.recent_in_range, s.recent_very_lows,
            (SELECT COUNT(*)::int FROM alerts al
              WHERE al.patient_id = u.id
                AND NOT EXISTS (SELECT 1 FROM alert_reads ar WHERE ar.alert_id = al.id AND ar.doctor_id = $1)
            ) AS unread_alerts
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       LEFT JOIN LATERAL (
         SELECT MAX(r.reading_date)                                          AS last_reading_date,
                COUNT(*) FILTER (WHERE r.reading_date >= $2)::int            AS recent_count,
                ROUND(AVG(r.value) FILTER (WHERE r.reading_date >= $2), 1)   AS recent_average,
                COUNT(*) FILTER (WHERE r.reading_date >= $2
                                   AND r.value BETWEEN $3 AND $4)::int       AS recent_in_range,
                COUNT(*) FILTER (WHERE r.reading_date >= $2 AND r.value < 54)::int AS recent_very_lows
           FROM readings r
          WHERE r.user_id = u.id
       ) s ON TRUE
      WHERE dp.doctor_id = $1
      ORDER BY u.name`,
    [doctorId, since, LOW_BELOW, HIGH_ABOVE]
  );
  return rows.map((row) => ({
    ...row,
    recent_average: row.recent_average === null ? null : Number(row.recent_average),
  }));
}

// Returns the patient if they are assigned to this doctor, otherwise a 404
// (so a doctor can't find out which other patients exist).
async function getAssignedPatient(doctorId, patientId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
      WHERE dp.doctor_id = $1 AND dp.patient_id = $2`,
    [doctorId, patientId]
  );
  if (!rows[0]) throw new HttpError(404, 'Patient not found.');
  return rows[0];
}

module.exports = { listDoctors, addDoctor, removeDoctor, listPatients, getAssignedPatient };
