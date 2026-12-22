/**
 * Pure helpers for the sales and finance reports and their CSV exports: totals per currency and CSV text. No database
 * access; unit-tested in sales.test.ts.
 */

type Amount = number | string | null;
export type SaleFigures = { currency_code: string | null; selling_amount: Amount; employee_commission: Amount };
export type SalesTotal = { currency: string; items: number; sales: number; commission: number };

const cents = (value: Amount) => Math.round(Number(value ?? 0) * 100) || 0;

/**
 * Items, sales and commission per currency, summed in cents so decimals do not drift, never mixed across currencies;
 * a row without a currency counts under `fallback`. Largest sales first, then by currency code.
 */
export function salesTotals(rows: readonly SaleFigures[], fallback = "") {
  const totals = new Map<string, { items: number; sales: number; commission: number }>();
  for (const row of rows) {
    const currency = row.currency_code ?? fallback;
    const total = totals.get(currency) ?? { items: 0, sales: 0, commission: 0 };
    total.items += 1;
    total.sales += cents(row.selling_amount);
    total.commission += cents(row.employee_commission);
    totals.set(currency, total);
  }
  return [...totals]
    .map(([currency, t]): SalesTotal => ({ currency, items: t.items, sales: t.sales / 100, commission: t.commission / 100 }))
    .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
}

export type TeamFigures = { currency_code: string | null; item_count: Amount; selling_total: Amount; cost_total: Amount; gross_profit: Amount; commission_total: Amount; company_profit: Amount };
export type TeamTotal = { currency: string; items: number; sales: number; cost: number; grossProfit: number; commission: number; companyProfit: number };

/** Each named figure added up per currency, by salesTotals' rules: in cents, never mixed, the first figure's largest first. */
export function currencyTotals<K extends string>(rows: readonly ({ currency_code: string | null } & Record<K, Amount>)[], figures: readonly K[], fallback = "") {
  const totals = new Map<string, number[]>();
  for (const row of rows) {
    const currency = row.currency_code ?? fallback;
    const parts = figures.map((figure) => cents(row[figure]));
    const before = totals.get(currency);
    totals.set(currency, before ? before.map((sum, i) => sum + parts[i]) : parts);
  }
  return [...totals]
    .sort(([a, x], [b, y]) => y[0] - x[0] || a.localeCompare(b))
    .map(([currency, sums]) => ({ currency, sums: Object.fromEntries(figures.map((figure, i) => [figure, sums[i] / 100])) as Record<K, number> }));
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
  const [sold, goal] = [actual, target].map((n) => Math.round(Number(n ?? 0) * 100));
  const share = goal > 0 ? sold / goal : 0;
  return { share, bar: Math.min(Math.max(share, 0), 1), left: Math.max(goal - sold, 0) / 100 };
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
    for (const { currency, amount } of paidCurrencies(row.paid_by_currency)) source.paid.set(currency, (source.paid.get(currency) ?? 0) + cents(amount));
    sources.set(row.lead_source_code, source);
  }
  const rate = ({ leads, booked }: { leads: number; booked: number }) => (leads ? booked / leads : 0);
  return {
    sources: [...sources]
      .map(([source, sums]) => ({ ...sums, source, rate: rate(sums), paid: [...sums.paid].map(([currency, sum]) => ({ currency, amount: sum / 100 })).sort((a, b) => a.currency.localeCompare(b.currency)) }))
      .sort((a, b) => b.leads - a.leads || a.source.localeCompare(b.source)),
    total: { ...total, rate: rate(total) },
  };
}
