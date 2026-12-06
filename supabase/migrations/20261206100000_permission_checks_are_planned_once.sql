-- A permission check is planned once per session, and a booking item's financials ask it once.
--
-- FOUND / MEASURED (local stack at 922e056, 281 migrations, the FE-4 S7 gate; Sinai Trips demo tenant):
--   * `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were
--     `language sql stable security definer set search_path = ''`. A SECURITY DEFINER function with a SET
--     clause is never inlined, and PostgreSQL's SQL-function executor plans its query again on every call:
--     no plan survives from one call to the next. Every RLS policy, every `app.*` reader and every masked
--     column calls these helpers, so a list paid the planner thousands of times.
--   * `app.item_financials` asks `g.ok` in six output columns. The planner flattens the `g` lateral into
--     each of them, so `app.has_permission('VIEW_FINANCIAL_DOCUMENTS')` and `app.current_user_id()` ran six
--     times for every booking item (pg_stat_xact_user_functions on one item: has_permission 6 calls).
--   * Measured (track_functions = all, impersonated `authenticated`, rolled back): the ceo's read of
--     `public.booking_item_profit` took 12-15 s and the seller's 10.7 s; the seller's
--     `my_sales_performance` 2.72 s; the documents list 259 ms, the bookings list 236 ms and the leads
--     list 208 ms. Nine Playwright tests of the FE-4 S7 gate timed out on those reads.
--
-- THE SHAPE. The four helpers become `language plpgsql` with the same query as `return (...)`: PL/pgSQL
-- prepares each query once per session and reuses the plan. Their names, arguments, return types,
-- volatility, SECURITY DEFINER, the empty search_path, owner, grants and comments are unchanged, and each
-- query is the same text, comments included. `app.item_financials` stays `language sql` and gains
-- `offset 0` inside the `g` lateral, which keeps the subquery from being flattened: `g.ok` is computed once
-- per item and the six columns read it.
--
-- DERIVED (same data, same method, after this migration): the ceo's profit read 0.21-0.73 s, the seller's
-- 108 ms; `my_sales_performance` 55 ms; documents 88 ms, bookings 24 ms, leads 26 ms. One item's
-- financials call has_permission once (pgTAP 203). Every caller gets the same rows and the same masking:
-- pgTAP 203 checks finance, the item's seller, a peer without the permission, another tenant, an active
-- deny, the active-tenant switch and the plan ceiling; the whole suite runs unchanged.
--
-- NOT CHANGED: the meaning of every helper; `app.visible_branch_ids` and the other `visible_*` helpers
-- (converting them was measured and gained nothing); RLS policies; every grant (re-asserted below);
-- `apps/web/src/lib/database.types.ts` (no signature changes). Deferred, owner Claude: the `events` RLS
-- keeps timelines at 0.3-0.6 s (trigger: a timeline over 1 s; containment: detail pages only), and the
-- document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per
-- request).

create or replace function app.current_tenant_id()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  return (
  select u.tenant_id
  from public.users u
  where u.auth_user_id = (select auth.uid())
    and u.is_active
    and (
      nullif(current_setting('app.active_tenant_id', true), '') is null
      or u.tenant_id = nullif(current_setting('app.active_tenant_id', true), '')::uuid
    )
  limit 1
  );
end;
$function$;

create or replace function app.current_user_id()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  return (
    select u.id
    from public.users u
    where u.auth_user_id = (select auth.uid())
      and u.is_active
      and u.tenant_id = app.current_tenant_id()
    limit 1
  );
end;
$function$;

create or replace function app.plan_allows(p_feature_code text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  return (
    select case
        when p_feature_code is null then true
        else coalesce((
            select fe.is_enabled
            from public.subscriptions s
            join public.feature_entitlements fe
              on fe.subscription_plan_id = s.subscription_plan_id
             and fe.feature_code = p_feature_code
            where s.tenant_id = app.current_tenant_id()
            order by s.created_at desc
            limit 1
        ), true)
    end
  );
end;
$function$;

create or replace function app.has_permission(p_permission_key text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  return (
    with me as (
        select u.id, u.tenant_id
        from public.users u
        where u.auth_user_id = (select auth.uid())
          and u.is_active
          and u.tenant_id = app.current_tenant_id()
    ),
    perm as (
        select p.id, p.required_feature_code
        from public.permissions p
        where p.key = p_permission_key and p.is_active
    ),
    override as (
        select g.effect
        from public.user_permission_grants g
        join me on me.id = g.user_id and me.tenant_id = g.tenant_id
        join perm on perm.id = g.permission_id
        where g.is_active
          and g.starts_at <= now()
          and (g.ends_at is null or g.ends_at > now())
    )
    select
        -- An active deny ends the question. Checked first and independently of every grant path.
        not exists (select 1 from override where effect = 'deny')
        and (
            exists (select 1 from override where effect = 'grant')
            or exists (
                select 1
                from me
                join public.user_role_assignments ura
                    on ura.user_id = me.id
                   and ura.tenant_id = me.tenant_id
                   and ura.is_active
                   -- AUTH-2 (202607060700): an assignment that has not started grants nothing. The
                   -- same predicate the `override` CTE eight lines above already applies to
                   -- `user_permission_grants`, and the same one `app.visible_branch_ids` and
                   -- `app.visible_department_ids` apply to THIS table.
                   and ura.starts_at <= now()
                   and (ura.ends_at is null or ura.ends_at > now())
                join public.roles r on r.id = ura.role_id and r.is_active
                join public.role_permissions rp on rp.role_id = ura.role_id
                join perm on perm.id = rp.permission_id
            )
        )
        and app.plan_allows((select required_feature_code from perm))
  );
end;
$function$;

create or replace function app.item_financials(p_booking_item_id uuid)
returns table (
    cost_amount numeric,
    commission_rate numeric,
    profit numeric,
    commission_amount numeric,
    company_profit numeric,
    permitted boolean
)
language sql
stable
security definer
set search_path = ''
as $function$
    select case when g.ok then coalesce(bi.cost_amount, 0) end,
           case when g.ok then bi.commission_rate end,
           case when g.ok then v.gross end,
           case when g.ok then round(greatest(v.gross, 0) * coalesce(bi.commission_rate, 0), 2) end,
           case when g.ok then v.gross - round(greatest(v.gross, 0) * coalesce(bi.commission_rate, 0), 2) end,
           g.ok
    from public.booking_items bi
    cross join lateral (
        select coalesce(bi.selling_amount, 0) - coalesce(bi.cost_amount, 0) as gross
    ) v
    cross join lateral (
        -- coalesce is load-bearing, not defensive tidying. `x in (a, b, c)` returns NULL rather
        -- than false when x matches none of them and any is NULL, which is the normal case here --
        -- most items have no operational owner. The masking still worked (`case when null` yields
        -- null), but `permitted` came back NULL, so a consumer could not distinguish "you may not
        -- see this" from "unknown". A flag that is sometimes NULL is not a flag.
        select coalesce(
                   app.has_permission('VIEW_FINANCIAL_DOCUMENTS')
                   or coalesce(app.current_user_id() in
                       (bi.owner_user_id, bi.sales_owner_user_id, bi.operational_owner_user_id), false),
                   false) as ok
        -- offset 0 keeps this subquery from being flattened into the six columns above, so the
        -- permission is asked once per item rather than once per column (SPEC-352).
        offset 0
    ) g
    where bi.id = p_booking_item_id
      and bi.tenant_id = app.current_tenant_id()
$function$;

revoke all on function app.current_tenant_id() from public, anon;
revoke all on function app.current_user_id() from public, anon;
revoke all on function app.plan_allows(text) from public, anon;
revoke all on function app.has_permission(text) from public, anon;
revoke all on function app.item_financials(uuid) from public, anon;
grant execute on function app.current_tenant_id() to authenticated;
grant execute on function app.current_user_id() to authenticated;
grant execute on function app.plan_allows(text) to authenticated;
grant execute on function app.has_permission(text) to authenticated;
grant execute on function app.item_financials(uuid) to authenticated;
