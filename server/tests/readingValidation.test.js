const { validateReading } = require('../src/utils/readingValidation');

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'after_lunch', value: 120 };

function errorsFor(overrides) {
  return validateReading({ ...valid, ...overrides }, TODAY).errors;
}

describe('validateReading', () => {
  test('accepts a valid reading and converts numeric strings', () => {
    const { errors, data } = validateReading({ ...valid, value: '120' }, TODAY);
    expect(errors).toEqual({});
    expect(data).toEqual({ date: '2026-10-15', slot: 'after_lunch', value: 120 });
  });

  test.each([undefined, null, '', '   '])('value %p is required', (value) => {
    expect(errorsFor({ value }).value).toBe('Please enter a glucose value.');
  });

  test.each([39, 601, -5, 0])('value %p is out of range', (value) => {
    expect(errorsFor({ value }).value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test.each([40, 600])('boundary value %p is allowed', (value) => {
    expect(errorsFor({ value }).value).toBeUndefined();
  });

  test.each([120.5, '99.9', 'abc', true])('value %p must be a whole number', (value) => {
    expect(errorsFor({ value }).value).toBe('Value must be a whole number.');
  });

  test('date cannot be in the future', () => {
    expect(errorsFor({ date: '2026-10-16' }).date).toBe('Date cannot be in the future.');
  });

  test('date is required and must be a real date', () => {
    expect(errorsFor({ date: '' }).date).toBe('Please select a date.');
    expect(errorsFor({ date: '2026-02-30' }).date).toBe('Please enter a valid date (YYYY-MM-DD).');
  });

  test('slot must be one of the 4 slots', () => {
    expect(errorsFor({ slot: 'midnight' }).slot).toBe('Please select a time slot.');
    expect(errorsFor({ slot: undefined }).slot).toBe('Please select a time slot.');
  });
});
