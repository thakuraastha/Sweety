const express = require('express');
const requireAuth = require('../middleware/auth');
const readingService = require('../services/readingService');
const { validateReading } = require('../utils/readingValidation');
const { isValidDateString, todayInTimeZone } = require('../utils/dates');
const assertValid = require('../utils/validate');
const HttpError = require('../utils/httpError');
const config = require('../config');

const router = express.Router();
router.use(requireAuth);

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function parsePositiveInt(raw, fallback, name) {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${name} must be a positive whole number.`);
  return n;
}

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Reading not found.');
  return id;
}

function parseOptionalDate(raw, name) {
  if (raw === undefined || raw === '') return undefined;
  if (!isValidDateString(raw)) throw new HttpError(400, `${name} must be a valid date (YYYY-MM-DD).`);
  return raw;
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

router.get('/:id', async (req, res) => {
  const reading = await readingService.getReading(req.userId, parseId(req.params.id));
  res.json({ reading });
});

router.post('/', async (req, res) => {
  const { errors, data } = validateReading(req.body, todayInTimeZone(config.timeZone));
  assertValid(errors);
  const reading = await readingService.createReading(req.userId, data);
  res.status(201).json({ reading });
});

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { errors, data } = validateReading(req.body, todayInTimeZone(config.timeZone));
  assertValid(errors);
  const reading = await readingService.updateReading(req.userId, id, data);
  res.json({ reading });
});

router.delete('/:id', async (req, res) => {
  await readingService.deleteReading(req.userId, parseId(req.params.id));
  res.status(204).end();
});

module.exports = router;
