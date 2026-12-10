import { useEffect, useState } from 'react';
import FormField from './FormField';
import { SLOTS } from '../utils/slots';
import { todayString } from '../utils/dates';
import { validateReading, MIN_VALUE, MAX_VALUE } from '../utils/readingValidation';

const emptyForm = (today) => ({ date: today, slot: '', value: '' });

function initialForm(reading, today) {
  return reading ? { date: reading.date, slot: reading.slot, value: String(reading.value) } : emptyForm(today);
}

// Used both to add a new reading and to edit an existing one (when `reading` is passed).
export default function ReadingForm({ reading = null, onSubmit, onCancel, today = todayString() }) {
  const isEditing = Boolean(reading);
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

  function handleChange(event) {
    const { name, value } = event.target;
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
    <form className="card reading-form" onSubmit={handleSubmit} noValidate aria-label={isEditing ? 'Edit reading' : 'Add reading'}>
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
            onChange={handleChange}
            aria-invalid={Boolean(errors.date)}
          />
        </FormField>

        <FormField id="slot" label="Time slot" error={errors.slot}>
          <select id="slot" name="slot" value={form.slot} onChange={handleChange} aria-invalid={Boolean(errors.slot)}>
            <option value="">Select a time slot</option>
            {SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="value"
          label={
            <>
              Value <span className="unit">(mg/dl)</span>
            </>
          }
          error={errors.value}
        >
          <input
            id="value"
            name="value"
            type="number"
            inputMode="numeric"
            min={MIN_VALUE}
            max={MAX_VALUE}
            step="1"
            placeholder="e.g. 110"
            value={form.value}
            onChange={handleChange}
            aria-invalid={Boolean(errors.value)}
          />
        </FormField>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add reading'}
        </button>
        {isEditing && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
