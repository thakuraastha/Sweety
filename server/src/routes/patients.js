// Doctor routes: view the patients assigned to me and their reports (read only).
const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const doctorService = require('../services/doctorService');
const reportService = require('../services/reportService');
const { getInsights } = require('../services/insightService');
const parseReportDate = require('../utils/reportDate');
const parseId = require('../utils/parseId');

const router = express.Router();
router.use(requireAuth, requireRole('doctor'));

router.get('/', async (req, res) => {
  res.json({ patients: await doctorService.listPatients(req.userId) });
});

router.get('/:patientId', async (req, res) => {
  const patientId = parseId(req.params.patientId, 'Patient not found.');
  res.json({ patient: await doctorService.getAssignedPatient(req.userId, patientId) });
});

// GET /api/patients/:patientId/insights - the same findings the patient sees
router.get('/:patientId/insights', async (req, res) => {
  const patientId = parseId(req.params.patientId, 'Patient not found.');
  await doctorService.getAssignedPatient(req.userId, patientId);
  res.json(await getInsights(patientId));
});

// GET /api/patients/:patientId/reports/daily | month-to-date | monthly | trend ?date=YYYY-MM-DD
router.get('/:patientId/reports/:type', async (req, res) => {
  const patientId = parseId(req.params.patientId, 'Patient not found.');
  await doctorService.getAssignedPatient(req.userId, patientId);
  const date = parseReportDate(req.query.date);
  const { report, cache } = await reportService.getReport(req.params.type, patientId, date);
  res.set('X-Cache', cache).json(report);
});

module.exports = router;
