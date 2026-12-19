import { describe, expect, it } from "vitest";
import { salesTotals, teamTotals, toCsv } from "./sales";

describe("salesTotals", () => {
  it("sums each currency apart, in cents, largest sales first", () => {
    expect(
      salesTotals([
        { currency_code: "EGP", selling_amount: "0.1", employee_commission: "0.2" },
        { currency_code: "EGP", selling_amount: 0.2, employee_commission: null },
        { currency_code: "USD", selling_amount: "100.00", employee_commission: "5.50" },
        { currency_code: null, selling_amount: "1", employee_commission: "0" },
      ], "EGP"),
    ).toEqual([
      { currency: "USD", items: 1, sales: 100, commission: 5.5 },
      { currency: "EGP", items: 3, sales: 1.3, commission: 0.2 },
    ]);
  });

  it("answers nothing for no rows and ignores what is not a number", () => {
    expect(salesTotals([])).toEqual([]);
    expect(salesTotals([{ currency_code: "EGP", selling_amount: "x", employee_commission: null }])).toEqual([{ currency: "EGP", items: 1, sales: 0, commission: 0 }]);
  });
});

describe("teamTotals", () => {
  const row = (currency_code: string | null, selling_total: string | number, over = {}) => ({ currency_code, item_count: 2, selling_total, cost_total: "0.1", gross_profit: "0.2", commission_total: null, company_profit: "-5.25", ...over });

  it("adds the sellers up per currency, in cents, largest sales first; a loss stays a loss", () => {
    expect(teamTotals([row("EGP", "0.1"), row(null, 0.2, { item_count: 1 }), row("USD", "100")], "EGP")).toEqual([
      { currency: "USD", items: 2, sales: 100, cost: 0.1, grossProfit: 0.2, commission: 0, companyProfit: -5.25 },
      { currency: "EGP", items: 3, sales: 0.3, cost: 0.2, grossProfit: 0.4, commission: 0, companyProfit: -10.5 },
    ]);
  });

  it("answers nothing for no rows", () => {
    expect(teamTotals([])).toEqual([]);
  });
});

describe("toCsv", () => {
  it("writes a BOM, quoted text, plain numbers and CRLF lines", () => {
    expect(toCsv(["Name", "Amount"], [["Ahmed \"Abo\" Ali", 12.5], ["أحمد", null]])).toBe(
      '\uFEFF"Name","Amount"\r\n"Ahmed ""Abo"" Ali",12.5\r\n"أحمد",\r\n',
    );
  });

  it("defuses text a spreadsheet would run as a formula", () => {
    const csv = toCsv(["x"], [["=HYPERLINK(\"http://x\")"], ["+1"], ["-2"], ["@SUM(A1)"], ["\tx"], ["\rx"], ["a=b"]]);
    expect(csv.split("\r\n").slice(1, -1)).toEqual(['"\'=HYPERLINK(""http://x"")"', '"\'+1"', '"\'-2"', '"\'@SUM(A1)"', '"\'\tx"', '"\'\rx"', '"a=b"']);
    // A negative number stays a number: only text is a formula risk.
    expect(toCsv(["n"], [[-2], [Number.NaN]])).toBe('\uFEFF"n"\r\n-2\r\n\r\n');
  });
});
