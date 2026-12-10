// Patient routes for sharing reports with doctors.
const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const doctorService = require('../services/doctorService');
const parseId = require('../utils/parseId');
const HttpError = require('../utils/httpError');

const router = express.Router();
router.use(requireAuth, requireRole('patient'));

router.get('/', async (req, res) => {
  res.json({ doctors: await doctorService.listDoctors(req.userId) });
});

// POST /api/doctors { email } - give a doctor access to my reports
router.post('/', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email) {
    throw new HttpError(400, "Please enter your doctor's email.", { email: "Please enter your doctor's email." });
  }
  const doctor = await doctorService.addDoctor(req.userId, email);
  res.status(201).json({ doctor });
});

// DELETE /api/doctors/:doctorId - stop sharing with this doctor
router.delete('/:doctorId', async (req, res) => {
  await doctorService.removeDoctor(req.userId, parseId(req.params.doctorId, 'Doctor not found.'));
  res.status(204).end();
});

module.exports = router;
