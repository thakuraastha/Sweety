import { SparkleIcon, TrendDownIcon, TrendUpIcon } from './Icons';
import { percentages } from './TimeInRange';

// One plain-language sentence comparing this month so far with last month.
export function buildInsight(monthToDate, monthly) {
  const now = monthToDate.stats;
  const before = monthly.stats;
  if (now.count === 0) return null;

  const inRange = percentages(now.ranges).inRange;
  const rangeText = `${inRange}% of this month's readings are in range`;

  if (before.count === 0) {
    return { tone: 'neutral', text: `${rangeText}. There is no data for last month to compare with yet.` };
  }

  const change = ((now.average - before.average) / before.average) * 100;
  const rounded = Math.abs(change).toFixed(1);
  if (Math.abs(change) < 1) {
    return { tone: 'neutral', text: `Your average is steady compared with last month. ${rangeText}.` };
  }
  return change < 0
    ? { tone: 'better', text: `Your average is ${rounded}% lower than last month. ${rangeText}.` }
    : { tone: 'worse', text: `Your average is ${rounded}% higher than last month. ${rangeText}.` };
}

export default function Insight({ monthToDate, monthly }) {
  const insight = buildInsight(monthToDate, monthly);
  if (!insight) return null;

  const Icon = insight.tone === 'better' ? TrendDownIcon : insight.tone === 'worse' ? TrendUpIcon : SparkleIcon;
  const toneClass = insight.tone === 'better' ? 'is-better' : insight.tone === 'worse' ? 'is-worse' : '';

  return (
    <section className="card insight" aria-label="Insight">
      <span className={`insight-icon ${toneClass}`} aria-hidden="true">
        <Icon />
      </span>
      <p>
        <strong>Insight · </strong>
        {insight.text}
      </p>
    </section>
  );
}
