-- SPEC-361 G24: branch scope for approval requests, passengers with no customer, and the ledger.
--
-- FOUND (live schema, measured on the training tenant of G24):
--   * public.approval_requests.scope_read was tenant-only, so every member of a tenant read every
--     approval request of every branch: who asked, for which booking item, and why.
--   * public.passengers.tenant_isolation let a passenger with no customer through on the tenant alone, so
--     passport and visa data of such a passenger crossed branches.
--   * public.journal_entries.scope_read, public.journal_entry_lines.scope_read and the single
--     public.financial_accounts.tenant_isolation policy were tenant-only, so any member read the ledger and
--     every account's opening balance. Every writer of them already holds VIEW_FINANCIAL_DOCUMENTS.
--
-- THE SHAPE:
--   * approval_requests: a member reads a request when the booking item it names is visible to them,
--     when they asked for it, when they read the whole tenant, or, for a request with no booking item,
--     when they hold the reviewer key of its type (scope_update's own CASE). A request on a booking item is
--     inserted only when that item is visible. scope_update stays: it reads through scope_read.
--   * passengers: an owning branch_id, derived and guarded exactly as customers (G26) and company assets
--     (G23) have one. A passenger with a customer follows the customer; one without is seen tenant-wide, in
--     its owning branch, or through a visible booking item it travels on. An existing passenger takes its
--     customer's branch or its tenant's only branch; any other stays NULL (fail closed).
--   * journal_entries and financial_accounts: read only with VIEW_FINANCIAL_DOCUMENTS or tenant-wide read
--     (the payments convention); journal_entry_lines follow their visible header. The financial_accounts
--     write policies stay tenant-only: the capability is charged by its trigger, not in RLS (test 102).
--
-- Decided with reasons in DECISION-SPEC-361.md.

-- =============================================================================================
-- A. APPROVAL REQUESTS
-- =============================================================================================
drop policy scope_read on public.approval_requests;
create policy scope_read on public.approval_requests
    for select to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and (
            (select app.has_tenant_wide_read())
            or requested_by = (select app.current_user_id())
            or (booking_item_id is not null
                and exists (select 1 from public.booking_items bi where bi.id = approval_requests.booking_item_id))
            or (booking_item_id is null
                and case approval_type_code
                        when 'finance_execution_approval' then (select app.has_permission('APPROVE_FINANCE'))
                        when 'subscription_approval' then (select app.has_permission('REVIEW_SUBSCRIPTION_PAYMENT'))
                        else (select app.has_permission('REVIEW_APPROVAL_REQUEST'))
                    end)
        )
    );

-- A member may not plant a request on a booking item of a branch it cannot see: the item must be visible.
drop policy scope_insert on public.approval_requests;
create policy scope_insert on public.approval_requests
    for insert to authenticated
    with check (
        tenant_id = (select app.current_tenant_id())
        and (booking_item_id is null
             or exists (select 1 from public.booking_items bi where bi.id = approval_requests.booking_item_id))
    );

-- =============================================================================================
-- B. PASSENGERS WITH NO CUSTOMER: AN OWNING BRANCH, AS CUSTOMERS AND COMPANY ASSETS HAVE
-- =============================================================================================
alter table public.passengers add column branch_id uuid;

-- Tenant-qualified like every other branch reference (test 14): no single-column cross-tenant path.
alter table public.passengers add constraint passengers_branch_id_fkey
    foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

-- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
-- write-capability triggers stay out of it. A passenger takes its customer's branch; a tenant with one
-- active branch has nowhere else for the rest to belong; any other existing passenger stays NULL, seen
-- only company-wide or through a visible booking item (fail closed).
alter table public.passengers disable trigger user;
update public.passengers p
   set branch_id = c.branch_id
  from public.customers c
 where c.id = p.customer_id and p.branch_id is null and c.branch_id is not null;
update public.passengers p
   set branch_id = (select b.id from public.branches b where b.tenant_id = p.tenant_id and b.is_active)
 where p.branch_id is null
   and (select count(*) from public.branches b where b.tenant_id = p.tenant_id and b.is_active) = 1;
alter table public.passengers enable trigger user;

create index passengers_tenant_branch_idx on public.passengers (tenant_id, branch_id);

-- The owning branch is the one given, else the creator's primary placement, else the tenant's only
-- active branch. DEFINER so the sole-branch count is the tenant's, not the caller's visible set. The
-- body never names the table: test 103 pins every function that does.
create or replace function app.derive_passenger_owning_branch()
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

create trigger passengers_derive_owning_branch
    before insert on public.passengers
    for each row execute function app.derive_passenger_owning_branch();

create or replace function app.guard_passenger_branch_change()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
    if new.branch_id is distinct from old.branch_id
       and (select auth.uid()) is not null
       and not app.has_tenant_wide_read() then
        raise exception 'only a company-wide manager may move a passenger between branches'
            using errcode = '42501';
    end if;
    return new;
end;
$function$;

create trigger passengers_guard_branch_change
    before update on public.passengers
    for each row execute function app.guard_passenger_branch_change();

revoke execute on function app.derive_passenger_owning_branch() from public, anon, authenticated;
revoke execute on function app.guard_passenger_branch_change() from public, anon, authenticated;

-- A passenger with a customer follows the customer. One without is seen company-wide, in its owning
-- branch, or through a visible booking item it travels on.
drop policy tenant_isolation on public.passengers;
create policy tenant_isolation on public.passengers
    for all to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and (
            (customer_id is not null
             and exists (select 1 from public.customers c where c.id = passengers.customer_id))
            or (customer_id is null
                and ((select app.has_tenant_wide_read())
                     or branch_id in (select app.visible_branch_ids())
                     or exists (select 1 from public.booking_item_passengers bip where bip.passenger_id = passengers.id)))
        )
    )
    with check (
        tenant_id = (select app.current_tenant_id())
        and (
            (customer_id is not null
             and exists (select 1 from public.customers c where c.id = passengers.customer_id))
            or (customer_id is null
                and ((select app.has_tenant_wide_read())
                     or branch_id in (select app.visible_branch_ids())
                     or exists (select 1 from public.booking_item_passengers bip where bip.passenger_id = passengers.id)))
        )
    );

-- =============================================================================================
-- C. THE LEDGER: JOURNAL ENTRIES AND THEIR LINES
-- =============================================================================================
drop policy scope_read on public.journal_entries;
create policy scope_read on public.journal_entries
    for select to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) or (select app.has_tenant_wide_read()))
    );

drop policy scope_read on public.journal_entry_lines;
create policy scope_read on public.journal_entry_lines
    for select to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and exists (select 1 from public.journal_entries je where je.id = journal_entry_lines.journal_entry_id)
    );

-- =============================================================================================
-- D. FINANCIAL ACCOUNTS
-- =============================================================================================
drop policy tenant_isolation on public.financial_accounts;

create policy scope_read on public.financial_accounts
    for select to authenticated
    using (
        tenant_id = (select app.current_tenant_id())
        and ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) or (select app.has_tenant_wide_read()))
    );

create policy scope_insert on public.financial_accounts
    for insert to authenticated
    with check (tenant_id = (select app.current_tenant_id()));

create policy scope_update on public.financial_accounts
    for update to authenticated
    using (tenant_id = (select app.current_tenant_id()))
    with check (tenant_id = (select app.current_tenant_id()));
