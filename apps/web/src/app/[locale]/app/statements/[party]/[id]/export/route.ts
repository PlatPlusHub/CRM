import { getTranslations } from "next-intl/server";
import { getStatement, getStatementParty } from "@/lib/crm";
import { chosenCurrency, isStatementParty, salesPeriod } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

/** One party's statement for the page's currency and period as a CSV file: the page's own read, line for line. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/statements/[party]/[id]/export">) {
  const { locale: raw, party, id } = await params;
  const { locale, keys, query } = await exportCaller(request, raw);
  const t = await getTranslations({ locale, namespace: "Statements" });
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  if (!isStatementParty(party)) return noExport(t("noStatement"), 404);
  const who = await getStatementParty(party, id);
  const currency = who && chosenCurrency(query.currency, who.currencies);
  if (!who || !currency) return noExport(t("noStatement"), 404);
  const period = salesPeriod(query);
  const lines = await getStatement({ party, id, currency, from: period.firstDate, to: period.lastDate });
  return csvFile(
    `statement-${party}-${currency}-${period.firstDate}-${period.lastDate}`,
    [t(party), t("date"), t("type"), t("reference"), t("currency"), t("debit"), t("credit"), t("balance")],
    lines.map((line) => [
      who.name,
      line.entry_date,
      t.has(`entry.${line.entry_type}`) ? t(`entry.${line.entry_type}`) : line.entry_type,
      line.reference,
      currency,
      Number(line.debit ?? 0),
      Number(line.credit ?? 0),
      Number(line.balance ?? 0),
    ]),
  );
}
