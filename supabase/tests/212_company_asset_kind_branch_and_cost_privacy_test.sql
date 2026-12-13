-- pgTAP: SPEC-360 G23 -- company assets carry a kind and renewal dates, belong to a branch, and show
-- their cost only to a finance key.
--
-- ATTACK-CLASSES: AUTH TENANT DOOR INPUT BUSINESS PRIVILEGE CONCURRENCY=N/A OBSERVABILITY=N/A STATE=N/A REPLAY=N/A
--
-- CONCURRENCY=N/A: every rule added here is a row-level CHECK, a row-level trigger or a policy predicate;
--   none reads another row, so two transactions cannot combine into a state either alone could not write.
-- OBSERVABILITY=N/A: no audit or event row is added by this change; test 103 keeps the table's own.
-- STATE=N/A and REPLAY=N/A: unchanged from test 103 (status is free text; identical assets are legitimate).

create extension if not exists pgtap with schema extensions;

begin;
select plan(26);

-- =============================================================================================
-- FIXTURE. Tenant A has two branches, Cairo and Alex; tenant B is the rival. Every denial below has
-- a real row behind it, so no isolation assertion is vacuous.
-- =============================================================================================
insert into auth.users (id, email) values
  ('d2120000-0000-0000-0000-0000000000a1','owner@a212.test'),
  ('d2120000-0000-0000-0000-0000000000a2','fincairo@a212.test'),
  ('d2120000-0000-0000-0000-0000000000a3','finalex@a212.test'),
  ('d2120000-0000-0000-0000-0000000000a4','trainee@a212.test');
insert into public.tenants (id, name, slug, status) values
  ('d2120000-0000-0000-0000-000000000001','Asset Agency','asset-agency-212','active'),
  ('d2120000-0000-0000-0000-000000000002','Rival Agency','rival-agency-212','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active'
from public.subscription_plans sp,
     unnest(array['d2120000-0000-0000-0000-000000000001'::uuid,
                  'd2120000-0000-0000-0000-000000000002'::uuid]) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-000000000001','Cairo','a212-cairo'),
  ('d2120000-0000-0000-0000-00000000000b','d2120000-0000-0000-0000-000000000001','Alex','a212-alex'),
  ('d2120000-0000-0000-0000-00000000000c','d2120000-0000-0000-0000-000000000002','Giza','a212-giza');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('d2120000-0000-0000-0000-0000000000c1','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000a','finance','Finance Cairo'),
  ('d2120000-0000-0000-0000-0000000000c2','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b','finance','Finance Alex');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('d2120000-0000-0000-0000-000000000011','d2120000-0000-0000-0000-000000000001','Own','owner@a212.test',true,'d2120000-0000-0000-0000-0000000000a1'),
  ('d2120000-0000-0000-0000-000000000012','d2120000-0000-0000-0000-000000000001','FinC','fincairo@a212.test',true,'d2120000-0000-0000-0000-0000000000a2'),
  ('d2120000-0000-0000-0000-000000000013','d2120000-0000-0000-0000-000000000001','FinA','finalex@a212.test',true,'d2120000-0000-0000-0000-0000000000a3'),
  ('d2120000-0000-0000-0000-000000000014','d2120000-0000-0000-0000-000000000001','Trn','trainee@a212.test',true,'d2120000-0000-0000-0000-0000000000a4');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000011','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true),
  ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000012','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true),
  ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000013','d2120000-0000-0000-0000-00000000000b','d2120000-0000-0000-0000-0000000000c2',true),
  ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000014','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true);
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
select v.i, 'd2120000-0000-0000-0000-000000000001', v.u, r.id, 'tenant'
from (values ('d2120000-0000-0000-0000-0000000000e1'::uuid,'d2120000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('d2120000-0000-0000-0000-0000000000e2'::uuid,'d2120000-0000-0000-0000-000000000012'::uuid,'finance_manager'),
             ('d2120000-0000-0000-0000-0000000000e3'::uuid,'d2120000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
             ('d2120000-0000-0000-0000-0000000000e4'::uuid,'d2120000-0000-0000-0000-000000000014'::uuid,'trainee')) v(i,u,rc)
join public.roles r on r.code = v.rc;

-- Written by the platform path. The Alex asset names its branch; the rival's is DERIVED from its
-- tenant's only active branch, which assertion 1 proves.
insert into public.company_assets (id, tenant_id, branch_id, name, asset_type, asset_kind, status, purchase_amount, currency_code)
values ('d2120000-0000-0000-0000-0000000000f1','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000a',
        'Laptop','hardware','physical','active', 30000, 'EGP'),
       ('d2120000-0000-0000-0000-0000000000f2','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b',
        'Booking engine licence','software','digital','active', 1200, 'EGP');
insert into public.company_assets (id, tenant_id, name, asset_type, status, purchase_amount, currency_code)
values ('d2120000-0000-0000-0000-0000000000f3','d2120000-0000-0000-0000-000000000002',
        'Rival van','vehicle','active', 500000, 'EGP');

select is((select branch_id from public.company_assets where id = 'd2120000-0000-0000-0000-0000000000f3'),
  'd2120000-0000-0000-0000-00000000000c'::uuid,
  'DERIVE: an asset written with no branch belongs to its tenant''s only active branch');

-- =============================================================================================
-- STRUCTURE. The cost column is out of the readable set; the helpers are not callable doors.
-- =============================================================================================
select ok(not has_column_privilege('authenticated','public.company_assets','purchase_amount','SELECT'),
  'PRIVILEGE: authenticated cannot SELECT purchase_amount');
select ok(has_column_privilege('authenticated','public.company_assets','name','SELECT'),
  'CONTROL: ...while the other columns stay readable, so the refusal is about the cost alone');
select ok(not has_function_privilege('authenticated','app.derive_asset_owning_branch()','EXECUTE')
          and not has_function_privilege('authenticated','app.guard_asset_branch_change()','EXECUTE'),
  'PRIVILEGE: the branch triggers are not callable by authenticated');
select ok((select c.reloptions @> array['security_invoker=true'] from pg_class c
            where c.oid = 'public.company_asset_register'::regclass),
  'DOOR: the register view runs as its caller, so RLS applies through it');

-- =============================================================================================
-- FINANCE MANAGER, CAIRO.
-- =============================================================================================
select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a2","aal":"aal2"}', true);
set local role authenticated;

select ok(app.has_permission('VIEW_FINANCIAL_DOCUMENTS') and not app.has_tenant_wide_read(),
  'CONTROL: the Cairo finance manager holds the finance key and is NOT company-wide');
select is((select count(*)::int from public.company_assets), 1,
  'TENANT/BRANCH: the Cairo finance manager sees only the Cairo asset, not Alex''s or the rival''s');
select is((select purchase_amount from public.company_asset_register where id = 'd2120000-0000-0000-0000-0000000000f1'),
  30000::numeric,
  'COST: the finance key reads the cost through the register');
select ok((select cost_permitted from public.company_asset_register where id = 'd2120000-0000-0000-0000-0000000000f1'),
  '...and the register says the cost is permitted');
select is((select count(*)::int from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f2')), 0,
  'BRANCH: the cost reader returns nothing for the other branch''s asset, though the caller holds the key');
select is((select count(*)::int from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f3')), 0,
  'TENANT: ...nor for the rival tenant''s asset');
select throws_ok($$select purchase_amount from public.company_assets$$, '42501', null,
  'PRIVILEGE: a direct read of the cost column is refused even for a finance key');

select lives_ok(
  $$insert into public.company_assets (id, tenant_id, name, asset_type, status)
    values ('d2120000-0000-0000-0000-0000000000f4','d2120000-0000-0000-0000-000000000001','Printer','hardware','active')$$,
  'CONTROL: the finance manager can record an asset without naming a branch or a kind');
select is((select branch_id::text || ':' || asset_kind from public.company_assets where id = 'd2120000-0000-0000-0000-0000000000f4'),
  'd2120000-0000-0000-0000-00000000000a:physical',
  'DERIVE: it belongs to the writer''s own branch and its kind defaults to physical');
select throws_ok(
  $$insert into public.company_assets (tenant_id, branch_id, name, asset_type, status)
    values ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b','Planted','hardware','active')$$,
  '42501', null,
  'BRANCH: a branch writer cannot place an asset in another branch');
select throws_ok(
  $$update public.company_assets set branch_id = 'd2120000-0000-0000-0000-00000000000b'
     where id = 'd2120000-0000-0000-0000-0000000000f4'$$,
  '42501', 'only a company-wide manager may move an asset between branches',
  'BUSINESS: a branch writer cannot move an asset to another branch: the guard, not only the policy, refuses');
select throws_ok(
  $$insert into public.company_assets (tenant_id, name, asset_type, asset_kind, status)
    values ('d2120000-0000-0000-0000-000000000001','Cloud','software','cloud','active')$$,
  '23514', null,
  'INPUT: a kind other than digital or physical is refused');
select throws_ok(
  $$insert into public.company_assets (tenant_id, name, asset_type, asset_kind, status, starts_on, ends_on)
    values ('d2120000-0000-0000-0000-000000000001','Backwards','software','digital','active','2026-06-01','2026-01-01')$$,
  '23514', null,
  'INPUT: a term that ends before it starts is refused');

-- =============================================================================================
-- FINANCE MANAGER, ALEX: the mirror image.
-- =============================================================================================
reset role;
select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);
set local role authenticated;

select is((select string_agg(name, ',') from public.company_asset_register), 'Booking engine licence',
  'BRANCH: the Alex finance manager sees only the Alex asset');

-- =============================================================================================
-- TRAINEE, CAIRO: same branch, no finance key.
-- =============================================================================================
reset role;
select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a4","aal":"aal2"}', true);
set local role authenticated;

select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
  'CONTROL: the trainee does not hold the finance key');
select is((select count(*)::int || ':' || count(purchase_amount)::int || ':' || bool_or(cost_permitted)::text
             from public.company_asset_register),
  '2:0:false',
  'COST: the trainee sees both Cairo assets in the register, with every cost masked and not permitted');
select is((select permitted::text from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f1')), 'false',
  'COST: the reader says "not permitted", never NULL, so a refusal is distinguishable from unknown');

-- =============================================================================================
-- OWNER: company-wide.
-- =============================================================================================
reset role;
select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
set local role authenticated;

select is((select count(*)::int from public.company_asset_register), 3,
  'TENANT: the company-wide owner sees both branches'' assets, and still not the rival''s');
select lives_ok(
  $$update public.company_assets set branch_id = 'd2120000-0000-0000-0000-00000000000b'
     where id = 'd2120000-0000-0000-0000-0000000000f4'$$,
  'BUSINESS: the company-wide owner may move an asset between branches');

-- =============================================================================================
-- ANON: nothing.
-- =============================================================================================
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select throws_ok($$select count(*) from public.company_asset_register$$, '42501', null,
  'AUTH: anon cannot read the register');
select throws_ok($$select * from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f1')$$, '42501', null,
  'AUTH: anon cannot call the cost reader');

reset role;
select * from finish();
rollback;
