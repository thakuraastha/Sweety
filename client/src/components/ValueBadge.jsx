// Colours a value: below 70 is low, above 180 is high (common reference points).
export default function ValueBadge({ value }) {
  let level = 'normal';
  if (value < 70) level = 'low';
  else if (value > 180) level = 'high';

  return <span className={`badge badge-${level}`}>{value} mg/dl</span>;
}
