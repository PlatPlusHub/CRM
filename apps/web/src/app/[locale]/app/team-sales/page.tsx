import { Banknote, ChartNoAxesColumn } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, money } from "@/components/crm/display";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getBranchView } from "@/lib/branch-view";
import { listTeamSales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { teamTotals } from "@/lib/sales";

const NUMBER = "text-end tabular-nums";

/**
 * What each seller sold, cost and earned for a Cairo month or a chosen period, for holders of VIEW_FINANCIAL_DOCUMENTS
 * (the database function refuses the rest): totals per currency, one row per seller and currency, a CSV export and print.
 */
export default function TeamSalesPage({ params, searchParams }: PageProps<"/[locale]/app/team-sales">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("TeamSales");
  return (
    <Page accent="finance">
      <PageHeader icon={ChartNoAxesColumn} title={t("title")} description={t("intro")} />
      <Suspense fallback={<Busy />}>
        <TeamSales locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function TeamSales({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const t = await getTranslations({ locale, namespace: "TeamSales" });
  if (!(await getPermissionKeys()).has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={ChartNoAxesColumn}>{t("noKey")}</Empty>;
  const period = salesPeriod(await searchParams);
  const branch = await getBranchView();
  const [{ rows, currency }, format] = await Promise.all([listTeamSales({ from: period.from, to: period.to, branch: branch?.id }), getFormatter({ locale })]);
  const sellers = new Set(rows.map((r) => r.sales_owner_user_id)).size;
  return (
    <>
      <SalesPeriod locale={locale} path="/app/team-sales" period={period} place={branch?.name} />
      {rows.length === 0 ? (
        <Empty icon={ChartNoAxesColumn}>{t("empty")}</Empty>
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2" data-testid="team-totals">
            {teamTotals(rows, currency ?? "").map((total) => {
              const amount = (value: number) => money(format, value, total.currency || null);
              const figures = [
                ["sales", amount(total.sales)],
                ["cost", amount(total.cost)],
                ["grossProfit", amount(total.grossProfit)],
                ["commission", amount(total.commission)],
                ["companyProfit", amount(total.companyProfit)],
                ["items", format.number(total.items)],
              ] as const;
              return (
                <li key={total.currency} data-currency={total.currency}>
                  <Card className="h-full">
                    <CardContent className="flex flex-col gap-3">
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Banknote className="size-4" />
                        </span>
                        {t("totalIn", { currency: total.currency || "—" })}
                      </p>
                      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {figures.map(([key, value]) => (
                          <div key={key} className="flex min-w-0 flex-col gap-0.5">
                            <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                            <dd className="font-semibold break-words tabular-nums" data-testid={`total-${key}`}>
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted-foreground" role="status">
            {t("sellers", { count: sellers })}
          </p>
          <Surface className="overflow-hidden">
            <Table region={t("tableLabel")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("seller")}</TableHead>
                  <TableHead>{t("currency")}</TableHead>
                  <TableHead className={NUMBER}>{t("items")}</TableHead>
                  <TableHead className={NUMBER}>{t("sales")}</TableHead>
                  <TableHead className={NUMBER}>{t("cost")}</TableHead>
                  <TableHead className={NUMBER}>{t("grossProfit")}</TableHead>
                  <TableHead className={NUMBER}>{t("commission")}</TableHead>
                  <TableHead className={NUMBER}>{t("companyProfit")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const amount = (value: number | null) => money(format, value ?? 0, row.currency_code ?? currency);
                  return (
                    <TableRow key={`${row.sales_owner_user_id}-${row.currency_code}`} data-testid="seller-row">
                      <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                        {row.seller_name ? <bdi>{row.seller_name}</bdi> : t("unassigned")}
                      </TableHead>
                      <TableCell>{row.currency_code ?? currency ?? "—"}</TableCell>
                      <TableCell className={NUMBER}>{format.number(Number(row.item_count))}</TableCell>
                      <TableCell className={NUMBER}>{amount(row.selling_total)}</TableCell>
                      <TableCell className={NUMBER}>{amount(row.cost_total)}</TableCell>
                      <TableCell className={NUMBER}>{amount(row.gross_profit)}</TableCell>
                      <TableCell className={NUMBER}>{amount(row.commission_total)}</TableCell>
                      <TableCell className={`${NUMBER} font-semibold`}>{amount(row.company_profit)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Surface>
        </>
      )}
    </>
  );
}
