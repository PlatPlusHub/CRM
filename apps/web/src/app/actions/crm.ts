"use server";

import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { echo, parseInteractionForm, parseLeadForm, type WriteError, writeError } from "@/lib/crm-forms";
import { getMfaState, getSession } from "@/lib/dal";

/**
 * The FE-3 client writes. Each one runs as the signed-in user through the database's own write function, so the
 * permission, tenancy, catalog and RLS checks there decide; this layer only bounds the input, passes the form's
 * idempotency key and sorts the answer. A key already used for the same request returns the first result, so a
 * double submit, a retry after a lost reply or a replayed post writes once.
 */

export type WriteState = { error: WriteError; values: Record<string, string> } | undefined;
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
