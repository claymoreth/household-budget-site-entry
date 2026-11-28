// Money and date formatting — single source of truth for every view.
export function money(n) {
  const v = Number(n) || 0;
  return v < 0
    ? '-$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  const v = Number(n) || 0;
  return (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
}

export const MONTH_LABELS = {
  '2026-01': 'January 2026', '2026-02': 'February 2026', '2026-03': 'March 2026',
  '2026-04': 'April 2026', '2026-05': 'May 2026',
  '2026-06': 'June 2026', '2026-07': 'July 2026', '2026-08': 'August 2026',
  '2026-09': 'September 2026', '2026-10': 'October 2026', '2026-11': 'November 2026',
};
export const MONTH_SHORT = {
  '2026-01': 'Jan', '2026-02': 'Feb', '2026-03': 'Mar',
  '2026-04': 'Apr', '2026-05': 'May',
  '2026-06': 'Jun', '2026-07': 'Jul', '2026-08': 'Aug',
  '2026-09': 'Sep', '2026-10': 'Oct', '2026-11': 'Nov',
};

export function monthLabel(m) { return MONTH_LABELS[m] || m; }
export function monthShort(m) { return MONTH_SHORT[m] || m; }

export function monthOf(dateStr) { return String(dateStr || '').slice(0, 7); }

export function formatDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!y || !m || !d) return dateStr;
  return `${months[m - 1]} ${d}, ${y}`;
}

export function pct(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
