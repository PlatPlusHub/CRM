-- pgTAP: a person keeps their own phone number, a deactivation says why, and the company's details are edited in
-- one place and recorded.
--
-- FOUND: only a MANAGE_USERS holder could write `users.phone`, even the person's own, and no edit of a member's name
-- or phone was recorded; `user_deactivated` never had a reason; a MANAGE_TENANT_SETTINGS holder could rewrite the
-- slug, status and trial dates of the company's row, and no edit of that row was recorded.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE INPUT OBSERVABILITY
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(100);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;

insert into auth.users (id, email) values
  ('c2290000-0000-0000-0000-0000000000a1','owner229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a2','manager229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a3','seller229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a4','colleague229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a5','left229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a6','waiting229@example.com'),
  ('c2290000-0000-0000-0000-0000000000a7','joined229@example.com'),
  ('c2290000-0000-0000-0000-0000000000b1','rival229@example.com');
insert into public.tenants (id, name, slug, status, primary_phone) values
  ('c2290000-0000-0000-0000-000000000001','Phone Travel','phone-travel-229','active',null),
  ('c2290000-0000-0000-0000-000000000002','Rival Travel','rival-travel-229','active','+20111111111');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2290000-0000-0000-0000-000000000001','c2290000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2290000-0000-0000-0000-00000000000a','c2290000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2290000-0000-0000-0000-00000000000c','c2290000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2290000-0000-0000-0000-0000000000c1','c2290000-0000-0000-0000-000000000001','c2290000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2290000-0000-0000-0000-0000000000c3','c2290000-0000-0000-0000-000000000002','c2290000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, phone, is_active, auth_user_id) values
  ('c2290000-0000-0000-0000-000000000011','c2290000-0000-0000-0000-000000000001','Owner','owner229@example.com',null,true,'c2290000-0000-0000-0000-0000000000a1'),
  ('c2290000-0000-0000-0000-000000000012','c2290000-0000-0000-0000-000000000001','Manager','manager229@example.com',null,true,'c2290000-0000-0000-0000-0000000000a2'),
  ('c2290000-0000-0000-0000-000000000013','c2290000-0000-0000-0000-000000000001','Seller','seller229@example.com','+20100000001',true,'c2290000-0000-0000-0000-0000000000a3'),
  ('c2290000-0000-0000-0000-000000000014','c2290000-0000-0000-0000-000000000001','Colleague','colleague229@example.com','+20100000002',true,'c2290000-0000-0000-0000-0000000000a4'),
  ('c2290000-0000-0000-0000-000000000015','c2290000-0000-0000-0000-000000000001','Left','left229@example.com','+20100000003',false,'c2290000-0000-0000-0000-0000000000a5'),
  -- Invited, not signed in yet, and of the manager's own rank.
  ('c2290000-0000-0000-0000-000000000016','c2290000-0000-0000-0000-000000000001','Waiting','waiting229@example.com',null,true,null),
  ('c2290000-0000-0000-0000-000000000021','c2290000-0000-0000-0000-000000000002','Rival','rival229@example.com','+20100000004',true,'c2290000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select u.tenant_id, u.id, d.branch_id, d.id, true
from public.users u join public.departments d on d.tenant_id = u.tenant_id
where u.id::text like 'c2290000-%';
-- Session-less, as provision_tenant and the seeds write: the guards exempt it.
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select u.tenant_id, u.id, r.id, v.scope,
       case when v.scope = 'department' then 'c2290000-0000-0000-0000-00000000000a'::uuid end,
       case when v.scope = 'department' then 'c2290000-0000-0000-0000-0000000000c1'::uuid end
from (values ('Owner','owner','tenant'), ('Manager','department_manager','department'),
             ('Seller','employee','department'), ('Colleague','employee','department'),
             ('Left','employee','department'), ('Rival','owner','tenant'),
             ('Waiting','department_manager','department')) as v(who, role_code, scope)
join public.users u on u.full_name = v.who and u.id::text like 'c2290000-%'
join public.roles r on r.code = v.role_code;

-- Roles that no longer count: one ended, one switched off. Neither stands in the manager's way in section C.
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, starts_at, ends_at, is_active)
select u.tenant_id, u.id, r.id, 'tenant', now() - interval '2 years', v.ends_at, v.is_active
from (values (now() - interval '1 year', true), (null::timestamptz, false)) as v(ends_at, is_active)
cross join public.users u cross join public.roles r
where u.id = 'c2290000-0000-0000-0000-000000000014' and r.code = 'finance_manager';

-- What the row and the log hold, read past RLS and the column grants. The log is read by position, because every
-- event of one transaction has the same time.
create function pg_temp.member(p_who text) returns public.users language sql security definer as $$
  select u from public.users u where u.full_name = p_who and u.id::text like 'c2290000-%';
$$;
create function pg_temp.company(p_id text) returns public.tenants language sql security definer as $$
  select t from public.tenants t where t.id = ('c2290000-0000-0000-0000-00000000000' || p_id)::uuid;
$$;
create function pg_temp.events_of(p_code text, p_entity uuid) returns integer language sql security definer as $$
  select count(*)::integer from public.events e where e.event_type_code = p_code and e.entity_id = p_entity;
$$;
create function pg_temp.last_event(p_code text, p_entity uuid) returns public.events language sql security definer as $$
  select e from public.events e where e.event_type_code = p_code and e.entity_id = p_entity order by e.seq desc limit 1;
$$;
-- The guard alone, without row security in front of it: a definer function writes as the table's owner.
create function pg_temp.past_rls(p_sql text) returns void language plpgsql security definer as $$
begin execute p_sql; end; $$;

-- ================================================================================================
-- A. The own phone.
-- ================================================================================================
set local role authenticated;
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
create temporary table seller_before as select to_jsonb(pg_temp.member('Seller')) - 'phone' - 'updated_at' as j;

select lives_ok($$select public.set_my_phone(' +20 (100) 123-4567 ')$$, 'an employee saves their own phone number');
select is((pg_temp.member('Seller')).phone, '+201001234567', 'the number is stored without spaces, brackets and dashes');
select is((select to_jsonb(pg_temp.member('Seller')) - 'phone' - 'updated_at'), (select j from seller_before),
  'nothing else on the row changed');
select is((pg_temp.member('Colleague')).phone, '+20100000002', 'a colleague''s number is untouched');
select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000013'), 1, 'the change is recorded once');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).actor_user_id,
  'c2290000-0000-0000-0000-000000000013'::uuid, 'with the person as its actor');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).payload,
  '{"changed": ["phone"]}'::jsonb, 'and it names the field, never the number');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).severity_code, 'info',
  'as information, not as a security event');

select lives_ok($$select public.set_my_phone('+20 100 123 4567')$$, 'the same number again is accepted');
select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000013'), 1, 'and records nothing');

select throws_ok($$select public.set_my_phone('call me')$$, '22023', 'the phone number is not valid', 'words are not a number');
select throws_ok($$select public.set_my_phone('12345')$$, '22023', 'the phone number is not valid', 'five digits are too few');
select throws_ok($$select public.set_my_phone('+1234567890123456')$$, '22023', 'the phone number is not valid',
  'sixteen digits are too many');
select throws_ok($$select public.set_my_phone('100+1234567')$$, '22023', 'the phone number is not valid',
  'a plus sign stands only at the start');
select lives_ok($$select public.set_my_phone('123456')$$, 'six digits are enough');
select lives_ok($$select public.set_my_phone('+123456789012345')$$, 'fifteen digits are accepted');
select is((pg_temp.member('Seller')).phone, '+123456789012345', 'and stored');
select lives_ok($$select public.set_my_phone('   ')$$, 'a blank clears the number');
select is((pg_temp.member('Seller')).phone, null, 'and nothing is stored');

-- The other doors stay shut.
update public.users set phone = '+20999999999' where id = 'c2290000-0000-0000-0000-000000000013';
select is((pg_temp.member('Seller')).phone, null, 'a direct edit of the own row still changes nothing without MANAGE_USERS');
select throws_ok(
  $$select public.update_tenant_user('c2290000-0000-0000-0000-000000000013', 'New Name', null)$$,
  '42501', 'permission denied: MANAGE_USERS', 'the member form still needs MANAGE_USERS, also for the own name');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'' where id = ''c2290000-0000-0000-0000-000000000014''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the guard refuses another person''s phone');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'', full_name = ''Boss'' where id = ''c2290000-0000-0000-0000-000000000013''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the own phone with the name beside it');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set is_active = false where id = ''c2290000-0000-0000-0000-000000000013''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the own activation');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set is_platform_user = true where id = ''c2290000-0000-0000-0000-000000000013''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the platform mark');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set email = ''boss@example.com'' where id = ''c2290000-0000-0000-0000-000000000013''')$$,
  '23514', null, 'the identity binding refuses the own email');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set phone = phone where id = ''c2290000-0000-0000-0000-000000000013''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the guard refuses a write that leaves the phone as it was');

select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a5');
select throws_ok($$select public.set_my_phone('+20100000009')$$, 'P0001', 'no active tenant for caller',
  'a deactivated member saves nothing');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'' where id = ''c2290000-0000-0000-0000-000000000015''')$$,
  '42501', null, 'and the guard refuses their own phone too');
select is((pg_temp.member('Left')).phone, '+20100000003', 'their number is as it was');

select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok($$select public.set_my_phone('+20100000010')$$, '42501', 'multi-factor authentication required for this role',
  'an owner who has not taken the second step saves nothing');
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
select lives_ok($$select public.set_my_phone('+20100000010')$$, 'with the second step the owner saves it');
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3', 'aal1');
select lives_ok($$select public.set_my_phone('+20100000011')$$, 'an employee needs no second step');

reset role;
select ok(not has_function_privilege('anon', 'public.set_my_phone(text)', 'execute')
      and not has_function_privilege('anon', 'app.set_my_phone(text)', 'execute'), 'a visitor cannot call it');
select ok(has_function_privilege('authenticated', 'public.set_my_phone(text)', 'execute'), 'a signed-in person can');

-- ================================================================================================
-- B. The manager's edit is recorded.
-- ================================================================================================
set local role authenticated;
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a2');
select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague', '+20100000022')$$,
  'a manager edits a member''s phone');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
  '{"changed": ["phone"]}'::jsonb, 'only the phone is named');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).actor_user_id,
  'c2290000-0000-0000-0000-000000000012'::uuid, 'the manager is the actor');
select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague Two', '+20100000023')$$,
  'a manager edits both');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
  '{"changed": ["full_name", "phone"]}'::jsonb, 'both are named');
select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague', null)$$,
  'a manager edits the name alone');
select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
  '{"changed": ["full_name"]}'::jsonb, 'the name alone is named');
select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000014'), 3, 'three edits, three records');

-- ================================================================================================
-- C. A deactivation says why.
-- ================================================================================================
select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', false, '  Left the company  ')$$,
  'a manager deactivates a member with a reason');
select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).reason, 'Left the company',
  'the reason is in the record, trimmed');
select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).new_state, 'inactive',
  'beside the new state');
select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000014'), 3,
  'a deactivation is not an edit of details');
select lives_ok($$update public.users set is_active = true where id = 'c2290000-0000-0000-0000-000000000014'$$,
  'the member is restored by a plain edit in the same transaction');
select is((pg_temp.last_event('user_reactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null,
  'which does not inherit the earlier reason');
select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', true, 'Already active')$$,
  'turning on an active member changes nothing');
select is(pg_temp.events_of('user_reactivated', 'c2290000-0000-0000-0000-000000000014'), 1, 'and records nothing');
select lives_ok($$update public.users set is_active = false where id = 'c2290000-0000-0000-0000-000000000014'$$,
  'a plain edit after it');
select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null,
  'does not inherit the unused reason');
select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', true, '   ')$$, 'a blank reason is accepted');
select is((pg_temp.last_event('user_reactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null, 'and stored as none');
select lives_ok($$select public.set_user_active(p_user_id => 'c2290000-0000-0000-0000-000000000014', p_is_active => false)$$,
  'a caller that sends no reason still works');
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000012', false, 'No')$$,
  '42501', 'permission denied: MANAGE_USERS', 'an employee deactivates nobody, whatever the reason');
reset role;
select ok(to_regprocedure('public.set_user_active(uuid, boolean)') is null
      and to_regprocedure('app.set_user_active(uuid, boolean)') is null, 'the functions without a reason are gone');
select ok(not has_function_privilege('anon', 'public.set_user_active(uuid, boolean, text)', 'execute')
      and not has_function_privilege('anon', 'app.set_user_active(uuid, boolean, text)', 'execute')
      and has_function_privilege('authenticated', 'public.set_user_active(uuid, boolean, text)', 'execute'),
  'the new ones are for signed-in people only');

-- ================================================================================================
-- D. The company's details.
-- ================================================================================================
set local role authenticated;
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$select public.update_company_details(' Phone Travel Co ', ' Phone Travel LLC ', '+20 2 1234-5678', ' Info@Phone.Example ')$$,
  'the owner saves the company''s details');
select is((select array[t.name, t.legal_name, t.primary_phone, t.primary_email] from (select (pg_temp.company('1')).*) t),
  array['Phone Travel Co', 'Phone Travel LLC', '+20212345678', 'info@phone.example'], 'trimmed and in one form');
select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload,
  '{"previous": {"name": "Phone Travel", "legal_name": null, "primary_phone": null, "primary_email": null, "default_currency_code": null},
    "current": {"name": "Phone Travel Co", "legal_name": "Phone Travel LLC", "primary_phone": "+20212345678", "primary_email": "info@phone.example", "default_currency_code": null}}'::jsonb,
  'the record holds what was there and what is there now');
select is((select array[e.actor_user_id::text, e.entity_type, e.tenant_id::text, e.severity_code]
             from (select (pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).*) e),
  array['c2290000-0000-0000-0000-000000000011', 'tenant', 'c2290000-0000-0000-0000-000000000001', 'info'],
  'by the owner, about the company, in the company''s own log');
select lives_ok(
  $$select public.update_company_details('Phone Travel Co', 'Phone Travel LLC', '+20212345678', 'info@phone.example')$$,
  'the same details again are accepted');
select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 1, 'and record nothing');
select throws_ok($$select public.update_company_details('  ', 'X', null, null)$$, '22023', 'the company name is required',
  'a company keeps a name');
select throws_ok($$select public.update_company_details('Phone Travel Co', null, 'soon', null)$$, '22023',
  'the phone number is not valid', 'a phone is a number');
select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'info@phone')$$, '22023',
  'the email address is not valid', 'an email has a full address');
select lives_ok($$select public.update_company_details('Phone Travel Co', '', ' ', null)$$, 'blanks clear the other three');
select is((select array[t.name, t.legal_name, t.primary_phone, t.primary_email] from (select (pg_temp.company('1')).*) t),
  array['Phone Travel Co', null, null, null], 'and only those');
select is((select array[t.name, t.primary_phone] from (select (pg_temp.company('2')).*) t),
  array['Rival Travel', '+20111111111'], 'another company is untouched');

select lives_ok($$update public.tenants set legal_name = 'Direct LLC' where id = 'c2290000-0000-0000-0000-000000000001'$$,
  'a direct edit of one of the four is still accepted');
select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload #>> '{current,legal_name}',
  'Direct LLC', 'and recorded as well');
select lives_ok($$update public.tenants set default_currency_code = 'USD' where id = 'c2290000-0000-0000-0000-000000000001'$$,
  'the owner still chooses the default currency');
select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload #> '{current,default_currency_code}',
  '"USD"'::jsonb, 'and that is recorded too');
select throws_ok(format('update public.tenants set %s where id = %L', v.change, 'c2290000-0000-0000-0000-000000000001'),
  '42501', 'permission denied for table tenants', v.what)
from (values ($$status = 'disabled'$$, 'the owner does not write the status'),
             ($$slug = 'taken'$$, 'the owner does not write the slug'),
             ($$trial_ends_at = now() + interval '1 year'$$, 'the owner does not write the trial end')) as v(change, what);

select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
select throws_ok($$select public.update_company_details('Mine', null, null, null)$$,
  '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee does not edit the company');

reset role;
select is((select array_agg(a.attname::text order by a.attname) from pg_attribute a
            where a.attrelid = 'public.tenants'::regclass and a.attnum > 0 and not a.attisdropped
              and has_column_privilege('authenticated', 'public.tenants', a.attname, 'update')),
  array['default_currency_code', 'legal_name', 'name', 'primary_email', 'primary_phone'], 'exactly five columns are writable with a session');
select ok(not has_function_privilege('anon', 'public.update_company_details(text, text, text, text)', 'execute')
      and not has_function_privilege('anon', 'app.update_company_details(text, text, text, text)', 'execute')
      and not has_function_privilege('authenticated', 'app.emit_company_details_change()', 'execute'),
  'a visitor cannot edit the company, and nobody calls the recorder');
select set_config('request.jwt.claims', '', true);
update public.tenants set legal_name = 'Seeded LLC' where id = 'c2290000-0000-0000-0000-000000000001';
select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 4,
  'a write without a session records nothing, as for branches');

-- E. The edges of the guard and of the records.
-- The manager loses one key an employee holds, by a personal refusal.
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect)
select 'c2290000-0000-0000-0000-000000000001', 'c2290000-0000-0000-0000-000000000012', p.id, 'deny' from public.permissions p where p.key = 'SEND_QUOTATION';

set local role authenticated;
select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a2');
select throws_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000016', 'Renamed', null)$$,
  '42501', 'permission denied: the user is outside the part of the organisation you manage',
  'a member who has not signed in yet is under the same reach rule: only their own first sign-in passes it');
select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000013', 'Seller', '+20100000031')$$,
  'a manager who lacks one of the member''s keys still edits their details');
select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000013', false, 'No')$$,
  '42501', 'permission denied: the member holds the employee role, which carries keys you do not hold',
  'but does not turn them off');
select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000099', false)$$, 'P0001', 'target user is not in your tenant',
  'an unknown member is refused, not passed over');
select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000021', false)$$, 'P0001', 'target user is not in your tenant',
  'and so is a member of another company');

select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a6');
select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000013', false)$$, 'P0001', 'no active tenant for caller',
  'a login without a membership turns nobody off');
select throws_ok(
  $$select pg_temp.past_rls('update public.users set auth_user_id = ''c2290000-0000-0000-0000-0000000000a6'', tenant_id = ''c2290000-0000-0000-0000-000000000002'' where id = ''c2290000-0000-0000-0000-000000000016''')$$,
  '42501', 'permission denied: MANAGE_USERS', 'the first sign-in does not move the membership to another company');
select lives_ok(
  $$select pg_temp.past_rls('update public.users set auth_user_id = ''c2290000-0000-0000-0000-0000000000a6'' where id = ''c2290000-0000-0000-0000-000000000016''')$$,
  'the first sign-in itself links the membership');

select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
select pg_temp.past_rls('insert into public.users (id, tenant_id, full_name, email, auth_user_id) values
  (''c2290000-0000-0000-0000-000000000017'', ''c2290000-0000-0000-0000-000000000001'', ''Joined'', ''joined229@example.com'', ''c2290000-0000-0000-0000-0000000000a7''),
  (''c2290000-0000-0000-0000-000000000018'', ''c2290000-0000-0000-0000-000000000001'', ''Invited'', ''invited229@example.com'', null)');
select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000017')).payload,
  '{"email": "joined229@example.com", "has_auth_link": true}'::jsonb, 'a new member is recorded, with a login');
select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000018')).payload,
  '{"email": "invited229@example.com", "has_auth_link": false}'::jsonb, 'or without one');
select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000018')).severity_code, 'info', 'as an ordinary event');

select throws_ok($$select public.update_company_details('Phone Travel Co', null, 'x+20212345678', null)$$,
  '22023', 'the phone number is not valid', 'a phone number with text before it is refused');
select throws_ok($$select public.update_company_details('Phone Travel Co', null, '+20212345678x', null)$$,
  '22023', 'the phone number is not valid', 'and with text after it');
select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'a b@c.example')$$,
  '22023', 'the email address is not valid', 'an email address with text before it is refused');
select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'a@b.example x')$$,
  '22023', 'the email address is not valid', 'and with text after it');
update public.tenants set legal_name = legal_name where id = 'c2290000-0000-0000-0000-000000000001';
select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 4, 'a save that changes nothing records nothing');
reset role;

select ok((select bool_and(p.prosecdef) from pg_proc p
           where p.oid in ('app.emit_membership_change()'::regprocedure, 'app.emit_company_details_change()'::regprocedure)),
  'the records are written as the table owner: no member needs a right on the event log for them');
select is((select count(*)::int from regexp_matches(pg_get_functiondef('app.set_user_active(uuid, boolean, text)'::regprocedure),
             'set_config\(''app\.transition_reason'', [^;]*, true\)', 'g')), 2,
  'the reason lives for the transaction only: a pooled connection never carries it to the next request');

select * from finish();
rollback;
