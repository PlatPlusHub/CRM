-- pgTAP: customers stay inside their branch (SPEC-356, G26).
--
-- FOUND: the customer record and every row hung on it were scoped to the tenant only: a member of one branch read,
-- searched and changed the customers of every other branch, and the definer functions (credit, consent, merge)
-- trusted the tenant alone. The owner's order of 2026-12-08: each branch is independent, branches neither see nor
-- control one another, and only the company manager sees both branches, together or apart.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- G26: the customer carries its branch (derived on insert, backfilled from where it was first registered); a member
-- reads only the customers of its own branches; the rows hung on a customer (contact methods, identity signals,
-- notes, tags, passengers, consents, merges, events) follow the customer; the duplicate search follows it; the
-- definer functions refuse a customer outside the caller's branches; a customer moves between branches only through
-- reassign_customer_branch, by a company-wide manager, inside the tenant, with an audit event; a customer with no
-- branch is visible company-wide only (fail closed); a rival tenant sees nothing.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim. pg_temp.try_text keeps a missing column
-- or function a failed check instead of an aborted run, so the red run reports every check.
create extension if not exists pgtap with schema extensions;

begin;
select plan(48);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;
create function pg_temp.try_text(p_sql text) returns text language plpgsql as $$
declare v text;
begin
  execute p_sql into v;
  return coalesce(v, '<null>');
exception when others then
  return 'ERROR ' || sqlstate || ': ' || sqlerrm;
end $$;

insert into auth.users (id, email) values
  ('c2100000-0000-0000-0000-0000000000a1','owner210@example.com'),
  ('c2100000-0000-0000-0000-0000000000a2','ceo210@example.com'),
  ('c2100000-0000-0000-0000-0000000000a3','bma210@example.com'),
  ('c2100000-0000-0000-0000-0000000000a4','bmb210@example.com'),
  ('c2100000-0000-0000-0000-0000000000a7','empa210@example.com'),
  ('c2100000-0000-0000-0000-0000000000a8','empb210@example.com'),
  ('c2100000-0000-0000-0000-0000000000b1','rival210@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2100000-0000-0000-0000-000000000001','Branch Travel','branch-travel-210','active'),
  ('c2100000-0000-0000-0000-000000000002','Rival Travel','rival-travel-210','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-000000000001','Alexandria','alexandria-210'),
  ('c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-000000000001','Beni Suef','beni-suef-210'),
  ('c2100000-0000-0000-0000-00000000000c','c2100000-0000-0000-0000-000000000002','Siwa','siwa-210');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2100000-0000-0000-0000-0000000000c1','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
  ('c2100000-0000-0000-0000-0000000000c2','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
  ('c2100000-0000-0000-0000-0000000000c3','c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2100000-0000-0000-0000-000000000011','c2100000-0000-0000-0000-000000000001','Owner','owner210@example.com',true,'c2100000-0000-0000-0000-0000000000a1'),
  ('c2100000-0000-0000-0000-000000000012','c2100000-0000-0000-0000-000000000001','Chief','ceo210@example.com',true,'c2100000-0000-0000-0000-0000000000a2'),
  ('c2100000-0000-0000-0000-000000000013','c2100000-0000-0000-0000-000000000001','Manager A','bma210@example.com',true,'c2100000-0000-0000-0000-0000000000a3'),
  ('c2100000-0000-0000-0000-000000000014','c2100000-0000-0000-0000-000000000001','Manager B','bmb210@example.com',true,'c2100000-0000-0000-0000-0000000000a4'),
  ('c2100000-0000-0000-0000-000000000017','c2100000-0000-0000-0000-000000000001','Staff A','empa210@example.com',true,'c2100000-0000-0000-0000-0000000000a7'),
  ('c2100000-0000-0000-0000-000000000018','c2100000-0000-0000-0000-000000000001','Staff B','empb210@example.com',true,'c2100000-0000-0000-0000-0000000000a8'),
  ('c2100000-0000-0000-0000-000000000021','c2100000-0000-0000-0000-000000000002','Rival','rival210@example.com',true,'c2100000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000011','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000012','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000013','c2100000-0000-0000-0000-00000000000a',null,true),
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000014','c2100000-0000-0000-0000-00000000000b',null,true),
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000017','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000018','c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-0000000000c2',true),
  ('c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-000000000021','c2100000-0000-0000-0000-00000000000c','c2100000-0000-0000-0000-0000000000c3',true);
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
from (values
  ('c2100000-0000-0000-0000-000000000031'::uuid,'c2100000-0000-0000-0000-000000000001'::uuid,'c2100000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
  ('c2100000-0000-0000-0000-000000000032','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000012','ceo','tenant',null,null),
  ('c2100000-0000-0000-0000-000000000033','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000013','branch_manager','branch','c2100000-0000-0000-0000-00000000000a',null),
  ('c2100000-0000-0000-0000-000000000034','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000014','branch_manager','branch','c2100000-0000-0000-0000-00000000000b',null),
  ('c2100000-0000-0000-0000-000000000037','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000017','employee','department','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1'),
  ('c2100000-0000-0000-0000-000000000038','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000018','employee','department','c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-0000000000c2'),
  ('c2100000-0000-0000-0000-000000000041','c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-000000000021','owner','tenant',null,null)
) as v(id, tid, uid, role_code, scope, bid, did)
join public.roles r on r.code = v.role_code;
-- Manager A holds the merge key by a personal grant, so the merge check proves the branch bound, not the key.
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason, created_by)
select 'c2100000-0000-0000-0000-000000000001', 'c2100000-0000-0000-0000-000000000013', p.id, 'grant',
       'G26 fixture: merge key without company-wide read', 'c2100000-0000-0000-0000-000000000011'
from public.permissions p where p.key = 'MERGE_CUSTOMER_IDENTITY';

-- Customers, written session-less as the seeds and imports write them. d1 in A, d2 in B, d3 with no branch,
-- d4 the rival's, d5 an archived B identity merged into d2.
insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone, first_registered_branch_id) values
  ('c2100000-0000-0000-0000-0000000000d1','c2100000-0000-0000-0000-000000000001','person','Customer A','+201000021001','c2100000-0000-0000-0000-00000000000a'),
  ('c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-000000000001','person','Customer B','+201000021002','c2100000-0000-0000-0000-00000000000b'),
  ('c2100000-0000-0000-0000-0000000000d3','c2100000-0000-0000-0000-000000000001','person','Customer Nowhere','+201000021003',null),
  ('c2100000-0000-0000-0000-0000000000d4','c2100000-0000-0000-0000-000000000002','person','Customer Siwa','+201000021004','c2100000-0000-0000-0000-00000000000c'),
  ('c2100000-0000-0000-0000-0000000000d5','c2100000-0000-0000-0000-000000000001','person','Customer B Old','+201000021005','c2100000-0000-0000-0000-00000000000b');
update public.customers set is_archived = true, archived_at = now(), archive_reason = 'merged into Customer B'
 where id = 'c2100000-0000-0000-0000-0000000000d5';
insert into public.customer_identity_merges (tenant_id, source_customer_id, target_customer_id, reason) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d5','c2100000-0000-0000-0000-0000000000d2','G26 fixture');
insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value, is_primary) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','primary_phone','+201000021002',true);
insert into public.customer_identity_signals (tenant_id, customer_id, signal_type_code, signal_value) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','phone','+201000021002');
insert into public.customer_notes (tenant_id, customer_id, note_text) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','Prefers morning calls');
insert into public.customer_tags (tenant_id, customer_id, tag_code) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','vip');
insert into public.passengers (tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','Mona','Beni','Mona Beni','adult');
insert into public.customer_consents (tenant_id, customer_id, purpose_code, consent_status_code, channel_code) values
  ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','ad_user_data','granted','phone');

-- Shape: the column, the event type, the backfill and the fail-closed default.
select has_column('public', 'customers', 'branch_id', 'a customer carries the branch it belongs to');
select ok(exists (select 1 from public.catalog_values where tenant_id is null and catalog_type_code = 'event_type'
                  and code = 'customer_branch_reassigned'), 'moving a customer between branches has its own event type');
select is(pg_temp.try_text($$ select count(*)::text from public.customers
                              where branch_id is null and first_registered_branch_id is not null $$), '0',
          'every customer that was first registered in a branch belongs to that branch');
select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
          'c2100000-0000-0000-0000-00000000000a', 'a customer written without a branch takes the branch it was first registered in');
select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d3' $$),
          '<null>', 'a customer with no known branch stays without one');

-- A member of branch A.
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a7');
set local role authenticated;

select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                  'a branch member reads only the customers of its branch, not another branch nor one without a branch');
select is_empty($$ select * from public.find_customer_duplicates(p_phone => '+201000021002') $$,
                'the duplicate search does not reveal a customer of another branch');
select results_eq($$ select customer_id from public.find_customer_duplicates(p_phone => '+201000021001') $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                  'the duplicate search still finds a customer of its own branch');
select is_empty($$ select 1 from public.customer_contact_methods where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the contact methods of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.customer_identity_signals where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the identity signals of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.customer_notes where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the notes of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.customer_tags where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the tags of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.passengers where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the passengers of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.customer_consents where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the consents of another branch''s customer stay hidden');
select is_empty($$ select 1 from public.customer_identity_merges
                   where target_customer_id = 'c2100000-0000-0000-0000-0000000000d2'
                      or source_customer_id = 'c2100000-0000-0000-0000-0000000000d5' $$,
                'the merge history of another branch''s customer stays hidden');
select is_empty($$ select 1 from public.events where entity_type = 'customer'
                   and entity_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'the history events of another branch''s customer stay hidden');
select lives_ok($$ update public.customers set full_name = 'Taken Over' where id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                'an update aimed at another branch''s customer raises nothing it could learn from');
select throws_ok($$ select public.add_customer_note('c2100000-0000-0000-0000-0000000000d2', 'Call me') $$,
                 'customer is not in your tenant', 'a note cannot be added to another branch''s customer');
select throws_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                 '42501', 'customer is outside your branches',
                 'the credit reader refuses a customer of another branch');
select throws_ok($$ select public.record_customer_consent('c2100000-0000-0000-0000-0000000000d2', 'ad_user_data', 'denied', 'phone') $$,
                 '42501', 'customer is outside your branches',
                 'a consent cannot be recorded for a customer of another branch');
select throws_ok($$ select public.create_customer('person', 'Planted B', p_primary_phone => '+201000021006',
                                                  p_branch_id => 'c2100000-0000-0000-0000-00000000000b') $$,
                 '42501', 'new row violates row-level security policy for table "customers"',
                 'a branch member cannot create a customer inside another branch');
select lives_ok($$ select public.create_customer('person', 'Walk In A', p_primary_phone => '+201000021007') $$,
                'a branch member creates a customer without naming a branch');
select is(pg_temp.try_text($$ select branch_id::text from public.customers where full_name = 'Walk In A' $$),
          'c2100000-0000-0000-0000-00000000000a', 'and that customer belongs to the member''s own branch');
select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                 '42501', 'permission denied: VIEW_ALL_BRANCHES',
                 'a branch member cannot move a customer to another branch');
select throws_ok($$ update public.customers set branch_id = 'c2100000-0000-0000-0000-00000000000b'
                    where id = 'c2100000-0000-0000-0000-0000000000d1' $$,
                 '42501', 'only a company-wide manager may move a customer between branches',
                 'nor by writing the branch directly');

reset role;
select is((select full_name from public.customers where id = 'c2100000-0000-0000-0000-0000000000d2'), 'Customer B',
          'the update aimed at another branch''s customer changed nothing');

-- The manager of branch A, who holds the merge key.
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a3');
set local role authenticated;

select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                     'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                     'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                  'a branch manager reads only the customers of its own branch');
select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                 '42501', 'permission denied: VIEW_ALL_BRANCHES',
                 'a branch manager cannot move a customer to another branch');
select throws_ok($$ select public.merge_customer_identity('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-0000000000d2') $$,
                 '42501', 'customer is outside your branches',
                 'a merge key does not reach into another branch as the surviving customer');
select throws_ok($$ select public.merge_customer_identity('c2100000-0000-0000-0000-0000000000d2', 'c2100000-0000-0000-0000-0000000000d1') $$,
                 '42501', 'customer is outside your branches',
                 'nor as the customer merged away');

-- A member and the manager of branch B: the positive control.
reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a8');
set local role authenticated;

select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                  'a member of branch B reads the customers of branch B');
select results_eq($$ select (select count(*) from public.customer_contact_methods where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.customer_identity_signals where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.customer_notes where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.customer_tags where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.passengers where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.customer_consents where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                            (select count(*) from public.customer_identity_merges where target_customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int $$,
                  $$ values (1, 1, 1, 1, 1, 1, 1) $$,
                  'and every row hung on its customer');
select results_eq($$ select customer_id from public.find_customer_duplicates(p_phone => '+201000021002') $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid) $$,
                  'and finds its customer in the duplicate search');

reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a4');
set local role authenticated;

select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                  'the manager of branch B reads the customers of branch B only');

-- The company manager sees both branches and moves a customer.
reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a2');
set local role authenticated;

select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                     'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                     'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                            ('c2100000-0000-0000-0000-0000000000d3'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                  'the company manager reads the customers of every branch and those without one');
select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000c') $$,
                 'branch is not in your tenant',
                 'the company manager cannot move a customer into another tenant''s branch');
select lives_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                'the company manager moves a customer from branch A to branch B');
select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
          'c2100000-0000-0000-0000-00000000000b', 'the customer now belongs to branch B');
select is((select count(*)::int from public.events where event_type_code = 'customer_branch_reassigned'
             and entity_type = 'customer' and entity_id = 'c2100000-0000-0000-0000-0000000000d1'
             and actor_user_id = 'c2100000-0000-0000-0000-000000000012'), 1,
          'the move is recorded once, with the company manager as its actor');
select is(pg_temp.try_text($$ select first_registered_branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
          'c2100000-0000-0000-0000-00000000000a', 'the branch that first registered the customer is kept');

-- After the move the old branch loses the customer and the new branch gains it.
reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a7');
set local role authenticated;

select is_empty($$ select 1 from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                   'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                   'c2100000-0000-0000-0000-0000000000d5') $$,
                'after the move the member of branch A no longer reads the moved customer');
select is_empty($$ select 1 from public.events where entity_type = 'customer'
                   and entity_id = 'c2100000-0000-0000-0000-0000000000d1' $$,
                'nor its history');

reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a4');
set local role authenticated;

select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                            ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                  'and the manager of branch B reads it');

-- The owner, then the rival tenant.
reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a1');
set local role authenticated;

select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                     'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                     'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                            ('c2100000-0000-0000-0000-0000000000d3'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                  'the owner reads the customers of every branch');
select lives_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                'the owner reads the credit of a customer in any branch');

reset role;
select pg_temp.as_user('c2100000-0000-0000-0000-0000000000b1');
set local role authenticated;

select is_empty($$ select 1 from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' $$,
                'a rival tenant reads no customer of the company');
select throws_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                 '42501', 'customer is not in your tenant',
                 'and the credit reader still answers a rival with the tenant refusal');
select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000002' order by id $$,
                  $$ values ('c2100000-0000-0000-0000-0000000000d4'::uuid) $$,
                  'the rival owner still reads its own customer');

reset role;
select * from finish();
rollback;
