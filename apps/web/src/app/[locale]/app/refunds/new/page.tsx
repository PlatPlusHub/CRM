import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { RefundForm } from "@/components/crm/finance-forms";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, getFinanceParties } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new refund request. From a customer page the customer comes in the address and is checked against what the caller
 * may see; from the menu the caller first searches for the customer to refund.
 */
export default function NewRefundPage({ params, searchParams }: PageProps<"/[locale]/app/refunds/new">) {
  return (
    <Page accent="finance" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewRefund params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewRefund({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Refunds" }), getLabels(locale)]);
  const header = (
    <PageHeader title={t("new")}>
      <BackLink href="/app/refunds">{t("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayRefund) {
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
          <RefundForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} bookings={parties.bookings} payments={parties.payments} reasons={options.refundReasons} currency={options.currency ?? ""} />
        ) : (
          <Empty icon={Building2}>{t("unknownCustomer")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname="/app/refunds/new" term={searchTerm(query.q)} label={t("pick")} empty={t("noCustomers")} testid="refund-customer" />
    </>
  );
}
