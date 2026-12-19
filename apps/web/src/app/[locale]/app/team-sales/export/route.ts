import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getBranchView } from "@/lib/branch-view";
import { listTeamSales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { toCsv } from "@/lib/sales";

/**
 * The sellers' figures for the page's period and branch as a CSV file: the same read and rules as the page, so the file
 * holds exactly the rows the page shows. Without VIEW_FINANCIAL_DOCUMENTS there is no file, as there is no page.
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/team-sales/export">) {
  const { locale: raw } = await params;
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
  await requireStaff(locale);
  const t = await getTranslations({ locale, namespace: "TeamSales" });
  if (!(await getPermissionKeys()).has("VIEW_FINANCIAL_DOCUMENTS")) return new Response(t("noKey"), { status: 403, headers: { "Cache-Control": "no-store" } });
  const query = new URL(request.url).searchParams;
  const period = salesPeriod({ month: query.get("month") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined });
  const { rows, currency } = await listTeamSales({ from: period.from, to: period.to, branch: (await getBranchView())?.id });
  const csv = toCsv(
    [t("seller"), t("currency"), t("items"), t("sales"), t("cost"), t("grossProfit"), t("commission"), t("companyProfit")],
    rows.map((r) => [
      r.seller_name ?? t("unassigned"),
      r.currency_code ?? currency,
      ...[r.item_count, r.selling_total, r.cost_total, r.gross_profit, r.commission_total, r.company_profit].map((n) => Number(n ?? 0)),
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="team-sales-${period.firstDate}-${period.lastDate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
