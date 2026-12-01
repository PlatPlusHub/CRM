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

/**
 * The moves app.advance_lead allows from each status, mirrored only to choose which controls a lead page offers: a
 * step forward needs the handler or ASSIGN_LEAD, a closure needs CLOSE_LEAD and a closure reason. The database's own
 * table decides every request; a status missing here offers no move (assigned becomes contacted by logging an
 * interaction, won becomes converted by convert_lead).
 */
export const LEAD_MOVES: Readonly<Record<string, { forward: readonly string[]; close: readonly string[] }>> = {
  new: { forward: [], close: ["spam", "duplicate"] },
  assigned: { forward: [], close: ["lost", "duplicate"] },
  contacted: { forward: ["qualified"], close: ["lost", "spam"] },
  qualified: { forward: ["quotation_sent", "won"], close: ["lost"] },
  quotation_sent: { forward: ["negotiation", "won"], close: ["lost"] },
  negotiation: { forward: ["won"], close: ["lost"] },
};

/** Statuses app.reassign_lead refuses: the lead's work is over. */
export const isFinished = (status: string) => (CLOSED_STATUSES as readonly string[]).includes(status);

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

/** The companies trade in Egypt and tenants carry no time zone yet: "this month" is the Cairo calendar month. */
const BUSINESS_ZONE = "Africa/Cairo";

const part = (zone: string, type: string, at: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: zone, ...options }).formatToParts(at).find((p) => p.type === type)!.value;

/** Minutes east of UTC that `zone` keeps at `at`. */
function offsetAt(zone: string, at: Date) {
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(part(zone, "timeZoneName", at, { timeZoneName: "longOffset" }));
  return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
}

/** The calendar date `at` falls on in `zone`. */
function zoneDate(at: Date, zone: string) {
  const n = (type: string, options: Intl.DateTimeFormatOptions) => Number(part(zone, type, at, options));
  return { year: n("year", { year: "numeric" }), month: n("month", { month: "numeric" }), day: n("day", { day: "numeric" }) };
}

/** The UTC instant of the wall-clock time in `zone`; day overflow rolls over, and two passes cover a DST change. */
function zonedInstant(zone: string, year: number, month: number, day: number, hour = 0, minute = 0) {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const first = new Date(wall - offsetAt(zone, new Date(wall)) * 60_000);
  return new Date(wall - offsetAt(zone, first) * 60_000);
}

/** The UTC instant at which the current calendar month began in `zone`. */
export function monthStart(now: Date, zone = BUSINESS_ZONE) {
  const { year, month } = zoneDate(now, zone);
  return zonedInstant(zone, year, month, 1);
}

/** The UTC instant at which the day `addDays` after today began in `zone` (0: today, 1: tomorrow). */
export function dayStart(now: Date, addDays = 0, zone = BUSINESS_ZONE) {
  const { year, month, day } = zoneDate(now, zone);
  return zonedInstant(zone, year, month, day + addDays);
}

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/**
 * A datetime-local value ("2026-12-01T09:30"), read as wall-clock time in `zone`, as an ISO instant; null when it is
 * not a real date and time in 2000 to 2100. The business keeps Cairo time whatever the browser's zone.
 */
export function zonedLocalToIso(value: string, zone = BUSINESS_ZONE) {
  const match = LOCAL_DATETIME.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59) return null;
  return zonedInstant(zone, year, month, day, hour, minute).toISOString();
}

/** The task statuses a task may move to from each status (advance_task's own transitions). */
export const TASK_MOVES: Readonly<Record<string, readonly string[]>> = {
  open: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed", "cancelled"],
  overdue: ["in_progress", "completed", "cancelled"],
};
/**
 * The campaign moves advance_marketing_campaign accepts, by current status; anything else it refuses. Archived has none.
 * The page offers only these, and the database decides.
 */
export const CAMPAIGN_MOVES: Readonly<Record<string, readonly string[]>> = {
  draft: ["active"],
  active: ["paused", "ended"],
  paused: ["active", "ended"],
  ended: ["archived"],
};
/** The ad conversions a person records from a lead; bookings, payments and tickets will record their own. */
export const CONVERSION_TYPES = ["qualified_phone_call", "qualified_lead"] as const;

export const OPEN_TASK_STATUSES = ["open", "in_progress", "overdue"] as const;
/** The records a task may point at from this interface. */
export const TASK_RELATED = ["customer", "lead"] as const;
export type TaskRelated = (typeof TASK_RELATED)[number];

export const TASK_VIEWS = ["mine", "all", "done"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];
export function taskView(value: Raw): TaskView {
  const v = one(value);
  return (TASK_VIEWS as readonly string[]).includes(v) ? (v as TaskView) : "mine";
}

export const TASK_GROUPS = ["overdue", "today", "tomorrow", "week", "later", "none"] as const;
export type TaskGroup = (typeof TASK_GROUPS)[number];

/** Where an open task falls on the business calendar: past its day (or marked overdue), today, tomorrow, this week, later, or undated. */
export function taskGroup(due: string | null, status: string, now: Date, zone = BUSINESS_ZONE): TaskGroup {
  if (status === "overdue") return "overdue";
  if (!due) return "none";
  const at = Date.parse(due);
  if (Number.isNaN(at)) return "none";
  if (at < dayStart(now, 0, zone).getTime()) return "overdue";
  if (at < dayStart(now, 1, zone).getTime()) return "today";
  if (at < dayStart(now, 2, zone).getTime()) return "tomorrow";
  if (at < dayStart(now, 7, zone).getTime()) return "week";
  return "later";
}
