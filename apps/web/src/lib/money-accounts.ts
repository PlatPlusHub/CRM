import { cache } from "react";
import { getSession } from "@/lib/dal";
import { isUuid } from "@/lib/crm-params";
import { placedTable } from "@/lib/crm-forms";
import { everyRow, MOST_ROWS } from "@/lib/rows";

/** Reads for the money accounts and exchange rates, as the signed-in user. Balances and movements are the database's sums. */

async function database() {
  const session = await getSession();
  if (!session) throw new Error("No session");
  return session.supabase;
}

function fail(what: string, cause: unknown): never {
  throw new Error(`Could not read ${what}`, { cause });
}

const RATES_SHOWN = 50;
const RATE = "id, from_currency_code, to_currency_code, rate, effective_at, source_note";

/** One row per account, then one per currency for money that names no account (its id is empty). */
export async function getAccountBalances() {
  const { data, error } = await (await database()).rpc("financial_account_balances");
  if (error) fail("the money accounts", error);
  return data;
}

/** One account, or null when RLS hides it. */
export async function getMoneyAccount(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("financial_accounts")
    .select("id, name, financial_account_type_code, currency_code, is_active")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the money account", error);
  return data;
}

/** One line of app.financial_account_movements, which the public function answers as one JSON list, so a list is one state. */
type AccountMovement = {
  line_no: number;
  entry_date: string;
  kind: string;
  /** Empty on the opening line only, like its version. */
  source_id: string | null;
  party_name: string | null;
  reference: string | null;
  amount: number | null;
  currency_code: string | null;
  rate: number | null;
  account_amount: number | null;
  balance: number | null;
  statement_date: string | null;
  line_version: string | null;
};

/** When a payment or a refund was last saved, null when this reader does not see it. An expense's money is never rewritten, so it has none. */
export async function getMoneySeen(kind: string, id: string) {
  if (!isUuid(id) || kind === "office_expense") return null;
  const { data, error } = await (await database()).from(placedTable(kind)).select("updated_at").eq("id", id).maybeSingle();
  if (error) fail("when this money was last saved", error);
  return data?.updated_at ?? null;
}

/** The movements of a period with the balance after each, read whole; without an id, the money that names no account. */
export async function getAccountMovements({ id, from, to }: { id: string | null; from: string; to: string }) {
  const { data, error } = await (await database()).rpc("financial_account_movements", { p_financial_account_id: id ?? undefined, p_from: from, p_to: to });
  const lines = data as AccountMovement[] | null;
  if (error || !lines || lines.length > MOST_ROWS) fail("the account's movements", error ?? { count: lines?.length });
  return lines;
}

/** An account's oldest lines not yet marked as seen on its statement, as many as one save takes. */
export async function getUnseenMovements(id: string) {
  const { data, error } = await (await database()).rpc("financial_account_movements", { p_financial_account_id: id, p_unseen_only: true });
  if (error) fail("the lines not on a statement", error);
  return data as AccountMovement[];
}

/** The newest rates with who set each. */
export async function getExchangeRates() {
  const { data, error } = await (await database())
    .from("exchange_rates")
    .select(`${RATE}, setter:users!exchange_rates_set_by_fkey(full_name)`)
    .order("effective_at", { ascending: false })
    .order("id")
    .limit(RATES_SHOWN);
  if (error) fail("the exchange rates", error);
  return data;
}

/** The currencies an account or a rate can be in. */
export async function getCurrencyCodes() {
  const { data, error } = await (await database()).from("currencies").select("code").eq("is_active", true).order("code");
  if (error) fail("the currencies", error);
  return data.map(({ code }) => code);
}

/**
 * What a payment form offers: the accounts in use, and the rates out of the payment's currency that already started,
 * newest first (`every`: out of any currency, for a form that lets the currency be chosen). Both are empty for someone who
 * may not see the accounts, and the form then leaves the choice out.
 */
export const getAccountChoices = cache(async (currency: string | null, every = false) => {
  const supabase = await database();
  const accounts = await supabase.from("financial_accounts").select("id, name, currency_code").eq("is_active", true).order("name").order("id");
  if (accounts.error) fail("the money accounts", accounts.error);
  if (!every && (!currency || accounts.data.every((a) => a.currency_code === currency))) return { accounts: accounts.data, rates: [] };
  const started = supabase.from("exchange_rates").select(RATE).lte("effective_at", new Date().toISOString());
  const rates = await (every || !currency ? started : started.eq("from_currency_code", currency))
    .order("effective_at", { ascending: false })
    .order("id")
    .limit(RATES_SHOWN);
  if (rates.error) fail("the exchange rates", rates.error);
  return { accounts: accounts.data, rates: rates.data };
});

/** The office expenses paid in [from, to), newest first, read whole so the totals are never a part; the cancelled ones too. */
export async function listExpenses({ from, to, branch }: { from: string; to: string; branch?: string }) {
  const supabase = await database();
  return everyRow("the office expenses", (start, end) => {
    const read = supabase
      .from("expenses")
      .select(
        "id, expense_category_code, amount, currency_code, paid_at, paid_to, reference_number, note, exchange_rate_id, account_currency_code, account_amount, commission_user_id, commission_month, cancel_reason, cancelled_at, branch:branches!expenses_branch_id_fkey(name), account:financial_accounts!expenses_financial_account_id_fkey(name), author:users!expenses_created_by_fkey(full_name), canceller:users!expenses_cancelled_by_fkey(full_name)",
        { count: "exact" },
      )
      .gte("paid_at", from)
      .lt("paid_at", to);
    return (branch ? read.eq("branch_id", branch) : read).order("paid_at", { ascending: false }).order("id").range(start, end);
  });
}

/** The commission payouts recorded for one month (its first day), without the cancelled ones. */
export async function listCommissionPayouts(month: string) {
  const supabase = await database();
  return everyRow("the commission payouts", (start, end) =>
    supabase
      .from("expenses")
      .select("id, commission_user_id, currency_code, amount, paid_at, paid_to", { count: "exact" })
      .eq("commission_month", month)
      .is("cancelled_at", null)
      .order("id")
      .range(start, end),
  );
}

/** The commission paid to the signed-in person for the months of a period; nobody else's is readable this way. */
export async function listMyCommission({ firstDate, lastDate }: { firstDate: string; lastDate: string }) {
  const supabase = await database();
  const { data, error } = await supabase.rpc("my_commission_payouts", { p_from: firstDate, p_to: lastDate });
  if (error) fail("your commission payouts", error);
  return data;
}
