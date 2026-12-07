-- pgTAP: customers and leads carry catalog tags only through the caller's own authority and tenant, the six
-- missing department types exist, and the five service types that had no sub-status vocabulary now have one that
-- the booking-item door and the table door both enforce (SPEC-353, G15, G8, G9).
--
-- FOUND: no table held a customer or lead tag; department_type stopped at seven values with no visa, hotels,
-- tourism, umrah_hajj, human_resources or marketing; app.sub_status_family mapped only flight_ticket, visa and hotel,
-- and create_booking_item and advance_booking_item each repeated that mapping in their own CASE.
--
-- ATTACK-CLASSES: TENANT AUTH STATE OBSERVABILITY
-- The surface (two RLS tables, four wrappers), a trainee without CREATE_CUSTOMER at the RPC and the table door, an
-- employee who is not the lead's handler, the handler's happy path with idempotent add, removal and re-add, an
-- unknown tag, another tenant's owner, the stored attribution, the new department types, the five families at the
-- RPC and the table door, a family-crossing value, custom_service without a family, and the session-less call.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(36);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

insert into auth.users (id, email) values
  ('c2060000-0000-0000-0000-0000000000a1','owner206@example.com'),
  ('c2060000-0000-0000-0000-0000000000a2','handler206@example.com'),
  ('c2060000-0000-0000-0000-0000000000a3','other206@example.com'),
  ('c2060000-0000-0000-0000-0000000000a4','trainee206@example.com'),
  ('c2060000-0000-0000-0000-0000000000b1','rival206@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2060000-0000-0000-0000-000000000001','Tagged Travel','tagged-travel-206','active'),
  ('c2060000-0000-0000-0000-000000000002','Rival Travel','rival-travel-206','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2060000-0000-0000-0000-00000000000a','c2060000-0000-0000-0000-000000000001','Luxor','luxor'),
  ('c2060000-0000-0000-0000-00000000000c','c2060000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2060000-0000-0000-0000-0000000000c1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a','sales','Luxor Sales'),
  ('c2060000-0000-0000-0000-0000000000c3','c2060000-0000-0000-0000-000000000002','c2060000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2060000-0000-0000-0000-000000000011','c2060000-0000-0000-0000-000000000001','Owner','owner206@example.com',true,'c2060000-0000-0000-0000-0000000000a1'),
  ('c2060000-0000-0000-0000-000000000012','c2060000-0000-0000-0000-000000000001','Handler','handler206@example.com',true,'c2060000-0000-0000-0000-0000000000a2'),
  ('c2060000-0000-0000-0000-000000000013','c2060000-0000-0000-0000-000000000001','Other','other206@example.com',true,'c2060000-0000-0000-0000-0000000000a3'),
  ('c2060000-0000-0000-0000-000000000014','c2060000-0000-0000-0000-000000000001','Trainee','trainee206@example.com',true,'c2060000-0000-0000-0000-0000000000a4'),
  ('c2060000-0000-0000-0000-000000000021','c2060000-0000-0000-0000-000000000002','Rival','rival206@example.com',true,'c2060000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.tid, v.uid, v.bid, v.did, true
from (values ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000011'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000012'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000013'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000014'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
             ('c2060000-0000-0000-0000-000000000002'::uuid,'c2060000-0000-0000-0000-000000000021'::uuid,'c2060000-0000-0000-0000-00000000000c'::uuid,'c2060000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000012'::uuid,'employee'),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000013'::uuid,'employee'),
             ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000014'::uuid,'trainee'),
             ('c2060000-0000-0000-0000-000000000002'::uuid,'c2060000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2060000-0000-0000-0000-0000000000d1','c2060000-0000-0000-0000-000000000001','person','Tagged Customer');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
values ('c2060000-0000-0000-0000-0000000000f1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a',
        'c2060000-0000-0000-0000-0000000000c1','c2060000-0000-0000-0000-0000000000d1','confirmed','Pilgrimage Booking','F206-REF-1',
        'c2060000-0000-0000-0000-000000000011');
-- Unassigned first: app.require_assignment_history refuses an assignee with no current lead_assignments row.
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
values ('c2060000-0000-0000-0000-0000000000e1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a',
        'c2060000-0000-0000-0000-0000000000c1','direct_call','new','Tagged Lead');
insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current)
values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000e1','c2060000-0000-0000-0000-000000000012',true);
update public.leads set assigned_user_id = 'c2060000-0000-0000-0000-000000000012',
                        owner_user_id    = 'c2060000-0000-0000-0000-000000000012',
                        lead_status_code = 'assigned'
 where id = 'c2060000-0000-0000-0000-0000000000e1';

-- The surface.
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname in ('customer_tags','lead_tags') and c.relkind = 'r' and c.relrowsecurity),
          2, 'customer_tags and lead_tags exist with row level security on');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.proname in ('add_customer_tag','remove_customer_tag','add_lead_tag','remove_lead_tag')
             and has_function_privilege('authenticated', p.oid, 'execute')
             and not has_function_privilege('anon', p.oid, 'execute')),
          4, 'the four tag RPCs are exposed to authenticated and not to anon');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname in ('customer_tags','lead_tags')
             and not has_table_privilege('anon', c.oid, 'select')
             and not has_table_privilege('authenticated', c.oid, 'delete')),
          2, 'anon reads no tag and nobody deletes one: removal is a recorded state');

-- A trainee: no CREATE_CUSTOMER.
select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a4');
set local role authenticated;

select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                 '42501', 'permission denied: CREATE_CUSTOMER', 'a trainee without CREATE_CUSTOMER tags no customer through the RPC');
select throws_ok($$ insert into public.customer_tags (tenant_id, customer_id, tag_code)
                    values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000d1','vip') $$,
                 '42501', 'permission denied: CREATE_CUSTOMER', 'nor through the table door');

-- An employee who is not the lead's handler and holds no ASSIGN_LEAD.
reset role;
select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a3');
set local role authenticated;

select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'vip') $$,
                 '42501', 'permission denied: not the assigned handler and lacks ASSIGN_LEAD', 'an employee who is not the handler tags no lead');

-- The handler.
reset role;
select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a2');
set local role authenticated;

select lives_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                'an employee with CREATE_CUSTOMER tags a customer');
select is(public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip'),
          (select id from public.customer_tags
            where customer_id = 'c2060000-0000-0000-0000-0000000000d1' and tag_code = 'vip' and is_active),
          'adding the same tag again returns the active row, not a second one');
select lives_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                'the handler tags its own lead');
select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'no_such_tag') $$,
                 '23514', 'lead_tags .tag_code : "no_such_tag" is not an active value of catalog family "record_tag"', 'an unknown tag is refused by the catalog');
select lives_ok($$ select public.remove_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                'the handler removes the tag');
select is((select count(*)::int from public.lead_tags
            where lead_id = 'c2060000-0000-0000-0000-0000000000e1' and is_active),
          0, 'no active tag remains after removal');
select lives_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                'a removed tag may be added again');
select is((select count(*)::int || '|' || count(*) filter (where is_active)::int from public.lead_tags
            where lead_id = 'c2060000-0000-0000-0000-0000000000e1'),
          '2|1', 're-adding writes a new active row and keeps the removed one as history');
select lives_ok($$ select public.remove_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'corporate') $$,
                'removing a tag the customer does not carry changes nothing and does not fail');

-- Another tenant's owner.
reset role;
select pg_temp.as_user('c2060000-0000-0000-0000-0000000000b1');
set local role authenticated;

select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                 'P0001', 'customer is not in your tenant', 'another tenant''s owner tags no customer of ours');
select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'vip') $$,
                 '42501', 'lead is not in your tenant', 'nor a lead of ours');
select is((select count(*)::int from public.customer_tags), 0, 'and reads none of our customer tags');

-- Stored state, as postgres, with no session left over from the rival.
reset role;
select set_config('request.jwt.claims', '', true);
select is((select tag_code || '|' || is_active || '|' || created_by::text || '|' || (removed_at is null) from public.customer_tags
            where customer_id = 'c2060000-0000-0000-0000-0000000000d1'),
          'vip|true|c2060000-0000-0000-0000-000000000012|true', 'one active customer tag, attributed to the handler');
select is((select count(*)::int from public.lead_tags
            where lead_id = 'c2060000-0000-0000-0000-0000000000e1' and not is_active and removed_at is not null),
          1, 'the removed lead tag keeps its removal time');

-- G8: department types.
select is((select count(*)::int from public.catalog_values
            where catalog_type_code = 'department_type' and tenant_id is null and is_active
              and code in ('visa','hotels','tourism','umrah_hajj','human_resources','marketing')),
          6, 'the six missing department types exist');
select lives_ok($$ insert into public.departments (tenant_id, branch_id, department_type_code, name)
                   values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a','umrah_hajj','Luxor Pilgrimage') $$,
                'a department of a new type can be created');

-- G9: sub-status families.
select is((select count(*)::int from public.catalog_types
            where code in ('umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status')
              and is_active),
          5, 'the five new sub-status families exist');
select is((select count(*)::int from public.catalog_values
            where catalog_type_code in ('umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status')
              and tenant_id is null and is_active),
          20, 'each new family has its four values');
select is(array[app.sub_status_family('umrah'), app.sub_status_family('hajj'), app.sub_status_family('tour_package'),
                app.sub_status_family('insurance'), app.sub_status_family('transport')],
          array['umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status'],
          'sub_status_family maps each of the five service types to its family');
select is(app.sub_status_family('custom_service'), null, 'custom_service keeps no family');

select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a1');
set local role authenticated;

select lives_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'umrah', 'EGP', 0, 0, null, 'visa_submitted', false) $$,
                'the booking-item door accepts an umrah item with an umrah sub-status');
select throws_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'custom_service', 'EGP', 0, 0, null, 'reserved', false) $$,
                 'P0001', 'service_type custom_service does not support a sub_status',
                 'the booking-item door refuses a sub-status on custom_service');
select throws_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'umrah', 'EGP', 0, 0, null, 'ticketed', false) $$,
                 'P0001', 'unknown umrah_sub_status value: ticketed',
                 'the booking-item door refuses a value of another family');

reset role;
select is((select sub_status_code from public.booking_items
            where booking_id = 'c2060000-0000-0000-0000-0000000000f1' and service_type_code = 'umrah'),
          'visa_submitted', 'the umrah item stores its sub-status');
select lives_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, currency_code)
                   values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000f1','hajj','draft','permit_issued','EGP') $$,
                'the table door accepts a hajj item with a hajj sub-status');
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, currency_code)
                    values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000f1','transport','draft','reserved','EGP') $$,
                 '23514', 'unknown or inactive transport_sub_status value: reserved',
                 'the table door refuses a value of another family');

-- No session.
select set_config('request.jwt.claims', '', true);
select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                 'P0001', 'no active tenant for caller', 'a session-less caller tags nothing');
select throws_ok($$ update public.customer_tags set tag_code = 'corporate'
                    where customer_id = 'c2060000-0000-0000-0000-0000000000d1' and tag_code = 'vip' $$,
                 '23514', 'a tag is only removed; place a new one instead',
                 'a placed tag is never rewritten, session or none');
-- The guard's one exemption, the session-less platform write, pinned per table (Test 10 credits it by name).
select lives_ok($$ insert into public.customer_tags (tenant_id, customer_id, tag_code)
                   values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000d1','corporate') $$,
                'a session-less platform write places a customer tag: the guard''s one exemption');
select lives_ok($$ insert into public.lead_tags (tenant_id, lead_id, tag_code)
                   values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000e1','corporate') $$,
                'a session-less platform write places a lead tag: the guard''s one exemption');

select * from finish();
rollback;
