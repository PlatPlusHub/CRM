-- F1 item 19 (2026-12-20): one cancellation action that cancels a booking item and records the customer refund and
-- the supplier refund together, and a settlement read that shows the supplier penalty and the agency's result.
-- FOUND (local stack at 58a54f4): a cancellation and its refunds were separate actions with no link between the
-- supplier's refund and the item's cost, so the penalty and the agency's loss or fee were not visible anywhere.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(35);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- One line per refund of an item: direction:has customer:has supplier:booking linked:amount:status.
create function pg_temp.refunds(p uuid) returns text language sql as $$
  select string_agg(r.payment_direction_code || ':' || (r.customer_id is not null) || ':' || (r.supplier_id is not null)
                    || ':' || (r.booking_id = 'c2200000-0000-0000-0000-0000000000f1') || ':' || trim_scale(r.amount)
                    || ':' || r.refund_status_code, ' | ' order by r.refund_status_code, r.payment_direction_code)
  from public.refunds r where r.booking_item_id = p;
$$;
-- One line per settlement row: item suffix:status:selling:cost:customer:supplier:penalty:result.
create function pg_temp.settlement(p uuid) returns text language sql as $$
  select string_agg(right(s.booking_item_id::text, 3) || ':' || s.base_status_code || ':' || trim_scale(s.selling_amount)
                    || ':' || coalesce(trim_scale(s.cost_amount)::text, '-') || ':' || trim_scale(s.customer_refund)
                    || ':' || trim_scale(s.supplier_refund) || ':' || coalesce(trim_scale(s.supplier_penalty)::text, '-')
                    || ':' || coalesce(trim_scale(s.agency_result)::text, '-'), ' | ')
  from public.cancellation_settlement(p) s;
$$;
grant execute on function pg_temp.settlement(uuid) to authenticated;

insert into auth.users (id, email) values
  ('c2200000-0000-0000-0000-0000000000a1','owner220@example.com'),
  ('c2200000-0000-0000-0000-0000000000a2','emp220@example.com'),
  ('c2200000-0000-0000-0000-0000000000a3','fin220@example.com'),
  ('c2200000-0000-0000-0000-0000000000b1','rival220@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2200000-0000-0000-0000-000000000001','Cancel Travel','cancel-travel-220','active','EGP'),
  ('c2200000-0000-0000-0000-000000000002','Rival Travel','rival-travel-220','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-000000000001','Cairo','cairo'),
  ('c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2200000-0000-0000-0000-0000000000c1','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
  ('c2200000-0000-0000-0000-0000000000c3','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-000000000001','Owner','owner220@example.com',true,'c2200000-0000-0000-0000-0000000000a1'),
  ('c2200000-0000-0000-0000-000000000012','c2200000-0000-0000-0000-000000000001','Emp','emp220@example.com',true,'c2200000-0000-0000-0000-0000000000a2'),
  ('c2200000-0000-0000-0000-000000000013','c2200000-0000-0000-0000-000000000001','Fin','fin220@example.com',true,'c2200000-0000-0000-0000-0000000000a3'),
  ('c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-000000000002','Rival','rival220@example.com',true,'c2200000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
from (values ('c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-000000000011'::uuid,'c2200000-0000-0000-0000-00000000000a'::uuid,'c2200000-0000-0000-0000-0000000000c1'::uuid),
             ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000012','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
             ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000013','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
             ('c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000012','employee'),
             ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000013','finance_manager'),
             ('c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2200000-0000-0000-0000-0000000000d1','c2200000-0000-0000-0000-000000000001','person','Cancel Customer'),
  ('c2200000-0000-0000-0000-0000000000d2','c2200000-0000-0000-0000-000000000002','person','Rival Customer');
insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
  ('c2200000-0000-0000-0000-0000000000e1','c2200000-0000-0000-0000-000000000001','airline','Cancel Air'),
  ('c2200000-0000-0000-0000-0000000000e2','c2200000-0000-0000-0000-000000000002','airline','Rival Air');
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
  ('c2200000-0000-0000-0000-0000000000f1','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1','c2200000-0000-0000-0000-0000000000d1','confirmed','Umrah group','F220-1','c2200000-0000-0000-0000-000000000012'),
  ('c2200000-0000-0000-0000-0000000000f2','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3','c2200000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F220-2','c2200000-0000-0000-0000-000000000021');

-- 101 the main case; 102 no supplier; 103 and 104 already cancelled; 105 completed; 106 archived; 107 no-show;
-- 108 stays live; 201 the rival's.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    supplier_id, selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
    sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
select v.id, v.tid, v.bid, 'umrah', v.st, 'EGP', v.sup, v.sell, v.cost, v.uid, v.br, v.dep, v.uid, v.br, v.dep
from (values
  ('c2200000-0000-0000-0000-000000000101'::uuid,'c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-0000000000f1'::uuid,'confirmed','c2200000-0000-0000-0000-0000000000e1'::uuid,1000::numeric,800::numeric,'c2200000-0000-0000-0000-000000000011'::uuid,'c2200000-0000-0000-0000-00000000000a'::uuid,'c2200000-0000-0000-0000-0000000000c1'::uuid),
  ('c2200000-0000-0000-0000-000000000102','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed',null,500,400,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000103','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','cancelled','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000104','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','cancelled','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000105','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','completed','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000106','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000107','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','no_show','c2200000-0000-0000-0000-0000000000e1',200,150,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000108','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed','c2200000-0000-0000-0000-0000000000e1',400,300,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
  ('c2200000-0000-0000-0000-000000000201','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-0000000000f2','confirmed','c2200000-0000-0000-0000-0000000000e2',600,500,'c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3')
) as v(id, tid, bid, st, sup, sell, cost, uid, br, dep);
update public.booking_items set is_archived = true where id = 'c2200000-0000-0000-0000-000000000106';

-- The surface.
select ok(not (select bool_or(p.prosecdef) from pg_proc p
           where p.oid in ('app.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)'::regprocedure,
                           'app.cancellation_settlement(uuid)'::regprocedure,
                           'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)'::regprocedure,
                           'public.cancellation_settlement(uuid)'::regprocedure)),
          'all four functions are SECURITY INVOKER: RLS and the keys decide as for one refund and one cancellation');
select ok(has_function_privilege('authenticated', 'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
          and has_function_privilege('authenticated', 'public.cancellation_settlement(uuid)', 'execute')
          and not has_function_privilege('anon', 'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
          and not has_function_privilege('anon', 'public.cancellation_settlement(uuid)', 'execute')
          and not has_function_privilege('anon', 'app.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
          and not has_function_privilege('anon', 'app.cancellation_settlement(uuid)', 'execute'),
          'authenticated may call both and anon neither');

-- No session.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody cancels');
select throws_ok($$ select * from public.cancellation_settlement('c2200000-0000-0000-0000-0000000000f1') $$,
                 'P0001', 'no active tenant for caller', 'without a session nobody reads a settlement');
reset role;

-- An employee does not hold the refund key, even on their own booking.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                 '42501', 'permission denied: RECORD_REFUND', 'an employee cannot settle a cancellation');
reset role;

-- The owner without the second factor.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1', 'aal1');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                 '42501', 'multi-factor authentication required for this role', 'a settlement needs the second factor');
reset role;

-- The owner with it: every bad input is refused and writes nothing.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', -1, 0, 'customer_cancelled') $$,
                 '22023', 'refund amounts must be zero or more', 'a negative refund is refused');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, null, 'customer_cancelled') $$,
                 '22023', 'refund amounts must be zero or more', 'a missing amount is refused');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 'NaN', 0, 'customer_cancelled') $$,
                 '22023', 'refund amounts must be zero or more', 'NaN is refused');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0, 'customer_cancelled', 'nope') $$,
                 '22023', 'unknown refund_reason: nope', 'a refund reason outside the catalog is refused');
select throws_like($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 401, 0, 'customer_cancelled') $$,
                   'customer refund 401 is more than the selling price %', 'the customer gets back no more than the price');
select throws_like($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, 301, 'customer_cancelled') $$,
                   'supplier refund 301 is more than the cost %', 'the supplier returns no more than the cost');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000102', 0, 10, 'customer_cancelled') $$,
                 '22023', 'a supplier refund needs the item''s supplier', 'no supplier refund on an item without a supplier');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000201', 0, 0, 'customer_cancelled') $$,
                 'P0001', 'booking item is not in your tenant or is archived', 'the rival tenant''s item is out of reach');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000106', 0, 0, 'customer_cancelled') $$,
                 'P0001', 'booking item is not in your tenant or is archived', 'an archived item is not settled');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000105', 10, 0, 'customer_cancelled') $$,
                 'P0001', 'transition not allowed: completed -> cancelled', 'a completed item cannot be cancelled');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0) $$,
                 'P0001', 'cancellation requires a cancellation_reason_code', 'a cancellation needs its reason');
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0, 'nope') $$,
                 'P0001', 'unknown booking_cancellation_reason_code: nope', 'a cancellation reason outside the catalog is refused');
reset role;
select is((select base_status_code || ':' || (select count(*) from public.refunds where booking_item_id in
              ('c2200000-0000-0000-0000-000000000105','c2200000-0000-0000-0000-000000000108'))
           from public.booking_items where id = 'c2200000-0000-0000-0000-000000000108'),
          'confirmed:0', 'the refused calls cancelled nothing and wrote no refund');

-- The owner settles a confirmed item: it is cancelled and both refunds are written, requested, and linked.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled',
                                              'customer_cancelled', 'customer changed plans'),
          2, 'one call writes both refunds');
reset role;
select is((select base_status_code || ':' || cancellation_reason_code || ':' || (cancelled_at is not null)
           from public.booking_items where id = 'c2200000-0000-0000-0000-000000000101'),
          'cancelled:customer_cancelled:true', 'the item is cancelled with its reason');
select is(pg_temp.refunds('c2200000-0000-0000-0000-000000000101'),
          'customer_refund:true:false:true:600:requested | supplier_refund:false:true:true:500:requested',
          'the customer refund names the customer, the supplier refund the supplier, both the booking and item');

-- A second settlement while those refunds live is refused; once both are rejected it is allowed again.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 1, 1, 'customer_cancelled') $$,
                 'P0001', 'booking item is already settled; reject or cancel its refunds first', 'an item is settled once');
select app.advance_refund(r.id, 'rejected', 'entered twice') from public.refunds r
where r.booking_item_id = 'c2200000-0000-0000-0000-000000000101';
select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled'),
          2, 'after its refunds are rejected the cancelled item is settled again without a second cancellation');
reset role;
select is(pg_temp.refunds('c2200000-0000-0000-0000-000000000101'),
          'customer_refund:true:false:true:600:rejected | supplier_refund:false:true:true:500:rejected | '
          || 'customer_refund:true:false:true:600:requested | supplier_refund:false:true:true:500:requested',
          'the rejected pair stays as history next to the live pair');

-- Finance holds the refund key but not the status key: it settles cancelled items only.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a3');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000102', 100, 0, 'customer_cancelled') $$,
                 '42501', 'permission denied: UPDATE_BOOKING_ITEM_STATUS', 'finance cannot cancel a live item');
select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000103', 100, 200), 2,
          'finance settles an item already cancelled, with no cancellation reason needed, the supplier refund up to the full cost');
reset role;
select is((select base_status_code from public.booking_items where id = 'c2200000-0000-0000-0000-000000000102')
          || ':' || coalesce(pg_temp.refunds('c2200000-0000-0000-0000-000000000102'), 'none'),
          'confirmed:none', 'the refused finance call left the live item untouched');

-- Zero refunds on a cancelled item: nothing written, the full cost is the penalty.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000104', 0, 0), 0,
          'no refund on either side writes nothing');
-- A customer refund equal to the price is allowed; a no-show item is settled without a transition.
select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000107', 200, 0), 1,
          'a full customer refund on a no-show item writes one refund');

-- The settlement: cancelled and no-show items only, live refunds only, the penalty and the result derived.
select is(pg_temp.settlement('c2200000-0000-0000-0000-0000000000f1'),
          '101:cancelled:1000:800:600:500:300:100 | 103:cancelled:300:200:100:200:0:200 | '
          || '104:cancelled:300:200:0:0:200:100 | 107:no_show:200:150:200:0:150:-150',
          'penalty = cost - supplier refund; result = (price - customer refund) - penalty');
select is((select count(*) from public.cancellation_settlement('c2200000-0000-0000-0000-0000000000f2')), 0::bigint,
          'the rival tenant''s booking shows nothing');
reset role;

-- The employee who owns the booking but none of its items sees the refunds but not the cost, the penalty or the result.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(pg_temp.settlement('c2200000-0000-0000-0000-0000000000f1'),
          '101:cancelled:1000:-:600:500:-:- | 103:cancelled:300:-:100:200:-:- | '
          || '104:cancelled:300:-:0:0:-:- | 107:no_show:200:-:200:0:-:-',
          'the cost and what follows from it stay masked for a caller who may not see cost');
reset role;

-- The rival owner cannot settle this tenant's item either.
select pg_temp.as_user('c2200000-0000-0000-0000-0000000000b1');
set local role authenticated;
select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, 0, 'customer_cancelled') $$,
                 'P0001', 'booking item is not in your tenant or is archived', 'another tenant''s owner is refused');
reset role;
select is((select base_status_code from public.booking_items where id = 'c2200000-0000-0000-0000-000000000108'),
          'confirmed', 'the live item stays live after every refused call');

select * from finish();
rollback;
