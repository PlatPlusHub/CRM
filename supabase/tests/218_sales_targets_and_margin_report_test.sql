-- F1 items 11 and 16 (2026-12-20): monthly sales targets per employee with actual against target, and one
-- margin and commission report by booking, supplier, seller or month (finance key only).
-- FOUND (local stack at 5a3f551): no target table existed; team_sales_performance gave totals per seller only.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(32);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.month0() returns date language sql as $$
  select date_trunc('month', (now() at time zone 'Africa/Cairo')::date)::date;
$$;
create function pg_temp.month1() returns date language sql as $$
  select (pg_temp.month0() - interval '1 month')::date;
$$;
-- One line per row: employee:currency:target:actual:count.
create function pg_temp.progress(p date default null) returns text language sql as $$
  select string_agg(s.employee_name || ':' || s.currency_code || ':' || trim_scale(s.target_amount) || ':'
                    || trim_scale(s.actual_amount) || ':' || s.item_count, ' | ')
  from public.sales_target_progress(p) s;
$$;
-- One line per row: label:currency:count:selling:cost:gross:commission:company.
create function pg_temp.margin(p_by text, p_from timestamptz default null, p_branch uuid default null) returns text language sql as $$
  select string_agg(coalesce(m.group_label, '-') || ':' || m.currency_code || ':' || m.item_count || ':'
                    || trim_scale(m.selling_total) || ':' || trim_scale(m.cost_total) || ':' || trim_scale(m.gross_profit) || ':'
                    || trim_scale(m.commission_total) || ':' || trim_scale(m.company_profit), ' | ' order by m.group_key, m.currency_code)
  from public.margin_report(p_by, p_from, null, p_branch) m;
$$;
grant execute on function pg_temp.month0() to authenticated;
grant execute on function pg_temp.month1() to authenticated;
grant execute on function pg_temp.progress(date) to authenticated;
grant execute on function pg_temp.margin(text, timestamptz, uuid) to authenticated;

insert into auth.users (id, email) values
  ('c2180000-0000-0000-0000-0000000000a1','owner218@example.com'),
  ('c2180000-0000-0000-0000-0000000000a2','empa218@example.com'),
  ('c2180000-0000-0000-0000-0000000000a3','empb218@example.com'),
  ('c2180000-0000-0000-0000-0000000000a4','fin218@example.com'),
  ('c2180000-0000-0000-0000-0000000000b1','rival218@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2180000-0000-0000-0000-000000000001','Target Travel','target-travel-218','active','EGP'),
  ('c2180000-0000-0000-0000-000000000002','Rival Travel','rival-travel-218','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-000000000001','Alex','alex'),
  ('c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2180000-0000-0000-0000-0000000000c1','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2180000-0000-0000-0000-0000000000c2','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000b','sales','Alex Sales'),
  ('c2180000-0000-0000-0000-0000000000c3','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2180000-0000-0000-0000-000000000011','c2180000-0000-0000-0000-000000000001','Owner','owner218@example.com',true,'c2180000-0000-0000-0000-0000000000a1'),
  ('c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-000000000001','Emp A','empa218@example.com',true,'c2180000-0000-0000-0000-0000000000a2'),
  ('c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-000000000001','Emp B','empb218@example.com',true,'c2180000-0000-0000-0000-0000000000a3'),
  ('c2180000-0000-0000-0000-000000000014','c2180000-0000-0000-0000-000000000001','Fin','fin218@example.com',true,'c2180000-0000-0000-0000-0000000000a4'),
  ('c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-000000000002','Rival','rival218@example.com',true,'c2180000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
from (values ('c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-000000000011'::uuid,'c2180000-0000-0000-0000-00000000000a'::uuid,'c2180000-0000-0000-0000-0000000000c1'::uuid),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000014','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
             ('c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000012','employee'),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000013','employee'),
             ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000014','finance_manager'),
             ('c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2180000-0000-0000-0000-0000000000d1','c2180000-0000-0000-0000-000000000001','person','Target Customer'),
  ('c2180000-0000-0000-0000-0000000000d2','c2180000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
  ('c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000001','airline','Air One'),
  ('c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000001','airline','Hotel Two');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2180000-0000-0000-0000-0000000000f1','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1','c2180000-0000-0000-0000-0000000000d1','confirmed','Booking One','F218-1','c2180000-0000-0000-0000-000000000012'),
  ('c2180000-0000-0000-0000-0000000000f2','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2','c2180000-0000-0000-0000-0000000000d1','confirmed','Booking Two','F218-2','c2180000-0000-0000-0000-000000000013'),
  ('c2180000-0000-0000-0000-0000000000f3','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3','c2180000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F218-3','c2180000-0000-0000-0000-000000000021');

-- The commission rate is the tenant default (a trigger, 10 percent).
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    selling_amount, cost_amount, supplier_id, owner_user_id, owner_branch_id, owner_department_id,
    sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
select v.id, v.tid, v.bid, 'hotel', v.st, v.cur, v.sell, v.cost, v.sup, v.uid, v.br, v.dep, v.uid, v.br, v.dep
from (values
  ('c2180000-0000-0000-0000-000000000101'::uuid,'c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,1000::numeric,'c2180000-0000-0000-0000-0000000000e1'::uuid,'c2180000-0000-0000-0000-000000000012'::uuid,'c2180000-0000-0000-0000-00000000000a'::uuid,'c2180000-0000-0000-0000-0000000000c1'::uuid),
  ('c2180000-0000-0000-0000-000000000102','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','confirmed','EGP',500,200,'c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
  ('c2180000-0000-0000-0000-000000000103','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','EGP',1000,1200,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
  ('c2180000-0000-0000-0000-000000000104','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','cancelled','EGP',9000,1000,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
  ('c2180000-0000-0000-0000-000000000105','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','confirmed','EGP',8000,1000,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
  ('c2180000-0000-0000-0000-000000000106','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','USD',400,100,'c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
  ('c2180000-0000-0000-0000-000000000108','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','EGP',700,500,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
  ('c2180000-0000-0000-0000-000000000201','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-0000000000f3','confirmed','EGP',600,100,null,'c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3')
) as v(id, tid, bid, st, cur, sell, cost, sup, uid, br, dep);
update public.booking_items set is_archived = true where id = 'c2180000-0000-0000-0000-000000000105';
-- I103 at the first second of this Cairo month (counts), I108 one second before it (last month), I106 mid last month.
update public.booking_items set created_at = pg_temp.month0()::timestamp at time zone 'Africa/Cairo' where id = 'c2180000-0000-0000-0000-000000000103';
update public.booking_items set created_at = (pg_temp.month0()::timestamp at time zone 'Africa/Cairo') - interval '1 second' where id = 'c2180000-0000-0000-0000-000000000108';
update public.booking_items set created_at = (pg_temp.month1() + 14)::timestamp at time zone 'Africa/Cairo' where id = 'c2180000-0000-0000-0000-000000000106';

-- The surface.
select ok((select bool_and(p.prosecdef) from pg_proc p
           where p.oid in ('app.set_sales_target(uuid,date,text,numeric)'::regprocedure,
                           'app.sales_target_progress(date)'::regprocedure,
                           'app.margin_report(text,timestamptz,timestamptz,uuid)'::regprocedure))
          and not (select bool_or(p.prosecdef) from pg_proc p
           where p.oid in ('public.set_sales_target(uuid,date,text,numeric)'::regprocedure,
                           'public.sales_target_progress(date)'::regprocedure,
                           'public.margin_report(text,timestamptz,timestamptz,uuid)'::regprocedure)),
          'the three app functions are SECURITY DEFINER and their public wrappers SECURITY INVOKER');
select ok(has_function_privilege('authenticated', 'public.set_sales_target(uuid,date,text,numeric)', 'execute')
          and has_function_privilege('authenticated', 'public.sales_target_progress(date)', 'execute')
          and has_function_privilege('authenticated', 'public.margin_report(text,timestamptz,timestamptz,uuid)', 'execute')
          and not has_function_privilege('anon', 'public.set_sales_target(uuid,date,text,numeric)', 'execute')
          and not has_function_privilege('anon', 'public.sales_target_progress(date)', 'execute')
          and not has_function_privilege('anon', 'public.margin_report(text,timestamptz,timestamptz,uuid)', 'execute')
          and not has_function_privilege('anon', 'app.set_sales_target(uuid,date,text,numeric)', 'execute')
          and not has_function_privilege('anon', 'app.sales_target_progress(date)', 'execute')
          and not has_function_privilege('anon', 'app.margin_report(text,timestamptz,timestamptz,uuid)', 'execute'),
          'authenticated may call all three and anon none');
select ok((select c.relrowsecurity from pg_class c where c.oid = 'public.sales_targets'::regclass)
          and has_table_privilege('authenticated', 'public.sales_targets', 'select')
          and not has_table_privilege('authenticated', 'public.sales_targets', 'insert')
          and not has_table_privilege('authenticated', 'public.sales_targets', 'update')
          and not has_table_privilege('authenticated', 'public.sales_targets', 'delete')
          and not has_table_privilege('anon', 'public.sales_targets', 'select'),
          'sales_targets has RLS, authenticated reads only, anon nothing: every write goes through the RPC');

-- No session.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 100) $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody sets a target');
reset role;

-- An employee holds neither key.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 100) $$,
                 '42501', 'permission denied: MANAGE_USERS', 'an employee cannot set a target, not even their own');
select throws_ok($$ select * from public.margin_report('seller') $$,
                 '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no margin');
select throws_ok($$ insert into public.sales_targets (tenant_id, user_id, target_month, currency_code, target_amount)
                    values ('c2180000-0000-0000-0000-000000000001', 'c2180000-0000-0000-0000-000000000012', date_trunc('month', current_date)::date, 'EGP', 1) $$,
                 '42501', 'permission denied for table sales_targets', 'no direct write to the table');
reset role;

-- The owner without the second factor.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select * from public.margin_report('seller') $$,
                 '42501', 'multi-factor authentication required for this role', 'the margin needs the second factor');
reset role;

-- The owner with it.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000011', current_date, 'EGP', 100) $$,
                 '42501', 'you cannot set a target for this employee', 'nobody sets their own target');
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000021', current_date, 'EGP', 100) $$,
                 '42501', 'you cannot set a target for this employee', 'nobody sets a target for another tenant''s employee');
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, null, 100) $$,
                 '22023', 'employee, month and currency are required', 'the currency is required');
select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 0) $$,
                 '23514', null, 'a target is above zero');
select throws_ok($$ select * from public.margin_report('branch') $$,
                 '22023', 'p_by must be booking, supplier, seller or month', 'an unknown grouping is refused');
select public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0() + 9, 'EGP', 5000);
select is((select t.target_month::text || ':' || trim_scale(t.target_amount) from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'EGP'),
          pg_temp.month0()::text || ':5000', 'a mid-month date is stored as its month');
select is(public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'EGP', 6000),
          (select t.id from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'EGP'),
          'setting it again changes the same target');
select public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'USD', 100);
select public.set_sales_target('c2180000-0000-0000-0000-000000000013', pg_temp.month0(), 'EGP', 1000);
select public.set_sales_target('c2180000-0000-0000-0000-000000000013', pg_temp.month1(), 'USD', 500);
select is(pg_temp.progress(),
          'Emp A:EGP:6000:2500:2 | Emp A:USD:100:0:0 | Emp B:EGP:1000:1000:1',
          'this month: cancelled, archived and last month''s last second are left out; the first second counts');
select is(pg_temp.progress(pg_temp.month1()), 'Emp B:USD:500:400:1', 'last month on its own');
select is(pg_temp.margin('seller'),
          'Emp A:EGP:2:2500:1200:1300:130:1170 | Emp B:EGP:2:1700:1700:0:20:-20 | Emp B:USD:1:400:100:300:30:270',
          'by seller: a loss earns no commission and lowers the company share');
select is(pg_temp.margin('supplier'),
          'Air One:EGP:3:3700:2700:1000:120:880 | Hotel Two:EGP:1:500:200:300:30:270 | Hotel Two:USD:1:400:100:300:30:270',
          'by supplier');
select is(pg_temp.margin('booking'),
          'F218-1:EGP:2:2500:1200:1300:130:1170 | F218-2:EGP:2:1700:1700:0:20:-20 | F218-2:USD:1:400:100:300:30:270',
          'by booking');
select is(pg_temp.margin('month'),
          to_char(pg_temp.month1(), 'YYYY-MM') || ':EGP:1:700:500:200:20:180 | ' || to_char(pg_temp.month1(), 'YYYY-MM') || ':USD:1:400:100:300:30:270 | '
          || to_char(pg_temp.month0(), 'YYYY-MM') || ':EGP:3:3500:2400:1100:130:970',
          'by Cairo month');
select is(pg_temp.margin('seller', pg_temp.month0()::timestamp at time zone 'Africa/Cairo', 'c2180000-0000-0000-0000-00000000000b'),
          'Emp B:EGP:1:1000:1200:-200:0:-200', 'the period and branch filters');
select is(public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'USD', null),
          (select t.id from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'USD'),
          'an empty amount clears the target and names it');
select is((select count(*) from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'USD'), 0::bigint,
          'the cleared target is gone');
reset role;

-- An employee sees their own target only.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.progress(), 'Emp A:EGP:6000:2500:2', 'an employee sees their own progress only');
select is((select string_agg(t.user_id::text, ',') from public.sales_targets t), 'c2180000-0000-0000-0000-000000000012', 'and reads only their own target row');
reset role;

-- The finance manager reads every target and the margin.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a4');
set local role authenticated;
select is(pg_temp.progress(), 'Emp A:EGP:6000:2500:2 | Emp B:EGP:1000:1000:1', 'the finance key sees every employee');
reset role;

-- The rival tenant.
select pg_temp.as_user('c2180000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is(pg_temp.margin('seller'), 'Rival:EGP:1:600:100:500:50:450', 'another tenant sees only its own margin');
select is((select count(*) from public.sales_targets), 0::bigint, 'and none of these targets');
select is(pg_temp.progress(), null, 'and no progress rows');
reset role;

-- The table keeps its identity.
select throws_ok($$ update public.sales_targets set user_id = 'c2180000-0000-0000-0000-000000000013' where user_id = 'c2180000-0000-0000-0000-000000000012' $$,
                 '23514', 'a sales target keeps its tenant, employee, month, currency and creation time', 'a target never moves to another employee');
select throws_ok($$ insert into public.sales_targets (tenant_id, user_id, target_month, currency_code, target_amount)
                    values ('c2180000-0000-0000-0000-000000000001', 'c2180000-0000-0000-0000-000000000014', pg_temp.month0() + 1, 'EGP', 1) $$,
                 '23514', null, 'a target month is the first day of a month');

reset role;
select * from finish();
rollback;
