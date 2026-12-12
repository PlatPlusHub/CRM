-- pgTAP: an administrator can grant only what it holds, only an owner touches an owner, a tenant never loses its last
-- owner, and a department binds only inside its own branch (SPEC-353, G14).
--
-- FOUND: the admin write surface was guarded by RLS keys alone. A holder of MANAGE_USERS could assign itself owner
-- through public.assign_user_role and then hold MANAGE_PERMISSIONS, assign a role with scope_type platform, bind a
-- department of one branch under another branch, and insert an owner assignment directly; a ceo could end or
-- deactivate the owner, and the owner could end the tenant's last owner assignment.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
-- G14: escalation (self-owner, a role with keys the caller lacks, a platform scope, a direct insert), owner protection
-- (ceo assigns owner, ends the owner, denies the owner, edits the owner), the last owner (revoke and deactivate), the
-- department-in-branch key, read-scope dominance (owner assigns department roles), tenant isolation, a plain
-- employee, the session-less provisioning path, and the keys no role carries (MANAGE_PERMISSIONS covers an active one).
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(32);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

insert into auth.users (id, email) values
  ('c2040000-0000-0000-0000-0000000000a1','owner204@example.com'),
  ('c2040000-0000-0000-0000-0000000000a2','admin204@example.com'),
  ('c2040000-0000-0000-0000-0000000000a3','target204@example.com'),
  ('c2040000-0000-0000-0000-0000000000a4','ceo204@example.com'),
  ('c2040000-0000-0000-0000-0000000000a5','seller204@example.com'),
  ('c2040000-0000-0000-0000-0000000000a6','clerk204@example.com'),
  ('c2040000-0000-0000-0000-0000000000b1','rival204@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2040000-0000-0000-0000-000000000001','Bounded Travel','bounded-travel-204','active'),
  ('c2040000-0000-0000-0000-000000000002','Rival Travel','rival-travel-204','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2040000-0000-0000-0000-000000000001','c2040000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2040000-0000-0000-0000-00000000000a','c2040000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2040000-0000-0000-0000-00000000000b','c2040000-0000-0000-0000-000000000001','Dahab','dahab'),
  ('c2040000-0000-0000-0000-00000000000c','c2040000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2040000-0000-0000-0000-0000000000c1','c2040000-0000-0000-0000-000000000001','c2040000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2040000-0000-0000-0000-0000000000c3','c2040000-0000-0000-0000-000000000002','c2040000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2040000-0000-0000-0000-000000000011','c2040000-0000-0000-0000-000000000001','Owner','owner204@example.com',true,'c2040000-0000-0000-0000-0000000000a1'),
  ('c2040000-0000-0000-0000-000000000012','c2040000-0000-0000-0000-000000000001','Admin','admin204@example.com',true,'c2040000-0000-0000-0000-0000000000a2'),
  ('c2040000-0000-0000-0000-000000000013','c2040000-0000-0000-0000-000000000001','Target','target204@example.com',true,'c2040000-0000-0000-0000-0000000000a3'),
  ('c2040000-0000-0000-0000-000000000014','c2040000-0000-0000-0000-000000000001','Chief','ceo204@example.com',true,'c2040000-0000-0000-0000-0000000000a4'),
  ('c2040000-0000-0000-0000-000000000015','c2040000-0000-0000-0000-000000000001','Seller','seller204@example.com',true,'c2040000-0000-0000-0000-0000000000a5'),
  ('c2040000-0000-0000-0000-000000000016','c2040000-0000-0000-0000-000000000001','Clerk','clerk204@example.com',true,'c2040000-0000-0000-0000-0000000000a6'),
  ('c2040000-0000-0000-0000-000000000021','c2040000-0000-0000-0000-000000000002','Rival','rival204@example.com',true,'c2040000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select 'c2040000-0000-0000-0000-000000000001', u, 'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1', true
from unnest(array['c2040000-0000-0000-0000-000000000011','c2040000-0000-0000-0000-000000000012',
                  'c2040000-0000-0000-0000-000000000013','c2040000-0000-0000-0000-000000000014',
                  'c2040000-0000-0000-0000-000000000015','c2040000-0000-0000-0000-000000000016']::uuid[]) as u;
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2040000-0000-0000-0000-000000000002','c2040000-0000-0000-0000-000000000021','c2040000-0000-0000-0000-00000000000c','c2040000-0000-0000-0000-0000000000c3',true);
-- Session-less, as provision_tenant and the seeds write: the guards exempt it.
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
select v.id, v.tid, v.uid, r.id, 'tenant'
from (values ('c2040000-0000-0000-0000-000000000031'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2040000-0000-0000-0000-000000000032'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000012'::uuid,'department_manager'),
             ('c2040000-0000-0000-0000-000000000033'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000013'::uuid,'employee'),
             ('c2040000-0000-0000-0000-000000000034'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000014'::uuid,'ceo'),
             ('c2040000-0000-0000-0000-000000000035'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000015'::uuid,'employee'),
             ('c2040000-0000-0000-0000-000000000036'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000016'::uuid,'employee'),
             ('c2040000-0000-0000-0000-000000000041'::uuid,'c2040000-0000-0000-0000-000000000002'::uuid,'c2040000-0000-0000-0000-000000000021'::uuid,'owner')) as v(id, tid, uid, role_code)
join public.roles r on r.code = v.role_code;
-- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_USERS holder changes only a member
-- below it inside its own unit (an employee reaches no one). The admin is therefore the Aswan Sales department manager
-- and the target and seller employees of that department; the grant ceiling and owner protection this file pins are
-- unchanged, and the guards report those SPEC-353 refusals before the org-chart ones.
update public.user_role_assignments
   set scope_type = 'department', branch_id = 'c2040000-0000-0000-0000-00000000000a',
       department_id = 'c2040000-0000-0000-0000-0000000000c1'
 where id in ('c2040000-0000-0000-0000-000000000032','c2040000-0000-0000-0000-000000000033',
              'c2040000-0000-0000-0000-000000000035','c2040000-0000-0000-0000-000000000036');
-- The admin also holds a MANAGE_USERS override (its role grants the key since SPEC-356): it may manage users, never
-- grant beyond itself.
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000012', p.id, 'grant', 'pgTAP 204 admin'
from public.permissions p where p.key = 'MANAGE_USERS';
-- The ceo carries one deny it must not lift on itself.
insert into public.user_permission_grants (id, tenant_id, user_id, permission_id, effect, reason)
select 'c2040000-0000-0000-0000-000000000051', 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000014', p.id, 'deny', 'pgTAP 204 ceo deny'
from public.permissions p where p.key = 'MANAGE_MARKETING_CAMPAIGN';

select ok(exists (select 1 from pg_constraint
                  where conrelid = 'public.user_role_assignments'::regclass
                    and conname = 'user_role_assignments_department_in_branch_fkey'),
          'a role assignment''s department is keyed to its branch, as user_branch_assignments already is');

-- The MANAGE_USERS holder.
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a2');
set local role authenticated;

select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000012', 'owner') $$,
                 '42501', 'permission denied: only an owner grants the owner role', 'P1: a MANAGE_USERS holder cannot make itself owner');
select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'ceo') $$,
                 '42501', 'permission denied: the ceo role carries keys you do not hold', 'a MANAGE_USERS holder cannot grant a role holding keys it does not hold');
select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'platform') $$,
                 '42501', 'permission denied: a tenant role grant cannot carry platform scope', 'P2: a tenant role grant cannot carry platform scope');
select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000012', r.id, 'tenant'
                    from public.roles r where r.code = 'owner' $$,
                 '42501', 'permission denied: only an owner grants the owner role', 'P4: a direct owner insert is refused like the RPC');
select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000011' $$,
                 '42501', 'permission denied: only an owner changes an owner''s membership', 'a MANAGE_USERS holder cannot deactivate the owner');
select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'department',
                                                  'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1') $$,
                'a MANAGE_USERS holder grants a role whose keys it holds');
select lives_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000033') $$,
                'a MANAGE_USERS holder ends a role whose keys it holds');
select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000034') $$,
                 '42501', 'permission denied: the ceo role carries keys you do not hold',
                 'a MANAGE_USERS holder cannot end a role holding keys it does not hold');
select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000014' $$,
                 '42501', 'permission denied: the member holds the ceo role, which carries keys you do not hold',
                 'turning a member off turns its roles off, so the caller must hold their keys');

-- The ceo: every key the owner holds, but not owner.
reset role;
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a4');
set local role authenticated;

select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'owner') $$,
                 '42501', 'permission denied: only an owner grants the owner role', 'only an owner assigns owner');
select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                 '42501', 'permission denied: only an owner ends the owner role', 'only an owner ends an owner assignment');
select throws_ok($$ update public.users set full_name = 'Renamed' where id = 'c2040000-0000-0000-0000-000000000011' $$,
                 '42501', 'permission denied: only an owner changes an owner''s membership', 'only an owner edits an owner''s membership');
select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000011', p.id, 'deny', 'pgTAP 204'
                    from public.permissions p where p.key = 'MANAGE_USERS' $$,
                 '42501', 'permission denied: only an owner sets a permission override on an owner', 'only an owner sets a permission override on an owner');
select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000014', p.id, 'deny', 'pgTAP 204'
                    from public.permissions p where p.key = 'MANAGE_USERS' $$,
                 '42501', 'permission denied: an administrator does not deny itself', 'no administrator denies itself');
select throws_ok($$ update public.user_permission_grants set is_active = false where id = 'c2040000-0000-0000-0000-000000000051' $$,
                 '42501', 'permission denied: an administrator does not lift a deny on itself',
                 'no administrator lifts a deny on itself');
select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                   select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                   from public.permissions p where p.key = 'VIEW_ALL_BRANCHES' $$,
                'a MANAGE_PERMISSIONS holder grants a key it holds');
-- A key no active role carries (here API read access) is held by nobody by role: MANAGE_PERMISSIONS covers it.
select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                   select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                   from public.permissions p where p.key = 'ACCESS_API_READ_ONLY' $$,
                'a MANAGE_PERMISSIONS holder grants an active key that no role carries');
reset role;
update public.permissions set is_active = false where key = 'ACCESS_API_FULL';
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a4');
set local role authenticated;
select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                    from public.permissions p where p.key = 'ACCESS_API_FULL' $$,
                 '42501', 'permission denied: you do not hold ACCESS_API_FULL',
                 'an inactive key that no role carries is covered by nobody');

-- The owner.
reset role;
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a1');
set local role authenticated;

select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'department',
                                                   'c2040000-0000-0000-0000-00000000000b', 'c2040000-0000-0000-0000-0000000000c1') $$,
                 '23503', 'insert or update on table "user_role_assignments" violates foreign key constraint "user_role_assignments_department_in_branch_fkey"', 'P3: a department binds only inside its own branch');
select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'department_manager', 'department',
                                                  'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1') $$,
                'tenant scope reads every department, so the owner grants a department role (read-scope dominance)');
select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                 '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner assignment cannot be ended');
select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000011' $$,
                 '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner cannot be deactivated');
select throws_ok($$ update public.user_role_assignments set ends_at = now() + interval '30 days'
                    where id = 'c2040000-0000-0000-0000-000000000035' $$,
                 '23514', 'a live role grant''s end moves only by ending it; revoke it and assign a new one',
                 'a live grant''s end is not moved in place');
select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'owner') $$,
                'an owner assigns another owner');
select lives_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                'with another live owner, an owner may step down');

-- Another tenant's owner.
reset role;
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000b1');
set local role authenticated;

select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'employee') $$,
                 'P0001', 'target user is not in your tenant', 'another tenant''s owner cannot assign here');
select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', r.id, 'tenant'
                    from public.roles r where r.code = 'employee' $$,
                 '42501', 'permission denied: the role grant is not in your tenant', 'another tenant''s owner cannot insert here');
select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                    from public.permissions p where p.key = 'VIEW_BRANCH_DATA' $$,
                 '42501', 'permission denied: the permission grant is not in your tenant',
                 'another tenant''s owner sets no permission override here');

-- A plain employee. SPEC-356: the seller became a department manager above (read-scope dominance), and a department
-- manager now holds MANAGE_USERS, so the plain employee is the clerk.
reset role;
select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a6');
set local role authenticated;

select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'owner') $$,
                 '42501', 'permission denied: MANAGE_USERS', 'an employee without MANAGE_USERS assigns nothing');

-- Session-less provisioning is unaffected.
reset role;
select set_config('request.jwt.claims', '', true);
select lives_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                   select 'c2040000-0000-0000-0000-000000000002', 'c2040000-0000-0000-0000-000000000021', r.id, 'tenant'
                   from public.roles r where r.code = 'ceo' $$,
                'a session-less write (provision_tenant, seeds) passes the guards');
select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, department_id)
                    select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', r.id, 'department',
                           'c2040000-0000-0000-0000-0000000000c1'
                    from public.roles r where r.code = 'employee' $$,
                 '23514', 'a department-scoped role grant names the department''s branch',
                 'a department grant without its branch is refused, session or none');

select * from finish();
rollback;
