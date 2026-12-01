"use server";

import { refresh } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { findCustomerDuplicates, findOwnRecent, findOwnRecentEvent, getCampaignState, getLeadState, getMergeTarget, getTaskState, getTenantCurrency } from "@/lib/crm";
import {
  echo,
  normalizePhone,
  parseAssignForm,
  parseCampaignForm,
  parseCampaignMoveForm,
  parseConversionForm,
  parseConsentForm,
  parseContactForm,
  parseConvertForm,
  parseCustomerForm,
  parseDistributeForm,
  parseInteractionForm,
  parseLeadForm,
  parseMergeForm,
  parseMoveForm,
  parseNoteForm,
  parseTaskAssignForm,
  parseTaskForm,
  parseTaskMoveForm,
  type WriteError,
  writeError,
} from "@/lib/crm-forms";
import { getMfaState, getSession } from "@/lib/dal";

/**
 * The FE-3 client writes. Each one runs as the signed-in user through the database's own write function, so the
 * permission, tenancy, catalog and RLS checks there decide; this layer only bounds the input, passes the form's
 * idempotency key and sorts the answer. A key already used for the same request returns the first result, so a
 * double submit, a retry after a lost reply or a replayed post writes once.
 */

type Duplicate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };
export type WriteState = { error: WriteError; values: Record<string, string>; duplicates?: Duplicate[] } | undefined;
export type ClaimState = { error: "none" | "failed" } | undefined;

const LEAD_FIELDS = ["placement", "title", "leadSource", "serviceType", "priority", "customerName", "customerPhone", "expectedValue"] as const;
const INTERACTION_FIELDS = ["interactionType", "summary"] as const;

/** The caller's client when they may write at all: signed in and past the TOTP step their role requires. */
async function writer() {
  const session = await getSession();
  if (!session) return null;
  const { step } = await getMfaState();
  return step === "ok" ? session.supabase : null;
}

export async function createLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, LEAD_FIELDS);
  const parsed = parseLeadForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { data, error } = await supabase.rpc("create_lead", {
    p_branch_id: input.branchId,
    p_department_id: input.departmentId,
    p_lead_source_code: input.leadSourceCode,
    p_title: input.title,
    p_priority_code: input.priorityCode ?? undefined,
    p_requested_service_type_code: input.serviceTypeCode ?? undefined,
    p_customer_id: input.customerId ?? undefined,
    p_customer_name: input.customerName ?? undefined,
    p_customer_phone: input.customerPhone ?? undefined,
    p_expected_value: input.expectedValue ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error || !data) return { error: writeError(error), values };
  return redirect({ href: `/app/leads/${data}`, locale: localeOf(formData) });
}

export async function recordInteraction(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, INTERACTION_FIELDS);
  const parsed = parseInteractionForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { data, error } = await supabase.rpc("record_lead_interaction", {
    p_lead_id: input.leadId,
    p_interaction_type_code: input.typeCode,
    p_summary: input.summary ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error || !data) return { error: writeError(error), values };
  // The lead page renders again with a new key, so the next interaction is a new request.
  return redirect({ href: `/app/leads/${input.leadId}`, locale: localeOf(formData) });
}

const MOVE_FIELDS = ["to", "closureReason", "reason"] as const;
const ASSIGN_FIELDS = ["assignee", "reason"] as const;

type Refusal = { code?: string | null; message?: string | null };

/**
 * The lead and task moves (advance_lead, convert_lead, assign_lead, reassign_lead, advance_task, assign_task) carry no
 * idempotency key, so a refused move reads the record again before it answers. A lead that already holds what was asked is a replay of a request that went
 * through (a double submit, a retry after a lost reply): the page shows it as done. A lead that no longer holds what
 * the page showed changed meanwhile: stale. Anything else is the database's own refusal, sorted as usual.
 */
async function settle<S>(state: Promise<S | null>, error: Refusal, done: (now: S) => boolean, unchanged: (now: S) => boolean): Promise<WriteError | null> {
  const now = await state;
  if (!now) return writeError(error);
  if (done(now)) return null;
  if (!unchanged(now)) return "stale";
  return writeError(error);
}

const leadPage = (leadId: string, formData: FormData) => redirect({ href: `/app/leads/${leadId}`, locale: localeOf(formData) });

/** One step forward, or a closure with its reason code (CLOSE_LEAD); which one is the database's table's answer. */
export async function moveLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, MOVE_FIELDS);
  const parsed = parseMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_lead", {
    p_lead_id: input.leadId,
    p_to_status: input.to,
    p_closure_reason_code: input.closureReasonCode ?? undefined,
    p_reason: input.reason ?? undefined,
  });
  if (error) {
    const refused = await settle(
      getLeadState(input.leadId),
      error,
      (lead) => lead.lead_status_code === input.to && (input.closureReasonCode === null || lead.closure_reason_code === input.closureReasonCode),
      (lead) => lead.lead_status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  return leadPage(input.leadId, formData);
}

/** A won lead becomes its linked customer's (convert_lead); the customer must already be linked. */
export async function convertLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseConvertForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("convert_lead", { p_lead_id: input.leadId, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getLeadState(input.leadId),
      error,
      (lead) => lead.lead_status_code === "converted",
      (lead) => lead.lead_status_code === "won",
    );
    if (refused) return { error: refused, values };
  }
  return leadPage(input.leadId, formData);
}

/** The first handler of a new lead (assign_lead, ASSIGN_LEAD) or a new one for a lead in work (reassign_lead, REASSIGN_LEAD). */
export async function assignLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ASSIGN_FIELDS);
  const parsed = parseAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const args = { p_lead_id: input.leadId, p_assignee_user_id: input.assigneeId, p_reason: input.reason ?? undefined };
  const { error } = await supabase.rpc(input.current ? "reassign_lead" : "assign_lead", args);
  if (error) {
    const refused = await settle(
      getLeadState(input.leadId),
      error,
      (lead) => lead.assigned_user_id === input.assigneeId,
      (lead) => lead.assigned_user_id === input.current,
    );
    if (refused) return { error: refused, values };
  }
  return leadPage(input.leadId, formData);
}

/**
 * A round-robin distribution: assign_lead_round_robin once per chosen lead, in order, so the database hands each one to
 * the eligible handler of its branch and department who was assigned least recently. A lead that is no longer new was
 * taken meanwhile (or by an earlier send of this same form) and is skipped. Of the other refusals the first is kept, a
 * missing handler before any other; the leads that went through stay assigned and the inbox shows the rest again.
 */
export async function distributeLeads(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseDistributeForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  let refused: WriteError | null = null;
  for (const leadId of parsed.value) {
    const { error } = await supabase.rpc("assign_lead_round_robin", { p_lead_id: leadId });
    if (!error || error.message?.includes("not in new status")) continue;
    const kind = writeError(error);
    if (!refused || kind === "noHandler") refused = kind;
  }
  if (refused) {
    refresh();
    return { error: refused, values: {} };
  }
  return redirect({ href: "/app/leads", locale: localeOf(formData) });
}

const TASK_FIELDS = ["title", "taskType", "priority", "description", "dueAt", "owner"] as const;

/** Back to the page the task form sits on (validated by backPath: the task list, a lead or a customer). */
const taskReturn = (back: string, formData: FormData) => redirect({ href: back, locale: localeOf(formData) });

/**
 * A new task (create_task, CREATE_TASK), owned by the caller unless an ASSIGN_TASK holder names someone; the owner's
 * department and branch come from their placement. Keyless, so a replay of a create that went through (replaySince)
 * returns without a second task.
 */
export async function createTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, TASK_FIELDS);
  const parsed = parseTaskForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const match = { title: input.title, task_type_code: input.typeCode, related_entity_type: input.relatedType, related_entity_id: input.relatedId };
  if (input.since && (await findOwnRecent("tasks", input.since, match))) return taskReturn(input.back, formData);
  const { error } = await supabase.rpc("create_task", {
    p_title: input.title,
    p_task_type_code: input.typeCode,
    p_owner_user_id: input.ownerId ?? undefined,
    p_priority_code: input.priorityCode ?? undefined,
    p_description: input.description ?? undefined,
    p_due_at: input.dueAt ?? undefined,
    p_related_entity_type: input.relatedType ?? undefined,
    p_related_entity_id: input.relatedId ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return taskReturn(input.back, formData);
}

/** Start, complete or cancel a task (advance_task, COMPLETE_TASK); the database's table lists the moves. */
export async function advanceTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseTaskMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_task", { p_task_id: input.taskId, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getTaskState(input.taskId),
      error,
      (task) => task.task_status_code === input.to,
      (task) => task.task_status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  return taskReturn(input.back, formData);
}

/** Hand a task to another person (assign_task, ASSIGN_TASK); the department and branch follow the new owner. */
export async function assignTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["owner", "reason"]);
  const parsed = parseTaskAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("assign_task", { p_task_id: input.taskId, p_owner_user_id: input.ownerId, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getTaskState(input.taskId),
      error,
      (task) => task.owner_user_id === input.ownerId,
      (task) => task.owner_user_id === input.current,
    );
    if (refused) return { error: refused, values };
  }
  return taskReturn(input.back, formData);
}

const CUSTOMER_FIELDS = ["customerType", "fullName", "primaryPhone", "primaryEmail", "whatsapp", "preferredContact", "marketingOptIn"] as const;
const CONTACT_FIELDS = ["contactType", "contactValue", "isPrimary"] as const;
const NOTE_FIELDS = ["noteText", "isPinned", "isConfidential"] as const;
const CONSENT_FIELDS = ["consentStatus", "consentChannel", "evidence"] as const;

const customerPage = (customerId: string, formData: FormData) => redirect({ href: `/app/customers/${customerId}`, locale: localeOf(formData) });

/**
 * A new customer (create_customer, CREATE_CUSTOMER). Before it writes, the people already holding the phone, email or
 * WhatsApp number are shown, and the form must be sent again with "create anyway" to add one more; the database itself
 * refuses a second customer on the same primary phone unless that is set. A replay of a create that went through
 * (replaySince) opens the customer it made instead of making a second.
 */
export async function createCustomer(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CUSTOMER_FIELDS);
  const parsed = parseCustomerForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since) {
    const made = await findOwnRecent("customers", input.since, { full_name: input.fullName, primary_phone: input.phone && normalizePhone(input.phone) });
    if (made) return customerPage(made, formData);
  }
  if (!input.allowDuplicate) {
    const duplicates = await findCustomerDuplicates(input);
    // Fail closed: the database refuses only a second primary phone, so without this answer an email or WhatsApp
    // duplicate would pass unseen. An unreadable answer stops the create; the form keeps what was typed.
    if (duplicates === null) return { error: "failed", values };
    if (duplicates.length) return { error: "duplicate", values, duplicates };
  }
  const { data, error } = await supabase.rpc("create_customer", {
    p_customer_type_code: input.typeCode,
    p_full_name: input.fullName,
    p_primary_phone: input.phone ?? undefined,
    p_primary_email: input.email ?? undefined,
    p_whatsapp: input.whatsapp ?? undefined,
    p_preferred_contact_method_code: input.preferredContactCode ?? undefined,
    p_marketing_opt_in: input.marketingOptIn,
    p_allow_duplicate: input.allowDuplicate,
  });
  if (error || !data) {
    const refused = writeError(error);
    // Someone took the phone between the check and the write: show who.
    if (refused === "duplicate") return { error: refused, values, duplicates: (await findCustomerDuplicates(input)) ?? [] };
    return { error: refused, values };
  }
  return customerPage(data, formData);
}

/**
 * One more phone, email or profile for a customer (add_customer_contact_method). The database refuses the same value
 * twice for one customer; that refusal is the end state the form asked for, so it reads as done, not as an error.
 */
export async function addContactMethod(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CONTACT_FIELDS);
  const parsed = parseContactForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("add_customer_contact_method", {
    p_customer_id: input.customerId,
    p_contact_method_type_code: input.typeCode,
    p_value: input.value,
    p_is_primary: input.isPrimary,
  });
  if (error && !(error.code === "23505" && error.message.includes("already recorded for the customer"))) return { error: writeError(error), values };
  return customerPage(input.customerId, formData);
}

/** A note on a customer (add_customer_note); a confidential one is shown only to its writer and to tenant-wide readers. */
export async function addCustomerNote(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, NOTE_FIELDS);
  const parsed = parseNoteForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findOwnRecent("customer_notes", input.since, { customer_id: input.customerId, note_text: input.text }))) {
    return customerPage(input.customerId, formData);
  }
  const { error } = await supabase.rpc("add_customer_note", {
    p_customer_id: input.customerId,
    p_note_text: input.text,
    p_is_pinned: input.isPinned,
    p_is_confidential: input.isConfidential,
  });
  if (error) return { error: writeError(error), values };
  return customerPage(input.customerId, formData);
}

/**
 * The customer's answer on advertising data use (record_customer_consent). Each decision is a new row and the latest per
 * purpose and channel counts; the database takes only ad_user_data, granted or denied, and no decision for a merged
 * customer.
 */
export async function recordConsent(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CONSENT_FIELDS);
  const parsed = parseConsentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const same = { customer_id: input.customerId, purpose_code: input.purposeCode, channel_code: input.channelCode, consent_status_code: input.statusCode };
  if (input.since && (await findOwnRecent("customer_consents", input.since, same))) return customerPage(input.customerId, formData);
  const { error } = await supabase.rpc("record_customer_consent", {
    p_customer_id: input.customerId,
    p_purpose_code: input.purposeCode,
    p_consent_status_code: input.statusCode,
    p_channel_code: input.channelCode,
    p_evidence: input.evidence ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return customerPage(input.customerId, formData);
}

const MERGE_FIELDS = ["targetId", "reason"] as const;

/**
 * Two records of one person become one (merge_customer_identity, MERGE_CUSTOMER_IDENTITY): the source is archived into
 * the target. It carries no idempotency key, so a refused merge reads where the source went: already into this target
 * is a replay of a merge that went through, and the page moves on to the target as it would have.
 */
export async function mergeCustomer(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, MERGE_FIELDS);
  const parsed = parseMergeForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("merge_customer_identity", {
    p_source_customer_id: input.sourceId,
    p_target_customer_id: input.targetId,
    p_reason: input.reason,
  });
  if (error && (await getMergeTarget(input.sourceId)) !== input.targetId) return { error: writeError(error), values };
  return customerPage(input.targetId, formData);
}

/**
 * Links this account to the membership an administrator created for its confirmed email (activate_membership). The
 * function is idempotent by nature: it links only rows with no account yet and returns the caller's memberships.
 */
export async function claimMembership(_prev: ClaimState, formData: FormData): Promise<ClaimState> {
  const session = await getSession();
  if (!session) return { error: "failed" };
  const { data, error } = await session.supabase.rpc("activate_membership");
  if (error) return { error: "failed" };
  if (!data.some((m) => m.is_active)) return { error: "none" };
  return redirect({ href: "/app", locale: localeOf(formData) });
}

const CAMPAIGN_FIELDS = ["campaignName", "platform", "externalId", "startedAt"] as const;
const CONVERSION_FIELDS = ["conversionType", "campaign", "conversionValue", "conversionAt"] as const;

const marketingPage = (formData: FormData) => redirect({ href: "/app/marketing", locale: localeOf(formData) });

/**
 * A marketing campaign (create_marketing_campaign, MANAGE_MARKETING_CAMPAIGN). Keyless and its table has no creator
 * column, so a replay of a create that went through is found by the caller's own campaign event since the page loaded.
 * The database refuses an external id the tenant already recorded (23505, shown as a duplicate).
 */
export async function createCampaign(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CAMPAIGN_FIELDS);
  const parsed = parseCampaignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const same = { campaign_name: input.name, platform_code: input.platformCode, external_campaign_id: input.externalId };
  if (input.since && (await findOwnRecentEvent("marketing_campaign_created", input.since, same))) return marketingPage(formData);
  const { error } = await supabase.rpc("create_marketing_campaign", {
    p_campaign_name: input.name,
    p_platform_code: input.platformCode,
    p_external_campaign_id: input.externalId ?? undefined,
    p_started_at: input.startedAt ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return marketingPage(formData);
}

/** Run, pause, end or archive a campaign (advance_marketing_campaign); the database's table lists the moves. */
export async function advanceCampaign(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseCampaignMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_marketing_campaign", { p_campaign_id: input.campaignId, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getCampaignState(input.campaignId),
      error,
      (campaign) => campaign.status_code === input.to,
      (campaign) => campaign.status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  return marketingPage(formData);
}

/**
 * A lead's ad conversion (record_offline_conversion, MANAGE_MARKETING_CAMPAIGN): a qualified call or lead. The currency
 * is the company's and the ad click is the one the lead already holds, both read here as the caller, never taken from
 * the browser. It is recorded only: nothing is sent to an ad platform. A replay since the page loaded writes nothing.
 */
export async function recordConversion(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CONVERSION_FIELDS);
  const parsed = parseConversionForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const same = { conversion_event_type_code: input.typeCode, lead_id: input.leadId };
  if (input.since && (await findOwnRecentEvent("offline_conversion_created", input.since, same))) return leadPage(input.leadId, formData);
  const lead = await getLeadState(input.leadId);
  if (!lead) return { error: "denied", values };
  const currency = input.value === null ? null : await getTenantCurrency();
  if (input.value !== null && !currency) return { error: "invalid", values };
  const { error } = await supabase.rpc("record_offline_conversion", {
    p_conversion_event_type_code: input.typeCode,
    p_lead_id: input.leadId,
    p_attribution_click_id: lead.attribution_click_id ?? undefined,
    p_marketing_campaign_id: input.campaignId ?? undefined,
    p_conversion_value: input.value ?? undefined,
    p_currency_code: currency ?? undefined,
    p_conversion_at: input.conversionAt ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return leadPage(input.leadId, formData);
}
