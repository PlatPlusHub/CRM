import { getTranslations } from "next-intl/server";
import { getBranchView } from "@/lib/branch-view";
import { listTeamSales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

/**
 * The sellers' figures for the page's period and branch as a CSV file: the same read and rules as the page, so the file
 * holds exactly the rows the page shows. Without VIEW_FINANCIAL_DOCUMENTS there is no file, as there is no page.
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/team-sales/export">) {
  const { locale, keys, query } = await exportCaller(request, (await params).locale);
  const t = await getTranslations({ locale, namespace: "TeamSales" });
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  const period = salesPeriod(query);
  const { rows, currency } = await listTeamSales({ from: period.from, to: period.to, branch: (await getBranchView())?.id });
  return csvFile(
    `team-sales-${period.firstDate}-${period.lastDate}`,
    [t("seller"), t("currency"), t("items"), t("sales"), t("cost"), t("grossProfit"), t("commission"), t("companyProfit")],
    rows.map((r) => [
      r.seller_name ?? t("unassigned"),
      r.currency_code ?? currency,
      ...[r.item_count, r.selling_total, r.cost_total, r.gross_profit, r.commission_total, r.company_profit].map((n) => Number(n ?? 0)),
    ]),
  );
}
