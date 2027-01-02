-- A customer opens the trip by a private link, without signing in (20261227170000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
--
-- THE FIXTURE. One company with a branch. `emp` and `oth` are employees, `fin` is a finance manager and holds no right to
-- share; `far` is an employee of a second branch, Aswan, and cannot open the trip; a rival company has one member, its owner `riv`. The trip is planted with every value that must never leave the
-- staff area (LEAK in each), so one search over the whole answer finds a leak wherever it is.
create extension if not exists pgtap with schema extensions;

begin;
select plan(99);

insert into auth.users (id, email) values ('24000000-0000-0000-0000-0000000000a1','emp@q240.test'), ('24000000-0000-0000-0000-0000000000a2','oth@q240.test'),
  ('24000000-0000-0000-0000-0000000000a3','fin@q240.test'), ('24000000-0000-0000-0000-0000000000a4','riv@q240.test');
insert into public.tenants (id, name, slug, status) values
  ('24000000-0000-0000-0000-000000000001','Q240 Travel','q240-travel','active'), ('24000000-0000-0000-0000-000000000002','Q240 Rival','q240-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24000000-0000-0000-0000-000000000001'::uuid,'24000000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('24000000-0000-0000-0000-00000000000a','24000000-0000-0000-0000-000000000001','Cairo','q240-cairo'), ('24000000-0000-0000-0000-00000000000b','24000000-0000-0000-0000-000000000002','Rival','q240-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24000000-0000-0000-0000-0000000000c1','24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-00000000000a','sales','Sales'), ('24000000-0000-0000-0000-0000000000c2','24000000-0000-0000-0000-000000000002','24000000-0000-0000-0000-00000000000b','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('24000000-0000-0000-0000-000000000011','24000000-0000-0000-0000-000000000001','Emp','emp@q240.test',true,'24000000-0000-0000-0000-0000000000a1'),
  ('24000000-0000-0000-0000-000000000012','24000000-0000-0000-0000-000000000001','Oth','oth@q240.test',true,'24000000-0000-0000-0000-0000000000a2'),
  ('24000000-0000-0000-0000-000000000013','24000000-0000-0000-0000-000000000001','Fin','fin@q240.test',true,'24000000-0000-0000-0000-0000000000a3'),
  ('24000000-0000-0000-0000-000000000014','24000000-0000-0000-0000-000000000002','Riv','riv@q240.test',true,'24000000-0000-0000-0000-0000000000a4');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when '24000000-0000-0000-0000-000000000001' then '24000000-0000-0000-0000-00000000000a'::uuid else '24000000-0000-0000-0000-00000000000b' end,
       case tenant_id when '24000000-0000-0000-0000-000000000001' then '24000000-0000-0000-0000-0000000000c1'::uuid else '24000000-0000-0000-0000-0000000000c2' end, true
from public.users where tenant_id in ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000002');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Fin' then 'finance_manager' when 'Riv' then 'owner' else 'employee' end
where u.tenant_id in ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000002');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
values ('24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-000000000001','person','Buyer','24000000-0000-0000-0000-00000000000a');

create temp table k (name text primary key, id uuid not null);
create temp table codes (name text primary key, code text);
grant select, insert on k, codes to authenticated;
grant select on k, codes to anon;
create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
create function pg_temp.c(p text) returns text language sql as $$ select code from codes where name = p $$;
create function pg_temp.today() returns date language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;
create function pg_temp.be(p text) returns void language sql security definer as $$
  select set_config('request.jwt.claims', case p when 'nobody' then '{"role":"anon"}' else
    json_build_object('sub', (select id from auth.users where email = p || '@q240.test'), 'aal', 'aal2')::text end, true) $$;
create function pg_temp.trail() returns text language sql as $$
  select coalesce(string_agg(event_type_code, ' ' order by seq), '') from public.events
  where entity_type = 'booking' and entity_id = (select id from k where name = 'b') and event_type_code like 'trip_link%' $$;

select pg_temp.be('emp');
set local role authenticated;
insert into k select 'b', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'LEAK title',
  p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
  p_travel_start_date => pg_temp.today() + 10, p_travel_end_date => pg_temp.today() + 15, p_destination_country_code => 'TR',
  p_destination_city => 'Istanbul', p_booking_reference => 'LEAKREF');
insert into k select 'air', app.create_booking_item(pg_temp.k('b'), 'flight_ticket', 'EGP', p_selling_amount => 98765);
insert into k select 'bed', app.create_booking_item(pg_temp.k('b'), 'hotel', 'EGP', p_selling_amount => 98765);
insert into k select 'off', app.create_booking_item(pg_temp.k('b'), 'insurance', 'EGP', p_selling_amount => 98765);
insert into k select 'past', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'Past',
  p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
  p_travel_start_date => pg_temp.today() - 10, p_travel_end_date => pg_temp.today() - 5);
reset role;

-- The planting is done past the doors, with their triggers off: this file tests what the link shows, not how it got there.
set local session_replication_role = replica;
insert into public.passengers (id, tenant_id, first_name, family_name, full_name, passenger_type_code, customer_id, branch_id, passport_number, passport_expiry_date) values
  ('24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-000000000001','LEAKone','LEAKfam','LEAKone LEAKfam','adult','24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-00000000000a','LEAKP1', pg_temp.today() + 900),
  ('24000000-0000-0000-0000-0000000000f2','24000000-0000-0000-0000-000000000001','LEAKtwo','LEAKfam','LEAKtwo LEAKfam','adult','24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-00000000000a',null,null);
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select '24000000-0000-0000-0000-000000000001', pg_temp.k(i), p::uuid from unnest(array['air','bed']) i,
  unnest(array['24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-0000000000f2']) p;
insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, arrives_at, booking_reference, ticket_number, is_active)
select '24000000-0000-0000-0000-000000000001', pg_temp.k('air'), p::uuid, n, 'MS', case n when 1 then '737' when 2 then '738' else '999' end,
  case n when 1 then 'CAI' else 'IST' end, case n when 1 then 'IST' else 'CAI' end, now() + n * interval '10 days', now() + n * interval '10 days' + interval '2 hours', 'LEAKPN', '999-8877665544', n < 3
from unnest(array['24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-0000000000f2']) p, generate_series(1, 3) n;
insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, confirmation_number, is_active) values
  ('24000000-0000-0000-0000-000000000001', pg_temp.k('bed'), 'Hagia View', 'Istanbul', 'TR', pg_temp.today() + 10, pg_temp.today() + 15, 'LEAKCONF', true),
  ('24000000-0000-0000-0000-000000000001', pg_temp.k('bed'), 'Old Choice', 'Istanbul', 'TR', pg_temp.today() + 10, pg_temp.today() + 15, 'LEAKCONF', false);
update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.k('off');
update public.booking_items set base_status_code = 'confirmed' where id = pg_temp.k('air');
set local session_replication_role = origin;

-- WHO MAY MAKE ONE.
set local role authenticated;
select pg_temp.be('fin');
select throws_ok(format('select app.create_trip_link(%L, null)', pg_temp.k('b')), '42501', null, 'a member without the right cannot make a link');
select pg_temp.be('riv');
select throws_ok(format('select app.create_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'another company cannot make a link to this trip');
select throws_ok(format('select app.store_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...nor through the inner function');
select pg_temp.be('emp');
insert into codes select 'one', public.create_trip_link(pg_temp.k('b'));
select matches(pg_temp.c('one'), '^[0-9a-f]{32}$', 'the maker receives a code of 128 random bits');
select throws_ok('select code_hash from public.trip_links', '42501', null, 'not even the maker can read the stored hash');
select is((select count(*)::int from public.trip_links where booking_id = pg_temp.k('b') and created_by = '24000000-0000-0000-0000-000000000011'), 1, 'the maker sees the link, with who made it');
select pg_temp.be('riv');
select is((select count(*)::int from public.trip_links), 0, 'another company sees no link');
reset role;
select is((select code_hash from public.trip_links where booking_id = pg_temp.k('b')), extensions.digest(pg_temp.c('one'), 'sha256'), 'only the SHA-256 of the code is stored');
select is((select count(*)::int from public.trip_links l where l::text like '%' || pg_temp.c('one') || '%') + (select count(*)::int from public.events e where e::text like '%' || pg_temp.c('one') || '%'), 0, 'the code itself is in no row and no event');
select is((select ends_at at time zone 'Africa/Cairo' from public.trip_links where booking_id = pg_temp.k('b')), (pg_temp.today() + 16)::timestamp, 'with no day chosen, the link works through the last day of the trip');

-- WHAT IT SHOWS.
select pg_temp.be('nobody');
set local role anon;
select is((select array_agg(x order by x) from jsonb_object_keys(public.trip_by_link(pg_temp.c('one'))) x), array['agency','city','country_code','ends_on','passports_missing','services','starts_on'], 'a signed-out visitor receives exactly these fields');
select is((select array_agg(distinct x order by x) from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s, jsonb_object_keys(s) x), array['confirmed','flights','name','service','stays'], '...and of a service exactly these');
select is((select array_agg(distinct x order by x) from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].flights[*]') s, jsonb_object_keys(s) x), array['arrives_at','departs_at','destination','flight','origin'], '...of a flight exactly these');
select is((select array_agg(distinct x order by x) from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].stays[*]') s, jsonb_object_keys(s) x), array['check_in_on','check_out_on','city','country_code','hotel'], '...of a stay exactly these');
select is((select array_agg(x order by x) from jsonb_object_keys(public.trip_by_link(pg_temp.c('one')) -> 'agency') x), array['email','name','phone'], '...and of the agency exactly these');
select ok(public.trip_by_link(pg_temp.c('one'))::text !~ 'LEAK|98765|Buyer|8877665544', 'no name, passport, title, price or reference is anywhere in the answer');
select is(public.trip_by_link(pg_temp.c('one')) ->> 'city', 'Istanbul', 'it says where the trip goes');
select is((public.trip_by_link(pg_temp.c('one')) ->> 'passports_missing')::int, 1, 'one traveller of two still owes a passport, counted once over two services');
select is((select string_agg(f ->> 'flight', ' ') from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].flights[*]') f), 'MS737 MS738', 'two travellers on two flights read as two flights in order, and a removed one is gone');
select is((select string_agg(f ->> 'hotel', ' ') from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].stays[*]') f), 'Hagia View', 'a removed stay is gone');
select is((select string_agg((s ->> 'service') || ':' || (s ->> 'confirmed'), ' ') from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s), 'flight_ticket:true hotel:false', 'a cancelled service is not listed, and only a confirmed one says so');

-- THE ONLY DOOR.
select is(public.trip_by_link(repeat('0', 32)), null, 'a wrong code gives null');
select is(public.trip_by_link(upper(pg_temp.c('one')) || ' '), null, 'a changed code gives null');
select is(public.trip_by_link(null), null, 'no code gives null');
select throws_ok('select 1 from public.trip_links', '42501', null, 'a signed-out visitor cannot read the links');
select throws_ok('select 1 from public.bookings', '42501', null, '...nor the bookings');
select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('b')), '42501', null, '...nor make a link');
select throws_ok(format('select public.stop_trip_links(%L)', pg_temp.k('b')), '42501', null, '...nor stop one');
reset role;
select is((select string_agg(p.oid::regprocedure::text, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
             and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')), 'trip_by_link(text)', 'it is the one ORVION endpoint a signed-out visitor may call');
select is((select string_agg(p.oid::regprocedure::text, ' ' order by 1) from pg_proc p where p.pronamespace = 'app'::regnamespace
  and has_function_privilege('anon', p.oid, 'execute')), 'app.trip_by_link(text)', 'of everything in app, a signed-out visitor may run the trip link and nothing else');
select is((select count(*)::int from pg_class c where c.relnamespace in ('app'::regnamespace, 'public'::regnamespace, 'reporting'::regnamespace) and c.relkind in ('r','p','v','m','f')
  and has_table_privilege('anon', c.oid, 'select, insert, update, delete')), 0, 'and reads or writes no table or view of ORVION');
select is((select provolatile::text from pg_proc where oid = 'public.trip_by_link(text)'::regprocedure), 's', 'opening a trip writes nothing');

-- A SERVICE'S NAME: the built-in ones are translated by the page; the company's own word is shown as it wrote it.
create function pg_temp.names() returns text language sql as $$
  select string_agg((s ->> 'service') || ':' || coalesce(s ->> 'name', '-'), ' ') from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s $$;
select is(pg_temp.names(), 'flight_ticket:- hotel:-', 'a built-in service carries no name of its own');
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system) values
  ('24000000-0000-0000-0000-000000000001', 'service_type', 'hotel', 'Where you stay', 1, true, false),
  ('24000000-0000-0000-0000-000000000002', 'service_type', 'flight_ticket', 'Rival word', 1, true, false);
select is(pg_temp.names(), 'flight_ticket:- hotel:Where you stay', '...a renamed one carries the company''s word, never another company''s');

-- WHEN IT STOPS WORKING. Each change is made, read as a signed-out visitor, and undone by the raise, so each stands alone.
create function pg_temp.opens_after(p_change text) returns boolean language plpgsql as $$
declare v boolean;
begin
  if p_change <> '' then execute p_change; end if;
  set local role anon;
  v := public.trip_by_link((select code from codes where name = 'one')) is not null;
  raise exception using errcode = 'ZZ240', message = v::text;
exception when sqlstate 'ZZ240' then return sqlerrm::boolean;
end $$;
select ok(pg_temp.opens_after(''), 'the link works before any of these');
select ok(not pg_temp.opens_after('update public.trip_links set ends_at = now()'), 'an ended link gives null');
set local session_replication_role = replica;
select ok(not pg_temp.opens_after(format('update public.bookings set booking_status_code = ''cancelled'' where id = %L', pg_temp.k('b'))), 'a cancelled trip gives null');
select ok(not pg_temp.opens_after(format('update public.bookings set is_archived = true where id = %L', pg_temp.k('b'))), 'an archived trip gives null');
select ok(not pg_temp.opens_after($c$update public.tenants set status = 'disabled' where id = '24000000-0000-0000-0000-000000000001'$c$), 'a disabled company gives null');
select ok(not pg_temp.opens_after($c$insert into public.tenant_features (tenant_id, permission_id, is_enabled) select '24000000-0000-0000-0000-000000000001', id, false from public.permissions where key = 'SHARE_TRIP_LINK'$c$), 'a company that switches the feature off closes its links');
set local session_replication_role = origin;

-- A COLLEAGUE WHO CANNOT OPEN THE BOOKING. Two of these functions run above the row rules, and any member may call them.
insert into auth.users (id, email) values ('24000000-0000-0000-0000-0000000000a5','far@q240.test');
insert into public.branches (id, tenant_id, name, slug) values ('24000000-0000-0000-0000-0000000000aa','24000000-0000-0000-0000-000000000001','Aswan','q240-aswan');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24000000-0000-0000-0000-0000000000c5','24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-0000000000aa','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('24000000-0000-0000-0000-000000000015','24000000-0000-0000-0000-000000000001','Far','far@q240.test',true,'24000000-0000-0000-0000-0000000000a5');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000015','24000000-0000-0000-0000-0000000000aa','24000000-0000-0000-0000-0000000000c5',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select '24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000015', id, 'tenant' from public.roles where code = 'employee';
select pg_temp.be('far');
set local role authenticated;
select ok(app.has_permission('SHARE_TRIP_LINK') and not exists (select 1 from public.bookings where id = pg_temp.k('b')),
  'POSITIVE CONTROL: a colleague of another branch may share trips, and cannot open this one');
select throws_ok(format('select app.store_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'so the inner function makes no link to it');
select throws_ok(format('select app.end_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and stops none');
select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and the ordinary door makes none');
select throws_ok(format('select public.stop_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and stops none');
reset role;
select ok(pg_temp.opens_after(''), 'the link still opens after all of them');
select ok(not has_function_privilege('authenticated', 'app.booking_in_caller_scope(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'app.stop_trip_links_of_reassigned_booking()', 'execute')
  and not has_function_privilege('authenticated', 'app.stop_trip_links_of_switched_feature()', 'execute'), 'the check and the two triggers are no one''s to call');
-- app.booking_in_caller_scope repeats this rule. When this test fails, change the function with the rule, then the number here.
select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.bookings'::regclass and polname = 'scope_isolation'),
  'fed5ba973cd78811ac7ee74221bdb190', 'the bookings rule is the one the links repeat');
select is((select count(*)::int from pg_policy where polrelid = 'public.bookings'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a booking');

-- STOPPING, AND THE LIMITS OF A LINK.
select pg_temp.be('emp');
set local role authenticated;
insert into codes select 'two', public.create_trip_link(pg_temp.k('b'), pg_temp.today());
select isnt(pg_temp.c('two'), pg_temp.c('one'), 'a second link has its own code');
select throws_ok(format('select app.create_trip_link(%L, %L)', pg_temp.k('b'), pg_temp.today() - 1), '22023', 'the link must end between today and one year from today', 'a link cannot end yesterday');
select throws_ok(format('select app.create_trip_link(%L, %L)', pg_temp.k('b'), pg_temp.today() + 367), '22023', 'the link must end between today and one year from today', '...nor after more than a year');
insert into codes select 'past', public.create_trip_link(pg_temp.k('past'));
select is((select (ends_at at time zone 'Africa/Cairo')::date from public.trip_links where booking_id = pg_temp.k('past')), pg_temp.today() + 31, 'a trip with no day ahead gives a link of 30 days');
select pg_temp.be('fin');
select throws_ok(format('select app.stop_trip_links(%L)', pg_temp.k('b')), '42501', null, 'a member without the right cannot stop the links');
select pg_temp.be('riv');
select throws_ok(format('select app.stop_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'another company cannot stop them');
select throws_ok(format('select app.end_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...nor through the inner function');
-- A link in the wrong hands must be stoppable whatever the company has paid, as a member's access is (test 35).
reset role;
update public.subscriptions set subscription_status_code = 'expired' where tenant_id = '24000000-0000-0000-0000-000000000001';
select pg_temp.be('emp');
set local role authenticated;
select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('past')), '42501', null, 'a company whose subscription ended makes no link');
select lives_ok(format('select public.stop_trip_links(%L)', pg_temp.k('past')), '...but can still stop one');
select is((select count(*)::int from public.trip_links where booking_id = pg_temp.k('past') and stopped_at is null), 0, '...and it is stopped');
reset role;
update public.subscriptions set subscription_status_code = 'active' where tenant_id = '24000000-0000-0000-0000-000000000001';
set local role authenticated;
select pg_temp.be('emp');
select is(public.stop_trip_links(pg_temp.k('b')), 2, 'one press stops every link of the trip');
select is(public.stop_trip_links(pg_temp.k('b')), 0, 'a second press finds nothing to stop');
insert into k select 'over', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'Over',
  p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1');
reset role;
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.k('over');
set local role authenticated;
select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('over')), '22023', 'a cancelled booking cannot be shared', 'a cancelled trip gets no link');
reset role;
select ok(not pg_temp.opens_after(''), 'a stopped link gives null');
select is(pg_temp.trail(), 'trip_link_created trip_link_created trip_links_stopped', 'the history says who made and who stopped, once each');

-- THE LINK BELONGS TO ITS CUSTOMER.
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
values ('24000000-0000-0000-0000-0000000000d2','24000000-0000-0000-0000-000000000001','person','Second Buyer','24000000-0000-0000-0000-00000000000a');
create function pg_temp.live(p text) returns int language sql as $$
  select count(*)::int from public.trip_links where booking_id = pg_temp.k(p) and stopped_at is null and ends_at > now() $$;
create function pg_temp.stops(p text) returns text language sql as $$
  select coalesce(string_agg((payload ->> 'links') || ' ' || coalesce(payload ->> 'because', 'by hand'), ', ' order by seq), '') from public.events
  where event_type_code = 'trip_links_stopped' and entity_id = pg_temp.k(p) $$;
select pg_temp.be('emp');
set local role authenticated;
insert into k select n, app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => n,
  p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
  p_travel_start_date => pg_temp.today() + 10, p_travel_end_date => pg_temp.today() + 15) from unnest(array['moved','calm']) n;
insert into codes select 'moved' || n, public.create_trip_link(pg_temp.k('moved')) from generate_series(1, 2) n;
insert into codes select 'calm', public.create_trip_link(pg_temp.k('calm'));
reset role;
update public.bookings set customer_id = customer_id, title = 'Same customer' where id = pg_temp.k('moved');
select is(pg_temp.live('moved'), 2, 'a save that keeps the customer keeps the links');
update public.bookings set customer_id = '24000000-0000-0000-0000-0000000000d2' where id = pg_temp.k('moved');
select is(pg_temp.live('moved'), 0, 'a booking that passes to another customer stops every link the first one was given');
select is(public.trip_by_link(pg_temp.c('moved1')), null, '...and the first customer''s address is closed');
select is(pg_temp.stops('moved'), '2 customer_changed', '...with one record that says how many and why');
select is(pg_temp.live('calm'), 1, '...and no other booking''s link is touched');
set local role authenticated;
insert into codes select 'moved3', public.create_trip_link(pg_temp.k('moved'));
reset role;
select isnt(public.trip_by_link(pg_temp.c('moved3')), null, 'the new customer can be given a link of their own');

-- THE COMPANY'S SWITCH, OFF AND ON AGAIN.
create function pg_temp.switch(p boolean) returns void language sql as $$
  insert into public.tenant_features (tenant_id, permission_id, is_enabled)
  select '24000000-0000-0000-0000-000000000001', id, p from public.permissions where key = 'SHARE_TRIP_LINK'
  on conflict (tenant_id, permission_id) do update set is_enabled = excluded.is_enabled $$;
select pg_temp.switch(true);
select is(pg_temp.live('calm'), 1, 'writing "on" where it was on already stops nothing');
insert into public.tenant_features (tenant_id, permission_id, is_enabled)
select '24000000-0000-0000-0000-000000000001', id, false from public.permissions where key = 'CREATE_QUOTATION';
select is(pg_temp.live('calm'), 1, 'nor does switching another feature off');
select pg_temp.switch(false);
select is(pg_temp.stops('calm') || ' / ' || pg_temp.stops('moved'), '1 feature_switched / 2 customer_changed, 1 feature_switched', 'switching it off stops every link of the company, with one record for each booking');
-- Two real sessions, a link held open across both changes, are measured outside this file.
select throws_ok($$ insert into public.trip_links (tenant_id, booking_id, code_hash, ends_at)
select tenant_id, id, extensions.digest('late', 'sha256'), now() + interval '5 days' from public.bookings where id = pg_temp.k('calm') $$, '42501', 'the company has switched trip links off', 'while it is off no link is saved, whatever writes it');
-- Every write that relies on reading what another session has just saved refuses to run on an older picture. The refusals
-- themselves need transactions of their own, and are measured outside this file.
select is((select string_agg(p.proname, ' ' order by p.proname) from pg_proc p where p.pronamespace = 'app'::regnamespace and p.prosrc like '%app.refuse_older_picture()%'),
  'guard_trip_link_booking_state stop_trip_links_of_reassigned_booking stop_trip_links_of_switched_feature', 'saving a link, passing a booking on and switching the feature off are the three');
select pg_temp.switch(true);
select is(pg_temp.live('calm') + pg_temp.live('moved'), 0, 'switching it on again brings no old link back');
select is(public.trip_by_link(pg_temp.c('calm')), null, '...and the old address stays closed');
select pg_temp.be('emp');
set local role authenticated;
insert into codes select 'calm2', public.create_trip_link(pg_temp.k('calm'));
reset role;
select isnt(public.trip_by_link(pg_temp.c('calm2')), null, '...while a new link works');

-- THE NUMBER A MESSAGE GOES TO. Only one that is this customer's alone, and only for a person who may read the customer.
-- The same examples as apps/web/src/lib/whatsapp.test.ts: the app and the database must read a typed number the same way.
select is((select string_agg(v || ' = ' || coalesce(app.whatsapp_number(v), 'none'), '; ' order by n) from unnest(array[
    '+20 100 123 4567', '00201001234567', '01001234567', '010-0123-4567', '966501234567', '+44 7700 900123', '(+20) 100 123 4567',
    '', 'call the office', '0225551234', '12345', '+0100123456', '1234567890123456', chr(65279) || '+01001234567']) with ordinality t(v, n)) || '; ' || coalesce(app.whatsapp_number(null), 'none'),
  '+20 100 123 4567 = 201001234567; 00201001234567 = 201001234567; 01001234567 = 201001234567; 010-0123-4567 = 201001234567; 966501234567 = 966501234567; '
  || '+44 7700 900123 = 447700900123; (+20) 100 123 4567 = 201001234567;  = none; call the office = none; 0225551234 = none; 12345 = none; +0100123456 = none; 1234567890123456 = none; ' || chr(65279) || '+01001234567 = none; none',
  'a typed number is read as the app reads it');
create function pg_temp.contact(p_customer text, p_type text, p_value text, p_main boolean default false) returns void language sql as $$
  delete from public.customer_contact_methods where customer_id = ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid and contact_method_type_code = p_type and (p_value is null or is_primary = p_main);
  insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value, is_primary)
  select '24000000-0000-0000-0000-000000000001', ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid, p_type, p_value, p_main where p_value is not null $$;
create function pg_temp.phone(p_customer text, p_value text) returns void language sql as $$
  update public.customers set primary_phone = p_value where id = ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid $$;
create function pg_temp.number() returns text language sql as $$ select coalesce(public.booking_message_number(pg_temp.k('calm'), '24000000-0000-0000-0000-0000000000d1'), 'none') $$;
select pg_temp.phone('d1', '+201500000001'), pg_temp.phone('d2', '+201500000002');
-- Written as stored: the person signed in here is not the rival company's, and may not archive.
set local session_replication_role = replica;
insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone)
values ('24000000-0000-0000-0000-0000000000d8','24000000-0000-0000-0000-000000000002','person','Rival Twin','+201500000001');
set local session_replication_role = origin;
select is(pg_temp.number(), '201500000001', 'the main phone, though a rival company has the same number');
select is(coalesce(public.booking_message_number(pg_temp.k('calm'), '24000000-0000-0000-0000-0000000000d2'), 'none') || ' ' || coalesce(public.booking_message_number(pg_temp.k('calm'), null), 'none'), 'none none',
  '...and none for a message written for another customer, as when the booking has passed on meanwhile');
select pg_temp.contact('d1', 'whatsapp', '01500000002');
select is(pg_temp.number(), 'none', 'a WhatsApp number that is another customer''s main phone is not used, also typed in the local form');
select pg_temp.contact('d1', 'whatsapp', '+201500000003');
select is(pg_temp.number(), '201500000003', '...and a number of their own is');
select pg_temp.contact('d2', 'whatsapp', '+201500000003');
select is(pg_temp.number(), 'none', 'one WhatsApp number on two customers is not used');
set local session_replication_role = replica;
update public.customers set is_archived = true where id = '24000000-0000-0000-0000-0000000000d2';
set local session_replication_role = origin;
select is(pg_temp.number(), '201500000003', '...until the other one is archived');
set local session_replication_role = replica;
update public.customers set is_archived = false where id = '24000000-0000-0000-0000-0000000000d2';
set local session_replication_role = origin;
select pg_temp.contact('d1', 'whatsapp', '+201500000004', true);
select is(pg_temp.number(), '201500000004', 'the WhatsApp number marked primary is the one, whatever another number of theirs is to someone else');
select pg_temp.contact('d1', 'whatsapp', null);
select is(pg_temp.number(), '201500000001', 'without a WhatsApp number the main phone is the one');
select pg_temp.contact('d2', 'whatsapp', '+201500000001');
select is(pg_temp.number(), 'none', '...and another customer''s WhatsApp number takes it away');
select pg_temp.contact('d2', 'whatsapp', null), pg_temp.contact('d1', 'whatsapp', '+29022123'), pg_temp.phone('d2', '0029022123');
select is(pg_temp.number(), 'none', 'a short number typed with + here and 00 there is one number');
select pg_temp.phone('d2', '+290/22123');
select is(pg_temp.number(), 'none', '...and so is the same number with another sign between its digits');
select pg_temp.contact('d1', 'whatsapp', '+201501234567'), pg_temp.phone('d2', '+971501234567');
select is(pg_temp.number(), '201501234567', 'the same last nine digits in two countries are two numbers');
select pg_temp.contact('d1', 'whatsapp', '0225551234');
select is(pg_temp.number(), 'none', 'a WhatsApp contact that is no mobile number gives none');
select pg_temp.contact('d1', 'whatsapp', null);
select pg_temp.be('far');
set local role authenticated;
select is(pg_temp.number(), 'none', 'a colleague who cannot open the booking gets none');
reset role;
select pg_temp.be('emp');
set local role authenticated;
select is(pg_temp.number(), '201500000001', 'POSITIVE CONTROL: the booking''s owner gets the number');
reset role;
-- The customer moves to the branch Aswan; the booking stays with its owner in Cairo.
set local session_replication_role = replica;
update public.customers set branch_id = '24000000-0000-0000-0000-0000000000aa' where id = '24000000-0000-0000-0000-0000000000d1';
set local session_replication_role = origin;
set local role authenticated;
select is((select count(*) from public.bookings where id = pg_temp.k('calm')) || ' booking, ' || (select count(*) from public.customers where id = '24000000-0000-0000-0000-0000000000d1') || ' customer, number ' || pg_temp.number(),
  '1 booking, 0 customer, number none', 'once the customer is another branch''s, the owner of the booking gets none');
reset role;
select pg_temp.be('far');
set local role authenticated;
select is((select count(*) from public.bookings where id = pg_temp.k('calm')) || ' booking, ' || (select count(*) from public.customers where id = '24000000-0000-0000-0000-0000000000d1') || ' customer, number ' || pg_temp.number(),
  '0 booking, 1 customer, number none', '...and so does a colleague of that branch, who opens the customer but not the booking');
reset role;
-- app.booking_message_number repeats this rule. When this test fails, change the function with the rule, then the number here.
select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.customers'::regclass and polname = 'tenant_isolation'),
  '852ee34391d719a83686742a0b1aa830', 'the customers rule is the one the number repeats');
select is((select count(*)::int from pg_policy where polrelid = 'public.customers'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a customer');
select ok(not has_function_privilege('anon', 'public.booking_message_number(uuid, uuid)', 'execute') and not has_function_privilege('anon', 'app.booking_message_number(uuid, uuid)', 'execute')
  and not has_function_privilege('authenticated', 'app.whatsapp_number(text)', 'execute'), 'a signed-out visitor may not ask, and the reading itself is no one''s to call');

select * from finish();
rollback;
