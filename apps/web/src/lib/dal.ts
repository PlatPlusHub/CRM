import "server-only";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { type AssuranceLevel, isHighRisk, type MfaStep, mfaStep } from "@/lib/mfa";
import { createClient } from "@/lib/supabase/server";

/**
 * The data access layer: the only place pages read the session or the database. Every read runs as the signed-in
 * user, so RLS and the SECURITY DEFINER read functions decide what comes back; the interface only reflects it.
 */

/** Verifies the session JWT (getClaims checks the signature), once per request. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;
  return { supabase, authUserId: data.claims.sub, claims: data.claims };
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
    .select("id, full_name, tenant_id, is_active, user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, roles(code, is_active))")
    .eq("auth_user_id", session.authUserId)
    .maybeSingle();
  if (error) throw new Error("Could not read the staff record");
  return data;
});

type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;

/** Active role codes, filtered exactly as app.requires_mfa() filters them. */
function activeRoleCodes(staff: Staff, now = Date.now()) {
  return staff.user_role_assignments
    .filter((a) => a.is_active && Date.parse(a.starts_at) <= now && (!a.ends_at || Date.parse(a.ends_at) > now))
    .flatMap((a) => (a.roles?.is_active ? [a.roles.code] : []));
}

export const getMfaState = cache(async (): Promise<{ step: MfaStep; highRisk: boolean }> => {
  const session = await getSession();
  if (!session) return { step: "ok", highRisk: false };
  const staff = await getStaff();
  const highRisk = staff ? isHighRisk(activeRoleCodes(staff)) : false;
  // The current level is the verified JWT's aal claim. Whether a verified factor exists comes from the Auth server
  // (listFactors calls getUser), never from the user object stored in the cookie.
  const currentLevel = (session.claims.aal ?? null) as AssuranceLevel;
  const { data, error } = await session.supabase.auth.mfa.listFactors();
  // Fail closed: when the factors cannot be read, assume none is verified.
  const nextLevel: AssuranceLevel = !error && data.totp.length > 0 ? "aal2" : currentLevel;
  return { step: mfaStep({ highRisk, currentLevel, nextLevel }), highRisk };
});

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

export const getModules = cache(async (): Promise<{ module: Module; count: number }[]> => {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await session.supabase.rpc("effective_permissions");
  if (error) throw new Error("Could not read permissions");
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
