-- Hotel deadlines: when an unconfirmed hotel option runs out, and when free cancellation ends.
-- Both are reminded 48 and 24 hours before, like the ticketing deadline, and shown on the agenda.
-- Forward only: two empty columns, one catalog value, one wider check and two replaced read functions.

alter table public.booking_item_hotel_stays
    add column option_expires_at timestamptz,
    add column free_cancellation_ends_at timestamptz,
    add constraint booking_item_hotel_stays_option_expires_at_check
        check (option_expires_at is null or (option_expires_at at time zone 'Africa/Cairo')::date <= check_in_on),
    add constraint booking_item_hotel_stays_free_cancellation_ends_at_check
        check (free_cancellation_ends_at is null or (free_cancellation_ends_at at time zone 'Africa/Cairo')::date <= check_in_on);

comment on column public.booking_item_hotel_stays.option_expires_at is
    'When the hotel drops the held rooms unless they are confirmed. Reminded only while there is no confirmation number.';
comment on column public.booking_item_hotel_stays.free_cancellation_ends_at is
    'The last moment the stay can be cancelled without a charge.';

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'notification_type', 'hotel_deadline', 'Hotel Deadline', 14, true, true);

alter table public.user_reminder_preferences drop constraint user_reminder_preferences_kind_check;
alter table public.user_reminder_preferences add constraint user_reminder_preferences_kind_check
    check (notification_type_code in ('passport_expiry', 'document_expiry', 'payment_due', 'ticketing_deadline',
                                      'quotation_expiry', 'hotel_deadline'));

CREATE OR REPLACE FUNCTION app.reminders_due()
 RETURNS TABLE(tenant_id uuid, kind text, entity_type text, entity_id uuid, window_key text, title text, body text, owner_ids uuid[], branch_id uuid, department_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    with clock as (
        select (now() at time zone 'Africa/Cairo')::date as today
    ), cfg as (
        select t.id as tenant_id,
               coalesce(s.expiry_lead_days, '{90,30,7}'::integer[]) as expiry_days,
               coalesce(s.payment_lead_days, 7) as payment_days,
               coalesce(s.quotation_lead_days, 2) as quotation_days
        from public.tenants t
        left join public.tenant_settings s on s.tenant_id = t.id
    ), open_booking as (
        select b.id, b.tenant_id, b.booking_reference, b.travel_start_date, b.owner_user_id,
               coalesce(b.owner_branch_id, b.branch_id) as branch_id,
               coalesce(b.owner_department_id, b.department_id) as department_id
        from public.bookings b
        where not b.is_archived
          and b.booking_status_code not in ('completed', 'cancelled', 'void', 'refunded')
    ), open_item as (
        select bi.id, bi.tenant_id, bi.booking_id, coalesce(bi.owner_user_id, b.owner_user_id) as owner_user_id,
               b.booking_reference, b.travel_start_date,
               coalesce(bi.owner_branch_id, b.branch_id) as branch_id,
               coalesce(bi.owner_department_id, b.department_id) as department_id
        from public.booking_items bi
        join open_booking b on b.id = bi.booking_id and b.tenant_id = bi.tenant_id
        where not bi.is_archived and bi.base_status_code not in ('completed', 'cancelled', 'no_show')
    ), traveller as (
        select p.id, p.tenant_id, p.full_name, p.passport_expiry_date, p.visa_expiry_date,
               coalesce(o.branch_id, p.branch_id, cu.branch_id) as branch_id,
               o.owner_ids, o.owner_ids is not null as is_travelling
        from public.passengers p
        left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
        left join lateral (
            select array_agg(distinct i.owner_user_id) as owner_ids,
                   (array_agg(i.branch_id order by i.travel_start_date, i.id))[1] as branch_id
            from public.booking_item_passengers bp
            join open_item i on i.id = bp.booking_item_id and i.tenant_id = bp.tenant_id
            where bp.passenger_id = p.id and bp.tenant_id = p.tenant_id
        ) o on true
        where not p.is_archived
    ), dated as (
        select t.tenant_id, 'passport_expiry' as kind, 'passenger' as entity_type, t.id as entity_id,
               t.passport_expiry_date as due_on, 'Passport expiring' as title,
               'The passport of ' || t.full_name as subject,
               t.owner_ids, t.branch_id, null::uuid as department_id
        from traveller t
        where t.passport_expiry_date is not null
        union all
        -- A visa matters only while its holder is still travelling; most lapse by themselves after the trip.
        select t.tenant_id, 'document_expiry', 'passenger', t.id, v.due_on, 'Visa expiring',
               'The visa of ' || t.full_name, t.owner_ids, t.branch_id, null::uuid
        from traveller t
        cross join lateral (
            select t.visa_expiry_date as due_on
            union
            select a.expires_on
            from public.booking_item_visa_applications a
            join open_item i on i.id = a.booking_item_id and i.tenant_id = a.tenant_id
            where a.passenger_id = t.id and a.tenant_id = t.tenant_id and a.is_active
        ) v
        where t.is_travelling and v.due_on is not null
        union all
        -- A confidential document is named by nothing but its existence.
        select d.tenant_id, 'document_expiry', 'document', d.id, (d.expires_at at time zone 'Africa/Cairo')::date,
               'Document expiring',
               case when d.is_confidential then 'A confidential document' else 'The document ' || d.title end,
               array[d.created_by], l.branch_id, l.department_id
        from public.documents d
        left join lateral (
            select coalesce(b.owner_branch_id, b.branch_id, p.branch_id, cu.branch_id) as branch_id,
                   coalesce(b.owner_department_id, b.department_id) as department_id
            from public.document_links k
            left join public.booking_items bi on bi.id = k.booking_item_id and bi.tenant_id = k.tenant_id
            left join public.bookings b on b.id = coalesce(k.booking_id, bi.booking_id) and b.tenant_id = k.tenant_id
            left join public.passengers p on p.id = k.passenger_id and p.tenant_id = k.tenant_id
            left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
            where k.document_id = d.id and k.tenant_id = d.tenant_id
              and (b.id is not null or p.id is not null)
            order by b.id nulls last, p.id
            limit 1
        ) l on true
        where not d.is_archived and d.lifecycle_status_code = 'active' and d.expires_at is not null
          and not (d.current_version_id is null
                   and exists (select 1 from public.document_versions w where w.document_id = d.id and w.awaiting_file))
    ), owed as (
        select i.id, i.tenant_id, i.booking_id, i.customer_id, i.invoice_number, i.due_date, i.currency_code, i.created_by,
               i.total_amount - coalesce((
                   select sum(coalesce(a.allocated_amount_invoice_currency, a.allocated_amount))
                   from public.payment_allocations a
                   where a.tenant_id = i.tenant_id and a.invoice_id = i.id), 0) as outstanding
        from public.invoices i
        where i.voided_at is null and not i.is_archived
          and i.status_code in ('issued', 'partially_paid', 'overdue')
    )
    -- Passports, visas and documents: the smallest lead-day window that the date has reached.
    select d.tenant_id, d.kind, d.entity_type, d.entity_id, d.due_on || '/' || w.lead_day,
           d.title, d.subject || ' expires on ' || d.due_on || '.',
           d.owner_ids, d.branch_id, d.department_id
    from dated d
    cross join clock c
    join cfg on cfg.tenant_id = d.tenant_id
    cross join lateral (
        select min(u.lead_day) as lead_day
        from unnest(cfg.expiry_days) as u(lead_day)
        where d.due_on - c.today <= u.lead_day
    ) w
    where d.due_on >= c.today and w.lead_day is not null
    union all
    select o.tenant_id, 'payment_due', 'invoice', o.id, o.due_date::text, 'Payment due',
           'Invoice ' || o.invoice_number || ' has ' || to_char(o.outstanding, 'FM999,999,999,999,990.00') || ' '
               || o.currency_code || ' outstanding, due on ' || o.due_date || '.',
           array[coalesce(b.owner_user_id, o.created_by)],
           coalesce(b.owner_branch_id, b.branch_id, cu.branch_id), coalesce(b.owner_department_id, b.department_id)
    from owed o
    cross join clock c
    join cfg on cfg.tenant_id = o.tenant_id
    join public.customers cu on cu.id = o.customer_id and cu.tenant_id = o.tenant_id
    left join public.bookings b on b.id = o.booking_id and b.tenant_id = o.tenant_id
    where o.outstanding > 0 and o.due_date between c.today and c.today + cfg.payment_days
    union all
    -- Travel is close and money is still open. One line per currency: amounts are never added across currencies.
    select b.tenant_id, 'payment_due', 'booking', b.id, b.travel_start_date::text, 'Unpaid balance before travel',
           'Booking ' || b.booking_reference || ' travels on ' || b.travel_start_date || ' with '
               || m.balances || ' outstanding.',
           array[b.owner_user_id], b.branch_id, b.department_id
    from open_booking b
    cross join clock c
    join cfg on cfg.tenant_id = b.tenant_id
    cross join lateral (
        select string_agg(to_char(x.amount, 'FM999,999,999,999,990.00') || ' ' || x.currency_code, ' and '
                          order by x.currency_code) as balances
        from (select o.currency_code, sum(o.outstanding) as amount
              from owed o
              where o.booking_id = b.id and o.tenant_id = b.tenant_id and o.outstanding > 0
              group by o.currency_code) x
    ) m
    where m.balances is not null and b.travel_start_date between c.today and c.today + cfg.payment_days
    union all
    -- One reminder per booking item and deadline, however many segments and travellers share it.
    select i.tenant_id, 'ticketing_deadline', 'booking_item', i.id,
           extract(epoch from g.ticketing_deadline_at)::bigint || '/' || w.hours,
           'Ticketing deadline',
           'Booking ' || i.booking_reference || ' has ' || g.segments || ' flight segment(s) without a ticket number. The deadline is '
               || to_char(g.ticketing_deadline_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.',
           array[i.owner_user_id], i.branch_id, i.department_id
    from (
        select s.tenant_id, s.booking_item_id, s.ticketing_deadline_at, count(*) as segments
        from public.booking_item_flight_segments s
        where s.is_active and s.ticket_number is null
          and s.ticketing_deadline_at > now() and s.ticketing_deadline_at <= now() + interval '48 hours'
        group by s.tenant_id, s.booking_item_id, s.ticketing_deadline_at
    ) g
    join open_item i on i.id = g.booking_item_id and i.tenant_id = g.tenant_id
    cross join lateral (
        select case when g.ticketing_deadline_at <= now() + interval '24 hours' then 24 else 48 end as hours
    ) w
    union all
    -- One reminder per booking item, sort of deadline and moment, however many stays share it. The window key names the
    -- stays it told about, so a stay that gets the same deadline afterwards is told in a reminder of its own, and a stay
    -- that leaves does not repeat the rest. The log's index holds about 2,700 bytes a row and an id takes 37, so one
    -- reminder names 40 stays at most and a larger group gets several.
    select i.tenant_id, 'hotel_deadline', 'booking_item', i.id,
           g.told_window || g.stays,
           case g.deadline when 'option' then 'Hotel option running out' else 'Free cancellation ending' end,
           'Booking ' || i.booking_reference || ', ' || g.hotels
               || case g.deadline when 'option' then ': the rooms are not confirmed and the option ends '
                                  else ': free cancellation ends ' end
               || to_char(g.due_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.',
           array[i.owner_user_id], i.branch_id, i.department_id
    from (
        select n.tenant_id, n.booking_item_id, n.deadline, n.due_at, n.told_window,
               string_agg(distinct n.hotel_name, ', ' order by n.hotel_name) as hotels,
               string_agg(n.id::text, ',' order by n.id) as stays
        from (
            select h.tenant_id, h.booking_item_id, h.id, h.hotel_name, d.deadline, d.due_at, w.told_window,
                   (row_number() over (partition by h.tenant_id, h.booking_item_id, d.deadline, d.due_at order by h.hotel_name, h.id) - 1) / 40 as part
            from public.booking_item_hotel_stays h
            cross join lateral (values ('option', case when h.confirmation_number is null then h.option_expires_at end),
                                       ('cancellation', h.free_cancellation_ends_at)) as d(deadline, due_at)
            cross join lateral (
                select d.deadline || '/' || extract(epoch from d.due_at)::bigint || '/'
                           || case when d.due_at <= now() + interval '24 hours' then 24 else 48 end || '/' as told_window
            ) w
            where h.is_active and d.due_at > now() and d.due_at <= now() + interval '48 hours'
              and not exists (
                  select 1 from public.reminder_log l
                  where l.tenant_id = h.tenant_id and l.notification_type_code = 'hotel_deadline'
                    and l.entity_type = 'booking_item' and l.entity_id = h.booking_item_id
                    and starts_with(l.window_key, w.told_window) and strpos(l.window_key, h.id::text) > 0)
        ) n
        group by n.tenant_id, n.booking_item_id, n.deadline, n.due_at, n.told_window, n.part
    ) g
    join open_item i on i.id = g.booking_item_id and i.tenant_id = g.tenant_id
    union all
    select q.tenant_id, 'quotation_expiry', 'quotation', q.id, extract(epoch from q.valid_until)::bigint::text,
           'Quotation expiring',
           'Quotation ' || q.quotation_number || ' is valid until '
               || to_char(q.valid_until at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time and has no answer yet.',
           array[q.owner_user_id], q.owner_branch_id, q.owner_department_id
    from public.quotations q
    cross join clock c
    join cfg on cfg.tenant_id = q.tenant_id
    where not q.is_archived and q.quotation_status_code = 'sent' and q.valid_until > now()
      and (q.valid_until at time zone 'Africa/Cairo')::date <= c.today + cfg.quotation_days;
$function$;

CREATE OR REPLACE FUNCTION app.staff_agenda(p_from date, p_to date)
 RETURNS TABLE(agenda_on date, starts_at timestamp with time zone, kind text, title text, reference text, entity_type text, entity_id uuid, booking_id uuid, amount numeric, currency_code text, open_checks integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
                   (select count(*)::integer from app.booking_departure_checklist(b.id) c
                    -- A line the reader may not see is not called open, as the light and the checklist do.
                    where not c.is_ok and c.reason_code is distinct from 'not_visible') end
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
        select distinct null::date, d.due_at, d.kind, h.hotel_name, i.booking_reference, 'booking', i.booking_id, i.booking_id,
               null::numeric, null::text, null::integer
        from public.booking_item_hotel_stays h
        join live_item i on i.id = h.booking_item_id
        cross join lateral (values
            ('hotel_option_deadline', case when h.confirmation_number is null then h.option_expires_at end),
            ('hotel_cancellation_deadline', h.free_cancellation_ends_at)) as d(kind, due_at)
        where h.is_active and d.due_at >= v_lo and d.due_at < v_hi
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
          and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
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
$function$;
