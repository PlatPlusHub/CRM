-- A customer opens the trip by a private link, without signing in (V1 step 3).
--
-- The first thing a signed-out visitor can read. Everything about it is therefore narrow: one function, which takes the
-- code and returns a fixed list of fields; no table is opened to anon, and the function writes nothing.
-- * The code is 128 random bits, shown once to the person who makes it. Only its SHA-256 is stored, so neither a backup
--   nor a member who reads the table can open a trip with it.
-- * A wrong, ended, stopped or switched-off link gives one and the same answer: null.
-- * Never returned: names, passport data, prices, cost, supplier, balance, notes, booking or ticket references. Whoever
--   holds the address has the access, so the page must not identify a person or let anyone act on the booking.
-- * A link belongs to the customer it was made for: when the booking passes to another customer, its links stop for good.
--   So do all of a company's links when it switches the feature off: switching it on again opens no old address.
-- * No limit on wrong tries is added: 128 random bits cannot be guessed, and each try is one unique-index lookup.

create table public.trip_links (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_id uuid not null,
    code_hash bytea not null check (octet_length(code_hash) = 32),
    ends_at timestamptz not null,
    created_by uuid,
    created_at timestamptz not null default now(),
    stopped_at timestamptz,
    constraint trip_links_code_hash_key unique (code_hash),
    constraint trip_links_booking_fkey foreign key (tenant_id, booking_id)
        references public.bookings (tenant_id, id) on delete restrict,
    constraint trip_links_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);

comment on table public.trip_links is
    'Private links a customer opens a trip with. Holds only the hash of each code. Written only by app.create_trip_link and app.stop_trip_links, and stopped with its customer or the feature; read by a signed-out visitor only through public.trip_by_link.';

create index trip_links_booking_idx on public.trip_links (tenant_id, booking_id);
create index trip_links_created_by_idx on public.trip_links (tenant_id, created_by);

create trigger trip_links_derive_created_by before insert on public.trip_links
    for each row execute function app.derive_created_by();
-- Not on update: the one update is stopping, and a link in the wrong hands must be stoppable whatever the company
-- has paid, as a member's access is (test 35).
create trigger trip_links_enforce_subscription_write_gate before insert or delete on public.trip_links
    for each row execute function app.enforce_subscription_write_gate();

-- The locks below make two changes wait for each other, and the one that waited then reads what the other saved. That holds
-- for the ordinary "read committed" transactions of the app; under a stricter level the later one goes on reading the older
-- picture, and a link could outlive the switch or its customer. So these three writes are refused there.
create function app.refuse_older_picture()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
    if current_setting('transaction_isolation') not in ('read committed', 'read uncommitted') then
        raise exception 'trip links change only in a read committed transaction' using errcode = '0A000';
    end if;
end;
$$;
revoke all on function app.refuse_older_picture() from public, anon, authenticated;

-- The table's own door: no link is made for a booking that is over, or while the company's switch is off, whatever
-- function writes it. The share lock on the company and the lock of app.stop_trip_links_of_switched_feature make the two
-- wait for each other: a link is either saved before the switch goes off, and stopped by it, or it meets the new switch.
create function app.guard_trip_link_booking_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_status text;
    v_archived boolean;
begin
    perform app.refuse_older_picture();
    select b.booking_status_code, b.is_archived into v_status, v_archived
    from public.bookings b
    where b.id = new.booking_id and b.tenant_id = new.tenant_id;
    if v_archived or v_status in ('cancelled', 'void', 'refunded') then
        raise exception 'a % booking cannot be shared', case when v_archived then 'archived' else v_status end
            using errcode = '22023';
    end if;
    perform 1 from public.tenants t where t.id = new.tenant_id for share;
    if exists (
        select 1 from public.tenant_features f
        join public.permissions p on p.id = f.permission_id and p.key = 'SHARE_TRIP_LINK'
        where f.tenant_id = new.tenant_id and not f.is_enabled
    ) then
        raise exception 'the company has switched trip links off' using errcode = '42501';
    end if;
    return new;
end;
$$;
revoke all on function app.guard_trip_link_booking_state() from public, anon, authenticated;
create trigger trip_links_guard_booking_state before insert on public.trip_links
    for each row execute function app.guard_trip_link_booking_state();

-- A member sees the links of the bookings the member can see; the hash is granted to nobody.
alter table public.trip_links enable row level security;
create policy scope_read on public.trip_links for select to authenticated
    using (tenant_id = (select app.current_tenant_id())
        and exists (select 1 from public.bookings b where b.id = booking_id and b.tenant_id = trip_links.tenant_id offset 0));
revoke all on table public.trip_links from anon, authenticated;
grant select (id, tenant_id, booking_id, ends_at, created_by, created_at, stopped_at)
    on public.trip_links to authenticated;

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'trip_link_created', 'Trip Link Created', 950, true, true),
       (null, 'event_type', 'trip_links_stopped', 'Trip Links Stopped', 951, true, true);

-- Its own key, so a company can switch the feature off, or a person's right to it, like every other one. The roles that
-- create bookings start with it.
insert into public.permissions (key, name, description, capability_group, action_kind, is_system, is_active)
values ('SHARE_TRIP_LINK', 'Share a trip link', 'Make and stop the private link a customer opens the trip with.',
        'Booking', 'manage', true, true);
insert into public.role_permissions (role_id, permission_id)
select rp.role_id, n.id
from public.role_permissions rp
join public.permissions p on p.id = rp.permission_id and p.key = 'CREATE_BOOKING'
cross join public.permissions n
where n.key = 'SHARE_TRIP_LINK';

-- The two functions below run above the row rules, and a signed-in person may call them, so they ask the bookings' own rule
-- themselves. This is that rule (policy scope_isolation on public.bookings), word for word; test 240 fails when it changes.
create function app.booking_in_caller_scope(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.bookings b
        where b.id = p_booking_id
          and b.tenant_id = (select app.current_tenant_id())
          and ((select app.has_tenant_wide_read())
               or (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
               or (select app.current_user_id()) = b.owner_user_id
               or (b.branch_id in (select app.visible_branch_ids())
                   and ((select app.has_permission('VIEW_BRANCH_DATA'))
                        or ((select app.has_permission('VIEW_DEPARTMENT_RECORDS'))
                            and b.department_id in (select app.visible_department_ids()))))));
$$;
revoke all on function app.booking_in_caller_scope(uuid) from public, anon, authenticated;

create function app.store_trip_link(p_booking_id uuid, p_ends_on date)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_today date := (now() at time zone 'Africa/Cairo')::date;
    v_code text := encode(extensions.gen_random_bytes(16), 'hex');
    v_bk record;
    v_ends date;
    v_link uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('SHARE_TRIP_LINK');

    -- The lock keeps the booking's state as the table's guard reads it, and its customer, until the link is saved.
    select id, coalesce(travel_end_date, travel_start_date) as last_day into v_bk
    from public.bookings
    where id = p_booking_id and tenant_id = v_tenant
    for share;
    if not found or not app.booking_in_caller_scope(p_booking_id) then
        raise exception 'booking is not in your tenant';
    end if;
    -- Without a chosen day the link lives as long as the trip, or 30 days when the trip has no day ahead.
    v_ends := coalesce(p_ends_on, case when v_bk.last_day >= v_today then v_bk.last_day end, v_today + 30);
    if v_ends < v_today or v_ends > v_today + 366 then
        raise exception 'the link must end between today and one year from today' using errcode = '22023';
    end if;

    insert into public.trip_links (tenant_id, booking_id, code_hash, ends_at)
    values (v_tenant, v_bk.id, extensions.digest(v_code, 'sha256'), (v_ends + 1)::timestamp at time zone 'Africa/Cairo')
    returning id into v_link;

    perform app.record_event(
        p_tenant_id => v_tenant,
        p_event_type_code => 'trip_link_created',
        p_entity_type => 'booking',
        p_entity_id => v_bk.id,
        p_actor_user_id => app.current_user_id(),
        p_payload => jsonb_build_object('link_id', v_link, 'ends_on', v_ends));

    return v_code;
end;
$$;

create function app.end_trip_links(p_booking_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_count integer;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('SHARE_TRIP_LINK');
    perform 1 from public.bookings where id = p_booking_id and tenant_id = v_tenant for share;
    if not found or not app.booking_in_caller_scope(p_booking_id) then
        raise exception 'booking is not in your tenant';
    end if;

    update public.trip_links
       set stopped_at = now()
     where tenant_id = v_tenant and booking_id = p_booking_id and stopped_at is null and ends_at > now();
    get diagnostics v_count = row_count;
    -- A second press finds nothing to stop, and leaves no second line in the history.
    if v_count > 0 then
        perform app.record_event(
            p_tenant_id => v_tenant,
            p_event_type_code => 'trip_links_stopped',
            p_entity_type => 'booking',
            p_entity_id => p_booking_id,
            p_actor_user_id => app.current_user_id(),
            p_payload => jsonb_build_object('links', v_count));
    end if;
    return v_count;
end;
$$;

-- A booking that passes to another customer: the link is in the first one's hands. The row lock of this change and the
-- share lock above make a link made at the same moment either stopped here or made for the new customer.
create function app.stop_trip_links_of_reassigned_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_count integer;
begin
    perform app.refuse_older_picture();
    update public.trip_links
       set stopped_at = now()
     where tenant_id = new.tenant_id and booking_id = new.id and stopped_at is null and ends_at > now();
    get diagnostics v_count = row_count;
    if v_count > 0 then
        perform app.record_event(
            p_tenant_id => new.tenant_id,
            p_event_type_code => 'trip_links_stopped',
            p_entity_type => 'booking',
            p_entity_id => new.id,
            p_actor_user_id => app.current_user_id(),
            p_payload => jsonb_build_object('links', v_count, 'because', 'customer_changed'));
    end if;
    return null;
end;
$$;
revoke all on function app.stop_trip_links_of_reassigned_booking() from public, anon, authenticated;
create trigger bookings_stop_trip_links_of_first_customer after update of customer_id on public.bookings
    for each row when (new.customer_id is distinct from old.customer_id)
    execute function app.stop_trip_links_of_reassigned_booking();

-- The company's switch. Off closes every address at once (app.trip_by_link reads the switch); stopping the links as well
-- keeps them closed when it is switched on again. The lock waits for every link being made at this moment, and holds back
-- the next ones until the switch is saved; the table's guard then refuses them.
create function app.stop_trip_links_of_switched_feature()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_row public.tenant_features;
    -- No row means on.
    v_before boolean := true;
    v_after boolean := true;
    v_link record;
begin
    if tg_op <> 'INSERT' then v_row := old; v_before := old.is_enabled; end if;
    if tg_op <> 'DELETE' then v_row := new; v_after := new.is_enabled; end if;
    if v_after or not v_before
       or not exists (select 1 from public.permissions p where p.id = v_row.permission_id and p.key = 'SHARE_TRIP_LINK') then
        return null;
    end if;
    perform app.refuse_older_picture();
    perform 1 from public.tenants t where t.id = v_row.tenant_id for no key update;
    for v_link in
        with stopped as (
            update public.trip_links
               set stopped_at = now()
             where tenant_id = v_row.tenant_id and stopped_at is null and ends_at > now()
            returning booking_id
        )
        select booking_id, count(*)::integer as links from stopped group by booking_id order by booking_id
    loop
        perform app.record_event(
            p_tenant_id => v_row.tenant_id,
            p_event_type_code => 'trip_links_stopped',
            p_entity_type => 'booking',
            p_entity_id => v_link.booking_id,
            p_actor_user_id => app.current_user_id(),
            p_payload => jsonb_build_object('links', v_link.links, 'because', 'feature_switched'));
    end loop;
    return null;
end;
$$;
revoke all on function app.stop_trip_links_of_switched_feature() from public, anon, authenticated;
create trigger tenant_features_stop_trip_links after insert or update or delete on public.tenant_features
    for each row execute function app.stop_trip_links_of_switched_feature();

-- The digits wa.me takes from a phone number as it is stored, or null when it is not one: the same reading as whatsappNumber
-- in apps/web/src/lib/whatsapp.ts, with the same examples in test 240. An Egyptian mobile typed 01x gets its 20.
create function app.whatsapp_number(p_phone text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
    select case when n.number ~ '^[1-9][0-9]{7,14}$' then n.number end
    from (select regexp_replace(p_phone, '[^0-9]', '', 'g') as typed) d
    cross join lateral (
        select case when d.typed like '00%' then substr(d.typed, 3)
                    when p_phone !~ '^[^0-9]*[+]' and d.typed ~ '^01[0-9]{9}$' then '20' || substr(d.typed, 2)
                    else d.typed end as number
    ) n;
$$;
revoke all on function app.whatsapp_number(text) from public, anon, authenticated;

-- The one number a message about this booking may go to, as wa.me takes it: the customer's WhatsApp contact, or without one
-- the main phone. Null when there is none, when another active customer of the company can be reached at the same number
-- (also in a branch the caller cannot open, and never saying which customer), and when the caller may not read the booking
-- or its customer. The caller names the customer the message was written for, so a booking that has passed to another one
-- gives none either. The customers' own rule (policy tenant_isolation on public.customers) is repeated here word for word,
-- and test 240 fails when it changes: a booking can stay open to a person after its customer moved to another branch.
-- The end of a number is compared first because it is cheap: one number typed in two ways has the same last seven digits.
-- A value with anything else in it than digits and a leading plus is always read in full. "offset 0" keeps that order; as a
-- join, every number of the company is read in full, 0.4 seconds for 20,000 customers.
create function app.booking_message_number(p_booking_id uuid, p_customer_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
    with mine as materialized (
        select c.tenant_id, c.id,
               app.whatsapp_number(coalesce(
                   (select m.value from public.customer_contact_methods m
                    where m.tenant_id = c.tenant_id and m.customer_id = c.id and m.contact_method_type_code = 'whatsapp'
                    order by m.is_primary desc, m.created_at, m.id limit 1),
                   c.primary_phone)) as number
        from public.bookings b
        join public.customers c on c.tenant_id = b.tenant_id and c.id = b.customer_id
        where b.id = p_booking_id and b.customer_id = p_customer_id
          and (select app.booking_in_caller_scope(p_booking_id))
          and c.tenant_id = (select app.current_tenant_id())
          and ((select app.has_tenant_wide_read()) or c.branch_id in (select app.visible_branch_ids()))
    )
    select mine.number from mine
    where mine.number is not null
      and not exists (select 1 from public.customers o
                      where o.tenant_id = mine.tenant_id and o.id <> mine.id and not o.is_archived
                        and (right(o.primary_phone, 7) = right(mine.number, 7) or o.primary_phone !~ '^[+]?[0-9]+$')
                        and app.whatsapp_number(o.primary_phone) = mine.number offset 0)
      and not exists (select 1 from public.customer_contact_methods m
                      join public.customers o on o.tenant_id = m.tenant_id and o.id = m.customer_id and not o.is_archived
                      where m.tenant_id = mine.tenant_id and m.customer_id <> mine.id
                        and m.contact_method_type_code = 'whatsapp'
                        and (right(m.value, 7) = right(mine.number, 7) or m.value !~ '^[+]?[0-9]+$')
                        and app.whatsapp_number(m.value) = mine.number offset 0);
$$;

create function public.booking_message_number(p_booking_id uuid, p_customer_id uuid)
returns text
language sql
stable
set search_path = ''
as $$
    select app.booking_message_number(p_booking_id => p_booking_id, p_customer_id => p_customer_id);
$$;
revoke all on function app.booking_message_number(uuid, uuid) from public, anon, authenticated;
revoke all on function public.booking_message_number(uuid, uuid) from public, anon, authenticated;
grant execute on function app.booking_message_number(uuid, uuid) to authenticated;
grant execute on function public.booking_message_number(uuid, uuid) to authenticated;

-- The doors run as the caller, so the booking they look for is one the caller's own row policy shows.
create function app.create_trip_link(p_booking_id uuid, p_ends_on date)
returns text
language plpgsql
set search_path = ''
as $$
begin
    if not exists (select 1 from public.bookings b where b.id = p_booking_id) then
        raise exception 'booking is not in your tenant';
    end if;
    return app.store_trip_link(p_booking_id => p_booking_id, p_ends_on => p_ends_on);
end;
$$;

create function app.stop_trip_links(p_booking_id uuid)
returns integer
language plpgsql
set search_path = ''
as $$
begin
    if not exists (select 1 from public.bookings b where b.id = p_booking_id) then
        raise exception 'booking is not in your tenant';
    end if;
    return app.end_trip_links(p_booking_id => p_booking_id);
end;
$$;

create function public.create_trip_link(p_booking_id uuid, p_ends_on date default null)
returns text
language sql
set search_path = ''
as $$
    select app.create_trip_link(p_booking_id => p_booking_id, p_ends_on => p_ends_on);
$$;

create function public.stop_trip_links(p_booking_id uuid)
returns integer
language sql
set search_path = ''
as $$
    select app.stop_trip_links(p_booking_id => p_booking_id);
$$;

-- The one door for a signed-out visitor, built like every other endpoint: a plain function in `public` over a protected
-- one in `app`. A visitor may therefore look inside `app`, which is not served over HTTP, and may run nothing else there:
-- no function in it is open to everyone (test 10), and test 240 pins the visitor's list to this one name.
create function app.trip_by_link(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
    select jsonb_build_object(
        'agency', jsonb_build_object('name', t.name, 'phone', t.primary_phone, 'email', t.primary_email),
        'starts_on', b.travel_start_date,
        'ends_on', b.travel_end_date,
        'country_code', b.destination_country_code,
        'city', b.destination_city,
        -- How many travellers still owe the agency a passport; who they are is not said.
        'passports_missing', (
            select count(distinct p.id)
            from public.booking_items i
            join public.booking_item_passengers ip on ip.tenant_id = i.tenant_id and ip.booking_item_id = i.id
            join public.passengers p on p.tenant_id = ip.tenant_id and p.id = ip.passenger_id
            where i.tenant_id = b.tenant_id and i.booking_id = b.id and not i.is_archived
              and i.base_status_code not in ('cancelled', 'no_show') and p.passport_expiry_date is null),
        'services', coalesce((
            select jsonb_agg(jsonb_build_object(
                'service', i.service_type_code,
                -- The company's own word for the service when it renamed or added it; the page translates the rest.
                'name', (
                    select c.label from public.catalog_values c
                    where c.catalog_type_code = 'service_type' and c.tenant_id = i.tenant_id and c.code = i.service_type_code
                      and not exists (select 1 from public.catalog_values g where g.catalog_type_code = c.catalog_type_code
                                      and g.tenant_id is null and g.code = c.code and g.label = c.label)),
                'confirmed', i.base_status_code in ('confirmed', 'in_progress', 'completed'),
                'flights', coalesce((
                    select jsonb_agg(to_jsonb(f) order by f.departs_at, f.flight)
                    from (select distinct s.airline_code || s.flight_number as flight, s.origin_airport_code as origin,
                                 s.destination_airport_code as destination, s.departs_at, s.arrives_at
                          from public.booking_item_flight_segments s
                          where s.tenant_id = i.tenant_id and s.booking_item_id = i.id and s.is_active) f), '[]'::jsonb),
                'stays', coalesce((
                    select jsonb_agg(jsonb_build_object('hotel', h.hotel_name, 'city', h.city, 'country_code', h.country_code,
                        'check_in_on', h.check_in_on, 'check_out_on', h.check_out_on) order by h.check_in_on, h.hotel_name)
                    from public.booking_item_hotel_stays h
                    where h.tenant_id = i.tenant_id and h.booking_item_id = i.id and h.is_active), '[]'::jsonb))
                order by i.created_at, i.id)
            from public.booking_items i
            where i.tenant_id = b.tenant_id and i.booking_id = b.id and not i.is_archived
              and i.base_status_code not in ('cancelled', 'no_show')), '[]'::jsonb))
    from public.trip_links l
    join public.bookings b on b.tenant_id = l.tenant_id and b.id = l.booking_id
    join public.tenants t on t.id = l.tenant_id
    where l.code_hash = extensions.digest(p_code, 'sha256')
      and l.stopped_at is null and l.ends_at > now()
      and not b.is_archived and b.booking_status_code not in ('cancelled', 'void', 'refunded')
      and t.status = 'active'
      and not exists (
          select 1 from public.tenant_features f
          join public.permissions p on p.id = f.permission_id and p.key = 'SHARE_TRIP_LINK'
          where f.tenant_id = l.tenant_id and not f.is_enabled);
$$;

comment on function app.trip_by_link(text) is
    'What a customer sees with a trip link, or null. The only ORVION function a signed-out visitor may run; it writes nothing and returns no name, passport, price, supplier, note or reference.';

create function public.trip_by_link(p_code text)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select app.trip_by_link(p_code => p_code);
$$;

revoke all on function app.store_trip_link(uuid, date) from public, anon, authenticated;
revoke all on function app.end_trip_links(uuid) from public, anon, authenticated;
revoke all on function app.create_trip_link(uuid, date) from public, anon, authenticated;
revoke all on function app.stop_trip_links(uuid) from public, anon, authenticated;
revoke all on function public.create_trip_link(uuid, date) from public, anon, authenticated;
revoke all on function public.stop_trip_links(uuid) from public, anon, authenticated;
revoke all on function app.trip_by_link(text) from public, anon, authenticated;
revoke all on function public.trip_by_link(text) from public, anon, authenticated;
grant execute on function app.store_trip_link(uuid, date) to authenticated;
grant execute on function app.end_trip_links(uuid) to authenticated;
grant execute on function app.create_trip_link(uuid, date) to authenticated;
grant execute on function app.stop_trip_links(uuid) to authenticated;
grant execute on function public.create_trip_link(uuid, date) to authenticated;
grant execute on function public.stop_trip_links(uuid) to authenticated;
grant usage on schema app to anon;
grant execute on function app.trip_by_link(text) to anon;
grant execute on function public.trip_by_link(text) to anon;
