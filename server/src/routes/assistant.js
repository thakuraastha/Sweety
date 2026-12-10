const express = require('express');
const { requireAuth } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const HttpError = require('../utils/httpError');
const assistant = require('../ai/assistant');
const llm = require('../ai/llmClient');
const { entries } = require('../ai/knowledgeBase');
const { getInsights } = require('../services/insightService');
const config = require('../config');

const router = express.Router();
router.use(requireAuth);

const SUGGESTED_QUESTIONS = [
  'What should I do if my sugar is low?',
  'What is a normal reading after meals?',
  'How much exercise is recommended?',
  'What should my plate look like?',
  'Why are my morning readings high?',
  'When should I call my doctor?',
];

router.get('/status', (req, res) => {
  res.json({
    mode: llm.isChatEnabled() ? 'ai' : 'library',
    retrieval: llm.isEmbeddingEnabled() ? 'hybrid' : 'keyword',
    sources: entries.length,
    organisations: [...new Set(entries.map((e) => e.organisation.replace(/ \(Standards of Care.*\)$/, '')))],
    suggestedQuestions: SUGGESTED_QUESTIONS,
    emergencyNumber: config.emergencyNumber,
  });
});

function validHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-8);
}

// POST /api/assistant/chat { message, history: [{ role, content }] }
router.post(
  '/chat',
  rateLimit({ max: 20, windowMs: 60_000, message: 'You are sending messages too quickly. Please wait a minute.' }),
  async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) throw new HttpError(400, 'Please type a question.', { message: 'Please type a question.' });
    if (message.length > 1000) {
      throw new HttpError(400, 'Please keep questions under 1000 characters.', {
        message: 'Please keep questions under 1000 characters.',
      });
    }

    // Patients get answers that can refer to their own recent readings
    const patientSummary = req.userRole === 'patient' ? (await getInsights(req.userId)).summary : null;
    const result = await assistant.answer({ question: message, history: validHistory(req.body.history), patientSummary });
    res.json(result);
  }
);

module.exports = router;
