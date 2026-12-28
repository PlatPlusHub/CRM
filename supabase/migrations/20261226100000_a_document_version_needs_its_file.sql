-- An interrupted upload never replaces a working document, and never publishes a document without its file.
--
-- FOUND (independent review of the 27 December repairs, SPEC-378): the browser now sends a document's file straight to
--   storage, AFTER `upload_document` or `add_document_version` has committed. Both functions make the new version current
--   at once. When the connection drops in between, a new document is published with no file behind it, and a new version
--   hides the good file it replaces.
--
-- THE SHAPE.
--   * `document_versions.awaiting_file` (default false) says that a version's file has not arrived. A CHECK keeps an
--     awaiting version from ever being the current one.
--   * `app.upload_document` and `app.add_document_version` keep their signatures and only prepare: the version waits, the
--     document keeps the version it had, or has none yet, and `document_uploaded` / `document_version_created` is not
--     recorded.
--   * `app.confirm_document_file(version)` answers `waiting` while the object is not in storage; otherwise the version
--     becomes current, the event is recorded, and it answers `current`. A version overtaken by a newer current one is
--     recorded too, answers `earlier` and stays history. Asked again, it answers the same and writes nothing. Only the
--     member who started the upload may ask, and only while the document is visible to them.
--   * The step from waiting to arrived is an UPDATE under the member's own row rules, so a version of a document they can
--     no longer read cannot be published by any door. `app.enforce_document_version_integrity` asks for the right, the
--     uploader and, after taking the document's lock, the document as it is then; a member's own INSERT always waits and
--     a member never sets `is_current`. The trigger `app.publish_document_version` then runs as the owner of the tables:
--     it refuses an object whose size or media type is not the declared one, and moves the current version. No role can
--     call it.
--   * Bytes that have not been confirmed are read only by the member who sent them. The document's row, with a version
--     that says it is waiting, stays visible to whoever may read that document.
--   * Version numbers are given one at a time per document, so two uploads started together both succeed.
--   * The retention clock `uploaded_at` starts when the file is confirmed, not when it was announced.
--   * An upload link needs the right to add a version at the moment the link is made, not only when the upload began.
--   * An awaiting version is not a superseded one, so retention never proposes its file for disposal; a document whose
--     first file has not arrived is not in the expiry list, the agenda, the reminders or the financial documents.
--
-- DERIVED: no existing row changes; every version already stored is not waiting.
--
-- NOT CHANGED: `app.upload_subscription_payment_proof`, whose version is current at once, as before; the storage path,
--   size and type rules; who may read a document; the reconciler, which goes on reporting a version whose object is
--   missing.

alter table public.document_versions
  add column awaiting_file boolean not null default false,
  add constraint document_versions_awaiting_is_not_current check (not (is_current and awaiting_file));

comment on column public.document_versions.awaiting_file is
  'True until app.confirm_document_file finds this version''s file in storage. An awaiting version is never the current one.';

CREATE OR REPLACE FUNCTION app.upload_document(p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_link_target_type text, p_link_target_id uuid, p_file_size bigint DEFAULT NULL::bigint, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_is_confidential boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_document_id uuid;
    v_target_ok boolean;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    if not exists (select 1 from public.catalog_values
                   where catalog_type_code = 'document_type' and code = p_document_type_code) then
        raise exception 'unknown document_type: %', p_document_type_code;
    end if;
    if lower(coalesce(p_file_type_code, '')) not in ('pdf', 'jpg', 'jpeg', 'png', 'webp') then
        raise exception 'file type % is not allowed (MVP: pdf, jpg, jpeg, png, webp)', p_file_type_code;
    end if;
    if p_file_size is not null and p_file_size <= 0 then
        raise exception 'file_size must be greater than zero';
    end if;
    if not exists (select 1 from public.catalog_values
                   where catalog_type_code = 'document_link_target_type' and code = p_link_target_type) then
        raise exception 'unknown document_link_target_type: %', p_link_target_type;
    end if;

    -- Placement rules (16): passport at passenger level; ticket/visa/hotel_voucher at booking item level.
    if p_document_type_code = 'passport' and p_link_target_type <> 'passenger' then
        raise exception 'passport documents are stored at passenger level';
    end if;
    if p_document_type_code in ('ticket', 'visa', 'hotel_voucher') and p_link_target_type <> 'booking_item' then
        raise exception '% documents are stored at booking item level', p_document_type_code;
    end if;

    -- Target entity must exist in the caller's tenant.
    v_target_ok := case p_link_target_type
        when 'passenger'    then exists (select 1 from public.passengers    where id = p_link_target_id and tenant_id = v_tenant)
        when 'booking'      then exists (select 1 from public.bookings       where id = p_link_target_id and tenant_id = v_tenant)
        when 'booking_item' then exists (select 1 from public.booking_items  where id = p_link_target_id and tenant_id = v_tenant)
        when 'invoice'      then exists (select 1 from public.invoices       where id = p_link_target_id and tenant_id = v_tenant)
        when 'receipt'      then exists (select 1 from public.receipts       where id = p_link_target_id and tenant_id = v_tenant)
        when 'supplier'     then exists (select 1 from public.suppliers      where id = p_link_target_id and tenant_id = v_tenant)
        else false
    end;
    if not v_target_ok then
        raise exception '% target % is not in your tenant (or that target type is not yet supported)',
            p_link_target_type, p_link_target_id;
    end if;

    perform app.authorize('UPLOAD_DOCUMENT');

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    insert into public.documents (
        tenant_id, document_type_code, title, lifecycle_status_code,
        is_confidential, expires_at, created_by
    ) values (
        v_tenant, p_document_type_code, p_title, 'active',
        p_is_confidential, p_expires_at, v_actor
    ) returning id into v_document_id;

    -- `version_number`, `storage_path` and `uploaded_by` are omitted on purpose: the integrity
    -- trigger derives all three. Naming them here would re-create the illusion that this function
    -- decides them.
    -- The file has not arrived yet, so the version waits: `app.confirm_document_file` makes it current,
    -- and records `document_uploaded`, once the object is in storage.
    insert into public.document_versions (
        tenant_id, document_id, file_name, file_type_code, file_size, is_current, awaiting_file
    ) values (
        v_tenant, v_document_id, p_file_name, lower(p_file_type_code), p_file_size, false, true
    );

    insert into public.document_links (
        tenant_id, document_id, passenger_id, booking_id, booking_item_id,
        invoice_id, receipt_id, supplier_id, created_by
    ) values (
        v_tenant, v_document_id,
        case when p_link_target_type = 'passenger'    then p_link_target_id end,
        case when p_link_target_type = 'booking'      then p_link_target_id end,
        case when p_link_target_type = 'booking_item' then p_link_target_id end,
        case when p_link_target_type = 'invoice'      then p_link_target_id end,
        case when p_link_target_type = 'receipt'      then p_link_target_id end,
        case when p_link_target_type = 'supplier'     then p_link_target_id end,
        v_actor
    );

    perform app.record_event(
        v_tenant, 'document_linked', 'document', v_document_id, v_actor,
        null, p_link_target_type, null,
        jsonb_build_object('link_target_type', p_link_target_type, 'link_target_id', p_link_target_id),
        'info'
    );

    return v_document_id;
end;
$function$;

comment on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) is
  'Creates a document, its first version and its link. The storage path is NOT a parameter: it is derived by app.document_storage_path and cannot be influenced by the caller on any path. The version waits for app.confirm_document_file.';

revoke execute on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) from public;
grant  execute on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) to authenticated;

CREATE OR REPLACE FUNCTION app.add_document_version(p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint DEFAULT NULL::bigint)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_doc record;
    v_version_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if lower(coalesce(p_file_type_code, '')) not in ('pdf', 'jpg', 'jpeg', 'png', 'webp') then
        raise exception 'file type % is not allowed (MVP: pdf, jpg, jpeg, png, webp)', p_file_type_code;
    end if;

    select id, lifecycle_status_code, is_archived
      into v_doc
    from public.documents
    where id = p_document_id and tenant_id = v_tenant;
    if not found then
        raise exception 'document is not in your tenant';
    end if;
    if v_doc.is_archived or v_doc.lifecycle_status_code = 'archived' then
        raise exception 'cannot add a version to an archived document';
    end if;

    perform app.authorize('CREATE_DOCUMENT_VERSION');

    -- The working version stays in place: `app.confirm_document_file` replaces it once the file is in storage.
    insert into public.document_versions (
        tenant_id, document_id, file_name, file_type_code, file_size, is_current, awaiting_file
    ) values (
        v_tenant, p_document_id, p_file_name, lower(p_file_type_code), p_file_size, false, true
    ) returning id into v_version_id;

    return v_version_id;
end;
$function$;

comment on function app.add_document_version(uuid, text, text, bigint) is
  'Prepares a new version of a document. Version number, storage path and uploader are all system-derived; a version''s identity is immutable once written. The working version stays until app.confirm_document_file.';

revoke execute on function app.add_document_version(uuid, text, text, bigint) from public;
grant  execute on function app.add_document_version(uuid, text, text, bigint) to authenticated;

create function app.publish_document_version()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
    v_actor uuid := app.current_user_id();
    v_doc record;
    v_stored jsonb;
    v_overtaken boolean;
begin
    -- service_role / migration path, as in app.enforce_document_version_integrity.
    if (select auth.uid()) is null then
        return null;
    end if;

    select o.metadata into v_stored
    from storage.objects o
    where o.bucket_id = app.document_bucket() and o.name = new.storage_path;
    if not found then
        raise exception 'the file of this version is not in storage' using errcode = '23514';
    end if;

    -- Storage measured the file itself. One that is not the declared size and type is another file: it is never
    -- published, and because a stored object is never replaced, the member sends a new version.
    if (new.file_size is not null and (v_stored ->> 'size')::bigint is distinct from new.file_size)
       or lower(split_part(coalesce(v_stored ->> 'mimetype', ''), ';', 1)) is distinct from
          (case new.file_type_code when 'pdf' then 'application/pdf' when 'jpg' then 'image/jpeg'
                else 'image/' || new.file_type_code end) then
        raise exception 'the stored file is not the one this version describes' using errcode = '23514';
    end if;

    -- The integrity trigger holds the document's lock: two uploads of one document arrive one after the other.
    select d.document_type_code, d.current_version_id, d.is_archived, d.lifecycle_status_code
      into v_doc
    from public.documents d
    where d.id = new.document_id and d.tenant_id = new.tenant_id;
    if v_doc.is_archived or v_doc.lifecycle_status_code = 'archived' then
        raise exception 'cannot add a version to an archived document';
    end if;

    v_overtaken := exists (select 1 from public.document_versions dv
                            where dv.document_id = new.document_id and dv.tenant_id = new.tenant_id
                              and dv.is_current and dv.version_number > new.version_number);
    if not v_overtaken then
        -- Demote first: the partial unique index permits one current version per document.
        update public.document_versions set is_current = false
        where document_id = new.document_id and tenant_id = new.tenant_id and is_current;
        update public.document_versions set is_current = true where id = new.id;
        update public.documents set current_version_id = new.id, updated_at = now() where id = new.document_id;
    end if;

    if v_doc.current_version_id is null then
        perform app.record_event(
            new.tenant_id, 'document_uploaded', 'document', new.document_id, v_actor,
            null, 'active', null,
            jsonb_build_object('document_type_code', v_doc.document_type_code, 'file_type_code', new.file_type_code,
                               'version_id', new.id),
            'info'
        );
    else
        perform app.record_event(
            new.tenant_id, 'document_version_created', 'document', new.document_id, v_actor,
            null, 'active', null,
            jsonb_build_object('version_id', new.id, 'file_type_code', new.file_type_code)
              || case when v_overtaken then jsonb_build_object('overtaken', true) else '{}'::jsonb end,
            'info'
        );
    end if;
    return null;
end;
$function$;

comment on function app.publish_document_version() is
  'The one place where a document version becomes the current one: a trigger on the step from waiting to arrived, once storage holds the declared file.';

revoke execute on function app.publish_document_version() from public;

create trigger document_versions_publish_arrived
    after update of awaiting_file on public.document_versions
    for each row when (old.awaiting_file and not new.awaiting_file)
    execute function app.publish_document_version();

create function app.confirm_document_file(p_version_id uuid)
 returns text
 language plpgsql
 set search_path to ''
as $function$
declare
    v_version record;
begin
    if app.current_tenant_id() is null then
        raise exception 'no active tenant for caller';
    end if;

    -- Everything here is read and written under the caller's own row rules.
    select dv.awaiting_file, dv.storage_path, dv.document_id, d.document_type_code
      into v_version
    from public.document_versions dv
    join public.documents d on d.id = dv.document_id and d.tenant_id = dv.tenant_id
    where dv.id = p_version_id and dv.uploaded_by = app.current_user_id();
    if not found then
        raise exception 'the upload is not in your tenant, or it is not yours';
    end if;

    -- The right is asked before any answer, so a member who lost it is told that and not that a file is missing.
    perform app.authorize(case when v_version.document_type_code = 'payment_proof' then 'MANAGE_TENANT_SETTINGS'
                               else 'CREATE_DOCUMENT_VERSION' end);

    if v_version.awaiting_file then
        if not exists (select 1 from storage.objects o
                        where o.bucket_id = app.document_bucket() and o.name = v_version.storage_path) then
            return 'waiting';
        end if;
        -- Wait here for whoever is working on the document, while this holds nothing else. The update then starts after the
        -- wait, so the integrity trigger asks for the right and the sight of the document as they are now.
        perform 1 from public.documents d where d.id = v_version.document_id for no key update;
        update public.document_versions set awaiting_file = false where id = p_version_id and awaiting_file;
    end if;

    select dv.is_current into v_version from public.document_versions dv where dv.id = p_version_id;
    if not found then
        raise exception 'the upload is not in your tenant, or it is not yours';
    end if;
    return case when v_version.is_current then 'current' else 'earlier' end;
end;
$function$;

comment on function app.confirm_document_file(uuid) is
  'Makes the caller''s uploaded version current once its file is in storage. Answers waiting, current or earlier; asked again it writes nothing.';

revoke execute on function app.confirm_document_file(uuid) from public;
grant  execute on function app.confirm_document_file(uuid) to authenticated;

CREATE OR REPLACE FUNCTION app.enforce_document_version_integrity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_actor uuid;
    v_doc_type text;
begin
    -- service_role / migration path (canon 35 principle 6), consistent with every other guard here.
    if (select auth.uid()) is null then
        if tg_op = 'INSERT' and new.storage_path is null then
            new.storage_path := app.document_storage_path(
                new.tenant_id, new.document_id, coalesce(new.version_number, 1));
        end if;
        return new;
    end if;

    -- LIC-3: a version of a payment-proof document costs MANAGE_TENANT_SETTINGS, the permission its
    -- RPC charges, because CREATE_DOCUMENT_VERSION is gated on the `documents` entitlement that a
    -- `starter` tenant does not have -- and paying for your plan cannot be a plan feature. If the
    -- parent is not visible the lookup yields NULL and we fall through to the STRICTER default,
    -- which is the safe direction (BOOK-1: an RLS-filtered read must never weaken a guard).
    select d.document_type_code into v_doc_type
    from public.documents d
    where d.id = new.document_id and d.tenant_id = new.tenant_id;

    -- Direct DML now costs the same permission the RPC always charged. Every role holding
    -- UPLOAD_DOCUMENT also holds CREATE_DOCUMENT_VERSION (verified against the live seed), so this
    -- adds no new barrier to any legitimate upload.
    if v_doc_type = 'payment_proof' then
        perform app.authorize('MANAGE_TENANT_SETTINGS');
    else
        perform app.authorize('CREATE_DOCUMENT_VERSION');
    end if;

    v_actor := app.current_user_id();

    if tg_op = 'INSERT' then
        -- One number at a time: without this lock two uploads started together both take the same next number.
        perform 1 from public.documents d2
        where d2.id = new.document_id and d2.tenant_id = new.tenant_id
        for no key update;

        -- A member's version always waits for its file. Only the payment proof of a subscription is current at once.
        if current_user <> 'postgres' and v_doc_type is distinct from 'payment_proof' then
            new.awaiting_file := true;
            new.is_current := false;
        end if;

        -- Derived, not accepted. Whatever the caller sent for these four columns is discarded --
        -- that discarding IS the security property, exactly as in SPEC-155.
        new.version_number := coalesce((
            select max(dv.version_number)
            from public.document_versions dv
            where dv.document_id = new.document_id and dv.tenant_id = new.tenant_id
        ), 0) + 1;

        new.storage_path := app.document_storage_path(
            new.tenant_id, new.document_id, new.version_number);

        new.uploaded_by := v_actor;

        -- DOC-7: the retention clock. Every RPC takes the column default; so does this door now.
        new.uploaded_at := now();
        return new;
    end if;

    -- UPDATE: the identity of a version is immutable, and so is what its file was checked against.
    -- Its clock starts once, when its file is confirmed.
    if new.document_id    is distinct from old.document_id
       or new.tenant_id      is distinct from old.tenant_id
       or new.version_number is distinct from old.version_number
       or new.storage_path   is distinct from old.storage_path
       or new.uploaded_by    is distinct from old.uploaded_by
       or new.file_type_code is distinct from old.file_type_code
       or new.file_size      is distinct from old.file_size
       or new.uploaded_at    is distinct from old.uploaded_at then
        raise exception
            'a document version''s identity is immutable: add a new version instead of rewriting one'
            using errcode = 'insufficient_privilege';
    end if;

    -- Which version people open is decided by app.publish_document_version, which looks at the stored file.
    if current_user <> 'postgres'
       and (new.is_current is distinct from old.is_current or (new.awaiting_file and not old.awaiting_file)) then
        raise exception 'a document version is published only by app.confirm_document_file'
            using errcode = 'insufficient_privilege';
    end if;

    -- The file arrived. A member who can no longer see the document does not change the file others open. The lock is never
    -- waited for here: app.confirm_document_file holds it already, and an update that waited while it holds a version could
    -- use a right that was taken away meanwhile, or block another confirmation for good.
    if old.awaiting_file and not new.awaiting_file then
        perform 1 from public.documents d2
        where d2.id = new.document_id and d2.tenant_id = new.tenant_id
        for no key update nowait;
        if not found or old.uploaded_by is distinct from v_actor then
            raise exception 'the upload is not in your tenant, or it is not yours' using errcode = 'insufficient_privilege';
        end if;
        new.uploaded_at := now();
    end if;

    return new;
end
$function$;

CREATE OR REPLACE FUNCTION app.suppress_held_retention_candidate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
    if new.finding_type_code = 'retention_expired'
       and exists (
           select 1
           from public.document_versions dv
           join public.documents d
             on d.tenant_id = dv.tenant_id and d.id = dv.document_id
           where dv.tenant_id = new.tenant_id
             and dv.id = new.document_version_id
             and (d.legal_hold_active or dv.awaiting_file)
       ) then
        return null;
    end if;
    return new;
end
$function$;

alter policy documents_write_own_tenant on storage.objects
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select app.current_tenant_id())::text
    and exists (
      select 1 from public.document_versions dv
      join public.documents d on d.id = dv.document_id and d.tenant_id = dv.tenant_id
      where dv.storage_path = objects.name
        and dv.uploaded_by = (select app.current_user_id())
        and app.has_permission(case when d.document_type_code = 'payment_proof' then 'MANAGE_TENANT_SETTINGS'
                                    else 'CREATE_DOCUMENT_VERSION' end)
    )
    and (select app.mfa_satisfied())
  );

-- Bytes nobody has checked yet are for the member who sent them, not for whoever may read the finished document.
alter policy documents_read_own_tenant on storage.objects
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select app.current_tenant_id())::text
    and exists (
      select 1 from public.document_versions dv
      where dv.storage_path = objects.name
        and (not dv.awaiting_file or dv.uploaded_by = (select app.current_user_id()))
    )
  );

-- The documents that have a version still waiting for its file, among those the caller may see: the member's own row rules
-- decide. The three lists below ask this once each. Reading `document_versions` inside them instead would plan the rules of
-- documents, their links and every linked record once more on every call; this is planned only when a listed document has no
-- current version.
create function app.documents_awaiting_file()
returns uuid[]
language sql
stable
security invoker
set search_path = ''
as $$
    select coalesce(array_agg(distinct w.document_id), '{}')
    from public.document_versions w
    where w.tenant_id = app.current_tenant_id()
      and w.awaiting_file;
$$;

comment on function app.documents_awaiting_file() is
  'The documents the caller may see that have a version whose file has not arrived. Runs under the caller''s row rules.';

revoke execute on function app.documents_awaiting_file() from public;
grant execute on function app.documents_awaiting_file() to authenticated;

-- A document whose first file has not arrived is not yet a document to act on. Each of these four is its earlier body
-- with that one condition more; rights are kept by `create or replace`.
create or replace function app.expiring_documents(
    p_within_days integer default 30
)
returns table (
    document_id uuid,
    document_type_code text,
    title text,
    expires_at timestamptz,
    days_until_expiry integer,
    is_confidential boolean
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_within_days is null or p_within_days < 0 then
        raise exception 'p_within_days must be zero or positive';
    end if;

    return query
    select
        d.id,
        d.document_type_code,
        d.title,
        d.expires_at,
        (d.expires_at::date - current_date) as days_until_expiry,
        d.is_confidential
    from public.documents d
    where d.tenant_id = v_tenant
      and d.expires_at is not null
      and d.is_archived = false
      and d.lifecycle_status_code <> 'archived'
      and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
      and d.expires_at <= now() + make_interval(days => p_within_days)
    order by d.expires_at;
end;
$$;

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
$$;

create or replace function app.financial_documents()
returns table (
    document_id uuid,
    document_type_code text,
    title text,
    lifecycle_status_code text,
    is_confidential boolean,
    invoice_id uuid,
    receipt_id uuid
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    return query
    select
        d.id,
        d.document_type_code,
        d.title,
        d.lifecycle_status_code,
        d.is_confidential,
        dl.invoice_id,
        dl.receipt_id
    from public.documents d
    left join lateral (
        select l.invoice_id, l.receipt_id
        from public.document_links l
        where l.document_id = d.id
          and (l.invoice_id is not null or l.receipt_id is not null)
        limit 1
    ) dl on true
    where d.tenant_id = v_tenant
      and d.is_archived = false
      and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
      and (d.document_type_code in ('invoice', 'receipt')
           or dl.invoice_id is not null
           or dl.receipt_id is not null)
    order by d.created_at desc;
end;
$$;
