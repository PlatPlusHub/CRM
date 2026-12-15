import { Banknote, ChevronLeft, ChevronRight, Download, HandCoins, Coins, ReceiptText, Search, UserRound } from "lucide-react";
import Form from "next/form";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { Busy } from "@/components/crm/busy";
import { BookingItemStatusBadge, codeLabel, Detail, Empty, money } from "@/components/crm/display";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPathname, Link } from "@/i18n/navigation";
import { listMySales } from "@/lib/crm";
import { MAX_PERIOD_DAYS, salesPeriod } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { salesTotals } from "@/lib/sales";
import { cn } from "cn";

const PATH = "/app/my-sales";
const UTC = { timeZone: "UTC" } as const;

/**
 * The signed-in employee's own sales and commission for a Cairo month or a chosen period: totals per currency, every
 * sold item, a CSV export and a printable page. my_sales_performance returns only the caller's rows; this page never
 * reads its cost or profit columns.
 */
export default function MySalesPage({ params, searchParams }: PageProps<"/[locale]/app/my-sales">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("MySales");
  return (
    <Page accent="finance">
      <PageHeader icon={HandCoins} title={t("title")} description={t("intro")} />
      <Suspense fallback={<Busy />}>
        <Sales locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Sales({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const period = salesPeriod(await searchParams);
  const [{ rows, currency }, t, crm, format] = await Promise.all([
    listMySales(period),
    getTranslations({ locale, namespace: "MySales" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  const totals = salesTotals(rows, currency ?? "");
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
          <Link href={`${PATH}?month=${period.prev}`} aria-label={t("prev")} className={nav}>
            <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        {period.next ? (
          <Link href={`${PATH}?month=${period.next}`} aria-label={t("next")} className={nav}>
            <ChevronRight aria-hidden className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        <Link href={PATH} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          {t("thisMonth")}
        </Link>
        <div className="ms-auto flex flex-wrap gap-2">
          <a href={`/${locale}${PATH}/export?${range}`} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
            <Download aria-hidden />
            {t("export")}
          </a>
          <PrintButton label={t("print")} />
        </div>
      </nav>
      <Form
        action={getPathname({ href: PATH, locale })}
        aria-label={t("custom")}
        data-print="hide"
        className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs sm:flex-row sm:items-end"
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
      </h2>
      {rows.length === 0 ? (
        <Empty icon={HandCoins}>{t("empty")}</Empty>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="sales-totals">
            {totals.map((total) => (
              <li key={total.currency} data-currency={total.currency}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-3">
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Banknote className="size-4" />
                      </span>
                      {t("totalIn", { currency: total.currency || "—" })}
                    </p>
                    <dl className="grid grid-cols-3 gap-2">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <dt className="text-xs text-muted-foreground">{t("sales")}</dt>
                        <dd className="font-semibold break-words tabular-nums" data-testid="total-sales">
                          {money(format, total.sales, total.currency || null)}
                        </dd>
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <dt className="text-xs text-muted-foreground">{t("commission")}</dt>
                        <dd className="font-semibold break-words tabular-nums" data-testid="total-commission">
                          {money(format, total.commission, total.currency || null)}
                        </dd>
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <dt className="text-xs text-muted-foreground">{t("items")}</dt>
                        <dd className="font-semibold tabular-nums" data-testid="total-items">
                          {format.number(total.items)}
                        </dd>
                      </div>
                    </dl>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: rows.length })}
          </p>
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((row) => (
                <li key={row.booking_item_id} data-testid="sale-row" className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                      <Link href={`/app/bookings/${row.booking_id}`} className="font-medium tabular-nums hover:underline hover:underline-offset-4">
                        <bdi dir="ltr">{row.booking_reference ?? "—"}</bdi>
                      </Link>
                      <span className="text-sm">{codeLabel(crm, "serviceType", row.service_type_code)}</span>
                      {row.booking_title ? <span className="min-w-0 truncate text-sm text-muted-foreground">{row.booking_title}</span> : null}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {row.customer_name ? (
                        <Detail icon={UserRound} label={t("customer")}>
                          {row.customer_name}
                        </Detail>
                      ) : null}
                      <Detail icon={ReceiptText} label={t("soldAt")}>
                        <time dateTime={row.sold_at}>{format.dateTime(new Date(row.sold_at), { dateStyle: "medium" })}</time>
                      </Detail>
                      <Detail icon={Coins} label={t("commission")}>
                        <span className="tabular-nums">{money(format, row.employee_commission ?? 0, row.currency_code)}</span>
                      </Detail>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold tabular-nums">{money(format, row.selling_amount ?? 0, row.currency_code)}</span>
                    <BookingItemStatusBadge t={crm} code={row.base_status_code} />
                  </div>
                </li>
              ))}
            </ul>
          </Surface>
        </>
      )}
    </>
  );
}
