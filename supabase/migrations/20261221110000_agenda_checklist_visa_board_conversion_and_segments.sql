-- SPEC-366 (F2, extension items 4, 7, 8, 14 and 15): the staff agenda, the departure checklist, the visa board,
-- the lead conversion report and customer segments.
--
-- FOUND. Tasks, travel dates, deadlines and expiries each sit in their own table: nobody could see one day of
-- work, or what a booking still lacks before it travels. No report joins a lead to the money it brought, and
-- a campaign had no way to say "families who went to Saudi Arabia in spring".
--
-- THE SHAPE.
--   * Four read functions (agenda, checklist, visa board, conversion report). All run as the caller, so row
--     level security decides what is seen. They return codes and data, never sentences: the screen translates.
--   * customer_segments holds the question, not the answer: app.segment_customers asks it again each time, so
--     a list never goes stale. Nothing is sent to a customer from here.
--   * Dates are Cairo dates. Amounts of different currencies are never added together.
--
-- PERMISSIONS. The conversion report is the first advanced dashboard, so VIEW_ADVANCED_DASHBOARDS gets its first
-- holders: owner and ceo, on a plan with advanced_dashboards. Segments use MANAGE_MARKETING_CAMPAIGN, because an
-- employee sees only part of the bookings and would get a wrong list.

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code in ('owner', 'ceo')
  and p.key = 'VIEW_ADVANCED_DASHBOARDS'
on conflict do nothing;

-- ---------------------------------------------------------------------------------------------------------------
-- What a booking still lacks before it travels.
-- ---------------------------------------------------------------------------------------------------------------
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
        select 4, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
        from invoice x group by x.cur
        union all
        select 4, 'balance', 'no_invoice', null, null, null, null, null, null, null
        where not exists (select 1 from invoice)
    )
    select l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
    from line l
    order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id;
end;
$$;
revoke execute on function app.booking_departure_checklist(uuid) from public, anon;
grant execute on function app.booking_departure_checklist(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- One list of everything that falls on a day.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function app.staff_agenda(p_from date, p_to date)
returns table (
    agenda_on date,
    starts_at timestamptz,
    kind text,
    title text,
    reference text,
    entity_type text,
    entity_id uuid,
    booking_id uuid,
    amount numeric,
    currency_code text,
    open_checks integer
)
language plpgsql
stable
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_today date := (now() at time zone 'Africa/Cairo')::date;
    v_lo timestamptz;
    v_hi timestamptz;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 61 then
        raise exception 'the agenda needs a first and a last day, at most 62 days in all' using errcode = '22023';
    end if;
    -- The window as instants: from the first Cairo midnight up to, not including, the one after the last day.
    v_lo := p_from::timestamp at time zone 'Africa/Cairo';
    v_hi := (p_to + 1)::timestamp at time zone 'Africa/Cairo';

    return query
    with live_booking as (
        select b.id, b.title, b.booking_reference, b.travel_start_date, b.travel_end_date, b.booking_status_code
        from public.bookings b
        where b.tenant_id = v_tenant and not b.is_archived and b.booking_status_code not in ('cancelled', 'void', 'refunded')
    ),
    live_item as (
        select i.id, b.id as booking_id, b.booking_reference
        from public.booking_items i
        join live_booking b on b.id = i.booking_id
        where i.tenant_id = v_tenant and not i.is_archived and i.base_status_code not in ('cancelled', 'no_show')
    ),
    entry as (
        select null::date as d, t.due_at as ts, 'task_due'::text as k, t.title as ttl, null::text as ref,
               'task'::text as et, t.id as eid, null::uuid as bid, null::numeric as amt, null::text as cur, null::integer as checks
        from public.tasks t
        where t.tenant_id = v_tenant and not t.is_archived and t.task_status_code in ('open', 'in_progress', 'overdue')
          and t.due_at >= v_lo and t.due_at < v_hi
        union all
        select b.travel_start_date, null, 'booking_start', b.title, b.booking_reference, 'booking', b.id, b.id, null, null,
               -- Counted only while there is still time to act.
               case when b.travel_start_date >= v_today and b.booking_status_code <> 'completed' then
                   (select count(*)::integer from app.booking_departure_checklist(b.id) c where not c.is_ok) end
        from live_booking b where b.travel_start_date between p_from and p_to
        union all
        select b.travel_end_date, null, 'booking_end', b.title, b.booking_reference, 'booking', b.id, b.id, null, null, null
        from live_booking b where b.travel_end_date between p_from and p_to
        union all
        -- One line per flight of a booking, however many passengers are on it.
        select null, f.departs_at, case when f.is_return then 'flight_return' else 'flight_departure' end,
               f.airline_code || f.flight_number || ' ' || f.origin_airport_code || '-' || f.destination_airport_code,
               f.booking_reference, 'booking', f.booking_id, f.booking_id, null, null, null
        from (
            select distinct s.departs_at, s.airline_code, s.flight_number, s.origin_airport_code, s.destination_airport_code,
                   i.booking_reference, i.booking_id,
                   -- Going back to an airport the same traveller left earlier on this booking.
                   exists (select 1 from public.booking_item_flight_segments o
                           join live_item oi on oi.id = o.booking_item_id
                           where oi.booking_id = i.booking_id and o.is_active
                             and o.passenger_id is not distinct from s.passenger_id
                             and o.departs_at < s.departs_at
                             and o.origin_airport_code = s.destination_airport_code) as is_return
            from public.booking_item_flight_segments s
            join live_item i on i.id = s.booking_item_id
            where s.is_active and s.departs_at >= v_lo and s.departs_at < v_hi
        ) f
        union all
        select h.day, null, h.k, h.hotel_name, i.booking_reference, 'booking', i.booking_id, i.booking_id, null, null, null
        from (
            select s.booking_item_id, s.hotel_name, e.k, e.day
            from public.booking_item_hotel_stays s
            cross join lateral (values ('hotel_check_in', s.check_in_on), ('hotel_check_out', s.check_out_on)) as e(k, day)
            where s.is_active and e.day between p_from and p_to
        ) h
        join live_item i on i.id = h.booking_item_id
        union all
        select null, l.pickup_at, 'transfer', l.pickup_location || ' - ' || l.dropoff_location, i.booking_reference,
               'booking', i.booking_id, i.booking_id, null, null, null
        from public.booking_item_transfer_legs l
        join live_item i on i.id = l.booking_item_id
        where l.is_active and l.pickup_at >= v_lo and l.pickup_at < v_hi
        union all
        select distinct null::date, s.ticketing_deadline_at, 'ticketing_deadline',
               s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
               i.booking_reference, 'booking', i.booking_id, i.booking_id, null::numeric, null::text, null::integer
        from public.booking_item_flight_segments s
        join live_item i on i.id = s.booking_item_id
        where s.is_active and s.ticket_number is null and s.ticketing_deadline_at >= v_lo and s.ticketing_deadline_at < v_hi
        union all
        select p.passport_expiry_date, null, 'passport_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
        from public.passengers p
        where p.tenant_id = v_tenant and not p.is_archived and p.passport_expiry_date between p_from and p_to
        union all
        -- The date on the passenger and the one on an application are often the same visa: one line per date.
        select v.day, null, 'visa_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
        from (
            select x.id as pax_id, x.visa_expiry_date as day from public.passengers x where x.tenant_id = v_tenant
            union
            select a.passenger_id, a.expires_on
            from public.booking_item_visa_applications a
            join live_item i on i.id = a.booking_item_id
            where a.is_active
        ) v
        join public.passengers p on p.id = v.pax_id and not p.is_archived
        where v.day between p_from and p_to
        union all
        select (d.expires_at at time zone 'Africa/Cairo')::date, null, 'document_expiry', d.title, null, 'document', d.id, null, null, null, null
        from public.documents d
        where d.tenant_id = v_tenant and not d.is_archived and d.lifecycle_status_code = 'active'
          and d.expires_at >= v_lo and d.expires_at < v_hi
        union all
        select i.due_date, null, 'payment_due', c.full_name, i.invoice_number, 'invoice', i.id, i.booking_id, o.owed, i.currency_code, null
        from public.invoices i
        left join public.customers c on c.id = i.customer_id
        cross join lateral (
            select i.total_amount - coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) as owed
            from public.payment_allocations pa where pa.invoice_id = i.id) o
        where i.tenant_id = v_tenant and not i.is_archived and i.voided_at is null
          and i.status_code in ('issued', 'partially_paid', 'overdue')
          and i.due_date between p_from and p_to and o.owed > 0
        union all
        select null, q.valid_until, 'quotation_expiry', c.full_name, q.quotation_number, 'quotation', q.id, null, null, null, null
        from public.quotations q
        left join public.customers c on c.id = q.customer_id
        where q.tenant_id = v_tenant and not q.is_archived and q.quotation_status_code = 'sent'
          and q.valid_until >= v_lo and q.valid_until < v_hi
        union all
        -- Somebody born on 29 February is greeted on the 28th in a common year.
        select g.day::date, null, 'birthday', p.full_name, null, 'passenger', p.id, null, null, null, null
        from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as g(day)
        join public.passengers p
          on p.date_of_birth < g.day::date
         and (to_char(p.date_of_birth, 'MMDD') = to_char(g.day, 'MMDD')
              or (to_char(p.date_of_birth, 'MMDD') = '0229' and to_char(g.day, 'MMDD') = '0228'
                  and to_char(g.day + interval '1 day', 'MMDD') = '0301'))
        where p.tenant_id = v_tenant and not p.is_archived
    )
    select coalesce(e.d, (e.ts at time zone 'Africa/Cairo')::date), e.ts, e.k, e.ttl, e.ref, e.et, e.eid, e.bid, e.amt, e.cur, e.checks
    from entry e
    order by 1, e.ts nulls first, e.k, e.ttl, e.ref, e.eid;
end;
$$;
revoke execute on function app.staff_agenda(date, date) from public, anon;
grant execute on function app.staff_agenda(date, date) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Every visa application still in work, with how long it has waited.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function app.visa_application_board(p_branch_id uuid default null)
returns table (
    visa_application_id uuid,
    board_status text,
    days_waiting integer,
    booking_id uuid,
    booking_reference text,
    booking_item_id uuid,
    branch_id uuid,
    passenger_id uuid,
    passenger_name text,
    destination_country_code text,
    visa_type_code text,
    application_reference text,
    submitted_on date,
    issued_on date,
    expires_on date,
    travel_start_date date
)
language plpgsql
stable
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_today date := (now() at time zone 'Africa/Cairo')::date;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    return query
    select a.id, s.st,
           case s.st when 'submitted' then v_today - a.submitted_on
                     when 'to_submit' then v_today - (a.created_at at time zone 'Africa/Cairo')::date end,
           b.id, b.booking_reference, i.id, b.branch_id, a.passenger_id, p.full_name, a.destination_country_code,
           a.visa_type_code, a.application_reference, a.submitted_on, a.issued_on, a.expires_on, b.travel_start_date
    from public.booking_item_visa_applications a
    join public.booking_items i on i.id = a.booking_item_id
    join public.bookings b on b.id = i.booking_id
    left join public.passengers p on p.id = a.passenger_id
    cross join lateral (select case when a.expires_on < v_today then 'expired'
                                    when a.issued_on is not null then 'issued'
                                    when a.submitted_on is not null then 'submitted'
                                    else 'to_submit' end as st) s
    where a.tenant_id = v_tenant and a.is_active
      and not i.is_archived and i.base_status_code not in ('completed', 'cancelled', 'no_show')
      and not b.is_archived and b.booking_status_code not in ('completed', 'cancelled', 'void', 'refunded')
      and (p_branch_id is null or b.branch_id = p_branch_id)
    order by b.travel_start_date nulls last, b.booking_reference, p.full_name nulls last, a.id;
end;
$$;
revoke execute on function app.visa_application_board(uuid) from public, anon;
grant execute on function app.visa_application_board(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Which lead sources turn into bookings and money.
-- ---------------------------------------------------------------------------------------------------------------
create or replace function app.lead_conversion_report(p_from date, p_to date)
returns table (
    month_start date,
    lead_source_code text,
    leads bigint,
    quoted_leads bigint,
    booked_leads bigint,
    conversion_rate numeric,
    paid_by_currency jsonb
)
language plpgsql
stable
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('VIEW_ADVANCED_DASHBOARDS');
    if p_from is null or p_to is null or p_from > p_to then
        raise exception 'the report needs a first and a last day' using errcode = '22023';
    end if;

    return query
    with lead as (
        -- The same enquiry entered twice is one lead.
        select l.id, date_trunc('month', l.created_at at time zone 'Africa/Cairo')::date as m, l.lead_source_code as src
        from public.leads l
        where l.tenant_id = v_tenant and l.lead_status_code <> 'duplicate'
          and l.created_at >= p_from::timestamp at time zone 'Africa/Cairo'
          and l.created_at < (p_to + 1)::timestamp at time zone 'Africa/Cairo'
    ),
    quoted as (
        select distinct q.lead_id
        from public.quotations q
        where q.tenant_id = v_tenant
          and (q.sent_at is not null or q.quotation_status_code not in ('draft', 'cancelled'))
    ),
    booked as (
        select b.id, coalesce(b.lead_id, q.lead_id) as lead_id
        from public.bookings b
        left join public.quotations q on q.id = b.quotation_id
        where b.tenant_id = v_tenant and b.booking_status_code not in ('cancelled', 'void', 'refunded')
    ),
    money as (
        select coalesce(p.booking_id, i.booking_id) as booking_id, p.currency_code as cur, p.amount as amt
        from public.payments p
        left join public.booking_items i on i.id = p.booking_item_id
        where p.tenant_id = v_tenant and p.payment_direction_code = 'customer_payment'
        union all
        -- A refund without a booking belongs to the booking of the payment it returns.
        select coalesce(r.booking_id, ri.booking_id, p.booking_id, pi.booking_id), r.currency_code, -r.amount
        from public.refunds r
        left join public.booking_items ri on ri.id = r.booking_item_id
        left join public.payments p on p.id = r.original_payment_id
        left join public.booking_items pi on pi.id = p.booking_item_id
        where r.tenant_id = v_tenant and r.payment_direction_code = 'customer_refund' and r.refund_status_code = 'completed'
    ),
    paid as (
        select x.m, x.src, jsonb_object_agg(x.cur, x.amt) as totals
        from (select l.m, l.src, y.cur, sum(y.amt) as amt
              from lead l join booked b on b.lead_id = l.id join money y on y.booking_id = b.id
              group by l.m, l.src, y.cur) x
        group by x.m, x.src
    ),
    tally as (
        select l.m, l.src, count(*) as n,
               count(*) filter (where exists (select 1 from quoted q where q.lead_id = l.id)) as nq,
               count(*) filter (where exists (select 1 from booked b where b.lead_id = l.id)) as nb
        from lead l group by l.m, l.src
    )
    select t.m, t.src, t.n, t.nq, t.nb, round(t.nb::numeric / t.n, 4), coalesce(p.totals, '{}'::jsonb)
    from tally t
    left join paid p on p.m = t.m and p.src = t.src
    order by t.m, t.n desc, t.src;
end;
$$;
revoke execute on function app.lead_conversion_report(date, date) from public, anon;
grant execute on function app.lead_conversion_report(date, date) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Customer segments: a saved question about customers.
-- ---------------------------------------------------------------------------------------------------------------
create table public.customer_segments (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    name text not null,
    tag_codes text[] not null default '{}',
    last_trip_min_days_ago integer,
    last_trip_max_days_ago integer,
    destination_country_code text references public.countries (code) on delete restrict,
    season_months integer[] not null default '{}',
    min_spend numeric(19, 4),
    spend_currency_code text references public.currencies (code) on delete restrict,
    is_archived boolean not null default false,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint customer_segments_tenant_id_id_key unique (tenant_id, id),
    constraint customer_segments_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint customer_segments_name_check check (btrim(name) <> '' and length(name) <= 100),
    constraint customer_segments_last_trip_check check (
        last_trip_min_days_ago between 0 and 36500 and last_trip_max_days_ago between 0 and 36500
        and last_trip_min_days_ago <= last_trip_max_days_ago),
    constraint customer_segments_season_months_check check (
        array_position(season_months, null) is null
        and 1 <= all (season_months) and 12 >= all (season_months)),
    constraint customer_segments_min_spend_check check (min_spend >= 0 and min_spend is distinct from 'NaN'::numeric),
    constraint customer_segments_spend_currency_check check ((min_spend is null) = (spend_currency_code is null))
);
comment on table public.customer_segments is
    'A saved question about customers: tags, last trip, destination, season and spend. app.segment_customers answers it live. Written only by app.save_customer_segment and app.archive_customer_segment.';
create unique index customer_segments_active_name_key on public.customer_segments (tenant_id, lower(name)) where not is_archived;
create index customer_segments_created_by_idx on public.customer_segments (tenant_id, created_by);

create or replace function app.guard_customer_segment_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.id is distinct from old.id
       or new.tenant_id is distinct from old.tenant_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
        raise exception 'the tenant and origin of a segment cannot change' using errcode = '23514';
    end if;
    new.updated_at := now();
    return new;
end;
$$;
revoke execute on function app.guard_customer_segment_change() from public;

create trigger customer_segments_derive_created_by before insert or update on public.customer_segments
    for each row execute function app.derive_created_by();
create trigger customer_segments_enforce_subscription_write_gate before insert or update or delete on public.customer_segments
    for each row execute function app.enforce_subscription_write_gate();
create trigger customer_segments_guard_change before update on public.customer_segments
    for each row execute function app.guard_customer_segment_change();

alter table public.customer_segments enable row level security;
create policy marketing_read on public.customer_segments for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_MARKETING_CAMPAIGN')));
revoke all on table public.customer_segments from anon, authenticated;
grant select on table public.customer_segments to authenticated;

create or replace function app.save_customer_segment(
    p_segment_id uuid,
    p_name text,
    p_tag_codes text[] default '{}',
    p_last_trip_min_days integer default null,
    p_last_trip_max_days integer default null,
    p_destination_country_code text default null,
    p_season_months integer[] default '{}',
    p_min_spend numeric default null,
    p_spend_currency_code text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_tags text[];
    v_months integer[];
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
    if nullif(btrim(p_name), '') is null then
        raise exception 'a segment needs a name' using errcode = '22023';
    end if;
    select coalesce(array_agg(distinct x.tag), '{}') into v_tags from unnest(p_tag_codes) as x(tag);
    if exists (select 1 from unnest(v_tags) as x(tag)
               where not exists (select 1 from public.catalog_values cv
                                 where cv.catalog_type_code = 'record_tag' and cv.code = x.tag and cv.is_active
                                   and (cv.tenant_id is null or cv.tenant_id = v_tenant))) then
        raise exception 'unknown customer tag' using errcode = '22023';
    end if;
    select coalesce(array_agg(distinct x.m), '{}') into v_months from unnest(p_season_months) as x(m);

    if p_segment_id is null then
        insert into public.customer_segments as t
            (tenant_id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code,
             season_months, min_spend, spend_currency_code)
        values
            (v_tenant, btrim(p_name), v_tags, p_last_trip_min_days, p_last_trip_max_days, p_destination_country_code,
             v_months, p_min_spend, p_spend_currency_code)
        returning t.id into v_id;
        return v_id;
    end if;

    update public.customer_segments t
       set name = btrim(p_name),
           tag_codes = v_tags,
           last_trip_min_days_ago = p_last_trip_min_days,
           last_trip_max_days_ago = p_last_trip_max_days,
           destination_country_code = p_destination_country_code,
           season_months = v_months,
           min_spend = p_min_spend,
           spend_currency_code = p_spend_currency_code
     where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived
    returning t.id into v_id;
    if v_id is null then
        raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
    end if;
    return v_id;
end;
$$;
revoke execute on function app.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) from public, anon;
grant execute on function app.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) to authenticated;

create or replace function app.archive_customer_segment(p_segment_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
    update public.customer_segments t
       set is_archived = true
     where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived;
    if not found then
        raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
    end if;
end;
$$;
revoke execute on function app.archive_customer_segment(uuid) from public, anon;
grant execute on function app.archive_customer_segment(uuid) to authenticated;

create or replace function app.segment_customers(p_segment_id uuid)
returns table (
    customer_id uuid,
    full_name text,
    primary_phone text,
    primary_email text,
    marketing_opt_in boolean,
    last_trip_on date,
    spend numeric,
    spend_currency_code text
)
language plpgsql
stable
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_today date := (now() at time zone 'Africa/Cairo')::date;
    s public.customer_segments;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
    select t.* into s from public.customer_segments t
    where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived;
    if s.id is null then
        raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
    end if;
    if s.min_spend is not null then
        perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
    end if;

    return query
    with trip as (
        -- A trip counts once it has started and was really sold.
        select b.customer_id, b.travel_start_date as day, b.destination_country_code as country
        from public.bookings b
        where b.tenant_id = v_tenant and b.travel_start_date <= v_today
          and b.booking_status_code not in ('draft', 'pending_approval', 'cancelled', 'void', 'refunded')
    ),
    last_trip as (
        select t.customer_id, max(t.day) as day from trip t group by t.customer_id
    ),
    spent as (
        select m.customer_id, sum(m.amt) as total
        from (select p.customer_id, p.amount as amt
              from public.payments p
              where p.tenant_id = v_tenant and p.payment_direction_code = 'customer_payment'
                and p.currency_code = s.spend_currency_code
              union all
              select r.customer_id, -r.amount
              from public.refunds r
              where r.tenant_id = v_tenant and r.payment_direction_code = 'customer_refund'
                and r.refund_status_code = 'completed' and r.currency_code = s.spend_currency_code) m
        group by m.customer_id
    )
    select c.id, c.full_name, c.primary_phone, c.primary_email, c.marketing_opt_in, l.day,
           case when s.min_spend is not null then coalesce(x.total, 0) end, s.spend_currency_code
    from public.customers c
    left join last_trip l on l.customer_id = c.id
    left join spent x on x.customer_id = c.id
    where c.tenant_id = v_tenant and not c.is_archived
      and (cardinality(s.tag_codes) = 0
           or exists (select 1 from public.customer_tags g
                      where g.customer_id = c.id and g.is_active and g.tag_code = any (s.tag_codes))
           or exists (select 1 from public.leads e join public.lead_tags g on g.lead_id = e.id
                      where e.customer_id = c.id and g.is_active and g.tag_code = any (s.tag_codes)))
      and (s.last_trip_min_days_ago is null or l.day <= v_today - s.last_trip_min_days_ago)
      and (s.last_trip_max_days_ago is null or l.day >= v_today - s.last_trip_max_days_ago)
      -- Destination and season describe one trip: Saudi Arabia in May and Turkey in June is not Turkey in May.
      and ((s.destination_country_code is null and cardinality(s.season_months) = 0)
           or exists (select 1 from trip t
                      where t.customer_id = c.id
                        and (s.destination_country_code is null or t.country = s.destination_country_code)
                        and (cardinality(s.season_months) = 0 or extract(month from t.day)::integer = any (s.season_months))))
      and (s.min_spend is null or coalesce(x.total, 0) >= s.min_spend)
    order by c.full_name, c.id;
end;
$$;
revoke execute on function app.segment_customers(uuid) from public, anon;
grant execute on function app.segment_customers(uuid) to authenticated;

-- The API doors: each runs as the caller and adds nothing.
create or replace function public.booking_departure_checklist(p_booking_id uuid)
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
language sql
stable
set search_path = ''
as $$
    select * from app.booking_departure_checklist(p_booking_id);
$$;
revoke execute on function public.booking_departure_checklist(uuid) from public, anon;
grant execute on function public.booking_departure_checklist(uuid) to authenticated;

create or replace function public.staff_agenda(p_from date, p_to date)
returns table (
    agenda_on date,
    starts_at timestamptz,
    kind text,
    title text,
    reference text,
    entity_type text,
    entity_id uuid,
    booking_id uuid,
    amount numeric,
    currency_code text,
    open_checks integer
)
language sql
stable
set search_path = ''
as $$
    select * from app.staff_agenda(p_from, p_to);
$$;
revoke execute on function public.staff_agenda(date, date) from public, anon;
grant execute on function public.staff_agenda(date, date) to authenticated;

create or replace function public.visa_application_board(p_branch_id uuid default null)
returns table (
    visa_application_id uuid,
    board_status text,
    days_waiting integer,
    booking_id uuid,
    booking_reference text,
    booking_item_id uuid,
    branch_id uuid,
    passenger_id uuid,
    passenger_name text,
    destination_country_code text,
    visa_type_code text,
    application_reference text,
    submitted_on date,
    issued_on date,
    expires_on date,
    travel_start_date date
)
language sql
stable
set search_path = ''
as $$
    select * from app.visa_application_board(p_branch_id);
$$;
revoke execute on function public.visa_application_board(uuid) from public, anon;
grant execute on function public.visa_application_board(uuid) to authenticated;

create or replace function public.lead_conversion_report(p_from date, p_to date)
returns table (
    month_start date,
    lead_source_code text,
    leads bigint,
    quoted_leads bigint,
    booked_leads bigint,
    conversion_rate numeric,
    paid_by_currency jsonb
)
language sql
stable
set search_path = ''
as $$
    select * from app.lead_conversion_report(p_from, p_to);
$$;
revoke execute on function public.lead_conversion_report(date, date) from public, anon;
grant execute on function public.lead_conversion_report(date, date) to authenticated;

create or replace function public.save_customer_segment(
    p_segment_id uuid,
    p_name text,
    p_tag_codes text[] default '{}',
    p_last_trip_min_days integer default null,
    p_last_trip_max_days integer default null,
    p_destination_country_code text default null,
    p_season_months integer[] default '{}',
    p_min_spend numeric default null,
    p_spend_currency_code text default null
)
returns uuid
language sql
set search_path = ''
as $$
    select app.save_customer_segment(p_segment_id, p_name, p_tag_codes, p_last_trip_min_days, p_last_trip_max_days, p_destination_country_code, p_season_months, p_min_spend, p_spend_currency_code);
$$;
revoke execute on function public.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) from public, anon;
grant execute on function public.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) to authenticated;

create or replace function public.archive_customer_segment(p_segment_id uuid)
returns void
language sql
set search_path = ''
as $$
    select app.archive_customer_segment(p_segment_id);
$$;
revoke execute on function public.archive_customer_segment(uuid) from public, anon;
grant execute on function public.archive_customer_segment(uuid) to authenticated;

create or replace function public.segment_customers(p_segment_id uuid)
returns table (
    customer_id uuid,
    full_name text,
    primary_phone text,
    primary_email text,
    marketing_opt_in boolean,
    last_trip_on date,
    spend numeric,
    spend_currency_code text
)
language sql
stable
set search_path = ''
as $$
    select * from app.segment_customers(p_segment_id);
$$;
revoke execute on function public.segment_customers(uuid) from public, anon;
grant execute on function public.segment_customers(uuid) to authenticated;
