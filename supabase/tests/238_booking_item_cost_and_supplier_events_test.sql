-- A booked service's cost and supplier leave a line in its history (20261227150000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
--
-- THE FIXTURE. One company with a branch. `emp` and `oth` are employees, `fin` is a finance manager; the
-- service belongs to `emp`, who was also given ASSIGN_SUPPLIER, which an employee does not hold. A rival company has one member, `riv`. No assertion here reads an amount
-- through staff: the last ones prove the record itself holds none.
create extension if not exists pgtap with schema extensions;

begin;
select plan(30);

insert into auth.users (id, email) values ('23800000-0000-0000-0000-0000000000a1','emp@q238.test'), ('23800000-0000-0000-0000-0000000000a2','oth@q238.test'),
  ('23800000-0000-0000-0000-0000000000a3','fin@q238.test'), ('23800000-0000-0000-0000-0000000000a4','riv@q238.test');
insert into public.tenants (id, name, slug, status) values
  ('23800000-0000-0000-0000-000000000001','Q238 Travel','q238-travel','active'), ('23800000-0000-0000-0000-000000000002','Q238 Rival','q238-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23800000-0000-0000-0000-000000000001'::uuid,'23800000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('23800000-0000-0000-0000-00000000000a','23800000-0000-0000-0000-000000000001','Cairo','q238-cairo'), ('23800000-0000-0000-0000-00000000000b','23800000-0000-0000-0000-000000000002','Rival','q238-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('23800000-0000-0000-0000-0000000000c1','23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-00000000000a','sales','Sales'), ('23800000-0000-0000-0000-0000000000c2','23800000-0000-0000-0000-000000000002','23800000-0000-0000-0000-00000000000b','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('23800000-0000-0000-0000-000000000011','23800000-0000-0000-0000-000000000001','Emp','emp@q238.test',true,'23800000-0000-0000-0000-0000000000a1'),
  ('23800000-0000-0000-0000-000000000012','23800000-0000-0000-0000-000000000001','Oth','oth@q238.test',true,'23800000-0000-0000-0000-0000000000a2'),
  ('23800000-0000-0000-0000-000000000013','23800000-0000-0000-0000-000000000001','Fin','fin@q238.test',true,'23800000-0000-0000-0000-0000000000a3'),
  ('23800000-0000-0000-0000-000000000014','23800000-0000-0000-0000-000000000002','Riv','riv@q238.test',true,'23800000-0000-0000-0000-0000000000a4');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when '23800000-0000-0000-0000-000000000001' then '23800000-0000-0000-0000-00000000000a'::uuid else '23800000-0000-0000-0000-00000000000b' end,
       case tenant_id when '23800000-0000-0000-0000-000000000001' then '23800000-0000-0000-0000-0000000000c1'::uuid else '23800000-0000-0000-0000-0000000000c2' end, true
from public.users where tenant_id in ('23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-000000000002');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Fin' then 'finance_manager' when 'Riv' then 'owner' else 'employee' end
where u.tenant_id in ('23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-000000000002');
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select '23800000-0000-0000-0000-000000000001', '23800000-0000-0000-0000-000000000011', p.id, 'grant', 'q238: chooses suppliers'
from public.permissions p where p.key = 'ASSIGN_SUPPLIER';
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
values ('23800000-0000-0000-0000-0000000000d1','23800000-0000-0000-0000-000000000001','person','Buyer','23800000-0000-0000-0000-00000000000a');
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
  ('23800000-0000-0000-0000-000000000051','23800000-0000-0000-0000-000000000001','hotel','First Hotel'), ('23800000-0000-0000-0000-000000000052','23800000-0000-0000-0000-000000000001','hotel','Second Hotel'), ('23800000-0000-0000-0000-000000000059','23800000-0000-0000-0000-000000000002','hotel','Rival Hotel');

create temp table k (name text primary key, id uuid not null);
grant select, insert on k to authenticated;
create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
-- The three codes this file is about, on the one service, oldest first.
create function pg_temp.trail() returns text language sql as $$
  select coalesce(string_agg(event_type_code, ' ' order by seq), '') from public.events
  where entity_type = 'booking_item' and entity_id = (select id from k where name = 'i')
    and event_type_code in ('booking_item_cost_entered','booking_item_locked_cost_edited','booking_item_supplier_assigned') $$;
create function pg_temp.last_event() returns public.events language sql as $$
  select e from public.events e where entity_type = 'booking_item' and entity_id = (select id from k where name = 'i')
  order by seq desc limit 1 $$;

select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
insert into k select 'b', app.create_booking(p_customer_id => '23800000-0000-0000-0000-0000000000d1', p_title => 'Trip', p_branch_id => '23800000-0000-0000-0000-00000000000a', p_department_id => '23800000-0000-0000-0000-0000000000c1');
insert into k select 'i', app.create_booking_item(pg_temp.k('b'), 'hotel', 'EGP', p_selling_amount => 1000);

select is(pg_temp.trail(), '', 'creating a service writes none of the three: creation has its own record');
-- THE COST.
update public.booking_items set cost_amount = 700 where id = pg_temp.k('i');
select is(pg_temp.trail(), 'booking_item_cost_entered', 'entering the cost leaves one record');
select ok((pg_temp.last_event()).actor_user_id = '23800000-0000-0000-0000-000000000011' and (pg_temp.last_event()).severity_code = 'info'
          and (pg_temp.last_event()).tenant_id = '23800000-0000-0000-0000-000000000001',
  'it names the person who entered it, in their own company, as ordinary information');
update public.booking_items set cost_amount = 700 where id = pg_temp.k('i');
select is(pg_temp.trail(), 'booking_item_cost_entered', 'saving the same cost again adds nothing');
update public.booking_items set selling_amount = 1100 where id = pg_temp.k('i');
select is(pg_temp.trail(), 'booking_item_cost_entered', 'a change of another field adds nothing');
-- THE SUPPLIER.
update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i');
select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned', 'choosing the supplier leaves one record');
select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', null, 'supplier_id', '23800000-0000-0000-0000-000000000051'),
  'it says there was no supplier before and which one there is now');
update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i');
select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', '23800000-0000-0000-0000-000000000051', 'supplier_id', '23800000-0000-0000-0000-000000000052'),
  'a change of supplier keeps both, the one before and the one after');
update public.booking_items set supplier_id = null where id = pg_temp.k('i');
select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', '23800000-0000-0000-0000-000000000052', 'supplier_id', null),
  'a supplier taken away is recorded too');
update public.booking_items set cost_amount = 750, supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i');
select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned', 'one save of both leaves one record of each');
-- REFUSALS LEAVE NOTHING BEHIND.
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ update public.booking_items set cost_amount = 1 where id = pg_temp.k('i') $$, '42501', null, 'a colleague the service is not assigned to may not set its cost');
select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'nor choose its supplier without ASSIGN_SUPPLIER');
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000059' where id = pg_temp.k('i') $$, '23503', null, 'a rival company''s supplier is refused');
select throws_ok($$ update public.booking_items set cost_amount = -1 where id = pg_temp.k('i') $$, '23514', null, 'a cost below zero is refused');
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
set local role authenticated;
select is_empty($$ update public.booking_items set cost_amount = 1 where id = pg_temp.k('i') returning id $$, 'a rival company''s owner changes nothing');
select is((select count(*) from public.events where entity_id = pg_temp.k('i')), 0::bigint, 'and reads none of its history');
reset role;
select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned', 'after five refusals the history is unchanged');
-- A LOCKED COST.
set local session_replication_role = replica;
update public.booking_items set cost_locked_at = now() where id = pg_temp.k('i');
set local session_replication_role = origin;
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($$ update public.booking_items set cost_amount = 2 where id = pg_temp.k('i') $$, '42501', null, 'an employee may not change a locked cost');
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a3","aal":"aal2"}',true);
set local role authenticated;
update public.booking_items set cost_amount = 800 where id = pg_temp.k('i');
select ok((pg_temp.last_event()).event_type_code = 'booking_item_locked_cost_edited' and (pg_temp.last_event()).severity_code = 'critical'
          and (pg_temp.last_event()).actor_user_id = '23800000-0000-0000-0000-000000000013',
  'a finance manager may, and it is recorded as critical under its own name');
reset role;
select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned booking_item_locked_cost_edited', 'and not a second time as an ordinary cost');
-- A CURRENCY CHANGE re-prices a cost that is not zero, and is nothing when the cost is zero.
set local session_replication_role = replica;
update public.booking_items set cost_locked_at = null where id = pg_temp.k('i');
set local session_replication_role = origin;
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
update public.booking_items set currency_code = 'SAR' where id = pg_temp.k('i');
select is((pg_temp.last_event()).event_type_code, 'booking_item_cost_entered', 'the same number in another currency is another cost');
update public.booking_items set cost_amount = 0 where id = pg_temp.k('i');
update public.booking_items set currency_code = 'EGP' where id = pg_temp.k('i');
select is(array_length(string_to_array(pg_temp.trail(), ' '), 1), 9, 'the cost set to zero is recorded, and the currency of a zero cost is not');
reset role;
-- NO AMOUNT IS EVER IN THE RECORD: every member who may see the service may read these rows.
select ok(count(*) = 9 and bool_and(previous_state is null and new_state is null and reason is null
    and (payload is null or (select array_agg(j order by j) from jsonb_object_keys(payload) j) = array['previous_supplier_id','supplier_id'])),
  'the nine records hold the supplier before and after, and nothing else')
from public.events where entity_id = pg_temp.k('i') and event_type_code in ('booking_item_cost_entered','booking_item_supplier_assigned','booking_item_locked_cost_edited');
select ok(not has_function_privilege('authenticated', 'app.record_booking_item_cost_and_supplier_event()', 'execute')
          and not has_function_privilege('anon', 'app.record_booking_item_cost_and_supplier_event()', 'execute'),
  'the recorder is no one''s to call');
select results_eq(
  $$ select p.proname::text collate "default" from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('app','public') and p.prosrc ~ 'booking_item_cost_entered|booking_item_supplier_assigned|booking_item_locked_cost_edited' $$,
  array['record_booking_item_cost_and_supplier_event'], 'one place writes these records, so no change is written twice');
-- CONTROL: without the trigger the same save leaves nothing, so the records above come from it.
alter table public.booking_items disable trigger booking_items_record_cost_and_supplier;
reset role;
select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
set local role authenticated;
update public.booking_items set cost_amount = 5, supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i');
select is(array_length(string_to_array(pg_temp.trail(), ' '), 1), 9, 'control: with the trigger off a new cost and supplier leave no record');
-- THE PERMISSION ITSELF, on one's own service.
reset role;
delete from public.user_permission_grants where user_id = '23800000-0000-0000-0000-000000000011';
set local role authenticated;
select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'the person who sells the service does not choose its supplier without the permission');
select throws_ok($$ update public.booking_items set supplier_id = null where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'nor takes one away');
select lives_ok($$ update public.booking_items set cost_amount = 6, supplier_id = supplier_id where id = pg_temp.k('i') $$, 'the cost is another permission: a save that leaves the supplier as it is still works');
reset role;
select set_config('request.jwt.claims', '', true);
select lives_ok($$ update public.booking_items set supplier_id = null where id = pg_temp.k('i') $$, 'the system itself, with nobody signed in, is not asked');

select * from finish();
rollback;
