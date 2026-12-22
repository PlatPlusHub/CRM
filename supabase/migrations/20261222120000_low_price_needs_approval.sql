-- Migration: low_price_needs_approval (SPEC-369, Batch 6 F4: feature 27)
--
-- A company could not say "a service sold too close to its cost needs approval": only a person could raise the finance
--   requirement. A company now sets the smallest profit it accepts, as a percent over cost. No value means no rule, and
--   0 means "never below cost".
--
-- The existing approval is reused as it is: finance_approval_required, app.request_finance_approval,
--   app.review_finance_approval, app.withdraw_finance_approval and the gate of 20261219100000. No new approval kind.
-- 1. A price or cost that lands under the rule raises finance_approval_required. An approval given for an earlier price
--    does not cover a new one, so it is cleared and has to be asked for again. A selling price of 0 is "not priced yet".
-- 2. Execution of a service still under the rule is refused until it is approved, or finance has withdrawn the
--    requirement for that price. This also covers services priced before the rule was set, and unpriced ones.
--
-- The trigger's name sorts after booking_items_guard_financials and booking_items_finance_gate on purpose: BEFORE
--   triggers run in name order, so the permission checks judge only what the caller wrote, never what this rule sets.
-- Session-less writers stay exempt by auth.uid() is null, exactly as the finance gate.

alter table public.tenant_settings add column minimum_markup_percent numeric(5,2);
alter table public.tenant_settings add constraint tenant_settings_minimum_markup_percent_check
    check (minimum_markup_percent between 0 and 100 and minimum_markup_percent is distinct from 'NaN'::numeric);
comment on column public.tenant_settings.minimum_markup_percent is
    'The smallest profit over cost, in percent, a service may be sold at without finance approval. Null: no rule. 0: never below cost.';

create or replace function app.enforce_minimum_markup()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_percent numeric;
    v_repriced boolean;
begin
    if auth.uid() is null then
        return new;
    end if;
    select s.minimum_markup_percent into v_percent
    from public.tenant_settings s where s.tenant_id = new.tenant_id;
    if v_percent is null
       or new.selling_amount >= new.cost_amount * (1 + v_percent / 100) then
        return new;
    end if;

    v_repriced := tg_op = 'INSERT';
    if tg_op = 'UPDATE' then
        v_repriced := new.cost_amount is distinct from old.cost_amount
                   or new.selling_amount is distinct from old.selling_amount
                   or new.currency_code is distinct from old.currency_code;
    end if;
    -- A price of 0 raises nothing on a service nobody judged yet, but it never keeps an earlier approval or withdrawal.
    if v_repriced and (new.selling_amount > 0 or new.finance_approval_required
                       or new.finance_approval_withdrawn_at is not null) then
        new.finance_approval_required := true;
        if new.finance_approval_status_code = 'approved' then
            new.finance_approval_status_code := null;
        end if;
    end if;

    if tg_op = 'UPDATE'
       and new.base_status_code in ('in_progress', 'completed')
       and new.base_status_code is distinct from old.base_status_code
       and coalesce(new.finance_approval_status_code, '') <> 'approved'
       and (new.finance_approval_required or new.finance_approval_withdrawn_at is null) then
        raise exception 'execution blocked: the price is under the company minimum and is not approved'
            using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke execute on function app.enforce_minimum_markup() from public;

create trigger booking_items_minimum_markup
    before insert or update on public.booking_items
    for each row execute function app.enforce_minimum_markup();

create or replace function app.set_minimum_markup(p_percent numeric)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_TENANT_SETTINGS');
    insert into public.tenant_settings (tenant_id, minimum_markup_percent)
    values (v_tenant, p_percent)
    on conflict on constraint tenant_settings_one_per_tenant_key do update
        set minimum_markup_percent = excluded.minimum_markup_percent;
end;
$$;
revoke execute on function app.set_minimum_markup(numeric) from public, anon;
grant execute on function app.set_minimum_markup(numeric) to authenticated;
comment on function app.set_minimum_markup(numeric) is
    'Sets or clears (null) the company''s smallest profit over cost. MANAGE_TENANT_SETTINGS. SECURITY DEFINER: tenant_settings has no direct write.';

create or replace function public.set_minimum_markup(p_percent numeric default null)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$ select app.set_minimum_markup(p_percent) $$;
revoke execute on function public.set_minimum_markup(numeric) from public, anon;
grant execute on function public.set_minimum_markup(numeric) to authenticated;
comment on function public.set_minimum_markup(numeric) is
    'HTTP surface for the governed app.set_minimum_markup operation.';
