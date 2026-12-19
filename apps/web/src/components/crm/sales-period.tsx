import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import Form from "next/form";
import { getFormatter, getTranslations } from "next-intl/server";
import { PrintButton } from "@/components/app/print-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPathname, Link } from "@/i18n/navigation";
import { MAX_PERIOD_DAYS, type salesPeriod } from "@/lib/crm-params";
import { cn } from "cn";

const UTC = { timeZone: "UTC" } as const;

/**
 * The period of a sales page (My sales, Team sales): month arrows, a chosen range, the CSV export and print, then the
 * period as a heading, with the branch when only one is shown. The export lives at `path`/export.
 */
export async function SalesPeriod({ locale, path, period, place }: { locale: string; path: string; period: ReturnType<typeof salesPeriod>; place?: string }) {
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "MySales" }), getFormatter({ locale })]);
  const day = (text: string) => format.dateTime(new Date(`${text}T00:00:00Z`), { dateStyle: "medium", ...UTC });
  const heading = period.month
    ? format.dateTime(new Date(`${period.month}-01T00:00:00Z`), { month: "long", year: "numeric", ...UTC })
    : t("range", { from: day(period.firstDate), to: day(period.lastDate) });
  const range = new URLSearchParams({ from: period.firstDate, to: period.lastDate }).toString();
  const nav = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));

  return (
    <>
      <nav aria-label={t("periods")} data-print="hide" className="flex flex-wrap items-center gap-2">
        {period.prev ? (
          <Link href={`${path}?month=${period.prev}`} aria-label={t("prev")} className={nav}>
            <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        {period.next ? (
          <Link href={`${path}?month=${period.next}`} aria-label={t("next")} className={nav}>
            <ChevronRight aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        <Link href={path} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          {t("thisMonth")}
        </Link>
        <div className="ms-auto flex flex-wrap gap-2">
          <a href={`/${locale}${path}/export?${range}`} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
            <Download aria-hidden />
            {t("export")}
          </a>
          <PrintButton label={t("print")} />
        </div>
      </nav>
      <Form
        action={getPathname({ href: path, locale })}
        aria-label={t("custom")}
        data-print="hide"
        className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
      >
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
