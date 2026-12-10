import ValueBadge from './ValueBadge';
import { formatDate } from '../utils/dates';
import { slotLabel } from '../utils/slots';

export default function ReadingsTable({ readings, onEdit, onDelete, editingId }) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Value</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id} className={reading.id === editingId ? 'row-editing' : undefined}>
              <td>{formatDate(reading.date)}</td>
              <td>{slotLabel(reading.slot)}</td>
              <td>
                <ValueBadge value={reading.value} />
              </td>
              <td className="row-actions">
                <button type="button" className="btn btn-small btn-secondary" onClick={() => onEdit(reading)}>
                  Edit
                </button>
                <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(reading)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
