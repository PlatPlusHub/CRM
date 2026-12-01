import { ChevronLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Busy } from "@/components/crm/busy";
import { Empty, PageTitle } from "@/components/crm/display";
import { LeadForm } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getCustomerSummary, getLeadFormOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * A new lead, written through create_lead; ?customer= links it to an existing customer the caller can read, and
 * ?source=call makes it a logged phone call (the caller's number required, the source an ad or direct call).
 */
export default function NewLeadPage({ params, searchParams }: PageProps<"/[locale]/app/leads/new">) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewLead params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewLead({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = typeof query.customer === "string" ? query.customer : null;
  const call = query.source === "call";
  const [options, customer, t, m] = await Promise.all([
    getLeadFormOptions(),
    customerId ? getCustomerSummary(customerId) : null,
    getTranslations({ locale, namespace: "Crm" }),
    getTranslations({ locale, namespace: "Marketing" }),
  ]);
  // After the dynamic reads above, so every render (and every return after a success) is a new request key.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      <PageTitle title={call ? m("logCall") : t("write.newLead")}>
        <Link href="/app/leads" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t("leads")}
        </Link>
      </PageTitle>
      {options.places.length === 0 ? (
        <Empty>{t("write.error.denied")}</Empty>
      ) : (
        <LeadForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} customer={customer} call={call} />
      )}
    </>
  );
}
