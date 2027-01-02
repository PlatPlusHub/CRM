"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import type { SavedState, WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { findNewBranch, findNewDepartment, findNewMember, findOwnGrant, findOwnPlacement } from "@/lib/crm";
import {
  echo,
  HOURS_FIELDS,
  parseAccountSecurityForm,
  parseBranchAssignForm,
  parseBranchEditForm,
  parseBranchForm,
  parseBranchHoursForm,
  parseDepartmentEditForm,
  parseDepartmentForm,
  parseFeatureChanges,
  parseFeatureGroupForm,
  parseGroupCode,
  parseHandoverForm,
  parseHolidayForm,
  parseHolidayRemoveForm,
  parseListValueForm,
  parseMemberFeatureChanges,
  parseMemberEditForm,
  parseRoleAssignForm,
  parseRoleRevokeForm,
  parseStructureActiveForm,
  parseUserForm,
  type SecurityAction,
  type WriteError,
  writeError,
} from "@/lib/crm-forms";
import { getStaff } from "@/lib/dal";
import { writer } from "@/lib/writes";

// FE-9: the company admin writes. Each goes through its own RPC as the signed-in user: the database checks the key
// (MANAGE_USERS, MANAGE_BRANCHES, MANAGE_DEPARTMENTS), the tenant and the catalog codes. None takes an idempotency key,
// so a create is replay-checked against what was made since the form opened; revoking an ended grant changes nothing.

const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

/** An invitation (create_tenant_user): the member exists with no sign-in until they accept with this email. */
export async function createMember(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["fullName", "email", "phone"]);
  const parsed = parseUserForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since ? await findNewMember({ email: input.email, since: input.since }) : null;
  if (seen) return page(`/app/admin/users/${seen}`, formData);
  const { data, error } = await supabase.rpc("create_tenant_user", { p_email: input.email, p_full_name: input.fullName, p_phone: input.phone ?? undefined });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`/app/admin/users/${data}`, formData);
}

/** A member's name and phone (update_tenant_user); the sign-in email is fixed, since it is who they sign in as. */
export async function updateMember(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["fullName", "phone"]);
  const parsed = parseMemberEditForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { userId, fullName, phone } = parsed.value;
  const { error } = await supabase.rpc("update_tenant_user", { p_user_id: userId, p_full_name: fullName, p_phone: phone });
  if (error) return { error: writeError(error), values };
  return page(`/app/admin/users/${userId}`, formData);
}

/** Everything a member has open, handed to one colleague in one step (hand_over_work); a second send finds nothing left. */
export async function handOverWork(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["toUserId", "reason"]);
  const parsed = parseHandoverForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { userId, toUserId, reason } = parsed.value;
  const { error } = await supabase.rpc("hand_over_work", { p_from_user_id: userId, p_to_user_id: toUserId, p_reason: reason });
  if (error) return { error: writeError(error), values };
  return page(`/app/admin/users/${userId}`, formData);
}

/** A role for a member (assign_user_role) over the company, one branch or one department. */
export async function assignRole(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["role", "scope"]);
  const parsed = parseRoleAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const back = `/app/admin/users/${input.userId}`;
  if (input.since && (await findOwnGrant({ userId: input.userId, roleCode: input.roleCode, since: input.since }))) return page(back, formData);
  const { scope } = input;
  const { error } = await supabase.rpc("assign_user_role", {
    p_user_id: input.userId,
    p_role_code: input.roleCode,
    p_scope_type: scope.type,
    p_branch_id: scope.type === "branch" ? scope.branchId : undefined,
    p_department_id: scope.type === "department" ? scope.departmentId : undefined,
  });
  if (error) return { error: writeError(error), values };
  return page(back, formData);
}

/** Ending one role grant (revoke_user_role); it stays on record. Ending an ended grant changes nothing. */
export async function revokeRole(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseRoleRevokeForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { error } = await supabase.rpc("revoke_user_role", { p_assignment_id: parsed.value.assignmentId });
  if (error) return { error: writeError(error), values: {} };
  return page(`/app/admin/users/${parsed.value.userId}`, formData);
}

/** What a tick form shows after a save: nothing yet, "Saved.", or a refusal (`partly` when some of it was saved first). */
export type FeatureState = { saved: true } | { error: WriteError; partly?: boolean } | undefined;

/**
 * Runs the calls in order and stops at the first refusal. The page is read again whenever something was saved, so the
 * ticks show what the database holds and what is left stays marked as not saved.
 */
async function saveTicks(calls: (() => PromiseLike<{ error: Parameters<typeof writeError>[0] | null }>)[]): Promise<FeatureState> {
  for (const [done, call] of calls.entries()) {
    const { error } = await call();
    if (!error) continue;
    if (done > 0) refresh();
    return { error: writeError(error), partly: done > 0 };
  }
  refresh();
  return { saved: true };
}

/**
 * The changed ticks of one or more members (set_member_features): one transaction per member, so a member is saved
 * whole or not at all. The database checks the key, step-up, the org chart and that the caller holds what it grants.
 */
export async function saveMemberFeatures(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
  const parsed = parseMemberFeatureChanges(formData);
  if (!parsed.ok) return { error: "invalid" };
  const supabase = await writer();
  if (!supabase) return { error: "denied" };
  return saveTicks(parsed.value.map(({ userId, on, off }) => () => supabase.rpc("set_member_features", { p_user_id: userId, p_keys_on: on, p_keys_off: off })));
}

/** The features the whole company uses (switch_features). */
export async function saveCompanyFeatures(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
  const parsed = parseFeatureChanges(formData);
  if (!parsed.ok) return { error: "invalid" };
  const supabase = await writer();
  if (!supabase) return { error: "denied" };
  const { on, off } = parsed.value;
  const calls = [
    { keys: on, isOn: true },
    { keys: off, isOn: false },
  ].filter((c) => c.keys.length > 0);
  return saveTicks(calls.map(({ keys, isOn }) => () => supabase.rpc("switch_features", { p_permission_keys: keys, p_is_enabled: isOn })));
}

const NO_NAME = null as unknown as string; // the generated types miss that these arguments may be null

/** A group's name, place and features: ticked ones move in, unticked ones go back to the group they came from. */
export async function saveFeatureGroup(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
  const code = parseGroupCode(formData);
  const parsed = parseFeatureGroupForm(formData);
  if (!code || !parsed.ok) return { error: "invalid" };
  const supabase = await writer();
  if (!supabase) return { error: "denied" };
  const { name, sortOrder, on, off } = parsed.value;
  return saveTicks([
    () => supabase.rpc("save_feature_group", { p_code: code, p_name: name ?? NO_NAME, p_sort_order: sortOrder }),
    ...(on.length > 0 ? [() => supabase.rpc("move_features", { p_permission_keys: on, p_group_code: code })] : []),
    ...(off.length > 0 ? [() => supabase.rpc("move_features", { p_permission_keys: off, p_group_code: NO_NAME })] : []),
  ]);
}

/** A new group, opened at once so its features can be ticked. */
export async function addFeatureGroup(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["name", "sortOrder"]);
  const parsed = parseFeatureGroupForm(formData);
  if (!parsed.ok || !parsed.value.name) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { data, error } = await supabase.rpc("save_feature_group", { p_code: NO_NAME, p_name: parsed.value.name, p_sort_order: parsed.value.sortOrder });
  if (error) return { error: writeError(error), values };
  return page(`/app/admin/features?view=groups&group=${encodeURIComponent(data)}`, formData);
}

/** Takes a company's own group away, after its features go back to the groups they came from. */
export async function removeFeatureGroup(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const code = parseGroupCode(formData);
  if (!code) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const catalog = await supabase.rpc("feature_catalog");
  if (catalog.error) return { error: writeError(catalog.error), values: {} };
  const keys = catalog.data.filter((f) => f.group_code === code).map((f) => f.permission_key);
  if (keys.length > 0) {
    const { error } = await supabase.rpc("move_features", { p_permission_keys: keys, p_group_code: NO_NAME });
    if (error) return { error: writeError(error), values: {} };
  }
  const { error } = await supabase.rpc("remove_feature_group", { p_code: code });
  if (error) return { error: writeError(error), values: {} };
  return page("/app/admin/features?view=groups", formData);
}

/** One choice of a company list: its name, place and whether it is offered, or a new one (save_list_value). */
export async function saveListValue(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["name", "sortOrder", "isActive"]);
  const parsed = parseListValueForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { list, code, label, sortOrder, isActive } = parsed.value;
  const { error } = await supabase.rpc("save_list_value", { p_list_code: list, p_code: code ?? NO_NAME, p_label: label, p_sort_order: sortOrder, p_is_active: isActive });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}

/** A placement in a branch, optionally in one of its departments (assign_user_branch). */
export async function placeMember(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["place", "primary", "transferType"]);
  const parsed = parseBranchAssignForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const back = `/app/admin/users/${input.userId}`;
  if (input.since && (await findOwnPlacement({ userId: input.userId, branchId: input.branchId, since: input.since }))) return page(back, formData);
  const { error } = await supabase.rpc("assign_user_branch", {
    p_user_id: input.userId,
    p_branch_id: input.branchId,
    p_department_id: input.departmentId ?? undefined,
    p_is_primary: input.isPrimary,
    p_transfer_type_code: input.transferTypeCode ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return page(back, formData);
}

/** A new branch (create_branch, MANAGE_BRANCHES). */
export async function createBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["branchName", "slug", "phone", "address"]);
  const parsed = parseBranchForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findNewBranch({ slug: input.slug, since: input.since }))) return page("/app/admin/branches", formData);
  const { error } = await supabase.rpc("create_branch", { p_name: input.name, p_slug: input.slug, p_primary_phone: input.phone ?? undefined, p_address: input.address ?? undefined });
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

/** A new department in a branch (create_department, MANAGE_DEPARTMENTS). */
export async function createDepartment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["branchId", "departmentType", "departmentName"]);
  const parsed = parseDepartmentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findNewDepartment({ branchId: input.branchId, name: input.name, since: input.since }))) return page("/app/admin/branches", formData);
  const { error } = await supabase.rpc("create_department", { p_branch_id: input.branchId, p_department_type_code: input.typeCode, p_name: input.name });
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

type SecurityError = "unsure" | "invalid" | "denied" | "rateLimited" | "noEmail" | "failed";
export type SecurityState = { error: SecurityError; values: Record<string, string> } | { done: SecurityAction } | undefined;

/**
 * Account control (SPEC-356): suspend, unsuspend, a password-reset email, a TOTP reset or the invitation of a member who
 * has no sign-in yet, through the user-security Edge Function, the only holder of the Auth admin key. The function asks
 * the database first (request_user_security_action, as the signed-in user), which decides the key, the tenant, the chart
 * and the rate limit, and keeps the optional note. A refusal gives the typed note back.
 */
export async function userSecurity(_prev: SecurityState, formData: FormData): Promise<SecurityState> {
  const refuse = (error: SecurityError) => ({ error, values: echo(formData, ["reason"]) });
  const parsed = parseAccountSecurityForm(formData);
  if (!parsed.ok) return refuse("invalid");
  const { userId, action, reason } = parsed.value;
  const supabase = await writer();
  if (!supabase) return refuse("denied");
  const { error } = await supabase.functions.invoke("user-security", { body: { user_id: userId, action, reason } });
  if (error) {
    if (!(error instanceof FunctionsHttpError)) return refuse("failed");
    const status = (error.context as Response).status;
    if (status === 429) return refuse("rateLimited");
    if (status === 409) return refuse("noEmail");
    if (status === 401 || status === 403) return refuse("denied");
    if (status === 400) {
      const body = (await (error.context as Response).json().catch(() => null)) as { error?: string } | null;
      return refuse(body?.error === "invalid" ? "invalid" : "denied");
    }
    return refuse("failed");
  }
  // A suspension changes the page (the member reads as inactive); a reset or an invitation only sends or clears, so it says so in place.
  if (action === "suspend" || action === "unsuspend") return page(`/app/admin/users/${userId}`, formData);
  return { done: action };
}

/** Ending one placement (end_user_branch); it stays on record with its end date. Ending an ended one changes nothing. */
export async function endPlacement(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseRoleRevokeForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { error } = await supabase.rpc("end_user_branch", { p_assignment_id: parsed.value.assignmentId });
  if (error) return { error: writeError(error), values: {} };
  return page(`/app/admin/users/${parsed.value.userId}`, formData);
}

/** A branch's name, phone and address (update_branch). The short name stays: links and reports already carry it. */
export async function updateBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["branchName", "phone", "address"]);
  const parsed = parseBranchEditForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { branchId, name, phone, address } = parsed.value;
  // The database keeps the old value for a blank one, which is how the type (not shown here) is left as it is.
  const { error } = await supabase.rpc("update_branch", { p_branch_id: branchId, p_name: name, p_branch_type: "", p_primary_phone: phone, p_address: address });
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

/** A branch's opening hours (set_branch_hours replaces the whole set, so a repeat changes nothing). */
export async function saveBranchHours(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, HOURS_FIELDS);
  const parsed = parseBranchHoursForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { error } = await supabase.rpc("set_branch_hours", { p_branch_id: parsed.value.branchId, p_periods: parsed.value.periods });
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

/** A holiday, written as the signed-in user; the same day, place and name twice is one holiday, as last given. */
export async function addHoliday(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["holidayName", "holidayDate", "holidayBranch", "recurring"]);
  const parsed = parseHolidayForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const staff = await getStaff();
  if (!staff) return { error: "denied", values };
  const { name, date, branchId, recurring } = parsed.value;
  const { error } = await supabase
    .from("holidays")
    .upsert(
      { tenant_id: staff.tenant_id, branch_id: branchId, name, holiday_date: date, is_recurring: recurring },
      { onConflict: "tenant_id,branch_id,name,holiday_date" },
    );
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

/** Takes a holiday off the list (remove_holiday). */
export async function removeHoliday(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseHolidayRemoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { error } = await supabase.rpc("remove_holiday", { p_holiday_id: parsed.value.holidayId });
  if (error) return { error: writeError(error), values: {} };
  return page("/app/admin/branches", formData);
}

/** A department's name and type (update_department). */
export async function updateDepartment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["departmentName", "departmentType"]);
  const parsed = parseDepartmentEditForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { departmentId, name, typeCode } = parsed.value;
  const { error } = await supabase.rpc("update_department", { p_department_id: departmentId, p_name: name, p_department_type_code: typeCode });
  if (error) return { error: writeError(error), values };
  return page("/app/admin/branches", formData);
}

/** Closing or reopening a branch or department (set_branch_active, set_department_active); nothing on record is lost. */
export async function setStructureActive(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseStructureActiveForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { kind, id, active } = parsed.value;
  const { error } =
    kind === "branch"
      ? await supabase.rpc("set_branch_active", { p_branch_id: id, p_is_active: active })
      : await supabase.rpc("set_department_active", { p_department_id: id, p_is_active: active });
  if (error) return { error: writeError(error), values: {} };
  return page("/app/admin/branches", formData);
}
