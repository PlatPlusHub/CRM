-- A booked service's cost and supplier leave a line in its history.
--
-- WHY. Canon 27 names three events for this: booking_item_cost_entered, booking_item_supplier_assigned and
-- booking_item_locked_cost_edited. All three were registered and labelled, and nothing emitted them, because
-- no screen could change either value (SPEC-153 left them reserved for the cost-entry workflow). That workflow
-- now exists: a quotation's services enter a booking with cost 0 and no supplier (20261227140000) and are
-- filled in afterwards. A direct change of the cost left no record of any kind.
--
-- WHAT IT RECORDS. Who changed it and when, on the item. For the supplier, the one before and the one after.
-- A supplier taken away is recorded under the same code with an empty supplier_id: canon 27 has no other code.
--
-- WHAT IT DOES NOT RECORD: the amounts. Every member who may see the item may read its events, payload
-- included, while the cost needs VIEW_FINANCIAL_DOCUMENTS (canon 14). An amount here would be a way round that.
-- Canon 27 also asks for the previous cost, the new cost and a reason when a LOCKED cost is edited; that needs
-- a store ordinary staff cannot read and comes with the locked-cost form.
--
-- WHY AFTER UPDATE ONLY. Creation has its own event.
--
-- AUTHORITY. booking_items_guard_financials decides who may change the cost, before this runs. The supplier had no such
-- guard: whoever could add a service could also move it to another supplier, though canon 28 gives that choice to
-- ASSIGN_SUPPLIER. The first screen that changes it arrives with this step, so the table now asks for that permission.
create or replace function app.record_booking_item_cost_and_supplier_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
    -- The same test booking_items_guard_financials uses: a currency change re-prices a non-zero cost.
    if new.cost_amount is distinct from old.cost_amount
       or (new.currency_code is distinct from old.currency_code and coalesce(old.cost_amount, 0) <> 0) then
        if old.cost_locked_at is null then
            perform app.record_event(new.tenant_id, 'booking_item_cost_entered', 'booking_item', new.id);
        else
            perform app.record_event(new.tenant_id, 'booking_item_locked_cost_edited', 'booking_item', new.id,
                p_severity_code => 'critical');
        end if;
    end if;

    if new.supplier_id is distinct from old.supplier_id then
        perform app.record_event(new.tenant_id, 'booking_item_supplier_assigned', 'booking_item', new.id,
            p_payload => jsonb_build_object('previous_supplier_id', old.supplier_id, 'supplier_id', new.supplier_id));
    end if;
    return null;
end
$fn$;

comment on function app.record_booking_item_cost_and_supplier_event() is
'Records canon 27''s booking_item_cost_entered, booking_item_locked_cost_edited and booking_item_supplier_assigned when a booked service''s cost or supplier changes. No amount is recorded: events are readable by every member who may see the item, the cost is not.';

revoke all on function app.record_booking_item_cost_and_supplier_event() from public, anon, authenticated;

create trigger booking_items_record_cost_and_supplier
    after update on public.booking_items
    for each row execute function app.record_booking_item_cost_and_supplier_event();

create function app.guard_booking_item_supplier()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- A change made by the system itself has no signed-in person to ask, as in guard_booking_item_financials.
    if (select auth.uid()) is not null then
        perform app.authorize('ASSIGN_SUPPLIER');
    end if;
    return new;
end;
$$;

revoke all on function app.guard_booking_item_supplier() from public, anon, authenticated;

create trigger booking_items_guard_supplier
    before update of supplier_id on public.booking_items
    for each row when (new.supplier_id is distinct from old.supplier_id)
    execute function app.guard_booking_item_supplier();
