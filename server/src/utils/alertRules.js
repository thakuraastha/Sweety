// Thresholds follow the international consensus on glucose ranges used in the ADA Standards of Care:
// level 1 low < 70 mg/dl, level 2 (clinically significant) low < 54 mg/dl, level 2 high > 250 mg/dl.
const THRESHOLDS = { low: 70, veryLow: 54, veryHigh: 250 };

// How many risky readings within the last 7 days count as a pattern worth flagging.
const PATTERN_WINDOW_DAYS = 7;
const PATTERN_MIN_COUNT = 3;

// Alerts for a single reading.
function readingAlerts(value) {
  if (value < THRESHOLDS.veryLow) {
    return [
      {
        type: 'very_low',
        severity: 'urgent',
        title: 'Very low glucose',
        message: `${value} mg/dl is below ${THRESHOLDS.veryLow} mg/dl (level 2 low).`,
      },
    ];
  }
  if (value < THRESHOLDS.low) {
    return [
      {
        type: 'low',
        severity: 'warning',
        title: 'Low glucose',
        message: `${value} mg/dl is below ${THRESHOLDS.low} mg/dl.`,
      },
    ];
  }
  if (value > THRESHOLDS.veryHigh) {
    return [
      {
        type: 'very_high',
        severity: 'warning',
        title: 'Very high glucose',
        message: `${value} mg/dl is above ${THRESHOLDS.veryHigh} mg/dl (level 2 high).`,
      },
    ];
  }
  return [];
}

// Alerts for repeated problems over the last 7 days.
function patternAlerts({ lows, veryHighs }) {
  const alerts = [];
  if (lows >= PATTERN_MIN_COUNT) {
    alerts.push({
      type: 'repeated_lows',
      severity: 'urgent',
      title: 'Repeated low readings',
      message: `${lows} readings below ${THRESHOLDS.low} mg/dl in the last ${PATTERN_WINDOW_DAYS} days.`,
    });
  }
  if (veryHighs >= PATTERN_MIN_COUNT) {
    alerts.push({
      type: 'repeated_highs',
      severity: 'warning',
      title: 'Repeated very high readings',
      message: `${veryHighs} readings above ${THRESHOLDS.veryHigh} mg/dl in the last ${PATTERN_WINDOW_DAYS} days.`,
    });
  }
  return alerts;
}

module.exports = { THRESHOLDS, PATTERN_WINDOW_DAYS, PATTERN_MIN_COUNT, readingAlerts, patternAlerts };
