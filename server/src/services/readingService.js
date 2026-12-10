const pool = require('../db/pool');
const HttpError = require('../utils/httpError');
const reportCache = require('../cache/reportCache');
const { SLOTS, SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../utils/slots');

// Sort readings by date (newest first), then by slot in the order of the day.
const SLOT_ORDER_SQL = `array_position(ARRAY['${SLOTS.join("','")}']::varchar[], slot)`;

const COLUMNS = 'id, reading_date AS date, slot, value, created_at, updated_at';

// "an After lunch" reads fine for every slot except "Morning", which starts with a consonant.
function duplicateMessage(slot) {
  const label = SLOT_LABELS[slot];
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

function conflict(slot) {
  const message = duplicateMessage(slot);
  return new HttpError(409, message, { slot: message });
}

// Checks the "one reading per slot" and "max 4 per day" rules.
// excludeId is the reading being edited, so it doesn't clash with itself.
async function checkDayRules(client, userId, { date, slot }, excludeId = null) {
  const { rows } = await client.query(
    `SELECT id, slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );

  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw new HttpError(409, `You can add only ${MAX_READINGS_PER_DAY} readings per day.`);
  }
  if (rows.some((row) => row.slot === slot)) {
    throw conflict(slot);
  }
}

// The unique constraint is the final guard if two requests race each other.
function mapDbError(err, slot) {
  if (err.code === '23505') throw conflict(slot);
  throw err;
}

async function listReadings(userId, { page, limit, from, to }) {
  const params = [userId];
  let where = 'user_id = $1';
  if (from) {
    params.push(from);
    where += ` AND reading_date >= $${params.length}`;
  }
  if (to) {
    params.push(to);
    where += ` AND reading_date <= $${params.length}`;
  }

  const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM readings WHERE ${where}`, params);
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings WHERE ${where}
      ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return {
    data: rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

// Readings grouped by day for the logbook view, paginated by day (newest first),
// so a day is never split across two pages.
async function listDays(userId, { page, limit }) {
  const countResult = await pool.query(
    'SELECT COUNT(DISTINCT reading_date)::int AS total FROM readings WHERE user_id = $1',
    [userId]
  );
  const total = countResult.rows[0].total;

  const daysResult = await pool.query(
    `SELECT reading_date AS date FROM readings WHERE user_id = $1
      GROUP BY reading_date ORDER BY reading_date DESC LIMIT $2 OFFSET $3`,
    [userId, limit, (page - 1) * limit]
  );
  const dates = daysResult.rows.map((row) => row.date);

  let readings = [];
  if (dates.length > 0) {
    const result = await pool.query(
      `SELECT ${COLUMNS} FROM readings
        WHERE user_id = $1 AND reading_date = ANY($2::date[])
        ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC`,
      [userId, dates]
    );
    readings = result.rows;
  }

  const data = dates.map((date) => {
    const dayReadings = readings.filter((r) => r.date === date);
    const sum = dayReadings.reduce((acc, r) => acc + r.value, 0);
    return { date, readings: dayReadings, average: Math.round((sum / dayReadings.length) * 10) / 10 };
  });

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function getReading(userId, id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  if (!rows[0]) throw new HttpError(404, 'Reading not found.');
  return rows[0];
}

async function createReading(userId, data) {
  await checkDayRules(pool, userId, data);
  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [userId, data.date, data.slot, data.value]
    );
    await reportCache.invalidateUser(userId);
    return rows[0];
  } catch (err) {
    return mapDbError(err, data.slot);
  }
}

async function updateReading(userId, id, data) {
  await getReading(userId, id); // 404 if it isn't this user's reading
  await checkDayRules(pool, userId, data, id);
  try {
    const { rows } = await pool.query(
      `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
        WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
      [data.date, data.slot, data.value, id, userId]
    );
    await reportCache.invalidateUser(userId);
    return rows[0];
  } catch (err) {
    return mapDbError(err, data.slot);
  }
}

async function deleteReading(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, userId]);
  if (rowCount === 0) throw new HttpError(404, 'Reading not found.');
  await reportCache.invalidateUser(userId);
}

module.exports = {
  listReadings,
  listDays,
  getReading,
  createReading,
  updateReading,
  deleteReading,
  duplicateMessage,
  SLOT_ORDER_SQL,
  COLUMNS,
};
