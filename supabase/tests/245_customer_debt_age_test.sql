-- How old each customer's debt is (20261228110000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who holds no money permission.
-- A rival company has one owner, `riv`. `Late` owes in every age and in two currencies, `Paid` owes nothing, `Back` paid in
-- full and was then refunded. Each day is counted from today in Cairo, so the test reads the same on any day.
create extension if not exists pgtap with schema extensions;

begin;
select plan(21);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24500000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q245.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q245 Travel','q245-travel','active','EGP'), (pg_temp.id('2'),'Q245 Rival','q245-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q245-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q245-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q245.test', true, pg_temp.id('a' || n)
from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
       case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  (pg_temp.id('d1'),pg_temp.id('1'),'person','Late',pg_temp.id('b1')), (pg_temp.id('d2'),pg_temp.id('1'),'person','Paid',pg_temp.id('b1')),
  (pg_temp.id('d3'),pg_temp.id('1'),'person','Back',pg_temp.id('b1'));

create function pg_temp.sign_in(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
-- An invoice due so many days from today (null: no due day), issued unless it stays a draft.
create function pg_temp.bill(p_customer text, p_amount numeric, p_due int, p_currency text default 'EGP', p_issue boolean default true)
returns uuid language plpgsql as $$
declare v uuid; d date := (now() at time zone 'Africa/Cairo')::date;
begin
  v := public.create_invoice(pg_temp.id(p_customer), p_currency, p_amount, p_invoice_date => d - 200, p_due_date => d + p_due);
  if p_issue then perform public.issue_invoice(v); end if;
  return v;
end $$;
-- One line as text: not late, 1-30, 31-60, 61-90, over 90, other, balance.
create function pg_temp.line(p_name text, p_currency text default 'EGP') returns text language sql as $$
  select concat_ws(' ', trim_scale(not_late), trim_scale(late_1_30), trim_scale(late_31_60), trim_scale(late_61_90),
                   trim_scale(late_over_90), trim_scale(other_amount), trim_scale(outstanding_balance))
  from public.customer_debt_age where full_name = p_name and currency_code = p_currency $$;
create temp table kept (k text primary key, v uuid);
grant all on kept to authenticated;

select ok(not has_table_privilege('anon', 'public.customer_debt_age', 'SELECT')
  and not has_table_privilege('anon', 'reporting.customer_debt_age', 'SELECT'), 'nobody reads debts without signing in');
select ok((select bool_and(c.reloptions @> array['security_invoker=true']) from pg_class c
  where c.oid in ('public.customer_debt_age'::regclass, 'reporting.customer_debt_age'::regclass)), 'both views read as the person who asks');
select ok(not has_table_privilege('authenticated', 'public.customer_debt_age', 'INSERT, UPDATE, DELETE'), 'the page only reads');

set local role authenticated;
select pg_temp.sign_in('a1');
select is((select count(*) from public.customer_debt_age), 0::bigint, 'with no invoices there is no debt');

-- EACH EDGE OF EACH AGE.
insert into kept values ('old', pg_temp.bill('d1', 1000, -91));
select pg_temp.bill('d1', 500, -90), pg_temp.bill('d1', 40, -61);
insert into kept values ('late', pg_temp.bill('d1', 400, -60));
select pg_temp.bill('d1', 200, -31);
select pg_temp.bill('d1', 150, -30), pg_temp.bill('d1', 50, -1);
select pg_temp.bill('d1', 90, 0), pg_temp.bill('d1', 7, 20), pg_temp.bill('d1', 3, null);
select is(pg_temp.line('Late'), '100 200 600 540 1000 0 2440', 'every edge falls in its own age, and due today is not late');
select is((select oldest_due_date from public.customer_debt_age where full_name = 'Late'),
  (now() at time zone 'Africa/Cairo')::date - 91, 'the oldest late invoice gives its due day');

-- ONLY WHAT IS STILL UNPAID.
select lives_ok($$select public.record_payment((select v from kept where k = 'old'), 300, 'cash')$$, 'part of the oldest invoice is paid');
select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'only its unpaid part is still counted');
insert into kept values ('draft', pg_temp.bill('d1', 999, -10, p_issue => false)), ('void', pg_temp.bill('d1', 888, -10));
select lives_ok($$select public.void_invoice((select v from kept where k = 'void'), 'typed twice')$$, 'an invoice is voided');
select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'a draft and a voided invoice are no debt');
select isnt(pg_temp.bill('d1', 75, -5, 'USD'), null, 'one invoice in dollars');
select is(pg_temp.line('Late', 'USD') || ' | ' || pg_temp.line('Late'), '0 75 0 0 0 0 75 | 100 200 600 540 700 0 2140', 'each currency has its own line');

-- A STATUS OF ITS OWN, AND THE ARCHIVE. No door writes either on these invoices, so the platform does.
reset role;
select set_config('request.jwt.claims', '', true);
update public.invoices set status_code = 'overdue' where id = (select v from kept where k = 'late');
set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'an invoice called overdue is still a late invoice');
reset role;
select set_config('request.jwt.claims', '', true);
update public.invoices set is_archived = true where id = (select v from kept where k = 'late');
set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.line('Late'), '100 200 200 540 700 0 1740', 'an archived invoice is no debt');
reset role;
select set_config('request.jwt.claims', '', true);
update public.invoices set is_archived = false where id = (select v from kept where k = 'late');
set local role authenticated;
select pg_temp.sign_in('a1');

-- PAID IN FULL, AND PAID THEN REFUNDED.
insert into kept values ('paid', pg_temp.bill('d2', 60, -40)), ('back', pg_temp.bill('d3', 80, -40));
select public.record_payment((select v from kept where k = 'paid'), 60, 'cash');
select is(pg_temp.line('Paid'), null, 'a customer who paid everything is not on the list');
select public.record_payment((select v from kept where k = 'back'), 80, 'cash');
insert into kept values ('refund', public.record_refund(pg_temp.id('d3'), 30, 'EGP', 'price_difference'));
select is(pg_temp.line('Back'), null, 'a refund that is only asked for changes no balance');
select public.advance_refund((select v from kept where k = 'refund'), 'approved');
select public.advance_refund((select v from kept where k = 'refund'), 'completed');
select is(pg_temp.line('Back'), '0 0 0 0 0 30 30', 'money given back is shown apart, never as a late invoice');

-- THE COLUMNS ALWAYS ADD UP TO THE BALANCE THE STATEMENT SHOWS.
select is((select count(*) from public.customer_debt_age a join public.customer_outstanding o using (customer_id, currency_code)
  where a.not_late + a.late_1_30 + a.late_31_60 + a.late_61_90 + a.late_over_90 + a.other_amount = o.outstanding_balance), 3::bigint, 'every line adds up to the balance');

-- WHO READS IT.
select pg_temp.sign_in('a5');
select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'the finance manager reads the same');
select pg_temp.sign_in('a2');
select is((select count(*) from public.customer_debt_age), 0::bigint, 'an employee without the money permission reads no debt');
select pg_temp.sign_in('a4');
select is((select count(*) from public.customer_debt_age), 0::bigint, 'another company reads none of it');

reset role;
select * from finish();
rollback;
