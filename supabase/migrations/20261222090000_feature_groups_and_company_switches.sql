-- SPEC-369 (F4 item 1): the company's own feature groups, a company-wide switch per feature, and one user's
-- access saved in one step.
--
-- FOUND. A feature is a permission key. Its group is fixed in public.permissions, only a plan can switch a
-- key off for a company, and a user's access is saved one key at a time.
--
-- THE SHAPE.
--   * feature_groups: a company's own name, order or removal of a group. A group's code is a capability_group for
--     a built-in group and custom_<id> for the company's own. No row means the built-in group as it is, and a
--     null name means the built-in name.
--   * tenant_features: one row per feature a company moved or switched. No row means the built-in group, and on.
--   * app.has_permission and app.effective_permissions both refuse a switched-off key, in lockstep.
--   * MANAGE_PERMISSIONS, MANAGE_USERS and MANAGE_TENANT_SETTINGS have no off switch: they lead back in.
--   * app.set_member_features: a list of keys on and a list off for one user, all or nothing.
--
-- NOT CHANGED. app.holds_key_by_authority ignores the switch as it ignores the plan, so an owner can still give out
-- a role that carries a switched-off feature. A group is a label: it never decides access.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, 'event_type', v.c, v.l, v.s, true, true
from (values
    ('feature_group_changed', 'Feature Group Changed', 943),
    ('feature_switched', 'Feature Switched', 944)
) as v(c, l, s);

create table public.feature_groups (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    code text not null,
    name text,
    sort_order integer not null default 0,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint feature_groups_one_per_code_key unique (tenant_id, code),
    constraint feature_groups_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint feature_groups_code_check check (btrim(code) <> '' and length(code) <= 60),
    constraint feature_groups_own_group_has_a_name_check check (name is not null or not starts_with(code, 'custom_')),
    constraint feature_groups_name_check check (name = btrim(name) and name <> '' and length(name) <= 60),
    constraint feature_groups_sort_order_check check (sort_order between 0 and 1000)
);
comment on table public.feature_groups is
    'A company''s own name, order or removal of a feature group. No row means the built-in group as it is. A group never decides access.';
create unique index feature_groups_one_active_name_idx on public.feature_groups (tenant_id, lower(name)) where is_active;
create index feature_groups_created_by_idx on public.feature_groups (tenant_id, created_by);

create table public.tenant_features (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    permission_id uuid not null references public.permissions (id) on delete restrict,
    group_code text,
    is_enabled boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint tenant_features_one_per_feature_key unique (tenant_id, permission_id),
    constraint tenant_features_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.tenant_features is
    'One row per feature a company moved to another group or switched. No row means the built-in group, and on. app.has_permission refuses a key that is off.';
create index tenant_features_permission_id_idx on public.tenant_features (permission_id);
create index tenant_features_created_by_idx on public.tenant_features (tenant_id, created_by);

create or replace function app.guard_feature_group_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if (new.id, new.tenant_id, new.code, new.created_by, new.created_at)
       is distinct from (old.id, old.tenant_id, old.code, old.created_by, old.created_at) then
        raise exception 'the company, code and origin of a feature group cannot change' using errcode = '23514';
    end if;
    new.updated_at := now();
    return new;
end;
$$;
revoke execute on function app.guard_feature_group_change() from public;

create or replace function app.guard_tenant_feature_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' then
        if (new.id, new.tenant_id, new.permission_id, new.created_by, new.created_at)
           is distinct from (old.id, old.tenant_id, old.permission_id, old.created_by, old.created_at) then
            raise exception 'the company, feature and origin of a feature row cannot change' using errcode = '23514';
        end if;
        new.updated_at := now();
    end if;
    if not new.is_enabled and exists (
        select 1 from public.permissions p
        where p.id = new.permission_id
          and p.key in ('MANAGE_PERMISSIONS', 'MANAGE_USERS', 'MANAGE_TENANT_SETTINGS')
    ) then
        raise exception 'this feature cannot be switched off: it is the way back in' using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke execute on function app.guard_tenant_feature_change() from public;

create trigger feature_groups_derive_created_by before insert or update on public.feature_groups
    for each row execute function app.derive_created_by();
create trigger feature_groups_enforce_subscription_write_gate before insert or update or delete on public.feature_groups
    for each row execute function app.enforce_subscription_write_gate();
create trigger feature_groups_guard_change before update on public.feature_groups
    for each row execute function app.guard_feature_group_change();
create trigger tenant_features_derive_created_by before insert or update on public.tenant_features
    for each row execute function app.derive_created_by();
create trigger tenant_features_enforce_subscription_write_gate before insert or update or delete on public.tenant_features
    for each row execute function app.enforce_subscription_write_gate();
create trigger tenant_features_guard_change before insert or update on public.tenant_features
    for each row execute function app.guard_tenant_feature_change();

-- Readable only through app.feature_catalog; the two permission functions read them as their owner.
alter table public.feature_groups enable row level security;
create policy tenant_read on public.feature_groups for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_PERMISSIONS')));
revoke all on table public.feature_groups from anon, authenticated;
grant select on table public.feature_groups to authenticated;
alter table public.tenant_features enable row level security;
create policy tenant_read on public.tenant_features for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_PERMISSIONS')));
revoke all on table public.tenant_features from anon, authenticated;
grant select on table public.tenant_features to authenticated;

-- The body of 20261206100000 with one more line: the company switch.
create or replace function app.has_permission(p_permission_key text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  return (
    with me as (
        select u.id, u.tenant_id
        from public.users u
        where u.auth_user_id = (select auth.uid())
          and u.is_active
          and u.tenant_id = app.current_tenant_id()
    ),
    perm as (
        select p.id, p.required_feature_code
        from public.permissions p
        where p.key = p_permission_key and p.is_active
    ),
    override as (
        select g.effect
        from public.user_permission_grants g
        join me on me.id = g.user_id and me.tenant_id = g.tenant_id
        join perm on perm.id = g.permission_id
        where g.is_active
          and g.starts_at <= now()
          and (g.ends_at is null or g.ends_at > now())
    )
    select
        -- An active deny ends the question. Checked first and independently of every grant path.
        not exists (select 1 from override where effect = 'deny')
        and (
            exists (select 1 from override where effect = 'grant')
            or exists (
                select 1
                from me
                join public.user_role_assignments ura
                    on ura.user_id = me.id
                   and ura.tenant_id = me.tenant_id
                   and ura.is_active
                   -- AUTH-2 (202607060700): an assignment that has not started grants nothing. The
                   -- same predicate the `override` CTE eight lines above already applies to
                   -- `user_permission_grants`, and the same one `app.visible_branch_ids` and
                   -- `app.visible_department_ids` apply to THIS table.
                   and ura.starts_at <= now()
                   and (ura.ends_at is null or ura.ends_at > now())
                join public.roles r on r.id = ura.role_id and r.is_active
                join public.role_permissions rp on rp.role_id = ura.role_id
                join perm on perm.id = rp.permission_id
            )
        )
        and app.plan_allows((select required_feature_code from perm))
        and not exists (
            select 1
            from public.tenant_features tf
            join me on me.tenant_id = tf.tenant_id
            join perm on perm.id = tf.permission_id
            where not tf.is_enabled
        )
  );
end;
$function$;

-- The body of 202607060700 with the same line, so the two keep agreeing.
create or replace function app.effective_permissions(p_user_id uuid default null)
returns table (
    permission_key text, capability_group text, action_kind text,
    from_role boolean, user_grant boolean, user_deny boolean,
    plan_allows boolean, effective boolean
)
language sql
stable
security definer
set search_path = ''
as $$
    with target as (
        select coalesce(p_user_id, app.current_user_id()) as uid,
               app.current_tenant_id() as tid
    ),
    rows as (
        select p.key as k,
               p.capability_group as g,
               p.action_kind as a,
               exists (select 1
                         from public.user_role_assignments ura
                         join public.roles r on r.id = ura.role_id and r.is_active
                         join public.role_permissions rp
                              on rp.role_id = ura.role_id and rp.permission_id = p.id
                        where ura.user_id = (select uid from target)
                          and ura.tenant_id = (select tid from target)
                          -- AUTH-2 (202607060700): moved in lockstep with `app.has_permission`.
                          and ura.is_active and ura.starts_at <= now()
                          and (ura.ends_at is null or ura.ends_at > now())) as fr,
               exists (select 1 from public.user_permission_grants ug
                        where ug.user_id = (select uid from target)
                          and ug.tenant_id = (select tid from target)
                          and ug.permission_id = p.id and ug.effect = 'grant' and ug.is_active
                          and ug.starts_at <= now() and (ug.ends_at is null or ug.ends_at > now())) as ugr,
               exists (select 1 from public.user_permission_grants ud
                        where ud.user_id = (select uid from target)
                          and ud.tenant_id = (select tid from target)
                          and ud.permission_id = p.id and ud.effect = 'deny' and ud.is_active
                          and ud.starts_at <= now() and (ud.ends_at is null or ud.ends_at > now())) as udn,
               app.plan_allows(p.required_feature_code) as pa,
               not exists (select 1 from public.tenant_features tf
                            where tf.tenant_id = (select tid from target)
                              and tf.permission_id = p.id and not tf.is_enabled) as sw
        from public.permissions p
        where p.is_active
          -- A caller may itemise their OWN permissions freely; itemising someone else's is reading
          -- the tenant's access matrix, which is what MANAGE_PERMISSIONS governs.
          and ((select uid from target) = app.current_user_id()
               or app.has_permission('MANAGE_PERMISSIONS'))
    )
    -- The precedence rule is restated here in exactly the order `has_permission` applies it, and
    -- assertion 11 of the new test proves the two agree for EVERY permission and every actor -- so a
    -- future edit to one that is not made to the other fails a test rather than misleading a reader.
    select k, g, a, fr, ugr, udn, pa,
           (not udn) and (ugr or fr) and pa and sw
    from rows
$$;

-- The features a company can organise and switch: every active key except the two that belong to the platform.
create or replace function app.feature_catalog()
returns table (permission_key text, built_in_group text, group_code text, is_enabled boolean,
               can_switch_off boolean, plan_allows boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    return query
        select p.key,
               coalesce(p.capability_group, 'other'),
               -- A removed or unknown group shows its features under other; access is untouched.
               case when g.is_active
                         or (g.id is null and exists (select 1 from public.permissions b
                                                      where b.is_active and b.capability_group = w.code))
                    then w.code else 'other' end,
               coalesce(f.is_enabled, true),
               p.key not in ('MANAGE_PERMISSIONS', 'MANAGE_USERS', 'MANAGE_TENANT_SETTINGS'),
               app.plan_allows(p.required_feature_code)
        from public.permissions p
        left join public.tenant_features f on f.tenant_id = v_tenant and f.permission_id = p.id
        cross join lateral (select coalesce(f.group_code, p.capability_group, 'other') as code) as w
        left join public.feature_groups g on g.tenant_id = v_tenant and g.code = w.code
        where p.is_active and p.key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT')
        order by p.key;
end;
$$;

create or replace function app.feature_group_list()
returns table (code text, name text, sort_order integer, is_built_in boolean, is_active boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    return query
        select coalesce(b.code, g.code), g.name, coalesce(g.sort_order, 0), b.code is not null, coalesce(g.is_active, true)
        from (select distinct p.capability_group as code from public.permissions p
              where p.is_active and p.capability_group is not null) as b
        full join (select * from public.feature_groups x where x.tenant_id = v_tenant) as g on g.code = b.code
        order by 3, 1;
end;
$$;

-- A null code makes a new group; saving a removed group brings it back.
create or replace function app.save_feature_group(p_code text, p_name text, p_sort_order integer)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_code text := p_code;
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    if v_code is null then
        v_code := 'custom_' || replace(gen_random_uuid()::text, '-', '');
    elsif not exists (select 1 from public.permissions p where p.is_active and p.capability_group = v_code)
      and not exists (select 1 from public.feature_groups g where g.tenant_id = v_tenant and g.code = v_code) then
        raise exception 'the feature group was not found' using errcode = 'P0002';
    end if;
    insert into public.feature_groups as g (tenant_id, code, name, sort_order)
    values (v_tenant, v_code, nullif(btrim(p_name), ''), coalesce(p_sort_order, 0))
    on conflict on constraint feature_groups_one_per_code_key do update
        set name = excluded.name, sort_order = excluded.sort_order, is_active = true
    returning g.id into v_id;
    perform app.record_event(v_tenant, 'feature_group_changed', 'feature_group', v_id, app.current_user_id(),
                             null, 'active', null, jsonb_build_object('code', v_code, 'name', nullif(btrim(p_name), '')));
    return v_code;
end;
$$;

create or replace function app.remove_feature_group(p_code text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    if exists (select 1 from public.permissions p where p.is_active and p.capability_group = p_code) then
        insert into public.feature_groups as g (tenant_id, code, is_active)
        values (v_tenant, p_code, false)
        on conflict on constraint feature_groups_one_per_code_key do update set is_active = false
            where g.is_active
        returning g.id into v_id;
    else
        update public.feature_groups g set is_active = false
        where g.tenant_id = v_tenant and g.code = p_code and g.is_active
        returning g.id into v_id;
    end if;
    if v_id is null then
        raise exception 'the feature group was not found' using errcode = 'P0002';
    end if;
    perform app.record_event(v_tenant, 'feature_group_changed', 'feature_group', v_id, app.current_user_id(),
                             'active', 'removed', null, jsonb_build_object('code', p_code));
end;
$$;

-- A null group sends the features back to their built-in group.
create or replace function app.move_features(p_permission_keys text[], p_group_code text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_key text;
    v_permission uuid;
    v_built_in text;
    v_old text;
    v_new text;
    v_id uuid;
    v_moved integer := 0;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    if p_group_code is not null
       and not exists (select 1 from public.feature_groups g
                       where g.tenant_id = v_tenant and g.code = p_group_code and g.is_active)
       and (exists (select 1 from public.feature_groups g where g.tenant_id = v_tenant and g.code = p_group_code)
            or not exists (select 1 from public.permissions p where p.is_active and p.capability_group = p_group_code)) then
        raise exception 'the feature group was not found' using errcode = 'P0002';
    end if;
    for v_key in select distinct u.k from unnest(p_permission_keys) as u(k) order by 1 loop
        v_permission := app.company_feature_id(v_key);
        v_id := null;
        -- Both sides are the group the company sees, so a first move names the built-in group it left.
        select coalesce(p.capability_group, 'other') into v_built_in from public.permissions p where p.id = v_permission;
        select f.group_code into v_old from public.tenant_features f
        where f.tenant_id = v_tenant and f.permission_id = v_permission;
        v_old := coalesce(v_old, v_built_in);
        v_new := coalesce(p_group_code, v_built_in);
        insert into public.tenant_features as f (tenant_id, permission_id, group_code)
        values (v_tenant, v_permission, p_group_code)
        on conflict on constraint tenant_features_one_per_feature_key do update set group_code = excluded.group_code
            where f.group_code is distinct from excluded.group_code
        returning f.id into v_id;
        if v_id is not null and v_old is distinct from v_new then
            v_moved := v_moved + 1;
            perform app.record_event(v_tenant, 'feature_group_changed', 'tenant_feature', v_id, app.current_user_id(),
                                     v_old, v_new, null, jsonb_build_object('permission_key', v_key));
        end if;
    end loop;
    return v_moved;
end;
$$;

-- One feature or a whole group: the caller passes the keys. All or nothing.
create or replace function app.switch_features(p_permission_keys text[], p_is_enabled boolean)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_key text;
    v_permission uuid;
    v_was boolean;
    v_id uuid;
    v_switched integer := 0;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    if p_is_enabled is null then
        raise exception 'say whether the features are on or off' using errcode = '22023';
    end if;
    for v_key in select distinct u.k from unnest(p_permission_keys) as u(k) order by 1 loop
        v_permission := app.company_feature_id(v_key);
        select f.is_enabled into v_was from public.tenant_features f
        where f.tenant_id = v_tenant and f.permission_id = v_permission;
        v_was := coalesce(v_was, true);
        continue when v_was = p_is_enabled;
        insert into public.tenant_features as f (tenant_id, permission_id, is_enabled)
        values (v_tenant, v_permission, p_is_enabled)
        on conflict on constraint tenant_features_one_per_feature_key do update set is_enabled = excluded.is_enabled
        returning f.id into v_id;
        v_switched := v_switched + 1;
        perform app.record_event(v_tenant, 'feature_switched', 'tenant_feature', v_id, app.current_user_id(),
                                 case when v_was then 'on' else 'off' end, case when p_is_enabled then 'on' else 'off' end,
                                 null, jsonb_build_object('permission_key', v_key), 'security');
    end loop;
    return v_switched;
end;
$$;

create or replace function app.company_feature_id(p_permission_key text)
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
    v_id uuid;
begin
    select p.id into v_id from public.permissions p
    where p.key = p_permission_key and p.is_active
      and p.key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT');
    if v_id is null then
        raise exception 'unknown feature: %', coalesce(p_permission_key, 'null') using errcode = '22023';
    end if;
    return v_id;
end;
$$;
revoke execute on function app.company_feature_id(text) from public;

-- One user's features in one step. A feature is turned on by lifting a refusal and granting only what no role gives,
-- and off by ending a grant and refusing only what a role gives, so a role change later still works as expected.
-- SECURITY INVOKER: every write goes through the two existing functions and their guards.
create or replace function app.set_member_features(p_user_id uuid, p_keys_on text[], p_keys_off text[])
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_changed integer := 0;
    v_grant uuid;
    r record;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
        raise exception 'target user is not in your tenant' using errcode = 'P0002';
    end if;
    if coalesce(p_keys_on, '{}') && coalesce(p_keys_off, '{}') then
        raise exception 'a feature cannot be both on and off' using errcode = '22023';
    end if;

    for r in
        select w.k, w.is_on, p.id as permission_id, e.from_role
        from (select distinct u.k, true as is_on from unnest(p_keys_on) as u(k)
              union all
              select distinct u.k, false from unnest(p_keys_off) as u(k)) as w
        left join public.permissions p on p.key = w.k and p.is_active
        left join app.effective_permissions(p_user_id) e on e.permission_key = w.k
        order by w.k
    loop
        if r.permission_id is null then
            raise exception 'unknown permission key: %', coalesce(r.k, 'null') using errcode = '22023';
        end if;
        -- The opposite override ends first, one that has not started yet included.
        select g.id into v_grant from public.user_permission_grants g
        where g.tenant_id = v_tenant and g.user_id = p_user_id and g.permission_id = r.permission_id
          and g.effect = case when r.is_on then 'deny' else 'grant' end
          and g.is_active and (g.ends_at is null or g.ends_at > now());
        if v_grant is not null then
            perform app.revoke_user_permission(v_grant);
            v_changed := v_changed + 1;
        end if;
        if r.from_role is distinct from r.is_on and not exists (
            select 1 from public.user_permission_grants g
            where g.tenant_id = v_tenant and g.user_id = p_user_id and g.permission_id = r.permission_id
              and g.effect = case when r.is_on then 'grant' else 'deny' end
              and g.is_active and g.starts_at <= now() and (g.ends_at is null or g.ends_at > now())
        ) then
            perform app.grant_user_permission(p_user_id, r.k, case when r.is_on then 'grant' else 'deny' end);
            v_changed := v_changed + 1;
        end if;
    end loop;
    return v_changed;
end;
$$;

create or replace function public.feature_catalog()
returns table (permission_key text, built_in_group text, group_code text, is_enabled boolean,
               can_switch_off boolean, plan_allows boolean)
language sql
stable
set search_path = ''
as $$
    select * from app.feature_catalog();
$$;
revoke execute on function app.feature_catalog() from public, anon;
grant execute on function app.feature_catalog() to authenticated;
revoke execute on function public.feature_catalog() from public, anon;
grant execute on function public.feature_catalog() to authenticated;

create or replace function public.feature_group_list()
returns table (code text, name text, sort_order integer, is_built_in boolean, is_active boolean)
language sql
stable
set search_path = ''
as $$
    select * from app.feature_group_list();
$$;
revoke execute on function app.feature_group_list() from public, anon;
grant execute on function app.feature_group_list() to authenticated;
revoke execute on function public.feature_group_list() from public, anon;
grant execute on function public.feature_group_list() to authenticated;

create or replace function public.save_feature_group(p_code text, p_name text, p_sort_order integer)
returns text
language sql
volatile
set search_path = ''
as $$
    select app.save_feature_group(p_code, p_name, p_sort_order);
$$;
revoke execute on function app.save_feature_group(text, text, integer) from public, anon;
grant execute on function app.save_feature_group(text, text, integer) to authenticated;
revoke execute on function public.save_feature_group(text, text, integer) from public, anon;
grant execute on function public.save_feature_group(text, text, integer) to authenticated;

create or replace function public.remove_feature_group(p_code text)
returns void
language sql
volatile
set search_path = ''
as $$
    select app.remove_feature_group(p_code);
$$;
revoke execute on function app.remove_feature_group(text) from public, anon;
grant execute on function app.remove_feature_group(text) to authenticated;
revoke execute on function public.remove_feature_group(text) from public, anon;
grant execute on function public.remove_feature_group(text) to authenticated;

create or replace function public.move_features(p_permission_keys text[], p_group_code text)
returns integer
language sql
volatile
set search_path = ''
as $$
    select app.move_features(p_permission_keys, p_group_code);
$$;
revoke execute on function app.move_features(text[], text) from public, anon;
grant execute on function app.move_features(text[], text) to authenticated;
revoke execute on function public.move_features(text[], text) from public, anon;
grant execute on function public.move_features(text[], text) to authenticated;

create or replace function public.switch_features(p_permission_keys text[], p_is_enabled boolean)
returns integer
language sql
volatile
set search_path = ''
as $$
    select app.switch_features(p_permission_keys, p_is_enabled);
$$;
revoke execute on function app.switch_features(text[], boolean) from public, anon;
grant execute on function app.switch_features(text[], boolean) to authenticated;
revoke execute on function public.switch_features(text[], boolean) from public, anon;
grant execute on function public.switch_features(text[], boolean) to authenticated;

create or replace function public.set_member_features(p_user_id uuid, p_keys_on text[], p_keys_off text[])
returns integer
language sql
volatile
set search_path = ''
as $$
    select app.set_member_features(p_user_id, p_keys_on, p_keys_off);
$$;
revoke execute on function app.set_member_features(uuid, text[], text[]) from public, anon;
grant execute on function app.set_member_features(uuid, text[], text[]) to authenticated;
revoke execute on function public.set_member_features(uuid, text[], text[]) from public, anon;
grant execute on function public.set_member_features(uuid, text[], text[]) to authenticated;
