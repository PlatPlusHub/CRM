-- F1 items 4 and 8: one account statement per customer or supplier: opening balance, the entries of a period with a
-- running balance, closing balance, in one currency; the closing balance today equals the balance functions.
-- FOUND (local stack at b9e5af1): a balance per party existed, a statement did not.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(24);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- Noon in Cairo, n days before the Cairo today.
create function pg_temp.cairo_noon(n int) returns timestamptz language sql as $$
  select (((now() at time zone 'Africa/Cairo')::date - n)::timestamp + interval '12 hours') at time zone 'Africa/Cairo';
$$;
create function pg_temp.d(n int) returns date language sql as $$
  select (now() at time zone 'Africa/Cairo')::date - n;
$$;

insert into auth.users (id, email) values
  ('c2160000-0000-0000-0000-0000000000a1','owner216@example.com'),
  ('c2160000-0000-0000-0000-0000000000a2','emp216@example.com'),
  ('c2160000-0000-0000-0000-0000000000a3','fin216@example.com'),
  ('c2160000-0000-0000-0000-0000000000b1','rival216@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2160000-0000-0000-0000-000000000001','Statement Travel','statement-travel-216','active','EGP'),
  ('c2160000-0000-0000-0000-000000000002','Rival Travel','rival-travel-216','active',null);
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2160000-0000-0000-0000-00000000000c','c2160000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2160000-0000-0000-0000-0000000000c1','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2160000-0000-0000-0000-0000000000c3','c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2160000-0000-0000-0000-000000000011','c2160000-0000-0000-0000-000000000001','Owner','owner216@example.com',true,'c2160000-0000-0000-0000-0000000000a1'),
  ('c2160000-0000-0000-0000-000000000012','c2160000-0000-0000-0000-000000000001','Emp','emp216@example.com',true,'c2160000-0000-0000-0000-0000000000a2'),
  ('c2160000-0000-0000-0000-000000000013','c2160000-0000-0000-0000-000000000001','Fin','fin216@example.com',true,'c2160000-0000-0000-0000-0000000000a3'),
  ('c2160000-0000-0000-0000-000000000021','c2160000-0000-0000-0000-000000000002','Rival','rival216@example.com',true,'c2160000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.tid, v.uid, v.bid, v.did, true
from (values ('c2160000-0000-0000-0000-000000000001'::uuid,'c2160000-0000-0000-0000-000000000011'::uuid,'c2160000-0000-0000-0000-00000000000a'::uuid,'c2160000-0000-0000-0000-0000000000c1'::uuid),
             ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000012','c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-0000000000c1'),
             ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000013','c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-0000000000c1'),
             ('c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-000000000021','c2160000-0000-0000-0000-00000000000c','c2160000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2160000-0000-0000-0000-000000000001'::uuid,'c2160000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000012','employee'),
             ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000013','finance_manager'),
             ('c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-000000000001','person','Statement Customer'),
  ('c2160000-0000-0000-0000-0000000000d2','c2160000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
  ('c2160000-0000-0000-0000-0000000000e1','c2160000-0000-0000-0000-000000000001','airline','Statement Air'),
  ('c2160000-0000-0000-0000-0000000000e2','c2160000-0000-0000-0000-000000000002','airline','Rival Air');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2160000-0000-0000-0000-0000000000f1','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-00000000000a',
   'c2160000-0000-0000-0000-0000000000c1','c2160000-0000-0000-0000-0000000000d1','confirmed','Statement Booking','S216-REF-1',
   'c2160000-0000-0000-0000-000000000012');

-- Customer, EGP. Before the window (40 days ago): invoice 100, payment 30, so the opening is 70.
-- In the window: invoice 200 (5 days ago), payment 50 (3), completed refund 10 (2); closing 230.
-- Left out: a voided invoice, a draft invoice, a requested refund; a USD invoice of 500 is another currency.
insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, currency_code, total_amount, status_code) values
  ('c2160000-0000-0000-0000-000000000301','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-1',pg_temp.d(40),'EGP',100,'issued'),
  ('c2160000-0000-0000-0000-000000000302','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-2',pg_temp.d(5),'EGP',200,'partially_paid'),
  ('c2160000-0000-0000-0000-000000000303','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-3',pg_temp.d(4),'EGP',999,'issued'),
  ('c2160000-0000-0000-0000-000000000304','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-4',pg_temp.d(4),'EGP',888,'draft'),
  ('c2160000-0000-0000-0000-000000000305','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-5',pg_temp.d(4),'USD',500,'issued');
update public.invoices set voided_at = now() where id = 'c2160000-0000-0000-0000-000000000303';
insert into public.payments (tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',30,pg_temp.cairo_noon(40)),
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',50,pg_temp.cairo_noon(3));
insert into public.refunds (tenant_id, customer_id, booking_id, payment_direction_code, currency_code, amount, refund_status_code, requested_at, completed_at) values
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_refund','EGP',10,'completed',pg_temp.cairo_noon(3),pg_temp.cairo_noon(2)),
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_refund','EGP',77,'requested',pg_temp.cairo_noon(2),null);

-- Supplier, EGP. Before the window (30 days ago): locked cost 400, payment 100, so the opening is 300.
-- In the window: locked cost 250 (6 days ago), payment 200 (1); closing 350.
-- Left out: a cancelled item, an archived item, an unlocked cost; a USD cost of 123 is another currency.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    supplier_id, cost_amount, cost_locked_at, owner_user_id, owner_branch_id, owner_department_id)
select v.id, 'c2160000-0000-0000-0000-000000000001', 'c2160000-0000-0000-0000-0000000000f1', 'flight_ticket', v.st, v.cur,
       'c2160000-0000-0000-0000-0000000000e1', v.cost, v.locked,
       'c2160000-0000-0000-0000-000000000012', 'c2160000-0000-0000-0000-00000000000a', 'c2160000-0000-0000-0000-0000000000c1'
from (values
  ('c2160000-0000-0000-0000-000000000401'::uuid,'confirmed','EGP',400::numeric,pg_temp.cairo_noon(30)),
  ('c2160000-0000-0000-0000-000000000402','confirmed','EGP',250,pg_temp.cairo_noon(6)),
  ('c2160000-0000-0000-0000-000000000403','cancelled','EGP',999,pg_temp.cairo_noon(6)),
  ('c2160000-0000-0000-0000-000000000404','confirmed','EGP',888,pg_temp.cairo_noon(6)),
  ('c2160000-0000-0000-0000-000000000405','confirmed','EGP',777,null),
  ('c2160000-0000-0000-0000-000000000406','confirmed','USD',123,pg_temp.cairo_noon(6))
) as v(id, st, cur, cost, locked);
update public.booking_items set is_archived = true where id = 'c2160000-0000-0000-0000-000000000404';
insert into public.payments (tenant_id, supplier_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000e1','supplier_payment','bank_transfer','EGP',100,pg_temp.cairo_noon(30)),
  ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000e1','supplier_payment','bank_transfer','EGP',200,pg_temp.cairo_noon(1));

-- The surface.
select ok((select p.prosecdef from pg_proc p where p.oid = 'app.account_statement(text,uuid,text,date,date)'::regprocedure),
          'the app function is SECURITY DEFINER: a statement reads costs the caller''s grants do not');
select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.account_statement(text,uuid,text,date,date)'::regprocedure),
          'the public wrapper is SECURITY INVOKER');
select ok(has_function_privilege('authenticated', 'public.account_statement(text,uuid,text,date,date)', 'execute')
          and not has_function_privilege('anon', 'public.account_statement(text,uuid,text,date,date)', 'execute')
          and not has_function_privilege('anon', 'app.account_statement(text,uuid,text,date,date)', 'execute'),
          'authenticated may call it and anon may not');

-- An employee without VIEW_FINANCIAL_DOCUMENTS.
select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                 '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no statement');

-- The owner without the second factor.
reset role;
select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                 '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

-- No session.
reset role;
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                 'P0001', 'no active tenant for caller', 'a call with no session is refused');

-- The owner with MFA.
reset role;
select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a1');
set local role authenticated;

select throws_ok($$ select * from public.account_statement('employee', 'c2160000-0000-0000-0000-0000000000d1') $$,
                 '22023', 'party must be customer or supplier', 'a party other than customer or supplier is refused');
select throws_ok($$ select * from public.account_statement(null, 'c2160000-0000-0000-0000-0000000000d1') $$,
                 '22023', 'party must be customer or supplier', 'a missing party is refused');
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2') $$,
                 'P0001', 'customer is not in your tenant', 'another tenant''s customer is refused');
select throws_ok($$ select * from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e2') $$,
                 'P0001', 'supplier is not in your tenant', 'another tenant''s supplier is refused');
select throws_ok($$ select * from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000d1') $$,
                 'P0001', 'supplier is not in your tenant', 'a customer id asked as a supplier is refused');
select throws_ok(format($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', %L, %L) $$,
                        pg_temp.d(1), pg_temp.d(2)),
                 '22023', 'statement start is after its end', 'a window that starts after it ends is refused');

-- The customer statement, ten days to today.
select is((select string_agg(entry_type || ':' || coalesce(reference, '-') || ':' || trim_scale(coalesce(debit, 0)) || ':' || trim_scale(coalesce(credit, 0)) || ':' || trim_scale(balance), ' | ' order by line_no)
           from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
          'opening:-:0:0:70 | invoice:S216-INV-2:200:0:270 | payment:-:0:50:220 | refund:-:10:0:230 | closing:-:0:0:230',
          'customer: opening 70, each entry with its running balance, closing 230; voided, draft, requested and USD rows left out');
select is((select array_agg(entry_date order by line_no) from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
          array[pg_temp.d(10), pg_temp.d(5), pg_temp.d(3), pg_temp.d(2), pg_temp.d(0)],
          'the lines carry the window start, the entry dates in Cairo and the window end');
select is((select balance from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
          (select b.outstanding_balance from app.customer_balance('c2160000-0000-0000-0000-0000000000d1') b where b.currency_code = 'EGP'),
          'the customer closing balance today equals the customer balance');
select is((select string_agg(entry_type || ':' || trim_scale(balance), ' | ' order by line_no)
           from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(4))),
          'opening:70 | invoice:270 | closing:270',
          'entries after the window end are left out of the period and of the closing balance');
select is((select string_agg(entry_type || ':' || trim_scale(balance), ' | ' order by line_no)
           from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'USD', pg_temp.d(10), pg_temp.d(0))),
          'opening:0 | invoice:500 | closing:500',
          'one currency per statement: USD shows only the USD invoice');
select is((select string_agg(entry_type || ':' || entry_date || ':' || trim_scale(balance), ' | ' order by line_no)
           from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') where entry_type in ('opening', 'closing')),
          'opening:' || date_trunc('month', pg_temp.d(0))::date || ':' ||
            (select trim_scale(s.balance) from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', date_trunc('month', pg_temp.d(0))::date, pg_temp.d(0)) s where s.entry_type = 'opening')
            || ' | closing:' || pg_temp.d(0) || ':230',
          'with no window and no currency: this month to today in the tenant''s default currency');

-- The supplier statement, ten days to today.
select is((select string_agg(entry_type || ':' || coalesce(reference, '-') || ':' || trim_scale(coalesce(debit, 0)) || ':' || trim_scale(coalesce(credit, 0)) || ':' || trim_scale(balance), ' | ' order by line_no)
           from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
          'opening:-:0:0:300 | cost:S216-REF-1:250:0:550 | supplier_payment:-:0:200:350 | closing:-:0:0:350',
          'supplier: opening 300, the locked cost and the payment, closing 350; cancelled, archived, unlocked and USD costs left out');
select is((select balance from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
          (select b.outstanding_payable from app.supplier_balance('c2160000-0000-0000-0000-0000000000e1') b where b.currency_code = 'EGP'),
          'the supplier closing balance today equals the supplier balance');

-- A finance manager holds the key too.
reset role;
select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a3');
set local role authenticated;
select is((select balance from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
          350::numeric, 'a finance manager reads the supplier statement');

-- The rival owner: own customer, no default currency.
reset role;
select pg_temp.as_user('c2160000-0000-0000-0000-0000000000b1');
set local role authenticated;
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2') $$,
                 '22023', 'a statement needs a currency', 'a tenant without a default currency must name one');
select is((select count(*)::int from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2', 'EGP')),
          2, 'a customer with no entries gets an opening and a closing line');
select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP') $$,
                 'P0001', 'customer is not in your tenant', 'the rival owner cannot read the first tenant''s customer');

reset role;
select * from finish();
rollback;
