import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from './EmptyState';
import { formatRange, formatShortDate } from '../utils/dates';
import { SLOTS } from '../utils/slots';

const SLOT_ORDER = SLOTS.map((slot) => slot.value);

const COLORS = {
  morning_fasting: '#2563eb',
  after_breakfast: '#d97706',
  after_lunch: '#16a34a',
  after_dinner: '#db2777',
};

// Turns a flat list of readings into one row per day: { date, morning_fasting: 95, after_lunch: 140, ... }
export function toChartRows(readings) {
  const byDate = new Map();
  for (const reading of readings) {
    if (!byDate.has(reading.date)) byDate.set(reading.date, { date: reading.date, label: formatShortDate(reading.date) });
    byDate.get(reading.date)[reading.slot] = reading.value;
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export default function MonthChart({ trend }) {
  const rows = toChartRows(trend.readings);

  // Y axis from 40 up to the next multiple of 50 above the highest value, with a tick every 50.
  const highest = Math.max(0, ...trend.readings.map((r) => r.value));
  const top = Math.max(250, Math.ceil((highest + 10) / 50) * 50);
  const ticks = [];
  for (let tick = 50; tick <= top; tick += 50) ticks.push(tick);

  return (
    <section className="card" aria-label="Readings this month">
      <header className="report-header">
        <h2>Readings this month</h2>
        <span className="report-range">{formatRange(trend.range.from, trend.range.to)}</span>
      </header>

      {rows.length === 0 ? (
        <EmptyState title="Nothing to chart yet." />
      ) : (
        <>
          <div className="chart">
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={rows} margin={{ top: 10, right: 20, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis domain={[40, top]} ticks={ticks} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `${value} mg/dl`} />
                <Legend itemSorter={(item) => SLOT_ORDER.indexOf(item.dataKey)} />
                <ReferenceLine y={70} stroke="#9ca3af" strokeDasharray="4 4" />
                <ReferenceLine y={180} stroke="#9ca3af" strokeDasharray="4 4" />
                {SLOTS.map((slot) => (
                  <Line
                    key={slot.value}
                    type="linear"
                    dataKey={slot.value}
                    name={slot.label}
                    stroke={COLORS[slot.value]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="muted small">Dashed lines mark 70 and 180 mg/dl for reference.</p>
        </>
      )}
    </section>
  );
}
