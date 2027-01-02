-- pgTAP: the staff invitation goes through the account security door.
--
-- FOUND: a member added by an administrator got no email, so nobody new could choose a password and sign in.
--
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS REPLAY
create extension if not exists pgtap with schema extensions;

begin;
select plan(45);

create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;

insert into auth.users (id, email, email_confirmed_at) values
  ('c3750000-0000-0000-0000-0000000000a1','owner375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000a2','dm375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000a3','staff375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000b1','rival375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000c1','New375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000c2','stranger375@example.com', null);
insert into public.tenants (id, name, slug, status) values
  ('c3750000-0000-0000-0000-000000000001','Invite Travel','invite-travel-375','active'),
  ('c3750000-0000-0000-0000-000000000002','Rival Travel','rival-travel-375','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and t.id in ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000002');
insert into public.branches (id, tenant_id, name, slug) values
  ('c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-000000000001','Alexandria','alexandria-375'),
  ('c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-000000000001','Beni Suef','beni-suef-375'),
  ('c3750000-0000-0000-0000-00000000000c','c3750000-0000-0000-0000-000000000002','Siwa','siwa-375');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c3750000-0000-0000-0000-0000000000d1','c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
  ('c3750000-0000-0000-0000-0000000000d2','c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-00000000000b','sales','Beni Suef Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c3750000-0000-0000-0000-000000000011','c3750000-0000-0000-0000-000000000001','Owner','owner375@example.com',true,'c3750000-0000-0000-0000-0000000000a1'),
  ('c3750000-0000-0000-0000-000000000012','c3750000-0000-0000-0000-000000000001','Head A','dm375@example.com',true,'c3750000-0000-0000-0000-0000000000a2'),
  ('c3750000-0000-0000-0000-000000000013','c3750000-0000-0000-0000-000000000001','Staff A','staff375@example.com',true,'c3750000-0000-0000-0000-0000000000a3'),
  ('c3750000-0000-0000-0000-000000000014','c3750000-0000-0000-0000-000000000001','Newcomer A','new375@example.com',true,null),
  ('c3750000-0000-0000-0000-000000000015','c3750000-0000-0000-0000-000000000001','Newcomer B','newb375@example.com',true,null),
  ('c3750000-0000-0000-0000-000000000016','c3750000-0000-0000-0000-000000000001','Left before joining','gone375@example.com',false,null),
  ('c3750000-0000-0000-0000-000000000017','c3750000-0000-0000-0000-000000000001','Newcomer C','stranger375@example.com',true,null),
  ('c3750000-0000-0000-0000-000000000021','c3750000-0000-0000-0000-000000000002','Rival','rival375@example.com',true,'c3750000-0000-0000-0000-0000000000b1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select 'c3750000-0000-0000-0000-000000000001', v.u::uuid, v.b::uuid, v.d::uuid, true from (values
  ('c3750000-0000-0000-0000-000000000011','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000012','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000013','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000014','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000015','c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-0000000000d2')) v(u,b,d);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
select v.t::uuid, v.u::uuid, r.id, v.s, v.b::uuid, v.d::uuid from (values
  ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000011','owner','tenant',null,null),
  ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000012','department_manager','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000013','employee','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000014','employee','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
  ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000015','employee','department','c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-0000000000d2'),
  ('c3750000-0000-0000-0000-000000000002','c3750000-0000-0000-0000-000000000021','owner','tenant',null,null)) v(t,u,rc,s,b,d)
join public.roles r on r.code = v.rc;

-- The department manager.
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
set local role authenticated;
select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite'), null::uuid,
          'a department manager invites an unclaimed member of its department; no identity is returned');
select is((select count(*)::int from pg_locks l, (select hashtextextended('user_security_requests:c3750000-0000-0000-0000-000000000012', 0) as k) h
            where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.mode = 'ExclusiveLock' and l.granted and l.objsubid = 1
              and l.classid::bigint = ((h.k >> 32) & 4294967295) and l.objid::bigint = (h.k & 4294967295)), 1,
          'one caller''s requests are counted one after another: the count is held until the request ends');
select is((select email from public.users where id = 'c3750000-0000-0000-0000-000000000014'), 'new375@example.com',
          'the caller reads the address the server sends the invitation to');
select lives_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                'an invitation can be sent again while it is unclaimed');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000015','invite') $$,
                 '42501','permission denied: the user is outside the part of the organisation you manage','not in another branch');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000013','invite') $$,
                 'P0001','the user already has a sign-in identity','a member who already signs in is not invited');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000012','invite') $$,
                 '42501','permission denied: you do not change your own account security here','nobody invites themselves');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','reset_password') $$,
                 'P0001','the user has no sign-in identity yet','the other actions still need an identity');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','Invite') $$,
                 '22023',null,'an unknown action is still refused');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000013', null) $$,
                 '22023',null,'and so is no action at all');
-- Two invitations above count; refused calls record nothing.
select lives_ok($$ do $d$ begin for i in 1..18 loop
                     perform public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite');
                   end loop; end $d$ $$, 'twenty requests in ten minutes pass');
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 'PT429',null,'the twenty-first is refused: invitations share the one limit');

-- The owner.
reset role;
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000016','invite') $$,
                 'P0001','the membership is not active','a member who left is not invited');
-- A note may go with a change of access. It stays with that change alone.
select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','suspend',' Lost laptop '), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
          'the owner suspends a member with a note');
select is(coalesce(current_setting('app.transition_reason', true), ''), '', 'the note is cleared after the change');
select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','unsuspend'), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
          'a caller that sends no note still works');
select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','reset_password','New phone'), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
          'a reset may carry one too');
select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','reset_password','   '), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
          'a note of spaces is no note');

-- An employee without the key, and another company's owner.
reset role;
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a3');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 '42501',null,'an employee invites nobody');
reset role;
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000b1');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 'P0001','target user is not in your tenant','another company reaches nobody here');
reset role;
set local role anon;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 '42501',null,'a signed-out caller has no door');
reset role;
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c2');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 'P0001','no active tenant for caller','someone signed in without a membership is told so');

-- What was recorded.
reset role;
select is((select count(*)::int from app.user_security_requests where action = 'invite'
            and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'each accepted invitation is recorded once');
select is((select count(*)::int from public.events where event_type_code = 'user_invited'
            and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'each has its own audit event');
select is((select count(*)::int from public.events where event_type_code = 'user_invited' and payload ->> 'action' = 'invite'
            and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'and the event names the action');
select results_eq($$ select reason from public.events where event_type_code = 'user_deactivated'
                     and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013' $$,
                  $$ values ('Lost laptop'::text) $$, 'the suspension keeps its note, trimmed');
select results_eq($$ select reason from public.events where event_type_code = 'user_reactivated'
                     and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013' $$,
                  $$ values (null::text) $$, 'the return has none');
select results_eq($$ select reason from public.events where event_type_code = 'password_reset'
                     and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013'
                     order by reason nulls last $$,
                  $$ values ('New phone'::text), (null) $$, 'the first reset keeps its own, the second has none');
select ok(not has_function_privilege('anon', 'app.request_user_security_action(uuid, text, text)', 'execute')
          and not has_function_privilege('anon', 'public.request_user_security_action(uuid, text, text)', 'execute'),
          'the replaced functions stay closed to a signed-out caller');

-- The limit looks back ten minutes.
update app.user_security_requests set created_at = now() - interval '9 minutes' where actor_user_id = 'c3750000-0000-0000-0000-000000000012';
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
set local role authenticated;
select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                 'PT429',null,'twenty requests nine minutes ago still count');
reset role;
update app.user_security_requests set created_at = now() - interval '11 minutes' where actor_user_id = 'c3750000-0000-0000-0000-000000000012';
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
set local role authenticated;
select lives_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                'eleven minutes later the manager may invite again');
reset role;

-- Claiming: the verified address, in any case, links the invited membership; an unverified one does not.
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c2');
set local role authenticated;
select throws_ok($$ select * from public.activate_membership() $$, '42501', null,
                 'an address nobody has proven claims nothing');
reset role;
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c1');
set local role authenticated;
select is((select count(*)::int from public.activate_membership() where is_active), 1, 'the invited person claims the membership');
reset role;
select is((select auth_user_id from public.users where id = 'c3750000-0000-0000-0000-000000000014'),
          'c3750000-0000-0000-0000-0000000000c1'::uuid, 'and it is linked to them');

-- A password is removed only from an account whose address nobody has proven, also when a membership already holds it.
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, email_confirmed_at) values
  ('c3750000-0000-0000-0000-0000000000c3','proven375@example.com', now()),
  ('c3750000-0000-0000-0000-0000000000c4','held375@example.com', null);
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c3750000-0000-0000-0000-000000000022','c3750000-0000-0000-0000-000000000002','Held','held375@example.com',true,'c3750000-0000-0000-0000-0000000000c4');
update auth.users set encrypted_password = 'typed by ' || email where id::text like 'c3750000-%c_';
set local role service_role;
select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2'), true, 'the password a stranger typed for an unproven address is removed');
select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c1'), false, 'a member who joined has an owner');
select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c3'), false, 'so has an address its owner proved but has not joined with');
select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c4'), true, 'a membership is no proof of the address: that password goes too');
select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000ff'), false, 'an account that does not exist is not cleared');
select is(public.clear_unclaimed_password(null), false, 'nor is no account at all');
reset role;
select results_eq($$ select email::text, encrypted_password::text from auth.users where id::text like 'c3750000-%c_' order by id $$,
  $$ values ('New375@example.com','typed by New375@example.com'), ('stranger375@example.com',''),
            ('proven375@example.com','typed by proven375@example.com'), ('held375@example.com','') $$,
  'only the passwords of unproven addresses are gone; the two owners keep theirs');
select ok(not has_function_privilege('authenticated', 'app.clear_unclaimed_password(uuid)', 'execute')
          and not has_function_privilege('anon', 'app.clear_unclaimed_password(uuid)', 'execute'),
          'the function behind the door is the platform''s alone');
select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2') $$, '42501', null, 'an owner cannot call it');
reset role;
set local role anon;
select throws_ok($$ select public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2') $$, '42501', null, 'neither can a visitor');
reset role;
select is((select count(*)::int from pg_proc where proname = 'clear_unclaimed_password' and prosecdef), 1, 'only the inner function runs as its owner');
select * from finish();
rollback;
