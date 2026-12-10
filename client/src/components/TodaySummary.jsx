import { SLOTS } from '../utils/slots';
import { formatDate } from '../utils/dates';
import { valueLevel } from './ValueBadge';

// Shows today's 4 slots and which ones are still missing.
export default function TodaySummary({ date, readings }) {
  const bySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));
  const done = readings.length;

  return (
    <section className="card" aria-label="Today">
      <header className="card-header">
        <div>
          <span className="eyebrow">Today · {formatDate(date)}</span>
          <h2>Today's readings</h2>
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
          {done} of {SLOTS.length} recorded
        </div>
      </header>

      <div className="today-slots">
        {SLOTS.map((slot) => {
          const reading = bySlot[slot.value];
          return (
            <div key={slot.value} className={`today-slot ${reading ? '' : 'is-empty'}`}>
              <span className="today-slot-label">{slot.label}</span>
              {reading ? (
                <span className="today-slot-value" style={{ color: `var(--${valueLevel(reading.value)})` }}>
                  {reading.value}
                  <small>mg/dl</small>
                </span>
              ) : (
                <span className="today-slot-empty">Not recorded yet</span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
