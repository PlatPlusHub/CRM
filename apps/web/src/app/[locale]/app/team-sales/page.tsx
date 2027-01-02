import { ChartNoAxesColumn } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { ProfitReport } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { listTeamSales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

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
  const { rows, currency } = await listTeamSales({ from: period.from, to: period.to, branch: branch?.id });
  const sellers = new Set(rows.map((r) => r.sales_owner_user_id)).size;
  return (
    <>
      <Button asChild variant="outline" className="self-start" data-print="hide">
        <Link href="/app/team-sales/commission">{t("payouts")}</Link>
      </Button>
      <SalesPeriod locale={locale} path="/app/team-sales" period={period} place={branch?.name} />
      {rows.length === 0 ? (
        <Empty icon={ChartNoAxesColumn}>{t("empty")}</Empty>
      ) : (
        <ProfitReport
          locale={locale}
          rows={rows.map((r) => ({ ...r, key: `${r.sales_owner_user_id}-${r.currency_code}`, name: r.seller_name ? <bdi>{r.seller_name}</bdi> : t("unassigned") }))}
          currency={currency}
          group={t("seller")}
          label={t("tableLabel")}
          note={t("sellers", { count: sellers })}
          testid={{ totals: "team-totals", row: "seller-row" }}
        />
      )}
    </>
  );
}
