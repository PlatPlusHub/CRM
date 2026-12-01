# Change Request — SPEC-347

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Build the FE-4 workspace on the FE-3 writes, delegated under the owner's order to continue the whole frontend roadmap so the owner can test the CRM, and the delegation of the frontend to a complete local prototype. `apps/web` gains a collapsible sidebar shell with a top bar and a bottom tab bar under 768 px, a one-click Arabic and English switch that remembers the choice, and a light, dark or system theme through `next-themes`; a settings page and the workspace figures read through the `security_invoker` views; my tasks grouped by Cairo day with their moves and hand-over; one marketing page for campaigns and the recorded offline conversions, which are never sent; call capture as a new lead with the caller's number required; a new customer form behind a duplicate check that fails closed; round-robin lead distribution, reassignment with a required reason and its history, and the merge of a duplicate customer identity. The proxy matcher's escape is fixed, so `/app` and `/sign-in` no longer return 404, and `apps/web/start-local.cmd` starts the local stack, the demo world and the app in one click. Every read and write runs as the signed-in user through the product's existing tables, views and functions, so row-level security and the functions decide. The plan records the dated header and a recorded exception. Nothing adds a migration or database object, and nothing is hosted, deployed or keyed.

## Business Reason

The owner asked to test the CRM as soon as possible, through a world-class interface built on established CRM frameworks with one-click Arabic and English, standard settings and the Google Ads call-quality loop, reusing free open source and integrating with the existing tables and back end without data loss, conflicts or redundancy. The smallest change that gives the owner the whole staff journey on the local stack reuses MIT sources only (the shadcn `sidebar-07` and `dashboard-01` blocks, the shadcn-admin layout and settings split, and Atomic CRM's task grouping and list rows), calls only the functions that already exist and adds one exact-pinned MIT dependency, `next-themes` 0.4.6 (DEC-30, DEC-33 rules 2 and 3). The three database defects the sandbox found are a database change of their own, carried by the next contract.

## Risks

The screens call the existing grants, policies, views and functions only; the database stays the enforcer, and an interface defect can show or offer less, never more, than it allows. Three database defects found in the sandbox stay open until SPEC-348, a migration with pgTAP under the owner's standing Gate 2, contained meanwhile by the local stack and fixture accounts: any CREATE_TASK holder may set any task owner in the tenant (the interface offers a hand-over only to an ASSIGN_TASK holder); `create_task` and the customer writes take no idempotency key, DC-2 (the interface catches a replay by a time window and the caller's own recent record); and `offline_conversions` is readable by every member of the tenant, including the email, phone and id snapshots (the interface shows conversions only to marketing holders). CRM-AUTH-RATELIMIT stays the owner's lockout policy under OD-5 before hosting. The duplicate check before a customer create now fails closed on a read error; that error path has no automated test. `next-themes` is a new runtime dependency (MIT, exact pin, 11 lockfile lines, no further package). The hosted workflow has run the FE-3 suite, not these 120 tests; the first push proves them on Linux. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-346 (Complete and released at cd377bbc4caddd3cd13c76644f164c47359f9d86), SPEC-343, ADR-0032 and the existing `create_task`, `assign_task`, `advance_task`, `create_customer`, `find_customer_duplicates`, `merge_customer_identity`, `assign_lead_round_robin`, `create_marketing_campaign`, `advance_marketing_campaign`, `record_offline_conversion` and `create_lead` definitions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-347-the-fe4-workspace-is-built.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `apps/web/src/hooks/use-mobile.ts`
- `apps/web/src/i18n/routing.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-params.test.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/dal.ts`
- `apps/web/src/proxy.ts`
- `apps/web/src/components/ui/sidebar.tsx`
- `apps/web/src/components/ui/skeleton.tsx`
- `apps/web/src/components/ui/tooltip.tsx`
- `apps/web/src/components/app/appearance-choice.tsx`
- `apps/web/src/components/app/kpi-cards.tsx`
- `apps/web/src/components/app/locale-switch.tsx`
- `apps/web/src/components/app/nav-links.tsx`
- `apps/web/src/components/app/theme-provider.tsx`
- `apps/web/src/components/app/theme-toggle.tsx`
- `apps/web/src/components/auth/auth-shell.tsx`
- `apps/web/src/components/crm/busy.tsx`
- `apps/web/src/components/crm/task-list.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/customers/new/page.tsx`
- `apps/web/src/app/[locale]/app/customers/page.tsx`
- `apps/web/src/app/[locale]/app/error.tsx`
- `apps/web/src/app/[locale]/app/layout.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/leads/new/page.tsx`
- `apps/web/src/app/[locale]/app/leads/page.tsx`
- `apps/web/src/app/[locale]/app/marketing/page.tsx`
- `apps/web/src/app/[locale]/app/not-found.tsx`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/src/app/[locale]/mfa/page.tsx`
- `apps/web/src/app/[locale]/page.tsx`
- `apps/web/src/app/actions/auth.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/globals.css`
- `apps/web/src/app/icon.svg`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/auth.spec.ts`
- `apps/web/e2e/crm.spec.ts`
- `apps/web/e2e/customers.spec.ts`
- `apps/web/e2e/fixtures.ts`
- `apps/web/e2e/leads.spec.ts`
- `apps/web/e2e/marketing.spec.ts`
- `apps/web/e2e/routing.spec.ts`
- `apps/web/e2e/settings.spec.ts`
- `apps/web/e2e/shell.spec.ts`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/tasks.spec.ts`
- `apps/web/e2e/writes.spec.ts`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/scripts/local-stack.mjs`
- `apps/web/scripts/seed-local.mjs`
- `apps/web/scripts/start-local.ps1`
- `apps/web/start-local.cmd`
- `apps/web/README.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
- `reports/master/MASTER_API_CONTRACT.md`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/readiness_population.ps1`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
- `.github/workflows/migration-ci.yml`
- `supabase/config.toml`
- `package.json`
- `package-lock.json`

Every `supabase/` file, migrations, grants and policies (the three SPEC-348 obligations are that contract's), any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data, Phase 8 conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `reports/architecture-decision-records.md`: ADR-0032.
- `reports/master/MASTER_API_CONTRACT.md`: `create_task`, `assign_task`, `advance_task`, `create_customer`, `find_customer_duplicates`, `merge_customer_identity`, `assign_lead_round_robin`, `create_marketing_campaign`, `advance_marketing_campaign` and `record_offline_conversion`.
- `reports/master/MASTER_EXECUTION_PLAN.md`: the boundary table, OD-5 and the recorded exceptions.
- `apps/web/AGENTS.md` and `apps/web/README.md`.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- docker
- supabase-local
- github

## Additional Verification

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

Pass 1 Design: Sixty-six literal steps, each file bound by its exact Git blob: the `next-themes` pin in the web manifest and lockfile; the shadcn sidebar, skeleton and tooltip components and the `use-mobile` hook; the shell layout with its top bar, the language switch, the theme provider, toggle and appearance choice, the navigation by the user's modules and the workspace figures; the proxy's remembered locale and fixed matcher; the settings, tasks, marketing, new-customer and new-lead pages, and the lead inbox, lead and customer pages extended with distribution, reassignment, conversions and merge; the server actions and data-access reads over the product's own functions, the form parsing and input bounds with their Vitest files; the Arabic and English messages; the `customers`, `leads`, `marketing`, `routing`, `settings`, `shell` and `tasks` Playwright suites with the shared staff kit and the streamed-segment fixture; the local fixture, stack, seed and one-click start; the README; and the plan's dated header and recorded exception, with the older header kept as `Previously:`. The design was built and proven in an isolated sandbox clone at cd377bbc4caddd3cd13c76644f164c47359f9d86 before this Draft (Workbench `data/records/batch6/fe4/FE-SPEC.md`).

Pass 2 Adversarial Review: Select-all for distribution was rejected: the inbox has no search, so select-all would hand out leads the manager never saw; each lead is ticked. A confirmation dialog for the merge was rejected for a ticked confirmation in the form, which works without client JavaScript and is refused by the server when unticked. Campaigns and conversions share one marketing page, shown only to marketing holders; conversions are recorded and always shown "Not sent", since Phase 8 transport keeps its own gates. The caller's number is kept as typed, at most 40 characters, and the database decides its validity. A theme library of its own was rejected for `next-themes`, which sets the class before the first paint, so a reload never flashes the other theme. The sandbox found the baseline proxy matcher's escape broken, so `/app` and `/sign-in` returned 404; it is fixed, and reverting it fails five end-to-end tests. The duplicate check before a customer create failed open on a read error and now fails closed (DEC-33 rule 8). React 19.2 reveals streamed content in throttled batches, so the end-to-end fixture waits out hidden segments rather than loosening an assertion; a closed `<details>` hid its form from role queries, so those sections render open; the leads journey got a 90 s budget with no assertion changed. Gitleaks found only a test UUID in `crm-forms.test.ts`, a false positive. Seven chosen mutants (merge confirmation, reassignment reason, distribution bound, future time, marketing visibility, task hand-over and the proxy matcher) were each killed by Vitest or the end-to-end suite, and every file was restored. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-01. In the isolated clone `proto347` at cd377bbc4caddd3cd13c76644f164c47359f9d86 carrying the 66-path payload, on the local stack without a reset: lint, typecheck, Vitest (77 passed), Knip and the production build exit 0, and the end-to-end suite passes 120 of 120 with zero axe violations in both locales, light and dark, at 390 px and on desktop (Workbench `data/records/batch6/fe4/spec347/runtime/`). The hosted workflow has not run these tests.

Selected Version: SPEC-347; selected: add the FE-4 workspace in apps/web exactly as delegated (the sidebar shell with its top bar, the one-click Arabic and English switch and a light, dark or system theme through next-themes; settings and workspace figures; tasks; the marketing campaigns and recorded conversions with call capture; lead distribution, reassignment with a reason and customer merge; the one-click local start), calling only the product's existing functions under RLS, with no migration and no Primary write

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| New task, customer, marketing, routing and merge screens in `apps/web` | RLS, grants, views and the existing functions | UNAFFECTED | Existing objects called as the signed-in user; no new grant, policy, view or function; the API contract and every `supabase/` file keep their baseline blobs. |
| `next-themes` 0.4.6 in the web manifest and lockfile | npm installs, Knip, the build and Web CI | WRITE | One exact-pinned MIT package and no further dependency; `npm ci`, Knip and the build exit 0. |
| The proxy matcher and the remembered locale cookie | Every page request | WRITE | `/app` and `/sign-in` resolve again; the baseline matcher fails five end-to-end tests. |
| The one-click local start and the seed | The local stack only | WRITE | Local URLs and keys only; never a hosted target; no secret in tracked files. |
| New end-to-end suites | `.github/workflows/web-ci.yml` and branch protection | UNAFFECTED | The workflow keeps its baseline blob and runs every spec; protection unchanged. |
| Repository root tooling | Root npm installs and the root lockfile | UNAFFECTED | The root manifest and lockfile keep their baseline blobs. |
| Plan dated header and recorded exception | Check 21 and agent cold start | WRITE | One new dated line; the older header becomes `Previously:`; the candidate tree is CLEAN. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, tests | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 67 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `.github/workflows/web-ci.yml` (SPEC-342, SPEC-343), which runs Vitest, Knip and the real-stack Playwright and axe suites, and the database's row-level security and functions.

Added Property: The suites now fail any change that lets a replayed task, campaign, conversion, distribution or merge write twice, lets another company's member list or write anything, offers a seller a marketing, distribution or merge control or lets the database accept those calls, hands over a task without ASSIGN_TASK, reassigns a lead without a reason, merges without the ticked confirmation, records a conversion in the future, breaks the proxy matcher, or shows a WCAG A/AA violation in either locale or theme at 390 px or on desktop; Vitest pins the form bounds.

Causal Negative: If the proxy matcher reverts to the baseline escape, five end-to-end tests fail, and each of six further chosen mutants in the form bounds, the marketing visibility and the task hand-over is killed by Vitest or the end-to-end suite, so such a regression cannot pass.

Positive Test Design: On the new tree, Vitest passes 77 of 77 and the Playwright suite passes 120 of 120 with zero axe violations in both locales at 390 px and on desktop.

Negative Test Design: The seven mutants, run in the sandbox one at a time, were each killed (Workbench `data/records/batch6/fe4/spec347/runtime/`, the `mu-` logs and `p347-mutants-e2e.log`); every file was restored and the full pass returned.

Non-Empty Population Obligation: The suite runs both Playwright projects and both locales and covers the owner, a manager, a seller, a marketer and another company's member across the shell, settings, tasks, customers, leads, marketing and routing, with replay, tenancy and refusal cases (120 tests).

Mutation Obligation: Each mutant must fail as stated, and the revert must return the full pass.

Post-Implementation Proof Obligation: The native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures, and the hosted Web CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `apps/web/package-lock.json` contains `"next-themes": "0.4.6",`; if so record Already Applied when its Git blob is e8105178e4a99813ca05d2658487c48a23ae855e, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/package-lock.json), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "next-intl": "4.16.2",
   ```
   insert
   ```text
           "next-themes": "0.4.6",
   ```

   b) immediately after the lines
   ```text
         "integrity": "sha512-n+CrfyQ3obIpZoaHtlHvtTLg6EuFcmSC3c71Yv0Kh4/5zenBJ8WeYP/xAnsiwQjZcaK9zie0SHwWeIG+5OJaBw==",
         "license": "MIT"
       },
   ```
   insert
   ```text
       "node_modules/next-themes": {
         "version": "0.4.6",
         "resolved": "https://registry.npmjs.org/next-themes/-/next-themes-0.4.6.tgz",
         "integrity": "sha512-pZvgD5L0IEvX5/9GWyHMf3m8BKiVQwsCMHfoFosXtXBMnaS0ZnIJ9ST4b4NqLVKDEm8QBxoNNGNaBv2JNF6XNA==",
         "license": "MIT",
         "peerDependencies": {
           "react": "^16.8 || ^17 || ^18 || ^19 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17 || ^18 || ^19 || ^19.0.0-rc"
         }
       },
   ```

   The resulting file's Git blob is e8105178e4a99813ca05d2658487c48a23ae855e.

2. Check whether `apps/web/package.json` contains `"next-themes": "0.4.6",`; if so record Already Applied when its Git blob is 79b2ce3e2a6bd2f2a5f8b034c8a60a080dfd28d1, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/package.json), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "next-intl": "4.16.2",
   ```
   insert
   ```text
       "next-themes": "0.4.6",
   ```

   The resulting file's Git blob is 79b2ce3e2a6bd2f2a5f8b034c8a60a080dfd28d1.

3. Check whether `apps/web/src/hooks/use-mobile.ts` contains `/** True below the md breakpoint (768 px); false on the server, so the first paint is the desktop la`; if so record Already Applied when its Git blob is 99db0875932f644153417bc27d7bf3f2d824219b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/hooks/use-mobile.ts), and change nothing else:

   ```text
   import { useSyncExternalStore } from "react";

   const QUERY = "(max-width: 767px)";

   const subscribe = (onChange: () => void) => {
     const mql = window.matchMedia(QUERY);
     mql.addEventListener("change", onChange);
     return () => mql.removeEventListener("change", onChange);
   };

   /** True below the md breakpoint (768 px); false on the server, so the first paint is the desktop layout. */
   export function useIsMobile() {
     return useSyncExternalStore(
       subscribe,
       () => window.matchMedia(QUERY).matches,
       () => false,
     );
   }
   ```

   The resulting file's Git blob is 99db0875932f644153417bc27d7bf3f2d824219b.

4. Check whether `apps/web/src/i18n/routing.ts` contains `// The proxy keeps the user's explicit choice in its own cookie (LOCALE_COOKIE); next-intl's cookie`; if so record Already Applied when its Git blob is 35fcaa042986a35d2efaa430d3a5b0b8e3cea671, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/i18n/routing.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     localeDetection: false,
   ```
   insert
   ```text
     // The proxy keeps the user's explicit choice in its own cookie (LOCALE_COOKIE); next-intl's cookie stays off.
     localeCookie: false,
   ```

   b) immediately after the lines
   ```text
   });

   ```
   insert
   ```text
   /** The cookie holding the language the user last opened; only the proxy reads and writes it. */
   export const LOCALE_COOKIE = "orvion-locale";

   ```

   The resulting file's Git blob is 35fcaa042986a35d2efaa430d3a5b0b8e3cea671.

5. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `// Five minutes of clock difference are allowed.`; if so record Already Applied when its Git blob is d26bd633173a3360d85d9db78b015b07de334046, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-4 file apps/web/src/lib/crm-forms.test.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { echo, parseInteractionForm, parseLeadForm, writeError } from "./crm-forms";
   ```
   with
   ```text
   import {
     backPath,
     DISTRIBUTE_MAX,
     echo,
     normalizePhone,
     parseAssignForm,
     parseCampaignForm,
     parseCampaignMoveForm,
     parseConsentForm,
     parseContactForm,
     parseConversionForm,
     parseConvertForm,
     parseCustomerForm,
     parseDistributeForm,
     parseInteractionForm,
     parseLeadForm,
     parseMergeForm,
     parseMoveForm,
     parseNoteForm,
     parseTaskAssignForm,
     parseTaskForm,
     parseTaskMoveForm,
     replaySince,
     writeError,
   } from "./crm-forms";
   ```

   b) immediately after the line
   ```text
       expect(writeError({ code: "22P02", message: "invalid input syntax for type uuid" })).toBe("invalid");
   ```
   insert
   ```text
       expect(writeError({ code: "P0001", message: "transition not allowed: contacted -> won" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "closure requires a closure_reason_code" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "assignee is not an active user in your tenant" })).toBe("invalid");
       expect(writeError({ code: "23505", message: "duplicate primary phone for customer 1" })).toBe("duplicate");
       expect(writeError({ code: "P0001", message: "customer x was merged into y" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "contact value is required" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "note_text is required" })).toBe("invalid");
   ```

   c) immediately after the lines
   ```text
       expect(writeError(null)).toBe("failed");
     });
   ```
   insert
   ```text

     it("sorts the routing and merge refusals (FE-4d)", () => {
       expect(writeError({ code: "P0001", message: "no eligible employee for round-robin" })).toBe("noHandler");
       expect(writeError({ code: "P0001", message: "source and target customer must differ" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "source customer is already archived (merged?)" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "source customer was already merged into x" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "target customer was merged into x" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "source customer is not in your tenant" })).toBe("denied");
     });
   });

   const LEAD = "fe3c0000-0000-0000-0000-00000000aa01";
   const STAFF = "FE350000-0000-0000-0000-000000000004";

   describe("parseMoveForm", () => {
     it("reads a step forward and a closure with its reason", () => {
       expect(parseMoveForm(form({ leadId: LEAD, from: "contacted", to: "qualified" }))).toEqual({
         ok: true,
         value: { leadId: LEAD, from: "contacted", to: "qualified", closureReasonCode: null, reason: null },
       });
       expect(parseMoveForm(form({ leadId: LEAD, from: "assigned", to: "lost", closureReason: "no_response", reason: " Three calls, no answer " }))).toEqual({
         ok: true,
         value: { leadId: LEAD, from: "assigned", to: "lost", closureReasonCode: "no_response", reason: "Three calls, no answer" },
       });
     });

     it("refuses a missing or malformed field and an oversize or control-character reason", () => {
       const base = { leadId: LEAD, from: "contacted", to: "qualified" };
       expect(parseMoveForm(form({ ...base, leadId: "x" })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, from: "" })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, to: "Won!" })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, closureReason: "drop table" })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, reason: "x".repeat(501) })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, reason: "bell\u0007" })).ok).toBe(false);
       expect(parseMoveForm(form({ ...base, reason: "two\nlines" })).ok).toBe(true);
     });
   });

   describe("parseConvertForm", () => {
     it("reads the lead and an optional reason", () => {
       expect(parseConvertForm(form({ leadId: LEAD }))).toEqual({ ok: true, value: { leadId: LEAD, reason: null } });
       expect(parseConvertForm(form({ leadId: "nope" })).ok).toBe(false);
     });
   });

   describe("parseAssignForm", () => {
     it("reads a first assignment and a reassignment, lowercasing ids", () => {
       expect(parseAssignForm(form({ leadId: LEAD, current: "", assignee: STAFF }))).toEqual({
         ok: true,
         value: { leadId: LEAD, current: null, assigneeId: STAFF.toLowerCase(), reason: null },
       });
       expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD, reason: "Covering leave" }))).toEqual({
         ok: true,
         value: { leadId: LEAD, current: STAFF.toLowerCase(), assigneeId: LEAD, reason: "Covering leave" },
       });
     });

     it("refuses a missing assignee or a malformed current handler", () => {
       expect(parseAssignForm(form({ leadId: LEAD, current: "" })).ok).toBe(false);
       expect(parseAssignForm(form({ leadId: LEAD, current: "someone", assignee: STAFF })).ok).toBe(false);
     });

     it("refuses a reassignment without a reason", () => {
       expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD })).ok).toBe(false);
       expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD, reason: "   " })).ok).toBe(false);
     });
   });

   describe("parseDistributeForm", () => {
     const many = (ids: string[]) => {
       const data = new FormData();
       for (const id of ids) data.append("leadId", id);
       return data;
     };

     it("reads the listed leads, lowercased and without repeats", () => {
       expect(parseDistributeForm(many([LEAD, STAFF, ` ${LEAD.toUpperCase()} `]))).toEqual({ ok: true, value: [LEAD, STAFF.toLowerCase()] });
     });

     it("refuses none, a malformed id and more than a page", () => {
       expect(parseDistributeForm(many([])).ok).toBe(false);
       expect(parseDistributeForm(many([LEAD, "x"])).ok).toBe(false);
       const ids = Array.from({ length: DISTRIBUTE_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}`);
       expect(parseDistributeForm(many(ids)).ok).toBe(false);
       expect(parseDistributeForm(many(ids.slice(0, DISTRIBUTE_MAX))).ok).toBe(true);
     });
   });

   describe("parseMergeForm", () => {
     const base = { sourceId: STAFF, targetId: LEAD, reason: " Same passport ", confirm: "on" };

     it("reads a confirmed merge with its reason", () => {
       expect(parseMergeForm(form(base))).toEqual({ ok: true, value: { sourceId: STAFF.toLowerCase(), targetId: LEAD, reason: "Same passport" } });
     });

     it("refuses no confirmation, no reason, the same customer twice or a malformed id", () => {
       expect(parseMergeForm(form({ ...base, confirm: "" })).ok).toBe(false);
       expect(parseMergeForm(form({ ...base, reason: "" })).ok).toBe(false);
       expect(parseMergeForm(form({ ...base, sourceId: LEAD })).ok).toBe(false);
       expect(parseMergeForm(form({ ...base, targetId: "x" })).ok).toBe(false);
     });
   });

   const NOW = Date.parse("2026-11-30T12:00:00.000Z");
   const SINCE = "2026-11-30T11:59:00.000Z";

   describe("replaySince", () => {
     it("keeps a render time from the last day and drops anything else", () => {
       expect(replaySince(form({ since: SINCE }), NOW)).toBe(SINCE);
       expect(replaySince(form({ since: "2026-11-29T12:00:00Z" }), NOW)).toBe("2026-11-29T12:00:00.000Z");
       for (const bad of ["", "yesterday", "2026-11-29T11:59:59.000Z", "2026-11-30T12:00:01.000Z", "2026-11-30 11:59:00", "2026-13-40T99:99:99Z"]) {
         expect(replaySince(form({ since: bad }), NOW), bad).toBeNull();
       }
     });
   });

   describe("normalizePhone", () => {
     it("strips what app.normalize_phone strips", () => {
       expect(normalizePhone("+20 (100) 555-01.01")).toBe("+201005550101");
       expect(normalizePhone(" - ")).toBeNull();
     });
   });

   describe("parseCustomerForm", () => {
     const customer = (over: Record<string, string> = {}) => form({ customerType: "person", fullName: " Hala Mahmoud ", since: SINCE, ...over });

     it("reads a minimal customer and every optional field", () => {
       expect(parseCustomerForm(customer(), NOW)).toEqual({
         ok: true,
         value: {
           typeCode: "person",
           fullName: "Hala Mahmoud",
           phone: null,
           email: null,
           whatsapp: null,
           preferredContactCode: null,
           marketingOptIn: false,
           allowDuplicate: false,
           since: SINCE,
         },
       });
       const full = parseCustomerForm(
         customer({ primaryPhone: "+20 100 555 0101", primaryEmail: "hala@example.test", whatsapp: "+201005550101", preferredContact: "whatsapp", marketingOptIn: "on", allowDuplicate: "on" }),
         NOW,
       );
       expect(full.ok && full.value).toMatchObject({ phone: "+20 100 555 0101", email: "hala@example.test", preferredContactCode: "whatsapp", marketingOptIn: true, allowDuplicate: true });
     });

     it("requires a type and a name and bounds every field", () => {
       expect(parseCustomerForm(customer({ customerType: "" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: " " }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ fullName: "x".repeat(201) }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryPhone: "1".repeat(41) }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ primaryEmail: "a\nb@x" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ preferredContact: "E-mail" }), NOW).ok).toBe(false);
       expect(parseCustomerForm(customer({ since: "" }), NOW)).toMatchObject({ ok: true, value: { since: null } });
     });
   });

   describe("parseContactForm", () => {
     it("reads a contact and refuses a missing type or value", () => {
       expect(parseContactForm(form({ customerId: LEAD, contactType: "email", contactValue: " a@b.test ", isPrimary: "on" }))).toEqual({
         ok: true,
         value: { customerId: LEAD, typeCode: "email", value: "a@b.test", isPrimary: true },
       });
       expect(parseContactForm(form({ customerId: LEAD, contactType: "email", contactValue: "" })).ok).toBe(false);
       expect(parseContactForm(form({ customerId: "x", contactType: "email", contactValue: "a" })).ok).toBe(false);
     });
   });

   describe("parseNoteForm", () => {
     it("reads a note with its flags and keeps line breaks", () => {
       expect(parseNoteForm(form({ customerId: LEAD, noteText: " Prefers sea view.\nVegetarian. ", isConfidential: "on", since: SINCE }), NOW)).toEqual({
         ok: true,
         value: { customerId: LEAD, text: "Prefers sea view.\nVegetarian.", isPinned: false, isConfidential: true, since: SINCE },
       });
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "" }), NOW).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "x".repeat(2001) }), NOW).ok).toBe(false);
       expect(parseNoteForm(form({ customerId: LEAD, noteText: "a\u0007" }), NOW).ok).toBe(false);
     });
   });

   describe("parseConsentForm", () => {
     const consent = (over: Record<string, string> = {}) =>
       form({ customerId: LEAD, purpose: "ad_user_data", consentStatus: "granted", consentChannel: "phone", since: SINCE, ...over });

     it("reads a consent and its optional evidence", () => {
       expect(parseConsentForm(consent({ evidence: " Said yes on the call " }), NOW)).toEqual({
         ok: true,
         value: { customerId: LEAD, purposeCode: "ad_user_data", statusCode: "granted", channelCode: "phone", evidence: "Said yes on the call", since: SINCE },
       });
       const bare = parseConsentForm(consent(), NOW);
       expect(bare.ok && bare.value.evidence).toBeNull();
     });

     it("refuses a missing code and an oversize evidence", () => {
       for (const missing of ["purpose", "consentStatus", "consentChannel"]) expect(parseConsentForm(consent({ [missing]: "" }), NOW).ok, missing).toBe(false);
       expect(parseConsentForm(consent({ evidence: "x".repeat(501) }), NOW).ok).toBe(false);
     });
   });

   describe("backPath", () => {
     it("keeps the task list, its views and a lead or customer page", () => {
       for (const ok of ["/app/tasks", "/app/tasks?view=done", `/app/leads/${KEY}`, `/app/customers/${KEY}`]) expect(backPath(form({ back: ok }))).toBe(ok);
     });
     it("sends anything else to the task list", () => {
       for (const bad of ["", "https://evil.test/app/tasks", "//evil.test", "/app/tasks?view=x", "/app/leads/1", `/app/leads/${KEY}/x`, "/app/settings"]) {
         expect(backPath(form({ back: bad }))).toBe("/app/tasks");
       }
     });
   });

   describe("parseTaskForm", () => {
     const NOW = Date.parse("2026-11-30T10:00:00Z");
     const task = (over: Record<string, string> = {}) => form({ title: " Call back ", taskType: "call_customer", ...over });
     it("reads a minimal task", () => {
       expect(parseTaskForm(task(), NOW)).toEqual({
         ok: true,
         value: { title: "Call back", typeCode: "call_customer", priorityCode: null, description: null, dueAt: null, ownerId: null, relatedType: null, relatedId: null, since: null, back: "/app/tasks" },
       });
     });
     it("reads the due time as Cairo wall-clock time and keeps the record link", () => {
       const parsed = parseTaskForm(task({ dueAt: "2026-12-01T09:30", relatedType: "lead", relatedId: KEY, owner: BRANCH, back: `/app/leads/${KEY}` }), NOW);
       expect(parsed).toMatchObject({ ok: true, value: { dueAt: "2026-12-01T07:30:00.000Z", relatedType: "lead", relatedId: KEY, ownerId: BRANCH, back: `/app/leads/${KEY}` } });
     });
     it("refuses a missing title or type, a bad due time, a half or foreign link, and a bad owner", () => {
       for (const over of <Record<string, string>[]>[
         { title: "" },
         { taskType: "" },
         { taskType: "Call!" },
         { dueAt: "2026-13-01T09:30" },
         { dueAt: "tomorrow" },
         { relatedType: "lead" },
         { relatedId: KEY },
         { relatedType: "booking", relatedId: KEY },
         { owner: "me" },
         { description: "x".repeat(2001) },
         { title: "two\nlines" },
       ]) {
         expect(parseTaskForm(task(over), NOW)).toEqual({ ok: false });
       }
     });
   });

   describe("parseTaskMoveForm", () => {
     const move = (over: Record<string, string> = {}) => form({ taskId: KEY, from: "open", to: "completed", ...over });
     it("reads a listed move", () => {
       expect(parseTaskMoveForm(move({ reason: " done " }))).toEqual({ ok: true, value: { taskId: KEY, from: "open", to: "completed", reason: "done", back: "/app/tasks" } });
       expect(parseTaskMoveForm(move({ from: "overdue", to: "in_progress" })).ok).toBe(true);
     });
     it("refuses a move the task table does not list", () => {
       for (const over of <Record<string, string>[]>[{ from: "completed", to: "open" }, { from: "open", to: "overdue" }, { from: "cancelled", to: "completed" }, { to: "" }, { taskId: "x" }]) {
         expect(parseTaskMoveForm(move(over))).toEqual({ ok: false });
       }
     });
   });

   describe("parseTaskAssignForm", () => {
     it("needs the task, the shown owner and the new owner", () => {
       expect(parseTaskAssignForm(form({ taskId: KEY, current: BRANCH, owner: DEPARTMENT }))).toEqual({
         ok: true,
         value: { taskId: KEY, current: BRANCH, ownerId: DEPARTMENT, reason: null, back: "/app/tasks" },
       });
       expect(parseTaskAssignForm(form({ taskId: KEY, owner: DEPARTMENT }))).toEqual({ ok: false });
       expect(parseTaskAssignForm(form({ taskId: KEY, current: BRANCH }))).toEqual({ ok: false });
     });
   });

   describe("writeError for tasks", () => {
     it("sorts the task functions' refusals", () => {
       expect(writeError({ message: "task not found in your tenant" })).toBe("denied");
       expect(writeError({ code: "42501", message: "permission denied: one of CREATE_TASK is required to write tasks" })).toBe("denied");
       expect(writeError({ code: "P0001", message: "invalid task transition completed -> open" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "task is completed and cannot be reassigned" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: 'tasks.related_entity_type: "x" is not an active related_entity_type' })).toBe("invalid");
     });
   });

   describe("parseLeadForm for a logged call", () => {
     it("keeps the caller's number unless the lead is for a known customer", () => {
       expect(parseLeadForm(lead({ call: "on" }))).toEqual({ ok: false });
       expect(parseLeadForm(lead({ call: "on", customerPhone: "  " }))).toEqual({ ok: false });
       expect(parseLeadForm(lead({ call: "on", customerPhone: "+20 100 555 0101" })).ok).toBe(true);
       expect(parseLeadForm(lead({ call: "on", customerId: KEY })).ok).toBe(true);
       expect(parseLeadForm(lead()).ok).toBe(true);
     });
   });

   describe("parseCampaignForm", () => {
     const NOW = Date.parse("2026-11-30T10:00:00Z");
     const campaign = (over: Record<string, string> = {}) => form({ campaignName: " Umrah winter ", platform: "google_ads", ...over });
     it("reads a minimal campaign and every optional field", () => {
       expect(parseCampaignForm(campaign(), NOW)).toEqual({ ok: true, value: { name: "Umrah winter", platformCode: "google_ads", externalId: null, startedAt: null, since: null } });
       expect(parseCampaignForm(campaign({ externalId: " 1234567890 ", startedAt: "2026-12-01T09:30" }), NOW)).toMatchObject({
         ok: true,
         value: { externalId: "1234567890", startedAt: "2026-12-01T07:30:00.000Z" },
       });
     });
     it("refuses a missing name or platform, a bad code, an oversize id and a bad start", () => {
       for (const over of <Record<string, string>[]>[
         { campaignName: "" },
         { campaignName: "a".repeat(201) },
         { platform: "" },
         { platform: "Google Ads" },
         { externalId: "x".repeat(101) },
         { externalId: "two\nlines" },
         { startedAt: "2026-02-30T09:30" },
       ]) {
         expect(parseCampaignForm(campaign(over), NOW)).toEqual({ ok: false });
       }
     });
   });

   describe("parseCampaignMoveForm", () => {
     const move = (over: Record<string, string> = {}) => form({ campaignId: KEY, from: "draft", to: "active", ...over });
     it("reads a listed move", () => {
       expect(parseCampaignMoveForm(move())).toEqual({ ok: true, value: { campaignId: KEY, from: "draft", to: "active", reason: null } });
       expect(parseCampaignMoveForm(move({ from: "ended", to: "archived" })).ok).toBe(true);
     });
     it("refuses a move the campaign table does not list", () => {
       for (const over of <Record<string, string>[]>[{ from: "draft", to: "paused" }, { from: "archived", to: "active" }, { from: "active", to: "draft" }, { campaignId: "x" }, { to: "" }]) {
         expect(parseCampaignMoveForm(move(over))).toEqual({ ok: false });
       }
     });
   });

   describe("parseConversionForm", () => {
     const NOW = Date.parse("2026-11-30T10:00:00Z");
     const conversion = (over: Record<string, string> = {}) => form({ leadId: KEY, conversionType: "qualified_phone_call", ...over });
     it("reads a minimal conversion and every optional field", () => {
       expect(parseConversionForm(conversion(), NOW)).toEqual({
         ok: true,
         value: { leadId: KEY, typeCode: "qualified_phone_call", campaignId: null, value: null, conversionAt: null, since: null },
       });
       expect(parseConversionForm(conversion({ conversionType: "qualified_lead", campaign: BRANCH, conversionValue: "1500.50", conversionAt: "2026-11-30T11:00" }), NOW)).toMatchObject({
         ok: true,
         value: { typeCode: "qualified_lead", campaignId: BRANCH, value: 1500.5, conversionAt: "2026-11-30T09:00:00.000Z" },
       });
     });
     it("refuses a type a person may not record, a bad campaign, value or time, and a time in the future", () => {
       for (const over of <Record<string, string>[]>[
         { leadId: "" },
         { conversionType: "payment_received" },
         { conversionType: "ticket_issued" },
         { conversionType: "" },
         { campaign: "x" },
         { conversionValue: "-5" },
         { conversionValue: "1,500" },
         { conversionAt: "today" },
         { conversionAt: "2026-11-30T12:06" },
       ]) {
         expect(parseConversionForm(conversion(over), NOW)).toEqual({ ok: false });
       }
       // Five minutes of clock difference are allowed.
       expect(parseConversionForm(conversion({ conversionAt: "2026-11-30T12:04" }), NOW).ok).toBe(true);
     });
   });

   describe("writeError for marketing", () => {
     it("sorts the marketing functions' refusals", () => {
       expect(writeError({ code: "P0001", message: "campaign_name is required" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "invalid marketing campaign transition draft -> paused" })).toBe("invalid");
       expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "marketing_campaigns_external_uq"' })).toBe("duplicate");
     });
   ```

   The resulting file's Git blob is d26bd633173a3360d85d9db78b015b07de334046.

6. Check whether `apps/web/src/lib/crm-forms.ts` contains `* changed since the page showed it, a value another record already holds, no one eligible to take a`; if so record Already Applied when its Git blob is 2accc624a00c38a678075c39f5f38661fec43038, and otherwise stop and report. Otherwise make exactly these 9 edits (the FE-4 file apps/web/src/lib/crm-forms.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { isUuid } from "./crm-params";
   ```
   with
   ```text
   import { CAMPAIGN_MOVES, CONVERSION_TYPES, isUuid, TASK_MOVES, TASK_RELATED, type TaskRelated, zonedLocalToIso } from "./crm-params";
   ```

   b) replace the lines
   ```text
   /** What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, or anything else. */
   export type WriteError = "invalid" | "denied" | "conflict" | "failed";
   ```
   with
   ```text
   /**
    * What a refused write shows: a field the database rejected, a refusal, a replayed key with other data, a record that
    * changed since the page showed it, a value another record already holds, no one eligible to take a lead, or anything else.
    */
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "failed";
   ```

   c) immediately after the line
   ```text
   type Fields = { get(name: string): FormDataEntryValue | null };
   ```
   insert
   ```text
   type ListFields = { getAll(name: string): FormDataEntryValue[] };
   ```

   d) immediately after the line
   ```text
     if (customerId === undefined || customerName === undefined || customerPhone === undefined) return { ok: false };
   ```
   insert
   ```text
     // A logged call (the "Log a call" form) always keeps the caller's number, unless the lead is for a known customer.
     if (flag(fields, "call") && !customerId && !customerPhone) return { ok: false };
   ```

   e) immediately after the lines
   ```text
     return { ok: true, value: { key, leadId, typeCode, summary: summary || null } };
   }

   ```
   insert
   ```text
   /** A short reason a person may give for a lead move; the database stores it on the event. */
   function reason(fields: Fields) {
     const value = text(fields, "reason");
     return value.length <= 500 && !CONTROL.test(value) ? { ok: true as const, value: value || null } : { ok: false as const };
   }

   /**
    * A lead move: one step forward, or a closure with its reason code. `from` is the status the page showed, so the action
    * can tell a lead someone else moved meanwhile (stale) from a request this lead already holds (a replay).
    */
   export type MoveInput = { leadId: string; from: string; to: string; closureReasonCode: string | null; reason: string | null };

   export function parseMoveForm(fields: Fields): Parsed<MoveInput> {
     const leadId = uuid(fields, "leadId");
     const from = code(fields, "from");
     const to = code(fields, "to");
     const closureReasonCode = code(fields, "closureReason");
     const why = reason(fields);
     if (!leadId || !from || !to || closureReasonCode === undefined || !why.ok) return { ok: false };
     return { ok: true, value: { leadId, from, to, closureReasonCode, reason: why.value } };
   }

   export type ConvertInput = { leadId: string; reason: string | null };

   export function parseConvertForm(fields: Fields): Parsed<ConvertInput> {
     const leadId = uuid(fields, "leadId");
     const why = reason(fields);
     if (!leadId || !why.ok) return { ok: false };
     return { ok: true, value: { leadId, reason: why.value } };
   }

   /**
    * An assignment: `current` is the handler the page showed (empty when none), which picks assign or reassign. Taking a
    * lead from its handler needs a reason (FE-4d): the database keeps the reason optional, so this rule is the app's own.
    */
   export type AssignInput = { leadId: string; current: string | null; assigneeId: string; reason: string | null };

   export function parseAssignForm(fields: Fields): Parsed<AssignInput> {
     const leadId = uuid(fields, "leadId");
     const current = uuid(fields, "current");
     const assigneeId = uuid(fields, "assignee");
     const why = reason(fields);
     if (!leadId || current === undefined || !assigneeId || !why.ok || (current && !why.value)) return { ok: false };
     return { ok: true, value: { leadId, current, assigneeId, reason: why.value } };
   }

   /** The most leads one distribution sends: one page of the inbox. */
   export const DISTRIBUTE_MAX = 25;

   /**
    * A round-robin distribution (assign_lead_round_robin, once per lead): the new, unassigned leads the inbox showed. Every
    * id must be well formed; repeats collapse; none or more than a page is refused.
    */
   export function parseDistributeForm(fields: ListFields): Parsed<string[]> {
     const values = fields.getAll("leadId").map((v) => (typeof v === "string" ? v.trim().toLowerCase() : ""));
     const ids = [...new Set(values)];
     if (ids.length === 0 || ids.length > DISTRIBUTE_MAX || !ids.every(isUuid)) return { ok: false };
     return { ok: true, value: ids };
   }

   /**
    * A customer merge (merge_customer_identity): the source is archived into the target, which keeps its leads and history.
    * It cannot be undone, so it needs a reason and an explicit confirmation; the database checks the tenant and the state.
    */
   export type MergeInput = { sourceId: string; targetId: string; reason: string };

   export function parseMergeForm(fields: Fields): Parsed<MergeInput> {
     const sourceId = uuid(fields, "sourceId");
     const targetId = uuid(fields, "targetId");
     const why = reason(fields);
     if (!sourceId || !targetId || sourceId === targetId || !why.ok || !why.value || !flag(fields, "confirm")) return { ok: false };
     return { ok: true, value: { sourceId, targetId, reason: why.value } };
   }

   /**
    * The customer writes (create_customer, add_customer_contact_method, add_customer_note, record_customer_consent) take no
    * idempotency key. Their forms carry `since`, the time the page rendered, instead: a write that finds a row this caller
    * already wrote since then with the same values is a replay (a double submit, a retry after a lost reply) and writes
    * nothing. A missing, malformed, future or day-old `since` turns the check off, so the write goes through as before.
    */
   const DAY = 24 * 60 * 60 * 1000;
   const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;

   export function replaySince(fields: Fields, now = Date.now()) {
     const value = text(fields, "since");
     if (!ISO.test(value)) return null;
     const at = Date.parse(value);
     return Number.isFinite(at) && at <= now && now - at <= DAY ? new Date(at).toISOString() : null;
   }

   function flag(fields: Fields, name: string) {
     return text(fields, name) === "on";
   }

   /** A phone as the database keeps it (app.normalize_phone): trimmed, without spaces, brackets, dots or dashes. */
   export const normalizePhone = (value: string) => value.replace(/[\s().-]/g, "") || null;

   export type CustomerInput = {
     typeCode: string;
     fullName: string;
     phone: string | null;
     email: string | null;
     whatsapp: string | null;
     preferredContactCode: string | null;
     marketingOptIn: boolean;
     allowDuplicate: boolean;
     since: string | null;
   };

   export function parseCustomerForm(fields: Fields, now = Date.now()): Parsed<CustomerInput> {
     const typeCode = code(fields, "customerType");
     const fullName = line(fields, "fullName", 200);
     const phone = line(fields, "primaryPhone", 40);
     const email = line(fields, "primaryEmail", 254);
     const whatsapp = line(fields, "whatsapp", 40);
     const preferredContactCode = code(fields, "preferredContact");
     if (!typeCode || !fullName || phone === undefined || email === undefined || whatsapp === undefined || preferredContactCode === undefined) {
       return { ok: false };
     }
     return {
       ok: true,
       value: {
         typeCode,
         fullName,
         phone,
         email,
         whatsapp,
         preferredContactCode,
         marketingOptIn: flag(fields, "marketingOptIn"),
         allowDuplicate: flag(fields, "allowDuplicate"),
         since: replaySince(fields, now),
       },
     };
   }

   export type ContactInput = { customerId: string; typeCode: string; value: string; isPrimary: boolean };

   export function parseContactForm(fields: Fields): Parsed<ContactInput> {
     const customerId = uuid(fields, "customerId");
     const typeCode = code(fields, "contactType");
     const value = line(fields, "contactValue", 254);
     if (!customerId || !typeCode || !value) return { ok: false };
     return { ok: true, value: { customerId, typeCode, value, isPrimary: flag(fields, "isPrimary") } };
   }

   export type NoteInput = { customerId: string; text: string; isPinned: boolean; isConfidential: boolean; since: string | null };

   export function parseNoteForm(fields: Fields, now = Date.now()): Parsed<NoteInput> {
     const customerId = uuid(fields, "customerId");
     const note = text(fields, "noteText");
     if (!customerId || !note || note.length > 2000 || CONTROL.test(note)) return { ok: false };
     return {
       ok: true,
       value: { customerId, text: note, isPinned: flag(fields, "isPinned"), isConfidential: flag(fields, "isConfidential"), since: replaySince(fields, now) },
     };
   }

   export type ConsentInput = { customerId: string; purposeCode: string; statusCode: string; channelCode: string; evidence: string | null; since: string | null };

   export function parseConsentForm(fields: Fields, now = Date.now()): Parsed<ConsentInput> {
     const customerId = uuid(fields, "customerId");
     const purposeCode = code(fields, "purpose");
     const statusCode = code(fields, "consentStatus");
     const channelCode = code(fields, "consentChannel");
     const evidence = text(fields, "evidence");
     if (!customerId || !purposeCode || !statusCode || !channelCode) return { ok: false };
     if (evidence.length > 500 || CONTROL.test(evidence)) return { ok: false };
     return { ok: true, value: { customerId, purposeCode, statusCode, channelCode, evidence: evidence || null, since: replaySince(fields, now) } };
   }

   /**
    * Where a task write returns: the tasks list (with its view), or the lead or customer page the form sits on. Anything
    * else falls back to the list, so the field can never send the browser to a foreign or arbitrary path.
    */
   const BACK = /^\/app\/(?:tasks(?:\?view=(?:mine|all|done))?|(?:leads|customers)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

   export function backPath(fields: Fields) {
     const value = text(fields, "back").toLowerCase();
     return BACK.test(value) ? value : "/app/tasks";
   }

   export type TaskInput = {
     title: string;
     typeCode: string;
     priorityCode: string | null;
     description: string | null;
     dueAt: string | null;
     ownerId: string | null;
     relatedType: TaskRelated | null;
     relatedId: string | null;
     since: string | null;
     back: string;
   };

   /**
    * A new task (create_task). The due time arrives from a datetime-local input and is read as Cairo wall-clock time,
    * whatever the browser's zone. The record link comes in pairs: both a type the UI offers and an id, or neither.
    */
   export function parseTaskForm(fields: Fields, now = Date.now()): Parsed<TaskInput> {
     const title = line(fields, "title", 200);
     const typeCode = code(fields, "taskType");
     const priorityCode = code(fields, "priority");
     const description = text(fields, "description");
     const due = text(fields, "dueAt");
     const dueAt = due ? zonedLocalToIso(due) : null;
     const ownerId = uuid(fields, "owner");
     const type = text(fields, "relatedType");
     const relatedId = uuid(fields, "relatedId");
     if (!title || !typeCode || priorityCode === undefined || ownerId === undefined || relatedId === undefined) return { ok: false };
     if (description.length > 2000 || CONTROL.test(description) || (due && !dueAt)) return { ok: false };
     const relatedType = (TASK_RELATED as readonly string[]).includes(type) ? (type as TaskRelated) : null;
     if ((type !== "" && !relatedType) || (relatedType === null) !== (relatedId === null)) return { ok: false };
     return {
       ok: true,
       value: { title, typeCode, priorityCode, description: description || null, dueAt, ownerId, relatedType, relatedId, since: replaySince(fields, now), back: backPath(fields) },
     };
   }

   /** A task move (advance_task): `from` is the status the page showed; a move the table does not list is refused here. */
   export type TaskMoveInput = { taskId: string; from: string; to: string; reason: string | null; back: string };

   export function parseTaskMoveForm(fields: Fields): Parsed<TaskMoveInput> {
     const taskId = uuid(fields, "taskId");
     const from = code(fields, "from");
     const to = code(fields, "to");
     const why = reason(fields);
     if (!taskId || !from || !to || !why.ok || !TASK_MOVES[from]?.includes(to)) return { ok: false };
     return { ok: true, value: { taskId, from, to, reason: why.value, back: backPath(fields) } };
   }

   /** A task handed to another person (assign_task): `current` is the owner the page showed. */
   export type TaskAssignInput = { taskId: string; current: string; ownerId: string; reason: string | null; back: string };

   export function parseTaskAssignForm(fields: Fields): Parsed<TaskAssignInput> {
     const taskId = uuid(fields, "taskId");
     const current = uuid(fields, "current");
     const ownerId = uuid(fields, "owner");
     const why = reason(fields);
     if (!taskId || !current || !ownerId || !why.ok) return { ok: false };
     return { ok: true, value: { taskId, current, ownerId, reason: why.value, back: backPath(fields) } };
   }

   /**
    * A marketing campaign (create_marketing_campaign). The external id is the ad platform's own campaign id; the start
    * time, when given, is Cairo wall-clock time. The database refuses an empty name and an external id already recorded.
    */
   export type CampaignInput = { name: string; platformCode: string; externalId: string | null; startedAt: string | null; since: string | null };

   export function parseCampaignForm(fields: Fields, now = Date.now()): Parsed<CampaignInput> {
     const name = line(fields, "campaignName", 200);
     const platformCode = code(fields, "platform");
     const externalId = line(fields, "externalId", 100);
     const started = text(fields, "startedAt");
     const startedAt = started ? zonedLocalToIso(started) : null;
     if (!name || !platformCode || externalId === undefined || (started && !startedAt)) return { ok: false };
     return { ok: true, value: { name, platformCode, externalId, startedAt, since: replaySince(fields, now) } };
   }

   /** A campaign move (advance_marketing_campaign): `from` is the status the page showed. */
   export type CampaignMoveInput = { campaignId: string; from: string; to: string; reason: string | null };

   export function parseCampaignMoveForm(fields: Fields): Parsed<CampaignMoveInput> {
     const campaignId = uuid(fields, "campaignId");
     const from = code(fields, "from");
     const to = code(fields, "to");
     const why = reason(fields);
     if (!campaignId || !from || !to || !why.ok || !CAMPAIGN_MOVES[from]?.includes(to)) return { ok: false };
     return { ok: true, value: { campaignId, from, to, reason: why.value } };
   }

   /**
    * A lead's ad conversion (record_offline_conversion): a qualified call or lead, with an optional campaign, value and
    * time. The currency and the ad click are not taken from the browser: the action reads them from the tenant and the
    * lead. A time in the future is refused; a few minutes of clock difference are allowed.
    */
   export type ConversionInput = { leadId: string; typeCode: string; campaignId: string | null; value: number | null; conversionAt: string | null; since: string | null };

   export function parseConversionForm(fields: Fields, now = Date.now()): Parsed<ConversionInput> {
     const leadId = uuid(fields, "leadId");
     const typeCode = code(fields, "conversionType");
     const campaignId = uuid(fields, "campaign");
     const amount = text(fields, "conversionValue");
     const at = text(fields, "conversionAt");
     const conversionAt = at ? zonedLocalToIso(at) : null;
     if (!leadId || !typeCode || !(CONVERSION_TYPES as readonly string[]).includes(typeCode) || campaignId === undefined) return { ok: false };
     if ((amount && !AMOUNT.test(amount)) || (at && !conversionAt) || (conversionAt && Date.parse(conversionAt) > now + 5 * 60 * 1000)) return { ok: false };
     return { ok: true, value: { leadId, typeCode, campaignId, value: amount ? Number(amount) : null, conversionAt, since: replaySince(fields, now) } };
   }

   ```

   f) immediately after the lines
   ```text
     return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, 2000)]));
   }

   ```
   insert
   ```text
   /**
    * The write functions' own refusals of a value (raised without a code): a move, an assignee or a customer the lead
    * functions will not take, and an empty contact value or note the customer functions refuse.
    */
   const INVALID_VALUE = [
     "does not belong",
     "transition not allowed",
     "closure requires",
     "is not an active user",
     "no customer to convert",
     "contact value is required",
     "note_text is required",
     "title is required",
     "invalid task transition",
     "cannot be reassigned",
     "must be set together",
     "is not an active related_entity_type",
     "does not identify a",
     "owner branch and department are required",
     "campaign_name is required",
     "invalid marketing campaign transition",
     "conversion_value must be non-negative",
     "currency_code is required",
     "must differ",
   ];

   ```

   g) replace the line
   ```text
    * tenant checks are a refusal, unknown codes and a mismatched department are an invalid field, anything else failed.
   ```
   with
   ```text
    * tenant checks are a refusal, a merged customer is stale, 23505 is a value another record already holds, unknown codes
    * and a mismatched department are an invalid field, anything else failed.
   ```

   h) replace the line
   ```text
     if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("no active tenant")) {
   ```
   with
   ```text
     if (code === "42501" || message.includes("row-level security") || message.includes("not in your tenant") || message.includes("not found in your tenant") || message.includes("no active tenant")) {
   ```

   i) replace the line
   ```text
     if (message.startsWith("unknown ") || message.includes("does not belong") || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
   ```
   with
   ```text
     // A customer merged into another since the page loaded (record_customer_consent, merge_customer_identity): the page is
     // out of date.
     if (message.includes("was merged into") || message.includes("already merged into") || message.includes("already archived")) return "stale";
     // assign_lead_round_robin found no active handler in the lead's branch and department.
     if (message.includes("no eligible employee")) return "noHandler";
     if (code === "23505") return "duplicate";
     if (message.startsWith("unknown ") || INVALID_VALUE.some((m) => message.includes(m)) || ["22023", "22P02", "23502", "23503", "23514"].includes(code)) {
   ```

   The resulting file's Git blob is 2accc624a00c38a678075c39f5f38661fec43038.

7. Check whether `apps/web/src/lib/crm-params.test.ts` contains `zonedLocalToIso,`; if so record Already Applied when its Git blob is db23e8509a0c54f82818e355f90fafc6c993864a, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/lib/crm-params.test.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { currentConsents, ilikeAny, isUuid, pageNumber, pageRange, priorityFilter, searchTerm, statusView } from "./crm-params";
   ```
   with
   ```text
   import {
     currentConsents,
     dayStart,
     ilikeAny,
     isUuid,
     monthStart,
     pageNumber,
     pageRange,
     priorityFilter,
     searchTerm,
     statusView,
     taskGroup,
     taskView,
     zonedLocalToIso,
   } from "./crm-params";
   ```

   b) immediately after the lines
   ```text
       expect(keys(ar).sort()).toEqual(keys(en).sort());
     });
   });
   ```
   insert
   ```text

   describe("monthStart", () => {
     const at = (iso: string, zone?: string) => monthStart(new Date(iso), zone).toISOString();
     it("starts the month at Cairo midnight, winter (UTC+2) and summer (UTC+3)", () => {
       expect(at("2026-11-30T12:00:00Z")).toBe("2026-10-31T22:00:00.000Z");
       expect(at("2026-07-15T09:00:00Z")).toBe("2026-06-30T21:00:00.000Z");
       expect(at("2026-05-20T09:00:00Z")).toBe("2026-04-30T21:00:00.000Z");
     });
     it("follows the Cairo calendar, not the UTC one, near midnight", () => {
       expect(at("2026-11-30T22:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
       expect(at("2026-11-30T21:59:00Z")).toBe("2026-10-31T22:00:00.000Z");
     });
     it("takes another zone", () => {
       expect(at("2026-11-30T12:00:00Z", "UTC")).toBe("2026-11-01T00:00:00.000Z");
     });
   });

   describe("dayStart", () => {
     const at = (iso: string, add = 0) => dayStart(new Date(iso), add).toISOString();
     it("starts today, tomorrow and next week at Cairo midnight", () => {
       expect(at("2026-11-30T12:00:00Z")).toBe("2026-11-29T22:00:00.000Z");
       expect(at("2026-11-30T12:00:00Z", 1)).toBe("2026-11-30T22:00:00.000Z");
       expect(at("2026-11-30T23:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
       expect(at("2026-12-30T12:00:00Z", 7)).toBe("2027-01-05T22:00:00.000Z");
     });
   });

   describe("zonedLocalToIso", () => {
     it("reads a datetime-local value as Cairo wall-clock time, winter and summer", () => {
       expect(zonedLocalToIso("2026-12-01T09:30")).toBe("2026-12-01T07:30:00.000Z");
       expect(zonedLocalToIso("2026-07-01T09:30")).toBe("2026-07-01T06:30:00.000Z");
       expect(zonedLocalToIso("2026-12-01T09:30", "UTC")).toBe("2026-12-01T09:30:00.000Z");
     });
     it("refuses what is not a real date and time", () => {
       for (const bad of ["", "2026-02-30T09:00", "2026-13-01T09:00", "2026-12-01T24:00", "2026-12-01T09:60", "1999-12-01T09:00", "2026-12-01 09:00", "2026-12-01T09:00:00", "2026-12-01T09:00Z"]) {
         expect(zonedLocalToIso(bad), bad).toBeNull();
       }
     });
   });

   describe("tasks", () => {
     const now = new Date("2026-11-30T12:00:00Z"); // 14:00 in Cairo
     const group = (due: string | null, status = "open") => taskGroup(due, status, now);
     it("groups an open task by its Cairo due day", () => {
       expect(group("2026-11-29T21:59:00Z")).toBe("overdue");
       expect(group("2026-11-29T22:00:00Z")).toBe("today");
       expect(group("2026-11-30T21:59:00Z")).toBe("today");
       expect(group("2026-11-30T22:00:00Z")).toBe("tomorrow");
       expect(group("2026-12-01T22:00:00Z")).toBe("week");
       expect(group("2026-12-06T21:59:00Z")).toBe("week");
       expect(group("2026-12-06T22:00:00Z")).toBe("later");
       expect(group(null)).toBe("none");
       expect(group("not a date")).toBe("none");
     });
     it("puts a task the database marked overdue with the overdue ones", () => {
       expect(group("2026-12-20T10:00:00Z", "overdue")).toBe("overdue");
       expect(group(null, "overdue")).toBe("overdue");
     });
     it("reads only a known view", () => {
       expect(taskView("all")).toBe("all");
       expect(taskView(["done", "all"])).toBe("done");
       expect(taskView("everyone")).toBe("mine");
       expect(taskView(undefined)).toBe("mine");
     });
   });
   ```

   The resulting file's Git blob is db23e8509a0c54f82818e355f90fafc6c993864a.

8. Check whether `apps/web/src/lib/crm-params.ts` contains `* The moves app.advance_lead allows from each status, mirrored only to choose which controls a lead`; if so record Already Applied when its Git blob is adca8d43db7e855d3c5a30ec621ef2898de7d529, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/lib/crm-params.ts), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

   ```
   insert
   ```text
   /**
    * The moves app.advance_lead allows from each status, mirrored only to choose which controls a lead page offers: a
    * step forward needs the handler or ASSIGN_LEAD, a closure needs CLOSE_LEAD and a closure reason. The database's own
    * table decides every request; a status missing here offers no move (assigned becomes contacted by logging an
    * interaction, won becomes converted by convert_lead).
    */
   export const LEAD_MOVES: Readonly<Record<string, { forward: readonly string[]; close: readonly string[] }>> = {
     new: { forward: [], close: ["spam", "duplicate"] },
     assigned: { forward: [], close: ["lost", "duplicate"] },
     contacted: { forward: ["qualified"], close: ["lost", "spam"] },
     qualified: { forward: ["quotation_sent", "won"], close: ["lost"] },
     quotation_sent: { forward: ["negotiation", "won"], close: ["lost"] },
     negotiation: { forward: ["won"], close: ["lost"] },
   };

   /** Statuses app.reassign_lead refuses: the lead's work is over. */
   export const isFinished = (status: string) => (CLOSED_STATUSES as readonly string[]).includes(status);

   ```

   b) immediately after the lines
   ```text
     return [...latest.values()].sort((a, b) => a.channel_code.localeCompare(b.channel_code));
   }
   ```
   insert
   ```text

   /** The companies trade in Egypt and tenants carry no time zone yet: "this month" is the Cairo calendar month. */
   const BUSINESS_ZONE = "Africa/Cairo";

   const part = (zone: string, type: string, at: Date, options: Intl.DateTimeFormatOptions) =>
     new Intl.DateTimeFormat("en-US", { timeZone: zone, ...options }).formatToParts(at).find((p) => p.type === type)!.value;

   /** Minutes east of UTC that `zone` keeps at `at`. */
   function offsetAt(zone: string, at: Date) {
     const match = /GMT([+-])(\d{2}):(\d{2})/.exec(part(zone, "timeZoneName", at, { timeZoneName: "longOffset" }));
     return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
   }

   /** The calendar date `at` falls on in `zone`. */
   function zoneDate(at: Date, zone: string) {
     const n = (type: string, options: Intl.DateTimeFormatOptions) => Number(part(zone, type, at, options));
     return { year: n("year", { year: "numeric" }), month: n("month", { month: "numeric" }), day: n("day", { day: "numeric" }) };
   }

   /** The UTC instant of the wall-clock time in `zone`; day overflow rolls over, and two passes cover a DST change. */
   function zonedInstant(zone: string, year: number, month: number, day: number, hour = 0, minute = 0) {
     const wall = Date.UTC(year, month - 1, day, hour, minute);
     const first = new Date(wall - offsetAt(zone, new Date(wall)) * 60_000);
     return new Date(wall - offsetAt(zone, first) * 60_000);
   }

   /** The UTC instant at which the current calendar month began in `zone`. */
   export function monthStart(now: Date, zone = BUSINESS_ZONE) {
     const { year, month } = zoneDate(now, zone);
     return zonedInstant(zone, year, month, 1);
   }

   /** The UTC instant at which the day `addDays` after today began in `zone` (0: today, 1: tomorrow). */
   export function dayStart(now: Date, addDays = 0, zone = BUSINESS_ZONE) {
     const { year, month, day } = zoneDate(now, zone);
     return zonedInstant(zone, year, month, day + addDays);
   }

   const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

   /**
    * A datetime-local value ("2026-12-01T09:30"), read as wall-clock time in `zone`, as an ISO instant; null when it is
    * not a real date and time in 2000 to 2100. The business keeps Cairo time whatever the browser's zone.
    */
   export function zonedLocalToIso(value: string, zone = BUSINESS_ZONE) {
     const match = LOCAL_DATETIME.exec(value);
     if (!match) return null;
     const [year, month, day, hour, minute] = match.slice(1).map(Number);
     const date = new Date(Date.UTC(year, month - 1, day));
     if (year < 2000 || year > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59) return null;
     return zonedInstant(zone, year, month, day, hour, minute).toISOString();
   }

   /** The task statuses a task may move to from each status (advance_task's own transitions). */
   export const TASK_MOVES: Readonly<Record<string, readonly string[]>> = {
     open: ["in_progress", "completed", "cancelled"],
     in_progress: ["completed", "cancelled"],
     overdue: ["in_progress", "completed", "cancelled"],
   };
   /**
    * The campaign moves advance_marketing_campaign accepts, by current status; anything else it refuses. Archived has none.
    * The page offers only these, and the database decides.
    */
   export const CAMPAIGN_MOVES: Readonly<Record<string, readonly string[]>> = {
     draft: ["active"],
     active: ["paused", "ended"],
     paused: ["active", "ended"],
     ended: ["archived"],
   };
   /** The ad conversions a person records from a lead; bookings, payments and tickets will record their own. */
   export const CONVERSION_TYPES = ["qualified_phone_call", "qualified_lead"] as const;

   export const OPEN_TASK_STATUSES = ["open", "in_progress", "overdue"] as const;
   /** The records a task may point at from this interface. */
   export const TASK_RELATED = ["customer", "lead"] as const;
   export type TaskRelated = (typeof TASK_RELATED)[number];

   export const TASK_VIEWS = ["mine", "all", "done"] as const;
   export type TaskView = (typeof TASK_VIEWS)[number];
   export function taskView(value: Raw): TaskView {
     const v = one(value);
     return (TASK_VIEWS as readonly string[]).includes(v) ? (v as TaskView) : "mine";
   }

   export const TASK_GROUPS = ["overdue", "today", "tomorrow", "week", "later", "none"] as const;
   export type TaskGroup = (typeof TASK_GROUPS)[number];

   /** Where an open task falls on the business calendar: past its day (or marked overdue), today, tomorrow, this week, later, or undated. */
   export function taskGroup(due: string | null, status: string, now: Date, zone = BUSINESS_ZONE): TaskGroup {
     if (status === "overdue") return "overdue";
     if (!due) return "none";
     const at = Date.parse(due);
     if (Number.isNaN(at)) return "none";
     if (at < dayStart(now, 0, zone).getTime()) return "overdue";
     if (at < dayStart(now, 1, zone).getTime()) return "today";
     if (at < dayStart(now, 2, zone).getTime()) return "tomorrow";
     if (at < dayStart(now, 7, zone).getTime()) return "week";
     return "later";
   }
   ```

   The resulting file's Git blob is adca8d43db7e855d3c5a30ec621ef2898de7d529.

9. Check whether `apps/web/src/lib/crm.ts` contains `* What a lead holds now, as RLS lets the caller see it: how a refused move tells a replay from a lea`; if so record Already Applied when its Git blob is 207c28884791af05a6d585f2192c9fd6768e1d8f, and otherwise stop and report. Otherwise make exactly these 10 edits (the FE-4 file apps/web/src/lib/crm.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     CLOSED_STATUSES,
   ```
   insert
   ```text
     CONVERSION_TYPES,
   ```

   b) immediately after the line
   ```text
     isUuid,
   ```
   insert
   ```text
     monthStart,
   ```

   c) immediately after the line
   ```text
     OPEN_STATUSES,
   ```
   insert
   ```text
     OPEN_TASK_STATUSES,
     type TaskRelated,
     type TaskView,
   ```

   d) replace the line
   ```text
   import { getSession } from "@/lib/dal";
   ```
   with
   ```text
   import { getPermissionKeys, getSession, getStaff } from "@/lib/dal";
   ```

   e) replace the line
   ```text
     "id, title, lead_status_code, priority_code, requested_service_type_code, expected_value, next_follow_up_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";
   ```
   with
   ```text
     "id, title, lead_status_code, assigned_user_id, priority_code, requested_service_type_code, expected_value, next_follow_up_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";
   ```

   f) replace the line
   ```text
         "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, expected_value, next_follow_up_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
   ```
   with
   ```text
         "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, next_follow_up_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
   ```

   g) immediately after the lines
   ```text
     return { lead, interactions: interactions.data, timeline: events, actors: await actorNames(events.map((e) => e.actor_user_id)) };
   });

   ```
   insert
   ```text
   /**
    * What a lead holds now, as RLS lets the caller see it: how a refused move tells a replay from a lead that changed, and
    * the ad click a conversion of the lead carries.
    */
   export async function getLeadState(id: string) {
     const { data, error } = await (await database())
       .from("leads")
       .select("lead_status_code, assigned_user_id, closure_reason_code, attribution_click_id")
       .eq("id", id)
       .maybeSingle();
     if (error) return null;
     return data;
   }

   /**
    * Every assignment the lead has had, newest first (lead_assignments as RLS shows it to whoever may read the lead): who
    * took it, who gave it, the reason and when it ended. The names come from the tenant's staff list.
    */
   export async function getLeadAssignments(leadId: string) {
     const { data, error } = await (await database())
       .from("lead_assignments")
       .select("id, assigned_user_id, assigned_by, assignment_reason, assigned_at, unassigned_at, is_current")
       .eq("lead_id", leadId)
       .order("assigned_at", { ascending: false })
       .order("id");
     if (error) fail("the assignments");
     const names = await actorNames(data.flatMap((a) => [a.assigned_user_id, a.assigned_by ?? ""]));
     return data.map((a) => ({ ...a, assignee: names.get(a.assigned_user_id) ?? null, by: a.assigned_by ? (names.get(a.assigned_by) ?? null) : null }));
   }

   type LeadForControls = { id: string; lead_status_code: string; assigned_user_id: string | null };

   /**
    * What the lead page's work section needs: the booking readiness and assignment origin the database derives, the
    * caller's own staff id and permission keys (to choose which controls to offer), the closure reasons and the active
    * staff an assignment may name. Offering a control is a hint only; the write functions decide.
    */
   export async function getLeadControls(lead: LeadForControls) {
     const supabase = await database();
     const [readiness, origin, staff, keys, codes] = await Promise.all([
       supabase.rpc("lead_booking_readiness", { p_lead_id: lead.id }).maybeSingle(),
       supabase.rpc("lead_origin", { p_lead_id: lead.id }).maybeSingle(),
       getStaff(),
       getPermissionKeys(),
       catalogCodes(["lead_closure_reason"]),
     ]);
     if (readiness.error) fail("the booking readiness");
     if (origin.error) fail("the assignment history");
     const mayAssign = keys.has("ASSIGN_LEAD");
     const mayReassign = keys.has("REASSIGN_LEAD");
     let assignees: { id: string; full_name: string; email: string | null }[] = [];
     if (mayAssign || mayReassign) {
       const { data, error } = await supabase.from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
       if (error) fail("staff");
       assignees = data;
     }
     const first = origin.data?.first_user_id ?? null;
     const names = await actorNames(first ? [first] : []);
     return {
       readiness: readiness.data,
       origin: origin.data && first ? { name: names.get(first) ?? null, at: origin.data.first_assigned_at, count: origin.data.assignment_count } : null,
       isHandler: !!staff && staff.id === lead.assigned_user_id,
       mayAssign,
       mayReassign,
       mayClose: keys.has("CLOSE_LEAD"),
       // converted_customer is the conversion's own reason, set by convert_lead; a manual closure never takes it.
       closureReasons: (codes.get("lead_closure_reason") ?? []).filter((c) => c !== "converted_customer"),
       assignees,
     };
   }

   ```

   h) immediately after the lines
   ```text
     return (await catalogCodes(["lead_interaction_type"])).get("lead_interaction_type") ?? [];
   }

   ```
   insert
   ```text
   /** What the customer forms offer: the catalog codes the database checks them against. */
   export async function getCustomerFormOptions() {
     const codes = await catalogCodes(["customer_type", "preferred_contact_method_code", "contact_method_type", "channel_code"]);
     return {
       customerTypes: codes.get("customer_type") ?? [],
       preferredContacts: codes.get("preferred_contact_method_code") ?? [],
       contactTypes: codes.get("contact_method_type") ?? [],
       channels: codes.get("channel_code") ?? [],
     };
   }

   /**
    * Existing customers sharing a phone, email or WhatsApp number, as find_customer_duplicates matches them under RLS.
    * An unreadable answer is null, never an empty list: before a create it stops the write (the database itself refuses
    * only a second primary phone), and on Customer 360 it shows no duplicates.
    */
   export async function findCustomerDuplicates(input: { phone: string | null; email: string | null; whatsapp: string | null }) {
     if (!input.phone && !input.email && !input.whatsapp) return [];
     const { data, error } = await (await database()).rpc("find_customer_duplicates", {
       p_phone: input.phone ?? undefined,
       p_email: input.email ?? undefined,
       p_whatsapp: input.whatsapp ?? undefined,
     });
     if (error) return null;
     const seen = new Set<string>();
     return data.filter((row) => !seen.has(row.customer_id) && seen.add(row.customer_id)).slice(0, 10);
   }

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

   /**
    * Where a merged customer went: the target of the merge that archived `sourceId`, or null. A refused merge reads it to
    * tell a replay (already merged into the same target) from a customer that changed since the page loaded.
    */
   export async function getMergeTarget(sourceId: string) {
     const { data, error } = await (await database())
       .from("customer_identity_merges")
       .select("target_customer_id")
       .eq("source_customer_id", sourceId)
       .order("created_at", { ascending: false })
       .limit(1);
     if (error) return null;
     return data[0]?.target_customer_id ?? null;
   }

   ```

   i) immediately after the lines
   ```text
     if (error) fail("the customer");
     return data;
   }

   ```
   insert
   ```text
   const TASK_ROW =
     "id, title, description, task_type_code, task_status_code, priority_code, due_at, completed_at, related_entity_type, related_entity_id, owner_user_id, created_at, updated_at, owner:users!tasks_owner_user_id_fkey(full_name), department:departments!tasks_owner_department_id_fkey(name)";

   /** The lead titles and customer names the tasks link to, as RLS lets the caller see them; a hidden record has no name. */
   async function relatedNames(rows: { related_entity_type: string | null; related_entity_id: string | null }[]) {
     const ids = (type: string) => [...new Set(rows.flatMap((r) => (r.related_entity_type === type && r.related_entity_id ? [r.related_entity_id] : [])))];
     const supabase = await database();
     const [leads, customers] = await Promise.all([
       ids("lead").length ? supabase.from("leads").select("id, title").in("id", ids("lead")) : null,
       ids("customer").length ? supabase.from("customers").select("id, full_name").in("id", ids("customer")) : null,
     ]);
     if (leads?.error || customers?.error) fail("linked records");
     return new Map<string, string>([...(leads?.data ?? []).map((l) => [l.id, l.title] as const), ...(customers?.data ?? []).map((c) => [c.id, c.full_name] as const)]);
   }

   /**
    * The task list: "mine" is the caller's own open work, "all" every open task RLS lets the caller see (its own, its
    * department's queue or its branch, by role), "done" the latest finished ones. Soonest due first; at most 100.
    */
   /** One list shows at most this many tasks; the page says so when there are more. */
   const TASK_PAGE = 100;

   export async function listTasks({ view }: { view: TaskView }) {
     const staff = await getStaff();
     let query = (await database()).from("tasks").select(TASK_ROW, { count: "exact" }).eq("is_archived", false);
     if (view === "done") query = query.in("task_status_code", ["completed", "cancelled"]).order("updated_at", { ascending: false });
     else {
       query = query.in("task_status_code", [...OPEN_TASK_STATUSES]);
       if (view === "mine") query = query.eq("owner_user_id", staff?.id ?? "00000000-0000-0000-0000-000000000000");
       query = query.order("due_at", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
     }
     const { data, error, count } = await query.order("id").limit(TASK_PAGE);
     if (error) fail("tasks");
     return { rows: data, total: count ?? data.length, names: await relatedNames(data) };
   }

   /** The tasks linked to one lead or customer, open ones first. */
   export async function getTasksFor(type: TaskRelated, id: string) {
     if (!isUuid(id)) return [];
     const { data, error } = await (await database())
       .from("tasks")
       .select(TASK_ROW)
       .eq("related_entity_type", type)
       .eq("related_entity_id", id)
       .eq("is_archived", false)
       .order("completed_at", { ascending: false, nullsFirst: true })
       .order("due_at", { ascending: true, nullsFirst: false })
       .order("id")
       .limit(50);
     if (error) fail("tasks");
     return data;
   }

   /** The menu badge: the caller's own open tasks, counted by the database (null when it cannot say). */
   export const countMyOpenTasks = cache(async () => {
     const staff = await getStaff();
     if (!staff) return null;
     const { count, error } = await (await database())
       .from("tasks")
       .select("id", { count: "exact", head: true })
       .eq("owner_user_id", staff.id)
       .eq("is_archived", false)
       .in("task_status_code", [...OPEN_TASK_STATUSES]);
     return error ? null : (count ?? 0);
   });

   /**
    * What the task forms offer, by the caller's permission keys: create (CREATE_TASK), move (COMPLETE_TASK) and hand over
    * (ASSIGN_TASK, which alone brings the staff list). Offering a control is a hint; create_task, advance_task and
    * assign_task decide.
    */
   export async function getTaskOptions() {
     const [codes, keys, staff] = await Promise.all([catalogCodes(["task_type_code", "priority_code"]), getPermissionKeys(), getStaff()]);
     const mayAssign = keys.has("ASSIGN_TASK");
     let assignees: { id: string; full_name: string; email: string | null }[] = [];
     if (mayAssign) {
       const { data, error } = await (await database()).from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
       if (error) fail("staff");
       assignees = data;
     }
     return {
       types: codes.get("task_type_code") ?? [],
       priorities: codes.get("priority_code") ?? [],
       mayCreate: keys.has("CREATE_TASK"),
       mayMove: keys.has("COMPLETE_TASK"),
       mayAssign,
       staffId: staff?.id ?? null,
       assignees,
     };
   }

   /** What a task holds now, as RLS lets the caller see it: how a refused move or hand-over tells a replay from a change. */
   export async function getTaskState(id: string) {
     const { data, error } = await (await database()).from("tasks").select("task_status_code, owner_user_id").eq("id", id).maybeSingle();
     if (error) return null;
     return data;
   }

   export type TaskRow = Awaited<ReturnType<typeof getTasksFor>>[number];
   export type TaskOptions = Awaited<ReturnType<typeof getTaskOptions>>;

   ```

   j) immediately after the line
   ```text
   export type TimelineEvent = NonNullable<Awaited<ReturnType<typeof getLead>>>["timeline"][number];
   ```
   insert
   ```text

   /**
    * The workspace's four figures, read through the reporting views as the signed-in user: lead_performance and
    * my_sales_performance are security_invoker, so RLS decides which leads and sales are counted. Sales are summed per
    * currency, never mixed.
    */
   export async function getWorkspaceKpis() {
     const supabase = await database();
     const [staff, currency] = await Promise.all([getStaff(), getTenantCurrency()]);
     const [leads, sales] = await Promise.all([
       supabase.from("lead_performance").select("lead_status_code, owner_user_id, lead_count, expected_value_total"),
       supabase.from("my_sales_performance").select("currency_code, selling_amount").gte("sold_at", monthStart(new Date()).toISOString()),
     ]);
     if (leads.error) fail("lead figures");
     if (sales.error) fail("sales figures");
     const open: readonly string[] = OPEN_STATUSES;
     let openLeads = 0;
     let mine = 0;
     let pipeline = 0;
     let won = 0;
     let lost = 0;
     for (const row of leads.data ?? []) {
       const n = Number(row.lead_count);
       if (open.includes(row.lead_status_code)) {
         openLeads += n;
         if (staff && row.owner_user_id === staff.id) mine += n;
         pipeline += Number(row.expected_value_total);
       } else if (row.lead_status_code === "won" || row.lead_status_code === "converted") won += n;
       else if (row.lead_status_code === "lost") lost += n;
     }
     const perCurrency = new Map<string, number>();
     for (const row of sales.data ?? []) {
       const code = row.currency_code ?? currency ?? "";
       perCurrency.set(code, (perCurrency.get(code) ?? 0) + Number(row.selling_amount));
     }
     return {
       currency,
       openLeads,
       mine,
       pipeline,
       won,
       closed: won + lost,
       sales: [...perCurrency].map(([code, amount]) => ({ code, amount })).sort((a, b) => b.amount - a.amount),
       salesCount: sales.data?.length ?? 0,
     };
   }

   export type WorkspaceKpis = Awaited<ReturnType<typeof getWorkspaceKpis>>;

   /*
    * FE-4c: the Google Ads call-quality loop. Campaigns are readable only with VIEW_MARKETING_DASHBOARD (their RLS);
    * conversions are written by record_offline_conversion (MANAGE_MARKETING_CAMPAIGN). The conversion reads below name
    * their columns and never select the customer identity snapshot the row also holds (customer id, email, phone): the
    * marketing screens need the quality signal, not the person. Nothing here sends anything to an ad platform.
    */

   /**
    * The replay check of the marketing writes, whose tables carry no created_by: the entity of an event this caller
    * recorded at or after `since` with the same payload, or null. Events RLS lets every caller read their own events.
    */
   export async function findOwnRecentEvent(type: "marketing_campaign_created" | "offline_conversion_created", since: string, payload: Record<string, string | null>) {
     const staff = await getStaff();
     if (!staff) return null;
     const { data, error } = await (await database())
       .from("events")
       .select("entity_id")
       .eq("event_type_code", type)
       .eq("actor_user_id", staff.id)
       .gte("created_at", since)
       .contains("payload", payload)
       .order("created_at", { ascending: false })
       .limit(1);
     if (error) fail("recent writes");
     return data[0]?.entity_id ?? null;
   }

   const CAMPAIGN_ROW = "id, campaign_name, platform_code, external_campaign_id, status_code, started_at, ended_at";
   const CONVERSION_ROW =
     "id, conversion_event_type_code, conversion_value, currency_code, conversion_at, lead_id, attribution_click_id, campaign:marketing_campaigns!offline_conversions_marketing_campaign_id_fkey(campaign_name), lead:leads!offline_conversions_lead_id_fkey(title), deliveries:offline_conversion_deliveries!offline_conversion_deliveries_offline_conversion_id_fkey(delivery_status_code, attempt_number)";

   /** Campaigns as the caller may see them, newest first; RLS returns none without VIEW_MARKETING_DASHBOARD. */
   export async function listCampaigns() {
     const { data, error } = await (await database()).from("marketing_campaigns").select(CAMPAIGN_ROW).order("created_at", { ascending: false }).limit(100);
     if (error) fail("campaigns");
     return data;
   }

   /** What a campaign holds now: how a refused move tells a replay from a campaign that changed. */
   export async function getCampaignState(id: string) {
     const { data, error } = await (await database()).from("marketing_campaigns").select("status_code").eq("id", id).maybeSingle();
     if (error) return null;
     return data;
   }

   /** Recent conversions, or one lead's, each with its latest delivery attempt (none yet means not sent). */
   export async function listConversions(leadId?: string) {
     let query = (await database()).from("offline_conversions").select(CONVERSION_ROW);
     if (leadId) query = query.eq("lead_id", leadId);
     const { data, error } = await query.order("conversion_at", { ascending: false }).limit(50);
     if (error) fail("conversions");
     return data.map(({ deliveries, ...row }) => ({
       ...row,
       delivery: [...deliveries].sort((a, b) => b.attempt_number - a.attempt_number)[0]?.delivery_status_code ?? null,
     }));
   }

   /** What the marketing screens offer: the codes, the company currency, the campaigns to attach, and the two permissions. */
   export async function getMarketingOptions() {
     const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["platform_code", "offline_conversion_event_type"]), getTenantCurrency()]);
     const mayView = keys.has("VIEW_MARKETING_DASHBOARD");
     const offered = codes.get("offline_conversion_event_type") ?? [];
     return {
       mayView,
       mayManage: keys.has("MANAGE_MARKETING_CAMPAIGN"),
       currency,
       platforms: codes.get("platform_code") ?? [],
       conversionTypes: CONVERSION_TYPES.filter((code) => offered.includes(code)),
       campaigns: mayView ? (await listCampaigns()).filter((c) => c.status_code !== "archived") : [],
     };
   }
   ```

   The resulting file's Git blob is 207c28884791af05a6d585f2192c9fd6768e1d8f.

10. Check whether `apps/web/src/lib/dal.ts` contains `/** The caller's permissions as the database computes them (roles, plan, grants and denials). */`; if so record Already Applied when its Git blob is bfcc2165ee9c2da759e38d842cf52895b91ac73e, and otherwise stop and report. Otherwise make exactly these 4 edits (the FE-4 file apps/web/src/lib/dal.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
       .select("id, full_name, tenant_id, is_active, user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, roles(code, is_active))")
   ```
   with
   ```text
       .select("id, full_name, email, phone, tenant_id, is_active, user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, roles(code, is_active))")
   ```

   b) replace the line
   ```text
   function activeRoleCodes(staff: Staff, now = Date.now()) {
   ```
   with
   ```text
   export function activeRoleCodes(staff: Staff, now = Date.now()) {
   ```

   c) replace the line
   ```text
   export const getModules = cache(async (): Promise<{ module: Module; count: number }[]> => {
   ```
   with
   ```text
   /** The caller's permissions as the database computes them (roles, plan, grants and denials). */
   const getEffectivePermissions = cache(async () => {
   ```

   d) immediately after the line
   ```text
     if (error) throw new Error("Could not read permissions");
   ```
   insert
   ```text
     return data;
   });

   /** The effective permission keys: a hint for which controls a page offers; every write is still decided by the database. */
   export const getPermissionKeys = cache(async () => new Set((await getEffectivePermissions()).flatMap((p) => (p.effective ? [p.permission_key] : []))));

   export const getModules = cache(async (): Promise<{ module: Module; count: number }[]> => {
     const data = await getEffectivePermissions();
   ```

   The resulting file's Git blob is bfcc2165ee9c2da759e38d842cf52895b91ac73e.

11. Check whether `apps/web/src/proxy.ts` contains `/** The locale a path starts with, or null for an unprefixed path. */`; if so record Already Applied when its Git blob is 0c8693fce26d4acfbd8003987b5de9ad2e1a4083, and otherwise stop and report. Otherwise make exactly these 6 edits (the FE-4 file apps/web/src/proxy.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import type { NextRequest } from "next/server";
   ```
   with
   ```text
   import { type NextRequest, NextResponse } from "next/server";
   ```

   b) replace the line
   ```text
   import { routing } from "./i18n/routing";
   ```
   with
   ```text
   import { LOCALE_COOKIE, routing } from "./i18n/routing";
   ```

   c) immediately after the line
   ```text
   const handleI18nRouting = createMiddleware(routing);
   ```
   insert
   ```text
   const locales = routing.locales as readonly string[];
   const ONE_YEAR = 60 * 60 * 24 * 365;
   ```

   d) immediately after the lines
   ```text
   const ONE_YEAR = 60 * 60 * 24 * 365;

   ```
   insert
   ```text
   /** The locale a path starts with, or null for an unprefixed path. */
   function pathLocale(pathname: string) {
     const first = pathname.split("/")[1] ?? "";
     return locales.includes(first) ? first : null;
   }

   /**
    * Language: the URL prefix decides, and the proxy remembers the last one the user opened in LOCALE_COOKIE. An
    * unprefixed path goes to the remembered language; with none it falls to next-intl (the Arabic default). The browser
    * language never decides (FE-0 choice, routing.localeDetection false).
    */
   ```

   e) replace the line
   ```text
     return updateSession(request, handleI18nRouting(request));
   ```
   with
   ```text
     const { pathname, search } = request.nextUrl;
     const current = pathLocale(pathname);
     const saved = request.cookies.get(LOCALE_COOKIE)?.value;
     let response: NextResponse;
     if (!current && saved && locales.includes(saved) && saved !== routing.defaultLocale) {
       const url = request.nextUrl.clone();
       url.pathname = `/${saved}${pathname === "/" ? "" : pathname}`;
       url.search = search;
       response = NextResponse.redirect(url);
     } else {
       response = handleI18nRouting(request);
     }
     if (current && current !== saved) {
       response.cookies.set(LOCALE_COOKIE, current, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
     }
     return updateSession(request, response);
   ```

   f) replace the line
   ```text
   export const config = { matcher: "/((?!api|_next|_vercel|.*\..*).*)" };
   ```
   with
   ```text
   // A string literal needs the doubled backslash: a single one makes the dot match anything, and the proxy then
   // skipped every path longer than one character (found in FE-4: /app and /sign-in returned 404).
   export const config = { matcher: "/((?!api|_next|_vercel|.*\\..*).*)" };
   ```

   The resulting file's Git blob is 0c8693fce26d4acfbd8003987b5de9ad2e1a4083.

12. Check whether `apps/web/src/components/ui/sidebar.tsx` contains `// This is the internal state of the sidebar.`; if so record Already Applied when its Git blob is e21e2adc800fc0b13bf452945181897cfbb51540, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/ui/sidebar.tsx), and change nothing else:

   ```text
   "use client"

   import * as React from "react"
   import { cva, type VariantProps } from "class-variance-authority"
   import { cn } from "cn"
   import { Slot } from "radix-ui"

   import { useIsMobile } from "@/hooks/use-mobile"
   import { Button } from "@/components/ui/button"
   import { Input } from "@/components/ui/input"
   import { Separator } from "@/components/ui/separator"
   import { Skeleton } from "@/components/ui/skeleton"
   import {
     Tooltip,
     TooltipContent,
     TooltipTrigger,
   } from "@/components/ui/tooltip"
   import { PanelLeftIcon } from "lucide-react"

   const SIDEBAR_COOKIE_NAME = "sidebar_state"
   const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
   const SIDEBAR_WIDTH = "16rem"
   const SIDEBAR_WIDTH_ICON = "3rem"
   const SIDEBAR_KEYBOARD_SHORTCUT = "b"

   type SidebarContextProps = {
     state: "expanded" | "collapsed"
     open: boolean
     setOpen: (open: boolean) => void
     openMobile: boolean
     setOpenMobile: (open: boolean) => void
     isMobile: boolean
     toggleSidebar: () => void
   }

   const SidebarContext = React.createContext<SidebarContextProps | null>(null)

   function useSidebar() {
     const context = React.useContext(SidebarContext)
     if (!context) {
       throw new Error("useSidebar must be used within a SidebarProvider.")
     }

     return context
   }

   function SidebarProvider({
     defaultOpen = true,
     open: openProp,
     onOpenChange: setOpenProp,
     className,
     style,
     children,
     ...props
   }: React.ComponentProps<"div"> & {
     defaultOpen?: boolean
     open?: boolean
     onOpenChange?: (open: boolean) => void
   }) {
     const isMobile = useIsMobile()
     const [openMobile, setOpenMobile] = React.useState(false)

     // This is the internal state of the sidebar.
     // We use openProp and setOpenProp for control from outside the component.
     const [_open, _setOpen] = React.useState(defaultOpen)
     const open = openProp ?? _open
     const setOpen = React.useCallback(
       (value: boolean | ((value: boolean) => boolean)) => {
         const openState = typeof value === "function" ? value(open) : value
         if (setOpenProp) {
           setOpenProp(openState)
         } else {
           _setOpen(openState)
         }

         // This sets the cookie to keep the sidebar state.
         document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
       },
       [setOpenProp, open]
     )

     // Helper to toggle the sidebar.
     const toggleSidebar = React.useCallback(() => {
       return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open)
     }, [isMobile, setOpen, setOpenMobile])

     // Adds a keyboard shortcut to toggle the sidebar.
     React.useEffect(() => {
       const handleKeyDown = (event: KeyboardEvent) => {
         if (
           event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
           (event.metaKey || event.ctrlKey)
         ) {
           event.preventDefault()
           toggleSidebar()
         }
       }

       window.addEventListener("keydown", handleKeyDown)
       return () => window.removeEventListener("keydown", handleKeyDown)
     }, [toggleSidebar])

     // We add a state so that we can do data-state="expanded" or "collapsed".
     // This makes it easier to style the sidebar with Tailwind classes.
     const state = open ? "expanded" : "collapsed"

     const contextValue = React.useMemo<SidebarContextProps>(
       () => ({
         state,
         open,
         setOpen,
         isMobile,
         openMobile,
         setOpenMobile,
         toggleSidebar,
       }),
       [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar]
     )

     return (
       <SidebarContext.Provider value={contextValue}>
         <div
           data-slot="sidebar-wrapper"
           style={
             {
               "--sidebar-width": SIDEBAR_WIDTH,
               "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
               ...style,
             } as React.CSSProperties
           }
           className={cn(
             "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
             className
           )}
           {...props}
         >
           {children}
         </div>
       </SidebarContext.Provider>
     )
   }

   function Sidebar({
     side = "left",
     variant = "sidebar",
     collapsible = "offcanvas",
     className,
     children,
     ...props
   }: React.ComponentProps<"div"> & {
     side?: "left" | "right"
     variant?: "sidebar" | "floating" | "inset"
     collapsible?: "offcanvas" | "icon" | "none"
   }) {
     const { state } = useSidebar()

     if (collapsible === "none") {
       return (
         <div
           data-slot="sidebar"
           className={cn(
             "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
             className
           )}
           {...props}
         >
           {children}
         </div>
       )
     }

     // ORVION: no mobile Sheet branch. Phones navigate by the bottom tab bar (MobileNav), so the side menu is md and up
     // only and keeps one structure on server and client (FE-SPEC 5).
     return (
       <div
         className="group peer hidden text-sidebar-foreground md:block"
         data-state={state}
         data-collapsible={state === "collapsed" ? collapsible : ""}
         data-variant={variant}
         data-side={side}
         data-slot="sidebar"
       >
         {/* This is what handles the sidebar gap on desktop */}
         <div
           data-slot="sidebar-gap"
           className={cn(
             "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear",
             "group-data-[collapsible=offcanvas]:w-0",
             "group-data-[side=right]:rotate-180",
             variant === "floating" || variant === "inset"
               ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
               : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
           )}
         />
         <div
           data-slot="sidebar-container"
           data-side={side}
           className={cn(
             "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex",
             // Adjust the padding for floating and inset variants.
             variant === "floating" || variant === "inset"
               ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
               : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-e group-data-[side=right]:border-s",
             className
           )}
           {...props}
         >
           <div
             data-sidebar="sidebar"
             data-slot="sidebar-inner"
             className="flex size-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
           >
             {children}
           </div>
         </div>
       </div>
     )
   }

   function SidebarTrigger({
     className,
     onClick,
     label = "Toggle Sidebar",
     ...props
   }: React.ComponentProps<typeof Button> & { label?: string }) {
     const { toggleSidebar } = useSidebar()

     return (
       <Button
         data-sidebar="trigger"
         data-slot="sidebar-trigger"
         variant="ghost"
         size="icon-sm"
         className={cn(className)}
         onClick={(event) => {
           onClick?.(event)
           toggleSidebar()
         }}
         {...props}
       >
         <PanelLeftIcon className="rtl:rotate-180" />
         <span className="sr-only">{label}</span>
       </Button>
     )
   }

   function SidebarRail({ className, label = "Toggle Sidebar", ...props }: React.ComponentProps<"button"> & { label?: string }) {
     const { toggleSidebar } = useSidebar()

     return (
       <button
         data-sidebar="rail"
         data-slot="sidebar-rail"
         aria-label={label}
         tabIndex={-1}
         onClick={toggleSidebar}
         title={label}
         className={cn(
           "absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
           "in-data-[side=left]:cursor-w-resize rtl:in-data-[side=left]:cursor-e-resize in-data-[side=right]:cursor-e-resize rtl:in-data-[side=right]:cursor-w-resize",
           "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize rtl:[[data-side=left][data-state=collapsed]_&]:cursor-w-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize rtl:[[data-side=right][data-state=collapsed]_&]:cursor-e-resize",
           "group-data-[collapsible=offcanvas]:translate-x-0 rtl:group-data-[collapsible=offcanvas]:-translate-x-0 group-data-[collapsible=offcanvas]:after:start-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
           "[[data-side=left][data-collapsible=offcanvas]_&]:-end-2",
           "[[data-side=right][data-collapsible=offcanvas]_&]:-start-2",
           className
         )}
         {...props}
       />
     )
   }

   // ORVION: a div, not shadcn's <main>; each page renders its own <main> (one landmark per page).
   function SidebarInset({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-inset"
         className={cn(
           "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarInput({
     className,
     ...props
   }: React.ComponentProps<typeof Input>) {
     return (
       <Input
         data-slot="sidebar-input"
         data-sidebar="input"
         className={cn("h-8 w-full bg-background shadow-none", className)}
         {...props}
       />
     )
   }

   function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-header"
         data-sidebar="header"
         className={cn("flex flex-col gap-2 p-2", className)}
         {...props}
       />
     )
   }

   function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-footer"
         data-sidebar="footer"
         className={cn("flex flex-col gap-2 p-2", className)}
         {...props}
       />
     )
   }

   function SidebarSeparator({
     className,
     ...props
   }: React.ComponentProps<typeof Separator>) {
     return (
       <Separator
         data-slot="sidebar-separator"
         data-sidebar="separator"
         className={cn("mx-2 w-auto bg-sidebar-border", className)}
         {...props}
       />
     )
   }

   function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-content"
         data-sidebar="content"
         className={cn(
           "no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-group"
         data-sidebar="group"
         className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
         {...props}
       />
     )
   }

   function SidebarGroupLabel({
     className,
     asChild = false,
     ...props
   }: React.ComponentProps<"div"> & { asChild?: boolean }) {
     const Comp = asChild ? Slot.Root : "div"

     return (
       <Comp
         data-slot="sidebar-group-label"
         data-sidebar="group-label"
         className={cn(
           "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-muted-foreground ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarGroupAction({
     className,
     asChild = false,
     ...props
   }: React.ComponentProps<"button"> & { asChild?: boolean }) {
     const Comp = asChild ? Slot.Root : "button"

     return (
       <Comp
         data-slot="sidebar-group-action"
         data-sidebar="group-action"
         className={cn(
           "absolute top-3.5 end-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarGroupContent({
     className,
     ...props
   }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-group-content"
         data-sidebar="group-content"
         className={cn("w-full text-sm", className)}
         {...props}
       />
     )
   }

   function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
     return (
       <ul
         data-slot="sidebar-menu"
         data-sidebar="menu"
         className={cn("flex w-full min-w-0 flex-col gap-0", className)}
         {...props}
       />
     )
   }

   function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
     return (
       <li
         data-slot="sidebar-menu-item"
         data-sidebar="menu-item"
         className={cn("group/menu-item relative", className)}
         {...props}
       />
     )
   }

   const sidebarMenuButtonVariants = cva(
     "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-start text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pe-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
     {
       variants: {
         variant: {
           default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
           outline:
             "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
         },
         size: {
           default: "h-8 text-sm",
           sm: "h-7 text-xs",
           lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
         },
       },
       defaultVariants: {
         variant: "default",
         size: "default",
       },
     }
   )

   function SidebarMenuButton({
     asChild = false,
     isActive = false,
     variant = "default",
     size = "default",
     tooltip,
     className,
     ...props
   }: React.ComponentProps<"button"> & {
     asChild?: boolean
     isActive?: boolean
     tooltip?: string | React.ComponentProps<typeof TooltipContent>
   } & VariantProps<typeof sidebarMenuButtonVariants>) {
     const Comp = asChild ? Slot.Root : "button"
     const { isMobile, state } = useSidebar()

     const button = (
       <Comp
         data-slot="sidebar-menu-button"
         data-sidebar="menu-button"
         data-size={size}
         data-active={isActive}
         className={cn(sidebarMenuButtonVariants({ variant, size }), className)}
         {...props}
       />
     )

     if (!tooltip) {
       return button
     }

     if (typeof tooltip === "string") {
       tooltip = {
         children: tooltip,
       }
     }

     return (
       <Tooltip>
         <TooltipTrigger asChild>{button}</TooltipTrigger>
         <TooltipContent
           side="right"
           align="center"
           hidden={state !== "collapsed" || isMobile}
           {...tooltip}
         />
       </Tooltip>
     )
   }

   function SidebarMenuAction({
     className,
     asChild = false,
     showOnHover = false,
     ...props
   }: React.ComponentProps<"button"> & {
     asChild?: boolean
     showOnHover?: boolean
   }) {
     const Comp = asChild ? Slot.Root : "button"

     return (
       <Comp
         data-slot="sidebar-menu-action"
         data-sidebar="menu-action"
         className={cn(
           "absolute top-1.5 end-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
           showOnHover &&
             "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarMenuBadge({
     className,
     ...props
   }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="sidebar-menu-badge"
         data-sidebar="menu-badge"
         className={cn(
           "pointer-events-none absolute end-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarMenuSkeleton({
     className,
     showIcon = false,
     ...props
   }: React.ComponentProps<"div"> & {
     showIcon?: boolean
   }) {
     // Random width between 50 to 90%.
     const [width] = React.useState(() => {
       return `${Math.floor(Math.random() * 40) + 50}%`
     })

     return (
       <div
         data-slot="sidebar-menu-skeleton"
         data-sidebar="menu-skeleton"
         className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
         {...props}
       >
         {showIcon && (
           <Skeleton
             className="size-4 rounded-md"
             data-sidebar="menu-skeleton-icon"
           />
         )}
         <Skeleton
           className="h-4 max-w-(--skeleton-width) flex-1"
           data-sidebar="menu-skeleton-text"
           style={
             {
               "--skeleton-width": width,
             } as React.CSSProperties
           }
         />
       </div>
     )
   }

   function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
     return (
       <ul
         data-slot="sidebar-menu-sub"
         data-sidebar="menu-sub"
         className={cn(
           "mx-3.5 flex min-w-0 translate-x-px rtl:-translate-x-px flex-col gap-1 border-s border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
           className
         )}
         {...props}
       />
     )
   }

   function SidebarMenuSubItem({
     className,
     ...props
   }: React.ComponentProps<"li">) {
     return (
       <li
         data-slot="sidebar-menu-sub-item"
         data-sidebar="menu-sub-item"
         className={cn("group/menu-sub-item relative", className)}
         {...props}
       />
     )
   }

   function SidebarMenuSubButton({
     asChild = false,
     size = "md",
     isActive = false,
     className,
     ...props
   }: React.ComponentProps<"a"> & {
     asChild?: boolean
     size?: "sm" | "md"
     isActive?: boolean
   }) {
     const Comp = asChild ? Slot.Root : "a"

     return (
       <Comp
         data-slot="sidebar-menu-sub-button"
         data-sidebar="menu-sub-button"
         data-size={size}
         data-active={isActive}
         className={cn(
           "flex h-7 min-w-0 -translate-x-px rtl:translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
           className
         )}
         {...props}
       />
     )
   }

   export {
     Sidebar,
     SidebarContent,
     SidebarFooter,
     SidebarGroup,
     SidebarGroupAction,
     SidebarGroupContent,
     SidebarGroupLabel,
     SidebarHeader,
     SidebarInput,
     SidebarInset,
     SidebarMenu,
     SidebarMenuAction,
     SidebarMenuBadge,
     SidebarMenuButton,
     SidebarMenuItem,
     SidebarMenuSkeleton,
     SidebarMenuSub,
     SidebarMenuSubButton,
     SidebarMenuSubItem,
     SidebarProvider,
     SidebarRail,
     SidebarSeparator,
     SidebarTrigger,
     useSidebar,
   }
   ```

   The resulting file's Git blob is e21e2adc800fc0b13bf452945181897cfbb51540.

13. Check whether `apps/web/src/components/ui/skeleton.tsx` contains `import { cn } from "cn"`; if so record Already Applied when its Git blob is b7f61b3aa51edcfcce89bb38fb161fc251cf983c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/ui/skeleton.tsx), and change nothing else:

   ```text
   import { cn } from "cn"

   function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="skeleton"
         className={cn("animate-pulse rounded-md bg-muted", className)}
         {...props}
       />
     )
   }

   export { Skeleton }
   ```

   The resulting file's Git blob is b7f61b3aa51edcfcce89bb38fb161fc251cf983c.

14. Check whether `apps/web/src/components/ui/tooltip.tsx` contains `import * as React from "react"`; if so record Already Applied when its Git blob is 90f8d27136ec4492c9f0e22407ecde9962bb2b50, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/ui/tooltip.tsx), and change nothing else:

   ```text
   "use client"

   import * as React from "react"
   import { cn } from "cn"
   import { Tooltip as TooltipPrimitive } from "radix-ui"

   function TooltipProvider({
     delayDuration = 0,
     ...props
   }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
     return (
       <TooltipPrimitive.Provider
         data-slot="tooltip-provider"
         delayDuration={delayDuration}
         {...props}
       />
     )
   }

   function Tooltip({
     ...props
   }: React.ComponentProps<typeof TooltipPrimitive.Root>) {
     return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
   }

   function TooltipTrigger({
     ...props
   }: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
     return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
   }

   function TooltipContent({
     className,
     sideOffset = 0,
     children,
     ...props
   }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
     return (
       <TooltipPrimitive.Portal>
         <TooltipPrimitive.Content
           data-slot="tooltip-content"
           sideOffset={sideOffset}
           className={cn(
             "z-50 inline-flex w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pe-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
             className
           )}
           {...props}
         >
           {children}
           <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground" />
         </TooltipPrimitive.Content>
       </TooltipPrimitive.Portal>
     )
   }

   export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
   ```

   The resulting file's Git blob is 90f8d27136ec4492c9f0e22407ecde9962bb2b50.

15. Check whether `apps/web/src/components/app/appearance-choice.tsx` contains `* Light, dark or the device's own choice, stored by next-themes in this browser. The stored choice i`; if so record Already Applied when its Git blob is 64b5f5ed57e127de54f5848e9a8bce7586dbcdfd, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/app/appearance-choice.tsx), and change nothing else:

   ```text
   "use client";

   import { Monitor, Moon, Sun } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { useTheme } from "next-themes";
   import { useSyncExternalStore } from "react";
   import { Button } from "@/components/ui/button";

   const THEMES = [
     { value: "light", icon: Sun },
     { value: "dark", icon: Moon },
     { value: "system", icon: Monitor },
   ] as const;

   const subscribe = () => () => {};

   /**
    * Light, dark or the device's own choice, stored by next-themes in this browser. The stored choice is unknown on the
    * server, so no button is marked pressed until the page has hydrated.
    */
   export function AppearanceChoice() {
     const t = useTranslations("Appearance");
     const { theme, setTheme } = useTheme();
     const hydrated = useSyncExternalStore(
       subscribe,
       () => true,
       () => false,
     );
     return (
       <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
         {THEMES.map(({ value, icon: Icon }) => {
           const pressed = hydrated && theme === value;
           return (
             <Button
               key={value}
               type="button"
               size="sm"
               variant={pressed ? "default" : "outline"}
               aria-pressed={pressed}
               data-testid={`appearance-${value}`}
               onClick={() => setTheme(value)}
             >
               <Icon aria-hidden />
               {t(value)}
             </Button>
           );
         })}
       </div>
     );
   }
   ```

   The resulting file's Git blob is 64b5f5ed57e127de54f5848e9a8bce7586dbcdfd.

16. Check whether `apps/web/src/components/app/kpi-cards.tsx` contains `* The workspace's four figures as stat cards. Every figure is what the signed-in user's RLS lets the`; if so record Already Applied when its Git blob is 4a7ec5d9709366323f9e400a03a2942580afb9f7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/app/kpi-cards.tsx), and change nothing else:

   ```text
   import { Banknote, Inbox, Trophy, Wallet, type LucideIcon } from "lucide-react";
   import { type Formatter, type Labels, money } from "@/components/crm/display";
   import { Card, CardContent } from "@/components/ui/card";
   import type { WorkspaceKpis } from "@/lib/crm";

   type Figure = { id: string; icon: LucideIcon; label: string; value: string; hint: string };

   /**
    * The workspace's four figures as stat cards. Every figure is what the signed-in user's RLS lets the reporting views
    * count; the cards only format it (amounts in their own currency, never converted or mixed).
    */
   export function KpiCards({ kpis, t, format }: { kpis: WorkspaceKpis; t: Labels; format: Formatter }) {
     const sales = kpis.sales.length === 0 ? [money(format, 0, kpis.currency)] : kpis.sales.map((s) => money(format, s.amount, s.code || null));
     const figures: Figure[] = [
       { id: "open-leads", icon: Inbox, label: t("openLeads"), value: format.number(kpis.openLeads), hint: t("mine", { count: format.number(kpis.mine) }) },
       { id: "pipeline", icon: Wallet, label: t("pipeline"), value: money(format, kpis.pipeline, kpis.currency) ?? "", hint: t("pipelineHint") },
       {
         id: "win-rate",
         icon: Trophy,
         label: t("winRate"),
         value: kpis.closed === 0 ? "—" : format.number(kpis.won / kpis.closed, { style: "percent", maximumFractionDigits: 0 }),
         hint: kpis.closed === 0 ? t("noClosed") : t("winRateHint", { won: format.number(kpis.won), closed: format.number(kpis.closed) }),
       },
       { id: "my-sales", icon: Banknote, label: t("mySales"), value: sales.join(" · "), hint: t("mySalesHint", { count: kpis.salesCount }) },
     ];
     return (
       <section aria-labelledby="kpi-heading" className="flex flex-col gap-3">
         <h2 id="kpi-heading" className="text-base font-medium">
           {t("heading")}
         </h2>
         <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-testid="kpis">
           {figures.map(({ id, icon: Icon, label, value, hint }) => (
             <li key={id} data-kpi={id}>
               <Card className="h-full">
                 <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
                   <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                     <Icon className="size-4" />
                   </span>
                   <div className="flex min-w-0 flex-col gap-0.5">
                     <p className="text-sm text-muted-foreground">{label}</p>
                     <p className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl" data-testid={`kpi-${id}`}>
                       {value}
                     </p>
                     <p className="text-xs text-muted-foreground">{hint}</p>
                   </div>
                 </CardContent>
               </Card>
             </li>
           ))}
         </ul>
       </section>
     );
   }
   ```

   The resulting file's Git blob is 4a7ec5d9709366323f9e400a03a2942580afb9f7.

17. Check whether `apps/web/src/components/app/locale-switch.tsx` contains `/** Each language named in itself, so a reader of the other language still finds the way back. */`; if so record Already Applied when its Git blob is ca82a213dc3f38737d27cbd0e086e727ed49ac9e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/app/locale-switch.tsx), and change nothing else:

   ```text
   "use client";

   import { Languages } from "lucide-react";
   import { useLocale } from "next-intl";
   import { Suspense } from "react";
   import { buttonVariants } from "@/components/ui/button";
   import { Link, usePathname } from "@/i18n/navigation";
   import { useSearchParams } from "next/navigation";
   import { cn } from "cn";

   /** Each language named in itself, so a reader of the other language still finds the way back. */
   const NAMES: Record<string, string> = { ar: "العربية", en: "English" };

   /**
    * One click to the other language on the same page, keeping the path and the query. The visible name is the
    * accessible name (WCAG 2.5.3), marked with its own lang. The path and query exist only at request time below a
    * dynamic route, so the link prerenders inert and the live one streams in (Cache Components).
    */
   export function LocaleSwitch({ className }: { className?: string }) {
     const locale = useLocale();
     const target = locale === "ar" ? "en" : "ar";
     return (
       <Suspense
         fallback={
           <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-60", className)} aria-hidden>
             <Languages aria-hidden />
             <span lang={target}>{NAMES[target]}</span>
           </span>
         }
       >
         <LiveSwitch target={target} className={className} />
       </Suspense>
     );
   }

   function LiveSwitch({ target, className }: { target: string; className?: string }) {
     const pathname = usePathname();
     const query = useSearchParams().toString();
     return (
       <Link
         href={query ? `${pathname}?${query}` : pathname}
         locale={target}
         hrefLang={target}
         data-testid="locale-switch"
         className={cn(buttonVariants({ variant: "outline", size: "sm" }), className)}
       >
         <Languages aria-hidden />
         <span lang={target}>{NAMES[target]}</span>
       </Link>
     );
   }
   ```

   The resulting file's Git blob is ca82a213dc3f38737d27cbd0e086e727ed49ac9e.

18. Check whether `apps/web/src/components/app/nav-links.tsx` contains `/** module: the capability group a section needs; the server passes the user's modules (effective pe`; if so record Already Applied when its Git blob is b41cf3a76bfd87a518540f8f58b69850bdaea9ff, and otherwise stop and report. Otherwise make exactly these 9 edits (the FE-4 file apps/web/src/components/app/nav-links.tsx), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useTranslations } from "next-intl";
   import { Suspense } from "react";
   ```
   with
   ```text
   import { Inbox, LayoutDashboard, ListTodo, Megaphone, Settings, Users, type LucideIcon } from "lucide-react";
   import { useLocale, useTranslations } from "next-intl";
   import { type ReactNode, Suspense } from "react";
   import {
     Sidebar,
     SidebarContent,
     SidebarGroup,
     SidebarGroupContent,
     SidebarGroupLabel,
     SidebarHeader,
     SidebarMenu,
     SidebarMenuBadge,
     SidebarMenuButton,
     SidebarMenuItem,
     SidebarRail,
     SidebarTrigger,
   } from "@/components/ui/sidebar";
   ```

   b) replace the lines
   ```text
   const ITEMS = [
     { href: "/app", key: "workspace", exact: true },
     { href: "/app/customers", key: "customers", exact: false },
     { href: "/app/leads", key: "leads", exact: false },
   ] as const;
   ```
   with
   ```text
   type Item = { href: string; key: "workspace" | "customers" | "leads" | "tasks" | "marketing" | "settings"; icon: LucideIcon; exact: boolean; module: string | null };

   /** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
   const OVERVIEW: readonly Item[] = [{ href: "/app", key: "workspace", icon: LayoutDashboard, exact: true, module: null }];
   const CRM: readonly Item[] = [
     { href: "/app/customers", key: "customers", icon: Users, exact: false, module: "CRM" },
     { href: "/app/leads", key: "leads", icon: Inbox, exact: false, module: "CRM" },
     { href: "/app/tasks", key: "tasks", icon: ListTodo, exact: false, module: "CRM" },
   ];
   const MARKETING: readonly Item[] = [{ href: "/app/marketing", key: "marketing", icon: Megaphone, exact: false, module: "Marketing" }];
   const SETTINGS: Item = { href: "/app/settings", key: "settings", icon: Settings, exact: false, module: null };

   /** taskCount: the caller's own open tasks, shown on the Tasks entry; null or 0 shows nothing. */
   type Props = { modules: readonly string[]; taskCount?: number | null };
   type Current = { pathname: string | null };

   const allowed = (items: readonly Item[], modules: readonly string[]) => items.filter((i) => i.module === null || modules.includes(i.module));
   const isCurrent = (pathname: string | null, { href, exact }: Item) =>
     pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
   ```

   c) replace the lines
   ```text
    * The app sections; the current one is marked with aria-current so it is announced, not only coloured. Below a route
    * with an unknown dynamic param (a customer or lead id) the pathname exists only at request time, so the same links
    * prerender unmarked and the marked ones stream in (Next.js usePathname, Cache Components).
   ```
   with
   ```text
    * The sections the user's permissions open (a section without its module is not shown; the database still enforces
    * it), marked with aria-current so the current one is announced, not only coloured. Below a route with an unknown
    * dynamic param the pathname exists only at request time, so the links prerender unmarked and the marked ones stream
    * in (Next.js usePathname, Cache Components).
   ```

   d) replace the lines
   ```text
   export function NavLinks() {
     return (
       <Suspense fallback={<NavList pathname={null} />}>
         <CurrentNavList />
       </Suspense>
     );
   ```
   with
   ```text
   function withPathname(View: (props: Props & Current) => ReactNode) {
     function Live(props: Props) {
       return <View {...props} pathname={usePathname()} />;
     }
     return function Nav(props: Props) {
       return (
         <Suspense fallback={<View {...props} pathname={null} />}>
           <Live {...props} />
         </Suspense>
       );
     };
   ```

   e) replace the lines
   ```text
   function CurrentNavList() {
     return <NavList pathname={usePathname()} />;
   }
   ```
   with
   ```text
   /** Desktop and tablet: the collapsible side menu (icons only when collapsed), on the reading side of the locale. */
   export const AppSidebar = withPathname(function AppSidebar({ modules, taskCount, pathname }) {
     const t = useTranslations("Nav");
     const s = useTranslations("Shell");
     const side = useLocale() === "ar" ? "right" : "left";
     const crm = allowed(CRM, modules);
     const marketing = allowed(MARKETING, modules);
     const link = (item: Item) => {
       const current = isCurrent(pathname, item);
       const count = item.key === "tasks" && taskCount ? taskCount : 0;
       return (
         <SidebarMenuItem key={item.href}>
           <SidebarMenuButton asChild isActive={current} tooltip={t(item.key)}>
             <Link href={item.href} aria-current={current ? "page" : undefined}>
               <item.icon aria-hidden />
               <span>{t(item.key)}</span>
               {count ? <span className="sr-only">{t("openTasks", { count })}</span> : null}
             </Link>
           </SidebarMenuButton>
           {count ? (
             <SidebarMenuBadge aria-hidden data-testid="task-badge">
               {count}
             </SidebarMenuBadge>
           ) : null}
         </SidebarMenuItem>
       );
     };
     return (
       <Sidebar side={side} collapsible="icon">
         <SidebarHeader>
           <div className="flex items-center gap-2 px-1 py-1.5">
             <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
               O
             </span>
             <div className="grid min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
               <span className="truncate text-sm font-semibold">{s("brand")}</span>
               <span className="truncate text-xs text-muted-foreground">{s("product")}</span>
             </div>
           </div>
         </SidebarHeader>
         <SidebarContent>
           <nav aria-label={t("label")} className="contents">
             <SidebarGroup>
               <SidebarGroupLabel>{s("groupOverview")}</SidebarGroupLabel>
               <SidebarGroupContent>
                 <SidebarMenu>{OVERVIEW.map(link)}</SidebarMenu>
               </SidebarGroupContent>
             </SidebarGroup>
             {crm.length > 0 ? (
               <SidebarGroup>
                 <SidebarGroupLabel>{s("groupCrm")}</SidebarGroupLabel>
                 <SidebarGroupContent>
                   <SidebarMenu>{crm.map(link)}</SidebarMenu>
                 </SidebarGroupContent>
               </SidebarGroup>
             ) : null}
             {marketing.length > 0 ? (
               <SidebarGroup>
                 <SidebarGroupLabel>{s("groupMarketing")}</SidebarGroupLabel>
                 <SidebarGroupContent>
                   <SidebarMenu>{marketing.map(link)}</SidebarMenu>
                 </SidebarGroupContent>
               </SidebarGroup>
             ) : null}
             <SidebarGroup className="mt-auto">
               <SidebarGroupContent>
                 <SidebarMenu>{link(SETTINGS)}</SidebarMenu>
               </SidebarGroupContent>
             </SidebarGroup>
           </nav>
         </SidebarContent>
         <SidebarRail label={s("toggleSidebar")} />
       </Sidebar>
     );
   });
   ```

   f) replace the line
   ```text
   function NavList({ pathname }: { pathname: string | null }) {
   ```
   with
   ```text
   /** Phones: a bottom tab bar with every section in thumb reach, in place of the side menu. */
   export const MobileNav = withPathname(function MobileNav({ modules, taskCount, pathname }) {
   ```

   g) immediately after the lines
   ```text
   export const MobileNav = withPathname(function MobileNav({ modules, taskCount, pathname }) {
     const t = useTranslations("Nav");
   ```
   insert
   ```text
     const items = [...OVERVIEW, ...allowed(CRM, modules), ...allowed(MARKETING, modules), SETTINGS];
   ```

   h) replace the lines
   ```text
       <nav aria-label={t("label")} className="-mb-px flex gap-1 overflow-x-auto">
         {ITEMS.map(({ href, key, exact }) => {
           const current = pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
           return (
             <Link
               key={href}
               href={href}
               aria-current={current ? "page" : undefined}
               className={cn(
                 "shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                 current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
               )}
             >
               {t(key)}
             </Link>
           );
         })}
   ```
   with
   ```text
       <nav
         aria-label={t("label")}
         className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
       >
         <ul className="mx-auto flex max-w-md">
           {items.map((item) => {
             const current = isCurrent(pathname, item);
             const count = item.key === "tasks" && taskCount ? taskCount : 0;
             return (
               <li key={item.href} className="flex-1">
                 <Link
                   href={item.href}
                   aria-current={current ? "page" : undefined}
                   className={cn(
                     "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                     current ? "text-primary" : "text-muted-foreground hover:text-foreground",
                   )}
                 >
                   <span className="relative">
                     <item.icon aria-hidden className="size-5" />
                     {count ? (
                       <span aria-hidden className="absolute -top-1.5 -end-2.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-primary-foreground tabular-nums">
                         {count > 99 ? "99+" : count}
                       </span>
                     ) : null}
                   </span>
                   <span>{t(item.key)}</span>
                   {count ? <span className="sr-only">{t("openTasks", { count })}</span> : null}
                 </Link>
               </li>
             );
           })}
         </ul>
   ```

   i) immediately after the lines
   ```text
       </nav>
     );
   ```
   insert
   ```text
   });

   /** The side menu's show and hide button for the top bar, with its name in the reader's language. */
   export function MenuTrigger({ className }: { className?: string }) {
     return <SidebarTrigger label={useTranslations("Shell")("toggleSidebar")} className={className} />;
   ```

   The resulting file's Git blob is b41cf3a76bfd87a518540f8f58b69850bdaea9ff.

19. Check whether `apps/web/src/components/app/theme-provider.tsx` contains `* before the first paint, so a reload never flashes the other theme (next-themes).`; if so record Already Applied when its Git blob is 8a0a274cc52f8263157c241fa342004ff70bbb02, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/app/theme-provider.tsx), and change nothing else:

   ```text
   "use client";

   import { ThemeProvider as NextThemesProvider } from "next-themes";

   /**
    * Light, dark or the system's choice, kept in the browser (localStorage) and applied as the `dark` class on <html>
    * before the first paint, so a reload never flashes the other theme (next-themes).
    */
   export function ThemeProvider({ children }: { children: React.ReactNode }) {
     return (
       <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
         {children}
       </NextThemesProvider>
     );
   }
   ```

   The resulting file's Git blob is 8a0a274cc52f8263157c241fa342004ff70bbb02.

20. Check whether `apps/web/src/components/app/theme-toggle.tsx` contains `* the label is fixed, so the server and the first client render agree (no hydration mismatch, no fla`; if so record Already Applied when its Git blob is b7955f8a38502a6bdabb396b02a64da4df9e0ded, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/app/theme-toggle.tsx), and change nothing else:

   ```text
   "use client";

   import { Moon, Sun } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { useTheme } from "next-themes";
   import { Button } from "@/components/ui/button";
   import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

   /**
    * One click between light and dark. Which icon shows is decided by the `dark` class next-themes sets before paint, and
    * the label is fixed, so the server and the first client render agree (no hydration mismatch, no flash).
    */
   export function ThemeToggle() {
     const { resolvedTheme, setTheme } = useTheme();
     const label = useTranslations("Shell")("theme");
     return (
       <Tooltip>
         <TooltipTrigger asChild>
           <Button
             type="button"
             variant="ghost"
             size="icon"
             aria-label={label}
             data-testid="theme-toggle"
             onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
           >
             <Sun aria-hidden className="dark:hidden" />
             <Moon aria-hidden className="hidden dark:block" />
           </Button>
         </TooltipTrigger>
         <TooltipContent>{label}</TooltipContent>
       </Tooltip>
     );
   }
   ```

   The resulting file's Git blob is b7955f8a38502a6bdabb396b02a64da4df9e0ded.

21. Check whether `apps/web/src/components/auth/auth-shell.tsx` contains `/** The centred card every authentication step uses, with the language switch at the top of the page`; if so record Already Applied when its Git blob is 08d7514be0b3ce6f6eec385406fe1d1cd0003228, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-4 file apps/web/src/components/auth/auth-shell.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import type { ReactNode } from "react";
   ```
   insert
   ```text
   import { LocaleSwitch } from "@/components/app/locale-switch";
   ```

   b) replace the line
   ```text
   /** The centred card every authentication step uses. */
   ```
   with
   ```text
   /** The centred card every authentication step uses, with the language switch at the top of the page. */
   ```

   c) replace the line
   ```text
       <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
   ```
   with
   ```text
       <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-muted/40 p-4">
         <div className="flex w-full max-w-sm justify-end">
           <LocaleSwitch />
         </div>
   ```

   The resulting file's Git blob is 08d7514be0b3ce6f6eec385406fe1d1cd0003228.

22. Check whether `apps/web/src/components/crm/busy.tsx` contains `* A page part still loading: a quiet block on screen, announced by name to screen readers (Web Inter`; if so record Already Applied when its Git blob is 93002279fc881a2325b758f5d67d082ed66df80f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/crm/busy.tsx), and change nothing else:

   ```text
   "use client";

   import { useTranslations } from "next-intl";
   import { cn } from "cn";

   /**
    * A page part still loading: a quiet block on screen, announced by name to screen readers (Web Interface Guidelines:
    * loading states say so). A client part, so it reads the messages the locale layout already sends and needs no locale
    * of its own in a Suspense fallback.
    */
   export function Busy({ className = "h-40 rounded-lg border bg-background" }: { className?: string }) {
     const t = useTranslations("App");
     return (
       <div role="status" aria-busy="true" className={cn(className)}>
         <span className="sr-only">{t("loadingPage")}</span>
       </div>
     );
   }
   ```

   The resulting file's Git blob is 93002279fc881a2325b758f5d67d082ed66df80f.

23. Check whether `apps/web/src/components/crm/task-list.tsx` contains `* Tasks as cards: what, when, whose and for which record, with the moves and the hand-over the calle`; if so record Already Applied when its Git blob is dc22ea6a38ca2ff519c97da4ebb35e66dab5a5a7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/components/crm/task-list.tsx), and change nothing else:

   ```text
   import { CalendarClock, UserRound } from "lucide-react";
   import { codeLabel, Empty, type Formatter, type Labels, PriorityBadge, Section, When } from "@/components/crm/display";
   import { TaskForm, TaskHandOver, TaskMoves } from "@/components/crm/write-forms";
   import { Badge } from "@/components/ui/badge";
   import { Link } from "@/i18n/navigation";
   import { getTaskOptions, getTasksFor, type TaskOptions, type TaskRow } from "@/lib/crm";
   import { OPEN_TASK_STATUSES, type TaskRelated } from "@/lib/crm-params";

   const OPEN: readonly string[] = OPEN_TASK_STATUSES;

   function TaskStatusBadge({ t, code }: { t: Labels; code: string }) {
     const variant = code === "overdue" ? "destructive" : code === "completed" ? "default" : OPEN.includes(code) ? "secondary" : "outline";
     return (
       <Badge variant={variant} data-status={code}>
         {codeLabel(t, "taskStatus", code)}
       </Badge>
     );
   }

   /**
    * Tasks as cards: what, when, whose and for which record, with the moves and the hand-over the caller's permissions
    * allow. The database still decides each write; the controls only mirror the permission keys.
    */
   export function TaskList({ t, format, rows, names, back, options }: { t: Labels; format: Formatter; rows: TaskRow[]; names?: Map<string, string>; back: string; options: Pick<TaskOptions, "mayMove" | "mayAssign" | "assignees"> }) {
     return (
       <ul className="flex flex-col gap-2">
         {rows.map((task) => {
           const open = OPEN.includes(task.task_status_code);
           const linked = names && task.related_entity_type && task.related_entity_id ? { type: task.related_entity_type, id: task.related_entity_id, name: names.get(task.related_entity_id) } : null;
           return (
             <li key={task.id} data-testid="task-row" data-status={task.task_status_code} className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:p-4">
               <div className="flex flex-wrap items-start justify-between gap-2">
                 <div className="flex min-w-0 flex-col gap-1">
                   <p className={open ? "font-medium break-words" : "font-medium break-words text-muted-foreground line-through"}>{task.title}</p>
                   {task.description ? <p className="text-sm whitespace-pre-line text-muted-foreground">{task.description}</p> : null}
                 </div>
                 <div className="flex flex-wrap gap-1.5">
                   <Badge variant="outline">{codeLabel(t, "taskType", task.task_type_code)}</Badge>
                   <TaskStatusBadge t={t} code={task.task_status_code} />
                   <PriorityBadge t={t} code={task.priority_code} />
                 </div>
               </div>
               <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                 <div className="flex items-center gap-1.5">
                   <dt>
                     <CalendarClock aria-hidden className="size-4" />
                     <span className="sr-only">{open ? t("tasks.due") : t("tasks.finishedAt")}</span>
                   </dt>
                   <dd>{open ? <When value={task.due_at} format={format} fallback={t("tasks.group.none")} /> : <When value={task.completed_at ?? task.updated_at} format={format} />}</dd>
                 </div>
                 <div className="flex items-center gap-1.5">
                   <dt>
                     <UserRound aria-hidden className="size-4" />
                     <span className="sr-only">{t("tasks.owner")}</span>
                   </dt>
                   <dd>{task.owner?.full_name ?? t("unassigned")}</dd>
                 </div>
                 {linked ? (
                   <div className="flex items-center gap-1.5">
                     <dt>{t("tasks.linkedTo")}</dt>
                     <dd>
                       {linked.name ? (
                         <Link href={linked.type === "lead" ? `/app/leads/${linked.id}` : `/app/customers/${linked.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                           {linked.name}
                         </Link>
                       ) : (
                         t("tasks.hidden")
                       )}
                     </dd>
                   </div>
                 ) : null}
               </dl>
               {open && (options.mayMove || options.mayAssign) ? (
                 <div className="flex flex-col gap-2 border-t pt-3">
                   {options.mayMove ? <TaskMoves taskId={task.id} from={task.task_status_code} back={back} /> : null}
                   {options.mayAssign && task.owner_user_id ? <TaskHandOver taskId={task.id} current={task.owner_user_id} back={back} assignees={options.assignees} /> : null}
                 </div>
               ) : null}
             </li>
           );
         })}
       </ul>
     );
   }

   /**
    * A record's tasks (a lead's or a customer's) with the form for a new one linked to it. Read after the page's own
    * dynamic reads, so `since` is this render's moment and each return after a write opens a new replay window.
    */
   export async function RecordTasks({ t, format, type, id }: { t: Labels; format: Formatter; type: TaskRelated; id: string }) {
     const [rows, options] = await Promise.all([getTasksFor(type, id), getTaskOptions()]);
     const since = new Date().toISOString();
     const back = type === "lead" ? `/app/leads/${id}` : `/app/customers/${id}`;
     return (
       <Section id="tasks" title={t("tasks.title")}>
         {rows.length ? <TaskList t={t} format={format} rows={rows} back={back} options={options} /> : <Empty>{t("tasks.none")}</Empty>}
         {options.mayCreate ? <TaskForm key={since} since={since} back={back} options={options} related={{ type, id }} /> : null}
       </Section>
     );
   }
   ```

   The resulting file's Git blob is dc22ea6a38ca2ff519c97da4ebb35e66dab5a5a7.

24. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `* and the caller's number is required, so the call can be followed up and later marked by quality fo`; if so record Already Applied when its Git blob is f3fef089645f5b2be9065902e149ad506cafdd24, and otherwise stop and report. Otherwise make exactly these 14 edits (the FE-4 file apps/web/src/components/crm/write-forms.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { claimMembership, createLead, recordInteraction } from "@/app/actions/crm";
   ```
   with
   ```text
   import {
     addContactMethod,
     addCustomerNote,
     advanceCampaign,
     advanceTask,
     assignLead,
     assignTask,
     claimMembership,
     convertLead,
     createCampaign,
     createCustomer,
     createLead,
     createTask,
     distributeLeads,
     mergeCustomer,
     moveLead,
     recordConsent,
     recordConversion,
     recordInteraction,
   } from "@/app/actions/crm";
   ```

   b) replace the line
   ```text
   import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
   ```
   with
   ```text
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   ```

   c) immediately after the line
   ```text
   import { Textarea } from "@/components/ui/textarea";
   ```
   insert
   ```text
   import { Link } from "@/i18n/navigation";
   import { CAMPAIGN_MOVES, TASK_MOVES } from "@/lib/crm-params";
   ```

   d) replace the line
   ```text
   function WriteAlert({ error }: { error: string | undefined }) {
   ```
   with
   ```text
   /** A refusal in the person's words; `message` replaces the general wording where a form knows better (a duplicate campaign). */
   function WriteAlert({ error, message }: { error: string | undefined; message?: string }) {
   ```

   e) replace the line
   ```text
         <AlertDescription data-error={error}>{t(`error.${error}`)}</AlertDescription>
   ```
   with
   ```text
         <AlertDescription data-error={error}>{message ?? t(`error.${error}`)}</AlertDescription>
   ```

   f) replace the line
   ```text
   export function LeadForm({ idempotencyKey, options, customer }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null }) {
   ```
   with
   ```text
   /**
    * A new lead. With `call` it is a logged phone call (the Marketing "Log a call" link): the source starts at the ad call
    * and the caller's number is required, so the call can be followed up and later marked by quality for Google Ads.
    */
   export function LeadForm({ idempotencyKey, options, customer, call }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null; call?: boolean }) {
   ```

   g) immediately after the lines
   ```text
   export function LeadForm({ idempotencyKey, options, customer, call }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null; call?: boolean }) {
     const t = useTranslations("Crm");
   ```
   insert
   ```text
     const m = useTranslations("Marketing");
   ```

   h) immediately after the lines
   ```text
     const [state, action, pending] = useActionState(createLead, undefined);
     const v = state?.values;
   ```
   insert
   ```text
     const firstSource = (call ? ["google_ads_call", "direct_call"] : ["manual_entry"]).find((c) => options.leadSources.includes(c)) ?? "";
   ```

   i) immediately after the line
   ```text
         {customer ? <input type="hidden" name="customerId" value={customer.id} /> : null}
   ```
   insert
   ```text
         {call ? <input type="hidden" name="call" value="on" /> : null}
   ```

   j) immediately after the line
   ```text
           {customer ? <p className="text-sm">{t("write.forCustomer", { name: customer.full_name })}</p> : null}
   ```
   insert
   ```text
           {call ? <p className="text-sm text-muted-foreground">{m("callHint")}</p> : null}
   ```

   k) replace the line
   ```text
               <NativeSelect id="leadSource" name="leadSource" required defaultValue={v?.leadSource ?? (options.leadSources.includes("manual_entry") ? "manual_entry" : "")} className="w-full">
   ```
   with
   ```text
               <NativeSelect id="leadSource" name="leadSource" required defaultValue={v?.leadSource ?? firstSource} className="w-full">
   ```

   l) replace the line
   ```text
                 <Input id="customerPhone" name="customerPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.customerPhone} />
   ```
   with
   ```text
                 <Input id="customerPhone" name="customerPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" required={call} defaultValue={v?.customerPhone} />
   ```

   m) immediately after the lines
   ```text
             {pending ? t("write.pending") : t("write.logInteraction")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   ```
   insert
   ```text
   /**
    * The lead's moves. They carry no idempotency key (the database's functions take none); each form carries what the page
    * showed (the status, or the handler) instead, so the action can tell a replay of a move that went through from a page
    * that went stale, and never repeats a move on a lead that changed meanwhile.
    */
   export function MoveForm({ leadId, from, to }: { leadId: string; from: string; to: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
     const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
     return (
       <form action={action} aria-label={label} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="to" value={to} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" disabled={pending} className="w-fit">
           {pending ? t("write.pending") : label}
         </Button>
       </form>
     );
   }

   export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("work.close")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="closeTo">{t("work.closeAs")}</FieldLabel>
               <NativeSelect id="closeTo" name="to" required defaultValue={v?.to ?? (targets.length === 1 ? targets[0] : "")} className="w-full">
                 <NativeSelectOption value="" disabled>
                   {t("write.choose")}
                 </NativeSelectOption>
                 {targets.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "leadStatus", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
             <Field>
               <FieldLabel htmlFor="closureReason">{t("closureReasonLabel")}</FieldLabel>
               <NativeSelect id="closureReason" name="closureReason" required defaultValue={v?.closureReason ?? ""} className="w-full">
                 <NativeSelectOption value="" disabled>
                   {t("write.choose")}
                 </NativeSelectOption>
                 {reasons.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "closureReason", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
           </div>
           <Field>
             <FieldLabel htmlFor="closeNote">{t("work.note")}</FieldLabel>
             <Textarea id="closeNote" name="reason" maxLength={500} rows={2} defaultValue={v?.reason} />
           </Field>
           <Button type="submit" variant="destructive" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("work.close")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ConvertForm({ leadId, customer }: { leadId: string; customer: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(convertLead, undefined);
     return (
       <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
         <Button type="submit" disabled={pending} className="w-fit">
           {pending ? t("write.pending") : t("work.convert")}
         </Button>
       </form>
     );
   }

   type Assignee = { id: string; full_name: string; email: string | null };

   export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignLead, undefined);
     const v = state?.values;
     const label = current ? t("work.reassign") : t("work.assign");
     return (
       <form action={action} aria-label={label} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="current" value={current ?? ""} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="assignee">{t("work.handler")}</FieldLabel>
             <NativeSelect id="assignee" name="assignee" required defaultValue={v?.assignee ?? ""} className="w-full">
               <NativeSelectOption value="" disabled>
                 {t("write.choose")}
               </NativeSelectOption>
               {assignees
                 .filter((a) => a.id !== current)
                 .map((a) => (
                   // Names repeat across a tenant; the email tells two people with one name apart.
                   <NativeSelectOption key={a.id} value={a.id}>
                     {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                   </NativeSelectOption>
                 ))}
             </NativeSelect>
           </Field>
           <Field>
             {/* A reassignment takes a lead from someone, so it says why; the first assignment may. */}
             <FieldLabel htmlFor="assignNote">{current ? t("work.why") : t("work.note")}</FieldLabel>
             <Textarea id="assignNote" name="reason" maxLength={500} rows={2} required={!!current} defaultValue={v?.reason} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : label}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /**
    * The inbox's round-robin distribution: the new, unassigned leads on this page, each ticked by hand (none is ticked at
    * first, so a send never hands out a lead nobody looked at). The database picks each handler: the eligible person of
    * the lead's branch and department who was assigned least recently.
    */
   export function DistributeForm({ leads }: { leads: { id: string; title: string }[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(distributeLeads, undefined);
     return (
       <details className="rounded-lg border bg-muted/30 p-3" open={!!state?.error}>
         <summary className="cursor-pointer text-sm font-medium">{t("routing.title", { count: leads.length })}</summary>
         <form action={action} aria-label={t("routing.title", { count: leads.length })} className="mt-3 flex flex-col gap-3">
           <input type="hidden" name="locale" value={locale} />
           <WriteAlert error={state?.error} />
           <fieldset className="flex flex-col gap-2">
             <legend className="mb-2 text-sm text-muted-foreground">{t("routing.hint")}</legend>
             {leads.map((lead) => (
               <label key={lead.id} className="flex items-center gap-2 text-sm">
                 <input type="checkbox" name="leadId" value={lead.id} className="size-4 shrink-0 accent-primary" />
                 <span className="min-w-0 break-words">{lead.title}</span>
               </label>
             ))}
           </fieldset>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("routing.send")}
           </Button>
         </form>
       </details>
     );
   }

   type MergeCandidate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };

   /**
    * Merge this customer into another record of the same person. The source (this page) is archived and the target keeps
    * everything; it cannot be undone here, so the form needs a reason and a ticked confirmation, and the database checks
    * the permission (MERGE_CUSTOMER_IDENTITY), the tenant and that neither record was merged already.
    */
   export function MergeForm({ sourceId, name, candidates }: { sourceId: string; name: string; candidates: MergeCandidate[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(mergeCustomer, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("merge.title")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="sourceId" value={sourceId} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="targetId">{t("merge.target")}</FieldLabel>
             <NativeSelect id="targetId" name="targetId" required defaultValue={v?.targetId ?? ""} className="w-full">
               <NativeSelectOption value="" disabled>
                 {t("write.choose")}
               </NativeSelectOption>
               {candidates.map((c) => (
                 <NativeSelectOption key={c.customer_id} value={c.customer_id}>
                   {`${c.full_name} · ${c.matched_value}`}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
           </Field>
           <Field>
             <FieldLabel htmlFor="mergeReason">{t("work.why")}</FieldLabel>
             <Textarea id="mergeReason" name="reason" maxLength={500} rows={2} required defaultValue={v?.reason} />
           </Field>
           <Check id="confirm" label={t("merge.confirm", { name })} hint={t("merge.hint")} />
           <Button type="submit" variant="destructive" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("merge.send")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** A yes/no field: the browser's own checkbox, sent as "on" when ticked, which is what the parsers read. */
   function Check({ id, label, hint, defaultChecked }: { id: string; label: string; hint?: string; defaultChecked?: boolean }) {
     return (
       <Field orientation="horizontal">
         <input id={id} name={id} type="checkbox" defaultChecked={defaultChecked} className="size-4 shrink-0 accent-primary" aria-describedby={hint ? `${id}-hint` : undefined} />
         <div className="flex flex-col gap-1">
           <FieldLabel htmlFor={id}>{label}</FieldLabel>
           {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
         </div>
       </Field>
     );
   }

   function CodeSelect({ id, label, group, codes, value, required, empty }: { id: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
     const t = useTranslations("Crm");
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={id} required={required} defaultValue={value ?? ""} className="w-full">
           <NativeSelectOption value="" disabled={required}>
             {empty ?? t("write.choose")}
           </NativeSelectOption>
           {codes.map((c) => (
             <NativeSelectOption key={c} value={c}>
               {codeLabel(t, group, c)}
             </NativeSelectOption>
           ))}
         </NativeSelect>
       </Field>
     );
   }

   export type CustomerFormOptions = { customerTypes: string[]; preferredContacts: string[]; contactTypes: string[]; channels: string[] };

   /**
    * The customer forms carry no idempotency key (the database's functions take none). Each carries `since`, the moment its
    * page was rendered, instead: a resend finds the row this user already wrote since then and opens it rather than
    * writing a second.
    */
   export function CustomerForm({ since, options }: { since: string; options: CustomerFormOptions }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createCustomer, undefined);
     const v = state?.values;
     const duplicates = state?.duplicates ?? [];
     return (
       <form action={action} aria-label={t("write.newCustomer")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           {duplicates.length ? (
             <section aria-labelledby="duplicates-title" data-testid="duplicates" className="flex flex-col gap-2 rounded-lg border bg-background p-4 text-sm">
               <h2 id="duplicates-title" className="font-medium">
                 {t("write.duplicatesTitle")}
               </h2>
               <ul className="flex flex-col gap-1">
                 {duplicates.map((d) => (
                   <li key={d.customer_id} className="flex flex-wrap gap-x-2">
                     <Link href={`/app/customers/${d.customer_id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                       {d.full_name}
                     </Link>
                     <span className="text-muted-foreground">
                       {codeLabel(t, "write.signal", d.matched_signal_type)} · <bdi dir="ltr">{d.matched_value}</bdi>
                     </span>
                   </li>
                 ))}
               </ul>
               <Check id="allowDuplicate" label={t("write.createAnyway")} hint={t("write.createAnywayHint")} />
             </section>
           ) : null}
           <div className="grid gap-4 sm:grid-cols-3">
             <div className="sm:col-span-2">
               <Field>
                 <FieldLabel htmlFor="fullName">{t("name")}</FieldLabel>
                 <Input id="fullName" name="fullName" maxLength={200} required autoComplete="off" defaultValue={v?.fullName} />
               </Field>
             </div>
             <CodeSelect
               id="customerType"
               label={t("type")}
               group="customerType"
               codes={options.customerTypes}
               required
               value={v?.customerType ?? (options.customerTypes.includes("person") ? "person" : "")}
             />
           </div>
           <div className="grid gap-4 sm:grid-cols-3">
             <Field>
               <FieldLabel htmlFor="primaryPhone">{t("phone")}</FieldLabel>
               <Input id="primaryPhone" name="primaryPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.primaryPhone} />
             </Field>
             <Field>
               <FieldLabel htmlFor="whatsapp">{t("contactType.whatsapp")}</FieldLabel>
               <Input id="whatsapp" name="whatsapp" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.whatsapp} />
             </Field>
             <Field>
               <FieldLabel htmlFor="primaryEmail">{t("email")}</FieldLabel>
               <Input id="primaryEmail" name="primaryEmail" type="email" maxLength={254} dir="ltr" autoComplete="off" defaultValue={v?.primaryEmail} />
             </Field>
           </div>
           <CodeSelect
             id="preferredContact"
             label={t("preferredContact")}
             group="preferredContactCode"
             codes={options.preferredContacts}
             value={v?.preferredContact}
             empty={t("write.notSpecified")}
           />
           <Check id="marketingOptIn" label={t("marketingOptIn")} defaultChecked={v?.marketingOptIn === "on"} />
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createCustomer")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addContactMethod, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.addContact")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <CodeSelect id="contactType" label={t("write.contactType")} group="contactType" codes={types} required value={v?.contactType} />
             <Field>
               <FieldLabel htmlFor="contactValue">{t("write.contactValue")}</FieldLabel>
               <Input id="contactValue" name="contactValue" maxLength={254} required dir="ltr" autoComplete="off" defaultValue={v?.contactValue} />
             </Field>
           </div>
           <Check id="isPrimary" label={t("write.makePrimary")} defaultChecked={v?.isPrimary === "on"} />
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addContact")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function NoteForm({ customerId, since }: { customerId: string; since: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addCustomerNote, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.addNote")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="since" value={since} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="noteText">{t("write.noteText")}</FieldLabel>
             <Textarea id="noteText" name="noteText" maxLength={2000} rows={3} required defaultValue={v?.noteText} />
           </Field>
           <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
             <Check id="isPinned" label={t("write.pin")} defaultChecked={v?.isPinned === "on"} />
             <Check id="isConfidential" label={t("confidential")} hint={t("write.confidentialHint")} defaultChecked={v?.isConfidential === "on"} />
           </div>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addNote")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
   export function ConsentForm({ customerId, since, channels }: { customerId: string; since: string; channels: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConsent, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.recordConsent")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="since" value={since} />
         <input type="hidden" name="purpose" value="ad_user_data" />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <p className="text-sm text-muted-foreground">{t("write.consentHint")}</p>
           <div className="grid gap-4 sm:grid-cols-2">
             <CodeSelect id="consentStatus" label={t("write.consentDecision")} group="consentStatus" codes={["granted", "denied"]} required value={v?.consentStatus} />
             <CodeSelect id="consentChannel" label={t("write.consentChannel")} group="channel" codes={channels} required value={v?.consentChannel} />
           </div>
           <Field>
             <FieldLabel htmlFor="evidence">{t("write.evidence")}</FieldLabel>
             <Input id="evidence" name="evidence" maxLength={500} autoComplete="off" defaultValue={v?.evidence} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.recordConsent")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   ```

   n) immediately after the lines
   ```text
           {pending ? t("claiming") : t("claim")}
         </Button>
       </form>
     );
   }
   ```
   insert
   ```text

   export type TaskFormOptions = { types: string[]; priorities: string[]; mayAssign: boolean; staffId: string | null; assignees: Assignee[] };

   /**
    * A new task. create_task takes no idempotency key, so the form carries `since` (the moment its page rendered): a resend
    * finds the task this user already created since then and returns without a second one. `back` is the page to return
    * to; the action accepts only the task list, a lead or a customer. The due time is read as Cairo wall-clock time.
    */
   export function TaskForm({ since, back, options, related }: { since: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createTask, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("tasks.new")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
         <input type="hidden" name="back" value={back} />
         {related ? (
           <>
             <input type="hidden" name="relatedType" value={related.type} />
             <input type="hidden" name="relatedId" value={related.id} />
           </>
         ) : null}
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-3">
             <div className="sm:col-span-2">
               <Field>
                 <FieldLabel htmlFor="taskTitle">{t("tasks.name")}</FieldLabel>
                 <Input id="taskTitle" name="title" maxLength={200} required autoComplete="off" defaultValue={v?.title} />
               </Field>
             </div>
             <CodeSelect id="taskType" label={t("tasks.type")} group="taskType" codes={options.types} required value={v?.taskType ?? (options.types.includes("follow_up") ? "follow_up" : "")} />
           </div>
           <div className="grid gap-4 sm:grid-cols-3">
             <Field>
               <FieldLabel htmlFor="dueAt">{t("tasks.due")}</FieldLabel>
               <Input id="dueAt" name="dueAt" type="datetime-local" dir="ltr" aria-describedby="dueAt-hint" defaultValue={v?.dueAt} />
               <FieldDescription id="dueAt-hint">{t("tasks.dueHint")}</FieldDescription>
             </Field>
             <Field>
               <FieldLabel htmlFor="taskPriority">{t("priority")}</FieldLabel>
               <NativeSelect id="taskPriority" name="priority" defaultValue={v?.priority ?? (options.priorities.includes("normal") ? "normal" : "")} className="w-full">
                 <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
                 {options.priorities.map((c) => (
                   <NativeSelectOption key={c} value={c}>
                     {codeLabel(t, "priorityCode", c)}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
             {options.mayAssign ? (
               <Field>
                 <FieldLabel htmlFor="taskOwner">{t("tasks.owner")}</FieldLabel>
                 <NativeSelect id="taskOwner" name="owner" defaultValue={v?.owner ?? ""} className="w-full">
                   <NativeSelectOption value="">{t("tasks.me")}</NativeSelectOption>
                   {options.assignees
                     .filter((a) => a.id !== options.staffId)
                     .map((a) => (
                       <NativeSelectOption key={a.id} value={a.id}>
                         {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                       </NativeSelectOption>
                     ))}
                 </NativeSelect>
               </Field>
             ) : null}
           </div>
           <Field>
             <FieldLabel htmlFor="taskDescription">{t("tasks.details")}</FieldLabel>
             <Textarea id="taskDescription" name="description" maxLength={2000} rows={2} defaultValue={v?.description} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("tasks.add")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /**
    * The moves a task may make from its status (advance_task's table), as one form with a button per move. Like the lead
    * moves it carries the status the page showed, so a replay of a move that went through is told apart from a stale page.
    */
   export function TaskMoves({ taskId, from, back }: { taskId: string; from: string; back: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceTask, undefined);
     const moves = TASK_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={t("tasks.moves")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="taskId" value={taskId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="back" value={back} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "completed" ? "default" : to === "cancelled" ? "ghost" : "outline"} disabled={pending}>
               {t(`tasks.move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   /** Hand an open task to someone else (assign_task); it carries the owner the page showed, as the lead assignment does. */
   export function TaskHandOver({ taskId, current, back, assignees }: { taskId: string; current: string; back: string; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignTask, undefined);
     const v = state?.values;
     const id = `owner-${taskId}`;
     return (
       <details className="text-sm" open={!!state?.error}>
         <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">{t("tasks.handOver")}</summary>
         <form action={action} aria-label={t("tasks.handOver")} className="mt-2 flex flex-col gap-3">
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="taskId" value={taskId} />
           <input type="hidden" name="current" value={current} />
           <input type="hidden" name="back" value={back} />
           <WriteAlert error={state?.error} />
           <div className="grid gap-3 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor={id}>{t("tasks.handOverTo")}</FieldLabel>
               <NativeSelect id={id} name="owner" required defaultValue={v?.owner ?? ""} className="w-full">
                 <NativeSelectOption value="" disabled>
                   {t("write.choose")}
                 </NativeSelectOption>
                 {assignees
                   .filter((a) => a.id !== current)
                   .map((a) => (
                     <NativeSelectOption key={a.id} value={a.id}>
                       {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                     </NativeSelectOption>
                   ))}
               </NativeSelect>
             </Field>
             <Field>
               <FieldLabel htmlFor={`${id}-note`}>{t("tasks.note")}</FieldLabel>
               <Input id={`${id}-note`} name="reason" maxLength={500} autoComplete="off" defaultValue={v?.reason} />
             </Field>
           </div>
           <Button type="submit" size="sm" variant="outline" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("tasks.handOver")}
           </Button>
         </form>
       </details>
     );
   }

   /** A select over a Marketing code list, labelled from the Marketing namespace. */
   function MarketingSelect({ id, label, group, codes, value, required }: { id: string; label: string; group: string; codes: readonly string[]; value?: string; required?: boolean }) {
     const t = useTranslations("Marketing");
     const c = useTranslations("Crm.write");
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={id} required={required} defaultValue={value ?? ""} className="w-full">
           <NativeSelectOption value="" disabled={required}>
             {c("choose")}
           </NativeSelectOption>
           {codes.map((code) => (
             <NativeSelectOption key={code} value={code}>
               {codeLabel(t, group, code)}
             </NativeSelectOption>
           ))}
         </NativeSelect>
       </Field>
     );
   }

   /**
    * A new ad campaign (create_marketing_campaign). It takes no idempotency key, so the form carries `since`: a resend finds
    * the campaign this user already added since then. The start time is Cairo wall-clock time.
    */
   export function CampaignForm({ since, platforms }: { since: string; platforms: string[] }) {
     const t = useTranslations("Marketing");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createCampaign, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
         <FieldGroup>
           <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("duplicate") : undefined} />
           <div className="grid gap-4 sm:grid-cols-3">
             <div className="sm:col-span-2">
               <Field>
                 <FieldLabel htmlFor="campaignName">{t("name")}</FieldLabel>
                 <Input id="campaignName" name="campaignName" maxLength={200} required autoComplete="off" defaultValue={v?.campaignName} />
               </Field>
             </div>
             <MarketingSelect id="platform" label={t("platform")} group="platformCode" codes={platforms} required value={v?.platform ?? (platforms.includes("google_ads") ? "google_ads" : "")} />
           </div>
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="externalId">{t("externalId")}</FieldLabel>
               <Input id="externalId" name="externalId" maxLength={100} dir="ltr" autoComplete="off" spellCheck={false} aria-describedby="externalId-hint" defaultValue={v?.externalId} />
               <FieldDescription id="externalId-hint">{t("externalIdHint")}</FieldDescription>
             </Field>
             <Field>
               <FieldLabel htmlFor="startedAt">{t("startedAt")}</FieldLabel>
               <Input id="startedAt" name="startedAt" type="datetime-local" dir="ltr" aria-describedby="startedAt-hint" defaultValue={v?.startedAt} />
               <FieldDescription id="startedAt-hint">{t("startedHint")}</FieldDescription>
             </Field>
           </div>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** A campaign's moves (advance_marketing_campaign), one button each; it carries the status the page showed. */
   export function CampaignMoves({ campaignId, from, name }: { campaignId: string; from: string; name: string }) {
     const t = useTranslations("Marketing");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceCampaign, undefined);
     const moves = CAMPAIGN_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={`${t("moves")}: ${name}`} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="campaignId" value={campaignId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "active" ? "default" : to === "archived" ? "ghost" : "outline"} disabled={pending}>
               {t(`move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   export type ConversionFormOptions = { conversionTypes: readonly string[]; campaigns: { id: string; campaign_name: string }[]; currency: string | null };

   /**
    * Mark a lead's call or lead by quality for Google Ads (record_offline_conversion). The ad click and the currency are
    * read on the server from the lead and the company; the browser sends only the type, campaign, value and time. Like the
    * campaign form it carries `since`, so a resend finds the conversion this user already recorded for this lead.
    */
   export function ConversionForm({ leadId, since, options, clickLinked }: { leadId: string; since: string; options: ConversionFormOptions; clickLinked: boolean }) {
     const t = useTranslations("Marketing");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConversion, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("recordTitle")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="since" value={since} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <p className="text-sm text-muted-foreground">
             {options.currency ? t("recordHint", { currency: options.currency }) : null}
             {clickLinked ? <span className="ms-1 font-medium text-foreground">{t("clickLinked")}</span> : null}
           </p>
           <div className="grid gap-4 sm:grid-cols-2">
             <MarketingSelect
               id="conversionType"
               label={t("type")}
               group="conversionType"
               codes={options.conversionTypes}
               required
               value={v?.conversionType ?? (options.conversionTypes.includes("qualified_phone_call") ? "qualified_phone_call" : "")}
             />
             <Field>
               <FieldLabel htmlFor="campaign">{t("campaign")}</FieldLabel>
               <NativeSelect id="campaign" name="campaign" defaultValue={v?.campaign ?? ""} className="w-full">
                 <NativeSelectOption value="">{t("noCampaign")}</NativeSelectOption>
                 {options.campaigns.map((k) => (
                   <NativeSelectOption key={k.id} value={k.id}>
                     {k.campaign_name}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
           </div>
           <div className="grid gap-4 sm:grid-cols-2">
             {options.currency ? (
               <Field>
                 <FieldLabel htmlFor="conversionValue">{`${t("value")} (${options.currency})`}</FieldLabel>
                 <Input id="conversionValue" name="conversionValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" autoComplete="off" defaultValue={v?.conversionValue} />
               </Field>
             ) : null}
             <Field>
               <FieldLabel htmlFor="conversionAt">{t("conversionAt")}</FieldLabel>
               <Input id="conversionAt" name="conversionAt" type="datetime-local" dir="ltr" aria-describedby="conversionAt-hint" defaultValue={v?.conversionAt} />
               <FieldDescription id="conversionAt-hint">{t("startedHint")}</FieldDescription>
             </Field>
           </div>
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? c("pending") : t("record")}
           </Button>
         </FieldGroup>
       </form>
     );
   }
   ```

   The resulting file's Git blob is f3fef089645f5b2be9065902e149ad506cafdd24.

25. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `* holder of CREATE_CUSTOMER also gets the forms that add a contact method, a note and a consent deci`; if so record Already Applied when its Git blob is 060839c9dc316229800024763f6456bef9e03531, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/src/app/[locale]/app/customers/[id]/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   b) immediately after the line
   ```text
   import { LeadTable } from "@/components/crm/lead-table";
   ```
   insert
   ```text
   import { RecordTasks } from "@/components/crm/task-list";
   ```

   c) immediately after the line
   ```text
   import { Timeline } from "@/components/crm/timeline";
   ```
   insert
   ```text
   import { ConsentForm, ContactForm, MergeForm, NoteForm } from "@/components/crm/write-forms";
   ```

   d) replace the lines
   ```text
   import { Link } from "@/i18n/navigation";
   import { getCustomer360 } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { Link, redirect } from "@/i18n/navigation";
   import { findCustomerDuplicates, getCustomer360, getCustomerFormOptions, getMergeTarget } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```

   e) replace the line
   ```text
   /** Customer 360: every block is what RLS returns for this staff member; credit appears only when may_view is true. */
   ```
   with
   ```text
   /**
    * Customer 360: every block is what RLS returns for this staff member; credit appears only when may_view is true. A
    * holder of CREATE_CUSTOMER also gets the forms that add a contact method, a note and a consent decision.
    */
   ```

   f) replace the lines
   ```text
       <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
         <Suspense fallback={<div className="h-64 rounded-lg border bg-background" aria-busy="true" />}>
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
         <Suspense fallback={<Busy className="h-64 rounded-lg border bg-background" />}>
   ```

   g) replace the lines
   ```text
     const [data, t, format] = await Promise.all([getCustomer360(id), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
     if (!data) notFound();
   ```
   with
   ```text
     const [data, keys, options, t, format] = await Promise.all([
       getCustomer360(id),
       getPermissionKeys(),
       getCustomerFormOptions(),
       getTranslations({ locale, namespace: "Crm" }),
       getFormatter({ locale }),
     ]);
     if (!data) {
       // A merged customer is archived; its old links lead to the record that kept its history.
       const target = await getMergeTarget(id);
       if (target) redirect({ href: `/app/customers/${target}`, locale });
       notFound();
     }
     const mayWrite = keys.has("CREATE_CUSTOMER");
     // After the dynamic reads above: each render, and each return after a write, starts a new replay window.
     const since = new Date().toISOString();
   ```

   h) immediately after the line
   ```text
     const { customer, contacts, consents, notes, leads, credit, timeline, actors } = data;
   ```
   insert
   ```text
     const whatsapp = contacts.find((c) => c.contact_method_type_code === "whatsapp")?.value ?? null;
     const duplicates = keys.has("MERGE_CUSTOMER_IDENTITY")
       ? ((await findCustomerDuplicates({ phone: customer.primary_phone, email: customer.primary_email, whatsapp })) ?? []).filter((d) => d.customer_id !== customer.id)
       : [];
   ```

   i) immediately after the lines
   ```text
                     {c.is_verified ? <Badge variant="outline">{t("verified")}</Badge> : null}
                   </span>
                 </li>
               ))}
             </ul>
           )}
   ```
   insert
   ```text
           {mayWrite ? <ContactForm key={since} customerId={customer.id} types={options.contactTypes} /> : null}
   ```

   j) immediately after the lines
   ```text
                   </div>
                 </li>
               ))}
             </ul>
           )}
   ```
   insert
   ```text
           {mayWrite ? <NoteForm key={since} customerId={customer.id} since={since} /> : null}
   ```

   k) immediately after the lines
   ```text
                     </span>
                   </span>
                 </li>
               ))}
             </ul>
           )}
   ```
   insert
   ```text
           {mayWrite ? <ConsentForm key={since} customerId={customer.id} since={since} channels={options.channels} /> : null}
   ```

   l) immediately after the lines
   ```text
           {mayWrite ? <ConsentForm key={since} customerId={customer.id} since={since} channels={options.channels} /> : null}
         </Section>

   ```
   insert
   ```text
         {duplicates.length ? (
           <Section id="duplicates" title={t("merge.duplicates")}>
             <ul aria-label={t("merge.duplicates")} className="flex flex-col rounded-lg border bg-background">
               {duplicates.map((d) => (
                 <li key={d.customer_id} data-testid="duplicate" className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                   <Link href={`/app/customers/${d.customer_id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                     {d.full_name}
                   </Link>
                   <span className="text-xs text-muted-foreground">
                     {codeLabel(t, "write.signal", d.matched_signal_type)} · <Ltr>{d.matched_value}</Ltr>
                   </span>
                 </li>
               ))}
             </ul>
             <MergeForm key={since} sourceId={customer.id} name={customer.full_name} candidates={duplicates} />
           </Section>
         ) : null}

         <RecordTasks t={t} format={format} type="customer" id={customer.id} />

   ```

   The resulting file's Git blob is 060839c9dc316229800024763f6456bef9e03531.

26. Check whether `apps/web/src/app/[locale]/app/customers/new/page.tsx` contains `/** A new customer, written through create_customer after the people already holding its phone or em`; if so record Already Applied when its Git blob is 56847dfc1b81f9b7b6fe2a5235d721eb98dd9198, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/app/[locale]/app/customers/new/page.tsx), and change nothing else:

   ```text
   import { ChevronLeft } from "lucide-react";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { Busy } from "@/components/crm/busy";
   import { Empty, PageTitle } from "@/components/crm/display";
   import { CustomerForm } from "@/components/crm/write-forms";
   import { Link } from "@/i18n/navigation";
   import { getCustomerFormOptions } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   /** A new customer, written through create_customer after the people already holding its phone or email are shown. */
   export default function NewCustomerPage({ params }: PageProps<"/[locale]/app/customers/new">) {
     return (
       <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
           <NewCustomer params={params} />
         </Suspense>
       </main>
     );
   }

   async function NewCustomer({ params }: { params: Promise<{ locale: string }> }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [options, keys, t] = await Promise.all([getCustomerFormOptions(), getPermissionKeys(), getTranslations({ locale, namespace: "Crm" })]);
     // After the dynamic reads above, so every render (and every return after a success) starts a new replay window.
     const since = new Date().toISOString();
     return (
       <>
         <PageTitle title={t("write.newCustomer")}>
           <Link href="/app/customers" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
             <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
             {t("customers")}
           </Link>
         </PageTitle>
         {keys.has("CREATE_CUSTOMER") ? <CustomerForm key={since} since={since} options={options} /> : <Empty>{t("write.error.denied")}</Empty>}
       </>
     );
   }
   ```

   The resulting file's Git blob is 56847dfc1b81f9b7b6fe2a5235d721eb98dd9198.

27. Check whether `apps/web/src/app/[locale]/app/customers/page.tsx` contains `import { Plus, Search } from "lucide-react";`; if so record Already Applied when its Git blob is 9c0c3489f9f0bef1db3b3c3365e2a3c5faa63a1b, and otherwise stop and report. Otherwise make exactly these 3 edits (the FE-4 file apps/web/src/app/[locale]/app/customers/page.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Search } from "lucide-react";
   ```
   with
   ```text
   import { Plus, Search } from "lucide-react";
   ```

   b) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   c) replace the lines
   ```text
       <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
         <h1 className="text-2xl font-semibold tracking-tight">{t("customers")}</h1>
         <Suspense fallback={<div className="h-40 rounded-lg border bg-background" aria-busy="true" />}>
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
         <div className="flex flex-wrap items-center justify-between gap-3">
           <h1 className="text-2xl font-semibold tracking-tight">{t("customers")}</h1>
           <Button asChild>
             <Link href="/app/customers/new">
               <Plus aria-hidden />
               {t("newCustomer")}
             </Link>
           </Button>
         </div>
         <Suspense fallback={<Busy />}>
   ```

   The resulting file's Git blob is 9c0c3489f9f0bef1db3b3c3365e2a3c5faa63a1b.

28. Check whether `apps/web/src/app/[locale]/app/error.tsx` contains `<main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6" role="`; if so record Already Applied when its Git blob is ad9e69558eb85c270f0452cfdc31267db5624d3f, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/src/app/[locale]/app/error.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
       <main className="mx-auto flex max-w-5xl flex-col items-start gap-3 px-4 py-12" role="alert">
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6" role="alert">
   ```

   The resulting file's Git blob is ad9e69558eb85c270f0452cfdc31267db5624d3f.

29. Check whether `apps/web/src/app/[locale]/app/layout.tsx` contains `* The signed-in shell shared by every /app page (FE-SPEC section 5): a collapsible side menu on desk`; if so record Already Applied when its Git blob is c2bd28eba7506a7120798fbe2c27f183d7be3d07, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/src/app/[locale]/app/layout.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { LogOut } from "lucide-react";
   ```
   insert
   ```text
   import { useTranslations } from "next-intl";
   ```

   b) replace the line
   ```text
   import { NavLinks } from "@/components/app/nav-links";
   ```
   with
   ```text
   import { AppSidebar, MenuTrigger, MobileNav } from "@/components/app/nav-links";
   import { LocaleSwitch } from "@/components/app/locale-switch";
   import { ThemeToggle } from "@/components/app/theme-toggle";
   ```

   c) replace the line
   ```text
   import { getMemberships, getStaff, requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { Separator } from "@/components/ui/separator";
   import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
   import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
   import { countMyOpenTasks } from "@/lib/crm";
   import { getMemberships, getModules, getStaff, requireStaff } from "@/lib/dal";
   ```

   d) replace the line
   ```text
   /** The signed-in shell: company, staff name, sign out and the section links, shared by every /app page. */
   ```
   with
   ```text
   /**
    * The signed-in shell shared by every /app page (FE-SPEC section 5): a collapsible side menu on desktop and a bottom tab
    * bar on phones, both showing only the sections the user's permissions open (the database still enforces them), and a
    * sticky top bar with the company and staff name, the language switch, the theme switch and sign out. Every page
    * renders its own <main>.
    */
   ```

   e) immediately after the line
   ```text
     setRequestLocale(locale);
   ```
   insert
   ```text
     const t = useTranslations("App");
   ```

   f) replace the lines
   ```text
       <div className="min-h-dvh bg-muted/40">
         <header className="border-b bg-background">
           <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 pt-3">
             <Suspense fallback={<div className="h-10" aria-hidden />}>
   ```
   with
   ```text
       <SidebarProvider>
         {/* The first stop for the keyboard: past the menu to the page (Web Interface Guidelines, WCAG 2.4.1). */}
         <a
           href="#content"
           className="sr-only rounded-md bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-ring"
         >
           {t("skip")}
         </a>
         <Suspense fallback={<Navigation modules={[]} />}>
           <Sections locale={locale} />
         </Suspense>
         <SidebarInset className="min-w-0 bg-muted/40">
           <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur md:px-4">
             <MenuTrigger className="hidden md:inline-flex" />
             <Separator orientation="vertical" className="me-1 hidden h-5 md:block" />
             <span
               aria-hidden
               className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground md:hidden"
             >
               O
             </span>
             <Suspense fallback={<div className="h-10 min-w-0 flex-1" aria-hidden />}>
   ```

   g) replace the line
   ```text
             <NavLinks />
   ```
   with
   ```text
             <div className="flex shrink-0 items-center gap-1">
               <LocaleSwitch />
               <ThemeToggle />
               <Suspense fallback={null}>
                 <SignOut locale={locale} />
               </Suspense>
             </div>
           </header>
           <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-14 flex-col pb-16 outline-none md:pb-0">
             {children}
   ```

   h) replace the lines
   ```text
         </header>
         {children}
       </div>
   ```
   with
   ```text
         </SidebarInset>
       </SidebarProvider>
     );
   }

   function Navigation({ modules, taskCount }: { modules: readonly string[]; taskCount?: number | null }) {
     return (
       <>
         <AppSidebar modules={modules} taskCount={taskCount} />
         <MobileNav modules={modules} taskCount={taskCount} />
       </>
   ```

   i) replace the line
   ```text
     const [staff, memberships, t] = await Promise.all([getStaff(), getMemberships(), getTranslations({ locale, namespace: "App" })]);
   ```
   with
   ```text
     const [staff, memberships] = await Promise.all([getStaff(), getMemberships()]);
   ```

   j) replace the lines
   ```text
       <div className="flex items-center justify-between gap-4">
         <div className="min-w-0">
           <p className="truncate text-sm font-semibold" data-testid="tenant-name">
             {current?.tenant_name ?? "ORVION"}
   ```
   with
   ```text
       <div className="min-w-0 flex-1 leading-tight">
         <p className="truncate text-sm font-semibold" data-testid="tenant-name">
           {current?.tenant_name ?? "ORVION"}
         </p>
         {staff ? (
           <p className="truncate text-xs text-muted-foreground" data-testid="staff-name">
             {staff.full_name}
   ```

   k) replace the lines
   ```text
           {staff ? <p className="truncate text-xs text-muted-foreground">{staff.full_name}</p> : null}
         </div>
         <form action={signOut}>
           <input type="hidden" name="locale" value={locale} />
           <Button type="submit" variant="outline" size="sm">
             <LogOut aria-hidden className="rtl:-scale-x-100" />
             {t("signOut")}
           </Button>
         </form>
   ```
   with
   ```text
         ) : null}
   ```

   l) immediately after the lines
   ```text
       </div>
     );
   }
   ```
   insert
   ```text

   async function SignOut({ locale }: { locale: string }) {
     await requireStaff(locale);
     const t = await getTranslations({ locale, namespace: "App" });
     return (
       <form action={signOut}>
         <input type="hidden" name="locale" value={locale} />
         <Tooltip>
           <TooltipTrigger asChild>
             <Button type="submit" variant="ghost" size="icon" aria-label={t("signOut")}>
               <LogOut aria-hidden className="rtl:-scale-x-100" />
             </Button>
           </TooltipTrigger>
           <TooltipContent>{t("signOut")}</TooltipContent>
         </Tooltip>
       </form>
     );
   }

   async function Sections({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [modules, taskCount] = await Promise.all([getModules(), countMyOpenTasks()]);
     return <Navigation modules={modules.map((m) => m.module)} taskCount={taskCount} />;
   }
   ```

   The resulting file's Git blob is c2bd28eba7506a7120798fbe2c27f183d7be3d07.

30. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `/** One lead: its facts, its work (readiness, origin and the moves this user may make), the interact`; if so record Already Applied when its Git blob is d48342dfa2d5fc5fb1a7d29438e411956c716b60, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/src/app/[locale]/app/leads/[id]/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   b) immediately after the line
   ```text
   import { codeLabel, Empty, Facts, Ltr, money, PageTitle, PriorityBadge, Section, StatusBadge, When } from "@/components/crm/display";
   ```
   insert
   ```text
   import { RecordTasks } from "@/components/crm/task-list";
   ```

   c) replace the line
   ```text
   import { InteractionForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm } from "@/components/crm/write-forms";
   ```

   d) replace the line
   ```text
   import { getInteractionTypes, getLead, getTenantCurrency } from "@/lib/crm";
   ```
   with
   ```text
   import { getInteractionTypes, getLead, getLeadAssignments, getLeadControls, getMarketingOptions, getTenantCurrency, listConversions } from "@/lib/crm";
   import { isFinished, LEAD_MOVES } from "@/lib/crm-params";
   ```

   e) replace the line
   ```text
   /** One lead: its facts, the interactions logged on it and its timeline, all as RLS returns them. */
   ```
   with
   ```text
   /** One lead: its facts, its work (readiness, origin and the moves this user may make), the interactions logged on it and its timeline, all as RLS returns them. */
   ```

   f) replace the lines
   ```text
       <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
         <Suspense fallback={<div className="h-64 rounded-lg border bg-background" aria-busy="true" />}>
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
         <Suspense fallback={<Busy className="h-64 rounded-lg border bg-background" />}>
   ```

   g) replace the line
   ```text
     const [data, currency, types, t, format] = await Promise.all([
   ```
   with
   ```text
     const [data, currency, types, marketing, t, format] = await Promise.all([
   ```

   h) immediately after the line
   ```text
       getInteractionTypes(),
   ```
   insert
   ```text
       getMarketingOptions(),
   ```

   i) immediately after the line
   ```text
     if (!data) notFound();
   ```
   insert
   ```text
     const showMarketing = marketing.mayView || marketing.mayManage;
     const [controls, history, conversions, m] = await Promise.all([
       getLeadControls(data.lead),
       getLeadAssignments(data.lead.id),
       showMarketing ? listConversions(data.lead.id) : [],
       getTranslations({ locale, namespace: "Marketing" }),
     ]);
   ```

   j) immediately after the lines
   ```text
           />
         </Section>

   ```
   insert
   ```text
         <Section id="work" title={t("work.title")}>
           <Work lead={lead} controls={controls} history={history} t={t} format={format} />
         </Section>

   ```

   k) immediately after the lines
   ```text
           )}
         </Section>

   ```
   insert
   ```text
         {showMarketing ? (
           <Section id="marketing" title={m("recordTitle")}>
             {marketing.mayManage && marketing.conversionTypes.length ? (
               <ConversionForm key={idempotencyKey} leadId={lead.id} since={new Date().toISOString()} options={marketing} clickLinked={!!lead.attribution_click_id} />
             ) : null}
             {conversions.length === 0 ? (
               <Empty>{m("conversionsEmpty")}</Empty>
             ) : (
               <ul aria-label={m("recorded")} className="flex flex-col rounded-lg border bg-background">
                 {conversions.map((c) => (
                   <li key={c.id} data-testid="conversion" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b px-4 py-3 text-sm last:border-b-0">
                     <span className="font-medium">{codeLabel(m, "conversionType", c.conversion_event_type_code)}</span>
                     <span className="text-muted-foreground">{c.campaign?.campaign_name ?? m("noCampaign")}</span>
                     <span className="tabular-nums">{money(format, c.conversion_value, c.currency_code)}</span>
                     <span className="text-xs text-muted-foreground">
                       <When value={c.conversion_at} format={format} /> · {codeLabel(m, "delivery", c.delivery ?? "none")}
                     </span>
                   </li>
                 ))}
               </ul>
             )}
           </Section>
         ) : null}

         <RecordTasks t={t} format={format} type="lead" id={lead.id} />

   ```

   l) immediately after the lines
   ```text
       </>
     );
   }
   ```
   insert
   ```text

   type LeadData = NonNullable<Awaited<ReturnType<typeof getLead>>>["lead"];
   type Controls = Awaited<ReturnType<typeof getLeadControls>>;
   type History = Awaited<ReturnType<typeof getLeadAssignments>>;
   type T = Awaited<ReturnType<typeof getTranslations<"Crm">>>;
   type Format = Awaited<ReturnType<typeof getFormatter>>;

   /**
    * What can happen to the lead next. Each control shows only where the database would accept it from this user (the
    * same permission keys and transition table the functions check), so the page offers no move the database refuses;
    * the database still decides every move.
    */
   function Work({ lead, controls, history, t, format }: { lead: LeadData; controls: Controls; history: History; t: T; format: Format }) {
     const status = lead.lead_status_code;
     const open = !isFinished(status);
     const moves = LEAD_MOVES[status];
     const mayMove = controls.isHandler || controls.mayAssign;
     const forward = open && mayMove ? (moves?.forward ?? []) : [];
     const closeTargets = open && controls.mayClose ? (moves?.close ?? []) : [];
     const canAssign = open && status === "new" && !lead.assigned_user_id && controls.mayAssign;
     const canReassign = open && !!lead.assigned_user_id && controls.mayReassign;
     const canConvert = status === "won" && mayMove;
     const contactHint = status === "assigned" && controls.isHandler;
     const nothing = !forward.length && !closeTargets.length && !canAssign && !canReassign && !canConvert && !contactHint;
     const { readiness, origin } = controls;
     return (
       <>
         <Facts
           items={[
             [t("work.readiness"), readiness ? <span key="ready" data-readiness={readiness.reason_code}>{codeLabel(t, "work.ready", readiness.reason_code)}</span> : null],
             [t("work.firstHandler"), origin ? (origin.name ?? t("system")) : t("unassigned")],
             [t("work.firstAssigned"), origin ? <When key="first" value={origin.at} format={format} /> : null],
             [t("work.assignments"), origin ? format.number(origin.count) : format.number(0)],
           ]}
         />
         {contactHint ? <p className="text-sm text-muted-foreground">{t("work.contactHint")}</p> : null}
         {forward.length ? (
           <div className="flex flex-wrap gap-3">
             {forward.map((to) => (
               <MoveForm key={`${status}-${to}`} leadId={lead.id} from={status} to={to} />
             ))}
           </div>
         ) : null}
         {canConvert ? (
           lead.customer ? (
             <ConvertForm leadId={lead.id} customer={lead.customer.full_name} />
           ) : (
             <p className="text-sm text-muted-foreground">{t("work.needsCustomer")}</p>
           )
         ) : null}
         {canAssign || canReassign ? (
           <AssignForm key={`${status}-${lead.assigned_user_id ?? "none"}`} leadId={lead.id} current={lead.assigned_user_id} assignees={controls.assignees} />
         ) : null}
         {closeTargets.length ? <CloseForm key={status} leadId={lead.id} from={status} targets={closeTargets} reasons={controls.closureReasons} /> : null}
         {nothing ? <Empty>{open ? t("work.nothing") : t("work.finished")}</Empty> : null}
         {history.length ? <AssignmentHistory history={history} t={t} format={format} /> : null}
       </>
     );
   }

   /** Who has held the lead, newest first: each hand-over with who made it, why, and whether it still stands. */
   function AssignmentHistory({ history, t, format }: { history: History; t: T; format: Format }) {
     return (
       <div className="flex flex-col gap-2">
         <h3 className="text-sm font-medium">{t("work.history")}</h3>
         <ul aria-label={t("work.history")} className="flex flex-col rounded-lg border bg-background">
           {history.map((a) => (
             <li key={a.id} data-testid="assignment" data-current={a.is_current} className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0">
               <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                 <span className="font-medium">{a.assignee ?? t("system")}</span>
                 <span className="text-xs text-muted-foreground">
                   <When value={a.assigned_at} format={format} />
                   {" · "}
                   {a.is_current ? t("work.current") : t("work.ended")}
                 </span>
               </div>
               {a.assignment_reason ? <p className="whitespace-pre-line break-words">{a.assignment_reason}</p> : null}
               <span className="text-xs text-muted-foreground">{a.by ? t("by", { name: a.by }) : t("system")}</span>
             </li>
           ))}
         </ul>
       </div>
     );
   }
   ```

   The resulting file's Git blob is d48342dfa2d5fc5fb1a7d29438e411956c716b60.

31. Check whether `apps/web/src/app/[locale]/app/leads/new/page.tsx` contains `* ?source=call makes it a logged phone call (the caller's number required, the source an ad or direc`; if so record Already Applied when its Git blob is f0f4ccc52ccdedba9bb11892fd96a4f875ced472, and otherwise stop and report. Otherwise make exactly these 7 edits (the FE-4 file apps/web/src/app/[locale]/app/leads/new/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   b) replace the line
   ```text
   /** A new lead, written through create_lead; ?customer= links it to an existing customer the caller can read. */
   ```
   with
   ```text
   /**
    * A new lead, written through create_lead; ?customer= links it to an existing customer the caller can read, and
    * ?source=call makes it a logged phone call (the caller's number required, the source an ad or direct call).
    */
   ```

   c) replace the line
   ```text
         <Suspense fallback={<div className="h-96 rounded-lg border bg-background" aria-busy="true" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```

   d) replace the line
   ```text
     const [options, customer, t] = await Promise.all([
   ```
   with
   ```text
     const call = query.source === "call";
     const [options, customer, t, m] = await Promise.all([
   ```

   e) immediately after the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   insert
   ```text
       getTranslations({ locale, namespace: "Marketing" }),
   ```

   f) replace the line
   ```text
         <PageTitle title={t("write.newLead")}>
   ```
   with
   ```text
         <PageTitle title={call ? m("logCall") : t("write.newLead")}>
   ```

   g) replace the line
   ```text
           <LeadForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} customer={customer} />
   ```
   with
   ```text
           <LeadForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} customer={customer} call={call} />
   ```

   The resulting file's Git blob is f0f4ccc52ccdedba9bb11892fd96a4f875ced472.

32. Check whether `apps/web/src/app/[locale]/app/leads/page.tsx` contains `// Round-robin offers only what assign_lead_round_robin takes: a new lead nobody holds yet, to an AS`; if so record Already Applied when its Git blob is 254cf10a37683a0ea401014a47d51638c26f1cbb, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/src/app/[locale]/app/leads/page.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Filter, Plus } from "lucide-react";
   ```
   with
   ```text
   import { Filter, PhoneIncoming, Plus } from "lucide-react";
   ```

   b) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   c) immediately after the line
   ```text
   import { LeadTable } from "@/components/crm/lead-table";
   ```
   insert
   ```text
   import { DistributeForm } from "@/components/crm/write-forms";
   ```

   d) replace the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```

   e) immediately after the line
   ```text
     const t = useTranslations("Crm");
   ```
   insert
   ```text
     const m = useTranslations("Marketing");
   ```

   f) replace the line
   ```text
       <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
   ```

   g) replace the lines
   ```text
           <Button asChild>
             <Link href="/app/leads/new">
               <Plus aria-hidden />
               {t("newLead")}
             </Link>
           </Button>
   ```
   with
   ```text
           <div className="flex flex-wrap gap-2">
             <Button asChild variant="outline">
               <Link href="/app/leads/new?source=call">
                 <PhoneIncoming aria-hidden />
                 {m("logCall")}
               </Link>
             </Button>
             <Button asChild>
               <Link href="/app/leads/new">
                 <Plus aria-hidden />
                 {t("newLead")}
               </Link>
             </Button>
           </div>
   ```

   h) replace the line
   ```text
         <Suspense fallback={<div className="h-40 rounded-lg border bg-background" aria-busy="true" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy />}>
   ```

   i) replace the line
   ```text
     const [{ rows, total }, t, format] = await Promise.all([
   ```
   with
   ```text
     const [{ rows, total }, keys, t, format] = await Promise.all([
   ```

   j) immediately after the line
   ```text
       listLeads({ status, priority, page }),
   ```
   insert
   ```text
       getPermissionKeys(),
   ```

   k) immediately after the line
   ```text
     const pathname = "/app/leads";
   ```
   insert
   ```text
     // Round-robin offers only what assign_lead_round_robin takes: a new lead nobody holds yet, to an ASSIGN_LEAD holder.
     const waiting = keys.has("ASSIGN_LEAD") ? rows.filter((r) => r.lead_status_code === "new" && !r.assigned_user_id).map((r) => ({ id: r.id, title: r.title })) : [];
   ```

   l) immediately after the line
   ```text
         </p>
   ```
   insert
   ```text
         {waiting.length ? <DistributeForm key={waiting.map((w) => w.id).join()} leads={waiting} /> : null}
   ```

   The resulting file's Git blob is 254cf10a37683a0ea401014a47d51638c26f1cbb.

33. Check whether `apps/web/src/app/[locale]/app/marketing/page.tsx` contains `* The Google Ads call-quality loop: the campaigns that bring calls, and the conversions recorded on`; if so record Already Applied when its Git blob is 2bbdb26738a19bee38d22aca5a820e17cb639ff9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/app/[locale]/app/marketing/page.tsx), and change nothing else:

   ```text
   import { PhoneIncoming } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, Ltr, money, Section, When } from "@/components/crm/display";
   import { Badge } from "@/components/ui/badge";
   import { Button } from "@/components/ui/button";
   import { CampaignForm, CampaignMoves } from "@/components/crm/write-forms";
   import { Link } from "@/i18n/navigation";
   import { getMarketingOptions, listCampaigns, listConversions } from "@/lib/crm";
   import { CAMPAIGN_MOVES } from "@/lib/crm-params";
   import { requireStaff } from "@/lib/dal";

   /**
    * The Google Ads call-quality loop: the campaigns that bring calls, and the conversions recorded on leads (the quality
    * signal only, never the caller's identity). Campaign rows need VIEW_MARKETING_DASHBOARD and writes need
    * MANAGE_MARKETING_CAMPAIGN; the page offers controls by those keys, and the database decides every write.
    */
   export default function MarketingPage({ params }: PageProps<"/[locale]/app/marketing">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("Marketing");
     return (
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
         <div className="flex flex-wrap items-start justify-between gap-3">
           <div className="flex max-w-2xl flex-col gap-1">
             <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
             <p className="text-sm text-muted-foreground">{t("intro")}</p>
           </div>
           <Button asChild variant="outline">
             <Link href="/app/leads/new?source=call">
               <PhoneIncoming aria-hidden />
               {t("logCall")}
             </Link>
           </Button>
         </div>
         <Suspense fallback={<Busy className="h-64 rounded-lg border bg-background" />}>
           <Marketing locale={locale} />
         </Suspense>
       </main>
     );
   }

   async function Marketing({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [options, t, format] = await Promise.all([getMarketingOptions(), getTranslations({ locale, namespace: "Marketing" }), getFormatter({ locale })]);
     if (!options.mayView) return <Empty>{t("noAccess")}</Empty>;
     const [campaigns, conversions] = await Promise.all([listCampaigns(), listConversions()]);
     const now = new Date();
     return (
       <>
         <Section id="campaigns" title={t("campaigns")}>
           {options.mayManage && options.platforms.length ? (
             <details className="group rounded-lg border bg-muted/30 p-3" open={campaigns.length === 0}>
               <summary className="cursor-pointer text-sm font-medium">{t("new")}</summary>
               <div className="mt-3">
                 <CampaignForm key={now.toISOString()} since={now.toISOString()} platforms={options.platforms} />
               </div>
             </details>
           ) : null}
           <p role="status" className="text-sm text-muted-foreground">
             {t("count", { count: campaigns.length })}
           </p>
           {campaigns.length === 0 ? (
             <Empty>{t("empty")}</Empty>
           ) : (
             <ul aria-label={t("campaigns")} className="flex flex-col rounded-lg border bg-background">
               {campaigns.map((c) => (
                 <li key={c.id} data-testid="campaign" className="flex flex-col gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                   <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                     <span className="font-medium break-words">{c.campaign_name}</span>
                     <Badge variant={c.status_code === "active" ? "default" : c.status_code === "archived" ? "outline" : "secondary"} data-status={c.status_code}>
                       {codeLabel(t, "campaignStatus", c.status_code)}
                     </Badge>
                   </div>
                   <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                     <span>{codeLabel(t, "platformCode", c.platform_code)}</span>
                     {c.external_campaign_id ? <Ltr>{c.external_campaign_id}</Ltr> : null}
                     {c.started_at ? (
                       <span>
                         {t("startedAt")}: <When value={c.started_at} format={format} />
                       </span>
                     ) : null}
                   </div>
                   {options.mayManage && CAMPAIGN_MOVES[c.status_code]?.length ? <CampaignMoves campaignId={c.id} from={c.status_code} name={c.campaign_name} /> : null}
                 </li>
               ))}
             </ul>
           )}
         </Section>

         <Section id="conversions" title={t("conversions")}>
           {conversions.length === 0 ? (
             <Empty>{t("conversionsEmpty")}</Empty>
           ) : (
             <ul aria-label={t("conversions")} className="flex flex-col rounded-lg border bg-background">
               {conversions.map((c) => (
                 <li key={c.id} data-testid="conversion" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b px-4 py-3 text-sm last:border-b-0">
                   <span className="font-medium">{codeLabel(t, "conversionType", c.conversion_event_type_code)}</span>
                   {c.lead ? (
                     <Link href={`/app/leads/${c.lead_id}`} className="text-primary underline-offset-4 hover:underline">
                       {c.lead.title}
                     </Link>
                   ) : null}
                   <span className="text-muted-foreground">{c.campaign?.campaign_name ?? t("noCampaign")}</span>
                   <span className="tabular-nums">{money(format, c.conversion_value, c.currency_code)}</span>
                   <span className="text-xs text-muted-foreground">
                     <When value={c.conversion_at} format={format} /> · {codeLabel(t, "delivery", c.delivery ?? "none")}
                   </span>
                 </li>
               ))}
             </ul>
           )}
         </Section>
       </>
     );
   }
   ```

   The resulting file's Git blob is 2bbdb26738a19bee38d22aca5a820e17cb639ff9.

34. Check whether `apps/web/src/app/[locale]/app/not-found.tsx` contains `<main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6">`; if so record Already Applied when its Git blob is e873310a9610e682088cdab505255cc63b5050af, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/src/app/[locale]/app/not-found.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
       <main className="mx-auto flex max-w-5xl flex-col items-start gap-3 px-4 py-12">
   ```
   with
   ```text
       <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6">
   ```

   The resulting file's Git blob is e873310a9610e682088cdab505255cc63b5050af.

35. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `// The figures read leads and sales, so only a staff member with the CRM module asks for them.`; if so record Already Applied when its Git blob is 7af021385869b2ccec523d0bd0bd947e2f3ff94c, and otherwise stop and report. Otherwise make exactly these 8 edits (the FE-4 file apps/web/src/app/[locale]/app/page.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```

   b) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   import { KpiCards } from "@/components/app/kpi-cards";
   ```

   c) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getWorkspaceKpis } from "@/lib/crm";
   ```

   d) replace the line
   ```text
     return <main className="mx-auto max-w-5xl px-4 py-6" aria-busy="true" />;
   ```
   with
   ```text
     return (
       <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
         <Busy className="h-64" />
       </main>
     );
   ```

   e) replace the line
   ```text
     const [staff, modules, memberships, t, tm, tn] = await Promise.all([
   ```
   with
   ```text
     const [staff, modules, memberships, t, tm, tn, tk, format] = await Promise.all([
   ```

   f) immediately after the line
   ```text
       getTranslations({ locale, namespace: "Nav" }),
   ```
   insert
   ```text
       getTranslations({ locale, namespace: "Kpi" }),
       getFormatter({ locale }),
   ```

   g) immediately after the line
   ```text
     ]);
   ```
   insert
   ```text
     // The figures read leads and sales, so only a staff member with the CRM module asks for them.
     const kpis = staff && modules.some((m) => m.module === "CRM") ? await getWorkspaceKpis() : null;
   ```

   h) replace the lines
   ```text
       <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
         <h1 className="text-xl font-semibold">{staff ? t("greeting", { name: staff.full_name }) : t("title")}</h1>
   ```
   with
   ```text
       <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
         <h1 className="text-2xl font-semibold tracking-tight">{staff ? t("greeting", { name: staff.full_name }) : t("title")}</h1>
         {kpis ? <KpiCards kpis={kpis} t={tk} format={format} /> : null}
   ```

   The resulting file's Git blob is 7af021385869b2ccec523d0bd0bd947e2f3ff94c.

36. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `* The user's own settings: profile (read-only; an administrator changes it), language, appearance (l`; if so record Already Applied when its Git blob is e77e1c98723c4a24b1b5441c5dc653527268ba93, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/app/[locale]/app/settings/page.tsx), and change nothing else:

   ```text
   import { KeyRound, Languages, LogOut, Palette, ShieldCheck, UserRound } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { type ReactNode, Suspense, use } from "react";
   import { Busy } from "@/components/crm/busy";
   import { signOutEverywhere } from "@/app/actions/auth";
   import { AppearanceChoice } from "@/components/app/appearance-choice";
   import { codeLabel, Ltr } from "@/components/crm/display";
   import { Badge } from "@/components/ui/badge";
   import { Button, buttonVariants } from "@/components/ui/button";
   import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
   import { Link } from "@/i18n/navigation";
   import { activeRoleCodes, getMemberships, getMfaState, getSession, getStaff, requireStaff } from "@/lib/dal";
   import { cn } from "cn";

   /**
    * The user's own settings: profile (read-only; an administrator changes it), language, appearance (light, dark or the
    * device's choice), two-step verification and signing out everywhere.
    */
   export default function SettingsPage({ params }: PageProps<"/[locale]/app/settings">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("Settings");
     return (
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
         <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
         <Suspense fallback={<Busy />}>
           <Settings locale={locale} />
         </Suspense>
       </main>
     );
   }

   function Section({ icon: Icon, title, description, children, id }: { icon: typeof UserRound; title: string; description?: string; children: ReactNode; id: string }) {
     return (
       <Card aria-labelledby={`${id}-heading`} role="region" data-testid={`settings-${id}`}>
         <CardHeader>
           <CardTitle className="flex items-center gap-2">
             <Icon aria-hidden className="size-4 text-muted-foreground" />
             <h2 id={`${id}-heading`} className="text-base font-medium">
               {title}
             </h2>
           </CardTitle>
           {description ? <CardDescription>{description}</CardDescription> : null}
         </CardHeader>
         <CardContent>{children}</CardContent>
       </Card>
     );
   }

   async function Settings({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [session, staff, memberships, mfa, t, ta] = await Promise.all([
       getSession(),
       getStaff(),
       getMemberships(),
       getMfaState(),
       getTranslations({ locale, namespace: "Settings" }),
       getTranslations({ locale, namespace: "Appearance" }),
     ]);
     const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name;
     const roles = staff ? activeRoleCodes(staff) : [];
     const aal2 = session?.claims.aal === "aal2";
     const verifiedTotp = (session?.user.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified");
     const empty = <span className="text-muted-foreground">{t("none")}</span>;
     return (
       <div className="grid gap-4 md:grid-cols-2">
         <Section id="profile" icon={UserRound} title={t("profile")} description={t("profileHint")}>
           <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
             <dt className="text-muted-foreground">{t("name")}</dt>
             <dd>{staff?.full_name ?? empty}</dd>
             <dt className="text-muted-foreground">{t("email")}</dt>
             <dd>{session?.user.email ? <Ltr>{session.user.email}</Ltr> : empty}</dd>
             <dt className="text-muted-foreground">{t("phone")}</dt>
             <dd>{staff?.phone ? <Ltr>{staff.phone}</Ltr> : empty}</dd>
             <dt className="text-muted-foreground">{t("company")}</dt>
             <dd>{company ?? empty}</dd>
             <dt className="text-muted-foreground">{t("roles")}</dt>
             <dd className="flex flex-wrap gap-1" data-testid="settings-roles">
               {roles.length ? roles.map((code) => <Badge key={code} variant="secondary">{codeLabel(t, "role", code)}</Badge>) : empty}
             </dd>
           </dl>
         </Section>

         <Section id="language" icon={Languages} title={t("language")} description={t("languageHint")}>
           <LanguageChoice locale={locale} />
         </Section>

         <Section id="appearance" icon={Palette} title={ta("title")} description={ta("hint")}>
           <AppearanceChoice />
         </Section>

         <Section id="security" icon={ShieldCheck} title={t("security")}>
           <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
             <dt className="text-muted-foreground">{t("twoStep")}</dt>
             <dd data-testid="settings-two-step">
               <Badge variant={verifiedTotp ? "default" : "outline"}>{verifiedTotp ? t("twoStepOn") : t("twoStepOff")}</Badge>
             </dd>
             <dt className="text-muted-foreground">{t("thisSession")}</dt>
             <dd>{aal2 ? t("sessionVerified") : t("sessionPassword")}</dd>
           </dl>
           {mfa.highRisk ? <p className="mt-3 text-sm text-muted-foreground">{t("twoStepRequired")}</p> : null}
         </Section>

         <Section id="sessions" icon={KeyRound} title={t("sessions")} description={t("sessionsHint")}>
           <form action={signOutEverywhere}>
             <input type="hidden" name="locale" value={locale} />
             <Button type="submit" variant="destructive" size="sm" data-testid="sign-out-everywhere">
               <LogOut aria-hidden className="rtl:-scale-x-100" />
               {t("signOutEverywhere")}
             </Button>
           </form>
         </Section>
       </div>
     );
   }

   const LANGUAGES = [
     { code: "ar", name: "العربية" },
     { code: "en", name: "English" },
   ] as const;

   /** Both languages as links to this page; the current one is marked, not only coloured. */
   function LanguageChoice({ locale }: { locale: string }) {
     return (
       <ul className="flex gap-2" role="list">
         {LANGUAGES.map(({ code, name }) => (
           <li key={code}>
             <SettingsLink code={code} name={name} current={code === locale} />
           </li>
         ))}
       </ul>
     );
   }

   function SettingsLink({ code, name, current }: { code: string; name: string; current: boolean }) {
     return (
       <Link
         href="/app/settings"
         locale={code}
         hrefLang={code}
         lang={code}
         aria-current={current ? "true" : undefined}
         data-testid={`language-${code}`}
         className={cn(buttonVariants({ variant: current ? "default" : "outline", size: "sm" }))}
       >
         {name}
       </Link>
     );
   }
   ```

   The resulting file's Git blob is e77e1c98723c4a24b1b5441c5dc653527268ba93.

37. Check whether `apps/web/src/app/[locale]/app/tasks/page.tsx` contains `import { useTranslations } from "next-intl";`; if so record Already Applied when its Git blob is cf160918ac852a5a1338cb89bfe2d4008ff96c32, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/app/[locale]/app/tasks/page.tsx), and change nothing else:

   ```text
   import { useTranslations } from "next-intl";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { TaskList } from "@/components/crm/task-list";
   import { TaskForm } from "@/components/crm/write-forms";
   import { Link } from "@/i18n/navigation";
   import { getTaskOptions, listTasks, type TaskRow } from "@/lib/crm";
   import { TASK_GROUPS, TASK_VIEWS, taskGroup, taskView } from "@/lib/crm-params";
   import { requireStaff } from "@/lib/dal";

   export default function TasksPage({ params, searchParams }: PageProps<"/[locale]/app/tasks">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("Crm");
     return (
       <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
         <h1 className="text-2xl font-semibold tracking-tight">{t("tasks.title")}</h1>
         <Suspense fallback={<Busy />}>
           <Tasks locale={locale} searchParams={searchParams} />
         </Suspense>
       </main>
     );
   }

   async function Tasks({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const view = taskView((await searchParams).view);
     const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view }), getTaskOptions(), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
     const now = new Date();
     const back = view === "mine" ? "/app/tasks" : `/app/tasks?view=${view}`;
     const groups =
       view === "done"
         ? [{ key: "done", rows }]
         : TASK_GROUPS.map((key) => ({ key, rows: rows.filter((r) => taskGroup(r.due_at, r.task_status_code, now) === key) })).filter((g) => g.rows.length);
     return (
       <>
         <nav aria-label={t("tasks.label")} className="flex flex-wrap gap-1 border-b">
           {TASK_VIEWS.map((v) => (
             <Link
               key={v}
               href={v === "mine" ? "/app/tasks" : `/app/tasks?view=${v}`}
               aria-current={v === view ? "page" : undefined}
               className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
             >
               {t(`tasks.views.${v}`)}
             </Link>
           ))}
         </nav>
         {options.mayCreate && view !== "done" ? (
           <details className="group rounded-lg border bg-muted/30 p-3">
             <summary className="cursor-pointer text-sm font-medium">{t("tasks.new")}</summary>
             <div className="mt-3">
               <TaskForm key={now.toISOString()} since={now.toISOString()} back={back} options={options} />
             </div>
           </details>
         ) : null}
         <p role="status" className="text-sm text-muted-foreground">
           {total > rows.length ? t("tasks.shown", { shown: rows.length, total }) : t("tasks.count", { count: rows.length })}
         </p>
         {rows.length ? (
           groups.map((g) => <Group key={g.key} id={`group-${g.key}`} title={t(`tasks.group.${g.key}`)} rows={g.rows} names={names} t={t} format={format} back={back} options={options} />)
         ) : (
           <Empty>{t(`tasks.empty.${view}`)}</Empty>
         )}
       </>
     );
   }

   function Group({ id, title, rows, ...rest }: { id: string; title: string; rows: TaskRow[] } & Omit<React.ComponentProps<typeof TaskList>, "rows">) {
     return (
       <section aria-labelledby={id} className="flex flex-col gap-2">
         <h2 id={id} className="text-sm font-semibold text-muted-foreground">
           {title} <span className="font-normal">({rows.length})</span>
         </h2>
         <TaskList rows={rows} {...rest} />
       </section>
     );
   }
   ```

   The resulting file's Git blob is cf160918ac852a5a1338cb89bfe2d4008ff96c32.

38. Check whether `apps/web/src/app/[locale]/layout.tsx` contains `// suppressHydrationWarning: next-themes sets the theme class on <html> before React hydrates (one l`; if so record Already Applied when its Git blob is 500633ea463fa36cdb68cf2c9f0d45e3c5a3259b, and otherwise stop and report. Otherwise make exactly these 6 edits (the FE-4 file apps/web/src/app/[locale]/layout.tsx), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Noto_Sans_Arabic } from "next/font/google";
   ```
   with
   ```text
   import { Inter, Noto_Sans_Arabic } from "next/font/google";
   ```

   b) immediately after the line
   ```text
   import { setRequestLocale } from "next-intl/server";
   ```
   insert
   ```text
   import { ThemeProvider } from "@/components/app/theme-provider";
   ```

   c) immediately after the line
   ```text
   import { DirectionProvider } from "@/components/ui/direction";
   ```
   insert
   ```text
   import { TooltipProvider } from "@/components/ui/tooltip";
   ```

   d) replace the line
   ```text
   const fontSans = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-sans" });
   ```
   with
   ```text
   const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
   const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });
   ```

   e) replace the line
   ```text
       <html lang={locale} dir={dir} className={fontSans.variable}>
   ```
   with
   ```text
       // suppressHydrationWarning: next-themes sets the theme class on <html> before React hydrates (one level deep only).
       <html lang={locale} dir={dir} className={`${inter.variable} ${arabic.variable}`} suppressHydrationWarning>
   ```

   f) replace the lines
   ```text
           <DirectionProvider dir={dir}>
             <NextIntlClientProvider>{children}</NextIntlClientProvider>
           </DirectionProvider>
   ```
   with
   ```text
           <ThemeProvider>
             <DirectionProvider dir={dir}>
               <TooltipProvider>
                 <NextIntlClientProvider>{children}</NextIntlClientProvider>
               </TooltipProvider>
             </DirectionProvider>
           </ThemeProvider>
   ```

   The resulting file's Git blob is 500633ea463fa36cdb68cf2c9f0d45e3c5a3259b.

39. Check whether `apps/web/src/app/[locale]/mfa/page.tsx` contains `import { Busy } from "@/components/crm/busy";`; if so record Already Applied when its Git blob is 984efdbe649fb249a701b56ed11b78381d74f273, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/app/[locale]/mfa/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Busy } from "@/components/crm/busy";
   ```

   b) replace the line
   ```text
       <Suspense fallback={<main className="min-h-dvh bg-muted/40" aria-busy="true" />}>
   ```
   with
   ```text
       <Suspense fallback={<main className="min-h-dvh bg-muted/40"><Busy className="min-h-dvh" /></main>}>
   ```

   The resulting file's Git blob is 984efdbe649fb249a701b56ed11b78381d74f273.

40. Check whether `apps/web/src/app/[locale]/page.tsx` contains `import { LocaleSwitch } from "@/components/app/locale-switch";`; if so record Already Applied when its Git blob is 7e55c9d60c89395f219da89b42e80032c6c3576e, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/src/app/[locale]/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { setRequestLocale } from "next-intl/server";
   ```
   insert
   ```text
   import { LocaleSwitch } from "@/components/app/locale-switch";
   ```

   b) replace the lines
   ```text
         <Link href="/" locale={locale === "ar" ? "en" : "ar"} className={buttonVariants()}>
           {t("switch")}
         </Link>
   ```
   with
   ```text
         <LocaleSwitch />
   ```

   The resulting file's Git blob is 7e55c9d60c89395f219da89b42e80032c6c3576e.

41. Check whether `apps/web/src/app/actions/auth.ts` contains `/** Ends every session of this user on every device (Supabase global scope), then returns to sign-in`; if so record Already Applied when its Git blob is 6acbbfa78cbbcde4886652a7b6ae4dac11f2a651, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/src/app/actions/auth.ts), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     redirect({ href: "/sign-in", locale: localeOf(formData) });
   }

   ```
   insert
   ```text
   /** Ends every session of this user on every device (Supabase global scope), then returns to sign-in. */
   export async function signOutEverywhere(formData: FormData) {
     const supabase = await createClient();
     await supabase.auth.signOut({ scope: "global" });
     redirect({ href: "/sign-in", locale: localeOf(formData) });
   }

   ```

   The resulting file's Git blob is 6acbbfa78cbbcde4886652a7b6ae4dac11f2a651.

42. Check whether `apps/web/src/app/actions/crm.ts` contains `* The lead and task moves (advance_lead, convert_lead, assign_lead, reassign_lead, advance_task, ass`; if so record Already Applied when its Git blob is 30d46d085c2458467437852b4b703777f9324207, and otherwise stop and report. Otherwise make exactly these 5 edits (the FE-4 file apps/web/src/app/actions/crm.ts), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   "use server";

   ```
   insert
   ```text
   import { refresh } from "next/cache";
   ```

   b) replace the line
   ```text
   import { echo, parseInteractionForm, parseLeadForm, type WriteError, writeError } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { findCustomerDuplicates, findOwnRecent, findOwnRecentEvent, getCampaignState, getLeadState, getMergeTarget, getTaskState, getTenantCurrency } from "@/lib/crm";
   import {
     echo,
     normalizePhone,
     parseAssignForm,
     parseCampaignForm,
     parseCampaignMoveForm,
     parseConversionForm,
     parseConsentForm,
     parseContactForm,
     parseConvertForm,
     parseCustomerForm,
     parseDistributeForm,
     parseInteractionForm,
     parseLeadForm,
     parseMergeForm,
     parseMoveForm,
     parseNoteForm,
     parseTaskAssignForm,
     parseTaskForm,
     parseTaskMoveForm,
     type WriteError,
     writeError,
   } from "@/lib/crm-forms";
   ```

   c) replace the line
   ```text
   export type WriteState = { error: WriteError; values: Record<string, string> } | undefined;
   ```
   with
   ```text
   type Duplicate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };
   export type WriteState = { error: WriteError; values: Record<string, string>; duplicates?: Duplicate[] } | undefined;
   ```

   d) immediately after the lines
   ```text
     return redirect({ href: `/app/leads/${input.leadId}`, locale: localeOf(formData) });
   }

   ```
   insert
   ```text
   const MOVE_FIELDS = ["to", "closureReason", "reason"] as const;
   const ASSIGN_FIELDS = ["assignee", "reason"] as const;

   type Refusal = { code?: string | null; message?: string | null };

   /**
    * The lead and task moves (advance_lead, convert_lead, assign_lead, reassign_lead, advance_task, assign_task) carry no
    * idempotency key, so a refused move reads the record again before it answers. A lead that already holds what was asked is a replay of a request that went
    * through (a double submit, a retry after a lost reply): the page shows it as done. A lead that no longer holds what
    * the page showed changed meanwhile: stale. Anything else is the database's own refusal, sorted as usual.
    */
   async function settle<S>(state: Promise<S | null>, error: Refusal, done: (now: S) => boolean, unchanged: (now: S) => boolean): Promise<WriteError | null> {
     const now = await state;
     if (!now) return writeError(error);
     if (done(now)) return null;
     if (!unchanged(now)) return "stale";
     return writeError(error);
   }

   const leadPage = (leadId: string, formData: FormData) => redirect({ href: `/app/leads/${leadId}`, locale: localeOf(formData) });

   /** One step forward, or a closure with its reason code (CLOSE_LEAD); which one is the database's table's answer. */
   export async function moveLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, MOVE_FIELDS);
     const parsed = parseMoveForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("advance_lead", {
       p_lead_id: input.leadId,
       p_to_status: input.to,
       p_closure_reason_code: input.closureReasonCode ?? undefined,
       p_reason: input.reason ?? undefined,
     });
     if (error) {
       const refused = await settle(
         getLeadState(input.leadId),
         error,
         (lead) => lead.lead_status_code === input.to && (input.closureReasonCode === null || lead.closure_reason_code === input.closureReasonCode),
         (lead) => lead.lead_status_code === input.from,
       );
       if (refused) return { error: refused, values };
     }
     return leadPage(input.leadId, formData);
   }

   /** A won lead becomes its linked customer's (convert_lead); the customer must already be linked. */
   export async function convertLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["reason"]);
     const parsed = parseConvertForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("convert_lead", { p_lead_id: input.leadId, p_reason: input.reason ?? undefined });
     if (error) {
       const refused = await settle(
         getLeadState(input.leadId),
         error,
         (lead) => lead.lead_status_code === "converted",
         (lead) => lead.lead_status_code === "won",
       );
       if (refused) return { error: refused, values };
     }
     return leadPage(input.leadId, formData);
   }

   /** The first handler of a new lead (assign_lead, ASSIGN_LEAD) or a new one for a lead in work (reassign_lead, REASSIGN_LEAD). */
   export async function assignLead(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ASSIGN_FIELDS);
     const parsed = parseAssignForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const args = { p_lead_id: input.leadId, p_assignee_user_id: input.assigneeId, p_reason: input.reason ?? undefined };
     const { error } = await supabase.rpc(input.current ? "reassign_lead" : "assign_lead", args);
     if (error) {
       const refused = await settle(
         getLeadState(input.leadId),
         error,
         (lead) => lead.assigned_user_id === input.assigneeId,
         (lead) => lead.assigned_user_id === input.current,
       );
       if (refused) return { error: refused, values };
     }
     return leadPage(input.leadId, formData);
   }

   /**
    * A round-robin distribution: assign_lead_round_robin once per chosen lead, in order, so the database hands each one to
    * the eligible handler of its branch and department who was assigned least recently. A lead that is no longer new was
    * taken meanwhile (or by an earlier send of this same form) and is skipped. Of the other refusals the first is kept, a
    * missing handler before any other; the leads that went through stay assigned and the inbox shows the rest again.
    */
   export async function distributeLeads(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseDistributeForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     let refused: WriteError | null = null;
     for (const leadId of parsed.value) {
       const { error } = await supabase.rpc("assign_lead_round_robin", { p_lead_id: leadId });
       if (!error || error.message?.includes("not in new status")) continue;
       const kind = writeError(error);
       if (!refused || kind === "noHandler") refused = kind;
     }
     if (refused) {
       refresh();
       return { error: refused, values: {} };
     }
     return redirect({ href: "/app/leads", locale: localeOf(formData) });
   }

   const TASK_FIELDS = ["title", "taskType", "priority", "description", "dueAt", "owner"] as const;

   /** Back to the page the task form sits on (validated by backPath: the task list, a lead or a customer). */
   const taskReturn = (back: string, formData: FormData) => redirect({ href: back, locale: localeOf(formData) });

   /**
    * A new task (create_task, CREATE_TASK), owned by the caller unless an ASSIGN_TASK holder names someone; the owner's
    * department and branch come from their placement. Keyless, so a replay of a create that went through (replaySince)
    * returns without a second task.
    */
   export async function createTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, TASK_FIELDS);
     const parsed = parseTaskForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const match = { title: input.title, task_type_code: input.typeCode, related_entity_type: input.relatedType, related_entity_id: input.relatedId };
     if (input.since && (await findOwnRecent("tasks", input.since, match))) return taskReturn(input.back, formData);
     const { error } = await supabase.rpc("create_task", {
       p_title: input.title,
       p_task_type_code: input.typeCode,
       p_owner_user_id: input.ownerId ?? undefined,
       p_priority_code: input.priorityCode ?? undefined,
       p_description: input.description ?? undefined,
       p_due_at: input.dueAt ?? undefined,
       p_related_entity_type: input.relatedType ?? undefined,
       p_related_entity_id: input.relatedId ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     return taskReturn(input.back, formData);
   }

   /** Start, complete or cancel a task (advance_task, COMPLETE_TASK); the database's table lists the moves. */
   export async function advanceTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["reason"]);
     const parsed = parseTaskMoveForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("advance_task", { p_task_id: input.taskId, p_to_status: input.to, p_reason: input.reason ?? undefined });
     if (error) {
       const refused = await settle(
         getTaskState(input.taskId),
         error,
         (task) => task.task_status_code === input.to,
         (task) => task.task_status_code === input.from,
       );
       if (refused) return { error: refused, values };
     }
     return taskReturn(input.back, formData);
   }

   /** Hand a task to another person (assign_task, ASSIGN_TASK); the department and branch follow the new owner. */
   export async function assignTask(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["owner", "reason"]);
     const parsed = parseTaskAssignForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("assign_task", { p_task_id: input.taskId, p_owner_user_id: input.ownerId, p_reason: input.reason ?? undefined });
     if (error) {
       const refused = await settle(
         getTaskState(input.taskId),
         error,
         (task) => task.owner_user_id === input.ownerId,
         (task) => task.owner_user_id === input.current,
       );
       if (refused) return { error: refused, values };
     }
     return taskReturn(input.back, formData);
   }

   const CUSTOMER_FIELDS = ["customerType", "fullName", "primaryPhone", "primaryEmail", "whatsapp", "preferredContact", "marketingOptIn"] as const;
   const CONTACT_FIELDS = ["contactType", "contactValue", "isPrimary"] as const;
   const NOTE_FIELDS = ["noteText", "isPinned", "isConfidential"] as const;
   const CONSENT_FIELDS = ["consentStatus", "consentChannel", "evidence"] as const;

   const customerPage = (customerId: string, formData: FormData) => redirect({ href: `/app/customers/${customerId}`, locale: localeOf(formData) });

   /**
    * A new customer (create_customer, CREATE_CUSTOMER). Before it writes, the people already holding the phone, email or
    * WhatsApp number are shown, and the form must be sent again with "create anyway" to add one more; the database itself
    * refuses a second customer on the same primary phone unless that is set. A replay of a create that went through
    * (replaySince) opens the customer it made instead of making a second.
    */
   export async function createCustomer(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, CUSTOMER_FIELDS);
     const parsed = parseCustomerForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     if (input.since) {
       const made = await findOwnRecent("customers", input.since, { full_name: input.fullName, primary_phone: input.phone && normalizePhone(input.phone) });
       if (made) return customerPage(made, formData);
     }
     if (!input.allowDuplicate) {
       const duplicates = await findCustomerDuplicates(input);
       // Fail closed: the database refuses only a second primary phone, so without this answer an email or WhatsApp
       // duplicate would pass unseen. An unreadable answer stops the create; the form keeps what was typed.
       if (duplicates === null) return { error: "failed", values };
       if (duplicates.length) return { error: "duplicate", values, duplicates };
     }
     const { data, error } = await supabase.rpc("create_customer", {
       p_customer_type_code: input.typeCode,
       p_full_name: input.fullName,
       p_primary_phone: input.phone ?? undefined,
       p_primary_email: input.email ?? undefined,
       p_whatsapp: input.whatsapp ?? undefined,
       p_preferred_contact_method_code: input.preferredContactCode ?? undefined,
       p_marketing_opt_in: input.marketingOptIn,
       p_allow_duplicate: input.allowDuplicate,
     });
     if (error || !data) {
       const refused = writeError(error);
       // Someone took the phone between the check and the write: show who.
       if (refused === "duplicate") return { error: refused, values, duplicates: (await findCustomerDuplicates(input)) ?? [] };
       return { error: refused, values };
     }
     return customerPage(data, formData);
   }

   /**
    * One more phone, email or profile for a customer (add_customer_contact_method). The database refuses the same value
    * twice for one customer; that refusal is the end state the form asked for, so it reads as done, not as an error.
    */
   export async function addContactMethod(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, CONTACT_FIELDS);
     const parsed = parseContactForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("add_customer_contact_method", {
       p_customer_id: input.customerId,
       p_contact_method_type_code: input.typeCode,
       p_value: input.value,
       p_is_primary: input.isPrimary,
     });
     if (error && !(error.code === "23505" && error.message.includes("already recorded for the customer"))) return { error: writeError(error), values };
     return customerPage(input.customerId, formData);
   }

   /** A note on a customer (add_customer_note); a confidential one is shown only to its writer and to tenant-wide readers. */
   export async function addCustomerNote(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, NOTE_FIELDS);
     const parsed = parseNoteForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     if (input.since && (await findOwnRecent("customer_notes", input.since, { customer_id: input.customerId, note_text: input.text }))) {
       return customerPage(input.customerId, formData);
     }
     const { error } = await supabase.rpc("add_customer_note", {
       p_customer_id: input.customerId,
       p_note_text: input.text,
       p_is_pinned: input.isPinned,
       p_is_confidential: input.isConfidential,
     });
     if (error) return { error: writeError(error), values };
     return customerPage(input.customerId, formData);
   }

   /**
    * The customer's answer on advertising data use (record_customer_consent). Each decision is a new row and the latest per
    * purpose and channel counts; the database takes only ad_user_data, granted or denied, and no decision for a merged
    * customer.
    */
   export async function recordConsent(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, CONSENT_FIELDS);
     const parsed = parseConsentForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const same = { customer_id: input.customerId, purpose_code: input.purposeCode, channel_code: input.channelCode, consent_status_code: input.statusCode };
     if (input.since && (await findOwnRecent("customer_consents", input.since, same))) return customerPage(input.customerId, formData);
     const { error } = await supabase.rpc("record_customer_consent", {
       p_customer_id: input.customerId,
       p_purpose_code: input.purposeCode,
       p_consent_status_code: input.statusCode,
       p_channel_code: input.channelCode,
       p_evidence: input.evidence ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     return customerPage(input.customerId, formData);
   }

   const MERGE_FIELDS = ["targetId", "reason"] as const;

   /**
    * Two records of one person become one (merge_customer_identity, MERGE_CUSTOMER_IDENTITY): the source is archived into
    * the target. It carries no idempotency key, so a refused merge reads where the source went: already into this target
    * is a replay of a merge that went through, and the page moves on to the target as it would have.
    */
   export async function mergeCustomer(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, MERGE_FIELDS);
     const parsed = parseMergeForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("merge_customer_identity", {
       p_source_customer_id: input.sourceId,
       p_target_customer_id: input.targetId,
       p_reason: input.reason,
     });
     if (error && (await getMergeTarget(input.sourceId)) !== input.targetId) return { error: writeError(error), values };
     return customerPage(input.targetId, formData);
   }

   ```

   e) immediately after the lines
   ```text
     return redirect({ href: "/app", locale: localeOf(formData) });
   }
   ```
   insert
   ```text

   const CAMPAIGN_FIELDS = ["campaignName", "platform", "externalId", "startedAt"] as const;
   const CONVERSION_FIELDS = ["conversionType", "campaign", "conversionValue", "conversionAt"] as const;

   const marketingPage = (formData: FormData) => redirect({ href: "/app/marketing", locale: localeOf(formData) });

   /**
    * A marketing campaign (create_marketing_campaign, MANAGE_MARKETING_CAMPAIGN). Keyless and its table has no creator
    * column, so a replay of a create that went through is found by the caller's own campaign event since the page loaded.
    * The database refuses an external id the tenant already recorded (23505, shown as a duplicate).
    */
   export async function createCampaign(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, CAMPAIGN_FIELDS);
     const parsed = parseCampaignForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const same = { campaign_name: input.name, platform_code: input.platformCode, external_campaign_id: input.externalId };
     if (input.since && (await findOwnRecentEvent("marketing_campaign_created", input.since, same))) return marketingPage(formData);
     const { error } = await supabase.rpc("create_marketing_campaign", {
       p_campaign_name: input.name,
       p_platform_code: input.platformCode,
       p_external_campaign_id: input.externalId ?? undefined,
       p_started_at: input.startedAt ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     return marketingPage(formData);
   }

   /** Run, pause, end or archive a campaign (advance_marketing_campaign); the database's table lists the moves. */
   export async function advanceCampaign(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["reason"]);
     const parsed = parseCampaignMoveForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("advance_marketing_campaign", { p_campaign_id: input.campaignId, p_to_status: input.to, p_reason: input.reason ?? undefined });
     if (error) {
       const refused = await settle(
         getCampaignState(input.campaignId),
         error,
         (campaign) => campaign.status_code === input.to,
         (campaign) => campaign.status_code === input.from,
       );
       if (refused) return { error: refused, values };
     }
     return marketingPage(formData);
   }

   /**
    * A lead's ad conversion (record_offline_conversion, MANAGE_MARKETING_CAMPAIGN): a qualified call or lead. The currency
    * is the company's and the ad click is the one the lead already holds, both read here as the caller, never taken from
    * the browser. It is recorded only: nothing is sent to an ad platform. A replay since the page loaded writes nothing.
    */
   export async function recordConversion(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, CONVERSION_FIELDS);
     const parsed = parseConversionForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const same = { conversion_event_type_code: input.typeCode, lead_id: input.leadId };
     if (input.since && (await findOwnRecentEvent("offline_conversion_created", input.since, same))) return leadPage(input.leadId, formData);
     const lead = await getLeadState(input.leadId);
     if (!lead) return { error: "denied", values };
     const currency = input.value === null ? null : await getTenantCurrency();
     if (input.value !== null && !currency) return { error: "invalid", values };
     const { error } = await supabase.rpc("record_offline_conversion", {
       p_conversion_event_type_code: input.typeCode,
       p_lead_id: input.leadId,
       p_attribution_click_id: lead.attribution_click_id ?? undefined,
       p_marketing_campaign_id: input.campaignId ?? undefined,
       p_conversion_value: input.value ?? undefined,
       p_currency_code: currency ?? undefined,
       p_conversion_at: input.conversionAt ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     return leadPage(input.leadId, formData);
   }
   ```

   The resulting file's Git blob is 30d46d085c2458467437852b4b703777f9324207.

43. Check whether `apps/web/src/app/globals.css` contains `/* Inter for Latin text and digits, Noto Sans Arabic for Arabic (next/font variables on <html>). */`; if so record Already Applied when its Git blob is 2c41ca7ff3a6dee1888d752eb69a2a7721fdc352, and otherwise stop and report. Otherwise make exactly these 11 edits (the FE-4 file apps/web/src/app/globals.css), each matched once, and change nothing else:

   a) replace the line
   ```text
     --font-sans: var(--font-sans);
   ```
   with
   ```text
     /* Inter for Latin text and digits, Noto Sans Arabic for Arabic (next/font variables on <html>). */
     --font-sans: var(--font-inter), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
   ```

   b) replace the line
   ```text
     --font-heading: var(--font-sans);
   ```
   with
   ```text
     --font-heading: var(--font-inter), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
   ```

   c) immediately after the line
   ```text
   :root {
   ```
   insert
   ```text
     /* Native controls and scrollbars follow the theme (Web Interface Guidelines, dark mode). */
     color-scheme: light;
     /* FE-SPEC section 3: Tailwind slate neutrals with a blue-700 brand; every pair meets WCAG AA (axe). */
   ```

   d) replace the line
   ```text
     --foreground: oklch(0.145 0 0);
   ```
   with
   ```text
     --foreground: oklch(0.129 0.042 264.695);
   ```

   e) replace the line
   ```text
     --card-foreground: oklch(0.145 0 0);
   ```
   with
   ```text
     --card-foreground: oklch(0.129 0.042 264.695);
   ```

   f) replace the lines
   ```text
     --popover-foreground: oklch(0.145 0 0);
     --primary: oklch(0.205 0 0);
     --primary-foreground: oklch(0.985 0 0);
     --secondary: oklch(0.97 0 0);
     --secondary-foreground: oklch(0.205 0 0);
     --muted: oklch(0.97 0 0);
     --muted-foreground: oklch(0.556 0 0);
     --accent: oklch(0.97 0 0);
     --accent-foreground: oklch(0.205 0 0);
   ```
   with
   ```text
     --popover-foreground: oklch(0.129 0.042 264.695);
     --primary: oklch(0.488 0.243 264.376);
     --primary-foreground: oklch(1 0 0);
     --secondary: oklch(0.968 0.007 247.896);
     --secondary-foreground: oklch(0.208 0.042 265.755);
     --muted: oklch(0.968 0.007 247.896);
     --muted-foreground: oklch(0.446 0.043 257.281);
     --accent: oklch(0.97 0.014 254.604);
     --accent-foreground: oklch(0.379 0.146 265.522);
   ```

   g) replace the lines
   ```text
     --border: oklch(0.922 0 0);
     --input: oklch(0.922 0 0);
     --ring: oklch(0.708 0 0);
     --chart-1: oklch(0.87 0 0);
     --chart-2: oklch(0.556 0 0);
     --chart-3: oklch(0.439 0 0);
     --chart-4: oklch(0.371 0 0);
     --chart-5: oklch(0.269 0 0);
   ```
   with
   ```text
     --border: oklch(0.929 0.013 255.508);
     --input: oklch(0.929 0.013 255.508);
     --ring: oklch(0.623 0.214 259.815);
     --chart-1: oklch(0.488 0.243 264.376);
     --chart-2: oklch(0.623 0.214 259.815);
     --chart-3: oklch(0.707 0.165 254.624);
     --chart-4: oklch(0.809 0.105 251.813);
     --chart-5: oklch(0.882 0.059 254.128);
   ```

   h) replace the lines
   ```text
     --sidebar: oklch(0.985 0 0);
     --sidebar-foreground: oklch(0.145 0 0);
     --sidebar-primary: oklch(0.205 0 0);
     --sidebar-primary-foreground: oklch(0.985 0 0);
     --sidebar-accent: oklch(0.97 0 0);
     --sidebar-accent-foreground: oklch(0.205 0 0);
     --sidebar-border: oklch(0.922 0 0);
     --sidebar-ring: oklch(0.708 0 0);
   ```
   with
   ```text
     --sidebar: oklch(1 0 0);
     --sidebar-foreground: oklch(0.372 0.044 257.287);
     --sidebar-primary: oklch(0.488 0.243 264.376);
     --sidebar-primary-foreground: oklch(1 0 0);
     --sidebar-accent: oklch(0.97 0.014 254.604);
     --sidebar-accent-foreground: oklch(0.424 0.199 265.638);
     --sidebar-border: oklch(0.929 0.013 255.508);
     --sidebar-ring: oklch(0.623 0.214 259.815);
   ```

   i) replace the lines
   ```text
     --background: oklch(0.145 0 0);
     --foreground: oklch(0.985 0 0);
     --card: oklch(0.205 0 0);
     --card-foreground: oklch(0.985 0 0);
     --popover: oklch(0.205 0 0);
     --popover-foreground: oklch(0.985 0 0);
     --primary: oklch(0.922 0 0);
     --primary-foreground: oklch(0.205 0 0);
     --secondary: oklch(0.269 0 0);
     --secondary-foreground: oklch(0.985 0 0);
     --muted: oklch(0.269 0 0);
     --muted-foreground: oklch(0.708 0 0);
     --accent: oklch(0.269 0 0);
     --accent-foreground: oklch(0.985 0 0);
   ```
   with
   ```text
     color-scheme: dark;
     /* Dark primary is blue-400 under slate-950 text: blue-500 under white text is under 4.5:1. */
     --background: oklch(0.129 0.042 264.695);
     --foreground: oklch(0.984 0.003 247.858);
     --card: oklch(0.208 0.042 265.755);
     --card-foreground: oklch(0.984 0.003 247.858);
     --popover: oklch(0.208 0.042 265.755);
     --popover-foreground: oklch(0.984 0.003 247.858);
     --primary: oklch(0.707 0.165 254.624);
     --primary-foreground: oklch(0.129 0.042 264.695);
     --secondary: oklch(0.279 0.041 260.031);
     --secondary-foreground: oklch(0.984 0.003 247.858);
     --muted: oklch(0.279 0.041 260.031);
     --muted-foreground: oklch(0.704 0.04 256.788);
     --accent: oklch(0.279 0.041 260.031);
     --accent-foreground: oklch(0.984 0.003 247.858);
   ```

   j) replace the lines
   ```text
     --ring: oklch(0.556 0 0);
     --chart-1: oklch(0.87 0 0);
     --chart-2: oklch(0.556 0 0);
     --chart-3: oklch(0.439 0 0);
     --chart-4: oklch(0.371 0 0);
     --chart-5: oklch(0.269 0 0);
     --sidebar: oklch(0.205 0 0);
     --sidebar-foreground: oklch(0.985 0 0);
     --sidebar-primary: oklch(0.488 0.243 264.376);
     --sidebar-primary-foreground: oklch(0.985 0 0);
     --sidebar-accent: oklch(0.269 0 0);
     --sidebar-accent-foreground: oklch(0.985 0 0);
   ```
   with
   ```text
     --ring: oklch(0.623 0.214 259.815);
     --chart-1: oklch(0.707 0.165 254.624);
     --chart-2: oklch(0.623 0.214 259.815);
     --chart-3: oklch(0.546 0.245 262.881);
     --chart-4: oklch(0.488 0.243 264.376);
     --chart-5: oklch(0.424 0.199 265.638);
     --sidebar: oklch(0.208 0.042 265.755);
     --sidebar-foreground: oklch(0.869 0.022 252.894);
     --sidebar-primary: oklch(0.707 0.165 254.624);
     --sidebar-primary-foreground: oklch(0.129 0.042 264.695);
     --sidebar-accent: oklch(0.279 0.041 260.031);
     --sidebar-accent-foreground: oklch(0.984 0.003 247.858);
   ```

   k) replace the line
   ```text
     --sidebar-ring: oklch(0.556 0 0);
   ```
   with
   ```text
     --sidebar-ring: oklch(0.623 0.214 259.815);
   ```

   The resulting file's Git blob is 2c41ca7ff3a6dee1888d752eb69a2a7721fdc352.

44. Check whether `apps/web/src/app/icon.svg` contains `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill`; if so record Already Applied when its Git blob is 3588173438111d2a7883e048d1ad521a6f4923b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/src/app/icon.svg), and change nothing else:

   ```text
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1e293b"/><circle cx="16" cy="16" r="8" fill="none" stroke="#f8fafc" stroke-width="3.5"/></svg>
   ```

   The resulting file's Git blob is 3588173438111d2a7883e048d1ad521a6f4923b9.

45. Check whether `apps/web/messages/ar.json` contains `"campaignStatus": {`; if so record Already Applied when its Git blob is a0ec0315e781fd79a07c444a32970a8017ad9809, and otherwise stop and report. Otherwise make exactly these 7 edits (the FE-4 file apps/web/messages/ar.json), each matched once, and change nothing else:

   a) replace the lines
   ```text
       "subtitle": "إدارة العملاء",
       "switch": "English",
   ```
   with
   ```text
       "subtitle": "إدارة العملاء",
   ```

   b) replace the line
   ```text
       "claimFailed": "تعذّر التحقق الآن. حاول مرة أخرى."
   ```
   with
   ```text
       "claimFailed": "تعذّر التحقق الآن. حاول مرة أخرى.",
       "skip": "تخطَّ إلى المحتوى",
       "loadingPage": "جارٍ التحميل…"
   ```

   c) replace the lines
   ```text
       "customers": "العملاء",
       "leads": "الفرص"
   ```
   with
   ```text
       "customers": "العملاء",
       "leads": "الفرص",
       "settings": "الإعدادات",
       "tasks": "المهام",
       "openTasks": "{count, plural, zero {لا مهام مفتوحة} one {مهمة مفتوحة واحدة} two {مهمتان مفتوحتان} few {# مهام مفتوحة} many {# مهمة مفتوحة} other {# مهمة مفتوحة}}",
       "marketing": "التسويق"
   ```

   d) replace the line
   ```text
         "lead_sla_warning": "تنبيه وقت الاستجابة"
   ```
   with
   ```text
         "lead_sla_warning": "تنبيه وقت الاستجابة",
         "task_created": "إنشاء مهمة",
         "task_assigned": "تسليم مهمة",
         "task_completed": "إنجاز مهمة",
         "task_cancelled": "إلغاء مهمة",
         "task_overdue": "مهمة متأخرة"
   ```

   e) replace the line
   ```text
           "failed": "تعذّر الحفظ الآن. حاول مرة أخرى."
   ```
   with
   ```text
           "failed": "تعذّر الحفظ الآن. حاول مرة أخرى.",
           "stale": "تغيّر هذا السجل منذ تحميل الصفحة. أعد التحميل لرؤيته.",
           "duplicate": "يوجد عميل بهذه البيانات بالفعل.",
           "noHandler": "لا يوجد الآن من يستطيع استلام هذا العميل المحتمل في فرعه وقسمه."
         },
         "newCustomer": "عميل جديد",
         "createCustomer": "إنشاء العميل",
         "duplicatesTitle": "هؤلاء العملاء لديهم البيانات نفسها بالفعل",
         "createAnyway": "إنشاء عميل منفصل على أي حال",
         "createAnywayHint": "فقط إذا كان شخصًا مختلفًا؛ وإلا فافتح العميل الموجود أعلاه.",
         "contactType": "نوع وسيلة التواصل",
         "contactValue": "القيمة",
         "makePrimary": "اجعلها الأساسية من نوعها",
         "addContact": "إضافة وسيلة تواصل",
         "noteText": "الملاحظة",
         "pin": "تثبيت في الأعلى",
         "confidentialHint": "لا يراها إلا أنت والموظفون الذين يطّلعون على الشركة كلها.",
         "addNote": "إضافة ملاحظة",
         "consentHint": "قرار العميل نفسه بشأن استخدام بياناته لقياس الإعلانات.",
         "consentDecision": "القرار",
         "consentChannel": "عن طريق",
         "evidence": "الدليل (اختياري)",
         "recordConsent": "تسجيل القرار",
         "signal": {
           "phone": "الهاتف",
           "email": "البريد الإلكتروني",
           "whatsapp": "واتساب",
           "passport_number": "رقم جواز السفر",
           "official_document_number": "رقم الوثيقة الرسمية"
         }
       },
       "work": {
         "title": "العمل",
         "readiness": "جاهزية الحجز",
         "ready": {
           "ready": "جاهز للحجز",
           "lead_archived": "مؤرشف",
           "lead_closed_negative": "أُغلق دون بيع",
           "no_customer_linked": "لا يوجد عميل مرتبط"
         },
         "firstHandler": "أول من تولاه",
         "firstAssigned": "أول إسناد",
         "assignments": "عدد مرات الإسناد",
         "moveTo": "نقل إلى {status}",
         "close": "إغلاق الفرصة",
         "closeAs": "إغلاق كـ",
         "note": "ملاحظة (اختيارية)",
         "convert": "تحويل إلى عميل",
         "convertHint": "يحوّل هذه الفرصة الرابحة إلى {name}.",
         "needsCustomer": "اربط عميلًا بهذه الفرصة قبل تحويلها.",
         "assign": "إسناد",
         "reassign": "إعادة إسناد",
         "handler": "المسؤول",
         "contactHint": "سجّل تواصلًا أدناه لتصبح هذه الفرصة «تم التواصل».",
         "nothing": "لا يوجد ما تفعله على هذه الفرصة.",
         "finished": "انتهى العمل على هذه الفرصة.",
         "why": "السبب",
         "history": "سجل الإسناد",
         "current": "حالي",
         "ended": "انتهى"
       },
       "newCustomer": "عميل جديد",
       "tasks": {
         "title": "المهام",
         "label": "عروض المهام",
         "views": {
           "mine": "مهامي",
           "all": "كل المفتوحة",
           "done": "المنتهية"
         },
         "count": "{count, plural, =0 {لا مهام} one {مهمة واحدة} two {مهمتان} few {# مهام} many {# مهمة} other {# مهمة}}",
         "shown": "عرض أول {shown} من {total} مهمة",
         "empty": {
           "mine": "لا توجد لديك مهام مفتوحة.",
           "all": "لا توجد مهام مفتوحة يمكنك رؤيتها.",
           "done": "لا توجد مهام منتهية بعد."
         },
         "group": {
           "overdue": "متأخرة",
           "today": "اليوم",
           "tomorrow": "غدًا",
           "week": "هذا الأسبوع",
           "later": "لاحقًا",
           "none": "بلا موعد",
           "done": "منتهية"
         },
         "new": "مهمة جديدة",
         "add": "إضافة مهمة",
         "name": "المهمة",
         "type": "النوع",
         "details": "التفاصيل",
         "due": "الموعد",
         "dueHint": "بتوقيت القاهرة",
         "owner": "المسؤول",
         "me": "أنا",
         "linkedTo": "مرتبطة بـ",
         "hidden": "سجل لا يمكنك فتحه",
         "none": "لا توجد مهام هنا بعد.",
         "finishedAt": "انتهت",
         "note": "ملاحظة (اختيارية)",
         "handOver": "تسليم",
         "handOverTo": "المسؤول الجديد",
         "moves": "إجراءات المهمة",
         "move": {
           "in_progress": "بدء",
           "completed": "إنجاز",
           "cancelled": "إلغاء المهمة"
   ```

   f) immediately after the lines
   ```text
           "cancelled": "إلغاء المهمة"
         }
   ```
   insert
   ```text
       },
       "taskStatus": {
         "open": "مفتوحة",
         "in_progress": "قيد التنفيذ",
         "overdue": "متأخرة",
         "completed": "منجزة",
         "cancelled": "ملغاة"
       },
       "taskType": {
         "call_customer": "الاتصال بالعميل",
         "send_quotation": "إرسال عرض سعر",
         "issue_ticket": "إصدار تذكرة",
         "verify_passport": "التحقق من جواز السفر",
         "collect_payment": "تحصيل دفعة",
         "approve_refund": "اعتماد استرداد",
         "follow_up": "متابعة",
         "upload_document": "رفع مستند",
         "review_booking": "مراجعة حجز",
         "resolve_complaint": "حل شكوى",
         "other": "أخرى"
       },
       "routing": {
         "title": "{count, plural, one {عميل محتمل جديد ينتظر مسؤولًا} two {عميلان محتملان جديدان ينتظران مسؤولًا} few {# عملاء محتملين جدد ينتظرون مسؤولًا} many {# عميلًا محتملًا جديدًا ينتظرون مسؤولًا} other {# عميل محتمل جديد ينتظر مسؤولًا} zero {لا يوجد عملاء محتملون ينتظرون}}",
         "hint": "اختر العملاء المحتملين لتوزيعهم. يذهب كل منهم إلى الموظف في فرعه وقسمه الذي أُسند إليه آخر عميل منذ أطول وقت.",
         "send": "توزيع"
       },
       "merge": {
         "duplicates": "سجلات مكررة محتملة",
         "title": "الدمج في سجل آخر",
         "target": "السجل الذي يبقى",
         "confirm": "أرشفة {name} ونقل سجله إلى السجل المختار أعلاه",
         "hint": "لا يمكن التراجع عن ذلك من التطبيق.",
         "send": "دمج"
   ```

   g) immediately after the line
   ```text
       "retry": "حاول مرة أخرى"
   ```
   insert
   ```text
     },
     "Settings": {
       "title": "الإعدادات",
       "profile": "الملف الشخصي",
       "profileHint": "يحتفظ المسؤول بهذه البيانات. اطلب منه تغيير أي شيء هنا.",
       "name": "الاسم",
       "email": "البريد الإلكتروني",
       "phone": "الهاتف",
       "company": "الشركة",
       "roles": "الأدوار",
       "none": "غير محدد",
       "language": "اللغة",
       "languageHint": "يفتح التطبيق باللغة التي اخترتها آخر مرة.",
       "security": "الأمان",
       "twoStep": "التحقق بخطوتين",
       "twoStepOn": "مفعّل",
       "twoStepOff": "غير مفعّل",
       "thisSession": "هذه الجلسة",
       "sessionVerified": "تم التحقق بتطبيق المصادقة",
       "sessionPassword": "كلمة المرور فقط",
       "twoStepRequired": "دورك يتطلب التحقق بخطوتين.",
       "sessions": "الأجهزة",
       "sessionsHint": "سجّل الخروج من كل الأجهزة، مثلاً بعد فقدان هاتف أو حاسوب.",
       "signOutEverywhere": "تسجيل الخروج من كل الأجهزة",
       "role": {
         "owner": "المالك",
         "ceo": "الرئيس التنفيذي",
         "branch_manager": "مدير الفرع",
         "department_manager": "مدير القسم",
         "finance_manager": "المدير المالي",
         "senior_employee": "موظف أول",
         "employee": "موظف",
         "trainee": "متدرب",
         "system_administrator": "مسؤول النظام"
       }
     },
     "Shell": {
       "brand": "أورفيون",
       "product": "إدارة علاقات عملاء السفر",
       "toggleSidebar": "إظهار القائمة أو إخفاؤها",
       "groupOverview": "نظرة عامة",
       "groupCrm": "إدارة العملاء",
       "theme": "التبديل بين الوضع الفاتح والداكن",
       "groupMarketing": "التسويق"
     },
     "Kpi": {
       "heading": "نظرة سريعة",
       "openLeads": "العملاء المحتملون المفتوحون",
       "mine": "{count} مسندة إليك",
       "pipeline": "قيمة خط المبيعات",
       "pipelineHint": "القيمة المتوقعة للفرص المفتوحة",
       "winRate": "نسبة الفوز",
       "winRateHint": "{won} فوز من {closed} مغلقة",
       "noClosed": "لا توجد فرص مغلقة بعد",
       "mySales": "مبيعاتي هذا الشهر",
       "mySalesHint": "{count, plural, =0 {لم يُبع أي بند بعد} one {بند واحد مباع} two {بندان مباعان} few {# بنود مباعة} many {# بندًا مباعًا} other {# بند مباع}}"
     },
     "Appearance": {
       "title": "المظهر",
       "hint": "يُحفظ على هذا الجهاز. خيار النظام يتبع إعداد جهازك.",
       "light": "فاتح",
       "dark": "داكن",
       "system": "النظام"
     },
     "Marketing": {
       "title": "التسويق",
       "intro": "حملاتك الإعلانية، والمكالمات التي تجلبها مصنّفة حسب جودتها. تُحفظ التحويلات هنا، وإرسالها إلى Google Ads يأتي في خطوة لاحقة.",
       "campaigns": "الحملات",
       "count": "{count, plural, =0 {لا حملات} one {حملة واحدة} two {حملتان} few {# حملات} many {# حملة} other {# حملة}}",
       "empty": "لا حملات بعد. أضف حملة Google Ads التي تجلب مكالماتك.",
       "new": "حملة جديدة",
       "create": "إضافة الحملة",
       "name": "اسم الحملة",
       "platform": "المنصة",
       "externalId": "معرّف الحملة في المنصة",
       "externalIdHint": "اختياري. المعرّف الذي تعرضه منصة الإعلانات لتتطابق تقاريرها.",
       "startedAt": "تاريخ البدء",
       "startedHint": "بتوقيت القاهرة",
       "status": "الحالة",
       "campaignStatus": {
         "draft": "مسودة",
         "active": "نشطة",
         "paused": "متوقفة مؤقتًا",
         "ended": "منتهية",
         "archived": "مؤرشفة"
       },
       "platformCode": {
         "google_ads": "Google Ads",
         "meta_ads": "Meta Ads",
         "whatsapp_cloud_api": "واتساب",
         "website": "الموقع الإلكتروني",
         "manual": "يدوي",
         "other": "أخرى"
       },
       "moves": "حالة الحملة",
       "move": {
         "active": "تشغيل",
         "paused": "إيقاف مؤقت",
         "ended": "إنهاء",
         "archived": "أرشفة"
       },
       "conversions": "أحدث التحويلات",
       "conversionsEmpty": "لم تُسجَّل تحويلات بعد.",
       "conversionType": {
         "qualified_phone_call": "مكالمة مؤهلة",
         "qualified_lead": "فرصة مؤهلة",
         "booking_created": "حجز جديد",
         "payment_received": "دفعة مستلمة",
         "ticket_issued": "تذكرة صادرة"
       },
       "delivery": {
         "pending": "بانتظار الإرسال",
         "sent": "أُرسل",
         "failed": "فشل",
         "retried": "أُعيدت المحاولة",
         "ingested": "قبلته المنصة",
         "none": "لم يُرسَل"
       },
       "sentTo": "الإرسال إلى المنصة",
       "type": "النوع",
       "value": "القيمة",
       "when": "التوقيت",
       "lead": "الفرصة",
       "openLead": "فتح الفرصة",
       "conversionAt": "وقت المكالمة",
       "campaign": "الحملة",
       "noCampaign": "بدون حملة",
       "record": "تسجيل التحويل",
       "recordTitle": "جودة المكالمة لـ Google Ads",
       "recordHint": "علِّم المكالمة الجيدة ليتعلّم Google Ads أي الإعلانات تجلب عملاء حقيقيين. القيمة بعملة {currency}.",
       "recorded": "المسجّل لهذه الفرصة",
       "clickLinked": "مرتبط بنقرة الإعلان",
       "duplicate": "توجد حملة بمعرّف المنصة نفسه.",
       "logCall": "تسجيل مكالمة",
       "callHint": "مكالمة من إعلان: رقم المتصل مطلوب لمتابعة الفرصة.",
       "noAccess": "قسم التسويق متاح لمن يملك صلاحية التسويق. اطلبها من المسؤول إن احتجت إليها."
   ```

   The resulting file's Git blob is a0ec0315e781fd79a07c444a32970a8017ad9809.

46. Check whether `apps/web/messages/en.json` contains `"claimFailed": "Could not check right now. Try again.",`; if so record Already Applied when its Git blob is 871d1044b9f2e9741fac7450efd270e5eaaae489, and otherwise stop and report. Otherwise make exactly these 7 edits (the FE-4 file apps/web/messages/en.json), each matched once, and change nothing else:

   a) replace the lines
   ```text
       "subtitle": "Customer management",
       "switch": "العربية",
   ```
   with
   ```text
       "subtitle": "Customer management",
   ```

   b) replace the line
   ```text
       "claimFailed": "Could not check right now. Try again."
   ```
   with
   ```text
       "claimFailed": "Could not check right now. Try again.",
       "skip": "Skip to content",
       "loadingPage": "Loading…"
   ```

   c) replace the lines
   ```text
       "customers": "Customers",
       "leads": "Leads"
   ```
   with
   ```text
       "customers": "Customers",
       "leads": "Leads",
       "settings": "Settings",
       "tasks": "Tasks",
       "openTasks": "{count, plural, one {# open task} other {# open tasks}}",
       "marketing": "Marketing"
   ```

   d) replace the line
   ```text
         "lead_sla_warning": "Response time warning"
   ```
   with
   ```text
         "lead_sla_warning": "Response time warning",
         "task_created": "Task created",
         "task_assigned": "Task handed over",
         "task_completed": "Task completed",
         "task_cancelled": "Task cancelled",
         "task_overdue": "Task overdue"
   ```

   e) replace the line
   ```text
           "failed": "Could not save right now. Try again."
   ```
   with
   ```text
           "failed": "Could not save right now. Try again.",
           "stale": "This record changed since the page loaded. Reload to see it.",
           "duplicate": "A customer with these details already exists.",
           "noHandler": "Nobody in this lead's branch and department can take it right now."
         },
         "newCustomer": "New customer",
         "createCustomer": "Create customer",
         "duplicatesTitle": "These customers already hold the same details",
         "createAnyway": "Create a separate customer anyway",
         "createAnywayHint": "Only when this is a different person; otherwise open the customer above.",
         "contactType": "Contact type",
         "contactValue": "Value",
         "makePrimary": "Make it the primary one of its type",
         "addContact": "Add contact method",
         "noteText": "Note",
         "pin": "Pin to the top",
         "confidentialHint": "Seen only by you and by staff who read the whole company.",
         "addNote": "Add note",
         "consentHint": "The customer's own decision on using their data for advertising measurement.",
         "consentDecision": "Decision",
         "consentChannel": "Given through",
         "evidence": "Evidence (optional)",
         "recordConsent": "Record decision",
         "signal": {
           "phone": "Phone",
           "email": "Email",
           "whatsapp": "WhatsApp",
           "passport_number": "Passport number",
           "official_document_number": "Official document number"
         }
       },
       "work": {
         "title": "Work",
         "readiness": "Booking readiness",
         "ready": {
           "ready": "Ready to book",
           "lead_archived": "Archived",
           "lead_closed_negative": "Closed without a sale",
           "no_customer_linked": "No customer linked"
         },
         "firstHandler": "First handled by",
         "firstAssigned": "First assigned",
         "assignments": "Assignments",
         "moveTo": "Move to {status}",
         "close": "Close lead",
         "closeAs": "Close as",
         "note": "Note (optional)",
         "convert": "Convert to customer",
         "convertHint": "Converts this won lead for {name}.",
         "needsCustomer": "Link a customer to this lead before it can be converted.",
         "assign": "Assign",
         "reassign": "Reassign",
         "handler": "Handler",
         "contactHint": "Log an interaction below to mark this lead contacted.",
         "nothing": "Nothing here for you to do on this lead.",
         "finished": "This lead is finished.",
         "why": "Reason",
         "history": "Assignment history",
         "current": "Current",
         "ended": "Ended"
       },
       "newCustomer": "New customer",
       "tasks": {
         "title": "Tasks",
         "label": "Task views",
         "views": {
           "mine": "My tasks",
           "all": "All open",
           "done": "Done"
         },
         "count": "{count, plural, =0 {No tasks} one {# task} other {# tasks}}",
         "shown": "Showing the first {shown} of {total} tasks",
         "empty": {
           "mine": "You have no open tasks.",
           "all": "No open tasks you can see.",
           "done": "No finished tasks yet."
         },
         "group": {
           "overdue": "Overdue",
           "today": "Today",
           "tomorrow": "Tomorrow",
           "week": "This week",
           "later": "Later",
           "none": "No due date",
           "done": "Finished"
         },
         "new": "New task",
         "add": "Add task",
         "name": "Task",
         "type": "Type",
         "details": "Details",
         "due": "Due",
         "dueHint": "Cairo time",
         "owner": "Owner",
         "me": "Me",
         "linkedTo": "For",
         "hidden": "A record you cannot open",
         "none": "No tasks here yet.",
         "finishedAt": "Finished",
         "note": "Note (optional)",
         "handOver": "Hand over",
         "handOverTo": "New owner",
         "moves": "Task actions",
         "move": {
           "in_progress": "Start",
           "completed": "Complete",
           "cancelled": "Cancel task"
   ```

   f) immediately after the lines
   ```text
           "cancelled": "Cancel task"
         }
   ```
   insert
   ```text
       },
       "taskStatus": {
         "open": "Open",
         "in_progress": "In progress",
         "overdue": "Overdue",
         "completed": "Completed",
         "cancelled": "Cancelled"
       },
       "taskType": {
         "call_customer": "Call customer",
         "send_quotation": "Send quotation",
         "issue_ticket": "Issue ticket",
         "verify_passport": "Verify passport",
         "collect_payment": "Collect payment",
         "approve_refund": "Approve refund",
         "follow_up": "Follow up",
         "upload_document": "Upload document",
         "review_booking": "Review booking",
         "resolve_complaint": "Resolve complaint",
         "other": "Other"
       },
       "routing": {
         "title": "{count, plural, one {# new lead waits for a handler} other {# new leads wait for a handler}}",
         "hint": "Tick the leads to hand out. Each goes to the person in its branch and department who was assigned least recently.",
         "send": "Distribute"
       },
       "merge": {
         "duplicates": "Possible duplicates",
         "title": "Merge into another record",
         "target": "Keep this record",
         "confirm": "Archive {name} and move its history to the record above",
         "hint": "This cannot be undone from the app.",
         "send": "Merge"
   ```

   g) immediately after the line
   ```text
       "retry": "Try again"
   ```
   insert
   ```text
     },
     "Settings": {
       "title": "Settings",
       "profile": "Profile",
       "profileHint": "Your administrator keeps these details. Ask them to change anything here.",
       "name": "Name",
       "email": "Email",
       "phone": "Phone",
       "company": "Company",
       "roles": "Roles",
       "none": "Not set",
       "language": "Language",
       "languageHint": "The app opens in the language you chose last.",
       "security": "Security",
       "twoStep": "Two-step verification",
       "twoStepOn": "On",
       "twoStepOff": "Off",
       "thisSession": "This session",
       "sessionVerified": "Verified with your authenticator",
       "sessionPassword": "Password only",
       "twoStepRequired": "Your role requires two-step verification.",
       "sessions": "Devices",
       "sessionsHint": "Sign out on every device, for example after losing a phone or laptop.",
       "signOutEverywhere": "Sign out everywhere",
       "role": {
         "owner": "Owner",
         "ceo": "CEO",
         "branch_manager": "Branch manager",
         "department_manager": "Department manager",
         "finance_manager": "Finance manager",
         "senior_employee": "Senior employee",
         "employee": "Employee",
         "trainee": "Trainee",
         "system_administrator": "System administrator"
       }
     },
     "Shell": {
       "brand": "ORVION",
       "product": "Travel CRM",
       "toggleSidebar": "Show or hide the menu",
       "groupOverview": "Overview",
       "groupCrm": "CRM",
       "theme": "Switch between light and dark",
       "groupMarketing": "Marketing"
     },
     "Kpi": {
       "heading": "At a glance",
       "openLeads": "Open leads",
       "mine": "{count} assigned to you",
       "pipeline": "Pipeline value",
       "pipelineHint": "Expected value of open leads",
       "winRate": "Win rate",
       "winRateHint": "{won} won of {closed} closed",
       "noClosed": "No closed leads yet",
       "mySales": "My sales this month",
       "mySalesHint": "{count, plural, =0 {No items sold yet} one {# item sold} other {# items sold}}"
     },
     "Appearance": {
       "title": "Appearance",
       "hint": "Kept on this device. System follows your device's setting.",
       "light": "Light",
       "dark": "Dark",
       "system": "System"
     },
     "Marketing": {
       "title": "Marketing",
       "intro": "Your ad campaigns, and the calls they bring marked by quality. Conversions are kept here; sending them to Google Ads comes in a later step.",
       "campaigns": "Campaigns",
       "count": "{count, plural, =0 {No campaigns} one {# campaign} other {# campaigns}}",
       "empty": "No campaigns yet. Add the Google Ads campaign that brings your calls.",
       "new": "New campaign",
       "create": "Add campaign",
       "name": "Campaign name",
       "platform": "Platform",
       "externalId": "Campaign ID in the platform",
       "externalIdHint": "Optional. The ID the ad platform shows, so its reports match.",
       "startedAt": "Started",
       "startedHint": "Cairo time",
       "status": "Status",
       "campaignStatus": {
         "draft": "Draft",
         "active": "Active",
         "paused": "Paused",
         "ended": "Ended",
         "archived": "Archived"
       },
       "platformCode": {
         "google_ads": "Google Ads",
         "meta_ads": "Meta Ads",
         "whatsapp_cloud_api": "WhatsApp",
         "website": "Website",
         "manual": "Manual",
         "other": "Other"
       },
       "moves": "Campaign status",
       "move": {
         "active": "Run",
         "paused": "Pause",
         "ended": "End",
         "archived": "Archive"
       },
       "conversions": "Recent conversions",
       "conversionsEmpty": "No conversions recorded yet.",
       "conversionType": {
         "qualified_phone_call": "Qualified phone call",
         "qualified_lead": "Qualified lead",
         "booking_created": "Booking created",
         "payment_received": "Payment received",
         "ticket_issued": "Ticket issued"
       },
       "delivery": {
         "pending": "Waiting to send",
         "sent": "Sent",
         "failed": "Failed",
         "retried": "Retried",
         "ingested": "Accepted by the platform",
         "none": "Not sent"
       },
       "sentTo": "Sent to the platform",
       "type": "Type",
       "value": "Value",
       "when": "When",
       "lead": "Lead",
       "openLead": "Open the lead",
       "conversionAt": "Time of the call",
       "campaign": "Campaign",
       "noCampaign": "No campaign",
       "record": "Record conversion",
       "recordTitle": "Call quality for Google Ads",
       "recordHint": "Mark a good call so Google Ads learns which ads bring real customers. The value is in {currency}.",
       "recorded": "Recorded for this lead",
       "clickLinked": "Linked to the ad click",
       "duplicate": "A campaign with this platform ID already exists.",
       "logCall": "Log a call",
       "callHint": "A call from an ad: the caller's phone is required so the lead can be followed up.",
       "noAccess": "Marketing is open to staff who hold the marketing permission. Ask your administrator if you need it."
   ```

   The resulting file's Git blob is 871d1044b9f2e9741fac7450efd270e5eaaae489.

47. Check whether `apps/web/e2e/adversarial.spec.ts` contains `import { type BrowserContext, expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is d164c2347cf4d7950115bfe175e7c68143b63300, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/e2e/adversarial.spec.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type BrowserContext, expect, type Page, test } from "@playwright/test";
   ```
   with
   ```text
   import { type BrowserContext, expect, type Page, test } from "./fixtures";
   ```

   The resulting file's Git blob is d164c2347cf4d7950115bfe175e7c68143b63300.

48. Check whether `apps/web/e2e/auth.spec.ts` contains `// In its row: an owner holds ASSIGN_LEAD, so a new unassigned lead is also named in the round-robin`; if so record Already Applied when its Git blob is 7513adb6ed91ff4842e0ab24e349d7ef7ee7cc49, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/e2e/auth.spec.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { expect, test } from "@playwright/test";
   ```
   with
   ```text
   import { expect, test } from "./fixtures";
   ```

   b) replace the line
   ```text
     await expect(page.getByText("Schengen visa for a family of 3")).toBeVisible();
   ```
   with
   ```text
     // In its row: an owner holds ASSIGN_LEAD, so a new unassigned lead is also named in the round-robin list (FE-4d).
     await expect(page.getByTestId("lead-row").getByText("Schengen visa for a family of 3")).toBeVisible();
   ```

   The resulting file's Git blob is 7513adb6ed91ff4842e0ab24e349d7ef7ee7cc49.

49. Check whether `apps/web/e2e/crm.spec.ts` contains `import { expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is 5aed414bc4e6116f42ddc6f7355430f98e67b642, and otherwise stop and report. Otherwise make exactly this one edit (the FE-4 file apps/web/e2e/crm.spec.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { expect, type Page, test } from "@playwright/test";
   ```
   with
   ```text
   import { expect, type Page, test } from "./fixtures";
   ```

   The resulting file's Git blob is 5aed414bc4e6116f42ddc6f7355430f98e67b642.

50. Check whether `apps/web/e2e/customers.spec.ts` contains `// FE-4: customers on the local stack only. Every rule is the database's (create_customer, find_cust`; if so record Already Applied when its Git blob is eed9481092c902a947bfcc60cca00c84aa4e4327, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/customers.spec.ts), and change nothing else:

   ```text
   import { randomInt } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { as, capture, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible } from "./support";

   // FE-4: customers on the local stack only. Every rule is the database's (create_customer, find_customer_duplicates,
   // add_customer_contact_method, add_customer_note, record_customer_consent and the notes' RLS); the test checks what the
   // database holds after each write.
   const W = en.Crm.write;

   /** The previous page of a route stays mounted but hidden; only the shown one counts. */
   const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
   const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`).filter({ visible: true });
   const customerPage = (id: string, locale = "en") => `/${locale}/app/customers/${id}`;
   const phone = () => `+2010${randomInt(10_000_000, 99_999_999)}`;
   const customersNamed = (name: string) => count(`select count(*) from public.customers where full_name = '${name}'`);
   const notesOf = (id: string, text: string) => count(`select count(*) from public.customer_notes where customer_id = '${id}' and note_text = '${text}'`);
   const consentsOf = (id: string) => count(`select count(*) from public.customer_consents where customer_id = '${id}'`);
   const contactsOf = (id: string, value: string) => count(`select count(*) from public.customer_contact_methods where customer_id = '${id}' and value = '${value}'`);
   const idOf = (page: Page) => page.url().split("/").pop()!.split("?")[0];

   async function addNote(page: Page, text: string, confidential = false) {
     await page.locator("#noteText").filter({ visible: true }).fill(text);
     if (confidential) await page.locator("#isConfidential").filter({ visible: true }).check();
     await button(page, W.addNote).click();
   }

   test("a seller sees who already holds a phone, creates a separate customer only on purpose, and records their details", async ({ page, browser, request }) => {
     // One journey of two sessions, eight writes and five accessibility scans: past 30 s when it runs first, on a cold server.
     test.setTimeout(90_000);
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const shared = phone();
     const first = unique("Mona Adel");
     const existing = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: first, p_primary_phone: shared, p_branch_id: SINAI.branch });
     expect(existing.status()).toBe(200);

     await page.goto("/en/app/customers");
     await page.getByRole("link", { name: en.Crm.newCustomer }).filter({ visible: true }).click();
     await expect(page).toHaveURL(/\/en\/app\/customers\/new$/);
     await expectAccessible(page);

     // The same phone under another name: the form names the customer already holding it and writes nothing.
     const name = unique("Mona Adel Ibrahim");
     await page.locator("#fullName").fill(name);
     await page.locator("#primaryPhone").fill(shared);
     await button(page, W.createCustomer).click();
     const duplicates = page.getByTestId("duplicates");
     await expect(duplicates.getByRole("link", { name: first })).toBeVisible();
     await expect(duplicates.getByText(W.signal.phone)).toBeVisible();
     await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
     await expect(page.locator("#fullName")).toHaveValue(name);
     await expectAccessible(page);
     expect(customersNamed(name)).toBe(0);

     // Only "create anyway" writes it, and the database records the duplicate phone as approved.
     await page.locator("#allowDuplicate").check();
     await button(page, W.createCustomer).click();
     await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
     const id = idOf(page);
     expect(sql(`select duplicate_phone_approved from public.customers where id = '${id}'`)).toBe("t");
     expect(customersNamed(name)).toBe(1);

     // A contact method, a confidential note and a consent decision, each read back from the page.
     const mail = `${randomInt(1e9)}@example.test`;
     await page.locator("#contactType").filter({ visible: true }).selectOption("email");
     await page.locator("#contactValue").filter({ visible: true }).fill(mail);
     await button(page, W.addContact).click();
     await expect(section(page, "contacts").getByText(mail)).toBeVisible();
     const secret = unique("Prefers calls after six");
     await addNote(page, secret, true);
     await expect(section(page, "notes").getByText(secret)).toBeVisible();
     const open = unique("Asked for Umrah dates");
     await addNote(page, open);
     await expect(section(page, "notes").getByText(open)).toBeVisible();
     await page.locator("#consentStatus").filter({ visible: true }).selectOption("granted");
     await page.locator("#consentChannel").filter({ visible: true }).selectOption("phone");
     await button(page, W.recordConsent).click();
     await expect(section(page, "consents").locator("[data-slot=badge]", { hasText: en.Crm.consentStatus.granted })).toBeVisible();
     await expectAccessible(page);
     expect(consentsOf(id)).toBe(1);
     const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
     expect(overflow).toBeLessThanOrEqual(0);

     // A department manager of the same company reads the customer, but not the seller's confidential note.
     const managerContext = await browser.newContext();
     const manager = await managerContext.newPage();
     await as(manager, "manager");
     await manager.goto(customerPage(id));
     await expect(section(manager, "notes").getByText(open)).toBeVisible();
     await expect(manager.getByText(secret)).toHaveCount(0);
     await managerContext.close();
     expect(notesOf(id, secret)).toBe(1);

     // The same customer in Arabic reads right to left, with its forms in Arabic.
     await page.goto(customerPage(id, "ar"));
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(button(page, ar.Crm.write.addNote)).toBeVisible();
     await expectAccessible(page);
   });

   test("a replayed customer, contact, note or consent writes once, and another company's replay writes nothing", async ({ page, browser }) => {
     await as(page, "seller");
     await page.goto("/en/app/customers/new");
     const name = unique("Tarek Nabil");
     await page.locator("#fullName").fill(name);
     await page.locator("#primaryPhone").fill(phone());
     const create = await capture(page, () => button(page, W.createCustomer).click());
     expect(customersNamed(name)).toBe(0);
     for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
     expect(customersNamed(name)).toBe(1);
     const id = sql(`select id from public.customers where full_name = '${name}'`);

     await page.goto(customerPage(id));
     const mail = `${randomInt(1e9)}@example.test`;
     await page.locator("#contactType").filter({ visible: true }).selectOption("email");
     await page.locator("#contactValue").filter({ visible: true }).fill(mail);
     const contact = await capture(page, () => button(page, W.addContact).click());
     for (let i = 0; i < 2; i++) expect((await contact(page.request)).status()).toBeLessThan(400);
     expect(contactsOf(id, mail)).toBe(1);

     await page.goto(customerPage(id));
     const text = unique("Wants a sea view");
     await page.locator("#noteText").filter({ visible: true }).fill(text);
     const note = await capture(page, () => button(page, W.addNote).click());
     for (let i = 0; i < 2; i++) expect((await note(page.request)).status()).toBeLessThan(400);
     expect(notesOf(id, text)).toBe(1);

     await page.goto(customerPage(id));
     await page.locator("#consentStatus").filter({ visible: true }).selectOption("denied");
     await page.locator("#consentChannel").filter({ visible: true }).selectOption("whatsapp");
     const consent = await capture(page, () => button(page, W.recordConsent).click());
     for (let i = 0; i < 2; i++) expect((await consent(page.request)).status()).toBeLessThan(400);
     expect(consentsOf(id)).toBe(1);

     // The seller's own note post, sent with the session of an employee of another company: the database refuses it.
     const otherContext = await browser.newContext();
     const other = await otherContext.newPage();
     await as(other, "other");
     await note(other.request);
     await consent(other.request);
     await otherContext.close();
     expect(notesOf(id, text)).toBe(1);
     expect(consentsOf(id)).toBe(1);
   });

   test("a customer form refuses what the database refuses and keeps what was typed", async ({ page }) => {
     await as(page, "seller");
     await page.goto("/en/app/customers/new");
     const name = unique("Salma Yousry");
     await page.locator("#fullName").fill(name);
     // The browser's own check removed: the database still refuses an unknown customer type.
     await page.locator("#customerType").evaluate((select: HTMLSelectElement) => {
       select.removeAttribute("required");
       select.add(new Option("robot", "robot"));
       select.value = "robot";
     });
     await button(page, W.createCustomer).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     await expect(page.locator("#fullName")).toHaveValue(name);
     await expectAccessible(page);
     expect(customersNamed(name)).toBe(0);
   });
   ```

   The resulting file's Git blob is eed9481092c902a947bfcc60cca00c84aa4e4327.

51. Check whether `apps/web/e2e/fixtures.ts` contains `* React 19.2 reveals streamed Suspense content in throttled batches, so for a moment after the load`; if so record Already Applied when its Git blob is 404f41400d968f618600d6f3db7c7b493b7ecc0a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/fixtures.ts), and change nothing else:

   ```text
   import { type Page, test as base } from "@playwright/test";

   export { type BrowserContext, expect, type Page } from "@playwright/test";

   /**
    * React 19.2 reveals streamed Suspense content in throttled batches, so for a moment after the load event a streamed
    * section still sits in a hidden <div id="S:n"> at the end of <body>, and while it moves in a locator can match it twice
    * (seen on /leads/new: #placement resolved to 2 elements). A test acts on the page a user sees, so every goto waits until
    * no hidden segment is left. Client navigations stream through React itself and never leave one.
    */
   export async function streamed(page: Page) {
     await page.waitForFunction(() => !document.querySelector('body > div[hidden][id^="S:"]'));
   }

   const patched = new WeakSet<object>();

   /** Patches goto once on the Page class, so pages a test opens itself (another user's context) wait as well. */
   function settleAfterGoto(page: Page) {
     const proto = Object.getPrototypeOf(page) as { goto: Page["goto"] };
     if (patched.has(proto)) return;
     patched.add(proto);
     const goto = proto.goto;
     proto.goto = async function (this: Page, ...args: Parameters<Page["goto"]>) {
       const response = await goto.apply(this, args);
       await streamed(this);
       return response;
     };
   }

   export const test = base.extend({
     page: async ({ page }, provide) => {
       settleAfterGoto(page);
       await provide(page);
     },
   });
   ```

   The resulting file's Git blob is 404f41400d968f618600d6f3db7c7b493b7ecc0a.

52. Check whether `apps/web/e2e/leads.spec.ts` contains `// FE-4: working a lead (assign, move, close, convert) on the local stack only. Every rule is the da`; if so record Already Applied when its Git blob is d89db296a0531be0641f2fe36e8e0f8322039656, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/leads.spec.ts), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { as, capture, count, leadBody, logInteraction, SINAI, sql, tokenOf, unique, userId, writeError } from "./staff";
   import { api, expectAccessible } from "./support";

   // FE-4: working a lead (assign, move, close, convert) on the local stack only. Every rule is the database's
   // (assign_lead, reassign_lead, advance_lead, convert_lead, record_lead_interaction); the page offers only the moves the
   // database would take from this user, and the test checks what the database holds after each one.
   const K = en.Crm.work;
   type Status = keyof typeof en.Crm.leadStatus;
   const moveTo = (status: Status) => K.moveTo.replace("{status}", en.Crm.leadStatus[status]);

   /** The previous page of a route stays mounted but hidden; only the shown one counts. */
   const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
   const leadPage = (id: string, locale = "en") => `/${locale}/app/leads/${id}`;
   const stateOf = (id: string) => sql(`select concat_ws('|', lead_status_code, assigned_user_id, closure_reason_code) from public.leads where id = '${id}'`);
   const eventsOf = (id: string, type: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = '${type}'`);

   test("a manager assigns a lead and its handler works it from first contact to a converted customer", async ({ page, browser, request }) => {
     // One journey of two sessions, seven moves and three accessibility scans: 18 s alone, past 30 s under the full suite's load.
     test.setTimeout(90_000);
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const sellerId = userId("seller");
     const name = unique("Rania Fathy");
     const customer = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
     expect(customer.status()).toBe(200);
     const title = unique("Nile cruise for two");
     const created = await seller.rpc("create_lead", { ...leadBody(title), p_customer_id: await customer.json() });
     expect(created.status()).toBe(200);
     const leadId: string = await created.json();

     // A seller holds no ASSIGN_LEAD: the page offers no assignment and no move, only closing (CLOSE_LEAD).
     await page.goto(leadPage(leadId));
     await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
     await expect(page.locator("#assignee")).toHaveCount(0);
     await expect(button(page, K.close)).toBeVisible();

     const managerContext = await browser.newContext();
     const manager = await managerContext.newPage();
     await as(manager, "manager");
     await manager.goto(leadPage(leadId));
     await manager.locator("#assignee").selectOption(sellerId);
     await button(manager, K.assign).click();
     await expect(button(manager, K.reassign)).toBeVisible();
     await expectAccessible(manager);
     await managerContext.close();
     expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);
     expect(eventsOf(leadId, "lead_assigned")).toBe(1);

     // The handler's first logged contact moves the lead to contacted; each move after it is one click.
     await page.reload();
     await expect(page.getByText(K.contactHint)).toBeVisible();
     await expectAccessible(page);
     await logInteraction(page, "Called; two cabins wanted.");
     await expect(button(page, moveTo("qualified"))).toBeVisible();
     expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);
     await button(page, moveTo("qualified")).click();
     await button(page, moveTo("won")).click();
     await expect(page.getByText(K.convertHint.replace("{name}", name))).toBeVisible();
     await expectAccessible(page);
     await button(page, K.convert).click();
     await expect(page.getByText(K.finished)).toBeVisible();
     // convert_lead closes the lead with its own reason.
     expect(stateOf(leadId)).toBe(`converted|${sellerId}|converted_customer`);
     await expect(page.locator('section[aria-labelledby="details"]').getByText(en.Crm.closureReason.converted_customer)).toBeVisible();
     for (const type of ["lead_qualified", "lead_won", "lead_converted"]) expect(eventsOf(leadId, type), type).toBe(1);
     const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
     expect(overflow).toBeLessThanOrEqual(0);

     // The same lead in Arabic reads right to left, with its work section in Arabic.
     await page.goto(leadPage(leadId, "ar"));
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(page.getByRole("heading", { level: 2, name: ar.Crm.work.title, exact: true })).toBeVisible();
     await expect(page.getByText(ar.Crm.work.finished)).toBeVisible();
     await expectAccessible(page);
   });

   test("a replayed move writes once, and a page gone stale says so instead of moving", async ({ page, browser, request }) => {
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const sellerId = userId("seller");
     const created = await seller.rpc("create_lead", leadBody(unique("Aswan weekend")));
     expect(created.status()).toBe(200);
     const leadId: string = await created.json();

     const managerContext = await browser.newContext();
     const managerPage = await managerContext.newPage();
     await as(managerPage, "manager");
     const manager = api(request, await tokenOf(managerContext));
     await managerContext.close();
     expect((await manager.rpc("assign_lead", { p_lead_id: leadId, p_assignee_user_id: sellerId })).status()).toBe(200);
     const logged = await seller.rpc("record_lead_interaction", { p_lead_id: leadId, p_interaction_type_code: "phone_call", p_summary: "Called", p_idempotency_key: randomUUID() });
     expect(logged.status()).toBe(200);
     expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);

     // The form's own post, stopped in the browser and sent twice: the second finds the move made and answers as a success.
     await page.goto(leadPage(leadId));
     const replay = await capture(page, () => button(page, moveTo("qualified")).click());
     expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);
     for (let i = 0; i < 2; i++) expect((await replay(page.request)).status()).toBeLessThan(400);
     expect(stateOf(leadId)).toBe(`qualified|${sellerId}`);
     expect(eventsOf(leadId, "lead_qualified")).toBe(1);

     // Two tabs on the qualified lead. The first wins it; the second's closure was meant for a lead that is no longer qualified.
     await page.goto(leadPage(leadId));
     const other = await page.context().newPage();
     await other.goto(leadPage(leadId));
     await button(page, moveTo("won")).click();
     await expect(page.getByText(K.needsCustomer)).toBeVisible();
     await expect(button(page, K.convert)).toHaveCount(0);
     await other.locator("#closeTo").selectOption("lost");
     await other.locator("#closureReason").selectOption("price_rejected");
     await button(other, K.close).click();
     await expect(writeError(other)).toHaveAttribute("data-error", "stale");
     await expectAccessible(other);
     expect(stateOf(leadId)).toBe(`won|${sellerId}`);
     // Its own "Move to Won", already made in the first tab, is not an error.
     await button(other, moveTo("won")).click();
     await expect(other.getByText(K.needsCustomer)).toBeVisible();
     expect(eventsOf(leadId, "lead_won")).toBe(1);
     expect(eventsOf(leadId, "lead_lost")).toBe(0);
   });

   test("only a holder of ASSIGN_LEAD assigns, and a closure needs its reason", async ({ page, browser, request }) => {
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const sellerId = userId("seller");
     const created = await seller.rpc("create_lead", leadBody(unique("Luxor balloon")));
     expect(created.status()).toBe(200);
     const leadId: string = await created.json();

     const managerContext = await browser.newContext();
     const manager = await managerContext.newPage();
     await as(manager, "manager");
     await manager.goto(leadPage(leadId));
     await manager.locator("#assignee").selectOption(sellerId);
     const replay = await capture(manager, () => button(manager, K.assign).click());

     // The manager's own assignment, sent with the seller's session, is refused by the database.
     await replay(page.request);
     expect(stateOf(leadId)).toBe("new");
     expect(eventsOf(leadId, "lead_assigned")).toBe(0);
     await replay(manager.request);
     expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);

     // A closure with no reason: the browser's own check removed, the database still refuses it.
     await manager.goto(leadPage(leadId));
     await manager.locator("#closeTo").selectOption("lost");
     await manager.locator("#closureReason").evaluate((select) => select.removeAttribute("required"));
     await button(manager, K.close).click();
     await expect(writeError(manager)).toHaveAttribute("data-error", "invalid");
     expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);

     await manager.locator("#closeTo").selectOption("lost");
     await manager.locator("#closureReason").selectOption("no_response");
     await manager.locator("#closeNote").fill("Three calls, no answer.");
     await button(manager, K.close).click();
     await expect(manager.getByText(K.finished)).toBeVisible();
     await expect(manager.locator('section[aria-labelledby="details"]').getByText(en.Crm.closureReason.no_response)).toBeVisible();
     await expect(manager.locator("[data-readiness]").filter({ visible: true })).toHaveAttribute("data-readiness", "lead_closed_negative");
     await expectAccessible(manager);
     await managerContext.close();
     expect(stateOf(leadId)).toBe(`lost|${sellerId}|no_response`);
     expect(eventsOf(leadId, "lead_lost")).toBe(1);
   });
   ```

   The resulting file's Git blob is d89db296a0531be0641f2fe36e8e0f8322039656.

53. Check whether `apps/web/e2e/marketing.spec.ts` contains `// FE-4c: the Google Ads call-quality loop on the local stack. The marketer is the third company's C`; if so record Already Applied when its Git blob is 6a9b3245949c22372358fc9969b79cc8b80a8e12, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/marketing.spec.ts), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   // FE-4c: the Google Ads call-quality loop on the local stack. The marketer is the third company's CEO (one account per
   // project, used by this test only), the one role besides owner that holds VIEW_MARKETING_DASHBOARD and
   // MANAGE_MARKETING_CAMPAIGN. Every refusal is the database's (the unique platform id, the campaign transitions,
   // record_offline_conversion's permission check) or the server's parse; the test checks the app shows it and counts rows.
   // Nothing is sent to an ad platform: every conversion stays "Not sent".
   const M = en.Marketing;
   const W = en.Crm.write;

   const campaignsNamed = (name: string) => count(`select count(*) from public.marketing_campaigns where campaign_name = $t$${name}$t$`);
   const conversionsOn = (leadId: string) => count(`select count(*) from public.offline_conversions where lead_id = '${leadId}'`);
   /** A Cairo wall-clock time `days` from now, in the datetime-local form the inputs take, as the database computes it. */
   const cairoLocalIn = (days: number) => sql(`select to_char((now() + interval '${days} days') at time zone 'Africa/Cairo', 'YYYY-MM-DD"T"HH24:MI')`);

   async function openCampaignForm(page: Page) {
     // A closed <details> hides its form from the accessibility tree, so find it by its label attribute.
     const details = page.locator("details").filter({ has: page.locator(`form[aria-label="${M.new}"]`) });
     if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
     await expect(page.getByRole("form", { name: M.new })).toBeVisible();
   }

   test("a marketer adds a campaign, runs it, logs an ad call and records its quality once", async ({ page }) => {
     test.setTimeout(120_000);
     // High risk: the CEO enrols TOTP before the workspace opens. The seed resets the factor every run.
     await signIn(page, "en", accountEmail(test.info().project.name, "marketer"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     await page.getByRole("link", { name: en.Nav.marketing }).first().click();
     await expect(page).toHaveURL(/\/en\/app\/marketing$/);
     await expect(page.getByRole("heading", { level: 1, name: M.title })).toBeVisible();
     await expectAccessible(page);

     // The form's own post, stopped and sent twice more: one campaign (the second send finds the first since the page loaded).
     const name = unique("Sharm summer calls");
     const externalId = randomUUID().replace(/\D/g, "").slice(0, 10).padEnd(10, "7");
     await openCampaignForm(page);
     await page.locator("#campaignName").fill(name);
     await expect(page.locator("#platform")).toHaveValue("google_ads");
     await page.locator("#externalId").fill(externalId);
     const create = await capture(page, () => page.getByRole("button", { name: M.create }).click());
     for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
     expect(campaignsNamed(name)).toBe(1);
     const campaignId = sql(`select id from public.marketing_campaigns where campaign_name = $t$${name}$t$`);

     // The same platform id under another name: the database's unique index refuses it, and the form says why.
     await page.reload();
     const copy = unique("Sharm copy");
     await openCampaignForm(page);
     await page.locator("#campaignName").fill(copy);
     await page.locator("#externalId").fill(externalId);
     await page.getByRole("button", { name: M.create }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
     await expect(page.getByText(M.duplicate)).toBeVisible();
     await expect(page.locator("#campaignName")).toHaveValue(copy);
     expect(campaignsNamed(copy)).toBe(0);

     // A draft runs (advance_marketing_campaign); the page shows the status the database now holds.
     const row = page.getByTestId("campaign").filter({ hasText: name });
     await expect(row.locator("[data-status]")).toHaveAttribute("data-status", "draft");
     await page.getByRole("form", { name: `${M.moves}: ${name}` }).getByRole("button", { name: M.move.active }).click();
     await expect(row.locator("[data-status]")).toHaveAttribute("data-status", "active");
     expect(sql(`select status_code from public.marketing_campaigns where id = '${campaignId}'`)).toBe("active");

     // Log a call: an ad call needs the caller's phone, in the browser and again on the server.
     await page.getByRole("link", { name: M.logCall }).click();
     await expect(page).toHaveURL(/\/en\/app\/leads\/new\?source=call$/);
     await expect(page.getByRole("heading", { level: 1, name: M.logCall })).toBeVisible();
     await expect(page.locator("#leadSource")).toHaveValue("google_ads_call");
     await expect(page.locator("#customerPhone")).toHaveAttribute("required", "");
     await expectAccessible(page);
     const title = unique("Ad call Hurghada");
     await page.getByLabel(W.title).fill(title);
     await page.locator("#placement").selectOption(`${SINAI.branch}|${SINAI.sales}`);
     await page.locator("#customerPhone").evaluate((input) => input.removeAttribute("required"));
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(count(`select count(*) from public.leads where title = $t$${title}$t$`)).toBe(0);
     await page.locator("#customerPhone").fill("+20 100 555 0199");
     await page.getByRole("button", { name: W.createLead }).click();
     await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
     const leadId = page.url().split("/").pop()!;
     expect(sql(`select lead_source_code from public.leads where id = '${leadId}'`)).toBe("google_ads_call");

     // A call in the future is refused before the database; then one conversion, linked to the campaign, however often sent.
     const form = page.getByRole("form", { name: M.recordTitle });
     await expect(form).toBeVisible();
     await expect(page.locator("#conversionType")).toHaveValue("qualified_phone_call");
     await page.locator("#conversionAt").fill(cairoLocalIn(1));
     await form.getByRole("button", { name: M.record }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(conversionsOn(leadId)).toBe(0);
     await page.locator("#conversionAt").fill("");
     await page.locator("#campaign").selectOption(campaignId);
     const record = await capture(page, () => form.getByRole("button", { name: M.record }).click());
     for (let i = 0; i < 2; i++) expect((await record(page.request)).status()).toBeLessThan(400);
     expect(conversionsOn(leadId)).toBe(1);
     expect(sql(`select marketing_campaign_id from public.offline_conversions where lead_id = '${leadId}'`)).toBe(campaignId);

     await page.reload();
     const recorded = page.getByRole("list", { name: M.recorded }).getByTestId("conversion");
     await expect(recorded).toHaveCount(1);
     await expect(recorded).toContainText(name);
     await expect(recorded).toContainText(M.delivery.none);
     await expectAccessible(page);

     await page.goto("/en/app/marketing");
     const listed = page.getByTestId("conversion").filter({ hasText: title });
     await expect(listed).toHaveCount(1);
     await expect(listed).toContainText(M.delivery.none);
   });

   test("a seller sees no marketing and the database refuses their conversion", async ({ page, request }) => {
     await as(page, "seller");
     await expect(page.getByRole("link", { name: en.Nav.marketing })).toHaveCount(0);
     await page.goto("/en/app/marketing");
     await expect(page.getByText(M.noAccess)).toBeVisible();
     await expect(page.getByRole("form", { name: M.new })).toHaveCount(0);

     const db = api(request, await tokenOf(page.context()));
     const title = unique("Seller lead no marketing");
     expect((await db.rpc("create_lead", leadBody(title))).status()).toBe(200);
     const leadId = sql(`select id from public.leads where title = $t$${title}$t$`);
     await page.goto(`/en/app/leads/${leadId}`);
     await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
     await expect(page.getByRole("heading", { name: M.recordTitle })).toHaveCount(0);

     const refused = await db.rpc("record_offline_conversion", { p_conversion_event_type_code: "qualified_phone_call", p_lead_id: leadId });
     expect(refused.status()).toBeGreaterThanOrEqual(400);
     expect(conversionsOn(leadId)).toBe(0);
   });
   ```

   The resulting file's Git blob is 6a9b3245949c22372358fc9969b79cc8b80a8e12.

54. Check whether `apps/web/e2e/routing.spec.ts` contains `// FE-4d: round-robin lead routing, the assignment history and the customer identity merge, on the l`; if so record Already Applied when its Git blob is 1f1fec96b14b9f69841595a59c910f1918ce7b7c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/routing.spec.ts), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   // FE-4d: round-robin lead routing, the assignment history and the customer identity merge, on the local stack only.
   // Every rule is the database's (assign_lead_round_robin, reassign_lead, merge_customer_identity); the page offers them
   // only to holders of ASSIGN_LEAD and MERGE_CUSTOMER_IDENTITY, and each test checks what the database holds afterwards.
   const K = en.Crm.work;
   const R = en.Crm.routing;
   const M = en.Crm.merge;

   const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
   const leadState = (id: string) => sql(`select concat_ws('|', lead_status_code, assigned_user_id) from public.leads where id = '${id}'`);
   const assignments = (id: string) => count(`select count(*) from public.lead_assignments where lead_id = '${id}'`);
   const merges = (source: string) => count(`select count(*) from public.customer_identity_merges where source_customer_id = '${source}'`);

   async function openDistribute(page: Page) {
     // A closed <details> hides its form from the accessibility tree, so find it by its checkboxes.
     const details = page.locator("details").filter({ has: page.locator('input[name="leadId"]') });
     if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
   }

   test("a manager hands new leads out round-robin and the lead keeps its assignment history", async ({ page, request }) => {
     test.setTimeout(90_000);
     await as(page, "manager");
     const manager = api(request, await tokenOf(page.context()));
     const title = unique("Siwa desert weekend");
     const created = await manager.rpc("create_lead", leadBody(title));
     expect(created.status()).toBe(200);
     const leadId: string = await created.json();

     // Ticked by hand: the form sends only the leads chosen. Its own post, stopped and sent twice more: one assignment (the
     // second send finds the lead no longer new and skips it).
     await page.goto("/en/app/leads");
     await openDistribute(page);
     await expectAccessible(page);
     await page.getByRole("checkbox", { name: title }).check();
     const send = await capture(page, () => button(page, R.send).click());
     for (let i = 0; i < 2; i++) expect((await send(page.request)).status()).toBeLessThan(400);

     const [status, handler] = leadState(leadId).split("|");
     expect(status).toBe("assigned");
     const pool = sql(
       `select string_agg(h::text, ',') from app.eligible_lead_handlers((select tenant_id from public.leads where id = '${leadId}'), '${SINAI.branch}', '${SINAI.sales}', null) as h`,
     ).split(",");
     expect(pool).toContain(handler);
     expect(assignments(leadId)).toBe(1);
     expect(sql(`select assignment_reason from public.lead_assignments where lead_id = '${leadId}' and is_current`)).toBe("round-robin assignment");

     // The lead page lists the hand-over with its reason.
     await page.goto(`/en/app/leads/${leadId}`);
     const history = page.getByTestId("assignment");
     await expect(history).toHaveCount(1);
     await expect(history.first()).toContainText("round-robin assignment");
     await expect(history.first()).toContainText(K.current);
     await expectAccessible(page);

     // A reassignment takes the lead from its handler, so it needs a reason: past the browser's check, the server refuses.
     const other = await page.locator("#assignee option").evaluateAll((options, current) => options.map((o) => (o as HTMLOptionElement).value).find((v) => v && v !== current), handler);
     expect(other).toBeTruthy();
     await page.locator("#assignNote").evaluate((field) => field.removeAttribute("required"));
     await page.locator("#assignee").selectOption(other!);
     await button(page, K.reassign).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(assignments(leadId)).toBe(1);

     const why = unique("Handler on leave");
     await page.locator("#assignee").selectOption(other!);
     await page.locator("#assignNote").fill(why);
     await button(page, K.reassign).click();
     await expect(history).toHaveCount(2);
     expect(leadState(leadId)).toBe(`assigned|${other}`);
     await expect(page.locator('[data-testid="assignment"][data-current="true"]')).toContainText(why);
     await expect(page.locator('[data-testid="assignment"][data-current="false"]')).toContainText(K.ended);
     await expectAccessible(page);
   });

   test("a CEO merges a duplicate customer into the record that stays, once, and its old link leads there", async ({ page, request }) => {
     test.setTimeout(120_000);
     // High risk: the merge needs MERGE_CUSTOMER_IDENTITY (owner and CEO), and a CEO enrols TOTP before the workspace opens.
     await signIn(page, "en", accountEmail(test.info().project.name, "merger"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     // Two records of one person, sharing an email the database matches on.
     const ceo = api(request, await tokenOf(page.context()));
     const email = `merge-${randomUUID().slice(0, 8)}@example.test`;
     const make = async (name: string, allow: boolean) => {
       const response = await ceo.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_primary_email: email, p_branch_id: SINAI.branch, p_allow_duplicate: allow });
       expect(response.status()).toBe(200);
       return (await response.json()) as string;
     };
     const targetName = unique("Mona Saleh");
     const target = await make(targetName, false);
     const source = await make(unique("Mona Saleh copy"), true);

     await page.goto(`/en/app/customers/${source}`);
     await expect(page.getByTestId("duplicate")).toContainText(targetName);
     await expect(page.getByRole("form", { name: M.title })).toBeVisible();
     await expectAccessible(page);

     // Not confirmed: the server refuses and nothing is merged.
     await page.locator("#targetId").selectOption(target);
     await page.locator("#mergeReason").fill("Same person, two sign-ups.");
     await button(page, M.send).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(merges(source)).toBe(0);

     // Confirmed: its own post, stopped and sent twice more: one merge (the second send finds it done and succeeds).
     await page.locator("#targetId").selectOption(target);
     await page.locator("#mergeReason").fill("Same person, two sign-ups.");
     await page.locator("#confirm").check();
     const merge = await capture(page, () => button(page, M.send).click());
     for (let i = 0; i < 2; i++) expect((await merge(page.request)).status()).toBeLessThan(400);
     expect(merges(source)).toBe(1);
     expect(sql(`select target_customer_id from public.customer_identity_merges where source_customer_id = '${source}'`)).toBe(target);
     expect(sql(`select archived_at is not null from public.customers where id = '${source}'`)).toBe("t");
     expect(sql(`select archived_at is null from public.customers where id = '${target}'`)).toBe("t");

     // The archived record's old link leads to the one that kept its history.
     await page.goto(`/en/app/customers/${source}`);
     await expect(page).toHaveURL(new RegExp(`/en/app/customers/${target}$`));
     await expect(page.getByRole("heading", { level: 1, name: targetName })).toBeVisible();
     await expectAccessible(page);
   });

   test("a seller is offered neither routing nor merging, and the database refuses both", async ({ page, request }) => {
     await as(page, "seller");
     const seller = api(request, await tokenOf(page.context()));
     const lead = await seller.rpc("create_lead", leadBody(unique("Dahab dive trip")));
     expect(lead.status()).toBe(200);
     const leadId: string = await lead.json();
     const email = `seller-${randomUUID().slice(0, 8)}@example.test`;
     const ids: string[] = [];
     for (const allow of [false, true]) {
       const made = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Omar Hany"), p_primary_email: email, p_branch_id: SINAI.branch, p_allow_duplicate: allow });
       expect(made.status()).toBe(200);
       ids.push(await made.json());
     }

     await page.goto("/en/app/leads");
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(page.locator('input[name="leadId"]')).toHaveCount(0);
     await page.goto(`/en/app/customers/${ids[1]}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(page.getByTestId("duplicate")).toHaveCount(0);
     await expect(page.getByRole("form", { name: M.title })).toHaveCount(0);

     expect((await seller.rpc("assign_lead_round_robin", { p_lead_id: leadId })).status()).toBeGreaterThanOrEqual(400);
     expect((await seller.rpc("merge_customer_identity", { p_source_customer_id: ids[1], p_target_customer_id: ids[0], p_reason: "not mine to merge" })).status()).toBeGreaterThanOrEqual(400);
     expect(leadState(leadId)).toBe("new");
     expect(merges(ids[1])).toBe(0);
   });
   ```

   The resulting file's Git blob is 1f1fec96b14b9f69841595a59c910f1918ce7b7c.

55. Check whether `apps/web/e2e/settings.spec.ts` contains `// FE-4: the app shell's language switch and the user's own settings.`; if so record Already Applied when its Git blob is 7c379b04b38b6586a94efd40ed7238323facc131, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/settings.spec.ts), and change nothing else:

   ```text
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { expectAccessible, signIn } from "./support";

   // FE-4: the app shell's language switch and the user's own settings.
   const email = (who: "employee" | "leaver") => accountEmail(test.info().project.name, who);

   async function as(page: Page, who: "employee" | "leaver") {
     await signIn(page, "en", email(who), en.SignIn);
     await expect(page).toHaveURL(/\/en\/app$/);
   }

   /**
    * With cacheComponents, Next keeps the page it left mounted but hidden (React Activity, display: none) so Back restores
    * it; a test id can then match the hidden copy too, so a test after a client navigation reads only the shown one.
    */
   const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

   async function expectNoOverflow(page: Page) {
     const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
     expect(overflow).toBeLessThanOrEqual(0);
   }

   test("the header switch keeps the page and its query", async ({ page }) => {
     await as(page, "employee");
     await page.goto("/en/app/customers?q=elsayed");
     await expect(shown(page, "customer-row")).toHaveCount(1);
     const link = shown(page, "locale-switch");
     await expect(link).toHaveAccessibleName("العربية");
     await link.click();
     await expect(page).toHaveURL(/\/ar\/app\/customers\?q=elsayed$/);
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(shown(page, "customer-row")).toHaveCount(1);
     await expect(page.getByRole("link", { name: ar.Nav.customers })).toHaveAttribute("aria-current", "page");
     await expectAccessible(page);
     await expectNoOverflow(page);
   });

   test("settings show the user's own profile and switch language", async ({ page }) => {
     await as(page, "employee");
     await page.getByRole("link", { name: en.Nav.settings }).click();
     await expect(page).toHaveURL(/\/en\/app\/settings$/);
     await expect(page.getByRole("link", { name: en.Nav.settings })).toHaveAttribute("aria-current", "page");
     await expect(shown(page, "settings-profile")).toContainText(email("employee"));
     await expect(shown(page, "settings-profile")).toContainText("Nile Travel");
     await expect(shown(page, "settings-roles")).toHaveText(en.Settings.role.employee);
     await expect(shown(page, "settings-two-step")).toHaveText(en.Settings.twoStepOff);
     await expectAccessible(page);
     await expectNoOverflow(page);

     await shown(page, "language-ar").click();
     await expect(page).toHaveURL(/\/ar\/app\/settings$/);
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Settings.title);
     await expect(shown(page, "language-ar")).toHaveAttribute("aria-current", "true");
     await expect(shown(page, "settings-roles")).toHaveText(ar.Settings.role.employee);
     await expectAccessible(page);
     await expectNoOverflow(page);
   });

   test("signing out everywhere ends the session on the other device too", async ({ browser }) => {
     const devices = [await browser.newContext(), await browser.newContext()];
     const [here, there] = await Promise.all(devices.map((d) => d.newPage()));
     await as(here, "leaver");
     await as(there, "leaver");
     await here.goto("/en/app/settings");
     await shown(here, "sign-out-everywhere").click();
     await expect(here).toHaveURL(/\/en\/sign-in$/);
     await there.goto("/en/app/customers");
     await expect(there).toHaveURL(/\/en\/sign-in$/);
     await Promise.all(devices.map((d) => d.close()));
   });

   test("the workspace shows the four figures the user's access counts", async ({ page }) => {
     await as(page, "employee");
     const kpis = shown(page, "kpis");
     await expect(kpis.locator("li")).toHaveCount(4);
     await expect(shown(page, "kpi-open-leads")).toHaveText(/^\d[\d,]*$/);
     await expect(page.getByRole("link", { name: en.Nav.workspace })).toHaveAttribute("aria-current", "page");
     await expectAccessible(page);
     await expectNoOverflow(page);
   });

   test("the theme switch turns dark mode on and keeps it after a reload", async ({ page }) => {
     await as(page, "employee");
     const html = page.locator("html");
     await page.emulateMedia({ colorScheme: "light" });
     await expect(html).not.toHaveClass(/\bdark\b/);
     await shown(page, "theme-toggle").click();
     await expect(html).toHaveClass(/\bdark\b/);
     await page.reload();
     await expect(html).toHaveClass(/\bdark\b/);
     await expectAccessible(page);

     await page.goto("/en/app/settings");
     await expect(shown(page, "appearance-dark")).toHaveAttribute("aria-pressed", "true");
     await shown(page, "appearance-light").click();
     await expect(html).not.toHaveClass(/\bdark\b/);
     await expect(shown(page, "appearance-light")).toHaveAttribute("aria-pressed", "true");
     await expectAccessible(page);
   });
   ```

   The resulting file's Git blob is 7c379b04b38b6586a94efd40ed7238323facc131.

56. Check whether `apps/web/e2e/shell.spec.ts` contains `import { expect, test } from "./fixtures";`; if so record Already Applied when its Git blob is 6adb78478d87abf3120be656d09212dc0611dc08, and otherwise stop and report. Otherwise make exactly these 4 edits (the FE-4 file apps/web/e2e/shell.spec.ts), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { expect, test } from "@playwright/test";
   ```
   with
   ```text
   import { expect, test } from "./fixtures";
   ```

   b) immediately after the lines
   ```text
     await expect(page).toHaveURL(/\/ar$/);
   });

   ```
   insert
   ```text
   test("an unprefixed page goes to the Arabic default", async ({ page }) => {
     await page.goto("/sign-in");
     await expect(page).toHaveURL(/\/ar\/sign-in$/);
   });

   test("the language opened last is remembered", async ({ page }) => {
     await page.goto("/en/sign-in");
     await page.goto("/sign-in");
     await expect(page).toHaveURL(/\/en\/sign-in$/);
     await page.goto("/");
     await expect(page).toHaveURL(/\/en$/);
     await page.getByTestId("locale-switch").click();
     await expect(page).toHaveURL(/\/ar$/);
     await page.goto("/sign-in");
     await expect(page).toHaveURL(/\/ar\/sign-in$/);
   });

   ```

   c) immediately after the lines
   ```text
         expect(result.violations).toEqual([]);
       });

   ```
   insert
   ```text
       test("the sign-in page switches language in one click", async ({ page }) => {
         await page.goto(`/${c.locale}/sign-in`);
         const link = page.getByTestId("locale-switch");
         await expect(link).toHaveAccessibleName(c.other === "ar" ? "العربية" : "English");
         await expect(link).toHaveAttribute("hreflang", c.other);
         await link.click();
         await expect(page).toHaveURL(new RegExp(`/${c.other}/sign-in$`));
         await expect(page.locator("html")).toHaveAttribute("lang", c.other);
       });

   ```

   d) replace the line
   ```text
         await page.getByRole("link").first().click();
   ```
   with
   ```text
         await page.getByTestId("locale-switch").click();
   ```

   The resulting file's Git blob is 6adb78478d87abf3120be656d09212dc0611dc08.

57. Check whether `apps/web/e2e/staff.ts` contains `// The staff write tests' shared helpers. The writers are Sinai Trips staff, so nothing they write c`; if so record Already Applied when its Git blob is d09a9ca9c9bc38700cc42036c6d27b26155dbe75, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/staff.ts), and change nothing else:

   ```text
   import { execFileSync } from "node:child_process";
   import { randomUUID } from "node:crypto";
   import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
   import en from "../messages/en.json";
   import { accountEmail, place } from "../scripts/local-fixture.mjs";
   import { readSession, signIn } from "./support";

   // The staff write tests' shared helpers. The writers are Sinai Trips staff, so nothing they write changes what the read
   // tests count.
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger";
   const email = (who: Who) => accountEmail(test.info().project.name, who);
   export const SINAI = { branch: place("c", "b1"), sales: place("c", "d1") };

   /** A title no other run or project has used, so counting it counts this test's writes only. */
   export const unique = (what: string) => `${what} ${test.info().project.name} ${randomUUID().slice(0, 8)}`;

   /** One value as the database holds it, bypassing RLS: a reading the app under test cannot influence. */
   export function sql(query: string) {
     return execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-c", query], { encoding: "utf8" }).trim();
   }
   export const count = (query: string) => Number(sql(query));

   /** The account's user id in its company, as the database holds it. */
   export const userId = (who: Who) => sql(`select u.id from public.users u join auth.users a on a.id = u.auth_user_id where a.email = '${email(who)}'`);

   export async function as(page: Page, who: Who) {
     await signIn(page, "en", email(who), en.SignIn);
     await expect(page).toHaveURL(/\/en\/app$/);
   }

   export async function tokenOf(context: BrowserContext) {
     return (await readSession(context)).session.access_token as string;
   }

   export const leadBody = (title: string, key: string | null = randomUUID()) => ({
     p_branch_id: SINAI.branch,
     p_department_id: SINAI.sales,
     p_lead_source_code: "manual_entry",
     p_title: title,
     p_idempotency_key: key,
   });

   export async function logInteraction(page: Page, summary: string) {
     await page.locator("#interactionType").selectOption("phone_call");
     await page.getByLabel(en.Crm.write.summary).fill(summary);
     await page.getByRole("button", { name: en.Crm.write.logInteraction }).click();
   }

   export const writeError = (page: Page) => page.locator("[data-error]");

   /** Stops the browser's next server-action POST and returns it, so a test can send it again itself. */
   export async function capture(page: Page, send: () => Promise<void>) {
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
   ```

   The resulting file's Git blob is d09a9ca9c9bc38700cc42036c6d27b26155dbe75.

58. Check whether `apps/web/e2e/tasks.spec.ts` contains `// FE-4b: tasks on the local stack. The writers are Sinai Trips staff (seller: CREATE_TASK and COMPL`; if so record Already Applied when its Git blob is 2f11097de7e7b150afc4127028e49eaf7bd7b8ac, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/e2e/tasks.spec.ts), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import en from "../messages/en.json";
   import { as, capture, count, leadBody, sql, tokenOf, unique, userId, writeError } from "./staff";
   import { api, expectAccessible } from "./support";

   // FE-4b: tasks on the local stack. The writers are Sinai Trips staff (seller: CREATE_TASK and COMPLETE_TASK; manager:
   // also ASSIGN_TASK). Every refusal is the database's (create_task, advance_task, assign_task, RLS); the test checks that
   // the app shows it and that the rows are what one request should leave. Each test cancels the tasks it opened, so the
   // seller's own list stays short across runs.
   const T = en.Crm.tasks;
   const tasksTitled = (title: string) => count(`select count(*) from public.tasks where title = $t$${title}$t$`);
   const taskOf = (title: string) => sql(`select id from public.tasks where title = $t$${title}$t$`);
   const statusOf = (id: string) => sql(`select task_status_code from public.tasks where id = '${id}'`);
   const ownerOf = (id: string) => sql(`select owner_user_id from public.tasks where id = '${id}'`);
   const eventsOf = (id: string, type: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = '${type}'`);
   const openTasksOf = (user: string) => count(`select count(*) from public.tasks where owner_user_id = '${user}' and not is_archived and task_status_code in ('open', 'in_progress', 'overdue')`);
   /** Noon (or another hour) on a Cairo calendar day, `days` from today, as the database computes it. */
   const cairoDay = (days: number, hour = "12:00") =>
     sql(`select to_json(((now() at time zone 'Africa/Cairo')::date + ${days} + time '${hour}') at time zone 'Africa/Cairo') #>> '{}'`);
   const cairoLocal = (iso: string) => sql(`select to_char(timestamptz '${iso}' at time zone 'Africa/Cairo', 'YYYY-MM-DD"T"HH24:MI')`);
   const row = (page: Page, title: string) => page.getByTestId("task-row").filter({ hasText: title });

   async function openTask(db: ReturnType<typeof api>, title: string, extra: Record<string, unknown> = {}) {
     const made = await db.rpc("create_task", { p_title: title, p_task_type_code: "follow_up", ...extra });
     expect(made.status()).toBe(200);
     return (await made.json()) as string;
   }

   async function cancel(db: ReturnType<typeof api>, ids: string[]) {
     for (const id of ids) await db.rpc("advance_task", { p_task_id: id, p_to_status: "cancelled", p_reason: null });
   }

   test("a seller adds a task to a lead, a replayed form or move writes once, and the menu counts it", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const seller = userId("seller");
     const made = await db.rpc("create_lead", leadBody(unique("Fayoum weekend")));
     expect(made.status()).toBe(200);
     const leadId: string = await made.json();

     await page.goto(`/en/app/leads/${leadId}`);
     await expect(page.getByRole("heading", { level: 2, name: T.title })).toBeVisible();
     await expect(page.getByText(T.none)).toBeVisible();
     await expectAccessible(page);

     // The form's own post, sent twice more after the browser's send was stopped: one task, due on the Cairo hour typed.
     const title = unique("Send the Fayoum quote");
     const due = cairoLocal(cairoDay(1, "10:30"));
     await page.locator("#taskTitle").fill(title);
     await page.locator("#dueAt").fill(due);
     const create = await capture(page, () => page.getByRole("button", { name: T.add }).click());
     expect(tasksTitled(title)).toBe(0);
     for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
     expect(tasksTitled(title)).toBe(1);
     const taskId = taskOf(title);
     expect(cairoLocal(sql(`select to_json(due_at) #>> '{}' from public.tasks where id = '${taskId}'`))).toBe(due);
     expect(sql(`select related_entity_type || ':' || related_entity_id || ':' || owner_user_id from public.tasks where id = '${taskId}'`)).toBe(`lead:${leadId}:${seller}`);

     // The menu shows the seller's own open tasks, as the database counts them.
     await page.goto(`/en/app/leads/${leadId}`);
     await expect(row(page, title)).toHaveAttribute("data-status", "open");
     const open = openTasksOf(seller);
     await expect(page.getByRole("link", { name: new RegExp(`\\b${open} open tasks?\\b`) })).toBeVisible();
     // A seller holds no ASSIGN_TASK, so no hand-over is offered.
     await expect(page.getByText(T.handOver)).toHaveCount(0);

     // Completing twice (the second a replay of the first post) moves the task once.
     const complete = await capture(page, () => row(page, title).getByRole("button", { name: T.move.completed }).click());
     for (let i = 0; i < 2; i++) expect((await complete(page.request)).status()).toBeLessThan(400);
     expect(statusOf(taskId)).toBe("completed");
     expect(eventsOf(taskId, "task_completed")).toBe(1);
     await page.goto(`/en/app/leads/${leadId}`);
     await expect(row(page, title)).toHaveAttribute("data-status", "completed");
     await expect(row(page, title).getByRole("button")).toHaveCount(0);
     const left = openTasksOf(seller);
     expect(left).toBe(open - 1);
     if (left) await expect(page.getByRole("link", { name: new RegExp(`\\b${left} open tasks?\\b`) })).toBeVisible();
     else await expect(page.getByTestId("task-badge")).toHaveCount(0);
   });

   test("a manager sees and hands over a seller's task; another company sees and moves nothing", async ({ page, browser, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const title = unique("Call the Luxor hotel");
     const taskId = await openTask(db, title);

     const managerContext = await browser.newContext();
     const manager = await managerContext.newPage();
     await as(manager, "manager");
     await manager.goto("/en/app/tasks?view=all");
     await expect(row(manager, title)).toBeVisible();
     await expectAccessible(manager);
     await row(manager, title).locator("summary", { hasText: T.handOver }).click();
     await row(manager, title).getByLabel(T.handOverTo).selectOption(userId("manager"));
     await row(manager, title).getByRole("button", { name: T.handOver }).click();
     await expect.poll(() => ownerOf(taskId)).toBe(userId("manager"));
     await expect(row(manager, title)).toBeVisible();
     const managerDb = api(request, await tokenOf(managerContext));
     await managerContext.close();

     // Another company: the task is not listed, and its moves and hand-over are refused.
     const otherContext = await browser.newContext();
     const other = await otherContext.newPage();
     await as(other, "other");
     await other.goto("/en/app/tasks?view=all");
     await expect(other.getByText(T.empty.all)).toBeVisible();
     await expect(row(other, title)).toHaveCount(0);
     const foreign = api(request, await tokenOf(otherContext));
     await otherContext.close();
     expect((await foreign.rpc("advance_task", { p_task_id: taskId, p_to_status: "completed", p_reason: null })).status()).toBeGreaterThanOrEqual(400);
     expect((await foreign.rpc("assign_task", { p_task_id: taskId, p_owner_user_id: userId("other"), p_owner_department_id: null, p_owner_branch_id: null, p_reason: null })).status()).toBeGreaterThanOrEqual(400);
     const planted = unique("Planted task");
     expect((await foreign.rpc("create_task", { p_title: planted, p_task_type_code: "follow_up", p_related_entity_type: "lead", p_related_entity_id: randomUUID() })).status()).toBeGreaterThanOrEqual(400);
     expect(statusOf(taskId)).toBe("open");
     expect(ownerOf(taskId)).toBe(userId("manager"));
     expect(tasksTitled(planted)).toBe(0);

     // The seller no longer owns it, so it leaves "My tasks" and stays in "All open"; the manager closes it.
     await page.goto("/en/app/tasks");
     await expect(row(page, title)).toHaveCount(0);
     await page.goto("/en/app/tasks?view=all");
     await expect(row(page, title)).toBeVisible();
     await cancel(managerDb, [taskId]);
     expect(statusOf(taskId)).toBe("cancelled");
   });

   test("a forged type or date is refused with what was typed kept", async ({ page }) => {
     await as(page, "seller");
     await page.goto("/en/app/tasks");
     await page.getByText(T.new).click();
     const title = unique("Forged type");
     await page.locator("#taskTitle").fill(title);
     await page.locator("#taskType").evaluate((select: HTMLSelectElement) => {
       select.options[0].value = "forged_type";
       select.value = "forged_type";
     });
     await page.getByRole("button", { name: T.add }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     await expect(page.locator("#taskTitle")).toHaveValue(title);
     await expectAccessible(page);
     expect(tasksTitled(title)).toBe(0);

     await page.goto("/en/app/tasks");
     await page.getByText(T.new).click();
     const dated = unique("Forged date");
     await page.locator("#taskTitle").fill(dated);
     await page.locator("#dueAt").evaluate((input: HTMLInputElement) => {
       input.type = "text";
       input.value = "2026-02-30T25:00";
     });
     await page.getByRole("button", { name: T.add }).click();
     await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
     expect(tasksTitled(dated)).toBe(0);
   });

   test("open tasks fall on Cairo days, in both languages, at this width", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const days = { overdue: -1, today: 0, tomorrow: 1 } as const;
     const titles = { overdue: unique("Yesterday"), today: unique("Today"), tomorrow: unique("Tomorrow"), none: unique("Someday") };
     const ids = [
       ...(await Promise.all(Object.entries(days).map(([key, d]) => openTask(db, titles[key as keyof typeof days], { p_due_at: cairoDay(d) })))),
       await openTask(db, titles.none),
     ];

     for (const locale of ["en", "ar"] as const) {
       await page.goto(`/${locale}/app/tasks`);
       for (const [group, title] of Object.entries(titles)) {
         await expect(page.locator(`section[aria-labelledby="group-${group}"]`).getByTestId("task-row").filter({ hasText: title })).toBeVisible();
       }
       await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
       await expectAccessible(page);
       const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
       expect(overflow).toBeLessThanOrEqual(0);
     }
     await cancel(db, ids);
     await page.goto("/en/app/tasks?view=done");
     await expect(row(page, titles.today)).toHaveAttribute("data-status", "cancelled");
   });
   ```

   The resulting file's Git blob is 2f11097de7e7b150afc4127028e49eaf7bd7b8ac.

59. Check whether `apps/web/e2e/writes.spec.ts` contains `import { expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is 4ed1641362ca3a8bd48c1bf5cfde3fd0ef77f787, and otherwise stop and report. Otherwise make exactly these 6 edits (the FE-4 file apps/web/e2e/writes.spec.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { execFileSync } from "node:child_process";
   import { randomUUID } from "node:crypto";
   import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
   import en from "../messages/en.json";
   import { accountEmail, SINAI_VISA, TENANTS } from "../scripts/local-fixture.mjs";
   import { api, expectAccessible, localEnv, readSession, signIn } from "./support";
   ```
   with
   ```text
   import { randomUUID } from "node:crypto";
   import { expect, type Page, test } from "./fixtures";
   import en from "../messages/en.json";
   import { place, SINAI_VISA, TENANTS } from "../scripts/local-fixture.mjs";
   import { as, capture, count, leadBody, logInteraction, SINAI, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible, localEnv } from "./support";
   ```

   b) replace the lines
   ```text
   // server's; the test only checks that the app shows it and that the row count is what one request should leave.
   type Who = "seller" | "manager" | "newcomer" | "other";
   const email = (who: Who) => accountEmail(test.info().project.name, who);
   const SINAI = { branch: "fe1c0000-0000-0000-0000-0000000000b1", sales: "fe1c0000-0000-0000-0000-0000000000d1" };
   ```
   with
   ```text
   // server's; the test only checks that the app shows it and that the row count is what one request should leave.
   ```

   c) replace the lines
   ```text

   /** A title no other run or project has used, so counting it counts this test's writes only. */
   const unique = (what: string) => `${what} ${test.info().project.name} ${randomUUID().slice(0, 8)}`;

   /** Rows as the database holds them, bypassing RLS: a count the app under test cannot influence. */
   function count(sql: string) {
     const out = execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql], { encoding: "utf8" });
     return Number(out.trim());
   }
   ```
   with
   ```text

   ```

   d) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   f) replace the line
   ```text
     }, `fe1b0000-0000-0000-0000-0000000000b1|fe1b0000-0000-0000-0000-0000000000d1`);
   ```
   with
   ```text
     }, `${place("b", "b1")}|${place("b", "d1")}`);
   ```

   The resulting file's Git blob is 4ed1641362ca3a8bd48c1bf5cfde3fd0ef77f787.

60. Check whether `apps/web/scripts/local-fixture.mjs` contains `//   scripts/seed-local.mjs (npm run seed:local)   the demo world, for trying the app by hand`; if so record Already Applied when its Git blob is bd5b96951f69332f4004927bf618a003a88b8201, and otherwise stop and report. Otherwise make exactly these 22 edits (the FE-4 file apps/web/scripts/local-fixture.mjs), each matched once, and change nothing else:

   a) replace the lines
   ```text
   //   scripts/seed-local.mjs (npm run seed:local)   demo accounts for trying the app by hand
   //   e2e/global-setup.ts                           one set of accounts per Playwright project, so projects never share an MFA state
   ```
   with
   ```text
   //   scripts/seed-local.mjs (npm run seed:local)   the demo world, for trying the app by hand
   //   e2e/global-setup.ts                           the e2e world: one set of accounts per Playwright project, so projects never
   //                                                 share an MFA state
   //
   // The two worlds never share a row: the same companies and people under their own tenant ids, slugs, staff ids and email
   // domains, so nothing typed by hand in the demo can change what a test counts (FE-4: a demo lead once broke three tests).
   ```

   b) replace the lines
   ```text
   export const TENANTS = {
     a: { id: "fe1a0000-0000-0000-0000-000000000000", name: "Nile Travel", slug: "fe1-nile-travel" },
     b: { id: "fe1b0000-0000-0000-0000-000000000000", name: "Delta Tours", slug: "fe1-delta-tours" },
     c: { id: "fe1c0000-0000-0000-0000-000000000000", name: "Sinai Trips", slug: "fe1-sinai-trips" },
   ```
   with
   ```text
   const COMPANIES = { a: { name: "Nile Travel", slug: "nile-travel" }, b: { name: "Delta Tours", slug: "delta-tours" }, c: { name: "Sinai Trips", slug: "sinai-trips" } };

   /** Per world: the tenant id prefix, one staff id prefix per group (ROLES, WRITERS, SOLO), and the email domain. */
   const WORLDS = {
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7"], domain: () => "e2e.test" },
   ```

   c) immediately after the lines
   ```text
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7"], domain: () => "e2e.test" },
   };
   ```
   insert
   ```text
   const worldOf = (slot) => (slot === "demo" ? "demo" : "e2e");

   /** Company k's Cairo branch (unit b1), its Sales department (d1) or its Visa department (d2), in world w. */
   const at = (w, k, unit) => `${WORLDS[w].tenant}${k}0000-0000-0000-0000-0000000000${unit}`;
   const tenantsOf = (w) =>
     Object.fromEntries(
       Object.entries(COMPANIES).map(([k, c]) => [k, { id: `${WORLDS[w].tenant}${k}0000-0000-0000-0000-000000000000`, name: c.name, slug: `${WORLDS[w].tenant}-${c.slug}` }]),
     );

   /** The e2e world's companies: what the tests address. The demo world's are DEMO_TENANTS. */
   export const TENANTS = tenantsOf("e2e");
   export const DEMO_TENANTS = tenantsOf("demo");
   /** A branch or department of the e2e world (see `at`). */
   export const place = (k, unit) => at("e2e", k, unit);
   ```

   d) immediately after the lines
   ```text
     newcomer: { tenant: "c", role: "employee", name: "Dina Samir", unclaimed: true },
   };

   ```
   insert
   ```text
   /**
    * FE-4: accounts only one test signs in as, so what that test does to them (sign out everywhere, enrol TOTP) touches no
    * other test. leaver: an employee of the third company. marketer: the third company's CEO, the one role besides
    * owner that holds the marketing keys (VIEW_MARKETING_DASHBOARD, MANAGE_MARKETING_CAMPAIGN); high risk, so must enrol TOTP.
    * merger (FE-4d): another CEO of the third company, for the customer merge (MERGE_CUSTOMER_IDENTITY, held by owner and
    * CEO only); a TOTP enrolment of its own, so the merge test never races the marketer's.
    */
   export const SOLO = {
     leaver: { tenant: "c", role: "employee", name: "Karim Adel" },
     marketer: { tenant: "c", role: "ceo", name: "Salma Nabil" },
     merger: { tenant: "c", role: "ceo", name: "Yasmin Adly" },
   };

   const GROUPS = [ROLES, WRITERS, SOLO];
   const groupIndex = (who) => GROUPS.findIndex((g) => who in g);

   ```

   e) replace the lines
   ```text
   /** A second department of Nile Travel's Cairo branch: its leads are outside the Sales employees' queue. */
   const VISA_DEPARTMENT = "fe1a0000-0000-0000-0000-0000000000d2";
   /** The same in Sinai Trips: a placement its Sales staff may not create leads in. */
   export const SINAI_VISA = "fe1c0000-0000-0000-0000-0000000000d2";
   ```
   with
   ```text
   // Each company a and c also has a Visa department (unit d2): Nile Travel's holds a lead outside the Sales employees' queue.
   /** Sinai Trips' Visa department: a placement its Sales staff may not create leads in. */
   export const SINAI_VISA = place("c", "d2");
   ```

   f) replace the line
   ```text
   const person = (who) => ROLES[who] ?? WRITERS[who];
   ```
   with
   ```text
   const person = (who) => GROUPS[groupIndex(who)][who];
   ```

   g) replace the line
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS} who */
   ```
   with
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO} who */
   ```

   h) replace the line
   ```text
     const domain = who in WRITERS ? "fe3.test" : "fe1.test";
   ```
   with
   ```text
     const domain = WORLDS[worldOf(slot)].domain(groupIndex(who));
   ```

   i) replace the lines
   ```text
     const [group, p] = who in WRITERS ? [WRITERS, "fe3"] : [ROLES, "fe1"];
     const n = (SLOTS.indexOf(slot) * 3 + Object.keys(group).indexOf(who) + 1).toString(16).padStart(2, "0");
   ```
   with
   ```text
     // Three ids per slot per group (ROLES and WRITERS hold three each); a larger group needs a new prefix, not a fourth.
     const g = groupIndex(who);
     const p = WORLDS[worldOf(slot)].staff[g];
     const n = (SLOTS.indexOf(slot) * 3 + Object.keys(GROUPS[g]).indexOf(who) + 1).toString(16).padStart(2, "0");
   ```

   j) replace the lines
   ```text
   function worldSql(accounts) {
     const t = Object.values(TENANTS);
     const branch = (k) => `fe1${k}0000-0000-0000-0000-0000000000b1`;
     const dept = (k) => `fe1${k}0000-0000-0000-0000-0000000000d1`;
   ```
   with
   ```text
   function worldSql(w, accounts) {
     const tenants = tenantsOf(w);
     const t = Object.values(tenants);
     const branch = (k) => at(w, k, "b1");
     const dept = (k) => at(w, k, "d1");
   ```

   k) replace the line
   ```text
     ${Object.entries(TENANTS).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}
   ```
   with
   ```text
     ${Object.entries(tenants).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}
   ```

   l) replace the lines
   ```text
     ${Object.entries(TENANTS).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")},
     ('${VISA_DEPARTMENT}', '${TENANTS.a.id}', '${branch("a")}', 'operations', 'Visa'),
     ('${SINAI_VISA}', '${TENANTS.c.id}', '${branch("c")}', 'operations', 'Visa')
   ```
   with
   ```text
     ${Object.entries(tenants).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")},
     ('${at(w, "a", "d2")}', '${tenants.a.id}', '${branch("a")}', 'operations', 'Visa'),
     ('${at(w, "c", "d2")}', '${tenants.c.id}', '${branch("c")}', 'operations', 'Visa')
   ```

   m) replace the line
   ```text
     ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
   ```
   with
   ```text
     ${staff.map((s) => `('${s.staff}', '${tenants[s.tenant].id}', '${s.name}', '${s.email}', true, ${s.unclaimed ? "null" : `'${s.auth}'`})`).join(",\n  ")}
   ```

   n) replace the line
   ```text
     ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${branch(s.tenant)}'::uuid, '${dept(s.tenant)}'::uuid)`).join(",\n  ")}
   ```
   with
   ```text
     ${staff.map((s) => `('${tenants[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${branch(s.tenant)}'::uuid, '${dept(s.tenant)}'::uuid)`).join(",\n  ")}
   ```

   o) replace the line
   ```text
     ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}')`).join(",\n  ")}
   ```
   with
   ```text
     ${staff.map((s) => `('${tenants[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}')`).join(",\n  ")}
   ```

   p) replace the line
   ```text
   function crmSql(slot) {
   ```
   with
   ```text
   function crmSql(w, slot) {
   ```

   q) replace the lines
   ```text
     const a = TENANTS.a.id;
     const sales = "fe1a0000-0000-0000-0000-0000000000d1";
     const cairo = "fe1a0000-0000-0000-0000-0000000000b1";
   ```
   with
   ```text
     const a = tenantsOf(w).a.id;
     const sales = at(w, "a", "d1");
     const cairo = at(w, "a", "b1");
   ```

   r) replace the line
   ```text
     perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${VISA_DEPARTMENT}',
   ```
   with
   ```text
     perform public.create_lead(p_branch_id => '${cairo}', p_department_id => '${at(w, "a", "d2")}',
   ```

   s) replace the lines
   ```text
     perform public.create_lead(p_branch_id => 'fe1b0000-0000-0000-0000-0000000000b1',
       p_department_id => 'fe1b0000-0000-0000-0000-0000000000d1', p_lead_source_code => 'manual_entry',
   ```
   with
   ```text
     perform public.create_lead(p_branch_id => '${at(w, "b", "b1")}',
       p_department_id => '${at(w, "b", "d1")}', p_lead_source_code => 'manual_entry',
   ```

   t) immediately after the line
   ```text
   export async function seed({ slots, password }) {
   ```
   insert
   ```text
     const w = worldOf(slots[0]);
     if (slots.some((slot) => worldOf(slot) !== w)) throw new Error("One seed run prepares one world: the demo slot or the e2e slots, never both.");
   ```

   u) replace the line
   ```text
     const accounts = slots.flatMap((slot) => [...Object.keys(ROLES), ...Object.keys(WRITERS)].map((who) => ({ slot, who })));
   ```
   with
   ```text
     const accounts = slots.flatMap((slot) => GROUPS.flatMap((g) => Object.keys(g)).map((who) => ({ slot, who })));
   ```

   v) replace the line
   ```text
     psql(`begin;\n${worldSql(accounts)}\n${crmSql(slots[0])}\ncommit;`);
   ```
   with
   ```text
     psql(`begin;\n${worldSql(w, accounts)}\n${crmSql(w, slots[0])}\ncommit;`);
   ```

   The resulting file's Git blob is bd5b96951f69332f4004927bf618a003a88b8201.

61. Check whether `apps/web/scripts/local-stack.mjs` contains `* The pinned CLI from the root devDependency when installed (supabase 3.x ships it as one Node scrip`; if so record Already Applied when its Git blob is f960784be98bdd1c215f79a6f33bbb90cca48749, and otherwise stop and report. Otherwise make exactly these 4 edits (the FE-4 file apps/web/scripts/local-stack.mjs), each matched once, and change nothing else:

   a) replace the line
   ```text
   /** The pinned CLI from the root devDependency when installed, else the one on PATH; SUPABASE_CLI overrides both. */
   ```
   with
   ```text
   /**
    * The pinned CLI from the root devDependency when installed (supabase 3.x ships it as one Node script), else the one on
    * PATH; SUPABASE_CLI overrides both. Returns the command and the arguments that come before the CLI's own.
    */
   ```

   b) replace the lines
   ```text
     if (process.env.SUPABASE_CLI) return process.env.SUPABASE_CLI;
     const bin = join(repoRoot, "node_modules", "supabase", "bin", process.platform === "win32" ? "supabase.exe" : "supabase");
     return existsSync(bin) ? bin : "supabase";
   ```
   with
   ```text
     if (process.env.SUPABASE_CLI) return [process.env.SUPABASE_CLI, []];
     const script = join(repoRoot, "node_modules", "supabase", "dist", "supabase.js");
     return existsSync(script) ? [process.execPath, [script]] : ["supabase", []];
   ```

   c) replace the line
   ```text
       out = execFileSync(cli(), ["status", "-o", "json"], { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
   ```
   with
   ```text
       const [command, first] = cli();
       out = execFileSync(command, [...first, "status", "-o", "json"], { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
   ```

   d) replace the line
   ```text
       throw new Error("The local Supabase stack is not running. Start it from the repository root: supabase start");
   ```
   with
   ```text
       throw new Error("The local Supabase stack is not running. Start it from the repository root: npx supabase start");
   ```

   The resulting file's Git blob is f960784be98bdd1c215f79a6f33bbb90cca48749.

62. Check whether `apps/web/scripts/seed-local.mjs` contains `import { accountEmail, DEMO_TENANTS, ROLES, seed, SOLO, WRITERS } from "./local-fixture.mjs";`; if so record Already Applied when its Git blob is c77b998bfcdf063dc41962625dc7feb077425214, and otherwise stop and report. Otherwise make exactly these 2 edits (the FE-4 file apps/web/scripts/seed-local.mjs), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { accountEmail, ROLES, seed, TENANTS, WRITERS } from "./local-fixture.mjs";
   ```
   with
   ```text
   import { accountEmail, DEMO_TENANTS, ROLES, seed, SOLO, WRITERS } from "./local-fixture.mjs";
   ```

   b) replace the line
   ```text
   for (const [who, r] of Object.entries({ ...ROLES, ...WRITERS })) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${TENANTS[r.tenant].name})`);
   ```
   with
   ```text
   for (const [who, r] of Object.entries({ ...ROLES, ...WRITERS, ...SOLO })) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${DEMO_TENANTS[r.tenant].name})`);
   ```

   The resulting file's Git blob is c77b998bfcdf063dc41962625dc7feb077425214.

63. Check whether `apps/web/scripts/start-local.ps1` contains `# One-click local CRM, started by apps/web/start-local.cmd. Local only: no hosted database, no produ`; if so record Already Applied when its Git blob is c5b614e277c6b20f2426aeb6632a3e2ebbe875db, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/scripts/start-local.ps1), and change nothing else:

   ```text
   # One-click local CRM, started by apps/web/start-local.cmd. Local only: no hosted database, no production key.
   # 1. Docker, started and awaited (bounded) when it is not running.
   # 2. The project's local Supabase stack, through the pinned CLI (root devDependency). When a default port of
   #    supabase/config.toml (54320-54329) sits in a Windows excluded port range, the stack runs on 55320-55329 instead.
   # 3. The app's dependencies and its .env.local, through the app's own `npm run env:local`.
   # 4. The demo world, seeded through `npm run seed:local` only when the demo accounts cannot sign in with the saved
   #    password: a reseed resets every enrolled authenticator. The password lives outside the repository, in
   #    %LOCALAPPDATA%\ORVION\crm-demo-password.txt.
   # 5. The app on http://127.0.0.1:3000 (reused when it already answers); the browser opens when it is ready.
   $ErrorActionPreference = 'Stop'
   $web = Split-Path $PSScriptRoot -Parent
   $root = Split-Path (Split-Path $web -Parent) -Parent
   $app = 'http://127.0.0.1:3000'
   $pwFile = Join-Path $env:LOCALAPPDATA 'ORVION\crm-demo-password.txt'
   function Say([string]$m) { Write-Host "[$(Get-Date -Format HH:mm:ss)] $m" }
   function Fail([string]$m) { Write-Host "STOPPED: $m" -ForegroundColor Red; exit 1 }

   if (!(Test-Path (Join-Path $root 'supabase\config.toml'))) { Fail "no supabase\config.toml in $root" }
   foreach ($t in 'docker', 'npm') { if (!(Get-Command $t -ErrorAction SilentlyContinue)) { Fail "$t is not on PATH" } }

   # Windows can reserve the stack's default ports (Hyper-V, WSL); netsh lists the reserved ranges.
   $blocked = $false
   foreach ($line in (& netsh int ipv4 show excludedportrange protocol=tcp 2>$null)) {
       if ($line -match '^\s*(\d+)\s+(\d+)') {
           if ([int]$Matches[1] -le 54329 -and [int]$Matches[2] -ge 54320) { $blocked = $true }
       }
   }
   if ($blocked) {
       $env:SUPABASE_API_PORT = '55321'; $env:SUPABASE_DB_PORT = '55322'; $env:SUPABASE_DB_SHADOW_PORT = '55320'
       $env:SUPABASE_DB_POOLER_PORT = '55329'; $env:SUPABASE_STUDIO_PORT = '55323'; $env:SUPABASE_INBUCKET_PORT = '55324'
       $env:SUPABASE_ANALYTICS_PORT = '55327'; $env:SUPABASE_LOCAL_SMTP_PORT = '55324'
       Say 'Windows reserves the default stack ports here, so the stack uses 55320-55329.'
   }
   $studio = if ($blocked) { 55323 } else { 54323 }
   $mail = if ($blocked) { 55324 } else { 54324 }

   # 1. Docker (bounded wait: 3 minutes)
   & docker info *> $null
   if ($LASTEXITCODE) {
       $dd = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
       if (!(Test-Path $dd)) { Fail 'Docker is not running and Docker Desktop is not installed' }
       Say 'Starting Docker Desktop...'; Start-Process $dd
       $until = (Get-Date).AddMinutes(3)
       do { Start-Sleep 5; & docker info *> $null } while ($LASTEXITCODE -and (Get-Date) -lt $until)
       if ($LASTEXITCODE) { Fail 'Docker did not become ready in 3 minutes' }
   }

   # 2. The local Supabase stack, through the pinned CLI
   Push-Location $root
   try {
       # supabase 3.x ships the CLI as one Node script; scripts/local-stack.mjs runs the same one.
       $cli = Join-Path $root 'node_modules\supabase\dist\supabase.js'
       if (!(Test-Path $cli)) { Say 'Installing the pinned Supabase CLI (npm ci)...'; & npm ci; if ($LASTEXITCODE) { Fail 'npm ci failed in the repository root' } }
       & node $cli status -o json *> $null
       if ($LASTEXITCODE) {
           Say 'Starting the local Supabase stack (the first time can take several minutes)...'
           & node $cli start
           if ($LASTEXITCODE) { Fail 'supabase start failed (see above)' }
       } else { Say 'The local Supabase stack is running.' }
   } finally { Pop-Location }

   # 3. The app's dependencies and its .env.local
   Push-Location $web
   try {
       if (!(Test-Path 'node_modules\.bin\next.cmd')) { Say 'Installing app dependencies (npm ci)...'; & npm ci; if ($LASTEXITCODE) { Fail 'npm ci failed' } }
       & npm run --silent env:local; if ($LASTEXITCODE) { Fail 'npm run env:local failed' }
       $envText = Get-Content '.env.local' -Raw
       $api = [regex]::Match($envText, '(?m)^SUPABASE_URL=(.+)$').Groups[1].Value.Trim()
       $key = [regex]::Match($envText, '(?m)^SUPABASE_PUBLISHABLE_KEY=(.+)$').Groups[1].Value.Trim()

       # 4. The demo world: reseed only when a demo account cannot sign in with the saved password
       if (!(Test-Path $pwFile)) {
           New-Item -ItemType Directory -Force (Split-Path $pwFile) | Out-Null
           $b = [byte[]]::new(12); [Security.Cryptography.RandomNumberGenerator]::Fill($b)
           [IO.File]::WriteAllText($pwFile, [Convert]::ToBase64String($b).TrimEnd('=').Replace('+', '-').Replace('/', '_'))
       }
       $pw = (Get-Content $pwFile -Raw).Trim()
       $ready = $true
       foreach ($who in 'owner@fe1.test', 'seller@fe3.test', 'marketer@fe4.test') {
           try {
               Invoke-RestMethod -Method Post -Uri "$api/auth/v1/token?grant_type=password" -Headers @{ apikey = $key } `
                   -ContentType 'application/json' -Body (@{ email = $who; password = $pw } | ConvertTo-Json) | Out-Null
           } catch { $ready = $false }
       }
       if ($ready) { Say 'The demo accounts are ready (no reseed; enrolled authenticators are kept).' }
       else {
           Say 'Seeding the local demo world...'
           $env:FE1_DEMO_PASSWORD = $pw
           & npm run --silent seed:local; $rc = $LASTEXITCODE
           Remove-Item Env:FE1_DEMO_PASSWORD
           if ($rc) { Fail 'npm run seed:local failed' }
       }
       Write-Host ''
       Write-Host "  App:      $app" -ForegroundColor Cyan
       Write-Host "  Password: $pw   (every demo account; saved in $pwFile)" -ForegroundColor Cyan
       Write-Host '  Accounts (TOTP: enrols an authenticator app at first sign-in):'
       Write-Host '    Nile Travel   owner@fe1.test (owner, TOTP)   employee@fe1.test (employee)'
       Write-Host '    Delta Tours   other@fe1.test (employee)'
       Write-Host '    Sinai Trips   seller@fe3.test (employee)   manager@fe3.test (department manager)'
       Write-Host '                  marketer@fe4.test (CEO, TOTP)   merger@fe4.test (CEO, TOTP)   leaver@fe4.test (employee)'
       Write-Host "  Studio:   http://127.0.0.1:$studio   Mail: http://127.0.0.1:$mail"
       Write-Host ''

       # 5. The app: reuse one already serving, else run it here and open the browser when it answers
       $up = $false; try { Invoke-WebRequest "$app/" -TimeoutSec 3 -MaximumRedirection 0 -SkipHttpErrorCheck | Out-Null; $up = $true } catch {}
       if ($up) { Say 'The app is already running.'; Start-Process $app; exit 0 }
       Start-Job -ArgumentList $app {
           param($u); $until = (Get-Date).AddMinutes(3)
           while ((Get-Date) -lt $until) { try { Invoke-WebRequest "$u/" -TimeoutSec 5 -MaximumRedirection 0 -SkipHttpErrorCheck | Out-Null; Start-Process $u; return } catch { Start-Sleep 2 } }
       } | Out-Null
       Say 'Starting the app (the browser opens when it answers; close this window to stop it)...'
       & npm run dev -- --hostname 127.0.0.1 --port 3000
   } finally { Pop-Location }
   ```

   The resulting file's Git blob is c5b614e277c6b20f2426aeb6632a3e2ebbe875db.

64. Check whether `apps/web/start-local.cmd` contains `REM One-click local CRM: the local Supabase stack, the demo world and the app. Logic lives in script`; if so record Already Applied when its Git blob is 805cdde19a17d067628614326e715908c562e7ff, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-4 file apps/web/start-local.cmd), and change nothing else:

   ```text
   @echo off
   setlocal
   REM One-click local CRM: the local Supabase stack, the demo world and the app. Logic lives in scripts\start-local.ps1.
   pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-local.ps1"
   set "ORVION_EXIT=%ERRORLEVEL%"
   if not "%ORVION_EXIT%"=="0" pause
   exit /b %ORVION_EXIT%
   ```

   The resulting file's Git blob is 805cdde19a17d067628614326e715908c562e7ff.

65. Check whether `apps/web/README.md` contains `# ORVION web app (CRM staff interface: shell, workspace, customers, leads, tasks, marketing, setting`; if so record Already Applied when its Git blob is 1d8109518b4c001e82612b644f25591f8e9b5565, and otherwise stop and report. Otherwise make exactly these 12 edits (the FE-4 file apps/web/README.md), each matched once, and change nothing else:

   a) replace the line
   ```text
   # ORVION web app (FE-2: customer search, Customer 360 and the lead inbox)
   ```
   with
   ```text
   # ORVION web app (CRM staff interface: shell, workspace, customers, leads, tasks, marketing, settings)
   ```

   b) replace the line
   ```text
   English renders left to right. ADR-0032 in `reports/architecture-decision-records.md` records the stack.
   ```
   with
   ```text
   English renders left to right. ADR-0032 in `reports/architecture-decision-records.md` records the stack. The screen by
   screen specification, the reuse map and the design system are in the Workbench's `FE-SPEC.md` for Batch 6 FE-4.
   ```

   c) replace the lines
   ```text
   Everything here runs against the **local Supabase stack only**. No hosted project, key or deployment is wired, and the
   app only reads: no screen writes business data.
   ```
   with
   ```text
   Everything here runs against the **local Supabase stack only**. No hosted project, key or deployment is wired. The app
   writes business data only through the product's own RPCs (`src/app/actions/crm.ts`: create, move, convert and assign
   leads, record interactions, create customers, add contact methods and notes, record consent, create, advance and hand
   over tasks, create and move ad campaigns, record a lead's ad conversion, hand new leads out round-robin, merge a duplicate customer, claim a membership), each replay-safe; it never inserts, updates or deletes a table row directly.
   ```

   d) replace the line
   ```text
   Use Node 20.9 or newer and Docker. Start in the repository root:
   ```
   with
   ```text
   Use Node 20.9 or newer, PowerShell 7 and Docker.
   ```

   e) replace the line
   ```text
   1. `npm ci`, then `node_modules/.bin/supabase start`. This starts the local stack with the lockfile's CLI.
   ```
   with
   ```text
   **One click (Windows):** double-click `start-local.cmd` in this folder. It starts Docker if needed, starts the local
   stack with the lockfile's Supabase CLI, installs the app's dependencies, writes `.env.local`, seeds the demo world only
   when the demo accounts cannot sign in, and opens http://127.0.0.1:3000. It prints the demo password, which it keeps
   outside the repository in `%LOCALAPPDATA%\ORVION\crm-demo-password.txt`. Close its window to stop the app. When
   Windows reserves the stack's default ports (54320-54329; `netsh int ipv4 show excludedportrange protocol=tcp` lists the
   reserved ranges), it runs the stack on 55320-55329 instead, through the CLI's `SUPABASE_*_PORT` variables.

   **By hand,** starting in the repository root:

   1. `npm ci`, then `npx supabase start`. This starts the local stack with the lockfile's CLI.
   ```

   f) replace the lines
   ```text
   4. `npm run seed:local` creates the demo world: two companies, "Nile Travel" and "Delta Tours", their staff and their
      CRM records (customers, contacts, consent, credit, notes and leads), written once through the product's own RPCs.
      It prints a password once; set `FE1_DEMO_PASSWORD` to choose your own.
   ```
   with
   ```text
   4. `npm run seed:local` creates the demo world: three companies, "Nile Travel", "Delta Tours" and "Sinai Trips", their
      staff and their CRM records (customers, contacts, consent, credit, notes and leads), written
      through the product's own RPCs. It prints a password once; set `FE1_DEMO_PASSWORD` to choose your own.
   ```

   g) immediately after the lines
   ```text
   ### Demo accounts

   ```
   insert
   ```text
   Every account uses the one demo password. TOTP means the account enrols an authenticator app at its first sign-in and
   is challenged at every later one.

   ```

   h) replace the lines
   ```text
   | `owner@fe1.test` | Nile Travel | owner | Must enrol TOTP on first sign-in; then sees every customer and lead, the credit ceiling and confidential notes |
   | `employee@fe1.test` | Nile Travel | employee | Customers and the Sales department's leads, with no TOTP step; no credit ceiling, no confidential note |
   ```
   with
   ```text
   | `owner@fe1.test` | Nile Travel | owner, TOTP | Every customer and lead, the credit ceiling and confidential notes, Finance and Organization |
   | `employee@fe1.test` | Nile Travel | employee | Customers and the Sales department's leads; no credit ceiling, no confidential note |
   ```

   i) immediately after the line
   ```text
   | `other@fe1.test` | Delta Tours | employee | Only its own company; tenancy comes from row-level security |
   ```
   insert
   ```text
   | `seller@fe3.test` | Sinai Trips | employee | The everyday seller: leads, customers and tasks, with no routing or merging |
   | `manager@fe3.test` | Sinai Trips | department manager | Hands new leads out round-robin and reassigns them with a reason |
   | `newcomer@fe3.test` | Sinai Trips | employee | An invited membership not yet claimed |
   | `leaver@fe4.test` | Sinai Trips | employee | A colleague whose open tasks can be handed over |
   | `marketer@fe4.test` | Sinai Trips | CEO, TOTP | Ad campaigns and the offline conversions recorded on leads |
   | `merger@fe4.test` | Sinai Trips | CEO, TOTP | Merges a duplicate customer into the record that stays |
   ```

   j) replace the lines
   ```text
   - `/app`: the workspace, with the modules the signed-in role may open.
   - `/app/customers`: search by name, phone or email; `/app/customers/[id]`: Customer 360 (contacts, consent, notes,
     credit when the role may view it, leads and the timeline).
   - `/app/leads`: the lead inbox, filtered by status view and priority, 20 to a page; `/app/leads/[id]`: the lead, its
     interactions and its timeline.
   ```
   with
   ```text
   - Every `/app` page sits in one shell: a collapsible side menu on tablets and desktops (on the right in Arabic), a
     bottom tab bar on phones, and a top bar with the company and user, a one-click Arabic/English switch, a light/dark
     toggle and sign-out. Menu entries follow the user's effective permissions; the database still enforces them.
   - `/app`: the workspace: four figures (open leads, pipeline value, win rate, my sales this month in Cairo time) read
     from the `security_invoker` reporting views, so each role sees only what its row-level security allows, then the
     modules the signed-in role may open.
   - `/app/customers`: search by name, phone or email; `/app/customers/new`; `/app/customers/[id]`: Customer 360
     (contacts, consent, notes, credit when the role may view it, leads, tasks and the timeline) with its write forms.
     For a holder of MERGE_CUSTOMER_IDENTITY (CEO and owner) it lists possible duplicates (same phone, email or WhatsApp)
     and a merge form: the record that stays, a reason and a ticked confirmation. The merged record is archived and its
     old link opens the record that kept its history.
   - `/app/leads`: the lead inbox, filtered by status view and priority, 20 to a page. A holder of ASSIGN_LEAD sees the
     page's new, unassigned leads in a list to tick and hand out round-robin (each to the person in its branch and
     department assigned least recently); `/app/leads/new`
     (`?source=call` logs a phone call: ad or direct call source, caller's phone required);
     `/app/leads/[id]`: the lead, its interactions, moves, conversion, assignment
     and assignment history (a reassignment needs a reason), its tasks and its timeline.
   - `/app/tasks`: My tasks, All open and Done, the open ones grouped by Cairo day (overdue, today, tomorrow, this week,
     later, no date), with start, complete, cancel and, for a holder of ASSIGN_TASK, hand-over. At most 100 rows; when
     there are more the page says so. The menu shows the user's own open tasks as a number. Lead and customer pages have
     a Tasks section with a form for a task linked to that record.
   - `/app/marketing` (CEO and owner: VIEW_MARKETING_DASHBOARD, MANAGE_MARKETING_CAMPAIGN): ad campaigns (create with
     the platform's campaign id, run, pause, end, archive) and the conversions recorded on leads. A lead page shows a section
     to record a qualified call or lead as an offline conversion, with an optional campaign and value (only when the
     company has a currency). Nothing is sent to an ad platform: every conversion shows "Not sent".
   - `/app/settings`: profile, language, appearance (light, dark or the device's choice, kept in this browser), two-step
     verification and signing out everywhere.
   ```

   k) replace the line
   ```text
     running. They cover sign-in, the TOTP enrol and challenge flow, roles and tenancy, the CRM read journeys, and hostile
   ```
   with
   ```text
     running. They cover sign-in, the TOTP enrol and challenge flow, roles and tenancy, the CRM read journeys, the CRM writes, tasks, marketing, lead routing and the customer merge, and hostile
   ```

   l) immediately after the line
   ```text
     - Each Playwright project gets its own accounts, so the projects never share an MFA state.
   ```
   insert
   ```text
     - Specs import `test` and `expect` from `e2e/fixtures.ts`, whose `page.goto` also waits until React has revealed
       every streamed segment; without it a locator can briefly match a hidden copy and a hidden original.
     - The tests run in their own companies (slugs `fe2-*`, emails `@e2e.test`), never in the demo world's, so what you
       type into the demo by hand cannot change what a test counts.
   ```

   The resulting file's Git blob is 1d8109518b4c001e82612b644f25591f8e9b5565.

66. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-01 (CRM SPEC-347`; if so record Already Applied when its Git blob is 92fd7ce0d1e44d60ca6ffbaace7b74d6233a04dc, and otherwise stop and report. Otherwise make exactly these 2 edits (the dated SPEC-347 header with the older one kept as Previously, and the FE-4 recorded exception), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: `apps/web` adds the first business writes, activating a membership, creating a lead and logging an interaction on a lead, with react-hook-form and zod, each sent with a fresh idempotency key; the database adds `idempotency_keys` and an optional last `p_idempotency_key` argument on `create_lead` and `record_lead_interaction` (DC-2), removes the credit ceiling columns from the `public.customers` grant (CUST-18) and makes the lead handler check refuse an unassigned lead to a member without ASSIGN_LEAD (LEAD-7). `ENABLE-CLIENT-WRITES` is REACHED on the local test stack; DC-2 leaves the registry as completed and CONV-10 moves to its own trigger. Everything runs on the local stack; the two migrations reach Primary only under the owner's exact Gate 2.)
   ```
   with
   ```text
   Last updated: 2026-12-01 (CRM SPEC-347, the FE-4 workspace: `apps/web` gains a sidebar shell whose top bar switches Arabic and English in one click and remembers the choice, a light, dark or system theme through `next-themes`, a settings page, workspace figures read through the `security_invoker` views, my tasks with their moves and hand-over, a marketing page for campaigns and recorded offline conversions that are never sent, call capture as a new lead, a new customer form, round-robin lead distribution, reassignment with a required reason and its history, and the merge of a duplicate customer identity. The proxy matcher's escape is fixed, so `/app` and `/sign-in` no longer return 404, and `apps/web/start-local.cmd` starts the local stack, the demo world and the app in one click. It changes no migration, database object, hosting or key; the three database findings of its sandbox are carried by the next contract.)

   Previously: 2026-11-30 (CRM SPEC-346, the FE-3 client writes: `apps/web` adds the first business writes, activating a membership, creating a lead and logging an interaction on a lead, with react-hook-form and zod, each sent with a fresh idempotency key; the database adds `idempotency_keys` and an optional last `p_idempotency_key` argument on `create_lead` and `record_lead_interaction` (DC-2), removes the credit ceiling columns from the `public.customers` grant (CUST-18) and makes the lead handler check refuse an unassigned lead to a member without ASSIGN_LEAD (LEAD-7). `ENABLE-CLIENT-WRITES` is REACHED on the local test stack; DC-2 leaves the registry as completed and CONV-10 moves to its own trigger. Everything runs on the local stack; the two migrations reach Primary only under the owner's exact Gate 2.)
   ```

   b) immediately after the lines
   ```text
   **Recorded exception, 2026-11-29, CRM FE-3 client writes.** After CRM SPEC-344 at `f8fac95`, the Batch 6 delegation builds FE-3 in the owner's AFK mode, as its own contract, under the owner's approval of `ENABLE-CLIENT-WRITES` for FE-3 on the local test stack only, given on 2026-11-29 and effective once FE-2 was released. SPEC-346, the successor of the Cancelled SPEC-345 whose Write Scope left the database smoke at 78 public tables, adds the first client writes, membership activation, a new lead and a lead interaction, and DC-2 write idempotency for the two data writes before them; authorization stays in the database, and the interface only reflects it. Its tests run against the real local stack: a replayed key writes once, a key reused with another request is refused, overlapping sessions write once per key, a member writes nothing for another tenant or for a lead they do not handle, and axe finds no WCAG A/AA violation in Arabic and English at 390 px and on desktop. The sandbox found and fixed CUST-18 (the credit ceiling read from `public.customers`) and LEAD-7 (an unassigned lead open to every member). `ENABLE-CLIENT-WRITES` is REACHED: DC-2 is completed for the writes that exist, with the rule that a later mutating RPC takes a key in the contract that first exposes it, and CONV-10 waits on its own trigger. The two migrations reach Primary only under the owner's Gate 2 for the exact frozen Draft. It adds no hosting, spend or key; OD-5, CRM-AUTH-RATELIMIT and hosting stay the owner's, APP-1 stays open, and Phase 8 transport keeps its own gates. The Original and release gates remain enforced.

   ```
   insert
   ```text
   **Recorded exception, 2026-12-01, CRM FE-4 workspace.** After CRM SPEC-346 at `cd377bb`, the Batch 6 delegation builds FE-4 in the owner's AFK mode, as its own contract, on the local test stack only, under the owner's 2026-11-30 order to continue the whole frontend roadmap so the owner can test the CRM. SPEC-347 adds the workspace shell, settings, tasks, the Google Ads call-quality screens and lead routing and identity on the database functions that already exist; authorization stays in the database, and the interface only reflects it. Its tests run against the real local stack: a replayed task, campaign, conversion, distribution or merge writes once, a member of another company lists nothing and is refused every write, a seller sees no marketing, distribution or merge control and the database refuses those calls, and axe finds no WCAG A/AA violation in Arabic and English, light and dark, at 390 px and on desktop. The sandbox found three database defects, carried by SPEC-348 as a migration with pgTAP under the owner's standing Gate 2: any CREATE_TASK holder may set any task owner in the tenant, `create_task` and the customer writes take no idempotency key (DC-2), and `offline_conversions` is readable by every member of the tenant. It also made the duplicate check before a customer create fail closed in the app, since the database itself refuses only a second primary phone. Conversions are recorded and never sent: Phase 8 transport keeps its own gates. It adds no hosting, spend or key; OD-5, CRM-AUTH-RATELIMIT and hosting stay the owner's, and APP-1 stays open. The Original and release gates remain enforced.

   ```

   The resulting file's Git blob is 92fd7ce0d1e44d60ca6ffbaace7b74d6233a04dc.

67. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, the root manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-347: The FE-4 workspace is built.**` via the normal lifecycle.

## Acceptance Criteria

- [x] The web lockfile pins `next-themes` exactly. `check: blob apps/web/package-lock.json e8105178e4a99813ca05d2658487c48a23ae855e`
- [x] The web package manifest pins `next-themes` exactly. `check: blob apps/web/package.json 79b2ce3e2a6bd2f2a5f8b034c8a60a080dfd28d1`
- [x] The mobile breakpoint hook exists exactly. `check: blob apps/web/src/hooks/use-mobile.ts 99db0875932f644153417bc27d7bf3f2d824219b`
- [x] The locale routing exists exactly. `check: blob apps/web/src/i18n/routing.ts 35fcaa042986a35d2efaa430d3a5b0b8e3cea671`
- [x] The form parsing tests exist exactly. `check: blob apps/web/src/lib/crm-forms.test.ts d26bd633173a3360d85d9db78b015b07de334046`
- [x] The form parsing exists exactly. `check: blob apps/web/src/lib/crm-forms.ts 2accc624a00c38a678075c39f5f38661fec43038`
- [x] The input bound tests exist exactly. `check: blob apps/web/src/lib/crm-params.test.ts db23e8509a0c54f82818e355f90fafc6c993864a`
- [x] The input bounds exist exactly. `check: blob apps/web/src/lib/crm-params.ts adca8d43db7e855d3c5a30ec621ef2898de7d529`
- [x] The CRM data-access module exists exactly. `check: blob apps/web/src/lib/crm.ts 207c28884791af05a6d585f2192c9fd6768e1d8f`
- [x] The session data-access layer exists exactly. `check: blob apps/web/src/lib/dal.ts bfcc2165ee9c2da759e38d842cf52895b91ac73e`
- [x] The proxy exists exactly. `check: blob apps/web/src/proxy.ts 0c8693fce26d4acfbd8003987b5de9ad2e1a4083`
- [x] The sidebar component exists exactly. `check: blob apps/web/src/components/ui/sidebar.tsx e21e2adc800fc0b13bf452945181897cfbb51540`
- [x] The skeleton component exists exactly. `check: blob apps/web/src/components/ui/skeleton.tsx b7f61b3aa51edcfcce89bb38fb161fc251cf983c`
- [x] The tooltip component exists exactly. `check: blob apps/web/src/components/ui/tooltip.tsx 90f8d27136ec4492c9f0e22407ecde9962bb2b50`
- [x] The appearance choice exists exactly. `check: blob apps/web/src/components/app/appearance-choice.tsx 64b5f5ed57e127de54f5848e9a8bce7586dbcdfd`
- [x] The workspace figure cards exist exactly. `check: blob apps/web/src/components/app/kpi-cards.tsx 4a7ec5d9709366323f9e400a03a2942580afb9f7`
- [x] The language switch exists exactly. `check: blob apps/web/src/components/app/locale-switch.tsx ca82a213dc3f38737d27cbd0e086e727ed49ac9e`
- [x] The navigation links exist exactly. `check: blob apps/web/src/components/app/nav-links.tsx b41cf3a76bfd87a518540f8f58b69850bdaea9ff`
- [x] The theme provider exists exactly. `check: blob apps/web/src/components/app/theme-provider.tsx 8a0a274cc52f8263157c241fa342004ff70bbb02`
- [x] The theme toggle exists exactly. `check: blob apps/web/src/components/app/theme-toggle.tsx b7955f8a38502a6bdabb396b02a64da4df9e0ded`
- [x] The authentication shell exists exactly. `check: blob apps/web/src/components/auth/auth-shell.tsx 08d7514be0b3ce6f6eec385406fe1d1cd0003228`
- [x] The loading block exists exactly. `check: blob apps/web/src/components/crm/busy.tsx 93002279fc881a2325b758f5d67d082ed66df80f`
- [x] The task list exists exactly. `check: blob apps/web/src/components/crm/task-list.tsx dc22ea6a38ca2ff519c97da4ebb35e66dab5a5a7`
- [x] The write forms exist exactly. `check: blob apps/web/src/components/crm/write-forms.tsx f3fef089645f5b2be9065902e149ad506cafdd24`
- [x] The Customer 360 page exists exactly. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 060839c9dc316229800024763f6456bef9e03531`
- [x] The new customer page exists exactly. `check: blob apps/web/src/app/[locale]/app/customers/new/page.tsx 56847dfc1b81f9b7b6fe2a5235d721eb98dd9198`
- [x] The customer search page exists exactly. `check: blob apps/web/src/app/[locale]/app/customers/page.tsx 9c0c3489f9f0bef1db3b3c3365e2a3c5faa63a1b`
- [x] The workspace error page exists exactly. `check: blob apps/web/src/app/[locale]/app/error.tsx ad9e69558eb85c270f0452cfdc31267db5624d3f`
- [x] The workspace layout exists exactly. `check: blob apps/web/src/app/[locale]/app/layout.tsx c2bd28eba7506a7120798fbe2c27f183d7be3d07`
- [x] The lead detail page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx d48342dfa2d5fc5fb1a7d29438e411956c716b60`
- [x] The new lead and call capture page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/new/page.tsx f0f4ccc52ccdedba9bb11892fd96a4f875ced472`
- [x] The lead inbox page exists exactly. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 254cf10a37683a0ea401014a47d51638c26f1cbb`
- [x] The marketing page exists exactly. `check: blob apps/web/src/app/[locale]/app/marketing/page.tsx 2bbdb26738a19bee38d22aca5a820e17cb639ff9`
- [x] The workspace not-found page exists exactly. `check: blob apps/web/src/app/[locale]/app/not-found.tsx e873310a9610e682088cdab505255cc63b5050af`
- [x] The workspace page exists exactly. `check: blob apps/web/src/app/[locale]/app/page.tsx 7af021385869b2ccec523d0bd0bd947e2f3ff94c`
- [x] The settings page exists exactly. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx e77e1c98723c4a24b1b5441c5dc653527268ba93`
- [x] The tasks page exists exactly. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx cf160918ac852a5a1338cb89bfe2d4008ff96c32`
- [x] The locale layout exists exactly. `check: blob apps/web/src/app/[locale]/layout.tsx 500633ea463fa36cdb68cf2c9f0d45e3c5a3259b`
- [x] The MFA page exists exactly. `check: blob apps/web/src/app/[locale]/mfa/page.tsx 984efdbe649fb249a701b56ed11b78381d74f273`
- [x] The sign-in page exists exactly. `check: blob apps/web/src/app/[locale]/page.tsx 7e55c9d60c89395f219da89b42e80032c6c3576e`
- [x] The authentication actions exist exactly. `check: blob apps/web/src/app/actions/auth.ts 6acbbfa78cbbcde4886652a7b6ae4dac11f2a651`
- [x] The CRM actions exist exactly. `check: blob apps/web/src/app/actions/crm.ts 30d46d085c2458467437852b4b703777f9324207`
- [x] The global stylesheet exists exactly. `check: blob apps/web/src/app/globals.css 2c41ca7ff3a6dee1888d752eb69a2a7721fdc352`
- [x] The app icon exists exactly. `check: blob apps/web/src/app/icon.svg 3588173438111d2a7883e048d1ad521a6f4923b9`
- [x] The Arabic messages exist exactly. `check: blob apps/web/messages/ar.json a0ec0315e781fd79a07c444a32970a8017ad9809`
- [x] The English messages exist exactly. `check: blob apps/web/messages/en.json 871d1044b9f2e9741fac7450efd270e5eaaae489`
- [x] The adversarial end-to-end suite exists exactly. `check: blob apps/web/e2e/adversarial.spec.ts d164c2347cf4d7950115bfe175e7c68143b63300`
- [x] The end-to-end auth suite exists exactly. `check: blob apps/web/e2e/auth.spec.ts 7513adb6ed91ff4842e0ab24e349d7ef7ee7cc49`
- [x] The CRM end-to-end suite exists exactly. `check: blob apps/web/e2e/crm.spec.ts 5aed414bc4e6116f42ddc6f7355430f98e67b642`
- [x] The customers end-to-end suite exists exactly. `check: blob apps/web/e2e/customers.spec.ts eed9481092c902a947bfcc60cca00c84aa4e4327`
- [x] The end-to-end fixtures exist exactly. `check: blob apps/web/e2e/fixtures.ts 404f41400d968f618600d6f3db7c7b493b7ecc0a`
- [x] The leads end-to-end suite exists exactly. `check: blob apps/web/e2e/leads.spec.ts d89db296a0531be0641f2fe36e8e0f8322039656`
- [x] The marketing end-to-end suite exists exactly. `check: blob apps/web/e2e/marketing.spec.ts 6a9b3245949c22372358fc9969b79cc8b80a8e12`
- [x] The routing end-to-end suite exists exactly. `check: blob apps/web/e2e/routing.spec.ts 1f1fec96b14b9f69841595a59c910f1918ce7b7c`
- [x] The settings end-to-end suite exists exactly. `check: blob apps/web/e2e/settings.spec.ts 7c379b04b38b6586a94efd40ed7238323facc131`
- [x] The shell end-to-end suite exists exactly. `check: blob apps/web/e2e/shell.spec.ts 6adb78478d87abf3120be656d09212dc0611dc08`
- [x] The staff test kit exists exactly. `check: blob apps/web/e2e/staff.ts d09a9ca9c9bc38700cc42036c6d27b26155dbe75`
- [x] The tasks end-to-end suite exists exactly. `check: blob apps/web/e2e/tasks.spec.ts 2f11097de7e7b150afc4127028e49eaf7bd7b8ac`
- [x] The writes end-to-end suite exists exactly. `check: blob apps/web/e2e/writes.spec.ts 4ed1641362ca3a8bd48c1bf5cfde3fd0ef77f787`
- [x] The local fixture script exists exactly. `check: blob apps/web/scripts/local-fixture.mjs bd5b96951f69332f4004927bf618a003a88b8201`
- [x] The local stack script exists exactly. `check: blob apps/web/scripts/local-stack.mjs f960784be98bdd1c215f79a6f33bbb90cca48749`
- [x] The local seed script exists exactly. `check: blob apps/web/scripts/seed-local.mjs c77b998bfcdf063dc41962625dc7feb077425214`
- [x] The local start script exists exactly. `check: blob apps/web/scripts/start-local.ps1 c5b614e277c6b20f2426aeb6632a3e2ebbe875db`
- [x] The one-click local start exists exactly. `check: blob apps/web/start-local.cmd 805cdde19a17d067628614326e715908c562e7ff`
- [x] `apps/web/README.md` exists exactly. `check: blob apps/web/README.md 1d8109518b4c001e82612b644f25591f8e9b5565`
- [x] The plan records the dated header and the recorded exception. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 92fd7ce0d1e44d60ca6ffbaace7b74d6233a04dc`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The root package manifest is unchanged. `check: same package.json @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The root lockfile is unchanged. `check: same package-lock.json @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @cd377bbc4caddd3cd13c76644f164c47359f9d86`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 120 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-01 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was cd377bbc4caddd3cd13c76644f164c47359f9d86 and every source anchor matched there; Draft allocated as 0d60f88 and approved as 573e02d with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/package-lock.json` edited exactly as the step states; blob e8105178e4a99813ca05d2658487c48a23ae855e (11 insertions, 0 deletions).
- Step 3 Applied: `apps/web/package.json` edited exactly as the step states; blob 79b2ce3e2a6bd2f2a5f8b034c8a60a080dfd28d1 (1 insertions, 0 deletions).
- Step 4 Applied: `apps/web/src/hooks/use-mobile.ts` edited exactly as the step states; blob 99db0875932f644153417bc27d7bf3f2d824219b (18 insertions, 0 deletions (created)).
- Step 5 Applied: `apps/web/src/i18n/routing.ts` edited exactly as the step states; blob 35fcaa042986a35d2efaa430d3a5b0b8e3cea671 (5 insertions, 0 deletions).
- Step 6 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob d26bd633173a3360d85d9db78b015b07de334046 (396 insertions, 1 deletions).
- Step 7 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 2accc624a00c38a678075c39f5f38661fec43038 (334 insertions, 6 deletions).
- Step 8 Applied: `apps/web/src/lib/crm-params.test.ts` edited exactly as the step states; blob db23e8509a0c54f82818e355f90fafc6c993864a (80 insertions, 1 deletions).
- Step 9 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob adca8d43db7e855d3c5a30ec621ef2898de7d529 (117 insertions, 0 deletions).
- Step 10 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob 207c28884791af05a6d585f2192c9fd6768e1d8f (361 insertions, 3 deletions).
- Step 11 Applied: `apps/web/src/lib/dal.ts` edited exactly as the step states; blob bfcc2165ee9c2da759e38d842cf52895b91ac73e (12 insertions, 3 deletions).
- Step 12 Applied: `apps/web/src/proxy.ts` edited exactly as the step states; blob 0c8693fce26d4acfbd8003987b5de9ad2e1a4083 (34 insertions, 4 deletions).
- Step 13 Applied: `apps/web/src/components/ui/sidebar.tsx` edited exactly as the step states; blob e21e2adc800fc0b13bf452945181897cfbb51540 (671 insertions, 0 deletions (created)).
- Step 14 Applied: `apps/web/src/components/ui/skeleton.tsx` edited exactly as the step states; blob b7f61b3aa51edcfcce89bb38fb161fc251cf983c (13 insertions, 0 deletions (created)).
- Step 15 Applied: `apps/web/src/components/ui/tooltip.tsx` edited exactly as the step states; blob 90f8d27136ec4492c9f0e22407ecde9962bb2b50 (56 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/src/components/app/appearance-choice.tsx` edited exactly as the step states; blob 64b5f5ed57e127de54f5848e9a8bce7586dbcdfd (50 insertions, 0 deletions (created)).
- Step 17 Applied: `apps/web/src/components/app/kpi-cards.tsx` edited exactly as the step states; blob 4a7ec5d9709366323f9e400a03a2942580afb9f7 (53 insertions, 0 deletions (created)).
- Step 18 Applied: `apps/web/src/components/app/locale-switch.tsx` edited exactly as the step states; blob ca82a213dc3f38737d27cbd0e086e727ed49ac9e (51 insertions, 0 deletions (created)).
- Step 19 Applied: `apps/web/src/components/app/nav-links.tsx` edited exactly as the step states; blob b41cf3a76bfd87a518540f8f58b69850bdaea9ff (167 insertions, 37 deletions).
- Step 20 Applied: `apps/web/src/components/app/theme-provider.tsx` edited exactly as the step states; blob 8a0a274cc52f8263157c241fa342004ff70bbb02 (15 insertions, 0 deletions (created)).
- Step 21 Applied: `apps/web/src/components/app/theme-toggle.tsx` edited exactly as the step states; blob b7955f8a38502a6bdabb396b02a64da4df9e0ded (34 insertions, 0 deletions (created)).
- Step 22 Applied: `apps/web/src/components/auth/auth-shell.tsx` edited exactly as the step states; blob 08d7514be0b3ce6f6eec385406fe1d1cd0003228 (6 insertions, 2 deletions).
- Step 23 Applied: `apps/web/src/components/crm/busy.tsx` edited exactly as the step states; blob 93002279fc881a2325b758f5d67d082ed66df80f (18 insertions, 0 deletions (created)).
- Step 24 Applied: `apps/web/src/components/crm/task-list.tsx` edited exactly as the step states; blob dc22ea6a38ca2ff519c97da4ebb35e66dab5a5a7 (100 insertions, 0 deletions (created)).
- Step 25 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob f3fef089645f5b2be9065902e149ad506cafdd24 (762 insertions, 7 deletions).
- Step 26 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob 060839c9dc316229800024763f6456bef9e03531 (55 insertions, 8 deletions).
- Step 27 Applied: `apps/web/src/app/[locale]/app/customers/new/page.tsx` edited exactly as the step states; blob 56847dfc1b81f9b7b6fe2a5235d721eb98dd9198 (40 insertions, 0 deletions (created)).
- Step 28 Applied: `apps/web/src/app/[locale]/app/customers/page.tsx` edited exactly as the step states; blob 9c0c3489f9f0bef1db3b3c3365e2a3c5faa63a1b (13 insertions, 4 deletions).
- Step 29 Applied: `apps/web/src/app/[locale]/app/error.tsx` edited exactly as the step states; blob ad9e69558eb85c270f0452cfdc31267db5624d3f (1 insertions, 1 deletions).
- Step 30 Applied: `apps/web/src/app/[locale]/app/layout.tsx` edited exactly as the step states; blob c2bd28eba7506a7120798fbe2c27f183d7be3d07 (92 insertions, 25 deletions).
- Step 31 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob d48342dfa2d5fc5fb1a7d29438e411956c716b60 (131 insertions, 6 deletions).
- Step 32 Applied: `apps/web/src/app/[locale]/app/leads/new/page.tsx` edited exactly as the step states; blob f0f4ccc52ccdedba9bb11892fd96a4f875ced472 (11 insertions, 5 deletions).
- Step 33 Applied: `apps/web/src/app/[locale]/app/leads/page.tsx` edited exactly as the step states; blob 254cf10a37683a0ea401014a47d51638c26f1cbb (26 insertions, 11 deletions).
- Step 34 Applied: `apps/web/src/app/[locale]/app/marketing/page.tsx` edited exactly as the step states; blob 2bbdb26738a19bee38d22aca5a820e17cb639ff9 (118 insertions, 0 deletions (created)).
- Step 35 Applied: `apps/web/src/app/[locale]/app/not-found.tsx` edited exactly as the step states; blob e873310a9610e682088cdab505255cc63b5050af (1 insertions, 1 deletions).
- Step 36 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob 7af021385869b2ccec523d0bd0bd947e2f3ff94c (17 insertions, 5 deletions).
- Step 37 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob e77e1c98723c4a24b1b5441c5dc653527268ba93 (150 insertions, 0 deletions (created)).
- Step 38 Applied: `apps/web/src/app/[locale]/app/tasks/page.tsx` edited exactly as the step states; blob cf160918ac852a5a1338cb89bfe2d4008ff96c32 (80 insertions, 0 deletions (created)).
- Step 39 Applied: `apps/web/src/app/[locale]/layout.tsx` edited exactly as the step states; blob 500633ea463fa36cdb68cf2c9f0d45e3c5a3259b (14 insertions, 6 deletions).
- Step 40 Applied: `apps/web/src/app/[locale]/mfa/page.tsx` edited exactly as the step states; blob 984efdbe649fb249a701b56ed11b78381d74f273 (2 insertions, 1 deletions).
- Step 41 Applied: `apps/web/src/app/[locale]/page.tsx` edited exactly as the step states; blob 7e55c9d60c89395f219da89b42e80032c6c3576e (2 insertions, 3 deletions).
- Step 42 Applied: `apps/web/src/app/actions/auth.ts` edited exactly as the step states; blob 6acbbfa78cbbcde4886652a7b6ae4dac11f2a651 (7 insertions, 0 deletions).
- Step 43 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 30d46d085c2458467437852b4b703777f9324207 (438 insertions, 2 deletions).
- Step 44 Applied: `apps/web/src/app/globals.css` edited exactly as the step states; blob 2c41ca7ff3a6dee1888d752eb69a2a7721fdc352 (62 insertions, 56 deletions).
- Step 45 Applied: `apps/web/src/app/icon.svg` edited exactly as the step states; blob 3588173438111d2a7883e048d1ad521a6f4923b9 (1 insertions, 0 deletions (created)).
- Step 46 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob a0ec0315e781fd79a07c444a32970a8017ad9809 (290 insertions, 5 deletions).
- Step 47 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 871d1044b9f2e9741fac7450efd270e5eaaae489 (290 insertions, 5 deletions).
- Step 48 Applied: `apps/web/e2e/adversarial.spec.ts` edited exactly as the step states; blob d164c2347cf4d7950115bfe175e7c68143b63300 (1 insertions, 1 deletions).
- Step 49 Applied: `apps/web/e2e/auth.spec.ts` edited exactly as the step states; blob 7513adb6ed91ff4842e0ab24e349d7ef7ee7cc49 (3 insertions, 2 deletions).
- Step 50 Applied: `apps/web/e2e/crm.spec.ts` edited exactly as the step states; blob 5aed414bc4e6116f42ddc6f7355430f98e67b642 (1 insertions, 1 deletions).
- Step 51 Applied: `apps/web/e2e/customers.spec.ts` edited exactly as the step states; blob eed9481092c902a947bfcc60cca00c84aa4e4327 (165 insertions, 0 deletions (created)).
- Step 52 Applied: `apps/web/e2e/fixtures.ts` edited exactly as the step states; blob 404f41400d968f618600d6f3db7c7b493b7ecc0a (35 insertions, 0 deletions (created)).
- Step 53 Applied: `apps/web/e2e/leads.spec.ts` edited exactly as the step states; blob d89db296a0531be0641f2fe36e8e0f8322039656 (168 insertions, 0 deletions (created)).
- Step 54 Applied: `apps/web/e2e/marketing.spec.ts` edited exactly as the step states; blob 6a9b3245949c22372358fc9969b79cc8b80a8e12 (141 insertions, 0 deletions (created)).
- Step 55 Applied: `apps/web/e2e/routing.spec.ts` edited exactly as the step states; blob 1f1fec96b14b9f69841595a59c910f1918ce7b7c (160 insertions, 0 deletions (created)).
- Step 56 Applied: `apps/web/e2e/settings.spec.ts` edited exactly as the step states; blob 7c379b04b38b6586a94efd40ed7238323facc131 (102 insertions, 0 deletions (created)).
- Step 57 Applied: `apps/web/e2e/shell.spec.ts` edited exactly as the step states; blob 6adb78478d87abf3120be656d09212dc0611dc08 (29 insertions, 2 deletions).
- Step 58 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob d09a9ca9c9bc38700cc42036c6d27b26155dbe75 (65 insertions, 0 deletions (created)).
- Step 59 Applied: `apps/web/e2e/tasks.spec.ts` edited exactly as the step states; blob 2f11097de7e7b150afc4127028e49eaf7bd7b8ac (180 insertions, 0 deletions (created)).
- Step 60 Applied: `apps/web/e2e/writes.spec.ts` edited exactly as the step states; blob 4ed1641362ca3a8bd48c1bf5cfde3fd0ef77f787 (5 insertions, 57 deletions).
- Step 61 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob bd5b96951f69332f4004927bf618a003a88b8201 (75 insertions, 35 deletions).
- Step 62 Applied: `apps/web/scripts/local-stack.mjs` edited exactly as the step states; blob f960784be98bdd1c215f79a6f33bbb90cca48749 (10 insertions, 6 deletions).
- Step 63 Applied: `apps/web/scripts/seed-local.mjs` edited exactly as the step states; blob c77b998bfcdf063dc41962625dc7feb077425214 (2 insertions, 2 deletions).
- Step 64 Applied: `apps/web/scripts/start-local.ps1` edited exactly as the step states; blob c5b614e277c6b20f2426aeb6632a3e2ebbe875db (113 insertions, 0 deletions (created)).
- Step 65 Applied: `apps/web/start-local.cmd` edited exactly as the step states; blob 805cdde19a17d067628614326e715908c562e7ff (7 insertions, 0 deletions (created)).
- Step 66 Applied: `apps/web/README.md` edited exactly as the step states; blob 1d8109518b4c001e82612b644f25591f8e9b5565 (64 insertions, 17 deletions).
- Step 67 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 92fd7ce0d1e44d60ca6ffbaace7b74d6233a04dc (5 insertions, 1 deletions).
- Step 68 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-01 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-347 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner order of 2026-11-30 to continue the whole frontend roadmap so the owner can test the CRM (owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words on a spec first and free open source reuse (SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564), the FE-3 then roadmap and one-click local start words (SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271), the frontend delegation to a complete local prototype (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 BF24BDC8E39568CDBD44D65DF9453F81824241F70E953DCFDA534D96B2C6E4DE, Git blob ee99eeaaecc4d10828e62298f8c31ca9cd51ce42, CRM baseline cd377bb (SPEC-346 Complete, released). Adds the FE-4 workspace in apps/web on the local stack (sidebar shell, Arabic and English switch, theme through next-themes 0.4.6, settings, tasks, marketing, call capture, new customer with a fail-closed duplicate check, distribution, reassignment and merge) through the existing tables, views and functions under RLS; no migration, no database object, no hosting, no production key, no Primary write. Native isolated Approve caa2c62 and implement 0c2046a passed (66 committed blobs verified), the product criterion checks on the sandbox tree passed 78 of 78, every Additional Verification line passed on that tree (unit 77 of 77, e2e 120 of 120, guard suites all 0 failed), and the native repository consistency on the sandbox final tree is CLEAN (sandbox-final-consistency.log SHA-256 A9541DD7B2C04D69C63C9662A1DF16F4F350658F35BF9B2234C55265D5C5740E). Gate 1 only. Immediately before allocation the hash, the Draft blob ee99eeaaecc4d10828e62298f8c31ca9cd51ce42, all 40 source anchors, the baseline HEAD cd377bbc4caddd3cd13c76644f164c47359f9d86 against refreshed origin/main cd377bbc4caddd3cd13c76644f164c47359f9d86 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 0d60f88. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft BF24BDC8E39568CDBD44D65DF9453F81824241F70E953DCFDA534D96B2C6E4DE, allocated blob ee99eeaaecc4d10828e62298f8c31ca9cd51ce42, the 66 literal FE-4 outputs in apps/web (each Git blob equal to the Draft's), regenerated discovery (manifest, ai-map.json, repository-index.md), the 12 unchanged files and the declared scope verified; the five guards and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:/Users/My Lab/Documents/GitHub/CRM, CLI 3.0.0, 10 containers). This original root owns fresh receipt 8f2744e4535aacce3389d2e2ae29a94d72d3b7fd803a1f9a806ab340fb3db278, finishHead 60fa227ebb6e35614a50911e6b432c3b47d0f3de, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 8f2744e4535aacce3389d2e2ae29a94d72d3b7fd803a1f9a806ab340fb3db278 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: cd377bbc4caddd3cd13c76644f164c47359f9d86 (SPEC-346 Complete and released; origin/main and the product root both at it).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-30 ~13:52 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-crm-frameworks-ads-funnels-developer-account.txt`, SHA-256 2D721D85217B5BC255A7AA15B14A4E105840E752C57BCF9DF4460F4E64F3A0FD: established CRM frameworks, a one-click Arabic and English switch at the top, standard settings and the Google Ads call-quality loop.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-writes-approved-adversarial-assessment.txt`, SHA-256 80709C73724555176CF1B819F066897C8CA3D1DE5D25A0D913A47321B3A4F290: writes on the local stack only, with the adversarial assessment confined to local or disposable sandboxes.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/`: `FE-SPEC.md` and the sandbox logs in `spec347/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/package-lock.json` | `e28ce53003b4a7743b4968789b3c5fe87b962c50` |
| `apps/web/package.json` | `6c6b224a88bb0330992aca26ad82e9d2c76f41b1` |
| `apps/web/src/i18n/routing.ts` | `abac6ec1ea4655f7943fc2dcd0bc2e96f2fe29bb` |
| `apps/web/src/lib/crm-forms.test.ts` | `b80e9abece096ec8c1654fa7020b866e2b5b1f62` |
| `apps/web/src/lib/crm-forms.ts` | `0778fd9b884766c62d0d88b774295f7153f96db1` |
| `apps/web/src/lib/crm-params.test.ts` | `e947d3f4b445e505f07847344d364ef22cc13e44` |
| `apps/web/src/lib/crm-params.ts` | `86521b685c4ad2134c0efa07154288520c43f940` |
| `apps/web/src/lib/crm.ts` | `c148bec1827f52922139c6b1096ad08d28eff676` |
| `apps/web/src/lib/dal.ts` | `dc84a30247e9e873943d882da4d08f5f618d0efc` |
| `apps/web/src/proxy.ts` | `9cf39bad71e3cb88389a15126c5e18fe23e1daae` |
| `apps/web/src/components/app/nav-links.tsx` | `b0e27a88b6606ad2e5b0d9cb48b482f719d38262` |
| `apps/web/src/components/auth/auth-shell.tsx` | `a70d93dce950f4868798afdb95687cdf75796c15` |
| `apps/web/src/components/crm/write-forms.tsx` | `4c2cafc3191ceb3c153d6e2fe9750d2991149ae5` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `1c231cf11d15ed8c9a07b576799a22d5035af1d5` |
| `apps/web/src/app/[locale]/app/customers/page.tsx` | `19ea9f2cd3405a31283f58e560014d90e3d72b6c` |
| `apps/web/src/app/[locale]/app/error.tsx` | `2cf452e322cd9b44fe151f3373f8f7de28479e70` |
| `apps/web/src/app/[locale]/app/layout.tsx` | `a8d5acd830dedeff447e28859fdfaa2098e04f86` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `1e03b1ec533306e1b6e9b4f7b2fecaa84dd7537f` |
| `apps/web/src/app/[locale]/app/leads/new/page.tsx` | `a92009a4343f3d2773ee12ea64a2e4477027f310` |
| `apps/web/src/app/[locale]/app/leads/page.tsx` | `9171c9187a4d16370396848e41f8ebc459278f53` |
| `apps/web/src/app/[locale]/app/not-found.tsx` | `668abde66c79a122f143a00b85de18980048b816` |
| `apps/web/src/app/[locale]/app/page.tsx` | `8c51fb982409173e070956208ceaa5cd1620e574` |
| `apps/web/src/app/[locale]/layout.tsx` | `76bdb56259a4337d1c40cfcda63d1b1814b27fa1` |
| `apps/web/src/app/[locale]/mfa/page.tsx` | `5a5ef2a86ac5143898a55654325074ec65d85a80` |
| `apps/web/src/app/[locale]/page.tsx` | `ace5eb3b71d6432bc32d7c26d9b0c40a1710cd77` |
| `apps/web/src/app/actions/auth.ts` | `4ed8bb4a005dde8e5c6c23a1d7117ec46a056880` |
| `apps/web/src/app/actions/crm.ts` | `dec142e33bef94d083f9fe0f4a593219a1106bc3` |
| `apps/web/src/app/globals.css` | `2f26ba932636b3bf6f42cd670110b4ab6fd0a59a` |
| `apps/web/messages/ar.json` | `c0eb9ce2490360e5663353e05413cabae89c2897` |
| `apps/web/messages/en.json` | `15734350c72843bbed16117c77c5770e8b1037b7` |
| `apps/web/e2e/adversarial.spec.ts` | `fe6ca23e6c3d719785cc30733e4174f82468f3db` |
| `apps/web/e2e/auth.spec.ts` | `b93d0eb01f06545457d5ef5538dd91aa59a0f334` |
| `apps/web/e2e/crm.spec.ts` | `d44cf1830a7d9f490747825a9d25f7a59f528913` |
| `apps/web/e2e/shell.spec.ts` | `adffbcb70af6029ee3fb68d4d604b45082b6eb81` |
| `apps/web/e2e/writes.spec.ts` | `c56d90709ccb32c7e1b10d3ee57abd6e39b5b10e` |
| `apps/web/scripts/local-fixture.mjs` | `cdff8a1d67bca08d2c62ff27652510c81b17b22b` |
| `apps/web/scripts/local-stack.mjs` | `8f64e8646305c280b454f5e634658949214a7e52` |
| `apps/web/scripts/seed-local.mjs` | `783fed8cf31a71415f28808b298bb2675a8351ec` |
| `apps/web/README.md` | `ed672a46b7d00b27d886058af509515847c317fa` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `af70853cc7e2df12bea6014c52a215c62d971d0b` |
