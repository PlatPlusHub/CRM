-- The lead clock counts only the hours a branch is open (V1 step 2a).
-- Before this, a lead that arrived at closing time was warned about and reassigned overnight.
-- Hours are kept per branch in public.branch_business_hours (0 = Sunday ... 6 = Saturday) and days off
-- in public.holidays. A branch with no hours set keeps today's behaviour: its clock always runs. A branch whose
-- only rows are marked closed is closed.

alter table public.branch_business_hours
    add constraint branch_business_hours_day_of_week_check check (day_of_week between 0 and 6);

-- The same holiday is kept once, also when two people add it at the same moment; an empty branch is the whole company.
create unique index holidays_one_of_each_idx on public.holidays (tenant_id, branch_id, name, holiday_date) nulls not distinct;

create or replace function app.branch_open_periods(
    p_tenant_id uuid, p_branch_id uuid, p_from timestamptz, p_to timestamptz)
 returns tstzmultirange
 language sql
 stable
 set search_path to ''
as $function$
    with hours as (
        select h.day_of_week, h.opens_at, h.closes_at
        from public.branch_business_hours h
        where h.tenant_id = p_tenant_id and h.branch_id = p_branch_id
          and not h.is_closed and h.opens_at is not null and h.closes_at is not null
    ), probe as (
        -- How far Cairo's clock is ahead of UTC, read once for each day around the question.
        select t as at, (t at time zone 'Africa/Cairo') - (t at time zone 'UTC') as shift
        from generate_series(date_trunc('day', p_from - interval '48 hours', 'UTC'), p_to + interval '48 hours',
                             interval '24 hours') t
    ), parts as (
        -- The stretches of time between two clock changes. A change is looked for hour by hour, only on its own day.
        select c.at as starts, lead(c.at) over (order by c.at) as ends, c.shift
        from (
            select case when n.before is null then n.at else (
                       select min(x) from generate_series(n.at - interval '23 hours', n.at, interval '1 hour') x
                       where (x at time zone 'Africa/Cairo') - (x at time zone 'UTC') = n.shift) end as at, n.shift
            from (select p.at, p.shift, lag(p.shift) over (order by p.at) as before from probe p) n
            where n.before is distinct from n.shift
        ) c
    ), days as (
        -- One day earlier, so a period that runs past midnight still covers the first morning.
        select d::date as day,
               exists (select 1 from public.holidays o
                       where o.tenant_id = p_tenant_id and (o.branch_id is null or o.branch_id = p_branch_id)
                         and (o.holiday_date = d::date
                              or (o.is_recurring and to_char(o.holiday_date, 'MM-DD') = to_char(d, 'MM-DD')))) as is_off
        from generate_series(
            ((p_from at time zone 'Africa/Cairo')::date - 1)::timestamp,
            ((p_to at time zone 'Africa/Cairo')::date)::timestamp,
            interval '1 day') d
    ), spans as (
        -- What the clock on the wall shows. Closing at or before opening means the next day; the same time twice is a
        -- full day. No period opens on a holiday.
        select false as is_off, d.day + h.opens_at as opens,
               case when h.closes_at <= h.opens_at then d.day + 1 else d.day end + h.closes_at as closes
        from days d
        join hours h on h.day_of_week = extract(dow from d.day)::int
        where not d.is_off
        union all
        -- And a holiday also ends the period that began the evening before.
        select true, d.day::timestamp, (d.day + 1)::timestamp
        from days d
        where d.is_off
    ), real_time as (
        -- In real time: an hour the clock shows twice counts twice, and an hour it skips does not count.
        select s.is_off, range_agg(tstzrange((s.opens - p.shift) at time zone 'UTC', (s.closes - p.shift) at time zone 'UTC')
                                   * tstzrange(p.starts, p.ends)) as open
        from spans s cross join parts p
        group by s.is_off
    )
    select case when exists (select 1 from public.branch_business_hours h
                             where h.tenant_id = p_tenant_id and h.branch_id = p_branch_id) then
        (coalesce((select t.open from real_time t where not t.is_off), '{}')
         - coalesce((select t.open from real_time t where t.is_off), '{}'))
        * tstzmultirange(tstzrange(p_from, greatest(p_from, p_to), '[)'))
    end;
$function$;

revoke all on function app.branch_open_periods(uuid, uuid, timestamptz, timestamptz) from public, anon, authenticated;
CREATE OR REPLACE FUNCTION app.process_lead_sla(p_warn_after interval DEFAULT '00:15:00'::interval, p_reassign_after interval DEFAULT '00:30:00'::interval)
 RETURNS TABLE(lead_id uuid, action text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    r record;
    v_cur_id uuid;
    v_cur_user uuid;
    v_cur_at timestamptz;
    v_warned boolean;
    v_elapsed interval;
    v_open tstzmultirange;
    v_next uuid;
    m record;
    v_acted boolean;
    v_notif uuid;
begin
    -- LEAD-5 (202607060800): ONE SLA PASS AT A TIME.
    --
    -- MEASURED: `cron.job` schedules `select app.process_lead_sla()` at `* * * * *`. pg_cron starts
    -- each run on schedule and does NOT wait for the previous one to finish, so any pass that
    -- exceeds sixty seconds runs CONCURRENTLY with its successor. The loop is over every `assigned`
    -- lead in every tenant and does real work per lead, so that is a matter of scale, not of luck.
    --
    -- WHAT ACTUALLY BREAKS, measured per branch rather than asserted for both:
    --   REASSIGNMENT is already protected, and by a constraint rather than by timing.
    --   `lead_assignments_one_current_idx` is UNIQUE on (lead_id) WHERE is_current, so a second
    --   concurrent reassignment of the same lead cannot commit. It fails, and the surrounding
    --   handler records `item_failed` -- degraded and noisy, but never two current assignments.
    --
    --   THE WARNING BRANCH HAS NO SUCH CONSTRAINT. It reads `v_warned` from `events`, then inserts
    --   a `lead_sla_warning` event and one notification per responsible manager. Two passes that
    --   read before either writes BOTH see `v_warned = false` and both write: a duplicate event in
    --   the ledger that the SLA's own idempotency depends on, and duplicate notifications to every
    --   manager. Nothing in the schema forbids it.
    --
    -- THE SMALLEST FIX THAT CLOSES IT IS THE ONE THIS REPOSITORY ALREADY USES. `record_payment`,
    -- `issue_receipt` and `create_invoice` each take `pg_advisory_xact_lock(hashtextextended(...))`
    -- for exactly this class of read-then-write. This is that idiom with the TRY variant, because
    -- the correct behaviour for a scheduled job differs from the correct behaviour for a user
    -- request: a caller who cannot get the lock should WAIT, but a minute-ly job that cannot get the
    -- lock should GIVE UP and let the run already in progress finish. Blocking would queue passes
    -- behind a slow one and make the pile-up worse than the duplicate it prevents.
    --
    -- The lock is transaction-scoped, so it is released on commit or rollback with no unlock path to
    -- forget. It is keyed on the function name and NOT on the tenant: the job's own loop is what
    -- must not overlap, and a per-tenant key would still let two passes interleave inside it.
    --
    -- A skipped pass loses nothing. Every lead is re-examined from durable state on the next minute:
    -- `v_elapsed` is derived from `assigned_at` and `v_warned` from the event ledger, so nothing is
    -- carried in memory between passes and a missed pass is indistinguishable from a slow one.
    if not pg_try_advisory_xact_lock(hashtextextended('app.process_lead_sla', 0)) then
        return;
    end if;

    for r in
        select l.id, l.tenant_id, l.branch_id, l.department_id
        from public.leads l
        where l.lead_status_code = 'assigned'
    loop
        -- SPEC-152 gate awareness. Without this the first restricted tenant raises and the entire
        -- multi-tenant run rolls back -- see that migration's header. Kept as a pre-check because a
        -- gated tenant is a DEFERRAL, not a failure: the next minute's pass retries it.
        if not app.subscription_allows_write(r.tenant_id) then
            continue;
        end if;

        v_acted := false;

        begin
            select la.id, la.assigned_user_id, la.assigned_at
              into v_cur_id, v_cur_user, v_cur_at
            from public.lead_assignments la
            where la.lead_id = r.id and la.is_current
            order by la.assigned_at desc
            limit 1;

            if v_cur_id is not null then
                -- Only opening hours count. While the branch is closed the time is unknown (null), so the
                -- lead is neither warned about nor moved. A branch with no hours set always counts.
                -- The branch that holds the lead now decides, also for the hours before the lead came to it: its people
                -- are the ones who can answer.
                -- Open time is never longer than the time that passed, so a lead younger than both limits
                -- cannot be due and its opening hours are not read.
                v_elapsed := now() - v_cur_at;
                if v_elapsed >= least(p_warn_after, p_reassign_after) then
                    v_open := app.branch_open_periods(r.tenant_id, r.branch_id, least(v_cur_at, now()),
                                                      now() + interval '1 microsecond');
                    v_elapsed := case
                        when v_open is null then v_elapsed
                        when not v_open @> now() then null
                        else (select coalesce(sum(upper(p) - lower(p)), interval '0')
                              from unnest(v_open * tstzmultirange(tstzrange(least(v_cur_at, now()), now()))) p)
                    end;
                end if;
                v_warned := exists (
                    select 1 from public.events e
                    where e.entity_type = 'lead' and e.entity_id = r.id
                      and e.event_type_code = 'lead_sla_warning'
                      and e.created_at >= v_cur_at
                );

                if v_elapsed >= p_reassign_after and v_warned then
                    -- LEAD-3: candidates are those who may WORK a lead, not merely those placed here.
                    select h.user_id into v_next
                    from app.eligible_lead_handlers(
                             r.tenant_id, r.branch_id, r.department_id, v_cur_user) as h(user_id)
                    left join lateral (
                        select max(la2.assigned_at) as last_at
                        from public.lead_assignments la2
                        where la2.assigned_user_id = h.user_id and la2.tenant_id = r.tenant_id
                    ) x on true
                    order by x.last_at asc nulls first, h.user_id asc
                    limit 1;

                    if v_next is not null then
                        update public.lead_assignments
                        set is_current = false, unassigned_at = now()
                        where id = v_cur_id;

                        insert into public.lead_assignments (
                            tenant_id, lead_id, assigned_user_id, assigned_by, assignment_reason,
                            is_current
                        )
                        values (r.tenant_id, r.id, v_next, null, 'SLA auto-reassignment', true);

                        update public.leads
                        set assigned_user_id = v_next, owner_user_id = v_next
                        where id = r.id;

                        perform app.record_event(
                            r.tenant_id, 'lead_reassigned', 'lead', r.id, null, 'assigned',
                            'assigned', 'SLA auto-reassignment (no qualifying interaction)',
                            jsonb_build_object('from_user_id', v_cur_user, 'to_user_id', v_next),
                            'warning'
                        );

                        insert into public.notifications (
                            tenant_id, target_user_id, notification_type_code, title, body,
                            related_entity_type, related_entity_id
                        )
                        values (
                            r.tenant_id, v_next, 'lead_reassigned', 'Lead reassigned to you',
                            'An SLA-overdue lead was reassigned to you.', 'lead', r.id
                        )
                        returning id into v_notif;

                        -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                        -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                        -- this is the only producer that raised a notification without recording how it was
                        -- meant to reach anyone.
                        insert into public.notification_deliveries (
                            tenant_id, notification_id, channel_code, delivery_status_code
                        )
                        values (r.tenant_id, v_notif, 'email', 'pending');

                        -- canon 10: "After another 15 minutes without response: Notify reassigned
                        -- employee. NOTIFY MANAGER. Record reassignment event." `v_next` is excluded
                        -- because they have just been told directly above. The OUTGOING assignee is
                        -- not excluded -- so a manager who was also the assignee still receives the
                        -- team notification. Canon requires no separate notice to a departing
                        -- assignee who is not a manager, and one is not invented here.
                        for m in select app.lead_responsible_managers(
                                            r.tenant_id, r.branch_id, r.department_id, v_next)
                                            as user_id
                        loop
                            insert into public.notifications (
                                tenant_id, target_user_id, notification_type_code, title, body,
                                related_entity_type, related_entity_id
                            )
                            values (
                                r.tenant_id, m.user_id, 'lead_reassigned',
                                'Lead reassigned in your team',
                                'An SLA-overdue lead was reassigned to another employee.',
                                'lead', r.id
                            )
                            returning id into v_notif;

                            -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                            -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                            -- this is the only producer that raised a notification without recording how it was
                            -- meant to reach anyone.
                            insert into public.notification_deliveries (
                                tenant_id, notification_id, channel_code, delivery_status_code
                            )
                            values (r.tenant_id, v_notif, 'email', 'pending');
                        end loop;

                        lead_id := r.id; action := 'reassigned'; v_acted := true; return next;
                    else
                        -- Nobody in this branch and department may work a lead. The lead STAYS --
                        -- parking it with someone who cannot act on it is worse than leaving it with
                        -- someone who has not. LEAD-4: this is now DURABLE, not merely returned.
                        perform app.record_job_finding(
                            'process_lead_sla', 'item_deferred', r.tenant_id, 'lead', r.id, null,
                            null,
                            'SLA reassignment is due but no active user in this branch and '
                            'department holds CLOSE_LEAD');
                        lead_id := r.id; action := 'reassignment_blocked'; v_acted := true;
                        return next;
                    end if;

                elsif v_elapsed >= p_warn_after and not v_warned then
                    perform app.record_event(
                        r.tenant_id, 'lead_sla_warning', 'lead', r.id, null, null, null,
                        'No qualifying interaction within SLA window',
                        jsonb_build_object('assigned_user_id', v_cur_user), 'warning'
                    );

                    insert into public.notifications (
                        tenant_id, target_user_id, notification_type_code, title, body,
                        related_entity_type, related_entity_id
                    )
                    values (
                        r.tenant_id, v_cur_user, 'lead_sla_warning', 'Lead SLA warning',
                        'A lead assigned to you has had no qualifying interaction within the SLA '
                        'window.', 'lead', r.id
                    )
                    returning id into v_notif;

                    -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                    -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                    -- this is the only producer that raised a notification without recording how it was
                    -- meant to reach anyone.
                    insert into public.notification_deliveries (
                        tenant_id, notification_id, channel_code, delivery_status_code
                    )
                    values (r.tenant_id, v_notif, 'email', 'pending');

                    -- canon 04 / canon 10: notify the employee's manager. This is the line that
                    -- never fired, because it used to test only
                    -- `user_role_assignments.branch_id/department_id` -- NULL for every assignment
                    -- `app.assign_user_role` creates by default.
                    for m in select app.lead_responsible_managers(
                                        r.tenant_id, r.branch_id, r.department_id, v_cur_user)
                                        as user_id
                    loop
                        insert into public.notifications (
                            tenant_id, target_user_id, notification_type_code, title, body,
                            related_entity_type, related_entity_id
                        )
                        values (
                            r.tenant_id, m.user_id, 'lead_sla_warning', 'Team lead SLA warning',
                            'A lead in your team has breached its SLA window.', 'lead', r.id
                        )
                        returning id into v_notif;

                        -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                        -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                        -- this is the only producer that raised a notification without recording how it was
                        -- meant to reach anyone.
                        insert into public.notification_deliveries (
                            tenant_id, notification_id, channel_code, delivery_status_code
                        )
                        values (r.tenant_id, v_notif, 'email', 'pending');
                    end loop;

                    lead_id := r.id; action := 'warned'; v_acted := true; return next;
                end if;
            end if;

            -- This lead was handled without raising. Any standing failure for it is now stale.
            -- Deferrals are NOT resolved here: a `reassignment_blocked` lead is re-recorded above on
            -- every due pass, which reopens it, and a lead that becomes handleable resolves through
            -- the reassignment branch instead.
            perform app.resolve_job_finding(
                'process_lead_sla', 'item_failed', r.tenant_id, r.id, null,
                'a later SLA pass processed this lead without error');
            if v_acted and action <> 'reassignment_blocked' then
                perform app.resolve_job_finding(
                    'process_lead_sla', 'item_deferred', r.tenant_id, r.id, null,
                    'the lead was reassigned or warned on a later pass');
            end if;

        exception when others then
            -- SKIP, NEVER RAISE. One lead's failure must not deny every other tenant its SLA
            -- automation for as long as that lead exists. This is reconcile_document_storage's
            -- established pattern, applied to the job that runs every sixty seconds.
            perform app.record_job_finding(
                'process_lead_sla', 'item_failed', r.tenant_id, 'lead', r.id, null,
                sqlstate, sqlerrm);
        end;
    end loop;
end;
$function$;

-- One period as History shows it: a dash when closed, and the seconds only when a time has them.
create function app.branch_period_text(p_is_closed boolean, p_opens_at time, p_closes_at time)
 returns text
 language sql
 immutable
 set search_path to ''
as $function$
    select case when p_is_closed or p_opens_at is null or p_closes_at is null then '-'
                else regexp_replace(p_opens_at::text, ':00$', '') || '-' || regexp_replace(p_closes_at::text, ':00$', '') end;
$function$;
revoke execute on function app.branch_period_text(boolean, time, time) from public, anon, authenticated;

-- A branch's hours in the form History shows them: one text for each day that has a row, a dash for a day marked closed.
create function app.branch_hours_by_day(p_branch_id uuid)
 returns jsonb
 language sql
 stable
 set search_path to ''
as $function$
    select coalesce(jsonb_object_agg('day_' || d.day_of_week, d.hours), '{}'::jsonb)
    from (select h.day_of_week, string_agg(app.branch_period_text(h.is_closed, h.opens_at, h.closes_at),
              ', ' order by h.opens_at, h.closes_at) as hours
          from public.branch_business_hours h
          where h.branch_id = p_branch_id
          group by h.day_of_week) d;
$function$;
revoke execute on function app.branch_hours_by_day(uuid) from public, anon, authenticated;

create or replace function app.set_branch_hours(p_branch_id uuid, p_periods jsonb)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_count integer;
    v_prev jsonb;
    v_next jsonb;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_BRANCHES');
    if p_branch_id is null or p_periods is null or jsonb_typeof(p_periods) <> 'array' then
        raise exception 'a branch and a list of opening periods are required' using errcode = '22023';
    end if;
    if jsonb_array_length(p_periods) > 28 then
        raise exception 'at most 28 opening periods can be set' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_array_elements(p_periods) e
        where coalesce(e ->> 'day', '') !~ '^[0-6]$'
           or coalesce(e ->> 'opens', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$'
           or coalesce(e ->> 'closes', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$') then
        raise exception 'each opening period needs a day from 0 to 6 and two times such as 09:00' using errcode = '22023';
    end if;

    -- The branch row is locked, so two people saving at once leave one whole set, never a mix.
    perform 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant for update;
    if not found then
        raise exception 'branch is not in your tenant' using errcode = '42501';
    end if;

    v_prev := app.branch_hours_by_day(p_branch_id);
    delete from public.branch_business_hours h where h.tenant_id = v_tenant and h.branch_id = p_branch_id;
    insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
    select distinct v_tenant, p_branch_id, (e ->> 'day')::smallint, (e ->> 'opens')::time, (e ->> 'closes')::time, false
    from jsonb_array_elements(p_periods) e;
    get diagnostics v_count = row_count;

    -- One entry for one save, and none when the hours stay as they were.
    v_next := app.branch_hours_by_day(p_branch_id);
    if v_next <> v_prev then
        perform app.record_event(v_tenant, 'branch_hours_changed', 'branch', p_branch_id, null, null, null, null,
            jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return v_count;
end;
$function$;

create or replace function app.remove_holiday(p_holiday_id uuid)
 returns uuid
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    -- Either key is enough, and authorize() also asks for the second sign-in step.
    perform app.authorize(case when app.has_permission('MANAGE_TENANT_SETTINGS') then 'MANAGE_TENANT_SETTINGS' else 'MANAGE_BRANCHES' end);
    delete from public.holidays h where h.id = p_holiday_id and h.tenant_id = v_tenant returning h.id into v_id;
    if v_id is null then
        raise exception 'holiday is not in your tenant' using errcode = '42501';
    end if;
    return v_id;
end;
$function$;

create or replace function public.set_branch_hours(p_branch_id uuid, p_periods jsonb)
 returns integer
 language sql
 set search_path to ''
as $function$ select app.set_branch_hours(p_branch_id => p_branch_id, p_periods => p_periods); $function$;

create or replace function public.remove_holiday(p_holiday_id uuid)
 returns uuid
 language sql
 set search_path to ''
as $function$ select app.remove_holiday(p_holiday_id => p_holiday_id); $function$;

revoke all on function app.set_branch_hours(uuid, jsonb), app.remove_holiday(uuid),
    public.set_branch_hours(uuid, jsonb), public.remove_holiday(uuid) from public, anon, authenticated;
grant execute on function app.set_branch_hours(uuid, jsonb), app.remove_holiday(uuid),
    public.set_branch_hours(uuid, jsonb), public.remove_holiday(uuid) to authenticated;

-- History: these hours and days decide when a lead moves to a colleague, so a change names who made it.
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'branch_hours_changed', 'Branch Hours Changed', 960, true, true),
       (null, 'event_type', 'holiday_changed', 'Holiday Changed', 961, true, true);

-- A signed-in person may also write a single period directly, and that is recorded too. set_branch_hours writes as its
-- owner and records its whole save itself, so one save is never told twice.
create function app.emit_branch_hours_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_prev jsonb := '{}';
    v_next jsonb := jsonb_build_object('day_' || new.day_of_week, app.branch_period_text(new.is_closed, new.opens_at, new.closes_at));
begin
    if tg_op = 'UPDATE' then
        v_prev := jsonb_build_object('day_' || old.day_of_week, app.branch_period_text(old.is_closed, old.opens_at, old.closes_at));
        if old.branch_id <> new.branch_id then
            -- A period moved to another branch left the one and joined the other.
            perform app.record_event(old.tenant_id, 'branch_hours_changed', 'branch', old.branch_id, null, null, null, null,
                jsonb_build_object('previous', v_prev, 'current', '{}'::jsonb), 'info');
            v_prev := '{}';
        end if;
    end if;
    if v_prev <> v_next then
        perform app.record_event(new.tenant_id, 'branch_hours_changed', 'branch', new.branch_id, null, null, null, null,
            jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return null;
end;
$function$;
revoke execute on function app.emit_branch_hours_change() from public, anon, authenticated;

create trigger branch_business_hours_emit_change
    after insert or update on public.branch_business_hours
    for each row when (current_user = 'authenticated') execute function app.emit_branch_hours_change();

-- A holiday is added by a direct write and removed through remove_holiday; the entry belongs to its branch, or to the company.
create function app.emit_holiday_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_row public.holidays := coalesce(new, old);
    v_prev jsonb;
    v_next jsonb;
begin
    if (select auth.uid()) is null then
        return null;
    end if;
    if tg_op <> 'INSERT' then
        v_prev := jsonb_build_object('name', old.name, 'holiday_date', old.holiday_date, 'is_recurring', old.is_recurring, 'branch_id', old.branch_id);
    end if;
    if tg_op <> 'DELETE' then
        v_next := jsonb_build_object('name', new.name, 'holiday_date', new.holiday_date, 'is_recurring', new.is_recurring, 'branch_id', new.branch_id);
    end if;
    if v_prev is distinct from v_next then
        perform app.record_event(v_row.tenant_id, 'holiday_changed',
            case when v_row.branch_id is null then 'tenant' else 'branch' end, coalesce(v_row.branch_id, v_row.tenant_id),
            null, null, null, null, jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return null;
end;
$function$;
revoke execute on function app.emit_holiday_change() from public, anon, authenticated;

create trigger holidays_emit_change
    after insert or update or delete on public.holidays
    for each row execute function app.emit_holiday_change();
