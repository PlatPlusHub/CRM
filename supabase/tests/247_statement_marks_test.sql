-- Matching: which money was already seen on the statement of its account (20261228130000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
-- permission. A rival company has one owner, `riv`, with one account and one branch of its own. Two people marking the same
-- line at the same moment is proven outside this file (one transaction cannot race itself): see the contract's evidence.
create extension if not exists pgtap with schema extensions;

begin;
select plan(93);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24700000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q247.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q247 Travel','q247-travel','active','EGP'), (pg_temp.id('2'),'Q247 Rival','q247-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q247-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q247-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q247.test', true, pg_temp.id('a' || n)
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
create function pg_temp.sign_in(p text, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', p_aal)::text, true) $$;
create temp table kept (k text primary key, v uuid);
grant all on kept to authenticated;
-- One account's line: in, out, balance, what the statement should say, lines not seen yet.
create function pg_temp.box(p_name text) returns text language sql as $$
  select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || trim_scale(balance) || ' / ' || trim_scale(statement_balance) || ' ' || unseen
  from public.financial_account_balances() where name = p_name $$;
-- A line as a page would have read it just now, past the row rules; the second argument is what that page had wrong.
create function pg_temp.line(p_line text, p_wrong jsonb default '{}') returns jsonb language sql security definer as $$
  select jsonb_build_object('id', x.id, 'version', app.money_line_version(x.kind, coalesce((p_wrong ->> 'amount')::numeric, x.amount),
    coalesce(((p_wrong ->> 'date') || ' 12:00+02')::timestamptz, x.at), case when p_wrong ? 'seen' then (p_wrong ->> 'seen')::date else x.statement_date end))
  from (select payment_direction_code as kind, id, case payment_direction_code when 'customer_payment' then 1 else -1 end * account_amount as amount, paid_at as at, statement_date from public.payments
    union all select payment_direction_code, id, case payment_direction_code when 'supplier_refund' then 1 else -1 end * account_amount, coalesce(completed_at, requested_at), statement_date from public.refunds
    union all select 'office_expense', id, -account_amount, paid_at, statement_date from public.expenses) x
  where x.id = coalesce((select v from kept where k = p_line), pg_temp.id(p_line)) $$;
create function pg_temp.send(p_account text, p_lines jsonb, p_date date default current_date) returns text language sql as $$
  select pg_temp.says(format('select public.mark_statement_lines(%L, %L, %L)', pg_temp.id(p_account), p_lines, p_date)) $$;
create function pg_temp.mark(p_account text, p_lines text[], p_date date default current_date) returns text language sql as $$
  select pg_temp.send(p_account, (select jsonb_agg(pg_temp.line(l)) from unnest(p_lines) l), p_date) $$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Africa/Cairo')::date $$;
create function pg_temp.seen(p_line text) returns date language sql security definer as $$
  select statement_date from (select id, statement_date from public.payments union all select id, statement_date from public.refunds
    union all select id, statement_date from public.expenses) x where id = coalesce((select v from kept where k = p_line), pg_temp.id(p_line)) $$;

-- DOORS.
select ok(not has_function_privilege('anon', 'public.mark_statement_lines(uuid, jsonb, date)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.financial_account_balances()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.financial_account_movements(uuid, date, date, boolean)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
select ok(not has_column_privilege('authenticated', 'public.' || t, 'statement_date', 'UPDATE'), t || ' are marked through the function only') from unnest(array['payments', 'refunds', 'expenses']) t;
-- Everything else that was open to a direct write stays open: only the mark is new, and only the mark is closed.
select is((select string_agg(c.relname || '.' || a.attname, ', ' order by 1) from pg_attribute a join pg_class c on c.oid = a.attrelid
  where a.attrelid in ('public.payments'::regclass, 'public.refunds'::regclass) and a.attnum > 0 and not a.attisdropped and not has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')),
  'payments.statement_date, refunds.statement_date', 'and no other column of a payment or a refund closed with it');

-- THE MONEY. Cash box: 1000 at the start, 100 and 200 to a hotel, 50 for paper, 30 given back to a buyer.
set local role authenticated;
select pg_temp.sign_in('a5');
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance) values
  (pg_temp.id('f1'),pg_temp.id('1'),'cash','Office cash','EGP',1000), (pg_temp.id('f2'),pg_temp.id('1'),'cash','Second box','EGP',0);
insert into kept values ('p1', public.record_supplier_payment(pg_temp.id('e1'), 100, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f1')));
insert into kept values ('p2', public.record_supplier_payment(pg_temp.id('e1'), 200, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f1')));
insert into kept values ('p3', public.record_supplier_payment(pg_temp.id('e1'), 7, 'EGP', 'cash'));
insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, paid_to) values
  (pg_temp.id('71'),pg_temp.id('1'),'office',50,'EGP',pg_temp.id('f1'),'Paper shop'), (pg_temp.id('72'),pg_temp.id('1'),'office',9,'EGP',pg_temp.id('f1'),'Wrong one');
update public.expenses set cancel_reason = 'Typed twice' where id = pg_temp.id('72');
insert into kept values ('r1', public.record_refund(pg_temp.id('d1'), 30, 'EGP', 'other')), ('r2', public.record_refund(pg_temp.id('d1'), 5, 'EGP', 'other'));
select public.advance_refund(v, 'approved') from kept where k = 'r1';
select public.advance_refund((select v from kept where k = 'r1'), 'completed', null, pg_temp.id('f1'));
select is(pg_temp.box('Office cash'), '0 380 620 / 1000 4', 'before any mark: 620 in the box, the statement still says 1000, four lines not seen');
create temp table was as select * from public.daily_cash_summary();

-- MARKING.
select is(pg_temp.mark('f1', '{p1,71,r1}', pg_temp.today() - 1), 'done', 'a payment, an expense and a refund are marked in one step');
select is(pg_temp.box('Office cash'), '0 380 620 / 820 1', 'the balance is the same; the statement should say 820; one line is left');
select is((select string_agg(coalesce(party_name, '-') || ' ' || trim_scale(account_amount) || ' ' || coalesce(balance::text, '-'), '; ')
  from app.financial_account_movements(pg_temp.id('f1'), null, null, true)), 'Hotel in Makkah -200 -', 'the list of lines not seen holds that one, with no balance and no opening line');
select is((select count(statement_date)::int || ' of ' || count(*) from app.financial_account_movements(pg_temp.id('f1'))), '3 of 5', 'the month still shows every line, three with their date');
select is((select count(*)::int from (select * from was except select * from public.daily_cash_summary()) d), 0, 'the day''s cash did not move');

-- ALL OR NONE.
select matches(pg_temp.mark('f1', '{p2,p1}'), 'changed since you opened', 'a line someone else already marked stops the whole step');
select is(pg_temp.seen('p2'), null, 'and the other line of that step stays unmarked');
select matches(pg_temp.mark('f1', '{p3}'), 'changed since you opened', 'money of no account is not a line of this one');
select matches(pg_temp.mark('f2', '{p2}'), 'changed since you opened', 'nor is money of the other box');
select is(array[pg_temp.mark('f2', '{r1}', null) ~ 'changed since', pg_temp.mark('f2', '{71}', null) ~ 'changed since'], array[true, true], 'and a refund or an expense keeps its mark when the other box asks');
select is(array[pg_temp.mark('f1', '{r1}') ~ 'changed since', pg_temp.mark('f1', '{71}') ~ 'changed since'], array[true, true], 'nor is either marked a second time');
select matches(pg_temp.mark('f1', '{72}'), 'never changes again', 'a cancelled expense is on no statement');
select matches(pg_temp.mark('f1', '{p2}', pg_temp.today() + 1), 'after today', 'a statement is not dated ahead');
select is(array[pg_temp.send('f1', '[]'), pg_temp.send('f1', null), pg_temp.send('f1', '{}')], array_fill('choose at least one line'::text, array[3]), 'an empty choice is refused');
-- What the page showed is no longer so: the line is not marked behind the person's back.
select is((select array_agg(pg_temp.send('f1', jsonb_build_array(pg_temp.line(l, w::jsonb)), d) ~ 'changed since you opened') from (values
    ('p2', '{"amount": -201}', current_date), ('p2', '{"amount": 200}', current_date), ('p2', '{"date": "2020-01-01"}', current_date), ('p1', '{"seen": null}', current_date),
    ('r1', '{"amount": -31}', null), ('r1', '{"date": "2020-01-01"}', null), ('r1', '{"seen": "2020-01-01"}', null),
    ('71', '{"amount": -51}', null), ('71', '{"date": "2020-01-01"}', null), ('71', '{"seen": "2020-01-01"}', null), ('p1', '{"seen": "2020-01-01"}', null)) v(l, w, d)),
  array_fill(true, array[11]), 'a line whose signed amount, direction, day or mark is not what the page showed is refused, whichever kind it is');
select matches(pg_temp.send('f1', jsonb_build_array(pg_temp.line('p2'), pg_temp.line('p2'))), 'changed since you opened', 'nor is one line sent twice counted as two');
select is((select array_agg(pg_temp.send('f1', jsonb_build_array(jsonb_build_object('id', (select v from kept where k = 'p2')) || w)) ~ 'changed since you opened') from (values
    ('{}'::jsonb), ('{"version": null}'), ('{"version": ""}'), ('{"version": "00000000000000000000000000000000"}'), ('{"amount": -200, "seen": null}')) v(w)),
  array_fill(true, array[5]), 'a line sent without its version, or with one that was never its own, is refused');
select is(array[pg_temp.seen('p2'), pg_temp.seen('p1'), pg_temp.seen('r1'), pg_temp.seen('71')], array[null, pg_temp.today() - 1, pg_temp.today() - 1, pg_temp.today() - 1], 'and none of that moved a mark');
select matches(pg_temp.mark('f9', '{p2}'), 'not in your tenant', 'another company''s account is refused');
select matches(pg_temp.mark('f1', '{p2}', null), 'changed since you opened', 'a mark that is not there cannot be taken off');

-- FROZEN WHILE MARKED.
select matches(pg_temp.says(format('update public.payments set amount = 1 where id = %L', (select v from kept where k = 'p1'))), 'take the mark off first', 'a marked payment keeps its amount');
select matches(pg_temp.says(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f2'), (select v from kept where k = 'p1'))), 'take the mark off first', 'and its account');
select matches(pg_temp.says(format('update public.payments set paid_at = paid_at - interval ''9 days'' where id = %L', (select v from kept where k = 'p1'))), 'take the mark off first', 'and its day');
select matches(pg_temp.says(format('update public.refunds set financial_account_id = %L where id = %L', pg_temp.id('f2'), (select v from kept where k = 'r1'))), 'take the mark off first', 'so does a refund');
select matches(pg_temp.says(format('update public.expenses set cancel_reason = ''Wrong'' where id = %L', pg_temp.id('71'))), 'take the mark off first', 'a marked expense is not cancelled');
select is(pg_temp.says(format('update public.payments set reference_number = ''INV-9'' where id = %L', (select v from kept where k = 'p1'))), 'done', 'a note on it may still change');
select is(pg_temp.mark('f1', '{71}', null), 'done', 'the mark is taken off');
select is(pg_temp.says(format('update public.expenses set cancel_reason = ''Wrong'' where id = %L', pg_temp.id('71'))), 'done', 'then the expense is cancelled');
select is(pg_temp.box('Office cash'), '0 330 670 / 870 1', 'and both balances give its money back');
select pg_temp.says(format('update public.financial_accounts set is_active = false where id = %L', pg_temp.id('f1')));
select is(pg_temp.mark('f1', '{p2}'), 'done', 'a switched-off box can still be compared with its last statement');
select is(pg_temp.box('Office cash'), '0 330 670 / 670 0', 'and with every line seen both balances agree');
select is(pg_temp.mark('f1', '{p2}', null), 'done', 'that mark is taken off again');
select pg_temp.says(format('update public.financial_accounts set is_active = true where id = %L', pg_temp.id('f1')));

insert into kept values ('p4', public.record_supplier_payment(pg_temp.id('e1'), 8, 'EGP', 'cash', p_paid_at => now() - interval '40 days', p_financial_account_id => pg_temp.id('f2')));
select is((select string_agg(trim_scale(account_amount)::text, ' ') from app.financial_account_movements(pg_temp.id('f2'), null, null, true)), '-8', 'a line of an earlier month waits on the list until it is seen');

-- PAST THE FUNCTION. Nobody signed in writes a mark directly, finance neither.
select is(array[pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2'))),
    pg_temp.try(format('update public.refunds set statement_date = null where id = %L', (select v from kept where k = 'r1')))], array['42501', '42501'], 'the finance manager marks through the function only');
-- The rule of the row still holds alone, for any writer that has the column.
reset role;
select matches(pg_temp.says(format('update public.payments set statement_date = %L where id = %L', pg_temp.today() + 3, (select v from kept where k = 'p2'))), 'after today', 'a direct update meets the same rule');
select matches(pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p3'))), 'no account cannot be', 'and money with no account is refused there too');
select matches(pg_temp.says(format('update public.refunds set statement_date = current_date where id = %L', (select v from kept where k = 'r2'))), 'no account cannot be', 'and a refund still waiting');
select pg_temp.sign_in('a2');
select is(pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2'))), '42501', 'and it asks for the key of payments itself');
select pg_temp.sign_in('a5');
set local role authenticated;
select matches(pg_temp.says(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, financial_account_id, statement_date)
  values (%L, ''office'', 1, ''EGP'', %L, current_date)', pg_temp.id('1'), pg_temp.id('f1'))), 'starts without a statement mark', 'nothing is born marked');

-- WHO. The employee really sees the money of its own booking, so only the rule stands between it and the mark.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, booking_status_code, title, booking_reference)
values (pg_temp.id('b7'), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), pg_temp.id('d1'), pg_temp.id('12'), 'confirmed', 'Own trip', 'Q247-1');
insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
values (pg_temp.id('b8'), pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), pg_temp.id('b7'), 3, 'EGP', 'cash', pg_temp.id('f2'), now(), pg_temp.id('11'));
insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, refund_reason_code, amount, currency_code, refund_status_code, completed_at, financial_account_id)
values (pg_temp.id('b9'), pg_temp.id('1'), 'customer_refund', pg_temp.id('d1'), pg_temp.id('b7'), 'other', 2, 'EGP', 'completed', now(), pg_temp.id('f2'));
-- What each change of a frozen part of this money answers whoever is signed in; nothing of it is kept.
create function pg_temp.edits(p_table text, p_id text) returns text language plpgsql as $$
declare c text; v text; a text := '';
begin
  for c, v in select * from (values ('tenant_id', null), ('tenant_id', pg_temp.id('2')::text), ('financial_account_id', null), ('financial_account_id', pg_temp.id('f1')::text), ('exchange_rate_id', pg_temp.id('99')::text),
      ('account_currency_code', 'SAR'), ('account_amount', '1'), ('amount', '9'), ('currency_code', 'SAR'), ('payment_direction_code', 'customer_payment'),
      (case p_table when 'payments' then 'paid_at' else 'completed_at' end, '2020-01-01'), (case p_table when 'payments' then 'reference_number' else 'refund_status_code' end, 'requested')) x loop
    begin
      execute format('update public.%I set %I = %L where id = %L', p_table, c, v, pg_temp.id(p_id));
      raise exception 'passed' using errcode = 'P0099';
    exception when others then a := a || c || ': ' || sqlstate || ' ' || sqlerrm || E'\n';
    end;
  end loop;
  return a;
end $$;
set local role authenticated;
select pg_temp.sign_in('a2');
select is((select count(*)::int from public.payments where id = pg_temp.id('b8')) + (select count(*)::int from public.refunds where id = pg_temp.id('b9')), 2, 'an employee sees the money of their own booking');
create temp table edits as select t, pg_temp.edits(t, i) as unmarked from (values ('payments', 'b8'), ('refunds', 'b9')) v(t, i);
select matches((select unmarked from edits where t = 'payments'), '^tenant_id: 42501 permission denied.*reference_number: P0099 passed', 'who may write a note on it and nothing else');
select is(pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))), '42501', 'and cannot mark it');
create temp table refusal as select pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))) as unmarked;
select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date)', pg_temp.id('f1'), jsonb_build_array(pg_temp.line('p1')))), '42501', 'nor learn from the refusal whether a line is marked');
select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date)', pg_temp.id('f1'), jsonb_build_array(pg_temp.line('p2')))), '42501', 'an employee marks nothing');
select pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2')));
select pg_temp.try(format('update public.payments set statement_date = null where id = %L', (select v from kept where k = 'p1')));
select pg_temp.sign_in('a4');
select matches(pg_temp.mark('f1', '{p2}'), 'not in your tenant', 'the rival owner marks nothing here');
select matches(pg_temp.mark('f9', '{p2}'), 'changed since you opened', 'not even through an account of their own');
reset role;
select is(array[pg_temp.seen('p2'), pg_temp.seen('p1')], array[null, pg_temp.today() - 1], 'neither try changed a mark');
select is((select string_agg(entity_type || ' ' || n, ', ' order by entity_type) from (select entity_type, count(*) n from public.events
  where tenant_id = pg_temp.id('1') and event_type_code = 'statement_mark_changed' group by 1) e), 'expense 2, payment 3, refund 1', 'each mark set or taken off left one trace');
select is((select payload -> 'previous' ->> 'statement_date' || ' ' || coalesce(payload -> 'current' ->> 'statement_date', '-') from public.events
  where entity_id = pg_temp.id('71') and event_type_code = 'statement_mark_changed' and payload -> 'current' ->> 'statement_date' is null), (pg_temp.today() - 1) || ' -', 'with the date before and after');

-- WHO READS IT. The employee still opens the money of the own booking; the box it went through, its mark and their trace are finance's.
select set_config('request.jwt.claims', '', true);
update public.payments set statement_date = current_date where id = pg_temp.id('b8');
update public.refunds set statement_date = current_date where id = pg_temp.id('b9');
set local role authenticated;
select pg_temp.sign_in('a2');
select is(pg_temp.edits(t, i), (select unmarked from edits e where e.t = v.t), 'no change of ' || t || ' answers otherwise once they are marked') from (values ('payments', 'b8'), ('refunds', 'b9')) v(t, i);
select is(pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))), (select unmarked from refusal), 'the refusal is the same words before and after the mark');
select is((select trim_scale(amount) || ' ' || currency_code from public.payments where id = pg_temp.id('b8')), '3 EGP', 'an employee reads the amount of that payment');
select is((select string_agg(pg_temp.try(format('select %I from public.%I', c, t)), ' ') from unnest(array['financial_account_id', 'exchange_rate_id', 'account_currency_code',
    'account_amount', 'statement_date']) c, unnest(array['payments', 'refunds']) t where t = 'refunds' or c = 'statement_date'), repeat('42501 ', 5) || '42501', 'but not its mark, nor the account of a refund');
select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))), 0, 'nor through the reader');
select is((select count(*)::int from public.events where entity_id = pg_temp.id('b8') and event_type_code = 'statement_mark_changed'), 0, 'nor in the trace');
select pg_temp.sign_in('a5');
select is((select account_name || ' ' || trim_scale(account_amount) || ' ' || account_currency_code || ' ' || statement_date from public.money_posting('payment', pg_temp.id('b8'))),
  'Second box 3 EGP ' || current_date, 'the finance manager reads the account and the mark of a payment');
select pg_temp.sign_in('a5', 'aal1');
select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))), 0, 'and nothing before the second step of signing in');
select pg_temp.sign_in('a5');
select is((select account_name || ' ' || trim_scale(account_amount) from public.money_posting('refund', (select v from kept where k = 'r1'))), 'Office cash 30', 'and of a refund');
select is((select count(*)::int from public.money_posting('refund', pg_temp.id('b8'))) + (select count(*)::int from public.money_posting('payment', (select v from kept where k = 'r1')))
  + (select count(*)::int from public.money_posting('expense', pg_temp.id('71'))), 0, 'each asked for by its own kind');
select pg_temp.sign_in('a4');
select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))) + (select count(*)::int from public.money_posting('refund', (select v from kept where k = 'r1'))), 0,
  'the rival owner reads neither');
select pg_temp.sign_in('a1');
select is((select count(*)::int from public.events where entity_id = pg_temp.id('b8') and event_type_code = 'statement_mark_changed'), 1, 'the CEO reads the trace of the mark');
create function pg_temp.traces() returns text language sql as $$
  select count(*) filter (where entity_type = 'expense') || ' ' || count(*) filter (where entity_type = 'financial_account') || ' '
    || count(*) filter (where event_type_code = 'statement_mark_changed') || ' ' || (count(*) filter (where entity_type = 'refund' and event_type_code <> 'statement_mark_changed') > 0)
  from public.events $$;
select matches(pg_temp.traces(), '^[1-9]\d* [1-9]\d* [1-9]\d* true$', 'and those of expenses and accounts');
select pg_temp.sign_in('a5');
select matches(pg_temp.traces(), '^[1-9]\d* [1-9]\d* [1-9]\d* true$', 'the finance manager reads them as well');
select pg_temp.sign_in('a5', 'aal1');
select matches(pg_temp.traces(), '^0 0 0 (true|false)$', 'and none of them before the second step of signing in');
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select pg_temp.id('1'), pg_temp.id(u), p.id, 'deny', 'Q247 fixture' from public.permissions p, (values ('11', 'VIEW_FINANCIAL_DOCUMENTS'), ('15', 'RECORD_REFUND')) d(u, k) where p.key = d.k;
set local role authenticated;
select pg_temp.sign_in('a1');
select matches(pg_temp.traces(), '^0 0 0 (true|false)$', 'without the key to financial documents none of them');
select cmp_ok((select count(*)::int from public.events), '>', 0, 'while the rest of the log stays');

-- A MARK IS NO CHANGE OF THE REFUND: whoever records payments ticks it, and changes nothing else of it.
select pg_temp.sign_in('a5');
select is(pg_temp.mark('f1', '{r1}', null), 'done', 'without the key to refunds its mark comes off');
select is(pg_temp.mark('f1', '{r1}'), 'done', 'and goes on');
select is(pg_temp.mark('f1', '{r1}', null), 'done', 'and off again');
reset role;
select is(pg_temp.try(format('update public.refunds set statement_date = current_date, requested_at = requested_at - interval ''1 day'' where id = %L', (select v from kept where k = 'r1'))), '42501', 'but nothing else moves with it');
select is(pg_temp.try(format('update public.refunds set financial_account_id = null where id = %L', (select v from kept where k = 'r1'))), '42501', 'nor alone');

-- THE LIST AND THE MARK SPEAK OF THE SAME LINE, to the last of four decimals, and one save takes no more than the list gives.
set local role authenticated;
insert into kept values ('p5', public.record_supplier_payment(pg_temp.id('e1'), 900719925474.0993, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f2')));
create function pg_temp.shown() returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('id', l ->> 'source_id', 'version', l ->> 'line_version')) from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l $$;
select is(pg_temp.send('f2', pg_temp.shown() || '[]'), 'done', 'every line of the list is marked by what the list gave with it');
select is(array[pg_temp.seen('p4'), pg_temp.seen('p5')], array[current_date, current_date], 'the largest and the oldest too');
reset role;
insert into public.payments (tenant_id, payment_direction_code, supplier_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
select pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), 1, 'EGP', 'cash', pg_temp.id('f2'), now(), pg_temp.id('11') from generate_series(1, 501);
set local role authenticated;
select is((select count(*)::int from app.financial_account_movements(pg_temp.id('f2'), null, null, true)), 501, 'of 501 lines not seen yet');
select is(jsonb_array_length(public.financial_account_movements(pg_temp.id('f2'), null, null, true)), 500, 'the list gives 500, the most one save marks');
reset role;

-- THE VERSION is the same in every session, and a line whose amount in the account nobody knows has none (older rows may be so).
create temp table versions as select app.money_line_version('office_expense', -5.10, '2026-12-05 23:30+02', '2026-12-06') as iso;
select set_config('DateStyle', 'SQL, DMY', true);
select is(app.money_line_version('office_expense', -5.1, '2026-12-05 23:30+02'::timestamptz, make_date(2026, 12, 6)), (select iso from versions), 'another way of writing dates gives the same version');
select set_config('DateStyle', 'ISO, MDY', true);
set constraints all immediate;
alter table public.payments disable trigger payments_guard_currency_conversion;
update public.payments set account_amount = null, account_currency_code = null where id = (select v from kept where k = 'p3');
update public.payments set financial_account_id = pg_temp.id('f2'), paid_at = '2020-01-01' where id = (select v from kept where k = 'p3');
alter table public.payments enable trigger payments_guard_currency_conversion;
set local role authenticated;
select matches(pg_temp.mark('f2', '{p3}'), 'changed since you opened', 'a line with no amount in the account is not marked');
select is((select count(l ->> 'line_version')::int from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l), 500, 'and, though the oldest, takes no place from one that can be');
select pg_temp.send('f2', pg_temp.shown());
select is((select string_agg(coalesce(l ->> 'line_version', 'none'), ' ' order by l ->> 'line_version' nulls first) ~ '^none \S+$' from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l), true, 'once there is room it is shown beside the last one');
reset role;

-- ONE ID, SEVERAL KINDS. A payment, a refund and an expense hold one id, one amount and one day: each is still a line of its own.
select set_config('request.jwt.claims', '', true);
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values (pg_temp.id('f3'), pg_temp.id('1'), 'cash', 'Third box', 'EGP');
insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
select pg_temp.id(i), pg_temp.id('1'), d, pg_temp.id('e1'), a, 'EGP', 'cash', pg_temp.id('f3'), now(), pg_temp.id('11')
from (values ('ab', 'supplier_payment', 100), ('ac', 'supplier_payment', 50), ('ad', 'customer_refund', 10), ('ae', 'supplier_payment', 20), ('af', 'supplier_payment', 60)) v(i, d, a);
insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, refund_reason_code, amount, currency_code, refund_status_code, completed_at, financial_account_id)
select pg_temp.id(i), pg_temp.id('1'), d, pg_temp.id('d1'), 'other', a, 'EGP', 'completed', now(), pg_temp.id('f3')
from (values ('ab', 'customer_refund', 100), ('ad', 'customer_refund', 10), ('ae', 'supplier_payment', 20), ('af', 'customer_refund', 60)) v(i, d, a);
insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, paid_to, paid_at)
values (pg_temp.id('ab'), pg_temp.id('1'), 'office', 100, 'EGP', pg_temp.id('f3'), 'Paper shop', now());
-- The lines of the third box as its page gives them: 'kind id', of those not seen yet.
create function pg_temp.left_over() returns text language sql as $$
  select string_agg((l ->> 'kind') || ' ' || right(l ->> 'source_id', 2), ', ' order by l ->> 'kind', l ->> 'source_id') from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f3'), null, null, true)) l $$;
create function pg_temp.pick(p_lines text[]) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('id', l ->> 'source_id', 'version', l ->> 'line_version')) from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f3'), null, null, true)) l
  where (l ->> 'kind') || ' ' || right(l ->> 'source_id', 2) = any (p_lines) $$;
set local role authenticated;
select pg_temp.sign_in('a5');
select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'the third box lists each of them');
create temp table page as select pg_temp.pick('{supplier_payment af,supplier_payment ac}') as ticked;
update public.payments set amount = 55 where id = pg_temp.id('ac');
select matches(pg_temp.send('f3', (select ticked from page)), 'changed since you opened', 'a chosen line that changed stops the step, though a line of another kind has the id of the first');
select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'and nothing is marked in its place');
select is(pg_temp.send('f3', pg_temp.pick('{supplier_payment ab}')), 'done', 'the payment is marked');
select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'and neither the refund nor the expense with its id');
select is(pg_temp.send('f3', pg_temp.pick('{office_expense ab,customer_refund ab,customer_refund ad,customer_refund af,supplier_payment ae,supplier_payment af}')), 'done', 'the others are marked together, past rows whose direction is of no such line');
select is(pg_temp.left_over(), 'supplier_payment ac', 'and only the one not chosen is left');
reset role;

select * from finish();
rollback;
