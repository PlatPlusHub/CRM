-- A read of one booking's (or a few items') profit costs those rows, not the whole tenant.
--
-- FOUND / MEASURED (local stack at e6771e1, 280 migrations, the FE-4 S2 gate):
--   * `reporting.booking_item_profit` (and `public.booking_item_profit`, `select *` over it) is
--     `booking_items bi cross join lateral app.booking_item_profit(null, bi.id) bip` and returns every
--     column from `bip`, including `booking_id` and `booking_item_id`. `app.booking_item_profit` is
--     plpgsql, so the planner cannot see that those two columns equal `bi.booking_id` and `bi.id`: a
--     filter on them stays on the Function Scan and is applied after the function has run once for
--     every booking item the caller can read.
--   * The booking page reads `booking_item_profit?booking_id=eq.<id>` and the booking lists read
--     `booking_item_id=in.(...)`. On the local e2e tenant (80 booking items, a ceo, EXPLAIN ANALYZE) one
--     booking's read of 2 items ran the function 80 times and took 603 ms, growing with every item the
--     tenant gains; eight Playwright tests of the FE-4 S2 gate timed out on the booking page.
--
-- THE SHAPE. The view takes `booking_item_id` and `booking_id` from `public.booking_items`, the row the
-- function is called for, so a filter on either reaches the table (and `booking_items_booking_id_idx` or
-- the primary key) before the function runs. Every other column still comes from the function, which
-- keeps the tenant, archive and status exclusions and the margin mask (SPEC-139). An item the function
-- excludes returns no row, so the cross join drops it exactly as before.
--
-- DERIVED: the same rows and columns for every caller (pgTAP 202 compares the view with the function);
-- the same filtered read runs the function twice and took 27.9 ms on the same data after the change.
-- `authenticated` already holds SELECT on `booking_items.id` and `booking_items.booking_id`, which the
-- invoker view now reads directly.
--
-- The catalog now reports `booking_item_id` and `booking_id` as NOT NULL (they come from NOT NULL table
-- columns and were never null), so the generated client types narrow those two fields from `string | null`
-- to `string`; `apps/web/src/lib/database.types.ts` is regenerated with this migration.
--
-- NOT CHANGED: `app.booking_item_profit`, `app.item_financials`, the column names, types and order of both
-- views, `security_invoker` on both, every grant (re-asserted below), RLS and column privileges. An
-- unfiltered read still runs the function once per readable item (deferred: owner Claude; trigger: an
-- unfiltered profit list; containment: every client read is filtered by booking or by item ids).

create or replace view reporting.booking_item_profit with (security_invoker = true) as
select bi.id as booking_item_id,
       bi.booking_id,
       bip.currency_code,
       bip.selling_amount,
       bip.cost_amount,
       bip.profit,
       bip.cost_locked
from public.booking_items bi
cross join lateral app.booking_item_profit(null::uuid, bi.id) bip;

revoke all on reporting.booking_item_profit from public, anon;
grant select on reporting.booking_item_profit to authenticated;
revoke all on public.booking_item_profit from public, anon, authenticated;
grant select on public.booking_item_profit to authenticated;
