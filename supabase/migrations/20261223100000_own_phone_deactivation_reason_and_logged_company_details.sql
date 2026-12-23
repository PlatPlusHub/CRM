-- A person keeps their own phone number, a deactivation says why, and the company's details are edited in one
-- place and recorded.
--
-- FOUND by reading the released schema:
--   1. `public.users` is writable only with MANAGE_USERS, so nobody but a manager could correct a person's own
--      phone number, and no change of a member's name or phone was recorded.
--   2. `app.set_user_active` took no reason, so `user_deactivated` always carried a null reason.
--   3. `public.tenants` had a table-wide UPDATE grant: a holder of MANAGE_TENANT_SETTINGS could rewrite the slug,
--      the status and the trial dates of the company's own row, and no edit of that row was recorded.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. Two event codes.
-- ---------------------------------------------------------------------------------------------------------------
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, 'event_type', v.c, v.l, v.s, true, true
from (values
    ('user_details_changed', 'User Details Changed', 946),
    ('company_details_changed', 'Company Details Changed', 947)
) as v(c, l, s);

-- ---------------------------------------------------------------------------------------------------------------
-- 2. The membership guard, re-created with one exception: an active person changes their own phone and nothing
--    else. Row security still asks MANAGE_USERS for every direct UPDATE of `public.users`, so a person without
--    that key reaches this exception only through `app.set_my_phone`.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function app.guard_membership_authority()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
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

        -- The own phone, alone: it really changes, and every other column of the row must be unchanged.
        if old.is_active
           and new.phone is distinct from old.phone
           and old.auth_user_id = (select auth.uid())
           and to_jsonb(new) - 'phone' - 'updated_at' = to_jsonb(old) - 'phone' - 'updated_at'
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
$function$;

-- ---------------------------------------------------------------------------------------------------------------
-- 3. The membership events: the reason of a (de)activation, and the edit of a name or a phone. The edit names the
--    changed fields and never their values: the log is append-only, and a phone number is personal data.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function app.emit_membership_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_actor uuid := app.current_user_id();
    v_changed jsonb;
begin
    if tg_op = 'INSERT' then
        perform app.record_event(new.tenant_id, 'user_created', 'user', new.id, v_actor, null, 'active', null,
            jsonb_build_object('email', new.email, 'has_auth_link', new.auth_user_id is not null), 'info');
        return null;
    end if;

    -- Membership viability. This is the transition that decides whether a human can act at all,
    -- which is why it is `security` and not `info`.
    if new.is_active is distinct from old.is_active then
        perform app.record_event(new.tenant_id,
            case when new.is_active then 'user_reactivated' else 'user_deactivated' end,
            'user', new.id, v_actor,
            case when old.is_active then 'active' else 'inactive' end,
            case when new.is_active then 'active' else 'inactive' end,
            nullif(btrim(current_setting('app.transition_reason', true)), ''),
            jsonb_build_object('email', new.email), 'security');
    end if;

    -- Identity re-binding. Moving `auth_user_id` transfers a role-bearing membership to a
    -- different human; before this it was the least visible privileged act on the table.
    if new.auth_user_id is distinct from old.auth_user_id then
        perform app.record_event(new.tenant_id, 'user_identity_bound', 'user', new.id, v_actor,
            old.auth_user_id::text, new.auth_user_id::text, null,
            jsonb_build_object('email', new.email), 'security');
    end if;

    select jsonb_agg(c.field order by c.field) into v_changed
    from (values ('full_name', new.full_name is distinct from old.full_name),
                 ('phone', new.phone is distinct from old.phone)) as c(field, is_changed)
    where c.is_changed;
    if v_changed is not null then
        perform app.record_event(new.tenant_id, 'user_details_changed', 'user', new.id, v_actor,
            null, null, null, jsonb_build_object('changed', v_changed), 'info');
    end if;
    return null;
end;
$function$;

-- ---------------------------------------------------------------------------------------------------------------
-- 4. A person's own phone number.
-- ---------------------------------------------------------------------------------------------------------------
create function app.set_my_phone(p_phone text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_user uuid := app.current_user_id();
    v_phone text := app.normalize_phone(p_phone);
begin
    if v_tenant is null or v_user is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    -- The same strength as every other write of a member's row: a role that needs a second step has taken it.
    if not app.mfa_satisfied() then
        raise exception 'multi-factor authentication required for this role' using errcode = '42501';
    end if;
    if v_phone is not null and v_phone !~ '^\+?[0-9]{6,15}$' then
        raise exception 'the phone number is not valid' using errcode = '22023';
    end if;
    update public.users set phone = v_phone
     where id = v_user and tenant_id = v_tenant and phone is distinct from v_phone;
end;
$function$;
revoke execute on function app.set_my_phone(text) from public, anon;
grant execute on function app.set_my_phone(text) to authenticated;

create function public.set_my_phone(p_phone text)
returns void
language sql
set search_path = ''
as $function$ select app.set_my_phone(p_phone => p_phone); $function$;
revoke execute on function public.set_my_phone(text) from public, anon, authenticated;
grant execute on function public.set_my_phone(text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 5. A member is turned off or on with a reason. The old two-argument functions go first: beside the new ones, a
--    two-argument call would be ambiguous.
-- ---------------------------------------------------------------------------------------------------------------
drop function public.set_user_active(uuid, boolean);
drop function app.set_user_active(uuid, boolean);

create function app.set_user_active(p_user_id uuid, p_is_active boolean, p_reason text default null)
returns void
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('MANAGE_USERS');
    if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
        raise exception 'target user is not in your tenant';
    end if;
    perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
    update public.users set is_active = p_is_active
     where id = p_user_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
    -- Cleared, so the reason never reaches a later change of the same transaction.
    perform set_config('app.transition_reason', '', true);
end;
$function$;
revoke execute on function app.set_user_active(uuid, boolean, text) from public, anon;
grant execute on function app.set_user_active(uuid, boolean, text) to authenticated;

create function public.set_user_active(p_user_id uuid, p_is_active boolean, p_reason text default null)
returns void
language sql
set search_path = ''
as $function$
    select app.set_user_active(p_user_id => p_user_id, p_is_active => p_is_active, p_reason => p_reason);
$function$;
revoke execute on function public.set_user_active(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.set_user_active(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 6. The company's own details. The form is sent whole: what is blank is cleared, except the name.
-- ---------------------------------------------------------------------------------------------------------------
create function app.update_company_details(
    p_name text, p_legal_name text, p_primary_phone text, p_primary_email text)
returns void
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_name text := nullif(btrim(p_name), '');
    v_legal_name text := nullif(btrim(p_legal_name), '');
    v_phone text := app.normalize_phone(p_primary_phone);
    v_email text := app.normalize_email(p_primary_email);
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_TENANT_SETTINGS');
    if v_name is null then
        raise exception 'the company name is required' using errcode = '22023';
    end if;
    if v_phone is not null and v_phone !~ '^\+?[0-9]{6,15}$' then
        raise exception 'the phone number is not valid' using errcode = '22023';
    end if;
    if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
        raise exception 'the email address is not valid' using errcode = '22023';
    end if;
    update public.tenants
       set name = v_name, legal_name = v_legal_name, primary_phone = v_phone, primary_email = v_email
     where id = v_tenant
       and (name, legal_name, primary_phone, primary_email)
           is distinct from (v_name, v_legal_name, v_phone, v_email);
end;
$function$;
revoke execute on function app.update_company_details(text, text, text, text) from public, anon;
grant execute on function app.update_company_details(text, text, text, text) to authenticated;

create function public.update_company_details(
    p_name text, p_legal_name text, p_primary_phone text, p_primary_email text)
returns void
language sql
set search_path = ''
as $function$
    select app.update_company_details(
        p_name => p_name, p_legal_name => p_legal_name,
        p_primary_phone => p_primary_phone, p_primary_email => p_primary_email);
$function$;
revoke execute on function public.update_company_details(text, text, text, text) from public, anon, authenticated;
grant execute on function public.update_company_details(text, text, text, text) to authenticated;

-- Those four and the default currency are the company's to edit. The slug, the status and the trial dates are the
-- platform's; no released screen or function writes them with a person's session.
revoke update on public.tenants from authenticated;
grant update (name, legal_name, primary_phone, primary_email, default_currency_code) on public.tenants to authenticated;

-- Recorded by a trigger, so an edit that does not pass through the function is recorded too.
create function app.emit_company_details_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_prev jsonb;
    v_next jsonb;
begin
    if (select auth.uid()) is null then
        return null;
    end if;
    v_prev := jsonb_build_object('name', old.name, 'legal_name', old.legal_name,
        'primary_phone', old.primary_phone, 'primary_email', old.primary_email,
        'default_currency_code', old.default_currency_code);
    v_next := jsonb_build_object('name', new.name, 'legal_name', new.legal_name,
        'primary_phone', new.primary_phone, 'primary_email', new.primary_email,
        'default_currency_code', new.default_currency_code);
    if v_prev = v_next then
        return null;
    end if;
    perform app.record_event(new.id, 'company_details_changed', 'tenant', new.id, null, null, null, null,
        jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    return null;
end;
$function$;
revoke execute on function app.emit_company_details_change() from public, anon, authenticated;

create trigger tenants_emit_details_change
    after update on public.tenants
    for each row execute function app.emit_company_details_change();
