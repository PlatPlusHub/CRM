"use server";

import { refresh } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import {
  findBookingItem,
  findCustomerDuplicates,
  findOwnBooking,
  findOwnQuotation,
  findPassenger,
  findOwnRecentEvent,
  findQuotationItem,
  findRecentInternalLink,
  findRecentVersion,
  getApprovalPrice,
  getApprovalStatus,
  getBookingItemFacts,
  getBookingItemState,
  getBookingState,
  getCampaignState,
  getDocumentState,
  getDocumentUploadPath,
  getLeadState,
  getManifestPassenger,
  getMergeTarget,
  getQuotationState,
  getTaskState,
  getTenantCurrency,
  getVersionPath,
} from "@/lib/crm";
import {
  documentFile,
  echo,
  parseArchiveForm,
  parseAssignForm,
  parseBulkAssignForm,
  parseBulkTaskForm,
  parseBookingForm,
  parseBookingItemForm,
  parseBookingItemMoveForm,
  parseBookingMoveForm,
  parseCampaignForm,
  parseCampaignMoveForm,
  parseConversionForm,
  parseConsentForm,
  parseContactForm,
  parseConvertForm,
  parseCustomerBranchForm,
  parseCustomerForm,
  parseDocumentForm,
  parseDistributeForm,
  parseFinanceRequestForm,
  parseFinanceReviewForm,
  parseFinanceWithdrawForm,
  parseHoldForm,
  parseInteractionForm,
  parseInternalLinkForm,
  parseLeadForm,
  parseManifestForm,
  parseMergeForm,
  parseMoveForm,
  parseNoteForm,
  parseNotificationReadForm,
  parsePassengerForm,
  parseQuotationForm,
  parseQuotationItemForm,
  parseQuotationMoveForm,
  parseQuotationRenewalForm,
  parseReassignForm,
  parseSupplierForm,
  parseTagForm,
  parseTaskAssignForm,
  parseServiceDetailForm,
  parseServiceDetailRemoval,
  parseTaskForm,
  parseTaskMoveForm,
  parseVersionForm,
  type AssignInput,
  type Parsed,
  type TaskAssignInput,
  type TaskMoveInput,
  type WriteError,
  writeError,
} from "@/lib/crm-forms";
import { getSession } from "@/lib/dal";
import { DETAIL_TABLES, isDetailKind, SERVICE_DETAILS } from "@/lib/service-details";
import { settle, writer } from "@/lib/writes";

/**
 * The FE-3 client writes. Each one runs as the signed-in user through the database's own write function, so the
 * permission, tenancy, catalog and RLS checks there decide; this layer only bounds the input, passes the form's
 * idempotency key and sorts the answer. A key already used for the same request returns the first result, so a
 * double submit, a retry after a lost reply or a replayed post writes once.
 */

type Duplicate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };
export type WriteState = { error: WriteError; values: Record<string, string>; duplicates?: Duplicate[] } | undefined;

/** What a form that stays on its page shows after a save: "Saved.", or a refusal with what was typed. */
export type SavedState = { saved: true; error?: undefined; values?: undefined } | (NonNullable<WriteState> & { saved?: undefined }) | undefined;
export type ClaimState = { error: "none" | "failed" } | undefined;
/** What a bulk action came to: how many records went through, and which were refused, each with its own reason. */
export type BulkResult = { error?: WriteError; done: number; refused: { id: string; error: WriteError }[] };

const LEAD_FIELDS = ["placement", "title", "leadSource", "serviceType", "priority", "customerName", "customerPhone", "expectedValue"] as const;
const INTERACTION_FIELDS = ["interactionType", "summary"] as const;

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

type Writer = NonNullable<Awaited<ReturnType<typeof writer>>>;

/**
 * One write per chosen record, in order, so every record keeps its own checks and its own event in the log. A refusal
 * never stops the rest: it is reported beside the record it belongs to, and what went through stays.
 */
async function writeEach<T>(parsed: Parsed<T[]>, idOf: (item: T) => string, write: (supabase: Writer, item: T) => Promise<WriteError | null>): Promise<BulkResult> {
  if (!parsed.ok) return { error: "invalid", done: 0, refused: [] };
  const supabase = await writer();
  if (!supabase) return { error: "denied", done: 0, refused: [] };
  const refused: BulkResult["refused"] = [];
  for (const item of parsed.value) {
    const error = await write(supabase, item);
    if (error) refused.push({ id: idOf(item), error });
  }
  refresh();
  return { done: parsed.value.length - refused.length, refused };
}

async function handLead(supabase: Writer, input: AssignInput) {
  const args = { p_lead_id: input.leadId, p_assignee_user_id: input.assigneeId, p_reason: input.reason ?? undefined };
  const { error } = await supabase.rpc(input.current ? "reassign_lead" : "assign_lead", args);
  if (!error) return null;
  return settle(
    getLeadState(input.leadId),
    error,
    (lead) => lead.assigned_user_id === input.assigneeId,
    (lead) => lead.assigned_user_id === input.current,
  );
}

/** Several leads of the list handed to one person: assignLead's own write, once per ticked lead. */
export async function assignLeads(formData: FormData): Promise<BulkResult> {
  return writeEach(parseBulkAssignForm(formData), (lead) => lead.leadId, handLead);
}

/** The first handler of a new lead (assign_lead, ASSIGN_LEAD) or a new one for a lead in work (reassign_lead, REASSIGN_LEAD). */
export async function assignLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ASSIGN_FIELDS);
  const parsed = parseAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const refused = await handLead(supabase, parsed.value);
  if (refused) return { error: refused, values };
  return leadPage(parsed.value.leadId, formData);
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
 * department and branch come from their placement. The form's idempotency key makes a resend return without a
 * second task.
 */
export async function createTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, TASK_FIELDS);
  const parsed = parseTaskForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("create_task", {
    p_title: input.title,
    p_task_type_code: input.typeCode,
    p_owner_user_id: input.ownerId ?? undefined,
    p_priority_code: input.priorityCode ?? undefined,
    p_description: input.description ?? undefined,
    p_due_at: input.dueAt ?? undefined,
    p_related_entity_type: input.relatedType ?? undefined,
    p_related_entity_id: input.relatedId ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error) return { error: writeError(error), values };
  return taskReturn(input.back, formData);
}

async function moveTask(supabase: Writer, input: Omit<TaskMoveInput, "back">) {
  const { error } = await supabase.rpc("advance_task", { p_task_id: input.taskId, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (!error) return null;
  return settle(
    getTaskState(input.taskId),
    error,
    (task) => task.task_status_code === input.to,
    (task) => task.task_status_code === input.from,
  );
}

async function handTask(supabase: Writer, input: Omit<TaskAssignInput, "back">) {
  const { error } = await supabase.rpc("assign_task", { p_task_id: input.taskId, p_owner_user_id: input.ownerId, p_reason: input.reason ?? undefined });
  if (!error) return null;
  return settle(
    getTaskState(input.taskId),
    error,
    (task) => task.owner_user_id === input.ownerId,
    (task) => task.owner_user_id === input.current,
  );
}

/** Several tasks of the list completed, cancelled or handed to one person: the single task's own write, once per task. */
export async function changeTasks(formData: FormData): Promise<BulkResult> {
  return writeEach(
    parseBulkTaskForm(formData),
    (task) => task.taskId,
    (supabase, task) => ("to" in task ? moveTask(supabase, task) : handTask(supabase, task)),
  );
}

/** Start, complete or cancel a task (advance_task, COMPLETE_TASK); the database's table lists the moves. */
export async function advanceTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseTaskMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const refused = await moveTask(supabase, parsed.value);
  if (refused) return { error: refused, values };
  return taskReturn(parsed.value.back, formData);
}

/** Hand a task to another person (assign_task, ASSIGN_TASK); the department and branch follow the new owner. */
export async function assignTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["owner", "reason"]);
  const parsed = parseTaskAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const refused = await handTask(supabase, parsed.value);
  if (refused) return { error: refused, values };
  return taskReturn(parsed.value.back, formData);
}

const CUSTOMER_FIELDS = ["customerType", "fullName", "primaryPhone", "primaryEmail", "whatsapp", "preferredContact", "marketingOptIn"] as const;
const CONTACT_FIELDS = ["contactType", "contactValue", "isPrimary"] as const;
const NOTE_FIELDS = ["noteText", "isPinned", "isConfidential"] as const;
const CONSENT_FIELDS = ["consentStatus", "consentChannel", "evidence"] as const;

const customerPage = (customerId: string, formData: FormData) => redirect({ href: `/app/customers/${customerId}`, locale: localeOf(formData) });

/**
 * A new customer (create_customer, CREATE_CUSTOMER). Before it writes, the people already holding the phone, email or
 * WhatsApp number are shown, and the form must be sent again with "create anyway" to add one more; the database itself
 * refuses a second customer on the same primary phone unless that is set. The form's idempotency key makes a resend
 * of a create that went through open the customer it made instead of a second (a resend that first meets the duplicate
 * list and is then sent with "create anyway" is a different request under the same key, which the database refuses).
 */
export async function createCustomer(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, CUSTOMER_FIELDS);
  const parsed = parseCustomerForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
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
    p_idempotency_key: input.key,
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

/** The branch a customer belongs to (reassign_customer_branch, VIEW_ALL_BRANCHES); it decides which branch staff see them. */
export async function moveCustomerBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["branchId"]);
  const parsed = parseCustomerBranchForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { customerId, branchId } = parsed.value;
  const { error } = await supabase.rpc("reassign_customer_branch", { p_customer_id: customerId, p_branch_id: branchId });
  if (error) return { error: writeError(error), values };
  return customerPage(customerId, formData);
}

/** One tag on or off a customer (CREATE_CUSTOMER) or a lead (its handler, or ASSIGN_LEAD). */
export async function setTag(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseTagForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { on, id, tagCode, add } = parsed.value;
  const { error } =
    on === "customer"
      ? await supabase.rpc(add ? "add_customer_tag" : "remove_customer_tag", { p_customer_id: id, p_tag_code: tagCode })
      : await supabase.rpc(add ? "add_lead_tag" : "remove_lead_tag", { p_lead_id: id, p_tag_code: tagCode });
  if (error) return { error: writeError(error), values: {} };
  return redirect({ href: on === "customer" ? `/app/customers/${id}` : `/app/leads/${id}`, locale: localeOf(formData) });
}

/** A note on a customer (add_customer_note); a confidential one is shown only to its writer and to tenant-wide readers. */
export async function addCustomerNote(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, NOTE_FIELDS);
  const parsed = parseNoteForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("add_customer_note", {
    p_customer_id: input.customerId,
    p_note_text: input.text,
    p_is_pinned: input.isPinned,
    p_is_confidential: input.isConfidential,
    p_idempotency_key: input.key,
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
  const { error } = await supabase.rpc("record_customer_consent", {
    p_customer_id: input.customerId,
    p_purpose_code: input.purposeCode,
    p_consent_status_code: input.statusCode,
    p_channel_code: input.channelCode,
    p_evidence: input.evidence ?? undefined,
    p_idempotency_key: input.key,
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
  if (input.value !== null && !currency) return { error: "noCurrency", values };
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

const QUOTATION_FIELDS = ["validUntil"] as const;
const ITEM_FIELDS = ["serviceType", "quantity", "unitPrice", "description", "category"] as const;

const quotationPage = (quotationId: string, formData: FormData) => redirect({ href: `/app/quotations/${quotationId}`, locale: localeOf(formData) });

/**
 * A new draft quotation for a customer, optionally from one of their leads (create_quotation, CREATE_QUOTATION). The
 * currency is the company's, read here as the caller; the number is the database's. Keyless, so a replay since the form
 * opened is found as the caller's own quotation for the same customer and lead, and opens it instead of adding another.
 */
export async function createQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, QUOTATION_FIELDS);
  const parsed = parseQuotationForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since ? await findOwnQuotation({ customerId: input.customerId, leadId: input.leadId, since: input.since }) : null;
  if (seen) return quotationPage(seen, formData);
  const currency = await getTenantCurrency();
  if (!currency) return { error: "noCurrency", values };
  const { data, error } = await supabase.rpc("create_quotation", {
    p_customer_id: input.customerId,
    p_lead_id: input.leadId ?? undefined,
    p_currency_code: currency,
    p_valid_until: input.validUntil ?? undefined,
  });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return quotationPage(data, formData);
}

/**
 * A line on a draft quotation (add_quotation_item, CREATE_QUOTATION); the database adds it to the total and refuses a
 * quotation that is no longer a draft. Keyless and its rows carry no author: a replay since the page loaded is found as
 * the same line on the same quotation, and writes nothing.
 */
export async function addQuotationItem(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ITEM_FIELDS);
  const parsed = parseQuotationItemForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findQuotationItem({ ...input, since: input.since }))) return quotationPage(input.quotationId, formData);
  const { error } = await supabase.rpc("add_quotation_item", {
    p_quotation_id: input.quotationId,
    p_service_type_code: input.serviceTypeCode,
    p_quantity: input.quantity,
    p_unit_price: input.unitPrice,
    p_description: input.description ?? undefined,
    p_program_category_code: input.category ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return quotationPage(input.quotationId, formData);
}

/** Send, accept, reject, expire, cancel or reopen a quotation (advance_quotation); the database's table and permissions decide. */
export async function advanceQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseQuotationMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_quotation", { p_quotation_id: input.quotationId, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getQuotationState(input.quotationId),
      error,
      (quotation) => quotation.quotation_status_code === input.to,
      (quotation) => quotation.quotation_status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  // A move dropped on the pipeline board goes back to the board, which reloads with the card in its new column.
  if (formData.get("back") === "board") return redirect({ href: "/app/quotations/board", locale: localeOf(formData) });
  return quotationPage(input.quotationId, formData);
}

/** A later last day for a sent quotation (renew_quotation, SEND_QUOTATION); a replay finds the day already set. */
export async function renewQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["validUntil"]);
  const parsed = parseQuotationRenewalForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("renew_quotation", { p_quotation_id: input.quotationId, p_valid_until: input.validUntil });
  if (error) {
    const refused = await settle(
      getQuotationState(input.quotationId),
      error,
      (quotation) => quotation.valid_until !== null && Date.parse(quotation.valid_until) === Date.parse(input.validUntil),
      (quotation) => quotation.quotation_status_code === "sent",
    );
    if (refused) return { error: refused, values };
  }
  return quotationPage(input.quotationId, formData);
}

const BOOKING_FIELDS = ["placement", "title", "travelStart", "travelEnd", "country", "city"] as const;
const BOOKING_ITEM_FIELDS = ["serviceType", "costAmount", "sellingAmount", "supplier", "financeApproval"] as const;
const PASSENGER_FIELDS = ["passengerId", "firstName", "familyName", "passengerType", "birthDate", "nationality", "passportNumber", "passportExpiry"] as const;

const bookingPage = (bookingId: string, formData: FormData) => redirect({ href: `/app/bookings/${bookingId}`, locale: localeOf(formData) });

/**
 * A new draft booking for a customer: direct, from an accepted quotation or from a booking-ready lead (create_booking,
 * CREATE_BOOKING). The reference is the database's, and the caller becomes the owner. Keyless, so a replay since the
 * form opened is found as the caller's own booking for the same customer, quotation and lead, and opens it instead.
 */
export async function createBooking(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, BOOKING_FIELDS);
  const parsed = parseBookingForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since
    ? await findOwnBooking({ customerId: input.customerId, quotationId: input.quotationId, leadId: input.leadId, since: input.since })
    : null;
  if (seen) return bookingPage(seen, formData);
  const { data, error } = await supabase.rpc("create_booking", {
    p_customer_id: input.customerId,
    p_quotation_id: input.quotationId ?? undefined,
    p_lead_id: input.leadId ?? undefined,
    p_branch_id: input.branchId,
    p_department_id: input.departmentId,
    p_title: input.title,
    p_travel_start_date: input.travelStart ?? undefined,
    p_travel_end_date: input.travelEnd ?? undefined,
    p_destination_country_code: input.countryCode ?? undefined,
    p_destination_city: input.city ?? undefined,
  });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return bookingPage(data, formData);
}

/** Submit, approve, confirm, issue, complete or cancel a booking (advance_booking); the database's table and permissions decide. */
export async function advanceBooking(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseBookingMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_booking", { p_booking_id: input.bookingId, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(
      getBookingState(input.bookingId),
      error,
      (booking) => booking.booking_status_code === input.to,
      (booking) => booking.booking_status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  if (formData.get("back") === "board") return redirect({ href: "/app/bookings/board", locale: localeOf(formData) });
  return bookingPage(input.bookingId, formData);
}

/**
 * A service line on a booking (create_booking_item, CREATE_BOOKING_ITEM) in the company's currency; the database
 * refuses a completed or cancelled booking. Keyless: a replay since the page loaded is found as the caller's same line.
 */
export async function addBookingItem(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, BOOKING_ITEM_FIELDS);
  const parsed = parseBookingItemForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findBookingItem({ ...input, since: input.since }))) return bookingPage(input.bookingId, formData);
  const { error } = await supabase.rpc("create_booking_item", {
    p_booking_id: input.bookingId,
    p_service_type_code: input.serviceTypeCode,
    p_currency_code: input.currencyCode,
    p_cost_amount: input.costAmount,
    p_selling_amount: input.sellingAmount,
    p_supplier_id: input.supplierId ?? undefined,
    p_finance_approval_required: input.financeApproval,
  });
  if (error) return { error: writeError(error), values };
  return bookingPage(input.bookingId, formData);
}

/** Move a booking item (advance_booking_item, UPDATE_BOOKING_ITEM_STATUS); a cancel carries its reason code. */
export async function advanceBookingItem(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason", "cancellationReason"]);
  const parsed = parseBookingItemMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_booking_item", {
    p_booking_item_id: input.itemId,
    p_to_status: input.to,
    p_reason: input.reason ?? undefined,
    p_cancellation_reason_code: input.cancellationCode ?? undefined,
  });
  if (error) {
    const refused = await settle(
      getBookingItemState(input.itemId),
      error,
      (item) => item.base_status_code === input.to,
      (item) => item.base_status_code === input.from,
    );
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

/**
 * A traveller on a booking item: one of the customer's passengers on file, or a new one (create_passenger), linked to
 * the item (link_passenger_to_booking_item); both need CREATE_BOOKING_ITEM. A replay finds the traveller added since
 * the page loaded, and linking one already linked writes nothing.
 */
export async function addPassenger(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, PASSENGER_FIELDS);
  const parsed = parsePassengerForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  let passengerId = input.passengerId;
  if (!passengerId && input.firstName && input.familyName) {
    const name = { customerId: input.customerId, firstName: input.firstName, familyName: input.familyName };
    passengerId = input.since ? await findPassenger({ ...name, since: input.since }) : null;
    if (!passengerId) {
      const { data, error } = await supabase.rpc("create_passenger", {
        p_customer_id: input.customerId,
        p_first_name: input.firstName,
        p_family_name: input.familyName,
        p_passenger_type_code: input.typeCode ?? undefined,
        p_date_of_birth: input.birthDate ?? undefined,
        p_nationality_code: input.nationality ?? undefined,
        p_passport_number: input.passportNumber ?? undefined,
        p_passport_expiry_date: input.passportExpiry ?? undefined,
      });
      if (error || !data) return { error: error ? writeError(error) : "failed", values };
      passengerId = data;
    }
  }
  if (!passengerId) return { error: "invalid", values };
  const { error } = await supabase.rpc("link_passenger_to_booking_item", { p_booking_item_id: input.itemId, p_passenger_id: passengerId });
  if (error) return { error: writeError(error), values };
  return bookingPage(input.bookingId, formData);
}

const DOCUMENT_FIELDS = ["targetType", "targetId", "documentType", "title", "expiresOn", "confidential"] as const;

/** A storage refusal that only says the object is already there: a resend of an upload that reached storage once. */
const alreadyStored = (error: { message?: string; statusCode?: string | number } & object) => String(error.statusCode ?? "") === "409" || /already exists/i.test(error.message ?? "");

/**
 * Upload a document (upload_document, then its file to the private documents bucket at the path the new version names;
 * the storage policies accept an object only there). The table's own replay check is the caller's document_uploaded
 * event for the same type and target since the form was drawn: a resend finds that document and only retries the file,
 * which also repairs a first send whose file did not reach storage. A file the browser kept is never written twice.
 */
export async function uploadDocument(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, DOCUMENT_FIELDS);
  const parsed = parseDocumentForm(formData);
  const file = documentFile(formData.get("file"));
  if (!parsed.ok || !file) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const replay = input.since
    ? await findOwnRecentEvent("document_uploaded", input.since, { document_type_code: input.typeCode, link_target_type: input.targetType, link_target_id: input.targetId })
    : null;
  let id = replay;
  if (!id) {
    const { data, error } = await supabase.rpc("upload_document", {
      p_document_type_code: input.typeCode,
      p_title: input.title,
      p_file_name: file.fileName,
      p_file_type_code: file.fileTypeCode,
      p_file_size: file.size,
      p_link_target_type: input.targetType,
      p_link_target_id: input.targetId,
      p_expires_at: input.expiresAt ?? undefined,
      p_is_confidential: input.isConfidential,
    });
    if (error) return { error: writeError(error), values };
    id = data;
  }
  const path = await getDocumentUploadPath(id);
  if (!path) return { error: "failed", values };
  const { error: stored } = await supabase.storage.from("documents").upload(path, file.file, { contentType: file.contentType, upsert: false });
  if (stored && !alreadyStored(stored)) return { error: "failed", values };
  return redirect({ href: "/app/documents", locale: localeOf(formData) });
}

const documentPage = (documentId: string, formData: FormData) => redirect({ href: `/app/documents/${documentId}`, locale: localeOf(formData) });

/**
 * A new version of a document (add_document_version, CREATE_DOCUMENT_VERSION), then its file at the path the version
 * names. Keyless, so a resend finds the version of the same file name added since the form opened and only retries the
 * file; a file already stored is never written twice.
 */
export async function addDocumentVersion(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, []);
  const parsed = parseVersionForm(formData);
  const file = documentFile(formData.get("file"));
  if (!parsed.ok || !file) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const replay = input.since ? await findRecentVersion(input.documentId, file.fileName, input.since) : null;
  let path = replay?.storage_path ?? null;
  if (!replay) {
    const { data, error } = await supabase.rpc("add_document_version", {
      p_document_id: input.documentId,
      p_file_name: file.fileName,
      p_file_type_code: file.fileTypeCode,
      p_file_size: file.size,
    });
    if (error) return { error: writeError(error), values };
    path = await getVersionPath(data);
  }
  if (!path) return { error: "failed", values };
  const { error: stored } = await supabase.storage.from("documents").upload(path, file.file, { contentType: file.contentType, upsert: false });
  if (stored && !alreadyStored(stored)) return { error: "failed", values };
  return documentPage(input.documentId, formData);
}

/** Archive a document with its reason (archive_document, ARCHIVE_DOCUMENT); a resend finds it archived. */
export async function archiveDocument(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseArchiveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("archive_document", { p_document_id: input.documentId, p_reason: input.reason });
  if (error) {
    const refused = await settle(getDocumentState(input.documentId), error, (doc) => doc.is_archived, () => true);
    if (refused) return { error: refused, values };
  }
  return documentPage(input.documentId, formData);
}

/** Place or release a document's legal hold with its reason (set_document_legal_hold); a resend finds the state asked for. */
export async function setDocumentHold(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseHoldForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("set_document_legal_hold", { p_document_id: input.documentId, p_active: input.active, p_reason: input.reason });
  if (error) {
    const refused = await settle(getDocumentState(input.documentId), error, (doc) => doc.legal_hold_active === input.active, () => true);
    if (refused) return { error: refused, values };
  }
  return documentPage(input.documentId, formData);
}

/** Hand a booked service to new owners with a reason (reassign_booking_item, REASSIGN_BOOKING_ITEM); an empty owner stays. */
export async function reassignBookingItem(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["owner", "salesOwner", "operationalOwner", "reason"]);
  const parsed = parseReassignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("reassign_booking_item", {
    p_booking_item_id: input.itemId,
    p_owner_user_id: input.ownerId ?? undefined,
    p_sales_owner_user_id: input.salesOwnerId ?? undefined,
    p_operational_owner_user_id: input.operationalOwnerId ?? undefined,
    p_reason: input.reason,
  });
  if (error) {
    const refused = await settle(
      getBookingItemFacts(input.itemId),
      error,
      (item) =>
        (!input.ownerId || item.owner_user_id === input.ownerId) &&
        (!input.salesOwnerId || item.sales_owner_user_id === input.salesOwnerId) &&
        (!input.operationalOwnerId || item.operational_owner_user_id === input.operationalOwnerId),
      () => true,
    );
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

/** Point a manifest entry at the right passenger with a reason (correct_passenger_manifest, CORRECT_PASSENGER_MANIFEST). */
export async function correctManifest(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["passengerId", "reason"]);
  const parsed = parseManifestForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("correct_passenger_manifest", {
    p_booking_item_passenger_id: input.linkId,
    p_new_passenger_id: input.passengerId,
    p_reason: input.reason,
  });
  if (error) {
    const refused = await settle(
      getManifestPassenger(input.linkId).then((id) => (id ? { id } : null)),
      error,
      (now) => now.id === input.passengerId,
      () => true,
    );
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

/**
 * Name the branch and department that fulfil a booked service (link_internal_supplier, ASSIGN_SUPPLIER). Each link is a
 * new history row, so a resend finds the link to the same unit made since the form opened and writes nothing.
 */
export async function linkInternalSupplier(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["placement", "reason"]);
  const parsed = parseInternalLinkForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findRecentInternalLink(input.itemId, input.since, input.branchId, input.departmentId))) return bookingPage(input.bookingId, formData);
  const { error } = await supabase.rpc("link_internal_supplier", {
    p_booking_item_id: input.itemId,
    p_provider_branch_id: input.branchId,
    p_provider_department_id: input.departmentId,
    p_reason: input.reason ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return bookingPage(input.bookingId, formData);
}

/** Ask finance to approve a booked service (request_finance_approval, CREATE_BOOKING_ITEM); a resend finds it pending. */
export async function requestFinanceApproval(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseFinanceRequestForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("request_finance_approval", { p_booking_item_id: input.itemId, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(getBookingItemFacts(input.itemId), error, (item) => item.finance_approval_status_code === "pending", () => true);
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

/**
 * Decide a pending finance request (review_finance_approval): approve or reject needs APPROVE_FINANCE, a requester's
 * cancel needs CREATE_BOOKING_ITEM; the database checks which. A resend finds the request already so decided.
 */
export async function reviewFinanceApproval(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseFinanceReviewForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  // An approval is of the price on the page: when it changed since, or cannot be read, the approver looks again first.
  if (input.decision === "approved" && (await getApprovalPrice(input.approvalId)) !== input.seen) return { error: "stale", values };
  const { error } = await supabase.rpc("review_finance_approval", {
    p_approval_request_id: input.approvalId,
    p_decision: input.decision,
    p_reason: input.reason ?? undefined,
  });
  if (error) {
    const refused = await settle(
      getApprovalStatus(input.approvalId).then((status) => (status ? { status } : null)),
      error,
      (now) => now.status === input.decision,
      (now) => now.status === "pending",
    );
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

/** Drop a booked service's finance approval requirement with a reason (withdraw_finance_approval, WITHDRAW_FINANCE_APPROVAL). */
export async function withdrawFinanceApproval(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseFinanceWithdrawForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("withdraw_finance_approval", { p_booking_item_id: input.itemId, p_reason: input.reason });
  if (error) {
    const refused = await settle(getBookingItemFacts(input.itemId), error, (item) => !item.finance_approval_required, () => true);
    if (refused) return { error: refused, values };
  }
  return bookingPage(input.bookingId, formData);
}

const SUPPLIER_FIELDS = ["supplierName", "supplierType", "phone", "email", "paymentTerm", "creditLimit"] as const;

/**
 * Add a supplier (create_supplier). A credit limit is in the company currency and needs MANAGE_SUPPLIER_CREDIT, which
 * the database checks. The table keeps no author, so a resent form finds the caller's own supplier_created event.
 */
export async function createSupplier(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, SUPPLIER_FIELDS);
  const parsed = parseSupplierForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const suppliersPage = () => redirect({ href: "/app/suppliers", locale: localeOf(formData) });
  if (input.since && (await findOwnRecentEvent("supplier_created", input.since, { name: input.name, supplier_type_code: input.typeCode }))) return suppliersPage();
  const currency = input.creditLimit === null ? null : await getTenantCurrency();
  if (input.creditLimit !== null && !currency) return { error: "noCurrency", values };
  const { error } = await supabase.rpc("create_supplier", {
    p_name: input.name,
    p_supplier_type_code: input.typeCode,
    p_phone: input.phone ?? undefined,
    p_email: input.email ?? undefined,
    p_payment_term_code: input.paymentTermCode ?? undefined,
    p_credit_limit_amount: input.creditLimit ?? undefined,
    p_credit_limit_currency_code: currency ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return suppliersPage();
}

/**
 * Notifications marked read: one, or every unread one. No function: staff hold UPDATE on is_read and read_at alone
 * (202607056100), and the policy pins the row to the caller, so only the caller's own rows change. A replay finds them
 * read and changes none.
 */
export async function markNotificationsRead(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseNotificationReadForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { id, view } = parsed.value;
  let unread = supabase.from("notifications").update({ is_read: true, read_at: new Date().toISOString() }).eq("is_read", false);
  if (id) unread = unread.eq("id", id);
  const { error } = await unread;
  if (error) return { error: writeError(error), values: {} };
  return redirect({ href: view === "unread" ? "/app/notifications?view=unread" : "/app/notifications", locale: localeOf(formData) });
}

/**
 * Add one typed service detail (G7) to a booking item: a direct insert into the kind's table, which
 * app.guard_service_detail_change checks (the item open and visible, the service type, the passenger on the item,
 * CREATE_BOOKING_ITEM) and RLS scopes. The tenant is the item's own. Keyless, so a replay since the form opened finds a
 * live detail of the same kind on the item with the same values and opens the booking instead of adding it twice.
 */
export async function addServiceDetail(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const kind = String(formData.get("kind") ?? "");
  const values = echo(formData, isDetailKind(kind) ? SERVICE_DETAILS[kind].fields.map((f) => f.name) : []);
  const parsed = parseServiceDetailForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const table = DETAIL_TABLES[input.kind];
  const { data: item, error: itemError } = await supabase.from("booking_items").select("tenant_id").eq("id", input.itemId).maybeSingle();
  if (itemError) return { error: writeError(itemError), values };
  if (!item) return { error: "denied", values };
  if (input.since) {
    const { data: recent } = await supabase.from(table).select("*").eq("booking_item_id", input.itemId).eq("is_active", true).gte("created_at", input.since);
    const same = ((recent ?? []) as unknown as Record<string, unknown>[]).some((row) => Object.entries(input.values).every(([name, value]) => sameDetailValue(row[name] ?? null, value)));
    if (same) return bookingPage(input.bookingId, formData);
  }
  const row = { ...input.values, booking_item_id: input.itemId, tenant_id: item.tenant_id };
  const { error } = await supabase.from(table).insert(row as never);
  if (error) return { error: writeError(error), values };
  return bookingPage(input.bookingId, formData);
}

/** A stored detail value equals a parsed one; timestamps compare as instants, since the database writes its own form. */
function sameDetailValue(stored: unknown, parsed: unknown) {
  if (stored === parsed) return true;
  if (typeof stored !== "string" || typeof parsed !== "string" || !stored.includes("T") || !parsed.includes("T")) return false;
  const a = Date.parse(stored);
  return !Number.isNaN(a) && a === Date.parse(parsed);
}

/**
 * Remove one live service detail: is_active false and nothing else; the guard stamps who and when, refuses a closed
 * item and keeps the row for history (no delete is granted). A detail already removed, as by a resent form, is done.
 */
export async function removeServiceDetail(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseServiceDetailRemoval(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const input = parsed.value;
  const table = DETAIL_TABLES[input.kind];
  const { data, error } = await supabase
    .from(table)
    .update({ is_active: false } as never)
    .eq("id", input.detailId)
    .eq("booking_item_id", input.itemId)
    .eq("is_active", true)
    .select("id");
  if (error) return { error: writeError(error), values: {} };
  if (!data?.length) {
    const { data: row, error: readError } = await supabase.from(table).select("is_active").eq("id", input.detailId).maybeSingle();
    if (readError) return { error: writeError(readError), values: {} };
    if (!row) return { error: "denied", values: {} };
    if ((row as { is_active: boolean }).is_active) return { error: "stale", values: {} };
  }
  return bookingPage(input.bookingId, formData);
}
