import { getTranslations } from "next-intl/server";
import { getBranchView } from "@/lib/branch-view";
import { getDailyCash } from "@/lib/crm";
import { businessDay } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

/** The day's cash for the page's day and branch as a CSV file. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/export">) {
  const { locale, keys, query } = await exportCaller(request, (await params).locale);
  const t = await getTranslations({ locale, namespace: "Cash" });
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  const { date } = businessDay(query.date);
  const branch = await getBranchView();
  const rows = await getDailyCash({ date, branch: branch?.id });
  return csvFile(
    `cash-${date}`,
    [
      t("date"),
      t("branch"),
      t("currency"),
      t("entries"),
      t("customerReceived"),
      t("supplierPaid"),
      t("customerRefunded"),
      t("supplierRefunded"),
      t("expensesPaid"),
      t("net"),
    ],
    rows.map((r) => [
      date,
      r.branch_name ?? t("noBranch"),
      r.currency_code,
      ...[r.entry_count, r.customer_received, r.supplier_paid, r.customer_refunded, r.supplier_refunded, r.expenses_paid, r.net].map((n) => Number(n ?? 0)),
    ]),
  );
}
