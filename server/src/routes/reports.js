const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const reportService = require('../services/reportService');
const parseReportDate = require('../utils/reportDate');

const router = express.Router();
router.use(requireAuth, requireRole('patient'));

// GET /api/reports/daily | month-to-date | monthly | trend ?date=YYYY-MM-DD
router.get('/:type', async (req, res) => {
  const date = parseReportDate(req.query.date);
  const { report, cache } = await reportService.getReport(req.params.type, req.userId, date);
  res.set('X-Cache', cache).json(report);
});

module.exports = router;
