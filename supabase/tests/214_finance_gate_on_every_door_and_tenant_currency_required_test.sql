-- pgTAP: SPEC-365 -- the finance gate holds on every door into execution, and every tenant is created with its currency.
-- ATTACK-CLASSES: AUTH STATE BUSINESS PRIVILEGE
-- G29: app.advance_booking_item checked finance approval only on confirmed -> in_progress. A finance-gated item could
--   still reach completed straight from draft or confirmed, through the RPC and through a direct UPDATE, because the
--   status-transition trigger does not look at approval. The trigger booking_items_finance_gate now refuses every
--   entry into in_progress or completed while approval is required and not approved; session-less writers stay exempt.
-- G30: app.provision_tenant accepted a tenant with no default currency, which quotations need. It now refuses one.
-- Each RAISE has an assertion here that fails when the RAISE is removed.
create extension if not exists pgtap with schema extensions;

begin;
select plan(24);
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
-- stage puts the item into a state session-less (claims cleared, role reset) and restores the caller afterwards.
create function pg_temp.stage(p_status text, p_required boolean, p_approval text) returns void language plpgsql as $t$
begin
  perform set_config('l.cl', coalesce(current_setting('request.jwt.claims', true), ''), true);
  perform set_config('request.jwt.claims', '', true);
  reset role;
  update public.booking_items
     set base_status_code = p_status, finance_approval_required = p_required, finance_approval_status_code = p_approval
   where id = current_setting('l.i')::uuid;
  perform set_config('request.jwt.claims', current_setting('l.cl'), true);
  set local role authenticated;
end $t$;
insert into auth.users (id, email, email_confirmed_at) values
  ('c3650000-0000-0000-0000-0000000000b1','owner@spec365.test',now());
insert into public.tenants (id, name, slug, status) values ('c3650000-0000-0000-0000-000000000002','Spec365 Live','spec365-live','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select 'c3650000-0000-0000-0000-000000000002', sp.id, 'active' from public.subscription_plans sp where sp.plan_code='enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('c3650000-0000-0000-0000-0000000000e1','c3650000-0000-0000-0000-000000000002','HQ','spec365-hq');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c3650000-0000-0000-0000-0000000000f1','c3650000-0000-0000-0000-000000000002','c3650000-0000-0000-0000-0000000000e1','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c3650000-0000-0000-0000-000000000021','c3650000-0000-0000-0000-000000000002','Owner','owner@spec365.test',true,'c3650000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c3650000-0000-0000-0000-000000000002','c3650000-0000-0000-0000-000000000021','c3650000-0000-0000-0000-0000000000e1','c3650000-0000-0000-0000-0000000000f1',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select 'c3650000-0000-0000-0000-000000000002', 'c3650000-0000-0000-0000-000000000021', r.id, 'tenant' from public.roles r where r.code='owner';
select set_config('request.jwt.claims','{"sub":"c3650000-0000-0000-0000-0000000000b1","aal":"aal2"}',true);
set local role authenticated;
select set_config('l.c', app.create_customer('person','Spec365 Customer', p_primary_phone=>'+20100000365')::text, true);
select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Spec365 trip', p_branch_id=>'c3650000-0000-0000-0000-0000000000e1', p_department_id=>'c3650000-0000-0000-0000-0000000000f1')::text, true);
select set_config('l.i', app.create_booking_item(current_setting('l.b')::uuid,'umrah','EGP',100,200)::text, true);
-- END FIXTURE

-- 1-3. Structure: one BEFORE UPDATE row trigger, a pinned search_path, no SECURITY DEFINER, not executable by public.
select is(
  (select count(*)::int from pg_trigger t
    where t.tgrelid = 'public.booking_items'::regclass and t.tgname = 'booking_items_finance_gate' and not t.tgisinternal
      and (t.tgtype & 1) <> 0 and (t.tgtype & 2) <> 0 and (t.tgtype & 16) <> 0 and (t.tgtype & 4) = 0),
  1, 'booking_items_finance_gate is a BEFORE UPDATE row trigger');
select is(
  (select array_to_string(p.proconfig, ',') || '|' || p.prosecdef::text from pg_proc p
    where p.oid = 'app.guard_booking_item_finance_gate()'::regprocedure),
  'search_path=""|false', 'the gate function pins search_path and runs as the caller');
select ok(not has_function_privilege('public', 'app.guard_booking_item_finance_gate()', 'execute'),
  'the gate function is not executable by public');

-- 4-13. G29 refusals as a signed-in owner, on both doors, from every state into in_progress or completed.
select is(pg_temp.t365($p$select pg_temp.stage('draft', true, null);$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'RPC draft -> completed is refused by the gate while approval is required');
select is(pg_temp.t365($p$select pg_temp.stage('draft', true, null);$p$,
  $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'direct UPDATE draft -> completed is refused by the gate');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'pending');$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'RPC confirmed -> completed is refused while approval is pending');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'pending');$p$,
  $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'direct UPDATE confirmed -> completed is refused while approval is pending');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'rejected');$p$,
  $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'direct UPDATE confirmed -> in_progress is refused when approval was rejected');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'in_progress')$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.advance_booking_item$m$,
  'RPC confirmed -> in_progress keeps its own earlier refusal, same message');
select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, null);$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'RPC in_progress -> completed is refused when the requirement was set after execution began');
select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, 'pending');$p$,
  $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
  $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
  'direct UPDATE in_progress -> completed is refused');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
  $q$update public.booking_items set base_status_code = 'completed', finance_approval_status_code = 'approved' where id = current_setting('l.i')::uuid$q$),
  'OK365|SUCCESS|',
  'a holder of APPROVE_FINANCE may approve and execute in one UPDATE: the gate reads NEW, guard_financials governs who approves');
select is(
  (select base_status_code from public.booking_items where id = current_setting('l.i')::uuid),
  'draft', 'every refused attempt left the item in draft');

-- 14-20. What still works.
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'approved');$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
  'OK365|SUCCESS|', 'RPC confirmed -> completed passes once approval is approved');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'approved');$p$,
  $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
  'OK365|SUCCESS|', 'direct UPDATE confirmed -> in_progress passes once approval is approved');
select is(pg_temp.t365($p$select pg_temp.stage('draft', false, null);$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
  'OK365|SUCCESS|', 'an item that needs no approval completes from draft as before');
select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, null);$p$,
  $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
  'OK365|SUCCESS|', 'an UPDATE that does not change the status is not refused');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
  $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'cancelled', p_cancellation_reason_code => (select code from public.catalog_values where catalog_type_code = 'booking_cancellation_reason_code' limit 1))$q$),
  'OK365|SUCCESS|', 'a gated item can still be cancelled');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null); select set_config('request.jwt.claims', '', true); reset role;$p$,
  $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
  'OK365|SUCCESS|', 'a session-less writer is exempt, as for the status-transition trigger');
select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null); select set_config('request.jwt.claims','{"sub":"c3650000-0000-0000-0000-00000000dead","aal":"aal2"}',true);$p$,
  $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid returning 1$q$),
  'OK365|SUCCESS|', 'a stranger session reaches no row to complete (RLS), so no gated item moves');

-- 21-24. G30: a tenant is provisioned only with its currency named.
reset role;
select set_config('request.jwt.claims', '', true);
select is(pg_temp.t365('select 1',
  $q$select * from app.provision_tenant('Spec365 NoCur', 'spec365-nocur', 'nocur@spec365.test', 'No Cur')$q$),
  $m$P0001|a default currency is required to provision a tenant|app.provision_tenant$m$,
  'provisioning without a currency is refused');
select is(pg_temp.t365('select 1',
  $q$select * from app.provision_tenant('Spec365 Blank', 'spec365-blank', 'blank@spec365.test', 'Blank', p_default_currency_code => '  ')$q$),
  $m$P0001|a default currency is required to provision a tenant|app.provision_tenant$m$,
  'provisioning with a blank currency is refused');
select lives_ok(
  $q$select * from app.provision_tenant('Spec365 Egp', 'spec365-egp', 'egp@spec365.test', 'Egp Owner', p_default_currency_code => 'EGP')$q$,
  'provisioning with a currency succeeds');
select is((select default_currency_code from public.tenants where slug = 'spec365-egp'), 'EGP',
  'the provisioned tenant carries the named currency');

select * from finish();
rollback;
