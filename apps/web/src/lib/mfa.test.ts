import { describe, expect, it } from "vitest";
import { isHighRisk, mfaStep } from "./mfa";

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
