-- V1 step 2, part (c): one light on each booking of a list, from the departure checklist the booking page already shows.
-- FOUND (main ac454eb): readiness exists for one booking at a time only, so a list cannot say which trip needs work first.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
begin;
create extension if not exists pgtap with schema extensions;
select plan(73);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('c2340000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
$$;
create function pg_temp.d(n integer) returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date + n;
$$;
-- The instant n hours from now.
create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
  select now() + n * interval '1 hour';
$$;

insert into auth.users (id, email) values
  (pg_temp.u('a1'),'mgr234@example.com'), (pg_temp.u('a2'),'emp234@example.com'), (pg_temp.u('b1'),'rival234@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  (pg_temp.u('1'),'Trip Travel','trip-travel-234','active','EGP'),
  (pg_temp.u('2'),'Rival Travel','rival-travel-234','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
insert into public.branches (id, tenant_id, name, slug) values
  (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
  (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr234@example.com',true,pg_temp.u('a1')),
  (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp234@example.com',true,pg_temp.u('a2')),
  (pg_temp.u('13'),pg_temp.u('1'),'Left','left234@example.com',false,null),
  (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival234@example.com',true,pg_temp.u('b1'));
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
-- Boss sees the whole tenant; customer d3 belongs to a branch the employee does not see.
insert into auth.users (id, email) values (pg_temp.u('a3'),'boss234@example.com');
insert into public.branches (id, tenant_id, name, slug) values (pg_temp.u('b03'),pg_temp.u('1'),'Luxor','luxor');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  (pg_temp.u('c03'),pg_temp.u('1'),pg_temp.u('b03'),'sales','Luxor Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  (pg_temp.u('14'),pg_temp.u('1'),'Boss','boss234@example.com',true,pg_temp.u('a3'));
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  (pg_temp.u('1'),pg_temp.u('14'),pg_temp.u('b01'),pg_temp.u('c01'),true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select pg_temp.u('1'), pg_temp.u('14'), r.id, 'tenant' from public.roles r where r.code = 'owner';
insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
  (pg_temp.u('d3'),pg_temp.u('1'),pg_temp.u('b03'),'person','Luxor Customer');
-- A booking of that branch, which the employee does not see either.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
  owner_user_id, travel_start_date, travel_end_date)
values (pg_temp.u('f2b'), pg_temp.u('1'), pg_temp.u('b03'), pg_temp.u('c03'), pg_temp.u('d3'), 'confirmed', 'Trip f2b', 'R234-f2b',
  pg_temp.u('14'), pg_temp.d(30), pg_temp.d(35));

insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
  owner_user_id, travel_start_date, travel_end_date)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), v.status, 'Trip ' || v.id, 'R234-' || v.id,
  pg_temp.u('12'), pg_temp.d(v.a), pg_temp.d(v.b)
from (values ('f01','confirmed',30,35), ('f02','confirmed',15,20), ('f03','confirmed',14,20), ('f04','confirmed',5,9),
  ('f05','draft',null,null), ('f06','cancelled',30,35), ('f07','confirmed',30,35), ('f08','confirmed',-5,-1), ('f0a','in_progress',-1,1),
  ('f0b','in_progress',-3,0), ('f0c','completed',30,35), ('f0d','void',30,35), ('f0e','refunded',30,35), ('f0f','confirmed',-1,null),
  ('f10','confirmed',30,35), ('f11','confirmed',0,null)) as v(id, status, a, b);
update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('f07');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
  owner_user_id, travel_start_date, travel_end_date) values
  (pg_temp.u('f9'),pg_temp.u('2'),pg_temp.u('b02'),pg_temp.u('c02'),pg_temp.u('d2'),'confirmed','Rival trip','R234-f9',pg_temp.u('21'),pg_temp.d(30),pg_temp.d(35));

-- f01, f04 and f10 have a confirmed hotel with its number, one traveller with a long passport, and an invoice of 1000.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u('e' || v.n), pg_temp.u('1'), pg_temp.u('f' || v.n), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('01'), ('04'), ('10')) as v(n);
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number)
select pg_temp.u('5' || v.n), pg_temp.u('1'), pg_temp.u('e' || v.n), 'Nile Palace', pg_temp.d(v.a), pg_temp.d(v.b), 'HC-' || v.n
from (values ('01',30,35), ('04',5,9), ('10',30,35)) as v(n, a, b);
insert into public.passengers (id, tenant_id, first_name, family_name, full_name, passenger_type_code, customer_id, branch_id, nationality_code, passport_number, passport_expiry_date)
select pg_temp.u('6' || v.n), pg_temp.u('1'), 'Sara', 'T' || v.n, 'Sara T' || v.n, 'adult', pg_temp.u(v.cust), pg_temp.u(v.branch), 'EG', 'A234' || v.n, pg_temp.d(1500)
from (values ('01','d1','b01'), ('04','d3','b03'), ('10','d1','b01')) as v(n, cust, branch);
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select pg_temp.u('1'), pg_temp.u('e' || v.n), pg_temp.u('6' || v.n) from (values ('01'), ('04'), ('10')) as v(n);
insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
select pg_temp.u('7' || v.n), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f' || v.n), 'INV234-' || v.n, pg_temp.d(0), pg_temp.d(7), 'EGP', 1000, 'issued', pg_temp.u('12')
from (values ('01'), ('04'), ('10')) as v(n);
insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
select pg_temp.u('8' || v.n), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f' || v.n), 'customer_payment', 'cash', 'EGP', v.paid, now()
from (values ('01',1000), ('04',1000), ('10',400)) as v(n, paid);
insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code)
select pg_temp.u('1'), pg_temp.u('8' || v.n), pg_temp.u('7' || v.n), v.paid, 'EGP' from (values ('01',1000), ('04',1000), ('10',400)) as v(n, paid);

-- f12 to f17 have no day of their own: a hotel in 5 days, a hotel that is over, a cancelled hotel, a stay no longer in use,
-- a flight in 20 days with a visa that ends in 10, and a flight in 40 days before a hotel in 41.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
select pg_temp.u('f' || v.n), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f' || v.n, 'R234-f' || v.n, pg_temp.u('12')
from (values ('12'), ('13'), ('14'), ('15'), ('16'), ('17')) as v(n);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.b), v.service, v.status, 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('e12','f12','hotel','confirmed'), ('e13','f13','hotel','confirmed'), ('e14','f14','hotel','confirmed'), ('e15','f15','hotel','confirmed'),
  ('e16','f16','flight_ticket','confirmed'), ('ea6','f16','visa','confirmed'), ('e17','f17','flight_ticket','confirmed'), ('ea7','f17','hotel','confirmed')) as v(id, b, service, status);
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
select pg_temp.u('5' || v.n), pg_temp.u('1'), pg_temp.u(v.item), 'Nile Palace', pg_temp.d(v.a), pg_temp.d(v.b)
from (values ('12','e12',5,9), ('13','e13',-9,-1), ('14','e14',5,9), ('15','e15',5,9), ('17','ea7',41,45)) as v(n, item, a, b);
update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('515');
insert into public.booking_item_flight_segments (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
select pg_temp.u('1'), pg_temp.u(v.item), 'MS', '665', 'CAI', 'JED', (pg_temp.d(v.a) + time '00:30') at time zone 'Africa/Cairo'
from (values ('e16',20), ('e17',40)) as v(item, a);
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('e14');
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values (pg_temp.u('1'), pg_temp.u('ea6'), pg_temp.u('601'));
insert into public.booking_item_visa_applications (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on) values
  (pg_temp.u('1'), pg_temp.u('ea6'), pg_temp.u('601'), 'SA', 'umrah', pg_temp.d(-9), pg_temp.d(-2), pg_temp.d(10));

-- f18 began yesterday, states no end, and its hotel ends tomorrow. f19 is paid and has two travellers on one flight item.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date)
select pg_temp.u('f' || v.n), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f' || v.n, 'R234-f' || v.n, pg_temp.u('12'), pg_temp.d(v.a)
from (values ('18',-1), ('19',30)) as v(n, a);
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u('e' || v.n), pg_temp.u('1'), pg_temp.u('f' || v.n), v.service, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('18','hotel'), ('19','flight_ticket')) as v(n, service);
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on) values
  (pg_temp.u('518'), pg_temp.u('1'), pg_temp.u('e18'), 'Nile Palace', pg_temp.d(-1), pg_temp.d(1));
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  (pg_temp.u('1'), pg_temp.u('e19'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('e19'), pg_temp.u('610'));
insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by) values
  (pg_temp.u('719'), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f19'), 'INV234-19', pg_temp.d(0), pg_temp.d(7), 'EGP', 1000, 'issued', pg_temp.u('12'));
insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
  (pg_temp.u('819'), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f19'), 'customer_payment', 'cash', 'EGP', 1000, now());
insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
  (pg_temp.u('1'), pg_temp.u('819'), pg_temp.u('719'), 1000, 'EGP');
-- A ticketed flight of f19: for one traveller, or for everybody without a name.
create function pg_temp.fly(p_pax text, p_from text, p_to text, n integer, p_time time default '10:00', p_number text default '665', p_item text default 'e19') returns void language sql as $$
  insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, ticket_number)
  values (pg_temp.u('1'), pg_temp.u(p_item), pg_temp.u(p_pax), 'MS', p_number, p_from, p_to, (pg_temp.d(n) + p_time) at time zone 'Africa/Cairo', '077-1234567890');
$$;
create function pg_temp.tickets() returns text language sql as $$
  select string_agg(coalesce(right(c.passenger_name, 2), '-') || ':' || coalesce(c.reason_code || ' ' || c.reference, 'ok'), ', ' order by c.passenger_name nulls last, c.is_ok desc, c.reference)
  from app.booking_departure_checklist(pg_temp.u('f19')) c where c.check_code = 'ticket';
$$;

-- One line per booking in the order answered: id, state (- for none), open lines / lines the reader may not see.
create function pg_temp.ready(p text[]) returns text language sql as $$
  select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || r.open_count || '/' || r.unseen_count, ' | ' order by r.n)
  from public.bookings_readiness((select array_agg(pg_temp.u(x)) from unnest(p) x)) with ordinality as r(booking_id, state_code, open_count, unseen_count, travel_on, n);
$$;
-- The same two counts taken from the one checklist the booking page shows.
create function pg_temp.lines(p text) returns text language sql as $$
  select count(*) filter (where not c.is_ok and c.reason_code is distinct from 'not_visible') || '/' || count(*) filter (where not c.is_ok and c.reason_code = 'not_visible')
  from app.booking_departure_checklist(pg_temp.u(p)) c;
$$;

set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.ready(array['f01']), 'f01 ready 0/0', 'a complete, paid booking a month away is ready');
select is(pg_temp.ready(array['f02']), 'f02 to_do 2/0', 'an empty booking 15 days away has two things to do');
select is(pg_temp.ready(array['f03']), 'f03 urgent 2/0', 'the same booking 14 days away is urgent');
select is(pg_temp.ready(array['f11']), 'f11 urgent 2/0', 'a booking that leaves today is urgent');
select is(pg_temp.ready(array['f05']), 'f05 no_date 2/0', 'a booking without a travel date says so and still counts its open lines');
select is(pg_temp.ready(array['f04']), 'f04 cannot_check 0/1', 'a traveller the employee may not see is never reported as ready');
select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'a part-paid invoice is one thing to do for an employee');
select is(pg_temp.ready(array['f0a']), 'f0a urgent 2/0', 'a trip under way with open lines is urgent');
select is(pg_temp.ready(array['f0b']), 'f0b urgent 2/0', 'the last day of a trip still counts');
select is(pg_temp.ready(array['f08']), 'f08 - 0/0', 'a trip that ended yesterday has no light');
select is(pg_temp.ready(array['f0f']), 'f0f - 0/0', 'a trip with no end day is over the day after it starts');
select is(pg_temp.ready(array['f06']), 'f06 - 0/0', 'a cancelled booking has no light');
select is(pg_temp.ready(array['f07']), 'f07 - 0/0', 'an archived booking has no light');
select is(pg_temp.ready(array['f0c']), 'f0c - 0/0', 'a completed booking has no light');
select is(pg_temp.ready(array['f0d']), 'f0d - 0/0', 'a void booking has no light');
select is(pg_temp.ready(array['f0e']), 'f0e - 0/0', 'a refunded booking has no light');
select is(pg_temp.ready(array['f05','f01','f03','f02','f08']), 'f08 - 0/0 | f03 urgent 2/0 | f02 to_do 2/0 | f01 ready 0/0 | f05 no_date 2/0',
  'a list is answered soonest trip first and undated last');
select is(pg_temp.ready(array['f01','f01','f01']), 'f01 ready 0/0', 'a repeated booking is answered once');
select is((select string_agg(x || ' ' || pg_temp.lines(x), ' | ' order by x) from unnest(array['f01','f02','f04','f05','f0a','f10']) x),
  'f01 0/0 | f02 2/0 | f04 0/1 | f05 2/0 | f0a 2/0 | f10 1/0', 'the light counts exactly the lines of the booking''s own checklist');
select is((select r.travel_on from public.bookings_readiness(array[pg_temp.u('f03')]) r), pg_temp.d(14), 'the travel day is returned');
select is(pg_temp.ready(array['f01','f9']), 'f01 ready 0/0', 'another company''s booking is left out');
-- The state and the first day, counted from today, of bookings without a day of their own.
select is((select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || coalesce((r.travel_on - pg_temp.d(0))::text, '-'), ' | ' order by r.booking_id)
    from public.bookings_readiness(array[pg_temp.u('f12'), pg_temp.u('f17')]) r),
  'f12 urgent 5 | f17 to_do 40', 'a booking without a day of its own starts on its first hotel or flight day');
select is((select coalesce(r.state_code, '-') from public.bookings_readiness(array[pg_temp.u('f13')]) r), '-', 'it is over once its last hotel day has passed');
select is((select string_agg(r.state_code || ' ' || coalesce(r.travel_on::text, '-'), ' | ' order by r.booking_id)
    from public.bookings_readiness(array[pg_temp.u('f14'), pg_temp.u('f15')]) r),
  'no_date - | no_date -', 'a cancelled line or a stay no longer in use gives no day');
select is((select string_agg(c.reason_code, ',') from app.booking_departure_checklist(pg_temp.u('f16')) c where c.reason_code like 'expires%'),
  'expires_before_travel', 'a visa that ends before the first flight is a problem although the booking has no day of its own');
select is((select r.state_code || ' ' || r.open_count from public.bookings_readiness(array[pg_temp.u('f16')]) r),
  'to_do ' || split_part(pg_temp.lines('f16'), '/', 1), 'and the light counts it with the checklist''s own number');
select is((select count(*) from public.bookings_readiness(null)), 0::bigint, 'no list gives no rows');
select is((select count(*) from public.bookings_readiness('{}'::uuid[])), 0::bigint, 'an empty list gives no rows');
select is((select count(*) from public.bookings_readiness((select array_agg(gen_random_uuid()) from generate_series(1, 100)))), 0::bigint, 'a full page of unknown ids is answered with nothing');
select throws_ok($$select * from public.bookings_readiness((select array_agg(gen_random_uuid()) from generate_series(1, 101)))$$,
  '22023', 'readiness is read for at most 100 bookings at a time', 'a longer list is refused');
-- A trip lasts as long as its last hotel or flight, also when the booking states only its first day.
select is(pg_temp.ready(array['f18']), 'f18 urgent ' || pg_temp.lines('f18'), 'a trip whose hotel ends tomorrow is still under way');
select is((select string_agg(ltrim(right(y.booking_id::text, 12), '0') || ' ' || coalesce((y.starts_on - pg_temp.d(0))::text, '-') || ' ' || coalesce((y.returns_on - pg_temp.d(0))::text, '-'), ' | ' order by y.booking_id)
    from app.bookings_trip_days((select array_agg(pg_temp.u(x)) from unnest(array['f01','f05','f0f','f12','f14','f17','f18','f2b','f9']) x)) y),
  'f01 30 35 | f05 - - | f0f -1 -1 | f12 5 9 | f14 - - | f17 40 45 | f18 -1 1', 'the first and last day of each trip, from one place, without another branch''s or company''s');
-- Every traveller of a flight item is on the same flights, or the checklist says so. Without any flight the traveller has none;
-- with other flights than the rest the line only asks, because the file cannot tell a missing flight from a wish.
reset role; select pg_temp.fly('601','CAI','JED',30); set local role authenticated;
select is(pg_temp.tickets(), '01:ok, 10:no_segment CAI-JED', 'a flight named for one traveller leaves the other one open');
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...so the booking is not ready');
reset role; select pg_temp.fly('610','CAI','JED',31); set local role authenticated;
select is(pg_temp.tickets(), '01:ok, 10:ok, -:flights_differ CAI-JED', 'one flight each, but on different days, is asked about once');
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'equal numbers of flights are never called ready when the flights are not the same');
reset role; update public.booking_item_flight_segments set is_active = false where passenger_id = pg_temp.u('610') and booking_item_id = pg_temp.u('e19'); set local role authenticated;
reset role; select pg_temp.fly('610','CAI','JED',30); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'it is ready once both are on the same flight');
reset role; select pg_temp.fly('601','JED','CAI',40); set local role authenticated;
select is(pg_temp.tickets(), '01:ok, 01:ok, 10:ok, 10:flights_differ JED-CAI', 'a flight back for one of them leaves the other one open again');
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and the booking is not ready');
reset role; select pg_temp.fly(null,'JED','CAI',40); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'a flight without a name is for everybody, and with a named copy beside it is still one flight');
reset role; select pg_temp.fly('601','CAI','JED',50); set local role authenticated;
select is(pg_temp.tickets(), '01:ok, 01:ok, 01:ok, 10:ok, -:ok, -:flights_differ CAI-JED', 'the same route a second time is a flight of its own');
reset role; select pg_temp.fly('610','CAI','JED',50); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'both fly it again');
reset role; select pg_temp.fly('601','CAI','JED',50,'19:00'); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'the same route twice on one day is two flights: the one who has only the first is not ready');
reset role; select pg_temp.fly('610','CAI','JED',50,'19:00'); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'and is once they have both');
-- One flight for everybody at 10:00 and a named copy a minute later: the two times disagree, but nobody is told that a flight is missing.
reset role; select pg_temp.fly(null,'JED','CAI',60); select pg_temp.fly('601','JED','CAI',60,'10:01'); set local role authenticated;
select is((select string_agg(coalesce(right(c.passenger_name, 2), '-') || ':' || c.reason_code || ' ' || c.reference, ', ') from app.booking_departure_checklist(pg_temp.u('f19')) c where c.check_code = 'ticket' and not c.is_ok),
  '-:flights_differ JED-CAI', 'a copy with another time is a question about the route, not a missing flight for the other traveller');
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and the booking waits for the answer');
reset role; update public.booking_item_flight_segments set departs_at = (pg_temp.d(60) + time '10:00') at time zone 'Africa/Cairo' where departs_at = (pg_temp.d(60) + time '10:01') at time zone 'Africa/Cairo'; set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'once the copy has the right time it is one flight again');
reset role; select pg_temp.fly('601','CAI','MED',70); select pg_temp.fly('610','CAI','MED',70,'10:00','777'); set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'two flights of one route at one moment are still two flights');
-- A wanted difference gets a service of its own, and nothing is left to ask.
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_item_flight_segments set is_active = false where destination_airport_code = 'MED';
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f19'), 'flight_ticket', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01') from (values ('ea9'), ('eb9')) as v(id);
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  (pg_temp.u('1'), pg_temp.u('ea9'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('eb9'), pg_temp.u('610'));
select pg_temp.fly('601','CAI','MED',70,'10:00','665','ea9'); select pg_temp.fly('610','CAI','MED',70,'10:00','777','eb9');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'two travellers on their own flights in two services are ready');

-- Two flights are one only when airline and number are each the same, not when both written together look the same.
reset role; select pg_temp.fly('601','CAI','RUH',80); select pg_temp.fly('610','CAI','RUH',80,'10:00','65');
update public.booking_item_flight_segments set airline_code = 'MS6' where flight_number = '65'; set local role authenticated;
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'MS 665 and MS6 65 at one moment are two flights');
select is((select string_agg(c.reason_code || ' ' || c.reference, ', ') from app.booking_departure_checklist(pg_temp.u('f19')) c where not c.is_ok), 'flights_differ CAI-RUH', '...and the route is asked about');
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_item_flight_segments set is_active = false where destination_airport_code = 'RUH';
-- A traveller without any flight has one thing missing, whatever the number of routes.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f19'), v.service, v.status, 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
from (values ('ec1','flight_ticket','confirmed'), ('ec2','tour_package','draft')) as v(id, service, status);
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  (pg_temp.u('1'), pg_temp.u('ec1'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('ec1'), pg_temp.u('610'));
select pg_temp.fly('601','CAI','DXB',90,'10:00','665','ec1'); select pg_temp.fly('601','DXB','CAI',95,'10:00','665','ec1');
create function pg_temp.open_lines() returns text language sql as $$
  select string_agg(c.check_code || ':' || c.reason_code || ' ' || coalesce(c.reference, '-'), ' | ' order by c.check_code, c.reason_code, c.reference)
  from app.booking_departure_checklist(pg_temp.u('f19')) c where not c.is_ok;
$$;
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.open_lines(), 'supplier:not_confirmed - | ticket:no_segment CAI-DXB, DXB-CAI', 'a traveller with no flight on a service of two routes is one line that names both');
-- The hotels inside a package are asked for their own numbers once the package is confirmed.
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('ec1');
insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number) values
  (pg_temp.u('5c1'), pg_temp.u('1'), pg_temp.u('ec2'), 'Makkah Inn', pg_temp.d(30), pg_temp.d(33), 'M-1'),
  (pg_temp.u('5c2'), pg_temp.u('1'), pg_temp.u('ec2'), 'Madinah Inn', pg_temp.d(33), pg_temp.d(35), null);
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.open_lines(), 'supplier:not_confirmed -', 'an unconfirmed package is one thing to do, whatever its hotels');
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_items set base_status_code = 'confirmed' where id = pg_temp.u('ec2');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.open_lines(), 'supplier:no_confirmation Madinah Inn', 'a confirmed package still needs the number of each of its hotels');
select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and is not ready without it');
-- Once a booking is over in any way, nobody is asked for that number any more; its other lines stay as they were.
reset role;
create function pg_temp.over(p_status text, p_archived boolean) returns text language plpgsql as $$
declare v_was text; v_said text;
begin
  perform set_config('request.jwt.claims', null, true);
  select booking_status_code into v_was from public.bookings where id = pg_temp.u('f19');
  update public.bookings set booking_status_code = p_status, is_archived = p_archived, archived_at = case when p_archived then now() end,
    archive_reason = case when p_archived then 'fixture' end where id = pg_temp.u('f19');
  perform pg_temp.as_user(pg_temp.u('a2'));
  select coalesce(r.state_code, '-') || ' ' || r.open_count || ' ' || (select count(*) from jsonb_array_elements(r.lines) l where l->>'reason_code' = 'no_confirmation')
      || ' ' || (jsonb_array_length(r.lines) > 0)
    into v_said from app.booking_readiness(pg_temp.u('f19')) r;
  perform set_config('request.jwt.claims', null, true);
  update public.bookings set booking_status_code = v_was, is_archived = false, archived_at = null, archive_reason = null where id = pg_temp.u('f19');
  return v_said;
end $$;
select is((select string_agg(s || case when a then ' archived' else '' end || ': ' || pg_temp.over(s, a), ' | ' order by n)
    from (values (1,'confirmed',false), (2,'cancelled',false), (3,'completed',false), (4,'void',false), (5,'refunded',false), (6,'confirmed',true)) v(n, s, a)),
  'confirmed: to_do 1 1 true | cancelled: - 0 0 true | completed: - 0 0 true | void: - 0 0 true | refunded: - 0 0 true | confirmed archived: - 0 0 true',
  'a booking that is over has no word, no count and no question about the hotels of its package');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
reset role; select set_config('request.jwt.claims', null, true);
update public.booking_item_hotel_stays set confirmation_number = 'M-2' where id = pg_temp.u('5c2');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'it is ready once every hotel has its number');
-- A trip is not over while its last flight is in the air: this one left yesterday evening and lands today.
reset role; select set_config('request.jwt.claims', null, true);
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
values (pg_temp.u('f1a'), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f1a', 'R234-f1a', pg_temp.u('12'));
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
values (pg_temp.u('e1a'), pg_temp.u('1'), pg_temp.u('f1a'), 'flight_ticket', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
select pg_temp.fly(null,'CAI','JFK',-1,'23:00','985','e1a');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
select is(split_part(pg_temp.ready(array['f1a']), ' ', 2), '-', 'a flight without a landing time ends the trip on the day it leaves');
reset role; update public.booking_item_flight_segments set arrives_at = (pg_temp.d(0) + time '09:00') at time zone 'Africa/Cairo' where booking_item_id = pg_temp.u('e1a'); set local role authenticated;
select is(split_part(pg_temp.ready(array['f1a']), ' ', 2), 'urgent', 'a flight that lands today keeps the trip under way today');
select is((select (y.starts_on - pg_temp.d(0)) || ' ' || (y.returns_on - pg_temp.d(0)) from app.bookings_trip_days(array[pg_temp.u('f1a')]) y), '-1 0', 'its last day is the day it lands');
-- The agenda does not call a line open that the reader may not see.
select is((select a.open_checks from app.staff_agenda(pg_temp.d(5), pg_temp.d(5)) a where a.title = 'Trip f04' and a.kind = 'booking_start'), 0, 'the agenda counts only lines the reader can check');
select is((select a.open_checks from app.staff_agenda(pg_temp.d(30), pg_temp.d(30)) a where a.title = 'Trip f10' and a.kind = 'booking_start'), 1, 'and still counts an open one');
-- One booking's light and its lines in one answer.
select is((select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || r.open_count || '/' || r.unseen_count || ' of ' || jsonb_array_length(r.lines), ' | ' order by x)
    from unnest(array['f01','f04','f08','f10']) x cross join lateral public.booking_readiness(pg_temp.u(x)) r),
  'f01 ready 0/0 of 3 | f04 cannot_check 0/1 of 3 | f08 - 0/0 of 2 | f10 to_do 1/0 of 3', 'the light of one booking comes with its lines');
select ok((select r.lines = (select jsonb_agg(to_jsonb(c)) from public.booking_departure_checklist(pg_temp.u('f10')) c) from public.booking_readiness(pg_temp.u('f10')) r),
  'the lines are the checklist''s own, with the same fields and order');
select is((select count(*) from public.booking_readiness(pg_temp.u('f9'))), 0::bigint, 'another company''s booking gives no row');

set local role authenticated; select pg_temp.as_user(pg_temp.u('a1'));
select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'the branch manager sees the same open balance');
set local role authenticated; select pg_temp.as_user(pg_temp.u('a3'));
select is(pg_temp.ready(array['f04']), 'f04 ready 0/0', 'the owner, who may see the traveller, gets the real answer');
select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'the owner sees the same open balance');
set local role authenticated; select pg_temp.as_user(pg_temp.u('b1'));
select is(pg_temp.ready(array['f01','f9']), 'f9 to_do 2/0', 'the rival sees only the rival''s booking');
reset role; select set_config('request.jwt.claims', null, true);
set local role anon;
select throws_ok($$select * from public.bookings_readiness(array[gen_random_uuid()])$$, '42501', null, 'a visitor who is not signed in is refused');
select throws_ok($$select * from public.booking_readiness(gen_random_uuid())$$, '42501', null, 'and so for one booking');
reset role;
select is((select string_agg(n.nspname || ' ' || has_function_privilege('authenticated', p.oid, 'execute')::text || ' ' || has_function_privilege('anon', p.oid, 'execute')::text
    || ' ' || p.prosecdef::text, ', ' order by n.nspname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname = 'booking_readiness'),
  'app true false false, public true false false', 'the one-booking read has the same rights');
select is((select string_agg(n.nspname || ' ' || has_function_privilege('authenticated', p.oid, 'execute')::text || ' ' || has_function_privilege('anon', p.oid, 'execute')::text
    || ' ' || p.prosecdef::text, ', ' order by n.nspname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname = 'bookings_readiness'),
  'app true false false, public true false false', 'only signed-in people may call it, and it runs with their own rights');

select * from finish();
rollback;
