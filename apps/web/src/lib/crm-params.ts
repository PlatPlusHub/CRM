/**
 * Parsing for the CRM read pages: every search parameter is untrusted text from the address bar, so each one is
 * reduced here to a known value before it reaches a query. No database access; unit-tested in crm-params.test.ts.
 */

import { fromUnits, toUnits } from "@/lib/sales";

export const PAGE_SIZE = 20;

/** The ages of what a customer still owes, as the database splits them: whole days past the due day. */
export const DEBT_AGES = ["not_late", "late_1_30", "late_31_60", "late_61_90", "late_over_90"] as const;

type DebtAmounts = Record<(typeof DEBT_AGES)[number] | "other_amount" | "outstanding_balance", number>;

/** The company's debt by age, one line for each currency: two currencies are never added together. */
export function debtTotals<Row extends DebtAmounts & { currency_code: string }>(rows: readonly Row[]) {
  const totals = new Map<string, DebtAmounts & { currency_code: string }>();
  for (const row of rows) {
    const total = totals.get(row.currency_code) ?? {
      currency_code: row.currency_code, not_late: 0, late_1_30: 0, late_31_60: 0, late_61_90: 0, late_over_90: 0, other_amount: 0, outstanding_balance: 0,
    };
    // Whole units, so that a long list adds up exactly.
    for (const key of [...DEBT_AGES, "other_amount", "outstanding_balance"] as const) total[key] = fromUnits(toUnits(total[key]) + toUnits(row[key]));
    totals.set(row.currency_code, total);
  }
  return [...totals.values()].sort((a, b) => a.currency_code.localeCompare(b.currency_code));
}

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

export function pageRange(page: number, size = PAGE_SIZE) {
  const from = (page - 1) * size;
  return { from, to: from + size - 1 };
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
 * not a real date and time in 2000 to 2100, the hour the clocks skip in spring included. The business keeps Cairo time
 * whatever the browser's zone.
 */
export function zonedLocalToIso(value: string, zone = BUSINESS_ZONE) {
  const match = LOCAL_DATETIME.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59) return null;
  const at = zonedInstant(zone, year, month, day, hour, minute);
  const shown = at.getTime() + offsetAt(zone, at) * 60_000;
  return shown === Date.UTC(year, month - 1, day, hour, minute) ? at.toISOString() : null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const MONTH = /^(\d{4})-(\d{2})$/;
const inRange = (year: number, month: number) => year >= 2000 && year <= 2100 && month >= 1 && month <= 12;
/** "YYYY-MM" of the month `shift` months after year-month, or null outside 2000 to 2100. */
const monthKey = (year: number, month: number, shift = 0) => {
  const at = new Date(Date.UTC(year, month - 1 + shift, 1));
  return inRange(at.getUTCFullYear(), at.getUTCMonth() + 1) ? `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}` : null;
};

/** The week's first day in Egypt (CLDR weekInfo for EG): Saturday, as getUTCDay numbers it. */
export const WEEK_START = 6;

/**
 * The calendar's month from `?month=YYYY-MM`, or the current Cairo month when absent or not a month in 2000 to 2100:
 * its instants (from inclusive, to exclusive) for timestamps, its first and last dates for date columns, its
 * neighbours (null past the range) and the blank days before the 1st in a week that starts on Saturday.
 */
export function calendarMonth(value: Raw, now = new Date(), zone = BUSINESS_ZONE) {
  const match = MONTH.exec(one(value));
  const asked = match ? { year: Number(match[1]), month: Number(match[2]) } : null;
  const { year, month } = asked && inRange(asked.year, asked.month) ? asked : zoneDate(now, zone);
  const key = `${year}-${pad(month)}`;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    key,
    days,
    from: zonedInstant(zone, year, month, 1).toISOString(),
    to: zonedInstant(zone, year, month + 1, 1).toISOString(),
    firstDate: `${key}-01`,
    lastDate: `${key}-${pad(days)}`,
    prev: monthKey(year, month, -1),
    next: monthKey(year, month, 1),
    lead: (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() - WEEK_START + 7) % 7,
  };
}

/** The Cairo calendar date ("YYYY-MM-DD") an instant falls on; a plain date passes through unchanged. */
export function zonedDay(at: string, zone = BUSINESS_ZONE) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(at)) return at;
  const { year, month, day } = zoneDate(new Date(at), zone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A plain "YYYY-MM-DD" date that exists, in 2000 to 2100, as its parts and its UTC day number; otherwise null. */
export function plainDate(value: Raw) {
  const match = DATE.exec(one(value));
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const at = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return null;
  return { year, month, day, text: match[0], index: at.getTime() / 86_400_000 };
}

/** The longest custom period a sales page reads: one year, a leap year's 366 days included. */
export const MAX_PERIOD_DAYS = 366;

/**
 * The sales period from `?from=YYYY-MM-DD&to=YYYY-MM-DD` (both Cairo dates, `to` included, at most MAX_PERIOD_DAYS
 * days) or else from `?month=YYYY-MM` as calendarMonth reads it. `from` and `to` are the instants (to exclusive) for
 * timestamp columns; `refused` says a custom period was asked for but was not valid, so the page can say why it shows
 * the month instead.
 */
export function salesPeriod(query: { month?: Raw; from?: Raw; to?: Raw }, now = new Date(), zone = BUSINESS_ZONE) {
  const first = plainDate(query.from);
  const last = plainDate(query.to);
  const asked = Boolean(one(query.from) || one(query.to));
  if (first && last && last.index >= first.index && last.index - first.index < MAX_PERIOD_DAYS) {
    return {
      month: null,
      firstDate: first.text,
      lastDate: last.text,
      from: zonedInstant(zone, first.year, first.month, first.day).toISOString(),
      to: zonedInstant(zone, last.year, last.month, last.day + 1).toISOString(),
      prev: null,
      next: null,
      refused: false,
    };
  }
  const month = calendarMonth(query.month, now, zone);
  return { month: month.key, firstDate: month.firstDate, lastDate: month.lastDate, from: month.from, to: month.to, prev: month.prev, next: month.next, refused: asked };
}

/** How the margin report groups the sold items. */
export const MARGIN_GROUPS = ["booking", "supplier", "seller", "month"] as const;
export type MarginGroup = (typeof MARGIN_GROUPS)[number];

/** The grouping `?by=` asks for, by booking unless it names another. */
export const marginGroup = (value: string | string[] | undefined): MarginGroup => MARGIN_GROUPS.find((group) => group === one(value)) ?? "booking";

/** Whose statement of account: the two kinds of party the company keeps balances with. */
export const isStatementParty = (value: string): value is "customer" | "supplier" => value === "customer" || value === "supplier";

/** The asked currency when it is one of the choices, else the first choice; null when there is none. */
export const chosenCurrency = (value: string | string[] | undefined, choices: readonly string[]) =>
  choices.find((code) => code === one(value)) ?? choices[0] ?? null;

/** One Cairo day from `?date=YYYY-MM-DD`, or today when absent or not a day, with its neighbours (null past 2000 to 2100). */
export function businessDay(value: Raw, now = new Date(), zone = BUSINESS_ZONE) {
  const asked = plainDate(value);
  const date = asked?.text ?? zonedDay(now.toISOString(), zone);
  const near = (days: number) => plainDate(new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10))?.text ?? null;
  return { date, prev: near(-1), next: near(1), refused: Boolean(one(value)) && !asked };
}

/** How many days the agenda shows; the first is its default (staff_agenda reads at most 62). */
export const AGENDA_SPANS = [7, 14, 30] as const;

/** The agenda's days from `?day=` (a Cairo date, today when missing or refused) and `?days=`; `until` is included. */
export function agendaPeriod(query: { day?: Raw; days?: Raw }, now = new Date()) {
  const { date: day, refused } = businessDay(query.day, now);
  const days = AGENDA_SPANS.find((n) => String(n) === one(query.days)) ?? AGENDA_SPANS[0];
  const move = (n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const near = (n: number) => plainDate(move(n))?.text ?? null;
  return { day, days, until: move(days - 1), prev: near(-days), next: near(days), refused };
}

/** The agenda's views and the staff_agenda kinds each shows. The checklist and the visa board read more than a kind. */
const AGENDA_KINDS = {
  all: null,
  tasks: ["task_due", "ticketing_deadline", "hotel_option_deadline", "hotel_cancellation_deadline"],
  travel: ["booking_start", "booking_end", "flight_departure", "flight_return", "hotel_check_in", "hotel_check_out", "transfer"],
  checklist: ["booking_start"],
  money: ["payment_due", "quotation_expiry"],
  expiry: ["passport_expiry", "visa_expiry", "document_expiry"],
  birthdays: ["birthday"],
  visa: [],
} as const satisfies Record<string, readonly string[] | null>;
export type AgendaView = keyof typeof AGENDA_KINDS;
export const AGENDA_VIEWS = Object.keys(AGENDA_KINDS) as AgendaView[];
export const agendaView = (value: Raw): AgendaView => AGENDA_VIEWS.find((v) => v === one(value)) ?? "all";

/** Whether a view shows an entry: its kind, and for the checklist only a trip with a check still open. */
export function inAgendaView(view: AgendaView, entry: { kind: string; open_checks: number | null }) {
  const kinds: readonly string[] | null = AGENDA_KINDS[view];
  if (kinds && !kinds.includes(entry.kind)) return false;
  return view !== "checklist" || Number(entry.open_checks ?? 0) > 0;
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
/**
 * The quotation moves advance_quotation accepts, by current status; accepted and cancelled have none. Each move needs
 * the permission QUOTATION_MOVE_PERMISSION names, so the page offers only the moves the caller's keys allow, and the
 * database decides.
 */
export const QUOTATION_MOVES: Readonly<Record<string, readonly string[]>> = {
  draft: ["sent", "cancelled"],
  sent: ["accepted", "rejected", "expired", "cancelled"],
  rejected: ["draft"],
  expired: ["draft"],
};
export const QUOTATION_MOVE_PERMISSION: Readonly<Record<string, string>> = {
  "draft>sent": "SEND_QUOTATION",
  "draft>cancelled": "CREATE_QUOTATION",
  "sent>accepted": "ACCEPT_QUOTATION",
  "sent>rejected": "ACCEPT_QUOTATION",
  "sent>expired": "SEND_QUOTATION",
  "sent>cancelled": "SEND_QUOTATION",
  "rejected>draft": "CREATE_QUOTATION",
  "expired>draft": "CREATE_QUOTATION",
};
export const QUOTATION_STATUSES = ["draft", "sent", "accepted", "rejected", "expired", "cancelled"] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];
export function quotationStatus(value: Raw): QuotationStatus | null {
  const v = one(value);
  return (QUOTATION_STATUSES as readonly string[]).includes(v) ? (v as QuotationStatus) : null;
}
/**
 * The booking moves advance_booking accepts, by current status; completed and cancelled have none. Each move needs the
 * permission BOOKING_MOVE_PERMISSION names, so the page offers only the moves the caller's keys allow; a cancel needs a
 * reason, an issue while the customer owes needs one more permission, and the database decides.
 */
export const BOOKING_MOVES: Readonly<Record<string, readonly string[]>> = {
  draft: ["pending_approval", "cancelled"],
  pending_approval: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "cancelled"],
  in_progress: ["issued", "completed", "cancelled"],
  issued: ["completed", "void", "refunded", "reissue"],
  reissue: ["issued"],
  void: ["completed"],
  refunded: ["completed"],
};
export const BOOKING_MOVE_PERMISSION: Readonly<Record<string, string>> = {
  "draft>pending_approval": "CREATE_BOOKING",
  "draft>cancelled": "CREATE_BOOKING",
  "pending_approval>confirmed": "APPROVE_BOOKING",
  "pending_approval>cancelled": "CREATE_BOOKING",
  "confirmed>in_progress": "CREATE_BOOKING",
  "confirmed>cancelled": "CANCEL_BOOKING",
  "in_progress>issued": "ISSUE_BOOKING",
  "in_progress>completed": "CREATE_BOOKING",
  "in_progress>cancelled": "CANCEL_BOOKING",
  "issued>completed": "CREATE_BOOKING",
  "issued>void": "CANCEL_BOOKING",
  "issued>refunded": "REFUND_BOOKING",
  "issued>reissue": "REISSUE_BOOKING",
  "reissue>issued": "ISSUE_BOOKING",
  "void>completed": "CREATE_BOOKING",
  "refunded>completed": "CREATE_BOOKING",
};
export const BOOKING_STATUSES = ["draft", "pending_approval", "confirmed", "in_progress", "issued", "reissue", "void", "refunded", "completed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export function bookingStatus(value: Raw): BookingStatus | null {
  const v = one(value);
  return (BOOKING_STATUSES as readonly string[]).includes(v) ? (v as BookingStatus) : null;
}
/**
 * The service desk's moves, as app.status_transitions lists them for advance_service_request, advance_complaint and
 * advance_conversation, by current status. Every service request move needs RESOLVE_SERVICE_REQUEST and every complaint
 * move RESOLVE_COMPLAINT; a conversation move needs the key CONVERSATION_MOVE_PERMISSION names. The page offers only the
 * moves the caller's keys allow, and the database decides.
 */
export const SERVICE_REQUEST_MOVES: Readonly<Record<string, readonly string[]>> = {
  requested: ["in_progress"],
  in_progress: ["awaiting_customer", "awaiting_supplier", "resolved"],
  awaiting_customer: ["in_progress"],
  awaiting_supplier: ["in_progress"],
  resolved: ["closed"],
  closed: ["in_progress"],
};
export const SERVICE_REQUEST_STATUSES = ["requested", "in_progress", "awaiting_customer", "awaiting_supplier", "resolved", "closed"] as const;
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];
export function serviceRequestStatus(value: Raw): ServiceRequestStatus | null {
  const v = one(value);
  return (SERVICE_REQUEST_STATUSES as readonly string[]).includes(v) ? (v as ServiceRequestStatus) : null;
}
export const COMPLAINT_MOVES: Readonly<Record<string, readonly string[]>> = {
  new: ["acknowledged"],
  acknowledged: ["in_progress"],
  in_progress: ["awaiting_customer", "awaiting_supplier", "resolved"],
  awaiting_customer: ["in_progress"],
  awaiting_supplier: ["in_progress"],
  resolved: ["closed"],
  closed: ["in_progress"],
};
export const COMPLAINT_STATUSES = ["new", "acknowledged", "in_progress", "awaiting_customer", "awaiting_supplier", "resolved", "closed"] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export function complaintStatus(value: Raw): ComplaintStatus | null {
  const v = one(value);
  return (COMPLAINT_STATUSES as readonly string[]).includes(v) ? (v as ComplaintStatus) : null;
}
export const CONVERSATION_MOVES: Readonly<Record<string, readonly string[]>> = {
  open: ["assigned"],
  assigned: ["pending_customer", "pending_internal", "escalated", "closed"],
  pending_customer: ["assigned", "closed"],
  pending_internal: ["assigned"],
  escalated: ["assigned", "closed"],
  closed: ["open"],
};
export const CONVERSATION_MOVE_PERMISSION: Readonly<Record<string, string>> = {
  "open>assigned": "SEND_MESSAGE",
  "assigned>pending_customer": "SEND_MESSAGE",
  "assigned>pending_internal": "SEND_MESSAGE",
  "assigned>escalated": "ESCALATE_CONVERSATION",
  "assigned>closed": "CLOSE_CONVERSATION",
  "pending_customer>assigned": "SEND_MESSAGE",
  "pending_customer>closed": "CLOSE_CONVERSATION",
  "pending_internal>assigned": "SEND_MESSAGE",
  "escalated>assigned": "ESCALATE_CONVERSATION",
  "escalated>closed": "CLOSE_CONVERSATION",
  "closed>open": "CLOSE_CONVERSATION",
};
export const CONVERSATION_STATUSES = ["open", "assigned", "pending_customer", "pending_internal", "escalated", "closed"] as const;
export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];
export function conversationStatus(value: Raw): ConversationStatus | null {
  const v = one(value);
  return (CONVERSATION_STATUSES as readonly string[]).includes(v) ? (v as ConversationStatus) : null;
}
/** The invoice statuses (the invoice_status_code catalog); issue_invoice moves draft to issued, void_invoice any to voided. */
export const INVOICE_STATUSES = ["draft", "issued", "partially_paid", "overdue", "paid", "voided"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export function invoiceStatus(value: Raw): InvoiceStatus | null {
  const v = one(value);
  return (INVOICE_STATUSES as readonly string[]).includes(v) ? (v as InvoiceStatus) : null;
}
/** The statuses record_payment accepts a payment on. */
export const PAYABLE_INVOICE_STATUSES: readonly string[] = ["issued", "partially_paid", "overdue"];

/** An unpaid invoice whose due day has passed, still recorded as issued or partially paid. */
export const isPastDue = (invoice: { status_code: string; due_date: string | null }, now = new Date()) =>
  invoice.due_date !== null && invoice.status_code !== "overdue" && PAYABLE_INVOICE_STATUSES.includes(invoice.status_code) && invoice.due_date < zonedDay(now.toISOString());
/** A refund's moves, as advance_refund lists them; every move needs RECORD_REFUND and the database decides. */
export const REFUND_MOVES: Readonly<Record<string, readonly string[]>> = {
  requested: ["approved", "rejected", "cancelled"],
  approved: ["processing", "completed", "cancelled"],
  processing: ["completed", "cancelled"],
};
export const REFUND_STATUSES = ["requested", "approved", "processing", "completed", "rejected", "cancelled"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];
export function refundStatus(value: Raw): RefundStatus | null {
  const v = one(value);
  return (REFUND_STATUSES as readonly string[]).includes(v) ? (v as RefundStatus) : null;
}
/** The directions a message on a conversation is written in (the message_direction catalog). */
export const MESSAGE_DIRECTIONS = ["outbound", "inbound", "internal"] as const;
/** The supplier kinds the supplier list filters by (the supplier_type catalog); create_supplier refuses any other. */
export const SUPPLIER_TYPES = ["airline", "hotel", "embassy", "visa_provider", "travel_company", "freelancer", "internal_department", "general_supplier"] as const;
export type SupplierType = (typeof SUPPLIER_TYPES)[number];
export function supplierType(value: Raw): SupplierType | null {
  const v = one(value);
  return (SUPPLIER_TYPES as readonly string[]).includes(v) ? (v as SupplierType) : null;
}
/** The documents list: all active documents, or those expiring (or already expired) within 30, 60 or 90 days. */
export const DOCUMENT_VIEWS = ["all", "30", "60", "90"] as const;
export type DocumentView = (typeof DOCUMENT_VIEWS)[number];
export function documentView(value: Raw): DocumentView {
  const v = one(value);
  return (DOCUMENT_VIEWS as readonly string[]).includes(v) ? (v as DocumentView) : "all";
}
/** The records the upload form attaches a document to (a subset of upload_document's targets). */
export const DOCUMENT_TARGETS = ["booking", "booking_item", "passenger", "supplier"] as const;
export type DocumentTarget = (typeof DOCUMENT_TARGETS)[number];
export function documentTarget(value: Raw): DocumentTarget | null {
  const v = one(value);
  return (DOCUMENT_TARGETS as readonly string[]).includes(v) ? (v as DocumentTarget) : null;
}
/**
 * The document types each target takes, mirroring upload_document's placement rules (a passport only on a traveller;
 * a ticket, visa or hotel voucher only on a booking line). The database still refuses any other pairing.
 */
export const TYPES_BY_TARGET: Readonly<Record<DocumentTarget, readonly string[]>> = {
  booking: ["contract", "quotation", "invoice", "receipt", "other"],
  booking_item: ["ticket", "visa", "hotel_voucher", "other"],
  passenger: ["passport", "national_id", "medical_certificate", "photo", "other"],
  supplier: ["contract", "invoice", "receipt", "other"],
};
/** The item moves advance_booking_item accepts (UPDATE_BOOKING_ITEM_STATUS); a cancel needs a reason code. */
export const BOOKING_ITEM_MOVES: Readonly<Record<string, readonly string[]>> = {
  draft: ["pending", "completed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "completed", "cancelled", "no_show"],
  in_progress: ["completed", "cancelled", "no_show"],
};
/** The ad conversions a person records from a lead; bookings, payments and tickets will record their own. */
export const CONVERSION_TYPES = ["qualified_phone_call", "qualified_lead"] as const;

export const OPEN_TASK_STATUSES = ["open", "in_progress", "overdue"] as const;

/** The task type of someone asked to collect a customer's debt. */
export const COLLECT_TASK = "collect_payment";
/** The records a task may point at from this interface. */
export const TASK_RELATED = ["customer", "lead"] as const;
export type TaskRelated = (typeof TASK_RELATED)[number];

export const TASK_VIEWS = ["mine", "all", "done"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];
export function taskView(value: Raw): TaskView {
  const v = one(value);
  return (TASK_VIEWS as readonly string[]).includes(v) ? (v as TaskView) : "mine";
}

/** The notifications inbox view: every notification, or the unread ones only. */
export function notificationView(value: Raw): "all" | "unread" {
  return one(value) === "unread" ? "unread" : "all";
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

/**
 * The orders each list offers, the first being its default; any other value in the address bar reads as the default.
 * crm.ts maps each to a column order with a unique tiebreak, so pages never repeat or skip a row.
 */
export const SORTS = {
  customers: ["name", "recent", "newest"],
  leads: ["follow_up", "newest", "value"],
  quotations: ["newest", "value", "valid_until"],
  bookings: ["newest", "travel"],
  suppliers: ["name", "newest"],
  service_requests: ["newest", "updated"],
  complaints: ["newest", "updated"],
  conversations: ["updated", "newest"],
  invoices: ["newest", "due", "amount"],
  refunds: ["newest", "updated"],
  supplier_payments: ["newest", "amount"],
} as const;
export type SortedList = keyof typeof SORTS;
export type SortOf<L extends SortedList> = (typeof SORTS)[L][number];
export function sortOf<L extends SortedList>(list: L, value: Raw): SortOf<L> {
  const v = one(value);
  const allowed: readonly string[] = SORTS[list];
  return (allowed.includes(v) ? v : allowed[0]) as SortOf<L>;
}
/** A sort for a link's query: the default is left out, so it never shows in the address bar. */
export const sortQuery = <L extends SortedList>(list: L, sort: SortOf<L>) => (sort === SORTS[list][0] ? undefined : sort);

/** A link's query without its empty values, so a default filter never shows in the address bar. */
export function compactQuery(query: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])));
}

/** The twelve months, numbered, with their full names in the page's language. */
export function monthNames(locale: string) {
  const name = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: name.format(new Date(Date.UTC(2026, i, 1))) }));
}
