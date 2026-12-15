import { Building2, CalendarRange, MapPin, Plane, Plus, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { type BookingRow, getBookingOptions, listBookings } from "@/lib/crm";
import { BookingStatusBadge, Detail, Empty, type Formatter, type Labels, Section } from "./display";

/** A trip's days as one range ("10 Jan – 17 Jan 2027"), one day, or the fallback when none is set yet. */
export function tripDays(format: Formatter, start: string | null, end: string | null, fallback: string) {
  const day = (value: string) => new Date(`${value}T00:00:00Z`);
  const options = { dateStyle: "medium", timeZone: "UTC" } as const;
  if (start && end && end !== start) return format.dateTimeRange(day(start), day(end), options);
  if (start ?? end) return format.dateTime(day((start ?? end) as string), options);
  return fallback;
}

/** A destination as "City, Country" in the reader's language, or whichever part is known. */
export function destination(locale: string, city: string | null, country: string | null) {
  const name = country ? (new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country) : null;
  return [city, name].filter(Boolean).join(locale === "ar" ? "، " : ", ") || null;
}

/**
 * Bookings as an inbox, like the quotations: the reference opens the booking (stretched over the row, one tab stop per
 * booking), and the customer, owner, trip days and destination wrap under it on a phone instead of hiding in columns.
 */
export function BookingList({ b, crm, format, locale, rows, showCustomer }: { b: Labels; crm: Labels; format: Formatter; locale: string; rows: BookingRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => {
          const place = destination(locale, row.destination_city, row.destination_country_code);
          return (
            <li
              key={row.id}
              data-testid="booking-row"
              className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  <Link href={`/app/bookings/${row.id}`} className="font-medium tabular-nums outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                    <bdi dir="ltr">{row.booking_reference}</bdi>
                  </Link>
                  <span className="min-w-0 truncate text-sm text-muted-foreground">{row.title}</span>
                </p>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {showCustomer && row.customer ? (
                    <Detail icon={Building2} label={b("customer")}>
                      {row.customer.full_name}
                    </Detail>
                  ) : null}
                  {row.owner ? (
                    <Detail icon={UserRound} label={b("owner")}>
                      {row.owner.full_name}
                    </Detail>
                  ) : null}
                  <Detail icon={CalendarRange} label={b("trip")}>
                    {tripDays(format, row.travel_start_date, row.travel_end_date, b("noDates"))}
                  </Detail>
                  {place ? (
                    <Detail icon={MapPin} label={b("destination")}>
                      {place}
                    </Detail>
                  ) : null}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <BookingStatusBadge t={crm} code={row.booking_status_code} />
              </div>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}

/**
 * A customer's, lead's or quotation's bookings on its page, newest first (the first page; the full list filters by
 * status), with a link to book when the caller holds CREATE_BOOKING and the page says the record can be booked.
 */
export async function RecordBookings({
  locale,
  format,
  type,
  id,
  newQuery,
}: {
  locale: string;
  format: Formatter;
  type: "customer" | "lead" | "quotation";
  id: string;
  newQuery: Record<string, string> | null;
}) {
  const filter = type === "lead" ? { leadId: id } : type === "quotation" ? { quotationId: id } : { customerId: id };
  const [{ rows, total }, options, b, crm] = await Promise.all([
    listBookings({ status: null, page: 1, ...filter }),
    getBookingOptions(),
    getTranslations({ locale, namespace: "Bookings" }),
    getTranslations({ locale, namespace: "Crm" }),
  ]);
  const book =
    options.mayCreate && newQuery ? (
      <Button asChild variant="outline" size="sm">
        <Link href={`/app/bookings/new?${new URLSearchParams(newQuery)}`}>
          <Plus aria-hidden />
          {b("new")}
        </Link>
      </Button>
    ) : null;
  return (
    <Section id="bookings" title={b("title")}>
      {rows.length ? (
        <>
          <BookingList b={b} crm={crm} format={format} locale={locale} rows={rows} showCustomer={false} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{b("count", { count: total })}</p>
            {book}
          </div>
        </>
      ) : (
        <Empty icon={Plane} action={book}>
          {b("noneHere")}
        </Empty>
      )}
    </Section>
  );
}
