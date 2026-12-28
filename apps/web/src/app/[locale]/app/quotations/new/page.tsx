import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CreditWarning } from "@/components/crm/credit-warning";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { QuotationForm } from "@/components/crm/write-forms";
import { getLabels } from "@/lib/company-names";
import { getQuotationOptions, getQuotationParties } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new draft quotation. From a customer or lead page the customer comes in the address and is checked against what the
 * caller may see; from the menu the caller first searches for the customer to quote.
 */
export default function NewQuotationPage({ params, searchParams }: PageProps<"/[locale]/app/quotations/new">) {
  return (
    <Page accent="quotations" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewQuotation params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewQuotation({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, q, crm] = await Promise.all([getQuotationOptions(), getTranslations({ locale, namespace: "Quotations" }), getLabels(locale)]);
  const header = (
    <PageHeader title={q("new")}>
      <BackLink href="/app/quotations">{q("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayCreate) {
    return (
      <>
        {header}
        <Empty>{crm("write.error.denied")}</Empty>
      </>
    );
  }
  if (customerId) {
    const parties = await getQuotationParties(customerId, one(query.lead) || null);
    // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
    const idempotencyKey = crypto.randomUUID();
    return (
      <>
        {header}
        {parties ? <CreditWarning customerId={customerId} locale={locale} /> : null}
        {parties ? (
          <QuotationForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} lead={parties.lead} currency={options.currency} />
        ) : (
          <Empty icon={Building2}>{q("unquotable")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname="/app/quotations/new" term={searchTerm(query.q)} label={q("pick")} empty={q("noCustomers")} testid="quote-customer" />
    </>
  );
}
