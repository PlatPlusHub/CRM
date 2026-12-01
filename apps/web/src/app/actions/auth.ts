"use server";

import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { getMfaState, getSession } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: "invalid" | "code" | "failed" } | undefined;
export type EnrollState = { factorId: string; qrCode: string; secret: string } | { error: "failed" } | undefined;

const TOTP_CODE = /^\d{6}$/;

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "invalid" };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // One generic answer for every failure, so the form never reveals which part was wrong.
  if (error) return { error: "invalid" };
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
  return redirect({ href: "/app", locale: localeOf(formData) });
}

export async function verifyChallenge(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "failed" };
  const { data } = await session.supabase.auth.mfa.listFactors();
  const factor = data?.totp[0];
  if (!factor) return { error: "failed" };
  const result = await verify(factor.id, String(formData.get("code") ?? "").trim());
  if (result) return result;
  return redirect({ href: "/app", locale: localeOf(formData) });
}
