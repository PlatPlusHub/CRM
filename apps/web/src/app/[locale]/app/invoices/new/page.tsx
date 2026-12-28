import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { InvoiceForm } from "@/components/crm/finance-forms";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, getFinanceParties } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new draft invoice. From a customer page the customer comes in the address and is checked against what the caller
 * may see; from the menu the caller first searches for the customer to invoice.
 */
export default function NewInvoicePage({ params, searchParams }: PageProps<"/[locale]/app/invoices/new">) {
  return (
    <Page accent="finance" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewInvoice params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewInvoice({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Invoices" }), getLabels(locale)]);
  const header = (
    <PageHeader title={t("new")}>
      <BackLink href="/app/invoices">{t("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayInvoice) {
    return (
      <>
        {header}
        <Empty>{crm("write.error.denied")}</Empty>
      </>
    );
  }
  if (customerId) {
    const parties = await getFinanceParties(customerId);
    const idempotencyKey = crypto.randomUUID();
    return (
      <>
        {header}
        {parties ? (
          <InvoiceForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} bookings={parties.bookings} currency={options.currency ?? ""} />
        ) : (
          <Empty icon={Building2}>{t("unknownCustomer")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname="/app/invoices/new" term={searchTerm(query.q)} label={t("pick")} empty={t("noCustomers")} testid="invoice-customer" />
    </>
  );
}
