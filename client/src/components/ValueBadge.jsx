// Colours a value: below 70 is low, above 180 is high (common reference points).
export function valueLevel(value) {
  if (value < 70) return 'low';
  if (value > 180) return 'high';
  return 'normal';
}

const LEVEL_LABELS = { low: 'Low', normal: 'In range', high: 'High' };

export default function ValueBadge({ value }) {
  const level = valueLevel(value);
  return (
    <span className={`badge badge-${level}`} title={LEVEL_LABELS[level]}>
      {value} <small>mg/dl</small>
    </span>
  );
}
