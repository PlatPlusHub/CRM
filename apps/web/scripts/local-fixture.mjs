// The local world: three companies, their staff and their CRM records, on the local stack only. Idempotent: a rerun resets
// each account's password and removes its TOTP factors, so every run starts from "not enrolled"; the CRM records are
// written once, through the product's own RPCs, so every row passes the same checks, events and guards as the app's.
//
//   scripts/seed-local.mjs (npm run seed:local)   the demo world, for trying the app by hand
//   e2e/global-setup.ts                           the e2e world: one set of accounts per Playwright project, so projects never
//                                                 share an MFA state
//
// The two worlds never share a row: the same companies and people under their own tenant ids, slugs, staff ids and email
// domains, so nothing typed by hand in the demo can change what a test counts (FE-4: a demo lead once broke three tests).
import { createClient } from "@supabase/supabase-js";
import { psql, stackStatus } from "./local-stack.mjs";

const COMPANIES = { a: { name: "Nile Travel", slug: "nile-travel" }, b: { name: "Delta Tours", slug: "delta-tours" }, c: { name: "Sinai Trips", slug: "sinai-trips" } };

/**
 * Per world: the tenant id prefix, one staff id prefix per group (the order of GROUPS), and
 * the email domain. VIEWPOINTS is the demo world's only; the e2e world never seeds it.
 */
const WORLDS = {
  demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "ff2", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "ff0.test", "ff2.test", "nile.test"][g] },
  e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef", "ff1", "ff3"], domain: () => "e2e.test" },
};
const worldOf = (slot) => (slot === "demo" ? "demo" : "e2e");

/** Company k's Cairo branch (unit b1), its Sales department (d1) or its Visa department (d2), in world w. */
const at = (w, k, unit) => `${WORLDS[w].tenant}${k}0000-0000-0000-0000-0000000000${unit}`;
const tenantsOf = (w) =>
  Object.fromEntries(
    Object.entries(COMPANIES).map(([k, c]) => [k, { id: `${WORLDS[w].tenant}${k}0000-0000-0000-0000-000000000000`, name: c.name, slug: `${WORLDS[w].tenant}-${c.slug}` }]),
  );

/** The e2e world's companies: what the tests address. The demo world's are DEMO_TENANTS. */
export const TENANTS = tenantsOf("e2e");
export const DEMO_TENANTS = tenantsOf("demo");
/** A branch or department of the e2e world (see `at`). */
export const place = (k, unit) => at("e2e", k, unit);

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

/**
 * FE-4: accounts only one test signs in as, so what that test does to them (sign out everywhere, enrol TOTP) touches no
 * other test. leaver: an employee of the third company. marketer: the third company's CEO, the one role besides
 * owner that holds the marketing keys (VIEW_MARKETING_DASHBOARD, MANAGE_MARKETING_CAMPAIGN); high risk, so must enrol TOTP.
 * merger (FE-4d): another CEO of the third company, for the customer merge (MERGE_CUSTOMER_IDENTITY, held by owner and
 * CEO only); a TOTP enrolment of its own, so the merge test never races the marketer's.
 */
export const SOLO = {
  leaver: { tenant: "c", role: "employee", name: "Karim Adel" },
  marketer: { tenant: "c", role: "ceo", name: "Salma Nabil" },
  merger: { tenant: "c", role: "ceo", name: "Yasmin Adly" },
};

/**
 * FE-5b: the stewards of the third company's records. keeper: a CEO, for the actions only owner, CEO or finance hold
 * (legal hold, finance review and withdrawal); high risk, so must enrol TOTP, in its one test. steward: a branch manager
 * (CORRECT_PASSENGER_MANIFEST, ARCHIVE_DOCUMENT, REASSIGN_BOOKING_ITEM; no TOTP required). FE-6 S5: cashier, a finance
 * manager (invoices, payments, receipts, refunds, supplier payments, statements); high risk, so enrols TOTP in its test.
 */
export const STEWARDS = {
  keeper: { tenant: "c", role: "ceo", name: "Rania Mostafa" },
  steward: { tenant: "c", role: "branch_manager", name: "Tamer Gaber" },
  cashier: { tenant: "c", role: "finance_manager", name: "Mai Lotfy" },
};

/**
 * FE-9 (S6): the company administrator. admin: a CEO of the third company (MANAGE_USERS, MANAGE_BRANCHES,
 * MANAGE_DEPARTMENTS, MANAGE_ROLES; owner and CEO only), signed in only by the admin test; high risk, so must enrol TOTP.
 * director: another CEO, for what one sees across branches (team sales, the branch shown, moving a customer), in one test.
 * reporter: the CEO of the company spec (F3: figures, targets, groups, price caps, instalments, settlement).
 */
export const ADMINS = {
  admin: { tenant: "c", role: "ceo", name: "Hoda Ramzy" },
  director: { tenant: "c", role: "ceo", name: "Magdy Anwar" },
  reporter: { tenant: "c", role: "ceo", name: "Sherine Fawzy" },
};

/**
 * Two more CEOs, for the control spec (F4): controller, the features and who may use them; curator, the lists and the activity log.
 * scheduler: a third, for a branch's hours and holidays (the readiness spec); each enrols TOTP in its one test.
 */
export const CONTROLLERS = {
  controller: { tenant: "c", role: "ceo", name: "Laila Hassan" },
  curator: { tenant: "c", role: "ceo", name: "Samia Refaat" },
  scheduler: { tenant: "c", role: "ceo", name: "Nadia Shaker" },
};

/**
 * planner: a CEO for trip packages (the packages spec); registrar: another for season places (the seasons spec);
 * treasurer: a finance manager for the money accounts (their spec).
 */
export const PLANNERS = {
  planner: { tenant: "c", role: "ceo", name: "Salma Adel" },
  registrar: { tenant: "c", role: "ceo", name: "Heba Sami" },
  treasurer: { tenant: "c", role: "finance_manager", name: "Karim Naguib" },
};

/** bursar and paymaster: finance managers for office expenses and commission payouts; each enrols TOTP in its one test. */
export const BURSARS = {
  bursar: { tenant: "c", role: "finance_manager", name: "Nadia Samir" },
  paymaster: { tenant: "c", role: "finance_manager", name: "Dalia Mansour" },
};

/**
 * S8 G16: Nile Travel as a whole company, so each viewpoint can be tried by hand in the demo world. Two branches, Cairo
 * (b1) with one department of every type and Alexandria (b2) with four; per department a manager, a senior and a staff
 * member scoped to it; per branch a branch manager (the branch owner's view) and a branch accountant; a chief accountant
 * and a CEO for the whole company. A tenant-scoped role still reads only the branches its holder is placed in unless
 * the role holds VIEW_ALL_BRANCHES (owner and CEO), so the chief accountant is placed in both Finance departments.
 * Person fields beyond the other groups': branch and dept, the primary placement's units (dept null: the branch only);
 * scope, the role's scope; also, further placements.
 */
const BRANCHES = {
  cairo: { unit: "b1", name: "Cairo", depts: { sales: "d1", visa: "d2", operations: "d3", ticketing: "d4", finance: "d5", customer_service: "d6", administration: "d7", management: "d8", hotels: "d9", tourism: "da", umrah_hajj: "db", human_resources: "dc", marketing: "dd" } },
  alex: { unit: "b2", name: "Alexandria", depts: { sales: "c1", ticketing: "c2", finance: "c3", customer_service: "c4" } },
};
const DEPT_NAMES = { sales: "Sales", visa: "Visa", operations: "Operations", ticketing: "Ticketing", finance: "Finance", customer_service: "Customer Service", administration: "Administration", management: "Management", hotels: "Hotels", tourism: "Tourism", umrah_hajj: "Umrah and Hajj", human_resources: "Human Resources", marketing: "Marketing" };
const FIRST = ["Ahmed", "Mariam", "Youssef", "Nada", "Mostafa", "Heba", "Khaled", "Reem", "Mahmoud", "Aya", "Sherif", "Dalia", "Hossam", "Noha", "Tarek", "Yara", "Walid", "Rana", "Ibrahim"];
const FAMILY = ["Abdelrahman", "Mansour", "Farouk", "Gamal", "Helmy", "Kamel", "Lotfi", "Naguib", "Osman", "Rashad", "Sabry", "Taha", "Wahba", "Zaki", "Badawi", "Darwish", "Eid", "Fahmy", "Ghoneim", "Hegazy", "Ismail", "Khalil", "Morsi"];
const SEATS = [["manager", "department_manager"], ["senior", "senior_employee"], ["staff", "employee"]];

/** The viewpoint accounts of Nile Travel (demo world only); the email is the key at nile.test. Names: 19 x 23 pairs, unique. */
export const VIEWPOINTS = (() => {
  const seats = [];
  for (const [b, { unit, depts }] of Object.entries(BRANCHES)) {
    for (const [code, d] of Object.entries(depts)) {
      for (const [seat, role] of SEATS) seats.push([`${b}.${code.replaceAll("_", "-")}.${seat}`, { role, scope: "department", branch: unit, dept: d }]);
    }
    seats.push([`${b}.branch.manager`, { role: "branch_manager", scope: "branch", branch: unit, dept: null }]);
    seats.push([`${b}.accountant`, { role: "finance_manager", scope: "branch", branch: unit, dept: depts.finance }]);
  }
  seats.push(["chief.accountant", { role: "finance_manager", scope: "tenant", branch: "b1", dept: "d5", also: [{ branch: "b2", dept: "c3" }] }]);
  seats.push(["ceo", { role: "ceo", scope: "tenant", branch: "b1", dept: "d8" }]);
  return Object.fromEntries(seats.map(([who, s], i) => [who, { tenant: "a", name: `${FIRST[i % FIRST.length]} ${FAMILY[i % FAMILY.length]}`, ...s }]));
})();

const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, PLANNERS, BURSARS, VIEWPOINTS];
// A fourth account would take the next slot's first id, and with it that account's identity.
for (const g of GROUPS) if (g !== VIEWPOINTS && Object.keys(g).length > 3) throw new Error(`Three accounts per group at most: ${Object.keys(g).join(", ")}`);
const groupIndex = (who) => GROUPS.findIndex((g) => who in g);

const SLOTS = ["demo", "mobile-390", "desktop"];

/** The roles app.requires_mfa() makes enrol TOTP at first sign-in. */
const TOTP_ROLES = ["owner", "ceo", "finance_manager", "system_administrator"];

/** A person's viewpoint: role, where they are placed, the role's scope, and TOTP where the role needs it. */
const viewpoint = (s) => {
  const place = ({ branch = "b1", dept }) => {
    const b = Object.values(BRANCHES).find((x) => x.unit === branch);
    const code = Object.entries(b.depts).find(([, d]) => d === (dept === undefined ? "d1" : dept))?.[0];
    return code ? `${b.name} ${DEPT_NAMES[code]}` : b.name;
  };
  const places = [place(s), ...(s.also ?? []).map(place)].join(" + ");
  const scope = { tenant: "company", branch: "branch", department: "department" }[s.scope ?? "tenant"];
  return `${s.role.replaceAll("_", " ")}; ${places}; ${scope} scope${TOTP_ROLES.includes(s.role) ? "; TOTP" : ""}`;
};

/** Every demo account with its viewpoint and company, one line each: what seed-local prints and start-local shows. */
export function demoAccountLines() {
  return GROUPS.flatMap((g) => Object.entries(g)).map(([who, s]) => `${accountEmail("demo", who)}  (${viewpoint(s)}; ${DEMO_TENANTS[s.tenant].name})`);
}

// Each company a and c also has a Visa department (unit d2): Nile Travel's holds a lead outside the Sales employees' queue.
/** Sinai Trips' Visa department: a placement its Sales staff may not create leads in. */
export const SINAI_VISA = place("c", "d2");
const MARKER = "mona.elsayed@example.com";

const person = (who) => GROUPS[groupIndex(who)][who];

/** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS | keyof typeof PLANNERS | keyof typeof BURSARS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
export function accountEmail(slot, who) {
  const domain = WORLDS[worldOf(slot)].domain(groupIndex(who));
  return slot === "demo" ? `${who}@${domain}` : `${who}.${slot}@${domain}`;
}

function ids(slot, who) {
  // Three ids per slot per group (ROLES and WRITERS hold three each); a larger group needs a new prefix, not a fourth.
  // VIEWPOINTS is seeded in the demo slot (the first) only, so its ids run 01 to ff under its own prefix.
  const g = groupIndex(who);
  const p = WORLDS[worldOf(slot)].staff[g];
  const n = (SLOTS.indexOf(slot) * 3 + Object.keys(GROUPS[g]).indexOf(who) + 1).toString(16).padStart(2, "0");
  return { auth: `${p}e0000-0000-0000-0000-0000000000${n}`, staff: `${p}50000-0000-0000-0000-0000000000${n}` };
}

function worldSql(w, accounts) {
  const tenants = tenantsOf(w);
  const t = Object.values(tenants);
  const branch = (k) => at(w, k, "b1");
  const dept = (k) => at(w, k, "d1");
  const staff = accounts.map(({ slot, who }) => ({ ...person(who), ...ids(slot, who), email: accountEmail(slot, who) }));
  const unclaimed = staff.filter((s) => s.unclaimed).map((s) => `'${s.staff}'`);
  const uuid = (k, unit) => (unit ? `'${at(w, k, unit)}'::uuid` : "null::uuid");
  // Placements: the primary (b1 and d1 unless the person names others), then any further ones. A primary is written only
  // to a person with no placement yet, so one moved by hand in the app is never given a second primary.
  const placements = staff.flatMap((s) => [
    { s, b: s.branch ?? "b1", d: s.dept === undefined ? "d1" : s.dept, primary: true },
    ...(s.also ?? []).map((p) => ({ s, b: p.branch, d: p.dept, primary: false })),
  ]);
  const scoped = (s, scope = s.scope ?? "tenant") =>
    `'${scope}', ${uuid(s.tenant, scope === "tenant" ? null : (s.branch ?? "b1"))}, ${uuid(s.tenant, scope === "department" ? s.dept : null)}`;
  // Nile Travel's whole company (VIEWPOINTS): the second branch and every department the viewpoints are placed in.
  const viewpoints = staff.some((s) => s.email.endsWith("@nile.test"));
  const extraDepts = viewpoints
    ? Object.values(BRANCHES).flatMap((b) => Object.entries(b.depts).filter(([, d]) => b.unit !== "b1" || !["d1", "d2"].includes(d)).map(([code, d]) => ({ b: b.unit, d, code })))
    : [];
  return `
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ${t.map((x) => `('${x.id}', '${x.name}', '${x.slug}', 'active', 'EGP')`).join(",\n  ")}
on conflict do nothing;
-- The companies trade in Egyptian pounds; a world written before the currency was set gets it once, never overwritten.
update public.tenants set default_currency_code = 'EGP' where id in (${t.map((x) => `'${x.id}'`).join(", ")}) and default_currency_code is null;
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from (values ${t.map((x) => `('${x.id}'::uuid)`).join(", ")}) t(id)
cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ${Object.entries(tenants).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}${viewpoints ? `,\n  ('${at(w, "a", "b2")}', '${tenants.a.id}', 'Alexandria', '${tenants.a.slug}-alexandria')` : ""}
on conflict do nothing;
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ${Object.entries(tenants).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")},
  ('${at(w, "a", "d2")}', '${tenants.a.id}', '${branch("a")}', 'visa', 'Visa'),
  ('${at(w, "c", "d2")}', '${tenants.c.id}', '${branch("c")}', 'visa', 'Visa')${extraDepts.map((x) => `,\n  ('${at(w, "a", x.d)}', '${tenants.a.id}', '${at(w, "a", x.b)}', '${x.code}', '${DEPT_NAMES[x.code]}')`).join("")}
on conflict do nothing;
-- The Visa departments were written as operations before the visa type existed (G8); a world written then gets the type once.
update public.departments set department_type_code = 'visa' where id in ('${at(w, "a", "d2")}', '${at(w, "c", "d2")}') and department_type_code = 'operations';
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ${staff.map((s) => `('${s.staff}', '${tenants[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
on conflict do nothing;
${unclaimed.length ? `-- Every run starts with the newcomer's membership unclaimed again, whatever the last run claimed.
update public.users set auth_user_id = null where id in (${unclaimed.join(", ")}) and auth_user_id is not null;` : ""}
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.t, v.u, v.b, v.d, v.p from (values
  ${placements.map(({ s, b, d, primary }) => `('${tenants[s.tenant].id}'::uuid, '${s.staff}'::uuid, ${uuid(s.tenant, b)}, ${uuid(s.tenant, d)}, ${primary})`).join(",\n  ")}
) v(t, u, b, d, p)
where not exists (select 1 from public.user_branch_assignments a where a.user_id = v.u
  and (v.p or (a.branch_id = v.b and a.department_id is not distinct from v.d)));
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.t, v.u, r.id, v.sc, v.b, v.d from (values
  ${staff.map((s) => `('${tenants[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}', ${scoped(s)})`).join(",\n  ")}
) v(t, u, rc, sc, b, d)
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
function crmSql(w, slot) {
  const owner = ids(slot, "owner").auth;
  const other = ids(slot, "other").auth;
  const employee = ids(slot, "employee").staff;
  const a = tenantsOf(w).a.id;
  const sales = at(w, "a", "d1");
  const cairo = at(w, "a", "b1");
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
  perform public.create_task(p_title => 'Follow up the Umrah package', p_task_type_code => 'follow_up', p_owner_user_id => '${employee}',
    p_due_at => now() + interval '1 day', p_related_entity_type => 'lead', p_related_entity_id => l);

  l := public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'google_ads_form',
    p_title => 'Hotel in Sharm El Sheikh, 5 nights', p_priority_code => 'normal', p_requested_service_type_code => 'hotel',
    p_customer_id => karim, p_expected_value => 42000);
  perform public.assign_lead(l, '${employee}', null);
  perform public.record_lead_interaction(l, 'phone_call', 'Budget and dates confirmed.', null);
  perform public.advance_lead(l, 'qualified', 'Budget and dates confirmed', null);
  perform public.create_task(p_title => 'Follow up the Sharm El Sheikh hotel', p_task_type_code => 'follow_up', p_owner_user_id => '${employee}',
    p_due_at => now() + interval '3 days', p_related_entity_type => 'lead', p_related_entity_id => l);

  perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${sales}', p_lead_source_code => 'referral',
    p_title => 'Corporate retreat to Luxor', p_priority_code => 'urgent', p_requested_service_type_code => 'tour_package',
    p_customer_id => pyramids, p_expected_value => 350000);
  perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${at(w, "a", "d2")}',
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
  perform public.create_lead(p_branch_id => '${at(w, "b", "b1")}',
    p_department_id => '${at(w, "b", "d1")}', p_lead_source_code => 'manual_entry',
    p_title => 'Aswan Nile cruise', p_priority_code => 'normal', p_requested_service_type_code => 'tour_package',
    p_customer_id => hesham);`)}
end
$seed$;
reset role;
`;
}

/**
 * The demo world's Google Ads campaign, so the lead page's "Call quality for Google Ads" form offers a campaign to
 * attribute a conversion to: the agency's real campaign name and Google Ads id, recorded by Nile Travel's owner through
 * the product's RPCs (created as a draft, then made active). Its own guard, not the CRM marker, so a world seeded before
 * the campaign existed gets it on the next run. The demo world only: the e2e tests count their own campaigns.
 */
function campaignSql(w, slot) {
  const a = tenantsOf(w).a.id;
  return `
set local role authenticated;
do $campaign$
declare
  c uuid;
begin
  ${as(ids(slot, "owner").auth, `if exists (select 1 from public.marketing_campaigns where tenant_id = '${a}' and platform_code = 'google_ads'
      and external_campaign_id = '23850728787') then
    return;
  end if;
  c := public.create_marketing_campaign(p_campaign_name => 'Core High Intent Calls', p_platform_code => 'google_ads',
    p_external_campaign_id => '23850728787');
  perform public.advance_marketing_campaign(c, 'active', null);`)}
end
$campaign$;
reset role;
`;
}

/**
 * Seeds the world and its accounts on the local stack.
 * @param {{ slots: string[], password: string }} options
 */
export async function seed({ slots, password }) {
  const w = worldOf(slots[0]);
  if (slots.some((slot) => worldOf(slot) !== w)) throw new Error("One seed run prepares one world: the demo slot or the e2e slots, never both.");
  const { apiUrl, secretKey } = stackStatus();
  // supabase status reports the config's ports, not the running stack's: without start-local's SUPABASE_*_PORT
  // variables it names 54321 while the stack listens on 55321, and every admin call fails only as "fetch failed".
  const reachable = await fetch(`${apiUrl}/auth/v1/health`).then((r) => r.ok, () => false);
  if (!reachable) throw new Error(`The local stack does not answer at ${apiUrl}. If it runs on 55320-55329, set the SUPABASE_*_PORT variables start-local.ps1 sets (README).`);
  const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
  const accounts = slots.flatMap((slot) => GROUPS.filter((g) => w === "demo" || g !== VIEWPOINTS).flatMap((g) => Object.keys(g)).map((who) => ({ slot, who })));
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
  psql(`begin;\n${worldSql(w, accounts)}\n${crmSql(w, slots[0])}\n${w === "demo" ? campaignSql(w, slots[0]) : ""}\ncommit;`);
}

