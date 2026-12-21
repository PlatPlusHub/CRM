-- F2 extension items 5 and 2 (2026-12-21): the settings a company chooses for itself, and which reminders
-- each employee wants.
-- FOUND (local stack at 57bd5f1): no tenant settings row, no reminder choice, lead days fixed or absent.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(41);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- One line per settings row the caller can read: logo:licence:expiry:payment:quotation.
create function pg_temp.settings() returns text language sql as $$
  select string_agg(coalesce(s.logo_path, '-') || ':' || coalesce(s.licence_number, '-') || ':' || s.expiry_lead_days::text || ':'
                    || s.payment_lead_days || ':' || s.quotation_lead_days, ' | ')
  from public.tenant_settings s;
$$;
create function pg_temp.choices() returns text language sql as $$
  select string_agg(p.notification_type_code || ':' || p.is_enabled, ' | ' order by p.notification_type_code)
  from public.user_reminder_preferences p;
$$;
grant execute on function pg_temp.settings() to authenticated;
grant execute on function pg_temp.choices() to authenticated;

insert into auth.users (id, email) values
  ('c2210000-0000-0000-0000-0000000000a1','owner221@example.com'),
  ('c2210000-0000-0000-0000-0000000000a2','empa221@example.com'),
  ('c2210000-0000-0000-0000-0000000000a3','empb221@example.com'),
  ('c2210000-0000-0000-0000-0000000000b1','rival221@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2210000-0000-0000-0000-000000000001','Settings Travel','settings-travel-221','active','EGP'),
  ('c2210000-0000-0000-0000-000000000002','Rival Travel','rival-travel-221','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2210000-0000-0000-0000-00000000000c','c2210000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2210000-0000-0000-0000-0000000000c1','c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2210000-0000-0000-0000-0000000000c3','c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2210000-0000-0000-0000-000000000011','c2210000-0000-0000-0000-000000000001','Owner','owner221@example.com',true,'c2210000-0000-0000-0000-0000000000a1'),
  ('c2210000-0000-0000-0000-000000000012','c2210000-0000-0000-0000-000000000001','Emp A','empa221@example.com',true,'c2210000-0000-0000-0000-0000000000a2'),
  ('c2210000-0000-0000-0000-000000000013','c2210000-0000-0000-0000-000000000001','Emp B','empb221@example.com',true,'c2210000-0000-0000-0000-0000000000a3'),
  ('c2210000-0000-0000-0000-000000000021','c2210000-0000-0000-0000-000000000002','Rival','rival221@example.com',true,'c2210000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
from (values ('c2210000-0000-0000-0000-000000000001'::uuid,'c2210000-0000-0000-0000-000000000011'::uuid,'c2210000-0000-0000-0000-00000000000a'::uuid,'c2210000-0000-0000-0000-0000000000c1'::uuid),
             ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000012','c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-0000000000c1'),
             ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000013','c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-0000000000c1'),
             ('c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-000000000021','c2210000-0000-0000-0000-00000000000c','c2210000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2210000-0000-0000-0000-000000000001'::uuid,'c2210000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000012','employee'),
             ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000013','employee'),
             ('c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

-- The surface.
select ok((select bool_and(p.prosecdef) from pg_proc p
           where p.oid in ('app.set_tenant_settings(text,text,integer[],integer,integer)'::regprocedure,
                           'app.set_my_reminder_preference(text,boolean)'::regprocedure))
          and not (select bool_or(p.prosecdef) from pg_proc p
           where p.oid in ('public.set_tenant_settings(text,text,integer[],integer,integer)'::regprocedure,
                           'public.set_my_reminder_preference(text,boolean)'::regprocedure)),
          'the two app functions are SECURITY DEFINER and their public wrappers SECURITY INVOKER');
select ok(has_function_privilege('authenticated', 'public.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
          and has_function_privilege('authenticated', 'public.set_my_reminder_preference(text,boolean)', 'execute')
          and not has_function_privilege('anon', 'public.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
          and not has_function_privilege('anon', 'public.set_my_reminder_preference(text,boolean)', 'execute')
          and not has_function_privilege('anon', 'app.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
          and not has_function_privilege('anon', 'app.set_my_reminder_preference(text,boolean)', 'execute'),
          'authenticated may call both and anon neither');
select ok((select bool_and(c.relrowsecurity
                           and has_table_privilege('authenticated', c.oid, 'select')
                           and not has_table_privilege('authenticated', c.oid, 'insert')
                           and not has_table_privilege('authenticated', c.oid, 'update')
                           and not has_table_privilege('authenticated', c.oid, 'delete')
                           and not has_table_privilege('anon', c.oid, 'select'))
           from pg_class c where c.oid in ('public.tenant_settings'::regclass, 'public.user_reminder_preferences'::regclass)),
          'both tables have RLS, authenticated reads only, anon nothing: every write goes through the RPC');
select is((select count(*) from public.catalog_values v
           where v.catalog_type_code = 'notification_type' and v.is_active and v.tenant_id is null
             and v.code in ('passport_expiry','document_expiry','payment_due','ticketing_deadline','quotation_expiry')), 5::bigint,
          'every reminder kind is an active notification type');

-- No session.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody changes settings');
select throws_ok($$ select public.set_my_reminder_preference('payment_due', false) $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody makes a reminder choice');
reset role;

-- An employee.
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                 '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee cannot change the company settings');
select throws_ok($$ insert into public.tenant_settings (tenant_id) values ('c2210000-0000-0000-0000-000000000001') $$,
                 '42501', 'permission denied for table tenant_settings', 'no direct write to the settings');
select throws_ok($$ insert into public.user_reminder_preferences (tenant_id, user_id, notification_type_code, is_enabled)
                    values ('c2210000-0000-0000-0000-000000000001', 'c2210000-0000-0000-0000-000000000013', 'payment_due', false) $$,
                 '42501', 'permission denied for table user_reminder_preferences', 'no direct write to the choices, so no choice for somebody else');
reset role;

-- The owner without the second factor.
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                 '42501', 'multi-factor authentication required for this role', 'the settings need the second factor');
reset role;

-- The owner with it.
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.set_tenant_settings(null, null, null, 7, 2) $$,
                 '22023', 'the reminder lead days are required', 'the expiry days are required');
select throws_ok($$ select public.set_tenant_settings(null, null, '{}', 7, 2) $$,
                 '22023', 'at least one expiry reminder day is required', 'an empty list of expiry days is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{30,0}', 7, 2) $$, '23514', null, 'a zero expiry day is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{366}', 7, 2) $$, '23514', null, 'an expiry day beyond a year is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, array[30,null], 7, 2) $$, '23514', null, 'an empty expiry day is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{1,2,3,4,5,6}', 7, 2) $$, '23514', null, 'six expiry days are refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 0, 2) $$, '23514', null, 'a zero payment day is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 31) $$, '23514', null, 'a quotation day beyond a month is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 91, 2) $$, '23514', null, 'a payment day beyond ninety is refused');
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 0) $$, '23514', null, 'a zero quotation day is refused');
select throws_ok($$ select public.set_tenant_settings(repeat('x', 501), null, '{30}', 7, 2) $$, '23514', null, 'a logo path beyond 500 characters is refused');
select throws_ok($$ select public.set_tenant_settings(null, repeat('9', 101), '{30}', 7, 2) $$, '23514', null, 'a licence number beyond 100 characters is refused');
select is(pg_temp.settings(), null, 'nothing was stored by the refused calls');
select public.set_tenant_settings('  ', ' EG-1234 ', '{7,60,30,60}', 5, 3);
select is(pg_temp.settings(), '-:EG-1234:{60,30,7}:5:3', 'days are stored once each, longest first; text is trimmed and blank text is empty');
select is(public.set_tenant_settings('logos/a.png', null, '{45}', 10, 1), (select s.id from public.tenant_settings s),
          'saving again changes the same row');
select is(pg_temp.settings(), 'logos/a.png:-:{45}:10:1', 'and replaces the whole set');
select public.set_tenant_settings(null, null, '{1,2,3,4,365}', 90, 30);
select is(pg_temp.settings(), '-:-:{365,4,3,2,1}:90:30', 'the largest allowed values are accepted');
select public.set_tenant_settings('logos/a.png', null, '{45}', 10, 1);
select is((select s.created_by from public.tenant_settings s), 'c2210000-0000-0000-0000-000000000011'::uuid, 'the row names who first saved it');
reset role;

-- Employees read the settings and keep their own choices.
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.settings(), 'logos/a.png:-:{45}:10:1', 'an employee reads the company settings');
select throws_ok($$ select public.set_my_reminder_preference('payment_due', null) $$,
                 '22023', 'the reminder kind and the choice are required', 'the choice is required');
select throws_ok($$ select public.set_my_reminder_preference('security_alert', false) $$,
                 '23514', null, 'a security alert cannot be switched off');
select public.set_my_reminder_preference('payment_due', false);
select public.set_my_reminder_preference('passport_expiry', false);
select is(public.set_my_reminder_preference('passport_expiry', true),
          (select p.id from public.user_reminder_preferences p where p.notification_type_code = 'passport_expiry'), 'choosing again changes the same row');
select is(pg_temp.choices(), 'passport_expiry:true | payment_due:false', 'an employee sees their own choices');
reset role;
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a3');
set local role authenticated;
select is(pg_temp.choices(), null, 'a colleague does not see them');
reset role;

-- The rival tenant.
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is(pg_temp.settings(), null, 'another tenant sees no settings of this one');
select public.set_tenant_settings(null, 'RIVAL-9', '{15}', 4, 4);
select is(pg_temp.settings(), '-:RIVAL-9:{15}:4:4', 'and saves only its own');
reset role;
select is((select s.licence_number from public.tenant_settings s where s.tenant_id = 'c2210000-0000-0000-0000-000000000001'), null,
          'the first tenant''s row is untouched');

-- The rows keep their identity, and an expired subscription stops writes.
select throws_ok($$ update public.tenant_settings set created_at = now() - interval '1 day' where tenant_id = 'c2210000-0000-0000-0000-000000000001' $$,
                 '23514', 'the tenant and origin of the settings cannot change', 'the origin of the settings is fixed');
select throws_ok($$ update public.user_reminder_preferences set user_id = 'c2210000-0000-0000-0000-000000000013'
                    where tenant_id = 'c2210000-0000-0000-0000-000000000001' and notification_type_code = 'payment_due' $$,
                 '23514', 'the employee and kind of a reminder choice cannot change', 'a choice cannot be moved to a colleague');
update public.subscriptions set subscription_status_code = 'read_only' where tenant_id = 'c2210000-0000-0000-0000-000000000001';
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.set_my_reminder_preference('payment_due', true) $$,
                 '42501', 'subscription state "read_only" does not permit writes on public.user_reminder_preferences (reads remain available so the tenant can inspect and export its own data)',
                 'a read-only subscription stops the choice');
reset role;
select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                 '42501', 'subscription state "read_only" does not permit writes on public.tenant_settings (reads remain available so the tenant can inspect and export its own data)',
                 'and the settings');
reset role;

select finish();
rollback;
