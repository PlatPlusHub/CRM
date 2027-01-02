import { Banknote, Coins, HandCoins, ReceiptText, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { BookingItemStatusBadge, codeLabel, Detail, Empty, money } from "@/components/crm/display";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { listMySales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { listMyCommission } from "@/lib/money-accounts";
import { salesTotals } from "@/lib/sales";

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
  const [{ rows, currency }, payouts, t, crm, format] = await Promise.all([
    listMySales(period),
    listMyCommission(period),
    getTranslations({ locale, namespace: "MySales" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const totals = salesTotals(rows, currency ?? "");

  return (
    <>
      <SalesPeriod locale={locale} path="/app/my-sales" period={period} />
      {payouts.length ? (
        <Surface className="flex flex-col gap-2 p-4 md:px-5">
          <h3 className="font-semibold">{t("paidToYou")}</h3>
          <ul className="flex flex-col gap-1 text-sm" data-testid="my-commission">
            {payouts.map((payout) => (
              <li key={`${payout.commission_month}-${payout.currency_code}`} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  {t("paidFor", {
                    month: format.dateTime(new Date(`${payout.commission_month}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" }),
                    day: format.dateTime(new Date(payout.paid_at), { dateStyle: "medium" }),
                  })}
                </span>
                <span className="font-semibold tabular-nums">{money(format, payout.amount, payout.currency_code)}</span>
              </li>
            ))}
          </ul>
        </Surface>
      ) : null}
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
                      {row.booking_title ? <span dir="auto" className="min-w-0 truncate text-sm text-muted-foreground">{row.booking_title}</span> : null}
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
