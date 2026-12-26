"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { BRANCH_VIEW_COOKIE } from "@/lib/branch-view";
import { getMfaState, getRecovery, getSession } from "@/lib/dal";
import { isEmailLink, passwordFits } from "@/lib/mfa";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: "invalid" | "code" | "failed" } | undefined;
export type EnrollState = { factorId: string; qrCode: string; secret: string } | { error: "failed" } | undefined;

export type PasswordState = { error?: "invalid" | "mismatch" | "weak" | "same" | "expired" | "failed" } | undefined;

const TOTP_CODE = /^\d{6}$/;
/** Supabase Auth's email token hash: hex, with a flow prefix in some flows; anything else is not worth a request. */
const TOKEN_HASH = /^[\w-]{20,200}$/;

/** Where a passed TOTP step continues: the set-password step when a recovery link began it, else the app. */
function afterMfa(formData: FormData) {
  return formData.get("next") === "set-password" ? "/set-password" : "/app";
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "invalid" };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // One generic answer for every failure, so the form never reveals which part was wrong.
  if (error) return { error: "invalid" };
  // A branch chosen by whoever used this browser before is never carried into a new sign-in.
  (await cookies()).delete(BRANCH_VIEW_COOKIE);
  return redirect({ href: "/app", locale: localeOf(formData) });
}

export async function signOut(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect({ href: "/sign-in", locale: localeOf(formData) });
}

/** Ends every session of this user on every device (Supabase global scope), then returns to sign-in. */
export async function signOutEverywhere(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect({ href: "/sign-in", locale: localeOf(formData) });
}

/** Starts TOTP enrolment, first removing any unverified factor left by an abandoned attempt. */
export async function beginEnrollment(): Promise<EnrollState> {
  const session = await getSession();
  if (!session) return { error: "failed" };
  const { step } = await getMfaState();
  if (step !== "enroll") return { error: "failed" };
  const { supabase } = session;
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "ORVION" });
  if (error || !data) return { error: "failed" };
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

async function verify(factorId: string, code: string): Promise<FormState> {
  if (!factorId || !TOTP_CODE.test(code)) return { error: "code" };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  return error ? { error: "code" } : undefined;
}

export async function confirmEnrollment(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await verify(String(formData.get("factorId") ?? ""), String(formData.get("code") ?? "").trim());
  if (result) return result;
  return redirect({ href: afterMfa(formData), locale: localeOf(formData) });
}

export async function verifyChallenge(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "failed" };
  const { data } = await session.supabase.auth.mfa.listFactors();
  const factor = data?.totp[0];
  if (!factor) return { error: "failed" };
  const result = await verify(factor.id, String(formData.get("code") ?? "").trim());
  if (result) return result;
  return redirect({ href: afterMfa(formData), locale: localeOf(formData) });
}

/**
 * Opens the session a password-reset or invitation email links to. The link lands on a page with a button rather than verifying on
 * GET, so a mail scanner that follows links cannot spend the one-time token (Supabase's guidance on email prefetching).
 */
export async function confirmRecovery(formData: FormData) {
  const locale = localeOf(formData);
  const tokenHash = String(formData.get("tokenHash") ?? "");
  const expired = { pathname: "/sign-in", query: { link: "expired" } };
  const type = formData.get("type");
  if (!TOKEN_HASH.test(tokenHash) || !isEmailLink(type)) return redirect({ href: expired, locale });
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return redirect({ href: expired, locale });
  return redirect({ href: "/set-password", locale });
}

/**
 * Sets a new password from a recovery session, then ends every session of the account so the new password is the only
 * way back in. The gate is asked again here, not only by the page: an action is a public endpoint.
 */
export async function setPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const locale = localeOf(formData);
  const recovery = await getRecovery();
  if (!recovery) return { error: "expired" };
  const { step } = await getMfaState();
  if (step !== "ok") return redirect({ href: { pathname: "/mfa", query: { next: "set-password" } }, locale });
  const password = String(formData.get("password") ?? "");
  if (!passwordFits(password, recovery.minLength)) return { error: "invalid" };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "mismatch" };
  const { supabase } = recovery.session;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "weak_password") return { error: "weak" };
    if (error.code === "same_password") return { error: "same" };
    if (error.code === "insufficient_aal") return redirect({ href: { pathname: "/mfa", query: { next: "set-password" } }, locale });
    return { error: "failed" };
  }
  await supabase.auth.signOut({ scope: "global" });
  return redirect({ href: { pathname: "/sign-in", query: { password: "changed" } }, locale });
}
