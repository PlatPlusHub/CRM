-- pgTAP: account control follows the organisation chart (SPEC-356, G19).
--
-- FOUND: every MANAGE_USERS holder could act on every member of the tenant whose role keys it held: a department
-- manager on a member of another branch, a branch manager on a peer branch manager, an administrator on itself. The
-- owner's order of 2026-12-08: control flows downward only, owner over ceo, ceo over branch managers, branch managers
-- over department managers, department managers over the staff of their own department; suspending an account and
-- resetting its password or TOTP follow the same chart.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS REPLAY
-- G19: rank (a role at or above the caller's), reach (a member outside the caller's branch or department), self (own
-- roles, own suspension, own move), scope (a grant or a placement outside the caller's part), onboarding (an unplaced
-- newcomer), the security door (suspend, unsuspend, reset_mfa, reset_password) under the same bounds, its audit
-- events, its rate limit, a plain employee and a rival tenant.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(44);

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
  ('c2090000-0000-0000-0000-0000000000a1','owner209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a2','ceo209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a3','bma209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a4','bmb209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a5','dma209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a6','dmb209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a7','empa209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a8','empb209@example.com'),
  ('c2090000-0000-0000-0000-0000000000a9','empa2209@example.com'),
  ('c2090000-0000-0000-0000-0000000000b1','rival209@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2090000-0000-0000-0000-000000000001','Chart Travel','chart-travel-209','active'),
  ('c2090000-0000-0000-0000-000000000002','Rival Travel','rival-travel-209','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-000000000001','Alexandria','alexandria-209'),
  ('c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-000000000001','Beni Suef','beni-suef-209'),
  ('c2090000-0000-0000-0000-00000000000c','c2090000-0000-0000-0000-000000000002','Siwa','siwa-209');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2090000-0000-0000-0000-0000000000c1','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
  ('c2090000-0000-0000-0000-0000000000c4','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000a','operations','Alexandria Operations'),
  ('c2090000-0000-0000-0000-0000000000c2','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
  ('c2090000-0000-0000-0000-0000000000c3','c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-00000000000c','sales','Siwa Sales');
-- The newcomer is invited and not yet bound to a sign-in identity: no auth_user_id, no role, no placement.
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2090000-0000-0000-0000-000000000011','c2090000-0000-0000-0000-000000000001','Owner','owner209@example.com',true,'c2090000-0000-0000-0000-0000000000a1'),
  ('c2090000-0000-0000-0000-000000000012','c2090000-0000-0000-0000-000000000001','Chief','ceo209@example.com',true,'c2090000-0000-0000-0000-0000000000a2'),
  ('c2090000-0000-0000-0000-000000000013','c2090000-0000-0000-0000-000000000001','Manager A','bma209@example.com',true,'c2090000-0000-0000-0000-0000000000a3'),
  ('c2090000-0000-0000-0000-000000000014','c2090000-0000-0000-0000-000000000001','Manager B','bmb209@example.com',true,'c2090000-0000-0000-0000-0000000000a4'),
  ('c2090000-0000-0000-0000-000000000015','c2090000-0000-0000-0000-000000000001','Head A','dma209@example.com',true,'c2090000-0000-0000-0000-0000000000a5'),
  ('c2090000-0000-0000-0000-000000000016','c2090000-0000-0000-0000-000000000001','Head B','dmb209@example.com',true,'c2090000-0000-0000-0000-0000000000a6'),
  ('c2090000-0000-0000-0000-000000000017','c2090000-0000-0000-0000-000000000001','Staff A','empa209@example.com',true,'c2090000-0000-0000-0000-0000000000a7'),
  ('c2090000-0000-0000-0000-000000000018','c2090000-0000-0000-0000-000000000001','Staff B','empb209@example.com',true,'c2090000-0000-0000-0000-0000000000a8'),
  ('c2090000-0000-0000-0000-000000000019','c2090000-0000-0000-0000-000000000001','Staff A2','empa2209@example.com',true,'c2090000-0000-0000-0000-0000000000a9'),
  ('c2090000-0000-0000-0000-00000000001a','c2090000-0000-0000-0000-000000000001','Newcomer','new209@example.com',true,null),
  ('c2090000-0000-0000-0000-000000000021','c2090000-0000-0000-0000-000000000002','Rival','rival209@example.com',true,'c2090000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000011','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000012','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000013','c2090000-0000-0000-0000-00000000000a',null,true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000014','c2090000-0000-0000-0000-00000000000b',null,true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000015','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000016','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000017','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000018','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2',true),
  ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000019','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
  ('c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-000000000021','c2090000-0000-0000-0000-00000000000c','c2090000-0000-0000-0000-0000000000c3',true);
-- Session-less, as provision_tenant and the seeds write: the guards exempt it.
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
from (values
  ('c2090000-0000-0000-0000-000000000031'::uuid,'c2090000-0000-0000-0000-000000000001'::uuid,'c2090000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
  ('c2090000-0000-0000-0000-000000000032','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000012','ceo','tenant',null,null),
  ('c2090000-0000-0000-0000-000000000033','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000013','branch_manager','branch','c2090000-0000-0000-0000-00000000000a',null),
  ('c2090000-0000-0000-0000-000000000034','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000014','branch_manager','branch','c2090000-0000-0000-0000-00000000000b',null),
  ('c2090000-0000-0000-0000-000000000035','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000015','department_manager','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
  ('c2090000-0000-0000-0000-000000000036','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000016','department_manager','department','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2'),
  ('c2090000-0000-0000-0000-000000000037','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000017','employee','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
  ('c2090000-0000-0000-0000-000000000038','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000018','employee','department','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2'),
  ('c2090000-0000-0000-0000-000000000039','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000019','employee','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
  ('c2090000-0000-0000-0000-000000000041','c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-000000000021','owner','tenant',null,null)
) as v(id, tid, uid, role_code, scope, bid, did)
join public.roles r on r.code = v.role_code;

select ok(exists (select 1 from public.catalog_values where tenant_id is null and catalog_type_code = 'event_type' and code = 'totp_reset'),
          'a TOTP reset has its own audit event type');

-- The department manager of Alexandria Sales.
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a5');
set local role authenticated;

select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'senior_employee', 'department',
                                                  'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                'a department manager grants a staff role inside its own department');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000018', 'employee', 'department',
                                                   'c2090000-0000-0000-0000-00000000000b', 'c2090000-0000-0000-0000-0000000000c2') $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a department manager does not reach a member of another branch');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'department_manager', 'department',
                                                   'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                 '42501', 'permission denied: the department_manager role is not below yours',
                 'a department manager does not grant its own rank');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee') $$,
                 '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                 'a department manager does not grant a tenant-wide role');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee', 'department',
                                                   'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4') $$,
                 '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                 'a department manager does not grant a role in another department of its branch');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000015', 'senior_employee', 'department',
                                                   'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                 '42501', 'permission denied: you do not change your own roles',
                 'a manager does not change its own roles');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000013', 'reset_password') $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a department manager does not reset its branch manager''s password');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000015', 'suspend') $$,
                 '42501', 'permission denied: you do not change your own account security here',
                 'the security door refuses the caller''s own account');
select throws_ok($$ update public.users set is_active = false where id = 'c2090000-0000-0000-0000-000000000015' $$,
                 '42501', 'permission denied: you do not suspend or restore yourself',
                 'the table path refuses self-suspension too');
select lives_ok($$ update public.users set full_name = 'Head A (Sales)' where id = 'c2090000-0000-0000-0000-000000000015' $$,
                'a manager still edits its own profile');
select lives_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000019', 'suspend') $$,
                'a department manager suspends a member of its department');
select is((select is_active from public.users where id = 'c2090000-0000-0000-0000-000000000019'), false,
          'the suspension turns the membership off');
select lives_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000019', 'unsuspend') $$,
                'a department manager restores a member of its department');
select is((select is_active from public.users where id = 'c2090000-0000-0000-0000-000000000019'), true,
          'the restoration turns the membership back on');
select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_mfa')::text $q$),
          'c2090000-0000-0000-0000-0000000000a7',
          'a TOTP reset passes the check and names the sign-in identity the server acts on');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'delete') $$,
                 '22023', null, 'an unknown action is refused');
select lives_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                   values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-00000000001a',
                           'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1', true) $$,
                'a department manager places an unplaced newcomer into its own department');
select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-00000000001a', 'employee', 'department',
                                                  'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                'and grants the newcomer a staff role there');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-00000000001a', 'reset_password') $$,
                 'P0001', 'the user has no sign-in identity yet', 'a reset needs a bound sign-in identity');
select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                    values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000018',
                            'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1', false) $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a department manager does not pull a member of another branch into its department');
select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                    values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000015',
                            'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4', false) $$,
                 '42501', 'permission denied: you do not move yourself', 'a manager does not move itself');
select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                    select 'c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000018', p.id, 'grant', 'pgTAP 209'
                    from public.permissions p where p.key = 'VIEW_DEPARTMENT_QUEUE' $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a key override follows the same chart');
select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                   select 'c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000017', p.id, 'grant', 'pgTAP 209'
                   from public.permissions p where p.key = 'VIEW_DEPARTMENT_QUEUE' $$,
                'a department manager sets a key override on its own staff');
-- Rate limit: suspend, unsuspend and reset_mfa above already count 3 of the caller's 20 in ten minutes.
select lives_ok($$ do $d$ begin
                     for i in 1..17 loop
                       perform public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password');
                     end loop;
                   end $d$ $$,
                'twenty account security actions in ten minutes pass');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password') $$,
                 'PT429', null, 'the twenty-first in ten minutes is refused as too many requests');

-- The branch manager of Alexandria.
reset role;
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a3');
set local role authenticated;

select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000019', 'department_manager', 'department',
                                                  'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4') $$,
                'a branch manager appoints a department manager anywhere in its branch');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000018', 'employee', 'branch',
                                                   'c2090000-0000-0000-0000-00000000000b', null) $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a branch manager does not reach another branch');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'branch_manager', 'branch',
                                                   'c2090000-0000-0000-0000-00000000000a', null) $$,
                 '42501', 'permission denied: the branch_manager role is not below yours',
                 'a branch manager does not grant its own rank');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee') $$,
                 '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                 'a branch manager does not grant a tenant-wide role');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000012', 'reset_password') $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a branch manager does not act on the ceo');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000014', 'suspend') $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'a branch manager does not suspend a peer branch manager');
select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000015', 'reset_password')::text $q$),
          'c2090000-0000-0000-0000-0000000000a5',
          'a branch manager resets the password of a department manager in its branch');
select throws_ok($$ update public.users set is_active = false where id = 'c2090000-0000-0000-0000-000000000018' $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'the table path follows the chart: a branch manager does not suspend staff of another branch');
select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                    values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000017',
                            'c2090000-0000-0000-0000-00000000000b', 'c2090000-0000-0000-0000-0000000000c2', false) $$,
                 '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                 'a branch manager does not place its staff into another branch');

-- The ceo.
reset role;
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a2');
set local role authenticated;

select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000014', 'reset_mfa')::text $q$),
          'c2090000-0000-0000-0000-0000000000a4', 'the ceo resets the TOTP of a branch manager');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000011', 'suspend') $$,
                 '42501', 'permission denied: the user is outside the part of the organisation you manage',
                 'the ceo does not suspend the owner');
select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000013', 'ceo') $$,
                 '42501', 'permission denied: the ceo role is not below yours', 'the ceo does not appoint another ceo');
select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000016', 'branch_manager', 'branch',
                                                  'c2090000-0000-0000-0000-00000000000b', null) $$,
                'the ceo appoints a branch manager in any branch');

-- The owner.
reset role;
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a1');
set local role authenticated;

select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000012', 'reset_password')::text $q$),
          'c2090000-0000-0000-0000-0000000000a2', 'the owner resets the ceo''s password');
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000011', 'reset_mfa') $$,
                 '42501', 'permission denied: you do not change your own account security here',
                 'the owner does not reset its own TOTP through the door');

-- A rival owner and a plain employee.
reset role;
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000b1');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'suspend') $$,
                 'P0001', 'target user is not in your tenant', 'a rival tenant''s owner does not reach this tenant');

reset role;
select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a8');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password') $$,
                 '42501', 'permission denied: MANAGE_USERS', 'a plain employee holds no account control');

-- Audit.
reset role;
select is((select count(*)::int from public.events
           where tenant_id = 'c2090000-0000-0000-0000-000000000001' and event_type_code = 'totp_reset'
             and severity_code = 'security' and entity_id = 'c2090000-0000-0000-0000-000000000017'
             and actor_user_id = 'c2090000-0000-0000-0000-000000000015'),
          1, 'each TOTP reset leaves a security event naming the actor');

select * from finish();
rollback;
