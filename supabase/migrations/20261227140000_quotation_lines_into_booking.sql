-- V1 step 3, part 1: the services of an accepted quotation come into its booking.
--
-- Before this, a booking opened from an accepted quotation kept a link to the quotation and received none
-- of its lines, so staff typed every service again (measured: quotation 2 lines, booking 0).
--
-- 1. `booking_items.quotation_item_id` names the quotation line an item came from. Null for an item typed by
--    hand. The description and the quantity stay on the quotation line and are read through the link.
-- 2. `app.add_quotation_lines_to_booking(booking)` makes one draft item per line that is not in the booking
--    yet, at the line's own total and currency, cost 0. It returns how many it added: a second press adds 0.
--    Every item goes through `app.create_booking_item`, so each existing rule still decides, and one refused
--    line refuses the whole press.
--    A booking that already holds services typed by hand is not filled blindly: they may be the same hotel. The caller
--    then names the lines to bring, and the press without names is refused.
--    The booking shows them in the quotation's own order: see the two defaults below.
-- 3. A guard holds the table door to the same rule: a link names a line of the booking's own accepted quotation, on an
--    open item with that line's service, currency and total, and once set it does not change. It reads as the person
--    who writes, so a quotation that person may not open answers like a line that does not exist.
--
-- One line is one item, whatever its quantity: the quotation states one total for the line, and several
-- travellers attach to one item.
--
-- Forward only: a new nullable column, a new unique key on (tenant_id, id), a new function and a new guard.
-- No existing row changes.

alter table public.quotation_items
  add constraint quotation_items_tenant_id_id_key unique (tenant_id, id);

alter table public.booking_items
  add column quotation_item_id uuid,
  add constraint booking_items_quotation_item_id_fkey
    foreign key (tenant_id, quotation_item_id)
    references public.quotation_items (tenant_id, id) on delete restrict,
  add constraint booking_items_one_item_per_quotation_line
    unique (tenant_id, quotation_item_id, booking_id);

-- Screens and functions list these lines by created_at. now() is one moment for a whole transaction, so lines
-- added together tied and came out in the order of their random ids; the clock moves on between two lines.
alter table public.quotation_items alter column created_at set default clock_timestamp();
alter table public.booking_items alter column created_at set default clock_timestamp();

comment on column public.booking_items.quotation_item_id is
  'The quotation line this item came from; null when staff typed it. Set once, by add_quotation_lines_to_booking.';

-- Staff read booking_items column by column (the cost is hidden), so a new column is readable only once granted.
grant select (quotation_item_id) on public.booking_items to authenticated;

create function app.guard_booking_item_quotation_line()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
    if tg_op = 'UPDATE' then
        if old.quotation_item_id is not null
           and (new.quotation_item_id is distinct from old.quotation_item_id
                or new.booking_id is distinct from old.booking_id) then
            raise exception using errcode = '23514',
                message = 'a booking item keeps the quotation line it came from';
        end if;
        if new.quotation_item_id is not distinct from old.quotation_item_id then
            return new;
        end if;
    end if;

    if new.quotation_item_id is null then
        return new;
    end if;
    -- A service that was cancelled before it took the line would keep the line from ever being booked.
    if new.is_archived or new.base_status_code in ('cancelled', 'no_show') then
        raise exception using errcode = '23514',
            message = 'only an open booking item takes a quotation line';
    end if;
    if not exists (
        select 1
        from public.bookings b
        join public.quotation_items qi
          on qi.tenant_id = b.tenant_id and qi.quotation_id = b.quotation_id
        where b.tenant_id = new.tenant_id
          and b.id = new.booking_id
          and qi.id = new.quotation_item_id
        for share of b
    ) then
        raise exception using errcode = '23514',
            message = 'the quotation line does not belong to the quotation of this booking';
    end if;
    -- A link says "this line is booked", and the line is then never offered again. So it is only taken as the customer
    -- accepted it; the price may be changed afterwards by whoever may price.
    if not exists (
        select 1
        from public.bookings b
        join public.quotations q
          on q.tenant_id = b.tenant_id and q.id = b.quotation_id and q.customer_id = b.customer_id
         and q.quotation_status_code = 'accepted'
        join public.quotation_items qi
          on qi.tenant_id = q.tenant_id and qi.quotation_id = q.id
        where b.tenant_id = new.tenant_id
          and b.id = new.booking_id
          and qi.id = new.quotation_item_id
          and qi.service_type_code = new.service_type_code
          and qi.currency_code = new.currency_code
          and qi.total_amount = new.selling_amount
    ) then
        raise exception using errcode = '23514',
            message = 'a quotation line is booked as its customer accepted it: same customer, service, currency and price';
    end if;
    return new;
end;
$$;

revoke all on function app.guard_booking_item_quotation_line() from public, anon, authenticated;

create trigger booking_items_guard_quotation_line
  before insert or update of quotation_item_id, booking_id on public.booking_items
  for each row execute function app.guard_booking_item_quotation_line();

-- The other side of the same rule: once services came from a quotation, the booking may not be moved to
-- another one, or it would hold the services of two. The row lock of this UPDATE and the share lock above
-- make the two sides wait for each other.
create function app.guard_booking_quotation_link()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
    if new.quotation_id is distinct from old.quotation_id and exists (
        select 1 from public.booking_items bi
        where bi.tenant_id = old.tenant_id
          and bi.booking_id = old.id
          and bi.quotation_item_id is not null
    ) then
        raise exception using errcode = '23514',
            message = 'a booking keeps the quotation its services came from';
    end if;
    return new;
end;
$$;

revoke all on function app.guard_booking_quotation_link() from public, anon, authenticated;

create trigger bookings_guard_quotation_link
  before update of quotation_id on public.bookings
  for each row execute function app.guard_booking_quotation_link();

-- p_lines: the lines to bring; null brings every line that is not in the booking yet.
create function app.add_quotation_lines_to_booking(p_booking_id uuid, p_lines uuid[])
returns integer
language plpgsql
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_bk record;
    v_quote record;
    v_line record;
    v_item uuid;
    v_added integer := 0;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_BOOKING_ITEM');

    -- The lock makes a second press wait, and then see the items of the first.
    select id, customer_id, quotation_id, booking_status_code, is_archived
      into v_bk
    from public.bookings
    where id = p_booking_id and tenant_id = v_tenant
    for update;
    if not found then
        raise exception 'booking is not in your tenant';
    end if;
    if v_bk.is_archived or v_bk.booking_status_code in ('completed', 'cancelled') then
        raise exception 'cannot add items to a % booking',
            case when v_bk.is_archived then 'archived' else v_bk.booking_status_code end;
    end if;
    if v_bk.quotation_id is null then
        raise exception 'this booking has no quotation';
    end if;

    select quotation_status_code, customer_id into v_quote
    from public.quotations
    where id = v_bk.quotation_id and tenant_id = v_tenant;
    if not found then
        raise exception 'quotation is not in your tenant';
    end if;
    if v_quote.quotation_status_code <> 'accepted' then
        raise exception 'only an accepted quotation can fill a booking (it is %)', v_quote.quotation_status_code;
    end if;
    if v_quote.customer_id <> v_bk.customer_id then
        raise exception 'the quotation belongs to another customer';
    end if;
    if exists (
        select 1 from unnest(p_lines) l(id)
        where not exists (
            select 1 from public.quotation_items qi
            where qi.id = l.id and qi.tenant_id = v_tenant and qi.quotation_id = v_bk.quotation_id
        )
    ) then
        raise exception 'the quotation line does not belong to the quotation of this booking' using errcode = '23514';
    end if;
    if p_lines is null
       and exists (
           select 1 from public.booking_items bi
           where bi.tenant_id = v_tenant and bi.booking_id = v_bk.id and bi.quotation_item_id is null
             and not bi.is_archived and bi.base_status_code <> 'cancelled'
       )
       and exists (
           select 1 from public.quotation_items qi
           where qi.tenant_id = v_tenant and qi.quotation_id = v_bk.quotation_id
             and not exists (
                 select 1 from public.booking_items bi
                 where bi.tenant_id = v_tenant and bi.quotation_item_id = qi.id and bi.booking_id = v_bk.id
             )
       ) then
        raise exception 'the booking already has services typed by hand: choose the lines to add';
    end if;

    for v_line in
        select qi.id, qi.service_type_code, qi.currency_code, qi.total_amount
        from public.quotation_items qi
        where qi.tenant_id = v_tenant
          and qi.quotation_id = v_bk.quotation_id
          and (p_lines is null or qi.id = any (p_lines))
          and not exists (
              select 1 from public.booking_items bi
              where bi.tenant_id = v_tenant
                and bi.quotation_item_id = qi.id
                and bi.booking_id = v_bk.id
          )
        order by qi.created_at, qi.id
    loop
        v_item := app.create_booking_item(
            p_booking_id => v_bk.id,
            p_service_type_code => v_line.service_type_code,
            p_currency_code => v_line.currency_code,
            p_cost_amount => 0,
            p_selling_amount => v_line.total_amount
        );
        update public.booking_items
           set quotation_item_id = v_line.id
         where id = v_item and tenant_id = v_tenant;
        if not found then
            raise exception 'the new booking item could not be linked to its quotation line';
        end if;
        v_added := v_added + 1;
    end loop;

    return v_added;
end;
$$;

create function public.add_quotation_lines_to_booking(p_booking_id uuid, p_lines uuid[] default null)
returns integer
language sql
set search_path to ''
as $$ select app.add_quotation_lines_to_booking(p_booking_id => p_booking_id, p_lines => p_lines); $$;

revoke all on function app.add_quotation_lines_to_booking(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.add_quotation_lines_to_booking(uuid, uuid[]) from public, anon, authenticated;
grant execute on function app.add_quotation_lines_to_booking(uuid, uuid[]) to authenticated;
grant execute on function public.add_quotation_lines_to_booking(uuid, uuid[]) to authenticated;
