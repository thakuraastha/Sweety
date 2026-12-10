const HttpError = require('./httpError');

// Throws a 400 with the first message as the main error and all field errors attached.
function assertValid(errors) {
  const messages = Object.values(errors);
  if (messages.length > 0) {
    throw new HttpError(400, messages[0], errors);
  }
}

module.exports = assertValid;
