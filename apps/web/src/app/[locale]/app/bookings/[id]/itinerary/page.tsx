import { Map as MapIcon, Package, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { destination, tripDays } from "@/components/crm/booking-list";
import { byService, CLOSED_ITEM, SERVICE_ICON } from "@/components/crm/booking-services";
import { Busy } from "@/components/crm/busy";
import { BookingItemStatusBadge, codeLabel, Facts, Section } from "@/components/crm/display";
import { Letterhead } from "@/components/crm/letterhead";
import { ServiceDetails } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getBooking, getBookingOptions, getServiceDetails } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";
import { detailKindsFor } from "@/lib/service-details";

/** The states in which the customer may rely on a service; before them the paper says it is not confirmed. */
const AGREED = new Set(["confirmed", "in_progress", "completed"]);

/**
 * The customer's itinerary and service voucher: the booking's live services with their travellers and recorded details,
 * on the company's paper. It carries no price, cost, supplier, owner or approval, because the paper leaves the company.
 * With `?service=` it is the voucher of that one service, for the hotel or driver: only a confirmed service has one.
 */
export default function ItineraryPage({ params, searchParams }: PageProps<"/[locale]/app/bookings/[id]/itinerary">) {
  return (
    <Page accent="bookings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Itinerary params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Itinerary({ params, searchParams }: Pick<PageProps<"/[locale]/app/bookings/[id]/itinerary">, "params" | "searchParams">) {
  const [{ locale, id }, { service: only }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, b, crm, format] = await Promise.all([
    getBooking(id),
    getBookingOptions(locale),
    getTranslations({ locale, namespace: "Bookings" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { booking } = data;
  const live = (booking.booking_status_code === "cancelled" ? [] : data.items).filter(
    (i) => !CLOSED_ITEM.has(i.base_status_code) && (only === undefined || (i.id === only && AGREED.has(i.base_status_code))),
  );
  const details = await getServiceDetails(live.map((i) => i.id));
  // The customer's paper leaves out what is not known yet, instead of printing an empty line for it.
  const facts: [string, React.ReactNode][] = [[b("customer"), booking.customer?.full_name ?? "—"]];
  // A voucher is read by one supplier: the rest of the customer's trip is not theirs to know.
  if (only === undefined && (booking.travel_start_date ?? booking.travel_end_date)) facts.push([b("trip"), tripDays(format, booking.travel_start_date, booking.travel_end_date, "")]);
  const place = destination(locale, booking.destination_city, booking.destination_country_code);
  if (only === undefined && place) facts.push([b("destination"), place]);
  return (
    <>
      {live.length ? <Letterhead kind="itinerary" branchId={booking.branch?.id} /> : null}
      <PageHeader
        icon={MapIcon}
        title={booking.booking_reference}
        description={only === undefined ? (booking.title ?? b("itinerary.title")) : b("itinerary.voucher")}
        actions={live.length ? <PrintButton label={b("print")} /> : null}
      >
        {only === undefined ? (
          <BackLink href={`/app/bookings/${booking.id}`}>{booking.booking_reference}</BackLink>
        ) : (
          <BackLink href={`/app/bookings/${booking.id}/itinerary`}>{b("itinerary.title")}</BackLink>
        )}
      </PageHeader>
      <Section id="details" title={b("details")}>
        <Facts items={facts} />
      </Section>
      <Section id="services" title={b("items")}>
        {live.length ? (
          byService(live).flatMap(([service, group]) => {
            const Icon = SERVICE_ICON[service] ?? Package;
            return group.map((item) => {
              const travellers = item.travellers.flatMap((t) => (t.passenger ? [t.passenger] : []));
              const recorded = details.get(item.id) ?? [];
              return (
                <Surface key={item.id} data-testid="itinerary-service" className="flex break-inside-avoid flex-col gap-4 p-4 md:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon aria-hidden className="size-4 text-mod" />
                    <h3 className="font-semibold">{codeLabel(crm, "serviceType", service)}</h3>
                    {AGREED.has(item.base_status_code) ? (
                      <BookingItemStatusBadge t={crm} code={item.base_status_code} />
                    ) : (
                      <strong className="text-sm" data-testid="not-confirmed">
                        {b("itinerary.notConfirmed")}
                      </strong>
                    )}
                    {only === undefined && AGREED.has(item.base_status_code) ? (
                      <Button asChild variant="outline" size="sm" data-print="hide" className="ms-auto">
                        <Link href={`/app/bookings/${booking.id}/itinerary?service=${item.id}`}>{b("itinerary.voucher")}</Link>
                      </Button>
                    ) : null}
                  </div>
                  {travellers.length ? (
                    <ul className="flex flex-wrap gap-2" aria-label={b("travellers")}>
                      {travellers.map((p) => (
                        <li key={p.id} className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-sm">
                          <UserRound aria-hidden className="size-3.5 text-muted-foreground" />
                          {p.full_name}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p data-print="hide" className="text-sm text-muted-foreground">
                      {b("noTravellers")}
                    </p>
                  )}
                  {recorded.length ? (
                    <ServiceDetails
                      bookingId={booking.id}
                      itemId={item.id}
                      serviceType={service}
                      since=""
                      details={recorded}
                      options={{ countries: options.countries, catalogs: options.detailCatalogs, travellers }}
                      mayEdit={false}
                    />
                  ) : detailKindsFor(service).length ? (
                    <p data-print="hide" className="text-sm text-muted-foreground">
                      {b("serviceDetails.none")}
                    </p>
                  ) : null}
                </Surface>
              );
            });
          })
        ) : (
          <Surface className="p-5 text-sm text-muted-foreground">{b(only === undefined ? "itinerary.nothing" : "itinerary.noVoucher")}</Surface>
        )}
      </Section>
    </>
  );
}
