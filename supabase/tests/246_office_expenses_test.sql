-- Office expenses: money the company pays that belongs to no customer, supplier or booking (20261228120000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
-- permission. A rival company has one owner, `riv`, with one account and one branch of its own. The company keeps EGP cash that
-- starts with 1000 and an empty SAR cash box. 1 EGP = 0.0685 SAR.
create extension if not exists pgtap with schema extensions;

begin;
select plan(60);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24600000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q246.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q246 Travel','q246-travel','active','EGP'), (pg_temp.id('2'),'Q246 Rival','q246-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q246-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q246-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q246.test', true, pg_temp.id('a' || n)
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
create function pg_temp.rate(p_id text, p_from text, p_to text, p_rate text, p_source text, p_starts text default '-1 hour') returns text language sql as $$
  select pg_temp.try(format('insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at, source_note)
    values (%L,%L,%L,%L,%s,now() + interval %L,%L)', pg_temp.id(p_id), pg_temp.id('1'), p_from, p_to, p_rate, p_starts, p_source)) $$;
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

-- SHAPE AND DOORS.
select ok((select relrowsecurity from pg_class where oid = 'public.expenses'::regclass), 'the table is behind row security');
select is((select string_agg(distinct privilege_type, ',' order by privilege_type) from information_schema.role_table_grants
  where table_schema = 'public' and table_name = 'expenses' and grantee = 'authenticated'), 'INSERT,SELECT', 'a signed-in person reads and adds, and deletes nothing');
select is((select string_agg(column_name, ',' order by column_name) from information_schema.role_column_grants
  where table_schema = 'public' and table_name = 'expenses' and grantee = 'authenticated' and privilege_type = 'UPDATE'),
  'cancel_reason,exchange_rate_id,financial_account_id', 'only the account, its rate and a cancel reason may change');
select ok(not has_table_privilege('anon', 'public.expenses', 'SELECT') and not has_table_privilege('anon', 'public.expenses', 'INSERT')
  and not has_function_privilege('anon', 'public.daily_cash_summary(date)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
select is((select string_agg(code, ',' order by code) from public.catalog_values where catalog_type_code = 'expense_category' and tenant_id is null),
  'advertising,bank_fees,commission,office,other,transportation,utilities', 'salaries and supplier cost are not offered');

-- EVERY TABLE THAT HOLDS A RATE OR AN ACCOUNT is known to the rule that freezes it: a new one fails here until it is added.
create function pg_temp.unknown_to(p_rule text, p_table text) returns text language sql as $$
  select string_agg(distinct t.relname, ', ') from pg_constraint c join pg_class t on t.oid = c.conrelid
  where c.contype = 'f' and c.confrelid = p_table::regclass
    and (select f.prosrc from pg_proc f where f.oid = p_rule::regproc) !~ ('public\.' || t.relname || '\M') $$;
select is(pg_temp.unknown_to('app.guard_exchange_rate_write', 'public.exchange_rates'), null, 'the rule for a used rate looks at every table that names one');
select is(pg_temp.unknown_to('app.forbid_used_account_redenomination', 'public.financial_accounts'), null, 'the rule for a used account looks at every table that names one');

-- RECORDING.
set local role authenticated;
select pg_temp.sign_in('a5');
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance) values
  (pg_temp.id('f1'),pg_temp.id('1'),'cash','Office cash','EGP',1000), (pg_temp.id('f3'),pg_temp.id('1'),'cash','Riyal box','SAR',0);
insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at, source_note) values
  (pg_temp.id('92'),pg_temp.id('1'),'EGP','SAR',0.0685,now() - interval '1 hour','Bank sheet');
select public.record_supplier_payment(pg_temp.id('e1'), 100, 'EGP', 'cash');
select is(pg_temp.day('EGP'), 'Cairo 0 100 0 -100 1', 'before any expense the day reads as it always did');
select is(pg_temp.spend('71', 'office', '250.50', p_account => 'f1', p_to => 'Paper shop'), 'done', 'an expense is paid from the cash box');
select is(pg_temp.balance('Office cash'), '0 250.5 749.5', 'and the box holds that much less');
select is((select kind || ' ' || party_name || ' ' || trim_scale(account_amount) || ' ' || trim_scale(balance)
  from app.financial_account_movements(pg_temp.id('f1')) where line_no = 1), 'office_expense Paper shop -250.5 749.5', 'the account names who was paid');
select matches(pg_temp.says(format('update public.financial_accounts set currency_code = ''USD'' where id = %L', pg_temp.id('f1'))),
  'is fixed once money has moved', 'an expense alone already fixes the currency of its account');
select matches(pg_temp.spend('72', 'office', '10', p_account => 'f3'), 'cross-currency posting refused', 'pounds do not leave the riyal box without a rate');
select is(pg_temp.spend('72', 'utilities', '100', p_account => 'f3', p_rate => '92'), 'done', 'with a recorded rate they do');
select is((select trim_scale(account_amount) || ' ' || account_currency_code from public.expenses where id = pg_temp.id('72')), '6.85 SAR', 'and the row keeps what left the box');
select matches(pg_temp.says(format('update public.exchange_rates set rate = 0.5 where id = %L', pg_temp.id('92'))),
  'is cited by recorded money', 'the rate it was paid at is not rewritten afterwards');
select is((select trim_scale(rate) from public.exchange_rates where id = pg_temp.id('92')), 0.0685, 'and still says what it said');
select is(pg_temp.spend('73', 'bank_fees', '40', p_branch => null), 'done', 'an expense of the whole company needs no branch and no account');
select is(pg_temp.spend('74', 'transportation', '30', 'SAR'), 'done', 'an expense may be in another currency');
select is(pg_temp.day('EGP'), 'Cairo 0 100 350.5 -450.5 3 | - 0 0 40 -40 1', 'the day takes them off, each under its own branch');
select is(pg_temp.day('SAR'), 'Cairo 0 0 30 -30 1', 'and never mixes currencies');
select is((select created_by from public.expenses where id = pg_temp.id('71')), pg_temp.id('15'), 'the row names who typed it');

-- WHAT IS REFUSED.
select matches(pg_temp.spend('75', 'salaries', '10'), 'not an active value', 'a salary is not an office expense');
select matches(pg_temp.spend('75', 'supplier_cost', '10'), 'not an active value', 'nor is a supplier''s cost');
select matches(pg_temp.spend('75', 'office', '0'), 'expenses_amount_positive_check', 'nothing is not an expense');
select matches(pg_temp.spend('75', 'office', '-5'), 'violates check', 'nor is less than nothing');
select matches(pg_temp.spend('75', 'office', 'NaN'), 'expenses_amount_positive_check', 'nor is no number at all');
select matches(pg_temp.spend('75', 'office', '10', p_at => now() + interval '2 days'), 'after today', 'an expense is not dated ahead');
select matches(pg_temp.spend('75', 'office', '10', p_branch => 'b2'), 'expenses_branch_id_fkey', 'another company''s branch is refused');
select matches(pg_temp.spend('75', 'office', '10', p_account => 'f9'), 'expenses_account_amount_needs_currency_check', 'and so is its account');
select matches(pg_temp.spend('75', 'office', '10', p_branch => null, p_tenant => '2'), '^this money is not in your tenant$', 'and so is writing into that company');
select matches(pg_temp.says(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, cancel_reason, cancelled_at)
  values (%L, ''office'', 1, ''EGP'', ''x'', now())', pg_temp.id('1'))), 'starts uncancelled', 'an expense is not born cancelled');
insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, created_by, paid_at)
values (pg_temp.id('76'), pg_temp.id('1'), 'other', 5, 'EGP', pg_temp.id('11'), now() - interval '40 days');
select is((select created_by from public.expenses where id = pg_temp.id('76')), pg_temp.id('15'), 'nobody writes one in another person''s name');
select is(pg_temp.try(format('update public.expenses set amount = 1 where id = %L', pg_temp.id('71'))), '42501', 'an amount is never rewritten');
select is(pg_temp.try(format('delete from public.expenses where id = %L', pg_temp.id('71'))), '42501', 'and no expense is deleted');

-- A SWITCHED-OFF BOX, AND A COMPANY WHOSE SUBSCRIPTION ENDED.
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, is_active) values
  (pg_temp.id('f4'),pg_temp.id('1'),'cash','Closed box','EGP',false);
select matches(pg_temp.spend('75', 'office', '10', p_account => 'f4'), 'switched off', 'no expense leaves a box that is switched off');
reset role;
update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = pg_temp.id('1');
set local role authenticated;
select matches(pg_temp.spend('75', 'office', '10'), 'does not permit writes', 'a company whose subscription is suspended records none');
reset role;
update public.subscriptions set subscription_status_code = 'active' where tenant_id = pg_temp.id('1');
set local role authenticated;

-- CANCELLING AND MOVING.
select is(pg_temp.try(format('update public.expenses set cancel_reason = ''  '' where id = %L', pg_temp.id('71'))), '23514', 'a cancel says why');
select is(pg_temp.try(format('update public.expenses set financial_account_id = %L where id = %L', pg_temp.id('f1'), pg_temp.id('73'))), 'done', 'an expense with no account is given one later');
select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Typed twice'' where id = %L', pg_temp.id('71'))), 'done', 'an expense is cancelled');
select is(pg_temp.balance('Office cash'), '0 40 960', 'the box has that money back and the moved expense out');
select is(pg_temp.day('EGP'), 'Cairo 0 100 100 -200 2 | - 0 0 40 -40 1', 'and the day no longer counts it');
select is((select cancel_reason || ' ' || (cancelled_by = pg_temp.id('15'))::text || ' ' || trim_scale(amount) from public.expenses where id = pg_temp.id('71')),
  'Typed twice true 250.5', 'the row stays, with who cancelled it and why');
select matches(pg_temp.says(format('update public.expenses set cancel_reason = ''Again'' where id = %L', pg_temp.id('71'))), 'never changes again', 'a cancelled expense never changes again');

-- THE STEP OF THE CURRENCY: no amount that the paper shows as nothing, or as another one.
select is((select array_agg(pg_temp.spend('7c', 'office', a, c) ~ 'more decimals than its currency' order by a, c) from (values ('0.001', 'EGP'), ('10.005', 'SAR'), ('7.5', 'JPY'), ('1.2345', 'KWD')) v(a, c)),
  array_fill(true, array[4]), 'an amount finer than its currency is refused');
select is((select count(*)::int from public.expenses where id = pg_temp.id('7c')), 0, 'and nothing of it is kept');
select is(pg_temp.spend('7c', 'office', '1.234', 'KWD'), 'done', 'a currency with three decimals takes three');

-- WHO.
select pg_temp.sign_in('a2');
select is(pg_temp.try(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code) values (%L, ''office'', 1, ''EGP'')', pg_temp.id('1'))), '42501', 'an employee records none');
select is((select string_agg(distinct regexp_replace(pg_temp.spend('75', 'office', '10', p_account => a), '^permission denied.*', 'denied'), ' | ') from unnest(array['f1', 'f3', 'f4', 'f8']) a), 'denied',
  'and learns nothing about an account: in pounds, in riyals, switched off or not there');
select pg_temp.try(format('update public.expenses set cancel_reason = ''Mine'' where id = %L', pg_temp.id('72')));
select is((select count(*)::int from public.expenses), 0, 'an employee sees none');
select is(pg_temp.try('select * from public.daily_cash_summary()'), '42501', 'nor the cash of the day');
select pg_temp.sign_in('a4');
select is((select count(*)::int from public.expenses), 0, 'nor does the rival owner');
select is(pg_temp.spend('7b', 'office', '8', p_branch => 'b2', p_tenant => '2'), 'done', 'who records one in their own company');
select is(pg_temp.day('EGP'), 'Rival 0 0 8 -8 1', 'and finds it alone in their own day');
select pg_temp.sign_in('a5');
select is(pg_temp.day('EGP'), 'Cairo 0 100 100 -200 2 | - 0 0 40 -40 1', 'the first company''s day is what it was');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id('a5'), 'aal', 'aal1')::text, true);
select is((select count(*)::int from public.expenses), 0, 'nor does the finance manager before the second step of signing in');
select pg_temp.sign_in('a5');
select is((select count(*)::int from app.financial_account_movements() where source_id = pg_temp.id('7b')), 0, 'and its lists do not hold it');
reset role;
select is((select cancelled_at from public.expenses where id = pg_temp.id('72')), null, 'the employee''s try at cancelling changed nothing');
select is((select string_agg(event_type_code || ' ' || n, ', ' order by event_type_code) from (select event_type_code, count(*) n from public.events
  where tenant_id = pg_temp.id('1') and entity_type = 'expense' group by 1) e), 'expense_cancelled 1, expense_recorded 6, money_account_changed 1',
  'each expense, the cancel and the move left one trace');

-- The row rule holds the company by itself too, without the guard that answers first above.
alter table public.expenses disable trigger expenses_guard_money_account_posting;
set local role authenticated;
select pg_temp.sign_in('a5');
select matches(pg_temp.spend('75', 'office', '10', p_branch => null, p_tenant => '2'), 'row-level security', 'the row rule alone keeps another company closed');

select * from finish();
rollback;
