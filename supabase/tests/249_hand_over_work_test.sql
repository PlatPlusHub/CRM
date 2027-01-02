-- Handing over a leaving employee's open work in one step (20261228150000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company, one branch, two departments. `boss` is its CEO, `mgr` runs Sales, `ops` runs Operations. `lea` is
-- the seller who leaves, `tak` takes over, both in Sales; `off` is switched off. A rival company has one owner, `riv`.
-- `lea` owns two of each kind of work, one open and one finished, plus an open booking filed under Operations.
create extension if not exists pgtap with schema extensions;

begin;
select plan(37);

create function pg_temp.id(p text) returns uuid language sql immutable as $$
  select ('24900000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q249.test'
from (values (1,'boss'),(2,'mgr'),(3,'ops'),(4,'riv'),(5,'lea'),(6,'tak'),(7,'off')) v(n, e);
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.id('1'),'Q249 Travel','q249-travel','active','EGP'), (pg_temp.id('2'),'Q249 Rival','q249-rival','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q249-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q249-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c3'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Operations'),
  (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
create temp table staff on commit drop as
select * from (values (1,'1','Boss','ceo','tenant',null,'c1'), (2,'1','Mgr','department_manager','department','c1','c1'),
  (3,'1','Ops','department_manager','department','c3','c3'), (4,'2','Riv','owner','tenant',null,'c2'), (5,'1','Lea','employee','department','c1','c1'),
  (6,'1','Tak','employee','department','c1','c1'), (7,'1','Off','employee','department','c1','c1')) v(n, t, name, role, scope, scope_dept, dept);
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
select pg_temp.id('1' || n), pg_temp.id(t), name, lower(name) || '@q249.test', name <> 'Off', pg_temp.id('a' || n) from staff;
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select pg_temp.id(t), pg_temp.id('1' || n), pg_temp.id('b' || t), pg_temp.id(dept), true from staff;
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select pg_temp.id(t), pg_temp.id('1' || n), r.id, scope, case when scope = 'department' then pg_temp.id('b' || t) end, pg_temp.id(scope_dept)
from staff join public.roles r on r.code = role;
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));

-- Work typed for `lea`: x1 open, x2 finished.
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), 'whatsapp', 'new', 'Lead ' || i from (values ('21'),('22')) v(i);
insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current)
select pg_temp.id('1'), pg_temp.id(i), pg_temp.id('15'), true from (values ('21'),('22')) v(i);
update public.leads set assigned_user_id = pg_temp.id('15'), owner_user_id = pg_temp.id('15'), owner_branch_id = pg_temp.id('b1'),
  owner_department_id = pg_temp.id('c1'), lead_status_code = 'assigned' where tenant_id = pg_temp.id('1');
update public.leads set lead_status_code = 'lost' where id = pg_temp.id('22');
insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('d1'), s, 'Q249-' || i, 'EGP', pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1')
from (values ('31','draft'),('32','cancelled')) v(i, s);
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id(d), pg_temp.id('d1'), s, 'Trip ' || i, 'BK249-' || i, pg_temp.id('15')
from (values ('41','draft','c1'),('42','cancelled','c1'),('43','draft','c3')) v(i, s, d);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, sales_owner_user_id, operational_owner_user_id)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('41'), 'hotel', s, 'EGP', pg_temp.id(o), pg_temp.id('15'), pg_temp.id(op)
from (values ('51','draft','15','15'),('52','cancelled','15','15'),('53','draft','16','15'),('54','draft','15','12')) v(i, s, o, op);
insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('15'), pg_temp.id('c1'), pg_temp.id('b1'), 'follow_up', 'open', 'Task ' || i
from (values ('61'),('62')) v(i);
update public.tasks set task_status_code = 'completed' where id = pg_temp.id('62');
insert into public.conversations (id, tenant_id, channel_code, conversation_status_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.id(i), pg_temp.id('1'), 'whatsapp', 'open', pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1') from (values ('71'),('72')) v(i);
update public.conversations set conversation_status_code = 'closed' where id = pg_temp.id('72');
insert into public.complaints (id, tenant_id, customer_id, owner_user_id, owner_branch_id, owner_department_id, complaint_category_code, complaint_severity_code, complaint_status_code, title)
values (pg_temp.id('81'), pg_temp.id('1'), pg_temp.id('d1'), pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1'), 'pricing', 'normal', 'new', 'Complaint');

create function pg_temp.says(p text) returns text language plpgsql as $$
begin execute p; return 'done'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
create function pg_temp.sign_in(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
-- A handover by whoever is signed in: the number moved, or the error.
create function pg_temp.hand(p_from text, p_to text, p_reason text default 'Lea leaves on Thursday') returns text language plpgsql as $$
begin return public.hand_over_work(pg_temp.id(p_from), pg_temp.id(p_to), p_reason)::text; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
create function pg_temp.counts(p_user text) returns text language sql as $$
  select coalesce(string_agg(kind || ' ' || open_count, ', ' order by kind), 'none') from public.open_work_counts(pg_temp.id(p_user)) $$;
-- Read past the row rules: who owns every record of the fixture.
create function pg_temp.owned_by(p_user text) returns text language sql security definer as $$
  select coalesce(string_agg(right(id::text, 2), ' ' order by id), '-') from (
    select id, assigned_user_id o from public.leads union all select id, owner_user_id from public.quotations
    union all select id, owner_user_id from public.bookings union all select id, owner_user_id from public.booking_items
    union all select id, operational_owner_user_id from public.booking_items
    union all select id, owner_user_id from public.tasks union all select id, owner_user_id from public.conversations
    union all select id, owner_user_id from public.complaints) w where o = pg_temp.id(p_user) $$;
create function pg_temp.events(p_type text) returns bigint language sql security definer as $$
  select count(*) from public.events where event_type_code = p_type and tenant_id = pg_temp.id('1') $$;
create temp table was on commit drop as select pg_temp.owned_by('15') as lea, pg_temp.owned_by('16') as tak;
grant select on was to authenticated;

set local role authenticated;

-- WHAT IS OPEN
select pg_temp.sign_in('a1');
select is(pg_temp.counts('15'), 'booking 2, conversation 1, lead 1, quotation 1, service 3, task 1', 'the CEO counts every open piece of work, and nothing finished');
select is(pg_temp.counts('16'), 'service 1', 'a colleague''s count is their own');
select pg_temp.sign_in('a2');
select is(pg_temp.counts('15'), 'booking 1, conversation 1, lead 1, quotation 1, service 3, task 1', 'a manager counts only what they can open: the Operations booking is not listed');
select pg_temp.sign_in('a4');
select is(pg_temp.counts('15'), 'none', 'another company counts nothing');

-- WHO MAY NOT
select is(pg_temp.hand('15', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'another company''s owner cannot hand it over');
select pg_temp.sign_in('a6');
select matches(pg_temp.hand('15', '16'), '^42501 .*MANAGE_USERS', 'an employee cannot take a colleague''s work');
select pg_temp.sign_in('a5');
select matches(pg_temp.hand('15', '16'), '^42501 .*MANAGE_USERS', 'an employee cannot hand over their own work');
select pg_temp.sign_in('a3');
select is(pg_temp.hand('15', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'the manager of another department cannot');
select pg_temp.sign_in('a2');
select is(pg_temp.hand('11', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'a manager cannot hand over their own boss''s work');
select is(pg_temp.hand('12', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'nor their own');

-- WHAT IS REFUSED
select pg_temp.sign_in('a1');
select is(pg_temp.hand('15', '16', '  '), '23514 handing work over requires a reason', 'a blank reason is refused');
select is(pg_temp.hand('15', '16', null), '23514 handing work over requires a reason', 'and no reason');
select is(pg_temp.hand('15', '15'), '23514 work is handed to another employee', 'work is not handed to the same person');
select is(pg_temp.hand('15', '17'), '42501 the new owner is not an active user in your tenant', 'nor to someone switched off');
select is(pg_temp.hand('15', '14'), '42501 the new owner is not an active user in your tenant', 'nor to another company');

-- ALL OR NOTHING: a manager who may move services and tasks but not leads moves none of it
reset role;
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select pg_temp.id('1'), pg_temp.id('12'), p.id, 'deny', 'Q249 fixture' from public.permissions p where p.key = 'REASSIGN_LEAD';
set local role authenticated;
select pg_temp.sign_in('a2');
select matches(pg_temp.hand('15', '16'), '^42501 .*REASSIGN_LEAD', 'without the key for leads the whole handover is refused');
select is(pg_temp.owned_by('15'), (select lea from was), 'and after every refusal the leaver still owns all of it');
select is(pg_temp.owned_by('16'), (select tak from was), 'and the colleague has nothing new');
select is(pg_temp.events('work_handed_over'), 0::bigint, 'and nothing is recorded');
reset role;
delete from public.user_permission_grants where user_id = pg_temp.id('12');
set local role authenticated;

-- THE HANDOVER, by the manager of the department
select pg_temp.sign_in('a2');
select is(pg_temp.hand('15', '16'), '8', 'the manager moves the eight pieces of open work they can open');
select is(pg_temp.owned_by('16'), '21 31 41 51 51 53 53 54 61 71', 'the colleague owns the open work');
select is(pg_temp.owned_by('15'), '22 32 42 43 52 52 62 72 81',
  'finished work stays, so does the Operations booking the manager cannot open, and the complaint stays with who filed it');
reset role;
select is((select string_agg(distinct right(sales_owner_user_id::text, 2), ' ') from public.booking_items where booking_id = pg_temp.id('41')), '15',
  'every sale stays the seller''s, so a handover never moves their commission');
select is((select right(operational_owner_user_id::text, 2) from public.booking_items where id = pg_temp.id('54')), '12', 'a colleague''s own part of a service is not touched');
select is((select string_agg(right(assigned_user_id::text, 2), ' ') from public.lead_assignments where lead_id = pg_temp.id('21') and is_current), '16', 'the lead''s history names the new owner');
select is((select count(*) from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'lead_reassigned' and reason = 'Lea leaves on Thursday (Lea > Tak)'), 1::bigint,
  'the lead records its own move, with the reason and both names');
select is((select entity_type || ' ' || right(entity_id::text, 2) || ' ' || right(actor_user_id::text, 2) || ' ' || reason from public.events
  where tenant_id = pg_temp.id('1') and event_type_code = 'work_handed_over'), 'user 15 12 Lea leaves on Thursday', 'one event on the leaver says who did it and why');
select is((select string_agg(k || ' ' || (select string_agg(right(x, 2), '+' order by x) from jsonb_array_elements_text(v) x), ', ' order by k)
  from public.events e, jsonb_each(e.payload -> 'moved') m(k, v) where e.tenant_id = pg_temp.id('1') and event_type_code = 'work_handed_over'),
  'booking 41, conversation 71, lead 21, quotation 31, service 51+53+54, task 61', 'and names every record that moved');
set local role authenticated;

-- AGAIN, THE REST, AND BACK
select pg_temp.sign_in('a2');
select is(pg_temp.hand('15', '16'), '0', 'doing it again moves nothing');
select is(pg_temp.events('work_handed_over'), 1::bigint, 'and records nothing');
select pg_temp.sign_in('a1');
select is(pg_temp.hand('15', '16'), '1', 'the CEO moves the Operations booking');
select is(pg_temp.counts('15'), 'none', 'and nothing open is left');
select is(pg_temp.hand('16', '15'), '9', 'the same reason hands all of it back');
select is(pg_temp.hand('15', '16'), '9', 'and over again');
reset role;
-- Two pieces of work with one id, a lead and a task: each is its own.
insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
values (pg_temp.id('21'), pg_temp.id('1'), pg_temp.id('16'), pg_temp.id('c1'), pg_temp.id('b1'), 'follow_up', 'open', 'Same id');
update public.users set is_active = false where id = pg_temp.id('16');
set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.hand('16', '11'), '10', 'the work of an account already switched off can still be handed over');
select is((select string_agg(k || ' ' || jsonb_array_length(v), ', ' order by k) from public.events e, jsonb_each(e.payload -> 'moved') m(k, v)
  where e.event_type_code = 'work_handed_over' and e.entity_id = pg_temp.id('16') and v ? pg_temp.id('21')::text and e.payload ->> 'to_user_id' = pg_temp.id('11')::text),
  'lead 1, task 2', 'a task with the id of a lead moves beside it');

-- THE DOORS
reset role;
select is((select string_agg(p.proname, ' ' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('app', 'public') and p.proname in ('open_work', 'open_work_counts', 'hand_over_work') and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))), null,
  'none of them runs with more than the caller''s rights, and nobody signed out may call them');
select * from finish();
rollback;
