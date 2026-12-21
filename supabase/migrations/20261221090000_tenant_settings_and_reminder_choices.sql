-- SPEC-366 (F2, extension items 5 and 2): the settings a company chooses for itself, and which reminders
-- each employee wants.
--
-- FOUND. Reminder lead days were fixed in code or absent, branded documents had no logo or licence number
-- to print, and nobody could switch a kind of reminder off.
--
-- THE SHAPE.
--   * tenant_settings: one row per tenant. No row means the defaults, so nothing is backfilled.
--   * app.set_tenant_settings: the only writer, under MANAGE_TENANT_SETTINGS. It replaces the whole set.
--   * user_reminder_preferences: one row per employee and kind. No row means the reminder is on.
--   * app.set_my_reminder_preference: the caller's own row only; there is no user argument to forge.
--   * Three new notification_type values, so a kind has one code in the choice, the notification and the job.
--
-- NOT CHANGED. The company name stays in public.tenants (name, legal_name) and the Hajj price cap in
-- pilgrimage_price_caps: neither gets a second home here.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
select null::uuid, 'notification_type', v.c, v.l, v.s, true, true
from (values
    ('payment_due', 'Payment Due', 11),
    ('ticketing_deadline', 'Ticketing Deadline', 12),
    ('quotation_expiry', 'Quotation Expiry', 13)
) as v(c, l, s);

create table public.tenant_settings (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    logo_path text,
    licence_number text,
    expiry_lead_days integer[] not null default '{90,30,7}',
    payment_lead_days integer not null default 7,
    quotation_lead_days integer not null default 2,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint tenant_settings_one_per_tenant_key unique (tenant_id),
    constraint tenant_settings_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict,
    constraint tenant_settings_logo_path_check check (logo_path is null or (btrim(logo_path) <> '' and length(logo_path) <= 500)),
    constraint tenant_settings_licence_number_check check (licence_number is null or (btrim(licence_number) <> '' and length(licence_number) <= 100)),
    constraint tenant_settings_expiry_lead_days_check check (
        array_ndims(expiry_lead_days) = 1
        and cardinality(expiry_lead_days) between 1 and 5
        and array_position(expiry_lead_days, null) is null
        and 1 <= all (expiry_lead_days)
        and 365 >= all (expiry_lead_days)),
    constraint tenant_settings_payment_lead_days_check check (payment_lead_days between 1 and 90),
    constraint tenant_settings_quotation_lead_days_check check (quotation_lead_days between 1 and 30)
);
comment on table public.tenant_settings is
    'One row per tenant: logo and licence number for branded documents, and reminder lead days. No row means the defaults. Written only by app.set_tenant_settings.';
create index tenant_settings_created_by_idx on public.tenant_settings (tenant_id, created_by);

create table public.user_reminder_preferences (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    user_id uuid not null,
    notification_type_code text not null,
    is_enabled boolean not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint user_reminder_preferences_one_per_kind_key unique (tenant_id, user_id, notification_type_code),
    constraint user_reminder_preferences_user_fkey foreign key (tenant_id, user_id)
        references public.users (tenant_id, id) on delete restrict,
    constraint user_reminder_preferences_kind_check check (notification_type_code in
        ('passport_expiry', 'document_expiry', 'payment_due', 'ticketing_deadline', 'quotation_expiry'))
);
comment on table public.user_reminder_preferences is
    'Which reminder kinds an employee switched on or off. No row means on. Written only by app.set_my_reminder_preference, for the caller.';

create or replace function app.guard_tenant_settings_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.id is distinct from old.id
       or new.tenant_id is distinct from old.tenant_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
        raise exception 'the tenant and origin of the settings cannot change' using errcode = '23514';
    end if;
    new.updated_at := now();
    return new;
end;
$$;
revoke execute on function app.guard_tenant_settings_change() from public;

create or replace function app.guard_reminder_preference_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.id is distinct from old.id
       or new.tenant_id is distinct from old.tenant_id
       or new.user_id is distinct from old.user_id
       or new.notification_type_code is distinct from old.notification_type_code
       or new.created_at is distinct from old.created_at then
        raise exception 'the employee and kind of a reminder choice cannot change' using errcode = '23514';
    end if;
    new.updated_at := now();
    return new;
end;
$$;
revoke execute on function app.guard_reminder_preference_change() from public;

create trigger tenant_settings_derive_created_by before insert or update on public.tenant_settings
    for each row execute function app.derive_created_by();
create trigger tenant_settings_enforce_subscription_write_gate before insert or update or delete on public.tenant_settings
    for each row execute function app.enforce_subscription_write_gate();
create trigger tenant_settings_guard_change before update on public.tenant_settings
    for each row execute function app.guard_tenant_settings_change();

create trigger user_reminder_preferences_enforce_catalog_codes before insert or update on public.user_reminder_preferences
    for each row execute function app.enforce_catalog_codes('notification_type_code', 'notification_type');
create trigger user_reminder_preferences_enforce_subscription_write_gate before insert or update or delete on public.user_reminder_preferences
    for each row execute function app.enforce_subscription_write_gate();
create trigger user_reminder_preferences_guard_change before update on public.user_reminder_preferences
    for each row execute function app.guard_reminder_preference_change();

alter table public.tenant_settings enable row level security;
create policy tenant_read on public.tenant_settings for select to authenticated
    using (tenant_id = (select app.current_tenant_id()));
revoke all on table public.tenant_settings from anon, authenticated;
grant select on table public.tenant_settings to authenticated;

alter table public.user_reminder_preferences enable row level security;
create policy own_read on public.user_reminder_preferences for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and user_id = (select app.current_user_id()));
revoke all on table public.user_reminder_preferences from anon, authenticated;
grant select on table public.user_reminder_preferences to authenticated;

create or replace function app.set_tenant_settings(
    p_logo_path text,
    p_licence_number text,
    p_expiry_lead_days integer[],
    p_payment_lead_days integer,
    p_quotation_lead_days integer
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
    v_days integer[];
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_TENANT_SETTINGS');

    if p_expiry_lead_days is null or p_payment_lead_days is null or p_quotation_lead_days is null then
        raise exception 'the reminder lead days are required' using errcode = '22023';
    end if;
    -- Stored once each, longest first; a null inside the list survives to be refused by the check.
    select array_agg(d.day order by d.day desc nulls last) into v_days
    from (select distinct u.day from unnest(p_expiry_lead_days) as u(day)) as d;
    if v_days is null then
        raise exception 'at least one expiry reminder day is required' using errcode = '22023';
    end if;

    insert into public.tenant_settings as t
        (tenant_id, logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days)
    values
        (v_tenant, nullif(btrim(p_logo_path), ''), nullif(btrim(p_licence_number), ''), v_days, p_payment_lead_days, p_quotation_lead_days)
    on conflict on constraint tenant_settings_one_per_tenant_key do update
        set logo_path = excluded.logo_path,
            licence_number = excluded.licence_number,
            expiry_lead_days = excluded.expiry_lead_days,
            payment_lead_days = excluded.payment_lead_days,
            quotation_lead_days = excluded.quotation_lead_days
    returning t.id into v_id;
    return v_id;
end;
$$;
revoke execute on function app.set_tenant_settings(text, text, integer[], integer, integer) from public, anon;
grant execute on function app.set_tenant_settings(text, text, integer[], integer, integer) to authenticated;

create or replace function app.set_my_reminder_preference(p_kind text, p_is_enabled boolean)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_user uuid := app.current_user_id();
    v_id uuid;
begin
    if v_tenant is null or v_user is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    if p_kind is null or p_is_enabled is null then
        raise exception 'the reminder kind and the choice are required' using errcode = '22023';
    end if;

    insert into public.user_reminder_preferences as t (tenant_id, user_id, notification_type_code, is_enabled)
    values (v_tenant, v_user, p_kind, p_is_enabled)
    on conflict on constraint user_reminder_preferences_one_per_kind_key do update
        set is_enabled = excluded.is_enabled
    returning t.id into v_id;
    return v_id;
end;
$$;
revoke execute on function app.set_my_reminder_preference(text, boolean) from public, anon;
grant execute on function app.set_my_reminder_preference(text, boolean) to authenticated;

create or replace function public.set_tenant_settings(
    p_logo_path text,
    p_licence_number text,
    p_expiry_lead_days integer[],
    p_payment_lead_days integer,
    p_quotation_lead_days integer
)
returns uuid
language sql
set search_path = ''
as $$
    select app.set_tenant_settings(p_logo_path, p_licence_number, p_expiry_lead_days, p_payment_lead_days, p_quotation_lead_days);
$$;
revoke execute on function public.set_tenant_settings(text, text, integer[], integer, integer) from public, anon;
grant execute on function public.set_tenant_settings(text, text, integer[], integer, integer) to authenticated;

create or replace function public.set_my_reminder_preference(p_kind text, p_is_enabled boolean)
returns uuid
language sql
set search_path = ''
as $$
    select app.set_my_reminder_preference(p_kind, p_is_enabled);
$$;
revoke execute on function public.set_my_reminder_preference(text, boolean) from public, anon;
grant execute on function public.set_my_reminder_preference(text, boolean) to authenticated;
