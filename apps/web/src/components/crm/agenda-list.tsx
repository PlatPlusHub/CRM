import {
  BedDouble,
  Bus,
  CakeSlice,
  CalendarClock,
  FileClock,
  FileText,
  Hourglass,
  ListTodo,
  type LucideIcon,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  ReceiptText,
  Stamp,
  Ticket,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { codeLabel, Empty, type Formatter, Ltr, money } from "@/components/crm/display";
import { WhatsApp } from "@/components/crm/whatsapp";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { type getAgenda, getPassengerCustomers } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { customerPhones } from "@/lib/whatsapp";

type Entry = Awaited<ReturnType<typeof getAgenda>>[number];
type AgendaLabels = Awaited<ReturnType<typeof getTranslations<"Agenda">>>;

/** The customer behind each entry that is about a traveller. */
const travellersOf = (entries: Entry[]) => getPassengerCustomers(entries.flatMap((e) => (e.entity_type === "passenger" ? [e.entity_id] : [])));

const ICON: Record<string, LucideIcon> = {
  task_due: ListTodo,
  booking_start: PlaneTakeoff,
  booking_end: PlaneLanding,
  flight_departure: Plane,
  flight_return: Plane,
  hotel_check_in: BedDouble,
  hotel_check_out: BedDouble,
  transfer: Bus,
  ticketing_deadline: Ticket,
  hotel_option_deadline: BedDouble,
  hotel_cancellation_deadline: BedDouble,
  passport_expiry: Hourglass,
  visa_expiry: Stamp,
  document_expiry: FileClock,
  payment_due: ReceiptText,
  quotation_expiry: FileText,
  birthday: CakeSlice,
};

/** Dated work grouped by day, each day under its own heading. */
export async function AgendaDays({ locale, format, entries }: { locale: string; format: Formatter; entries: Entry[] }) {
  const [t, customers] = await Promise.all([
    getTranslations({ locale, namespace: "Agenda" }),
    travellersOf(entries),
  ]);
  if (entries.length === 0) return <Empty icon={CalendarClock}>{t("empty")}</Empty>;
  const today = zonedDay(new Date().toISOString());
  const days = new Map<string, Entry[]>();
  for (const e of entries) days.set(e.agenda_on, [...(days.get(e.agenda_on) ?? []), e]);
  return (
    <div className="flex flex-col gap-5">
      {[...days].map(([date, list]) => (
        <section key={date} aria-labelledby={`day-${date}`} data-testid="agenda-day" className="flex flex-col gap-2">
          <h2 id={`day-${date}`} className="flex flex-wrap items-center gap-2 text-base font-semibold">
            {format.dateTime(new Date(`${date}T00:00:00Z`), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
            {date === today ? <Badge>{t("today")}</Badge> : null}
            <span className="text-sm font-normal text-muted-foreground">{t("count", { count: list.length })}</span>
          </h2>
          <AgendaRows t={t} locale={locale} format={format} entries={list} customers={customers} />
        </section>
      ))}
    </div>
  );
}

/** The first entries of one day, for the workspace. */
export async function AgendaBrief({ locale, format, entries }: { locale: string; format: Formatter; entries: Entry[] }) {
  const [t, customers] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), travellersOf(entries)]);
  return <AgendaRows t={t} locale={locale} format={format} entries={entries} customers={customers} />;
}

function AgendaRows({
  t,
  locale,
  format,
  entries,
  customers,
}: {
  t: AgendaLabels;
  locale: string;
  format: Formatter;
  entries: Entry[];
  customers: Awaited<ReturnType<typeof getPassengerCustomers>>;
}) {
  return (
    <ul className="flex flex-col surface">
      {entries.map((e, i) => (
        <Row key={`${e.kind}-${e.entity_id}-${i}`} t={t} locale={locale} format={format} entry={e} customer={customers.get(e.entity_id)} />
      ))}
    </ul>
  );
}

function target(e: Entry, customerId: string | undefined) {
  if (e.entity_type === "task") return "/app/tasks";
  if (e.entity_type === "booking") return `/app/bookings/${e.entity_id}`;
  if (e.entity_type === "document") return `/app/documents/${e.entity_id}`;
  if (e.entity_type === "invoice") return `/app/invoices/${e.entity_id}`;
  if (e.entity_type === "quotation") return `/app/quotations/${e.entity_id}`;
  return customerId ? `/app/customers/${customerId}` : null;
}

function Row({
  t,
  locale,
  format,
  entry: e,
  customer,
}: {
  t: AgendaLabels;
  locale: string;
  format: Formatter;
  entry: Entry;
  customer: ({ id: string; full_name: string } & Parameters<typeof customerPhones>[0]) | undefined;
}) {
  const Icon = ICON[e.kind] ?? CalendarClock;
  const href = target(e, customer?.id);
  const title = e.title || e.reference || t("untitled");
  const checks = Number(e.open_checks ?? 0);
  return (
    <li data-testid="agenda-row" data-kind={e.kind} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 text-sm last:border-b-0">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-mod/10 text-mod">
        <Icon aria-hidden className="size-4.5" />
      </span>
      <div className="flex min-w-40 flex-1 flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">
          {codeLabel(t, "kind", e.kind)}
          {e.starts_at ? <> · {format.dateTime(new Date(e.starts_at), { timeStyle: "short" })}</> : null}
        </span>
        {href ? (
          <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
            <bdi>{title}</bdi>
          </Link>
        ) : (
          <bdi className="font-medium">{title}</bdi>
        )}
        {e.reference && e.reference !== title ? (
          <span className="text-xs text-muted-foreground">
            <Ltr>{e.reference}</Ltr>
          </span>
        ) : null}
        {customer && customer.full_name !== title ? <span className="text-xs text-muted-foreground">{t("customer", { name: customer.full_name })}</span> : null}
      </div>
      {e.amount != null && e.currency_code ? <span className="font-medium tabular-nums">{money(format, Number(e.amount), e.currency_code)}</span> : null}
      {checks > 0 ? (
        <Link href={`/app/bookings/${e.entity_id}#checklist`} data-testid="open-checks">
          <Badge variant="outline" className="border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300">
            {t("openChecks", { count: checks })}
          </Badge>
        </Link>
      ) : null}
      {e.kind === "birthday" && customer ? <WhatsApp locale={locale} phone={customerPhones(customer).chat} messages={[["birthday", { name: e.title }]]} /> : null}
    </li>
  );
}
