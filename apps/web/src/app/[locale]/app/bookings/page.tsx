import { MoonStar, Plane, Plus, SquareKanban } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { BookingList } from "@/components/crm/booking-list";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { getBookingsReadiness, listBookings } from "@/lib/crm";
import { BOOKING_STATUSES, bookingStatus, pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every booking the caller may see, newest first, filtered by status. */
export default function BookingsPage({ params, searchParams }: PageProps<"/[locale]/app/bookings">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Bookings");
  return (
    <Page accent="bookings">
      <PageHeader
        icon={Plane}
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/app/bookings/board">
                <SquareKanban aria-hidden />
                {t("board")}
              </Link>
            </Button>
            <Allowed needs="CREATE_QUOTATION">
              <Button asChild variant="outline">
                <Link href="/app/bookings/seasons">
                  <MoonStar aria-hidden />
                  {t("seasons")}
                </Link>
              </Button>
            </Allowed>
            <Allowed needs="CREATE_BOOKING">
              <Button asChild>
                <Link href="/app/bookings/new">
                  <Plus aria-hidden />
                  {t("new")}
                </Link>
              </Button>
            </Allowed>
          </>
        }
      />
      <Suspense fallback={<Busy />}>
        <Bookings locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Bookings({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = bookingStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("bookings", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, b, crm, format] = await Promise.all([
    listBookings({ status, page, q: term, sort, branch }),
    getTranslations({ locale, namespace: "Bookings" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const lights = await getBookingsReadiness(rows.map((row) => row.id));
  const pathname = "/app/bookings";
  // Search and order ride along with the status filter, and the filter with them.
  const rest = { q: term || undefined, sort: sortQuery("bookings", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.bookings")}
        placeholder={crm("searchHint.bookings")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
        exportLabel={crm("exportCsv")}
      />
      <FilterLinks
        look="chips"
        label={b("statusFilter")}
        pathname={pathname}
        options={[undefined, ...BOOKING_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "bookingStatus", s) ?? s) : b("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="bookings" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={Plane}>{term ? crm("noMatch", { q: term }) : status ? b("emptyStatus") : b("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {b("count", { count: total })}
          </p>
          <BookingList b={b} crm={crm} format={format} lights={lights} locale={locale} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
