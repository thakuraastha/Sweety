// Emails the patient's doctors about an alert. Runs in the background (BullMQ) when Redis is set up,
// otherwise straight after the reading is saved, without delaying the response.
const pool = require('../db/pool');
const config = require('../config');
const { sendMail } = require('./mailer');
const { SLOT_LABELS } = require('../utils/slots');
const { formatDisplayDate } = require('../utils/dates');

let queue = null; // set by the API process when Redis is available

function setNotificationQueue(q) {
  queue = q;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function buildEmail({ alert, patient, doctor }) {
  const when = `${formatDisplayDate(alert.reading_date)}${alert.slot ? `, ${SLOT_LABELS[alert.slot]}` : ''}`;
  const link = `${config.appUrl}/patients/${patient.id}`;
  const subject = `${alert.severity === 'urgent' ? 'URGENT: ' : ''}${alert.title} – ${patient.name}`;
  const text = [
    `Hello ${doctor.name},`,
    '',
    `${patient.name} (${patient.email}) has a new alert in Sweety:`,
    '',
    `${alert.title}: ${alert.message}`,
    `When: ${when}`,
    '',
    `Open the patient's reports: ${link}`,
    '',
    'You receive this because the patient shared their reports with you in Sweety.',
  ].join('\n');
  const html = `<p>Hello ${escapeHtml(doctor.name)},</p>
<p><strong>${escapeHtml(patient.name)}</strong> (${escapeHtml(patient.email)}) has a new alert in Sweety:</p>
<p style="padding:12px 16px;border-radius:10px;background:${alert.severity === 'urgent' ? '#fdecef' : '#fff3e2'}">
<strong>${escapeHtml(alert.title)}</strong><br>${escapeHtml(alert.message)}<br><small>${escapeHtml(when)}</small></p>
<p><a href="${link}">Open the patient's reports</a></p>
<p style="color:#5a7896;font-size:12px">You receive this because the patient shared their reports with you in Sweety.</p>`;
  return { subject, text, html };
}

// Sends one email (one alert, one doctor) and records the result. Safe to run twice.
async function sendAlertEmail({ alertId, doctorId }) {
  const { rows } = await pool.query(
    `SELECT a.*, p.name AS patient_name, p.email AS patient_email, d.name AS doctor_name, d.email AS doctor_email
       FROM alerts a
       JOIN users p ON p.id = a.patient_id
       JOIN users d ON d.id = $2
      WHERE a.id = $1`,
    [alertId, doctorId]
  );
  const row = rows[0];
  if (!row) return { status: 'skipped' };

  const already = await pool.query(
    `SELECT status FROM alert_notifications WHERE alert_id = $1 AND doctor_id = $2 AND channel = 'email'`,
    [alertId, doctorId]
  );
  if (already.rows[0] && already.rows[0].status !== 'failed') return { status: already.rows[0].status };

  const email = buildEmail({
    alert: row,
    patient: { id: row.patient_id, name: row.patient_name, email: row.patient_email },
    doctor: { name: row.doctor_name },
  });

  let status;
  let error = null;
  try {
    status = await sendMail({ to: row.doctor_email, ...email });
  } catch (err) {
    status = 'failed';
    error = err.message;
  }

  await pool.query(
    `INSERT INTO alert_notifications (alert_id, doctor_id, channel, status, error)
     VALUES ($1, $2, 'email', $3, $4)
     ON CONFLICT (alert_id, doctor_id, channel) DO UPDATE SET status = EXCLUDED.status, error = EXCLUDED.error`,
    [alertId, doctorId, status, error]
  );
  if (status === 'failed') throw new Error(`Email to doctor ${doctorId} failed: ${error}`); // lets BullMQ retry
  return { status };
}

// Queue (or send) emails for new alerts to every doctor assigned to the patient.
async function notifyDoctors(alerts, doctorIds) {
  for (const alert of alerts) {
    for (const doctorId of doctorIds) {
      const data = { alertId: alert.id, doctorId };
      if (queue) {
        await queue.add('alert-email', data, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: 100,
          removeOnFail: 200,
        });
      } else {
        // No Redis: send in the background of this process
        setImmediate(() =>
          sendAlertEmail(data).catch((err) => {
            if (process.env.NODE_ENV !== 'test') console.error(`[email] ${err.message}`);
          })
        );
      }
    }
  }
}

module.exports = { notifyDoctors, sendAlertEmail, buildEmail, setNotificationQueue };
