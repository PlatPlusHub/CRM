/**
 * Pure helpers for the My sales and Team sales pages and their CSV exports: totals per currency and CSV text. No database access;
 * unit-tested in sales.test.ts.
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

/** The sellers' rows added up per currency, by salesTotals' rules: in cents, never mixed, largest sales first. */
export function teamTotals(rows: readonly TeamFigures[], fallback = "") {
  const totals = new Map<string, number[]>();
  for (const row of rows) {
    const currency = row.currency_code ?? fallback;
    const parts = [Number(row.item_count ?? 0) * 100, ...[row.selling_total, row.cost_total, row.gross_profit, row.commission_total, row.company_profit].map(cents)];
    const before = totals.get(currency);
    totals.set(currency, before ? before.map((sum, i) => sum + parts[i]) : parts);
  }
  return [...totals]
    .map(([currency, sums]): TeamTotal => {
      const [items, sales, cost, grossProfit, commission, companyProfit] = sums.map((sum) => sum / 100);
      return { currency, items, sales, cost, grossProfit, commission, companyProfit };
    })
    .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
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
