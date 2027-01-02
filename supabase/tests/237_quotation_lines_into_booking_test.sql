-- The services of an accepted quotation come into its booking, once each (20261227140000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS CONCURRENCY OBSERVABILITY PRIVILEGE
-- CONCURRENCY here is a text tripwire (the booking row is locked) plus the unique key; two real sessions
-- pressing at once are measured outside this file.
--
-- THE FIXTURE. One company with a branch. `emp` is an employee; `den` is an employee with an explicit DENY
-- on CREATE_BOOKING_ITEM. A rival company holds its own quotation, line and booking.
create extension if not exists pgtap with schema extensions;

begin;
select plan(60);

insert into auth.users (id, email) values ('23700000-0000-0000-0000-0000000000a1','emp@q237.test'), ('23700000-0000-0000-0000-0000000000a2','den@q237.test');
insert into public.tenants (id, name, slug, status) values
  ('23700000-0000-0000-0000-000000000001','Q237 Travel','q237-travel','active'), ('23700000-0000-0000-0000-000000000002','Q237 Rival','q237-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23700000-0000-0000-0000-000000000001'::uuid,'23700000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values ('23700000-0000-0000-0000-00000000000a','23700000-0000-0000-0000-000000000001','Cairo','q237-cairo');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name)
values ('23700000-0000-0000-0000-0000000000c1','23700000-0000-0000-0000-000000000001','23700000-0000-0000-0000-00000000000a','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('23700000-0000-0000-0000-000000000011','23700000-0000-0000-0000-000000000001','Emp','emp@q237.test',true,'23700000-0000-0000-0000-0000000000a1'),
  ('23700000-0000-0000-0000-000000000021','23700000-0000-0000-0000-000000000001','Den','den@q237.test',true,'23700000-0000-0000-0000-0000000000a2');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select '23700000-0000-0000-0000-000000000001', u, '23700000-0000-0000-0000-00000000000a', '23700000-0000-0000-0000-0000000000c1', true from unnest(array['23700000-0000-0000-0000-000000000011'::uuid,'23700000-0000-0000-0000-000000000021']) u;
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select '23700000-0000-0000-0000-000000000001', u, r.id, 'tenant' from public.roles r, unnest(array['23700000-0000-0000-0000-000000000011'::uuid,'23700000-0000-0000-0000-000000000021']) u
where r.code = 'employee';
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select '23700000-0000-0000-0000-000000000001','23700000-0000-0000-0000-000000000021', p.id, 'deny', 'q237: may read bookings, may not add items'
from public.permissions p where p.key = 'CREATE_BOOKING_ITEM';
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
values ('23700000-0000-0000-0000-0000000000d1','23700000-0000-0000-0000-000000000001','person','Buyer','23700000-0000-0000-0000-00000000000a'), ('23700000-0000-0000-0000-0000000000d9','23700000-0000-0000-0000-000000000001','person','Other Buyer','23700000-0000-0000-0000-00000000000a');
insert into public.customers (id, tenant_id, customer_type_code, full_name)
values ('23700000-0000-0000-0000-0000000000e1','23700000-0000-0000-0000-000000000002','person','Rival Buyer');
insert into public.branches (id, tenant_id, name, slug) values ('23700000-0000-0000-0000-00000000000b','23700000-0000-0000-0000-000000000002','Rival','q237-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name)
values ('23700000-0000-0000-0000-0000000000c2','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-00000000000b','sales','Sales');
-- The rival's rows are finished history: an accepted quotation refuses new lines, so they are written as stored.
set local session_replication_role = replica;
insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code)
values ('23700000-0000-0000-0000-0000000000f9','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-0000000000e1','accepted','Q237-RIVAL','SAR');
insert into public.quotation_items (id, tenant_id, quotation_id, service_type_code, quantity, unit_price, total_amount, currency_code)
values ('23700000-0000-0000-0000-0000000000f8','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-0000000000f9','hotel',1,70,70,'SAR');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, quotation_id, title, booking_reference, booking_status_code)
values ('23700000-0000-0000-0000-0000000000f7','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-00000000000b','23700000-0000-0000-0000-0000000000c2','23700000-0000-0000-0000-0000000000e1','23700000-0000-0000-0000-0000000000f9','Rival trip','B237-RIVAL','draft');
set local session_replication_role = origin;

create temp table k (name text primary key, id uuid not null);
grant select, insert on k to authenticated;
create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
create function pg_temp.items(p text) returns bigint language sql as
  $$ select count(*) from public.booking_items where booking_id = pg_temp.k(p) $$;

select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;

-- An accepted SAR quotation of three lines and its booking; a second one, for a wrong line; a third with a
-- service that is switched off later; a booking with no quotation.
insert into k select 'q1', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'SAR');
insert into k select 'l1', app.add_quotation_item(pg_temp.k('q1'), 'hotel', 1000, 2, 'Four nights in Makkah');
insert into k select 'l2', app.add_quotation_item(pg_temp.k('q1'), 'flight_ticket', 500.50, 1);
insert into k select 'l3', app.add_quotation_item(pg_temp.k('q1'), 'visa', 200, 3);
insert into k select 'q2', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
insert into k select 'l4', app.add_quotation_item(pg_temp.k('q2'), 'hotel', 90, 1);
insert into k select 'q3', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
insert into k select 'l5', app.add_quotation_item(pg_temp.k('q3'), 'hotel', 40, 1);
insert into k select 'l6', app.add_quotation_item(pg_temp.k('q3'), 'insurance', 10, 1);
insert into k select 'q4', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
select app.add_quotation_item(pg_temp.k('q4'), 'hotel', n, 1) from generate_series(1, 8) n;
insert into k select 'q9', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d9', p_currency_code => 'EGP');
insert into k select 'l9', app.add_quotation_item(pg_temp.k('q9'), 'hotel', 70, 1);
insert into k select 'q5', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
insert into k select 'l7', app.add_quotation_item(pg_temp.k('q5'), 'hotel', 300, 1);
insert into k select 'l8', app.add_quotation_item(pg_temp.k('q5'), 'visa', 50, 1);
insert into k select 'q6', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
insert into k select 'l10', app.add_quotation_item(pg_temp.k('q6'), 'hotel', 80, 1);
select app.advance_quotation(pg_temp.k(q), s, 'q237') from unnest(array['q1','q2','q3','q4','q5','q6','q9']) q, unnest(array['sent','accepted']) s;
insert into k select 'b' || n, app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_quotation_id => pg_temp.k('q' || n), p_title => 'Trip ' || n,
  p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1')
from generate_series(1, 6) n;
insert into k select 'b0', app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_title => 'Trip 0', p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1');

-- THE PRESS.
select ok(current_user = 'authenticated' and app.has_permission('CREATE_BOOKING_ITEM')
          and app.has_permission('ENTER_SELLING_PRICE'),
  'the actor is a signed-in employee who may add and price items: no refusal below is a missing permission');
select is(pg_temp.items('b1'), 0::bigint, 'before the press the booking has none of the quotation''s services');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 3, 'the press brings all three services');
reset role;
select results_eq(
  $$ select service_type_code, currency_code, selling_amount, cost_amount, base_status_code, supplier_id is null
     from public.booking_items where booking_id = pg_temp.k('b1') order by selling_amount desc $$,
  $$ values ('hotel', 'SAR', 2000::numeric, 0::numeric, 'draft', true),
            ('visa', 'SAR', 600, 0, 'draft', true),
            ('flight_ticket', 'SAR', 500.50, 0, 'draft', true) $$,
  'each item is a draft at its line''s total and currency, with no cost and no supplier');
select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select ok(has_column_privilege('authenticated', 'public.booking_items', 'quotation_item_id', 'select')
          and not has_column_privilege('authenticated', 'public.booking_items', 'cost_amount', 'select'),
  'staff may read which line an item came from, and the cost stays hidden');
select results_eq(
  $$ select i.quotation_item_id from public.booking_items i where i.booking_id = pg_temp.k('b1') order by i.selling_amount desc $$,
  $$ values (pg_temp.k('l1')), (pg_temp.k('l3')), (pg_temp.k('l2')) $$,
  'each item names the line it came from');
select is((select sum(selling_amount) from public.booking_items where booking_id = pg_temp.k('b1')),
  (select total_amount from public.quotations where id = pg_temp.k('q1')),
  'the items add up to the accepted quotation, to the last piastre');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 0, 'a second press adds nothing');
select is(pg_temp.items('b1'), 3::bigint, 'and three services stay three');
select public.add_quotation_lines_to_booking(pg_temp.k('b4'));
select is((select string_agg(trim_scale(selling_amount)::text, ',' order by created_at, id) from public.booking_items where booking_id = pg_temp.k('b4')),
  '1,2,3,4,5,6,7,8', 'eight services brought in one press are read back in the order of the quotation');
select app.advance_booking_item((select id from public.booking_items where quotation_item_id = pg_temp.k('l3')),
  'cancelled', 'customer cancelled', null, 'customer_cancelled');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 0, 'a cancelled service is not brought back by pressing again');
-- SERVICES TYPED BY HAND. The booking already has a hotel; the quotation's hotel may be the same one.
select app.create_booking_item(pg_temp.k('b5'), 'hotel', 'EGP', p_selling_amount => 300);
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5')) $$, 'P0001', 'the booking already has services typed by hand: choose the lines to add', 'beside a service typed by hand, a press that names no line is refused');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), '{}'), 0, 'an empty choice brings nothing');
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8'), pg_temp.k('l4')]) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'a line of another quotation refuses the whole choice');
select throws_ok(format('insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
     values (%L, %L, %L, ''draft'', %L, %s, 0, %L, ''23700000-0000-0000-0000-000000000011'')', '23700000-0000-0000-0000-000000000001', pg_temp.k('b5'), w.service, w.currency, w.price, pg_temp.k('l7')),
  '23514', 'a quotation line is booked as its customer accepted it: same customer, service, currency and price', 'a direct insert cannot use a line up ' || w.how)
from (values ('hotel', 'EGP', 0, 'at another price'), ('visa', 'EGP', 300, 'for another service'), ('hotel', 'SAR', 300, 'in another currency')) w(service, currency, price, how);
select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8')]), 1, 'the chosen line alone comes in');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8')]), 0, 'and choosing it again adds nothing');
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5')) $$, 'P0001', 'the booking already has services typed by hand: choose the lines to add', 'the line left out is still never added unasked');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l7'), pg_temp.k('l8')]), 1, 'it can be chosen later');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b5')), 0, 'and once every line is in, a plain press adds nothing and is no error');
select app.advance_booking_item(app.create_booking_item(pg_temp.k('b6'), 'hotel', 'EGP', p_selling_amount => 80), 'cancelled', 'typed twice', null, 'customer_cancelled');
select is(public.add_quotation_lines_to_booking(pg_temp.k('b6')), 1, 'a cancelled service typed by hand asks no question');
-- REFUSALS OF STATE AND INPUT.
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b0')) $$, 'P0001', 'this booking has no quotation', 'a booking without a quotation is refused in plain words');
select throws_ok($$ select public.add_quotation_lines_to_booking('23700000-0000-0000-0000-0000000000f7') $$, 'P0001', 'booking is not in your tenant', 'a rival company''s booking is refused as unknown');
select throws_ok($$ select public.add_quotation_lines_to_booking(null) $$, 'P0001', 'booking is not in your tenant', 'no booking at all is refused');
reset role;
set local session_replication_role = replica;
update public.catalog_values set is_active = false where catalog_type_code = 'service_type' and code = 'insurance';
set local session_replication_role = origin;
select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b3')) $$, '23514', null, 'a service that was switched off refuses the press');
select is(pg_temp.items('b3'), 0::bigint, 'and the good line before it is not left behind: all lines or none');
reset role;
set local session_replication_role = replica;
update public.quotations set quotation_status_code = 'cancelled' where id = pg_temp.k('q2');
set local session_replication_role = origin;
select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b2')) $$, 'P0001', 'only an accepted quotation can fill a booking (it is cancelled)', 'a quotation that is no longer accepted fills nothing');
reset role;
set local session_replication_role = replica;
update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.k('b2');
update public.bookings set is_archived = true where id = pg_temp.k('b3');
set local session_replication_role = origin;
select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b2')) $$, 'P0001', 'cannot add items to a cancelled booking', 'a cancelled booking takes no services');
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b3')) $$, 'P0001', 'cannot add items to a archived booking', 'an archived booking takes no services');
-- THE TABLE DOOR.
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 0, 0, pg_temp.k('l4')) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'a direct insert cannot name a line of another quotation');
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 0, 0, '23700000-0000-0000-0000-0000000000f8') $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'nor a rival company''s line');
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'SAR', 0, 0, pg_temp.k('l1')) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'nor any line when the booking has no quotation');
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 2000, 0, pg_temp.k('l1'), '23700000-0000-0000-0000-000000000011') $$, '23505', null, 'nor the same line twice in one booking');
select lives_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'SAR', 0, 0, null) $$, 'an item typed by hand still needs no line');
select throws_ok($$ update public.booking_items set quotation_item_id = null where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'a link cannot be removed');
select throws_ok($$ update public.booking_items set quotation_item_id = pg_temp.k('l3') where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'nor moved to another line');
select throws_ok($$ update public.booking_items set booking_id = pg_temp.k('b0') where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'nor carried to another booking');
select lives_ok($$ update public.booking_items set selling_amount = 2100 where quotation_item_id = pg_temp.k('l1') $$, 'the price may still be changed by someone who may price: the line does not freeze it');
-- A LINE IS TAKEN BY AN OPEN SERVICE, AND BY SOMEONE WHO CAN OPEN ITS QUOTATION. Trip H has one line, a hotel at 300.
insert into k select 'qh', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
insert into k select 'lh', app.add_quotation_item(pg_temp.k('qh'), 'hotel', 300, 1);
select app.advance_quotation(pg_temp.k('qh'), s, 'q237') from unnest(array['sent','accepted']) s;
insert into k select 'bh', app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_quotation_id => pg_temp.k('qh'), p_title => 'Trip H',
  p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1');
create function pg_temp.claim(p_price numeric) returns text language plpgsql as $$
declare v_item uuid := app.create_booking_item(pg_temp.k('bh'), 'hotel', 'EGP', p_selling_amount => p_price); v_said text;
begin
  begin
    update public.booking_items set quotation_item_id = pg_temp.k('lh') where id = v_item;
    raise exception 'taken';
  exception when others then v_said := sqlerrm;
  end;
  perform app.advance_booking_item(v_item, 'cancelled', 'typed by mistake', null, 'customer_cancelled');
  return v_said;
end $$;
select is(pg_temp.claim(300), 'taken', 'POSITIVE CONTROL: an open service with the line''s own price takes the line');
select throws_ok($$ update public.booking_items set quotation_item_id = pg_temp.k('lh') where booking_id = pg_temp.k('bh') and base_status_code = 'cancelled' $$, '23514', 'only an open booking item takes a quotation line', 'a cancelled service with the same price does not');
reset role;
update public.quotations set owner_user_id = null, owner_branch_id = null, owner_department_id = null where id = pg_temp.k('qh');
set local role authenticated;
select is((select count(*) from public.bookings where id = pg_temp.k('bh')) || '/' || (select count(*) from public.quotations where id = pg_temp.k('qh')), '1/0', 'POSITIVE CONTROL: this employee can no longer open the quotation, and the booking is still theirs');
select is(pg_temp.claim(300), 'the quotation line does not belong to the quotation of this booking', 'the right price is refused like a line that does not exist');
select is(pg_temp.claim(299), pg_temp.claim(300), '...and a wrong price gets the same answer, so the hidden price cannot be tried out');
reset role;
update public.quotations set owner_user_id = '23700000-0000-0000-0000-000000000011' where id = pg_temp.k('qh');
set local role authenticated;
select is(public.add_quotation_lines_to_booking(pg_temp.k('bh')), 1, 'after those cancelled services the line itself still comes in');
-- THE BOOKING'S OWN LINK.
select throws_ok($$ update public.bookings set quotation_id = pg_temp.k('q2') where id = pg_temp.k('b1') $$, '23514', 'a booking keeps the quotation its services came from', 'a filled booking cannot be moved to another quotation');
select throws_ok($$ update public.bookings set quotation_id = null where id = pg_temp.k('b1') $$, '23514', 'a booking keeps the quotation its services came from', 'nor cut loose from its own');
select lives_ok($$ update public.bookings set title = 'Trip 1 renamed', quotation_id = pg_temp.k('q1') where id = pg_temp.k('b1') $$, 'saving it with the same quotation still works');
select lives_ok($$ update public.bookings set quotation_id = pg_temp.k('q9') where id = pg_temp.k('b0') $$, 'a booking without such services may still be pointed at one');
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b0')) $$, 'P0001', 'the quotation belongs to another customer', 'but another customer''s services never come in');
select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
     values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'EGP', 70, 0, pg_temp.k('l9'), '23700000-0000-0000-0000-000000000011') $$, '23514', 'a quotation line is booked as its customer accepted it: same customer, service, currency and price', 'nor by a direct insert');
select is(pg_temp.items('b0'), 1::bigint, 'and nothing of them was written');
-- PRIVILEGE.
select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b1')) $$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'someone denied CREATE_BOOKING_ITEM cannot press');
reset role;
select is((select count(*) from unnest(array['anon','public']) r,
    unnest(array['app','public']) s where has_function_privilege(r, s || '.add_quotation_lines_to_booking(uuid,uuid[])', 'execute')), 0::bigint,
  'nobody signed out may call it');
select ok(not has_function_privilege('authenticated', 'app.guard_booking_item_quotation_line()', 'execute'), 'the guard is no one''s to call');
select is((select bool_or(prosecdef) from pg_proc where proname = 'add_quotation_lines_to_booking'), false, 'the press runs with the caller''s own rights, so the row rules still decide which booking it fills');
-- OBSERVABILITY AND CONCURRENCY.
select is((select count(*) from public.events e join public.booking_items i on i.id = e.entity_id
    where e.event_type_code = 'booking_item_created' and i.booking_id = pg_temp.k('b1')), 3::bigint,
  'each service left one record of its creation');
select ok(pg_get_functiondef('app.add_quotation_lines_to_booking(uuid,uuid[])'::regprocedure) ~* 'from public\.bookings\s+where [^;]*for update',
  'the press locks the booking row, so a second press waits');
select ok(exists (select 1 from pg_constraint where conrelid = 'public.booking_items'::regclass and contype = 'u'
    and conname = 'booking_items_one_item_per_quotation_line'), 'and the unique key stands behind the lock');

select * from finish();
rollback;
