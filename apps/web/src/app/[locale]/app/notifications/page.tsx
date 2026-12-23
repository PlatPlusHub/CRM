import { Bell } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, When } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { NotificationRead } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { countMyUnreadNotifications, listMyNotifications } from "@/lib/crm";
import { notificationView, pageNumber } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Where a notification's subject opens, for the records the app has a page for. */
const RECORD: Record<string, string> = {
  lead: "/app/leads",
  customer: "/app/customers",
  quotation: "/app/quotations",
  booking: "/app/bookings",
  supplier: "/app/suppliers",
  document: "/app/documents",
};

/**
 * The caller's notifications (RLS: their own, in their company), newest first, all or unread only. Staff mark their own
 * read, one or all, through the UPDATE grant on is_read and read_at (202607056100); the database writes the rest.
 */
export default function NotificationsPage({ params, searchParams }: PageProps<"/[locale]/app/notifications">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="workspace">
      <Suspense fallback={<Busy />}>
        <Inbox locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Inbox({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const unread = notificationView(query.view) === "unread";
  const page = pageNumber(query.page);
  const [{ rows, total }, unreadTotal, n, crm, format] = await Promise.all([
    listMyNotifications({ page, unread }),
    countMyUnreadNotifications(),
    getTranslations({ locale, namespace: "Notifications" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/notifications";
  const view = unread ? "unread" : undefined;
  return (
    <>
      <PageHeader
        icon={Bell}
        title={n("title")}
        description={n("intro")}
        actions={(unreadTotal ?? 0) > 0 ? <NotificationRead view={unread ? "unread" : "all"} /> : undefined}
      />
      <FilterLinks
        look="segmented"
        label={n("filter")}
        pathname={pathname}
        options={[
          { key: "all", label: n("all"), query: {}, current: !unread },
          { key: "unread", label: n("unread"), query: { view: "unread" }, current: unread },
        ]}
      />
      {rows.length === 0 ? (
        <Empty icon={Bell}>{unread ? n("emptyUnread") : n("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {n("count", { count: total })}
          </p>
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((row) => {
                const base = row.related_entity_type ? RECORD[row.related_entity_type] : undefined;
                return (
                  <li key={row.id} data-testid="notification-row" data-read={row.is_read} className="flex gap-3 px-4 py-3">
                    <span aria-hidden className={row.is_read ? "mt-1.5 size-2 shrink-0" : "mt-1.5 size-2 shrink-0 rounded-full bg-mod"} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          <bdi>{row.title}</bdi>
                        </span>
                        <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "notificationType", row.notification_type_code)}</span>
                        {row.is_read ? null : <span className="sr-only">{n("unreadMark")}</span>}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        <bdi>{row.body}</bdi>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <When value={row.created_at} format={format} />
                        {base && row.related_entity_id ? (
                          <Link href={`${base}/${row.related_entity_id}`} className="font-medium text-foreground underline-offset-4 hover:text-mod hover:underline">
                            {n("open")}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                    {row.is_read ? null : <NotificationRead id={row.id} view={unread ? "unread" : "all"} about={row.title} />}
                  </li>
                );
              })}
            </ul>
          </Surface>
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ view }} page={page} total={total} />
    </>
  );
}
