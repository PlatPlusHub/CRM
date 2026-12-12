-- SPEC-357 G7: typed service details on a booking item.
--
-- FOUND (local stack at 20261209100000, information_schema.columns): a booking item carried its service type,
-- statuses, money and owners, but no place for the facts of the service itself. Flight segments and ticket numbers,
-- hotel stays, visa applications, transfers, insurance policies and pilgrimage programmes lived in free text or
-- outside the system.
--
-- THE SHAPE:
--   * Six detail tables hang on public.booking_items through (tenant_id, booking_item_id). A detail fits the item's
--     service type (a package or a pilgrimage carries several kinds; a custom service carries none). No money
--     column: cost and price stay on the item and its existing guards.
--   * One guard, app.guard_service_detail_change(), runs as the caller. Integrity first, for every writer including
--     a session-less seed: a removed detail never changes; identity and creation columns are immutable; removal
--     changes only the flag and is stamped; a new detail is live; the item is visible, open (not archived,
--     cancelled or no_show) and on an open booking (not archived, completed or cancelled); the service type fits;
--     a named passenger is on the item's manifest. Then a session writer must hold CREATE_BOOKING_ITEM.
--   * Row level security follows the parent item: a detail is seen and written only where the item is seen.
--   * authenticated holds select, insert and update; no delete, so a removal is a stamped flag.
--   * Five dropdowns: cabin_class and board_basis (system); visa_type, transfer_vehicle_type and
--     pilgrimage_category (an agency may add its own).
-- Deferred with reason (DECISION-SPEC-357.md): events and the screens follow once the store holds.

-- ---------------------------------------------------------------------------------------------------
-- A. Dropdowns
-- ---------------------------------------------------------------------------------------------------
insert into public.catalog_types (code, name, ownership_type, description, is_active)
select v.code, v.name, v.ownership, v.description, true
from (values
    ('cabin_class', 'Cabin Class', 'system', 'Cabin of a flight segment.'),
    ('board_basis', 'Board Basis', 'system', 'Meals included in a hotel stay.'),
    ('visa_type', 'Visa Type', 'tenant_extendable_system', 'Kind of visa applied for.'),
    ('transfer_vehicle_type', 'Transfer Vehicle Type', 'tenant_extendable_system', 'Vehicle of a transfer leg.'),
    ('pilgrimage_category', 'Pilgrimage Category', 'tenant_extendable_system', 'Category of an umrah or hajj programme.')
) v(code, name, ownership, description)
where not exists (select 1 from public.catalog_types ct where ct.code = v.code);

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, v.t, v.c, v.l, v.s, true, true
from (values
    ('cabin_class', 'economy', 'Economy', 1),
    ('cabin_class', 'premium_economy', 'Premium Economy', 2),
    ('cabin_class', 'business', 'Business', 3),
    ('cabin_class', 'first', 'First', 4),
    ('board_basis', 'room_only', 'Room Only', 1),
    ('board_basis', 'bed_breakfast', 'Bed and Breakfast', 2),
    ('board_basis', 'half_board', 'Half Board', 3),
    ('board_basis', 'full_board', 'Full Board', 4),
    ('board_basis', 'all_inclusive', 'All Inclusive', 5),
    ('visa_type', 'tourist', 'Tourist', 1),
    ('visa_type', 'business', 'Business', 2),
    ('visa_type', 'transit', 'Transit', 3),
    ('visa_type', 'umrah', 'Umrah', 4),
    ('visa_type', 'hajj', 'Hajj', 5),
    ('visa_type', 'work', 'Work', 6),
    ('visa_type', 'family_visit', 'Family Visit', 7),
    ('visa_type', 'study', 'Study', 8),
    ('transfer_vehicle_type', 'sedan', 'Sedan', 1),
    ('transfer_vehicle_type', 'suv', 'SUV', 2),
    ('transfer_vehicle_type', 'van', 'Van', 3),
    ('transfer_vehicle_type', 'minibus', 'Minibus', 4),
    ('transfer_vehicle_type', 'bus', 'Bus', 5),
    ('pilgrimage_category', 'economy', 'Economy', 1),
    ('pilgrimage_category', 'standard', 'Standard', 2),
    ('pilgrimage_category', 'premium', 'Premium', 3),
    ('pilgrimage_category', 'vip', 'VIP', 4)
) v(t, c, l, s)
where not exists (select 1 from public.catalog_values cv
                  where cv.tenant_id is null and cv.catalog_type_code = v.t and cv.code = v.c);

-- ---------------------------------------------------------------------------------------------------
-- B. The six detail tables
-- ---------------------------------------------------------------------------------------------------
create table public.booking_item_flight_segments (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    passenger_id uuid,
    segment_number integer not null default 1 check (segment_number > 0),
    airline_code text not null check (airline_code ~ '^[A-Z0-9]{2,3}$'),
    flight_number text not null check (flight_number ~ '^[0-9]{1,4}[A-Z]?$'),
    origin_airport_code text not null check (origin_airport_code ~ '^[A-Z]{3}$'),
    destination_airport_code text not null check (destination_airport_code ~ '^[A-Z]{3}$'),
    departs_at timestamptz not null,
    arrives_at timestamptz,
    cabin_class_code text,
    booking_reference text check (booking_reference is null or length(btrim(booking_reference)) between 1 and 64),
    ticket_number text check (ticket_number is null or ticket_number ~ '^[0-9]{3}-?[0-9]{10}$'),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_flight_segments_route_check check (origin_airport_code <> destination_airport_code),
    constraint booking_item_flight_segments_times_check check (arrives_at is null or arrives_at >= departs_at),
    constraint booking_item_flight_segments_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_flight_segments_passenger_fkey foreign key (tenant_id, passenger_id)
        references public.passengers (tenant_id, id) on delete restrict,
    constraint booking_item_flight_segments_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_flight_segments_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_flight_segments_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_flight_segments is 'SPEC-357 G7: a flight segment of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_flight_segments_tenant_id_idx on public.booking_item_flight_segments (tenant_id);
create index booking_item_flight_segments_booking_item_id_idx on public.booking_item_flight_segments (booking_item_id);
create index booking_item_flight_segments_passenger_id_idx on public.booking_item_flight_segments (passenger_id);

create table public.booking_item_hotel_stays (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    hotel_name text not null check (length(btrim(hotel_name)) between 1 and 200),
    city text check (city is null or length(btrim(city)) between 1 and 120),
    country_code text references public.countries (code) on delete restrict,
    check_in_on date not null,
    check_out_on date not null,
    room_type text check (room_type is null or length(btrim(room_type)) between 1 and 120),
    room_count integer not null default 1 check (room_count > 0),
    board_basis_code text,
    confirmation_number text check (confirmation_number is null or length(btrim(confirmation_number)) between 1 and 64),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_hotel_stays_dates_check check (check_out_on > check_in_on),
    constraint booking_item_hotel_stays_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_hotel_stays_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_hotel_stays_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_hotel_stays_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_hotel_stays is 'SPEC-357 G7: a hotel stay of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_hotel_stays_tenant_id_idx on public.booking_item_hotel_stays (tenant_id);
create index booking_item_hotel_stays_booking_item_id_idx on public.booking_item_hotel_stays (booking_item_id);

create table public.booking_item_visa_applications (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    passenger_id uuid not null,
    destination_country_code text not null references public.countries (code) on delete restrict,
    visa_type_code text not null,
    application_reference text check (application_reference is null or length(btrim(application_reference)) between 1 and 64),
    submitted_on date,
    visa_number text check (visa_number is null or length(btrim(visa_number)) between 1 and 64),
    barcode_or_sticker_reference text check (barcode_or_sticker_reference is null or length(btrim(barcode_or_sticker_reference)) between 1 and 128),
    issued_on date,
    expires_on date,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_visa_applications_validity_check check (expires_on is null or issued_on is null or expires_on >= issued_on),
    constraint booking_item_visa_applications_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_visa_applications_passenger_fkey foreign key (tenant_id, passenger_id)
        references public.passengers (tenant_id, id) on delete restrict,
    constraint booking_item_visa_applications_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_visa_applications_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_visa_applications_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_visa_applications is 'SPEC-357 G7: a visa application of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_visa_applications_tenant_id_idx on public.booking_item_visa_applications (tenant_id);
create index booking_item_visa_applications_booking_item_id_idx on public.booking_item_visa_applications (booking_item_id);
create index booking_item_visa_applications_passenger_id_idx on public.booking_item_visa_applications (passenger_id);

create table public.booking_item_transfer_legs (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    pickup_location text not null check (length(btrim(pickup_location)) between 1 and 200),
    dropoff_location text not null check (length(btrim(dropoff_location)) between 1 and 200),
    pickup_at timestamptz not null,
    vehicle_type_code text,
    passenger_count integer check (passenger_count is null or passenger_count > 0),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_transfer_legs_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_transfer_legs_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_transfer_legs_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_transfer_legs_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_transfer_legs is 'SPEC-357 G7: a transfer leg of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_transfer_legs_tenant_id_idx on public.booking_item_transfer_legs (tenant_id);
create index booking_item_transfer_legs_booking_item_id_idx on public.booking_item_transfer_legs (booking_item_id);

create table public.booking_item_insurance_policies (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    passenger_id uuid,
    insurer_name text not null check (length(btrim(insurer_name)) between 1 and 200),
    policy_number text check (policy_number is null or length(btrim(policy_number)) between 1 and 64),
    cover_starts_on date not null,
    cover_ends_on date not null,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_insurance_policies_cover_check check (cover_ends_on >= cover_starts_on),
    constraint booking_item_insurance_policies_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_insurance_policies_passenger_fkey foreign key (tenant_id, passenger_id)
        references public.passengers (tenant_id, id) on delete restrict,
    constraint booking_item_insurance_policies_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_insurance_policies_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_insurance_policies_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_insurance_policies is 'SPEC-357 G7: an insurance policy of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_insurance_policies_tenant_id_idx on public.booking_item_insurance_policies (tenant_id);
create index booking_item_insurance_policies_booking_item_id_idx on public.booking_item_insurance_policies (booking_item_id);
create index booking_item_insurance_policies_passenger_id_idx on public.booking_item_insurance_policies (passenger_id);

create table public.booking_item_pilgrimages (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    booking_item_id uuid not null,
    passenger_id uuid,
    program_category_code text not null,
    program_name text check (program_name is null or length(btrim(program_name)) between 1 and 200),
    permit_reference text check (permit_reference is null or length(btrim(permit_reference)) between 1 and 64),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_by uuid,
    updated_at timestamptz,
    removed_at timestamptz,
    removed_by uuid,
    constraint booking_item_pilgrimages_booking_item_fkey foreign key (tenant_id, booking_item_id)
        references public.booking_items (tenant_id, id) on delete restrict,
    constraint booking_item_pilgrimages_passenger_fkey foreign key (tenant_id, passenger_id)
        references public.passengers (tenant_id, id) on delete restrict,
    constraint booking_item_pilgrimages_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_pilgrimages_updated_by_fkey foreign key (tenant_id, updated_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint booking_item_pilgrimages_removed_by_fkey foreign key (tenant_id, removed_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.booking_item_pilgrimages is 'SPEC-357 G7: a pilgrimage programme of a booking item; removal is a stamped flag, never a delete.';
create index booking_item_pilgrimages_tenant_id_idx on public.booking_item_pilgrimages (tenant_id);
create index booking_item_pilgrimages_booking_item_id_idx on public.booking_item_pilgrimages (booking_item_id);
create index booking_item_pilgrimages_passenger_id_idx on public.booking_item_pilgrimages (passenger_id);

create unique index booking_item_visa_applications_one_live_idx
    on public.booking_item_visa_applications (booking_item_id, passenger_id) where is_active;

-- ---------------------------------------------------------------------------------------------------
-- C. The guard
-- ---------------------------------------------------------------------------------------------------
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
    if v_passenger is not null and not exists (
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

revoke execute on function app.guard_service_detail_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------
-- D. Triggers, row level security and grants
-- ---------------------------------------------------------------------------------------------------
create trigger booking_item_flight_segments_derive_created_by before insert or update on public.booking_item_flight_segments
    for each row execute function app.derive_created_by();
create trigger booking_item_flight_segments_enforce_catalog_codes before insert or update on public.booking_item_flight_segments
    for each row execute function app.enforce_catalog_codes('cabin_class_code', 'cabin_class');
create trigger booking_item_flight_segments_enforce_subscription_write_gate before insert or update or delete on public.booking_item_flight_segments
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_flight_segments_guard_change before insert or update on public.booking_item_flight_segments
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_flight_segments enable row level security;
create policy scope_isolation on public.booking_item_flight_segments for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_flight_segments.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_flight_segments.booking_item_id));
revoke all on table public.booking_item_flight_segments from public, anon, authenticated;
grant select, insert, update on table public.booking_item_flight_segments to authenticated;

create trigger booking_item_hotel_stays_derive_created_by before insert or update on public.booking_item_hotel_stays
    for each row execute function app.derive_created_by();
create trigger booking_item_hotel_stays_enforce_catalog_codes before insert or update on public.booking_item_hotel_stays
    for each row execute function app.enforce_catalog_codes('board_basis_code', 'board_basis');
create trigger booking_item_hotel_stays_enforce_subscription_write_gate before insert or update or delete on public.booking_item_hotel_stays
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_hotel_stays_guard_change before insert or update on public.booking_item_hotel_stays
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_hotel_stays enable row level security;
create policy scope_isolation on public.booking_item_hotel_stays for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_hotel_stays.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_hotel_stays.booking_item_id));
revoke all on table public.booking_item_hotel_stays from public, anon, authenticated;
grant select, insert, update on table public.booking_item_hotel_stays to authenticated;

create trigger booking_item_visa_applications_derive_created_by before insert or update on public.booking_item_visa_applications
    for each row execute function app.derive_created_by();
create trigger booking_item_visa_applications_enforce_catalog_codes before insert or update on public.booking_item_visa_applications
    for each row execute function app.enforce_catalog_codes('visa_type_code', 'visa_type');
create trigger booking_item_visa_applications_enforce_subscription_write_gate before insert or update or delete on public.booking_item_visa_applications
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_visa_applications_guard_change before insert or update on public.booking_item_visa_applications
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_visa_applications enable row level security;
create policy scope_isolation on public.booking_item_visa_applications for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_visa_applications.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_visa_applications.booking_item_id));
revoke all on table public.booking_item_visa_applications from public, anon, authenticated;
grant select, insert, update on table public.booking_item_visa_applications to authenticated;

create trigger booking_item_transfer_legs_derive_created_by before insert or update on public.booking_item_transfer_legs
    for each row execute function app.derive_created_by();
create trigger booking_item_transfer_legs_enforce_catalog_codes before insert or update on public.booking_item_transfer_legs
    for each row execute function app.enforce_catalog_codes('vehicle_type_code', 'transfer_vehicle_type');
create trigger booking_item_transfer_legs_enforce_subscription_write_gate before insert or update or delete on public.booking_item_transfer_legs
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_transfer_legs_guard_change before insert or update on public.booking_item_transfer_legs
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_transfer_legs enable row level security;
create policy scope_isolation on public.booking_item_transfer_legs for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_transfer_legs.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_transfer_legs.booking_item_id));
revoke all on table public.booking_item_transfer_legs from public, anon, authenticated;
grant select, insert, update on table public.booking_item_transfer_legs to authenticated;

create trigger booking_item_insurance_policies_derive_created_by before insert or update on public.booking_item_insurance_policies
    for each row execute function app.derive_created_by();
create trigger booking_item_insurance_policies_enforce_subscription_write_gate before insert or update or delete on public.booking_item_insurance_policies
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_insurance_policies_guard_change before insert or update on public.booking_item_insurance_policies
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_insurance_policies enable row level security;
create policy scope_isolation on public.booking_item_insurance_policies for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_insurance_policies.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_insurance_policies.booking_item_id));
revoke all on table public.booking_item_insurance_policies from public, anon, authenticated;
grant select, insert, update on table public.booking_item_insurance_policies to authenticated;

create trigger booking_item_pilgrimages_derive_created_by before insert or update on public.booking_item_pilgrimages
    for each row execute function app.derive_created_by();
create trigger booking_item_pilgrimages_enforce_catalog_codes before insert or update on public.booking_item_pilgrimages
    for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
create trigger booking_item_pilgrimages_enforce_subscription_write_gate before insert or update or delete on public.booking_item_pilgrimages
    for each row execute function app.enforce_subscription_write_gate();
create trigger booking_item_pilgrimages_guard_change before insert or update on public.booking_item_pilgrimages
    for each row execute function app.guard_service_detail_change();

alter table public.booking_item_pilgrimages enable row level security;
create policy scope_isolation on public.booking_item_pilgrimages for all to authenticated
    using ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_pilgrimages.booking_item_id))
    with check ((tenant_id = (select app.current_tenant_id()))
           and exists (select 1 from public.booking_items p where p.id = booking_item_pilgrimages.booking_item_id));
revoke all on table public.booking_item_pilgrimages from public, anon, authenticated;
grant select, insert, update on table public.booking_item_pilgrimages to authenticated;
