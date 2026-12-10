const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');

// Checks the "Authorization: Bearer <token>" header and puts the user's id and role on req.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Please log in to continue.'));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = payload.sub;
    req.userRole = payload.role || 'patient';
    return next();
  } catch {
    return next(new HttpError(401, 'Your session has expired. Please log in again.'));
  }
}

// Use after requireAuth: only lets users with the given role through.
function requireRole(role) {
  return (req, res, next) => {
    if (req.userRole !== role) {
      return next(new HttpError(403, `Only ${role}s can do this.`));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
