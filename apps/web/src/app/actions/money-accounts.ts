"use server";

import { refresh } from "next/cache";
import type { SavedState, WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { echo, parseCommissionForm, parseExpenseCancelForm, parseExpenseForm, parseMoneyAccountChange, parseMoneyAccountForm, parsePlaceMoneyForm, parseRateForm, parseStatementForm, placedTable, writeError } from "@/lib/crm-forms";
import { getMoneyPosting } from "@/lib/crm";
import { getStaff } from "@/lib/dal";
import { writer } from "@/lib/writes";

// The company's cash boxes, bank accounts and exchange rates. Each write runs as the signed-in user: the table's own
// guard asks for CREATE_JOURNAL_ENTRY (an account) or SET_EXCHANGE_RATE (a rate), and every change leaves an event.

/** Whether a saved row carries the time a form asks for; an empty time means the moment of saving, which `created_at` holds. */
const sameTime = (asked: string | null, saved: string, created: string) => (asked ? Date.parse(saved) === Date.parse(asked) : saved === created);

/** A new account. The same one sent twice is a replay: a name is used once in a company. */
export async function addMoneyAccount(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["name", "type", "currency", "opening"]);
  const parsed = parseMoneyAccountForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  const staff = supabase ? await getStaff() : null;
  if (!supabase || !staff) return { error: "denied", values };
  const { name, type, currency, opening } = parsed.value;
  const row = { name, financial_account_type_code: type, currency_code: currency, opening_balance: opening };
  const { error } = await supabase.from("financial_accounts").insert({ tenant_id: staff.tenant_id, ...row });
  if (error) {
    const refused = writeError(error);
    if (refused !== "nameTaken") return { error: refused, values };
    const { count } = await supabase.from("financial_accounts").select("id", { count: "exact", head: true }).match(row);
    if (!count) return { error: refused, values };
  }
  refresh();
  return { saved: true };
}

/** Rename an account or switch it off or on. Its currency and opening amount are not changed here. */
export async function changeMoneyAccount(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["name"]);
  const parsed = parseMoneyAccountChange(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { id, change } = parsed.value;
  const { data, error } = await supabase.from("financial_accounts").update(change).eq("id", id).select("id");
  if (error || !data.length) return { error: error ? writeError(error) : "denied", values };
  refresh();
  return { saved: true };
}

/** A new rate, saved under the form's own key: the same form sent again finds its first row, and a second form is a second rate. */
export async function addExchangeRate(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["from", "to", "rate", "paidAt", "source"]);
  const parsed = parseRateForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  const staff = supabase ? await getStaff() : null;
  if (!supabase || !staff) return { error: "denied", values };
  const { from, to, rate, at, source, key } = parsed.value;
  const row = { from_currency_code: from, to_currency_code: to, rate, source_note: source };
  const { error } = await supabase.from("exchange_rates").insert({ id: key, tenant_id: staff.tenant_id, ...row, effective_at: at ?? undefined });
  if (error) {
    const { data: first } = await supabase
      .from("exchange_rates")
      .select("from_currency_code, to_currency_code, rate, source_note, effective_at, created_at")
      .match({ id: key, set_by: staff.id })
      .maybeSingle();
    if (!first) return { error: writeError(error), values };
    const same = Object.entries(row).every(([name, value]) => first[name as keyof typeof row] === value);
    if (!same || !sameTime(at, first.effective_at, first.created_at)) return { error: "conflict", values };
  }
  refresh();
  return { saved: true };
}

/** Names the account of a payment, a completed refund or an expense that has none (RECORD_PAYMENT, RECORD_REFUND). One already named is left alone. */
export async function placeMoney(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["accountId", "rateId"]);
  const parsed = parsePlaceMoneyForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { kind, id, seen, accountId, rateId } = parsed.value;
  const place = { financial_account_id: accountId, exchange_rate_id: rateId };
  let write;
  if (kind === "office_expense") {
    // An expense's amount, currency and day are never rewritten, so its id is enough.
    write = supabase.from("expenses").update(place).eq("id", id).is("financial_account_id", null).select("id");
  } else {
    // The page showed the row as it was saved at `seen`, with no account. Saved again since, in any way, it is not the money this
    // account was chosen for: another amount, currency, day or direction. The row does not show its account, the reader does; an
    // account named after that look is a later save too.
    const posting = await getMoneyPosting(placedTable(kind) === "payments" ? "payment" : "refund", id);
    if (!posting || posting.financial_account_id) return { error: "stale", values };
    write = supabase.from(placedTable(kind)).update(place).match({ id, payment_direction_code: kind, updated_at: seen }).select("id");
  }
  const { data, error } = await write;
  if (error || !data.length) return { error: error ? writeError(error) : "stale", values };
  return redirect({ href: `/app/cash/accounts/${accountId}`, locale: localeOf(formData) });
}

/**
 * An office expense (RECORD_PAYMENT), saved under the form's own key: the same form sent again finds its first row, and a
 * second form with the same values is a second expense.
 */
export async function recordExpense(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["category", "amount", "currency", "paidTo", "branchId", "paidAt", "reference", "accountId", "rateId", "note"]);
  const parsed = parseExpenseForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  const staff = supabase ? await getStaff() : null;
  if (!supabase || !staff) return { error: "denied", values };
  const input = parsed.value;
  const row = {
    expense_category_code: input.category,
    amount: input.amount,
    currency_code: input.currency,
    branch_id: input.branchId,
    paid_to: input.paidTo,
    reference_number: input.reference,
    note: input.note,
    financial_account_id: input.accountId,
    exchange_rate_id: input.rateId,
  };
  const { error } = await supabase.from("expenses").insert({ id: input.key, tenant_id: staff.tenant_id, ...row, paid_at: input.paidAt ?? undefined });
  if (error) {
    const { data: first } = await supabase
      .from("expenses")
      .select("expense_category_code, amount, currency_code, branch_id, paid_to, reference_number, note, financial_account_id, exchange_rate_id, paid_at, created_at")
      .match({ id: input.key, created_by: staff.id })
      .maybeSingle();
    if (!first) return { error: writeError(error), values };
    const same = Object.entries(row).every(([name, value]) => first[name as keyof typeof row] === value);
    if (!same || !sameTime(input.paidAt, first.paid_at, first.created_at)) return { error: "conflict", values };
  }
  return redirect({ href: { pathname: "/app/cash/expenses", query: input.month ? { month: input.month } : {} }, locale: localeOf(formData) });
}

/**
 * One employee's commission for a month (RECORD_PAYMENT). The database takes one per employee, month and currency, so a
 * second save is refused, and nobody records their own; it also writes the employee's name on it.
 */
export async function recordCommission(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["amount", "paidAt", "reference", "accountId", "rateId", "note"]);
  const parsed = parseCommissionForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  const staff = supabase ? await getStaff() : null;
  if (!supabase || !staff) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.from("expenses").insert({
    tenant_id: staff.tenant_id,
    expense_category_code: "commission",
    commission_user_id: input.userId,
    commission_month: `${input.month}-01`,
    amount: input.amount,
    currency_code: input.currency,
    paid_at: input.paidAt ?? undefined,
    reference_number: input.reference,
    note: input.note,
    financial_account_id: input.accountId,
    exchange_rate_id: input.rateId,
  });
  if (error) return { error: writeError(error), values };
  return redirect({ href: { pathname: "/app/team-sales/commission", query: { month: input.month } }, locale: localeOf(formData) });
}

/** Cancels an expense with its reason (RECORD_PAYMENT). One already cancelled is left alone. */
export async function cancelExpense(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseExpenseCancelForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { id, reason } = parsed.value;
  const { data, error } = await supabase.from("expenses").update({ cancel_reason: reason }).eq("id", id).is("cancelled_at", null).select("id");
  if (error || !data.length) return { error: error ? writeError(error) : "stale", values };
  refresh();
  return { saved: true };
}

/** Marks an account's lines as seen on its statement, or takes the mark off (RECORD_PAYMENT): all of them or none. */
export async function markStatement(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["date"]);
  const parsed = parseStatementForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { accountId, lines, date } = parsed.value;
  const { error } = await supabase.rpc("mark_statement_lines", { p_financial_account_id: accountId, p_lines: lines, p_statement_date: date ?? undefined });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}
