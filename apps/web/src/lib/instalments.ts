export type Instalment = { dueDate: string; amount: string };

/** The most instalments create_instalment_plan takes. */
export const MAX_INSTALMENTS = 60;

const cents = (value: number) => Math.round(value * 100);

/** The same day `months` later, or that month's last day when it is shorter (31 January, then 28 February). */
function monthsLater(day: string, months: number) {
  const [year, month, date] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(date, last))).toISOString().slice(0, 10);
}

/** `count` equal monthly instalments from `first` that add up to `total` exactly: the last one takes the odd cents. */
export function splitEvenly(total: number, count: number, first: string): Instalment[] {
  const whole = cents(total);
  const share = Math.floor(whole / count);
  return Array.from({ length: count }, (_, i) => ({
    dueDate: monthsLater(first, i),
    amount: ((i === count - 1 ? whole - share * (count - 1) : share) / 100).toFixed(2),
  }));
}

/** What the instalments still leave of the price (below zero when they are over it); an amount not yet a number counts as nothing. */
export function leftToPlan(total: number, rows: readonly Instalment[]) {
  return (cents(total) - rows.reduce((sum, row) => sum + (Number.isFinite(Number(row.amount)) ? cents(Number(row.amount)) : 0), 0)) / 100;
}

/** What the company keeps of a cancelled service: what it kept of the price less what the supplier kept of the cost. */
export function agencyKeeps({ selling, cost, customerRefund, supplierRefund }: { selling: number; cost: number; customerRefund: number; supplierRefund: number }) {
  return (cents(selling) - cents(customerRefund) - (cents(cost) - cents(supplierRefund))) / 100;
}
