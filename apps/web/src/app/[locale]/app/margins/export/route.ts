import { getTranslations } from "next-intl/server";
import { getBranchView } from "@/lib/branch-view";
import { listMargins } from "@/lib/crm";
import { marginGroup, salesPeriod } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

/** The margin report for the page's grouping, period and branch as a CSV file: every group, however many the page lists. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/margins/export">) {
  const { locale, keys, query } = await exportCaller(request, (await params).locale);
  const [t, team, branch] = await Promise.all([
    getTranslations({ locale, namespace: "Margins" }),
    getTranslations({ locale, namespace: "TeamSales" }),
    getBranchView(),
  ]);
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  const by = marginGroup(query.by);
  const period = salesPeriod(query);
  const { rows, currency } = await listMargins({ by, from: period.from, to: period.to, branch: branch?.id });
  return csvFile(
    `margins-${by}-${period.firstDate}-${period.lastDate}`,
    [
      t(`group.${by}`),
      team("currency"),
      team("items"),
      team("sales"),
      team("cost"),
      team("grossProfit"),
      team("commission"),
      team("companyProfit"),
    ],
    rows.map((r) => [
      r.group_label ?? r.group_key ?? t(`none.${by}`),
      r.currency_code ?? currency,
      ...[r.item_count, r.selling_total, r.cost_total, r.gross_profit, r.commission_total, r.company_profit].map((n) => Number(n ?? 0)),
    ]),
  );
}
