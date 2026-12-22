import { describe, expect, it } from "vitest";
import { agencyKeeps, leftToPlan, splitEvenly } from "@/lib/instalments";

describe("an instalment plan", () => {
  it("splits a price into equal monthly parts that add up to it exactly", () => {
    const rows = splitEvenly(100, 3, "2025-12-21");
    expect(rows).toEqual([
      { dueDate: "2025-12-21", amount: "33.33" },
      { dueDate: "2026-01-21", amount: "33.33" },
      { dueDate: "2026-02-21", amount: "33.34" },
    ]);
    expect(leftToPlan(100, rows)).toBe(0);
    expect(leftToPlan(19999.99, splitEvenly(19999.99, 7, "2026-01-01"))).toBe(0);
  });
  it("keeps to a shorter month's last day without drifting, and never repeats a date", () => {
    expect(splitEvenly(400, 4, "2026-01-31").map((r) => r.dueDate)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(new Set(splitEvenly(6000, 60, "2026-01-31").map((r) => r.dueDate)).size).toBe(60);
  });
  it("says what is left, or how far over the price the rows are", () => {
    expect(leftToPlan(0.3, [{ dueDate: "", amount: "0.1" }, { dueDate: "", amount: "" }])).toBe(0.2);
    expect(leftToPlan(50, [{ dueDate: "", amount: "60.05" }, { dueDate: "", amount: "x" }])).toBe(-10.05);
  });
});

describe("a cancelled service", () => {
  it("is a fee kept when above zero and a loss below it", () => {
    expect(agencyKeeps({ selling: 1000, cost: 800, customerRefund: 700, supplierRefund: 600 })).toBe(100);
    expect(agencyKeeps({ selling: 1000, cost: 800, customerRefund: 1000, supplierRefund: 600 })).toBe(-200);
    expect(agencyKeeps({ selling: 0.3, cost: 0.1, customerRefund: 0, supplierRefund: 0 })).toBe(0.2);
  });
});
