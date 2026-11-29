/**
 * Parsing for the CRM read pages: every search parameter is untrusted text from the address bar, so each one is
 * reduced here to a known value before it reaches a query. No database access; unit-tested in crm-params.test.ts.
 */

export const PAGE_SIZE = 20;

/** The lead state groups of the canon: work in progress, then the closing states. */
export const OPEN_STATUSES = ["new", "assigned", "contacted", "qualified", "quotation_sent", "negotiation"] as const;
export const CLOSED_STATUSES = ["won", "converted", "lost", "spam", "duplicate"] as const;
const LEAD_STATUSES: readonly string[] = [...OPEN_STATUSES, ...CLOSED_STATUSES];
export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export type StatusView = "open" | "closed" | "all" | (typeof OPEN_STATUSES)[number] | (typeof CLOSED_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

type Raw = string | string[] | undefined;
const one = (value: Raw) => (Array.isArray(value) ? value[0] : value) ?? "";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

/**
 * Search text for a PostgREST `or` filter. The characters that end a value or change its meaning (`, ( ) : " \`) and
 * the wildcards (`* %`) are removed, never escaped, and the value is then double-quoted, so the text can only ever be
 * one ilike operand.
 */
export function searchTerm(value: Raw) {
  return one(value)
    .replace(/[,()*%\\:"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
}

/**
 * `column.ilike."*term*"` for each column, joined for `.or()`; the term must come from searchTerm. ILIKE reads `_` as
 * any one character, so it is sent as `\_` (written `\\_` inside PostgREST's quotes) and matches only an underscore.
 */
export function ilikeAny(columns: readonly string[], term: string) {
  const literal = term.replace(/_/g, "\\\\_");
  return columns.map((column) => `${column}.ilike."*${literal}*"`).join(",");
}

export function pageNumber(value: Raw) {
  const n = Number(one(value));
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
}

export function pageRange(page: number) {
  const from = (page - 1) * PAGE_SIZE;
  return { from, to: from + PAGE_SIZE - 1 };
}

export function statusView(value: Raw): StatusView {
  const s = one(value);
  return s === "closed" || s === "all" || LEAD_STATUSES.includes(s) ? (s as StatusView) : "open";
}

export function priorityFilter(value: Raw): Priority | null {
  const p = one(value);
  return (PRIORITIES as readonly string[]).includes(p) ? (p as Priority) : null;
}

/** The latest consent per purpose and channel; the table is an append-only ledger ordered by seq. */
export function currentConsents<T extends { purpose_code: string; channel_code: string; seq: number }>(rows: readonly T[]) {
  const latest = new Map<string, T>();
  for (const row of rows) {
    const key = `${row.purpose_code}:${row.channel_code}`;
    const seen = latest.get(key);
    if (!seen || row.seq > seen.seq) latest.set(key, row);
  }
  return [...latest.values()].sort((a, b) => a.channel_code.localeCompare(b.channel_code));
}
