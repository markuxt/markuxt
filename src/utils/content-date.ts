/**
 * Parse a date from content frontmatter as a calendar date.
 *
 * `new Date('2026-04-03')` is specified as UTC midnight, which is still the
 * previous day west of Greenwich — a post dated 3 April would show as 2 April
 * for visitors in the Americas. Frontmatter dates are plain calendar dates, so
 * `YYYY-MM-DD` (and ISO stamps built on it, such as `2026-04-03T00:00:00Z`) is
 * taken from its date part, in local time; any other format is left to `Date`.
 * Returns null when missing or unreadable.
 */
export function parseContentDate(value?: string | number | Date | null): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (value === undefined || value === null || value === '') return null
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:T|$)/)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Newest-first comparator for content documents. Apply it AFTER
 * `mergeByPath`: a partial locale variant of a post omits `date`, and the
 * content query sorts undated documents first, so a post would otherwise take
 * its variant's position instead of its own.
 */
export function byDateDesc<T extends { date?: string | number | Date | null; _path?: string }>(a: T, b: T): number {
  const time = (doc: T) => parseContentDate(doc.date)?.getTime() ?? Number.NEGATIVE_INFINITY
  return time(b) - time(a) || String(a._path ?? '').localeCompare(String(b._path ?? ''))
}

/** `Apr 3, 2026` / `April 3, 2026` in the given locale; US English for a
 *  malformed tag. */
export function formatDate(date: Date, locale: string, month: 'short' | 'long' = 'short'): string {
  const options = { year: 'numeric', month, day: 'numeric' } as const
  try {
    return date.toLocaleDateString(locale, options)
  } catch {
    return date.toLocaleDateString('en-US', options)
  }
}
