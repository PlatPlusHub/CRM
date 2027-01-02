import { getTranslations } from "next-intl/server";
import { salesPeriod } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";
import { getAccountMovements, getMoneyAccount } from "@/lib/money-accounts";

/** One account's movements for the page's period as a CSV file: the page's own read, line for line. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/accounts/[id]/export">) {
  const { locale: raw, id } = await params;
  const { locale, keys, query } = await exportCaller(request, raw);
  const t = await getTranslations({ locale, namespace: "Accounts" });
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
  const account = id === "none" ? null : await getMoneyAccount(id);
  if (id !== "none" && !account) return noExport(t("noAccount"), 404);
  const period = salesPeriod(query);
  const lines = await getAccountMovements({ id: account?.id ?? null, from: period.firstDate, to: period.lastDate });
  return csvFile(
    `account-${period.firstDate}-${period.lastDate}`,
    [t("name"), t("date"), t("what"), t("who"), t("reference"), t("amount"), t("currency"), t("rate"), t("inAccount"), t("balance"), t("onStatement")],
    lines.map((line) => [
      account?.name ?? t("looseTitle"),
      line.entry_date,
      t.has(`kind.${line.kind}`) ? t(`kind.${line.kind}`) : line.kind,
      line.party_name,
      line.reference,
      line.amount === null ? null : Number(line.amount),
      line.currency_code ?? account?.currency_code ?? null,
      line.rate === null ? null : Number(line.rate),
      line.account_amount === null ? null : Number(line.account_amount),
      line.balance === null ? null : Number(line.balance),
      line.statement_date,
    ]),
  );
}
