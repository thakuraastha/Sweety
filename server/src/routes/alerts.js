const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const alertService = require('../services/alertService');
const parseId = require('../utils/parseId');

const router = express.Router();
router.use(requireAuth);

// Patient: my own recent alerts
router.get('/mine', requireRole('patient'), async (req, res) => {
  res.json({ alerts: await alertService.listForPatient(req.userId) });
});

// Doctor: alerts for my patients (?unread=true for unread only)
router.get('/', requireRole('doctor'), async (req, res) => {
  const alerts = await alertService.listForDoctor(req.userId, { unreadOnly: req.query.unread === 'true' });
  res.json({ alerts, unread: await alertService.unreadCount(req.userId) });
});

router.get('/unread-count', requireRole('doctor'), async (req, res) => {
  res.json({ unread: await alertService.unreadCount(req.userId) });
});

router.post('/read-all', requireRole('doctor'), async (req, res) => {
  await alertService.markAllRead(req.userId);
  res.status(204).end();
});

router.post('/:id/read', requireRole('doctor'), async (req, res) => {
  await alertService.markRead(req.userId, parseId(req.params.id, 'Alert not found.'));
  res.status(204).end();
});

module.exports = router;
