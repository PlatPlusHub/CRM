-- F4 item 1 (SPEC-369): a company's own feature groups, a company-wide switch per feature, and one user's
-- features saved in one step.
-- FOUND (at 50d35c9): groups fixed in public.permissions, no company switch, user overrides saved one by one.
-- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
create extension if not exists pgtap with schema extensions;
begin;
select plan(96);

create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
-- The catalogue row of one key, as group:on.
create function pg_temp.feature(p_key text) returns text language sql as $$
  select c.group_code || ':' || c.is_enabled from public.feature_catalog() c where c.permission_key = p_key;
$$;
-- The live overrides of the employee, as KEY=effect.
create function pg_temp.overrides() returns text language sql as $$
  select coalesce(string_agg(p.key || '=' || g.effect, ' ' order by p.key), 'none')
  from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
  where g.user_id = 'c2240000-0000-0000-0000-000000000012' and g.is_active and (g.ends_at is null or g.ends_at > now());
$$;
-- Keys where the explanation and the decision disagree for the caller.
create function pg_temp.disagreements() returns bigint language sql as $$
  select count(*) from public.effective_permissions() e where e.effective is distinct from app.has_permission(e.permission_key);
$$;
create temp table made (label text primary key, code text);
grant select, insert on made to authenticated;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('c2240000-0000-0000-0000-0000000000a1','owner224@example.com'),
  ('c2240000-0000-0000-0000-0000000000a2','emp224@example.com'),
  ('c2240000-0000-0000-0000-0000000000b1','rival224@example.com');
insert into public.tenants (id, name, slug, status, default_currency_code) values
  ('c2240000-0000-0000-0000-000000000001','Feature Travel','feature-travel-224','active','EGP'),
  ('c2240000-0000-0000-0000-000000000002','Rival Travel','rival-travel-224','active','EGP');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active'
from public.tenants t cross join public.subscription_plans sp
where sp.plan_code = 'enterprise'
  and t.id in ('c2240000-0000-0000-0000-000000000001','c2240000-0000-0000-0000-000000000002');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2240000-0000-0000-0000-000000000011','c2240000-0000-0000-0000-000000000001','Owner','owner224@example.com',true,'c2240000-0000-0000-0000-0000000000a1'),
  ('c2240000-0000-0000-0000-000000000012','c2240000-0000-0000-0000-000000000001','Emp','emp224@example.com',true,'c2240000-0000-0000-0000-0000000000a2'),
  ('c2240000-0000-0000-0000-000000000021','c2240000-0000-0000-0000-000000000002','Rival','rival224@example.com',true,'c2240000-0000-0000-0000-0000000000b1');
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.tid, v.uid, r.id, 'tenant'
from (values ('c2240000-0000-0000-0000-000000000001'::uuid,'c2240000-0000-0000-0000-000000000011'::uuid,'owner'),
             ('c2240000-0000-0000-0000-000000000001','c2240000-0000-0000-0000-000000000012','employee'),
             ('c2240000-0000-0000-0000-000000000002','c2240000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
join public.roles r on r.code = v.role_code;

-- The surface.
select ok((select bool_and(not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
                           and not has_function_privilege('anon', p.oid, 'execute')) and count(*) = 7
           from pg_proc p where p.pronamespace = 'public'::regnamespace
             and p.proname in ('feature_catalog','feature_group_list','save_feature_group','remove_feature_group',
                               'move_features','switch_features','set_member_features')),
          'the seven public functions are SECURITY INVOKER, open to authenticated and closed to anon');
select ok((select bool_and(c.relrowsecurity
                           and has_table_privilege('authenticated', c.oid, 'select')
                           and not has_table_privilege('authenticated', c.oid, 'insert')
                           and not has_table_privilege('authenticated', c.oid, 'update')
                           and not has_table_privilege('authenticated', c.oid, 'delete')
                           and not has_table_privilege('anon', c.oid, 'select'))
           from pg_class c where c.oid in ('public.feature_groups'::regclass, 'public.tenant_features'::regclass)),
          'both tables have RLS, authenticated reads only, anon nothing');

-- No session, then an employee.
select set_config('request.jwt.claims', '', true);
set local role authenticated;
select throws_ok($$ select public.switch_features('{CREATE_LEAD}', false) $$, 'P0001', 'no active tenant for caller',
                 'without a session nobody switches a feature');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
select ok(app.has_permission('CREATE_LEAD'), 'the employee starts with CREATE_LEAD from its role');
select throws_like($$ select * from public.feature_catalog() $$, '%permission denied%', 'an employee cannot read the catalogue');
select throws_like($$ select public.save_feature_group(null, 'Mine', 1) $$, '%permission denied%', 'an employee cannot make a group');
select throws_like($$ select public.remove_feature_group('leads') $$, '%permission denied%', 'an employee cannot remove a group');
select throws_like($$ select public.move_features('{CREATE_LEAD}', null) $$, '%permission denied%', 'an employee cannot move a feature');
select throws_like($$ select public.switch_features('{CREATE_LEAD}', false) $$, '%permission denied%', 'an employee cannot switch a feature');
select throws_like($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS}', '{}') $$,
                   '%permission denied%', 'an employee cannot give itself a feature');

-- The owner's catalogue.
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
select ok((select bool_and(c.is_enabled and c.group_code = c.built_in_group) and count(*) > 50 from public.feature_catalog() c),
          'with nothing set every feature is on and in its built-in group');
select is((select count(*) from public.feature_catalog() c
           where c.permission_key in ('MANAGE_SUBSCRIPTION','REVIEW_SUBSCRIPTION_PAYMENT')), 0::bigint,
          'the platform''s own keys are not a company''s features');
select ok((select count(*) from public.permissions p where p.is_active) = (select count(*) + 2 from public.feature_catalog())
          and (select bool_and(c.built_in_group = coalesce(p.capability_group, 'other'))
               from public.feature_catalog() c join public.permissions p on p.key = c.permission_key),
          'every other active key is in the catalogue, one without a group under Other, so a new key cannot miss its switch');
select is((select string_agg(c.permission_key, ' ' order by c.permission_key) from public.feature_catalog() c where not c.can_switch_off),
          'MANAGE_PERMISSIONS MANAGE_TENANT_SETTINGS MANAGE_USERS', 'exactly three features have no off switch');
select ok((select bool_and(g.is_built_in and g.is_active and g.name is null) and count(*) > 3 from public.feature_group_list() g),
          'the built-in groups are listed before anything is saved');

-- Groups.
insert into made select 'desk', public.save_feature_group(null, '  Front desk  ', 5);
select is((select g.name || ':' || g.sort_order || ':' || g.is_built_in from public.feature_group_list() g join made m on m.code = g.code and m.label = 'desk'),
          'Front desk:5:false', 'a new group is saved with its name trimmed');
select throws_ok($$ select public.save_feature_group(null, 'front DESK', 6) $$, '23505', null, 'two groups cannot share a name');
select throws_ok($$ select public.save_feature_group(null, '   ', 6) $$, '23514', null, 'a company''s own group needs a name');
select throws_ok($$ select public.save_feature_group('no_such_group', 'X', 6) $$, 'P0002', 'the feature group was not found', 'an unknown group is refused');
select is(public.move_features('{CREATE_LEAD,CREATE_CUSTOMER,CREATE_LEAD}', (select code from made where label = 'desk')), 2, 'two features move, the repeated key once');
select is(pg_temp.feature('CREATE_LEAD'), (select code from made where label = 'desk') || ':true', 'a moved feature shows in its new group and stays on');
select is(public.move_features('{CREATE_LEAD}', (select code from made where label = 'desk')), 0, 'moving a feature where it already is changes nothing');
select throws_ok($$ select public.move_features('{CREATE_LEAD}', 'no_such_group') $$, 'P0002', 'the feature group was not found', 'a feature cannot move to an unknown group');
select throws_ok($$ select public.move_features('{CREATE_LEAD,NO_SUCH_KEY}', null) $$, '22023', 'unknown feature: NO_SUCH_KEY', 'an unknown feature is refused');
select is(pg_temp.feature('CREATE_LEAD'), (select code from made where label = 'desk') || ':true', 'and the refused call moved nothing');

-- Another company sees and changes only its own.
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
select ok(not exists (select 1 from public.feature_group_list() g join made m on m.code = g.code and m.label = 'desk')
          and not exists (select 1 from public.feature_groups) and not exists (select 1 from public.tenant_features),
          'the other company sees none of it, by function or by table');
select throws_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'the other company cannot remove the group');
select throws_ok(format($$ select public.move_features('{CREATE_LEAD}', %L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'nor use it');
select throws_like($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS}', '{}') $$,
                   '%not in your tenant%', 'nor change the other company''s user');

-- Removing a group changes no access.
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
select lives_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')), 'the group is removed');
select is(pg_temp.feature('CREATE_LEAD'), 'other:true', 'its features fall to Other and stay on');
select throws_ok(format($$ select public.move_features('{CREATE_LEAD}', %L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'a removed group takes no features');
select is(public.move_features('{CREATE_LEAD,CREATE_CUSTOMER}', null), 2, 'both features go back to their built-in group');

-- The company switch.
select is(public.switch_features('{CREATE_LEAD,CREATE_CUSTOMER}', false), 2, 'two features are switched off together');
select ok(not app.has_permission('CREATE_LEAD') and pg_temp.disagreements() = 0,
          'the owner loses the switched-off feature too, and the explanation agrees for every key');
select throws_ok($$ select public.switch_features('{CREATE_TASK,MANAGE_PERMISSIONS}', false) $$, '23514', null, 'the way back in cannot be switched off');
select is(split_part(pg_temp.feature('CREATE_TASK'), ':', 2), 'true', 'and the refused call switched nothing');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
select ok(not app.has_permission('CREATE_LEAD') and app.has_permission('CREATE_TASK') and pg_temp.disagreements() = 0,
          'the employee loses exactly the switched-off features');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
select ok(app.has_permission('CREATE_LEAD'), 'the other company keeps the feature');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
select is(public.switch_features('{CREATE_LEAD,CREATE_CUSTOMER,CREATE_TASK}', true), 2, 'switching back on counts only what was off');

-- One user's features in one step.
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS,CREATE_TASK}', '{CREATE_LEAD}'), 2,
          'one key is given, one refused, and one the role already gives is left alone');
select is(pg_temp.overrides(), 'CREATE_LEAD=deny VIEW_FINANCIAL_DOCUMENTS=grant', 'only the two needed overrides are stored');
select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{NO_SUCH_KEY}') $$,
                 '22023', 'unknown permission key: NO_SUCH_KEY', 'an unknown key stops the whole save');
select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{CREATE_LEAD}') $$,
                 '22023', 'a feature cannot be both on and off', 'a key in both lists is refused');
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{VIEW_FINANCIAL_DOCUMENTS}') || ' ' || pg_temp.overrides(),
          '2 none', 'the reverse save ends both overrides and leaves the role as it was');

-- What was recorded.
reset role;
select is((select count(*) from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001'
             and e.event_type_code = 'feature_switched' and e.severity_code = 'security' and e.actor_user_id = 'c2240000-0000-0000-0000-000000000011'), 4::bigint,
          'every switch is recorded as a security event with its actor');
select is((select count(*) from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001'
             and e.event_type_code = 'feature_group_changed'), 6::bigint,
          'every group change is recorded: one made, one removed, four moves');

-- Edges. What the rows themselves refuse, whoever writes them.
select set_config('request.jwt.claims', '', true);
-- The newest records of one kind in this company's log, newest first, as from>to.
create function pg_temp.newest(p_type text, p_count integer) returns text language sql security definer as $$
  select string_agg(e.previous_state || '>' || e.new_state, ' ' order by e.seq desc)
  from (select * from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001' and e.event_type_code = p_type
        order by e.seq desc limit p_count) e;
$$;
grant execute on function pg_temp.newest(text, integer) to authenticated;
select throws_ok($$ update public.feature_groups set code = 'other_code' where tenant_id = 'c2240000-0000-0000-0000-000000000001' $$,
                 '23514', 'the company, code and origin of a feature group cannot change', 'a saved group keeps its identity');
select throws_ok($$ update public.tenant_features set permission_id = (select id from public.permissions where key = 'CREATE_TASK')
                    where tenant_id = 'c2240000-0000-0000-0000-000000000001'
                      and permission_id = (select id from public.permissions where key = 'CREATE_LEAD') $$,
                 '23514', 'the company, feature and origin of a feature row cannot change', 'a saved feature row keeps its identity');

-- The other company sets up everything differently first; this company must not notice.
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
set local role authenticated;
insert into made select 'rival', public.save_feature_group(null, 'Rival group', 1);
select is(public.save_feature_group('Booking', 'Rival bookings', 1) || ':' || public.switch_features('{CREATE_LEAD,CREATE_COMPLAINT}', false)
          || ':' || public.move_features('{CREATE_TASK}', 'Finance') || ':' || public.move_features('{CREATE_LEAD}', (select code from made where label = 'rival')),
          'Booking:2:1:1', 'the other company renames, switches and moves its own');
select lives_ok($$ select public.remove_feature_group('CRM') $$, 'and removes a built-in group for itself');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
select ok(pg_temp.disagreements() = 0 and app.has_permission('CREATE_LEAD') and app.has_permission('CREATE_COMPLAINT'),
          'the other company''s switches change no permission here');
select ok((select count(*) = count(distinct c.permission_key) and bool_and(c.is_enabled and c.group_code = coalesce(c.built_in_group, 'other'))
           from public.feature_catalog() c), 'the catalogue lists each feature once, on and in its built-in group');
select is((select string_agg(g.code || '=' || coalesce(g.name, '-') || ':' || g.is_active, ' ' order by g.code) from public.feature_group_list() g where g.code in ('Booking', 'CRM')),
          'Booking=-:true CRM=-:true', 'the built-in groups keep their own name and stay');
select throws_ok(format($$ select public.save_feature_group(%L, 'Mine now', 1) $$, (select code from made where label = 'rival')),
                 'P0002', 'the feature group was not found', 'a group code of another company is unknown here');
select is((select string_agg(c.permission_key, ' ' order by c.permission_key) from public.feature_catalog() c where not c.can_switch_off),
          'MANAGE_PERMISSIONS MANAGE_TENANT_SETTINGS MANAGE_USERS', 'exactly the three ways back in are marked as always on');
select throws_ok($$ select public.switch_features('{MANAGE_USERS}', false) $$, '23514', null, 'managing users cannot be switched off');
select throws_ok($$ select public.switch_features('{MANAGE_TENANT_SETTINGS}', false) $$, '23514', null, 'nor managing the company settings');
select throws_ok($$ select public.switch_features('{CREATE_TASK}', null) $$, '22023', 'say whether the features are on or off', 'a switch needs a direction');
select throws_ok($$ select public.switch_features('{MANAGE_SUBSCRIPTION}', false) $$, '22023', 'unknown feature: MANAGE_SUBSCRIPTION', 'a platform key is not a company feature');

-- What each change records.
select is(public.move_features('{CREATE_TASK}', 'Finance') || ':' || public.move_features('{CREATE_TASK}', 'Booking') || ':' || pg_temp.feature('CREATE_TASK'),
          '1:1:Booking:true', 'a feature moves to one built-in group and on to another');
select is(pg_temp.newest('feature_group_changed', 2), 'Finance>Booking CRM>Finance',
          'each move records the group it left');
select is(public.switch_features('{CREATE_COMPLAINT}', false) || ':' || pg_temp.feature('CREATE_COMPLAINT'), '1:CRM:false', 'a switched off feature shows as off');
select is(pg_temp.newest('feature_switched', 1), 'on>off', 'the switch records on before and off after');
select is(public.switch_features('{CREATE_COMPLAINT}', true) || ':' || public.move_features('{CREATE_TASK}', null), '1:1', 'both go back');
select is(pg_temp.newest('feature_group_changed', 1) || ':' || public.move_features('{CREATE_COMPLAINT}', 'CRM'), 'Booking>CRM:0', 'the way back names the built-in group, and a feature already at home does not move');

-- Built-in groups: named, ordered, removed and brought back.
select is(public.save_feature_group('CRM', 'Sales team', 50), 'CRM', 'a built-in group takes the company''s name');
select is(public.save_feature_group('CRM', 'Sales desk', 3), 'CRM', 'and a second one');
select is((select g.name || ':' || g.sort_order || ':' || g.is_built_in || ':' || g.is_active from public.feature_group_list() g where g.code = 'CRM'),
          'Sales desk:3:true:true', 'the last name and order count');
select is((select array_agg(g.code order by g.n) from public.feature_group_list() with ordinality g(code, name, sort_order, is_built_in, is_active, n)),
          (select array_agg(g.code order by g.sort_order, g.code) from public.feature_group_list() g), 'the groups are listed in the company''s order');
select lives_ok($$ select public.remove_feature_group('CRM') $$, 'a built-in group is removed');
select lives_ok($$ select public.remove_feature_group('Marketing') $$, 'also one that was never renamed');
select is((select string_agg(g.code || ':' || g.is_active, ' ' order by g.code) from public.feature_group_list() g where g.code in ('CRM', 'Marketing'))
          || ' ' || pg_temp.feature('CREATE_TASK'), 'CRM:false Marketing:false other:true', 'both stay listed as removed and their features fall to Other');
select throws_ok($$ select public.remove_feature_group('CRM') $$, 'P0002', 'the feature group was not found', 'a removed built-in group cannot be removed again');
select throws_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')),
                 'P0002', 'the feature group was not found', 'nor a removed group of the company');
select throws_ok($$ select public.move_features('{CREATE_LEAD}', 'CRM') $$, 'P0002', 'the feature group was not found', 'and it takes no features');
select is(public.save_feature_group('CRM', null, 10) || ':' || pg_temp.feature('CREATE_TASK'), 'CRM:CRM:true', 'saving it brings it back with its features');
insert into made select 'desk2', public.save_feature_group(null, 'Front desk', 5);
select is((select count(*) from public.feature_groups g where g.name = 'Front desk'), 2::bigint, 'the name of a removed group can be used again');
select throws_ok($$ select public.save_feature_group(null, 'Too far', 1001) $$, '23514', null, 'the order ends at 1000');
select throws_ok(format($$ select public.save_feature_group(null, %L, 1) $$, repeat('n', 61)), '23514', null, 'a name has at most 60 characters');

-- An employee, and a user of another company.
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
select ok(not exists (select 1 from public.feature_groups) and not exists (select 1 from public.tenant_features), 'an employee reads neither table');
select throws_ok($$ select * from public.feature_group_list() $$, '42501', null, 'nor the list of groups');
select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{}', '{}') $$, '42501', null, 'nor saves a user''s features');
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000021', '{}', '{}') $$, 'P0002', 'target user is not in your tenant', 'a user of another company is refused, even with nothing to save');

-- Overrides with a date: a future one is ended when it says the opposite, and counts for nothing when it agrees; nor does an expired one.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, is_active, starts_at, ends_at)
select 'c2240000-0000-0000-0000-000000000001', 'c2240000-0000-0000-0000-000000000012', p.id, v.effect, true, now() + v.s, now() + v.e
from (values ('CREATE_TASK', 'deny', interval '1 day', interval '9 days'), ('MANAGE_CUSTOMER_CREDIT', 'grant', interval '1 day', interval '9 days'),
             ('VOID_INVOICE', 'grant', interval '-9 days', interval '-1 day')) as v(k, effect, s, e)
join public.permissions p on p.key = v.k;
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
set local role authenticated;
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_TASK}', '{}'), 1, 'switching a feature on ends a refusal that has not started yet');
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{MANAGE_CUSTOMER_CREDIT}', '{}'), 1, 'a permission that starts later does not count as given');
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VOID_INVOICE}', '{}'), 1, 'nor does an expired one');
select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{MANAGE_CUSTOMER_CREDIT,VOID_INVOICE}', '{}'), 0, 'saving the same again changes nothing');
reset role;
select set_config('request.jwt.claims', '', true);
select ok(not exists (select 1 from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
                      where g.user_id = 'c2240000-0000-0000-0000-000000000012' and p.key = 'CREATE_TASK' and g.is_active)
          and (select count(*) = 2 and bool_and(g.starts_at <= now() and (g.ends_at is null or g.ends_at > now()))
               from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
               where g.user_id = 'c2240000-0000-0000-0000-000000000012' and p.key in ('MANAGE_CUSTOMER_CREDIT', 'VOID_INVOICE') and g.is_active),
          'the refusal is gone and both permissions are live now');
select ok((select bool_and(g.created_by = 'c2240000-0000-0000-0000-000000000011') from public.feature_groups g where g.tenant_id = 'c2240000-0000-0000-0000-000000000001')
          and (select bool_and(f.created_by = 'c2240000-0000-0000-0000-000000000011') from public.tenant_features f where f.tenant_id = 'c2240000-0000-0000-0000-000000000001'),
          'every row names the user who made it');

-- A feature the platform retired.
update public.permissions set is_active = false where key = 'CREATE_COMPLAINT';
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
set local role authenticated;
select ok(not exists (select 1 from public.feature_catalog() c where c.permission_key = 'CREATE_COMPLAINT'), 'a retired feature leaves the catalogue');
select throws_ok($$ select public.switch_features('{CREATE_COMPLAINT}', false) $$, '22023', 'unknown feature: CREATE_COMPLAINT', 'it cannot be switched');
select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_COMPLAINT}', '{}') $$, '22023', 'unknown permission key: CREATE_COMPLAINT', 'nor given to a user');

-- The subscription: a smaller plan is shown, a suspended one stops changes.
reset role;
select set_config('request.jwt.claims', '', true);
update public.subscriptions set subscription_plan_id = (select id from public.subscription_plans where plan_code = 'starter')
where tenant_id = 'c2240000-0000-0000-0000-000000000001';
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
set local role authenticated;
select ok((select bool_and(c.plan_allows = (p.required_feature_code is null or app.plan_allows(p.required_feature_code))) and not bool_and(c.plan_allows)
           from public.feature_catalog() c join public.permissions p on p.key = c.permission_key), 'the catalogue shows what the plan leaves out');
reset role;
select set_config('request.jwt.claims', '', true);
update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = 'c2240000-0000-0000-0000-000000000001';
select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
set local role authenticated;
select throws_ok($$ select public.save_feature_group(null, 'While suspended', 5) $$, '42501', null, 'a suspended company saves no group');
select throws_ok($$ select public.switch_features('{CREATE_CUSTOMER}', false) $$, '42501', null, 'and switches no feature');

select * from finish();
rollback;
