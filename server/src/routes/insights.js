const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const HttpError = require('../utils/httpError');
const { getInsights } = require('../services/insightService');
const { coachNote } = require('../ai/coach');

const router = express.Router();
router.use(requireAuth, requireRole('patient'));

function parseDays(raw) {
  if (raw === undefined) return 30;
  const days = Number(raw);
  if (!Number.isInteger(days) || days < 7 || days > 90) throw new HttpError(400, 'days must be between 7 and 90.');
  return days;
}

// GET /api/insights?days=30 - findings and lifestyle suggestions from my recent readings
router.get('/', async (req, res) => {
  res.json(await getInsights(req.userId, { days: parseDays(req.query.days) }));
});

// GET /api/insights/coach - a short friendly note about the findings (AI-written when available)
router.get(
  '/coach',
  rateLimit({ max: 10, windowMs: 60_000, message: 'Please wait a minute before asking again.' }),
  async (req, res) => {
    res.json(await coachNote(await getInsights(req.userId, { days: parseDays(req.query.days) })));
  }
);

module.exports = router;
