const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const readingService = require('../services/readingService');
const alertService = require('../services/alertService');
const { helpFor } = require('../ai/suggestions');
const { validateReading } = require('../utils/readingValidation');
const { isValidDateString, todayInTimeZone } = require('../utils/dates');
const assertValid = require('../utils/validate');
const parseId = require('../utils/parseId');
const HttpError = require('../utils/httpError');
const config = require('../config');

const router = express.Router();
// Only patients record readings
router.use(requireAuth, requireRole('patient'));

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function parsePositiveInt(raw, fallback, name) {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${name} must be a positive whole number.`);
  return n;
}

function parseReadingId(raw) {
  return parseId(raw, 'Reading not found.');
}

function parseOptionalDate(raw, name) {
  if (raw === undefined || raw === '') return undefined;
  if (!isValidDateString(raw)) throw new HttpError(400, `${name} must be a valid date (YYYY-MM-DD).`);
  return raw;
}

// Raises alerts (and notifies doctors) for a risky reading. A problem here must never
// stop the reading from being saved, so errors are logged and an empty result is returned.
async function checkForAlerts(userId, reading) {
  try {
    const result = await alertService.evaluateReading(userId, reading);
    return { ...result, help: helpFor(result.alerts) };
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') console.error('Alert check failed:', err.message);
    return { alerts: [], doctorsNotified: 0, help: [] };
  }
}

// GET /api/readings?page=1&limit=20&from=2026-10-01&to=2026-10-31
router.get('/', async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 'page');
  const limit = Math.min(parsePositiveInt(req.query.limit, DEFAULT_LIMIT, 'limit'), MAX_LIMIT);
  const from = parseOptionalDate(req.query.from, 'from');
  const to = parseOptionalDate(req.query.to, 'to');

  const result = await readingService.listReadings(req.userId, { page, limit, from, to });
  res.json(result);
});

// GET /api/readings/days?page=1&limit=7 - readings grouped by day (logbook view)
router.get('/days', async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 'page');
  const limit = Math.min(parsePositiveInt(req.query.limit, 7, 'limit'), 31);
  res.json(await readingService.listDays(req.userId, { page, limit }));
});

router.get('/:id', async (req, res) => {
  const reading = await readingService.getReading(req.userId, parseReadingId(req.params.id));
  res.json({ reading });
});

router.post('/', async (req, res) => {
  const { errors, data } = validateReading(req.body, todayInTimeZone(config.timeZone));
  assertValid(errors);
  const reading = await readingService.createReading(req.userId, data);
  res.status(201).json({ reading, ...(await checkForAlerts(req.userId, reading)) });
});

router.put('/:id', async (req, res) => {
  const id = parseReadingId(req.params.id);
  const { errors, data } = validateReading(req.body, todayInTimeZone(config.timeZone));
  assertValid(errors);
  const reading = await readingService.updateReading(req.userId, id, data);
  res.json({ reading, ...(await checkForAlerts(req.userId, reading)) });
});

router.delete('/:id', async (req, res) => {
  await readingService.deleteReading(req.userId, parseReadingId(req.params.id));
  res.status(204).end();
});

module.exports = router;
