import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from './EmptyState';
import { useTheme } from '../context/ThemeContext';
import { formatRange, formatShortDate } from '../utils/dates';
import { SLOTS } from '../utils/slots';

const SLOT_ORDER = SLOTS.map((slot) => slot.value);

// Line colours and chart chrome for each theme
const PALETTES = {
  dark: {
    lines: { morning_fasting: '#7dbfe6', after_breakfast: '#f2b46d', after_lunch: '#5fd3b3', after_dinner: '#e889b0' },
    grid: 'rgba(125, 175, 212, 0.12)',
    axis: '#7dafd4',
    reference: 'rgba(125, 175, 212, 0.45)',
    dotFill: '#0b1a2e',
  },
  light: {
    lines: { morning_fasting: '#2a6bb5', after_breakfast: '#d98a1c', after_lunch: '#0f9d84', after_dinner: '#d6457f' },
    grid: 'rgba(42, 107, 181, 0.12)',
    axis: '#3a6a8a',
    reference: 'rgba(42, 107, 181, 0.4)',
    dotFill: '#ffffff',
  },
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

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const items = [...payload].sort((a, b) => SLOT_ORDER.indexOf(a.dataKey) - SLOT_ORDER.indexOf(b.dataKey));
  return (
    <div className="chart-tooltip">
      <p>{label}</p>
      <ul>
        {items.map((item) => (
          <li key={item.dataKey}>
            <i style={{ background: item.color }} />
            {item.name}
            <b>{item.value} mg/dl</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MonthChart({ trend }) {
  const { theme } = useTheme();
  const palette = PALETTES[theme] || PALETTES.dark;
  const rows = toChartRows(trend.readings);

  // Y axis from 40 up to the next multiple of 50 above the highest value, with a tick every 50.
  const highest = Math.max(0, ...trend.readings.map((r) => r.value));
  const top = Math.max(250, Math.ceil((highest + 10) / 50) * 50);
  const ticks = [];
  for (let tick = 50; tick <= top; tick += 50) ticks.push(tick);

  return (
    <section className="card" aria-label="Readings this month">
      <header className="card-header">
        <div>
          <span className="eyebrow">Trend</span>
          <h2>Readings this month</h2>
        </div>
        <span className="report-range">{formatRange(trend.range.from, trend.range.to)}</span>
      </header>

      {rows.length === 0 ? (
        <EmptyState title="Nothing to chart yet." />
      ) : (
        <>
          <div className="chart">
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={rows} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
                <CartesianGrid stroke={palette.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: palette.axis }}
                  axisLine={{ stroke: palette.grid }}
                  tickLine={false}
                  tickMargin={10}
                />
                <YAxis
                  domain={[40, top]}
                  ticks={ticks}
                  tick={{ fontSize: 12, fill: palette.axis }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: palette.reference, strokeDasharray: '4 4' }} />
                <Legend
                  itemSorter={(item) => SLOT_ORDER.indexOf(item.dataKey)}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 13, paddingTop: 12, color: palette.axis }}
                />
                <ReferenceLine y={70} stroke={palette.reference} strokeDasharray="4 6" />
                <ReferenceLine y={180} stroke={palette.reference} strokeDasharray="4 6" />
                {SLOTS.map((slot) => (
                  <Line
                    key={slot.value}
                    type="linear"
                    dataKey={slot.value}
                    name={slot.label}
                    stroke={palette.lines[slot.value]}
                    strokeWidth={2.2}
                    dot={{ r: 3, strokeWidth: 2, fill: palette.dotFill }}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-note">Dashed lines mark 70 and 180 mg/dl for reference.</p>
        </>
      )}
    </section>
  );
}
