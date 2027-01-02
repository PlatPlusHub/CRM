import "server-only";
import { cache } from "react";
import { type Entry, type FieldChange, fieldChanges, isRecordKind, type LogFilter, RECORD_KINDS, type RecordKind, showsFields } from "./activity";
import { countryList } from "./countries";
import type { Database as Schema } from "./database.types";
import { type Feature, type FeatureGroup, OTHER_GROUP } from "./features";
import { COMPANY_LISTS, type CompanyList, isCompanyList, orderedCodes } from "./labels";
import { DETAIL_CATALOGS, DETAIL_KINDS, DETAIL_TABLES, type DetailCatalog, type ServiceDetail, SERVICE_DETAILS } from "./service-details";
import {
  BOOKING_MOVE_PERMISSION,
  BOOKING_STATUSES,
  type BookingStatus,
  type ComplaintStatus,
  type ConversationStatus,
  CLOSED_STATUSES,
  CONVERSION_TYPES,
  currentConsents,
  type DocumentTarget,
  type DocumentView,
  ilikeAny,
  type InvoiceStatus,
  isUuid,
  PAYABLE_INVOICE_STATUSES,
  debtTotals,
  monthStart,
  OPEN_STATUSES,
  type MarginGroup,
  COLLECT_TASK,
  OPEN_TASK_STATUSES,
  type TaskRelated,
  type TaskView,
  pageRange,
  type Priority,
  type QuotationStatus,
  type RefundStatus,
  type ServiceRequestStatus,
  type SortOf,
  type StatusView,
  type SupplierType,
  TYPES_BY_TARGET,
  monthNames,
  zonedDay,
} from "@/lib/crm-params";
import { dailySeries, totalsBy, utcDays } from "@/lib/charts";
import {
  type BookingInput,
  type BookingItemInput,
  type CaseInput,
  type PassengerInput,
  priceMoved,
  priceSeen,
  REMINDER_KINDS,
  refundHeld,
} from "@/lib/crm-forms";
import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "@/lib/rows";
import { getHeldKeys, getPermissionKeys, getSession, getStaff } from "@/lib/dal";
import { coversKey, managesMember, managesRole, managesUnit, reaches } from "@/lib/reach";
import { customerPhones } from "@/lib/whatsapp";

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

/** A read failed: the page shows its error boundary, and the server log keeps the database's answer as the cause (the
 * client sees only a digest), so a failure under load can be told from a defect. */
function fail(what: string, cause?: unknown): never {
  throw new Error(`Could not read ${what}`, { cause });
}

/** PostgREST answers a page past the end with PGRST103; that is an empty page, not a failure. */
const pastEnd = (error: { code?: string } | null) => error?.code === "PGRST103";

/** A page of a list, or all of it for its CSV file. */
type ListPage = number | "all";

/** One page of a list with its full count, or every row. `read` sets the range of a query already ordered by a unique key. */
async function listed<T>(what: string, page: ListPage, read: Parameters<typeof everyRow<T>>[1]) {
  if (page === "all") {
    const rows = await everyRow(what, read);
    return { rows, total: rows.length };
  }
  const { from, to } = pageRange(page);
  const { data, count, error } = await read(from, to);
  if (error && !pastEnd(error)) fail(what, error);
  return { rows: data ?? [], total: count ?? 0 };
}

const LEAD_ROW =
  "id, title, lead_status_code, assigned_user_id, priority_code, requested_service_type_code, expected_value, follow_up_due_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";

export const getTenantCurrency = cache(async () => {
  const { data, error } = await (await database()).from("tenants").select("default_currency_code").maybeSingle();
  if (error) fail("the company", error);
  return data?.default_currency_code ?? null;
});

/** The company as its own settings show it: its name, legal name, phone and email. */
export const getCompanyDetails = cache(async () => {
  const { data, error } = await (await database()).from("tenants").select("name, legal_name, primary_phone, primary_email").maybeSingle();
  if (error) fail("the company", error);
  return { name: data?.name ?? "", legalName: data?.legal_name ?? "", phone: data?.primary_phone ?? "", email: data?.primary_email ?? "" };
});

/** What customerPhones() reads, for a customer inside another row. */
const PHONES = "primary_phone, contacts:customer_contact_methods(contact_method_type_code, value, is_primary)" as const;

const CUSTOMER_MATCH = ["full_name", "primary_phone", "primary_email"] as const;

/** Customers by name (or last contact, or newest), optionally those whose name, phone or email holds `q`. */
export async function listCustomers({ q, page, sort = "name", branch }: { q: string; page: ListPage; sort?: SortOf<"customers">; branch?: string }) {
  const supabase = await database();
  let query = supabase
    .from("customers")
    .select("id, full_name, customer_type_code, primary_phone, primary_email, last_interaction_at", { count: "exact" })
    .eq("is_archived", false);
  if (branch) query = query.eq("branch_id", branch);
  if (q) query = query.or(ilikeAny(CUSTOMER_MATCH, q));
  if (sort === "recent") query = query.order("last_interaction_at", { ascending: false, nullsFirst: false }).order("full_name");
  else if (sort === "newest") query = query.order("created_at", { ascending: false });
  else query = query.order("full_name");
  const ordered = query.order("id");
  return listed("customers", page, (from, to) => ordered.range(from, to));
}

/**
 * A quotation or booking is also found by its customer: the ids of up to 50 customers the caller sees whose name,
 * phone or email holds `q`, as an `or` clause (none when nothing matches). The ids are the database's own uuids.
 */
async function customerClause(q: string) {
  const { data, error } = await (await database()).from("customers").select("id").eq("is_archived", false).or(ilikeAny(CUSTOMER_MATCH, q)).limit(50);
  if (error) fail("customers", error);
  return data.length ? `,customer_id.in.(${data.map((c) => c.id).join(",")})` : "";
}

/** Names for the actor ids a timeline carries; users are readable across the tenant. */
async function actorNames(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map<string, string>();
  const { data, error } = await (await database()).from("users").select("id, full_name").in("id", unique);
  if (error) fail("staff names", error);
  return new Map(data.map((u) => [u.id, u.full_name]));
}

export const getCustomer360 = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, full_name, customer_type_code, primary_phone, primary_email, preferred_contact_method_code, marketing_opt_in, last_interaction_at, created_at, branch_id, branch:branches!customers_branch_id_fkey(name)")
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the customer", error);
  if (!customer) return null;
  const [contacts, consents, notes, leads, credit, timeline, tags] = await Promise.all([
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
    supabase.from("leads_with_follow_up").select(LEAD_ROW).eq("customer_id", id).eq("is_archived", false).order("created_at", { ascending: false }),
    supabase.rpc("customer_credit", { p_customer_id: id }).maybeSingle(),
    supabase.rpc("customer_timeline", { p_customer_id: id }),
    supabase.from("customer_tags").select("tag_code").eq("customer_id", id).eq("is_active", true),
  ]);
  if (tags.error) fail("the tags", tags.error);
  if (contacts.error) fail("contact methods", contacts.error);
  if (consents.error) fail("consents", consents.error);
  if (notes.error) fail("notes", notes.error);
  if (leads.error) fail("leads", leads.error);
  if (credit.error) fail("credit", credit.error);
  if (timeline.error) fail("the timeline", timeline.error);
  const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
  return {
    customer,
    contacts: contacts.data,
    consents: currentConsents(consents.data),
    notes: notes.data,
    leads: leads.data,
    credit: credit.data,
    tags: tags.data.map((row) => row.tag_code),
    timeline: events,
    actors: await actorNames(events.map((e) => e.actor_user_id)),
  };
});

/**
 * What the customer owes against the credit limit, or null when the caller may not read it: the database refuses a
 * customer outside the caller's branches (42501), and a booking of such a customer is still theirs to open.
 */
export const getCustomerCredit = cache(async (customerId: string) => {
  const supabase = await database();
  const { data, error } = await supabase.rpc("customer_credit", { p_customer_id: customerId }).maybeSingle();
  if (error?.code === "42501") return null;
  if (error) fail("credit", error);
  return data?.may_view ? data : null;
});

export async function listLeads({
  status,
  priority,
  page,
  q = "",
  sort = "follow_up",
  branch,
}: {
  status: StatusView;
  priority: Priority | null;
  page: ListPage;
  q?: string;
  sort?: SortOf<"leads">;
  branch?: string;
}) {
  const supabase = await database();
  let query = supabase.from("leads_with_follow_up").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
  if (status === "open") query = query.in("lead_status_code", [...OPEN_STATUSES]);
  else if (status === "closed") query = query.in("lead_status_code", [...CLOSED_STATUSES]);
  else if (status !== "all") query = query.eq("lead_status_code", status);
  if (priority) query = query.eq("priority_code", priority);
  if (branch) query = query.eq("branch_id", branch);
  if (q) query = query.or(ilikeAny(["title", "customer_name_snapshot", "customer_phone_snapshot"], q));
  if (sort === "value") query = query.order("expected_value", { ascending: false, nullsFirst: false });
  else if (sort === "follow_up") query = query.order("follow_up_due_at", { ascending: true, nullsFirst: false });
  const ordered = query.order("created_at", { ascending: false }).order("id");
  return listed("leads", page, (from, to) => ordered.range(from, to));
}

export const getLead = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: lead, error } = await supabase
    .from("leads_with_follow_up")
    .select(
      `id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, follow_up_due_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, ${PHONES}), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)`,
    )
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the lead", error);
  if (!lead) return null;
  const [interactions, timeline, tags, tagCodes] = await Promise.all([
    supabase
      .from("lead_interactions")
      .select("id, interaction_type_code, interaction_at, summary, user:users!lead_interactions_user_id_fkey(full_name)")
      .eq("lead_id", id)
      .order("interaction_at", { ascending: false }),
    supabase.rpc("lead_timeline", { p_lead_id: id }),
    supabase.from("lead_tags").select("tag_code").eq("lead_id", id).eq("is_active", true),
    catalogCodes(["record_tag"]),
  ]);
  if (tags.error) fail("the tags", tags.error);
  if (interactions.error) fail("interactions", interactions.error);
  if (timeline.error) fail("the timeline", timeline.error);
  const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
  return {
    lead,
    interactions: interactions.data,
    timeline: events,
    actors: await actorNames(events.map((e) => e.actor_user_id)),
    tags: tags.data.map((row) => row.tag_code),
    tagCodes: tagCodes.get("record_tag") ?? [],
  };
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
  if (error) fail("the assignments", error);
  const names = await actorNames(data.flatMap((a) => [a.assigned_user_id, a.assigned_by ?? ""]));
  return data.map((a) => ({ ...a, assignee: names.get(a.assigned_user_id) ?? null, by: a.assigned_by ? (names.get(a.assigned_by) ?? null) : null }));
}

type LeadForControls = { id: string; lead_status_code: string; assigned_user_id: string | null };

/** The active people a lead may be handed to. */
export async function getLeadAssignees() {
  const { data, error } = await (await database()).from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
  if (error) fail("staff", error);
  return data;
}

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
  if (readiness.error) fail("the booking readiness", readiness.error);
  if (origin.error) fail("the assignment history", origin.error);
  const mayAssign = keys.has("ASSIGN_LEAD");
  const mayReassign = keys.has("REASSIGN_LEAD");
  const assignees = mayAssign || mayReassign ? await getLeadAssignees() : [];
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

/** Active catalog codes of the given types in the company's order, each once: a company's own row speaks for the built-in one. */
async function catalogCodes(types: string[]) {
  const supabase = await database();
  const rows = await everyRow(
    "the catalog",
    (from, to) => supabase.from("catalog_values").select("catalog_type_code, code, tenant_id, sort_order, is_active", { count: "exact" }).in("catalog_type_code", types).order("id").range(from, to),
    Infinity,
  );
  return orderedCodes(rows, types);
}

/** The active branch and department pairs a record can be placed in, and the caller's own when it is one of them. */
async function placeOptions() {
  const supabase = await database();
  const [departments, placement] = await Promise.all([
    supabase
      .from("departments")
      .select("id, name, branch:branches!departments_branch_id_fkey(id, name, is_active)")
      .eq("is_active", true)
      .order("name"),
    supabase.rpc("current_placement").maybeSingle(),
  ]);
  if (departments.error) fail("departments", departments.error);
  if (placement.error) fail("your placement", placement.error);
  const places = departments.data
    .flatMap((d) => (d.branch?.is_active ? [{ value: `${d.branch.id}|${d.id}`, branch: d.branch.name, department: d.name }] : []))
    .sort((a, b) => a.branch.localeCompare(b.branch) || a.department.localeCompare(b.department));
  const own = placement.data ? `${placement.data.branch_id}|${placement.data.department_id}` : null;
  return { places, defaultPlace: places.some((p) => p.value === own) ? own : null };
}

/** What the new-lead form offers: the catalog codes, the places above and the caller's own, and whether they may create one. */
export async function getLeadFormOptions() {
  const [keys, codes, place] = await Promise.all([getPermissionKeys(), catalogCodes(["lead_source", "service_type", "priority_code"]), placeOptions()]);
  return {
    mayCreate: keys.has("CREATE_LEAD") && place.places.length > 0,
    leadSources: codes.get("lead_source") ?? [],
    serviceTypes: codes.get("service_type") ?? [],
    priorities: codes.get("priority_code") ?? [],
    ...place,
  };
}

export async function getInteractionTypes() {
  return (await catalogCodes(["lead_interaction_type"])).get("lead_interaction_type") ?? [];
}

/** What the customer forms offer: the catalog codes the database checks them against. */
export async function getCustomerFormOptions() {
  const codes = await catalogCodes(["customer_type", "preferred_contact_method_code", "contact_method_type", "channel_code", "record_tag"]);
  return {
    customerTypes: codes.get("customer_type") ?? [],
    preferredContacts: codes.get("preferred_contact_method_code") ?? [],
    contactTypes: codes.get("contact_method_type") ?? [],
    channels: codes.get("channel_code") ?? [],
    tags: codes.get("record_tag") ?? [],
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
  if (error) fail("the customer", error);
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
  if (leads?.error || customers?.error) fail("linked records", leads?.error || customers?.error);
  return new Map<string, string>([...(leads?.data ?? []).map((l) => [l.id, l.title] as const), ...(customers?.data ?? []).map((c) => [c.id, c.full_name] as const)]);
}

/**
 * The task list: "mine" is the caller's own open work, "all" every open task RLS lets the caller see (its own, its
 * department's queue or its branch, by role), "done" the latest finished ones. Soonest due first; at most 100.
 */
/** One list shows at most this many tasks; the page says so when there are more. */
const TASK_PAGE = 100;

export async function listTasks({ view, branch }: { view: TaskView; branch?: string }) {
  const staff = await getStaff();
  let query = (await database()).from("tasks").select(TASK_ROW, { count: "exact" }).eq("is_archived", false);
  if (branch) query = query.eq("owner_branch_id", branch);
  if (view === "done") query = query.in("task_status_code", ["completed", "cancelled"]).order("updated_at", { ascending: false });
  else {
    query = query.in("task_status_code", [...OPEN_TASK_STATUSES]);
    if (view === "mine") query = query.eq("owner_user_id", staff?.id ?? "00000000-0000-0000-0000-000000000000");
    query = query.order("due_at", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
  }
  const { data, error, count } = await query.order("id").limit(TASK_PAGE);
  if (error) fail("tasks", error);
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
  if (error) fail("tasks", error);
  return data;
}

/** The caller's unread notifications; RLS (scope_isolation) already limits the table to the caller's own rows in their company. */
export const countMyUnreadNotifications = cache(async () => {
  const staff = await getStaff();
  if (!staff) return null;
  const { count, error } = await (await database())
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("target_user_id", staff.id)
    .eq("is_read", false);
  return error ? null : (count ?? 0);
});

/**
 * The caller's notifications, newest first, one page at a time. Staff read their own and may change is_read and read_at
 * alone (202607056100); markNotificationsRead writes those two columns, every other column stays the database's.
 */
export async function listMyNotifications({ page, unread }: { page: number; unread: boolean }) {
  const staff = await getStaff();
  if (!staff) return { rows: [], total: 0 };
  const { from, to } = pageRange(page);
  let query = (await database())
    .from("notifications")
    .select("id, notification_type_code, title, body, related_entity_type, related_entity_id, is_read, created_at", { count: "exact" })
    .eq("target_user_id", staff.id);
  if (unread) query = query.eq("is_read", false);
  const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, to);
  if (error) fail("notifications", error);
  return { rows: data, total: count ?? 0 };
}

/** One kind on the calendar shows at most this many entries in a month; the page says so when a kind reaches it. */
const CALENDAR_LIMIT = 300;
/** Bookings that will not travel: they stay off the calendar. */
const NOT_TRAVELLING = ["cancelled", "void", "refunded"] as const;

/**
 * The month's dated work, as RLS lets the caller see it: open tasks by due time, live bookings by departure and return
 * date, active documents by their expiry date. Read only; each kind is ordered by its date and bounded by CALENDAR_LIMIT.
 */
export async function listCalendar({ from, to, firstDate, lastDate }: { from: string; to: string; firstDate: string; lastDate: string }) {
  const supabase = await database();
  const inMonth = (column: string) => `and(${column}.gte.${firstDate},${column}.lte.${lastDate})`;
  const [tasks, bookings, documents] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_at, priority_code, task_status_code, related_entity_type, related_entity_id")
      .eq("is_archived", false)
      .in("task_status_code", [...OPEN_TASK_STATUSES])
      .gte("due_at", from)
      .lt("due_at", to)
      .order("due_at")
      .order("id")
      .limit(CALENDAR_LIMIT),
    supabase
      .from("bookings")
      .select("id, booking_reference, title, booking_status_code, travel_start_date, travel_end_date")
      .eq("is_archived", false)
      .not("booking_status_code", "in", `(${NOT_TRAVELLING.join(",")})`)
      .or(`${inMonth("travel_start_date")},${inMonth("travel_end_date")}`)
      .order("travel_start_date")
      .order("id")
      .limit(CALENDAR_LIMIT),
    supabase
      .from("documents")
      .select("id, title, document_type_code, expires_at")
      .eq("is_archived", false)
      .not("current_version_id", "is", null)
      // Expiry is kept as the end of its UTC day (parseDocumentForm), so its date is the UTC date.
      .gte("expires_at", `${firstDate}T00:00:00Z`)
      .lte("expires_at", `${lastDate}T23:59:59.999Z`)
      .order("expires_at")
      .order("id")
      .limit(CALENDAR_LIMIT),
  ]);
  if (tasks.error) fail("calendar tasks", tasks.error);
  if (bookings.error) fail("calendar bookings", bookings.error);
  if (documents.error) fail("calendar documents", documents.error);
  const full = [tasks.data, bookings.data, documents.data].some((rows) => rows.length === CALENDAR_LIMIT);
  return { tasks: tasks.data, bookings: bookings.data, documents: documents.data, full };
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
 * Who a task may go to. A task takes its owner's branch and department (create_task needs both, from an open-ended
 * primary placement) and the tasks policy then asks that the caller reaches them: everyone with VIEW_ALL_BRANCHES, the
 * caller's own branches with VIEW_BRANCH_DATA, else the caller's own departments. Anyone else would only be refused.
 */
async function taskOwners(keys: ReadonlySet<string>, staffId: string) {
  const supabase = await database();
  const now = new Date().toISOString();
  const current = `ends_at.is.null,ends_at.gt.${now}`;
  const [placed, placements, roles] = await Promise.all([
    supabase
      .from("user_branch_assignments")
      .select("branch_id, department_id, user:users!user_branch_assignments_user_id_fkey!inner(id, full_name, email)")
      .eq("is_primary", true)
      .is("ends_at", null)
      .not("department_id", "is", null)
      .eq("user.is_active", true),
    supabase.from("user_branch_assignments").select("branch_id, department_id").eq("user_id", staffId).lte("starts_at", now).or(current),
    supabase.from("user_role_assignments").select("branch_id, department_id").eq("user_id", staffId).eq("is_active", true).lte("starts_at", now).or(current),
  ]);
  if (placed.error || placements.error || roles.error) fail("staff", placed.error || placements.error || roles.error);
  const mine = [...placements.data, ...roles.data];
  const owners = placed.data.filter(
    (p) =>
      keys.has("VIEW_ALL_BRANCHES") ||
      (mine.some((m) => m.branch_id === p.branch_id) && (keys.has("VIEW_BRANCH_DATA") || mine.some((m) => m.department_id === p.department_id))),
  );
  const people = new Map(owners.map((p) => [p.user.id, p.user]));
  return [...people.values()].sort((a, b) => a.full_name.localeCompare(b.full_name) || (a.email ?? "").localeCompare(b.email ?? ""));
}

/**
 * What the task forms offer, by the caller's permission keys: create (CREATE_TASK), move (COMPLETE_TASK) and hand over
 * (ASSIGN_TASK, which alone brings the staff list). Offering a control is a hint; create_task, advance_task and
 * assign_task decide.
 */
export async function getTaskOptions() {
  const [codes, keys, staff] = await Promise.all([catalogCodes(["task_type_code", "priority_code"]), getPermissionKeys(), getStaff()]);
  const mayAssign = keys.has("ASSIGN_TASK");
  return {
    types: codes.get("task_type_code") ?? [],
    priorities: codes.get("priority_code") ?? [],
    mayCreate: keys.has("CREATE_TASK"),
    mayMove: keys.has("COMPLETE_TASK"),
    mayAssign,
    staffId: staff?.id ?? null,
    assignees: mayAssign && staff ? await taskOwners(keys, staff.id) : [],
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

/** Days the bookings chart covers. */
export const CHART_DAYS = 30;

/**
 * The workspace's figures in one call (SPEC-354 G11): workspace_dashboard is security_invoker, so RLS decides which
 * leads, sales and bookings are counted exactly as it did for the four reporting reads it replaces. One row per figure:
 * `lead` per status (count, the caller's count, expected value), `sale` per currency (the caller's items since the
 * month start, my_sales_performance's filter), `booking` per status and `activity` per UTC day. The client keeps its own
 * month start (business zone) and chart days and passes them. Cached per request: the KPI cards and the booking charts
 * share the one read. With a branch chosen in the top bar, branchRows answers in place of all but the caller's own sales.
 */
const dashboardRows = cache(async (branch?: string) => {
  const now = new Date();
  const days = utcDays(now, CHART_DAYS);
  const { data, error } = await (await database()).rpc("workspace_dashboard", {
    p_sales_since: monthStart(now).toISOString(),
    p_activity_since: days[0],
  });
  if (error) fail("the workspace figures", error);
  const rows: DashboardRow[] = branch ? [...data.filter((r) => r.section === "sale"), ...(await branchRows(branch, days[0]))] : data;
  return { days, of: (section: DashboardRow["section"]) => rows.filter((r) => r.section === section) };
});

type DashboardRow = { section: string; code: string; day: string | null; item_count: number; mine_count: number; amount: number };

/**
 * One branch's lead, booking and activity rows, shaped as workspace_dashboard's. The booking figures come from the
 * reporting views, which group by owner too, so a status or a day has several rows: the readers add them up. Open leads
 * are read whole for their value (everyRow refuses past its cap rather than show a part); closed ones are only counted.
 */
async function branchRows(branch: string, since: string): Promise<DashboardRow[]> {
  const supabase = await database();
  const closed = async (code: string, codes: readonly string[]) => {
    const { count, error } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("branch_id", branch).in("lead_status_code", codes);
    if (error) fail("the branch's closed leads", error);
    return { section: "lead", code, day: null, item_count: count ?? 0, mine_count: 0, amount: 0 };
  };
  const [staff, open, won, lost, bookings, activity] = await Promise.all([
    getStaff(),
    everyRow("the branch's open leads", (from, to) =>
      supabase.from("leads").select("lead_status_code, owner_user_id, expected_value", { count: "exact" }).eq("branch_id", branch).in("lead_status_code", OPEN_STATUSES).order("id").range(from, to),
    ),
    closed("won", ["won", "converted"]),
    closed("lost", ["lost"]),
    everyRow("the branch's bookings", (from, to) =>
      supabase.from("booking_pipeline").select("booking_status_code, booking_count", { count: "exact" }).eq("branch_id", branch).order("booking_status_code").order("owner_user_id").range(from, to),
    ),
    everyRow("the branch's new bookings", (from, to) =>
      supabase.from("sales_activity").select("activity_date, bookings_created", { count: "exact" }).eq("branch_id", branch).gte("activity_date", since).order("activity_date").order("owner_user_id").range(from, to),
    ),
  ]);
  return [
    ...open.map((r) => ({ section: "lead", code: r.lead_status_code, day: null, item_count: 1, mine_count: r.owner_user_id === staff?.id ? 1 : 0, amount: Number(r.expected_value ?? 0) })),
    won,
    lost,
    ...bookings.map((r) => ({ section: "booking", code: r.booking_status_code ?? "", day: null, item_count: Number(r.booking_count ?? 0), mine_count: 0, amount: 0 })),
    ...activity.map((r) => ({ section: "activity", code: "", day: r.activity_date, item_count: Number(r.bookings_created ?? 0), mine_count: 0, amount: 0 })),
  ];
}

/** The workspace's four figures and its open-lead chart. Sales are summed per currency, never mixed. */
export async function getWorkspaceKpis(branch?: string) {
  const [{ of }, currency] = await Promise.all([dashboardRows(branch), getTenantCurrency()]);
  const open: readonly string[] = OPEN_STATUSES;
  let openLeads = 0;
  let mine = 0;
  let pipeline = 0;
  let won = 0;
  let lost = 0;
  const leads = of("lead");
  for (const row of leads) {
    const n = Number(row.item_count);
    if (open.includes(row.code)) {
      openLeads += n;
      mine += Number(row.mine_count);
      pipeline += Number(row.amount);
    } else if (row.code === "won" || row.code === "converted") won += n;
    else if (row.code === "lost") lost += n;
  }
  const sales = of("sale");
  return {
    currency,
    openLeads,
    mine,
    pipeline,
    won,
    closed: won + lost,
    sales: sales.map((r) => ({ code: r.code ?? currency ?? "", amount: Number(r.amount) })).sort((a, b) => b.amount - a.amount),
    salesCount: sales.reduce((n, r) => n + Number(r.item_count), 0),
    leadsByStage: totalsBy(OPEN_STATUSES, leads, (r) => r.code, (r) => Number(r.item_count)),
  };
}

/**
 * The workspace's booking charts: open bookings by status, and bookings created on each of the last CHART_DAYS days.
 * A day is the UTC day: workspace_dashboard groups by created_at::date in a database kept in UTC (FE-SPEC S3 decisions).
 */
export async function getBookingCharts(branch?: string) {
  const { days, of } = await dashboardRows(branch);
  return {
    byStatus: totalsBy(BOOKING_STATUSES, of("booking"), (r) => r.code, (r) => Number(r.item_count)),
    daily: dailySeries(days, of("activity"), (r) => r.day, (r) => Number(r.item_count)),
  };
}

export type BookingCharts = Awaited<ReturnType<typeof getBookingCharts>>;

export type WorkspaceKpis = Awaited<ReturnType<typeof getWorkspaceKpis>>;

/*
 * FE-4c: the Google Ads call-quality loop. Campaigns are readable only with VIEW_MARKETING_DASHBOARD (their RLS);
 * conversions are written by record_offline_conversion (MANAGE_MARKETING_CAMPAIGN). The conversion reads below name
 * their columns and never select the customer identity snapshot the row also holds (customer id, email, phone): the
 * marketing screens need the quality signal, not the person. Nothing here sends anything to an ad platform.
 */

type ReplayEvent = "marketing_campaign_created" | "offline_conversion_created" | "supplier_created";

/** What a form sent, with the time its page was read. */
type Sent<Input> = Omit<Input, "since"> & { since: string };

/**
 * One detail of a replay check, an empty one as null. A resend repeats every detail, so a check compares all that tell two
 * records apart: with fewer, a second form opened before the first was sent would lose its record without a word.
 * A long text or a passport number is compared here, never in the request's address, which is logged and holds about 8,000 bytes.
 */
const sent = (value: string | null) => [value === null ? "is" : "eq", value] as const;

/**
 * The replay check of the writes whose tables carry no created_by: the entity of an event this caller recorded at or
 * after `since` with the same payload, or null.
 */
export async function findOwnRecentEvent(type: ReplayEvent, since: string, payload: Record<string, string | number | null>) {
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
  if (error) fail("recent writes", error);
  return data[0]?.entity_id ?? null;
}

const CAMPAIGN_ROW = "id, campaign_name, platform_code, external_campaign_id, status_code, started_at, ended_at";
const CONVERSION_ROW =
  "id, conversion_event_type_code, conversion_value, currency_code, conversion_at, lead_id, attribution_click_id, campaign:marketing_campaigns!offline_conversions_marketing_campaign_id_fkey(campaign_name), lead:leads!offline_conversions_lead_id_fkey(title), deliveries:offline_conversion_deliveries!offline_conversion_deliveries_offline_conversion_id_fkey(delivery_status_code, attempt_number)";

/** Campaigns as the caller may see them, newest first; RLS returns none without VIEW_MARKETING_DASHBOARD. */
export async function listCampaigns() {
  const { data, error } = await (await database()).from("marketing_campaigns").select(CAMPAIGN_ROW).order("created_at", { ascending: false }).limit(100);
  if (error) fail("campaigns", error);
  return data;
}

/** What a campaign holds now: how a refused move tells a replay from a campaign that changed. */
export async function getCampaignState(id: string) {
  const { data, error } = await (await database()).from("marketing_campaigns").select("status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/** Recent conversions, or one lead's, each with its latest delivery attempt (none yet means not sent); RLS returns none without a marketing permission. */
export async function listConversions(leadId?: string) {
  let query = (await database()).from("offline_conversions").select(CONVERSION_ROW);
  if (leadId) query = query.eq("lead_id", leadId);
  const { data, error } = await query.order("conversion_at", { ascending: false }).limit(50);
  if (error) fail("conversions", error);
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

/*
 * FE-5: quotations. create_quotation, add_quotation_item and advance_quotation decide every write (CREATE_QUOTATION,
 * SEND_QUOTATION, ACCEPT_QUOTATION and the tenant); RLS decides which quotations a caller sees. The header total is the
 * database's own sum of the items.
 */
const QUOTATION_ROW =
  "id, quotation_number, quotation_status_code, total_amount, currency_code, valid_until, created_at, customer:customers!quotations_customer_id_fkey(id, full_name), owner:users!quotations_owner_user_id_fkey(full_name)";

/**
 * Quotations as the caller may see them, newest first (or by total, or soonest to lapse): all, one status, or one
 * lead's or customer's; `q` matches the number or the customer.
 */
export async function listQuotations({
  status,
  page,
  leadId,
  customerId,
  q = "",
  sort = "newest",
  branch,
}: {
  status: QuotationStatus | null;
  page: ListPage;
  leadId?: string;
  customerId?: string;
  q?: string;
  sort?: SortOf<"quotations">;
  branch?: string;
}) {
  let query = (await database()).from("quotations").select(QUOTATION_ROW, { count: "exact" }).eq("is_archived", false);
  if (status) query = query.eq("quotation_status_code", status);
  if (leadId) query = query.eq("lead_id", leadId);
  if (customerId) query = query.eq("customer_id", customerId);
  if (branch) query = query.eq("owner_branch_id", branch);
  if (q) query = query.or(ilikeAny(["quotation_number"], q) + (await customerClause(q)));
  if (sort === "value") query = query.order("total_amount", { ascending: false });
  else if (sort === "valid_until") query = query.order("valid_until", { ascending: true, nullsFirst: false });
  const ordered = query.order("created_at", { ascending: false }).order("id");
  return listed("quotations", page, (from, to) => ordered.range(from, to));
}

/** One quotation with its lead and its items in the order they were added, or null when RLS hides it or it is archived. */
export const getQuotation = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: quotation, error } = await supabase
    .from("quotations")
    .select(`${QUOTATION_ROW}, sent_at, accepted_at, rejected_at, updated_at, owner_branch_id, lead:leads!quotations_lead_id_fkey(id, title)`)
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the quotation", error);
  if (!quotation) return null;
  const items = await supabase
    .from("quotation_items")
    .select("id, service_type_code, program_category_code, description, quantity, unit_price, total_amount, currency_code")
    .eq("quotation_id", id)
    .order("created_at")
    .order("id");
  if (items.error) fail("the quotation items", items.error);
  return { quotation, items: items.data };
});

/** What a quotation holds now: how a refused move tells a replay from a quotation that changed. */
export async function getQuotationState(id: string) {
  const { data, error } = await (await database()).from("quotations").select("quotation_status_code, valid_until").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/** What the quotation screens offer: the service codes, the company currency and the caller's quotation permissions. */
export async function getQuotationOptions() {
  const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["service_type", "pilgrimage_category"]), getTenantCurrency()]);
  return { keys, currency, services: codes.get("service_type") ?? [], categories: codes.get("pilgrimage_category") ?? [], mayCreate: keys.has("CREATE_QUOTATION") };
}

/** The replay check of add_quotation_item, whose rows carry no author: the same line added to the quotation at or after `since`. */
export async function findQuotationItem(input: { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; category: string | null; since: string }) {
  let query = (await database())
    .from("quotation_items")
    .select("id")
    .eq("quotation_id", input.quotationId)
    .eq("service_type_code", input.serviceTypeCode)
    .eq("quantity", input.quantity)
    .eq("unit_price", input.unitPrice)
    .gte("created_at", input.since);
  query = input.description ? query.eq("description", input.description) : query.is("description", null);
  query = input.category ? query.eq("program_category_code", input.category) : query.is("program_category_code", null);
  const { data, error } = await query.limit(1);
  if (error) fail("quotation items", error);
  return data[0]?.id ?? null;
}

/**
 * Who a new quotation is for: the customer, and the lead only when it is that customer's; null when RLS hides the
 * customer. A lead that is hidden or another customer's is dropped, never trusted from the address.
 */
export async function getQuotationParties(customerId: string, leadId: string | null) {
  if (!isUuid(customerId)) return null;
  const supabase = await database();
  const [customer, lead] = await Promise.all([
    supabase.from("customers").select("id, full_name").eq("id", customerId).eq("is_archived", false).maybeSingle(),
    leadId && isUuid(leadId) ? supabase.from("leads").select("id, title").eq("id", leadId).eq("customer_id", customerId).eq("is_archived", false).maybeSingle() : null,
  ]);
  if (customer.error || lead?.error) fail("the quotation's customer", customer.error || lead?.error);
  if (!customer.data) return null;
  return { customer: customer.data, lead: lead?.data ?? null };
}

export type QuotationRow = Awaited<ReturnType<typeof listQuotations>>["rows"][number];

/*
 * FE-6: the service desk. create_service_request, create_complaint, start_conversation, send_conversation_message and
 * the three advance_ functions decide every write (CREATE_SERVICE_REQUEST, RESOLVE_SERVICE_REQUEST, CREATE_COMPLAINT,
 * RESOLVE_COMPLAINT, SEND_MESSAGE, ESCALATE_CONVERSATION, CLOSE_CONVERSATION, the tenant, the caller's placement and the
 * moves); RLS decides which cases and conversations a caller sees. Their history is the events their triggers write.
 */
const SERVICE_REQUEST_ROW =
  "id, title, service_request_type_code, service_request_severity_code, service_request_status_code, requested_at, created_at, updated_at, customer:customers!service_requests_customer_id_fkey(id, full_name), owner:users!service_requests_owner_user_id_fkey(full_name)";
const COMPLAINT_ROW =
  "id, title, complaint_category_code, complaint_severity_code, complaint_status_code, created_at, updated_at, customer:customers!complaints_customer_id_fkey(id, full_name), owner:users!complaints_owner_user_id_fkey(full_name)";
const CONVERSATION_ROW =
  "id, channel_code, conversation_status_code, started_at, closed_at, created_at, updated_at, customer:customers!conversations_customer_id_fkey(id, full_name), owner:users!conversations_owner_user_id_fkey(full_name)";

type DeskList<S> = { status: S | null; page: ListPage; customerId?: string; q?: string; branch?: string };

/** Service requests as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
export async function listServiceRequests({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ServiceRequestStatus> & { sort?: SortOf<"service_requests"> }) {
  let query = (await database()).from("service_requests").select(SERVICE_REQUEST_ROW, { count: "exact" }).eq("is_archived", false);
  if (status) query = query.eq("service_request_status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (branch) query = query.eq("owner_branch_id", branch);
  if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
  query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
  const ordered = query.order("id");
  return listed("service requests", page, (from, to) => ordered.range(from, to));
}

/** Complaints as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
export async function listComplaints({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ComplaintStatus> & { sort?: SortOf<"complaints"> }) {
  let query = (await database()).from("complaints").select(COMPLAINT_ROW, { count: "exact" }).eq("is_archived", false);
  if (status) query = query.eq("complaint_status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (branch) query = query.eq("owner_branch_id", branch);
  if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
  query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
  const ordered = query.order("id");
  return listed("complaints", page, (from, to) => ordered.range(from, to));
}

/**
 * Conversations as the caller may see them, last active first (a message moves its conversation up) or newest; `q`
 * matches the customer. Conversations are never archived.
 */
export async function listConversations({ status, page, customerId, q = "", sort = "updated", branch }: DeskList<ConversationStatus> & { sort?: SortOf<"conversations"> }) {
  let query = (await database()).from("conversations").select(CONVERSATION_ROW, { count: "exact" });
  if (status) query = query.eq("conversation_status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (branch) query = query.eq("owner_branch_id", branch);
  if (q) {
    const customers = (await customerClause(q)).slice(1);
    // No customer matches: an empty page, not every conversation.
    if (!customers) return { rows: [], total: 0 };
    query = query.or(customers);
  }
  query = query.order(sort === "newest" ? "created_at" : "updated_at", { ascending: false });
  const ordered = query.order("id");
  return listed("conversations", page, (from, to) => ordered.range(from, to));
}

// Generic and `as const` so the select keeps its literal type and the client can type the row it returns.
const CASE_LINKS = <T extends "service_requests" | "complaints">(table: T) =>
  `description, booking:bookings!${table}_booking_id_fkey(id, title, booking_reference), author:users!${table}_created_by_fkey(full_name), branch:branches!${table}_owner_branch_id_fkey(name), department:departments!${table}_owner_department_id_fkey(name)` as const;

/** One service request with its booking, author, placement and history, or null when RLS hides it or it is archived. */
export const getServiceRequest = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("service_requests")
    .select(`${SERVICE_REQUEST_ROW}, resolved_at, ${CASE_LINKS("service_requests")}`)
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the service request", error);
  if (!data) return null;
  return { request: data, ...(await eventsFor(`and(entity_type.eq.service_request,entity_id.eq.${id})`)) };
});

/** One complaint with its booking, author, placement, resolution and history, or null when RLS hides it or it is archived. */
export const getComplaint = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("complaints")
    .select(`${COMPLAINT_ROW}, resolution_notes, resolved_at, closed_at, ${CASE_LINKS("complaints")}`)
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the complaint", error);
  if (!data) return null;
  return { complaint: data, ...(await eventsFor(`and(entity_type.eq.complaint,entity_id.eq.${id})`)) };
});

/** One conversation with its lead and booking, its messages oldest first and its history, or null when RLS hides it. */
export const getConversation = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data, error } = await supabase
    .from("conversations")
    .select(`${CONVERSATION_ROW}, lead:leads!conversations_lead_id_fkey(id, title), booking:bookings!conversations_booking_id_fkey(id, title, booking_reference)`)
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the conversation", error);
  if (!data) return null;
  const [messages, history] = await Promise.all([
    supabase
      .from("conversation_messages")
      .select("id, sender_type_code, message_direction_code, message_text, sent_at, received_at, created_at, sender:users!conversation_messages_sender_user_id_fkey(full_name)")
      .eq("conversation_id", id)
      .order("created_at")
      .order("id"),
    eventsFor(`and(entity_type.eq.conversation,entity_id.eq.${id})`),
  ]);
  if (messages.error) fail("the conversation's messages", messages.error);
  return { conversation: data, messages: messages.data, ...history };
});

/** What a case or conversation holds now: how a refused move tells a replay from a record that changed. */
export async function getServiceRequestState(id: string) {
  const { data, error } = await (await database()).from("service_requests").select("service_request_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}
export async function getComplaintState(id: string) {
  const { data, error } = await (await database()).from("complaints").select("complaint_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}
export async function getConversationState(id: string) {
  const { data, error } = await (await database()).from("conversations").select("conversation_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

const DESK_CATALOGS = ["service_request_type_code", "service_request_severity_code", "complaint_category_code", "complaint_severity_code", "channel_code"];

/** What the desk screens offer: its catalog codes and the caller's desk permissions. */
export async function getDeskOptions() {
  const [keys, codes] = await Promise.all([getPermissionKeys(), catalogCodes(DESK_CATALOGS)]);
  const of = (type: string) => codes.get(type) ?? [];
  return {
    keys,
    requestTypes: of("service_request_type_code"),
    requestSeverities: of("service_request_severity_code"),
    complaintCategories: of("complaint_category_code"),
    complaintSeverities: of("complaint_severity_code"),
    channels: of("channel_code"),
    mayFileRequest: keys.has("CREATE_SERVICE_REQUEST"),
    mayFileComplaint: keys.has("CREATE_COMPLAINT"),
    mayConverse: keys.has("SEND_MESSAGE"),
  };
}

/** A customer the caller sees, with up to 50 of their bookings (newest first) for a case to name; null when RLS hides the customer. */
export async function getCaseParties(customerId: string) {
  if (!isUuid(customerId)) return null;
  const supabase = await database();
  const [customer, bookings] = await Promise.all([
    supabase.from("customers").select("id, full_name").eq("id", customerId).eq("is_archived", false).maybeSingle(),
    supabase.from("bookings").select("id, title, booking_reference").eq("customer_id", customerId).eq("is_archived", false).order("created_at", { ascending: false }).limit(50),
  ]);
  if (customer.error || bookings.error) fail("the case's customer", customer.error || bookings.error);
  if (!customer.data) return null;
  return { customer: customer.data, bookings: bookings.data };
}

/** The replay check of create_service_request and create_complaint: the caller's case of the same words for the customer and booking made at or after `since`. */
export async function findOwnCase(table: "service_requests" | "complaints", input: Sent<CaseInput>) {
  const staff = await getStaff();
  if (!staff) return null;
  const { data, error } = await (await database())
    .from(table)
    .select("id, title, description")
    .eq("created_by", staff.id)
    .eq("customer_id", input.customerId)
    .filter("booking_id", ...sent(input.bookingId))
    .gte("created_at", input.since)
    .order("created_at", { ascending: false });
  if (error) fail("recent cases", error);
  return data.find((made) => made.title === input.title && made.description === input.description)?.id ?? null;
}

/** The replay check of start_conversation: the caller's conversation on that channel with that customer (or none) started at or after `since`. */
export async function findOwnConversation({ channelCode, customerId, since }: { channelCode: string; customerId: string | null; since: string }) {
  const staff = await getStaff();
  if (!staff) return null;
  let query = (await database()).from("conversations").select("id").eq("owner_user_id", staff.id).eq("channel_code", channelCode).gte("started_at", since);
  query = customerId ? query.eq("customer_id", customerId) : query.is("customer_id", null);
  const { data, error } = await query.order("started_at", { ascending: false }).limit(1);
  if (error) fail("recent conversations", error);
  return data[0]?.id ?? null;
}

/** The replay check of send_conversation_message: the caller's same message on the conversation written at or after `since`. */
export async function findOwnMessage({ conversationId, direction, body, since }: { conversationId: string; direction: string; body: string; since: string }) {
  const staff = await getStaff();
  if (!staff) return null;
  const { data, error } = await (await database())
    .from("conversation_messages")
    .select("id, message_text")
    .eq("conversation_id", conversationId)
    .eq("sender_user_id", staff.id)
    .eq("message_direction_code", direction)
    .gte("created_at", since);
  if (error) fail("recent messages", error);
  return data.find((message) => message.message_text === body)?.id ?? null;
}

export type ServiceRequestRow = Awaited<ReturnType<typeof listServiceRequests>>["rows"][number];
export type ComplaintRow = Awaited<ReturnType<typeof listComplaints>>["rows"][number];
export type ConversationRow = Awaited<ReturnType<typeof listConversations>>["rows"][number];

/*
 * FE-5: bookings. create_booking, advance_booking, create_booking_item, advance_booking_item, create_passenger and
 * link_passenger_to_booking_item decide every write (their permissions, the tenant, the moves); RLS decides which
 * bookings, items and travellers a caller sees.
 */
const BOOKING_ROW =
  "id, booking_reference, booking_status_code, title, travel_start_date, travel_end_date, destination_city, destination_country_code, created_at, customer:customers!bookings_customer_id_fkey(id, full_name), owner:users!bookings_owner_user_id_fkey(full_name)";

/**
 * Bookings as the caller may see them, newest first (or soonest travel): all, one status, or one customer's, lead's or
 * quotation's; `q` matches the title, reference, city or customer.
 */
export async function listBookings({
  status,
  page,
  customerId,
  leadId,
  quotationId,
  q = "",
  sort = "newest",
  branch,
}: {
  status: BookingStatus | null;
  page: ListPage;
  customerId?: string;
  leadId?: string;
  quotationId?: string;
  q?: string;
  sort?: SortOf<"bookings">;
  branch?: string;
}) {
  let query = (await database()).from("bookings").select(BOOKING_ROW, { count: "exact" }).eq("is_archived", false);
  if (status) query = query.eq("booking_status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (leadId) query = query.eq("lead_id", leadId);
  if (quotationId) query = query.eq("quotation_id", quotationId);
  if (branch) query = query.eq("branch_id", branch);
  if (q) query = query.or(ilikeAny(["title", "booking_reference", "destination_city"], q) + (await customerClause(q)));
  if (sort === "travel") query = query.order("travel_start_date", { ascending: true, nullsFirst: false });
  const ordered = query.order("created_at", { ascending: false }).order("id");
  return listed("bookings", page, (from, to) => ordered.range(from, to));
}

/**
 * One booking with its quotation, lead and place, and its items in the order they were added, each with its supplier
 * and travellers; null when RLS hides it or it is archived. An item's cost and profit come from booking_item_profit,
 * the only reader the financial privacy grant allows: null unless the caller owns the item or may view financials.
 */
export const getBooking = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: booking, error } = await supabase
    .from("bookings")
    .select(
      `${BOOKING_ROW}, updated_at, cancelled_at, completed_at, quotation:quotations!bookings_quotation_id_fkey(id, quotation_number), lead:leads!bookings_lead_id_fkey(id, title), branch:branches!bookings_branch_id_fkey(id, name), department:departments!bookings_department_id_fkey(name)`,
    )
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the booking", error);
  if (!booking) return null;
  const items = await supabase
    .from("booking_items")
    .select(
      "id, service_type_code, base_status_code, sub_status_code, selling_amount, currency_code, cancellation_reason_code, finance_approval_required, finance_approval_status_code, cost_locked_at, supplier:suppliers!booking_items_supplier_id_fkey(id, name), quotation_item:quotation_items!booking_items_quotation_item_id_fkey(description, service_type_code), travellers:booking_item_passengers!booking_item_passengers_booking_item_id_fkey(id, passenger:passengers!booking_item_passengers_passenger_id_fkey(id, full_name, passenger_type_code)), owner:users!booking_items_owner_user_id_fkey(id, full_name), sales_owner:users!booking_items_sales_owner_user_id_fkey(id, full_name), operational_owner:users!booking_items_operational_owner_user_id_fkey(id, full_name), links:internal_supplier_links!internal_supplier_links_booking_item_id_fkey(id, created_at, branch:branches!internal_supplier_links_provider_branch_id_fkey(name), department:departments!internal_supplier_links_provider_department_id_fkey(name)), approvals:approval_requests!approval_requests_booking_item_id_fkey(id, approval_type_code, approval_status_code, requested_at, reviewed_at, reason, rejection_reason, requested_selling_amount, requested_currency_code)",
    )
    .eq("booking_id", id)
    .eq("is_archived", false)
    .order("created_at")
    .order("id");
  if (items.error) fail("the booking items", items.error);
  const money = await supabase.from("booking_item_profit").select("booking_item_id, cost_amount, profit").eq("booking_id", id);
  if (money.error) fail("the booking item costs", money.error);
  const costs = new Map(money.data.map((m) => [m.booking_item_id, m]));
  return {
    booking,
    items: items.data.map((item) => ({ ...item, cost_amount: costs.get(item.id)?.cost_amount ?? null, profit: costs.get(item.id)?.profit ?? null })),
  };
});

/**
 * The lines of a booking's accepted quotation that have no service on the booking yet. A cancelled or archived
 * service still holds its line, exactly as add_quotation_lines_to_booking counts them.
 */
export const getMissingQuotationLines = cache(async (bookingId: string, quotationId: string) => {
  if (!isUuid(bookingId) || !isUuid(quotationId)) return [];
  const supabase = await database();
  const [lines, used] = await Promise.all([
    supabase
      .from("quotation_items")
      .select("id, service_type_code, description, quantity, total_amount, currency_code, quotation:quotations!inner(quotation_status_code)")
      .eq("quotation_id", quotationId)
      .order("created_at")
      .order("id"),
    supabase.from("booking_items").select("quotation_item_id").eq("booking_id", bookingId).not("quotation_item_id", "is", null),
  ]);
  if (lines.error) fail("the quotation's lines", lines.error);
  if (used.error) fail("the booking's quotation lines", used.error);
  const taken = new Set(used.data.map((item) => item.quotation_item_id));
  return lines.data.filter((line) => line.quotation.quotation_status_code === "accepted" && !taken.has(line.id));
});

/**
 * The event history of records with no timeline function of their own, newest first, as the events RLS shows it to the
 * caller (`audit_read`: tenant-wide readers, the actor, or whoever can see the record). The payload is never read: a
 * cost event's payload is financial, so the timeline shows only the type, the states, the reason and the actor.
 */
async function eventsFor(filter: string): Promise<{ timeline: TimelineEvent[]; actors: Map<string, string> }> {
  const { data, error } = await (await database())
    .from("events")
    .select("seq, created_at, event_type_code, entity_type, entity_id, actor_user_id, previous_state, new_state, reason")
    .or(filter)
    .order("seq", { ascending: false })
    .limit(200);
  if (error) fail("the timeline", error);
  const timeline = data.map(({ created_at, ...e }) => ({ ...e, occurred_at: created_at, payload: null }) as TimelineEvent);
  return { timeline, actors: await actorNames(timeline.map((e) => e.actor_user_id)) };
}

/** A booking's history with its items' (status moves, travellers, suppliers, approvals), newest first. */
export async function getBookingTimeline(bookingId: string, itemIds: string[]) {
  if (!isUuid(bookingId)) return { timeline: [] as TimelineEvent[], actors: new Map<string, string>() };
  const items = itemIds.filter(isUuid);
  return eventsFor(
    `and(entity_type.eq.booking,entity_id.eq.${bookingId})` + (items.length ? `,and(entity_type.eq.booking_item,entity_id.in.(${items.join(",")}))` : ""),
  );
}

/** What a booking holds now: how a refused move tells a replay from a booking that changed. */
export async function getBookingState(id: string) {
  const { data, error } = await (await database()).from("bookings").select("booking_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/** What a booking item holds now, for the same check on an item move. */
export async function getBookingItemState(id: string) {
  const { data, error } = await (await database()).from("booking_items").select("base_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/** A booking item's owners and finance flags now: how an item action without an idempotency key tells a replay. */
export async function getBookingItemFacts(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("booking_items")
    .select("owner_user_id, sales_owner_user_id, operational_owner_user_id, finance_approval_required, finance_approval_status_code")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return data;
}

/** The passenger a manifest entry names now, for the replay check of a correction. */
export async function getManifestPassenger(linkId: string) {
  if (!isUuid(linkId)) return null;
  const { data, error } = await (await database()).from("booking_item_passengers").select("passenger_id").eq("id", linkId).maybeSingle();
  if (error) return null;
  return data?.passenger_id ?? null;
}

/** The newest internal supplier link of an item made at or after `since` to this provider unit: a replayed link. */
export async function findRecentInternalLink(itemId: string, since: string, branchId: string, departmentId: string) {
  const { data, error } = await (await database())
    .from("internal_supplier_links")
    .select("id")
    .eq("booking_item_id", itemId)
    .eq("provider_branch_id", branchId)
    .eq("provider_department_id", departmentId)
    .gte("created_at", since)
    .limit(1);
  if (error) fail("supplier links", error);
  return data[0]?.id ?? null;
}

/** The status of a finance approval request now, for the replay check of a review. */
export async function getApprovalStatus(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database()).from("approval_requests").select("approval_status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data?.approval_status_code ?? null;
}

/** Whether a service waits for finance at the price it has now, or null when that cannot be read. */
export async function getFinanceWait(itemId: string) {
  if (!isUuid(itemId)) return null;
  const { data, error } = await (await database())
    .from("booking_items")
    .select("finance_approval_status_code, selling_amount, currency_code, approvals:approval_requests!approval_requests_booking_item_id_fkey(requested_selling_amount, requested_currency_code)")
    .eq("id", itemId)
    .eq("approvals.approval_status_code", "pending")
    .maybeSingle();
  if (error || !data) return null;
  return { atThisPrice: data.finance_approval_status_code === "pending" && data.approvals.some((request) => !priceMoved(data, request)) };
}

/** The price and cost a finance request stands for now, as the caller sees them, or null when they cannot be read. */
export async function getApprovalPrice(id: string) {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const request = await supabase.from("approval_requests").select("item:booking_items!approval_requests_booking_item_id_fkey(id, selling_amount, currency_code)").eq("id", id).maybeSingle();
  const item = request.data?.item;
  if (!item) return null;
  const profit = await supabase.from("booking_item_profit").select("cost_amount").eq("booking_item_id", item.id).maybeSingle();
  if (profit.error) return null;
  return priceSeen({ ...item, cost_amount: profit.data?.cost_amount ?? null });
}

const DETAIL_CATALOG_TYPES = Object.keys(DETAIL_CATALOGS) as DetailCatalog[];

/**
 * The live typed service details (G7) of the given booking items, oldest first, by item. RLS and the item's visibility
 * decide what the caller sees; a removed detail is kept for history but not listed.
 */
export async function getServiceDetails(itemIds: string[]) {
  const byItem = new Map<string, ServiceDetail[]>();
  if (!itemIds.length) return byItem;
  const supabase = await database();
  const results = await Promise.all(
    DETAIL_KINDS.map(async (kind) => {
      const { data, error } = await supabase
        .from(DETAIL_TABLES[kind])
        .select("*")
        .in("booking_item_id", itemIds)
        .eq("is_active", true)
        .order("created_at")
        .order("id");
      if (error) fail("the service details", error);
      return { kind, rows: (data ?? []) as unknown as Record<string, unknown>[] };
    }),
  );
  for (const { kind, rows } of results) {
    for (const row of rows) {
      const itemId = String(row.booking_item_id);
      const values: ServiceDetail["values"] = {};
      for (const field of SERVICE_DETAILS[kind].fields) {
        const value = row[field.name];
        values[field.name] = typeof value === "string" || typeof value === "number" ? value : null;
      }
      const list = byItem.get(itemId) ?? [];
      list.push({ id: String(row.id), itemId, kind, values });
      byItem.set(itemId, list);
    }
  }
  return byItem;
}

/**
 * What the booking screens offer: the codes, the company currency, the places, the countries, the suppliers and the
 * caller's booking permissions. The database still checks every one.
 */
export async function getBookingOptions(locale: string) {
  const supabase = await database();
  const [keys, codes, currency, place, countries, suppliers, staff] = await Promise.all([
    getPermissionKeys(),
    catalogCodes(["service_type", "booking_cancellation_reason_code", "refund_reason_code", "passenger_type", ...DETAIL_CATALOG_TYPES]),
    getTenantCurrency(),
    placeOptions(),
    supabase.from("countries").select("code, is_active"),
    supabase.from("suppliers").select("id, name").eq("is_archived", false).order("name").order("id"),
    supabase.from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email"),
  ]);
  if (countries.error) fail("countries", countries.error);
  if (suppliers.error) fail("suppliers", suppliers.error);
  if (staff.error) fail("staff", staff.error);
  return {
    keys,
    currency,
    ...place,
    services: codes.get("service_type") ?? [],
    cancellationReasons: codes.get("booking_cancellation_reason_code") ?? [],
    refundReasons: codes.get("refund_reason_code") ?? [],
    passengerTypes: codes.get("passenger_type") ?? [],
    detailCatalogs: Object.fromEntries(DETAIL_CATALOG_TYPES.map((t) => [t, codes.get(t) ?? []])) as Record<DetailCatalog, string[]>,
    countries: countryList(locale, countries.data),
    suppliers: suppliers.data,
    mayCreate: keys.has("CREATE_BOOKING"),
    mayAddItem: keys.has("CREATE_BOOKING_ITEM"),
    mayEnterCost: keys.has("ENTER_COST"),
    mayMoveItem: keys.has("UPDATE_BOOKING_ITEM_STATUS"),
    staff: staff.data,
    mayReassign: keys.has("REASSIGN_BOOKING_ITEM"),
    mayCorrectManifest: keys.has("CORRECT_PASSENGER_MANIFEST"),
    mayAssignSupplier: keys.has("ASSIGN_SUPPLIER"),
    mayLinkInternal: keys.has("ASSIGN_SUPPLIER"),
    mayRequestFinance: keys.has("CREATE_BOOKING_ITEM"),
    mayApproveFinance: keys.has("APPROVE_FINANCE"),
    mayWithdrawFinance: keys.has("WITHDRAW_FINANCE_APPROVAL"),
    mayPlanInstalments: keys.has("CREATE_INVOICE"),
    maySettle: keys.has("RECORD_REFUND"),
  };
}

/** The booking's live invoices by due date, each with what is paid and what is still owed (booking_payment_schedule). */
export async function getPaymentSchedule(bookingId: string) {
  const { data, error } = await (await database()).rpc("booking_payment_schedule", { p_booking_id: bookingId });
  if (error) fail("the payment schedule", error);
  return data;
}

/** The booking's trip links a customer can still open, the longest first; the secret itself is never readable. */
export async function getWorkingTripLinks(bookingId: string) {
  const { data, error } = await (await database())
    .from("trip_links")
    .select("id, ends_at")
    .eq("booking_id", bookingId)
    .is("stopped_at", null)
    .gt("ends_at", new Date().toISOString())
    .order("ends_at", { ascending: false });
  if (error) fail("the trip links", error);
  return data;
}

/** What each cancelled service gave back and what the company kept (cancellation_settlement); null where the cost is hidden. */
export async function getCancellationSettlement(bookingId: string) {
  const { data, error } = await (await database()).rpc("cancellation_settlement", { p_booking_id: bookingId });
  if (error) fail("the cancellation settlement", error);
  type Hidden = { cost_amount: number | null; supplier_penalty: number | null; agency_result: number | null };
  return data as (Omit<(typeof data)[number], keyof Hidden> & Hidden)[];
}

/*
 * FE-5: suppliers. create_supplier decides the write (ASSIGN_SUPPLIER, and MANAGE_SUPPLIER_CREDIT for a credit limit);
 * RLS keeps the list to the caller's tenant. The credit columns are not granted to the signed-in role: a limit and the
 * exposure against it come only from supplier_credit, which answers in full only to VIEW_FINANCIAL_DOCUMENTS.
 */
const SUPPLIER_ROW = "id, name, supplier_type_code, phone, email, payment_term_code, is_internal, created_at";

/**
 * Active suppliers by name (or newest), all or one kind, optionally those whose name, phone or email holds `q`; with
 * `credit`, each row also carries what supplier_credit reports for it.
 */
export async function listSuppliers({
  type,
  page,
  credit,
  q = "",
  sort = "name",
}: {
  type: SupplierType | null;
  page: number;
  credit: boolean;
  q?: string;
  sort?: SortOf<"suppliers">;
}) {
  const { from, to } = pageRange(page);
  const supabase = await database();
  let query = supabase.from("suppliers").select(SUPPLIER_ROW, { count: "exact" }).eq("is_archived", false);
  if (type) query = query.eq("supplier_type_code", type);
  if (q) query = query.or(ilikeAny(["name", "phone", "email"], q));
  query = sort === "newest" ? query.order("created_at", { ascending: false }) : query.order("name");
  const { data, count, error } = await query.order("id").range(from, to);
  if (error && !pastEnd(error)) fail("suppliers", error);
  const rows = data ?? [];
  // One call per row on the page (at most PAGE_SIZE): supplier_credit takes one supplier.
  const credits = credit
    ? await Promise.all(
        rows.map(async (row) => {
          const { data: answer, error: refused } = await supabase.rpc("supplier_credit", { p_supplier_id: row.id });
          if (refused) fail("supplier credit");
          return answer[0]?.permitted ? answer[0] : null;
        }),
      )
    : rows.map(() => null);
  return { rows: rows.map((row, i) => ({ ...row, credit: credits[i] })), total: count ?? 0 };
}

/**
 * One active supplier with its history; with `credit`, what supplier_credit reports (null when it does not permit the
 * caller); null when RLS hides the supplier or it is archived.
 */
export const getSupplier = cache(async (id: string, credit: boolean) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: supplier, error } = await supabase.from("suppliers").select(SUPPLIER_ROW).eq("id", id).eq("is_archived", false).maybeSingle();
  if (error) fail("the supplier", error);
  if (!supplier) return null;
  const [answer, history] = await Promise.all([
    credit ? supabase.rpc("supplier_credit", { p_supplier_id: id }) : Promise.resolve(null),
    eventsFor(`and(entity_type.eq.supplier,entity_id.eq.${id})`),
  ]);
  if (answer?.error) fail("supplier credit", answer?.error);
  const row = answer?.data?.[0];
  return { supplier, credit: row?.permitted ? row : null, ...history };
});

/** What the supplier screens offer: the codes, the company currency and the caller's supplier permissions. */
export async function getSupplierOptions() {
  const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["supplier_type", "supplier_payment_term_code"]), getTenantCurrency()]);
  return {
    currency,
    types: codes.get("supplier_type") ?? [],
    terms: codes.get("supplier_payment_term_code") ?? [],
    mayCreate: keys.has("ASSIGN_SUPPLIER"),
    mayManageCredit: keys.has("MANAGE_SUPPLIER_CREDIT"),
    mayViewCredit: keys.has("VIEW_FINANCIAL_DOCUMENTS"),
  };
}

/*
 * FE-5: documents. upload_document decides the write (UPLOAD_DOCUMENT, the type's placement, the target in the tenant)
 * and returns the version whose storage path the file goes to; the storage policies accept an object only at a path a
 * version row names, and serve it only to a caller who may read that version. The documents RLS decides what is
 * listed: travel documents for VIEW_TRAVEL_DOCUMENTS, confidential financial ones only for VIEW_FINANCIAL_DOCUMENTS.
 */
const DOCUMENT_ROW =
  "id, document_type_code, title, is_confidential, expires_at, created_at, current:document_versions!documents_current_version_id_fkey(file_name, file_type_code, file_size), links:document_links!document_links_document_id_fkey(passenger:passengers!document_links_passenger_id_fkey(full_name), booking:bookings!document_links_booking_id_fkey(title, booking_reference), booking_item:booking_items!document_links_booking_item_id_fkey(service_type_code, booking:bookings!booking_items_booking_id_fkey(title, booking_reference)), supplier:suppliers!document_links_supplier_id_fkey(name))";

/**
 * Active documents newest first (with `q`, those whose title holds it), or with a window those expiring within it (expired ones included), soonest first, as
 * expiring_documents orders them; each row carries its days left (negative once expired) in that view.
 */
export async function listDocuments({ view, page, q = "" }: { view: DocumentView; page: number; q?: string }) {
  const { from, to } = pageRange(page);
  const supabase = await database();
  if (view === "all") {
    // A document whose first file has not arrived is shown to the member who started it, who can still send the file.
    const me = await getStaff();
    let query = supabase.from("documents").select(DOCUMENT_ROW, { count: "exact" }).eq("is_archived", false);
    query = me ? query.or(`current_version_id.not.is.null,created_by.eq.${me.id}`) : query.not("current_version_id", "is", null);
    if (q) query = query.or(ilikeAny(["title"], q));
    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to);
    if (error && !pastEnd(error)) fail("documents", error);
    return { rows: (data ?? []).map((row) => ({ ...row, daysLeft: null as number | null })), total: count ?? 0 };
  }
  const { data: due, count, error } = await supabase.rpc("expiring_documents", { p_within_days: Number(view) }, { count: "exact" }).range(from, to);
  if (error && !pastEnd(error)) fail("expiring documents", error);
  const ids = (due ?? []).map((d) => d.document_id);
  if (ids.length === 0) return { rows: [], total: count ?? 0 };
  const { data, error: detail } = await supabase.from("documents").select(DOCUMENT_ROW).in("id", ids);
  if (detail) fail("documents", detail);
  const byId = new Map(data.map((row) => [row.id, row]));
  const rows = (due ?? []).flatMap((d) => {
    const row = byId.get(d.document_id);
    return row ? [{ ...row, daysLeft: d.days_until_expiry }] : [];
  });
  return { rows, total: count ?? 0 };
}

const CHOICES = 100;

/** The records of one kind a document can be attached to (the newest 100 active ones), labelled for the form. */
async function documentChoices(target: DocumentTarget): Promise<{ id: string; label: string; service: string | null }[]> {
  const supabase = await database();
  if (target === "supplier") {
    const { data, error } = await supabase.from("suppliers").select("id, name").eq("is_archived", false).order("name").order("id").limit(CHOICES);
    if (error) fail("suppliers", error);
    return data.map((r) => ({ id: r.id, label: r.name, service: null }));
  }
  if (target === "passenger") {
    const { data, error } = await supabase.from("passengers").select("id, full_name").eq("is_archived", false).order("created_at", { ascending: false }).order("id").limit(CHOICES);
    if (error) fail("travellers", error);
    return data.map((r) => ({ id: r.id, label: r.full_name, service: null }));
  }
  if (target === "booking") {
    const { data, error } = await supabase.from("bookings").select("id, title, booking_reference").eq("is_archived", false).order("created_at", { ascending: false }).order("id").limit(CHOICES);
    if (error) fail("bookings", error);
    return data.map((r) => ({ id: r.id, label: `${r.booking_reference} · ${r.title}`, service: null }));
  }
  const { data, error } = await supabase
    .from("booking_items")
    .select("id, service_type_code, booking:bookings!booking_items_booking_id_fkey(title, booking_reference)")
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(CHOICES);
  if (error) fail("booking items", error);
  return data.map((r) => ({ id: r.id, label: r.booking ? `${r.booking.booking_reference} · ${r.booking.title}` : r.id, service: r.service_type_code }));
}

/** What the upload form offers for one kind of record: the types placed on it, its records, and whether the caller may upload. */
export async function getDocumentOptions(target: DocumentTarget) {
  const [keys, choices] = await Promise.all([getPermissionKeys(), documentChoices(target)]);
  return { mayUpload: keys.has("UPLOAD_DOCUMENT"), types: TYPES_BY_TARGET[target], choices };
}

/** A document's current file, if the caller may read it (RLS on the document and its version). */
export async function getDocumentFile(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("documents")
    .select("id, current:document_versions!documents_current_version_id_fkey(storage_path, file_name)")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the document", error);
  return data?.current ?? null;
}

/**
 * One document with its versions, newest first, and what the caller may do with it; null when RLS hides it. An
 * archived document stays readable here, with its reason, and takes no new version.
 */
export const getDocument = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const [keys, doc] = await Promise.all([
    getPermissionKeys(),
    supabase
      .from("documents")
      .select(
        `${DOCUMENT_ROW}, lifecycle_status_code, is_archived, archived_at, archive_reason, legal_hold_active, legal_hold_reason, legal_hold_changed_at, versions:document_versions!document_versions_document_id_fkey(id, version_number, file_name, file_type_code, file_size, uploaded_at, is_current, awaiting_file, uploader:users!document_versions_uploaded_by_fkey(full_name))`,
      )
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (doc.error) fail("the document", doc.error);
  if (!doc.data) return null;
  const document = { ...doc.data, versions: [...doc.data.versions].sort((a, b) => b.version_number - a.version_number) };
  return {
    document,
    mayAddVersion: keys.has("CREATE_DOCUMENT_VERSION") && !document.is_archived,
    mayArchive: keys.has("ARCHIVE_DOCUMENT") && !document.is_archived,
    mayHold: keys.has("MANAGE_TENANT_SETTINGS"),
  };
});

/** What a document holds now: how an archive or hold request tells a replay from a refusal. */
export async function getDocumentState(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database()).from("documents").select("is_archived, legal_hold_active").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

/**
 * The version an upload's file goes to and its storage path: the version just added (by its own id), or the first version
 * of the document just made.
 */
export async function getUpload(by: "id" | "document_id", id: string) {
  const { data, error } = await (await database()).from("document_versions").select("id, storage_path").eq(by, id).order("version_number").limit(1).maybeSingle();
  if (error) fail("the document version", error);
  return data;
}

/** The booking moves from `status` that the caller's keys allow (advance_booking still decides). */
export function bookingMoves(keys: ReadonlySet<string>, from: string, moves: Readonly<Record<string, readonly string[]>>) {
  return (moves[from] ?? []).filter((to) => keys.has(BOOKING_MOVE_PERMISSION[`${from}>${to}`] ?? ""));
}

/** The replay check of create_booking: the caller's booking of the same trip for the customer made at or after `since`. The typed words are compared here, so they never travel in a request address. */
export async function findOwnBooking(input: Sent<BookingInput>) {
  const staff = await getStaff();
  if (!staff) return null;
  let query = (await database())
    .from("bookings")
    .select("id, title, destination_city")
    .eq("created_by", staff.id)
    .eq("customer_id", input.customerId)
    .filter("quotation_id", ...sent(input.quotationId))
    .filter("travel_start_date", ...sent(input.travelStart))
    .filter("travel_end_date", ...sent(input.travelEnd))
    .filter("destination_country_code", ...sent(input.countryCode))
    .gte("created_at", input.since);
  if (input.leadId) query = query.eq("lead_id", input.leadId);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) fail("recent bookings", error);
  return data.find((made) => made.title === input.title && made.destination_city === input.city)?.id ?? null;
}

/** The replay check of create_booking_item: the caller's same line on the booking at or after `since`. */
export async function findBookingItem(input: Sent<BookingItemInput>) {
  const staff = await getStaff();
  if (!staff) return null;
  const supabase = await database();
  const { data, error } = await supabase
    .from("booking_items")
    .select("id")
    .eq("booking_id", input.bookingId)
    .eq("created_by", staff.id)
    .eq("service_type_code", input.serviceTypeCode)
    .eq("currency_code", input.currencyCode)
    .eq("selling_amount", input.sellingAmount)
    .filter("supplier_id", ...sent(input.supplierId))
    .gte("created_at", input.since);
  if (error) fail("booking items", error);
  if (!data.length) return null;
  // The cost is read through booking_item_profit, which shows it to the item's owner: the caller who added it.
  const same = await supabase
    .from("booking_item_profit")
    .select("booking_item_id")
    .in("booking_item_id", data.map((d) => d.id))
    .eq("cost_amount", input.costAmount)
    .limit(1);
  if (same.error) fail("booking items", same.error);
  return same.data[0]?.booking_item_id ?? null;
}

/** The replay check of create_passenger: the customer's traveller of the same name, birth date and passport added at or after `since`. */
export async function findPassenger(input: Sent<PassengerInput> & { firstName: string; familyName: string }) {
  const { data, error } = await (await database())
    .from("passengers")
    .select("id, date_of_birth, nationality_code, passport_number, passport_expiry_date")
    .eq("customer_id", input.customerId)
    .eq("first_name", input.firstName)
    .eq("family_name", input.familyName)
    .gte("created_at", input.since)
    .order("created_at", { ascending: false });
  if (error) fail("travellers", error);
  const same = data.find(
    (traveller) =>
      traveller.date_of_birth === input.birthDate &&
      traveller.nationality_code === input.nationality &&
      traveller.passport_number === input.passportNumber &&
      traveller.passport_expiry_date === input.passportExpiry,
  );
  return same?.id ?? null;
}

/** A customer's travellers on file, to add to an item without typing them again. */
export async function getCustomerPassengers(customerId: string) {
  const { data, error } = await (await database())
    .from("passengers")
    .select("id, full_name, passenger_type_code")
    .eq("customer_id", customerId)
    .eq("is_archived", false)
    .order("full_name")
    .order("id");
  if (error) fail("travellers", error);
  return data;
}

/**
 * Who a new booking is for: the customer, and the quotation and lead only when they are that customer's (an accepted
 * quotation only); null when RLS hides the customer. Anything else in the address is dropped, never trusted.
 */
export async function getBookingParties(customerId: string, quotationId: string | null, leadId: string | null) {
  if (!isUuid(customerId)) return null;
  const supabase = await database();
  const [customer, quotation, lead] = await Promise.all([
    supabase.from("customers").select("id, full_name").eq("id", customerId).eq("is_archived", false).maybeSingle(),
    quotationId && isUuid(quotationId)
      ? supabase
          .from("quotations")
          .select("id, quotation_number")
          .eq("id", quotationId)
          .eq("customer_id", customerId)
          .eq("quotation_status_code", "accepted")
          .eq("is_archived", false)
          .maybeSingle()
      : null,
    leadId && isUuid(leadId) ? supabase.from("leads").select("id, title").eq("id", leadId).eq("customer_id", customerId).eq("is_archived", false).maybeSingle() : null,
  ]);
  if (customer.error || quotation?.error || lead?.error) fail("the booking's customer", customer.error || quotation?.error || lead?.error);
  // A quotation or lead named in the address that the caller cannot book from makes the whole start unbookable, not a
  // booking quietly made without it.
  if (!customer.data || (quotation && !quotation.data) || (lead && !lead.data)) return null;
  return { customer: customer.data, quotation: quotation?.data ?? null, lead: lead?.data ?? null };
}

export type BookingRow = Awaited<ReturnType<typeof listBookings>>["rows"][number];

/*
 * FE-7: finance. create_invoice, issue_invoice, void_invoice, record_payment, issue_receipt, record_refund,
 * advance_refund and record_supplier_payment decide every write (CREATE_INVOICE, VOID_INVOICE, RECORD_PAYMENT,
 * CREATE_RECEIPT, RECORD_REFUND, the tenant, the amounts and the states). RLS shows a finance row to
 * VIEW_FINANCIAL_DOCUMENTS, or through a booking the caller sees. Balances come from the customer_outstanding and
 * supplier_outstanding views; supplier_outstanding refuses a caller without VIEW_FINANCIAL_DOCUMENTS, so it is read
 * only for that key. The currency is never the browser's: an invoice, refund or supplier payment takes the company's,
 * a payment its invoice's.
 */
const INVOICE_ROW =
  "id, invoice_number, status_code, invoice_date, due_date, total_amount, currency_code, created_at, customer:customers!invoices_customer_id_fkey(id, full_name)";

/** Cents, so sums of money stay exact. */
const cents = (value: number | string | null) => Math.round(Number(value ?? 0) * 100);

/** Invoices as the caller may see them, newest first (or soonest due, or largest): all, one status or one customer's; `q` matches the number or the customer. */
export async function listInvoices({ status, page, customerId, q = "", sort = "newest" }: DeskList<InvoiceStatus> & { sort?: SortOf<"invoices"> }) {
  let query = (await database()).from("invoices").select(INVOICE_ROW, { count: "exact" }).eq("is_archived", false);
  // Nothing in the database turns an unpaid invoice "overdue" when its day passes, so the filter reads the due date.
  if (status === "overdue") query = query.in("status_code", PAYABLE_INVOICE_STATUSES).lt("due_date", zonedDay(new Date().toISOString()));
  else if (status) query = query.eq("status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (q) query = query.or(ilikeAny(["invoice_number"], q) + (await customerClause(q)));
  if (sort === "due") query = query.order("due_date", { ascending: true, nullsFirst: false });
  else if (sort === "amount") query = query.order("total_amount", { ascending: false });
  const ordered = query.order("created_at", { ascending: false }).order("id");
  return listed("invoices", page, (from, to) => ordered.range(from, to));
}

/** One receipt with the payment it proves and the invoices that payment settles; the branch is the first invoice's booking's. */
export const getReceipt = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const { data, error } = await (await database())
    .from("receipts")
    .select(
      "id, receipt_number, issued_at, payment:payments!receipts_payment_id_fkey(id, amount, currency_code, payment_method_code, reference_number, paid_at, customer:customers!payments_customer_id_fkey(id, full_name), allocations:payment_allocations!payment_allocations_payment_id_fkey(invoice:invoices!payment_allocations_invoice_id_fkey(id, invoice_number, booking:bookings!invoices_booking_id_fkey(branch_id))))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the receipt", error);
  if (!data?.payment) return null;
  const { payment, ...receipt } = data;
  const invoices = payment.allocations.flatMap((a) => (a.invoice ? [a.invoice] : []));
  return { receipt, payment, invoices, branchId: invoices[0]?.booking?.branch_id ?? null };
});

/**
 * One invoice with its booking, its payments (each with its receipts) in the order they were made, what is paid and
 * outstanding by the database's own rule (allocations in the invoice currency), and the history of the invoice, its
 * payments and its receipts; null when RLS hides it or it is archived.
 */
export const getInvoice = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select(
      `${INVOICE_ROW}, voided_at, void_reason, updated_at, booking:bookings!invoices_booking_id_fkey(id, title, booking_reference, branch_id), author:users!invoices_created_by_fkey(full_name)`,
    )
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (error) fail("the invoice", error);
  if (!invoice) return null;
  const allocations = await supabase
    .from("payment_allocations")
    .select(
      "id, allocated_amount, allocated_amount_invoice_currency, created_at, payment:payments!payment_allocations_payment_id_fkey(id, amount, currency_code, payment_method_code, reference_number, paid_at, receipts:receipts!receipts_payment_id_fkey(id, receipt_number, issued_at))",
    )
    .eq("invoice_id", id)
    .order("created_at")
    .order("id");
  if (allocations.error) fail("the invoice payments", allocations.error);
  const paidCents = allocations.data.reduce((sum, a) => sum + cents(a.allocated_amount_invoice_currency ?? a.allocated_amount), 0);
  const payments = allocations.data.flatMap((a) => (a.payment ? [a.payment] : []));
  const paymentIds = payments.map((p) => p.id);
  const receiptIds = payments.flatMap((p) => p.receipts.map((r) => r.id));
  const history = await eventsFor(
    `and(entity_type.eq.invoice,entity_id.eq.${id})` +
      (paymentIds.length ? `,and(entity_type.eq.payment,entity_id.in.(${paymentIds.join(",")}))` : "") +
      (receiptIds.length ? `,and(entity_type.eq.receipt,entity_id.in.(${receiptIds.join(",")}))` : ""),
  );
  return { invoice, payments, paid: paidCents / 100, outstanding: Math.max(0, cents(invoice.total_amount) - paidCents) / 100, ...history };
});

/** What an invoice holds now: how a refused move tells a replay from an invoice that changed. */
export async function getInvoiceState(id: string) {
  const { data, error } = await (await database()).from("invoices").select("status_code").eq("id", id).maybeSingle();
  if (error) return null;
  return data;
}

const REFUND_ROW =
  "id, amount, currency_code, refund_status_code, refund_reason_code, requested_at, created_at, customer:customers!refunds_customer_id_fkey(id, full_name)";

/** What a refund pays, for `refundHeld`. */
const REFUND_HELD = "payment_direction_code, customer_id, supplier_id, exact_amount:amount::text, currency_code";

/** Refunds as the caller may see them, newest (or last changed) first: all, one status or one customer's; `q` matches the customer. */
export async function listRefunds({ status, page, customerId, q = "", sort = "newest" }: DeskList<RefundStatus> & { sort?: SortOf<"refunds"> }) {
  let query = (await database()).from("refunds").select(REFUND_ROW, { count: "exact" });
  if (status) query = query.eq("refund_status_code", status);
  if (customerId) query = query.eq("customer_id", customerId);
  if (q) {
    // A refund has no text of its own: only its customer matches, and no matching customer is no refund.
    const clause = await customerClause(q);
    if (!clause) return { rows: [], total: 0 };
    query = query.or(clause.slice(1));
  }
  query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
  const ordered = query.order("id");
  return listed("refunds", page, (from, to) => ordered.range(from, to));
}

/** One refund with its booking, the payment it returns and its history; null when RLS hides it. */
export const getRefund = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const { data: refund, error } = await (await database())
    .from("refunds")
    .select(
      `${REFUND_ROW}, ${REFUND_HELD}, updated_at, completed_at, booking:bookings!refunds_booking_id_fkey(id, title, booking_reference), payment:payments!refunds_original_payment_id_fkey(id, amount, currency_code, paid_at, reference_number), author:users!refunds_created_by_fkey(full_name)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the refund", error);
  if (!refund) return null;
  const [posting, history] = await Promise.all([getMoneyPosting("refund", id), eventsFor(`and(entity_type.eq.refund,entity_id.eq.${id})`)]);
  return { refund, posting, ...history };
});

/** The account a payment or a refund moved through, its rate and its mark; null for a reader without VIEW_FINANCIAL_DOCUMENTS. */
export async function getMoneyPosting(kind: "payment" | "refund", id: string) {
  const { data, error } = await (await database()).rpc("money_posting", { p_kind: kind, p_id: id }).maybeSingle();
  if (error) fail("the account of this money", error);
  return data;
}

/** Where a refund stands and what it pays now, for the same check on a refund move; its posting is null when this reader does not get to see it, or when the refund was saved while it was read. */
export async function getRefundState(id: string) {
  const now = await rowWith(
    async () => (await (await database()).from("refunds").select(`refund_status_code, updated_at, ${REFUND_HELD}`).eq("id", id).maybeSingle()).data,
    () => getMoneyPosting("refund", id).catch(() => null),
  );
  return now && { refund_status_code: now.row.refund_status_code, held: refundHeld(now.row), posting: now.beside };
}

const SUPPLIER_PAYMENT_ROW =
  "id, amount, currency_code, payment_method_code, reference_number, paid_at, created_at, supplier:suppliers!payments_supplier_id_fkey(id, name), author:users!payments_created_by_fkey(full_name)";

/** Payments made to suppliers, newest (or largest) first; `q` matches the reference or the supplier's name. */
export async function listSupplierPayments({ page, q = "", sort = "newest" }: { page: ListPage; q?: string; sort?: SortOf<"supplier_payments"> }) {
  const supabase = await database();
  let query = supabase.from("payments").select(SUPPLIER_PAYMENT_ROW, { count: "exact" }).eq("payment_direction_code", "supplier_payment");
  if (q) {
    const suppliers = await supabase.from("suppliers").select("id").ilike("name", `%${q.replace(/[%_\\]/g, "\\$&")}%`).limit(50);
    if (suppliers.error) fail("suppliers", suppliers.error);
    const clause = suppliers.data.length ? `,supplier_id.in.(${suppliers.data.map((s) => s.id).join(",")})` : "";
    query = query.or(ilikeAny(["reference_number"], q) + clause);
  }
  if (sort === "amount") query = query.order("amount", { ascending: false });
  const ordered = query.order("paid_at", { ascending: false }).order("id");
  return listed("supplier payments", page, (from, to) => ordered.range(from, to));
}

/** What customers owe, largest first, one row per customer and currency with a balance; `q` matches the name. */
export async function listCustomerOutstanding({ page, q = "" }: { page: number; q?: string }) {
  let query = (await database())
    .from("customer_outstanding")
    .select("customer_id, full_name, currency_code, invoiced_amount, paid_amount, refunded_amount, outstanding_balance", { count: "exact" })
    .neq("outstanding_balance", 0);
  if (q) query = query.or(ilikeAny(["full_name"], q));
  const ordered = query.order("outstanding_balance", { ascending: false }).order("customer_id").order("currency_code");
  return listed("customer balances", page, (from, to) => ordered.range(from, to));
}

const DEBT_AGE_ROW = "customer_id, full_name, currency_code, not_late, late_1_30, late_31_60, late_61_90, late_over_90, other_amount, outstanding_balance, oldest_due_date";
// A view's columns are nullable to the generated types; customer_debt_age fills every one but the oldest due day.
export type DebtAgeRow = { customer_id: string; full_name: string; currency_code: string; oldest_due_date: string | null } & Omit<DebtAgeTotal, "currency_code">;
export type DebtAgeTotal = ReturnType<typeof debtTotals>[number];

/** What customers still owe by how late it is, the longest overdue first, and the company's totals whatever is searched. */
export async function listDebtAge({ page, q = "" }: { page: number; q?: string }) {
  const db = await database();
  let query = db.from("customer_debt_age").select(DEBT_AGE_ROW, { count: "exact" });
  if (q) query = query.or(ilikeAny(["full_name"], q));
  const ordered = query.order("oldest_due_date", { nullsFirst: false }).order("outstanding_balance", { ascending: false }).order("customer_id").order("currency_code");
  const [{ rows, total }, all] = await Promise.all([
    listed("debt ages", page, (from, to) => ordered.range(from, to)),
    everyRow("the debt totals", (from, to) =>
      db.from("customer_debt_age").select(DEBT_AGE_ROW, { count: "exact" }).order("customer_id").order("currency_code").range(from, to),
    ),
  ]);
  const collectors = await collectorsOf([...new Set((rows as DebtAgeRow[]).map((row) => row.customer_id))]);
  return { rows: rows as DebtAgeRow[], total, totals: debtTotals(all as DebtAgeRow[]), collectors };
}

export type Collectors = Awaited<ReturnType<typeof collectorsOf>>;

/** Who collects these customers' debts: the open "collect payment" task due first that names someone, as RLS shows it. */
async function collectorsOf(customers: string[]) {
  const found = new Map<string, { name: string; due: string | null }>();
  if (!customers.length) return found;
  const { data, error } = await (await database())
    .from("tasks")
    .select("related_entity_id, due_at, owner:users!tasks_owner_user_id_fkey(full_name), department:departments!tasks_owner_department_id_fkey(name)")
    .eq("related_entity_type", "customer")
    .eq("task_type_code", COLLECT_TASK)
    .eq("is_archived", false)
    .in("task_status_code", [...OPEN_TASK_STATUSES])
    .in("related_entity_id", customers)
    .order("due_at", { ascending: true, nullsFirst: false })
    .order("id");
  if (error) fail("collection tasks", error);
  for (const task of data) {
    const name = task.owner?.full_name ?? task.department?.name;
    if (name && task.related_entity_id && !found.has(task.related_entity_id)) found.set(task.related_entity_id, { name, due: task.due_at });
  }
  return found;
}

/** What the company owes suppliers, largest first; only for VIEW_FINANCIAL_DOCUMENTS, as supplier_balance refuses anyone else. */
export async function listSupplierOutstanding({ page, q = "" }: { page: number; q?: string }) {
  let query = (await database())
    .from("supplier_outstanding")
    .select("supplier_id, supplier_name, currency_code, cost_amount, paid_amount, outstanding_payable", { count: "exact" })
    .neq("outstanding_payable", 0);
  if (q) query = query.or(ilikeAny(["supplier_name"], q));
  const ordered = query.order("outstanding_payable", { ascending: false }).order("supplier_id").order("currency_code");
  return listed("supplier balances", page, (from, to) => ordered.range(from, to));
}

/** What the finance screens offer: the codes, the company currency, the active suppliers and the caller's finance permissions. */
export async function getFinanceOptions() {
  const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["payment_method", "refund_reason_code", "expense_category"]), getTenantCurrency()]);
  return {
    keys,
    currency,
    methods: codes.get("payment_method") ?? [],
    refundReasons: codes.get("refund_reason_code") ?? [],
    expenseCategories: codes.get("expense_category") ?? [],
    mayInvoice: keys.has("CREATE_INVOICE"),
    mayVoid: keys.has("VOID_INVOICE"),
    mayPay: keys.has("RECORD_PAYMENT"),
    mayReceipt: keys.has("CREATE_RECEIPT"),
    mayRefund: keys.has("RECORD_REFUND"),
    mayView: keys.has("VIEW_FINANCIAL_DOCUMENTS"),
  };
}

/** The active suppliers by name, for a supplier payment to name. */
export async function getSupplierChoices() {
  const { data, error } = await (await database()).from("suppliers").select("id, name").eq("is_archived", false).order("name").order("id");
  if (error) fail("suppliers", error);
  return data;
}

/**
 * Who an invoice or refund is for: a customer the caller sees, with up to 50 of their bookings and customer payments
 * (newest first) to name; null when RLS hides the customer. The actions check a named booking or payment against these.
 */
export async function getFinanceParties(customerId: string) {
  if (!isUuid(customerId)) return null;
  const supabase = await database();
  const [customer, bookings, payments] = await Promise.all([
    supabase.from("customers").select("id, full_name").eq("id", customerId).eq("is_archived", false).maybeSingle(),
    supabase.from("bookings").select("id, title, booking_reference").eq("customer_id", customerId).eq("is_archived", false).order("created_at", { ascending: false }).limit(50),
    supabase
      .from("payments")
      .select("id, amount, currency_code, paid_at, reference_number")
      .eq("customer_id", customerId)
      .eq("payment_direction_code", "customer_payment")
      .order("paid_at", { ascending: false })
      .limit(50),
  ]);
  if (customer.error || bookings.error || payments.error) fail("the customer's finance", customer.error || bookings.error || payments.error);
  if (!customer.data) return null;
  return { customer: customer.data, bookings: bookings.data, payments: payments.data };
}

/** The newest row of a replay check, or null. */
async function newest<R>(query: PromiseLike<{ data: R[] | null; error: unknown }>, what: string) {
  const { data, error } = await query;
  if (error) fail(what, error);
  return data?.[0] ?? null;
}

/**
 * Whether the booking and the payment an invoice or refund names belong to its customer: create_invoice and
 * record_refund check only the tenant, so the action checks the rest before it writes (CR batch: in the database).
 */
export async function financeLinksFit({ customerId, bookingId, paymentId }: { customerId: string; bookingId: string | null; paymentId?: string | null }) {
  const supabase = await database();
  const [booking, payment] = await Promise.all([
    bookingId ? supabase.from("bookings").select("customer_id").eq("id", bookingId).maybeSingle() : null,
    paymentId ? supabase.from("payments").select("customer_id").eq("id", paymentId).eq("payment_direction_code", "customer_payment").maybeSingle() : null,
  ]);
  if (booking?.error || payment?.error) fail("the finance links", booking?.error || payment?.error);
  return (!booking || booking.data?.customer_id === customerId) && (!payment || payment.data?.customer_id === customerId);
}

export type InvoiceRow = Awaited<ReturnType<typeof listInvoices>>["rows"][number];
export type RefundRow = Awaited<ReturnType<typeof listRefunds>>["rows"][number];
export type SupplierPaymentRow = Awaited<ReturnType<typeof listSupplierPayments>>["rows"][number];

/**
 * The signed-in employee's own sold items in [from, to), newest first, read whole (everyRow) so totals are never a part.
 * my_sales_performance is security_invoker and answers only the caller's rows; this read takes the selling side and the
 * employee's commission only: cost, gross profit and company profit are never selected.
 */
export async function listMySales({ from, to }: { from: string; to: string }) {
  const supabase = await database();
  const [rows, currency] = await Promise.all([
    everyRow("my sales", (start, end) =>
      supabase
        .from("my_sales_performance")
        .select(
          "booking_item_id, booking_id, booking_reference, booking_title, customer_name, service_type_code, base_status_code, currency_code, sold_at, selling_amount, employee_commission",
          { count: "exact" },
        )
        .gte("sold_at", from)
        .lt("sold_at", to)
        .order("sold_at", { ascending: false })
        .order("booking_item_id")
        .range(start, end),
    ),
    getTenantCurrency(),
  ]);
  return { rows, currency };
}

/**
 * What each seller sold in [from, to), per currency, largest first: the company's, or one branch's. The database
 * function adds up and authorises it (VIEW_FINANCIAL_DOCUMENTS); cancelled and archived items are left out there.
 */
export async function listTeamSales({ from, to, branch }: { from: string; to: string; branch?: string }) {
  const supabase = await database();
  const [{ data, error }, currency] = await Promise.all([
    supabase.rpc("team_sales_performance", { p_from: from, p_to: to, ...(branch ? { p_branch_id: branch } : {}) }),
    getTenantCurrency(),
  ]);
  if (error) fail("team sales", error);
  return { rows: data, currency };
}

/**
 * Sales, cost and profit in [from, to) per booking, supplier, seller or month and currency: months in order, anything
 * else by sales, largest first. margin_report adds up and authorises it (VIEW_FINANCIAL_DOCUMENTS).
 */
export async function listMargins({ by, from, to, branch }: { by: MarginGroup; from: string; to: string; branch?: string }) {
  const supabase = await database();
  const [rows, currency] = await Promise.all([
    everyRow("margins", (first, last) =>
      supabase
        .rpc("margin_report", { p_by: by, p_from: from, p_to: to, ...(branch ? { p_branch_id: branch } : {}) }, { count: "exact" })
        .order("group_key")
        .order("currency_code")
        .range(first, last),
    ),
    getTenantCurrency(),
  ]);
  return { rows: by === "month" ? rows : rows.sort((a, b) => Number(b.selling_total) - Number(a.selling_total)), currency };
}

/** Money in and out on one Cairo day per branch and currency (daily_cash_summary, VIEW_FINANCIAL_DOCUMENTS). */
export async function getDailyCash({ date, branch }: { date: string; branch?: string }) {
  const { data, error } = await (await database()).rpc("daily_cash_summary", { p_date: date });
  if (error) fail("the day's cash", error);
  return branch ? data.filter((row) => row.branch_id === branch) : data;
}

type StatementParty = "customer" | "supplier";

/**
 * Whose statement it is, and the currencies it can be read in: the company's first, then any other the party has a
 * balance in. Null when RLS hides the party.
 */
export async function getStatementParty(party: StatementParty, id: string) {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const [record, balances, currency] = await Promise.all([
    party === "customer"
      ? supabase.from("customers").select("id, name:full_name, branch_id").eq("id", id).maybeSingle()
      : supabase.from("suppliers").select("id, name, branch_id:internal_branch_id").eq("id", id).maybeSingle(),
    party === "customer"
      ? supabase.from("customer_outstanding").select("currency_code").eq("customer_id", id)
      : supabase.from("supplier_outstanding").select("currency_code").eq("supplier_id", id),
    getTenantCurrency(),
  ]);
  if (record.error || balances.error) fail("the statement's party", record.error || balances.error);
  if (!record.data) return null;
  const currencies = [...new Set([currency, ...balances.data.map((b) => b.currency_code).sort()])].filter((c) => c !== null);
  return { ...record.data, currencies };
}

/** Every line of one party's statement in one currency, opening to closing balance (account_statement, VIEW_FINANCIAL_DOCUMENTS). */
export async function getStatement({ party, id, currency, from, to }: { party: StatementParty; id: string; currency: string; from: string; to: string }) {
  const supabase = await database();
  return everyRow("the statement", (first, last) =>
    supabase
      .rpc("account_statement", { p_party: party, p_party_id: id, p_currency_code: currency, p_from: from, p_to: to }, { count: "exact" })
      .order("line_no")
      .range(first, last),
  );
}

/** The month's sales targets and what each employee sold against them: everyone's for managers and finance, else the caller's own. */
export async function listSalesTargets(month: string) {
  const { data, error } = await (await database()).rpc("sales_target_progress", { p_month: month });
  if (error) fail("sales targets", error);
  return data;
}

/*
 * Company admin (FE-9): staff, their roles and placements, branches and departments, and the role catalog. RLS lets
 * every member of the company read its staff and structure; the writes need MANAGE_USERS, MANAGE_BRANCHES or
 * MANAGE_DEPARTMENTS (checked again by each function), and another member's itemised permissions need
 * MANAGE_PERMISSIONS (effective_permissions). The pages only offer what these keys allow.
 */

/** A role grant counts while it is active and inside its start and end (as has_permission reads it). */
const live = (grant: { is_active: boolean; starts_at: string; ends_at: string | null }, now: number) =>
  grant.is_active && Date.parse(grant.starts_at) <= now && (grant.ends_at === null || Date.parse(grant.ends_at) > now);

export async function getAdminOptions() {
  const [keys, codes] = await Promise.all([getPermissionKeys(), catalogCodes(["department_type", "branch_transfer_type"])]);
  return {
    departmentTypes: codes.get("department_type") ?? [],
    transferTypes: codes.get("branch_transfer_type") ?? [],
    mayManageUsers: keys.has("MANAGE_USERS"),
    mayManageBranches: keys.has("MANAGE_BRANCHES"),
    mayManageHolidays: keys.has("MANAGE_BRANCHES") || keys.has("MANAGE_TENANT_SETTINGS"),
    mayManageDepartments: keys.has("MANAGE_DEPARTMENTS"),
    mayReadPermissions: keys.has("MANAGE_PERMISSIONS"),
  };
}

const STAFF_ROW =
  "id, full_name, email, is_active, auth_user_id, grants:user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)), placements:user_branch_assignments!user_branch_assignments_user_id_fkey(is_primary, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(id, name))";

/**
 * Every member of the company by name, read whole (a company's staff is small): whether they can sign in yet (an
 * invited member has no login until they accept), their live roles and their open primary branch.
 */
export async function listStaff() {
  const supabase = await database();
  const rows = await everyRow("staff", (from, to) => supabase.from("users").select(STAFF_ROW, { count: "exact" }).order("full_name").order("id").range(from, to));
  const now = Date.now();
  return rows.map((u) => ({
    id: u.id,
    fullName: u.full_name,
    email: u.email,
    isActive: u.is_active,
    invited: u.auth_user_id === null,
    roles: [...new Set(u.grants.filter((g) => live(g, now)).flatMap((g) => (g.role ? [g.role.code] : [])))].sort(),
    branch: u.placements.find((p) => p.is_primary && p.ends_at === null)?.branch ?? null,
  }));
}

/** The company's branches by name, each with its departments; inactive ones are kept and marked. Cached per request. */
export const listBranches = cache(async () => {
  const { data, error } = await (await database())
    .from("branches")
    .select("id, name, slug, primary_phone, address, is_active, departments:departments!departments_branch_id_fkey(id, name, department_type_code, is_active)")
    .order("name")
    .order("id");
  if (error) fail("branches", error);
  return data.map((b) => ({ ...b, departments: [...b.departments].sort((x, y) => x.name.localeCompare(y.name)) }));
});

/** Every branch's opening hours, one row per period. A branch without a row has no fixed hours. */
export const listBranchHours = cache(async () => {
  const supabase = await database();
  return everyRow("the branches' opening hours", (from, to) =>
    supabase
      .from("branch_business_hours")
      .select("id, branch_id, day_of_week, opens_at, closes_at, is_closed", { count: "exact" })
      .order("branch_id")
      .order("day_of_week")
      .order("opens_at")
      .order("id")
      .range(from, to),
  );
});

/** The company's holidays; no branch means the whole company. */
export const listHolidays = cache(async () => {
  const supabase = await database();
  return everyRow("the holidays", (from, to) =>
    supabase
      .from("holidays")
      .select("id, branch_id, name, holiday_date, is_recurring", { count: "exact" })
      .order("holiday_date")
      .order("name")
      .order("id")
      .range(from, to),
  );
});

/** The active branches and their active departments, for the scope of a role and the place of a placement. */
async function structureChoices() {
  const branches = await listBranches();
  return branches.filter((b) => b.is_active).map((b) => ({ id: b.id, name: b.name, departments: b.departments.filter((d) => d.is_active).map((d) => ({ id: d.id, name: d.name })) }));
}

/** The roles a company can grant and the permissions each one carries, grouped as the permission catalog groups them. */
export async function listRoles() {
  const { data, error } = await (await database())
    .from("roles")
    .select("code, is_active, grants:role_permissions(permission:permissions!role_permissions_permission_id_fkey(key, capability_group, is_active))")
    .order("code");
  if (error) fail("roles", error);
  return data.map((r) => ({
    code: r.code,
    isActive: r.is_active,
    permissions: r.grants
      .flatMap((g) => (g.permission?.is_active ? [{ key: g.permission.key, group: g.permission.capability_group ?? "" }] : []))
      .sort((a, b) => a.group.localeCompare(b.group) || a.key.localeCompare(b.key)),
  }));
}

export type MemberPermission = { key: string; group: string; effective: boolean; fromRole: boolean; grant: boolean; deny: boolean; planAllows: boolean };

/** Keys only the platform grants (guard_platform_permission_grant refuses them), so a company form never offers them. */
const PLATFORM_KEYS = new Set(["MANAGE_SUBSCRIPTION", "REVIEW_SUBSCRIPTION_PAYMENT"]);

/**
 * Whether the viewer may tick a key (G20): in the plan, not switched off for the company, theirs to give (coversKey),
 * not platform-only. The database still decides.
 */
export function mayChangePermission(p: { key: string; planAllows: boolean; companyOff: boolean }, mayGive: (key: string) => boolean) {
  return p.planAllows && !p.companyOff && mayGive(p.key) && !PLATFORM_KEYS.has(p.key);
}

/** The keys some role in use carries. */
const carriedKeys = (roles: Awaited<ReturnType<typeof listRoles>>) => new Set(roles.flatMap((r) => (r.isActive ? r.permissions.map((p) => p.key) : [])));

/** One member's permissions; without an id the caller's own, which everyone may read. */
async function memberPermissions(id?: string): Promise<MemberPermission[]> {
  const { data, error } = await (await database()).rpc("effective_permissions", { p_user_id: id });
  if (error) fail("the member's permissions", error);
  return data
    .map((p) => ({ key: p.permission_key, group: p.capability_group ?? "", effective: p.effective, fromRole: p.from_role, grant: p.user_grant, deny: p.user_deny, planAllows: p.plan_allows }))
    .sort((a, b) => a.group.localeCompare(b.group) || a.key.localeCompare(b.key));
}

/** The keys a member can use now, as the database computes them: what copying their access offers for review. */
export async function getUsableKeys(id: string) {
  return (await memberPermissions(id)).filter((p) => p.effective).map((p) => p.key);
}

/**
 * What the caller can use and why not the rest. Only a holder of the features key may read the company's switches, so a
 * switched-off feature is told by what is left: held, in the plan, and still not usable.
 */
export async function getMyAccess(mayReadFeatures: boolean) {
  const [rows, catalog] = await Promise.all([memberPermissions(), mayReadFeatures ? getFeatures() : null]);
  const placed = new Map(catalog?.features.map((f) => [f.key, f.group]));
  return {
    groups: catalog?.groups ?? [],
    permissions: rows
      .filter((p) => p.effective || !PLATFORM_KEYS.has(p.key))
      .map((p) => ({ ...p, group: placed.get(p.key) ?? (p.group || OTHER_GROUP), companyOff: (p.grant || p.fromRole) && !p.deny && p.planAllows && !p.effective, mayChange: false })),
  };
}

/** The features a company can use, with the group each is listed under, and the groups in the company's order. */
export const getFeatures = cache(async (): Promise<{ features: Feature[]; groups: FeatureGroup[] }> => {
  const supabase = await database();
  const [catalog, groups] = await Promise.all([supabase.rpc("feature_catalog"), supabase.rpc("feature_group_list")]);
  if (catalog.error || groups.error) fail("the features", catalog.error || groups.error);
  return {
    features: catalog.data.map((f) => ({
      key: f.permission_key,
      builtIn: f.built_in_group,
      group: f.group_code,
      isOn: f.is_enabled,
      canSwitchOff: f.can_switch_off,
      planAllows: f.plan_allows,
    })),
    groups: groups.data.filter((g) => g.is_active).map((g) => ({ code: g.code, name: g.name, sortOrder: g.sort_order, isBuiltIn: g.is_built_in })),
  };
});

/** A choice of a company list. `original` is the built-in name behind it, or null for one the company added. */
export type ListValue = { list: CompanyList; code: string; label: string; original: string | null; sortOrder: number; isActive: boolean };

/** Every choice of the lists a company can word itself, in its own order, read whole: a part would hide a list. */
export async function getLists(): Promise<ListValue[]> {
  const supabase = await database();
  const [values, builtIn] = await Promise.all([
    everyRow(
      "the lists",
      (from, to) => supabase.rpc("list_values", undefined, { count: "exact" }).order("list_code").order("sort_order").order("label").order("code").range(from, to),
      Infinity,
    ),
    supabase.from("catalog_values").select("catalog_type_code, code, label").is("tenant_id", null).in("catalog_type_code", Object.keys(COMPANY_LISTS)),
  ]);
  if (builtIn.error) fail("the lists", builtIn.error);
  const originals = new Map(builtIn.data.map((v) => [`${v.catalog_type_code}.${v.code}`, v.label]));
  return values.flatMap((v) =>
    isCompanyList(v.list_code)
      ? [{ list: v.list_code, code: v.code, label: v.label, original: originals.get(`${v.list_code}.${v.code}`) ?? null, sortOrder: v.sort_order, isActive: v.is_active }]
      : [],
  );
}

type Database = Awaited<ReturnType<typeof database>>;
type Named = { id: string; name: string | null; /** The record whose page shows it, when that is another one. */ shownOn?: string };
type NameRead = (supabase: Database, ids: string[]) => PromiseLike<{ data: Named[] | null; error: unknown }>;

const byCustomer = (rows: { id: string; customer: { full_name: string } | null }[] | null) => rows?.map((r) => ({ id: r.id, name: r.customer?.full_name ?? null })) ?? null;

/** How a record of each kind is called, read under RLS: a record the reader may not see stays unnamed and unlinked. */
const NAMES: Partial<Record<RecordKind, NameRead>> = {
  customer: (db, ids) => db.from("customers").select("id, name:full_name").in("id", ids),
  lead: (db, ids) => db.from("leads").select("id, name:title").in("id", ids),
  quotation: (db, ids) => db.from("quotations").select("id, name:quotation_number").in("id", ids),
  booking: (db, ids) => db.from("bookings").select("id, name:booking_reference").in("id", ids),
  booking_item: async (db, ids) => {
    const { data, error } = await db.from("booking_items").select("id, booking:bookings(id, booking_reference)").in("id", ids);
    return { data: data?.map((r) => ({ id: r.id, name: r.booking?.booking_reference ?? null, shownOn: r.booking?.id })) ?? null, error };
  },
  invoice: (db, ids) => db.from("invoices").select("id, name:invoice_number").in("id", ids),
  receipt: (db, ids) => db.from("receipts").select("id, name:receipt_number").in("id", ids),
  complaint: (db, ids) => db.from("complaints").select("id, name:title").in("id", ids),
  service_request: (db, ids) => db.from("service_requests").select("id, name:title").in("id", ids),
  document: (db, ids) => db.from("documents").select("id, name:title").in("id", ids),
  supplier: (db, ids) => db.from("suppliers").select("id, name").in("id", ids),
  user: (db, ids) => db.from("users").select("id, name:full_name").in("id", ids),
  branch: (db, ids) => db.from("branches").select("id, name").in("id", ids),
  department: (db, ids) => db.from("departments").select("id, name").in("id", ids),
  passenger: (db, ids) => db.from("passengers").select("id, name:full_name").in("id", ids),
  task: (db, ids) => db.from("tasks").select("id, name:title").in("id", ids),
  marketing_campaign: (db, ids) => db.from("marketing_campaigns").select("id, name:campaign_name").in("id", ids),
  conversation: async (db, ids) => {
    const { data, error } = await db.from("conversations").select("id, customer:customers(full_name)").in("id", ids);
    return { data: byCustomer(data), error };
  },
  refund: async (db, ids) => {
    const { data, error } = await db.from("refunds").select("id, customer:customers(full_name)").in("id", ids);
    return { data: byCustomer(data), error };
  },
  payment: (db, ids) => db.from("payments").select("id, name:reference_number").in("id", ids),
  company_asset: (db, ids) => db.from("company_assets").select("id, name").in("id", ids),
  financial_account: (db, ids) => db.from("financial_accounts").select("id, name").in("id", ids),
  feature_group: (db, ids) => db.from("feature_groups").select("id, name").in("id", ids),
  tenant_feature: async (db, ids) => {
    const { data, error } = await db.from("tenant_features").select("id, feature:permissions(key)").in("id", ids);
    return { data: data?.map((r) => ({ id: r.id, name: r.feature?.key ?? null })) ?? null, error };
  },
};

/** The records a request may name at once: their ids travel in its address. */
const NAMES_AT_ONCE = 100;

/** The records some entries are about, by id: each one's name, and its page when it has one. */
async function recordsOf(entries: { entity_type: string; entity_id: string | null }[]) {
  const supabase = await database();
  const ids = new Map<RecordKind, Set<string>>();
  for (const { entity_type: kind, entity_id: id } of entries) {
    if (id && isRecordKind(kind)) ids.set(kind, (ids.get(kind) ?? new Set()).add(id));
  }
  const records = new Map<string, { name: string | null; href: string | null }>();
  await Promise.all(
    [...ids].map(async ([kind, set]) => {
      const read = NAMES[kind];
      if (!read) return;
      const all = [...set];
      for (let at = 0; at < all.length; at += NAMES_AT_ONCE) {
        const { data, error } = await read(supabase, all.slice(at, at + NAMES_AT_ONCE));
        if (error || !data) fail("the records of the activity log", error);
        const path = RECORD_KINDS[kind];
        for (const r of data) records.set(r.id, { name: r.name, href: path ? `${path}/${r.shownOn ?? r.id}` : null });
      }
    }),
  );
  return records;
}

export type ActivityRow = Entry & { seq: number; created_at: string; actor_user_id: string | null; actor_name: string | null; entity_id: string | null };

/** Entries on one page of the activity log. */
const LOG_PAGE = 50;

/** The log's own read, newest first: the database checks the key and keeps to the caller's company. */
async function activityRows(filter: LogFilter, limit: number): Promise<ActivityRow[]> {
  const { data, error } = await (await database()).rpc("activity_log", {
    p_user_id: filter.person,
    p_event_type_code: filter.event,
    p_entity_type: filter.kind,
    p_from: filter.from,
    p_to: filter.to,
    p_before: filter.before,
    p_limit: limit,
  });
  if (error) fail("the activity log", error);
  return data;
}

/** The fields some entries changed, by entry. Only the events and fields activity.ts names, under the events' own read rule. */
async function fieldChangesOf(entries: ActivityRow[]) {
  const seqs = entries.filter((e) => showsFields(e.event_type_code)).map((e) => e.seq);
  const changes = new Map<number, FieldChange[]>();
  if (!seqs.length) return changes;
  const supabase = await database();
  for (let at = 0; at < seqs.length; at += NAMES_AT_ONCE) {
    const { data, error } = await supabase
      .from("events")
      .select("seq, event_type_code, previous:payload->previous, current:payload->current")
      .in("seq", seqs.slice(at, at + NAMES_AT_ONCE));
    if (error) fail("the changed fields of the activity log", error);
    for (const e of data) changes.set(e.seq, fieldChanges(e.event_type_code, e.previous, e.current));
  }
  return changes;
}

/** One page of the activity log, what its records are called and what changed in them, and where the older entries start (null when there are none). */
export async function getActivity(filter: LogFilter) {
  const read = await activityRows(filter, LOG_PAGE + 1);
  const rows = read.slice(0, LOG_PAGE);
  const [records, changes] = await Promise.all([recordsOf(rows), fieldChangesOf(rows)]);
  return { rows, records, changes, older: read.length > LOG_PAGE ? rows[LOG_PAGE - 1].seq : null };
}

/** Every entry the filter matches, for the file; null when there are more than one file may hold, so a part never passes for the whole. */
export async function getAllActivity(filter: LogFilter) {
  const rows: ActivityRow[] = [];
  for (let before = filter.before; ; before = rows[rows.length - 1].seq) {
    const read = await activityRows({ ...filter, before }, PAGE_ROWS);
    rows.push(...read);
    if (rows.length > MOST_ROWS) return null;
    if (read.length < PAGE_ROWS) {
      const [records, changes] = await Promise.all([recordsOf(rows), fieldChangesOf(rows)]);
      return { rows, records, changes };
    }
  }
}

/** The kinds of event the log's filter offers. */
export const getEventTypes = async () => (await catalogCodes(["event_type"])).get("event_type") ?? [];

/** People across the features table at once: few enough to read side by side. */
export const MEMBERS_PER_PAGE = 8;

/**
 * The active members by name, a few at a time, each with the features they can use now and whether the viewer may
 * change them (reach.ts). The database decides every change again.
 */
export async function listMemberFeatures({ page, q }: { page: number; q: string | null }) {
  const supabase = await database();
  const viewer = await getStaff();
  if (!viewer) return { members: [], total: 0, mayGive: () => false };
  let query = supabase
    .from("users")
    .select(
      "id, full_name, grants:user_role_assignments!user_role_assignments_user_id_fkey(scope_type, branch_id, department_id, is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)), placements:user_branch_assignments!user_branch_assignments_user_id_fkey(branch_id, department_id, ends_at)",
      { count: "exact" },
    )
    .eq("is_active", true);
  if (q) query = query.or(ilikeAny(["full_name", "email"], q));
  const { from, to } = pageRange(page, MEMBERS_PER_PAGE);
  const [{ data, count, error }, mine, held, roles] = await Promise.all([
    query.order("full_name").order("id").range(from, to),
    roleGrants(viewer.id),
    getHeldKeys(),
    listRoles(),
  ]);
  if (error) fail("the members", error);
  const now = Date.now();
  const manager = { id: viewer.id, grants: mine };
  const carried = carriedKeys(roles);
  const members = await Promise.all(
    data.map(async (u) => ({
      id: u.id,
      name: u.full_name,
      reached: reaches(manager, u.id, {
        grants: u.grants.filter((g) => live(g, now)).map(roleGrant),
        placements: u.placements
          .filter((p) => p.ends_at === null || Date.parse(p.ends_at) > now)
          .map((p) => ({ scope: "branch" as const, branchId: p.branch_id, departmentId: p.department_id })),
      }),
      on: (await memberPermissions(u.id)).filter((p) => p.effective).map((p) => p.key),
    })),
  );
  return { members, total: count ?? 0, mayGive: (key: string) => coversKey(manager, held, carried, key) };
}

const roleGrant = (g: { scope_type: string; branch_id: string | null; department_id: string | null; role: { code: string } | null }) => ({
  role: g.role?.code ?? "",
  scope: g.scope_type === "branch" || g.scope_type === "department" ? (g.scope_type as "branch" | "department") : ("tenant" as const),
  branchId: g.branch_id,
  departmentId: g.department_id,
});

/** A person's role grants in force now, with the part of the company each one covers. */
async function roleGrants(userId: string) {
  const { data, error } = await (await database())
    .from("user_role_assignments")
    .select("scope_type, branch_id, department_id, is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)")
    .eq("user_id", userId);
  if (error) fail("the role grants", error);
  const now = Date.now();
  return data.filter((g) => live(g, now)).map(roleGrant);
}

/** What a member has open, by kind, as far as the viewer may open it (open_work_counts): what a handover would move. */
const OPEN_WORK = ["lead", "quotation", "booking", "service", "task", "conversation"] as const;

export async function listOpenWork(userId: string) {
  const supabase = await database();
  const { data, error } = await supabase.rpc("open_work_counts", { p_user_id: userId });
  if (error) throw new Error(`open work: ${error.message}`);
  return OPEN_WORK.flatMap((kind) => {
    const row = data.find((r) => r.kind === kind);
    return row ? [{ kind, count: row.open_count }] : [];
  });
}

/**
 * One member as the admin pages show them: every role grant and placement (ended ones kept, newest first), the choices
 * the assign forms offer, what the viewer may change about this member (reach.ts: people below them, in the parts of
 * the company they run), and, with MANAGE_PERMISSIONS, their itemised permissions as the database computes them.
 * Null when RLS hides the member (another company) or the id is not one.
 */
export const getStaffDetail = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const supabase = await database();
  const [viewer, held, options, user, grants, placements, roles, structure] = await Promise.all([
    getStaff(),
    getHeldKeys(),
    getAdminOptions(),
    supabase.from("users").select("id, full_name, email, phone, is_active, auth_user_id, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("user_role_assignments")
      .select(
        "id, scope_type, branch_id, department_id, starts_at, ends_at, is_active, role:roles!user_role_assignments_role_id_fkey(code), branch:branches!user_role_assignments_branch_id_fkey(name), department:departments!user_role_assignments_department_id_fkey(name)",
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("user_branch_assignments")
      .select(
        "id, is_primary, transfer_type_code, branch_id, department_id, starts_at, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(name), department:departments!user_branch_assignments_department_id_fkey(name)",
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    listRoles(),
    structureChoices(),
  ]);
  if (user.error || grants.error || placements.error) fail("the staff member", user.error || grants.error || placements.error);
  if (!user.data || !viewer) return null;
  const now = Date.now();
  const u = user.data;
  const notEnded = (row: { ends_at: string | null }) => row.ends_at === null || Date.parse(row.ends_at) > now;
  const manager = { id: viewer.id, grants: await roleGrants(viewer.id) };
  const position = {
    grants: grants.data.filter((g) => g.is_active && notEnded(g)).map(roleGrant),
    placements: placements.data.filter(notEnded).map((p) => ({ scope: "branch" as const, branchId: p.branch_id, departmentId: p.department_id })),
  };
  const mayManageMember = options.mayManageUsers && managesMember(manager, id, position);
  const roleKeys = roles.filter((r) => r.isActive).map((r) => ({ code: r.code, keys: r.permissions.map((p) => p.key) }));
  const grantable = new Set(roleKeys.filter((r) => managesRole(manager, held, r)).map((r) => r.code));
  let permissions: (MemberPermission & { companyOff: boolean; mayChange: boolean })[] | null = null;
  let featureGroups: FeatureGroup[] = [];
  if (options.mayReadPermissions) {
    const reached = reaches(manager, id, position);
    const [rows, catalog] = await Promise.all([memberPermissions(id), getFeatures()]);
    const features = new Map(catalog.features.map((f) => [f.key, f]));
    const carried = carriedKeys(roles);
    featureGroups = catalog.groups;
    permissions = rows.map((p) => {
      const feature = features.get(p.key);
      const row = { ...p, group: feature?.group ?? (p.group || OTHER_GROUP), companyOff: feature ? !feature.isOn : false };
      return { ...row, mayChange: reached && mayChangePermission(row, (key) => coversKey(manager, held, carried, key)) };
    });
  }
  return {
    options,
    isSelf: viewer.id === id,
    mayManageMember,
    // Handing over what they have open asks the key and the reach over them (hand_over_work), signed in or not.
    mayHandOver: options.mayManageUsers && reaches(manager, id, position),
    // The account itself: suspend or restore it, reset its password or authenticator (request_user_security_action).
    maySecure: options.mayManageUsers && u.auth_user_id !== null && reaches(manager, id, position),
    // A member with no sign-in yet has nothing to reset; they can be sent the invitation instead (the same function).
    mayInvite: options.mayManageUsers && u.auth_user_id === null && u.is_active && reaches(manager, id, position),
    // Suspending a member ends what their roles allow, so it takes every one of those roles (guard_membership_authority).
    maySuspend: position.grants.every((g) => grantable.has(g.role)),
    mayGrantWholeCompany: managesUnit(manager, { scope: "tenant", branchId: null, departmentId: null }),
    user: { id: u.id, fullName: u.full_name, email: u.email, phone: u.phone, isActive: u.is_active, invited: u.auth_user_id === null, createdAt: u.created_at },
    grants: grants.data.map((g) => ({
      id: g.id,
      role: g.role?.code ?? "",
      scope: g.scope_type,
      place: g.department?.name ?? g.branch?.name ?? null,
      startsAt: g.starts_at,
      endsAt: g.ends_at,
      live: live(g, now),
      mayEnd: mayManageMember && live(g, now) && grantable.has(g.role?.code ?? ""),
    })),
    placements: placements.data.map((p) => ({
      id: p.id,
      branch: p.branch?.name ?? "",
      department: p.department?.name ?? null,
      isPrimary: p.is_primary,
      transferType: p.transfer_type_code,
      startsAt: p.starts_at,
      endsAt: p.ends_at,
      open: notEnded(p),
      mayEnd: mayManageMember && notEnded(p),
    })),
    roles: roleKeys.flatMap((r) => (grantable.has(r.code) ? [r.code] : [])),
    structure: structure.flatMap((b) => {
      const whole = managesUnit(manager, { scope: "branch", branchId: b.id, departmentId: null });
      const departments = b.departments.filter((d) => managesUnit(manager, { scope: "department", branchId: b.id, departmentId: d.id }));
      return whole || departments.length > 0 ? [{ ...b, whole, departments }] : [];
    }),
    permissions,
    featureGroups,
  };
});

/**
 * The replay check of create_tenant_user: a member with this email added at or after `since`. The form sends the email
 * in lower case and the company holds one member per lower-cased email.
 */
export async function findNewMember({ email, since }: { email: string; since: string }) {
  const query = (await database()).from("users").select("id").eq("email", email).gte("created_at", since).limit(1);
  return (await newest(query, "recent members"))?.id ?? null;
}

/** The replay check of assign_user_role: the caller's grant of the same role to the member since `since`. */
export async function findOwnGrant({ userId, roleCode, since }: { userId: string; roleCode: string; since: string }) {
  const staff = await getStaff();
  if (!staff) return null;
  const query = (await database())
    .from("user_role_assignments")
    .select("id, role:roles!user_role_assignments_role_id_fkey!inner(code)")
    .eq("assigned_by", staff.id)
    .eq("user_id", userId)
    .eq("role.code", roleCode)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  return (await newest(query, "recent role grants"))?.id ?? null;
}

/** The replay check of assign_user_branch: the caller's placement of the member in the same branch since `since`. */
export async function findOwnPlacement({ userId, branchId, since }: { userId: string; branchId: string; since: string }) {
  const staff = await getStaff();
  if (!staff) return null;
  const query = (await database())
    .from("user_branch_assignments")
    .select("id")
    .eq("created_by", staff.id)
    .eq("user_id", userId)
    .eq("branch_id", branchId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  return (await newest(query, "recent placements"))?.id ?? null;
}

/** The replay check of create_branch: a branch with this slug made at or after `since` (the slug is unique). */
export async function findNewBranch({ slug, since }: { slug: string; since: string }) {
  const query = (await database()).from("branches").select("id").eq("slug", slug).gte("created_at", since).limit(1);
  return (await newest(query, "recent branches"))?.id ?? null;
}

/** The replay check of create_department: an active department of this name in the branch made since `since`. */
export async function findNewDepartment({ branchId, name, since }: { branchId: string; name: string; since: string }) {
  const query = (await database()).from("departments").select("id").eq("branch_id", branchId).eq("name", name).eq("is_active", true).gte("created_at", since).limit(1);
  return (await newest(query, "recent departments"))?.id ?? null;
}

/*
 * F3: the agenda, the departure checklist and the visa board. staff_agenda and visa_application_board return only what
 * RLS lets the caller see; the agenda takes no branch.
 */

/** Everything dated between two Cairo days, each day's whole-day entries first. */
export async function getAgenda({ from, to }: { from: string; to: string }) {
  const supabase = await database();
  return everyRow("the agenda", (first, last) =>
    supabase
      .rpc("staff_agenda", { p_from: from, p_to: to }, { count: "exact" })
      .order("agenda_on")
      .order("starts_at", { nullsFirst: true })
      .order("kind")
      .order("entity_id")
      .range(first, last),
  );
}

/** Each traveller's customer, for the agenda entries that are about a traveller; one the caller may not see is missing. */
export async function getPassengerCustomers(ids: string[]) {
  const supabase = await database();
  const unique = [...new Set(ids)];
  const chunks = Array.from({ length: Math.ceil(unique.length / 100) }, (_, i) => unique.slice(i * 100, i * 100 + 100));
  const parts = await Promise.all(
    chunks.map(async (chunk) => {
      const { data, error } = await supabase.from("passengers").select(`id, customer:customers(id, full_name, ${PHONES})`).in("id", chunk);
      if (error) fail("the travellers' customers", error);
      return data;
    }),
  );
  return new Map(parts.flat().flatMap((p) => (p.customer ? [[p.id, p.customer] as const] : [])));
}

/**
 * The one number a message about this booking may go to, for the customer the message names; null when there is none, when it
 * is another customer's too, or when the booking has passed to another customer since it was read.
 */
export async function getBookingMessageNumber(bookingId: string, customerId: string) {
  // The generated type says text and not null; the database answers null as described.
  const { data, error } = await (await database()).rpc("booking_message_number", { p_booking_id: bookingId, p_customer_id: customerId });
  if (error) fail("the number for messages", error);
  return data as string | null;
}

/** One line of what still stands between a booking and its departure: passports, visas, tickets, suppliers and the balance. */
export type DepartureLine = Schema["public"]["Functions"]["booking_departure_checklist"]["Returns"][number];

/** One booking's readiness light and the checklist it was counted from, from one read, so the two can never disagree. */
export async function getBookingReadiness(bookingId: string) {
  const { data, error } = await (await database()).rpc("booking_readiness", { p_booking_id: bookingId });
  if (error) fail("the booking readiness", error);
  const light = data.at(0);
  return { light, checks: (light?.lines ?? []) as unknown as DepartureLine[] };
}

/** The readiness light of each of these bookings, by booking: its checklist, counted by the database in one call. */
export async function getBookingsReadiness(ids: string[]) {
  if (!ids.length) return new Map<string, never>();
  const { data, error } = await (await database()).rpc("bookings_readiness", { p_booking_ids: ids });
  if (error) fail("the booking readiness", error);
  return new Map(data.map((row) => [row.booking_id, row]));
}
export type BookingLight = Awaited<ReturnType<typeof getBookingsReadiness>> extends Map<string, infer Row> ? Row : never;

/** The visa applications in progress, issued or expired, the longest waiting first. */
export async function getVisaBoard(branch?: string) {
  const supabase = await database();
  return everyRow("the visa board", (first, last) =>
    supabase
      .rpc("visa_application_board", { p_branch_id: branch }, { count: "exact" })
      .order("days_waiting", { ascending: false, nullsFirst: false })
      .order("visa_application_id")
      .range(first, last),
  );
}

/** Leads by the month they came and their source: how many were quoted and booked, and what was paid (lead_conversion_report). */
export async function getLeadConversion(from: string, to: string) {
  const { data, error } = await (await database()).rpc("lead_conversion_report", { p_from: from, p_to: to });
  if (error) fail("the lead conversion", error);
  return data;
}

const SEGMENT_ROW = "id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code, season_months, min_spend, spend_currency_code, is_archived";

/** The company's customer segments by name (RLS: MANAGE_MARKETING_CAMPAIGN). */
export async function listSegments() {
  const supabase = await database();
  return everyRow("segments", (first, last) => supabase.from("customer_segments").select(SEGMENT_ROW, { count: "exact" }).eq("is_archived", false).order("name").order("id").range(first, last));
}

export const getSegment = cache(async (id: string) => {
  const { data, error } = await (await database()).from("customer_segments").select(SEGMENT_ROW).eq("id", id).maybeSingle();
  if (error) fail("the segment", error);
  return data;
});

/** Every customer who meets the segment's rules now. */
export async function listSegmentCustomers(id: string) {
  const supabase = await database();
  return everyRow("the segment's customers", (first, last) => supabase.rpc("segment_customers", { p_segment_id: id }, { count: "exact" }).order("full_name").order("customer_id").range(first, last));
}

/** What a segment's form offers. The least spend is money: only for someone who may see the company's finances. */
export async function getSegmentOptions(locale: string) {
  const [codes, countries, currency, keys] = await Promise.all([
    catalogCodes(["record_tag"]),
    (await database()).from("countries").select("code, is_active"),
    getTenantCurrency(),
    getPermissionKeys(),
  ]);
  if (countries.error) fail("countries", countries.error);
  return { tags: codes.get("record_tag") ?? [], months: monthNames(locale), countries: countryList(locale, countries.data), currency, maySpend: keys.has("VIEW_FINANCIAL_DOCUMENTS") };
}

/** The company's branding, reminder days and lowest markup (null: no rule); a company that saved none has the database's defaults. */
export const getCompanySettings = cache(async () => {
  const { data, error } = await (await database()).from("tenant_settings").select("logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days, minimum_markup_percent").maybeSingle();
  if (error) fail("the company settings", error);
  return {
    logoPath: data?.logo_path ?? null,
    licenceNumber: data?.licence_number ?? null,
    expiryDays: data?.expiry_lead_days ?? [90, 30, 7],
    paymentDays: data?.payment_lead_days ?? 7,
    quotationDays: data?.quotation_lead_days ?? 2,
    minimumMarkup: data?.minimum_markup_percent ?? null,
  };
});

/** How long a printed document's logo link lives: a page left open is still printable, its image is already loaded. */
const LOGO_SECONDS = 300;

/** A short-lived link to the company's logo, or null when none is chosen or this caller may not read its document. */
export const getCompanyLogoUrl = cache(async () => {
  const { logoPath } = await getCompanySettings();
  if (!logoPath) return null;
  const { data } = await (await database()).storage.from("documents").createSignedUrl(logoPath, LOGO_SECONDS);
  return data?.signedUrl ?? null;
});

/** The Hajj and Umrah price caps in use, the current and coming ones first. A wrong cap is switched off, never deleted. */
export const listPriceCaps = cache(async () => {
  const { data, error } = await (await database())
    .from("pilgrimage_price_caps")
    .select("id, service_type_code, program_category_code, season_label, currency_code, cap_amount, source_reference, valid_from, valid_to")
    .eq("is_active", true)
    .order("valid_to", { ascending: false })
    .order("service_type_code")
    .order("cap_amount")
    .limit(200);
  if (error) fail("the price caps", error);
  return data;
});

/** Each season number in use with what the company's bookings take of it (pilgrimage_season_board, CREATE_QUOTATION). */
export const listSeasonPlaces = cache(async () => {
  const { data, error } = await (await database()).rpc("pilgrimage_season_board");
  if (error) fail("the season places", error);
  return data;
});

/** What the price cap form offers: the pilgrimage categories and the company's currency, the one its quotations use. */
export async function getPriceCapOptions() {
  const [codes, currency] = await Promise.all([catalogCodes(["pilgrimage_category"]), getTenantCurrency()]);
  return { categories: codes.get("pilgrimage_category") ?? [], currency };
}

/** The company's trip packages with their lines and price per person, offered ones first (save_trip_package writes them). */
export const listTripPackages = cache(async () => {
  const { data, error } = await (await database())
    .from("trip_packages")
    .select("id, name, nights, currency_code, is_active, updated_at, trip_package_lines(sort_order, service_type_code, program_category_code, description, price_per_person)")
    .order("is_active", { ascending: false })
    .order("name")
    .order("sort_order", { referencedTable: "trip_package_lines" })
    .limit(200);
  if (error) fail("the trip packages", error);
  return data.map((pack) => ({
    ...pack,
    price: pack.trip_package_lines.reduce((sum, row) => sum + Math.round(row.price_per_person * 100), 0) / 100,
  }));
});

export async function getPackageOptions() {
  const [codes, currency] = await Promise.all([catalogCodes(["service_type", "pilgrimage_category"]), getTenantCurrency()]);
  return { services: codes.get("service_type") ?? [], categories: codes.get("pilgrimage_category") ?? [], currency };
}

/** Each reminder kind and whether the caller receives it: a kind they never chose is on. */
export async function getReminderChoices() {
  const staff = await getStaff();
  if (!staff) return [];
  const { data, error } = await (await database()).from("user_reminder_preferences").select("notification_type_code, is_enabled").eq("user_id", staff.id);
  if (error) fail("your reminders", error);
  return REMINDER_KINDS.map((kind) => ({ kind, on: data.find((row) => row.notification_type_code === kind)?.is_enabled ?? true }));
}

/** The images that may be the company's logo: a photo or other document, open to all staff and not archived, whose current file is an image. */
const logoImages = (supabase: Awaited<ReturnType<typeof database>>) =>
  supabase
    .from("documents")
    .select("id, title, current:document_versions!documents_current_version_id_fkey!inner(storage_path)", { count: "exact" })
    .eq("is_archived", false)
    .eq("is_confidential", false)
    .in("document_type_code", ["photo", "other"])
    .in("current.file_type_code", ["jpg", "jpeg", "png", "webp"]);

export async function listLogoImages() {
  const supabase = await database();
  const rows = await everyRow("images", (first, last) => logoImages(supabase).order("title").order("id").range(first, last));
  return rows.map(({ id, title, current }) => ({ id, title, path: current.storage_path }));
}

/** Where the chosen logo's image is kept, or null when it is not one listLogoImages offers. */
export async function findLogoPath(id: string) {
  const { data, error } = await logoImages(await database()).eq("id", id).maybeSingle();
  if (error) fail("the logo", error);
  return data?.current.storage_path ?? null;
}

/** One count, or null when the database refuses it: a figure that cannot be read shows as unknown, never as zero. */
const counted = async (read: PromiseLike<{ count: number | null; error: unknown }>) => {
  const { count, error } = await read;
  return error ? null : (count ?? 0);
};

const HEAD = { count: "exact", head: true } as const;

/**
 * The workspace's live figures, per module the caller has. Each one counts what the list it opens shows: the lists that
 * follow the chosen branch are counted for that branch, the others for everything RLS lets the caller see.
 */
export async function getModuleFigures(modules: readonly string[], branch?: string) {
  const supabase = await database();
  const has = (module: string) => modules.includes(module);
  const quotations = () => {
    const query = supabase.from("quotations").select("id", HEAD).eq("is_archived", false).eq("quotation_status_code", "sent");
    return counted(branch ? query.eq("owner_branch_id", branch) : query);
  };
  const requests = () => {
    const query = supabase.from("service_requests").select("id", HEAD).eq("is_archived", false).eq("service_request_status_code", "requested");
    return counted(branch ? query.eq("owner_branch_id", branch) : query);
  };
  const complaints = () => {
    const query = supabase.from("complaints").select("id", HEAD).eq("is_archived", false).eq("complaint_status_code", "new");
    return counted(branch ? query.eq("owner_branch_id", branch) : query);
  };
  const bookings = () => {
    const query = supabase.from("bookings").select("id", HEAD).eq("is_archived", false).eq("booking_status_code", "pending_approval");
    return counted(branch ? query.eq("branch_id", branch) : query);
  };
  const today = zonedDay(new Date().toISOString());
  const [crm, booking, finance, documents, marketing, organization] = await Promise.all([
    has("CRM") ? Promise.all([countMyOpenTasks(), quotations(), requests(), complaints()]) : null,
    has("Booking") ? Promise.all([bookings(), counted(supabase.rpc("visa_application_board", { p_branch_id: branch }, { count: "exact" }).range(0, 0))]) : null,
    has("Finance")
      ? Promise.all([
          counted(supabase.from("invoices").select("id", HEAD).eq("is_archived", false).in("status_code", PAYABLE_INVOICE_STATUSES).lt("due_date", today)),
          counted(supabase.from("refunds").select("id", HEAD).eq("refund_status_code", "requested")),
        ])
      : null,
    has("Documents") ? counted(supabase.rpc("expiring_documents", { p_within_days: 30 }, { count: "exact" }).range(0, 0)) : null,
    has("Marketing")
      ? Promise.all([
          counted(supabase.from("marketing_campaigns").select("id", HEAD).eq("status_code", "active")),
          counted(supabase.from("customer_segments").select("id", HEAD).eq("is_archived", false)),
        ])
      : null,
    has("Organization")
      ? Promise.all([counted(supabase.from("users").select("id", HEAD).eq("is_active", true)), counted(supabase.from("branches").select("id", HEAD).eq("is_active", true))])
      : null,
  ]);
  return { crm, booking, finance, documents, marketing, organization };
}

/** How much of the company's own data exists, for the first-steps checklist; null is a count the database refused. */
export async function getSetupCounts() {
  const supabase = await database();
  const [branches, staff, suppliers, caps, customers, quotations] = await Promise.all([
    counted(supabase.from("branches").select("id", HEAD).eq("is_active", true)),
    counted(supabase.from("users").select("id", HEAD).eq("is_active", true)),
    counted(supabase.from("suppliers").select("id", HEAD).eq("is_archived", false)),
    counted(supabase.from("pilgrimage_price_caps").select("id", HEAD).eq("is_active", true)),
    counted(supabase.from("customers").select("id", HEAD).eq("is_archived", false)),
    counted(supabase.from("quotations").select("id", HEAD)),
  ]);
  return { branches, staff, suppliers, caps, customers, quotations };
}

/** The number a chat with each of these customers opens. */
export async function getChatPhones(ids: string[]) {
  const db = await database();
  const unique = [...new Set(ids)];
  const phones = new Map<string, string | null>();
  for (let start = 0; start < unique.length; start += 100) {
    const { data, error } = await db.from("customers").select(`id, ${PHONES}`).in("id", unique.slice(start, start + 100));
    if (error) fail("the customers' phones", error);
    for (const customer of data) phones.set(customer.id, customerPhones(customer).chat);
  }
  return phones;
}
