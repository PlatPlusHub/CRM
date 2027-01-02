-- Correcting or taking off a line of a draft quotation (20261228160000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company with two departments. `boss` is its CEO, `lea` sells in Sales, `opi` works in Operations; a rival company has
-- one owner, `riv`. `lea` owns three quotations in EGP: 31 a draft with two lines, 32 already sent with one, 33 a draft holding one Umrah
-- line under a price cap of 5,000.
create extension if not exists pgtap with schema extensions;

begin;
select plan(50);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('25000000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q250.test' from (values (1,'boss'),(2,'lea'),(3,'opi'),(4,'riv')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q250 Travel','q250-travel','active','EGP'), (pg_temp.id('2'),'Q250 Rival','q250-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q250-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q250-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c3'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Operations'),
  (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
create temp table staff on commit drop as
select * from (values (1,'1','Boss','ceo','tenant',null,'c1'), (2,'1','Lea','employee','department','c1','c1'),
  (3,'1','Opi','employee','department','c3','c3'), (4,'2','Riv','owner','tenant',null,'c2')) v(n, t, name, role, scope, scope_dept, dept);
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), name, lower(name) || '@q250.test', true, pg_temp.id('a' || n) from staff;
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select pg_temp.id(t), pg_temp.id('1' || n), pg_temp.id('b' || t), pg_temp.id(dept), true from staff;
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select pg_temp.id(t), pg_temp.id('1' || n), r.id, scope, case when scope = 'department' then pg_temp.id('b' || t) end, pg_temp.id(scope_dept)
from staff join public.roles r on r.code = role;
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('d1'), 'draft', 'Q250-' || i, 'EGP', pg_temp.id('12'), pg_temp.id('b1'), pg_temp.id('c1')
from (values ('31'),('32'),('33')) v(i);
insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
values (pg_temp.id('1'), 'umrah', 'standard', 'EGP', 'Q250', current_date - 1, current_date + 30, 5000, 'Q250 fixture');
insert into public.quotation_items (id, tenant_id, quotation_id, service_type_code, program_category_code, description, quantity, unit_price, total_amount, currency_code)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id(q), s, c, d, n, p, n * p, 'EGP' from (values
  ('41','31','hotel',null,'Two nights in Dahab',2::numeric,900::numeric), ('42','31','visa',null,null,1,300),
  ('43','32','hotel',null,'Sent as it is',1,700), ('44','33','umrah','standard',null,1,4800)) v(i, q, s, c, d, n, p);

create function pg_temp.sign_in(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
-- A correction by whoever is signed in: 'ok' and the quotation's last two characters, or the error.
create function pg_temp.fix(p_line text, p_quantity numeric, p_price numeric, p_text text default null) returns text language plpgsql as $$
begin return 'ok ' || right(public.correct_quotation_item(pg_temp.id(p_line), p_quantity, p_price, p_text)::text, 2);
exception when others then return sqlstate || ' ' || sqlerrm; end $$;
create function pg_temp.drop_line(p_line text) returns text language plpgsql as $$
begin perform app.drop_draft_quotation_line(pg_temp.id(p_line)); return 'gone'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
create function pg_temp.move(p_quotation text, p_to text, p_reason text default null) returns text language plpgsql as $$
begin perform public.advance_quotation(pg_temp.id(p_quotation), p_to, p_reason); return 'moved'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
-- Read past the row rules: every line of a quotation, its total, and the events of a correction.
create function pg_temp.lines(p_quotation text) returns text language sql security definer as $$
  select coalesce(string_agg(right(i.id::text, 2) || ': ' || trim_scale(i.quantity) || ' x ' || trim_scale(i.unit_price) || coalesce(' ' || i.description, ''), ', ' order by i.id), 'none')
    || ' = ' || (select trim_scale(q.total_amount) from public.quotations q where q.id = pg_temp.id(p_quotation))
  from public.quotation_items i where i.quotation_id = pg_temp.id(p_quotation) $$;
create function pg_temp.events() returns bigint language sql security definer as $$
  select count(*) from public.events where event_type_code = 'quotation_line_corrected' and tenant_id = pg_temp.id('1') $$;
create function pg_temp.last_event() returns text language sql security definer as $$
  select entity_type || ' ' || right(entity_id::text, 2) || ' by ' || right(actor_user_id::text, 2) || ', line ' || right(payload ->> 'line_id', 2) || ' '
    || (payload ->> 'service_type_code') || ' ' || (payload ->> 'currency_code') || ': ' || trim_scale((payload #>> '{before,quantity}')::numeric) || ' x '
    || trim_scale((payload #>> '{before,unit_price}')::numeric) || coalesce(' ' || (payload #>> '{before,description}'), '') || ' > '
    || case when payload -> 'after' = 'null' then 'off' else coalesce(trim_scale((payload #>> '{after,quantity}')::numeric)::text, '?') || ' x '
      || coalesce(trim_scale((payload #>> '{after,unit_price}')::numeric)::text, '?') || coalesce(' ' || (payload #>> '{after,description}'), '') end
  from public.events where event_type_code = 'quotation_line_corrected' and tenant_id = pg_temp.id('1') order by seq desc limit 1 $$;

set local role authenticated;
select pg_temp.sign_in('a2');
select is(pg_temp.lines('31'), '41: 2 x 900 Two nights in Dahab, 42: 1 x 300 = 2100', 'the draft starts at 2,100');
select is(pg_temp.move('32', 'sent'), 'moved', 'and the second quotation is sent as it is');

-- WHO MAY NOT
select pg_temp.sign_in('a4');
select is(pg_temp.fix('41', 1, 1), '42501 the quotation line is not in your tenant', 'another company cannot correct a line');
select is(pg_temp.fix('41', 0, null), '42501 the quotation line is not in your tenant', 'nor take it off');
select is(pg_temp.drop_line('41'), '42501 the line is not on a draft quotation in your tenant', 'nor through the inner function');
select pg_temp.sign_in('a3');
select is(pg_temp.fix('41', 1, 1), '42501 the quotation line is not in your tenant', 'a colleague who cannot open the quotation cannot correct it');
select is(pg_temp.fix('41', 0, null), '42501 the quotation line is not in your tenant', 'nor take a line off it');
select is(pg_temp.drop_line('41'), '42501 the line is not on a draft quotation in your tenant', 'not even through the inner function');
select pg_temp.sign_in('a1');
reset role;
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select pg_temp.id('1'), pg_temp.id('12'), p.id, 'deny', 'Q250 fixture' from public.permissions p where p.key = 'CREATE_QUOTATION';
set local role authenticated;
select pg_temp.sign_in('a2');
select matches(pg_temp.fix('41', 2, 900, 'Two nights in Dahab, breakfast'), '^42501 .*CREATE_QUOTATION', 'without the key to quote, not even the words change');
select matches(pg_temp.fix('41', 0, null), '^42501 .*CREATE_QUOTATION', 'and no line comes off');
select matches(pg_temp.drop_line('41'), '^42501 .*CREATE_QUOTATION', 'nor through the inner function');
select pg_temp.sign_in('a1');
reset role;
delete from public.user_permission_grants where user_id = pg_temp.id('12');
set local role authenticated;
select set_config('request.jwt.claims', '{}', true);
select is(pg_temp.fix('41', 1, 1), 'P0001 no active tenant for caller', 'a caller with no company is refused');
select is(pg_temp.drop_line('41'), 'P0001 no active tenant for caller', 'by both functions');

-- WHAT IS REFUSED
select pg_temp.sign_in('a2');
select is(pg_temp.fix('41', -1, 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'a quantity below zero is refused');
select is(pg_temp.fix('41', null, 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and no quantity');
select is(pg_temp.fix('41', 'NaN', 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and a quantity that is not a number');
select is(pg_temp.fix('41', 2, -1), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'a price below zero is refused');
select is(pg_temp.fix('41', 2, null), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and no price');
select is(pg_temp.fix('41', 2, 'NaN'), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and a price that is not a number');
select is(pg_temp.fix('99', 1, 1), '42501 the quotation line is not in your tenant', 'a line that does not exist is refused');
select is(pg_temp.fix('43', 1, 1), '23514 a line can only be corrected on a draft quotation (status: sent)', 'a sent quotation keeps its lines');
select is(pg_temp.fix('43', 0, null), '23514 a line can only be corrected on a draft quotation (status: sent)', 'all of them');
select is(pg_temp.drop_line('43'), '42501 the line is not on a draft quotation in your tenant', 'even through the inner function');
select matches(pg_temp.fix('44', 1, 5200), '^[0-9A-Z]{5} .*5,?000', 'an Umrah line cannot be corrected above its price cap');
select is(pg_temp.lines('31') || ' / ' || pg_temp.lines('32') || ' / ' || pg_temp.lines('33'),
  '41: 2 x 900 Two nights in Dahab, 42: 1 x 300 = 2100 / 43: 1 x 700 Sent as it is = 700 / 44: 1 x 4800 = 4800', 'and after every refusal nothing has moved');
select is(pg_temp.events(), 0::bigint, 'and nothing is recorded');

-- THE CORRECTION
select is(pg_temp.fix('41', 3, 850.5, '  Three nights in Dahab '), 'ok 31', 'the seller corrects the quantity, the price and the words');
select is(pg_temp.lines('31'), '41: 3 x 850.5 Three nights in Dahab, 42: 1 x 300 = 2851.5', 'and the quotation''s total follows');
select is(pg_temp.last_event(), 'quotation 31 by 12, line 41 hotel EGP: 2 x 900 Two nights in Dahab > 3 x 850.5 Three nights in Dahab', 'the event keeps both');
select is(pg_temp.fix('41', 3, 850.50, 'Three nights in Dahab'), 'ok 31', 'saving the same thing again is accepted');
select is(pg_temp.events(), 1::bigint, 'and recorded once');
select is(pg_temp.fix('41', 3.004, 850.50004, 'Three nights in Dahab'), 'ok 31', 'numbers that are the same once stored are the same');
select is(pg_temp.events(), 1::bigint, 'and nothing more is recorded');
select is(pg_temp.fix('41', 0.004, 900), '23514 a quantity has at most two decimals', 'a quantity too small to store does not take the line off');
select is(pg_temp.fix('41', 2.005, 100.00005, 'Rounded'), 'ok 31', 'finer numbers are stored as the line keeps them');
select is(pg_temp.lines('31'), '41: 2.01 x 100.0001 Rounded, 42: 1 x 300 = 501.0002', 'with a total of what is stored');
select is(pg_temp.last_event(), 'quotation 31 by 12, line 41 hotel EGP: 3 x 850.5 Three nights in Dahab > 2.01 x 100.0001 Rounded', 'and the event says the same');
select is(pg_temp.fix('41', 3, 850.5, 'Three nights in Dahab'), 'ok 31', 'and back');
select is(pg_temp.fix('44', 1, 5000), 'ok 33', 'an Umrah line may be corrected up to its cap');
select pg_temp.sign_in('a1');
select is(pg_temp.fix('42', 0, null), 'ok 31', 'the CEO takes a line off');
select is(pg_temp.lines('31'), '41: 3 x 850.5 Three nights in Dahab = 2551.5', 'and the total follows again');
select is(pg_temp.last_event(), 'quotation 31 by 11, line 42 visa EGP: 1 x 300 > off', 'the event keeps what was taken off');
select is(pg_temp.fix('42', 0, null), '42501 the quotation line is not in your tenant', 'a line comes off once');

-- A REJECTED QUOTATION, REOPENED
select pg_temp.sign_in('a2');
select is(pg_temp.move('32', 'rejected', 'Too dear') || ' ' || pg_temp.move('32', 'draft', 'New price'), 'moved moved', 'a sent quotation is rejected and reopened');
select is(pg_temp.fix('43', 1, 650, 'Sent as it is') || ' ' || pg_temp.lines('32'), 'ok 32 43: 1 x 650 Sent as it is = 650', 'and now takes its new price');
select is(pg_temp.last_event(), 'quotation 32 by 12, line 43 hotel EGP: 1 x 700 Sent as it is > 1 x 650 Sent as it is', 'the event keeps the price the customer rejected');

-- THE DOORS
reset role;
select is((select string_agg(n.nspname || '.' || p.proname, ' ' order by n.nspname, p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('app', 'public') and p.proname in ('correct_quotation_item', 'drop_draft_quotation_line') and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))),
  'app.drop_draft_quotation_line', 'only the inner function runs with more than the caller''s rights, and nobody signed out may call either');
select ok(not has_table_privilege('authenticated', 'public.quotation_items', 'delete'), 'and nobody signed in may delete a line directly');
-- app.drop_draft_quotation_line repeats this rule. When this test fails, change the function with the rule, then the number here.
select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.quotations'::regclass and polname = 'scope_isolation'),
  '5168b2f13f7a8b57dde030fcf1d54c36', 'the quotations rule is the one the inner function repeats');
select is((select count(*)::int from pg_policy where polrelid = 'public.quotations'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a quotation');
select * from finish();
rollback;
