-- pgTAP: typed service details hold at the door (SPEC-357, G7).
--
-- FOUND: a booking item carried only its service type, statuses, money and owners. Operations had no place for the
-- facts of the service itself (flight segments and ticket numbers, hotel stays, visa applications, transfers,
-- insurance policies, pilgrimage programmes), so they lived in free text or outside the system.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- G7: six detail tables hang on a booking item. A detail fits the item's service type; it is written only while the
-- item and its booking are open; a named passenger must be on the item's manifest; formats and dates are checked;
-- removal is soft, stamped and final; there is no delete; a session writer holds CREATE_BOOKING_ITEM; another branch
-- and a rival tenant neither see nor write; the integrity rules bind a session-less seed too.
--
-- The trust-boundary refusals (42501) are throws_ok on the exact error code. pg_temp.try_exec keeps a missing table or column a failed check instead of an aborted run, so the red run reports
-- every check.
create extension if not exists pgtap with schema extensions;

begin;
select plan(53);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;
create function pg_temp.try_exec(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return 'ok';
exception when others then
  return 'ERROR ' || sqlstate;
end $$;
create function pg_temp.try_text(p_sql text) returns text language plpgsql as $$
declare v text;
begin
  execute p_sql into v;
  return coalesce(v, '<null>');
exception when others then
  return 'ERROR ' || sqlstate || ': ' || sqlerrm;
end $$;
grant execute on function pg_temp.as_user(uuid), pg_temp.try_exec(text), pg_temp.try_text(text) to authenticated;

insert into auth.users (id, email) values
  ('c2110000-0000-0000-0000-0000000000a1','empa211@example.com'),
  ('c2110000-0000-0000-0000-0000000000a2','denied211@example.com'),
  ('c2110000-0000-0000-0000-0000000000a3','empb211@example.com'),
  ('c2110000-0000-0000-0000-0000000000b1','rival211@example.com');
insert into public.tenants (id, name, slug, status) values
  ('c2110000-0000-0000-0000-000000000001','Service Travel','service-travel-211','active'),
  ('c2110000-0000-0000-0000-000000000002','Rival Travel','rival-travel-211','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-000000000001','Aswan','aswan-211'),
  ('c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-000000000001','Luxor','luxor-211'),
  ('c2110000-0000-0000-0000-00000000000c','c2110000-0000-0000-0000-000000000002','Dahab','dahab-211');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2110000-0000-0000-0000-0000000000c2','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000b','sales','Luxor Sales'),
  ('c2110000-0000-0000-0000-0000000000c3','c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-00000000000c','sales','Dahab Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-000000000001','Staff A','empa211@example.com',true,'c2110000-0000-0000-0000-0000000000a1'),
  ('c2110000-0000-0000-0000-000000000012','c2110000-0000-0000-0000-000000000001','Denied A','denied211@example.com',true,'c2110000-0000-0000-0000-0000000000a2'),
  ('c2110000-0000-0000-0000-000000000013','c2110000-0000-0000-0000-000000000001','Staff B','empb211@example.com',true,'c2110000-0000-0000-0000-0000000000a3'),
  ('c2110000-0000-0000-0000-000000000021','c2110000-0000-0000-0000-000000000002','Rival','rival211@example.com',true,'c2110000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1',true),
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000012','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1',true),
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000013','c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-0000000000c2',true),
  ('c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-000000000021','c2110000-0000-0000-0000-00000000000c','c2110000-0000-0000-0000-0000000000c3',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.tid, v.uid, r.id, v.scope, v.bid, v.did
from (values
  ('c2110000-0000-0000-0000-000000000001'::uuid,'c2110000-0000-0000-0000-000000000011'::uuid,'employee','department','c2110000-0000-0000-0000-00000000000a'::uuid,'c2110000-0000-0000-0000-0000000000c1'::uuid),
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000012','employee','department','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1'),
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000013','employee','department','c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-0000000000c2'),
  ('c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-000000000021','owner','tenant',null,null)
) as v(tid, uid, role_code, scope, bid, did)
join public.roles r on r.code = v.role_code;
-- Denied A sees what Staff A sees but carries a personal deny of the key, so the capability check proves the key.
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select 'c2110000-0000-0000-0000-000000000001', 'c2110000-0000-0000-0000-000000000012', p.id, 'deny', 'G7 fixture: no item key'
from public.permissions p where p.key = 'CREATE_BOOKING_ITEM';

insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000001','person','Traveller A','c2110000-0000-0000-0000-00000000000a');
-- e1 open booking in Aswan; e2 a booking archived after its item was added.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, owner_branch_id,
                             owner_department_id, booking_status_code, title, booking_reference) values
  ('c2110000-0000-0000-0000-0000000000e1','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','confirmed','Open trip','G7-211-OPEN'),
  ('c2110000-0000-0000-0000-0000000000e2','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','confirmed','Archived trip','G7-211-ARCH');
-- f1 flight, f2 hotel, f3 visa, f4 custom, f5 cancelled flight, f6 umrah, f7 flight on the archived booking.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, owner_user_id,
                                  owner_branch_id, owner_department_id, currency_code)
select v.id, 'c2110000-0000-0000-0000-000000000001', v.bk, v.st, 'confirmed', 'c2110000-0000-0000-0000-000000000011',
       'c2110000-0000-0000-0000-00000000000a', 'c2110000-0000-0000-0000-0000000000c1', 'EGP'
from (values
  ('c2110000-0000-0000-0000-0000000000f1'::uuid,'c2110000-0000-0000-0000-0000000000e1'::uuid,'flight_ticket'),
  ('c2110000-0000-0000-0000-0000000000f2','c2110000-0000-0000-0000-0000000000e1','hotel'),
  ('c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-0000000000e1','visa'),
  ('c2110000-0000-0000-0000-0000000000f4','c2110000-0000-0000-0000-0000000000e1','custom_service'),
  ('c2110000-0000-0000-0000-0000000000f5','c2110000-0000-0000-0000-0000000000e1','flight_ticket'),
  ('c2110000-0000-0000-0000-0000000000f6','c2110000-0000-0000-0000-0000000000e1','umrah'),
  ('c2110000-0000-0000-0000-0000000000f7','c2110000-0000-0000-0000-0000000000e2','flight_ticket')
) as v(id, bk, st);
update public.booking_items set base_status_code = 'cancelled' where id = 'c2110000-0000-0000-0000-0000000000f5';
update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'G7 fixture'
 where id = 'c2110000-0000-0000-0000-0000000000e2';
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
  ('c2110000-0000-0000-0000-00000000aa01','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Nour','Aswan','Nour Aswan','adult'),
  ('c2110000-0000-0000-0000-00000000aa02','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Omar','Aswan','Omar Aswan','adult'),
  ('c2110000-0000-0000-0000-00000000aa03','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Laila','Aswan','Laila Aswan','adult');
-- Nour and Laila are on the visa item's manifest; Omar is not.
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01'),
  ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa03');

-- =============================================================================================
-- Shape.
-- =============================================================================================
select is((select count(*)::int from pg_tables where schemaname = 'public' and tablename in
           ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
            'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')),
          6, 'the six service detail tables exist');
select is((select count(*)::int from public.catalog_types where
             (code, ownership_type) in (('cabin_class','system'),('board_basis','system'),
                                        ('visa_type','tenant_extendable_system'),
                                        ('transfer_vehicle_type','tenant_extendable_system'),
                                        ('pilgrimage_category','tenant_extendable_system')) and is_active),
          5, 'the five new dropdowns exist with their ownership');
select is((select count(*)::int from public.catalog_values where tenant_id is null and is_active and catalog_type_code in
           ('cabin_class','board_basis','visa_type','transfer_vehicle_type','pilgrimage_category')),
          26, 'the five dropdowns carry their 26 global values');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname like 'booking\_item\_%' and c.relrowsecurity and c.relname in
           ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
            'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')),
          6, 'row level security is on for all six');
select is(pg_temp.try_text($$ select count(*)::text from unnest(array['booking_item_flight_segments','booking_item_hotel_stays',
            'booking_item_visa_applications','booking_item_transfer_legs','booking_item_insurance_policies',
            'booking_item_pilgrimages']) t
           where has_table_privilege('authenticated', 'public.' || t, 'SELECT')
             and has_table_privilege('authenticated', 'public.' || t, 'INSERT')
             and has_table_privilege('authenticated', 'public.' || t, 'UPDATE') $$),
          '6', 'a member reads, adds and changes details on all six');
select is(pg_temp.try_text($$ select count(*)::text from unnest(array['booking_item_flight_segments','booking_item_hotel_stays',
            'booking_item_visa_applications','booking_item_transfer_legs','booking_item_insurance_policies',
            'booking_item_pilgrimages']) t
           where has_table_privilege('authenticated', 'public.' || t, 'DELETE')
              or has_table_privilege('anon', 'public.' || t, 'SELECT') $$),
          '0', 'no delete for a member and nothing for anon on any of the six');
select is((select count(*)::int from pg_trigger t join pg_class c on c.oid = t.tgrelid
            where not t.tgisinternal and c.relname in
           ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
            'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')
              and t.tgname in (c.relname || '_guard_change', c.relname || '_derive_created_by',
                               c.relname || '_enforce_subscription_write_gate')),
          18, 'each table carries the guard, the creator stamp and the subscription gate');
select is(pg_temp.try_text($$ select (p.prosecdef::text || ' ' || has_function_privilege('authenticated', p.oid, 'EXECUTE')::text)
                              from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                             where n.nspname = 'app' and p.proname = 'guard_service_detail_change' $$),
          'false false', 'the guard runs as the caller and nobody calls it directly');
select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name in
           ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
            'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')
             and (column_name ~ '(cost|price|amount|fare)')),
          0, 'no money column: cost and price stay on the item and its guards');

-- =============================================================================================
-- Session-less: the capability is exempt, integrity is not.
-- =============================================================================================
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','777','CAI','JED', now() + interval '30 days') $$),
          'ok', 'a session-less seed writes a flight segment');
select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','Nile Hotel', current_date + 30, current_date + 33) $$),
          'ERROR 23514', 'a session-less seed still cannot put a hotel stay on a flight item');
select is(pg_temp.try_exec($$ insert into public.catalog_values (tenant_id, catalog_type_code, code, label)
          values ('c2110000-0000-0000-0000-000000000001','visa_type','medical_211','Medical treatment') $$),
          'ok', 'an agency adds its own visa type');

-- =============================================================================================
-- Staff A, in the item's branch, holding the item key.
-- =============================================================================================
select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a1');
set local role authenticated;

select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (id, tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code,
             destination_airport_code, departs_at, arrives_at, cabin_class_code, booking_reference, ticket_number)
          values ('c2110000-0000-0000-0000-00000000bb01','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1',
                  2,'MS','778','JED','CAI', now() + interval '40 days', now() + interval '40 days 3 hours','economy','ABC123','077-1234567890') $$),
          'ok', 'staff record a flight segment with its ticket number');
select is(pg_temp.try_text($$ select created_by::text from public.booking_item_flight_segments where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'c2110000-0000-0000-0000-000000000011', 'the creator is stamped by the server');
select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays
            (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, room_type, room_count, board_basis_code, confirmation_number)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f2','Old Cataract','Aswan','EG',
                  current_date + 30, current_date + 33, 'Nile view', 2, 'half_board', 'HC-9921') $$),
          'ok', 'staff record a hotel stay');
select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
            (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, application_reference, submitted_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01',
                  'SA','tourist','APP-1', current_date) $$),
          'ok', 'staff record a visa application for a traveller on the manifest');
select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
            (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01','SA','tourist') $$),
          'ERROR 23505', 'one live visa application per traveller per item');
select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
            (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa02','SA','tourist') $$),
          'ERROR 23514', 'a visa for a traveller who is not on the item is refused');
select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
            (tenant_id, booking_item_id, destination_country_code, visa_type_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','SA','tourist') $$),
          'ERROR 23502', 'a visa application names its traveller');
select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
            (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa03','SA','medical_211') $$),
          'ok', 'an agency''s own visa type is accepted');
select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','Nile Hotel', current_date + 30, current_date + 33) $$),
          'ERROR 23514', 'a hotel stay on a flight item is refused');
select is(pg_temp.try_exec($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f4','Airport','Hotel', now() + interval '30 days') $$),
          'ERROR 23514', 'a custom service carries no typed detail');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','SV','300','CAI','JED', now() + interval '50 days') $$),
          'ok', 'an umrah package carries its flight');
select is(pg_temp.try_exec($$ insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code, program_name, permit_reference)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','standard','Umrah 10 nights','PRM-77') $$),
          'ok', 'an umrah package carries its programme');
select is(pg_temp.try_exec($$ insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','standard') $$),
          'ERROR 23514', 'a pilgrimage programme on a flight item is refused');
select is(pg_temp.try_exec($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Misr Insurance', current_date + 50, current_date + 60) $$),
          'ok', 'an umrah package carries its insurance');
select is(pg_temp.try_exec($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Misr Insurance', current_date + 60, current_date + 50) $$),
          'ERROR 23514', 'cover cannot end before it starts');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','cai','JED', now() + interval '30 days') $$),
          'ERROR 23514', 'an airport code is three capital letters');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','CAI', now() + interval '30 days') $$),
          'ERROR 23514', 'a flight does not land where it took off');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, arrives_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', now() + interval '29 days') $$),
          'ERROR 23514', 'a flight does not arrive before it departs');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, ticket_number)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', 'TKT-1') $$),
          'ERROR 23514', 'a ticket number has the airline prefix and ten digits');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, cabin_class_code)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', 'royal') $$),
          'ERROR 23514', 'a cabin class comes from its dropdown');
select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f2','Nile Hotel', current_date + 33, current_date + 33) $$),
          'ERROR 23514', 'a stay checks out after it checks in');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f5','MS','779','CAI','JED', now() + interval '30 days') $$),
          'ERROR 23514', 'a cancelled item takes no new detail');
select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
            (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f7','MS','779','CAI','JED', now() + interval '30 days') $$),
          'ERROR 23514', 'an item on an archived booking takes no new detail');
select is(pg_temp.try_exec($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at, is_active)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days', false) $$),
          'ERROR 23514', 'a detail is not born removed');

-- Changing a detail.
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set flight_number = '780'
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ok', 'staff correct a flight number');
select is(pg_temp.try_text($$ select updated_by::text || ' ' || (updated_at is not null)::text from public.booking_item_flight_segments
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'c2110000-0000-0000-0000-000000000011 true', 'the change is stamped by the server');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set booking_item_id = 'c2110000-0000-0000-0000-0000000000f6'
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ERROR 23514', 'a detail does not move to another item');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set created_at = now() - interval '9 days'
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ERROR 23514', 'the creation time does not change');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = false, flight_number = '781'
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ERROR 23514', 'removing a detail changes nothing else');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = false
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ok', 'staff remove a detail');
select is(pg_temp.try_text($$ select removed_by::text || ' ' || (removed_at is not null)::text from public.booking_item_flight_segments
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'c2110000-0000-0000-0000-000000000011 true', 'the removal is stamped by the server');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = true
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ERROR 23514', 'a removed detail does not come back');
select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set flight_number = '782'
                               where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
          'ERROR 23514', 'a removed detail is not edited');
select throws_ok($$ delete from public.booking_item_hotel_stays where booking_item_id = 'c2110000-0000-0000-0000-0000000000f2' $$,
          '42501', null, 'a detail is never deleted');
reset role;

-- =============================================================================================
-- Denied A: same branch, same view, no item key.
-- =============================================================================================
select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.try_text($$ select count(*)::text from public.booking_items where id = 'c2110000-0000-0000-0000-0000000000f6' $$),
          '1', 'POSITIVE CONTROL: Denied A sees the item, so the refusal below is the key');
select throws_ok($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days') $$,
          '42501', null, 'a member without CREATE_BOOKING_ITEM adds no detail');
select throws_ok($$ update public.booking_item_hotel_stays set room_count = 3 where booking_item_id = 'c2110000-0000-0000-0000-0000000000f2' $$,
          '42501', null, 'nor changes one');
reset role;

-- =============================================================================================
-- Staff B, the other branch.
-- =============================================================================================
select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a3');
set local role authenticated;
select is(pg_temp.try_text($$ select count(*)::text from public.booking_item_hotel_stays $$),
          '0', 'another branch reads none of these details');
select throws_ok($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days') $$,
          '42501', null, 'and writes no detail on another branch''s item');
reset role;

-- =============================================================================================
-- The rival tenant.
-- =============================================================================================
select pg_temp.as_user('c2110000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is(pg_temp.try_text($$ select (select count(*) from public.booking_item_flight_segments)
                                  + (select count(*) from public.booking_item_visa_applications)
                                  + (select count(*) from public.booking_item_pilgrimages) $$),
          '0', 'a rival tenant reads nothing');
select throws_ok($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
          values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Rival Insurance', current_date + 50, current_date + 60) $$,
          '42501', null, 'and writes nothing into another tenant');
reset role;

select * from finish();
rollback;
