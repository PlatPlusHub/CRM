-- pgTAP: a task is born into someone else's hands only by an assigner, the task and customer writes are applied once,
-- and an offline conversion is read only under a marketing charge (SPEC-347's three database obligations).
-- ATTACK-CLASSES: TENANT AUTH STATE INPUT BUSINESS
-- TASK-5 (TASK-4 at entry): a CREATE_TASK holder without ASSIGN_TASK creates a task only in its own hands (itself as owner, in
--   one of its open assignments); another owner, another department or a closed assignment is refused (42501); an
--   ASSIGN_TASK holder may create into any member's hands; the guard fires on INSERT and on UPDATE.
-- DC-2: keyed create_task, create_customer, add_customer_note and record_customer_consent replayed with the same key and
--   request return the first row and write nothing more; the same key with another request is refused (22023); a
--   mapping cannot be forged onto another member's row; a null key is the old behaviour.
-- CONV-12, conversions: a member without VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN reads no offline conversion and
--   none of its snapshots; a marketing holder reads them; another tenant never does.
create extension if not exists pgtap with schema extensions;

begin;
select plan(40);
create function pg_temp.e(p_call text) returns text language plpgsql as $t$
declare v text;
begin
  begin
    execute p_call;
    raise exception using errcode = 'OK201', message = 'SUCCESS';
  exception when others then v := sqlstate || '|' || sqlerrm;
  end;
  return v;
end $t$;
create function pg_temp.as_user(p_sub text) returns void language sql as $a$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
$a$;

insert into auth.users (id, email, email_confirmed_at) values
  ('c2010000-0000-0000-0000-0000000000b1','owner-a@spec350.test',now()),
  ('c2010000-0000-0000-0000-0000000000b2','emp-a@spec350.test',now()),
  ('c2010000-0000-0000-0000-0000000000b3','owner-b@spec350.test',now()),
  ('c2010000-0000-0000-0000-0000000000b4','emp-a2@spec350.test',now());
insert into public.tenants (id, name, slug, status) values
  ('c2010000-0000-0000-0000-00000000000a','Spec350 A','spec350-a','active'),
  ('c2010000-0000-0000-0000-00000000000b','Spec350 B','spec350-b','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp,
  unnest(array['c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-00000000000b'::uuid]) t
where sp.plan_code='enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-00000000000a','HQ A','spec350-hq-a'),
  ('c2010000-0000-0000-0000-0000000000e2','c2010000-0000-0000-0000-00000000000b','HQ B','spec350-hq-b');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2010000-0000-0000-0000-0000000000f1','c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-0000000000e1','sales','Sales A'),
  ('c2010000-0000-0000-0000-0000000000f3','c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-0000000000e1','sales','Sales A2'),
  ('c2010000-0000-0000-0000-0000000000f2','c2010000-0000-0000-0000-00000000000b','c2010000-0000-0000-0000-0000000000e2','sales','Sales B');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2010000-0000-0000-0000-000000000021','c2010000-0000-0000-0000-00000000000a','Owner A','owner-a@spec350.test',true,'c2010000-0000-0000-0000-0000000000b1'),
  ('c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-00000000000a','Emp A','emp-a@spec350.test',true,'c2010000-0000-0000-0000-0000000000b2'),
  ('c2010000-0000-0000-0000-000000000023','c2010000-0000-0000-0000-00000000000b','Owner B','owner-b@spec350.test',true,'c2010000-0000-0000-0000-0000000000b3'),
  ('c2010000-0000-0000-0000-000000000024','c2010000-0000-0000-0000-00000000000a','Emp A2','emp-a2@spec350.test',true,'c2010000-0000-0000-0000-0000000000b4');
-- Emp A is open in Sales A and was once in Sales A2 (closed); Emp A2 is open in Sales A2.
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at) values
  ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000021','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f1',true, now() - interval '30 days', null),
  ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f1',true, now() - interval '30 days', null),
  ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f3',false, now() - interval '30 days', now() - interval '10 days'),
  ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000024','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f3',true, now() - interval '30 days', null),
  ('c2010000-0000-0000-0000-00000000000b','c2010000-0000-0000-0000-000000000023','c2010000-0000-0000-0000-0000000000e2','c2010000-0000-0000-0000-0000000000f2',true, now() - interval '30 days', null);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t, v.u, r.id, 'tenant'
from (values ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000021'::uuid,'owner'),
             ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000022'::uuid,'employee'),
             ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000024'::uuid,'employee'),
             ('c2010000-0000-0000-0000-00000000000b'::uuid,'c2010000-0000-0000-0000-000000000023'::uuid,'owner')) v(t,u,c)
join public.roles r on r.code=v.c;
-- One conversion in tenant A carrying both snapshots, written on the platform path.
insert into public.offline_conversions (id, tenant_id, conversion_event_type_code, customer_email, customer_phone)
values ('c2010000-0000-0000-0000-0000000000c1','c2010000-0000-0000-0000-00000000000a','qualified_lead','buyer@spec350.test','+201000350001');

select ok(exists (select 1 from information_schema.triggers where event_object_table='tasks' and trigger_name='tasks_guard_reassignment' and event_manipulation='INSERT')
      and exists (select 1 from information_schema.triggers where event_object_table='tasks' and trigger_name='tasks_guard_reassignment' and event_manipulation='UPDATE'),
  'TASK-5: the hands guard fires on INSERT and on UPDATE');

-- Emp A (CREATE_TASK, no ASSIGN_TASK): only its own hands.
select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b2');
set local role authenticated;
select is(pg_temp.e($$select public.create_task('Spec350 mine', 'follow_up')$$), 'OK201|SUCCESS',
  'TASK-5: an employee creates a task in its own default hands');
select is(pg_temp.e($$select public.create_task('Spec350 mine explicit', 'follow_up', 'c2010000-0000-0000-0000-000000000022',
  'c2010000-0000-0000-0000-0000000000f1', 'c2010000-0000-0000-0000-0000000000e1')$$), 'OK201|SUCCESS',
  'TASK-5: an employee names its own open assignment explicitly');
select is(pg_temp.e($$select public.create_task('Spec350 for owner', 'follow_up', 'c2010000-0000-0000-0000-000000000021')$$),
  '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot create a task in another member''s hands');
select is(pg_temp.e($$select public.create_task('Spec350 other dept', 'follow_up', 'c2010000-0000-0000-0000-000000000022',
  'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$),
  '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot put its own task in a department it has left');
select is(pg_temp.e($$select public.create_task('Spec350 for peer', 'follow_up', 'c2010000-0000-0000-0000-000000000024',
  'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$),
  '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot hand a task to a peer at birth, even in the peer''s own queue');
select is(pg_temp.e($$select public.create_task('Spec350 for owner', 'follow_up', 'c2010000-0000-0000-0000-000000000021',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a9')$$),
  '42501|permission denied: ASSIGN_TASK', 'TASK-5: a keyed call still runs the hands guard');

-- Emp A: DC-2 on the four writes.
select set_config('l.t1', public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text, true);
select is(public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text,
  current_setting('l.t1'), 'DC-2: a create_task replay returns the first task');
select is(pg_temp.e($$select public.create_task('Spec350 keyed changed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')$$),
  '22023|idempotency key reused with a different request', 'DC-2: the same task key with another request is refused');
select set_config('l.c1', public.create_customer('person', 'Spec350 Buyer', p_primary_phone => '+201000350002',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')::text, true);
select is(public.create_customer('person', 'Spec350 Buyer', p_primary_phone => '+201000350002',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')::text, current_setting('l.c1'),
  'DC-2: a create_customer replay returns the first customer, not a duplicate-phone refusal');
select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Other', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')$$),
  '22023|idempotency key reused with a different request', 'DC-2: the same customer key with another request is refused');
select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Twin', p_primary_phone => '+201000350002',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a8')$$),
  '23505|duplicate primary phone for customer ' || current_setting('l.c1') || '; pass p_allow_duplicate to override',
  'DC-2: a keyed call with a new key still runs the duplicate check of the original');
select set_config('l.n1', public.add_customer_note(current_setting('l.c1')::uuid, 'Spec350 note',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')::text, true);
select is(public.add_customer_note(current_setting('l.c1')::uuid, 'Spec350 note',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')::text, current_setting('l.n1'),
  'DC-2: an add_customer_note replay returns the first note');
select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 note changed', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')$$,
  current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: the same note key with another request is refused');
select set_config('l.k1', public.record_customer_consent(current_setting('l.c1')::uuid, 'ad_user_data', 'granted', 'email', 'Spec350 reply',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')::text, true);
select is(public.record_customer_consent(current_setting('l.c1')::uuid, 'ad_user_data', 'granted', 'email', 'Spec350 reply',
  p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')::text, current_setting('l.k1'),
  'DC-2: a record_customer_consent replay returns the first consent');
select is(pg_temp.e(format($$select public.record_customer_consent(%L, 'ad_user_data', 'denied', 'email', 'Spec350 reply', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')$$,
  current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: the same consent key with another request is refused');
select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 note', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')$$,
  current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: a task key reused for a note is refused');
select set_config('l.t2', public.create_task('Spec350 unkeyed', 'follow_up')::text, true);
select isnt(public.create_task('Spec350 unkeyed', 'follow_up')::text, current_setting('l.t2'), 'DC-2: a null key is the old behaviour, a second task');

-- Emp A: conversions are not its to read.
select is((select count(*)::int from public.offline_conversions), 0, 'Conversions: an employee reads no conversion');
select is((select count(*)::int from public.offline_conversions where customer_email is not null or customer_phone is not null), 0,
  'Conversions: an employee reads no email or phone snapshot');

-- Owner A (ASSIGN_TASK, marketing): may hand at birth, may read conversions, and cannot forge onto Emp A's rows.
select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b1');
select set_config('l.t3', public.create_task('Spec350 for emp', 'follow_up', 'c2010000-0000-0000-0000-000000000022')::text, true);
select isnt(current_setting('l.t3'), '', 'TASK-5: an ASSIGN_TASK holder creates a task in another member''s hands');
select is(pg_temp.e($$select public.create_task('Spec350 for peer', 'follow_up', 'c2010000-0000-0000-0000-000000000024',
  'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$), 'OK201|SUCCESS',
  'TASK-5: an ASSIGN_TASK holder creates into another department''s queue');
select isnt(public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text,
  current_setting('l.t1'), 'DC-2: another member using the same task key gets its own task');
select throws_ok(format($$select app.record_idempotency_key('create_task', 'c2010000-0000-0000-0000-0000000002b1', repeat('a', 64), %L)$$,
  current_setting('l.t1')), '22023', 'idempotency result is not a task you created', 'DC-2: a key cannot be forged onto another member''s task');
select throws_ok(format($$select app.record_idempotency_key('create_customer', 'c2010000-0000-0000-0000-0000000002b2', repeat('a', 64), %L)$$,
  current_setting('l.c1')), '22023', 'idempotency result is not a customer you created', 'DC-2: a key cannot be forged onto another member''s customer');
select throws_ok(format($$select app.record_idempotency_key('add_customer_note', 'c2010000-0000-0000-0000-0000000002b3', repeat('a', 64), %L)$$,
  current_setting('l.n1')), '22023', 'idempotency result is not a note you added', 'DC-2: a key cannot be forged onto another member''s note');
select throws_ok(format($$select app.record_idempotency_key('record_customer_consent', 'c2010000-0000-0000-0000-0000000002b4', repeat('a', 64), %L)$$,
  current_setting('l.k1')), '22023', 'idempotency result is not a consent you recorded', 'DC-2: a key cannot be forged onto another member''s consent');
select is((select customer_phone from public.offline_conversions where id='c2010000-0000-0000-0000-0000000000c1'), '+201000350001',
  'Conversions: a marketing holder reads the conversion and its snapshot');

-- Owner B, another tenant with every marketing charge, reads nothing of tenant A.
select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b3');
select is((select count(*)::int from public.offline_conversions where tenant_id='c2010000-0000-0000-0000-00000000000a'), 0,
  'Conversions: another tenant reads none of this tenant''s conversions');

-- A caller with no active tenant is refused by every keyed write before anything is written.
select pg_temp.as_user('c2010000-0000-0000-0000-0000000000ff');
select is(pg_temp.e($$select public.create_task('Spec350 orphan', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c1')$$),
  'P0001|no active tenant for caller', 'DC-2: a keyed create_task refuses a caller with no active tenant');
select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Orphan', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c2')$$),
  'P0001|no active tenant for caller', 'DC-2: a keyed create_customer refuses a caller with no active tenant');
select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 orphan', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c3')$$,
  current_setting('l.c1'))), 'P0001|no active tenant for caller', 'DC-2: a keyed add_customer_note refuses a caller with no active tenant');

-- Emp A cannot write a conversion either (the write charge stands behind the read boundary).
select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b2');
select matches(pg_temp.e($$insert into public.offline_conversions (tenant_id, conversion_event_type_code)
  values ('c2010000-0000-0000-0000-00000000000a','qualified_lead')$$), '^42501[|]', 'Conversions: an employee cannot write a conversion');

reset role;
select is((select count(*)::int from public.tasks where tenant_id='c2010000-0000-0000-0000-00000000000a' and title='Spec350 keyed'), 2,
  'DC-2: two keyed tasks, one per member, after three keyed calls');
select is((select count(*)::int from public.customers where tenant_id='c2010000-0000-0000-0000-00000000000a' and full_name='Spec350 Buyer'), 1,
  'DC-2: one customer after two keyed calls');
select is((select count(*)::int from public.customer_notes where customer_id=current_setting('l.c1')::uuid), 1,
  'DC-2: one note after two keyed calls');
select is((select count(*)::int from public.customer_consents where customer_id=current_setting('l.c1')::uuid), 1,
  'DC-2: one consent after two keyed calls');
select is((select count(*)::int from public.tasks where tenant_id='c2010000-0000-0000-0000-00000000000a'
  and title in ('Spec350 for owner','Spec350 other dept')), 0, 'TASK-5: no refused task was written');
select ok(not has_function_privilege('anon', 'public.create_task(text,text,uuid,uuid,uuid,text,text,timestamptz,text,uuid,uuid)', 'execute')
      and not has_function_privilege('anon', 'public.create_customer(text,text,text,text,text,text,text,text,text,text,boolean,uuid,boolean,uuid)', 'execute')
      and not has_function_privilege('anon', 'public.add_customer_note(uuid,text,boolean,boolean,uuid)', 'execute')
      and not has_function_privilege('anon', 'public.record_customer_consent(uuid,text,text,text,text,uuid)', 'execute'),
  'DC-2: anon cannot execute any of the four keyed writes');
select ok(not has_function_privilege('anon', 'app.create_task_once(text,text,uuid,uuid,uuid,text,text,timestamptz,text,uuid,uuid)', 'execute')
      and not has_function_privilege('anon', 'app.create_customer_once(text,text,text,text,text,text,text,text,text,text,boolean,uuid,boolean,uuid)', 'execute')
      and not has_function_privilege('anon', 'app.add_customer_note_once(uuid,text,boolean,boolean,uuid)', 'execute')
      and not has_function_privilege('anon', 'app.record_customer_consent_once(uuid,text,text,text,text,uuid)', 'execute'),
  'DC-2: anon cannot execute any of the four keyed functions');

select * from finish();
rollback;
