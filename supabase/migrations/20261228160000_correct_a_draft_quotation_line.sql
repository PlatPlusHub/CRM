-- Correcting a line of a draft quotation.
--
-- A line could be added to a draft and never changed or taken off, so a wrong price meant a new quotation, and a rejected
-- quotation reopened as a draft could not be repriced. app.guard_quotation_item_parent_editable (20261010140000) already
-- holds what a changed line must be: on a draft, on its own quotation, in its currency, at quantity times unit price. This
-- adds the act itself. The quotation's total follows from app.recompute_quotation_total, and a Hajj or Umrah price cap is
-- judged again by its own guard.
-- What the line said before is kept in the event: a quotation that was sent, rejected and reopened keeps what the customer saw.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'quotation_line_corrected', 'Quotation Line Corrected', 956, true, true);

-- Nobody signed in may delete from any table, and that stays. This takes off one line of a draft, for app.correct_quotation_item.
-- It runs past the row rules, so it asks the quotations' own rule itself: who may not open a quotation takes nothing off it.
create function app.drop_draft_quotation_line(p_quotation_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_QUOTATION');
    delete from public.quotation_items i using public.quotations q
     where i.id = p_quotation_item_id and i.tenant_id = v_tenant
       and q.id = i.quotation_id and q.tenant_id = v_tenant and q.quotation_status_code = 'draft'
       and ((select app.has_tenant_wide_read())
            or (select app.current_user_id()) = q.owner_user_id
            or (q.owner_branch_id in (select app.visible_branch_ids())
                and ((select app.has_permission('VIEW_BRANCH_DATA'))
                     or ((select app.has_permission('VIEW_DEPARTMENT_RECORDS'))
                         and q.owner_department_id in (select app.visible_department_ids())))));
    if not found then
        raise exception 'the line is not on a draft quotation in your tenant' using errcode = '42501';
    end if;
end;
$$;

create function app.correct_quotation_item(p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text default null)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_quotation uuid;
    v_status text;
    v_old public.quotation_items;
    v_description text := nullif(btrim(p_description), '');
    -- As the line stores them, so the comparison, the total and the event all speak of the same numbers.
    v_quantity numeric := round(p_quantity, 2);
    v_unit_price numeric := round(p_unit_price, 4);
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_QUOTATION');
    -- The quotation is locked first, as adding a line and sending it do, so a correction and a send follow each other.
    select q.id, q.quotation_status_code into v_quotation, v_status
      from public.quotations q
     where q.tenant_id = v_tenant
       and q.id = (select i.quotation_id from public.quotation_items i where i.id = p_quotation_item_id and i.tenant_id = v_tenant)
       for update;
    if found then
        select i.* into v_old from public.quotation_items i where i.id = p_quotation_item_id and i.quotation_id = v_quotation;
    end if;
    if v_old.id is null then
        raise exception 'the quotation line is not in your tenant' using errcode = '42501';
    end if;
    if v_status <> 'draft' then
        raise exception 'a line can only be corrected on a draft quotation (status: %)', v_status using errcode = '23514';
    end if;
    if p_quantity is null or p_quantity < 0 or p_quantity = 'NaN' or (p_quantity > 0 and (p_unit_price is null or p_unit_price < 0 or p_unit_price = 'NaN')) then
        raise exception 'a line needs a quantity, or zero to take it off, and a unit price of zero or more' using errcode = '23514';
    end if;

    if p_quantity > 0 and v_quantity = 0 then
        raise exception 'a quantity has at most two decimals' using errcode = '23514';
    end if;

    if v_quantity = 0 then
        perform app.drop_draft_quotation_line(p_quotation_item_id);
    elsif (v_quantity, v_unit_price, v_description) is not distinct from (v_old.quantity, v_old.unit_price, v_old.description) then
        return v_quotation;
    else
        update public.quotation_items
           set quantity = v_quantity, unit_price = v_unit_price, total_amount = v_quantity * v_unit_price, description = v_description
         where id = p_quotation_item_id;
    end if;
    perform app.record_event(v_tenant, 'quotation_line_corrected', 'quotation', v_quotation, app.current_user_id(), null, null, null,
        jsonb_build_object('line_id', v_old.id, 'service_type_code', v_old.service_type_code, 'currency_code', v_old.currency_code,
            'before', jsonb_build_object('quantity', v_old.quantity, 'unit_price', v_old.unit_price, 'description', v_old.description),
            'after', case when v_quantity > 0
                then jsonb_build_object('quantity', v_quantity, 'unit_price', v_unit_price, 'description', v_description) end), 'info');
    return v_quotation;
end;
$$;

comment on function app.correct_quotation_item(uuid, numeric, numeric, text) is
    'Changes the quantity, unit price and description of a line on a draft quotation, or takes the line off at quantity zero. Returns the quotation. The event keeps what the line said before.';

create function public.correct_quotation_item(p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text default null)
returns uuid
language sql
set search_path = ''
as $$ select app.correct_quotation_item(p_quotation_item_id, p_quantity, p_unit_price, p_description) $$;

revoke execute on function app.drop_draft_quotation_line(uuid), app.correct_quotation_item(uuid, numeric, numeric, text),
    public.correct_quotation_item(uuid, numeric, numeric, text) from public, anon;
grant execute on function app.drop_draft_quotation_line(uuid), app.correct_quotation_item(uuid, numeric, numeric, text),
    public.correct_quotation_item(uuid, numeric, numeric, text) to authenticated;
