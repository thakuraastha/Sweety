import SlotIcon from './SlotIcon';
import { SLOTS } from '../utils/slots';

// Four selectable cards (one per time slot). Shows which slots already have a reading that day.
export default function SlotPicker({ value, onChange, taken = [], editingId, error }) {
  const takenBySlot = Object.fromEntries(taken.map((reading) => [reading.slot, reading]));

  return (
    <fieldset
      className={`slot-picker ${error ? 'has-error' : ''}`}
      role="radiogroup"
      aria-labelledby="slot-legend"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? 'slot-error' : undefined}
    >
      <legend id="slot-legend" className="field-legend">
        Time slot
      </legend>
      <div className="slot-options">
        {SLOTS.map((slot) => {
          const existing = takenBySlot[slot.value];
          const isEditingThis = existing && existing.id === editingId;
          const isTaken = existing && !isEditingThis;
          const selected = value === slot.value;
          let status = 'Open';
          if (isEditingThis) status = 'Editing';
          else if (isTaken) status = `Logged · ${existing.value}`;

          return (
            <label
              key={slot.value}
              className={`slot-option ${selected ? 'is-selected' : ''} ${isTaken ? 'is-taken' : ''}`}
            >
              <input
                type="radio"
                name="slot"
                value={slot.value}
                checked={selected}
                onChange={() => onChange(slot.value)}
              />
              <SlotIcon slot={slot.value} size={18} />
              <span className="slot-option-label">{slot.label}</span>
              <span className="slot-option-status">{status}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="field-error" id="slot-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
