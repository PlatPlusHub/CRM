-- F4 feature 27 (SPEC-369): a service sold under the company's smallest profit waits for finance approval.
-- FOUND (at 50d35c9): only a person could raise finance_approval_required; no company rule on price existed.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(43);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- An item's requirement and approval, for example 'true/approved'.
create function pg_temp.gate(p_key text) returns text language sql as $$
  select finance_approval_required || '/' || coalesce(finance_approval_status_code, 'none')
  from public.booking_items where id = current_setting(p_key)::uuid;
$$;
-- A new item on the test booking, its id kept under a key.
create function pg_temp.item(p_key text, p_cost numeric, p_sell numeric) returns void language sql as $$
  select set_config(p_key, app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', p_cost, p_sell)::text, true);
$$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('c2270000-0000-0000-0000-0000000000a1','owner227@example.com'),
  ('c2270000-0000-0000-0000-0000000000a2','emp227@example.com'),
  ('c2270000-0000-0000-0000-0000000000b1','rival227@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2270000-0000-0000-0000-000000000001','Price Travel','price-travel-227','active','EGP'),
  ('c2270000-0000-0000-0000-000000000002','Rival Travel','rival-travel-227','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000002');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2270000-0000-0000-0000-000000000011','c2270000-0000-0000-0000-000000000001','Owner','owner227@example.com',true,'c2270000-0000-0000-0000-0000000000a1'),
  ('c2270000-0000-0000-0000-000000000012','c2270000-0000-0000-0000-000000000001','Emp','emp227@example.com',true,'c2270000-0000-0000-0000-0000000000a2'),
  ('c2270000-0000-0000-0000-000000000021','c2270000-0000-0000-0000-000000000002','Rival','rival227@example.com',true,'c2270000-0000-0000-0000-0000000000b1');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2270000-0000-0000-0000-000000000001'::uuid,'c2270000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000012','employee'),
             ('c2270000-0000-0000-0000-000000000002','c2270000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;
insert into public.branches (id, tenant_id, name, slug) values
  ('c2270000-0000-0000-0000-0000000000e1','c2270000-0000-0000-0000-000000000001','HQ','spec227-hq');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2270000-0000-0000-0000-0000000000f1','c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-0000000000e1','sales','Sales');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000011','c2270000-0000-0000-0000-0000000000e1','c2270000-0000-0000-0000-0000000000f1',true);

select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
select set_config('l.c', app.create_customer('person','Price Customer', p_primary_phone=>'+20100000227')::text, true);
select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Price trip',
  p_branch_id=>'c2270000-0000-0000-0000-0000000000e1', p_department_id=>'c2270000-0000-0000-0000-0000000000f1')::text, true);

-- 1-3. No rule, no change: a sale below cost needs nothing.
select pg_temp.item('l.old', 100, 90);
select is(pg_temp.gate('l.old'), 'false/none', 'without a rule a sale below cost raises no requirement');
select is((select minimum_markup_percent from public.tenant_settings where tenant_id = 'c2270000-0000-0000-0000-000000000001'), null::numeric, 'no rule by default');
select ok(not has_function_privilege('public', 'app.enforce_minimum_markup()', 'execute'), 'the trigger function is not executable by public');

-- 4-9. Who may set the rule, and what it accepts.
select throws_ok($$select public.set_minimum_markup(-1)$$, '23514', null, 'a negative percent is refused');
select throws_ok($$select public.set_minimum_markup(100.01)$$, '23514', null, 'more than 100 percent is refused');
select throws_ok($$select public.set_minimum_markup('NaN'::numeric)$$, '23514', null, 'a percent that is not a number is refused');
select lives_ok($$select public.set_minimum_markup(10)$$, 'the owner sets ten percent');
select is((select minimum_markup_percent from public.tenant_settings where tenant_id = 'c2270000-0000-0000-0000-000000000001'), 10.00, 'ten percent is stored');
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a2');
select throws_ok($$select public.set_minimum_markup(0)$$, '42501', null, 'an employee cannot set the rule');
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.tenant_settings), 0, 'another company neither sees nor receives the rule');
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');

-- 10-14. The rule on a new price: exactly the smallest profit is enough, a cent less is not, 0 is not priced yet.
select pg_temp.item('l.ok', 100, 110);
select is(pg_temp.gate('l.ok'), 'false/none', 'exactly ten percent over cost needs no approval');
select pg_temp.item('l.low', 100, 109.99);
select is(pg_temp.gate('l.low'), 'true/none', 'a cent less needs approval');
select pg_temp.item('l.zero', 100, 0);
select is(pg_temp.gate('l.zero'), 'false/none', 'a service that is not priced yet is not flagged');
update public.booking_items set selling_amount = 105 where id = current_setting('l.ok')::uuid;
select is(pg_temp.gate('l.ok'), 'true/none', 'lowering the price under the rule needs approval');
update public.booking_items set selling_amount = 120 where id = current_setting('l.ok')::uuid;
select is(pg_temp.gate('l.ok'), 'true/none', 'raising it again does not lift the requirement: finance does');

-- 15-17. Execution is refused under the rule, also for a service priced before it and for one never priced.
select app.advance_booking_item(current_setting(s)::uuid, v.st)
from (values ('pending', 1), ('confirmed', 2)) as v(st, o), unnest(array['l.old', 'l.low', 'l.zero']) as s order by v.o;
select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', 'execution blocked: finance approval is required and not approved for this booking item', 'a flagged service cannot start');
select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.old')::uuid$$, '23514', 'execution blocked: the price is under the company minimum and is not approved', 'a service priced before the rule cannot start');
select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.zero')::uuid$$, '23514', 'execution blocked: the price is under the company minimum and is not approved', 'a service with a cost and no price cannot start');

-- 18-21. An approval covers the price it was given for, and no lower one.
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.low')::uuid;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is(pg_temp.gate('l.low'), 'true/approved', 'the approval is in place');
update public.booking_items set updated_at = now() where id = current_setting('l.low')::uuid;
select is(pg_temp.gate('l.low'), 'true/approved', 'a change that is not a price keeps the approval');
update public.booking_items set selling_amount = 101 where id = current_setting('l.low')::uuid;
select is(pg_temp.gate('l.low'), 'true/none', 'a lower price clears the approval');
select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', null, 'and the service cannot start on the old approval');

-- 22-23. A requirement finance withdrew stays withdrawn for that price only.
select app.withdraw_finance_approval(current_setting('l.low')::uuid, 'agreed with the owner');
select is(pg_temp.gate('l.low'), 'false/none', 'finance withdraws the requirement');
update public.booking_items set selling_amount = 99 where id = current_setting('l.low')::uuid;
select is(pg_temp.gate('l.low'), 'true/none', 'the next low price raises it again');

-- 24-26. A price of 0 keeps neither an approval nor a withdrawal.
select app.withdraw_finance_approval(current_setting('l.low')::uuid, 'agreed again');
update public.booking_items set selling_amount = 0 where id = current_setting('l.low')::uuid;
select is(pg_temp.gate('l.low'), 'true/none', 'a price of 0 raises a withdrawn requirement again');
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set selling_amount = 50, finance_approval_status_code = 'approved' where id = current_setting('l.low')::uuid;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
update public.booking_items set selling_amount = 0 where id = current_setting('l.low')::uuid;
select is(pg_temp.gate('l.low'), 'true/none', 'a price of 0 clears an approval');
select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', null, 'and the service cannot start for nothing');

-- 27-28. Clearing the rule.
select lives_ok($$select public.set_minimum_markup()$$, 'the owner clears the rule');
select pg_temp.item('l.free', 100, 1);
select is(pg_temp.gate('l.free'), 'false/none', 'without the rule nothing is flagged');

-- Edges. The other company's rule is written first, so a rule read without its company would be found first.
select app.advance_booking_item(current_setting('l.free')::uuid, v.st) from (values ('pending', 1), ('confirmed', 2), ('in_progress', 3)) as v(st, o) order by v.o;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000b1');
select lives_ok($$select public.set_minimum_markup(100)$$, 'the other company asks for a hundred percent');
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
select lives_ok($$select public.set_minimum_markup(10)$$, 'this company asks for ten again');
select pg_temp.item('l.own', 100, 110);
select is(pg_temp.gate('l.own'), 'false/none', 'only the company''s own rule counts');
update public.booking_items set cost_amount = 105 where id = current_setting('l.own')::uuid;
select is(pg_temp.gate('l.own'), 'true/none', 'a higher cost under the same price needs approval');
update public.booking_items set currency_code = 'USD' where id = current_setting('l.old')::uuid;
select is(pg_temp.gate('l.old'), 'true/none', 'a price in another currency is a new price');
update public.booking_items set selling_amount = 0 where id = current_setting('l.ok')::uuid;
select is(pg_temp.gate('l.ok'), 'true/none', 'taking the price away does not lift the requirement');

-- A decision other than an approval stays as it is; a system change without a user is not judged.
select pg_temp.item('l.sys', 100, 110);
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set selling_amount = 50 where id = current_setting('l.sys')::uuid;
select is(pg_temp.gate('l.sys'), 'false/none', 'a change without a user is not judged');
update public.booking_items set finance_approval_status_code = 'rejected' where id = current_setting('l.own')::uuid;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
update public.booking_items set selling_amount = 60 where id = current_setting('l.own')::uuid;
select is(pg_temp.gate('l.own'), 'true/rejected', 'a refusal stays on a still lower price');
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.own')::uuid;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
update public.booking_items set selling_amount = 0 where id = current_setting('l.own')::uuid;
select is(pg_temp.gate('l.own'), 'true/none', 'an approval does not outlive its price, even when the price is taken away');

-- Starting and finishing.
select throws_ok($$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.zero')::uuid$$, '23514',
                 'execution blocked: the price is under the company minimum and is not approved', 'a service cannot be completed under the rule either');
select lives_ok($$update public.booking_items set base_status_code = base_status_code where id = current_setting('l.free')::uuid$$, 'a service that started before the rule can still be edited');
select throws_ok($$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.free')::uuid$$, '23514',
                 'execution blocked: the price is under the company minimum and is not approved', 'but not completed before its price is settled');
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.old')::uuid;
select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
set local role authenticated;
select lives_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.old')::uuid$$, 'an approved low price can start');
update public.booking_items set selling_amount = 70 where id = current_setting('l.zero')::uuid;
select app.withdraw_finance_approval(current_setting('l.zero')::uuid, 'agreed for this price');
select lives_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.zero')::uuid$$, 'and so can one whose requirement finance withdrew');

select * from finish();
rollback;
