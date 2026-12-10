// The 4 time slots, in the order they happen during the day.
const SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

const SLOT_LABELS = {
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const MAX_READINGS_PER_DAY = SLOTS.length;

module.exports = { SLOTS, SLOT_LABELS, MAX_READINGS_PER_DAY };
