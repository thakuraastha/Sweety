import EmptyState from './EmptyState';
import ValueBadge from './ValueBadge';
import { formatRange } from '../utils/dates';
import { slotLabel } from '../utils/slots';

function Stat({ label, value, unit }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {value}
        {unit && <small>{unit}</small>}
      </span>
    </div>
  );
}

export default function ReportCard({ title, report, showReadings = false }) {
  const { stats, range, readings = [] } = report;

  return (
    <section className="card report-card" aria-label={title}>
      <header className="card-header">
        <h2 className="report-title">
          <span className="dot" aria-hidden="true" />
          {title}
        </h2>
        <span className="report-range">{formatRange(range.from, range.to)}</span>
      </header>

      {stats.count === 0 ? (
        <EmptyState title="No readings for this period yet.">Add a reading and it will show up here.</EmptyState>
      ) : (
        <>
          <div className="hero-stat">
            <span className="hero-stat-value">
              {stats.average.toFixed(1)}
              <small>mg/dl</small>
            </span>
            <span className="hero-stat-label">Average</span>
          </div>
          <div className="stats-row">
            <Stat label="Highest" value={stats.highest} unit="mg/dl" />
            <Stat label="Lowest" value={stats.lowest} unit="mg/dl" />
            <Stat label="Readings" value={stats.count} />
          </div>

          {showReadings && (
            <ul className="report-readings">
              {readings.map((reading) => (
                <li key={reading.id}>
                  <span>{slotLabel(reading.slot)}</span>
                  <ValueBadge value={reading.value} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
