-- pgTAP: approval requests, passengers with no customer, and the ledger stay inside their branch (SPEC-361, G24).
--
-- FOUND: on the G24 training tenant a branch member read every approval request of every branch (who asked, for which
-- item, and why), every passenger with no customer (passport and visa data), every journal entry and line, and every
-- financial account. The owner's order of 2026-12-08: each branch is independent, branches neither see nor control one
-- another, and only the company manager sees both branches.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE
-- G24: a request is read when its booking item is visible, when the reader asked for it, reads the whole tenant, or (no
-- booking item) holds the reviewer key of its type; a request is planted only on a visible booking item; a passenger
-- with no customer is read by the whole-tenant reader, in its owning branch, or through a visible booking item it travels
-- on; its owning branch is derived from the creator's placement, as customers (G26) and company assets (G23) derive
-- theirs, and only a company-wide manager moves it; the ledger and the accounts are read with VIEW_FINANCIAL_DOCUMENTS or whole-tenant
-- read only. Finance keys read the whole tenant by the existing convention (booking_items.scope_isolation), so the
-- finance manager is a control here, not a branch case.
--
-- Runs as `authenticated` wherever RLS is part of the claim. pg_temp.try_text keeps a missing column a failed check
-- instead of an aborted run, so the red run reports every check.
create extension if not exists pgtap with schema extensions;

begin;
select plan(30);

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
-- What the caller reads of the tenant: approval reasons, passengers with no customer, ledger counts.
create function pg_temp.approvals() returns text language sql as $$
  select pg_temp.try_text($q$ select string_agg(reason, ',' order by reason) from public.approval_requests
                              where tenant_id = 'c2130000-0000-0000-0000-000000000001' $q$) $$;
create function pg_temp.loose_passengers() returns text language sql as $$
  select pg_temp.try_text($q$ select string_agg(first_name, ',' order by first_name) from public.passengers
                              where tenant_id = 'c2130000-0000-0000-0000-000000000001' and customer_id is null $q$) $$;
create function pg_temp.ledger() returns text language sql as $$
  select pg_temp.try_text($q$ select (select count(*) from public.journal_entries where tenant_id = 'c2130000-0000-0000-0000-000000000001')
                                  || '/' || (select count(*) from public.journal_entry_lines where tenant_id = 'c2130000-0000-0000-0000-000000000001')
                                  || '/' || (select count(*) from public.financial_accounts where tenant_id = 'c2130000-0000-0000-0000-000000000001') $q$) $$;

insert into auth.users (id, email) values
  ('c2130000-0000-0000-0000-0000000000a1','owner213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a2','ceo213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a3','bma213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a4','bmb213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a5','fin213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a7','empa213@example.com'),
  ('c2130000-0000-0000-0000-0000000000a8','empb213@example.com'),
  ('c2130000-0000-0000-0000-0000000000b1','rival213@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2130000-0000-0000-0000-000000000001','Branch Travel','branch-travel-213','active'),
  ('c2130000-0000-0000-0000-000000000002','Rival Travel','rival-travel-213','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-000000000001','Alexandria','alexandria-213'),
  ('c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-000000000001','Beni Suef','beni-suef-213'),
  ('c2130000-0000-0000-0000-00000000000c','c2130000-0000-0000-0000-000000000002','Siwa','siwa-213');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2130000-0000-0000-0000-0000000000c1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
  ('c2130000-0000-0000-0000-0000000000c2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
  ('c2130000-0000-0000-0000-0000000000c3','c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2130000-0000-0000-0000-000000000011','c2130000-0000-0000-0000-000000000001','Owner','owner213@example.com',true,'c2130000-0000-0000-0000-0000000000a1'),
  ('c2130000-0000-0000-0000-000000000012','c2130000-0000-0000-0000-000000000001','Chief','ceo213@example.com',true,'c2130000-0000-0000-0000-0000000000a2'),
  ('c2130000-0000-0000-0000-000000000013','c2130000-0000-0000-0000-000000000001','Manager A','bma213@example.com',true,'c2130000-0000-0000-0000-0000000000a3'),
  ('c2130000-0000-0000-0000-000000000014','c2130000-0000-0000-0000-000000000001','Manager B','bmb213@example.com',true,'c2130000-0000-0000-0000-0000000000a4'),
  ('c2130000-0000-0000-0000-000000000015','c2130000-0000-0000-0000-000000000001','Finance','fin213@example.com',true,'c2130000-0000-0000-0000-0000000000a5'),
  ('c2130000-0000-0000-0000-000000000017','c2130000-0000-0000-0000-000000000001','Staff A','empa213@example.com',true,'c2130000-0000-0000-0000-0000000000a7'),
  ('c2130000-0000-0000-0000-000000000018','c2130000-0000-0000-0000-000000000001','Staff B','empb213@example.com',true,'c2130000-0000-0000-0000-0000000000a8'),
  ('c2130000-0000-0000-0000-000000000021','c2130000-0000-0000-0000-000000000002','Rival','rival213@example.com',true,'c2130000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000011','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000012','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000013','c2130000-0000-0000-0000-00000000000a',null,true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000014','c2130000-0000-0000-0000-00000000000b',null,true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000015','c2130000-0000-0000-0000-00000000000a',null,true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000017','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000018','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2',true),
  ('c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-000000000021','c2130000-0000-0000-0000-00000000000c','c2130000-0000-0000-0000-0000000000c3',true);
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
from (values
  ('c2130000-0000-0000-0000-000000000031'::uuid,'c2130000-0000-0000-0000-000000000001'::uuid,'c2130000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
  ('c2130000-0000-0000-0000-000000000032','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000012','ceo','tenant',null,null),
  ('c2130000-0000-0000-0000-000000000033','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000013','branch_manager','branch','c2130000-0000-0000-0000-00000000000a',null),
  ('c2130000-0000-0000-0000-000000000034','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000014','branch_manager','branch','c2130000-0000-0000-0000-00000000000b',null),
  ('c2130000-0000-0000-0000-000000000035','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000015','finance_manager','tenant',null,null),
  ('c2130000-0000-0000-0000-000000000037','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000017','employee','department','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1'),
  ('c2130000-0000-0000-0000-000000000038','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000018','employee','department','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2'),
  ('c2130000-0000-0000-0000-000000000041','c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-000000000021','owner','tenant',null,null)
) as v(id, tid, uid, role_code, scope, bid, did)
join public.roles r on r.code = v.role_code;

-- Customers, bookings and items, written session-less as the seeds write them. d1/b1/e1 in A, d2/b2/e2 in B.
insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone, first_registered_branch_id) values
  ('c2130000-0000-0000-0000-0000000000d1','c2130000-0000-0000-0000-000000000001','person','Customer A','+201000021301','c2130000-0000-0000-0000-00000000000a'),
  ('c2130000-0000-0000-0000-0000000000d2','c2130000-0000-0000-0000-000000000001','person','Customer B','+201000021302','c2130000-0000-0000-0000-00000000000b');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2130000-0000-0000-0000-0000000000b1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1','c2130000-0000-0000-0000-0000000000d1','draft','Trip A','BR-213-A','c2130000-0000-0000-0000-000000000017'),
  ('c2130000-0000-0000-0000-0000000000b2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2','c2130000-0000-0000-0000-0000000000d2','draft','Trip B','BR-213-B','c2130000-0000-0000-0000-000000000018');
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, currency_code, base_status_code, owner_user_id,
                                  cost_amount, selling_amount, finance_approval_required) values
  ('c2130000-0000-0000-0000-0000000000e1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000b1','hotel','EGP','draft','c2130000-0000-0000-0000-000000000017',1000,1500,true),
  ('c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000b2','hotel','EGP','draft','c2130000-0000-0000-0000-000000000018',1000,1500,true);

-- Passengers written session-less: PL (no customer, travels on e2), PO (no customer, on nothing), PC (customer d2).
insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
  ('c2130000-0000-0000-0000-0000000000f1','c2130000-0000-0000-0000-000000000001',null,'PL','X','PL X','adult'),
  ('c2130000-0000-0000-0000-0000000000f2','c2130000-0000-0000-0000-000000000001',null,'PO','X','PO X','adult'),
  ('c2130000-0000-0000-0000-0000000000f3','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000d2','PC','X','PC X','adult');
insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
  ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-0000000000f1');
-- R0: a finance request with no booking item (none exists today; the policy must still bound it).
insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, reason) values
  ('c2130000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking','c2130000-0000-0000-0000-0000000000b2','R0');
insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
  ('c2130000-0000-0000-0000-0000000000f9','c2130000-0000-0000-0000-000000000001','bank','Main bank','EGP');

-- Written by the members through the functions the app calls.
set local role authenticated;
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a7');
select set_config('t213.a1', app.request_finance_approval('c2130000-0000-0000-0000-0000000000e1','A1')::text, true);
select set_config('t213.pa', public.create_passenger('PA','X')::text, true);
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a8');
select set_config('t213.b2', app.request_finance_approval('c2130000-0000-0000-0000-0000000000e2','B2')::text, true);
select set_config('t213.pb', public.create_passenger('PB','X')::text, true);
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
select app.seed_default_chart_of_accounts();
select app.create_journal_entry('manual_entry', '2026-10-01', 'E1',
  '[{"account_code":"1000","debit":1000,"currency":"EGP"},{"account_code":"4000","credit":1000,"currency":"EGP"}]'::jsonb);
reset role;

-- =============================================================================================
-- 1-4. SHAPE: the passenger carries an owning branch of its tenant, derived on entry and guarded on change.
-- =============================================================================================
select has_column('public', 'passengers', 'branch_id', 'a passenger carries its owning branch');
select has_trigger('public', 'passengers', 'passengers_derive_owning_branch', 'the owning branch of a passenger is derived on entry');
select has_trigger('public', 'passengers', 'passengers_guard_branch_change', 'the owning branch of a passenger is guarded on change');
select ok(exists (select 1 from pg_constraint where conname = 'passengers_branch_id_fkey'
                  and conrelid = 'public.passengers'::regclass and contype = 'f'
                  and pg_get_constraintdef(oid) = 'FOREIGN KEY (tenant_id, branch_id) REFERENCES branches(tenant_id, id) ON DELETE RESTRICT'),
          'the owning branch of a passenger is a branch of the same tenant');

set local role authenticated;

-- =============================================================================================
-- 5-11. CONTROLS: the owner, the chief and the finance manager read the whole company.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a1');
select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the owner reads every approval request of every branch');
select is(pg_temp.loose_passengers(), 'PA,PB,PL,PO', 'CONTROL: the owner reads every passenger with no customer');
select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the owner reads the ledger and the accounts');
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a2');
select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the chief reads every approval request of every branch');
select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the chief reads the ledger and the accounts');
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the finance manager reads every request (finance keys read the tenant)');
select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the finance manager reads the ledger and the accounts');

-- =============================================================================================
-- 12-16. BRANCH MANAGERS: their own branch only.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a3');
select is(pg_temp.approvals(), 'A1', 'the manager of A reads the requests of A only, not of B nor one with no item');
select is(pg_temp.ledger(), '0/0/0', 'the manager of A reads no ledger and no account');
select is(pg_temp.loose_passengers(), 'PA', 'the manager of A reads the passenger a colleague of A registered, not those of B nor an orphan');
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a4');
select is(pg_temp.approvals(), 'B2', 'the manager of B reads the requests of B only');
select is(pg_temp.loose_passengers(), 'PB,PL', 'the manager of B reads the passenger of B and one that travels on a B item');

-- =============================================================================================
-- 17-22. MEMBER OF A.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a7');
select is(pg_temp.approvals(), 'A1', 'a member of A reads its own request, not that of B nor one with no item');
select is(pg_temp.loose_passengers(), 'PA', 'a member of A reads the passenger of A, not those of B nor an orphan');
select is(pg_temp.ledger(), '0/0/0', 'a member of A reads no ledger and no account');
select is(pg_temp.try_text($$ with u as (update public.passengers set family_name = 'Y'
                                         where id = current_setting('t213.pb')::uuid returning 1)
                              select count(*)::text from u $$), '0',
          'a member of A cannot change a passenger of B');
select matches(pg_temp.try_text($$ insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code,
                                     related_entity_type, related_entity_id, booking_item_id, reason)
                                   values ('c2130000-0000-0000-0000-000000000001','discount_approval','pending',
                                     'booking_item','c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-0000000000e2','planted')
                                   returning 'inserted' $$), '^ERROR 42501',
          'a member of A cannot plant a request in the queue of a B booking item');
select is(pg_temp.try_text($$ select branch_id::text from public.passengers where id = current_setting('t213.pa')::uuid $$),
          'c2130000-0000-0000-0000-00000000000a', 'a passenger registered through the function belongs to the branch of its creator');

-- =============================================================================================
-- 23-28. MEMBER OF B: the owning branch is derived, and only a company-wide manager moves it.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a8');
select is(pg_temp.approvals(), 'B2', 'a member of B reads its own request only');
select is(pg_temp.loose_passengers(), 'PB,PL', 'a member of B reads its own passenger and one that travels on its item, not the orphan');
select is(pg_temp.try_text($$ select count(*)::text from public.passengers where id = 'c2130000-0000-0000-0000-0000000000f3' $$),
          '1', 'a passenger with a customer still follows that customer');
select is(pg_temp.try_text($$ insert into public.passengers (tenant_id, first_name, family_name, full_name, passenger_type_code)
                              values ('c2130000-0000-0000-0000-000000000001','PF','X','PF X','adult')
                              returning branch_id::text $$),
          'c2130000-0000-0000-0000-00000000000b', 'a passenger entered with no branch belongs to the branch of the caller');
select matches(pg_temp.try_text($$ insert into public.passengers (tenant_id, branch_id, first_name, family_name, full_name, passenger_type_code)
                                   values ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','PG','X','PG X','adult')
                                   returning 'inserted' $$), '^ERROR 42501',
          'a member of B cannot register a passenger into A');
select matches(pg_temp.try_text($$ update public.passengers set branch_id = 'c2130000-0000-0000-0000-00000000000a'
                                   where id = 'c2130000-0000-0000-0000-0000000000f1' returning 'moved' $$),
               '^ERROR 42501: only a company-wide manager may move a passenger between branches',
          'a member of B cannot move a passenger it sees through a B item into A');

-- =============================================================================================
-- 29. CONTROL: the reviewer still decides.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
select is(pg_temp.try_text($$ select 'ran' from (select app.review_finance_approval(current_setting('t213.a1')::uuid, 'approved', 'ok')) x $$)
          || '|' ||
          pg_temp.try_text($$ select approval_status_code from public.approval_requests where id = current_setting('t213.a1')::uuid $$),
          'ran|approved', 'CONTROL: the finance manager approves a request of A');

-- =============================================================================================
-- 30. RIVAL TENANT.
-- =============================================================================================
select pg_temp.as_user('c2130000-0000-0000-0000-0000000000b1');
select is(coalesce(nullif(pg_temp.approvals(), '<null>'), '-') || '|' || coalesce(nullif(pg_temp.loose_passengers(), '<null>'), '-')
          || '|' || pg_temp.ledger(), '-|-|0/0/0', 'a rival tenant reads nothing of the tenant');

reset role;
select * from finish();
rollback;
