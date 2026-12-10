const { isValidDateString, todayInTimeZone } = require('./dates');
const HttpError = require('./httpError');
const config = require('../config');

// The ?date= query parameter for reports. Defaults to today.
function parseReportDate(raw) {
  if (raw === undefined || raw === '') return todayInTimeZone(config.timeZone);
  if (!isValidDateString(raw)) throw new HttpError(400, 'date must be a valid date (YYYY-MM-DD).');
  return raw;
}

module.exports = parseReportDate;
