"use server";

import type { WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import {
  financeLinksFit,
  getCancellationSettlement,
  getInvoiceState,
  getPaymentSchedule,
  getRefundState,
  getTenantCurrency,
} from "@/lib/crm";
import {
  echo,
  parseInstalmentPlanForm,
  parseInvoiceForm,
  parseInvoiceMoveForm,
  parsePaymentForm,
  parseReceiptForm,
  parseRefundForm,
  parseRefundMoveForm,
  parseSalesTargetForm,
  parseSalesTargetRemoval,
  parseSettlementForm,
  parseSupplierPaymentForm,
  refundIsDone,
  writeError,
} from "@/lib/crm-forms";
import { settle, writer } from "@/lib/writes";

// FE-7: the finance writes. Each goes through its own RPC as the signed-in user: the database checks the key, the
// tenant, the amount against what is owed and the state. A create carries its form's idempotency key: the database makes
// one record for a key however often or however close together it arrives, answers a repeat with that record, and refuses
// the key with other details. A refused move reads the record again (settle). The currency is never the browser's: the
// company's for an invoice, refund or supplier payment, the invoice's for a payment.

const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

/** The account the money goes through and the recorded rate, when the form named them. */
const through = ({ accountId, rateId }: { accountId: string | null; rateId: string | null }) => ({
  p_financial_account_id: accountId ?? undefined,
  p_exchange_rate_id: rateId ?? undefined,
});

/** A draft invoice for a customer (create_invoice, CREATE_INVOICE), optionally for one of their bookings. */
export async function createInvoice(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["customerId", "bookingId", "totalAmount", "invoiceDate", "dueDate"]);
  const parsed = parseInvoiceForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId }))) return { error: "invalid", values };
  const currency = await getTenantCurrency();
  if (!currency) return { error: "noCurrency", values };
  const { data, error } = await supabase.rpc("create_invoice", {
    p_customer_id: input.customerId,
    p_currency_code: currency,
    p_total_amount: input.totalAmount,
    p_booking_id: input.bookingId ?? undefined,
    p_invoice_date: input.invoiceDate ?? undefined,
    p_due_date: input.dueDate ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`/app/invoices/${data}`, formData);
}

/** Issue a draft invoice (issue_invoice, CREATE_INVOICE) or void one (void_invoice, VOID_INVOICE, with its reason). */
export async function moveInvoice(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseInvoiceMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } =
    input.to === "issued"
      ? await supabase.rpc("issue_invoice", { p_invoice_id: input.invoiceId, p_reason: input.reason ?? undefined })
      : await supabase.rpc("void_invoice", { p_invoice_id: input.invoiceId, p_reason: input.reason ?? "" });
  if (error) {
    const refused = await settle(getInvoiceState(input.invoiceId), error, (now) => now.status_code === input.to, (now) => now.status_code === input.from);
    if (refused) return { error: refused, values };
  }
  return page(`/app/invoices/${input.invoiceId}`, formData);
}

/** A customer payment on an invoice (record_payment, RECORD_PAYMENT); the database refuses more than is owed. */
export async function recordPayment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["amount", "method", "paidAt", "reference", "accountId", "rateId"]);
  const parsed = parsePaymentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const path = `/app/invoices/${input.invoiceId}`;
  const { error } = await supabase.rpc("record_payment", {
    p_invoice_id: input.invoiceId,
    p_amount: input.amount,
    p_payment_method_code: input.methodCode,
    p_paid_at: input.paidAt ?? undefined,
    p_reference_number: input.reference ?? undefined,
    ...through(input),
    p_idempotency_key: input.key,
  });
  if (error) return { error: writeError(error), values };
  return page(path, formData);
}

/** A receipt for a payment (issue_receipt, CREATE_RECEIPT); a second request for the same payment is a replay. */
export async function issueReceipt(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseReceiptForm(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const input = parsed.value;
  const { error } = await supabase.rpc("issue_receipt", { p_payment_id: input.paymentId });
  if (error && !error.message?.includes("a receipt already exists")) return { error: writeError(error), values: {} };
  return page(input.invoiceId ? `/app/invoices/${input.invoiceId}` : "/app/invoices", formData);
}

/** A refund to a customer (record_refund, RECORD_REFUND), requested first; the booking and payment must be theirs. */
export async function recordRefund(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["customerId", "amount", "refundReason", "bookingId", "originalPaymentId"]);
  const parsed = parseRefundForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId, paymentId: input.originalPaymentId }))) return { error: "invalid", values };
  const currency = await getTenantCurrency();
  if (!currency) return { error: "noCurrency", values };
  const { data, error } = await supabase.rpc("record_refund", {
    p_customer_id: input.customerId,
    p_amount: input.amount,
    p_currency_code: currency,
    p_refund_reason_code: input.reasonCode,
    p_booking_id: input.bookingId ?? undefined,
    p_original_payment_id: input.originalPaymentId ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`/app/refunds/${data}`, formData);
}

/** Move a refund on (advance_refund, RECORD_REFUND); the database's table decides. */
export async function advanceRefund(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason", "accountId", "rateId"]);
  const parsed = parseRefundMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  // The person decides on the refund the page showed: saved again since, the database refuses the move.
  const { error } = await supabase.rpc("advance_refund", {
    p_refund_id: input.id,
    p_to_status: input.to,
    p_reason: input.reason ?? undefined,
    ...through(input),
    p_seen_updated_at: input.seen,
  });
  if (error) {
    const refused = await settle(getRefundState(input.id), error, (after) => refundIsDone(after, input), (after) => after.refund_status_code === input.from);
    if (refused) return { error: refused, values };
  }
  return page(`/app/refunds/${input.id}`, formData);
}

/** A payment to a supplier (record_supplier_payment, RECORD_PAYMENT) in the company's currency. */
export async function recordSupplierPayment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["supplierId", "amount", "method", "paidAt", "reference", "accountId", "rateId"]);
  const parsed = parseSupplierPaymentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const currency = await getTenantCurrency();
  if (!currency) return { error: "noCurrency", values };
  const { error } = await supabase.rpc("record_supplier_payment", {
    p_supplier_id: input.supplierId,
    p_amount: input.amount,
    p_currency_code: currency,
    p_payment_method_code: input.methodCode,
    p_booking_id: input.bookingId ?? undefined,
    p_paid_at: input.paidAt ?? undefined,
    p_reference_number: input.reference ?? undefined,
    ...through(input),
    p_idempotency_key: input.key,
  });
  if (error) return { error: writeError(error), values };
  return page("/app/supplier-payments", formData);
}

/** An employee's sales target for a month in the company's currency (set_sales_target, MANAGE_USERS); a second one replaces the first. */
export async function setSalesTarget(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["userId", "amount"]);
  const parsed = parseSalesTargetForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const currency = await getTenantCurrency();
  if (!currency) return { error: "noCurrency", values };
  const { userId, month, amount } = parsed.value;
  const { error } = await supabase.rpc("set_sales_target", {
    p_user_id: userId,
    p_month: month,
    p_currency_code: currency,
    p_amount: amount,
  });
  if (error) return { error: writeError(error), values };
  return page(`/app/targets?month=${month.slice(0, 7)}`, formData);
}

/** Remove one target: set_sales_target reads a null amount as "none" (its generated type cannot say so). */
export async function removeSalesTarget(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const parsed = parseSalesTargetRemoval(formData);
  if (!parsed.ok) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { userId, month, currency } = parsed.value;
  const { error } = await supabase.rpc("set_sales_target", {
    p_user_id: userId,
    p_month: month,
    p_currency_code: currency,
    p_amount: null as unknown as number,
  });
  if (error) return { error: writeError(error), values: {} };
  return page(`/app/targets?month=${month.slice(0, 7)}`, formData);
}

/**
 * The booking's price in one currency as dated, issued invoices (create_instalment_plan, CREATE_INVOICE). The database
 * refuses a second plan, so a refusal is a replay when the schedule already holds exactly the instalments sent.
 */
export async function createInstalmentPlan(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = {};
  const parsed = parseInstalmentPlanForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { bookingId, currency, instalments } = parsed.value;
  const { error } = await supabase.rpc("create_instalment_plan", { p_booking_id: bookingId, p_currency_code: currency, p_instalments: instalments });
  if (error) {
    const lines = (rows: { due_date: string; amount: number }[]) => rows.map((r) => `${r.due_date} ${r.amount.toFixed(2)}`).sort().join();
    const now = (await getPaymentSchedule(bookingId)).filter((r) => r.currency_code === currency);
    const same = lines(now.map((r) => ({ due_date: r.due_date, amount: Number(r.total_amount) }))) === lines(instalments);
    if (!same) return { error: writeError(error), values };
  }
  return page(`/app/bookings/${bookingId}`, formData);
}

/**
 * Cancels a service, or settles one already cancelled, with what the customer and the supplier get back
 * (cancel_with_supplier_penalty, RECORD_REFUND). Settling twice is refused, so the same two refunds are a replay.
 */
export async function settleCancellation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["cancellationReason", "refundReason", "reason"]);
  const parsed = parseSettlementForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("cancel_with_supplier_penalty", {
    p_booking_item_id: input.itemId,
    p_customer_refund: input.customerRefund,
    p_supplier_refund: input.supplierRefund,
    p_cancellation_reason_code: input.cancellationReason ?? undefined,
    p_refund_reason_code: input.refundReason,
    p_reason: input.reason ?? undefined,
  });
  if (error) {
    const now = (await getCancellationSettlement(input.bookingId)).find((r) => r.booking_item_id === input.itemId);
    const same = !!now && Number(now.customer_refund) === input.customerRefund && Number(now.supplier_refund) === input.supplierRefund;
    if (!same || input.customerRefund + input.supplierRefund === 0) return { error: writeError(error), values };
  }
  return page(`/app/bookings/${input.bookingId}`, formData);
}
