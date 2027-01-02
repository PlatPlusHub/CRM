/** The most rows the API answers a request (supabase/config.toml max_rows). */
export const PAGE_ROWS = 1000;
/** The most rows a summing read takes in all; past it the read refuses rather than run without end. */
export const MOST_ROWS = 20_000;

type Page<T> = { data: T[] | null; count: number | null; error: { code?: string } | null };

/**
 * Every row a summing read answers, a page at a time. One request answers at most PAGE_ROWS rows, so a single read would
 * undercount silently past that. `read(from, to)` asks for `{ count: "exact" }` and orders by a unique key, or by every
 * grouping column of a grouped view, so pages neither skip nor repeat a row. Fails closed: an error, a missing count or
 * more than MOST_ROWS rows throws, never shows a part as the whole. A page past the end (PGRST103, when rows went away
 * between pages) ends the read. A company's own choices are shown, not summed: their reads pass `Infinity` as `most`, so
 * a very long list is slow but never closes a page.
 */
export async function everyRow<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most = MOST_ROWS): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, count, error } = await read(rows.length, rows.length + PAGE_ROWS - 1);
    if (error?.code === "PGRST103") return rows;
    if (error || count === null || count > most) throw new Error(`Could not read ${what}`, { cause: error ?? { count } });
    rows.push(...(data ?? []));
    if (rows.length >= count || !data?.length) return rows;
  }
}
