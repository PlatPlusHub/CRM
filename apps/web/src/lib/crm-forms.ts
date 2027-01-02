/**
 * Parsing for the CRM write forms (FE-3). Every field is untrusted text from the browser, so each one is reduced here to
 * a bounded, well-shaped value before it reaches a database call. The bounds are input hygiene only: what a lead or an
 * interaction may hold, who may write it and whether a code exists are decided by the database (create_lead,
 * record_lead_interaction, RLS), never here. No database access; unit-tested in crm-forms.test.ts.
 */

import {
  BOOKING_ITEM_MOVES,
  BOOKING_MOVES,
  CAMPAIGN_MOVES,
  COMPLAINT_MOVES,
  CONVERSATION_MOVES,
  CONVERSION_TYPES,
  type DocumentTarget,
  documentTarget,
  isUuid,
  MESSAGE_DIRECTIONS,
  QUOTATION_MOVES,
  REFUND_MOVES,
  SERVICE_REQUEST_MOVES,
  TASK_MOVES,
  TASK_RELATED,
  type TaskRelated,
  TYPES_BY_TARGET,
  zonedLocalToIso,
} from "./crm-params";
import { MAX_INSTALMENTS } from "./instalments";
import { type CompanyList, isCompanyList } from "./labels";
import { type DetailKind, isDetailKind, SERVICE_DETAILS } from "./service-details";

/**
 * What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, a record that
 * changed since the page showed it, a value another record already holds, no one eligible to take a lead, a company whose
 * currency is not set, or anything else.
 */
export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "seasonTaken" | "nameTaken" | "accountOff" | "onStatement" | "commissionPaid" | "rateLater" | "needsApproval" | "priceChanged" | "noFile" | "failed";

type Fields = { get(name: string): FormDataEntryValue | null };
type ListFields = { getAll(name: string): FormDataEntryValue[] };
export type Parsed<T> = { ok: true; value: T } | { ok: false };

/** A catalog code, as the catalog_values CHECK allows it (digits too: net_7, net_30). */
const CODE = /^[a-z0-9_]{1,40}$/;
const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
/** The decimals a currency has: two for a pound, three for a Kuwaiti dinar, none for a yen. The database holds the same. */
export const currencyDecimals = (currency: string) =>
  CURRENCY.test(currency) ? (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2) : 2;
/** The money of an account or an expense, in the currency's own steps, for a field's `pattern` and for the check here. */
export const amountPattern = (currency: string) => {
  const decimals = currencyDecimals(currency);
  return decimals ? `\\d{1,12}(\\.\\d{1,${decimals}})?` : "\\d{1,12}";
};
const amountOf = (currency: string) => new RegExp(`^${amountPattern(currency)}$`);
/** Control characters other than tab and line breaks; a single-line field refuses line breaks as well. */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LINE_BREAK = /[\r\n]/;

const text = (fields: Fields, name: string) => {
  const value = fields.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/** A single-line text: null when empty, undefined when it breaks a bound. */
function line(fields: Fields, name: string, max: number) {
  const value = text(fields, name);
  if (!value) return null;
  return value.length <= max && !CONTROL.test(value) && !LINE_BREAK.test(value) ? value : undefined;
}

function code(fields: Fields, name: string) {
  const value = text(fields, name);
  if (!value) return null;
  return CODE.test(value) ? value : undefined;
}

function uuid(fields: Fields, name: string) {
  const value = text(fields, name);
  if (!value) return null;
  return isUuid(value) ? value.toLowerCase() : undefined;
}

export type LeadInput = {
  key: string;
  branchId: string;
  departmentId: string;
  title: string;
  leadSourceCode: string;
  serviceTypeCode: string | null;
  priorityCode: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  expectedValue: number | null;
};

/** The department select carries "branch|department", so the database checks that the pair belongs together. */
export function parseLeadForm(fields: Fields): Parsed<LeadInput> {
  const key = uuid(fields, "idempotencyKey");
  const [branchId, departmentId, ...rest] = text(fields, "placement").split("|");
  const title = line(fields, "title", 200);
  const leadSourceCode = code(fields, "leadSource");
  const serviceTypeCode = code(fields, "serviceType");
  const priorityCode = code(fields, "priority");
  const customerId = uuid(fields, "customerId");
  const customerName = line(fields, "customerName", 200);
  const customerPhone = line(fields, "customerPhone", 40);
  const amount = text(fields, "expectedValue");
  if (!key || rest.length > 0 || !branchId || !departmentId || !isUuid(branchId) || !isUuid(departmentId)) return { ok: false };
  if (!title || !leadSourceCode || serviceTypeCode === undefined || priorityCode === undefined) return { ok: false };
  if (customerId === undefined || customerName === undefined || customerPhone === undefined) return { ok: false };
  // A logged call (the "Log a call" form) always keeps the caller's number, unless the lead is for a known customer.
  if (flag(fields, "call") && !customerId && !customerPhone) return { ok: false };
  if (amount && !AMOUNT.test(amount)) return { ok: false };
  return {
    ok: true,
    value: {
      key,
      branchId: branchId.toLowerCase(),
      departmentId: departmentId.toLowerCase(),
      title,
      leadSourceCode,
      serviceTypeCode,
      priorityCode,
      customerId,
      customerName,
      customerPhone,
      expectedValue: amount ? Number(amount) : null,
    },
  };
}

export type InteractionInput = { key: string; leadId: string; typeCode: string; summary: string | null };

export function parseInteractionForm(fields: Fields): Parsed<InteractionInput> {
  const key = uuid(fields, "idempotencyKey");
  const leadId = uuid(fields, "leadId");
  const typeCode = code(fields, "interactionType");
  const summary = text(fields, "summary");
  if (!key || !leadId || !typeCode) return { ok: false };
  if (summary.length > 2000 || CONTROL.test(summary)) return { ok: false };
  return { ok: true, value: { key, leadId, typeCode, summary: summary || null } };
}

/** A short reason a person may give for a lead move; the database stores it on the event. */
function reason(fields: Fields) {
  const value = text(fields, "reason");
  return value.length <= 500 && !CONTROL.test(value) ? { ok: true as const, value: value || null } : { ok: false as const };
}

/**
 * A lead move: one step forward, or a closure with its reason code. `from` is the status the page showed, so the action
 * can tell a lead someone else moved meanwhile (stale) from a request this lead already holds (a replay).
 */
export type MoveInput = { leadId: string; from: string; to: string; closureReasonCode: string | null; reason: string | null };

export function parseMoveForm(fields: Fields): Parsed<MoveInput> {
  const leadId = uuid(fields, "leadId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const closureReasonCode = code(fields, "closureReason");
  const why = reason(fields);
  if (!leadId || !from || !to || closureReasonCode === undefined || !why.ok) return { ok: false };
  return { ok: true, value: { leadId, from, to, closureReasonCode, reason: why.value } };
}

export type ConvertInput = { leadId: string; reason: string | null };

export function parseConvertForm(fields: Fields): Parsed<ConvertInput> {
  const leadId = uuid(fields, "leadId");
  const why = reason(fields);
  if (!leadId || !why.ok) return { ok: false };
  return { ok: true, value: { leadId, reason: why.value } };
}

/**
 * An assignment: `current` is the handler the page showed (empty when none), which picks assign or reassign. Taking a
 * lead from its handler needs a reason (FE-4d): the database keeps the reason optional, so this rule is the app's own.
 */
export type AssignInput = { leadId: string; current: string | null; assigneeId: string; reason: string | null };

export function parseAssignForm(fields: Fields): Parsed<AssignInput> {
  const leadId = uuid(fields, "leadId");
  const current = uuid(fields, "current");
  const assigneeId = uuid(fields, "assignee");
  const why = reason(fields);
  if (!leadId || current === undefined || !assigneeId || !why.ok || (current && !why.value)) return { ok: false };
  return { ok: true, value: { leadId, current, assigneeId, reason: why.value } };
}

/** The most records one send touches: one page of the inbox. */
export const BATCH_MAX = 25;

/** The ticked rows (`row`) of a bulk form, each `id|what the page showed of it`; null when none, too many or malformed. */
function tickedRows(fields: ListFields, size: number) {
  const rows = new Map<string, string[]>();
  for (const value of fields.getAll("row")) {
    const parts = typeof value === "string" ? value.trim().toLowerCase().split("|") : [];
    if (parts.length !== size || !isUuid(parts[0])) return null;
    rows.set(parts[0], parts);
  }
  return rows.size > 0 && rows.size <= BATCH_MAX ? [...rows.values()] : null;
}

/**
 * Several leads handed to one person. Each ticked row is `lead|handler the page showed` (empty when none), so every lead
 * keeps parseAssignForm's rule: taking one from its handler needs a reason.
 */
export function parseBulkAssignForm(fields: Fields & ListFields): Parsed<AssignInput[]> {
  const rows = tickedRows(fields, 2);
  const assigneeId = uuid(fields, "assignee");
  const why = reason(fields);
  if (!rows || !assigneeId || !why.ok) return { ok: false };
  if (rows.some(([, current]) => current && (!isUuid(current) || !why.value))) return { ok: false };
  return { ok: true, value: rows.map(([leadId, current]) => ({ leadId, current: current || null, assigneeId, reason: why.value })) };
}

/**
 * A round-robin distribution (assign_lead_round_robin, once per lead): the new, unassigned leads the inbox showed. Every
 * id must be well formed; repeats collapse; none or more than a page is refused.
 */
export function parseDistributeForm(fields: ListFields): Parsed<string[]> {
  const values = fields.getAll("leadId").map((v) => (typeof v === "string" ? v.trim().toLowerCase() : ""));
  const ids = [...new Set(values)];
  if (ids.length === 0 || ids.length > BATCH_MAX || !ids.every(isUuid)) return { ok: false };
  return { ok: true, value: ids };
}

/**
 * A customer merge (merge_customer_identity): the source is archived into the target, which keeps its leads and history.
 * It cannot be undone, so it needs a reason and an explicit confirmation; the database checks the tenant and the state.
 */
export type MergeInput = { sourceId: string; targetId: string; reason: string };

export function parseMergeForm(fields: Fields): Parsed<MergeInput> {
  const sourceId = uuid(fields, "sourceId");
  const targetId = uuid(fields, "targetId");
  const why = reason(fields);
  if (!sourceId || !targetId || sourceId === targetId || !why.ok || !why.value || !flag(fields, "confirm")) return { ok: false };
  return { ok: true, value: { sourceId, targetId, reason: why.value } };
}

/**
 * The marketing writes (create_marketing_campaign, create_offline_conversion) take no idempotency key. Their forms carry
 * `since`, the time the page rendered, instead: a write that finds an event this caller already recorded since then with
 * the same values is a replay (a double submit, a retry after a lost reply) and writes nothing. A missing, malformed,
 * future or day-old `since` turns the check off, so the write goes through as before. The task and customer writes take
 * a key from their form instead (see `key` below), which the database claims once per caller.
 */
const DAY = 24 * 60 * 60 * 1000;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;

export function replaySince(fields: Fields, now = Date.now()) {
  const value = text(fields, "since");
  if (!ISO.test(value)) return null;
  const at = Date.parse(value);
  return Number.isFinite(at) && at <= now && now - at <= DAY ? new Date(at).toISOString() : null;
}

function flag(fields: Fields, name: string) {
  return text(fields, name) === "on";
}

/**
 * The idempotency key a form carries (made by its page with crypto.randomUUID). The database claims it once per caller,
 * so a resend of the same form returns the row the first send made. A form without a valid key does not write.
 */
function key(fields: Fields) {
  return uuid(fields, "idempotencyKey");
}

export type CustomerInput = {
  typeCode: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  preferredContactCode: string | null;
  marketingOptIn: boolean;
  allowDuplicate: boolean;
  key: string;
};

export function parseCustomerForm(fields: Fields): Parsed<CustomerInput> {
  const idempotencyKey = key(fields);
  const typeCode = code(fields, "customerType");
  const fullName = line(fields, "fullName", 200);
  const phone = line(fields, "primaryPhone", 40);
  const email = line(fields, "primaryEmail", 254);
  const whatsapp = line(fields, "whatsapp", 40);
  const preferredContactCode = code(fields, "preferredContact");
  if (!idempotencyKey || !typeCode || !fullName || phone === undefined || email === undefined || whatsapp === undefined || preferredContactCode === undefined) {
    return { ok: false };
  }
  return {
    ok: true,
    value: {
      typeCode,
      fullName,
      phone,
      email,
      whatsapp,
      preferredContactCode,
      marketingOptIn: flag(fields, "marketingOptIn"),
      allowDuplicate: flag(fields, "allowDuplicate"),
      key: idempotencyKey,
    },
  };
}

export type ContactInput = { customerId: string; typeCode: string; value: string; isPrimary: boolean };

export function parseContactForm(fields: Fields): Parsed<ContactInput> {
  const customerId = uuid(fields, "customerId");
  const typeCode = code(fields, "contactType");
  const value = line(fields, "contactValue", 254);
  if (!customerId || !typeCode || !value) return { ok: false };
  return { ok: true, value: { customerId, typeCode, value, isPrimary: flag(fields, "isPrimary") } };
}

export type NoteInput = { customerId: string; text: string; isPinned: boolean; isConfidential: boolean; key: string };

export function parseNoteForm(fields: Fields): Parsed<NoteInput> {
  const idempotencyKey = key(fields);
  const customerId = uuid(fields, "customerId");
  const note = text(fields, "noteText");
  if (!idempotencyKey || !customerId || !note || note.length > 2000 || CONTROL.test(note)) return { ok: false };
  return {
    ok: true,
    value: { customerId, text: note, isPinned: flag(fields, "isPinned"), isConfidential: flag(fields, "isConfidential"), key: idempotencyKey },
  };
}

export type ConsentInput = { customerId: string; purposeCode: string; statusCode: string; channelCode: string; evidence: string | null; key: string };

export function parseConsentForm(fields: Fields): Parsed<ConsentInput> {
  const idempotencyKey = key(fields);
  const customerId = uuid(fields, "customerId");
  const purposeCode = code(fields, "purpose");
  const statusCode = code(fields, "consentStatus");
  const channelCode = code(fields, "consentChannel");
  const evidence = text(fields, "evidence");
  if (!idempotencyKey || !customerId || !purposeCode || !statusCode || !channelCode) return { ok: false };
  if (evidence.length > 500 || CONTROL.test(evidence)) return { ok: false };
  return { ok: true, value: { customerId, purposeCode, statusCode, channelCode, evidence: evidence || null, key: idempotencyKey } };
}

/**
 * Where a task write returns: the tasks list (with its view), or the lead or customer page the form sits on. Anything
 * else falls back to the list, so the field can never send the browser to a foreign or arbitrary path.
 */
const BACK = /^\/app\/(?:tasks(?:\?view=(?:mine|all|done))?|(?:leads|customers)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export function backPath(fields: Fields) {
  const value = text(fields, "back").toLowerCase();
  return BACK.test(value) ? value : "/app/tasks";
}

export type TaskInput = {
  title: string;
  typeCode: string;
  priorityCode: string | null;
  description: string | null;
  dueAt: string | null;
  ownerId: string | null;
  relatedType: TaskRelated | null;
  relatedId: string | null;
  key: string;
  back: string;
};

/**
 * A new task (create_task). The due time arrives from a datetime-local input and is read as Cairo wall-clock time,
 * whatever the browser's zone. The record link comes in pairs: both a type the UI offers and an id, or neither.
 */
export function parseTaskForm(fields: Fields): Parsed<TaskInput> {
  const idempotencyKey = key(fields);
  const title = line(fields, "title", 200);
  const typeCode = code(fields, "taskType");
  const priorityCode = code(fields, "priority");
  const description = text(fields, "description");
  const due = text(fields, "dueAt");
  const dueAt = due ? zonedLocalToIso(due) : null;
  const ownerId = uuid(fields, "owner");
  const type = text(fields, "relatedType");
  const relatedId = uuid(fields, "relatedId");
  if (!idempotencyKey || !title || !typeCode || priorityCode === undefined || ownerId === undefined || relatedId === undefined) return { ok: false };
  if (description.length > 2000 || CONTROL.test(description) || (due && !dueAt)) return { ok: false };
  const relatedType = (TASK_RELATED as readonly string[]).includes(type) ? (type as TaskRelated) : null;
  if ((type !== "" && !relatedType) || (relatedType === null) !== (relatedId === null)) return { ok: false };
  return {
    ok: true,
    value: { title, typeCode, priorityCode, description: description || null, dueAt, ownerId, relatedType, relatedId, key: idempotencyKey, back: backPath(fields) },
  };
}

/** A task move (advance_task): `from` is the status the page showed; a move the table does not list is refused here. */
export type TaskMoveInput = { taskId: string; from: string; to: string; reason: string | null; back: string };

export function parseTaskMoveForm(fields: Fields): Parsed<TaskMoveInput> {
  const taskId = uuid(fields, "taskId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  if (!taskId || !from || !to || !why.ok || !TASK_MOVES[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { taskId, from, to, reason: why.value, back: backPath(fields) } };
}

/** A task handed to another person (assign_task): `current` is the owner the page showed. */
export type TaskAssignInput = { taskId: string; current: string; ownerId: string; reason: string | null; back: string };

export function parseTaskAssignForm(fields: Fields): Parsed<TaskAssignInput> {
  const taskId = uuid(fields, "taskId");
  const current = uuid(fields, "current");
  const ownerId = uuid(fields, "owner");
  const why = reason(fields);
  if (!taskId || !current || !ownerId || !why.ok) return { ok: false };
  return { ok: true, value: { taskId, current, ownerId, reason: why.value, back: backPath(fields) } };
}

/**
 * Several tasks completed, cancelled or handed over at once. Each ticked row is `task|status|owner` as the page showed
 * them; `do` is `status:<code>` or `owner:<person>`. Every task keeps the rules its own form has.
 */
export type BulkTaskInput = Omit<TaskMoveInput, "back"> | Omit<TaskAssignInput, "back">;

export function parseBulkTaskForm(fields: Fields & ListFields): Parsed<BulkTaskInput[]> {
  const rows = tickedRows(fields, 3);
  const [what, target = ""] = text(fields, "do").split(":");
  const why = reason(fields);
  if (!rows || !why.ok) return { ok: false };
  if (what === "status" && rows.every(([, from]) => Object.hasOwn(TASK_MOVES, from) && TASK_MOVES[from].includes(target))) {
    return { ok: true, value: rows.map(([taskId, from]) => ({ taskId, from, to: target, reason: why.value })) };
  }
  if (what === "owner" && isUuid(target) && rows.every(([, , current]) => isUuid(current))) {
    return { ok: true, value: rows.map(([taskId, , current]) => ({ taskId, current, ownerId: target.toLowerCase(), reason: why.value })) };
  }
  return { ok: false };
}

/** Notifications marked read: one (`id`) or every unread one of the caller's; `view` is the inbox view to return to. */
export type NotificationReadInput = { id: string | null; view: "all" | "unread" };

export function parseNotificationReadForm(fields: Fields): Parsed<NotificationReadInput> {
  const id = uuid(fields, "id");
  if (id === undefined) return { ok: false };
  return { ok: true, value: { id, view: text(fields, "view") === "unread" ? "unread" : "all" } };
}

/**
 * A marketing campaign (create_marketing_campaign). The external id is the ad platform's own campaign id; the start
 * time, when given, is Cairo wall-clock time. The database refuses an empty name and an external id already recorded.
 */
export type CampaignInput = { name: string; platformCode: string; externalId: string | null; startedAt: string | null; since: string | null };

export function parseCampaignForm(fields: Fields, now = Date.now()): Parsed<CampaignInput> {
  const name = line(fields, "campaignName", 200);
  const platformCode = code(fields, "platform");
  const externalId = line(fields, "externalId", 100);
  const started = text(fields, "startedAt");
  const startedAt = started ? zonedLocalToIso(started) : null;
  if (!name || !platformCode || externalId === undefined || (started && !startedAt)) return { ok: false };
  return { ok: true, value: { name, platformCode, externalId, startedAt, since: replaySince(fields, now) } };
}

/** A campaign move (advance_marketing_campaign): `from` is the status the page showed. */
export type CampaignMoveInput = { campaignId: string; from: string; to: string; reason: string | null };

export function parseCampaignMoveForm(fields: Fields): Parsed<CampaignMoveInput> {
  const campaignId = uuid(fields, "campaignId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  if (!campaignId || !from || !to || !why.ok || !CAMPAIGN_MOVES[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { campaignId, from, to, reason: why.value } };
}

/**
 * A lead's ad conversion (record_offline_conversion): a qualified call or lead, with an optional campaign, value and
 * time. The currency and the ad click are not taken from the browser: the action reads them from the tenant and the
 * lead. A time in the future is refused; a few minutes of clock difference are allowed.
 */
export type ConversionInput = { leadId: string; typeCode: string; campaignId: string | null; value: number | null; conversionAt: string | null; since: string | null };

export function parseConversionForm(fields: Fields, now = Date.now()): Parsed<ConversionInput> {
  const leadId = uuid(fields, "leadId");
  const typeCode = code(fields, "conversionType");
  const campaignId = uuid(fields, "campaign");
  const amount = text(fields, "conversionValue");
  const at = text(fields, "conversionAt");
  const conversionAt = at ? zonedLocalToIso(at) : null;
  if (!leadId || !typeCode || !(CONVERSION_TYPES as readonly string[]).includes(typeCode) || campaignId === undefined) return { ok: false };
  if ((amount && !AMOUNT.test(amount)) || (at && !conversionAt) || (conversionAt && Date.parse(conversionAt) > now + 5 * 60 * 1000)) return { ok: false };
  return { ok: true, value: { leadId, typeCode, campaignId, value: amount ? Number(amount) : null, conversionAt, since: replaySince(fields, now) } };
}

/**
 * A new quotation (create_quotation) for a customer, optionally from one of their leads. The currency is not taken from
 * the browser: the action reads the company's. The validity date, when given, ends at 23:59 Cairo time on that day; the
 * number is left to the database. `from` names the quotation whose lines the form copies.
 */
/** `currency` is the one the page showed, for the prices of a copy. */
export type QuotationInput = { customerId: string; leadId: string | null; validUntil: string | null; from: string | null; currency: string; key: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (day: string) => DATE.test(day) && zonedLocalToIso(`${day}T12:00`) !== null;

export function parseQuotationForm(fields: Fields): Parsed<QuotationInput> {
  const idempotencyKey = key(fields);
  const customerId = uuid(fields, "customerId");
  const leadId = uuid(fields, "leadId");
  const from = uuid(fields, "from");
  const day = text(fields, "validUntil");
  const validUntil = DATE.test(day) ? zonedLocalToIso(`${day}T23:59`) : null;
  if (!idempotencyKey || !customerId || leadId === undefined || from === undefined || (day && !validUntil)) return { ok: false };
  return { ok: true, value: { customerId, leadId, validUntil, from, currency: text(fields, "currency"), key: idempotencyKey } };
}

/** A sent quotation's later last day (renew_quotation), as the close of that day in Cairo; the database refuses a past or earlier one. */
export function parseQuotationRenewalForm(fields: Fields): Parsed<{ quotationId: string; validUntil: string }> {
  const quotationId = uuid(fields, "quotationId");
  const day = text(fields, "validUntil");
  const validUntil = DATE.test(day) ? zonedLocalToIso(`${day}T23:59`) : null;
  return quotationId && validUntil ? { ok: true, value: { quotationId, validUntil } } : { ok: false };
}

/** A quotation line (add_quotation_item): a service, a quantity above zero, a unit price of zero or more, and a Hajj or Umrah line's category. */
export type QuotationItemInput = { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; category: string | null; since: string | null };

/** The services a price cap can be set for; the database checks the cap on every line. */
export const PILGRIMAGE_SERVICES = ["hajj", "umrah"] as const;
export const isPilgrimage = (service: string) => PILGRIMAGE_SERVICES.some((s) => s === service);

const QUANTITY = /^\d{1,6}(\.\d{1,2})?$/;

export function parseQuotationItemForm(fields: Fields, now = Date.now()): Parsed<QuotationItemInput> {
  const quotationId = uuid(fields, "quotationId");
  const serviceTypeCode = code(fields, "serviceType");
  const quantity = text(fields, "quantity") || "1";
  const price = text(fields, "unitPrice");
  const description = line(fields, "description", 500);
  const category = code(fields, "category");
  if (!quotationId || !serviceTypeCode || category === undefined || description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
  return { ok: true, value: { quotationId, serviceTypeCode, quantity: Number(quantity), unitPrice: Number(price), description, category: isPilgrimage(serviceTypeCode) ? category : null, since: replaySince(fields, now) } };
}

/** A draft quotation's line corrected in place, or taken off, which the database reads as quantity zero (correct_quotation_item). */
export function parseQuotationLineForm(fields: Fields): Parsed<{ itemId: string; quantity: number; unitPrice: number; description: string | null }> {
  const itemId = uuid(fields, "itemId");
  if (itemId && text(fields, "do") === "remove") return { ok: true, value: { itemId, quantity: 0, unitPrice: 0, description: null } };
  const quantity = text(fields, "quantity");
  const price = text(fields, "unitPrice");
  const description = line(fields, "description", 500);
  if (!itemId || description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
  return { ok: true, value: { itemId, quantity: Number(quantity), unitPrice: Number(price), description } };
}

/**
 * The lines a new quotation copies from another (copy_quotation): the ticked ones, each with the quantity, price and
 * description as typed. The service and the category are not read here: the database takes them from the source line.
 */
export type CopiedLine = { item_id: string; quantity: number; unit_price: number; description: string | null };

export function parseCopiedLines(fields: Fields & ListFields): Parsed<CopiedLine[]> {
  const lines: CopiedLine[] = [];
  for (const id of fields.getAll("use")) {
    if (typeof id !== "string" || !isUuid(id)) return { ok: false };
    const quantity = text(fields, `quantity-${id}`);
    const price = text(fields, `unitPrice-${id}`);
    const description = line(fields, `description-${id}`, 500);
    if (description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
    lines.push({ item_id: id, quantity: Number(quantity), unit_price: Number(price), description });
  }
  return lines.length ? { ok: true, value: lines } : { ok: false };
}

/** A quotation move (advance_quotation): `from` is the status the page showed. */
export type QuotationMoveInput = { quotationId: string; from: string; to: string; reason: string | null };

export function parseQuotationMoveForm(fields: Fields): Parsed<QuotationMoveInput> {
  const quotationId = uuid(fields, "quotationId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  if (!quotationId || !from || !to || !why.ok || !QUOTATION_MOVES[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { quotationId, from, to, reason: why.value } };
}

/** The text fields a refused form shows again, so React's reset after an action never loses what was typed. */
/** Two letters for a country, three for a currency: the database's catalogs decide whether the code exists. */
const COUNTRY = /^[A-Z]{2}$/;
const CURRENCY = /^[A-Z]{3}$/;
const PASSPORT = /^[A-Z0-9]{5,20}$/;

/** A day field: null when empty, undefined when it is not a calendar day. */
function day(fields: Fields, name: string) {
  const value = text(fields, name);
  if (!value) return null;
  if (!DATE.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : undefined;
}

/** A branch and department pair from a place select ("branch|department"). */
function placement(fields: Fields) {
  const [branchId = "", departmentId = "", ...rest] = text(fields, "placement").split("|");
  if (rest.length || !isUuid(branchId) || !isUuid(departmentId)) return null;
  return { branchId: branchId.toLowerCase(), departmentId: departmentId.toLowerCase() };
}

/** A trip link's last day (create_trip_link); empty leaves it to the database: the trip's last day, or 30 days. Stopping sends only the booking. */
export function parseTripLinkForm(fields: Fields): Parsed<{ bookingId: string; endsOn: string | null }> {
  const bookingId = uuid(fields, "bookingId");
  const endsOn = day(fields, "endsOn");
  return bookingId && endsOn !== undefined ? { ok: true, value: { bookingId, endsOn } } : { ok: false };
}

/**
 * A new booking (create_booking): for a customer, from an accepted quotation, a ready lead or neither. The page always
 * names the customer; the database checks it against the quotation's. Trip days are optional, and an end before the
 * start is refused here as a typing slip.
 */
export type BookingInput = {
  customerId: string;
  quotationId: string | null;
  leadId: string | null;
  branchId: string;
  departmentId: string;
  title: string;
  travelStart: string | null;
  travelEnd: string | null;
  countryCode: string | null;
  city: string | null;
  since: string | null;
};

export function parseBookingForm(fields: Fields, now = Date.now()): Parsed<BookingInput> {
  const customerId = uuid(fields, "customerId");
  const quotationId = uuid(fields, "quotationId");
  const leadId = uuid(fields, "leadId");
  const place = placement(fields);
  const title = line(fields, "title", 200);
  const travelStart = day(fields, "travelStart");
  const travelEnd = day(fields, "travelEnd");
  const country = text(fields, "country");
  const city = line(fields, "city", 100);
  if (!customerId || quotationId === undefined || leadId === undefined || !place || !title) return { ok: false };
  if (travelStart === undefined || travelEnd === undefined || city === undefined || (country && !COUNTRY.test(country))) return { ok: false };
  if (travelStart && travelEnd && travelEnd < travelStart) return { ok: false };
  return {
    ok: true,
    value: { customerId, quotationId, leadId, ...place, title, travelStart, travelEnd, countryCode: country || null, city, since: replaySince(fields, now) },
  };
}

/** A booking move (advance_booking): `from` is the status the page showed; a cancel's reason is the database's to demand. */
export type BookingMoveInput = { bookingId: string; from: string; to: string; reason: string | null };

export function parseBookingMoveForm(fields: Fields): Parsed<BookingMoveInput> {
  const bookingId = uuid(fields, "bookingId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  if (!bookingId || !from || !to || !why.ok || !BOOKING_MOVES[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { bookingId, from, to, reason: why.value } };
}

/** A booking item (create_booking_item): a service, its cost and selling amounts in one currency, an optional supplier. */
export type BookingItemInput = {
  bookingId: string;
  serviceTypeCode: string;
  currencyCode: string;
  costAmount: number;
  sellingAmount: number;
  supplierId: string | null;
  financeApproval: boolean;
  since: string | null;
};

export function parseBookingItemForm(fields: Fields, now = Date.now()): Parsed<BookingItemInput> {
  const bookingId = uuid(fields, "bookingId");
  const serviceTypeCode = code(fields, "serviceType");
  const currencyCode = text(fields, "currency");
  const cost = text(fields, "costAmount") || "0";
  const selling = text(fields, "sellingAmount") || "0";
  const supplierId = uuid(fields, "supplier");
  if (!bookingId || !serviceTypeCode || !CURRENCY.test(currencyCode) || !AMOUNT.test(cost) || !AMOUNT.test(selling) || supplierId === undefined) return { ok: false };
  return {
    ok: true,
    value: {
      bookingId,
      serviceTypeCode,
      currencyCode,
      costAmount: Number(cost),
      sellingAmount: Number(selling),
      supplierId,
      financeApproval: flag(fields, "financeApproval"),
      since: replaySince(fields, now),
    },
  };
}

/** Fill a booking with its accepted quotation's lines (add_quotation_lines_to_booking): all of them, or the ticked ones where the page asked. */
export function parseQuotationLinesForm(fields: Fields & ListFields): Parsed<{ bookingId: string; lines: string[] | null }> {
  const bookingId = uuid(fields, "bookingId");
  if (!bookingId) return { ok: false };
  if (text(fields, "choose") !== "1") return { ok: true, value: { bookingId, lines: null } };
  const lines = fields.getAll("line").filter((id): id is string => typeof id === "string" && isUuid(id));
  return lines.length && lines.length === fields.getAll("line").length ? { ok: true, value: { bookingId, lines } } : { ok: false };
}

type ItemCostInput = { bookingId: string; itemId: string; change: { cost_amount?: number; supplier_id?: string } };

/**
 * A booked service's cost and supplier. Only what the person changed is sent, so saving a supplier never puts back
 * a cost that a colleague corrected after this page was opened.
 */
export function parseItemCostForm(fields: Fields): Parsed<ItemCostInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const cost = text(fields, "costAmount");
  const costWas = text(fields, "costWas");
  const supplierId = uuid(fields, "supplier");
  if (!bookingId || !itemId || supplierId === undefined || (cost && !AMOUNT.test(cost)) || (!cost && costWas)) return { ok: false };
  const change: ItemCostInput["change"] = {};
  if (cost && (!costWas || Number(cost) !== Number(costWas))) change.cost_amount = Number(cost);
  if (supplierId && supplierId !== text(fields, "supplierWas")) change.supplier_id = supplierId;
  return { ok: true, value: { bookingId, itemId, change } };
}

/** An item move (advance_booking_item): a cancel carries the database's cancellation reason code. */
export type BookingItemMoveInput = { bookingId: string; itemId: string; from: string; to: string; reason: string | null; cancellationCode: string | null };

export function parseBookingItemMoveForm(fields: Fields): Parsed<BookingItemMoveInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  const cancellationCode = code(fields, "cancellationReason");
  if (!bookingId || !itemId || !from || !to || !why.ok || cancellationCode === undefined || !BOOKING_ITEM_MOVES[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { bookingId, itemId, from, to, reason: why.value, cancellationCode: to === "cancelled" ? cancellationCode : null } };
}

/**
 * A traveller on a booking item: one of the customer's passengers already on file, or a new one (create_passenger)
 * named here; either way linked to the item (link_passenger_to_booking_item).
 */
export type PassengerInput = {
  bookingId: string;
  itemId: string;
  customerId: string;
  passengerId: string | null;
  firstName: string | null;
  familyName: string | null;
  typeCode: string | null;
  birthDate: string | null;
  nationality: string | null;
  passportNumber: string | null;
  passportExpiry: string | null;
  since: string | null;
};

export function parsePassengerForm(fields: Fields, now = Date.now()): Parsed<PassengerInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const customerId = uuid(fields, "customerId");
  const passengerId = uuid(fields, "passengerId");
  const firstName = line(fields, "firstName", 100);
  const familyName = line(fields, "familyName", 100);
  const typeCode = code(fields, "passengerType");
  const birthDate = day(fields, "birthDate");
  const nationality = text(fields, "nationality");
  const passport = text(fields, "passportNumber").toUpperCase().replace(/\s+/g, "");
  const passportExpiry = day(fields, "passportExpiry");
  if (!bookingId || !itemId || !customerId || passengerId === undefined || firstName === undefined || familyName === undefined || typeCode === undefined) return { ok: false };
  if (birthDate === undefined || passportExpiry === undefined || (nationality && !COUNTRY.test(nationality)) || (passport && !PASSPORT.test(passport))) return { ok: false };
  // A new traveller needs both names; one on file needs nothing more.
  if (!passengerId && (!firstName || !familyName)) return { ok: false };
  return {
    ok: true,
    value: {
      bookingId,
      itemId,
      customerId,
      passengerId,
      firstName,
      familyName,
      typeCode,
      birthDate,
      nationality: nationality || null,
      passportNumber: passport || null,
      passportExpiry,
      since: replaySince(fields, now),
    },
  };
}

/**
 * A new supplier (create_supplier). The credit limit is optional and in the company currency, which the action reads
 * itself rather than from the browser; the database refuses a name another active supplier holds (case-insensitive).
 */
export type SupplierInput = { name: string; typeCode: string; phone: string | null; email: string | null; paymentTermCode: string | null; creditLimit: number | null; since: string | null };

export function parseSupplierForm(fields: Fields, now = Date.now()): Parsed<SupplierInput> {
  const name = line(fields, "supplierName", 200);
  const typeCode = code(fields, "supplierType");
  const phone = line(fields, "phone", 40);
  const email = line(fields, "email", 254);
  const paymentTermCode = code(fields, "paymentTerm");
  const amount = text(fields, "creditLimit");
  if (!name || !typeCode || phone === undefined || email === undefined || paymentTermCode === undefined || (amount && !AMOUNT.test(amount))) return { ok: false };
  return { ok: true, value: { name, typeCode, phone, email, paymentTermCode, creditLimit: amount ? Number(amount) : null, since: replaySince(fields, now) } };
}

/**
 * A document upload (upload_document). The target and its type pairing are checked against TYPES_BY_TARGET; the
 * expiry is a calendar day kept as the end of that day in UTC. The file itself is checked by documentFile.
 */
export type DocumentInput = {
  targetType: DocumentTarget;
  targetId: string;
  typeCode: string;
  title: string;
  expiresAt: string | null;
  isConfidential: boolean;
  key: string;
};

export function parseDocumentForm(fields: Fields): Parsed<DocumentInput> {
  const idempotencyKey = key(fields);
  const targetType = documentTarget(text(fields, "targetType"));
  const targetId = uuid(fields, "targetId");
  const typeCode = code(fields, "documentType");
  const title = line(fields, "title", 200);
  const expires = day(fields, "expiresOn");
  if (!idempotencyKey || !targetType || !targetId || !typeCode || !TYPES_BY_TARGET[targetType].includes(typeCode) || !title || expires === undefined) return { ok: false };
  return {
    ok: true,
    value: { targetType, targetId, typeCode, title, expiresAt: expires ? `${expires}T23:59:59Z` : null, isConfidential: flag(fields, "confidential"), key: idempotencyKey },
  };
}

/** The documents bucket's own limits: 10 MiB and these file kinds, each with the one media type it may carry. */
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
const DOCUMENT_MEDIA: Readonly<Record<string, string>> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const DOCUMENT_ACCEPT = Object.keys(DOCUMENT_MEDIA).map((ext) => `.${ext}`).join(",");

export type DocumentFile = { fileName: string; fileTypeCode: string; size: number; contentType: string };

/** What a form says about the file its browser will send to storage: the file itself never passes through the app. */
export function declaredFile(fields: Fields) {
  const size = text(fields, "fileSize");
  return { name: text(fields, "fileName"), type: text(fields, "fileType"), size: /^\d{1,9}$/.test(size) ? Number(size) : 0 };
}

/**
 * The file a form names: non-empty, at most 10 MiB, a known extension and the media type that extension implies. The
 * bucket applies the same size and media types to the file that arrives.
 */
export function documentFile(value: { name: string; type: string; size: number }): DocumentFile | null {
  const fileName = value.name.trim();
  const ext = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase() : "";
  const contentType = DOCUMENT_MEDIA[ext];
  if (!contentType || value.type !== contentType || value.size <= 0 || value.size > DOCUMENT_MAX_BYTES) return null;
  if (fileName.length > 200 || CONTROL.test(fileName) || LINE_BREAK.test(fileName) || /[/\\]/.test(fileName)) return null;
  return { fileName, fileTypeCode: ext, size: value.size, contentType };
}

/** A reason the database requires: present, at most 500 characters, no control characters. */
function required(fields: Fields) {
  const why = reason(fields);
  return why.ok && why.value ? why.value : null;
}

/** A new version of a document (add_document_version); the file is checked by documentFile. */
export type VersionInput = { documentId: string; key: string };

export function parseVersionForm(fields: Fields): Parsed<VersionInput> {
  const idempotencyKey = key(fields);
  const documentId = uuid(fields, "documentId");
  if (!idempotencyKey || !documentId) return { ok: false };
  return { ok: true, value: { documentId, key: idempotencyKey } };
}

/** Archiving a document (archive_document), which always needs its reason. */
export type ArchiveInput = { documentId: string; reason: string };

export function parseArchiveForm(fields: Fields): Parsed<ArchiveInput> {
  const documentId = uuid(fields, "documentId");
  const why = required(fields);
  if (!documentId || !why) return { ok: false };
  return { ok: true, value: { documentId, reason: why } };
}

/** Placing or releasing a document's legal hold (set_document_legal_hold): the wanted state and its reason. */
export type HoldInput = { documentId: string; active: boolean; reason: string };

export function parseHoldForm(fields: Fields): Parsed<HoldInput> {
  const documentId = uuid(fields, "documentId");
  const active = text(fields, "active");
  const why = required(fields);
  if (!documentId || (active !== "true" && active !== "false") || !why) return { ok: false };
  return { ok: true, value: { documentId, active: active === "true", reason: why } };
}

/** Reassigning a booked service (reassign_booking_item): at least one new owner and a reason; an empty owner keeps the current one. */
export type ReassignInput = { bookingId: string; itemId: string; ownerId: string | null; salesOwnerId: string | null; operationalOwnerId: string | null; reason: string };

export function parseReassignForm(fields: Fields): Parsed<ReassignInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const ownerId = uuid(fields, "owner");
  const salesOwnerId = uuid(fields, "salesOwner");
  const operationalOwnerId = uuid(fields, "operationalOwner");
  const why = required(fields);
  if (!bookingId || !itemId || ownerId === undefined || salesOwnerId === undefined || operationalOwnerId === undefined || !why) return { ok: false };
  if (!ownerId && !salesOwnerId && !operationalOwnerId) return { ok: false };
  return { ok: true, value: { bookingId, itemId, ownerId, salesOwnerId, operationalOwnerId, reason: why } };
}

/** Correcting a manifest entry (correct_passenger_manifest): the entry, the passenger it should name and a reason. */
export type ManifestInput = { bookingId: string; itemId: string; linkId: string; passengerId: string; reason: string };

export function parseManifestForm(fields: Fields): Parsed<ManifestInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const linkId = uuid(fields, "linkId");
  const passengerId = uuid(fields, "passengerId");
  const why = required(fields);
  if (!bookingId || !itemId || !linkId || !passengerId || !why) return { ok: false };
  return { ok: true, value: { bookingId, itemId, linkId, passengerId, reason: why } };
}

/** Linking an internal provider unit to a booked service (link_internal_supplier); the reason is optional. */
export type InternalLinkInput = { bookingId: string; itemId: string; branchId: string; departmentId: string; reason: string | null; since: string | null };

export function parseInternalLinkForm(fields: Fields, now = Date.now()): Parsed<InternalLinkInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const place = placement(fields);
  const why = reason(fields);
  if (!bookingId || !itemId || !place || !why.ok) return { ok: false };
  return { ok: true, value: { bookingId, itemId, ...place, reason: why.value, since: replaySince(fields, now) } };
}

/** Asking finance to approve a booked service (request_finance_approval); the reason is optional. */
export type FinanceRequestInput = { bookingId: string; itemId: string; reason: string | null };

export function parseFinanceRequestForm(fields: Fields): Parsed<FinanceRequestInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const why = reason(fields);
  if (!bookingId || !itemId || !why.ok) return { ok: false };
  return { ok: true, value: { bookingId, itemId, reason: why.value } };
}

/** The decisions review_finance_approval takes on a pending request. */
const FINANCE_DECISIONS = ["approved", "rejected", "cancelled"] as const;
type FinanceDecision = (typeof FINANCE_DECISIONS)[number];

export type FinanceReviewInput = { bookingId: string; approvalId: string; decision: FinanceDecision; reason: string | null; seen: string };

/** What a finance approval was looking at: the price, the cost (when the reader may see it) and the currency. */
export function priceSeen(item: { selling_amount: number | string; cost_amount: number | string | null; currency_code: string }) {
  return [Number(item.selling_amount).toFixed(2), item.cost_amount === null ? "-" : Number(item.cost_amount).toFixed(2), item.currency_code].join("/");
}

/** Whether a waiting finance request was made at another price than the service has now. An old request that stored no price tells nothing. */
export function priceMoved(
  item: { selling_amount: number | string; currency_code: string },
  request: { requested_selling_amount: number | string | null; requested_currency_code: string | null },
) {
  if (request.requested_selling_amount === null || request.requested_currency_code === null) return false;
  return Number(request.requested_selling_amount).toFixed(2) !== Number(item.selling_amount).toFixed(2) || request.requested_currency_code !== item.currency_code;
}

export function parseFinanceReviewForm(fields: Fields): Parsed<FinanceReviewInput> {
  const bookingId = uuid(fields, "bookingId");
  const approvalId = uuid(fields, "approvalId");
  const decision = FINANCE_DECISIONS.find((d) => d === text(fields, "decision"));
  const why = reason(fields);
  if (!bookingId || !approvalId || !decision || !why.ok) return { ok: false };
  return { ok: true, value: { bookingId, approvalId, decision, reason: why.value, seen: text(fields, "seen") } };
}

/** Withdrawing a finance approval requirement (withdraw_finance_approval), which always needs its reason. */
export type FinanceWithdrawInput = { bookingId: string; itemId: string; reason: string };

export function parseFinanceWithdrawForm(fields: Fields): Parsed<FinanceWithdrawInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const why = required(fields);
  if (!bookingId || !itemId || !why) return { ok: false };
  return { ok: true, value: { bookingId, itemId, reason: why } };
}

/** A multi-line text: null when empty, undefined when it breaks a bound. */
function block(fields: Fields, name: string, max: number) {
  const value = text(fields, name);
  if (!value) return null;
  return value.length <= max && !CONTROL.test(value) ? value : undefined;
}

/**
 * A service request (create_service_request) or a complaint (create_complaint): a customer, a title, its type or
 * category, an optional severity (the database defaults it to normal), a description and the booking it is about. The
 * branch it is filed under is the caller's own, which the database reads; whether the codes exist is its to decide too.
 */
export type CaseInput = {
  customerId: string;
  title: string;
  kindCode: string;
  severityCode: string | null;
  description: string | null;
  bookingId: string | null;
  since: string | null;
};

function parseCase(fields: Fields, now: number): Parsed<CaseInput> {
  const customerId = uuid(fields, "customerId");
  const title = line(fields, "title", 200);
  const kindCode = code(fields, "kind");
  const severityCode = code(fields, "severity");
  const description = block(fields, "description", 4000);
  const bookingId = uuid(fields, "bookingId");
  if (!customerId || !title || !kindCode || severityCode === undefined || description === undefined || bookingId === undefined) return { ok: false };
  return { ok: true, value: { customerId, title, kindCode, severityCode, description, bookingId, since: replaySince(fields, now) } };
}

export const parseServiceRequestForm = (fields: Fields, now = Date.now()) => parseCase(fields, now);
export const parseComplaintForm = (fields: Fields, now = Date.now()) => parseCase(fields, now);

/** A conversation (start_conversation) on a channel, with a customer when the caller knows who is writing. */
export type ConversationInput = { channelCode: string; customerId: string | null; since: string | null };

export function parseConversationForm(fields: Fields, now = Date.now()): Parsed<ConversationInput> {
  const channelCode = code(fields, "channel");
  const customerId = uuid(fields, "customerId");
  if (!channelCode || customerId === undefined) return { ok: false };
  return { ok: true, value: { channelCode, customerId, since: replaySince(fields, now) } };
}

/**
 * A message on a conversation (send_conversation_message). The sender's kind follows the direction: what came in came
 * from the customer, what goes out or stays internal is the signed-in user's, whom the database records as the sender.
 */
export type MessageInput = { conversationId: string; direction: (typeof MESSAGE_DIRECTIONS)[number]; senderType: "customer" | "user"; body: string; since: string | null };

export const MESSAGE_MAX = 4000;

export function parseMessageForm(fields: Fields, now = Date.now()): Parsed<MessageInput> {
  const conversationId = uuid(fields, "conversationId");
  const direction = MESSAGE_DIRECTIONS.find((d) => d === text(fields, "direction"));
  const body = block(fields, "body", MESSAGE_MAX);
  if (!conversationId || !direction || !body) return { ok: false };
  return { ok: true, value: { conversationId, direction, senderType: direction === "inbound" ? "customer" : "user", body, since: replaySince(fields, now) } };
}

/** A service desk move (advance_service_request, advance_complaint, advance_conversation): `from` is the status shown. */
export type DeskMoveInput = { id: string; from: string; to: string; reason: string | null };

function parseDeskMove(fields: Fields, moves: Readonly<Record<string, readonly string[]>>): Parsed<DeskMoveInput> {
  const id = uuid(fields, "id");
  const from = code(fields, "from");
  const to = code(fields, "to");
  const why = reason(fields);
  if (!id || !from || !to || !why.ok || !moves[from]?.includes(to)) return { ok: false };
  return { ok: true, value: { id, from, to, reason: why.value } };
}

export const parseServiceRequestMoveForm = (fields: Fields) => parseDeskMove(fields, SERVICE_REQUEST_MOVES);
export const parseComplaintMoveForm = (fields: Fields) => parseDeskMove(fields, COMPLAINT_MOVES);
export const parseConversationMoveForm = (fields: Fields) => parseDeskMove(fields, CONVERSATION_MOVES);

/**
 * A money amount the finance functions take: above zero, two decimals at most. The currency is never the browser's: the
 * action reads the company's (as quotations do), and a payment on an invoice is in the invoice's currency.
 */
function money(fields: Fields, name: string, shape = AMOUNT) {
  const value = text(fields, name);
  return shape.test(value) && Number(value) > 0 ? Number(value) : undefined;
}

/** A payment time from a datetime-local input, read as Cairo wall-clock time; never in the future. */
function paidAt(fields: Fields, now: number) {
  const value = text(fields, "paidAt");
  if (!value) return null;
  const at = zonedLocalToIso(value);
  return at && Date.parse(at) <= now + 5 * 60 * 1000 ? at : undefined;
}

/**
 * A new invoice (create_invoice) for a customer, optionally for one of their bookings. The number and the draft status
 * are the database's; the due day, when given, is not before the invoice day.
 */
export type InvoiceInput = { customerId: string; bookingId: string | null; totalAmount: number; invoiceDate: string | null; dueDate: string | null; key: string };

export function parseInvoiceForm(fields: Fields): Parsed<InvoiceInput> {
  const idempotencyKey = key(fields);
  const customerId = uuid(fields, "customerId");
  const bookingId = uuid(fields, "bookingId");
  const totalAmount = money(fields, "totalAmount");
  const invoiceDate = day(fields, "invoiceDate");
  const dueDate = day(fields, "dueDate");
  if (!idempotencyKey || !customerId || bookingId === undefined || totalAmount === undefined || invoiceDate === undefined || dueDate === undefined) return { ok: false };
  if (invoiceDate && dueDate && dueDate < invoiceDate) return { ok: false };
  return { ok: true, value: { customerId, bookingId, totalAmount, invoiceDate, dueDate, key: idempotencyKey } };
}

/** Issuing a draft invoice (issue_invoice) or voiding one (void_invoice); a void always carries its reason. */
export type InvoiceMoveInput = { invoiceId: string; from: string; to: "issued" | "voided"; reason: string | null };

export function parseInvoiceMoveForm(fields: Fields): Parsed<InvoiceMoveInput> {
  const invoiceId = uuid(fields, "invoiceId");
  const from = code(fields, "from");
  const to = text(fields, "to");
  const why = reason(fields);
  if (!invoiceId || !from || !why.ok || (to !== "issued" && to !== "voided")) return { ok: false };
  if (to === "issued" ? from !== "draft" : from === "voided" || !why.value) return { ok: false };
  return { ok: true, value: { invoiceId, from, to, reason: why.value } };
}

/** A customer payment on an invoice (record_payment); the database checks it against what is still owed. */
export type PaymentInput = AccountUse & { invoiceId: string; amount: number; methodCode: string; paidAt: string | null; reference: string | null; key: string };

export function parsePaymentForm(fields: Fields, now = Date.now()): Parsed<PaymentInput> {
  const idempotencyKey = key(fields);
  const invoiceId = uuid(fields, "invoiceId");
  const amount = money(fields, "amount");
  const methodCode = code(fields, "method");
  const at = paidAt(fields, now);
  const reference = line(fields, "reference", 100);
  const use = accountUse(fields);
  if (!idempotencyKey || !invoiceId || amount === undefined || !methodCode || at === undefined || reference === undefined || !use) return { ok: false };
  return { ok: true, value: { invoiceId, amount, methodCode, paidAt: at, reference, key: idempotencyKey, ...use } };
}

/** A receipt for a payment (issue_receipt): one per payment, numbered by the database. */
export function parseReceiptForm(fields: Fields): Parsed<{ paymentId: string; invoiceId: string | null }> {
  const paymentId = uuid(fields, "paymentId");
  const invoiceId = uuid(fields, "invoiceId");
  if (!paymentId || invoiceId === undefined) return { ok: false };
  return { ok: true, value: { paymentId, invoiceId } };
}

/** A refund to a customer (record_refund), optionally against a booking or the payment it returns. */
export type RefundInput = { customerId: string; amount: number; reasonCode: string; bookingId: string | null; originalPaymentId: string | null; key: string };

export function parseRefundForm(fields: Fields): Parsed<RefundInput> {
  const idempotencyKey = key(fields);
  const customerId = uuid(fields, "customerId");
  const amount = money(fields, "amount");
  const reasonCode = code(fields, "refundReason");
  const bookingId = uuid(fields, "bookingId");
  const originalPaymentId = uuid(fields, "originalPaymentId");
  if (!idempotencyKey || !customerId || amount === undefined || !reasonCode || bookingId === undefined || originalPaymentId === undefined) return { ok: false };
  return { ok: true, value: { customerId, amount, reasonCode, bookingId, originalPaymentId, key: idempotencyKey } };
}

/** A refund's move, on the refund as it was last saved when the page showed it. Only the one that pays it out names the account the money left. */
export function parseRefundMoveForm(fields: Fields): Parsed<DeskMoveInput & AccountUse & { seen: string; held: string }> {
  const move = parseDeskMove(fields, REFUND_MOVES);
  const use = accountUse(fields);
  const seen = text(fields, "seen");
  const held = text(fields, "held");
  if (!move.ok || !use || !seen || !held) return { ok: false };
  return { ok: true, value: { ...move.value, seen, held, ...(move.value.to === "completed" ? use : { accountId: null, rateId: null }) } };
}

/** A payment to a supplier (record_supplier_payment), optionally for one booking. */
export type SupplierPaymentInput = AccountUse & { supplierId: string; amount: number; methodCode: string; bookingId: string | null; paidAt: string | null; reference: string | null; key: string };

export function parseSupplierPaymentForm(fields: Fields, now = Date.now()): Parsed<SupplierPaymentInput> {
  const idempotencyKey = key(fields);
  const supplierId = uuid(fields, "supplierId");
  const amount = money(fields, "amount");
  const methodCode = code(fields, "method");
  const bookingId = uuid(fields, "bookingId");
  const at = paidAt(fields, now);
  const reference = line(fields, "reference", 100);
  const use = accountUse(fields);
  if (!idempotencyKey || !supplierId || amount === undefined || !methodCode || bookingId === undefined || at === undefined || reference === undefined || !use) return { ok: false };
  return { ok: true, value: { supplierId, amount, methodCode, bookingId, paidAt: at, reference, key: idempotencyKey, ...use } };
}

/**
 * FE-9 company admin. A new staff member (create_tenant_user) is an invitation: no sign-in is linked, and the person
 * claims it after signing up with this email and verifying it (activate_membership). Auth keeps emails in lower case and
 * the claim binds the two, so the address is kept in lower case too.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRANSFER_TYPES = ["temporary", "permanent"] as const;

export type UserInput = { fullName: string; email: string; phone: string | null; since: string | null };

export function parseUserForm(fields: Fields, now = Date.now()): Parsed<UserInput> {
  const fullName = line(fields, "fullName", 200);
  const email = line(fields, "email", 254)?.toLowerCase();
  const phone = line(fields, "phone", 40);
  if (!fullName || !email || !EMAIL.test(email) || phone === undefined) return { ok: false };
  return { ok: true, value: { fullName, email, phone, since: replaySince(fields, now) } };
}

/**
 * Where a role holds (assign_user_role): the whole company, one branch or one department, sent as one select value
 * ("tenant", "branch:<id>", "department:<id>"). Platform scope belongs to the platform operator, never to a company.
 */
type RoleScope = { type: "tenant" } | { type: "branch"; branchId: string } | { type: "department"; departmentId: string };

function roleScope(value: string): RoleScope | null {
  if (value === "tenant") return { type: "tenant" };
  const [type, id = "", ...rest] = value.split(":");
  const lower = id.toLowerCase();
  if (rest.length > 0 || !isUuid(lower)) return null;
  if (type === "branch") return { type, branchId: lower };
  if (type === "department") return { type, departmentId: lower };
  return null;
}

export type RoleAssignInput = { userId: string; roleCode: string; scope: RoleScope; since: string | null };

export function parseRoleAssignForm(fields: Fields, now = Date.now()): Parsed<RoleAssignInput> {
  const userId = uuid(fields, "userId");
  const roleCode = code(fields, "role");
  const scope = roleScope(text(fields, "scope"));
  if (!userId || !roleCode || !scope) return { ok: false };
  return { ok: true, value: { userId, roleCode, scope, since: replaySince(fields, now) } };
}

/** Ending one role assignment (revoke_user_role): it stays on record, inactive, with its end time. */
export type RoleRevokeInput = { userId: string; assignmentId: string };

export function parseRoleRevokeForm(fields: Fields): Parsed<RoleRevokeInput> {
  const userId = uuid(fields, "userId");
  const assignmentId = uuid(fields, "assignmentId");
  if (!userId || !assignmentId) return { ok: false };
  return { ok: true, value: { userId, assignmentId } };
}

/** Features to switch on and to switch off, each named once. */
export type FeatureChanges = { on: string[]; off: string[] };
const FEATURE_CHANGES_MAX = 1000;

/** Ticks the page changed, each "KEY:on" or "KEY:off"; null when one is malformed or a key is asked for both ways. */
function featureChanges(values: readonly string[]): FeatureChanges | null {
  const wanted = new Map<string, string>();
  for (const value of values) {
    const [, key, state] = /^([A-Z][A-Z0-9_]{1,63}):(on|off)$/.exec(value) ?? [];
    if (!key || !state || (wanted.get(key) ?? state) !== state) return null;
    wanted.set(key, state);
  }
  const all = (state: string) => [...wanted].flatMap(([key, s]) => (s === state ? [key] : []));
  return { on: all("on"), off: all("off") };
}

const changeValues = (fields: ListFields) => fields.getAll("change").map((v) => (typeof v === "string" ? v.trim() : ""));

/** The company's own switches that changed. */
export function parseFeatureChanges(fields: ListFields): Parsed<FeatureChanges> {
  const values = changeValues(fields);
  const value = values.length > 0 && values.length <= FEATURE_CHANGES_MAX ? featureChanges(values) : null;
  return value ? { ok: true, value } : { ok: false };
}

/** The changed ticks of one or more members, each "<member id>:KEY:on|off", gathered per member. */
export function parseMemberFeatureChanges(fields: ListFields): Parsed<(FeatureChanges & { userId: string })[]> {
  const values = changeValues(fields);
  if (values.length === 0 || values.length > FEATURE_CHANGES_MAX) return { ok: false };
  const perMember = new Map<string, string[]>();
  for (const value of values) {
    const at = value.indexOf(":");
    const userId = value.slice(0, Math.max(at, 0));
    if (!isUuid(userId)) return { ok: false };
    perMember.set(userId, [...(perMember.get(userId) ?? []), value.slice(at + 1)]);
  }
  const members: (FeatureChanges & { userId: string })[] = [];
  for (const [userId, own] of perMember) {
    const changes = featureChanges(own);
    if (!changes) return { ok: false };
    members.push({ userId, ...changes });
  }
  return { ok: true, value: members };
}

const GROUP_CODE = /^[A-Za-z][\w-]{0,59}$/;

/** A group's code from a hidden field, or null when it is not one. */
export function parseGroupCode(fields: Fields) {
  const code = text(fields, "code");
  return code && GROUP_CODE.test(code) ? code : null;
}

/**
 * A feature group: its name and place, and the features ticked into or out of it. `shown` is the translated name of a
 * built-in group the company never renamed: sent back unchanged it stays translated (name null).
 */
export type FeatureGroupInput = FeatureChanges & { name: string | null; sortOrder: number };
export function parseFeatureGroupForm(fields: Fields & ListFields): Parsed<FeatureGroupInput> {
  const name = text(fields, "name");
  const shown = text(fields, "shown");
  const sortOrder = whole(fields, "sortOrder", 0, 1000);
  const values = changeValues(fields);
  const changes = values.length <= FEATURE_CHANGES_MAX ? featureChanges(values) : null;
  if ((!name && !shown) || (name && name.length > 60) || sortOrder === undefined || !changes) return { ok: false };
  return { ok: true, value: { name: name && name !== shown ? name : null, sortOrder: sortOrder ?? 0, ...changes } };
}

/**
 * One choice of a company list (save_list_value); no code adds one. A choice still under its translated name (`shown`)
 * is sent back with the name the database holds (`label`), and a cleared name goes back to the original.
 */
export type ListValueInput = { list: CompanyList; code: string | null; label: string; sortOrder: number; isActive: boolean };
export function parseListValueForm(fields: Fields): Parsed<ListValueInput> {
  const list = text(fields, "list");
  const value = code(fields, "code");
  const name = line(fields, "name", 80);
  const sortOrder = whole(fields, "sortOrder", 0, 10000);
  if (!list || !isCompanyList(list) || value === undefined || name === undefined || sortOrder === undefined) return { ok: false };
  const label = name === null ? line(fields, "original", 80) : name === text(fields, "shown") ? line(fields, "label", 80) : name;
  if (!label) return { ok: false };
  return { ok: true, value: { list, code: value, label, sortOrder: sortOrder ?? 0, isActive: flag(fields, "isActive") } };
}

/**
 * A placement in a branch (assign_user_branch), optionally in one of its departments: one select value, "<branch id>"
 * or "<branch id>|<department id>" as in the lead form, so a department is always offered under its own branch. The
 * database refuses a department of another branch and a second open primary placement.
 */
export type BranchAssignInput = { userId: string; branchId: string; departmentId: string | null; isPrimary: boolean; transferTypeCode: string | null; since: string | null };

export function parseBranchAssignForm(fields: Fields, now = Date.now()): Parsed<BranchAssignInput> {
  const userId = uuid(fields, "userId");
  const [branch = "", department, ...rest] = text(fields, "place").toLowerCase().split("|");
  const transfer = text(fields, "transferType");
  const transferTypeCode = transfer ? (TRANSFER_TYPES.find((t) => t === transfer) ?? undefined) : null;
  if (!userId || rest.length > 0 || !isUuid(branch) || (department !== undefined && !isUuid(department)) || transferTypeCode === undefined) return { ok: false };
  return { ok: true, value: { userId, branchId: branch, departmentId: department ?? null, isPrimary: flag(fields, "primary"), transferTypeCode, since: replaySince(fields, now) } };
}

/** A new branch (create_branch); the slug is unique in the company and names the branch in links and reports. */
export type BranchInput = { name: string; slug: string; phone: string | null; address: string | null; since: string | null };

export function parseBranchForm(fields: Fields, now = Date.now()): Parsed<BranchInput> {
  const name = line(fields, "branchName", 200);
  const slug = text(fields, "slug").toLowerCase();
  const phone = line(fields, "phone", 40);
  const address = line(fields, "address", 500);
  if (!name || slug.length > 60 || !SLUG.test(slug) || phone === undefined || address === undefined) return { ok: false };
  return { ok: true, value: { name, slug, phone, address, since: replaySince(fields, now) } };
}

/** A new department in a branch (create_department); its type is a catalog code the database checks. */
export type DepartmentInput = { branchId: string; typeCode: string; name: string; since: string | null };

export function parseDepartmentForm(fields: Fields, now = Date.now()): Parsed<DepartmentInput> {
  const branchId = uuid(fields, "branchId");
  const typeCode = code(fields, "departmentType");
  const name = line(fields, "departmentName", 200);
  if (!branchId || !typeCode || !name) return { ok: false };
  return { ok: true, value: { branchId, typeCode, name, since: replaySince(fields, now) } };
}

/**
 * A member's own details (update_tenant_user). The database keeps the old phone when the new one is blank, so a blank
 * phone here means "leave it", never "clear it"; the form says so.
 */
export type MemberEditInput = { userId: string; fullName: string; phone: string };

export function parseMemberEditForm(fields: Fields): Parsed<MemberEditInput> {
  const userId = uuid(fields, "userId");
  const fullName = line(fields, "fullName", 200);
  const phone = line(fields, "phone", 40);
  if (!userId || !fullName || phone === undefined) return { ok: false };
  return { ok: true, value: { userId, fullName, phone: phone ?? "" } };
}

/** A member's open work handed to one colleague (hand_over_work); the database asks for the reason too. */
export type HandoverInput = { userId: string; toUserId: string; reason: string };

export function parseHandoverForm(fields: Fields): Parsed<HandoverInput> {
  const userId = uuid(fields, "userId");
  const toUserId = uuid(fields, "toUserId");
  const why = reason(fields);
  if (!userId || !toUserId || toUserId === userId || !why.ok || !why.value) return { ok: false };
  return { ok: true, value: { userId, toUserId, reason: why.value } };
}

/** One account-control request (userSecurity), with the note a suspension may carry; the database stores it on the event. */
const SECURITY_ACTIONS = ["suspend", "unsuspend", "reset_password", "reset_mfa", "invite"] as const;
export type SecurityAction = (typeof SECURITY_ACTIONS)[number];
export type AccountSecurityInput = { userId: string; action: SecurityAction; reason: string | null };

export function parseAccountSecurityForm(fields: Fields): Parsed<AccountSecurityInput> {
  const userId = uuid(fields, "userId");
  const wanted = text(fields, "action");
  const action = SECURITY_ACTIONS.find((a) => a === wanted);
  const why = reason(fields);
  if (!userId || !action || !why.ok) return { ok: false };
  return { ok: true, value: { userId, action, reason: why.value } };
}

/** A branch's name, phone and address (update_branch); blank phone or address keeps what is there, as above. */
export type BranchEditInput = { branchId: string; name: string; phone: string; address: string };

export function parseBranchEditForm(fields: Fields): Parsed<BranchEditInput> {
  const branchId = uuid(fields, "branchId");
  const name = line(fields, "branchName", 200);
  const phone = line(fields, "phone", 40);
  const address = line(fields, "address", 500);
  if (!branchId || !name || phone === undefined || address === undefined) return { ok: false };
  return { ok: true, value: { branchId, name, phone: phone ?? "", address: address ?? "" } };
}

/**
 * The most periods the form reads for one day: one more than set_branch_hours takes for the whole week, so a longer set
 * is refused there and never cut short here.
 */
const DAY_PERIODS = 29;

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

/** The field name of one edge of one period: day 0 is Sunday, as in the database. */
export function hoursField(day: number, period: number, edge: "opens" | "closes") {
  return `d${day}p${period}${edge}`;
}

const WEEK = [0, 1, 2, 3, 4, 5, 6];

/** Every field of the opening hours form, so that a refused form comes back as it was typed. */
export const HOURS_FIELDS: readonly string[] = [
  "always",
  ...WEEK.flatMap((day) =>
    Array.from({ length: DAY_PERIODS }, (_, n) => [hoursField(day, n, "opens"), hoursField(day, n, "closes")]).flat(),
  ),
];

export type HoursPeriod = { day: number; opens: string; closes: string };

/**
 * A branch's opening hours (set_branch_hours replaces the whole set). No period means the clock always runs, so an
 * empty form is refused unless that is what was ticked: a cleared form must not start the clock at night.
 */
export function parseBranchHoursForm(fields: Fields): Parsed<{ branchId: string; periods: HoursPeriod[] }> {
  const branchId = uuid(fields, "branchId");
  if (!branchId) return { ok: false };
  if (text(fields, "always") === "on") return { ok: true, value: { branchId, periods: [] } };
  const periods: HoursPeriod[] = [];
  for (const day of WEEK) {
    for (let n = 0; n < DAY_PERIODS; n += 1) {
      const opens = text(fields, hoursField(day, n, "opens"));
      const closes = text(fields, hoursField(day, n, "closes"));
      if (!opens && !closes) continue;
      if (!TIME_OF_DAY.test(opens ?? "") || !TIME_OF_DAY.test(closes ?? "")) return { ok: false };
      periods.push({ day, opens: opens ?? "", closes: closes ?? "" });
    }
  }
  return periods.length ? { ok: true, value: { branchId, periods } } : { ok: false };
}

export type HolidayInput = { name: string; date: string; branchId: string | null; recurring: boolean };

/** A holiday of the whole company (no branch) or of one branch. */
export function parseHolidayForm(fields: Fields): Parsed<HolidayInput> {
  const name = line(fields, "holidayName", 120);
  const date = day(fields, "holidayDate");
  const branchId = uuid(fields, "holidayBranch");
  if (!name || !date || branchId === undefined) return { ok: false };
  return { ok: true, value: { name, date, branchId, recurring: text(fields, "recurring") === "on" } };
}

/** The holiday to take off the list (remove_holiday). */
export function parseHolidayRemoveForm(fields: Fields): Parsed<{ holidayId: string }> {
  const holidayId = uuid(fields, "holidayId");
  return holidayId ? { ok: true, value: { holidayId } } : { ok: false };
}

/** A department's name and type (update_department). */
export type DepartmentEditInput = { departmentId: string; name: string; typeCode: string };

export function parseDepartmentEditForm(fields: Fields): Parsed<DepartmentEditInput> {
  const departmentId = uuid(fields, "departmentId");
  const name = line(fields, "departmentName", 200);
  const typeCode = code(fields, "departmentType");
  if (!departmentId || !name || !typeCode) return { ok: false };
  return { ok: true, value: { departmentId, name, typeCode } };
}

/** Closing or reopening a branch or department (set_branch_active, set_department_active); both repeat safely. */
export type StructureActiveInput = { kind: "branch" | "department"; id: string; active: boolean };

export function parseStructureActiveForm(fields: Fields): Parsed<StructureActiveInput> {
  const kind = text(fields, "kind");
  const id = uuid(fields, "id");
  const active = text(fields, "active");
  if ((kind !== "branch" && kind !== "department") || !id || (active !== "true" && active !== "false")) return { ok: false };
  return { ok: true, value: { kind, id, active: active === "true" } };
}

/**
 * One tag put on or taken off a customer or a lead. The pressed button says both, as "add:<code>" or "remove:<code>",
 * so a resend asks for the same end state instead of toggling it back.
 */
export type TagInput = { on: "customer" | "lead"; id: string; tagCode: string; add: boolean };

export function parseTagForm(fields: Fields): Parsed<TagInput> {
  const on = text(fields, "on");
  const id = uuid(fields, "id");
  const [, change, tagCode] = /^(add|remove):([a-z0-9_]{1,60})$/.exec(text(fields, "tag")) ?? [];
  if ((on !== "customer" && on !== "lead") || !id || !change || !tagCode) return { ok: false };
  return { ok: true, value: { on, id, tagCode, add: change === "add" } };
}

/** The branch a customer belongs to (reassign_customer_branch). */
export type CustomerBranchInput = { customerId: string; branchId: string };

export function parseCustomerBranchForm(fields: Fields): Parsed<CustomerBranchInput> {
  const customerId = uuid(fields, "customerId");
  const branchId = uuid(fields, "branchId");
  if (!customerId || !branchId) return { ok: false };
  return { ok: true, value: { customerId, branchId } };
}

export type InstalmentPlanInput = { bookingId: string; currency: string; instalments: { due_date: string; amount: number }[] };

/** An instalment plan: each due date with its amount, in the order shown. The database checks the sum against the price. */
export function parseInstalmentPlanForm(fields: Fields & ListFields): Parsed<InstalmentPlanInput> {
  const bookingId = uuid(fields, "bookingId");
  const currency = text(fields, "currency");
  const dates = fields.getAll("dueDate");
  const amounts = fields.getAll("instalment");
  if (!bookingId || !CURRENCY.test(currency) || dates.length !== amounts.length || dates.length < 1 || dates.length > MAX_INSTALMENTS) return { ok: false };
  const instalments: InstalmentPlanInput["instalments"] = [];
  for (const [i, date] of dates.entries()) {
    const due = day({ get: () => date }, "dueDate");
    const amount = money({ get: () => amounts[i] }, "instalment");
    if (!due || !amount) return { ok: false };
    instalments.push({ due_date: due, amount });
  }
  if (new Set(instalments.map((r) => r.due_date)).size < instalments.length) return { ok: false };
  return { ok: true, value: { bookingId, currency, instalments } };
}

export type SettlementInput = {
  bookingId: string;
  itemId: string;
  customerRefund: number;
  supplierRefund: number;
  cancellationReason: string | null;
  refundReason: string;
  reason: string | null;
};

/** A cancelled service's two refunds, either of them zero; without a supplier there is no supplier refund to send. */
export function parseSettlementForm(fields: Fields): Parsed<SettlementInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const customerRefund = text(fields, "customerRefund");
  const supplierRefund = text(fields, "supplierRefund") || "0";
  const cancellationReason = code(fields, "cancellationReason");
  const refundReason = code(fields, "refundReason");
  const reason = line(fields, "reason", 500);
  if (!bookingId || !itemId || !AMOUNT.test(customerRefund) || !AMOUNT.test(supplierRefund)) return { ok: false };
  if (cancellationReason === undefined || !refundReason || reason === undefined) return { ok: false };
  return {
    ok: true,
    value: { bookingId, itemId, customerRefund: Number(customerRefund), supplierRefund: Number(supplierRefund), cancellationReason, refundReason, reason },
  };
}

export function echo(fields: Fields, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, MESSAGE_MAX)]));
}

/**
 * The write functions' own refusals of a value (raised without a code): a move, an assignee or a customer the lead
 * functions will not take, and an empty contact value or note the customer functions refuse.
 */
const INVALID_VALUE = [
  "does not belong",
  "transition not allowed",
  "closure requires",
  "is not an active user",
  "no customer to convert",
  "contact value is required",
  "note_text is required",
  "title is required",
  "invalid task transition",
  "cannot be reassigned",
  "must be set together",
  "is not an active related_entity_type",
  "does not identify a",
  "owner branch and department are required",
  "campaign_name is required",
  "invalid marketing campaign transition",
  "conversion_value must be non-negative",
  "currency_code is required",
  "must differ",
  "items can only be added to a draft",
  "needs at least one item",
  "must be >= 0",
  "only an accepted quotation can produce a booking",
  "lead is not booking-ready",
  "a customer is required to create a booking",
  "customer does not match the quotation customer",
  "branch and department are required",
  "a booking title is required",
  "cancellation requires",
  "cannot add items to a",
  "does not support a sub_status",
  "cost and selling amounts must be non-negative",
  "first_name and family_name are required",
  "passport issue date must be before expiry date",
  "cannot add a passenger to a",
  "amount overrides must be non-negative",
  "name is required",
  "credit_limit_amount must be non-negative",
  "requires a reason",
  "requires its own reason",
  "already names this passenger",
  "name at least one new owner",
  "cannot link a supplier",
  "file type",
  "decision must be",
  "cannot request finance approval",
  "cannot approve finance",
  "a ticketed identity keeps its name",
  "legal hold state is required",
  "invalid complaint transition",
  "invalid service request transition",
  "invalid conversation transition",
  "must be greater than zero",
  "exceeds invoice outstanding",
  "instalments total",
  "has no price in",
  "no customer to invoice",
];

/**
 * A PostgREST or database error as the form shows it. The database is the authority; this only sorts its answer:
 * 22023 with the reuse message is a key replayed with other data, 42501 (including RLS on the written row) and the
 * tenant checks are a refusal, a merged customer is stale, 23505 is a value another record already holds, unknown codes
 * and a mismatched department are an invalid field, anything else failed.
 */
export function writeError(error: { code?: string | null; message?: string | null } | null | undefined): WriteError {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  if (code === "22023" && message.includes("idempotency key reused")) return "conflict";
  // Someone else took the line off since the page loaded; whoever sees the line can open its quotation.
  if (message.includes("quotation line is not in your tenant")) return "stale";
  if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("not found in your tenant") || message.includes("no active tenant") || message.includes("no primary branch assignment")) {
    return "denied";
  }
  // A customer merged into another since the page loaded (record_customer_consent, merge_customer_identity): the page is
  // out of date.
  if (message.includes("was merged into") || message.includes("already merged into") || message.includes("already archived") || message.includes("booking item is archived")) return "stale";
  // The document or finance request moved since the page loaded: a hold already in that state, an archived document, a
  // request already pending or no longer pending, an approval already granted, a locked cost.
  if (
    [
      "legal hold is already",
      "already pending",
      "cannot add a version to an archived",
      "already granted",
      "cost is locked",
      "only a pending finance approval",
      "carries no finance approval requirement",
      "conversation is closed",
      "invoice is archived",
      "is already voided",
      "only a draft invoice can be issued",
      "only an issued/partially_paid/overdue invoice can be paid",
      "a receipt already exists",
      "closed to new service details",
      "a removed service detail does not change",
      "already has an invoice in",
      "is already settled",
      "this booking has no quotation",
      "the quotation belongs to another customer",
      "only an accepted quotation can fill a booking",
      "the package was changed since you opened it",
      "the refund was changed since you opened it",
      "the quotation was changed since you opened it",
      "a line can only be corrected on a draft quotation",
      "the package is retired",
      "already has services typed by hand",
      "this expense is cancelled",
      "some of these lines changed since you opened the page",
    ].some((m) => message.includes(m))
  ) {
    return "stale";
  }
  // assign_lead_round_robin found no active handler in the lead's branch and department.
  if (message.includes("no eligible employee")) return "noHandler";
  // A second number in use for one service, category and season.
  if (message.includes("pilgrimage_season_places_in_use_key")) return "seasonTaken";
  if (message.includes("financial_accounts_tenant_name_key")) return "nameTaken";
  if (message.includes("money account is switched off")) return "accountOff";
  if (message.includes("take the mark off first")) return "onStatement";
  if (message.includes("expenses_one_commission_per_month_key")) return "commissionPaid";
  if (message.includes("exchange rate starts after the money moved")) return "rateLater";
  if (code === "23505") return "duplicate";
  // guard_quotation_item_price_cap: a Hajj or Umrah line above its cap, without a category, or in a category with no cap.
  if (/needs a pilgrimage category|price cap for category|^price above the/.test(message)) return "priceCap";
  // The finance gate and the company minimum price: a service neither starts nor completes without its approval.
  if (message.startsWith("execution blocked")) return "needsApproval";
  // An approval holds for the price it was asked for (app.guard_approval_request_decision).
  if (message.startsWith("the price has changed since this approval was requested")) return "priceChanged";
  if (message.startsWith("unknown ") || INVALID_VALUE.some((m) => message.includes(m)) || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
    return "invalid";
  }
  return "failed";
}

export type ServiceDetailInput = {
  bookingId: string;
  itemId: string;
  kind: DetailKind;
  values: Record<string, string | number | null>;
  since: string | null;
};

const WHOLE = /^\d{1,6}$/;

/**
 * One typed service detail (G7) for a booking item: each field reduced by its spec in service-details.ts, which mirrors
 * the column bounds. Whether the item takes this detail, the passenger is on the item and the caller may write are
 * decided by app.guard_service_detail_change and RLS, never here.
 */
export function parseServiceDetailForm(fields: Fields, now = Date.now()): Parsed<ServiceDetailInput> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const kind = text(fields, "kind");
  if (!bookingId || !itemId || !isDetailKind(kind)) return { ok: false };
  const spec = SERVICE_DETAILS[kind];
  const values: Record<string, string | number | null> = {};
  for (const field of spec.fields) {
    let value: string | number | null | undefined;
    switch (field.type) {
      case "text": {
        const raw = line(fields, field.name, field.max);
        value = raw && field.upper ? raw.toUpperCase() : raw;
        if (typeof value === "string" && field.pattern && !field.pattern.test(value)) value = undefined;
        break;
      }
      case "int": {
        const raw = text(fields, field.name);
        value = !raw ? null : WHOLE.test(raw) && Number(raw) >= 1 && Number(raw) <= field.max ? Number(raw) : undefined;
        break;
      }
      case "date":
        value = day(fields, field.name);
        break;
      case "datetime": {
        const raw = text(fields, field.name);
        value = raw ? (zonedLocalToIso(raw) ?? undefined) : null;
        break;
      }
      case "country": {
        const raw = text(fields, field.name).toUpperCase();
        value = !raw ? null : COUNTRY.test(raw) ? raw : undefined;
        break;
      }
      case "code":
        value = code(fields, field.name);
        break;
      case "passenger":
        value = uuid(fields, field.name);
        break;
    }
    if (value === undefined || (field.required && value === null)) return { ok: false };
    values[field.name] = value;
  }
  const isType = (name: string, type: string) => spec.fields.some((f) => f.name === name && f.type === type);
  for (const { from, to, strict } of spec.order ?? []) {
    // A deadline against a plain day is compared by its Cairo day, as the table does: the same day is allowed.
    const byDay = values[from] !== null && isType(from, "datetime") && isType(to, "date");
    const a = byDay ? text(fields, from).slice(0, 10) : values[from];
    const b = values[to];
    if (typeof a === "string" && typeof b === "string" && (strict ? b <= a : b < a)) return { ok: false };
  }
  if (spec.differ && values[spec.differ[0]] !== null && values[spec.differ[0]] === values[spec.differ[1]]) return { ok: false };
  return { ok: true, value: { bookingId, itemId, kind, values, since: replaySince(fields, now) } };
}

export type ServiceDetailRemoval = { bookingId: string; itemId: string; kind: DetailKind; detailId: string };

export function parseServiceDetailRemoval(fields: Fields): Parsed<ServiceDetailRemoval> {
  const bookingId = uuid(fields, "bookingId");
  const itemId = uuid(fields, "itemId");
  const detailId = uuid(fields, "detailId");
  const kind = text(fields, "kind");
  if (!bookingId || !itemId || !detailId || !isDetailKind(kind)) return { ok: false };
  return { ok: true, value: { bookingId, itemId, kind, detailId } };
}

/** An employee's sales target for one month (set_sales_target); the month is `YYYY-MM`, sent as its first day. */
export type SalesTargetInput = { userId: string; month: string; amount: number };

function targetMonth(fields: Fields) {
  const month = text(fields, "month");
  return /^2[01]\d{2}-(?:0[1-9]|1[0-2])$/.test(month) ? `${month}-01` : undefined;
}

export function parseSalesTargetForm(fields: Fields): Parsed<SalesTargetInput> {
  const userId = uuid(fields, "userId");
  const month = targetMonth(fields);
  const amount = money(fields, "amount");
  if (!userId || !month || amount === undefined) return { ok: false };
  return { ok: true, value: { userId, month, amount } };
}

/** Which target to remove: the row's own currency, which may not be the company's current one. */
export function parseSalesTargetRemoval(fields: Fields): Parsed<{ userId: string; month: string; currency: string }> {
  const userId = uuid(fields, "userId");
  const month = targetMonth(fields);
  const currency = text(fields, "currency");
  if (!userId || !month || !CURRENCY.test(currency)) return { ok: false };
  return { ok: true, value: { userId, month, currency } };
}

/** The kinds of reminder a user can turn off, as the database names them. */
export const REMINDER_KINDS = ["passport_expiry", "document_expiry", "payment_due", "ticketing_deadline", "hotel_deadline", "quotation_expiry"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/** The ticked kinds of the reminders form; anything else the browser sends is left out. */
export function parseReminderChoices(fields: ListFields): Set<ReminderKind> {
  const ticked = fields.getAll("kind");
  return new Set(REMINDER_KINDS.filter((kind) => ticked.includes(kind)));
}

/** A whole number from `min` to `max`; null when empty, undefined when it is anything else. */
function whole(fields: Fields, name: string, min: number, max: number) {
  const value = text(fields, name);
  if (!value) return null;
  return /^\d{1,5}$/.test(value) && Number(value) >= min && Number(value) <= max ? Number(value) : undefined;
}

export type CompanySettingsInput = { logo: string | null; licenceNumber: string | null; expiryDays: number[]; paymentDays: number; quotationDays: number };

/** The company settings: `logo` is a document's id, "current" to keep the one saved, or null for none. */
export function parseCompanySettingsForm(fields: Fields): Parsed<CompanySettingsInput> {
  const logo = text(fields, "logo") === "current" ? "current" : uuid(fields, "logo");
  const licenceNumber = line(fields, "licenceNumber", 100);
  const days = text(fields, "expiryDays").split(/[\s,\u060c]+/).filter(Boolean);
  const expiryDays = [...new Set(days.map(Number))].sort((a, b) => b - a);
  const paymentDays = whole(fields, "paymentDays", 1, 90);
  const quotationDays = whole(fields, "quotationDays", 1, 30);
  if (logo === undefined || licenceNumber === undefined || !paymentDays || !quotationDays) return { ok: false };
  if (!days.every((day) => /^\d{1,3}$/.test(day)) || expiryDays.length < 1 || expiryDays.length > 5 || expiryDays.some((day) => day < 1 || day > 365)) return { ok: false };
  return { ok: true, value: { logo, licenceNumber, expiryDays, paymentDays, quotationDays } };
}

/** A phone as the database keeps it (app.normalize_phone, then its rule): null when empty, undefined when it is no number. */
function phoneNumber(fields: Fields, name: string) {
  const value = text(fields, name).replace(/[\s().-]/g, "");
  if (!value) return null;
  return /^\+?\d{6,15}$/.test(value) ? value : undefined;
}

/** The signed-in user's own phone (set_my_phone); empty takes it away. */
export function parseOwnPhone(fields: Fields): Parsed<string | null> {
  const phone = phoneNumber(fields, "ownPhone");
  return phone === undefined ? { ok: false } : { ok: true, value: phone };
}

export type CompanyDetailsInput = { name: string; legalName: string | null; phone: string | null; email: string | null };

/** Who the company is and how to reach it (update_company_details); only the name is required. */
export function parseCompanyDetailsForm(fields: Fields): Parsed<CompanyDetailsInput> {
  const name = line(fields, "companyName", 200);
  const legalName = line(fields, "legalName", 200);
  const phone = phoneNumber(fields, "companyPhone");
  const email = line(fields, "companyEmail", 254);
  if (!name || legalName === undefined || phone === undefined || email === undefined || (email && !EMAIL.test(email))) return { ok: false };
  return { ok: true, value: { name, legalName, phone, email } };
}

/** The lowest markup over cost, in percent with at most two decimals; null when empty: no rule. 0 means never below cost. */
export function parseMinimumMarkup(fields: Fields): Parsed<number | null> {
  const value = text(fields, "markup");
  if (!value) return { ok: true, value: null };
  return /^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100 ? { ok: true, value: Number(value) } : { ok: false };
}

export type PriceCapInput = { service: string; category: string; season: string; amount: number; from: string; to: string; source: string };

/** A Hajj or Umrah price cap (pilgrimage_price_caps): its first and last day, and the ministry source it was read from. */
export function parsePriceCapForm(fields: Fields): Parsed<PriceCapInput> {
  const service = code(fields, "service");
  const category = code(fields, "category");
  const season = line(fields, "season", 60);
  const amount = money(fields, "amount");
  const from = text(fields, "from");
  const to = text(fields, "to");
  const source = line(fields, "source", 300);
  if (!service || !isPilgrimage(service) || !category || !season || !amount || !source || !isDay(from) || !isDay(to) || to < from) return { ok: false };
  return { ok: true, value: { service, category, season, amount, from, to, source } };
}

export const parsePriceCapId = (fields: Fields) => uuid(fields, "capId") ?? null;

export type SeasonPlacesInput = { service: string; category: string | null; season: string; places: number; from: string; to: string; source: string };

/** The Hajj or Umrah places of a season, by its table's limits. No category means the number covers them all. */
export function parseSeasonPlacesForm(fields: Fields): Parsed<SeasonPlacesInput> {
  const service = code(fields, "service");
  const category = code(fields, "category");
  const season = line(fields, "season", 60);
  const places = whole(fields, "places", 1, 99999);
  const from = text(fields, "from");
  const to = text(fields, "to");
  const source = line(fields, "source", 300);
  if (!service || !isPilgrimage(service) || category === undefined || !season || !places || !source || !isDay(from) || !isDay(to) || to < from) return { ok: false };
  return { ok: true, value: { service, category, season, places, from, to, source } };
}

export const parseSeasonPlacesId = (fields: Fields) => uuid(fields, "placesId") ?? null;

const RATE = /^\d{1,9}(\.\d{1,8})?$/;
const currencyCode = (fields: Fields, name: string) => (CURRENCY.test(text(fields, name)) ? text(fields, name) : null);

export type MoneyAccountInput = { name: string; type: string; currency: string; opening: number };

/** A cash box or bank account; what was in it may be nothing or below zero (an overdraft). */
export function parseMoneyAccountForm(fields: Fields): Parsed<MoneyAccountInput> {
  const name = line(fields, "name", 100);
  const type = code(fields, "type");
  const currency = currencyCode(fields, "currency");
  const opening = text(fields, "opening") || "0";
  if (!name || !type || !currency || !amountOf(currency).test(opening.replace(/^-/, ""))) return { ok: false };
  return { ok: true, value: { name, type, currency, opening: Number(opening) } };
}

/** One change of an account: its name, or on or off. */
export function parseMoneyAccountChange(fields: Fields): Parsed<{ id: string; change: { name: string } | { is_active: boolean } }> {
  const id = uuid(fields, "id");
  const name = line(fields, "name", 100);
  const act = text(fields, "do");
  if (!id) return { ok: false };
  if (act === "on" || act === "off") return { ok: true, value: { id, change: { is_active: act === "on" } } };
  return act === "rename" && name ? { ok: true, value: { id, change: { name } } } : { ok: false };
}

export type RateInput = { from: string; to: string; rate: number; at: string | null; source: string; key: string };

/** An exchange rate between two currencies with its source, from now or an earlier time on. */
export function parseRateForm(fields: Fields, now = Date.now()): Parsed<RateInput> {
  const from = currencyCode(fields, "from");
  const to = currencyCode(fields, "to");
  const rate = text(fields, "rate");
  const at = paidAt(fields, now);
  const source = line(fields, "source", 200);
  const key = uuid(fields, "idempotencyKey");
  if (!key || !from || !to || from === to || !RATE.test(rate) || !(Number(rate) > 0) || at === undefined || !source) return { ok: false };
  return { ok: true, value: { from, to, rate: Number(rate), at, source, key } };
}

type AccountUse = { accountId: string | null; rateId: string | null };

/** The account money goes through (optional) and, when its currency differs, the recorded rate. A rate needs an account. */
function accountUse(fields: Fields): AccountUse | null {
  const accountId = uuid(fields, "accountId");
  const rateId = uuid(fields, "rateId");
  if (accountId === undefined || rateId === undefined || (rateId && !accountId)) return null;
  return { accountId, rateId };
}

const PLACED_KINDS = ["customer_payment", "supplier_payment", "customer_refund", "supplier_refund", "office_expense"];

/** The table that holds a payment or a refund by the kind of its line. */
export const placedTable = (kind: string) => (kind.endsWith("payment") ? "payments" : "refunds");

type PlaceMoneyInput = { kind: string; id: string; seen: string; accountId: string; rateId: string | null };

/** Money recorded without an account, when the page saw a payment or a refund last saved, and the account it went through. */
export function parsePlaceMoneyForm(fields: Fields): Parsed<PlaceMoneyInput> {
  const kind = text(fields, "kind");
  const id = uuid(fields, "id");
  const seen = text(fields, "seen");
  const use = accountUse(fields);
  if (!PLACED_KINDS.includes(kind) || !id || (!seen && kind !== "office_expense") || !use?.accountId) return { ok: false };
  return { ok: true, value: { kind, id, seen, accountId: use.accountId, rateId: use.rateId } };
}

export type ExpenseInput = AccountUse & {
  category: string;
  amount: number;
  currency: string;
  branchId: string | null;
  paidAt: string | null;
  /** The Cairo month the typed time falls in, so the list opens where the expense is. */
  month: string | null;
  paidTo: string | null;
  reference: string | null;
  note: string | null;
  key: string;
};

/** An office expense by the limits of public.expenses; an empty branch means the whole company, an empty time now. */
export function parseExpenseForm(fields: Fields, now = Date.now()): Parsed<ExpenseInput> {
  const key = uuid(fields, "idempotencyKey");
  const category = code(fields, "category");
  const currency = currencyCode(fields, "currency");
  const amount = money(fields, "amount", amountOf(currency ?? ""));
  const branchId = uuid(fields, "branchId");
  const at = paidAt(fields, now);
  const paidTo = line(fields, "paidTo", 200);
  const reference = line(fields, "reference", 100);
  const note = line(fields, "note", 500);
  const use = accountUse(fields);
  if (!key || !category || amount === undefined || !currency || !use) return { ok: false };
  if (branchId === undefined || at === undefined || paidTo === undefined || reference === undefined || note === undefined) return { ok: false };
  const month = at ? text(fields, "paidAt").slice(0, 7) : null;
  return { ok: true, value: { category, amount, currency, branchId, paidAt: at, month, paidTo, reference, note, key, ...use } };
}

export type CommissionInput = AccountUse & {
  userId: string;
  /** The month the commission was earned in, "YYYY-MM". */
  month: string;
  amount: number;
  currency: string;
  paidAt: string | null;
  reference: string | null;
  note: string | null;
};

/** One employee's commission for one month and currency, by the limits of public.expenses; an empty time means now. */
export function parseCommissionForm(fields: Fields, now = Date.now()): Parsed<CommissionInput> {
  const userId = uuid(fields, "userId");
  const month = text(fields, "month");
  const currency = currencyCode(fields, "currency");
  const amount = money(fields, "amount", amountOf(currency ?? ""));
  const at = paidAt(fields, now);
  const reference = line(fields, "reference", 100);
  const note = line(fields, "note", 500);
  const use = accountUse(fields);
  if (!userId || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(month) || amount === undefined || !currency || !use) return { ok: false };
  if (at === undefined || reference === undefined || note === undefined) return { ok: false };
  return { ok: true, value: { userId, month, amount, currency, paidAt: at, reference, note, ...use } };
}

/** What a refund pays, to whom and which way, exactly: its amount is the database's own text, never a rounded number. */
export const refundHeld = (r: { payment_direction_code: string; customer_id: string | null; supplier_id: string | null; exact_amount: string; currency_code: string }) =>
  [r.payment_direction_code, r.customer_id ?? "-", r.supplier_id ?? "-", r.exact_amount, r.currency_code].join(" ");

/**
 * Whether a refund already stands where this press wanted it, holding what the page showed. Paid out by someone else through
 * another account, or at another rate, is not that. When the account is not shown to this person, a paid refund cannot be told to be theirs.
 */
export const refundIsDone = (
  { refund_status_code, held, posting }: { refund_status_code: string; held: string; posting: { financial_account_id: string | null; exchange_rate_id: string | null } | null },
  { to, held: shown, accountId, rateId }: { to: string; held: string } & AccountUse,
) => refund_status_code === to && held === shown && (posting ? posting.financial_account_id === accountId && posting.exchange_rate_id === rateId : to !== "completed");

/** The cancel of an expense, with its reason. */
export function parseExpenseCancelForm(fields: Fields): Parsed<{ id: string; reason: string }> {
  const id = uuid(fields, "id");
  const reason = line(fields, "reason", 500);
  return id && reason ? { ok: true, value: { id, reason } } : { ok: false };
}

/** The lines one save marks, and the unseen lines one page shows. */
export const STATEMENT_LINES_MAX = 500;

/** A line and the version the database gave with it, sent back untouched, so a line changed since is refused. */
export type StatementLine = { id: string; version: string };

/** One line in one form value: a tick sends all of it or nothing. */
export const statementLineValue = ({ id, version }: StatementLine) => `${id}|${version}`;

/** A payment, a refund and an expense may hold the same id, so a tick remembers the kind too. */
export const tickOf = ({ kind, id }: { kind: string; id: string }) => `${kind} ${id}`;

/**
 * The lines that can be ticked and those that are. An older line whose amount in this account is not known has no version
 * and is marked by nobody; a saved line leaves the list, so its tick does not count again.
 */
export function tickedLines<T extends StatementLine & { kind: string }>(lines: readonly T[], ticked: ReadonlySet<string>) {
  const known = lines.filter((line) => line.version);
  return { known, chosen: known.filter((line) => ticked.has(tickOf(line))) };
}

function statementLine(value: string): StatementLine | null {
  const [id, version, more] = value.split("|");
  return more === undefined && isUuid(id) && /^[0-9a-f]{32}$/.test(version ?? "") ? { id, version } : null;
}

/** The ticked lines of an account and the statement they were seen on; `date` is null when the mark is taken off. */
export function parseStatementForm(fields: Fields & ListFields): Parsed<{ accountId: string; lines: StatementLine[]; date: string | null }> {
  const accountId = uuid(fields, "accountId");
  const lines = [...new Set(fields.getAll("line").map((v) => String(v).toLowerCase()))].map(statementLine).filter((l) => l !== undefined);
  const off = text(fields, "off") === "1";
  const date = day(fields, "date");
  if (!accountId || !lines.length || lines.length > STATEMENT_LINES_MAX || (off ? date !== null : !date)) return { ok: false };
  const read = lines.filter((l) => l !== null);
  return read.length === lines.length ? { ok: true, value: { accountId, lines: read, date: date ?? null } } : { ok: false };
}

export const PACKAGE_LINES_MAX = 30;
const PACKAGE_LINE_FIELDS = ["service", "category", "description", "price"] as const;

/** Every field name of the package form: its own, then each possible line's. */
export const packageFields = () => [
  "packageId",
  "seen",
  "packageName",
  "nights",
  "active",
  ...Array.from({ length: PACKAGE_LINES_MAX }, (_, row) => PACKAGE_LINE_FIELDS.map((field) => `l${row}${field}`)).flat(),
];

export type TripPackageInput = {
  packageId: string | null;
  seen: string | null;
  name: string;
  nights: number;
  active: boolean;
  lines: { service_type_code: string; program_category_code: string | null; description: string | null; price_per_person: number }[];
};

/** A trip package by save_trip_package's limits. An untouched line is skipped; a price of 0 means included. */
export function parseTripPackageForm(fields: Fields): Parsed<TripPackageInput> {
  const packageId = uuid(fields, "packageId");
  const seen = text(fields, "seen");
  const name = line(fields, "packageName", 120);
  const nights = whole(fields, "nights", 0, 120);
  if (packageId === undefined || (packageId && Number.isNaN(Date.parse(seen))) || !name || nights == null) return { ok: false };
  const lines: TripPackageInput["lines"] = [];
  for (let row = 0; row < PACKAGE_LINES_MAX; row += 1) {
    if (PACKAGE_LINE_FIELDS.every((field) => !text(fields, `l${row}${field}`))) continue;
    const service = code(fields, `l${row}service`);
    const category = code(fields, `l${row}category`);
    const description = line(fields, `l${row}description`, 500);
    const price = /^0+(\.0{1,2})?$/.test(text(fields, `l${row}price`)) ? 0 : money(fields, `l${row}price`);
    if (!service || category === undefined || description === undefined || price == null) return { ok: false };
    lines.push({ service_type_code: service, program_category_code: isPilgrimage(service) ? category : null, description, price_per_person: price });
  }
  if (lines.length === 0) return { ok: false };
  return { ok: true, value: { packageId, seen: packageId ? seen : null, name, nights, active: text(fields, "active") === "on", lines } };
}

export type PackageUseInput = { quotationId: string; packageId: string; travellers: number; linesSeen: number; packageSeen: string };

export function parsePackageUseForm(fields: Fields): Parsed<PackageUseInput> {
  const quotationId = uuid(fields, "quotationId");
  const packageId = uuid(fields, "packageId");
  const travellers = whole(fields, "travellers", 1, 999);
  const linesSeen = whole(fields, "linesSeen", 0, 99999);
  const packageSeen = text(fields, `seen-${packageId}`);
  if (!quotationId || !packageId || travellers == null || linesSeen == null || Number.isNaN(Date.parse(packageSeen))) return { ok: false };
  return { ok: true, value: { quotationId, packageId, travellers, linesSeen, packageSeen } };
}

export type SegmentInput = { segmentId: string | null; name: string; tags: string[]; lastTripMin: number | null; lastTripMax: number | null; country: string | null; months: number[]; minSpend: number | null };

/** A customer segment's rules, by save_customer_segment's limits. No rule at all is allowed: every customer. */
export function parseSegmentForm(fields: Fields & ListFields): Parsed<SegmentInput> {
  const list = (name: string) => [...new Set(fields.getAll(name).map((v) => (typeof v === "string" ? v.trim() : "")))];
  const segmentId = uuid(fields, "segmentId");
  const name = line(fields, "name", 100);
  const tags = list("tag");
  const lastTripMin = whole(fields, "lastTripMin", 0, 36500);
  const lastTripMax = whole(fields, "lastTripMax", 0, 36500);
  const country = text(fields, "country") || null;
  const months = list("month").map(Number).sort((a, b) => a - b);
  const minSpend = text(fields, "minSpend") ? money(fields, "minSpend") : null;
  if (segmentId === undefined || !name || lastTripMin === undefined || lastTripMax === undefined || minSpend === undefined) return { ok: false };
  if (lastTripMin !== null && lastTripMax !== null && lastTripMin > lastTripMax) return { ok: false };
  if (!tags.every((tag) => CODE.test(tag)) || (country && !COUNTRY.test(country)) || !months.every((month) => Number.isInteger(month) && month >= 1 && month <= 12)) return { ok: false };
  return { ok: true, value: { segmentId, name, tags, lastTripMin, lastTripMax, country, months, minSpend } };
}

/** Which segment to archive. */
export const parseSegmentId = (fields: Fields) => uuid(fields, "segmentId") ?? null;
