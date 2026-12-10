const express = require('express');
const authService = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../utils/authValidation');
const assertValid = require('../utils/validate');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { errors, data } = validateRegister(req.body);
  assertValid(errors);
  const result = await authService.register(data);
  res.status(201).json(result);
});

router.post('/login', async (req, res) => {
  const { errors, data } = validateLogin(req.body);
  assertValid(errors);
  const result = await authService.login(data);
  res.json(result);
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await authService.getUserById(req.userId);
  res.json({ user });
});

module.exports = router;
