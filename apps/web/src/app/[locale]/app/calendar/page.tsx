import { CalendarDays, ChevronLeft, ChevronRight, FileClock, ListTodo, PlaneLanding, PlaneTakeoff, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { listCalendar } from "@/lib/crm";
import { calendarMonth, zonedDay } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { cn } from "cn";

type Kind = "task" | "departure" | "return" | "expiry";
type Entry = { key: string; kind: Kind; href: string; title: string; at?: string };

const ICON: Record<Kind, LucideIcon> = { task: ListTodo, departure: PlaneTakeoff, return: PlaneLanding, expiry: FileClock };
/** Where a task's entry leads: the record it is about, else the task list (tasks have no page of their own). */
const TASK_TARGET: Record<string, string> = { lead: "/app/leads", customer: "/app/customers" };
/** 2000-01-01 was a Saturday, the first day of the week in Egypt: the seven days from it name the columns. */
const WEEK = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2000, 0, 1 + i)));
const UTC = { timeZone: "UTC" } as const;

export default function CalendarPage({ params, searchParams }: PageProps<"/[locale]/app/calendar">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Calendar");
  return (
    <Page accent="calendar">
      <PageHeader icon={CalendarDays} title={t("title")} description={t("intro")} />
      <Suspense fallback={<Busy />}>
        <Month locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/**
 * One Cairo month of dated work: open tasks at their due time, bookings on their departure and return days, documents
 * on their expiry day. A grid of weeks from Saturday on wider screens; on a phone a list of the days that have entries.
 */
async function Month({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const month = calendarMonth((await searchParams).month);
  const [data, t, format] = await Promise.all([listCalendar(month), getTranslations({ locale, namespace: "Calendar" }), getFormatter({ locale })]);

  const byDay = new Map<string, Entry[]>();
  const add = (day: string | null, entry: Entry) => {
    if (!day?.startsWith(`${month.key}-`)) return;
    const list = byDay.get(day);
    if (list) list.push(entry);
    else byDay.set(day, [entry]);
  };
  for (const b of data.bookings) {
    const title = `${b.booking_reference} · ${b.title}`;
    add(b.travel_start_date, { key: `d-${b.id}`, kind: "departure", href: `/app/bookings/${b.id}`, title });
    if (b.travel_end_date !== b.travel_start_date) add(b.travel_end_date, { key: `r-${b.id}`, kind: "return", href: `/app/bookings/${b.id}`, title });
  }
  for (const d of data.documents) {
    if (d.expires_at) add(zonedDay(d.expires_at, "UTC"), { key: `e-${d.id}`, kind: "expiry", href: `/app/documents/${d.id}`, title: d.title });
  }
  for (const task of data.tasks) {
    if (!task.due_at) continue;
    const base = task.related_entity_type ? TASK_TARGET[task.related_entity_type] : undefined;
    const href = base && task.related_entity_id ? `${base}/${task.related_entity_id}` : "/app/tasks";
    add(zonedDay(task.due_at), { key: `t-${task.id}`, kind: "task", href, title: task.title, at: task.due_at });
  }
  const total = [...byDay.values()].reduce((n, list) => n + list.length, 0);
  const today = zonedDay(new Date().toISOString());
  const [year, monthNumber] = month.key.split("-").map(Number);
  const days = Array.from({ length: month.days }, (_, i) => `${month.key}-${String(i + 1).padStart(2, "0")}`);
  const nav = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));

  return (
    <>
      <nav aria-label={t("label")} className="flex flex-wrap items-center gap-2">
        {month.prev ? (
          <Link href={`/app/calendar?month=${month.prev}`} aria-label={t("prev")} className={nav}>
            <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        {month.next ? (
          <Link href={`/app/calendar?month=${month.next}`} aria-label={t("next")} className={nav}>
            <ChevronRight aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        <h2 className="px-2 text-lg font-semibold">{format.dateTime(new Date(Date.UTC(year, monthNumber - 1, 1)), { month: "long", year: "numeric", ...UTC })}</h2>
        <Link href="/app/calendar" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "ms-auto")}>
          {t("today")}
        </Link>
      </nav>
      {total ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("count", { count: total })}
        </p>
      ) : (
        <Empty icon={CalendarDays}>{t("empty")}</Empty>
      )}
      {data.full ? <p className="text-sm text-muted-foreground">{t("full")}</p> : null}
      <div className="flex flex-col gap-2">
        <div aria-hidden className="hidden grid-cols-7 gap-2 text-center text-xs font-medium text-muted-foreground md:grid">
          {WEEK.map((d) => (
            <span key={d.toISOString()}>{format.dateTime(d, { weekday: "short", ...UTC })}</span>
          ))}
        </div>
        <ol className="flex flex-col gap-2 md:grid md:grid-cols-7">
          {Array.from({ length: month.lead }, (_, i) => (
            <li key={`lead-${i}`} aria-hidden className="hidden md:block" />
          ))}
          {days.map((day) => {
            const entries = byDay.get(day) ?? [];
            const date = new Date(`${day}T00:00:00Z`);
            const isToday = day === today;
            return (
              <li
                key={day}
                data-testid="calendar-day"
                data-date={day}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "flex min-w-0 flex-col gap-1 surface p-2 md:min-h-28",
                  isToday && "border-primary ring-1 ring-primary",
                  !entries.length && "max-md:hidden",
                )}
              >
                <time dateTime={day} className="flex items-center gap-2 text-sm">
                  <span aria-hidden className={cn("flex size-7 items-center justify-center rounded-full tabular-nums", isToday ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground")}>
                    {format.dateTime(date, { day: "numeric", ...UTC })}
                  </span>
                  <span aria-hidden className="text-muted-foreground md:hidden">
                    {format.dateTime(date, { weekday: "long", month: "long", ...UTC })}
                  </span>
                  <span className="sr-only">{format.dateTime(date, { dateStyle: "full", ...UTC })}</span>
                </time>
                {entries.length ? (
                  <ul className="flex min-w-0 flex-col gap-1">
                    {entries.map((e) => {
                      const Icon = ICON[e.kind];
                      return (
                        <li key={e.key} className="min-w-0">
                          <Link
                            href={e.href}
                            data-testid="calendar-entry"
                            data-kind={e.kind}
                            className="flex min-h-8 min-w-0 items-center gap-1.5 rounded-md px-1.5 text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <Icon aria-hidden className="size-3.5 shrink-0 text-mod" />
                            <span className="sr-only">{t(e.kind)}: </span>
                            <span dir="auto" className="min-w-0 flex-1 truncate text-align-parent">{e.title}</span>
                            {e.at ? (
                              <time dateTime={e.at} className="shrink-0 text-muted-foreground tabular-nums">
                                {format.dateTime(new Date(e.at), { timeStyle: "short" })}
                              </time>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
