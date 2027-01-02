import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CreditWarning } from "@/components/crm/credit-warning";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { QuotationForm } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getQuotation, getQuotationOptions, getQuotationParties } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new draft quotation. From a customer or lead page the customer comes in the address and is checked against what the
 * caller may see; from the menu the caller first searches for the customer to quote. `from` names a quotation the caller
 * may see: its lines are offered for the new draft, for the same customer or another one.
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
  const [options, copied, q, crm] = await Promise.all([
    getQuotationOptions(),
    getQuotation(one(query.from)),
    getTranslations({ locale, namespace: "Quotations" }),
    getLabels(locale),
  ]);
  const source = options.mayCreate && copied?.items.length ? copied : null;
  const other = source ? (
    <Button asChild variant="outline">
      <Link href={`/app/quotations/new?from=${source.quotation.id}`}>{q("copyOther")}</Link>
    </Button>
  ) : null;
  const header = (
    <PageHeader title={q("new")} description={source ? q("copyFrom", { number: source.quotation.quotation_number }) : undefined} actions={customerId ? other : null}>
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
          <QuotationForm
            key={idempotencyKey}
            idempotencyKey={idempotencyKey}
            customer={parties.customer}
            lead={source ? null : parties.lead}
            currency={options.currency}
            copy={source ? { id: source.quotation.id, number: source.quotation.quotation_number, currency: source.quotation.currency_code, items: source.items } : undefined}
          />
        ) : (
          <Empty icon={Building2}>{q("unquotable")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker
        locale={locale}
        pathname="/app/quotations/new"
        term={searchTerm(query.q)}
        label={q("pick")}
        empty={q("noCustomers")}
        testid="quote-customer"
        keep={source ? { from: source.quotation.id } : undefined}
      />
    </>
  );
}
