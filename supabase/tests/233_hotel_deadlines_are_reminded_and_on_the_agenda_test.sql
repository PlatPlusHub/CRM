-- V1 step 2, part b: a hotel option that runs out and a free cancellation that ends are kept on the stay, staff are
-- reminded once 48 hours and once 24 hours before, and both stand on the agenda.
-- FOUND (main ac454eb): booking_item_hotel_stays holds no deadline, so a room is lost or charged with no warning.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(62);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('c2330000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
$$;
create function pg_temp.d(n integer) returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date + n;
$$;
-- The instant n hours from now.
create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
  select now() + n * interval '1 hour';
$$;
-- What is due for one booking item, the instant in the window key written as T and the stays it names left out.
create function pg_temp.due(p text) returns text language sql as $$
  select string_agg(r.kind || ':' || regexp_replace(regexp_replace(r.window_key, '/\d{9,}/', '/T/'), '/[0-9a-f-]{36}(,[0-9a-f-]{36})*$', ''), ' | ' order by r.window_key)
  from app.reminders_due() r where r.entity_id = pg_temp.u(p);
$$;
create function pg_temp.told(p text) returns text language sql as $$
  select string_agg(x.full_name || 'x' || x.n, ',' order by x.full_name)
  from (select u.full_name, count(*) as n from public.notifications n join public.users u on u.id = n.target_user_id
        where n.related_entity_id = pg_temp.u(p) group by u.full_name) x;
$$;
-- The hotel deadlines the caller sees on the agenda, both days included.
create function pg_temp.agenda(p_from integer, p_to integer) returns text language sql as $$
  select string_agg(a.kind || ' ' || a.title || ' ' || a.reference, ' | ' order by a.kind, a.title)
  from app.staff_agenda(pg_temp.d(p_from), pg_temp.d(p_to)) a where a.kind like 'hotel%deadline';
$$;

insert into auth.users (id, email) values
  (pg_temp.u('a1'),'mgr233@example.com'), (pg_temp.u('a2'),'emp233@example.com'), (pg_temp.u('b1'),'rival233@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.u('1'),'Hotel Travel','hotel-travel-233','active','EGP'),
  (pg_temp.u('2'),'Rival Travel','rival-travel-233','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
  (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr233@example.com',true,pg_temp.u('a1')),
  (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp233@example.com',true,pg_temp.u('a2')),
  (pg_temp.u('13'),pg_temp.u('1'),'Left','left233@example.com',false,null),
  (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival233@example.com',true,pg_temp.u('b1'));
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
-- f1 open, f2 archived later, f3 cancelled later, f9 the rival's.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date) values
  (pg_temp.u('f1'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B1','R233-1',pg_temp.u('12'),pg_temp.d(10)),
  (pg_temp.u('f2'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B2','R233-2',pg_temp.u('12'),pg_temp.d(10)),
  (pg_temp.u('f3'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B3','R233-3',pg_temp.u('12'),pg_temp.d(10)),
  (pg_temp.u('f9'),pg_temp.u('2'),pg_temp.u('b02'),pg_temp.u('c02'),pg_temp.u('d2'),'confirmed','B9','R233-9',pg_temp.u('21'),pg_temp.d(10));
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), 'hotel', 'confirmed', 'EGP', pg_temp.u(v.ow), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('401','f1','12'), ('402','f1','12'), ('403','f1','12'), ('404','f1','12'), ('405','f1','12'), ('406','f1','12'), ('407','f1','12'),
             ('408','f2','12'), ('409','f1','12'), ('410','f1','12'), ('411','f1','12'), ('412','f1','13'), ('413','f3','12')) as v(id, bk, ow);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
values (pg_temp.u('499'), pg_temp.u('2'), pg_temp.u('f9'), 'hotel', 'confirmed', 'EGP', pg_temp.u('21'), pg_temp.u('b02'), pg_temp.u('c02'));

-- option and cancel are hours from now; the number is the supplier's confirmation.
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number, option_expires_at, free_cancellation_ends_at)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.item), v.hotel, pg_temp.d(10), pg_temp.d(12), v.num, pg_temp.h(v.opt), pg_temp.h(v.can)
from (values ('601','1','401','Alpha',  null, 30::numeric, null::numeric),
             ('602','1','402','Beta',   null,  5,  null),
             ('603','1','403','Gamma',  'C1',  5,  null),
             ('604','1','404','Delta',  'C2',  null, 30),
             ('605','1','405','Nile A', null, 30,  null),
             ('606','1','405','Nile B', null, 30,  null),
             ('607','1','406','Removed',null, 30,  30),
             ('608','1','407','Dropped',null, 30,  30),
             ('609','1','408','Shelved',null, 30,  30),
             ('610','1','409','Past',   null, -1,  49),
             ('611','1','410','Both',   null,  5,  30),
             ('612','1','411','First',  null,  5,  null),
             ('613','1','411','Second', null, 30,  null),
             ('614','1','412','Orphan', null, 30,  null),
             ('615','1','413','Called off', null, 30, 30),
             ('699','2','499','Rival Inn', null, 30, 30)) as v(id, t, item, hotel, num, opt, can);
update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('607');
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('407');
update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('f2');
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f3');

-- 1 the stay keeps both deadlines, and neither can fall after the guests arrive
select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name = 'booking_item_hotel_stays'
           and column_name in ('option_expires_at','free_cancellation_ends_at') and data_type = 'timestamp with time zone' and is_nullable = 'YES'), 2,
          'a stay keeps an option end and a free cancellation end, both optional');
select lives_ok($q$ update public.booking_item_hotel_stays set option_expires_at = (pg_temp.d(10) + time '23:59') at time zone 'Africa/Cairo',
  free_cancellation_ends_at = (pg_temp.d(10) + time '23:59') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
  'a deadline late on the day of arrival is accepted, by the Cairo date');
select throws_ok($q$ update public.booking_item_hotel_stays set option_expires_at = (pg_temp.d(11) + time '00:00') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
  '23514', null, 'an option that ends after arrival is refused');
select throws_ok($q$ update public.booking_item_hotel_stays set free_cancellation_ends_at = (pg_temp.d(11) + time '00:00') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
  '23514', null, 'a free cancellation that ends after arrival is refused');
select throws_ok($q$ update public.booking_item_hotel_stays set check_in_on = pg_temp.d(0), check_out_on = pg_temp.d(1) where id = pg_temp.u('604') $q$,
  '23514', null, 'an earlier arrival cannot leave a deadline behind it');

update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(5) where id = pg_temp.u('603');

-- 2 what is due
select is(pg_temp.due('401'), 'hotel_deadline:option/T/48', 'an unconfirmed option inside two days is due');
select is(pg_temp.due('402'), 'hotel_deadline:option/T/24', 'an unconfirmed option inside one day is due again, as the last call');
select is(pg_temp.due('403'), null, 'an option on confirmed rooms is not a deadline any more');
select is(pg_temp.due('404'), 'hotel_deadline:cancellation/T/48', 'free cancellation is due for confirmed rooms too');
select is(pg_temp.due('405'), 'hotel_deadline:option/T/48', 'two hotels of one item with one deadline are one reminder');
select is(pg_temp.due('406'), null, 'a removed stay is not due');
select is(pg_temp.due('407'), null, 'a cancelled item is not due');
select is(pg_temp.due('408'), null, 'an archived booking is not due');
select is(pg_temp.due('413'), null, 'a cancelled booking is not due');
select is(pg_temp.due('409'), null, 'a past option and a cancellation more than two days away are not due');
select is(pg_temp.due('410'), 'hotel_deadline:cancellation/T/48 | hotel_deadline:option/T/24', 'an option and a free cancellation are two reminders');
select is((select count(distinct r.window_key)::int from app.reminders_due() r where r.entity_id = pg_temp.u('411')), 2,
  'two hotels with two deadlines are two reminders');
select is((select r.title || '/' || r.body from app.reminders_due() r where r.entity_id = pg_temp.u('405')),
  'Hotel option running out/Booking R233-1, Nile A, Nile B: the rooms are not confirmed and the option ends '
  || to_char(pg_temp.h(30) at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.', 'the option reminder names the booking, the hotels and the Cairo time');
select is((select r.title || '/' || r.body from app.reminders_due() r where r.entity_id = pg_temp.u('404')),
  'Free cancellation ending/Booking R233-1, Delta: free cancellation ends '
  || to_char(pg_temp.h(30) at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.', 'the cancellation reminder names the booking, the hotel and the Cairo time');
select is((select count(*)::int from app.reminders_due() r where r.kind = 'hotel_deadline' and r.body like '%Private Customer%'), 0, 'no reminder carries the customer name');
select ok((select bool_and(r.entity_type = 'booking_item' and r.branch_id = pg_temp.u('b01') and r.department_id = pg_temp.u('c01'))
           from app.reminders_due() r where r.kind = 'hotel_deadline' and r.tenant_id = pg_temp.u('1')), 'each reminder carries its item, branch and department');

-- 3 the pass tells the right person once for each window
select lives_ok($q$ select app.process_reminders() $q$, 'the reminder pass runs');
select is(pg_temp.told('401'), 'Empx1', 'the owner of the item is told once');
select is(pg_temp.told('410'), 'Empx2', 'two deadlines of one item are told as two');
select is(pg_temp.told('412'), 'Mgrx1', 'the branch manager is told when the owner has left');
select is(pg_temp.told('499'), 'Rivalx2', 'the other company is told about both deadlines of its own stay');
select is((select count(*)::int from public.notifications n join public.users u on u.id = n.target_user_id
           where n.notification_type_code = 'hotel_deadline' and u.tenant_id <> n.tenant_id), 0, 'nobody is told about another company');
select is(app.process_reminders(), 0, 'a second pass tells nobody again');
select is(pg_temp.told('401'), 'Empx1', 'and the owner still has one notification');
update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(31) where id = pg_temp.u('601');
select app.process_reminders();
select is(pg_temp.told('401'), 'Empx2', 'a new option date from the hotel is a new reminder');
update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(20) where id = pg_temp.u('601');
select app.process_reminders();
select is(pg_temp.told('401'), 'Empx3', 'the last day is told as well');
update public.booking_item_hotel_stays set confirmation_number = 'A-1' where id = pg_temp.u('601');
select is(pg_temp.due('401'), null, 'once the hotel confirms, the option is no longer due');

-- 3b a stay that gets a deadline already told about is told in a reminder of its own; the others are not repeated
create function pg_temp.stay(p_id text, p_hotel text, p_hours numeric) returns void language sql as $$
  insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
  values (pg_temp.u(p_id), pg_temp.u('1'), pg_temp.u('414'), p_hotel, pg_temp.d(10), pg_temp.d(12), pg_temp.h(p_hours));
$$;
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
values (pg_temp.u('414'), pg_temp.u('1'), pg_temp.u('f1'), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
select pg_temp.stay('621', 'Oasis A', 30); select pg_temp.stay('622', 'Oasis B', 30);
select app.process_reminders();
select is(pg_temp.told('414'), 'Empx1', 'two hotels with one deadline are told once');
select pg_temp.stay('623', 'Oasis C', 30);
select is((select string_agg(split_part(r.body, ':', 1), ' | ') from app.reminders_due() r where r.entity_id = pg_temp.u('414')), 'Booking R233-1, Oasis C',
  'a hotel added later with the same deadline is due, and alone');
select app.process_reminders();
select is(pg_temp.told('414'), 'Empx2', 'and is told');
select pg_temp.stay('624', 'Oasis D', 40); select app.process_reminders();
update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(30) where id = pg_temp.u('624');
select app.process_reminders();
select is(pg_temp.told('414'), 'Empx4', 'a hotel whose deadline moves onto that moment is told about it too');
update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('621');
select is(pg_temp.due('414'), null, 'a hotel that leaves does not make the others due again');
select is(app.process_reminders(), 0, 'and nobody is told again');
update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(20) where id in (pg_temp.u('622'), pg_temp.u('623'), pg_temp.u('624'));
select app.process_reminders();
select is(pg_temp.told('414'), 'Empx5', 'the last day is one reminder for all of them again');
update public.booking_item_hotel_stays set is_active = false where booking_item_id = pg_temp.u('414') and is_active;

-- 3c the last day is told although the same deadline was told two days before
create function pg_temp.item(p_id text) returns void language sql as $$
  insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
  values (pg_temp.u(p_id), pg_temp.u('1'), pg_temp.u('f1'), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
$$;
select pg_temp.item('415');
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
values (pg_temp.u('631'), pg_temp.u('1'), pg_temp.u('415'), 'Same day', pg_temp.d(10), pg_temp.d(12), pg_temp.h(20));
-- What the pass wrote when this very deadline was still 48 hours away; the clock of a test does not move.
insert into public.reminder_log (tenant_id, notification_type_code, entity_type, entity_id, window_key, recipient_count)
values (pg_temp.u('1'), 'hotel_deadline', 'booking_item', pg_temp.u('415'),
        'option/' || extract(epoch from pg_temp.h(20))::bigint || '/48/' || pg_temp.u('631'), 1);
select is(pg_temp.due('415'), 'hotel_deadline:option/T/24', 'a deadline told at 48 hours is due again at 24');
select app.process_reminders(); select app.process_reminders();
select is(pg_temp.told('415'), 'Empx1', 'and is told once');
update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('631');

-- 3d a group larger than one row of the log's index holds is told in parts, all of it and nothing twice
select pg_temp.item('416');
insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
select pg_temp.u('1'), pg_temp.u('416'), 'Tower ' || lpad(n::text, 3, '0'), pg_temp.d(10), pg_temp.d(12), pg_temp.h(30) from generate_series(1, 300) n;
create function pg_temp.named() returns text language sql as $$
  select count(*) || ' of ' || count(distinct h.id) || ' in ' || count(distinct l.id) || ', key under 2000: ' || bool_and(octet_length(l.window_key) < 2000)
  from public.reminder_log l join public.booking_item_hotel_stays h on h.booking_item_id = l.entity_id and strpos(l.window_key, h.id::text) > 0
  where l.entity_id = pg_temp.u('416');
$$;
select lives_ok($q$ select app.process_reminders() $q$, 'the pass runs with 300 hotels on one deadline');
select is(pg_temp.named(), '300 of 300 in 8, key under 2000: true', 'each of them is named in exactly one of eight reminders');
select is(pg_temp.told('416'), 'Empx8', 'the owner is told all eight');
select is((select count(*)::int from public.scheduled_job_findings f where f.job_name = 'process_reminders/hotel_deadline' and f.finding_type_code = 'item_failed'), 0, 'and no reminder failed');
select is(app.process_reminders(), 0, 'a second pass tells nobody again');
insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
values (pg_temp.u('1'), pg_temp.u('416'), 'Tower late', pg_temp.d(10), pg_temp.d(12), pg_temp.h(30));
select app.process_reminders();
select is(pg_temp.told('416'), 'Empx9', 'and one added later is told alone');
update public.booking_item_hotel_stays set is_active = false where booking_item_id = pg_temp.u('416');

-- 4 a person can switch it off
select ok(exists (select 1 from public.catalog_values where catalog_type_code = 'notification_type' and code = 'hotel_deadline' and is_active), 'the notification type is in the list');
set local role authenticated;
select pg_temp.as_user(pg_temp.u('a2'));
select lives_ok($q$ select public.set_my_reminder_preference('hotel_deadline', false) $q$, 'a person can switch hotel reminders off');
select throws_ok($q$ select public.set_my_reminder_preference('hotel_dead', false) $q$, '23514', null, 'a kind that does not exist is still refused');
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(21) where id = pg_temp.u('602');
select app.process_reminders();
select is(pg_temp.told('402'), 'Empx1', 'after that no new hotel reminder reaches them');

-- 5 the agenda
set local role authenticated;
select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.agenda(-3, 9), 'hotel_cancellation_deadline Both R233-1 | hotel_cancellation_deadline Delta R233-1 | hotel_cancellation_deadline Past R233-1'
  || ' | hotel_option_deadline Beta R233-1 | hotel_option_deadline Both R233-1 | hotel_option_deadline First R233-1 | hotel_option_deadline Nile A R233-1'
  || ' | hotel_option_deadline Nile B R233-1 | hotel_option_deadline Orphan R233-1 | hotel_option_deadline Past R233-1 | hotel_option_deadline Second R233-1',
  'the agenda shows each open deadline, and none of a confirmed option, a removed stay, a cancelled item or booking or an archived one');
select is(pg_temp.agenda(5, 9), null, 'a day without a deadline shows none');
select ok((select bool_and(a.agenda_on = (a.starts_at at time zone 'Africa/Cairo')::date and a.entity_type = 'booking' and a.entity_id = pg_temp.u('f1') and a.booking_id = pg_temp.u('f1')
            and a.amount is null) from app.staff_agenda(pg_temp.d(-3), pg_temp.d(9)) a where a.kind like 'hotel%deadline'), 'each line stands on its Cairo day and opens the booking');
select pg_temp.as_user(pg_temp.u('b1'));
select is(pg_temp.agenda(-3, 9), 'hotel_cancellation_deadline Rival Inn R233-9 | hotel_option_deadline Rival Inn R233-9', 'another company sees only its own');
reset role; select set_config('request.jwt.claims', null, true);

-- 6 rights
set local role anon;
select throws_ok($q$ select * from public.booking_item_hotel_stays $q$, '42501', null, 'a visitor cannot read a stay');
select throws_ok($q$ select * from app.reminders_due() $q$, '42501', null, 'a visitor cannot read what is due');
reset role;
set local role authenticated;
select pg_temp.as_user(pg_temp.u('a2'));
select throws_ok($q$ select * from app.reminders_due() $q$, '42501', null, 'a member cannot read what is due for everybody');
select throws_ok($q$ select app.process_reminders() $q$, '42501', null, 'a member cannot run the pass');
select pg_temp.as_user(pg_temp.u('b1'));
select is((select count(*)::int from public.booking_item_hotel_stays where tenant_id = pg_temp.u('1')), 0, 'another company reads no stay of this one');
reset role; select set_config('request.jwt.claims', null, true);
select is((select string_agg(p.proname || ':' || p.prosecdef::text || ':' || p.provolatile::text, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'app' and p.proname in ('reminders_due','staff_agenda')), 'reminders_due:true:s,staff_agenda:false:s', 'the two functions keep their rights');
select ok(has_function_privilege('authenticated', 'app.staff_agenda(date,date)', 'execute') and not has_function_privilege('anon', 'app.staff_agenda(date,date)', 'execute'),
  'the agenda stays open to members only');

select * from finish();
rollback;
