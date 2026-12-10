import { useEffect, useRef, useState } from 'react';
import FormField from './FormField';
import SlotPicker from './SlotPicker';
import { valueLevel } from './ValueBadge';
import { todayString } from '../utils/dates';
import { checkDayRules, validateReading, MIN_VALUE, MAX_VALUE } from '../utils/readingValidation';

const emptyForm = (today) => ({ date: today, slot: '', value: '' });
const LEVEL_LABELS = { low: 'Low', normal: 'In range', high: 'High' };

function initialForm(reading, today) {
  return reading ? { date: reading.date, slot: reading.slot, value: String(reading.value) } : emptyForm(today);
}

// Shows "In range" / "High" / "Low" while the user types a valid value.
function ValueHint({ value }) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  if (number < MIN_VALUE || number > MAX_VALUE) return null;
  const level = valueLevel(number);
  return <span className={`badge badge-${level} input-hint`}>{LEVEL_LABELS[level]}</span>;
}

/**
 * Add a reading, or edit one when `reading` is passed.
 * - `taken`: readings already saved for the selected date (to show used slots and catch duplicates early)
 * - `onDateChange(date)`: called when the date changes, so the parent can load that day's readings
 * - `prefill`: { date, slot } to start a new reading for a specific slot (e.g. from the logbook)
 */
export default function ReadingForm({
  reading = null,
  prefill = null,
  taken = [],
  onDateChange,
  onSubmit,
  onCancel,
  onDelete,
  today = todayString(),
}) {
  const isEditing = Boolean(reading);
  const valueRef = useRef(null);
  const [form, setForm] = useState(() => initialForm(reading, today));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Switching between "add" and "edit <reading>" resets the form.
  useEffect(() => {
    setForm(initialForm(reading, today));
    setErrors({});
    setFormError('');
  }, [reading, today]);

  // Start a new reading for a chosen date and slot, and put the cursor in the value field.
  useEffect(() => {
    if (!prefill) return;
    setForm({ date: prefill.date, slot: prefill.slot, value: '' });
    setErrors({});
    setFormError('');
    valueRef.current?.focus();
  }, [prefill]);

  useEffect(() => {
    onDateChange?.(form.date);
  }, [form.date, onDateChange]);

  function update(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateReading(form, today);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const others = taken.filter((r) => r.id !== reading?.id);
    const dayCheck = checkDayRules(form.slot, others);
    if (dayCheck.formError) {
      setFormError(dayCheck.formError);
      return;
    }
    if (dayCheck.slotError) {
      setErrors({ slot: dayCheck.slotError });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ date: form.date, slot: form.slot, value: Number(form.value) });
      if (!isEditing) setForm((prev) => ({ ...emptyForm(today), date: prev.date }));
    } catch (err) {
      // Field errors (e.g. duplicate slot) go under the field; the rest at the top.
      setErrors(err.fieldErrors || {});
      if (!err.fieldErrors || Object.keys(err.fieldErrors).length === 0) setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="card reading-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label={isEditing ? 'Edit reading' : 'Add reading'}
    >
      <header className="card-header">
        <div>
          <span className="eyebrow">{isEditing ? 'Editing' : 'New entry'}</span>
          <h2>{isEditing ? 'Edit reading' : 'Add a reading'}</h2>
        </div>
      </header>

      {formError && (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      )}

      <div className="form-row">
        <FormField id="date" label="Date" error={errors.date}>
          <input
            id="date"
            name="date"
            type="date"
            max={today}
            value={form.date}
            onChange={(e) => update('date', e.target.value)}
            aria-invalid={Boolean(errors.date)}
          />
        </FormField>

        <FormField id="value" label="Value (mg/dl)" error={errors.value}>
          <div className="input-with-hint">
            <input
              ref={valueRef}
              id="value"
              name="value"
              type="number"
              inputMode="numeric"
              min={MIN_VALUE}
              max={MAX_VALUE}
              step="1"
              placeholder="e.g. 110"
              value={form.value}
              onChange={(e) => update('value', e.target.value)}
              aria-invalid={Boolean(errors.value)}
            />
            <ValueHint value={form.value} />
          </div>
        </FormField>
      </div>

      <SlotPicker
        value={form.slot}
        onChange={(slot) => update('slot', slot)}
        taken={taken}
        editingId={reading?.id}
        error={errors.slot}
      />

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add reading'}
        </button>
        {isEditing && (
          <>
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <span className="spacer" />
            <button type="button" className="btn btn-danger" onClick={() => onDelete(reading)}>
              Delete
            </button>
          </>
        )}
      </div>
    </form>
  );
}
