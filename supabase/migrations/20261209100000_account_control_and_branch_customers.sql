-- SPEC-356 G19 + G26: account control follows the org chart; customers stay inside their branch.
--
-- FOUND (local stack at 20261208100000, pg_get_functiondef / pg_policies / role_permissions):
--   * Any MANAGE_USERS holder could change any member of the tenant (roles, placements, is_active),
--     bounded only by "holds all the role's keys"; branch_manager and department_manager did not hold
--     MANAGE_USERS / MANAGE_PERMISSIONS at all, so the chart the owner set (owner > ceo > branch
--     manager > department manager > staff) could not be expressed.
--   * public.customers and its child tables were tenant-wide: an employee of branch A read branch B's
--     customers. The owner's rule: branches are independent; only the company manager sees both.
--   * authenticated holds no DELETE on users, user_branch_assignments, user_role_assignments or
--     user_permission_grants, so every write path is an INSERT or UPDATE the BEFORE triggers see.
--
-- THE SHAPE:
--   * Rank by role code (owner 5; ceo, system_administrator 4; branch_manager, finance_manager 3;
--     department_manager 2; any other 1). A caller reaches a member only when the member's rank is
--     below the caller's and every placement and role of the member lies inside the caller's units
--     (the scopes of the caller's own manager-rank roles). A live owner reaches everyone; rank 4
--     reaches everyone below 4. Nobody changes their own roles, placement or suspension, except a
--     live owner for roles and placement, and a live owner leaving (one active owner always remains).
--   * The four existing guards enforce it on every write path, so the RPCs, the policies and the
--     new security door all meet the same check.
--   * public.request_user_security_action: the one door for suspend, unsuspend, password reset and
--     TOTP reset. It checks reach and a 20-per-10-minutes per-actor limit (SQLSTATE PT429 -> HTTP 429)
--     and returns the target's auth user id; the Auth admin call itself lives only in the
--     user-security Edge Function, the only holder of the secret key.
--   * customers.branch_id (backfilled from first_registered_branch_id), branch RLS on customers and
--     its children, a guard so only a company-wide reader moves a customer, the reassign RPC with an
--     audit event, and an explicit branch assert in the DEFINER customer functions.
--
-- NOT CHANGED: tenant isolation, the owner-only rules for owner and system_administrator, the
-- holds-all-keys rule, consent evidence, the credit column grants (no credit column is granted).
-- Recorded leaks and deferrals (DECISION-SPEC-356): the duplicate-phone check and the FK still reveal
-- that a customer exists; the users read scope is S9; approval_requests has no branch column;
-- passengers with no customer stay tenant-wide; app.effective_permissions(user) reads tenant-wide;
-- a member with no placement and no role is reachable by every manager until placed.

-- ---------------------------------------------------------------------------------------------
-- 1. Rank and reach helpers
-- ---------------------------------------------------------------------------------------------

create or replace function app.role_rank(p_role_code text)
returns integer
language sql
immutable
set search_path to ''
as $$
    select case p_role_code
        when 'owner' then 5
        when 'ceo' then 4
        when 'system_administrator' then 4
        when 'branch_manager' then 3
        when 'finance_manager' then 3
        when 'department_manager' then 2
        else 1
    end
$$;

-- A target's rank counts every role not yet ended, scheduled ones too: fail closed.
create or replace function app.user_rank(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path to ''
as $$
    select coalesce(max(app.role_rank(r.code)), 0)
    from public.user_role_assignments ura
    join public.roles r on r.id = ura.role_id and r.is_active
    where ura.user_id = p_user_id
      and ura.is_active
      and (ura.ends_at is null or ura.ends_at > now())
$$;

-- The caller's rank counts only roles in force now.
create or replace function app.caller_rank()
returns integer
language sql
stable
security definer
set search_path to ''
as $$
    select coalesce(max(app.role_rank(r.code)), 0)
    from public.user_role_assignments ura
    join public.roles r on r.id = ura.role_id and r.is_active
    where ura.user_id = app.current_user_id()
      and ura.tenant_id = app.current_tenant_id()
      and ura.is_active
      and ura.starts_at <= now()
      and (ura.ends_at is null or ura.ends_at > now())
$$;

create or replace function app.caller_units()
returns table (scope_type text, branch_id uuid, department_id uuid)
language sql
stable
security definer
set search_path to ''
as $$
    select ura.scope_type, ura.branch_id, ura.department_id
    from public.user_role_assignments ura
    join public.roles r on r.id = ura.role_id and r.is_active
    where ura.user_id = app.current_user_id()
      and ura.tenant_id = app.current_tenant_id()
      and ura.is_active
      and ura.starts_at <= now()
      and (ura.ends_at is null or ura.ends_at > now())
      and app.role_rank(r.code) >= 2
$$;

-- Whether a position (a placement, or a role's scope) lies inside the part of the organisation the
-- caller manages.
create or replace function app.position_in_caller_units(p_branch_id uuid, p_department_id uuid, p_tenant_scope boolean)
returns boolean
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
    if app.is_live_owner(app.current_tenant_id(), app.current_user_id()) or app.caller_rank() >= 4 then
        return true;
    end if;
    if exists (select 1 from app.caller_units() u where u.scope_type = 'tenant') then
        return true;
    end if;
    if p_tenant_scope then
        return false;
    end if;
    return exists (
        select 1 from app.caller_units() u
        where (u.scope_type = 'branch' and u.branch_id = p_branch_id)
           or (u.scope_type = 'department' and p_department_id is not null
               and u.department_id = p_department_id and u.branch_id = p_branch_id)
    );
end;
$$;

create or replace function app.can_reach_user(p_target uuid)
returns boolean
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
    v_me uuid := app.current_user_id();
    v_tenant uuid := app.current_tenant_id();
    v_rank integer;
begin
    if v_me is null or p_target is null or p_target = v_me then
        return false;
    end if;
    if not exists (select 1 from public.users u where u.id = p_target and u.tenant_id = v_tenant) then
        return false;
    end if;
    if app.is_live_owner(v_tenant, v_me) then
        return true;
    end if;
    v_rank := app.caller_rank();
    if v_rank < 2 or app.user_rank(p_target) >= v_rank then
        return false;
    end if;
    if v_rank >= 4 then
        return true;
    end if;
    -- Every placement not yet ended (scheduled ones too) must lie inside the caller's units.
    if exists (
        select 1 from public.user_branch_assignments uba
        where uba.user_id = p_target and uba.tenant_id = v_tenant
          and (uba.ends_at is null or uba.ends_at > now())
          and not app.position_in_caller_units(uba.branch_id, uba.department_id, false)
    ) then
        return false;
    end if;
    if exists (
        select 1 from public.user_role_assignments ura
        where ura.user_id = p_target and ura.tenant_id = v_tenant
          and ura.is_active and (ura.ends_at is null or ura.ends_at > now())
          and not app.position_in_caller_units(ura.branch_id, ura.department_id, ura.scope_type = 'tenant')
    ) then
        return false;
    end if;
    return true;
end;
$$;

revoke execute on function app.role_rank(text) from public, anon, authenticated;
revoke execute on function app.user_rank(uuid) from public, anon, authenticated;
revoke execute on function app.caller_rank() from public, anon, authenticated;
revoke execute on function app.caller_units() from public, anon, authenticated;
revoke execute on function app.position_in_caller_units(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function app.can_reach_user(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. Managers hold the user keys; a branch reader covers the department keys
-- ---------------------------------------------------------------------------------------------

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code in ('branch_manager', 'department_manager')
  and p.key in ('MANAGE_USERS', 'MANAGE_PERMISSIONS')
on conflict do nothing;

CREATE OR REPLACE FUNCTION app.caller_covers_key(p_permission_key text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
    return app.holds_key_by_authority(p_permission_key)
        or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE', 'VIEW_BRANCH_DATA')
            and app.holds_key_by_authority('VIEW_ALL_BRANCHES'))
        -- A branch reader covers its departments' views (SPEC-356 G19).
        or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE')
            and app.holds_key_by_authority('VIEW_BRANCH_DATA'))
        -- A key no role carries is covered only by a company-wide administrator, now that branch and
        -- department managers hold MANAGE_PERMISSIONS (SPEC-356 G19).
        or (exists (select 1 from public.permissions p where p.key = p_permission_key and p.is_active)
            and not exists (
                select 1
                from public.role_permissions rp
                join public.roles r on r.id = rp.role_id and r.is_active
                join public.permissions p on p.id = rp.permission_id
                where p.key = p_permission_key
            )
            and app.holds_key_by_authority('MANAGE_PERMISSIONS')
            and (app.caller_rank() >= 4
                 or app.is_live_owner(app.current_tenant_id(), app.current_user_id())));
end;
$function$
;

-- ---------------------------------------------------------------------------------------------
-- 3. The four guards
-- ---------------------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION app.guard_role_assignment_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_role_code text;
    v_old_live boolean;
    v_new_live boolean;
    v_me uuid;
    v_owner boolean;
begin
    -- The composite FK is MATCH SIMPLE: a null branch would let any department through.
    if tg_op = 'INSERT' and new.scope_type = 'department' and new.branch_id is null then
        raise exception 'a department-scoped role grant names the department''s branch'
            using errcode = '23514';
    end if;

    if (select auth.uid()) is null then
        return new;
    end if;

    v_new_live := new.is_active and (new.ends_at is null or new.ends_at > now());

    if tg_op = 'UPDATE' then
        if (new.id, new.tenant_id, new.user_id, new.role_id, new.scope_type, new.branch_id,
            new.department_id, new.starts_at, new.created_at)
           is distinct from
           (old.id, old.tenant_id, old.user_id, old.role_id, old.scope_type, old.branch_id,
            old.department_id, old.starts_at, old.created_at) then
            raise exception 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one'
                using errcode = '23514';
        end if;
        v_old_live := old.is_active and (old.ends_at is null or old.ends_at > now());
        if new.ends_at is distinct from old.ends_at and v_old_live and v_new_live then
            raise exception 'a live role grant''s end moves only by ending it; revoke it and assign a new one'
                using errcode = '23514';
        end if;
    else
        v_old_live := false;
    end if;

    select r.code into v_role_code from public.roles r where r.id = new.role_id;
    v_me := app.current_user_id();

    if v_new_live and not v_old_live then
        -- A new grant, or an ended one brought back: the same test either way.
        if new.tenant_id is distinct from app.current_tenant_id() then
            raise exception 'permission denied: the role grant is not in your tenant' using errcode = '42501';
        end if;
        perform app.authorize('MANAGE_USERS');
        if new.scope_type = 'platform' then
            raise exception 'permission denied: a tenant role grant cannot carry platform scope'
                using errcode = '42501';
        end if;
        -- SPEC-353 (G14) first: what the caller may grant at all (owner roles, keys it holds); the
        -- org chart (SPEC-356 G19) then narrows whom and where. Every check must pass; the order only
        -- picks which refusal is reported, and keeps each earlier rule's own message.
        if v_role_code in ('owner', 'system_administrator')
           and not app.is_live_owner(new.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner grants the % role', v_role_code
                using errcode = '42501';
        end if;
        if not app.holds_all_role_keys(new.role_id) then
            raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                using errcode = '42501';
        end if;
        v_owner := app.is_live_owner(new.tenant_id, v_me);
        -- SPEC-356 G19: control flows down the org chart.
        if new.user_id = v_me and not v_owner then
            raise exception 'permission denied: you do not change your own roles' using errcode = '42501';
        end if;
        if new.user_id <> v_me and not app.can_reach_user(new.user_id) then
            raise exception 'permission denied: the user is outside the part of the organisation you manage'
                using errcode = '42501';
        end if;
        if not v_owner and app.role_rank(v_role_code) >= app.caller_rank() then
            raise exception 'permission denied: the % role is not below yours', v_role_code
                using errcode = '42501';
        end if;
        if not app.position_in_caller_units(new.branch_id, new.department_id, new.scope_type = 'tenant') then
            raise exception 'permission denied: the scope is outside the part of the organisation you manage'
                using errcode = '42501';
        end if;
    elsif v_old_live and not v_new_live then
        perform app.authorize('MANAGE_USERS');
        -- SPEC-353 first, then the org chart, as for a grant.
        if v_role_code in ('owner', 'system_administrator')
           and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner ends the % role', v_role_code
                using errcode = '42501';
        end if;
        if not app.holds_all_role_keys(old.role_id) then
            raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                using errcode = '42501';
        end if;
        v_owner := app.is_live_owner(old.tenant_id, v_me);
        if old.user_id = v_me and not v_owner then
            raise exception 'permission denied: you do not change your own roles' using errcode = '42501';
        end if;
        if old.user_id <> v_me and not app.can_reach_user(old.user_id) then
            raise exception 'permission denied: the user is outside the part of the organisation you manage'
                using errcode = '42501';
        end if;
        if not v_owner and app.role_rank(v_role_code) >= app.caller_rank() then
            raise exception 'permission denied: the % role is not below yours', v_role_code
                using errcode = '42501';
        end if;
        if not app.position_in_caller_units(old.branch_id, old.department_id, old.scope_type = 'tenant') then
            raise exception 'permission denied: the scope is outside the part of the organisation you manage'
                using errcode = '42501';
        end if;
        if v_role_code = 'owner' then
            perform app.assert_owner_remains(old.tenant_id, null, old.id);
        end if;
    end if;

    return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.guard_placement_authority()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_me uuid;
    v_owner boolean;
begin
    if (select auth.uid()) is null then
        return new;
    end if;
    perform app.authorize('MANAGE_USERS');

    -- SPEC-356 G19: a placement is set only by a manager above the member, inside the manager's units.
    v_me := app.current_user_id();
    v_owner := app.is_live_owner(new.tenant_id, v_me);
    if (new.user_id = v_me or (tg_op = 'UPDATE' and old.user_id = v_me)) and not v_owner then
        raise exception 'permission denied: you do not move yourself' using errcode = '42501';
    end if;
    if (new.user_id <> v_me and not app.can_reach_user(new.user_id))
       or (tg_op = 'UPDATE' and old.user_id <> v_me and not app.can_reach_user(old.user_id)) then
        raise exception 'permission denied: the user is outside the part of the organisation you manage'
            using errcode = '42501';
    end if;
    if not app.position_in_caller_units(new.branch_id, new.department_id, false)
       or (tg_op = 'UPDATE' and not app.position_in_caller_units(old.branch_id, old.department_id, false)) then
        raise exception 'permission denied: the scope is outside the part of the organisation you manage'
            using errcode = '42501';
    end if;
    return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.guard_membership_authority()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_role record;
    v_me uuid;
begin
    if (select auth.uid()) is null then
        return new;
    end if;

    if tg_op = 'UPDATE' then
        if old.auth_user_id is null
           and new.auth_user_id = (select auth.uid())
           and new.tenant_id        is not distinct from old.tenant_id
           and new.email            is not distinct from old.email
           and new.is_active        is not distinct from old.is_active
           and new.is_platform_user is not distinct from old.is_platform_user
        then
            return new;
        end if;
    end if;

    perform app.authorize('MANAGE_USERS');

    if tg_op = 'UPDATE' then
        v_me := app.current_user_id();
        if app.is_live_owner(old.tenant_id, old.id)
           and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner changes an owner''s membership'
                using errcode = '42501';
        end if;

        -- SPEC-353 first (the keys a member's roles carry), then the org chart, as in the role guard.
        if new.is_active is distinct from old.is_active then
            -- Turning a member on or off turns their roles on or off: the caller must hold them all.
            for v_role in
                select ura.role_id, r.code
                from public.user_role_assignments ura
                join public.roles r on r.id = ura.role_id
                where ura.user_id = old.id and ura.tenant_id = old.tenant_id
                  and ura.is_active and (ura.ends_at is null or ura.ends_at > now())
            loop
                if not app.holds_all_role_keys(v_role.role_id) then
                    raise exception 'permission denied: the member holds the % role, which carries keys you do not hold',
                        v_role.code using errcode = '42501';
                end if;
            end loop;
        end if;

        -- A live owner may still leave (assert_owner_remains keeps one active owner); nobody else
        -- suspends or restores their own membership.
        if new.is_active is distinct from old.is_active and old.id = v_me
           and not app.is_live_owner(old.tenant_id, old.id) then
            raise exception 'permission denied: you do not suspend or restore yourself'
                using errcode = '42501';
        end if;

        -- SPEC-356 G19: a member is changed only by a manager above them, inside the manager's units.
        if old.id is distinct from v_me and not app.can_reach_user(old.id) then
            raise exception 'permission denied: the user is outside the part of the organisation you manage'
                using errcode = '42501';
        end if;

        if new.is_active is distinct from old.is_active then
            if old.is_active and not new.is_active and app.is_live_owner(old.tenant_id, old.id) then
                perform app.assert_owner_remains(old.tenant_id, old.id, null);
            end if;
        end if;
    end if;

    return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.guard_permission_grant_authority()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_actor uuid;
    v_key text;
    v_old_live boolean := false;
    v_new_live boolean;
begin
    if (select auth.uid()) is null then
        return new;
    end if;
    if new.tenant_id is distinct from app.current_tenant_id() then
        raise exception 'permission denied: the permission grant is not in your tenant' using errcode = '42501';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');

    v_actor := app.current_user_id();
    if app.is_live_owner(new.tenant_id, new.user_id) and not app.is_live_owner(new.tenant_id, v_actor) then
        raise exception 'permission denied: only an owner sets a permission override on an owner'
            using errcode = '42501';
    end if;

    -- SPEC-356 G19: an override is set only by a manager above the member, inside the manager's units.
    if (new.user_id is distinct from v_actor and not app.can_reach_user(new.user_id))
       or (tg_op = 'UPDATE' and old.user_id is distinct from v_actor and not app.can_reach_user(old.user_id)) then
        raise exception 'permission denied: the user is outside the part of the organisation you manage'
            using errcode = '42501';
    end if;

    v_new_live := new.is_active and (new.ends_at is null or new.ends_at > now());
    if tg_op = 'UPDATE' then
        v_old_live := old.is_active and (old.ends_at is null or old.ends_at > now());
    end if;

    if new.user_id = v_actor and new.effect = 'deny' and v_new_live
       and not (tg_op = 'UPDATE' and v_old_live and old.effect = 'deny') then
        raise exception 'permission denied: an administrator does not deny itself' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and old.user_id = v_actor and old.effect = 'deny' and v_old_live and not v_new_live then
        raise exception 'permission denied: an administrator does not lift a deny on itself' using errcode = '42501';
    end if;

    if new.effect = 'grant' and v_new_live
       and not (tg_op = 'UPDATE' and v_old_live and old.effect = 'grant') then
        select p.key into v_key from public.permissions p where p.id = new.permission_id;
        if not app.caller_covers_key(v_key) then
            raise exception 'permission denied: you do not hold %', v_key using errcode = '42501';
        end if;
    end if;

    return new;
end;
$function$
;

-- ---------------------------------------------------------------------------------------------
-- 4. The account security door
-- ---------------------------------------------------------------------------------------------

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, v.t, v.c, v.l, v.s, true, true
from (values
    ('event_type', 'totp_reset', 'Totp Reset', 940),
    ('event_type', 'customer_branch_reassigned', 'Customer Branch Reassigned', 941)
) v(t, c, l, s);

create table app.user_security_requests (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id),
    actor_user_id uuid not null references public.users(id),
    target_user_id uuid not null references public.users(id),
    action text not null check (action in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa')),
    created_at timestamptz not null default now()
);
alter table app.user_security_requests enable row level security;
create index user_security_requests_actor_created_idx
    on app.user_security_requests (actor_user_id, created_at);
revoke all on table app.user_security_requests from public, anon, authenticated;

create or replace function app.request_user_security_action(p_user_id uuid, p_action text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_me uuid;
    v_auth uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_action is null or p_action not in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa') then
        raise exception 'unknown account security action: %', p_action using errcode = '22023';
    end if;
    perform app.authorize('MANAGE_USERS');
    v_me := app.current_user_id();

    select u.auth_user_id into v_auth
    from public.users u
    where u.id = p_user_id and u.tenant_id = v_tenant;
    if not found then
        raise exception 'target user is not in your tenant';
    end if;
    if p_user_id = v_me then
        raise exception 'permission denied: you do not change your own account security here'
            using errcode = '42501';
    end if;
    if not app.can_reach_user(p_user_id) then
        raise exception 'permission denied: the user is outside the part of the organisation you manage'
            using errcode = '42501';
    end if;

    -- One actor's requests are counted in series, so two parallel calls cannot both pass the limit.
    perform pg_advisory_xact_lock(hashtextextended('user_security_requests:' || v_me::text, 0));
    if (select count(*) from app.user_security_requests r
         where r.actor_user_id = v_me and r.created_at > now() - interval '10 minutes') >= 20 then
        raise exception 'too many account security requests; try again in a few minutes'
            using errcode = 'PT429';
    end if;

    if v_auth is null then
        raise exception 'the user has no sign-in identity yet';
    end if;

    if p_action in ('suspend', 'unsuspend') then
        -- users_guard_membership_authority checks the same reach again, and users_emit_membership_change
        -- records the event.
        update public.users
           set is_active = (p_action = 'unsuspend')
         where id = p_user_id and tenant_id = v_tenant;
    else
        perform app.record_event(v_tenant,
            case p_action when 'reset_mfa' then 'totp_reset' else 'password_reset' end,
            'user', p_user_id, v_me, null, null, null,
            jsonb_build_object('action', p_action), 'security');
    end if;

    insert into app.user_security_requests (tenant_id, actor_user_id, target_user_id, action)
    values (v_tenant, v_me, p_user_id, p_action);

    return v_auth;
end;
$$;

revoke execute on function app.request_user_security_action(uuid, text) from public, anon;
grant execute on function app.request_user_security_action(uuid, text) to authenticated;

create or replace function public.request_user_security_action(p_user_id uuid, p_action text)
returns uuid
language sql
set search_path to ''
as $$ select app.request_user_security_action(p_user_id => p_user_id, p_action => p_action); $$;

revoke execute on function public.request_user_security_action(uuid, text) from public, anon, authenticated;
grant execute on function public.request_user_security_action(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. G26: customers belong to a branch
-- ---------------------------------------------------------------------------------------------

alter table public.customers add column branch_id uuid;
-- Tenant-qualified like every other branch reference (test 14): no single-column cross-tenant path.
alter table public.customers add constraint customers_branch_id_fkey
    foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

-- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
-- write-capability triggers stay out of it.
alter table public.customers disable trigger user;
update public.customers
   set branch_id = first_registered_branch_id
 where branch_id is null and first_registered_branch_id is not null;
-- A tenant with one branch has nowhere else for its customers to belong.
update public.customers c
   set branch_id = (select b.id from public.branches b where b.tenant_id = c.tenant_id and b.is_active)
 where c.branch_id is null
   and (select count(*) from public.branches b where b.tenant_id = c.tenant_id and b.is_active) = 1;
alter table public.customers enable trigger user;

create index customers_tenant_branch_idx on public.customers (tenant_id, branch_id);

grant select (branch_id) on public.customers to authenticated;

-- The owning branch is, in order: the one given, the registering branch, the creator's primary
-- placement, or the tenant's only active branch. A multi-branch tenant's customer with none of
-- these stays NULL: only a company-wide reader sees it until reassign_customer_branch places it
-- (fail closed). DEFINER so the sole-branch count is the tenant's, not the caller's visible set.
create or replace function app.derive_customer_owning_branch()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
    new.branch_id := coalesce(new.branch_id, new.first_registered_branch_id,
                              (select cp.branch_id from app.current_placement() cp));
    if new.branch_id is null then
        select min(b.id::text)::uuid into new.branch_id
          from public.branches b
         where b.tenant_id = new.tenant_id and b.is_active
        having count(*) = 1;
    end if;
    return new;
end;
$$;

create trigger customers_derive_owning_branch
    before insert on public.customers
    for each row execute function app.derive_customer_owning_branch();

create or replace function app.guard_customer_branch_change()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
    if new.branch_id is distinct from old.branch_id
       and (select auth.uid()) is not null
       and not app.has_tenant_wide_read() then
        raise exception 'only a company-wide manager may move a customer between branches'
            using errcode = '42501';
    end if;
    return new;
end;
$$;

create trigger customers_guard_branch_change
    before update on public.customers
    for each row execute function app.guard_customer_branch_change();

revoke execute on function app.derive_customer_owning_branch() from public, anon, authenticated;
revoke execute on function app.guard_customer_branch_change() from public, anon, authenticated;

drop policy tenant_isolation on public.customers;
create policy tenant_isolation on public.customers
    as permissive for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids())))
    with check (tenant_id = (select app.current_tenant_id())
           and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids())));

-- Children follow their customer.
drop policy tenant_isolation on public.customer_contact_methods;
create policy tenant_isolation on public.customer_contact_methods
    as permissive for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.customers c where c.id = customer_contact_methods.customer_id))
    with check (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.customers c where c.id = customer_contact_methods.customer_id));

drop policy tenant_isolation on public.customer_identity_signals;
create policy tenant_isolation on public.customer_identity_signals
    as permissive for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.customers c where c.id = customer_identity_signals.customer_id))
    with check (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.customers c where c.id = customer_identity_signals.customer_id));

drop policy scope_isolation on public.customer_notes;
create policy scope_isolation on public.customer_notes
    as permissive for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and ((not is_confidential) or (created_by = (select app.current_user_id()))
                or (select app.has_tenant_wide_read()))
           and exists (select 1 from public.customers c where c.id = customer_notes.customer_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and ((not is_confidential) or (created_by = (select app.current_user_id()))
                or (select app.has_tenant_wide_read()))
           and exists (select 1 from public.customers c where c.id = customer_notes.customer_id));

drop policy tenant_isolation on public.passengers;
create policy tenant_isolation on public.passengers
    as permissive for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and (customer_id is null
                or exists (select 1 from public.customers c where c.id = passengers.customer_id)))
    with check (tenant_id = (select app.current_tenant_id())
           and (customer_id is null
                or exists (select 1 from public.customers c where c.id = passengers.customer_id)));

drop policy tenant_isolation on public.customer_consents;
create policy tenant_isolation on public.customer_consents
    as permissive for select to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.customers c where c.id = customer_consents.customer_id));

drop policy tenant_isolation on public.customer_identity_merges;
create policy tenant_isolation on public.customer_identity_merges
    as permissive for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and (exists (select 1 from public.customers c where c.id = customer_identity_merges.source_customer_id)
                or exists (select 1 from public.customers c where c.id = customer_identity_merges.target_customer_id)))
    with check (tenant_id = (select app.current_tenant_id())
           and (exists (select 1 from public.customers c where c.id = customer_identity_merges.source_customer_id)
                or exists (select 1 from public.customers c where c.id = customer_identity_merges.target_customer_id)));

create or replace function app.customer_in_caller_branches(p_customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
    select app.has_tenant_wide_read()
        or exists (select 1 from public.customers c
                    where c.id = p_customer_id
                      and c.tenant_id = app.current_tenant_id()
                      and c.branch_id in (select app.visible_branch_ids()))
$$;
revoke execute on function app.customer_in_caller_branches(uuid) from public, anon, authenticated;

create or replace function app.reassign_customer_branch(p_customer_id uuid, p_branch_id uuid)
returns void
language plpgsql
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_old uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('VIEW_ALL_BRANCHES');
    if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
        raise exception 'branch is not in your tenant' using errcode = '42501';
    end if;
    select c.branch_id into v_old
    from public.customers c
    where c.id = p_customer_id and c.tenant_id = v_tenant
    for update;
    if not found then
        raise exception 'customer is not in your tenant';
    end if;
    if v_old is not distinct from p_branch_id then
        return;
    end if;
    update public.customers set branch_id = p_branch_id where id = p_customer_id and tenant_id = v_tenant;
    perform app.record_event(v_tenant, 'customer_branch_reassigned', 'customer', p_customer_id,
        app.current_user_id(), v_old::text, p_branch_id::text, null,
        jsonb_build_object('from_branch_id', v_old, 'to_branch_id', p_branch_id));
end;
$$;

revoke execute on function app.reassign_customer_branch(uuid, uuid) from public, anon;
grant execute on function app.reassign_customer_branch(uuid, uuid) to authenticated;

create or replace function public.reassign_customer_branch(p_customer_id uuid, p_branch_id uuid)
returns void
language sql
set search_path to ''
as $$ select app.reassign_customer_branch(p_customer_id => p_customer_id, p_branch_id => p_branch_id); $$;

revoke execute on function public.reassign_customer_branch(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reassign_customer_branch(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 6. The DEFINER customer functions check the branch themselves (they bypass RLS)
-- ---------------------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION app.customer_credit(p_customer_id uuid)
 RETURNS TABLE(credit_limit_amount numeric, credit_limit_currency_code text, may_view boolean, exposure numeric, over_limit boolean, unconvertible_currencies text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    -- The row must be visible to the CALLER, not merely to this DEFINER function.
    if not exists (select 1 from public.customers c
                    where c.id = p_customer_id and c.tenant_id = v_tenant) then
        raise exception 'customer is not in your tenant' using errcode = '42501';
    end if;
    if not app.customer_in_caller_branches(p_customer_id) then
        raise exception 'customer is outside your branches' using errcode = '42501';
    end if;

    if not app.has_permission('VIEW_FINANCIAL_DOCUMENTS') then
        return query select null::numeric, null::text, false, null::numeric, null::boolean, null::text[];
        return;
    end if;

    return query
    select c.credit_limit_amount,
           c.credit_limit_currency_code,
           true,
           e.exposure,
           case when c.credit_limit_amount is null then null else e.exposure > c.credit_limit_amount end,
           e.unconvertible
    from public.customers c
    left join lateral app.customer_exposure_in_limit_currency(v_tenant, c.id, c.credit_limit_currency_code) e
           on c.credit_limit_currency_code is not null
    where c.id = p_customer_id and c.tenant_id = v_tenant;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.record_customer_consent(p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text, p_evidence text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid := app.current_user_id();
    v_survivor uuid;
    v_id uuid;
begin
    if v_tenant is null or v_actor is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_CUSTOMER');

    -- The lock serializes every decision for this customer, and a merge (which takes it FOR UPDATE),
    -- so `seq`, allocated by the INSERT below, follows that serial order.
    perform 1 from public.customers
     where id = p_customer_id and tenant_id = v_tenant
     for no key update;
    if not found then
        raise exception 'customer is not in your tenant';
    end if;
    if not app.customer_in_caller_branches(p_customer_id) then
        raise exception 'customer is outside your branches' using errcode = '42501';
    end if;
    -- Read under the lock: a merged identity takes no new decisions, so every later decision for the
    -- logical customer is serialized on the survivor's row.
    select m.target_customer_id into v_survivor
      from public.customer_identity_merges m
     where m.tenant_id = v_tenant and m.source_customer_id = p_customer_id;
    if found then
        raise exception 'customer was merged into % -- record consent for the surviving customer', v_survivor;
    end if;

    insert into public.customer_consents
        (tenant_id, customer_id, purpose_code, consent_status_code, channel_code, evidence)
    values
        (v_tenant, p_customer_id, p_purpose_code, p_consent_status_code, p_channel_code,
         nullif(btrim(p_evidence), ''))
    returning id into v_id;
    return v_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.merge_customer_identity(p_source_customer_id uuid, p_target_customer_id uuid, p_reason text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_src_archived boolean;
    v_target_archived boolean;
    v_merged_into uuid;
    r record;
    v_sql text;
begin
    if v_tenant is null then raise exception 'no active tenant for caller'; end if;
    perform app.authorize('MERGE_CUSTOMER_IDENTITY');
    -- Lock both identities before reading lifecycle state. A consistent order prevents opposite
    -- merges from validating stale row versions and archiving both survivors (ADR-0019).
    perform 1 from public.customers
     where tenant_id = v_tenant and id in (p_source_customer_id, p_target_customer_id)
     order by id for update;
    if p_source_customer_id = p_target_customer_id then
        raise exception 'source and target customer must differ';
    end if;
    select is_archived into v_src_archived from public.customers
     where id = p_source_customer_id and tenant_id = v_tenant;
    if not found then raise exception 'source customer is not in your tenant'; end if;
    if v_src_archived then raise exception 'source customer is already archived (merged?)'; end if;
    select is_archived into v_target_archived from public.customers
     where id = p_target_customer_id and tenant_id = v_tenant;
    if not found then raise exception 'target customer is not in your tenant'; end if;
    if v_target_archived then raise exception 'target customer is already archived'; end if;
    -- SPEC-356 G26: both identities must lie in the caller's branches.
    if not app.customer_in_caller_branches(p_source_customer_id)
       or not app.customer_in_caller_branches(p_target_customer_id) then
        raise exception 'customer is outside your branches' using errcode = '42501';
    end if;
    -- The record, not the archive flag, says whether an identity was merged away: an un-archived
    -- source is still merged, and merging it, or into it, again would fork or close the lineage the
    -- consent reader follows (MRG-2).
    select m.target_customer_id into v_merged_into from public.customer_identity_merges m
     where m.tenant_id = v_tenant and m.source_customer_id = p_source_customer_id;
    if found then raise exception 'source customer was already merged into %', v_merged_into; end if;
    select m.target_customer_id into v_merged_into from public.customer_identity_merges m
     where m.tenant_id = v_tenant and m.source_customer_id = p_target_customer_id;
    if found then raise exception 'target customer was merged into %', v_merged_into; end if;
    select id into v_actor from public.users
     where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    -- Resolve the two uniqueness collisions that are normal when duplicate identities are merged:
    -- the survivor keeps an existing value and its primary designation; a source-only value is
    -- retained but demoted when the target already has a primary of that type.
    delete from public.customer_contact_methods s
     where s.tenant_id=v_tenant and s.customer_id=p_source_customer_id
       and exists (select 1 from public.customer_contact_methods t
                    where t.tenant_id=v_tenant and t.customer_id=p_target_customer_id
                      and t.contact_method_type_code=s.contact_method_type_code and t.value=s.value);
    update public.customer_contact_methods s set is_primary=false
     where s.tenant_id=v_tenant and s.customer_id=p_source_customer_id and s.is_primary
       and exists (select 1 from public.customer_contact_methods t
                    where t.tenant_id=v_tenant and t.customer_id=p_target_customer_id
                      and t.contact_method_type_code=s.contact_method_type_code and t.is_primary);

    for r in
        select cl.relname as tbl,
               max(a.attname) filter (where fa.attname = 'id') as customer_col,
               max(a.attname) filter (where fa.attname = 'tenant_id') as tenant_col
        from pg_constraint c
        join pg_class cl on cl.oid = c.conrelid
        join pg_namespace n on n.oid = cl.relnamespace
        join unnest(c.conkey) with ordinality lk(attnum,ord) on true
        join unnest(c.confkey) with ordinality fk(attnum,ord) on fk.ord=lk.ord
        join pg_attribute a on a.attrelid=c.conrelid and a.attnum=lk.attnum
        join pg_attribute fa on fa.attrelid=c.confrelid and fa.attnum=fk.attnum
        where c.contype='f' and c.confrelid='public.customers'::regclass
          -- ADR-0019's documented exclusions: the merge record itself, and consent evidence, which is
          -- never rewritten -- `app.customer_consent_status` follows the merge record instead (PH8-4).
          and n.nspname='public' and cl.relname not in ('customer_identity_merges', 'customer_consents')
        group by c.oid,cl.relname
    loop
        if r.customer_col is null then
            raise exception 'merge aborted: the foreign key on public.% has no column referencing customers.id', r.tbl;
        end if;
        v_sql := format('update public.%I set %I=$1 where %I=$2',r.tbl,r.customer_col,r.customer_col);
        if r.tenant_col is not null then
            v_sql := v_sql || format(' and %I=$3',r.tenant_col);
            execute v_sql using p_target_customer_id,p_source_customer_id,v_tenant;
        else
            execute v_sql using p_target_customer_id,p_source_customer_id;
        end if;
    end loop;
    insert into public.customer_identity_merges(tenant_id,source_customer_id,target_customer_id,merged_by,reason)
    values(v_tenant,p_source_customer_id,p_target_customer_id,v_actor,p_reason);
    update public.customers set is_archived=true,archived_at=now(),archived_by=v_actor,
      archive_reason=coalesce(p_reason,'merged into '||p_target_customer_id::text),updated_at=now()
      where id=p_source_customer_id;
    perform app.record_event(v_tenant,'customer_identity_merged','customer',p_target_customer_id,v_actor,null,null,p_reason,
      jsonb_build_object('source_customer_id',p_source_customer_id,'target_customer_id',p_target_customer_id),'critical');
    return p_target_customer_id;
end;
$function$
;
