-- =================================================================================================
-- An approval holds for the price that was reviewed
--
-- FOUND (read at 597fef5): a finance approval request named a booking item and no price. The review read
-- the item without holding it, so a price changed after the request, or while the reviewer was deciding,
-- was approved unseen: the decision said "approved" for an amount nobody had asked about.
--
-- WHAT CHANGES:
--   1. A finance request carries the selling amount, the cost and the currency of its item at the moment it
--      is made. The database takes them from the item; whatever a client sends is overwritten.
--   2. Approving compares them with the item, which is held for the decision. Any difference refuses the
--      approval (23514): nothing is approved, nothing is locked, no event is written. The guard is the row
--      trigger, so the RPC and a direct table update meet the same rule.
--   3. Asking again after a price change replaces the waiting request: it is cancelled, with its own event,
--      and the new one carries the new price. Asking again for the same price is refused as before.
--   4. The item, the type and the price of a request never change afterwards.
--   5. The cost stays private: nobody reads `requested_cost_amount` through the API. The selling amount and
--      the currency are what every reader of the request already sees on the item.
--   6. Whoever may ask for an item may withdraw the waiting request again, as ADR-0020 and SPEC-082 decided.
--      FOUND (executed at 597fef5): the withdrawal asked for CREATE_BOOKING_ITEM, but the item guard and the
--      request policy both asked for APPROVE_FINANCE as well, so only the owner and the CEO could do it.
--
-- WHY THE REPLACEMENT IS IN A DEFINER TRIGGER: a seller may ask but may not update a finance request
-- (scope_update needs APPROVE_FINANCE), and may not read the cost the comparison needs.
--
-- WHY THE WITHDRAWAL IS A DEFINER FUNCTION AND NOT A POLICY: a policy that let a seller update the request
-- would let the same statement rewrite its reason, its payload and who asked. The function closes the
-- request and changes nothing else.
--
-- NOT CHANGED: rejecting or cancelling a request made for an older price, the zero-price and free-service
-- rules, the smallest-profit rule, who may ask, approve or reject, every policy, and both RPC signatures. Writers without a session (migrations, seeds, maintenance) pass the decision guard as before.
-- A request made before this migration carries no price, so it can be rejected or replaced, not approved.
-- =================================================================================================

alter table public.approval_requests
    add column requested_selling_amount numeric(19, 4),
    add column requested_cost_amount numeric(19, 4),
    add column requested_currency_code text
        references public.currencies (code) on delete restrict on update no action,
    add constraint approval_requests_no_nan_check
        check (requested_selling_amount is distinct from 'NaN'::numeric
               and requested_cost_amount is distinct from 'NaN'::numeric),
    -- A price without its currency says nothing: the three are kept together or not at all.
    add constraint approval_requests_price_complete_check
        check ((requested_currency_code is null) = (requested_selling_amount is null)
               and (requested_currency_code is null) = (requested_cost_amount is null));

comment on column public.approval_requests.requested_selling_amount is
    'Finance requests only: the selling amount of the booking item when approval was asked. Set by the database.';
comment on column public.approval_requests.requested_cost_amount is
    'Finance requests only: the cost of the booking item when approval was asked. Set by the database; not readable through the API.';
comment on column public.approval_requests.requested_currency_code is
    'Finance requests only: the currency of the booking item when approval was asked. Set by the database.';

-- -------------------------------------------------------------------------------------------------
-- The cost is not readable: every other column keeps the read it had.
-- -------------------------------------------------------------------------------------------------
revoke select on public.approval_requests from authenticated;
grant select (
    id, tenant_id, approval_type_code, approval_status_code, requested_by, reviewed_by,
    related_entity_type, related_entity_id, booking_item_id, document_id, requested_at, reviewed_at,
    reason, rejection_reason, payload, requested_selling_amount, requested_currency_code
) on public.approval_requests to authenticated;

-- -------------------------------------------------------------------------------------------------
-- A finance request takes its price from the item, once
-- -------------------------------------------------------------------------------------------------
create function app.bind_finance_approval_price()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_item record;
    v_old record;
    v_actor uuid;
begin
    if tg_op = 'UPDATE' then
        if (select auth.uid()) is not null
           and (new.requested_selling_amount is distinct from old.requested_selling_amount
                or new.requested_cost_amount is distinct from old.requested_cost_amount
                or new.requested_currency_code is distinct from old.requested_currency_code
                or ('finance_execution_approval' in (old.approval_type_code, new.approval_type_code)
                    and (new.booking_item_id is distinct from old.booking_item_id
                         or new.approval_type_code is distinct from old.approval_type_code))) then
            raise exception 'the booking item, the type and the price of an approval request cannot be changed'
                using errcode = '23514';
        end if;
        return new;
    end if;

    new.requested_selling_amount := null;
    new.requested_cost_amount := null;
    new.requested_currency_code := null;

    -- Another company's row is left to the policies that refuse it: nothing of it is read or held here.
    if new.approval_type_code is distinct from 'finance_execution_approval'
       or new.booking_item_id is null
       or ((select auth.uid()) is not null
           and new.tenant_id is distinct from (select app.current_tenant_id())) then
        return new;
    end if;

    select bi.selling_amount, bi.cost_amount, bi.currency_code
      into v_item
    from public.booking_items bi
    where bi.id = new.booking_item_id and bi.tenant_id = new.tenant_id
    for update;
    if not found then
        return new;
    end if;

    new.requested_selling_amount := v_item.selling_amount;
    new.requested_cost_amount := v_item.cost_amount;
    new.requested_currency_code := v_item.currency_code;

    if new.approval_status_code is distinct from 'pending' then
        return new;
    end if;

    select u.id into v_actor
    from public.users u
    where u.auth_user_id = (select auth.uid()) and u.tenant_id = new.tenant_id;

    -- A request waiting for another price (or made before prices were kept) gives way to this one.
    for v_old in
        update public.approval_requests ar
        set approval_status_code = 'cancelled',
            reviewed_by = v_actor,
            reviewed_at = now()
        where ar.booking_item_id = new.booking_item_id
          and ar.tenant_id = new.tenant_id
          and ar.approval_type_code = 'finance_execution_approval'
          and ar.approval_status_code = 'pending'
          and (ar.requested_selling_amount is distinct from v_item.selling_amount
               or ar.requested_cost_amount is distinct from v_item.cost_amount
               or ar.requested_currency_code is distinct from v_item.currency_code)
        returning ar.id
    loop
        perform app.record_event(
            new.tenant_id, 'finance_approval_cancelled', 'booking_item', new.booking_item_id, v_actor,
            'pending', 'cancelled', null,
            jsonb_build_object('approval_request_id', v_old.id,
                               'approval_type_code', 'finance_execution_approval',
                               'price_changed', true),
            'warning'
        );
    end loop;

    return new;
end;
$$;

revoke execute on function app.bind_finance_approval_price() from public;

-- Triggers fire in name order: this one runs before every other guard of the table, and a refusal by any
-- of them undoes the replacement with the rest of the statement.
create trigger approval_requests_bind_price
    before insert or update on public.approval_requests
    for each row execute function app.bind_finance_approval_price();

-- -------------------------------------------------------------------------------------------------
-- Approving compares the price with the item, which is held for the decision
-- -------------------------------------------------------------------------------------------------
create or replace function app.guard_approval_request_decision()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
    v_parent record;
begin
    if (select auth.uid()) is null then
        return new;
    end if;
    if new.approval_status_code is not distinct from old.approval_status_code then
        return new;
    end if;
    if old.approval_status_code <> 'pending'
       or new.approval_status_code not in ('approved', 'rejected', 'cancelled') then
        raise exception
            '% -> % is not a permitted transition for approval_requests: a decided request is final',
            old.approval_status_code, coalesce(new.approval_status_code, '(null)')
            using errcode = '23514';
    end if;
    if new.approval_status_code = 'approved' and new.booking_item_id is not null then
        select bi.is_archived as item_archived, bi.base_status_code,
               bi.selling_amount, bi.cost_amount, bi.currency_code,
               b.is_archived as booking_archived, b.booking_status_code
          into v_parent
        from public.booking_items bi
        join public.bookings b on b.id = bi.booking_id
        where bi.id = new.booking_item_id
        for update of bi;
        if v_parent.item_archived
           or v_parent.base_status_code in ('cancelled', 'no_show')
           or v_parent.booking_archived
           or v_parent.booking_status_code in ('completed', 'cancelled') then
            raise exception 'cannot approve a request for a terminal/archived booking item or booking'
                using errcode = '23514';
        end if;
        if new.approval_type_code = 'finance_execution_approval'
           and (v_parent.selling_amount is distinct from new.requested_selling_amount
                or v_parent.cost_amount is distinct from new.requested_cost_amount
                or v_parent.currency_code is distinct from new.requested_currency_code) then
            raise exception 'the price has changed since this approval was requested: ask for approval again'
                using errcode = '23514';
        end if;
    end if;
    return new;
end;
$$;

-- -------------------------------------------------------------------------------------------------
-- Asking: the item is held, and a changed price asks again
-- -------------------------------------------------------------------------------------------------
create or replace function app.request_finance_approval(
    p_booking_item_id uuid,
    p_reason text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_item record;
    v_prev_status text;
    v_request_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    -- Load the item joined to its booking, in-tenant, and hold the item: its price cannot change
    -- between this read and the request that carries it.
    select bi.id,
           bi.base_status_code,
           bi.is_archived           as item_archived,
           bi.finance_approval_status_code,
           b.booking_status_code,
           b.is_archived            as booking_archived
      into v_item
    from public.booking_items bi
    join public.bookings b on b.id = bi.booking_id
    where bi.id = p_booking_item_id and bi.tenant_id = v_tenant
    for update of bi;
    if not found then
        raise exception 'booking item is not in your tenant';
    end if;

    -- Cannot request approval on a terminal/archived item or booking.
    if v_item.item_archived or v_item.base_status_code in ('cancelled', 'no_show') then
        raise exception 'cannot request finance approval on a cancelled/no_show/archived booking item';
    end if;
    if v_item.booking_archived or v_item.booking_status_code in ('completed', 'cancelled') then
        raise exception 'cannot request finance approval on a completed/cancelled/archived booking';
    end if;

    perform app.authorize('CREATE_BOOKING_ITEM');

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    -- One open request at a time for one price. approval_requests_bind_price replaces a waiting request
    -- made for another price; one made for this same price stays, and the one-pending index refuses this.
    begin
        insert into public.approval_requests (
            tenant_id, approval_type_code, approval_status_code,
            requested_by, related_entity_type, related_entity_id,
            booking_item_id, requested_at, reason
        ) values (
            v_tenant, 'finance_execution_approval', 'pending',
            v_actor, 'booking_item', p_booking_item_id,
            p_booking_item_id, now(), p_reason
        ) returning id into v_request_id;
    exception when unique_violation then
        raise exception 'a finance approval request is already pending for this booking item';
    end;

    v_prev_status := v_item.finance_approval_status_code;

    update public.booking_items
    set finance_approval_required = true,
        finance_approval_status_code = 'pending',
        updated_at = now()
    where id = p_booking_item_id;

    perform app.record_event(
        v_tenant, 'finance_approval_requested', 'booking_item', p_booking_item_id, v_actor,
        v_prev_status, 'pending', p_reason,
        jsonb_build_object('approval_request_id', v_request_id,
                           'approval_type_code', 'finance_execution_approval'),
        'info'
    );

    return v_request_id;
end;
$$;

-- -------------------------------------------------------------------------------------------------
-- Withdrawing: whoever may ask for the item closes its waiting request, and only closes it (ADR-0020)
-- -------------------------------------------------------------------------------------------------
create function app.close_withdrawn_finance_request(p_approval_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform app.authorize('CREATE_BOOKING_ITEM');

    update public.approval_requests ar
    set approval_status_code = 'cancelled',
        reviewed_by = app.current_user_id(),
        reviewed_at = now()
    from public.booking_items bi
    where ar.id = p_approval_request_id
      and ar.tenant_id = app.current_tenant_id()
      and ar.approval_type_code = 'finance_execution_approval'
      and ar.approval_status_code = 'pending'
      and bi.id = ar.booking_item_id
      and bi.tenant_id = ar.tenant_id
      and (app.is_my_booking_item(bi.owner_user_id, bi.sales_owner_user_id, bi.operational_owner_user_id)
           or app.has_tenant_wide_read());
    if not found then
        raise exception
            'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)'
            using errcode = 'insufficient_privilege';
    end if;
end;
$$;

comment on function app.close_withdrawn_finance_request(uuid) is
    'Closes one waiting finance approval request for a caller who may ask for its item. Used by '
    'app.review_finance_approval; it changes the status, the reviewer and the time, and nothing else.';

revoke execute on function app.close_withdrawn_finance_request(uuid) from public;
grant execute on function app.close_withdrawn_finance_request(uuid) to authenticated;

-- The item follows its request. The one change below: `pending` to `cancelled` needs the asking authority
-- instead of APPROVE_FINANCE when no request waits any more, so a direct update cannot leave a request
-- waiting for an item that says it was withdrawn.
create or replace function app.guard_booking_item_financials()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
    v_scoped boolean;
begin
    if (select auth.uid()) is null then
        return new;
    end if;

    -- BOOK-5 (202607061500): on UPDATE this reads the PRE-image, and that is the whole repair.
    -- It used to read `new` on both paths, so the statement being judged supplied the answer to the
    -- question: `set owner_user_id = <me>, cost_amount = 555` made `v_scoped` true and the canon-28
    -- scope evaporated. REPRODUCED as an `employee` who holds ENTER_COST and was NOT assigned the
    -- item: the plain cost update was refused, the same update carrying an ownership grab took, and
    -- the ground-truth read as postgres showed 100 -> 555 with ownership seized. That is PAX-3's
    -- draft-1 defect exactly ("the attacker supplies the value it compares"), one table over.
    -- On INSERT there is no pre-image and none is wanted: the creator naming themselves is the
    -- normal act, and it already costs CREATE_BOOKING_ITEM at the table door.
    if tg_op = 'UPDATE' then
        v_scoped := app.is_my_booking_item(old.owner_user_id, old.sales_owner_user_id,
                                           old.operational_owner_user_id)
                    or app.has_tenant_wide_read();
    else
        v_scoped := app.is_my_booking_item(new.owner_user_id, new.sales_owner_user_id,
                                           new.operational_owner_user_id)
                    or app.has_tenant_wide_read();
    end if;

    if tg_op = 'INSERT' then
        if coalesce(new.cost_amount, 0) <> 0 then
            perform app.authorize('ENTER_COST');
            if not v_scoped then
                raise exception 'ENTER_COST is scoped to items assigned to you (canon 28: assigned)'
                    using errcode = 'insufficient_privilege';
            end if;
        end if;
        -- SPEC-155: `commission_rate` removed from this condition. It is system-derived, so there is
        -- no caller value to authorize -- and leaving it here would demand ENTER_SELLING_PRICE for
        -- every bare item, since the derive trigger now sets it on every INSERT.
        if coalesce(new.selling_amount, 0) <> 0 then
            perform app.authorize('ENTER_SELLING_PRICE');
            if not v_scoped then
                raise exception 'ENTER_SELLING_PRICE is scoped to items assigned to you (canon 28: assigned)'
                    using errcode = 'insufficient_privilege';
            end if;
        end if;
        if new.cost_locked_at is not null then
            perform app.authorize('APPROVE_FINANCE');
        end if;
        -- FIN-2: an item may be BORN carrying a request. That is the salesperson opening one, not
        -- finance granting one, so it costs the salesperson's permission and their scope. Any other
        -- starting value is a decision recorded at insert time, which only finance may do.
        if new.finance_approval_status_code is not null then
            if new.finance_approval_status_code = 'pending' then
                perform app.authorize('CREATE_BOOKING_ITEM');
                if not v_scoped then
                    raise exception
                        'a finance approval request is scoped to items assigned to you (canon 28: assigned)'
                        using errcode = 'insufficient_privilege';
                end if;
            else
                perform app.authorize('APPROVE_FINANCE');
            end if;
        end if;
        return new;
    end if;

    -- BOOK-7 (202607061500): a currency change is a change to the MONEY. SUP-4a and CA-2 already
    -- settled that the amount and its currency are one value (canon 30's money standard), so
    -- reinterpreting EGP 100 as USD 100 costs exactly what rewriting the 100 costs -- no more, and
    -- no new permission invented. Only the disjunct is added; the lock and scope logic below is
    -- untouched. REPRODUCED: a finance_manager holding no ENTER_COST changed EGP -> USD on a priced
    -- item and it took.
    --
    -- `coalesce(...) <> 0`, NOT `is not null`, and the draft that used the latter was caught by
    -- re-running the probe: both money columns are NOT NULL DEFAULT 0, so `is not null` is a
    -- tautology and would have charged ENTER_COST for the currency of a bare zero-priced item. The
    -- form used here is the one the INSERT arm above already uses.
    if new.cost_amount is distinct from old.cost_amount
       or (new.currency_code is distinct from old.currency_code
           and coalesce(old.cost_amount, 0) <> 0) then
        if old.cost_locked_at is not null then
            perform app.authorize('EDIT_LOCKED_COST');
        else
            perform app.authorize('ENTER_COST');
            if not v_scoped then
                raise exception 'ENTER_COST is scoped to items assigned to you (canon 28: assigned)'
                    using errcode = 'insufficient_privilege';
            end if;
        end if;
    end if;

    -- SPEC-155: commission_rate dropped here too; the derive trigger guarantees new = old.
    -- BOOK-7's second half, same reasoning as the cost disjunct above.
    if new.selling_amount is distinct from old.selling_amount
       or (new.currency_code is distinct from old.currency_code
           and coalesce(old.selling_amount, 0) <> 0) then
        perform app.authorize('ENTER_SELLING_PRICE');
        if not v_scoped then
            raise exception 'ENTER_SELLING_PRICE is scoped to items assigned to you (canon 28: assigned)'
                using errcode = 'insufficient_privilege';
        end if;
    end if;

    -- Locking a cost is, and stays, an approver-only act. It is not a request anybody can raise.
    if new.cost_locked_at is distinct from old.cost_locked_at then
        perform app.authorize('APPROVE_FINANCE');
    end if;

    -- FIN-2, the heart of it. REQUESTING is not APPROVING.
    if new.finance_approval_status_code is distinct from old.finance_approval_status_code then
        if new.finance_approval_status_code = 'pending'
           or (old.finance_approval_status_code = 'pending'
               and new.finance_approval_status_code = 'cancelled'
               and not app.has_permission('APPROVE_FINANCE')
               and not exists (
                   select 1 from public.approval_requests ar
                   where ar.booking_item_id = new.id
                     and ar.approval_type_code = 'finance_execution_approval'
                     and ar.approval_status_code = 'pending')) then
            perform app.authorize('CREATE_BOOKING_ITEM');
            if not v_scoped then
                raise exception
                    'a finance approval request is scoped to items assigned to you (canon 28: assigned)'
                    using errcode = 'insufficient_privilege';
            end if;
        else
            perform app.authorize('APPROVE_FINANCE');
        end if;
    end if;

    -- BOOK-6 (202607061500): `finance_approval_required` is the flag `advance_booking_item` reads to
    -- BLOCK execution, and it had no writer of any kind on this door -- REPRODUCED: cleared to false
    -- by an actor holding no booking-item permission, which removes the gate entirely.
    --
    -- The authority is READ OUT OF THE RPC SURFACE, not invented (SEC-1b's rule). Measured across
    -- every function that touches this column: `create_booking_item` sets it at birth,
    -- `request_finance_approval` RAISES it under CREATE_BOOKING_ITEM, `advance_booking_item` only
    -- READS it -- and NOTHING lowers it. So raising it is priced at what the RPC charges, and
    -- LOWERING it is refused, because refusing a transition no governed path produces is what this
    -- codebase already does everywhere (BOOK-1, ADMIN-1, FIN-8, QUO-1) and is the conservative
    -- direction: it removes a reach, it never grants one.
    --
    -- This deliberately does NOT decide whether a finance requirement may EVER be withdrawn. That is
    -- a business question, and the answer to it is an RPC someone asks for -- not a silent hole in a
    -- table door. Recorded as BOOK-8.
    -- BOOK-8 (2026-09-09, owner decision). BOOK-6's refusal above this line used to be
    -- unconditional -- "no governed path lowers it" -- and said in its own comment that whether a
    -- requirement may EVER be withdrawn was a business question awaiting an RPC. The owner answered
    -- it: withdrawal is permitted, but only as an explicit, attributed, privileged act.
    --
    -- RAISING is unchanged and still costs CREATE_BOOKING_ITEM. LOWERING now requires ALL of:
    --   * WITHDRAW_FINANCE_APPROVAL -- NOT CREATE_BOOKING_ITEM, which is what raised it;
    --   * a FRESH reason on the same row -- `is distinct from old` matters, or the reason from a
    --     previous withdrawal would silently satisfy the next one;
    --   * the approval not already granted, and the cost not already locked -- past either of those
    --     the history stands and a reversal is a new action, not a withdrawal.
    -- The actor and instant are server-stamped here, so neither door can forge attribution and both
    -- record identical evidence. A BARE lowering is still refused, exactly as BOOK-6 left it.
    if tg_op = 'UPDATE'
       and new.finance_approval_required is distinct from old.finance_approval_required then
        if new.finance_approval_required then
            perform app.authorize('CREATE_BOOKING_ITEM');
        else
            perform app.authorize('WITHDRAW_FINANCE_APPROVAL');

            if old.finance_approval_status_code = 'approved' then
                raise exception
                    'the finance approval was already granted: withdrawing the requirement now would rewrite that decision'
                    using errcode = 'check_violation';
            end if;
            if old.cost_locked_at is not null then
                raise exception
                    'the cost is locked: execution has crossed the financial gate, so a reversal is a new auditable action rather than a withdrawal'
                    using errcode = 'check_violation';
            end if;
            if new.finance_approval_withdrawal_reason is null
               or btrim(new.finance_approval_withdrawal_reason) = ''
               or new.finance_approval_withdrawal_reason is not distinct from old.finance_approval_withdrawal_reason then
                raise exception
                    'withdrawing a finance approval requirement requires its own reason'
                    using errcode = 'check_violation';
            end if;

            new.finance_approval_withdrawn_at := now();
            new.finance_approval_withdrawn_by := (select app.current_user_id());
        end if;
    elsif tg_op = 'UPDATE'
          and (new.finance_approval_withdrawal_reason is distinct from old.finance_approval_withdrawal_reason
               or new.finance_approval_withdrawn_at is distinct from old.finance_approval_withdrawn_at
               or new.finance_approval_withdrawn_by is distinct from old.finance_approval_withdrawn_by) then
        -- The evidence of a withdrawal is not editable on its own: the reason a financial gate was
        -- removed cannot be rewritten afterwards, and attribution cannot be forged.
        raise exception 'finance approval withdrawal evidence is not editable on its own'
            using errcode = 'check_violation';
    end if;

    return new;
end
$function$;

-- -------------------------------------------------------------------------------------------------
-- Reviewing: the item is held before it is read, and a decision that misses it is refused
-- -------------------------------------------------------------------------------------------------
create or replace function app.review_finance_approval(
    p_approval_request_id uuid,
    p_decision text,
    p_reason text default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_ar record;
    v_event text;
    v_severity text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    if p_decision not in ('approved', 'rejected', 'cancelled') then
        raise exception 'decision must be approved, rejected, or cancelled (got %)', p_decision;
    end if;

    -- Hold the item before reading it: an edit of its price finishes first or waits for this decision.
    perform 1
    from public.booking_items bi
    where bi.id = (select ar.booking_item_id from public.approval_requests ar
                   where ar.id = p_approval_request_id and ar.tenant_id = v_tenant)
    for update;

    select ar.id,
           ar.approval_type_code,
           ar.approval_status_code,
           ar.booking_item_id,
           bi.base_status_code,
           bi.is_archived        as item_archived,
           b.booking_status_code,
           b.is_archived         as booking_archived
      into v_ar
    from public.approval_requests ar
    join public.booking_items bi on bi.id = ar.booking_item_id
    join public.bookings b on b.id = bi.booking_id
    where ar.id = p_approval_request_id and ar.tenant_id = v_tenant;
    if not found then
        raise exception 'finance approval request is not in your tenant';
    end if;

    if v_ar.approval_type_code <> 'finance_execution_approval' then
        raise exception 'this RPC only reviews finance_execution_approval requests';
    end if;
    if v_ar.approval_status_code <> 'pending' then
        raise exception 'only a pending finance approval can be reviewed (is %)', v_ar.approval_status_code;
    end if;

    -- Cannot OPEN the execution gate for a terminal/archived item or booking; rejecting or withdrawing
    -- a stale request is always allowed.
    if p_decision = 'approved'
       and (v_ar.item_archived
            or v_ar.base_status_code in ('cancelled', 'no_show')
            or v_ar.booking_archived
            or v_ar.booking_status_code in ('completed', 'cancelled')) then
        raise exception 'cannot approve finance for a terminal/archived booking item or booking';
    end if;

    -- Per-decision authority (ADR-0020): finance reviews approve/reject; requester withdraws (cancel).
    if p_decision in ('approved', 'rejected') then
        perform app.authorize('APPROVE_FINANCE');
    else
        perform app.authorize('CREATE_BOOKING_ITEM');
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    v_event := case p_decision
        when 'approved'  then 'finance_approval_approved'
        when 'rejected'  then 'finance_approval_rejected'
        when 'cancelled' then 'finance_approval_cancelled'
    end;
    v_severity := case p_decision when 'approved' then 'critical' else 'warning' end;

    if p_decision = 'cancelled' then
        perform app.close_withdrawn_finance_request(p_approval_request_id);
    else
        update public.approval_requests
        set approval_status_code = p_decision,
            reviewed_by = v_actor,
            reviewed_at = now(),
            rejection_reason = case when p_decision = 'rejected' then p_reason else rejection_reason end
        where id = p_approval_request_id;
    end if;

    update public.booking_items
    set finance_approval_status_code = p_decision,
        cost_locked_at = case when p_decision = 'approved' then now() else cost_locked_at end,
        updated_at = now()
    where id = v_ar.booking_item_id;
    if not found then
        raise exception 'the booking item of this request cannot be updated by you';
    end if;

    perform app.record_event(
        v_tenant, v_event, 'booking_item', v_ar.booking_item_id, v_actor,
        'pending', p_decision, p_reason,
        jsonb_build_object('approval_request_id', v_ar.id,
                           'approval_type_code', 'finance_execution_approval'),
        v_severity
    );

    return p_decision;
end;
$$;
