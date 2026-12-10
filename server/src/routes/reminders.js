// Patient: the reminder log entries written by the daily reminder job.
const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const reminderService = require('../services/reminderService');

const router = express.Router();
router.use(requireAuth, requireRole('patient'));

router.get('/', async (req, res) => {
  res.json({ reminders: await reminderService.listReminders(req.userId) });
});

module.exports = router;
