// The local world: three companies, their staff and their CRM records, on the local stack only. Idempotent: a rerun resets
// each account's password and removes its TOTP factors, so every run starts from "not enrolled"; the CRM records are
// written once, through the product's own RPCs, so every row passes the same checks, events and guards as the app's.
//
//   scripts/seed-local.mjs (npm run seed:local)   demo accounts for trying the app by hand
//   e2e/global-setup.ts                           one set of accounts per Playwright project, so projects never share an MFA state
import { createClient } from "@supabase/supabase-js";
import { psql, stackStatus } from "./local-stack.mjs";

export const TENANTS = {
  a: { id: "fe1a0000-0000-0000-0000-000000000000", name: "Nile Travel", slug: "fe1-nile-travel" },
  b: { id: "fe1b0000-0000-0000-0000-000000000000", name: "Delta Tours", slug: "fe1-delta-tours" },
  c: { id: "fe1c0000-0000-0000-0000-000000000000", name: "Sinai Trips", slug: "fe1-sinai-trips" },
};

/** owner: high risk, must enrol TOTP. employee: CRM, Booking and Documents only. other: an employee of the other company. */
export const ROLES = {
  owner: { tenant: "a", role: "owner", name: "Amira Hassan" },
  employee: { tenant: "a", role: "employee", name: "Omar Said" },
  other: { tenant: "b", role: "employee", name: "Laila Fathy" },
};

/**
 * FE-3: the writers, all in the third company so the leads they create never change what the read tests count.
 * seller: an employee (CREATE_LEAD, not ASSIGN_LEAD). manager: a department manager (both, no TOTP required).
 * newcomer: an employee row an administrator created for this email that nobody has claimed (auth_user_id null).
 */
export const WRITERS = {
  seller: { tenant: "c", role: "employee", name: "Nour Kamal" },
  manager: { tenant: "c", role: "department_manager", name: "Hany Fouad" },
  newcomer: { tenant: "c", role: "employee", name: "Dina Samir", unclaimed: true },
};

const SLOTS = ["demo", "mobile-390", "desktop"];

/** A second department of Nile Travel's Cairo branch: its leads are outside the Sales employees' queue. */
const VISA_DEPARTMENT = "fe1a0000-0000-0000-0000-0000000000d2";
/** The same in Sinai Trips: a placement its Sales staff may not create leads in. */
export const SINAI_VISA = "fe1c0000-0000-0000-0000-0000000000d2";
const MARKER = "mona.elsayed@example.com";

const person = (who) => ROLES[who] ?? WRITERS[who];

/** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS} who */
export function accountEmail(slot, who) {
  const domain = who in WRITERS ? "fe3.test" : "fe1.test";
  return slot === "demo" ? `${who}@${domain}` : `${who}.${slot}@${domain}`;
}

function ids(slot, who) {
  const [group, p] = who in WRITERS ? [WRITERS, "fe3"] : [ROLES, "fe1"];
  const n = (SLOTS.indexOf(slot) * 3 + Object.keys(group).indexOf(who) + 1).toString(16).padStart(2, "0");
  return { auth: `${p}e0000-0000-0000-0000-0000000000${n}`, staff: `${p}50000-0000-0000-0000-0000000000${n}` };
}

function worldSql(accounts) {
  const t = Object.values(TENANTS);
  const branch = (k) => `fe1${k}0000-0000-0000-0000-0000000000b1`;
  const dept = (k) => `fe1${k}0000-0000-0000-0000-0000000000d1`;
  const staff = accounts.map(({ slot, who }) => ({ ...person(who), ...ids(slot, who), email: accountEmail(slot, who) }));
  const unclaimed = staff.filter((s) => s.unclaimed).map((s) => `'${s.staff}'`);
  return `
insert into public.tenants (id, name, slug, status) values
  ${t.map((x) => `('${x.id}', '${x.name}', '${x.slug}', 'active')`).join(",\n  ")}
on conflict do nothing;
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from (values ${t.map((x) => `('${x.id}'::uuid)`).join(", ")}) t(id)
cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ${Object.entries(TENANTS).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}
on conflict do nothing;
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ${Object.entries(TENANTS).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")},
  ('${VISA_DEPARTMENT}', '${TENANTS.a.id}', '${branch("a")}', 'operations', 'Visa'),
  ('${SINAI_VISA}', '${TENANTS.c.id}', '${branch("c")}', 'operations', 'Visa')
on conflict do nothing;
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
on conflict do nothing;
${unclaimed.length ? `-- Every run starts with the newcomer's membership unclaimed again, whatever the last run claimed.
update public.users set auth_user_id = null where id in (${unclaimed.join(", ")}) and auth_user_id is not null;` : ""}
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.t, v.u, v.b, v.d, true from (values
  ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${branch(s.tenant)}'::uuid, '${dept(s.tenant)}'::uuid)`).join(",\n  ")}
) v(t, u, b, d)
where not exists (select 1 from public.user_branch_assignments a where a.user_id = v.u);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t, v.u, r.id, 'tenant' from (values
  ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}')`).join(",\n  ")}
) v(t, u, rc)
join public.roles r on r.code = v.rc
where not exists (select 1 from public.user_role_assignments a where a.user_id = v.u and a.role_id = r.id);
`;
}

/** Runs `body` as the staff member whose auth id is `auth`, at aal2, the way PostgREST runs an RPC for a signed-in user. */
function as(auth, body) {
  return `perform set_config('request.jwt.claims', '{"sub":"${auth}","role":"authenticated","aal":"aal2"}', true);\n  ${body}`;
}

/**
 * The CRM records, written once (the marker customer decides) by the first slot's owner and the other company's
 * employee, through the same RPCs the app calls: customers, contacts, consent, credit, notes and leads in several
 * states, one lead in the Visa department, one lead with no customer, and one record in the other company.
 */
function crmSql(slot) {
  const owner = ids(slot, "owner").auth;
  const other = ids(slot, "other").auth;
  const employee = ids(slot, "employee").staff;
  const a = TENANTS.a.id;
  const sales = "fe1a0000-0000-0000-0000-0000000000d1";
  const cairo = "fe1a0000-0000-0000-0000-0000000000b1";
  return `
set local role authenticated;
do $seed$
declare
  mona uuid; karim uuid; pyramids uuid; yasmin uuid; hala uuid; hesham uuid; l uuid;
begin
  ${as(owner, `if exists (select 1 from public.customers where tenant_id = '${a}' and primary_email = '${MARKER}') then
    return;
  end if;
  mona := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Mona El-Sayed', p_first_name => 'Mona',
    p_family_name => 'El-Sayed', p_primary_phone => '+201001234501', p_primary_email => '${MARKER}',
    p_whatsapp => '+201001234501', p_preferred_language_code => 'ar', p_preferred_contact_method_code => 'whatsapp',
    p_marketing_opt_in => true);
  karim := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Karim Adel', p_first_name => 'Karim',
    p_family_name => 'Adel', p_primary_phone => '+201112223302', p_primary_email => 'karim.adel@example.com',
    p_preferred_language_code => 'en', p_preferred_contact_method_code => 'phone');
  pyramids := public.create_customer(p_customer_type_code => 'company', p_full_name => 'Pyramids Trading Co.',
    p_company_name => 'Pyramids Trading Co.', p_primary_phone => '+20225550103',
    p_primary_email => 'travel@pyramids-trading.example.com', p_preferred_contact_method_code => 'email');
  yasmin := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Yasmin Fawzy', p_first_name => 'Yasmin',
    p_family_name => 'Fawzy', p_primary_phone => '+201223334404', p_preferred_contact_method_code => 'phone');
  hala := public.create_customer(p_customer_type_code => 'person', p_full_name => 'هالة منصور', p_first_name => 'هالة',
    p_family_name => 'منصور', p_primary_phone => '+201009998805', p_preferred_language_code => 'ar',
    p_preferred_contact_method_code => 'whatsapp');
  perform public.create_customer(p_customer_type_code => 'person', p_full_name => 'Tarek Nabil', p_primary_phone => '+201006667706');
  perform public.create_customer(p_customer_type_code => 'person', p_full_name => 'Sara Ibrahim',
    p_primary_phone => '+201117778807', p_primary_email => 'sara.ibrahim@example.com');

  perform public.add_customer_contact_method(mona, 'email', 'mona.work@example.com', false);
  perform public.record_customer_consent(mona, 'ad_user_data', 'granted', 'whatsapp', 'Agreed on WhatsApp');
  perform public.record_customer_consent(karim, 'ad_user_data', 'denied', 'phone', null);
  update public.customers set credit_limit_amount = 50000, credit_limit_currency_code = 'EGP' where id = mona;
  perform public.add_customer_note(mona, 'Prefers calls on Saturday mornings.', true, false);
  perform public.add_customer_note(mona, 'Long-standing client; the owner handles pricing personally.', false, true);

  l := public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'whatsapp',
    p_title => 'Umrah package for 4', p_priority_code => 'high', p_requested_service_type_code => 'umrah',
    p_customer_id => mona, p_expected_value => 180000);
  perform public.assign_lead(l, '${employee}', 'Umrah specialist');
  perform public.record_lead_interaction(l, 'phone_call', 'Discussed March dates; waiting for passport copies.', null);
  update public.leads set next_follow_up_at = now() + interval '1 day' where id = l;

  l := public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'google_ads_form',
    p_title => 'Hotel in Sharm El Sheikh, 5 nights', p_priority_code => 'normal', p_requested_service_type_code => 'hotel',
    p_customer_id => karim, p_expected_value => 42000);
  perform public.assign_lead(l, '${employee}', null);
  perform public.record_lead_interaction(l, 'phone_call', 'Budget and dates confirmed.', null);
  perform public.advance_lead(l, 'qualified', 'Budget and dates confirmed', null);
  update public.leads set next_follow_up_at = now() + interval '3 days' where id = l;

  perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'referral',
    p_title => 'Corporate retreat to Luxor', p_priority_code => 'urgent', p_requested_service_type_code => 'tour_package',
    p_customer_id => pyramids, p_expected_value => 350000);
  perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${VISA_DEPARTMENT}',
    p_lead_source_code => 'website_form', p_title => 'Schengen visa for a family of 3', p_priority_code => 'normal',
    p_requested_service_type_code => 'visa', p_customer_id => yasmin);
  perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'direct_call',
    p_title => 'Cairo to Jeddah return flight', p_priority_code => 'low', p_requested_service_type_code => 'flight_ticket',
    p_customer_phone => '+201005550199', p_customer_name => 'Walk-in caller');

  l := public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'meta_ads',
    p_title => 'Istanbul tour for 2', p_priority_code => 'normal', p_requested_service_type_code => 'tour_package',
    p_customer_id => hala, p_expected_value => 60000);
  perform public.assign_lead(l, '${employee}', null);
  perform public.record_lead_interaction(l, 'whatsapp_message', 'Sent the itinerary and price.', null);
  perform public.advance_lead(l, 'lost', 'Chose a cheaper offer', 'price_rejected');`)}

  ${as(other, `hesham := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Hesham Ali',
    p_primary_phone => '+201005551208', p_primary_email => 'hesham.ali@example.com');
  perform public.create_lead(p_branch_id => 'fe1b0000-0000-0000-0000-0000000000b1',
    p_department_id => 'fe1b0000-0000-0000-0000-0000000000d1', p_lead_source_code => 'manual_entry',
    p_title => 'Aswan Nile cruise', p_priority_code => 'normal', p_requested_service_type_code => 'tour_package',
    p_customer_id => hesham);`)}
end
$seed$;
reset role;
`;
}

/**
 * Seeds the world and its accounts on the local stack.
 * @param {{ slots: string[], password: string }} options
 */
export async function seed({ slots, password }) {
  const { apiUrl, secretKey } = stackStatus();
  const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
  const accounts = slots.flatMap((slot) => [...Object.keys(ROLES), ...Object.keys(WRITERS)].map((who) => ({ slot, who })));
  for (const { slot, who } of accounts) {
    const { auth: id } = ids(slot, who);
    const email = accountEmail(slot, who);
    const existing = await admin.getUserById(id);
    const { error } = existing.data?.user
      ? await admin.updateUserById(id, { password, email_confirm: true })
      : await admin.createUser({ id, email, password, email_confirm: true });
    if (error) throw new Error(`Could not prepare ${email}: ${error.message}`);
    const { data: factors, error: listError } = await admin.mfa.listFactors({ userId: id });
    if (listError) throw new Error(`Could not list factors of ${email}: ${listError.message}`);
    for (const f of factors.factors) {
      const { error: deleteError } = await admin.mfa.deleteFactor({ id: f.id, userId: id });
      if (deleteError) throw new Error(`Could not reset factors of ${email}: ${deleteError.message}`);
    }
  }
  psql(`begin;\n${worldSql(accounts)}\n${crmSql(slots[0])}\ncommit;`);
}

