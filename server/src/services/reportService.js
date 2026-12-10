const pool = require('../db/pool');
const { getReportRanges } = require('../utils/dates');
const { SLOT_ORDER_SQL, COLUMNS } = require('./readingService');

// Highest, lowest, average (1 decimal) and count for a date range.
async function getStats(userId, { from, to }) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int            AS count,
            MAX(value)               AS highest,
            MIN(value)               AS lowest,
            ROUND(AVG(value), 1)     AS average
       FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  const row = rows[0];
  return {
    count: row.count,
    highest: row.highest,
    lowest: row.lowest,
    // ROUND returns NUMERIC, which pg gives back as a string
    average: row.average === null ? null : Number(row.average),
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

module.exports = { getDailyReport, getMonthToDateReport, getMonthlyReport, getTrend };
