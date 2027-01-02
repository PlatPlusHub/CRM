// SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset, TOTP reset and the invitation.
//
//     THE DATABASE OWNS THE DECISION.   THIS FUNCTION OWNS THE AUTH ADMIN CALL.
//
// `public.request_user_security_action` decides everything, as the signed-in caller: the tenant, the
// MANAGE_USERS key, the org chart (the target ranks below the caller and sits inside the caller's
// units), nobody acting on themselves, and 20 requests per actor per 10 minutes (PT429 -> HTTP 429).
// It records the request (and, for suspend and unsuspend, flips `users.is_active`, which cuts the
// member's database access at once through `app.current_user_id`) and returns the target's auth user
// id (none for an invitation: nobody has claimed that membership yet). Only then does this function
// touch Auth. It decides nothing itself: a second rule set out here would be a second authorization
// system (canon 35). An optional `reason` goes to the database unchanged; the audit event keeps it.
//
// THE SECRET KEY. The Edge runtime injects `SUPABASE_SERVICE_ROLE_KEY` into this process. It is never
// created by a person, stored in the repository or the database, returned to a caller or logged
// (owner, 2026-12-08: no design that exposes a secret key). The caller's own JWT goes only to the RPC.
//
// WHAT EACH ACTION DOES AT AUTH:
//   suspend         ban for 100 years (`ban_duration` '876000h'): no new sign-in, no token refresh.
//   unsuspend       `ban_duration` 'none' lifts the ban (auth-js 2.119.0 AdminUserAttributes doc).
//   reset_password  a recovery email to the member's own address. The manager never sees a password
//                   or a link, so a reset cannot become a takeover.
//   reset_mfa       every TOTP factor of the member is deleted; the member enrols again at next
//                   sign-in, which the app requires for a high-risk role.
//   invite          an invitation email to the address the administrator gave the member. Its link opens
//                   the page where the member chooses a password; joining the company stays a separate
//                   step, by the verified address (`app.activate_membership`).
//
// INVITING AN ADDRESS SOMEBODY ALREADY SIGNED UP WITH. Auth keeps the password of an unconfirmed account,
// so a stranger could sign up with a member's address first and wait for the member to confirm it. The
// database therefore removes that password BEFORE the email goes out, in one step that leaves a confirmed
// account alone (`clear_unclaimed_password`); if that fails, no email is sent. The link of a password reset
// confirms the address too, so a reset takes the same step first. A confirmed
// account proves its owner reads that mailbox: it keeps its password and gets the ordinary password email,
// also when the owner confirmed it while this request was running.
//
// RETRY. The database records the request before Auth is called. A failed Auth call returns 502 and
// the request may be repeated: every Auth step is idempotent (ban again, unban again, another email,
// no factors left to delete). The repeat counts toward the rate limit, which bounds a retry loop.

import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// Where the recovery email sends the member: the app's own confirm route, which verifies the token
// hash on the server and opens the new-password page.
const SITE_URL = Deno.env.get("ORVION_SITE_URL") ?? "http://127.0.0.1:3000";

const ACTIONS = new Set(["suspend", "unsuspend", "reset_password", "reset_mfa", "invite"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BAN_FOR_GOOD = "876000h";

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const TOO_MANY_EMAILS = { error: "rate_limited", message: "too many emails; try again later" };

// Sent through the public recovery endpoint, so Auth's own email rate limit and template apply.
function sendPasswordEmail(email: string) {
  const publicAuth = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return publicAuth.auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}/auth/confirm` });
}

// The database's refusal, as HTTP. PostgREST already maps PT429 to 429; the codes are read here so
// the reply does not depend on that mapping.
function refusal(error: { code?: string; message?: string }): Response {
  const message = error.message ?? "refused";
  switch (error.code) {
    case "PT429":
      return reply(429, { error: "rate_limited", message });
    case "42501":
      return reply(403, { error: "forbidden", message });
    case "22023":
      return reply(400, { error: "invalid", message });
    case "PGRST301":
    case "PGRST302":
      return reply(401, { error: "unauthenticated", message: "sign in again" });
    default:
      return reply(400, { error: "refused", message });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  // The platform has verified that a project JWT is present (verify_jwt). Whose it is, and what they
  // may do, the database decides from that same token.
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return reply(401, { error: "unauthenticated" });

  let input: { user_id?: unknown; action?: unknown; reason?: unknown };
  try {
    input = await req.json();
  } catch {
    return reply(400, { error: "invalid", message: "body is not JSON" });
  }
  const userId = typeof input.user_id === "string" ? input.user_id : "";
  const action = typeof input.action === "string" ? input.action : "";
  if (!UUID.test(userId) || !ACTIONS.has(action)) {
    return reply(400, { error: "invalid", message: "user_id (uuid) and action are required" });
  }
  const reason = input.reason ?? null;
  if (reason !== null && (typeof reason !== "string" || reason.length > 500)) {
    return reply(400, { error: "invalid", message: "reason is text of at most 500 characters" });
  }

  const asCaller = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authUserId, error: denied } = await asCaller.rpc("request_user_security_action", {
    p_user_id: userId,
    p_action: action,
    p_reason: reason,
  });
  if (denied) return refusal(denied);
  if (action !== "invite" && (typeof authUserId !== "string" || !UUID.test(authUserId))) {
    return reply(502, { error: "failed", message: "the database returned no sign-in identity" });
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    if (action === "invite") {
      // The address is read as the caller, so the database's own read policy still decides.
      const { data: member, error: unread } = await asCaller.from("users").select("email").eq("id", userId).maybeSingle();
      if (unread) throw unread;
      const email = member?.email;
      if (!email) return reply(409, { error: "no_email", message: "the member has no email to send an invitation to" });
      const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email });
      if (error && error.code !== "email_exists") throw error;
      let hasOwner = error !== null;
      let sendError = null;
      if (!hasOwner) {
        const { data: cleared, error: clearError } = await admin.rpc("clear_unclaimed_password", { p_auth_user_id: data.user!.id });
        if (clearError) throw clearError;
        hasOwner = cleared !== true;
      }
      if (!hasOwner) {
        ({ error: sendError } = await admin.auth.admin.inviteUserByEmail(email));
        hasOwner = sendError?.code === "email_exists";
      }
      if (hasOwner) ({ error: sendError } = await sendPasswordEmail(email));
      if (sendError) {
        if (sendError.status === 429) return reply(429, TOO_MANY_EMAILS);
        throw sendError;
      }
    } else if (action === "suspend" || action === "unsuspend") {
      const { error } = await admin.auth.admin.updateUserById(authUserId, {
        ban_duration: action === "suspend" ? BAN_FOR_GOOD : "none",
      });
      if (error) throw error;
    } else if (action === "reset_mfa") {
      const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: authUserId });
      if (error) throw error;
      for (const factor of data?.factors ?? []) {
        if (factor.factor_type !== "totp") continue;
        const { error: removeError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId: authUserId });
        if (removeError) throw removeError;
      }
    } else {
      const { data, error } = await admin.auth.admin.getUserById(authUserId);
      if (error) throw error;
      const email = data.user?.email;
      if (!email) return reply(409, { error: "no_email", message: "the member has no email to send a reset to" });
      const { error: clearError } = await admin.rpc("clear_unclaimed_password", { p_auth_user_id: authUserId });
      if (clearError) throw clearError;
      const { error: sendError } = await sendPasswordEmail(email);
      if (sendError) {
        if (sendError.status === 429) return reply(429, TOO_MANY_EMAILS);
        throw sendError;
      }
    }
  } catch (e) {
    // The message names no key and no token; the Auth error text is about the request only.
    const message = e instanceof Error ? e.message : "auth admin call failed";
    console.error(`user-security ${action} failed: ${message}`);
    return reply(502, { error: "failed", message: "the account change was recorded but Auth did not apply it; try again" });
  }

  return reply(200, { ok: true, action });
});
