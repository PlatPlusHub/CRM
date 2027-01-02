-- Commission payouts: an office expense that names the employee and the month it pays for (20261228140000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
-- permission. A rival company has one owner, `riv`. The company keeps EGP cash that starts with 1000.
create extension if not exists pgtap with schema extensions;

begin;
select plan(33);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24800000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q248.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q248 Travel','q248-travel','active','EGP'), (pg_temp.id('2'),'Q248 Rival','q248-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q248-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q248-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q248.test', true, pg_temp.id('a' || n)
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
  (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
insert into public.suppliers (id, tenant_id, name, supplier_type_code) values (pg_temp.id('e1'),pg_temp.id('1'),'Hotel in Makkah','general_supplier');
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
  (pg_temp.id('f9'),pg_temp.id('2'),'cash','Rival cash','EGP');
insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values
  (pg_temp.id('99'),pg_temp.id('2'),'SAR','EGP',13,now() - interval '1 day');

-- What happened when this ran: 'done', or the error code.
create function pg_temp.try(p text) returns text language plpgsql as $$
begin execute p; return 'done'; exception when others then return sqlstate; end $$;
create function pg_temp.says(p text) returns text language plpgsql as $$
begin execute p; return 'done'; exception when others then return sqlerrm; end $$;
create function pg_temp.sign_in(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
create function pg_temp.account(p_id text, p_type text, p_name text, p_currency text, p_opening text default '0', p_tenant text default '1')
returns text language sql as $$
  select pg_temp.try(format('insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
    values (%L,%L,%L,%L,%L,%s)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_type, p_name, p_currency, p_opening)) $$;
create function pg_temp.balance(p_name text) returns text language sql as $$
  select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || coalesce(trim_scale(balance)::text, '-')
  from public.financial_account_balances() where name is not distinct from p_name $$;
-- An expense typed by whoever is signed in: 'done', or the error text.
create function pg_temp.spend(p_id text, p_category text, p_amount text, p_currency text default 'EGP', p_account text default null,
  p_rate text default null, p_branch text default 'b1', p_at timestamptz default now(), p_to text default null, p_tenant text default '1')
returns text language sql as $$
  select pg_temp.says(format('insert into public.expenses (id, tenant_id, branch_id, expense_category_code, amount, currency_code, financial_account_id,
    exchange_rate_id, paid_at, paid_to) values (%L,%L,%L,%L,%L,%L,%L,%L,%L,%L)', pg_temp.id(p_id), pg_temp.id(p_tenant), pg_temp.id(p_branch),
    p_category, p_amount, p_currency, pg_temp.id(p_account), pg_temp.id(p_rate), p_at, p_to)) $$;
-- The day's cash: branch, received, paid to suppliers, expenses, net.
create function pg_temp.day(p_currency text) returns text language sql as $$
  select string_agg(coalesce(branch_name, '-') || ' ' || trim_scale(customer_received) || ' ' || trim_scale(supplier_paid) || ' ' ||
    trim_scale(expenses_paid) || ' ' || trim_scale(net) || ' ' || entry_count, ' | ' order by branch_name nulls last)
  from public.daily_cash_summary() where currency_code = p_currency $$;

-- A commission typed by whoever is signed in: 'done', or the error code. Months are counted back from this one.
create function pg_temp.month(p_back integer) returns date language sql stable as $$
  select (date_trunc('month', now() at time zone 'Africa/Cairo') - make_interval(months => p_back))::date $$;
create function pg_temp.pay(p_id text, p_user text, p_back integer, p_amount text default '100', p_currency text default 'EGP', p_account text default null,
  p_tenant text default '1', p_category text default 'commission') returns text language sql as $$
  select pg_temp.try(format('insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, commission_user_id,
    commission_month, paid_to) values (%L,%L,%L,%L,%L,%L,%L,%L,%L)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_category, p_amount, p_currency,
    pg_temp.id(p_account), pg_temp.id(p_user), pg_temp.month(p_back), 'Somebody else')) $$;
create function pg_temp.mine() returns text language sql as $$
  select coalesce(string_agg((commission_month = pg_temp.month(0))::text || ' ' || currency_code || ' ' || trim_scale(amount), ' | '), 'none')
  from public.my_commission_payouts(pg_temp.month(3), pg_temp.month(0)) $$;

-- DOORS.
select ok(not has_function_privilege('anon', 'public.my_commission_payouts(date, date)', 'execute')
  and not has_function_privilege('anon', 'app.my_commission_payouts(date, date)', 'execute'), 'nobody signed out can ask what was paid');
select ok(not has_column_privilege('authenticated', 'public.expenses', 'commission_user_id', 'update')
  and not has_column_privilege('authenticated', 'public.expenses', 'commission_month', 'update'), 'the employee and the month cannot be edited');

set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.account('f1', 'cash', 'Cash EGP', 'EGP', '1000'), 'done', 'the company has a cash box');

-- INPUT: a commission says who and when, and nothing else does.
select pg_temp.sign_in('a5');
select is(pg_temp.pay('01', null, 1), '23514', 'a commission without an employee is refused');
select is(pg_temp.pay('02', '12', null), '23514', 'a commission without a month is refused');
select is(pg_temp.pay('03', '12', 1, p_category => 'office'), '23514', 'another expense cannot name an employee and a month');
select is(pg_temp.try(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, commission_user_id, commission_month)
  values (%L,''commission'',5,''EGP'',%L,%L)', pg_temp.id('1'), pg_temp.id('12'), pg_temp.month(1) + 4)), '23514', 'the month is its first day, so one month is never two');
select is(pg_temp.pay('04', '12', -1), '23514', 'a month that has not started is refused');

-- BUSINESS and REPLAY: once for one employee, month and currency.
select is(pg_temp.pay('11', '12', 1, '300', p_account => 'f1'), 'done', 'the finance manager records what a seller was paid for last month');
select is((select paid_to from public.expenses where id = pg_temp.id('11')), 'Emp', 'it shows the employee''s own name, not the one typed');
select is(pg_temp.pay('12', '12', 1, '40'), '23505', 'the same employee and month a second time is refused');
select is(pg_temp.pay('13', '12', 1, '20', 'SAR'), 'done', 'the same month in another currency is its own payout');
select is(pg_temp.pay('14', '12', 0, '50'), 'done', 'the month that is running may be paid');
select is(pg_temp.pay('15', '11', 1, '70'), 'done', 'another employee is paid for the same month');
select is(pg_temp.balance('Cash EGP'), '0 300 700', 'the cash box is lower by what was paid from it');
select is(pg_temp.day('EGP'), '- 0 0 420 -420 3', 'the day''s cash counts all three as expenses');

-- PRIVILEGE: nobody pays themselves.
select is(pg_temp.pay('16', '15', 1), '42501', 'the finance manager cannot record their own commission');
select pg_temp.sign_in('a1');
select is(pg_temp.pay('16', '15', 1, '90', p_account => 'f1'), 'done', 'someone else can');
select pg_temp.sign_in('a5');
select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Never paid'' where id = %L', pg_temp.id('16'))), '42501',
  'and the finance manager cannot cancel it, which would let it be paid twice');
select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date - 0)', pg_temp.id('f1'),
  (select jsonb_agg(jsonb_build_object('id', source_id, 'version', line_version)) from app.financial_account_movements(pg_temp.id('f1')) where source_id = pg_temp.id('16')))), 'done',
  'but can tick it on the cash count like any other line');

-- STATE: a wrong one is cancelled and recorded again, never rewritten.
select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Wrong amount'' where id = %L', pg_temp.id('11'))), 'done', 'a wrong payout is cancelled');
select is(pg_temp.pay('17', '12', 1, '310', p_account => 'f1'), 'done', 'then the right one is recorded for the same month');
reset role;
select set_config('request.jwt.claims', '', true);
select is(pg_temp.try(format('update public.expenses set commission_month = %L where id = %L', pg_temp.month(2), pg_temp.id('17'))), '23514', 'its month is never rewritten, by any road');
select is(pg_temp.try(format('update public.expenses set commission_user_id = %L where id = %L', pg_temp.id('11'), pg_temp.id('17'))), '23514', 'nor its employee');
select is((select (payload ->> 'commission_user_id') || ' ' || (payload ->> 'commission_month') from public.events
  where entity_id = pg_temp.id('17') and event_type_code = 'expense_recorded'), pg_temp.id('12') || ' ' || pg_temp.month(1), 'the history says whose commission and for which month');

-- AUTH: an employee sees their own payouts and nothing else of the money.
set local role authenticated;
select pg_temp.sign_in('a2');
select is(pg_temp.mine(), 'true EGP 50 | false EGP 310 | false SAR 20', 'the seller sees what was paid, without the cancelled one');
select is((select count(*)::integer from public.my_commission_payouts(pg_temp.month(0), pg_temp.month(0))), 1, 'only for the months asked');
select is((select count(*)::integer from public.expenses), 0, 'and no expense row, not even their own');
select is(pg_temp.pay('21', '11', 2), '42501', 'a seller records nobody''s commission');
select pg_temp.sign_in('a5');
select is(pg_temp.mine(), 'false EGP 90', 'the finance manager''s own list holds only their own');

-- TENANT.
select pg_temp.sign_in('a4');
select is(pg_temp.pay('31', '12', 1, p_tenant => '2'), '23503', 'another company cannot name this company''s employee');
select is(pg_temp.pay('32', '12', 2), '42501', 'nor write in this company');
select is(pg_temp.mine() || ' ' || (select count(*) from public.expenses), 'none 0', 'and sees none of it');
reset role;

select * from finish();
rollback;
