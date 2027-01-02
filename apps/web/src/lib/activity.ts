import { isUuid, plainDate } from "./crm-params";

/** The labels a sentence is built from: a translator, or the company-worded one. */
type Words = { (key: string): string; has(key: string): boolean };

/** The kinds of record the log can name, each with the page that shows one record of it; null when none does. */
export const RECORD_KINDS = {
  attribution_click: null,
  booking: "/app/bookings",
  booking_item: "/app/bookings",
  branch: null,
  catalog_value: null,
  company_asset: null,
  complaint: "/app/complaints",
  conversation: "/app/conversations",
  customer: "/app/customers",
  department: null,
  document: "/app/documents",
  document_retention_policy: null,
  exchange_rate: null,
  feature_group: null,
  financial_account: null,
  invoice: "/app/invoices",
  journal_entry: null,
  lead: "/app/leads",
  marketing_campaign: null,
  notification: null,
  offline_conversion: null,
  passenger: null,
  payment: null,
  payment_allocation: null,
  quotation: "/app/quotations",
  receipt: "/app/receipts",
  refund: "/app/refunds",
  service_request: "/app/service-requests",
  subscription: null,
  supplier: "/app/suppliers",
  task: null,
  tenant: null,
  tenant_feature: null,
  trusted_device: null,
  user: "/app/admin/users",
} as const satisfies Record<string, string | null>;

export type RecordKind = keyof typeof RECORD_KINDS;
export const isRecordKind = (kind: string): kind is RecordKind => Object.hasOwn(RECORD_KINDS, kind);

/** What the log is narrowed to. Days are the business's own; `before` is the entry a page of older ones starts under. */
export type LogFilter = { person?: string; event?: string; kind?: RecordKind; from?: string; to?: string; before?: number };

/** The filter an address asks for. A part that cannot be one is left out, so a mistyped address shows more, never an error. */
export function logFilter(query: Record<string, string | string[] | undefined>): LogFilter {
  const { person, event, kind, before } = query;
  return {
    person: typeof person === "string" && isUuid(person) ? person : undefined,
    event: typeof event === "string" && /^[a-z0-9_]{1,80}$/.test(event) ? event : undefined,
    kind: typeof kind === "string" && isRecordKind(kind) ? kind : undefined,
    from: plainDate(query.from)?.text,
    to: plainDate(query.to)?.text,
    before: typeof before === "string" && /^[1-9]\d{0,14}$/.test(before) ? Number(before) : undefined,
  };
}

/** The part of an entry its wording needs, as the events table and the log's own read both return it. */
export type Entry = { event_type_code: string; entity_type: string; previous_state: string | null; new_state: string | null; reason: string | null };

const STATUS_GROUPS: Record<string, string> = {
  lead: "leadStatus",
  quotation: "quotationStatus",
  booking: "bookingStatus",
  booking_item: "bookingItemStatus",
  service_request: "serviceRequestStatus",
  complaint: "complaintStatus",
  conversation: "conversationStatus",
  invoice: "invoiceStatus",
  refund: "refundStatus",
  task: "taskStatus",
};

/** The catalog a state change belongs to: approvals, then the entity's own status; null when none is known. */
export function stateGroup(e: Pick<Entry, "event_type_code" | "entity_type">) {
  if (e.event_type_code.startsWith("finance_approval_") || e.event_type_code.startsWith("approval_")) return "approvalStatus";
  return Object.hasOwn(STATUS_GROUPS, e.entity_type) ? STATUS_GROUPS[e.entity_type] : null;
}

/** A state in the reader's language, or null when it has no label (a raw code or an id is never shown). */
export function stateLabel(t: Words, group: string | null, code: string | null) {
  return group && code && t.has(`${group}.${code}`) ? t(`${group}.${code}`) : null;
}

type Dictionaries = { crm: Words; log: Words; settings: Words };

/**
 * What an entry changed, from and to, in words. Most events name their change themselves, so one end alone says nothing
 * new and is left out; a role given or taken and a list choice are told by that one end.
 */
export function changeOf(e: Entry, { crm, log, settings }: Dictionaries): { from: string | null; to: string | null } {
  if (e.event_type_code === "list_value_changed") {
    // The database writes its own mark after the name of a choice that is no longer offered.
    const [from, to] = [e.previous_state, e.new_state].map((name) => name && name.replace(/ \(retired\)$/, ` (${log("notOffered")})`));
    return { from: from === to ? null : from, to };
  }
  if (e.event_type_code === "role_assigned" || e.event_type_code === "role_removed") {
    const [from, to] = [e.previous_state, e.new_state].map((code) => stateLabel(settings, "role", code));
    return from === to ? { from: null, to } : { from, to };
  }
  const [from, to] = [e.previous_state, e.new_state].map((code) => stateLabel(crm, stateGroup(e), code) ?? stateLabel(log, "state", code));
  return from && to && from !== to ? { from, to } : { from: null, to: null };
}

/**
 * The plain fields an event may show from its before and after. An event or a field not named here is never shown: a
 * payload can carry amounts the reader's other keys do not cover.
 */
const SHOWN_FIELDS: Record<string, readonly string[]> = {
  company_details_changed: ["name", "legal_name", "primary_phone", "primary_email", "default_currency_code"],
  branch_changed: ["name", "primary_phone", "address"],
  department_changed: ["name"],
  document_retention_policy_changed: ["retention_days"],
  branch_hours_changed: ["day_0", "day_1", "day_2", "day_3", "day_4", "day_5", "day_6"],
  holiday_changed: ["name", "holiday_date"],
};
export const showsFields = (type: string) => Object.hasOwn(SHOWN_FIELDS, type);

export type FieldChange = { field: string; from: string | null; to: string | null };

/** The fields an event changed, each with its value before and after; null where there was or is none. */
export function fieldChanges(type: string, previous: unknown, current: unknown): FieldChange[] {
  if (!showsFields(type)) return [];
  const read = (side: unknown, field: string) => {
    const value = side && typeof side === "object" && Object.hasOwn(side, field) ? (side as Record<string, unknown>)[field] : null;
    return typeof value === "number" || (typeof value === "string" && value) ? String(value) : null;
  };
  return SHOWN_FIELDS[type].map((field) => ({ field, from: read(previous, field), to: read(current, field) })).filter(({ from, to }) => from !== to);
}

/** The words a trigger writes for itself in place of a reason. */
const NOT_REASONS = new Set(["INSERT", "UPDATE", "DELETE"]);

/** Why it was done: a listed reason in the reader's language, or the person's own words. */
export function reasonOf(e: Entry, crm: Words) {
  if (!e.reason || NOT_REASONS.has(e.reason)) return null;
  const group = e.entity_type === "refund" ? "refundReason" : e.event_type_code.startsWith("user_branch_transfer_") ? "transferType" : "closureReason";
  return stateLabel(crm, group, e.reason) ?? e.reason;
}
