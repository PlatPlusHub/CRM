-- A finance holder cancels a booking item and records, in one action, what the customer gets back and what the
-- supplier gives back; anyone who can see the booking reads the settlement, so the agency's fee or loss is visible.
--
-- FOUND (local stack at 58a54f4, F1 item 19 in the Batch 6 plan): refunds already carry both directions
-- (`customer_refund`, `supplier_refund`), a booking item link and their own lifecycle (`app.advance_refund`), and
-- `app.advance_booking_item` already cancels an item with its reason. But only `app.record_refund` writes refunds,
-- and only customer refunds without the item: no action wrote a supplier refund at all, nothing tied the two sides
-- of one cancellation together, and no read showed the supplier penalty or what the agency kept or lost.
--
-- THE SHAPE.
--   * `app.cancel_with_supplier_penalty(p_booking_item_id, p_customer_refund, p_supplier_refund,
--     p_cancellation_reason_code, p_refund_reason_code, p_reason)`: SECURITY INVOKER, so RLS and the keys decide
--     as they do for each part. It asks RECORD_REFUND (and its MFA) first. The item must be live and visible.
--     The amounts are zero or more; the customer refund is at most the item's selling price, the supplier refund
--     at most its cost (read through `app.item_financials`, so a caller who may not see the cost cannot record a
--     supplier refund), and a supplier refund needs the item's supplier. An item already settled (a refund linked
--     to it that is not rejected or cancelled) is refused. An item that is not yet cancelled or no-show is
--     cancelled through `app.advance_booking_item`, which keeps its own key (UPDATE_BOOKING_ITEM_STATUS), its
--     transitions and its reason catalog: the owner or CEO does it all in one step; a finance manager, who does
--     not change item status, settles an item operations already cancelled. Each amount above zero becomes one
--     `requested` refund in the item's currency, linked to the booking and the item, which then follows the
--     normal refund lifecycle. It returns the number of refunds written (0 to 2).
--   * The supplier penalty is derived, never stored: cost minus the supplier refund.
--   * `app.cancellation_settlement(p_booking_id)`: SECURITY INVOKER, one row per cancelled or no-show item that is
--     not archived: selling, cost, customer refund, supplier refund (refunds not rejected or cancelled), supplier
--     penalty and agency result = (selling - customer refund) - (cost - supplier refund); above zero is a fee
--     kept, below zero a loss. Cost, penalty and result are null for a caller who may not see the cost.
--   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
--
-- NOT CHANGED: refunds, booking items, their triggers, keys and every refusal; the balance functions and the
-- account statement (a gap recorded in the decisions inbox on 2026-12-20: they still treat a cancelled item's
-- cost as nothing owed, so the agreed penalty shows only in this settlement).

-- ---------------------------------------------------------------------------------------------------
-- A. Cancel and settle
-- ---------------------------------------------------------------------------------------------------
create or replace function app.cancel_with_supplier_penalty(
    p_booking_item_id uuid,
    p_customer_refund numeric,
    p_supplier_refund numeric,
    p_cancellation_reason_code text default null,
    p_refund_reason_code text default 'customer_cancelled',
    p_reason text default null
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_item record;
    v_cost numeric;
    v_cost_ok boolean;
    v_written integer := 0;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('RECORD_REFUND');

    if p_customer_refund is null or p_supplier_refund is null
       or p_customer_refund < 0 or p_supplier_refund < 0
       or p_customer_refund = 'NaN'::numeric or p_supplier_refund = 'NaN'::numeric then
        raise exception 'refund amounts must be zero or more' using errcode = '22023';
    end if;
    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'refund_reason_code' and code = p_refund_reason_code
    ) then
        raise exception 'unknown refund_reason: %', p_refund_reason_code using errcode = '22023';
    end if;

    -- The item as the caller sees it (RLS), live, with its booking's customer.
    select bi.id, bi.booking_id, bi.supplier_id, bi.currency_code, bi.selling_amount, bi.base_status_code,
           b.customer_id
      into v_item
    from public.booking_items bi
    join public.bookings b on b.id = bi.booking_id
    where bi.id = p_booking_item_id and bi.tenant_id = v_tenant and bi.is_archived = false;
    if not found then
        raise exception 'booking item is not in your tenant or is archived' using errcode = 'P0001';
    end if;

    select f.cost_amount, f.permitted into v_cost, v_cost_ok
    from app.item_financials(p_booking_item_id) f;

    if p_customer_refund > coalesce(v_item.selling_amount, 0) then
        raise exception 'customer refund % is more than the selling price %', p_customer_refund,
            coalesce(v_item.selling_amount, 0) using errcode = '22023';
    end if;
    if p_supplier_refund > 0 then
        if v_item.supplier_id is null then
            raise exception 'a supplier refund needs the item''s supplier' using errcode = '22023';
        end if;
        if not coalesce(v_cost_ok, false) then
            raise exception 'a supplier refund needs a caller who may see the item cost' using errcode = '42501';
        end if;
        if p_supplier_refund > v_cost then
            raise exception 'supplier refund % is more than the cost %', p_supplier_refund, v_cost
                using errcode = '22023';
        end if;
    end if;

    -- One settlement per item.
    perform pg_advisory_xact_lock(hashtextextended('settlement:' || p_booking_item_id::text, 0));
    perform 1 from public.refunds r
    where r.tenant_id = v_tenant and r.booking_item_id = p_booking_item_id
      and r.refund_status_code not in ('rejected', 'cancelled');
    if found then
        raise exception 'booking item is already settled; reject or cancel its refunds first' using errcode = 'P0001';
    end if;

    if v_item.base_status_code not in ('cancelled', 'no_show') then
        perform app.advance_booking_item(p_booking_item_id, 'cancelled', p_reason, null, p_cancellation_reason_code);
    end if;

    select u.id into v_actor
    from public.users u
    where u.auth_user_id = (select auth.uid()) and u.tenant_id = v_tenant;

    if p_customer_refund > 0 then
        insert into public.refunds (
            tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id,
            refund_reason_code, currency_code, amount, refund_status_code, requested_at, created_by
        ) values (
            v_tenant, 'customer_refund', v_item.customer_id, v_item.booking_id, p_booking_item_id,
            p_refund_reason_code, v_item.currency_code, p_customer_refund, 'requested', now(), v_actor
        );
        v_written := v_written + 1;
    end if;
    if p_supplier_refund > 0 then
        insert into public.refunds (
            tenant_id, payment_direction_code, supplier_id, booking_id, booking_item_id,
            refund_reason_code, currency_code, amount, refund_status_code, requested_at, created_by
        ) values (
            v_tenant, 'supplier_refund', v_item.supplier_id, v_item.booking_id, p_booking_item_id,
            p_refund_reason_code, v_item.currency_code, p_supplier_refund, 'requested', now(), v_actor
        );
        v_written := v_written + 1;
    end if;

    return v_written;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- B. Read the settlement
-- ---------------------------------------------------------------------------------------------------
create or replace function app.cancellation_settlement(p_booking_id uuid)
returns table(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric,
              cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric,
              agency_result numeric)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;

    return query
    select bi.id, bi.base_status_code, bi.currency_code, coalesce(bi.selling_amount, 0), f.cost_amount,
           r.cust, r.supp,
           f.cost_amount - r.supp,
           (coalesce(bi.selling_amount, 0) - r.cust) - (f.cost_amount - r.supp)
    from public.booking_items bi
    cross join lateral (
        select x.cost_amount from app.item_financials(bi.id) x
    ) f
    cross join lateral (
        select coalesce(sum(rf.amount) filter (where rf.payment_direction_code = 'customer_refund'), 0) as cust,
               coalesce(sum(rf.amount) filter (where rf.payment_direction_code = 'supplier_refund'), 0) as supp
        from public.refunds rf
        where rf.tenant_id = v_tenant and rf.booking_item_id = bi.id
          and rf.refund_status_code not in ('rejected', 'cancelled')
    ) r
    where bi.tenant_id = v_tenant and bi.booking_id = p_booking_id
      and bi.is_archived = false and bi.base_status_code in ('cancelled', 'no_show')
    order by bi.created_at, bi.id;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- C. Public wrappers and grants
-- ---------------------------------------------------------------------------------------------------
create or replace function public.cancel_with_supplier_penalty(
    p_booking_item_id uuid,
    p_customer_refund numeric,
    p_supplier_refund numeric,
    p_cancellation_reason_code text default null,
    p_refund_reason_code text default 'customer_cancelled',
    p_reason text default null
)
returns integer
language sql
set search_path = ''
as $$ select app.cancel_with_supplier_penalty(p_booking_item_id => p_booking_item_id,
    p_customer_refund => p_customer_refund, p_supplier_refund => p_supplier_refund,
    p_cancellation_reason_code => p_cancellation_reason_code, p_refund_reason_code => p_refund_reason_code,
    p_reason => p_reason); $$;

create or replace function public.cancellation_settlement(p_booking_id uuid)
returns table(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric,
              cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric,
              agency_result numeric)
language sql
stable
set search_path = ''
as $$ select * from app.cancellation_settlement(p_booking_id => p_booking_id); $$;

revoke execute on function app.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) from public, anon;
revoke execute on function app.cancellation_settlement(uuid) from public, anon;
revoke execute on function public.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) from public, anon, authenticated;
revoke execute on function public.cancellation_settlement(uuid) from public, anon, authenticated;
grant execute on function app.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) to authenticated;
grant execute on function app.cancellation_settlement(uuid) to authenticated;
grant execute on function public.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) to authenticated;
grant execute on function public.cancellation_settlement(uuid) to authenticated;
