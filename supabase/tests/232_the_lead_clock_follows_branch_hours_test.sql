-- pgTAP: the lead clock counts only the hours a branch is open.
--
-- Before this change a lead that arrived at closing time was warned about after 15 minutes and moved
-- to a colleague after 30, all through the night and on public holidays, so the morning began with
-- leads that had changed hands while nobody was at work. The clock now counts open time only.
--
-- The first part reads the opening periods at fixed instants (Cairo is UTC+2 in winter, UTC+3 in
-- summer). The second part runs the job itself, with hours placed around the current moment.
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE BUSINESS OBSERVABILITY PRIVILEGE INPUT REPLAY CONCURRENCY=N/A
--   CONCURRENCY: one connection cannot race itself; set_branch_hours locks the branch row and the job
--   takes an advisory lock, and both are exercised by the concurrent proof kept with the contract.
create extension if not exists pgtap with schema extensions;
begin;
select plan(80);

insert into auth.users (id, email, email_confirmed_at) values
  ('23200000-0000-0000-0000-0000000000a0','owner232@t.test',now()),
  ('23200000-0000-0000-0000-0000000000a1','emp232a@t.test',now()),
  ('23200000-0000-0000-0000-0000000000a2','emp232b@t.test',now()),
  ('23200000-0000-0000-0000-0000000000a3','mgr232@t.test',now()),
  ('23200000-0000-0000-0000-0000000000b0','owner232x@t.test',now());
insert into public.tenants (id, name, slug, status) values
  ('23200000-0000-0000-0000-000000000001','Clock A','clock-232-a','active'),
  ('23200000-0000-0000-0000-000000000002','Clock B','clock-232-b','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t, public.subscription_plans sp
where t.slug in ('clock-232-a','clock-232-b') and sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('23200000-0000-0000-0000-000000000011','23200000-0000-0000-0000-000000000001','A main','a-main-232'),
  ('23200000-0000-0000-0000-000000000012','23200000-0000-0000-0000-000000000001','A second','a-second-232'),
  ('23200000-0000-0000-0000-000000000021','23200000-0000-0000-0000-000000000002','B main','b-main-232');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('23200000-0000-0000-0000-000000000031','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','sales','Sales A');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('23200000-0000-0000-0000-000000000040','23200000-0000-0000-0000-000000000001','Owner A','owner232@t.test',true,'23200000-0000-0000-0000-0000000000a0'),
  ('23200000-0000-0000-0000-000000000041','23200000-0000-0000-0000-000000000001','Emp One','emp232a@t.test',true,'23200000-0000-0000-0000-0000000000a1'),
  ('23200000-0000-0000-0000-000000000042','23200000-0000-0000-0000-000000000001','Emp Two','emp232b@t.test',true,'23200000-0000-0000-0000-0000000000a2'),
  ('23200000-0000-0000-0000-000000000043','23200000-0000-0000-0000-000000000001','Manager','mgr232@t.test',true,'23200000-0000-0000-0000-0000000000a3'),
  ('23200000-0000-0000-0000-000000000050','23200000-0000-0000-0000-000000000002','Owner B','owner232x@t.test',true,'23200000-0000-0000-0000-0000000000b0');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select '23200000-0000-0000-0000-000000000001', u.id, '23200000-0000-0000-0000-000000000011', '23200000-0000-0000-0000-000000000031', true
from public.users u where u.id in ('23200000-0000-0000-0000-000000000041','23200000-0000-0000-0000-000000000042','23200000-0000-0000-0000-000000000043');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t::uuid, v.u::uuid, r.id, 'tenant'
from (values
  ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000040','owner'),
  ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000041','employee'),
  ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000042','employee'),
  ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000043','branch_manager'),
  ('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000050','owner')) v(t, u, c)
join public.roles r on r.code = v.c;
insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('23200000-0000-0000-0000-000000000061','23200000-0000-0000-0000-000000000001','person','Clock Customer');
insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code) values
  ('23200000-0000-0000-0000-000000000071','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','23200000-0000-0000-0000-000000000031','23200000-0000-0000-0000-000000000061','direct_call','Clock lead','new');

-- Helpers of this test only. hours(): the periods of one branch replace what was there.
create function pg_temp.hours(p_branch uuid, p_rows text) returns void language sql as $$
  delete from public.branch_business_hours where branch_id = p_branch;
  insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
  select b.tenant_id, b.id, split_part(r, ' ', 1)::smallint, split_part(r, ' ', 2)::time, split_part(r, ' ', 3)::time, false
  from public.branches b, unnest(string_to_array(p_rows, ',')) r where b.id = p_branch;
$$;
create function pg_temp.open_of(p_from text, p_to text) returns tstzmultirange language sql as $$
  select app.branch_open_periods('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',
                                 p_from::timestamptz, p_to::timestamptz);
$$;
create function pg_temp.open_time(p_from text, p_to text) returns interval language sql as $$
  select coalesce(sum(upper(r) - lower(r)), interval '0') from unnest(pg_temp.open_of(p_from, p_to)) r;
$$;
-- One period that opened p_ago before now and closes ten minutes from now.
create function pg_temp.opened_ago(p_ago interval) returns void language sql as $$
  select pg_temp.hours('23200000-0000-0000-0000-000000000011',
    extract(dow from (now() - p_ago) at time zone 'Africa/Cairo')::int || ' '
    || ((now() - p_ago) at time zone 'Africa/Cairo')::time || ' '
    || ((now() + interval '10 minutes') at time zone 'Africa/Cairo')::time);
$$;
create function pg_temp.warnings() returns int language sql as $$
  select count(*)::int from public.events where event_type_code = 'lead_sla_warning'
    and entity_id = '23200000-0000-0000-0000-000000000071';
$$;
create function pg_temp.handler() returns uuid language sql as $$
  select assigned_user_id from public.lead_assignments
  where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
$$;

-- ==================== 1. The opening periods, at fixed instants =========================
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange,
  'a branch with no hours has no answer, so its clock always runs');

select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'),
  '{["2026-01-12 07:00+00","2026-01-12 15:00+00")}'::tstzmultirange, 'Monday 09:00 to 17:00 in Cairo');
select is(pg_temp.open_of('2026-01-12 14:30+00','2026-01-13 09:00+00'),
  '{["2026-01-12 14:30+00","2026-01-12 15:00+00")}'::tstzmultirange, 'only the part after the start counts');
select is(pg_temp.open_of('2026-01-13 00:00+00','2026-01-14 00:00+00'), '{}'::tstzmultirange,
  'a day without a period is closed, not unknown');
select is(pg_temp.open_of('2026-01-12 10:00+00','2026-01-12 09:00+00'), '{}'::tstzmultirange,
  'an end before the start gives no time and no error');
select is(app.branch_open_periods('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000011',
  '2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange, 'another company never reads these hours');
select is(app.branch_open_periods('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000012',
  '2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange, 'nor does another branch');

select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 13:00,1 16:00 21:00');
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'),
  '{["2026-01-12 07:00+00","2026-01-12 11:00+00"),["2026-01-12 14:00+00","2026-01-12 19:00+00")}'::tstzmultirange,
  'two periods in one day, with the break left out');

select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 20:00 02:00');
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'),
  '{["2026-01-12 18:00+00","2026-01-13 00:00+00")}'::tstzmultirange, 'a period past midnight ends the next day');
select is(pg_temp.open_of('2026-01-12 22:30+00','2026-01-14 00:00+00'),
  '{["2026-01-12 22:30+00","2026-01-13 00:00+00")}'::tstzmultirange, '...and is still found when we start after midnight');

select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 00:00 00:00');
select is(pg_temp.open_time('2026-01-11 00:00+00','2026-01-14 00:00+00'), interval '24 hours', 'the same time twice is a full day');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','0 00:00 00:00,1 00:00 00:00,2 00:00 00:00');
select is(pg_temp.open_of('2026-01-11 10:00+00','2026-01-13 10:00+00'),
  '{["2026-01-11 10:00+00","2026-01-13 10:00+00")}'::tstzmultirange, 'days that touch become one period, counted once');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00,1 12:00 18:00');
select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-13 00:00+00'), interval '9 hours', 'periods that overlap are counted once');

-- A branch whose only rows say closed is closed, not without hours.
delete from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011';
insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, is_closed) values
  ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',1,true);
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a branch marked closed is closed, not always open');

-- Days off.
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000002', null, 'B day off', '2026-01-12', false),
  ('23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000012', 'Second branch off', '2026-01-12', false),
  ('23200000-0000-0000-0000-000000000001', null, 'Old day, once', '2020-01-12', false);
select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-13 00:00+00'), interval '8 hours',
  'a day off of another company, of another branch, or of another year changes nothing');
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000081','23200000-0000-0000-0000-000000000001', null, 'Company off', '2026-01-12', false);
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a company day off closes the branch');
delete from public.holidays where id = '23200000-0000-0000-0000-000000000081';
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000082','23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000011', 'Branch off', '2026-01-12', false);
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a day off of this branch closes it');
delete from public.holidays where id = '23200000-0000-0000-0000-000000000082';
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000083','23200000-0000-0000-0000-000000000001', null, 'Every year', '2019-01-12', true);
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a yearly day off closes it every year');
delete from public.holidays where id = '23200000-0000-0000-0000-000000000083';

-- A period from Monday 22:00 to Tuesday 03:00, with the holiday on either side of midnight.
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 22:00 03:00');
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000082','23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000011', 'Tuesday off', '2026-01-13', false);
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'),
  '{["2026-01-12 20:00+00","2026-01-12 22:00+00")}'::tstzmultirange, 'a holiday ends the period that began the evening before');
update public.holidays set holiday_date = '2020-01-13', is_recurring = true where id = '23200000-0000-0000-0000-000000000082';
select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-14 00:00+00'), interval '2 hours', '...a yearly one as well');
update public.holidays set holiday_date = '2026-01-12', is_recurring = false where id = '23200000-0000-0000-0000-000000000082';
select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'), '{}'::tstzmultirange, 'and no period opens on a holiday, not even its part after midnight');
delete from public.holidays where id = '23200000-0000-0000-0000-000000000082';

-- The two nights on which Cairo changes its clock.
select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:30 01:10');
select lives_ok($$select pg_temp.open_of('2026-04-23 12:00+00','2026-04-25 00:00+00')$$,
  'a short period that starts inside the hour that spring skips raises no error');
select is(pg_temp.open_time('2026-04-23 12:00+00','2026-04-25 00:00+00'), interval '10 minutes', '...and only its real minutes count');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:10 00:50');
select is(pg_temp.open_time('2026-04-23 12:00+00','2026-04-25 00:00+00'), interval '0', 'a period wholly inside the skipped hour gives no time');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:30 02:00');
select is(pg_temp.open_of('2026-04-23 12:00+00','2026-04-25 00:00+00'),
  '{["2026-04-23 22:00+00","2026-04-23 23:00+00")}'::tstzmultirange, 'a longer one starts when the clock has jumped');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','4 23:15 23:45');
select is(pg_temp.open_of('2026-10-28 12:00+00','2026-10-31 00:00+00'),
  '{["2026-10-29 20:15+00","2026-10-29 20:45+00"),["2026-10-29 21:15+00","2026-10-29 21:45+00")}'::tstzmultirange,
  'a period inside the hour that autumn shows twice counts both times');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:00 00:00');
select is(pg_temp.open_time('2026-04-23 00:00+00','2026-04-26 00:00+00'), interval '23 hours', 'the spring day has 23 hours');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','4 00:00 00:00');
select is(pg_temp.open_time('2026-10-28 00:00+00','2026-10-31 00:00+00'), interval '25 hours', 'the autumn day has 25 hours');
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
select is(pg_temp.open_of('2026-07-06 00:00+00','2026-07-07 00:00+00'),
  '{["2026-07-06 06:00+00","2026-07-06 14:00+00")}'::tstzmultirange, 'in summer 09:00 in Cairo is 06:00 UTC');

-- ==================== 2. The job itself ==================================================
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);
select lives_ok($$select app.assign_lead('23200000-0000-0000-0000-000000000071','23200000-0000-0000-0000-000000000041','initial')$$,
  'fixture: the manager assigns the lead');
reset role; select set_config('request.jwt.claims', null, true);
-- The assignment is three hours old. History is immutable by trigger, so only this fixture lifts it.
set constraints all immediate;
alter table public.lead_assignments disable trigger lead_assignments_immutable;
update public.lead_assignments set assigned_at = now() - interval '3 hours'
where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
set constraints all immediate;
alter table public.lead_assignments enable trigger lead_assignments_immutable;
set constraints all deferred;
delete from public.holidays where tenant_id = '23200000-0000-0000-0000-000000000001';

select pg_temp.opened_ago(interval '10 minutes');
select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'three hours old, but open for ten minutes: nothing is due');
select is(pg_temp.warnings(), 0, '...and no warning was written');

select pg_temp.opened_ago(interval '20 minutes');
select is((select string_agg(s.action, ',') from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 'warned', 'open for twenty minutes: the warning is due');
select is(pg_temp.warnings(), 1, '...and it is written once');
select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'the same moment again: not warned twice, not moved');
select is(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...the handler is unchanged');

-- Closed now: a company day off today, while every day is open all day.
select pg_temp.hours('23200000-0000-0000-0000-000000000011',
  '0 00:00 00:00,1 00:00 00:00,2 00:00 00:00,3 00:00 00:00,4 00:00 00:00,5 00:00 00:00,6 00:00 00:00');
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000084','23200000-0000-0000-0000-000000000001', null, 'Today off',
   (now() at time zone 'Africa/Cairo')::date, false);
select is((select count(*)::int from app.process_lead_sla(interval '0 seconds', interval '0 seconds') s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0,
  'a warned lead is never moved while the branch is closed, however long it has waited');
select is(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...the handler is unchanged');
delete from public.holidays where id = '23200000-0000-0000-0000-000000000084';

select pg_temp.opened_ago(interval '40 minutes');
select is((select string_agg(s.action, ',') from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 'reassigned', 'open again for forty minutes: the lead moves');
select isnt(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...to another handler');

-- An assignment stamped later than now (a clock that was set back) is new, not an error.
set constraints all immediate;
alter table public.lead_assignments disable trigger lead_assignments_immutable;
update public.lead_assignments set assigned_at = now() + interval '1 hour'
where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'an assignment stamped in the future is treated as new');
update public.lead_assignments set assigned_at = now() - interval '3 hours'
where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
set constraints all immediate;
alter table public.lead_assignments enable trigger lead_assignments_immutable;
set constraints all deferred;

-- No hours at all: today's behaviour stays.
delete from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011';
select ok((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071') = 1, 'a branch with no hours keeps a clock that always runs');

-- ==================== 3. Who may change the hours, and with what =========================
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$, '42501', null,
  'an employee cannot set the hours');
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal1"}', true);
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$, '42501', null,
  'nor can an owner without the second sign-in step');
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011',
  '[{"day":1,"opens":"09:00","closes":"13:00"},{"day":1,"opens":"16:00","closes":"21:00"},{"day":1,"opens":"09:00","closes":"13:00"}]'), 2,
  'an owner sets two periods; the one sent twice is kept once');
select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"02:00"}]'), 1,
  'a second save replaces the whole set');
select results_eq($$select day_of_week::int, opens_at, closes_at from public.branch_business_hours
  where branch_id = '23200000-0000-0000-0000-000000000011'$$,
  $$values (2, '10:00'::time, '02:00'::time)$$, '...only the new period is left');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000021','[]')$$, '42501', 'branch is not in your tenant',
  'a branch of another company is refused');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":7,"opens":"09:00","closes":"13:00"}]')$$,
  '22023', null, 'day 7 is refused');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"9:00","closes":"24:00"}]')$$,
  '22023', null, 'a time that is not HH:MM is refused');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"09:00:60","closes":"13:00"}]')$$,
  '22023', null, 'nor are 60 seconds a time');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"09:00"}]')$$,
  '22023', null, 'a period without an end is refused');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','{"day":1}')$$,
  '22023', null, 'something that is not a list is refused');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011',
  (select jsonb_agg(jsonb_build_object('day',1,'opens','09:00','closes','10:00')) from generate_series(1,29)))$$,
  '22023', null, 'more than 28 periods are refused');
select is((select count(*)::int from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011'), 1,
  'a refused save leaves the saved hours as they were');
select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]'), 0, 'an empty list clears the hours');

-- Days off are removed by the same people.
reset role; select set_config('request.jwt.claims', null, true);
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000085','23200000-0000-0000-0000-000000000001', null, 'To remove', '2026-01-07', true);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', null, 'an employee cannot remove a day off');
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000b0","aal":"aal2"}', true);
select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', 'holiday is not in your tenant',
  'nor can the owner of another company');
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal1"}', true);
select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', 'multi-factor authentication required for this role',
  'an owner without the second sign-in step cannot remove it');
select is((select count(*) from public.holidays where id = '23200000-0000-0000-0000-000000000085'), 1::bigint, 'and the day off is still there');
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
select is(public.remove_holiday('23200000-0000-0000-0000-000000000085'), '23200000-0000-0000-0000-000000000085'::uuid, 'an owner removes it');
reset role; select set_config('request.jwt.claims', null, true);

-- History names who changed the hours or a holiday, once for each change, with what stood before and after.
create function pg_temp.told(p_type text) returns text language sql as $$
  select string_agg(concat_ws(' ', e.entity_type, u.full_name, coalesce(e.payload->'previous', 'null'::jsonb)::text, '>', coalesce(e.payload->'current', 'null'::jsonb)::text), ' | ' order by e.seq)
  from public.events e left join public.users u on u.id = e.actor_user_id
  where e.event_type_code = p_type and e.seq > current_setting('t232.seq')::bigint $$;
create function pg_temp.mark() returns text language sql as $$
  select set_config('t232.seq', (select max(seq) from public.events)::text, true) $$;
create function pg_temp.as_owner() returns text language sql as $$
  select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true) $$;
delete from public.holidays where tenant_id = '23200000-0000-0000-0000-000000000001';
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 13:00,1 14:00 18:00,2 10:00 12:00');
select pg_temp.mark(); select pg_temp.as_owner(); set local role authenticated;
select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"12:00"},{"day":3,"opens":"22:00","closes":"02:00"}]');
reset role;
select is(pg_temp.told('branch_hours_changed'),
  'branch Owner A {"day_1": "09:00-13:00, 14:00-18:00", "day_2": "10:00-12:00"} > {"day_2": "10:00-12:00", "day_3": "22:00-02:00"}',
  'one save of the hours is one entry, with the person and every day before and after');
select pg_temp.mark(); set local role authenticated;
select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":3,"opens":"22:00","closes":"02:00"},{"day":2,"opens":"10:00","closes":"12:00"}]');
reset role;
select is(pg_temp.told('branch_hours_changed'), null, 'saving the same hours again records nothing');
set local role authenticated;
insert into public.branch_business_hours (id, tenant_id, branch_id, day_of_week, opens_at, closes_at) values
  ('23200000-0000-0000-0000-000000000091','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',4,'09:00','17:00');
update public.branch_business_hours set is_closed = true where id = '23200000-0000-0000-0000-000000000091';
update public.branch_business_hours set notes = 'Stocktaking' where id = '23200000-0000-0000-0000-000000000091';
reset role;
select is(pg_temp.told('branch_hours_changed'),
  'branch Owner A {} > {"day_4": "09:00-17:00"} | branch Owner A {"day_4": "09:00-17:00"} > {"day_4": "-"}',
  'a period written directly is recorded too, and a note alone is not a change of hours');
select pg_temp.mark(); set local role authenticated;
update public.branch_business_hours set is_closed = false where id = '23200000-0000-0000-0000-000000000091';
update public.branch_business_hours set opens_at = '09:00:30' where id = '23200000-0000-0000-0000-000000000091';
update public.branch_business_hours set branch_id = '23200000-0000-0000-0000-000000000012' where id = '23200000-0000-0000-0000-000000000091';
reset role;
select is(pg_temp.told('branch_hours_changed'),
  'branch Owner A {"day_4": "-"} > {"day_4": "09:00-17:00"} | branch Owner A {"day_4": "09:00-17:00"} > {"day_4": "09:00:30-17:00"} | branch Owner A {"day_4": "09:00:30-17:00"} > {} | branch Owner A {} > {"day_4": "09:00:30-17:00"}',
  'a change of seconds is recorded, and a period moved to another branch leaves the one and joins the other');
select is((select string_agg(right(e.entity_id::text, 2), ' ' order by e.seq) from public.events e
  where e.event_type_code = 'branch_hours_changed' and e.seq > current_setting('t232.seq')::bigint), '11 11 11 12', '...each entry on its own branch');
select pg_temp.mark(); set local role authenticated;
select is(public.set_branch_hours('23200000-0000-0000-0000-000000000012','[{"day":4,"opens":"09:00:30","closes":"17:00:00"}]'), 1, 'a time may carry its seconds');
reset role;
select is(pg_temp.told('branch_hours_changed'), null, '...and saving the same hours again records nothing');
select pg_temp.mark(); set local role authenticated;
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000087','23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', true),
  ('23200000-0000-0000-0000-000000000088','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','Move','2026-02-01',false);
reset role;
select is(pg_temp.told('holiday_changed'),
  'tenant Owner A null > {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-07", "is_recurring": true} | branch Owner A null > {"name": "Move", "branch_id": "23200000-0000-0000-0000-000000000011", "holiday_date": "2026-02-01", "is_recurring": false}',
  'an added holiday is recorded on the company, or on the one branch it is for');
set local role authenticated;
select throws_ok($$insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', false)$$, '23505', null, 'the same company holiday is never kept twice');
select pg_temp.mark();
insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', false)
on conflict (tenant_id, branch_id, name, holiday_date) do update set is_recurring = excluded.is_recurring;
reset role;
select is((select count(*)::text || ' ' || bool_or(is_recurring)::text from public.holidays where name = 'Feast'), '1 false', 'added again as once only, it is the same holiday and no longer yearly');
select matches(pg_temp.told('holiday_changed'), '"is_recurring": true} > .*"is_recurring": false}', '...and History says so');
update public.holidays set is_recurring = true where id = '23200000-0000-0000-0000-000000000087';
select pg_temp.mark(); set local role authenticated;
update public.holidays set holiday_date = '2026-01-08' where id = '23200000-0000-0000-0000-000000000087';
update public.holidays set description = 'Moved by a day' where id = '23200000-0000-0000-0000-000000000087';
select public.remove_holiday('23200000-0000-0000-0000-000000000087');
reset role;
select is(pg_temp.told('holiday_changed'),
  'tenant Owner A {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-07", "is_recurring": true} > {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-08", "is_recurring": true} | tenant Owner A {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-08", "is_recurring": true} > null',
  'a moved and a removed holiday are recorded, and a description alone is not');
select pg_temp.mark(); select set_config('request.jwt.claims', null, true);
delete from public.holidays where id = '23200000-0000-0000-0000-000000000088';
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
select is(concat(pg_temp.told('holiday_changed'), pg_temp.told('branch_hours_changed')), '', 'the platform''s own upkeep names nobody and records nothing');
select ok(not has_function_privilege('authenticated','app.branch_hours_by_day(uuid)','execute')
      and not has_function_privilege('authenticated','app.branch_period_text(boolean, time, time)','execute')
      and not has_function_privilege('authenticated','app.emit_branch_hours_change()','execute')
      and not has_function_privilege('authenticated','app.emit_holiday_change()','execute'),
  'nobody signed in calls the recorders themselves');

-- A company whose subscription has ended reads its hours and changes nothing, also when only clearing.
insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
  ('23200000-0000-0000-0000-000000000086','23200000-0000-0000-0000-000000000001', null, 'Kept', '2026-01-07', true);
select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = '23200000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"12:00"}]')$$,
  '42501', null, 'a suspended company cannot change its hours');
select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$,
  '42501', null, '...nor clear them');
select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000086')$$,
  '42501', null, '...nor remove a day off');
reset role; select set_config('request.jwt.claims', null, true);
select pg_temp.hours('23200000-0000-0000-0000-000000000021','1 09:00 17:00');
select throws_ok($$insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
  values ('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000021', 9, '09:00','10:00', false)$$,
  '23514', null, 'the table itself refuses a day that does not exist');

select ok(has_function_privilege('authenticated','public.set_branch_hours(uuid,jsonb)','execute')
      and has_function_privilege('authenticated','public.remove_holiday(uuid)','execute')
      and not has_function_privilege('anon','public.set_branch_hours(uuid,jsonb)','execute')
      and not has_function_privilege('anon','public.remove_holiday(uuid)','execute')
      and not has_function_privilege('authenticated','app.branch_open_periods(uuid,uuid,timestamptz,timestamptz)','execute')
      and not has_function_privilege('authenticated','app.process_lead_sla(interval,interval)','execute'),
  'signed-in people reach the two saves only; the clock and the job stay on the server');

select * from finish();
rollback;
