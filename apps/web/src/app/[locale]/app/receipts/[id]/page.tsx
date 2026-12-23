import { ReceiptText } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Facts, Ltr, money, Section, When } from "@/components/crm/display";
import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getReceipt } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One receipt as it is handed to the customer: who paid, how much, how, and the invoice it settles. */
export default function ReceiptPage({ params }: PageProps<"/[locale]/app/receipts/[id]">) {
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Receipt params={params} />
      </Suspense>
    </Page>
  );
}

async function Receipt({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, t, invoices, crm, format] = await Promise.all([
    getReceipt(id),
    getTranslations({ locale, namespace: "Receipts" }),
    getTranslations({ locale, namespace: "Invoices" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { receipt, payment, invoices: settled, branchId } = data;
  return (
    <>
      <Letterhead kind="receipt" branchId={branchId} />
      <PageHeader icon={ReceiptText} title={receipt.receipt_number} actions={<PrintButton label={invoices("print")} />}>
        {settled[0] ? <BackLink href={`/app/invoices/${settled[0].id}`}>{settled[0].invoice_number}</BackLink> : <BackLink href="/app/invoices">{invoices("title")}</BackLink>}
      </PageHeader>
      <Section id="details" title={invoices("details")}>
        <Facts
          items={[
            [t("from"), payment.customer?.full_name ?? "—"],
            [
              t("amount"),
              <span key="amount" className="font-semibold tabular-nums" data-testid="receipt-amount">
                {money(format, payment.amount, payment.currency_code)}
              </span>,
            ],
            [t("method"), codeLabel(crm, "paymentMethod", payment.payment_method_code)],
            ...(payment.reference_number ? [[t("reference"), <Ltr key="reference">{payment.reference_number}</Ltr>] as [string, React.ReactNode]] : []),
            [t("paidAt"), <When key="paid" value={payment.paid_at} format={format} />],
            [t("issuedAt"), <When key="issued" value={receipt.issued_at} format={format} />],
            ...(settled.length
              ? [
                  [
                    t("invoices"),
                    <span key="invoices" className="flex flex-wrap gap-x-3">
                      {settled.map((invoice) => (
                        <Link key={invoice.id} href={`/app/invoices/${invoice.id}`} className="underline-offset-4 hover:text-mod hover:underline">
                          <Ltr>{invoice.invoice_number}</Ltr>
                        </Link>
                      ))}
                    </span>,
                  ] as [string, React.ReactNode],
                ]
              : []),
          ]}
        />
      </Section>
      <TotalInWords amount={payment.amount} currency={payment.currency_code} />
    </>
  );
}
