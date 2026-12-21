-- SPEC-366 (F2, plan rows 1, 9, 12, 13): staff are reminded before a date costs them something, once per window.
--
-- FOUND. app.expiring_documents lists what expires, but only for a person who opens the screen; nothing reminds
-- anyone of a passport, a visa, a payment due before travel, a ticketing deadline or a quotation about to lapse.
-- A flight segment had no place for its ticketing deadline, and a sent quotation could not be given more time.
--
-- THE SHAPE.
--   * app.reminders_due(): every reminder that is due now, as rows. It reads; it writes nothing.
--   * app.process_reminders(): hourly. Per row: one staff notification with a pending email delivery per recipient,
--     and one reminder_log row. The log's unique key is what makes a reminder fire once.
--   * The window key carries the date itself, so a renewed passport, a moved due date or a renewed quotation is
--     reminded again, and a date first met inside a late window fires that window only.
--   * Recipients: the active owner of the work; if there is none, the active managers of its branch or department;
--     if there is none, the reminder is recorded as deferred work and retried by the next pass.
--   * app.renew_quotation(): a later validity date on a sent quotation, under SEND_QUOTATION.
--
-- NOT DONE. Nothing is sent to a customer.

-- The one new event.
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'quotation_renewed', 'Quotation Renewed', 942, true, true);

alter table public.booking_item_flight_segments
    add column ticketing_deadline_at timestamptz,
    add constraint booking_item_flight_segments_ticketing_deadline_check
        check (ticketing_deadline_at is null or ticketing_deadline_at <= departs_at);
comment on column public.booking_item_flight_segments.ticketing_deadline_at is
    'When the airline drops the reservation unless a ticket is issued. Staff are reminded 48 and 24 hours before, while no ticket number is stored.';

create table public.reminder_log (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    notification_type_code text not null,
    entity_type text not null,
    entity_id uuid not null,
    window_key text not null,
    recipient_count integer not null,
    created_at timestamptz not null default now(),
    constraint reminder_log_once_per_window_key unique (tenant_id, notification_type_code, entity_type, entity_id, window_key),
    constraint reminder_log_recipient_count_check check (recipient_count >= 0)
);
comment on table public.reminder_log is
    'Which reminder was handled for which window, so it fires once. recipient_count 0 means every recipient had switched the kind off. Written only by app.process_reminders.';

create trigger reminder_log_enforce_catalog_codes before insert or update on public.reminder_log
    for each row execute function app.enforce_catalog_codes('notification_type_code', 'notification_type');
create trigger reminder_log_enforce_entity_reference before insert or update on public.reminder_log
    for each row execute function app.enforce_entity_reference('entity_type', 'entity_id');
create trigger reminder_log_enforce_subscription_write_gate before insert or update or delete on public.reminder_log
    for each row execute function app.enforce_subscription_write_gate();

alter table public.reminder_log enable row level security;
create policy platform_only on public.reminder_log for all to authenticated using (false) with check (false);
revoke all on table public.reminder_log from anon, authenticated;

create or replace function app.reminders_due()
returns table (
    tenant_id uuid,
    kind text,
    entity_type text,
    entity_id uuid,
    window_key text,
    title text,
    body text,
    owner_ids uuid[],
    branch_id uuid,
    department_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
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
$$;
revoke execute on function app.reminders_due() from public, anon, authenticated;
grant execute on function app.reminders_due() to service_role;
comment on function app.reminders_due() is
    'Every staff reminder due now, for all tenants, whether or not it was already handled. Read only by app.process_reminders.';

create or replace function app.process_reminders()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    r record;
    v_users uuid[];
    v_sent integer;
    v_done integer := 0;
begin
    -- One pass at a time: pg_cron starts the next run even while this one is still working.
    if not pg_try_advisory_xact_lock(hashtextextended('app.process_reminders', 0)) then
        return 0;
    end if;

    for r in
        select d.* from app.reminders_due() d
        where not exists (
            select 1 from public.reminder_log l
            where l.tenant_id = d.tenant_id and l.notification_type_code = d.kind
              and l.entity_type = d.entity_type and l.entity_id = d.entity_id and l.window_key = d.window_key)
        order by d.tenant_id, d.kind, d.entity_id, d.window_key
    loop
        -- A lapsed tenant is deferred, not failed: a later pass picks the reminder up while it is still due.
        if not app.subscription_allows_write(r.tenant_id) then
            continue;
        end if;

        begin
            v_users := array(
                select u.id from public.users u
                where u.tenant_id = r.tenant_id and u.is_active and u.id = any (r.owner_ids));
            if cardinality(v_users) = 0 then
                v_users := array(
                    select u.id
                    from app.lead_responsible_managers(r.tenant_id, r.branch_id, r.department_id, null) as m(user_id)
                    join public.users u on u.id = m.user_id and u.tenant_id = r.tenant_id
                    where u.is_active);
            end if;

            if cardinality(v_users) = 0 then
                perform app.record_job_finding('process_reminders/' || r.kind, 'item_deferred', r.tenant_id,
                    r.entity_type, r.entity_id, null, null,
                    'a reminder is due but its work has no active owner and its branch has no active manager');
                continue;
            end if;

            with told as (
                insert into public.notifications (tenant_id, target_user_id, notification_type_code, title, body,
                                                  related_entity_type, related_entity_id)
                select r.tenant_id, u.id, r.kind, r.title, r.body, r.entity_type, r.entity_id
                from unnest(v_users) as u(id)
                where not exists (
                    select 1 from public.user_reminder_preferences p
                    where p.tenant_id = r.tenant_id and p.user_id = u.id
                      and p.notification_type_code = r.kind and not p.is_enabled)
                returning id
            )
            insert into public.notification_deliveries (tenant_id, notification_id, channel_code, delivery_status_code)
            select r.tenant_id, told.id, 'email', 'pending' from told;
            get diagnostics v_sent = row_count;

            insert into public.reminder_log (tenant_id, notification_type_code, entity_type, entity_id, window_key, recipient_count)
            values (r.tenant_id, r.kind, r.entity_type, r.entity_id, r.window_key, v_sent);

            if r.kind in ('passport_expiry', 'document_expiry') then
                perform app.record_event(r.tenant_id,
                    case r.kind when 'passport_expiry' then 'passenger_passport_expiry_warning' else 'document_expiry_warning' end,
                    r.entity_type, r.entity_id, null, null, null, null,
                    jsonb_build_object('window', r.window_key, 'recipient_count', v_sent), 'warning');
            end if;
            v_done := v_done + 1;
        exception when others then
            perform app.record_job_finding('process_reminders/' || r.kind, 'item_failed', r.tenant_id,
                r.entity_type, r.entity_id, null, sqlstate, sqlerrm);
        end;
    end loop;

    -- What this pass did not record again was handled, or is no longer due.
    update public.scheduled_job_findings f
    set resolved_at = now(), resolution_note = 'a later pass handled this reminder, or it is no longer due'
    where f.job_name like 'process\_reminders/%' and f.resolved_at is null and f.last_seen_at < now();

    return v_done;
end;
$$;
revoke execute on function app.process_reminders() from public, anon, authenticated;
grant execute on function app.process_reminders() to service_role;

do $$
begin
    if exists (select 1 from cron.job where jobname = 'staff-reminders') then
        perform cron.unschedule('staff-reminders');
    end if;
    perform cron.schedule('staff-reminders', '5 * * * *', 'select app.process_reminders()');
end;
$$;

create or replace function app.renew_quotation(p_quotation_id uuid, p_valid_until timestamptz)
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_q record;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    select * into v_q from public.quotations q
    where q.id = p_quotation_id and q.tenant_id = v_tenant
    for update;
    if not found then
        raise exception 'quotation is not in your tenant' using errcode = 'P0001';
    end if;
    perform app.authorize('SEND_QUOTATION');
    if v_q.quotation_status_code <> 'sent' then
        raise exception 'only a sent quotation can be renewed, this one is %', v_q.quotation_status_code using errcode = '23514';
    end if;
    if p_valid_until is null or not isfinite(p_valid_until) or p_valid_until <= now() or p_valid_until <= v_q.valid_until then
        raise exception 'the new validity must be a future date later than the current one' using errcode = '22023';
    end if;

    update public.quotations set valid_until = p_valid_until where id = p_quotation_id and tenant_id = v_tenant;
    perform app.record_event(v_tenant, 'quotation_renewed', 'quotation', p_quotation_id, app.current_user_id(),
        v_q.quotation_status_code, v_q.quotation_status_code, null,
        jsonb_build_object('quotation_number', v_q.quotation_number, 'previous_valid_until', v_q.valid_until,
                           'valid_until', p_valid_until), 'info');
    return p_quotation_id;
end;
$$;
revoke execute on function app.renew_quotation(uuid, timestamptz) from public, anon;
grant execute on function app.renew_quotation(uuid, timestamptz) to authenticated;

create or replace function public.renew_quotation(p_quotation_id uuid, p_valid_until timestamptz)
returns uuid
language sql
set search_path = ''
as $$
    select app.renew_quotation(p_quotation_id, p_valid_until);
$$;
revoke execute on function public.renew_quotation(uuid, timestamptz) from public, anon;
grant execute on function public.renew_quotation(uuid, timestamptz) to authenticated;
