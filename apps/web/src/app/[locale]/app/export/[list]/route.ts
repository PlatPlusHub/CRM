import { getTranslations } from "next-intl/server";
import { changeOf, isRecordKind, logFilter, reasonOf } from "@/lib/activity";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { countryName } from "@/lib/countries";
import { getAllActivity, listBookings, listCustomers, listInvoices, listLeads, listQuotations, listRefunds, listSupplierPayments } from "@/lib/crm";
import { bookingStatus, invoiceStatus, priorityFilter, quotationStatus, refundStatus, searchTerm, sortOf, statusView } from "@/lib/crm-params";
import { cairoTime, csvFile, exportCaller, noExport } from "@/lib/csv-export";
import { featureLabel } from "@/lib/features";
import { MOST_ROWS } from "@/lib/rows";

type Cell = string | number | null | undefined;
type Asked = { query: Record<string, string | undefined>; q: string; branch: string | undefined; locale: string; label: (group: string, code: string | null) => string | null };
/** A list's rows for the file, and its columns: a heading key and what the row holds under it. */
type Sheet = { heads: string[]; rows: Cell[][] };

const sheet = <T,>(rows: T[], columns: Record<string, (row: T) => Cell>): Sheet => ({
  heads: Object.keys(columns),
  rows: rows.map((row) => Object.values(columns).map((cell) => cell(row))),
});
const amount = (value: number | null) => (value === null ? null : Number(value));

/** Each list the app shows, read by the list page's own reader with the page's own filters, search and order. */
const LISTS: Record<string, (asked: Asked) => Promise<Sheet>> = {
  customers: async ({ query, q, branch, label }) =>
    sheet((await listCustomers({ q, page: "all", sort: sortOf("customers", query.sort), branch })).rows, {
      name: (r) => r.full_name,
      phone: (r) => r.primary_phone,
      email: (r) => r.primary_email,
      type: (r) => label("customerType", r.customer_type_code),
      lastInteraction: (r) => cairoTime(r.last_interaction_at),
    }),
  leads: async ({ query, q, branch, label }) =>
    sheet(
      (await listLeads({ status: statusView(query.status), priority: priorityFilter(query.priority), page: "all", q, sort: sortOf("leads", query.sort), branch })).rows,
      {
        title: (r) => r.title,
        customer: (r) => r.customer?.full_name ?? r.customer_name_snapshot,
        status: (r) => label("leadStatus", r.lead_status_code),
        priority: (r) => label("priorityCode", r.priority_code),
        service: (r) => label("serviceType", r.requested_service_type_code),
        expectedValue: (r) => amount(r.expected_value),
        followUp: (r) => cairoTime(r.next_follow_up_at),
        lastContact: (r) => cairoTime(r.last_contact_at),
        department: (r) => r.department?.name,
        owner: (r) => r.assignee?.full_name,
        created: (r) => cairoTime(r.created_at),
      },
    ),
  bookings: async ({ query, q, branch, locale, label }) =>
    sheet((await listBookings({ status: bookingStatus(query.status), page: "all", q, sort: sortOf("bookings", query.sort), branch })).rows, {
      booking: (r) => r.booking_reference,
      title: (r) => r.title,
      customer: (r) => r.customer?.full_name,
      status: (r) => label("bookingStatus", r.booking_status_code),
      travelStart: (r) => r.travel_start_date,
      travelEnd: (r) => r.travel_end_date,
      city: (r) => r.destination_city,
      country: (r) => (r.destination_country_code ? countryName(locale, r.destination_country_code) : null),
      owner: (r) => r.owner?.full_name,
      created: (r) => cairoTime(r.created_at),
    }),
  quotations: async ({ query, q, branch, label }) =>
    sheet((await listQuotations({ status: quotationStatus(query.status), page: "all", q, sort: sortOf("quotations", query.sort), branch })).rows, {
      quotation: (r) => r.quotation_number,
      customer: (r) => r.customer?.full_name,
      status: (r) => label("quotationStatus", r.quotation_status_code),
      amount: (r) => amount(r.total_amount),
      currency: (r) => r.currency_code,
      validUntil: (r) => cairoTime(r.valid_until),
      owner: (r) => r.owner?.full_name,
      created: (r) => cairoTime(r.created_at),
    }),
  invoices: async ({ query, q, label }) =>
    sheet((await listInvoices({ status: invoiceStatus(query.status), page: "all", q, sort: sortOf("invoices", query.sort) })).rows, {
      invoice: (r) => r.invoice_number,
      customer: (r) => r.customer?.full_name,
      status: (r) => label("invoiceStatus", r.status_code),
      invoiceDate: (r) => r.invoice_date,
      due: (r) => r.due_date,
      amount: (r) => amount(r.total_amount),
      currency: (r) => r.currency_code,
      created: (r) => cairoTime(r.created_at),
    }),
  refunds: async ({ query, q, label }) =>
    sheet((await listRefunds({ status: refundStatus(query.status), page: "all", q, sort: sortOf("refunds", query.sort) })).rows, {
      customer: (r) => r.customer?.full_name,
      status: (r) => label("refundStatus", r.refund_status_code),
      reason: (r) => label("refundReason", r.refund_reason_code),
      amount: (r) => amount(r.amount),
      currency: (r) => r.currency_code,
      requested: (r) => cairoTime(r.requested_at ?? r.created_at),
    }),
  "supplier-payments": async ({ query, q, label }) =>
    sheet((await listSupplierPayments({ page: "all", q, sort: sortOf("supplier_payments", query.sort) })).rows, {
      supplier: (r) => r.supplier?.name,
      amount: (r) => amount(r.amount),
      currency: (r) => r.currency_code,
      method: (r) => label("paymentMethod", r.payment_method_code),
      reference: (r) => r.reference_number,
      paidAt: (r) => cairoTime(r.paid_at),
      recordedBy: (r) => r.author?.full_name,
    }),
};

/** The activity log with the page's filters: whole, or not at all. */
async function activity(locale: string, query: Asked["query"], label: Asked["label"]): Promise<Sheet | string> {
  const [log, settings, permissions, crm, found] = await Promise.all([
    getTranslations({ locale, namespace: "Activity" }),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Permissions" }),
    getLabels(locale),
    getAllActivity(logFilter(query)),
  ]);
  if (!found) return log("tooMany", { count: MOST_ROWS });
  const rows = found.rows.map((r) => ({ ...r, change: changeOf(r, { crm, log, settings }), name: found.records.get(r.entity_id ?? "")?.name }));
  // One side of an entry: its state, then each changed field by name.
  const side = (r: (typeof rows)[number], end: "from" | "to") =>
    [r.change[end], ...(found.changes.get(r.seq) ?? []).map((c) => `${log(`field.${c.field}`)}: ${c[end] ?? log("notSet")}`)].filter(Boolean).join("; ") || null;
  return sheet(rows, {
    when: (r) => cairoTime(r.created_at),
    person: (r) => r.actor_name ?? crm("system"),
    event: (r) => label("event", r.event_type_code),
    record: (r) => log(isRecordKind(r.entity_type) ? `kind.${r.entity_type}` : "otherRecord"),
    name: (r) => (r.name && r.entity_type === "tenant_feature" ? featureLabel(permissions, r.name) : r.name),
    from: (r) => side(r, "from"),
    to: (r) => side(r, "to"),
    reason: (r) => reasonOf(r, crm),
  });
}

/** A list with the page's filters, search, order and branch as a CSV file: every row the caller may see, however many pages it takes. */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/export/[list]">) {
  const { locale: raw, list } = await params;
  const { locale, query, keys } = await exportCaller(request, raw);
  const [t, crm, branch] = await Promise.all([getTranslations({ locale, namespace: "Export" }), getLabels(locale), getBranchView()]);
  const label = (group: string, code: string | null) => (code && crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
  const file = ({ heads, rows }: Sheet) => csvFile(list, heads.map((head) => t(`column.${head}`)), rows);
  if (list === "activity") {
    if (!keys.has("VIEW_AUDIT_LOG")) return noExport((await getTranslations({ locale, namespace: "Activity" }))("noAccess"));
    const found = await activity(locale, query, label);
    return typeof found === "string" ? noExport(found, 422) : file(found);
  }
  const read = Object.hasOwn(LISTS, list) ? LISTS[list] : undefined;
  if (!read) return noExport(t("noList"), 404);
  return file(await read({ query, q: searchTerm(query.q), branch: branch?.id, locale, label }));
}
