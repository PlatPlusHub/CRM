# Change Request — SPEC-350

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Close the three database defects SPEC-347 recorded for the FE-4 workspace under the reserved number SPEC-348, in one forward migration, delegated under the owner's frontend delegation and applied to Platinum Primary only under the recorded Gate 2. `20261201100000_task_hands_keyed_writes_and_conversion_reads_are_bounded.sql` does three things. TASK-5: `app.guard_task_reassignment` ran before `UPDATE` only, so `create_task` accepted any assignee; it gains an `INSERT` branch and its trigger becomes `BEFORE INSERT OR UPDATE`, so a task born into the caller's own hands, or into an open department or branch assignment, is free, and a task born into anyone else's hands costs `ASSIGN_TASK`; the `UPDATE` branch is unchanged. DC-2 extended in the SPEC-346 shape: `idempotency_keys` accepts four more operation codes, `app.record_idempotency_key` maps each to the caller's own row, four invoker doors `app.create_task_once`, `app.create_customer_once`, `app.add_customer_note_once` and `app.record_customer_consent_once` are added, and the public `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent` gain `p_idempotency_key uuid default null` as their last parameter, so a double submit or a replayed request writes once. CONV-12: the `tenant_isolation` policy on `offline_conversions` is replaced by `scope_isolation`, the tenant and `VIEW_MARKETING_DASHBOARD` or `MANAGE_MARKETING_CAMPAIGN` (the 202607051400 pattern), so a member without a marketing permission reads no conversion. Every original function body, `add_customer_contact_method` and `offline_conversion_deliveries` are unchanged. pgTAP 201 is the regression test, pgTAP 134 moves to the new table door, the DATABASE smoke counts 22 `scope_isolation` policies, `apps/web` sends a fresh key per render from the task, customer, note and consent forms, the database types and the four master registers are regenerated or dated, and the end-to-end harness waits for hydration and caches each account's linked id. Nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

The FE-4 workspace (SPEC-347) let a member create tasks, customers, notes and consents, and its adversarial review found three rules the screens rely on but the database did not enforce: a member without `ASSIGN_TASK` could create a task straight into a colleague's hands (TASK-5), the four FE-4 writes had no idempotency key, so a doubled submit wrote twice (DC-2), and any member of the company could read every offline conversion, including value and click identifiers, without a marketing permission (CONV-12). pgTAP 201 was written first and failed at the baseline: 5 of the 7 assertions that ran failed and the run stopped at the first keyed call. The owner will test the CRM as soon as it is ready; these are closed at their root in the database before that test, in the existing trigger, door and policy shapes, with no new dependency (DEC-30, DEC-33 rule 3).

## Risks

`CREATE OR REPLACE FUNCTION`, the trigger recreate on `tasks`, the policy swap on `offline_conversions` and the `idempotency_keys` check change take short locks; Primary holds zero rows in `tasks`, `customers`, `offline_conversions` and `idempotency_keys`, and the `_once` doors and the `scope_isolation` policy are absent, so no business row is rewritten. The keyed parameter is optional and last, so every existing caller is unchanged. `lead_timeline` is an invoker function, so a member without a marketing permission no longer sees conversion events there; that is the intended CONV-12 bound, and the three `SECURITY DEFINER` readers owned by `postgres` are unchanged. The rollback path is a separately authorized corrective migration that restores the previous trigger, functions and policy. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29). A click on the MFA Start button before React hydrates leaves a blank page; it is a product follow-up owned by the UI redesign lane, triggered by its learn pass, and no test was bent for it.

## Supersedes / Depends On

Supersedes: none. Depends on SPEC-349 (Complete and released at 98885f160471824044bbab888860b8dbecc266b4), SPEC-347 (which recorded TASK-5, DC-2 for the FE-4 writes and CONV-12), SPEC-346 (the DC-2 table and doors), and the existing `guard_task_reassignment`, `record_idempotency_key`, `create_task`, `create_customer`, `add_customer_note`, `record_customer_consent` and `has_permission` definitions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-350-task-hands-keyed-writes-and-conversion-reads-are-bounded.md`
- `supabase/migrations/20261201100000_task_hands_keyed_writes_and_conversion_reads_are_bounded.sql`
- `supabase/tests/201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql`
- `supabase/tests/134_task_queue_authority_test.sql`
- `scripts/verify_database.sql`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/components/crm/task-list.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/customers/new/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/e2e/fixtures.ts`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/support.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `_ORVION_CANONICAL/manifest.md`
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

Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-347-the-fe4-workspace-is-built.md`: the three database obligations it names under SPEC-348.
- `changes/SPEC-346-the-fe3-client-writes-are-carried-and-built.md`: the DC-2 table, claim and `_once` door shape.
- `reports/master/MASTER_API_CONTRACT.md`: `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent`.
- `reports/master/MASTER_GAP_REGISTER.md`: DC-2, TASK-5 and CONV-12.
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

Pass 1 Design: Twenty-two literal steps, each file bound by its exact Git blob: the migration and its pgTAP file 201; pgTAP 134 moved to the TASK-5 table door, where its test 16 now proves the tenant wall with an `ASSIGN_TASK` holder; the DATABASE smoke `scripts/verify_database.sql` whose CHECK 5c counts 22 `scope_isolation` policies with `offline_conversions` among them; the regenerated database types with the four optional keys; the form parsing with its Vitest file; the data-access module, whose conversion read notes that RLS returns none without a marketing permission; the server actions, write forms, task list and the customer, new-customer and task pages, each render giving its form a fresh `crypto.randomUUID()` key after the dynamic reads; the three end-to-end support files; the regenerated API contract and the plan, gap register and disposition records, each with its older header kept and naming SPEC-350. The manifest carries the pre-deploy Live state until the Primary readback. The design was built and proven in the isolated sandbox clone `proto350` at 98885f160471824044bbab888860b8dbecc266b4 (Workbench `data/records/batch6/fe4/spec350/runtime/`).

Pass 2 Adversarial Review: Checking the assignee only in `apps/web` was rejected for TASK-5, because a direct RPC or REST insert would still put a task into another member's hands; the existing table trigger gains the `INSERT` branch, so every path pays `ASSIGN_TASK`. A new key table was rejected for DC-2: the four writers reuse the SPEC-346 `idempotency_keys` claim under its own lock, so a replay returns the first result and a reused key with another request is refused. Hiding conversions in the marketing screens alone was rejected for CONV-12, because a direct select still returned them; the tenant policy is replaced by the scoped one, as for every other marketing table. Changing the original function bodies was rejected: the keyed doors wrap them. In the end-to-end harness, raising timeouts or retrying was rejected (Workbench `runtime/E2E-TIMING-DECISION.md`): the failures were a click that landed before hydration and a linked id read again under load, fixed at their cause in `fixtures.ts` and `staff.ts`, with no test bent. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-01. At the baseline on the local stack at 279 migrations, pgTAP 201 failed: 5 of the 7 assertions that ran failed and the run stopped at the first keyed call (Workbench `runtime/red-before-201.log`); after the migration it passed 40 of 40 (`green-after-201.log`). In `proto350` at 98885f160471824044bbab888860b8dbecc266b4 with the 22-path payload, on the local stack: 280 migrations, latest `20261201100000`, ledger fingerprint `cf9420a11f521327a290015c10042c9a`; the full pgTAP run passed 201 files and 4058 assertions (`proto-pgtap-2.log`); the DATABASE smoke passed at 79 tables; Vitest passed 76 of 76; typecheck, lint, Knip, `env:local`, the production build and the types diff against the database exit 0; the end-to-end suite passed 120 of 120 with zero axe violations (`proto-web-e2e-5.log`); repository consistency reports only RECOVER-1 (`consistency-proto350-final.log`). Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-01: 279 migrations, latest `20261129110000`, the `_once` doors and the `scope_isolation` policy on `offline_conversions` absent, and zero rows in `tasks`, `customers`, `offline_conversions` and `idempotency_keys`; its recorded ledger fingerprint is `9b97b19dfda5f70ef846f12a4823f8bc`. Recheck live at the deployment boundary.

Selected Version: SPEC-350; selected: close the three database defects SPEC-347 recorded under SPEC-348 in one migration (TASK-5: a task created into another member's hands needs ASSIGN_TASK; DC-2 extended to create_task, create_customer, add_customer_note and record_customer_consent with an optional idempotency key; CONV-12: offline conversions are read only with a marketing permission), with its regression test, the adjusted task queue test, the apps/web forms and actions that send a fresh key per render, the regenerated types and master registers, proven on the local stack and applied to Platinum Primary only under the recorded Gate 2

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `guard_task_reassignment` with an `INSERT` branch, trigger `BEFORE INSERT OR UPDATE` | `create_task`, direct table inserts, pgTAP 134 | WRITE | pgTAP 201 proves a task born into another member's hands needs `ASSIGN_TASK` and own or open assignment is free; pgTAP 134 proves the tenant wall with an `ASSIGN_TASK` holder; the `UPDATE` branch is unchanged. |
| Four more operation codes in `idempotency_keys` and `record_idempotency_key`, four `_once` doors | The keyed public writers and the server actions | WRITE | pgTAP 201 proves one write per key, replay returns the first result, a reused key with another request is refused, and keys stay in their tenant. |
| Optional last `p_idempotency_key` on `create_task`, `create_customer`, `add_customer_note`, `record_customer_consent` | Existing callers without a key | VERIFY | The original bodies and grants are unchanged; the full pgTAP suite passes 201 files and 4058 assertions. |
| `offline_conversions` `tenant_isolation` replaced by `scope_isolation` | Marketing screens, `lead_timeline`, the three definer readers | WRITE | A member without a marketing permission reads no conversion; the definer readers owned by `postgres` are unchanged; the smoke counts 22 `scope_isolation` policies. |
| The forms, actions and pages sending a fresh key | RLS, grants and the product's functions | WRITE | Each action calls the function as the signed-in user with no service key; a key is made after the dynamic reads, so each render and each return after a write gets a new one. |
| End-to-end harness waits and cached linked id | `.github/workflows/web-ci.yml` | WRITE | 120 of 120 pass with zero axe violations; the workflow keeps its baseline blob. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | TASK-5 and CONV-12 registered and fixed, DC-2 extended to four writers, the affected disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 24 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 23 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 25 | Step 26 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 23 | Step 24 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 24 | Step 25 | Step 26 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants and `has_permission` checks, the existing `guard_task_reassignment` trigger, the SPEC-346 `idempotency_keys` claim and `_once` door shape, the `scope_isolation` policy pattern of 202607051400, and `.github/workflows/web-ci.yml`, which runs Vitest, Knip and the real-stack Playwright and axe suites.

Added Property: A task is born into another member's hands only by an `ASSIGN_TASK` holder; the task, customer, note and consent writes are applied once per idempotency key whatever the retries; an offline conversion is readable only with a marketing permission; and the suites fail any change that undoes one of these.

Causal Negative: At the baseline, pgTAP 201 fails: 5 of the 7 assertions that ran failed and the run stopped at the first keyed call (Workbench `data/records/batch6/fe4/spec350/runtime/red-before-201.log`), where this change refuses, writes once or reads nothing.

Positive Test Design: pgTAP 201 passes 40 of 40 and pgTAP 134 passes; Vitest passes 76 of 76; the Playwright suite passes 120 of 120 with zero axe violations in both locales at 390 px and on desktop, including a task, customer, note and consent written once.

Negative Test Design: pgTAP 201 requires a task created into another member's hands without `ASSIGN_TASK` refused with nothing written, a reused key with another request refused with nothing stored, and no conversion row read by a member without a marketing permission; pgTAP 134 requires another company's task invisible to an `ASSIGN_TASK` holder.

Non-Empty Population Obligation: The tests establish tenants, owners and members with and without `ASSIGN_TASK` and the marketing permissions, tasks, customers and offline conversions before testing refusals and valid writes.

Mutation Obligation: Removing the `INSERT` branch, a door's key claim, or the `scope_isolation` policy in a rolled-back transaction must turn a pgTAP 201 assertion red; the baseline reproduction must differ in exactly the recorded behaviors.

Post-Implementation Proof Obligation: A fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints; the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures; the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261201100000_task_hands_keyed_writes_and_conversion_reads_are_bounded.sql` contains `-- FE-4 database obligations: a task is created into someone else's hands only by an assigner, the t`; if so record Already Applied when its Git blob is fe404efbd8c09d4db6238bf5f8ac5b5fdb1d7782, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 migration: TASK-5 (guard_task_reassignment gains an INSERT branch), DC-2 extended to four writers through their _once doors and an optional idempotency key, and CONV-12 (offline_conversions read with a marketing permission)), and change nothing else:

   ```text
   -- FE-4 database obligations: a task is created into someone else's hands only by an assigner, the task and
   -- customer writes are applied once, and an offline conversion is read only by marketing.
   --
   -- FOUND / MEASURED (local stack at 98885f1, 279 migrations, the three defects SPEC-347 recorded):
   --   * TASK hands at entry: `app.guard_task_reassignment` runs BEFORE UPDATE only, so moving a task's
   --     hands (owner, department, branch; TASK-4) costs ASSIGN_TASK, but `app.create_task` and a direct
   --     INSERT accept any owner, department and branch in the tenant from any CREATE_TASK holder: an
   --     `employee` can create a task in another member's hands, or in another department's queue, which
   --     the same member could not do by moving an existing task. `app.create_task` is the only function
   --     that inserts into `public.tasks`.
   --   * DC-2: `public.create_task`, `public.create_customer`, `public.add_customer_note` and
   --     `public.record_customer_consent` carry no request identity, so a browser retry or double submit
   --     writes a second row. The four writers insert one row each, attributed by the
   --     `derive_created_by` trigger to `app.current_user_id()`.
   --   * Conversions: `public.offline_conversions` has one policy, `tenant_isolation`, so every member of
   --     the tenant reads every conversion, including the `customer_email` and `customer_phone` snapshots.
   --     Its writes already cost MANAGE_MARKETING_CAMPAIGN (`app.guard_write_capability`). Its readers are
   --     `app.lead_timeline` (invoker) and three SECURITY DEFINER functions owned by `postgres`
   --     (BYPASSRLS), which this policy does not reach. VIEW_MARKETING_DASHBOARD and
   --     MANAGE_MARKETING_CAMPAIGN are held by the system roles ceo and owner.
   --
   -- THE SHAPE.
   --   (a) `app.guard_task_reassignment` gains an INSERT branch and its trigger fires BEFORE INSERT OR
   --       UPDATE. At entry the hands are the caller's own when the owner is the caller and the
   --       department and branch are one of the caller's open assignments (what `app.create_task`
   --       defaults to); any other hands cost ASSIGN_TASK, exactly as moving them does. The UPDATE branch
   --       is unchanged.
   --   (b) DC-2 is extended to the four writes with the SPEC-346 shape: `idempotency_keys` accepts the four
   --       operation codes, `app.record_idempotency_key` maps each to the caller's own row (created_by),
   --       four invoker functions `app.*_once` wrap the unchanged originals, and each public wrapper keeps
   --       its name and gains `p_idempotency_key uuid default null` as the last argument.
   --   (c) `tenant_isolation` on `offline_conversions` is replaced by `scope_isolation`, the read-scope
   --       pattern of 202607051400: the tenant, and VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN.
   --
   -- DERIVED: a keyed replay returns the first row and writes nothing more; a null key is the old
   -- behaviour. `app.lead_timeline` no longer shows conversion events to a member without a marketing
   -- charge, which is the intended read boundary (the event carries the snapshots' row).
   --
   -- NOT CHANGED: every original function body; `public.add_customer_contact_method` (it has no
   -- attribution column, and a replay is already refused by its duplicate check and the unique index
   -- `customer_contact_methods_unique_value_idx`); `public.offline_conversion_deliveries` (no personal
   -- data); every other grant, policy, trigger and permission charge.

   -- (a) TASK hands at entry.
   create or replace function app.guard_task_reassignment()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   begin
       -- Platform/system paths (canon 35 principle 6). This is authorization, so the exemption is the
       -- same one every other capability guard here takes.
       if (select auth.uid()) is null then
           return new;
       end if;

       -- At entry, the caller's own hands are the caller as owner in one of the caller's open
       -- assignments, which is what `app.create_task` defaults to. Any other hands are a hand-over at
       -- birth and cost ASSIGN_TASK, as moving the hands later does.
       if tg_op = 'INSERT' then
           if new.owner_user_id is distinct from (select app.current_user_id())
              or not exists (select 1 from public.user_branch_assignments uba
                             where uba.tenant_id = new.tenant_id
                               and uba.user_id = new.owner_user_id
                               and uba.branch_id = new.owner_branch_id
                               and uba.department_id = new.owner_department_id
                               and uba.ends_at is null) then
               perform app.authorize('ASSIGN_TASK');
           end if;
           return new;
       end if;

       -- Only a change of hands costs ASSIGN_TASK. Completing, re-prioritising or editing a task the
       -- caller already owns stays under CREATE_TASK, which is what `employee` legitimately holds.
       -- TASK-4: the hands are the owner, its department and its branch, which is exactly the set
       -- `app.assign_task` moves and the queue `scope_isolation` supervises by.
       if (new.owner_user_id, new.owner_department_id, new.owner_branch_id)
          is distinct from (old.owner_user_id, old.owner_department_id, old.owner_branch_id) then
           perform app.authorize('ASSIGN_TASK');
       end if;

       return new;
   end
   $function$;

   drop trigger tasks_guard_reassignment on public.tasks;
   create trigger tasks_guard_reassignment
       before insert or update on public.tasks
       for each row execute function app.guard_task_reassignment();

   -- (b) DC-2 for the task and customer writes.
   alter table public.idempotency_keys drop constraint idempotency_keys_operation_code_check;
   alter table public.idempotency_keys add constraint idempotency_keys_operation_code_check
       check (operation_code in ('create_lead', 'record_lead_interaction', 'create_task', 'create_customer',
                                 'add_customer_note', 'record_customer_consent'));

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
       elsif p_operation_code = 'create_task' then
           if not exists (select 1 from public.tasks t
                           where t.id = p_result_id and t.tenant_id = v_tenant and t.created_by = v_user) then
               raise exception 'idempotency result is not a task you created' using errcode = '22023';
           end if;
       elsif p_operation_code = 'create_customer' then
           if not exists (select 1 from public.customers c
                           where c.id = p_result_id and c.tenant_id = v_tenant and c.created_by = v_user) then
               raise exception 'idempotency result is not a customer you created' using errcode = '22023';
           end if;
       elsif p_operation_code = 'add_customer_note' then
           if not exists (select 1 from public.customer_notes n
                           where n.id = p_result_id and n.tenant_id = v_tenant and n.created_by = v_user) then
               raise exception 'idempotency result is not a note you added' using errcode = '22023';
           end if;
       elsif p_operation_code = 'record_customer_consent' then
           if not exists (select 1 from public.customer_consents c
                           where c.id = p_result_id and c.tenant_id = v_tenant and c.created_by = v_user) then
               raise exception 'idempotency result is not a consent you recorded' using errcode = '22023';
           end if;
       else
           raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
       end if;
       insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
       values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
   end;
   $function$;

   create or replace function app.create_task_once(
       p_title text, p_task_type_code text, p_owner_user_id uuid default null, p_owner_department_id uuid default null,
       p_owner_branch_id uuid default null, p_priority_code text default 'normal', p_description text default null,
       p_due_at timestamptz default null, p_related_entity_type text default null, p_related_entity_id uuid default null,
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
           return app.create_task(p_title => p_title, p_task_type_code => p_task_type_code,
               p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id,
               p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code,
               p_description => p_description, p_due_at => p_due_at,
               p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_title, p_task_type_code, p_owner_user_id, p_owner_department_id, p_owner_branch_id, p_priority_code,
           p_description, p_due_at, p_related_entity_type, p_related_entity_id)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('create_task', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.create_task(p_title => p_title, p_task_type_code => p_task_type_code,
           p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id,
           p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code,
           p_description => p_description, p_due_at => p_due_at,
           p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id);
       perform app.record_idempotency_key('create_task', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   create or replace function app.create_customer_once(
       p_customer_type_code text, p_full_name text, p_first_name text default null, p_family_name text default null,
       p_company_name text default null, p_primary_phone text default null, p_primary_email text default null,
       p_whatsapp text default null, p_preferred_language_code text default null,
       p_preferred_contact_method_code text default null, p_marketing_opt_in boolean default false,
       p_branch_id uuid default null, p_allow_duplicate boolean default false,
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
           return app.create_customer(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name,
               p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name,
               p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp,
               p_preferred_language_code => p_preferred_language_code,
               p_preferred_contact_method_code => p_preferred_contact_method_code,
               p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id,
               p_allow_duplicate => p_allow_duplicate);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_customer_type_code, p_full_name, p_first_name, p_family_name, p_company_name, p_primary_phone,
           p_primary_email, p_whatsapp, p_preferred_language_code, p_preferred_contact_method_code,
           p_marketing_opt_in, p_branch_id, p_allow_duplicate)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('create_customer', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.create_customer(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name,
           p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name,
           p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp,
           p_preferred_language_code => p_preferred_language_code,
           p_preferred_contact_method_code => p_preferred_contact_method_code,
           p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id,
           p_allow_duplicate => p_allow_duplicate);
       perform app.record_idempotency_key('create_customer', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   create or replace function app.add_customer_note_once(
       p_customer_id uuid, p_note_text text, p_is_pinned boolean default false, p_is_confidential boolean default false,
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
           return app.add_customer_note(p_customer_id => p_customer_id, p_note_text => p_note_text,
               p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_customer_id, p_note_text, p_is_pinned, p_is_confidential)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('add_customer_note', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.add_customer_note(p_customer_id => p_customer_id, p_note_text => p_note_text,
           p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential);
       perform app.record_idempotency_key('add_customer_note', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   create or replace function app.record_customer_consent_once(
       p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text,
       p_evidence text default null, p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is null then
           return app.record_customer_consent(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code,
               p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code,
               p_evidence => p_evidence);
       end if;
       v_digest := encode(sha256(convert_to(jsonb_build_array(
           p_customer_id, p_purpose_code, p_consent_status_code, p_channel_code, p_evidence)::text, 'UTF8')), 'hex');
       v_result := app.claim_idempotency_key('record_customer_consent', p_idempotency_key, v_digest);
       if v_result is not null then
           return v_result;
       end if;
       v_result := app.record_customer_consent(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code,
           p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code,
           p_evidence => p_evidence);
       perform app.record_idempotency_key('record_customer_consent', p_idempotency_key, v_digest, v_result);
       return v_result;
   end;
   $function$;

   revoke execute on function app.create_task_once(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) from public;
   revoke execute on function app.create_customer_once(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) from public;
   revoke execute on function app.add_customer_note_once(uuid, text, boolean, boolean, uuid) from public;
   revoke execute on function app.record_customer_consent_once(uuid, text, text, text, text, uuid) from public;
   grant execute on function app.create_task_once(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) to authenticated;
   grant execute on function app.create_customer_once(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) to authenticated;
   grant execute on function app.add_customer_note_once(uuid, text, boolean, boolean, uuid) to authenticated;
   grant execute on function app.record_customer_consent_once(uuid, text, text, text, text, uuid) to authenticated;

   drop function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid);
   drop function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean);
   drop function public.add_customer_note(uuid, text, boolean, boolean);
   drop function public.record_customer_consent(uuid, text, text, text, text);

   create function public.create_task(
       p_title text, p_task_type_code text, p_owner_user_id uuid default null, p_owner_department_id uuid default null,
       p_owner_branch_id uuid default null, p_priority_code text default 'normal', p_description text default null,
       p_due_at timestamptz default null, p_related_entity_type text default null, p_related_entity_id uuid default null,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.create_task_once(p_title => p_title, p_task_type_code => p_task_type_code, p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id, p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code, p_description => p_description, p_due_at => p_due_at, p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id, p_idempotency_key => p_idempotency_key); $function$;

   create function public.create_customer(
       p_customer_type_code text, p_full_name text, p_first_name text default null, p_family_name text default null,
       p_company_name text default null, p_primary_phone text default null, p_primary_email text default null,
       p_whatsapp text default null, p_preferred_language_code text default null,
       p_preferred_contact_method_code text default null, p_marketing_opt_in boolean default false,
       p_branch_id uuid default null, p_allow_duplicate boolean default false,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.create_customer_once(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name, p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name, p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp, p_preferred_language_code => p_preferred_language_code, p_preferred_contact_method_code => p_preferred_contact_method_code, p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id, p_allow_duplicate => p_allow_duplicate, p_idempotency_key => p_idempotency_key); $function$;

   create function public.add_customer_note(
       p_customer_id uuid, p_note_text text, p_is_pinned boolean default false, p_is_confidential boolean default false,
       p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.add_customer_note_once(p_customer_id => p_customer_id, p_note_text => p_note_text, p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential, p_idempotency_key => p_idempotency_key); $function$;

   create function public.record_customer_consent(
       p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text,
       p_evidence text default null, p_idempotency_key uuid default null)
    RETURNS uuid
    LANGUAGE sql
    SET search_path TO ''
   AS $function$ select app.record_customer_consent_once(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code, p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code, p_evidence => p_evidence, p_idempotency_key => p_idempotency_key); $function$;

   revoke execute on function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) from public, anon, authenticated;
   revoke execute on function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) from public, anon, authenticated;
   revoke execute on function public.add_customer_note(uuid, text, boolean, boolean, uuid) from public, anon, authenticated;
   revoke execute on function public.record_customer_consent(uuid, text, text, text, text, uuid) from public, anon, authenticated;
   grant execute on function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) to authenticated;
   grant execute on function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) to authenticated;
   grant execute on function public.add_customer_note(uuid, text, boolean, boolean, uuid) to authenticated;
   grant execute on function public.record_customer_consent(uuid, text, text, text, text, uuid) to authenticated;

   -- (c) An offline conversion is read and written only under a marketing charge.
   drop policy tenant_isolation on public.offline_conversions;
   create policy scope_isolation on public.offline_conversions
       for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and ((select app.has_permission('VIEW_MARKETING_DASHBOARD'))
                   or (select app.has_permission('MANAGE_MARKETING_CAMPAIGN'))))
       with check (tenant_id = (select app.current_tenant_id())
                   and ((select app.has_permission('VIEW_MARKETING_DASHBOARD'))
                        or (select app.has_permission('MANAGE_MARKETING_CAMPAIGN'))));
   ```

   The resulting file's Git blob is fe404efbd8c09d4db6238bf5f8ac5b5fdb1d7782.

2. Check whether `supabase/tests/201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` contains `-- pgTAP: a task is born into someone else's hands only by an assigner, the task and customer writes`; if so record Already Applied when its Git blob is a1230c1a36f77b91c975380dde428776adb27149, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the TASK-5, DC-2 and CONV-12 regression test), and change nothing else:

   ```text
   -- pgTAP: a task is born into someone else's hands only by an assigner, the task and customer writes are applied once,
   -- and an offline conversion is read only under a marketing charge (SPEC-347's three database obligations).
   -- ATTACK-CLASSES: TENANT AUTH STATE INPUT BUSINESS
   -- TASK-5 (TASK-4 at entry): a CREATE_TASK holder without ASSIGN_TASK creates a task only in its own hands (itself as owner, in
   --   one of its open assignments); another owner, another department or a closed assignment is refused (42501); an
   --   ASSIGN_TASK holder may create into any member's hands; the guard fires on INSERT and on UPDATE.
   -- DC-2: keyed create_task, create_customer, add_customer_note and record_customer_consent replayed with the same key and
   --   request return the first row and write nothing more; the same key with another request is refused (22023); a
   --   mapping cannot be forged onto another member's row; a null key is the old behaviour.
   -- CONV-12, conversions: a member without VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN reads no offline conversion and
   --   none of its snapshots; a marketing holder reads them; another tenant never does.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(40);
   create function pg_temp.e(p_call text) returns text language plpgsql as $t$
   declare v text;
   begin
     begin
       execute p_call;
       raise exception using errcode = 'OK201', message = 'SUCCESS';
     exception when others then v := sqlstate || '|' || sqlerrm;
     end;
     return v;
   end $t$;
   create function pg_temp.as_user(p_sub text) returns void language sql as $a$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
   $a$;

   insert into auth.users (id, email, email_confirmed_at) values
     ('c2010000-0000-0000-0000-0000000000b1','owner-a@spec350.test',now()),
     ('c2010000-0000-0000-0000-0000000000b2','emp-a@spec350.test',now()),
     ('c2010000-0000-0000-0000-0000000000b3','owner-b@spec350.test',now()),
     ('c2010000-0000-0000-0000-0000000000b4','emp-a2@spec350.test',now());
   insert into public.tenants (id, name, slug, status) values
     ('c2010000-0000-0000-0000-00000000000a','Spec350 A','spec350-a','active'),
     ('c2010000-0000-0000-0000-00000000000b','Spec350 B','spec350-b','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp,
     unnest(array['c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-00000000000b'::uuid]) t
   where sp.plan_code='enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-00000000000a','HQ A','spec350-hq-a'),
     ('c2010000-0000-0000-0000-0000000000e2','c2010000-0000-0000-0000-00000000000b','HQ B','spec350-hq-b');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2010000-0000-0000-0000-0000000000f1','c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-0000000000e1','sales','Sales A'),
     ('c2010000-0000-0000-0000-0000000000f3','c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-0000000000e1','sales','Sales A2'),
     ('c2010000-0000-0000-0000-0000000000f2','c2010000-0000-0000-0000-00000000000b','c2010000-0000-0000-0000-0000000000e2','sales','Sales B');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2010000-0000-0000-0000-000000000021','c2010000-0000-0000-0000-00000000000a','Owner A','owner-a@spec350.test',true,'c2010000-0000-0000-0000-0000000000b1'),
     ('c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-00000000000a','Emp A','emp-a@spec350.test',true,'c2010000-0000-0000-0000-0000000000b2'),
     ('c2010000-0000-0000-0000-000000000023','c2010000-0000-0000-0000-00000000000b','Owner B','owner-b@spec350.test',true,'c2010000-0000-0000-0000-0000000000b3'),
     ('c2010000-0000-0000-0000-000000000024','c2010000-0000-0000-0000-00000000000a','Emp A2','emp-a2@spec350.test',true,'c2010000-0000-0000-0000-0000000000b4');
   -- Emp A is open in Sales A and was once in Sales A2 (closed); Emp A2 is open in Sales A2.
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at) values
     ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000021','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f1',true, now() - interval '30 days', null),
     ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f1',true, now() - interval '30 days', null),
     ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000022','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f3',false, now() - interval '30 days', now() - interval '10 days'),
     ('c2010000-0000-0000-0000-00000000000a','c2010000-0000-0000-0000-000000000024','c2010000-0000-0000-0000-0000000000e1','c2010000-0000-0000-0000-0000000000f3',true, now() - interval '30 days', null),
     ('c2010000-0000-0000-0000-00000000000b','c2010000-0000-0000-0000-000000000023','c2010000-0000-0000-0000-0000000000e2','c2010000-0000-0000-0000-0000000000f2',true, now() - interval '30 days', null);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.t, v.u, r.id, 'tenant'
   from (values ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000021'::uuid,'owner'),
                ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000022'::uuid,'employee'),
                ('c2010000-0000-0000-0000-00000000000a'::uuid,'c2010000-0000-0000-0000-000000000024'::uuid,'employee'),
                ('c2010000-0000-0000-0000-00000000000b'::uuid,'c2010000-0000-0000-0000-000000000023'::uuid,'owner')) v(t,u,c)
   join public.roles r on r.code=v.c;
   -- One conversion in tenant A carrying both snapshots, written on the platform path.
   insert into public.offline_conversions (id, tenant_id, conversion_event_type_code, customer_email, customer_phone)
   values ('c2010000-0000-0000-0000-0000000000c1','c2010000-0000-0000-0000-00000000000a','qualified_lead','buyer@spec350.test','+201000350001');

   select ok(exists (select 1 from information_schema.triggers where event_object_table='tasks' and trigger_name='tasks_guard_reassignment' and event_manipulation='INSERT')
         and exists (select 1 from information_schema.triggers where event_object_table='tasks' and trigger_name='tasks_guard_reassignment' and event_manipulation='UPDATE'),
     'TASK-5: the hands guard fires on INSERT and on UPDATE');

   -- Emp A (CREATE_TASK, no ASSIGN_TASK): only its own hands.
   select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b2');
   set local role authenticated;
   select is(pg_temp.e($$select public.create_task('Spec350 mine', 'follow_up')$$), 'OK201|SUCCESS',
     'TASK-5: an employee creates a task in its own default hands');
   select is(pg_temp.e($$select public.create_task('Spec350 mine explicit', 'follow_up', 'c2010000-0000-0000-0000-000000000022',
     'c2010000-0000-0000-0000-0000000000f1', 'c2010000-0000-0000-0000-0000000000e1')$$), 'OK201|SUCCESS',
     'TASK-5: an employee names its own open assignment explicitly');
   select is(pg_temp.e($$select public.create_task('Spec350 for owner', 'follow_up', 'c2010000-0000-0000-0000-000000000021')$$),
     '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot create a task in another member''s hands');
   select is(pg_temp.e($$select public.create_task('Spec350 other dept', 'follow_up', 'c2010000-0000-0000-0000-000000000022',
     'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$),
     '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot put its own task in a department it has left');
   select is(pg_temp.e($$select public.create_task('Spec350 for peer', 'follow_up', 'c2010000-0000-0000-0000-000000000024',
     'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$),
     '42501|permission denied: ASSIGN_TASK', 'TASK-5: an employee cannot hand a task to a peer at birth, even in the peer''s own queue');
   select is(pg_temp.e($$select public.create_task('Spec350 for owner', 'follow_up', 'c2010000-0000-0000-0000-000000000021',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a9')$$),
     '42501|permission denied: ASSIGN_TASK', 'TASK-5: a keyed call still runs the hands guard');

   -- Emp A: DC-2 on the four writes.
   select set_config('l.t1', public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text, true);
   select is(public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text,
     current_setting('l.t1'), 'DC-2: a create_task replay returns the first task');
   select is(pg_temp.e($$select public.create_task('Spec350 keyed changed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')$$),
     '22023|idempotency key reused with a different request', 'DC-2: the same task key with another request is refused');
   select set_config('l.c1', public.create_customer('person', 'Spec350 Buyer', p_primary_phone => '+201000350002',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')::text, true);
   select is(public.create_customer('person', 'Spec350 Buyer', p_primary_phone => '+201000350002',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')::text, current_setting('l.c1'),
     'DC-2: a create_customer replay returns the first customer, not a duplicate-phone refusal');
   select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Other', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a2')$$),
     '22023|idempotency key reused with a different request', 'DC-2: the same customer key with another request is refused');
   select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Twin', p_primary_phone => '+201000350002',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a8')$$),
     '23505|duplicate primary phone for customer ' || current_setting('l.c1') || '; pass p_allow_duplicate to override',
     'DC-2: a keyed call with a new key still runs the duplicate check of the original');
   select set_config('l.n1', public.add_customer_note(current_setting('l.c1')::uuid, 'Spec350 note',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')::text, true);
   select is(public.add_customer_note(current_setting('l.c1')::uuid, 'Spec350 note',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')::text, current_setting('l.n1'),
     'DC-2: an add_customer_note replay returns the first note');
   select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 note changed', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a3')$$,
     current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: the same note key with another request is refused');
   select set_config('l.k1', public.record_customer_consent(current_setting('l.c1')::uuid, 'ad_user_data', 'granted', 'email', 'Spec350 reply',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')::text, true);
   select is(public.record_customer_consent(current_setting('l.c1')::uuid, 'ad_user_data', 'granted', 'email', 'Spec350 reply',
     p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')::text, current_setting('l.k1'),
     'DC-2: a record_customer_consent replay returns the first consent');
   select is(pg_temp.e(format($$select public.record_customer_consent(%L, 'ad_user_data', 'denied', 'email', 'Spec350 reply', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a4')$$,
     current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: the same consent key with another request is refused');
   select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 note', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')$$,
     current_setting('l.c1'))), '22023|idempotency key reused with a different request', 'DC-2: a task key reused for a note is refused');
   select set_config('l.t2', public.create_task('Spec350 unkeyed', 'follow_up')::text, true);
   select isnt(public.create_task('Spec350 unkeyed', 'follow_up')::text, current_setting('l.t2'), 'DC-2: a null key is the old behaviour, a second task');

   -- Emp A: conversions are not its to read.
   select is((select count(*)::int from public.offline_conversions), 0, 'Conversions: an employee reads no conversion');
   select is((select count(*)::int from public.offline_conversions where customer_email is not null or customer_phone is not null), 0,
     'Conversions: an employee reads no email or phone snapshot');

   -- Owner A (ASSIGN_TASK, marketing): may hand at birth, may read conversions, and cannot forge onto Emp A's rows.
   select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b1');
   select set_config('l.t3', public.create_task('Spec350 for emp', 'follow_up', 'c2010000-0000-0000-0000-000000000022')::text, true);
   select isnt(current_setting('l.t3'), '', 'TASK-5: an ASSIGN_TASK holder creates a task in another member''s hands');
   select is(pg_temp.e($$select public.create_task('Spec350 for peer', 'follow_up', 'c2010000-0000-0000-0000-000000000024',
     'c2010000-0000-0000-0000-0000000000f3', 'c2010000-0000-0000-0000-0000000000e1')$$), 'OK201|SUCCESS',
     'TASK-5: an ASSIGN_TASK holder creates into another department''s queue');
   select isnt(public.create_task('Spec350 keyed', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002a1')::text,
     current_setting('l.t1'), 'DC-2: another member using the same task key gets its own task');
   select throws_ok(format($$select app.record_idempotency_key('create_task', 'c2010000-0000-0000-0000-0000000002b1', repeat('a', 64), %L)$$,
     current_setting('l.t1')), '22023', 'idempotency result is not a task you created', 'DC-2: a key cannot be forged onto another member''s task');
   select throws_ok(format($$select app.record_idempotency_key('create_customer', 'c2010000-0000-0000-0000-0000000002b2', repeat('a', 64), %L)$$,
     current_setting('l.c1')), '22023', 'idempotency result is not a customer you created', 'DC-2: a key cannot be forged onto another member''s customer');
   select throws_ok(format($$select app.record_idempotency_key('add_customer_note', 'c2010000-0000-0000-0000-0000000002b3', repeat('a', 64), %L)$$,
     current_setting('l.n1')), '22023', 'idempotency result is not a note you added', 'DC-2: a key cannot be forged onto another member''s note');
   select throws_ok(format($$select app.record_idempotency_key('record_customer_consent', 'c2010000-0000-0000-0000-0000000002b4', repeat('a', 64), %L)$$,
     current_setting('l.k1')), '22023', 'idempotency result is not a consent you recorded', 'DC-2: a key cannot be forged onto another member''s consent');
   select is((select customer_phone from public.offline_conversions where id='c2010000-0000-0000-0000-0000000000c1'), '+201000350001',
     'Conversions: a marketing holder reads the conversion and its snapshot');

   -- Owner B, another tenant with every marketing charge, reads nothing of tenant A.
   select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b3');
   select is((select count(*)::int from public.offline_conversions where tenant_id='c2010000-0000-0000-0000-00000000000a'), 0,
     'Conversions: another tenant reads none of this tenant''s conversions');

   -- A caller with no active tenant is refused by every keyed write before anything is written.
   select pg_temp.as_user('c2010000-0000-0000-0000-0000000000ff');
   select is(pg_temp.e($$select public.create_task('Spec350 orphan', 'follow_up', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c1')$$),
     'P0001|no active tenant for caller', 'DC-2: a keyed create_task refuses a caller with no active tenant');
   select is(pg_temp.e($$select public.create_customer('person', 'Spec350 Orphan', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c2')$$),
     'P0001|no active tenant for caller', 'DC-2: a keyed create_customer refuses a caller with no active tenant');
   select is(pg_temp.e(format($$select public.add_customer_note(%L, 'Spec350 orphan', p_idempotency_key => 'c2010000-0000-0000-0000-0000000002c3')$$,
     current_setting('l.c1'))), 'P0001|no active tenant for caller', 'DC-2: a keyed add_customer_note refuses a caller with no active tenant');

   -- Emp A cannot write a conversion either (the write charge stands behind the read boundary).
   select pg_temp.as_user('c2010000-0000-0000-0000-0000000000b2');
   select matches(pg_temp.e($$insert into public.offline_conversions (tenant_id, conversion_event_type_code)
     values ('c2010000-0000-0000-0000-00000000000a','qualified_lead')$$), '^42501[|]', 'Conversions: an employee cannot write a conversion');

   reset role;
   select is((select count(*)::int from public.tasks where tenant_id='c2010000-0000-0000-0000-00000000000a' and title='Spec350 keyed'), 2,
     'DC-2: two keyed tasks, one per member, after three keyed calls');
   select is((select count(*)::int from public.customers where tenant_id='c2010000-0000-0000-0000-00000000000a' and full_name='Spec350 Buyer'), 1,
     'DC-2: one customer after two keyed calls');
   select is((select count(*)::int from public.customer_notes where customer_id=current_setting('l.c1')::uuid), 1,
     'DC-2: one note after two keyed calls');
   select is((select count(*)::int from public.customer_consents where customer_id=current_setting('l.c1')::uuid), 1,
     'DC-2: one consent after two keyed calls');
   select is((select count(*)::int from public.tasks where tenant_id='c2010000-0000-0000-0000-00000000000a'
     and title in ('Spec350 for owner','Spec350 other dept')), 0, 'TASK-5: no refused task was written');
   select ok(not has_function_privilege('anon', 'public.create_task(text,text,uuid,uuid,uuid,text,text,timestamptz,text,uuid,uuid)', 'execute')
         and not has_function_privilege('anon', 'public.create_customer(text,text,text,text,text,text,text,text,text,text,boolean,uuid,boolean,uuid)', 'execute')
         and not has_function_privilege('anon', 'public.add_customer_note(uuid,text,boolean,boolean,uuid)', 'execute')
         and not has_function_privilege('anon', 'public.record_customer_consent(uuid,text,text,text,text,uuid)', 'execute'),
     'DC-2: anon cannot execute any of the four keyed writes');
   select ok(not has_function_privilege('anon', 'app.create_task_once(text,text,uuid,uuid,uuid,text,text,timestamptz,text,uuid,uuid)', 'execute')
         and not has_function_privilege('anon', 'app.create_customer_once(text,text,text,text,text,text,text,text,text,text,boolean,uuid,boolean,uuid)', 'execute')
         and not has_function_privilege('anon', 'app.add_customer_note_once(uuid,text,boolean,boolean,uuid)', 'execute')
         and not has_function_privilege('anon', 'app.record_customer_consent_once(uuid,text,text,text,text,uuid)', 'execute'),
     'DC-2: anon cannot execute any of the four keyed functions');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is a1230c1a36f77b91c975380dde428776adb27149.

3. Check whether `supabase/tests/134_task_queue_authority_test.sql` contains `-- Since SPEC-350 a task born in other hands already costs ASSIGN_TASK at the table door, so the`; if so record Already Applied when its Git blob is 7b2e9d3f92dc8f1880e48156b71a25b94b34176b, and otherwise stop and report. Otherwise make exactly these 2 edits (the task queue authority test adjusted to the TASK-5 table door), each matched once, and change nothing else:

   a) replace the lines
   ```text
   -- 16-21. The surface's other refusals: tenant, step-up, DELETE, the non-holder, the state machine.
   -- ================================================================================================
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"13400000-0000-0000-0000-0000000000a3","aal":"aal2"}',true);
   ```
   with
   ```text
   -- 16-21. The surface's other refusals: tenant, step-up, DELETE, the non-holder, the state machine.
   -- ================================================================================================
   set local role authenticated;
   -- Since SPEC-350 a task born in other hands already costs ASSIGN_TASK at the table door, so the
   -- tenant wall is pinned with the ASSIGN_TASK holder: the guard lets them through and RLS refuses.
   select set_config('request.jwt.claims','{"sub":"13400000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   ```

   b) replace the line
   ```text
     'TENANT: the employee cannot plant a task in another tenant');
   ```
   with
   ```text
     'TENANT: even an ASSIGN_TASK holder cannot plant a task in another tenant');
   select set_config('request.jwt.claims','{"sub":"13400000-0000-0000-0000-0000000000a3","aal":"aal2"}',true);
   ```

   The resulting file's Git blob is 7b2e9d3f92dc8f1880e48156b71a25b94b34176b.

4. Check whether `scripts/verify_database.sql` contains `'notification_deliveries','customer_notes','offline_conversions');`; if so record Already Applied when its Git blob is 7c9e8b737a8d9a5e97715375fcbfd874aac2761d, and otherwise stop and report. Otherwise make exactly this one edit (the DATABASE smoke with the scope_isolation policy on offline_conversions), each matched once, and change nothing else:

   a) replace the lines
   ```text
                               'notification_deliveries','customer_notes');
       if n <> 21 then raise exception 'CHECK 5c FAILED: expected 21 scope_isolation policies, found %', n; end if;
   ```
   with
   ```text
                               'notification_deliveries','customer_notes','offline_conversions');
       if n <> 22 then raise exception 'CHECK 5c FAILED: expected 22 scope_isolation policies, found %', n; end if;
   ```

   The resulting file's Git blob is 7c9e8b737a8d9a5e97715375fcbfd874aac2761d.

5. Check whether `apps/web/src/lib/database.types.ts` contains `{ Args: { "p_customer_id": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_is_p`; if so record Already Applied when its Git blob is 93ab25080524ebdc9986af31f96a04695ae56d37, and otherwise stop and report. Otherwise make exactly these 4 edits (the regenerated database types with the four optional idempotency keys), each matched once, and change nothing else:

   a) replace the line
   ```text
   { Args: { "p_customer_id": string,"p_is_confidential"?: boolean,"p_is_pinned"?: boolean,"p_note_text": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_customer_id": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_is_pinned"?: boolean,"p_note_text": string }; Returns: string
   ```

   b) replace the line
   ```text
   { Args: { "p_allow_duplicate"?: boolean,"p_branch_id"?: string,"p_company_name"?: string,"p_customer_type_code": string,"p_family_name"?: string,"p_first_name"?: string,"p_full_name": string,"p_marketing_opt_in"?: boolean,"p_preferred_contact_method_code"?: string,"p_preferred_language_code"?: string,"p_primary_email"?: string,"p_primary_phone"?: string,"p_whatsapp"?: string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_allow_duplicate"?: boolean,"p_branch_id"?: string,"p_company_name"?: string,"p_customer_type_code": string,"p_family_name"?: string,"p_first_name"?: string,"p_full_name": string,"p_idempotency_key"?: string,"p_marketing_opt_in"?: boolean,"p_preferred_contact_method_code"?: string,"p_preferred_language_code"?: string,"p_primary_email"?: string,"p_primary_phone"?: string,"p_whatsapp"?: string }; Returns: string
   ```

   c) replace the line
   ```text
   { Args: { "p_description"?: string,"p_due_at"?: string,"p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id"?: string,"p_priority_code"?: string,"p_related_entity_id"?: string,"p_related_entity_type"?: string,"p_task_type_code": string,"p_title": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_description"?: string,"p_due_at"?: string,"p_idempotency_key"?: string,"p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id"?: string,"p_priority_code"?: string,"p_related_entity_id"?: string,"p_related_entity_type"?: string,"p_task_type_code": string,"p_title": string }; Returns: string
   ```

   d) replace the line
   ```text
   { Args: { "p_channel_code": string,"p_consent_status_code": string,"p_customer_id": string,"p_evidence"?: string,"p_purpose_code": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_channel_code": string,"p_consent_status_code": string,"p_customer_id": string,"p_evidence"?: string,"p_idempotency_key"?: string,"p_purpose_code": string }; Returns: string
   ```

   The resulting file's Git blob is 93ab25080524ebdc9986af31f96a04695ae56d37.

6. Check whether `apps/web/src/lib/crm-forms.ts` contains `* The marketing writes (create_marketing_campaign, create_offline_conversion) take no idempotency ke`; if so record Already Applied when its Git blob is aa9ae8a29e774f86233ba75ec8dbf3086e7b4b94, and otherwise stop and report. Otherwise make exactly these 18 edits (the FE-4 file apps/web/src/lib/crm-forms.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * The customer writes (create_customer, add_customer_contact_method, add_customer_note, record_customer_consent) take no
    * idempotency key. Their forms carry `since`, the time the page rendered, instead: a write that finds a row this caller
    * already wrote since then with the same values is a replay (a double submit, a retry after a lost reply) and writes
    * nothing. A missing, malformed, future or day-old `since` turns the check off, so the write goes through as before.
   ```
   with
   ```text
    * The marketing writes (create_marketing_campaign, create_offline_conversion) take no idempotency key. Their forms carry
    * `since`, the time the page rendered, instead: a write that finds an event this caller already recorded since then with
    * the same values is a replay (a double submit, a retry after a lost reply) and writes nothing. A missing, malformed,
    * future or day-old `since` turns the check off, so the write goes through as before. The task and customer writes take
    * a key from their form instead (see `key` below), which the database claims once per caller.
   ```

   b) replace the lines
   ```text
   /** A phone as the database keeps it (app.normalize_phone): trimmed, without spaces, brackets, dots or dashes. */
   export const normalizePhone = (value: string) => value.replace(/[\s().-]/g, "") || null;
   ```
   with
   ```text
   /**
    * The idempotency key a form carries (made by its page with crypto.randomUUID). The database claims it once per caller,
    * so a resend of the same form returns the row the first send made. A form without a valid key does not write.
    */
   function key(fields: Fields) {
     return uuid(fields, "idempotencyKey");
   }
   ```

   c) replace the lines
   ```text
     allowDuplicate: boolean;
     since: string | null;
   ```
   with
   ```text
     allowDuplicate: boolean;
     key: string;
   ```

   d) replace the line
   ```text
   export function parseCustomerForm(fields: Fields, now = Date.now()): Parsed<CustomerInput> {
   ```
   with
   ```text
   export function parseCustomerForm(fields: Fields): Parsed<CustomerInput> {
     const idempotencyKey = key(fields);
   ```

   e) replace the line
   ```text
     if (!typeCode || !fullName || phone === undefined || email === undefined || whatsapp === undefined || preferredContactCode === undefined) {
   ```
   with
   ```text
     if (!idempotencyKey || !typeCode || !fullName || phone === undefined || email === undefined || whatsapp === undefined || preferredContactCode === undefined) {
   ```

   f) replace the line
   ```text
         since: replaySince(fields, now),
   ```
   with
   ```text
         key: idempotencyKey,
   ```

   g) replace the line
   ```text
   export type NoteInput = { customerId: string; text: string; isPinned: boolean; isConfidential: boolean; since: string | null };
   ```
   with
   ```text
   export type NoteInput = { customerId: string; text: string; isPinned: boolean; isConfidential: boolean; key: string };
   ```

   h) replace the line
   ```text
   export function parseNoteForm(fields: Fields, now = Date.now()): Parsed<NoteInput> {
   ```
   with
   ```text
   export function parseNoteForm(fields: Fields): Parsed<NoteInput> {
     const idempotencyKey = key(fields);
   ```

   i) replace the line
   ```text
     if (!customerId || !note || note.length > 2000 || CONTROL.test(note)) return { ok: false };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || !note || note.length > 2000 || CONTROL.test(note)) return { ok: false };
   ```

   j) replace the line
   ```text
       value: { customerId, text: note, isPinned: flag(fields, "isPinned"), isConfidential: flag(fields, "isConfidential"), since: replaySince(fields, now) },
   ```
   with
   ```text
       value: { customerId, text: note, isPinned: flag(fields, "isPinned"), isConfidential: flag(fields, "isConfidential"), key: idempotencyKey },
   ```

   k) replace the line
   ```text
   export type ConsentInput = { customerId: string; purposeCode: string; statusCode: string; channelCode: string; evidence: string | null; since: string | null };
   ```
   with
   ```text
   export type ConsentInput = { customerId: string; purposeCode: string; statusCode: string; channelCode: string; evidence: string | null; key: string };
   ```

   l) replace the line
   ```text
   export function parseConsentForm(fields: Fields, now = Date.now()): Parsed<ConsentInput> {
   ```
   with
   ```text
   export function parseConsentForm(fields: Fields): Parsed<ConsentInput> {
     const idempotencyKey = key(fields);
   ```

   m) replace the line
   ```text
     if (!customerId || !purposeCode || !statusCode || !channelCode) return { ok: false };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || !purposeCode || !statusCode || !channelCode) return { ok: false };
   ```

   n) replace the line
   ```text
     return { ok: true, value: { customerId, purposeCode, statusCode, channelCode, evidence: evidence || null, since: replaySince(fields, now) } };
   ```
   with
   ```text
     return { ok: true, value: { customerId, purposeCode, statusCode, channelCode, evidence: evidence || null, key: idempotencyKey } };
   ```

   o) replace the line
   ```text
     since: string | null;
   ```
   with
   ```text
     key: string;
   ```

   p) replace the line
   ```text
   export function parseTaskForm(fields: Fields, now = Date.now()): Parsed<TaskInput> {
   ```
   with
   ```text
   export function parseTaskForm(fields: Fields): Parsed<TaskInput> {
     const idempotencyKey = key(fields);
   ```

   q) replace the line
   ```text
     if (!title || !typeCode || priorityCode === undefined || ownerId === undefined || relatedId === undefined) return { ok: false };
   ```
   with
   ```text
     if (!idempotencyKey || !title || !typeCode || priorityCode === undefined || ownerId === undefined || relatedId === undefined) return { ok: false };
   ```

   r) replace the line
   ```text
       value: { title, typeCode, priorityCode, description: description || null, dueAt, ownerId, relatedType, relatedId, since: replaySince(fields, now), back: backPath(fields) },
   ```
   with
   ```text
       value: { title, typeCode, priorityCode, description: description || null, dueAt, ownerId, relatedType, relatedId, key: idempotencyKey, back: backPath(fields) },
   ```

   The resulting file's Git blob is aa9ae8a29e774f86233ba75ec8dbf3086e7b4b94.

7. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `expect(parseCustomerForm(customer())).toEqual({`; if so record Already Applied when its Git blob is 5aefcc768d98bd0c48298d0b76974e0989babd4f, and otherwise stop and report. Otherwise make exactly these 21 edits (the FE-4 file apps/web/src/lib/crm-forms.test.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
     echo,
     normalizePhone,
   ```
   with
   ```text
     echo,
   ```

   b) replace the lines
   ```text

   describe("normalizePhone", () => {
     it("strips what app.normalize_phone strips", () => {
       expect(normalizePhone("+20 (100) 555-01.01")).toBe("+201005550101");
       expect(normalizePhone(" - ")).toBeNull();
     });
   });

   ```
   with
   ```text

   ```

   c) replace the line
   ```text
     const customer = (over: Record<string, string> = {}) => form({ customerType: "person", fullName: " Hala Mahmoud ", since: SINCE, ...over });
   ```
   with
   ```text
     const customer = (over: Record<string, string> = {}) => form({ customerType: "person", fullName: " Hala Mahmoud ", idempotencyKey: KEY, ...over });
   ```

   d) replace the line
   ```text
       expect(parseCustomerForm(customer(), NOW)).toEqual({
   ```
   with
   ```text
       expect(parseCustomerForm(customer())).toEqual({
   ```

   e) replace the line
   ```text
           since: SINCE,
   ```
   with
   ```text
           key: KEY,
   ```

   f) replace the lines
   ```text
         customer({ primaryPhone: "+20 100 555 0101", primaryEmail: "hala@example.test", whatsapp: "+201005550101", preferredContact: "whatsapp", marketingOptIn: "on", allowDuplicate: "on" }),
         NOW,
   ```
   with
   ```text
         customer({ primaryPhone: "+20 100 555 0101", primaryEmail: "hala@example.test", whatsapp: "+201005550101", preferredContact: "whatsapp", marketingOptIn: "on", allowDuplicate: "on" }),
   ```

   g) replace the lines
   ```text
       expect(parseCustomerForm(customer({ customerType: "" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: " " }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: "x".repeat(201) }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryPhone: "1".repeat(41) }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryEmail: "a\nb@x" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ preferredContact: "E-mail" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ since: "" }), NOW)).toMatchObject({ ok: true, value: { since: null } });
   ```
   with
   ```text
       expect(parseCustomerForm(customer({ customerType: "" })).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: " " })).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: "x".repeat(201) })).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryPhone: "1".repeat(41) })).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryEmail: "a\nb@x" })).ok).toBe(false);
       expect(parseCustomerForm(customer({ preferredContact: "E-mail" })).ok).toBe(false);
       expect(parseCustomerForm(customer({ idempotencyKey: "" })).ok).toBe(false);
       expect(parseCustomerForm(customer({ idempotencyKey: "not-a-key" })).ok).toBe(false);
   ```

   h) replace the line
   ```text
       expect(parseNoteForm(form({ customerId: LEAD, noteText: " Prefers sea view.\nVegetarian. ", isConfidential: "on", since: SINCE }), NOW)).toEqual({
   ```
   with
   ```text
       expect(parseNoteForm(form({ customerId: LEAD, noteText: " Prefers sea view.\nVegetarian. ", isConfidential: "on", idempotencyKey: KEY }))).toEqual({
   ```

   i) replace the line
   ```text
         value: { customerId: LEAD, text: "Prefers sea view.\nVegetarian.", isPinned: false, isConfidential: true, since: SINCE },
   ```
   with
   ```text
         value: { customerId: LEAD, text: "Prefers sea view.\nVegetarian.", isPinned: false, isConfidential: true, key: KEY },
   ```

   j) replace the lines
   ```text
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "" }), NOW).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "x".repeat(2001) }), NOW).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "a\u0007" }), NOW).ok).toBe(false);
   ```
   with
   ```text
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "", idempotencyKey: KEY })).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "x".repeat(2001), idempotencyKey: KEY })).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "a\u0007", idempotencyKey: KEY })).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "Fine" })).ok).toBe(false);
   ```

   k) replace the line
   ```text
       form({ customerId: LEAD, purpose: "ad_user_data", consentStatus: "granted", consentChannel: "phone", since: SINCE, ...over });
   ```
   with
   ```text
       form({ customerId: LEAD, purpose: "ad_user_data", consentStatus: "granted", consentChannel: "phone", idempotencyKey: KEY, ...over });
   ```

   l) replace the line
   ```text
       expect(parseConsentForm(consent({ evidence: " Said yes on the call " }), NOW)).toEqual({
   ```
   with
   ```text
       expect(parseConsentForm(consent({ evidence: " Said yes on the call " }))).toEqual({
   ```

   m) replace the line
   ```text
         value: { customerId: LEAD, purposeCode: "ad_user_data", statusCode: "granted", channelCode: "phone", evidence: "Said yes on the call", since: SINCE },
   ```
   with
   ```text
         value: { customerId: LEAD, purposeCode: "ad_user_data", statusCode: "granted", channelCode: "phone", evidence: "Said yes on the call", key: KEY },
   ```

   n) replace the line
   ```text
       const bare = parseConsentForm(consent(), NOW);
   ```
   with
   ```text
       const bare = parseConsentForm(consent());
   ```

   o) replace the lines
   ```text
       for (const missing of ["purpose", "consentStatus", "consentChannel"]) expect(parseConsentForm(consent({ [missing]: "" }), NOW).ok, missing).toBe(false);
       expect(parseConsentForm(consent({ evidence: "x".repeat(501) }), NOW).ok).toBe(false);
   ```
   with
   ```text
       for (const missing of ["purpose", "consentStatus", "consentChannel", "idempotencyKey"]) expect(parseConsentForm(consent({ [missing]: "" })).ok, missing).toBe(false);
       expect(parseConsentForm(consent({ evidence: "x".repeat(501) })).ok).toBe(false);
   ```

   p) replace the lines
   ```text
     const NOW = Date.parse("2026-11-30T10:00:00Z");
     const task = (over: Record<string, string> = {}) => form({ title: " Call back ", taskType: "call_customer", ...over });
   ```
   with
   ```text
     const task = (over: Record<string, string> = {}) => form({ title: " Call back ", taskType: "call_customer", idempotencyKey: KEY, ...over });
   ```

   q) replace the line
   ```text
       expect(parseTaskForm(task(), NOW)).toEqual({
   ```
   with
   ```text
       expect(parseTaskForm(task())).toEqual({
   ```

   r) replace the line
   ```text
         value: { title: "Call back", typeCode: "call_customer", priorityCode: null, description: null, dueAt: null, ownerId: null, relatedType: null, relatedId: null, since: null, back: "/app/tasks" },
   ```
   with
   ```text
         value: { title: "Call back", typeCode: "call_customer", priorityCode: null, description: null, dueAt: null, ownerId: null, relatedType: null, relatedId: null, key: KEY, back: "/app/tasks" },
   ```

   s) replace the line
   ```text
       const parsed = parseTaskForm(task({ dueAt: "2026-12-01T09:30", relatedType: "lead", relatedId: KEY, owner: BRANCH, back: `/app/leads/${KEY}` }), NOW);
   ```
   with
   ```text
       const parsed = parseTaskForm(task({ dueAt: "2026-12-01T09:30", relatedType: "lead", relatedId: KEY, owner: BRANCH, back: `/app/leads/${KEY}` }));
   ```

   t) immediately after the line
   ```text
         { title: "two\nlines" },
   ```
   insert
   ```text
         { idempotencyKey: "" },
   ```

   u) replace the line
   ```text
         expect(parseTaskForm(task(over), NOW)).toEqual({ ok: false });
   ```
   with
   ```text
         expect(parseTaskForm(task(over))).toEqual({ ok: false });
   ```

   The resulting file's Git blob is 5aefcc768d98bd0c48298d0b76974e0989babd4f.

8. Check whether `apps/web/src/lib/crm.ts` contains `RLS returns none without a marketing permission`; if so record Already Applied when its Git blob is f54f380665a6848c75b4332c398b1bb0be6cea94, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/lib/crm.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text

   /**
    * The replay check of the keyless customer writes (see replaySince in crm-forms.ts): the id of a row this caller wrote
    * at or after `since` with the same values, or null. It reads as the caller, so RLS bounds it like any other read.
    */
   export async function findOwnRecent(
     table: "customers" | "customer_notes" | "customer_consents" | "tasks",
     since: string,
     match: Record<string, string | null>,
   ) {
     const staff = await getStaff();
     if (!staff) return null;
     let query = (await database()).from(table).select("id").eq("created_by", staff.id).gte("created_at", since);
     for (const [column, value] of Object.entries(match)) query = value === null ? query.is(column, null) : query.eq(column, value);
     const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
     if (error) fail("recent writes");
     return data[0]?.id ?? null;
   }

   ```
   with
   ```text

   ```

   b) replace the line
   ```text
   /** Recent conversions, or one lead's, each with its latest delivery attempt (none yet means not sent). */
   ```
   with
   ```text
   /** Recent conversions, or one lead's, each with its latest delivery attempt (none yet means not sent); RLS returns none without a marketing permission. */
   ```

   The resulting file's Git blob is f54f380665a6848c75b4332c398b1bb0be6cea94.

9. Check whether `apps/web/src/app/actions/crm.ts` contains `import { findCustomerDuplicates, findOwnRecentEvent, getCampaignState, getLeadState, getMergeTarget,`; if so record Already Applied when its Git blob is 79151d1f2bb5420d7ea590c1840dd2043309a34e, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/src/app/actions/crm.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { findCustomerDuplicates, findOwnRecent, findOwnRecentEvent, getCampaignState, getLeadState, getMergeTarget, getTaskState, getTenantCurrency } from "@/lib/crm";
   ```
   with
   ```text
   import { findCustomerDuplicates, findOwnRecentEvent, getCampaignState, getLeadState, getMergeTarget, getTaskState, getTenantCurrency } from "@/lib/crm";
   ```

   b) replace the lines
   ```text
     echo,
     normalizePhone,
   ```
   with
   ```text
     echo,
   ```

   c) replace the lines
   ```text
    * department and branch come from their placement. Keyless, so a replay of a create that went through (replaySince)
    * returns without a second task.
   ```
   with
   ```text
    * department and branch come from their placement. The form's idempotency key makes a resend return without a
    * second task.
   ```

   d) replace the lines
   ```text
     const input = parsed.value;
     const match = { title: input.title, task_type_code: input.typeCode, related_entity_type: input.relatedType, related_entity_id: input.relatedId };
     if (input.since && (await findOwnRecent("tasks", input.since, match))) return taskReturn(input.back, formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   e) immediately after the line
   ```text
       p_related_entity_id: input.relatedId ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   f) replace the lines
   ```text
    * refuses a second customer on the same primary phone unless that is set. A replay of a create that went through
    * (replaySince) opens the customer it made instead of making a second.
   ```
   with
   ```text
    * refuses a second customer on the same primary phone unless that is set. The form's idempotency key makes a resend
    * of a create that went through open the customer it made instead of a second (a resend that first meets the duplicate
    * list and is then sent with "create anyway" is a different request under the same key, which the database refuses).
   ```

   g) replace the lines
   ```text
     const input = parsed.value;
     if (input.since) {
       const made = await findOwnRecent("customers", input.since, { full_name: input.fullName, primary_phone: input.phone && normalizePhone(input.phone) });
       if (made) return customerPage(made, formData);
     }
   ```
   with
   ```text
     const input = parsed.value;
   ```

   h) immediately after the line
   ```text
       p_allow_duplicate: input.allowDuplicate,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   i) replace the lines
   ```text
     const input = parsed.value;
     if (input.since && (await findOwnRecent("customer_notes", input.since, { customer_id: input.customerId, note_text: input.text }))) {
       return customerPage(input.customerId, formData);
     }
   ```
   with
   ```text
     const input = parsed.value;
   ```

   j) immediately after the line
   ```text
       p_is_confidential: input.isConfidential,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   k) replace the lines
   ```text
     const input = parsed.value;
     const same = { customer_id: input.customerId, purpose_code: input.purposeCode, channel_code: input.channelCode, consent_status_code: input.statusCode };
     if (input.since && (await findOwnRecent("customer_consents", input.since, same))) return customerPage(input.customerId, formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   l) immediately after the line
   ```text
       p_evidence: input.evidence ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   The resulting file's Git blob is 79151d1f2bb5420d7ea590c1840dd2043309a34e.

10. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `* The customer, note and consent forms each carry their own idempotency key, made by their page: a r`; if so record Already Applied when its Git blob is a51a563d5dfde436a3f080ef345837fc6a7aea2a, and otherwise stop and report. Otherwise make exactly these 10 edits (the FE-4 file apps/web/src/components/crm/write-forms.tsx), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * The customer forms carry no idempotency key (the database's functions take none). Each carries `since`, the moment its
    * page was rendered, instead: a resend finds the row this user already wrote since then and opens it rather than
    * writing a second.
   ```
   with
   ```text
    * The customer, note and consent forms each carry their own idempotency key, made by their page: a resend of a write
    * that went through returns the row it made rather than writing a second. A key is never shared between two forms,
    * because the database refuses the same key for a different request.
   ```

   b) replace the line
   ```text
   export function CustomerForm({ since, options }: { since: string; options: CustomerFormOptions }) {
   ```
   with
   ```text
   export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
   ```

   c) replace the lines
   ```text
       <form action={action} aria-label={t("write.newCustomer")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
       <form action={action} aria-label={t("write.newCustomer")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   d) replace the line
   ```text
   export function NoteForm({ customerId, since }: { customerId: string; since: string }) {
   ```
   with
   ```text
   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
   ```

   e) replace the lines
   ```text
       <form action={action} aria-label={t("write.addNote")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
       <form action={action} aria-label={t("write.addNote")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   f) replace the line
   ```text
   export function ConsentForm({ customerId, since, channels }: { customerId: string; since: string; channels: string[] }) {
   ```
   with
   ```text
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
   ```

   g) replace the lines
   ```text
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   h) replace the lines
   ```text
    * A new task. create_task takes no idempotency key, so the form carries `since` (the moment its page rendered): a resend
    * finds the task this user already created since then and returns without a second one. `back` is the page to return
   ```
   with
   ```text
    * A new task. The form carries its own idempotency key, made by its page: a resend of a create that went through returns
    * without a second task. `back` is the page to return
   ```

   i) replace the line
   ```text
   export function TaskForm({ since, back, options, related }: { since: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
   ```
   with
   ```text
   export function TaskForm({ idempotencyKey, back, options, related }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
   ```

   j) replace the lines
   ```text
       <form action={action} aria-label={t("tasks.new")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
       <form action={action} aria-label={t("tasks.new")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   The resulting file's Git blob is a51a563d5dfde436a3f080ef345837fc6a7aea2a.

11. Check whether `apps/web/src/components/crm/task-list.tsx` contains `* dynamic reads, so each render, and each return after a write, gives the form a new idempotency key`; if so record Already Applied when its Git blob is 367967f36ae6459850510f29ba207ea677dfc0e6, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-4 file apps/web/src/components/crm/task-list.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
    * dynamic reads, so `since` is this render's moment and each return after a write opens a new replay window.
   ```
   with
   ```text
    * dynamic reads, so each render, and each return after a write, gives the form a new idempotency key.
   ```

   b) replace the line
   ```text
     const since = new Date().toISOString();
   ```
   with
   ```text
     const idempotencyKey = crypto.randomUUID();
   ```

   c) replace the line
   ```text
         {options.mayCreate ? <TaskForm key={since} since={since} back={back} options={options} related={{ type, id }} /> : null}
   ```
   with
   ```text
         {options.mayCreate ? <TaskForm key={idempotencyKey} idempotencyKey={idempotencyKey} back={back} options={options} related={{ type, id }} /> : null}
   ```

   The resulting file's Git blob is 367967f36ae6459850510f29ba207ea677dfc0e6.

12. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `// After the dynamic reads above: each render, and each return after a write, gives the forms new ke`; if so record Already Applied when its Git blob is 7db7bb658ab225d1229f05efbb3a02e526a65441, and otherwise stop and report. Otherwise make exactly these 4 edits (the FE-4 file apps/web/src/app/[locale]/app/customers/[id]/page.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
     // After the dynamic reads above: each render, and each return after a write, starts a new replay window.
   ```
   with
   ```text
     // After the dynamic reads above: each render, and each return after a write, gives the forms new keys and a new mount.
   ```

   b) immediately after the line
   ```text
     const since = new Date().toISOString();
   ```
   insert
   ```text
     // One idempotency key per keyed form: the database refuses one key for two different requests.
     const noteKey = crypto.randomUUID();
     const consentKey = crypto.randomUUID();
   ```

   c) replace the line
   ```text
           {mayWrite ? <NoteForm key={since} customerId={customer.id} since={since} /> : null}
   ```
   with
   ```text
           {mayWrite ? <NoteForm key={noteKey} customerId={customer.id} idempotencyKey={noteKey} /> : null}
   ```

   d) replace the line
   ```text
           {mayWrite ? <ConsentForm key={since} customerId={customer.id} since={since} channels={options.channels} /> : null}
   ```
   with
   ```text
           {mayWrite ? <ConsentForm key={consentKey} customerId={customer.id} idempotencyKey={consentKey} channels={options.channels} /> : null}
   ```

   The resulting file's Git blob is 7db7bb658ab225d1229f05efbb3a02e526a65441.

13. Check whether `apps/web/src/app/[locale]/app/customers/new/page.tsx` contains `// After the dynamic reads above, so every render (and every return after a success) gives the form`; if so record Already Applied when its Git blob is 7189e347dc5fffcac1a7970922bc1bb0da6ae016, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/app/[locale]/app/customers/new/page.tsx), each matched once, and change nothing else:

   a) replace the lines
   ```text
     // After the dynamic reads above, so every render (and every return after a success) starts a new replay window.
     const since = new Date().toISOString();
   ```
   with
   ```text
     // After the dynamic reads above, so every render (and every return after a success) gives the form a new key.
     const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
         {keys.has("CREATE_CUSTOMER") ? <CustomerForm key={since} since={since} options={options} /> : <Empty>{t("write.error.denied")}</Empty>}
   ```
   with
   ```text
         {keys.has("CREATE_CUSTOMER") ? <CustomerForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} /> : <Empty>{t("write.error.denied")}</Empty>}
   ```

   The resulting file's Git blob is 7189e347dc5fffcac1a7970922bc1bb0da6ae016.

14. Check whether `apps/web/src/app/[locale]/app/tasks/page.tsx` contains `const taskKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is 9668e4d2493dde50b98901f691ebab4de3a5449d, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/app/[locale]/app/tasks/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     const now = new Date();
   ```
   insert
   ```text
     const taskKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
               <TaskForm key={now.toISOString()} since={now.toISOString()} back={back} options={options} />
   ```
   with
   ```text
               <TaskForm key={taskKey} idempotencyKey={taskKey} back={back} options={options} />
   ```

   The resulting file's Git blob is 9668e4d2493dde50b98901f691ebab4de3a5449d.

15. Check whether `apps/web/e2e/fixtures.ts` contains `* A user also acts only once the page answers: a click that lands after the load event but before Re`; if so record Already Applied when its Git blob is 859e1fb40348f8a01a8597d850f4c1ea0a55649d, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/e2e/fixtures.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
    * leave one.
   ```
   insert
   ```text
    *
    * A user also acts only once the page answers: a click that lands after the load event but before React hydrates the
    * button submits its form natively (seen in SPEC-350's run 3: the MFA page's Start posted as a plain form and the page
    * stayed blank). So the wait also lasts until React has hydrated every button and form, which it marks with its
    * __reactProps$ key.
   ```

   b) replace the line
   ```text
     await page.waitForFunction(() => !document.querySelector('body > div[hidden][id^="S:"]'));
   ```
   with
   ```text
     await page.waitForFunction(
       () =>
         !document.querySelector('body > div[hidden][id^="S:"]') &&
         [...document.querySelectorAll("button, form")].every((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))),
     );
   ```

   The resulting file's Git blob is 859e1fb40348f8a01a8597d850f4c1ea0a55649d.

16. Check whether `apps/web/e2e/staff.ts` contains `* The account's user id in its company, as the database holds it. A linked id never changes within a`; if so record Already Applied when its Git blob is d765eea4e6645fae7906d89a52b80d6b782c07df, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/e2e/staff.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
   /** The account's user id in its company, as the database holds it. */
   export const userId = (who: Who) => sql(`select u.id from public.users u join auth.users a on a.id = u.auth_user_id where a.email = '${email(who)}'`);
   ```
   with
   ```text
   /**
    * The account's user id in its company, as the database holds it. A linked id never changes within a run, so it is read once
    * per worker: each read is a docker exec that takes seconds under a full parallel run, and a test that read the same id
    * several times could spend its whole timeout on readbacks. An empty answer (an account not yet linked) is not kept.
    */
   const ids = new Map<string, string>();
   export function userId(who: Who) {
     const key = email(who);
     const known = ids.get(key);
     if (known) return known;
     const id = sql(`select u.id from public.users u join auth.users a on a.id = u.auth_user_id where a.email = '${key}'`);
     if (id) ids.set(key, id);
     return id;
   }
   ```

   The resulting file's Git blob is d765eea4e6645fae7906d89a52b80d6b782c07df.

17. Check whether `apps/web/e2e/support.ts` contains `// A client navigation changes the URL before its title arrives; under load axe could scan the momen`; if so record Already Applied when its Git blob is 60befcec87551cd42428a4d3e614d92d1a2d2258, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/e2e/support.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   export async function expectAccessible(page: Page) {
   ```
   insert
   ```text
     // A client navigation changes the URL before its title arrives; under load axe could scan the moment between the two
     // and report a page with no title. Require the title first, then scan.
     await expect(page).toHaveTitle(/\S/);
   ```

   The resulting file's Git blob is 60befcec87551cd42428a4d3e614d92d1a2d2258.

18. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_note_text text, p_is_pinned boolean, p_is_confidential boolean, p...`; if so record Already Applied when its Git blob is 4226167877ca8447bcddd4c80f94aa657d733c18, and otherwise stop and report. Otherwise make exactly these 2 edits (the regenerated API contract rows for the four keyed writers), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `add_customer_note` | p_customer_id uuid, p_note_text text, p_is_pinned boolean, p_is_confidential boolean | `uuid` | invoker | CREATE_CUSTOMER | customer_notes | - | 3 | yes |
   ```
   with
   ```text
   | `add_customer_note` | p_customer_id uuid, p_note_text text, p_is_pinned boolean, p_is_confidential boolean, p... | `uuid` | invoker | CREATE_CUSTOMER | customer_notes | - | 3 | yes |
   ```

   b) replace the line
   ```text
   | `offline_conversions` | `SIU-` | yes | conditional | tenant_isolation |
   ```
   with
   ```text
   | `offline_conversions` | `SIU-` | yes | conditional | scope_isolation |
   ```

   The resulting file's Git blob is 4226167877ca8447bcddd4c80f94aa657d733c18.

19. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded, under the owne`; if so record Already Applied when its Git blob is 7649e66b23a81acafa69fe44e06df2e17d9da080, and otherwise stop and report. Otherwise make exactly this one edit (the dated SPEC-350 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-01 (CRM SPEC-347, the FE-4 workspace: `apps/web` gains a sidebar shell whose top bar switches Arabic and English in one click and remembers the choice, a light, dark or system theme through `next-themes`, a settings page, workspace figures read through the `security_invoker` views, my tasks with their moves and hand-over, a marketing page for campaigns and recorded offline conversions that are never sent, call capture as a new lead, a new customer form, round-robin lead distribution, reassignment with a required reason and its history, and the merge of a duplicate customer identity. The proxy matcher's escape is fixed, so `/app` and `/sign-in` no longer return 404, and `apps/web/start-local.cmd` starts the local stack, the demo world and the app in one click. It changes no migration, database object, hosting or key; the three database findings of its sandbox are carried by the next contract.)
   ```
   with
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded, under the owner's standing Gate 2 of 2026-11-30: a task is created into another member's hands or queue only with ASSIGN_TASK (TASK-5), `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent` take an idempotency key (DC-2), and an offline conversion is read only under a marketing charge (CONV-12). One migration, `20261201100000`, with Test 201; the app sends a fresh key on the four writes. SPEC-348's number was already taken, so SPEC-350 carries what the exception below names SPEC-348.)

   Previously: 2026-12-01 (CRM SPEC-347, the FE-4 workspace: `apps/web` gains a sidebar shell whose top bar switches Arabic and English in one click and remembers the choice, a light, dark or system theme through `next-themes`, a settings page, workspace figures read through the `security_invoker` views, my tasks with their moves and hand-over, a marketing page for campaigns and recorded offline conversions that are never sent, call capture as a new lead, a new customer form, round-robin lead distribution, reassignment with a required reason and its history, and the merge of a duplicate customer identity. The proxy matcher's escape is fixed, so `/app` and `/sign-in` no longer return 404, and `apps/web/start-local.cmd` starts the local stack, the demo world and the app in one click. It changes no migration, database object, hosting or key; the three database findings of its sandbox are carried by the next contract.)
   ```

   The resulting file's Git blob is 7649e66b23a81acafa69fe44e06df2e17d9da080.

20. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded: TASK-5 registe`; if so record Already Applied when its Git blob is 95525d3e2234e2497416af510ba683e4a436bb94, and otherwise stop and report. Otherwise make exactly these 5 edits (TASK-5 and CONV-12 registered and fixed, DC-2 extended to four writers), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: DC-2 is FIXED for the two writes a client sends, `create_lead` and `record_lead_interaction`, through the new `idempotency_keys` table; CUST-18 registers and fixes the credit ceiling read straight from `public.customers`; LEAD-7 registers and fixes the handler check that let an employee without ASSIGN_LEAD act on an unassigned lead. All three are proven on the local stack and in the sandbox.)
   ```
   with
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded: TASK-5 registers and fixes a task created into another member's hands, or another queue, without ASSIGN_TASK; DC-2 is extended to `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent`; CONV-12 registers and fixes every tenant member reading every offline conversion and its email and phone snapshots. All three are proven on the local stack, red before the migration and green after.)

   Previously: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: DC-2 is FIXED for the two writes a client sends, `create_lead` and `record_lead_interaction`, through the new `idempotency_keys` table; CUST-18 registers and fixes the credit ceiling read straight from `public.customers`; LEAD-7 registers and fixes the handler check that let an employee without ASSIGN_LEAD act on an unassigned lead. All three are proven on the local stack and in the sandbox.)
   ```

   b) replace the line
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`) for the client writes that exist.** `public.create_lead` and `public.record_lead_interaction`, the only data writes the FE-3 client sends, take `p_idempotency_key uuid default null` as their last argument: a replayed key returns the first result and writes nothing, and a key reused with another operation or request is refused (22023). The remaining rule and its trigger are in the detail block. Guard: `199_a_client_write_is_applied_once_test.sql` and the race runs in the FE-3 sandbox record | — | cert-2026-07 | 07-10 | 11-29 |
   ```
   with
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`) for the client writes that exist; extended 2026-12-01 (CRM SPEC-350, `20261201100000`).** `public.create_lead`, `public.record_lead_interaction`, `public.create_task`, `public.create_customer`, `public.add_customer_note` and `public.record_customer_consent` take `p_idempotency_key uuid default null` as their last argument: a replayed key returns the first result and writes nothing, and a key reused with another operation or request is refused (22023). The remaining rule and its trigger are in the detail block. Guard: `199_a_client_write_is_applied_once_test.sql`, `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` and the race runs in the FE-3 sandbox record | — | cert-2026-07 | 07-10 | 12-01 |
   ```

   c) immediately after the line
   ```text
   | CONV-11 | **A conversion source event that committed after a later one was never mapped: the mapper's seq cursor had already passed it** | offline conversion · integrity | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-11-14 (SPEC-308, `20261114160000`), DEPLOYED to Primary under the exact-SHA Gate-2 record of SPEC-308; the fresh Primary ledger, functions and structure equal local.** **MEASURED** at `ca2c189` with two live sessions: two Google Ads call leads were qualified, taking seqs 129 and 130; the session holding 130 committed first, and `app.map_outcomes_to_conversions` ran while 129 was still open. It mapped 130 and advanced `outcome_conversion_mapper` to 130; when 129 committed, the next run mapped nothing, and that lead's `qualified_phone_call` was never formed. `events.seq` is an identity, assigned at insert and visible at commit, so a cursor that passes a seq not yet visible skips it for ever; CONV-1's deferral covers a lapsed tenant, not a late commit. Latent: Primary holds no event and no conversion. **Repaired:** `app.record_event` takes the shared form of a transaction-level advisory lock keyed on the mapper for the four source types the mapper reads (`lead_qualified`, `booking_created`, `payment_recorded`, `booking_issued`) before the event takes its seq, and holds it to commit. `app.map_outcomes_to_conversions` first tries the exclusive form without waiting: while any source writer is open it maps nothing and returns 0, and the next run retries from the same cursor; otherwise it reads `max(seq)` as its horizon, releases the lock at once, and reads its forward window only up to that horizon, so no source seq at or below it can still commit. No writer waits on the mapper and the mapper waits on no writer. The cursor, the idempotency key, the CONV-1 deferral and every other rule are unchanged. `169_a_conversion_source_event_is_mapped_even_when_it_commits_late_test.sql` pins the lock and the horizon; the race itself is proven by the slice's two-session harness, before and after. | — | SPEC-308-a-late-conversion-source-is-mapped-and-a-supplier-link-is-kept-and-recorded | 11-14 | 11-14 |
   ```
   insert
   ```text
   | CONV-12 | **Every member of a tenant read every offline conversion, with its email and phone snapshots** | offline conversion · privacy | **High** | R | 6 | M | ✅ | **✅ FIXED 2026-12-01 (CRM SPEC-350, `20261201100000`).** MEASURED on the local stack at `98885f1` (279 migrations): `public.offline_conversions` held one policy, `tenant_isolation`, whose only condition is the tenant, so an `employee` with no marketing charge read every conversion row, including `customer_email` and `customer_phone`; found by the SPEC-347 sandbox and recorded there. Its writes already cost MANAGE_MARKETING_CAMPAIGN (`app.guard_write_capability`), so the read was the wider door. Latent: Primary holds no conversion. Repair: `tenant_isolation` is replaced by `scope_isolation`, the read-scope pattern of `202607051400`: the tenant, and VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN (held by the system roles ceo and owner). The three SECURITY DEFINER readers owned by `postgres` are not reached by the policy and are unchanged; `app.lead_timeline` (invoker) no longer shows conversion events to a member without a marketing charge, which is the boundary intended. `offline_conversion_deliveries` holds no personal data and is unchanged. Guard: `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` (an employee reads no conversion and no snapshot, a marketing holder reads them, another tenant never does) and `verify_database.sql` CHECK 5c, which now counts 22 `scope_isolation` policies | — | SPEC-350-task-hands-keyed-writes-and-conversion-reads-are-bounded | 11-29 | 12-01 |
   ```

   d) immediately after the line
   ```text
   | TASK-4 | **A task could be moved out of its supervising queue without ASSIGN_TASK: TASK-1 charged the change of owner at the table door, not the change of department or branch** | authorization · supervision | Medium | R | 6 | A | ✅ | **✅ FIXED 2026-09-27 (SPEC-230, `20260927130000`), DEPLOYED to Primary under separate exact-byte owner authorization. The fresh Primary ledger, function surface and all ten structural surfaces match local, and the installed guard is byte-identical to the local definition.** **The rule** is the repository's own, stated twice. A task's accountable owner is the NOT NULL triple `owner_user_id`, `owner_department_id`, `owner_branch_id`; `tasks.scope_isolation` supervises a task by the last two (VIEW_DEPARTMENT_TASK_QUEUE over the department, VIEW_BRANCH_DATA over the branch); and after creation the only RPC that moves any of the three, `app.assign_task`, charges ASSIGN_TASK. TASK-1 (`202607058600`) closed the table door with "a task changes hands only with authority", but its legal-writer enumeration and its condition covered `owner_user_id` alone. **MEASURED** on a clean reset at `3b4b5e4` in rolled-back transactions: an `employee` holding CREATE_TASK and COMPLETE_TASK and not ASSIGN_TASK, placed in Cairo / Cairo Sales, was refused `permission denied: ASSIGN_TASK` by `app.assign_task` naming itself in Giza / Giza Sales, then moved its own task there by a direct UPDATE of `owner_branch_id` and `owner_department_id`. Its department manager's view of the task went from 1 row to 0, the Giza branch manager gained it, and no event recorded the move. RLS WITH CHECK passed because the employee stays the owner (VIEW_ASSIGNED_TASKS); the same policy refuses moving a colleague's task, so the defect is hiding one's own work from one's supervisors. **Latent:** Primary held 0 tenants and 0 tasks when this was found. **Not an existing finding:** TASK-1 is fixed and fires on the owner only; TASK-2 is `assign_task`'s placement lookup. **The repair** widens TASK-1's own condition in `app.guard_task_reassignment()` to the owner triple and changes nothing else: same function, same BEFORE UPDATE trigger, same session-less exemption. `app.assign_task` already authorizes ASSIGN_TASK and `app.create_task` is INSERT-only, so both are unaffected; editing, re-prioritising, rescheduling, starting and completing one's own task keep their authority. Pinned by `134_task_queue_authority_test.sql`, whose mutation installs the pre-repair guard and watches the move land and the manager lose sight | — | SPEC-230-task-queue-authority | 09-27 | 09-27 |
   ```
   insert
   ```text
   | TASK-5 | **A task could be created into another member's hands, or another queue, without ASSIGN_TASK: TASK-4 charged the hands only on UPDATE** | authorization · supervision | **High** | R | 6 | M | ✅ | **✅ FIXED 2026-12-01 (CRM SPEC-350, `20261201100000`).** MEASURED on the local stack at `98885f1` (279 migrations): `app.guard_task_reassignment` fired BEFORE UPDATE only, so moving a task's hands cost ASSIGN_TASK (TASK-4), but `public.create_task` accepted any owner, department and branch in the tenant from any CREATE_TASK holder. Found by the SPEC-347 sandbox. Test 201 at 279: an `employee` created a task in another member's hands and one in a department it had left (both `SUCCESS` where `42501 permission denied: ASSIGN_TASK` was wanted); a task handed to a peer at birth was refused only by RLS, not by the authority rule. Latent: Primary holds no task. Repair: the same guard gains an INSERT branch and its trigger fires BEFORE INSERT OR UPDATE. At entry the hands are the caller's own when the owner is the caller and the department and branch are one of the caller's open assignments, which is what `app.create_task` defaults to; any other hands cost ASSIGN_TASK, as moving them does. The UPDATE branch, the session-less exemption and `app.create_task` are unchanged. Guard: `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql`, red before the repair (5 of the 7 assertions that ran failed, and the run stopped at the first keyed call) and 40 of 40 after; `134_task_queue_authority_test.sql` #16 now proves the RLS tenant wall with the ASSIGN_TASK holder, because the employee is refused earlier by this guard | — | SPEC-350-task-hands-keyed-writes-and-conversion-reads-are-bounded | 11-29 | 12-01 |
   ```

   e) replace the line
   ```text
   - **Resolution, 2026-11-30 (CRM SPEC-346, `20261129100000`):** one append-only tenant table, `idempotency_keys`, keyed by tenant, user and key, holds the operation, a SHA-256 digest of the request and the result id. Two SECURITY DEFINER helpers with no tenant argument are its only writers: `claim_idempotency_key` takes a transaction advisory lock on the caller's own key, refuses a key reused with another operation or request (22023) and returns the earlier result; `record_idempotency_key` records a result only when it belongs to the caller's tenant under the caller's attribution. `create_lead_once` and `record_lead_interaction_once` wrap the unchanged `app.create_lead` and `app.record_lead_interaction`; a null key calls the original exactly as before. RLS, the subscription write gate and `app.forbid_mutation` cover the table, and `anon` and `authenticated` hold no table privilege. Guard: Test 199 (replay, reuse, cross-user and cross-tenant keys, a forged mapping) and ten rounds of four overlapping sessions with one write per key. **Remaining rule:** a later mutating RPC takes `p_idempotency_key` in the contract that first exposes it to a client application. Trigger: that contract. Containment: until then the client sends no other data write; the FE-3 client calls `create_lead` and `record_lead_interaction` as data writes and `activate_membership`, which links only rows with no `auth_user_id`, so a repeat links nothing and returns the same memberships (`202607057800`). **Owner:** engineering.
   ```
   with
   ```text
   - **Resolution, 2026-11-30 (CRM SPEC-346, `20261129100000`):** one append-only tenant table, `idempotency_keys`, keyed by tenant, user and key, holds the operation, a SHA-256 digest of the request and the result id. Two SECURITY DEFINER helpers with no tenant argument are its only writers: `claim_idempotency_key` takes a transaction advisory lock on the caller's own key, refuses a key reused with another operation or request (22023) and returns the earlier result; `record_idempotency_key` records a result only when it belongs to the caller's tenant under the caller's attribution. `create_lead_once` and `record_lead_interaction_once` wrap the unchanged `app.create_lead` and `app.record_lead_interaction`; a null key calls the original exactly as before. RLS, the subscription write gate and `app.forbid_mutation` cover the table, and `anon` and `authenticated` hold no table privilege. Guard: Test 199 (replay, reuse, cross-user and cross-tenant keys, a forged mapping) and ten rounds of four overlapping sessions with one write per key. **Extension, 2026-12-01 (CRM SPEC-350, `20261201100000`):** the FE-4 workspace (SPEC-347) sends `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent` with no key, so a browser retry wrote a second row; SPEC-347 contained it with a time window in the interface. The same shape now covers them: the operation check accepts the four codes, `record_idempotency_key` maps each to a row the caller created (`created_by`), and `create_task_once`, `create_customer_once`, `add_customer_note_once` and `record_customer_consent_once` wrap the unchanged originals. `add_customer_contact_method` keeps no key: its duplicate check and the unique index `customer_contact_methods_unique_value_idx` already refuse a replay. Guard: Test 201 (replay, changed request, a key reused across operations, a forged mapping onto another member's row, a key from a caller with no membership, a null key), red at 279 migrations (`public.create_task` had no `p_idempotency_key`) and green at 280. **Remaining rule:** a later mutating RPC takes `p_idempotency_key` in the contract that first exposes it to a client application as a create. Trigger: that contract. Containment: the FE-4 client still sends `create_marketing_campaign` and `record_offline_conversion` with no key, each guarded in the interface by the time window SPEC-347 states, and its moves (`advance_lead`, `convert_lead`, `assign_task`, `advance_task`, `advance_marketing_campaign`, `assign_lead_round_robin`, `merge_customer_identity`) change a state a replay finds already changed; `activate_membership` links only rows with no `auth_user_id`, so a repeat links nothing and returns the same memberships (`202607057800`). **Owner:** engineering.
   ```

   The resulting file's Git blob is 95525d3e2234e2497416af510ba683e4a436bb94.

21. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-01 (CRM SPEC-350:`; if so record Already Applied when its Git blob is 69a85e5630707a9ee77b4a7592bfe0a9ed442581, and otherwise stop and report. Otherwise make exactly these 4 edits (the dated SPEC-350 header and the tasks, idempotency_keys and offline_conversions rows), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346 records `idempotency_keys`, the new DC-2 table, as AUDITED, so coverage is 79 of 79. `customers` gains CUST-18 and `leads` gains LEAD-7, both fixed; `lead_interactions` stays AUDITED-OPEN on LI-3 and notes LEAD-7 and DC-2.)
   ```
   with
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350: `tasks` gains TASK-5 and `offline_conversions` gains CONV-12, both fixed; `idempotency_keys` notes the four further DC-2 operations. Coverage stays 79 of 79 and no disposition changes.)

   Previously: 2026-11-30 (CRM SPEC-346 records `idempotency_keys`, the new DC-2 table, as AUDITED, so coverage is 79 of 79. `customers` gains CUST-18 and `leads` gains LEAD-7, both fixed; `lead_interactions` stays AUDITED-OPEN on LI-3 and notes LEAD-7 and DC-2.)
   ```

   b) replace the line
   ```text
   | `idempotency_keys` | **AUDITED** | ADVERSARIAL | `SPEC-346-the-fe3-client-writes-are-carried-and-built` | DC-2 | `199_a_client_write_is_applied_once_test.sql` (38 assertions; TENANT, AUTH, STATE, INPUT, CONCURRENCY and BUSINESS declared) proves that `anon` and `authenticated` hold no read or write door on the table, a key is scoped to its own tenant and member, UPDATE and DELETE are refused on every door, a replayed key returns the first result and writes nothing, a key reused with another operation or request is refused (22023), and a forged mapping to another member's row is refused. Born with the table, in the contract that adds it. |
   ```
   with
   ```text
   | `idempotency_keys` | **AUDITED** | ADVERSARIAL | `SPEC-346-the-fe3-client-writes-are-carried-and-built` | DC-2 | `199_a_client_write_is_applied_once_test.sql` (38 assertions; TENANT, AUTH, STATE, INPUT, CONCURRENCY and BUSINESS declared) proves that `anon` and `authenticated` hold no read or write door on the table, a key is scoped to its own tenant and member, UPDATE and DELETE are refused on every door, a replayed key returns the first result and writes nothing, a key reused with another operation or request is refused (22023), and a forged mapping to another member's row is refused. Born with the table, in the contract that adds it. CRM SPEC-350 (2026-12-01) extends the operation check to `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent`; `201_...` proves replay, a changed request, a key reused across operations and a forged mapping for each. |
   ```

   c) replace the line
   ```text
   | `offline_conversions` | **PARTIAL** | ADVERSARIAL | `SPEC-240-a-google-ads-call-qualifies-as-a-phone-call` | CONV-6, CONV-7, CONV-8 | Provenance and tenant isolation were swept and **CONV-6** closed: `source_event_seq` is platform-written, and `119_conversion_provenance_is_platform_written_test.sql` pins it with 16 assertions and an in-file mutation control. Two axes remain unswept by choice and are named here rather than registered, because neither was classified in this slice: signed-in writes by an authorised MANAGE_MARKETING_CAMPAIGN holder to the identity snapshot, value and time after creation (`64_...` pins value updates as intended), and creation-event parity for direct-DML rows. **2026-09-28 (SPEC-233):** `137_conversion_sources_reach_the_pipeline_test.sql` drives `qualified_lead`, `booking_created`, `payment_received` and `ticket_issued` from `app.advance_lead`, `app.create_booking`, `app.record_payment` and `app.advance_booking` through the real mapper and claim — once per source event, identity snapshotted, a denied-consent conversion created and never claimed, a qualified lead with no click not a conversion — and CONV-7 is repaired with an in-file mutation. The direct-DML parity axis is now measured and recorded as **CONV-8**, OPEN. Still unswept: the delivery half (`offline_conversion_deliveries`, claim and ack). **2026-09-28 (SPEC-237):** `139_qualified_lead_and_booking_are_recorded_on_every_door_test.sql` closes CONV-8 for `lead_qualified` and `booking_created` — one trigger-produced event per act on the RPC, table and platform doors, each reaching the mapper once, with an in-file mutation — and `137_...` 15-16 now assert the repaired behaviour. The remaining creation-event axes are PAY-3 (`payment_recorded`) and BOOK-10 (`booking_issued`). **2026-09-28 (SPEC-238):** PAY-3 is closed — a door payment reaches `payment_received` once through the invoice it paid or the booking it names, and a supplier payment never does (`140_...`). The remaining creation-event axis is BOOK-10 (`booking_issued`). **2026-09-29 (SPEC-239):** BOOK-10 is closed — an issuance on any legal door records one `booking_issued` and reaches `ticket_issued` once, and a booking can no longer be born `issued` (`141_...`). Every creation-event axis is closed; the delivery half remains (PH8-4, PH8-9, the workflow). **2026-09-29 (SPEC-240):** PH8-4 is closed — a first-touch Google Ads call qualifies as `qualified_phone_call` instead of `qualified_lead`, with or without a click, and is claimed only on its customer's recorded consent and with something to match on (`142_a_google_ads_call_qualifies_as_a_phone_call_test.sql`). The delivery half remains (PH8-9, the workflow) |
   ```
   with
   ```text
   | `offline_conversions` | **PARTIAL** | ADVERSARIAL | `SPEC-240-a-google-ads-call-qualifies-as-a-phone-call` | CONV-6, CONV-7, CONV-8, CONV-12 | Provenance and tenant isolation were swept and **CONV-6** closed: `source_event_seq` is platform-written, and `119_conversion_provenance_is_platform_written_test.sql` pins it with 16 assertions and an in-file mutation control. Two axes remain unswept by choice and are named here rather than registered, because neither was classified in this slice: signed-in writes by an authorised MANAGE_MARKETING_CAMPAIGN holder to the identity snapshot, value and time after creation (`64_...` pins value updates as intended), and creation-event parity for direct-DML rows. **2026-09-28 (SPEC-233):** `137_conversion_sources_reach_the_pipeline_test.sql` drives `qualified_lead`, `booking_created`, `payment_received` and `ticket_issued` from `app.advance_lead`, `app.create_booking`, `app.record_payment` and `app.advance_booking` through the real mapper and claim — once per source event, identity snapshotted, a denied-consent conversion created and never claimed, a qualified lead with no click not a conversion — and CONV-7 is repaired with an in-file mutation. The direct-DML parity axis is now measured and recorded as **CONV-8**, OPEN. Still unswept: the delivery half (`offline_conversion_deliveries`, claim and ack). **2026-09-28 (SPEC-237):** `139_qualified_lead_and_booking_are_recorded_on_every_door_test.sql` closes CONV-8 for `lead_qualified` and `booking_created` — one trigger-produced event per act on the RPC, table and platform doors, each reaching the mapper once, with an in-file mutation — and `137_...` 15-16 now assert the repaired behaviour. The remaining creation-event axes are PAY-3 (`payment_recorded`) and BOOK-10 (`booking_issued`). **2026-09-28 (SPEC-238):** PAY-3 is closed — a door payment reaches `payment_received` once through the invoice it paid or the booking it names, and a supplier payment never does (`140_...`). The remaining creation-event axis is BOOK-10 (`booking_issued`). **2026-09-29 (SPEC-239):** BOOK-10 is closed — an issuance on any legal door records one `booking_issued` and reaches `ticket_issued` once, and a booking can no longer be born `issued` (`141_...`). Every creation-event axis is closed; the delivery half remains (PH8-4, PH8-9, the workflow). **2026-09-29 (SPEC-240):** PH8-4 is closed — a first-touch Google Ads call qualifies as `qualified_phone_call` instead of `qualified_lead`, with or without a click, and is claimed only on its customer's recorded consent and with something to match on (`142_a_google_ads_call_qualifies_as_a_phone_call_test.sql`). The delivery half remains (PH8-9, the workflow) **2026-12-01 (CRM SPEC-350, `20261201100000`):** the read axis is closed as **CONV-12**: `tenant_isolation` is replaced by `scope_isolation`, so a row and its email and phone snapshots are read only under VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN; `201_...` pins it. |
   ```

   d) replace the line
   ```text
   | `tasks` | AUDITED | ADVERSARIAL | `SPEC-230-task-queue-authority` | TASK-4, ENTRY-1, ARCH-2 | `134_task_queue_authority_test.sql` proves that an employee holding CREATE_TASK and COMPLETE_TASK but not ASSIGN_TASK is refused moving its own task's department, branch or both at the table, as `app.assign_task` refuses it, and the task stays in its department manager's queue; handing it to a colleague stays refused (TASK-1). The owner still edits, re-prioritises, reschedules and starts its own task, an ASSIGN_TASK holder moves it on both doors, and the session-less platform path is exempt. Another tenant can be neither planted into nor updated, DELETE has no grant, a trainee cannot create, an `aal1` owner is refused step-up at the table, and a user denied COMPLETE_TASK is refused completion on both doors. An installed/restored pre-repair guard lets the move land and the manager lose sight. For the `tasks` member of **ENTRY-1**, CRM SPEC-318 (migration `20261119112137`, verified on Platinum Primary) adds the INSERT guard and Test 134 proves refusal of `completed` and `cancelled`, ordinary open creation and absence of rejected rows. CRM SPEC-319 closes the task ARCH-2 member. Tests 134 and 182 prove archive refusal, absence of the refused row and server attribution, with migration `20261119203357` and verified Platinum Primary parity. Swept and classified as non-defects: nothing outside the three task RPCs reads a task and no table references one; `completed_at` is caller-writable at the table and read by nothing; a department-queue member working a colleague's queued task is what both doors allow (`app.advance_task` checks no ownership); direct creation and transitions emit no task event, CAMP-4's shape, and nothing reads task events; `created_at` is SPEC-216's schema-wide question; the related-entity reference is existence-checked in the row's own tenant |
   ```
   with
   ```text
   | `tasks` | AUDITED | ADVERSARIAL | `SPEC-230-task-queue-authority` | TASK-4, TASK-5, ENTRY-1, ARCH-2 | `134_task_queue_authority_test.sql` proves that an employee holding CREATE_TASK and COMPLETE_TASK but not ASSIGN_TASK is refused moving its own task's department, branch or both at the table, as `app.assign_task` refuses it, and the task stays in its department manager's queue; handing it to a colleague stays refused (TASK-1). The owner still edits, re-prioritises, reschedules and starts its own task, an ASSIGN_TASK holder moves it on both doors, and the session-less platform path is exempt. Another tenant can be neither planted into nor updated, DELETE has no grant, a trainee cannot create, an `aal1` owner is refused step-up at the table, and a user denied COMPLETE_TASK is refused completion on both doors. An installed/restored pre-repair guard lets the move land and the manager lose sight. For the `tasks` member of **ENTRY-1**, CRM SPEC-318 (migration `20261119112137`, verified on Platinum Primary) adds the INSERT guard and Test 134 proves refusal of `completed` and `cancelled`, ordinary open creation and absence of rejected rows. CRM SPEC-319 closes the task ARCH-2 member. Tests 134 and 182 prove archive refusal, absence of the refused row and server attribution, with migration `20261119203357` and verified Platinum Primary parity. Swept and classified as non-defects: nothing outside the three task RPCs reads a task and no table references one; `completed_at` is caller-writable at the table and read by nothing; a department-queue member working a colleague's queued task is what both doors allow (`app.advance_task` checks no ownership); direct creation and transitions emit no task event, CAMP-4's shape, and nothing reads task events; `created_at` is SPEC-216's schema-wide question; the related-entity reference is existence-checked in the row's own tenant. CRM SPEC-350 (2026-12-01, `20261201100000`) closes **TASK-5**: the same guard fires on INSERT too, so a CREATE_TASK holder without ASSIGN_TASK creates a task only in its own hands (itself as owner, in one of its open assignments), and `create_task` takes an idempotency key (DC-2); `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` pins both, and Test 134 #16 proves the tenant wall with the ASSIGN_TASK holder |
   ```

   The resulting file's Git blob is 69a85e5630707a9ee77b4a7592bfe0a9ed442581.

22. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-350 pre-deploy verification.`; if so record Already Applied when its Git blob is 3b2638f64ea5391c915a01552b0ff3b9d49f6f7d, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 280, Platinum Primary verified separately at 279), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 279 migrations** (latest `20261129110000`), ledger `9b97b19dfda5f70ef846f12a4823f8bc`. full-function-surface hash `71fddeed6081988640400a577eb14a46` (362 functions), structural-surface hash `cce69f3b25d56d7b2e255b52f4e9d8a7` (3,224 objects). All ten surfaces match. Ledger read FROM Primary 2026-11-30. **80 client RPCs**. Suite **200 files / 4018 assertions**.
   ```
   with
   ```text
   Live state: SPEC-350 pre-deploy verification. **Repository and local stack at 280 migrations** (latest `20261201100000`), ledger `cf9420a11f521327a290015c10042c9a`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 279 migrations** (latest `20261129110000`), with the SPEC-350 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **80 client RPCs**. Suite **201 files / 4058 assertions**.
   ```

   The resulting file's Git blob is 3b2638f64ea5391c915a01552b0ff3b9d49f6f7d.

23. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 79 public tables, API generation and Git blob comparison with Step 18. Verify 280 migrations, latest `20261201100000`, fingerprint `cf9420a11f521327a290015c10042c9a`, 201 files and 4058 assertions. Compare the catalog against the isolated evidence. Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 279 migrations, latest `20261129110000`, fingerprint `9b97b19dfda5f70ef846f12a4823f8bc`, the target absent and certified Primary parity. Preserve scoped baseline row counts for `tasks`, `idempotency_keys`, `customers`, `customer_notes`, `customer_consents` and `offline_conversions`, fresh lock evidence and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route. While these measurements agree, the manifest keeps the pre-deploy Live state of Step 22. Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal. The real implementation commit and DONE belong after the Primary readback, parity and record updates.

24. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261201100000`. Afterward verify the expected ledger row, the trigger, the four doors, the keyed signatures and grants, the `scope_isolation` policy, the catalog fingerprints and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

25. **Record verified closure and resolve RECOVER-1.** From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method, replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash` carrying the matched hashes and their counts, retain the suite count and regenerate discovery. No other payload file changes after Step 22. Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

26. **Verify and release through the native lifecycle.** Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence. Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`. Make no Founder Secondary write, `supabase config push`, deployment or key change. Set `Last Completed: **SPEC-350: The task hands, keyed writes and conversion reads are bounded.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The FE-4 database migration exists exactly. `check: blob supabase/migrations/20261201100000_task_hands_keyed_writes_and_conversion_reads_are_bounded.sql fe404efbd8c09d4db6238bf5f8ac5b5fdb1d7782`
- [x] The TASK-5, DC-2 and CONV-12 regression test exists exactly. `check: blob supabase/tests/201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql a1230c1a36f77b91c975380dde428776adb27149`
- [x] The task queue test meets the table door. `check: blob supabase/tests/134_task_queue_authority_test.sql 7b2e9d3f92dc8f1880e48156b71a25b94b34176b`
- [x] The DATABASE smoke counts the scoped conversion policy. `check: blob scripts/verify_database.sql 7c9e8b737a8d9a5e97715375fcbfd874aac2761d`
- [x] The database types exist exactly. `check: blob apps/web/src/lib/database.types.ts 93ab25080524ebdc9986af31f96a04695ae56d37`
- [x] The form parsing exists exactly. `check: blob apps/web/src/lib/crm-forms.ts aa9ae8a29e774f86233ba75ec8dbf3086e7b4b94`
- [x] The form parsing tests exist exactly. `check: blob apps/web/src/lib/crm-forms.test.ts 5aefcc768d98bd0c48298d0b76974e0989babd4f`
- [x] The CRM data-access module exists exactly. `check: blob apps/web/src/lib/crm.ts f54f380665a6848c75b4332c398b1bb0be6cea94`
- [x] The CRM write actions exist exactly. `check: blob apps/web/src/app/actions/crm.ts 79151d1f2bb5420d7ea590c1840dd2043309a34e`
- [x] The write forms exist exactly. `check: blob apps/web/src/components/crm/write-forms.tsx a51a563d5dfde436a3f080ef345837fc6a7aea2a`
- [x] The task list exists exactly. `check: blob apps/web/src/components/crm/task-list.tsx 367967f36ae6459850510f29ba207ea677dfc0e6`
- [x] The customer detail page exists exactly. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 7db7bb658ab225d1229f05efbb3a02e526a65441`
- [x] The new-customer page exists exactly. `check: blob apps/web/src/app/[locale]/app/customers/new/page.tsx 7189e347dc5fffcac1a7970922bc1bb0da6ae016`
- [x] The task page exists exactly. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx 9668e4d2493dde50b98901f691ebab4de3a5449d`
- [x] The end-to-end fixtures exist exactly. `check: blob apps/web/e2e/fixtures.ts 859e1fb40348f8a01a8597d850f4c1ea0a55649d`
- [x] The end-to-end staff accounts exist exactly. `check: blob apps/web/e2e/staff.ts d765eea4e6645fae7906d89a52b80d6b782c07df`
- [x] The end-to-end support exists exactly. `check: blob apps/web/e2e/support.ts 60befcec87551cd42428a4d3e614d92d1a2d2258`
- [x] The generated API reports only the expected rows. `check: blob reports/master/MASTER_API_CONTRACT.md 4226167877ca8447bcddd4c80f94aa657d733c18`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 7649e66b23a81acafa69fe44e06df2e17d9da080`
- [x] The gap register records TASK-5, DC-2 and CONV-12. `check: blob reports/master/MASTER_GAP_REGISTER.md 95525d3e2234e2497416af510ba683e4a436bb94`
- [x] The disposition records the changed rows. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 69a85e5630707a9ee77b4a7592bfe0a9ed442581`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @98885f160471824044bbab888860b8dbecc266b4`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @98885f160471824044bbab888860b8dbecc266b4`
- [x] The root package manifest is unchanged. `check: same package.json @98885f160471824044bbab888860b8dbecc266b4`
- [x] The root lockfile is unchanged. `check: same package-lock.json @98885f160471824044bbab888860b8dbecc266b4`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @98885f160471824044bbab888860b8dbecc266b4`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @98885f160471824044bbab888860b8dbecc266b4`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @98885f160471824044bbab888860b8dbecc266b4`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @98885f160471824044bbab888860b8dbecc266b4`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @98885f160471824044bbab888860b8dbecc266b4`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @98885f160471824044bbab888860b8dbecc266b4`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @98885f160471824044bbab888860b8dbecc266b4`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @98885f160471824044bbab888860b8dbecc266b4`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @98885f160471824044bbab888860b8dbecc266b4`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **201 files / 4058 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; TASK-5 and CONV-12 are closed and DC-2 is extended per item with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 120 end-to-end runs with zero axe violations against the local stack) pass in the native Finish; nothing is deployed beyond the one approved migration.

## Execution Log

None.


### 2026-12-01 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Gate 1: native recorded Gate 1 evidence names this exact Draft's SHA-256 45198C2CC769B29CC238EE4EBE420BFBC140EEB6B890AFDA8C56441C7F9262A6; the baseline HEAD was 98885f160471824044bbab888860b8dbecc266b4 and all 20 source anchors matched there; Draft allocated as 926ae7f and approved as 3fd38ed with APPROVAL_EVIDENCE: PASS.
- Step 1 Applied: `supabase/migrations/20261201100000_task_hands_keyed_writes_and_conversion_reads_are_bounded.sql` edited exactly as the step states; blob fe404efbd8c09d4db6238bf5f8ac5b5fdb1d7782 (357 insertions, 0 deletions (created)).
- Step 2 Applied: `supabase/tests/201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` edited exactly as the step states; blob a1230c1a36f77b91c975380dde428776adb27149 (199 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/134_task_queue_authority_test.sql` edited exactly as the step states; blob 7b2e9d3f92dc8f1880e48156b71a25b94b34176b (5 insertions, 2 deletions).
- Step 4 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 7c9e8b737a8d9a5e97715375fcbfd874aac2761d (2 insertions, 2 deletions).
- Step 5 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 93ab25080524ebdc9986af31f96a04695ae56d37 (4 insertions, 4 deletions).
- Step 6 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob aa9ae8a29e774f86233ba75ec8dbf3086e7b4b94 (32 insertions, 22 deletions).
- Step 7 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 5aefcc768d98bd0c48298d0b76974e0989babd4f (29 insertions, 36 deletions).
- Step 8 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob f54f380665a6848c75b4332c398b1bb0be6cea94 (1 insertions, 19 deletions).
- Step 9 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 79151d1f2bb5420d7ea590c1840dd2043309a34e (10 insertions, 17 deletions).
- Step 10 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob a51a563d5dfde436a3f080ef345837fc6a7aea2a (13 insertions, 13 deletions).
- Step 11 Applied: `apps/web/src/components/crm/task-list.tsx` edited exactly as the step states; blob 367967f36ae6459850510f29ba207ea677dfc0e6 (3 insertions, 3 deletions).
- Step 12 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob 7db7bb658ab225d1229f05efbb3a02e526a65441 (6 insertions, 3 deletions).
- Step 13 Applied: `apps/web/src/app/[locale]/app/customers/new/page.tsx` edited exactly as the step states; blob 7189e347dc5fffcac1a7970922bc1bb0da6ae016 (3 insertions, 3 deletions).
- Step 14 Applied: `apps/web/src/app/[locale]/app/tasks/page.tsx` edited exactly as the step states; blob 9668e4d2493dde50b98901f691ebab4de3a5449d (2 insertions, 1 deletions).
- Step 15 Applied: `apps/web/e2e/fixtures.ts` edited exactly as the step states; blob 859e1fb40348f8a01a8597d850f4c1ea0a55649d (10 insertions, 1 deletions).
- Step 16 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob d765eea4e6645fae7906d89a52b80d6b782c07df (14 insertions, 2 deletions).
- Step 17 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 60befcec87551cd42428a4d3e614d92d1a2d2258 (3 insertions, 0 deletions).
- Step 18 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 4226167877ca8447bcddd4c80f94aa657d733c18 (2 insertions, 2 deletions).
- Step 19 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 7649e66b23a81acafa69fe44e06df2e17d9da080 (3 insertions, 1 deletions).
- Step 20 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 95525d3e2234e2497416af510ba683e4a436bb94 (7 insertions, 3 deletions).
- Step 21 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 69a85e5630707a9ee77b4a7592bfe0a9ed442581 (6 insertions, 4 deletions).
- Step 22 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (pre-deploy Live state, blob 3b2638f64ea5391c915a01552b0ff3b9d49f6f7d); Step 25 then replaced that Live state with the verified 280 state, committed blob f68dc88ff3d01b78a3124d1a4c279355b8a1807f (1 insertions, 1 deletions against the Approve commit).
- Step 23 Applied: native DATABASE readiness passed (pgTAP 201 files / 4058 twice, HTTP 35/0, smoke ALL CHECKS at 79 public tables); local ledger 280 / 20261201100000 / cf9420a11f521327a290015c10042c9a; generated API contract blob 4226167877ca8447bcddd4c80f94aa657d733c18 equals Step 18; Primary read-only preflight 279 / 20261129110000 / 9b97b19dfda5f70ef846f12a4823f8bc, target absent, the six scoped tables 0 rows, no scoped locks; consistency guard reported only RECOVER-1.
- Step 24 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256, 20261201100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 5441b5074aaa9c2a855cb1044bbb05b0; the connector version renamed by the guarded block); post-deploy ledger 280 / 20261201100000 / cf9420a11f521327a290015c10042c9a, the scoped facts and all ten ACL parity surfaces plus combined 3a40775ba4a659c1320acdbd3b0056cf (3228) equal the local 280 state; three untouched functions differ only in raw source text (CR bytes and comments of an earlier transcription), equal when normalized. Founder Secondary untouched.
- Step 25 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 280-entry ledger read from Primary (fingerprint cf9420a11f521327a290015c10042c9a), function surface 3eb07b186ed61d85d2af37972a882205 (366) and structural surface 3a40775ba4a659c1320acdbd3b0056cf (3228), blob 1474293cc03e5b3222108e4a5c227a425f90eb0b (11 insertions, 10 deletions); the manifest Live state carries the native fields; repository consistency CLEAN (RECOVER-1 resolved), parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0; the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-01 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-350 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner order of 2026-11-30 to continue the whole frontend roadmap so the owner can test the CRM (owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the frontend delegation to a complete local prototype (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 45198C2CC769B29CC238EE4EBE420BFBC140EEB6B890AFDA8C56441C7F9262A6, Git blob 11b76961790bf0a50e5bfba1dc31e692d3846e0a, CRM baseline 98885f1 (SPEC-349 Complete, bound and released). Closes the three database obligations SPEC-347 recorded (TASK-5, DC-2 for four writers, CONV-12) in one migration 20261201100000 with its pgTAP test and the apps/web keyed forms. Native isolated Approve 5b2b1da (20 source anchors match), the implement replayed the literal steps (files: 22, mismatches: 0), the product criterion checks on the rehearsal tree passed 35 of 35, the local stack suite pgTAP 201 files 4058 tests and Playwright 120 of 120 passed on the prototype, and the isolated implement commit was refused only by RECOVER-1 for the one undeployed migration (sandbox-implement-consistency.log SHA-256 44308d1095e00e937e93943056fa56ae5a24b5bb2d607e9bf26aa8993115b49d; prototype final-tree log SHA-256 bdd1a734c5e20920f6a4fad594930fb79ba116c346f32268013cd829e6ec50b6). This record is Gate 1 only; Gate 2 is decided in GATE2-SPEC-350-DELEGATED.md under the standing Gate 2 words after the Step 23 readiness and a live Primary preflight. Immediately before allocation the hash, the Draft blob 11b76961790bf0a50e5bfba1dc31e692d3846e0a, all 20 source anchors, the baseline HEAD 98885f160471824044bbab888860b8dbecc266b4 against refreshed origin/main 98885f160471824044bbab888860b8dbecc266b4 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 926ae7f. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 45198C2CC769B29CC238EE4EBE420BFBC140EEB6B890AFDA8C56441C7F9262A6, allocated blob 11b76961790bf0a50e5bfba1dc31e692d3846e0a, the 21 literal outputs (the migration, its pgTAP test, the adjusted task queue test, the DATABASE smoke, the regenerated types, the apps/web forms, actions and pages, the three e2e support files and the four master registers, each Git blob equal to the Draft's), the manifest rewritten from the live Primary readback, regenerated discovery (ai-map.json, repository-index.md), the 13 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 68305432935db89fa967b3bb4cd147051621f39034847b38c3dc3f2ec0d15828, finishHead b32497c7b7bc4e5a4c1ed9beb2965db07519a66b, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 68305432935db89fa967b3bb4cd147051621f39034847b38c3dc3f2ec0d15828 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 98885f160471824044bbab888860b8dbecc266b4 (SPEC-349 Complete and released; CRM main at 98885f1).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-gate2-standing-when-agent-and-constitution-yes.txt`, SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE: every Gate 2 is approved once the agent's and the constitution's recommendations both say yes and pass.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-30 ~13:52 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-crm-frameworks-ads-funnels-developer-account.txt`, SHA-256 2D721D85217B5BC255A7AA15B14A4E105840E752C57BCF9DF4460F4E64F3A0FD: established CRM frameworks, a one-click Arabic and English switch at the top, standard settings and the Google Ads call-quality loop.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-writes-approved-adversarial-assessment.txt`, SHA-256 80709C73724555176CF1B819F066897C8CA3D1DE5D25A0D913A47321B3A4F290: writes on the local stack only, with the adversarial assessment confined to local or disposable sandboxes.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: SPEC-347's committed text names SPEC-348 for this database contract, and the native Gate reserves every identifier in tracked text (`SPEC_ID_ALREADY_USED`), so this contract takes SPEC-350 and carries the three obligations SPEC-347 named under SPEC-348. That committed text is not edited.

Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec350/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/134_task_queue_authority_test.sql` | `a8c0ef7d4a916bfbcef68668691b4028a0d8c27a` |
| `scripts/verify_database.sql` | `77c8c4a6de008161948d350dc705d122477aa6fe` |
| `apps/web/src/lib/database.types.ts` | `7d72d485f0eadfc351b7dda963154b1975842440` |
| `apps/web/src/lib/crm-forms.ts` | `2accc624a00c38a678075c39f5f38661fec43038` |
| `apps/web/src/lib/crm-forms.test.ts` | `d26bd633173a3360d85d9db78b015b07de334046` |
| `apps/web/src/lib/crm.ts` | `207c28884791af05a6d585f2192c9fd6768e1d8f` |
| `apps/web/src/app/actions/crm.ts` | `30d46d085c2458467437852b4b703777f9324207` |
| `apps/web/src/components/crm/write-forms.tsx` | `f3fef089645f5b2be9065902e149ad506cafdd24` |
| `apps/web/src/components/crm/task-list.tsx` | `dc22ea6a38ca2ff519c97da4ebb35e66dab5a5a7` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `060839c9dc316229800024763f6456bef9e03531` |
| `apps/web/src/app/[locale]/app/customers/new/page.tsx` | `56847dfc1b81f9b7b6fe2a5235d721eb98dd9198` |
| `apps/web/src/app/[locale]/app/tasks/page.tsx` | `cf160918ac852a5a1338cb89bfe2d4008ff96c32` |
| `apps/web/e2e/fixtures.ts` | `34b9482d59b59bf980aec3c6149c04c018555726` |
| `apps/web/e2e/staff.ts` | `d09a9ca9c9bc38700cc42036c6d27b26155dbe75` |
| `apps/web/e2e/support.ts` | `15165c5082d0d272f32fbd18a4005345fb50c58d` |
| `reports/master/MASTER_API_CONTRACT.md` | `67a1f6864c95f228fba6e16609e9bcfa6a097ded` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `92fd7ce0d1e44d60ca6ffbaace7b74d6233a04dc` |
| `reports/master/MASTER_GAP_REGISTER.md` | `fe47bbceeb71aec66a08df7e2914d019b625759e` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `c4bd865b0036b53dfa517b22b3709e27269adcbc` |
| `_ORVION_CANONICAL/manifest.md` | `adf17720ca031d186e04c2bcc8d6e2932ecb1573` |
