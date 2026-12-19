"use server";

import type { WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import {
  financeLinksFit,
  findOwnInvoice,
  findOwnPayment,
  findOwnRefund,
  findOwnSupplierPayment,
  getInvoiceState,
  getRefundState,
  getTenantCurrency,
} from "@/lib/crm";
import {
  echo,
  parseInvoiceForm,
  parseInvoiceMoveForm,
  parsePaymentForm,
  parseReceiptForm,
  parseRefundForm,
  parseRefundMoveForm,
  parseSupplierPaymentForm,
  writeError,
} from "@/lib/crm-forms";
import { settle, writer } from "@/lib/writes";

// FE-7: the finance writes. Each goes through its own RPC as the signed-in user: the database checks the key, the
// tenant, the amount against what is owed and the state. None takes an idempotency key, so a create is replay-checked
// against the caller's own rows made since the form opened, and a refused move reads the record again (settle). The
// currency is never the browser's: the company's for an invoice, refund or supplier payment, the invoice's for a payment.

const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

/** A draft invoice for a customer (create_invoice, CREATE_INVOICE), optionally for one of their bookings. */
export async function createInvoice(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["customerId", "bookingId", "totalAmount", "invoiceDate", "dueDate"]);
  const parsed = parseInvoiceForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since ? await findOwnInvoice({ customerId: input.customerId, totalAmount: input.totalAmount, since: input.since }) : null;
  if (seen) return page(`/app/invoices/${seen}`, formData);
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
  const values = echo(formData, ["amount", "method", "paidAt", "reference"]);
  const parsed = parsePaymentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const path = `/app/invoices/${input.invoiceId}`;
  if (input.since && (await findOwnPayment({ invoiceId: input.invoiceId, amount: input.amount, since: input.since }))) return page(path, formData);
  const { error } = await supabase.rpc("record_payment", {
    p_invoice_id: input.invoiceId,
    p_amount: input.amount,
    p_payment_method_code: input.methodCode,
    p_paid_at: input.paidAt ?? undefined,
    p_reference_number: input.reference ?? undefined,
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
  const seen = input.since ? await findOwnRefund({ customerId: input.customerId, amount: input.amount, since: input.since }) : null;
  if (seen) return page(`/app/refunds/${seen}`, formData);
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
  });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`/app/refunds/${data}`, formData);
}

/** Move a refund on (advance_refund, RECORD_REFUND); the database's table decides. */
export async function advanceRefund(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  const parsed = parseRefundMoveForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await supabase.rpc("advance_refund", { p_refund_id: input.id, p_to_status: input.to, p_reason: input.reason ?? undefined });
  if (error) {
    const refused = await settle(getRefundState(input.id), error, (now) => now.refund_status_code === input.to, (now) => now.refund_status_code === input.from);
    if (refused) return { error: refused, values };
  }
  return page(`/app/refunds/${input.id}`, formData);
}

/** A payment to a supplier (record_supplier_payment, RECORD_PAYMENT) in the company's currency. */
export async function recordSupplierPayment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["supplierId", "amount", "method", "paidAt", "reference"]);
  const parsed = parseSupplierPaymentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  if (input.since && (await findOwnSupplierPayment({ supplierId: input.supplierId, amount: input.amount, since: input.since }))) return page("/app/supplier-payments", formData);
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
  });
  if (error) return { error: writeError(error), values };
  return page("/app/supplier-payments", formData);
}
