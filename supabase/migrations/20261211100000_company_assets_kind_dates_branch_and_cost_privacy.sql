-- SPEC-360 G23: company assets -- a kind, renewal dates, branch scope and cost privacy.
--
-- FOUND (live schema, 202607042500 and later):
--   * public.company_assets already holds name, asset_type, purchase_date, purchase_amount, currency_code
--     and status, with the NaN, non-negative and amount-currency pairing checks and the write-capability
--     trigger that charges CREATE_JOURNAL_ENTRY.
--   * Its policy is tenant-only, so every branch of a tenant saw every asset, and authenticated held
--     table-level SELECT, so any member of the tenant could read what an asset cost.
--
-- THE SHAPE:
--   * asset_kind (digital | physical, default physical) and starts_on / ends_on, ends_on >= starts_on.
--   * branch_id with the customers pattern of 20261209100000: a definer trigger derives it from the
--     writer's placement (else the tenant's only active branch), an invoker trigger refuses a move unless
--     the writer is company-wide, and the policy reads tenant AND (company-wide OR a visible branch).
--   * purchase_amount leaves the readable columns. The cost is read through app.company_asset_cost, the
--     masked definer reader of app.item_financials's rule (VIEW_FINANCIAL_DOCUMENTS), and the invoker
--     view public.company_asset_register joins it for the UI. INSERT and UPDATE stay table-level, so the
--     writer (CREATE_JOURNAL_ENTRY, unchanged) still records the amount.
--
-- Decided with reasons in DECISION-SPEC-360.md.

-- =============================================================================================
-- A. KIND AND RENEWAL DATES
-- =============================================================================================
alter table public.company_assets
    add column asset_kind text not null default 'physical',
    add column starts_on date,
    add column ends_on date;

alter table public.company_assets
    add constraint company_assets_asset_kind_check check (asset_kind in ('digital', 'physical')),
    add constraint company_assets_term_order_check check (ends_on is null or starts_on is null or ends_on >= starts_on);

-- =============================================================================================
-- B. OWNING BRANCH
-- =============================================================================================
alter table public.company_assets add column branch_id uuid;

alter table public.company_assets add constraint company_assets_branch_id_fkey
    foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

-- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
-- write-capability triggers stay out of it. A tenant with one active branch has nowhere else for its
-- assets to belong; a multi-branch tenant's existing asset stays NULL, seen only company-wide (fail closed).
alter table public.company_assets disable trigger user;
update public.company_assets a
   set branch_id = (select b.id from public.branches b where b.tenant_id = a.tenant_id and b.is_active)
 where a.branch_id is null
   and (select count(*) from public.branches b where b.tenant_id = a.tenant_id and b.is_active) = 1;
alter table public.company_assets enable trigger user;

create index company_assets_tenant_branch_idx on public.company_assets (tenant_id, branch_id);

-- The body never names the table: test 103 pins every function that does.
create or replace function app.derive_asset_owning_branch()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
    new.branch_id := coalesce(new.branch_id, (select cp.branch_id from app.current_placement() cp));
    if new.branch_id is null then
        select min(b.id::text)::uuid into new.branch_id
          from public.branches b
         where b.tenant_id = new.tenant_id and b.is_active
        having count(*) = 1;
    end if;
    return new;
end;
$function$;

create trigger company_assets_derive_owning_branch
    before insert on public.company_assets
    for each row execute function app.derive_asset_owning_branch();

create or replace function app.guard_asset_branch_change()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
    if new.branch_id is distinct from old.branch_id
       and (select auth.uid()) is not null
       and not app.has_tenant_wide_read() then
        raise exception 'only a company-wide manager may move an asset between branches'
            using errcode = '42501';
    end if;
    return new;
end;
$function$;

create trigger company_assets_guard_branch_change
    before update on public.company_assets
    for each row execute function app.guard_asset_branch_change();

revoke execute on function app.derive_asset_owning_branch() from public, anon, authenticated;
revoke execute on function app.guard_asset_branch_change() from public, anon, authenticated;

-- =============================================================================================
-- C. BRANCH-AWARE TENANT ISOLATION
-- =============================================================================================
drop policy tenant_isolation on public.company_assets;

create policy tenant_isolation on public.company_assets
    as permissive for all to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids()))
    )
    with check (
        tenant_id = (select app.current_tenant_id())
        and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids()))
    );

-- =============================================================================================
-- D. COST PRIVACY
-- =============================================================================================
revoke select on public.company_assets from authenticated;

grant select (id, tenant_id, branch_id, name, asset_type, asset_kind, purchase_date, currency_code,
              status, starts_on, ends_on, created_at, updated_at)
    on public.company_assets to authenticated;

-- The definer reader applies the policy's own tenant and branch filter, because a definer bypasses RLS.
-- permitted is never NULL: a consumer must tell "you may not see this" from "unknown".
create or replace function app.company_asset_cost(p_asset_id uuid)
returns table (purchase_amount numeric, permitted boolean)
language sql
stable
security definer
set search_path = ''
as $function$
    select case when g.ok then a.purchase_amount end,
           g.ok
    from public.company_assets a
    cross join lateral (
        select coalesce(app.has_permission('VIEW_FINANCIAL_DOCUMENTS'), false) as ok
        -- offset 0 asks the permission once per row, not once per column (SPEC-352).
        offset 0
    ) g
    where a.id = p_asset_id
      and a.tenant_id = app.current_tenant_id()
      and (app.has_tenant_wide_read() or a.branch_id in (select app.visible_branch_ids()))
$function$;

revoke all on function app.company_asset_cost(uuid) from public, anon;
grant execute on function app.company_asset_cost(uuid) to authenticated;

create view public.company_asset_register
with (security_invoker = true)
as
select a.id,
       a.tenant_id,
       a.branch_id,
       a.name,
       a.asset_type,
       a.asset_kind,
       a.purchase_date,
       a.currency_code,
       a.status,
       a.starts_on,
       a.ends_on,
       a.created_at,
       a.updated_at,
       c.purchase_amount,
       coalesce(c.permitted, false) as cost_permitted
from public.company_assets a
left join lateral app.company_asset_cost(a.id) c on true;

revoke all on public.company_asset_register from public, anon, authenticated;
grant select on public.company_asset_register to authenticated;
