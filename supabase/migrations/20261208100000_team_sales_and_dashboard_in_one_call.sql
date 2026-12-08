-- A finance holder reads the team's sales, cost, profit and commission per seller; the workspace reads its
-- figures in one call.
--
-- FOUND / MEASURED (local stack at 779ab53, 283 migrations, SPEC-354 gaps G6 and G11; pgTAP 207 and 208 red
-- before this migration, logs in the SPEC-354 decision folder):
--   * G6. A seller reads their own results (`reporting.my_sales_performance`, SPEC-159), but nobody could read
--     the team's: no view or RPC summed sales, cost, gross profit, commission and company profit per seller.
--     Built over `app.item_financials` per row, the sum ran the function once per item: 3,596 ms on 20,020
--     items for a ceo. `authenticated` holds no SELECT on `booking_items.cost_amount` (SPEC-139), so an
--     invoker report cannot read the columns directly.
--   * G11. The workspace's figures were read through `lead_performance`, `booking_pipeline`, `sales_activity`
--     and `booking_items`, every row paged to the client (`everyRow`): four to five reads that grow with the
--     tenant's history on every sign-in.
--
-- THE SHAPE.
--   * `app.team_sales_performance(p_from, p_to, p_branch_id)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS
--     once through `app.authorize` (which also asks the role's MFA), keeps the caller's tenant, and sums the
--     items sold in [p_from, p_to) (a null bound is open) per seller and currency, excluding archived,
--     cancelled and no-show items exactly as `my_sales_performance` does. The per-item arithmetic is
--     `app.item_financials`'s, written over the columns: cost = coalesce(cost, 0); gross = selling - cost;
--     commission = round(greatest(gross, 0) * coalesce(rate, 0), 2); company profit = gross - commission.
--     pgTAP 207 holds the two equal on the same items. 20 ms on the same 20,020 items.
--   * `app.workspace_dashboard(p_sales_since, p_activity_since)`: SECURITY INVOKER, so RLS decides exactly as it
--     does for the four reads it replaces. One row per figure: `lead` per status (count, the caller's count,
--     expected value), `sale` per currency (the caller's items since p_sales_since, under
--     `my_sales_performance`'s filter), `booking` per status (not archived) and `activity` per UTC day since
--     p_activity_since (bookings created, not archived). The client keeps its own month start (business zone)
--     and chart days, and passes them.
--   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
--
-- DERIVED: pgTAP 207 and 208 green; the endpoint list (53) and the function counts move by two.
--
-- NOT CHANGED: `app.item_financials`, the reporting views and their grants, every column privilege
-- (`cost_amount` and `commission_rate` stay unreadable to `authenticated`), RLS and every existing refusal.
-- Deferred, owner Claude: a department manager's view of their own team without VIEW_FINANCIAL_DOCUMENTS
-- (trigger: an owner decision that managers see their team's margin; containment: the RPC refuses them).

create or replace function app.team_sales_performance(
    p_from timestamptz default null,
    p_to timestamptz default null,
    p_branch_id uuid default null)
returns table(
    sales_owner_user_id uuid,
    seller_name text,
    currency_code text,
    item_count bigint,
    selling_total numeric,
    cost_total numeric,
    gross_profit numeric,
    commission_total numeric,
    company_profit numeric)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = '42501';
    end if;

    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    return query
    select bi.sales_owner_user_id,
           max(u.full_name),
           bi.currency_code,
           count(*),
           sum(coalesce(bi.selling_amount, 0)),
           sum(coalesce(bi.cost_amount, 0)),
           sum(v.gross),
           sum(v.commission),
           sum(v.gross - v.commission)
    from public.booking_items bi
    cross join lateral (
        select coalesce(bi.selling_amount, 0) - coalesce(bi.cost_amount, 0) as gross
    ) g
    cross join lateral (
        select g.gross, round(greatest(g.gross, 0) * coalesce(bi.commission_rate, 0), 2) as commission
    ) v
    left join public.users u on u.id = bi.sales_owner_user_id and u.tenant_id = v_tenant
    where bi.tenant_id = v_tenant
      and bi.is_archived = false
      and bi.base_status_code <> all (array['cancelled', 'no_show'])
      and (p_from is null or bi.created_at >= p_from)
      and (p_to is null or bi.created_at < p_to)
      and (p_branch_id is null or bi.sales_owner_branch_id = p_branch_id)
    group by bi.sales_owner_user_id, bi.currency_code
    order by sum(coalesce(bi.selling_amount, 0)) desc, bi.sales_owner_user_id, bi.currency_code;
end;
$function$;

revoke execute on function app.team_sales_performance(timestamptz, timestamptz, uuid) from public, anon;
grant execute on function app.team_sales_performance(timestamptz, timestamptz, uuid) to authenticated;

create or replace function public.team_sales_performance(
    p_from timestamptz default null,
    p_to timestamptz default null,
    p_branch_id uuid default null)
returns table(
    sales_owner_user_id uuid,
    seller_name text,
    currency_code text,
    item_count bigint,
    selling_total numeric,
    cost_total numeric,
    gross_profit numeric,
    commission_total numeric,
    company_profit numeric)
language sql
set search_path to ''
as $function$ select * from app.team_sales_performance(p_from => p_from, p_to => p_to, p_branch_id => p_branch_id); $function$;

revoke execute on function public.team_sales_performance(timestamptz, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.team_sales_performance(timestamptz, timestamptz, uuid) to authenticated;

create or replace function app.workspace_dashboard(
    p_sales_since timestamptz,
    p_activity_since date)
returns table(
    section text,
    code text,
    day date,
    item_count bigint,
    mine_count bigint,
    amount numeric)
language sql
stable
set search_path to ''
as $function$
    select 'lead', l.lead_status_code, null::date, count(*),
           count(*) filter (where l.owner_user_id = app.current_user_id()),
           coalesce(sum(l.expected_value), 0)
    from public.leads l
    group by l.lead_status_code
    union all
    select 'sale', bi.currency_code, null::date, count(*), count(*), sum(coalesce(bi.selling_amount, 0))
    from public.booking_items bi
    where bi.sales_owner_user_id = app.current_user_id()
      and bi.is_archived = false
      and bi.base_status_code <> all (array['cancelled', 'no_show'])
      and bi.created_at >= p_sales_since
    group by bi.currency_code
    union all
    select 'booking', b.booking_status_code, null::date, count(*),
           count(*) filter (where b.owner_user_id = app.current_user_id()), null::numeric
    from public.bookings b
    where not b.is_archived
    group by b.booking_status_code
    union all
    select 'activity', null::text, b.created_at::date, count(*),
           count(*) filter (where b.owner_user_id = app.current_user_id()), null::numeric
    from public.bookings b
    where not b.is_archived
      and b.created_at::date >= p_activity_since
    group by b.created_at::date
$function$;

revoke execute on function app.workspace_dashboard(timestamptz, date) from public, anon;
grant execute on function app.workspace_dashboard(timestamptz, date) to authenticated;

create or replace function public.workspace_dashboard(
    p_sales_since timestamptz,
    p_activity_since date)
returns table(
    section text,
    code text,
    day date,
    item_count bigint,
    mine_count bigint,
    amount numeric)
language sql
set search_path to ''
as $function$ select * from app.workspace_dashboard(p_sales_since => p_sales_since, p_activity_since => p_activity_since); $function$;

revoke execute on function public.workspace_dashboard(timestamptz, date) from public, anon, authenticated;
grant execute on function public.workspace_dashboard(timestamptz, date) to authenticated;
