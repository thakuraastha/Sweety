// Analyses a patient's recent readings and turns patterns into findings with lifestyle suggestions.
// The analysis is rule-based (no AI), so the same readings always give the same findings.
// Every suggestion points to a knowledge-base entry with its official source.
const pool = require('../db/pool');
const config = require('../config');
const { SLOTS, SLOT_LABELS } = require('../utils/slots');
const { addDays, todayInTimeZone, formatDisplayDate } = require('../utils/dates');
const { SUGGESTIONS } = require('../ai/suggestions');
const { getEntry } = require('../ai/retriever');

const LOW = 70;
const VERY_LOW = 54;
const HIGH = 180;
const VERY_HIGH = 250;
const FASTING_TARGET_MAX = 130; // ADA before-meal target 80-130 mg/dl
const TIR_GOAL = 70; // % of readings in 70-180
const MEAL_SLOTS = ['after_breakfast', 'after_lunch', 'after_dinner'];

const round1 = (n) => Math.round(n * 10) / 10;
const pct = (part, total) => (total ? Math.round((part / total) * 100) : 0);
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

function slotStats(readings) {
  return Object.fromEntries(
    SLOTS.map((slot) => {
      const values = readings.filter((r) => r.slot === slot).map((r) => r.value);
      return [
        slot,
        {
          count: values.length,
          average: values.length ? round1(mean(values)) : null,
          aboveHighPct: pct(values.filter((v) => v > HIGH).length, values.length),
        },
      ];
    })
  );
}

function listLabels(slots) {
  const labels = slots.map((s) => SLOT_LABELS[s].toLowerCase());
  return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}` : labels[0];
}

/**
 * readings: [{ date, slot, value }] from the last `days` days (today included).
 * Returns { stats, slots, findings }.
 */
function analyze(readings, { days = 30, today }) {
  const values = readings.map((r) => r.value);
  const count = values.length;
  const findings = [];

  if (count === 0) {
    return {
      stats: { count: 0, days },
      slots: slotStats([]),
      findings: [
        {
          id: 'no_data',
          level: 'info',
          title: 'Not enough readings yet',
          detail: `There are no readings in the last ${days} days. Add readings to get personal insights.`,
          suggestions: SUGGESTIONS.logging,
        },
      ],
    };
  }

  const avg = mean(values);
  const sd = Math.sqrt(mean(values.map((v) => (v - avg) ** 2)));
  const low = values.filter((v) => v < LOW).length;
  const veryLow = values.filter((v) => v < VERY_LOW).length;
  const high = values.filter((v) => v > HIGH).length;
  const veryHigh = values.filter((v) => v > VERY_HIGH).length;
  const inRange = count - low - high;
  const daysWithReadings = new Set(readings.map((r) => r.date)).size;

  const stats = {
    days,
    count,
    average: round1(avg),
    inRangePct: pct(inRange, count),
    lowPct: pct(low, count),
    highPct: pct(high, count),
    low,
    veryLow,
    high,
    veryHigh,
    variability: round1((sd / avg) * 100), // coefficient of variation, %
    daysWithReadings,
    readingsPerDay: round1(count / daysWithReadings),
  };
  const slots = slotStats(readings);

  // Lows first: they are the most urgent
  if (veryLow > 0) {
    findings.push({
      id: 'very_lows',
      level: 'urgent',
      title: `${veryLow} very low reading${veryLow > 1 ? 's' : ''} (below ${VERY_LOW} mg/dl)`,
      detail: `${low} reading${low > 1 ? 's were' : ' was'} below ${LOW} mg/dl in the last ${days} days, including ${veryLow} below ${VERY_LOW}. Please discuss these with your doctor.`,
      // The two most important low-treatment tips plus the level 2 advice; the full list would be too long
      suggestions: [...SUGGESTIONS.veryLows, SUGGESTIONS.lows[0], SUGGESTIONS.lows[4]],
    });
  } else if (low > 0) {
    findings.push({
      id: 'lows',
      level: 'warning',
      title: `${low} low reading${low > 1 ? 's' : ''} (below ${LOW} mg/dl)`,
      detail: `${low} of ${count} readings in the last ${days} days were below ${LOW} mg/dl.`,
      suggestions: SUGGESTIONS.lows,
    });
  }

  if (veryHigh > 0) {
    findings.push({
      id: 'very_highs',
      level: 'warning',
      title: `${veryHigh} very high reading${veryHigh > 1 ? 's' : ''} (above ${VERY_HIGH} mg/dl)`,
      detail: `${veryHigh} reading${veryHigh > 1 ? 's were' : ' was'} above ${VERY_HIGH} mg/dl in the last ${days} days.`,
      suggestions: SUGGESTIONS.veryHighs,
    });
  }

  const highMeals = MEAL_SLOTS.filter((s) => slots[s].count >= 3 && (slots[s].average > HIGH || slots[s].aboveHighPct >= 50));
  if (highMeals.length) {
    const details = highMeals.map((s) => `${SLOT_LABELS[s]}: average ${slots[s].average}, ${slots[s].aboveHighPct}% above ${HIGH}`);
    findings.push({
      id: 'after_meal_highs',
      level: 'warning',
      title: `Readings ${listLabels(highMeals)} are often high`,
      detail: `${details.join('; ')}. The usual target 1–2 hours after starting a meal is below ${HIGH} mg/dl.`,
      suggestions: SUGGESTIONS.afterMeals,
    });
  }

  const fasting = slots.morning_fasting;
  if (fasting.count >= 3 && fasting.average > FASTING_TARGET_MAX) {
    findings.push({
      id: 'fasting_highs',
      level: 'warning',
      title: 'Morning (fasting) readings are above target',
      detail: `Your morning average is ${fasting.average} mg/dl. The usual target before meals is 80–${FASTING_TARGET_MAX} mg/dl.`,
      suggestions: SUGGESTIONS.fasting,
    });
  }

  if (count >= 10 && stats.inRangePct < TIR_GOAL) {
    findings.push({
      id: 'time_in_range',
      level: 'warning',
      title: `${stats.inRangePct}% of readings in range`,
      detail: `${stats.inRangePct}% of your readings were between ${LOW} and ${HIGH} mg/dl. A common goal is more than ${TIR_GOAL}%.`,
      suggestions: SUGGESTIONS.timeInRange,
    });
  }

  // Compare the last 7 days with the 7 days before
  const lastWeek = readings.filter((r) => r.date > addDays(today, -7)).map((r) => r.value);
  const weekBefore = readings.filter((r) => r.date <= addDays(today, -7) && r.date > addDays(today, -14)).map((r) => r.value);
  if (lastWeek.length >= 4 && weekBefore.length >= 4) {
    const change = ((mean(lastWeek) - mean(weekBefore)) / mean(weekBefore)) * 100;
    if (change >= 10) {
      findings.push({
        id: 'rising',
        level: 'warning',
        title: 'Your average is rising',
        detail: `Your average over the last 7 days (${round1(mean(lastWeek))} mg/dl) is ${round1(change)}% higher than the week before.`,
        suggestions: SUGGESTIONS.rising,
      });
    } else if (change <= -10) {
      findings.push({
        id: 'improving',
        level: 'good',
        title: 'Your average is coming down',
        detail: `Your average over the last 7 days (${round1(mean(lastWeek))} mg/dl) is ${round1(-change)}% lower than the week before.`,
        suggestions: SUGGESTIONS.onTrack,
      });
    }
  }

  if (count >= 10 && stats.variability > 36) {
    findings.push({
      id: 'variability',
      level: 'info',
      title: 'Your readings vary a lot',
      detail: `Your readings range from ${Math.min(...values)} to ${Math.max(...values)} mg/dl. Regular routines can make them steadier.`,
      suggestions: SUGGESTIONS.variability,
    });
  }

  if (stats.readingsPerDay < 2 || daysWithReadings < days / 2) {
    findings.push({
      id: 'logging',
      level: 'info',
      title: 'Log more regularly',
      detail: `You logged on ${daysWithReadings} of the last ${days} days (about ${stats.readingsPerDay} readings a day). More regular logging makes these insights more reliable.`,
      suggestions: SUGGESTIONS.logging,
    });
  }

  if (!findings.some((f) => f.level === 'urgent' || f.level === 'warning') && count >= 10) {
    findings.push({
      id: 'on_track',
      level: 'good',
      title: 'You are on track',
      detail: `${stats.inRangePct}% of your readings were in range with no worrying patterns. Keep it up.`,
      suggestions: SUGGESTIONS.onTrack,
    });
  }

  return { stats, slots, findings };
}

// Numbers the sources used by the suggestions and attaches them.
function withSources(analysis) {
  const sources = [];
  const numberFor = (id) => {
    let source = sources.find((s) => s.id === id);
    if (!source) {
      const entry = getEntry(id);
      if (!entry) throw new Error(`Unknown knowledge-base entry: ${id}`);
      source = { number: sources.length + 1, id, title: entry.title, organisation: entry.organisation, url: entry.url };
      sources.push(source);
    }
    return source.number;
  };
  const findings = analysis.findings.map((f) => ({
    ...f,
    suggestions: f.suggestions.map((s) => ({ text: s.text, source: numberFor(s.source) })),
  }));
  return { ...analysis, findings, sources };
}

// One short paragraph describing the numbers (used on the page and given to the assistant).
function summarize({ stats }) {
  if (!stats.count) return `No readings in the last ${stats.days} days.`;
  return (
    `In the last ${stats.days} days: ${stats.count} readings, average ${stats.average} mg/dl, ` +
    `${stats.inRangePct}% in range (70–180), ${stats.low} below 70 (${stats.veryLow} below 54), ` +
    `${stats.veryHigh} above 250.`
  );
}

async function getInsights(userId, { days = 30 } = {}) {
  const today = todayInTimeZone(config.timeZone);
  const from = addDays(today, -(days - 1));
  const { rows } = await pool.query(
    `SELECT reading_date AS date, slot, value FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date`,
    [userId, from, today]
  );
  const analysis = withSources(analyze(rows, { days, today }));
  return {
    range: { from, to: today, label: `${formatDisplayDate(from)} – ${formatDisplayDate(today)}` },
    summary: summarize(analysis),
    ...analysis,
  };
}

module.exports = { analyze, getInsights, summarize, withSources };
