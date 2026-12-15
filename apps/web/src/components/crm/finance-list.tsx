import { Building2, CalendarClock, CalendarDays, CreditCard, Hash, Tag, Truck, UserRound } from "lucide-react";
import { Surface } from "@/components/app/page";
import { Link } from "@/i18n/navigation";
import type { InvoiceRow, RefundRow, SupplierPaymentRow } from "@/lib/crm";
import { codeLabel, Detail, FinanceStatusBadge, type Formatter, type Labels, Ltr, money, When } from "./display";

// S5: the finance lists, in the desk's inbox style: the number or amount opens the record (stretched over the row, one
// tab stop each), and the customer, dates and method wrap under it on a phone instead of hiding in columns.

const ROW =
  "relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5";
const OPEN = "font-medium outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4";
const DETAILS = "flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground";
const AMOUNT = "font-semibold tabular-nums";

/** A calendar day (an invoice or due date) in the reader's language, with no time of day. */
export function Day({ value, format }: { value: string | null | undefined; format: Formatter }) {
  if (!value) return null;
  return <time dateTime={value}>{format.dateTime(new Date(`${value}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>;
}

export function InvoiceList({ t, crm, format, rows, showCustomer }: { t: Labels; crm: Labels; format: Formatter; rows: InvoiceRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="invoice-row" className={ROW}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/invoices/${row.id}`} className={OPEN}>
                <Ltr>{row.invoice_number}</Ltr>
              </Link>
              <p className={DETAILS}>
                {showCustomer && row.customer ? (
                  <Detail icon={Building2} label={t("customer")}>
                    {row.customer.full_name}
                  </Detail>
                ) : null}
                <Detail icon={CalendarDays} label={t("issuedOn")}>
                  <Day value={row.invoice_date} format={format} />
                </Detail>
                <Detail icon={CalendarClock} label={t("due")}>
                  {row.due_date ? <Day value={row.due_date} format={format} /> : t("noDue")}
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className={AMOUNT}>{money(format, row.total_amount, row.currency_code)}</span>
              <FinanceStatusBadge t={crm} group="invoiceStatus" code={row.status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

export function RefundList({ t, crm, format, rows, showCustomer }: { t: Labels; crm: Labels; format: Formatter; rows: RefundRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="refund-row" className={ROW}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/refunds/${row.id}`} className={OPEN}>
                <span className="tabular-nums">{money(format, row.amount, row.currency_code)}</span>
              </Link>
              <p className={DETAILS}>
                {showCustomer && row.customer ? (
                  <Detail icon={Building2} label={t("customer")}>
                    {row.customer.full_name}
                  </Detail>
                ) : null}
                <Detail icon={Tag} label={t("refundReason")}>
                  {codeLabel(crm, "refundReason", row.refund_reason_code)}
                </Detail>
                <Detail icon={CalendarClock} label={t("requestedAt")}>
                  <When value={row.requested_at ?? row.created_at} format={format} />
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <FinanceStatusBadge t={crm} group="refundStatus" code={row.refund_status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

/** Supplier payments have no page of their own: each row is the whole record. */
export function SupplierPaymentList({ t, crm, format, rows }: { t: Labels; crm: Labels; format: Formatter; rows: SupplierPaymentRow[] }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="supplier-payment-row" className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="font-medium">
                <Truck aria-hidden className="me-1.5 inline size-4 align-[-2px] text-muted-foreground" />
                <bdi>{row.supplier?.name}</bdi>
              </p>
              <p className={DETAILS}>
                <Detail icon={CreditCard} label={t("method")}>
                  {codeLabel(crm, "paymentMethod", row.payment_method_code)}
                </Detail>
                {row.reference_number ? (
                  <Detail icon={Hash} label={t("reference")}>
                    <Ltr>{row.reference_number}</Ltr>
                  </Detail>
                ) : null}
                <Detail icon={CalendarClock} label={t("paidOn")}>
                  <When value={row.paid_at} format={format} />
                </Detail>
                {row.author ? (
                  <Detail icon={UserRound} label={t("recordedBy")}>
                    {row.author.full_name}
                  </Detail>
                ) : null}
              </p>
            </div>
            <span className={AMOUNT}>{money(format, row.amount, row.currency_code)}</span>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
