-- pgTAP: a phone or e-mail added to a customer later also fills the customer's own empty field (20261227190000).
--
-- Search, the duplicate check, segments and exports read that field. The rule never replaces a value and never takes a
-- number another active customer holds; adding the contact itself must succeed in every one of those cases.
create extension if not exists pgtap with schema extensions;

begin;
select plan(24);

insert into auth.users (id, email) values
  ('24200000-0000-0000-0000-0000000000a1','emp@addcontact.example'),
  ('24200000-0000-0000-0000-0000000000a2','own@addcontact.example');
insert into public.tenants (id, name, slug, status) values
  ('24200000-0000-0000-0000-000000000001','Add Contact Travel','addcontact-travel','active'),
  ('24200000-0000-0000-0000-000000000002','Add Contact Rival','addcontact-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ('24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-000000000001','Cairo','addcontact-cairo');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24200000-0000-0000-0000-0000000000c1','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-00000000000a','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('24200000-0000-0000-0000-000000000021','24200000-0000-0000-0000-000000000001','Employee','emp@addcontact.example',true,'24200000-0000-0000-0000-0000000000a1'),
  ('24200000-0000-0000-0000-000000000011','24200000-0000-0000-0000-000000000001','Owner','own@addcontact.example',true,'24200000-0000-0000-0000-0000000000a2');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select '24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000021', r.id,'tenant' from public.roles r where r.code='employee';
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select '24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000011', r.id,'tenant' from public.roles r where r.code='owner';
insert into public.user_branch_assignments (id, tenant_id, user_id, branch_id, department_id, is_primary) values
  ('24200000-0000-0000-0000-0000000000b1','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000021','24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-0000000000c1',true),
  ('24200000-0000-0000-0000-0000000000b2','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000011','24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-0000000000c1',true);
-- A rival tenant's customer sharing the phone number, for the isolation assertion.
insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone)
values ('24200000-0000-0000-0000-0000000000e9','24200000-0000-0000-0000-000000000002','person','Rival Customer','+201119998888');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"24200000-0000-0000-0000-0000000000a1"}',true);

select ok(app.has_permission('CREATE_CUSTOMER'),
  'POSITIVE CONTROL: the employee genuinely holds CREATE_CUSTOMER, so what follows is the rule and not a refusal');

create function pg_temp.made(p_name text, p_phone text default null) returns uuid language sql as
  $$select app.create_customer('person', p_name, null, null, null, p_phone, null, null, null, null, false, null, false)$$;
create function pg_temp.phone(p_id uuid) returns text language sql as $$select primary_phone from public.customers where id = p_id$$;
create temp table c as select pg_temp.made('Later Phone') as later, pg_temp.made('Own Phone', '+201240000001') as own, pg_temp.made('Shared Phone') as shared,
  pg_temp.made('Chat Only') as chat, pg_temp.made('Direct Path') as direct, pg_temp.made('No Rule') as norule;

select is(pg_temp.phone((select later from c)), null, 'POSITIVE CONTROL: the customer starts without a phone');
select is_empty($$select 1 from app.find_customer_duplicates('+201119998888')$$, 'POSITIVE CONTROL: nobody is found by the number yet');

select lives_ok($$select app.add_customer_contact_method((select later from c), 'primary_phone', '+20 111 999 8888', false)$$, 'a phone is added later');
select is(pg_temp.phone((select later from c)), '+201119998888', 'the empty field takes it, in the canonical form, though the rival company holds the same number');
select isnt_empty($$select 1 from app.find_customer_duplicates('+201119998888')$$, 'the duplicate check now finds the customer by it');

select app.add_customer_contact_method((select later from c), 'email', 'Later@Example.COM', false);
select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'an e-mail added later fills the empty e-mail field');
select app.add_customer_contact_method((select later from c), 'email', 'Second@Example.COM', true);
select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'a second e-mail never replaces it');

select app.add_customer_contact_method((select own from c), 'primary_phone', '+201240000002', true);
select is(pg_temp.phone((select own from c)), '+201240000001', 'a value already there is never replaced, even by a contact marked primary');

select app.add_customer_contact_method((select chat from c), 'whatsapp', '+201240000003', true);
select app.add_customer_contact_method((select chat from c), 'secondary_phone', '+201240000004', true);
select is(pg_temp.phone((select chat from c)), null, 'a WhatsApp number or a second phone is not the customer''s own phone');

select lives_ok($$select app.add_customer_contact_method((select shared from c), 'primary_phone', '+201119998888', true)$$,
  'a number another customer holds can still be added to the list');
select is(pg_temp.phone((select shared from c)), null, 'and the field stays empty: one holder until a person approves the duplicate');
select is((select value from public.customer_contact_methods where customer_id = (select shared from c)), '+201119998888', 'while the list keeps it');
select is(pg_temp.phone((select later from c)), '+201119998888', 'and the first holder is untouched');

insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value)
  values ('24200000-0000-0000-0000-000000000001', (select direct from c), 'primary_phone', '+201240000005');
select is(pg_temp.phone((select direct from c)), '+201240000005', 'the rule is on the table: a direct insert fills the field too');

-- A CORRECTION of a contact changes the list only: nothing says who typed the number on the customer.
create function pg_temp.correct(p_id uuid, p_type text, p_old text, p_new text) returns bigint language sql as $$
  with u as (update public.customer_contact_methods set value = p_new where customer_id = p_id and contact_method_type_code = p_type and value = p_old returning 1) select count(*) from u $$;
select app.add_customer_contact_method((select own from c), 'primary_phone', '+201240000001', false);
select is(pg_temp.correct((select own from c), 'primary_phone', '+201240000001', '+201119998888'), 1::bigint, 'POSITIVE CONTROL: a contact with the customer''s own number is corrected to another customer''s');
select is(pg_temp.phone((select own from c)), '+201240000001', 'the number typed on the customer is not emptied');
select is(pg_temp.correct((select own from c), 'primary_phone', '+201119998888', '+201240000099'), 1::bigint, 'and corrected again, to a free one');
select is(pg_temp.phone((select own from c)), '+201240000001', '...is not replaced');
select pg_temp.correct((select later from c), 'email', 'later@example.com', 'right@example.com');
select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'nor is an e-mail');
select ok(not has_function_privilege('authenticated', 'app.fill_customer_field_from_added_contact()', 'execute')
  and not has_function_privilege('anon', 'app.fill_customer_field_from_added_contact()', 'execute'), 'nobody may call the trigger function');
select ok(not (select prosecdef from pg_proc where oid = 'app.fill_customer_field_from_added_contact()'::regprocedure), 'and it runs as the caller, never with more rights');

reset role;
select is((select primary_phone from public.customers where id = '24200000-0000-0000-0000-0000000000e9'), '+201119998888', 'the rival company''s customer is untouched');
drop trigger customer_contact_methods_fill_customer_field on public.customer_contact_methods;
insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value)
  values ('24200000-0000-0000-0000-000000000001', (select norule from c), 'primary_phone', '+201240000006');
select is(pg_temp.phone((select norule from c)), null, 'DEFECT INJECTION: without the trigger the field stays empty, so the tests above prove the trigger');

select * from finish();
rollback;
