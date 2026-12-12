-- pgTAP: the admin screens edit, deactivate and end people, branches, departments, placements and permission
-- overrides only through bounded RPCs, inside the caller's tenant and authority, and every branch edit is recorded
-- (SPEC-353, G14).
--
-- FOUND: the API offered only create and assign. No RPC edited or deactivated a user, branch or department, ended a
-- placement, or granted or ended a permission override, so an admin screen could do none of it without direct table
-- writes, and a branch edit wrote no event (departments already record department_changed).
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE OBSERVABILITY
-- The surface (nine wrappers, authenticated only), a plain employee, a MANAGE_PERMISSIONS holder granting a key it
-- does not hold, a ceo against the owner, another tenant's owner, the owner's happy path with the stored result, the
-- last owner, an unknown key, the branch_changed record, and the session-less call.
--
-- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
create extension if not exists pgtap with schema extensions;

begin;
select plan(33);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

insert into auth.users (id, email) values
  ('c2050000-0000-0000-0000-0000000000a1','owner205@example.com'),
  ('c2050000-0000-0000-0000-0000000000a2','admin205@example.com'),
  ('c2050000-0000-0000-0000-0000000000a3','target205@example.com'),
  ('c2050000-0000-0000-0000-0000000000a4','ceo205@example.com'),
  ('c2050000-0000-0000-0000-0000000000a5','seller205@example.com'),
  ('c2050000-0000-0000-0000-0000000000b1','rival205@example.com');

insert into public.tenants (id, name, slug, status) values
  ('c2050000-0000-0000-0000-000000000001','Edited Travel','edited-travel-205','active'),
  ('c2050000-0000-0000-0000-000000000002','Rival Travel','rival-travel-205','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-000000000001','Aswan','aswan'),
  ('c2050000-0000-0000-0000-00000000000b','c2050000-0000-0000-0000-000000000001','Dahab','dahab'),
  ('c2050000-0000-0000-0000-00000000000c','c2050000-0000-0000-0000-000000000002','Siwa','siwa');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2050000-0000-0000-0000-0000000000c1','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
  ('c2050000-0000-0000-0000-0000000000c2','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-00000000000a','operations','Aswan Ops'),
  ('c2050000-0000-0000-0000-0000000000c3','c2050000-0000-0000-0000-000000000002','c2050000-0000-0000-0000-00000000000c','sales','Siwa Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2050000-0000-0000-0000-000000000011','c2050000-0000-0000-0000-000000000001','Owner','owner205@example.com',true,'c2050000-0000-0000-0000-0000000000a1'),
  ('c2050000-0000-0000-0000-000000000012','c2050000-0000-0000-0000-000000000001','Admin','admin205@example.com',true,'c2050000-0000-0000-0000-0000000000a2'),
  ('c2050000-0000-0000-0000-000000000013','c2050000-0000-0000-0000-000000000001','Target','target205@example.com',true,'c2050000-0000-0000-0000-0000000000a3'),
  ('c2050000-0000-0000-0000-000000000014','c2050000-0000-0000-0000-000000000001','Chief','ceo205@example.com',true,'c2050000-0000-0000-0000-0000000000a4'),
  ('c2050000-0000-0000-0000-000000000015','c2050000-0000-0000-0000-000000000001','Seller','seller205@example.com',true,'c2050000-0000-0000-0000-0000000000a5'),
  ('c2050000-0000-0000-0000-000000000021','c2050000-0000-0000-0000-000000000002','Rival','rival205@example.com',true,'c2050000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (id, tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2050000-0000-0000-0000-000000000051','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000011','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
  ('c2050000-0000-0000-0000-000000000052','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000012','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
  ('c2050000-0000-0000-0000-000000000053','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000013','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
  ('c2050000-0000-0000-0000-000000000054','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000014','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
  ('c2050000-0000-0000-0000-000000000055','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000015','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
  ('c2050000-0000-0000-0000-000000000056','c2050000-0000-0000-0000-000000000002','c2050000-0000-0000-0000-000000000021','c2050000-0000-0000-0000-00000000000c','c2050000-0000-0000-0000-0000000000c3',true);
-- Session-less, as provision_tenant and the seeds write: the guards exempt it.
insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
select v.id, v.tid, v.uid, r.id, 'tenant'
from (values ('c2050000-0000-0000-0000-000000000031'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2050000-0000-0000-0000-000000000032'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'department_manager'),
             ('c2050000-0000-0000-0000-000000000033'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000013'::uuid,'employee'),
             ('c2050000-0000-0000-0000-000000000034'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000014'::uuid,'ceo'),
             ('c2050000-0000-0000-0000-000000000035'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000015'::uuid,'employee'),
             ('c2050000-0000-0000-0000-000000000041'::uuid,'c2050000-0000-0000-0000-000000000002'::uuid,'c2050000-0000-0000-0000-000000000021'::uuid,'owner')) as v(id, tid, uid, role_code)
join public.roles r on r.code = v.role_code;
-- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_PERMISSIONS holder changes only a
-- member below it inside its own unit (an employee reaches no one). The admin is therefore the Aswan Sales department
-- manager and the seller an employee of that department; the key-holding rule this file pins is unchanged.
update public.user_role_assignments
   set scope_type = 'department', branch_id = 'c2050000-0000-0000-0000-00000000000a',
       department_id = 'c2050000-0000-0000-0000-0000000000c1'
 where id in ('c2050000-0000-0000-0000-000000000032','c2050000-0000-0000-0000-000000000035');
-- The admin also holds a MANAGE_PERMISSIONS override (its role grants the key since SPEC-356); the seller holds one
-- override to be ended.
insert into public.user_permission_grants (id, tenant_id, user_id, permission_id, effect, reason)
select v.id, 'c2050000-0000-0000-0000-000000000001', v.uid, p.id, 'grant', 'pgTAP 205'
from (values ('c2050000-0000-0000-0000-000000000061'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'MANAGE_PERMISSIONS'),
             ('c2050000-0000-0000-0000-000000000062'::uuid,'c2050000-0000-0000-0000-000000000015'::uuid,'VIEW_BRANCH_DATA')) as v(id, uid, pkey)
join public.permissions p on p.key = v.pkey;

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.proname in ('update_tenant_user','set_user_active','update_branch','set_branch_active','update_department',
                               'set_department_active','end_user_branch','grant_user_permission','revoke_user_permission')
             and has_function_privilege('authenticated', p.oid, 'execute')
             and not has_function_privilege('anon', p.oid, 'execute')),
          9, 'the nine admin RPCs are exposed to authenticated and not to anon');

-- A plain employee.
select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a5');
set local role authenticated;

select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Hijacked', null) $$,
                 '42501', 'permission denied: MANAGE_USERS', 'an employee without MANAGE_USERS edits no user');
select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Hijacked', null, null, null) $$,
                 '42501', 'permission denied: MANAGE_BRANCHES', 'an employee without MANAGE_BRANCHES edits no branch');
select throws_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                 '42501', 'permission denied: MANAGE_USERS', 'an employee ends no placement, not even its own');
select throws_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                 '42501', 'permission denied: MANAGE_PERMISSIONS', 'an employee ends no permission override, not even its own');

-- The MANAGE_PERMISSIONS holder.
reset role;
select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a2');
set local role authenticated;

select throws_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'MANAGE_BRANCHES', 'grant', null) $$,
                 '42501', 'permission denied: you do not hold MANAGE_BRANCHES', 'a MANAGE_PERMISSIONS holder cannot grant a key it does not hold');
select lives_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'MANAGE_PERMISSIONS', 'grant', null) $$,
                'a MANAGE_PERMISSIONS holder grants a key it holds');

-- The ceo: every key the owner holds, but not owner.
reset role;
select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a4');
set local role authenticated;

select throws_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000011', false) $$,
                 '42501', 'permission denied: only an owner changes an owner''s membership', 'a ceo cannot deactivate the owner');
select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000011', 'Renamed', null) $$,
                 '42501', 'permission denied: only an owner changes an owner''s membership', 'a ceo cannot edit the owner');

-- Another tenant's owner.
reset role;
select pg_temp.as_user('c2050000-0000-0000-0000-0000000000b1');
set local role authenticated;

select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Hijacked', null) $$,
                 'P0001', 'target user is not in your tenant', 'another tenant''s owner edits no user here');
select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Hijacked', null, null, null) $$,
                 'P0001', 'branch is not in your tenant', 'another tenant''s owner edits no branch here');
select throws_ok($$ select public.update_department('c2050000-0000-0000-0000-0000000000c1', 'Hijacked', 'sales') $$,
                 'P0001', 'department is not in your tenant', 'another tenant''s owner edits no department here');
select throws_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                 'P0001', 'permission grant is not in your tenant', 'another tenant''s owner ends no override here');
select throws_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                 'P0001', 'branch assignment is not in your tenant', 'another tenant''s owner ends no placement here');

-- The owner.
reset role;
select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a1');
set local role authenticated;

select lives_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Target Renamed', '+201000000205') $$,
                'the owner edits a user''s name and phone');
select lives_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000013', false) $$,
                'the owner deactivates a user');
select throws_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000011', false) $$,
                 '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner cannot deactivate itself');
select lives_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Dahab Bay', 'office', '+20690000205', 'Lighthouse Road') $$,
                'the owner edits a branch');
select lives_ok($$ select public.set_branch_active('c2050000-0000-0000-0000-00000000000b', false) $$,
                'the owner deactivates a branch');
select lives_ok($$ select public.update_department('c2050000-0000-0000-0000-0000000000c1', 'Aswan Ticketing', 'ticketing') $$,
                'the owner edits a department');
select lives_ok($$ select public.set_department_active('c2050000-0000-0000-0000-0000000000c2', false) $$,
                'the owner deactivates a department');
select lives_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                'the owner ends a placement');
select isnt((select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'VIEW_ALL_BRANCHES', 'grant', null)),
            null, 'the owner grants an override and receives its id');
select throws_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'NO_SUCH_KEY', 'grant', null) $$,
                 'P0001', 'unknown permission key: NO_SUCH_KEY', 'an unknown key is refused by name');
select lives_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                'the owner ends an override');

-- What the RPCs stored, read as the table owner.
reset role;
select is((select concat_ws('|', full_name, phone, email, is_active) from public.users
           where id = 'c2050000-0000-0000-0000-000000000013'),
          'Target Renamed|+201000000205|target205@example.com|f',
          'the user keeps its email and carries the new name, phone and inactive state');
select is((select concat_ws('|', name, slug, branch_type, primary_phone, address, is_active) from public.branches
           where id = 'c2050000-0000-0000-0000-00000000000b'),
          'Dahab Bay|dahab|office|+20690000205|Lighthouse Road|f',
          'the branch keeps its slug and carries the edit and the inactive state');
select ok(exists (select 1 from public.events
                  where tenant_id = 'c2050000-0000-0000-0000-000000000001'
                    and event_type_code = 'branch_changed'
                    and entity_type = 'branch'
                    and entity_id = 'c2050000-0000-0000-0000-00000000000b'
                    and actor_user_id = 'c2050000-0000-0000-0000-000000000011'),
          'a branch edit is recorded as branch_changed with the owner as actor');
select is((select concat_ws('|', d1.name, d1.department_type_code, d1.is_active, d2.is_active)
           from public.departments d1, public.departments d2
           where d1.id = 'c2050000-0000-0000-0000-0000000000c1' and d2.id = 'c2050000-0000-0000-0000-0000000000c2'),
          'Aswan Ticketing|ticketing|t|f',
          'the department carries the edit, and the other one is inactive');
select ok((select ends_at is not null from public.user_branch_assignments
           where id = 'c2050000-0000-0000-0000-000000000055'),
          'the ended placement carries ends_at');
select ok((select not is_active and ends_at is not null from public.user_permission_grants
           where id = 'c2050000-0000-0000-0000-000000000062'),
          'the ended override is inactive and carries ends_at');
select ok(exists (select 1 from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
                  where g.user_id = 'c2050000-0000-0000-0000-000000000015' and p.key = 'VIEW_ALL_BRANCHES'
                    and g.effect = 'grant' and g.is_active
                    and g.created_by = 'c2050000-0000-0000-0000-000000000011'),
          'the granted override is live and attributed to the owner');

-- Session-less: there is no tenant to act in.
select set_config('request.jwt.claims', '', true);
select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Nobody', null, null, null) $$,
                 'P0001', 'no active tenant for caller', 'a session-less call has no tenant and changes nothing');

select * from finish();
rollback;
