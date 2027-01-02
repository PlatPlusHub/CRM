-- How many Hajj or Umrah places the company has in a season, and how many its bookings already use.
--
-- The company types its own number and where it comes from (an official letter, a visa allocation, a partner's share): no
-- published rule gives one number per company, so none lives in code. The board informs and never blocks a sale; only the
-- ministry price cap (20261219110000) refuses. A wrong row is switched off and the right one added, as with the caps.
create table public.pilgrimage_season_places (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    service_type_code text not null check (service_type_code in ('hajj', 'umrah')),
    -- Empty means the number covers every category together.
    program_category_code text,
    season_label text not null check (length(btrim(season_label)) between 1 and 60),
    departs_from date not null,
    departs_to date not null,
    places integer not null check (places between 1 and 99999),
    source_reference text not null check (length(btrim(source_reference)) between 1 and 300),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint pilgrimage_season_places_window_check check (departs_to >= departs_from),
    constraint pilgrimage_season_places_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.pilgrimage_season_places is
    'The Hajj or Umrah places a company has for the trips that leave between two days, with the source of the number.';
create index pilgrimage_season_places_created_by_idx on public.pilgrimage_season_places (tenant_id, created_by);
-- One number in use per service, category and season: two people adding the same one at once leave one.
create unique index pilgrimage_season_places_in_use_key on public.pilgrimage_season_places
    (tenant_id, service_type_code, coalesce(program_category_code, ''), lower(btrim(season_label))) where is_active;

create trigger pilgrimage_season_places_derive_created_by before insert on public.pilgrimage_season_places
    for each row execute function app.derive_created_by();
create trigger pilgrimage_season_places_enforce_catalog_codes before insert or update on public.pilgrimage_season_places
    for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
create trigger pilgrimage_season_places_enforce_subscription_write_gate
    before insert or update or delete on public.pilgrimage_season_places
    for each row execute function app.enforce_subscription_write_gate();
-- The caps' own guard: MANAGE_TENANT_SETTINGS on every write, and the author and creation time never change.
create trigger pilgrimage_season_places_guard_change before insert or update on public.pilgrimage_season_places
    for each row execute function app.guard_pilgrimage_price_cap_change();

alter table public.pilgrimage_season_places enable row level security;
create policy scope_read on public.pilgrimage_season_places for select to authenticated
    using (tenant_id = (select app.current_tenant_id()));
create policy scope_insert on public.pilgrimage_season_places for insert to authenticated
    with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
create policy scope_update on public.pilgrimage_season_places for update to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')))
    with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
revoke all on table public.pilgrimage_season_places from anon, authenticated;
-- Only the switch may change afterwards; the number, the dates and the source stay as they were typed.
grant select, insert, update (is_active) on table public.pilgrimage_season_places to authenticated;

-- The board. A place is one named pilgrim on an open Hajj or Umrah service of a booking that leaves inside the season.
-- It counts the whole company, whatever branch the reader sees, or "left" would be wrong for a branch's staff; so it runs
-- with its owner's rights and answers with numbers only, to people who may quote a trip.
create function app.pilgrimage_season_board()
returns table (
    id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date,
    places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer
)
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
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_QUOTATION');

    return query
    with open_services as (
        select i.id, i.service_type_code, b.travel_start_date,
               i.base_status_code not in ('draft', 'pending') as is_confirmed
        from public.booking_items i
        join public.bookings b on b.id = i.booking_id and b.tenant_id = i.tenant_id
        where i.tenant_id = v_tenant
          and i.service_type_code in ('hajj', 'umrah')
          and not i.is_archived and not b.is_archived
          and i.base_status_code <> 'cancelled'
          and b.booking_status_code not in ('cancelled', 'void', 'refunded')
    ), programmes as (
        -- The programme category written for one traveller, or, with no traveller named, for the whole service. Two
        -- different ones for the same traveller say nothing, so category is then null.
        select p.booking_item_id, p.passenger_id,
               case when count(distinct p.program_category_code) = 1 then min(p.program_category_code) end as category
        from public.booking_item_pilgrimages p
        where p.tenant_id = v_tenant and p.is_active
        group by p.booking_item_id, p.passenger_id
    ), pilgrims as (
        -- A place is a person: every traveller on the service's list, once. A programme row only says that person's
        -- category; one that names nobody, or somebody since replaced on the list, is not a person.
        select s.id as service_id, s.service_type_code, s.travel_start_date, s.is_confirmed,
               case when own.booking_item_id is not null then own.category else whole.category end as category
        from open_services s
        join public.booking_item_passengers named on named.booking_item_id = s.id and named.tenant_id = v_tenant
        left join programmes own on own.booking_item_id = s.id and own.passenger_id = named.passenger_id
        left join programmes whole on whole.booking_item_id = s.id and whole.passenger_id is null
    )
    select q.id, q.service_type_code, q.program_category_code, q.season_label, q.departs_from, q.departs_to,
           q.places, q.source_reference,
           (select count(*)::integer from pilgrims p
             where p.is_confirmed and p.service_type_code = q.service_type_code
               and (q.program_category_code is null or p.category = q.program_category_code)
               and p.travel_start_date between q.departs_from and q.departs_to),
           (select count(*)::integer from pilgrims p
             where not p.is_confirmed and p.service_type_code = q.service_type_code
               and (q.program_category_code is null or p.category = q.program_category_code)
               and p.travel_start_date between q.departs_from and q.departs_to),
           -- What the count cannot see yet: services with no pilgrim named, for a number of one category also those with a
           -- pilgrim whose category is not known, and services of a trip with no date.
           (select count(*)::integer from open_services s
             where s.service_type_code = q.service_type_code and s.travel_start_date between q.departs_from and q.departs_to
               and (not exists (select 1 from pilgrims p where p.service_id = s.id)
                    or (q.program_category_code is not null
                        and exists (select 1 from pilgrims p where p.service_id = s.id and p.category is null)))),
           (select count(*)::integer from open_services s
             where s.service_type_code = q.service_type_code and s.travel_start_date is null)
    from public.pilgrimage_season_places q
    where q.tenant_id = v_tenant and q.is_active
    order by q.departs_to desc, q.service_type_code, q.season_label, q.program_category_code nulls first;
end;
$$;

create function public.pilgrimage_season_board()
returns table (
    id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date,
    places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer
)
language sql
stable
set search_path = ''
as $$ select * from app.pilgrimage_season_board() $$;

revoke execute on function app.pilgrimage_season_board() from public, anon;
revoke execute on function public.pilgrimage_season_board() from public, anon;
grant execute on function app.pilgrimage_season_board() to authenticated;
grant execute on function public.pilgrimage_season_board() to authenticated;

-- A traveller replaced on the list leaves a programme, a visa or a flight behind, and the guard refused to remove it: "the
-- passenger is not on this booking item". Removing changes nothing else, so only a detail that stays live asks for the
-- passenger. The body is otherwise the released one (20261210100000).
create or replace function app.guard_service_detail_change()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
    v_item_status text;
    v_item_archived boolean;
    v_service text;
    v_booking uuid;
    v_booking_status text;
    v_booking_archived boolean;
    v_passenger uuid;
    v_fits boolean;
begin
    if tg_op = 'UPDATE' then
        if not old.is_active then
            raise exception 'a removed service detail does not change' using errcode = '23514';
        end if;
        if (new.id, new.tenant_id, new.booking_item_id, new.created_by, new.created_at)
           is distinct from (old.id, old.tenant_id, old.booking_item_id, old.created_by, old.created_at) then
            raise exception 'a service detail keeps its item and its creation' using errcode = '23514';
        end if;
        if not new.is_active then
            if (to_jsonb(new) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by'])
               is distinct from (to_jsonb(old) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by']) then
                raise exception 'removing a service detail changes nothing else' using errcode = '23514';
            end if;
            new.updated_at := old.updated_at;
            new.updated_by := old.updated_by;
            new.removed_at := now();
            new.removed_by := app.current_user_id();
        else
            if (new.removed_at, new.removed_by) is distinct from (old.removed_at, old.removed_by) then
                raise exception 'a live service detail carries no removal stamp' using errcode = '23514';
            end if;
            new.updated_at := now();
            new.updated_by := app.current_user_id();
        end if;
    else
        if not new.is_active or new.removed_at is not null or new.removed_by is not null
           or new.updated_at is not null or new.updated_by is not null then
            raise exception 'a new service detail is live and unchanged' using errcode = '23514';
        end if;
    end if;

    -- The item, read as the caller: a detail is written only where its item is seen.
    select bi.base_status_code, bi.is_archived, bi.service_type_code, bi.booking_id
      into v_item_status, v_item_archived, v_service, v_booking
      from public.booking_items bi
     where bi.id = new.booking_item_id and bi.tenant_id = new.tenant_id;
    if not found then
        raise exception 'booking item is not visible to you' using errcode = '42501';
    end if;
    select b.booking_status_code, b.is_archived
      into v_booking_status, v_booking_archived
      from public.bookings b
     where b.id = v_booking and b.tenant_id = new.tenant_id;
    if not found then
        raise exception 'booking is not visible to you' using errcode = '42501';
    end if;
    if v_item_archived or v_item_status in ('cancelled', 'no_show')
       or v_booking_archived or v_booking_status in ('completed', 'cancelled') then
        raise exception 'the booking item is closed to new service details' using errcode = '23514';
    end if;

    v_fits := case tg_table_name
        when 'booking_item_flight_segments' then v_service in ('flight_ticket', 'tour_package', 'umrah', 'hajj')
        when 'booking_item_hotel_stays' then v_service in ('hotel', 'tour_package', 'umrah', 'hajj')
        when 'booking_item_visa_applications' then v_service in ('visa', 'tour_package', 'umrah', 'hajj')
        when 'booking_item_transfer_legs' then v_service in ('transport', 'tour_package', 'umrah', 'hajj')
        when 'booking_item_insurance_policies' then v_service in ('insurance', 'tour_package', 'umrah', 'hajj')
        when 'booking_item_pilgrimages' then v_service in ('umrah', 'hajj')
        else false
    end;
    if not v_fits then
        raise exception '% does not carry this detail (%)', v_service, tg_table_name using errcode = '23514';
    end if;

    v_passenger := nullif(to_jsonb(new) ->> 'passenger_id', '')::uuid;
    if v_passenger is not null and new.is_active and not exists (
        select 1 from public.booking_item_passengers bip
         where bip.booking_item_id = new.booking_item_id
           and bip.passenger_id = v_passenger
           and bip.tenant_id = new.tenant_id) then
        raise exception 'the passenger is not on this booking item' using errcode = '23514';
    end if;

    if (select auth.uid()) is null then
        return new;
    end if;
    perform app.authorize('CREATE_BOOKING_ITEM');
    return new;
end;
$function$;
