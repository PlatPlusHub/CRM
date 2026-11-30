import "server-only";
import { cache } from "react";
import {
  CLOSED_STATUSES,
  currentConsents,
  ilikeAny,
  isUuid,
  OPEN_STATUSES,
  pageRange,
  type Priority,
  type StatusView,
} from "@/lib/crm-params";
import { getSession } from "@/lib/dal";

/**
 * CRM reads for FE-2. Like dal.ts, every read runs as the signed-in user: RLS, customer_credit's may_view and the
 * timeline functions decide what comes back, and the pages only show it. Nothing here writes: the FE-3 writes live in
 * app/actions/crm.ts. The form options below are reads too; they offer choices, and the database still decides.
 */

async function database() {
  const session = await getSession();
  if (!session) throw new Error("No session");
  return session.supabase;
}

function fail(what: string): never {
  throw new Error(`Could not read ${what}`);
}

/** PostgREST answers a page past the end with PGRST103; that is an empty page, not a failure. */
const pastEnd = (error: { code?: string } | null) => error?.code === "PGRST103";

const LEAD_ROW =
  "id, title, lead_status_code, priority_code, requested_service_type_code, expected_value, next_follow_up_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";

export const getTenantCurrency = cache(async () => {
  const { data, error } = await (await database()).from("tenants").select("default_currency_code").maybeSingle();
  if (error) fail("the company");
  return data?.default_currency_code ?? null;
});

export async function listCustomers({ q, page }: { q: string; page: number }) {
  const supabase = await database();
  const { from, to } = pageRange(page);
  let query = supabase
    .from("customers")
    .select("id, full_name, customer_type_code, primary_phone, primary_email, last_interaction_at", { count: "exact" })
    .eq("is_archived", false);
  if (q) query = query.or(ilikeAny(["full_name", "primary_phone", "primary_email"], q));
  const { data, count, error } = await query.order("full_name").order("id").range(from, to);
  if (error && !pastEnd(error)) fail("customers");
  return { rows: data ?? [], total: count ?? 0 };
}

/** Names for the actor ids a timeline carries; users are readable across the tenant. */
async function actorNames(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map<string, string>();
  const { data, error } = await (await database()).from("users").select("id, full_name").in("id", unique);
  if (error) fail("staff names");
  return new Map(data.map((u) => [u.id, u.full_name]));
}

export const getCustomer360 = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, full_name, customer_type_code, primary_phone, primary_email, preferred_contact_method_code, marketing_opt_in, last_interaction_at, created_at")
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the customer");
  if (!customer) return null;
  const [contacts, consents, notes, leads, credit, timeline] = await Promise.all([
    supabase
      .from("customer_contact_methods")
      .select("id, contact_method_type_code, value, is_primary, is_verified")
      .eq("customer_id", id)
      .order("is_primary", { ascending: false })
      .order("created_at"),
    supabase.from("customer_consents").select("purpose_code, channel_code, consent_status_code, created_at, seq").eq("customer_id", id),
    supabase
      .from("customer_notes")
      .select("id, note_text, is_pinned, is_confidential, created_at, author:users!customer_notes_created_by_fkey(full_name)")
      .eq("customer_id", id)
      .eq("is_archived", false)
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("leads").select(LEAD_ROW).eq("customer_id", id).eq("is_archived", false).order("created_at", { ascending: false }),
    supabase.rpc("customer_credit", { p_customer_id: id }).maybeSingle(),
    supabase.rpc("customer_timeline", { p_customer_id: id }),
  ]);
  if (contacts.error) fail("contact methods");
  if (consents.error) fail("consents");
  if (notes.error) fail("notes");
  if (leads.error) fail("leads");
  if (credit.error) fail("credit");
  if (timeline.error) fail("the timeline");
  const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
  return {
    customer,
    contacts: contacts.data,
    consents: currentConsents(consents.data),
    notes: notes.data,
    leads: leads.data,
    credit: credit.data,
    timeline: events,
    actors: await actorNames(events.map((e) => e.actor_user_id)),
  };
});

export async function listLeads({ status, priority, page }: { status: StatusView; priority: Priority | null; page: number }) {
  const supabase = await database();
  const { from, to } = pageRange(page);
  let query = supabase.from("leads").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
  if (status === "open") query = query.in("lead_status_code", [...OPEN_STATUSES]);
  else if (status === "closed") query = query.in("lead_status_code", [...CLOSED_STATUSES]);
  else if (status !== "all") query = query.eq("lead_status_code", status);
  if (priority) query = query.eq("priority_code", priority);
  const { data, count, error } = await query
    .order("next_follow_up_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
  if (error && !pastEnd(error)) fail("leads");
  return { rows: data ?? [], total: count ?? 0 };
}

export const getLead = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: lead, error } = await supabase
    .from("leads")
    .select(
      "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, expected_value, next_follow_up_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
    )
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the lead");
  if (!lead) return null;
  const [interactions, timeline] = await Promise.all([
    supabase
      .from("lead_interactions")
      .select("id, interaction_type_code, interaction_at, summary, user:users!lead_interactions_user_id_fkey(full_name)")
      .eq("lead_id", id)
      .order("interaction_at", { ascending: false }),
    supabase.rpc("lead_timeline", { p_lead_id: id }),
  ]);
  if (interactions.error) fail("interactions");
  if (timeline.error) fail("the timeline");
  const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
  return { lead, interactions: interactions.data, timeline: events, actors: await actorNames(events.map((e) => e.actor_user_id)) };
});

/** Active catalog codes of the given types in catalog order, each code once (a tenant row and a shared row may share a code). */
async function catalogCodes(types: string[]) {
  const { data, error } = await (await database())
    .from("catalog_values")
    .select("catalog_type_code, code, tenant_id, sort_order")
    .in("catalog_type_code", types)
    .eq("is_active", true)
    .order("sort_order")
    .order("code");
  if (error) fail("the catalog");
  const byType = new Map<string, string[]>(types.map((t) => [t, []]));
  for (const row of data) {
    const codes = byType.get(row.catalog_type_code);
    if (codes && !codes.includes(row.code)) codes.push(row.code);
  }
  return byType;
}

/** What the new-lead form offers: the catalog codes, the active departments with their branch, and the caller's own placement. */
export async function getLeadFormOptions() {
  const supabase = await database();
  const [codes, departments, placement] = await Promise.all([
    catalogCodes(["lead_source", "service_type", "priority_code"]),
    supabase
      .from("departments")
      .select("id, name, branch:branches!departments_branch_id_fkey(id, name, is_active)")
      .eq("is_active", true)
      .order("name"),
    supabase.rpc("current_placement").maybeSingle(),
  ]);
  if (departments.error) fail("departments");
  if (placement.error) fail("your placement");
  const places = departments.data
    .flatMap((d) => (d.branch?.is_active ? [{ value: `${d.branch.id}|${d.id}`, branch: d.branch.name, department: d.name }] : []))
    .sort((a, b) => a.branch.localeCompare(b.branch) || a.department.localeCompare(b.department));
  const own = placement.data ? `${placement.data.branch_id}|${placement.data.department_id}` : null;
  return {
    leadSources: codes.get("lead_source") ?? [],
    serviceTypes: codes.get("service_type") ?? [],
    priorities: codes.get("priority_code") ?? [],
    places,
    defaultPlace: places.some((p) => p.value === own) ? own : null,
  };
}

export async function getInteractionTypes() {
  return (await catalogCodes(["lead_interaction_type"])).get("lead_interaction_type") ?? [];
}

/** The customer a new lead starts from (?customer=), as RLS lets the caller see it. */
export async function getCustomerSummary(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database()).from("customers").select("id, full_name").eq("id", id).eq("is_archived", false).maybeSingle();
  if (error) fail("the customer");
  return data;
}

export type LeadRow = Awaited<ReturnType<typeof listLeads>>["rows"][number];
export type TimelineEvent = NonNullable<Awaited<ReturnType<typeof getLead>>>["timeline"][number];
