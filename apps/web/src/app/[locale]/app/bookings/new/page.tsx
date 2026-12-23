import { Building2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { Empty } from "@/components/crm/display";
import { BookingForm } from "@/components/crm/write-forms";
import { getLabels } from "@/lib/company-names";
import { getBookingOptions, getBookingParties } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new draft booking. From a customer, lead or accepted quotation the parties come in the address and are checked
 * against what the caller may see; from the menu the caller first searches for the customer to book for.
 */
export default function NewBookingPage({ params, searchParams }: PageProps<"/[locale]/app/bookings/new">) {
  return (
    <Page accent="bookings" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewBooking params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewBooking({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, b, crm] = await Promise.all([getBookingOptions(locale), getTranslations({ locale, namespace: "Bookings" }), getLabels(locale)]);
  const header = (
    <PageHeader title={b("new")}>
      <BackLink href="/app/bookings">{b("title")}</BackLink>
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
    const parties = await getBookingParties(customerId, one(query.quotation) || null, one(query.lead) || null);
    // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
    const since = new Date().toISOString();
    return (
      <>
        {header}
        {parties ? (
          <BookingForm
            key={since}
            since={since}
            customer={parties.customer}
            quotation={parties.quotation}
            lead={parties.lead}
            options={{ places: options.places, defaultPlace: options.defaultPlace, countries: options.countries }}
          />
        ) : (
          <Empty icon={Building2}>{b("unbookable")}</Empty>
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname="/app/bookings/new" term={searchTerm(query.q)} label={b("pick")} empty={b("noCustomers")} testid="book-customer" />
    </>
  );
}
