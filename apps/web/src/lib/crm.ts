import "server-only";
import { cache } from "react";
import {
  CLOSED_STATUSES,
  CONVERSION_TYPES,
  currentConsents,
  ilikeAny,
  isUuid,
  monthStart,
  OPEN_STATUSES,
  OPEN_TASK_STATUSES,
  type TaskRelated,
  type TaskView,
  pageRange,
  type Priority,
  type StatusView,
} from "@/lib/crm-params";
import { getPermissionKeys, getSession, getStaff } from "@/lib/dal";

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
  "id, title, lead_status_code, assigned_user_id, priority_code, requested_service_type_code, expected_value, next_follow_up_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";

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
      "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, next_follow_up_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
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

/**
 * What a lead holds now, as RLS lets the caller see it: how a refused move tells a replay from a lead that changed, and
 * the ad click a conversion of the lead carries.
 */
export async function getLeadState(id: string) {
  const { data, error } = await (await database())
    .from("leads")
    .select("lead_status_code, assigned_user_id, closure_reason_code, attribution_click_id")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return data;
}

/**
 * Every assignment the lead has had, newest first (lead_assignments as RLS shows it to whoever may read the lead): who
 * took it, who gave it, the reason and when it ended. The names come from the tenant's staff list.
 */
export async function getLeadAssignments(leadId: string) {
  const { data, error } = await (await database())
    .from("lead_assignments")
    .select("id, assigned_user_id, assigned_by, assignment_reason, assigned_at, unassigned_at, is_current")
    .eq("lead_id", leadId)
    .order("assigned_at", { ascending: false })
    .order("id");
  if (error) fail("the assignments");
  const names = await actorNames(data.flatMap((a) => [a.assigned_user_id, a.assigned_by ?? ""]));
  return data.map((a) => ({ ...a, assignee: names.get(a.assigned_user_id) ?? null, by: a.assigned_by ? (names.get(a.assigned_by) ?? null) : null }));
}

type LeadForControls = { id: string; lead_status_code: string; assigned_user_id: string | null };

/**
 * What the lead page's work section needs: the booking readiness and assignment origin the database derives, the
 * caller's own staff id and permission keys (to choose which controls to offer), the closure reasons and the active
 * staff an assignment may name. Offering a control is a hint only; the write functions decide.
 */
export async function getLeadControls(lead: LeadForControls) {
  const supabase = await database();
  const [readiness, origin, staff, keys, codes] = await Promise.all([
    supabase.rpc("lead_booking_readiness", { p_lead_id: lead.id }).maybeSingle(),
    supabase.rpc("lead_origin", { p_lead_id: lead.id }).maybeSingle(),
    getStaff(),
    getPermissionKeys(),
    catalogCodes(["lead_closure_reason"]),
  ]);
  if (readiness.error) fail("the booking readiness");
  if (origin.error) fail("the assignment history");
  const mayAssign = keys.has("ASSIGN_LEAD");
  const mayReassign = keys.has("REASSIGN_LEAD");
  let assignees: { id: string; full_name: string; email: string | null }[] = [];
  if (mayAssign || mayReassign) {
    const { data, error } = await supabase.from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
    if (error) fail("staff");
    assignees = data;
  }
  const first = origin.data?.first_user_id ?? null;
  const names = await actorNames(first ? [first] : []);
  return {
    readiness: readiness.data,
    origin: origin.data && first ? { name: names.get(first) ?? null, at: origin.data.first_assigned_at, count: origin.data.assignment_count } : null,
    isHandler: !!staff && staff.id === lead.assigned_user_id,
    mayAssign,
    mayReassign,
    mayClose: keys.has("CLOSE_LEAD"),
    // converted_customer is the conversion's own reason, set by convert_lead; a manual closure never takes it.
    closureReasons: (codes.get("lead_closure_reason") ?? []).filter((c) => c !== "converted_customer"),
    assignees,
  };
}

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

/** What the customer forms offer: the catalog codes the database checks them against. */
export async function getCustomerFormOptions() {
  const codes = await catalogCodes(["customer_type", "preferred_contact_method_code", "contact_method_type", "channel_code"]);
  return {
    customerTypes: codes.get("customer_type") ?? [],
    preferredContacts: codes.get("preferred_contact_method_code") ?? [],
    contactTypes: codes.get("contact_method_type") ?? [],
    channels: codes.get("channel_code") ?? [],
  };
}

/**
 * Existing customers sharing a phone, email or WhatsApp number, as find_customer_duplicates matches them under RLS.
 * An unreadable answer is null, never an empty list: before a create it stops the write (the database itself refuses
 * only a second primary phone), and on Customer 360 it shows no duplicates.
 */
export async function findCustomerDuplicates(input: { phone: string | null; email: string | null; whatsapp: string | null }) {
  if (!input.phone && !input.email && !input.whatsapp) return [];
  const { data, error } = await (await database()).rpc("find_customer_duplicates", {
    p_phone: input.phone ?? undefined,
    p_email: input.email ?? undefined,
    p_whatsapp: input.whatsapp ?? undefined,
  });
  if (error) return null;
  const seen = new Set<string>();
  return data.filter((row) => !seen.has(row.customer_id) && seen.add(row.customer_id)).slice(0, 10);
}

/**
 * The replay check of the keyless customer writes (see replaySince in crm-forms.ts): the id of a row this caller wrote
 * at or after `since` with the same values, or null. It reads as the caller, so RLS bounds it like any other read.
 */
export async function findOwnRecent(
  table: "customers" | "customer_notes" | "customer_consents" | "tasks",
  since: string,
  match: Record<string, string | null>,
) {
  const staff = await getStaff();
  if (!staff) return null;
  let query = (await database()).from(table).select("id").eq("created_by", staff.id).gte("created_at", since);
  for (const [column, value] of Object.entries(match)) query = value === null ? query.is(column, null) : query.eq(column, value);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
  if (error) fail("recent writes");
  return data[0]?.id ?? null;
}

/**
 * Where a merged customer went: the target of the merge that archived `sourceId`, or null. A refused merge reads it to
 * tell a replay (already merged into the same target) from a customer that changed since the page loaded.
 */
export async function getMergeTarget(sourceId: string) {
  const { data, error } = await (await database())
    .from("customer_identity_merges")
    .select("target_customer_id")
    .eq("source_customer_id", sourceId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) return null;
  return data[0]?.target_customer_id ?? null;
}

/** The customer a new lead starts from (?customer=), as RLS lets the caller see it. */
export async function getCustomerSummary(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database()).from("customers").select("id, full_name").eq("id", id).eq("is_archived", false).maybeSingle();
  if (error) fail("the customer");
  return data;
}

const TASK_ROW =
  "id, title, description, task_type_code, task_status_code, priority_code, due_at, completed_at, related_entity_type, related_entity_id, owner_user_id, created_at, updated_at, owner:users!tasks_owner_user_id_fkey(full_name), department:departments!tasks_owner_department_id_fkey(name)";

/** The lead titles and customer names the tasks link to, as RLS lets the caller see them; a hidden record has no name. */
async function relatedNames(rows: { related_entity_type: string | null; related_entity_id: string | null }[]) {
  const ids = (type: string) => [...new Set(rows.flatMap((r) => (r.related_entity_type === type && r.related_entity_id ? [r.related_entity_id] : [])))];
  const supabase = await database();
  const [leads, customers] = await Promise.all([
    ids("lead").length ? supabase.from("leads").select("id, title").in("id", ids("lead")) : null,
    ids("customer").length ? supabase.from("customers").select("id, full_name").in("id", ids("customer")) : null,
  ]);
  if (leads?.error || customers?.error) fail("linked records");
  return new Map<string, string>([...(leads?.data ?? []).map((l) => [l.id, l.title] as const), ...(customers?.data ?? []).map((c) => [c.id, c.full_name] as const)]);
}

/**
 * The task list: "mine" is the caller's own open work, "all" every open task RLS lets the caller see (its own, its
 * department's queue or its branch, by role), "done" the latest finished ones. Soonest due first; at most 100.
 */
/** One list shows at most this many tasks; the page says so when there are more. */
const TASK_PAGE = 100;

export async function listTasks({ view }: { view: TaskView }) {
  const staff = await getStaff();
  let query = (await database()).from("tasks").select(TASK_ROW, { count: "exact" }).eq("is_archived", false);
  if (view === "done") query = query.in("task_status_code", ["completed", "cancelled"]).order("updated_at", { ascending: false });
  else {
    query = query.in("task_status_code", [...OPEN_TASK_STATUSES]);
    if (view === "mine") query = query.eq("owner_user_id", staff?.id ?? "00000000-0000-0000-0000-000000000000");
    query = query.order("due_at", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
  }
  const { data, error, count } = await query.order("id").limit(TASK_PAGE);
  if (error) fail("tasks");
  return { rows: data, total: count ?? data.length, names: await relatedNames(data) };
}

/** The tasks linked to one lead or customer, open ones first. */
export async function getTasksFor(type: TaskRelated, id: string) {
  if (!isUuid(id)) return [];
  const { data, error } = await (await database())
    .from("tasks")
    .select(TASK_ROW)
    .eq("related_entity_type", type)
    .eq("related_entity_id", id)
    .eq("is_archived", false)
    .order("completed_at", { ascending: false, nullsFirst: true })
    .order("due_at", { ascending: true, nullsFirst: false })
    .order("id")
    .limit(50);
  if (error) fail("tasks");
  return data;
}

/** The menu badge: the caller's own open tasks, counted by the database (null when it cannot say). */
export const countMyOpenTasks = cache(async () => {
  const staff = await getStaff();
  if (!staff) return null;
  const { count, error } = await (await database())
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("owner_user_id", staff.id)
    .eq("is_archived", false)
    .in("task_status_code", [...OPEN_TASK_STATUSES]);
  return error ? null : (count ?? 0);
});

/**
 * What the task forms offer, by the caller's permission keys: create (CREATE_TASK), move (COMPLETE_TASK) and hand over
 * (ASSIGN_TASK, which alone brings the staff list). Offering a control is a hint; create_task, advance_task and
 * assign_task decide.
 */
export async function getTaskOptions() {
  const [codes, keys, staff] = await Promise.all([catalogCodes(["task_type_code", "priority_code"]), getPermissionKeys(), getStaff()]);
  const mayAssign = keys.has("ASSIGN_TASK");
  let assignees: { id: string; full_name: string; email: string | null }[] = [];
  if (mayAssign) {
    const { data, error } = await (await database()).from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
    if (error) fail("staff");
    assignees = data;
  }
  return {
    types: codes.get("task_type_code") ?? [],
    priorities: codes.get("priority_code") ?? [],
    mayCreate: keys.has("CREATE_TASK"),
    mayMove: keys.has("COMPLETE_TASK"),
    mayAssign,
    staffId: staff?.id ?? null,
    assignees,
  };
}

/** What a task holds now, as RLS lets the caller see it: how a refused move or hand-over tells a replay from a change. */
export async function getTaskState(id: string) {
  const { data, error } = await (await database()).from("tasks").select("task_status_code, owner_user_id").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

export type TaskRow = Awaited<ReturnType<typeof getTasksFor>>[number];
export type TaskOptions = Awaited<ReturnType<typeof getTaskOptions>>;

export type LeadRow = Awaited<ReturnType<typeof listLeads>>["rows"][number];
export type TimelineEvent = NonNullable<Awaited<ReturnType<typeof getLead>>>["timeline"][number];

/**
 * The workspace's four figures, read through the reporting views as the signed-in user: lead_performance and
 * my_sales_performance are security_invoker, so RLS decides which leads and sales are counted. Sales are summed per
 * currency, never mixed.
 */
export async function getWorkspaceKpis() {
  const supabase = await database();
  const [staff, currency] = await Promise.all([getStaff(), getTenantCurrency()]);
  const [leads, sales] = await Promise.all([
    supabase.from("lead_performance").select("lead_status_code, owner_user_id, lead_count, expected_value_total"),
    supabase.from("my_sales_performance").select("currency_code, selling_amount").gte("sold_at", monthStart(new Date()).toISOString()),
  ]);
  if (leads.error) fail("lead figures");
  if (sales.error) fail("sales figures");
  const open: readonly string[] = OPEN_STATUSES;
  let openLeads = 0;
  let mine = 0;
  let pipeline = 0;
  let won = 0;
  let lost = 0;
  for (const row of leads.data ?? []) {
    const n = Number(row.lead_count);
    if (open.includes(row.lead_status_code)) {
      openLeads += n;
      if (staff && row.owner_user_id === staff.id) mine += n;
      pipeline += Number(row.expected_value_total);
    } else if (row.lead_status_code === "won" || row.lead_status_code === "converted") won += n;
    else if (row.lead_status_code === "lost") lost += n;
  }
  const perCurrency = new Map<string, number>();
  for (const row of sales.data ?? []) {
    const code = row.currency_code ?? currency ?? "";
    perCurrency.set(code, (perCurrency.get(code) ?? 0) + Number(row.selling_amount));
  }
  return {
    currency,
    openLeads,
    mine,
    pipeline,
    won,
    closed: won + lost,
    sales: [...perCurrency].map(([code, amount]) => ({ code, amount })).sort((a, b) => b.amount - a.amount),
    salesCount: sales.data?.length ?? 0,
  };
}

export type WorkspaceKpis = Awaited<ReturnType<typeof getWorkspaceKpis>>;

/*
 * FE-4c: the Google Ads call-quality loop. Campaigns are readable only with VIEW_MARKETING_DASHBOARD (their RLS);
 * conversions are written by record_offline_conversion (MANAGE_MARKETING_CAMPAIGN). The conversion reads below name
 * their columns and never select the customer identity snapshot the row also holds (customer id, email, phone): the
 * marketing screens need the quality signal, not the person. Nothing here sends anything to an ad platform.
 */

/**
 * The replay check of the marketing writes, whose tables carry no created_by: the entity of an event this caller
 * recorded at or after `since` with the same payload, or null. Events RLS lets every caller read their own events.
 */
export async function findOwnRecentEvent(type: "marketing_campaign_created" | "offline_conversion_created", since: string, payload: Record<string, string | null>) {
  const staff = await getStaff();
  if (!staff) return null;
  const { data, error } = await (await database())
    .from("events")
    .select("entity_id")
    .eq("event_type_code", type)
    .eq("actor_user_id", staff.id)
    .gte("created_at", since)
    .contains("payload", payload)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) fail("recent writes");
  return data[0]?.entity_id ?? null;
}

const CAMPAIGN_ROW = "id, campaign_name, platform_code, external_campaign_id, status_code, started_at, ended_at";
const CONVERSION_ROW =
  "id, conversion_event_type_code, conversion_value, currency_code, conversion_at, lead_id, attribution_click_id, campaign:marketing_campaigns!offline_conversions_marketing_campaign_id_fkey(campaign_name), lead:leads!offline_conversions_lead_id_fkey(title), deliveries:offline_conversion_deliveries!offline_conversion_deliveries_offline_conversion_id_fkey(delivery_status_code, attempt_number)";

/** Campaigns as the caller may see them, newest first; RLS returns none without VIEW_MARKETING_DASHBOARD. */
export async function listCampaigns() {
  const { data, error } = await (await database()).from("marketing_campaigns").select(CAMPAIGN_ROW).order("created_at", { ascending: false }).limit(100);
  if (error) fail("campaigns");
  return data;
}

/** What a campaign holds now: how a refused move tells a replay from a campaign that changed. */
export async function getCampaignState(id: string) {
  const { data, error } = await (await database()).from("marketing_campaigns").select("status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/** Recent conversions, or one lead's, each with its latest delivery attempt (none yet means not sent). */
export async function listConversions(leadId?: string) {
  let query = (await database()).from("offline_conversions").select(CONVERSION_ROW);
  if (leadId) query = query.eq("lead_id", leadId);
  const { data, error } = await query.order("conversion_at", { ascending: false }).limit(50);
  if (error) fail("conversions");
  return data.map(({ deliveries, ...row }) => ({
    ...row,
    delivery: [...deliveries].sort((a, b) => b.attempt_number - a.attempt_number)[0]?.delivery_status_code ?? null,
  }));
}

/** What the marketing screens offer: the codes, the company currency, the campaigns to attach, and the two permissions. */
export async function getMarketingOptions() {
  const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["platform_code", "offline_conversion_event_type"]), getTenantCurrency()]);
  const mayView = keys.has("VIEW_MARKETING_DASHBOARD");
  const offered = codes.get("offline_conversion_event_type") ?? [];
  return {
    mayView,
    mayManage: keys.has("MANAGE_MARKETING_CAMPAIGN"),
    currency,
    platforms: codes.get("platform_code") ?? [],
    conversionTypes: CONVERSION_TYPES.filter((code) => offered.includes(code)),
    campaigns: mayView ? (await listCampaigns()).filter((c) => c.status_code !== "archived") : [],
  };
}
