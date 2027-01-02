\set ON_ERROR_STOP on
-- ORVION database verification smoke-test
-- Plan reference: 33_sql_migration_plan.md migration 20 (database verification)
-- Executable assertions over the completed database foundation (migrations 1-19). Run against a
-- freshly reset database: raises an exception on the first broken invariant, otherwise prints
-- "ALL CHECKS PASSED". CI-able: a non-zero exit signals a regression.
--   docker exec -i <db> psql -U postgres -d postgres -f - < scripts/verify_database.sql
-- Expected values track the frozen baseline: 100 public base tables, 83 catalog types, 715 catalog
-- (the counts below this line are history; the CHECK constants and their comments are current).
-- Earlier baseline: 77 public base tables, 71 catalog types, 626 catalog
-- values (565 + 4 refund lifecycle events registered by 202607049800, audit 2026-08-10; + 14
-- related_entity_type values seeded by 202607050700 / SPEC-130, which also added the 68th type).
-- NOTE (2026-08-29, GOV-5): this comment said "74 public base tables" while CHECK 2 eighteen lines
-- below asserted 75 -- the prose in a guard drifted from the guard's own code. The ASSERTIONS are
-- 76 -> 77 on 2026-09-04: `document_retention_policies` (RET-1, `202607060500`), the per-(tenant,
-- document-type) retention authority that replaced a zero-arg global function. It ships with ZERO
-- rows, so retention remains undecided and nothing is destroyable.
-- 75 -> 76 on 2026-09-02: `user_permission_grants` (RBAC-3, `202607059800`), the per-user capability
-- override table. Raised deliberately, with the table's purpose recorded, which is the only way this
-- baseline is ever allowed to move.
-- authoritative here; treat any count in this header as a reading aid, never as the expectation.
-- Documented referential exceptions to the restrict default (30 Referential Action Standard):
-- users.auth_user_id -> auth.users ON DELETE SET NULL (ADR-0011); trusted_devices / otp_challenges /
-- totp_enrollments -> auth.users ON DELETE CASCADE (ADR-0012).

do $$
declare
    n int;
    bad text;
begin
    -- 1. Required extensions
    select count(*) into n from pg_extension where extname in ('pgcrypto', 'moddatetime');
    if n <> 2 then raise exception 'CHECK 1 FAILED: expected pgcrypto + moddatetime, found %', n; end if;

    -- 2. Public base table count
    select count(*) into n from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
        where ns.nspname = 'public' and c.relkind = 'r';
    -- 76 since 202607059800 (RBAC-3): `user_permission_grants` is the per-user grant/deny edge the
    -- role-only model had no way to express. The constant is raised because a table was legitimately
    -- added and is live on Primary, never to make a failing guard pass.
    -- 79 since 20261129100000 (DC-2, SPEC-346): `idempotency_keys` records a client write applied once per
    -- tenant, user and key.
    -- 81 since 20261207100000 (SPEC-353, G15): `customer_tags` and `lead_tags` hold the record_tag codes
    -- placed on a customer or a lead, one live row per code.
    -- 87 since 20261210100000 (SPEC-357, G7): six booking_item_* service-detail tables (flight segments,
    -- hotel stays, visa applications, transfer legs, insurance policies, pilgrimages) hold the typed
    -- details of a booking item, each scoped through its item and guarded by app.guard_service_detail_change.
    -- 88 since 20261219110000 (F1 item 2): `pilgrimage_price_caps` holds the ministry price cap per season,
    -- service and category that a hajj or umrah quotation line is checked against.
    -- 89 since 20261220110000 (F1 items 11+16): `sales_targets` holds one monthly sales target per employee,
    -- month and currency, written only through app.set_sales_target.
    -- 91 since 20261221090000 (F2 extension items 5+2): `tenant_settings` holds one row of company choices per
    -- tenant and `user_reminder_preferences` one choice per employee and reminder kind, each written only by its RPC.
    -- 92 since 20261221100000 (F2 items 1, 9, 12): `reminder_log` holds one row per reminder already sent.
    -- 95 since 20261222090000 (F4 item 1): `feature_groups` holds a company's own feature groups and `tenant_features` the
    -- features it moved or switched, each written only by its RPCs.
    -- 99 since 20261227200000 (V1 step 3): `trip_packages` and `trip_package_lines` hold a company's ready-made trips,
    -- `trip_links` the private links a customer opens a trip with and `pilgrimage_season_places` the places per season.
    -- 100 since 20261228120000 (V1 step 4): `expenses` holds what an office paid out, written only by its RPCs.
    if n <> 100 then raise exception 'CHECK 2 FAILED: expected 100 public tables, found %', n; end if;

    -- 3. RLS enabled on every public base table
    select count(*) into n from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
        where ns.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
    if n <> 0 then raise exception 'CHECK 3 FAILED: % public tables without RLS enabled', n; end if;

    -- 4. No RLS-enabled table left without any policy (would be fully locked)
    select string_agg(c.relname, ', ') into bad
        from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
        where ns.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
          and c.relname not in ('integration_cursors')  -- intentionally policy-less: locked to SECURITY DEFINER paths (mig 049300)
          and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname);
    if bad is not null then raise exception 'CHECK 4 FAILED: RLS tables with no policy: %', bad; end if;

    -- 5. Resolution primitives exist in the non-API app schema (canon 35 principle 4: every policy
    --    calls a primitive, so the mechanism evolves in one place).
    select count(*) into n from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
        where ns.nspname = 'app' and p.proname = 'current_tenant_id';
    if n <> 1 then raise exception 'CHECK 5 FAILED: app.current_tenant_id() not found (%)', n; end if;
    select count(distinct p.proname) into n from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
        where ns.nspname = 'app' and p.proname in
              ('current_user_id','has_tenant_wide_read','visible_branch_ids','visible_department_ids','current_placement');
    if n <> 5 then raise exception 'CHECK 5b FAILED: expected 5 read-scope primitives, found %', n; end if;

    -- 5c. The read-scope model is actually attached. A scope-bearing table that fell back to a bare
    --     tenant predicate would still pass every other check here while silently exposing every
    --     branch to every employee, so the policy NAME is asserted per table rather than counted.
    select count(*) into n from pg_policies
        where schemaname = 'public' and policyname = 'scope_isolation'
          and tablename in ('leads','bookings','booking_items','tasks','conversations','complaints',
                            'service_requests','quotations','conversation_messages','quotation_items',
                            'booking_item_passengers','lead_interactions','lead_assignments','invoices',
                            'payments','refunds','receipts','payment_allocations','notifications',
                            'notification_deliveries','customer_notes','offline_conversions',
                            'customer_tags','lead_tags',
                            -- SPEC-357 (G7): the six service-detail tables read through their booking item
                            'booking_item_flight_segments','booking_item_hotel_stays',
                            'booking_item_visa_applications','booking_item_transfer_legs',
                            'booking_item_insurance_policies','booking_item_pilgrimages');
    if n <> 30 then raise exception 'CHECK 5c FAILED: expected 30 scope_isolation policies, found %', n; end if;

    -- 5d. Identity and organization tables must not be writable on the strength of tenancy alone --
    --     that was the path by which any employee could grant themselves the owner role.
    select count(*) into n from pg_policies
        where schemaname = 'public' and policyname = 'scope_insert'
          and tablename in ('user_role_assignments','user_branch_assignments','users','branches',
                            'departments','subscriptions','tenants');
    if n <> 7 then raise exception 'CHECK 5d FAILED: expected 7 permission-gated write policies, found %', n; end if;

    -- 5e. Employee financial privacy: the two margin columns must NOT be reachable through a
    --     table-level grant. A table-level SELECT covers every column including ones added later,
    --     so re-granting the table would silently re-expose one employee's commission to another.
    select count(*) into n from information_schema.role_column_grants
        where grantee = 'authenticated' and table_schema = 'public' and table_name = 'booking_items'
          and column_name in ('cost_amount', 'commission_rate') and privilege_type = 'SELECT';
    if n <> 0 then raise exception 'CHECK 5e FAILED: authenticated can read % margin column(s) on booking_items directly', n; end if;
    select count(*) into n from information_schema.role_table_grants
        where grantee = 'authenticated' and table_schema = 'public' and table_name = 'booking_items'
          and privilege_type = 'SELECT';
    if n <> 0 then raise exception 'CHECK 5e FAILED: booking_items carries a table-level SELECT grant, which overrides the column list'; end if;

    -- 5f. Assignment-history integrity (canon 04: "No assignment history may be deleted"). Both
    --     triggers are asserted by name: without the guard on `leads`, a direct UPDATE silently
    --     erases the first employee, which is the exact defect SPEC-140 closed.
    select count(*) into n from pg_trigger
        where tgname in ('lead_assignments_immutable', 'leads_require_assignment_history',
                         'customers_freeze_first_registration');
    if n <> 3 then raise exception 'CHECK 5f FAILED: expected 3 assignment/first-registration triggers, found %', n; end if;

    -- 5g. Lifecycle transition enforcement (SPEC-149). Asserted per table by trigger name: without
    --     these, `update bookings set booking_status_code = 'issued'` skips the state machine, the
    --     authorization and the events entirely, which is what the guard was built to stop.
    --     11 since DOC-LC-1 wired canon 26's Document Lifecycle machine onto `documents`;
    --     12 since FIN-7 wired the invoice machine (already enforced inside app.issue_invoice and
    --     app.record_payment) onto the DIRECT table door as well.
    select count(*) into n from pg_trigger where tgname like '%_enforce_status_transition' and not tgisinternal;
    if n <> 12 then raise exception 'CHECK 5g FAILED: expected 12 status-transition triggers, found %', n; end if;
    select count(*) into n from app.status_transitions;
    if n < 100 then raise exception 'CHECK 5g FAILED: transition registry holds only % rows', n; end if;

    -- 6. System catalog seed present
    select count(*) into n from catalog_types;
    -- 71 -> 77: SPEC-353 registered record_tag (G15) and the five sub-status families the booking item
    -- had no list for: umrah, hajj, tour, insurance and transport (G9).
    -- 77 -> 82: SPEC-357 (G7) registered cabin_class, board_basis, visa_type, transfer_vehicle_type and
    -- pilgrimage_category, the lists the six service-detail tables' codes are checked against.
    -- 82 -> 83: (20261228120000) registered expense_category.
    if n <> 83 then raise exception 'CHECK 6a FAILED: expected 83 catalog_types, found %', n; end if;
    select count(*) into n from catalog_values;
    -- 603 -> 605: CUST-3 registered customer_credit_threshold_exceeded/_cleared (event_type).
    -- 605 -> 607: VOID-1 registered invoice_voided (event_type) and `cancelled` on
    -- tax_submission_status_code -- the EXTERNAL state ORVION can record but never perform.
    -- 607 -> 611: P3 (`202607060900`) registered `dead_lettered` on notification_delivery_status --
    -- the terminal state that makes "we gave up" a fact rather than an absence -- plus the three
    -- event types the delivery lifecycle emits (notification_delivery_sent / _failed /
    -- _dead_lettered). `app.record_event` REFUSES an unregistered code, so those three are not
    -- decoration: without them every delivery path fails closed at runtime.
    -- The pin moves with the seed; the check is not weakened.
    -- 611 -> 618: PAX-6 registered three manifest-change events, BOOK-8/BOOK-9 one event each,
    -- and RET-1/RET-2 two legal-hold transition events.
    -- 618 -> 621: USR-1 (`20260920120000`) gave public.users the emitter it never had, registering
    -- user_deactivated, user_reactivated and user_identity_bound at sort_order 932-934. All three
    -- are event_type values under an EXISTING catalog type, which is why CHECK 6a's 71 does not
    -- move; and `app.record_event` REFUSES an unregistered code, so they are not decoration --
    -- without them every membership write on the repaired path fails closed at runtime.
    -- 621 -> 622: PH8-9 (SPEC-243) registered `ingested` on offline_conversion_delivery_status --
    -- Google accepted the request and holds its request id; not sent, not re-claimable, resolved only by
    -- a terminal provider status or its deadline. `enforce_catalog_codes` refuses an unregistered code.
    -- 622 -> 623: PAY-10 (SPEC-264) registered payment_allocation_amount_changed at sort_order 935 --
    -- the record of each real change to an allocation's money. `app.record_event` REFUSES an
    -- unregistered code, so without it every allocation correction fails closed at runtime.
    -- 623 -> 624: SPEC-300 (UBA-1) registered user_branch_assignment_changed at sort_order 936 --
    -- the record of a placement changed by UPDATE; `app.record_event` refuses an unregistered code.
    -- 624 -> 625: Batch 6 slice 4 (DEP-2) registered department_changed at sort_order 937 -- the record
    -- of a department renamed, re-typed or deactivated; `app.record_event` refuses an unregistered code.
    -- 625 -> 626: Batch 6 slice 7 (RET-4) registered document_retention_policy_changed at sort_order 938 --
    -- the record of a retention period set or changed; `app.record_event` refuses an unregistered code.
    -- 626 -> 658: SPEC-353 registered 6 department types (G8), 5 record tags (G15), 4 values in each of
    -- the 5 new sub-status families (G9) and branch_changed at sort_order 939, the record of a branch edit.
    -- 658 -> 660: SPEC-356 registered totp_reset (940) and customer_branch_reassigned (941), the records
    -- of a TOTP reset through the account security door and of a customer moved to another branch.
    -- 660 -> 686: SPEC-357 (G7) registered 26 global values under its 5 new lists (cabin_class 4,
    -- board_basis 5, visa_type 8, transfer_vehicle_type 5, pilgrimage_category 4).
    -- 686 -> 689: F2 (20261221090000) registered payment_due, ticketing_deadline and quotation_expiry on
    -- notification_type; `enforce_catalog_codes` refuses a notification of an unregistered kind.
    -- 689 -> 690: F2 (20261221100000) registered quotation_renewed on event_type.
    -- 690 -> 693: F4 (20261222090000, 20261222100000) registered feature_group_changed, feature_switched and
    -- list_value_changed on event_type.
    -- 693 -> 695: (20261223100000) registered user_details_changed and company_details_changed on event_type.
    -- 695 -> 696: (20261224100000) registered user_invited on event_type.
    -- 696 -> 699: (20261227090000) registered branch_hours_changed and holiday_changed on event_type, and (20261227100000)
    -- hotel_deadline on notification_type.
    -- 699 -> 702: (20261227160000) registered trip_package_saved, and (20261227170000) trip_link_created and
    -- trip_links_stopped on event_type.
    -- 702 -> 715: (20261228100000) registered money_account_changed, (20261228120000) six expense_category values,
    -- expense_recorded and expense_cancelled, (20261228130000) statement_mark_changed, (20261228140000) the expense
    -- category commission, (20261228150000) work_handed_over and (20261228160000) quotation_line_corrected.
    if n <> 715 then raise exception 'CHECK 6b FAILED: expected 715 catalog_values, found %', n; end if;

    -- 7. Referential Action Standard: every public FK is restrict/no-action, except the documented
    --    exceptions (users.auth_user_id set null; 3 auth-support cascades to auth.users).
    select count(*) into n
        from pg_constraint c
        join pg_class t on t.oid = c.conrelid
        join pg_namespace ns on ns.oid = t.relnamespace
        where c.contype = 'f' and ns.nspname = 'public' and (
            c.confupdtype <> 'a'
            or not (
                c.confdeltype = 'r'
                or (c.confdeltype = 'c' and c.confrelid = 'auth.users'::regclass)
                or (c.confdeltype = 'n' and c.conname = 'users_auth_user_id_fkey')
            )
        );
    if n <> 0 then raise exception 'CHECK 7 FAILED: % public FK(s) deviate from the Referential Action Standard', n; end if;

    -- 8. Every table carrying updated_at has a maintenance trigger
    select string_agg(c.relname, ', ') into bad
        from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
        where ns.nspname = 'public' and c.relkind = 'r'
          and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'updated_at' and not a.attisdropped)
          and not exists (select 1 from pg_trigger tg where tg.tgrelid = c.oid and not tg.tgisinternal);
    if bad is not null then raise exception 'CHECK 8 FAILED: updated_at tables without a trigger: %', bad; end if;

    -- 9. Append-only immutability triggers on the audit tables
    select count(*) into n from pg_trigger where tgname in ('events_append_only', 'security_events_append_only');
    if n <> 2 then raise exception 'CHECK 9 FAILED: expected 2 append-only triggers, found %', n; end if;

    -- 10. Within ORVION's own schemas (app/public/reporting — never Supabase's platform-internal
    --     schemas such as realtime/storage/auth, which ORVION does not own and did not grant), no
    --     role holds function EXECUTE without schema USAGE (an unusable, silently-broken grant).
    --     Guards the exact defect class found 2026-08-15: orvion_integration had EXECUTE on 4
    --     app-schema RPCs but no USAGE on app itself, discovered only by an actual RPC call
    --     failing with "permission denied for schema app" — the function-level grant alone gave
    --     no warning. Generalized beyond that one role/schema so any future integration role hits
    --     this at db-reset time, not at first live call (SPEC-122).
    select string_agg(distinct pg_get_userbyid(g.grantee) || ' missing USAGE on schema ' || ns.nspname, ', ') into bad
        from pg_proc p
        join pg_namespace ns on ns.oid = p.pronamespace
        cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as g(grantor, grantee, privilege_type, is_grantable)
        where g.privilege_type = 'EXECUTE'
          and g.grantee <> 0  -- 0 = PUBLIC pseudo-grantee; schema USAGE is checked per named role only
          and ns.nspname in ('app', 'public', 'reporting')
          and not has_schema_privilege(g.grantee, ns.oid, 'USAGE');
    if bad is not null then raise exception 'CHECK 10 FAILED: role(s) hold function EXECUTE without schema USAGE (unusable grant): %', bad; end if;

    raise notice 'ALL CHECKS PASSED (100 tables, RLS + policies, resolver + read-scope model, 83/715 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
end
$$;
