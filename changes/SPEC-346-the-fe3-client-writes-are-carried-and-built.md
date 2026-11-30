# Change Request — SPEC-346

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Build the FE-3 client writes on the FE-2 read journeys, delegated under the owner's FE-3 approval of client writes on the local stack, and applied to Primary only after the owner's own Gate 2 approval of this exact Draft. This contract supersedes the Cancelled SPEC-345 and carries its 33 payload files with the same code, migration and test blobs; it adds `scripts/verify_database.sql`, whose DATABASE smoke moves to 79 public tables, because SPEC-345's Write Scope left it at 78 and its Finish could not pass. `apps/web` adds three writes, each a server action that calls the product's own function as the signed-in user: activating a membership from the app home, creating a lead from a new-lead page, and logging an interaction on the lead detail. Every form field is parsed and bounded on the server before it reaches a call, and every create carries a fresh idempotency key, so a double submit or a replayed request writes once. Two migrations make the database the enforcer of what the screens rely on. `20261129100000_a_client_write_is_applied_once.sql` adds `idempotency_keys`, `app.claim_idempotency_key` and `app.record_idempotency_key`, the `_once` doors and keyed overloads of `create_lead` and `record_lead_interaction` (DC-2), and revokes the table-wide `SELECT` on `customers` in favour of column grants, so the credit ceiling is read only through `customer_credit` (CUST-18). `20261129110000_an_unassigned_lead_has_no_handler.sql` makes an unassigned lead have no handler, so only `ASSIGN_LEAD` acts on it (LEAD-7). Four pgTAP files change or are added, the generated API contract, the gap register, the disposition, the plan and the backlog record the change, and the local fixture gains a writer. The two migrations are applied once to Platinum Primary `vrvtsxexkiiiivlkdxzp` after Gate 2 and read back; nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

APP-1's staff journeys need the first writes before the CRM is usable: a new hire activates their membership, a seller enters a lead and logs each call. Building them once on the FE-2 pages, the bounded parameters and the timed client avoids rework (DEC-30). Two of the database rules the screens rely on were missing and were found by the FE-3 adversarial tests: a reader could select the credit ceiling straight from `customers` (CUST-18), and an employee without `ASSIGN_LEAD` could act on an unassigned lead (LEAD-7, red before the fix, 12 of 20 failing). A replayed or doubled submit wrote twice (DC-2). The smallest change that closes them at their root is two forward migrations in the existing door and permission shapes, with no new dependency (DEC-33 rule 3).

## Risks

`CREATE TABLE`, `CREATE OR REPLACE FUNCTION` and `REVOKE` on `customers` take short locks; Primary holds zero rows in `customers`, `leads` and `lead_interactions`, and the target objects are absent, so no business row is rewritten. The `customers` revoke removes only the table-wide `SELECT` for `authenticated`; every column the screens and functions read keeps a column grant, and pgTAP 95, 102 and 111 prove the credit ceiling reads only through `customer_credit` and returns 42501 otherwise. The keyed overloads keep the existing signatures and grants, so every existing caller is unchanged. The rollback path is a separately authorized corrective migration that drops the new table, functions and overloads, restores the table grant and the previous `require_lead_handler`. FE-3 write-path load through the web server is UNKNOWN and recorded as a gap; every review is a self-review, never independent (the owner skipped Codex reviews on 2026-11-29); the hosted workflow has run the FE-2 suite, not these 72 runs, so the release candidate's hosted checks prove them on Linux.

## Supersedes / Depends On

Supersedes `changes/SPEC-345-the-fe3-client-writes-are-built.md` (SPEC-345, Approved, then Cancelled at 5a57356f26106e3173149b483c86f790a0a8fc8d because its Original readiness failed only the DATABASE smoke CHECK 2, "expected 78 public tables, found 79"). Depends on SPEC-344 (Complete and released at f8fac95cfe773cbfbee729e35f32153edc07e775), SPEC-343, ADR-0032 and the existing `create_lead`, `record_lead_interaction`, `activate_membership`, `require_lead_handler`, `customer_credit` and `has_permission` definitions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-346-the-fe3-client-writes-are-carried-and-built.md`
- `_ORVION_CANONICAL/manifest.md`
- `supabase/migrations/20261129100000_a_client_write_is_applied_once.sql`
- `supabase/migrations/20261129110000_an_unassigned_lead_has_no_handler.sql`
- `supabase/tests/199_a_client_write_is_applied_once_test.sql`
- `supabase/tests/200_an_unassigned_lead_has_no_handler_test.sql`
- `supabase/tests/95_customer_credit_threshold_test.sql`
- `supabase/tests/111_customer_surface_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/i18n/routing.ts`
- `apps/web/src/app/actions/auth.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/components/ui/textarea.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/app/leads/page.tsx`
- `apps/web/src/app/[locale]/app/leads/new/page.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/scripts/seed-local.mjs`
- `apps/web/e2e/support.ts`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/writes.spec.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/future-backlog.md`
- `scripts/verify_database.sql`
- `reports/evidence/primary-ledger-evidence.json`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
- `supabase/config.toml`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/readiness_population.ps1`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/migration-ci.yml`
- `.github/workflows/web-ci.yml`
- `package.json`
- `package-lock.json`
- `apps/web/package.json`
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, any production integration, email delivery, OD-5, the sign-in lockout policy, n8n, Phase 8 transport, the tenant-provisioning module and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `reports/architecture-decision-records.md`: ADR-0032.
- `reports/master/MASTER_API_CONTRACT.md`: `create_lead`, `record_lead_interaction`, `activate_membership` and `customer_credit`.
- `reports/master/MASTER_GAP_REGISTER.md`: DC-2, CUST-18 and LEAD-7.
- `reports/master/MASTER_EXECUTION_PLAN.md`: the boundary table (`ENABLE-CLIENT-WRITES`) and the recorded exceptions.
- `apps/web/AGENTS.md` and `apps/web/README.md`.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- docker
- supabase-local
- supabase-primary
- github

## Additional Verification

- `pwsh -NoProfile -File scripts/verify_api_end_to_end.ps1`
- `pwsh -NoProfile -File scripts/test_future_date_guard.ps1`
- `pwsh -NoProfile -File scripts/test_status_contradiction_guard.ps1`
- `pwsh -NoProfile -File scripts/test_primary_ledger_guard.ps1`
- `pwsh -NoProfile -File scripts/test_cold_start_state_guard.ps1`
- `pwsh -NoProfile -File scripts/readiness_selftest.ps1`
- `npm --prefix apps/web ci --no-audit --no-fund`
- `npm --prefix apps/web run lint`
- `npm --prefix apps/web run typecheck`
- `npm --prefix apps/web test`
- `npm --prefix apps/web run knip`
- `npm --prefix apps/web run env:local`
- `npm --prefix apps/web run build`
- `npm --prefix apps/web exec -- playwright install chromium`
- `npm --prefix apps/web run test:e2e`

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance

Pass 1 Design: Thirty-four literal steps, each file bound by its exact Git blob: the DC-2 and LEAD-7 migrations with their pgTAP files 199 and 200; pgTAP 95, 102 and 111 moved to read the credit ceiling through `customer_credit`; the regenerated database types; the server-side form parsing `src/lib/crm-forms.ts` with its Vitest file; the three server actions in `src/app/actions/crm.ts` over the product's own functions; the write forms, the textarea component, the new-lead page and the forms on the app home and lead detail; the Arabic and English messages; the local fixture's writer; the `writes` and extended `adversarial` Playwright suites; the regenerated API contract; the gap register, disposition, plan and backlog records, each with its older header kept and naming SPEC-346; and the DATABASE smoke `scripts/verify_database.sql` with CHECK 2 and its final notice at 79 public tables and the dated reason above CHECK 2. The manifest carries the pre-deploy Live state until the Primary readback. The design was built and proven in an isolated sandbox clone at f8fac95cfe773cbfbee729e35f32153edc07e775 (Workbench `data/records/batch6/fe3/PROTOTYPE.md`), then carried unchanged in code onto 5a57356f26106e3173149b483c86f790a0a8fc8d (Workbench `data/records/batch6/fe3/runtime/cancel-preserved`, 33 files, 0 blob mismatches).

Pass 2 Adversarial Review: A client-generated key alone was rejected for DC-2: the database claims the key with the request's digest under its own lock, so a replay returns the first result and a reused key with another request is refused with 22023; ten rounds of four overlapping sessions wrote once per key (`runtime/race/r1-r3`). Hiding the credit columns in the screens alone was rejected, because a direct REST select still returned them; the table-wide `SELECT` is revoked and column grants kept (CUST-18). The adversarial suite found that an employee without `ASSIGN_LEAD` could log on an unassigned lead on every path; pgTAP 200 was written first and failed 12 of 20 before the LEAD-7 fix, then passed. Refusals are the database's and show as a plain message with nothing written. Hostile write input is stored as text or refused. For the smoke, editing `scripts/verify_database.sql` outside an approved Write Scope and loosening CHECK 2 to a minimum were both rejected: the exact count is the guard that catches an unplanned table, so it moves by exactly the one table this change adds. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-11-30. On the local stack at 279 migrations, the prototype `proto346` at 5a57356f26106e3173149b483c86f790a0a8fc8d with the 34-path payload ran the DATABASE smoke: ALL CHECKS PASSED at 79 tables, while the baseline smoke fails CHECK 2 at 78 (Workbench `data/records/batch6/fe3/spec346/runtime/proto346-smoke.log` and `baseline-smoke-negative.log`). The native Original readiness of SPEC-345 on CRM 97deee5 with the same 33 blobs passed pgTAP and HTTP 35 of 35 and failed only that smoke check (`data/records/batch6/fe3/runtime/original-db-readiness.log`). In the isolated clone at f8fac95cfe773cbfbee729e35f32153edc07e775 carrying the 33-path payload, on the local stack: 279 migrations, latest `20261129110000`, ledger fingerprint `9b97b19dfda5f70ef846f12a4823f8bc`; the full pgTAP run passed 200 files and 4018 assertions; Vitest passed 32 of 32; typecheck, lint, Knip and the production build exit 0; the end-to-end suite passed 72 of 72 with zero axe violations. The regenerated API contract changes only the `record_lead_interaction` row and the `customers` grant row. Primary `vrvtsxexkiiiivlkdxzp` was read separately at 277 migrations, latest `20261122100000`, fingerprint `7d224a770526c87f171b9525b0817701`, with both targets absent and zero rows in `customers` and `leads`. Recheck live at the deployment boundary.

Selected Version: SPEC-346; selected: add the FE-3 client writes in apps/web exactly as delegated (membership activation, a new lead and a logged interaction, each with a fresh idempotency key), with the DC-2 idempotency migration, the CUST-18 credit-column revoke and the LEAD-7 handler fix, and the DATABASE smoke moved to 79 public tables, carried from the Cancelled SPEC-345, proven on the local stack and applied to Platinum Primary only under the recorded Gate 2

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `idempotency_keys`, the claim and record functions and the `_once` doors | The keyed `create_lead` and `record_lead_interaction` overloads and the server actions | WRITE | pgTAP 199 proves one write per key, replay returns the first result, a reused key with another request is refused with 22023, and tenant isolation of keys. |
| Keyed overloads of `create_lead` and `record_lead_interaction` | Existing callers of the unkeyed signatures | VERIFY | The existing signatures, bodies and grants are unchanged; the full pgTAP suite passes. |
| `customers` table-wide `SELECT` revoked, column grants kept | `customer_credit`, the customer screens, pgTAP 95, 102 and 111 | WRITE | The credit ceiling reads only through `customer_credit`; a direct select of it returns 42501; every screen column is still granted; the API contract changes in the `customers` grant row only. |
| `require_lead_handler` and its three users | `record_lead_interaction`, `advance_lead`, `convert_lead` | WRITE | pgTAP 200 proves an unassigned lead has no handler and only `ASSIGN_LEAD` acts on it; the assigned handler path is unchanged. |
| The three server actions and the write forms | RLS, grants and the product's functions | WRITE | Each action calls the function as the signed-in user; no service key; the database decides and the screen shows its refusal. |
| Writes in the local fixture | The local stack only | WRITE | Written through the product's own functions; idempotent; never a hosted target. |
| New end-to-end suites | `.github/workflows/web-ci.yml` and branch protection | UNAFFECTED | The workflow keeps its baseline blob and runs every spec; protection unchanged. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition, plan and backlog | Check 21, the native registry and agent cold start | WRITE | DC-2 fixed, CUST-18 and LEAD-7 registered with their resolution, `idempotency_keys` AUDITED for 79 of 79, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 36 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 35 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 37 | Step 38 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 35 | Step 36 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 36 | Step 37 | Step 38 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants and `has_permission` checks inside the product's functions, the existing `require_lead_handler` shape, and `.github/workflows/web-ci.yml` (SPEC-342 to SPEC-344), which runs Vitest, Knip and the real-stack Playwright and axe suites.

Added Property: A client write is applied once per idempotency key whatever the retries; the credit ceiling is readable only through `customer_credit`; an unassigned lead has no handler; and the suites fail any change that lets a write reach another company, an unpermitted department or an unassigned lead, writes twice on a double submit, or lets hostile write input through unbounded.

Causal Negative: At the baseline, pgTAP 200 fails 12 of 20 (Workbench `data/records/batch6/fe3/runtime/pgtap-200-before-fix.log`), a direct select of the credit ceiling succeeds, and a replayed create writes a second lead, where this change refuses or writes once.

Positive Test Design: pgTAP 199 and 200 pass; Vitest passes 32 of 32; the Playwright suite passes 72 of 72 with zero axe violations in both locales at 390 px and on desktop, including activation, a lead created once on a double submit and an interaction logged on one's own lead.

Negative Test Design: pgTAP 199 requires the reused key with another request refused with 22023 and nothing stored; pgTAP 200 requires every unassigned-lead path refused for an employee without `ASSIGN_LEAD`; pgTAP 95, 102 and 111 require 42501 on a direct credit read; the browser suites require another company and an anonymous caller to write nothing.

Non-Empty Population Obligation: The tests establish three tenants, owners and employees with and without `ASSIGN_LEAD`, assigned and unassigned leads and customers with credit ceilings before testing refusals and valid writes.

Mutation Obligation: Removing the LEAD-7 null-handler branch, the key claim, or the `customers` revoke in a rolled-back transaction must turn a pgTAP 200, 199 or 95 assertion red; the baseline reproduction must differ in exactly the recorded behaviors.

Post-Implementation Proof Obligation: A fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints; the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures; the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261129100000_a_client_write_is_applied_once.sql` contains `-- FE-3: a client write is applied once, and a customer's credit ceiling is read only through its do`; if so record Already Applied when its Git blob is 92d5302e4f0b053b66685d63068a957ff75e10e7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the DC-2 migration: the idempotency_keys table, the claim and record functions, the _once doors with their new create_lead and record_lead_interaction overloads, and the customers SELECT revoke), and change nothing else:

   ```text
   -- FE-3: a client write is applied once, and a customer's credit ceiling is read only through its door.
   --
   -- FOUND / MEASURED (local stack at f8fac95, 277 migrations):
   --   * DC-2: `public.create_lead` and `public.record_lead_interaction` are the two writes the FE-3
   --     screens send. A browser retry, a double submit or a replayed request calls the RPC again and
   --     writes a second lead or a second interaction: neither carries any request identity, so the
   --     server cannot tell a retry from a new request.
   --   * CUST-18: `authenticated` holds table-level SELECT on `public.customers`, so any member
   --     whose role passes the row policy reads `credit_limit_amount` and `credit_limit_currency_code`
   --     directly, beside `public.customer_credit`, which returns them only under
   --     VIEW_FINANCIAL_DOCUMENTS. Holder parity of the two charges (MANAGE_CUSTOMER_CREDIT and
   --     VIEW_FINANCIAL_DOCUMENTS) was read for the system roles: ceo, finance_manager and owner hold
   --     both, so the column revoke removes no read a system role was meant to have.
   --
   -- THE SHAPE. One append-only table, `idempotency_keys`, keyed by (tenant, user, key), records which
   -- result a client key produced and a digest of the request that produced it. Two SECURITY DEFINER
   -- helpers with no tenant argument own every write to it: `claim_idempotency_key` takes a transaction
   -- advisory lock on the caller's (tenant, user, key), refuses a key reused with a different operation
   -- or request (22023), and returns the earlier result or null; `record_idempotency_key` records a
   -- result only when the caller's own tenant holds it under the caller's own attribution, so a forged
   -- mapping cannot point a key at another member's row. Two invoker functions, `create_lead_once` and
   -- `record_lead_interaction_once`, wrap the unchanged `app.create_lead` and
   -- `app.record_lead_interaction`: a null key calls the original exactly as before; a key returns the
   -- earlier result, or calls the original and records it, in the caller's own transaction. The public
   -- wrappers keep their names and gain `p_idempotency_key uuid default null` as the last argument, so
   -- every existing named-argument call is unchanged. The customers fix is the supplier pattern of
   -- 202607059200: table SELECT is replaced by a column grant of every column except the two credit
   -- columns, derived from the catalog so no other column changes.
   --
   -- DERIVED: the table is a tenant table like any other -- RLS on, a tenant-and-user read policy, the
   -- subscription write gate, `app.forbid_mutation` for UPDATE and DELETE on every door -- and no table
   -- privilege for `anon` or `authenticated`, so the helpers are its only writers.
   --
   -- NOT CHANGED: `app.create_lead`, `app.record_lead_interaction` and every other function body; every
   -- other grant, policy, trigger and permission charge; UPDATE on `public.customers` (the credit
   -- ceiling is still written through its own door); `public.customer_credit`.

   create table public.idempotency_keys (
       tenant_id uuid not null references public.tenants(id) on delete restrict,
       user_id uuid not null,
       idempotency_key uuid not null,
       operation_code text not null check (operation_code in ('create_lead', 'record_lead_interaction')),
       request_digest text not null check (request_digest ~ '^[0-9a-f]{64}$'),
       result_id uuid not null,
       created_at timestamptz not null default now(),
       primary key (tenant_id, user_id, idempotency_key),
       foreign key (tenant_id, user_id) references public.users(tenant_id, id) on delete restrict
   );

   alter table public.idempotency_keys enable row level security;
   revoke all on public.idempotency_keys from anon, authenticated;

   create policy scope_isolation on public.idempotency_keys
       for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and user_id = (select app.current_user_id()));

   create trigger idempotency_keys_append_only
       before update or delete on public.idempotency_keys
       for each row execute function app.forbid_mutation();

   create trigger idempotency_keys_enforce_subscription_write_gate
       before insert or delete or update on public.idempotency_keys
       for each row execute function app.enforce_subscription_write_gate();

   create or replace function app.claim_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text)
    RETURNS uuid
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_user uuid := app.current_user_id();
       v_row record;
   begin
       if v_tenant is null or v_user is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_idempotency_key is null then
           raise exception 'idempotency key is required' using errcode = '22023';
       end if;
       perform pg_advisory_xact_lock(hashtextextended(v_tenant::text || ':' || v_user::text || ':' || p_idempotency_key::text, 0));
       select k.operation_code, k.request_digest, k.result_id into v_row
       from public.idempotency_keys k
       where k.tenant_id = v_tenant and k.user_id = v_user and k.idempotency_key = p_idempotency_key;
       if not found then
           return null;
       end if;
       if v_row.operation_code is distinct from p_operation_code or v_row.request_digest is distinct from p_request_digest then
           raise exception 'idempotency key reused with a different request' using errcode = '22023';
       end if;
       return v_row.result_id;
   end;
   $function$;

   create or replace function app.record_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text, p_result_id uuid)
    RETURNS void
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_user uuid := app.current_user_id();
   begin
       if v_tenant is null or v_user is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_operation_code = 'create_lead' then
           if not exists (select 1 from public.leads l
                           where l.id = p_result_id and l.tenant_id = v_tenant and l.created_by = v_user) then
               raise exception 'idempotency result is not a lead you created' using errcode = '22023';
           end if;
       elsif p_operation_code = 'record_lead_interaction' then
           if not exists (select 1 from public.lead_interactions i
                           where i.id = p_result_id and i.tenant_id = v_tenant and i.user_id = v_user) then
               raise exception 'idempotency result is not an interaction you recorded' using errcode = '22023';
           end if;
       else
           raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
       end if;
       insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
       values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
   end;
   $function$;

   revoke execute on function app.claim_idempotency_key(text, uuid, text) from public;
   revoke execute on function app.record_idempotency_key(text, uuid, text, uuid) from public;
   grant execute on function app.claim_idempotency_key(text, uuid, text) to authenticated;
   grant execute on function app.record_idempotency_key(text, uuid, text, uuid) to authenticated;

   create or replace function app.create_lead_once(
       p_branch_id uuid, p_department_id uuid, p_lead_source_code text, p_title text,
       p_priority_code text default null, p_requested_service_type_code text default null,
       p_customer_id uuid default null, p_customer_phone text default null, p_customer_name text default null,
       p_expected_value numeric default null, p_source_payload jsonb default null,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is null then
           return app.create_lead(p_branch_id => p_branch_id, p_department_id => p_department_id,
               p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code,
               p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id,
               p_customer_phone => p_customer_phone, p_customer_name => p_customer_name,
               p_expected_value => p_expected_value, p_source_payload => p_source_payload);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_branch_id, p_department_id, p_lead_source_code, p_title, p_priority_code,
           p_requested_service_type_code, p_customer_id, p_customer_phone, p_customer_name,
           p_expected_value, p_source_payload)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('create_lead', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.create_lead(p_branch_id => p_branch_id, p_department_id => p_department_id,
           p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code,
           p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id,
           p_customer_phone => p_customer_phone, p_customer_name => p_customer_name,
           p_expected_value => p_expected_value, p_source_payload => p_source_payload);
       perform app.record_idempotency_key('create_lead', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   create or replace function app.record_lead_interaction_once(
       p_lead_id uuid, p_interaction_type_code text, p_summary text default null, p_metadata jsonb default null,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is null then
           return app.record_lead_interaction(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code,
               p_summary => p_summary, p_metadata => p_metadata);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_lead_id, p_interaction_type_code, p_summary, p_metadata)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('record_lead_interaction', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.record_lead_interaction(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code,
           p_summary => p_summary, p_metadata => p_metadata);
       perform app.record_idempotency_key('record_lead_interaction', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   revoke execute on function app.create_lead_once(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) from public;
   revoke execute on function app.record_lead_interaction_once(uuid, text, text, jsonb, uuid) from public;
   grant execute on function app.create_lead_once(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) to authenticated;
   grant execute on function app.record_lead_interaction_once(uuid, text, text, jsonb, uuid) to authenticated;

   drop function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb);
   drop function public.record_lead_interaction(uuid, text, text, jsonb);

   create function public.create_lead(
       p_branch_id uuid, p_department_id uuid, p_lead_source_code text, p_title text,
       p_priority_code text default null, p_requested_service_type_code text default null,
       p_customer_id uuid default null, p_customer_phone text default null, p_customer_name text default null,
       p_expected_value numeric default null, p_source_payload jsonb default null,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.create_lead_once(p_branch_id => p_branch_id, p_department_id => p_department_id, p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code, p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id, p_customer_phone => p_customer_phone, p_customer_name => p_customer_name, p_expected_value => p_expected_value, p_source_payload => p_source_payload, p_idempotency_key => p_idempotency_key); $function$;

   create function public.record_lead_interaction(
       p_lead_id uuid, p_interaction_type_code text, p_summary text default null, p_metadata jsonb default null,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.record_lead_interaction_once(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code, p_summary => p_summary, p_metadata => p_metadata, p_idempotency_key => p_idempotency_key); $function$;

   revoke execute on function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) from public, anon, authenticated;
   revoke execute on function public.record_lead_interaction(uuid, text, text, jsonb, uuid) from public, anon, authenticated;
   grant execute on function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) to authenticated;
   grant execute on function public.record_lead_interaction(uuid, text, text, jsonb, uuid) to authenticated;

   -- CUST-18: the supplier pattern of 202607059200.
   revoke select on public.customers from authenticated;
   revoke select on public.customers from anon;
   do $grant$
   declare
       v_cols text;
   begin
       select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into v_cols
       from information_schema.columns
       where table_schema = 'public' and table_name = 'customers'
         and column_name not in ('credit_limit_amount', 'credit_limit_currency_code');
       execute format('grant select (%s) on public.customers to authenticated', v_cols);
   end
   $grant$;
   ```

   The resulting file's Git blob is 92d5302e4f0b053b66685d63068a957ff75e10e7.

2. Check whether `supabase/migrations/20261129110000_an_unassigned_lead_has_no_handler.sql` contains `-- FE-3 (LEAD-7): an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.`; if so record Already Applied when its Git blob is 48b1f093aa09042e23a807febce575a5a482c26a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the LEAD-7 migration: an unassigned lead has no handler in require_lead_handler and the three functions that use it), and change nothing else:

   ```text
   -- FE-3 (LEAD-7): an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.
   --
   -- FOUND / MEASURED (local stack at f8fac95 plus 20261129100000, found by the FE-3 browser check
   -- e2e/writes.spec.ts and confirmed by a rolled-back impersonation probe): an `employee` without
   -- ASSIGN_LEAD logged an interaction on an UNASSIGNED lead of their own department, and the call
   -- returned an id. The handler rule is written in four places as
   --
   --     if not (v_actor is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD')
   --
   -- and with `v_assigned` null the comparison is NULL, so the whole condition is NULL and plpgsql skips
   -- the IF: the refusal never runs. The rule's own statement (59_lead_handler_authority_test, canon
   -- 28_permissions_matrix: ASSIGN_LEAD is No for Employee; canon 15: sales employees see only their
   -- assigned leads) is "the assigned handler, OR ASSIGN_LEAD, and MFA" -- a lead with no assignee has
   -- no assigned handler, so the NULL path is an accident of three-valued logic, not a policy.
   -- Reached through: `app.record_lead_interaction` (and so `public.record_lead_interaction` and
   -- `app.record_lead_interaction_once`), `app.advance_lead` (non-closure), `app.convert_lead`, and
   -- `app.require_lead_handler`, which the direct-DML guards `app.enforce_status_transition` (leads)
   -- and `app.guard_lead_interaction_authority` call.
   --
   -- THE SHAPE. Each comparison becomes two-valued by naming the missing case:
   --     v_actor is not null and v_assigned is not null and v_actor = v_assigned
   -- Nothing else in the four bodies changes; each is the live definition (pg_get_functiondef) with
   -- that one expression edited, so their grants, owners, search_path and security mode are kept.
   --
   -- NOT CHANGED: who holds ASSIGN_LEAD; the closure branch of `app.advance_lead` (CLOSE_LEAD);
   -- MFA; every other function, grant, policy and trigger.

   CREATE OR REPLACE FUNCTION app.require_lead_handler(p_assigned_user_id uuid)
    RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_actor uuid := app.current_user_id();
   begin
       if not (v_actor is not null and p_assigned_user_id is not null and v_actor = p_assigned_user_id)
          and not app.has_permission('ASSIGN_LEAD') then
           raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
               using errcode = '42501';
       end if;
       if not app.mfa_satisfied() then
           raise exception 'multi-factor authentication required for this role'
               using errcode = '42501';
       end if;
   end
   $function$

   ;

   CREATE OR REPLACE FUNCTION app.record_lead_interaction(p_lead_id uuid, p_interaction_type_code text, p_summary text DEFAULT NULL::text, p_metadata jsonb DEFAULT NULL::jsonb)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_assigned uuid;
       v_status text;
       v_interaction uuid;
       v_qualifying boolean;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       select assigned_user_id, lead_status_code
         into v_assigned, v_status
       from public.leads
       where id = p_lead_id and tenant_id = v_tenant;
       if not found then
           raise exception 'lead is not in your tenant';
       end if;

       if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD') then
           raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
               using errcode = '42501';
       end if;
       if not app.mfa_satisfied() then
           raise exception 'multi-factor authentication required for this role' using errcode = '42501';
       end if;

       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'lead_interaction_type' and code = p_interaction_type_code
       ) then
           raise exception 'unknown lead_interaction_type: %', p_interaction_type_code;
       end if;

       insert into public.lead_interactions (
           tenant_id, lead_id, user_id, interaction_type_code, summary, metadata
       )
       values (v_tenant, p_lead_id, v_actor, p_interaction_type_code, p_summary, p_metadata)
       returning id into v_interaction;

       v_qualifying := p_interaction_type_code in
           ('phone_call', 'whatsapp_message', 'chat_opened', 'customer_reply');

       if v_qualifying then
           update public.leads set last_contact_at = now() where id = p_lead_id;

           if v_status = 'assigned' then
               update public.leads set lead_status_code = 'contacted' where id = p_lead_id;
               perform app.record_event(
                   v_tenant, 'lead_contacted', 'lead', p_lead_id, v_actor, 'assigned', 'contacted', null,
                   jsonb_build_object('interaction_id', v_interaction,
                                      'interaction_type_code', p_interaction_type_code)
               );
           end if;
       end if;

       return v_interaction;
   end;
   $function$

   ;

   CREATE OR REPLACE FUNCTION app.advance_lead(p_lead_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_closure_reason_code text DEFAULT NULL::text)
    RETURNS text
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_assigned uuid;
       v_status text;
       v_event text;
       v_is_closure boolean;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       select assigned_user_id, lead_status_code
         into v_assigned, v_status
       from public.leads
       where id = p_lead_id and tenant_id = v_tenant;
       if not found then
           raise exception 'lead is not in your tenant';
       end if;

       -- Canonical allowed transitions (26_state_machines Lead State Machine), excluding
       -- new->assigned / assigned->contacted / assigned->assigned (owned by other RPCs),
       -- won->converted (deferred: customer link) and terminal reopening (deferred).
       select t.ev, t.is_closure
         into v_event, v_is_closure
       from (values
           ('new',           'spam',          'lead_marked_spam',         true),
           ('new',           'duplicate',     'lead_marked_duplicate',    true),
           ('assigned',      'lost',          'lead_lost',                true),
           ('assigned',      'duplicate',     'lead_marked_duplicate',    true),
           ('contacted',     'qualified',     'lead_qualified',           false),
           ('contacted',     'lost',          'lead_lost',                true),
           ('contacted',     'spam',          'lead_marked_spam',         true),
           ('qualified',     'quotation_sent','lead_quotation_sent',      false),
           ('qualified',     'won',           'lead_won',                 false),
           ('qualified',     'lost',          'lead_lost',                true),
           ('quotation_sent','negotiation',   'lead_negotiation_started', false),
           ('quotation_sent','won',           'lead_won',                 false),
           ('quotation_sent','lost',          'lead_lost',                true),
           ('negotiation',   'won',           'lead_won',                 false),
           ('negotiation',   'lost',          'lead_lost',                true)
       ) as t(frm, to_s, ev, is_closure)
       where t.frm = v_status and t.to_s = p_to_status;

       if v_event is null then
           raise exception 'transition not allowed: % -> %', v_status, p_to_status;
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       if v_is_closure then
           perform app.authorize('CLOSE_LEAD');
           if p_closure_reason_code is null then
               raise exception 'closure requires a closure_reason_code';
           end if;
           if not exists (
               select 1 from public.catalog_values
               where catalog_type_code = 'lead_closure_reason' and code = p_closure_reason_code
           ) then
               raise exception 'unknown lead_closure_reason: %', p_closure_reason_code;
           end if;
       else
           if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned)
              and not app.has_permission('ASSIGN_LEAD') then
               raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
                   using errcode = '42501';
           end if;
           if not app.mfa_satisfied() then
               raise exception 'multi-factor authentication required for this role' using errcode = '42501';
           end if;
       end if;

       -- CONV-8: `lead_qualified` is produced by `leads_emit_qualified` on every door; this RPC only
       -- hands it the caller's reason for the transaction's next qualification.
       if v_event = 'lead_qualified' then
           perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
       end if;

       update public.leads
       set lead_status_code = p_to_status,
           closure_reason_code = case when v_is_closure then p_closure_reason_code else closure_reason_code end,
           closed_at = case when v_is_closure then now() else closed_at end,
           updated_at = now()
       where id = p_lead_id;

       if v_event <> 'lead_qualified' then
       perform app.record_event(
           v_tenant, v_event, 'lead', p_lead_id, v_actor, v_status, p_to_status, p_reason,
           case when v_is_closure
                then jsonb_build_object('closure_reason_code', p_closure_reason_code)
                else null end,
           case when v_is_closure then 'warning' else 'info' end
       );
       end if;

       return p_to_status;
   end;
   $function$

   ;

   CREATE OR REPLACE FUNCTION app.convert_lead(p_lead_id uuid, p_customer_id uuid DEFAULT NULL::uuid, p_reason text DEFAULT NULL::text)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_assigned uuid;
       v_status text;
       v_lead_customer uuid;
       v_customer uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       select assigned_user_id, lead_status_code, customer_id
         into v_assigned, v_status, v_lead_customer
       from public.leads
       where id = p_lead_id and tenant_id = v_tenant;
       if not found then
           raise exception 'lead is not in your tenant';
       end if;

       -- 26: only a won lead may convert.
       if v_status <> 'won' then
           raise exception 'transition not allowed: % -> converted (lead must be won)', v_status;
       end if;

       -- Target customer: explicit argument wins, else the one linked at intake. One is required.
       v_customer := coalesce(p_customer_id, v_lead_customer);
       if v_customer is null then
           raise exception 'no customer to convert to; link or create a customer first';
       end if;
       if not exists (
           select 1 from public.customers where id = v_customer and tenant_id = v_tenant
       ) then
           raise exception 'customer is not in your tenant';
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       if not (v_actor is not null and v_assigned is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD') then
           raise exception 'permission denied: not the assigned handler and lacks ASSIGN_LEAD'
               using errcode = '42501';
       end if;
       if not app.mfa_satisfied() then
           raise exception 'multi-factor authentication required for this role' using errcode = '42501';
       end if;

       -- Terminal transition. The lead is preserved (never deleted) and linked to the customer;
       -- converted is recorded with the official closure reason converted_customer (12).
       update public.leads
       set lead_status_code = 'converted',
           customer_id = v_customer,
           closure_reason_code = 'converted_customer',
           closed_at = now(),
           updated_at = now()
       where id = p_lead_id;

       perform app.record_event(
           v_tenant, 'lead_converted', 'lead', p_lead_id, v_actor, 'won', 'converted', p_reason,
           jsonb_build_object('customer_id', v_customer)
       );

       return v_customer;
   end;
   $function$

   ;

   ```

   The resulting file's Git blob is 48b1f093aa09042e23a807febce575a5a482c26a.

3. Check whether `supabase/tests/199_a_client_write_is_applied_once_test.sql` contains `-- pgTAP: a client write is applied once, and the credit ceiling is read only through its door (DC-2`; if so record Already Applied when its Git blob is eb2655a44d27a72483e8a424864443b6e34f57a7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the DC-2 regression test), and change nothing else:

   ```text
   -- pgTAP: a client write is applied once, and the credit ceiling is read only through its door (DC-2, CUST-18, FE-3).
   -- ATTACK-CLASSES: TENANT AUTH STATE INPUT CONCURRENCY BUSINESS
   -- DC-2: a keyed `create_lead` or `record_lead_interaction` replayed with the same key and the same request returns the
   --   first result and writes nothing more; the same key with another request or another operation is refused (22023);
   --   keys are scoped to the caller's own tenant and user; a mapping cannot be forged onto another member's row; every
   --   helper refuses a caller with no active tenant; a null key is the old behaviour. The table has no client door and
   --   refuses UPDATE and DELETE. Two overlapping sessions are proven outside pgTAP (the FE-3 race check), since one
   --   pgTAP session cannot overlap itself; the primary key holds the line even without the lock.
   -- CUST-18: `authenticated` reads every customer column except the two credit columns, which it is refused
   --   (42501), including through `select *`; the ceiling is read through `public.customer_credit`.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(38);
   -- e runs one call in a subtransaction and returns sqlstate|message; the handler undoes any write either way.
   create function pg_temp.e(p_call text) returns text language plpgsql as $t$
   declare v text;
   begin
     begin
       execute p_call;
       raise exception using errcode = 'OK199', message = 'SUCCESS';
     exception when others then v := sqlstate || '|' || sqlerrm;
     end;
     return v;
   end $t$;
   create function pg_temp.as_user(p_sub text) returns void language sql as $a$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
   $a$;

   insert into auth.users (id, email, email_confirmed_at) values
     ('c1990000-0000-0000-0000-0000000000b1','owner-a@spec345.test',now()),
     ('c1990000-0000-0000-0000-0000000000b2','emp-a@spec345.test',now()),
     ('c1990000-0000-0000-0000-0000000000b3','owner-b@spec345.test',now());
   insert into public.tenants (id, name, slug, status) values
     ('c1990000-0000-0000-0000-00000000000a','Spec345 A','spec345-a','active'),
     ('c1990000-0000-0000-0000-00000000000b','Spec345 B','spec345-b','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp,
     unnest(array['c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-00000000000b'::uuid]) t
   where sp.plan_code='enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-00000000000a','HQ A','spec345-hq-a'),
     ('c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-00000000000b','HQ B','spec345-hq-b');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c1990000-0000-0000-0000-0000000000f1','c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-0000000000e1','sales','Sales A'),
     ('c1990000-0000-0000-0000-0000000000f2','c1990000-0000-0000-0000-00000000000b','c1990000-0000-0000-0000-0000000000e2','sales','Sales B');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c1990000-0000-0000-0000-000000000021','c1990000-0000-0000-0000-00000000000a','Owner A','owner-a@spec345.test',true,'c1990000-0000-0000-0000-0000000000b1'),
     ('c1990000-0000-0000-0000-000000000022','c1990000-0000-0000-0000-00000000000a','Emp A','emp-a@spec345.test',true,'c1990000-0000-0000-0000-0000000000b2'),
     ('c1990000-0000-0000-0000-000000000023','c1990000-0000-0000-0000-00000000000b','Owner B','owner-b@spec345.test',true,'c1990000-0000-0000-0000-0000000000b3');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-000000000021','c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',true),
     ('c1990000-0000-0000-0000-00000000000a','c1990000-0000-0000-0000-000000000022','c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',true),
     ('c1990000-0000-0000-0000-00000000000b','c1990000-0000-0000-0000-000000000023','c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-0000000000f2',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.t, v.u, r.id, 'tenant'
   from (values ('c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-000000000021'::uuid,'owner'),
                ('c1990000-0000-0000-0000-00000000000a'::uuid,'c1990000-0000-0000-0000-000000000022'::uuid,'employee'),
                ('c1990000-0000-0000-0000-00000000000b'::uuid,'c1990000-0000-0000-0000-000000000023'::uuid,'owner')) v(t,u,c)
   join public.roles r on r.code=v.c;

   -- Owner A: a keyed lead, its replay, and a keyed interaction.
   select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select set_config('l.l1', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
   select isnt(current_setting('l.l1'), '', 'DC-2: a keyed create_lead returns a lead');
   select is(public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 once', p_source_payload=>'{"a":2,"b":1}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text,
     current_setting('l.l1'), 'DC-2: the replay returns the first lead (the request digest is over jsonb, so key order is not a new request)');
   select is(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 changed', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')$$),
     '22023|idempotency key reused with a different request', 'DC-2: the same key with a different request is refused');
   select set_config('l.i1', public.record_lead_interaction(current_setting('l.l1')::uuid, 'phone_call', 'Spec345 called',
     p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')::text, true);
   select isnt(current_setting('l.i1'), '', 'DC-2: a keyed record_lead_interaction returns an interaction');
   select is(public.record_lead_interaction(current_setting('l.l1')::uuid, 'phone_call', 'Spec345 called',
     p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')::text, current_setting('l.i1'),
     'DC-2: the interaction replay returns the first interaction');
   select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', 'Spec345 called',
     p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')$$, current_setting('l.l1'))),
     '22023|idempotency key reused with a different request', 'DC-2: a create_lead key reused for an interaction is refused');
   select is(pg_temp.e($$select public.record_lead_interaction('c1990000-0000-0000-0000-000000000999', 'phone_call', null,
     p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a9')$$),
     'P0001|lead is not in your tenant', 'DC-2: a keyed call still runs every refusal of the original');
   select set_config('l.u1', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 unkeyed')::text, true);
   select isnt(public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 unkeyed')::text, current_setting('l.u1'), 'DC-2: a null key is the old behaviour, a second lead');
   select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', null, repeat('a', 64))$$),
     '22023|idempotency key is required', 'DC-2: claim refuses a null key');
   select is(pg_temp.e(format($$select app.record_idempotency_key('delete_lead', 'c1990000-0000-0000-0000-0000000001a8', repeat('a', 64), %L)$$,
     current_setting('l.l1'))), '22023|unknown idempotency operation: delete_lead', 'DC-2: record refuses an unknown operation');
   select matches(pg_temp.e($$select count(*) from public.idempotency_keys$$), '^42501[|]', 'DC-2: authenticated has no read door on the table');
   select matches(pg_temp.e(format($$insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
     values ('c1990000-0000-0000-0000-00000000000a', 'c1990000-0000-0000-0000-000000000021', 'c1990000-0000-0000-0000-0000000001a7', 'create_lead', repeat('a', 64), %L)$$,
     current_setting('l.l1'))), '^42501[|]', 'DC-2: authenticated has no write door on the table');

   -- Employee A: keys are per user, and a mapping cannot point at the owner's rows.
   select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b2');
   select set_config('l.l2', public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
   select isnt(current_setting('l.l2'), current_setting('l.l1'), 'DC-2: another member using the same key gets their own lead, not the owner''s');
   select throws_ok(format($$select app.record_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b1', repeat('a', 64), %L)$$,
     current_setting('l.l1')), '22023', 'idempotency result is not a lead you created', 'DC-2: a key cannot be forged onto another member''s lead');
   select throws_ok(format($$select app.record_idempotency_key('record_lead_interaction', 'c1990000-0000-0000-0000-0000000001b2', repeat('a', 64), %L)$$,
     current_setting('l.i1')), '22023', 'idempotency result is not an interaction you recorded', 'DC-2: a key cannot be forged onto another member''s interaction');
   select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b3', repeat('a', 64))$$),
     'OK199|SUCCESS', 'DC-2: a claim of an unused key succeeds and returns no result');
   select is(app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001b3', repeat('a', 64)), null::uuid,
     'DC-2: ...and that result is null, so the wrapper calls the original');

   -- The credit ceiling (CUST-18), as the employee.
   select matches(pg_temp.e($$select credit_limit_amount from public.customers$$), '^42501[|]', 'CUST-18: credit_limit_amount is refused to authenticated');
   select matches(pg_temp.e($$select credit_limit_currency_code from public.customers$$), '^42501[|]', 'CUST-18: credit_limit_currency_code is refused to authenticated');
   select matches(pg_temp.e($$select * from public.customers$$), '^42501[|]', 'CUST-18: select * is refused, so no client reads the ceiling by accident');
   select is(pg_temp.e($$select id, full_name, tenant_id from public.customers$$), 'OK199|SUCCESS', 'CUST-18: every other column is still read');

   -- Owner B, another tenant: the same key is a new lead in that tenant.
   select pg_temp.as_user('c1990000-0000-0000-0000-0000000000b3');
   select set_config('l.l3', public.create_lead('c1990000-0000-0000-0000-0000000000e2','c1990000-0000-0000-0000-0000000000f2',
     'manual_entry','Spec345 once', p_source_payload=>'{"b":1,"a":2}', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a1')::text, true);
   select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', 'Spec345 called', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001a2')$$,
     current_setting('l.l1'))), 'P0001|lead is not in your tenant', 'DC-2: another tenant''s key never returns this tenant''s interaction');

   -- A caller with no active tenant, through every door.
   select pg_temp.as_user('c1990000-0000-0000-0000-0000000000ff');
   select is(pg_temp.e($$select app.claim_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001c1', repeat('a', 64))$$),
     'P0001|no active tenant for caller', 'DC-2: claim refuses a caller with no active tenant');
   select is(pg_temp.e(format($$select app.record_idempotency_key('create_lead', 'c1990000-0000-0000-0000-0000000001c1', repeat('a', 64), %L)$$,
     current_setting('l.l1'))), 'P0001|no active tenant for caller', 'DC-2: record refuses a caller with no active tenant');
   select is(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 nobody', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001c1')$$),
     'P0001|no active tenant for caller', 'DC-2: a keyed create_lead refuses a caller with no active tenant');
   select is(pg_temp.e(format($$select public.record_lead_interaction(%L, 'phone_call', null, p_idempotency_key=>'c1990000-0000-0000-0000-0000000001c1')$$,
     current_setting('l.l1'))), 'P0001|no active tenant for caller', 'DC-2: a keyed record_lead_interaction refuses a caller with no active tenant');

   -- anon holds no door.
   set local role anon;
   select matches(pg_temp.e($$select public.create_lead('c1990000-0000-0000-0000-0000000000e1','c1990000-0000-0000-0000-0000000000f1',
     'manual_entry','Spec345 anon', p_idempotency_key=>'c1990000-0000-0000-0000-0000000001d1')$$), '^42501[|]', 'DC-2: anon cannot call create_lead');

   reset role;
   select is((select count(*)::int from public.leads where tenant_id='c1990000-0000-0000-0000-00000000000a' and title='Spec345 once'), 2,
     'DC-2: tenant A holds exactly two keyed leads, one per member, after three keyed calls');
   select is((select count(*)::int from public.lead_interactions where lead_id=current_setting('l.l1')::uuid and summary='Spec345 called'), 1,
     'DC-2: one interaction after two keyed calls');
   select is((select count(*)::int from public.leads where tenant_id='c1990000-0000-0000-0000-00000000000a' and title='Spec345 unkeyed'), 2,
     'DC-2: two unkeyed calls still write two leads');
   select is((select tenant_id::text from public.leads where id=current_setting('l.l3')::uuid), 'c1990000-0000-0000-0000-00000000000b',
     'DC-2: the same key in another tenant is a new lead in that tenant');
   select is((select count(*)::int from public.idempotency_keys where idempotency_key='c1990000-0000-0000-0000-0000000001a1'), 3,
     'DC-2: one key row per (tenant, user)');
   select throws_ok($$update public.idempotency_keys set result_id = result_id$$,
     'P0001', 'append-only table: UPDATE is not permitted on idempotency_keys', 'DC-2: the table refuses UPDATE on every door');
   select throws_ok($$delete from public.idempotency_keys$$,
     'P0001', 'append-only table: DELETE is not permitted on idempotency_keys', 'DC-2: the table refuses DELETE on every door');
   select ok(not has_function_privilege('anon', 'public.record_lead_interaction(uuid,text,text,jsonb,uuid)', 'execute'),
     'DC-2: anon cannot execute record_lead_interaction');
   select ok(not has_function_privilege('anon', 'app.claim_idempotency_key(text,uuid,text)', 'execute')
         and not has_function_privilege('anon', 'app.record_idempotency_key(text,uuid,text,uuid)', 'execute'),
     'DC-2: anon cannot execute either helper');
   select ok(not has_function_privilege('anon', 'app.create_lead_once(uuid,uuid,text,text,text,text,uuid,text,text,numeric,jsonb,uuid)', 'execute')
         and not has_function_privilege('anon', 'app.record_lead_interaction_once(uuid,text,text,jsonb,uuid)', 'execute'),
     'DC-2: anon cannot execute either keyed function');
   select ok(not has_column_privilege('anon', 'public.customers', 'full_name', 'select'),
     'CUST-18: anon still reads no customer column');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is eb2655a44d27a72483e8a424864443b6e34f57a7.

4. Check whether `supabase/tests/200_an_unassigned_lead_has_no_handler_test.sql` contains `-- pgTAP: LEAD-7 -- an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.`; if so record Already Applied when its Git blob is e8a44e7d4284ac2fd5d53697967df89297ffc7bb, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the LEAD-7 regression test), and change nothing else:

   ```text
   -- pgTAP: LEAD-7 -- an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.
   --
   -- The rule is test 59's, stated by every lead RPC: "the assigned handler, OR ASSIGN_LEAD, and MFA
   -- satisfied". Canon: 28_permissions_matrix.md gives the Employee no ASSIGN_LEAD; 15_permissions_roles.md
   -- says sales employees see only their assigned leads by default.
   --
   -- FOUND by the FE-3 browser check (apps/web/e2e/writes.spec.ts): `v_actor = v_assigned` is NULL, not
   -- false, when the lead is unassigned, so `if not (... and v_actor = v_assigned) and not ASSIGN_LEAD`
   -- evaluated to NULL and the refusal was skipped. Test 59 only ever used ASSIGNED leads.
   --
   -- ATTACK-CLASSES: PRIVILEGE DOOR STATE BUSINESS AUTH=N/A TENANT=N/A INPUT=N/A CONCURRENCY=N/A REPLAY=N/A OBSERVABILITY=N/A
   -- PRIVILEGE: broken function-level authorization (OWASP API5), a three-valued-logic bypass of a deny rule.
   -- DOOR: the same rule on every path (RPC, client RPC, direct DML on both tables). STATE: no status moves.
   -- BUSINESS: the canon rule that only the handler or ASSIGN_LEAD acts. The other classes are other files' (59, 199).
   --
   -- Every denial is paired with a permit on the SAME lead and the SAME call, by ASSIGN_LEAD, so the pair
   -- differs in exactly one variable: who is acting. Then the assigned handler is shown to be unaffected.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(20);

   insert into auth.users (id, email) values
     ('20000000-0000-0000-0000-0000000000a1','employee@nh.test'),
     ('20000000-0000-0000-0000-0000000000a3','manager@nh.test');
   insert into public.tenants (id, name, slug, status) values
     ('20000000-0000-0000-0000-000000000001','NH Travel','nh-travel','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select '20000000-0000-0000-0000-000000000001', sp.id, 'active'
   from public.subscription_plans sp where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('20000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-000000000001','Cairo','nh-cairo');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('20000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000001','Employee','employee@nh.test',true,'20000000-0000-0000-0000-0000000000a1'),
     ('20000000-0000-0000-0000-000000000013','20000000-0000-0000-0000-000000000001','Manager','manager@nh.test',true,'20000000-0000-0000-0000-0000000000a3');
   -- Same department, so the employee SEES the queue: every denial below is about authority, not reach.
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select '20000000-0000-0000-0000-000000000001', u, '20000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-0000000000c1', true
   from unnest(array['20000000-0000-0000-0000-000000000011'::uuid,'20000000-0000-0000-0000-000000000013'::uuid]) u;
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '20000000-0000-0000-0000-000000000001', v.u, r.id, 'tenant'
   from (values ('20000000-0000-0000-0000-000000000011'::uuid,'employee'),
                ('20000000-0000-0000-0000-000000000013'::uuid,'branch_manager')) v(u,rc)
   join public.roles r on r.code = v.rc;

   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('20000000-0000-0000-0000-0000000000d1','20000000-0000-0000-0000-000000000001','person','NH Customer','+201000000200');
   -- e1 and e2 stay UNASSIGNED. Their statuses are set session-less, the platform path the guard exempts.
   insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code) values
     ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
      '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Unassigned open lead','new'),
     ('20000000-0000-0000-0000-0000000000e2','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
      '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Unassigned won lead','new'),
     ('20000000-0000-0000-0000-0000000000e3','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
      '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Employee''s own lead','new');
   update public.leads set lead_status_code = 'contacted' where id = '20000000-0000-0000-0000-0000000000e1';
   update public.leads set lead_status_code = 'won' where id = '20000000-0000-0000-0000-0000000000e2';

   -- =============================================================================================
   -- 1-9. THE EMPLOYEE, ON AN UNASSIGNED LEAD, IS REFUSED ON EVERY PATH.
   -- =============================================================================================
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);

   select is(
     (select count(*)::int from public.leads where id in ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-0000000000e2') and assigned_user_id is null),
     2,
     'POSITIVE CONTROL: the employee SEES both unassigned leads -- the denials below are authority, not reach');

   select ok(not app.has_permission('ASSIGN_LEAD'), 'CONTROL: the employee does not hold ASSIGN_LEAD (canon: Employee No)');

   select throws_ok(
     $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','not my lead')$$,
     '42501', null,
     'LEAD-7: app.record_lead_interaction refuses the employee on an unassigned lead');

   select throws_ok(
     $$select public.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','not my lead',null,gen_random_uuid())$$,
     '42501', null,
     '...and so does the client path, public.record_lead_interaction with its idempotency key');

   select throws_ok(
     $$insert into public.lead_interactions (tenant_id, lead_id, user_id, interaction_type_code, summary)
       values ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-0000000000e1',
               '20000000-0000-0000-0000-000000000011','note','direct insert')$$,
     '42501', null,
     '...and so does direct DML on lead_interactions (the handler-authority guard trigger)');

   select throws_ok(
     $$select app.advance_lead('20000000-0000-0000-0000-0000000000e1','qualified')$$,
     '42501', null,
     'app.advance_lead (non-closure) refuses the employee on an unassigned lead');

   select throws_ok(
     $$update public.leads set lead_status_code = 'qualified' where id = '20000000-0000-0000-0000-0000000000e1'$$,
     '42501', null,
     '...and so does direct DML on leads (enforce_status_transition''s handler fallback)');

   select throws_ok(
     $$select app.convert_lead('20000000-0000-0000-0000-0000000000e2')$$,
     '42501', null,
     'app.convert_lead refuses the employee on an unassigned won lead');

   reset role;
   select set_config('request.jwt.claims', null, true);

   select is(
     (select count(*)::int from public.lead_interactions where lead_id in ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-0000000000e2'))
     || '/' || (select lead_status_code from public.leads where id = '20000000-0000-0000-0000-0000000000e1')
     || '/' || (select lead_status_code from public.leads where id = '20000000-0000-0000-0000-0000000000e2'),
     '0/contacted/won',
     'nothing was written: no interaction, neither status moved');

   -- =============================================================================================
   -- 10-14. ASSIGN_LEAD, THE RULE'S OTHER HALF, STILL ACTS ON THE SAME UNASSIGNED LEADS.
   -- =============================================================================================
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);

   select ok(app.has_permission('ASSIGN_LEAD'), 'CONTROL: the branch manager holds ASSIGN_LEAD');

   select lives_ok(
     $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','queue triage')$$,
     'POSITIVE CONTROL: ASSIGN_LEAD logs on the same unassigned lead');

   select lives_ok(
     $$insert into public.lead_interactions (tenant_id, lead_id, user_id, interaction_type_code, summary)
       values ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-0000000000e1',
               '20000000-0000-0000-0000-000000000013','note','direct insert by the manager')$$,
     '...and by direct DML');

   select lives_ok(
     $$select app.advance_lead('20000000-0000-0000-0000-0000000000e1','qualified')$$,
     '...and advances it (non-closure)');

   select lives_ok(
     $$select app.convert_lead('20000000-0000-0000-0000-0000000000e2')$$,
     '...and converts the unassigned won lead');

   -- =============================================================================================
   -- 15-18. THE ASSIGNED HANDLER IS UNAFFECTED.
   -- =============================================================================================
   select app.assign_lead('20000000-0000-0000-0000-0000000000e3','20000000-0000-0000-0000-000000000011','the employee''s own');
   reset role;
   select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   set local role authenticated;

   select lives_ok(
     $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e3','phone_call','my own lead')$$,
     'POSITIVE CONTROL: the assigned handler logs on their own lead');

   select lives_ok(
     $$select public.record_lead_interaction('20000000-0000-0000-0000-0000000000e3','note','client path',null,gen_random_uuid())$$,
     '...and through the client path');

   select lives_ok(
     $$select app.advance_lead('20000000-0000-0000-0000-0000000000e3','qualified')$$,
     '...and advances it (the phone call moved it to contacted)');

   reset role;
   select set_config('request.jwt.claims', null, true);

   select is(
     (select count(*)::int from public.lead_interactions where lead_id = '20000000-0000-0000-0000-0000000000e3' and user_id = '20000000-0000-0000-0000-000000000011'),
     2,
     '...and both of the handler''s interactions persisted');

   -- =============================================================================================
   -- 19-20. THE CLASS IS PINNED.
   -- =============================================================================================
   select is(
     (select count(*)::int from pg_proc where prosrc ~ 'v_actor is not null and v_actor = (v_assigned|p_assigned_user_id)'),
     0,
     'no function compares the actor to an assignee that may be NULL without naming the NULL case');

   select is(
     (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'app' and p.proname in ('require_lead_handler','record_lead_interaction','advance_lead','convert_lead')
         and p.prosrc ~ '(v_assigned|p_assigned_user_id) is not null and v_actor = '),
     4,
     'the four handler checks each name the unassigned case');

   select finish();
   rollback;
   ```

   The resulting file's Git blob is e8a44e7d4284ac2fd5d53697967df89297ffc7bb.

5. Check whether `supabase/tests/95_customer_credit_threshold_test.sql` contains `-- Read back through the credit door: since FE-3`; if so record Already Applied when its Git blob is 74156fce216b64f89da984a43e1035f4602be88c, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file supabase/tests/95_customer_credit_threshold_test.sql), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     'CUST-3 (POSITIVE CONTROL): finance_manager, holding MANAGE_CUSTOMER_CREDIT but NOT CREATE_CUSTOMER, CAN set the ceiling at the table door');

   ```
   insert
   ```text
   -- Read back through the credit door: since FE-3 `authenticated` holds no SELECT on the two credit columns.
   ```

   b) replace the line
   ```text
     (select credit_limit_amount from public.customers where id='95000000-0000-0000-0000-0000000000d1'),
   ```
   with
   ```text
     (select credit_limit_amount from public.customer_credit('95000000-0000-0000-0000-0000000000d1')),
   ```

   The resulting file's Git blob is 74156fce216b64f89da984a43e1035f4602be88c.

6. Check whether `supabase/tests/111_customer_surface_test.sql` contains `-- Read back through the credit door: since FE-3`; if so record Already Applied when its Git blob is 44a05759c5eae139d1c741ea41a9add9248e1563, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file supabase/tests/111_customer_surface_test.sql), each matched once, and change nothing else:

   a) replace the line
   ```text
   select is((select credit_limit_amount from public.customers where id='b1100000-0000-0000-0000-0000000000d1'),1001::numeric,'credit-only UPDATE changes the row');
   ```
   with
   ```text
   -- Read back through the credit door: since FE-3 `authenticated` holds no SELECT on the two credit columns.
   select is((select credit_limit_amount from public.customer_credit('b1100000-0000-0000-0000-0000000000d1')),1001::numeric,'credit-only UPDATE changes the row');
   ```

   b) replace the line
   ```text
   select is((select credit_limit_amount from public.customers where id='b1100000-0000-0000-0000-0000000000d1'),0::numeric,'zero remains a legal tenant-supplied ceiling');
   ```
   with
   ```text
   select is((select credit_limit_amount from public.customer_credit('b1100000-0000-0000-0000-0000000000d1')),0::numeric,'zero remains a legal tenant-supplied ceiling');
   ```

   The resulting file's Git blob is 44a05759c5eae139d1c741ea41a9add9248e1563.

7. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `'PRIVILEGE (measured, not a defect): all 79 tables enable RLS and none FORCES it, so every SECURITY`; if so record Already Applied when its Git blob is 87a3675861c4a5cb6cdac3fc4d41da520bc2af39, and otherwise stop and report. Otherwise make exactly this one edit (the FE-3 file supabase/tests/102_financial_account_identity_and_definer_surface_test.sql), each matched once, and change nothing else:

   a) replace the lines
   ```text
     78,
     'PRIVILEGE (measured, not a defect): all 78 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     79,
     'PRIVILEGE (measured, not a defect): all 79 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is 87a3675861c4a5cb6cdac3fc4d41da520bc2af39.

8. Check whether `apps/web/src/lib/database.types.ts` contains `},"idempotency_keys": {`; if so record Already Applied when its Git blob is 7d72d485f0eadfc351b7dda963154b1975842440, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-3 file apps/web/src/lib/database.types.ts), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         foreignKeyName: "holidays_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```
   insert
   ```text
       }
                     ]
                   },"idempotency_keys": {
                     Row: {
                       "created_at": string,"idempotency_key": string,"operation_code": string,"request_digest": string,"result_id": string,"tenant_id": string,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"idempotency_key": string,"operation_code": string,"request_digest": string,"result_id": string,"tenant_id": string,"user_id": string
                     }
                     Update: {
                       "created_at"?: string,"idempotency_key"?: string,"operation_code"?: string,"request_digest"?: string,"result_id"?: string,"tenant_id"?: string,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "idempotency_keys_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "idempotency_keys_tenant_id_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```

   b) replace the line
   ```text
   { Args: { "p_branch_id": string,"p_customer_id"?: string,"p_customer_name"?: string,"p_customer_phone"?: string,"p_department_id": string,"p_expected_value"?: number,"p_lead_source_code": string,"p_priority_code"?: string,"p_requested_service_type_code"?: string,"p_source_payload"?: Json,"p_title": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_branch_id": string,"p_customer_id"?: string,"p_customer_name"?: string,"p_customer_phone"?: string,"p_department_id": string,"p_expected_value"?: number,"p_idempotency_key"?: string,"p_lead_source_code": string,"p_priority_code"?: string,"p_requested_service_type_code"?: string,"p_source_payload"?: Json,"p_title": string }; Returns: string
   ```

   c) replace the line
   ```text
   { Args: { "p_interaction_type_code": string,"p_lead_id": string,"p_metadata"?: Json,"p_summary"?: string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_idempotency_key"?: string,"p_interaction_type_code": string,"p_lead_id": string,"p_metadata"?: Json,"p_summary"?: string }; Returns: string
   ```

   The resulting file's Git blob is 7d72d485f0eadfc351b7dda963154b1975842440.

9. Check whether `apps/web/src/lib/crm-forms.ts` contains `* Parsing for the CRM write forms (FE-3). Every field is untrusted text from the browser, so each on`; if so record Already Applied when its Git blob is 0778fd9b884766c62d0d88b774295f7153f96db1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/lib/crm-forms.ts), and change nothing else:

   ```text
   /**
    * Parsing for the CRM write forms (FE-3). Every field is untrusted text from the browser, so each one is reduced here to
    * a bounded, well-shaped value before it reaches a database call. The bounds are input hygiene only: what a lead or an
    * interaction may hold, who may write it and whether a code exists are decided by the database (create_lead,
    * record_lead_interaction, RLS), never here. No database access; unit-tested in crm-forms.test.ts.
    */

   import { isUuid } from "./crm-params";

   /** What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, or anything else. */
   export type WriteError = "invalid" | "denied" | "conflict" | "failed";

   type Fields = { get(name: string): FormDataEntryValue | null };
   type Parsed<T> = { ok: true; value: T } | { ok: false };

   const CODE = /^[a-z_]{1,40}$/;
   const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
   /** Control characters other than tab and line breaks; a single-line field refuses line breaks as well. */
   const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
   const LINE_BREAK = /[\r\n]/;

   const text = (fields: Fields, name: string) => {
     const value = fields.get(name);
     return typeof value === "string" ? value.trim() : "";
   };

   /** A single-line text: null when empty, undefined when it breaks a bound. */
   function line(fields: Fields, name: string, max: number) {
     const value = text(fields, name);
     if (!value) return null;
     return value.length <= max && !CONTROL.test(value) && !LINE_BREAK.test(value) ? value : undefined;
   }

   function code(fields: Fields, name: string) {
     const value = text(fields, name);
     if (!value) return null;
     return CODE.test(value) ? value : undefined;
   }

   function uuid(fields: Fields, name: string) {
     const value = text(fields, name);
     if (!value) return null;
     return isUuid(value) ? value.toLowerCase() : undefined;
   }

   export type LeadInput = {
     key: string;
     branchId: string;
     departmentId: string;
     title: string;
     leadSourceCode: string;
     serviceTypeCode: string | null;
     priorityCode: string | null;
     customerId: string | null;
     customerName: string | null;
     customerPhone: string | null;
     expectedValue: number | null;
   };

   /** The department select carries "branch|department", so the database checks that the pair belongs together. */
   export function parseLeadForm(fields: Fields): Parsed<LeadInput> {
     const key = uuid(fields, "idempotencyKey");
     const [branchId, departmentId, ...rest] = text(fields, "placement").split("|");
     const title = line(fields, "title", 200);
     const leadSourceCode = code(fields, "leadSource");
     const serviceTypeCode = code(fields, "serviceType");
     const priorityCode = code(fields, "priority");
     const customerId = uuid(fields, "customerId");
     const customerName = line(fields, "customerName", 200);
     const customerPhone = line(fields, "customerPhone", 40);
     const amount = text(fields, "expectedValue");
     if (!key || rest.length > 0 || !branchId || !departmentId || !isUuid(branchId) || !isUuid(departmentId)) return { ok: false };
     if (!title || !leadSourceCode || serviceTypeCode === undefined || priorityCode === undefined) return { ok: false };
     if (customerId === undefined || customerName === undefined || customerPhone === undefined) return { ok: false };
     if (amount && !AMOUNT.test(amount)) return { ok: false };
     return {
       ok: true,
       value: {
         key,
         branchId: branchId.toLowerCase(),
         departmentId: departmentId.toLowerCase(),
         title,
         leadSourceCode,
         serviceTypeCode,
         priorityCode,
         customerId,
         customerName,
         customerPhone,
         expectedValue: amount ? Number(amount) : null,
       },
     };
   }

   export type InteractionInput = { key: string; leadId: string; typeCode: string; summary: string | null };

   export function parseInteractionForm(fields: Fields): Parsed<InteractionInput> {
     const key = uuid(fields, "idempotencyKey");
     const leadId = uuid(fields, "leadId");
     const typeCode = code(fields, "interactionType");
     const summary = text(fields, "summary");
     if (!key || !leadId || !typeCode) return { ok: false };
     if (summary.length > 2000 || CONTROL.test(summary)) return { ok: false };
     return { ok: true, value: { key, leadId, typeCode, summary: summary || null } };
   }

   /** The text fields a refused form shows again, so React's reset after an action never loses what was typed. */
   export function echo(fields: Fields, names: readonly string[]) {
     return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, 2000)]));
   }

   /**
    * A PostgREST or database error as the form shows it. The database is the authority; this only sorts its answer:
    * 22023 with the reuse message is a key replayed with other data, 42501 (including RLS on the written row) and the
    * tenant checks are a refusal, unknown codes and a mismatched department are an invalid field, anything else failed.
    */
   export function writeError(error: { code?: string | null; message?: string | null } | null | undefined): WriteError {
     const code = error?.code ?? "";
     const message = error?.message ?? "";
     if (code === "22023" && message.includes("idempotency key reused")) return "conflict";
     if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("no active tenant")) {
       return "denied";
     }
     if (message.startsWith("unknown ") || message.includes("does not belong") || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
       return "invalid";
     }
     return "failed";
   }
   ```

   The resulting file's Git blob is 0778fd9b884766c62d0d88b774295f7153f96db1.

10. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `import { describe, expect, it } from "vitest";`; if so record Already Applied when its Git blob is b80e9abece096ec8c1654fa7020b866e2b5b1f62, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/lib/crm-forms.test.ts), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { echo, parseInteractionForm, parseLeadForm, writeError } from "./crm-forms";

   const KEY = "0b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
   const BRANCH = "fe1c0000-0000-0000-0000-0000000000b1";
   const DEPARTMENT = "fe1c0000-0000-0000-0000-0000000000d1";

   function form(values: Record<string, string>) {
     const data = new FormData();
     for (const [name, value] of Object.entries(values)) data.set(name, value);
     return data;
   }

   const lead = (over: Record<string, string> = {}) =>
     form({ idempotencyKey: KEY, placement: `${BRANCH}|${DEPARTMENT}`, title: " Umrah for four ", leadSource: "manual_entry", ...over });

   describe("parseLeadForm", () => {
     it("reads a minimal lead and leaves the optional fields null", () => {
       expect(parseLeadForm(lead())).toEqual({
         ok: true,
         value: {
           key: KEY,
           branchId: BRANCH,
           departmentId: DEPARTMENT,
           title: "Umrah for four",
           leadSourceCode: "manual_entry",
           serviceTypeCode: null,
           priorityCode: null,
           customerId: null,
           customerName: null,
           customerPhone: null,
           expectedValue: null,
         },
       });
     });

     it("reads every optional field, Arabic text included", () => {
       const parsed = parseLeadForm(
         lead({ serviceType: "umrah", priority: "high", customerName: "هالة محمود", customerPhone: "+20 100 555 0101", expectedValue: "45000.50" }),
       );
       expect(parsed.ok && parsed.value).toMatchObject({
         serviceTypeCode: "umrah",
         priorityCode: "high",
         customerName: "هالة محمود",
         customerPhone: "+20 100 555 0101",
         expectedValue: 45000.5,
       });
     });

     it("requires a key, a placement pair, a title and a source", () => {
       for (const missing of ["idempotencyKey", "placement", "title", "leadSource"]) {
         expect(parseLeadForm(lead({ [missing]: "" })).ok, missing).toBe(false);
       }
     });

     it("refuses malformed ids and placements", () => {
       expect(parseLeadForm(lead({ idempotencyKey: "not-a-key" })).ok).toBe(false);
       expect(parseLeadForm(lead({ placement: DEPARTMENT })).ok).toBe(false);
       expect(parseLeadForm(lead({ placement: `${BRANCH}|${DEPARTMENT}|${BRANCH}` })).ok).toBe(false);
       expect(parseLeadForm(lead({ placement: `${BRANCH}|x' or 1=1--` })).ok).toBe(false);
       expect(parseLeadForm(lead({ customerId: "1; drop table leads" })).ok).toBe(false);
     });

     it("refuses codes outside the catalog shape", () => {
       expect(parseLeadForm(lead({ leadSource: "Manual Entry" })).ok).toBe(false);
       expect(parseLeadForm(lead({ serviceType: "umrah'--" })).ok).toBe(false);
       expect(parseLeadForm(lead({ priority: "x".repeat(41) })).ok).toBe(false);
     });

     it("bounds text and refuses control characters and line breaks in single-line fields", () => {
       expect(parseLeadForm(lead({ title: "x".repeat(200) })).ok).toBe(true);
       expect(parseLeadForm(lead({ title: "x".repeat(201) })).ok).toBe(false);
       expect(parseLeadForm(lead({ title: "a\u0000b" })).ok).toBe(false);
       expect(parseLeadForm(lead({ title: "a\nb" })).ok).toBe(false);
       expect(parseLeadForm(lead({ customerName: "x".repeat(201) })).ok).toBe(false);
       expect(parseLeadForm(lead({ customerPhone: "1".repeat(41) })).ok).toBe(false);
     });

     it("keeps markup as plain text for React to escape", () => {
       const parsed = parseLeadForm(lead({ title: "<script>alert(1)</script>" }));
       expect(parsed.ok && parsed.value.title).toBe("<script>alert(1)</script>");
     });

     it("accepts only plain decimal amounts", () => {
       for (const bad of ["-1", "1e9", "1,000", "0x10", "1.234", "Infinity", "NaN", "1".repeat(13)]) {
         expect(parseLeadForm(lead({ expectedValue: bad })).ok, bad).toBe(false);
       }
       const parsed = parseLeadForm(lead({ expectedValue: "0" }));
       expect(parsed.ok && parsed.value.expectedValue).toBe(0);
     });
   });

   describe("parseInteractionForm", () => {
     const interaction = (over: Record<string, string> = {}) =>
       form({ idempotencyKey: KEY, leadId: DEPARTMENT, interactionType: "phone_call", summary: " Called, will confirm.\nTwo adults. ", ...over });

     it("reads an interaction and keeps line breaks in the summary", () => {
       expect(parseInteractionForm(interaction())).toEqual({
         ok: true,
         value: { key: KEY, leadId: DEPARTMENT, typeCode: "phone_call", summary: "Called, will confirm.\nTwo adults." },
       });
       const empty = parseInteractionForm(interaction({ summary: "" }));
       expect(empty.ok && empty.value.summary).toBeNull();
     });

     it("refuses a missing key, lead or type, an oversized summary and control characters", () => {
       expect(parseInteractionForm(interaction({ idempotencyKey: "" })).ok).toBe(false);
       expect(parseInteractionForm(interaction({ leadId: "x" })).ok).toBe(false);
       expect(parseInteractionForm(interaction({ interactionType: "" })).ok).toBe(false);
       expect(parseInteractionForm(interaction({ summary: "x".repeat(2001) })).ok).toBe(false);
       expect(parseInteractionForm(interaction({ summary: "a\u0007b" })).ok).toBe(false);
     });
   });

   describe("echo", () => {
     it("returns only the named fields, trimmed and bounded", () => {
       expect(echo(form({ title: " t ", idempotencyKey: KEY }), ["title", "missing"])).toEqual({ title: "t", missing: "" });
     });
   });

   describe("writeError", () => {
     it("sorts the database answers", () => {
       expect(writeError({ code: "22023", message: "idempotency key reused with a different request" })).toBe("conflict");
       expect(writeError({ code: "42501", message: "permission denied: CREATE_LEAD" })).toBe("denied");
       expect(writeError({ code: "42501", message: 'new row violates row-level security policy for table "leads"' })).toBe("denied");
       expect(writeError({ code: "P0001", message: "lead is not in your tenant" })).toBe("denied");
       expect(writeError({ code: "P0001", message: "no active tenant for caller" })).toBe("denied");
       expect(writeError({ code: "P0001", message: "unknown lead_source_code: x" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "department does not belong to branch" })).toBe("invalid");
       expect(writeError({ code: "22P02", message: "invalid input syntax for type uuid" })).toBe("invalid");
       expect(writeError({ code: "08006", message: "connection failure" })).toBe("failed");
       expect(writeError(null)).toBe("failed");
     });
   });
   ```

   The resulting file's Git blob is b80e9abece096ec8c1654fa7020b866e2b5b1f62.

11. Check whether `apps/web/src/lib/crm.ts` contains `* timeline functions decide what comes back, and the pages only show it. Nothing here writes: the FE`; if so record Already Applied when its Git blob is c148bec1827f52922139c6b1096ad08d28eff676, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file apps/web/src/lib/crm.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
    * timeline functions decide what comes back, and the pages only show it. Nothing here writes.
   ```
   with
   ```text
    * timeline functions decide what comes back, and the pages only show it. Nothing here writes: the FE-3 writes live in
    * app/actions/crm.ts. The form options below are reads too; they offer choices, and the database still decides.
   ```

   b) immediately after the lines
   ```text
     return { lead, interactions: interactions.data, timeline: events, actors: await actorNames(events.map((e) => e.actor_user_id)) };
   });

   ```
   insert
   ```text
   /** Active catalog codes of the given types in catalog order, each code once (a tenant row and a shared row may share a code). */
   async function catalogCodes(types: string[]) {
     const { data, error } = await (await database())
       .from("catalog_values")
       .select("catalog_type_code, code, tenant_id, sort_order")
       .in("catalog_type_code", types)
       .eq("is_active", true)
       .order("sort_order")
       .order("code");
     if (error) fail("the catalog");
     const byType = new Map<string, string[]>(types.map((t) => [t, []]));
     for (const row of data) {
       const codes = byType.get(row.catalog_type_code);
       if (codes && !codes.includes(row.code)) codes.push(row.code);
     }
     return byType;
   }

   /** What the new-lead form offers: the catalog codes, the active departments with their branch, and the caller's own placement. */
   export async function getLeadFormOptions() {
     const supabase = await database();
     const [codes, departments, placement] = await Promise.all([
       catalogCodes(["lead_source", "service_type", "priority_code"]),
       supabase
         .from("departments")
         .select("id, name, branch:branches!departments_branch_id_fkey(id, name, is_active)")
         .eq("is_active", true)
         .order("name"),
       supabase.rpc("current_placement").maybeSingle(),
     ]);
     if (departments.error) fail("departments");
     if (placement.error) fail("your placement");
     const places = departments.data
       .flatMap((d) => (d.branch?.is_active ? [{ value: `${d.branch.id}|${d.id}`, branch: d.branch.name, department: d.name }] : []))
       .sort((a, b) => a.branch.localeCompare(b.branch) || a.department.localeCompare(b.department));
     const own = placement.data ? `${placement.data.branch_id}|${placement.data.department_id}` : null;
     return {
       leadSources: codes.get("lead_source") ?? [],
       serviceTypes: codes.get("service_type") ?? [],
       priorities: codes.get("priority_code") ?? [],
       places,
       defaultPlace: places.some((p) => p.value === own) ? own : null,
     };
   }

   export async function getInteractionTypes() {
     return (await catalogCodes(["lead_interaction_type"])).get("lead_interaction_type") ?? [];
   }

   /** The customer a new lead starts from (?customer=), as RLS lets the caller see it. */
   export async function getCustomerSummary(id: string) {
     if (!isUuid(id)) return null;
     const { data, error } = await (await database()).from("customers").select("id, full_name").eq("id", id).eq("is_archived", false).maybeSingle();
     if (error) fail("the customer");
     return data;
   }

   ```

   The resulting file's Git blob is c148bec1827f52922139c6b1096ad08d28eff676.

12. Check whether `apps/web/src/i18n/routing.ts` contains `/** The locale a form posted, reduced to a known one; a server action redirects with it. */`; if so record Already Applied when its Git blob is abac6ec1ea4655f7943fc2dcd0bc2e96f2fe29bb, and otherwise stop and report. Otherwise make exactly this one edit (the FE-3 file apps/web/src/i18n/routing.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   export const rtlLocales = new Set(["ar"]);
   ```
   insert
   ```text

   /** The locale a form posted, reduced to a known one; a server action redirects with it. */
   export function localeOf(formData: FormData) {
     const value = String(formData.get("locale") ?? "");
     return (routing.locales as readonly string[]).includes(value) ? value : routing.defaultLocale;
   }
   ```

   The resulting file's Git blob is abac6ec1ea4655f7943fc2dcd0bc2e96f2fe29bb.

13. Check whether `apps/web/src/app/actions/auth.ts` contains `import { localeOf } from "@/i18n/routing";`; if so record Already Applied when its Git blob is 4ed8bb4a005dde8e5c6c23a1d7117ec46a056880, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file apps/web/src/app/actions/auth.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { routing } from "@/i18n/routing";
   ```
   with
   ```text
   import { localeOf } from "@/i18n/routing";
   ```

   b) replace the lines
   ```text

   function localeOf(formData: FormData) {
     const value = String(formData.get("locale") ?? "");
     return (routing.locales as readonly string[]).includes(value) ? value : routing.defaultLocale;
   }

   ```
   with
   ```text

   ```

   The resulting file's Git blob is 4ed8bb4a005dde8e5c6c23a1d7117ec46a056880.

14. Check whether `apps/web/src/app/actions/crm.ts` contains `import { redirect } from "@/i18n/navigation";`; if so record Already Applied when its Git blob is dec142e33bef94d083f9fe0f4a593219a1106bc3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/app/actions/crm.ts), and change nothing else:

   ```text
   "use server";

   import { redirect } from "@/i18n/navigation";
   import { localeOf } from "@/i18n/routing";
   import { echo, parseInteractionForm, parseLeadForm, type WriteError, writeError } from "@/lib/crm-forms";
   import { getMfaState, getSession } from "@/lib/dal";

   /**
    * The FE-3 client writes. Each one runs as the signed-in user through the database's own write function, so the
    * permission, tenancy, catalog and RLS checks there decide; this layer only bounds the input, passes the form's
    * idempotency key and sorts the answer. A key already used for the same request returns the first result, so a
    * double submit, a retry after a lost reply or a replayed post writes once.
    */

   export type WriteState = { error: WriteError; values: Record<string, string> } | undefined;
   export type ClaimState = { error: "none" | "failed" } | undefined;

   const LEAD_FIELDS = ["placement", "title", "leadSource", "serviceType", "priority", "customerName", "customerPhone", "expectedValue"] as const;
   const INTERACTION_FIELDS = ["interactionType", "summary"] as const;

   /** The caller's client when they may write at all: signed in and past the TOTP step their role requires. */
   async function writer() {
     const session = await getSession();
     if (!session) return null;
     const { step } = await getMfaState();
     return step === "ok" ? session.supabase : null;
   }

   export async function createLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, LEAD_FIELDS);
     const parsed = parseLeadForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { data, error } = await supabase.rpc("create_lead", {
       p_branch_id: input.branchId,
       p_department_id: input.departmentId,
       p_lead_source_code: input.leadSourceCode,
       p_title: input.title,
       p_priority_code: input.priorityCode ?? undefined,
       p_requested_service_type_code: input.serviceTypeCode ?? undefined,
       p_customer_id: input.customerId ?? undefined,
       p_customer_name: input.customerName ?? undefined,
       p_customer_phone: input.customerPhone ?? undefined,
       p_expected_value: input.expectedValue ?? undefined,
       p_idempotency_key: input.key,
     });
     if (error || !data) return { error: writeError(error), values };
     return redirect({ href: `/app/leads/${data}`, locale: localeOf(formData) });
   }

   export async function recordInteraction(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, INTERACTION_FIELDS);
     const parsed = parseInteractionForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { data, error } = await supabase.rpc("record_lead_interaction", {
       p_lead_id: input.leadId,
       p_interaction_type_code: input.typeCode,
       p_summary: input.summary ?? undefined,
       p_idempotency_key: input.key,
     });
     if (error || !data) return { error: writeError(error), values };
     // The lead page renders again with a new key, so the next interaction is a new request.
     return redirect({ href: `/app/leads/${input.leadId}`, locale: localeOf(formData) });
   }

   /**
    * Links this account to the membership an administrator created for its confirmed email (activate_membership). The
    * function is idempotent by nature: it links only rows with no account yet and returns the caller's memberships.
    */
   export async function claimMembership(_prev: ClaimState, formData: FormData): Promise<ClaimState> {
     const session = await getSession();
     if (!session) return { error: "failed" };
     const { data, error } = await session.supabase.rpc("activate_membership");
     if (error) return { error: "failed" };
     if (!data.some((m) => m.is_active)) return { error: "none" };
     return redirect({ href: "/app", locale: localeOf(formData) });
   }
   ```

   The resulting file's Git blob is dec142e33bef94d083f9fe0f4a593219a1106bc3.

15. Check whether `apps/web/src/components/ui/textarea.tsx` contains `import * as React from "react"`; if so record Already Applied when its Git blob is 5141de794cdc57aa317c8beba328a7284475d767, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/components/ui/textarea.tsx), and change nothing else:

   ```text
   import * as React from "react"
   import { cn } from "cn"

   function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
     return (
       <textarea
         data-slot="textarea"
         className={cn(
           "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
           className
         )}
         {...props}
       />
     )
   }

   export { Textarea }
   ```

   The resulting file's Git blob is 5141de794cdc57aa317c8beba328a7284475d767.

16. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `import { useLocale, useTranslations } from "next-intl";`; if so record Already Applied when its Git blob is 4c2cafc3191ceb3c153d6e2fe9750d2991149ae5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/components/crm/write-forms.tsx), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { claimMembership, createLead, recordInteraction } from "@/app/actions/crm";
   import { codeLabel } from "@/components/crm/display";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Button } from "@/components/ui/button";
   import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { Textarea } from "@/components/ui/textarea";

   /**
    * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
    * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
    * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
    */

   type Place = { value: string; branch: string; department: string };
   export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

   function WriteAlert({ error }: { error: string | undefined }) {
     const t = useTranslations("Crm.write");
     if (!error) return null;
     return (
       <Alert variant="destructive">
         <AlertDescription data-error={error}>{t(`error.${error}`)}</AlertDescription>
       </Alert>
     );
   }

   export function LeadForm({ idempotencyKey, options, customer }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createLead, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.newLead")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         {customer ? <input type="hidden" name="customerId" value={customer.id} /> : null}
         <FieldGroup>
           <WriteAlert error={state?.error} />
           {customer ? <p className="text-sm">{t("write.forCustomer", { name: customer.full_name })}</p> : null}
           <Field>
             <FieldLabel htmlFor="title">{t("write.title")}</FieldLabel>
             <Input id="title" name="title" maxLength={200} required defaultValue={v?.title} />
           </Field>
           <Field>
             <FieldLabel htmlFor="placement">{t("department")}</FieldLabel>
             <NativeSelect id="placement" name="placement" required defaultValue={v?.placement ?? options.defaultPlace ?? ""} className="w-full">
               <NativeSelectOption value="" disabled>
                 {t("write.choose")}
               </NativeSelectOption>
               {options.places.map((p) => (
                 <NativeSelectOption key={p.value} value={p.value}>
                   {`${p.branch} · ${p.department}`}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
           </Field>
           <div className="grid gap-4 sm:grid-cols-3">
             <Field>
               <FieldLabel htmlFor="leadSource">{t("source")}</FieldLabel>
               <NativeSelect id="leadSource" name="leadSource" required defaultValue={v?.leadSource ?? (options.leadSources.includes("manual_entry") ? "manual_entry" : "")} className="w-full">
                 <NativeSelectOption value="" disabled>
                   {t("write.choose")}
                 </NativeSelectOption>
                 {options.leadSources.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "leadSource", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
             <Field>
               <FieldLabel htmlFor="serviceType">{t("service")}</FieldLabel>
               <NativeSelect id="serviceType" name="serviceType" defaultValue={v?.serviceType ?? ""} className="w-full">
                 <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
                 {options.serviceTypes.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "serviceType", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
             <Field>
               <FieldLabel htmlFor="priority">{t("priority")}</FieldLabel>
               <NativeSelect id="priority" name="priority" defaultValue={v?.priority ?? (options.priorities.includes("normal") ? "normal" : "")} className="w-full">
                 <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
                 {options.priorities.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "priorityCode", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
           </div>
           {customer ? null : (
             <div className="grid gap-4 sm:grid-cols-2">
               <Field>
                 <FieldLabel htmlFor="customerName">{t("write.customerName")}</FieldLabel>
                 <Input id="customerName" name="customerName" maxLength={200} autoComplete="off" defaultValue={v?.customerName} />
               </Field>
               <Field>
                 <FieldLabel htmlFor="customerPhone">{t("phone")}</FieldLabel>
                 <Input id="customerPhone" name="customerPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.customerPhone} />
               </Field>
             </div>
           )}
           <Field>
             <FieldLabel htmlFor="expectedValue">{t("expectedValue")}</FieldLabel>
             <Input id="expectedValue" name="expectedValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" defaultValue={v?.expectedValue} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createLead")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordInteraction, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.logInteraction")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <input type="hidden" name="leadId" value={leadId} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="interactionType">{t("write.interactionType")}</FieldLabel>
             <NativeSelect id="interactionType" name="interactionType" required defaultValue={v?.interactionType ?? ""} className="w-full sm:w-64">
               <NativeSelectOption value="" disabled>
                 {t("write.choose")}
               </NativeSelectOption>
               {types.map((c) => (
                 <NativeSelectOption key={c} value={c}>
                   {codeLabel(t, "interactionType", c)}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
           </Field>
           <Field>
             <FieldLabel htmlFor="summary">{t("write.summary")}</FieldLabel>
             <Textarea id="summary" name="summary" maxLength={2000} rows={3} defaultValue={v?.summary} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.logInteraction")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ClaimForm() {
     const t = useTranslations("App");
     const locale = useLocale();
     const [state, action, pending] = useActionState(claimMembership, undefined);
     return (
       <form action={action} aria-label={t("claim")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <p className="text-sm text-muted-foreground">{t("claimHint")}</p>
         {state?.error ? (
           <Alert variant="destructive">
             <AlertDescription data-error={state.error}>{t(state.error === "none" ? "claimNone" : "claimFailed")}</AlertDescription>
           </Alert>
         ) : null}
         <Button type="submit" disabled={pending} className="w-fit">
           {pending ? t("claiming") : t("claim")}
         </Button>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 4c2cafc3191ceb3c153d6e2fe9750d2991149ae5.

17. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `import { ClaimForm } from "@/components/crm/write-forms";`; if so record Already Applied when its Git blob is 8c51fb982409173e070956208ceaa5cd1620e574, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file apps/web/src/app/[locale]/app/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { ClaimForm } from "@/components/crm/write-forms";
   ```

   b) replace the line
   ```text
           <p role="status">{t("noMembership")}</p>
   ```
   with
   ```text
           <section className="flex flex-col gap-3">
             <p role="status">{t("noMembership")}</p>
             <ClaimForm />
           </section>
   ```

   The resulting file's Git blob is 8c51fb982409173e070956208ceaa5cd1620e574.

18. Check whether `apps/web/src/app/[locale]/app/leads/page.tsx` contains `import { Filter, Plus } from "lucide-react";`; if so record Already Applied when its Git blob is 9171c9187a4d16370396848e41f8ebc459278f53, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-3 file apps/web/src/app/[locale]/app/leads/page.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Filter } from "lucide-react";
   ```
   with
   ```text
   import { Filter, Plus } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { getPathname } from "@/i18n/navigation";
   ```
   with
   ```text
   import { getPathname, Link } from "@/i18n/navigation";
   ```

   c) replace the line
   ```text
         <h1 className="text-2xl font-semibold tracking-tight">{t("leads")}</h1>
   ```
   with
   ```text
         <div className="flex flex-wrap items-center justify-between gap-3">
           <h1 className="text-2xl font-semibold tracking-tight">{t("leads")}</h1>
           <Button asChild>
             <Link href="/app/leads/new">
               <Plus aria-hidden />
               {t("newLead")}
             </Link>
           </Button>
         </div>
   ```

   The resulting file's Git blob is 9171c9187a4d16370396848e41f8ebc459278f53.

19. Check whether `apps/web/src/app/[locale]/app/leads/new/page.tsx` contains `import { ChevronLeft } from "lucide-react";`; if so record Already Applied when its Git blob is a92009a4343f3d2773ee12ea64a2e4477027f310, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/src/app/[locale]/app/leads/new/page.tsx), and change nothing else:

   ```text
   import { ChevronLeft } from "lucide-react";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { Empty, PageTitle } from "@/components/crm/display";
   import { LeadForm } from "@/components/crm/write-forms";
   import { Link } from "@/i18n/navigation";
   import { getCustomerSummary, getLeadFormOptions } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";

   /** A new lead, written through create_lead; ?customer= links it to an existing customer the caller can read. */
   export default function NewLeadPage({ params, searchParams }: PageProps<"/[locale]/app/leads/new">) {
     return (
       <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
         <Suspense fallback={<div className="h-96 rounded-lg border bg-background" aria-busy="true" />}>
           <NewLead params={params} searchParams={searchParams} />
         </Suspense>
       </main>
     );
   }

   async function NewLead({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const query = await searchParams;
     const customerId = typeof query.customer === "string" ? query.customer : null;
     const [options, customer, t] = await Promise.all([
       getLeadFormOptions(),
       customerId ? getCustomerSummary(customerId) : null,
       getTranslations({ locale, namespace: "Crm" }),
     ]);
     // After the dynamic reads above, so every render (and every return after a success) is a new request key.
     const idempotencyKey = crypto.randomUUID();
     return (
       <>
         <PageTitle title={t("write.newLead")}>
           <Link href="/app/leads" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
             <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
             {t("leads")}
           </Link>
         </PageTitle>
         {options.places.length === 0 ? (
           <Empty>{t("write.error.denied")}</Empty>
         ) : (
           <LeadForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} customer={customer} />
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is a92009a4343f3d2773ee12ea64a2e4477027f310.

20. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `import { InteractionForm } from "@/components/crm/write-forms";`; if so record Already Applied when its Git blob is 1e03b1ec533306e1b6e9b4f7b2fecaa84dd7537f, and otherwise stop and report. Otherwise make exactly these 6 edits (the FE-3 file apps/web/src/app/[locale]/app/leads/[id]/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Timeline } from "@/components/crm/timeline";
   ```
   insert
   ```text
   import { InteractionForm } from "@/components/crm/write-forms";
   ```

   b) replace the line
   ```text
   import { getLead, getTenantCurrency } from "@/lib/crm";
   ```
   with
   ```text
   import { getInteractionTypes, getLead, getTenantCurrency } from "@/lib/crm";
   ```

   c) replace the line
   ```text
     const [data, currency, t, format] = await Promise.all([
   ```
   with
   ```text
     const [data, currency, types, t, format] = await Promise.all([
   ```

   d) immediately after the line
   ```text
       getTenantCurrency(),
   ```
   insert
   ```text
       getInteractionTypes(),
   ```

   e) immediately after the line
   ```text
     if (!data) notFound();
   ```
   insert
   ```text
     // After the dynamic reads, so each render of the lead (including the one after a logged interaction) is a new key.
     const idempotencyKey = crypto.randomUUID();
   ```

   f) immediately after the line
   ```text
         <Section id="interactions" title={t("interactions")}>
   ```
   insert
   ```text
           <InteractionForm key={idempotencyKey} idempotencyKey={idempotencyKey} leadId={lead.id} types={types} />
   ```

   The resulting file's Git blob is 1e03b1ec533306e1b6e9b4f7b2fecaa84dd7537f.

21. Check whether `apps/web/messages/en.json` contains `"inactive": "Inactive",`; if so record Already Applied when its Git blob is 15734350c72843bbed16117c77c5770e8b1037b7, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file apps/web/messages/en.json), each matched once, and change nothing else:

   a) replace the line
   ```text
       "inactive": "Inactive"
   ```
   with
   ```text
       "inactive": "Inactive",
       "claim": "Join my company",
       "claiming": "Checking…",
       "claimHint": "If an administrator added this email to a company, join it here.",
       "claimNone": "No company has added this email yet. Ask your administrator.",
       "claimFailed": "Could not check right now. Try again."
   ```

   b) replace the line
   ```text
       "unconvertible": "Amounts in {currencies} are not included: no exchange rate."
   ```
   with
   ```text
       "unconvertible": "Amounts in {currencies} are not included: no exchange rate.",
       "newLead": "New lead",
       "write": {
         "newLead": "New lead",
         "createLead": "Create lead",
         "logInteraction": "Log interaction",
         "pending": "Saving…",
         "choose": "Choose…",
         "notSpecified": "Not specified",
         "title": "Title",
         "customerName": "Customer name",
         "forCustomer": "For {name}",
         "interactionType": "Interaction type",
         "summary": "Summary",
         "error": {
           "invalid": "Some values were not accepted. Check the fields and try again.",
           "denied": "You are not allowed to do this here.",
           "conflict": "This form was already sent with different values. Reload the page to start a new one.",
           "failed": "Could not save right now. Try again."
         }
       }
   ```

   The resulting file's Git blob is 15734350c72843bbed16117c77c5770e8b1037b7.

22. Check whether `apps/web/messages/ar.json` contains `"claimFailed":`; if so record Already Applied when its Git blob is c0eb9ce2490360e5663353e05413cabae89c2897, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-3 file apps/web/messages/ar.json), each matched once, and change nothing else:

   a) replace the line
   ```text
       "inactive": "غير نشطة"
   ```
   with
   ```text
       "inactive": "غير نشطة",
       "claim": "الانضمام إلى شركتي",
       "claiming": "جارٍ التحقق…",
       "claimHint": "إذا أضاف أحد المسؤولين هذا البريد إلى شركة، فانضم إليها من هنا.",
       "claimNone": "لم تُضِف أي شركة هذا البريد بعد. تواصل مع المسؤول.",
       "claimFailed": "تعذّر التحقق الآن. حاول مرة أخرى."
   ```

   b) replace the line
   ```text
       "unconvertible": "المبالغ بعملة {currencies} غير محسوبة: لا يوجد سعر صرف."
   ```
   with
   ```text
       "unconvertible": "المبالغ بعملة {currencies} غير محسوبة: لا يوجد سعر صرف.",
       "newLead": "عميل محتمل جديد",
       "write": {
         "newLead": "عميل محتمل جديد",
         "createLead": "إنشاء العميل المحتمل",
         "logInteraction": "تسجيل تفاعل",
         "pending": "جارٍ الحفظ…",
         "choose": "اختر…",
         "notSpecified": "غير محدد",
         "title": "العنوان",
         "customerName": "اسم العميل",
         "forCustomer": "لـ {name}",
         "interactionType": "نوع التفاعل",
         "summary": "الملخص",
         "error": {
           "invalid": "لم تُقبل بعض القيم. راجع الحقول وحاول مرة أخرى.",
           "denied": "غير مسموح لك بهذا الإجراء هنا.",
           "conflict": "أُرسل هذا النموذج من قبل بقيم مختلفة. أعد تحميل الصفحة لبدء نموذج جديد.",
           "failed": "تعذّر الحفظ الآن. حاول مرة أخرى."
         }
       }
   ```

   The resulting file's Git blob is c0eb9ce2490360e5663353e05413cabae89c2897.

23. Check whether `apps/web/scripts/local-fixture.mjs` contains `// The local world: three companies, their staff and their CRM records, on the local stack only. Ide`; if so record Already Applied when its Git blob is cdff8a1d67bca08d2c62ff27652510c81b17b22b, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-3 file apps/web/scripts/local-fixture.mjs), each matched once, and change nothing else:

   a) replace the line
   ```text
   // The local world: two companies, their staff and their CRM records, on the local stack only. Idempotent: a rerun resets
   ```
   with
   ```text
   // The local world: three companies, their staff and their CRM records, on the local stack only. Idempotent: a rerun resets
   ```

   b) immediately after the line
   ```text
     b: { id: "fe1b0000-0000-0000-0000-000000000000", name: "Delta Tours", slug: "fe1-delta-tours" },
   ```
   insert
   ```text
     c: { id: "fe1c0000-0000-0000-0000-000000000000", name: "Sinai Trips", slug: "fe1-sinai-trips" },
   ```

   c) immediately after the lines
   ```text
     other: { tenant: "b", role: "employee", name: "Laila Fathy" },
   };

   ```
   insert
   ```text
   /**
    * FE-3: the writers, all in the third company so the leads they create never change what the read tests count.
    * seller: an employee (CREATE_LEAD, not ASSIGN_LEAD). manager: a department manager (both, no TOTP required).
    * newcomer: an employee row an administrator created for this email that nobody has claimed (auth_user_id null).
    */
   export const WRITERS = {
     seller: { tenant: "c", role: "employee", name: "Nour Kamal" },
     manager: { tenant: "c", role: "department_manager", name: "Hany Fouad" },
     newcomer: { tenant: "c", role: "employee", name: "Dina Samir", unclaimed: true },
   };

   ```

   d) immediately after the line
   ```text
   const VISA_DEPARTMENT = "fe1a0000-0000-0000-0000-0000000000d2";
   ```
   insert
   ```text
   /** The same in Sinai Trips: a placement its Sales staff may not create leads in. */
   export const SINAI_VISA = "fe1c0000-0000-0000-0000-0000000000d2";
   ```

   e) replace the line
   ```text
   /** @param {string} slot @param {keyof typeof ROLES} who */
   ```
   with
   ```text
   const person = (who) => ROLES[who] ?? WRITERS[who];

   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS} who */
   ```

   f) replace the line
   ```text
     return slot === "demo" ? `${who}@fe1.test` : `${who}.${slot}@fe1.test`;
   ```
   with
   ```text
     const domain = who in WRITERS ? "fe3.test" : "fe1.test";
     return slot === "demo" ? `${who}@${domain}` : `${who}.${slot}@${domain}`;
   ```

   g) replace the lines
   ```text
     const n = (SLOTS.indexOf(slot) * 3 + Object.keys(ROLES).indexOf(who) + 1).toString(16).padStart(2, "0");
     return { auth: `fe1e0000-0000-0000-0000-0000000000${n}`, staff: `fe150000-0000-0000-0000-0000000000${n}` };
   ```
   with
   ```text
     const [group, p] = who in WRITERS ? [WRITERS, "fe3"] : [ROLES, "fe1"];
     const n = (SLOTS.indexOf(slot) * 3 + Object.keys(group).indexOf(who) + 1).toString(16).padStart(2, "0");
     return { auth: `${p}e0000-0000-0000-0000-0000000000${n}`, staff: `${p}50000-0000-0000-0000-0000000000${n}` };
   ```

   h) replace the line
   ```text
     const staff = accounts.map(({ slot, who }) => ({ ...ROLES[who], ...ids(slot, who), email: accountEmail(slot, who) }));
   ```
   with
   ```text
     const staff = accounts.map(({ slot, who }) => ({ ...person(who), ...ids(slot, who), email: accountEmail(slot, who) }));
     const unclaimed = staff.filter((s) => s.unclaimed).map((s) => `'${s.staff}'`);
   ```

   i) replace the line
   ```text
     ('${VISA_DEPARTMENT}', '${TENANTS.a.id}', '${branch("a")}', 'operations', 'Visa')
   ```
   with
   ```text
     ('${VISA_DEPARTMENT}', '${TENANTS.a.id}', '${branch("a")}', 'operations', 'Visa'),
     ('${SINAI_VISA}', '${TENANTS.c.id}', '${branch("c")}', 'operations', 'Visa')
   ```

   j) replace the line
   ```text
     ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, '${s.auth}')`).join(",\n  ")}
   ```
   with
   ```text
     ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
   ```

   k) immediately after the lines
   ```text
     ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
   on conflict do nothing;
   ```
   insert
   ```text
   ${unclaimed.length ? `-- Every run starts with the newcomer's membership unclaimed again, whatever the last run claimed.
   update public.users set auth_user_id = null where id in (${unclaimed.join(", ")}) and auth_user_id is not null;` : ""}
   ```

   l) replace the line
   ```text
     const accounts = slots.flatMap((slot) => Object.keys(ROLES).map((who) => ({ slot, who })));
   ```
   with
   ```text
     const accounts = slots.flatMap((slot) => [...Object.keys(ROLES), ...Object.keys(WRITERS)].map((who) => ({ slot, who })));
   ```

   The resulting file's Git blob is cdff8a1d67bca08d2c62ff27652510c81b17b22b.

24. Check whether `apps/web/scripts/seed-local.mjs` contains `// Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the demo accounts and print`; if so record Already Applied when its Git blob is 783fed8cf31a71415f28808b298bb2675a8351ec, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-3 file apps/web/scripts/seed-local.mjs), each matched once, and change nothing else:

   a) replace the line
   ```text
   // Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the three accounts and prints it once.
   ```
   with
   ```text
   // Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the demo accounts and prints it once.
   ```

   b) replace the line
   ```text
   import { accountEmail, ROLES, seed, TENANTS } from "./local-fixture.mjs";
   ```
   with
   ```text
   import { accountEmail, ROLES, seed, TENANTS, WRITERS } from "./local-fixture.mjs";
   ```

   c) replace the lines
   ```text
   for (const [who, r] of Object.entries(ROLES)) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${TENANTS[r.tenant].name})`);
   console.log(given ? "Password: the FE1_DEMO_PASSWORD you set." : `Password for all three: ${password}`);
   ```
   with
   ```text
   for (const [who, r] of Object.entries({ ...ROLES, ...WRITERS })) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${TENANTS[r.tenant].name})`);
   console.log(given ? "Password: the FE1_DEMO_PASSWORD you set." : `Password for all of them: ${password}`);
   ```

   The resulting file's Git blob is 783fed8cf31a71415f28808b298bb2675a8351ec.

25. Check whether `apps/web/e2e/support.ts` contains `import { readFileSync } from "node:fs";`; if so record Already Applied when its Git blob is 15165c5082d0d272f32fbd18a4005345fb50c58d, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-3 file apps/web/e2e/support.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { createHmac } from "node:crypto";
   ```
   insert
   ```text
   import { readFileSync } from "node:fs";
   import { join } from "node:path";
   ```

   b) replace the line
   ```text
   import { expect, type Page } from "@playwright/test";
   ```
   with
   ```text
   import { type APIRequestContext, type BrowserContext, expect, type Page } from "@playwright/test";
   ```

   c) immediately after the lines
   ```text
     expect(result.violations).toEqual([]);
   }
   ```
   insert
   ```text

   /** The local stack's API address and publishable key, as npm run env:local wrote them. */
   export function localEnv() {
     const text = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
     const read = (name: string) => {
       const value = text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim();
       if (!value) throw new Error(`${name} is written by npm run env:local`);
       return value;
     };
     return { url: read("SUPABASE_URL"), key: read("SUPABASE_PUBLISHABLE_KEY") };
   }

   export const COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

   /** The @supabase/ssr session cookie: "base64-" + base64url(JSON), split into name.0, name.1 when long. */
   export async function readSession(context: BrowserContext) {
     const parts = (await context.cookies()).filter((c) => COOKIE.test(c.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
     if (parts.length === 0) throw new Error("no session cookie");
     const raw = parts.map((c) => c.value).join("");
     const base = parts[0].name.replace(/\.\d+$/, "");
     return { base, session: JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8")) };
   }

   /** The local REST API as the holder of `token`: every answer is the database's, under that user's RLS. */
   export function api(request: APIRequestContext, token: string) {
     const { url, key } = localEnv();
     const headers = { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json" };
     return {
       get: (path: string) => request.get(`${url}/rest/v1/${path}`, { headers }),
       rpc: (fn: string, body: object) => request.post(`${url}/rest/v1/rpc/${fn}`, { headers, data: body }),
       post: (path: string, body: object) => request.post(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
       patch: (path: string, body: object) => request.patch(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
       del: (path: string) => request.delete(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" } }),
     };
   }
   ```

   The resulting file's Git blob is 15165c5082d0d272f32fbd18a4005345fb50c58d.

26. Check whether `apps/web/e2e/adversarial.spec.ts` contains `import { type BrowserContext, expect, type Page, test } from "@playwright/test";`; if so record Already Applied when its Git blob is fe6ca23e6c3d719785cc30733e4174f82468f3db, and otherwise stop and report. Otherwise make exactly these 8 edits (the FE-3 file apps/web/e2e/adversarial.spec.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { readFileSync } from "node:fs";
   import { join } from "node:path";
   import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
   ```
   with
   ```text
   import { type BrowserContext, expect, type Page, test } from "@playwright/test";
   ```

   b) replace the line
   ```text
   import { signIn } from "./support";
   ```
   with
   ```text
   import { api, COOKIE, localEnv, readSession, signIn } from "./support";
   ```

   c) replace the lines
   ```text
   const email = (who: "employee" | "other") => accountEmail(test.info().project.name, who);
   const COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

   function localEnv() {
     const text = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
     const read = (name: string) => {
       const value = text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim();
       if (!value) throw new Error(`${name} is written by npm run env:local`);
       return value;
     };
     return { url: read("SUPABASE_URL"), key: read("SUPABASE_PUBLISHABLE_KEY") };
   }
   ```
   with
   ```text
   const email = (who: "employee" | "other") => accountEmail(test.info().project.name, who);
   ```

   d) replace the lines
   ```text

   /** The @supabase/ssr session cookie: "base64-" + base64url(JSON), split into name.0, name.1 when long. */
   async function readSession(context: BrowserContext) {
     const parts = (await context.cookies()).filter((c) => COOKIE.test(c.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
     if (parts.length === 0) throw new Error("no session cookie");
     const raw = parts.map((c) => c.value).join("");
     const base = parts[0].name.replace(/\.\d+$/, "");
     return { base, session: JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8")) };
   }

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text

   function api(request: APIRequestContext, token: string) {
     const { url, key } = localEnv();
     const headers = { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json" };
     return {
       get: (path: string) => request.get(`${url}/rest/v1/${path}`, { headers }),
       rpc: (fn: string, body: object) => request.post(`${url}/rest/v1/rpc/${fn}`, { headers, data: body }),
       post: (path: string, body: object) => request.post(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
       patch: (path: string, body: object) => request.patch(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
       del: (path: string) => request.delete(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" } }),
     };
   }

   ```
   with
   ```text

   ```

   f) replace the lines
   ```text
   // FINDING CRM-CREDIT-READ (local, 2026-11-29): public.customers grants SELECT on credit_limit_amount and
   // credit_limit_currency_code to every authenticated user, so an employee reads a ceiling that customer_credit's
   // may_view hides. The screens never select these columns; the fix is a CRM database change of its own. Marked as an
   // expected failure so the suite stays honest: it turns red the day the leak is closed and this mark must go.
   ```
   with
   ```text
   // CUST-18, found here on 2026-11-29 and closed by migration 20261129100000: `authenticated` holds column SELECT
   // on every customers column except credit_limit_amount and credit_limit_currency_code, so the ceiling is read only
   // through customer_credit, whose may_view decides. Asking for a credit column, or for every column, is refused.
   ```

   g) replace the lines
   ```text
   test("an employee cannot read a credit ceiling straight from the customers table", async ({ page, request }) => {
     test.fail(true, "CRM-CREDIT-READ: open database finding, see the comment above");
   ```
   with
   ```text
   test("an employee cannot read a credit ceiling straight from the customers table", async ({ page, request }) => {
   ```

   h) replace the lines
   ```text
     const rows = await (await db.get("customers?select=full_name,credit_limit_amount&credit_limit_amount=not.is.null")).json();
     expect(rows).toEqual([]);
   ```
   with
   ```text
     for (const path of ["customers?select=full_name,credit_limit_amount&credit_limit_amount=not.is.null", "customers?select=credit_limit_currency_code", "customers?select=*"]) {
       const res = await db.get(path);
       expect(res.status(), path).toBe(403);
       expect(await res.text(), path).toContain("42501");
     }
     const named = await db.get("customers?select=id,full_name");
     expect(named.ok()).toBe(true);
     expect(await named.json()).toHaveLength(7);
   ```

   The resulting file's Git blob is fe6ca23e6c3d719785cc30733e4174f82468f3db.

27. Check whether `apps/web/e2e/writes.spec.ts` contains `import { execFileSync } from "node:child_process";`; if so record Already Applied when its Git blob is c56d90709ccb32c7e1b10d3ee57abd6e39b5b10e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-3 file apps/web/e2e/writes.spec.ts), and change nothing else:

   ```text
   import { execFileSync } from "node:child_process";
   import { randomUUID } from "node:crypto";
   import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
   import en from "../messages/en.json";
   import { accountEmail, SINAI_VISA, TENANTS } from "../scripts/local-fixture.mjs";
   import { api, expectAccessible, localEnv, readSession, signIn } from "./support";

   // FE-3: the first client writes, on the local stack only. The writers are Sinai Trips staff, so nothing written here
   // changes what the read tests count. Every refusal is the database's (create_lead, record_lead_interaction, RLS) or the
   // server's; the test only checks that the app shows it and that the row count is what one request should leave.
   type Who = "seller" | "manager" | "newcomer" | "other";
   const email = (who: Who) => accountEmail(test.info().project.name, who);
   const SINAI = { branch: "fe1c0000-0000-0000-0000-0000000000b1", sales: "fe1c0000-0000-0000-0000-0000000000d1" };
   const SALES_PLACE = `${SINAI.branch}|${SINAI.sales}`;
   const W = en.Crm.write;

   /** A title no other run or project has used, so counting it counts this test's writes only. */
   const unique = (what: string) => `${what} ${test.info().project.name} ${randomUUID().slice(0, 8)}`;

   /** Rows as the database holds them, bypassing RLS: a count the app under test cannot influence. */
   function count(sql: string) {
     const out = execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql], { encoding: "utf8" });
     return Number(out.trim());
   }
   const leadsTitled = (title: string) => count(`select count(*) from public.leads where title = $t$${title}$t$`);
   const interactionsOn = (leadId: string) => count(`select count(*) from public.lead_interactions where lead_id = '${leadId}'`);

   async function as(page: Page, who: Who) {
     await signIn(page, "en", email(who), en.SignIn);
     await expect(page).toHaveURL(/\/en\/app$/);
   }

   async function tokenOf(context: BrowserContext) {
     return (await readSession(context)).session.access_token as string;
   }

   const leadBody = (title: string, key: string | null = randomUUID()) => ({
     p_branch_id: SINAI.branch,
     p_department_id: SINAI.sales,
     p_lead_source_code: "manual_entry",
     p_title: title,
     p_idempotency_key: key,
   });

   async function fillLead(page: Page, title: string, placement = SALES_PLACE) {
     await page.getByLabel(W.title).fill(title);
     await page.locator("#placement").selectOption(placement);
   }

   async function logInteraction(page: Page, summary: string) {
     await page.locator("#interactionType").selectOption("phone_call");
     await page.getByLabel(W.summary).fill(summary);
     await page.getByRole("button", { name: W.logInteraction }).click();
   }

   const writeError = (page: Page) => page.locator("[data-error]");

   /** Stops the browser's next server-action POST and returns it, so a test can send it again itself. */
   async function capture(page: Page, send: () => Promise<void>) {
     let captured: { url: string; headers: Record<string, string>; body: Buffer | null } | undefined;
     await page.route("**/*", async (route, request) => {
       if (request.method() !== "POST" || !request.headers()["next-action"]) return route.continue();
       captured = { url: request.url(), headers: await request.allHeaders(), body: request.postDataBuffer() };
       return route.abort();
     });
     await send();
     await expect.poll(() => captured).toBeTruthy();
     await page.unroute("**/*");
     const { url, headers, body } = captured!;
     const keep = Object.fromEntries(Object.entries(headers).filter(([k]) => !k.startsWith(":") && k !== "cookie" && k !== "content-length"));
     return (request: APIRequestContext) => request.post(url, { headers: keep, data: body ?? undefined, maxRedirects: 0 });
   }

   test("a seller creates a lead, may not log on it, and their manager logs an interaction", async ({ page, browser }) => {
     await as(page, "seller");
     await page.goto("/en/app/leads");
     await page.getByRole("link", { name: en.Crm.newLead }).click();
     await expect(page).toHaveURL(/\/en\/app\/leads\/new$/);
     await expect(page.getByRole("form", { name: W.newLead })).toBeVisible();
     await expectAccessible(page);
     const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
     expect(overflow).toBeLessThanOrEqual(0);

     const title = unique("Dahab dive week");
     await fillLead(page, title);
     await page.getByLabel(W.customerName).fill("Salma Adel");
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
     await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
     const leadId = page.url().split("/").pop()!;
     expect(leadsTitled(title)).toBe(1);

     // A seller's lead starts unassigned, and only its handler or a holder of ASSIGN_LEAD may log on it (the database's rule).
     await logInteraction(page, "Asked for the March price list.");
     await expect(writeError(page)).toHaveAttribute("data-error", "denied");
     await expect(page.getByLabel(W.summary)).toHaveValue("Asked for the March price list.");
     await expectAccessible(page);
     expect(interactionsOn(leadId)).toBe(0);

     const managerContext = await browser.newContext();
     const manager = await managerContext.newPage();
     await as(manager, "manager");
     await manager.goto(`/en/app/leads/${leadId}`);
     await expect(manager.getByRole("heading", { level: 1, name: title })).toBeVisible();
     await logInteraction(manager, "Called back; sending the March price list.");
     await expect(manager.getByTestId("interaction").filter({ hasText: "Called back; sending the March price list." })).toHaveCount(1);
     // The page rendered again with a new key: the next interaction is a new request.
     await logInteraction(manager, "Price list sent.");
     await expect(manager.getByTestId("interaction")).toHaveCount(2);
     await managerContext.close();
     expect(interactionsOn(leadId)).toBe(2);
   });

   test("a placement the database refuses shows the refusal and writes nothing", async ({ page }) => {
     await as(page, "seller");
     await page.goto("/en/app/leads/new");
     const title = unique("Visa for Petra");
     // The seller's form offers the branch's Visa department, but RLS lets Sales staff create leads in their own queue only.
     await fillLead(page, title, `${SINAI.branch}|${SINAI_VISA}`);
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "denied");
     await expect(page).toHaveURL(/\/en\/app\/leads\/new$/);
     await expect(page.getByLabel(W.title)).toHaveValue(title);
     expect(leadsTitled(title)).toBe(0);

     // A placement of another company, forged into the select, is refused the same way.
     await page.locator("#placement").evaluate((select, value) => {
       const option = document.createElement("option");
       option.value = value;
       option.text = "forged";
       select.append(option);
     }, `fe1b0000-0000-0000-0000-0000000000b1|fe1b0000-0000-0000-0000-0000000000d1`);
     await page.locator("#placement").selectOption({ label: "forged" });
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", /^(denied|invalid)$/);
     expect(leadsTitled(title)).toBe(0);
   });

   test("a newcomer joins the company that invited their email, and only then may write", async ({ page, request }) => {
     await as(page, "newcomer");
     await expect(page.getByRole("status").filter({ hasText: en.App.noMembership })).toBeVisible();
     await expect(page.getByTestId("modules")).toHaveCount(0);
     await expectAccessible(page);

     const db = api(request, await tokenOf(page.context()));
     const before = unique("Before joining");
     expect((await db.rpc("create_lead", leadBody(before))).status()).toBeGreaterThanOrEqual(400);
     expect(leadsTitled(before)).toBe(0);

     await page.getByRole("button", { name: en.App.claim }).click();
     await expect(page.getByTestId("modules")).toBeVisible();
     await expect(page.getByRole("heading", { level: 1 })).toContainText("Dina Samir");
     // Claiming again is harmless: the membership is already this account's.
     await page.goto("/en/app");
     await expect(page.getByTestId("modules")).toBeVisible();

     const after = unique("After joining");
     const created = await db.rpc("create_lead", leadBody(after));
     expect(created.status()).toBe(200);
     expect(leadsTitled(after)).toBe(1);
   });

   test("one idempotency key writes once: a replay, a race and a resent form", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));

     // The same request twice returns the first answer; the same key with other data is refused.
     const title = unique("Siwa retreat");
     const body = leadBody(title);
     const first = await db.rpc("create_lead", body);
     expect(first.status()).toBe(200);
     const id = await first.json();
     const again = await db.rpc("create_lead", body);
     expect(again.status()).toBe(200);
     expect(await again.json()).toBe(id);
     const changed = await db.rpc("create_lead", { ...body, p_title: `${title} changed` });
     expect(changed.status()).toBeGreaterThanOrEqual(400);
     const reason = await changed.json();
     expect(reason.code).toBe("22023");
     expect(reason.message).toContain("idempotency key reused");
     expect(leadsTitled(title)).toBe(1);
     expect(leadsTitled(`${title} changed`)).toBe(0);

     // Eight simultaneous sends of one request: one row, one id.
     const raced = unique("Raced lead");
     const raceBody = leadBody(raced);
     const answers = await Promise.all(Array.from({ length: 8 }, () => db.rpc("create_lead", raceBody)));
     expect(answers.map((a) => a.status())).toEqual(Array(8).fill(200));
     expect(new Set(await Promise.all(answers.map((a) => a.json()))).size).toBe(1);
     expect(leadsTitled(raced)).toBe(1);

     // The form's own post, sent twice more after the browser's send was stopped: one lead.
     await page.goto("/en/app/leads/new");
     const replayed = unique("Replayed form");
     await fillLead(page, replayed);
     const replay = await capture(page, () => page.getByRole("button", { name: W.createLead }).click());
     expect(leadsTitled(replayed)).toBe(0);
     for (let i = 0; i < 2; i++) expect((await replay(page.request)).status()).toBeLessThan(400);
     expect(leadsTitled(replayed)).toBe(1);

     // A form whose key was already used for another request shows the conflict and writes nothing new.
     await page.goto("/en/app/leads/new");
     const key = await page.locator('input[name="idempotencyKey"]').inputValue();
     const taken = unique("Taken key");
     expect((await db.rpc("create_lead", leadBody(taken, key))).status()).toBe(200);
     const second = unique("Second request");
     await fillLead(page, second);
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "conflict");
     await expectAccessible(page);
     expect(leadsTitled(second)).toBe(0);
     expect(leadsTitled(taken)).toBe(1);
   });

   test("another company and an anonymous caller write nothing", async ({ page, request, browser, playwright }) => {
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const title = unique("Sinai only");
     const created = await seller.rpc("create_lead", leadBody(title));
     expect(created.status()).toBe(200);
     const leadId: string = await created.json();

     const otherContext = await browser.newContext();
     const otherPage = await otherContext.newPage();
     await as(otherPage, "other");
     await otherPage.goto(`/en/app/leads/${leadId}`);
     await expect(otherPage.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
     await expect(otherPage.getByText(title)).toHaveCount(0);
     const other = api(request, await tokenOf(otherContext));
     await otherContext.close();
     const foreignLog = await other.rpc("record_lead_interaction", { p_lead_id: leadId, p_interaction_type_code: "phone_call", p_summary: "Injected", p_idempotency_key: randomUUID() });
     expect(foreignLog.status()).toBeGreaterThanOrEqual(400);
     const foreignLead = unique("Planted lead");
     expect((await other.rpc("create_lead", leadBody(foreignLead))).status()).toBeGreaterThanOrEqual(400);
     expect(interactionsOn(leadId)).toBe(0);
     expect(leadsTitled(foreignLead)).toBe(0);
     expect(count(`select count(*) from public.leads where id = '${leadId}' and tenant_id = '${TENANTS.c.id}'`)).toBe(1);

     // The publishable key alone is not a user.
     const { url, key } = localEnv();
     const anonymous = unique("Anonymous lead");
     const anon = await request.post(`${url}/rest/v1/rpc/create_lead`, { headers: { apikey: key, "content-type": "application/json" }, data: leadBody(anonymous) });
     expect(anon.status()).toBeGreaterThanOrEqual(400);
     expect(leadsTitled(anonymous)).toBe(0);

     // The seller's own form post, sent with no session cookie, writes nothing.
     await page.goto("/en/app/leads/new");
     const cookieless = unique("Cookieless form");
     await fillLead(page, cookieless);
     const replay = await capture(page, () => page.getByRole("button", { name: W.createLead }).click());
     const bare = await playwright.request.newContext();
     await replay(bare);
     await bare.dispose();
     expect(leadsTitled(cookieless)).toBe(0);
   });

   test("hostile write input is stored as text or refused, never run", async ({ page }) => {
     const dialogs: string[] = [];
     page.on("dialog", (d) => {
       dialogs.push(d.message());
       void d.dismiss();
     });
     await as(page, "manager");
     await page.goto("/en/app/leads/new");
     const title = unique("<img src=x onerror=alert(1)>");
     await fillLead(page, title);
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
     const summary = "<script>alert(2)</script> & \"quoted\"\nsecond line";
     await logInteraction(page, summary);
     await expect(page.getByTestId("interaction").filter({ hasText: "<script>alert(2)</script>" })).toHaveCount(1);
     await expect(page.locator('img[src="x"]')).toHaveCount(0);
     expect(leadsTitled(title)).toBe(1);

     // Past the browser's own limits: a 201-character title and a control character are refused before any write.
     await page.goto("/en/app/leads/new");
     const long = `Oversize ${randomUUID()} ${"x".repeat(160)}`.padEnd(201, "x");
     await page.locator("#title").evaluate((input) => input.removeAttribute("maxlength"));
     await fillLead(page, long);
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(leadsTitled(long)).toBe(0);

     const bell = unique("Bell");
     await page.locator("#title").evaluate((input: HTMLInputElement, value) => {
       input.value = value;
     }, `${bell}\u0007`);
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(count(`select count(*) from public.leads where title like $t$${bell}%$t$`)).toBe(0);
     expect(dialogs).toEqual([]);
   });
   ```

   The resulting file's Git blob is c56d90709ccb32c7e1b10d3ee57abd6e39b5b10e.

28. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `| p_lead_id uuid, p_interaction_type_code text, p_summary text, p_metadata jsonb, p_idemp... |`; if so record Already Applied when its Git blob is 67a1f6864c95f228fba6e16609e9bcfa6a097ded, and otherwise stop and report. Otherwise make exactly these 2 edits (the regenerated API contract rows for the two new overloads and the customers grant), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `record_lead_interaction` | p_lead_id uuid, p_interaction_type_code text, p_summary text, p_metadata jsonb | `uuid` | invoker | inline has_permission check | lead_interactions | leads | 5 | yes |
   ```
   with
   ```text
   | `record_lead_interaction` | p_lead_id uuid, p_interaction_type_code text, p_summary text, p_metadata jsonb, p_idemp... | `uuid` | invoker | inline has_permission check | lead_interactions | leads | 5 | yes |
   ```

   b) replace the line
   ```text
   | `customers` | `SIU-` | yes | conditional | tenant_isolation |
   ```
   with
   ```text
   | `customers` | `-IU-` | yes | conditional | tenant_isolation |
   ```

   The resulting file's Git blob is 67a1f6864c95f228fba6e16609e9bcfa6a097ded.

29. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `; LEAD-7 registers and fixes the handler check that let an employee without ASSIGN_LEAD act on an un`; if so record Already Applied when its Git blob is fe47bbceeb71aec66a08df7e2914d019b625759e, and otherwise stop and report. Otherwise make exactly these 5 edits (DC-2 fixed, LEAD-7 and CUST-18 registered with their resolution), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-25 (CRM SPEC-341, the readiness gate's first evaluation, re-confirms CTRL-11 against Primary at `15bff27`: every business table, `auth.users` and `storage.objects` hold 0 rows. It stays an accepted residual; its next trigger is `FIRST-TENANT`.)
   ```
   with
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: DC-2 is FIXED for the two writes a client sends, `create_lead` and `record_lead_interaction`, through the new `idempotency_keys` table; CUST-18 registers and fixes the credit ceiling read straight from `public.customers`; LEAD-7 registers and fixes the handler check that let an employee without ASSIGN_LEAD act on an unassigned lead. All three are proven on the local stack and in the sandbox.)

   Previously: 2026-11-25 (CRM SPEC-341, the readiness gate's first evaluation, re-confirms CTRL-11 against Primary at `15bff27`: every business table, `auth.users` and `storage.objects` hold 0 rows. It stays an accepted residual; its next trigger is `FIRST-TENANT`.)
   ```

   b) replace the line
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | 🔒 | DESIGN-READY | cert-2026-07 | 07-10 | 07-11 |
   ```
   with
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`) for the client writes that exist.** `public.create_lead` and `public.record_lead_interaction`, the only data writes the FE-3 client sends, take `p_idempotency_key uuid default null` as their last argument: a replayed key returns the first result and writes nothing, and a key reused with another operation or request is refused (22023). The remaining rule and its trigger are in the detail block. Guard: `199_a_client_write_is_applied_once_test.sql` and the race runs in the FE-3 sandbox record | — | cert-2026-07 | 07-10 | 11-29 |
   ```

   c) immediately after the line
   ```text
   | LEAD-6 | **Round-robin routed by PROXIMITY where canon 04 says ELIGIBILITY, so a lead could be handed to someone who cannot close it** | routing / authorization | **High** | R | 6 | A | ✅ | **✅ FIXED 2026-08-30 (`202607058100`).** canon 04: "round-robin assignment among **eligible employees**". LEAD-3 (`202607056800`) already resolved "eligible" from ORVION's own permission matrix — a candidate must hold `CLOSE_LEAD` — and applied it to `app.process_lead_sla` **and nothing else**; `app.assign_lead_round_robin` still selected on PLACEMENT, the definition LEAD-3 rejected in writing. REPRODUCED: a department holding one `branch_manager` and one `trainee`, both placed — `app.eligible_lead_handlers` returned ONE candidate, round-robin's predicate returned TWO, and round-robin chose the **trainee**, who was then refused `permission denied: CLOSE_LEAD` on the lead they owned. Fixed by CALLING the existing DEFINER authority rather than inlining it: `user_role_assignments` carries `scope_read` RLS, so the permission join inside this INVOKER function would be ROW-FILTERED and silently wrong (BOOK-1). The required EXECUTE grant to `authenticated` ships with a **tenant guard** inside `eligible_lead_handlers`, because it is DEFINER and takes `p_tenant_id` — granting it as it stood would have been a cross-tenant staff-enumeration oracle. Ordering untouched (LEAD-3). Guard: `77_lead_routing_integrity_test.sql` + `verify_lifecycle_branches.ps1` | — | api-3-lead-routing-2026-08-30 | 08-30 | 08-30 |
   ```
   insert
   ```text
   | LEAD-7 | **An employee without ASSIGN_LEAD acted on an unassigned lead, because the handler check compared against a NULL assignee** | routing / authorization | **High** | R | 6 | M | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129110000`).** MEASURED on the local stack at `f8fac95` plus `20261129100000`: found by the FE-3 browser check `e2e/writes.spec.ts` and confirmed by a rolled-back impersonation probe, an `employee` logged an interaction on an unassigned lead of their own department and the call returned an id. The handler rule `not (v_actor is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD')` is NULL when the lead has no assignee, so plpgsql skipped the IF and the refusal never ran. It sat in four bodies: `app.record_lead_interaction`, `app.advance_lead` (non-closure), `app.convert_lead` and `app.require_lead_handler`, which the direct-DML guards `app.enforce_status_transition` and `app.guard_lead_interaction_authority` call. A read-only read of Primary found the same expression in all four. Canon 28: ASSIGN_LEAD is No for Employee, so a lead with no assignee has no assigned handler. Repair: `v_actor is not null and v_assigned is not null and v_actor = v_assigned`, nothing else in the four bodies changed. Guard: `200_an_unassigned_lead_has_no_handler_test.sql`, red before the repair (12 of 20 failed) and green after | — | SPEC-346-the-fe3-client-writes-are-carried-and-built | 11-29 | 11-29 |
   ```

   d) immediately after the line
   ```text
   | CUST-17 | **Registration rejected valid phone and social communication preferences** | CRM customers · data integrity | Low | R | 6 | M | ✅ | **✅ FIXED 2026-11-19 (SPEC-316, `20261119054533`), DEPLOYED to Primary under the exact-SHA owner Gate 2.** Registration checked the contact-detail catalog and refused valid preferences. The registration RPC now uses Canon 25's `preferred_contact_method_code` catalog. The existing customer table guard continues to enforce that family on edits. Test 79 confirms email, phone, social, WhatsApp and clearing the preference, and rejection of invalid detail and unknown codes. Primary readback matched local, with unchanged function permissions and customer rows. | — | SPEC-316-use-customer-preference-catalog-on-registration | 11-19 | 11-19 |
   ```
   insert
   ```text
   | CUST-18 | **Every authenticated member whose role passed the row policy read the credit ceiling straight from `public.customers`** | CRM customers · property-level read | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`).** Found by the FE-2 sandbox: `authenticated` held table-level SELECT on `public.customers`, so `credit_limit_amount` and `credit_limit_currency_code` were readable directly, beside `public.customer_credit`, which returns them only under VIEW_FINANCIAL_DOCUMENTS. Holder parity was read for the system roles: ceo, finance_manager and owner hold both MANAGE_CUSTOMER_CREDIT and VIEW_FINANCIAL_DOCUMENTS, so no intended read is lost. The fix follows the supplier pattern of `202607059200`: table SELECT is replaced by a column grant of every column except the two credit columns, derived from the catalog. UPDATE and `public.customer_credit` are unchanged. Guard: Tests 199, 95, 102 and 111, and `apps/web/e2e/adversarial.spec.ts` (403, 42501) | — | SPEC-346-the-fe3-client-writes-are-carried-and-built | 11-29 | 11-29 |
   ```

   e) immediately after the line
   ```text
   - **Root cause:** RPCs designed for authorization/state-correctness, not client-retry semantics; idempotency solved only at integration edges. **Business:** duplicate payments/bookings/invoices on retry. **Technical:** no dedup on inbound writes. **Affected:** new `idempotency_keys` table; optional param on mutating RPCs; no catalog/event/permission. **Migration:** additive. **Order:** Batch 1 (with first client). **Req:** R.
   ```
   insert
   ```text
   - **Resolution, 2026-11-30 (CRM SPEC-346, `20261129100000`):** one append-only tenant table, `idempotency_keys`, keyed by tenant, user and key, holds the operation, a SHA-256 digest of the request and the result id. Two SECURITY DEFINER helpers with no tenant argument are its only writers: `claim_idempotency_key` takes a transaction advisory lock on the caller's own key, refuses a key reused with another operation or request (22023) and returns the earlier result; `record_idempotency_key` records a result only when it belongs to the caller's tenant under the caller's attribution. `create_lead_once` and `record_lead_interaction_once` wrap the unchanged `app.create_lead` and `app.record_lead_interaction`; a null key calls the original exactly as before. RLS, the subscription write gate and `app.forbid_mutation` cover the table, and `anon` and `authenticated` hold no table privilege. Guard: Test 199 (replay, reuse, cross-user and cross-tenant keys, a forged mapping) and ten rounds of four overlapping sessions with one write per key. **Remaining rule:** a later mutating RPC takes `p_idempotency_key` in the contract that first exposes it to a client application. Trigger: that contract. Containment: until then the client sends no other data write; the FE-3 client calls `create_lead` and `record_lead_interaction` as data writes and `activate_membership`, which links only rows with no `auth_user_id`, so a repeat links nothing and returns the same memberships (`202607057800`). **Owner:** engineering.
   ```

   The resulting file's Git blob is fe47bbceeb71aec66a08df7e2914d019b625759e.

30. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `, the new DC-2 table, as AUDITED, so coverage is 79 of 79.`; if so record Already Applied when its Git blob is c4bd865b0036b53dfa517b22b3709e27269adcbc, and otherwise stop and report. Otherwise make exactly these 7 edits (the idempotency_keys row and coverage 79 of 79), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-24 (CRM SPEC-338 re-dispositions `conversations` from AUDITED to AUDITED-OPEN, because the refusal probe registers CHAT-5.)
   ```
   with
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346 records `idempotency_keys`, the new DC-2 table, as AUDITED, so coverage is 79 of 79. `customers` gains CUST-18 and `leads` gains LEAD-7, both fixed; `lead_interactions` stays AUDITED-OPEN on LI-3 and notes LEAD-7 and DC-2.)

   Previously: 2026-11-24 (CRM SPEC-338 re-dispositions `conversations` from AUDITED to AUDITED-OPEN, because the refusal probe registers CHAT-5.)
   ```

   b) replace the line
   ```text
   **78 of 78 recorded · 62 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **79 of 79 recorded · 63 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 78 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 79 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) replace the line
   ```text
   | `chart_of_accounts` | **AUDITED** | ADVERSARIAL | `SPEC-278-a-used-ledger-account-keeps-its-meaning` | COA-1, COA-2 | `157_a_used_ledger_account_keeps_its_meaning_test.sql` (25 assertions, eight attack classes declared, STATE and REPLAY N/A) proves that after a 1000 sale is posted to cash 1000 and revenue 4000, retyping or recoding a used account is refused 23514 for the finance manager and on the platform path, while renaming, retiring and re-parenting a used account, and recoding or retyping an unused one, succeed; that a duplicate code is refused by the tenant's key; that at `aal1` the seed RPC and the door's insert and update are refused 42501 `multi-factor authentication required for this role`; that an `employee` without CREATE_JOURNAL_ENTRY and a rival tenant's finance manager are refused; that a session-less platform insert lives; that with the guard dropped in a savepoint a used account is retyped, and with it restored the retype is refused; that the posted line keeps its meaning and its `journal_entry_created` event; and that the guard is executable by neither `authenticated` nor `anon`. Mutants M1–M9 were each killed, M4 (the row lock) by a two-session race: with the lock, a retype waited for a concurrent posting and was refused; without it, the account became `expense` under the posted line. **Consumers of what stays editable** (catalog and repository, 2026-10-13): no database object reads `name`; nothing reads `parent_account_id` but its own foreign key, because no ledger rollup exists and the statements are `[D]`; `is_active` is read only at write time, to refuse a new posting to a retired account (JE-1). **Swept and sound, not changed:** the employee and rival-tenant refusals, no DELETE grant to `authenticated` and one code per tenant, each pinned above; a move to another tenant refused by RLS, and a tenant-qualified parent key. **Recorded positions, not repaired:** (1) `account_type` accepts any text. ADR-0006 makes hard enforcement optional per column and canon 30 allows it where a column warrants it; this column has no catalog family, `202607051300` excluded it by name, the backlog closed it as NOT A GAP, and nothing reads it. (2) An account may be its own parent or sit in a cycle, and nothing reads the hierarchy. Reopening trigger for (1) and (2): the first consumer of the account type or the hierarchy (financial statements). (3) A blank code is consumed by `app.create_journal_entry`: once the tenant's CREATE_JOURNAL_ENTRY holder with step-up creates a `''` account, at most one per tenant, a line with `"account_code": ""` posts to it, balanced and recorded, and the code is then fixed; a missing key and `" "` stay refused. Reopening trigger: the first client application that submits journal lines (`ENABLE-CLIENT-WRITES`). (4) A blank name is stored, and nothing reads `name`. Canon 27 registers no chart-account event. `is_system_default` and `created_at` are caller-supplied, and nothing reads either except the seed. |
   ```
   with
   ```text
   | `chart_of_accounts` | **AUDITED** | ADVERSARIAL | `SPEC-278-a-used-ledger-account-keeps-its-meaning` | COA-1, COA-2 | `157_a_used_ledger_account_keeps_its_meaning_test.sql` (25 assertions, eight attack classes declared, STATE and REPLAY N/A) proves that after a 1000 sale is posted to cash 1000 and revenue 4000, retyping or recoding a used account is refused 23514 for the finance manager and on the platform path, while renaming, retiring and re-parenting a used account, and recoding or retyping an unused one, succeed; that a duplicate code is refused by the tenant's key; that at `aal1` the seed RPC and the door's insert and update are refused 42501 `multi-factor authentication required for this role`; that an `employee` without CREATE_JOURNAL_ENTRY and a rival tenant's finance manager are refused; that a session-less platform insert lives; that with the guard dropped in a savepoint a used account is retyped, and with it restored the retype is refused; that the posted line keeps its meaning and its `journal_entry_created` event; and that the guard is executable by neither `authenticated` nor `anon`. Mutants M1–M9 were each killed, M4 (the row lock) by a two-session race: with the lock, a retype waited for a concurrent posting and was refused; without it, the account became `expense` under the posted line. **Consumers of what stays editable** (catalog and repository, 2026-10-13): no database object reads `name`; nothing reads `parent_account_id` but its own foreign key, because no ledger rollup exists and the statements are `[D]`; `is_active` is read only at write time, to refuse a new posting to a retired account (JE-1). **Swept and sound, not changed:** the employee and rival-tenant refusals, no DELETE grant to `authenticated` and one code per tenant, each pinned above; a move to another tenant refused by RLS, and a tenant-qualified parent key. **Recorded positions, not repaired:** (1) `account_type` accepts any text. ADR-0006 makes hard enforcement optional per column and canon 30 allows it where a column warrants it; this column has no catalog family, `202607051300` excluded it by name, the backlog closed it as NOT A GAP, and nothing reads it. (2) An account may be its own parent or sit in a cycle, and nothing reads the hierarchy. Reopening trigger for (1) and (2): the first consumer of the account type or the hierarchy (financial statements). (3) A blank code is consumed by `app.create_journal_entry`: once the tenant's CREATE_JOURNAL_ENTRY holder with step-up creates a `''` account, at most one per tenant, a line with `"account_code": ""` posts to it, balanced and recorded, and the code is then fixed; a missing key and `" "` stay refused. Reopening trigger: the first client application that submits journal lines, at the latest `FIRST-JOURNAL-ENTRY` (re-triaged 2026-11-30, `SPEC-346`: the first client writes submit no journal line). (4) A blank name is stored, and nothing reads `name`. Canon 27 registers no chart-account event. `is_system_default` and `created_at` are caller-supplied, and nothing reads either except the seed. |
   ```

   e) replace the line
   ```text
   | `customers` | AUDITED | ADVERSARIAL | `session-2026-09-09-slice11-closure` | CUST-7, CUST-8, CUST-9, CUST-10, CUST-11, CUST-12, CUST-17, ARCH-2 | CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify that an active customer insert cannot carry caller-supplied archive actor or time. |
   ```
   with
   ```text
   | `customers` | AUDITED | ADVERSARIAL | `session-2026-09-09-slice11-closure` | CUST-7, CUST-8, CUST-9, CUST-10, CUST-11, CUST-12, CUST-17, CUST-18, ARCH-2 | CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify that an active customer insert cannot carry caller-supplied archive actor or time. CRM SPEC-346 (2026-11-30) closes CUST-18: the table grant no longer includes the two credit ceiling columns, which are read only through `customer_credit`; Tests 95, 102, 111 and 199 pin it. |
   ```

   f) immediately after the line
   ```text
   | `holidays` | **AUDITED** | ADVERSARIAL | `SPEC-310-a-customer-note-stays-with-its-customer-and-its-author` | — | `174_a_holiday_is_written_only_by_a_tenant_settings_holder_test.sql` (11 assertions; AUTH, TENANT, DOOR and PRIVILEGE declared, the rest N/A) pins the door as found: the grants are unchanged and no one deletes a holiday, not even the `owner` at `aal2`; the `owner` at `aal2` adds a tenant-wide and a branch holiday; the `owner` at `aal1` is refused for want of the second factor; an employee reads the holidays and cannot add or move one; a `branch_manager` cannot add even their own branch's holiday; another tenant's owner sees none and cannot add one. Tests 10 and 58 pass unchanged. **Swept and classified as non-defects:** writing needs MANAGE_BRANCHES or MANAGE_TENANT_SETTINGS (`app.guard_write_capability`) with the second factor; a branch in another tenant is refused by the foreign key; anonymous REST is refused (401). **Recorded positions:** `created_at` is caller-supplied on INSERT and rewritable on UPDATE by a settings holder; a blank name and a second holiday on the same date are accepted; holidays record no event on any door; no function, policy or view reads holidays, so none of these changes what any reader decides. No defect, so no migration; the test was added because Check 24 needs one that names the surface. 0 hosted holidays. |
   ```
   insert
   ```text
   | `idempotency_keys` | **AUDITED** | ADVERSARIAL | `SPEC-346-the-fe3-client-writes-are-carried-and-built` | DC-2 | `199_a_client_write_is_applied_once_test.sql` (38 assertions; TENANT, AUTH, STATE, INPUT, CONCURRENCY and BUSINESS declared) proves that `anon` and `authenticated` hold no read or write door on the table, a key is scoped to its own tenant and member, UPDATE and DELETE are refused on every door, a replayed key returns the first result and writes nothing, a key reused with another operation or request is refused (22023), and a forged mapping to another member's row is refused. Born with the table, in the contract that adds it. |
   ```

   g) replace the lines
   ```text
   | `lead_interactions` | AUDITED-OPEN | ADVERSARIAL | `session-2026-09-08-batch6-slice8-lead-interactions` | LI-1, LI-2 | LI-3 open by choice — the door enforces the RPC's authority and none of its derived state; `108_...` assertion 14 fails when that is repaired |
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) |
   ```
   with
   ```text
   | `lead_interactions` | AUDITED-OPEN | ADVERSARIAL | `session-2026-09-08-batch6-slice8-lead-interactions` | LI-1, LI-2, LEAD-7, DC-2 | LI-3 open by choice — the door enforces the RPC's authority and none of its derived state; `108_...` assertion 14 fails when that is repaired. CRM SPEC-346 (2026-11-30): LEAD-7 is fixed at this door too (`app.guard_lead_interaction_authority` through `app.require_lead_handler`), and `record_lead_interaction` takes an idempotency key (DC-2); Tests 199 and 200. |
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4, LEAD-7 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) CRM SPEC-346 (2026-11-30) closes LEAD-7: an unassigned lead has no handler, so only an ASSIGN_LEAD holder acts on it through the RPCs and the status guard; `200_an_unassigned_lead_has_no_handler_test.sql` pins it. |
   ```

   The resulting file's Git blob is c4bd865b0036b53dfa517b22b3709e27269adcbc.

31. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `is REACHED on the local test stack; DC-2 leaves the registry as completed and CONV-10 moves to its o`; if so record Already Applied when its Git blob is af70853cc7e2df12bea6014c52a215c62d971d0b, and otherwise stop and report. Otherwise make exactly these 5 edits (the dated SPEC-345 header with the older one kept as Previously, ENABLE-CLIENT-WRITES reached on the local stack, and the FE-3 recorded exception), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-29 (CRM SPEC-344, the FE-2 read journeys: `apps/web` adds customer search, Customer 360 and the lead inbox with the lead detail, reading contacts, consent, notes, leads, interactions and the `customer_timeline` and `lead_timeline` functions as the signed-in user, and the credit ceiling only through `customer_credit` when it says `may_view`; search, filters and paging are bounded GET forms, every Supabase call gives up after 10 s, and the server asks the Auth server so a revoked session is signed out. The Playwright suite adds the CRM journeys and hostile input, forged cookies, a revoked session and a foreign-origin server action against the real local stack. Everything runs on the local stack only: no client write, no migration, no hosting and no key. `ENABLE-CLIENT-WRITES` stays NOT REACHED until this change is released, OD-5 stays the owner's, and APP-1 stays open.)
   ```
   with
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: `apps/web` adds the first business writes, activating a membership, creating a lead and logging an interaction on a lead, with react-hook-form and zod, each sent with a fresh idempotency key; the database adds `idempotency_keys` and an optional last `p_idempotency_key` argument on `create_lead` and `record_lead_interaction` (DC-2), removes the credit ceiling columns from the `public.customers` grant (CUST-18) and makes the lead handler check refuse an unassigned lead to a member without ASSIGN_LEAD (LEAD-7). `ENABLE-CLIENT-WRITES` is REACHED on the local test stack; DC-2 leaves the registry as completed and CONV-10 moves to its own trigger. Everything runs on the local stack; the two migrations reach Primary only under the owner's exact Gate 2.)

   Previously: 2026-11-29 (CRM SPEC-344, the FE-2 read journeys: `apps/web` adds customer search, Customer 360 and the lead inbox with the lead detail, reading contacts, consent, notes, leads, interactions and the `customer_timeline` and `lead_timeline` functions as the signed-in user, and the credit ceiling only through `customer_credit` when it says `may_view`; search, filters and paging are bounded GET forms, every Supabase call gives up after 10 s, and the server asks the Auth server so a revoked session is signed out. The Playwright suite adds the CRM journeys and hostile input, forged cookies, a revoked session and a foreign-origin server action against the real local stack. Everything runs on the local stack only: no client write, no migration, no hosting and no key. `ENABLE-CLIENT-WRITES` stays NOT REACHED until this change is released, OD-5 stays the owner's, and APP-1 stays open.)
   ```

   b) replace the line
   ```text
   | `ENABLE-CLIENT-WRITES` | a client application first writes | frontend (FE-0, after `B6-EXIT`) | NOT REACHED |
   ```
   with
   ```text
   | `ENABLE-CLIENT-WRITES` | a client application first writes | frontend (FE-0, after `B6-EXIT`) | REACHED 2026-11-30 SPEC-346: the FE-3 client writes on the local test stack under the owner's approval of 2026-11-29, with DC-2 idempotency for `create_lead` and `record_lead_interaction` |
   ```

   c) replace the line
   ```text
   | CONV-10 | ACCEPTED RESIDUAL | engineering | `ENABLE-CLIENT-WRITES` | — | No client exposes the manual door, and it must not be exposed before the item is repaired |
   ```
   with
   ```text
   | CONV-10 | ACCEPTED RESIDUAL | engineering | `OWN-TRIGGER` | — | The register row reopens it before any employee surface exposes the manual door. The first client writes (SPEC-346) expose neither `app.record_offline_conversion` nor `offline_conversions`, so the boundary they reach is not this item's |
   ```

   d) replace the lines
   ```text
   | DC-6, DC-8, DC-9, DC-13, DC-14, DC-17, DC-18, DC-19, DC-20, DC-21, DC-23, DC-24, DC-25, DC-26, DC-29, B1, B2, B6, B7, B8 | FUTURE-ONLY | engineering | `OWN-TRIGGER` | evidence | Hardening, optional or evidence-gated. DC-9: the SLA is elapsed-time and reads no business hours today |
   | DC-2 | FUTURE-ONLY | engineering | `ENABLE-CLIENT-WRITES` | — | Write idempotency must exist before the first client application writes |
   ```
   with
   ```text
   | DC-6, DC-8, DC-9, DC-13, DC-14, DC-17, DC-18, DC-19, DC-20, DC-21, DC-23, DC-24, DC-25, DC-26, DC-29, B1, B2, B6, B7, B8 | FUTURE-ONLY | engineering | `OWN-TRIGGER` | evidence | Hardening, optional or evidence-gated. DC-9: the SLA is elapsed-time and reads no business hours today |
   ```

   e) immediately after the lines
   ```text
   **Recorded exception, 2026-11-29, CRM FE-2 read journeys.** After CRM SPEC-343 at `c0030aa`, the Batch 6 delegation builds FE-2 in the owner's AFK mode, as its own contract, under the owner's FE-1 approval of data reads on the local stack only and the delegation of the frontend to a complete local prototype. SPEC-344 adds customer search, Customer 360 and the lead inbox; authorization stays in row-level security and the read functions, and the interface only reflects it. Its tests run against the real local stack: an employee sees only the Sales department's leads and neither the credit ceiling nor a confidential note, a tenant-B user reaches no tenant-A record by list or by address, hostile search and filter values are bounded, forged and revoked sessions are refused, and axe finds no WCAG A/AA violation in Arabic and English at 390 px and on desktop. The sandbox found that `public.customers` grants the credit ceiling columns to every authenticated user (CRM-CREDIT-READ, carried by the FE-3 DC-2 migration contract) and that local sign-in has no throttle (CRM-AUTH-RATELIMIT, the owner's policy before hosting). It adds no client write, migration, hosting, spend or key. The owner approved `ENABLE-CLIENT-WRITES` for FE-3 on the local test stack only on 2026-11-29, effective once this change is released; it stays NOT REACHED here. OD-5 and hosting stay the owner's, APP-1 stays open, and Phase 8 transport keeps its own gates. The Original and release gates remain enforced.

   ```
   insert
   ```text
   **Recorded exception, 2026-11-29, CRM FE-3 client writes.** After CRM SPEC-344 at `f8fac95`, the Batch 6 delegation builds FE-3 in the owner's AFK mode, as its own contract, under the owner's approval of `ENABLE-CLIENT-WRITES` for FE-3 on the local test stack only, given on 2026-11-29 and effective once FE-2 was released. SPEC-346, the successor of the Cancelled SPEC-345 whose Write Scope left the database smoke at 78 public tables, adds the first client writes, membership activation, a new lead and a lead interaction, and DC-2 write idempotency for the two data writes before them; authorization stays in the database, and the interface only reflects it. Its tests run against the real local stack: a replayed key writes once, a key reused with another request is refused, overlapping sessions write once per key, a member writes nothing for another tenant or for a lead they do not handle, and axe finds no WCAG A/AA violation in Arabic and English at 390 px and on desktop. The sandbox found and fixed CUST-18 (the credit ceiling read from `public.customers`) and LEAD-7 (an unassigned lead open to every member). `ENABLE-CLIENT-WRITES` is REACHED: DC-2 is completed for the writes that exist, with the rule that a later mutating RPC takes a key in the contract that first exposes it, and CONV-10 waits on its own trigger. The two migrations reach Primary only under the owner's Gate 2 for the exact frozen Draft. It adds no hosting, spend or key; OD-5, CRM-AUTH-RATELIMIT and hosting stay the owner's, APP-1 stays open, and Phase 8 transport keeps its own gates. The Original and release gates remain enforced.

   ```

   The resulting file's Git blob is af70853cc7e2df12bea6014c52a215c62d971d0b.

32. Check whether `reports/future-backlog.md` contains `, so a write never pairs one tenant's member with another tenant. No production person exists yet, s`; if so record Already Applied when its Git blob is 91262125a71855aaf8184fc71ed091faf63059f0, and otherwise stop and report. Otherwise make exactly this one edit (the re-triaged FE-3 backlog rows), each matched once, and change nothing else:

   a) replace the lines
   ```text
   | An active-tenant claim for a person with several memberships (ADR-0011) | engineering | When multi-membership UX ships; `app.current_tenant_id` serves the single-membership case today | `ENABLE-CLIENT-WRITES` | Identity Lifecycle, below |
   | Frontend design tooling and dashboard contracts (the Impeccable skill pack; KPI, widget and dashboard-permission contracts) | engineering | The first application UI | `ENABLE-CLIENT-WRITES` | Nice to Have and Repository-Improvement Evaluation, below |
   | A blank chart-account code is a postable selector: once a tenant creates an account coded `''`, `app.create_journal_entry` posts a line with an empty `account_code` to it instead of refusing the line | engineering | The first client application that submits journal lines. Measured on 2026-10-13 and not repaired, because its consequence is bounded today: only the tenant's own step-up poster can create that account, and the money lands on a real, typed account (`SPEC-278`) | `ENABLE-CLIENT-WRITES` | The `chart_of_accounts` row of `reports/master/MASTER_SURFACE_DISPOSITION.md` |
   ```
   with
   ```text
   | An active-tenant claim for a person with several memberships (ADR-0011) | engineering | When multi-membership UX ships; `app.current_tenant_id` serves the single-membership case today. Re-triaged 2026-11-30 at `ENABLE-CLIENT-WRITES` (`SPEC-346`): the client writes and the activation choose no tenant, and a person with several active memberships resolves to one of them, with `app.current_user_id` bound to the same membership row as `app.current_tenant_id`, so a write never pairs one tenant's member with another tenant. No production person exists yet, so the claim is decided before the first production tenant | `FIRST-TENANT` | Identity Lifecycle, below |
   | Frontend design tooling and dashboard contracts (the Impeccable skill pack; KPI, widget and dashboard-permission contracts) | engineering | The first application UI. Re-triaged 2026-11-30 at `ENABLE-CLIENT-WRITES` (`SPEC-346`): ADR-0032 settled the component kit and the axe checks, and no screen yet is a dashboard or a KPI widget, so the skill pack and the dashboard contracts are decided with the first dashboard screen, and at the latest before staff use the CRM | `ENABLE-CRM` | Nice to Have and Repository-Improvement Evaluation, below |
   | A blank chart-account code is a postable selector: once a tenant creates an account coded `''`, `app.create_journal_entry` posts a line with an empty `account_code` to it instead of refusing the line | engineering | The first client application that submits journal lines. Measured on 2026-10-13 and not repaired, because its consequence is bounded today: only the tenant's own step-up poster can create that account, and the money lands on a real, typed account (`SPEC-278`). Re-triaged 2026-11-30 at `ENABLE-CLIENT-WRITES` (`SPEC-346`): the first client writes submit no journal line | `FIRST-JOURNAL-ENTRY` | The `chart_of_accounts` row of `reports/master/MASTER_SURFACE_DISPOSITION.md` |
   ```

   The resulting file's Git blob is 91262125a71855aaf8184fc71ed091faf63059f0.

33. Check whether `scripts/verify_database.sql` contains `-- 79 since 20261129100000 (DC-2, SPEC-346):`; if so record Already Applied when its Git blob is 77c8c4a6de008161948d350dc705d122477aa6fe, and otherwise stop and report. Otherwise make exactly these 2 edits (the DATABASE smoke at 79 public tables: CHECK 2 and the final notice, with the dated reason above CHECK 2), each matched once, and change nothing else:

   a) replace the line
   ```text
       if n <> 78 then raise exception 'CHECK 2 FAILED: expected 78 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 79 since 20261129100000 (DC-2, SPEC-346): `idempotency_keys` records a client write applied once per
       -- tenant, user and key.
       if n <> 79 then raise exception 'CHECK 2 FAILED: expected 79 public tables, found %', n; end if;
   ```

   b) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (78 tables, RLS + policies, resolver + read-scope model, 71/626 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (79 tables, RLS + policies, resolver + read-scope model, 71/626 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 77c8c4a6de008161948d350dc705d122477aa6fe.

34. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-346 pre-deploy verification.`; if so record Already Applied when its Git blob is 8c9420957cf90d364d1b7611a941259b857873a8, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 279, Platinum Primary verified separately at 277), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 277 migrations** (latest `20261122100000`), ledger `7d224a770526c87f171b9525b0817701`. full-function-surface hash `ca519b79e522cff13cd309456f618a14` (358 functions), structural-surface hash `0bb1e5b10e0bde5bd344f706366150ee` (3,204 objects). All ten surfaces match. Ledger read FROM Primary 2026-11-22. **80 client RPCs**. Suite **198 files / 3960 assertions**.
   ```
   with
   ```text
   Live state: SPEC-346 pre-deploy verification. **Repository and local stack at 279 migrations** (latest `20261129110000`), ledger `9b97b19dfda5f70ef846f12a4823f8bc`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 277 migrations** (latest `20261122100000`), with the two SPEC-346 migrations absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **80 client RPCs**. Suite **200 files / 4018 assertions**.
   ```

   The resulting file's Git blob is 8c9420957cf90d364d1b7611a941259b857873a8.

35. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 79 public tables, API generation and Git blob comparison with Step 28. Verify 279 migrations, latest `20261129110000`, fingerprint `9b97b19dfda5f70ef846f12a4823f8bc`, 200 files and 4018 assertions. Compare the catalog against the isolated evidence. Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 277 migrations, latest `20261122100000`, fingerprint `7d224a770526c87f171b9525b0817701`, both targets absent and certified Primary parity. Preserve scoped baseline row counts for `idempotency_keys`, `leads`, `lead_interactions` and `customers`, fresh lock evidence and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route. While these measurements agree, the manifest keeps the pre-deploy Live state of Step 34. Require the unchanged consistency guard to report only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal. The real implementation commit and DONE belong after the Primary readback, parity and record updates.

36. **Apply the two exact migrations once each, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the first write. Apply `20261129100000` and then `20261129110000`. Afterward verify the two expected ledger rows, the new table, functions, overloads and grants, `require_lead_handler`, the catalog fingerprints and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry, and the second migration is not applied after a failed first. A reversal requires a separately authorized corrective migration.

37. **Record verified closure and resolve RECOVER-1.** From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method, replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash` carrying the matched hashes and their counts, retain the suite count and regenerate discovery. No other payload file changes after Step 34. Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

38. **Verify and release through the native lifecycle.** Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence. Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`. Make no Founder Secondary write, `supabase config push`, deployment or key change. Set `Last Completed: **SPEC-346: The FE-3 client writes are carried and built.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The DC-2 and CUST-18 migration exists exactly. `check: blob supabase/migrations/20261129100000_a_client_write_is_applied_once.sql 92d5302e4f0b053b66685d63068a957ff75e10e7`
- [x] The LEAD-7 migration exists exactly. `check: blob supabase/migrations/20261129110000_an_unassigned_lead_has_no_handler.sql 48b1f093aa09042e23a807febce575a5a482c26a`
- [x] The DC-2 regression test exists exactly. `check: blob supabase/tests/199_a_client_write_is_applied_once_test.sql eb2655a44d27a72483e8a424864443b6e34f57a7`
- [x] The LEAD-7 regression test exists exactly. `check: blob supabase/tests/200_an_unassigned_lead_has_no_handler_test.sql e8a44e7d4284ac2fd5d53697967df89297ffc7bb`
- [x] Test 95 reads the credit ceiling through its door. `check: blob supabase/tests/95_customer_credit_threshold_test.sql 74156fce216b64f89da984a43e1035f4602be88c`
- [x] Test 111 reads the credit ceiling through its door. `check: blob supabase/tests/111_customer_surface_test.sql 44a05759c5eae139d1c741ea41a9add9248e1563`
- [x] Test 102 records the measured privilege surface. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 87a3675861c4a5cb6cdac3fc4d41da520bc2af39`
- [x] The database types exist exactly. `check: blob apps/web/src/lib/database.types.ts 7d72d485f0eadfc351b7dda963154b1975842440`
- [x] The form parsing exists exactly. `check: blob apps/web/src/lib/crm-forms.ts 0778fd9b884766c62d0d88b774295f7153f96db1`
- [x] The form parsing tests exist exactly. `check: blob apps/web/src/lib/crm-forms.test.ts b80e9abece096ec8c1654fa7020b866e2b5b1f62`
- [x] The CRM data-access module exists exactly. `check: blob apps/web/src/lib/crm.ts c148bec1827f52922139c6b1096ad08d28eff676`
- [x] The locale routing exists exactly. `check: blob apps/web/src/i18n/routing.ts abac6ec1ea4655f7943fc2dcd0bc2e96f2fe29bb`
- [x] The auth actions exist exactly. `check: blob apps/web/src/app/actions/auth.ts 4ed8bb4a005dde8e5c6c23a1d7117ec46a056880`
- [x] The CRM write actions exist exactly. `check: blob apps/web/src/app/actions/crm.ts dec142e33bef94d083f9fe0f4a593219a1106bc3`
- [x] The textarea component exists exactly. `check: blob apps/web/src/components/ui/textarea.tsx 5141de794cdc57aa317c8beba328a7284475d767`
- [x] The write forms exist exactly. `check: blob apps/web/src/components/crm/write-forms.tsx 4c2cafc3191ceb3c153d6e2fe9750d2991149ae5`
- [x] The workspace page exists exactly. `check: blob apps/web/src/app/[locale]/app/page.tsx 8c51fb982409173e070956208ceaa5cd1620e574`
- [x] The lead inbox page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 9171c9187a4d16370396848e41f8ebc459278f53`
- [x] The new-lead page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/new/page.tsx a92009a4343f3d2773ee12ea64a2e4477027f310`
- [x] The lead detail page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx 1e03b1ec533306e1b6e9b4f7b2fecaa84dd7537f`
- [x] The English messages exist exactly. `check: blob apps/web/messages/en.json 15734350c72843bbed16117c77c5770e8b1037b7`
- [x] The Arabic messages exist exactly. `check: blob apps/web/messages/ar.json c0eb9ce2490360e5663353e05413cabae89c2897`
- [x] The local fixture exists exactly. `check: blob apps/web/scripts/local-fixture.mjs cdff8a1d67bca08d2c62ff27652510c81b17b22b`
- [x] The local seed exists exactly. `check: blob apps/web/scripts/seed-local.mjs 783fed8cf31a71415f28808b298bb2675a8351ec`
- [x] The end-to-end support exists exactly. `check: blob apps/web/e2e/support.ts 15165c5082d0d272f32fbd18a4005345fb50c58d`
- [x] The adversarial end-to-end suite exists exactly. `check: blob apps/web/e2e/adversarial.spec.ts fe6ca23e6c3d719785cc30733e4174f82468f3db`
- [x] The writes end-to-end suite exists exactly. `check: blob apps/web/e2e/writes.spec.ts c56d90709ccb32c7e1b10d3ee57abd6e39b5b10e`
- [x] The generated API reports only the expected rows. `check: blob reports/master/MASTER_API_CONTRACT.md 67a1f6864c95f228fba6e16609e9bcfa6a097ded`
- [x] The gap register records DC-2, CUST-18 and LEAD-7. `check: blob reports/master/MASTER_GAP_REGISTER.md fe47bbceeb71aec66a08df7e2914d019b625759e`
- [x] The disposition covers 79 of 79. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md c4bd865b0036b53dfa517b22b3709e27269adcbc`
- [x] The plan records the dated header and the recorded exception. `check: blob reports/master/MASTER_EXECUTION_PLAN.md af70853cc7e2df12bea6014c52a215c62d971d0b`
- [x] The backlog is re-triaged. `check: blob reports/future-backlog.md 91262125a71855aaf8184fc71ed091faf63059f0`
- [x] The DATABASE smoke counts 79 public tables. `check: blob scripts/verify_database.sql 77c8c4a6de008161948d350dc705d122477aa6fe`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The root package manifest is unchanged. `check: same package.json @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The root lockfile is unchanged. `check: same package-lock.json @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @5a57356f26106e3173149b483c86f790a0a8fc8d`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **200 files / 4018 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; DC-2 is fixed and CUST-18 and LEAD-7 are closed per item with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest, Knip, build, 72 end-to-end runs with zero axe violations against the local stack) pass in the native Finish; nothing is deployed beyond the two approved migrations.

## Execution Log

None.


### 2026-11-30 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Gate 1: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 5a57356f26106e3173149b483c86f790a0a8fc8d and every source anchor matched there; Draft allocated as 9ce691e and approved as 5fa33a9 with APPROVAL_EVIDENCE: PASS.
- Step 1 Applied: `supabase/migrations/20261129100000_a_client_write_is_applied_once.sql` edited exactly as the step states; blob 92d5302e4f0b053b66685d63068a957ff75e10e7 (244 insertions, 0 deletions (created)).
- Step 2 Applied: `supabase/migrations/20261129110000_an_unassigned_lead_has_no_handler.sql` edited exactly as the step states; blob 48b1f093aa09042e23a807febce575a5a482c26a (303 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/199_a_client_write_is_applied_once_test.sql` edited exactly as the step states; blob eb2655a44d27a72483e8a424864443b6e34f57a7 (170 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/200_an_unassigned_lead_has_no_handler_test.sql` edited exactly as the step states; blob e8a44e7d4284ac2fd5d53697967df89297ffc7bb (186 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/95_customer_credit_threshold_test.sql` edited exactly as the step states; blob 74156fce216b64f89da984a43e1035f4602be88c (2 insertions, 1 deletions).
- Step 6 Applied: `supabase/tests/111_customer_surface_test.sql` edited exactly as the step states; blob 44a05759c5eae139d1c741ea41a9add9248e1563 (3 insertions, 2 deletions).
- Step 7 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 87a3675861c4a5cb6cdac3fc4d41da520bc2af39 (2 insertions, 2 deletions).
- Step 8 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 7d72d485f0eadfc351b7dda963154b1975842440 (28 insertions, 2 deletions).
- Step 9 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 0778fd9b884766c62d0d88b774295f7153f96db1 (127 insertions, 0 deletions (created)).
- Step 10 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob b80e9abece096ec8c1654fa7020b866e2b5b1f62 (134 insertions, 0 deletions (created)).
- Step 11 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob c148bec1827f52922139c6b1096ad08d28eff676 (59 insertions, 1 deletions).
- Step 12 Applied: `apps/web/src/i18n/routing.ts` edited exactly as the step states; blob abac6ec1ea4655f7943fc2dcd0bc2e96f2fe29bb (6 insertions, 0 deletions).
- Step 13 Applied: `apps/web/src/app/actions/auth.ts` edited exactly as the step states; blob 4ed8bb4a005dde8e5c6c23a1d7117ec46a056880 (1 insertions, 6 deletions).
- Step 14 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob dec142e33bef94d083f9fe0f4a593219a1106bc3 (82 insertions, 0 deletions (created)).
- Step 15 Applied: `apps/web/src/components/ui/textarea.tsx` edited exactly as the step states; blob 5141de794cdc57aa317c8beba328a7284475d767 (17 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 4c2cafc3191ceb3c153d6e2fe9750d2991149ae5 (179 insertions, 0 deletions (created)).
- Step 17 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob 8c51fb982409173e070956208ceaa5cd1620e574 (5 insertions, 1 deletions).
- Step 18 Applied: `apps/web/src/app/[locale]/app/leads/page.tsx` edited exactly as the step states; blob 9171c9187a4d16370396848e41f8ebc459278f53 (11 insertions, 3 deletions).
- Step 19 Applied: `apps/web/src/app/[locale]/app/leads/new/page.tsx` edited exactly as the step states; blob a92009a4343f3d2773ee12ea64a2e4477027f310 (49 insertions, 0 deletions (created)).
- Step 20 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob 1e03b1ec533306e1b6e9b4f7b2fecaa84dd7537f (7 insertions, 2 deletions).
- Step 21 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 15734350c72843bbed16117c77c5770e8b1037b7 (27 insertions, 2 deletions).
- Step 22 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob c0eb9ce2490360e5663353e05413cabae89c2897 (27 insertions, 2 deletions).
- Step 23 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob cdff8a1d67bca08d2c62ff27652510c81b17b22b (31 insertions, 9 deletions).
- Step 24 Applied: `apps/web/scripts/seed-local.mjs` edited exactly as the step states; blob 783fed8cf31a71415f28808b298bb2675a8351ec (4 insertions, 4 deletions).
- Step 25 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 15165c5082d0d272f32fbd18a4005345fb50c58d (38 insertions, 1 deletions).
- Step 26 Applied: `apps/web/e2e/adversarial.spec.ts` edited exactly as the step states; blob fe6ca23e6c3d719785cc30733e4174f82468f3db (13 insertions, 43 deletions).
- Step 27 Applied: `apps/web/e2e/writes.spec.ts` edited exactly as the step states; blob c56d90709ccb32c7e1b10d3ee57abd6e39b5b10e (292 insertions, 0 deletions (created)).
- Step 28 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 67a1f6864c95f228fba6e16609e9bcfa6a097ded (2 insertions, 2 deletions).
- Step 29 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob fe47bbceeb71aec66a08df7e2914d019b625759e (7 insertions, 2 deletions).
- Step 30 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob c4bd865b0036b53dfa517b22b3709e27269adcbc (10 insertions, 7 deletions).
- Step 31 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob af70853cc7e2df12bea6014c52a215c62d971d0b (7 insertions, 4 deletions).
- Step 32 Applied: `reports/future-backlog.md` edited exactly as the step states; blob 91262125a71855aaf8184fc71ed091faf63059f0 (3 insertions, 3 deletions).
- Step 33 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 77c8c4a6de008161948d350dc705d122477aa6fe (4 insertions, 2 deletions).
- Step 34 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (pre-deploy Live state, blob 8c9420957cf90d364d1b7611a941259b857873a8); Step 37 then replaced that Live state with the verified 279 state, committed blob 1465e873e8ea24e1c52c5f21f6569b2c323cda00 (1 insertions, 1 deletions against the baseline).
- Step 35 Applied: native DATABASE readiness passed (pgTAP 200 files / 4018 twice, HTTP 35/0, smoke ALL CHECKS at 79 public tables); local ledger 279 / 20261129110000 / 9b97b19dfda5f70ef846f12a4823f8bc; generated API blob 67a1f6864c95f228fba6e16609e9bcfa6a097ded equals Step 28; Primary read-only preflight 277 / 20261122100000 / 7d224a770526c87f171b9525b0817701, targets absent, scoped rows 0, no scoped locks; consistency guard reported only RECOVER-1.
- Step 36 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256, 20261129100000 then 20261129110000 applied once each to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 e32c476100ceb8accaa23a6da5a369b2 and bcc3e7fc786d15a2bee5fdd415e431e6; connector versions renamed by the guarded block); post-deploy ledger 279 / 20261129110000 / 9b97b19dfda5f70ef846f12a4823f8bc, the scoped facts and all ten ACL parity surfaces plus combined cce69f3b25d56d7b2e255b52f4e9d8a7 (3224) equal the local 279 state. Founder Secondary untouched.
- Step 37 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 279-entry ledger read from Primary (fingerprint 9b97b19dfda5f70ef846f12a4823f8bc), function surface 71fddeed6081988640400a577eb14a46 (362) and structural surface cce69f3b25d56d7b2e255b52f4e9d8a7 (3224), blob cb098d05e70d5a20c2206341828568b7cc24060d (12 insertions, 10 deletions); the manifest Live state carries the native fields; repository consistency CLEAN (RECOVER-1 resolved), parity evidence CLEAN, `test_primary_ledger_guard.ps1` 13 passed / 0 failed, `generate-ai-map.ps1 -Check` exit 0, `git diff --check` clean; the staged change names only Write Scope paths. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-11-30 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-346 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner words approving FE-3 client writes on the local test stack once FE-2 is released (owner-2026-11-29-fe3-writes-approved-adversarial-assessment.txt, SHA-256 80709C73724555176CF1B819F066897C8CA3D1DE5D25A0D913A47321B3A4F290), the owner words to complete the approved lifecycle and release FE-3 (owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 B0F517763BE3747DF62FB5CCC719A91FF1DFADCBF5BC9EF775A34C2CF81B5D41, Git blob decf725a817cb26428be93341f466d647aa92360, CRM baseline 5a57356 (the SPEC-345 Cancel commit, carried by Supersedes). Native isolated Approve a5b7189 passed with 23 source anchors, literal Steps matched (34 files, 0 mismatches), the product criterion checks on the rehearsal tree passed 45 of 45, and the isolated implement commit was refused only by RECOVER-1 for the two undeployed migrations (sandbox-implement-consistency.log SHA-256 53fb3673667f3a315ef56daba6dede2f56a176361ddd56c17639deba21899352). This record is Gate 1 only. The owner Gate 2 words for SPEC-345 bind Draft 359067CB only; Gate 2 for SPEC-346 is pending the owner's own words on this exact SHA-256, a fresh Primary read, readiness and recovery. Immediately before allocation the hash, the Draft blob decf725a817cb26428be93341f466d647aa92360, all 23 source anchors, the baseline HEAD 5a57356f26106e3173149b483c86f790a0a8fc8d against refreshed origin/main f8fac95cfe773cbfbee729e35f32153edc07e775 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 9ce691e. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (Claude main claude-opus-5-5, AFK Mode, DELEGATED Gate 1 and DELEGATED Gate 2); not an independent review (Codex skipped, D120). Current Git evidence: selected Draft B0F517763BE3747DF62FB5CCC719A91FF1DFADCBF5BC9EF775A34C2CF81B5D41, allocated blob decf725a817cb26428be93341f466d647aa92360, baseline 5a57356, implementation a52a50b carrying the 34 Write Scope paths with every literal blob equal to payload.json except the manifest, whose Live state Step 37 replaced with the post-deploy evidence (rig PostDeploy), plus reports/evidence/primary-ledger-evidence.json (rig ExtraScope); unchanged native evaluator scripts/check_agent_continuity.ps1, Migration CI and the other rig Same files; declared scope verified by the closure before this stage. Gate 2 (GATE2-SPEC-346-DELEGATED.md) applied 20261129100000 and 20261129110000 once each to Platinum Primary vrvtsxexkiiiivlkdxzp with transmitted MD5 equal to the file MD5; the post-deploy read (runtime/original-primary-postdeploy-read.log) matched the local 279 state on the ledger 9b97b19dfda5f70ef846f12a4823f8bc, the scoped facts and all ten ACL parity surfaces (combined cce69f3b25d56d7b2e255b52f4e9d8a7, 3224). Founder Secondary untouched. Deviation, repaired: the first implement commit 3233adc lacked the contract sync the native implement stage writes; it was added with the stage's own lifecycle functions and the unpushed commit amended through the normal hook (IMPLEMENT-SYNC-DECISION.md). The original root owns fresh receipt 1b354b98a7f73b8e0ea05d0ed5b673d55fcd56a25698703260bd9b41c043e959, finishHead a52a50ba9f5a6e6184de8387f08f8a82fc78c018, profiles DATABASE,REPOSITORY, from a native timed and watched Finish (attempt 1, local stack on ports 553xx via the CLI SUPABASE_* env tier) observed LOCAL_CERTIFY: READY and END exit=0 in 19.9 min, runner, watcher and host exits 0. It ran the DATABASE protocol (db reset, pgTAP twice, HTTP end to end, verify_database.sql, parity evidence), the REPOSITORY order (repository consistency, git diff --check), the recorded Primary evidence check, and every Additional Verification line (the five guard suites, npm ci, lint, type check, unit, Knip, env:local, build, and the Chromium end-to-end and adversarial tests including the client writes against the local stack). The checks its author did not write are the product's native Finish evaluator, the pgTAP suites, the repository consistency check and the Primary ledger guard. Native Complete, range and binder still own full receipt and criterion validation. No publication or hosted result asserted; Web CI and Migration CI on GitHub are proven only after the DELEGATED release.


Local original native verification and truthful Review complete. Preserve this root's receipt 1b354b98a7f73b8e0ea05d0ed5b673d55fcd56a25698703260bd9b41c043e959 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 5a57356f26106e3173149b483c86f790a0a8fc8d (the SPEC-345 Cancel commit, local main, three commits ahead of origin/main (allocate 4ff62e8, Approve 97deee5, Cancel 5a57356) f8fac95cfe773cbfbee729e35f32153edc07e775, where SPEC-344 is Complete and released).

Authority: DELEGATED under the owner's FE-3 approval and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft is the owner's own and is recorded separately before any Primary write; the owner's SPEC-345 Gate 2 words (Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-gate2-spec345-approved.txt`, SHA-256 BDE37E41FD00F935F85BF683F84D8A67933DC0A66FABA5FD23F394D3D88E8629) bind the SPEC-345 Draft SHA-256 359067CB… only and grant nothing here. The Cancel and this successor are recorded in Workbench `data/records/batch6/fe3/draft/DELEGATED-CANCEL.md`. This contract grants nothing beyond the following owner's words:

- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: complete and release FE-3 first without weakening any safeguard or gate, and continue without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-writes-approved-adversarial-assessment.txt`, SHA-256 80709C73724555176CF1B819F066897C8CA3D1DE5D25A0D913A47321B3A4F290: FE-3 client writes on the local stack only, with the adversarial assessment confined to local or disposable sandboxes.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Founder Secondary, production, hosting spend, paid services, production integrations, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe3/`: `PROTOTYPE.md` and the sandbox logs it names.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/95_customer_credit_threshold_test.sql` | `2c1102b7516fa4fd2ccaa983dee7fcfedfaa14e5` |
| `supabase/tests/111_customer_surface_test.sql` | `0c12350a6c230014f0c899e6c44216992df296d1` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `23a0ad92f2843fb0642cbdab21073e0436d96e8c` |
| `apps/web/src/lib/database.types.ts` | `4765d79f0496047555b0f164d8420e40944a8744` |
| `apps/web/src/lib/crm.ts` | `8a0b6039681883cadfdd845c772eedf929f4ce85` |
| `apps/web/src/i18n/routing.ts` | `069aefe24d2ab4b4ec1a609e560277a580ffda35` |
| `apps/web/src/app/actions/auth.ts` | `c76c4ec976b80fcb237504e20ff0e1ba7ebe03a2` |
| `apps/web/src/app/[locale]/app/page.tsx` | `c3fdef55d66469806285fdc89f7553214b0fa997` |
| `apps/web/src/app/[locale]/app/leads/page.tsx` | `ea23100aeba6b1dc983d80fcff9c7b6f1ba0e98c` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `974078db687a2067ffc98eb01011be168ce55ce7` |
| `apps/web/messages/en.json` | `ea0a746e76d3fa4028a599b6481dbd1ec19e0323` |
| `apps/web/messages/ar.json` | `de4073dae476f27e94d2365758026e1a407f826e` |
| `apps/web/scripts/local-fixture.mjs` | `5931ccdb44f207901c99405fb9f738777d3fd30b` |
| `apps/web/scripts/seed-local.mjs` | `a3ffb5511b46c079edbe7612425cad3990a154e4` |
| `apps/web/e2e/support.ts` | `8663fcbceeb95f5ccbff83304cfff4b3670ef8b5` |
| `apps/web/e2e/adversarial.spec.ts` | `674fa77e5f01e82eaa35b8daa0e86a6cebeffaa0` |
| `reports/master/MASTER_API_CONTRACT.md` | `62af74be28b058e41b6b6bcfbe43457f15acfd33` |
| `reports/master/MASTER_GAP_REGISTER.md` | `08b8da4c065a8a211ed2e13b6970108f952bc5c4` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `1c05b168f84579a789434d8c9cf8b6be092d2db0` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `098278b55b7c4cdff94c9f5009eb99fcf981c476` |
| `reports/future-backlog.md` | `e456a972649d0646e33dfe596a8a972c642d3344` |
| `scripts/verify_database.sql` | `1584d5e3e632ac6e9b7ba75be9775d724b3f556f` |
| `_ORVION_CANONICAL/manifest.md` | `7b6e7e48ae2c05443fe6b51aaf0b59150850d8e6` |
