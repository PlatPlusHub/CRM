import { Search } from "lucide-react";
import Form from "next/form";
import { getFormatter, getTranslations } from "next-intl/server";
import { StepNav } from "@/components/crm/step-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPathname } from "@/i18n/navigation";
import { compactQuery, MAX_PERIOD_DAYS, type salesPeriod } from "@/lib/crm-params";

const UTC = { timeZone: "UTC" } as const;

/**
 * The period of a report (My sales, Team sales, Margins): month arrows, a chosen range, the CSV export and print, then the
 * period as a heading, with the branch when only one is shown. The export lives at `path`/export. `keep` holds the
 * page's other choices (a currency, a grouping) through every link, the form and the export.
 */
export async function SalesPeriod({
  locale,
  path,
  period,
  place,
  keep = {},
}: {
  locale: string;
  path: string;
  period: ReturnType<typeof salesPeriod>;
  place?: string;
  keep?: Record<string, string | undefined>;
}) {
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "MySales" }), getFormatter({ locale })]);
  const day = (text: string) => format.dateTime(new Date(`${text}T00:00:00Z`), { dateStyle: "medium", ...UTC });
  const heading = period.month
    ? format.dateTime(new Date(`${period.month}-01T00:00:00Z`), { month: "long", year: "numeric", ...UTC })
    : t("range", { from: day(period.firstDate), to: day(period.lastDate) });
  const kept = compactQuery(keep);
  const range = new URLSearchParams({ ...kept, from: period.firstDate, to: period.lastDate }).toString();

  return (
    <>
      <StepNav
        label={t("periods")}
        prev={period.prev ? { href: { pathname: path, query: { ...kept, month: period.prev } }, label: t("prev") } : null}
        next={period.next ? { href: { pathname: path, query: { ...kept, month: period.next } }, label: t("next") } : null}
        home={{ href: { pathname: path, query: kept }, label: t("thisMonth") }}
        exportFile={{ href: `/${locale}${path}/export?${range}`, label: t("export") }}
        print={t("print")}
      />
      <Form
        action={getPathname({ href: path, locale })}
        aria-label={t("custom")}
        data-print="hide"
        className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
      >
        {Object.entries(kept).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="from">{t("from")}</Label>
          <Input id="from" name="from" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.firstDate} />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="to">{t("to")}</Label>
          <Input id="to" name="to" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.lastDate} />
        </div>
        <Button type="submit">
          <Search aria-hidden />
          {t("show")}
        </Button>
      </Form>
      {period.refused ? (
        <p role="alert" data-testid="period-refused" className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {t("refused", { days: MAX_PERIOD_DAYS })}
        </p>
      ) : null}
      <h2 className="text-lg font-semibold" data-testid="sales-period">
        {heading}
        {place ? (
          <>
            {" · "}
            <bdi>{place}</bdi>
          </>
        ) : null}
      </h2>
    </>
  );
}
