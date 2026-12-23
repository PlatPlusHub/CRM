import { getTranslations } from "next-intl/server";
import { getLabels } from "@/lib/company-names";
import { listMySales } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { cairoTime, csvFile, exportCaller } from "@/lib/csv-export";

/**
 * The caller's own sales for the page's period as a CSV file: the same view and period rules as the page, so the file
 * holds exactly the rows the page shows; never a cost or profit column.
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/my-sales/export">) {
  const { locale, query } = await exportCaller(request, (await params).locale);
  const period = salesPeriod(query);
  const [{ rows, currency }, t, crm] = await Promise.all([
    listMySales(period),
    getTranslations({ locale, namespace: "MySales" }),
    getLabels(locale),
  ]);
  const label = (group: string, code: string) => (crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
  return csvFile(
    `my-sales-${period.firstDate}-${period.lastDate}`,
    [t("csv.soldAt"), t("csv.booking"), t("csv.title"), t("csv.customer"), t("csv.service"), t("csv.status"), t("csv.currency"), t("csv.sales"), t("csv.commission")],
    rows.map((r) => [
      cairoTime(r.sold_at),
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
}
