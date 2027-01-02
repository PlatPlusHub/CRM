-- F2 plan rows 4, 7, 8, 14, 15 (2026-12-21): one agenda of the day, what a booking lacks before it travels, the visa
-- board, which lead sources bring money, and saved customer segments.
-- FOUND (local stack at a053c20): each date sat in its own table, and no list joined a lead to its payments.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(130);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('c2230000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
$$;
-- The Cairo calendar date n days from now, and a Cairo wall-clock time on it.
create function pg_temp.d(n integer) returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date + n;
$$;
create function pg_temp.t(n integer, p text) returns timestamptz language sql stable as $$
  select (pg_temp.d(n) + p::time) at time zone 'Africa/Cairo';
$$;
-- Six months past the last day of trip f1, which is its hotel check-out.
create function pg_temp.trip_end() returns date language sql stable as $$ select (pg_temp.d(19) + interval '6 months')::date; $$;
-- One check of a booking: "passenger:reason, ..." in the order returned.
create function pg_temp.chk(p text, p_check text) returns text language sql as $$
  select string_agg(coalesce(c.passenger_name, '-') || ':' || coalesce(c.reason_code, 'ok'), ', ' order by c.n)
  from app.booking_departure_checklist(pg_temp.u(p)) with ordinality
       as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n)
  where c.check_code = p_check and c.is_ok = (c.reason_code is null);
$$;
-- The agenda of one kind between two days from today: "day title".
create function pg_temp.ag(p_kind text, p_from integer, p_to integer) returns text language sql as $$
  select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.title, ' | ' order by a.agenda_on, a.title)
  from app.staff_agenda(pg_temp.d(p_from), pg_temp.d(p_to)) a where a.kind = p_kind;
$$;
create function pg_temp.seg(p text) returns text language sql as $$
  select string_agg(s.full_name, ',') from app.segment_customers(pg_temp.u(p)) s;
$$;

insert into auth.users (id, email) values
  (pg_temp.u('a1'),'owner223@example.com'), (pg_temp.u('a2'),'emp223@example.com'),
  (pg_temp.u('b1'),'rival223@example.com'), (pg_temp.u('e1'),'small223@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.u('1'),'Agenda Travel','agenda-travel-223','active','EGP'),
  (pg_temp.u('2'),'Rival Travel','rival-travel-223','active','EGP'),
  (pg_temp.u('3'),'Small Travel','small-travel-223','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select v.t, sp.id, 'active'
from (values (pg_temp.u('1'),'enterprise'), (pg_temp.u('2'),'enterprise'), (pg_temp.u('3'),'professional')) as v(t, plan)
join public.subscription_plans sp on sp.plan_code = v.plan;
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa'), (pg_temp.u('b04'),pg_temp.u('1'),'Giza','giza');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'), (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales'),
  (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b04'),'sales','Giza Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('11'),pg_temp.u('1'),'Owner','owner223@example.com',true,pg_temp.u('a1')),
  (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp223@example.com',true,pg_temp.u('a2')),
  (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival223@example.com',true,pg_temp.u('b1')),
  (pg_temp.u('31'),pg_temp.u('3'),'Small','small223@example.com',true,pg_temp.u('e1'));
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values (pg_temp.u('1'),pg_temp.u('11'),'owner'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
             (pg_temp.u('2'),pg_temp.u('21'),'owner'), (pg_temp.u('3'),pg_temp.u('31'),'owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.b), 'person', v.name
from (values ('d1','1','b01','Amal'), ('d2','1','b04','Giza Guest'), ('d3','1','b01','Badr'), ('d4','1','b01','Celine'), ('d5','1','b01','Dina'),
             ('d6','1','b01','Gone'), ('d7','1','b01','Essam'), ('d9','2','b02','Rival Guest')) as v(id, t, b, name);

-- Leads: the month is the Cairo month. e2 came in on 31 March UTC but 1 April in Cairo, e6 on 28 February UTC but 1 March.
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, created_at, customer_id)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u('b0' || v.t), pg_temp.u('c0' || v.t), v.src, 'new', v.id, v.at::timestamptz, pg_temp.u(v.c)
from (values ('e1','1','whatsapp','2026-03-10 10:00+00',null), ('e2','1','whatsapp','2026-03-31 22:30+00',null), ('e3','1','whatsapp','2026-03-11 10:00+00','d4'),
             ('e4','1','whatsapp','2026-03-12 10:00+00',null), ('e5','1','whatsapp','2026-03-12 10:00+00',null), ('e6','1','referral','2026-02-28 22:30+00',null),
             ('e7','1','whatsapp','2026-02-28 21:30+00',null), ('e8','2','whatsapp','2026-03-12 10:00+00',null)) as v(id, t, src, at, c);
update public.leads set lead_status_code = 'duplicate' where id = pg_temp.u('e5');
insert into public.quotations (id, tenant_id, customer_id, lead_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until, sent_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.ld), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'), v.st, 'Q223-' || v.id, 'EGP', 10, v.vu, v.sa
from (values ('801','e1','sent',pg_temp.t(14,'00:30'),now()), ('802','e3','accepted',pg_temp.t(14,'10:00'),null), ('803','e4','draft',pg_temp.t(14,'10:00'),null),
             ('804','e6','rejected',null,null)) as v(id, ld, st, vu, sa);

-- f1 the full trip, f2 cancelled, f3 in Giza with nothing on it, f4 inside Egypt, f5 already completed, f6 to fc other trips, fa a rival's.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id,
                             travel_start_date, travel_end_date, destination_country_code, lead_id, quotation_id)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.b), pg_temp.u(replace(v.b, 'b', 'c')), pg_temp.u(v.c), v.st, 'Trip ' || v.id, 'R223-' || v.id, pg_temp.u(v.ow),
       v.s, v.e, v.dest, pg_temp.u(v.ld), pg_temp.u(v.q)
from (values ('f1','1','b01','d1','confirmed','12',pg_temp.d(10),pg_temp.d(17),'SA','e1',null), ('f2','1','b01','d1','confirmed','12',pg_temp.d(10),null,'SA','e4',null),
             ('f3','1','b04','d2','confirmed','11',pg_temp.d(10),null,'SA',null,null), ('f4','1','b01','d1','confirmed','12',pg_temp.d(40),null,'EG',null,'802'),
             ('f5','1','b01','d3','confirmed','12',pg_temp.d(11),null,'TR',null,null), ('f6','1','b01','d1','confirmed','12','2025-04-10','2025-04-20','SA',null,null),
             ('f7','1','b01','d1','confirmed','12','2025-06-10',null,'TR',null,null), ('f8','1','b01','d4','confirmed','12','2025-04-11',null,'TR',null,null),
             ('f9','1','b01','d5','draft','12','2025-04-12',null,'SA',null,null), ('fb','1','b01','d7','confirmed','12',pg_temp.d(-30),null,'FR',null,null),
             ('fc','1','b01','d6','confirmed','12','2025-04-13',null,'SA',null,null), ('fa','2','b02','d9','confirmed','21',pg_temp.d(10),null,'SA','e8',null)
     ) as v(id, t, b, c, st, ow, s, e, dest, ld, q);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('401','f1','flight_ticket'), ('402','f1','hotel'), ('403','f1','transport'), ('404','f1','visa'), ('405','f1','flight_ticket'), ('406','f1','visa'),
             ('407','f1','flight_ticket'), ('408','f1','visa'), ('409','f4','custom_service'), ('410','f2','visa'), ('411','f2','flight_ticket')) as v(id, bk, st);

-- 501 good to the last day, 502 one day short, 503 none, 504 of a Giza customer, 505 no application, 506 visa too short, 507 good.
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, nationality_code, passport_expiry_date, visa_expiry_date, date_of_birth)
select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), 'P', v.id, 'P' || v.id, 'adult', v.nat, v.pass, v.visa, v.dob::date
from (values ('501','1','d1','EG',pg_temp.trip_end(),null::date,'2000-02-29'), ('502','1','d1','EG',pg_temp.trip_end() - 1,null,'1990-05-05'), ('503','1','d1','EG',null,null,null),
             ('504','1','d2','EG',pg_temp.trip_end(),null,'1991-05-05'), ('505','1','d1','EG',pg_temp.trip_end(),null,null), ('506','1','d1','EG',pg_temp.trip_end(),null,null),
             ('507','1','d1','EG',pg_temp.trip_end(),pg_temp.d(13),null), ('508','1','d1','EG',pg_temp.d(12),pg_temp.d(13),'1992-05-05'), ('509','1','d1','EG',pg_temp.d(12),null,null),
             ('511','1','d1','EG',null,null,null), ('512','1','d1','SA',null,null,null), ('599','2','d9','EG',pg_temp.d(12),null,null)) as v(id, t, c, nat, pass, visa, dob);
update public.passengers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('508');
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p)
from (values ('401','501'), ('401','502'), ('401','503'), ('403','503'), ('404','501'), ('404','502'), ('404','503'), ('404','504'), ('404','505'), ('404','506'), ('404','507'),
             ('405','501'), ('405','509'), ('408','501'), ('409','511'), ('409','512'), ('410','501'), ('411','501')) as v(i, p);

insert into public.booking_item_visa_applications (id, tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on, created_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), 'SA', 'umrah',
       pg_temp.d(v.su), pg_temp.d(v.iss), pg_temp.d(v.ex), now() - interval '3 days'
from (values ('701','404','501',-20,-5,60), ('702','404','502',-9,null::int,null::int), ('703','404','503',null,null,null), ('704','404','504',-4,-2,10),
             ('706','404','506',-20,-10,9), ('707','404','507',-20,-10,13), ('708','408','501',-90,-80,-1), ('709','410','501',-9,null,null), ('710','404','505',-9,null,null)
     ) as v(id, i, p, su, iss, ex);
update public.booking_item_visa_applications set is_active = false where id = pg_temp.u('710');

-- Both travellers fly out together just after a Cairo midnight, which is still the day before in UTC. Only 501 has tickets.
insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code,
    destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), v.n, 'MS', v.f, v.o, v.dest, pg_temp.t(v.day, v.h), pg_temp.t(v.dl, '00:30'), v.tk
from (values ('401','501',1,'901','CAI','JED',10,'00:30',null::int,'0771111111111'), ('401','502',2,'901','CAI','JED',10,'00:30',5,null),
             ('401','501',3,'902','JED','CAI',18,'12:00',5,'0772222222222'), ('401','502',4,'902','JED','CAI',18,'12:00',5,null),
             ('401','503',5,'904','JED','CAI',18,'14:00',null,null), ('401','501',6,'905','CAI','LXR',18,'15:00',5,null),
             ('405','501',1,'906','CAI','JED',10,'09:00',5,null), ('411','501',1,'907','CAI','JED',10,'09:00',5,null)) as v(i, p, n, f, o, dest, day, h, dl, tk);
update public.booking_item_flight_segments set is_active = false where booking_item_id = pg_temp.u('401') and segment_number = 6;
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on) values
  (pg_temp.u('601'),pg_temp.u('1'),pg_temp.u('402'),'Hilton',pg_temp.d(10),pg_temp.d(19)), (pg_temp.u('602'),pg_temp.u('1'),pg_temp.u('402'),'Dropped Inn',pg_temp.d(10),pg_temp.d(25));
update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('602');
insert into public.booking_item_transfer_legs (id, tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at) values
  (pg_temp.u('611'),pg_temp.u('1'),pg_temp.u('403'),'Airport','Hilton',pg_temp.t(10,'00:30')), (pg_temp.u('612'),pg_temp.u('1'),pg_temp.u('403'),'Hilton','Mall',pg_temp.t(11,'05:00'));
update public.booking_item_transfer_legs set is_active = false where id = pg_temp.u('612');

insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title, due_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.ow), pg_temp.u(v.dep), pg_temp.u(replace(v.dep, 'c', 'b')),
       'call_customer', 'open', v.title, pg_temp.t(v.day, v.h)
from (values ('901','12','c01','Call Amal',10,'00:00'), ('902','12','c01','Done',10,'09:00'), ('903','12','c01','Next day',11,'00:00'), ('904','11','c04','Giza task',10,'12:00')) as v(id, ow, dep, title, day, h);
update public.tasks set task_status_code = 'completed' where id = pg_temp.u('902');
insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
select pg_temp.u(v.id), pg_temp.u('1'), 'contract', v.title, v.st, false, pg_temp.t(14, '00:30'), pg_temp.u('12')
from (values ('621','Licence','active'), ('622','Old licence','superseded')) as v(id, title, st);

-- f1 owes 1,100 EGP; the USD invoice sits on its item and is paid; a draft and a voided invoice never count.
insert into public.invoices (id, tenant_id, customer_id, booking_id, booking_item_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.bk), pg_temp.u(v.bi), 'I223-' || v.id, pg_temp.d(-5), pg_temp.d(12), v.cur, v.amt, v.st, pg_temp.u('11')
from (values ('301','f1',null,'EGP',1500::numeric,'issued'), ('302',null,'402','USD',50,'issued'), ('303','f1',null,'EGP',7,'draft'), ('304','f1',null,'EGP',7,'issued')) as v(id, bk, bi, cur, amt, st);
update public.invoices set voided_at = now() where id = pg_temp.u('304');
insert into public.payments (id, tenant_id, customer_id, booking_id, booking_item_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.c), pg_temp.u(v.bk), pg_temp.u(v.bi), v.dir, 'cash', v.cur, v.amt, now()
from (values ('751','d1','f1',null,'customer_payment','EGP',400::numeric), ('752','d1',null,'402','customer_payment','USD',50), ('753','d1',null,'409','customer_payment','EGP',200),
             ('754','d1','f1',null,'supplier_payment','EGP',999), ('755','d1','f2',null,'customer_payment','EGP',5), ('756','d4',null,null,'customer_payment','EGP',563)) as v(id, c, bk, bi, dir, cur, amt);
insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
  (pg_temp.u('1'),pg_temp.u('751'),pg_temp.u('301'),400,'EGP'), (pg_temp.u('1'),pg_temp.u('752'),pg_temp.u('302'),50,'USD');
insert into public.refunds (id, tenant_id, payment_direction_code, original_payment_id, customer_id, booking_id, booking_item_id, currency_code, amount, refund_status_code)
select pg_temp.u(v.id), pg_temp.u('1'), 'customer_refund', pg_temp.u(v.p), pg_temp.u('d1'), pg_temp.u(v.bk), pg_temp.u(v.bi), 'EGP', v.amt, v.st
from (values ('761','753',null,null,30::numeric,'completed'), ('762','751','f1',null,8,'requested'), ('763',null,null,'401',10,'completed'), ('764','751',null,null,2,'completed')) as v(id, p, bk, bi, amt, st);

insert into public.customer_tags (tenant_id, customer_id, tag_code, is_active) values
  (pg_temp.u('1'),pg_temp.u('d1'),'family',true), (pg_temp.u('1'),pg_temp.u('d3'),'family',true), (pg_temp.u('1'),pg_temp.u('d5'),'family',true),
  (pg_temp.u('1'),pg_temp.u('d6'),'family',true), (pg_temp.u('1'),pg_temp.u('d7'),'vip',true);
update public.customer_tags set is_active = false where customer_id = pg_temp.u('d3');
insert into public.lead_tags (tenant_id, lead_id, tag_code) values (pg_temp.u('1'),pg_temp.u('e3'),'vip');
update public.customers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('d6');
insert into public.catalog_values (tenant_id, catalog_type_code, code, label) values
  (pg_temp.u('1'),'record_tag','diver223','Diver'), (pg_temp.u('2'),'record_tag','rival223','Rival only');

update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('405');
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f2');
update public.bookings set booking_status_code = 'in_progress' where id = pg_temp.u('f5');
update public.bookings set booking_status_code = 'completed' where id = pg_temp.u('f5');

-- The surface.
select is((select count(*)::int from unnest(array['staff_agenda(date,date)','booking_departure_checklist(uuid)','visa_application_board(uuid)','lead_conversion_report(date,date)',
             'save_customer_segment(uuid,text,text[],integer,integer,text,integer[],numeric,text)','archive_customer_segment(uuid)','segment_customers(uuid)']) as f(sig)
           cross join unnest(array['app.','public.']) as s(sch)
           where has_function_privilege('authenticated', s.sch || f.sig, 'execute') and not has_function_privilege('anon', s.sch || f.sig, 'execute')), 14,
          'signed-in staff may call the seven doors and anon may call none');
select ok(has_table_privilege('authenticated', 'public.customer_segments', 'select')
          and not has_table_privilege('authenticated', 'public.customer_segments', 'insert, update, delete')
          and not has_table_privilege('anon', 'public.customer_segments', 'select, insert, update, delete'), 'segments are written only through their functions');
select is((select string_agg(r.code, ',' order by r.code) from public.role_permissions rp join public.roles r on r.id = rp.role_id
           join public.permissions p on p.id = rp.permission_id where p.key = 'VIEW_ADVANCED_DASHBOARDS'), 'ceo,owner', 'only owner and ceo hold the advanced dashboards');
select is((select string_agg(p.proname, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'app' and p.prosecdef and p.proname in ('staff_agenda','booking_departure_checklist','visa_application_board','lead_conversion_report','segment_customers')), null,
          'every read runs as the caller, so row level security decides');

-- The checklist, seen by the owner.
select pg_temp.as_user(pg_temp.u('a1'));
set local role authenticated;
select is(pg_temp.chk('f1','passport'), 'P501:ok, P502:expires_early, P503:missing, P504:ok, P505:ok, P506:ok, P507:ok',
          'a passport must last six months past the last day of the trip, which here is the hotel check-out');
select is(pg_temp.chk('f1','visa'), 'P501:expires_before_travel, P501:ok, P502:awaiting_issue, P503:not_submitted, P504:ok, P505:no_application, P506:expires_before_travel, P507:ok, -:no_passenger',
          'each traveller of a visa item shows how far the visa is');
select is(pg_temp.chk('f1','ticket'), 'P501:ok, P501:ok, P502:no_ticket, P502:no_ticket, P503:no_ticket, P503:flights_differ, -:flights_differ, -:no_segment', 'each live flight needs a ticket, a traveller without the flight out is asked about by name, two flights back on one route are asked about once, and a flight item needs a flight');
select is((select string_agg(coalesce(c.reason_code, 'ok') || ' ' || c.amount || ' ' || c.currency_code, ', ' order by c.currency_code)
           from app.booking_departure_checklist(pg_temp.u('f1')) c where c.check_code = 'balance'), 'outstanding 1100.0000 EGP, ok 0.0000 USD',
          'the balance is per currency, and includes an invoice on an item');
select is((select c.reference || ' ' || (c.relevant_on - pg_temp.d(0)) from app.booking_departure_checklist(pg_temp.u('f1')) c where c.reason_code = 'no_ticket' order by c.reference limit 1),
          'MS901 CAI-JED 10', 'a flight is named by its number, route and Cairo date');
select is(pg_temp.chk('f1','supplier'), '-:no_confirmation, -:ok, -:ok, -:ok, -:ok, -:ok, -:ok', 'a confirmed hotel without the hotel''s number is open, a cancelled service is not asked about');
select is(pg_temp.chk('f3','passport') || ' ' || coalesce(pg_temp.chk('f3','visa'), 'none') || ' ' || coalesce(pg_temp.chk('f3','ticket'), 'none') || ' ' || pg_temp.chk('f3','balance'),
          '-:no_passenger none none -:no_invoice', 'an empty booking says that it has no traveller and no invoice');
select is(pg_temp.chk('f4','passport'), 'P511:ok, P512:missing', 'an Egyptian needs no passport inside Egypt, a foreigner does');
select throws_ok($$ select * from app.booking_departure_checklist(pg_temp.u('fa')) $$, 'P0001', null, 'a booking of another company is refused');

-- The agenda, seen by the owner.
select is(pg_temp.ag('task_due',10,10), '10 Call Amal | 10 Giza task', 'an open task is listed from Cairo midnight to midnight, a finished one is not');
select is(pg_temp.ag('booking_start',0,12), '10 Trip f1 | 10 Trip f3 | 11 Trip f5', 'every live trip that starts is listed, a cancelled one is not');
select is(pg_temp.ag('booking_end',0,20), '17 Trip f1', 'and every one that ends');
select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '16,2,none',
          'a trip that is still to come shows how many checks are open, a completed one does not');
select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 16, 'and the number is the one the checklist gives');
select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',') from app.staff_agenda(pg_temp.d(-30), pg_temp.d(-30)) a where a.kind = 'booking_start'), 'none',
          'nothing is counted once the trip has started');
select is(pg_temp.ag('flight_departure',10,10), '10 MS901 CAI-JED', 'one line per flight however many fly, on its Cairo day');
select is(pg_temp.ag('flight_departure',9,9), null, 'and not on the UTC day before');
select is(pg_temp.ag('flight_return',10,18), '18 MS902 JED-CAI', 'flying back to where the traveller started is a return');
select is(pg_temp.ag('flight_departure',11,18), '18 MS904 JED-CAI', 'the same route is no return for somebody who never flew out');
select is(coalesce(pg_temp.ag('hotel_check_in',0,30), '') || ' / ' || coalesce(pg_temp.ag('hotel_check_out',0,30), ''), '10 Hilton / 19 Hilton', 'a live hotel stay gives its two days');
select is(pg_temp.ag('transfer',0,30), '10 Airport - Hilton', 'a live transfer is listed');
select is(pg_temp.ag('ticketing_deadline',0,30), '5 MS901 CAI-JED | 5 MS902 JED-CAI', 'a deadline is listed while a ticket is missing');
select is(pg_temp.ag('passport_expiry',0,30), '12 P509', 'a passport of a kept passenger is listed, an archived one is not');
select is(pg_temp.ag('visa_expiry',11,30), '13 P507', 'the same visa date on the passenger and the application is one line');
select is(pg_temp.ag('visa_expiry',0,10), '9 P506 | 10 P504', 'a visa known only from its application is listed');
select is(pg_temp.ag('document_expiry',0,30), '14 Licence', 'an active document that expires is listed on its Cairo day');
select is((select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.reference || ' ' || a.amount || ' ' || a.currency_code, ',') from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a where a.kind = 'payment_due'),
          '12 I223-301 1100.0000 EGP', 'an issued invoice is listed with what is still owed; paid, draft and voided ones are not');
select is((select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.reference, ',') from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a where a.kind = 'quotation_expiry'), '14 Q223-801',
          'a sent quotation is listed on the Cairo day it ends');
select is((select string_agg(a.title, ',' order by a.title) from app.staff_agenda(make_date(2027, 5, 5), make_date(2027, 5, 5)) a where a.kind = 'birthday'), 'P502,P504', 'a birthday is listed, not that of an archived passenger');
select is((select string_agg(a.title, ',') from app.staff_agenda('1991-05-05', '1991-05-05') a where a.kind = 'birthday'), 'P502', 'the day of birth itself is no birthday');
select is((select string_agg(a.agenda_on || ' ' || a.title, ',') from app.staff_agenda(make_date(2027, 2, 27), make_date(2027, 3, 1)) a where a.kind = 'birthday'), make_date(2027, 2, 28) || ' P501', 'somebody born on 29 February has it on the 28th');
select is((select string_agg(a.agenda_on || ' ' || a.title, ',') from app.staff_agenda(make_date(2028, 2, 27), make_date(2028, 3, 1)) a where a.kind = 'birthday'), make_date(2028, 2, 29) || ' P501', 'and on the 29th in a leap year, once');
select is((select count(*)::int from (select a.agenda_on, lag(a.agenda_on) over (order by a.n) as prev
             from app.staff_agenda(pg_temp.d(0), pg_temp.d(61)) with ordinality as a(agenda_on, starts_at, kind, title, reference, entity_type, entity_id, booking_id, amount, currency_code, open_checks, n)) x
           where x.agenda_on < x.prev), 0, 'the list runs day by day, and 62 days are allowed');
select throws_ok($$ select * from app.staff_agenda(pg_temp.d(0), pg_temp.d(62)) $$, '22023', null, '63 days are refused');
select throws_ok($$ select * from app.staff_agenda(pg_temp.d(1), pg_temp.d(0)) $$, '22023', null, 'a window that runs backwards is refused');
select throws_ok($$ select * from app.staff_agenda(null, pg_temp.d(0)) $$, '22023', null, 'a window without a first day is refused');

-- The visa board.
select is((select string_agg(v.passenger_name || ':' || v.board_status || coalesce(' ' || v.days_waiting, ''), ', ' order by v.passenger_name, v.board_status) from app.visa_application_board() v),
          'P501:expired, P501:issued, P502:submitted 9, P503:to_submit 3, P504:issued, P506:issued, P507:issued', 'the board shows each live application, its state and how long it has waited');
select is((select count(*)::int from app.visa_application_board(pg_temp.u('b04'))) || ' ' || (select count(*)::int from app.visa_application_board(pg_temp.u('b01'))), '0 7', 'the board can be narrowed to one branch');

-- The conversion report.
select is((select string_agg(r.month_start || ' ' || r.lead_source_code || ' ' || r.leads || '/' || r.quoted_leads || '/' || r.booked_leads || ' ' || r.conversion_rate || ' ' || r.paid_by_currency, ' | ' order by r.lead_source_code desc)
           from app.lead_conversion_report('2026-03-01', '2026-03-31') r),
          '2026-03-01 whatsapp 3/2/2 0.6667 {"EGP": 558.0000, "USD": 50.0000} | 2026-03-01 referral 1/1/0 0.0000 {}',
          'leads, quotations, bookings and net money by month and source: no duplicate, no cancelled booking, a booking made from a quotation included');
select is((select string_agg(r.month_start || ' ' || r.leads, ',' order by r.month_start) from app.lead_conversion_report('2026-02-01', '2026-04-30') r where r.lead_source_code = 'whatsapp'),
          '2026-02-01 1,2026-03-01 3,2026-04-01 1', 'the month of a lead is its Cairo month');
select throws_ok($$ select * from app.lead_conversion_report('2026-03-02', '2026-03-01') $$, '22023', null, 'a report that runs backwards is refused');
select throws_ok($$ select * from app.lead_conversion_report('2026-03-02', null) $$, '22023', null, 'a report without a last day is refused');

-- Segments: what may be saved.
select lives_ok($$ select set_config('t.s1', app.save_customer_segment(null, '  Families  ', array['family','family'])::text, true) $$, 'the owner saves a segment');
select is((select s.name || ' ' || s.tag_codes::text || ' ' || s.season_months::text from public.customer_segments s where s.id = current_setting('t.s1')::uuid), 'Families {family} {}', 'the name is trimmed and a tag is kept once');
select throws_ok($$ select app.save_customer_segment(null, 'families') $$, '23505', null, 'a second live segment with the same name is refused');
select throws_ok($$ select app.save_customer_segment(null, '  ') $$, '22023', null, 'a blank name is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', array['nope']) $$, '22023', null, 'an unknown tag is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', array[null]::text[]) $$, '22023', null, 'so is an empty one');
select throws_ok($$ select app.save_customer_segment(null, 'T1', array['rival223']) $$, '22023', null, 'so is a tag of another company');
select lives_ok($$ select app.save_customer_segment(null, 'T0', array['diver223']) $$, 'a tag of the company itself is accepted');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[4,13]) $$, '23514', null, 'there is no month 13');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[0]) $$, '23514', null, 'nor a month 0');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_last_trip_min_days => 5, p_last_trip_max_days => 4) $$, '23514', null, 'a last trip range that runs backwards is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => 5) $$, '23514', null, 'a spend without a currency is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => 'NaN', p_spend_currency_code => 'EGP') $$, '23514', null, 'a spend that is not a number is refused');

-- Segments: who they find. These rows are fixtures, so nobody is signed in while they are written.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.customer_segments (id, tenant_id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code, season_months, min_spend, spend_currency_code)
select pg_temp.u(v.id), pg_temp.u(v.t), 'S' || v.id, v.tags::text[], v.lo, v.hi, v.dest, v.mon::integer[], v.spend, v.cur
from (values ('5a1','1','{}',null::int,null::int,'SA','{4}',null::numeric,null), ('5a2','1','{}',null,null,'TR','{4}',null,null), ('5a3','1','{vip}',null,null,null,'{}',null,null),
             ('5a4','1','{}',30,30,null,'{}',null,null), ('5a5','1','{}',31,null,null,'{}',null,null), ('5a6','1','{}',null,29,null,'{}',null,null),
             ('5a7','1','{}',null,null,null,'{}',563,'EGP'), ('5a8','1','{}',null,null,null,'{}',564,'EGP'), ('5a9','1','{}',null,null,'TR','{}',50,'USD'),
             ('5aa','1','{family}',null,null,'FR','{}',null,null), ('5ab','2','{}',null,null,null,'{}',null,null), ('5ac','1','{}',null,null,null,'{}',0,'EGP')) as v(id, t, tags, lo, hi, dest, mon, spend, cur);
select pg_temp.as_user(pg_temp.u('a1'));
set local role authenticated;
select is((select string_agg(s.full_name, ',') from app.segment_customers(current_setting('t.s1')::uuid) s), 'Amal,Dina', 'a tag finds the customers who carry it: not a removed tag, not an archived customer');
select is(pg_temp.seg('5a1'), 'Amal', 'Saudi Arabia in April: a draft booking is no trip');
select is(pg_temp.seg('5a2'), 'Celine', 'Turkey in April: April in Saudi Arabia and June in Turkey do not add up to it');
select is(pg_temp.seg('5a3'), 'Celine,Essam', 'a tag on the customer''s lead counts too');
select is((select string_agg(s.full_name || ' ' || (s.last_trip_on - pg_temp.d(0)), ',') from app.segment_customers(pg_temp.u('5a4')) s), 'Essam -30', 'both ends of the last trip range are included');
select is(pg_temp.seg('5a5'), 'Amal,Celine', 'longer ago than that: a trip still to come is not the last trip');
select is(coalesce(pg_temp.seg('5a6'), 'none'), 'none', 'and more recent than that');
select is((select string_agg(s.full_name || ' ' || s.spend || ' ' || s.spend_currency_code, ',') from app.segment_customers(pg_temp.u('5a7')) s), 'Amal 563.0000 EGP,Celine 563.0000 EGP',
          'spend is money received less money returned, in one currency, from exactly the amount asked');
select is(coalesce(pg_temp.seg('5a8'), 'none'), 'none', 'one more and nobody qualifies');
select is(pg_temp.seg('5a9') || ' ' || coalesce(pg_temp.seg('5aa'), 'none'), 'Amal none', 'all conditions of a segment must hold together');
select is(pg_temp.seg('5ac'), 'Amal,Badr,Celine,Dina,Essam,Giza Guest', 'nobody of another company is ever found, and no payment is a spend of zero');

-- Segments: change and archive.
select lives_ok($$ select app.save_customer_segment(pg_temp.u('5a1'), 'Spring', array['vip'], 1, 2, 'TR', array[5,4,5], 9, 'USD') $$, 'a segment can be changed');
select is((select concat_ws(' ', s.name, s.tag_codes, s.last_trip_min_days_ago, s.last_trip_max_days_ago, s.destination_country_code, s.season_months, s.min_spend, s.spend_currency_code)
           from public.customer_segments s where s.id = pg_temp.u('5a1')), 'Spring {vip} 1 2 TR {4,5} 9.0000 USD', 'every part of it');
select lives_ok($$ select app.archive_customer_segment(pg_temp.u('5a1')) $$, 'a segment can be archived');
select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a1')) $$, 'P0001', null, 'an archived segment finds nobody');
select throws_ok($$ select app.save_customer_segment(pg_temp.u('5a1'), 'Again') $$, 'P0001', null, 'nor can it be changed');
select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5ab')) $$, 'P0001', null, 'a segment of another company cannot be archived');
select throws_ok($$ select * from app.segment_customers(pg_temp.u('5ab')) $$, 'P0001', null, 'or read');

-- Who else may look.
select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.ag('booking_start',10,10) || ' / ' || pg_temp.ag('task_due',10,10) || ' / ' || pg_temp.chk('f1','passport'),
          '10 Trip f1 / 10 Call Amal / P501:ok, P502:expires_early, P503:missing, P505:ok, P506:ok, P507:ok, -:not_visible',
          'an employee sees their own branch only, and a traveller they may not open is reported, not hidden');
select is((select count(*)::int from public.customer_segments), 0, 'an employee sees no segment');
select throws_ok($$ select app.save_customer_segment(null, 'Mine') $$, '42501', null, 'or saves one');
select pg_temp.as_user(pg_temp.u('b1'));
select is((select string_agg(a.title, ',' order by a.agenda_on) from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a) || ' ' || (select count(*)::int from app.visa_application_board())
          || ' ' || (select sum(r.leads) from app.lead_conversion_report(make_date(2026, 1, 1), make_date(2026, 12, 31)) r) || ' ' || (select string_agg(s.name, ',') from public.customer_segments s),
          'Trip fa,P599 0 1 S5ab', 'another company sees only its own work, leads and segments');
select pg_temp.as_user(pg_temp.u('e1'));
select throws_ok($$ select * from app.lead_conversion_report(make_date(2026, 1, 1), make_date(2026, 12, 31)) $$, '42501', null, 'a plan without advanced dashboards has no conversion report');
reset role;
select throws_ok($$ update public.customer_segments set tenant_id = pg_temp.u('2') where id = pg_temp.u('5a2') $$, '23514', null, 'a segment never moves to another company');

-- The edges. A second set of trips from day 100 on, written while nobody is signed in: what is archived, void, refunded, removed
-- or on another booking must change nothing.
select set_config('request.jwt.claims', '', true);
insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), 'person', v.name
from (values ('d11','Kamal'), ('d12','Laila'), ('d13','Mona'), ('d14','Nada')) as v(id, name);
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, created_at, customer_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), 'whatsapp', 'new', v.id, v.at::timestamptz, pg_temp.u(v.c)
from (values ('e11','2026-05-31 10:00+00','d14'), ('e12','2026-05-10 10:00+00',null), ('e13','2026-05-11 10:00+00',null), ('e14','2026-06-10 10:00+00',null)) as v(id, at, c);
insert into public.lead_tags (tenant_id, lead_id, tag_code) values (pg_temp.u('1'),pg_temp.u('e11'),'vip');
update public.lead_tags set is_active = false where lead_id = pg_temp.u('e11');
insert into public.quotations (id, tenant_id, customer_id, lead_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until, sent_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.c), pg_temp.u(v.ld), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'), v.st, 'Q223-' || v.id, 'EGP', 10, v.vu, v.sa
from (values ('811','d11','e11','cancelled',null::timestamptz,null::timestamptz), ('812','d11','e12','cancelled',null,now()), ('813','d11',null,'sent',pg_temp.t(100,'23:59'),now()),
             ('814','d12',null,'sent',pg_temp.t(101,'00:00'),now()), ('815','d13',null,'sent',pg_temp.t(100,'09:00'),now())) as v(id, c, ld, st, vu, sa);
update public.quotations set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('815');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id,
                             travel_start_date, travel_end_date, destination_country_code, lead_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u(v.c), v.st, 'Trip ' || v.id, 'R223-' || v.id, pg_temp.u('12'), v.s, v.e, 'SA', pg_temp.u(v.ld)
from (values ('1f1','d11','confirmed',pg_temp.d(100),null::date,null), ('1f2','d11','confirmed',pg_temp.d(100),null,null), ('1f3','d11','confirmed',pg_temp.d(100),pg_temp.d(107),null),
             ('1f4','d11','confirmed',null,null,null), ('1f5','d11','confirmed',pg_temp.d(100),null,null), ('1f6','d11','confirmed',pg_temp.d(100),null,null),
             ('1f7','d11','confirmed',pg_temp.d(100),null,'e12'), ('1f8','d12','confirmed',pg_temp.d(0),null,null), ('1f9','d11','confirmed',pg_temp.d(110),null,null),
             ('1fa','d11','confirmed',pg_temp.d(120),null,null), ('1fb','d12','confirmed',pg_temp.d(-60),null,null), ('1fc','d11','confirmed',pg_temp.d(130),null,'e13'),
             ('1fd','d11','confirmed',pg_temp.d(130),null,'e14'), ('1fe','d13','pending_approval',pg_temp.d(0),null,null), ('1ff','d14','confirmed',pg_temp.d(0),null,null)
     ) as v(id, c, st, s, e, ld);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('4a1','1f1','flight_ticket'), ('4a2','1f1','visa'), ('4a3','1f1','visa'), ('4a4','1f1','flight_ticket'), ('4a5','1f1','hotel'), ('4a6','1f1','hotel'), ('4a7','1f1','hotel'),
             ('4a8','1f1','visa'), ('4a9','1f2','custom_service'), ('4aa','1f3','umrah'), ('4ab','1f4','visa'), ('4ac','1f5','visa'), ('4ad','1fa','visa'), ('4ae','1f9','flight_ticket'),
             ('4af','1f9','visa'), ('4b0','1f1','visa'), ('4b1','1f1','visa')) as v(id, bk, st);
-- 521 is one day short of six months after the flight of day 105, 522 is just long enough, 525 and 526 are one day short.
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, nationality_code, passport_expiry_date, visa_expiry_date)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), 'P', v.id, 'P' || v.id, 'adult', 'EG', v.pass, v.visa
from (values ('521',(pg_temp.d(105) + interval '6 months')::date - 1,null::date), ('522',(pg_temp.d(105) + interval '6 months')::date,null), ('523',null::date,null), ('524',null,null),
             ('525',(pg_temp.d(100) + interval '6 months')::date - 1,null), ('526',(pg_temp.d(107) + interval '6 months')::date - 1,null), ('527',pg_temp.d(300),null),
             ('528',pg_temp.d(300),pg_temp.d(100))) as v(id, pass, visa);
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p)
from (values ('4a1','521'), ('4a2','523'), ('4a3','524'), ('4a4','521'), ('4a4','522'), ('4a8','521'), ('4a9','525'), ('4aa','526'), ('4ab','527'), ('4ab','528'), ('4ac','521'), ('4ad','521'),
             ('4ae','521'), ('4ae','522'), ('4af','522'), ('4b0','521'), ('4b1','521')) as v(i, p);
insert into public.booking_item_visa_applications (id, tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on, created_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), 'SA', 'umrah', pg_temp.d(v.su), pg_temp.d(v.iss), pg_temp.d(v.ex), pg_temp.t(-2, '00:30')
from (values ('721','4a2','523',null::int,null::int,null::int), ('722','4a3','524',null,null,null), ('723','4a8','521',null,null,null), ('724','4aa','526',null,null,null), ('725','4ab','527',-20,-10,-1),
             ('726','4ab','528',-20,-10,101), ('727','4ac','521',null,null,null), ('728','4ad','521',null,null,null), ('729','4af','522',-20,-10,0), ('730','4b0','521',null,null,null),
             ('731','4b1','521',null,null,null)) as v(id, i, p, su, iss, ex);
update public.booking_item_visa_applications set is_active = false where id = pg_temp.u('726');
insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code,
    destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), v.n, 'MS', v.f, v.o, v.dest, pg_temp.t(v.day, '00:30'), pg_temp.t(v.dl, '00:30'), v.tk
from (values ('4a1','521',1,'930','CAI','JED',140,null::int,null), ('4a4','521',1,'920','CAI','JED',105,null,'0773333333333'), ('4ae','521',1,'923','CAI','JED',109,null,null),
             ('4ae','521',2,'921','JED','CAI',111,103,'0774444444444'), ('4ae','521',3,'922','CAI','DXB',112,104,null), ('4ae','522',4,'922','CAI','DXB',112,104,null)) as v(i, p, n, f, o, dest, day, dl, tk);
update public.booking_item_flight_segments set is_active = false where flight_number in ('930','923');
insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
select pg_temp.u('1'), pg_temp.u(v.i), v.name, pg_temp.d(100), pg_temp.d(101) from (values ('4a5','Archived Inn'), ('4a6','No Show Inn'), ('4a7','Done Inn')) as v(i, name);
update public.booking_items set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id in (pg_temp.u('4a2'), pg_temp.u('4a5'));
update public.booking_items set base_status_code = 'no_show' where id in (pg_temp.u('4a3'), pg_temp.u('4a6'));
update public.booking_items set base_status_code = 'in_progress' where id in (pg_temp.u('4a7'), pg_temp.u('4b0'));
update public.booking_items set base_status_code = 'completed' where id in (pg_temp.u('4a7'), pg_temp.u('4b0'));
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('4b1');
update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('1f5');
update public.bookings set booking_status_code = 'in_progress' where id = pg_temp.u('1fa');
update public.bookings set booking_status_code = 'completed' where id = pg_temp.u('1fa');
update public.bookings set booking_status_code = 'issued' where id in (pg_temp.u('1f6'), pg_temp.u('1f7'));
update public.bookings set booking_status_code = 'void' where id = pg_temp.u('1f6');
update public.bookings set booking_status_code = 'refunded' where id = pg_temp.u('1f7');
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('1ff');
insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title, due_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('12'), pg_temp.u('c01'), pg_temp.u('b01'), 'call_customer', v.st, v.title, pg_temp.t(100, '09:00')
from (values ('905','open','Dropped task'), ('906','overdue','Late task')) as v(id, st, title);
update public.tasks set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('905');
insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
values (pg_temp.u('623'), pg_temp.u('1'), 'contract', 'Dropped licence', 'active', false, pg_temp.t(100, '09:00'), pg_temp.u('12'));
update public.documents set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('623');
-- 311 is archived, 312 is paid in dollars at 50, 313 asks for nothing.
insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), pg_temp.u(v.bk), 'I223-' || v.id, pg_temp.d(-5), pg_temp.d(100), 'EGP', v.amt, 'issued', pg_temp.u('11')
from (values ('311','1f2',9::numeric), ('312','1f3',1200), ('313','1f3',0)) as v(id, bk, amt);
update public.invoices set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('311');
insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values (pg_temp.u('a0a'), pg_temp.u('1'), 'USD', 'EGP', 50, now() - interval '1 day');
insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), pg_temp.u(v.bk), 'customer_payment', 'cash', v.cur, v.amt, now()
from (values ('771','1f3','USD',10::numeric), ('772','1fc','EGP',100), ('773','1fd','EGP',7)) as v(id, bk, cur, amt);
insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code, exchange_rate_id)
values (pg_temp.u('1'), pg_temp.u('771'), pg_temp.u('312'), 10, 'USD', pg_temp.u('a0a'));
insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, currency_code, amount, refund_status_code)
values (pg_temp.u('781'), pg_temp.u('1'), 'customer_refund', pg_temp.u('d11'), pg_temp.u('1fc'), 'EGP', 10, 'completed'),
       (pg_temp.u('782'), pg_temp.u('1'), 'supplier_refund', pg_temp.u('d11'), pg_temp.u('1fc'), 'EGP', 5, 'completed');
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, is_active) values (pg_temp.u('1'),'record_tag','old223','Old',false);
insert into public.customer_segments (id, tenant_id, name, last_trip_min_days_ago, last_trip_max_days_ago, min_spend, spend_currency_code) values
  (pg_temp.u('5b1'), pg_temp.u('1'), 'S5b1', 0, 0, null, null), (pg_temp.u('5b2'), pg_temp.u('1'), 'S5b2', null, null, 97, 'EGP');

select pg_temp.as_user(pg_temp.u('a1'));
set local role authenticated;
select is(pg_temp.chk('1f1','passport'), 'P521:expires_early, P522:ok', 'the last flight counts on its Cairo day, a removed flight does not count, nor do the travellers of an archived or no-show item');
select is(pg_temp.chk('1f1','supplier'), '-:ok, -:ok, -:ok, -:ok, -:ok', 'a finished hotel is not asked for its number, an archived or no-show service is not asked about');
select is(pg_temp.chk('1f1','ticket'), 'P521:ok, P522:no_segment, -:no_segment', 'a flight item whose only flight was removed has no flight, and neither has a traveller whose own was');
select is(pg_temp.chk('1f2','passport') || ' ' || pg_temp.chk('1f3','passport'), 'P525:expires_early P526:expires_early', 'without flights the travel dates decide, the last day when there is one');
select is(pg_temp.chk('1f4','passport') || ' / ' || pg_temp.chk('1f4','visa'), 'P527:no_return_date, P528:no_return_date / P527:expires_before_travel, P528:no_application',
          'without travel dates a passport cannot be judged, and a visa must be good today');
select is(pg_temp.chk('1f3','visa'), 'P526:not_submitted', 'an application on an umrah item is checked too');
select is(pg_temp.chk('1f2','balance') || ' ' || (select sum(c.amount) from app.booking_departure_checklist(pg_temp.u('1f3')) c), '-:no_invoice 700.0000',
          'an archived invoice is none, and a payment in another currency counts at its rate');
select is(pg_temp.ag('booking_start',100,100), '100 Trip 1f1 | 100 Trip 1f2 | 100 Trip 1f3', 'an archived, void or refunded trip is not on the agenda');
select is((select a.open_checks from app.staff_agenda(pg_temp.d(0), pg_temp.d(0)) a where a.title = 'Trip 1f8'), 2, 'a trip that starts today still shows its open checks');
select is(pg_temp.ag('hotel_check_in',100,100), '100 Done Inn', 'a finished service stays on the agenda, an archived or no-show one does not');
select is(pg_temp.ag('task_due',100,100), '100 Late task', 'an overdue task is listed, an archived one is not');
select is(pg_temp.ag('flight_departure',105,112) || coalesce(pg_temp.ag('flight_return',105,112), ''), '105 MS920 CAI-JED | 111 MS921 JED-CAI | 112 MS922 CAI-DXB',
          'a flight is a return only to where the traveller left from, on a live flight of the same booking');
select is(pg_temp.ag('ticketing_deadline',100,112), '104 MS922 CAI-DXB', 'two travellers without a ticket are one deadline, a ticketed flight has none');
select is(pg_temp.ag('visa_expiry',100,101), '100 P528', 'a visa known only from the passenger is listed, a removed application is not');
select is(coalesce(pg_temp.ag('document_expiry',100,100), 'none') || ' ' || pg_temp.ag('quotation_expiry',100,100), 'none 100 Kamal', 'archived papers are not listed, nor a quotation that ends at the next midnight');
select is((select string_agg(a.reference || ' ' || a.amount, ',') from app.staff_agenda(pg_temp.d(100), pg_temp.d(100)) a where a.kind = 'payment_due'), 'I223-312 700.0000', 'nor an archived invoice or one with nothing to pay');
select is((select string_agg(v.passenger_name || ':' || v.board_status || coalesce(' ' || v.days_waiting, ''), ', ' order by v.n)
           from app.visa_application_board() with ordinality as v(visa_application_id, board_status, days_waiting, booking_id, booking_reference, booking_item_id, branch_id, passenger_id, passenger_name,
                destination_country_code, visa_type_code, application_reference, submitted_on, issued_on, expires_on, travel_start_date, n) where v.booking_reference <> 'R223-f1'),
          'P521:to_submit 2, P526:to_submit 2, P522:issued, P527:expired', 'the board runs by travel date, undated last; a visa is good through its last day, and only live work is shown');
select is((select string_agg(r.month_start || ' ' || r.leads || '/' || r.quoted_leads || '/' || r.booked_leads || ' ' || r.paid_by_currency, ' | ' order by r.month_start)
           from app.lead_conversion_report('2026-05-01', '2026-06-30') r), '2026-05-01 3/1/1 {"EGP": 90.0000} | 2026-06-01 1/0/1 {"EGP": 7.0000}',
          'a quotation cancelled after it was sent still quoted, a refunded booking is none, and each month has its own money');
select is((select r.leads from app.lead_conversion_report('2026-05-01', '2026-05-31') r), 3::bigint, 'the last day of a report is included');
select is((select string_agg(s.full_name || ' ' || (s.last_trip_on - pg_temp.d(0)), ',') from app.segment_customers(pg_temp.u('5b1')) s), 'Laila 0', 'the latest trip counts from the day it starts, a pending or cancelled one does not');
select is((select string_agg(s.full_name || ' ' || s.spend, ',') from app.segment_customers(pg_temp.u('5b2')) s), 'Amal 563.0000,Celine 563.0000,Kamal 97.0000', 'money that a supplier returned is not taken off what a customer spent');
select is((select s.spend from app.segment_customers(pg_temp.u('5ac')) s where s.full_name = 'Badr'), 0::numeric, 'a customer who paid nothing shows a spend of zero');
select is(pg_temp.seg('5a3'), 'Celine,Essam', 'a tag removed from a lead finds nobody');
select throws_ok($$ select app.save_customer_segment(null, 'T1', array['old223']) $$, '22023', null, 'a retired tag is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', array['transit']) $$, '22023', null, 'so is a code of another list');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_last_trip_min_days => -1) $$, '23514', null, 'days ago cannot be negative');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[null]::integer[]) $$, '23514', null, 'an empty month is refused');
select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => -1, p_spend_currency_code => 'EGP') $$, '23514', null, 'a negative spend is refused');
select throws_ok($$ select app.save_customer_segment(null, repeat('x', 101)) $$, '23514', null, 'a name has at most 100 characters');
select lives_ok($$ select app.save_customer_segment(null, 'Spring') $$, 'the name of an archived segment is free again');
select throws_ok($$ select app.save_customer_segment(pg_temp.u('5ab'), 'Taken') $$, 'P0001', null, 'a segment of another company cannot be changed');
select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5a1')) $$, 'P0001', null, 'a segment is archived once');
select is((select string_agg((s.updated_at is not null)::text, ',' order by s.id) from public.customer_segments s where s.id in (pg_temp.u('5a1'), pg_temp.u('5a2'))), 'true,false', 'a change is dated');
select pg_temp.as_user(pg_temp.u('a2'));
select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5a2')) $$, '42501', null, 'an employee may not archive a segment');
select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a2')) $$, '42501', null, 'or read who is in it');
reset role;
select set_config('request.jwt.claims', '', true);
select throws_ok($$ update public.customer_segments set id = pg_temp.u('5af') where id = pg_temp.u('5a2') $$, '23514', null, 'a segment keeps its id');
select throws_ok($$ update public.customer_segments set created_by = pg_temp.u('12') where id = pg_temp.u('5a2') $$, '23514', null, 'its author');
select throws_ok($$ update public.customer_segments set created_at = now() - interval '1 day' where id = pg_temp.u('5a2') $$, '23514', null, 'and its date');
-- The supplier check on a trip that had no service: what is not confirmed yet, and which hotel still owes its number.
select set_config('request.jwt.claims', '', true);
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values (pg_temp.u('4d1'), pg_temp.u('1'), 'general_supplier', 'Nile Cars');
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, supplier_id, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f3'), v.st, v.status, 'EGP', pg_temp.u(v.sup), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('4c1','transport','draft','4d1'), ('4c2','hotel','pending',null), ('4c3','hotel','confirmed',null), ('4c4','hotel','confirmed','4d1'), ('4c5','custom_service','confirmed',null)) as v(id, st, status, sup);
insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number)
select pg_temp.u('1'), pg_temp.u(v.i), v.name, pg_temp.d(v.day), pg_temp.d(v.day + 1), v.num
from (values ('4c2','Two Towers',10,'T1'), ('4c4','Makkah Inn',11,'M1'), ('4c4','Madinah Inn',12,null)) as v(i, name, day, num);
create function pg_temp.sup() returns text language sql as $f$
  select string_agg(coalesce(c.reference, '-') || ':' || coalesce(c.reason_code, 'ok') || coalesce(' ' || (c.relevant_on - pg_temp.d(0)), ''), ', ' order by c.n)
  from app.booking_departure_checklist(pg_temp.u('f3')) with ordinality
       as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n)
  where c.check_code = 'supplier' and c.is_ok = (c.reason_code is null);
$f$;
select pg_temp.as_user(pg_temp.u('a1'));
set local role authenticated;
select is(pg_temp.sup(), 'Two Towers:not_confirmed 10, Makkah Inn:ok 11, Madinah Inn:no_confirmation 12, Nile Cars:not_confirmed, -:no_confirmation, -:ok',
          'each service is one line, a hotel one per stay and named by it: not confirmed comes before the number, and a hotel without a stay has none');
select is((select c.booking_item_id from app.booking_departure_checklist(pg_temp.u('f3')) c where c.reference = 'Nile Cars'), pg_temp.u('4c1'), 'the line opens the service it is about');
select is((select a.open_checks::int from app.staff_agenda(pg_temp.d(10), pg_temp.d(10)) a where a.title = 'Trip f3'), 6, 'the agenda counts them with the traveller and the invoice');
select lives_ok($q$ update public.booking_item_hotel_stays set confirmation_number = 'M2' where hotel_name = 'Madinah Inn' $q$, 'the number is written on the stay');
select is((select a.open_checks::int from app.staff_agenda(pg_temp.d(10), pg_temp.d(10)) a where a.title = 'Trip f3'), 5, 'and the check closes by itself');
select is((select string_agg(k.check_code, ',' order by k.first) from (
            select c.check_code, min(c.n) as first from app.booking_departure_checklist(pg_temp.u('f3')) with ordinality
                   as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n) group by 1) k),
          'passport,supplier,balance', 'no other check is added, and the money still comes last');
update public.booking_items set service_type_code = 'transport' where id = pg_temp.u('4c4');
select is(pg_temp.sup(), 'Two Towers:not_confirmed 10, Nile Cars:not_confirmed, Nile Cars:ok, -:no_confirmation, -:ok',
          'a service that is no longer a hotel is one line again, named by its supplier');
reset role;
select set_config('request.jwt.claims', '', true);
delete from public.role_permissions rp using public.roles r, public.permissions p
 where r.id = rp.role_id and p.id = rp.permission_id and r.code = 'owner' and p.key = 'VIEW_FINANCIAL_DOCUMENTS';
update public.subscriptions set subscription_status_code = 'expired' where tenant_id = pg_temp.u('1');
select pg_temp.as_user(pg_temp.u('a1'));
set local role authenticated;
select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a7')) $$, '42501', null, 'a segment by spend needs the right to see money');
select throws_like($$ select app.save_customer_segment(null, 'Unpaid') $$, '%does not permit writes%', 'an expired subscription saves nothing');
reset role;

select * from finish();
rollback;
