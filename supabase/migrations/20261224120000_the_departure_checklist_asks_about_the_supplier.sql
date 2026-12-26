-- The departure checklist gains one check, "supplier": is every service of the booking confirmed by the one who gives it?
--
-- FOUND (local stack, SPEC-374 tree). The checklist asks about passports, visas, tickets and the balance. A service still in draft or
-- pending, or a hotel without a confirmation number, is not reported anywhere, so a trip can read "ready" with no room.
--
-- THE SHAPE. The same function with one more part, read from columns that exist. No table, permission, wrapper or
-- signature changes. The agenda counts open checks through this function, so its number includes the new check.
--   not_confirmed    the service is in draft or pending
--   no_confirmation  a confirmed hotel stay has no confirmation number, or a hotel service has no stay

create or replace function app.booking_departure_checklist(p_booking_id uuid)
returns table (
    check_code text,
    is_ok boolean,
    reason_code text,
    booking_item_id uuid,
    passenger_id uuid,
    passenger_name text,
    reference text,
    relevant_on date,
    amount numeric,
    currency_code text
)
language plpgsql
stable
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_start date;
    v_end date;
    v_destination text;
    v_return date;
    v_items uuid[];
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    select b.travel_start_date, b.travel_end_date, b.destination_country_code into v_start, v_end, v_destination
    from public.bookings b
    where b.id = p_booking_id and b.tenant_id = v_tenant;
    if not found then
        raise exception 'booking is not in your tenant' using errcode = 'P0001';
    end if;

    select coalesce(array_agg(i.id), '{}') into v_items
    from public.booking_items i
    where i.booking_id = p_booking_id and i.tenant_id = v_tenant and not i.is_archived
      and i.base_status_code not in ('cancelled', 'no_show');

    -- The last day of the trip that anything in the file states.
    v_return := greatest(v_start, v_end,
        (select max((s.departs_at at time zone 'Africa/Cairo')::date) from public.booking_item_flight_segments s
         where s.booking_item_id = any (v_items) and s.is_active),
        (select max(h.check_out_on) from public.booking_item_hotel_stays h
         where h.booking_item_id = any (v_items) and h.is_active));

    return query
    with traveller as (
        select ip.booking_item_id as item_id, ip.passenger_id as pax_id
        from public.booking_item_passengers ip where ip.booking_item_id = any (v_items)
        union
        select s.booking_item_id, s.passenger_id
        from public.booking_item_flight_segments s
        where s.booking_item_id = any (v_items) and s.is_active and s.passenger_id is not null
        union
        select v.booking_item_id, v.passenger_id
        from public.booking_item_visa_applications v where v.booking_item_id = any (v_items) and v.is_active
    ),
    passport as (
        -- A passenger the caller may not open is reported as such, never as fine.
        select t.pax_id, p.full_name, p.passport_expiry_date as expiry,
               case when p.id is null then 'not_visible'
                    -- An Egyptian travelling inside Egypt needs no passport.
                    when v_destination = 'EG' and p.nationality_code = 'EG' then null
                    when p.passport_expiry_date is null then 'missing'
                    when v_return is null then 'no_return_date'
                    when p.passport_expiry_date < (v_return + interval '6 months')::date then 'expires_early'
               end as reason
        from (select distinct x.pax_id from traveller x) t
        left join public.passengers p on p.id = t.pax_id
    ),
    visa as (
        -- Every passenger of a visa item, with the one live application the database allows for them.
        select n.item_id, n.pax_id, p.full_name, v.application_reference as ref, v.expires_on as expiry,
               case when n.pax_id is null then 'no_passenger'
                    when v.id is null then 'no_application'
                    when v.issued_on is not null and v.expires_on < d.needed_on then 'expires_before_travel'
                    when v.issued_on is not null then null
                    when v.submitted_on is not null then 'awaiting_issue'
                    else 'not_submitted'
               end as reason
        from (select i.id as item_id, t.pax_id
              from public.booking_items i
              left join traveller t on t.item_id = i.id
              where i.id = any (v_items) and i.service_type_code = 'visa'
              union
              select a.booking_item_id, a.passenger_id
              from public.booking_item_visa_applications a where a.booking_item_id = any (v_items) and a.is_active) n
        cross join (select coalesce(v_start, (now() at time zone 'Africa/Cairo')::date) as needed_on) d
        left join public.passengers p on p.id = n.pax_id
        left join public.booking_item_visa_applications v
               on v.booking_item_id = n.item_id and v.passenger_id = n.pax_id and v.is_active
    ),
    invoice as (
        select i.currency_code as cur,
               i.total_amount - coalesce((select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount))
                                          from public.payment_allocations pa where pa.invoice_id = i.id), 0) as owed
        from public.invoices i
        where i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived
          and i.status_code not in ('draft', 'voided')
          and (i.booking_id = p_booking_id
               or i.booking_item_id in (select bi.id from public.booking_items bi where bi.booking_id = p_booking_id))
    ),
    supplier as (
        -- A hotel is named by its stay, any other service by its supplier. A confirmed hotel is only sure with the hotel's
        -- own number; one that has already begun or ended is not asked for it.
        select i.id as item_id, coalesce(h.hotel_name, s.name) as named, h.check_in_on,
               case when i.base_status_code in ('draft', 'pending') then 'not_confirmed'
                    when i.base_status_code = 'confirmed' and i.service_type_code = 'hotel' and h.confirmation_number is null then 'no_confirmation'
               end as reason
        from public.booking_items i
        left join public.booking_item_hotel_stays h on h.booking_item_id = i.id and h.is_active and i.service_type_code = 'hotel'
        left join public.suppliers s on s.id = i.supplier_id
        where i.id = any (v_items)
    ),
    line as (
        select 1 as ord, 'passport'::text as code, x.reason, null::uuid as item_id, x.pax_id, x.full_name,
               null::text as ref, x.expiry as d, null::numeric as amt, null::text as cur
        from passport x
        union all
        select 1, 'passport', 'no_passenger', null, null, null, null, null, null, null
        where not exists (select 1 from traveller)
        union all
        select 2, 'visa', x.reason, x.item_id, x.pax_id, x.full_name, x.ref, x.expiry, null, null
        from visa x
        union all
        select 3, 'ticket', case when s.ticket_number is null then 'no_ticket' end, s.booking_item_id, s.passenger_id, p.full_name,
               s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
               (s.departs_at at time zone 'Africa/Cairo')::date, null, null
        from public.booking_item_flight_segments s
        left join public.passengers p on p.id = s.passenger_id
        where s.booking_item_id = any (v_items) and s.is_active
        union all
        select 3, 'ticket', 'no_segment', i.id, null, null, null, null, null, null
        from public.booking_items i
        where i.id = any (v_items) and i.service_type_code = 'flight_ticket'
          and not exists (select 1 from public.booking_item_flight_segments s where s.booking_item_id = i.id and s.is_active)
        union all
        select 4, 'supplier', x.reason, x.item_id, null, null, x.named, x.check_in_on, null, null
        from supplier x
        union all
        select 5, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
        from invoice x group by x.cur
        union all
        select 5, 'balance', 'no_invoice', null, null, null, null, null, null, null
        where not exists (select 1 from invoice)
    )
    select l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
    from line l
    order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id;
end;
$$;
revoke execute on function app.booking_departure_checklist(uuid) from public, anon;
grant execute on function app.booking_departure_checklist(uuid) to authenticated;
