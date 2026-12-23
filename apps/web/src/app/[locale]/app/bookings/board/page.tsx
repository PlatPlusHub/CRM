import { Building2, CalendarRange, List, Plane, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Board, type BoardCard, type BoardColumn } from "@/components/crm/board";
import { tripDays } from "@/components/crm/booking-list";
import { Busy } from "@/components/crm/busy";
import { BookingStatusBadge, codeLabel, Detail } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { bookingMoves, listBookings } from "@/lib/crm";
import { BOOKING_MOVES, BOOKING_STATUSES } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** A cancel needs its reason and ends the booking, so it stays a form on the record, never a drop on the board. */
const NOT_FROM_BOARD = new Set(["cancelled"]);

/** The booking pipeline: one column per status, the newest of each first, moved by drag through advance_booking. */
export default function BookingBoardPage({ params }: PageProps<"/[locale]/app/bookings/board">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Bookings");
  const board = useTranslations("Board");
  return (
    <Page accent="bookings">
      <PageHeader
        icon={Plane}
        title={t("boardTitle")}
        description={board("hint")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/app/bookings">
                <List aria-hidden />
                {board("list")}
              </Link>
            </Button>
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
        <BookingBoard locale={locale} />
      </Suspense>
    </Page>
  );
}

async function BookingBoard({ locale }: { locale: string }) {
  await requireStaff(locale);
  const branch = (await getBranchView())?.id;
  const [lists, keys, b, crm, format] = await Promise.all([
    Promise.all(BOOKING_STATUSES.map((status) => listBookings({ status, page: 1, branch }))),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Bookings" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const columns: BoardColumn[] = BOOKING_STATUSES.map((status, i) => ({
    status,
    name: codeLabel(crm, "bookingStatus", status) ?? status,
    badge: <BookingStatusBadge t={crm} code={status} />,
    total: lists[i].total,
    more: lists[i].total > lists[i].rows.length ? `/app/bookings?status=${status}` : null,
  }));
  const cards: BoardCard[] = lists.flatMap(({ rows }) =>
    rows.map((row) => ({
      id: row.id,
      status: row.booking_status_code,
      label: row.booking_reference,
      href: `/app/bookings/${row.id}`,
      targets: bookingMoves(keys, row.booking_status_code, BOOKING_MOVES).filter((to) => !NOT_FROM_BOARD.has(to)),
      title: <bdi dir="ltr">{row.booking_reference}</bdi>,
      body: (
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span className="line-clamp-2 text-sm text-foreground">{row.title}</span>
          {row.customer ? (
            <Detail icon={Building2} label={b("customer")}>
              {row.customer.full_name}
            </Detail>
          ) : null}
          <Detail icon={CalendarRange} label={b("trip")}>
            {tripDays(format, row.travel_start_date, row.travel_end_date, b("noDates"))}
          </Detail>
        </div>
      ),
    })),
  );
  return <Board kind="booking" columns={columns} cards={cards} />;
}
