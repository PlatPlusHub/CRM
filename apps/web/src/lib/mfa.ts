/**
 * Roles that must sign in at aal2 with TOTP: canon 20 (Owner, CEO, Finance Manager, System Administrator), enforced
 * by `app.requires_mfa()` and `app.authorize()` (migration 202607044100). The database stays the enforcer; this list
 * only lets the interface send those users to TOTP before it shows them anything. The predicate itself is not exposed
 * as an RPC (API-1, migration 202607055500: it would be a permission-probing oracle).
 */
const HIGH_RISK_ROLES = ["owner", "ceo", "finance_manager", "system_administrator"] as const;

export type AssuranceLevel = "aal1" | "aal2" | null;
export type MfaStep = "ok" | "enroll" | "challenge";

export function isHighRisk(roleCodes: readonly string[]) {
  return roleCodes.some((code) => (HIGH_RISK_ROLES as readonly string[]).includes(code));
}

/**
 * What the user must do before the app renders. A verified factor always steps the session up (Supabase's own
 * pattern); a high-risk role without one must enrol first.
 */
export function mfaStep(input: { highRisk: boolean; currentLevel: AssuranceLevel; nextLevel: AssuranceLevel }): MfaStep {
  if (input.currentLevel === "aal2") return "ok";
  if (input.nextLevel === "aal2") return "challenge";
  return input.highRisk ? "enroll" : "ok";
}

/** The email links /auth/confirm opens. Both carry the same short session: it chooses a password and then ends. */
export type EmailLink = "recovery" | "invite";

export function isEmailLink(value: unknown): value is EmailLink {
  return value === "recovery" || value === "invite";
}

/** How long a session opened by a password-recovery link may set a new password: the link's own lifetime (auth.email.otp_expiry). */
const RECOVERY_WINDOW_SECONDS = 3600;

/**
 * The amr methods that prove the user opened an email link: GoTrue records a recovery link verified by token_hash as
 * "otp" (measured on the local stack, SPEC-356 e2e-recovery), and older flows as "recovery". Either proves the same
 * factor, possession of the account's mailbox, which is all a reset link proves.
 */
const EMAIL_LINK_METHODS = new Set(["otp", "recovery"]);

/**
 * True when the JWT's amr claim records an email-link sign-in within the window. Only a session the reset email
 * opened may set a password without the old one; a password sign-in, or a link long past, may not. The plain string
 * form of amr carries no time, so it fails closed.
 */
export function isFreshRecovery(amr: unknown, nowSeconds: number): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    if (typeof method !== "string" || !EMAIL_LINK_METHODS.has(method) || typeof timestamp !== "number") return false;
    const age = nowSeconds - timestamp;
    return age >= -60 && age <= RECOVERY_WINDOW_SECONDS;
  });
}

/**
 * The shortest password a user may choose (NIST SP 800-63B-4, 3.1.1.2): 15 characters when the password is the only
 * factor, 8 when a verified TOTP factor guards the account too.
 */
export function minPasswordLength(hasVerifiedFactor: boolean) {
  return hasVerifiedFactor ? 8 : 15;
}

/** bcrypt, which Supabase Auth hashes with, reads at most 72 bytes; a longer password would be silently cut. */
const MAX_PASSWORD_BYTES = 72;

export function passwordFits(password: string, min: number) {
  return [...password].length >= min && new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES;
}
