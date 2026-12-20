-- Migration: finance_gate_on_every_door_and_tenant_currency_required (SPEC-365, Batch 6 F1: G29 and G30)
--
-- G29: a booking item that waits for finance approval could reach completed without it. app.advance_booking_item
--   checked finance only on confirmed -> in_progress, so draft -> completed and confirmed -> completed skipped it, and a
--   direct UPDATE skipped it on every step (app.enforce_status_transition checks the registry and the permission, not
--   finance). One BEFORE UPDATE trigger now refuses every move INTO in_progress or completed while
--   finance_approval_required is true and finance_approval_status_code is not 'approved', whatever the door. The
--   RPC's own earlier check is left as it is and raises the same message. Session-less writers (seeds, platform paths,
--   pgTAP fixtures) stay exempt by auth.uid() is null, exactly as app.enforce_status_transition and ENTRY-1.
--   A new row cannot start past draft for a session caller (ENTRY-1), so UPDATE is the only door to cover.
--
-- G30: a tenant could be provisioned with no currency, and every quotation of that tenant was then refused.
--   app.provision_tenant, the only creator of tenants, now refuses a missing currency. An unknown code is already
--   refused by the foreign key and a deactivated one by the reference-code trigger (SPEC-315). Signature, grants and
--   check order are unchanged: the new check runs after the role and plan checks.

create or replace function app.guard_booking_item_finance_gate()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
    if auth.uid() is null then
        return new;
    end if;
    if new.base_status_code in ('in_progress', 'completed')
       and new.base_status_code is distinct from old.base_status_code
       and new.finance_approval_required
       and coalesce(new.finance_approval_status_code, '') <> 'approved' then
        raise exception 'execution blocked: finance approval is required and not approved for this booking item';
    end if;
    return new;
end;
$fn$;

revoke execute on function app.guard_booking_item_finance_gate() from public;

create trigger booking_items_finance_gate
    before update on public.booking_items
    for each row execute function app.guard_booking_item_finance_gate();

create or replace function app.provision_tenant(
    p_tenant_name text,
    p_tenant_slug text,
    p_owner_email text,
    p_owner_full_name text,
    p_owner_auth_user_id uuid default null,
    p_default_currency_code text default null,
    p_tenant_status text default 'active'
)
returns table(tenant_id uuid, owner_user_id uuid)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
    v_tenant_id  uuid;
    v_user_id    uuid;
    v_owner_role_id uuid;
    v_plan_id    uuid;
    v_trial_ends timestamptz := now() + make_interval(days => app.trial_period_days());
begin
    select id into v_owner_role_id from public.roles where code = 'owner' and is_active;
    if v_owner_role_id is null then
        raise exception 'owner role is not seeded; cannot provision tenant';
    end if;

    -- Resolved before the tenant is written, so a misconfigured catalog fails the whole
    -- provisioning rather than leaving a tenant that can never write (which was the B1 defect).
    select id into v_plan_id from public.subscription_plans where plan_code = 'enterprise' and is_active;
    if v_plan_id is null then
        raise exception 'enterprise plan is not seeded; cannot start a full-feature trial';
    end if;

    -- G30 (SPEC-365): every tenant is created with its currency named; quotations need it.
    if p_default_currency_code is null or btrim(p_default_currency_code) = '' then
        raise exception 'a default currency is required to provision a tenant';
    end if;

    insert into public.tenants (name, slug, primary_email, default_currency_code, status,
                                trial_started_at, trial_ends_at)
    values (p_tenant_name, p_tenant_slug, p_owner_email, p_default_currency_code, p_tenant_status,
            now(), v_trial_ends)
    returning id into v_tenant_id;

    -- The subscription row is what makes the tenant able to work. Same transaction as the tenant,
    -- so the two can never disagree.
    insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code,
                                      starts_at, ends_at)
    values (v_tenant_id, v_plan_id, 'trial', now(), v_trial_ends);

    insert into public.users (tenant_id, auth_user_id, full_name, email, is_active)
    values (v_tenant_id, p_owner_auth_user_id, p_owner_full_name, p_owner_email, true)
    returning id into v_user_id;

    -- Owner authority is tenant-scoped (scope_type='tenant'); assigned_by is null (platform action,
    -- no tenant-user assigner).
    insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, is_active)
    values (v_tenant_id, v_user_id, v_owner_role_id, 'tenant', true);

    -- Session-less caller (service_role, no auth.uid()): WP-00 requires actor NULL on that path.
    perform app.record_event(
        v_tenant_id, 'subscription_created', 'subscription', v_tenant_id, null,
        null, 'trial', 'tenant provisioned with a full-feature trial',
        jsonb_build_object('plan_code', 'enterprise',
                           'trial_days', app.trial_period_days(),
                           'trial_ends_at', v_trial_ends)
    );

    return query select v_tenant_id, v_user_id;
end;
$fn$;

-- Unchanged and deliberate: the platform surface, never the tenant.
revoke execute on function app.provision_tenant(text, text, text, text, uuid, text, text) from public;
revoke execute on function app.provision_tenant(text, text, text, text, uuid, text, text) from authenticated;
grant  execute on function app.provision_tenant(text, text, text, text, uuid, text, text) to service_role;
