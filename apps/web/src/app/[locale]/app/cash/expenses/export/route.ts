import { getTranslations } from "next-intl/server";
import { codeLabel } from "@/components/crm/display";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { salesPeriod } from "@/lib/crm-params";
import { cairoTime, csvFile, exportCaller, noExport } from "@/lib/csv-export";
import { listExpenses } from "@/lib/money-accounts";

/** The office expenses of the page's period and branch as a CSV file, the cancelled ones with their reason. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/expenses/export">) {
  const { locale, keys, query } = await exportCaller(request, (await params).locale);
  const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Expenses" }), getLabels(locale)]);
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  const period = salesPeriod(query);
  const rows = await listExpenses({ from: period.from, to: period.to, branch: (await getBranchView())?.id });
  return csvFile(
    `expenses-${period.firstDate}-${period.lastDate}`,
    [t("date"), t("category"), t("amount"), t("currency"), t("paidTo"), t("commissionOf"), t("reference"), t("note"), t("branch"), t("account"), t("recordedBy"), t("cancelledFor")],
    rows.map((row) => [
      cairoTime(row.paid_at),
      codeLabel(crm, "expenseCategory", row.expense_category_code),
      Number(row.amount),
      row.currency_code,
      row.paid_to,
      row.commission_month?.slice(0, 7) ?? null,
      row.reference_number,
      row.note,
      row.branch?.name ?? t("wholeCompany"),
      row.account?.name ?? null,
      row.author?.full_name ?? null,
      row.cancel_reason,
    ]),
  );
}
