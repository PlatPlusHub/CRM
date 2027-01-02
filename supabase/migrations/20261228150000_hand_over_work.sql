-- Handing over a leaving employee's open work, in one step.
--
-- Leads, services and tasks already move one at a time through app.reassign_lead, app.reassign_booking_item and
-- app.assign_task. This moves everything open that a colleague owns to one other colleague, all of it or none, through
-- those same functions, as the caller: every key, row rule and event stays theirs, so it opens no new way to anything.
-- A complaint and a service request keep the person who filed them (20261011090000, 20261010120000): their department and
-- its managers already read and finish them, so they are not moved and not counted.
-- What an employee sold stays sold by them (sales_owner_user_id), so a handover never moves their commission.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'work_handed_over', 'Work Handed Over', 955, true, true);

-- What is open in a colleague's name, as far as the caller may read it: the one definition the count and the move share.
create function app.open_work(p_user_id uuid)
returns table (kind text, id uuid)
language sql
stable
set search_path = ''
as $$
    select 'lead', l.id from public.leads l
     where l.tenant_id = app.current_tenant_id() and l.assigned_user_id = p_user_id and not l.is_archived
       and l.lead_status_code not in ('won', 'converted', 'lost', 'spam', 'duplicate')
    union all
    select 'quotation', q.id from public.quotations q
     where q.tenant_id = app.current_tenant_id() and q.owner_user_id = p_user_id and not q.is_archived
       and q.quotation_status_code in ('draft', 'sent')
    union all
    select 'booking', b.id from public.bookings b
     where b.tenant_id = app.current_tenant_id() and b.owner_user_id = p_user_id and not b.is_archived
       and b.booking_status_code not in ('void', 'refunded', 'completed', 'cancelled')
    union all
    select 'service', i.id from public.booking_items i
     where i.tenant_id = app.current_tenant_id() and p_user_id in (i.owner_user_id, i.operational_owner_user_id) and not i.is_archived
       and i.base_status_code not in ('completed', 'cancelled', 'no_show')
    union all
    select 'task', t.id from public.tasks t
     where t.tenant_id = app.current_tenant_id() and t.owner_user_id = p_user_id and not t.is_archived
       and t.task_status_code not in ('completed', 'cancelled')
    union all
    select 'conversation', c.id from public.conversations c
     where c.tenant_id = app.current_tenant_id() and c.owner_user_id = p_user_id and c.conversation_status_code <> 'closed';
$$;

create function app.open_work_counts(p_user_id uuid)
returns table (kind text, open_count bigint)
language sql
stable
set search_path = ''
as $$ select w.kind, count(*) from app.open_work(p_user_id) w group by w.kind order by w.kind $$;

create function app.hand_over_work(p_from_user_id uuid, p_to_user_id uuid, p_reason text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_from   text;
    v_to     text;
    v_why    text := btrim(coalesce(p_reason, ''));
    v_work   record;
    v_moved  jsonb := '{}';
    v_total  bigint := 0;
    v_held   text[];
    v_kind   text;
    v_table  text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = '42501';
    end if;
    perform app.authorize('MANAGE_USERS');
    if not app.can_reach_user(p_from_user_id) then
        raise exception 'permission denied: the user is outside the part of the organisation you manage' using errcode = '42501';
    end if;
    if v_why = '' then
        raise exception 'handing work over requires a reason' using errcode = '23514';
    end if;
    if p_to_user_id is not distinct from p_from_user_id then
        raise exception 'work is handed to another employee' using errcode = '23514';
    end if;
    -- The new owner stays active until this commits, and two handovers of one person's work follow each other.
    select u.full_name into v_to from public.users u
     where u.id = p_to_user_id and u.tenant_id = v_tenant and u.is_active
       for share;
    if not found then
        raise exception 'the new owner is not an active user in your tenant' using errcode = '42501';
    end if;
    select u.full_name into v_from from public.users u where u.id = p_from_user_id and u.tenant_id = v_tenant;
    perform pg_advisory_xact_lock(hashtextextended('hand_over_work:' || p_from_user_id::text, 0));
    -- Hold everything found, in the order it is moved below, then look again: work a colleague gave to someone else meanwhile is
    -- not taken from that person. Only what is held moves; work that arrives later is seen at the end, and then nothing moves.
    -- A piece of work is its kind and its id: two tables may hold the same id.
    v_held := array(select w.kind || ' ' || w.id from app.open_work(p_from_user_id) w order by 1);
    for v_kind, v_table in values ('booking', 'bookings'), ('conversation', 'conversations'), ('lead', 'leads'), ('quotation', 'quotations'),
                                  ('service', 'booking_items'), ('task', 'tasks') loop
        execute format('select 1 from public.%I x where x.id in (select split_part(h, '' '', 2)::uuid from unnest($1) h where split_part(h, '' '', 1) = $2)
                        order by x.id for no key update', v_table) using v_held, v_kind;
    end loop;
    if v_held is distinct from array(select w.kind || ' ' || w.id from app.open_work(p_from_user_id) w order by 1) then
        raise exception 'the work of this colleague changed while it was being handed over; nothing moved, try again';
    end if;

    -- A service keeps the reason of its last move and asks for a different one each time, so the two names are part of it.
    v_why := v_why || ' (' || v_from || ' > ' || v_to || ')';
    for v_work in select w.kind, w.id from app.open_work(p_from_user_id) w where w.kind || ' ' || w.id = any (v_held) order by w.kind, w.id loop
        case v_work.kind
            when 'lead' then
                perform app.reassign_lead(v_work.id, p_to_user_id, v_why);
            when 'service' then
                perform app.reassign_booking_item(v_work.id, v_why,
                    p_owner_user_id => case when i.owner_user_id = p_from_user_id then p_to_user_id end,
                    p_operational_owner_user_id => case when i.operational_owner_user_id = p_from_user_id then p_to_user_id end)
                from public.booking_items i where i.id = v_work.id and i.tenant_id = v_tenant;
            when 'task' then
                perform app.assign_task(v_work.id, p_to_user_id, p_reason => v_why);
            when 'booking' then
                update public.bookings set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
            when 'quotation' then
                update public.quotations set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
            when 'conversation' then
                update public.conversations set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
        end case;
        v_moved := jsonb_set(v_moved, array[v_work.kind], coalesce(v_moved -> v_work.kind, '[]') || to_jsonb(v_work.id));
        v_total := v_total + 1;
    end loop;
    -- A row the caller may read but not change is skipped by its row rule without an error, so the move is checked.
    if exists (select 1 from app.open_work(p_from_user_id)) then
        raise exception 'the work of this colleague changed while it was being handed over; nothing moved, try again';
    end if;
    if v_total > 0 then
        perform app.record_event(v_tenant, 'work_handed_over', 'user', p_from_user_id, app.current_user_id(), null, null, btrim(p_reason),
            jsonb_build_object('to_user_id', p_to_user_id, 'moved', v_moved), 'info');
    end if;
    return v_total;
end;
$$;

create function public.open_work_counts(p_user_id uuid)
returns table (kind text, open_count bigint)
language sql
stable
set search_path = ''
as $$ select * from app.open_work_counts(p_user_id) $$;

create function public.hand_over_work(p_from_user_id uuid, p_to_user_id uuid, p_reason text)
returns bigint
language sql
set search_path = ''
as $$ select app.hand_over_work(p_from_user_id, p_to_user_id, p_reason) $$;

-- The handover runs as its caller, so the caller must be able to ask whether they manage the leaver: a yes or no about their
-- own reach in their own company, in a schema the API does not serve.
grant execute on function app.can_reach_user(uuid) to authenticated;
revoke execute on function app.open_work(uuid), app.open_work_counts(uuid), app.hand_over_work(uuid, uuid, text),
    public.open_work_counts(uuid), public.hand_over_work(uuid, uuid, text) from public, anon;
grant execute on function app.open_work(uuid), app.open_work_counts(uuid), app.hand_over_work(uuid, uuid, text),
    public.open_work_counts(uuid), public.hand_over_work(uuid, uuid, text) to authenticated;
