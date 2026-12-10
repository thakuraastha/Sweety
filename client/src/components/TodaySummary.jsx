import SlotIcon from './SlotIcon';
import { BellIcon, PlusIcon } from './Icons';
import { SLOTS, slotLabel } from '../utils/slots';
import { formatDate } from '../utils/dates';
import { valueLevel } from './ValueBadge';

// Today's 4 slots. Empty slots are buttons that start a reading for that slot.
// `reminder` is the latest entry from the daily reminder job, if any.
export default function TodaySummary({ date, readings, onAddSlot, reminder }) {
  const bySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));
  const done = readings.length;

  return (
    <section className="card today-card" aria-label="Today">
      <header className="card-header">
        <div>
          <span className="eyebrow">{formatDate(date)}</span>
          <h2>Today</h2>
        </div>
        <div className="progress">
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={SLOTS.length}
            aria-valuenow={done}
            aria-label="Readings recorded today"
          >
            <div className="progress-fill" style={{ width: `${(done / SLOTS.length) * 100}%` }} />
          </div>
          {done}/{SLOTS.length}
        </div>
      </header>

      <div className="today-slots">
        {SLOTS.map((slot) => {
          const reading = bySlot[slot.value];
          const top = (
            <span className="today-slot-top">
              <SlotIcon slot={slot.value} /> {slot.label}
            </span>
          );

          if (reading) {
            return (
              <div key={slot.value} className="today-slot">
                {top}
                <span className="today-slot-value" style={{ color: `var(--${valueLevel(reading.value)})` }}>
                  {reading.value}
                  <small>mg/dl</small>
                </span>
              </div>
            );
          }

          return (
            <button
              key={slot.value}
              type="button"
              className="today-slot"
              onClick={() => onAddSlot(slot.value)}
              aria-label={`Add ${slot.label} reading for today`}
            >
              {top}
              <span className="today-slot-add">
                <PlusIcon /> Add
              </span>
            </button>
          );
        })}
      </div>

      {reminder && (
        <p className="reminder-note">
          <BellIcon width={16} height={16} />
          <span>
            <strong>Reminder · {formatDate(reminder.date)}</strong> – {reminder.readings_count} of {SLOTS.length}{' '}
            logged. Missing: {reminder.missing_slots.map(slotLabel).join(', ')}.
          </span>
        </p>
      )}
    </section>
  );
}
