const express = require('express');
const requireAuth = require('../middleware/auth');
const reportService = require('../services/reportService');
const { isValidDateString, todayInTimeZone } = require('../utils/dates');
const HttpError = require('../utils/httpError');
const config = require('../config');

const router = express.Router();
router.use(requireAuth);

// ?date=YYYY-MM-DD, defaults to today
function selectedDate(req) {
  const { date } = req.query;
  if (date === undefined || date === '') return todayInTimeZone(config.timeZone);
  if (!isValidDateString(date)) throw new HttpError(400, 'date must be a valid date (YYYY-MM-DD).');
  return date;
}

router.get('/daily', async (req, res) => {
  res.json(await reportService.getDailyReport(req.userId, selectedDate(req)));
});

router.get('/month-to-date', async (req, res) => {
  res.json(await reportService.getMonthToDateReport(req.userId, selectedDate(req)));
});

router.get('/monthly', async (req, res) => {
  res.json(await reportService.getMonthlyReport(req.userId, selectedDate(req)));
});

router.get('/trend', async (req, res) => {
  res.json(await reportService.getTrend(req.userId, selectedDate(req)));
});

module.exports = router;
