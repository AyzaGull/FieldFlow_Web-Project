/** Date helpers. Dates are plain "yyyy-MM-dd" strings, times "HH:mm" — never JS Date objects in the API layer. FROZEN. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/** Monday of the week containing the given date. */
export function startOfWeek(iso: string): string {
  const d = parseIsoDate(iso);
  const diff = (d.getDay() + 6) % 7;   // Monday = 0
  d.setDate(d.getDate() - diff);
  return toIsoDate(d);
}

/** "08:30" -> "8:30 AM" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${suffix}`;
}

export function formatWindow(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** "2026-12-21" -> "Mon 21 Dec 2026" */
export function formatDate(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** ISO instant (UTC) -> local date + time for display. */
export function formatDateTime(isoInstant: string | null): string {
  if (!isoInstant) return '—';
  return new Date(isoInstant).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

/** "3 min ago" style text from seconds. */
export function formatAge(seconds: number): string {
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `${Math.floor(seconds / 3600)} h ago`;
}
