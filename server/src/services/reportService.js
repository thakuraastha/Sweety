const pool = require('../db/pool');
const HttpError = require('../utils/httpError');
const reportCache = require('../cache/reportCache');
const { getReportRanges } = require('../utils/dates');
const { LOW_BELOW, HIGH_ABOVE } = require('../utils/ranges');
const { SLOT_ORDER_SQL, COLUMNS } = require('./readingService');

// Highest, lowest, average (1 decimal), count, and how many readings were low / in range / high.
async function getStats(userId, { from, to }) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int            AS count,
            MAX(value)               AS highest,
            MIN(value)               AS lowest,
            ROUND(AVG(value), 1)     AS average,
            COUNT(*) FILTER (WHERE value < $4)::int             AS low,
            COUNT(*) FILTER (WHERE value BETWEEN $4 AND $5)::int AS in_range,
            COUNT(*) FILTER (WHERE value > $5)::int             AS high
       FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to, LOW_BELOW, HIGH_ABOVE]
  );
  const row = rows[0];
  return {
    count: row.count,
    highest: row.highest,
    lowest: row.lowest,
    // ROUND returns NUMERIC, which pg gives back as a string
    average: row.average === null ? null : Number(row.average),
    ranges: { low: row.low, inRange: row.in_range, high: row.high },
  };
}

async function getReadingsInRange(userId, { from, to }) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
      ORDER BY reading_date ASC, ${SLOT_ORDER_SQL} ASC`,
    [userId, from, to]
  );
  return rows;
}

async function getDailyReport(userId, date) {
  const range = getReportRanges(date).daily;
  const [stats, readings] = await Promise.all([
    getStats(userId, range),
    getReadingsInRange(userId, range),
  ]);
  return { type: 'daily', range, stats, readings };
}

async function getMonthToDateReport(userId, date) {
  const range = getReportRanges(date).monthToDate;
  return { type: 'month-to-date', range, stats: await getStats(userId, range) };
}

async function getMonthlyReport(userId, date) {
  const range = getReportRanges(date).monthly;
  return { type: 'monthly', range, stats: await getStats(userId, range) };
}

// Readings from the 1st of the month to the selected date, used for the chart.
async function getTrend(userId, date) {
  const range = getReportRanges(date).monthToDate;
  return { range, readings: await getReadingsInRange(userId, range) };
}

const REPORTS = {
  daily: getDailyReport,
  'month-to-date': getMonthToDateReport,
  monthly: getMonthlyReport,
  trend: getTrend,
};

// Used by both the patient's own report routes and the doctor's patient report routes.
// Results are cached (see cache/reportCache.js); returns { report, cache: 'HIT' | 'MISS' | 'OFF' }.
async function getReport(type, userId, date) {
  const build = REPORTS[type];
  if (!build) throw new HttpError(404, 'Report not found.');
  const { value, cache } = await reportCache.getOrCompute({ userId, type, date }, () => build(userId, date));
  return { report: value, cache };
}

module.exports = { getReport, getDailyReport, getMonthToDateReport, getMonthlyReport, getTrend };
