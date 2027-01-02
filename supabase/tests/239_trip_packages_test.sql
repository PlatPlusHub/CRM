-- Trip packages: a price list the agency writes once and uses on many quotations (20261227160000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
--
-- THE FIXTURE. One company with a branch: `boss` is its CEO and may write packages, `emp` is an employee and may
-- only use them, `fin` is a finance manager. A rival company has one owner, `riv`. Economy Umrah has a price cap
-- of 20,000 EGP this season. now() is one value inside this one transaction, so a screen that was opened
-- earlier is written as a different time, not as an older save.
create extension if not exists pgtap with schema extensions;

begin;
select plan(76);

insert into auth.users (id, email) values ('23900000-0000-0000-0000-0000000000a1','boss@q239.test'), ('23900000-0000-0000-0000-0000000000a2','emp@q239.test'), ('23900000-0000-0000-0000-0000000000a4','riv@q239.test'), ('23900000-0000-0000-0000-0000000000a5','fin@q239.test');
insert into public.tenants (id, name, slug, status) values
  ('23900000-0000-0000-0000-000000000001','Q239 Travel','q239-travel','active'), ('23900000-0000-0000-0000-000000000002','Q239 Rival','q239-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23900000-0000-0000-0000-000000000001'::uuid,'23900000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('23900000-0000-0000-0000-00000000000a','23900000-0000-0000-0000-000000000001','Cairo','q239-cairo'), ('23900000-0000-0000-0000-00000000000b','23900000-0000-0000-0000-000000000002','Rival','q239-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('23900000-0000-0000-0000-0000000000c1','23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-00000000000a','sales','Sales'), ('23900000-0000-0000-0000-0000000000c2','23900000-0000-0000-0000-000000000002','23900000-0000-0000-0000-00000000000b','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('23900000-0000-0000-0000-000000000011','23900000-0000-0000-0000-000000000001','Boss','boss@q239.test',true,'23900000-0000-0000-0000-0000000000a1'),
  ('23900000-0000-0000-0000-000000000012','23900000-0000-0000-0000-000000000001','Emp','emp@q239.test',true,'23900000-0000-0000-0000-0000000000a2'),
  ('23900000-0000-0000-0000-000000000014','23900000-0000-0000-0000-000000000002','Riv','riv@q239.test',true,'23900000-0000-0000-0000-0000000000a4'),
  ('23900000-0000-0000-0000-000000000015','23900000-0000-0000-0000-000000000001','Fin','fin@q239.test',true,'23900000-0000-0000-0000-0000000000a5');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when '23900000-0000-0000-0000-000000000001' then '23900000-0000-0000-0000-00000000000a'::uuid else '23900000-0000-0000-0000-00000000000b' end,
       case tenant_id when '23900000-0000-0000-0000-000000000001' then '23900000-0000-0000-0000-0000000000c1'::uuid else '23900000-0000-0000-0000-0000000000c2' end, true
from public.users where tenant_id in ('23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-000000000002');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
where u.tenant_id in ('23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-000000000002');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('23900000-0000-0000-0000-0000000000d1','23900000-0000-0000-0000-000000000001','person','Buyer','23900000-0000-0000-0000-00000000000a'), ('23900000-0000-0000-0000-0000000000d2','23900000-0000-0000-0000-000000000002','person','Rival Buyer','23900000-0000-0000-0000-00000000000b');
insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code,
  season_label, valid_from, valid_to, cap_amount, source_reference)
select '23900000-0000-0000-0000-000000000001', 'umrah', 'economy', 'EGP', 'Q239', d - 30, d + 30, 20000, 'fixture'
from (select (now() at time zone 'Africa/Cairo')::date as d) x;

create temp table k (name text primary key, id uuid not null);
grant select, insert on k to authenticated;
create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
-- A new package named p with these lines, saved by whoever is signed in.
create function pg_temp.save(p text, p_lines jsonb, p_currency text default 'EGP') returns uuid language sql as $$
  select app.save_trip_package(null, p, 5, p_currency, true, p_lines) $$;
create function pg_temp.line(p_service text, p_price text) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('service_type_code', p_service, 'price_per_person', p_price)) $$;
-- What a screen that shows the package now would send back with it.
create function pg_temp.seen(p text) returns timestamptz language sql as $$ select updated_at from public.trip_packages where id = pg_temp.k(p) $$;
create function pg_temp.items(p text) returns text language sql as $$
  select coalesce(string_agg(service_type_code || ' ' || trim_scale(quantity) || ' x ' || trim_scale(unit_price)
    || coalesce(' ' || description, '') || coalesce(' [' || program_category_code || ']', ''), ', '
    order by service_type_code), '') from public.quotation_items where quotation_id = pg_temp.k(p) $$;
create function pg_temp.lines(p text) returns text language sql as $$
  select coalesce(string_agg(sort_order || ' ' || service_type_code || ' ' || trim_scale(price_per_person), ', '
    order by sort_order), '') from public.trip_package_lines where package_id = pg_temp.k(p) $$;

-- WRITING ONE.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
insert into k select 'umrah', app.save_trip_package(null, '  Umrah economy  ', 5, 'EGP', true, '[{"service_type_code":"umrah","program_category_code":"economy","description":" Umrah programme ","price_per_person":"15000"},
    {"service_type_code":"hotel","description":"Four nights near the Haram","price_per_person":2500.5},
    {"service_type_code":"visa","program_category_code":"","description":"  ","price_per_person":"0"}]'::jsonb);
select results_eq($$ select name, nights, currency_code, is_active, created_by from public.trip_packages where id = pg_temp.k('umrah') $$,
  $$ values ('Umrah economy'::text, 5, 'EGP'::text, true, '23900000-0000-0000-0000-000000000011'::uuid) $$,
  'the CEO saves a package: its name is trimmed and it names who made it');
select is(pg_temp.lines('umrah'), '1 umrah 15000, 2 hotel 2500.5, 3 visa 0', 'its lines keep their order and prices, a free line included');
select results_eq($$ select description, program_category_code from public.trip_package_lines where package_id = pg_temp.k('umrah') order by sort_order $$,
  $$ values ('Umrah programme'::text, 'economy'::text), ('Four nights near the Haram', null), (null, null) $$,
  'an empty description or category is stored as none');
select throws_ok($q$select app.save_trip_package(null, 'umrah ECONOMY', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '23505', $m$duplicate key value violates unique constraint "trip_packages_active_name_key"$m$, $w$a second press on Save, or a second package of the same name, is refused$w$);
select app.save_trip_package(null, 'Umrah economy', 5, 'EGP', false, pg_temp.line('hotel','10'), null);
select is((select count(*)::int from public.trip_packages where lower(name) = 'umrah economy'), 2, 'a retired one may keep the name of the active one');
-- THE HISTORY.
reset role;
select results_eq($$ select actor_user_id, previous_state, new_state, payload::text from public.events
  where event_type_code = 'trip_package_saved' and entity_id = pg_temp.k('umrah') $$,
  $$ values ('23900000-0000-0000-0000-000000000011'::uuid, null::text, 'active'::text, '{"lines": 3}'::text) $$,
  'one record says who saved it and how many lines it has, with no price and no name');
-- WHO MAY.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$permission denied: MANAGE_TENANT_SETTINGS$m$, $w$an employee may not write a package$w$);
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a5","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$permission denied: MANAGE_TENANT_SETTINGS$m$, $w$a finance manager may not write a package$w$);
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal1"}',true);
set local role authenticated;
select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$multi-factor authentication required for this role$m$, $w$the CEO without the second factor may not write a package$w$);
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
select is((select count(*)::int from public.trip_packages), 2, 'an employee reads the packages of the company');
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$insert into public.trip_packages (tenant_id, name, nights, currency_code) values ('23900000-0000-0000-0000-000000000001','X',1,'EGP')$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: insert$w$);
select throws_ok($q$update public.trip_packages set tenant_id = tenant_id$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: update$w$);
select throws_ok($q$delete from public.trip_packages$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: delete$w$);
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$insert into public.trip_package_lines (tenant_id, package_id, sort_order, service_type_code, price_per_person) select '23900000-0000-0000-0000-000000000001', pg_temp.k('umrah'), 9, 'hotel', 1$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: insert$w$);
select throws_ok($q$update public.trip_package_lines set tenant_id = tenant_id$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: update$w$);
select throws_ok($q$delete from public.trip_package_lines$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: delete$w$);
select is((select count(*)::int from unnest(array['app.save_trip_package(uuid,text,integer,text,boolean,jsonb,timestamptz)',
    'public.save_trip_package(uuid,text,integer,text,boolean,jsonb,timestamptz)', 'app.add_package_to_quotation(uuid,uuid,integer,integer,timestamptz)',
    'public.add_package_to_quotation(uuid,uuid,integer,integer,timestamptz)']) f where has_function_privilege('anon', f, 'execute')
    or not has_function_privilege('authenticated', f, 'execute')), 0, 'a signed-out visitor may call none of the four, a member all of them');
select is((select bool_or(prosecdef) from pg_proc where proname = 'add_package_to_quotation'), false, 'putting a package on a quotation runs with the caller''s own rights, so the row rules still decide which one');
-- WHAT IS TYPED.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.save_trip_package(null, '   ', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: a blank name$w$);
select throws_ok($q$select app.save_trip_package(null, null, 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: no name$w$);
select throws_ok($q$select app.save_trip_package(null, repeat('x',121), 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: a name of 121 characters$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', -1, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: minus one night$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 121, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: 121 nights$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', null, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: no nights$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', null, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package is either active or retired$m$, $w$refused: neither active nor retired$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'XXX', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$unknown currency$m$, $w$refused: an unknown currency$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, null, true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$unknown currency$m$, $w$refused: no currency$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, null, null)$q$, '22023', $m$the package lines must be a list$m$, $w$refused: no list of lines$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '{}'::jsonb, null)$q$, '22023', $m$the package lines must be a list$m$, $w$refused: an object for a list$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '[]'::jsonb, null)$q$, '22023', $m$a package has 1 to 30 lines$m$, $w$refused: no line$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, (select jsonb_agg(pg_temp.line('hotel','1') -> 0) from generate_series(1,31)), null)$q$, '22023', $m$a package has 1 to 30 lines$m$, $w$refused: 31 lines$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '[7]'::jsonb, null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a number for a line$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('','1'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a line without a service$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','-1'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price below zero$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','NaN'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price that is not a number$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','1.00001'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price of five decimals, never rounded in silence$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel',null), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a line without a price$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, jsonb_build_array(jsonb_build_object('service_type_code','hotel','price_per_person','1','description',repeat('x',501))), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a description of 501 characters$w$);
select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('no_such_service','1'), null)$q$, '23514', null, 'refused: a service that is not in the catalogue');
select is((select count(*)::int from public.trip_packages where name = 'Bad'), 0, 'and none of the refused ones left a package behind');
insert into k select 'big', app.save_trip_package(null, repeat('n',120), 120, 'USD', true, (select jsonb_agg(pg_temp.line('hotel','1') -> 0) from generate_series(1,30)));
insert into k select 'eight', app.save_trip_package(null, 'Eight lines', 3, 'EGP', true, (select jsonb_agg(pg_temp.line('hotel', n::text) -> 0 order by n) from generate_series(1,8) n));
select is((select count(*)::int from public.trip_package_lines where package_id = pg_temp.k('big')), 30, 'the largest package allowed is saved whole');
-- USING ONE.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
insert into k select 'q', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
select is(app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah')), 3, 'an employee puts the package on a draft for four travellers: three lines');
select is(pg_temp.items('q'), 'hotel 4 x 2500.5 Four nights near the Haram, umrah 4 x 15000 Umrah programme [economy], visa 4 x 0', 'each line is one price per person times the travellers');
select is((select trim_scale(total_amount)::text from public.quotations where id = pg_temp.k('q')), '70002', 'and the quotation total follows');
insert into k select 'qo', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
select app.add_package_to_quotation(pg_temp.k('qo'), pg_temp.k('eight'), 1, 0, pg_temp.seen('eight'));
select is((select string_agg(trim_scale(unit_price)::text, ',' order by created_at, id) from public.quotation_items where quotation_id = pg_temp.k('qo')),
  '1,2,3,4,5,6,7,8', 'eight lines added in one press are read back in the order of the package');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, 'P0001', $m$the quotation was changed since you opened it$m$, $w$a second press on the button adds nothing$w$);
select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 3, 'the lines are still three');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, null, pg_temp.seen('umrah'))$q$, 'P0001', $m$the quotation was changed since you opened it$m$, $w$a caller that does not say what it saw is refused$w$);
select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 1, 3, pg_temp.seen('umrah'));
select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 6, 'someone who saw the three lines may add the package again on purpose');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 0, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: 0 travellers$w$);
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 1000, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: 1000 travellers$w$);
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), null, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: null travellers$w$);
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 6, pg_temp.seen('umrah') - interval '1 minute')$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$a package whose prices changed after the screen was opened is not added$w$);
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 6, null)$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$nor by a caller that does not say which prices it saw$w$);
select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 6, 'and neither left a line');
-- WHAT STATE.
insert into k select 'usd', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'USD');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('usd'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '22023', $m$the package is priced in EGP and the quotation is in USD$m$, $w$a package never changes its currency by itself$w$);
insert into k values ('nothing', '23900000-0000-0000-0000-000000000099');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('nothing'), 4, 6, pg_temp.seen('nothing'))$q$, '42501', $m$the package is not in your tenant$m$, $w$no package chosen is refused$w$);
insert into k select 'sent', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
select app.add_package_to_quotation(pg_temp.k('sent'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'));
select app.advance_quotation(pg_temp.k('sent'), 'sent');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('sent'), pg_temp.k('umrah'), 4, 3, pg_temp.seen('umrah'))$q$, 'P0001', 'items can only be added to a draft quotation (status: sent)', 'a quotation the customer already has takes no package');
-- CHANGING ONE.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 6, 'EGP', true, pg_temp.line('umrah','19000') || pg_temp.line('hotel','3000'),
  (select updated_at from public.trip_packages where id = pg_temp.k('umrah')));
select is(pg_temp.lines('umrah'), '1 umrah 19000, 2 hotel 3000', 'a saved change replaces the lines');
select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q') and unit_price in (15000, 2500.5)), 4, 'the quotations that already used it keep the prices the customer was given');
select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 5, 'EGP', true, pg_temp.line('hotel','10'), now() - interval '1 minute')$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$a change from a screen opened earlier is refused$w$);
select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$and so is one that does not say what it saw$w$);
select is(pg_temp.lines('umrah'), '1 umrah 19000, 2 hotel 3000', 'neither changed a line');
-- ALL OR NOTHING. The first line is fine and the Umrah line has no category while a price cap is in force.
insert into k select 'mixed', pg_temp.save('Mixed', pg_temp.line('hotel','10') || pg_temp.line('umrah','10'));
insert into k select 'dear', pg_temp.save('Dear', jsonb_build_array(jsonb_build_object('service_type_code','umrah','program_category_code','economy','price_per_person','20001')));
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
insert into k select 'q2', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('mixed'), 4, 0, pg_temp.seen('mixed'))$q$, '23514', 'a umrah line needs a pilgrimage category: a price cap is set for this season', 'a package cannot go round the season''s category rule');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('dear'), 4, 0, pg_temp.seen('dear'))$q$, '23514', null, 'nor round the season''s price cap');
select is(pg_temp.items('q2'), '', 'and a refused package leaves no line at all, the good one included');
reset role;
select set_config('request.jwt.claims', '', true);
update public.catalog_values set is_active = false where code = 'insurance';
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select pg_temp.save('Old service', pg_temp.line('insurance','10'))$q$, '23514', null, 'a service the platform has switched off cannot enter a package');
-- RETIRING ONE.
select app.save_trip_package(pg_temp.k('mixed'), 'Mixed', 5, 'EGP', false, pg_temp.line('hotel','10'), (select updated_at from public.trip_packages where id = pg_temp.k('mixed')));
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('mixed'), 4, 0, pg_temp.seen('mixed'))$q$, 'P0001', 'the package is retired', 'a retired package cannot be used');
reset role;
select results_eq($$ select previous_state, new_state from public.events where event_type_code = 'trip_package_saved'
  and entity_id = pg_temp.k('mixed') order by seq $$, $$ values (null::text, 'active'::text), ('active', 'retired') $$, 'the history shows it was retired');
-- THE RIVAL COMPANY.
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
set local role authenticated;
select is((select count(*)::int from public.trip_packages) + (select count(*)::int from public.trip_package_lines), 0, 'the rival reads no package and no line');
select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Taken', 5, 'EGP', true, pg_temp.line('hotel','10'), now())$q$, '42501', $m$the package is not in your tenant$m$, $w$the rival cannot save over it$w$);
insert into k select 'rq', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d2', p_currency_code => 'EGP');
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('rq'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '42501', $m$the package is not in your tenant$m$, $w$the rival cannot use it on their own quotation$w$);
select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '42501', $m$quotation is not in your tenant$m$, $w$nor put anything on ours$w$);
select lives_ok($q$select pg_temp.save('Umrah economy', pg_temp.line('hotel','1'))$q$, 'two companies may use the same name');
reset role;
select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select is((select count(*)::int from public.trip_packages where tenant_id <> '23900000-0000-0000-0000-000000000001'), 0, 'and neither sees the other''s');
-- A COMPANY WHOSE SUBSCRIPTION ENDED.
reset role;
update public.subscriptions set subscription_status_code = 'expired' where tenant_id = '23900000-0000-0000-0000-000000000001';
set local role authenticated;
select throws_ok($q$select pg_temp.save('Too late', pg_temp.line('hotel','10'))$q$, '42501', null, 'a company whose subscription ended saves no package');

select * from finish();
rollback;
