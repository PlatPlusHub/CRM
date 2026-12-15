import { Building2, UserPlus } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { LeadForm } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getCustomerSummary, getLeadFormOptions } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/**
 * A new lead, written through create_lead; ?source=call makes it a logged phone call (the caller's number required, the
 * source an ad or direct call). Both start from the customer (G22): ?customer=<id> links an existing customer the caller
 * can read; without it the caller picks one, by name or by typing the phone's digits, or starts without one
 * (?customer=none) for a new prospect, whose name and phone the form then asks.
 */
export default function NewLeadPage({ params, searchParams }: PageProps<"/[locale]/app/leads/new">) {
  return (
    <Page accent="leads" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewLead params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewLead({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = typeof query.customer === "string" ? query.customer : null;
  const call = query.source === "call";
  const keep: Record<string, string> = call ? { source: "call" } : {};
  const [options, customer, t, m] = await Promise.all([
    getLeadFormOptions(),
    customerId && customerId !== "none" ? getCustomerSummary(customerId) : null,
    getTranslations({ locale, namespace: "Crm" }),
    getTranslations({ locale, namespace: "Marketing" }),
  ]);
  // After the dynamic reads above, so every render (and every return after a success) is a new request key.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      <PageHeader title={call ? m("logCall") : t("write.newLead")}>
        <BackLink href="/app/leads">{t("leads")}</BackLink>
      </PageHeader>
      {options.places.length === 0 ? (
        <Empty>{t("write.error.denied")}</Empty>
      ) : !customerId ? (
        <CustomerPicker
          locale={locale}
          pathname="/app/leads/new"
          term={searchTerm(query.q)}
          label={t("write.pickCustomer")}
          empty={t("write.noCustomers")}
          testid="lead-customer"
          keep={keep}
          extra={
            <Button asChild variant="outline">
              <Link href={`/app/leads/new?${new URLSearchParams({ ...keep, customer: "none" })}`}>
                <UserPlus aria-hidden />
                {t("write.withoutCustomer")}
              </Link>
            </Button>
          }
        />
      ) : customerId !== "none" && !customer ? (
        <Empty icon={Building2}>{t("write.unknownCustomer")}</Empty>
      ) : (
        <LeadForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} customer={customer} call={call} />
      )}
    </>
  );
}
