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
