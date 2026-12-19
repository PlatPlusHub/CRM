"use server";

import { refresh } from "next/cache";
import { IMPORT_COLUMNS, type ImportEntity, csvFile, csvFlag, decodeCsv, importEntity, importKey, readCsv } from "@/lib/csv";
import { findCustomerDuplicates, getTenantCurrency } from "@/lib/crm";
import { parseCustomerForm, parseLeadForm, parseSupplierForm, writeError } from "@/lib/crm-forms";
import { writer } from "@/lib/writes";

/**
 * S7: a CSV file of customers, leads or suppliers, written one row at a time through the same parser and database write
 * function as the entity's own form, so the permission, tenancy, catalog and RLS checks there decide each row. A row the
 * database refuses is reported and the rest go on; nothing is written for a file that fails its shape or header.
 */

export type ImportStatus = "saved" | "duplicate" | "repeat" | "invalid" | "noCurrency" | "denied" | "conflict" | "failed";
export type ImportRow = { line: number; label: string; status: ImportStatus; href?: string };
export type ImportState =
  | { ok: true; rows: ImportRow[] }
  | { ok: false; error: "file" | "encoding" | "shape" | "empty" | "tooMany" | "invalid" | "denied" }
  | { ok: false; error: "columns"; unknown: string[]; missing: string[]; repeated: string[] }
  | undefined;

type Client = NonNullable<Awaited<ReturnType<typeof writer>>>;
type Values = Record<string, string>;
type Outcome = { status: ImportStatus; href?: string };

/** The parsers read a form; a row is offered to them as one. */
const fields = (values: Values) => ({ get: (name: string) => values[name] ?? null });

const refused = (error: { code?: string | null; message?: string | null } | null): Outcome => {
  const sorted = writeError(error);
  return { status: sorted === "duplicate" || sorted === "denied" || sorted === "conflict" || sorted === "invalid" ? sorted : "failed" };
};

async function importCustomer(supabase: Client, values: Values, key: string): Promise<Outcome> {
  const marketingOptIn = csvFlag(values.marketingOptIn);
  if (marketingOptIn === null) return { status: "invalid" };
  const parsed = parseCustomerForm(fields({ ...values, marketingOptIn, idempotencyKey: key }));
  if (!parsed.ok) return { status: "invalid" };
  const input = parsed.value;
  // As the form does: the database refuses only a second primary phone, so an email or WhatsApp match is found here,
  // and an unreadable answer stops the row.
  const duplicates = await findCustomerDuplicates(input);
  if (duplicates === null) return { status: "failed" };
  if (duplicates.length) return { status: "duplicate", href: `/app/customers/${duplicates[0].customer_id}` };
  const { data, error } = await supabase.rpc("create_customer", {
    p_customer_type_code: input.typeCode,
    p_full_name: input.fullName,
    p_primary_phone: input.phone ?? undefined,
    p_primary_email: input.email ?? undefined,
    p_whatsapp: input.whatsapp ?? undefined,
    p_preferred_contact_method_code: input.preferredContactCode ?? undefined,
    p_marketing_opt_in: input.marketingOptIn,
    p_allow_duplicate: false,
    p_idempotency_key: input.key,
  });
  if (error || !data) return refused(error);
  return { status: "saved", href: `/app/customers/${data}` };
}

async function importLead(supabase: Client, values: Values, key: string): Promise<Outcome> {
  const parsed = parseLeadForm(fields({ ...values, idempotencyKey: key }));
  if (!parsed.ok) return { status: "invalid" };
  const input = parsed.value;
  const { data, error } = await supabase.rpc("create_lead", {
    p_branch_id: input.branchId,
    p_department_id: input.departmentId,
    p_lead_source_code: input.leadSourceCode,
    p_title: input.title,
    p_priority_code: input.priorityCode ?? undefined,
    p_requested_service_type_code: input.serviceTypeCode ?? undefined,
    p_customer_name: input.customerName ?? undefined,
    p_customer_phone: input.customerPhone ?? undefined,
    p_expected_value: input.expectedValue ?? undefined,
    p_idempotency_key: input.key,
  });
  if (error || !data) return refused(error);
  return { status: "saved", href: `/app/leads/${data}` };
}

async function importSupplier(supabase: Client, values: Values, currency: () => Promise<string | null>): Promise<Outcome> {
  const parsed = parseSupplierForm(fields(values));
  if (!parsed.ok) return { status: "invalid" };
  const input = parsed.value;
  // The credit limit is in the company currency, read by the server as the form's action does.
  const code = input.creditLimit === null ? null : await currency();
  if (input.creditLimit !== null && !code) return { status: "noCurrency" };
  // No key: the database refuses a second active supplier of the same name, so a row sent again reads as a duplicate.
  const { data, error } = await supabase.rpc("create_supplier", {
    p_name: input.name,
    p_supplier_type_code: input.typeCode,
    p_phone: input.phone ?? undefined,
    p_email: input.email ?? undefined,
    p_payment_term_code: input.paymentTermCode ?? undefined,
    p_credit_limit_amount: input.creditLimit ?? undefined,
    p_credit_limit_currency_code: code ?? undefined,
  });
  if (error || !data) return refused(error);
  return { status: "saved", href: `/app/suppliers/${data}` };
}

/** A lead file's placement and source apply to every row; they are checked once, with a stand-in title and key. */
function leadBatch(formData: FormData): Values | null {
  const batch = { placement: String(formData.get("placement") ?? ""), leadSource: String(formData.get("leadSource") ?? "") };
  return parseLeadForm(fields({ ...batch, title: "-", idempotencyKey: "00000000-0000-4000-8000-000000000000" })).ok ? batch : null;
}

export async function importRecords(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const entity: ImportEntity | null = importEntity(formData.get("entity"));
  const file = csvFile(formData.get("file"));
  if (!entity || !file) return { ok: false, error: "file" };
  const spec = IMPORT_COLUMNS[entity];
  const read = readCsv(decodeCsv(await file.arrayBuffer()), spec);
  if (!read.ok) return read;
  const batch = entity === "leads" ? leadBatch(formData) : {};
  if (!batch) return { ok: false, error: "invalid" };
  const supabase = await writer();
  if (!supabase) return { ok: false, error: "denied" };
  let tenantCurrency: Promise<string | null> | undefined;
  const currency = () => (tenantCurrency ??= getTenantCurrency());
  const seen = new Set<string>();
  const rows: ImportRow[] = [];
  // One row after another: each is its own database transaction, and the order of the file is the order of the writes.
  for (const { line, values } of read.rows) {
    const label = (values?.[spec.columns[0]] ?? "").slice(0, 80);
    if (!values) {
      rows.push({ line, label, status: "invalid" });
      continue;
    }
    const all = { ...values, ...batch };
    const key = await importKey(entity, all);
    if (seen.has(key)) {
      rows.push({ line, label, status: "repeat" });
      continue;
    }
    seen.add(key);
    const outcome =
      entity === "customers" ? await importCustomer(supabase, all, key) : entity === "leads" ? await importLead(supabase, all, key) : await importSupplier(supabase, all, currency);
    rows.push({ line, label, ...outcome });
  }
  if (rows.some((r) => r.status === "saved")) refresh();
  return { ok: true, rows };
}
