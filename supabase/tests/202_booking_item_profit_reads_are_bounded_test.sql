-- pgTAP: a filtered read of the booking-item profit view touches only the rows it asks for (SPEC-351).
--
-- FOUND: reporting.booking_item_profit took booking_id and booking_item_id from the output of
-- app.booking_item_profit, a plpgsql function the planner cannot see into. A filter on those columns was
-- applied after the function had run once for every booking item the caller can read, so one booking's
-- read cost the whole tenant (603 ms locally for one booking of 2 items among 80). The view now takes both keys from
-- public.booking_items, where the filter reaches the table and its indexes.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- PERF-3: an unbounded read reached through a filter (the plan), a rewrite that changes what is returned
-- (equivalence with the function), a rewrite that loses the margin mask (PRIVILEGE), the cancelled, no-show and
-- archived exclusions (STATE, BUSINESS), tenant isolation (TENANT), the anonymous role (AUTH), and the
-- security_invoker option (PRIVILEGE).
--
-- Runs as `authenticated` wherever RLS or a column privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(14);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

-- The plan of a query as JSON, so a test can ask which relation a filter reached.
create function pg_temp.plan_of(p_query text) returns jsonb language plpgsql as $$
declare v json;
begin
  execute 'explain (format json, costs false) ' || p_query into v;
  return v::jsonb;
end;
$$;

insert into auth.users (id, email) values
  ('c2020000-0000-0000-0000-0000000000a1','seller202@example.com'),
  ('c2020000-0000-0000-0000-0000000000a2','peer202@example.com'),
  ('c2020000-0000-0000-0000-0000000000a3','money202@example.com'),
  ('c2020000-0000-0000-0000-0000000000b1','rival202@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2020000-0000-0000-0000-000000000001','Bounded Travel','bounded-travel-202','active'),
  ('c2020000-0000-0000-0000-000000000002','Rival Travel','rival-travel-202','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ('c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2020000-0000-0000-0000-00000000000b','c2020000-0000-0000-0000-000000000002','Dahab','dahab');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2020000-0000-0000-0000-0000000000c1','c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2020000-0000-0000-0000-0000000000c2','c2020000-0000-0000-0000-000000000002','c2020000-0000-0000-0000-00000000000b','sales','Dahab Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2020000-0000-0000-0000-000000000011','c2020000-0000-0000-0000-000000000001','Seller','seller202@example.com',true,'c2020000-0000-0000-0000-0000000000a1'),
  ('c2020000-0000-0000-0000-000000000012','c2020000-0000-0000-0000-000000000001','Peer','peer202@example.com',true,'c2020000-0000-0000-0000-0000000000a2'),
  ('c2020000-0000-0000-0000-000000000013','c2020000-0000-0000-0000-000000000001','Finance','money202@example.com',true,'c2020000-0000-0000-0000-0000000000a3'),
  ('c2020000-0000-0000-0000-000000000021','c2020000-0000-0000-0000-000000000002','Rival','rival202@example.com',true,'c2020000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-000000000011','c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-0000000000c1',true),
  ('c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-000000000012','c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-0000000000c1',true),
  ('c2020000-0000-0000-0000-000000000002','c2020000-0000-0000-0000-000000000021','c2020000-0000-0000-0000-00000000000b','c2020000-0000-0000-0000-0000000000c2',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000011'::uuid,'employee'),
             ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000012'::uuid,'employee'),
             ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
             ('c2020000-0000-0000-0000-000000000002'::uuid,'c2020000-0000-0000-0000-000000000021'::uuid,'tenant_owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
  ('c2020000-0000-0000-0000-0000000000d1','c2020000-0000-0000-0000-000000000001','person','Bounded Customer','+201115550202');
-- Two bookings, so a read of one must not return the other.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id,
                             owner_branch_id, owner_department_id, booking_status_code, title, booking_reference)
select v.id, 'c2020000-0000-0000-0000-000000000001', 'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1',
       'c2020000-0000-0000-0000-0000000000d1', 'c2020000-0000-0000-0000-000000000011',
       'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1', 'draft', v.title, v.ref
from (values ('c2020000-0000-0000-0000-0000000000f1'::uuid,'Abu Simbel','BK-ASW-2021'),
             ('c2020000-0000-0000-0000-0000000000f9'::uuid,'Philae','BK-ASW-2029')) as v(id, title, ref);

-- On booking f1: a live hotel (5000 / 3000), a live transport (800 / 500), a cancelled flight, a no-show tour
-- and an archived visa. Only the first two belong in the view. Booking f9 holds one live item of its own.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, is_archived,
                                  owner_user_id, sales_owner_user_id, owner_branch_id, owner_department_id,
                                  currency_code, cost_amount, selling_amount)
select v.id, 'c2020000-0000-0000-0000-000000000001', v.booking, v.service, v.status, v.archived,
       'c2020000-0000-0000-0000-000000000011', 'c2020000-0000-0000-0000-000000000011',
       'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1', 'EGP', v.cost, v.sell
from (values ('c2020000-0000-0000-0000-0000000000e1'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'hotel','draft',false,3000,5000),
             ('c2020000-0000-0000-0000-0000000000e2'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'transport','draft',false,500,800),
             ('c2020000-0000-0000-0000-0000000000e3'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'flight_ticket','cancelled',false,900,1200),
             ('c2020000-0000-0000-0000-0000000000e4'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'tour_package','no_show',false,100,300),
             ('c2020000-0000-0000-0000-0000000000e5'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'visa','draft',true,50,150),
             ('c2020000-0000-0000-0000-0000000000e9'::uuid,'c2020000-0000-0000-0000-0000000000f9'::uuid,'hotel','draft',false,700,1000))
  as v(id, booking, service, status, archived, cost, sell);

-- The shape the clients read is unchanged, and both views still run with the caller's rights.
select results_eq(
  $$select column_name::text collate "default" from information_schema.columns
     where table_schema = 'reporting' and table_name = 'booking_item_profit' order by ordinal_position$$,
  $$values ('booking_item_id'),('booking_id'),('currency_code'),('selling_amount'),('cost_amount'),('profit'),('cost_locked')$$,
  'reporting.booking_item_profit keeps its seven columns in their order');
select ok((select bool_and('security_invoker=true' = any(c.reloptions)) from pg_class c
            where c.oid in ('reporting.booking_item_profit'::regclass, 'public.booking_item_profit'::regclass)),
  'both booking_item_profit views stay security_invoker, so RLS and column privileges are the caller''s');
select ok(not has_table_privilege('anon', 'public.booking_item_profit', 'select')
          and has_table_privilege('authenticated', 'public.booking_item_profit', 'select'),
  'the API view stays closed to anon and open to authenticated');

set local role authenticated;

-- ---------------------------------------------------------------------------------------------
-- The plan: the filter's own value must reach booking_items, and no function scan may still be waiting to
-- apply it. (booking_items' RLS policy names booking_id too, so the column name alone proves nothing.)
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2020000-0000-0000-0000-0000000000a3');

create function pg_temp.bounded(p_query text, p_value text) returns boolean language sql as $$
  -- like_regex takes only a literal pattern, so the path is built around the (hex and hyphen) value.
  select jsonb_path_exists(pg_temp.plan_of(p_query),
           format('$.** ? (@."Relation Name" == "booking_items" && (@."Index Cond" like_regex "%1$s" || @."Filter" like_regex "%1$s"))', p_value)::jsonpath)
     and not jsonb_path_exists(pg_temp.plan_of(p_query),
           format('$.** ? (@."Node Type" == "Function Scan" && @."Filter" like_regex "%s")', p_value)::jsonpath);
$$;

select ok(pg_temp.bounded(
    $q$select * from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'$q$,
    'c2020000-0000-0000-0000-0000000000f1'),
  'A FILTER ON booking_id REACHES booking_items -- one booking''s read no longer runs the function for every item in the tenant');
select ok(pg_temp.bounded(
    $q$select * from public.booking_item_profit where booking_item_id in ('c2020000-0000-0000-0000-0000000000e1','c2020000-0000-0000-0000-0000000000e9')$q$,
    'c2020000-0000-0000-0000-0000000000e9'),
  'A FILTER ON booking_item_id REACHES booking_items -- the list read by item is bounded too');

-- ---------------------------------------------------------------------------------------------
-- What comes back is exactly what the function returns.
-- ---------------------------------------------------------------------------------------------
select results_eq(
  $$select booking_item_id, booking_id, currency_code, selling_amount, cost_amount, profit, cost_locked
      from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
  $$select booking_item_id, booking_id, currency_code, selling_amount, cost_amount, profit, cost_locked
      from app.booking_item_profit('c2020000-0000-0000-0000-0000000000f1', null) order by booking_item_id$$,
  'a booking''s rows through the view equal the function''s rows for that booking, column for column');
select results_eq(
  $$select booking_item_id, profit from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
  $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid, 2000::numeric), ('c2020000-0000-0000-0000-0000000000e2'::uuid, 300::numeric)$$,
  'finance reads the two live items with their margins: cancelled, no-show and archived items stay out');
select results_eq(
  $$select booking_item_id from public.booking_item_profit
     where booking_item_id in ('c2020000-0000-0000-0000-0000000000e1','c2020000-0000-0000-0000-0000000000e3','c2020000-0000-0000-0000-0000000000e9')
     order by booking_item_id$$,
  $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid), ('c2020000-0000-0000-0000-0000000000e9'::uuid)$$,
  'a read by item ids returns the live items of both bookings and never the cancelled one');
select is((select count(*)::int from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f9'), 1,
  'a read of the other booking returns only its own item');
select is((select count(*)::int from reporting.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'), 2,
  'the reporting view answers the same as the API view');

-- ---------------------------------------------------------------------------------------------
-- The colleague keeps the work and loses the margin (SPEC-139), through the rewritten view.
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2020000-0000-0000-0000-0000000000a2');
select results_eq(
  $$select booking_item_id, selling_amount, cost_amount, profit from public.booking_item_profit
     where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
  $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid, 5000::numeric, null::numeric, null::numeric),
           ('c2020000-0000-0000-0000-0000000000e2'::uuid, 800::numeric, null::numeric, null::numeric)$$,
  'THE COLLEAGUE STILL SEES BOTH ITEMS AND WHAT THE CUSTOMER PAYS, BUT NOT THE COST OR THE MARGIN');

-- ---------------------------------------------------------------------------------------------
-- Another company reads nothing of it, by booking or by item.
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2020000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'), 0,
  'ANOTHER TENANT''S OWNER READS NO ROW OF THE BOOKING');
select is((select count(*)::int from public.booking_item_profit where booking_item_id = 'c2020000-0000-0000-0000-0000000000e1'), 0,
  '...and no row by the item''s id');
select is((select count(*)::int from public.booking_item_profit), 0,
  '...and no row at all of the first company when unfiltered');

select * from finish();
rollback;
