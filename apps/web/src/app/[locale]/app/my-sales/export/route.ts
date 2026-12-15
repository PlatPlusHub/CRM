import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { listMySales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { toCsv } from "@/lib/sales";

/**
 * The caller's own sales for the page's period as a CSV file: the same view and period rules as the page, so the file
 * holds exactly the rows the page shows; never a cost or profit column.
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/my-sales/export">) {
  const { locale: raw } = await params;
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
  await requireStaff(locale);
  const query = new URL(request.url).searchParams;
  const period = salesPeriod({ month: query.get("month") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined });
  const [{ rows, currency }, t, crm] = await Promise.all([
    listMySales(period),
    getTranslations({ locale, namespace: "MySales" }),
    getTranslations({ locale, namespace: "Crm" }),
  ]);
  const label = (group: string, code: string) => (crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
  const csv = toCsv(
    [t("csv.soldAt"), t("csv.booking"), t("csv.title"), t("csv.customer"), t("csv.service"), t("csv.status"), t("csv.currency"), t("csv.sales"), t("csv.commission")],
    rows.map((r) => [
      r.sold_at,
      r.booking_reference,
      r.booking_title,
      r.customer_name,
      label("serviceType", r.service_type_code),
      label("bookingItemStatus", r.base_status_code),
      r.currency_code ?? currency,
      r.selling_amount == null ? null : Number(r.selling_amount),
      r.employee_commission == null ? null : Number(r.employee_commission),
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-sales-${period.firstDate}-${period.lastDate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
