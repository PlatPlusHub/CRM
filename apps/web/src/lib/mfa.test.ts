import { describe, expect, it } from "vitest";
import { isEmailLink, isFreshRecovery, isHighRisk, mfaStep, minPasswordLength, passwordFits } from "./mfa";

describe("isHighRisk", () => {
  it("is true for each canon 20 role", () => {
    for (const code of ["owner", "ceo", "finance_manager", "system_administrator"]) expect(isHighRisk([code])).toBe(true);
  });
  it("is false for other roles and for no role", () => {
    expect(isHighRisk(["employee", "branch_manager", "senior_employee", "trainee", "department_manager"])).toBe(false);
    expect(isHighRisk([])).toBe(false);
  });
});

describe("mfaStep", () => {
  it("lets an aal2 session through", () => {
    expect(mfaStep({ highRisk: true, currentLevel: "aal2", nextLevel: "aal2" })).toBe("ok");
  });
  it("challenges any user with a verified factor at aal1", () => {
    expect(mfaStep({ highRisk: false, currentLevel: "aal1", nextLevel: "aal2" })).toBe("challenge");
    expect(mfaStep({ highRisk: true, currentLevel: "aal1", nextLevel: "aal2" })).toBe("challenge");
  });
  it("sends a high-risk role without a factor to enrolment", () => {
    expect(mfaStep({ highRisk: true, currentLevel: "aal1", nextLevel: "aal1" })).toBe("enroll");
  });
  it("lets a low-risk role without a factor through", () => {
    expect(mfaStep({ highRisk: false, currentLevel: "aal1", nextLevel: "aal1" })).toBe("ok");
  });
  it("fails closed for a high-risk role with an unknown level", () => {
    expect(mfaStep({ highRisk: true, currentLevel: null, nextLevel: null })).toBe("enroll");
  });
});

describe("isEmailLink", () => {
  it("is true only for the two links our emails carry", () => {
    expect(isEmailLink("recovery")).toBe(true);
    expect(isEmailLink("invite")).toBe(true);
    for (const other of ["magiclink", "signup", "email_change", "Invite", "", null, undefined, ["invite"]]) expect(isEmailLink(other)).toBe(false);
  });
});

describe("isFreshRecovery", () => {
  const now = 1_800_000_000;
  it("accepts a recovery sign-in inside the window, whatever else the session added", () => {
    expect(isFreshRecovery([{ method: "recovery", timestamp: now - 10 }], now)).toBe(true);
    expect(isFreshRecovery([{ method: "totp", timestamp: now }, { method: "recovery", timestamp: now - 3600 }], now)).toBe(true);
  });
  it("accepts the otp entry GoTrue writes for a recovery link verified by token_hash", () => {
    expect(isFreshRecovery([{ method: "otp", timestamp: now - 5 }], now)).toBe(true);
    expect(isFreshRecovery([{ method: "totp", timestamp: now }, { method: "otp", timestamp: now - 60 }], now)).toBe(true);
    expect(isFreshRecovery([{ method: "otp", timestamp: now - 3601 }], now)).toBe(false);
  });
  it("refuses an ordinary sign-in and a recovery past the window", () => {
    expect(isFreshRecovery([{ method: "password", timestamp: now }], now)).toBe(false);
    expect(isFreshRecovery([{ method: "totp", timestamp: now }, { method: "password", timestamp: now }], now)).toBe(false);
    expect(isFreshRecovery([{ method: "oauth", timestamp: now }, { method: "magic", timestamp: now }], now)).toBe(false);
    expect(isFreshRecovery([{ method: "recovery", timestamp: now - 3601 }], now)).toBe(false);
    expect(isFreshRecovery([{ method: "recovery", timestamp: now + 600 }], now)).toBe(false);
  });
  it("fails closed on the plain string form, a missing claim and a malformed entry", () => {
    expect(isFreshRecovery(["recovery"], now)).toBe(false);
    expect(isFreshRecovery(["otp"], now)).toBe(false);
    expect(isFreshRecovery(undefined, now)).toBe(false);
    expect(isFreshRecovery([null, { method: "recovery" }, { method: "recovery", timestamp: "1" }], now)).toBe(false);
  });
});

describe("password length", () => {
  it("asks 15 characters of a single-factor account and 8 with TOTP", () => {
    expect(minPasswordLength(false)).toBe(15);
    expect(minPasswordLength(true)).toBe(8);
  });
  it("counts characters for the minimum and bytes for the bcrypt ceiling", () => {
    expect(passwordFits("a".repeat(14), 15)).toBe(false);
    expect(passwordFits("a".repeat(15), 15)).toBe(true);
    expect(passwordFits("a".repeat(72), 8)).toBe(true);
    expect(passwordFits("a".repeat(73), 8)).toBe(false);
    expect(passwordFits("ب".repeat(36), 15)).toBe(true);
    expect(passwordFits("ب".repeat(37), 15)).toBe(false);
  });
});
