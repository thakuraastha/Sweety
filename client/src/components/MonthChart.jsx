import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from './EmptyState';
import { useTheme } from '../context/ThemeContext';
import { formatRange, formatShortDate } from '../utils/dates';
import { SLOTS } from '../utils/slots';

const SLOT_ORDER = SLOTS.map((slot) => slot.value);
const TARGET = { low: 70, high: 180 };

// Line colours and chart chrome for each theme
const PALETTES = {
  dark: {
    lines: { morning_fasting: '#8ccaf0', after_breakfast: '#f5b969', after_lunch: '#5fd3b3', after_dinner: '#e98ab6' },
    average: '#8ccaf0',
    grid: 'rgba(140, 202, 240, 0.1)',
    axis: '#7b9fbf',
    band: 'rgba(95, 211, 179, 0.07)',
    bandEdge: 'rgba(95, 211, 179, 0.35)',
    dotFill: '#071321',
  },
  light: {
    lines: { morning_fasting: '#2a6bb5', after_breakfast: '#c97a14', after_lunch: '#0d8a70', after_dinner: '#c93d7c' },
    average: '#2a6bb5',
    grid: 'rgba(42, 107, 181, 0.1)',
    axis: '#5a7896',
    band: 'rgba(13, 138, 112, 0.07)',
    bandEdge: 'rgba(13, 138, 112, 0.35)',
    dotFill: '#ffffff',
  },
};

// Turns a flat list of readings into one row per day:
// { date, label, morning_fasting: 95, after_lunch: 140, average: 117.5 }
export function toChartRows(readings) {
  const byDate = new Map();
  for (const reading of readings) {
    if (!byDate.has(reading.date)) byDate.set(reading.date, { date: reading.date, label: formatShortDate(reading.date) });
    byDate.get(reading.date)[reading.slot] = reading.value;
  }
  return [...byDate.values()]
    .map((row) => {
      const values = SLOT_ORDER.map((slot) => row[slot]).filter((v) => v !== undefined);
      return { ...row, average: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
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
  const [view, setView] = useState('slots'); // 'slots' | 'average'
  const [hidden, setHidden] = useState([]); // slots switched off in the legend
  const rows = toChartRows(trend.readings);

  // Y axis from 40 up to the next multiple of 50 above the highest value, with a tick every 50.
  const highest = Math.max(0, ...trend.readings.map((r) => r.value));
  const top = Math.max(250, Math.ceil((highest + 10) / 50) * 50);
  const ticks = [];
  for (let tick = 50; tick <= top; tick += 50) ticks.push(tick);

  const toggle = (slot) =>
    setHidden((prev) => (prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]));

  const axes = (
    <>
      <CartesianGrid stroke={palette.grid} vertical={false} />
      <ReferenceArea
        y1={TARGET.low}
        y2={TARGET.high}
        fill={palette.band}
        stroke={palette.bandEdge}
        strokeDasharray="3 6"
        ifOverflow="extendDomain"
      />
      <XAxis
        dataKey="label"
        tick={{ fontSize: 12, fill: palette.axis }}
        axisLine={{ stroke: palette.grid }}
        tickLine={false}
        tickMargin={10}
      />
      <YAxis domain={[40, top]} ticks={ticks} tick={{ fontSize: 12, fill: palette.axis }} axisLine={false} tickLine={false} />
      <Tooltip content={<ChartTooltip />} cursor={{ stroke: palette.axis, strokeDasharray: '4 4' }} />
    </>
  );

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
          <div className="chart-toolbar">
            <div className="segmented" role="group" aria-label="Chart view">
              <button type="button" aria-pressed={view === 'slots'} onClick={() => setView('slots')}>
                By time slot
              </button>
              <button type="button" aria-pressed={view === 'average'} onClick={() => setView('average')}>
                Daily average
              </button>
            </div>

            {view === 'slots' && (
              <div className="legend-chips" role="group" aria-label="Show or hide time slots">
                {SLOTS.map((slot) => (
                  <button
                    key={slot.value}
                    type="button"
                    className="legend-chip"
                    aria-pressed={!hidden.includes(slot.value)}
                    onClick={() => toggle(slot.value)}
                  >
                    <i style={{ background: palette.lines[slot.value], color: palette.lines[slot.value] }} />
                    {slot.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="chart">
            <ResponsiveContainer width="100%" height={340}>
              {view === 'slots' ? (
                <LineChart data={rows} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
                  {axes}
                  {SLOTS.filter((slot) => !hidden.includes(slot.value)).map((slot) => (
                    <Line
                      key={slot.value}
                      type="monotone"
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
              ) : (
                <AreaChart data={rows} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id="avg-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={palette.average} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={palette.average} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {axes}
                  <Area
                    type="monotone"
                    dataKey="average"
                    name="Daily average"
                    stroke={palette.average}
                    strokeWidth={2.5}
                    fill="url(#avg-fill)"
                    dot={{ r: 3, strokeWidth: 2, fill: palette.dotFill }}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          <p className="chart-note">
            <i aria-hidden="true" /> Shaded band: 70–180 mg/dl reference range.
          </p>
        </>
      )}
    </section>
  );
}
