-- Administrators act only within their own authority; records carry tags; the catalogs gain the agency's
-- departments and the six service types' sub-status vocabularies.
--
-- FOUND / MEASURED (local stack at 528a5b6, SPEC-353 gaps G14, G15, G8 and G9; pgTAP 204, 205 and 206 red
-- before this migration, logs in the SPEC-353 decision folder):
--   * G14. `app.assign_user_role` and the `user_role_assignments` insert policy asked only MANAGE_USERS: a
--     MANAGE_USERS holder could make itself owner, grant a role whose keys it does not hold, give a tenant
--     grant platform scope, or bind a department from another branch. `user_permission_grants` asked only
--     MANAGE_PERMISSIONS: a holder could grant any key, deny itself, or override the owner. `users` asked only
--     MANAGE_USERS: a ceo could edit or deactivate the owner, and the last owner could deactivate itself or
--     end its own owner grant, leaving a tenant with no owner. No RPC edited a user, a branch, a department,
--     a placement or an override: the screens had no door.
--   * G15. No table held a tag on a customer or a lead.
--   * G8. `department_type` held sales to management (7 values): no visa, hotels, tourism, umrah_hajj,
--     human_resources or marketing department could be created.
--   * G9. `app.sub_status_family` mapped flight_ticket, visa and hotel only; umrah, hajj, tour_package,
--     insurance and transport carried no sub-status.
--
-- THE SHAPE.
--   * Catalogs: six department types, `record_tag` (tenant-extendable, five system tags), five sub-status
--     types of four values each, and the `branch_changed` event type. catalog_types 71 -> 77, catalog_values
--     626 -> 658.
--   * `app.sub_status_family` maps umrah, hajj, tour_package, insurance and transport; custom_service keeps
--     none. `app.create_booking_item` and `app.advance_booking_item` are re-created with the family's name in
--     their refusals; `app.enforce_sub_status_code` reads the same function and needs no change.
--   * Authority. A role or override is granted only by a caller who holds every key it carries
--     (`app.holds_all_role_keys`, `app.caller_covers_key`; VIEW_ALL_BRANCHES covers the three narrower view
--     keys). Owner and system_administrator are granted, ended or overridden only by a live owner. A tenant
--     keeps at least one active owner (`app.assert_owner_remains`, serialized per tenant by an advisory
--     lock). A department-scoped grant names its branch, and the department must sit in that branch
--     (composite FK). The checks live in the table triggers, so the RPCs and the table door refuse alike.
--   * Doors: nine admin RPCs (users, branches, departments, placements, overrides) and four tag RPCs. Every
--     RPC is SECURITY INVOKER: RLS and the triggers above decide; the RPC adds the tenant and name checks.
--   * `customer_tags` and `lead_tags`: one active row per tag, soft removal (removed_at, removed_by), no
--     DELETE privilege, RLS by tenant and visible parent; a customer tag needs CREATE_CUSTOMER, a lead tag the
--     lead's handler or ASSIGN_LEAD.
--   * `branch_changed` is recorded on every branch edit, as `department_changed` already is.
--
-- DERIVED: pgTAP 204 (32), 205 (33) and 206 (36) green; the whole suite and verify_database pass with the
-- new counts (public base tables 79 -> 81).
--
-- NOT CHANGED: the meaning of `app.has_permission` and `app.authorize`; every existing grant, policy and
-- refusal; `app.enforce_sub_status_code`; the frozen-tuple and live-end rules of a role grant; the users
-- self-bind exemption. Deferred, owner Claude: a tenant's own tags are added through the catalog screen
-- (trigger: the change that gives tenants catalog editing; containment: the five system tags), and the admin
-- and tag screens (trigger: the front-end slice that builds them; containment: the RPCs refuse what a screen
-- would).

-- ---------------------------------------------------------------------------------------------------
-- B. Catalogs
-- ---------------------------------------------------------------------------------------------------
insert into public.catalog_types (code, name, ownership_type, description, is_active)
select v.code, v.name, v.ownership, v.description, true
from (values
    ('record_tag', 'Record Tag', 'tenant_extendable_system', 'Tags an agent places on a customer or a lead.'),
    ('umrah_sub_status', 'Umrah Sub-Status', 'system', 'Operational sub-status of an umrah booking item (canon 26).'),
    ('hajj_sub_status', 'Hajj Sub-Status', 'system', 'Operational sub-status of a hajj booking item (canon 26).'),
    ('tour_sub_status', 'Tour Sub-Status', 'system', 'Operational sub-status of a tour package booking item (canon 26).'),
    ('insurance_sub_status', 'Insurance Sub-Status', 'system', 'Operational sub-status of an insurance booking item (canon 26).'),
    ('transport_sub_status', 'Transport Sub-Status', 'system', 'Operational sub-status of a transport booking item (canon 26).')
) v(code, name, ownership, description)
where not exists (select 1 from public.catalog_types ct where ct.code = v.code);

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, v.t, v.c, v.l, v.s, true, true
from (values
    ('department_type', 'visa', 'Visa', 8),
    ('department_type', 'hotels', 'Hotels', 9),
    ('department_type', 'tourism', 'Tourism', 10),
    ('department_type', 'umrah_hajj', 'Umrah and Hajj', 11),
    ('department_type', 'human_resources', 'Human Resources', 12),
    ('department_type', 'marketing', 'Marketing', 13),
    ('record_tag', 'vip', 'VIP', 1),
    ('record_tag', 'corporate', 'Corporate', 2),
    ('record_tag', 'repeat', 'Repeat', 3),
    ('record_tag', 'group', 'Group', 4),
    ('record_tag', 'family', 'Family', 5),
    ('umrah_sub_status', 'documents_pending', 'Documents Pending', 1),
    ('umrah_sub_status', 'visa_submitted', 'Visa Submitted', 2),
    ('umrah_sub_status', 'visa_issued', 'Visa Issued', 3),
    ('umrah_sub_status', 'travelled', 'Travelled', 4),
    ('hajj_sub_status', 'registered', 'Registered', 1),
    ('hajj_sub_status', 'permit_issued', 'Permit Issued', 2),
    ('hajj_sub_status', 'visa_issued', 'Visa Issued', 3),
    ('hajj_sub_status', 'travelled', 'Travelled', 4),
    ('tour_sub_status', 'reserved', 'Reserved', 1),
    ('tour_sub_status', 'confirmed', 'Confirmed', 2),
    ('tour_sub_status', 'in_progress', 'In Progress', 3),
    ('tour_sub_status', 'completed', 'Completed', 4),
    ('insurance_sub_status', 'requested', 'Requested', 1),
    ('insurance_sub_status', 'issued', 'Issued', 2),
    ('insurance_sub_status', 'claim_open', 'Claim Open', 3),
    ('insurance_sub_status', 'claim_closed', 'Claim Closed', 4),
    ('transport_sub_status', 'requested', 'Requested', 1),
    ('transport_sub_status', 'confirmed', 'Confirmed', 2),
    ('transport_sub_status', 'dispatched', 'Dispatched', 3),
    ('transport_sub_status', 'completed', 'Completed', 4),
    ('event_type', 'branch_changed', 'Branch Changed', 939)
) v(t, c, l, s)
where not exists (
    select 1 from public.catalog_values cv
    where cv.catalog_type_code = v.t and cv.code = v.c and cv.tenant_id is null
);

-- ---------------------------------------------------------------------------------------------------
-- C. Sub-status families for every service type that has a vocabulary
-- ---------------------------------------------------------------------------------------------------
create or replace function app.sub_status_family(p_service_type_code text)
returns text
language sql
immutable
set search_path to ''
as $function$
    -- Canon 26 §Sub-Status Rule / canon 13. Eight service types define a sub-status vocabulary;
    -- custom_service deliberately has none, and returning null is what makes "this service type does
    -- not support a sub_status" expressible rather than silently permissive.
    select case p_service_type_code
        when 'flight_ticket' then 'ticket_sub_status'
        when 'visa'          then 'visa_sub_status'
        when 'hotel'         then 'hotel_sub_status'
        when 'umrah'         then 'umrah_sub_status'
        when 'hajj'          then 'hajj_sub_status'
        when 'tour_package'  then 'tour_sub_status'
        when 'insurance'     then 'insurance_sub_status'
        when 'transport'     then 'transport_sub_status'
        else null
    end
$function$;

CREATE OR REPLACE FUNCTION app.create_booking_item(p_booking_id uuid, p_service_type_code text, p_currency_code text, p_cost_amount numeric DEFAULT 0, p_selling_amount numeric DEFAULT 0, p_supplier_id uuid DEFAULT NULL::uuid, p_sub_status_code text DEFAULT NULL::text, p_finance_approval_required boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_bk record;
    v_sub_catalog text;
    v_item uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_BOOKING_ITEM');

    select id, branch_id, department_id, booking_status_code, is_archived
      into v_bk
    from public.bookings
    where id = p_booking_id and tenant_id = v_tenant;
    if not found then
        raise exception 'booking is not in your tenant';
    end if;
    if v_bk.is_archived or v_bk.booking_status_code in ('completed', 'cancelled') then
        raise exception 'cannot add items to a % booking',
            case when v_bk.is_archived then 'archived' else v_bk.booking_status_code end;
    end if;

    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'service_type' and code = p_service_type_code
    ) then
        raise exception 'unknown service_type_code: %', p_service_type_code;
    end if;

    if not exists (select 1 from public.currencies where code = p_currency_code) then
        raise exception 'unknown currency_code: %', p_currency_code;
    end if;

    if p_supplier_id is not null and not exists (
        select 1 from public.suppliers where id = p_supplier_id and tenant_id = v_tenant
    ) then
        raise exception 'supplier is not in your tenant';
    end if;

    -- Service-specific sub-status: the families app.sub_status_family names (canon 13/26).
    if p_sub_status_code is not null then
        v_sub_catalog := app.sub_status_family(p_service_type_code);
        if v_sub_catalog is null then
            raise exception 'service_type % does not support a sub_status', p_service_type_code;
        end if;
        if not exists (
            select 1 from public.catalog_values
            where catalog_type_code = v_sub_catalog and code = p_sub_status_code
        ) then
            raise exception 'unknown % value: %', v_sub_catalog, p_sub_status_code;
        end if;
    end if;

    if p_cost_amount < 0 or p_selling_amount < 0 then
        raise exception 'cost and selling amounts must be non-negative';
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    -- `commission_rate` is deliberately absent from this INSERT. It is not omitted as a default --
    -- `app.derive_commission_rate` (SPEC-155) sets it on every INSERT and UPDATE, so naming it here
    -- would only re-create the illusion that this function decides it.
    insert into public.booking_items (
        tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, supplier_id,
        operational_owner_user_id, owner_user_id, owner_department_id, owner_branch_id,
        sales_owner_user_id, sales_owner_department_id, sales_owner_branch_id,
        currency_code, cost_amount, selling_amount,
        finance_approval_required, created_by
    )
    values (
        v_tenant, p_booking_id, p_service_type_code, 'draft', p_sub_status_code, p_supplier_id,
        v_actor, v_actor, v_bk.department_id, v_bk.branch_id,
        v_actor, v_bk.department_id, v_bk.branch_id,
        p_currency_code, p_cost_amount, p_selling_amount,
        p_finance_approval_required, v_actor
    )
    returning id into v_item;

    perform app.record_event(
        v_tenant, 'booking_item_created', 'booking_item', v_item, v_actor, null, 'draft', null,
        jsonb_build_object('booking_id', p_booking_id, 'service_type_code', p_service_type_code,
                           'currency_code', p_currency_code)
    );

    return v_item;
end;
$function$

;

CREATE OR REPLACE FUNCTION app.advance_booking_item(p_booking_item_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_sub_status_code text DEFAULT NULL::text, p_cancellation_reason_code text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_item record;
    v_event text;
    v_is_cancel boolean;
    v_is_no_show boolean;
    v_sub_catalog text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    select bi.id, bi.service_type_code, bi.base_status_code, bi.is_archived,
           bi.finance_approval_required, bi.finance_approval_status_code
      into v_item
    from public.booking_items bi
    where bi.id = p_booking_item_id and bi.tenant_id = v_tenant;
    if not found then
        raise exception 'booking item is not in your tenant';
    end if;
    if v_item.is_archived then
        raise exception 'booking item is archived';
    end if;

    -- Canonical allowed transitions (26 Booking Item Base State Machine) + mandated event per target.
    select t.ev into v_event
    from (values
        ('draft',       'pending',     'booking_item_pending'),
        ('draft',       'completed',   'booking_item_completed'),
        ('draft',       'cancelled',   'booking_item_cancelled'),
        ('pending',     'confirmed',   'booking_item_confirmed'),
        ('pending',     'cancelled',   'booking_item_cancelled'),
        ('confirmed',   'in_progress', 'booking_item_in_progress'),
        ('confirmed',   'completed',   'booking_item_completed'),
        ('confirmed',   'cancelled',   'booking_item_cancelled'),
        ('confirmed',   'no_show',     'booking_item_no_show_recorded'),
        ('in_progress', 'completed',   'booking_item_completed'),
        ('in_progress', 'cancelled',   'booking_item_cancelled'),
        ('in_progress', 'no_show',     'booking_item_no_show_recorded')
    ) as t(frm, to_s, ev)
    where t.frm = v_item.base_status_code and t.to_s = p_to_status;

    if v_event is null then
        raise exception 'transition not allowed: % -> %', v_item.base_status_code, p_to_status;
    end if;

    perform app.authorize('UPDATE_BOOKING_ITEM_STATUS');

    -- FINANCE GATE (ADR-0020): confirmed -> in_progress begins execution. If the item is finance-gated,
    -- an approved finance_execution_approval must exist. Ungated items (finance_approval_required=false)
    -- pass through unchanged.
    if v_item.base_status_code = 'confirmed' and p_to_status = 'in_progress'
       and v_item.finance_approval_required
       and coalesce(v_item.finance_approval_status_code, '') <> 'approved' then
        raise exception 'execution blocked: finance approval is required and not approved for this booking item';
    end if;

    v_is_cancel := (p_to_status = 'cancelled');
    v_is_no_show := (p_to_status = 'no_show');

    if v_is_cancel then
        if p_cancellation_reason_code is null then
            raise exception 'cancellation requires a cancellation_reason_code';
        end if;
        if not exists (
            select 1 from public.catalog_values
            where catalog_type_code = 'booking_cancellation_reason_code'
              and code = p_cancellation_reason_code
        ) then
            raise exception 'unknown booking_cancellation_reason_code: %', p_cancellation_reason_code;
        end if;
    end if;

    -- Optional service-specific sub-status set alongside the transition: the families app.sub_status_family names (canon 13/26).
    if p_sub_status_code is not null then
        v_sub_catalog := app.sub_status_family(v_item.service_type_code);
        if v_sub_catalog is null then
            raise exception 'service_type % does not support a sub_status', v_item.service_type_code;
        end if;
        if not exists (
            select 1 from public.catalog_values
            where catalog_type_code = v_sub_catalog and code = p_sub_status_code
        ) then
            raise exception 'unknown % value: %', v_sub_catalog, p_sub_status_code;
        end if;
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    update public.booking_items
    set base_status_code = p_to_status,
        sub_status_code = coalesce(p_sub_status_code, sub_status_code),
        cancellation_reason_code = case when v_is_cancel then p_cancellation_reason_code
                                        else cancellation_reason_code end,
        cancelled_at = case when v_is_cancel then now() else cancelled_at end,
        cancelled_by = case when v_is_cancel then v_actor else cancelled_by end,
        no_show_at = case when v_is_no_show then now() else no_show_at end,
        no_show_recorded_by = case when v_is_no_show then v_actor else no_show_recorded_by end,
        completed_at = case when p_to_status = 'completed' then now() else completed_at end,
        updated_at = now()
    where id = p_booking_item_id;

    perform app.record_event(
        v_tenant, v_event, 'booking_item', p_booking_item_id, v_actor,
        v_item.base_status_code, p_to_status, p_reason,
        jsonb_build_object('sub_status_code', p_sub_status_code,
                           'cancellation_reason_code', case when v_is_cancel then p_cancellation_reason_code end),
        case when v_is_cancel or v_is_no_show then 'warning' else 'info' end
    );

    return p_to_status;
end;
$function$

;

-- ---------------------------------------------------------------------------------------------------
-- D. Authority helpers (internal; no role may call them directly)
-- ---------------------------------------------------------------------------------------------------

-- The caller holds the key by role or override, the same query as app.has_permission without the plan
-- ceiling: what a caller may hand on is bounded by its authority, not by today's plan.
create or replace function app.holds_key_by_authority(p_permission_key text)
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
        select p.id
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
                   and ura.starts_at <= now()
                   and (ura.ends_at is null or ura.ends_at > now())
                join public.roles r on r.id = ura.role_id and r.is_active
                join public.role_permissions rp on rp.role_id = ura.role_id
                join perm on perm.id = rp.permission_id
            )
        )
  );
end;
$function$;

-- VIEW_ALL_BRANCHES sees everything the three narrower view keys see, so its holder covers them. A key no active
-- role carries (an override-only or plan-gated key: API access, advanced dashboards) is held by nobody by role, so
-- MANAGE_PERMISSIONS covers it while it is active: the plan ceiling still gates its use, and the platform keys keep
-- their own refusal in `app.guard_platform_permission_grant`.
create or replace function app.caller_covers_key(p_permission_key text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
    return app.holds_key_by_authority(p_permission_key)
        or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE', 'VIEW_BRANCH_DATA')
            and app.holds_key_by_authority('VIEW_ALL_BRANCHES'))
        or (exists (select 1 from public.permissions p where p.key = p_permission_key and p.is_active)
            and not exists (
                select 1
                from public.role_permissions rp
                join public.roles r on r.id = rp.role_id and r.is_active
                join public.permissions p on p.id = rp.permission_id
                where p.key = p_permission_key
            )
            and app.holds_key_by_authority('MANAGE_PERMISSIONS'));
end;
$function$;

create or replace function app.holds_all_role_keys(p_role_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
    return not exists (
        select 1
        from public.role_permissions rp
        join public.permissions p on p.id = rp.permission_id and p.is_active
        where rp.role_id = p_role_id
          and not app.caller_covers_key(p.key)
    );
end;
$function$;

create or replace function app.is_live_owner(p_tenant_id uuid, p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
    return exists (
        select 1
        from public.users u
        join public.user_role_assignments ura on ura.user_id = u.id and ura.tenant_id = u.tenant_id
        join public.roles r on r.id = ura.role_id
        where u.id = p_user_id
          and u.tenant_id = p_tenant_id
          and u.is_active
          and r.code = 'owner' and r.is_active
          and ura.is_active
          and ura.starts_at <= now()
          and (ura.ends_at is null or ura.ends_at > now())
    );
end;
$function$;

-- VOLATILE on purpose: after the per-tenant lock each statement reads a fresh snapshot, so two sessions
-- ending the last two owners one at a time cannot both pass.
create or replace function app.assert_owner_remains(p_tenant_id uuid, p_excluding_user_id uuid,
    p_excluding_assignment_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $function$
begin
    perform pg_advisory_xact_lock(hashtext('app.owner_set:' || p_tenant_id::text));
    if not exists (
        select 1
        from public.users u
        join public.user_role_assignments ura on ura.user_id = u.id and ura.tenant_id = u.tenant_id
        join public.roles r on r.id = ura.role_id
        where u.tenant_id = p_tenant_id
          and u.is_active
          and (p_excluding_user_id is null or u.id <> p_excluding_user_id)
          and (p_excluding_assignment_id is null or ura.id <> p_excluding_assignment_id)
          and r.code = 'owner' and r.is_active
          and ura.is_active
          and ura.starts_at <= now()
          and (ura.ends_at is null or ura.ends_at > now())
    ) then
        raise exception 'a tenant keeps at least one active owner' using errcode = '23514';
    end if;
end;
$function$;

revoke execute on function app.holds_key_by_authority(text) from public, anon, authenticated;
revoke execute on function app.caller_covers_key(text) from public, anon, authenticated;
revoke execute on function app.holds_all_role_keys(uuid) from public, anon, authenticated;
revoke execute on function app.is_live_owner(uuid, uuid) from public, anon, authenticated;
revoke execute on function app.assert_owner_remains(uuid, uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------
-- E. Role grants: a grant passes only inside the granter's own authority
-- ---------------------------------------------------------------------------------------------------
create or replace function app.guard_role_assignment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_role_code text;
    v_old_live boolean;
    v_new_live boolean;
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
        if v_role_code in ('owner', 'system_administrator')
           and not app.is_live_owner(new.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner grants the % role', v_role_code
                using errcode = '42501';
        end if;
        if not app.holds_all_role_keys(new.role_id) then
            raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                using errcode = '42501';
        end if;
    elsif v_old_live and not v_new_live then
        perform app.authorize('MANAGE_USERS');
        if v_role_code in ('owner', 'system_administrator')
           and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner ends the % role', v_role_code
                using errcode = '42501';
        end if;
        if not app.holds_all_role_keys(old.role_id) then
            raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                using errcode = '42501';
        end if;
        if v_role_code = 'owner' then
            perform app.assert_owner_remains(old.tenant_id, null, old.id);
        end if;
    end if;

    return new;
end;
$function$;

drop trigger if exists user_role_assignments_guard_change on public.user_role_assignments;
create trigger user_role_assignments_guard_change
    before insert or update on public.user_role_assignments
    for each row execute function app.guard_role_assignment_change();

-- E2. The audit of a role change no longer re-checks authority after the change (see the guard above).
create or replace function app.emit_role_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    -- SCALARS, NOT A RECORD. plpgsql binds every referenced variable as a query parameter before
    -- the statement runs, so reading a field of an unassigned RECORD raises 55000 before any guard
    -- can short-circuit -- the failure mode SPEC-159-A hit. Branching on tg_op into scalars is the
    -- shape that survives all three operations.
    v_tenant   uuid;
    v_user     uuid;
    v_role_id  uuid;
    v_assign   uuid;
    v_scope    text;
    v_branch   uuid;
    v_dept     uuid;
    v_role     text;
    v_actor    uuid;
    v_was_live boolean;
    v_now_live boolean;
begin
    if tg_op = 'DELETE' then
        v_tenant := old.tenant_id; v_user := old.user_id; v_role_id := old.role_id;
        v_assign := old.id; v_scope := old.scope_type;
        v_branch := old.branch_id; v_dept := old.department_id;
        v_was_live := old.is_active and (old.ends_at is null or old.ends_at > now());
        v_now_live := false;
    elsif tg_op = 'INSERT' then
        v_tenant := new.tenant_id; v_user := new.user_id; v_role_id := new.role_id;
        v_assign := new.id; v_scope := new.scope_type;
        v_branch := new.branch_id; v_dept := new.department_id;
        v_was_live := false;
        v_now_live := new.is_active and (new.ends_at is null or new.ends_at > now());
    else
        v_tenant := new.tenant_id; v_user := new.user_id; v_role_id := new.role_id;
        v_assign := new.id; v_scope := new.scope_type;
        v_branch := new.branch_id; v_dept := new.department_id;
        v_was_live := old.is_active and (old.ends_at is null or old.ends_at > now());
        v_now_live := new.is_active and (new.ends_at is null or new.ends_at > now());
    end if;

    -- EFFECTIVE ACCESS is what is audited, not column churn. Correcting a typo in `scope_type`
    -- is not a privilege change and must not look like one in the spine; flipping `is_active`,
    -- or setting `ends_at` into the past, is. Both columns are read because either one alone
    -- can end a grant -- SPEC-148 proved the resolution primitives honour both.
    if v_was_live = v_now_live then
        return case when tg_op = 'DELETE' then old else new end;
    end if;

    -- Platform paths (provisioning, migrations, service_role) carry no session and are outside
    -- per-table enforcement, exactly as in SPEC-145/149 and `app.enforce_archive_authority`. They
    -- are still AUDITED -- the exemption is from the permission check, never from the record.
    if (select auth.uid()) is not null then
        -- `authorize`, not `has_permission`: changing who holds a role costs the same step-up through
        -- direct DML as through the RPC. An INSERT or UPDATE was already authorized by
        -- user_role_assignments_guard_change BEFORE the row changed (SPEC-353); checking again here,
        -- after the change, would refuse an owner stepping down from the very role that held the key.
        -- DELETE has no BEFORE guard, so it is checked here.
        if tg_op = 'DELETE' then
            perform app.authorize('MANAGE_USERS');
        end if;
        v_actor := app.current_user_id();
    end if;

    select r.code into v_role from public.roles r where r.id = v_role_id;

    perform app.record_event(
        v_tenant,
        case when v_now_live then 'role_assigned' else 'role_removed' end,
        'user', v_user, v_actor,
        case when v_now_live then null else v_role end,
        case when v_now_live then v_role else null end,
        tg_op,
        jsonb_build_object('role_code', v_role, 'scope_type', v_scope,
                           'branch_id', v_branch, 'department_id', v_dept,
                           'assignment_id', v_assign),
        'security');

    return case when tg_op = 'DELETE' then old else new end;
end;
$function$;

-- ---------------------------------------------------------------------------------------------------
-- F. Permission overrides: the same bound, and no administrator denies itself
-- ---------------------------------------------------------------------------------------------------
create or replace function app.guard_permission_grant_authority()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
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
$function$;

-- ---------------------------------------------------------------------------------------------------
-- G. Memberships: only an owner changes an owner, and the last owner stays
-- ---------------------------------------------------------------------------------------------------
create or replace function app.guard_membership_authority()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_role record;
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
        if app.is_live_owner(old.tenant_id, old.id)
           and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
            raise exception 'permission denied: only an owner changes an owner''s membership'
                using errcode = '42501';
        end if;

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
            if old.is_active and not new.is_active and app.is_live_owner(old.tenant_id, old.id) then
                perform app.assert_owner_remains(old.tenant_id, old.id, null);
            end if;
        end if;
    end if;

    return new;
end;
$function$;

-- ---------------------------------------------------------------------------------------------------
-- H. A department-scoped grant names a department of its own branch
-- ---------------------------------------------------------------------------------------------------
alter table public.user_role_assignments
    add constraint user_role_assignments_department_in_branch_fkey
    foreign key (tenant_id, branch_id, department_id)
    references public.departments (tenant_id, branch_id, id)
    on delete restrict;

-- ---------------------------------------------------------------------------------------------------
-- I. A branch edit is recorded, as a department edit is
-- ---------------------------------------------------------------------------------------------------
create or replace function app.emit_branch_change()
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

    v_prev := jsonb_build_object('name', old.name, 'branch_type', old.branch_type,
        'primary_phone', old.primary_phone, 'address', old.address, 'is_active', old.is_active);
    v_next := jsonb_build_object('name', new.name, 'branch_type', new.branch_type,
        'primary_phone', new.primary_phone, 'address', new.address, 'is_active', new.is_active);
    if v_prev = v_next then
        return null;
    end if;

    perform app.record_event(
        new.tenant_id, 'branch_changed', 'branch', new.id, null,
        case when old.is_active then 'active' else 'inactive' end,
        case when new.is_active then 'active' else 'inactive' end, null,
        jsonb_build_object('previous', v_prev, 'current', v_next),
        'info');
    return null;
end;
$function$;

revoke execute on function app.emit_branch_change() from public, anon, authenticated;

create trigger branches_emit_change
    after update on public.branches
    for each row execute function app.emit_branch_change();

-- ---------------------------------------------------------------------------------------------------
-- J. Admin doors. SECURITY INVOKER: RLS and the triggers above decide; each RPC adds the tenant check.
-- ---------------------------------------------------------------------------------------------------
create or replace function app.update_tenant_user(p_user_id uuid, p_full_name text, p_phone text)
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
    update public.users
       set full_name = coalesce(nullif(btrim(p_full_name), ''), full_name),
           phone     = coalesce(nullif(btrim(p_phone), ''), phone)
     where id = p_user_id and tenant_id = v_tenant;
end;
$function$;

create or replace function app.set_user_active(p_user_id uuid, p_is_active boolean)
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
    update public.users set is_active = p_is_active
     where id = p_user_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
end;
$function$;

create or replace function app.update_branch(p_branch_id uuid, p_name text, p_branch_type text,
    p_primary_phone text, p_address text)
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
    perform app.authorize('MANAGE_BRANCHES');
    if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
        raise exception 'branch is not in your tenant';
    end if;
    update public.branches
       set name          = coalesce(nullif(btrim(p_name), ''), name),
           branch_type   = coalesce(nullif(btrim(p_branch_type), ''), branch_type),
           primary_phone = coalesce(nullif(btrim(p_primary_phone), ''), primary_phone),
           address       = coalesce(nullif(btrim(p_address), ''), address)
     where id = p_branch_id and tenant_id = v_tenant;
end;
$function$;

create or replace function app.set_branch_active(p_branch_id uuid, p_is_active boolean)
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
    perform app.authorize('MANAGE_BRANCHES');
    if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
        raise exception 'branch is not in your tenant';
    end if;
    update public.branches set is_active = p_is_active
     where id = p_branch_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
end;
$function$;

create or replace function app.update_department(p_department_id uuid, p_name text, p_department_type_code text)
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
    perform app.authorize('MANAGE_DEPARTMENTS');
    if not exists (select 1 from public.departments d where d.id = p_department_id and d.tenant_id = v_tenant) then
        raise exception 'department is not in your tenant';
    end if;
    update public.departments
       set name                 = coalesce(nullif(btrim(p_name), ''), name),
           department_type_code = coalesce(nullif(btrim(p_department_type_code), ''), department_type_code)
     where id = p_department_id and tenant_id = v_tenant;
end;
$function$;

create or replace function app.set_department_active(p_department_id uuid, p_is_active boolean)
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
    perform app.authorize('MANAGE_DEPARTMENTS');
    if not exists (select 1 from public.departments d where d.id = p_department_id and d.tenant_id = v_tenant) then
        raise exception 'department is not in your tenant';
    end if;
    update public.departments set is_active = p_is_active
     where id = p_department_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
end;
$function$;

create or replace function app.end_user_branch(p_assignment_id uuid)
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
    if not exists (select 1 from public.user_branch_assignments a
                   where a.id = p_assignment_id and a.tenant_id = v_tenant) then
        raise exception 'branch assignment is not in your tenant';
    end if;
    update public.user_branch_assignments
       set ends_at = greatest(now(), starts_at)
     where id = p_assignment_id and tenant_id = v_tenant
       and (ends_at is null or ends_at > now());
end;
$function$;

create or replace function app.grant_user_permission(p_user_id uuid, p_permission_key text,
    p_effect text default 'grant', p_ends_at timestamptz default null)
returns uuid
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_permission uuid;
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('MANAGE_PERMISSIONS');
    select p.id into v_permission from public.permissions p where p.key = p_permission_key and p.is_active;
    if v_permission is null then
        raise exception 'unknown permission key: %', p_permission_key;
    end if;
    if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
        raise exception 'target user is not in your tenant';
    end if;
    insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, ends_at)
    values (v_tenant, p_user_id, v_permission, coalesce(p_effect, 'grant'), p_ends_at)
    on conflict (tenant_id, user_id, permission_id, effect) do update
       set is_active = true, starts_at = now(), ends_at = excluded.ends_at
    returning id into v_id;
    return v_id;
end;
$function$;

create or replace function app.revoke_user_permission(p_grant_id uuid)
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
    perform app.authorize('MANAGE_PERMISSIONS');
    if not exists (select 1 from public.user_permission_grants g
                   where g.id = p_grant_id and g.tenant_id = v_tenant) then
        raise exception 'permission grant is not in your tenant';
    end if;
    -- ends_at must stay after starts_at (table CHECK), so an override that starts now ends a microsecond on.
    update public.user_permission_grants
       set is_active = false,
           ends_at = case when ends_at is null or ends_at > now()
                          then greatest(now(), starts_at + interval '1 microsecond')
                          else ends_at end
     where id = p_grant_id and tenant_id = v_tenant and is_active;
end;
$function$;

revoke execute on function app.update_tenant_user(uuid, text, text) from public;
revoke execute on function app.set_user_active(uuid, boolean) from public;
revoke execute on function app.update_branch(uuid, text, text, text, text) from public;
revoke execute on function app.set_branch_active(uuid, boolean) from public;
revoke execute on function app.update_department(uuid, text, text) from public;
revoke execute on function app.set_department_active(uuid, boolean) from public;
revoke execute on function app.end_user_branch(uuid) from public;
revoke execute on function app.grant_user_permission(uuid, text, text, timestamptz) from public;
revoke execute on function app.revoke_user_permission(uuid) from public;
revoke execute on function app.update_tenant_user(uuid, text, text) from anon;
revoke execute on function app.set_user_active(uuid, boolean) from anon;
revoke execute on function app.update_branch(uuid, text, text, text, text) from anon;
revoke execute on function app.set_branch_active(uuid, boolean) from anon;
revoke execute on function app.update_department(uuid, text, text) from anon;
revoke execute on function app.set_department_active(uuid, boolean) from anon;
revoke execute on function app.end_user_branch(uuid) from anon;
revoke execute on function app.grant_user_permission(uuid, text, text, timestamptz) from anon;
revoke execute on function app.revoke_user_permission(uuid) from anon;
grant execute on function app.update_tenant_user(uuid, text, text) to authenticated;
grant execute on function app.set_user_active(uuid, boolean) to authenticated;
grant execute on function app.update_branch(uuid, text, text, text, text) to authenticated;
grant execute on function app.set_branch_active(uuid, boolean) to authenticated;
grant execute on function app.update_department(uuid, text, text) to authenticated;
grant execute on function app.set_department_active(uuid, boolean) to authenticated;
grant execute on function app.end_user_branch(uuid) to authenticated;
grant execute on function app.grant_user_permission(uuid, text, text, timestamptz) to authenticated;
grant execute on function app.revoke_user_permission(uuid) to authenticated;

create or replace function public.update_tenant_user(p_user_id uuid, p_full_name text, p_phone text)
returns void language sql set search_path to ''
as $function$ select app.update_tenant_user(p_user_id => p_user_id, p_full_name => p_full_name, p_phone => p_phone); $function$;

create or replace function public.set_user_active(p_user_id uuid, p_is_active boolean)
returns void language sql set search_path to ''
as $function$ select app.set_user_active(p_user_id => p_user_id, p_is_active => p_is_active); $function$;

create or replace function public.update_branch(p_branch_id uuid, p_name text, p_branch_type text,
    p_primary_phone text, p_address text)
returns void language sql set search_path to ''
as $function$ select app.update_branch(p_branch_id => p_branch_id, p_name => p_name, p_branch_type => p_branch_type,
    p_primary_phone => p_primary_phone, p_address => p_address); $function$;

create or replace function public.set_branch_active(p_branch_id uuid, p_is_active boolean)
returns void language sql set search_path to ''
as $function$ select app.set_branch_active(p_branch_id => p_branch_id, p_is_active => p_is_active); $function$;

create or replace function public.update_department(p_department_id uuid, p_name text, p_department_type_code text)
returns void language sql set search_path to ''
as $function$ select app.update_department(p_department_id => p_department_id, p_name => p_name,
    p_department_type_code => p_department_type_code); $function$;

create or replace function public.set_department_active(p_department_id uuid, p_is_active boolean)
returns void language sql set search_path to ''
as $function$ select app.set_department_active(p_department_id => p_department_id, p_is_active => p_is_active); $function$;

create or replace function public.end_user_branch(p_assignment_id uuid)
returns void language sql set search_path to ''
as $function$ select app.end_user_branch(p_assignment_id => p_assignment_id); $function$;

create or replace function public.grant_user_permission(p_user_id uuid, p_permission_key text,
    p_effect text default 'grant', p_ends_at timestamptz default null)
returns uuid language sql set search_path to ''
as $function$ select app.grant_user_permission(p_user_id => p_user_id, p_permission_key => p_permission_key,
    p_effect => p_effect, p_ends_at => p_ends_at); $function$;

create or replace function public.revoke_user_permission(p_grant_id uuid)
returns void language sql set search_path to ''
as $function$ select app.revoke_user_permission(p_grant_id => p_grant_id); $function$;

revoke execute on function public.update_tenant_user(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.set_user_active(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.update_branch(uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.set_branch_active(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.update_department(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.set_department_active(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.end_user_branch(uuid) from public, anon, authenticated;
revoke execute on function public.grant_user_permission(uuid, text, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.revoke_user_permission(uuid) from public, anon, authenticated;
grant execute on function public.update_tenant_user(uuid, text, text) to authenticated;
grant execute on function public.set_user_active(uuid, boolean) to authenticated;
grant execute on function public.update_branch(uuid, text, text, text, text) to authenticated;
grant execute on function public.set_branch_active(uuid, boolean) to authenticated;
grant execute on function public.update_department(uuid, text, text) to authenticated;
grant execute on function public.set_department_active(uuid, boolean) to authenticated;
grant execute on function public.end_user_branch(uuid) to authenticated;
grant execute on function public.grant_user_permission(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.revoke_user_permission(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------------
-- K. Tags on customers and leads
-- ---------------------------------------------------------------------------------------------------
create table public.customer_tags (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    customer_id uuid not null,
    tag_code text not null,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    removed_at timestamptz,
    removed_by uuid,
    constraint customer_tags_customer_fkey foreign key (tenant_id, customer_id)
        references public.customers (tenant_id, id) on delete restrict,
    constraint customer_tags_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint customer_tags_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);

create table public.lead_tags (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    lead_id uuid not null,
    tag_code text not null,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    removed_at timestamptz,
    removed_by uuid,
    constraint lead_tags_lead_fkey foreign key (tenant_id, lead_id)
        references public.leads (tenant_id, id) on delete restrict,
    constraint lead_tags_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint lead_tags_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);

create unique index customer_tags_one_active_idx on public.customer_tags (tenant_id, customer_id, tag_code) where is_active;
create index customer_tags_tenant_id_idx on public.customer_tags (tenant_id);
create index customer_tags_customer_id_idx on public.customer_tags (customer_id);
create unique index lead_tags_one_active_idx on public.lead_tags (tenant_id, lead_id, tag_code) where is_active;
create index lead_tags_tenant_id_idx on public.lead_tags (tenant_id);
create index lead_tags_lead_id_idx on public.lead_tags (lead_id);

-- A tag row keeps who placed it on what; the only change is its removal, stamped with who and when.
create or replace function app.guard_record_tag_change()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
    v_assigned uuid;
begin
    if tg_op = 'UPDATE' then
        if (to_jsonb(new) - array['is_active', 'removed_at', 'removed_by'])
           is distinct from (to_jsonb(old) - array['is_active', 'removed_at', 'removed_by'])
           or not (old.is_active and not new.is_active) then
            raise exception 'a tag is only removed; place a new one instead' using errcode = '23514';
        end if;
        new.removed_at := now();
        new.removed_by := app.current_user_id();
    end if;

    if (select auth.uid()) is null then
        return new;
    end if;

    if tg_table_name = 'customer_tags' then
        perform app.authorize('CREATE_CUSTOMER');
        if not exists (select 1 from public.customers c
                       where c.id = new.customer_id and c.tenant_id = new.tenant_id) then
            raise exception 'customer is not in your tenant' using errcode = '42501';
        end if;
    else
        select l.assigned_user_id into v_assigned
        from public.leads l
        where l.id = new.lead_id and l.tenant_id = new.tenant_id;
        if not found then
            raise exception 'lead is not in your tenant' using errcode = '42501';
        end if;
        perform app.require_lead_handler(v_assigned);
    end if;
    return new;
end;
$function$;

revoke execute on function app.guard_record_tag_change() from public, anon, authenticated;

create trigger customer_tags_derive_created_by before insert or update on public.customer_tags
    for each row execute function app.derive_created_by();
create trigger customer_tags_enforce_catalog_codes before insert or update on public.customer_tags
    for each row execute function app.enforce_catalog_codes('tag_code', 'record_tag');
create trigger customer_tags_enforce_subscription_write_gate before insert or update or delete on public.customer_tags
    for each row execute function app.enforce_subscription_write_gate();
create trigger customer_tags_guard_change before insert or update on public.customer_tags
    for each row execute function app.guard_record_tag_change();

create trigger lead_tags_derive_created_by before insert or update on public.lead_tags
    for each row execute function app.derive_created_by();
create trigger lead_tags_enforce_catalog_codes before insert or update on public.lead_tags
    for each row execute function app.enforce_catalog_codes('tag_code', 'record_tag');
create trigger lead_tags_enforce_subscription_write_gate before insert or update or delete on public.lead_tags
    for each row execute function app.enforce_subscription_write_gate();
create trigger lead_tags_guard_change before insert or update on public.lead_tags
    for each row execute function app.guard_record_tag_change();

alter table public.customer_tags enable row level security;
alter table public.lead_tags enable row level security;

create policy scope_isolation on public.customer_tags for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.customers p where p.id = customer_tags.customer_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.customers p where p.id = customer_tags.customer_id));

create policy scope_isolation on public.lead_tags for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.leads p where p.id = lead_tags.lead_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.leads p where p.id = lead_tags.lead_id));

revoke all on table public.customer_tags from public, anon, authenticated;
revoke all on table public.lead_tags from public, anon, authenticated;
grant select, insert, update on table public.customer_tags to authenticated;
grant select, insert, update on table public.lead_tags to authenticated;

create or replace function app.add_customer_tag(p_customer_id uuid, p_tag_code text)
returns uuid
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_CUSTOMER');
    if not exists (select 1 from public.customers c where c.id = p_customer_id and c.tenant_id = v_tenant) then
        raise exception 'customer is not in your tenant';
    end if;
    insert into public.customer_tags (tenant_id, customer_id, tag_code)
    values (v_tenant, p_customer_id, p_tag_code)
    on conflict (tenant_id, customer_id, tag_code) where is_active do nothing
    returning id into v_id;
    if v_id is null then
        select t.id into v_id from public.customer_tags t
        where t.tenant_id = v_tenant and t.customer_id = p_customer_id and t.tag_code = p_tag_code and t.is_active;
    end if;
    return v_id;
end;
$function$;

create or replace function app.remove_customer_tag(p_customer_id uuid, p_tag_code text)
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
    perform app.authorize('CREATE_CUSTOMER');
    if not exists (select 1 from public.customers c where c.id = p_customer_id and c.tenant_id = v_tenant) then
        raise exception 'customer is not in your tenant';
    end if;
    update public.customer_tags set is_active = false
     where tenant_id = v_tenant and customer_id = p_customer_id and tag_code = p_tag_code and is_active;
end;
$function$;

create or replace function app.add_lead_tag(p_lead_id uuid, p_tag_code text)
returns uuid
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_assigned uuid;
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    select l.assigned_user_id into v_assigned from public.leads l where l.id = p_lead_id and l.tenant_id = v_tenant;
    if not found then
        raise exception 'lead is not in your tenant' using errcode = '42501';
    end if;
    perform app.require_lead_handler(v_assigned);
    insert into public.lead_tags (tenant_id, lead_id, tag_code)
    values (v_tenant, p_lead_id, p_tag_code)
    on conflict (tenant_id, lead_id, tag_code) where is_active do nothing
    returning id into v_id;
    if v_id is null then
        select t.id into v_id from public.lead_tags t
        where t.tenant_id = v_tenant and t.lead_id = p_lead_id and t.tag_code = p_tag_code and t.is_active;
    end if;
    return v_id;
end;
$function$;

create or replace function app.remove_lead_tag(p_lead_id uuid, p_tag_code text)
returns void
language plpgsql
set search_path = ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_assigned uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    select l.assigned_user_id into v_assigned from public.leads l where l.id = p_lead_id and l.tenant_id = v_tenant;
    if not found then
        raise exception 'lead is not in your tenant' using errcode = '42501';
    end if;
    perform app.require_lead_handler(v_assigned);
    update public.lead_tags set is_active = false
     where tenant_id = v_tenant and lead_id = p_lead_id and tag_code = p_tag_code and is_active;
end;
$function$;

revoke execute on function app.add_customer_tag(uuid, text) from public, anon;
revoke execute on function app.remove_customer_tag(uuid, text) from public, anon;
revoke execute on function app.add_lead_tag(uuid, text) from public, anon;
revoke execute on function app.remove_lead_tag(uuid, text) from public, anon;
grant execute on function app.add_customer_tag(uuid, text) to authenticated;
grant execute on function app.remove_customer_tag(uuid, text) to authenticated;
grant execute on function app.add_lead_tag(uuid, text) to authenticated;
grant execute on function app.remove_lead_tag(uuid, text) to authenticated;

create or replace function public.add_customer_tag(p_customer_id uuid, p_tag_code text)
returns uuid language sql set search_path to ''
as $function$ select app.add_customer_tag(p_customer_id => p_customer_id, p_tag_code => p_tag_code); $function$;

create or replace function public.remove_customer_tag(p_customer_id uuid, p_tag_code text)
returns void language sql set search_path to ''
as $function$ select app.remove_customer_tag(p_customer_id => p_customer_id, p_tag_code => p_tag_code); $function$;

create or replace function public.add_lead_tag(p_lead_id uuid, p_tag_code text)
returns uuid language sql set search_path to ''
as $function$ select app.add_lead_tag(p_lead_id => p_lead_id, p_tag_code => p_tag_code); $function$;

create or replace function public.remove_lead_tag(p_lead_id uuid, p_tag_code text)
returns void language sql set search_path to ''
as $function$ select app.remove_lead_tag(p_lead_id => p_lead_id, p_tag_code => p_tag_code); $function$;

revoke execute on function public.add_customer_tag(uuid, text) from public, anon, authenticated;
revoke execute on function public.remove_customer_tag(uuid, text) from public, anon, authenticated;
revoke execute on function public.add_lead_tag(uuid, text) from public, anon, authenticated;
revoke execute on function public.remove_lead_tag(uuid, text) from public, anon, authenticated;
grant execute on function public.add_customer_tag(uuid, text) to authenticated;
grant execute on function public.remove_customer_tag(uuid, text) to authenticated;
grant execute on function public.add_lead_tag(uuid, text) to authenticated;
grant execute on function public.remove_lead_tag(uuid, text) to authenticated;
