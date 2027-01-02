import { BedDouble, Mail, Phone, Plane } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { Backdrop } from "@/components/app/brand";
import { LocaleSwitch } from "@/components/app/locale-switch";
import { destination, tripDays } from "@/components/crm/booking-list";
import { codeLabel } from "@/components/crm/display";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getTripByCode, type Trip } from "@/lib/trip";
import { whatsappNumber } from "@/lib/whatsapp";

/** The address is the secret: no search engine may list it, and no page opened from here may learn it. */
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer" };

/** Sent whole, never streamed: a customer opens it from a chat once, and it reads without a script. */
export const instant = false;

/** The customer's own page: what is booked, when, and how to reach the agency. Read only, and no sign-in. */
export default function TripPage({ params }: PageProps<"/[locale]/trip/[code]">) {
  return (
    <main className="relative min-h-dvh bg-muted/40">
      <Backdrop />
      <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-3 pb-16 sm:px-6">
        <div className="flex justify-end" data-print="hide">
          <LocaleSwitch />
        </div>
        <TripBody params={params} />
      </div>
    </main>
  );
}

async function TripBody({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const [trip, t] = await Promise.all([getTripByCode(code), getTranslations({ locale, namespace: "Trip" })]);
  if (!trip) {
    return (
      <div className="flex flex-col gap-2 surface p-6" data-testid="trip-closed">
        <h1 className="text-xl font-semibold tracking-tight">{t("closed")}</h1>
        <p className="text-muted-foreground">{t("closedHint")}</p>
      </div>
    );
  }
  return <OpenTrip locale={locale} trip={trip} />;
}

async function OpenTrip({ locale, trip }: { locale: string; trip: Trip }) {
  const [t, crm, format] = await Promise.all([
    getTranslations({ locale, namespace: "Trip" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  const place = destination(locale, trip.city, trip.country_code);
  const at = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" });
  const number = whatsappNumber(trip.agency.phone);
  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">{trip.agency.name}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{place ? t("to", { place }) : t("title")}</h1>
        <p>{tripDays(format, trip.starts_on, trip.ends_on, t("noDates"))}</p>
      </header>

      {trip.passports_missing > 0 ? (
        <Alert role="note" data-testid="trip-passports">
          <AlertDescription>{t("passports", { count: trip.passports_missing })}</AlertDescription>
        </Alert>
      ) : null}

      <section aria-labelledby="services" className="flex flex-col gap-3">
        <h2 id="services" className="text-base font-semibold">{t("services")}</h2>
        {trip.services.length === 0 ? <p className="surface p-4 text-muted-foreground">{t("noServices")}</p> : null}
        <ul className="flex flex-col gap-3">
          {trip.services.map((service, i) => (
            <li key={i} className="flex flex-col gap-3 surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">{service.name ?? codeLabel(crm, "serviceType", service.service)}</h3>
                <Badge variant="outline" data-confirmed={service.confirmed}>{service.confirmed ? t("confirmed") : t("arranging")}</Badge>
              </div>
              {service.flights.map((flight) => (
                <Detail key={`${flight.flight}${flight.departs_at}`} icon={<Plane aria-hidden className="size-4 rtl:-scale-x-100" />}>
                  <p className="font-medium"><bdi dir="ltr">{flight.flight}</bdi> · {t("route", { from: flight.origin, to: flight.destination })}</p>
                  <p>{t("departs", { at: at(flight.departs_at) })}</p>
                  {flight.arrives_at ? <p>{t("arrives", { at: at(flight.arrives_at) })}</p> : null}
                </Detail>
              ))}
              {service.stays.map((stay) => (
                <Detail key={`${stay.hotel}${stay.check_in_on}`} icon={<BedDouble aria-hidden className="size-4" />}>
                  <p className="font-medium"><bdi>{stay.hotel}</bdi></p>
                  <p>{destination(locale, stay.city, stay.country_code)}</p>
                  <p>{tripDays(format, stay.check_in_on, stay.check_out_on, t("noDates"))}</p>
                </Detail>
              ))}
            </li>
          ))}
        </ul>
        {trip.services.some((s) => s.flights.length > 0) ? <p className="text-sm text-muted-foreground">{t("cairoTime")}</p> : null}
      </section>

      <section aria-labelledby="contact" className="flex flex-col gap-3">
        <h2 id="contact" className="text-base font-semibold">{t("contact", { agency: trip.agency.name })}</h2>
        <div className="flex flex-wrap gap-2">
          {number ? <a className={buttonVariants()} href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">{t("whatsapp")}</a> : null}
          {trip.agency.phone ? (
            <a className={buttonVariants({ variant: "outline" })} href={`tel:${trip.agency.phone.replace(/[^\d+]/g, "")}`}>
              <Phone aria-hidden />
              <bdi dir="ltr">{trip.agency.phone}</bdi>
            </a>
          ) : null}
          {trip.agency.email ? (
            <a className={buttonVariants({ variant: "outline" })} href={`mailto:${trip.agency.email}`}>
              <Mail aria-hidden />
              <bdi dir="ltr">{trip.agency.email}</bdi>
            </a>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">{t("changes")}</p>
      </section>
    </>
  );
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t pt-3 text-sm">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="flex min-w-0 flex-col gap-0.5 break-words">{children}</div>
    </div>
  );
}
