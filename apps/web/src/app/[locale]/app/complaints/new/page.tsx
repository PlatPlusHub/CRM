import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { CaseForm } from "@/components/crm/desk-forms";
import { Empty } from "@/components/crm/display";
import { getCaseParties, getDeskOptions } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new complaint. From a customer page the customer comes in the address and is checked against what the caller may
 * see; from the menu the caller first searches for the customer who complained.
 */
export default function NewComplaintPage({ params, searchParams }: PageProps<"/[locale]/app/complaints/new">) {
  return (
    <Page accent="service" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewComplaint params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewComplaint({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Complaints" }), getTranslations({ locale, namespace: "Crm" })]);
  const header = (
    <PageHeader title={t("new")}>
      <BackLink href="/app/complaints">{t("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayFileComplaint) {
    return (
      <>
        {header}
        <Empty>{crm("write.error.denied")}</Empty>
      </>
    );
  }
  if (customerId) {
    const parties = await getCaseParties(customerId);
    // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
    const since = new Date().toISOString();
    return (
      <>
        {header}
        {parties ? (
          <CaseForm key={since} kind="complaint" since={since} customer={parties.customer} bookings={parties.bookings} codes={options.complaintCategories} severities={options.complaintSeverities} />
        ) : (
          <Empty icon={Building2}>{t("unknownCustomer")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname="/app/complaints/new" term={searchTerm(query.q)} label={t("pick")} empty={t("noCustomers")} testid="case-customer" />
    </>
  );
}
