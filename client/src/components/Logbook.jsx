import SlotIcon from './SlotIcon';
import { PlusIcon } from './Icons';
import { valueLevel } from './ValueBadge';
import { SLOTS } from '../utils/slots';
import { formatDate, weekday } from '../utils/dates';

// One row per day with a column per slot, like a paper glucose diary.
// Click a value to edit it, or an empty cell to add that reading.
export default function Logbook({ days, onEdit, onAdd, selectedId }) {
  return (
    <div className="logbook" role="table" aria-label="Readings by day">
      <div className="logbook-row logbook-head" role="row">
        <span role="columnheader">Date</span>
        {SLOTS.map((slot) => (
          <span key={slot.value} role="columnheader">
            <SlotIcon slot={slot.value} size={14} /> {slot.label}
          </span>
        ))}
        <span role="columnheader">Day avg</span>
      </div>

      {days.map((day) => {
        const bySlot = Object.fromEntries(day.readings.map((r) => [r.slot, r]));
        return (
          <div key={day.date} className="logbook-row" role="row">
            <div className="logbook-date" role="rowheader">
              <strong>{formatDate(day.date)}</strong>
              <span>{weekday(day.date)}</span>
            </div>

            {SLOTS.map((slot) => {
              const reading = bySlot[slot.value];
              if (!reading) {
                return (
                  <button
                    key={slot.value}
                    type="button"
                    role="cell"
                    className="logbook-cell is-empty"
                    onClick={() => onAdd(day.date, slot.value)}
                    aria-label={`Add ${slot.label} reading for ${formatDate(day.date)}`}
                  >
                    <span className="cell-label">{slot.label}</span>
                    <span className="empty-plus">
                      <PlusIcon width={14} height={14} />
                    </span>
                  </button>
                );
              }
              const level = valueLevel(reading.value);
              return (
                <button
                  key={slot.value}
                  type="button"
                  role="cell"
                  className={`logbook-cell level-${level} ${reading.id === selectedId ? 'is-selected' : ''}`}
                  onClick={() => onEdit(reading)}
                  aria-label={`Edit ${slot.label} reading of ${reading.value} mg/dl on ${formatDate(day.date)}`}
                >
                  <span className="cell-label">{slot.label}</span>
                  <span className="cell-value">
                    {reading.value}
                    <small>mg/dl</small>
                  </span>
                  <span className={`cell-dot cell-dot-${level}`} aria-hidden="true" />
                </button>
              );
            })}

            <div className="logbook-avg" role="cell">
              {day.average.toFixed(1)}
              <small>avg</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}
