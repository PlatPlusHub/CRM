-- SPEC-369 (F4 item 3): the activity log: who did what and when, one page at a time.
--
-- FOUND. public.events already records account activation, deactivation, role and permission changes and every business
-- write. Reading it follows VIEW_ALL_BRANCHES or one's own actions; there is no key for the log itself and no read
-- that filters it by person, type, record and date.
--
-- THE SHAPE. A new key VIEW_AUDIT_LOG for owner and ceo. app.activity_log reads the caller's company only, newest
-- first, paged by the event number, so a page never shifts when new events arrive. The payload is not returned: it can
-- carry amounts the reader's other keys may not cover.

insert into public.permissions (key, name, description, capability_group, action_kind, is_system, is_active)
values ('VIEW_AUDIT_LOG', 'View the activity log',
        'Read who did what and when across the whole company, with the person, action, record and date.',
        'Organization', 'view', true, true);

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r cross join public.permissions p
where p.key = 'VIEW_AUDIT_LOG' and r.code in ('owner', 'ceo');

create index events_tenant_actor_seq_idx on public.events (tenant_id, actor_user_id, seq desc);

create or replace function app.activity_log(p_user_id uuid, p_event_type_code text, p_entity_type text, p_entity_id uuid,
                                            p_from date, p_to date, p_before bigint, p_limit integer)
returns table (seq bigint, created_at timestamptz, event_type_code text, severity_code text, actor_user_id uuid,
               actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('VIEW_AUDIT_LOG');
    if coalesce(p_limit, 50) not between 1 and 1000 then
        raise exception 'a page holds 1 to 1000 rows' using errcode = '22023';
    end if;
    return query
    select e.seq, e.created_at, e.event_type_code, e.severity_code, e.actor_user_id, u.full_name, e.entity_type,
           e.entity_id, e.previous_state, e.new_state, e.reason
    from public.events e
    left join public.users u on u.tenant_id = e.tenant_id and u.id = e.actor_user_id
    where e.tenant_id = v_tenant
      and (p_before is null or e.seq < p_before)
      and (p_user_id is null or e.actor_user_id = p_user_id)
      and (p_event_type_code is null or e.event_type_code = p_event_type_code)
      and (p_entity_type is null or e.entity_type = p_entity_type)
      and (p_entity_id is null or e.entity_id = p_entity_id)
      and (p_from is null or e.created_at >= (p_from::timestamp at time zone 'Africa/Cairo'))
      and (p_to is null or e.created_at < ((p_to + 1)::timestamp at time zone 'Africa/Cairo'))
    order by e.seq desc
    limit coalesce(p_limit, 50);
end;
$$;
comment on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) is
    'The caller''s company events, newest first; p_before is the last event number of the page before. Needs VIEW_AUDIT_LOG.';

create or replace function public.activity_log(p_user_id uuid default null, p_event_type_code text default null,
                                               p_entity_type text default null, p_entity_id uuid default null,
                                               p_from date default null, p_to date default null,
                                               p_before bigint default null, p_limit integer default 50)
returns table (seq bigint, created_at timestamptz, event_type_code text, severity_code text, actor_user_id uuid,
               actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)
language sql
stable
set search_path = ''
as $$
    select * from app.activity_log(p_user_id, p_event_type_code, p_entity_type, p_entity_id, p_from, p_to, p_before, p_limit);
$$;
revoke execute on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) from public, anon;
grant execute on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) to authenticated;
revoke execute on function public.activity_log(uuid, text, text, uuid, date, date, bigint, integer) from public, anon;
grant execute on function public.activity_log(uuid, text, text, uuid, date, date, bigint, integer) to authenticated;
