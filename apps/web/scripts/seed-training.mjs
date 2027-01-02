// npm run seed:training: the G24 training company on the local stack only. One fictional company, Horizon Gate Travel, with
// two independent branches (Cairo, Alexandria), one account for each of the nine roles and records in every state of every
// module, written through the same RPCs the app calls, signed in as the staff member who would do each step. Idempotent: the
// marker customer decides, so a rerun only resets the accounts. Never production: it refuses any API that is not local.
//
// It also holds three cases SPEC-356 deferred to G24: a customer that reuses another branch's phone (the duplicate-phone
// review), passengers with no customer, and a finance approval request in the second branch (approval_requests has no
// branch column).
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { psql, stackStatus } from "./local-stack.mjs";

const TENANT = "fe9a0000-0000-0000-0000-000000000000";
const unit = (u) => `fe9a0000-0000-0000-0000-0000000000${u}`;
const CAIRO = unit("b1");
const ALEX = unit("b2");
/** Cairo: d1 Sales, d2 Operations, d3 Finance, d4 Management. Alexandria: d5 Sales, d6 Operations. */
const DEPTS = [
  ["d1", CAIRO, "sales", "Sales"],
  ["d2", CAIRO, "operations", "Operations"],
  ["d3", CAIRO, "finance", "Finance"],
  ["d4", CAIRO, "management", "Management"],
  ["d5", ALEX, "sales", "Sales"],
  ["d6", ALEX, "operations", "Operations"],
];
const MARKER = "laila.hamed@training.example";

/** One account per role (two branch managers and two employees, one per branch). scope: tenant, branch or department. */
export const TRAINING_ACCOUNTS = {
  owner: { role: "owner", name: "Karim Mansour", branch: CAIRO, dept: "d4", scope: "tenant" },
  ceo: { role: "ceo", name: "Nadia Farouk", branch: CAIRO, dept: "d4", scope: "tenant" },
  admin: { role: "system_administrator", name: "Sherif Nabil", branch: CAIRO, dept: "d4", scope: "tenant" },
  cairo_manager: { role: "branch_manager", name: "Tarek Adel", branch: CAIRO, dept: "d4", scope: "branch" },
  sales_manager: { role: "department_manager", name: "Salma Youssef", branch: CAIRO, dept: "d1", scope: "department" },
  finance: { role: "finance_manager", name: "Hany Saad", branch: CAIRO, dept: "d3", scope: "tenant" },
  senior: { role: "senior_employee", name: "Rania Lotfy", branch: CAIRO, dept: "d2", scope: "tenant" },
  employee: { role: "employee", name: "Mostafa Gamal", branch: CAIRO, dept: "d1", scope: "tenant" },
  trainee: { role: "trainee", name: "Dina Ezzat", branch: CAIRO, dept: "d1", scope: "tenant" },
  alex_manager: { role: "branch_manager", name: "Mai Ragab", branch: ALEX, dept: "d5", scope: "branch" },
  alex_employee: { role: "employee", name: "Youssef Hamdy", branch: ALEX, dept: "d5", scope: "tenant" },
};

const n = (who) => (Object.keys(TRAINING_ACCOUNTS).indexOf(who) + 1).toString(16).padStart(2, "0");
// The fed prefix is the training company's own: scripts/local-fixture.mjs gives every other one to the demo and browser-test staff.
const authId = (who) => `fede0000-0000-0000-0000-0000000000${n(who)}`;
const staffId = (who) => `fed50000-0000-0000-0000-0000000000${n(who)}`;
export const trainingEmail = (who) => `${who.replace("_", ".")}@training.test`;

function worldSql() {
  const staff = Object.entries(TRAINING_ACCOUNTS);
  const scoped = ([, a]) => (a.scope === "tenant" ? "null, null" : a.scope === "branch" ? `'${a.branch}'::uuid, null` : `'${a.branch}'::uuid, '${unit(a.dept)}'::uuid`);
  return `
insert into public.tenants (id, name, slug, status, default_currency_code) values ('${TENANT}', 'Horizon Gate Travel', 'training-horizon', 'active', 'EGP')
on conflict do nothing;
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select '${TENANT}', sp.id, 'active' from public.subscription_plans sp
where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = '${TENANT}');
insert into public.branches (id, tenant_id, name, slug) values
  ('${CAIRO}', '${TENANT}', 'Cairo', 'training-horizon-cairo'),
  ('${ALEX}', '${TENANT}', 'Alexandria', 'training-horizon-alexandria')
on conflict do nothing;
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ${DEPTS.map(([d, b, type, name]) => `('${unit(d)}', '${TENANT}', '${b}', '${type}', '${name}')`).join(",\n  ")}
on conflict do nothing;
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ${staff.map(([who, a]) => `('${staffId(who)}', '${TENANT}', '${a.name}', '${trainingEmail(who)}', true, '${authId(who)}')`).join(",\n  ")}
on conflict do nothing;
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select '${TENANT}', v.u, v.b, v.d, true from (values
  ${staff.map(([who, a]) => `('${staffId(who)}'::uuid, '${a.branch}'::uuid, '${unit(a.dept)}'::uuid)`).join(",\n  ")}
) v(u, b, d)
where not exists (select 1 from public.user_branch_assignments x where x.user_id = v.u);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select '${TENANT}', v.u, r.id, v.s, v.b, v.d from (values
  ${staff.map((e) => `('${staffId(e[0])}'::uuid, '${e[1].role}', '${e[1].scope}', ${scoped(e)})`).join(",\n  ")}
) v(u, rc, s, b, d)
join public.roles r on r.code = v.rc
where not exists (select 1 from public.user_role_assignments x where x.user_id = v.u and x.role_id = r.id);
`;
}

/** Runs `body` as the staff member `who`, at aal2, the way PostgREST runs an RPC for a signed-in user. */
const as = (who, body) => `perform set_config('request.jwt.claims', '{"sub":"${authId(who)}","role":"authenticated","aal":"aal2"}', true);\n  ${body}`;

function crmSql() {
  const sales = unit("d1");
  const ops = unit("d2");
  const alexSales = unit("d5");
  const mostafa = staffId("employee");
  const youssef = staffId("alex_employee");
  const rania = staffId("senior");
  const hany = staffId("finance");
  const salma = staffId("sales_manager");
  const lead = (title, source, service, customer, value, priority = "normal") =>
    `public.create_lead(p_branch_id => '${CAIRO}', p_department_id => '${sales}', p_lead_source_code => '${source}', p_title => '${title}', p_priority_code => '${priority}', p_requested_service_type_code => '${service}', p_customer_id => ${customer}, p_expected_value => ${value})`;
  const quote = (customer, leadId, number) =>
    `public.create_quotation(p_customer_id => ${customer}, p_currency_code => 'EGP', p_lead_id => ${leadId}, p_valid_until => current_date + 14, p_quotation_number => '${number}')`;
  const booking = (customer, title, start, extra = "") =>
    `public.create_booking(p_customer_id => ${customer}, p_title => '${title}', p_branch_id => '${CAIRO}', p_department_id => '${ops}', p_travel_start_date => current_date + ${start}, p_travel_end_date => current_date + ${start + 7}, p_destination_country_code => 'SA', p_destination_city => 'Jeddah'${extra})`;
  const item = (b, service, cost, sell, supplier = "null", sub = "null", approval = false) =>
    `public.create_booking_item(p_booking_id => ${b}, p_service_type_code => '${service}', p_currency_code => 'EGP', p_cost_amount => ${cost}, p_selling_amount => ${sell}, p_supplier_id => ${supplier}, p_sub_status_code => ${sub}, p_finance_approval_required => ${approval})`;
  const walk = (fn, id, steps) => steps.map((s) => `perform public.${fn}(${id}, '${s}', 'Training walk-through');`).join("\n  ");
  return `
set local role authenticated;
do $seed$
declare
  laila uuid; omar uuid; pharaoh uuid; heba uuid; ahmed uuid; sara uuid; nour uuid; tamer uuid; omar2 uuid;
  air uuid; hotel uuid; visa uuid; coach uuid;
  l uuid; l_won uuid; l_conv uuid; q uuid; q_acc uuid;
  b uuid; b_main uuid; b_done uuid; b_refund uuid; b_pend uuid; b_alex uuid;
  i uuid; i_umrah uuid; i_a1 uuid; i_a2 uuid; i_a3 uuid; i_alex uuid;
  p uuid; ar uuid; ar2 uuid; inv uuid; pay uuid; rf uuid; c uuid; t uuid; s uuid; m uuid;
begin
  ${as("owner", `if exists (select 1 from public.customers where tenant_id = '${TENANT}' and primary_email = '${MARKER}') then
    return;
  end if;

  -- Customers (Cairo), their contacts, consent, credit, notes and tags.
  laila := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Laila Hamed', p_first_name => 'Laila',
    p_family_name => 'Hamed', p_primary_phone => '+201000900001', p_primary_email => '${MARKER}', p_whatsapp => '+201000900001',
    p_preferred_language_code => 'ar', p_preferred_contact_method_code => 'whatsapp', p_marketing_opt_in => true, p_branch_id => '${CAIRO}');
  omar := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Omar Fathi', p_first_name => 'Omar',
    p_family_name => 'Fathi', p_primary_phone => '+201000900002', p_primary_email => 'omar.fathi@training.example',
    p_preferred_language_code => 'en', p_preferred_contact_method_code => 'phone', p_branch_id => '${CAIRO}');
  pharaoh := public.create_customer(p_customer_type_code => 'company', p_full_name => 'Pharaoh Textiles Co.',
    p_company_name => 'Pharaoh Textiles Co.', p_primary_phone => '+20225900003', p_primary_email => 'travel@pharaoh-textiles.training.example',
    p_preferred_contact_method_code => 'email', p_branch_id => '${CAIRO}');
  heba := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Heba Samir', p_first_name => 'Heba',
    p_family_name => 'Samir', p_primary_phone => '+201000900004', p_preferred_contact_method_code => 'whatsapp', p_branch_id => '${CAIRO}');
  ahmed := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Ahmed Zaki', p_first_name => 'Ahmed',
    p_family_name => 'Zaki', p_primary_phone => '+201000900005', p_primary_email => 'ahmed.zaki@training.example', p_branch_id => '${CAIRO}');
  sara := public.create_customer(p_customer_type_code => 'person', p_full_name => 'سارة الشريف', p_first_name => 'سارة',
    p_family_name => 'الشريف', p_primary_phone => '+201000900006', p_preferred_language_code => 'ar',
    p_preferred_contact_method_code => 'whatsapp', p_branch_id => '${CAIRO}');

  perform public.add_customer_contact_method(laila, 'email', 'laila.work@training.example', false);
  perform public.add_customer_contact_method(pharaoh, 'secondary_phone', '+20225900013', false);
  perform public.record_customer_consent(laila, 'ad_user_data', 'granted', 'whatsapp', 'Agreed on WhatsApp');
  perform public.record_customer_consent(omar, 'ad_user_data', 'denied', 'phone', null);
  update public.customers set credit_limit_amount = 75000, credit_limit_currency_code = 'EGP' where id = pharaoh;
  perform public.add_customer_note(laila, 'Prefers calls after 6 pm.', true, false);
  perform public.add_customer_note(pharaoh, 'Corporate account; invoices go to the finance department.', false, true);
  perform public.add_customer_tag(laila, 'vip');
  perform public.add_customer_tag(pharaoh, 'corporate');
  perform public.add_customer_tag(heba, 'family');
  perform public.add_customer_tag(omar, 'repeat');

  -- Leads: one in every status. The owner creates and assigns; Mostafa works his own queue.
  perform ${lead("Weekend in Hurghada", "website_form", "hotel", "ahmed", 15000)};
  l := ${lead("Free iPhone offer reply", "meta_ads", "custom_service", "null", 0, "low")};
  perform public.advance_lead(l, 'spam', 'Spam reply', 'spam');
  l := ${lead("Hurghada weekend (again)", "website_form", "hotel", "ahmed", 15000)};
  perform public.advance_lead(l, 'duplicate', 'Same request as the first one', 'duplicate');
  perform public.create_lead(p_branch_id => '${CAIRO}', p_department_id => '${sales}', p_lead_source_code => 'direct_call',
    p_title => 'Cairo to Istanbul return flight', p_priority_code => 'low', p_requested_service_type_code => 'flight_ticket',
    p_customer_phone => '+201000900099', p_customer_name => 'Walk-in caller');`)}

  ${as("owner", `l := ${lead("Dahab diving trip", "google_ads_form", "tour_package", "omar", 22000)};
  perform public.assign_lead(l, '${mostafa}', 'Diving specialist');`)}

  ${as("owner", `create temporary table training_leads (k text primary key, id uuid) on commit drop;
  insert into training_leads values
    ('contacted', ${lead("Sharm family holiday", "whatsapp", "hotel", "heba", 48000)}),
    ('qualified', ${lead("Luxor and Aswan cruise", "referral", "tour_package", "sara", 64000)}),
    ('quotation_sent', ${lead("Schengen visa for two", "website_form", "visa", "omar", 9000)}),
    ('negotiation', ${lead("Staff retreat to Ain Sokhna", "referral", "tour_package", "pharaoh", 240000, "urgent")}),
    ('won', ${lead("Umrah for the Hamed family", "whatsapp", "umrah", "laila", 180000, "high")}),
    ('converted', ${lead("Hajj inquiry", "direct_call", "hajj", "null", 320000, "high")}),
    ('lost', ${lead("Paris city break", "meta_ads", "tour_package", "ahmed", 70000)});
  perform public.assign_lead(id, '${mostafa}', null) from training_leads;`)}

  ${as("employee", `perform public.record_lead_interaction(id, 'phone_call', 'Called the customer and confirmed the request.', null) from training_leads;
  perform public.advance_lead(id, 'qualified', 'Budget and dates confirmed', null) from training_leads where k not in ('contacted', 'lost');
  perform public.advance_lead(id, 'quotation_sent', 'Quotation sent', null) from training_leads where k in ('quotation_sent', 'negotiation', 'won', 'converted');
  perform public.advance_lead(id, 'negotiation', 'Customer asked for a better price', null) from training_leads where k = 'negotiation';
  perform public.advance_lead(id, 'won', 'Customer accepted', 'booked') from training_leads where k in ('won', 'converted');
  perform public.advance_lead(id, 'lost', 'Chose a cheaper offer', 'price_rejected') from training_leads where k = 'lost';
  perform public.add_lead_tag(id, 'family') from training_leads where k = 'contacted';
  perform public.create_task(p_title => 'Follow up the qualified lead', p_task_type_code => 'follow_up',
    p_due_at => now() + interval '2 days', p_related_entity_type => 'lead', p_related_entity_id => id) from training_leads where k = 'qualified';
  select id into l_won from training_leads where k = 'won';
  select id into l_conv from training_leads where k = 'converted';`)}

  ${as("owner", `nour := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Nour Hassan', p_first_name => 'Nour',
    p_family_name => 'Hassan', p_primary_phone => '+201000900007', p_branch_id => '${CAIRO}');
  perform public.convert_lead(l_conv, nour, 'Hajj registration opened');

  -- Quotations: one in every status. Mostafa prices them; the owner records the customer's answers.
  q := ${quote("omar", "null", "HG-Q-0001")};
  perform public.add_quotation_item(q, 'hotel', 12000, 1, 'Dahab, 4 nights, half board');
  q := ${quote("omar", "(select id from training_leads where k = 'quotation_sent')", "HG-Q-0002")};
  perform public.add_quotation_item(q, 'visa', 4500, 2, 'Schengen visa service');
  ${walk("advance_quotation", "q", ["sent"])}
  q_acc := ${quote("laila", "l_won", "HG-Q-0003")};
  perform public.add_quotation_item(q_acc, 'umrah', 45000, 4, 'Umrah, 10 nights, Makkah and Madinah');
  ${walk("advance_quotation", "q_acc", ["sent", "accepted"])}
  q := ${quote("pharaoh", "(select id from training_leads where k = 'negotiation')", "HG-Q-0004")};
  perform public.add_quotation_item(q, 'tour_package', 2400, 100, 'Ain Sokhna retreat per person');
  ${walk("advance_quotation", "q", ["sent", "rejected"])}
  q := ${quote("ahmed", "null", "HG-Q-0005")};
  perform public.add_quotation_item(q, 'tour_package', 35000, 2, 'Paris city break');
  ${walk("advance_quotation", "q", ["sent", "expired"])}
  q := ${quote("sara", "null", "HG-Q-0006")};
  perform public.add_quotation_item(q, 'tour_package', 32000, 2, 'Nile cruise');
  ${walk("advance_quotation", "q", ["cancelled"])}

  -- Suppliers.
  air := public.create_supplier(p_name => 'SkyNile Airways', p_supplier_type_code => 'airline', p_phone => '+20225900101',
    p_email => 'sales@skynile.training.example', p_payment_term_code => 'prepaid');
  hotel := public.create_supplier(p_name => 'Lotus Bay Hotel', p_supplier_type_code => 'hotel', p_phone => '+20225900102',
    p_payment_term_code => 'net_15');
  visa := public.create_supplier(p_name => 'Atlas Visa Services', p_supplier_type_code => 'visa_provider',
    p_payment_term_code => 'pay_on_confirmation');
  coach := public.create_supplier(p_name => 'Delta Coach Transport', p_supplier_type_code => 'general_supplier',
    p_payment_term_code => 'credit_limit', p_credit_limit_amount => 100000, p_credit_limit_currency_code => 'EGP');

  -- Bookings in every status, and booking items in every status.
  b := ${booking("omar", "Dahab diving trip", 30)};
  perform ${item("b", "hotel", 8000, 12000, "hotel")};
  b_pend := ${booking("pharaoh", "Staff retreat transport", 45)};
  perform ${item("b_pend", "transport", 20000, 28000, "coach")};
  ${walk("advance_booking", "b_pend", ["pending_approval"])}

  b_main := ${booking("laila", "Umrah for the Hamed family", 20, ", p_lead_id => l_won, p_quotation_id => q_acc")};
  ${walk("advance_booking", "b_main", ["pending_approval", "confirmed", "in_progress"])}
  i := ${item("b_main", "flight_ticket", 60000, 72000, "air")};
  perform public.advance_booking_item(i, 'pending', 'Seats held', 'reserved', null);
  perform public.advance_booking_item(i, 'confirmed', 'Tickets issued', 'ticketed', null);
  i := ${item("b_main", "hotel", 70000, 85000, "hotel")};
  perform public.advance_booking_item(i, 'pending', 'Rooms requested', 'reserved', null);
  perform public.advance_booking_item(i, 'confirmed', 'Rooms confirmed', 'confirmed', null);
  perform public.advance_booking_item(i, 'in_progress', 'Guests checked in', 'checked_in', null);
  i := ${item("b_main", "visa", 6000, 9000, "visa")};
  perform public.advance_booking_item(i, 'pending', 'Waiting for passports', 'documents_pending', null);
  i := ${item("b_main", "transport", 3000, 4500, "coach")};
  perform public.advance_booking_item(i, 'completed', 'Airport transfer done', 'completed', null);
  i := ${item("b_main", "insurance", 1200, 2000)};
  perform public.advance_booking_item(i, 'cancelled', 'Customer has own cover', null, 'customer_cancelled');
  i := ${item("b_main", "tour_package", 4000, 6000)};
  perform public.advance_booking_item(i, 'pending', 'Ziyarat tour booked', 'reserved', null);
  perform public.advance_booking_item(i, 'confirmed', 'Ziyarat tour confirmed', 'confirmed', null);
  perform public.advance_booking_item(i, 'no_show', 'Group missed the bus', null, null);
  perform ${item("b_main", "custom_service", 0, 500)};

  -- A completed family Umrah, its four passengers linked to the item.
  b_done := ${booking("heba", "Samir family Umrah", -40)};
  i_umrah := ${item("b_done", "umrah", 120000, 150000, "null", "'visa_submitted'")};
  perform public.advance_booking_item(i_umrah, 'pending', 'Visas submitted', 'visa_issued', null);
  perform public.advance_booking_item(i_umrah, 'confirmed', 'Visas issued', 'visa_issued', null);
  perform public.advance_booking_item(i_umrah, 'completed', 'Family travelled', 'travelled', null);
  p := public.create_passenger(p_first_name => 'Heba', p_family_name => 'Samir', p_full_name => 'Heba Samir', p_customer_id => heba,
    p_relationship_to_customer_code => 'self', p_date_of_birth => date '1988-03-14', p_nationality_code => 'EG');
  perform public.link_passenger_to_booking_item(i_umrah, p, null, null);
  p := public.create_passenger(p_first_name => 'Khaled', p_family_name => 'Samir', p_full_name => 'Khaled Samir', p_customer_id => heba,
    p_relationship_to_customer_code => 'spouse', p_date_of_birth => date '1985-07-02', p_nationality_code => 'EG');
  perform public.link_passenger_to_booking_item(i_umrah, p, null, null);
  p := public.create_passenger(p_first_name => 'Yara', p_family_name => 'Samir', p_full_name => 'Yara Samir', p_passenger_type_code => 'child',
    p_customer_id => heba, p_relationship_to_customer_code => 'child', p_date_of_birth => date '2016-11-20', p_nationality_code => 'EG');
  perform public.link_passenger_to_booking_item(i_umrah, p, 30000, null);
  p := public.create_passenger(p_first_name => 'Adam', p_family_name => 'Samir', p_full_name => 'Adam Samir', p_passenger_type_code => 'infant',
    p_customer_id => heba, p_relationship_to_customer_code => 'child', p_date_of_birth => date '2025-01-09', p_nationality_code => 'EG');
  perform public.link_passenger_to_booking_item(i_umrah, p, 5000, null);
  ${walk("advance_booking", "b_done", ["pending_approval", "confirmed", "in_progress", "issued", "completed"])}
  -- A passenger with no customer (SPEC-356 deferred case).
  perform public.create_passenger(p_first_name => 'Guest', p_family_name => 'Traveller', p_full_name => 'Guest Traveller', p_nationality_code => 'FR');

  b := ${booking("ahmed", "Hurghada weekend", 60)};
  perform ${item("b", "hotel", 9000, 11000, "hotel")};
  ${walk("advance_booking", "b", ["pending_approval", "cancelled"])}
  b := ${booking("sara", "Istanbul flights", 15)};
  perform ${item("b", "flight_ticket", 18000, 21000, "air")};
  ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued", "void"])}
  b_refund := ${booking("omar", "Jeddah business trip", 10)};
  perform ${item("b_refund", "flight_ticket", 16000, 19000, "air")};
  ${walk("advance_booking", "b_refund", ["pending_approval", "confirmed", "in_progress", "issued", "refunded"])}
  b := ${booking("sara", "Sharm El Sheikh honeymoon", 75)};
  perform ${item("b", "hotel", 14000, 17500, "hotel")};
  ${walk("advance_booking", "b", ["pending_approval", "confirmed"])}
  b := ${booking("ahmed", "Riyadh exhibition visit", 25)};
  perform ${item("b", "flight_ticket", 12000, 14500, "air")};
  ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued"])}
  b := ${booking("omar", "Dubai conference trip", 35)};
  perform ${item("b", "flight_ticket", 15000, 18000, "air")};
  ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued", "reissue"])}

  -- Items that need finance approval, on the pending booking.
  i_a1 := ${item("b_pend", "hotel", 30000, 33000, "hotel", "null", true)};
  i_a2 := ${item("b_pend", "tour_package", 50000, 52000, "null", "null", true)};
  i_a3 := ${item("b_pend", "custom_service", 9000, 9500, "null", "null", true)};
  -- Rania operates them: a finance approval request is scoped to items assigned to the requester.
  perform public.reassign_booking_item(p_booking_item_id => x, p_reason => 'Rania operates the retreat',
    p_operational_owner_user_id => '${rania}') from unnest(array[i_a1, i_a2, i_a3]) x;`)}

  ${as("senior", `ar := public.request_finance_approval(i_a1, 'Margin below 10 percent');
  ar2 := public.request_finance_approval(i_a2, 'Margin below 5 percent');
  perform public.request_finance_approval(i_a3, 'Margin below 6 percent');`)}

  ${as("finance", `perform public.review_finance_approval(ar, 'approved', 'Corporate rate agreed');
  perform public.review_finance_approval(ar2, 'rejected', 'Margin too low');

  -- Invoices in every status, a payment, a receipt.
  perform public.create_invoice(p_customer_id => omar, p_currency_code => 'EGP', p_total_amount => 12000);
  inv := public.create_invoice(p_customer_id => pharaoh, p_currency_code => 'EGP', p_total_amount => 28000, p_booking_id => b_pend,
    p_due_date => current_date + 30);
  perform public.issue_invoice(inv, 'Sent to the finance department');
  inv := public.create_invoice(p_customer_id => laila, p_currency_code => 'EGP', p_total_amount => 179000, p_booking_id => b_main,
    p_due_date => current_date + 10);
  perform public.issue_invoice(inv, 'Deposit due');
  perform public.record_payment(p_invoice_id => inv, p_amount => 60000, p_payment_method_code => 'bank_transfer', p_reference_number => 'TRN-0001');
  inv := public.create_invoice(p_customer_id => heba, p_currency_code => 'EGP', p_total_amount => 150000, p_booking_id => b_done);
  perform public.issue_invoice(inv, 'Final invoice');
  pay := public.record_payment(p_invoice_id => inv, p_amount => 150000, p_payment_method_code => 'cash', p_reference_number => 'CSH-0001');
  perform public.issue_receipt(pay);
  inv := public.create_invoice(p_customer_id => ahmed, p_currency_code => 'EGP', p_total_amount => 11000);
  perform public.issue_invoice(inv, 'Issued in error');
  perform public.void_invoice(inv, 'Booking cancelled');

  -- Refunds: requested, completed, rejected.
  perform public.record_refund(p_customer_id => omar, p_amount => 19000, p_currency_code => 'EGP',
    p_refund_reason_code => 'customer_cancelled', p_booking_id => b_refund);
  rf := public.record_refund(p_customer_id => heba, p_amount => 2000, p_currency_code => 'EGP', p_refund_reason_code => 'price_difference',
    p_booking_id => b_done, p_original_payment_id => pay);
  ${walk("advance_refund", "rf", ["approved", "processing", "completed"])}
  rf := public.record_refund(p_customer_id => laila, p_amount => 5000, p_currency_code => 'EGP', p_refund_reason_code => 'other',
    p_booking_id => b_main);
  ${walk("advance_refund", "rf", ["rejected"])}
  -- The other refund states: approved, processing, cancelled.
  rf := public.record_refund(p_customer_id => laila, p_amount => 1000, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
  ${walk("advance_refund", "rf", ["approved"])}
  rf := public.record_refund(p_customer_id => laila, p_amount => 1200, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
  ${walk("advance_refund", "rf", ["approved", "processing"])}
  rf := public.record_refund(p_customer_id => laila, p_amount => 800, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
  ${walk("advance_refund", "rf", ["cancelled"])}

  -- Supplier payment, chart of accounts and two journal entries.
  perform public.record_supplier_payment(p_supplier_id => air, p_amount => 60000, p_currency_code => 'EGP',
    p_payment_method_code => 'bank_transfer', p_booking_id => b_main, p_reference_number => 'SUP-0001');
  perform public.seed_default_chart_of_accounts();
  perform public.create_journal_entry('manual_entry', current_date - 60, 'Owner capital',
    '[{"account_code":"1000","debit":500000,"currency":"EGP","description":"Capital paid in"},{"account_code":"3000","credit":500000,"currency":"EGP","description":"Owner equity"}]'::jsonb);
  perform public.create_journal_entry('manual_entry', current_date - 5, 'Office rent',
    '[{"account_code":"6000","debit":25000,"currency":"EGP","description":"Monthly rent"},{"account_code":"1000","credit":25000,"currency":"EGP","description":"Paid by bank"}]'::jsonb);`)}

  ${as("owner", `-- Service requests and complaints in every status.
  s := public.create_service_request(p_customer_id => laila, p_title => 'Wheelchair at Jeddah airport',
    p_service_request_type_code => 'special_assistance', p_service_request_severity_code => 'high', p_booking_id => b_main);
  s := public.create_service_request(p_customer_id => laila, p_title => 'Extra baggage', p_service_request_type_code => 'extra_baggage', p_booking_id => b_main);
  ${walk("advance_service_request", "s", ["in_progress"])}
  s := public.create_service_request(p_customer_id => omar, p_title => 'Seat by the window', p_service_request_type_code => 'seat_request');
  ${walk("advance_service_request", "s", ["in_progress", "awaiting_customer"])}
  s := public.create_service_request(p_customer_id => pharaoh, p_title => 'Change hotel to sea view', p_service_request_type_code => 'hotel_change');
  ${walk("advance_service_request", "s", ["in_progress", "awaiting_supplier"])}
  s := public.create_service_request(p_customer_id => heba, p_title => 'Copy of the invoice', p_service_request_type_code => 'invoice_request');
  ${walk("advance_service_request", "s", ["in_progress", "resolved"])}
  s := public.create_service_request(p_customer_id => heba, p_title => 'Visa status', p_service_request_type_code => 'visa_follow_up',
    p_service_request_severity_code => 'low');
  ${walk("advance_service_request", "s", ["in_progress", "resolved", "closed"])}

  c := public.create_complaint(p_customer_id => ahmed, p_title => 'Refund taking too long', p_complaint_category_code => 'pricing');
  c := public.create_complaint(p_customer_id => laila, p_title => 'Hotel room not as described', p_complaint_category_code => 'service_quality',
    p_complaint_severity_code => 'high', p_booking_id => b_main);
  ${walk("advance_complaint", "c", ["acknowledged"])}
  c := public.create_complaint(p_customer_id => omar, p_title => 'Ticket name misspelled', p_complaint_category_code => 'ticketing');
  ${walk("advance_complaint", "c", ["acknowledged", "in_progress"])}
  c := public.create_complaint(p_customer_id => sara, p_title => 'Missing visa documents', p_complaint_category_code => 'documentation');
  ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "awaiting_customer"])}
  c := public.create_complaint(p_customer_id => pharaoh, p_title => 'Coach arrived late', p_complaint_category_code => 'supplier_issue',
    p_complaint_severity_code => 'urgent');
  ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "awaiting_supplier"])}
  c := public.create_complaint(p_customer_id => heba, p_title => 'Lost bag in Jeddah', p_complaint_category_code => 'baggage', p_booking_id => b_done);
  ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "resolved"])}
  c := public.create_complaint(p_customer_id => heba, p_title => 'Agent did not call back', p_complaint_category_code => 'other',
    p_complaint_severity_code => 'low');
  ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "resolved", "closed"])}

  -- Tasks in every status, one overdue.
  perform public.create_task(p_title => 'Call Laila about passports', p_task_type_code => 'call_customer', p_owner_user_id => '${mostafa}',
    p_due_at => now() + interval '1 day', p_related_entity_type => 'customer', p_related_entity_id => laila);
  t := public.create_task(p_title => 'Verify the Samir passports', p_task_type_code => 'verify_passport', p_owner_user_id => '${rania}',
    p_priority_code => 'high', p_due_at => now() + interval '2 days');
  ${walk("advance_task", "t", ["in_progress"])}
  t := public.create_task(p_title => 'Collect the Hamed deposit', p_task_type_code => 'collect_payment', p_owner_user_id => '${hany}');
  ${walk("advance_task", "t", ["in_progress", "completed"])}
  t := public.create_task(p_title => 'Send the Nile cruise quotation', p_task_type_code => 'send_quotation', p_owner_user_id => '${mostafa}');
  ${walk("advance_task", "t", ["cancelled"])}
  perform public.create_task(p_title => 'Follow up the Ain Sokhna retreat', p_task_type_code => 'follow_up', p_owner_user_id => '${salma}',
    p_priority_code => 'urgent', p_due_at => now() - interval '2 days');

  -- Conversations in every status, with messages.
  m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => laila, p_booking_id => b_main);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'Is the hotel near the Haram?');
  m := public.start_conversation(p_channel_code => 'phone', p_customer_id => omar);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'I need to change my flight date.');
  ${walk("advance_conversation", "m", ["assigned"])}
  perform public.send_conversation_message(m, 'outbound', 'user', 'Checking the airline now.');
  m := public.start_conversation(p_channel_code => 'email', p_customer_id => pharaoh);
  perform public.send_conversation_message(m, 'outbound', 'user', 'Please send the staff list.');
  ${walk("advance_conversation", "m", ["assigned", "pending_customer"])}
  m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => ahmed);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'Where is my refund?');
  ${walk("advance_conversation", "m", ["assigned", "escalated"])}
  m := public.start_conversation(p_channel_code => 'website_form', p_customer_id => heba);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'Thank you for the trip.');
  perform public.send_conversation_message(m, 'internal', 'user', 'Ask for a review.');
  ${walk("advance_conversation", "m", ["assigned", "closed"])}
  m := public.start_conversation(p_channel_code => 'phone', p_customer_id => sara);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'Can I pay the rest in two parts?');
  ${walk("advance_conversation", "m", ["assigned", "pending_internal"])}

  -- Marketing campaigns in every status.
  perform public.create_marketing_campaign(p_campaign_name => 'Ramadan Umrah 2027', p_platform_code => 'meta_ads');
  m := public.create_marketing_campaign(p_campaign_name => 'Summer Sahel', p_platform_code => 'google_ads', p_started_at => now() - interval '20 days');
  ${walk("advance_marketing_campaign", "m", ["active"])}
  m := public.create_marketing_campaign(p_campaign_name => 'Winter Luxor', p_platform_code => 'meta_ads');
  ${walk("advance_marketing_campaign", "m", ["active", "paused"])}
  m := public.create_marketing_campaign(p_campaign_name => 'Hajj early booking', p_platform_code => 'website');
  ${walk("advance_marketing_campaign", "m", ["active", "ended"])}
  m := public.create_marketing_campaign(p_campaign_name => 'Eid 2026', p_platform_code => 'manual');
  ${walk("advance_marketing_campaign", "m", ["active", "ended", "archived"])}

  -- Company assets: physical and digital.
  insert into public.company_assets (tenant_id, name, asset_type, purchase_date, purchase_amount, currency_code, status, asset_kind, branch_id)
  values ('${TENANT}', 'Sales laptops (6)', 'laptop', current_date - 200, 180000, 'EGP', 'in_use', 'physical', '${CAIRO}'),
         ('${TENANT}', 'Office printer', 'printer', current_date - 400, 15000, 'EGP', 'in_repair', 'physical', '${CAIRO}');
  insert into public.company_assets (tenant_id, name, asset_type, purchase_amount, currency_code, status, asset_kind, starts_on, ends_on, branch_id)
  values ('${TENANT}', 'horizongate.training.example domain', 'domain', 25, 'USD', 'active', 'digital', current_date - 100, current_date + 265, '${CAIRO}');`)}

  ${as("alex_manager", `-- Alexandria: its own records, invisible to Cairo staff.
  omar2 := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Omar F. (Alexandria)', p_first_name => 'Omar',
    p_family_name => 'Farid', p_primary_phone => '+201000900002', p_branch_id => '${ALEX}', p_allow_duplicate => true);
  tamer := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Tamer Wahba', p_first_name => 'Tamer',
    p_family_name => 'Wahba', p_primary_phone => '+201000900201', p_primary_email => 'tamer.wahba@training.example', p_branch_id => '${ALEX}');
  l := public.create_lead(p_branch_id => '${ALEX}', p_department_id => '${alexSales}', p_lead_source_code => 'direct_call',
    p_title => 'Marsa Matrouh summer house', p_priority_code => 'normal', p_requested_service_type_code => 'hotel', p_customer_id => tamer,
    p_expected_value => 30000);
  perform public.assign_lead(l, '${youssef}', null);
  perform public.create_lead(p_branch_id => '${ALEX}', p_department_id => '${alexSales}', p_lead_source_code => 'whatsapp',
    p_title => 'Umrah for two', p_priority_code => 'high', p_requested_service_type_code => 'umrah', p_customer_id => omar2, p_expected_value => 90000);
  q := public.create_quotation(p_customer_id => tamer, p_currency_code => 'EGP', p_lead_id => l, p_valid_until => current_date + 10,
    p_quotation_number => 'HG-Q-A001');
  perform public.add_quotation_item(q, 'hotel', 30000, 1, 'Marsa Matrouh, 7 nights');
  b_alex := public.create_booking(p_customer_id => tamer, p_title => 'Marsa Matrouh summer house', p_branch_id => '${ALEX}',
    p_department_id => '${unit("d6")}', p_travel_start_date => current_date + 50, p_travel_end_date => current_date + 57,
    p_destination_country_code => 'EG', p_destination_city => 'Marsa Matrouh');
  i_alex := ${item("b_alex", "hotel", 28000, 29000, "null", "null", true)};
  -- A finance approval request in Alexandria (approval_requests has no branch column).
  perform public.request_finance_approval(i_alex, 'Margin below 4 percent');
  perform public.create_service_request(p_customer_id => tamer, p_title => 'Beach umbrella', p_service_request_type_code => 'other');
  perform public.create_complaint(p_customer_id => omar2, p_title => 'Slow reply on WhatsApp', p_complaint_category_code => 'service_quality');
  m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => tamer);
  perform public.send_conversation_message(m, 'inbound', 'customer', 'Is breakfast included?');
  perform public.create_task(p_title => 'Call Tamer about the deposit', p_task_type_code => 'call_customer', p_owner_user_id => '${youssef}',
    p_due_at => now() + interval '1 day');`)}
end
$seed$;
reset role;
`;
}

const { apiUrl, secretKey } = stackStatus();
const host = new URL(apiUrl).hostname;
if (host !== "127.0.0.1" && host !== "localhost") throw new Error(`seed:training runs on the local stack only, not ${host}.`);

const password = process.env.TRAINING_PASSWORD || randomBytes(12).toString("base64url");
const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
for (const who of Object.keys(TRAINING_ACCOUNTS)) {
  const id = authId(who);
  const email = trainingEmail(who);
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
psql(`begin;\n${worldSql()}\n${crmSql()}\ncommit;`);

console.log("Seeded the training company Horizon Gate Travel (Cairo and Alexandria):");
for (const [who, a] of Object.entries(TRAINING_ACCOUNTS)) console.log(`  ${trainingEmail(who)}  (${a.role}, ${a.branch === CAIRO ? "Cairo" : "Alexandria"})`);
console.log(process.env.TRAINING_PASSWORD ? "Password: the TRAINING_PASSWORD you set." : `Password for every account: ${password}`);
