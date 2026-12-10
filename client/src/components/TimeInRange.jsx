// One bar split into low / in range / high, with percentages underneath.
export function percentages({ low, inRange, high }) {
  const total = low + inRange + high;
  if (total === 0) return { low: 0, inRange: 0, high: 0 };
  const pct = (n) => Math.round((n / total) * 100);
  return { low: pct(low), inRange: pct(inRange), high: pct(high) };
}

export default function TimeInRange({ ranges }) {
  const pct = percentages(ranges);
  const segments = [
    { key: 'low', label: 'Low', value: pct.low, color: 'var(--low)' },
    { key: 'normal', label: 'In range', value: pct.inRange, color: 'var(--normal)' },
    { key: 'high', label: 'High', value: pct.high, color: 'var(--high)' },
  ];

  return (
    <div className="tir">
      <div
        className="tir-bar"
        role="img"
        aria-label={`${pct.inRange}% in range, ${pct.low}% low, ${pct.high}% high`}
      >
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <span key={s.key} className={`tir-${s.key}`} style={{ width: `${s.value}%` }} />
          ))}
      </div>
      <div className="tir-legend" aria-hidden="true">
        {segments.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label} <b>{s.value}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}
