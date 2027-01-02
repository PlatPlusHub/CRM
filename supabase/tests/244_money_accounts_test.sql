-- Money accounts: which cash box or bank account a payment or a refund moved through (20261228100000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
-- permission. A rival company has one owner, `riv`, with one account and one rate of its own. The company keeps EGP cash that
-- starts with 1000, an empty EGP bank account and an empty SAR cash box. 1 SAR = 14.60 EGP; 1 EGP = 0.0685 SAR.
create extension if not exists pgtap with schema extensions;

begin;
select plan(109);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24400000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q244.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q244 Travel','q244-travel','active','EGP'), (pg_temp.id('2'),'Q244 Rival','q244-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q244-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q244-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q244.test', true, pg_temp.id('a' || n)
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
-- A payment to the supplier through an account; the answer is the account's amount and currency, or the error text.
create function pg_temp.supplier(p_amount text, p_currency text, p_account text, p_rate text default null) returns text language plpgsql as $$
declare v uuid; a text;
begin
  v := public.record_supplier_payment(pg_temp.id('e1'), p_amount::numeric, p_currency, 'cash',
         p_financial_account_id => pg_temp.id(p_account), p_exchange_rate_id => pg_temp.id(p_rate));
  select account_amount || ' ' || account_currency_code into a from public.money_posting('payment', v);
  return a;
exception when others then return sqlerrm; end $$;
-- One balance line: in, out, balance.
create function pg_temp.balance(p_name text) returns text language sql as $$
  select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || coalesce(trim_scale(balance)::text, '-')
  from public.financial_account_balances() where name is not distinct from p_name $$;
create temp table kept (k text primary key, v uuid);
grant all on kept to authenticated;

-- SHAPE AND DOORS.
select ok(not has_function_privilege('anon', 'public.financial_account_balances()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.financial_account_movements(uuid, date, date, boolean)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.advance_refund(uuid, text, text, uuid, uuid, timestamptz)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
select ok(not has_function_privilege('authenticated', 'app.money_movements()', 'EXECUTE'), 'the shared list of movements is not a door of its own');
select is((select count(*)::int from pg_proc where proname in ('record_payment','record_supplier_payment','advance_refund')
  and pronamespace in ('app'::regnamespace,'public'::regnamespace)), 6, 'each money function has one version, not two');

-- ACCOUNTS AND RATES.
set local role authenticated;
select pg_temp.sign_in('a2');
select is(pg_temp.account('f1','cash','Office cash','EGP'), '42501', 'an employee cannot add an account');
select is(pg_temp.rate('91','SAR','EGP','14.60','Bank sell rate'), '42501', 'nor set a rate');
select pg_temp.sign_in('a5');
select is(pg_temp.account('f1','cash','Office cash','EGP','1000'), 'done', 'the finance manager adds the cash box with 1000 in it');
select is(pg_temp.account('f2','bank','Bank','EGP'), 'done', 'and the bank account');
select is(pg_temp.account('f3','cash','Riyal cash','SAR'), 'done', 'and the SAR cash box');
select isnt(pg_temp.account('f4','cash','Theirs','EGP','0','2'), 'done', 'but no account inside another company');
select is(pg_temp.account('f5','bank',' office CASH ','EGP'), '23505', 'nor a second account with the name of the first');
select is(pg_temp.rate('91','SAR','EGP','14.60','Bank sell rate'), 'done', 'the finance manager sets the SAR rate with its source');
select is(pg_temp.rate('92','EGP','SAR','0.0685','Bank buy rate'), 'done', 'and the rate the other way');
select is(pg_temp.rate('93','USD','EGP','50','  '), '23514', 'a blank source is refused');
select is(pg_temp.rate('94','SAR','EGP','15','Tomorrow''s rate','1 day'), 'done', 'a rate that starts tomorrow is set');
reset role;
select is((select count(*)::int from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'financial_account_created'
  and actor_user_id = pg_temp.id('15')), 3, 'each new account leaves a trace with the person who added it');
select is((select payload -> 'current' ->> 'source_note' from public.events where event_type_code = 'exchange_rate_set' and entity_id = pg_temp.id('91')),
  'Bank sell rate', 'the trace of a rate carries its source');

-- CUSTOMER MONEY.
set local role authenticated;
select pg_temp.sign_in('a5');
insert into kept values ('inv', public.create_invoice(pg_temp.id('d1'), 'EGP', 5000));
select public.issue_invoice((select v from kept where k = 'inv'));
insert into kept values ('p1', public.record_payment((select v from kept where k = 'inv'), 2000, 'cash', p_financial_account_id => pg_temp.id('f1')));
select is((select trim_scale(account_amount) || ' ' || account_currency_code from public.money_posting('payment', (select v from kept where k = 'p1'))), '2000 EGP',
  'a customer payment goes into the cash box');
insert into kept values ('p2', public.record_payment((select v from kept where k = 'inv'), 500, 'cash'));
select ok((select financial_account_id is null and account_amount is null from public.money_posting('payment', (select v from kept where k = 'p2'))),
  'a payment that names no account still works, as before');
select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_financial_account_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('f3'))),
  'cross-currency posting refused', 'EGP into the SAR box without a rate is refused');
select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_financial_account_id => %L, p_exchange_rate_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('f3'), pg_temp.id('91'))),
  'exchange rate converts SAR -> EGP', 'and with the rate of the other direction');
select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_exchange_rate_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('91'))),
  'no financial account', 'a rate with no account is refused');
select is((select trim_scale(sum(allocated_amount)) from public.payment_allocations where invoice_id = (select v from kept where k = 'inv')), 2500::numeric,
  'a refused payment leaves nothing on the invoice');

-- SUPPLIER MONEY.
select is(pg_temp.supplier('100','SAR','f2','91'), '1460.0000 EGP', '100 SAR paid from the EGP bank takes 1460 EGP at the recorded rate');
select is(pg_temp.supplier('40','SAR','f3'), '40.0000 SAR', 'SAR from the SAR box needs no rate');
select matches(pg_temp.supplier('40','SAR','f3','91'), 'no conversion applies', 'and takes none');
select matches(pg_temp.supplier('40','SAR','f2'), 'cross-currency posting refused', 'SAR from the EGP bank without a rate is refused');
select matches(pg_temp.supplier('40','SAR','f2','99'), 'not in your tenant', 'the rate of another company is refused');
select matches(pg_temp.supplier('40','SAR','f2','94'), 'starts after the money moved', 'a rate that starts after the payment is refused');
select is((select count(*)::int from public.payments where amount = 40 and currency_code = 'SAR'), 1, 'and only the first of these is recorded');
select matches(pg_temp.says('update public.payments set paid_at = now() - interval ''2 days'' where amount = 100 and currency_code = ''SAR'''), 'starts after the money moved',
  'and a payment is not moved to a day before its rate began');
select isnt(pg_temp.supplier('40','EGP','f9'), '40.0000 EGP', 'the account of another company is refused');
select pg_temp.sign_in('a2');
select matches(pg_temp.supplier('40','EGP','f1'), 'permission denied', 'an employee cannot pay a supplier');

-- REFUNDS.
select pg_temp.sign_in('a5');
insert into kept select 'r' || n, public.record_refund(pg_temp.id('d1'), a, 'EGP', 'other') from (values (1,300),(2,33.33),(3,50),(4,70)) v(n, a);
select public.advance_refund(v, 'approved') from kept where k in ('r1','r2','r4');
select matches(pg_temp.says(format('select public.advance_refund(%L, ''approved'', null, %L)', (select v from kept where k = 'r3'), pg_temp.id('f1'))),
  'only a completed refund', 'a refund that is only approved cannot name an account');
select is(pg_temp.try(format('update public.refunds set financial_account_id = %L where id = %L', pg_temp.id('f1'), (select v from kept where k = 'r3'))), '23514',
  'nor by a direct change');
select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'))),
  'cross-currency posting refused', 'an EGP refund from the SAR box without a rate is refused');
select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'), pg_temp.id('91'))),
  'exchange rate converts SAR -> EGP', 'and with the rate of the other direction');
select is((select refund_status_code from public.refunds where id = (select v from kept where k = 'r2')), 'approved', 'and the refund stays approved');
-- A page sends back when the refund it shows was last saved. `now()` stands still in this test, so a page that saw another save sends
-- another moment, down to the microsecond.
select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, null, %L)', (select v from kept where k = 'r1'), pg_temp.id('f1'),
  (select updated_at - interval '1 microsecond' from public.refunds where id = (select v from kept where k = 'r1')))),
  'refund was changed since you opened it', 'a refund changed since its page opened is not paid out');
select matches(pg_temp.says(format('select public.advance_refund(%L, ''cancelled'', null, null, null, %L)', (select v from kept where k = 'r1'),
  (select updated_at + interval '1 microsecond' from public.refunds where id = (select v from kept where k = 'r1')))),
  'refund was changed since you opened it', 'nor moved any other way');
select is((select refund_status_code from public.refunds where id = (select v from kept where k = 'r1')), 'approved', 'and it stays as it was');
select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, null, %L)', (select v from kept where k = 'r1'), pg_temp.id('f1'),
  (select updated_at from public.refunds where id = (select v from kept where k = 'r1')))), 'done',
  'a refund is completed from the cash box by the page that shows it as it is');
select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'), pg_temp.id('92'))), 'done',
  'and one from the SAR box with the rate');
select is((select account_amount || ' ' || account_currency_code from public.money_posting('refund', (select v from kept where k = 'r2'))), '2.2831 SAR',
  '33.33 EGP at 0.0685 is 2.2831 SAR, kept to four decimals');
select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'')', (select v from kept where k = 'r4'))), 'done', 'a refund with no account still completes, as before');

-- A RATE THAT MONEY CITES IS HISTORY.
select is(pg_temp.try(format('update public.exchange_rates set source_note = ''Another source'' where id = %L', pg_temp.id('91'))), '23514', 'the source of a used rate cannot change');
select is(pg_temp.try(format('update public.exchange_rates set rate = 1 where id = %L', pg_temp.id('92'))), '23514', 'nor the rate that only a refund used');

-- THE BALANCES.
select is(pg_temp.balance('Office cash'), '2000 300 2700', 'cash: 1000 at the start, 2000 in, 300 refunded, 2700 now');
select is(pg_temp.balance('Bank'), '0 1460 -1460', 'the bank shows what left it in its own currency');
select is(pg_temp.balance('Riyal cash'), '0 42.2831 -42.2831', 'the SAR box shows SAR');
select is(pg_temp.balance(null), '500 70 -', 'money with no account is one line of its own with no balance; a refund not yet completed is nowhere');
select is((select string_agg(line_no || ' ' || kind || ' ' || coalesce(party_name, '-') || ' ' || trim_scale(balance), '; ' order by line_no)
  from app.financial_account_movements(pg_temp.id('f1'))), '0 opening - 1000; 1 customer_payment Buyer 3000; 2 customer_refund Buyer 2700',
  'the cash box line by line, with the balance after each');
select is((select string_agg(line_no || ' ' || trim_scale(balance), '; ') from app.financial_account_movements(pg_temp.id('f1'), current_date + 2, current_date + 9)), '0 2700',
  'a later period opens with the balance so far');
select is((select trim_scale(rate) || ' ' || trim_scale(amount) || ' ' || currency_code from app.financial_account_movements(pg_temp.id('f2')) where line_no = 1), '14.6 -100 SAR',
  'a converted line shows its own amount, currency and rate');
select is((select count(*)::int from app.financial_account_movements() where balance is null and line_no > 0), 2, 'the money with no account can be listed');
select is(pg_temp.try('select * from app.financial_account_movements(null, current_date, current_date - 1)'), '22023', 'a period that ends before it starts is refused');

-- PUTTING IT RIGHT, AND SWITCHING OFF.
create temp table cash_before as select pg_temp.balance('Office cash') as v;
select is(pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f1'), (select v from kept where k = 'p2'))), 'done',
  'a payment with no account is given one later');
select is(pg_temp.balance('Office cash'), '2500 300 3200', 'and the balance follows');
select is(pg_temp.try(format('update public.financial_accounts set currency_code = ''SAR'' where id = %L', pg_temp.id('f3'))), 'done', 'the same currency again is no change');
select is(pg_temp.try(format('update public.financial_accounts set is_active = false where id = %L', pg_temp.id('f2'))), 'done', 'an account is switched off');
select matches(pg_temp.supplier('5','EGP','f2'), 'switched off', 'it takes no new money');
select public.advance_refund((select v from kept where k = 'r3'), 'approved');
select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L)', (select v from kept where k = 'r3'), pg_temp.id('f2'))), 'switched off',
  'and gives no refund');
select is(pg_temp.balance('Bank'), '0 1460 -1460', 'and its history stays');
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, booking_status_code, title, booking_reference)
values (pg_temp.id('b7'), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), pg_temp.id('d1'), pg_temp.id('12'), 'confirmed', 'Own trip', 'Q244-1');
insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
values (pg_temp.id('b8'), pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), pg_temp.id('b7'), 3, 'EGP', 'cash', null, now(), pg_temp.id('11'));
insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, refund_reason_code, amount, currency_code, refund_status_code)
values (pg_temp.id('be'), pg_temp.id('1'), 'customer_refund', pg_temp.id('d1'), pg_temp.id('b7'), 'other', 2, 'EGP', 'requested');
set local role authenticated;
select pg_temp.sign_in('a2');
select is((select count(*)::int from public.payments where id = pg_temp.id('b8')), 1, 'an employee sees the money of their own booking');
select is(pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f1'), pg_temp.id('b8'))), '42501', 'and cannot put it in an account');
-- Without the key every account answers alike: one in pounds, one in riyals, one that is switched off, one that is not there.
create function pg_temp.answers(p_sql text) returns text language sql as $$
  select string_agg(distinct regexp_replace(pg_temp.says(format(p_sql, a)), '^permission denied.*', 'denied'), ' | ')
  from unnest(array[pg_temp.id('f1'), pg_temp.id('f2'), pg_temp.id('f3'), pg_temp.id('f8')]) a $$;
select is(pg_temp.answers('update public.payments set financial_account_id = %L where id = ' || quote_literal(pg_temp.id('b8'))), 'denied', 'nor learn about the account from the refusal');
select is(pg_temp.answers('insert into public.payments (tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id)
  values (' || quote_literal(pg_temp.id('1')) || ', ''supplier_payment'', ' || quote_literal(pg_temp.id('e1')) || ', ' || quote_literal(pg_temp.id('b7')) || ', 3, ''EGP'', ''cash'', %L)'), 'denied', 'nor from a new payment');
select is((select count(*)::int from public.refunds where id = pg_temp.id('be')), 1, 'the refund of that booking is open to them too');
select is(pg_temp.answers('update public.refunds set financial_account_id = %L where id = ' || quote_literal(pg_temp.id('be'))), 'denied', 'and answers no more');
select pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f3'), (select v from kept where k = 'p1')));
select pg_temp.try(format('update public.refunds set financial_account_id = null, exchange_rate_id = null where id = %L', (select v from kept where k = 'r1')));
select is(pg_temp.try('select * from public.financial_account_balances()'), '42501', 'an employee cannot read the balances');
select is(pg_temp.try(format('select * from app.financial_account_movements(%L)', pg_temp.id('f1'))), '42501', 'nor an account');
-- THE CUSTOMER'S NAME. Fin has the money of every branch, and the customers of Cairo only.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.branches (id, tenant_id, name, slug) values (pg_temp.id('b3'),pg_temp.id('1'),'Alexandria','q244-alexandria');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  (pg_temp.id('d3'),pg_temp.id('1'),'person','Far buyer',pg_temp.id('b3'));
insert into public.payments (id, tenant_id, payment_direction_code, customer_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
values (pg_temp.id('b9'), pg_temp.id('1'), 'customer_payment', pg_temp.id('d3'), 7, 'EGP', 'cash', null, now(), pg_temp.id('11'));
set local role authenticated;
select pg_temp.sign_in('a5');
select is((select count(*)::int from public.customers where id = pg_temp.id('d3')), 0, 'the finance manager cannot open a customer of another branch');
select is((select coalesce(party_name, '-') || ' ' || trim_scale(amount) from app.financial_account_movements() where source_id = pg_temp.id('b9')), '- 7',
  'so the line shows the money and leaves the name out');
select is((select count(*)::int from app.financial_account_movements(pg_temp.id('f1')) where party_name = 'Buyer'), (select count(*)::int from app.financial_account_movements(pg_temp.id('f1')) where kind like 'customer%'),
  'a customer of their own branch is still named');
select pg_temp.sign_in('a1');
select is((select party_name from app.financial_account_movements() where source_id = pg_temp.id('b9')), 'Far buyer', 'someone who sees every branch reads the name');
select pg_temp.sign_in('a4');
select is((select string_agg(name, ',') from public.financial_account_balances()), 'Rival cash', 'the rival owner sees only the rival''s account');
select matches(pg_temp.says(format('select * from app.financial_account_movements(%L)', pg_temp.id('f1'))), 'not in your tenant', 'and cannot open this one');
reset role;
select is((select financial_account_id from public.payments where id = (select v from kept where k = 'p1')), pg_temp.id('f1'), 'the employee''s try at moving a payment changed nothing');
select is((select financial_account_id from public.refunds where id = (select v from kept where k = 'r1')), pg_temp.id('f1'), 'nor did the try at taking a completed refund off its account');
select is((select string_agg(entity_type || ' ' || (payload -> 'previous' ->> case entity_type when 'payment' then 'financial_account_id' else 'is_active' end is null)::text, ', ' order by entity_type)
  from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'money_account_changed'), 'financial_account false, payment true',
  'both later changes left a trace with what was there before, and nothing else did');
select pg_temp.sign_in('a5');
select is(pg_temp.try(format('update public.payments set financial_account_id = null where id = %L', (select v from kept where k = 'p2'))), 'done', 'finance takes a payment off the wrong account');
select is(pg_temp.balance('Office cash'), (select v from cash_before), 'and the balance goes back to what it was before that payment');
reset role;
select is((select count(*)::int from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'money_account_changed' and entity_id = (select v from kept where k = 'p2')
  and payload -> 'previous' ->> 'financial_account_id' = pg_temp.id('f1')::text and payload -> 'current' ->> 'financial_account_id' is null and actor_user_id = pg_temp.id('15')), 1,
  'and the log names the account it left and who did it');

-- THE SAME FORM SENT TWICE, WITH AN ACCOUNT. The account is part of the request.
set local role authenticated;
select pg_temp.sign_in('a5');
insert into kept values ('inv2', public.create_invoice(pg_temp.id('d1'), 'EGP', 100));
select public.issue_invoice((select v from kept where k = 'inv2'));
insert into kept values ('p3', public.record_payment((select v from kept where k = 'inv2'), 20, 'cash', p_idempotency_key => pg_temp.id('e901'), p_financial_account_id => pg_temp.id('f1')));
select is(public.record_payment((select v from kept where k = 'inv2'), 20, 'cash', p_idempotency_key => pg_temp.id('e901'), p_financial_account_id => pg_temp.id('f1')),
  (select v from kept where k = 'p3'), 'the same payment sent again answers with the first');
select is(pg_temp.says(format('select public.record_payment(%L, 20, ''cash'', p_idempotency_key => %L, p_financial_account_id => %L)', (select v from kept where k = 'inv2'), pg_temp.id('e901'), pg_temp.id('f2'))) ~ 'different', true,
  'the same key into another account is refused');
select is(pg_temp.says(format('select public.record_payment(%L, 20, ''cash'', p_idempotency_key => %L)', (select v from kept where k = 'inv2'), pg_temp.id('e901'))) ~ 'different', true,
  'and so is the same key with the account left out');
insert into kept values ('p4', public.record_payment((select v from kept where k = 'inv2'), 30, 'cash', p_idempotency_key => pg_temp.id('e902')));
select is(public.record_payment((select v from kept where k = 'inv2'), 30, 'cash', p_idempotency_key => pg_temp.id('e902')), (select v from kept where k = 'p4'),
  'a payment that names no account is written once too');
select is((select count(*)::int from public.payments where id in (select payment_id from public.payment_allocations where invoice_id = (select v from kept where k = 'inv2'))), 2,
  'five sendings made two payments');

-- A RATE WITH NO TIME starts when it is saved, so the same form sent again can tell its own rate from another.
insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate) values (pg_temp.id('97'), pg_temp.id('1'), 'USD', 'EGP', 50);
select is((select effective_at = created_at from public.exchange_rates where id = pg_temp.id('97')), true, 'a rate sent without a time starts at the moment it is saved');

-- THE LIST AS ONE ANSWER: what the app reads is one state, never two pages of two states.
select is(public.financial_account_movements(pg_temp.id('f1')), (select jsonb_agg(to_jsonb(m) order by m.line_no) from app.financial_account_movements(pg_temp.id('f1')) m),
  'the public reader answers the same lines in the same order, as one list');
select is(public.financial_account_movements(pg_temp.id('f1'), null, null, true) = '[]' or jsonb_typeof(public.financial_account_movements(pg_temp.id('f1'), null, null, true) -> 0) = 'object', true,
  'and a list either way');
select is(public.financial_account_movements(null, current_date + 5, current_date + 6), '[]', 'a period with nothing in it is an empty list, not nothing');

-- AN ACCOUNT THAT ONLY A REFUND USED, and its lines in the order the money moved.
select pg_temp.account('f6', 'cash', 'Refund box', 'EGP');
select public.advance_refund((select v from kept where k = 'r3'), 'completed', null, pg_temp.id('f6'));
select is(pg_temp.try(format('update public.financial_accounts set currency_code = ''SAR'' where id = %L', pg_temp.id('f6'))), '42501', 'one refund alone fixes the currency of its account');
insert into kept values ('p5', public.record_supplier_payment(pg_temp.id('e1'), 5, 'EGP', 'cash', p_paid_at => now() - interval '3 days', p_financial_account_id => pg_temp.id('f6'),
  p_idempotency_key => pg_temp.id('e903')));
select is((select string_agg(line_no || ' ' || kind || ' ' || trim_scale(balance), '; ' order by line_no) from app.financial_account_movements(pg_temp.id('f6'), current_date - 9)),
  '0 opening 0; 1 supplier_payment -5; 2 customer_refund -55', 'the older line comes first, whichever was typed first');
select is(pg_temp.says(format('select public.record_supplier_payment(%L, 5, ''EGP'', ''cash'', p_paid_at => %L, p_financial_account_id => %L, p_idempotency_key => %L)',
  pg_temp.id('e1'), now() - interval '3 days', pg_temp.id('f1'), pg_temp.id('e903'))) ~ 'different', true, 'the same key pays no supplier from another account');
select is(pg_temp.try(format('update public.refunds set financial_account_id = null where id = %L', (select v from kept where k = 'r3'))), 'done', 'finance takes a refund off the wrong account');
reset role;
select is((select count(*)::int from public.events where event_type_code = 'money_account_changed' and entity_type = 'refund' and entity_id = (select v from kept where k = 'r3')
  and payload -> 'previous' ->> 'financial_account_id' = pg_temp.id('f6')::text and actor_user_id = pg_temp.id('15')), 1, 'and that leaves its trace too');

-- MONEY OF ANOTHER COMPANY, money a supplier gives back, and a customer of no branch.
select set_config('request.jwt.claims', '', true);
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  (pg_temp.id('d5'),pg_temp.id('2'),'person','Theirs',pg_temp.id('b2')), (pg_temp.id('d6'),pg_temp.id('1'),'person','No branch',null);
insert into public.payments (id, tenant_id, payment_direction_code, customer_id, amount, currency_code, payment_method_code, paid_at) values
  (pg_temp.id('ba'), pg_temp.id('2'), 'customer_payment', pg_temp.id('d5'), 11, 'EGP', 'cash', now()),
  (pg_temp.id('bb'), pg_temp.id('1'), 'customer_payment', pg_temp.id('d6'), 12, 'EGP', 'cash', now());
insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, supplier_id, amount, currency_code, refund_status_code, refund_reason_code, requested_at, completed_at) values
  (pg_temp.id('bc'), pg_temp.id('2'), 'customer_refund', pg_temp.id('d5'), null, 4, 'EGP', 'completed', 'other', now(), now()),
  (pg_temp.id('bd'), pg_temp.id('1'), 'supplier_refund', null, pg_temp.id('e1'), 6, 'EGP', 'completed', 'other', now(), now());
select is((select branch_id from public.customers where id = pg_temp.id('d6')), null, 'one customer belongs to no branch');
set local role authenticated;
select pg_temp.sign_in('a4');
select is(pg_temp.balance(null), '11 4 -', 'the rival owner counts the rival''s money');
select pg_temp.sign_in('a1');
select is((select count(*)::int from app.financial_account_movements() where source_id in (pg_temp.id('ba'), pg_temp.id('bc'))), 0, 'and it is on nobody else''s list');
select is((select trim_scale(amount) from app.financial_account_movements() where source_id = pg_temp.id('bd')), 6::numeric, 'money a supplier gives back comes in');
select is((select party_name from app.financial_account_movements() where source_id = pg_temp.id('bb')), 'No branch', 'someone who sees every branch reads the name of a customer of none');
reset role;

select set_config('request.jwt.claims', '', true);
select matches(pg_temp.says(format('update public.refunds set completed_at = now() - interval ''2 days'' where id = %L', (select v from kept where k = 'r2'))),
  'starts after the money moved', 'nor is a refund');
-- A caller who names another company learns nothing about its accounts and rates: the answer is the same whether they exist or not.
set local role authenticated;
select pg_temp.sign_in('a5');
create function pg_temp.theirs(p_table text, p_account text, p_rate text) returns text language sql as $$
  select pg_temp.says(format(case p_table
    when 'payments' then 'insert into public.payments (tenant_id, payment_direction_code, supplier_id, payment_method_code, amount, currency_code, financial_account_id, exchange_rate_id) values (%L, ''supplier_payment'', %L, ''cash'', 5, ''SAR'', %L, %L)'
    when 'refunds' then 'insert into public.refunds (tenant_id, payment_direction_code, customer_id, refund_reason_code, amount, currency_code, financial_account_id, exchange_rate_id, refund_status_code) values (%L, ''customer_refund'', %L, ''other'', 5, ''SAR'', %L, %L, ''requested'')'
    else 'insert into public.expenses (tenant_id, expense_category_code, note, amount, currency_code, financial_account_id, exchange_rate_id) values (%L, ''office'', %L, 5, ''SAR'', %L, %L)' end,
    pg_temp.id('2'), pg_temp.id('d1'), pg_temp.id(p_account), pg_temp.id(p_rate))) $$;
select is((select string_agg(distinct pg_temp.theirs(t, a, r), ' | ') from unnest(array['payments', 'refunds', 'expenses']) t, unnest(array['f9', 'ff']) a, unnest(array['99', '98', null]) r),
  'this money is not in your tenant', 'every try at another company''s account or rate gets one answer');
reset role;

-- TWO PEOPLE AT ONCE cannot be shown inside one transaction, so the locks that decide it are pinned here: money holds the
-- account and the rate it reads, a change of either waits for that money, and a refund is completed once.
select is((select string_agg(proname, ' ' order by proname) from pg_proc where pronamespace = 'app'::regnamespace and (
    (proname in ('guard_account_posting', 'guard_money_account_is_open') and (length(prosrc) - length(replace(prosrc, 'for key share', ''))) / length('for key share') = 2)
    or (proname in ('forbid_used_account_redenomination', 'guard_exchange_rate_write', 'advance_refund') and prosrc ~ 'for update'))),
  'advance_refund forbid_used_account_redenomination guard_account_posting guard_exchange_rate_write guard_money_account_is_open', 'each side of an overlap holds the row it reads');
select ok((select min(tgname) filter (where tgfoid = 'app.guard_money_account_is_open'::regproc) < min(tgname) filter (where tgfoid = 'app.guard_payment_currency_conversion'::regproc)
  from pg_trigger where tgrelid = 'public.payments'::regclass), 'and on a payment it is held before the amount is worked out');
select is((select count(*)::int from pg_trigger t join pg_trigger k on k.tgrelid = t.tgrelid and k.tgname < t.tgname
    and k.tgfoid in ('app.guard_refund_integrity'::regproc, 'app.guard_financial_capability'::regproc, 'app.guard_expense_change'::regproc)
  where t.tgfoid = 'app.guard_account_posting'::regproc), 3, 'on a refund and an expense the guards that ask for the key run first');

-- THE STEP OF THE CURRENCY holds for what an account starts with, however it is written. An older finer amount stays until it is changed.
alter table public.financial_accounts disable trigger financial_accounts_guard_amount_step;
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
values (pg_temp.id('fe'), pg_temp.id('1'), 'cash', 'Old box', 'EGP', 5.005);
alter table public.financial_accounts enable trigger financial_accounts_guard_amount_step;
set local role authenticated;
select pg_temp.sign_in('a5');
select is(array[pg_temp.account('fa', 'cash', 'Fine box', 'EGP', '1.005'), pg_temp.account('fa', 'cash', 'Fine box', 'JPY', '-0.5'), pg_temp.account('fa', 'cash', 'Fine box', 'KWD', '1.005')],
  array['23514', '23514', 'done'], 'an account starts with an amount its currency has');
select is(pg_temp.try(format('update public.financial_accounts set opening_balance = opening_balance, name = ''Older box'' where id = %L', pg_temp.id('fe'))), 'done', 'an older one is still renamed');
select is(array[pg_temp.says(format('update public.financial_accounts set opening_balance = 6.005 where id = %L', pg_temp.id('fe'))) ~ 'more decimals',
    pg_temp.says(format('update public.financial_accounts set currency_code = ''JPY'' where id = %L', pg_temp.id('fe'))) ~ 'more decimals'], array[true, true], 'and changed only to an amount its currency has');
reset role;

select * from finish();
rollback;
