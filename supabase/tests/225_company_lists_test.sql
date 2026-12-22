-- F4 item 2 (SPEC-369): a company adds, renames, orders and retires the values of its own dropdown lists.
-- FOUND (at 50d35c9): rows could be written directly, with no code made from the name, no built-in override and no record.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(36);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- One value as the caller sees it: label:order:active:built-in:changed.
create function pg_temp.val(p_list text, p_code text) returns text language sql as $$
  select concat_ws(':', v.label, v.sort_order, v.is_active::text::char(1), v.is_built_in::text::char(1), v.is_changed::text::char(1))
  from public.list_values() v where v.list_code = p_list and v.code = p_code;
$$;
create temp table made (label text primary key, code text);
grant select, insert on made to authenticated;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('c2250000-0000-0000-0000-0000000000a1','owner225@example.com'),
  ('c2250000-0000-0000-0000-0000000000a2','emp225@example.com'),
  ('c2250000-0000-0000-0000-0000000000b1','rival225@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2250000-0000-0000-0000-000000000001','List Travel','list-travel-225','active','EGP'),
  ('c2250000-0000-0000-0000-000000000002','Rival Travel','rival-travel-225','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in ('c2250000-0000-0000-0000-000000000001','c2250000-0000-0000-0000-000000000002');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2250000-0000-0000-0000-000000000011','c2250000-0000-0000-0000-000000000001','Owner','owner225@example.com',true,'c2250000-0000-0000-0000-0000000000a1'),
  ('c2250000-0000-0000-0000-000000000012','c2250000-0000-0000-0000-000000000001','Emp','emp225@example.com',true,'c2250000-0000-0000-0000-0000000000a2'),
  ('c2250000-0000-0000-0000-000000000021','c2250000-0000-0000-0000-000000000002','Rival','rival225@example.com',true,'c2250000-0000-0000-0000-0000000000b1');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2250000-0000-0000-0000-000000000001'::uuid,'c2250000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2250000-0000-0000-0000-000000000001','c2250000-0000-0000-0000-000000000012','employee'),
             ('c2250000-0000-0000-0000-000000000002','c2250000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

-- The surface.
select ok((select bool_and(not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
                           and not has_function_privilege('anon', p.oid, 'execute')) and count(*) = 2
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('list_values','save_list_value')),
          'both public functions are SECURITY INVOKER, open to authenticated and closed to anon');

-- No session, then an employee.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.save_list_value('lead_source', null, 'Fair', 1, true) $$, 'P0001', 'no active tenant for caller',
                 'without a session nobody edits a list');
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a2');
select ok((select count(distinct v.list_code) = (select count(*) from public.catalog_types t where t.ownership_type = 'tenant_extendable_system' and t.is_active) and bool_and(v.is_built_in and not v.is_changed and v.is_active) from public.list_values() v),
          'an employee reads the four editable lists, for the dropdowns');
select throws_like($$ select public.save_list_value('lead_source', null, 'Fair', 1, true) $$, '%permission denied%',
                   'an employee cannot edit a list');

-- Adding.
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
select is(public.save_list_value('lead_source', null, '  Travel Fair 2027!  ', 40, true), 'travel_fair_2027', 'the code is made from the name');
select is(pg_temp.val('lead_source', 'travel_fair_2027'), 'Travel Fair 2027!:40:t:f:f', 'the new value is the company''s own');
insert into made select 'arabic', public.save_list_value('lead_source', null, U&'\0645\0639\0631\0636', 41, true);
select matches((select code from made where label = 'arabic'), '^[0-9a-f]{8}$', 'a name with no Latin letters still gets a valid code');
insert into made select 'clash', public.save_list_value('lead_source', null, 'Travel-Fair 2027', 42, true);
select matches((select code from made where label = 'clash'), '^travel_fair_2027_[0-9a-f]{8}$', 'a name that makes a used code gets its own');
select throws_ok($$ select public.save_list_value('lead_source', null, 'travel fair 2027!', 1, true) $$, '23505', null, 'two active values cannot share a name');
select throws_ok($$ select public.save_list_value('lead_source', null, '   ', 1, true) $$, '23514', null, 'a value needs a name');
select throws_ok(format($$ select public.save_list_value('lead_source', null, %L, 1, true) $$, repeat('x', 81)), '23514', null, 'a name has at most 80 characters');
select throws_ok($$ select public.save_list_value('lead_source', null, 'Far', -1, true) $$, '23514', null, 'the order is not negative');
select throws_ok($$ select public.save_list_value('approval_status_code', null, 'Mine', 1, true) $$, 'P0002', 'the list was not found', 'a list the system depends on is not editable');
select throws_ok($$ select public.save_list_value('lead_source', 'no_such_code', 'Mine', 1, true) $$, 'P0002', 'the list value was not found', 'an unknown code is refused');

-- Using, retiring and keeping history.
select is(public.save_list_value('lead_source', 'travel_fair_2027', 'Fair 2027', 7, false), 'travel_fair_2027', 'a value is renamed, moved and retired in one save');
select is(pg_temp.val('lead_source', 'travel_fair_2027'), 'Fair 2027:7:f:f:f', 'a retired value stays readable for old records');
select is(public.save_list_value('lead_source', null, 'Fair 2027', 8, true), 'fair_2027', 'a retired name can be used again');

-- A built-in value.
select is(public.save_list_value('payment_method', 'cash', 'Cash desk', 3, true), 'cash', 'a built-in value is renamed under its own code');
select is(pg_temp.val('payment_method', 'cash'), 'Cash desk:3:t:t:t', 'the company sees its own name on it');
select is(public.save_list_value('payment_method', 'wallet', 'Wallet', 9, false) || ':' || pg_temp.val('payment_method', 'wallet'),
          'wallet:Wallet:9:f:t:t', 'a built-in value can be hidden');

-- Another company sees none of it.
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000b1');
select ok(pg_temp.val('payment_method', 'cash') like '%:t:t:f' and pg_temp.val('payment_method', 'cash') not like 'Cash desk%'
          and pg_temp.val('payment_method', 'wallet') like '%:t:t:f' and pg_temp.val('lead_source', 'fair_2027') is null,
          'the other company keeps the built-in values and sees no foreign one');
select throws_ok($$ select public.save_list_value('lead_source', 'fair_2027', 'Taken', 1, true) $$, 'P0002', 'the list value was not found',
                 'and cannot edit a foreign value');

-- What was recorded.
reset role;
select is((select count(*) from public.catalog_values c where c.tenant_id is null and c.code in ('cash','wallet') and c.catalog_type_code = 'payment_method'
             and c.is_active and c.label not in ('Cash desk')), 2::bigint, 'the built-in rows are untouched');
select is((select count(*) from public.events e where e.tenant_id = 'c2250000-0000-0000-0000-000000000001'
             and e.event_type_code = 'list_value_changed' and e.actor_user_id = 'c2250000-0000-0000-0000-000000000011'), 7::bigint,
          'every saved change is recorded with its actor');
select is((select e.previous_state || ' > ' || e.new_state from public.events e where e.event_type_code = 'list_value_changed'
             and e.payload ->> 'code' = 'travel_fair_2027' and e.previous_state is not null), 'Travel Fair 2027! > Fair 2027 (retired)',
          'the record shows the name before and after');

-- Edges.
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.save_list_value('lead_source', null, null, 1, true) $$, '23514', null, 'a value needs a name');
select throws_ok($$ select public.save_list_value('lead_source', null, 'Too far', 10001, true) $$, '23514', null, 'the order ends at 10000');
select throws_ok($$ select public.save_list_value('approval_status_code', 'pending', 'Waiting', 1, true) $$, 'P0002', 'the list was not found', 'a list the system runs on cannot be edited');
select is((select array_agg(v.list_code || '/' || v.code order by v.n)
           from public.list_values() with ordinality v(list_code, list_name, code, label, sort_order, is_active, is_built_in, is_changed, n)),
          (select array_agg(v.list_code || '/' || v.code order by v.list_name, v.sort_order, v.label, v.code) from public.list_values() v),
          'the values are listed by list, order and name');
select is(public.save_list_value('lead_source', 'fair_2027', 'Fair 2027', 9, true), 'fair_2027', 'a value keeps its own name when only its order changes');
select is(public.save_list_value('lead_source', 'travel_fair_2027', 'Fair 2027', 7, false), 'travel_fair_2027', 'a retired value may share a name in use');
select lives_ok($$ select public.save_list_value('lead_source', 'travel_fair_2027', 'Old fair', 7, true) $$, 'a retired value comes back under a new name');
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a2');
select throws_ok($$ select public.save_list_value('no_such_list', null, 'Mine', 1, true) $$, '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee is refused before anything else is looked at');
reset role;
select set_config('request.jwt.claims', '', true);
select ok(exists (select 1 from public.events e where e.tenant_id = 'c2250000-0000-0000-0000-000000000001' and e.event_type_code = 'list_value_changed'
                    and e.previous_state = 'Fair 2027 (retired)' and e.new_state = 'Old fair'), 'the record shows that it was retired');
update public.catalog_values set is_active = false where tenant_id is null and catalog_type_code = 'lead_source' and code = 'direct_call';
update public.catalog_types set is_active = false where code = 'visa_type';
select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
set local role authenticated;
select ok(not exists (select 1 from public.list_values() v where v.code = 'direct_call' or v.list_code = 'visa_type')
          and exists (select 1 from public.list_values() v where v.list_code = 'lead_source'), 'a value or a list the platform retired is not offered');
select throws_ok($$ select public.save_list_value('visa_type', null, 'New visa', 1, true) $$, 'P0002', 'the list was not found', 'and a retired list takes no values');

select * from finish();
rollback;
