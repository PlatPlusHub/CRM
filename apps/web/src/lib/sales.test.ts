import { describe, expect, it } from "vitest";
import { commissionRows, conversionBySource, currencyTotals, expenseTotals, paidCurrencies, salesTotals, targetProgress, teamTotals, toCsv } from "./sales";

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

describe("expenseTotals", () => {
  const row = (currency_code: string, expense_category_code: string, amount: number | string) => ({ currency_code, expense_category_code, amount });
  it("adds up each currency and its categories apart, in cents, largest first", () => {
    expect(expenseTotals([row("EGP", "office", "0.1"), row("EGP", "bank_fees", 5), row("USD", "advertising", 90), row("EGP", "office", 0.2)])).toEqual([
      { currency: "USD", total: 90, categories: [{ code: "advertising", amount: 90 }] },
      { currency: "EGP", total: 5.3, categories: [{ code: "bank_fees", amount: 5 }, { code: "office", amount: 0.3 }] },
    ]);
  });
  it("keeps the third decimal of a currency that has one", () => {
    const row = (amount: number) => ({ currency_code: "KWD", expense_category_code: "office", amount });
    expect(expenseTotals([row(0.005), row(0.005), row(1.125)])).toEqual([{ currency: "KWD", total: 1.135, categories: [{ code: "office", amount: 1.135 }] }]);
    expect(commissionRows([{ sales_owner_user_id: "u", seller_name: "Lea", currency_code: "KWD", commission_total: 3.005 }], [{ id: "p", commission_user_id: "u", currency_code: "KWD", amount: 3, paid_at: "2026-12-05", paid_to: "Lea" }])).toMatchObject([{ earned: 3.005, difference: -0.005 }]);
  });
  it("has no card without expenses", () => expect(expenseTotals([])).toEqual([]));
});

describe("currencyTotals", () => {
  it("adds the named figures in cents, each currency apart", () => {
    expect(
      currencyTotals(
        [
          { currency_code: "EGP", net: 0.1 },
          { currency_code: "EGP", net: 0.2 },
          { currency_code: "USD", net: -5 },
        ],
        ["net"],
      ),
    ).toEqual([
      { currency: "EGP", sums: { net: 0.3 } },
      { currency: "USD", sums: { net: -5 } },
    ]);
  });
});

describe("targetProgress", () => {
  it("gives the share reached, a bar that stays in its track and what is left", () => {
    expect(targetProgress(50, 200)).toEqual({ share: 0.25, bar: 0.25, left: 150 });
    expect(targetProgress(300, 200)).toEqual({ share: 1.5, bar: 1, left: 0 });
    // A refund can turn the month's sales negative.
    expect(targetProgress(-50, 200)).toEqual({ share: -0.25, bar: 0, left: 250 });
    expect(targetProgress(10, null)).toEqual({ share: 0, bar: 0, left: 0 });
  });
});

describe("commissionRows", () => {
  const sale = (sales_owner_user_id: string | null, seller_name: string | null, currency_code: string | null, commission_total: number | string) => ({ sales_owner_user_id, seller_name, currency_code, commission_total });
  const payout = (commission_user_id: string, currency_code: string, amount: number, paid_to: string | null) => ({ id: "p", commission_user_id, currency_code, amount, paid_at: "2026-12-02T08:00:00Z", paid_to });
  it("puts each payout beside its own employee and currency, with what is over or short", () => {
    const rows = commissionRows([sale("b", "Omar", "EGP", "332.15"), sale("b", "Omar", "USD", 20), sale("a", "Aya", null, 0.3)], [payout("b", "EGP", 300, "Omar"), payout("a", "EGP", 0.1, "Aya")], "EGP");
    expect(rows).toEqual([
      { userId: "a", name: "Aya", currency: "EGP", earned: 0.3, paid: { amount: 0.1, at: "2026-12-02T08:00:00Z" }, difference: -0.2 },
      { userId: "b", name: "Omar", currency: "EGP", earned: 332.15, paid: { amount: 300, at: "2026-12-02T08:00:00Z" }, difference: -32.15 },
      { userId: "b", name: "Omar", currency: "USD", earned: 20, paid: null, difference: null },
    ]);
  });
  it("keeps a payout whose sales are gone, and leaves out sales without a seller or a commission", () => {
    expect(commissionRows([sale(null, null, "EGP", 50), sale("c", "Mona", "EGP", 0)], [payout("d", "EGP", 75, "Tarek")])).toEqual([
      { userId: "d", name: "Tarek", currency: "EGP", earned: 0, paid: { amount: 75, at: "2026-12-02T08:00:00Z" }, difference: 75 },
    ]);
    expect(commissionRows([], [])).toEqual([]);
  });
});

describe("conversionBySource", () => {
  const row = (lead_source_code: string, leads: number, quoted_leads: number, booked_leads: number, paid_by_currency: unknown = {}) => ({ lead_source_code, leads, quoted_leads, booked_leads, paid_by_currency });
  it("adds a source's months, keeps currencies apart and works the rate out again from the sums", () => {
    const { sources, total } = conversionBySource([row("referral", 1, 1, 1, { USD: 5 }), row("whatsapp", 3, 2, 1, { EGP: 0.1, USD: 10 }), row("whatsapp", 1, 1, 1, { EGP: "0.2" })]);
    expect(sources).toEqual([
      { source: "whatsapp", leads: 4, quoted: 3, booked: 2, rate: 0.5, paid: [{ currency: "EGP", amount: 0.3 }, { currency: "USD", amount: 10 }] },
      { source: "referral", leads: 1, quoted: 1, booked: 1, rate: 1, paid: [{ currency: "USD", amount: 5 }] },
    ]);
    expect(total).toEqual({ leads: 5, quoted: 4, booked: 3, rate: 0.6 });
  });
  it("has no rate without leads", () => expect(conversionBySource([])).toEqual({ sources: [], total: { leads: 0, quoted: 0, booked: 0, rate: 0 } }));
  it("reads no money as no currencies", () => expect([null, [], "x"].map(paidCurrencies)).toEqual([[], [], []]));
});
