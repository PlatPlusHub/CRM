-- A finance approval holds for the price that was reviewed, and for no other.
-- FOUND (at 597fef5): a request stored no price and its review read the item without holding it, so a price
-- changed after the request (or during the review) was approved unseen.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(130);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- An item's requirement and approval, for example 'true/approved'.
create function pg_temp.gate(p_key text) returns text language sql as $$
  select finance_approval_required || '/' || coalesce(finance_approval_status_code, 'none')
  from public.booking_items where id = current_setting('l.' || p_key)::uuid;
$$;
-- A new item on the test booking and a waiting approval request for it, both kept under one key.
create function pg_temp.ask(p_key text, p_cost numeric, p_sell numeric) returns void language sql as $$
  select set_config('l.' || p_key, app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', p_cost, p_sell)::text, true);
  select set_config('r.' || p_key, app.request_finance_approval(current_setting('l.' || p_key)::uuid)::text, true);
$$;
create function pg_temp.review(p_key text, p_decision text) returns text language sql as $$
  select app.review_finance_approval(current_setting('r.' || p_key)::uuid, p_decision);
$$;
-- A request's status and the price a person may read on it, for example 'pending 150.0000 EGP'.
create function pg_temp.req(p_key text) returns text language sql as $$
  select approval_status_code || ' ' || coalesce(requested_selling_amount::text, '-') || ' ' || coalesce(requested_currency_code, '-')
  from public.approval_requests where id = current_setting('r.' || p_key)::uuid;
$$;
-- An item's stored price, for example '150/100/EGP': the cost is private, so the owner of the test reads it.
create function pg_temp.price(p_key text) returns text language sql security definer as $$
  select selling_amount::int || '/' || cost_amount::int || '/' || currency_code
  from public.booking_items where id = current_setting('l.' || p_key)::uuid;
$$;
-- Asks again for an item that already has a request.
create function pg_temp.again(p_key text) returns void language sql as $$
  select set_config('r2.' || p_key, app.request_finance_approval(current_setting('l.' || p_key)::uuid)::text, true);
$$;
-- Who asked and who decided, for example 'Seller/Finance'.
create function pg_temp.people(p_key text) returns text language sql security definer as $$
  select coalesce(q.full_name, '-') || '/' || coalesce(d.full_name, '-')
  from public.approval_requests a
  left join public.users q on q.id = a.requested_by
  left join public.users d on d.id = a.reviewed_by
  where a.id = current_setting('r.' || p_key)::uuid;
$$;
-- A whole request, read as the owner of the test: its cost is private too.
create function pg_temp.request_row(p_key text) returns public.approval_requests language sql security definer as $$
  select a from public.approval_requests a where a.id = current_setting('r.' || p_key)::uuid;
$$;
-- The withdrawals logged for a request or its item.
create function pg_temp.withdrawals(p_key text) returns table (actor text, previous_state text, new_state text) language sql security definer as $$
  select u.full_name, e.previous_state, e.new_state
  from public.events e join public.users u on u.id = e.actor_user_id
  where e.event_type_code = 'finance_approval_cancelled'
    and e.entity_id in (current_setting('l.' || p_key)::uuid, current_setting('r.' || p_key)::uuid);
$$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('c2280000-0000-0000-0000-0000000000a1','seller228@example.com'),
  ('c2280000-0000-0000-0000-0000000000a2','finance228@example.com'),
  ('c2280000-0000-0000-0000-0000000000a3','emp228@example.com'),
  ('c2280000-0000-0000-0000-0000000000b1','rival228@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2280000-0000-0000-0000-000000000001','Approval Travel','approval-travel-228','active','EGP'),
  ('c2280000-0000-0000-0000-000000000002','Rival Travel','rival-travel-228','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000002');
-- The people who act come last: a function that takes any user instead of the caller then names the wrong one.
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2280000-0000-0000-0000-000000000021','c2280000-0000-0000-0000-000000000002','Rival','rival228@example.com',true,'c2280000-0000-0000-0000-0000000000b1'),
  ('c2280000-0000-0000-0000-000000000013','c2280000-0000-0000-0000-000000000001','Emp','emp228@example.com',true,'c2280000-0000-0000-0000-0000000000a3'),
  ('c2280000-0000-0000-0000-000000000011','c2280000-0000-0000-0000-000000000001','Seller','seller228@example.com',true,'c2280000-0000-0000-0000-0000000000a1'),
  ('c2280000-0000-0000-0000-000000000012','c2280000-0000-0000-0000-000000000001','Finance','finance228@example.com',true,'c2280000-0000-0000-0000-0000000000a2');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2280000-0000-0000-0000-000000000001'::uuid,'c2280000-0000-0000-0000-000000000011'::uuid,'senior_employee'),
             ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000012','finance_manager'),
             ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000013','employee'),
             ('c2280000-0000-0000-0000-000000000002','c2280000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;
insert into public.branches (id, tenant_id, name, slug) values
  ('c2280000-0000-0000-0000-0000000000e1','c2280000-0000-0000-0000-000000000001','HQ','spec228-hq');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2280000-0000-0000-0000-0000000000f1','c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-0000000000e1','sales','Sales');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select 'c2280000-0000-0000-0000-000000000001', u, 'c2280000-0000-0000-0000-0000000000e1', 'c2280000-0000-0000-0000-0000000000f1', true
from unnest(array['c2280000-0000-0000-0000-000000000011','c2280000-0000-0000-0000-000000000012','c2280000-0000-0000-0000-000000000013']::uuid[]) as u;

select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
set local role authenticated;
select set_config('l.c', app.create_customer('person','Approval Customer', p_primary_phone=>'+20100000228')::text, true);
select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Approval trip',
  p_branch_id=>'c2280000-0000-0000-0000-0000000000e1', p_department_id=>'c2280000-0000-0000-0000-0000000000f1')::text, true);
select pg_temp.ask(k, 100, 150)
from unnest(array['same','sell','cost','cur','direct','again','late','back','fixed','legacy','legacy2']) as k;
select pg_temp.ask('zero', 0, 0);

-- 1-6. A request keeps the price it asks about; its cost stays private.
select is(pg_temp.req('same'), 'pending 150.0000 EGP', 'the request keeps the selling price and the currency');
select throws_ok($$select requested_cost_amount from public.approval_requests$$, '42501', null, 'the seller cannot read the cost on a request');
select lives_ok($$select id, reason, payload from public.approval_requests$$, 'every other column is still readable');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select throws_ok($$select requested_cost_amount from public.approval_requests$$, '42501', null, 'nor can the reviewer, except where cost is shown on purpose');
reset role;
select set_config('request.jwt.claims','',true);
select is((select requested_cost_amount from public.approval_requests where id = current_setting('r.same')::uuid), 100.0000, 'the cost is kept');
select ok(not has_function_privilege('public', 'app.bind_finance_approval_price()', 'execute'), 'the trigger function is not executable by public');

-- 7-10. The unchanged price is approved, and decision and item agree.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.review('same', 'approved'), 'approved', 'the unchanged price is approved');
select is(pg_temp.req('same'), 'approved 150.0000 EGP', 'the request is approved for that price');
select is(pg_temp.gate('same'), 'true/approved', 'and the item agrees');
select ok((select cost_locked_at is not null from public.booking_items where id = current_setting('l.same')::uuid), 'and its cost is locked');

-- 11-22. A selling price, a cost or a currency changed after the request: nothing is approved.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
update public.booking_items set selling_amount = 120 where id = current_setting('l.sell')::uuid;
update public.booking_items set cost_amount = 140 where id = current_setting('l.cost')::uuid;
update public.booking_items set currency_code = 'USD' where id = current_setting('l.cur')::uuid;
update public.booking_items set selling_amount = 120 where id = current_setting('l.direct')::uuid;
select is(pg_temp.price('sell') || ' ' || pg_temp.price('cost') || ' ' || pg_temp.price('cur'),
          '120/100/EGP 150/140/EGP 150/100/USD', 'the seller changed the three prices');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select throws_ok($$select pg_temp.review('sell', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed selling price is not approved');
select throws_ok($$select pg_temp.review('cost', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed cost is not approved');
select throws_ok($$select pg_temp.review('cur', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed currency is not approved');
select throws_ok($$update public.approval_requests set approval_status_code = 'approved' where id = current_setting('r.direct')::uuid$$,
  '23514', 'the price has changed since this approval was requested: ask for approval again', 'nor by writing the request directly');
select is(pg_temp.req('sell'), 'pending 150.0000 EGP', 'the refused request still waits, with the price it asked about');
select is(pg_temp.gate('sell'), 'true/pending', 'its item still waits');
select is(pg_temp.gate('cost'), 'true/pending', 'so does the item with the changed cost');
select is(pg_temp.gate('cur'), 'true/pending', 'and the item with the changed currency');
select ok((select bool_and(cost_locked_at is null) from public.booking_items
           where id in (current_setting('l.sell')::uuid, current_setting('l.cost')::uuid, current_setting('l.cur')::uuid)), 'no cost was locked');
reset role;
select set_config('request.jwt.claims','',true);
select is((select count(*)::int from public.events where event_type_code = 'finance_approval_approved'
           and entity_id in (current_setting('l.sell')::uuid, current_setting('l.cost')::uuid, current_setting('l.cur')::uuid)), 0, 'and no approval was recorded');
select is((select count(*)::int from public.events where event_type_code = 'finance_approval_approved'
           and entity_id = current_setting('l.same')::uuid), 1, 'while the good approval was recorded once');

-- 23-31. Asking again replaces the old request in one step, and the new price can be approved.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$select app.request_finance_approval(current_setting('l.again')::uuid)$$, 'P0001', 'a finance approval request is already pending for this booking item', 'a second request for the same price is refused');
update public.booking_items set selling_amount = 170 where id = current_setting('l.again')::uuid;
select set_config('r.old', current_setting('r.again'), true);
select lives_ok($$select set_config('r.again', app.request_finance_approval(current_setting('l.again')::uuid)::text, true)$$, 'after a change the seller asks again');
select is(pg_temp.req('old'), 'cancelled 150.0000 EGP', 'the old request is closed');
select is(pg_temp.req('again'), 'pending 170.0000 EGP', 'the new one asks about the new price');
select is((select count(*)::int from public.approval_requests where booking_item_id = current_setting('l.again')::uuid and approval_status_code = 'pending'), 1, 'exactly one request waits');
reset role;
select set_config('request.jwt.claims','',true);
select is((select count(*)::int from public.events where event_type_code = 'finance_approval_cancelled' and entity_id = current_setting('l.again')::uuid
           and actor_user_id = 'c2280000-0000-0000-0000-000000000011' and payload ->> 'price_changed' = 'true'
           and payload ->> 'approval_request_id' = current_setting('r.old')), 1, 'the log says who replaced it and why');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$select pg_temp.review('old', 'approved')$$, 'P0001', 'only a pending finance approval can be reviewed (is cancelled)', 'the closed request cannot be approved');
select is(pg_temp.review('again', 'approved'), 'approved', 'the new price is approved');
select is(pg_temp.gate('again'), 'true/approved', 'and its item agrees');

-- 32-36. A stale request can still be rejected, and a price put back is the price that was reviewed.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
update public.booking_items set selling_amount = 90 where id = current_setting('l.late')::uuid;
update public.booking_items set selling_amount = 90 where id = current_setting('l.back')::uuid;
update public.booking_items set selling_amount = 150 where id = current_setting('l.back')::uuid;
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select is(pg_temp.review('late', 'rejected'), 'rejected', 'a request with a changed price can be rejected');
select is(pg_temp.gate('late'), 'true/rejected', 'its item agrees');
select throws_ok($$select pg_temp.review('late', 'approved')$$, 'P0001', 'only a pending finance approval can be reviewed (is rejected)', 'a second decision is refused');
select is(pg_temp.review('back', 'approved'), 'approved', 'a price put back to the reviewed one is approved');
select is(pg_temp.gate('back'), 'true/approved', 'and its item agrees');

-- 37-42. The price on a request is the database's, and nobody edits it afterwards.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
select set_config('l.sent', app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', 100, 150)::text, true);
insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id,
                                      requested_selling_amount, requested_cost_amount, requested_currency_code) values
  ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking_item',current_setting('l.sent')::uuid,current_setting('l.sent')::uuid,1,1,'USD'),
  ('c2280000-0000-0000-0000-000000000001','discount_approval','pending','booking_item',current_setting('l.sent')::uuid,current_setting('l.sent')::uuid,1,1,'USD');
reset role;
select set_config('request.jwt.claims','',true);
select is((select requested_selling_amount::int || '/' || requested_cost_amount::int || '/' || requested_currency_code
           from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'finance_execution_approval'),
          '150/100/EGP', 'a price sent by the caller is replaced by the real one');
select is((select num_nonnulls(requested_selling_amount, requested_cost_amount, requested_currency_code)
           from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval'),
          0, 'another kind of request carries no price');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$update public.approval_requests set requested_selling_amount = 1 where id = current_setting('r.fixed')::uuid$$,
  '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'the price on a request cannot be edited');
select throws_ok($$update public.approval_requests set requested_cost_amount = 1 where id = current_setting('r.fixed')::uuid$$,
  '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor its cost');
select throws_ok($$update public.approval_requests set requested_currency_code = 'USD' where id = current_setting('r.fixed')::uuid$$,
  '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor its currency');
select throws_ok($$update public.approval_requests set booking_item_id = current_setting('l.sent')::uuid where id = current_setting('r.fixed')::uuid$$,
  '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'a request cannot be moved to another item');
select throws_ok($$update public.approval_requests set approval_type_code = 'discount_approval' where id = current_setting('r.fixed')::uuid$$,
  '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor turned into another kind');

-- 43-54. Who may not decide, and another company touches nothing.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
select throws_ok($$select pg_temp.review('fixed', 'approved')$$, '42501', 'permission denied: APPROVE_FINANCE', 'the seller cannot approve');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
select throws_ok($$select pg_temp.review('fixed', 'approved')$$, '42501', 'permission denied: APPROVE_FINANCE', 'an employee cannot approve');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
select throws_ok($$select pg_temp.review('fixed', 'approved')$$, 'P0001', 'finance approval request is not in your tenant', 'another company cannot approve');
select throws_ok($$select app.request_finance_approval(current_setting('l.fixed')::uuid)$$, 'P0001', 'booking item is not in your tenant', 'nor ask');
select is((select count(*)::int from public.approval_requests), 0, 'nor see a request');
-- The price moves first, so an insert that reached the replacement would close the waiting request.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
update public.booking_items set selling_amount = 160 where id = current_setting('l.fixed')::uuid;
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
select throws_ok($$insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
  values ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking_item',current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid)$$,
  null, null, 'a request written into another company is refused');
select throws_ok($$insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
  values ('c2280000-0000-0000-0000-000000000002','finance_execution_approval','pending','booking_item',current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid)$$,
  null, null, 'so is one of its own that names another company''s item');
update public.approval_requests set approval_status_code = 'approved' where id = current_setting('r.fixed')::uuid;
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'the waiting request is untouched');
select is(pg_temp.gate('fixed'), 'true/pending', 'and so is its item');
select is((select count(*)::int from public.approval_requests where booking_item_id = current_setting('l.fixed')::uuid), 1, 'and no request was added');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2', 'aal1');
select throws_ok($$select pg_temp.review('fixed', 'rejected')$$, null, null, 'a reviewer without the second sign-in step decides nothing');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'and the request still waits');

-- 55-61. A request made before prices were kept: never approved, but rejected or replaced.
reset role;
select set_config('request.jwt.claims','',true);
update public.approval_requests set requested_selling_amount = null, requested_cost_amount = null, requested_currency_code = null
where id in (current_setting('r.legacy')::uuid, current_setting('r.legacy2')::uuid);
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.req('legacy'), 'pending - -', 'an older request carries no price');
select throws_ok($$select pg_temp.review('legacy', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'it cannot be approved');
select is(pg_temp.review('legacy2', 'rejected'), 'rejected', 'it can be rejected');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
select set_config('r.old', current_setting('r.legacy'), true);
select lives_ok($$select set_config('r.legacy', app.request_finance_approval(current_setting('l.legacy')::uuid)::text, true)$$, 'and the seller can ask again');
select is(pg_temp.req('old'), 'cancelled - -', 'which closes the older request');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select is(pg_temp.review('legacy', 'approved'), 'approved', 'the new one is approved');
select is(pg_temp.gate('legacy'), 'true/approved', 'and its item agrees');

-- 62-67. A free service keeps today's behaviour; a price that is not a number never reaches a request.
select is(pg_temp.req('zero'), 'pending 0.0000 EGP', 'a free service asks with its price of zero');
select is(pg_temp.review('zero', 'approved'), 'approved', 'and is approved');
select is(pg_temp.gate('zero'), 'true/approved', 'its item agrees');
reset role;
select set_config('request.jwt.claims','',true);
select throws_ok($$update public.approval_requests set requested_selling_amount = 'NaN' where id = current_setting('r.fixed')::uuid$$, '23514', null, 'a request refuses a price that is not a number');
select throws_ok($$update public.approval_requests set requested_currency_code = null where id = current_setting('r.fixed')::uuid$$, '23514', null, 'a request keeps its price and its currency together');
select is((select count(*)::int from (select 1 from public.approval_requests where approval_type_code = 'finance_execution_approval' and approval_status_code = 'pending'
           group by booking_item_id having count(*) > 1) d), 0, 'no item has two waiting requests');

-- 69-78. Asking again: only a waiting finance request with another price is closed, and by the person who asks.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
set local role authenticated;
select lives_ok($$select pg_temp.again('cost')$$, 'an item whose cost changed can be asked for again');
select is(pg_temp.req('cost'), 'cancelled 150.0000 EGP', 'its old request is closed');
select is(pg_temp.people('cost'), 'Seller/Seller', 'by the person who asked again');
select lives_ok($$select pg_temp.again('late')$$, 'a refused item can be asked for again');
select is(pg_temp.req('late'), 'rejected 150.0000 EGP', 'the refused request stays refused');
update public.booking_items set selling_amount = 160 where id = current_setting('l.sent')::uuid;
select lives_ok($$select pg_temp.again('sent')$$, 'an item with two kinds of request can be asked for again');
select is((select string_agg(approval_type_code || ':' || approval_status_code, ' ' order by approval_type_code, approval_status_code)
           from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid),
  'discount_approval:pending finance_execution_approval:cancelled finance_execution_approval:pending',
  'only the finance request is closed, the discount request still waits');
select pg_temp.ask(k, 100, 150) from unnest(array['drop','help','boxed','dead']) as k;

-- The person who may ask may also withdraw (ADR-0020), and nothing more than that.
select throws_ok($$update public.booking_items set finance_approval_status_code = 'cancelled' where id = current_setting('l.drop')::uuid$$,
  '42501', 'permission denied: APPROVE_FINANCE', 'the item alone cannot be marked withdrawn while its request waits');
select throws_ok(format($$select pg_temp.review('drop', %L)$$, d), '42501', 'permission denied: APPROVE_FINANCE', 'the seller cannot make it ' || d)
from unnest(array['approved','rejected']) as d;
select is(pg_temp.gate('drop') || ' ' || pg_temp.req('drop'), 'true/pending pending 150.0000 EGP', 'a refused try leaves both waiting');
select set_config('v.drop', (select (to_jsonb(a) - 'approval_status_code' - 'reviewed_by' - 'reviewed_at')::text
  from pg_temp.request_row('drop') as a), true);
select is(pg_temp.review('drop', 'cancelled'), 'cancelled', 'the seller may withdraw a waiting request');
select is(pg_temp.gate('drop') || ' ' || pg_temp.req('drop'), 'true/cancelled cancelled 150.0000 EGP', 'the item and its request agree');
select is(pg_temp.people('drop'), 'Seller/Seller', 'the request names who withdrew it');
select is((select (to_jsonb(a) - 'approval_status_code' - 'reviewed_by' - 'reviewed_at')::text from pg_temp.request_row('drop') as a),
  current_setting('v.drop'), 'a withdrawal changes nothing else on the request');
select ok((select reviewed_at is not null from pg_temp.request_row('drop')), 'and says when');
select throws_ok($$select pg_temp.review('drop', 'cancelled')$$, 'P0001', 'only a pending finance approval can be reviewed (is cancelled)',
  'a withdrawn request is final');
select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.drop')::uuid)$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'also for the helper');
select throws_ok(format($$update public.booking_items set finance_approval_status_code = %L where id = current_setting('l.drop')::uuid$$, d),
  '42501', 'permission denied: APPROVE_FINANCE', 'a withdrawal does not open the way to ' || d)
from unnest(array['approved','rejected']) as d;
select app.advance_booking_item(current_setting('l.drop')::uuid, st) from unnest(array['pending','confirmed']) as st;
select throws_ok($$select app.advance_booking_item(current_setting('l.drop')::uuid, 'in_progress')$$, 'P0001',
  'execution blocked: finance approval is required and not approved for this booking item', 'a withdrawn request does not let the service start');
select lives_ok($$select pg_temp.again('drop')$$, 'the seller may ask again after a withdrawal');
select is(pg_temp.gate('drop'), 'true/pending', 'and the item waits again');
select set_config('l.b1', current_setting('l.b'), true);
select set_config('l.b', app.create_booking(p_customer_id => current_setting('l.c')::uuid, p_title => 'Closed trip',
  p_branch_id => 'c2280000-0000-0000-0000-0000000000e1', p_department_id => 'c2280000-0000-0000-0000-0000000000f1')::text, true);
select pg_temp.ask(k, 100, 150) from unnest(array['shut','shut2']) as k;
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'a colleague cannot withdraw it');
select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'nor through the helper');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, 'P0001', 'finance approval request is not in your tenant',
  'another company cannot withdraw it');
select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'nor through the helper: another company');
-- The helper closes a waiting finance request only.
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
select throws_ok($$select app.close_withdrawn_finance_request((select id from public.approval_requests
    where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval'))$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'the helper leaves another kind of request alone');
select lives_ok($$select app.close_withdrawn_finance_request(current_setting('r.help')::uuid)$$, 'the seller may call the helper for the own item');
select is(pg_temp.gate('help') || ' ' || pg_temp.req('help'), 'true/pending cancelled 150.0000 EGP', 'which leaves the service blocked');
-- The item now waits with no request behind it: the seller's way past APPROVE_FINANCE is the withdrawal alone.
select throws_ok($$update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.help')::uuid$$,
  '42501', 'permission denied: APPROVE_FINANCE', 'the seller does not approve it by hand');
select throws_ok($$update public.booking_items set finance_approval_status_code = 'rejected' where id = current_setting('l.help')::uuid$$,
  '42501', 'permission denied: APPROVE_FINANCE', 'nor reject it by hand');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
select lives_ok($$update public.booking_items set finance_approval_status_code = 'cancelled' where id = current_setting('l.help')::uuid$$,
  'finance may clear it, as before');
select is(pg_temp.gate('help'), 'true/cancelled', 'and it stays blocked');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
select lives_ok($$select pg_temp.again('help')$$, 'and the seller may ask again');
insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
  values ('c2280000-0000-0000-0000-000000000001','discount_approval','pending','booking_item',current_setting('l.help')::uuid,current_setting('l.help')::uuid);
select is(app.review_finance_approval(current_setting('r2.help')::uuid, 'cancelled') || ' ' || pg_temp.gate('help'), 'cancelled true/cancelled',
  'a waiting discount request does not hold up the withdrawal');

-- Finance: what it may and may not do, and nothing is approved on a closed item or booking.
reset role;
select set_config('request.jwt.claims', '', true);
update public.booking_items set is_archived = true where id = current_setting('l.boxed')::uuid;
update public.booking_items set base_status_code = 'cancelled' where id = current_setting('l.dead')::uuid;
update public.bookings set is_archived = true where id = current_setting('l.b')::uuid;
-- The seller loses the key for a moment, and the employee gets one service of their own.
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect)
  select 'c2280000-0000-0000-0000-000000000001', 'c2280000-0000-0000-0000-000000000011', id, 'deny' from public.permissions where key = 'CREATE_BOOKING_ITEM';
update public.booking_items set operational_owner_user_id = 'c2280000-0000-0000-0000-000000000013' where id = current_setting('l.help')::uuid;
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$update public.booking_items set finance_approval_status_code = 'pending' where id = current_setting('l.help')::uuid$$,
  '42501', 'permission denied: CREATE_BOOKING_ITEM', 'without the key an item is not sent for approval by hand');
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
  'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'an own service gives no hold on the request of another');
reset role;
select set_config('request.jwt.claims', '', true);
delete from public.user_permission_grants where user_id = 'c2280000-0000-0000-0000-000000000011' and effect = 'deny';
select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$select app.request_finance_approval(current_setting('l.fixed')::uuid)$$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'finance does not ask');
select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'nor withdraw');
select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501', 'permission denied: CREATE_BOOKING_ITEM',
  'nor through the helper: finance');
with u as (update public.approval_requests set reason = 'Please check the hotel' where id = current_setting('r.fixed')::uuid returning reason)
select is((select reason from u), 'Please check the hotel', 'the reason of a waiting request may still be completed');
select lives_ok($$update public.approval_requests set approval_status_code = 'pending' where id = current_setting('r.fixed')::uuid$$,
  'and saving it with the same status changes nothing');
with u as (update public.approval_requests set approval_status_code = 'approved'
           where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval' returning approval_status_code)
select is((select approval_status_code from u), 'approved', 'another kind of request is decided without the finance price check');
select throws_ok(format($$update public.approval_requests set approval_status_code = 'approved' where id = %L$$, current_setting('r.' || k)),
  '23514', 'cannot approve a request for a terminal/archived booking item or booking', 'no direct approval: ' || k)
from unnest(array['boxed','dead','shut']) as k;
select throws_ok(format($$select pg_temp.review(%L, 'approved')$$, k), 'P0001',
  'cannot approve finance for a terminal/archived booking item or booking', 'no approval through the function: ' || k)
from unnest(array['boxed','dead','shut']) as k;
select is(pg_temp.review('dead', 'rejected'), 'rejected', 'a request on a closed item can still be refused');
select is(pg_temp.people('same'), 'Seller/Finance', 'a request names who asked and who decided');
reset role;
select set_config('request.jwt.claims', '', true);
select is(pg_temp.gate('same'), 'true/approved', 'none of this touched another item');

-- What the log says, and who the functions run as.
select is((select string_agg(distinct event_type_code || ':' || severity_code, ' ' order by event_type_code || ':' || severity_code)
           from public.events where tenant_id = 'c2280000-0000-0000-0000-000000000001' and event_type_code like 'finance_approval_%'),
  'finance_approval_approved:critical finance_approval_cancelled:warning finance_approval_rejected:warning finance_approval_requested:info',
  'each step is logged with its weight');
select is((select count(*)::int from public.events where tenant_id = 'c2280000-0000-0000-0000-000000000001'
           and event_type_code like 'finance_approval_%' and payload->>'approval_type_code' is distinct from 'finance_execution_approval'),
  0, 'and names the kind of request');
select is((select previous_state from public.events where event_type_code = 'finance_approval_requested'
           and entity_id in (current_setting('l.late')::uuid, current_setting('r2.late')::uuid) order by seq desc limit 1),
  'rejected', 'asking again after a refusal says what stood before');
select is((select string_agg(proname || ':' || prosecdef, ' ' order by proname) from pg_proc
           where pronamespace = 'app'::regnamespace and proname in ('bind_finance_approval_price','close_withdrawn_finance_request',
             'guard_approval_request_decision','guard_booking_item_financials','request_finance_approval','review_finance_approval')),
  'bind_finance_approval_price:true close_withdrawn_finance_request:true guard_approval_request_decision:true'
    || ' guard_booking_item_financials:false request_finance_approval:false review_finance_approval:false',
  'only the price reader, the withdrawal and the decision guard act past the caller');
select ok(not has_function_privilege('anon', 'app.close_withdrawn_finance_request(uuid)', 'execute')
  and has_function_privilege('authenticated', 'app.close_withdrawn_finance_request(uuid)', 'execute'), 'and the withdrawal is for signed-in members only');
select is((select string_agg(e.actor || ' ' || e.previous_state || '>' || e.new_state, ', ') from pg_temp.withdrawals('drop') as e),
  'Seller pending>cancelled', 'a withdrawal is logged once, with who did it');

-- Outside a session (imports, repairs): the price is still the real one, and a decided request may be corrected.
with i as (insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
           values ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','cancelled','booking_item',
                   current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid) returning requested_selling_amount::int || '/' || requested_currency_code as price)
select is((select price from i), '160/EGP', 'a request written outside a session carries the price of its item');
select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'a closed request does not close a waiting one');
with u as (update public.approval_requests set approval_status_code = 'cancelled' where id = current_setting('r.same')::uuid returning approval_status_code)
select is((select approval_status_code from u), 'cancelled', 'a repair outside a session may correct a decided request');

select * from finish();
rollback;
