"use client";

import { useLocale, useTranslations } from "next-intl";
import { keepTyped, useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { advanceRefund, createInvoice, issueReceipt, moveInvoice, recordPayment, recordRefund, recordSupplierPayment, removeSalesTarget, setSalesTarget } from "@/app/actions/finance";
import { type AccountChoice, AccountFields, type RateChoice } from "@/components/crm/money-account-forms";
import { CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { REFUND_MOVES } from "@/lib/crm-params";

// S5: the finance forms. Each posts to its own action in app/actions/finance.ts, which writes through the RPC as the
// signed-in user; the currency is never the browser's (the action reads the company's, or the invoice's), and a create
// carries the key its page made, under which the database makes one record.

type Party = { id: string; full_name: string };
type BookingChoice = { id: string; title: string; booking_reference: string | null };
type PaymentChoice = { id: string; amount: number; currency_code: string; paid_at: string; reference_number: string | null };

/** The accounts money can go through, and the recorded rates out of its currency. */
type Money = { accounts: AccountChoice[]; rates: RateChoice[] };

const FORM = "surface p-4 sm:p-6";
export const AMOUNT_PATTERN = "\\d{1,12}(\\.\\d{1,2})?";

function CustomerFact({ label, customer }: { label: string; customer: Party }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <div className="flex flex-col gap-0.5">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="font-medium">
          <bdi>{customer.full_name}</bdi>
        </dd>
      </div>
    </dl>
  );
}

function BookingSelect({ label, none, bookings, value }: { label: string; none: string; bookings: BookingChoice[]; value?: string }) {
  return (
    <Field>
      <FieldLabel htmlFor="bookingId">{label}</FieldLabel>
      <NativeSelect id="bookingId" name="bookingId" defaultValue={value ?? ""} className="w-full">
        <NativeSelectOption value="">{none}</NativeSelectOption>
        {bookings.map((b) => (
          <NativeSelectOption key={b.id} value={b.id}>
            {b.booking_reference ? `${b.booking_reference} · ${b.title}` : b.title}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** An amount above or at zero. With `onChange` the caller holds the value, to work something out from it as it is typed. */
export function AmountField({
  id,
  name = id,
  label,
  hint,
  value,
  required = true,
  pattern = AMOUNT_PATTERN,
  onChange,
}: {
  id: string;
  name?: string;
  label: string;
  hint?: string;
  value?: string;
  required?: boolean;
  pattern?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        name={name}
        inputMode="decimal"
        pattern={pattern}
        required={required}
        autoComplete="off"
        dir="ltr"
        {...(onChange ? { value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) } : { defaultValue: value })}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
    </Field>
  );
}

/** When the money moved (Cairo time; empty means now) and its bank or wallet reference. */
export function PaidFields({ label, hint, reference, values }: { label: string; hint: string; reference: string; values?: Record<string, string> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="paidAt">{label}</FieldLabel>
        <Input id="paidAt" name="paidAt" type="datetime-local" dir="ltr" defaultValue={values?.paidAt} aria-describedby="paidAt-hint" />
        <FieldDescription id="paidAt-hint">{hint}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="reference">{reference}</FieldLabel>
        <Input id="reference" name="reference" maxLength={100} autoComplete="off" dir="ltr" defaultValue={values?.reference} />
      </Field>
    </div>
  );
}

/** A new draft invoice for one customer, optionally for one of their bookings. */
export function InvoiceForm({ idempotencyKey, customer, bookings, currency }: { idempotencyKey: string; customer: Party; bookings: BookingChoice[]; currency: string }) {
  const t = useTranslations("Invoices");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createInvoice, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className={FORM}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="customerId" value={customer.id} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <CustomerFact label={t("customer")} customer={customer} />
        <BookingSelect label={t("booking")} none={t("noBooking")} bookings={bookings} value={v?.bookingId} />
        <AmountField id="totalAmount" label={t("totalAmount")} hint={t("currencyNote", { currency })} value={v?.totalAmount} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="invoiceDate">{t("invoiceDate")}</FieldLabel>
            <Input id="invoiceDate" name="invoiceDate" type="date" dir="ltr" defaultValue={v?.invoiceDate} />
          </Field>
          <Field>
            <FieldLabel htmlFor="dueDate">{t("dueDate")}</FieldLabel>
            <Input id="dueDate" name="dueDate" type="date" dir="ltr" defaultValue={v?.dueDate} aria-describedby="dueDate-hint" />
            <FieldDescription id="dueDate-hint">{t("dueHint")}</FieldDescription>
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * Issuing a draft (ISSUE_INVOICE) and voiding (VOID_INVOICE) are two forms: a void needs its reason, an issue does not,
 * so the required reason never blocks the issue button. The page passes mayVoid only while no payment is on the invoice:
 * the database refuses that void (guard_invoice_void).
 */
export function InvoiceMoves({ invoiceId, from, mayInvoice, mayVoid }: { invoiceId: string; from: string; mayInvoice: boolean; mayVoid: boolean }) {
  const t = useTranslations("Invoices");
  const locale = useLocale();
  const [issued, issue, issuing] = useActionState(moveInvoice, undefined);
  const [voided, voidIt, voiding] = useActionState(moveInvoice, undefined);
  const hydrated = useHydrated();
  const canIssue = mayInvoice && from === "draft";
  const canVoid = mayVoid && from !== "voided";
  if (!canIssue && !canVoid) return null;
  const busy = !hydrated || issuing || voiding;
  return (
    <section aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
      {canIssue ? (
        <form action={issue} aria-label={t("move.issued")} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <input type="hidden" name="from" value={from} />
          <WriteAlert error={issued?.error} />
          <Button type="submit" name="to" value="issued" size="sm" disabled={busy} className="w-fit">
            {t("move.issued")}
          </Button>
        </form>
      ) : null}
      {canVoid ? (
        <form action={voidIt} aria-label={t("move.voided")} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <input type="hidden" name="from" value={from} />
          <WriteAlert error={voided?.error} />
          <ReasonField id="voidReason" label={t("voidReason")} hint={t("voidHint")} required value={voided?.values?.reason} />
          <Button type="submit" name="to" value="voided" size="sm" variant="destructive" disabled={busy} className="w-fit">
            {t("move.voided")}
          </Button>
        </form>
      ) : null}
    </section>
  );
}

/** A customer payment on an issued invoice, in the invoice's currency; the database refuses more than is still owed. */
export function PaymentForm({ invoiceId, idempotencyKey, currency, methods, money }: { invoiceId: string; idempotencyKey: string; currency: string; methods: string[]; money: Money }) {
  const t = useTranslations("Invoices");
  const a = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordPayment, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} onReset={keepTyped} aria-label={t("pay")} className={FORM} data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField id="amount" label={t("amount")} hint={t("payHint", { currency })} value={v?.amount} />
          <CodeSelect id="method" label={t("method")} group="paymentMethod" codes={methods} value={v?.method} required />
        </div>
        <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("reference")} values={v} />
        <AccountFields label={a("paidInto")} currency={currency} {...money} values={v} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("pay")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Issues the one receipt a payment may have; the database numbers it. */
export function ReceiptButton({ paymentId, invoiceId }: { paymentId: string; invoiceId: string }) {
  const t = useTranslations("Invoices");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(issueReceipt, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("issueReceipt")} className="flex flex-col gap-2" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="paymentId" value={paymentId} />
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <WriteAlert error={state?.error} />
      <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("issueReceipt")}
      </Button>
    </form>
  );
}

/** A refund request for one customer, optionally against one of their bookings or the payment it returns. */
export function RefundForm({
  idempotencyKey,
  customer,
  bookings,
  payments,
  reasons,
  currency,
}: {
  idempotencyKey: string;
  customer: Party;
  bookings: BookingChoice[];
  payments: PaymentChoice[];
  reasons: string[];
  currency: string;
}) {
  const t = useTranslations("Refunds");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordRefund, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className={FORM}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="customerId" value={customer.id} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <CustomerFact label={t("customer")} customer={customer} />
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField id="amount" label={t("amount")} hint={t("currencyNote", { currency })} value={v?.amount} />
          <CodeSelect id="refundReason" label={t("refundReason")} group="refundReason" codes={reasons} value={v?.refundReason} required />
        </div>
        <BookingSelect label={t("booking")} none={t("noBooking")} bookings={bookings} value={v?.bookingId} />
        <Field>
          <FieldLabel htmlFor="originalPaymentId">{t("payment")}</FieldLabel>
          <NativeSelect id="originalPaymentId" name="originalPaymentId" defaultValue={v?.originalPaymentId ?? ""} className="w-full">
            <NativeSelectOption value="">{t("noPayment")}</NativeSelectOption>
            {payments.map((p) => (
              <NativeSelectOption key={p.id} value={p.id}>
                {`${p.amount} ${p.currency_code} · ${p.paid_at.slice(0, 10)}${p.reference_number ? ` · ${p.reference_number}` : ""}`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A refund's moves (RECORD_REFUND), one button each, with an optional note kept in its history. */
export function RefundMoves({ id, from, seen, held, mayMove, currency, money }: { id: string; from: string; seen: string; held: string; mayMove: boolean; currency: string; money: Money }) {
  const t = useTranslations("Refunds");
  const a = useTranslations("Accounts");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceRefund, undefined);
  const hydrated = useHydrated();
  const moves = mayMove ? (REFUND_MOVES[from] ?? []) : [];
  if (!moves.length) return null;
  const tone = (to: string) => (to === "approved" || to === "completed" || to === "processing" ? "default" : to === "rejected" ? "destructive" : "outline");
  return (
    <form action={action} onReset={keepTyped} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="seen" value={seen} />
      <input type="hidden" name="held" value={held} />
      <WriteAlert error={state?.error} />
      <ReasonField id="reason" label={t("reason")} hint={t("reasonHint")} value={state?.values?.reason} />
      {moves.includes("completed") ? <AccountFields label={a("refundFrom")} currency={currency} {...money} values={state?.values} /> : null}
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
            {t(`move.${to}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}

/** A payment we made to a supplier, in the company's currency. */
export function SupplierPaymentForm({
  idempotencyKey,
  suppliers,
  methods,
  currency,
  money,
}: {
  idempotencyKey: string;
  suppliers: { id: string; name: string }[];
  methods: string[];
  currency: string;
  money: Money;
}) {
  const t = useTranslations("SupplierPayments");
  const a = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordSupplierPayment, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} onReset={keepTyped} aria-label={t("new")} className={FORM}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="supplierId">{t("supplier")}</FieldLabel>
          <NativeSelect id="supplierId" name="supplierId" required defaultValue={v?.supplierId ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {t("choose")}
            </NativeSelectOption>
            {suppliers.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField id="amount" label={t("amount")} hint={t("currencyNote", { currency })} value={v?.amount} />
          <CodeSelect id="method" label={t("method")} group="paymentMethod" codes={methods} value={v?.method} required />
        </div>
        <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("reference")} values={v} />
        <AccountFields label={a("paidFrom")} currency={currency} {...money} values={v} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** One employee's sales target for the month on screen (MANAGE_USERS); setting it again replaces the amount. */
export function SalesTargetForm({ month, currency, staff }: { month: string; currency: string; staff: { id: string; name: string }[] }) {
  const t = useTranslations("Targets");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(setSalesTarget, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("set")} data-print="hide" className={FORM}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="month" value={month} />
      <FieldGroup>
        <h2 className="text-base font-semibold">{t("set")}</h2>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="userId">{t("employee")}</FieldLabel>
          <NativeSelect id="userId" name="userId" required defaultValue={v?.userId ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {t("choose")}
            </NativeSelectOption>
            {staff.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <AmountField id="amount" label={t("amount", { currency })} hint={t("amountHint")} value={v?.amount} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("save")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Remove one employee's target for the month; what they sold stays. */
export function SalesTargetRemove({ userId, name, month, currency }: { userId: string; name: string; month: string; currency: string }) {
  const t = useTranslations("Targets");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(removeSalesTarget, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} data-print="hide" className="mt-auto flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="currency" value={currency} />
      <WriteAlert error={state?.error} />
      <Button type="submit" variant="ghost" size="sm" disabled={!hydrated || pending} aria-label={t("removeOf", { name })} className="w-fit">
        {pending ? c("pending") : t("remove")}
      </Button>
    </form>
  );
}
