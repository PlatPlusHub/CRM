import { getTranslations } from "next-intl/server";
import { codeLabel } from "@/components/crm/display";
import { getLabels } from "@/lib/company-names";
import { getLeadConversion } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";
import { paidCurrencies } from "@/lib/sales";

/** The lead conversion report for the page's period as a CSV file: each month and source apart, a column per currency paid. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/conversion/export">) {
  const { locale, keys, query } = await exportCaller(request, (await params).locale);
  const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Conversion" }), getLabels(locale)]);
  if (!keys.has("VIEW_ADVANCED_DASHBOARDS")) return noExport(t("noKey"));
  const period = salesPeriod(query);
  const rows = await getLeadConversion(period.firstDate, period.lastDate);
  const currencies = [...new Set(rows.flatMap((row) => paidCurrencies(row.paid_by_currency).map((p) => p.currency)))].sort();
  return csvFile(
    `conversion-${period.firstDate}-${period.lastDate}`,
    [t("month"), t("source"), t("leads"), t("quoted"), t("booked"), t("rate"), ...currencies.map((currency) => t("paidIn", { currency }))],
    rows.map((row) => {
      const paid = new Map(paidCurrencies(row.paid_by_currency).map((p) => [p.currency, p.amount]));
      return [
        row.month_start.slice(0, 7),
        codeLabel(crm, "leadSource", row.lead_source_code),
        ...[row.leads, row.quoted_leads, row.booked_leads, row.conversion_rate].map(Number),
        ...currencies.map((currency) => paid.get(currency) ?? 0),
      ];
    }),
  );
}
