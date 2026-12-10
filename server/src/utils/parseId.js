const HttpError = require('./httpError');

// Turns a route parameter into a positive integer id, or responds with 404.
function parseId(raw, notFoundMessage) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, notFoundMessage);
  return id;
}

module.exports = parseId;
