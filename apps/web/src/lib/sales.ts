/**
 * Pure helpers for the sales and finance reports and their CSV exports: totals per currency and CSV text. No database
 * access; unit-tested in sales.test.ts.
 */

type Amount = number | string | null;
export type SaleFigures = { currency_code: string | null; selling_amount: Amount; employee_commission: Amount };
export type SalesTotal = { currency: string; items: number; sales: number; commission: number };

/** Money is kept to four decimals, so a sum is made of whole ten-thousandths: exact for every currency, the dinar's three too. */
const UNITS = 10_000;
export const toUnits = (value: Amount) => Math.round(Number(value ?? 0) * UNITS) || 0;
export const fromUnits = (units: number) => units / UNITS;

/**
 * Items, sales and commission per currency, summed in whole units so decimals do not drift, never mixed across currencies;
 * a row without a currency counts under `fallback`. Largest sales first, then by currency code.
 */
export function salesTotals(rows: readonly SaleFigures[], fallback = "") {
  const totals = new Map<string, { items: number; sales: number; commission: number }>();
  for (const row of rows) {
    const currency = row.currency_code ?? fallback;
    const total = totals.get(currency) ?? { items: 0, sales: 0, commission: 0 };
    total.items += 1;
    total.sales += toUnits(row.selling_amount);
    total.commission += toUnits(row.employee_commission);
    totals.set(currency, total);
  }
  return [...totals]
    .map(([currency, t]): SalesTotal => ({ currency, items: t.items, sales: fromUnits(t.sales), commission: fromUnits(t.commission) }))
    .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
}

export type TeamFigures = { currency_code: string | null; item_count: Amount; selling_total: Amount; cost_total: Amount; gross_profit: Amount; commission_total: Amount; company_profit: Amount };
export type TeamTotal = { currency: string; items: number; sales: number; cost: number; grossProfit: number; commission: number; companyProfit: number };

/** Each named figure added up per currency, by salesTotals' rules: in whole units, never mixed, the first figure's largest first. */
export function currencyTotals<K extends string>(rows: readonly ({ currency_code: string | null } & Record<K, Amount>)[], figures: readonly K[], fallback = "") {
  const totals = new Map<string, number[]>();
  for (const row of rows) {
    const currency = row.currency_code ?? fallback;
    const parts = figures.map((figure) => toUnits(row[figure]));
    const before = totals.get(currency);
    totals.set(currency, before ? before.map((sum, i) => sum + parts[i]) : parts);
  }
  return [...totals]
    .sort(([a, x], [b, y]) => y[0] - x[0] || a.localeCompare(b))
    .map(([currency, sums]) => ({ currency, sums: Object.fromEntries(figures.map((figure, i) => [figure, fromUnits(sums[i])])) as Record<K, number> }));
}

/** What was spent per currency and, inside each, per category; the largest first. */
export function expenseTotals(rows: readonly { currency_code: string; expense_category_code: string; amount: Amount }[]) {
  return currencyTotals(rows, ["amount"]).map(({ currency, sums }) => {
    const inIt = rows.filter((row) => row.currency_code === currency);
    const categories = [...new Set(inIt.map((row) => row.expense_category_code))].map((code) => ({
      code,
      amount: currencyTotals(inIt.filter((row) => row.expense_category_code === code), ["amount"])[0].sums.amount,
    }));
    return { currency, total: sums.amount, categories: categories.sort((a, b) => b.amount - a.amount || a.code.localeCompare(b.code)) };
  });
}

export type CommissionSale = { sales_owner_user_id: string | null; seller_name: string | null; currency_code: string | null; commission_total: Amount };
export type CommissionPayout = { id: string; commission_user_id: string | null; currency_code: string; amount: Amount; paid_at: string; paid_to: string | null };
export type CommissionRow = { userId: string; name: string; currency: string; earned: number; paid: { amount: number; at: string } | null; difference: number | null };

/**
 * One row per employee and currency: the commission their sales worked out to and the payout recorded for it. A payout
 * stays even when its sales are gone; sales without a seller, and sellers with neither figure, are left out.
 */
export function commissionRows(sales: readonly CommissionSale[], payouts: readonly CommissionPayout[], fallback = ""): CommissionRow[] {
  const rows = new Map<string, { userId: string; name: string; currency: string; earned: number; payout?: CommissionPayout }>();
  const row = (userId: string, name: string | null, currency: string) => {
    const key = `${userId} ${currency}`;
    const found = rows.get(key) ?? { userId, name: name ?? "", currency, earned: 0 };
    rows.set(key, found);
    return found;
  };
  for (const sale of sales) {
    if (sale.sales_owner_user_id) row(sale.sales_owner_user_id, sale.seller_name, sale.currency_code ?? fallback).earned += toUnits(sale.commission_total);
  }
  for (const payout of payouts) {
    if (payout.commission_user_id) row(payout.commission_user_id, payout.paid_to, payout.currency_code).payout = payout;
  }
  return [...rows.values()]
    .filter(({ earned, payout }) => earned > 0 || payout)
    .map(({ earned, payout, ...rest }) => ({
      ...rest,
      earned: fromUnits(earned),
      paid: payout ? { amount: Number(payout.amount), at: payout.paid_at } : null,
      difference: payout ? fromUnits(toUnits(payout.amount) - earned) : null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.currency.localeCompare(b.currency));
}

/** The sellers' (or any margin group's) rows added up per currency. */
export function teamTotals(rows: readonly TeamFigures[], fallback = "") {
  return currencyTotals(rows, ["selling_total", "cost_total", "gross_profit", "commission_total", "company_profit", "item_count"], fallback).map(
    ({ currency, sums }): TeamTotal => ({
      currency,
      items: sums.item_count,
      sales: sums.selling_total,
      cost: sums.cost_total,
      grossProfit: sums.gross_profit,
      commission: sums.commission_total,
      companyProfit: sums.company_profit,
    }),
  );
}

/** A text cell that a spreadsheet would read as a formula starts with one of these (OWASP CSV injection). */
const FORMULA = /^[=+\-@\t\r]/;

/**
 * CSV text (RFC 4180, CRLF lines) with a UTF-8 byte-order mark so a spreadsheet reads Arabic names. Every text cell is
 * quoted; a text cell that would start a formula gets a leading apostrophe. Numbers are written as they are.
 */
export function toCsv(header: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]) {
  const cell = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
    const text = FORMULA.test(value) ? `'${value}` : value;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** How far sales got to a target: the whole share (over 1 when beaten), the bar's length (0 to 1) and what is left to sell. */
export function targetProgress(actual: number | null, target: number | null) {
  const [sold, goal] = [actual, target].map(toUnits);
  const share = goal > 0 ? sold / goal : 0;
  return { share, bar: Math.min(Math.max(share, 0), 1), left: fromUnits(Math.max(goal - sold, 0)) };
}

/** lead_conversion_report's totals: a JSON object of currency and amount, or nothing paid. */
export function paidCurrencies(paid: unknown): { currency: string; amount: number }[] {
  if (!paid || typeof paid !== "object" || Array.isArray(paid)) return [];
  return Object.entries(paid)
    .map(([currency, amount]) => ({ currency, amount: Number(amount) || 0 }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

type ConversionRow = { lead_source_code: string; leads: number; quoted_leads: number; booked_leads: number; paid_by_currency: unknown };

/** The conversion report's months added up per source, the most leads first, and all sources together. A rate is booked leads over leads. */
export function conversionBySource(rows: readonly ConversionRow[]) {
  const sources = new Map<string, { leads: number; quoted: number; booked: number; paid: Map<string, number> }>();
  const total = { leads: 0, quoted: 0, booked: 0 };
  for (const row of rows) {
    const source = sources.get(row.lead_source_code) ?? { leads: 0, quoted: 0, booked: 0, paid: new Map<string, number>() };
    for (const sum of [source, total]) {
      sum.leads += Number(row.leads);
      sum.quoted += Number(row.quoted_leads);
      sum.booked += Number(row.booked_leads);
    }
    for (const { currency, amount } of paidCurrencies(row.paid_by_currency)) source.paid.set(currency, (source.paid.get(currency) ?? 0) + toUnits(amount));
    sources.set(row.lead_source_code, source);
  }
  const rate = ({ leads, booked }: { leads: number; booked: number }) => (leads ? booked / leads : 0);
  return {
    sources: [...sources]
      .map(([source, sums]) => ({ ...sums, source, rate: rate(sums), paid: [...sums.paid].map(([currency, sum]) => ({ currency, amount: fromUnits(sum) })).sort((a, b) => a.currency.localeCompare(b.currency)) }))
      .sort((a, b) => b.leads - a.leads || a.source.localeCompare(b.source)),
    total: { ...total, rate: rate(total) },
  };
}
