/** The most rows the API answers a request (supabase/config.toml max_rows). */
export const PAGE_ROWS = 1000;
/** The most rows a summing read takes in all; past it the read refuses rather than run without end. */
export const MOST_ROWS = 20_000;
/** How often an answer of several pages is read before it is given up as always changing. */
const PASSES = 5;

type Page<T> = { data: T[] | null; count: number | null; error: { code?: string } | null };

/**
 * Every row a summing read answers, a page at a time. One request answers at most PAGE_ROWS rows, so a single read would
 * undercount silently past that. `read(from, to)` asks for `{ count: "exact" }` and orders by a unique key, or by every
 * grouping column of a grouped view, so pages neither skip nor repeat a row. Fails closed: an error, a missing count or
 * more than MOST_ROWS rows throws, never shows a part as the whole. A page past the end (PGRST103, when rows went away
 * between pages) ends the read. A company's own choices are shown, not summed: their reads pass `Infinity` as `most`, so
 * a very long list is slow but never closes a page.
 *
 * Pages are separate requests, so a row written between two of them could be missed or counted twice with the count still
 * right. An answer that needed more than one page is therefore read again until two reads in a row say the same.
 */
export async function everyRow<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most = MOST_ROWS): Promise<T[]> {
  let before: string | null = null;
  for (let pass = 0; pass < PASSES; pass += 1) {
    const { rows, pages } = await onePass(what, read, most);
    if (pages <= 1) return rows;
    const now = JSON.stringify(rows);
    if (now === before) return rows;
    before = now;
  }
  throw new Error(`Could not read ${what}`, { cause: "the rows kept changing" });
}

/**
 * A row with what a second read says about it. The second read counts only when the row was not saved from before it to
 * after it, so facts of two moments are never joined; otherwise `beside` is null, as when it cannot be read.
 */
export async function rowWith<R extends { updated_at: string }, T>(row: () => Promise<R | null>, beside: () => Promise<T | null>): Promise<{ row: R; beside: T | null } | null> {
  const before = await row();
  const found = await beside();
  const now = await row();
  return now && { row: now, beside: before?.updated_at === now.updated_at ? found : null };
}

async function onePass<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most: number): Promise<{ rows: T[]; pages: number }> {
  const rows: T[] = [];
  let pages = 0;
  for (;;) {
    pages += 1;
    const { data, count, error } = await read(rows.length, rows.length + PAGE_ROWS - 1);
    if (error?.code === "PGRST103") return { rows, pages };
    if (error || count === null || count > most) throw new Error(`Could not read ${what}`, { cause: error ?? { count } });
    rows.push(...(data ?? []));
    if (rows.length >= count || !data?.length) return { rows, pages };
  }
}
