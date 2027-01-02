-- V1 step 2, part (e): the next follow-up of a lead is the earliest open task of that lead.
-- FOUND (main ac454eb): the lead list shows and sorts by a stored date that no task ever fills.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('c2360000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
$$;
create function pg_temp.d(n integer) returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date + n;
$$;
-- The instant n hours from now.
create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
  select now() + n * interval '1 hour';
$$;

insert into auth.users (id, email) values
  (pg_temp.u('a1'),'mgr236@example.com'), (pg_temp.u('a2'),'emp236@example.com'), (pg_temp.u('b1'),'rival236@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.u('1'),'Trip Travel','trip-travel-236','active','EGP'),
  (pg_temp.u('2'),'Rival Travel','rival-travel-236','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
  (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr236@example.com',true,pg_temp.u('a1')),
  (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp236@example.com',true,pg_temp.u('a2')),
  (pg_temp.u('13'),pg_temp.u('1'),'Left','left236@example.com',false,null),
  (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival236@example.com',true,pg_temp.u('b1'));
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
  (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
  (pg_temp.u('2'),pg_temp.u('21'),pg_temp.u('b02'),pg_temp.u('c02'),true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
             (pg_temp.u('2'),pg_temp.u('21'),'owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;
insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
  (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Private Customer'),
  (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer');
-- A second department of the same branch, where the employee does not work.
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b01'),'operations','Cairo Operations');
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u('b0' || v.t), pg_temp.u('c0' || v.t), 'referral', 'new', 'Lead ' || v.id
from (values ('31','1'), ('32','1'), ('33','1'), ('34','1'), ('35','1'), ('39','2')) as v(id, t);
-- An assignee needs its own current assignment row first.
insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id)
select l.tenant_id, l.id, case when l.tenant_id = pg_temp.u('1') then pg_temp.u('12') else pg_temp.u('21') end
from public.leads l where l.id in (pg_temp.u('31'), pg_temp.u('32'), pg_temp.u('33'), pg_temp.u('34'), pg_temp.u('35'), pg_temp.u('39'));
update public.leads l set lead_status_code = 'assigned', owner_user_id = a.assigned_user_id, assigned_user_id = a.assigned_user_id
from public.lead_assignments a where a.lead_id = l.id and a.is_current;
-- A booking with the same id as lead 33: a task about that booking is not a follow-up of the lead.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
values (pg_temp.u('33'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'draft','Trip 33','C236-33',pg_temp.u('12'));
insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, related_entity_type, related_entity_id, task_type_code, task_status_code, title, due_at)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.who), pg_temp.u(v.dept), pg_temp.u('b0' || v.t), v.kind, pg_temp.u(v.ent), 'follow_up', v.status, 'Task ' || v.id, pg_temp.h(v.h)
from (values
  ('41','1','12','c01','lead','31','open',72), ('42','1','12','c01','lead','31','in_progress',24), ('43','1','12','c01','lead','31','open',1),
  ('44','1','12','c01','lead','31','open',2), ('45','1','12','c01','lead','31','open',3), ('46','1','12','c01','lead','31','open',null),
  ('47','1','12','c01','booking','33','open',5), ('48','1','12','c01','lead','34','overdue',-48), ('49','1','11','c04','lead','35','open',6),
  ('4a','2','21','c02','lead','39','open',7)) as v(id, t, who, dept, kind, ent, status, h);
update public.tasks set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('45');
update public.tasks set task_status_code = 'completed', completed_at = now() where id = pg_temp.u('43');
update public.tasks set task_status_code = 'cancelled' where id = pg_temp.u('44');

create function pg_temp.due(p text) returns timestamptz language sql as $$
  select l.follow_up_due_at from public.leads_with_follow_up l where l.id = pg_temp.u(p);
$$;

set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.due('31'), pg_temp.h(24), 'the next follow-up is the earliest open task; completed, cancelled, archived and undated tasks are out');
select is(pg_temp.due('32'), null, 'a lead with no task has no follow-up');
select is(pg_temp.due('33'), null, 'a task of something else with the same id is not the lead''s');
select is(pg_temp.due('34'), pg_temp.h(-48), 'an overdue task is still the next follow-up');
select is(pg_temp.due('35'), null, 'a task the reader may not see gives no date away');
select is((select string_agg(ltrim(right(l.id::text, 12), '0'), ' ' order by l.follow_up_due_at nulls last, l.id) from public.leads_with_follow_up l), '34 31 32 33 35', 'the lead list can be put in follow-up order');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a1'));
select is(pg_temp.due('35'), pg_temp.h(6), 'the manager, who may see that task, gets its date');
set local role authenticated; select pg_temp.as_user(pg_temp.u('b1'));
select is(pg_temp.due('39'), pg_temp.h(7), 'the rival sees the rival''s own follow-up');
select is(pg_temp.due('31'), null, 'and none of this company''s leads');
select is((select count(*) from public.leads_with_follow_up l where l.tenant_id = pg_temp.u('1')), 0::bigint, 'and the list gives the rival no lead of this company');
reset role; select set_config('request.jwt.claims', null, true);
set local role anon;
select throws_ok($$select id from public.leads_with_follow_up$$, '42501', null, 'a visitor is refused');
reset role;
select is((select ('security_invoker=true' = any(c.reloptions))::text || ' ' || has_table_privilege('authenticated', c.oid, 'select')::text || ' '
    || has_table_privilege('authenticated', c.oid, 'insert, update, delete')::text from pg_class c where c.oid = 'public.leads_with_follow_up'::regclass),
  'true true false', 'it runs with the reader''s own rights and only reads');
select is((select count(*) from (select l.id from public.leads l left join public.leads_with_follow_up v on v.id = l.id group by l.id having count(v.id) <> 1) wrong), 0::bigint, 'every lead is in it once, with or without a task');
select is((select count(*) from pg_indexes where schemaname = 'public' and tablename = 'tasks' and indexname = 'tasks_lead_due_idx'), 1::bigint, 'the read has its index');

select * from finish();
rollback;
