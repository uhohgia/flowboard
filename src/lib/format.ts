const DATE_FORMAT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }

/** Format a `YYYY-MM-DD` date (local, no timezone shift). */
export function formatDateOnly(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-US', DATE_FORMAT)
}

/** Format a full ISO timestamp, e.g. "May 7, 2026". */
export function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', DATE_FORMAT)
}

/** Today's date as `YYYY-MM-DD` in local time. */
export function todayIso(): string {
  const t = new Date()
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
