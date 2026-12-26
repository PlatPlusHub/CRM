-- A member added by an administrator can be invited to sign in.
--
-- FOUND. Nobody told a new member that an account exists, so they could not choose a password and sign in.
--
-- The account security door (SPEC-356) gains one action, 'invite': the same key, reach, self rule and rate limit.
-- It records the request and returns NULL, because an invited member has no sign-in identity yet; the Edge Function
-- then asks Auth to send the e-mail. Claiming stays app.activate_membership: verified address, active membership.
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'user_invited', 'User Invited', 948, true, true);

alter table app.user_security_requests drop constraint user_security_requests_action_check;
alter table app.user_security_requests add constraint user_security_requests_action_check
    check (action in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa', 'invite'));

-- Suspending and unsuspending may carry a short note, as public.set_user_active already does; the audit event keeps it.
-- The two-argument functions go first: beside the new ones, a call with two arguments would be ambiguous.
drop function public.request_user_security_action(uuid, text);
drop function app.request_user_security_action(uuid, text);

create function app.request_user_security_action(p_user_id uuid, p_action text, p_reason text default null)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_me uuid;
    v_auth uuid;
    v_active boolean;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_action is null or p_action not in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa', 'invite') then
        raise exception 'unknown account security action: %', p_action using errcode = '22023';
    end if;
    perform app.authorize('MANAGE_USERS');
    v_me := app.current_user_id();

    select u.auth_user_id, u.is_active into v_auth, v_active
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

    if p_action = 'invite' then
        -- An invitation is for a member nobody has claimed yet; app.activate_membership links it later, by the
        -- verified address, and only while the membership is active.
        if v_auth is not null then
            raise exception 'the user already has a sign-in identity';
        end if;
        if not v_active then
            raise exception 'the membership is not active';
        end if;
    elsif v_auth is null then
        raise exception 'the user has no sign-in identity yet';
    end if;

    if p_action in ('suspend', 'unsuspend') then
        -- users_guard_membership_authority checks the same reach again, and users_emit_membership_change
        -- records the event.
        perform set_config('app.transition_reason', coalesce(btrim(p_reason), ''), true);
        update public.users
           set is_active = (p_action = 'unsuspend')
         where id = p_user_id and tenant_id = v_tenant;
        -- Cleared, so the note never reaches a later change of the same transaction.
        perform set_config('app.transition_reason', '', true);
    else
        perform app.record_event(v_tenant,
            case p_action when 'reset_mfa' then 'totp_reset' when 'invite' then 'user_invited' else 'password_reset' end,
            'user', p_user_id, v_me, null, null, nullif(btrim(p_reason), ''),
            jsonb_build_object('action', p_action), 'security');
    end if;

    insert into app.user_security_requests (tenant_id, actor_user_id, target_user_id, action)
    values (v_tenant, v_me, p_user_id, p_action);

    return v_auth;
end;
$$;
revoke execute on function app.request_user_security_action(uuid, text, text) from public, anon;
grant execute on function app.request_user_security_action(uuid, text, text) to authenticated;

create function public.request_user_security_action(p_user_id uuid, p_action text, p_reason text default null)
returns uuid
language sql
set search_path to ''
as $$
    select app.request_user_security_action(p_user_id => p_user_id, p_action => p_action, p_reason => p_reason);
$$;
revoke execute on function public.request_user_security_action(uuid, text, text) from public, anon, authenticated;
grant execute on function public.request_user_security_action(uuid, text, text) to authenticated;
