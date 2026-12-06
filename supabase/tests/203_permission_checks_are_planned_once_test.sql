-- pgTAP: the permission helpers keep their meaning in their new language, and one item's financials ask the
-- permission once (SPEC-352).
--
-- FOUND: app.current_tenant_id, app.current_user_id, app.has_permission and app.plan_allows were SQL-language
-- SECURITY DEFINER functions, which PostgreSQL plans again on every call; and app.item_financials flattened its
-- permission lateral into six columns, so has_permission ran six times per booking item. The ceo's profit read
-- took 12-15 s on the local demo tenant. The helpers are now PL/pgSQL (one plan per session) and the lateral
-- keeps `offset 0`.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- PERF-4: the per-item permission count (the regression itself), a rewrite that changes who sees money
-- (finance, the item's seller, a peer without the permission, an active deny), tenant isolation (another
-- tenant, the active-tenant switch), the plan ceiling's null feature, and the definer surface (SECURITY
-- DEFINER, STABLE, the empty search_path, EXECUTE for authenticated only).
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(16);

-- Function call counts for this transaction, so a test can count how often a helper ran.
set local track_functions = 'all';

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

-- How many times one read of one item's financials ran app.has_permission.
create function pg_temp.permission_calls(p_item uuid) returns bigint language plpgsql as $$
declare v_before bigint; v_after bigint;
begin
  select coalesce(sum(calls), 0) into v_before from pg_stat_xact_user_functions
   where schemaname = 'app' and funcname = 'has_permission';
  perform * from app.item_financials(p_item);
  select coalesce(sum(calls), 0) into v_after from pg_stat_xact_user_functions
   where schemaname = 'app' and funcname = 'has_permission';
  return v_after - v_before;
end;
$$;

insert into auth.users (id, email) values
  ('c2030000-0000-0000-0000-0000000000a1','seller203@example.com'),
  ('c2030000-0000-0000-0000-0000000000a2','peer203@example.com'),
  ('c2030000-0000-0000-0000-0000000000a3','money203@example.com'),
  ('c2030000-0000-0000-0000-0000000000b1','rival203@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2030000-0000-0000-0000-000000000001','Planned Travel','planned-travel-203','active'),
  ('c2030000-0000-0000-0000-000000000002','Rival Travel','rival-travel-203','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ('c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-000000000001','Luxor','luxor'),
  ('c2030000-0000-0000-0000-00000000000b','c2030000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2030000-0000-0000-0000-0000000000c1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-00000000000a','sales','Luxor Sales'),
  ('c2030000-0000-0000-0000-0000000000c2','c2030000-0000-0000-0000-000000000002','c2030000-0000-0000-0000-00000000000b','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-000000000001','Seller','seller203@example.com',true,'c2030000-0000-0000-0000-0000000000a1'),
  ('c2030000-0000-0000-0000-000000000012','c2030000-0000-0000-0000-000000000001','Peer','peer203@example.com',true,'c2030000-0000-0000-0000-0000000000a2'),
  ('c2030000-0000-0000-0000-000000000013','c2030000-0000-0000-0000-000000000001','Finance','money203@example.com',true,'c2030000-0000-0000-0000-0000000000a3'),
  ('c2030000-0000-0000-0000-000000000021','c2030000-0000-0000-0000-000000000002','Rival','rival203@example.com',true,'c2030000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1',true),
  ('c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-000000000012','c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1',true),
  ('c2030000-0000-0000-0000-000000000002','c2030000-0000-0000-0000-000000000021','c2030000-0000-0000-0000-00000000000b','c2030000-0000-0000-0000-0000000000c2',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000011'::uuid,'employee'),
             ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000012'::uuid,'employee'),
             ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
             ('c2030000-0000-0000-0000-000000000002'::uuid,'c2030000-0000-0000-0000-000000000021'::uuid,'tenant_owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
  ('c2030000-0000-0000-0000-0000000000d1','c2030000-0000-0000-0000-000000000001','person','Planned Customer','+201115550203');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id,
                             owner_branch_id, owner_department_id, booking_status_code, title, booking_reference)
values ('c2030000-0000-0000-0000-0000000000f1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-00000000000a',
        'c2030000-0000-0000-0000-0000000000c1','c2030000-0000-0000-0000-0000000000d1','c2030000-0000-0000-0000-000000000011',
        'c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1','draft','Karnak','BK-LXR-2031');
-- A hotel the seller sold: 5000 selling, 3000 cost, 10% commission -> profit 2000, commission 200, company 1800.
-- No operational owner, the common case the coalesce in item_financials exists for.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, is_archived,
                                  owner_user_id, sales_owner_user_id, owner_branch_id, owner_department_id,
                                  currency_code, cost_amount, selling_amount, commission_rate)
values ('c2030000-0000-0000-0000-0000000000e1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-0000000000f1',
        'hotel','draft',false,'c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-000000000011',
        'c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1','EGP',3000,5000,0.10);

-- ---------------------------------------------------------------------------------------------
-- The definer surface: the language changed, nothing else did.
-- ---------------------------------------------------------------------------------------------
select is(
  (select string_agg(p.proname || ':' || l.lanname, ' ' order by p.proname) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
    where n.nspname = 'app'
      and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials'))::text,
  'current_tenant_id:plpgsql current_user_id:plpgsql has_permission:plpgsql item_financials:sql plan_allows:plpgsql',
  'the four permission helpers are PL/pgSQL (one plan per session); item_financials stays SQL');
select ok((select bool_and(p.prosecdef and p.provolatile = 's' and p.proconfig = array['search_path=""'])
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'app'
              and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials')),
  'all five stay SECURITY DEFINER, STABLE and pinned to the empty search_path');
select ok((select bool_and(has_function_privilege('authenticated', p.oid, 'execute')
                           and not has_function_privilege('anon', p.oid, 'execute'))
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'app'
              and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials')),
  'all five stay executable by authenticated and closed to anon');

set local role authenticated;

-- ---------------------------------------------------------------------------------------------
-- The regression itself: one item, one permission question.
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a2');
select is(pg_temp.permission_calls('c2030000-0000-0000-0000-0000000000e1'), 1::bigint,
  'ONE ITEM''S FINANCIALS ASK has_permission ONCE -- not once per masked column (it was six)');

-- ---------------------------------------------------------------------------------------------
-- Who sees the money is unchanged.
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a3');
select results_eq(
  $$select cost_amount, commission_rate, profit, commission_amount, company_profit, permitted
      from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
  $$values (3000::numeric, 0.10::numeric, 2000::numeric, 200.00::numeric, 1800.00::numeric, true)$$,
  'finance (VIEW_FINANCIAL_DOCUMENTS) sees the item''s cost, profit and commission');

select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a1');
select results_eq(
  $$select cost_amount, profit, permitted from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
  $$values (3000::numeric, 2000::numeric, true)$$,
  'the item''s own seller sees its money without the permission');
select is(app.current_user_id(), 'c2030000-0000-0000-0000-000000000011'::uuid,
  'current_user_id is the caller''s own row');
select is(app.current_tenant_id(), 'c2030000-0000-0000-0000-000000000001'::uuid,
  'current_tenant_id is the caller''s own tenant');

select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a2');
select results_eq(
  $$select cost_amount, commission_rate, profit, commission_amount, company_profit, permitted
      from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
  $$values (null::numeric, null::numeric, null::numeric, null::numeric, null::numeric, false)$$,
  'a peer without the permission gets every figure masked and permitted false, never NULL');
select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
  'an employee does not hold VIEW_FINANCIAL_DOCUMENTS');

select pg_temp.as_user('c2030000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from app.item_financials('c2030000-0000-0000-0000-0000000000e1')), 0,
  'TENANT: another company''s owner gets no row for this item');

-- ---------------------------------------------------------------------------------------------
-- The active-tenant switch and the plan ceiling keep their meaning.
-- ---------------------------------------------------------------------------------------------
select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a1');
select set_config('app.active_tenant_id', 'c2030000-0000-0000-0000-000000000002', true);
select ok(app.current_tenant_id() is null and app.current_user_id() is null,
  'TENANT: an active tenant the caller is not a member of resolves to no tenant and no user');
select set_config('app.active_tenant_id', 'c2030000-0000-0000-0000-000000000001', true);
select is(app.current_tenant_id(), 'c2030000-0000-0000-0000-000000000001'::uuid,
  'an active tenant the caller belongs to resolves to that tenant');
select set_config('app.active_tenant_id', '', true);
select ok(app.plan_allows(null), 'a permission with no feature code is never held back by the plan');

-- ---------------------------------------------------------------------------------------------
-- An active deny still ends the question, before any role grant.
-- ---------------------------------------------------------------------------------------------
reset role;
-- Seeded with no caller: the grant-authority guard asks MANAGE_PERMISSIONS of a signed-in caller only.
select set_config('request.jwt.claims', '', true);
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select 'c2030000-0000-0000-0000-000000000001', 'c2030000-0000-0000-0000-000000000013', p.id, 'deny', 'pgTAP 203'
from public.permissions p where p.key = 'VIEW_FINANCIAL_DOCUMENTS';
set local role authenticated;

select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a3');
select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
  'AUTH: an active deny overrides finance''s role grant');
select results_eq(
  $$select cost_amount, profit, permitted from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
  $$values (null::numeric, null::numeric, false)$$,
  'PRIVILEGE: denied finance, not the item''s seller, sees the item masked');

select * from finish();
rollback;
