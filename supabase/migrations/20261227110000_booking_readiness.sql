-- Booking readiness: one word per booking for a page of bookings, read from the departure checklist,
-- so the light in the list and the list on the booking can never disagree.
-- The checklist rules move into one function that reads several bookings at once; the checklist of one booking
-- keeps its name, its columns, its order and its two refusals, and now asks that function.
-- Forward only: four read functions, two public wrappers and one replaced read function. Nothing is stored or sent.

-- The first and the last day of each booking's trip that anything in its file states: its own days and its live flights and
-- hotels. The checklist and the light both ask here, so a trip is never over for the one and still running for the other.
-- A booking without a day of its own starts on its first flight or hotel day: staff give those days line by line, and no
-- screen can add the booking's own day later. A flight lasts until it lands, where the file states that. A booking the caller
-- may not see gives no row. A booking is over when it is archived, closed in any way, or past its last day.
create function app.bookings_trip_days(p_booking_ids uuid[])
returns table(booking_id uuid, starts_on date, returns_on date, is_over boolean)
language sql
stable
set search_path to ''
as $function$
    select b.id, coalesce(b.travel_start_date, line.first_day), greatest(b.travel_start_date, b.travel_end_date, line.last_day),
           b.is_archived or b.booking_status_code in ('cancelled', 'completed', 'void', 'refunded')
           or coalesce(greatest(b.travel_start_date, b.travel_end_date, line.last_day) < (now() at time zone 'Africa/Cairo')::date, false)
    from public.bookings b
    left join lateral (
        select min(d.first_day) as first_day, max(d.last_day) as last_day
        from public.booking_items i
        cross join lateral (
            select (s.departs_at at time zone 'Africa/Cairo')::date as first_day,
                   (coalesce(s.arrives_at, s.departs_at) at time zone 'Africa/Cairo')::date as last_day
            from public.booking_item_flight_segments s where s.booking_item_id = i.id and s.is_active
            union all
            select h.check_in_on, h.check_out_on
            from public.booking_item_hotel_stays h where h.booking_item_id = i.id and h.is_active
        ) d
        where i.booking_id = b.id and i.tenant_id = b.tenant_id and not i.is_archived
          and i.base_status_code not in ('cancelled', 'no_show')
    ) line on true
    where b.id = any (p_booking_ids) and b.tenant_id = app.current_tenant_id();
$function$;

-- The departure checklist of several bookings in one read. The rules live here only; app.booking_departure_checklist asks
-- it for one booking and app.bookings_readiness for a page of them. A booking the caller may not see gives no line.
create function app.bookings_departure_lines(p_booking_ids uuid[])
returns table(booking_id uuid, line_no bigint, check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid,
              passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)
language plpgsql
stable
set search_path to ''
as $function$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_bookings uuid[];
    v_items uuid[];
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    select coalesce(array_agg(b.id), '{}') into v_bookings
    from public.bookings b
    where b.id = any (p_booking_ids) and b.tenant_id = v_tenant;

    select coalesce(array_agg(i.id), '{}') into v_items
    from public.booking_items i
    where i.booking_id = any (v_bookings) and i.tenant_id = v_tenant and not i.is_archived
      and i.base_status_code not in ('cancelled', 'no_show');

    return query
    with item as materialized (
        select i.id, i.booking_id as trip_id, i.service_type_code as service, i.base_status_code as status, i.supplier_id
        from public.booking_items i where i.id = any (v_items)
    ),
    segment as materialized (
        select s.booking_item_id as item_id, s.passenger_id as pax_id, s.ticket_number,
               s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code as ref,
               s.airline_code as airline, s.flight_number as number, s.origin_airport_code || '-' || s.destination_airport_code as route,
               s.departs_at, (s.departs_at at time zone 'Africa/Cairo')::date as departs_on
        from public.booking_item_flight_segments s where s.booking_item_id = any (v_items) and s.is_active
    ),
    stay as materialized (
        select h.booking_item_id as item_id, h.hotel_name, h.confirmation_number, h.check_in_on, h.check_out_on
        from public.booking_item_hotel_stays h where h.booking_item_id = any (v_items) and h.is_active
    ),
    application as materialized (
        select v.id, v.booking_item_id as item_id, v.passenger_id as pax_id, v.application_reference as ref, v.submitted_on, v.issued_on, v.expires_on
        from public.booking_item_visa_applications v where v.booking_item_id = any (v_items) and v.is_active
    ),
    trip as materialized (
        select b.id, y.starts_on, b.destination_country_code as destination, y.returns_on, y.is_over
        from public.bookings b
        join app.bookings_trip_days(v_bookings) y on y.booking_id = b.id
        where b.id = any (v_bookings)
    ),
    traveller as materialized (
        select i.trip_id, t.item_id, t.pax_id
        from (select ip.booking_item_id as item_id, ip.passenger_id as pax_id
              from public.booking_item_passengers ip where ip.booking_item_id = any (v_items)
              union
              select s.item_id, s.pax_id from segment s where s.pax_id is not null
              union
              select v.item_id, v.pax_id from application v) t
        join item i on i.id = t.item_id
    ),
    unflown as (
        -- Not everybody on a flight item is on the same flights. Flights are compared one by one (airline, number, route and
        -- moment), never counted, and a flight without a name is for everybody. A traveller without any flight on the item
        -- has none, which is certain and one line, whatever the number of routes. Otherwise it may be a missing flight, a copy
        -- with a wrong time or a wish, and the file
        -- cannot tell: the line asks. It names a traveller who does not fly the route at all; where everybody flies it, but
        -- not on the same flight, it is one line for the route, however many travel.
        select distinct t.item_id, case when own.on_route then null else t.pax_id end as pax_id,
               case when own.on_item then f.route
                    else (select string_agg(distinct s.route, ', ' order by s.route) from segment s where s.item_id = t.item_id) end as route,
               case when own.on_item then 'flights_differ' else 'no_segment' end as reason
        from (select distinct s.item_id, s.airline, s.number, s.route, s.departs_at from segment s) f
        join traveller t on t.item_id = f.item_id
        cross join lateral (select count(*) > 0 as on_item, coalesce(bool_or(s.route = f.route), false) as on_route,
                                   coalesce(bool_or(s.airline = f.airline and s.number = f.number and s.route = f.route
                                                    and s.departs_at = f.departs_at), false) as on_flight
                            from segment s where s.item_id = t.item_id and (s.pax_id is null or s.pax_id = t.pax_id)) own
        where not own.on_flight
    ),
    person as materialized (
        select p.id, p.full_name, p.nationality_code, p.passport_expiry_date
        from public.passengers p where p.id = any (array(select t.pax_id from traveller t))
    ),
    passport as (
        -- A passenger the caller may not open is reported as such, never as fine.
        select t.trip_id, t.pax_id, p.full_name, p.passport_expiry_date as expiry,
               case when p.id is null then 'not_visible'
                    -- An Egyptian travelling inside Egypt needs no passport.
                    when b.destination = 'EG' and p.nationality_code = 'EG' then null
                    when p.passport_expiry_date is null then 'missing'
                    when b.returns_on is null then 'no_return_date'
                    when p.passport_expiry_date < (b.returns_on + interval '6 months')::date then 'expires_early'
               end as reason
        from (select distinct x.trip_id, x.pax_id from traveller x) t
        join trip b on b.id = t.trip_id
        left join person p on p.id = t.pax_id
    ),
    visa as (
        -- Every passenger of a visa item, with the one live application the database allows for them.
        select i.trip_id, n.item_id, n.pax_id, p.full_name, v.ref, v.expires_on as expiry,
               case when n.pax_id is null then 'no_passenger'
                    when v.id is null then 'no_application'
                    when v.issued_on is not null and v.expires_on < coalesce(b.starts_on, (now() at time zone 'Africa/Cairo')::date) then 'expires_before_travel'
                    when v.issued_on is not null then null
                    when v.submitted_on is not null then 'awaiting_issue'
                    else 'not_submitted'
               end as reason
        from (select i.id as item_id, t.pax_id from item i left join traveller t on t.item_id = i.id where i.service = 'visa'
              union
              select a.item_id, a.pax_id from application a) n
        join item i on i.id = n.item_id
        join trip b on b.id = i.trip_id
        left join person p on p.id = n.pax_id
        left join application v on v.item_id = n.item_id and v.pax_id = n.pax_id
    ),
    invoice as materialized (
        select o.trip_id, o.cur,
               o.total_amount - coalesce((select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount))
                                          from public.payment_allocations pa where pa.invoice_id = o.id), 0) as owed
        from (select i.id, i.booking_id as trip_id, i.currency_code as cur, i.total_amount
              from public.invoices i
              where i.booking_id = any (v_bookings)
                and i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived and i.status_code not in ('draft', 'voided')
              union
              select i.id, bi.booking_id, i.currency_code, i.total_amount
              from public.booking_items bi
              join public.invoices i on i.booking_item_id = bi.id
              where bi.booking_id = any (v_bookings)
                and i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived and i.status_code not in ('draft', 'voided')) o
    ),
    supplier as (
        -- A hotel is named by its stay, any other service by its supplier. A confirmed hotel is only sure with the hotel's
        -- own number; one that has already begun or ended is not asked for it.
        select i.trip_id, i.id as item_id, coalesce(h.hotel_name, s.name) as named, h.check_in_on,
               case when i.status in ('draft', 'pending') then 'not_confirmed'
                    when i.status = 'confirmed' and i.service = 'hotel' and h.confirmation_number is null then 'no_confirmation'
               end as reason
        from item i
        left join stay h on h.item_id = i.id and i.service = 'hotel'
        left join public.suppliers s on s.id = i.supplier_id
        union all
        -- Any other confirmed service, such as a package, stays one line, and one more for each hotel in it without a number.
        -- Nobody can act on that any more once the booking is over.
        select i.trip_id, i.id, h.hotel_name, h.check_in_on, 'no_confirmation'
        from item i
        join stay h on h.item_id = i.id
        join trip b on b.id = i.trip_id and not b.is_over
        where i.service <> 'hotel' and i.status = 'confirmed' and h.confirmation_number is null
    ),
    line as (
        select x.trip_id, 1 as ord, 'passport'::text as code, x.reason, null::uuid as item_id, x.pax_id, x.full_name,
               null::text as ref, x.expiry as d, null::numeric as amt, null::text as cur
        from passport x
        union all
        select b.id, 1, 'passport', 'no_passenger', null, null, null, null, null, null, null
        from trip b where not exists (select 1 from traveller t where t.trip_id = b.id)
        union all
        select x.trip_id, 2, 'visa', x.reason, x.item_id, x.pax_id, x.full_name, x.ref, x.expiry, null, null
        from visa x
        union all
        select i.trip_id, 3, 'ticket', case when s.ticket_number is null then 'no_ticket' end, s.item_id, s.pax_id, p.full_name,
               s.ref, s.departs_on, null, null
        from segment s
        join item i on i.id = s.item_id
        left join person p on p.id = s.pax_id
        union all
        select i.trip_id, 3, 'ticket', 'no_segment', i.id, null, null, null, null, null, null
        from item i
        where i.service = 'flight_ticket' and not exists (select 1 from segment s where s.item_id = i.id)
        union all
        select i.trip_id, 3, 'ticket', u.reason, u.item_id, u.pax_id, p.full_name, u.route, null, null, null
        from unflown u
        join item i on i.id = u.item_id
        left join person p on p.id = u.pax_id
        union all
        select x.trip_id, 4, 'supplier', x.reason, x.item_id, null, null, x.named, x.check_in_on, null, null
        from supplier x
        union all
        select x.trip_id, 5, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
        from invoice x group by x.trip_id, x.cur
        union all
        select b.id, 5, 'balance', 'no_invoice', null, null, null, null, null, null, null
        from trip b where not exists (select 1 from invoice x where x.trip_id = b.id)
    )
    select l.trip_id, row_number() over (partition by l.trip_id
                                         order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id),
           l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
    from line l;
end;
$function$;

create or replace function app.booking_departure_checklist(p_booking_id uuid)
returns table (check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid,
               passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)
language plpgsql
stable
set search_path to ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.bookings b where b.id = p_booking_id and b.tenant_id = v_tenant) then
        raise exception 'booking is not in your tenant' using errcode = 'P0001';
    end if;
    return query
    select l.check_code, l.is_ok, l.reason_code, l.booking_item_id, l.passenger_id, l.passenger_name, l.reference,
           l.relevant_on, l.amount, l.currency_code
    from app.bookings_departure_lines(array[p_booking_id]) l
    order by l.line_no;
end;
$function$;

create function app.bookings_readiness(p_booking_ids uuid[])
returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)
language plpgsql
stable
set search_path to ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_today date := (now() at time zone 'Africa/Cairo')::date;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    if coalesce(cardinality(p_booking_ids), 0) = 0 then
        return;
    end if;
    if cardinality(p_booking_ids) > 100 then
        raise exception 'readiness is read for at most 100 bookings at a time' using errcode = '22023';
    end if;
    return query
    with wanted as materialized (
        -- A booking the reader may not see gives no row.
        select b.id, y.starts_on as starts, y.is_over as ended
        from public.bookings b
        join app.bookings_trip_days(p_booking_ids) y on y.booking_id = b.id
        where b.tenant_id = v_tenant and b.id = any (p_booking_ids)
    ),
    found as (
        select k.booking_id as id,
               count(*) filter (where k.is_ok is not true and k.reason_code is distinct from 'not_visible')::integer as n_open,
               count(*) filter (where k.is_ok is not true and k.reason_code = 'not_visible')::integer as n_unseen
        from app.bookings_departure_lines(array(select w.id from wanted w where not w.ended)) k
        group by k.booking_id
    )
    select w.id,
           case when w.ended then null
                when w.starts is null then 'no_date'
                when f.n_open > 0 and w.starts <= v_today + 14 then 'urgent'
                when f.n_open > 0 then 'to_do'
                -- A line the reader may not see is never called ready.
                when f.n_unseen > 0 then 'cannot_check'
                else 'ready' end,
           coalesce(f.n_open, 0), coalesce(f.n_unseen, 0), w.starts
    from wanted w
    left join found f on f.id = w.id
    order by w.starts nulls last, w.id;
end;
$function$;

-- The light of one booking and the lines it was counted from, in one statement: a page that shows both can never show two
-- different moments. A booking the caller may not see gives no row.
create function app.booking_readiness(p_booking_id uuid)
returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)
language sql
stable
set search_path to ''
as $function$
    select r.booking_id, r.state_code, r.open_count, r.unseen_count, r.travel_on,
           (select jsonb_agg(to_jsonb(l) - 'booking_id' - 'line_no' order by l.line_no) from app.bookings_departure_lines(array[p_booking_id]) l)
    from app.bookings_readiness(array[p_booking_id]) r;
$function$;

comment on function app.bookings_trip_days(uuid[]) is
    'The first and last day of each visible booking''s trip, from its own days and its live flights and hotels, and whether the booking is over.';
comment on function app.bookings_departure_lines(uuid[]) is
    'The departure checklist of several bookings in one read, the one home of its rules. A booking the caller may not see gives no line.';
comment on function app.bookings_readiness(uuid[]) is
    'One readiness word per visible booking: ready, to_do, urgent, cannot_check, no_date, or null when the trip is over.';

comment on function app.booking_readiness(uuid) is
    'The readiness word of one visible booking together with the checklist lines it was counted from, read at one moment. A booking that is over has no word and counts nothing; its lines are its history.';

create function public.bookings_readiness(p_booking_ids uuid[])
returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)
language sql
stable
set search_path to ''
as $function$
    select * from app.bookings_readiness(p_booking_ids => p_booking_ids);
$function$;

create function public.booking_readiness(p_booking_id uuid)
returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)
language sql
stable
set search_path to ''
as $function$
    select * from app.booking_readiness(p_booking_id => p_booking_id);
$function$;

revoke all on function app.bookings_trip_days(uuid[]) from public, anon, authenticated;
grant execute on function app.bookings_trip_days(uuid[]) to authenticated;
revoke all on function app.bookings_departure_lines(uuid[]) from public, anon, authenticated;
grant execute on function app.bookings_departure_lines(uuid[]) to authenticated;
revoke all on function app.bookings_readiness(uuid[]) from public, anon, authenticated;
revoke all on function public.bookings_readiness(uuid[]) from public, anon, authenticated;
grant execute on function app.bookings_readiness(uuid[]) to authenticated;
grant execute on function public.bookings_readiness(uuid[]) to authenticated;
revoke all on function app.booking_readiness(uuid) from public, anon, authenticated;
revoke all on function public.booking_readiness(uuid) from public, anon, authenticated;
grant execute on function app.booking_readiness(uuid) to authenticated;
grant execute on function public.booking_readiness(uuid) to authenticated;
