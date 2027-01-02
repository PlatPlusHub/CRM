-- Copying a quotation: chosen lines of an earlier one become one new draft (20261227180000).
--
-- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT BUSINESS PRIVILEGE
--
-- THE FIXTURE. One company with a branch: `emp` is an employee who makes quotations, `fin` is a finance manager who
-- may not. A rival company has one owner, `riv`. Economy Umrah has a price cap of 20,000 EGP this season.
create extension if not exists pgtap with schema extensions;

begin;
select plan(45);

insert into auth.users (id, email) values ('24100000-0000-0000-0000-0000000000a1','boss@q241.test'), ('24100000-0000-0000-0000-0000000000a2','emp@q241.test'), ('24100000-0000-0000-0000-0000000000a4','riv@q241.test'), ('24100000-0000-0000-0000-0000000000a5','fin@q241.test');
insert into public.tenants (id, name, slug, status) values
  ('24100000-0000-0000-0000-000000000001','Q241 Travel','q241-travel','active'), ('24100000-0000-0000-0000-000000000002','Q241 Rival','q241-rival','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24100000-0000-0000-0000-000000000001'::uuid,'24100000-0000-0000-0000-000000000002']) t
where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('24100000-0000-0000-0000-00000000000a','24100000-0000-0000-0000-000000000001','Cairo','q241-cairo'), ('24100000-0000-0000-0000-00000000000b','24100000-0000-0000-0000-000000000002','Rival','q241-rival-branch');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('24100000-0000-0000-0000-0000000000c1','24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-00000000000a','sales','Sales'), ('24100000-0000-0000-0000-0000000000c2','24100000-0000-0000-0000-000000000002','24100000-0000-0000-0000-00000000000b','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('24100000-0000-0000-0000-000000000011','24100000-0000-0000-0000-000000000001','Boss','boss@q241.test',true,'24100000-0000-0000-0000-0000000000a1'),
  ('24100000-0000-0000-0000-000000000012','24100000-0000-0000-0000-000000000001','Emp','emp@q241.test',true,'24100000-0000-0000-0000-0000000000a2'),
  ('24100000-0000-0000-0000-000000000014','24100000-0000-0000-0000-000000000002','Riv','riv@q241.test',true,'24100000-0000-0000-0000-0000000000a4'),
  ('24100000-0000-0000-0000-000000000015','24100000-0000-0000-0000-000000000001','Fin','fin@q241.test',true,'24100000-0000-0000-0000-0000000000a5');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select tenant_id, id, case tenant_id when '24100000-0000-0000-0000-000000000001' then '24100000-0000-0000-0000-00000000000a'::uuid else '24100000-0000-0000-0000-00000000000b' end,
       case tenant_id when '24100000-0000-0000-0000-000000000001' then '24100000-0000-0000-0000-0000000000c1'::uuid else '24100000-0000-0000-0000-0000000000c2' end, true
from public.users where tenant_id in ('24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-000000000002');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u
join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
where u.tenant_id in ('24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-000000000002');
insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('24100000-0000-0000-0000-0000000000d1','24100000-0000-0000-0000-000000000001','person','Buyer','24100000-0000-0000-0000-00000000000a'), ('24100000-0000-0000-0000-0000000000d2','24100000-0000-0000-0000-000000000002','person','Rival Buyer','24100000-0000-0000-0000-00000000000b');
insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code,
  season_label, valid_from, valid_to, cap_amount, source_reference)
select '24100000-0000-0000-0000-000000000001', 'umrah', 'economy', 'EGP', 'Q241', d - 30, d + 30, 20000, 'fixture'
from (select (now() at time zone 'Africa/Cairo')::date as d) x;

create temp table k (name text primary key, id uuid not null);
grant select, insert on k to authenticated;
create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
create function pg_temp.ln(p text, p_q text, p_p text, p_d text default null) returns jsonb language sql as $$
  select jsonb_build_object('item_id', pg_temp.k(p), 'quantity', p_q, 'unit_price', p_p, 'description', p_d) $$;
create function pg_temp.items(p uuid) returns text language sql as $$
  select coalesce(string_agg(service_type_code || ' ' || trim_scale(quantity) || ' x ' || trim_scale(unit_price)
    || coalesce(' ' || description, '') || coalesce(' [' || program_category_code || ']', ''), ', '
    order by created_at, id), '') from public.quotation_items where quotation_id = p $$;
create function pg_temp.made() returns integer language sql as $$ select count(*)::integer from public.quotations $$;

insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
  ('24100000-0000-0000-0000-0000000000d3', '24100000-0000-0000-0000-000000000001', 'person', 'Cousin', '24100000-0000-0000-0000-00000000000a');

-- THE SOURCE: a sent quotation of four services for Buyer, and a second one in SAR.
reset role;
select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
insert into k select 'q', app.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP', p_valid_until => now() + interval '9 days');
insert into k select 'umrah', app.add_quotation_item(pg_temp.k('q'), 'umrah', 15000, 2, 'Ten nights', 'economy');
insert into k select 'hotel', app.add_quotation_item(pg_temp.k('q'), 'hotel', 2500.5, 2, 'Near the Haram');
insert into k select 'visa', app.add_quotation_item(pg_temp.k('q'), 'visa', 900, 2);
insert into k select 'cover', app.add_quotation_item(pg_temp.k('q'), 'insurance', 120, 2);
select app.advance_quotation(pg_temp.k('q'), 'sent', 'q241');
insert into k select 'sar', app.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'SAR');
insert into k select 'sarhotel', app.add_quotation_item(pg_temp.k('sar'), 'hotel', 400, 1);

-- COPYING.
select ok(current_user = 'authenticated' and app.has_permission('CREATE_QUOTATION'), 'the actor is a signed-in employee who may make quotations: no refusal below is a missing permission');
insert into k select 'same', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP',
  jsonb_build_array(pg_temp.ln('cover', '2', '130'), pg_temp.ln('visa', '2', '950', $d$  Tourist visa  $d$), pg_temp.ln('hotel', '3', '2600.25', $d$Near the Haram$d$), pg_temp.ln('umrah', '2', '15000', $d$Ten nights$d$)), now() + interval '20 days');
select is(pg_temp.items(pg_temp.k('same')), 'umrah 2 x 15000 Ten nights [economy], hotel 3 x 2600.25 Near the Haram, visa 2 x 950 Tourist visa, insurance 2 x 130',
  'the copy holds the four services in the order of the source, with the quantities, prices and words as typed now');
select results_eq($$ select quotation_status_code, currency_code, trim_scale(total_amount), customer_id, lead_id, created_by, valid_until, sent_at from public.quotations where id = pg_temp.k('same') $$,
  $$ values ('draft'::text, 'EGP'::text, 39960.75, '24100000-0000-0000-0000-0000000000d1'::uuid, null::uuid, '24100000-0000-0000-0000-000000000012'::uuid, now() + interval '20 days', null::timestamptz) $$,
  'it is a new draft with its own validity and total; the source''s status and sending time are not carried');
select isnt((select quotation_number from public.quotations where id = pg_temp.k('same')), (select quotation_number from public.quotations where id = pg_temp.k('q')), 'it has its own number');
select is((select quotation_status_code from public.quotations where id = pg_temp.k('q')) || ': ' || pg_temp.items(pg_temp.k('q')), 'sent: umrah 2 x 15000 Ten nights [economy], hotel 2 x 2500.5 Near the Haram, visa 2 x 900, insurance 2 x 120', 'the source did not change');
insert into k select 'other', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d3', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '0', $d$   $d$)));
select is((select customer_id::text from public.quotations where id = pg_temp.k('other')) || ' ' || pg_temp.items(pg_temp.k('other')), '24100000-0000-0000-0000-0000000000d3 visa 1 x 0', 'another customer gets only the line that was kept, a free line included and an empty description left empty');
insert into k select 'fromsar', app.copy_quotation(pg_temp.k('sar'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('sarhotel', '1', '5200')));
select is((select currency_code from public.quotation_items where quotation_id = pg_temp.k('fromsar')) || ' ' || pg_temp.items(pg_temp.k('fromsar')), 'EGP hotel 1 x 5200', 'a SAR quotation can be copied into EGP at the price typed, never at the SAR number');
insert into k select 'forged', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('hotel','1','10') || '{"service_type_code":"visa","program_category_code":"economy","total_amount":"1"}'));
select is(pg_temp.items(pg_temp.k('forged')), 'hotel 1 x 10', 'the service comes from the source line, whatever else the browser sends');
select is((select count(*)::integer from public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))), 1, 'the door in the public schema does the same');
insert into k select 'copyvisa', id from public.quotation_items where quotation_id = pg_temp.k('other');
insert into k select 'again', app.copy_quotation(pg_temp.k('other'), (select customer_id from public.quotations where id = pg_temp.k('other')), 'EGP', jsonb_build_array(pg_temp.ln('copyvisa', '1', '5')));
select is(pg_temp.items(pg_temp.k('again')), 'visa 1 x 5', 'a copy can be copied');
-- REFUSALS. Nothing below may leave a quotation behind: the number made is kept here and read again at the end.
create temp table before_refusals as select pg_temp.made() as n;
grant select on before_refusals to authenticated;
select cmp_ok((select n from before_refusals), '>', 5, 'the count of quotations is readable here');
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', null)$q$, '22023', $m$the lines to copy must be a list$m$, $w$no list is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '{}'::jsonb)$q$, '22023', $m$the lines to copy must be a list$m$, $w$an object is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[]'::jsonb)$q$, '22023', $m$a copy takes 1 to 100 lines$m$, $w$an empty copy is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', (select jsonb_agg(pg_temp.ln('visa','1','1')) from generate_series(1,101)))$q$, '22023', $m$a copy takes 1 to 100 lines$m$, $w$more than 100 lines are refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[7]'::jsonb)$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line that is not an object is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[{"item_id":"x","quantity":"1","unit_price":"1"}]'::jsonb)$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line without a real source id is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line without a quantity is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '-1', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a negative quantity is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1.005', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a quantity finer than two decimals is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '-1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a negative price is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', 'NaN')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a price that is not a number is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa','1','1',repeat('d',501))))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a description over 500 characters is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('visa', '1', '10')))$q$, '22023', $m$a source line can be copied once$m$, $w$one source line twice is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '0', '1')))$q$, 'P0001', $m$unit_price must be >= 0 and quantity > 0$m$, $w$a quantity of zero is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('sarhotel', '1', '10')))$q$, 'P0001', $m$a line to copy is not on this quotation$m$, $w$a line of another quotation is refused, and the good one with it$w$);
select throws_ok($q$select app.copy_quotation(null, '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', $m$quotation is not in your tenant$m$, $w$no source is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), null, 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$no customer is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d2', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$the rivals customer is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'XXX', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$an unknown currency is refused$w$);
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('umrah', '1', '20000.01')))$q$, '23514', $m$price above the umrah cap for category economy: 20000.0100 EGP, cap 20000.0000 EGP$m$, $w$a price over this season’s cap refuses the whole copy$w$);
reset role;
set local session_replication_role = replica;
update public.catalog_values set is_active = false where catalog_type_code = 'service_type' and code = 'insurance';
set local session_replication_role = origin;
reset role;
select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('cover', '1', '10')))$q$, '23514', null, 'a service that was switched off refuses the whole copy');
select is(pg_temp.made(), (select n from before_refusals), 'no refused copy left a quotation behind');
select lives_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('hotel', '1', '10')))$q$, 'left out, the switched-off service no longer stops the copy');
-- ONE FORM, ONE DRAFT. The same key with the same request is the first draft; with any other request it is refused.
select has_function('app', 'copy_quotation_once', 'the keyed copy exists');
insert into k select 'keyed', public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '11')), null, '24100000-0000-0000-0000-00000000f001');
create temp table before_repeat as select pg_temp.made() as n;
grant select on before_repeat to authenticated;
select is(public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '11')), null, '24100000-0000-0000-0000-00000000f001'), pg_temp.k('keyed'), 'the form sent twice opens the first draft');
select throws_ok($q$select public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '12')), null, '24100000-0000-0000-0000-00000000f001')$q$, '22023', 'idempotency key reused with a different request', 'another price under the same key is refused, not answered with the old draft');
select throws_ok($q$select public.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP', p_idempotency_key => '24100000-0000-0000-0000-00000000f001')$q$, '22023', 'idempotency key reused with a different request', 'nor can an empty quotation be made under a copy''s key');
select is(pg_temp.made(), (select n from before_repeat), 'and none of the three left another draft');
-- WHO.
reset role;
select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a5","aal":"aal2"}',true);
set local role authenticated;
select ok(not app.has_permission('CREATE_QUOTATION'), 'finance may not make quotations');
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, '42501', null, $w$someone who may not make quotations cannot copy one$w$);
reset role;
select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
set local role authenticated;
select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d2', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', $m$quotation is not in your tenant$m$, $w$the rival company cannot copy ours$w$);
select is(pg_temp.made(), 0, 'and sees none of our quotations');
reset role;
select is((select count(*)::integer from unnest(array['app.copy_quotation(uuid,uuid,text,jsonb,timestamptz)','app.copy_quotation_once(uuid,uuid,text,jsonb,timestamptz,uuid)','public.copy_quotation(uuid,uuid,text,jsonb,timestamptz,uuid)']) f
  where has_function_privilege('anon', f, 'execute') or not has_function_privilege('authenticated', f, 'execute')), 0, 'only signed-in people have the three doors');
select is((select bool_or(prosecdef) from pg_proc where proname in ('copy_quotation', 'copy_quotation_once')), false, 'all three run with the caller''s own rights');

select * from finish();
rollback;
