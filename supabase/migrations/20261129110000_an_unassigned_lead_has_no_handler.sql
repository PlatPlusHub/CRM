-- FE-3 (LEAD-7): an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.
--
-- FOUND / MEASURED (local stack at f8fac95 plus 20261129100000, found by the FE-3 browser check
-- e2e/writes.spec.ts and confirmed by a rolled-back impersonation probe): an `employee` without
-- ASSIGN_LEAD logged an interaction on an UNASSIGNED lead of their own department, and the call
-- returned an id. The handler rule is written in four places as
--
--     if not (v_actor is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD')
--
-- and with `v_assigned` null the comparison is NULL, so the whole condition is NULL and plpgsql skips
-- the IF: the refusal never runs. The rule's own statement (59_lead_handler_authority_test, canon
-- 28_permissions_matrix: ASSIGN_LEAD is No for Employee; canon 15: sales employees see only their
-- assigned leads) is "the assigned handler, OR ASSIGN_LEAD, and MFA" -- a lead with no assignee has
-- no assigned handler, so the NULL path is an accident of three-valued logic, not a policy.
-- Reached through: `app.record_lead_interaction` (and so `public.record_lead_interaction` and
-- `app.record_lead_interaction_once`), `app.advance_lead` (non-closure), `app.convert_lead`, and
-- `app.require_lead_handler`, which the direct-DML guards `app.enforce_status_transition` (leads)
-- and `app.guard_lead_interaction_authority` call.
--
-- THE SHAPE. Each comparison becomes two-valued by naming the missing case:
--     v_actor is not null and v_assigned is not null and v_actor = v_assigned
-- Nothing else in the four bodies changes; each is the live definition (pg_get_functiondef) with
-- that one expression edited, so their grants, owners, search_path and security mode are kept.
--
-- NOT CHANGED: who holds ASSIGN_LEAD; the closure branch of `app.advance_lead` (CLOSE_LEAD);
-- MFA; every other function, grant, policy and trigger.

CREATE OR REPLACE FUNCTION app.require_lead_handler(p_assigned_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_actor uuid := app.current_user_id();
begin
    if not (v_actor is not null and p_assigned_user_id is not null and v_actor = p_assigned_user_id)
       and not app.has_permission('ASSIGN_LEAD') then
        raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
            using errcode = '42501';
    end if;
    if not app.mfa_satisfied() then
        raise exception 'multi-factor authentication required for this role'
            using errcode = '42501';
    end if;
end
$function$

;

CREATE OR REPLACE FUNCTION app.record_lead_interaction(p_lead_id uuid, p_interaction_type_code text, p_summary text DEFAULT NULL::text, p_metadata jsonb DEFAULT NULL::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_assigned uuid;
    v_status text;
    v_interaction uuid;
    v_qualifying boolean;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    select assigned_user_id, lead_status_code
      into v_assigned, v_status
    from public.leads
    where id = p_lead_id and tenant_id = v_tenant;
    if not found then
        raise exception 'lead is not in your tenant';
    end if;

    if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD') then
        raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
            using errcode = '42501';
    end if;
    if not app.mfa_satisfied() then
        raise exception 'multi-factor authentication required for this role' using errcode = '42501';
    end if;

    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'lead_interaction_type' and code = p_interaction_type_code
    ) then
        raise exception 'unknown lead_interaction_type: %', p_interaction_type_code;
    end if;

    insert into public.lead_interactions (
        tenant_id, lead_id, user_id, interaction_type_code, summary, metadata
    )
    values (v_tenant, p_lead_id, v_actor, p_interaction_type_code, p_summary, p_metadata)
    returning id into v_interaction;

    v_qualifying := p_interaction_type_code in
        ('phone_call', 'whatsapp_message', 'chat_opened', 'customer_reply');

    if v_qualifying then
        update public.leads set last_contact_at = now() where id = p_lead_id;

        if v_status = 'assigned' then
            update public.leads set lead_status_code = 'contacted' where id = p_lead_id;
            perform app.record_event(
                v_tenant, 'lead_contacted', 'lead', p_lead_id, v_actor, 'assigned', 'contacted', null,
                jsonb_build_object('interaction_id', v_interaction,
                                   'interaction_type_code', p_interaction_type_code)
            );
        end if;
    end if;

    return v_interaction;
end;
$function$

;

CREATE OR REPLACE FUNCTION app.advance_lead(p_lead_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_closure_reason_code text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_assigned uuid;
    v_status text;
    v_event text;
    v_is_closure boolean;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    select assigned_user_id, lead_status_code
      into v_assigned, v_status
    from public.leads
    where id = p_lead_id and tenant_id = v_tenant;
    if not found then
        raise exception 'lead is not in your tenant';
    end if;

    -- Canonical allowed transitions (26_state_machines Lead State Machine), excluding
    -- new->assigned / assigned->contacted / assigned->assigned (owned by other RPCs),
    -- won->converted (deferred: customer link) and terminal reopening (deferred).
    select t.ev, t.is_closure
      into v_event, v_is_closure
    from (values
        ('new',           'spam',          'lead_marked_spam',         true),
        ('new',           'duplicate',     'lead_marked_duplicate',    true),
        ('assigned',      'lost',          'lead_lost',                true),
        ('assigned',      'duplicate',     'lead_marked_duplicate',    true),
        ('contacted',     'qualified',     'lead_qualified',           false),
        ('contacted',     'lost',          'lead_lost',                true),
        ('contacted',     'spam',          'lead_marked_spam',         true),
        ('qualified',     'quotation_sent','lead_quotation_sent',      false),
        ('qualified',     'won',           'lead_won',                 false),
        ('qualified',     'lost',          'lead_lost',                true),
        ('quotation_sent','negotiation',   'lead_negotiation_started', false),
        ('quotation_sent','won',           'lead_won',                 false),
        ('quotation_sent','lost',          'lead_lost',                true),
        ('negotiation',   'won',           'lead_won',                 false),
        ('negotiation',   'lost',          'lead_lost',                true)
    ) as t(frm, to_s, ev, is_closure)
    where t.frm = v_status and t.to_s = p_to_status;

    if v_event is null then
        raise exception 'transition not allowed: % -> %', v_status, p_to_status;
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    if v_is_closure then
        perform app.authorize('CLOSE_LEAD');
        if p_closure_reason_code is null then
            raise exception 'closure requires a closure_reason_code';
        end if;
        if not exists (
            select 1 from public.catalog_values
            where catalog_type_code = 'lead_closure_reason' and code = p_closure_reason_code
        ) then
            raise exception 'unknown lead_closure_reason: %', p_closure_reason_code;
        end if;
    else
        if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned)
           and not app.has_permission('ASSIGN_LEAD') then
            raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
                using errcode = '42501';
        end if;
        if not app.mfa_satisfied() then
            raise exception 'multi-factor authentication required for this role' using errcode = '42501';
        end if;
    end if;

    -- CONV-8: `lead_qualified` is produced by `leads_emit_qualified` on every door; this RPC only
    -- hands it the caller's reason for the transaction's next qualification.
    if v_event = 'lead_qualified' then
        perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
    end if;

    update public.leads
    set lead_status_code = p_to_status,
        closure_reason_code = case when v_is_closure then p_closure_reason_code else closure_reason_code end,
        closed_at = case when v_is_closure then now() else closed_at end,
        updated_at = now()
    where id = p_lead_id;

    if v_event <> 'lead_qualified' then
    perform app.record_event(
        v_tenant, v_event, 'lead', p_lead_id, v_actor, v_status, p_to_status, p_reason,
        case when v_is_closure
             then jsonb_build_object('closure_reason_code', p_closure_reason_code)
             else null end,
        case when v_is_closure then 'warning' else 'info' end
    );
    end if;

    return p_to_status;
end;
$function$

;

CREATE OR REPLACE FUNCTION app.convert_lead(p_lead_id uuid, p_customer_id uuid DEFAULT NULL::uuid, p_reason text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_assigned uuid;
    v_status text;
    v_lead_customer uuid;
    v_customer uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    select assigned_user_id, lead_status_code, customer_id
      into v_assigned, v_status, v_lead_customer
    from public.leads
    where id = p_lead_id and tenant_id = v_tenant;
    if not found then
        raise exception 'lead is not in your tenant';
    end if;

    -- 26: only a won lead may convert.
    if v_status <> 'won' then
        raise exception 'transition not allowed: % -> converted (lead must be won)', v_status;
    end if;

    -- Target customer: explicit argument wins, else the one linked at intake. One is required.
    v_customer := coalesce(p_customer_id, v_lead_customer);
    if v_customer is null then
        raise exception 'no customer to convert to; link or create a customer first';
    end if;
    if not exists (
        select 1 from public.customers where id = v_customer and tenant_id = v_tenant
    ) then
        raise exception 'customer is not in your tenant';
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD') then
        raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
            using errcode = '42501';
    end if;
    if not app.mfa_satisfied() then
        raise exception 'multi-factor authentication required for this role' using errcode = '42501';
    end if;

    -- Terminal transition. The lead is preserved (never deleted) and linked to the customer;
    -- converted is recorded with the official closure reason converted_customer (12).
    update public.leads
    set lead_status_code = 'converted',
        customer_id = v_customer,
        closure_reason_code = 'converted_customer',
        closed_at = now(),
        updated_at = now()
    where id = p_lead_id;

    perform app.record_event(
        v_tenant, 'lead_converted', 'lead', p_lead_id, v_actor, 'won', 'converted', p_reason,
        jsonb_build_object('customer_id', v_customer)
    );

    return v_customer;
end;
$function$

;

