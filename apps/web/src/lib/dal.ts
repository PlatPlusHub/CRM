import "server-only";
import { isAuthApiError, isAuthRetryableFetchError, isAuthSessionMissingError } from "@supabase/supabase-js";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { type AssuranceLevel, isFreshRecovery, isHighRisk, type MfaStep, mfaStep, minPasswordLength } from "@/lib/mfa";
import { createClient } from "@/lib/supabase/server";

/**
 * The data access layer: the only place pages read the session or the database. Every read runs as the signed-in
 * user, so RLS and the SECURITY DEFINER read functions decide what comes back; the interface only reflects it.
 */

/**
 * The session, once per request. getClaims checks the JWT signature but not revocation: after a sign-out the JWT stays
 * valid until it expires. getUser asks the Auth server, so a revoked session counts as signed out (a missing session
 * makes the client drop it, and every later read would fail). Any other Auth failure is an error, never a sign-in:
 * an Auth server that cannot be reached says nothing about the session, so the person sees the error page.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(error)) throw new Error("Could not verify the session");
  if (error || !data?.claims) return null;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (isAuthSessionMissingError(authError) || (isAuthApiError(authError) && [401, 403].includes(authError.status))) return null;
  if (authError || !auth.user) throw new Error("Could not verify the session");
  if (auth.user.id !== data.claims.sub) return null;
  return { supabase, authUserId: data.claims.sub, claims: data.claims, user: auth.user };
});

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

export async function requireUser(locale: string): Promise<Session> {
  const session = await getSession();
  if (!session) return redirect({ href: "/sign-in", locale });
  return session;
}

/** The staff record in the current tenant, or null when the account has no membership there. */
export const getStaff = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const { data, error } = await session.supabase
    .from("users")
    .select("id, full_name, email, phone, tenant_id, is_active, user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, roles(code, is_active))")
    .eq("auth_user_id", session.authUserId)
    .maybeSingle();
  if (error) throw new Error("Could not read the staff record");
  return data;
});

type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;

/** Active role codes, filtered exactly as app.requires_mfa() filters them. */
export function activeRoleCodes(staff: Staff, now = Date.now()) {
  return staff.user_role_assignments
    .filter((a) => a.is_active && Date.parse(a.starts_at) <= now && (!a.ends_at || Date.parse(a.ends_at) > now))
    .flatMap((a) => (a.roles?.is_active ? [a.roles.code] : []));
}

export const getMfaState = cache(async (): Promise<{ step: MfaStep; highRisk: boolean }> => {
  const session = await getSession();
  if (!session) return { step: "ok", highRisk: false };
  const staff = await getStaff();
  const highRisk = staff ? isHighRisk(activeRoleCodes(staff)) : false;
  // The current level is the verified JWT's aal claim. Whether a verified factor exists comes from the user getSession
  // read from the Auth server (what listFactors reads), never from the user object stored in the cookie.
  const currentLevel = (session.claims.aal ?? null) as AssuranceLevel;
  const verifiedTotp = (session.user.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified");
  const nextLevel: AssuranceLevel = verifiedTotp ? "aal2" : currentLevel;
  return { step: mfaStep({ highRisk, currentLevel, nextLevel }), highRisk };
});

/**
 * The session a password-recovery link opened, with the shortest password it may set; null for any other session. The
 * set-password page and its action both ask this, so neither an ordinary session nor a stale link can change a
 * password without the old one.
 */
export async function getRecovery() {
  const session = await getSession();
  if (!session || !isFreshRecovery(session.claims.amr, Math.floor(Date.now() / 1000))) return null;
  const verifiedTotp = (session.user.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified");
  return { session, minLength: minPasswordLength(verifiedTotp) };
}

/** A signed-in user who has passed the TOTP step their role requires. */
export async function requireStaff(locale: string) {
  const session = await requireUser(locale);
  const { step } = await getMfaState();
  if (step !== "ok") redirect({ href: "/mfa", locale });
  return session;
}

/** Modules are capability groups; a module shows when the user holds at least one effective permission in it. */
const MODULES = ["CRM", "Booking", "Documents", "Finance", "Marketing", "Organization", "Subscription"] as const;
export type Module = (typeof MODULES)[number];

/** The caller's permissions as the database computes them (roles, plan, grants and denials). */
const getEffectivePermissions = cache(async () => {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await session.supabase.rpc("effective_permissions");
  if (error) throw new Error("Could not read permissions");
  return data;
});

/** The effective permission keys: a hint for which controls a page offers; every write is still decided by the database. */
export const getPermissionKeys = cache(async () => new Set((await getEffectivePermissions()).flatMap((p) => (p.effective ? [p.permission_key] : []))));

/** The keys the caller holds whatever the plan includes: what the database asks of someone granting or ending a role. */
export const getHeldKeys = cache(
  async () => new Set((await getEffectivePermissions()).flatMap((p) => (!p.user_deny && (p.user_grant || p.from_role) ? [p.permission_key] : []))),
);

export const getModules = cache(async (): Promise<{ module: Module; count: number }[]> => {
  const data = await getEffectivePermissions();
  const counts = new Map<string, number>();
  for (const p of data) {
    if (p.effective && p.capability_group) counts.set(p.capability_group, (counts.get(p.capability_group) ?? 0) + 1);
  }
  return MODULES.flatMap((module) => {
    const count = counts.get(module);
    return count ? [{ module, count }] : [];
  });
});

export const getMemberships = cache(async () => {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await session.supabase.rpc("my_memberships");
  if (error) throw new Error("Could not read memberships");
  return data;
});
