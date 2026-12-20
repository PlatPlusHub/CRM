-- F1 item 5, trimmed to a read-only summary (2026-12-19): the money that moved on one Cairo day, per branch and
-- currency: customer payments in, supplier payments out, completed customer refunds out, completed supplier refunds in.
-- FOUND (local stack at 4a90ff0): no per-branch daily view of payments and refunds existed.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(13);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.cairo_noon(n int) returns timestamptz language sql as $$
  select (((now() at time zone 'Africa/Cairo')::date - n)::timestamp + interval '12 hours') at time zone 'Africa/Cairo';
$$;
create function pg_temp.d(n int) returns date language sql as $$
  select (now() at time zone 'Africa/Cairo')::date - n;
$$;
-- One line per row: branch:currency:in:supplier_out:refund_out:refund_in:net:count.
create function pg_temp.summary(p date) returns text language sql as $$
  select string_agg(coalesce(s.branch_name, '-') || ':' || s.currency_code || ':' || trim_scale(s.customer_received) || ':'
                    || trim_scale(s.supplier_paid) || ':' || trim_scale(s.customer_refunded) || ':'
                    || trim_scale(s.supplier_refunded) || ':' || trim_scale(s.net) || ':' || s.entry_count,
                    ' | ' order by s.branch_name nulls last, s.currency_code)
  from public.daily_cash_summary(p) s;
$$;
grant execute on function pg_temp.summary(date) to authenticated;

insert into auth.users (id, email) values
  ('c2170000-0000-0000-0000-0000000000a1','owner217@example.com'),
  ('c2170000-0000-0000-0000-0000000000a2','emp217@example.com'),
  ('c2170000-0000-0000-0000-0000000000a3','fin217@example.com'),
  ('c2170000-0000-0000-0000-0000000000a4','clerk217@example.com'),
  ('c2170000-0000-0000-0000-0000000000b1','rival217@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2170000-0000-0000-0000-000000000001','Cash Travel','cash-travel-217','active','EGP'),
  ('c2170000-0000-0000-0000-000000000002','Rival Travel','rival-travel-217','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2170000-0000-0000-0000-00000000000b','c2170000-0000-0000-0000-000000000001','Alex','alex'),
  ('c2170000-0000-0000-0000-00000000000c','c2170000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2170000-0000-0000-0000-0000000000c1','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2170000-0000-0000-0000-0000000000c2','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000b','sales','Alex Sales'),
  ('c2170000-0000-0000-0000-0000000000c3','c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2170000-0000-0000-0000-000000000011','c2170000-0000-0000-0000-000000000001','Owner','owner217@example.com',true,'c2170000-0000-0000-0000-0000000000a1'),
  ('c2170000-0000-0000-0000-000000000012','c2170000-0000-0000-0000-000000000001','Emp','emp217@example.com',true,'c2170000-0000-0000-0000-0000000000a2'),
  ('c2170000-0000-0000-0000-000000000013','c2170000-0000-0000-0000-000000000001','Fin','fin217@example.com',true,'c2170000-0000-0000-0000-0000000000a3'),
  ('c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-000000000001','Clerk','clerk217@example.com',true,'c2170000-0000-0000-0000-0000000000a4'),
  ('c2170000-0000-0000-0000-000000000021','c2170000-0000-0000-0000-000000000002','Rival','rival217@example.com',true,'c2170000-0000-0000-0000-0000000000b1');
-- The clerk worked in Cairo until ten days ago and in Alex since.
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
select v.tid, v.uid, v.bid, v.did, true, v.st, v.en
from (values ('c2170000-0000-0000-0000-000000000001'::uuid,'c2170000-0000-0000-0000-000000000011'::uuid,'c2170000-0000-0000-0000-00000000000a'::uuid,'c2170000-0000-0000-0000-0000000000c1'::uuid,now() - interval '90 days',null::timestamptz),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000012','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',null),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000013','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',null),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',now() - interval '10 days'),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-00000000000b','c2170000-0000-0000-0000-0000000000c2',now() - interval '10 days',null),
             ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-000000000021','c2170000-0000-0000-0000-00000000000c','c2170000-0000-0000-0000-0000000000c3',now() - interval '90 days',null)) as v(tid, uid, bid, did, st, en);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2170000-0000-0000-0000-000000000001'::uuid,'c2170000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000012','employee'),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000013','finance_manager'),
             ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','employee'),
             ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2170000-0000-0000-0000-0000000000d1','c2170000-0000-0000-0000-000000000001','person','Cash Customer'),
  ('c2170000-0000-0000-0000-0000000000d2','c2170000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
  ('c2170000-0000-0000-0000-0000000000e1','c2170000-0000-0000-0000-000000000001','airline','Cash Air');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2170000-0000-0000-0000-0000000000f1','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000a',
   'c2170000-0000-0000-0000-0000000000c1','c2170000-0000-0000-0000-0000000000d1','confirmed','Cash Booking','S217-REF-1',
   'c2170000-0000-0000-0000-000000000012');

-- Yesterday. Cairo by the booking: customer 1000 in, supplier 300 out, a refund of 100 completed yesterday (asked
-- three days ago), USD 70 in. Alex by the clerk's branch now: customer 200 in, supplier refund 50 in. No booking
-- and no user: 40 in, branch unknown. Left out: a requested refund of 999, 5000 two days ago, the rival tenant's 777.
insert into public.payments (tenant_id, customer_id, supplier_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at, received_by) values
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',1000,pg_temp.cairo_noon(1),null),
  ('c2170000-0000-0000-0000-000000000001',null,'c2170000-0000-0000-0000-0000000000e1','c2170000-0000-0000-0000-0000000000f1','supplier_payment','bank_transfer','EGP',300,pg_temp.cairo_noon(1),null),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','USD',70,pg_temp.cairo_noon(1),null),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',200,pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000014'),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',40,pg_temp.cairo_noon(1),null),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',5000,pg_temp.cairo_noon(2),null),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',15,pg_temp.cairo_noon(20),'c2170000-0000-0000-0000-000000000014'),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',11,now(),null),
  ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-0000000000d2',null,null,'customer_payment','cash','EGP',777,pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000021');
insert into public.refunds (tenant_id, customer_id, supplier_id, booking_id, payment_direction_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by) values
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_refund','EGP',100,'completed',pg_temp.cairo_noon(3),pg_temp.cairo_noon(1),null),
  ('c2170000-0000-0000-0000-000000000001',null,'c2170000-0000-0000-0000-0000000000e1',null,'supplier_refund','EGP',50,'completed',pg_temp.cairo_noon(1),pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000014'),
  ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_refund','EGP',999,'requested',pg_temp.cairo_noon(1),null,null);

-- The surface.
select ok((select p.prosecdef from pg_proc p where p.oid = 'app.daily_cash_summary(date)'::regprocedure),
          'the app function is SECURITY DEFINER: the summary reads payments across the caller''s scope');
select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.daily_cash_summary(date)'::regprocedure),
          'the public wrapper is SECURITY INVOKER');
select ok(has_function_privilege('authenticated', 'public.daily_cash_summary(date)', 'execute')
          and not has_function_privilege('anon', 'public.daily_cash_summary(date)', 'execute')
          and not has_function_privilege('anon', 'app.daily_cash_summary(date)', 'execute'),
          'authenticated may call it and anon may not');

-- An employee without VIEW_FINANCIAL_DOCUMENTS.
select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select * from public.daily_cash_summary() $$,
                 '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no cash summary');

-- The owner without the second factor.
reset role;
select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select * from public.daily_cash_summary() $$,
                 '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

-- No session.
reset role;
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select * from public.daily_cash_summary() $$,
                 'P0001', 'no active tenant for caller', 'a call with no session is refused');

-- The owner with MFA.
reset role;
select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is(pg_temp.summary(pg_temp.d(1)),
          'Alex:EGP:200:0:0:50:250:2 | Cairo:EGP:1000:300:100:0:600:3 | Cairo:USD:70:0:0:0:70:1 | -:EGP:40:0:0:0:40:1',
          'yesterday per branch and currency; a requested refund, another day and another tenant are left out');
select is(pg_temp.summary(pg_temp.d(2)), 'Cairo:EGP:5000:0:0:0:5000:1', 'another day shows only its own money');
select is(pg_temp.summary(pg_temp.d(3)), null, 'a refund counts on the day it completed, not the day it was asked');
select is(pg_temp.summary(pg_temp.d(20)), 'Cairo:EGP:15:0:0:0:15:1',
          'without a booking the branch is the recorder''s primary branch at that moment, not today''s');
select is((select string_agg(coalesce(s.branch_name, '-') || ':' || s.currency_code || ':' || trim_scale(s.net), ' | ')
           from public.daily_cash_summary() s),
          'Cairo:EGP:11', 'with no date: today in Cairo');

-- A finance manager holds the key too.
reset role;
select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a3');
set local role authenticated;
select is((select count(*)::int from public.daily_cash_summary(pg_temp.d(1))), 4, 'a finance manager reads the summary');

-- The rival owner sees only the rival tenant.
reset role;
select pg_temp.as_user('c2170000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is(pg_temp.summary(pg_temp.d(1)), 'Siwa:EGP:777:0:0:0:777:1', 'the rival owner sees only the rival tenant''s money');

reset role;
select * from finish();
rollback;
