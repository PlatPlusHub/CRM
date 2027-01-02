-- Money accounts: a payment or a completed refund can name the cash box or bank account it moved through.
--
-- WHAT WAS THERE. `financial_accounts`, `exchange_rates` and the FA-2 guard on `payments` exist, but no function takes an
-- account, so every payment has none, and a refund has no column for one. FA-2 (owner, 2026-09-09) is used as it is: an
-- account in another currency needs a recorded rate for exactly that pair. An invoice is still paid only in its own currency.
--
-- WHAT THIS ADDS. (1) Account and rate on the three functions that move money, optional, so every old call still works.
-- (2) The same rule for refunds. (3) The source of a rate, beside its date and its setter (owner note P-02, 2026-12-23).
-- (4) A switched-off account takes no new money. (5) A trace for a new account and for every later change. (6) Two reads:
-- the balances, and one account's movements. Money with no account is shown as such, never hidden in a total.

-- 1. The source of a rate, in words ("Central bank, sell rate"). Frozen with the rate once recorded money cites it.
alter table public.exchange_rates add column source_note text
    constraint exchange_rates_source_note_check check (length(btrim(source_note)) between 1 and 200);
-- A rate sent without a time starts when it is saved, the same instant as created_at, so the same form sent again can tell.
alter table public.exchange_rates alter column effective_at set default now();

CREATE OR REPLACE FUNCTION app.guard_exchange_rate_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
    if tg_op = 'UPDATE'
       and (new.tenant_id, new.from_currency_code, new.to_currency_code, new.rate, new.effective_at, new.source_note)
           is distinct from (old.tenant_id, old.from_currency_code, old.to_currency_code, old.rate, old.effective_at, old.source_note) then
        -- Wait for money that is still going in at this rate: its foreign key holds the row, and only then is it visible below.
        perform 1 from public.exchange_rates r where r.tenant_id = old.tenant_id and r.id = old.id for update;
        if exists (select 1 from public.booking_items b
                    where b.tenant_id = old.tenant_id and b.exchange_rate_id = old.id)
           or exists (select 1 from public.payments p
                       where p.tenant_id = old.tenant_id and p.exchange_rate_id = old.id)
           or exists (select 1 from public.refunds r
                       where r.tenant_id = old.tenant_id and r.exchange_rate_id = old.id)
           or exists (select 1 from public.payment_allocations a
                       where a.tenant_id = old.tenant_id and a.exchange_rate_id = old.id)
           or exists (select 1 from public.exchange_rate_adjustments x
                       where x.tenant_id = old.tenant_id
                         and (x.original_exchange_rate_id = old.id or x.new_exchange_rate_id = old.id)) then
            raise exception 'exchange rate % is cited by recorded money: set a new rate and record an adjustment', old.id
                using errcode = 'check_violation';
        end if;
    end if;
    if (select auth.uid()) is null then
        return new;
    end if;
    perform app.authorize('SET_EXCHANGE_RATE');
    return new;
end;
$function$;

CREATE OR REPLACE FUNCTION app.emit_exchange_rate_set()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_prev jsonb;
    v_next jsonb;
begin
    v_next := jsonb_build_object('from_currency_code', new.from_currency_code, 'to_currency_code', new.to_currency_code,
        'rate', new.rate, 'effective_at', new.effective_at, 'source_note', new.source_note);
    if tg_op = 'UPDATE' then
        v_prev := jsonb_build_object('from_currency_code', old.from_currency_code, 'to_currency_code', old.to_currency_code,
            'rate', old.rate, 'effective_at', old.effective_at, 'source_note', old.source_note);
        if v_prev = v_next then
            return null;
        end if;
    end if;
    perform app.record_event(
        new.tenant_id, 'exchange_rate_set', 'exchange_rate', new.id,
        null, null, null, null,
        jsonb_build_object('exchange_rate_id', new.id, 'previous', v_prev, 'current', v_next),
        'critical');
    return null;
end;
$function$;

-- 2. A refund names its account when it is completed, because that is when the money moves.
alter table public.refunds
    add column financial_account_id uuid,
    add column exchange_rate_id uuid,
    add column account_currency_code text,
    add column account_amount numeric(18, 4),
    add constraint refunds_financial_account_id_fkey foreign key (tenant_id, financial_account_id)
        references public.financial_accounts (tenant_id, id) on delete restrict,
    add constraint refunds_exchange_rate_id_fkey foreign key (tenant_id, exchange_rate_id)
        references public.exchange_rates (tenant_id, id) on delete restrict,
    add constraint refunds_account_currency_code_fkey foreign key (account_currency_code)
        references public.currencies (code) on delete restrict,
    add constraint refunds_account_when_completed_check
        check (financial_account_id is null or refund_status_code = 'completed'),
    -- What left the account is an amount with its currency, from a named account, or nothing at all.
    add constraint refunds_account_amount_needs_currency_check
        check ((account_amount is null) = (account_currency_code is null)
           and (account_amount is null) = (financial_account_id is null)
           and (exchange_rate_id is null or financial_account_id is not null)),
    add constraint refunds_account_amount_no_nan_check check (account_amount is distinct from 'NaN'::numeric),
    add constraint refunds_account_amount_nonneg_check check (account_amount is null or account_amount >= 0);

create index refunds_financial_account_id_idx on public.refunds (tenant_id, financial_account_id)
    where financial_account_id is not null;
create index refunds_exchange_rate_id_idx on public.refunds (tenant_id, exchange_rate_id) where exchange_rate_id is not null;
create index payments_financial_account_id_idx on public.payments (tenant_id, financial_account_id)
    where financial_account_id is not null;

-- FA-2's rule for a row that is not a payment. `payments` keeps its own ratified guard, which also freezes a verified
-- payment; a refund has no verification step. The account's currency and amount are derived, never accepted. The account and
-- the rate are held (`for key share`) while they are read, so neither can change between this and the row that uses it.
create function app.guard_account_posting()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_currency text;
    v_rate record;
begin
    -- This reads past the row rules, so a signed-in caller gets no answer about another company's accounts and rates.
    if (select auth.uid()) is not null and new.tenant_id is distinct from app.current_tenant_id() then
        raise exception 'this money is not in your tenant' using errcode = '42501';
    end if;
    if new.financial_account_id is null then
        if new.exchange_rate_id is not null then
            raise exception 'money with no account cannot carry an exchange rate: there is no account currency to convert into'
                using errcode = '23514';
        end if;
        new.account_currency_code := null;
        new.account_amount := null;
        return new;
    end if;

    select a.currency_code into v_currency
    from public.financial_accounts a
    where a.id = new.financial_account_id and a.tenant_id = new.tenant_id
    for key share;
    if not found then
        return new; -- the foreign key refuses it
    end if;

    new.account_currency_code := v_currency;
    if new.currency_code = v_currency then
        if new.exchange_rate_id is not null then
            raise exception 'currency % already matches the account: no exchange rate may be attached', new.currency_code
                using errcode = '23514';
        end if;
        new.account_amount := new.amount;
        return new;
    end if;

    if new.exchange_rate_id is null then
        raise exception 'cross-currency posting refused: % money through a % account requires an explicit exchange_rate_id (FA-2)',
            new.currency_code, v_currency using errcode = '23514';
    end if;
    select r.rate, r.from_currency_code, r.to_currency_code into v_rate
    from public.exchange_rates r
    where r.id = new.exchange_rate_id and r.tenant_id = new.tenant_id
    for key share;
    if not found then
        raise exception 'exchange rate is not in your tenant' using errcode = '23514';
    end if;
    if v_rate.from_currency_code is distinct from new.currency_code or v_rate.to_currency_code is distinct from v_currency then
        raise exception 'exchange rate converts % -> %, but this posting converts % -> %',
            v_rate.from_currency_code, v_rate.to_currency_code, new.currency_code, v_currency using errcode = '23514';
    end if;
    new.account_amount := new.amount * v_rate.rate;
    return new;
end;
$$;
revoke all on function app.guard_account_posting() from public, anon, authenticated;

-- Triggers fire in the order of their names: this one after the guards that ask for the caller's key, because its refusals
-- name the currency of the account.
create trigger refunds_guard_money_account_posting before insert or update on public.refunds
    for each row execute function app.guard_account_posting();

-- 3. A switched-off account takes no new money (money already in it stays readable and unchanged), and money is never
-- converted at a rate that started after it moved, whichever of the two is written last.
create function app.guard_money_account_is_open()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_starts timestamptz;
    v_active boolean;
begin
    if (select auth.uid()) is not null and new.tenant_id is distinct from app.current_tenant_id() then
        raise exception 'this money is not in your tenant' using errcode = '42501';
    end if;
    -- On a payment this runs before the guard that asks for the key, so it asks first: without the key no answer about the
    -- account or the rate. The guards of a refund and of an expense have asked by now.
    if tg_table_name = 'payments' and (select auth.uid()) is not null then
        if tg_op = 'INSERT' then
            perform app.authorize('RECORD_PAYMENT');
        elsif (new.financial_account_id, new.exchange_rate_id, new.paid_at) is distinct from (old.financial_account_id, old.exchange_rate_id, old.paid_at) then
            perform app.authorize('RECORD_PAYMENT');
        end if;
    end if;
    -- Held while read, as in `guard_account_posting`: on a payment this runs before the ratified guard derives the amount.
    select a.is_active into v_active from public.financial_accounts a
     where a.tenant_id = new.tenant_id and a.id = new.financial_account_id for key share;
    select r.effective_at into v_starts from public.exchange_rates r
     where r.tenant_id = new.tenant_id and r.id = new.exchange_rate_id for key share;
    if v_starts > coalesce((to_jsonb(new) ->> 'paid_at')::timestamptz, (to_jsonb(new) ->> 'completed_at')::timestamptz, now()) then
        raise exception 'the exchange rate starts after the money moved' using errcode = '23514';
    end if;
    if tg_op = 'UPDATE' and new.financial_account_id is not distinct from old.financial_account_id then
        return new;
    end if;
    if not v_active then
        raise exception 'this money account is switched off' using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke all on function app.guard_money_account_is_open() from public, anon, authenticated;

-- Triggers fire in the order of their names: this one before `payments_guard_currency_conversion`.
create trigger payments_guard_account_is_open before insert or update of financial_account_id, exchange_rate_id, paid_at on public.payments
    for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();
create trigger refunds_guard_money_account_is_open before insert or update of financial_account_id, exchange_rate_id, completed_at on public.refunds
    for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();

-- An amount is in steps its currency has: a pound's third decimal would be counted and shown as nothing. The trigger names the
-- column. An older row that already has a finer one keeps it until it is changed.
create function app.guard_amount_step()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_amount numeric := (to_jsonb(new) ->> tg_argv[0])::numeric;
begin
    if tg_op = 'UPDATE' then
        if new.currency_code = old.currency_code and v_amount is not distinct from (to_jsonb(old) ->> tg_argv[0])::numeric then
            return new;
        end if;
    end if;
    if v_amount <> round(v_amount, (select c.decimal_places from public.currencies c where c.code = new.currency_code)) then
        raise exception 'the amount has more decimals than its currency' using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke all on function app.guard_amount_step() from public, anon, authenticated;
create trigger financial_accounts_guard_amount_step before insert or update of opening_balance, currency_code on public.financial_accounts
    for each row execute function app.guard_amount_step('opening_balance');

-- A completed refund is money moved through the account too, so it also fixes the account's currency and type.
CREATE OR REPLACE FUNCTION app.forbid_used_account_redenomination()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_column text;
begin
    if new.currency_code is not distinct from old.currency_code
       and new.financial_account_type_code is not distinct from old.financial_account_type_code then
        return new;
    end if;

    -- Wait for money that is still going in: its foreign key holds the account, and only then is it visible below.
    perform 1 from public.financial_accounts a where a.tenant_id = old.tenant_id and a.id = old.id for update;

    -- Tenant-qualified even though RLS is bypassed here, because it is bypassed here: the composite
    -- FK guarantees a payment's account is in its own tenant, and this predicate says so out loud
    -- rather than relying on the reader to remember it.
    if exists (
        select 1
        from public.payments p
        where p.tenant_id            = old.tenant_id
          and p.financial_account_id = old.id
    ) or exists (
        select 1 from public.refunds r where r.tenant_id = old.tenant_id and r.financial_account_id = old.id
    ) then
        v_column := case
            when new.currency_code is distinct from old.currency_code then 'currency_code'
            else 'financial_account_type_code'
        end;
        raise exception
            'financial_accounts.% is fixed once money has moved through the account: '
            'payments are already recorded against account %',
            v_column, old.id
            using errcode = '42501';
    end if;

    return new;
end
$function$;

-- 4. The trace. `financial_account_created` was registered with no producer; a later change gets one new name.
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
values (null, 'event_type', 'money_account_changed', 'Money Account Changed', 952, true, true);

create function app.emit_money_account_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_new jsonb := to_jsonb(new);
    v_old jsonb;
    v_cols text[] := case when tg_table_name = 'financial_accounts'
        then array['name', 'financial_account_type_code', 'currency_code', 'opening_balance', 'is_active']
        else array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount'] end;
    v_prev jsonb;
    v_next jsonb;
begin
    select jsonb_object_agg(c, v_new -> c) into v_next from unnest(v_cols) as c;
    if tg_op = 'INSERT' then
        perform app.record_event(new.tenant_id, 'financial_account_created', 'financial_account', new.id, app.current_user_id(),
            null, null, null, v_next, 'info');
        return null;
    end if;
    v_old := to_jsonb(old);
    select jsonb_object_agg(c, v_old -> c) into v_prev from unnest(v_cols) as c;
    if v_prev is distinct from v_next then
        perform app.record_event(new.tenant_id, 'money_account_changed',
            case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' else 'refund' end,
            new.id, app.current_user_id(), null, null, null,
            jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return null;
end;
$$;
revoke all on function app.emit_money_account_event() from public, anon, authenticated;

create trigger financial_accounts_emit_event after insert or update on public.financial_accounts
    for each row execute function app.emit_money_account_event();
-- Two accounts of one company never share a name. Nothing stopped that before, so of accounts that already do, the oldest
-- keeps its name and each other one gets the start of its id behind it, as much of it as makes the name free, with the trace
-- above. A company whose subscription ended is included: this is the upgrade, not the company writing.
alter table public.financial_accounts disable trigger financial_accounts_enforce_subscription_write_gate;
do $$
declare
    v_twin record;
    v_name text;
    v_size integer;
begin
    for v_twin in
        select d.* from (select x.id, x.tenant_id, btrim(x.name) as name,
                                row_number() over (partition by x.tenant_id, lower(btrim(x.name)) order by x.created_at, x.id) as n
                         from public.financial_accounts x) d
        where d.n > 1 order by d.tenant_id, d.name, d.n
    loop
        v_size := 8;
        loop
            v_name := v_twin.name || ' (' || left(v_twin.id::text, v_size) || repeat('+', v_size - 36) || ')';
            exit when not exists (select 1 from public.financial_accounts x
                                  where x.tenant_id = v_twin.tenant_id and lower(btrim(x.name)) = lower(v_name));
            v_size := v_size + 1;
        end loop;
        update public.financial_accounts set name = v_name where id = v_twin.id;
    end loop;
end $$;
alter table public.financial_accounts enable trigger financial_accounts_enforce_subscription_write_gate;
create unique index financial_accounts_tenant_name_key on public.financial_accounts (tenant_id, lower(btrim(name)));
create trigger payments_emit_account_change after update of financial_account_id, exchange_rate_id on public.payments
    for each row execute function app.emit_money_account_event();
-- Completing a refund already records `refund_completed`; only a later change of its account is news.
create trigger refunds_emit_account_change after update of financial_account_id, exchange_rate_id on public.refunds
    for each row when (old.refund_status_code = 'completed') execute function app.emit_money_account_event();

-- 5. The three functions that move money. A new argument makes a new signature, so the old one goes first.
drop function public.record_payment(uuid, numeric, text, timestamptz, text, uuid);
drop function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid);
drop function app.record_payment(uuid, numeric, text, timestamptz, text);
drop function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid);
drop function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid);
drop function app.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text);
drop function public.advance_refund(uuid, text, text);
drop function app.advance_refund(uuid, text, text);

CREATE OR REPLACE FUNCTION app.record_payment(p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone DEFAULT now(), p_reference_number text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_inv record;
    v_already numeric;
    v_remaining numeric;
    v_payment_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_amount is null or p_amount <= 0 then
        raise exception 'payment amount must be greater than zero';
    end if;
    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'payment_method' and code = p_payment_method_code
    ) then
        raise exception 'unknown payment_method: %', p_payment_method_code;
    end if;

    select id, customer_id, booking_id, booking_item_id, currency_code, total_amount, status_code, voided_at, is_archived
      into v_inv
    from public.invoices
    where id = p_invoice_id and tenant_id = v_tenant;
    if not found then
        raise exception 'invoice is not in your tenant';
    end if;
    if v_inv.is_archived or v_inv.voided_at is not null then
        raise exception 'invoice is archived or voided';
    end if;
    if v_inv.status_code not in ('issued', 'partially_paid', 'overdue') then
        raise exception 'only an issued/partially_paid/overdue invoice can be paid (is %)', v_inv.status_code;
    end if;

    perform app.authorize('RECORD_PAYMENT');

    -- Serialise allocation for this invoice so concurrent payments cannot over-allocate.
    perform pg_advisory_xact_lock(hashtextextended(p_invoice_id::text, 0));

    select coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) into v_already
    from public.payment_allocations pa
    where pa.invoice_id = p_invoice_id and pa.tenant_id = v_tenant;

    v_remaining := v_inv.total_amount - v_already;
    if p_amount > v_remaining then
        raise exception 'payment % exceeds invoice outstanding % (total %, already allocated %)',
            p_amount, v_remaining, v_inv.total_amount, v_already;
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    insert into public.payments (
        tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id, currency_code,
        payment_method_code, reference_number, amount, paid_at, received_by, created_by,
        financial_account_id, exchange_rate_id
    ) values (
        v_tenant, 'customer_payment', v_inv.customer_id, v_inv.booking_id, v_inv.booking_item_id, v_inv.currency_code,
        p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor,
        p_financial_account_id, p_exchange_rate_id
    ) returning id into v_payment_id;

    -- PAY-5 / FIN-11: `payment_allocations_settle_invoice` moves the invoice to partially_paid / paid
    -- and records invoice_partially_paid / invoice_paid on every door.
    insert into public.payment_allocations (
        tenant_id, payment_id, invoice_id, allocated_amount, currency_code, created_by
    ) values (
        v_tenant, v_payment_id, p_invoice_id, p_amount, v_inv.currency_code, v_actor
    );

    -- PAY-3: `payment_recorded` is produced at commit by `payments_emit_recorded` on every door,
    -- from this payment and the allocation above.

    return v_payment_id;
end;
$function$;

CREATE OR REPLACE FUNCTION app.record_supplier_payment(p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid DEFAULT NULL::uuid, p_paid_at timestamp with time zone DEFAULT now(), p_reference_number text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_payment_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_amount is null or p_amount <= 0 then
        raise exception 'payment amount must be greater than zero';
    end if;
    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'payment_method' and code = p_payment_method_code
    ) then
        raise exception 'unknown payment_method: %', p_payment_method_code;
    end if;

    perform 1 from public.suppliers where id = p_supplier_id and tenant_id = v_tenant;
    if not found then
        raise exception 'supplier is not in your tenant';
    end if;
    if p_booking_id is not null then
        perform 1 from public.bookings where id = p_booking_id and tenant_id = v_tenant;
        if not found then
            raise exception 'booking is not in your tenant';
        end if;
    end if;

    perform app.authorize('RECORD_PAYMENT');

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    insert into public.payments (
        tenant_id, payment_direction_code, supplier_id, booking_id, currency_code,
        payment_method_code, reference_number, amount, paid_at, received_by, created_by,
        financial_account_id, exchange_rate_id
    ) values (
        v_tenant, 'supplier_payment', p_supplier_id, p_booking_id, p_currency_code,
        p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor,
        p_financial_account_id, p_exchange_rate_id
    ) returning id into v_payment_id;

    -- PAY-3: `supplier_payment_recorded` is produced at commit by `payments_emit_recorded` on every
    -- door, from this row.

    return v_payment_id;
end;
$function$;

CREATE OR REPLACE FUNCTION app.advance_refund(p_refund_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid, p_seen_updated_at timestamptz DEFAULT NULL::timestamptz)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_rf record;
    v_event text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    select id, refund_status_code, customer_id, amount, currency_code, updated_at
      into v_rf
    from public.refunds
    where id = p_refund_id and tenant_id = v_tenant
    for update; -- a second completion waits here, then finds the refund already completed
    if not found then
        raise exception 'refund is not in your tenant';
    end if;

    select t.ev into v_event
    from (values
        ('requested',  'approved',   'refund_approved'),
        ('requested',  'rejected',   'refund_rejected'),
        ('requested',  'cancelled',  'refund_cancelled'),
        ('approved',   'processing', 'refund_processing'),
        ('approved',   'completed',  'refund_completed'),
        ('approved',   'cancelled',  'refund_cancelled'),
        ('processing', 'completed',  'refund_completed'),
        ('processing', 'cancelled',  'refund_cancelled')
    ) as t(frm, to_s, ev)
    where t.frm = v_rf.refund_status_code and t.to_s = p_to_status;

    if v_event is null then
        raise exception 'refund transition not allowed: % -> %', v_rf.refund_status_code, p_to_status;
    end if;

    perform app.authorize('RECORD_REFUND');

    -- A person decides on the refund their page showed. Read under the lock, so a correction cannot slip in between.
    if p_seen_updated_at is not null and p_seen_updated_at is distinct from v_rf.updated_at then
        raise exception 'the refund was changed since you opened it' using errcode = 'P0001';
    end if;

    if p_to_status <> 'completed' and (p_financial_account_id is not null or p_exchange_rate_id is not null) then
        raise exception 'only a completed refund names the account its money moved through' using errcode = '22023';
    end if;

    perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
    update public.refunds
    set refund_status_code = p_to_status,
        completed_at = case when p_to_status = 'completed' then now() else completed_at end,
        financial_account_id = p_financial_account_id,
        exchange_rate_id = p_exchange_rate_id,
        updated_at = now()
    where id = p_refund_id;

    return p_to_status;
end;
$function$;

-- The doors of the two payments stay the write-once ones (20261226110000): the account and the rate are part of the
-- request, so the same key with another account is refused, never answered with the first payment.
create function app.record_payment_once(
    p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null,
    p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to((jsonb_build_array(
            p_invoice_id, p_amount, p_payment_method_code, p_paid_at, p_reference_number)
            -- Without either, the request is the one a form opened before this change sends again.
            || case when p_financial_account_id is null and p_exchange_rate_id is null then '[]'::jsonb
                    else jsonb_build_array(p_financial_account_id, p_exchange_rate_id) end)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('record_payment', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('RECORD_PAYMENT');
            if not exists (select 1 from public.payments x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.record_payment(
        p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
        p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number,
        p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('record_payment', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

create function public.record_payment(
    p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null,
    p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.record_payment_once(
    p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
    p_paid_at => p_paid_at, p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key,
    p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id)
$function$;

create function app.record_supplier_payment_once(
    p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
    p_booking_id uuid default null, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null,
    p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to((jsonb_build_array(
            p_supplier_id, p_amount, p_currency_code, p_payment_method_code, p_booking_id, p_paid_at,
            p_reference_number)
            -- Without either, the request is the one a form opened before this change sends again.
            || case when p_financial_account_id is null and p_exchange_rate_id is null then '[]'::jsonb
                    else jsonb_build_array(p_financial_account_id, p_exchange_rate_id) end)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('RECORD_PAYMENT');
            if not exists (select 1 from public.payments x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.record_supplier_payment(
        p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
        p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id,
        p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number,
        p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

create function public.record_supplier_payment(
    p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
    p_booking_id uuid default null, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null,
    p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.record_supplier_payment_once(
    p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
    p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id, p_paid_at => p_paid_at,
    p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key,
    p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id)
$function$;

create function public.advance_refund(p_refund_id uuid, p_to_status text, p_reason text default null,
    p_financial_account_id uuid default null, p_exchange_rate_id uuid default null, p_seen_updated_at timestamptz default null)
returns text
language sql
set search_path = ''
as $$ select app.advance_refund(p_refund_id => p_refund_id, p_to_status => p_to_status, p_reason => p_reason, p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id,
    p_seen_updated_at => p_seen_updated_at); $$;

-- 6. The reads. What counts as money moved is written once, here, exactly as `daily_cash_summary` counts it.
create function app.money_movements()
returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
    account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text)
language sql
stable
set search_path = ''
as $$
    select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
           s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number
    from public.payments p
    cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
    where p.tenant_id = (select app.current_tenant_id())
      and p.payment_direction_code in ('customer_payment', 'supplier_payment')
    union all
    select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
           r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null
    from public.refunds r
    cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
    where r.tenant_id = (select app.current_tenant_id())
      and r.refund_status_code = 'completed'
      and r.payment_direction_code in ('customer_refund', 'supplier_refund')
$$;
revoke all on function app.money_movements() from public, anon, authenticated;

-- One row per account, then one row per currency for money that names no account (its id and name are empty).
create function app.financial_account_balances()
returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
    opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz)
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
    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    return query
    with m as materialized (select * from app.money_movements())
    select a.id, a.name, a.financial_account_type_code, a.currency_code, a.is_active, a.opening_balance,
           coalesce(sum(m.account_amount) filter (where m.account_amount > 0), 0),
           coalesce(-sum(m.account_amount) filter (where m.account_amount < 0), 0),
           a.opening_balance + coalesce(sum(m.account_amount), 0),
           count(m.source_id)::integer, max(m.happened_at)
    from public.financial_accounts a
    left join m on m.financial_account_id = a.id
    where a.tenant_id = v_tenant
    group by a.id
    union all
    select null, null, null, m.currency_code, null, null,
           coalesce(sum(m.amount) filter (where m.amount > 0), 0),
           coalesce(-sum(m.amount) filter (where m.amount < 0), 0),
           null, count(*)::integer, max(m.happened_at)
    from m
    where m.financial_account_id is null
    group by m.currency_code
    order by 5 desc nulls last, 2 nulls last, 4;
end;
$$;

-- One account's movements with the balance after each; line 0 is the balance before the period. Without an account id it
-- lists money that names none, with no balance, so that it can be put right.
create function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
    currency_code text, rate numeric, account_amount numeric, balance numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_to date := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
    v_from date := coalesce(p_from, date_trunc('month', v_to)::date);
    v_before numeric;
    -- A customer is named only to a reader whose branches hold the customer, as on the customer's own page.
    v_all boolean := app.has_tenant_wide_read();
    v_branches uuid[] := array(select app.visible_branch_ids());
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
    if v_from > v_to then
        raise exception 'the period starts after its end' using errcode = '22023';
    end if;
    if p_financial_account_id is not null then
        select a.opening_balance + coalesce((select sum(m.account_amount) from app.money_movements() m
                 where m.financial_account_id = a.id and (m.happened_at at time zone 'Africa/Cairo')::date < v_from), 0)
          into v_before
        from public.financial_accounts a
        where a.id = p_financial_account_id and a.tenant_id = v_tenant;
        if not found then
            raise exception 'money account is not in your tenant';
        end if;
    end if;

    return query
    select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before
    where p_financial_account_id is not null
    union all
    select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
           coalesce(c.full_name, c.company_name, s.name), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
           v_before + sum(m.account_amount) over w
    from app.money_movements() m
    left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
    left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
    left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
    where m.financial_account_id is not distinct from p_financial_account_id
      and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
    -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
    window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
    order by 1;
end;
$$;

create function public.financial_account_balances()
returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
    opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz)
language sql
stable
set search_path = ''
as $$ select * from app.financial_account_balances() $$;

create function public.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
    currency_code text, rate numeric, account_amount numeric, balance numeric)
language sql
stable
set search_path = ''
as $$ select * from app.financial_account_movements(p_financial_account_id, p_from, p_to) $$;

do $$
declare
    f regprocedure;
begin
    foreach f in array array[
        'app.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid)',
        'app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)',
        'public.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)',
        'app.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid)',
        'app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid, uuid)',
        'public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid, uuid)',
        'app.advance_refund(uuid, text, text, uuid, uuid, timestamptz)',
        'public.advance_refund(uuid, text, text, uuid, uuid, timestamptz)',
        'app.financial_account_balances()', 'public.financial_account_balances()',
        'app.financial_account_movements(uuid, date, date)', 'public.financial_account_movements(uuid, date, date)'
    ]::regprocedure[] loop
        execute format('revoke execute on function %s from public, anon', f);
        execute format('grant execute on function %s to authenticated', f);
    end loop;
end $$;
