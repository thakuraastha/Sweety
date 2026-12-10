const { SLOTS } = require('./slots');
const { isValidDateString } = require('./dates');

const MIN_VALUE = 40;
const MAX_VALUE = 600;

const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueWholeNumber: 'Value must be a whole number.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  dateRequired: 'Please select a date.',
  dateInvalid: 'Please enter a valid date (YYYY-MM-DD).',
  dateFuture: 'Date cannot be in the future.',
  slotInvalid: 'Please select a time slot.',
};

function validateValue(raw) {
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { error: MESSAGES.valueRequired };
  }

  // Accept numbers and numeric strings like "120", but not "12abc" or true.
  if (typeof raw !== 'number' && typeof raw !== 'string') return { error: MESSAGES.valueWholeNumber };
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return { error: MESSAGES.valueWholeNumber };
  }
  if (value < MIN_VALUE || value > MAX_VALUE) return { error: MESSAGES.valueRange };

  return { value };
}

function validateDate(raw, today) {
  if (raw === undefined || raw === null || raw === '') return { error: MESSAGES.dateRequired };
  if (!isValidDateString(raw)) return { error: MESSAGES.dateInvalid };
  // 'YYYY-MM-DD' strings compare correctly as plain strings.
  if (raw > today) return { error: MESSAGES.dateFuture };
  return { value: raw };
}

// Validates the shape of a reading. Rules that need the database
// (duplicate slot, 4 per day) are checked in the reading service.
function validateReading(body = {}, today) {
  const errors = {};

  const date = validateDate(body.date, today);
  if (date.error) errors.date = date.error;

  if (!SLOTS.includes(body.slot)) errors.slot = MESSAGES.slotInvalid;

  const value = validateValue(body.value);
  if (value.error) errors.value = value.error;

  return { errors, data: { date: date.value, slot: body.slot, value: value.value } };
}

module.exports = { validateReading, MESSAGES, MIN_VALUE, MAX_VALUE };
