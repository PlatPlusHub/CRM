-- pgTAP: a holder of VIEW_FINANCIAL_DOCUMENTS reads the team's sales, cost, gross profit, commission and company
-- profit per seller and currency in one call, on exactly the items and the arithmetic a seller's own report uses,
-- inside the caller's tenant only (SPEC-354, G6).
--
-- FOUND: no view or RPC summed the team's results; a report built over app.item_financials per row took 3,596 ms
-- on 20,020 items, and authenticated holds no SELECT on booking_items.cost_amount.
--
-- ATTACK-CLASSES: TENANT AUTH STATE OBSERVABILITY
-- The surface (definer app function, invoker wrapper, authenticated only), an employee who sells but holds no
-- VIEW_FINANCIAL_DOCUMENTS, the owner without MFA, the session-less call, the totals and the negative-gross item,
-- one row per currency, archived and cancelled items left out, the half-open window, the branch filter, the
-- invariant against app.item_financials on the same items, and another tenant's owner.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(20);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;

insert into auth.users (id, email) values
  ('c2070000-0000-0000-0000-0000000000a1','owner207@example.com'),
  ('c2070000-0000-0000-0000-0000000000a2','empa207@example.com'),
  ('c2070000-0000-0000-0000-0000000000a3','empb207@example.com'),
  ('c2070000-0000-0000-0000-0000000000b1','rival207@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2070000-0000-0000-0000-000000000001','Team Travel','team-travel-207','active'),
  ('c2070000-0000-0000-0000-000000000002','Rival Travel','rival-travel-207','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-000000000001','Hurghada','hurghada'),
  ('c2070000-0000-0000-0000-00000000000c','c2070000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2070000-0000-0000-0000-0000000000c1','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2070000-0000-0000-0000-0000000000c2','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000b','sales','Hurghada Sales'),
  ('c2070000-0000-0000-0000-0000000000c3','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2070000-0000-0000-0000-000000000011','c2070000-0000-0000-0000-000000000001','Owner','owner207@example.com',true,'c2070000-0000-0000-0000-0000000000a1'),
  ('c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-000000000001','Emp A','empa207@example.com',true,'c2070000-0000-0000-0000-0000000000a2'),
  ('c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-000000000001','Emp B','empb207@example.com',true,'c2070000-0000-0000-0000-0000000000a3'),
  ('c2070000-0000-0000-0000-000000000021','c2070000-0000-0000-0000-000000000002','Rival','rival207@example.com',true,'c2070000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.tid, v.uid, v.bid, v.did, true
from (values ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000011'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
             ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000012'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
             ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000013'::uuid,'c2070000-0000-0000-0000-00000000000b'::uuid,'c2070000-0000-0000-0000-0000000000c2'::uuid),
             ('c2070000-0000-0000-0000-000000000002'::uuid,'c2070000-0000-0000-0000-000000000021'::uuid,'c2070000-0000-0000-0000-00000000000c'::uuid,'c2070000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000012'::uuid,'employee'),
             ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000013'::uuid,'employee'),
             ('c2070000-0000-0000-0000-000000000002'::uuid,'c2070000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2070000-0000-0000-0000-0000000000d1','c2070000-0000-0000-0000-000000000001','person','Team Customer'),
  ('c2070000-0000-0000-0000-0000000000d2','c2070000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2070000-0000-0000-0000-0000000000f1','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000a',
   'c2070000-0000-0000-0000-0000000000c1','c2070000-0000-0000-0000-0000000000d1','confirmed','Team Booking','F207-REF-1',
   'c2070000-0000-0000-0000-000000000012'),
  ('c2070000-0000-0000-0000-0000000000f2','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-00000000000c',
   'c2070000-0000-0000-0000-0000000000c3','c2070000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F207-REF-2',
   'c2070000-0000-0000-0000-000000000021');

-- Emp A sells from Aswan, Emp B from Hurghada. The commission rate is always the tenant default (a trigger).
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
    sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
select v.id, v.tid, v.bid, 'hotel', v.st, v.cur, v.sell, v.cost, v.uid, v.br, v.dep, v.uid, v.br, v.dep
from (values
  ('c2070000-0000-0000-0000-000000000101'::uuid,'c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,1000::numeric,'c2070000-0000-0000-0000-000000000012'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
  ('c2070000-0000-0000-0000-000000000102','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','USD',400,250,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
  ('c2070000-0000-0000-0000-000000000103','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','cancelled','EGP',9000,1000,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
  ('c2070000-0000-0000-0000-000000000104','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',8000,1000,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
  ('c2070000-0000-0000-0000-000000000105','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',300,100,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
  ('c2070000-0000-0000-0000-000000000106','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','pending','EGP',1700,700,'c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-0000000000c2'),
  ('c2070000-0000-0000-0000-000000000107','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',500,800,'c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-0000000000c2'),
  ('c2070000-0000-0000-0000-000000000201','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-0000000000f2','confirmed','EGP',600,100,'c2070000-0000-0000-0000-000000000021','c2070000-0000-0000-0000-00000000000c','c2070000-0000-0000-0000-0000000000c3')
) as v(id, tid, bid, st, cur, sell, cost, uid, br, dep);
update public.booking_items set is_archived = true where id = 'c2070000-0000-0000-0000-000000000104';
update public.booking_items set created_at = '2026-01-15 10:00:00+00' where id = 'c2070000-0000-0000-0000-000000000105';

-- The surface.
select ok((select p.prosecdef from pg_proc p where p.oid = 'app.team_sales_performance(timestamptz,timestamptz,uuid)'::regprocedure),
          'the app function is SECURITY DEFINER: it reads cost the caller''s grants do not');
select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.team_sales_performance(timestamptz,timestamptz,uuid)'::regprocedure),
          'the public wrapper is SECURITY INVOKER');
select ok(has_function_privilege('authenticated', 'public.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute')
          and not has_function_privilege('anon', 'public.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute')
          and not has_function_privilege('anon', 'app.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute'),
          'authenticated may call it and anon may not');

-- A seller without VIEW_FINANCIAL_DOCUMENTS.
select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select * from public.team_sales_performance() $$,
                 '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'a seller reads no team results, not even with sales of their own');

-- The owner without the second factor.
reset role;
select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select * from public.team_sales_performance() $$,
                 '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

-- No session.
reset role;
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select * from public.team_sales_performance() $$,
                 '42501', 'no active tenant for caller', 'a call with no session is refused');

-- The owner with MFA.
reset role;
select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a1');
set local role authenticated;

select is((select count(*)::int || '|' || sum(item_count)::int from public.team_sales_performance()),
          '3|5', 'three seller-currency rows over the five live items: archived and cancelled items are left out');
select is((select string_agg(currency_code, ',' order by currency_code) from public.team_sales_performance()
            where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012'),
          'EGP,USD', 'each currency is its own row, never mixed');
select is((select seller_name from public.team_sales_performance()
            where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012' limit 1),
          'Emp A', 'the row names the seller');
select is((select trim_scale(selling_total) || '|' || trim_scale(cost_total) || '|' || trim_scale(gross_profit) || '|' || trim_scale(commission_total) || '|' || trim_scale(company_profit)
             from public.team_sales_performance(p_from => '2026-06-01')
            where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012' and currency_code = 'EGP'),
          '2000|1000|1000|100|900', 'Emp A''s EGP sales since June: selling, cost, gross, commission and company profit');
select is((select trim_scale(selling_total) || '|' || trim_scale(cost_total) || '|' || trim_scale(gross_profit) || '|' || trim_scale(commission_total) || '|' || trim_scale(company_profit)
             from public.team_sales_performance()
            where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000013'),
          '2200|1500|700|100|600', 'a loss-making item lowers gross profit and earns no commission');
select is((select item_count::int || '|' || trim_scale(selling_total)
             from public.team_sales_performance(p_from => '2026-01-01', p_to => '2026-02-01')),
          '1|300', 'the window [from, to) holds only the item sold in January');
select is((select count(*)::int from public.team_sales_performance(p_to => '2026-01-15 10:00:00+00')),
          0, 'the upper bound is exclusive');
select is((select string_agg(sales_owner_user_id::text, ',')
             from public.team_sales_performance(p_branch_id => 'c2070000-0000-0000-0000-00000000000b')),
          'c2070000-0000-0000-0000-000000000013', 'a branch filter keeps the sellers of that branch only');
select is((select count(*)::int from public.team_sales_performance(p_branch_id => gen_random_uuid())),
          0, 'an unknown branch returns nothing');

-- The invariant: the same items through app.item_financials, row by row, give the same sums.
select set_eq(
  $$ select sales_owner_user_id, currency_code, item_count, selling_total, cost_total, gross_profit, commission_total, company_profit
       from public.team_sales_performance() $$,
  $$ select bi.sales_owner_user_id, bi.currency_code, count(*) as item_count, sum(coalesce(bi.selling_amount, 0)) as selling_total,
            sum(f.cost_amount) as cost_total, sum(f.profit) as gross_profit, sum(f.commission_amount) as commission_total,
            sum(f.company_profit) as company_profit
       from public.booking_items bi
       cross join lateral app.item_financials(bi.id) f
      where not bi.is_archived and bi.base_status_code <> all (array['cancelled','no_show'])
      group by bi.sales_owner_user_id, bi.currency_code $$,
  'every figure equals the sum of app.item_financials over the same items');
select is((select bool_and(f.permitted) from public.booking_items bi cross join lateral app.item_financials(bi.id) f),
          true, 'and the invariant was read with item_financials permitting every item');

-- Another tenant's owner.
reset role;
select pg_temp.as_user('c2070000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is((select string_agg(sales_owner_user_id::text || '|' || trim_scale(selling_total), ',') from public.team_sales_performance()),
          'c2070000-0000-0000-0000-000000000021|600', 'another tenant''s owner reads only their own tenant');
select is((select count(*)::int from public.team_sales_performance(p_branch_id => 'c2070000-0000-0000-0000-00000000000a')),
          0, 'and naming our branch reads none of ours');

reset role;
select is((select commission_rate from public.booking_items where id = 'c2070000-0000-0000-0000-000000000101'),
          app.commission_rate_default(), 'the fixture''s commission rate is the derived default the arithmetic uses');

select * from finish();
rollback;
