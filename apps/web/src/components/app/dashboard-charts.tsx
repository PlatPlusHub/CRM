import { BarChart, type ChartBar } from "@/components/app/bar-chart";
import type { Accent } from "@/components/app/page";
import { codeLabel, type Formatter, type Labels } from "@/components/crm/display";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bar } from "@/lib/charts";
import { type BookingCharts, CHART_DAYS, type WorkspaceKpis } from "@/lib/crm";

type Chart = { id: string; accent: Accent; title: string; caption: string; empty: string; column: string; bars: ChartBar[]; shape: "rows" | "columns"; wide?: boolean };

/**
 * The workspace's charts: open leads by stage (when the CRM figures are read) and bookings by status and per day (when
 * the Booking module is on). Each is a section named by its heading and described by its caption; the bars are a picture of a table of the same
 * numbers that sits under them, folded, for anyone who wants or needs the figures as text. Counts are what the signed-in
 * user's RLS lets the reporting views count, as in the cards above.
 */
export function DashboardCharts({
  kpis,
  bookings,
  t,
  crm,
  format,
}: {
  kpis: WorkspaceKpis | null;
  bookings: BookingCharts | null;
  t: Labels;
  crm: Labels;
  format: Formatter;
}) {
  const byCode = (group: string, bars: Bar[]): ChartBar[] =>
    bars.map((b) => ({ label: codeLabel(crm, group, b.code) ?? b.code, value: b.value, shown: format.number(b.value) }));
  const charts: Chart[] = [];
  if (kpis) {
    charts.push({
      id: "leads-by-stage",
      accent: "leads",
      title: t("leadsTitle"),
      caption: t("leadsCaption"),
      empty: t("leadsEmpty"),
      column: t("stage"),
      bars: byCode("leadStatus", kpis.leadsByStage),
      shape: "rows",
    });
  }
  if (bookings) {
    charts.push({
      id: "bookings-by-status",
      accent: "bookings",
      title: t("bookingsTitle"),
      caption: t("bookingsCaption"),
      empty: t("bookingsEmpty"),
      column: t("status"),
      bars: byCode("bookingStatus", bookings.byStatus),
      shape: "rows",
    });
    const total = bookings.daily.reduce((sum, b) => sum + b.value, 0);
    charts.push({
      id: "bookings-per-day",
      accent: "bookings",
      title: t("dailyTitle"),
      caption: t("dailyCaption", { days: CHART_DAYS, total: format.number(total) }),
      empty: total === 0 ? t("dailyEmpty", { days: CHART_DAYS }) : "",
      column: t("day"),
      bars: bookings.daily.map((b) => ({
        label: format.dateTime(new Date(`${b.code}T00:00:00Z`), { day: "numeric", month: "short", timeZone: "UTC" }),
        value: b.value,
        shown: format.number(b.value),
      })),
      shape: "columns",
      wide: true,
    });
  }
  if (charts.length === 0) return null;
  return (
    <section aria-labelledby="charts-heading" className="flex flex-col gap-3">
      <h2 id="charts-heading" className="text-base font-semibold">
        {t("heading")}
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {charts.map((chart) => (
          <ChartCard key={chart.id} chart={chart} t={t} />
        ))}
      </div>
    </section>
  );
}

function ChartCard({ chart, t }: { chart: Chart; t: Labels }) {
  const { id, accent, title, caption, empty, column, bars, shape, wide } = chart;
  const blank = shape === "rows" ? bars.length === 0 : empty !== "";
  return (
    <section
      data-accent={accent}
      data-testid={`chart-${id}`}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-caption`}
      className={wide ? "md:col-span-2" : undefined}
    >
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-mod" />
            <h3 id={`${id}-title`}>{title}</h3>
          </CardTitle>
          <CardDescription id={`${id}-caption`}>{caption}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {blank ? (
            <p role="status" className="text-sm text-muted-foreground">
              {empty}
            </p>
          ) : (
            <>
              <BarChart data={bars} shape={shape} />
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t("figures")}</summary>
                <table className="mt-2 w-full text-start" data-testid={`chart-${id}-table`}>
                  <caption className="sr-only">{title}</caption>
                  <thead>
                    <tr className="border-b">
                      <th scope="col" className="py-1 text-start font-medium">
                        {column}
                      </th>
                      <th scope="col" className="py-1 text-end font-medium">
                        {t("count")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bars.map((bar) => (
                      <tr key={bar.label} className="border-b last:border-0">
                        <th scope="row" className="py-1 text-start font-normal">
                          {bar.label}
                        </th>
                        <td className="py-1 text-end tabular-nums">{bar.shown}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
