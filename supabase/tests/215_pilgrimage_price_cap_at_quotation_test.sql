-- pgTAP: F1 item 2 -- the ministry price cap for a Hajj or Umrah quotation line, checked by the database.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- A tenant sets caps per service, pilgrimage category, currency and sales window (MANAGE_TENANT_SETTINGS, MFA where
-- the role needs it). Once a service has an active cap today, every hajj/umrah line of that service needs a category
-- with a cap in its currency and a unit price at or under the lowest such cap, on every door (RPC, direct write,
-- session-less write). Each RAISE added by 20261219110000 has an assertion here that fails when it is removed.
create extension if not exists pgtap with schema extensions;

begin;
select plan(37);
-- t365 runs a prepared state and a call in one subtransaction that is always undone and returns the call's
-- sqlstate|message|refusing function (the innermost context frame), or OK365|SUCCESS|.
create function pg_temp.t365(p_prep text, p_call text) returns text language plpgsql as $t$
declare v text; c text;
begin
  begin
    execute p_prep; execute p_call;
    raise exception using errcode = 'OK365', message = 'SUCCESS';
  exception when others then
    get stacked diagnostics c = pg_exception_context;
    v := sqlstate || '|' || sqlerrm || '|' || coalesce(substring(split_part(c, E'\n', 1) from 'function ([a-z_]+[.][a-z_]+)[(]'), '');
  end;
  return v;
end $t$;
create function pg_temp.as_user(p_sub text, p_aal text) returns void language plpgsql as $t$
begin
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', p_aal)::text, true);
  set local role authenticated;
end $t$;

insert into auth.users (id, email, email_confirmed_at) values
  ('c3660000-0000-0000-0000-0000000000b1','owner@price-cap.test',now()),
  ('c3660000-0000-0000-0000-0000000000b2','employee@price-cap.test',now()),
  ('c3660000-0000-0000-0000-0000000000b3','other@price-cap.test',now());
insert into public.tenants (id, name, slug, status) values
  ('c3660000-0000-0000-0000-000000000002','Price Cap Agency','price-cap-agency','active'),
  ('c3660000-0000-0000-0000-000000000003','Other Agency','price-cap-other','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.subscription_plans sp,
  (values ('c3660000-0000-0000-0000-000000000002'::uuid), ('c3660000-0000-0000-0000-000000000003'::uuid)) t(id)
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-000000000002','HQ','price-cap-hq'),
  ('c3660000-0000-0000-0000-0000000000e2','c3660000-0000-0000-0000-000000000003','HQ','price-cap-other-hq');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c3660000-0000-0000-0000-0000000000f1','c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-0000000000e1','sales','Sales'),
  ('c3660000-0000-0000-0000-0000000000f2','c3660000-0000-0000-0000-000000000003','c3660000-0000-0000-0000-0000000000e2','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c3660000-0000-0000-0000-000000000021','c3660000-0000-0000-0000-000000000002','Owner','owner@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b1'),
  ('c3660000-0000-0000-0000-000000000022','c3660000-0000-0000-0000-000000000002','Employee','employee@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b2'),
  ('c3660000-0000-0000-0000-000000000023','c3660000-0000-0000-0000-000000000003','Other Owner','other@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b3');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-000000000021','c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-0000000000f1',true),
  ('c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-000000000022','c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-0000000000f1',true),
  ('c3660000-0000-0000-0000-000000000003','c3660000-0000-0000-0000-000000000023','c3660000-0000-0000-0000-0000000000e2','c3660000-0000-0000-0000-0000000000f2',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select x.t, x.u, r.id, 'tenant' from public.roles r join (values
  ('c3660000-0000-0000-0000-000000000002'::uuid,'c3660000-0000-0000-0000-000000000021'::uuid,'owner'),
  ('c3660000-0000-0000-0000-000000000002'::uuid,'c3660000-0000-0000-0000-000000000022'::uuid,'employee'),
  ('c3660000-0000-0000-0000-000000000003'::uuid,'c3660000-0000-0000-0000-000000000023'::uuid,'owner')) x(t, u, code)
  on r.code = x.code;

select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1', 'aal2');
select set_config('l.c', app.create_customer('person','Price Cap Customer', p_primary_phone=>'+20100000366')::text, true);
select set_config('l.q', app.create_quotation(current_setting('l.c')::uuid,'EGP',null,null,'Q366-EGP')::text, true);
select set_config('l.u', app.create_quotation(current_setting('l.c')::uuid,'USD',null,null,'Q366-USD')::text, true);
-- A hajj line priced before any cap existed; a later edit of its description must still work.
select set_config('l.old', public.add_quotation_item(current_setting('l.q')::uuid,'hajj',999999,1,'priced before caps')::text, true);
select set_config('l.today', ((now() at time zone 'Africa/Cairo')::date)::text, true);
-- END FIXTURE

-- 1-6. Structure.
select ok((select relrowsecurity from pg_class where oid = 'public.pilgrimage_price_caps'::regclass),
  'pilgrimage_price_caps has row level security');
select is(
  (select string_agg(array_to_string(p.proconfig, ',') || '|' || p.prosecdef::text, ';' order by p.proname) from pg_proc p
    where p.oid in ('app.guard_quotation_item_price_cap()'::regprocedure, 'app.guard_pilgrimage_price_cap_change()'::regprocedure)),
  'search_path=""|false;search_path=""|false', 'both guards pin search_path and run as the caller');
select ok(not has_function_privilege('public', 'app.guard_quotation_item_price_cap()', 'execute')
      and not has_function_privilege('public', 'app.guard_pilgrimage_price_cap_change()', 'execute'),
  'neither guard is executable by public');
select ok(not has_table_privilege('authenticated', 'public.pilgrimage_price_caps', 'delete')
      and not has_table_privilege('anon', 'public.pilgrimage_price_caps', 'select'),
  'no delete for members and nothing for anon: a wrong cap is deactivated');
select is(
  (select count(*)::int from pg_trigger t
    where t.tgrelid = 'public.quotation_items'::regclass and t.tgname = 'quotation_items_guard_price_cap' and not t.tgisinternal
      and (t.tgtype & 1) <> 0 and (t.tgtype & 2) <> 0 and (t.tgtype & 4) <> 0 and (t.tgtype & 16) <> 0),
  1, 'quotation_items_guard_price_cap is a BEFORE INSERT OR UPDATE row trigger');
select ok(to_regprocedure('public.add_quotation_item(uuid,text,numeric,numeric,text)') is null
      and has_function_privilege('authenticated', 'public.add_quotation_item(uuid,text,numeric,numeric,text,text)', 'execute')
      and not has_function_privilege('anon', 'public.add_quotation_item(uuid,text,numeric,numeric,text,text)', 'execute'),
  'add_quotation_item has one signature, with the category, for members only');

-- 7. With no cap configured, nothing is checked.
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',500000)$q$),
  'OK365|SUCCESS|', 'no cap configured: a hajj line at any price and no category is accepted');

-- 8-15. Who may write a cap.
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
  $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
  '42501|permission denied: MANAGE_TENANT_SETTINGS|app.authorize',
  'an employee without MANAGE_TENANT_SETTINGS cannot set a cap (the guard refuses before RLS checks the row)');
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1','aal1');$p$,
  $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
  '42501|multi-factor authentication required for this role|app.authorize',
  'the owner without MFA cannot set a cap: the guard calls authorize');
select is(pg_temp.t365('select 1',
  $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','transport','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
  '23514|new row for relation "pilgrimage_price_caps" violates check constraint "pilgrimage_price_caps_service_type_code_check"|',
  'a cap is only for hajj or umrah');
select is(pg_temp.t365('select 1',
  $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date - 1,1,'decree')$q$),
  '23514|new row for relation "pilgrimage_price_caps" violates check constraint "pilgrimage_price_caps_window_check"|',
  'a window cannot end before it starts');
select ok(pg_temp.t365('select 1',
  $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','hajj','gold','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$) ~ '^23514\|.*\|app[.]enforce_catalog_codes$',
  'a cap names a category from the pilgrimage_category catalog');

-- The caps used below, written by the owner with MFA:
--   hajj economy EGP 100000 (current), hajj economy EGP 120000 (current, the lower one wins),
--   hajj vip EGP 50000 (deactivated), hajj premium EGP 70000 (window in the past). No umrah cap.
select lives_ok($q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference, is_active) values
  ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,100000,'Ministry decree 1/1448',true),
  ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448 (old list)',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,120000,'Ministry decree 0/1448',true),
  ('c3660000-0000-0000-0000-000000000002','hajj','vip','EGP','Hajj 1448',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,50000,'Ministry decree 1/1448',false),
  ('c3660000-0000-0000-0000-000000000002','hajj','premium','EGP','Hajj 1447',current_setting('l.today')::date - 400,current_setting('l.today')::date - 31,70000,'Ministry decree 1/1447',true)$q$,
  'the owner with MFA sets caps');
select is(pg_temp.t365('select 1',
  $q$update public.pilgrimage_price_caps set created_by = 'c3660000-0000-0000-0000-000000000022' where program_category_code = 'vip'$q$),
  '23514|a price cap keeps its tenant, author and creation time|app.guard_pilgrimage_price_cap_change',
  'a cap keeps its author');
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
  $q$do $d$ begin update public.pilgrimage_price_caps set cap_amount = 1;
     if found then raise exception 'an employee changed a cap'; end if; end $d$$q$),
  'OK365|SUCCESS|', 'an employee reaches no cap to change');

-- 16-18. Tenancy.
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b3','aal2');$p$,
  $q$do $d$ begin if exists (select 1 from public.pilgrimage_price_caps) then raise exception 'another tenant sees caps'; end if; end $d$$q$),
  'OK365|SUCCESS|', 'another tenant sees none of these caps');
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
  $q$do $d$ begin if (select count(*) from public.pilgrimage_price_caps) <> 4 then raise exception 'members do not read the caps'; end if; end $d$$q$),
  'OK365|SUCCESS|', 'every member of the tenant reads its caps');
select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b3','aal2');
select throws_ok($q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
  values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$,
  '42501', 'new row violates row-level security policy for table "pilgrimage_price_caps"',
  'the owner of another tenant, with MFA, cannot write a cap into this tenant');
select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1','aal2');

-- 19-28. Refusals at quotation time.
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100000.01,1,null,'economy')$q$),
  '23514|price above the hajj cap for category economy: 100000.0100 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
  'a hajj line one piastre above the lowest current cap is refused');
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',110000,1,null,'economy')$q$),
  '23514|price above the hajj cap for category economy: 110000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
  'the lower of two current caps wins, for an employee as for the owner');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',50000)$q$),
  '23514|a hajj line needs a pilgrimage category: a price cap is set for this season|app.guard_quotation_item_price_cap',
  'a hajj line without a category is refused once a cap exists');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.u')::uuid,'hajj',100,1,null,'economy')$q$),
  '23514|no hajj price cap for category economy in USD this season|app.guard_quotation_item_price_cap',
  'a line in a currency with no cap is refused, never converted');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'vip')$q$),
  '23514|no hajj price cap for category vip in EGP this season|app.guard_quotation_item_price_cap',
  'a deactivated cap does not count');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'premium')$q$),
  '23514|no hajj price cap for category premium in EGP this season|app.guard_quotation_item_price_cap',
  'a cap whose window has passed does not count');
select ok(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'gold')$q$) ~ '^23514\|.*\|app[.]enforce_catalog_codes$',
  'a line names a category from the pilgrimage_category catalog');
select is(pg_temp.t365('select 1',
  $q$update public.quotation_items set unit_price = 150000, total_amount = 150000 where id = current_setting('l.old')::uuid$q$),
  '23514|a hajj line needs a pilgrimage category: a price cap is set for this season|app.guard_quotation_item_price_cap',
  'repricing an old uncategorised line by direct UPDATE is checked');
select is(pg_temp.t365('select 1',
  $q$update public.quotation_items set unit_price = 150000, total_amount = 150000, program_category_code = 'economy' where id = current_setting('l.old')::uuid$q$),
  '23514|price above the hajj cap for category economy: 150000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
  'a direct UPDATE above the cap is refused');
select is(pg_temp.t365($p$select set_config('request.jwt.claims', '', true); reset role;$p$,
  $q$insert into public.quotation_items (tenant_id, quotation_id, service_type_code, quantity, unit_price, total_amount, currency_code, program_category_code)
     values ('c3660000-0000-0000-0000-000000000002', current_setting('l.q')::uuid, 'hajj', 1, 200000, 200000, 'EGP', 'economy')$q$),
  '23514|price above the hajj cap for category economy: 200000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
  'a session-less writer is checked too: the cap binds every door');

-- 29-35. What still works.
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100000,2,null,'economy')$q$),
  'OK365|SUCCESS|', 'a hajj line exactly at the cap is accepted (the cap is per person, quantity is not capped)');
select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal1');$p$,
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',85000,1,'room of four','economy')$q$),
  'OK365|SUCCESS|', 'an employee prices a line under the cap');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'umrah',999999)$q$),
  'OK365|SUCCESS|', 'umrah has no cap, so an umrah line is not checked');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hotel',999999)$q$),
  'OK365|SUCCESS|', 'a non-pilgrimage line is not checked');
select is(pg_temp.t365('select 1',
  $q$update public.quotation_items set description = 'kept as quoted' where id = current_setting('l.old')::uuid$q$),
  'OK365|SUCCESS|', 'editing the description of a line priced before the cap is not refused');
select is(pg_temp.t365('select 1',
  $q$select public.add_quotation_item(p_quotation_id => current_setting('l.q')::uuid, p_service_type_code => 'visa', p_quantity => 1, p_unit_price => 10, p_description => 'named call as the web sends it')$q$),
  'OK365|SUCCESS|', 'the web call without the category still works');
select is(pg_temp.t365($p$update public.pilgrimage_price_caps set is_active = false where service_type_code = 'hajj';$p$,
  $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',999999)$q$),
  'OK365|SUCCESS|', 'when every hajj cap is deactivated, hajj lines are no longer checked');

-- 36-37. The stored category and the totals.
select set_config('l.new', public.add_quotation_item(current_setting('l.q')::uuid,'hajj',90000,1,null,'economy')::text, true);
select is(
  (select program_category_code from public.quotation_items where id = current_setting('l.new')::uuid),
  'economy', 'the RPC stores the category on the line');
select is(
  (select total_amount from public.quotations where id = current_setting('l.q')::uuid),
  (select sum(total_amount) from public.quotation_items where quotation_id = current_setting('l.q')::uuid),
  'the quotation total still follows its lines');

select * from finish();
rollback;
