-- F4 item 3 (SPEC-369): the activity log reads one company's events, filtered and one page at a time.
-- FOUND (at 50d35c9): no permission for the log and no filtered read of public.events.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(21);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- The rows of one read as entity types, newest first.
create function pg_temp.kinds(p_user uuid, p_type text, p_entity text, p_id uuid, p_from date, p_to date, p_before bigint, p_limit integer)
returns text language sql as $$
  select coalesce(string_agg(l.reason, ' ' order by l.seq desc), 'none')
  from public.activity_log(p_user, p_type, p_entity, p_id, p_from, p_to, p_before, p_limit) l where l.reason like 't%';
$$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('c2260000-0000-0000-0000-0000000000a1','owner226@example.com'),
  ('c2260000-0000-0000-0000-0000000000a2','emp226@example.com'),
  ('c2260000-0000-0000-0000-0000000000b1','rival226@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2260000-0000-0000-0000-000000000001','Log Travel','log-travel-226','active','EGP'),
  ('c2260000-0000-0000-0000-000000000002','Rival Travel','rival-travel-226','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in ('c2260000-0000-0000-0000-000000000001','c2260000-0000-0000-0000-000000000002');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2260000-0000-0000-0000-000000000011','c2260000-0000-0000-0000-000000000001','Owner','owner226@example.com',true,'c2260000-0000-0000-0000-0000000000a1'),
  ('c2260000-0000-0000-0000-000000000012','c2260000-0000-0000-0000-000000000001','Emp','emp226@example.com',true,'c2260000-0000-0000-0000-0000000000a2'),
  ('c2260000-0000-0000-0000-000000000021','c2260000-0000-0000-0000-000000000002','Rival','rival226@example.com',true,'c2260000-0000-0000-0000-0000000000b1');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2260000-0000-0000-0000-000000000001'::uuid,'c2260000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2260000-0000-0000-0000-000000000001','c2260000-0000-0000-0000-000000000012','employee'),
             ('c2260000-0000-0000-0000-000000000002','c2260000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

-- Five known events of the company and one of the other, oldest first. t4 is 23:30 UTC on 1 March: 2 March in Cairo.
insert into public.events (tenant_id, event_type_code, severity_code, actor_user_id, entity_type, entity_id, reason, payload, created_at) values
  ('c2260000-0000-0000-0000-000000000001','user_deactivated','info','c2260000-0000-0000-0000-000000000011','user','c2260000-0000-0000-0000-0000000000e1','t1',null,'2026-02-10 10:00+00'),
  ('c2260000-0000-0000-0000-000000000001','role_assigned','info','c2260000-0000-0000-0000-000000000012','user','c2260000-0000-0000-0000-0000000000e2','t2',null,'2026-02-20 10:00+00'),
  ('c2260000-0000-0000-0000-000000000001','role_assigned','info','c2260000-0000-0000-0000-000000000011','user','c2260000-0000-0000-0000-0000000000e1','t3','{"amount": 5}','2026-03-01 10:00+00'),
  ('c2260000-0000-0000-0000-000000000001','user_reactivated','info',null,'user','c2260000-0000-0000-0000-0000000000e1','t4',null,'2026-03-01 23:30+00'),
  ('c2260000-0000-0000-0000-000000000001','role_removed','info','c2260000-0000-0000-0000-000000000012','role','c2260000-0000-0000-0000-0000000000e3','t5',null,'2026-03-05 10:00+00'),
  ('c2260000-0000-0000-0000-000000000002','role_removed','info','c2260000-0000-0000-0000-000000000021','role','c2260000-0000-0000-0000-0000000000e4','t6',null,'2026-03-05 10:00+00');

-- The surface.
select ok((select not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'activity_log'),
          'the public function is SECURITY INVOKER, open to authenticated and closed to anon');
select is((select string_agg(r.code, ' ' order by r.code) from public.role_permissions rp join public.roles r on r.id = rp.role_id
             join public.permissions p on p.id = rp.permission_id where p.key = 'VIEW_AUDIT_LOG'), 'ceo owner', 'the owner and the ceo hold the key');

-- No session, then an employee.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select * from public.activity_log() $$, 'P0001', 'no active tenant for caller', 'without a session there is no log');
select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a2');
select throws_like($$ select * from public.activity_log() $$, '%permission denied%', 'an employee cannot read the log');
select throws_like($$ select * from public.activity_log(p_user_id => 'c2260000-0000-0000-0000-000000000012') $$, '%permission denied%', 'not even its own part of it');

-- The owner.
select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a1');
select is(pg_temp.kinds(null,null,null,null,null,null,null,1000), 't5 t4 t3 t2 t1', 'the owner reads the company''s events, newest first, and no foreign one');
select is(pg_temp.kinds('c2260000-0000-0000-0000-000000000012',null,null,null,null,null,null,1000), 't5 t2', 'by person');
select is(pg_temp.kinds(null,'role_assigned',null,null,'2026-01-01','2026-03-31',null,1000), 't3 t2', 'by action');
select is(pg_temp.kinds(null,null,'role',null,'2026-01-01','2026-03-31',null,1000), 't5', 'by kind of record');
select is(pg_temp.kinds(null,null,'user','c2260000-0000-0000-0000-0000000000e1',null,null,null,1000), 't4 t3 t1', 'by one record');
select is(pg_temp.kinds(null,null,null,null,'2026-03-02','2026-03-05',null,1000), 't5 t4', 'the dates are Cairo days, both ends included');
select is(pg_temp.kinds(null,null,null,null,'2026-02-01','2026-03-01',null,1000), 't3 t2 t1', 'an event after Cairo midnight belongs to the next day');
select is(pg_temp.kinds('c2260000-0000-0000-0000-000000000021',null,null,null,null,null,null,1000), 'none', 'a foreign person finds nothing');
select is((select l.actor_name from public.activity_log(p_event_type_code => 'role_assigned', p_to => '2026-02-28') l where l.reason = 't2'), 'Emp', 'a row names the person');
select ok((select l.actor_name is null and l.actor_user_id is null from public.activity_log(p_event_type_code => 'user_reactivated') l where l.reason = 't4'),
          'an event of the system itself has no person');

-- Paging.
select is((select string_agg(l.reason, ' ' order by l.seq desc) from public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_limit => 2) l), 't5 t4', 'the first page');
select is((select string_agg(n.reason, ' ' order by n.seq desc)
           from (select min(l.seq) as last from public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_limit => 2) l) f,
                public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_before => f.last, p_limit => 2) n), 't3 t2', 'the next page starts after the last event of the first');
select throws_ok($$ select * from public.activity_log(p_limit => 0) $$, '22023', null, 'a page has at least one row');
select throws_ok($$ select * from public.activity_log(p_limit => 1001) $$, '22023', null, 'and at most a thousand');

-- The other company.
select pg_temp.as_user('c2260000-0000-0000-0000-0000000000b1');
select is(pg_temp.kinds(null,null,null,null,null,null,null,1000), 't6', 'the other company reads only its own');

-- The size of a page nobody asked a size for.
reset role;
select set_config('request.jwt.claims', '', true);
select app.record_event('c2260000-0000-0000-0000-000000000001', 'list_value_changed', 'tenant', 'c2260000-0000-0000-0000-000000000001',
                        null, null, 'x', 'bulk', '{}'::jsonb) from generate_series(1, 60);
select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is((select count(*) from public.activity_log()), 50::bigint, 'a page has fifty rows unless asked otherwise');

select * from finish();
rollback;
