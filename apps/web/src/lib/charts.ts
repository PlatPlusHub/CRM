/**
 * Pure shaping for the workspace charts: the reporting views return one row per owner, branch and code (or day), and a
 * chart shows one bar per code (or day). Nothing here reads or formats; crm.ts reads, the page formats.
 */

/** One bar: the code (a status or a day) and its total. */
export type Bar = { code: string; value: number };

/** `rows` summed per `code`, in the order `order` gives; codes outside `order`, and zero totals, are left out. */
export function totalsBy<T>(order: readonly string[], rows: readonly T[], code: (row: T) => string | null, value: (row: T) => number): Bar[] {
  const sums = new Map<string, number>();
  for (const row of rows) {
    const key = code(row);
    if (key !== null) sums.set(key, (sums.get(key) ?? 0) + value(row));
  }
  return order.flatMap((key) => {
    const total = sums.get(key) ?? 0;
    return total > 0 ? [{ code: key, value: total }] : [];
  });
}

/** The `count` UTC calendar days ending on the UTC day of `now`, oldest first, as YYYY-MM-DD. */
export function utcDays(now: Date, count: number) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const d = now.getUTCDate();
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m, d - (count - 1 - i))).toISOString().slice(0, 10));
}

/** One bar per day of `days`, a day with no rows at 0, so a quiet day shows as a gap rather than vanishing. */
export function dailySeries<T>(days: readonly string[], rows: readonly T[], day: (row: T) => string | null, value: (row: T) => number): Bar[] {
  const sums = new Map<string, number>();
  for (const row of rows) {
    const key = day(row);
    if (key !== null) sums.set(key, (sums.get(key) ?? 0) + value(row));
  }
  return days.map((key) => ({ code: key, value: sums.get(key) ?? 0 }));
}
