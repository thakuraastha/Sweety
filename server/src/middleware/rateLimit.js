const HttpError = require('../utils/httpError');

// Simple in-memory limit per user (good enough for one server; use Redis for several).
function rateLimit({ max, windowMs, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.userId ?? req.ip;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return next(new HttpError(429, message));
    recent.push(now);
    hits.set(key, recent);
    return next();
  };
}

module.exports = rateLimit;
