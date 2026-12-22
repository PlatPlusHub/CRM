import { getTranslations } from "next-intl/server";
import { getSegment, listSegmentCustomers } from "@/lib/crm";
import { isUuid } from "@/lib/crm-params";
import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

/** Every customer in the segment as a CSV file, with who agreed to marketing. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/segments/[id]/export">) {
  const { locale: raw, id } = await params;
  const { locale, keys } = await exportCaller(request, raw);
  const t = await getTranslations({ locale, namespace: "Segments" });
  if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) return noExport(t("noKey"));
  const segment = isUuid(id) ? await getSegment(id) : null;
  if (!segment || segment.is_archived) return noExport(t("gone"), 404);
  if (segment.min_spend !== null && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noSpendKey"));
  const customers = await listSegmentCustomers(id);
  const spend = segment.min_spend !== null;
  return csvFile(
    `segment-${id.slice(0, 8)}`,
    [t("customer"), t("phone"), t("email"), t("optIn"), t("lastTripOn"), ...(spend ? [t("spend"), t("currency")] : [])],
    customers.map((c) => [
      c.full_name,
      c.primary_phone ?? "",
      c.primary_email ?? "",
      c.marketing_opt_in ? t("yes") : t("no"),
      c.last_trip_on ?? "",
      ...(spend ? [Number(c.spend ?? 0), c.spend_currency_code ?? ""] : []),
    ]),
  );
}
