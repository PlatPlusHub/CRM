-- F2 plan rows 1, 9, 12, 13 (2026-12-21): staff are reminded of passports, visas, documents, payments, ticketing
-- deadlines and quotations, once per window, and a sent quotation can be renewed.
-- FOUND (local stack at 144b361): an expiry list a person must open; no reminder, no ticketing deadline, no renewal.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(57);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('c2220000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
$$;
-- The Cairo calendar date n days from now.
create function pg_temp.d(n integer) returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date + n;
$$;
-- What is due for one entity: kind and window, a date written as days from today and an instant as T.
create function pg_temp.due(p text) returns text language sql as $$
  select string_agg(r.kind || ':' || case when r.window_key ~ '^\d{4}-' then (left(r.window_key, 10)::date - pg_temp.d(0))::text || substr(r.window_key, 11)
                                          else regexp_replace(r.window_key, '^\d+', 'T') end, ' | ' order by r.kind, r.window_key)
  from app.reminders_due() r where r.entity_id = pg_temp.u(p);
$$;
-- Who was told about one entity, and how often.
create function pg_temp.told(p text) returns text language sql as $$
  select string_agg(x.full_name || 'x' || x.n, ',' order by x.full_name)
  from (select u.full_name, count(*) as n from public.notifications n join public.users u on u.id = n.target_user_id
        where n.related_entity_id = pg_temp.u(p) group by u.full_name) x;
$$;

insert into auth.users (id, email) values
  (pg_temp.u('a1'),'mgr222@example.com'), (pg_temp.u('a2'),'emp222@example.com'), (pg_temp.u('b1'),'rival222@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.u('1'),'Reminder Travel','reminder-travel-222','active','EGP'),
  (pg_temp.u('2'),'Rival Travel','rival-travel-222','active','EGP'),
  (pg_temp.u('3'),'Lapsed Travel','lapsed-travel-222','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'), pg_temp.u('3'));
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa'),
  (pg_temp.u('b03'),pg_temp.u('3'),'Luxor','luxor'), (pg_temp.u('b04'),pg_temp.u('1'),'Giza','giza');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
  (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b04'),'sales','Giza Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr222@example.com',true,pg_temp.u('a1')),
  (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp222@example.com',true,pg_temp.u('a2')),
  (pg_temp.u('13'),pg_temp.u('1'),'Left','left222@example.com',false,null),
  (pg_temp.u('14'),pg_temp.u('1'),'GizaMgr','giza222@example.com',true,null),
  (pg_temp.u('15'),pg_temp.u('1'),'LeftMgr','leftmgr222@example.com',false,null),
  (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival222@example.com',true,pg_temp.u('b1')),
  (pg_temp.u('31'),pg_temp.u('3'),'Lapsed','lapsed222@example.com',true,null);
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
  (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
  (pg_temp.u('1'),pg_temp.u('14'),pg_temp.u('b04'),pg_temp.u('c04'),true),
  (pg_temp.u('1'),pg_temp.u('15'),pg_temp.u('b01'),pg_temp.u('c01'),true),
  (pg_temp.u('3'),pg_temp.u('31'),pg_temp.u('b03'),null,true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
             (pg_temp.u('1'),pg_temp.u('14'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('15'),'branch_manager'),
             (pg_temp.u('2'),pg_temp.u('21'),'owner'), (pg_temp.u('3'),pg_temp.u('31'),'branch_manager')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
  (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Customer'),
  (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer'),
  (pg_temp.u('d3'),pg_temp.u('3'),pg_temp.u('b03'),'person','Lapsed Customer');
-- f1 open, f2 cancelled, f3 owned by somebody who left, f4 travels in 3 days, f5 travels in 8 days.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date) values
  (pg_temp.u('f1'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B1','R222-1',pg_temp.u('12'),pg_temp.d(60)),
  (pg_temp.u('f2'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B2','R222-2',pg_temp.u('12'),pg_temp.d(3)),
  (pg_temp.u('f3'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B3','R222-3',pg_temp.u('13'),pg_temp.d(60)),
  (pg_temp.u('f4'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B4','R222-4',pg_temp.u('12'),pg_temp.d(3)),
  (pg_temp.u('f5'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B5','R222-5',pg_temp.u('12'),pg_temp.d(8));
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u(v.ow), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('401','f1','flight_ticket','12'), ('402','f3','flight_ticket','13'), ('403','f1','flight_ticket','12'),
             ('404','f1','visa','12'), ('405','f2','flight_ticket','12'), ('406','f1','flight_ticket','12'),
             ('407','f1','flight_ticket','12')) as v(id, bk, st, ow);

insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, passport_expiry_date, visa_expiry_date)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), 'P', v.id, 'P ' || v.id, 'adult', pg_temp.d(v.pass), pg_temp.d(v.visa)
from (values ('501','1','d1',25,null::int), ('502','1','d1',91,null), ('503','1','d1',90,null), ('504','1','d1',-1,null), ('505','1','d1',0,null),
             ('506','1','d1',7,null), ('507','1','d1',8,null), ('508','1','d1',null,10), ('509','1','d1',null,10), ('510','1','d1',20,null),
             ('511','1','d1',20,null), ('512','2','d2',20,null), ('513','3','d3',20,null)) as v(id, t, c, pass, visa);
update public.passengers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('511');
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  (pg_temp.u('1'),pg_temp.u('401'),pg_temp.u('501')), (pg_temp.u('1'),pg_temp.u('404'),pg_temp.u('508')),
  (pg_temp.u('1'),pg_temp.u('402'),pg_temp.u('510')), (pg_temp.u('1'),pg_temp.u('405'),pg_temp.u('509'));
-- The visa on the application of 508 has another date than the one on the passenger.
insert into public.booking_item_visa_applications (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, expires_on) values
  (pg_temp.u('1'),pg_temp.u('404'),pg_temp.u('508'),'SA',(select min(code) from public.catalog_values where catalog_type_code = 'visa_type'),pg_temp.d(40));

insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
select pg_temp.u(v.id), pg_temp.u('1'), (select min(code) from public.catalog_values where catalog_type_code = 'document_type'), v.title, v.st, v.conf,
       (pg_temp.d(5) + time '12:00') at time zone 'Africa/Cairo', pg_temp.u(v.by)
from (values ('601','Licence copy','active',false,'12'), ('602','Secret paper','active',true,'12'), ('603','Old copy','superseded',false,'12'),
             ('604','Orphan paper','active',false,'13')) as v(id, title, st, conf, by);
insert into public.document_links (tenant_id, document_id, booking_id) values (pg_temp.u('1'),pg_temp.u('604'),pg_temp.u('f1'));

insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.bk), 'I222-' || v.id, pg_temp.d(-5), pg_temp.d(v.due), v.cur, v.amt, v.st, pg_temp.u('11')
from (values ('301','f1',7,'EGP',1500::numeric,'issued'), ('302','f1',8,'EGP',100,'issued'), ('303','f1',5,'EGP',100,'draft'), ('304','f1',5,'EGP',100,'issued'),
             ('305','f1',5,'EGP',100,'issued'), ('306','f4',30,'EGP',400,'issued'), ('307','f4',30,'USD',50,'issued'), ('308','f5',30,'EGP',10,'issued'),
             ('309','f2',30,'EGP',10,'issued'), ('310','f1',-1,'EGP',10,'issued'), ('311',null,3,'EGP',70,'issued')) as v(id, bk, due, cur, amt, st);
update public.invoices set voided_at = now() where id = pg_temp.u('304');
insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
  (pg_temp.u('701'),pg_temp.u('1'),pg_temp.u('d1'),pg_temp.u('f1'),'customer_payment','cash','EGP',400,now()),
  (pg_temp.u('702'),pg_temp.u('1'),pg_temp.u('d1'),pg_temp.u('f1'),'customer_payment','cash','EGP',100,now());
insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
  (pg_temp.u('1'),pg_temp.u('701'),pg_temp.u('301'),400,'EGP'), (pg_temp.u('1'),pg_temp.u('702'),pg_temp.u('305'),100,'EGP');

-- 401: two open segments share one deadline, a third has its ticket, a fourth is removed. 402: 30 hours. 403: 49 hours. 406: passed.
insert into public.booking_item_flight_segments (tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code,
    destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
select pg_temp.u('1'), pg_temp.u(v.item), v.n, 'MS', '90' || v.n, 'CAI', 'JED', now() + interval '20 days', now() + make_interval(hours => v.h), v.tk
from (values ('401',1,24,null), ('401',2,24,null), ('401',3,24,'0771234567890'), ('401',4,20,null),
             ('402',1,30,null), ('403',1,49,null), ('406',1,-1,null), ('405',1,10,null), ('407',1,10,null)) as v(item, n, h, tk);
update public.booking_item_flight_segments set is_active = false where booking_item_id = pg_temp.u('401') and segment_number = 4;
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('407');
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f2');

insert into public.quotations (id, tenant_id, customer_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), pg_temp.u(v.ow), pg_temp.u(v.br), case v.t when '1' then pg_temp.u('c01') end, v.st, 'Q222-' || v.id, 'EGP', 10, v.vu
from (values ('801','1','d1','12','b01','sent', (pg_temp.d(3)::timestamp at time zone 'Africa/Cairo') - interval '1 minute'),
             ('802','1','d1','12','b01','sent', pg_temp.d(3)::timestamp at time zone 'Africa/Cairo'),
             ('803','1','d1','12','b01','draft', now() + interval '1 day'),
             ('804','1','d1','12','b01','sent', now() - interval '1 hour'),
             ('805','1','d1','12','b01','sent', null::timestamptz),
             ('806','2','d2','21','b02','sent', now() + interval '30 days')) as v(id, t, c, ow, br, st, vu);

-- The surface.
select ok(not has_function_privilege('authenticated', 'app.process_reminders()', 'execute')
          and not has_function_privilege('authenticated', 'app.reminders_due()', 'execute')
          and not has_function_privilege('anon', 'app.reminders_due()', 'execute')
          and has_function_privilege('service_role', 'app.process_reminders()', 'execute'),
          'only the job runner may list or send reminders: both cross tenants');
select ok(has_function_privilege('authenticated', 'public.renew_quotation(uuid,timestamptz)', 'execute')
          and not has_function_privilege('anon', 'public.renew_quotation(uuid,timestamptz)', 'execute')
          and not has_function_privilege('anon', 'app.renew_quotation(uuid,timestamptz)', 'execute'),
          'authenticated may renew a quotation and anon may not');
select ok(not has_table_privilege('authenticated', 'public.reminder_log', 'select, insert, update, delete')
          and not has_table_privilege('anon', 'public.reminder_log', 'select, insert, update, delete'), 'the log is closed to every client');
select is((select schedule || ' ' || command from cron.job where jobname = 'staff-reminders'), '5 * * * * select app.process_reminders()',
          'the reminder job runs every hour');
select throws_ok($$ update public.booking_item_flight_segments set ticketing_deadline_at = departs_at + interval '1 minute' where booking_item_id = pg_temp.u('403') $$,
                 '23514', null, 'a ticketing deadline after departure is refused');

-- What is due.
select is(pg_temp.due('501'), 'passport_expiry:25/30', 'a passport 25 days out is in the 30 day window only');
select is(pg_temp.due('502'), null, 'a passport 91 days out is not due');
select is(pg_temp.due('503'), 'passport_expiry:90/90', 'a passport 90 days out opens the first window');
select is(pg_temp.due('504'), null, 'a passport that expired yesterday is no longer a reminder');
select is(pg_temp.due('505'), 'passport_expiry:0/7', 'a passport that expires today still is');
select is(pg_temp.due('506') || ' ' || pg_temp.due('507'), 'passport_expiry:7/7 passport_expiry:8/30', 'the last window opens at exactly 7 days');
select is(pg_temp.due('511'), null, 'an archived passenger is left out');
select is(pg_temp.due('508'), 'document_expiry:10/30 | document_expiry:40/90', 'both visa dates of a traveller are reminded');
select is(pg_temp.due('509'), null, 'a visa on a cancelled booking is not');
select is(pg_temp.due('601') || ' ' || pg_temp.due('602'), 'document_expiry:5/7 document_expiry:5/7', 'an active document with an expiry is reminded');
select is(pg_temp.due('603'), null, 'a superseded document is not');
select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('602')), 'A confidential document expires on ' || pg_temp.d(5) || '.',
          'a confidential document is reminded without its title');
select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('301')),
          'Invoice I222-301 has 1,100.00 EGP outstanding, due on ' || pg_temp.d(7) || '.', 'an invoice due in 7 days is reminded with what is still owed');
select is(pg_temp.due('302'), null, 'an invoice due in 8 days is not due yet');
select is(coalesce(pg_temp.due('303'), pg_temp.due('304'), pg_temp.due('305'), pg_temp.due('310')), null, 'a draft, voided, paid or past due invoice is left out');
select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('f4')),
          'Booking R222-4 travels on ' || pg_temp.d(3) || ' with 400.00 EGP and 50.00 USD outstanding.', 'a balance before travel is listed per currency, never added up');
select is(coalesce(pg_temp.due('f5'), pg_temp.due('f2'), pg_temp.due('f1')), null, 'travel in 8 days, or a cancelled booking, is not reminded');
select is(pg_temp.due('401'), 'ticketing_deadline:T/24', 'segments that share a deadline give one reminder, in the 24 hour window');
select matches((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('401')), 'has 2 flight segment', 'a ticketed or removed segment is not counted');
select is(pg_temp.due('402'), 'ticketing_deadline:T/48', '30 hours out is in the 48 hour window');
select is(coalesce(pg_temp.due('403'), pg_temp.due('406'), pg_temp.due('405'), pg_temp.due('407')), null,
          '49 hours out, a passed deadline, a cancelled booking or a cancelled item is not due');
select is(pg_temp.due('801'), 'quotation_expiry:T', 'a sent quotation is reminded when its last Cairo day is 2 days away');
select is(coalesce(pg_temp.due('802'), pg_temp.due('803'), pg_temp.due('804'), pg_temp.due('805')), null,
          'a later, draft, lapsed or open-ended quotation is not');

-- The company's own lead days replace the defaults.
insert into public.tenant_settings (tenant_id, expiry_lead_days, payment_lead_days, quotation_lead_days) values (pg_temp.u('1'), '{95}', 9, 3);
select is(concat_ws(' ', pg_temp.due('502'), pg_temp.due('302'), pg_temp.due('f5'), pg_temp.due('802')),
          'passport_expiry:91/95 payment_due:8 payment_due:8 quotation_expiry:T', 'the lead days of the company decide');
delete from public.tenant_settings where tenant_id = pg_temp.u('1');

-- The first pass. Emp wants no payment reminder; tenant 3 has lapsed.
insert into public.user_reminder_preferences (tenant_id, user_id, notification_type_code, is_enabled) values
  (pg_temp.u('1'), pg_temp.u('12'), 'payment_due', false), (pg_temp.u('1'), pg_temp.u('12'), 'passport_expiry', true);
update public.subscriptions set subscription_status_code = 'expired' where tenant_id = pg_temp.u('3');
select cmp_ok(app.process_reminders(), '>=', 14, 'the first pass handles what is due');
select is(pg_temp.told('501'), 'Empx1', 'the owner of the booking is told, and nobody else');
select is(pg_temp.told('506'), 'Mgrx1', 'a passenger with no open booking goes to the active manager of that branch only');
select is(concat_ws(' ', pg_temp.told('510'), pg_temp.told('402'), pg_temp.told('604')), 'Mgrx1 Mgrx1 Mgrx1', 'work of somebody who left goes to the branch manager');
select is(pg_temp.told('301'), null, 'an employee who switched a kind off is not told');
select is((select recipient_count from public.reminder_log where entity_id = pg_temp.u('301')), 0, 'and the window is still closed');
select is(pg_temp.told('311'), 'Mgrx1', 'an invoice without a booking goes to whoever issued it');
select is((select string_agg(d.channel_code || ':' || d.delivery_status_code, ',') from public.notification_deliveries d
           join public.notifications n on n.id = d.notification_id where n.related_entity_id = pg_temp.u('501')), 'email:pending', 'each notice queues one email');
select is((select string_agg(right(e.entity_id::text, 3) || ' ' || e.event_type_code || ':' || e.severity_code, ',' order by e.entity_id) from public.events e
           where e.entity_id in (pg_temp.u('501'), pg_temp.u('601'), pg_temp.u('401')) and e.event_type_code ~ 'warning|deadline'),
          '501 passenger_passport_expiry_warning:warning,601 document_expiry_warning:warning', 'an expiring passport and document are events; a ticketing reminder is not');
select is((select count(*)::int from public.notifications where tenant_id = pg_temp.u('3')) + (select count(*)::int from public.reminder_log where tenant_id = pg_temp.u('3'))
          + (select count(*)::int from public.scheduled_job_findings where tenant_id = pg_temp.u('3')), 0, 'a lapsed company is left untouched');
select is((select f.finding_type_code from public.scheduled_job_findings f where f.entity_id = pg_temp.u('512') and f.resolved_at is null), 'item_deferred',
          'a reminder nobody can receive is recorded, not lost');
select is((select count(*)::int from public.notifications n join public.users u on u.id = n.target_user_id where n.tenant_id <> u.tenant_id), 0, 'no notice crosses a tenant');

-- The second pass repeats nothing.
select is(app.process_reminders(), 0, 'a second pass sends nothing');
select is(pg_temp.told('501'), 'Empx1', 'and nobody is told twice');
select is((select count(*)::int from public.scheduled_job_findings where job_name like 'process\_reminders/%' and finding_type_code = 'item_failed'), 0,
          'because it reads the log, not because a duplicate fails');

-- A new date is a new window; a deferred reminder is retried and its finding closed.
update public.passengers set passport_expiry_date = pg_temp.d(26) where id = pg_temp.u('501');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, is_primary) values (pg_temp.u('2'), pg_temp.u('21'), pg_temp.u('b02'), true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select pg_temp.u('2'), pg_temp.u('21'), r.id, 'tenant' from public.roles r where r.code = 'branch_manager';
update public.scheduled_job_findings set last_seen_at = now() - interval '1 hour' where entity_id = pg_temp.u('512');
select is(app.process_reminders(), 2, 'a changed date and a retried reminder are the only work of the next pass');
select is(pg_temp.told('501') || ' ' || pg_temp.told('512'), 'Empx2 Rivalx1', 'both people are told');
select isnt((select f.resolved_at from public.scheduled_job_findings f where f.entity_id = pg_temp.u('512')), null, 'the finding is closed once handled');

-- One bad row does not stop the others.
update public.passengers set passport_expiry_date = pg_temp.d(27) where id in (pg_temp.u('501'), pg_temp.u('506'));
create function pg_temp.fail_one() returns trigger language plpgsql as $$
begin
  if new.related_entity_id = 'c2220000-0000-0000-0000-000000000501' then raise exception 'planted'; end if;
  return new;
end;
$$;
create trigger planted before insert on public.notifications for each row execute function pg_temp.fail_one();
select is(app.process_reminders(), 1, 'a failing reminder does not stop the next one');
select is((select string_agg(f.finding_type_code || ':' || f.message, ',') from public.scheduled_job_findings f where f.entity_id = pg_temp.u('501') and f.resolved_at is null),
          'item_failed:planted', 'and it is recorded');
drop trigger planted on public.notifications;

-- Renewal.
select pg_temp.as_user(pg_temp.u('a2'));
set local role authenticated;
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000806', now() + interval '60 days') $$,
                 'P0001', 'quotation is not in your tenant', 'another company''s quotation is out of reach');
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000803', now() + interval '60 days') $$,
                 '23514', 'only a sent quotation can be renewed, this one is draft', 'a draft is not renewed');
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', now() + interval '1 hour') $$,
                 '22023', 'the new validity must be a future date later than the current one', 'an earlier date is refused');
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000804', now() - interval '1 minute') $$,
                 '22023', 'the new validity must be a future date later than the current one', 'a past date is refused, even when it is later than the old one');
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', null) $$,
                 '22023', 'the new validity must be a future date later than the current one', 'a renewal needs a date');
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', 'infinity') $$,
                 '22023', 'the new validity must be a future date later than the current one', 'and a real one');
reset role;
create temporary table kept on commit drop as select * from public.role_permissions;
delete from public.role_permissions rp using public.permissions p where p.id = rp.permission_id and p.key = 'SEND_QUOTATION';
set local role authenticated;
select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', now() + interval '60 days') $$,
                 '42501', null, 'renewing needs the permission to send quotations');
reset role;
insert into public.role_permissions select * from kept on conflict do nothing;

select pg_temp.as_user(pg_temp.u('a2'));
set local role authenticated;
select public.renew_quotation(q.id, q.valid_until + interval '1 day') from public.quotations q where q.id = 'c2220000-0000-0000-0000-000000000801';
reset role;
select is((select e.actor_user_id::text || ' ' || ((e.payload ->> 'valid_until')::timestamptz - (e.payload ->> 'previous_valid_until')::timestamptz)::text || ' ' || q.quotation_status_code
           from public.events e join public.quotations q on q.id = e.entity_id and q.valid_until = (e.payload ->> 'valid_until')::timestamptz
           where e.event_type_code = 'quotation_renewed' and e.entity_id = pg_temp.u('801')),
          pg_temp.u('12') || ' 1 day sent', 'a renewal is stored and names who did it, from when and to when');
select * from finish();
rollback;
