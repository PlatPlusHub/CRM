-- Hajj and Umrah season places: what the company has, what its bookings use, what is left (20261227200000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company with two branches, Cairo and Aswan. `boss` is its CEO and may write the numbers; `emp` is an
-- employee of Cairo who may only read them, and who cannot open an Aswan booking; `fin` is a finance manager. A rival
-- company has one owner, `riv`, and one Umrah pilgrim of its own. The season runs from day 10 to day 40 after today.
create extension if not exists pgtap with schema extensions;

begin;
select plan(51);

insert into auth.users (id, email) values ('24300000-0000-0000-0000-0000000000a1','boss@q243.test'), ('24300000-0000-0000-0000-0000000000a2','emp@q243.test'), ('24300000-0000-0000-0000-0000000000a4','riv@q243.test'), ('24300000-0000-0000-0000-0000000000a5','fin@q243.test');
insert into public.tenants (id, name, slug, status) values
  ('24300000-0000-0000-0000-000000000001','Q243 Travel','q243-travel','active'), ('24300000-0000-0000-0000-000000000002','Q243 Rival','q243-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24300000-0000-0000-0000-000000000001'::uuid,'24300000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('24300000-0000-0000-0000-00000000000a','24300000-0000-0000-0000-000000000001','Cairo','q243-cairo'), ('24300000-0000-0000-0000-00000000000b','24300000-0000-0000-0000-000000000002','Rival','q243-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24300000-0000-0000-0000-0000000000c1','24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-00000000000a','sales','Sales'), ('24300000-0000-0000-0000-0000000000c2','24300000-0000-0000-0000-000000000002','24300000-0000-0000-0000-00000000000b','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('24300000-0000-0000-0000-000000000011','24300000-0000-0000-0000-000000000001','Boss','boss@q243.test',true,'24300000-0000-0000-0000-0000000000a1'),
  ('24300000-0000-0000-0000-000000000012','24300000-0000-0000-0000-000000000001','Emp','emp@q243.test',true,'24300000-0000-0000-0000-0000000000a2'),
  ('24300000-0000-0000-0000-000000000014','24300000-0000-0000-0000-000000000002','Riv','riv@q243.test',true,'24300000-0000-0000-0000-0000000000a4'),
  ('24300000-0000-0000-0000-000000000015','24300000-0000-0000-0000-000000000001','Fin','fin@q243.test',true,'24300000-0000-0000-0000-0000000000a5');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when '24300000-0000-0000-0000-000000000001' then '24300000-0000-0000-0000-00000000000a'::uuid else '24300000-0000-0000-0000-00000000000b' end,
       case tenant_id when '24300000-0000-0000-0000-000000000001' then '24300000-0000-0000-0000-0000000000c1'::uuid else '24300000-0000-0000-0000-0000000000c2' end, true
from public.users where tenant_id in ('24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-000000000002');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
where u.tenant_id in ('24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-000000000002');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('24300000-0000-0000-0000-0000000000d1','24300000-0000-0000-0000-000000000001','person','Buyer','24300000-0000-0000-0000-00000000000a'), ('24300000-0000-0000-0000-0000000000d2','24300000-0000-0000-0000-000000000002','person','Rival Buyer','24300000-0000-0000-0000-00000000000b');
insert into public.branches (id, tenant_id, name, slug) values ('24300000-0000-0000-0000-0000000000aa','24300000-0000-0000-0000-000000000001','Aswan','q243-aswan');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24300000-0000-0000-0000-0000000000c3','24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-0000000000aa','sales','Sales');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('24300000-0000-0000-0000-0000000000d3','24300000-0000-0000-0000-000000000001','person','Buyer in Aswan','24300000-0000-0000-0000-0000000000aa');
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
select ('24300000-0000-0000-0000-0000000000' || c)::uuid, '24300000-0000-0000-0000-000000000001', '24300000-0000-0000-0000-0000000000d1', c, 'Pilgrim', c || ' Pilgrim', 'adult'
from unnest(array['71','72']) c;

create temp table day0 as select (now() at time zone 'Africa/Cairo')::date as d;
grant select on day0 to authenticated;
-- One booking n that leaves so many days from today, with one service and so many named pilgrims of one category.
create function pg_temp.trip(n int, p_days int, p_service text, p_item_status text, p_pilgrims int, p_category text,
  p_booking_status text default 'confirmed', p_aswan boolean default false, p_rival boolean default false)
returns void language plpgsql as $$
declare
  t uuid := case when p_rival then '24300000-0000-0000-0000-000000000002' else '24300000-0000-0000-0000-000000000001' end;
  br uuid := case when p_rival then '24300000-0000-0000-0000-00000000000b' when p_aswan then '24300000-0000-0000-0000-0000000000aa' else '24300000-0000-0000-0000-00000000000a' end;
  de uuid := case when p_rival then '24300000-0000-0000-0000-0000000000c2' when p_aswan then '24300000-0000-0000-0000-0000000000c3' else '24300000-0000-0000-0000-0000000000c1' end;
  cu uuid := case when p_rival then '24300000-0000-0000-0000-0000000000d2' when p_aswan then '24300000-0000-0000-0000-0000000000d3' else '24300000-0000-0000-0000-0000000000d1' end;
  ow uuid := case when p_rival then '24300000-0000-0000-0000-000000000014' else '24300000-0000-0000-0000-000000000011' end;
  bk uuid := ('24300000-0000-0000-0000-0000000e' || lpad(n::text, 4, '0'))::uuid;
  it uuid := ('24300000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid;
  who text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  perform set_config('request.jwt.claims', '', true);
  insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, owner_branch_id,
    owner_department_id, booking_status_code, title, booking_reference, travel_start_date)
  values (bk, t, br, de, cu, ow, br, de, 'confirmed', 'Trip ' || n, 'Q243-' || n, (select d from day0) + p_days);
  insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, owner_user_id,
    owner_branch_id, owner_department_id, currency_code) values (it, t, bk, p_service, case when p_item_status in ('draft', 'pending') then p_item_status else 'confirmed' end, ow, br, de, 'EGP');
  insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
  select ('24300000-0000-0000-0001-' || lpad(n::text, 6, '0') || lpad(i::text, 6, '0'))::uuid, t, cu, 'P' || i, 'Trip' || n, 'P' || i || ' Trip' || n, 'adult' from generate_series(1, p_pilgrims) i;
  insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) select t, it, id from public.passengers where family_name = 'Trip' || n;
  insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
  select t, it, id, p_category from public.passengers where family_name = 'Trip' || n;
  -- Pilgrims are named while the service is open; the end comes after, as it does in the office.
  update public.booking_items set base_status_code = p_item_status where id = it and base_status_code <> p_item_status;
  update public.bookings set booking_status_code = p_booking_status where id = bk and booking_status_code <> p_booking_status;
  perform set_config('request.jwt.claims', who, true);
end $$;
-- One fixture statement with nobody signed in.
create function pg_temp.sys(p text) returns void language plpgsql as $$
declare who text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  perform set_config('request.jwt.claims', '', true);
  execute p;
  perform set_config('request.jwt.claims', who, true);
end $$;
create function pg_temp.item(n int) returns uuid language sql as $$
  select ('24300000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid $$;
-- The board as one line per number: service, category, places, then confirmed / arranging / unnamed / undated.
create function pg_temp.board() returns text language sql as $$
  select coalesce(string_agg(service_type_code || ' ' || coalesce(program_category_code, 'all') || ' ' || places || ': '
    || confirmed || '/' || arranging || '/' || unnamed || '/' || undated, ', '
    order by service_type_code, program_category_code nulls first), '') from public.pilgrimage_season_board() $$;
-- What one statement does as the person signed in: done, no row, or the error it got.
create function pg_temp.try(p text) returns text language plpgsql as $$
declare n bigint;
begin
  execute p; get diagnostics n = row_count;
  return case when n = 0 then 'no row' else 'done' end;
exception when others then return sqlstate;
end $$;
create function pg_temp.add(p_service text, p_category text, p_places text, p_season text default 'Q243',
  p_from int default 10, p_to int default 40, p_source text default 'letter 7') returns text language sql as $$
  select pg_temp.try(format('insert into public.pilgrimage_season_places (tenant_id, service_type_code,
    program_category_code, season_label, departs_from, departs_to, places, source_reference)
    values (%L,%L,%L,%L,%L,%L,%s,%L)', '24300000-0000-0000-0000-000000000001', p_service, p_category, p_season,
    (select d from day0) + p_from, (select d from day0) + p_to, p_places, p_source)) $$;
create function pg_temp.sign_in(p text, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '24300000-0000-0000-0000-0000000000' || p, 'aal', p_aal)::text, true) $$;

-- SHAPE AND DOORS.
select ok((select relrowsecurity from pg_class where oid = 'public.pilgrimage_season_places'::regclass),
  'row level security is on');
select is((select string_agg(p, ',' order by p) from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p
  where has_table_privilege('authenticated', 'public.pilgrimage_season_places', p)), 'INSERT,SELECT',
  'a signed-in person may read and add, and has no table-wide update and no delete');
select is((select string_agg(attname::text, ',') from pg_attribute where attrelid = 'public.pilgrimage_season_places'::regclass
  and attnum > 0 and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')), 'is_active',
  'the only thing that may change afterwards is the switch');
select ok(not has_table_privilege('anon', 'public.pilgrimage_season_places', 'SELECT')
  and not has_function_privilege('anon', 'public.pilgrimage_season_board()', 'EXECUTE')
  and not has_function_privilege('anon', 'app.pilgrimage_season_board()', 'EXECUTE'), 'a signed-out visitor reaches none of it');

-- WRITING THE NUMBERS.
set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.board(), '', 'before anyone types a number, the board is empty');
select is(pg_temp.add('umrah', null, '5'), 'done', 'the CEO adds the Umrah places for every category');
select is(pg_temp.add('umrah', 'economy', '2'), 'done', 'and the economy share of them');
select is(pg_temp.add('hajj', null, '9'), 'done', 'and the Hajj places');
select is(pg_temp.add('umrah', null, '7'), '23505', 'a second number for the same service, category and season is refused');
select is(pg_temp.add('umrah', null, '7', ' q243 '), '23505', 'also when the season is typed with other letters or spaces');
select is(pg_temp.add('umrah', 'vip', '0'), '23514', 'zero places is refused');
select is(pg_temp.add('umrah', 'vip', '100000'), '23514', 'an impossible number is refused');
select is(pg_temp.add('umrah', 'vip', '4', 'Q243', 40, 10), '23514', 'a season that ends before it starts is refused');
select is(pg_temp.add('umrah', 'vip', '4', 'Q243', 10, 40, '  '), '23514', 'a number without its source is refused');
select is(pg_temp.add('umrah', 'vip', '4', ' '), '23514', 'a number without its season is refused');
select is(pg_temp.add('hotel', null, '4'), '23514', 'only Hajj and Umrah have season places');
select isnt(pg_temp.add('umrah', 'gold', '4'), 'done', 'a category that is not on the list is refused');
select is((select count(*)::int from public.pilgrimage_season_places where created_by = '24300000-0000-0000-0000-000000000011'), 3,
  'each number keeps who typed it');
select is(pg_temp.try('update public.pilgrimage_season_places set places = 50'), '42501', 'a number is never typed over');
select is(pg_temp.try('delete from public.pilgrimage_season_places'), '42501', 'and never deleted');
select pg_temp.sign_in('a2');
select is(pg_temp.add('umrah', 'vip', '4'), '42501', 'an employee cannot add a number');
select is(pg_temp.try('update public.pilgrimage_season_places set is_active = false'), 'no row',
  'and cannot switch one off');
select pg_temp.sign_in('a4');
select is(pg_temp.add('umrah', 'vip', '4'), '42501', 'another company cannot add a number here');
select is(pg_temp.try('update public.pilgrimage_season_places set is_active = false'), 'no row',
  'and cannot switch one off');
select is((select count(*)::int from public.pilgrimage_season_places), 0, 'and cannot see one');

-- WHAT COUNTS. Each step adds one trip and names what it moves.
select pg_temp.sign_in('a2');
select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 0/0/0/0, umrah economy 2: 0/0/0/0',
  'an employee reads the board, and nothing is used yet');
reset role;
select pg_temp.trip(1, 20, 'umrah', 'confirmed', 2, 'economy');
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 2/0/0/0, umrah economy 2: 2/0/0/0',
  'two pilgrims on a confirmed Umrah use two places, in both Umrah numbers');
reset role;
select pg_temp.trip(2, 25, 'umrah', 'pending', 1, 'premium', p_aswan => true);
set local role authenticated;
select is((select count(*)::int from public.bookings where booking_reference = 'Q243-2'), 0,
  'POSITIVE CONTROL: the Cairo employee cannot open the Aswan booking');
select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 2/1/0/0, umrah economy 2: 2/0/0/0',
  'but its pilgrim is counted as being arranged, only in the number that covers premium');
reset role;
select pg_temp.trip(3, 10, 'umrah', 'in_progress', 1, 'economy');
select pg_temp.trip(4, 40, 'umrah', 'no_show', 1, 'economy');
select pg_temp.trip(5, 9, 'umrah', 'confirmed', 1, 'economy');
select pg_temp.trip(6, 41, 'umrah', 'confirmed', 1, 'economy');
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 4/1/0/0, umrah economy 2: 4/0/0/0',
  'the first and the last day belong to the season, the day before and the day after do not; more than the places is shown, not blocked');
reset role;
select pg_temp.trip(7, 20, 'umrah', 'cancelled', 1, 'economy');
select pg_temp.trip(8, 20, 'umrah', 'confirmed', 1, 'economy', 'cancelled');
select pg_temp.trip(9, 20, 'umrah', 'confirmed', 1, 'economy', 'void');
select pg_temp.trip(10, 20, 'umrah', 'confirmed', 1, 'economy', 'refunded');
select pg_temp.trip(11, 20, 'umrah', 'confirmed', 1, 'economy');
select pg_temp.sys($q$update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where booking_reference = 'Q243-11'$q$);
select pg_temp.trip(12, 20, 'umrah', 'confirmed', 3, 'economy', p_rival => true);
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 4/1/0/0, umrah economy 2: 4/0/0/0',
  'a cancelled service, a cancelled, void, refunded or archived booking and another company use no place');
reset role;
select pg_temp.trip(13, 20, 'hajj', 'draft', 1, 'vip');
select pg_temp.trip(14, 20, 'umrah', 'confirmed', 0, 'economy');
select pg_temp.trip(15, null, 'umrah', 'confirmed', 2, 'economy');
select pg_temp.trip(16, 20, 'hotel', 'confirmed', 0, 'economy');
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 4/1/1/1, umrah economy 2: 4/0/1/1',
  'Hajj is counted apart; a service with no pilgrim and a trip with no date are named, never guessed');
reset role;
select pg_temp.sys($q$insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select '24300000-0000-0000-0000-000000000001', pg_temp.item(14), id from public.passengers where family_name = 'Pilgrim' and tenant_id = '24300000-0000-0000-0000-000000000001'$q$);
select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
select '24300000-0000-0000-0000-000000000001', pg_temp.item(14), p::uuid, 'economy' from unnest(array['24300000-0000-0000-0000-000000000071','24300000-0000-0000-0000-000000000071','24300000-0000-0000-0000-000000000072']) p$q$);
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 6/1/0/1, umrah economy 2: 6/0/0/1',
  'one traveller written twice on one service is one place');
reset role;
select pg_temp.sys($q$update public.booking_item_pilgrimages set is_active = false, removed_at = now(), removed_by = '24300000-0000-0000-0000-000000000011'
 where booking_item_id = pg_temp.item(14)$q$);
select pg_temp.sys($q$update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.item(1)$q$);
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 4/1/0/1, umrah economy 2: 2/0/1/1',
  'without their programme the two travellers still use two places, and only their category is not known');
reset role;
select pg_temp.sys($q$delete from public.booking_item_passengers where booking_item_id = pg_temp.item(14)$q$);
set local role authenticated;
select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 2/1/1/1, umrah economy 2: 2/0/1/1',
  'removing the travellers or cancelling the service gives the places back');

-- WHO IS A PERSON. The numbers of the season after are read alone: one trip, four ways.
reset role;
select pg_temp.trip(20, 60, 'umrah', 'confirmed', 0, null);
set local role authenticated;
select pg_temp.sign_in('a1');
select is(pg_temp.add('umrah', null, '30', 'Next', 50, 70) || pg_temp.add('umrah', 'economy', '20', 'Next', 50, 70) || pg_temp.add('umrah', 'vip', '10', 'Next', 50, 70), 'donedonedone', 'three numbers for the season after');
create function pg_temp.next() returns text language sql as $$
  select string_agg(coalesce(program_category_code, 'all') || ' ' || confirmed || '/' || unnamed, ', ' order by program_category_code nulls first)
  from public.pilgrimage_season_board() where season_label = 'Next' $$;
reset role;
select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code)
select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), 'economy' from generate_series(1, 2)$q$);
set local role authenticated;
select is(pg_temp.next(), 'all 0/1, economy 0/1, vip 0/1', 'a programme that names nobody is not a person: the service still waits for names');
reset role;
select pg_temp.sys($q$insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), id from public.passengers where family_name = 'Pilgrim'$q$);
set local role authenticated;
select is(pg_temp.next(), 'all 2/0, economy 2/0, vip 0/0', 'two travellers on the list are two places, in the category written for the whole service');
reset role;
select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), '24300000-0000-0000-0000-000000000071', c from unnest(array['economy','vip']) c$q$);
set local role authenticated;
select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', 'one written in two categories is one person, counted in neither and named as open');
-- ONE TRAVELLER REPLACED BY ANOTHER on the list, as the correction after issue does it: their programme stays behind.
reset role;
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
values ('24300000-0000-0000-0000-000000000073', '24300000-0000-0000-0000-000000000001', '24300000-0000-0000-0000-0000000000d1', '73', 'Later', '73 Later', 'adult');
select pg_temp.sys($q$insert into public.booking_item_pilgrimages (id, tenant_id, booking_item_id, passenger_id, program_category_code)
values ('24300000-0000-0000-0000-0000000000f2', '24300000-0000-0000-0000-000000000001', pg_temp.item(20), '24300000-0000-0000-0000-000000000072', 'economy')$q$);
select pg_temp.sys($q$update public.booking_item_passengers set passenger_id = '24300000-0000-0000-0000-000000000073'
 where booking_item_id = pg_temp.item(20) and passenger_id = '24300000-0000-0000-0000-000000000072'$q$);
set local role authenticated;
select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', 'the one who came instead takes the place, and the one who left takes none');
select is(pg_temp.try($q$update public.booking_item_pilgrimages set program_name = 'x' where id = '24300000-0000-0000-0000-0000000000f2'$q$), '23514', 'the programme left behind cannot be changed');
select is(pg_temp.try($q$update public.booking_item_pilgrimages set is_active = false where id = '24300000-0000-0000-0000-0000000000f2'$q$), 'done', '...but it can be removed');
select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', '...and that changes no place');
reset role;
select pg_temp.sys($q$update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.item(20)$q$);
set local role authenticated;
update public.pilgrimage_season_places set is_active = false where season_label = 'Next';

-- WHO MAY READ IT.
select pg_temp.sign_in('a4');
select is(pg_temp.board(), '', 'another company sees no number of ours');
select pg_temp.sign_in('ff');
select is(pg_temp.try('select * from public.pilgrimage_season_board()'), 'P0001', 'a stranger with a login and no company is refused');
reset role;
delete from public.role_permissions rp using public.roles r, public.permissions p
 where rp.role_id = r.id and rp.permission_id = p.id and r.code = 'employee' and p.key = 'CREATE_QUOTATION';
set local role authenticated;
select pg_temp.sign_in('a2');
select is(pg_temp.try('select * from public.pilgrimage_season_board()'), '42501',
  'without the permission to quote a trip, the board is refused');

-- SWITCHING ONE OFF.
select pg_temp.sign_in('a1');
select is(pg_temp.try($q$update public.pilgrimage_season_places set is_active = false
  where service_type_code = 'umrah' and program_category_code is null$q$), 'done', 'the CEO switches a wrong number off');
select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah economy 2: 2/0/1/1', 'and it leaves the board');
select is(pg_temp.add('umrah', null, '7'), 'done', 'so the right one can be added');
select is(pg_temp.try($q$update public.pilgrimage_season_places set is_active = true
  where service_type_code = 'umrah' and program_category_code is null and places = 5$q$), '23505',
  'and the wrong one cannot come back beside it');
select is((select count(*)::int from public.pilgrimage_season_places where places = 5 and not is_active), 1,
  'the wrong number stays on record');

select * from finish();
rollback;
