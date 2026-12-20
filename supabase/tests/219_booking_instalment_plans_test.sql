-- F1 item 18 (2026-12-20): an instalment plan per booking (one issued invoice per due date, total equal to the
-- booking price) and the booking's payment schedule with paid, outstanding and overdue.
-- FOUND (local stack at 353a850): invoices carried due_date and settled from allocations; no action wrote a
-- dated schedule against the booking price and no read flagged an overdue instalment.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(31);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.today() returns date language sql as $$
  select (now() at time zone 'Africa/Cairo')::date;
$$;
create function pg_temp.plan3() returns jsonb language sql as $$
  -- Out of date order on purpose: the plan issues in due date order.
  select jsonb_build_array(
    jsonb_build_object('due_date', pg_temp.today() + 40, 'amount', 1000),
    jsonb_build_object('due_date', pg_temp.today() - 5, 'amount', 1500),
    jsonb_build_object('due_date', pg_temp.today(), 'amount', 500));
$$;
-- One line per row: currency:total:paid:outstanding:status:overdue, in schedule order.
create function pg_temp.schedule(p uuid) returns text language sql as $$
  select string_agg(s.currency_code || ':' || trim_scale(s.total_amount) || ':' || trim_scale(s.paid_amount) || ':'
                    || trim_scale(s.outstanding_amount) || ':' || s.status_code || ':' || s.is_overdue, ' | ')
  from public.booking_payment_schedule(p) s;
$$;
create function pg_temp.nth(p uuid, n int) returns uuid language sql as $$
  select s.invoice_id from public.booking_payment_schedule(p) s offset n - 1 limit 1;
$$;
grant execute on function pg_temp.today() to authenticated;
grant execute on function pg_temp.plan3() to authenticated;
grant execute on function pg_temp.schedule(uuid) to authenticated;
grant execute on function pg_temp.nth(uuid, int) to authenticated;

insert into auth.users (id, email) values
  ('c2190000-0000-0000-0000-0000000000a1','owner219@example.com'),
  ('c2190000-0000-0000-0000-0000000000a2','emp219@example.com'),
  ('c2190000-0000-0000-0000-0000000000b1','rival219@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2190000-0000-0000-0000-000000000001','Plan Travel','plan-travel-219','active','EGP'),
  ('c2190000-0000-0000-0000-000000000002','Rival Travel','rival-travel-219','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2190000-0000-0000-0000-0000000000c3','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2190000-0000-0000-0000-000000000011','c2190000-0000-0000-0000-000000000001','Owner','owner219@example.com',true,'c2190000-0000-0000-0000-0000000000a1'),
  ('c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-000000000001','Emp','emp219@example.com',true,'c2190000-0000-0000-0000-0000000000a2'),
  ('c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-000000000002','Rival','rival219@example.com',true,'c2190000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
from (values ('c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-000000000011'::uuid,'c2190000-0000-0000-0000-00000000000a'::uuid,'c2190000-0000-0000-0000-0000000000c1'::uuid),
             ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
             ('c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000012','employee'),
             ('c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2190000-0000-0000-0000-0000000000d1','c2190000-0000-0000-0000-000000000001','person','Plan Customer'),
  ('c2190000-0000-0000-0000-0000000000d2','c2190000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2190000-0000-0000-0000-0000000000f1','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-0000000000d1','confirmed','Umrah group','F219-1','c2190000-0000-0000-0000-000000000012'),
  ('c2190000-0000-0000-0000-0000000000f2','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-0000000000d1','confirmed','Dropped trip','F219-2','c2190000-0000-0000-0000-000000000012'),
  ('c2190000-0000-0000-0000-0000000000f3','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3','c2190000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F219-3','c2190000-0000-0000-0000-000000000021');

-- Booking F1 is worth EGP 3000 (2000 + 1000; the cancelled 500 and the archived 700 do not count) and USD 400.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
    sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
select v.id, v.tid, v.bid, 'umrah', v.st, v.cur, v.sell, 0, v.uid, v.br, v.dep, v.uid, v.br, v.dep
from (values
  ('c2190000-0000-0000-0000-000000000101'::uuid,'c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,'c2190000-0000-0000-0000-000000000012'::uuid,'c2190000-0000-0000-0000-00000000000a'::uuid,'c2190000-0000-0000-0000-0000000000c1'::uuid),
  ('c2190000-0000-0000-0000-000000000102','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','EGP',1000,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
  ('c2190000-0000-0000-0000-000000000103','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','cancelled','EGP',500,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
  ('c2190000-0000-0000-0000-000000000104','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','EGP',700,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
  ('c2190000-0000-0000-0000-000000000105','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','USD',400,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
  ('c2190000-0000-0000-0000-000000000106','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f2','confirmed','EGP',100,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
  ('c2190000-0000-0000-0000-000000000201','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-0000000000f3','confirmed','EGP',600,'c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3')
) as v(id, tid, bid, st, cur, sell, uid, br, dep);
update public.booking_items set is_archived = true where id = 'c2190000-0000-0000-0000-000000000104';
update public.bookings set cancelled_at = now() where id = 'c2190000-0000-0000-0000-0000000000f2';

-- The surface.
select ok(not (select bool_or(p.prosecdef) from pg_proc p
           where p.oid in ('app.create_instalment_plan(uuid,text,jsonb)'::regprocedure,
                           'app.booking_payment_schedule(uuid)'::regprocedure,
                           'public.create_instalment_plan(uuid,text,jsonb)'::regprocedure,
                           'public.booking_payment_schedule(uuid)'::regprocedure)),
          'all four functions are SECURITY INVOKER: RLS and the invoice key decide as for one invoice');
select ok(has_function_privilege('authenticated', 'public.create_instalment_plan(uuid,text,jsonb)', 'execute')
          and has_function_privilege('authenticated', 'public.booking_payment_schedule(uuid)', 'execute')
          and not has_function_privilege('anon', 'public.create_instalment_plan(uuid,text,jsonb)', 'execute')
          and not has_function_privilege('anon', 'public.booking_payment_schedule(uuid)', 'execute')
          and not has_function_privilege('anon', 'app.create_instalment_plan(uuid,text,jsonb)', 'execute')
          and not has_function_privilege('anon', 'app.booking_payment_schedule(uuid)', 'execute'),
          'authenticated may call both and anon neither');

-- No session.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody writes a plan');
select throws_ok($$ select * from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1') $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody reads a schedule');
reset role;

-- An employee does not hold the invoice key.
select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                 '42501', 'permission denied: CREATE_INVOICE', 'an employee cannot write a plan, even on their own booking');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[]') $$,
                 '42501', 'permission denied: CREATE_INVOICE', 'the key is checked before the plan is read');
reset role;

-- The owner without the second factor.
select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                 '42501', 'multi-factor authentication required for this role', 'a plan needs the second factor');
reset role;

-- The owner with it: every bad input is refused and writes nothing.
select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '{"due_date":"2026-01-01"}') $$,
                 '22023', 'instalments must be a JSON array', 'an object is not a plan');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[]') $$,
                 '22023', 'an instalment plan has 1 to 60 instalments (got 0)', 'an empty plan is refused');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP',
                      (select jsonb_agg(jsonb_build_object('due_date', current_date + g, 'amount', 50)) from generate_series(1, 61) g)) $$,
                 '22023', 'an instalment plan has 1 to 60 instalments (got 61)', 'more than 60 instalments is refused');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":"3000"}]') $$,
                 '22023', 'each instalment needs a due_date string and an amount number', 'an amount must be a number');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":2999.995},{"due_date":"2026-02-01","amount":0.005}]') $$,
                 '22023', 'each instalment amount must be above zero with at most two decimals', 'three decimals are refused, not rounded');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":3100},{"due_date":"2026-02-01","amount":-100}]') $$,
                 '22023', 'each instalment amount must be above zero with at most two decimals', 'a negative instalment is refused');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":1500},{"due_date":"2026-01-01","amount":1500}]') $$,
                 '22023', 'instalment due dates must be distinct', 'two instalments on one date are refused');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":1500},{"due_date":"2026-02-01","amount":1000}]') $$,
                 'P0001', 'instalments total 2500 but the booking price in EGP is 3000', 'the plan must equal the price, cancelled and archived items excluded');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'GBP', '[{"due_date":"2026-01-01","amount":100}]') $$,
                 'P0001', 'booking has no price in GBP', 'no plan in a currency the booking is not priced in');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f2', 'EGP', '[{"due_date":"2026-01-01","amount":100}]') $$,
                 'P0001', 'booking is not in your tenant or is cancelled', 'no plan on a cancelled booking');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f3', 'EGP', '[{"due_date":"2026-01-01","amount":600}]') $$,
                 'P0001', 'booking is not in your tenant or is cancelled', 'no plan on another tenant''s booking');
select is((select count(*)::int from public.invoices where booking_id = 'c2190000-0000-0000-0000-0000000000f1'), 0,
          'the refusals wrote no invoice');

-- The plan.
select is(public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()), 3,
          'a three-instalment plan equal to the EGP price is written');
select is((select string_agg(i.status_code || ':' || (i.due_date - pg_temp.today()) || ':' || trim_scale(i.total_amount), ' | ' order by i.invoice_number)
           from public.invoices i where i.booking_id = 'c2190000-0000-0000-0000-0000000000f1'),
          'issued:-5:1500 | issued:0:500 | issued:40:1000',
          'one issued invoice per instalment, numbered in due date order, each with its own due date');
select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
          'EGP:1500:0:1500:issued:true | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false',
          'the schedule: only the instalment due before today is overdue; one due today is not');
select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                 'P0001', 'booking already has an invoice in EGP; void it before writing a plan', 'a second plan never double-bills');
select is(public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'USD', jsonb_build_array(jsonb_build_object('due_date', pg_temp.today() + 60, 'amount', 400))), 1,
          'the USD price takes its own plan');

-- Payments settle instalments through the existing path.
select lives_ok($$ select app.record_payment(pg_temp.nth('c2190000-0000-0000-0000-0000000000f1', 1), 600, 'cash') $$,
                'a part payment on the overdue instalment');
select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
          'EGP:1500:600:900:partially_paid:true | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false | USD:400:0:400:issued:false',
          'a part-paid instalment past its date stays overdue with its outstanding amount');
select lives_ok($$ select app.record_payment(pg_temp.nth('c2190000-0000-0000-0000-0000000000f1', 1), 900, 'cash') $$,
                'the rest of it');
select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
          'EGP:1500:1500:0:paid:false | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false | USD:400:0:400:issued:false',
          'a paid instalment is not overdue');
select is((select string_agg(b.currency_code || ':' || trim_scale(b.outstanding_balance), ' | ')
           from app.customer_balance('c2190000-0000-0000-0000-0000000000d1', 'c2190000-0000-0000-0000-0000000000f1') b),
          'EGP:1500 | USD:400', 'the customer balance reads the plan with no second balance');
reset role;

-- The employee who owns the booking reads its schedule; the rival reads nothing of it.
select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is((select count(*)::int from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1')), 4,
          'the booking owner reads the whole schedule');
reset role;
select pg_temp.as_user('c2190000-0000-0000-0000-0000000000b1');
set local role authenticated;
select throws_ok($$ select * from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1') $$,
                 'P0001', 'booking is not in your tenant', 'another tenant reads no schedule');
reset role;

select * from finish();
rollback;
