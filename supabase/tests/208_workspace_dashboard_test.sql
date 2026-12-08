-- pgTAP: the workspace reads its figures in one call that returns exactly what the four reads it replaces return
-- for the same caller: lead_performance, the caller's sold items, booking_pipeline and sales_activity, under the
-- same RLS (SPEC-354, G11).
--
-- FOUND: the workspace paged every row of four reporting reads to the client on each sign-in (everyRow), so the
-- dashboard grew with the tenant's history.
--
-- ATTACK-CLASSES: TENANT AUTH OBSERVABILITY
-- The surface (invoker app function and wrapper, authenticated only), the session-less call, the owner, two
-- employees in different departments (RLS narrows each), the month and day bounds, the caller's own counts, and
-- another tenant's owner.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(16);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

-- The same figures read the old way, as the caller: the reference every RPC row is held to.
create function pg_temp.old_reads(p_sales_since timestamptz, p_activity_since date)
returns table(section text, code text, day date, item_count bigint, mine_count bigint, amount numeric)
language sql as $$
  select 'lead'::text, lp.lead_status_code, null::date, sum(lp.lead_count)::bigint,
         coalesce(sum(lp.lead_count) filter (where lp.owner_user_id = app.current_user_id()), 0)::bigint,
         sum(lp.expected_value_total)
    from public.lead_performance lp group by lp.lead_status_code
  union all
  select 'sale', bi.currency_code, null::date, count(*), count(*), sum(coalesce(bi.selling_amount, 0))
    from public.booking_items bi
   where bi.sales_owner_user_id = app.current_user_id() and not bi.is_archived
     and bi.base_status_code <> all (array['cancelled','no_show']) and bi.created_at >= p_sales_since
   group by bi.currency_code
  union all
  select 'booking', bp.booking_status_code, null::date, sum(bp.booking_count)::bigint,
         coalesce(sum(bp.booking_count) filter (where bp.owner_user_id = app.current_user_id()), 0)::bigint, null::numeric
    from public.booking_pipeline bp group by bp.booking_status_code
  union all
  select 'activity', null::text, sa.activity_date, sum(sa.bookings_created)::bigint,
         coalesce(sum(sa.bookings_created) filter (where sa.owner_user_id = app.current_user_id()), 0)::bigint, null::numeric
    from public.sales_activity sa where sa.activity_date >= p_activity_since group by sa.activity_date
$$;

insert into auth.users (id, email) values
  ('c2080000-0000-0000-0000-0000000000a1','owner208@example.com'),
  ('c2080000-0000-0000-0000-0000000000a2','empa208@example.com'),
  ('c2080000-0000-0000-0000-0000000000a3','empb208@example.com'),
  ('c2080000-0000-0000-0000-0000000000b1','rival208@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2080000-0000-0000-0000-000000000001','Desk Travel','desk-travel-208','active'),
  ('c2080000-0000-0000-0000-000000000002','Rival Travel','rival-travel-208','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-000000000001','Hurghada','hurghada'),
  ('c2080000-0000-0000-0000-00000000000c','c2080000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2080000-0000-0000-0000-0000000000c1','c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2080000-0000-0000-0000-0000000000c2','c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-00000000000b','sales','Hurghada Sales'),
  ('c2080000-0000-0000-0000-0000000000c3','c2080000-0000-0000-0000-000000000002','c2080000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2080000-0000-0000-0000-000000000011','c2080000-0000-0000-0000-000000000001','Owner','owner208@example.com',true,'c2080000-0000-0000-0000-0000000000a1'),
  ('c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-000000000001','Emp A','empa208@example.com',true,'c2080000-0000-0000-0000-0000000000a2'),
  ('c2080000-0000-0000-0000-000000000013','c2080000-0000-0000-0000-000000000001','Emp B','empb208@example.com',true,'c2080000-0000-0000-0000-0000000000a3'),
  ('c2080000-0000-0000-0000-000000000021','c2080000-0000-0000-0000-000000000002','Rival','rival208@example.com',true,'c2080000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.tid, v.uid, v.bid, v.did, true
from (values ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000011'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
             ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000012'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
             ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000013'::uuid,'c2080000-0000-0000-0000-00000000000b'::uuid,'c2080000-0000-0000-0000-0000000000c2'::uuid),
             ('c2080000-0000-0000-0000-000000000002'::uuid,'c2080000-0000-0000-0000-000000000021'::uuid,'c2080000-0000-0000-0000-00000000000c'::uuid,'c2080000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000012'::uuid,'employee'),
             ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000013'::uuid,'employee'),
             ('c2080000-0000-0000-0000-000000000002'::uuid,'c2080000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

-- Leads: one unassigned in Aswan, one handled by Emp A in Aswan, one by Emp B in Hurghada.
insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, expected_value)
select v.id, 'c2080000-0000-0000-0000-000000000001', v.br, v.dep, 'direct_call', 'new', v.title, v.ev
from (values ('c2080000-0000-0000-0000-0000000000e1'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid,'Open Lead',1000::numeric),
             ('c2080000-0000-0000-0000-0000000000e2','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','Emp A Lead',500),
             ('c2080000-0000-0000-0000-0000000000e3','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2','Emp B Lead',200)) as v(id, br, dep, title, ev);
insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current) values
  ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-0000000000e2','c2080000-0000-0000-0000-000000000012',true),
  ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-0000000000e3','c2080000-0000-0000-0000-000000000013',true);
update public.leads set assigned_user_id = 'c2080000-0000-0000-0000-000000000012', owner_user_id = 'c2080000-0000-0000-0000-000000000012', lead_status_code = 'assigned'
 where id = 'c2080000-0000-0000-0000-0000000000e2';
update public.leads set assigned_user_id = 'c2080000-0000-0000-0000-000000000013', owner_user_id = 'c2080000-0000-0000-0000-000000000013', lead_status_code = 'assigned'
 where id = 'c2080000-0000-0000-0000-0000000000e3';

insert into public.customers (id, tenant_id, customer_type_code, full_name) values
  ('c2080000-0000-0000-0000-0000000000d1','c2080000-0000-0000-0000-000000000001','person','Desk Customer');
-- Bookings: f1, f2 Emp A's in Aswan today; f3 Emp B's in Hurghada today; f4 Emp A's archived; f5 Emp A's, 60 days old.
insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
select v.id, 'c2080000-0000-0000-0000-000000000001', v.br, v.dep, 'c2080000-0000-0000-0000-0000000000d1', v.st, v.ref, v.ref, v.uid
from (values ('c2080000-0000-0000-0000-0000000000f1'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid,'confirmed','F208-1','c2080000-0000-0000-0000-000000000012'::uuid),
             ('c2080000-0000-0000-0000-0000000000f2','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','draft','F208-2','c2080000-0000-0000-0000-000000000012'),
             ('c2080000-0000-0000-0000-0000000000f3','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2','confirmed','F208-3','c2080000-0000-0000-0000-000000000013'),
             ('c2080000-0000-0000-0000-0000000000f4','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','confirmed','F208-4','c2080000-0000-0000-0000-000000000012'),
             ('c2080000-0000-0000-0000-0000000000f5','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','confirmed','F208-5','c2080000-0000-0000-0000-000000000012')) as v(id, br, dep, st, ref, uid);
update public.bookings set is_archived = true where id = 'c2080000-0000-0000-0000-0000000000f4';
update public.bookings set created_at = now() - interval '60 days' where id = 'c2080000-0000-0000-0000-0000000000f5';

-- Sold items: Emp A EGP and USD this month, an EGP item 40 days old and a cancelled one; Emp B one EGP item.
insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
    selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
    sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
select v.id, 'c2080000-0000-0000-0000-000000000001', v.bid, 'hotel', v.st, v.cur, v.sell, 0, v.uid, v.br, v.dep, v.uid, v.br, v.dep
from (values
  ('c2080000-0000-0000-0000-000000000101'::uuid,'c2080000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',1000::numeric,'c2080000-0000-0000-0000-000000000012'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
  ('c2080000-0000-0000-0000-000000000102','c2080000-0000-0000-0000-0000000000f1','confirmed','USD',50,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
  ('c2080000-0000-0000-0000-000000000103','c2080000-0000-0000-0000-0000000000f2','confirmed','EGP',700,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
  ('c2080000-0000-0000-0000-000000000104','c2080000-0000-0000-0000-0000000000f2','cancelled','EGP',9000,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
  ('c2080000-0000-0000-0000-000000000105','c2080000-0000-0000-0000-0000000000f3','confirmed','EGP',300,'c2080000-0000-0000-0000-000000000013','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2')
) as v(id, bid, st, cur, sell, uid, br, dep);
update public.booking_items set created_at = now() - interval '40 days' where id = 'c2080000-0000-0000-0000-000000000103';

-- The surface.
select ok(not (select p.prosecdef from pg_proc p where p.oid = 'app.workspace_dashboard(timestamptz,date)'::regprocedure)
          and not (select p.prosecdef from pg_proc p where p.oid = 'public.workspace_dashboard(timestamptz,date)'::regprocedure),
          'both functions are SECURITY INVOKER: RLS decides as it does for the reads they replace');
select ok(has_function_privilege('authenticated', 'public.workspace_dashboard(timestamptz,date)', 'execute')
          and not has_function_privilege('anon', 'public.workspace_dashboard(timestamptz,date)', 'execute')
          and not has_function_privilege('anon', 'app.workspace_dashboard(timestamptz,date)', 'execute'),
          'authenticated may call it and anon may not');

-- No session: nothing.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select is((select count(*)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29)),
          0, 'a call with no session reads no figure');

-- The owner.
reset role;
select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a1');
set local role authenticated;
select set_eq($$ select * from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) $$,
              $$ select * from pg_temp.old_reads(date_trunc('month', now()), current_date - 29) $$,
              'the owner''s figures equal the four old reads, row for row');
select is((select string_agg(code || '|' || item_count || '|' || mine_count || '|' || trim_scale(amount), ',' order by code)
             from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead'),
          'assigned|2|0|700,new|1|0|1000', 'leads per status with their expected value');
select is((select string_agg(code || '|' || item_count, ',' order by code)
             from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'booking'),
          'confirmed|3,draft|1', 'bookings per status, the archived one left out');
select is((select string_agg(day::text || '|' || item_count, ',')
             from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'activity'),
          current_date::text || '|3', 'activity counts the days in range only, the archived and the 60-day-old booking left out');
select is((select count(*)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
          0, 'the owner sold nothing, so no sale row');

-- Emp A.
reset role;
select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a2');
set local role authenticated;
select set_eq($$ select * from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) $$,
              $$ select * from pg_temp.old_reads(date_trunc('month', now()), current_date - 29) $$,
              'Emp A''s figures equal the four old reads under Emp A''s RLS');
select is((select string_agg(code || '|' || item_count || '|' || trim_scale(amount), ',' order by code)
             from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
          'EGP|1|1000,USD|1|50', 'Emp A''s sales this month per currency: the old and the cancelled item left out');
select ok((select coalesce(sum(item_count), 0) from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead')
          < 3, 'RLS narrows Emp A''s leads below the owner''s three');
select is((select sum(mine_count)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead'),
          1, 'Emp A''s own lead count is one');
select is((select sum(item_count)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
          2, 'a later sales bound changes the sale rows only by the bound');

-- Emp B, another department.
reset role;
select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a3');
set local role authenticated;
select set_eq($$ select * from public.workspace_dashboard(now() - interval '90 days', current_date - 89) $$,
              $$ select * from pg_temp.old_reads(now() - interval '90 days', current_date - 89) $$,
              'Emp B''s figures equal the old reads, with wider bounds too');
select is((select string_agg(code || '|' || item_count || '|' || trim_scale(amount), ',')
             from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
          'EGP|1|300', 'Emp B reads only their own sale');

-- Another tenant's owner.
reset role;
select pg_temp.as_user('c2080000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is((select count(*)::int from public.workspace_dashboard(now() - interval '365 days', current_date - 365)),
          0, 'another tenant''s owner reads none of our figures');

select * from finish();
rollback;
