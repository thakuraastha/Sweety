// Date helpers. All dates are handled as 'YYYY-MM-DD' strings so that
// time zones never move a reading to another day.

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad(n) {
  return String(n).padStart(2, '0');
}

function toDateString(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

// True for real calendar dates only (so '2026-02-30' is rejected).
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

// Today's date in the given IANA time zone, e.g. 'Asia/Kolkata'.
function todayInTimeZone(timeZone, now = new Date()) {
  // The 'en-CA' locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function daysInMonth(year, month) {
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Date ranges for the three reports, based on the selected date.
// Example for 2026-10-15:
//   daily        2026-10-15 .. 2026-10-15
//   monthToDate  2026-10-01 .. 2026-10-15
//   monthly      2026-09-01 .. 2026-09-30 (the whole previous month)
function getReportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  return {
    daily: { from: selectedDate, to: selectedDate },
    monthToDate: { from: toDateString(year, month, 1), to: selectedDate },
    monthly: {
      from: toDateString(prevYear, prevMonth, 1),
      to: toDateString(prevYear, prevMonth, daysInMonth(prevYear, prevMonth)),
    },
  };
}

// addDays('2026-10-15', -29) -> '2026-09-16'
function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return toDateString(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-10-15' -> '15 Oct 2026'
function formatDisplayDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

module.exports = {
  isValidDateString,
  todayInTimeZone,
  getReportRanges,
  daysInMonth,
  toDateString,
  addDays,
  formatDisplayDate,
};
