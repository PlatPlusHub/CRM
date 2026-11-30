-- pgTAP: a client write is applied once, and the credit ceiling is read only through its door (DC-2, CUST-18, FE-3).
-- ATTACK-CLASSES: TENANT AUTH STATE INPUT CONCURRENCY BUSINESS
-- DC-2: a keyed `create_lead` or `record_lead_interaction` replayed with the same key and the same request returns the
--   first result and writes nothing more; the same key with another request or another operation is refused (22023);
--   keys are scoped to the caller's own tenant and user; a mapping cannot be forged onto another member's row; every
--   helper refuses a caller with no active tenant; a null key is the old behaviour. The table has no client door and
--   refuses UPDATE and DELETE. Two overlapping sessions are proven outside pgTAP (the FE-3 race check), since one
--   pgTAP session cannot overlap itself; the primary key holds the line even without the lock.
-- CUST-18: `authenticated` reads every customer column except the two credit columns, which it is refused
--   (42501), including through `select *`; the ceiling is read through `public.customer_credit`.
create extension if not exists pgtap with schema extensions;

begin;
select plan(38);
-- e runs one call in a subtransaction and returns sqlstate|message; the handler undoes any write either way.
create function pg_temp.e(p_call text) returns text language plpgsql as $t$
declare v text;
begin
  begin
    execute p_call;
    raise exception using errcode = 'OK199', message = 'SUCCESS';
  exception when others then v := sqlstate || '|' || sqlerrm;
  end;
  return v;
end $t$;
create function pg_temp.as_user(p_sub text) returns void language sql as $a$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
$a$;

insert into auth.users (id, email, email_confirmed_at) values
  ('c1990000-0000-0000-0000-0000000000b1','owner-a@spec345.test',now()),
  ('c1990000-0000-0000-0000-0000000000b2','emp-a@spec345.test',now()),
  ('c1990000-0000-0000-0000-0000000000b3','owner-b@spec345.test',now());
insert into public.tenants (id, name, slug, status) values
  ('c1990000-0000-0000-0000-00000000000a','Spec345 A','spec345-a','active'),
  ('c1990000-0000-0000-0000-00000000000b','Spec345 B','spec345-b','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp,
  unnest(array['c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-00000000000b'::uuid]) t
where sp.plan_code='enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-00000000000a','HQ A','spec345-hq-a'),
  ('c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-00000000000b','HQ B','spec345-hq-b');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c1990000-0000-0000-0000-0000000000f1','c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-0000000000e1','sales','Sales A'),
  ('c1990000-0000-0000-0000-0000000000f2','c1990000-0000-0000-0000-00000000000b','c1990000-0000-0000-0000-0000000000e2','sales','Sales B');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c1990000-0000-0000-0000-000000000021','c1990000-0000-0000-0000-00000000000a','Owner A','owner-a@spec345.test',true,'c1990000-0000-0000-0000-0000000000b1'),
  ('c1990000-0000-0000-0000-000000000022','c1990000-0000-0000-0000-00000000000a','Emp A','emp-a@spec345.test',true,'c1990000-0000-0000-0000-0000000000b2'),
  ('c1990000-0000-0000-0000-000000000023','c1990000-0000-0000-0000-00000000000b','Owner B','owner-b@spec345.test',true,'c1990000-0000-0000-0000-0000000000b3');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-000000000021','c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',true),
  ('c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-000000000022','c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',true),
  ('c1990000-0000-0000-0000-00000000000b','c1990000-0000-0000-0000-000000000023','c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-0000000000f2',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t, v.u, r.id, 'tenant'
from (values ('c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-000000000021'::uuid,'owner'),
             ('c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-000000000022'::uuid,'employee'),
             ('c1990000-0000-0000-0000-00000000000b'::uuid,'c1990000-0000-0000-0000-000000000023'::uuid,'owner')) v(t,u,c)
join public.roles r on r.code=v.c;

-- Owner A: a keyed lead, its replay, and a keyed interaction.
select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b1');
set local role authenticated;
select set_config('l.l1', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
select isnt(current_setting('l.l1'), '', 'DC-2: a keyed create_lead returns a lead');
select is(public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 once', p_source_payload=>'{"a":2,"b":1}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text,
  current_setting('l.l1'), 'DC-2: the replay returns the first lead (the request digest is over jsonb, so key order is not a new request)');
select is(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 changed', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')$$),
  '22023|idempotency key reused with a different request', 'DC-2: the same key with a different request is refused');
select set_config('l.i1', public.record_lead_interaction(current_setting('l.l1')::uuid, 'phone_call', 'Spec345 called',
  p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')::text, true);
select isnt(current_setting('l.i1'), '', 'DC-2: a keyed record_lead_interaction returns an interaction');
select is(public.record_lead_interaction(current_setting('l.l1')::uuid, 'phone_call', 'Spec345 called',
  p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')::text, current_setting('l.i1'),
  'DC-2: the interaction replay returns the first interaction');
select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', 'Spec345 called',
  p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')$$, current_setting('l.l1'))),
  '22023|idempotency key reused with a different request', 'DC-2: a create_lead key reused for an interaction is refused');
select is(pg_temp.e($$select public.record_lead_interaction('c1990000-0000-0000-0000-000000000999', 'phone_call', null,
  p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a9')$$),
  'P0001|lead is not in your tenant', 'DC-2: a keyed call still runs every refusal of the original');
select set_config('l.u1', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 unkeyed')::text, true);
select isnt(public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 unkeyed')::text, current_setting('l.u1'), 'DC-2: a null key is the old behaviour, a second lead');
select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', null, repeat('a', 64))$$),
  '22023|idempotency key is required', 'DC-2: claim refuses a null key');
select is(pg_temp.e(format($$select app.record_idempotency_key('delete_lead', 'c1990000-0000-0000-0000-0000000001a8', repeat('a', 64), %L)$$,
  current_setting('l.l1'))), '22023|unknown idempotency operation: delete_lead', 'DC-2: record refuses an unknown operation');
select matches(pg_temp.e($$select count(*) from public.idempotency_keys$$), '^42501[|]', 'DC-2: authenticated has no read door on the table');
select matches(pg_temp.e(format($$insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
  values ('c1990000-0000-0000-0000-00000000000a', 'c1990000-0000-0000-0000-000000000021', 'c1990000-0000-0000-0000-0000000001a7', 'create_lead', repeat('a', 64), %L)$$,
  current_setting('l.l1'))), '^42501[|]', 'DC-2: authenticated has no write door on the table');

-- Employee A: keys are per user, and a mapping cannot point at the owner's rows.
select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b2');
select set_config('l.l2', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
select isnt(current_setting('l.l2'), current_setting('l.l1'), 'DC-2: another member using the same key gets their own lead, not the owner''s');
select throws_ok(format($$select app.record_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b1', repeat('a', 64), %L)$$,
  current_setting('l.l1')), '22023', 'idempotency result is not a lead you created', 'DC-2: a key cannot be forged onto another member''s lead');
select throws_ok(format($$select app.record_idempotency_key('record_lead_interaction', 'c1990000-0000-0000-0000-0000000001b2', repeat('a', 64), %L)$$,
  current_setting('l.i1')), '22023', 'idempotency result is not an interaction you recorded', 'DC-2: a key cannot be forged onto another member''s interaction');
select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b3', repeat('a', 64))$$),
  'OK199|SUCCESS', 'DC-2: a claim of an unused key succeeds and returns no result');
select is(app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b3', repeat('a', 64)), null::uuid,
  'DC-2: ...and that result is null, so the wrapper calls the original');

-- The credit ceiling (CUST-18), as the employee.
select matches(pg_temp.e($$select credit_limit_amount from public.customers$$), '^42501[|]', 'CUST-18: credit_limit_amount is refused to authenticated');
select matches(pg_temp.e($$select credit_limit_currency_code from public.customers$$), '^42501[|]', 'CUST-18: credit_limit_currency_code is refused to authenticated');
select matches(pg_temp.e($$select * from public.customers$$), '^42501[|]', 'CUST-18: select * is refused, so no client reads the ceiling by accident');
select is(pg_temp.e($$select id, full_name, tenant_id from public.customers$$), 'OK199|SUCCESS', 'CUST-18: every other column is still read');

-- Owner B, another tenant: the same key is a new lead in that tenant.
select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b3');
select set_config('l.l3', public.create_lead('c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-0000000000f2',
  'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', 'Spec345 called', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')$$,
  current_setting('l.l1'))), 'P0001|lead is not in your tenant', 'DC-2: another tenant''s key never returns this tenant''s interaction');

-- A caller with no active tenant, through every door.
select pg_temp.as_user('c1990000-0000-0000-0000-0000000000ff');
select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001c1', repeat('a', 64))$$),
  'P0001|no active tenant for caller', 'DC-2: claim refuses a caller with no active tenant');
select is(pg_temp.e(format($$select app.record_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001c1', repeat('a', 64), %L)$$,
  current_setting('l.l1'))), 'P0001|no active tenant for caller', 'DC-2: record refuses a caller with no active tenant');
select is(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 nobody', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001c1')$$),
  'P0001|no active tenant for caller', 'DC-2: a keyed create_lead refuses a caller with no active tenant');
select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', null, p_idempotency_key=>'c1990000-0000-0000-0000-0000000001c1')$$,
  current_setting('l.l1'))), 'P0001|no active tenant for caller', 'DC-2: a keyed record_lead_interaction refuses a caller with no active tenant');

-- anon holds no door.
set local role anon;
select matches(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
  'manual_entry','Spec345 anon', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001d1')$$), '^42501[|]', 'DC-2: anon cannot call create_lead');

reset role;
select is((select count(*)::int from public.leads where tenant_id='c1990000-0000-0000-0000-00000000000a' and title='Spec345 once'), 2,
  'DC-2: tenant A holds exactly two keyed leads, one per member, after three keyed calls');
select is((select count(*)::int from public.lead_interactions where lead_id=current_setting('l.l1')::uuid and summary='Spec345 called'), 1,
  'DC-2: one interaction after two keyed calls');
select is((select count(*)::int from public.leads where tenant_id='c1990000-0000-0000-0000-00000000000a' and title='Spec345 unkeyed'), 2,
  'DC-2: two unkeyed calls still write two leads');
select is((select tenant_id::text from public.leads where id=current_setting('l.l3')::uuid), 'c1990000-0000-0000-0000-00000000000b',
  'DC-2: the same key in another tenant is a new lead in that tenant');
select is((select count(*)::int from public.idempotency_keys where idempotency_key='c1990000-0000-0000-0000-0000000001a1'), 3,
  'DC-2: one key row per (tenant, user)');
select throws_ok($$update public.idempotency_keys set result_id = result_id$$,
  'P0001', 'append-only table: UPDATE is not permitted on idempotency_keys', 'DC-2: the table refuses UPDATE on every door');
select throws_ok($$delete from public.idempotency_keys$$,
  'P0001', 'append-only table: DELETE is not permitted on idempotency_keys', 'DC-2: the table refuses DELETE on every door');
select ok(not has_function_privilege('anon', 'public.record_lead_interaction(uuid,text,text,jsonb,uuid)', 'execute'),
  'DC-2: anon cannot execute record_lead_interaction');
select ok(not has_function_privilege('anon', 'app.claim_idempotency_key(text,uuid,text)', 'execute')
      and not has_function_privilege('anon', 'app.record_idempotency_key(text,uuid,text,uuid)', 'execute'),
  'DC-2: anon cannot execute either helper');
select ok(not has_function_privilege('anon', 'app.create_lead_once(uuid,uuid,text,text,text,text,uuid,text,text,numeric,jsonb,uuid)', 'execute')
      and not has_function_privilege('anon', 'app.record_lead_interaction_once(uuid,text,text,jsonb,uuid)', 'execute'),
  'DC-2: anon cannot execute either keyed function');
select ok(not has_column_privilege('anon', 'public.customers', 'full_name', 'select'),
  'CUST-18: anon still reads no customer column');

select * from finish();
rollback;
