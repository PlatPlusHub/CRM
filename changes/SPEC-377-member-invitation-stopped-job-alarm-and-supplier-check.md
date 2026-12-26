# Change Request — SPEC-377

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Let an administrator invite a member to sign in, report a scheduled job that stopped, and ask before a trip whether the supplier
confirmed, as one change of 34 paths (27 changed, 7 new, none deleted). It adds:

- "Send invitation" on the page of a member who has no sign-in: one e-mail, a link, the member chooses a password. No administrator
  sees a password or a link;
- an optional note, at most 500 characters, when a member is suspended or the suspension is lifted; it is kept on the status change
  and on the logged event;
- two more findings in `scheduled_job_health()`: a job whose latest runs failed, and a job that no longer starts; and a daily cleanup
  that keeps seven days of the scheduler's run history;
- the Edge Function `job-health`, which answers only yes (200) or no (503);
- one more line on the departure checklist: a service not confirmed, or a hotel without its confirmation number.

No table, column, policy or permission key is added, and no hosted setting changes.

## Business Reason

The owner said on 2026-12-23 that account e-mails must work before launch if they are easy to add, and asked for features that serve
the booking and employee workflow and the customer. The readiness review found that a member cannot get a first sign-in (B2) and that
nobody learns of a stopped job (B5) (Workbench `data/records/batch6/fe4/portfolio/R2-READINESS.md`). The Supplier line is a recorded
decision (Workbench `data/decisions-inbox.md` item 19).

## Risks

The three migrations change live objects:

- `20261224100000`: adds the event code `user_invited`; replaces the check `user_security_requests_action_check` with one that also allows `invite`; drops the two-argument `request_user_security_action` in `app` and `public` and creates the three-argument form, with execute revoked from `public` and `anon` and granted to `authenticated`;
- `20261224110000`: replaces the body of `app.scheduled_job_health()` and adds the scheduled job `job-history-cleanup`;
- `20261224120000`: replaces the body of `app.booking_departure_checklist(uuid)`, with execute revoked from `public` and `anon` and granted to `authenticated`.

It moves pinned facts:

- the catalog keeps 82 types and goes from 695 to 696 values;
- 95 public tables, 78 permissions and 323 `role_permissions` rows stay;
- test 223 grows from plan 121 to plan 130.

No row is rewritten and no table or column is dropped.

- The invitation is safe only while the hosted project confirms e-mail addresses. A stranger who signs up first with a member's address
  is answered by replacing the password before the mail goes out; if any step fails, no mail is sent.
- While public sign-up is open, a later sign-up kills the first link; the administrator invites again. Closing sign-up needs the owner.
- The order is fixed: migration, Edge Function, web app. The function already deployed keeps working in between, because the new
  argument is optional.
- `job-health` checks no caller, by design. It never says which job, how many, which company or what error; those go to its log. It
  keeps one verdict a minute, so repeated calls do not reach the database.
- Reading the scheduler's history took 1,041 ms over 197,447 rows. The function is deployed only after the first cleanup has run.
- A new daily job is reported until its first run. After a fresh database every job is, for the same reason.
- The agenda's count of open checks rises for trips with an unconfirmed service. That is the purpose.

Known limits, Workbench `data/records/batch6/fe4/spec377/DECISION-SPEC-377.md` item 8: nothing hosted is proven, and a real invitation e-mail waits for the mail service and its own gate. Owner: the project owner. Trigger: the hosting step. Containment: the invitation fails closed and the administrator sees it.

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-376 (Complete and released at ac454eb330d4e70236d199abbbcefc9b15930b14), SPEC-374 (person status functions), and the released `user-security` function, departure checklist and scheduled jobs. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check.md`
- `supabase/migrations/20261224100000_invite_a_member_to_sign_in.sql`
- `supabase/migrations/20261224110000_a_stopped_job_is_reported.sql`
- `supabase/migrations/20261224120000_the_departure_checklist_asks_about_the_supplier.sql`
- `supabase/tests/230_invite_a_member_to_sign_in_test.sql`
- `supabase/tests/231_a_stopped_job_is_reported_test.sql`
- `supabase/functions/job-health/index.ts`
- `supabase/templates/invite.html`
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`
- `scripts/verify_database.sql`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/mfa.ts`
- `apps/web/src/lib/mfa.test.ts`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/app/actions/auth.ts`
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`
- `apps/web/src/app/[locale]/auth/confirm/page.tsx`
- `apps/web/src/components/auth/recovery-forms.tsx`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/e2e/admin.spec.ts`
- `apps/web/e2e/auth.spec.ts`
- `supabase/config.toml`
- `supabase/functions/user-security/index.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `_ORVION_CANONICAL/manifest.md`
- `reports/evidence/primary-ledger-evidence.json`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/readiness_population.ps1`
- `.github/workflows/repository-consistency.yml`
- `package.json`
- `package-lock.json`
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9
- `ENGINEERING_METHOD.md` sections 2, 4 and 5
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `users`, `booking_items` and `events` rows
- `reports/master/MASTER_API_CONTRACT.md`
- `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`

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

Pass 1 Design: Thirty-four literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261224100000_invite_a_member_to_sign_in.sql`: the invitation: the event code, the action and the three-argument request function (`64292f7ee25cf52f0b09ce43028a58a864f3be9a`).
- `supabase/migrations/20261224110000_a_stopped_job_is_reported.sql`: the stopped-job alarm: failed and silent jobs in the health answer, and the history cleanup job (`ce9cde887dca5ca2e6a83e20431ee30a1dd0d472`).
- `supabase/migrations/20261224120000_the_departure_checklist_asks_about_the_supplier.sql`: the Supplier line of the departure checklist (`d01ada72817af800a1e06282291c013b88a64c80`).
- `supabase/tests/230_invite_a_member_to_sign_in_test.sql`: test 230: the invitation, its refusals and the suspension note (`7154a2355614cde5fe04a0cd495e2de321856756`).
- `supabase/tests/231_a_stopped_job_is_reported_test.sql`: test 231: healthy, failed and silent jobs, and who may read the answer (`84567d22b2a9f1a5d63335db27bd537ec76b3fe5`).
- `supabase/functions/job-health/index.ts`: the outside door that answers only healthy or not healthy (`fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d`).
- `supabase/templates/invite.html`: the invitation e-mail text (`acdc59ff2fc2b5abc6823abbf31525bdbbc75f3f`).
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`: test 223: nine more checks for the Supplier line (`bd98345a82eff1d621403001f6a9e706550b56f4`).
- `scripts/verify_database.sql`: the database smoke: 696 catalog values (`c4cc2d51a895a811901cfafbcf09814a84fdcfc0`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the account security events with the invitation (`015dd7010925a0402dc46f897acaecbe79194e8d`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: the invitation behind the member-management key (`3dc7f7351646fe80c6f0de26d673b6da1b073600`).
- `apps/web/messages/en.json`: the English texts (`65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229`).
- `apps/web/messages/ar.json`: the Arabic texts (`33798160aa32e7616997e0cac0c6749eeb39c9f9`).
- `apps/web/src/lib/crm-forms.ts`: the account-control form parser with the invitation and the suspension note (`d4be59e50a8a843bc2d912803e0d25bf62db083c`).
- `apps/web/src/lib/crm-forms.test.ts`: unit tests of the account-control form parser (`6c4edf6ffa81af9a40c935f5ef64d66aab9be259`).
- `apps/web/src/lib/crm.ts`: the member page data: who may be invited (`1682751aeb87d8461fb67b753db63ebe09006101`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`1a84e51d876062961b29ac1f987bf55b481f4211`).
- `apps/web/src/lib/mfa.ts`: the known kinds of e-mail link (`eb84183c17e013ce73db37d3a2995bb400da2a9e`).
- `apps/web/src/lib/mfa.test.ts`: unit tests of the link kinds (`03936f53606a5cc5b3e4a7054158e9c0f73f3a56`).
- `apps/web/src/app/actions/admin.ts`: the server action that asks for an account control (`a28aaa3055998ca64994596a67ea04b850e5d31c`).
- `apps/web/src/app/actions/auth.ts`: the server action that opens an e-mail link and sets the password (`83112669faaa1e30c97caafe17e34d2a0bcd916c`).
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`: the member page with the invitation (`7ca9b5f2bbac7698bbaa80189362ce79f03abf83`).
- `apps/web/src/app/[locale]/auth/confirm/page.tsx`: the confirm page for an invitation (`d73ec46efeeb49c20f64a13bdf3140a669903b7e`).
- `apps/web/src/components/auth/recovery-forms.tsx`: the confirm form with the text of each link kind (`b2e5c8590ee8c1216cef5847968fb6d82a51b0b3`).
- `apps/web/src/components/crm/admin-forms.tsx`: the invitation and the suspension note on the account form (`6540e01d512714819916ce4847f76e66ebb94a76`).
- `apps/web/e2e/admin.spec.ts`: browser tests of the member page (`a766924a6a9e8c5063e1ce79768a81e95d3f353f`).
- `apps/web/e2e/auth.spec.ts`: browser tests of the invitation link (`1a9af5657e06b13d1aeb0ed62d7393a5bb1d43d6`).
- `supabase/config.toml`: the local e-mail template and the outside door (`61bb39c043147f3a682d509611d919d4863d0c9e`).
- `supabase/functions/user-security/index.ts`: the account security function with the invitation (`45d94ee4289256f9046af29273e1f91446450883`).
- `reports/master/MASTER_API_CONTRACT.md`: the API contract: the three-argument request function (`b9e2c1a62bd61184817821fc3a21d3d03f0ddfac`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register (`a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition (`ce08ef27a74afdf13e27f4d7dea790edeb606b10`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the execution plan (`c0183f27ce5dec7787e5f8713c36e2424d18ead1`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 307 migrations and the measured suite (`7756135a52711b01e9fb0de72a33560c2d971ff7`).

The database decides whether an invitation or a suspension is allowed; the Edge Function acts only after that answer and is the only holder of the key.

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec377/DECISION-SPEC-377.md`.

Pass 2 Adversarial Review: The rejected alternatives:

- Auth's own bare invitation: a password that a stranger set earlier on the same address stays valid, reproduced on the local stack; here an unknown password is replaced first;
- a sign-up page: membership is given by an administrator, never claimed by a visitor;
- an alarm e-mail sent by the database: a stopped scheduler cannot report itself;
- a paid monitor or a new table: the scheduler already keeps the facts;
- a "confirmed by supplier" button: the status and the confirmation number already say it.

Other design choices:

- the outside door for job health answers only yes or no; the detail stays with the signed-in administrator;
- the Supplier line is a reminder, not a gate;
- the watcher that calls the outside door is left out, because it needs a hosted address; a lead type for personal data requests is left out, because it needs legal answers.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-25.

Mutation evidence, on the local stack, recorded in Workbench `data/records/batch6/fe4/spec377/DECISION-SPEC-377.md` item 9:

- invitation: 34 mutants killed, two of them by the older test 209, and 1 survives, judged equivalent;
- departure checklist: 21 of 21 killed;
- stopped-job alarm: 25 of 25 killed; no mutant was invalid.

On the local stack at `draft377` over `ac454eb`, 2026-12-25, item 9:

- the full pgTAP suite passes: 231 files / 5374 assertions, on tree `66ada8db2eec0aae878e169283c51720817abd9e`;
- the bound tree `8056f919dd909ef6cd4dad7ff32656e06a475d2d` differs from it by one surplus character removed in three document lines and by the place of two import lines in `apps/web/e2e/auth.spec.ts`; lint and the type check pass on the bound tree, and the browser suite runs on it in the rehearsal and the native Finish;
- on the earlier candidate tree `b48bfb3f`: 334 browser tests, 413 unit tests and 100 server-function checks pass;
- the e-mail and the scheduler are proven against local stand-ins only; nothing hosted is tested.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-25 at 20:09 UTC (`primary-preflight-read.log`):

- 304 migrations, latest `20261223100000`, fingerprint `ff13af9eac02750cd9385243637b59ea`, and no version from 20261224 on;
- 95 public tables, 82 catalog types, 695 values, 78 permissions and 323 `role_permissions` rows;
- `request_user_security_action` exists only with two arguments, and the check allows suspend, unsuspend, reset_password and reset_mfa;
- `tenants`, `users`, `events`, `booking_items` and `app.user_security_requests` hold 0 rows.

Recheck live at the deployment boundary.

Selected Version: SPEC-377; selected: the next unreserved number after SPEC-376, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `request_user_security_action` (new optional third argument) and the member status change it makes | Administrators; `user-security` | WRITE | Test 230: key, reach, self rule, limit, other company, existing sign-in, note kept and cleared. Existing callers unchanged: test 209, `verify_api_end_to_end.ps1`, `verify_storage_end_to_end.ps1` |
| Event list (`user_invited`) | Activity log, database verification | WRITE | `verify_database.sql` check 6b: 695 to 696 values |
| Event catalogue and permissions matrix | Agents and reviewers | WRITE | Read against the migration; the catalogue also gains `totp_reset`, which was missing |
| `user-security` Edge Function | Administrators | WRITE | Function trial against a stand-in server; local Auth trials with confirmations on and sign-up open or closed |
| Confirm page and password form | Invited members; people resetting a password | WRITE | `auth.spec.ts`: both link kinds, a used link, an unknown kind |
| Member page and its forms | Administrators | WRITE | `admin.spec.ts`, `crm-forms.test.ts` |
| `scheduled_job_health()` | Database tests; the new public door | WRITE | Test 231; existing tests 53, 63, 66, 187 and 222 |
| Scheduler run history | Only the health reader | WRITE | Test 231: the cleanup is daily, rows older than seven days go, newer ones stay |
| `job-health` Edge Function | An outside watcher, later | WRITE | Trial against a stand-in database: only yes or no leaves it |
| `booking_departure_checklist` | Booking page, staff agenda | WRITE | Test 223 with nine more checks; tests 104 and 195 |
| Generated database types | Web application | WRITE | Type check; Regenerated by the native method; the diff check exits 0. |
| Row Level Security, grants, permission keys | All | UNAFFECTED | The grants and tenancy tests of the full suite |
| Tenant isolation, the other column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 231 files and 5374 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | The closed gaps are recorded, 95 of 95 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins and every script except `verify_database.sql` | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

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

Existing Mechanism: `app.authorize`, the account security door (`request_user_security_action` and the `user-security` Edge Function), `app.scheduled_job_health`, the departure checklist, the `events` table, row-level security and the function grants.

Added Property: only a holder of the member-management key, within reach and limit, can invite a member of their own company who has no sign-in yet, and it is recorded as `user_invited`; a job that failed or went silent is reported, and the outside door answers only yes or no; the departure checklist names a service that is not confirmed, or a hotel without its confirmation number.

Causal Negative: each killed mutation of item 9 above fails its own test; with the migrations tests 223, 230 and 231 pass.

Positive Test Design: an administrator invites a member without a sign-in and the event is kept; a suspension keeps its note; a healthy schedule reports nothing; a confirmed booking has no open supplier line.

Negative Test Design:

- without the key, outside the caller's reach, on oneself or over the limit, the invitation is refused;
- a member of another company, a member who already has a sign-in, a caller without an active company and `anon` are refused;
- a used link or an unknown kind of link is refused on the confirm page;
- a failed job and a silent job are reported;
- an unconfirmed service and a hotel without its confirmation number keep the Supplier line open.

Non-Empty Population Obligation: Before testing the refusals, each new test creates the tenant, members, bookings, jobs and requests its refusals touch, and a second tenant where it tests tenancy.

Mutation Obligation: as item 9 above; 80 of 81 mutants killed; the survivor is judged equivalent in the mutation notes, never hidden.

Post-Implementation Proof Obligation: All of the following must hold:

- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the three ledger rows, `user_invited`, the constraint with `invite`, the one three-argument form and the two replaced bodies;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261224100000_invite_a_member_to_sign_in.sql` contains `-- A member added by an administrator can be invited to sign in.`; if so record Already Applied when its Git blob is 64292f7ee25cf52f0b09ce43028a58a864f3be9a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the invitation: the event code, the action and the three-argument request function), and change nothing else:

   ```text
   -- A member added by an administrator can be invited to sign in.
   --
   -- FOUND. Nobody told a new member that an account exists, so they could not choose a password and sign in.
   --
   -- The account security door (SPEC-356) gains one action, 'invite': the same key, reach, self rule and rate limit.
   -- It records the request and returns NULL, because an invited member has no sign-in identity yet; the Edge Function
   -- then asks Auth to send the e-mail. Claiming stays app.activate_membership: verified address, active membership.
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'user_invited', 'User Invited', 948, true, true);

   alter table app.user_security_requests drop constraint user_security_requests_action_check;
   alter table app.user_security_requests add constraint user_security_requests_action_check
       check (action in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa', 'invite'));

   -- Suspending and unsuspending may carry a short note, as public.set_user_active already does; the audit event keeps it.
   -- The two-argument functions go first: beside the new ones, a call with two arguments would be ambiguous.
   drop function public.request_user_security_action(uuid, text);
   drop function app.request_user_security_action(uuid, text);

   create function app.request_user_security_action(p_user_id uuid, p_action text, p_reason text default null)
   returns uuid
   language plpgsql
   security definer
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_me uuid;
       v_auth uuid;
       v_active boolean;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_action is null or p_action not in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa', 'invite') then
           raise exception 'unknown account security action: %', p_action using errcode = '22023';
       end if;
       perform app.authorize('MANAGE_USERS');
       v_me := app.current_user_id();

       select u.auth_user_id, u.is_active into v_auth, v_active
       from public.users u
       where u.id = p_user_id and u.tenant_id = v_tenant;
       if not found then
           raise exception 'target user is not in your tenant';
       end if;
       if p_user_id = v_me then
           raise exception 'permission denied: you do not change your own account security here'
               using errcode = '42501';
       end if;
       if not app.can_reach_user(p_user_id) then
           raise exception 'permission denied: the user is outside the part of the organisation you manage'
               using errcode = '42501';
       end if;

       -- One actor's requests are counted in series, so two parallel calls cannot both pass the limit.
       perform pg_advisory_xact_lock(hashtextextended('user_security_requests:' || v_me::text, 0));
       if (select count(*) from app.user_security_requests r
            where r.actor_user_id = v_me and r.created_at > now() - interval '10 minutes') >= 20 then
           raise exception 'too many account security requests; try again in a few minutes'
               using errcode = 'PT429';
       end if;

       if p_action = 'invite' then
           -- An invitation is for a member nobody has claimed yet; app.activate_membership links it later, by the
           -- verified address, and only while the membership is active.
           if v_auth is not null then
               raise exception 'the user already has a sign-in identity';
           end if;
           if not v_active then
               raise exception 'the membership is not active';
           end if;
       elsif v_auth is null then
           raise exception 'the user has no sign-in identity yet';
       end if;

       if p_action in ('suspend', 'unsuspend') then
           -- users_guard_membership_authority checks the same reach again, and users_emit_membership_change
           -- records the event.
           perform set_config('app.transition_reason', coalesce(btrim(p_reason), ''), true);
           update public.users
              set is_active = (p_action = 'unsuspend')
            where id = p_user_id and tenant_id = v_tenant;
           -- Cleared, so the note never reaches a later change of the same transaction.
           perform set_config('app.transition_reason', '', true);
       else
           perform app.record_event(v_tenant,
               case p_action when 'reset_mfa' then 'totp_reset' when 'invite' then 'user_invited' else 'password_reset' end,
               'user', p_user_id, v_me, null, null, nullif(btrim(p_reason), ''),
               jsonb_build_object('action', p_action), 'security');
       end if;

       insert into app.user_security_requests (tenant_id, actor_user_id, target_user_id, action)
       values (v_tenant, v_me, p_user_id, p_action);

       return v_auth;
   end;
   $$;
   revoke execute on function app.request_user_security_action(uuid, text, text) from public, anon;
   grant execute on function app.request_user_security_action(uuid, text, text) to authenticated;

   create function public.request_user_security_action(p_user_id uuid, p_action text, p_reason text default null)
   returns uuid
   language sql
   set search_path to ''
   as $$
       select app.request_user_security_action(p_user_id => p_user_id, p_action => p_action, p_reason => p_reason);
   $$;
   revoke execute on function public.request_user_security_action(uuid, text, text) from public, anon, authenticated;
   grant execute on function public.request_user_security_action(uuid, text, text) to authenticated;
   ```

   The resulting file's Git blob is 64292f7ee25cf52f0b09ce43028a58a864f3be9a.

2. Check whether `supabase/migrations/20261224110000_a_stopped_job_is_reported.sql` contains `-- A scheduled job that fails as a whole, or stops running, is reported (audit finding A-11).`; if so record Already Applied when its Git blob is ce9cde887dca5ca2e6a83e20431ee30a1dd0d472, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the stopped-job alarm: failed and silent jobs in the health answer, and the history cleanup job), and change nothing else:

   ```text
   -- A scheduled job that fails as a whole, or stops running, is reported (audit finding A-11).
   --
   -- public.scheduled_job_findings records an item that a job could not finish. It cannot record a job that failed as a
   -- whole or stopped running, because that job wrote nothing. pg_cron already keeps that fact in its own run history, so
   -- the existing reader gains two kinds of row from there; no table, no new function, the same columns and the same grants.
   --   job_failed   every finished run since the last good one failed; open_items counts them
   --   job_silent   no run started within the time its schedule allows, or no run is on record at all
   -- An unfamiliar schedule is judged as a daily one; test 231 refuses a job whose schedule form is not covered here.
   create or replace function app.scheduled_job_health()
   returns table (job_name text, finding_type_code text, open_items bigint, tenants_affected bigint,
                  oldest_open_age interval, last_seen_at timestamptz, max_attempts integer)
   language sql
   stable
   security definer
   set search_path to ''
   as $function$
       with jobs as (
           select j.jobid,
                  j.jobname,
                  case when j.schedule ~ '^\* \* \* \* \*$'    then interval '15 minutes'
                       when j.schedule ~ '^\d+ \* \* \* \*$'   then interval '3 hours'
                       else interval '26 hours' end                        as allowed,
                  max(d.start_time)                                        as last_start,
                  max(d.runid) filter (where d.status = 'succeeded')       as last_good
           from cron.job j
           left join cron.job_run_details d on d.jobid = j.jobid
           group by j.jobid, j.jobname, j.schedule
       )
       select f.job_name,
              f.finding_type_code,
              count(*)                            as open_items,
              count(distinct f.tenant_id)         as tenants_affected,
              now() - min(f.first_seen_at)        as oldest_open_age,
              max(f.last_seen_at)                 as last_seen_at,
              max(f.attempt_count)                as max_attempts
       from public.scheduled_job_findings f
       where f.resolved_at is null
       group by f.job_name, f.finding_type_code
       union all
       select j.jobname, 'job_failed', count(*), 0, now() - min(coalesce(d.start_time, d.end_time)),
              max(coalesce(d.end_time, d.start_time)), count(*)::integer
       from jobs j
       join cron.job_run_details d on d.jobid = j.jobid and d.status = 'failed' and d.runid > coalesce(j.last_good, 0)
       group by j.jobid, j.jobname
       union all
       select j.jobname, 'job_silent', 1, 0, now() - j.last_start, j.last_start, 0
       from jobs j
       where j.last_start is null or now() - j.last_start > j.allowed
       order by 1, 2;
   $function$;

   -- pg_cron never clears its run history. One job runs every minute, so the history outgrew the customer data.
   -- Seven days is the retention that the Supabase guide for pg_cron shows, and covers every schedule above.
   select cron.schedule('job-history-cleanup', '50 0 * * *',
       $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
   ```

   The resulting file's Git blob is ce9cde887dca5ca2e6a83e20431ee30a1dd0d472.

3. Check whether `supabase/migrations/20261224120000_the_departure_checklist_asks_about_the_supplier.sql` contains `-- The departure checklist gains one check, "supplier": is every service of the booking confirmed by the one who gives it?`; if so record Already Applied when its Git blob is d01ada72817af800a1e06282291c013b88a64c80, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Supplier line of the departure checklist), and change nothing else:

   ```text
   -- The departure checklist gains one check, "supplier": is every service of the booking confirmed by the one who gives it?
   --
   -- FOUND (local stack, SPEC-374 tree). The checklist asks about passports, visas, tickets and the balance. A service still in draft or
   -- pending, or a hotel without a confirmation number, is not reported anywhere, so a trip can read "ready" with no room.
   --
   -- THE SHAPE. The same function with one more part, read from columns that exist. No table, permission, wrapper or
   -- signature changes. The agenda counts open checks through this function, so its number includes the new check.
   --   not_confirmed    the service is in draft or pending
   --   no_confirmation  a confirmed hotel stay has no confirmation number, or a hotel service has no stay

   create or replace function app.booking_departure_checklist(p_booking_id uuid)
   returns table (
       check_code text,
       is_ok boolean,
       reason_code text,
       booking_item_id uuid,
       passenger_id uuid,
       passenger_name text,
       reference text,
       relevant_on date,
       amount numeric,
       currency_code text
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_start date;
       v_end date;
       v_destination text;
       v_return date;
       v_items uuid[];
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       select b.travel_start_date, b.travel_end_date, b.destination_country_code into v_start, v_end, v_destination
       from public.bookings b
       where b.id = p_booking_id and b.tenant_id = v_tenant;
       if not found then
           raise exception 'booking is not in your tenant' using errcode = 'P0001';
       end if;

       select coalesce(array_agg(i.id), '{}') into v_items
       from public.booking_items i
       where i.booking_id = p_booking_id and i.tenant_id = v_tenant and not i.is_archived
         and i.base_status_code not in ('cancelled', 'no_show');

       -- The last day of the trip that anything in the file states.
       v_return := greatest(v_start, v_end,
           (select max((s.departs_at at time zone 'Africa/Cairo')::date) from public.booking_item_flight_segments s
            where s.booking_item_id = any (v_items) and s.is_active),
           (select max(h.check_out_on) from public.booking_item_hotel_stays h
            where h.booking_item_id = any (v_items) and h.is_active));

       return query
       with traveller as (
           select ip.booking_item_id as item_id, ip.passenger_id as pax_id
           from public.booking_item_passengers ip where ip.booking_item_id = any (v_items)
           union
           select s.booking_item_id, s.passenger_id
           from public.booking_item_flight_segments s
           where s.booking_item_id = any (v_items) and s.is_active and s.passenger_id is not null
           union
           select v.booking_item_id, v.passenger_id
           from public.booking_item_visa_applications v where v.booking_item_id = any (v_items) and v.is_active
       ),
       passport as (
           -- A passenger the caller may not open is reported as such, never as fine.
           select t.pax_id, p.full_name, p.passport_expiry_date as expiry,
                  case when p.id is null then 'not_visible'
                       -- An Egyptian travelling inside Egypt needs no passport.
                       when v_destination = 'EG' and p.nationality_code = 'EG' then null
                       when p.passport_expiry_date is null then 'missing'
                       when v_return is null then 'no_return_date'
                       when p.passport_expiry_date < (v_return + interval '6 months')::date then 'expires_early'
                  end as reason
           from (select distinct x.pax_id from traveller x) t
           left join public.passengers p on p.id = t.pax_id
       ),
       visa as (
           -- Every passenger of a visa item, with the one live application the database allows for them.
           select n.item_id, n.pax_id, p.full_name, v.application_reference as ref, v.expires_on as expiry,
                  case when n.pax_id is null then 'no_passenger'
                       when v.id is null then 'no_application'
                       when v.issued_on is not null and v.expires_on < d.needed_on then 'expires_before_travel'
                       when v.issued_on is not null then null
                       when v.submitted_on is not null then 'awaiting_issue'
                       else 'not_submitted'
                  end as reason
           from (select i.id as item_id, t.pax_id
                 from public.booking_items i
                 left join traveller t on t.item_id = i.id
                 where i.id = any (v_items) and i.service_type_code = 'visa'
                 union
                 select a.booking_item_id, a.passenger_id
                 from public.booking_item_visa_applications a where a.booking_item_id = any (v_items) and a.is_active) n
           cross join (select coalesce(v_start, (now() at time zone 'Africa/Cairo')::date) as needed_on) d
           left join public.passengers p on p.id = n.pax_id
           left join public.booking_item_visa_applications v
                  on v.booking_item_id = n.item_id and v.passenger_id = n.pax_id and v.is_active
       ),
       invoice as (
           select i.currency_code as cur,
                  i.total_amount - coalesce((select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount))
                                             from public.payment_allocations pa where pa.invoice_id = i.id), 0) as owed
           from public.invoices i
           where i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived
             and i.status_code not in ('draft', 'voided')
             and (i.booking_id = p_booking_id
                  or i.booking_item_id in (select bi.id from public.booking_items bi where bi.booking_id = p_booking_id))
       ),
       supplier as (
           -- A hotel is named by its stay, any other service by its supplier. A confirmed hotel is only sure with the hotel's
           -- own number; one that has already begun or ended is not asked for it.
           select i.id as item_id, coalesce(h.hotel_name, s.name) as named, h.check_in_on,
                  case when i.base_status_code in ('draft', 'pending') then 'not_confirmed'
                       when i.base_status_code = 'confirmed' and i.service_type_code = 'hotel' and h.confirmation_number is null then 'no_confirmation'
                  end as reason
           from public.booking_items i
           left join public.booking_item_hotel_stays h on h.booking_item_id = i.id and h.is_active and i.service_type_code = 'hotel'
           left join public.suppliers s on s.id = i.supplier_id
           where i.id = any (v_items)
       ),
       line as (
           select 1 as ord, 'passport'::text as code, x.reason, null::uuid as item_id, x.pax_id, x.full_name,
                  null::text as ref, x.expiry as d, null::numeric as amt, null::text as cur
           from passport x
           union all
           select 1, 'passport', 'no_passenger', null, null, null, null, null, null, null
           where not exists (select 1 from traveller)
           union all
           select 2, 'visa', x.reason, x.item_id, x.pax_id, x.full_name, x.ref, x.expiry, null, null
           from visa x
           union all
           select 3, 'ticket', case when s.ticket_number is null then 'no_ticket' end, s.booking_item_id, s.passenger_id, p.full_name,
                  s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
                  (s.departs_at at time zone 'Africa/Cairo')::date, null, null
           from public.booking_item_flight_segments s
           left join public.passengers p on p.id = s.passenger_id
           where s.booking_item_id = any (v_items) and s.is_active
           union all
           select 3, 'ticket', 'no_segment', i.id, null, null, null, null, null, null
           from public.booking_items i
           where i.id = any (v_items) and i.service_type_code = 'flight_ticket'
             and not exists (select 1 from public.booking_item_flight_segments s where s.booking_item_id = i.id and s.is_active)
           union all
           select 4, 'supplier', x.reason, x.item_id, null, null, x.named, x.check_in_on, null, null
           from supplier x
           union all
           select 5, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
           from invoice x group by x.cur
           union all
           select 5, 'balance', 'no_invoice', null, null, null, null, null, null, null
           where not exists (select 1 from invoice)
       )
       select l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
       from line l
       order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id;
   end;
   $$;
   revoke execute on function app.booking_departure_checklist(uuid) from public, anon;
   grant execute on function app.booking_departure_checklist(uuid) to authenticated;
   ```

   The resulting file's Git blob is d01ada72817af800a1e06282291c013b88a64c80.

4. Check whether `supabase/tests/230_invite_a_member_to_sign_in_test.sql` contains `-- pgTAP: the staff invitation goes through the account security door.`; if so record Already Applied when its Git blob is 7154a2355614cde5fe04a0cd495e2de321856756, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 230: the invitation, its refusals and the suspension note), and change nothing else:

   ```text
   -- pgTAP: the staff invitation goes through the account security door.
   --
   -- FOUND: a member added by an administrator got no email, so nobody new could choose a password and sign in.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS REPLAY
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(34);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   insert into auth.users (id, email, email_confirmed_at) values
     ('c3750000-0000-0000-0000-0000000000a1','owner375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000a2','dm375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000a3','staff375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000b1','rival375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000c1','New375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000c2','stranger375@example.com', null);
   insert into public.tenants (id, name, slug, status) values
     ('c3750000-0000-0000-0000-000000000001','Invite Travel','invite-travel-375','active'),
     ('c3750000-0000-0000-0000-000000000002','Rival Travel','rival-travel-375','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-000000000001','Alexandria','alexandria-375'),
     ('c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-000000000001','Beni Suef','beni-suef-375'),
     ('c3750000-0000-0000-0000-00000000000c','c3750000-0000-0000-0000-000000000002','Siwa','siwa-375');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c3750000-0000-0000-0000-0000000000d1','c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
     ('c3750000-0000-0000-0000-0000000000d2','c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-00000000000b','sales','Beni Suef Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c3750000-0000-0000-0000-000000000011','c3750000-0000-0000-0000-000000000001','Owner','owner375@example.com',true,'c3750000-0000-0000-0000-0000000000a1'),
     ('c3750000-0000-0000-0000-000000000012','c3750000-0000-0000-0000-000000000001','Head A','dm375@example.com',true,'c3750000-0000-0000-0000-0000000000a2'),
     ('c3750000-0000-0000-0000-000000000013','c3750000-0000-0000-0000-000000000001','Staff A','staff375@example.com',true,'c3750000-0000-0000-0000-0000000000a3'),
     ('c3750000-0000-0000-0000-000000000014','c3750000-0000-0000-0000-000000000001','Newcomer A','new375@example.com',true,null),
     ('c3750000-0000-0000-0000-000000000015','c3750000-0000-0000-0000-000000000001','Newcomer B','newb375@example.com',true,null),
     ('c3750000-0000-0000-0000-000000000016','c3750000-0000-0000-0000-000000000001','Left before joining','gone375@example.com',false,null),
     ('c3750000-0000-0000-0000-000000000017','c3750000-0000-0000-0000-000000000001','Newcomer C','stranger375@example.com',true,null),
     ('c3750000-0000-0000-0000-000000000021','c3750000-0000-0000-0000-000000000002','Rival','rival375@example.com',true,'c3750000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select 'c3750000-0000-0000-0000-000000000001', v.u::uuid, v.b::uuid, v.d::uuid, true from (values
     ('c3750000-0000-0000-0000-000000000011','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000012','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000013','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000014','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000015','c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-0000000000d2')) v(u,b,d);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select v.t::uuid, v.u::uuid, r.id, v.s, v.b::uuid, v.d::uuid from (values
     ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000011','owner','tenant',null,null),
     ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000012','department_manager','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000013','employee','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000014','employee','department','c3750000-0000-0000-0000-00000000000a','c3750000-0000-0000-0000-0000000000d1'),
     ('c3750000-0000-0000-0000-000000000001','c3750000-0000-0000-0000-000000000015','employee','department','c3750000-0000-0000-0000-00000000000b','c3750000-0000-0000-0000-0000000000d2'),
     ('c3750000-0000-0000-0000-000000000002','c3750000-0000-0000-0000-000000000021','owner','tenant',null,null)) v(t,u,rc,s,b,d)
   join public.roles r on r.code = v.rc;

   -- The department manager.
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite'), null::uuid,
             'a department manager invites an unclaimed member of its department; no identity is returned');
   select is((select count(*)::int from pg_locks l, (select hashtextextended('user_security_requests:c3750000-0000-0000-0000-000000000012', 0) as k) h
               where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.mode = 'ExclusiveLock' and l.granted and l.objsubid = 1
                 and l.classid::bigint = ((h.k >> 32) & 4294967295) and l.objid::bigint = (h.k & 4294967295)), 1,
             'one caller''s requests are counted one after another: the count is held until the request ends');
   select is((select email from public.users where id = 'c3750000-0000-0000-0000-000000000014'), 'new375@example.com',
             'the caller reads the address the server sends the invitation to');
   select lives_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                   'an invitation can be sent again while it is unclaimed');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000015','invite') $$,
                    '42501','permission denied: the user is outside the part of the organisation you manage','not in another branch');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000013','invite') $$,
                    'P0001','the user already has a sign-in identity','a member who already signs in is not invited');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000012','invite') $$,
                    '42501','permission denied: you do not change your own account security here','nobody invites themselves');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','reset_password') $$,
                    'P0001','the user has no sign-in identity yet','the other actions still need an identity');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','Invite') $$,
                    '22023',null,'an unknown action is still refused');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000013', null) $$,
                    '22023',null,'and so is no action at all');
   -- Two invitations above count; refused calls record nothing.
   select lives_ok($$ do $d$ begin for i in 1..18 loop
                        perform public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite');
                      end loop; end $d$ $$, 'twenty requests in ten minutes pass');
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    'PT429',null,'the twenty-first is refused: invitations share the one limit');

   -- The owner.
   reset role;
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000016','invite') $$,
                    'P0001','the membership is not active','a member who left is not invited');
   -- A note may go with a change of access. It stays with that change alone.
   select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','suspend',' Lost laptop '), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
             'the owner suspends a member with a note');
   select is(coalesce(current_setting('app.transition_reason', true), ''), '', 'the note is cleared after the change');
   select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','unsuspend'), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
             'a caller that sends no note still works');
   select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','reset_password','New phone'), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
             'a reset may carry one too');
   select is(public.request_user_security_action('c3750000-0000-0000-0000-000000000013','reset_password','   '), 'c3750000-0000-0000-0000-0000000000a3'::uuid,
             'a note of spaces is no note');

   -- An employee without the key, and another company's owner.
   reset role;
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    '42501',null,'an employee invites nobody');
   reset role;
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    'P0001','target user is not in your tenant','another company reaches nobody here');
   reset role;
   set local role anon;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    '42501',null,'a signed-out caller has no door');
   reset role;
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c2');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    'P0001','no active tenant for caller','someone signed in without a membership is told so');

   -- What was recorded.
   reset role;
   select is((select count(*)::int from app.user_security_requests where action = 'invite'
               and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'each accepted invitation is recorded once');
   select is((select count(*)::int from public.events where event_type_code = 'user_invited'
               and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'each has its own audit event');
   select is((select count(*)::int from public.events where event_type_code = 'user_invited' and payload ->> 'action' = 'invite'
               and tenant_id = 'c3750000-0000-0000-0000-000000000001'), 20, 'and the event names the action');
   select results_eq($$ select reason from public.events where event_type_code = 'user_deactivated'
                        and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013' $$,
                     $$ values ('Lost laptop'::text) $$, 'the suspension keeps its note, trimmed');
   select results_eq($$ select reason from public.events where event_type_code = 'user_reactivated'
                        and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013' $$,
                     $$ values (null::text) $$, 'the return has none');
   select results_eq($$ select reason from public.events where event_type_code = 'password_reset'
                        and tenant_id = 'c3750000-0000-0000-0000-000000000001' and entity_id = 'c3750000-0000-0000-0000-000000000013'
                        order by reason nulls last $$,
                     $$ values ('New phone'::text), (null) $$, 'the first reset keeps its own, the second has none');
   select ok(not has_function_privilege('anon', 'app.request_user_security_action(uuid, text, text)', 'execute')
             and not has_function_privilege('anon', 'public.request_user_security_action(uuid, text, text)', 'execute'),
             'the replaced functions stay closed to a signed-out caller');

   -- The limit looks back ten minutes.
   update app.user_security_requests set created_at = now() - interval '9 minutes' where actor_user_id = 'c3750000-0000-0000-0000-000000000012';
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                    'PT429',null,'twenty requests nine minutes ago still count');
   reset role;
   update app.user_security_requests set created_at = now() - interval '11 minutes' where actor_user_id = 'c3750000-0000-0000-0000-000000000012';
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select lives_ok($$ select public.request_user_security_action('c3750000-0000-0000-0000-000000000014','invite') $$,
                   'eleven minutes later the manager may invite again');
   reset role;

   -- Claiming: the verified address, in any case, links the invited membership; an unverified one does not.
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c2');
   set local role authenticated;
   select throws_ok($$ select * from public.activate_membership() $$, '42501', null,
                    'an address nobody has proven claims nothing');
   reset role;
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000c1');
   set local role authenticated;
   select is((select count(*)::int from public.activate_membership() where is_active), 1, 'the invited person claims the membership');
   reset role;
   select is((select auth_user_id from public.users where id = 'c3750000-0000-0000-0000-000000000014'),
             'c3750000-0000-0000-0000-0000000000c1'::uuid, 'and it is linked to them');
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 7154a2355614cde5fe04a0cd495e2de321856756.

5. Check whether `supabase/tests/231_a_stopped_job_is_reported_test.sql` contains `-- pgTAP: a scheduled job that fails as a whole, or stops running, is reported.`; if so record Already Applied when its Git blob is 84567d22b2a9f1a5d63335db27bd537ec76b3fe5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 231: healthy, failed and silent jobs, and who may read the answer), and change nothing else:

   ```text
   -- pgTAP: a scheduled job that fails as a whole, or stops running, is reported.
   --
   -- FOUND: public.scheduled_job_health() reported items a job could not finish, and nothing when the job itself failed or
   -- stopped. pg_cron's run history held the answer, nobody read it, and nobody cleared it.
   --
   -- ATTACK-CLASSES: PRIVILEGE STATE
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(29);

   -- The fixture jobs live only in this transaction, so pg_cron never sees them and only the rows below are their history.
   select cron.schedule('t231-minute', '* * * * *', 'select 1');
   select cron.schedule('t231-hourly', '5 * * * *', 'select 1');
   select cron.schedule('t231-daily', '10 0 * * *', 'select 1');

   -- pg_cron keeps its run counter to itself, so the fixture rows bring their own numbers, above every real one.
   create temporary sequence t231_run start 900000000000;
   create function pg_temp.ran(p_job text, p_status text, p_ago interval) returns void language sql as $$
       insert into cron.job_run_details (runid, jobid, database, username, command, status, start_time, end_time)
       select nextval('pg_temp.t231_run'), jobid, current_database(), current_user, command, p_status, now() - p_ago,
              case when p_status in ('succeeded', 'failed') then now() - p_ago end
       from cron.job where jobname = p_job;
   $$;
   create function pg_temp.said(p_job text) returns text language sql as $$
       select coalesce(string_agg(finding_type_code || ':' || open_items, ',' order by finding_type_code), 'healthy')
       from app.scheduled_job_health() where job_name = p_job;
   $$;

   -- 1-3. A job with no run on record is not assumed healthy.
   select is(pg_temp.said('t231-minute'), 'job_silent:1', 'a job that never ran is reported');
   select is((select oldest_open_age from app.scheduled_job_health() where job_name = 't231-minute'), null::interval,
     '...and its age is unknown rather than invented');
   select is(pg_temp.said('t231-daily'), 'job_silent:1', 'the same for a daily job');

   -- 4-6. Positive control: a good run on time is silence from the reader.
   select pg_temp.ran('t231-minute', 'succeeded', '10 minutes'), pg_temp.ran('t231-hourly', 'succeeded', '2 hours'),
          pg_temp.ran('t231-daily', 'succeeded', '25 hours');
   select is(pg_temp.said('t231-minute'), 'healthy', 'a minute job that ran 10 minutes ago is healthy');
   select is(pg_temp.said('t231-hourly'), 'healthy', 'an hourly job that ran 2 hours ago is healthy');
   select is(pg_temp.said('t231-daily'), 'healthy', 'a daily job that ran 25 hours ago is healthy');

   -- 7-10. A failure counts from the last good run and clears itself on the next one.
   select pg_temp.ran('t231-minute', 'failed', '3 minutes');
   select pg_temp.ran('t231-minute', 'failed', '2 minutes');
   select is(pg_temp.said('t231-minute'), 'job_failed:2', 'two failed runs since the last good one are reported as two');
   select is((select oldest_open_age from app.scheduled_job_health() where job_name = 't231-minute'), interval '3 minutes',
     '...aged from the first of them');
   select pg_temp.ran('t231-minute', 'running', '1 minute');
   select is(pg_temp.said('t231-minute'), 'job_failed:2', 'a run still in progress does not hide the failures before it');
   select pg_temp.ran('t231-minute', 'succeeded', '0 minutes');
   select is(pg_temp.said('t231-minute'), 'healthy', 'the next good run clears it');

   -- 11-15. A job that stopped, or hangs in one endless run, is late by its own schedule.
   update cron.job_run_details set start_time = now() - interval '16 minutes'
    where jobid = (select jobid from cron.job where jobname = 't231-minute');
   select is(pg_temp.said('t231-minute'), 'job_silent:1', 'a minute job last started 16 minutes ago is reported');
   select pg_temp.ran('t231-minute', 'succeeded', '1 minute');
   select is(pg_temp.said('t231-minute'), 'healthy', '...and is judged by its latest start, not its first');
   select pg_temp.ran('t231-hourly', 'running', '4 hours');
   update cron.job_run_details set start_time = now() - interval '5 hours'
    where jobid = (select jobid from cron.job where jobname = 't231-hourly') and status = 'succeeded';
   select is(pg_temp.said('t231-hourly'), 'job_silent:1', 'an hourly job hanging for 4 hours is reported');
   select pg_temp.ran('t231-daily', 'failed', '1 hour');
   select is(pg_temp.said('t231-daily'), 'job_failed:1', 'a daily job that ran on time but failed is a failure, not a silence');
   select cron.schedule('t231-daily-late', '20 0 * * *', 'select 1');
   select pg_temp.ran('t231-daily-late', 'succeeded', '27 hours');
   select is(pg_temp.said('t231-daily-late'), 'job_silent:1', 'a daily job last started 27 hours ago is reported');

   -- 16-19. A job that never succeeded is reported too, and a run with a missing time is still dated by the other one.
   select cron.schedule('t231-broken', '* * * * *', 'select 1');
   create function pg_temp.broke(p_start interval, p_end interval) returns void language sql as $$
       insert into cron.job_run_details (runid, jobid, database, username, command, status, start_time, end_time)
       select nextval('pg_temp.t231_run'), jobid, current_database(), current_user, command, 'failed', now() - p_start, now() - p_end
       from cron.job where jobname = 't231-broken';
   $$;
   create function pg_temp.broken() returns table (open_items bigint, oldest interval, seen interval) language sql as $$
       select open_items, oldest_open_age, now() - last_seen_at from app.scheduled_job_health()
       where job_name = 't231-broken' and finding_type_code = 'job_failed';
   $$;
   select pg_temp.broke('4 minutes', '2 minutes');
   select is((select open_items from pg_temp.broken()), 1::bigint, 'a job whose every run failed is reported');
   select is((select seen from pg_temp.broken()), interval '2 minutes', '...last seen when the run ended, not when it began');
   select pg_temp.broke(null, '9 minutes');
   select is((select oldest from pg_temp.broken()), interval '9 minutes', 'a failure that never started is aged from its end');
   select pg_temp.broke('1 minute', null);
   select is((select seen from pg_temp.broken()), interval '1 minute', 'a failure with no end is last seen at its start');

   -- 20-22. An open item is reported beside the whole-job rows, in job order, until it is resolved.
   insert into public.scheduled_job_findings (job_name, finding_type_code) values ('t231-item', 'item_failed');
   select is((select array_agg(h.job_name || ':' || h.finding_type_code order by h.n)
                from app.scheduled_job_health() with ordinality
                  as h (job_name, finding_type_code, open_items, tenants, age, seen, attempts, n)
               where h.job_name like 't231-%'),
     array['t231-broken:job_failed', 't231-daily:job_failed', 't231-daily-late:job_silent', 't231-hourly:job_silent',
           't231-item:item_failed'], 'the rows come in job order whatever their kind');
   select is(pg_temp.said('t231-item'), 'item_failed:1', 'an open item is reported');
   update public.scheduled_job_findings set resolved_at = now() where job_name = 't231-item';
   select is(pg_temp.said('t231-item'), 'healthy', '...and a resolved one is not');

   -- 23. Every job of the product has a schedule form the reader knows.
   select is((select count(*)::int from cron.job
               where jobname not like 't231-%' and schedule !~ '^(\*|\d+) \* \* \* \*$' and schedule !~ '^\d+ \d+ \* \* \*$'),
     0, 'every scheduled job is every-minute, hourly or daily, the three forms the reader judges');

   -- 24-26. The history is cleared after seven days and not before.
   select is((select schedule from cron.job where jobname = 'job-history-cleanup'), '50 0 * * *', 'the cleanup is scheduled daily');
   select pg_temp.ran('t231-daily', 'succeeded', '8 days');
   select pg_temp.ran('t231-daily', 'succeeded', '6 days');
   do $$ begin execute (select command from cron.job where jobname = 'job-history-cleanup'); end $$;
   select is((select count(*)::int from cron.job_run_details where end_time < now() - interval '7 days'), 0,
     'the cleanup removes runs older than seven days');
   select is((select count(*)::int from cron.job_run_details d join cron.job j using (jobid)
               where j.jobname = 't231-daily'), 3, '...and keeps the newer ones');

   -- 27-29. The boundary is unchanged: the platform reads it, a tenant and a visitor do not.
   select pg_temp.ran('t231-daily', 'failed', '0 minutes');
   set local role service_role;
   select isnt_empty($$select 1 from public.scheduled_job_health() where job_name = 't231-daily'$$,
     'the platform role reads whole-job rows through the public wrapper');
   set local role authenticated;
   select throws_ok('select * from public.scheduled_job_health()', '42501', null, 'a signed-in tenant user cannot');
   set local role anon;
   select throws_ok('select * from public.scheduled_job_health()', '42501', null, 'a visitor cannot');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 84567d22b2a9f1a5d63335db27bd537ec76b3fe5.

6. Check whether `supabase/functions/job-health/index.ts` contains `// Readiness B5 (audit finding A-11) -- are the scheduled jobs running? One public yes or no.`; if so record Already Applied when its Git blob is fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the outside door that answers only healthy or not healthy), and change nothing else:

   ```text
   // Readiness B5 (audit finding A-11) -- are the scheduled jobs running? One public yes or no.
   //
   //     THE DATABASE JUDGES.   THIS FUNCTION ONLY REPEATS THE VERDICT.
   //
   // `public.scheduled_job_health()` returns a row for every item a job could not finish, every job whose last runs failed
   // and every job that stopped. It is readable by the platform alone. This function reads it with the key the Edge runtime
   // injects and answers 200 when nothing is wrong and 503 when something is, so any outside monitor can watch it without
   // holding a key of ours. A postponed item (`item_deferred`) is waiting its turn, not a fault, and does not count.
   //
   // WHAT A STRANGER LEARNS: healthy or not. Never a job name, a count, a company or an error text; those go to the log.
   // WHAT A STRANGER CAN COST US: one database read a minute per running copy, because the verdict is kept that long.
   // NO VERDICT IS A BAD VERDICT: if the database cannot be asked, the answer is 503, and it is not kept.

   import { createClient } from "jsr:@supabase/supabase-js@2";

   const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
     auth: { persistSession: false, autoRefreshToken: false },
   });
   const KEEP_MS = 60_000;
   let kept: { ok: boolean; at: number } | null = null;

   function reply(status: number, body: string | null): Response {
     return new Response(body, { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
   }

   async function verdict(): Promise<boolean> {
     if (kept && Date.now() - kept.at < KEEP_MS) return kept.ok;
     const { data, error } = await admin.rpc("scheduled_job_health");
     if (error || !Array.isArray(data)) {
       console.error(JSON.stringify({ event: "job_health_unreadable", code: error?.code ?? null }));
       return false;
     }
     const bad = data.filter((row) => row.finding_type_code !== "item_deferred");
     for (const row of bad) {
       console.error(JSON.stringify({ event: "job_unhealthy", job: row.job_name, finding: row.finding_type_code }));
     }
     kept = { ok: bad.length === 0, at: Date.now() };
     return kept.ok;
   }

   Deno.serve(async (req: Request): Promise<Response> => {
     if (req.method !== "GET" && req.method !== "HEAD") return reply(405, JSON.stringify({ error: "method_not_allowed" }));
     const ok = await verdict().catch(() => false);
     return reply(ok ? 200 : 503, req.method === "HEAD" ? null : JSON.stringify({ ok }));
   });
   ```

   The resulting file's Git blob is fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d.

7. Check whether `supabase/templates/invite.html` contains `<h2>Your ORVION account is ready</h2>`; if so record Already Applied when its Git blob is acdc59ff2fc2b5abc6823abbf31525bdbbc75f3f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the invitation e-mail text), and change nothing else:

   ```text
   <h2>Your ORVION account is ready</h2>
   <p>Your company administrator added you to ORVION. Follow the link to choose your password, then sign in and join your company. The link works once and expires in one hour.</p>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=invite">Choose your password</a></p>
   <p>If the link has expired, ask your administrator to send the invitation again. If you did not expect this, ignore this message.</p>
   <hr>
   <div dir="rtl" lang="ar">
   <h2>حسابك في ORVION جاهز</h2>
   <p>أضافك مسؤول شركتك إلى ORVION. اتبع الرابط لاختيار كلمة المرور، ثم سجّل الدخول وانضم إلى شركتك. يعمل الرابط مرة واحدة وتنتهي صلاحيته خلال ساعة.</p>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=invite">اختر كلمة المرور</a></p>
   <p>إن انتهت صلاحية الرابط فاطلب من المسؤول إرسال الدعوة مرة أخرى. وإن لم تكن تتوقع هذه الرسالة فتجاهلها.</p>
   </div>
   ```

   The resulting file's Git blob is acdc59ff2fc2b5abc6823abbf31525bdbbc75f3f.

8. Check whether `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` contains `select is(pg_temp.chk('f1','supplier')`; if so record Already Applied when its Git blob is bd98345a82eff1d621403001f6a9e706550b56f4, and otherwise stop and report. Otherwise make exactly these 6 edits (test 223: nine more checks for the Supplier line), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(121);
   ```
   with
   ```text
   select plan(130);
   ```

   b) immediately after the line
   ```text
             'MS901 CAI-JED 10', 'a flight is named by its number, route and Cairo date');
   ```
   insert
   ```text
   select is(pg_temp.chk('f1','supplier'), '-:no_confirmation, -:ok, -:ok, -:ok, -:ok, -:ok, -:ok', 'a confirmed hotel without the hotel''s number is open, a cancelled service is not asked about');
   ```

   c) replace the line
   ```text
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '13,2,none',
   ```
   with
   ```text
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '14,2,none',
   ```

   d) replace the line
   ```text
   select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 13, 'and the number is the one the checklist gives');
   ```
   with
   ```text
   select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 14, 'and the number is the one the checklist gives');
   ```

   e) immediately after the line
   ```text
   select is(pg_temp.chk('1f1','passport'), 'P521:expires_early, P522:ok', 'the last flight counts on its Cairo day, a removed flight does not count, nor do the travellers of an archived or no-show item');
   ```
   insert
   ```text
   select is(pg_temp.chk('1f1','supplier'), '-:ok, -:ok, -:ok, -:ok, -:ok', 'a finished hotel is not asked for its number, an archived or no-show service is not asked about');
   ```

   f) immediately after the line
   ```text
   select throws_ok($$ update public.customer_segments set created_at = now() - interval '1 day' where id = pg_temp.u('5a2') $$, '23514', null, 'and its date');
   ```
   insert
   ```text
   -- The supplier check on a trip that had no service: what is not confirmed yet, and which hotel still owes its number.
   select set_config('request.jwt.claims', '', true);
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values (pg_temp.u('4d1'), pg_temp.u('1'), 'general_supplier', 'Nile Cars');
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, supplier_id, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f3'), v.st, v.status, 'EGP', pg_temp.u(v.sup), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('4c1','transport','draft','4d1'), ('4c2','hotel','pending',null), ('4c3','hotel','confirmed',null), ('4c4','hotel','confirmed','4d1'), ('4c5','custom_service','confirmed',null)) as v(id, st, status, sup);
   insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number)
   select pg_temp.u('1'), pg_temp.u(v.i), v.name, pg_temp.d(v.day), pg_temp.d(v.day + 1), v.num
   from (values ('4c2','Two Towers',10,'T1'), ('4c4','Makkah Inn',11,'M1'), ('4c4','Madinah Inn',12,null)) as v(i, name, day, num);
   create function pg_temp.sup() returns text language sql as $f$
     select string_agg(coalesce(c.reference, '-') || ':' || coalesce(c.reason_code, 'ok') || coalesce(' ' || (c.relevant_on - pg_temp.d(0)), ''), ', ' order by c.n)
     from app.booking_departure_checklist(pg_temp.u('f3')) with ordinality
          as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n)
     where c.check_code = 'supplier' and c.is_ok = (c.reason_code is null);
   $f$;
   select pg_temp.as_user(pg_temp.u('a1'));
   set local role authenticated;
   select is(pg_temp.sup(), 'Two Towers:not_confirmed 10, Makkah Inn:ok 11, Madinah Inn:no_confirmation 12, Nile Cars:not_confirmed, -:no_confirmation, -:ok',
             'each service is one line, a hotel one per stay and named by it: not confirmed comes before the number, and a hotel without a stay has none');
   select is((select c.booking_item_id from app.booking_departure_checklist(pg_temp.u('f3')) c where c.reference = 'Nile Cars'), pg_temp.u('4c1'), 'the line opens the service it is about');
   select is((select a.open_checks::int from app.staff_agenda(pg_temp.d(10), pg_temp.d(10)) a where a.title = 'Trip f3'), 6, 'the agenda counts them with the traveller and the invoice');
   select lives_ok($q$ update public.booking_item_hotel_stays set confirmation_number = 'M2' where hotel_name = 'Madinah Inn' $q$, 'the number is written on the stay');
   select is((select a.open_checks::int from app.staff_agenda(pg_temp.d(10), pg_temp.d(10)) a where a.title = 'Trip f3'), 5, 'and the check closes by itself');
   select is((select string_agg(k.check_code, ',' order by k.first) from (
               select c.check_code, min(c.n) as first from app.booking_departure_checklist(pg_temp.u('f3')) with ordinality
                      as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n) group by 1) k),
             'passport,supplier,balance', 'no other check is added, and the money still comes last');
   update public.booking_items set service_type_code = 'transport' where id = pg_temp.u('4c4');
   select is(pg_temp.sup(), 'Two Towers:not_confirmed 10, Nile Cars:not_confirmed, Nile Cars:ok, -:no_confirmation, -:ok',
             'a service that is no longer a hotel is one line again, named by its supplier');
   reset role;
   select set_config('request.jwt.claims', '', true);
   ```

   The resulting file's Git blob is bd98345a82eff1d621403001f6a9e706550b56f4.

9. Check whether `scripts/verify_database.sql` contains `82 catalog types, 696 cat`; if so record Already Applied when its Git blob is c4cc2d51a895a811901cfafbcf09814a84fdcfc0, and otherwise stop and report. Otherwise make exactly these 3 edits (the database smoke: 696 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 695 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 696 catalog
   ```

   b) replace the line
   ```text
       if n <> 695 then raise exception 'CHECK 6b FAILED: expected 695 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 695 -> 696: (20261224100000) registered user_invited on event_type.
       if n <> 696 then raise exception 'CHECK 6b FAILED: expected 696 catalog_values, found %', n; end if;
   ```

   c) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/695 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/696 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is c4cc2d51a895a811901cfafbcf09814a84fdcfc0.

10. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## totp_reset`; if so record Already Applied when its Git blob is 015dd7010925a0402dc46f897acaecbe79194e8d, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 27: the account security events with the invitation), each matched once, and change nothing else:

   a) replace the line
   ```text
   Its reason is the one given to `public.set_user_active`, or empty (`20261223100000`).
   ```
   with
   ```text
   Its reason is the one given to `public.set_user_active` (`20261223100000`) or to `public.request_user_security_action`
   (`20261224100000`), or empty.
   ```

   b) immediately after the lines
   ```text
   ## password_reset

   Severity: security

   ```
   insert
   ```text
   ## totp_reset

   Severity: security

   ## user_invited

   Severity: security

   An administrator asked for an invitation e-mail to a member who has no sign-in identity yet (`20261224100000`). It records
   the request, not the delivery of the e-mail; `user_identity_bound` records that the member claimed the account.

   ```

   The resulting file's Git blob is 015dd7010925a0402dc46f897acaecbe79194e8d.

11. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `- **Suspend, password reset, TOTP reset, invitation.** One door,`; if so record Already Applied when its Git blob is 3dc7f7351646fe80c6f0de26d673b6da1b073600, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 28: the invitation behind the member-management key), each matched once, and change nothing else:

   a) replace the line
   ```text
   - **Suspend, password reset, TOTP reset.** One door, `public.request_user_security_action(user, action)`, asks
   ```
   with
   ```text
   - **Suspend, password reset, TOTP reset, invitation.** One door, `public.request_user_security_action(user, action, reason)`, asks
   ```

   b) replace the line
   ```text
     the event (`password_reset`, `totp_reset`) and returns the target's auth user id. The Auth admin call lives only
   ```
   with
   ```text
     the event (`password_reset`, `totp_reset`, `user_invited`) and returns the target's auth user id. An invitation is only
     for an active member with no sign-in identity, so it returns NULL (`20261224100000`). The Auth admin call lives only
   ```

   The resulting file's Git blob is 3dc7f7351646fe80c6f0de26d673b6da1b073600.

12. Check whether `apps/web/messages/en.json` contains `"inviteTitle": "Welcome to ORVION",`; if so record Already Applied when its Git blob is 65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229, and otherwise stop and report. Otherwise make exactly these 6 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "confirmTitle": "Reset your password",
   ```
   insert
   ```text
       "inviteTitle": "Welcome to ORVION",
       "inviteDescription": "Your company added you as a member. Continue to choose your password. The link works once and only for an hour.",
   ```

   b) replace the lines
   ```text
       "linkExpired": "This reset link has expired or was already used. Ask your administrator for a new one.",
       "passwordChanged": "Your password was changed and every session was signed out. Sign in with the new password.",
   ```
   with
   ```text
       "linkExpired": "This link has expired or was already used. Ask your administrator for a new one.",
       "passwordChanged": "Your new password is saved and every session was signed out. Sign in with the new password.",
   ```

   c) replace the line
   ```text
         "expired": "This reset session has expired. Ask your administrator for a new link.",
   ```
   with
   ```text
         "expired": "The time to choose a password has passed. Ask your administrator for a new link.",
   ```

   d) immediately after the line
   ```text
         "user_identity_bound": "Member's sign-in linked",
   ```
   insert
   ```text
         "user_invited": "Member invited",
   ```

   e) immediately after the line
   ```text
       "resetMfa": "Reset authenticator",
   ```
   insert
   ```text
       "securityReason": "Note (optional)",
       "securityReasonHint": "Saved with the change in the activity log.",
       "invite": "Send invitation",
       "inviteIntro": "This member has not signed in yet. Send an email with a link to choose a password; the link works once and for an hour, and you can send a new one. Each invitation is recorded.",
       "inviteDone": "An invitation was sent to the member's email.",
   ```

   f) replace the line
   ```text
         "noEmail": "This member has no email to send a reset to.",
   ```
   with
   ```text
         "noEmail": "This member has no email to send to.",
   ```

   The resulting file's Git blob is 65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229.

13. Check whether `apps/web/messages/ar.json` contains `"inviteTitle": "مرحبًا بك في ORVION",`; if so record Already Applied when its Git blob is 33798160aa32e7616997e0cac0c6749eeb39c9f9, and otherwise stop and report. Otherwise make exactly these 6 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "confirmTitle": "إعادة تعيين كلمة المرور",
   ```
   insert
   ```text
       "inviteTitle": "مرحبًا بك في ORVION",
       "inviteDescription": "أضافتك شركتك عضوًا. تابع لاختيار كلمة المرور. يعمل الرابط مرة واحدة ولمدة ساعة فقط.",
   ```

   b) replace the lines
   ```text
       "linkExpired": "انتهت صلاحية رابط إعادة التعيين أو استُخدم من قبل. اطلب رابطًا جديدًا من المسؤول.",
       "passwordChanged": "تم تغيير كلمة المرور وتسجيل الخروج من كل الجلسات. سجّل الدخول بكلمة المرور الجديدة.",
   ```
   with
   ```text
       "linkExpired": "انتهت صلاحية هذا الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا من المسؤول.",
       "passwordChanged": "حُفظت كلمة المرور الجديدة وتم تسجيل الخروج من كل الجلسات. سجّل الدخول بها.",
   ```

   c) replace the line
   ```text
         "expired": "انتهت جلسة إعادة التعيين. اطلب رابطًا جديدًا من المسؤول.",
   ```
   with
   ```text
         "expired": "انتهى وقت اختيار كلمة المرور. اطلب رابطًا جديدًا من المسؤول.",
   ```

   d) immediately after the line
   ```text
         "user_identity_bound": "ربط تسجيل دخول العضو",
   ```
   insert
   ```text
         "user_invited": "دعوة عضو",
   ```

   e) immediately after the line
   ```text
       "resetMfa": "إعادة تعيين تطبيق المصادقة",
   ```
   insert
   ```text
       "securityReason": "ملاحظة (اختياري)",
       "securityReasonHint": "تُحفظ مع التغيير في سجل النشاط.",
       "invite": "إرسال الدعوة",
       "inviteIntro": "لم يسجّل هذا العضو الدخول بعد. أرسل إليه بريدًا فيه رابط لاختيار كلمة المرور؛ يعمل الرابط مرة واحدة ولمدة ساعة، ويمكنك إرسال رابط جديد. كل دعوة تُسجَّل.",
       "inviteDone": "أُرسلت الدعوة إلى بريد العضو.",
   ```

   f) replace the line
   ```text
         "noEmail": "لا يوجد بريد لهذا العضو لإرسال إعادة التعيين إليه.",
   ```
   with
   ```text
         "noEmail": "لا يوجد بريد لهذا العضو للإرسال إليه.",
   ```

   The resulting file's Git blob is 33798160aa32e7616997e0cac0c6749eeb39c9f9.

14. Check whether `apps/web/src/lib/crm-forms.ts` contains `/** One account-control request (userSecurity), with the note a suspension may carry; the data`; if so record Already Applied when its Git blob is d4be59e50a8a843bc2d912803e0d25bf62db083c, and otherwise stop and report. Otherwise make exactly this one edit (the account-control form parser with the invitation and the suspension note), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return { ok: true, value: { userId, fullName, phone: phone ?? "" } };
   }

   ```
   insert
   ```text
   /** One account-control request (userSecurity), with the note a suspension may carry; the database stores it on the event. */
   const SECURITY_ACTIONS = ["suspend", "unsuspend", "reset_password", "reset_mfa", "invite"] as const;
   export type SecurityAction = (typeof SECURITY_ACTIONS)[number];
   export type AccountSecurityInput = { userId: string; action: SecurityAction; reason: string | null };

   export function parseAccountSecurityForm(fields: Fields): Parsed<AccountSecurityInput> {
     const userId = uuid(fields, "userId");
     const wanted = text(fields, "action");
     const action = SECURITY_ACTIONS.find((a) => a === wanted);
     const why = reason(fields);
     if (!userId || !action || !why.ok) return { ok: false };
     return { ok: true, value: { userId, action, reason: why.value } };
   }

   ```

   The resulting file's Git blob is d4be59e50a8a843bc2d912803e0d25bf62db083c.

15. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `parseAccountSecurityForm,`; if so record Already Applied when its Git blob is 6c4edf6ffa81af9a40c935f5ef64d66aab9be259, and otherwise stop and report. Otherwise make exactly these 2 edits (unit tests of the account-control form parser), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseSupplierPaymentForm,
   ```
   insert
   ```text
     parseAccountSecurityForm,
   ```

   b) immediately after the lines
   ```text
         expect(parseDepartmentForm(department(over))).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("parseAccountSecurityForm", () => {
     const ask = (over: Record<string, string>) => parseAccountSecurityForm(form({ userId: KEY, action: "suspend", ...over }));

     it("reads the action and an optional note, trimmed", () => {
       expect(ask({ reason: " Lost laptop " })).toEqual({ ok: true, value: { userId: KEY, action: "suspend", reason: "Lost laptop" } });
       expect(ask({ action: "invite" })).toEqual({ ok: true, value: { userId: KEY, action: "invite", reason: null } });
       expect(ask({ reason: " " })).toEqual({ ok: true, value: { userId: KEY, action: "suspend", reason: null } });
     });

     it("refuses an unknown action, a bad member id and a note too long or with control characters", () => {
       for (const over of [{ action: "delete" }, { action: "" }, { userId: "x" }, { reason: "x".repeat(501) }, { reason: "a\u0007b" }] as Record<string, string>[]) expect(ask(over)).toEqual({ ok: false });
     });
   });

   ```

   The resulting file's Git blob is 6c4edf6ffa81af9a40c935f5ef64d66aab9be259.

16. Check whether `apps/web/src/lib/crm.ts` contains `// A member with no sign-in yet has nothing to reset; they can be sent the invitation`; if so record Already Applied when its Git blob is 1682751aeb87d8461fb67b753db63ebe09006101, and otherwise stop and report. Otherwise make exactly this one edit (the member page data: who may be invited), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       maySecure: options.mayManageUsers && u.auth_user_id !== null && reaches(manager, id, position),
   ```
   insert
   ```text
       // A member with no sign-in yet has nothing to reset; they can be sent the invitation instead (the same function).
       mayInvite: options.mayManageUsers && u.auth_user_id === null && u.is_active && reaches(manager, id, position),
   ```

   The resulting file's Git blob is 1682751aeb87d8461fb67b753db63ebe09006101.

17. Check whether `apps/web/src/lib/database.types.ts` contains `"p_reason"?: string,"p_user_id": string }; Returns: string`; if so record Already Applied when its Git blob is 1a84e51d876062961b29ac1f987bf55b481f4211, and otherwise stop and report. Otherwise make exactly this one edit (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
   { Args: { "p_action": string,"p_user_id": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_action": string,"p_reason"?: string,"p_user_id": string }; Returns: string
   ```

   The resulting file's Git blob is 1a84e51d876062961b29ac1f987bf55b481f4211.

18. Check whether `apps/web/src/lib/mfa.ts` contains `/** The email links /auth/confirm opens. Both carry the same short session`; if so record Already Applied when its Git blob is eb84183c17e013ce73db37d3a2995bb400da2a9e, and otherwise stop and report. Otherwise make exactly this one edit (the known kinds of e-mail link), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return input.highRisk ? "enroll" : "ok";
   }

   ```
   insert
   ```text
   /** The email links /auth/confirm opens. Both carry the same short session: it chooses a password and then ends. */
   export type EmailLink = "recovery" | "invite";

   export function isEmailLink(value: unknown): value is EmailLink {
     return value === "recovery" || value === "invite";
   }

   ```

   The resulting file's Git blob is eb84183c17e013ce73db37d3a2995bb400da2a9e.

19. Check whether `apps/web/src/lib/mfa.test.ts` contains `import { isEmailLink, isFreshRecovery, isHighRisk, mfaStep, minPasswordLength, passwordFits }`; if so record Already Applied when its Git blob is 03936f53606a5cc5b3e4a7054158e9c0f73f3a56, and otherwise stop and report. Otherwise make exactly these 2 edits (unit tests of the link kinds), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { isFreshRecovery, isHighRisk, mfaStep, minPasswordLength, passwordFits } from "./mfa";
   ```
   with
   ```text
   import { isEmailLink, isFreshRecovery, isHighRisk, mfaStep, minPasswordLength, passwordFits } from "./mfa";
   ```

   b) immediately after the lines
   ```text
       expect(mfaStep({ highRisk: true, currentLevel: null, nextLevel: null })).toBe("enroll");
     });
   });

   ```
   insert
   ```text
   describe("isEmailLink", () => {
     it("is true only for the two links our emails carry", () => {
       expect(isEmailLink("recovery")).toBe(true);
       expect(isEmailLink("invite")).toBe(true);
       for (const other of ["magiclink", "signup", "email_change", "Invite", "", null, undefined, ["invite"]]) expect(isEmailLink(other)).toBe(false);
     });
   });

   ```

   The resulting file's Git blob is 03936f53606a5cc5b3e4a7054158e9c0f73f3a56.

20. Check whether `apps/web/src/app/actions/admin.ts` contains `parseAccountSecurityForm,`; if so record Already Applied when its Git blob is a28aaa3055998ca64994596a67ea04b850e5d31c, and otherwise stop and report. Otherwise make exactly these 12 edits (the server action that asks for an account control), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     echo,
   ```
   insert
   ```text
     parseAccountSecurityForm,
   ```

   b) immediately after the line
   ```text
     parseUserForm,
   ```
   insert
   ```text
     type SecurityAction,
   ```

   c) replace the lines
   ```text
   export type SecurityAction = "suspend" | "unsuspend" | "reset_password" | "reset_mfa";
   export type SecurityState = { error: "invalid" | "denied" | "rateLimited" | "noEmail" | "failed" } | { done: SecurityAction } | undefined;

   const SECURITY_ACTIONS = new Set<string>(["suspend", "unsuspend", "reset_password", "reset_mfa"]);
   const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
   ```
   with
   ```text
   type SecurityError = "invalid" | "denied" | "rateLimited" | "noEmail" | "failed";
   export type SecurityState = { error: SecurityError; reason: string } | { done: SecurityAction } | undefined;
   ```

   d) replace the lines
   ```text
    * Account control (SPEC-356): suspend, unsuspend, a password-reset email or a TOTP reset, through the user-security Edge
    * Function, the only holder of the Auth admin key. The function asks the database first (request_user_security_action,
    * as the signed-in user), which decides the key, the tenant, the chart and the rate limit.
   ```
   with
   ```text
    * Account control (SPEC-356): suspend, unsuspend, a password-reset email, a TOTP reset or the invitation of a member who
    * has no sign-in yet, through the user-security Edge Function, the only holder of the Auth admin key. The function asks
    * the database first (request_user_security_action, as the signed-in user), which decides the key, the tenant, the chart
    * and the rate limit, and keeps the optional note. A refusal gives the typed note back.
   ```

   e) replace the lines
   ```text
     const userId = String(formData.get("userId") ?? "");
     const action = String(formData.get("action") ?? "");
     if (!UUID.test(userId) || !SECURITY_ACTIONS.has(action)) return { error: "invalid" };
   ```
   with
   ```text
     const refuse = (error: SecurityError) => ({ error, reason: String(formData.get("reason") ?? "") });
     const parsed = parseAccountSecurityForm(formData);
     if (!parsed.ok) return refuse("invalid");
     const { userId, action, reason } = parsed.value;
   ```

   f) replace the lines
   ```text
     if (!supabase) return { error: "denied" };
     const { error } = await supabase.functions.invoke("user-security", { body: { user_id: userId, action } });
   ```
   with
   ```text
     if (!supabase) return refuse("denied");
     const { error } = await supabase.functions.invoke("user-security", { body: { user_id: userId, action, reason } });
   ```

   g) replace the line
   ```text
       if (!(error instanceof FunctionsHttpError)) return { error: "failed" };
   ```
   with
   ```text
       if (!(error instanceof FunctionsHttpError)) return refuse("failed");
   ```

   h) replace the lines
   ```text
       if (status === 429) return { error: "rateLimited" };
       if (status === 409) return { error: "noEmail" };
       if (status === 401 || status === 403) return { error: "denied" };
   ```
   with
   ```text
       if (status === 429) return refuse("rateLimited");
       if (status === 409) return refuse("noEmail");
       if (status === 401 || status === 403) return refuse("denied");
   ```

   i) replace the line
   ```text
         return { error: body?.error === "invalid" ? "invalid" : "denied" };
   ```
   with
   ```text
         return refuse(body?.error === "invalid" ? "invalid" : "denied");
   ```

   j) replace the line
   ```text
       return { error: "failed" };
   ```
   with
   ```text
       return refuse("failed");
   ```

   k) replace the line
   ```text
     // A suspension changes the page (the member reads as inactive); a reset only sends or clears, so it says so in place.
   ```
   with
   ```text
     // A suspension changes the page (the member reads as inactive); a reset or an invitation only sends or clears, so it says so in place.
   ```

   l) replace the line
   ```text
     return { done: action as SecurityAction };
   ```
   with
   ```text
     return { done: action };
   ```

   The resulting file's Git blob is a28aaa3055998ca64994596a67ea04b850e5d31c.

21. Check whether `apps/web/src/app/actions/auth.ts` contains `import { isEmailLink, passwordFits } from "@/lib/mfa";`; if so record Already Applied when its Git blob is 83112669faaa1e30c97caafe17e34d2a0bcd916c, and otherwise stop and report. Otherwise make exactly these 4 edits (the server action that opens an e-mail link and sets the password), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { passwordFits } from "@/lib/mfa";
   ```
   with
   ```text
   import { isEmailLink, passwordFits } from "@/lib/mfa";
   ```

   b) replace the line
   ```text
    * Opens the session a password-reset email links to. The link lands on a page with a button rather than verifying on
   ```
   with
   ```text
    * Opens the session a password-reset or invitation email links to. The link lands on a page with a button rather than verifying on
   ```

   c) replace the line
   ```text
     if (!TOKEN_HASH.test(tokenHash)) return redirect({ href: expired, locale });
   ```
   with
   ```text
     const type = formData.get("type");
     if (!TOKEN_HASH.test(tokenHash) || !isEmailLink(type)) return redirect({ href: expired, locale });
   ```

   d) replace the line
   ```text
     const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
   ```
   with
   ```text
     const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
   ```

   The resulting file's Git blob is 83112669faaa1e30c97caafe17e34d2a0bcd916c.

22. Check whether `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` contains `{data.mayInvite ? (`; if so record Already Applied when its Git blob is 7ca9b5f2bbac7698bbaa80189362ce79f03abf83, and otherwise stop and report. Otherwise make exactly this one edit (the member page with the invitation), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
             </div>
           </Section>
         ) : null}

   ```
   insert
   ```text
         {data.mayInvite ? (
           <Section id="security" title={a("securitySection")}>
             <p className="text-sm text-muted-foreground">{a("inviteIntro")}</p>
             <div data-testid="account-invite">
               <AccountSecurityForm userId={user.id} action="invite" />
             </div>
           </Section>
         ) : null}

   ```

   The resulting file's Git blob is 7ca9b5f2bbac7698bbaa80189362ce79f03abf83.

23. Check whether `apps/web/src/app/[locale]/auth/confirm/page.tsx` contains `import { isEmailLink } from "@/lib/mfa";`; if so record Already Applied when its Git blob is d73ec46efeeb49c20f64a13bdf3140a669903b7e, and otherwise stop and report. Otherwise make exactly these 4 edits (the confirm page for an invitation), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { redirect } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { isEmailLink } from "@/lib/mfa";
   ```

   b) replace the line
   ```text
   /** Where the password-reset email lands (templates/recovery.html): one button opens the recovery session. */
   ```
   with
   ```text
   /** Where the password-reset and invitation emails land (supabase/templates): one button opens the session they carry. */
   ```

   c) replace the line
   ```text
     if (!tokenHash || query.type !== "recovery") redirect({ href: { pathname: "/sign-in", query: { link: "expired" } }, locale });
   ```
   with
   ```text
     const type = isEmailLink(query.type) ? query.type : null;
     if (!tokenHash || !type) return redirect({ href: { pathname: "/sign-in", query: { link: "expired" } }, locale });
   ```

   d) replace the lines
   ```text
       <AuthShell title={t("confirmTitle")} description={t("confirmDescription")}>
         <ConfirmRecoveryForm tokenHash={tokenHash} />
   ```
   with
   ```text
       <AuthShell
         title={type === "invite" ? t("inviteTitle") : t("confirmTitle")}
         description={type === "invite" ? t("inviteDescription") : t("confirmDescription")}
       >
         <ConfirmRecoveryForm tokenHash={tokenHash} type={type} />
   ```

   The resulting file's Git blob is d73ec46efeeb49c20f64a13bdf3140a669903b7e.

24. Check whether `apps/web/src/components/auth/recovery-forms.tsx` contains `import type { EmailLink } from "@/lib/mfa";`; if so record Already Applied when its Git blob is b2e5c8590ee8c1216cef5847968fb6d82a51b0b3, and otherwise stop and report. Otherwise make exactly these 3 edits (the confirm form with the text of each link kind), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Input } from "@/components/ui/input";
   ```
   insert
   ```text
   import type { EmailLink } from "@/lib/mfa";
   ```

   b) replace the lines
   ```text
   /** One button that spends the reset link's token; the token travels in the form body, never in a later URL. */
   export function ConfirmRecoveryForm({ tokenHash }: { tokenHash: string }) {
   ```
   with
   ```text
   /** One button that spends the email link's token; the token travels in the form body, never in a later URL. */
   export function ConfirmRecoveryForm({ tokenHash, type }: { tokenHash: string; type: EmailLink }) {
   ```

   c) immediately after the line
   ```text
         <input type="hidden" name="tokenHash" value={tokenHash} />
   ```
   insert
   ```text
         <input type="hidden" name="type" value={type} />
   ```

   The resulting file's Git blob is b2e5c8590ee8c1216cef5847968fb6d82a51b0b3.

25. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `import { Check, CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";`; if so record Already Applied when its Git blob is 6540e01d512714819916ce4847f76e66ebb94a76, and otherwise stop and report. Otherwise make exactly these 8 edits (the invitation and the suspension note on the account form), each matched once, and change nothing else:

   a) replace the lines
   ```text
     revokeRole,
     type SecurityAction,
   ```
   with
   ```text
     revokeRole,
   ```

   b) replace the line
   ```text
   import { Check, CodeSelect, WriteAlert } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { Check, CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
   ```

   c) immediately after the line
   ```text
   import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
   ```
   insert
   ```text
   import type { SecurityAction } from "@/lib/crm-forms";
   ```

   d) replace the lines
   ```text
    * One account-control button (userSecurity): suspend or unsuspend, a password-reset email, or a TOTP reset. The database
    * decides whether this member is below the viewer in the chart; the button only spares an obvious refusal.
   ```
   with
   ```text
    * One account-control button (userSecurity): suspend or unsuspend, a password-reset email, a TOTP reset, or the invitation. The database
    * decides whether this member is below the viewer in the chart; the button only spares an obvious refusal. Suspending and
    * lifting a suspension take a short note, which the activity log keeps.
   ```

   e) replace the line
   ```text
     const label = { suspend: t("suspend"), unsuspend: t("unsuspend"), reset_password: t("resetPassword"), reset_mfa: t("resetMfa") }[action];
   ```
   with
   ```text
     const label = { suspend: t("suspend"), unsuspend: t("unsuspend"), reset_password: t("resetPassword"), reset_mfa: t("resetMfa"), invite: t("invite") }[action];
     const noted = action === "suspend" || action === "unsuspend";
   ```

   f) replace the line
   ```text
       <form action={formAction} aria-label={label} className="flex flex-col items-start gap-2">
   ```
   with
   ```text
       <form action={formAction} aria-label={label} className={noted ? "flex basis-full flex-col items-start gap-2" : "flex flex-col items-start gap-2"}>
   ```

   g) replace the line
   ```text
             {state.done === "reset_password" ? t("resetPasswordDone") : t("resetMfaDone")}
   ```
   with
   ```text
             {state.done === "reset_password" ? t("resetPasswordDone") : state.done === "invite" ? t("inviteDone") : t("resetMfaDone")}
   ```

   h) immediately after the lines
   ```text
           </p>
         ) : null}
   ```
   insert
   ```text
         {noted ? (
           <div className="w-full max-w-lg">
             <ReasonField id={`${action}-reason`} label={t("securityReason")} hint={t("securityReasonHint")} value={state && "error" in state ? state.reason : undefined} />
           </div>
         ) : null}
   ```

   The resulting file's Git blob is 6540e01d512714819916ce4847f76e66ebb94a76.

26. Check whether `apps/web/e2e/admin.spec.ts` contains `They have no sign-in yet, so the page offers an invitation and none of the resets.`; if so record Already Applied when its Git blob is a766924a6a9e8c5063e1ce79768a81e95d3f353f, and otherwise stop and report. Otherwise make exactly these 2 edits (browser tests of the member page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await expect(page.getByRole("main").getByText(A.invited, { exact: true })).toBeVisible();
   ```
   insert
   ```text
     // They have no sign-in yet, so the page offers an invitation and none of the resets.
     await expect(page.getByTestId("account-invite").getByRole("button", { name: A.invite, exact: true })).toBeVisible();
     await expect(page.getByTestId("account-security")).toHaveCount(0);
     await expect(page.locator("textarea[name=reason]")).toHaveCount(0);
   ```

   b) immediately after the line
   ```text
     await expect(page.getByTestId("out-of-reach")).toHaveCount(0);
   ```
   insert
   ```text
     // Suspending takes an optional note; the resets beside it take none.
     const suspend = page.getByTestId("account-security").getByRole("form", { name: A.suspend, exact: true });
     await expect(suspend.getByRole("textbox", { name: A.securityReason })).toHaveAccessibleDescription(A.securityReasonHint);
     await expect(suspend.getByRole("button", { name: A.suspend, exact: true })).toBeVisible();
     await expect(page.getByTestId("account-security").locator("textarea")).toHaveCount(1);
     await expectAccessible(page);
   ```

   The resulting file's Git blob is a766924a6a9e8c5063e1ce79768a81e95d3f353f.

27. Check whether `apps/web/e2e/auth.spec.ts` contains `import { randomBytes, randomUUID } from "node:crypto";`; if so record Already Applied when its Git blob is 1a9af5657e06b13d1aeb0ed62d7393a5bb1d43d6, and otherwise stop and report. Otherwise make exactly these 3 edits (browser tests of the invitation link), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { expect, test } from "./fixtures";
   ```
   insert
   ```text
   import { randomBytes, randomUUID } from "node:crypto";
   import { createClient } from "@supabase/supabase-js";
   ```

   b) immediately after the line
   ```text
   import { accountEmail, TENANTS } from "../scripts/local-fixture.mjs";
   ```
   insert
   ```text
   import { stackStatus } from "../scripts/local-stack.mjs";
   ```

   c) immediately after the lines
   ```text
     await expect(credit).toContainText(en.Suppliers.exposure);
   });

   ```
   insert
   ```text
   test("an invitation link welcomes a new person, lets them choose a password once, and then they sign in", async ({ page }) => {
     const { apiUrl, secretKey } = stackStatus();
     const { admin } = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
     const invited = `invited-${randomUUID().slice(0, 8)}@example.test`;
     const { data, error } = await admin.generateLink({ type: "invite", email: invited });
     expect(error).toBeNull();
     const link = `/en/auth/confirm?token_hash=${data.properties!.hashed_token}&type=invite`;
     const chosen = `${randomBytes(18).toString("base64url")}aA1!`;
     const R = en.Recovery;
     try {
       // A kind of link our emails never carry is refused before anything is spent.
       await page.goto(link.replace("type=invite", "type=magiclink"));
       await expect(page).toHaveURL(/\/en\/sign-in\?link=expired$/);

       await page.goto(link);
       await expect(page.getByText(R.inviteTitle, { exact: true })).toBeVisible();
       await expect(page.getByText(R.confirmTitle, { exact: true })).toHaveCount(0);
       await expectAccessible(page);
       await page.getByRole("button", { name: R.continue, exact: true }).click();

       await expect(page).toHaveURL(/\/en\/set-password$/);
       await page.locator("#password").fill(chosen);
       await page.locator("#confirm").fill(chosen);
       await page.getByRole("button", { name: R.submit, exact: true }).click();
       await expect(page).toHaveURL(/\/en\/sign-in\?password=changed$/);
       await expect(page.getByText(R.passwordChanged)).toBeVisible();

       await signIn(page, "en", invited, labels("en"), chosen);
       await expect(page.getByRole("status").filter({ hasText: en.App.noMembership })).toBeVisible();
       await expect(page.getByRole("button", { name: en.App.claim })).toBeVisible();

       // The link worked once.
       await page.context().clearCookies();
       await page.goto(link);
       await page.getByRole("button", { name: R.continue, exact: true }).click();
       await expect(page).toHaveURL(/\/en\/sign-in\?link=expired$/);
       await expect(page.getByText(R.linkExpired)).toBeVisible();
     } finally {
       await admin.deleteUser(data.user!.id);
     }
   });
   ```

   The resulting file's Git blob is 1a9af5657e06b13d1aeb0ed62d7393a5bb1d43d6.

28. Check whether `supabase/config.toml` contains `# Invitation of a member without a sign-in, sent only by the user-security Edge Function`; if so record Already Applied when its Git blob is 61bb39c043147f3a682d509611d919d4863d0c9e, and otherwise stop and report. Otherwise make exactly these 2 edits (the local e-mail template and the outside door), each matched once, and change nothing else:

   a) replace the lines
   ```text
   # Uncomment to customize email template
   # [auth.email.template.invite]
   # subject = "You have been invited"
   # content_path = "./supabase/templates/invite.html"
   ```
   with
   ```text
   # Invitation of a member without a sign-in, sent only by the user-security Edge Function; same landing page as the reset.
   [auth.email.template.invite]
   subject = "You are invited to ORVION"
   content_path = "./supabase/templates/invite.html"
   ```

   b) immediately after the lines
   ```text
   # [edge_runtime.secrets]
   # secret_key = "env(SECRET_VALUE)"

   ```
   insert
   ```text
   # A public door that only answers "are the scheduled jobs healthy"; it checks no caller by design.
   [functions.job-health]
   verify_jwt = false

   ```

   The resulting file's Git blob is 61bb39c043147f3a682d509611d919d4863d0c9e.

29. Check whether `supabase/functions/user-security/index.ts` contains `// SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset, TOTP reset a`; if so record Already Applied when its Git blob is 45d94ee4289256f9046af29273e1f91446450883, and otherwise stop and report. Otherwise make exactly these 12 edits (the account security function with the invitation), each matched once, and change nothing else:

   a) replace the line
   ```text
   // SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset and TOTP reset.
   ```
   with
   ```text
   // SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset, TOTP reset and the invitation.
   ```

   b) replace the lines
   ```text
   // id. Only then does this function touch Auth. It decides nothing itself: a second rule set out here
   // would be a second authorization system (canon 35).
   ```
   with
   ```text
   // id (none for an invitation: nobody has claimed that membership yet). Only then does this function
   // touch Auth. It decides nothing itself: a second rule set out here would be a second authorization
   // system (canon 35). An optional `reason` goes to the database unchanged; the audit event keeps it.
   ```

   c) immediately after the line
   ```text
   //                   sign-in, which the app requires for a high-risk role.
   ```
   insert
   ```text
   //   invite          an invitation email to the address the administrator gave the member. Its link opens
   //                   the page where the member chooses a password; joining the company stays a separate
   //                   step, by the verified address (`app.activate_membership`).
   //
   // INVITING AN ADDRESS SOMEBODY ALREADY SIGNED UP WITH. Auth keeps the password of an unconfirmed account,
   // so a stranger could sign up with a member's address first and wait for the member to confirm it. The
   // password is therefore replaced with a random one BEFORE the email goes out; if that fails, no email is
   // sent. A confirmed account proves its owner reads that mailbox: it gets the ordinary password email.
   ```

   d) replace the line
   ```text
   const ACTIONS = new Set(["suspend", "unsuspend", "reset_password", "reset_mfa"]);
   ```
   with
   ```text
   const ACTIONS = new Set(["suspend", "unsuspend", "reset_password", "reset_mfa", "invite"]);
   ```

   e) immediately after the lines
   ```text
     });
   }

   ```
   insert
   ```text
   const TOO_MANY_EMAILS = { error: "rate_limited", message: "too many emails; try again later" };

   // Sent through the public recovery endpoint, so Auth's own email rate limit and template apply.
   function sendPasswordEmail(email: string) {
     const publicAuth = createClient(SUPABASE_URL, ANON_KEY, {
       auth: { persistSession: false, autoRefreshToken: false },
     });
     return publicAuth.auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}/auth/confirm` });
   }

   // A password nobody knows, in every character class Auth may ask for, within its 72 bytes.
   const deadPassword = () => `Aa1!${crypto.randomUUID()}`;

   ```

   f) replace the line
   ```text
     let input: { user_id?: unknown; action?: unknown };
   ```
   with
   ```text
     let input: { user_id?: unknown; action?: unknown; reason?: unknown };
   ```

   g) immediately after the lines
   ```text
       return reply(400, { error: "invalid", message: "user_id (uuid) and action are required" });
     }
   ```
   insert
   ```text
     const reason = input.reason ?? null;
     if (reason !== null && (typeof reason !== "string" || reason.length > 500)) {
       return reply(400, { error: "invalid", message: "reason is text of at most 500 characters" });
     }
   ```

   h) immediately after the line
   ```text
       p_action: action,
   ```
   insert
   ```text
       p_reason: reason,
   ```

   i) replace the line
   ```text
     if (typeof authUserId !== "string" || !UUID.test(authUserId)) {
   ```
   with
   ```text
     if (action !== "invite" && (typeof authUserId !== "string" || !UUID.test(authUserId))) {
   ```

   j) replace the line
   ```text
       if (action === "suspend" || action === "unsuspend") {
   ```
   with
   ```text
       if (action === "invite") {
         // The address is read as the caller, so the database's own read policy still decides.
         const { data: member, error: unread } = await asCaller.from("users").select("email").eq("id", userId).maybeSingle();
         if (unread) throw unread;
         const email = member?.email;
         if (!email) return reply(409, { error: "no_email", message: "the member has no email to send an invitation to" });
         const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email });
         let sendError;
         if (error) {
           if (error.code !== "email_exists") throw error;
           ({ error: sendError } = await sendPasswordEmail(email));
         } else {
           const { error: passwordError } = await admin.auth.admin.updateUserById(data.user.id, { password: deadPassword() });
           if (passwordError) throw passwordError;
           ({ error: sendError } = await admin.auth.admin.inviteUserByEmail(email));
         }
         if (sendError) {
           if (sendError.status === 429) return reply(429, TOO_MANY_EMAILS);
           throw sendError;
         }
       } else if (action === "suspend" || action === "unsuspend") {
   ```

   k) replace the lines
   ```text
         // Sent through the public recovery endpoint, so Auth's own email rate limit and template apply.
         const publicAuth = createClient(SUPABASE_URL, ANON_KEY, {
           auth: { persistSession: false, autoRefreshToken: false },
         });
         const { error: sendError } = await publicAuth.auth.resetPasswordForEmail(email, {
           redirectTo: `${SITE_URL}/auth/confirm`,
         });
   ```
   with
   ```text
         const { error: sendError } = await sendPasswordEmail(email);
   ```

   l) replace the line
   ```text
           if (sendError.status === 429) return reply(429, { error: "rate_limited", message: "too many emails; try again later" });
   ```
   with
   ```text
           if (sendError.status === 429) return reply(429, TOO_MANY_EMAILS);
   ```

   The resulting file's Git blob is 45d94ee4289256f9046af29273e1f91446450883.

30. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_user_id uuid, p_action text, p_reason text`; if so record Already Applied when its Git blob is b9e2c1a62bd61184817821fc3a21d3d03f0ddfac, and otherwise stop and report. Otherwise make exactly this one edit (the API contract: the three-argument request function), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `request_user_security_action` | p_user_id uuid, p_action text | `uuid` | invoker | MANAGE_USERS | - | users | 7 | yes |
   ```
   with
   ```text
   | `request_user_security_action` | p_user_id uuid, p_action text, p_reason text | `uuid` | invoker | MANAGE_USERS | - | users | 9 | yes |
   ```

   The resulting file's Git blob is b9e2c1a62bd61184817821fc3a21d3d03f0ddfac.

31. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-25 (CRM SPEC-377`; if so record Already Applied when its Git blob is a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0, and otherwise stop and report. Otherwise make exactly these 4 edits (the gap register), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373: AR-4, AR-5, USR-7 and TENANT-3 found and fixed; migrations `20261223090000` and `20261223100000`, guard tests 228 and 229.)
   ```
   with
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377: USR-8, OPS-8 and BOOK-15 found and fixed; migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231.)

   Previously: 2026-12-23 (CRM SPEC-373: AR-4, AR-5, USR-7 and TENANT-3 found and fixed; migrations `20261223090000` and `20261223100000`, guard tests 228 and 229.)
   ```

   b) immediately after the line
   ```text
   | BOOK-14 | **A booking item waiting for finance approval could reach `in_progress` or `completed` without it** | security · business rule | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-20 (CRM SPEC-365, `20261219100000`).** `advance_booking_item` checked the gate only on `confirmed` → `in_progress`, and a direct UPDATE of the status skipped it. Repair: one BEFORE UPDATE trigger `app.guard_booking_item_finance_gate` refuses every move into `in_progress` or `completed` while approval is required and not approved ("execution blocked: finance approval is required and not approved for this booking item"); session-less platform writers are exempt. Guard: `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`. | — | SPEC-365-finance-gates-price-caps-statements-and-instalments | 12-20 | 12-20 |
   ```
   insert
   ```text
   | BOOK-15 | **The departure checklist did not ask whether the supplier had confirmed** | business rule · operations | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224120000`).** A trip could look ready while a service was not confirmed or a hotel had no confirmation number. Repair: `app.booking_departure_checklist` returns one more line for each such service. It informs and blocks nothing. Guard: `223_staff_agenda_checklist_board_conversion_and_segments_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```

   c) immediately after the line
   ```text
   | USR-7 | **A member could not correct their own phone, a change of a member's name or phone left no record, and a deactivation never carried its reason** | product · audit | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-23 (CRM SPEC-373, `20261223100000`).** Only a holder of `MANAGE_USERS` could change a phone; the event `user_deactivated` always stored an empty reason. Repair: `public.set_my_phone` changes the caller's own phone and nothing else; `user_details_changed` records who changed which detail; `public.set_user_active` takes an optional reason and the event keeps it. Name, email, role and branch stay administrator-only. Guard: `229_own_phone_deactivation_reason_and_company_details_test.sql`. | — | SPEC-373-price-bound-approval-own-phone-and-recorded-company-details | 12-23 | 12-23 |
   ```
   insert
   ```text
   | USR-8 | **A member created by an administrator had no way to a first sign-in, and a suspension carried no note** | product · security | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224100000`).** The member's record existed but nothing sent an invitation, so a sign-in had to be made outside the application. Repair: `request_user_security_action` accepts `invite` for a member of the caller's own company who has no sign-in, under `MANAGE_USERS` and the existing step-up; the Edge Function `user-security` sends one e-mail and the member chooses the password; suspending or lifting a suspension takes an optional note of at most 500 characters, kept on the status change and on the event. No administrator sees a password or a link. Guard: `230_invite_a_member_to_sign_in_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```

   d) immediately after the line
   ```text
   | OPS-7 | **`bootstrap.ps1` could not hand off to `prepare.ps1` on a fresh Windows client** | operations / workstation | Medium | O | 6 | — | ✅ | **✅ FIXED 2026-10-13 (SPEC-277).** **PROVEN 2026-10-13:** with no execution policy set in any scope, a Windows client's effective policy is Restricted (Microsoft Learn, about_Execution_Policies). `irm … \| iex` runs the bootstrap text under it, but its `& .workstation\prepare.ps1` was refused with "running scripts is disabled on this system", so the documented one-command recovery stopped after the clone. Reproduced with `powershell.exe -ExecutionPolicy Restricted`. The owner workstation masked it: its CurrentUser policy is RemoteSigned. **Repaired:** the bootstrap hands off through `workstation.cmd`, which starts `prepare.ps1` with a process-scoped `-ExecutionPolicy Bypass` and changes no persistent policy; under Restricted that hand-off ran the provisioner and returned its exit code (0 and 3 both carried) | — | SPEC-277 | 10-13 | 10-13 |
   ```
   insert
   ```text
   | OPS-8 | **A scheduled job that failed or no longer started was reported to nobody** | operations · observability | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224110000`).** `app.scheduled_job_health` reported missing and switched-off jobs only. Repair: it also reports a job whose latest runs failed and a job that no longer starts; a daily cleanup keeps seven days of run history; the Edge Function `job-health` answers only yes (200) or no (503) to an outside watcher. Guard: `231_a_stopped_job_is_reported_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```

   The resulting file's Git blob is a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0.

32. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-25 (CRM SPEC-377`; if so record Already Applied when its Git blob is ce08ef27a74afdf13e27f4d7dea790edeb606b10, and otherwise stop and report. Otherwise make exactly these 3 edits (the surface disposition), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373: `approval_requests`, `tenants` and `users` keep their dispositions and gain AR-4, AR-5, TENANT-3 and USR-7, proved by tests 228 and 229.)
   ```
   with
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377: `users` and `booking_items` keep their dispositions and gain USR-8 and BOOK-15, proved by tests 223 and 230.)

   Previously: 2026-12-23 (CRM SPEC-373: `approval_requests`, `tenants` and `users` keep their dispositions and gain AR-4, AR-5, TENANT-3 and USR-7, proved by tests 228 and 229.)
   ```

   b) replace the line
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, BOOK-14, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13. **2026-12-20 (CRM SPEC-365, BOOK-14):** one trigger refuses every move into `in_progress` or `completed` while finance approval is required and not approved, on the RPC and the direct UPDATE door alike; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, BOOK-14, BOOK-15, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13. **2026-12-20 (CRM SPEC-365, BOOK-14):** one trigger refuses every move into `in_progress` or `completed` while finance approval is required and not approved, on the RPC and the direct UPDATE door alike; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```

   c) replace the line
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6, USR-7 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. **2026-12-23 (CRM SPEC-373, USR-7):** `public.set_my_phone` changes only the caller's own phone, `user_details_changed` records changes of name and phone, and a deactivation keeps its reason; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. USR-4 stays open. |
   ```
   with
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6, USR-7, USR-8 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. **2026-12-23 (CRM SPEC-373, USR-7):** `public.set_my_phone` changes only the caller's own phone, `user_details_changed` records changes of name and phone, and a deactivation keeps its reason; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. USR-4 stays open. |
   ```

   The resulting file's Git blob is ce08ef27a74afdf13e27f4d7dea790edeb606b10.

33. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-25 (CRM SPEC-377`; if so record Already Applied when its Git blob is c0183f27ce5dec7787e5f8713c36e2424d18ead1, and otherwise stop and report. Otherwise make exactly this one edit (the execution plan), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: a finance approval holds only for the price it was asked for, the requester can withdraw the request again, a member corrects their own phone, a deactivation carries its reason, and changes to a member's details or to the company's details are recorded. Migrations `20261223090000` and `20261223100000`, guard tests 228 and 229. The three hosted workflows take their local ports from below the range Linux gives to outgoing connections. The screens for these doors are a later contract.)
   ```
   with
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377, under the owner's order of 2026-12-23 that account e-mails must work before launch and the standing Gate 2 of 2026-11-30: an administrator invites a member to sign in by e-mail and never sees a password or a link, a suspension can carry a note, a scheduled job that failed or stopped is reported, and the departure checklist asks whether the supplier confirmed. Migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231. No hosted setting changes: the hosted e-mail sender and the outside watcher come with the online launch.)

   Previously: 2026-12-23 (CRM SPEC-373, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: a finance approval holds only for the price it was asked for, the requester can withdraw the request again, a member corrects their own phone, a deactivation carries its reason, and changes to a member's details or to the company's details are recorded. Migrations `20261223090000` and `20261223100000`, guard tests 228 and 229. The three hosted workflows take their local ports from below the range Linux gives to outgoing connections. The screens for these doors are a later contract.)
   ```

   The resulting file's Git blob is c0183f27ce5dec7787e5f8713c36e2424d18ead1.

34. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 307 migrations**`; if so record Already Applied when its Git blob is 7756135a52711b01e9fb0de72a33560c2d971ff7, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 307 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 304 migrations** (latest `20261223100000`), ledger `ff13af9eac02750cd9385243637b59ea`. full-function-surface hash `1d24ce0edd7bd43dd519317a8e8b21bf` (502 functions), structural-surface hash `b349ecc9054ab7027632ef3e962e7c70` (3,957 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-23. **129 client RPCs**. Suite **229 files / 5302 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 307 migrations** (latest `20261224120000`), ledger `26f40ebd43097cb1c7d183c8d35ad997`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 304 (`20261223100000`) until SPEC-377 is applied; at that state: full-function-surface hash `1d24ce0edd7bd43dd519317a8e8b21bf` (502 functions), structural-surface hash `b349ecc9054ab7027632ef3e962e7c70` (3,957 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-23. **129 client RPCs**. Suite **231 files / 5374 assertions**.
   ```

   The resulting file's Git blob is 7756135a52711b01e9fb0de72a33560c2d971ff7.

35. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 95 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 307 migrations, latest `20261224120000`, fingerprint `26f40ebd43097cb1c7d183c8d35ad997`, 231 files and 5374 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 304, `20261223100000` and `ff13af9eac02750cd9385243637b59ea`; the three versions, the event code `user_invited`, the `invite` action, the three-argument `request_user_security_action` and the job `job-history-cleanup` absent; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `booking_items`, `app.user_security_requests`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 34. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

36. **Apply the three exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261224100000`, `20261224110000` and `20261224120000`. Afterward verify the three ledger rows; `user_invited`; `user_security_requests_action_check` with `invite`; the one three-argument `request_user_security_action` in `app` and `public`, with execute revoked from `public` and `anon` and granted to `authenticated`; the replaced bodies and unchanged grants of `app.scheduled_job_health` and `app.booking_departure_checklist`; the job `job-history-cleanup`; 95 public tables, 82 catalog types, 696 values, 78 permissions and 323 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

37. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 34. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

38. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 36. Set `Last Completed: **SPEC-377: Member invitation, stopped-job alarm and supplier check.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] An invitation or suspension is allowed only by the database decision and is recorded. `check: blob supabase/migrations/20261224100000_invite_a_member_to_sign_in.sql 64292f7ee25cf52f0b09ce43028a58a864f3be9a`
- [x] A job that failed or went silent is reported. `check: blob supabase/migrations/20261224110000_a_stopped_job_is_reported.sql ce9cde887dca5ca2e6a83e20431ee30a1dd0d472`
- [x] The departure checklist names an unconfirmed service or a hotel without its confirmation number. `check: blob supabase/migrations/20261224120000_the_departure_checklist_asks_about_the_supplier.sql d01ada72817af800a1e06282291c013b88a64c80`
- [x] Test 230 proves the invitation and its refusals. `check: blob supabase/tests/230_invite_a_member_to_sign_in_test.sql 7154a2355614cde5fe04a0cd495e2de321856756`
- [x] Test 231 proves the stopped-job alarm. `check: blob supabase/tests/231_a_stopped_job_is_reported_test.sql 84567d22b2a9f1a5d63335db27bd537ec76b3fe5`
- [x] The outside door answers only yes or no and gives no detail. `check: blob supabase/functions/job-health/index.ts fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d`
- [x] The invitation e-mail opens the confirm page. `check: blob supabase/templates/invite.html acdc59ff2fc2b5abc6823abbf31525bdbbc75f3f`
- [x] Test 223 proves the Supplier line. `check: blob supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql bd98345a82eff1d621403001f6a9e706550b56f4`
- [x] The database smoke expects 696 catalog values. `check: blob scripts/verify_database.sql c4cc2d51a895a811901cfafbcf09814a84fdcfc0`
- [x] Canon 27 lists the invitation event. `check: blob _ORVION_CANONICAL/27_event_catalog.md 015dd7010925a0402dc46f897acaecbe79194e8d`
- [x] Canon 28 names the key behind the invitation. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 3dc7f7351646fe80c6f0de26d673b6da1b073600`
- [x] Every new screen text exists in English. `check: blob apps/web/messages/en.json 65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229`
- [x] Every new screen text exists in Arabic. `check: blob apps/web/messages/ar.json 33798160aa32e7616997e0cac0c6749eeb39c9f9`
- [x] The form parser accepts only the known account actions. `check: blob apps/web/src/lib/crm-forms.ts d4be59e50a8a843bc2d912803e0d25bf62db083c`
- [x] Unit tests prove the account-control form parser. `check: blob apps/web/src/lib/crm-forms.test.ts 6c4edf6ffa81af9a40c935f5ef64d66aab9be259`
- [x] The member page offers the invitation only where it can be used. `check: blob apps/web/src/lib/crm.ts 1682751aeb87d8461fb67b753db63ebe09006101`
- [x] The generated types match the database. `check: blob apps/web/src/lib/database.types.ts 1a84e51d876062961b29ac1f987bf55b481f4211`
- [x] Only known kinds of e-mail link are opened. `check: blob apps/web/src/lib/mfa.ts eb84183c17e013ce73db37d3a2995bb400da2a9e`
- [x] Unit tests prove the link kinds. `check: blob apps/web/src/lib/mfa.test.ts 03936f53606a5cc5b3e4a7054158e9c0f73f3a56`
- [x] The server action passes only parsed values. `check: blob apps/web/src/app/actions/admin.ts a28aaa3055998ca64994596a67ea04b850e5d31c`
- [x] An unknown link kind is refused by the server action. `check: blob apps/web/src/app/actions/auth.ts 83112669faaa1e30c97caafe17e34d2a0bcd916c`
- [x] The member page shows the invitation or the resets, never both. `check: blob apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx 7ca9b5f2bbac7698bbaa80189362ce79f03abf83`
- [x] The confirm page opens an invitation. `check: blob apps/web/src/app/[locale]/auth/confirm/page.tsx d73ec46efeeb49c20f64a13bdf3140a669903b7e`
- [x] The confirm form says which link was opened. `check: blob apps/web/src/components/auth/recovery-forms.tsx b2e5c8590ee8c1216cef5847968fb6d82a51b0b3`
- [x] The account form sends an invitation or a suspension note. `check: blob apps/web/src/components/crm/admin-forms.tsx 6540e01d512714819916ce4847f76e66ebb94a76`
- [x] Browser tests prove the member page. `check: blob apps/web/e2e/admin.spec.ts a766924a6a9e8c5063e1ce79768a81e95d3f353f`
- [x] Browser tests prove the invitation link. `check: blob apps/web/e2e/auth.spec.ts 1a9af5657e06b13d1aeb0ed62d7393a5bb1d43d6`
- [x] The local stack uses the invitation e-mail and the outside door. `check: blob supabase/config.toml 61bb39c043147f3a682d509611d919d4863d0c9e`
- [x] The function acts only after the database decision. `check: blob supabase/functions/user-security/index.ts 45d94ee4289256f9046af29273e1f91446450883`
- [x] The API contract names the three-argument form. `check: blob reports/master/MASTER_API_CONTRACT.md b9e2c1a62bd61184817821fc3a21d3d03f0ddfac`
- [x] The gap register records what this change closes and leaves open. `check: blob reports/master/MASTER_GAP_REGISTER.md a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0`
- [x] The surface disposition names the changed surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md ce08ef27a74afdf13e27f4d7dea790edeb606b10`
- [x] The execution plan records this change. `check: blob reports/master/MASTER_EXECUTION_PLAN.md c0183f27ce5dec7787e5f8713c36e2424d18ead1`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The root package manifest is unchanged. `check: same package.json @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The root lockfile is unchanged. `check: same package-lock.json @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @ac454eb330d4e70236d199abbbcefc9b15930b14`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **231 files / 5374 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-26 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was ac454eb330d4e70236d199abbbcefc9b15930b14 and every source anchor matched there; Draft allocated as 00774ee and approved as bf3ff00 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261224100000_invite_a_member_to_sign_in.sql` edited exactly as the step states; blob 64292f7ee25cf52f0b09ce43028a58a864f3be9a (110 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261224110000_a_stopped_job_is_reported.sql` edited exactly as the step states; blob ce9cde887dca5ca2e6a83e20431ee30a1dd0d472 (55 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261224120000_the_departure_checklist_asks_about_the_supplier.sql` edited exactly as the step states; blob d01ada72817af800a1e06282291c013b88a64c80 (166 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/230_invite_a_member_to_sign_in_test.sql` edited exactly as the step states; blob 7154a2355614cde5fe04a0cd495e2de321856756 (180 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/tests/231_a_stopped_job_is_reported_test.sql` edited exactly as the step states; blob 84567d22b2a9f1a5d63335db27bd537ec76b3fe5 (128 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/functions/job-health/index.ts` edited exactly as the step states; blob fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d (45 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/templates/invite.html` edited exactly as the step states; blob acdc59ff2fc2b5abc6823abbf31525bdbbc75f3f (11 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` edited exactly as the step states; blob bd98345a82eff1d621403001f6a9e706550b56f4 (37 insertions, 3 deletions).
- Step 10 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob c4cc2d51a895a811901cfafbcf09814a84fdcfc0 (4 insertions, 3 deletions).
- Step 11 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob 015dd7010925a0402dc46f897acaecbe79194e8d (13 insertions, 1 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 3dc7f7351646fe80c6f0de26d673b6da1b073600 (3 insertions, 2 deletions).
- Step 13 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229 (12 insertions, 4 deletions).
- Step 14 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 33798160aa32e7616997e0cac0c6749eeb39c9f9 (12 insertions, 4 deletions).
- Step 15 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob d4be59e50a8a843bc2d912803e0d25bf62db083c (14 insertions, 0 deletions).
- Step 16 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 6c4edf6ffa81af9a40c935f5ef64d66aab9be259 (15 insertions, 0 deletions).
- Step 17 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob 1682751aeb87d8461fb67b753db63ebe09006101 (2 insertions, 0 deletions).
- Step 18 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 1a84e51d876062961b29ac1f987bf55b481f4211 (1 insertions, 1 deletions).
- Step 19 Applied: `apps/web/src/lib/mfa.ts` edited exactly as the step states; blob eb84183c17e013ce73db37d3a2995bb400da2a9e (7 insertions, 0 deletions).
- Step 20 Applied: `apps/web/src/lib/mfa.test.ts` edited exactly as the step states; blob 03936f53606a5cc5b3e4a7054158e9c0f73f3a56 (9 insertions, 1 deletions).
- Step 21 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob a28aaa3055998ca64994596a67ea04b850e5d31c (22 insertions, 21 deletions).
- Step 22 Applied: `apps/web/src/app/actions/auth.ts` edited exactly as the step states; blob 83112669faaa1e30c97caafe17e34d2a0bcd916c (5 insertions, 4 deletions).
- Step 23 Applied: `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` edited exactly as the step states; blob 7ca9b5f2bbac7698bbaa80189362ce79f03abf83 (9 insertions, 0 deletions).
- Step 24 Applied: `apps/web/src/app/[locale]/auth/confirm/page.tsx` edited exactly as the step states; blob d73ec46efeeb49c20f64a13bdf3140a669903b7e (9 insertions, 4 deletions).
- Step 25 Applied: `apps/web/src/components/auth/recovery-forms.tsx` edited exactly as the step states; blob b2e5c8590ee8c1216cef5847968fb6d82a51b0b3 (4 insertions, 2 deletions).
- Step 26 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob 6540e01d512714819916ce4847f76e66ebb94a76 (14 insertions, 7 deletions).
- Step 27 Applied: `apps/web/e2e/admin.spec.ts` edited exactly as the step states; blob a766924a6a9e8c5063e1ce79768a81e95d3f353f (10 insertions, 0 deletions).
- Step 28 Applied: `apps/web/e2e/auth.spec.ts` edited exactly as the step states; blob 1a9af5657e06b13d1aeb0ed62d7393a5bb1d43d6 (44 insertions, 0 deletions).
- Step 29 Applied: `supabase/config.toml` edited exactly as the step states; blob 61bb39c043147f3a682d509611d919d4863d0c9e (8 insertions, 4 deletions).
- Step 30 Applied: `supabase/functions/user-security/index.ts` edited exactly as the step states; blob 45d94ee4289256f9046af29273e1f91446450883 (56 insertions, 15 deletions).
- Step 31 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob b9e2c1a62bd61184817821fc3a21d3d03f0ddfac (1 insertions, 1 deletions).
- Step 32 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0 (6 insertions, 1 deletions).
- Step 33 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob ce08ef27a74afdf13e27f4d7dea790edeb606b10 (5 insertions, 3 deletions).
- Step 34 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob c0183f27ce5dec7787e5f8713c36e2424d18ead1 (3 insertions, 1 deletions).
- Step 35 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 34, pre-deploy Live state, blob 7756135a52711b01e9fb0de72a33560c2d971ff7); Draft Step 37 then replaced that Live state with the verified 307 state, committed blob 28135697a5cb9db8819328e00a2a619902a32596 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 35 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 231 files / 5374 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 95 tables and 82/696 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec377/runtime/original-readiness.log, SHA-256 c2e771b826987eeca3cd930c49735c188e84ce0daecd221b183727121fc3ca8a); local ledger 307 / 20261224120000 / 26f40ebd43097cb1c7d183c8d35ad997, migration blobs and the generated API contract PASS (original-step35-local-full.log, SHA-256 37f5f51261eceb43e4fc17e77bc47d37544b076c64d8f09d62934cb106869a77; consistency reported only RECOVER-1); local parity 307 recorded (original-local-parity-307.log, local-target-facts-307.json); Primary read-only preflight 304 / 20261223100000 / ff13af9eac02750cd9385243637b59ea, the three targets absent, MATCH (primary-preflight-step35.log, SHA-256 9e2da459baf14e028f9ad0ce3c23aa63064220fdee16e4a77db9ef0240457497).
- Draft Step 36 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-377-DELEGATED.md, SHA-256 4c5993ac9b6fc4bf6643f74b82d3bab165e9961451f8af3297f0f496f24a534a; not repeated), the three migrations 20261224100000, 20261224110000 and 20261224120000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (3/3 MATCH, gate2-transcription-md5.log, SHA-256 5ccf80d2f584b61738e5988e91784e0c75e5a768b6aab7e330fbc6e0c93bd2cb); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 880565bdd6e32d430a411ab09216f7924a5d62fab6c4f945b78fb36d8c430340), guards passed; post-deploy ledger 307 / 20261224120000 / 26f40ebd43097cb1c7d183c8d35ad997, the target facts equal local-target-facts-307.json in every field but read time and rows, and all ten ACL parity surfaces plus combined fb3bd224a95ea2a6c985c771e223e4e4 (3957) and functions d4b338a6e997a32254ab10e9fc5c847e (502) equal the local 307 state (original-primary-postdeploy-read.log, SHA-256 f03e81b8e767b543a93c3752c4f0af650ebcd96ea37d230cf9b30b35cfdc6320). Founder Secondary untouched.
- Draft Step 37 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 307-entry ledger read from Primary at 2026-12-25T23:22:06.108929Z at the Approve commit (fingerprint 26f40ebd43097cb1c7d183c8d35ad997), function surface d4b338a6e997a32254ab10e9fc5c847e (502) and structural surface fb3bd224a95ea2a6c985c771e223e4e4 (3957) with all ten section hashes, blob 608e9f65fc6d187e1e468839fc5a151d224d77db (11 insertions, 8 deletions); the manifest Live state carries the native fields and the suite count 231 / 5374; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step37.log, SHA-256 1c7a5fd57386a8b637b1dc86cac0060488e79ba381472e0f1ffd39c3c19952b2); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-26 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-377 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2026-12-22-ok-continue.txt (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377), owner-2026-12-23-account-emails-and-workflow-features.txt (SHA-256 4B4775E6F0199856E69493224D6CDF689A45FFDE50AEF459153E6DDE905E85AA), owner-2026-12-23-decide-yourself-by-the-constitution.txt (SHA-256 E7BFD974DA1F98493601696961953DB04DBE91A93934885020836E58FA540676); design decisions DECISION-SPEC-377.md (SHA-256 BC3C4D56C13012D4E81546489336999FE60B5E4E1502670BF8A737478D5732FC). Exact Draft SHA-256 4066AAE3368FA5CFF12E1E704AA95EB5DB221EB66AEBEBFD62024CAD16A086BD, baseline ac454eb330d4e70236d199abbbcefc9b15930b14. Not typed by the owner. Primary apply needs its own Gate 2 record; no release, no e-mail, no hosted setting. Immediately before allocation the hash, the Draft blob 1a6b34ca9a5c8de1043ae1478634b18420e280e8, all 27 source anchors, the baseline HEAD ac454eb330d4e70236d199abbbcefc9b15930b14 against refreshed origin/main ac454eb330d4e70236d199abbbcefc9b15930b14 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 00774ee. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 4066AAE3368FA5CFF12E1E704AA95EB5DB221EB66AEBEBFD62024CAD16A086BD, allocated blob 1a6b34ca9a5c8de1043ae1478634b18420e280e8, the 34 literal outputs (three migrations: an administrator invites a member to a first sign-in; a stopped scheduled job is reported; the departure checklist asks about the supplier; three new pgTAP tests 223, 230 and 231 and the updated tests; the account-security and job-health server functions; the web app forms, server actions, messages and browser tests; the regenerated database types and generated API contract; the canon texts and master registers; and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 9 unchanged files and the declared scope verified; the three migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guard suites (four guard self-tests and the readiness self-test), the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. The four reworded messages (passwordChanged, linkExpired, expired, noEmail) were read against the baseline in English and Arabic and now also fit a first sign-in. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db10 (database id 7723406404817330209) from a clean clone at a71872401288dbb9874f6b93418d3f819d17e51c, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 307 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt dd6ac076bf6adbde0f1067685e170470b76b74e0c75a7b38cb47a8a6a2e225e0, finishHead a71872401288dbb9874f6b93418d3f819d17e51c, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt dd6ac076bf6adbde0f1067685e170470b76b74e0c75a7b38cb47a8a6a2e225e0 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: ac454eb330d4e70236d199abbbcefc9b15930b14 (SPEC-376 Complete and released; CRM main at ac454eb).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-23 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-23-account-emails-and-workflow-features.txt`, SHA-256 4B4775E6F0199856E69493224D6CDF689A45FFDE50AEF459153E6DDE905E85AA: account e-mails must work before launch if they are easy to add, and features that serve the booking and employee workflow and the customer.
- 2026-12-22 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-feature-value-and-prelaunch-readiness.md`, SHA-256 8A3DD01057F44CB144C3EDDEA2C3373F466D8794DF222BA65F43356DF06BCEEB: a request to check readiness before launch; it approves no feature by itself.
- 2026-12-23 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-23-decide-yourself-by-the-constitution.txt`, SHA-256 E7BFD974DA1F98493601696961953DB04DBE91A93934885020836E58FA540676: open questions that the rules settle are decided by the agent and told.
- 2026-12-08 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt`, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22: the order SPEC-356, S9, G7, G23, G24, the UI release to CRM main, the owner's review.
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-gate2-standing-when-agent-and-constitution-yes.txt`, SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE: every Gate 2 is approved once the agent's and the constitution's recommendations both say yes and pass.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

The decisions are Workbench `data/records/batch6/fe4/spec377/DECISION-SPEC-377.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec377/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` | `feaf13730dda2932c04822bfb58fa62910d3a012` |
| `scripts/verify_database.sql` | `37a2742ba436e1afd2b17d867d62de8b47f472c2` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `df8bdcdacd07512f27c5b4d6a2aca982858a7a89` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `c6ce34297e46de619b85ce21c131ac29767f20f4` |
| `apps/web/messages/en.json` | `ecf27418b31514d265c90280cbbea508880a3641` |
| `apps/web/messages/ar.json` | `54b442a5e5bb5429400fb5511dec8e2e482e2f69` |
| `apps/web/src/lib/crm-forms.ts` | `86afe6dbe935ce375c282b0a9a2084d3c1899df7` |
| `apps/web/src/lib/crm-forms.test.ts` | `d481abb4035532d8422b466ce2f3af0555c973db` |
| `apps/web/src/lib/crm.ts` | `e6b36020b7d14a1216179442408649955bb0a2c1` |
| `apps/web/src/lib/database.types.ts` | `694d65cd16c8a2aee2e95dd090dc3af8b9a45f15` |
| `apps/web/src/lib/mfa.ts` | `de57c8fee1619cdec6847228c71fc94f2249e803` |
| `apps/web/src/lib/mfa.test.ts` | `ea50b473ef27297acbfda7799c41901d9bd06f7d` |
| `apps/web/src/app/actions/admin.ts` | `aedeae74f7be609756d6d8f3013e036c0536022c` |
| `apps/web/src/app/actions/auth.ts` | `ca8cd52770c376778b15d41f5cab605c41b1a762` |
| `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` | `65439acbccfa12ad596b3c8dca7acddd62b9c043` |
| `apps/web/src/app/[locale]/auth/confirm/page.tsx` | `7c0fe73657fc3cecbec2f9abfaa48b6d3a1c2f8b` |
| `apps/web/src/components/auth/recovery-forms.tsx` | `4b2cfda0c8862ab69decc0bb14359ea22409de2b` |
| `apps/web/src/components/crm/admin-forms.tsx` | `f21bedad58ed35c1b7819ba78197df9a53181a45` |
| `apps/web/e2e/admin.spec.ts` | `749fde0360e6ac899d38134fc53d5e219b620dff` |
| `apps/web/e2e/auth.spec.ts` | `5fa073590a0e25ddd0ee67272239704ef61e5d47` |
| `supabase/config.toml` | `7ef6d29abb2c396805e9cc617bfb25f5870cce07` |
| `supabase/functions/user-security/index.ts` | `0aa465f6125f2594a8df556955815937c70decde` |
| `reports/master/MASTER_API_CONTRACT.md` | `7325e5a7e710b1646065dc2a82e13bd583a116d6` |
| `reports/master/MASTER_GAP_REGISTER.md` | `a67dba9a2a2a2be0827437ff3efbffcdf99f5d57` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `21546f0eed0f94c99b11d8ef2380566d6e48be4a` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `8302ab9517576f748cedd8e9e9ab2311dbe84326` |
| `_ORVION_CANONICAL/manifest.md` | `a8360252868b3e710bf63dbe198e9148bb94b306` |
