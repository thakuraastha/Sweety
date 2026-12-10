// Same rules as the server, so the user gets instant feedback.
// The server still checks everything (plus the duplicate slot and 4-per-day rules).
import { SLOTS } from './slots';

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

export function validateReading({ date, slot, value }, today) {
  const errors = {};

  if (!date) errors.date = 'Please select a date.';
  else if (date > today) errors.date = 'Date cannot be in the future.';

  if (!SLOTS.some((s) => s.value === slot)) errors.slot = 'Please select a time slot.';

  const text = String(value ?? '').trim();
  if (text === '') {
    errors.value = 'Please enter a glucose value.';
  } else if (!/^-?\d+$/.test(text)) {
    errors.value = 'Value must be a whole number.';
  } else if (Number(text) < MIN_VALUE || Number(text) > MAX_VALUE) {
    errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }

  return errors;
}
