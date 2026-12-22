import { CalendarClock } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { AgendaDays } from "@/components/crm/agenda-list";
import { Busy } from "@/components/crm/busy";
import { FilterLinks } from "@/components/crm/filter-links";
import { StepNav } from "@/components/crm/step-nav";
import { VisaBoard } from "@/components/crm/visa-board";
import { getBranchView } from "@/lib/branch-view";
import { getAgenda, getVisaBoard } from "@/lib/crm";
import { AGENDA_SPANS, AGENDA_VIEWS, agendaPeriod, agendaView, compactQuery, inAgendaView, zonedDay } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

const PATH = "/app/agenda";

type Query = Record<string, string | string[] | undefined>;

export default function AgendaPage({ params, searchParams }: PageProps<"/[locale]/app/agenda">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="calendar">
      <Suspense fallback={<Busy />}>
        <Agenda locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Agenda({ locale, searchParams }: { locale: string; searchParams: Promise<Query> }) {
  await requireStaff(locale);
  const [t, format, query, branch] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getFormatter({ locale }), searchParams, getBranchView()]);
  const period = agendaPeriod(query);
  const view = agendaView(query.view);
  const keep = compactQuery({ days: period.days === AGENDA_SPANS[0] ? undefined : String(period.days), view: view === "all" ? undefined : view });
  const day = period.day === zonedDay(new Date().toISOString()) ? undefined : period.day;
  const step = (date: string, label: string) => ({ href: { pathname: PATH, query: { ...keep, day: date } }, label });
  const board = view === "visa";
  return (
    <>
      <PageHeader icon={CalendarClock} title={t("title")} description={t("intro")} />
      <FilterLinks
        look="segmented"
        label={t("views")}
        pathname={PATH}
        options={AGENDA_VIEWS.map((v) => ({ key: v, label: t(`view.${v}`), query: { ...keep, day, view: v === "all" ? undefined : v }, current: v === view }))}
      />
      {board ? (
        <VisaBoard locale={locale} rows={await getVisaBoard(branch?.id)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StepNav
              label={t("period")}
              prev={period.prev ? step(period.prev, t("prev")) : null}
              next={period.next ? step(period.next, t("next")) : null}
              home={{ href: { pathname: PATH, query: keep }, label: t("today") }}
              print={t("print")}
            />
            <FilterLinks
              look="chips"
              label={t("length")}
              pathname={PATH}
              options={AGENDA_SPANS.map((n) => ({
                key: String(n),
                label: t("days", { count: n }),
                query: { ...keep, day, days: n === AGENDA_SPANS[0] ? undefined : String(n) },
                current: n === period.days,
              }))}
            />
          </div>
          {period.refused ? (
            <p role="alert" data-testid="day-refused" className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              {t("refused")}
            </p>
          ) : null}
          {branch ? <p className="text-sm text-muted-foreground">{t("everyBranch")}</p> : null}
          <AgendaDays locale={locale} format={format} entries={(await getAgenda({ from: period.day, to: period.until })).filter((e) => inAgendaView(view, e))} />
        </>
      )}
    </>
  );
}
