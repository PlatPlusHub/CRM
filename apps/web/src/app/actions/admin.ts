"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import type { WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { findNewBranch, findNewDepartment, findNewMember, findOwnGrant, findOwnPlacement, getPermissionSaveState } from "@/lib/crm";
import {
  echo,
  parseBranchAssignForm,
  parseBranchEditForm,
  parseBranchForm,
  parseDepartmentEditForm,
  parseDepartmentForm,
  parseMemberEditForm,
  parseRoleAssignForm,
  parsePermissionsForm,
  parseRoleRevokeForm,
  parseStructureActiveForm,
  planPermissionChanges,
  parseUserForm,
  writeError,
} from "@/lib/crm-forms";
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

/**
 * One member's permission ticks (SPEC-356 G20), saved through the override RPCs. What may change and the live override
 * ids are re-read here, never taken from the form; the database still checks the key, step-up, the org chart and that the
 * caller holds what it grants. There is no batch RPC, so the writes run in order: each is idempotent and the plan is
 * recomputed from fresh state, so saving again after a partial refusal converges on the ticked state.
 */
export async function savePermissions(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parsePermissionsForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { userId, offered, ticked } = parsed.value;
  const state = await getPermissionSaveState(userId);
  if (!state) return { error: "invalid", values: {} };
  for (const change of planPermissionChanges(state.permissions, state.changeable, offered, ticked, state.grantIds, state.denyIds)) {
    const { error } =
      change.op === "revoke"
        ? await supabase.rpc("revoke_user_permission", { p_grant_id: change.grantId })
        : await supabase.rpc("grant_user_permission", { p_user_id: userId, p_permission_key: change.key, p_effect: change.effect });
    if (error) return { error: writeError(error), values: {} };
  }
  return page(`/app/admin/users/${userId}`, formData);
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

export type SecurityAction = "suspend" | "unsuspend" | "reset_password" | "reset_mfa";
export type SecurityState = { error: "invalid" | "denied" | "rateLimited" | "noEmail" | "failed" } | { done: SecurityAction } | undefined;

const SECURITY_ACTIONS = new Set<string>(["suspend", "unsuspend", "reset_password", "reset_mfa"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Account control (SPEC-356): suspend, unsuspend, a password-reset email or a TOTP reset, through the user-security Edge
 * Function, the only holder of the Auth admin key. The function asks the database first (request_user_security_action,
 * as the signed-in user), which decides the key, the tenant, the chart and the rate limit.
 */
export async function userSecurity(_prev: SecurityState, formData: FormData): Promise<SecurityState> {
  const userId = String(formData.get("userId") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!UUID.test(userId) || !SECURITY_ACTIONS.has(action)) return { error: "invalid" };
  const supabase = await writer();
  if (!supabase) return { error: "denied" };
  const { error } = await supabase.functions.invoke("user-security", { body: { user_id: userId, action } });
  if (error) {
    if (!(error instanceof FunctionsHttpError)) return { error: "failed" };
    const status = (error.context as Response).status;
    if (status === 429) return { error: "rateLimited" };
    if (status === 409) return { error: "noEmail" };
    if (status === 401 || status === 403) return { error: "denied" };
    if (status === 400) {
      const body = (await (error.context as Response).json().catch(() => null)) as { error?: string } | null;
      return { error: body?.error === "invalid" ? "invalid" : "denied" };
    }
    return { error: "failed" };
  }
  // A suspension changes the page (the member reads as inactive); a reset only sends or clears, so it says so in place.
  if (action === "suspend" || action === "unsuspend") return page(`/app/admin/users/${userId}`, formData);
  return { done: action as SecurityAction };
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
