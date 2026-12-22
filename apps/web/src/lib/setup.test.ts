import { describe, expect, it } from "vitest";
import { setupSteps } from "@/lib/setup";

const MODULES = ["Organization", "Booking", "CRM"];
const KEYS = new Set(["MANAGE_TENANT_SETTINGS", "CREATE_CUSTOMER"]);
const FULL = { branches: 1, staff: 2, suppliers: 1, caps: 1, customers: 1, quotations: 1 };

describe("setupSteps", () => {
  it("lists every step for a new company, and one person is not a team yet", () => {
    const steps = setupSteps({ branches: 0, staff: 1, suppliers: 0, caps: 0, customers: 0, quotations: 0 }, MODULES, KEYS);
    expect(steps.map((s) => s.id)).toEqual(["branches", "staff", "suppliers", "caps", "customers", "quotations"]);
    expect(steps.some((s) => s.done)).toBe(false);
  });
  it("goes away once the needed steps are done, with or without price caps", () => {
    expect(setupSteps(FULL, MODULES, KEYS)).toEqual([]);
    expect(setupSteps({ ...FULL, caps: 0 }, MODULES, KEYS)).toEqual([]);
  });
  it("leaves out a step whose screen the caller cannot use", () => {
    const steps = setupSteps({ ...FULL, branches: 0 }, ["Organization"], new Set());
    expect(steps.map((s) => s.id)).toEqual(["branches", "staff"]);
  });
  it("leaves out a count that could not be read instead of calling it undone", () => {
    expect(setupSteps({ ...FULL, suppliers: null }, MODULES, KEYS)).toEqual([]);
    expect(setupSteps({ ...FULL, suppliers: null, customers: 0 }, MODULES, KEYS).map((s) => s.id)).not.toContain("suppliers");
  });
});
