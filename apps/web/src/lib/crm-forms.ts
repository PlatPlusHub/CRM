/**
 * Parsing for the CRM write forms (FE-3). Every field is untrusted text from the browser, so each one is reduced here to
 * a bounded, well-shaped value before it reaches a database call. The bounds are input hygiene only: what a lead or an
 * interaction may hold, who may write it and whether a code exists are decided by the database (create_lead,
 * record_lead_interaction, RLS), never here. No database access; unit-tested in crm-forms.test.ts.
 */

import { isUuid } from "./crm-params";

/** What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, or anything else. */
export type WriteError = "invalid" | "denied" | "conflict" | "failed";

type Fields = { get(name: string): FormDataEntryValue | null };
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

/** The text fields a refused form shows again, so React's reset after an action never loses what was typed. */
export function echo(fields: Fields, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, 2000)]));
}

/**
 * A PostgREST or database error as the form shows it. The database is the authority; this only sorts its answer:
 * 22023 with the reuse message is a key replayed with other data, 42501 (including RLS on the written row) and the
 * tenant checks are a refusal, unknown codes and a mismatched department are an invalid field, anything else failed.
 */
export function writeError(error: { code?: string | null; message?: string | null } | null | undefined): WriteError {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  if (code === "22023" && message.includes("idempotency key reused")) return "conflict";
  if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("no active tenant")) {
    return "denied";
  }
  if (message.startsWith("unknown ") || message.includes("does not belong") || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
    return "invalid";
  }
  return "failed";
}
