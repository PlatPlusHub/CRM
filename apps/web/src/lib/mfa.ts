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
