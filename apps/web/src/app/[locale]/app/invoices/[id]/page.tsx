import { ReceiptText } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Facts, FinanceStatusBadge, Ltr, money, Section, When } from "@/components/crm/display";
import { InvoiceMoves, PaymentForm, ReceiptButton } from "@/components/crm/finance-forms";
import { Day } from "@/components/crm/finance-list";
import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
import { Timeline } from "@/components/crm/timeline";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, getInvoice } from "@/lib/crm";
import { PAYABLE_INVOICE_STATUSES } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { getAccountChoices } from "@/lib/money-accounts";

/** One invoice: who owes what, what was paid and receipted, the moves this caller may make, and its history. */
export default function InvoicePage({ params }: PageProps<"/[locale]/app/invoices/[id]">) {
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Invoice params={params} />
      </Suspense>
    </Page>
  );
}

async function Invoice({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, t, crm, format] = await Promise.all([
    getInvoice(id),
    getFinanceOptions(),
    getTranslations({ locale, namespace: "Invoices" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { invoice, payments, paid, outstanding, timeline, actors } = data;
  const status = invoice.status_code;
  const currency = invoice.currency_code;
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  const payable = options.mayPay && PAYABLE_INVOICE_STATUSES.includes(status);
  // After the dynamic reads, so each render (and each return after a payment) is a new start for the replay check.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      <Letterhead kind="invoice" branchId={invoice.booking?.branch_id} />
      <PageHeader
        icon={ReceiptText}
        title={invoice.invoice_number}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <FinanceStatusBadge t={crm} group="invoiceStatus" code={status} />
            <span className="font-semibold tabular-nums" data-testid="invoice-total">
              {money(format, invoice.total_amount, currency)}
            </span>
          </span>
        }
        actions={<PrintButton label={t("print")} />}
      >
        <BackLink href="/app/invoices">{t("title")}</BackLink>
      </PageHeader>

      <InvoiceMoves key={status} invoiceId={invoice.id} from={status} mayInvoice={options.mayInvoice} mayVoid={options.mayVoid && payments.length === 0} />
      {options.mayVoid && payments.length > 0 && status !== "voided" ? (
        <p className="text-sm text-muted-foreground" data-testid="void-note" data-print="hide">
          {t("voidPaid")}
        </p>
      ) : null}

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("customer"), invoice.customer ? link(`/app/customers/${invoice.customer.id}`, invoice.customer.full_name) : "—"],
            ...optional(
              invoice.booking,
              t("bookingFact"),
              invoice.booking ? link(`/app/bookings/${invoice.booking.id}`, invoice.booking.booking_reference ?? invoice.booking.title) : null,
            ),
            [t("number"), <Ltr key="number">{invoice.invoice_number}</Ltr>],
            [t("total"), money(format, invoice.total_amount, currency)],
            [t("paid"), <span key="paid" data-testid="invoice-paid">{money(format, paid, currency)}</span>],
            [t("outstanding"), <span key="outstanding" data-testid="invoice-outstanding">{money(format, outstanding, currency)}</span>],
            [t("issuedOn"), <Day key="issued" value={invoice.invoice_date} format={format} />],
            [t("due"), invoice.due_date ? <Day key="due" value={invoice.due_date} format={format} /> : t("noDue")],
            ...optional(invoice.author, t("createdBy"), <span key="author" data-print="hide">{invoice.author?.full_name}</span>),
            ...optional(invoice.voided_at, t("voidedAt"), <When key="voided" value={invoice.voided_at} format={format} />),
            ...optional(invoice.void_reason, t("voidReasonFact"), <span key="void" className="whitespace-pre-wrap">{invoice.void_reason}</span>),
            [t("updatedAt"), <span key="updated" data-print="hide"><When value={invoice.updated_at} format={format} /></span>],
          ]}
        />
      </Section>

      <TotalInWords amount={invoice.total_amount} currency={currency} />

      <Section id="payments" title={t("payments")}>
        {payments.length === 0 ? (
          <Empty>{t("noPayments")}</Empty>
        ) : (
          <ul className="divide-y surface">
            {payments.map((p) => (
              <li key={p.id} data-testid="payment-row" className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold tabular-nums">{money(format, p.amount, p.currency_code)}</span>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{codeLabel(crm, "paymentMethod", p.payment_method_code)}</span>
                    <span>
                      {t("paidOn")} <When value={p.paid_at} format={format} />
                    </span>
                    {p.reference_number ? <Ltr>{p.reference_number}</Ltr> : null}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm" data-testid="payment-receipt">
                  {p.receipts.length > 0 ? (
                    p.receipts.map((r) => (
                      <span key={r.id}>
                        {t("receipt")} {link(`/app/receipts/${r.id}`, r.receipt_number)}
                      </span>
                    ))
                  ) : options.mayReceipt ? (
                    <ReceiptButton paymentId={p.id} invoiceId={invoice.id} />
                  ) : (
                    <span className="text-muted-foreground">{t("noReceipt")}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {payable ? (
          <PaymentForm key={idempotencyKey} invoiceId={invoice.id} idempotencyKey={idempotencyKey} currency={currency} methods={options.methods} money={await getAccountChoices(currency)} />
        ) : options.mayPay ? (
          <p className="text-sm text-muted-foreground" data-print="hide">
            {status === "draft" ? t("draftNote") : t("closedNote")}
          </p>
        ) : null}
      </Section>

      <div data-print="hide">
        <Section id="timeline" title={crm("timeline")}>
          <Timeline t={crm} format={format} events={timeline} actors={actors} />
        </Section>
      </div>
    </>
  );
}
