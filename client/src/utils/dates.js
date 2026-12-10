function pad(n) {
  return String(n).padStart(2, '0');
}

// Today's date in the browser's time zone, as 'YYYY-MM-DD'.
export function todayString(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-10-15' -> '15 Oct'
export function formatShortDate(dateString) {
  const [, month, day] = dateString.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

// '2026-10-15' -> '15 Oct 2026'
export function formatDate(dateString) {
  return `${formatShortDate(dateString)} ${dateString.slice(0, 4)}`;
}

// ('2026-10-01', '2026-10-15') -> '1 Oct – 15 Oct 2026'
export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  if (from.slice(0, 4) === to.slice(0, 4)) return `${formatShortDate(from)} – ${formatDate(to)}`;
  return `${formatDate(from)} – ${formatDate(to)}`;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// '2026-10-15' -> 'Thursday'
export function weekday(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

// addDays('2026-10-15', 1) -> '2026-10-16'
export function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

// 'Good morning' / 'Good afternoon' / 'Good evening'
export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
