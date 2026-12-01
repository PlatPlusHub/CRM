/**
 * Parsing for the CRM write forms (FE-3). Every field is untrusted text from the browser, so each one is reduced here to
 * a bounded, well-shaped value before it reaches a database call. The bounds are input hygiene only: what a lead or an
 * interaction may hold, who may write it and whether a code exists are decided by the database (create_lead,
 * record_lead_interaction, RLS), never here. No database access; unit-tested in crm-forms.test.ts.
 */

import { CAMPAIGN_MOVES, CONVERSION_TYPES, isUuid, TASK_MOVES, TASK_RELATED, type TaskRelated, zonedLocalToIso } from "./crm-params";

/**
 * What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, a record that
 * changed since the page showed it, a value another record already holds, no one eligible to take a lead, or anything else.
 */
export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "failed";

type Fields = { get(name: string): FormDataEntryValue | null };
type ListFields = { getAll(name: string): FormDataEntryValue[] };
type Parsed<T> = { ok: true; value: T } | { ok: false };

const CODE = /^[a-z_]{1,40}$/;
const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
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

/** The most leads one distribution sends: one page of the inbox. */
export const DISTRIBUTE_MAX = 25;

/**
 * A round-robin distribution (assign_lead_round_robin, once per lead): the new, unassigned leads the inbox showed. Every
 * id must be well formed; repeats collapse; none or more than a page is refused.
 */
export function parseDistributeForm(fields: ListFields): Parsed<string[]> {
  const values = fields.getAll("leadId").map((v) => (typeof v === "string" ? v.trim().toLowerCase() : ""));
  const ids = [...new Set(values)];
  if (ids.length === 0 || ids.length > DISTRIBUTE_MAX || !ids.every(isUuid)) return { ok: false };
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

/** The text fields a refused form shows again, so React's reset after an action never loses what was typed. */
export function echo(fields: Fields, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, 2000)]));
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
  if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("not found in your tenant") || message.includes("no active tenant")) {
    return "denied";
  }
  // A customer merged into another since the page loaded (record_customer_consent, merge_customer_identity): the page is
  // out of date.
  if (message.includes("was merged into") || message.includes("already merged into") || message.includes("already archived")) return "stale";
  // assign_lead_round_robin found no active handler in the lead's branch and department.
  if (message.includes("no eligible employee")) return "noHandler";
  if (code === "23505") return "duplicate";
  if (message.startsWith("unknown ") || INVALID_VALUE.some((m) => message.includes(m)) || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
    return "invalid";
  }
  return "failed";
}
