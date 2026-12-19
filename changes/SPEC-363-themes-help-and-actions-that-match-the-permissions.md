# Change Request — SPEC-363
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Release the second set of CRM screen work to main as one application-only change of 147 paths under `apps/web/` (126 changed, 21 new, none deleted). It adds:

- two separate looks controls: Theme (Fluent, Glass, Material, Graphite: four distinct design languages, with a browser test that fails when two of them share more than three of seven measured traits) and Lighting (light, dark, dim, high contrast, or the device's own);
- a Help guide in the language in use, opened from a question mark in the top bar or from the command menu;
- editing of members, branches and departments, customer tags and moves, the team sales table with its export, and one branch view in the top bar;
- a page that offers an action, and each choice in a list, only to the people whose use the database will accept, and that says in one line why when it offers none;
- Arabic text drawn in its own font, and a currency sign that never separates from its amount;
- a browser suite that fails when a page throws an error that no code caught.

No `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

On 2026-12-16 the owner approved the glass theme, asked for it in the main interface next to the lighting control with up to four themes, asked for livelier controls and a code clean-up, and asked that every button of the CRM be tested. The same day the owner asked for a Help guide in the language in use. Pressing the buttons as each of the eleven kinds of user found actions that a page offered and the database then refused; those are corrected here, at the page. One release is used because the screens share the menu, the messages, the styles and one test suite, and each Finish and hosted run costs the same for one screen as for all (DEC-33 rule 2).

## Risks

- Size: 147 paths. Each changed or new file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (e4cfd0fba59155d51a53b45dd3e2415de2e88f76).
- Security boundary: the browser is never trusted. What a page offers is a courtesy; the database's own functions and row security still decide each read and write, and none of them changes here. The branch view narrows what is shown and can never widen it. No service-role or secret key is in `apps/web`.
- A rule stated twice: `src/lib/reach.ts` repeats the reach rule of `app.can_reach_user` so that the staff pages offer only what that function accepts. If the function changes, the page could offer too much or too little; the database would still refuse what is not allowed. The unit tests of `reach.ts` state the rule for each rank. Owner: the Workbench agent. Trigger: any contract that changes `app.can_reach_user`. Containment: the database check.
- Database gaps, disclosed and not changed here: two gaps found while testing need a migration and are planned as their own contracts (Workbench `data/records/batch6/PLAN.md`, rows G29 and G30). The screens avoid them meanwhile.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do were run again on this exact tree, its production build and the full local stack: 26 of 26 checks of the `user-security` function and 30 of 30 browser checks (Workbench `data/records/batch6/fe4/spec363/runtime/proto363-account-security.log`). Owner: the Workbench agent. Trigger: the next contract that changes either flow. Containment: the server checks of SPEC-356, with pgTAP 209.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-362 (Complete and released at 712976d12918719a51ea273a39508256f063dfe3), SPEC-356 (account control) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-363-themes-help-and-actions-that-match-the-permissions.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/admin.spec.ts`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/auth.spec.ts`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/command.spec.ts`
- `apps/web/e2e/finance.spec.ts`
- `apps/web/e2e/fixtures.ts`
- `apps/web/e2e/my-sales.spec.ts`
- `apps/web/e2e/settings.spec.ts`
- `apps/web/e2e/shell.spec.ts`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/stewards.spec.ts`
- `apps/web/e2e/tasks.spec.ts`
- `apps/web/e2e/writes.spec.ts`
- `apps/web/knip.json`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/scripts/seed-training.mjs`
- `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx`
- `apps/web/src/app/[locale]/app/admin/branches/page.tsx`
- `apps/web/src/app/[locale]/app/admin/roles/page.tsx`
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/admin/users/new/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/board/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/new/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/page.tsx`
- `apps/web/src/app/[locale]/app/calendar/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/new/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/new/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/page.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/customers/new/page.tsx`
- `apps/web/src/app/[locale]/app/customers/page.tsx`
- `apps/web/src/app/[locale]/app/documents/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/documents/new/page.tsx`
- `apps/web/src/app/[locale]/app/documents/page.tsx`
- `apps/web/src/app/[locale]/app/import/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/new/page.tsx`
- `apps/web/src/app/[locale]/app/layout.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/leads/new/page.tsx`
- `apps/web/src/app/[locale]/app/leads/page.tsx`
- `apps/web/src/app/[locale]/app/marketing/page.tsx`
- `apps/web/src/app/[locale]/app/my-sales/page.tsx`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/board/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/new/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/new/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`
- `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/suppliers/new/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/app/actions/auth.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/finance.ts`
- `apps/web/src/app/actions/import.ts`
- `apps/web/src/app/globals.css`
- `apps/web/src/components/app/appearance-choice.tsx`
- `apps/web/src/components/app/brand.tsx`
- `apps/web/src/components/app/command-menu.tsx`
- `apps/web/src/components/app/disclosure.tsx`
- `apps/web/src/components/app/kpi-cards.tsx`
- `apps/web/src/components/app/nav-links.tsx`
- `apps/web/src/components/app/page.tsx`
- `apps/web/src/components/app/theme-provider.tsx`
- `apps/web/src/components/app/theme-toggle.tsx`
- `apps/web/src/components/app/themes.ts`
- `apps/web/src/components/auth/auth-shell.tsx`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/src/components/crm/board.tsx`
- `apps/web/src/components/crm/booking-list.tsx`
- `apps/web/src/components/crm/busy.tsx`
- `apps/web/src/components/crm/customer-picker.tsx`
- `apps/web/src/components/crm/desk-forms.tsx`
- `apps/web/src/components/crm/desk-list.tsx`
- `apps/web/src/components/crm/display.tsx`
- `apps/web/src/components/crm/filter-links.tsx`
- `apps/web/src/components/crm/finance-forms.tsx`
- `apps/web/src/components/crm/finance-list.tsx`
- `apps/web/src/components/crm/import-form.tsx`
- `apps/web/src/components/crm/lead-list.tsx`
- `apps/web/src/components/crm/quotation-list.tsx`
- `apps/web/src/components/crm/task-list.tsx`
- `apps/web/src/components/crm/timeline.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/components/ui/alert.tsx`
- `apps/web/src/components/ui/badge.tsx`
- `apps/web/src/components/ui/button.tsx`
- `apps/web/src/components/ui/card.tsx`
- `apps/web/src/components/ui/chart.tsx`
- `apps/web/src/components/ui/command.tsx`
- `apps/web/src/components/ui/dialog.tsx`
- `apps/web/src/components/ui/dropdown-menu.tsx`
- `apps/web/src/components/ui/field.tsx`
- `apps/web/src/components/ui/input-group.tsx`
- `apps/web/src/components/ui/input.tsx`
- `apps/web/src/components/ui/native-select.tsx`
- `apps/web/src/components/ui/sidebar.tsx`
- `apps/web/src/components/ui/table.tsx`
- `apps/web/src/components/ui/textarea.tsx`
- `apps/web/src/hooks/use-stored-set.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/csv.test.ts`
- `apps/web/src/lib/csv.ts`
- `apps/web/src/lib/dal.ts`
- `apps/web/src/lib/messages.test.ts`
- `apps/web/src/lib/sales.test.ts`
- `apps/web/src/lib/sales.ts`
- `apps/web/vitest.config.ts`
- `apps/web/e2e/branches.spec.ts`
- `apps/web/e2e/themes.spec.ts`
- `apps/web/src/app/[locale]/app/team-sales/export/route.ts`
- `apps/web/src/app/[locale]/app/team-sales/page.tsx`
- `apps/web/src/app/actions/branch-view.ts`
- `apps/web/src/components/app/allowed.tsx`
- `apps/web/src/components/app/branch-switch.tsx`
- `apps/web/src/components/app/help.tsx`
- `apps/web/src/components/app/sections.ts`
- `apps/web/src/components/crm/sales-period.tsx`
- `apps/web/src/help/ar.ts`
- `apps/web/src/help/en.ts`
- `apps/web/src/help/guide.test.ts`
- `apps/web/src/help/guide.ts`
- `apps/web/src/hooks/use-stored-value.ts`
- `apps/web/src/hooks/use-theme-name.ts`
- `apps/web/src/lib/branch-view.ts`
- `apps/web/src/lib/countries.test.ts`
- `apps/web/src/lib/countries.ts`
- `apps/web/src/lib/reach.test.ts`
- `apps/web/src/lib/reach.ts`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `GOVERNANCE.md`
- `package-lock.json`
- `package.json`
- `reports/master/MASTER_API_CONTRACT.md`
- `scripts/check_agent_continuity.ps1`
- `scripts/check_repository_consistency.ps1`
- `scripts/readiness_population.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `supabase/config.toml`

Every `supabase/` file, migrations, grants and policies, any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data, Phase 8 conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-362-the-crm-screens-reach-main.md` and `changes/SPEC-356-account-control-follows-the-org-chart.md`.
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

Pass 1 Design: 147 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in the Workbench sandbox and consolidated in an isolated clone at 712976d12918719a51ea273a39508256f063dfe3. A theme is a `data-theme` value on the root element and lighting is the existing class of the theme library, so each is chosen alone; the Classic theme keeps the released look and high contrast overrides every theme. The Help guide is written in English and Arabic beside the messages files and a unit test requires both languages to carry the same sections. An action is hidden by one component that reads the person's own permission keys, never by a check repeated in each page.

Pass 2 Adversarial Review: Leaving a refused action on the page with a better message was rejected: the person would still be sent to a certain refusal. Trusting the page instead of the database was rejected: no check on the server or in the database is removed. One control that mixes themes and lighting was rejected by the owner's own request for two. A contract for each subject was rejected: the files are shared, so each intermediate tree would need its own full gate. The new browser-test control was examined as a possible weakening of the older tests: it only adds a failure, retries stay 0, and the test limits and worker count are unchanged. Its two exceptions are narrow: the framework's own signal for a missing record, recognised by its exact digest, and one error that a test declares because the test itself cuts the connection. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-19. In the isolated clone at 712976d12918719a51ea273a39508256f063dfe3 carrying this exact payload (tree e4cfd0fba59155d51a53b45dd3e2415de2e88f76), on the local stack in the Web CI form: lint, type check, Vitest (218 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 268 of 268 with zero axe violations (Workbench `data/records/batch6/fe4/spec363/runtime/proto363-checks.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-363; selected: release themes and lighting as two controls, the Help guide, the company administration editing, the branch view and actions that match the permissions as one application-only change of 147 paths, with no database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Screens, shell, styles, forms, lists and messages under `apps/web/src` and `apps/web/messages` | CRM users in English and Arabic, on phone and desktop | WRITE | 268 end-to-end tests and 218 unit tests pass on this tree with zero axe violations. |
| Saved look of a person who used the released CRM | The browser's stored lighting choice | WRITE | The stored lighting value keeps its name and meaning; with no stored or an unknown theme the look is Fluent, the default. |
| Reach and permission rules repeated by the pages | `app.can_reach_user`, role permissions and the write functions | UNAFFECTED | No database file changes; the database still decides. |
| Browser-test fixture | Every file under `apps/web/e2e` and Web CI | WRITE | All specs run through it on this tree. |
| Local training seed | Developers and the end-to-end suite | WRITE | Local stack only; the suite refuses another stack. |
| RLS, grants, views and functions | The database | UNAFFECTED | No `supabase/` file changes; the API contract keeps its baseline blob. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, root scripts, workflows and database tests | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 148 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `apps/web/e2e/fixtures.ts`, the one fixture that every browser test already uses, run by Web CI and the native Finish.

Added Property: A browser test fails when a page throws an error that no code caught, including a failed hydration. Two exceptions: the framework's signal for a missing record, by its exact digest, and an error that the test itself declares and must then see.

Causal Negative: On 2026-12-16 the released country lists differed between server and browser and React threw its hydration error 418, while every test passed; nothing in the suite looked at page errors.

Positive Test Design: The whole suite passes 268 of 268 with the control in place.

Negative Test Design: A page that throws, a server failure with another digest, and a declared error that never comes each fail the test (Workbench `data/records/batch6/fe4/themes-g28/guard-negative.log`).

Non-Empty Population Obligation: The control wraps the `page` fixture, so it runs in each of the 268 tests, on both Playwright projects.

Mutation Obligation: Each negative case must fail as stated, and the positive case must pass.

Post-Implementation Proof Obligation: The native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures, and the hosted Web CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `apps/web/e2e/admin.spec.ts` contains `test("a manager is offered the roles and the people the database lets them change, no more and no fewer", async ({ page, request }) => {`; if so record Already Applied when its Git blob is 28aa4bd1c149584feec0980789d9eb6e9aaae532, and otherwise stop and report. Otherwise make exactly these 6 edits (the company admin tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, SINAI, sql, tokenOf, unique, userId, writeError } from "./staff";
   ```
   with
   ```text
   import { as, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   ```

   b) immediately after the lines
   ```text
     ).toBe(`${SINAI.branch}:${SINAI.sales}:true:true`);
     await expectAccessible(page);

   ```
   insert
   ```text
     // Their name and phone, corrected; an empty phone keeps the one on record.
     const edit = await unfold(page, A.editMember);
     const renamed = unique("Salma Fouad Amin");
     await edit.locator("#fullName").fill(renamed);
     await edit.locator("#phone").fill("");
     await edit.getByRole("button", { name: A.saveChanges, exact: true }).click();
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(renamed);
     expect(sql(`select full_name || ':' || phone from public.users where id = '${memberId}'`)).toBe(`${renamed}:+201001234567`);

     // Ending the placement keeps it on record, ended, with nothing left to end.
     await placement.getByRole("button", { name: A.revoke, exact: true }).click();
     await expect(placement).toHaveAttribute("data-open", "false");
     await expect(placement.getByRole("button")).toHaveCount(0);
     expect(sql(`select count(*) from public.user_branch_assignments where user_id = '${memberId}' and ends_at is not null`)).toBe("1");

   ```

   c) immediately after the lines
   ```text
       `${departmentName}:sales:true:${tenant}`,
     );

   ```
   insert
   ```text
     // Both corrected in place: the department's name and type, then the branch's phone, its empty address kept.
     const newDepartment = unique("Dive visas");
     const departmentEdit = await unfold(page, A.editNamed.replace("{name}", departmentName), card);
     await expectAccessible(page);
     await departmentEdit.getByLabel(A.departmentName).fill(newDepartment);
     await departmentEdit.getByLabel(A.departmentType).selectOption("visa");
     await departmentEdit.getByRole("button", { name: A.saveChanges, exact: true }).click();
     await expect(card.getByTestId("department-row")).toContainText(newDepartment);
     expect(sql(`select name || ':' || department_type_code from public.departments where branch_id = '${branchId}'`)).toBe(`${newDepartment}:visa`);
     const branchEdit = await unfold(page, A.editNamed.replace("{name}", branchName), card);
     await branchEdit.getByLabel(A.phone).fill("+20693640001");
     await branchEdit.getByLabel(A.address).fill("");
     await branchEdit.getByRole("button", { name: A.saveChanges, exact: true }).click();
     await expect(card).toContainText("+20693640001");
     expect(sql(`select primary_phone || ':' || address from public.branches where id = '${branchId}'`)).toBe("+20693640001:Mashraba, Dahab");

     // Closed and reopened, each said on the card; a closed branch is no longer offered for a placement.
     for (const [table, id, label] of [["departments", sql(`select id from public.departments where branch_id = '${branchId}'`), newDepartment], ["branches", branchId, branchName]] as const) {
       const active = () => sql(`select is_active from public.${table} where id = '${id}'`);
       await (await unfold(page, A.closeNamed.replace("{name}", label), card)).getByRole("button", { name: A.close, exact: true }).click();
       await expect(card.getByText(A.closed, { exact: true })).toBeVisible();
       expect(active()).toBe("f");
       if (table === "branches") {
         await page.goto(`/en/app/admin/users/${memberId}`);
         await expect(page.locator(`#place option[value^="${branchId}"]`)).toHaveCount(0);
         await expect(page.locator(`#place option[value^="${SINAI.branch}"]`).first()).toBeAttached();
         await page.goto("/en/app/admin/branches");
       }
       await (await unfold(page, A.reopenNamed.replace("{name}", label), card)).getByRole("button", { name: A.reopen, exact: true }).click();
       await expect(card.getByText(A.closed, { exact: true })).toHaveCount(0);
       expect(active()).toBe("t");
     }

   ```

   d) replace the lines
   ```text
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
     await expect(page.getByRole("main").getByText(ar.Admin.ended, { exact: true })).toBeVisible();
   ```
   with
   ```text
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(renamed);
     await expect(page.getByRole("main").getByText(ar.Admin.ended, { exact: true }).first()).toBeVisible();
   ```

   e) replace the line
   ```text
     await expect(page.getByTestId("branch-card").filter({ hasText: branchName })).toContainText(ar.Crm.departmentType.sales);
   ```
   with
   ```text
     await expect(page.getByTestId("branch-card").filter({ hasText: branchName })).toContainText(ar.Crm.departmentType.visa);
     // Every kind of department the company may choose is named in Arabic: no catalog code shows as it is stored.
     expect((await page.locator("#departmentType option").allTextContents()).filter((name) => /[a-z_]/i.test(name))).toEqual([]);
     await expectAccessible(page);
   });

   // Who may change whom is the database's rule (SPEC-356); the page repeats it so that nobody is offered a refusal. Each role
   // is therefore tried straight against the database, and the list on the page must be exactly the ones it accepted.
   test("a manager is offered the roles and the people the database lets them change, no more and no fewer", async ({ page, request }) => {
     await as(page, "manager");
     const db = api(request, await tokenOf(page.context()));
     const made = await db.rpc("create_tenant_user", { p_full_name: unique("Adel Samir"), p_email: `member-${randomUUID().slice(0, 8)}@example.test` });
     expect(made.status()).toBe(200);
     const memberId: string = await made.json();

     await page.goto(`/en/app/admin/users/${memberId}`);
     await page.locator("summary", { hasText: A.assignRole }).click();
     const offered = await page.locator("#role option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
     const accepted: string[] = [];
     for (const role of sql("select code from public.roles where is_active order by code").split(/\s+/)) {
       const answer = await db.rpc("assign_user_role", { p_user_id: memberId, p_role_code: role });
       if (answer.status() !== 200) continue;
       accepted.push(role);
       expect((await db.rpc("revoke_user_role", { p_assignment_id: await answer.json() })).ok()).toBe(true);
     }
     expect(accepted).toContain("employee");
     expect(accepted).not.toContain("ceo");
     expect([...offered].sort()).toEqual([...accepted].sort());

     // Below the manager: open to change. Above, or the manager's own page: read only, and the page says why.
     await page.goto(`/en/app/admin/users/${userId("seller")}`);
     await expect(page.locator("summary", { hasText: A.assignRole })).toBeVisible();
     await expect(page.getByTestId("out-of-reach")).toHaveCount(0);
     for (const [who, reason] of [["marketer", A.outOfReach], ["manager", A.ownMembership]] as const) {
       await page.goto(`/en/app/admin/users/${userId(who)}`);
       await expect(page.getByTestId("out-of-reach")).toHaveText(reason);
       for (const title of [A.assignRole, A.placeMember, A.securitySection]) await expect(page.getByRole("main").getByText(title, { exact: true })).toHaveCount(0);
       const grant = sql(`select id from public.user_role_assignments where user_id = '${userId(who)}' and is_active limit 1`);
       expect((await db.rpc("revoke_user_role", { p_assignment_id: grant })).status()).toBeGreaterThanOrEqual(400);
       expect(sql(`select is_active from public.user_role_assignments where id = '${grant}'`)).toBe("t");
     }
   ```

   f) immediately after the line
   ```text
     await expect(page.locator("summary", { hasText: A.newDepartment })).toHaveCount(0);
   ```
   insert
   ```text
     await expect(page.getByRole("main").locator("form")).toHaveCount(0);
   ```

   The resulting file's Git blob is 28aa4bd1c149584feec0980789d9eb6e9aaae532.

2. Check whether `apps/web/e2e/adversarial.spec.ts` contains `import { type BrowserContext, expect, expectPageError, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is fcfe06606fdadfd669f8d003364bee779067dfcd, and otherwise stop and report. Otherwise make exactly these 2 edits (the hostile-input tests, whose aborted request is now declared), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type BrowserContext, expect, type Page, test } from "./fixtures";
   ```
   with
   ```text
   import { type BrowserContext, expect, expectPageError, type Page, test } from "./fixtures";
   ```

   b) immediately after the line
   ```text
     // Capture the browser's own sign-out action request, stop it, and replay it with the attacker's Origin.
   ```
   insert
   ```text
     expectPageError("Failed to fetch");
   ```

   The resulting file's Git blob is fcfe06606fdadfd669f8d003364bee779067dfcd.

3. Check whether `apps/web/e2e/auth.spec.ts` contains `// A Latin name in a right-to-left header keeps to the right edge with everything else.`; if so record Already Applied when its Git blob is 5fa073590a0e25ddd0ee67272239704ef61e5d47, and otherwise stop and report. Otherwise make exactly this one edit (the sign-in and TOTP tests, with the company name aligned to the reading side in Arabic), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
   ```
   insert
   ```text
     // A Latin name in a right-to-left header keeps to the right edge with everything else.
     await expect(page.getByTestId("tenant-name")).toHaveCSS("text-align", "right");
   ```

   The resulting file's Git blob is 5fa073590a0e25ddd0ee67272239704ef61e5d47.

4. Check whether `apps/web/e2e/bookings.spec.ts` contains `await expect(itemMove(page, "cancelled")).toBeVisible();`; if so record Already Applied when its Git blob is 34ca2c7f087099af53b4ffc7215c07a63e4283c3, and otherwise stop and report. Otherwise make exactly this one edit (the bookings tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await expect(line.getByText(B.financeLabel, { exact: true })).toBeVisible();
   ```
   insert
   ```text
     await expect(itemMove(page, "cancelled")).toBeVisible();
     for (const to of ["in_progress", "completed"] as const) await expect(itemMove(page, to)).toHaveCount(0);
   ```

   The resulting file's Git blob is 34ca2c7f087099af53b4ffc7215c07a63e4283c3.

5. Check whether `apps/web/e2e/command.spec.ts` contains `test("the menu reads right to left in Arabic and switches lighting and language", async ({ page }) => {`; if so record Already Applied when its Git blob is a509912cad63223c07aadbb39b4c8d287d5e8c6b, and otherwise stop and report. Otherwise make exactly these 3 edits (the command menu tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   test("the menu reads right to left in Arabic and switches theme and language", async ({ page }) => {
   ```
   with
   ```text
   test("the menu reads right to left in Arabic and switches lighting and language", async ({ page }) => {
   ```

   b) replace the line
   ```text
     await dialog.getByRole("option", { name: ar.Shell.theme }).click();
   ```
   with
   ```text
     await dialog.getByRole("option", { name: ar.Appearance.switch }).click();
   ```

   c) immediately after the lines
   ```text
     await expect(page).toHaveURL(new RegExp(`\\?q=x{80}$`));
   });
   ```
   insert
   ```text

   test("a preference typed by name is what Enter picks, not a search for the word", async ({ page }) => {
     await asEmployee(page, "en");
     const dialog = await openByKey(page, "en");
     await page.keyboard.type("help");
     await expect(dialog.getByRole("option", { name: en.Help.title, exact: true })).toHaveAttribute("aria-selected", "true");
     await page.keyboard.press("Enter");
     await expect(page.getByTestId("help-panel")).toBeVisible();
     await expect(dialog).toBeHidden();
   });
   ```

   The resulting file's Git blob is a509912cad63223c07aadbb39b4c8d287d5e8c6b.

6. Check whether `apps/web/e2e/finance.spec.ts` contains `// A finance manager holds ASSIGN_SUPPLIER but neither CREATE_LEAD nor CREATE_BOOKING: the command menu offers only what`; if so record Already Applied when its Git blob is c618caf6add2a4454462e787cd1f76a36c9bfd29, and otherwise stop and report. Otherwise make exactly these 3 edits (the finance desk tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(page).toHaveURL(/\/en\/app$/);

   ```
   insert
   ```text
     // A finance manager holds ASSIGN_SUPPLIER but neither CREATE_LEAD nor CREATE_BOOKING: the command menu offers only what
     // they may start, and the address of a form they may not use refuses.
     const menu = page.getByRole("dialog", { name: en.Command.title });
     await expect(async () => {
       if (!(await menu.isVisible())) await page.keyboard.press("Control+k");
       await expect(menu).toBeVisible({ timeout: 1000 });
     }).toPass();
     await expect(menu.getByRole("option", { name: C.newSupplier })).toBeVisible();
     await expect(menu.getByRole("option", { name: C.newLead })).toHaveCount(0);
     await expect(menu.getByRole("option", { name: C.newBooking })).toHaveCount(0);
     await page.goto("/en/app/leads/new");
     await expect(page.getByText(C.write.error.denied)).toBeVisible();
     await expect(page.getByRole("main").locator("form")).toHaveCount(0);

   ```

   b) immediately after the line
   ```text
     await expect(page.getByTestId("payment-receipt")).toContainText(receipt);
   ```
   insert
   ```text
     // A paid invoice is corrected by a refund: the database refuses its void, so the page says so and offers none.
     await expect(page.getByRole("form", { name: I.move.voided })).toHaveCount(0);
     await expect(page.getByTestId("void-note")).toHaveText(I.voidPaid);
     const voiding = await api(request, await tokenOf(page.context())).rpc("void_invoice", { p_invoice_id: invoiceId, p_reason: "Try" });
     expect(await voiding.text()).toContain("partially_paid -> voided is not a permitted transition");
     expect(sql(`select status_code from public.invoices where id = '${invoiceId}'`)).toBe("partially_paid");
   ```

   c) immediately after the lines
   ```text
     await expect(page.getByTestId("refund-row").filter({ hasText: name })).toHaveCount(1);

   ```
   insert
   ```text
     // The customer's history names the refund's reason in the reader's language, never as its code.
     await page.goto(`/ar/app/customers/${customerId}`);
     const asked = page.locator('[data-testid="timeline-event"][data-event="refund_requested"]');
     await expect(asked.first()).toContainText(ar.Crm.refundReason.price_difference);
     await expect(asked.first()).not.toContainText("price_difference");

   ```

   The resulting file's Git blob is c618caf6add2a4454462e787cd1f76a36c9bfd29.

7. Check whether `apps/web/e2e/fixtures.ts` contains `export const expectPageError = (message: string) => void expectedErrors.push(message);`; if so record Already Applied when its Git blob is e59f1265d2ade99e4ed964c863b3413ac321636d, and otherwise stop and report. Otherwise make exactly these 5 edits (the end-to-end fixture that fails a test when its page throws, unless the error is declared or is the framework signal for a missing record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type Page, test as base } from "@playwright/test";
   ```
   with
   ```text
   import { expect, type Page, test as base } from "@playwright/test";
   ```

   b) immediately after the lines
   ```text
   const patched = new WeakSet<object>();

   ```
   insert
   ```text
   /** Errors no code caught, in any page of the running test; a failed hydration (React 418) reaches the page this way. */
   const pageErrors: string[] = [];
   const expectedErrors: string[] = [];
   const watched = new WeakSet<Page>();

   /** Declares an error the running test causes itself, such as the request it aborts; the test fails when it never comes. */
   export const expectPageError = (message: string) => void expectedErrors.push(message);

   /**
    * A missing record is not an error: `notFound()` inside streamed content travels as one (Next's streaming guide, "Status
    * codes"), and React reports it to the window although the page shows "not found". Only that digest is taken out here.
    */
   async function watchErrors(page: Page) {
     if (watched.has(page)) return;
     watched.add(page);
     page.on("pageerror", (error) => pageErrors.push(`${page.url()}: ${error.message}`));
     await page.addInitScript(() =>
       addEventListener("error", (event) => {
         if ((event.error as { digest?: string } | null)?.digest === "NEXT_HTTP_ERROR_FALLBACK;404") event.preventDefault();
       }),
     );
   }

   ```

   c) immediately after the line
   ```text
     proto.goto = async function (this: Page, ...args: Parameters<Page["goto"]>) {
   ```
   insert
   ```text
       await watchErrors(this);
   ```

   d) immediately after the line
   ```text
       settleAfterLoad(page);
   ```
   insert
   ```text
       pageErrors.length = 0;
       expectedErrors.length = 0;
   ```

   e) immediately after the line
   ```text
       await provide(page);
   ```
   insert
   ```text
       for (const message of expectedErrors) expect(pageErrors.join("\n"), "the error this test declared").toContain(message);
       expect(pageErrors.filter((error) => !expectedErrors.some((message) => error.includes(message))), "errors thrown in the page").toEqual([]);
   ```

   The resulting file's Git blob is e59f1265d2ade99e4ed964c863b3413ac321636d.

8. Check whether `apps/web/e2e/my-sales.spec.ts` contains `import { as, sell, SELLING, sql, tokenOf } from "./staff";`; if so record Already Applied when its Git blob is f9c89c92b02a3067ec473d6832b64d1801ffed77, and otherwise stop and report. Otherwise make exactly these 2 edits (the My sales tests, whose sale helper moved to the staff helpers), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, SINAI, sql, tokenOf, unique } from "./staff";
   ```
   with
   ```text
   import { as, sell, SELLING, sql, tokenOf } from "./staff";
   ```

   b) replace the lines
   ```text
   const M = en.MySales;
   const SELLING = 4321.5;

   async function sell(db: ReturnType<typeof api>) {
     const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
       expect(made.status(), await made.text()).toBe(200);
       return (await made.json()) as string;
     };
     const title = unique("Siwa oasis retreat");
     const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Hana Fawzy"), p_branch_id: SINAI.branch }));
     const bookingId = await ok(
       await db.rpc("create_booking", { p_customer_id: customerId, p_title: title, p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
     );
     const itemId = await ok(
       await db.rpc("create_booking_item", { p_booking_id: bookingId, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 1000, p_selling_amount: SELLING }),
     );
     const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
     const cancelItem = () =>
       db.rpc("advance_booking_item", { p_booking_item_id: itemId, p_to_status: "cancelled", p_reason: "e2e cleanup", p_cancellation_reason_code: "customer_cancelled" });
     const cleanup = async () => {
       await cancelItem();
       await db.rpc("advance_booking", { p_booking_id: bookingId, p_to_status: "cancelled", p_reason: "e2e cleanup" });
     };
     return { title, bookingId, itemId, reference, cancelItem, cleanup };
   }
   ```
   with
   ```text
   const M = en.MySales;
   ```

   The resulting file's Git blob is f9c89c92b02a3067ec473d6832b64d1801ffed77.

9. Check whether `apps/web/e2e/settings.spec.ts` contains `test("the look picker turns dark lighting on and keeps it after a reload", async ({ page }) => {`; if so record Already Applied when its Git blob is 72aadcc088ef8efaa057c46c76919e66f25c58eb, and otherwise stop and report. Otherwise make exactly these 5 edits (the account settings tests with the two look controls), each matched once, and change nothing else:

   a) replace the line
   ```text
   test("the theme picker turns dark mode on and keeps it after a reload", async ({ page }) => {
   ```
   with
   ```text
   test("the look picker turns dark lighting on and keeps it after a reload", async ({ page }) => {
   ```

   b) replace the line
   ```text
     await shown(page, "theme-dark").click();
   ```
   with
   ```text
     await shown(page, "lighting-dark").click();
   ```

   c) replace the line
   ```text
   test("the theme picker offers dim and high contrast looks that stay readable", async ({ page }) => {
   ```
   with
   ```text
   test("the look picker offers dim and high contrast lightings that stay readable", async ({ page }) => {
   ```

   d) replace the lines
   ```text
     await expect(shown(page, "theme-system")).toHaveAttribute("aria-checked", "true");
     await shown(page, "theme-dim").click();
   ```
   with
   ```text
     await expect(shown(page, "lighting-system")).toHaveAttribute("aria-checked", "true");
     await shown(page, "lighting-dim").click();
   ```

   e) replace the lines
   ```text
     await shown(page, "theme-toggle").click();
     await shown(page, "theme-contrast").click();
   ```
   with
   ```text
     // The menu stays open on a choice, so the next look is one click away.
     await shown(page, "lighting-contrast").click();
   ```

   The resulting file's Git blob is 72aadcc088ef8efaa057c46c76919e66f25c58eb.

10. Check whether `apps/web/e2e/shell.spec.ts` contains `test("Arabic is drawn in its own font, Latin text and digits in theirs", async ({ page }) => {`; if so record Already Applied when its Git blob is 984972c7b1dfdfc291fd36cb6a70cbda45851b06, and otherwise stop and report. Otherwise make exactly this one edit (the shell and language tests, with the font that draws each script), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(page).toHaveURL(/\/ar$/);
     await context.close();
   });

   ```
   insert
   ```text
   test("Arabic is drawn in its own font, Latin text and digits in theirs", async ({ page }) => {
     // Asked of the engine, glyph by glyph: a stack can name the right font and still draw another one first.
     const drawn = async (path: string) => {
       await page.goto(path);
       await page.evaluate(() => document.fonts.ready);
       const cdp = await page.context().newCDPSession(page);
       await cdp.send("DOM.enable");
       await cdp.send("CSS.enable");
       const { root } = await cdp.send("DOM.getDocument");
       const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "h1" });
       const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
       return [...new Set(fonts.map((f) => f.familyName))];
     };
     await expect.poll(() => drawn("/ar")).toEqual(["Noto Sans Arabic"]);
     await expect.poll(() => drawn("/en")).toEqual(["Inter"]);
   });

   ```

   The resulting file's Git blob is 984972c7b1dfdfc291fd36cb6a70cbda45851b06.

11. Check whether `apps/web/e2e/staff.ts` contains `export async function unfold(page: Page, name: string, scope = page.locator("body")) {`; if so record Already Applied when its Git blob is 254c9ce5a603193b24b74e000adfdb0b6e9ee2b3, and otherwise stop and report. Otherwise make exactly these 3 edits (the end-to-end staff accounts and the replay sender), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { readSession, signIn } from "./support";
   ```
   with
   ```text
   import { type api, readSession, signIn } from "./support";
   ```

   b) replace the line
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin";
   ```
   with
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director";
   ```

   c) immediately after the lines
   ```text
     return (request: APIRequestContext) => request.post(url, { headers: { ...keep, connection: "close" }, data: body ?? undefined, maxRedirects: 0 });
   }
   ```
   insert
   ```text

   /** Opens the folded form of this name inside `scope` (a closed <details> hides its form from the accessibility tree). */
   export async function unfold(page: Page, name: string, scope = page.locator("body")) {
     const details = scope.locator("details").filter({ visible: true }).filter({ has: page.locator(`form[aria-label="${name}"]`) });
     if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
     const form = scope.getByRole("form", { name });
     await expect(form).toBeVisible();
     return form;
   }

   export const SELLING = 4321.5;

   /** One sold item, made through the RPCs the app writes with; `cleanup` cancels it, which takes it off every sales page. */
   export async function sell(db: ReturnType<typeof api>) {
     const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
       expect(made.status(), await made.text()).toBe(200);
       return (await made.json()) as string;
     };
     const title = unique("Siwa oasis retreat");
     const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Hana Fawzy"), p_branch_id: SINAI.branch }));
     const bookingId = await ok(
       await db.rpc("create_booking", { p_customer_id: customerId, p_title: title, p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
     );
     const itemId = await ok(
       await db.rpc("create_booking_item", { p_booking_id: bookingId, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 1000, p_selling_amount: SELLING }),
     );
     const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
     const cancelItem = () =>
       db.rpc("advance_booking_item", { p_booking_item_id: itemId, p_to_status: "cancelled", p_reason: "e2e cleanup", p_cancellation_reason_code: "customer_cancelled" });
     const cleanup = async () => {
       await cancelItem();
       await db.rpc("advance_booking", { p_booking_id: bookingId, p_to_status: "cancelled", p_reason: "e2e cleanup" });
     };
     return { title, bookingId, itemId, reference, cancelItem, cleanup };
   }
   ```

   The resulting file's Git blob is 254c9ce5a603193b24b74e000adfdb0b6e9ee2b3.

12. Check whether `apps/web/e2e/stewards.spec.ts` contains `import { as, capture, count, SINAI, sql, tokenOf, unfold, unique, writeError } from "./staff";`; if so record Already Applied when its Git blob is 42b0661f120ab37a3ece2b0282e829e79c3ef999, and otherwise stop and report. Otherwise make exactly these 2 edits (the document record and booked service tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, capture, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   ```
   with
   ```text
   import { as, capture, count, SINAI, sql, tokenOf, unfold, unique, writeError } from "./staff";
   ```

   b) replace the lines
   ```text

   /** Opens the folded form of this name inside `scope` (a closed <details> hides its form from the accessibility tree). */
   async function unfold(page: Page, name: string, scope = page.locator("body")) {
     const details = scope.locator("details").filter({ visible: true }).filter({ has: page.locator(`form[aria-label="${name}"]`) });
     if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
     const form = scope.getByRole("form", { name });
     await expect(form).toBeVisible();
     return form;
   }

   ```
   with
   ```text

   ```

   The resulting file's Git blob is 42b0661f120ab37a3ece2b0282e829e79c3ef999.

13. Check whether `apps/web/e2e/tasks.spec.ts` contains `// A member with no place in the company yet: a new task cannot be theirs, so they are not among the people offered.`; if so record Already Applied when its Git blob is 5414838a547ff8ac9de32ecc8e0259daeb8ae311, and otherwise stop and report. Otherwise make exactly these 2 edits (the tasks tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await as(manager, "manager");
   ```
   insert
   ```text
     // A member with no place in the company yet: a new task cannot be theirs, so they are not among the people offered.
     const placing = api(request, await tokenOf(managerContext));
     const member = await placing.rpc("create_tenant_user", { p_full_name: unique("Unplaced member"), p_email: `member-${randomUUID().slice(0, 8)}@example.test` });
     expect(member.status()).toBe(200);
     const unplaced: string = await member.json();
     expect((await placing.rpc("create_task", { p_title: unique("Nobody's desk"), p_task_type_code: "follow_up", p_owner_user_id: unplaced })).status()).toBeGreaterThanOrEqual(400);
   ```

   b) immediately after the line
   ```text
     await row(manager, title).locator("summary", { hasText: T.handOver }).click();
   ```
   insert
   ```text
     await expect(row(manager, title).getByLabel(T.handOverTo).locator(`option[value="${unplaced}"]`)).toHaveCount(0);
   ```

   The resulting file's Git blob is 5414838a547ff8ac9de32ecc8e0259daeb8ae311.

14. Check whether `apps/web/e2e/writes.spec.ts` contains `test("a seller creates a lead, may not log on it, and their manager logs an interaction", async ({ page, browser, request }) => {`; if so record Already Applied when its Git blob is a58519c235071c6c77ec952a5bf53f974119b93b, and otherwise stop and report. Otherwise make exactly these 3 edits (the write tests, with the refused interaction proven at the database), each matched once, and change nothing else:

   a) replace the line
   ```text
   test("a seller creates a lead, may not log on it, and their manager logs an interaction", async ({ page, browser }) => {
   ```
   with
   ```text
   test("a seller creates a lead, may not log on it, and their manager logs an interaction", async ({ page, browser, request }) => {
   ```

   b) replace the lines
   ```text
     await logInteraction(page, "Asked for the March price list.");
     await expect(writeError(page)).toHaveAttribute("data-error", "denied");
     await expect(page.getByLabel(W.summary)).toHaveValue("Asked for the March price list.");
   ```
   with
   ```text
     // The page says so instead of offering the form, and the same request made past the page is still refused.
     await expect(page.getByText(en.Crm.interactionsBy)).toBeVisible();
     await expect(page.getByRole("button", { name: W.logInteraction })).toHaveCount(0);
   ```

   c) immediately after the lines
   ```text
     await expect(page.getByRole("button", { name: W.logInteraction })).toHaveCount(0);
     await expectAccessible(page);
   ```
   insert
   ```text
     const logging = await api(request, await tokenOf(page.context())).rpc("record_lead_interaction", {
       p_lead_id: leadId,
       p_interaction_type_code: "phone_call",
       p_summary: "Asked for the March price list.",
     });
     expect(logging.ok(), await logging.text()).toBe(false);
   ```

   The resulting file's Git blob is a58519c235071c6c77ec952a5bf53f974119b93b.

15. Check whether `apps/web/knip.json` contains `"ignoreIssues": { "src/lib/utils.ts": ["files"] }`; if so record Already Applied when its Git blob is c1bf107466c600464988f4c71f9374885cb35d9c, and otherwise stop and report. Otherwise make exactly this one edit (the unused-code check no longer excuses unused exports of the kit parts), each matched once, and change nothing else:

   a) replace the lines
   ```text
     "ignoreIssues": {
       "src/components/ui/**": ["exports"],
       "src/i18n/navigation.ts": ["exports"],
       "src/lib/utils.ts": ["files"]
     }
   ```
   with
   ```text
     "ignoreIssues": { "src/lib/utils.ts": ["files"] }
   ```

   The resulting file's Git blob is c1bf107466c600464988f4c71f9374885cb35d9c.

16. Check whether `apps/web/messages/ar.json` contains `"topic": {`; if so record Already Applied when its Git blob is ddb4c12397368b5cd4fd8ba02748d3f71d6e5872, and otherwise stop and report. Otherwise make exactly these 18 edits (the Arabic messages of the changed screens), each matched once, and change nothing else:

   a) replace the line
   ```text
       "adminRoles": "الأدوار"
   ```
   with
   ```text
       "adminRoles": "الأدوار",
       "teamSales": "مبيعات الفريق"
   ```

   b) immediately after the line
   ```text
       "noInteractions": "لا يوجد تواصل بعد.",
   ```
   insert
   ```text
       "interactionsBy": "تسجيل التفاعل على هذه الفرصة متاح فقط للمسؤول عنها أو لمدير يوزّع الفرص.",
   ```

   c) replace the line
   ```text
         "service_request_reopened": "إعادة فتح طلب الخدمة"
   ```
   with
   ```text
         "service_request_reopened": "إعادة فتح طلب الخدمة",
         "customer_branch_reassigned": "نُقل العميل إلى فرع آخر"
   ```

   d) replace the line
   ```text
           "noHandler": "لا يوجد الآن من يستطيع استلام هذه الفرصة في فرعها وقسمه."
   ```
   with
   ```text
           "noHandler": "لا يوجد الآن من يستطيع استلام هذه الفرصة في فرعها وقسمه.",
           "noCurrency": "لم تُحدَّد عملة الشركة بعد، لذلك لا يمكن حفظ المبالغ. اطلب من دعم ORVION تحديدها."
   ```

   e) replace the lines
   ```text
           "official_document_number": "رقم الوثيقة الرسمية"
         }
   ```
   with
   ```text
           "official_document_number": "رقم الوثيقة الرسمية"
         },
         "moveBranch": "نقل إلى فرع آخر",
         "moveBranchHint": "ينتقل سجل العميل إلى الفرع الذي تختاره. تبقى فرصه وعروض أسعاره وحجوزاته في مكانها.",
         "newBranch": "الفرع الجديد"
   ```

   f) replace the line
   ```text
         "management": "الإدارة العليا"
   ```
   with
   ```text
         "management": "الإدارة العليا",
         "visa": "التأشيرات",
         "tourism": "السياحة",
         "hotels": "الفنادق",
         "umrah_hajj": "العمرة والحج",
         "marketing": "التسويق",
         "human_resources": "الموارد البشرية"
   ```

   g) immediately after the line
   ```text
         "premium": "مميز"
   ```
   insert
   ```text
       },
       "tags": "الوسوم",
       "noTags": "لا وسوم بعد.",
       "tag": {
         "family": "عائلة",
         "repeat": "عميل متكرر",
         "corporate": "شركات",
         "group": "مجموعة",
         "vip": "كبار العملاء"
   ```

   h) replace the lines
   ```text
       "groupDocuments": "المستندات",
       "theme": "اختيار المظهر",
   ```
   with
   ```text
       "groupDocuments": "المستندات",
   ```

   i) replace the line
   ```text
       "groupAdmin": "الشركة"
   ```
   with
   ```text
       "groupAdmin": "الشركة",
       "close": "إغلاق"
   ```

   j) replace the line
   ```text
       "hint": "يُحفظ على هذا الجهاز. خيار النظام يتبع إعداد جهازك. المعتم وضع داكن أهدأ، والتباين العالي يقوّي النصوص والحدود.",
   ```
   with
   ```text
       "hint": "يُحفظ على هذا الجهاز.",
       "theme": "السمة",
       "themeHint": "شكل التطبيق كله: فلوينت واضح بطبقات، والزجاج ألواح شفافة فوق سماء هادئة، وماتيريال ملوّن بدرجات وحواف مستديرة، والجرافيت بسيط ومضغوط.",
       "fluent": "فلوينت",
       "glass": "زجاج",
       "material": "ماتيريال",
       "graphite": "جرافيت",
       "lighting": "الإضاءة",
       "lightingHint": "خيار الجهاز يتبع إعداد حاسوبك أو هاتفك. المعتم وضع داكن أهدأ. التباين العالي يقوّي النصوص والحدود وشكله واحد في كل السمات.",
   ```

   k) replace the lines
   ```text
       "dark": "داكن",
       "system": "النظام",
   ```
   with
   ```text
       "dark": "داكن",
   ```

   l) replace the line
   ```text
       "contrast": "تباين عالٍ"
   ```
   with
   ```text
       "contrast": "تباين عالٍ",
       "system": "الجهاز",
       "switch": "التبديل بين الفاتح والداكن"
   ```

   m) immediately after the lines
   ```text
       "searchEverywhere": "البحث في كل مكان عن «{q}»"
     },
   ```
   insert
   ```text
     "Help": {
       "title": "مساعدة",
       "description": "طريقة استخدام الصفحة التي تفتحها وبقية التطبيق.",
       "thisPage": "هذه الصفحة",
       "tips": "من المفيد أن تعرف",
       "topics": "كل المواضيع",
       "failed": "تعذر تحميل الدليل. تحقق من اتصالك وافتحه مرة أخرى.",
       "topic": {
         "start": "الخطوات الأولى",
         "search": "العثور على أي شيء",
         "notifications": "الإشعارات",
         "import": "استيراد قائمة"
       }
     },
   ```

   n) immediately after the line
   ```text
       "voidHint": "الإلغاء يحتاج سببه، ويُحفظ في سجل الفاتورة.",
   ```
   insert
   ```text
       "voidPaid": "على هذه الفاتورة دفعة، لذلك لا يمكن إلغاؤها. صحّحها باسترداد.",
   ```

   o) immediately after the line
   ```text
       "assignRole": "منح دور",
   ```
   insert
   ```text
       "outOfReach": "يمكنك الاطلاع على بيانات هذا العضو دون تغييرها؛ يغيّرها فقط مدير أعلى منه في نطاقه من الشركة.",
       "ownMembership": "لا يمكنك تغيير أدوارك أو تعيينك أو حسابك من هنا؛ يستطيع ذلك مدير أعلى منك.",
   ```

   p) replace the lines
   ```text
         "failed": "تعذّر تطبيق التغيير الآن. حاول مرة أخرى."
       }
   ```
   with
   ```text
         "failed": "تعذّر تطبيق التغيير الآن. حاول مرة أخرى."
       },
       "editMember": "تعديل الاسم والهاتف",
       "keepHint": "الحقل الفارغ يُبقي القيمة الحالية.",
       "saveChanges": "حفظ التغييرات",
       "endPlacementLabel": "إنهاء التعيين في {place}",
       "editNamed": "تعديل {name}",
       "close": "إغلاق",
       "reopen": "إعادة فتح",
       "closeNamed": "إغلاق {name}",
       "reopenNamed": "إعادة فتح {name}",
       "closeBranchHint": "لا يمكن تعيين أحد جديد هنا بعد الإغلاق. تبقى الأقسام والأشخاص والسجلات كما هي، ويمكنك إعادة فتح الفرع.",
       "closeDepartmentHint": "لا يمكن تعيين أحد جديد هنا بعد الإغلاق. يبقى الأشخاص والسجلات كما هم، ويمكنك إعادة فتح القسم.",
       "reopenHint": "مغلق الآن. أعد فتحه لتعيين أشخاص هنا من جديد."
   ```

   q) immediately after the line
   ```text
         "invalid": "قيمة ناقصة أو غير مقبولة",
   ```
   insert
   ```text
         "noCurrency": "لم تُحدَّد عملة الشركة بعد",
   ```

   r) immediately after the lines
   ```text
         "failed": "تعذّر الحفظ الآن؛ أرسل الملف مرة أخرى"
       }
   ```
   insert
   ```text
     },
     "TeamSales": {
       "title": "مبيعات الفريق",
       "intro": "ما باعه كل بائع وتكلفته وربحه لشهر أو لفترة تختارها. البنود الملغاة غير محسوبة.",
       "noKey": "أدوارك لا تشمل أرقام مبيعات الشركة.",
       "empty": "لا مبيعات في هذه الفترة.",
       "sellers": "{count, plural, one {بائع واحد} two {بائعان} few {# بائعين} many {# بائعًا} other {# بائع}}",
       "unassigned": "بلا بائع مسجل",
       "totalIn": "الإجمالي بعملة {currency}",
       "items": "البنود",
       "sales": "المبيعات",
       "cost": "التكلفة",
       "grossProfit": "إجمالي الربح",
       "commission": "العمولة",
       "companyProfit": "ربح الشركة",
       "seller": "البائع",
       "currency": "العملة",
       "tableLabel": "المبيعات حسب البائع"
     },
     "BranchView": {
       "label": "الفرع المعروض",
       "all": "كل الفروع",
       "hint": "تعرض القوائم واللوحات ومبيعات الفريق وأرقام مساحة العمل هذا الفرع فقط. المالية والموردون والمستندات والبحث تشمل الشركة كلها دائمًا."
   ```

   The resulting file's Git blob is ddb4c12397368b5cd4fd8ba02748d3f71d6e5872.

17. Check whether `apps/web/messages/en.json` contains `"adminRoles": "Roles",`; if so record Already Applied when its Git blob is 474e1c4bea4286f099e7b56a26a129ae64dca217, and otherwise stop and report. Otherwise make exactly these 18 edits (the English messages of the changed screens), each matched once, and change nothing else:

   a) replace the line
   ```text
       "adminRoles": "Roles"
   ```
   with
   ```text
       "adminRoles": "Roles",
       "teamSales": "Team sales"
   ```

   b) immediately after the line
   ```text
       "noInteractions": "No interactions yet.",
   ```
   insert
   ```text
       "interactionsBy": "Only the lead's handler, or a manager who assigns leads, can log an interaction on it.",
   ```

   c) replace the line
   ```text
         "service_request_reopened": "Service request reopened"
   ```
   with
   ```text
         "service_request_reopened": "Service request reopened",
         "customer_branch_reassigned": "Customer moved to another branch"
   ```

   d) replace the line
   ```text
           "noHandler": "Nobody in this lead's branch and department can take it right now."
   ```
   with
   ```text
           "noHandler": "Nobody in this lead's branch and department can take it right now.",
           "noCurrency": "The company's currency is not set yet, so amounts cannot be saved. Ask ORVION support to set it."
   ```

   e) replace the lines
   ```text
           "official_document_number": "Official document number"
         }
   ```
   with
   ```text
           "official_document_number": "Official document number"
         },
         "moveBranch": "Move to another branch",
         "moveBranchHint": "The customer's record moves to the branch you choose. Their leads, quotations and bookings stay where they are.",
         "newBranch": "New branch"
   ```

   f) replace the line
   ```text
         "management": "Management"
   ```
   with
   ```text
         "management": "Management",
         "visa": "Visa",
         "tourism": "Tourism",
         "hotels": "Hotels",
         "umrah_hajj": "Umrah and Hajj",
         "marketing": "Marketing",
         "human_resources": "Human resources"
   ```

   g) immediately after the line
   ```text
         "premium": "Premium"
   ```
   insert
   ```text
       },
       "tags": "Tags",
       "noTags": "No tags yet.",
       "tag": {
         "family": "Family",
         "repeat": "Repeat customer",
         "corporate": "Corporate",
         "group": "Group",
         "vip": "VIP"
   ```

   h) replace the lines
   ```text
       "groupDocuments": "Documents",
       "theme": "Choose a look",
   ```
   with
   ```text
       "groupDocuments": "Documents",
   ```

   i) replace the line
   ```text
       "groupAdmin": "Company"
   ```
   with
   ```text
       "groupAdmin": "Company",
       "close": "Close"
   ```

   j) replace the line
   ```text
       "hint": "Kept on this device. System follows your device's setting. Dim is a softer dark; high contrast makes text and borders stronger.",
   ```
   with
   ```text
       "hint": "Kept on this device.",
       "theme": "Theme",
       "themeHint": "The style of the whole app: Fluent is crisp and layered, Glass uses see-through panes over a soft sky, Material is tonal and rounded, Graphite is plain and compact.",
       "fluent": "Fluent",
       "glass": "Glass",
       "material": "Material",
       "graphite": "Graphite",
       "lighting": "Lighting",
       "lightingHint": "Device follows your computer or phone. Dim is a softer dark. High contrast strengthens text and borders and looks the same in every theme.",
   ```

   k) replace the lines
   ```text
       "dark": "Dark",
       "system": "System",
   ```
   with
   ```text
       "dark": "Dark",
   ```

   l) replace the line
   ```text
       "contrast": "High contrast"
   ```
   with
   ```text
       "contrast": "High contrast",
       "system": "Device",
       "switch": "Switch light and dark"
   ```

   m) immediately after the lines
   ```text
       "searchEverywhere": "Search everywhere for “{q}”"
     },
   ```
   insert
   ```text
     "Help": {
       "title": "Help",
       "description": "How to use the page you are on, and the rest of the app.",
       "thisPage": "This page",
       "tips": "Good to know",
       "topics": "All topics",
       "failed": "The guide could not be loaded. Check your connection and open it again.",
       "topic": {
         "start": "First steps",
         "search": "Find anything",
         "notifications": "Notifications",
         "import": "Import a list"
       }
     },
   ```

   n) immediately after the line
   ```text
       "voidHint": "A void needs its reason; it is kept in the invoice's history.",
   ```
   insert
   ```text
       "voidPaid": "This invoice has a payment on it, so it cannot be voided. Correct it with a refund.",
   ```

   o) immediately after the line
   ```text
       "assignRole": "Grant a role",
   ```
   insert
   ```text
       "outOfReach": "You can look, but not change this member: only a manager above them, in their part of the company, can.",
       "ownMembership": "You cannot change your own roles, placement or account here; a manager above you can.",
   ```

   p) replace the lines
   ```text
         "failed": "The change could not be applied right now. Try again."
       }
   ```
   with
   ```text
         "failed": "The change could not be applied right now. Try again."
       },
       "editMember": "Edit name and phone",
       "keepHint": "An empty field keeps what is there.",
       "saveChanges": "Save changes",
       "endPlacementLabel": "End the placement in {place}",
       "editNamed": "Edit {name}",
       "close": "Close",
       "reopen": "Reopen",
       "closeNamed": "Close {name}",
       "reopenNamed": "Reopen {name}",
       "closeBranchHint": "Nobody new can be placed here once it is closed. Its departments, people and records stay, and you can reopen it.",
       "closeDepartmentHint": "Nobody new can be placed here once it is closed. Its people and records stay, and you can reopen it.",
       "reopenHint": "It is closed now. Reopen it to place people here again."
   ```

   q) immediately after the line
   ```text
         "invalid": "A value is missing or not accepted",
   ```
   insert
   ```text
         "noCurrency": "The company's currency is not set yet",
   ```

   r) immediately after the lines
   ```text
         "failed": "Could not save right now; send the file again"
       }
   ```
   insert
   ```text
     },
     "TeamSales": {
       "title": "Team sales",
       "intro": "What each seller sold, cost and earned for a month or a period you choose. Cancelled items are left out.",
       "noKey": "Your roles do not include the company's sales figures.",
       "empty": "No sales in this period.",
       "sellers": "{count, plural, one {# seller} other {# sellers}}",
       "unassigned": "No seller recorded",
       "totalIn": "Totals in {currency}",
       "items": "Items",
       "sales": "Sales",
       "cost": "Cost",
       "grossProfit": "Gross profit",
       "commission": "Commission",
       "companyProfit": "Company profit",
       "seller": "Seller",
       "currency": "Currency",
       "tableLabel": "Sales by seller"
     },
     "BranchView": {
       "label": "Branch shown",
       "all": "All branches",
       "hint": "Lists, boards, team sales and the workspace figures show this branch only. Finance, suppliers, documents and search always cover the whole company."
   ```

   The resulting file's Git blob is 474e1c4bea4286f099e7b56a26a129ae64dca217.

18. Check whether `apps/web/scripts/local-fixture.mjs` contains `* director: another CEO, for what one sees across branches (team sales, the branch shown, moving a customer), in one test.`; if so record Already Applied when its Git blob is 2b774632cac6629ac9be0e8376fcfba50c277b9d, and otherwise stop and report. Otherwise make exactly these 2 edits (the local fixture adds the director account, another CEO), each matched once, and change nothing else:

   a) immediately after the line
   ```text
    * MANAGE_DEPARTMENTS, MANAGE_ROLES; owner and CEO only), signed in only by the admin test; high risk, so must enrol TOTP.
   ```
   insert
   ```text
    * director: another CEO, for what one sees across branches (team sales, the branch shown, moving a customer), in one test.
   ```

   b) immediately after the line
   ```text
     admin: { tenant: "c", role: "ceo", name: "Hoda Ramzy" },
   ```
   insert
   ```text
     director: { tenant: "c", role: "ceo", name: "Magdy Anwar" },
   ```

   The resulting file's Git blob is 2b774632cac6629ac9be0e8376fcfba50c277b9d.

19. Check whether `apps/web/scripts/seed-training.mjs` contains `// The fed prefix is the training company's own: scripts/local-fixture.mjs gives every other one to the demo and browser-test staff.`; if so record Already Applied when its Git blob is 6f313bb78117a3a30a8b9a147bdd08e7952016b3, and otherwise stop and report. Otherwise make exactly these 2 edits (the training company has its own id prefix and a default currency), each matched once, and change nothing else:

   a) replace the lines
   ```text
   const authId = (who) => `fe9e0000-0000-0000-0000-0000000000${n(who)}`;
   const staffId = (who) => `fe950000-0000-0000-0000-0000000000${n(who)}`;
   ```
   with
   ```text
   // The fed prefix is the training company's own: scripts/local-fixture.mjs gives every other one to the demo and browser-test staff.
   const authId = (who) => `fede0000-0000-0000-0000-0000000000${n(who)}`;
   const staffId = (who) => `fed50000-0000-0000-0000-0000000000${n(who)}`;
   ```

   b) replace the line
   ```text
   insert into public.tenants (id, name, slug, status) values ('${TENANT}', 'Horizon Gate Travel', 'training-horizon', 'active')
   ```
   with
   ```text
   insert into public.tenants (id, name, slug, status, default_currency_code) values ('${TENANT}', 'Horizon Gate Travel', 'training-horizon', 'active', 'EGP')
   ```

   The resulting file's Git blob is 6f313bb78117a3a30a8b9a147bdd08e7952016b3.

20. Check whether `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` contains `<Suspense fallback={<Busy className="h-80 surface" />}>`; if so record Already Applied when its Git blob is 96c653d870c6ba2e507a77dc98fa3ebec872239a, and otherwise stop and report. Otherwise make exactly this one edit (the branches screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-80 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-80 surface" />}>
   ```

   The resulting file's Git blob is 96c653d870c6ba2e507a77dc98fa3ebec872239a.

21. Check whether `apps/web/src/app/[locale]/app/admin/branches/page.tsx` contains `import { BranchEditForm, DepartmentEditForm, DepartmentForm, StructureActiveForm } from "@/components/crm/admin-forms";`; if so record Already Applied when its Git blob is ed2db255a2674ba10f03fa18d283f4733c901912, and otherwise stop and report. Otherwise make exactly these 5 edits (the branches screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { DepartmentForm } from "@/components/crm/admin-forms";
   ```
   with
   ```text
   import { BranchEditForm, DepartmentEditForm, DepartmentForm, StructureActiveForm } from "@/components/crm/admin-forms";
   ```

   b) replace the lines
   ```text
    * The company's branches and the departments in each, closed ones marked. A new branch shows to holders of
    * MANAGE_BRANCHES and a new department to holders of MANAGE_DEPARTMENTS; the database checks both again.
   ```
   with
   ```text
    * The company's branches and the departments in each, closed ones marked. Holders of MANAGE_BRANCHES add, edit, close
    * and reopen branches, and holders of MANAGE_DEPARTMENTS departments; the database checks both again.
   ```

   c) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   d) replace the lines
   ```text
                       <li key={d.id} data-testid="department-row" className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                         <bdi className="font-medium">{d.name}</bdi>
                         <span className="flex flex-wrap items-center gap-2">
                           <span className={`${CHIP} bg-mod/10 text-foreground`}>{codeLabel(crm, "departmentType", d.department_type_code)}</span>
                           {d.is_active ? null : <span className={`${CHIP} text-muted-foreground`}>{a("closed")}</span>}
                         </span>
   ```
   with
   ```text
                       <li key={d.id} data-testid="department-row" className="flex flex-col gap-2 px-3 py-2 text-sm">
                         <div className="flex flex-wrap items-center justify-between gap-2">
                           <bdi className="font-medium">{d.name}</bdi>
                           <span className="flex flex-wrap items-center gap-2">
                             <span className={`${CHIP} bg-mod/10 text-foreground`}>{codeLabel(crm, "departmentType", d.department_type_code)}</span>
                             {d.is_active ? null : <span className={`${CHIP} text-muted-foreground`}>{a("closed")}</span>}
                           </span>
                         </div>
                         {options.mayManageDepartments ? (
                           <Disclosure key={since} title={a("editNamed", { name: d.name })}>
                             <div className="flex flex-col gap-4">
                               <DepartmentEditForm department={d} departmentTypes={options.departmentTypes} />
                               <StructureActiveForm kind="department" id={d.id} name={d.name} active={d.is_active} />
                             </div>
                           </Disclosure>
                         ) : null}
   ```

   e) immediately after the line
   ```text
                 )}
   ```
   insert
   ```text
                 {options.mayManageBranches ? (
                   <Disclosure key={since} title={a("editNamed", { name: b.name })}>
                     <div className="flex flex-col gap-4">
                       <BranchEditForm branch={b} />
                       <StructureActiveForm kind="branch" id={b.id} name={b.name} active={b.is_active} />
                     </div>
                   </Disclosure>
                 ) : null}
   ```

   The resulting file's Git blob is ed2db255a2674ba10f03fa18d283f4733c901912.

22. Check whether `apps/web/src/app/[locale]/app/admin/roles/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 223b5b8d37bfce54e6709a918a54f28c6721bedf, and otherwise stop and report. Otherwise make exactly this one edit (the roles and permissions screen), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is 223b5b8d37bfce54e6709a918a54f28c6721bedf.

23. Check whether `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` contains `import { AccountSecurityForm, EndForm, MemberEditForm, PermissionsForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";`; if so record Already Applied when its Git blob is f510e1a9d00e02e8fd5e3b19b991ed727db94393, and otherwise stop and report. Otherwise make exactly these 15 edits (the users screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { AccountSecurityForm, PermissionsForm, PlacementForm, RoleAssignForm, RoleRevokeForm } from "@/components/crm/admin-forms";
   ```
   with
   ```text
   import { AccountSecurityForm, EndForm, MemberEditForm, PermissionsForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
   ```

   b) replace the line
   ```text
   import { getStaff, requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { requireStaff } from "@/lib/dal";
   ```

   c) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   d) replace the line
   ```text
     const [data, viewer, a, s, crm, m, format] = await Promise.all([
   ```
   with
   ```text
     const [data, a, s, crm, m, format] = await Promise.all([
   ```

   e) replace the lines
   ```text
       getStaffDetail(id),
       getStaff(),
   ```
   with
   ```text
       getStaffDetail(id),
   ```

   f) replace the line
   ```text
     const { user, grants, placements, options, permissions } = data;
   ```
   with
   ```text
     const { user, grants, placements, options, permissions, isSelf, mayManageMember } = data;
   ```

   g) immediately after the lines
   ```text
             ]}
           />
   ```
   insert
   ```text
           {options.mayManageUsers && (isSelf || mayManageMember) ? (
             <Disclosure key={since} title={a("editMember")}>
               <MemberEditForm userId={user.id} fullName={user.fullName} phone={user.phone} />
             </Disclosure>
           ) : null}
           {options.mayManageUsers && !mayManageMember ? (
             <p data-testid="out-of-reach" className="text-sm text-muted-foreground">
               {a(isSelf ? "ownMembership" : "outOfReach")}
             </p>
           ) : null}
   ```

   h) replace the line
   ```text
                     {options.mayManageUsers && g.live ? <RoleRevokeForm userId={user.id} assignmentId={g.id} label={codeLabel(s, "role", g.role) ?? g.role} /> : null}
   ```
   with
   ```text
                     {g.mayEnd ? <EndForm of="role" userId={user.id} assignmentId={g.id} label={codeLabel(s, "role", g.role) ?? g.role} /> : null}
   ```

   i) replace the lines
   ```text
                     {g.mayEnd ? <EndForm of="role" userId={user.id} assignmentId={g.id} label={codeLabel(s, "role", g.role) ?? g.role} /> : null}
                   </li>
                 ))}
               </ul>
             </Surface>
           )}
           {options.mayManageUsers ? (
   ```
   with
   ```text
                     {g.mayEnd ? <EndForm of="role" userId={user.id} assignmentId={g.id} label={codeLabel(s, "role", g.role) ?? g.role} /> : null}
                   </li>
                 ))}
               </ul>
             </Surface>
           )}
           {mayManageMember && data.roles.length > 0 ? (
   ```

   j) replace the line
   ```text
               <RoleAssignForm key={since} userId={user.id} since={since} roles={data.roles} structure={data.structure} />
   ```
   with
   ```text
               <RoleAssignForm key={since} userId={user.id} since={since} roles={data.roles} structure={data.structure} wholeCompany={data.mayGrantWholeCompany} />
   ```

   k) replace the lines
   ```text
                 {placements.map((p) => (
                   <li key={p.id} data-testid="placement-row" data-open={p.open} className="flex flex-col gap-1 px-4 py-3">
                     <div className="flex flex-wrap items-center gap-2">
                       <span className="font-medium">
                         <bdi>{p.department ? a("scopeDepartment", { branch: p.branch, department: p.department }) : p.branch}</bdi>
                       </span>
                       {p.isPrimary ? <span className={`${CHIP} bg-mod/10 text-foreground`}>{a("primary")}</span> : null}
                       {p.transferType ? <span className={`${CHIP} text-muted-foreground`}>{codeLabel(crm, "transferType", p.transferType)}</span> : null}
                       {p.open ? null : <span className={`${CHIP} text-muted-foreground`}>{a("ended")}</span>}
                     </div>
                     <p className="text-xs text-muted-foreground">
                       {a("since")} <When value={p.startsAt} format={format} />
                       {p.endsAt ? (
                         <>
                           {" · "}
                           {a("until")} <When value={p.endsAt} format={format} />
                         </>
                       ) : null}
                     </p>
                   </li>
                 ))}
   ```
   with
   ```text
                 {placements.map((p) => {
                   const place = p.department ? a("scopeDepartment", { branch: p.branch, department: p.department }) : p.branch;
                   return (
                     <li key={p.id} data-testid="placement-row" data-open={p.open} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                       <div className="flex min-w-0 flex-col gap-1">
                         <div className="flex flex-wrap items-center gap-2">
                           <span className="font-medium">
                             <bdi>{place}</bdi>
                           </span>
                           {p.isPrimary ? <span className={`${CHIP} bg-mod/10 text-foreground`}>{a("primary")}</span> : null}
                           {p.transferType ? <span className={`${CHIP} text-muted-foreground`}>{codeLabel(crm, "transferType", p.transferType)}</span> : null}
                           {p.open ? null : <span className={`${CHIP} text-muted-foreground`}>{a("ended")}</span>}
                         </div>
                         <p className="text-xs text-muted-foreground">
                           {a("since")} <When value={p.startsAt} format={format} />
                           {p.endsAt ? (
                             <>
                               {" · "}
                               {a("until")} <When value={p.endsAt} format={format} />
                             </>
                           ) : null}
                         </p>
                       </div>
                       {p.mayEnd ? <EndForm of="placement" userId={user.id} assignmentId={p.id} label={place} /> : null}
                     </li>
                   );
                 })}
   ```

   l) replace the line
   ```text
           {options.mayManageUsers ? (
   ```
   with
   ```text
           {mayManageMember && data.structure.length > 0 ? (
   ```

   m) replace the line
   ```text
         {options.mayManageUsers && !user.invited && user.id !== viewer?.id ? (
   ```
   with
   ```text
         {data.maySecure ? (
   ```

   n) replace the line
   ```text
               <AccountSecurityForm userId={user.id} action={user.isActive ? "suspend" : "unsuspend"} />
   ```
   with
   ```text
               {data.maySuspend ? <AccountSecurityForm userId={user.id} action={user.isActive ? "suspend" : "unsuspend"} /> : null}
   ```

   o) replace the line
   ```text
             {user.id !== viewer?.id && permissions.some((p) => p.mayChange) ? (
   ```
   with
   ```text
             {permissions.some((p) => p.mayChange) ? (
   ```

   The resulting file's Git blob is f510e1a9d00e02e8fd5e3b19b991ed727db94393.

24. Check whether `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` contains `<Suspense fallback={<Busy className="h-80 surface" />}>`; if so record Already Applied when its Git blob is 147cf990481d311c5ce588b1ac3ba72161852e5e, and otherwise stop and report. Otherwise make exactly this one edit (the users screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-80 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-80 surface" />}>
   ```

   The resulting file's Git blob is 147cf990481d311c5ce588b1ac3ba72161852e5e.

25. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 23f94a813b297880c16a3856274ab8744e920c27, and otherwise stop and report. Otherwise make exactly these 3 edits (the bookings screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   b) replace the line
   ```text
       getBookingOptions(),
   ```
   with
   ```text
       getBookingOptions(locale),
   ```

   c) replace the line
   ```text
                       <ChevronDown aria-hidden className="ms-auto size-4 text-muted-foreground transition-transform group-open/service:rotate-180 motion-reduce:transition-none" />
   ```
   with
   ```text
                       <ChevronDown aria-hidden className="ms-auto size-4 text-muted-foreground transition-transform group-open/service:rotate-180" />
   ```

   The resulting file's Git blob is 23f94a813b297880c16a3856274ab8744e920c27.

26. Check whether `apps/web/src/app/[locale]/app/bookings/board/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 67213f58d63f9179f54fc30ef1348487b42e1a1b, and otherwise stop and report. Otherwise make exactly these 5 edits (the bookings board screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
               <Button asChild>
                 <Link href="/app/bookings/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
   ```
   with
   ```text
               <Allowed needs="CREATE_BOOKING">
                 <Button asChild>
                   <Link href="/app/bookings/new">
                     <Plus aria-hidden />
                     {t("new")}
                   </Link>
                 </Button>
               </Allowed>
   ```

   d) immediately after the line
   ```text
     await requireStaff(locale);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       Promise.all(BOOKING_STATUSES.map((status) => listBookings({ status, page: 1 }))),
   ```
   with
   ```text
       Promise.all(BOOKING_STATUSES.map((status) => listBookings({ status, page: 1, branch }))),
   ```

   The resulting file's Git blob is 67213f58d63f9179f54fc30ef1348487b42e1a1b.

27. Check whether `apps/web/src/app/[locale]/app/bookings/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 4b48112f15d4ff08d66aa5379cd25383d3fb525c, and otherwise stop and report. Otherwise make exactly these 2 edits (the bookings screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   b) replace the line
   ```text
     const [options, b, crm] = await Promise.all([getBookingOptions(), getTranslations({ locale, namespace: "Bookings" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, b, crm] = await Promise.all([getBookingOptions(locale), getTranslations({ locale, namespace: "Bookings" }), getTranslations({ locale, namespace: "Crm" })]);
   ```

   The resulting file's Git blob is 4b48112f15d4ff08d66aa5379cd25383d3fb525c.

28. Check whether `apps/web/src/app/[locale]/app/bookings/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 548eff02992440db8ed1533337df5812cc1db5d1, and otherwise stop and report. Otherwise make exactly these 5 edits (the bookings screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
               <Button asChild>
                 <Link href="/app/bookings/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
   ```
   with
   ```text
               <Allowed needs="CREATE_BOOKING">
                 <Button asChild>
                   <Link href="/app/bookings/new">
                     <Plus aria-hidden />
                     {t("new")}
                   </Link>
                 </Button>
               </Allowed>
   ```

   d) immediately after the line
   ```text
     const sort = sortOf("bookings", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       listBookings({ status, page, q: term, sort }),
   ```
   with
   ```text
       listBookings({ status, page, q: term, sort, branch }),
   ```

   The resulting file's Git blob is 548eff02992440db8ed1533337df5812cc1db5d1.

29. Check whether `apps/web/src/app/[locale]/app/calendar/page.tsx` contains `"flex min-w-0 flex-col gap-1 surface p-2 md:min-h-28",`; if so record Already Applied when its Git blob is d034a314430d5e761d603629045684fe111627ee, and otherwise stop and report. Otherwise make exactly these 2 edits (the calendar screen), each matched once, and change nothing else:

   a) replace the line
   ```text
                     "flex min-w-0 flex-col gap-1 rounded-xl border bg-background p-2 md:min-h-28",
   ```
   with
   ```text
                     "flex min-w-0 flex-col gap-1 surface p-2 md:min-h-28",
   ```

   b) replace the line
   ```text
                               <span className="min-w-0 flex-1 truncate">{e.title}</span>
   ```
   with
   ```text
                               <span dir="auto" className="min-w-0 flex-1 truncate text-align-parent">{e.title}</span>
   ```

   The resulting file's Git blob is d034a314430d5e761d603629045684fe111627ee.

30. Check whether `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is bf12ebe71dfd3a31a42c8e6b908198a4d112d3a0, and otherwise stop and report. Otherwise make exactly this one edit (the complaints screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is bf12ebe71dfd3a31a42c8e6b908198a4d112d3a0.

31. Check whether `apps/web/src/app/[locale]/app/complaints/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 5076b47250622f2b0420c16e390a2fcc1ae470db, and otherwise stop and report. Otherwise make exactly this one edit (the complaints screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is 5076b47250622f2b0420c16e390a2fcc1ae470db.

32. Check whether `apps/web/src/app/[locale]/app/complaints/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is c315e4ed6e225d3c817fb042d9a1e2c764884502, and otherwise stop and report. Otherwise make exactly these 5 edits (the complaints screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
             <Button asChild>
               <Link href="/app/complaints/new">
                 <Plus aria-hidden />
                 {t("new")}
               </Link>
             </Button>
   ```
   with
   ```text
             <Allowed needs="CREATE_COMPLAINT">
               <Button asChild>
                 <Link href="/app/complaints/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
             </Allowed>
   ```

   d) immediately after the line
   ```text
     const sort = sortOf("complaints", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       listComplaints({ status, page, q: term, sort }),
   ```
   with
   ```text
       listComplaints({ status, page, q: term, sort, branch }),
   ```

   The resulting file's Git blob is c315e4ed6e225d3c817fb042d9a1e2c764884502.

33. Check whether `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 9fc32bd97c1ff2d87b88ca3312cea3132796f831, and otherwise stop and report. Otherwise make exactly this one edit (the conversations screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is 9fc32bd97c1ff2d87b88ca3312cea3132796f831.

34. Check whether `apps/web/src/app/[locale]/app/conversations/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is b92881ec3bb3effc2078259f766b09e739671195, and otherwise stop and report. Otherwise make exactly this one edit (the conversations screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is b92881ec3bb3effc2078259f766b09e739671195.

35. Check whether `apps/web/src/app/[locale]/app/conversations/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 126008cdd5076b2860e168c825747c6c1b1bc33b, and otherwise stop and report. Otherwise make exactly these 5 edits (the conversations screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
             <Button asChild>
               <Link href="/app/conversations/new">
                 <Plus aria-hidden />
                 {t("new")}
               </Link>
             </Button>
   ```
   with
   ```text
             <Allowed needs="SEND_MESSAGE">
               <Button asChild>
                 <Link href="/app/conversations/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
             </Allowed>
   ```

   d) immediately after the line
   ```text
     const sort = sortOf("conversations", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       listConversations({ status, page, q: term, sort }),
   ```
   with
   ```text
       listConversations({ status, page, q: term, sort, branch }),
   ```

   The resulting file's Git blob is 126008cdd5076b2860e168c825747c6c1b1bc33b.

36. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `import { Disclosure } from "@/components/app/disclosure";`; if so record Already Applied when its Git blob is 61f22ab11d58b35213c15167546db41a41053a03, and otherwise stop and report. Otherwise make exactly these 12 edits (the customers screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense } from "react";
   ```
   insert
   ```text
   import { Disclosure } from "@/components/app/disclosure";
   ```

   b) replace the line
   ```text
   import { ConsentForm, ContactForm, MergeForm, NoteForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { ConsentForm, ContactForm, CustomerBranchForm, MergeForm, NoteForm, Tags } from "@/components/crm/write-forms";
   ```

   c) replace the line
   ```text
   import { findCustomerDuplicates, getCustomer360, getCustomerFormOptions, getMergeTarget } from "@/lib/crm";
   ```
   with
   ```text
   import { findCustomerDuplicates, getCustomer360, getCustomerFormOptions, getMergeTarget, listBranches } from "@/lib/crm";
   ```

   d) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   e) immediately after the line
   ```text
     const mayWrite = keys.has("CREATE_CUSTOMER");
   ```
   insert
   ```text
     const branches = keys.has("VIEW_ALL_BRANCHES") ? (await listBranches()).filter((b) => b.is_active) : [];
   ```

   f) replace the line
   ```text
     const { customer, contacts, consents, notes, leads, credit, timeline, actors } = data;
   ```
   with
   ```text
     const { customer, contacts, consents, notes, leads, credit, tags, timeline, actors } = data;
   ```

   g) immediately after the line
   ```text
               [t("marketingOptIn"), customer.marketing_opt_in ? t("yes") : t("no")],
   ```
   insert
   ```text
               [t("branch"), customer.branch?.name],
   ```

   h) immediately after the lines
   ```text
               [t("created"), <When key="created" value={customer.created_at} format={format} />],
             ]}
           />
   ```
   insert
   ```text
           {branches.some((b) => b.id !== customer.branch_id) ? (
             <Disclosure key={since} title={t("write.moveBranch")}>
               <CustomerBranchForm customerId={customer.id} branchId={customer.branch_id} branches={branches} />
             </Disclosure>
           ) : null}
         </Section>

         <Section id="tags" title={t("tags")}>
           <Tags key={since} on="customer" id={customer.id} tags={tags} codes={options.tags} mayChange={mayWrite} />
   ```

   i) replace the lines
   ```text
             <Empty>{t("noContacts")}</Empty>
           ) : (
             <ul className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <Empty>{t("noContacts")}</Empty>
           ) : (
             <ul className="flex flex-col surface">
   ```

   j) replace the line
   ```text
                 <li key={n.id} data-testid="note" className="flex flex-col gap-2 rounded-xl border bg-background shadow-xs p-4 text-sm">
   ```
   with
   ```text
                 <li key={n.id} data-testid="note" className="flex flex-col gap-2 surface p-4 text-sm">
   ```

   k) replace the line
   ```text
             <ul className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <ul className="flex flex-col surface">
   ```

   l) replace the line
   ```text
             <ul aria-label={t("merge.duplicates")} className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <ul aria-label={t("merge.duplicates")} className="flex flex-col surface">
   ```

   The resulting file's Git blob is 61f22ab11d58b35213c15167546db41a41053a03.

37. Check whether `apps/web/src/app/[locale]/app/customers/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is d816b51fcb232ae42245cbc72a96fcb662d56482, and otherwise stop and report. Otherwise make exactly this one edit (the customers screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is d816b51fcb232ae42245cbc72a96fcb662d56482.

38. Check whether `apps/web/src/app/[locale]/app/customers/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 512f5437999e584840626feeffd1588ac01298c3, and otherwise stop and report. Otherwise make exactly these 5 edits (the customers screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the line
   ```text
             <>
   ```
   with
   ```text
             <Allowed needs="CREATE_CUSTOMER">
   ```

   d) replace the line
   ```text
             </>
   ```
   with
   ```text
             </Allowed>
   ```

   e) replace the line
   ```text
     const [{ rows, total }, t, format] = await Promise.all([listCustomers({ q, page, sort }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const branch = (await getBranchView())?.id;
     const [{ rows, total }, t, format] = await Promise.all([listCustomers({ q, page, sort, branch }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```

   The resulting file's Git blob is 512f5437999e584840626feeffd1588ac01298c3.

39. Check whether `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is d86b1721dbeb6ce367e71aa29804355d8882b46b, and otherwise stop and report. Otherwise make exactly these 3 edits (the documents screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   b) replace the line
   ```text
               <span className={`${badge} bg-mod/10 text-mod`}>{codeLabel(crm, "documentType", doc.document_type_code)}</span>
   ```
   with
   ```text
               <span className={`${badge} bg-mod/10 text-foreground`}>{codeLabel(crm, "documentType", doc.document_type_code)}</span>
   ```

   c) replace the line
   ```text
                       {v.is_current ? <span className={`${badge} bg-mod/10 text-mod`}>{d("current")}</span> : null}
   ```
   with
   ```text
                       {v.is_current ? <span className={`${badge} bg-mod/10 text-foreground`}>{d("current")}</span> : null}
   ```

   The resulting file's Git blob is d86b1721dbeb6ce367e71aa29804355d8882b46b.

40. Check whether `apps/web/src/app/[locale]/app/documents/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is ede6c4f7a686b8cd5314053430dfbf246d6faa4f, and otherwise stop and report. Otherwise make exactly this one edit (the documents screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is ede6c4f7a686b8cd5314053430dfbf246d6faa4f.

41. Check whether `apps/web/src/app/[locale]/app/documents/page.tsx` contains `<span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "documentType", row.document_type_code)}</span>`; if so record Already Applied when its Git blob is 42615af5c14a23d4e77f963ce34efd6969e8b64c, and otherwise stop and report. Otherwise make exactly this one edit (the documents screen), each matched once, and change nothing else:

   a) replace the line
   ```text
                           <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-mod">{codeLabel(crm, "documentType", row.document_type_code)}</span>
   ```
   with
   ```text
                           <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "documentType", row.document_type_code)}</span>
   ```

   The resulting file's Git blob is 42615af5c14a23d4e77f963ce34efd6969e8b64c.

42. Check whether `apps/web/src/app/[locale]/app/import/page.tsx` contains `<Busy className="h-96 surface" />`; if so record Already Applied when its Git blob is 5fc64884385ec1001f37d27fe66accc46d4f4111, and otherwise stop and report. Otherwise make exactly these 5 edits (the CSV import screen), each matched once, and change nothing else:

   a) replace the line
   ```text
             <Busy className="h-96 rounded-lg border bg-background" />
   ```
   with
   ```text
             <Busy className="h-96 surface" />
   ```

   b) replace the line
   ```text
     const allowed = ENTITIES.filter((e) => (e === "customers" ? keys.has("CREATE_CUSTOMER") : e === "leads" ? lead.places.length > 0 : supplier.mayCreate));
   ```
   with
   ```text
     const allowed = ENTITIES.filter((e) => (e === "customers" ? keys.has("CREATE_CUSTOMER") : e === "leads" ? lead.mayCreate : supplier.mayCreate));
   ```

   c) immediately after the line
   ```text
     const spec = IMPORT_COLUMNS[entity];
   ```
   insert
   ```text
     // As on the supplier form: a credit limit is offered only to who may set one, in a company that has a currency.
     const columns = spec.columns.filter((column) => column !== "creditLimit" || (supplier.mayManageCredit && supplier.currency));
   ```

   d) replace the line
   ```text
               <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${csvTemplate(entity)}`)}`} download={`${entity}-template.csv`}>
   ```
   with
   ```text
               <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${csvTemplate(columns)}`)}`} download={`${entity}-template.csv`}>
   ```

   e) replace the line
   ```text
               {spec.columns.map((column) => (
   ```
   with
   ```text
               {columns.map((column) => (
   ```

   The resulting file's Git blob is 5fc64884385ec1001f37d27fe66accc46d4f4111.

43. Check whether `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 2eaad1b1eb28aa1273274260a37555542156014f, and otherwise stop and report. Otherwise make exactly these 3 edits (the invoices screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   b) replace the line
   ```text
         <InvoiceMoves key={status} invoiceId={invoice.id} from={status} mayInvoice={options.mayInvoice} mayVoid={options.mayVoid} />
   ```
   with
   ```text
         <InvoiceMoves key={status} invoiceId={invoice.id} from={status} mayInvoice={options.mayInvoice} mayVoid={options.mayVoid && payments.length === 0} />
         {options.mayVoid && payments.length > 0 && status !== "voided" ? (
           <p className="text-sm text-muted-foreground" data-testid="void-note" data-print="hide">
             {t("voidPaid")}
           </p>
         ) : null}
   ```

   c) replace the line
   ```text
             <ul className="divide-y rounded-xl border bg-background">
   ```
   with
   ```text
             <ul className="divide-y surface">
   ```

   The resulting file's Git blob is 2eaad1b1eb28aa1273274260a37555542156014f.

44. Check whether `apps/web/src/app/[locale]/app/invoices/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is e96d4b19495493d670e5850626a27ef7d4109c21, and otherwise stop and report. Otherwise make exactly this one edit (the invoices screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is e96d4b19495493d670e5850626a27ef7d4109c21.

45. Check whether `apps/web/src/app/[locale]/app/layout.tsx` contains `import { BranchSwitch } from "@/components/app/branch-switch";`; if so record Already Applied when its Git blob is 18d4124a89876d93d2e55dbfec050fc64ae262ac, and otherwise stop and report. Otherwise make exactly these 16 edits (the signed-in shell with the branch switch, the look controls and Help), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { signOut } from "@/app/actions/auth";
   ```
   insert
   ```text
   import { BranchSwitch } from "@/components/app/branch-switch";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchChoices, getBranchView } from "@/lib/branch-view";
   ```

   c) replace the line
   ```text
   import { getMemberships, getModules, getStaff, requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getMemberships, getModules, getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
   import { cn } from "cn";
   ```

   d) replace the lines
   ```text
    * sticky top bar with the company and staff name, the command menu (Ctrl K), the notifications bell, the language switch, the theme picker, Home and sign out. Every page
    * renders its own <main>.
   ```
   with
   ```text
    * sticky top bar with the company and staff name (and the branch shown, for those who see them all), the command menu (Ctrl K), Help, the notifications bell, the language
    * switch, the look picker, Home and sign out. On phones the brand tile is Home and the language shows its icon, which
    * leaves the name room. Every page renders its own <main>.
   ```

   e) replace the line
   ```text
           className="sr-only rounded-md bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-ring"
   ```
   with
   ```text
           className="sr-only rounded-md pop px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-ring"
   ```

   f) replace the lines
   ```text
         <SidebarInset className="min-w-0 bg-canvas">
           <header data-print="hide" className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur md:px-4">
   ```
   with
   ```text
         <SidebarInset className="min-w-0">
           <header data-slot="app-bar" data-print="hide" className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bar px-3 md:px-4">
   ```

   g) replace the lines
   ```text
             <Separator orientation="vertical" className="me-1 hidden h-5 md:block" />
             <span
               aria-hidden
               className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground md:hidden"
   ```
   with
   ```text
             <Separator orientation="vertical" className="me-1 hidden data-vertical:h-5 data-vertical:self-center md:block" />
             <Link
               href="/app"
               aria-label={shell("home")}
               data-testid="home-tile"
               className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 md:hidden"
   ```

   h) replace the lines
   ```text
               O
             </span>
   ```
   with
   ```text
               <span aria-hidden>O</span>
             </Link>
   ```

   i) replace the line
   ```text
               <LocaleSwitch />
   ```
   with
   ```text
               <LocaleSwitch className="max-md:[&_span]:sr-only" />
   ```

   j) replace the line
   ```text
                   <Button asChild variant="ghost" size="icon">
   ```
   with
   ```text
                   <Button asChild variant="ghost" size="icon" className="max-md:hidden">
   ```

   k) replace the line
   ```text
           <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-14 flex-col pb-16 outline-none md:pb-0">
   ```
   with
   ```text
           <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-20 flex-col pb-16 outline-none md:pb-0">
   ```

   l) replace the line
   ```text
     const [staff, memberships] = await Promise.all([getStaff(), getMemberships()]);
   ```
   with
   ```text
     const [staff, memberships, branches, shown] = await Promise.all([getStaff(), getMemberships(), getBranchChoices(), getBranchView()]);
   ```

   m) replace the line
   ```text
         <p className="truncate text-sm font-semibold" data-testid="tenant-name">
   ```
   with
   ```text
         <p dir="auto" className="truncate text-sm font-semibold text-align-parent" data-testid="tenant-name">
   ```

   n) replace the lines
   ```text
         {staff ? (
           <p className="truncate text-xs text-muted-foreground" data-testid="staff-name">
             {staff.full_name}
           </p>
         ) : null}
   ```
   with
   ```text
         <div className="flex min-w-0 items-center gap-2">
           {staff ? (
             <p
               dir="auto"
               className={cn("truncate text-xs text-muted-foreground text-align-parent", branches.length > 0 && "max-md:hidden")}
               data-testid="staff-name"
             >
               {staff.full_name}
             </p>
           ) : null}
           {branches.length > 0 ? <BranchSwitch branches={branches} current={shown?.id ?? ""} /> : null}
         </div>
   ```

   o) replace the line
   ```text
   /** The command menu with the user's modules; until they load, an inert button holds its place. */
   ```
   with
   ```text
   /** The command menu and Help with the user's modules; until they load, an inert button holds its place. */
   ```

   p) replace the lines
   ```text
     const modules = await getModules();
     return <CommandMenu modules={modules.map((m) => m.module)} />;
   ```
   with
   ```text
     const [modules, keys] = await Promise.all([getModules(), getPermissionKeys()]);
     return <CommandMenu modules={modules.map((m) => m.module)} keys={[...keys]} />;
   ```

   The resulting file's Git blob is 18d4124a89876d93d2e55dbfec050fc64ae262ac.

46. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm, Tags } from "@/components/crm/write-forms";`; if so record Already Applied when its Git blob is 4f1cbbecbc94fe22b2578661d4e24c42d18ebb2f, and otherwise stop and report. Otherwise make exactly these 10 edits (the leads screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm, Tags } from "@/components/crm/write-forms";
   ```

   b) replace the lines
   ```text

   /** One lead: its facts, its work (readiness, origin and the moves this user may make), the interactions logged on it and its timeline, all as RLS returns them. */
   ```
   with
   ```text

   ```

   c) immediately after the lines
   ```text
   const UNBOOKABLE_LEAD = new Set(["lost", "spam", "duplicate"]);

   ```
   insert
   ```text
   /**
    * One lead: its facts, its tags, its work (readiness, origin and the moves this user may make), the interactions logged
    * on it and its timeline, all as RLS returns them.
    */
   ```

   d) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   e) replace the line
   ```text
     const { lead, interactions, timeline, actors } = data;
   ```
   with
   ```text
     const { lead, interactions, timeline, actors, tags, tagCodes } = data;
     // The database takes tags and interactions from the lead's handler or a holder of ASSIGN_LEAD.
     const mayWork = controls.isHandler || controls.mayAssign;
   ```

   f) immediately after the lines
   ```text
           />
         </Section>

   ```
   insert
   ```text
         <Section id="tags" title={t("tags")}>
           <Tags key={idempotencyKey} on="lead" id={lead.id} tags={tags} codes={tagCodes} mayChange={mayWork} />
         </Section>

   ```

   g) replace the line
   ```text
           <InteractionForm key={idempotencyKey} idempotencyKey={idempotencyKey} leadId={lead.id} types={types} />
   ```
   with
   ```text
           {mayWork ? (
             <InteractionForm key={idempotencyKey} idempotencyKey={idempotencyKey} leadId={lead.id} types={types} />
           ) : (
             <p className="text-sm text-muted-foreground">{t("interactionsBy")}</p>
           )}
   ```

   h) replace the line
   ```text
             <ul className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <ul className="flex flex-col surface">
   ```

   i) replace the line
   ```text
               <ul aria-label={m("recorded")} className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
               <ul aria-label={m("recorded")} className="flex flex-col surface">
   ```

   j) replace the line
   ```text
         <ul aria-label={t("work.history")} className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
         <ul aria-label={t("work.history")} className="flex flex-col surface">
   ```

   The resulting file's Git blob is 4f1cbbecbc94fe22b2578661d4e24c42d18ebb2f.

47. Check whether `apps/web/src/app/[locale]/app/leads/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 4c205a7a286fe4fa121f6baccf490bd89d4fbfd1, and otherwise stop and report. Otherwise make exactly these 2 edits (the leads screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   b) replace the line
   ```text
         {options.places.length === 0 ? (
   ```
   with
   ```text
         {!options.mayCreate ? (
   ```

   The resulting file's Git blob is 4c205a7a286fe4fa121f6baccf490bd89d4fbfd1.

48. Check whether `apps/web/src/app/[locale]/app/leads/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 9e51b2a1197d5f2a3b887cda725d13e0fa7f0ea9, and otherwise stop and report. Otherwise make exactly these 6 edits (the leads screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the line
   ```text
             <>
   ```
   with
   ```text
             <Allowed needs="CREATE_LEAD">
   ```

   d) replace the line
   ```text
             </>
   ```
   with
   ```text
             </Allowed>
   ```

   e) immediately after the line
   ```text
     const sort = sortOf("leads", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   f) replace the line
   ```text
       listLeads({ status, priority, page, q, sort }),
   ```
   with
   ```text
       listLeads({ status, priority, page, q, sort, branch }),
   ```

   The resulting file's Git blob is 9e51b2a1197d5f2a3b887cda725d13e0fa7f0ea9.

49. Check whether `apps/web/src/app/[locale]/app/marketing/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is c6d285c2af489eac71811219a62181fb3d34c58b, and otherwise stop and report. Otherwise make exactly these 5 edits (the marketing screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Disclosure } from "@/components/app/disclosure";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) replace the lines
   ```text
             <Button asChild variant="outline">
               <Link href="/app/leads/new?source=call">
                 <PhoneIncoming aria-hidden />
                 {t("logCall")}
               </Link>
             </Button>
   ```
   with
   ```text
             <Allowed needs="CREATE_LEAD">
               <Button asChild variant="outline">
                 <Link href="/app/leads/new?source=call">
                   <PhoneIncoming aria-hidden />
                   {t("logCall")}
                 </Link>
               </Button>
             </Allowed>
   ```

   c) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   d) replace the line
   ```text
             <ul aria-label={t("campaigns")} className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <ul aria-label={t("campaigns")} className="flex flex-col surface">
   ```

   e) replace the line
   ```text
             <ul aria-label={t("conversions")} className="flex flex-col rounded-xl border bg-background shadow-xs">
   ```
   with
   ```text
             <ul aria-label={t("conversions")} className="flex flex-col surface">
   ```

   The resulting file's Git blob is c6d285c2af489eac71811219a62181fb3d34c58b.

50. Check whether `apps/web/src/app/[locale]/app/my-sales/page.tsx` contains `import { Banknote, Coins, HandCoins, ReceiptText, UserRound } from "lucide-react";`; if so record Already Applied when its Git blob is d6cfb125392a958caa5eb05d99fdc47d7539d590, and otherwise stop and report. Otherwise make exactly these 9 edits (the My sales screen), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { Banknote, ChevronLeft, ChevronRight, Download, HandCoins, Coins, ReceiptText, Search, UserRound } from "lucide-react";
   import Form from "next/form";
   ```
   with
   ```text
   import { Banknote, Coins, HandCoins, ReceiptText, UserRound } from "lucide-react";
   ```

   b) replace the lines
   ```text
   import { Page, PageHeader, Surface } from "@/components/app/page";
   import { PrintButton } from "@/components/app/print-button";
   ```
   with
   ```text
   import { Page, PageHeader, Surface } from "@/components/app/page";
   ```

   c) replace the line
   ```text
   import { Button, buttonVariants } from "@/components/ui/button";
   ```
   with
   ```text
   import { SalesPeriod } from "@/components/crm/sales-period";
   ```

   d) replace the lines
   ```text
   import { Input } from "@/components/ui/input";
   import { Label } from "@/components/ui/label";
   import { getPathname, Link } from "@/i18n/navigation";
   ```
   with
   ```text
   import { Link } from "@/i18n/navigation";
   ```

   e) replace the line
   ```text
   import { MAX_PERIOD_DAYS, salesPeriod } from "@/lib/crm-params";
   ```
   with
   ```text
   import { salesPeriod } from "@/lib/crm-params";
   ```

   f) replace the lines
   ```text
   import { salesTotals } from "@/lib/sales";
   import { cn } from "cn";

   const PATH = "/app/my-sales";
   const UTC = { timeZone: "UTC" } as const;
   ```
   with
   ```text
   import { salesTotals } from "@/lib/sales";
   ```

   g) replace the lines
   ```text
     const totals = salesTotals(rows, currency ?? "");
     const day = (text: string) => format.dateTime(new Date(`${text}T00:00:00Z`), { dateStyle: "medium", ...UTC });
     const heading = period.month
       ? format.dateTime(new Date(`${period.month}-01T00:00:00Z`), { month: "long", year: "numeric", ...UTC })
       : t("range", { from: day(period.firstDate), to: day(period.lastDate) });
     const range = new URLSearchParams({ from: period.firstDate, to: period.lastDate }).toString();
     const nav = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));
   ```
   with
   ```text
     const totals = salesTotals(rows, currency ?? "");
   ```

   h) replace the lines
   ```text
         <nav aria-label={t("periods")} data-print="hide" className="flex flex-wrap items-center gap-2">
           {period.prev ? (
             <Link href={`${PATH}?month=${period.prev}`} aria-label={t("prev")} className={nav}>
               <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
             </Link>
           ) : null}
           {period.next ? (
             <Link href={`${PATH}?month=${period.next}`} aria-label={t("next")} className={nav}>
               <ChevronRight aria-hidden className="rtl:-scale-x-100" />
             </Link>
           ) : null}
           <Link href={PATH} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
             {t("thisMonth")}
           </Link>
           <div className="ms-auto flex flex-wrap gap-2">
             <a href={`/${locale}${PATH}/export?${range}`} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
               <Download aria-hidden />
               {t("export")}
             </a>
             <PrintButton label={t("print")} />
           </div>
         </nav>
         <Form
           action={getPathname({ href: PATH, locale })}
           aria-label={t("custom")}
           data-print="hide"
           className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs sm:flex-row sm:items-end"
         >
           <div className="flex flex-1 flex-col gap-1.5">
             <Label htmlFor="from">{t("from")}</Label>
             <Input id="from" name="from" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.firstDate} />
           </div>
           <div className="flex flex-1 flex-col gap-1.5">
             <Label htmlFor="to">{t("to")}</Label>
             <Input id="to" name="to" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.lastDate} />
           </div>
           <Button type="submit">
             <Search aria-hidden />
             {t("show")}
           </Button>
         </Form>
         {period.refused ? (
           <p role="alert" data-testid="period-refused" className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
             {t("refused", { days: MAX_PERIOD_DAYS })}
           </p>
         ) : null}
         <h2 className="text-lg font-semibold" data-testid="sales-period">
           {heading}
         </h2>
   ```
   with
   ```text
         <SalesPeriod locale={locale} path="/app/my-sales" period={period} />
   ```

   i) replace the line
   ```text
                         {row.booking_title ? <span className="min-w-0 truncate text-sm text-muted-foreground">{row.booking_title}</span> : null}
   ```
   with
   ```text
                         {row.booking_title ? <span dir="auto" className="min-w-0 truncate text-sm text-muted-foreground">{row.booking_title}</span> : null}
   ```

   The resulting file's Git blob is d6cfb125392a958caa5eb05d99fdc47d7539d590.

51. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `import { getBranchView } from "@/lib/branch-view";`; if so record Already Applied when its Git blob is ff749618482e79732cb5155f3cd4ea948d5a4e32, and otherwise stop and report. Otherwise make exactly these 3 edits (the workspace screen narrowed to the chosen branch), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   b) replace the line
   ```text
     const [kpis, bookings] = await Promise.all([has("CRM") ? getWorkspaceKpis() : null, has("Booking") ? getBookingCharts() : null]);
   ```
   with
   ```text
     const branch = (await getBranchView())?.id;
     const [kpis, bookings] = await Promise.all([has("CRM") ? getWorkspaceKpis(branch) : null, has("Booking") ? getBookingCharts(branch) : null]);
   ```

   c) replace the line
   ```text
                 <li key={m.membership_id} className="flex justify-between rounded-xl border bg-background px-4 py-3 text-sm shadow-xs">
   ```
   with
   ```text
                 <li key={m.membership_id} className="flex justify-between surface px-4 py-3 text-sm">
   ```

   The resulting file's Git blob is ff749618482e79732cb5155f3cd4ea948d5a4e32.

52. Check whether `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 0cd6fff01f93abbd50b5e0c9e04a137eb7c115b3, and otherwise stop and report. Otherwise make exactly this one edit (the quotations screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is 0cd6fff01f93abbd50b5e0c9e04a137eb7c115b3.

53. Check whether `apps/web/src/app/[locale]/app/quotations/board/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is fe275bca94108b8247c7fe476e70036e0b341c80, and otherwise stop and report. Otherwise make exactly these 5 edits (the quotations board screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
               <Button asChild>
                 <Link href="/app/quotations/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
   ```
   with
   ```text
               <Allowed needs="CREATE_QUOTATION">
                 <Button asChild>
                   <Link href="/app/quotations/new">
                     <Plus aria-hidden />
                     {t("new")}
                   </Link>
                 </Button>
               </Allowed>
   ```

   d) immediately after the line
   ```text
     await requireStaff(locale);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       Promise.all(QUOTATION_STATUSES.map((status) => listQuotations({ status, page: 1 }))),
   ```
   with
   ```text
       Promise.all(QUOTATION_STATUSES.map((status) => listQuotations({ status, page: 1, branch }))),
   ```

   The resulting file's Git blob is fe275bca94108b8247c7fe476e70036e0b341c80.

54. Check whether `apps/web/src/app/[locale]/app/quotations/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 43ea2ce93b545b46eaf6cb4e6fdc375ceba7868a, and otherwise stop and report. Otherwise make exactly this one edit (the quotations screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is 43ea2ce93b545b46eaf6cb4e6fdc375ceba7868a.

55. Check whether `apps/web/src/app/[locale]/app/quotations/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is db3a097391a6044ec0f57a9669d22e99a7359798, and otherwise stop and report. Otherwise make exactly these 5 edits (the quotations screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
               <Button asChild>
                 <Link href="/app/quotations/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
   ```
   with
   ```text
               <Allowed needs="CREATE_QUOTATION">
                 <Button asChild>
                   <Link href="/app/quotations/new">
                     <Plus aria-hidden />
                     {t("new")}
                   </Link>
                 </Button>
               </Allowed>
   ```

   d) immediately after the line
   ```text
     const sort = sortOf("quotations", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       listQuotations({ status, page, q: term, sort }),
   ```
   with
   ```text
       listQuotations({ status, page, q: term, sort, branch }),
   ```

   The resulting file's Git blob is db3a097391a6044ec0f57a9669d22e99a7359798.

56. Check whether `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 7723732b24d115af0ab9c5991405475f5f8e2ce7, and otherwise stop and report. Otherwise make exactly this one edit (the refunds screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is 7723732b24d115af0ab9c5991405475f5f8e2ce7.

57. Check whether `apps/web/src/app/[locale]/app/refunds/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 3a6ca5db8ff169ce7f2a228d9da3c2fd9971b35f, and otherwise stop and report. Otherwise make exactly this one edit (the refunds screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is 3a6ca5db8ff169ce7f2a228d9da3c2fd9971b35f.

58. Check whether `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 14d3ab56164208f740916de29cec1e57cb44297f, and otherwise stop and report. Otherwise make exactly this one edit (the service requests screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   The resulting file's Git blob is 14d3ab56164208f740916de29cec1e57cb44297f.

59. Check whether `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 2c096007d0a67f5e77109cd71701585ea6dc7851, and otherwise stop and report. Otherwise make exactly this one edit (the service requests screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is 2c096007d0a67f5e77109cd71701585ea6dc7851.

60. Check whether `apps/web/src/app/[locale]/app/service-requests/page.tsx` contains `import { Allowed } from "@/components/app/allowed";`; if so record Already Applied when its Git blob is 2d6360a4a2d6d14b80d8f75ed8927a3df9cf6db4, and otherwise stop and report. Otherwise make exactly these 5 edits (the service requests screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Suspense, use } from "react";
   ```
   insert
   ```text
   import { Allowed } from "@/components/app/allowed";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   c) replace the lines
   ```text
             <Button asChild>
               <Link href="/app/service-requests/new">
                 <Plus aria-hidden />
                 {t("new")}
               </Link>
             </Button>
   ```
   with
   ```text
             <Allowed needs="CREATE_SERVICE_REQUEST">
               <Button asChild>
                 <Link href="/app/service-requests/new">
                   <Plus aria-hidden />
                   {t("new")}
                 </Link>
               </Button>
             </Allowed>
   ```

   d) immediately after the line
   ```text
     const sort = sortOf("service_requests", query.sort);
   ```
   insert
   ```text
     const branch = (await getBranchView())?.id;
   ```

   e) replace the line
   ```text
       listServiceRequests({ status, page, q: term, sort }),
   ```
   with
   ```text
       listServiceRequests({ status, page, q: term, sort, branch }),
   ```

   The resulting file's Git blob is 2d6360a4a2d6d14b80d8f75ed8927a3df9cf6db4.

61. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `* The user's own settings: profile (read-only; an administrator changes it), language, appearance (theme and lighting),`; if so record Already Applied when its Git blob is 0ac06d148f5d9a4b8a66270a61122661094f34fd, and otherwise stop and report. Otherwise make exactly this one edit (the account settings screen), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * The user's own settings: profile (read-only; an administrator changes it), language, appearance (light, dark or the
    * device's choice), two-step verification and signing out everywhere.
   ```
   with
   ```text
    * The user's own settings: profile (read-only; an administrator changes it), language, appearance (theme and lighting),
    * two-step verification and signing out everywhere.
   ```

   The resulting file's Git blob is 0ac06d148f5d9a4b8a66270a61122661094f34fd.

62. Check whether `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is c71ecb981be4e4835a73b92145ab5d124209ed27, and otherwise stop and report. Otherwise make exactly this one edit (the supplier payments screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is c71ecb981be4e4835a73b92145ab5d124209ed27.

63. Check whether `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` contains `<Suspense fallback={<Busy className="h-64 surface" />}>`; if so record Already Applied when its Git blob is 26e283d5d2b711471bf2ceb8b4848f2a25ac1a47, and otherwise stop and report. Otherwise make exactly these 2 edits (the suppliers screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-64 surface" />}>
   ```

   b) replace the line
   ```text
                 <p className="rounded-xl border bg-background p-5 text-sm text-muted-foreground shadow-xs">{s("noCredit")}</p>
   ```
   with
   ```text
                 <p className="surface p-5 text-sm text-muted-foreground">{s("noCredit")}</p>
   ```

   The resulting file's Git blob is 26e283d5d2b711471bf2ceb8b4848f2a25ac1a47.

64. Check whether `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` contains `<Suspense fallback={<Busy className="h-96 surface" />}>`; if so record Already Applied when its Git blob is 7187e8c8bbbc94f8321d11f88928acd847065a74, and otherwise stop and report. Otherwise make exactly this one edit (the suppliers screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
         <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
   ```
   with
   ```text
         <Suspense fallback={<Busy className="h-96 surface" />}>
   ```

   The resulting file's Git blob is 7187e8c8bbbc94f8321d11f88928acd847065a74.

65. Check whether `apps/web/src/app/[locale]/app/tasks/page.tsx` contains `import { getBranchView } from "@/lib/branch-view";`; if so record Already Applied when its Git blob is 87b862c1b72e84e31d87385321411e92ddee0e95, and otherwise stop and report. Otherwise make exactly these 2 edits (the tasks screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```

   b) replace the line
   ```text
     const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view }), getTaskOptions(), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const branch = (await getBranchView())?.id;
     const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view, branch }), getTaskOptions(), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```

   The resulting file's Git blob is 87b862c1b72e84e31d87385321411e92ddee0e95.

66. Check whether `apps/web/src/app/[locale]/layout.tsx` contains `import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Inter, Noto_Sans_Arabic, Roboto_Flex } from "next/font/google";`; if so record Already Applied when its Git blob is 2c6ce4a15004804c56533d86d1e1218d0cc3411b, and otherwise stop and report. Otherwise make exactly these 4 edits (the document frame, where Arabic falls to its own font), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Inter, Noto_Sans_Arabic } from "next/font/google";
   ```
   with
   ```text
   import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Inter, Noto_Sans_Arabic, Roboto_Flex } from "next/font/google";
   ```

   b) replace the line
   ```text
   const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
   ```
   with
   ```text
   // No automatic fallback for Inter: it is Arial, which has Arabic letters of its own and would draw them before Noto can.
   const inter = Inter({ subsets: ["latin"], variable: "--font-inter", fallback: [] });
   ```

   c) immediately after the line
   ```text
   const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });
   ```
   insert
   ```text
   // The Material and Graphite themes' own open fonts; not preloaded, so the default theme downloads none of them.
   const material = Roboto_Flex({ subsets: ["latin"], variable: "--font-material", preload: false, fallback: [] });
   const graphite = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-graphite", preload: false, fallback: [] });
   const graphiteArabic = IBM_Plex_Sans_Arabic({
     subsets: ["arabic"],
     weight: ["400", "500", "600", "700"],
     variable: "--font-graphite-arabic",
     preload: false,
   });
   ```

   d) replace the line
   ```text
       <html lang={locale} dir={dir} className={`${inter.variable} ${arabic.variable}`} suppressHydrationWarning>
   ```
   with
   ```text
       <html lang={locale} dir={dir} className={`${inter.variable} ${arabic.variable} ${material.variable} ${graphite.variable} ${graphiteArabic.variable}`} suppressHydrationWarning>
   ```

   The resulting file's Git blob is 2c6ce4a15004804c56533d86d1e1218d0cc3411b.

67. Check whether `apps/web/src/app/actions/admin.ts` contains `export async function updateMember(_prev: WriteState, formData: FormData): Promise<WriteState> {`; if so record Already Applied when its Git blob is 9bbf7badced7ef09d98a08953a23253a416959eb, and otherwise stop and report. Otherwise make exactly these 6 edits (the company admin writes: edit a member, end a placement, edit or close a branch or department), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseBranchAssignForm,
   ```
   insert
   ```text
     parseBranchEditForm,
   ```

   b) immediately after the line
   ```text
     parseBranchForm,
   ```
   insert
   ```text
     parseDepartmentEditForm,
   ```

   c) immediately after the line
   ```text
     parseDepartmentForm,
   ```
   insert
   ```text
     parseMemberEditForm,
   ```

   d) immediately after the line
   ```text
     parseRoleRevokeForm,
   ```
   insert
   ```text
     parseStructureActiveForm,
   ```

   e) immediately after the lines
   ```text
     return page(`/app/admin/users/${data}`, formData);
   }

   ```
   insert
   ```text
   /** A member's name and phone (update_tenant_user); the sign-in email is fixed, since it is who they sign in as. */
   export async function updateMember(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["fullName", "phone"]);
     const parsed = parseMemberEditForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { userId, fullName, phone } = parsed.value;
     const { error } = await supabase.rpc("update_tenant_user", { p_user_id: userId, p_full_name: fullName, p_phone: phone });
     if (error) return { error: writeError(error), values };
     return page(`/app/admin/users/${userId}`, formData);
   }

   ```

   f) immediately after the lines
   ```text
     return { done: action as SecurityAction };
   }
   ```
   insert
   ```text

   /** Ending one placement (end_user_branch); it stays on record with its end date. Ending an ended one changes nothing. */
   export async function endPlacement(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseRoleRevokeForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { error } = await supabase.rpc("end_user_branch", { p_assignment_id: parsed.value.assignmentId });
     if (error) return { error: writeError(error), values: {} };
     return page(`/app/admin/users/${parsed.value.userId}`, formData);
   }

   /** A branch's name, phone and address (update_branch). The short name stays: links and reports already carry it. */
   export async function updateBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["branchName", "phone", "address"]);
     const parsed = parseBranchEditForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { branchId, name, phone, address } = parsed.value;
     // The database keeps the old value for a blank one, which is how the type (not shown here) is left as it is.
     const { error } = await supabase.rpc("update_branch", { p_branch_id: branchId, p_name: name, p_branch_type: "", p_primary_phone: phone, p_address: address });
     if (error) return { error: writeError(error), values };
     return page("/app/admin/branches", formData);
   }

   /** A department's name and type (update_department). */
   export async function updateDepartment(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["departmentName", "departmentType"]);
     const parsed = parseDepartmentEditForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { departmentId, name, typeCode } = parsed.value;
     const { error } = await supabase.rpc("update_department", { p_department_id: departmentId, p_name: name, p_department_type_code: typeCode });
     if (error) return { error: writeError(error), values };
     return page("/app/admin/branches", formData);
   }

   /** Closing or reopening a branch or department (set_branch_active, set_department_active); nothing on record is lost. */
   export async function setStructureActive(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseStructureActiveForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { kind, id, active } = parsed.value;
     const { error } =
       kind === "branch"
         ? await supabase.rpc("set_branch_active", { p_branch_id: id, p_is_active: active })
         : await supabase.rpc("set_department_active", { p_department_id: id, p_is_active: active });
     if (error) return { error: writeError(error), values: {} };
     return page("/app/admin/branches", formData);
   }
   ```

   The resulting file's Git blob is 9bbf7badced7ef09d98a08953a23253a416959eb.

68. Check whether `apps/web/src/app/actions/auth.ts` contains `import { cookies } from "next/headers";`; if so record Already Applied when its Git blob is ca8cd52770c376778b15d41f5cab605c41b1a762, and otherwise stop and report. Otherwise make exactly these 3 edits (the sign-in actions, which clear the branch view at a new sign-in), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   "use server";

   ```
   insert
   ```text
   import { cookies } from "next/headers";
   ```

   b) immediately after the line
   ```text
   import { localeOf } from "@/i18n/routing";
   ```
   insert
   ```text
   import { BRANCH_VIEW_COOKIE } from "@/lib/branch-view";
   ```

   c) immediately after the line
   ```text
     if (error) return { error: "invalid" };
   ```
   insert
   ```text
     // A branch chosen by whoever used this browser before is never carried into a new sign-in.
     (await cookies()).delete(BRANCH_VIEW_COOKIE);
   ```

   The resulting file's Git blob is ca8cd52770c376778b15d41f5cab605c41b1a762.

69. Check whether `apps/web/src/app/actions/crm.ts` contains `export async function moveCustomerBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {`; if so record Already Applied when its Git blob is 18aebfe362d596ff6e36c8a1732b094498ecbeaa, and otherwise stop and report. Otherwise make exactly these 6 edits (the CRM writes, with customer and lead tags and the move of a customer to another branch), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseConvertForm,
   ```
   insert
   ```text
     parseCustomerBranchForm,
   ```

   b) immediately after the line
   ```text
     parseSupplierForm,
   ```
   insert
   ```text
     parseTagForm,
   ```

   c) immediately after the lines
   ```text
     if (error && !(error.code === "23505" && error.message.includes("already recorded for the customer"))) return { error: writeError(error), values };
     return customerPage(input.customerId, formData);
   }

   ```
   insert
   ```text
   /** The branch a customer belongs to (reassign_customer_branch, VIEW_ALL_BRANCHES); it decides which branch staff see them. */
   export async function moveCustomerBranch(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["branchId"]);
     const parsed = parseCustomerBranchForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { customerId, branchId } = parsed.value;
     const { error } = await supabase.rpc("reassign_customer_branch", { p_customer_id: customerId, p_branch_id: branchId });
     if (error) return { error: writeError(error), values };
     return customerPage(customerId, formData);
   }

   /** One tag on or off a customer (CREATE_CUSTOMER) or a lead (its handler, or ASSIGN_LEAD). */
   export async function setTag(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseTagForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { on, id, tagCode, add } = parsed.value;
     const { error } =
       on === "customer"
         ? await supabase.rpc(add ? "add_customer_tag" : "remove_customer_tag", { p_customer_id: id, p_tag_code: tagCode })
         : await supabase.rpc(add ? "add_lead_tag" : "remove_lead_tag", { p_lead_id: id, p_tag_code: tagCode });
     if (error) return { error: writeError(error), values: {} };
     return redirect({ href: on === "customer" ? `/app/customers/${id}` : `/app/leads/${id}`, locale: localeOf(formData) });
   }

   ```

   d) replace the line
   ```text
     if (input.value !== null && !currency) return { error: "invalid", values };
   ```
   with
   ```text
     if (input.value !== null && !currency) return { error: "noCurrency", values };
   ```

   e) replace the line
   ```text
     if (!currency) return { error: "invalid", values };
   ```
   with
   ```text
     if (!currency) return { error: "noCurrency", values };
   ```

   f) replace the line
   ```text
     if (input.creditLimit !== null && !currency) return { error: "invalid", values };
   ```
   with
   ```text
     if (input.creditLimit !== null && !currency) return { error: "noCurrency", values };
   ```

   The resulting file's Git blob is 18aebfe362d596ff6e36c8a1732b094498ecbeaa.

70. Check whether `apps/web/src/app/actions/finance.ts` contains `if (!currency) return { error: "noCurrency", values };`; if so record Already Applied when its Git blob is 0713e1b4a12b89ef60676f83b56b0c20d0f16bd2, and otherwise stop and report. Otherwise make exactly these 3 edits (the finance writes through their own database functions), each matched once, and change nothing else:

   a) replace the lines
   ```text
     if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId }))) return { error: "invalid", values };
     const currency = await getTenantCurrency();
     if (!currency) return { error: "failed", values };
   ```
   with
   ```text
     if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId }))) return { error: "invalid", values };
     const currency = await getTenantCurrency();
     if (!currency) return { error: "noCurrency", values };
   ```

   b) replace the lines
   ```text
     if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId, paymentId: input.originalPaymentId }))) return { error: "invalid", values };
     const currency = await getTenantCurrency();
     if (!currency) return { error: "failed", values };
   ```
   with
   ```text
     if (!(await financeLinksFit({ customerId: input.customerId, bookingId: input.bookingId, paymentId: input.originalPaymentId }))) return { error: "invalid", values };
     const currency = await getTenantCurrency();
     if (!currency) return { error: "noCurrency", values };
   ```

   c) replace the line
   ```text
     if (!currency) return { error: "failed", values };
   ```
   with
   ```text
     if (!currency) return { error: "noCurrency", values };
   ```

   The resulting file's Git blob is 0713e1b4a12b89ef60676f83b56b0c20d0f16bd2.

71. Check whether `apps/web/src/app/actions/import.ts` contains `export type ImportStatus = "saved" | "duplicate" | "repeat" | "invalid" | "noCurrency" | "denied" | "conflict" | "failed";`; if so record Already Applied when its Git blob is b5129bf54a1cf83a88001c92c22fda13a46aafb2, and otherwise stop and report. Otherwise make exactly these 2 edits (the CSV import that writes each row through its entity's own database function), each matched once, and change nothing else:

   a) replace the line
   ```text
   export type ImportStatus = "saved" | "duplicate" | "repeat" | "invalid" | "denied" | "conflict" | "failed";
   ```
   with
   ```text
   export type ImportStatus = "saved" | "duplicate" | "repeat" | "invalid" | "noCurrency" | "denied" | "conflict" | "failed";
   ```

   b) replace the line
   ```text
     if (input.creditLimit !== null && !code) return { status: "invalid" };
   ```
   with
   ```text
     if (input.creditLimit !== null && !code) return { status: "noCurrency" };
   ```

   The resulting file's Git blob is b5129bf54a1cf83a88001c92c22fda13a46aafb2.

72. Check whether `apps/web/src/app/globals.css` contains `* Two independent choices on <html> (components/app/themes.ts): the lighting is a class (light, dark, dim, contrast) and`; if so record Already Applied when its Git blob is 330f41962495cf2ed503e9d20706161f90af8915, and otherwise stop and report. Otherwise make exactly these 25 edits (the theme and lighting tokens, the shared surface and motion that stops on reduced motion), each matched once, and change nothing else:

   a) replace the lines
   ```text
   /* "dim" is a softer dark: the dark utilities apply to it too (theme-toggle, themes.ts). */
   @custom-variant dark (&:is(.dark *, .dim *));
   ```
   with
   ```text
   /*
    * Two independent choices on <html> (components/app/themes.ts): the lighting is a class (light, dark, dim, contrast) and
    * the theme is data-theme (glass, material, graphite; none is Fluent). "dim" is a softer dark, so the dark utilities apply to it too.
    * Each theme is its own design language: font, corners, surfaces, depth, button shape, motion and row height (the
    * fingerprint e2e/themes.spec.ts checks); no two share more than three of the seven.
    */
   @custom-variant dark {
     @media screen {
       &:is(.dark *, .dim *) {
         @slot;
       }
     }
   }

   /*
    * One-line text whose direction is its own (dir="auto") but which lines up with the page around it. Chromium and Safari
    * know the keyword only with the prefix, Firefox only without it; each skips the line it does not know.
    */
   @utility text-align-parent {
     text-align: -webkit-match-parent;
     text-align: match-parent;
   }
   ```

   b) replace the line
   ```text
     /* The page behind the surfaces, and the current module's accent (data-accent on <main>). */
   ```
   with
   ```text
     /* The page behind the surfaces, a card on it, a form field, and the current module's accent (data-accent). */
   ```

   c) immediately after the line
   ```text
     --color-canvas: var(--canvas);
   ```
   insert
   ```text
     --color-surface: var(--surface);
     --color-field: var(--field);
   ```

   d) replace the lines
   ```text
     --font-sans: var(--font-inter), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
     --font-mono: var(--font-geist-mono);
     --font-heading: var(--font-inter), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
     --color-sidebar-ring: var(--sidebar-ring);
     --color-sidebar-border: var(--sidebar-border);
     --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
     --color-sidebar-accent: var(--sidebar-accent);
     --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
     --color-sidebar-primary: var(--sidebar-primary);
   ```
   with
   ```text
     --font-sans: var(--font-ui);
     --font-mono: ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace;
     --color-sidebar-ring: var(--ring);
     --color-sidebar-border: var(--border);
     --color-sidebar-accent-foreground: var(--accent-foreground);
     --color-sidebar-accent: var(--accent);
   ```

   e) replace the lines
   ```text
     --color-secondary-foreground: var(--secondary-foreground);
     --color-secondary: var(--secondary);
   ```
   with
   ```text
     --color-secondary-foreground: var(--foreground);
     --color-secondary: var(--muted);
   ```

   f) replace the line
   ```text
     --color-popover-foreground: var(--popover-foreground);
   ```
   with
   ```text
     --color-popover-foreground: var(--foreground);
   ```

   g) replace the lines
   ```text
     --color-card-foreground: var(--card-foreground);
     --color-card: var(--card);
   ```
   with
   ```text
     --color-card-foreground: var(--foreground);
     --color-card: var(--surface);
   ```

   h) immediately after the line
   ```text
     --radius-4xl: calc(var(--radius) * 2.6);
   ```
   insert
   ```text
     --ease-soft: var(--ease-ui);
     --ease-spring: linear(0, 0.36 12%, 0.78 26%, 1.01 42%, 1.035 54%, 1.01 72%, 1);
   ```

   i) immediately after the lines
   ```text
     --ease-spring: linear(0, 0.36 12%, 0.78 26%, 1.01 42%, 1.035 54%, 1.01 72%, 1);
   }

   ```
   insert
   ```text
   /*
    * Lighting. Every neutral takes its hue from --hue and its colourfulness from --tint, and everything in the brand colour
    * comes from --brand-l, -c and -h, so a theme restyles the whole app by setting those few values. FE-SPEC section 3:
    * slate neutrals with a blue brand; every text pair meets WCAG AA (axe, e2e/themes.spec.ts).
    */
   ```

   j) replace the line
   ```text
     /* Native controls and scrollbars follow the theme (Web Interface Guidelines, dark mode). */
   ```
   with
   ```text
     /* Native controls and scrollbars follow the lighting (Web Interface Guidelines, dark mode). */
   ```

   k) replace the lines
   ```text
     /* FE-SPEC section 3: Tailwind slate neutrals with a blue-700 brand; every pair meets WCAG AA (axe). */
     --background: oklch(1 0 0);
     --canvas: oklch(0.975 0.006 255);
     --mod: var(--primary);
     --foreground: oklch(0.129 0.042 264.695);
     --card: oklch(1 0 0);
     --card-foreground: oklch(0.129 0.042 264.695);
     --popover: oklch(1 0 0);
     --popover-foreground: oklch(0.129 0.042 264.695);
     --primary: oklch(0.488 0.243 264.376);
   ```
   with
   ```text
     /* Fluent, the default: Inter, small corners, opaque layers with a soft two-part shadow, a quick decelerating motion.
        Open fonts only, in every theme, each Latin font before its Arabic one and both before any system font: a system
        font with Arabic glyphs (Segoe UI, San Francisco) would draw the Arabic, and the Arabic subset also covers some
        Latin marks (e2e/shell.spec.ts). Glass keeps this stack. */
     --font-ui: var(--font-inter), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
     --ease-ui: cubic-bezier(0.1, 0.9, 0.2, 1);
     --radius: 0.375rem;
     --radius-btn: 0.25rem;
     --row-pad: 0.75rem;
     --hue: 252;
     --tint: 1;
     --brand-l: 0.51;
     --brand-c: 0.14;
     --brand-h: 252;
     --primary: oklch(var(--brand-l) var(--brand-c) var(--brand-h));
   ```

   l) replace the lines
   ```text
     --secondary: oklch(0.968 0.007 247.896);
     --secondary-foreground: oklch(0.208 0.042 265.755);
     --muted: oklch(0.968 0.007 247.896);
     --muted-foreground: oklch(0.446 0.043 257.281);
     --accent: oklch(0.97 0.014 254.604);
     --accent-foreground: oklch(0.379 0.146 265.522);
   ```
   with
   ```text
     --mod: var(--primary);
     --background: oklch(1 0 0);
     --canvas: oklch(0.965 calc(0.005 * var(--tint)) var(--hue));
     --surface: var(--background);
     --bar: color-mix(in oklab, var(--background) 90%, transparent);
     --sidebar: var(--background);
     --popover: var(--background);
     --field: var(--background);
     --foreground: oklch(0.129 calc(0.042 * var(--tint)) var(--hue));
     --sidebar-foreground: oklch(0.372 calc(0.044 * var(--tint)) var(--hue));
     --muted: oklch(0.968 calc(0.007 * var(--tint)) var(--hue));
     --muted-foreground: oklch(0.446 calc(0.043 * var(--tint)) var(--hue));
     --accent: oklch(0.97 calc(0.06 * var(--brand-c)) var(--brand-h));
     --accent-foreground: oklch(0.379 calc(0.6 * var(--brand-c)) var(--brand-h));
   ```

   m) replace the lines
   ```text
     --border: oklch(0.929 0.013 255.508);
     --input: oklch(0.929 0.013 255.508);
     --ring: oklch(0.623 0.214 259.815);
     --chart-1: oklch(0.488 0.243 264.376);
     --chart-2: oklch(0.623 0.214 259.815);
     --chart-3: oklch(0.707 0.165 254.624);
     --chart-4: oklch(0.809 0.105 251.813);
     --chart-5: oklch(0.882 0.059 254.128);
     --radius: 0.625rem;
     --sidebar: oklch(1 0 0);
     --sidebar-foreground: oklch(0.372 0.044 257.287);
     --sidebar-primary: oklch(0.488 0.243 264.376);
     --sidebar-primary-foreground: oklch(1 0 0);
     --sidebar-accent: oklch(0.97 0.014 254.604);
     --sidebar-accent-foreground: oklch(0.424 0.199 265.638);
     --sidebar-border: oklch(0.929 0.013 255.508);
     --sidebar-ring: oklch(0.623 0.214 259.815);
   }

   .dark {
     color-scheme: dark;
     /* Dark primary is blue-400 under slate-950 text: blue-500 under white text is under 4.5:1.
        Surfaces are a lifted slate on a deeper canvas, not near-black, so cards and rows read as layers. */
     --background: oklch(0.2 0.022 262);
     --canvas: oklch(0.155 0.02 262);
     --foreground: oklch(0.984 0.003 247.858);
     --card: oklch(0.2 0.022 262);
     --card-foreground: oklch(0.984 0.003 247.858);
     --popover: oklch(0.22 0.024 262);
     --popover-foreground: oklch(0.984 0.003 247.858);
     --primary: oklch(0.707 0.165 254.624);
     --primary-foreground: oklch(0.129 0.042 264.695);
     --secondary: oklch(0.26 0.025 262);
     --secondary-foreground: oklch(0.984 0.003 247.858);
     --muted: oklch(0.26 0.025 262);
     --muted-foreground: oklch(0.704 0.04 256.788);
     --accent: oklch(0.26 0.025 262);
     --accent-foreground: oklch(0.984 0.003 247.858);
     --destructive: oklch(0.704 0.191 22.216);
     --border: oklch(1 0 0 / 12%);
     --input: oklch(1 0 0 / 15%);
     --ring: oklch(0.623 0.214 259.815);
     --chart-1: oklch(0.707 0.165 254.624);
     --chart-2: oklch(0.623 0.214 259.815);
     --chart-3: oklch(0.546 0.245 262.881);
     --chart-4: oklch(0.488 0.243 264.376);
     --chart-5: oklch(0.424 0.199 265.638);
     --sidebar: oklch(0.18 0.021 262);
     --sidebar-foreground: oklch(0.869 0.022 252.894);
     --sidebar-primary: oklch(0.707 0.165 254.624);
     --sidebar-primary-foreground: oklch(0.129 0.042 264.695);
     --sidebar-accent: oklch(0.26 0.025 262);
     --sidebar-accent-foreground: oklch(0.984 0.003 247.858);
     --sidebar-border: oklch(1 0 0 / 10%);
     --sidebar-ring: oklch(0.623 0.214 259.815);
   }

   /* Dim: a softer dark for long evening shifts; lighter slate surfaces, the same dark-theme accents and text. */
   .dim {
     color-scheme: dark;
     --background: oklch(0.285 0.02 262);
     --canvas: oklch(0.245 0.018 262);
     --foreground: oklch(0.96 0.005 250);
     --card: oklch(0.285 0.02 262);
     --card-foreground: oklch(0.96 0.005 250);
     --popover: oklch(0.305 0.021 262);
     --popover-foreground: oklch(0.96 0.005 250);
     --primary: oklch(0.746 0.15 254.624);
     --primary-foreground: oklch(0.129 0.042 264.695);
     --secondary: oklch(0.34 0.022 262);
     --secondary-foreground: oklch(0.96 0.005 250);
     --muted: oklch(0.34 0.022 262);
     --muted-foreground: oklch(0.8 0.03 256);
     --accent: oklch(0.34 0.022 262);
     --accent-foreground: oklch(0.96 0.005 250);
     --destructive: oklch(0.75 0.17 22.216);
     --border: oklch(1 0 0 / 14%);
     --input: oklch(1 0 0 / 18%);
     --ring: oklch(0.707 0.165 254.624);
     --chart-1: oklch(0.746 0.15 254.624);
     --chart-2: oklch(0.623 0.214 259.815);
     --chart-3: oklch(0.546 0.245 262.881);
     --chart-4: oklch(0.488 0.243 264.376);
     --chart-5: oklch(0.424 0.199 265.638);
     --sidebar: oklch(0.265 0.019 262);
     --sidebar-foreground: oklch(0.9 0.02 252.894);
     --sidebar-primary: oklch(0.746 0.15 254.624);
     --sidebar-primary-foreground: oklch(0.129 0.042 264.695);
     --sidebar-accent: oklch(0.34 0.022 262);
     --sidebar-accent-foreground: oklch(0.96 0.005 250);
     --sidebar-border: oklch(1 0 0 / 12%);
     --sidebar-ring: oklch(0.707 0.165 254.624);
   ```
   with
   ```text
     --border: oklch(0.929 calc(0.013 * var(--tint)) var(--hue));
     --input: var(--border);
     --ring: oklch(0.623 calc(0.88 * var(--brand-c)) var(--brand-h));
     --chart-1: var(--primary);
     --chart-2: oklch(0.623 calc(0.88 * var(--brand-c)) var(--brand-h));
     --chart-3: oklch(0.707 calc(0.68 * var(--brand-c)) var(--brand-h));
     --chart-4: oklch(0.809 calc(0.43 * var(--brand-c)) var(--brand-h));
     --chart-5: oklch(0.882 calc(0.24 * var(--brand-c)) var(--brand-h));
     --shadow-rest: 0 0 2px oklch(0 0 0 / 0.12), 0 1px 2px oklch(0 0 0 / 0.14);
     --shadow-lift: 0 0 2px oklch(0 0 0 / 0.12), 0 4px 8px oklch(0 0 0 / 0.14);
     --shadow-pop: 0 0 2px oklch(0 0 0 / 0.12), 0 14px 28px oklch(0 0 0 / 0.14);
     /* Set by Glass only: how strongly the bars and pop-ups blur what is behind them, and the light on their top edge. */
     --bar-filter: blur(8px);
     --pop-filter: none;
     --edge: transparent;
     /* Where the sticky top bar sits, and so how far a skip link or an anchor must stop short. */
     --bar-gap: 0px;
   ```

   n) replace the line
   ```text
   /* High contrast: a light look with black text, darker secondary text and borders that read at 3:1 or better (WCAG 1.4.11). */
   ```
   with
   ```text
   /* High contrast: black text on solid white, darker secondary text and borders that read at 3:1 or better (WCAG 1.4.11).
      It looks the same in every theme: the theme blocks below leave it out, so nothing translucent or tinted reaches it. */
   ```

   o) replace the lines
   ```text
     color-scheme: light;
     --background: oklch(1 0 0);
   ```
   with
   ```text
     --brand-l: 0.42;
     --brand-c: 0.2;
     --brand-h: 264.4;
   ```

   p) immediately after the line
   ```text
     --canvas: oklch(0.985 0 0);
   ```
   insert
   ```text
     --bar: var(--background);
     --bar-filter: none;
   ```

   q) replace the lines
   ```text
     --card: oklch(1 0 0);
     --card-foreground: oklch(0 0 0);
     --popover: oklch(1 0 0);
     --popover-foreground: oklch(0 0 0);
     --primary: oklch(0.42 0.2 264.376);
     --primary-foreground: oklch(1 0 0);
     --secondary: oklch(0.94 0.008 247.896);
     --secondary-foreground: oklch(0 0 0);
     --muted: oklch(0.95 0.006 247.896);
   ```
   with
   ```text
     --sidebar-foreground: oklch(0.1 0.02 257);
     --muted: oklch(0.95 0.006 248);
   ```

   r) replace the lines
   ```text
     --accent: oklch(0.93 0.02 254.604);
     --accent-foreground: oklch(0.2 0.1 265.522);
   ```
   with
   ```text
     --accent: oklch(0.93 0.02 254.6);
     --accent-foreground: oklch(0.2 0.1 265.5);
   ```

   s) replace the lines
   ```text
     --ring: oklch(0.2 0.1 264.376);
     --sidebar: oklch(1 0 0);
     --sidebar-foreground: oklch(0.1 0.02 257);
     --sidebar-primary: oklch(0.42 0.2 264.376);
     --sidebar-primary-foreground: oklch(1 0 0);
     --sidebar-accent: oklch(0.93 0.02 254.604);
     --sidebar-accent-foreground: oklch(0.2 0.1 265.522);
     --sidebar-border: oklch(0.45 0.02 257);
     --sidebar-ring: oklch(0.2 0.1 264.376);
   ```
   with
   ```text
     --ring: oklch(0.2 0.1 264.4);
   ```

   t) replace the lines
   ```text
   /* Module accents (FE-SPEC section 3): the 700 shade on light surfaces and the 400 shade on dark ones, so accent
      text keeps WCAG AA on its surface and on its own 10% tint. Icons and tinted tiles carry it; actions stay primary. */
   ```
   with
   ```text
   /* Module accents (FE-SPEC section 3): the 700 shade on light surfaces and the 400 shade on dark ones, so an accent link
      keeps WCAG AA on its surface. Text on the 10% tint uses the foreground colour; icons carry the accent, actions stay primary. */
   ```

   u) replace the lines
   ```text
   :is(.dark, .dim) [data-accent="workspace"] { --mod: oklch(0.707 0.165 254.624); }
   :is(.dark, .dim) [data-accent="customers"] { --mod: oklch(0.777 0.152 181.912); }
   :is(.dark, .dim) [data-accent="leads"] { --mod: oklch(0.702 0.183 293.541); }
   :is(.dark, .dim) [data-accent="tasks"] { --mod: oklch(0.828 0.189 84.429); }
   :is(.dark, .dim) [data-accent="calendar"] { --mod: oklch(0.746 0.16 232.661); }
   :is(.dark, .dim) [data-accent="quotations"] { --mod: oklch(0.74 0.238 322.16); }
   :is(.dark, .dim) [data-accent="service"] { --mod: oklch(0.841 0.238 128.85); }
   :is(.dark, .dim) [data-accent="bookings"] { --mod: oklch(0.792 0.209 151.711); }
   :is(.dark, .dim) [data-accent="suppliers"] { --mod: oklch(0.789 0.154 211.53); }
   :is(.dark, .dim) [data-accent="documents"] { --mod: oklch(0.673 0.182 276.935); }
   :is(.dark, .dim) [data-accent="marketing"] { --mod: oklch(0.712 0.194 13.428); }
   :is(.dark, .dim) [data-accent="finance"] { --mod: oklch(0.8 0.15 165); }
   :is(.dark, .dim) [data-accent="settings"] { --mod: oklch(0.704 0.04 256.788); }
   ```
   with
   ```text

   /* Dark lightings and the themes are for screens only: paper always gets the light Fluent look. */
   @media screen {
     /* Dark primary is blue-400 under slate-950 text: blue-500 under white text is under 4.5:1. Surfaces are a lifted slate on
        a deeper canvas, not near-black, so cards and rows read as layers. Dim is a softer dark for long evening shifts. */
     .dark,
     .dim {
       color-scheme: dark;
       --brand-l: 0.707;
       --brand-c: 0.165;
       --brand-h: 254.6;
       --primary-foreground: oklch(0.129 calc(0.042 * var(--tint)) var(--hue));
       --background: oklch(0.2 calc(0.022 * var(--tint)) var(--hue));
       --canvas: oklch(0.155 calc(0.02 * var(--tint)) var(--hue));
       --sidebar: oklch(0.18 calc(0.021 * var(--tint)) var(--hue));
       --popover: oklch(0.22 calc(0.024 * var(--tint)) var(--hue));
       --field: oklch(1 0 0 / 4.5%);
       --foreground: oklch(0.984 0.003 var(--hue));
       --sidebar-foreground: oklch(0.869 calc(0.022 * var(--tint)) var(--hue));
       --muted: oklch(0.26 calc(0.025 * var(--tint)) var(--hue));
       --muted-foreground: oklch(0.704 calc(0.04 * var(--tint)) var(--hue));
       --accent: var(--muted);
       --accent-foreground: var(--foreground);
       --destructive: oklch(0.704 0.191 22.216);
       --border: oklch(1 0 0 / 12%);
       --input: oklch(1 0 0 / 15%);
       --ring: oklch(0.623 calc(1.3 * var(--brand-c)) var(--brand-h));
       --chart-2: oklch(0.623 calc(1.3 * var(--brand-c)) var(--brand-h));
       --chart-3: oklch(0.546 calc(1.48 * var(--brand-c)) var(--brand-h));
       --chart-4: oklch(0.488 calc(1.47 * var(--brand-c)) var(--brand-h));
       --chart-5: oklch(0.424 calc(1.2 * var(--brand-c)) var(--brand-h));
       --shadow-rest: 0 0 2px oklch(0 0 0 / 0.24), 0 1px 2px oklch(0 0 0 / 0.28);
       --shadow-lift: 0 10px 24px -12px oklch(0 0 0 / 0.7);
       --shadow-pop: 0 18px 44px -16px oklch(0 0 0 / 0.8);
     }

     .dim {
       --brand-l: 0.746;
       --brand-c: 0.15;
       --background: oklch(0.285 calc(0.02 * var(--tint)) var(--hue));
       --canvas: oklch(0.245 calc(0.018 * var(--tint)) var(--hue));
       --sidebar: oklch(0.265 calc(0.019 * var(--tint)) var(--hue));
       --popover: oklch(0.305 calc(0.021 * var(--tint)) var(--hue));
       --foreground: oklch(0.96 0.005 var(--hue));
       --sidebar-foreground: oklch(0.9 calc(0.02 * var(--tint)) var(--hue));
       --muted: oklch(0.34 calc(0.022 * var(--tint)) var(--hue));
       --muted-foreground: oklch(0.8 calc(0.03 * var(--tint)) var(--hue));
       --destructive: oklch(0.8 0.125 22.216);
       --border: oklch(1 0 0 / 14%);
       --input: oklch(1 0 0 / 18%);
     }

     :is(.dark, .dim) [data-accent="workspace"] { --mod: oklch(0.707 0.165 254.624); }
     :is(.dark, .dim) [data-accent="customers"] { --mod: oklch(0.777 0.152 181.912); }
     :is(.dark, .dim) [data-accent="leads"] { --mod: oklch(0.702 0.183 293.541); }
     :is(.dark, .dim) [data-accent="tasks"] { --mod: oklch(0.828 0.189 84.429); }
     :is(.dark, .dim) [data-accent="calendar"] { --mod: oklch(0.746 0.16 232.661); }
     :is(.dark, .dim) [data-accent="quotations"] { --mod: oklch(0.74 0.238 322.16); }
     :is(.dark, .dim) [data-accent="service"] { --mod: oklch(0.841 0.238 128.85); }
     :is(.dark, .dim) [data-accent="bookings"] { --mod: oklch(0.792 0.209 151.711); }
     :is(.dark, .dim) [data-accent="suppliers"] { --mod: oklch(0.789 0.154 211.53); }
     :is(.dark, .dim) [data-accent="documents"] { --mod: oklch(0.673 0.182 276.935); }
     :is(.dark, .dim) [data-accent="marketing"] { --mod: oklch(0.712 0.194 13.428); }
     :is(.dark, .dim) [data-accent="finance"] { --mod: oklch(0.8 0.15 165); }
     :is(.dark, .dim) [data-accent="settings"] { --mod: oklch(0.704 0.04 256.788); }

     /* Material: an open variable font, tonal surfaces from one seed colour with no border and no rest shadow, pill
        buttons, large rounded corners, an emphasized motion and roomy rows. */
     [data-theme="material"]:not(.contrast) {
       --font-ui: var(--font-material), var(--font-arabic), ui-sans-serif, system-ui, sans-serif;
       --ease-ui: cubic-bezier(0.2, 0, 0, 1);
       --radius: 1rem;
       --radius-btn: 9999px;
       --row-pad: 1.125rem;
       --hue: 175;
       --tint: 1.4;
       --brand-l: 0.5;
       --brand-c: 0.1;
       --brand-h: 175;
       --background: oklch(0.995 0.004 175);
       --canvas: oklch(0.985 0.008 175);
       --surface: oklch(0.955 0.018 175);
       --sidebar: var(--canvas);
       --popover: oklch(0.97 0.014 175);
       --muted: oklch(0.92 0.025 175);
       --border: oklch(0.88 0.02 175);
       --shadow-rest: none;
       --shadow-lift: 0 1px 2px oklch(0 0 0 / 0.3), 0 2px 6px 2px oklch(0 0 0 / 0.15);
       --shadow-pop: 0 1px 3px oklch(0 0 0 / 0.3), 0 4px 8px 3px oklch(0 0 0 / 0.15);
       & .surface {
         border-color: transparent;
       }
     }
     [data-theme="material"]:is(.dark, .dim) {
       --brand-l: 0.8;
       --brand-c: 0.11;
       --primary-foreground: oklch(0.25 0.04 175);
       --background: oklch(0.2 0.014 175);
       --canvas: oklch(0.17 0.012 175);
       --surface: oklch(0.235 0.018 175);
       --popover: oklch(0.27 0.02 175);
       --muted: oklch(0.3 0.022 175);
       --border: oklch(1 0 0 / 12%);
     }
     [data-theme="material"].dim {
       --background: oklch(0.28 0.014 175);
       --canvas: oklch(0.25 0.012 175);
       --surface: oklch(0.31 0.018 175);
       --popover: oklch(0.34 0.02 175);
       --muted: oklch(0.37 0.022 175);
       --border: oklch(1 0 0 / 14%);
     }

     /* Graphite: no colour but the modules' own, near-black on white (and the reverse); an open plex font with even-width
        figures, near-square corners, borders instead of shadows, plain fades and compact rows for dense work. */
     [data-theme="graphite"]:not(.contrast) {
       --font-ui: var(--font-graphite), var(--font-graphite-arabic), ui-sans-serif, system-ui, sans-serif;
       --ease-ui: linear;
       --radius: 0.1875rem;
       --radius-btn: 0.125rem;
       --row-pad: 0.5rem;
       --shadow-rest: none;
       --shadow-lift: none;
       --shadow-pop: none;
       font-variant-numeric: tabular-nums;
       --tint: 0;
       --brand-l: 0.26;
       --brand-c: 0;
       --canvas: oklch(0.97 0 0);
     }
     [data-theme="graphite"]:is(.dark, .dim) {
       --brand-l: 0.94;
       --canvas: oklch(0.145 0 0);
     }
     [data-theme="graphite"].dim {
       --canvas: oklch(0.245 0 0);
     }

     /*
      * Glass: translucent surfaces over a slow sky of three soft lights. Only the bars and the pop-ups blur (a blur behind
      * every card is slow on weak computers); cards are tinted. --solid runs from 0 (clear) to 1 (opaque).
      */
     [data-theme="glass"]:not(.contrast) {
       --ease-ui: linear(0, 0.36 12%, 0.78 26%, 1.01 42%, 1.035 54%, 1.01 72%, 1);
       --radius-btn: 0.75rem;
       --row-pad: 1rem;
       --brand-l: 0.488;
       --brand-c: 0.243;
       --brand-h: 264.4;
       --solid: 0.35;
       --radius: 0.85rem;
       --bar-gap: 0.75rem;
       --bar-filter: blur(22px) saturate(1.5);
       --pop-filter: blur(30px) saturate(1.5);
       --canvas: oklch(0.94 0.035 240);
       --sky: linear-gradient(176deg, oklch(0.885 0.06 254) 0%, oklch(0.94 0.035 236) 46%, oklch(0.955 0.035 75) 100%);
       --light-1: oklch(0.8 0.11 256 / 0.75);
       --light-2: oklch(0.86 0.085 198 / 0.8);
       --light-3: oklch(0.92 0.055 66 / 0.85);
       --foreground: oklch(0.16 0.045 264);
       --sidebar-foreground: oklch(0.28 0.05 262);
       --muted-foreground: oklch(0.385 0.05 260);
       --surface: oklch(0.995 0.004 250 / calc(0.6 + 0.4 * var(--solid)));
       --bar: oklch(0.99 0.006 250 / calc(0.46 + 0.54 * var(--solid)));
       --sidebar: var(--bar);
       --popover: oklch(0.995 0.004 250 / calc(0.74 + 0.26 * var(--solid)));
       --field: oklch(1 0 0 / 0.8);
       --muted: oklch(0.488 0.243 264.4 / 0.07);
       --accent: oklch(0.488 0.243 264.4 / 0.11);
       --destructive: oklch(0.42 0.17 27.5);
       --border: oklch(0.35 0.06 260 / 0.13);
       --input: oklch(0.35 0.06 260 / 0.28);
       --edge: oklch(1 0 0 / 0.85);
       --shadow-rest: inset 0 1px 0 var(--edge), 0 1px 2px oklch(0.35 0.08 260 / 0.06), 0 10px 30px -12px oklch(0.35 0.1 260 / 0.22);
       --shadow-lift: inset 0 1px 0 var(--edge), 0 2px 4px oklch(0.35 0.08 260 / 0.08), 0 18px 40px -14px oklch(0.35 0.12 260 / 0.34);
       --shadow-pop: inset 0 1px 0 var(--edge), 0 2px 6px oklch(0.35 0.08 260 / 0.1), 0 30px 70px -20px oklch(0.3 0.1 260 / 0.45);
     }
     [data-theme="glass"]:is(.dark, .dim) {
       --glass-l: 0.215;
       --brand-l: 0.74;
       --brand-c: 0.15;
       --primary-foreground: oklch(0.15 0.045 264);
       --canvas: oklch(0.19 0.045 258);
       --sky: linear-gradient(176deg, oklch(0.165 0.045 264) 0%, oklch(0.2 0.05 250) 58%, oklch(0.255 0.05 40) 100%);
       --light-1: oklch(0.42 0.16 262 / 0.6);
       --light-2: oklch(0.44 0.09 205 / 0.45);
       --light-3: oklch(0.46 0.1 48 / 0.42);
       --foreground: oklch(0.975 0.006 250);
       --sidebar-foreground: oklch(0.9 0.02 252);
       --muted-foreground: oklch(0.82 0.03 252);
       --background: oklch(var(--glass-l) 0.03 262);
       --surface: oklch(calc(var(--glass-l) + 0.02) 0.034 262 / calc(0.6 + 0.4 * var(--solid)));
       --bar: oklch(var(--glass-l) 0.035 262 / calc(0.5 + 0.5 * var(--solid)));
       --popover: oklch(calc(var(--glass-l) + 0.055) 0.036 262 / calc(0.76 + 0.24 * var(--solid)));
       --field: oklch(0.16 0.03 262 / 0.55);
       --muted: oklch(1 0 0 / 0.07);
       --accent: oklch(0.74 0.15 254.6 / 0.2);
       --destructive: oklch(0.78 0.14 22);
       --border: oklch(1 0 0 / 0.12);
       --input: oklch(1 0 0 / 0.26);
       --edge: oklch(1 0 0 / 0.14);
       --shadow-rest: inset 0 1px 0 var(--edge), 0 10px 30px -12px oklch(0.05 0.03 262 / 0.7);
       --shadow-lift: inset 0 1px 0 var(--edge), 0 18px 40px -14px oklch(0.05 0.03 262 / 0.9);
       --shadow-pop: inset 0 1px 0 var(--edge), 0 30px 80px -20px oklch(0.03 0.02 262 / 0.9);
     }
     [data-theme="glass"].dim {
       --glass-l: 0.29;
       --brand-l: 0.785;
       --brand-c: 0.125;
       --canvas: oklch(0.28 0.04 258);
       --sky: linear-gradient(176deg, oklch(0.26 0.045 264) 0%, oklch(0.29 0.045 250) 58%, oklch(0.33 0.045 40) 100%);
       --foreground: oklch(0.97 0.006 250);
       --muted-foreground: oklch(0.86 0.025 252);
       --destructive: oklch(0.82 0.11 22);
     }
     /* A device set to less transparency, or a browser that cannot blur, gets the same colours on opaque surfaces. */
     @media (prefers-reduced-transparency: reduce) {
       [data-theme="glass"]:not(.contrast) {
         --solid: 1;
         --bar-filter: none;
         --pop-filter: none;
       }
     }
     @supports not (backdrop-filter: blur(1px)) {
       [data-theme="glass"]:not(.contrast) {
         --solid: 1;
       }
     }

     /* Glass: the sky behind the page, and the side menu and the top bar as panes floating over it. */
     [data-theme="glass"]:not(.contrast) {
       & body::before,
       & body::after {
         content: "";
         position: fixed;
         z-index: -1;
         pointer-events: none;
       }
       & body::before {
         inset: 0;
         background: radial-gradient(40vmax 30vmax at 30% 105%, var(--light-3), transparent), var(--sky);
       }
       & body::after {
         inset: -12vmax;
         background:
           radial-gradient(40vmax 30vmax at 18% 12%, var(--light-1), transparent),
           radial-gradient(38vmax 28vmax at 88% 38%, var(--light-2), transparent);
         /* About five frames a second: the drift is too slow to see steps, and each frame repaints every blur above it. */
         animation: sky-drift 60s steps(300) infinite alternate;
       }
       @media (width >= 48rem) {
         & [data-slot="sidebar-wrapper"] {
           --sidebar-width: 17rem !important;
           --sidebar-width-icon: calc(3rem + 14px) !important;
         }
         & [data-slot="sidebar-container"] {
           padding: var(--bar-gap);
           padding-inline-end: 0;
           border: 0;
         }
         & [data-slot="sidebar-inner"] {
           border: 1px solid var(--border);
           border-radius: 20px;
           box-shadow: var(--shadow-rest);
           backdrop-filter: var(--bar-filter);
           overflow: hidden;
         }
         & [data-slot="app-bar"] {
           top: var(--bar-gap);
           margin: var(--bar-gap) var(--bar-gap) 0;
           border: 1px solid var(--border);
           border-radius: 20px;
           box-shadow: var(--shadow-rest);
         }
       }
     }

     /* Each theme's button shape and row height; high contrast keeps the default ones like everything else. */
     :root:not(.contrast) {
       & [data-slot="button"]:not(.rounded-full) {
         border-radius: var(--radius-btn);
       }
       & .surface-row {
         padding-block: var(--row-pad);
       }
     }

     @keyframes sky-drift {
       to {
         transform: translate3d(6vmax, 5vmax, 0) scale(1.08);
       }
     }
   }
   ```

   v) replace the lines
   ```text
     }
     body {
       @apply bg-background text-foreground;
     }
   ```
   with
   ```text
     }
   ```

   w) immediately after the line
   ```text
       @apply font-sans;
   ```
   insert
   ```text
       /* Lets a fold animate to its own height (details, .fold); older browsers open it at once. */
       interpolate-size: allow-keywords;
     }
     body {
       @apply bg-canvas text-foreground;
     }
     details::details-content {
       block-size: 0;
       overflow: clip;
       overflow-clip-margin: 0.5rem;
       transition: block-size 0.28s var(--ease-ui), content-visibility 0.28s allow-discrete;
     }
     details[open]::details-content {
       block-size: auto;
     }
   }

   @layer components {
     /* A raised surface on the canvas: a list, a form, a block of facts. One that is a link or a button lifts under the pointer. */
     .surface {
       @apply rounded-xl border bg-surface;
       box-shadow: var(--shadow-rest);
     }
     /* Inside another surface it lies flat on it: one lift at a time. */
     .surface .surface {
       background: transparent;
       box-shadow: none;
     }
     :is(a, button).surface {
       transition: translate 0.2s var(--ease-ui), box-shadow 0.2s var(--ease-ui), border-color 0.2s;
       &:active {
         translate: 0 0;
         scale: 0.99;
       }
       @media (hover: hover) {
         &:hover {
           translate: 0 -2px;
           box-shadow: var(--shadow-lift);
           border-color: color-mix(in oklab, var(--mod) 45%, var(--border));
         }
       }
     }

     /* One record in a list. The whole row is its link's target; a bar in the module's accent marks the row in hand. */
     .surface-row {
       @apply relative transition-colors has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset;
       &::before {
         content: "";
         position: absolute;
         inset-block: 0.5rem;
         inset-inline-start: 0;
         width: 3px;
         border-radius: 3px;
         background: var(--mod);
         scale: 1 0;
         transition: scale 0.2s var(--ease-ui);
       }
       &:active {
         @apply bg-muted;
       }
       @media (hover: hover) {
         &:hover {
           @apply bg-muted/60;
         }
         &:hover::before {
           scale: 1 1;
         }
       }
     }

     /* The bars that stay while the page scrolls: the top bar, the side menu's frame in Glass, the phone tab bar. */
     .bar {
       background: var(--bar);
       backdrop-filter: var(--bar-filter);
     }

     /* Everything that opens over the page: menus, dialogs, the help panel, a chart's tooltip. */
     .pop {
       @apply bg-popover text-popover-foreground ring-1 ring-foreground/10;
       box-shadow: var(--shadow-pop);
       backdrop-filter: var(--pop-filter);
     }

     /* A group that folds by height (the side menu's groups); closed, its content leaves the tab order. */
     .fold {
       display: grid;
       grid-template-rows: 1fr;
       transition: grid-template-rows 0.24s var(--ease-ui), visibility 0.24s;
       & > * {
         min-height: 0;
         overflow: clip;
         overflow-clip-margin: 4px;
       }
       /* The side menu collapsed to icons shows every group: its labels, and so the way to open one, are hidden. */
       &[data-closed]:not([data-collapsible="icon"] *) {
         grid-template-rows: 0fr;
         visibility: hidden;
       }
     }

     /* A page's content settles into place when it opens. */
     .page-rise {
       animation: page-rise 0.32s var(--ease-ui);
     }
   }

   @keyframes page-rise {
     from {
       translate: 0 8px;
       opacity: 0.4;
     }
   }

   /* A device set to less motion gets every state change at once, in every component (WCAG 2.3.3). */
   @media (prefers-reduced-motion: reduce) {
     *,
     ::before,
     ::after,
     ::details-content {
       animation-duration: 0.01ms !important;
       animation-iteration-count: 1 !important;
       transition-duration: 0.01ms !important;
       scroll-behavior: auto !important;
   ```

   x) replace the line
   ```text
    * data-print="hide" drop out, and the inset loses its canvas and offsets so a report fills the sheet.
   ```
   with
   ```text
    * data-print="hide" drop out, and the inset loses its offsets so a report fills the sheet.
   ```

   y) replace the lines
   ```text
       margin: 0 !important;
       background: white !important;
   ```
   with
   ```text
       margin: 0 !important;
   ```

   The resulting file's Git blob is 330f41962495cf2ed503e9d20706161f90af8915.

73. Check whether `apps/web/src/components/app/appearance-choice.tsx` contains `function Choice<Value extends ThemeName | LightingName>({`; if so record Already Applied when its Git blob is 2a7bba7e302a2981477fac076d1a842d3b27c65a, and otherwise stop and report. Otherwise make exactly these 7 edits (the theme choice and the lighting choice), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   "use client";

   ```
   insert
   ```text
   import type { LucideIcon } from "lucide-react";
   ```

   b) replace the lines
   ```text
   import { useTheme } from "next-themes";
   import { useSyncExternalStore } from "react";
   ```
   with
   ```text
   import { useTheme } from "next-themes";
   ```

   c) replace the line
   ```text
   import { THEMES } from "./themes";
   ```
   with
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   import { useThemeName } from "@/hooks/use-theme-name";
   import { LIGHTINGS, THEMES, type LightingName, type ThemeName } from "./themes";
   ```

   d) replace the lines
   ```text

   const subscribe = () => () => {};

   /**
    * Light, dark, dim, high contrast or the device's own choice, stored by next-themes in this browser. The stored choice is unknown on the
    * server, so no button is marked pressed until the page has hydrated.
    */
   ```
   with
   ```text
   /** The theme and the lighting, side by side with what each does; the same two choices as the top bar's look picker. */
   ```

   e) replace the lines
   ```text
     const t = useTranslations("Appearance");
     const { theme, setTheme } = useTheme();
     const hydrated = useSyncExternalStore(
       subscribe,
       () => true,
       () => false,
   ```
   with
   ```text
     const { theme: lighting, setTheme: setLighting } = useTheme();
     const [name, setName] = useThemeName();
     return (
       <div className="flex flex-col gap-5">
         <Choice kind="theme" options={THEMES} chosen={name} onChoose={setName} />
         <Choice kind="lighting" options={LIGHTINGS} chosen={lighting} onChoose={setLighting} />
       </div>
   ```

   f) immediately after the lines
   ```text
         <Choice kind="lighting" options={LIGHTINGS} chosen={lighting} onChoose={setLighting} />
       </div>
     );
   ```
   insert
   ```text
   }

   /** One row of buttons. The stored choice is unknown on the server, so none is marked pressed until the page has hydrated. */
   function Choice<Value extends ThemeName | LightingName>({
     kind,
     options,
     chosen,
     onChoose,
   }: {
     kind: "theme" | "lighting";
     options: readonly { value: Value; icon: LucideIcon }[];
     chosen: string | undefined;
     onChoose: (value: Value) => void;
   }) {
     const t = useTranslations("Appearance");
     const hydrated = useHydrated();
   ```

   g) replace the lines
   ```text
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
   ```
   with
   ```text
       <div role="group" aria-labelledby={`appearance-${kind}`} aria-describedby={`appearance-${kind}-hint`} className="flex flex-col gap-2">
         <p id={`appearance-${kind}`} className="text-sm font-medium">
           {t(kind)}
         </p>
         <div className="flex flex-wrap gap-2">
           {options.map(({ value, icon: Icon }) => {
             const pressed = hydrated && chosen === value;
             return (
               <Button
                 key={value}
                 type="button"
                 size="sm"
                 variant={pressed ? "default" : "outline"}
                 aria-pressed={pressed}
                 data-testid={`appearance-${value}`}
                 onClick={() => onChoose(value)}
               >
                 <Icon aria-hidden />
                 {t(value as ThemeName | LightingName)}
               </Button>
             );
           })}
         </div>
         <p id={`appearance-${kind}-hint`} className="text-xs text-muted-foreground">
           {t(kind === "theme" ? "themeHint" : "lightingHint")}
         </p>
   ```

   The resulting file's Git blob is 2a7bba7e302a2981477fac076d1a842d3b27c65a.

74. Check whether `apps/web/src/components/app/brand.tsx` contains `/** The backdrop of the pages outside the app: a soft wash of the primary colour from the top, quiet in every look. */`; if so record Already Applied when its Git blob is c3a41baac45edb740c5274a33d9a206c83bb5a49, and otherwise stop and report. Otherwise make exactly these 2 edits (the product mark), each matched once, and change nothing else:

   a) replace the line
   ```text
       <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-xs", className)}>
   ```
   with
   ```text
       <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground", className)}>
   ```

   b) replace the line
   ```text
   /** The backdrop of the pages outside the app: a soft wash of the primary colour from the top, quiet in both themes. */
   ```
   with
   ```text
   /** The backdrop of the pages outside the app: a soft wash of the primary colour from the top, quiet in every look. */
   ```

   The resulting file's Git blob is c3a41baac45edb740c5274a33d9a206c83bb5a49.

75. Check whether `apps/web/src/components/app/command-menu.tsx` contains `export function CommandMenu({ modules, keys }: { modules: readonly string[]; keys: readonly string[] }) {`; if so record Already Applied when its Git blob is 1c1e5d38a68185c7ebec0112892a77cb5e2542b4, and otherwise stop and report. Otherwise make exactly these 18 edits (the command menu), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Languages, Moon, Plus, Search, Sun } from "lucide-react";
   ```
   with
   ```text
   import { CircleHelp, Languages, Moon, Plus, Search, Sun } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
   ```
   with
   ```text
   import { useEffect, useEffectEvent, useRef, useState } from "react";
   import { Help } from "@/components/app/help";
   ```

   c) replace the line
   ```text
   import { sectionsFor } from "@/components/app/nav-links";
   ```
   with
   ```text
   import { sectionsFor } from "@/components/app/sections";
   ```

   d) immediately after the line
   ```text
   import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
   ```
   insert
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   ```

   e) immediately after the lines
   ```text
   import { usePathname, useRouter } from "@/i18n/navigation";

   ```
   insert
   ```text
   /** What the menu can start, by heading, each offered to a holder of its key; `words` finds it in English too. */
   const CREATE = [
     [
       "create",
       [
         { label: "newLead", words: "new lead", href: "/app/leads/new", needs: "CREATE_LEAD" },
         { label: "newCustomer", words: "new customer", href: "/app/customers/new", needs: "CREATE_CUSTOMER" },
         { label: "newQuotation", words: "new quotation", href: "/app/quotations/new", needs: "CREATE_QUOTATION" },
       ],
     ],
     [
       "createBooking",
       [
         { label: "newBooking", words: "new booking", href: "/app/bookings/new", needs: "CREATE_BOOKING" },
         { label: "newSupplier", words: "new supplier", href: "/app/suppliers/new", needs: "ASSIGN_SUPPLIER" },
       ],
     ],
     ["createDocuments", [{ label: "uploadDocument", words: "upload document", href: "/app/documents/new", needs: "UPLOAD_DOCUMENT" }]],
   ] as const;

   ```

   f) replace the lines
   ```text

   const noSubscribe = () => () => {};
   ```
   with
   ```text

   ```

   g) replace the lines
   ```text
    * new lead, customer, quotation, booking or supplier, upload a document, search every list the caller may see at once, and switch theme or language. It only moves between
    * pages the menus already offer; every page still checks the session and the database its permissions.
   ```
   with
   ```text
    * record, search every list the caller may see at once, open the guide, and switch the lighting or language. It only moves
    * between pages the menus already offer; every page still checks the session and the database its permissions. The Help
    * button beside it is drawn here, since both open the same guide.
   ```

   h) replace the line
   ```text
   export function CommandMenu({ modules }: { modules: readonly string[] }) {
   ```
   with
   ```text
   export function CommandMenu({ modules, keys }: { modules: readonly string[]; keys: readonly string[] }) {
   ```

   i) replace the line
   ```text
     const shell = useTranslations("Shell");
   ```
   with
   ```text
     const look = useTranslations("Appearance");
     const help = useTranslations("Help");
   ```

   j) replace the line
   ```text
     const apple = useSyncExternalStore(noSubscribe, isApple, () => false);
   ```
   with
   ```text
     const apple = useHydrated() && isApple();
   ```

   k) immediately after the line
   ```text
     const [query, setQuery] = useState("");
   ```
   insert
   ```text
     const [helping, setHelping] = useState(false);
   ```

   l) immediately after the line
   ```text
     const returnTo = useRef<HTMLElement | null>(null);
   ```
   insert
   ```text
     // Help is a dialog too, and two open at once fight over focus: it opens once this one has closed.
     const helpNext = useRef(false);
   ```

   m) immediately after the line
   ```text
         <Trigger label={t("open")} apple={apple} onClick={(event) => show(event.currentTarget)} />
   ```
   insert
   ```text
         <Help modules={modules} open={helping} onOpenChange={setHelping} />
   ```

   n) immediately after the line
   ```text
             if (returnTo.current?.isConnected) returnTo.current.focus();
   ```
   insert
   ```text
             if (helpNext.current) setHelping(true);
             helpNext.current = false;
   ```

   o) replace the lines
   ```text
               {hasCrm ? (
                 <CommandGroup heading={t("create")}>
                   <CommandItem value={`new lead ${crm("newLead")}`} onSelect={() => run(() => router.push("/app/leads/new"))}>
                     <Plus aria-hidden />
                     {crm("newLead")}
                   </CommandItem>
                   <CommandItem value={`new customer ${crm("newCustomer")}`} onSelect={() => run(() => router.push("/app/customers/new"))}>
                     <Plus aria-hidden />
                     {crm("newCustomer")}
                   </CommandItem>
                   <CommandItem value={`new quotation ${crm("newQuotation")}`} onSelect={() => run(() => router.push("/app/quotations/new"))}>
                     <Plus aria-hidden />
                     {crm("newQuotation")}
                   </CommandItem>
                 </CommandGroup>
               ) : null}
               {hasBooking ? (
                 <CommandGroup heading={t("createBooking")}>
                   <CommandItem value={`new booking ${crm("newBooking")}`} onSelect={() => run(() => router.push("/app/bookings/new"))}>
                     <Plus aria-hidden />
                     {crm("newBooking")}
                   </CommandItem>
                   <CommandItem value={`new supplier ${crm("newSupplier")}`} onSelect={() => run(() => router.push("/app/suppliers/new"))}>
                     <Plus aria-hidden />
                     {crm("newSupplier")}
                   </CommandItem>
                 </CommandGroup>
               ) : null}
               {hasDocuments ? (
                 <CommandGroup heading={t("createDocuments")}>
                   <CommandItem value={`upload document ${crm("uploadDocument")}`} onSelect={() => run(() => router.push("/app/documents/new"))}>
                     <Plus aria-hidden />
                     {crm("uploadDocument")}
                   </CommandItem>
                 </CommandGroup>
               ) : null}
               {(hasCrm || hasBooking || hasDocuments) && term ? (
                 <CommandGroup heading={t("search")}>
                   <CommandItem value={SEARCH} onSelect={() => run(() => router.push(`/app/search?q=${encodeURIComponent(term)}`))}>
                     <Search aria-hidden />
                     <span className="truncate">{t("searchEverywhere", { q: term })}</span>
                   </CommandItem>
                 </CommandGroup>
               ) : null}
   ```
   with
   ```text
               {CREATE.map(([heading, items]) => {
                 const offered = items.filter((i) => keys.includes(i.needs));
                 return offered.length ? (
                   <CommandGroup key={heading} heading={t(heading)}>
                     {offered.map((i) => (
                       <CommandItem key={i.href} value={`${i.words} ${crm(i.label)}`} onSelect={() => run(() => router.push(i.href))}>
                         <Plus aria-hidden />
                         {crm(i.label)}
                       </CommandItem>
                     ))}
                   </CommandGroup>
                 ) : null;
               })}
   ```

   p) replace the line
   ```text
                 <CommandItem value={`theme ${shell("theme")}`} onSelect={() => run(() => setTheme(isDark(resolvedTheme) ? "light" : "dark"))}>
   ```
   with
   ```text
                 <CommandItem value={`help ${help("title")}`} onSelect={() => run(() => void (helpNext.current = true))}>
                   <CircleHelp aria-hidden />
                   {help("title")}
                 </CommandItem>
                 <CommandItem value={`theme ${look("switch")}`} onSelect={() => run(() => setTheme(isDark(resolvedTheme) ? "light" : "dark"))}>
   ```

   q) replace the line
   ```text
                   {shell("theme")}
   ```
   with
   ```text
                   {look("switch")}
   ```

   r) immediately after the lines
   ```text
                 </CommandItem>
               </CommandGroup>
   ```
   insert
   ```text
               {(hasCrm || hasBooking || hasDocuments) && term ? (
                 <CommandGroup heading={t("search")}>
                   <CommandItem value={SEARCH} onSelect={() => run(() => router.push(`/app/search?q=${encodeURIComponent(term)}`))}>
                     <Search aria-hidden />
                     <span className="truncate">{t("searchEverywhere", { q: term })}</span>
                   </CommandItem>
                 </CommandGroup>
               ) : null}
   ```

   The resulting file's Git blob is 1c1e5d38a68185c7ebec0112892a77cb5e2542b4.

76. Check whether `apps/web/src/components/app/disclosure.tsx` contains `<details className={cn("group surface", className)} open={shown} onToggle={onToggle} ref={openOnInvalid}>`; if so record Already Applied when its Git blob is d223b8b008abe0d0d16ac299b632bcfdeeac75b8, and otherwise stop and report. Otherwise make exactly these 2 edits (the collapsible section that opens on an invalid field), each matched once, and change nothing else:

   a) replace the line
   ```text
       <details className={cn("group rounded-xl border bg-background shadow-xs", className)} open={shown} onToggle={onToggle} ref={openOnInvalid}>
   ```
   with
   ```text
       <details className={cn("group surface", className)} open={shown} onToggle={onToggle} ref={openOnInvalid}>
   ```

   b) replace the line
   ```text
           <Plus aria-hidden className="size-4 shrink-0 text-mod transition-transform group-open:rotate-45 motion-reduce:transition-none" />
   ```
   with
   ```text
           <Plus aria-hidden className="size-4 shrink-0 text-mod transition-transform group-open:rotate-45" />
   ```

   The resulting file's Git blob is d223b8b008abe0d0d16ac299b632bcfdeeac75b8.

77. Check whether `apps/web/src/components/app/kpi-cards.tsx` contains `<p className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl xl:text-xl 2`; if so record Already Applied when its Git blob is 16da6b90f22f84698853b75f1d25ff2c99aa90d0, and otherwise stop and report. Otherwise make exactly this one edit (the workspace figures at a size that keeps the currency whole), each matched once, and change nothing else:

   a) replace the line
   ```text
                     <p className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl" data-testid={`kpi-${id}`}>
   ```
   with
   ```text
                     <p className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl xl:text-xl 2xl:text-2xl" data-testid={`kpi-${id}`}>
   ```

   The resulting file's Git blob is 16da6b90f22f84698853b75f1d25ff2c99aa90d0.

78. Check whether `apps/web/src/components/app/nav-links.tsx` contains `import { ChevronDown, Ellipsis } from "lucide-react";`; if so record Already Applied when its Git blob is ee819955b85868479713ab263ff570e2034bf3fa, and otherwise stop and report. Otherwise make exactly these 14 edits (the grouped menu, the phone tabs and the More sheet, read from the section list), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { BadgeDollarSign, Building2, CalendarDays, ChevronDown, Ellipsis, FileText, HandCoins, ReceiptText, ScrollText, ShieldCheck, Undo2, FolderOpen, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, Settings, Truck, UserCog, Users, type LucideIcon } from "lucide-react";
   ```
   with
   ```text
   import { ChevronDown, Ellipsis } from "lucide-react";
   ```

   b) immediately after the line
   ```text
   import { BrandMark } from "@/components/app/brand";
   ```
   insert
   ```text
   import { groupsFor, isCurrent, sectionsFor, SETTINGS, type Section } from "@/components/app/sections";
   ```

   c) replace the lines
   ```text

   type Item = { href: string; key: "workspace" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "documents" | "marketing" | "settings" | "mySales" | "invoices" | "refunds" | "supplierPayments" | "statements" | "adminUsers" | "adminBranches" | "adminRoles"; icon: LucideIcon; exact: boolean; module: string | null };

   /** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
   const OVERVIEW: readonly Item[] = [{ href: "/app", key: "workspace", icon: LayoutDashboard, exact: true, module: null }];
   const CRM: readonly Item[] = [
     { href: "/app/customers", key: "customers", icon: Users, exact: false, module: "CRM" },
     { href: "/app/leads", key: "leads", icon: Inbox, exact: false, module: "CRM" },
     { href: "/app/tasks", key: "tasks", icon: ListTodo, exact: false, module: "CRM" },
     { href: "/app/calendar", key: "calendar", icon: CalendarDays, exact: false, module: "CRM" },
     { href: "/app/quotations", key: "quotations", icon: FileText, exact: false, module: "CRM" },
     // The caller's own sales and commission (owner vision G5); my_sales_performance shows only the caller's rows.
     { href: "/app/my-sales", key: "mySales", icon: BadgeDollarSign, exact: false, module: "CRM" },
   ];
   /** The service desk (FE-6): requests, complaints and conversations; their keys are all in the CRM capability group. */
   const SERVICE_DESK: readonly Item[] = [
     { href: "/app/service-requests", key: "serviceRequests", icon: LifeBuoy, exact: false, module: "CRM" },
     { href: "/app/complaints", key: "complaints", icon: MessageSquareWarning, exact: false, module: "CRM" },
     { href: "/app/conversations", key: "conversations", icon: MessagesSquare, exact: false, module: "CRM" },
   ];
   /** Bookings and suppliers sit with the Booking capability group, whose keys their writes need. */
   const BOOKING: readonly Item[] = [
     { href: "/app/bookings", key: "bookings", icon: Plane, exact: false, module: "Booking" },
     { href: "/app/suppliers", key: "suppliers", icon: Truck, exact: false, module: "Booking" },
   ];
   /** Finance (FE-7): invoices, refunds, supplier payments and statements; the Finance capability group. */
   const FINANCE: readonly Item[] = [
     { href: "/app/invoices", key: "invoices", icon: ReceiptText, exact: false, module: "Finance" },
     { href: "/app/refunds", key: "refunds", icon: Undo2, exact: false, module: "Finance" },
     { href: "/app/supplier-payments", key: "supplierPayments", icon: HandCoins, exact: false, module: "Finance" },
     { href: "/app/statements", key: "statements", icon: ScrollText, exact: false, module: "Finance" },
   ];
   /** Travel documents (passports, visas, vouchers) and their files: the Documents capability group. */
   const DOCUMENTS: readonly Item[] = [{ href: "/app/documents", key: "documents", icon: FolderOpen, exact: false, module: "Documents" }];
   const MARKETING: readonly Item[] = [{ href: "/app/marketing", key: "marketing", icon: Megaphone, exact: false, module: "Marketing" }];
   /** The company admin (FE-9): team, branches and roles; the Organization capability group. Pages read for every member of it,
    * and each form shows only with its own key (MANAGE_USERS, MANAGE_BRANCHES, MANAGE_DEPARTMENTS), which the RPC checks. */
   const ADMIN: readonly Item[] = [
     { href: "/app/admin/users", key: "adminUsers", icon: UserCog, exact: false, module: "Organization" },
     { href: "/app/admin/branches", key: "adminBranches", icon: Building2, exact: false, module: "Organization" },
     { href: "/app/admin/roles", key: "adminRoles", icon: ShieldCheck, exact: false, module: "Organization" },
   ];
   const SETTINGS: Item = { href: "/app/settings", key: "settings", icon: Settings, exact: false, module: null };

   ```
   with
   ```text

   ```

   d) replace the lines
   ```text

   const allowed = (items: readonly Item[], modules: readonly string[]) => items.filter((i) => i.module === null || modules.includes(i.module));

   /** Every section the user's modules open, in menu order: one list for the side menu, the tab bar and the command menu. */
   export const sectionsFor = (modules: readonly string[]) => [
     ...allowed(OVERVIEW, modules),
     ...allowed(CRM, modules),
     ...allowed(SERVICE_DESK, modules),
     ...allowed(BOOKING, modules),
     ...allowed(FINANCE, modules),
     ...allowed(DOCUMENTS, modules),
     ...allowed(MARKETING, modules),
     ...allowed(ADMIN, modules),
     SETTINGS,
   ];
   const isCurrent = (pathname: string | null, { href, exact }: Item) =>
     pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

   ```
   with
   ```text

   ```

   e) replace the line
   ```text
             <ChevronDown aria-hidden className={cn("transition-transform duration-200 motion-reduce:transition-none", open ? "" : "-rotate-90 rtl:rotate-90")} />
   ```
   with
   ```text
             <ChevronDown aria-hidden className={cn("transition-transform duration-200", open ? "" : "-rotate-90 rtl:rotate-90")} />
   ```

   f) replace the line
   ```text
         <SidebarGroupContent id={panel} className={open ? undefined : "hidden group-data-[collapsible=icon]:block"}>
   ```
   with
   ```text
         <SidebarGroupContent id={panel} className="fold" data-closed={open ? undefined : ""}>
   ```

   g) immediately after the line
   ```text
     const s = useTranslations("Shell");
   ```
   insert
   ```text
     const all = useTranslations();
   ```

   h) replace the lines
   ```text
     const groups = [
       { id: "overview", label: s("groupOverview"), items: allowed(OVERVIEW, modules) },
       { id: "crm", label: s("groupCrm"), items: allowed(CRM, modules) },
       { id: "service", label: t("serviceDesk"), items: allowed(SERVICE_DESK, modules) },
       { id: "booking", label: s("groupBooking"), items: allowed(BOOKING, modules) },
       { id: "finance", label: s("groupFinance"), items: allowed(FINANCE, modules) },
       { id: "documents", label: s("groupDocuments"), items: allowed(DOCUMENTS, modules) },
       { id: "marketing", label: s("groupMarketing"), items: allowed(MARKETING, modules) },
       { id: "admin", label: s("groupAdmin"), items: allowed(ADMIN, modules) },
     ].filter((g) => g.items.length > 0);
     const link = (item: Item) => {
   ```
   with
   ```text
     const link = (item: Section) => {
   ```

   i) replace the lines
   ```text
             {groups.map((g) => (
               <MenuGroup key={g.id} id={g.id} label={g.label} open={!closed.includes(g.id)} onToggle={() => toggle(g.id)}>
   ```
   with
   ```text
             {groupsFor(modules).map((g) => (
               <MenuGroup key={g.id} id={g.id} label={all(g.label)} open={!closed.includes(g.id)} onToggle={() => toggle(g.id)}>
   ```

   j) replace the line
   ```text
       "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
   ```
   with
   ```text
       "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none transition-[color,scale] active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50",
   ```

   k) replace the line
   ```text
     const entry = (item: Item, inSheet: boolean) => {
   ```
   with
   ```text
     const entry = (item: Section, inSheet: boolean) => {
   ```

   l) immediately after the line
   ```text
                   "flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
   ```
   insert
   ```text
                   "transition-colors active:bg-muted",
   ```

   m) replace the line
   ```text
         className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
   ```
   with
   ```text
         className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden"
   ```

   n) replace the line
   ```text
         <div aria-hidden data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
   ```
   with
   ```text
         <div aria-hidden data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden">
   ```

   The resulting file's Git blob is ee819955b85868479713ab263ff570e2034bf3fa.

79. Check whether `apps/web/src/components/app/page.tsx` contains `className={cn("page-rise mx-auto flex w-full flex-col gap-6 px-4 py-6 md:px-8 md:py-8", width === "wide" ? "max-w-7xl" : "max-w-3xl", className)}`; if so record Already Applied when its Git blob is e57be9880c08279d98a46f22ae5413fdecb29e13, and otherwise stop and report. Otherwise make exactly these 2 edits (the page frame), each matched once, and change nothing else:

   a) replace the line
   ```text
         className={cn("mx-auto flex w-full flex-col gap-6 px-4 py-6 md:px-8 md:py-8", width === "wide" ? "max-w-7xl" : "max-w-3xl", className)}
   ```
   with
   ```text
         className={cn("page-rise mx-auto flex w-full flex-col gap-6 px-4 py-6 md:px-8 md:py-8", width === "wide" ? "max-w-7xl" : "max-w-3xl", className)}
   ```

   b) replace the line
   ```text
       <div className={cn("rounded-xl border bg-background shadow-xs", className)} {...props}>
   ```
   with
   ```text
       <div className={cn("surface", className)} {...props}>
   ```

   The resulting file's Git blob is e57be9880c08279d98a46f22ae5413fdecb29e13.

80. Check whether `apps/web/src/components/app/theme-provider.tsx` contains `function ThemeName() {`; if so record Already Applied when its Git blob is da66130b0b43d9f75bfd708192fb60489c4b5b05, and otherwise stop and report. Otherwise make exactly these 4 edits (the theme provider), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { THEME_CLASSES } from "./themes";
   ```
   with
   ```text
   import { useLayoutEffect } from "react";
   import { useThemeName } from "@/hooks/use-theme-name";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { LIGHTING_CLASSES, THEME_KEY, THEMES } from "./themes";
   ```

   b) replace the lines
   ```text
   /**
    * Light, dark, dim, high contrast or the system's choice, kept in the browser (localStorage) and applied as a class on <html>
    * before the first paint, so a reload never flashes the other theme (next-themes).
    */
   // The server copy of the theme script runs before paint; a copy rendered on the client never runs, so it is marked a
   ```
   with
   ```text
   // The server copy of a theme script runs before paint; a copy rendered on the client never runs, so it is marked a
   ```

   c) immediately after the lines
   ```text
   const scriptProps = typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

   ```
   insert
   ```text
   const named = THEMES.slice(1).map(({ value }) => value);
   const beforePaint = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(${JSON.stringify(named)}.includes(t))document.documentElement.dataset.theme=t}catch{}`;

   /** Sets the stored theme on <html>: by script before the first paint, then on every change here or in another tab. */
   function ThemeName() {
     const [name] = useThemeName();
     const hydrated = useHydrated();
     useLayoutEffect(() => {
       if (!hydrated) return;
       const { dataset } = document.documentElement;
       if (name === THEMES[0].value) delete dataset.theme;
       else dataset.theme = name;
     }, [name, hydrated]);
     return <script {...scriptProps} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: beforePaint }} />;
   }

   /**
    * The lighting (light, dark, dim, high contrast or the system's choice: a class from next-themes) and the theme
    * (data-theme), both kept in the browser and on <html> before the first paint, so a reload never flashes another look.
    */
   ```

   d) replace the line
   ```text
       <NextThemesProvider attribute="class" themes={THEME_CLASSES} defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={scriptProps}>
   ```
   with
   ```text
       <NextThemesProvider attribute="class" themes={LIGHTING_CLASSES} defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={scriptProps}>
         <ThemeName />
   ```

   The resulting file's Git blob is da66130b0b43d9f75bfd708192fb60489c4b5b05.

81. Check whether `apps/web/src/components/app/theme-toggle.tsx` contains `import { useHydrated } from "@/hooks/use-hydrated";`; if so record Already Applied when its Git blob is cd4d2c3fc52e5b7ec557b1e2a7022b7ac0301b1d, and otherwise stop and report. Otherwise make exactly these 9 edits (the look menu of the top bar), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useTheme } from "next-themes";
   import { useSyncExternalStore } from "react";
   ```
   with
   ```text
   import { useTheme } from "next-themes";
   ```

   b) replace the lines
   ```text
   import { THEMES } from "./themes";

   const subscribe = () => () => {};
   ```
   with
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   import { useThemeName } from "@/hooks/use-theme-name";
   import { LIGHTINGS, THEMES, type ThemeName } from "./themes";
   ```

   c) replace the lines
   ```text
    * The look picker in the top bar: light, dark, dim, high contrast or the device's own choice (G2). The stored choice is
    * unknown on the server, so no item is marked until the page has hydrated; the trigger's icon and label are fixed, so the
    * server and the first client render agree.
   ```
   with
   ```text
    * The look picker in the top bar, two choices in one menu: the theme, and the lighting it is shown in (G2, G28). The
    * menu stays open on a choice and the page beside it stays live, so looks can be compared. The stored choices are
    * unknown on the server, so no item is marked until the page has hydrated; the trigger's icon and label are fixed, so
    * the server and the first client render agree.
   ```

   d) replace the lines
   ```text
     const { theme, setTheme } = useTheme();
     const shell = useTranslations("Shell");
   ```
   with
   ```text
     const { theme: lighting, setTheme: setLighting } = useTheme();
     const [name, setName] = useThemeName();
   ```

   e) replace the lines
   ```text
     const hydrated = useSyncExternalStore(
       subscribe,
       () => true,
       () => false,
     );
     const label = shell("theme");
   ```
   with
   ```text
     const hydrated = useHydrated();
     const label = t("title");
   ```

   f) replace the line
   ```text
       <DropdownMenu>
   ```
   with
   ```text
       <DropdownMenu modal={false}>
   ```

   g) replace the lines
   ```text
         <DropdownMenuContent align="end" className="min-w-44">
           <DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
           <DropdownMenuSeparator />
           <DropdownMenuRadioGroup value={hydrated ? (theme ?? "system") : ""} onValueChange={setTheme}>
   ```
   with
   ```text
         <DropdownMenuContent align="end" className="min-w-48">
           <DropdownMenuRadioGroup aria-label={t("theme")} value={hydrated ? name : ""} onValueChange={(value) => setName(value as ThemeName)}>
             <DropdownMenuLabel aria-hidden>{t("theme")}</DropdownMenuLabel>
   ```

   h) replace the line
   ```text
               <DropdownMenuRadioItem key={value} value={value} data-testid={`theme-${value}`}>
   ```
   with
   ```text
               <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen} data-testid={`theme-${value}`}>
                 <Icon aria-hidden />
                 {t(value)}
               </DropdownMenuRadioItem>
             ))}
           </DropdownMenuRadioGroup>
           <DropdownMenuSeparator />
           <DropdownMenuRadioGroup aria-label={t("lighting")} value={hydrated ? (lighting ?? "system") : ""} onValueChange={setLighting}>
             <DropdownMenuLabel aria-hidden>{t("lighting")}</DropdownMenuLabel>
             {LIGHTINGS.map(({ value, icon: Icon }) => (
               <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen} data-testid={`lighting-${value}`}>
   ```

   i) immediately after the lines
   ```text
     );
   }
   ```
   insert
   ```text

   const keepOpen = (event: Event) => event.preventDefault();
   ```

   The resulting file's Git blob is cd4d2c3fc52e5b7ec557b1e2a7022b7ac0301b1d.

82. Check whether `apps/web/src/components/app/themes.ts` contains `export const LIGHTINGS = [`; if so record Already Applied when its Git blob is 8d764d8fc04396238a3bf3aaf972e378ecc2a45f, and otherwise stop and report. Otherwise make exactly these 7 edits (the list of themes and lightings), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Contrast, Monitor, Moon, MoonStar, Sun, type LucideIcon } from "lucide-react";
   ```
   with
   ```text
   import { Blend, Contrast, LayoutGrid, Monitor, Moon, MoonStar, Shapes, Sparkles, Sun, type LucideIcon } from "lucide-react";
   ```

   b) replace the line
   ```text
    * The looks a user can pick (G2, owner 2026-12-05: more than light and dark). Each is a class next-themes sets on
   ```
   with
   ```text
    * The lightings a user can pick (G2, owner 2026-12-05: more than light and dark). Each is a class next-themes sets on
   ```

   c) replace the line
   ```text
   export const THEMES: readonly { value: "light" | "dark" | "dim" | "contrast" | "system"; icon: LucideIcon }[] = [
   ```
   with
   ```text
   export const LIGHTINGS = [
   ```

   d) replace the lines
   ```text
     { value: "system", icon: Monitor },
   ];
   ```
   with
   ```text
     { value: "system", icon: Monitor },
   ] as const satisfies readonly { value: string; icon: LucideIcon }[];

   export type LightingName = (typeof LIGHTINGS)[number]["value"];
   ```

   e) replace the line
   ```text
   export const THEME_CLASSES = ["light", "dark", "dim", "contrast"];
   ```
   with
   ```text
   export const LIGHTING_CLASSES = ["light", "dark", "dim", "contrast"];
   ```

   f) replace the line
   ```text
   /** True when the resolved look is one of the dark ones. */
   ```
   with
   ```text
   /** True when the resolved lighting is one of the dark ones. */
   ```

   g) immediately after the lines
   ```text
     return resolved === "dark" || resolved === "dim";
   }
   ```
   insert
   ```text

   /**
    * The themes (G28, owner 2026-12-16: a choice apart from the lighting, up to four). Each is the data-theme on <html>
    * that globals.css styles in every lighting but high contrast, which looks the same in all of them; the first is the
    * default and needs no attribute. Owner 2026-12-18: each one a distinct, modern design language (Fluent, Glass,
    * Material, Graphite), checked by the fingerprint test in e2e/themes.spec.ts.
    */
   export const THEMES = [
     { value: "fluent", icon: LayoutGrid },
     { value: "glass", icon: Sparkles },
     { value: "material", icon: Shapes },
     { value: "graphite", icon: Blend },
   ] as const satisfies readonly { value: string; icon: LucideIcon }[];

   export type ThemeName = (typeof THEMES)[number]["value"];

   export const THEME_KEY = "orvion.theme";
   ```

   The resulting file's Git blob is 8d764d8fc04396238a3bf3aaf972e378ecc2a45f.

83. Check whether `apps/web/src/components/auth/auth-shell.tsx` contains `<Card className="w-full max-w-sm rounded-2xl">`; if so record Already Applied when its Git blob is e2078c47236fc08b6d1273af7849bcad53d3919f, and otherwise stop and report. Otherwise make exactly this one edit (the frame of the sign-in steps), each matched once, and change nothing else:

   a) replace the line
   ```text
           <Card className="w-full max-w-sm rounded-2xl shadow-lg">
   ```
   with
   ```text
           <Card className="w-full max-w-sm rounded-2xl">
   ```

   The resulting file's Git blob is e2078c47236fc08b6d1273af7849bcad53d3919f.

84. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `export function EndForm({ of, userId, assignmentId, label }: { of: "role" | "placement"; userId: string; assignmentId: string; label: string }) {`; if so record Already Applied when its Git blob is e23e95bb9bb934a6d233bafad9ce5dbab8e2f6d3, and otherwise stop and report. Otherwise make exactly these 11 edits (the company admin forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { assignRole, createBranch, createDepartment, createMember, placeMember, revokeRole, savePermissions, type SecurityAction, userSecurity } from "@/app/actions/admin";
   ```
   with
   ```text
   import {
     assignRole,
     createBranch,
     createDepartment,
     createMember,
     endPlacement,
     placeMember,
     revokeRole,
     savePermissions,
     type SecurityAction,
     setStructureActive,
     updateBranch,
     updateDepartment,
     updateMember,
     userSecurity,
   } from "@/app/actions/admin";
   ```

   b) replace the line
   ```text
   type Structure = { id: string; name: string; departments: { id: string; name: string }[] }[];
   ```
   with
   ```text
   /** The branches and departments a form may name; `whole` where the viewer may also name the branch itself. */
   type Structure = { id: string; name: string; whole: boolean; departments: { id: string; name: string }[] }[];
   ```

   c) replace the line
   ```text
   const FORM = "rounded-xl border bg-background p-4 shadow-xs sm:p-6";
   ```
   with
   ```text
   const FORM = "surface p-4 sm:p-6";
   ```

   d) replace the line
   ```text
   export function RoleAssignForm({ userId, since, roles, structure }: { userId: string; since: string; roles: string[]; structure: Structure }) {
   ```
   with
   ```text
   export function RoleAssignForm({ userId, since, roles, structure, wholeCompany }: { userId: string; since: string; roles: string[]; structure: Structure; wholeCompany: boolean }) {
   ```

   e) replace the lines
   ```text
               <NativeSelect id="scope" name="scope" required defaultValue={v?.scope ?? "tenant"} className="w-full" aria-describedby="scope-hint">
                 <NativeSelectOption value="tenant">{t("scopeTenant")}</NativeSelectOption>
   ```
   with
   ```text
               <NativeSelect id="scope" name="scope" required defaultValue={v?.scope ?? (wholeCompany ? "tenant" : "")} className="w-full" aria-describedby="scope-hint">
                 {wholeCompany ? (
                   <NativeSelectOption value="tenant">{t("scopeTenant")}</NativeSelectOption>
                 ) : (
                   <NativeSelectOption value="" disabled>
                     {c("choose")}
                   </NativeSelectOption>
                 )}
   ```

   f) replace the line
   ```text
                     <NativeSelectOption value={`branch:${b.id}`}>{t("scopeBranch", { branch: b.name })}</NativeSelectOption>
   ```
   with
   ```text
                     {b.whole ? <NativeSelectOption value={`branch:${b.id}`}>{t("scopeBranch", { branch: b.name })}</NativeSelectOption> : null}
   ```

   g) replace the lines
   ```text
   /** Ending one live grant (revoke_user_role); the grant stays on record with its end. */
   export function RoleRevokeForm({ userId, assignmentId, label }: { userId: string; assignmentId: string; label: string }) {
   ```
   with
   ```text
   /** Ending one live role or one open placement (revoke_user_role, end_user_branch); both stay on record with their end. */
   export function EndForm({ of, userId, assignmentId, label }: { of: "role" | "placement"; userId: string; assignmentId: string; label: string }) {
   ```

   h) replace the line
   ```text
     const [state, action, pending] = useActionState(revokeRole, undefined);
   ```
   with
   ```text
     const [state, action, pending] = useActionState(of === "role" ? revokeRole : endPlacement, undefined);
   ```

   i) replace the line
   ```text
       <form action={action} aria-label={t("revokeLabel", { role: label })} className="flex flex-col items-start gap-2">
   ```
   with
   ```text
       <form action={action} aria-label={of === "role" ? t("revokeLabel", { role: label }) : t("endPlacementLabel", { place: label })} className="flex flex-col items-start gap-2">
   ```

   j) replace the line
   ```text
                     <NativeSelectOption value={b.id}>{t("wholeBranch", { branch: b.name })}</NativeSelectOption>
   ```
   with
   ```text
                     {b.whole ? <NativeSelectOption value={b.id}>{t("wholeBranch", { branch: b.name })}</NativeSelectOption> : null}
   ```

   k) immediately after the lines
   ```text
             {pending ? c("pending") : t("createDepartment")}
           </Button>
         </FieldGroup>
       </form>
     );
   }
   ```
   insert
   ```text

   /** A member's name and phone (update_tenant_user). */
   export function MemberEditForm({ userId, fullName, phone }: { userId: string; fullName: string; phone: string | null }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(updateMember, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("editMember")} className="flex flex-col gap-4">
         <Hidden userId={userId} />
         <WriteAlert error={state?.error} />
         <div className="grid gap-4 sm:grid-cols-2">
           <Field>
             <FieldLabel htmlFor="fullName">{t("fullName")}</FieldLabel>
             <Input id="fullName" name="fullName" maxLength={200} required autoComplete="off" defaultValue={v?.fullName ?? fullName} />
           </Field>
           <Field>
             <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
             <Input id="phone" name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" aria-describedby="phone-hint" defaultValue={v?.phone ?? phone ?? ""} />
             <FieldDescription id="phone-hint">{t("keepHint")}</FieldDescription>
           </Field>
         </div>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("saveChanges")}
         </Button>
       </form>
     );
   }

   /** A branch's name, phone and address (update_branch). One page holds one form per branch, so each id ends in the branch's. */
   export function BranchEditForm({ branch }: { branch: { id: string; name: string; primary_phone: string | null; address: string | null } }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(updateBranch, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const at = (field: string) => `${field}-${branch.id}`;
     return (
       <form action={action} aria-label={t("editNamed", { name: branch.name })} className="flex flex-col gap-4">
         <Hidden />
         <input type="hidden" name="branchId" value={branch.id} />
         <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("branchDuplicate") : undefined} />
         <Field>
           <FieldLabel htmlFor={at("branchName")}>{t("branchName")}</FieldLabel>
           <Input id={at("branchName")} name="branchName" maxLength={200} required autoComplete="off" defaultValue={v?.branchName ?? branch.name} />
         </Field>
         <div className="grid gap-4 sm:grid-cols-2">
           <Field>
             <FieldLabel htmlFor={at("phone")}>{t("phone")}</FieldLabel>
             <Input id={at("phone")} name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" aria-describedby={at("keep")} defaultValue={v?.phone ?? branch.primary_phone ?? ""} />
           </Field>
           <Field>
             <FieldLabel htmlFor={at("address")}>{t("address")}</FieldLabel>
             <Input id={at("address")} name="address" maxLength={500} autoComplete="off" aria-describedby={at("keep")} defaultValue={v?.address ?? branch.address ?? ""} />
           </Field>
         </div>
         <FieldDescription id={at("keep")}>{t("keepHint")}</FieldDescription>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("saveChanges")}
         </Button>
       </form>
     );
   }

   /** A department's name and type (update_department), one form per department as above. */
   export function DepartmentEditForm({ department, departmentTypes }: { department: { id: string; name: string; department_type_code: string }; departmentTypes: string[] }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(updateDepartment, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const at = (field: string) => `${field}-${department.id}`;
     return (
       <form action={action} aria-label={t("editNamed", { name: department.name })} className="flex flex-col gap-4">
         <Hidden />
         <input type="hidden" name="departmentId" value={department.id} />
         <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("departmentDuplicate") : undefined} />
         <div className="grid gap-4 sm:grid-cols-2">
           <Field>
             <FieldLabel htmlFor={at("departmentName")}>{t("departmentName")}</FieldLabel>
             <Input id={at("departmentName")} name="departmentName" maxLength={200} required autoComplete="off" defaultValue={v?.departmentName ?? department.name} />
           </Field>
           <CodeSelect
             id={at("departmentType")}
             name="departmentType"
             label={t("departmentType")}
             group="departmentType"
             codes={departmentTypes}
             required
             value={v?.departmentType ?? department.department_type_code}
           />
         </div>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("saveChanges")}
         </Button>
       </form>
     );
   }

   /** Closing or reopening a branch or department, with what that changes said beside the button. */
   export function StructureActiveForm({ kind, id, name, active }: { kind: "branch" | "department"; id: string; name: string; active: boolean }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(setStructureActive, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t(active ? "closeNamed" : "reopenNamed", { name })} className="flex flex-col items-start gap-3 border-t pt-4">
         <Hidden />
         <input type="hidden" name="kind" value={kind} />
         <input type="hidden" name="id" value={id} />
         <input type="hidden" name="active" value={String(!active)} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{active ? t(kind === "branch" ? "closeBranchHint" : "closeDepartmentHint") : t("reopenHint")}</p>
         <Button type="submit" variant={active ? "destructive" : "outline"} size="sm" disabled={!hydrated || pending}>
           {pending ? c("pending") : t(active ? "close" : "reopen")}
         </Button>
       </form>
     );
   }
   ```

   The resulting file's Git blob is e23e95bb9bb934a6d233bafad9ce5dbab8e2f6d3.

85. Check whether `apps/web/src/components/crm/board.tsx` contains `"flex w-72 shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-[opacity,box-shadow,background-color] duration-150",`; if so record Already Applied when its Git blob is 247a419e829940f5a3e507a2f443f25b3468ba3b, and otherwise stop and report. Otherwise make exactly these 2 edits (the pipeline board), each matched once, and change nothing else:

   a) replace the line
   ```text
           "flex w-72 shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-[opacity,box-shadow,background-color] duration-150 motion-reduce:transition-none",
   ```
   with
   ```text
           "flex w-72 shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-[opacity,box-shadow,background-color] duration-150",
   ```

   b) replace the line
   ```text
       <article className={cn("flex items-start gap-1 rounded-lg border bg-background p-3 shadow-xs", lifted && "rotate-1 shadow-lg ring-2 ring-mod")}>
   ```
   with
   ```text
       <article className={cn("surface flex items-start gap-1 p-3", lifted && "rotate-1 ring-2 ring-mod")}>
   ```

   The resulting file's Git blob is 247a419e829940f5a3e507a2f443f25b3468ba3b.

86. Check whether `apps/web/src/components/crm/booking-list.tsx` contains `import { countryName } from "@/lib/countries";`; if so record Already Applied when its Git blob is 094d0b90648199ca22088c549b646a0d38b83d40, and otherwise stop and report. Otherwise make exactly these 5 edits (the bookings list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { countryName } from "@/lib/countries";
   ```

   b) replace the line
   ```text
     const name = country ? (new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country) : null;
   ```
   with
   ```text
     const name = country ? countryName(locale, country) : null;
   ```

   c) replace the line
   ```text
                 className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```
   with
   ```text
                 className="surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```

   d) replace the line
   ```text
                     <span className="min-w-0 truncate text-sm text-muted-foreground">{row.title}</span>
   ```
   with
   ```text
                     <span dir="auto" className="min-w-0 truncate text-sm text-muted-foreground">{row.title}</span>
   ```

   e) replace the line
   ```text
       getBookingOptions(),
   ```
   with
   ```text
       getBookingOptions(locale),
   ```

   The resulting file's Git blob is 094d0b90648199ca22088c549b646a0d38b83d40.

87. Check whether `apps/web/src/components/crm/busy.tsx` contains `export function Busy({ className = "h-40 surface" }: { className?: string }) {`; if so record Already Applied when its Git blob is 0d2960e3cf9a9f4aeae8bd2dfe0f1a509e762d6a, and otherwise stop and report. Otherwise make exactly this one edit (the loading block), each matched once, and change nothing else:

   a) replace the line
   ```text
   export function Busy({ className = "h-40 rounded-lg border bg-background" }: { className?: string }) {
   ```
   with
   ```text
   export function Busy({ className = "h-40 surface" }: { className?: string }) {
   ```

   The resulting file's Git blob is 0d2960e3cf9a9f4aeae8bd2dfe0f1a509e762d6a.

88. Check whether `apps/web/src/components/crm/customer-picker.tsx` contains `className="surface-row flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"`; if so record Already Applied when its Git blob is 22d5d7ba85b4b0ae2f85140ea73fc514a1e1b2a5, and otherwise stop and report. Otherwise make exactly this one edit (the customer picker), each matched once, and change nothing else:

   a) replace the line
   ```text
                   className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset"
   ```
   with
   ```text
                   className="surface-row flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"
   ```

   The resulting file's Git blob is 22d5d7ba85b4b0ae2f85140ea73fc514a1e1b2a5.

89. Check whether `apps/web/src/components/crm/desk-forms.tsx` contains `<form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">`; if so record Already Applied when its Git blob is 994c7a1f6ae32ea7bd26579c6330f305e6fa3db2, and otherwise stop and report. Otherwise make exactly these 5 edits (the service desk forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
   ```
   with
   ```text
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
   ```

   b) replace the line
   ```text
       <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
   ```
   with
   ```text
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
   ```

   c) replace the line
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs">
   ```
   with
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">
   ```

   d) replace the line
   ```text
     if (!maySend || closed) return <p className="rounded-xl border border-dashed bg-background/60 p-4 text-sm text-muted-foreground">{t(closed ? "closedNote" : "noSendKey")}</p>;
   ```
   with
   ```text
     if (!maySend || closed) return <p className="rounded-xl border border-dashed bg-surface p-4 text-sm text-muted-foreground">{t(closed ? "closedNote" : "noSendKey")}</p>;
   ```

   e) replace the line
   ```text
       <form action={action} aria-label={t("send")} className="rounded-xl border bg-background p-4 shadow-xs">
   ```
   with
   ```text
       <form action={action} aria-label={t("send")} className="surface p-4">
   ```

   The resulting file's Git blob is 994c7a1f6ae32ea7bd26579c6330f305e6fa3db2.

90. Check whether `apps/web/src/components/crm/desk-list.tsx` contains `"surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5";`; if so record Already Applied when its Git blob is a30059460ffc74ee0671aeb6dc140fa03c7f3a27, and otherwise stop and report. Otherwise make exactly this one edit (the service desk lists), each matched once, and change nothing else:

   a) replace the line
   ```text
     "relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5";
   ```
   with
   ```text
     "surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5";
   ```

   The resulting file's Git blob is a30059460ffc74ee0671aeb6dc140fa03c7f3a27.

91. Check whether `apps/web/src/components/crm/display.tsx` contains `* An amount in its currency when one is known; a bare number otherwise, so no currency is ever guessed. The space beside`; if so record Already Applied when its Git blob is 787b74d82444e36e1b1f9968d150b3293fbe4fdf, and otherwise stop and report. Otherwise make exactly these 4 edits (the shared record display parts), each matched once, and change nothing else:

   a) replace the line
   ```text
   /** An amount in its currency when one is known; a bare number otherwise, so no currency is ever guessed. */
   ```
   with
   ```text
   /**
    * An amount in its currency when one is known; a bare number otherwise, so no currency is ever guessed. The space beside
    * the currency is an ordinary one, so a narrow card breaks the line there and never inside the currency's own letters.
    */
   ```

   b) replace the line
   ```text
     return currency ? format.number(value, { style: "currency", currency }) : format.number(value);
   ```
   with
   ```text
     return currency ? format.number(value, { style: "currency", currency }).replace(/\u00a0/g, " ") : format.number(value);
   ```

   c) replace the line
   ```text
       <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-background/60 px-4 py-10 text-center">
   ```
   with
   ```text
       <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface px-4 py-10 text-center">
   ```

   d) replace the line
   ```text
       <dl className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-xl border bg-background p-5 text-sm shadow-xs sm:grid-cols-2">
   ```
   with
   ```text
       <dl className="grid grid-cols-1 gap-x-8 gap-y-4 surface p-5 text-sm sm:grid-cols-2">
   ```

   The resulting file's Git blob is 787b74d82444e36e1b1f9968d150b3293fbe4fdf.

92. Check whether `apps/web/src/components/crm/filter-links.tsx` contains `? "rounded-md px-3 text-muted-foreground hover:text-foreground aria-[current]:bg-field aria-[current]:text-foreground aria-[current]:shadow-sm"`; if so record Already Applied when its Git blob is 0d6fee0aaf844e4d0a9690feeb1e765522b316d3, and otherwise stop and report. Otherwise make exactly this one edit (the list filter links), each matched once, and change nothing else:

   a) replace the lines
   ```text
                 ? "rounded-md px-3 text-muted-foreground hover:text-foreground aria-[current]:bg-background aria-[current]:text-foreground aria-[current]:shadow-sm"
                 : "rounded-full border bg-background px-3 text-muted-foreground hover:border-foreground/20 hover:text-foreground aria-[current]:border-mod/40 aria-[current]:bg-mod/10 aria-[current]:text-foreground",
   ```
   with
   ```text
                 ? "rounded-md px-3 text-muted-foreground hover:text-foreground aria-[current]:bg-field aria-[current]:text-foreground aria-[current]:shadow-sm"
                 : "rounded-full border bg-field px-3 text-muted-foreground hover:border-foreground/20 hover:text-foreground aria-[current]:border-mod/40 aria-[current]:bg-mod/10 aria-[current]:text-foreground",
   ```

   The resulting file's Git blob is 0d6fee0aaf844e4d0a9690feeb1e765522b316d3.

93. Check whether `apps/web/src/components/crm/finance-forms.tsx` contains `const FORM = "surface p-4 sm:p-6";`; if so record Already Applied when its Git blob is 791aadea6035f17364c4ed618632a5d1e2ff4d4b, and otherwise stop and report. Otherwise make exactly these 5 edits (the finance forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   const FORM = "rounded-xl border bg-background p-4 shadow-xs sm:p-6";
   ```
   with
   ```text
   const FORM = "surface p-4 sm:p-6";
   ```

   b) replace the line
   ```text
    * so the required reason never blocks the issue button.
   ```
   with
   ```text
    * so the required reason never blocks the issue button. The page passes mayVoid only while no payment is on the invoice:
    * the database refuses that void (guard_invoice_void).
   ```

   c) replace the line
   ```text
     const canVoid = mayVoid && from !== "voided" && from !== "paid";
   ```
   with
   ```text
     const canVoid = mayVoid && from !== "voided";
   ```

   d) replace the line
   ```text
       <section aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs" data-print="hide">
   ```
   with
   ```text
       <section aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
   ```

   e) replace the line
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs" data-print="hide">
   ```
   with
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
   ```

   The resulting file's Git blob is 791aadea6035f17364c4ed618632a5d1e2ff4d4b.

94. Check whether `apps/web/src/components/crm/finance-list.tsx` contains `"surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5";`; if so record Already Applied when its Git blob is 4c9be5b9ad13998ed03ef70c6ba2fe00fbdc167b, and otherwise stop and report. Otherwise make exactly this one edit (the finance lists), each matched once, and change nothing else:

   a) replace the line
   ```text
     "relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5";
   ```
   with
   ```text
     "surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5";
   ```

   The resulting file's Git blob is 4c9be5b9ad13998ed03ef70c6ba2fe00fbdc167b.

95. Check whether `apps/web/src/components/crm/import-form.tsx` contains `<form action={action} aria-label={t("form")} className="surface p-4">`; if so record Already Applied when its Git blob is 97b4f7406c1ace01729561825a7fc2e5811c9bf6, and otherwise stop and report. Otherwise make exactly this one edit (the CSV import form), each matched once, and change nothing else:

   a) replace the line
   ```text
         <form action={action} aria-label={t("form")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
         <form action={action} aria-label={t("form")} className="surface p-4">
   ```

   The resulting file's Git blob is 97b4f7406c1ace01729561825a7fc2e5811c9bf6.

96. Check whether `apps/web/src/components/crm/lead-list.tsx` contains `className="surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5"`; if so record Already Applied when its Git blob is 0f9843caca4edbf48d89e078182f3995ac86b4ac, and otherwise stop and report. Otherwise make exactly this one edit (the leads list), each matched once, and change nothing else:

   a) replace the line
   ```text
                 className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```
   with
   ```text
                 className="surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```

   The resulting file's Git blob is 0f9843caca4edbf48d89e078182f3995ac86b4ac.

97. Check whether `apps/web/src/components/crm/quotation-list.tsx` contains `className="surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5"`; if so record Already Applied when its Git blob is 33be3ca048cde05d5a56282be05ecd4da33c9597, and otherwise stop and report. Otherwise make exactly this one edit (the quotations list), each matched once, and change nothing else:

   a) replace the line
   ```text
               className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```
   with
   ```text
               className="surface-row flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5"
   ```

   The resulting file's Git blob is 33be3ca048cde05d5a56282be05ecd4da33c9597.

98. Check whether `apps/web/src/components/crm/task-list.tsx` contains `<li key={task.id} data-testid="task-row" data-status={task.task_status_code} className="flex flex-col gap-3 surface p-3 sm:p-4">`; if so record Already Applied when its Git blob is 5cfdfe7920651ad29542ac5cbd558664bf0c0b5c, and otherwise stop and report. Otherwise make exactly this one edit (the tasks list), each matched once, and change nothing else:

   a) replace the line
   ```text
             <li key={task.id} data-testid="task-row" data-status={task.task_status_code} className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:p-4">
   ```
   with
   ```text
             <li key={task.id} data-testid="task-row" data-status={task.task_status_code} className="flex flex-col gap-3 surface p-3 sm:p-4">
   ```

   The resulting file's Git blob is 5cfdfe7920651ad29542ac5cbd558664bf0c0b5c.

99. Check whether `apps/web/src/components/crm/timeline.tsx` contains `<ol className="flex flex-col surface">{row(latest)}</ol>`; if so record Already Applied when its Git blob is 736ef2c5165c2745222ea111bed84b05cb9541af, and otherwise stop and report. Otherwise make exactly these 2 edits (the record timeline), each matched once, and change nothing else:

   a) replace the line
   ```text
           {e.reason ? <span className="text-muted-foreground">{codeLabel(t, "closureReason", e.reason)}</span> : null}
   ```
   with
   ```text
           {e.reason ? <span className="text-muted-foreground">{codeLabel(t, e.entity_type === "refund" ? "refundReason" : "closureReason", e.reason)}</span> : null}
   ```

   b) replace the line
   ```text
         <ol className="flex flex-col rounded-lg border bg-background">{row(latest)}</ol>
   ```
   with
   ```text
         <ol className="flex flex-col surface">{row(latest)}</ol>
   ```

   The resulting file's Git blob is 736ef2c5165c2745222ea111bed84b05cb9541af.

100. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `export type BookingFormOptions = { places: Place[]; defaultPlace: string | null; countries: Country[] };`; if so record Already Applied when its Git blob is fa11a35b0677d219a73fcc0a89feaf3d1b17b79c, and otherwise stop and report. Otherwise make exactly these 20 edits (the CRM write forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useFormatter, useLocale, useTranslations } from "next-intl";
   import { useActionState, useMemo } from "react";
   import { useHydrated } from "@/hooks/use-hydrated";
   import {
     addContactMethod,
     addCustomerNote,
     addBookingItem,
     addPassenger,
     addQuotationItem,
     advanceBooking,
     advanceBookingItem,
     advanceCampaign,
     advanceQuotation,
     advanceTask,
     assignLead,
     assignTask,
     claimMembership,
     convertLead,
     createBooking,
     createCampaign,
     createCustomer,
     createLead,
     createQuotation,
     createSupplier,
     createTask,
     distributeLeads,
     mergeCustomer,
     moveLead,
     recordConsent,
     recordConversion,
     recordInteraction,
     uploadDocument,
     addDocumentVersion,
     archiveDocument,
     setDocumentHold,
     reassignBookingItem,
     correctManifest,
     linkInternalSupplier,
     markNotificationsRead,
     requestFinanceApproval,
     reviewFinanceApproval,
     withdrawFinanceApproval,
     addServiceDetail,
     removeServiceDetail,
   } from "@/app/actions/crm";
   import { Disclosure, GroupTitle } from "@/components/app/disclosure";
   import { codeLabel } from "@/components/crm/display";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { Textarea } from "@/components/ui/textarea";
   import { Link } from "@/i18n/navigation";
   import { DOCUMENT_ACCEPT } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { Check as CheckMark, Plus } from "lucide-react";
   import { useFormatter, useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { useHydrated } from "@/hooks/use-hydrated";
   import {
     addContactMethod,
     addCustomerNote,
     addBookingItem,
     addPassenger,
     addQuotationItem,
     advanceBooking,
     advanceBookingItem,
     advanceCampaign,
     advanceQuotation,
     advanceTask,
     assignLead,
     assignTask,
     claimMembership,
     convertLead,
     createBooking,
     createCampaign,
     createCustomer,
     createLead,
     createQuotation,
     createSupplier,
     createTask,
     distributeLeads,
     mergeCustomer,
     moveCustomerBranch,
     moveLead,
     recordConsent,
     recordConversion,
     recordInteraction,
     uploadDocument,
     addDocumentVersion,
     archiveDocument,
     setDocumentHold,
     reassignBookingItem,
     correctManifest,
     linkInternalSupplier,
     markNotificationsRead,
     requestFinanceApproval,
     reviewFinanceApproval,
     withdrawFinanceApproval,
     addServiceDetail,
     removeServiceDetail,
     setTag,
   } from "@/app/actions/crm";
   import { Disclosure, GroupTitle } from "@/components/app/disclosure";
   import { codeLabel } from "@/components/crm/display";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Badge } from "@/components/ui/badge";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { Textarea } from "@/components/ui/textarea";
   import { Link } from "@/i18n/navigation";
   import { DOCUMENT_ACCEPT } from "@/lib/crm-forms";
   import type { Country } from "@/lib/countries";
   ```

   b) replace the line
   ```text
       <form action={action} aria-label={t("write.logInteraction")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("write.logInteraction")} className="surface p-4">
   ```

   c) replace the line
   ```text
       <form action={action} aria-label={t("work.close")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("work.close")} className="surface p-4">
   ```

   d) replace the line
   ```text
       <form action={action} aria-label={label} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={label} className="surface p-4">
   ```

   e) replace the line
   ```text
       <form action={action} aria-label={t("merge.title")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("merge.title")} className="surface p-4">
   ```

   f) replace the lines
   ```text
   export function CodeSelect({ id, label, group, codes, value, required, empty }: { id: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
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
    * The customer, note and consent forms each carry their own idempotency key, made by their page: a resend of a write
    * that went through returns the row it made rather than writing a second. A key is never shared between two forms,
    * because the database refuses the same key for a different request.
    */
   export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createCustomer, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const duplicates = state?.duplicates ?? [];
     return (
       <form action={action} aria-label={t("write.newCustomer")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           {duplicates.length ? (
             <section aria-labelledby="duplicates-title" data-testid="duplicates" className="flex flex-col gap-2 rounded-lg border bg-background p-4 text-sm">
   ```
   with
   ```text
   /** `name` only where one page repeats the form per record, so ids stay unique while the action reads the same field. */
   export function CodeSelect({ id, name = id, label, group, codes, value, required, empty }: { id: string; name?: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
     const t = useTranslations("Crm");
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={name} required={required} defaultValue={value ?? ""} className="w-full">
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
    * The customer, note and consent forms each carry their own idempotency key, made by their page: a resend of a write
    * that went through returns the row it made rather than writing a second. A key is never shared between two forms,
    * because the database refuses the same key for a different request.
    */
   export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createCustomer, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const duplicates = state?.duplicates ?? [];
     return (
       <form action={action} aria-label={t("write.newCustomer")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           {duplicates.length ? (
             <section aria-labelledby="duplicates-title" data-testid="duplicates" className="flex flex-col gap-2 surface p-4 text-sm">
   ```

   g) replace the lines
   ```text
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
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addContact")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addCustomerNote, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.addNote")} className="rounded-lg border bg-background p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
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
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addNote")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConsent, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.recordConsent")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("write.addContact")} className="surface p-4">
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
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addContact")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The branch a customer belongs to; only holders of VIEW_ALL_BRANCHES may move one, and only to an open branch. */
   export function CustomerBranchForm({ customerId, branchId, branches }: { customerId: string; branchId: string | null; branches: { id: string; name: string }[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveCustomerBranch, undefined);
     const hydrated = useHydrated();
     const others = branches.filter((b) => b.id !== branchId);
     return (
       <form action={action} aria-label={t("write.moveBranch")} className="flex flex-col gap-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("write.moveBranchHint")}</p>
         <Field>
           <FieldLabel htmlFor="branchId">{t("write.newBranch")}</FieldLabel>
           <NativeSelect id="branchId" name="branchId" required defaultValue={state?.values.branchId ?? ""} className="w-full sm:w-80">
             <NativeSelectOption value="" disabled>
               {t("write.choose")}
             </NativeSelectOption>
             {others.map((b) => (
               <NativeSelectOption key={b.id} value={b.id}>
                 {b.name}
               </NativeSelectOption>
             ))}
           </NativeSelect>
         </Field>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : t("write.moveBranch")}
         </Button>
       </form>
     );
   }

   /**
    * A customer's or a lead's tags. Whoever may change them sees every tag as a button, pressed when it is on; everyone
    * else sees the ones that are on.
    */
   export function Tags({ on, id, tags, codes, mayChange }: { on: "customer" | "lead"; id: string; tags: string[]; codes: string[]; mayChange: boolean }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(setTag, undefined);
     const hydrated = useHydrated();
     // A tag that is on but no longer offered can still be taken off.
     const all = [...codes, ...tags.filter((tag) => !codes.includes(tag))];
     if (!mayChange) {
       return tags.length === 0 ? (
         <p className="text-sm text-muted-foreground">{t("noTags")}</p>
       ) : (
         <ul aria-label={t("tags")} className="flex flex-wrap gap-2">
           {tags.map((tag) => (
             <li key={tag}>
               <Badge variant="secondary">{codeLabel(t, "tag", tag)}</Badge>
             </li>
           ))}
         </ul>
       );
     }
     return (
       <form action={action} aria-label={t("tags")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="on" value={on} />
         <input type="hidden" name="id" value={id} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {all.map((tag) => {
             const isOn = tags.includes(tag);
             return (
               <Button key={tag} type="submit" name="tag" value={`${isOn ? "remove" : "add"}:${tag}`} variant={isOn ? "default" : "outline"} size="sm" aria-pressed={isOn} disabled={!hydrated || pending} className="rounded-full">
                 {isOn ? <CheckMark aria-hidden /> : <Plus aria-hidden />}
                 {codeLabel(t, "tag", tag)}
               </Button>
             );
           })}
         </div>
       </form>
     );
   }

   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addCustomerNote, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.addNote")} className="surface p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="customerId" value={customerId} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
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
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addNote")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConsent, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("write.recordConsent")} className="surface p-4">
   ```

   h) replace the line
   ```text
       <form action={action} aria-label={t("tasks.new")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("tasks.new")} className="surface p-4">
   ```

   i) replace the lines
   ```text
     const [state, action, pending] = useActionState(createCampaign, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
     const [state, action, pending] = useActionState(createCampaign, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4">
   ```

   j) replace the line
   ```text
       <form action={action} aria-label={t("recordTitle")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("recordTitle")} className="surface p-4">
   ```

   k) replace the lines
   ```text
     const [state, action, pending] = useActionState(createQuotation, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
   ```
   with
   ```text
     const [state, action, pending] = useActionState(createQuotation, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
   ```

   l) replace the lines
   ```text
     const [state, action, pending] = useActionState(addQuotationItem, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("addItem")} className="rounded-xl border bg-background p-4 shadow-xs">
   ```
   with
   ```text
     const [state, action, pending] = useActionState(addQuotationItem, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("addItem")} className="surface p-4">
   ```

   m) replace the lines
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="quotationId" value={quotationId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {needsItem ? <p className="text-sm text-muted-foreground">{t("sendNeedsItem")}</p> : null}
         {moves.includes("rejected") ? (
           <Field>
             <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
             <Input id="reason" name="reason" maxLength={500} autoComplete="off" defaultValue={state?.values?.reason} />
           </Field>
         ) : null}
         {moves.length ? (
           <div className="flex flex-wrap gap-2">
             {moves.map((to) => (
               <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
                 {t(`move.${to}`)}
               </Button>
             ))}
           </div>
         ) : null}
       </form>
     );
   }

   /** Country codes in the person's language, sorted by the name they read; the code is what the form sends. */
   function useCountries(codes: readonly string[]) {
     const locale = useLocale();
     return useMemo(() => {
       const names = new Intl.DisplayNames([locale], { type: "region" });
       return codes.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, locale));
     }, [codes, locale]);
   }

   /** A country select; `id` is unique on the page, `name` is the field the parser reads. */
   function CountrySelect({ id, name, label, codes, value }: { id: string; name: string; label: string; codes: readonly string[]; value?: string }) {
     const t = useTranslations("Crm.write");
     const countries = useCountries(codes);
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={name} defaultValue={value ?? ""} className="w-full">
           <NativeSelectOption value="">{t("notSpecified")}</NativeSelectOption>
           {countries.map((c) => (
             <NativeSelectOption key={c.code} value={c.code}>
               {c.name}
             </NativeSelectOption>
           ))}
         </NativeSelect>
       </Field>
     );
   }

   export type BookingFormOptions = { places: Place[]; defaultPlace: string | null; countries: string[] };

   /**
    * A new draft booking for one customer: direct, from their accepted quotation or from their lead. The reference is the
    * database's and the caller its owner; the browser sends the parties, the place, the title and the trip. It carries
    * `since`, so a resend finds the booking this user already made for them and opens it.
    */
   export function BookingForm({
     since,
     customer,
     quotation,
     lead,
     options,
   }: {
     since: string;
     customer: { id: string; full_name: string };
     quotation: { id: string; quotation_number: string } | null;
     lead: { id: string; title: string } | null;
     options: BookingFormOptions;
   }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createBooking, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
   ```
   with
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="quotationId" value={quotationId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {needsItem ? <p className="text-sm text-muted-foreground">{t("sendNeedsItem")}</p> : null}
         {moves.includes("rejected") ? (
           <Field>
             <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
             <Input id="reason" name="reason" maxLength={500} autoComplete="off" defaultValue={state?.values?.reason} />
           </Field>
         ) : null}
         {moves.length ? (
           <div className="flex flex-wrap gap-2">
             {moves.map((to) => (
               <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
                 {t(`move.${to}`)}
               </Button>
             ))}
           </div>
         ) : null}
       </form>
     );
   }

   /** A country select, named and sorted by the server; `id` is unique on the page, `name` is the field the parser reads. */
   function CountrySelect({ id, name, label, countries, value }: { id: string; name: string; label: string; countries: readonly Country[]; value?: string }) {
     const t = useTranslations("Crm.write");
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={name} defaultValue={value ?? ""} className="w-full">
           <NativeSelectOption value="">{t("notSpecified")}</NativeSelectOption>
           {countries.map((c) =>
             c.active ? (
               <NativeSelectOption key={c.code} value={c.code}>
                 {c.name}
               </NativeSelectOption>
             ) : null,
           )}
         </NativeSelect>
       </Field>
     );
   }

   export type BookingFormOptions = { places: Place[]; defaultPlace: string | null; countries: Country[] };

   /**
    * A new draft booking for one customer: direct, from their accepted quotation or from their lead. The reference is the
    * database's and the caller its owner; the browser sends the parties, the place, the title and the trip. It carries
    * `since`, so a resend finds the booking this user already made for them and opens it.
    */
   export function BookingForm({
     since,
     customer,
     quotation,
     lead,
     options,
   }: {
     since: string;
     customer: { id: string; full_name: string };
     quotation: { id: string; quotation_number: string } | null;
     lead: { id: string; title: string } | null;
     options: BookingFormOptions;
   }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createBooking, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
   ```

   n) replace the lines
   ```text
             <CountrySelect id="country" name="country" label={t("country")} codes={options.countries} value={v?.country} />
             <Field>
               <FieldLabel htmlFor="city">{t("city")}</FieldLabel>
               <Input id="city" name="city" maxLength={100} autoComplete="off" defaultValue={v?.city} />
             </Field>
           </div>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /**
    * A booking's moves (advance_booking): the server page passes only those the caller's permissions allow. Every cancel
    * needs a reason, which the database demands; the field shows whenever a cancel is offered. It carries the status the
    * page showed, so a move on a booking that changed meanwhile is refused as stale.
    */
   export function BookingMoves({ bookingId, from, moves }: { bookingId: string; from: string; moves: readonly string[] }) {
     const t = useTranslations("Bookings");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceBooking, undefined);
     const hydrated = useHydrated();
     if (!moves.length) return null;
     const tone = (to: string) => (to === "cancelled" || to === "void" || to === "refunded" ? "destructive" : to === "reissue" ? "outline" : "default");
     return (
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="bookingId" value={bookingId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {moves.includes("cancelled") ? (
           <Field>
             <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
             <Input id="reason" name="reason" maxLength={500} autoComplete="off" aria-describedby="reason-hint" defaultValue={state?.values?.reason} />
             <FieldDescription id="reason-hint">{t("reasonHint")}</FieldDescription>
           </Field>
         ) : null}
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
               {t(`move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   /**
    * A service on a booking: what it is, what it costs and sells for in the company's currency, who supplies it and
    * whether finance must approve it before work starts. The database refuses a completed or cancelled booking.
    */
   export function BookingItemForm({ bookingId, since, services, currency, suppliers }: { bookingId: string; since: string; services: string[]; currency: string; suppliers: { id: string; name: string }[] }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addBookingItem, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("addItem")} className="rounded-xl border bg-background p-4 shadow-xs">
   ```
   with
   ```text
             <CountrySelect id="country" name="country" label={t("country")} countries={options.countries} value={v?.country} />
             <Field>
               <FieldLabel htmlFor="city">{t("city")}</FieldLabel>
               <Input id="city" name="city" maxLength={100} autoComplete="off" defaultValue={v?.city} />
             </Field>
           </div>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /**
    * A booking's moves (advance_booking): the server page passes only those the caller's permissions allow. Every cancel
    * needs a reason, which the database demands; the field shows whenever a cancel is offered. It carries the status the
    * page showed, so a move on a booking that changed meanwhile is refused as stale.
    */
   export function BookingMoves({ bookingId, from, moves }: { bookingId: string; from: string; moves: readonly string[] }) {
     const t = useTranslations("Bookings");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceBooking, undefined);
     const hydrated = useHydrated();
     if (!moves.length) return null;
     const tone = (to: string) => (to === "cancelled" || to === "void" || to === "refunded" ? "destructive" : to === "reissue" ? "outline" : "default");
     return (
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="bookingId" value={bookingId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {moves.includes("cancelled") ? (
           <Field>
             <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
             <Input id="reason" name="reason" maxLength={500} autoComplete="off" aria-describedby="reason-hint" defaultValue={state?.values?.reason} />
             <FieldDescription id="reason-hint">{t("reasonHint")}</FieldDescription>
           </Field>
         ) : null}
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
               {t(`move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   /**
    * A service on a booking: what it is, what it costs and sells for in the company's currency, who supplies it and
    * whether finance must approve it before work starts. The database refuses a completed or cancelled booking.
    */
   export function BookingItemForm({ bookingId, since, services, currency, suppliers }: { bookingId: string; since: string; services: string[]; currency: string; suppliers: { id: string; name: string }[] }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addBookingItem, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("addItem")} className="surface p-4">
   ```

   o) replace the lines
   ```text
    * database demands. A service waiting for finance cannot start; the form says so and leaves the refusal to the database.
    * Ids carry the item, so several services' forms share a page.
    */
   export function BookingItemMoves({ bookingId, itemId, from, reasons, waitsForFinance }: { bookingId: string; itemId: string; from: string; reasons: string[]; waitsForFinance: boolean }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceBookingItem, undefined);
     const hydrated = useHydrated();
     const moves = BOOKING_ITEM_MOVES[from] ?? [];
     if (!moves.length) return null;
     const tone = (to: string) => (to === "cancelled" || to === "no_show" ? "destructive" : to === "pending" ? "outline" : "default");
     const id = (name: string) => `${itemId}-${name}`;
     return (
       <form action={action} aria-label={t("itemMoves")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="bookingId" value={bookingId} />
         <input type="hidden" name="itemId" value={itemId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {waitsForFinance && moves.includes("in_progress") ? <p className="text-sm text-muted-foreground">{t("financeBlocked")}</p> : null}
         {moves.includes("cancelled") ? (
           <Field>
             <FieldLabel htmlFor={id("cancellationReason")}>{t("cancellationReason")}</FieldLabel>
             <NativeSelect id={id("cancellationReason")} name="cancellationReason" defaultValue={state?.values?.cancellationReason ?? ""} className="w-full sm:w-80" aria-describedby={id("cancellationReason-hint")}>
               <NativeSelectOption value="">{c("choose")}</NativeSelectOption>
               {reasons.map((code) => (
                 <NativeSelectOption key={code} value={code}>
                   {codeLabel(crm, "cancellationReason", code)}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
             <FieldDescription id={id("cancellationReason-hint")}>{t("cancellationHint")}</FieldDescription>
           </Field>
         ) : null}
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
               {t(`itemMove.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   export type PassengerFormOptions = { passengers: { id: string; full_name: string }[]; types: string[]; countries: string[] };
   ```
   with
   ```text
    * database demands. A service waiting for finance cannot start, so nor can it be done: the form says so and offers
    * neither move until finance approves.
    * Ids carry the item, so several services' forms share a page.
    */
   export function BookingItemMoves({ bookingId, itemId, from, reasons, waitsForFinance }: { bookingId: string; itemId: string; from: string; reasons: string[]; waitsForFinance: boolean }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceBookingItem, undefined);
     const hydrated = useHydrated();
     const held = waitsForFinance && from !== "in_progress" ? ["in_progress", "completed"] : [];
     const all = BOOKING_ITEM_MOVES[from] ?? [];
     const moves = all.filter((to) => !held.includes(to));
     if (!moves.length) return null;
     const tone = (to: string) => (to === "cancelled" || to === "no_show" ? "destructive" : to === "pending" ? "outline" : "default");
     const id = (name: string) => `${itemId}-${name}`;
     return (
       <form action={action} aria-label={t("itemMoves")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="bookingId" value={bookingId} />
         <input type="hidden" name="itemId" value={itemId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         {moves.length < all.length ? <p className="text-sm text-muted-foreground">{t("financeBlocked")}</p> : null}
         {moves.includes("cancelled") ? (
           <Field>
             <FieldLabel htmlFor={id("cancellationReason")}>{t("cancellationReason")}</FieldLabel>
             <NativeSelect id={id("cancellationReason")} name="cancellationReason" defaultValue={state?.values?.cancellationReason ?? ""} className="w-full sm:w-80" aria-describedby={id("cancellationReason-hint")}>
               <NativeSelectOption value="">{c("choose")}</NativeSelectOption>
               {reasons.map((code) => (
                 <NativeSelectOption key={code} value={code}>
                   {codeLabel(crm, "cancellationReason", code)}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
             <FieldDescription id={id("cancellationReason-hint")}>{t("cancellationHint")}</FieldDescription>
           </Field>
         ) : null}
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
               {t(`itemMove.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   export type PassengerFormOptions = { passengers: { id: string; full_name: string }[]; types: string[]; countries: Country[] };
   ```

   p) replace the lines
   ```text
               <CountrySelect id={id("nationality")} name="nationality" label={t("nationality")} codes={options.countries} value={v?.nationality} />
               <Field>
                 <FieldLabel htmlFor={id("passportNumber")}>{t("passport")}</FieldLabel>
                 <Input id={id("passportNumber")} name="passportNumber" maxLength={20} autoComplete="off" dir="ltr" defaultValue={v?.passportNumber} />
               </Field>
               <Field>
                 <FieldLabel htmlFor={id("passportExpiry")}>{t("passportExpiry")}</FieldLabel>
                 <Input id={id("passportExpiry")} name="passportExpiry" type="date" dir="ltr" defaultValue={v?.passportExpiry} />
               </Field>
             </div>
             <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("addTraveller")}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }

   export type SupplierFormOptions = { types: string[]; terms: string[]; currency: string | null; mayManageCredit: boolean };

   /**
    * A new supplier (create_supplier). The credit limit field shows only to holders of MANAGE_SUPPLIER_CREDIT, and is in
    * the company currency, which the server reads; a resent form that already went through returns to the list.
    */
   export function SupplierForm({ since, options }: { since: string; options: SupplierFormOptions }) {
     const t = useTranslations("Suppliers");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createSupplier, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
               <CountrySelect id={id("nationality")} name="nationality" label={t("nationality")} countries={options.countries} value={v?.nationality} />
               <Field>
                 <FieldLabel htmlFor={id("passportNumber")}>{t("passport")}</FieldLabel>
                 <Input id={id("passportNumber")} name="passportNumber" maxLength={20} autoComplete="off" dir="ltr" defaultValue={v?.passportNumber} />
               </Field>
               <Field>
                 <FieldLabel htmlFor={id("passportExpiry")}>{t("passportExpiry")}</FieldLabel>
                 <Input id={id("passportExpiry")} name="passportExpiry" type="date" dir="ltr" defaultValue={v?.passportExpiry} />
               </Field>
             </div>
             <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("addTraveller")}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }

   export type SupplierFormOptions = { types: string[]; terms: string[]; currency: string | null; mayManageCredit: boolean };

   /**
    * A new supplier (create_supplier). The credit limit field shows only to holders of MANAGE_SUPPLIER_CREDIT, and is in
    * the company currency, which the server reads; a resent form that already went through returns to the list.
    */
   export function SupplierForm({ since, options }: { since: string; options: SupplierFormOptions }) {
     const t = useTranslations("Suppliers");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(createSupplier, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4">
   ```

   q) replace the line
   ```text
       <form action={action} aria-label={t("new")} className="rounded-lg border bg-background p-4">
   ```
   with
   ```text
       <form action={action} aria-label={t("new")} className="surface p-4">
   ```

   r) replace the line
   ```text
   export type ServiceDetailOptions = { countries: string[]; catalogs: Record<DetailCatalog, string[]>; travellers: { id: string; full_name: string }[] };
   ```
   with
   ```text
   export type ServiceDetailOptions = { countries: Country[]; catalogs: Record<DetailCatalog, string[]>; travellers: { id: string; full_name: string }[] };
   ```

   s) replace the lines
   ```text
     const regions = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
     const kindName = t(`serviceDetails.kinds.${detail.kind}`);
     const shown = (field: DetailField, value: string | number): React.ReactNode => {
       switch (field.type) {
         case "datetime":
           return <time dateTime={String(value)}>{format.dateTime(new Date(String(value)), { dateStyle: "medium", timeStyle: "short" })}</time>;
         case "date":
           return <time dateTime={String(value)}>{format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>;
         case "country":
           return regions.of(String(value)) ?? String(value);
   ```
   with
   ```text
     const kindName = t(`serviceDetails.kinds.${detail.kind}`);
     const shown = (field: DetailField, value: string | number): React.ReactNode => {
       switch (field.type) {
         case "datetime":
           return <time dateTime={String(value)}>{format.dateTime(new Date(String(value)), { dateStyle: "medium", timeStyle: "short" })}</time>;
         case "date":
           return <time dateTime={String(value)}>{format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>;
         case "country":
           return options.countries.find((country) => country.code === value)?.name ?? String(value);
   ```

   t) replace the line
   ```text
           return <CountrySelect key={f.name} id={id(f.name)} name={f.name} label={label} codes={options.countries} value={value} />;
   ```
   with
   ```text
           return <CountrySelect key={f.name} id={id(f.name)} name={f.name} label={label} countries={options.countries} value={value} />;
   ```

   The resulting file's Git blob is fa11a35b0677d219a73fcc0a89feaf3d1b17b79c.

101. Check whether `apps/web/src/components/ui/alert.tsx` contains `export { Alert, AlertDescription }`; if so record Already Applied when its Git blob is 82bf55b8d2d295d84aabaa2e10d0b0adb0af1d42, and otherwise stop and report. Otherwise make exactly these 2 edits (the shadcn alert part without its unused pieces), each matched once, and change nothing else:

   a) replace the lines
   ```text

   function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="alert-title"
         className={cn(
           "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
           className
         )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   b) replace the lines
   ```text
   function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="alert-action"
         className={cn("absolute top-2 end-2", className)}
         {...props}
       />
     )
   }

   export { Alert, AlertTitle, AlertDescription, AlertAction }
   ```
   with
   ```text
   export { Alert, AlertDescription }
   ```

   The resulting file's Git blob is 82bf55b8d2d295d84aabaa2e10d0b0adb0af1d42.

102. Check whether `apps/web/src/components/ui/badge.tsx` contains `export { Badge }`; if so record Already Applied when its Git blob is b80c9d617a9779079fb99712ccd0cca6ff4a0dbf, and otherwise stop and report. Otherwise make exactly this one edit (the shadcn badge part without its unused export), each matched once, and change nothing else:

   a) replace the line
   ```text
   export { Badge, badgeVariants }
   ```
   with
   ```text
   export { Badge }
   ```

   The resulting file's Git blob is b80c9d617a9779079fb99712ccd0cca6ff4a0dbf.

103. Check whether `apps/web/src/components/ui/button.tsx` contains `"border-input bg-field hover:border-mod/45 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",`; if so record Already Applied when its Git blob is 0e01d7f92b712aa78775cc6c9b262ba9ee56731f, and otherwise stop and report. Otherwise make exactly these 5 edits (the shadcn button part with press feedback), each matched once, and change nothing else:

   a) replace the line
   ```text
     "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
   ```
   with
   ```text
     "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-soft outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
   ```

   b) replace the line
   ```text
           default: "bg-primary text-primary-foreground hover:bg-primary/80",
   ```
   with
   ```text
           default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_12%)] hover:shadow-[0_4px_16px_-4px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
   ```

   c) replace the line
   ```text
             "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
   ```
   with
   ```text
             "border-input bg-field hover:border-mod/45 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
   ```

   d) replace the line
   ```text
             "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
   ```
   with
   ```text
             "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
   ```

   e) replace the line
   ```text
             "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
   ```
   with
   ```text
             "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
   ```

   The resulting file's Git blob is 0e01d7f92b712aa78775cc6c9b262ba9ee56731f.

104. Check whether `apps/web/src/components/ui/card.tsx` contains `export { Card, CardHeader, CardTitle, CardDescription, CardContent }`; if so record Already Applied when its Git blob is 95cba285afe3906acb86b6c836af660c04a4f0d3, and otherwise stop and report. Otherwise make exactly these 3 edits (the shadcn card part without its unused pieces), each matched once, and change nothing else:

   a) replace the line
   ```text
           "font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
   ```
   with
   ```text
           "text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
   ```

   b) replace the lines
   ```text

   function CardAction({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-action"
         className={cn(
           "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
           className
         )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   c) replace the lines
   ```text
   function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-footer"
         className={cn(
           "flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)",
           className
         )}
         {...props}
       />
     )
   }

   export {
     Card,
     CardHeader,
     CardFooter,
     CardTitle,
     CardAction,
     CardDescription,
     CardContent,
   }
   ```
   with
   ```text
   export { Card, CardHeader, CardTitle, CardDescription, CardContent }
   ```

   The resulting file's Git blob is 95cba285afe3906acb86b6c836af660c04a4f0d3.

105. Check whether `apps/web/src/components/ui/chart.tsx` contains `export { ChartContainer }`; if so record Already Applied when its Git blob is 8d5e54b8450cf7ee7fbb1378c4c781d3209f2973, and otherwise stop and report. Otherwise make exactly these 4 edits (the shadcn chart part without its unused pieces), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import * as RechartsPrimitive from "recharts"
   import type { TooltipValueType } from "recharts"
   ```
   with
   ```text
   import * as RechartsPrimitive from "recharts"
   ```

   b) replace the lines
   ```text
   const INITIAL_DIMENSION = { width: 320, height: 200 } as const
   type TooltipNameType = number | string
   ```
   with
   ```text
   const INITIAL_DIMENSION = { width: 320, height: 200 } as const
   ```

   c) replace the lines
   ```text

   function useChart() {
     const context = React.useContext(ChartContext)

     if (!context) {
       throw new Error("useChart must be used within a <ChartContainer />")
     }

     return context
   }

   ```
   with
   ```text

   ```

   d) replace the lines
   ```text
   const ChartTooltip = RechartsPrimitive.Tooltip

   function ChartTooltipContent({
     active,
     payload,
     className,
     indicator = "dot",
     hideLabel = false,
     hideIndicator = false,
     label,
     labelFormatter,
     labelClassName,
     formatter,
     color,
     nameKey,
     labelKey,
   }: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
     React.ComponentProps<"div"> & {
       hideLabel?: boolean
       hideIndicator?: boolean
       indicator?: "line" | "dot" | "dashed"
       nameKey?: string
       labelKey?: string
     } & Omit<
       RechartsPrimitive.DefaultTooltipContentProps<
         TooltipValueType,
         TooltipNameType
       >,
       "accessibilityLayer"
     >) {
     const { config } = useChart()

     const tooltipLabel = React.useMemo(() => {
       if (hideLabel || !payload?.length) {
         return null
       }

       const [item] = payload
       const key = `${labelKey ?? item?.dataKey ?? item?.name ?? "value"}`
       const itemConfig = getPayloadConfigFromPayload(config, item, key)
       const value =
         !labelKey && typeof label === "string"
           ? (config[label]?.label ?? label)
           : itemConfig?.label

       if (labelFormatter) {
         return (
           <div className={cn("font-medium", labelClassName)}>
             {labelFormatter(value, payload)}
           </div>
         )
       }

       if (!value) {
         return null
       }

       return <div className={cn("font-medium", labelClassName)}>{value}</div>
     }, [
       label,
       labelFormatter,
       payload,
       hideLabel,
       labelClassName,
       config,
       labelKey,
     ])

     if (!active || !payload?.length) {
       return null
     }

     const nestLabel = payload.length === 1 && indicator !== "dot"

     return (
       <div
         className={cn(
           "grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl",
           className
         )}
       >
         {!nestLabel ? tooltipLabel : null}
         <div className="grid gap-1.5">
           {payload
             .filter((item) => item.type !== "none")
             .map((item, index) => {
               const key = `${nameKey ?? item.name ?? item.dataKey ?? "value"}`
               const itemConfig = getPayloadConfigFromPayload(config, item, key)
               const indicatorColor = color ?? item.payload?.fill ?? item.color

               return (
                 <div
                   key={index}
                   className={cn(
                     "flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground",
                     indicator === "dot" && "items-center"
                   )}
                 >
                   {formatter && item?.value !== undefined && item.name ? (
                     formatter(item.value, item.name, item, index, item.payload)
                   ) : (
                     <>
                       {itemConfig?.icon ? (
                         <itemConfig.icon />
                       ) : (
                         !hideIndicator && (
                           <div
                             className={cn(
                               "shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)",
                               {
                                 "h-2.5 w-2.5": indicator === "dot",
                                 "w-1": indicator === "line",
                                 "w-0 border-[1.5px] border-dashed bg-transparent":
                                   indicator === "dashed",
                                 "my-0.5": nestLabel && indicator === "dashed",
                               }
                             )}
                             style={
                               {
                                 "--color-bg": indicatorColor,
                                 "--color-border": indicatorColor,
                               } as React.CSSProperties
                             }
                           />
                         )
                       )}
                       <div
                         className={cn(
                           "flex flex-1 justify-between leading-none",
                           nestLabel ? "items-end" : "items-center"
                         )}
                       >
                         <div className="grid gap-1.5">
                           {nestLabel ? tooltipLabel : null}
                           <span className="text-muted-foreground">
                             {itemConfig?.label ?? item.name}
                           </span>
                         </div>
                         {item.value != null && (
                           <span className="font-mono font-medium text-foreground tabular-nums">
                             {typeof item.value === "number"
                               ? item.value.toLocaleString()
                               : String(item.value)}
                           </span>
                         )}
                       </div>
                     </>
                   )}
                 </div>
               )
             })}
         </div>
       </div>
     )
   }

   const ChartLegend = RechartsPrimitive.Legend

   function ChartLegendContent({
     className,
     hideIcon = false,
     payload,
     verticalAlign = "bottom",
     nameKey,
   }: React.ComponentProps<"div"> & {
     hideIcon?: boolean
     nameKey?: string
   } & RechartsPrimitive.DefaultLegendContentProps) {
     const { config } = useChart()

     if (!payload?.length) {
       return null
     }

     return (
       <div
         className={cn(
           "flex items-center justify-center gap-4",
           verticalAlign === "top" ? "pb-3" : "pt-3",
           className
         )}
       >
         {payload
           .filter((item) => item.type !== "none")
           .map((item, index) => {
             const key = `${nameKey ?? item.dataKey ?? "value"}`
             const itemConfig = getPayloadConfigFromPayload(config, item, key)

             return (
               <div
                 key={index}
                 className={cn(
                   "flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground"
                 )}
               >
                 {itemConfig?.icon && !hideIcon ? (
                   <itemConfig.icon />
                 ) : (
                   <div
                     className="h-2 w-2 shrink-0 rounded-[2px]"
                     style={{
                       backgroundColor: item.color,
                     }}
                   />
                 )}
                 {itemConfig?.label}
               </div>
             )
           })}
       </div>
     )
   }

   function getPayloadConfigFromPayload(
     config: ChartConfig,
     payload: unknown,
     key: string
   ) {
     if (typeof payload !== "object" || payload === null) {
       return undefined
     }

     const payloadPayload =
       "payload" in payload &&
       typeof payload.payload === "object" &&
       payload.payload !== null
         ? payload.payload
         : undefined

     let configLabelKey: string = key

     if (
       key in payload &&
       typeof payload[key as keyof typeof payload] === "string"
     ) {
       configLabelKey = payload[key as keyof typeof payload] as string
     } else if (
       payloadPayload &&
       key in payloadPayload &&
       typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
     ) {
       configLabelKey = payloadPayload[
         key as keyof typeof payloadPayload
       ] as string
     }

     return configLabelKey in config ? config[configLabelKey] : config[key]
   }

   export {
     ChartContainer,
     ChartTooltip,
     ChartTooltipContent,
     ChartLegend,
     ChartLegendContent,
     ChartStyle,
   }
   ```
   with
   ```text
   export { ChartContainer }
   ```

   The resulting file's Git blob is 8d5e54b8450cf7ee7fbb1378c4c781d3209f2973.

106. Check whether `apps/web/src/components/ui/command.tsx` contains `"flex size-full flex-col overflow-hidden rounded-xl! p-1",`; if so record Already Applied when its Git blob is bab23ef8876a0495903c7fb40b6c91e61e50017e, and otherwise stop and report. Otherwise make exactly these 3 edits (the shadcn command part without its unused pieces), each matched once, and change nothing else:

   a) replace the line
   ```text
           "flex size-full flex-col overflow-hidden rounded-xl! bg-popover p-1 text-popover-foreground",
   ```
   with
   ```text
           "flex size-full flex-col overflow-hidden rounded-xl! p-1",
   ```

   b) replace the lines
   ```text

   function CommandSeparator({
     className,
     ...props
   }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
     return (
       <CommandPrimitive.Separator
         data-slot="command-separator"
         className={cn("-mx-1 h-px bg-border", className)}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   c) replace the lines
   ```text
     CommandShortcut,
     CommandSeparator,
   ```
   with
   ```text
     CommandShortcut,
   ```

   The resulting file's Git blob is bab23ef8876a0495903c7fb40b6c91e61e50017e.

107. Check whether `apps/web/src/components/ui/dialog.tsx` contains `import { useTranslations } from "next-intl"`; if so record Already Applied when its Git blob is 5d1e6bf2c2fc609526c0a689dba5828cf397f964, and otherwise stop and report. Otherwise make exactly these 11 edits (the shadcn dialog part without its unused pieces), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { cn } from "cn"
   ```
   insert
   ```text
   import { useTranslations } from "next-intl"
   ```

   b) replace the lines
   ```text

   function DialogClose({
     ...props
   }: React.ComponentProps<typeof DialogPrimitive.Close>) {
     return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
   }

   ```
   with
   ```text

   ```

   c) replace the line
   ```text
           "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
   ```
   with
   ```text
           "fixed inset-0 isolate z-50 bg-black/25 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
   ```

   d) immediately after the lines
   ```text
   }: React.ComponentProps<typeof DialogPrimitive.Content> & {
     showCloseButton?: boolean
   }) {
   ```
   insert
   ```text
     const t = useTranslations("Shell")
   ```

   e) replace the line
   ```text
             "fixed top-1/2 start-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
   ```
   with
   ```text
             "fixed top-1/2 start-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-4 pop rounded-xl p-4 text-sm duration-300 ease-spring outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-open:slide-in-from-bottom-4 data-closed:animate-out data-closed:duration-150 data-closed:ease-soft data-closed:fade-out-0 data-closed:zoom-out-95",
   ```

   f) replace the lines
   ```text
                 <XIcon
                 />
                 <span className="sr-only">Close</span>
   ```
   with
   ```text
                 <XIcon />
                 <span className="sr-only">{t("close")}</span>
   ```

   g) replace the lines
   ```text

   function DialogFooter({
     className,
     showCloseButton = false,
     children,
     ...props
   }: React.ComponentProps<"div"> & {
     showCloseButton?: boolean
   }) {
     return (
       <div
         data-slot="dialog-footer"
         className={cn(
           "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
           className
         )}
         {...props}
       >
         {children}
         {showCloseButton && (
           <DialogPrimitive.Close asChild>
             <Button variant="outline">Close</Button>
           </DialogPrimitive.Close>
         )}
       </div>
     )
   }

   ```
   with
   ```text

   ```

   h) replace the line
   ```text
           "font-heading text-base leading-none font-medium",
   ```
   with
   ```text
           "text-base leading-none font-medium",
   ```

   i) replace the lines
   ```text
     Dialog,
     DialogClose,
   ```
   with
   ```text
     Dialog,
   ```

   j) replace the lines
   ```text
     DialogDescription,
     DialogFooter,
   ```
   with
   ```text
     DialogDescription,
   ```

   k) replace the lines
   ```text
     DialogHeader,
     DialogOverlay,
     DialogPortal,
   ```
   with
   ```text
     DialogHeader,
   ```

   The resulting file's Git blob is 5d1e6bf2c2fc609526c0a689dba5828cf397f964.

108. Check whether `apps/web/src/components/ui/dropdown-menu.tsx` contains `import { CheckIcon } from "lucide-react"`; if so record Already Applied when its Git blob is 19b59aa925dc17240937b473114440ad134120ce, and otherwise stop and report. Otherwise make exactly these 9 edits (the shadcn dropdown menu part without its unused pieces), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { CheckIcon, ChevronRightIcon } from "lucide-react"
   ```
   with
   ```text
   import { CheckIcon } from "lucide-react"
   ```

   b) replace the lines
   ```text

   function DropdownMenuPortal({
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
     return (
       <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
     )
   }

   ```
   with
   ```text

   ```

   c) replace the line
   ```text
           className={cn("z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
   ```
   with
   ```text
           className={cn("z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg pop p-1 duration-200 ease-soft data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
   ```

   d) replace the lines
   ```text

   function DropdownMenuGroup({
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
     return (
       <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
     )
   }

   function DropdownMenuItem({
     className,
     inset,
     variant = "default",
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
     inset?: boolean
     variant?: "default" | "destructive"
   }) {
     return (
       <DropdownMenuPrimitive.Item
         data-slot="dropdown-menu-item"
         data-inset={inset}
         data-variant={variant}
         className={cn(
           "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:ps-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
           className
         )}
         {...props}
       />
     )
   }

   function DropdownMenuCheckboxItem({
     className,
     children,
     checked,
     inset,
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> & {
     inset?: boolean
   }) {
     return (
       <DropdownMenuPrimitive.CheckboxItem
         data-slot="dropdown-menu-checkbox-item"
         data-inset={inset}
         className={cn(
           "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pe-8 ps-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:ps-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
           className
         )}
         checked={checked}
         {...props}
       >
         <span
           className="pointer-events-none absolute end-2 flex items-center justify-center"
           data-slot="dropdown-menu-checkbox-item-indicator"
         >
           <DropdownMenuPrimitive.ItemIndicator>
             <CheckIcon
             />
           </DropdownMenuPrimitive.ItemIndicator>
         </span>
         {children}
       </DropdownMenuPrimitive.CheckboxItem>
     )
   }

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text

   function DropdownMenuShortcut({
     className,
     ...props
   }: React.ComponentProps<"span">) {
     return (
       <span
         data-slot="dropdown-menu-shortcut"
         className={cn(
           "ms-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
           className
         )}
         {...props}
       />
     )
   }

   function DropdownMenuSub({
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
     return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />
   }

   function DropdownMenuSubTrigger({
     className,
     inset,
     children,
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
     inset?: boolean
   }) {
     return (
       <DropdownMenuPrimitive.SubTrigger
         data-slot="dropdown-menu-sub-trigger"
         data-inset={inset}
         className={cn(
           "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:ps-7 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
           className
         )}
         {...props}
       >
         {children}
         <ChevronRightIcon className="rtl:rotate-180 ms-auto" />
       </DropdownMenuPrimitive.SubTrigger>
     )
   }

   function DropdownMenuSubContent({
     className,
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
     return (
       <DropdownMenuPrimitive.SubContent
         data-slot="dropdown-menu-sub-content"
         className={cn("z-50 min-w-[96px] origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   f) replace the lines
   ```text
     DropdownMenu,
     DropdownMenuPortal,
   ```
   with
   ```text
     DropdownMenu,
   ```

   g) replace the lines
   ```text
     DropdownMenuContent,
     DropdownMenuGroup,
   ```
   with
   ```text
     DropdownMenuContent,
   ```

   h) replace the lines
   ```text
     DropdownMenuLabel,
     DropdownMenuItem,
     DropdownMenuCheckboxItem,
   ```
   with
   ```text
     DropdownMenuLabel,
   ```

   i) replace the lines
   ```text
     DropdownMenuSeparator,
     DropdownMenuShortcut,
     DropdownMenuSub,
     DropdownMenuSubTrigger,
     DropdownMenuSubContent,
   ```
   with
   ```text
     DropdownMenuSeparator,
   ```

   The resulting file's Git blob is 19b59aa925dc17240937b473114440ad134120ce.

109. Check whether `apps/web/src/components/ui/field.tsx` contains `export { Field, FieldLabel, FieldDescription, FieldGroup }`; if so record Already Applied when its Git blob is 5018b5b155085ab00f3b4ddba3ab0bf2ac8af34b, and otherwise stop and report. Otherwise make exactly these 5 edits (the shadcn field part without its unused pieces), each matched once, and change nothing else:

   a) replace the lines
   ```text
   "use client"

   import { useMemo } from "react"
   ```
   with
   ```text
   "use client"
   ```

   b) replace the lines
   ```text
   import { Label } from "@/components/ui/label"
   import { Separator } from "@/components/ui/separator"

   function FieldSet({ className, ...props }: React.ComponentProps<"fieldset">) {
     return (
       <fieldset
         data-slot="field-set"
         className={cn(
           "flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
           className
         )}
         {...props}
       />
     )
   }

   function FieldLegend({
     className,
     variant = "legend",
     ...props
   }: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
     return (
       <legend
         data-slot="field-legend"
         data-variant={variant}
         className={cn(
           "mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
           className
         )}
         {...props}
       />
     )
   }
   ```
   with
   ```text
   import { Label } from "@/components/ui/label"
   ```

   c) replace the lines
   ```text

   function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="field-content"
         className={cn(
           "group/field-content flex flex-1 flex-col gap-0.5 leading-snug",
           className
         )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   d) replace the lines
   ```text

   function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="field-label"
         className={cn(
           "flex w-fit items-center gap-2 text-sm font-medium group-data-[disabled=true]/field:opacity-50",
           className
         )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text
   function FieldSeparator({
     children,
     className,
     ...props
   }: React.ComponentProps<"div"> & {
     children?: React.ReactNode
   }) {
     return (
       <div
         data-slot="field-separator"
         data-content={!!children}
         className={cn(
           "relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2",
           className
         )}
         {...props}
       >
         <Separator className="absolute inset-0 top-1/2" />
         {children && (
           <span
             className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
             data-slot="field-separator-content"
           >
             {children}
           </span>
         )}
       </div>
     )
   }

   function FieldError({
     className,
     children,
     errors,
     ...props
   }: React.ComponentProps<"div"> & {
     errors?: Array<{ message?: string } | undefined>
   }) {
     const content = useMemo(() => {
       if (children) {
         return children
       }

       if (!errors?.length) {
         return null
       }

       const uniqueErrors = [
         ...new Map(errors.map((error) => [error?.message, error])).values(),
       ]

       if (uniqueErrors?.length == 1) {
         return uniqueErrors[0]?.message
       }

       return (
         <ul className="ms-4 flex list-disc flex-col gap-1">
           {uniqueErrors.map(
             (error, index) =>
               error?.message && <li key={index}>{error.message}</li>
           )}
         </ul>
       )
     }, [children, errors])

     if (!content) {
       return null
     }

     return (
       <div
         role="alert"
         data-slot="field-error"
         className={cn("text-sm font-normal text-destructive", className)}
         {...props}
       >
         {content}
       </div>
     )
   }

   export {
     Field,
     FieldLabel,
     FieldDescription,
     FieldError,
     FieldGroup,
     FieldLegend,
     FieldSeparator,
     FieldSet,
     FieldContent,
     FieldTitle,
   }
   ```
   with
   ```text
   export { Field, FieldLabel, FieldDescription, FieldGroup }
   ```

   The resulting file's Git blob is 5018b5b155085ab00f3b4ddba3ab0bf2ac8af34b.

110. Check whether `apps/web/src/components/ui/input-group.tsx` contains `export { InputGroup, InputGroupAddon }`; if so record Already Applied when its Git blob is 3fc76b7e06af1a093955abb906df3ef197324045, and otherwise stop and report. Otherwise make exactly these 3 edits (the shadcn input group part without its unused pieces), each matched once, and change nothing else:

   a) replace the lines
   ```text

   import { Button } from "@/components/ui/button"
   import { Input } from "@/components/ui/input"
   import { Textarea } from "@/components/ui/textarea"

   ```
   with
   ```text

   ```

   b) replace the line
   ```text
           "group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5",
   ```
   with
   ```text
           "group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input bg-field transition-colors outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5",
   ```

   c) replace the lines
   ```text
   const inputGroupButtonVariants = cva(
     "flex items-center gap-2 text-sm shadow-none",
     {
       variants: {
         size: {
           xs: "h-6 gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
           sm: "",
           "icon-xs":
             "size-6 rounded-[calc(var(--radius)-3px)] p-0 has-[>svg]:p-0",
           "icon-sm": "size-8 p-0 has-[>svg]:p-0",
         },
       },
       defaultVariants: {
         size: "xs",
       },
     }
   )

   function InputGroupButton({
     className,
     type = "button",
     variant = "ghost",
     size = "xs",
     ...props
   }: Omit<React.ComponentProps<typeof Button>, "size"> &
     VariantProps<typeof inputGroupButtonVariants>) {
     return (
       <Button
         type={type}
         data-size={size}
         variant={variant}
         className={cn(inputGroupButtonVariants({ size }), className)}
         {...props}
       />
     )
   }

   function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
     return (
       <span
         className={cn(
           "flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
           className
         )}
         {...props}
       />
     )
   }

   function InputGroupInput({
     className,
     ...props
   }: React.ComponentProps<"input">) {
     return (
       <Input
         data-slot="input-group-control"
         className={cn(
           "flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent",
           className
         )}
         {...props}
       />
     )
   }

   function InputGroupTextarea({
     className,
     ...props
   }: React.ComponentProps<"textarea">) {
     return (
       <Textarea
         data-slot="input-group-control"
         className={cn(
           "flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent",
           className
         )}
         {...props}
       />
     )
   }

   export {
     InputGroup,
     InputGroupAddon,
     InputGroupButton,
     InputGroupText,
     InputGroupInput,
     InputGroupTextarea,
   }
   ```
   with
   ```text
   export { InputGroup, InputGroupAddon }
   ```

   The resulting file's Git blob is 3fc76b7e06af1a093955abb906df3ef197324045.

111. Check whether `apps/web/src/components/ui/input.tsx` contains `"h-8 w-full min-w-0 rounded-lg border border-input bg-field px-2.5 py-1 text-base transition-colors`; if so record Already Applied when its Git blob is 5459bb4fe07ffd56f5e5df7c56d56fba0fe132ba, and otherwise stop and report. Otherwise make exactly this one edit (the shadcn input part on the field colour), each matched once, and change nothing else:

   a) replace the line
   ```text
           "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
   ```
   with
   ```text
           "h-8 w-full min-w-0 rounded-lg border border-input bg-field px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
   ```

   The resulting file's Git blob is 5459bb4fe07ffd56f5e5df7c56d56fba0fe132ba.

112. Check whether `apps/web/src/components/ui/native-select.tsx` contains `className="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-field py-1 pe-8 ps-2`; if so record Already Applied when its Git blob is 76212167b0165a07665b246d5338493e85471b34, and otherwise stop and report. Otherwise make exactly this one edit (the shadcn native select part on the field colour), each matched once, and change nothing else:

   a) replace the line
   ```text
           className="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pe-8 ps-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
   ```
   with
   ```text
           className="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-field py-1 pe-8 ps-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
   ```

   The resulting file's Git blob is 76212167b0165a07665b246d5338493e85471b34.

113. Check whether `apps/web/src/components/ui/sidebar.tsx` contains `"bg-background shadow-[0_0_0_1px_var(--border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--accent)]",`; if so record Already Applied when its Git blob is 4c482659c686471220e032c354593f1e5fc9fd35, and otherwise stop and report. Otherwise make exactly these 15 edits (the shadcn sidebar part without its unused pieces), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { Button } from "@/components/ui/button"
   import { Input } from "@/components/ui/input"
   import { Separator } from "@/components/ui/separator"
   import { Skeleton } from "@/components/ui/skeleton"
   ```
   with
   ```text
   import { Button } from "@/components/ui/button"
   ```

   b) replace the line
   ```text
           "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
   ```
   with
   ```text
           "relative flex w-full flex-1 flex-col md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
   ```

   c) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   d) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   f) replace the line
   ```text
             "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
   ```
   with
   ```text
             "bg-background shadow-[0_0_0_1px_var(--border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--accent)]",
   ```

   g) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   h) replace the lines
   ```text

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

   ```
   with
   ```text

   ```

   i) replace the lines
   ```text
     SidebarContent,
     SidebarFooter,
   ```
   with
   ```text
     SidebarContent,
   ```

   j) replace the lines
   ```text
     SidebarGroup,
     SidebarGroupAction,
   ```
   with
   ```text
     SidebarGroup,
   ```

   k) replace the lines
   ```text
     SidebarHeader,
     SidebarInput,
   ```
   with
   ```text
     SidebarHeader,
   ```

   l) replace the lines
   ```text
     SidebarMenu,
     SidebarMenuAction,
   ```
   with
   ```text
     SidebarMenu,
   ```

   m) replace the lines
   ```text
     SidebarMenuItem,
     SidebarMenuSkeleton,
     SidebarMenuSub,
     SidebarMenuSubButton,
     SidebarMenuSubItem,
   ```
   with
   ```text
     SidebarMenuItem,
   ```

   n) replace the lines
   ```text
     SidebarRail,
     SidebarSeparator,
   ```
   with
   ```text
     SidebarRail,
   ```

   o) replace the lines
   ```text
     SidebarTrigger,
     useSidebar,
   ```
   with
   ```text
     SidebarTrigger,
   ```

   The resulting file's Git blob is 4c482659c686471220e032c354593f1e5fc9fd35.

114. Check whether `apps/web/src/components/ui/table.tsx` contains `function Table({ className, region, ...props }: React.ComponentProps<"table"> & { region?: string }) {`; if so record Already Applied when its Git blob is 52cd6b1fd631792631aa2a9277cbd49f9d661445, and otherwise stop and report. Otherwise make exactly these 4 edits (the shadcn table part, which scrolls by keyboard), each matched once, and change nothing else:

   a) replace the line
   ```text
   function Table({ className, ...props }: React.ComponentProps<"table">) {
   ```
   with
   ```text
   /**
    * A table wider than its place scrolls sideways. Give `region` (its name) when no cell holds a link or a button: the
    * scrolling part then takes focus, so the keyboard can scroll it too.
    */
   function Table({ className, region, ...props }: React.ComponentProps<"table"> & { region?: string }) {
   ```

   b) replace the line
   ```text
         className="relative w-full overflow-x-auto"
   ```
   with
   ```text
         {...(region ? { role: "region", "aria-label": region, tabIndex: 0 } : {})}
         className="relative w-full overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
   ```

   c) replace the lines
   ```text

   function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
     return (
       <tfoot
         data-slot="table-footer"
         className={cn(
           "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
           className
         )}
         {...props}
       />
     )
   }

   ```
   with
   ```text

   ```

   d) replace the lines
   ```text
   function TableCaption({
     className,
     ...props
   }: React.ComponentProps<"caption">) {
     return (
       <caption
         data-slot="table-caption"
         className={cn("mt-4 text-sm text-muted-foreground", className)}
         {...props}
       />
     )
   }

   export {
     Table,
     TableHeader,
     TableBody,
     TableFooter,
     TableHead,
     TableRow,
     TableCell,
     TableCaption,
   }
   ```
   with
   ```text
   export { Table, TableHeader, TableBody, TableHead, TableRow, TableCell }
   ```

   The resulting file's Git blob is 52cd6b1fd631792631aa2a9277cbd49f9d661445.

115. Check whether `apps/web/src/components/ui/textarea.tsx` contains `"flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-field px-2.5 py-2 text-`; if so record Already Applied when its Git blob is 0dc7dbd970c41d1bfd2dadd05b4af6342a7b1b71, and otherwise stop and report. Otherwise make exactly this one edit (the shadcn text area part on the field colour), each matched once, and change nothing else:

   a) replace the line
   ```text
           "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
   ```
   with
   ```text
           "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-field px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
   ```

   The resulting file's Git blob is 0dc7dbd970c41d1bfd2dadd05b4af6342a7b1b71.

116. Check whether `apps/web/src/hooks/use-stored-set.ts` contains `import { useStoredValue } from "./use-stored-value";`; if so record Already Applied when its Git blob is f7306a158414498136c714e0df4e6408eadc1ba6, and otherwise stop and report. Otherwise make exactly these 4 edits (the hook that keeps a set in browser storage), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useSyncExternalStore } from "react";

   const EVENT = "orvion-stored-set";
   /** This page view's copy of each set, so a change holds even when storage refuses it (private mode, quota). */
   const memory = new Map<string, string>();

   function subscribe(onChange: () => void) {
     // Another tab wrote storage: its value replaces this page view's copy.
     const onStorage = (event: StorageEvent) => {
       if (event.key === null) memory.clear();
       else memory.delete(event.key);
       onChange();
     };
     window.addEventListener("storage", onStorage);
     window.addEventListener(EVENT, onChange);
     return () => {
       window.removeEventListener("storage", onStorage);
       window.removeEventListener(EVENT, onChange);
     };
   }
   ```
   with
   ```text
   import { useStoredValue } from "./use-stored-value";
   ```

   b) replace the lines
   ```text
    * folds a user opened (G17). Read through useSyncExternalStore so the server and the first client render agree (the
    * empty set) and a change in another tab follows. When storage refuses (private mode, quota) the set still changes for
    * this page view.
   ```
   with
   ```text
    * folds a user opened (G17).
   ```

   c) replace the lines
   ```text
     const read = () => {
       const held = memory.get(key);
       if (held !== undefined) return held;
       try {
         return window.localStorage.getItem(key) ?? "";
       } catch {
         return "";
       }
     };
     const ids = parse(useSyncExternalStore(subscribe, read, () => ""));
   ```
   with
   ```text
     const [raw, setRaw] = useStoredValue(key);
     const ids = parse(raw);
   ```

   d) replace the lines
   ```text
       const next = JSON.stringify(member ? [...ids, id] : ids.filter((i) => i !== id));
       memory.set(key, next);
       try {
         window.localStorage.setItem(key, next);
       } catch {
         // Storage refused: the page view keeps the change through memory.
       }
       window.dispatchEvent(new Event(EVENT));
   ```
   with
   ```text
       setRaw(JSON.stringify(member ? [...ids, id] : ids.filter((i) => i !== id)));
   ```

   The resulting file's Git blob is f7306a158414498136c714e0df4e6408eadc1ba6.

117. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `describe("the company edit forms", () => {`; if so record Already Applied when its Git blob is 8281e465b311f59cf29d5618993559409b15a7f1, and otherwise stop and report. Otherwise make exactly these 7 edits (the form parser unit tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseBranchAssignForm,
   ```
   insert
   ```text
     parseBranchEditForm,
   ```

   b) immediately after the line
   ```text
     parseConvertForm,
   ```
   insert
   ```text
     parseCustomerBranchForm,
   ```

   c) immediately after the line
   ```text
     parseCustomerForm,
   ```
   insert
   ```text
     parseDepartmentEditForm,
   ```

   d) immediately after the line
   ```text
     parseManifestForm,
   ```
   insert
   ```text
     parseMemberEditForm,
   ```

   e) immediately after the line
   ```text
     parseServiceDetailRemoval,
   ```
   insert
   ```text
     parseStructureActiveForm,
   ```

   f) immediately after the line
   ```text
     parseSupplierForm,
   ```
   insert
   ```text
     parseTagForm,
   ```

   g) immediately after the lines
   ```text
         expect(parseDepartmentForm(department(over))).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("the company edit forms", () => {
     it("read a member, a branch and a department, trimmed, a blank optional field as blank", () => {
       expect(parseMemberEditForm(form({ userId: KEY, fullName: " Mona Adel ", phone: "" }))).toEqual({ ok: true, value: { userId: KEY, fullName: "Mona Adel", phone: "" } });
       expect(parseBranchEditForm(form({ branchId: BRANCH, branchName: " Giza ", phone: "0100", address: " 1 Nile St " }))).toEqual({ ok: true, value: { branchId: BRANCH, name: "Giza", phone: "0100", address: "1 Nile St" } });
       expect(parseDepartmentEditForm(form({ departmentId: DEPARTMENT, departmentName: " Visas ", departmentType: "sales" }))).toEqual({ ok: true, value: { departmentId: DEPARTMENT, name: "Visas", typeCode: "sales" } });
     });

     it("refuse a missing id or name and an overlong value", () => {
       const long = "x".repeat(501);
       for (const over of [{ userId: "x" }, { fullName: " " }, { phone: long }]) expect(parseMemberEditForm(form({ userId: KEY, fullName: "Mona", phone: "", ...over }))).toEqual({ ok: false });
       for (const over of [{ branchId: "" }, { branchName: "" }, { phone: long }, { address: long }]) expect(parseBranchEditForm(form({ branchId: BRANCH, branchName: "Giza", phone: "", address: "", ...over }))).toEqual({ ok: false });
       for (const over of [{ departmentId: "" }, { departmentName: "" }, { departmentType: "" }]) expect(parseDepartmentEditForm(form({ departmentId: DEPARTMENT, departmentName: "Visas", departmentType: "sales", ...over }))).toEqual({ ok: false });
     });
   });

   describe("parseStructureActiveForm", () => {
     it("reads which place closes or reopens", () => {
       expect(parseStructureActiveForm(form({ kind: "branch", id: BRANCH, active: "false" }))).toEqual({ ok: true, value: { kind: "branch", id: BRANCH, active: false } });
       expect(parseStructureActiveForm(form({ kind: "department", id: DEPARTMENT, active: "true" }))).toEqual({ ok: true, value: { kind: "department", id: DEPARTMENT, active: true } });
     });

     it("refuses another kind, a bad id and an unclear state", () => {
       for (const over of [{ kind: "tenant" }, { id: "1" }, { active: "" }, { active: "0" }]) expect(parseStructureActiveForm(form({ kind: "branch", id: BRANCH, active: "true", ...over }))).toEqual({ ok: false });
     });
   });

   describe("parseTagForm", () => {
     it("reads the tag and the end state asked for", () => {
       expect(parseTagForm(form({ on: "customer", id: KEY, tag: "add:vip" }))).toEqual({ ok: true, value: { on: "customer", id: KEY, tagCode: "vip", add: true } });
       expect(parseTagForm(form({ on: "lead", id: KEY, tag: "remove:price_sensitive" }))).toEqual({ ok: true, value: { on: "lead", id: KEY, tagCode: "price_sensitive", add: false } });
     });

     it("refuses another record, a bad id and a tag without its change", () => {
       for (const over of [{ on: "booking" }, { id: "" }, { tag: "vip" }, { tag: "toggle:vip" }, { tag: "add:" }, { tag: "add:VIP!" }]) expect(parseTagForm(form({ on: "lead", id: KEY, tag: "add:vip", ...over }))).toEqual({ ok: false });
     });
   });

   describe("parseCustomerBranchForm", () => {
     it("reads the customer and the branch and refuses either missing", () => {
       expect(parseCustomerBranchForm(form({ customerId: KEY, branchId: BRANCH }))).toEqual({ ok: true, value: { customerId: KEY, branchId: BRANCH } });
       for (const over of [{ customerId: "" }, { branchId: "x" }]) expect(parseCustomerBranchForm(form({ customerId: KEY, branchId: BRANCH, ...over }))).toEqual({ ok: false });
     });
   });

   ```

   The resulting file's Git blob is 8281e465b311f59cf29d5618993559409b15a7f1.

118. Check whether `apps/web/src/lib/crm-forms.ts` contains `export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "failed";`; if so record Already Applied when its Git blob is db9aa26fc1832b84fdbd01730aadccf73eb8a391, and otherwise stop and report. Otherwise make exactly these 3 edits (the form parsers), each matched once, and change nothing else:

   a) replace the line
   ```text
    * changed since the page showed it, a value another record already holds, no one eligible to take a lead, or anything else.
   ```
   with
   ```text
    * changed since the page showed it, a value another record already holds, no one eligible to take a lead, a company whose
    * currency is not set, or anything else.
   ```

   b) replace the line
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "failed";
   ```
   with
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "failed";
   ```

   c) immediately after the lines
   ```text
     return { ok: true, value: { branchId, typeCode, name, since: replaySince(fields, now) } };
   }

   ```
   insert
   ```text
   /**
    * A member's own details (update_tenant_user). The database keeps the old phone when the new one is blank, so a blank
    * phone here means "leave it", never "clear it"; the form says so.
    */
   export type MemberEditInput = { userId: string; fullName: string; phone: string };

   export function parseMemberEditForm(fields: Fields): Parsed<MemberEditInput> {
     const userId = uuid(fields, "userId");
     const fullName = line(fields, "fullName", 200);
     const phone = line(fields, "phone", 40);
     if (!userId || !fullName || phone === undefined) return { ok: false };
     return { ok: true, value: { userId, fullName, phone: phone ?? "" } };
   }

   /** A branch's name, phone and address (update_branch); blank phone or address keeps what is there, as above. */
   export type BranchEditInput = { branchId: string; name: string; phone: string; address: string };

   export function parseBranchEditForm(fields: Fields): Parsed<BranchEditInput> {
     const branchId = uuid(fields, "branchId");
     const name = line(fields, "branchName", 200);
     const phone = line(fields, "phone", 40);
     const address = line(fields, "address", 500);
     if (!branchId || !name || phone === undefined || address === undefined) return { ok: false };
     return { ok: true, value: { branchId, name, phone: phone ?? "", address: address ?? "" } };
   }

   /** A department's name and type (update_department). */
   export type DepartmentEditInput = { departmentId: string; name: string; typeCode: string };

   export function parseDepartmentEditForm(fields: Fields): Parsed<DepartmentEditInput> {
     const departmentId = uuid(fields, "departmentId");
     const name = line(fields, "departmentName", 200);
     const typeCode = code(fields, "departmentType");
     if (!departmentId || !name || !typeCode) return { ok: false };
     return { ok: true, value: { departmentId, name, typeCode } };
   }

   /** Closing or reopening a branch or department (set_branch_active, set_department_active); both repeat safely. */
   export type StructureActiveInput = { kind: "branch" | "department"; id: string; active: boolean };

   export function parseStructureActiveForm(fields: Fields): Parsed<StructureActiveInput> {
     const kind = text(fields, "kind");
     const id = uuid(fields, "id");
     const active = text(fields, "active");
     if ((kind !== "branch" && kind !== "department") || !id || (active !== "true" && active !== "false")) return { ok: false };
     return { ok: true, value: { kind, id, active: active === "true" } };
   }

   /**
    * One tag put on or taken off a customer or a lead. The pressed button says both, as "add:<code>" or "remove:<code>",
    * so a resend asks for the same end state instead of toggling it back.
    */
   export type TagInput = { on: "customer" | "lead"; id: string; tagCode: string; add: boolean };

   export function parseTagForm(fields: Fields): Parsed<TagInput> {
     const on = text(fields, "on");
     const id = uuid(fields, "id");
     const [, change, tagCode] = /^(add|remove):([a-z0-9_]{1,60})$/.exec(text(fields, "tag")) ?? [];
     if ((on !== "customer" && on !== "lead") || !id || !change || !tagCode) return { ok: false };
     return { ok: true, value: { on, id, tagCode, add: change === "add" } };
   }

   /** The branch a customer belongs to (reassign_customer_branch). */
   export type CustomerBranchInput = { customerId: string; branchId: string };

   export function parseCustomerBranchForm(fields: Fields): Parsed<CustomerBranchInput> {
     const customerId = uuid(fields, "customerId");
     const branchId = uuid(fields, "branchId");
     if (!customerId || !branchId) return { ok: false };
     return { ok: true, value: { customerId, branchId } };
   }

   ```

   The resulting file's Git blob is db9aa26fc1832b84fdbd01730aadccf73eb8a391.

119. Check whether `apps/web/src/lib/crm.ts` contains `export async function listCustomers({ q, page, sort = "name", branch }: { q: string; page: number; sort?: SortOf<"customers">; branch?: string }) {`; if so record Already Applied when its Git blob is a074527d0ec73ef4f31e551194c224028ea5f5e0, and otherwise stop and report. Otherwise make exactly these 26 edits (the CRM reads under row security), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { cache } from "react";
   ```
   insert
   ```text
   import { countryList } from "./countries";
   ```

   b) replace the line
   ```text
   import { getPermissionKeys, getSession, getStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getHeldKeys, getPermissionKeys, getSession, getStaff } from "@/lib/dal";
   import { managesMember, managesRole, managesUnit, reaches } from "@/lib/reach";
   ```

   c) replace the lines
   ```text
   export async function listCustomers({ q, page, sort = "name" }: { q: string; page: number; sort?: SortOf<"customers"> }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
     let query = supabase
       .from("customers")
       .select("id, full_name, customer_type_code, primary_phone, primary_email, last_interaction_at", { count: "exact" })
       .eq("is_archived", false);
   ```
   with
   ```text
   export async function listCustomers({ q, page, sort = "name", branch }: { q: string; page: number; sort?: SortOf<"customers">; branch?: string }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
     let query = supabase
       .from("customers")
       .select("id, full_name, customer_type_code, primary_phone, primary_email, last_interaction_at", { count: "exact" })
       .eq("is_archived", false);
     if (branch) query = query.eq("branch_id", branch);
   ```

   d) replace the lines
   ```text
       .select("id, full_name, customer_type_code, primary_phone, primary_email, preferred_contact_method_code, marketing_opt_in, last_interaction_at, created_at")
       .eq("id", id)
       .eq("is_archived", false)
       .maybeSingle();
     if (error) fail("the customer", error);
     if (!customer) return null;
     const [contacts, consents, notes, leads, credit, timeline] = await Promise.all([
   ```
   with
   ```text
       .select("id, full_name, customer_type_code, primary_phone, primary_email, preferred_contact_method_code, marketing_opt_in, last_interaction_at, created_at, branch_id, branch:branches!customers_branch_id_fkey(name)")
       .eq("id", id)
       .eq("is_archived", false)
       .maybeSingle();
     if (error) fail("the customer", error);
     if (!customer) return null;
     const [contacts, consents, notes, leads, credit, timeline, tags] = await Promise.all([
   ```

   e) replace the lines
   ```text
       supabase.rpc("customer_timeline", { p_customer_id: id }),
     ]);
   ```
   with
   ```text
       supabase.rpc("customer_timeline", { p_customer_id: id }),
       supabase.from("customer_tags").select("tag_code").eq("customer_id", id).eq("is_active", true),
     ]);
     if (tags.error) fail("the tags", tags.error);
   ```

   f) immediately after the line
   ```text
       credit: credit.data,
   ```
   insert
   ```text
       tags: tags.data.map((row) => row.tag_code),
   ```

   g) replace the lines
   ```text
   }: {
     status: StatusView;
     priority: Priority | null;
     page: number;
     q?: string;
     sort?: SortOf<"leads">;
   }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
     let query = supabase.from("leads").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
     if (status === "open") query = query.in("lead_status_code", [...OPEN_STATUSES]);
     else if (status === "closed") query = query.in("lead_status_code", [...CLOSED_STATUSES]);
     else if (status !== "all") query = query.eq("lead_status_code", status);
     if (priority) query = query.eq("priority_code", priority);
   ```
   with
   ```text
     branch,
   }: {
     status: StatusView;
     priority: Priority | null;
     page: number;
     q?: string;
     sort?: SortOf<"leads">;
     branch?: string;
   }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
     let query = supabase.from("leads").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
     if (status === "open") query = query.in("lead_status_code", [...OPEN_STATUSES]);
     else if (status === "closed") query = query.in("lead_status_code", [...CLOSED_STATUSES]);
     else if (status !== "all") query = query.eq("lead_status_code", status);
     if (priority) query = query.eq("priority_code", priority);
     if (branch) query = query.eq("branch_id", branch);
   ```

   h) replace the lines
   ```text
     const [interactions, timeline] = await Promise.all([
       supabase
         .from("lead_interactions")
         .select("id, interaction_type_code, interaction_at, summary, user:users!lead_interactions_user_id_fkey(full_name)")
         .eq("lead_id", id)
         .order("interaction_at", { ascending: false }),
       supabase.rpc("lead_timeline", { p_lead_id: id }),
     ]);
     if (interactions.error) fail("interactions", interactions.error);
     if (timeline.error) fail("the timeline", timeline.error);
     const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
     return { lead, interactions: interactions.data, timeline: events, actors: await actorNames(events.map((e) => e.actor_user_id)) };
   ```
   with
   ```text
     const [interactions, timeline, tags, tagCodes] = await Promise.all([
       supabase
         .from("lead_interactions")
         .select("id, interaction_type_code, interaction_at, summary, user:users!lead_interactions_user_id_fkey(full_name)")
         .eq("lead_id", id)
         .order("interaction_at", { ascending: false }),
       supabase.rpc("lead_timeline", { p_lead_id: id }),
       supabase.from("lead_tags").select("tag_code").eq("lead_id", id).eq("is_active", true),
       catalogCodes(["record_tag"]),
     ]);
     if (tags.error) fail("the tags", tags.error);
     if (interactions.error) fail("interactions", interactions.error);
     if (timeline.error) fail("the timeline", timeline.error);
     const events = [...timeline.data].sort((a, b) => b.seq - a.seq);
     return {
       lead,
       interactions: interactions.data,
       timeline: events,
       actors: await actorNames(events.map((e) => e.actor_user_id)),
       tags: tags.data.map((row) => row.tag_code),
       tagCodes: tagCodes.get("record_tag") ?? [],
     };
   ```

   i) replace the lines
   ```text

   /** What the new-lead form offers: the catalog codes, the active departments with their branch, and the caller's own placement. */
   ```
   with
   ```text

   ```

   j) replace the lines
   ```text
   export async function getLeadFormOptions() {
     const [codes, place] = await Promise.all([catalogCodes(["lead_source", "service_type", "priority_code"]), placeOptions()]);
     return {
   ```
   with
   ```text
   /** What the new-lead form offers: the catalog codes, the places above and the caller's own, and whether they may create one. */
   export async function getLeadFormOptions() {
     const [keys, codes, place] = await Promise.all([getPermissionKeys(), catalogCodes(["lead_source", "service_type", "priority_code"]), placeOptions()]);
     return {
       mayCreate: keys.has("CREATE_LEAD") && place.places.length > 0,
   ```

   k) replace the lines
   ```text
     const codes = await catalogCodes(["customer_type", "preferred_contact_method_code", "contact_method_type", "channel_code"]);
     return {
       customerTypes: codes.get("customer_type") ?? [],
       preferredContacts: codes.get("preferred_contact_method_code") ?? [],
       contactTypes: codes.get("contact_method_type") ?? [],
       channels: codes.get("channel_code") ?? [],
   ```
   with
   ```text
     const codes = await catalogCodes(["customer_type", "preferred_contact_method_code", "contact_method_type", "channel_code", "record_tag"]);
     return {
       customerTypes: codes.get("customer_type") ?? [],
       preferredContacts: codes.get("preferred_contact_method_code") ?? [],
       contactTypes: codes.get("contact_method_type") ?? [],
       channels: codes.get("channel_code") ?? [],
       tags: codes.get("record_tag") ?? [],
   ```

   l) replace the lines
   ```text
   export async function listTasks({ view }: { view: TaskView }) {
     const staff = await getStaff();
     let query = (await database()).from("tasks").select(TASK_ROW, { count: "exact" }).eq("is_archived", false);
   ```
   with
   ```text
   export async function listTasks({ view, branch }: { view: TaskView; branch?: string }) {
     const staff = await getStaff();
     let query = (await database()).from("tasks").select(TASK_ROW, { count: "exact" }).eq("is_archived", false);
     if (branch) query = query.eq("owner_branch_id", branch);
   ```

   m) replace the lines
   ```text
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
       if (error) fail("staff", error);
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
   ```
   with
   ```text
   /**
    * Who a task may go to. A task takes its owner's branch and department (create_task needs both, from an open-ended
    * primary placement) and the tasks policy then asks that the caller reaches them: everyone with VIEW_ALL_BRANCHES, the
    * caller's own branches with VIEW_BRANCH_DATA, else the caller's own departments. Anyone else would only be refused.
    */
   async function taskOwners(keys: ReadonlySet<string>, staffId: string) {
     const supabase = await database();
     const now = new Date().toISOString();
     const current = `ends_at.is.null,ends_at.gt.${now}`;
     const [placed, placements, roles] = await Promise.all([
       supabase
         .from("user_branch_assignments")
         .select("branch_id, department_id, user:users!user_branch_assignments_user_id_fkey!inner(id, full_name, email)")
         .eq("is_primary", true)
         .is("ends_at", null)
         .not("department_id", "is", null)
         .eq("user.is_active", true),
       supabase.from("user_branch_assignments").select("branch_id, department_id").eq("user_id", staffId).lte("starts_at", now).or(current),
       supabase.from("user_role_assignments").select("branch_id, department_id").eq("user_id", staffId).eq("is_active", true).lte("starts_at", now).or(current),
     ]);
     if (placed.error || placements.error || roles.error) fail("staff", placed.error || placements.error || roles.error);
     const mine = [...placements.data, ...roles.data];
     const owners = placed.data.filter(
       (p) =>
         keys.has("VIEW_ALL_BRANCHES") ||
         (mine.some((m) => m.branch_id === p.branch_id) && (keys.has("VIEW_BRANCH_DATA") || mine.some((m) => m.department_id === p.department_id))),
     );
     const people = new Map(owners.map((p) => [p.user.id, p.user]));
     return [...people.values()].sort((a, b) => a.full_name.localeCompare(b.full_name) || (a.email ?? "").localeCompare(b.email ?? ""));
   }

   /**
    * What the task forms offer, by the caller's permission keys: create (CREATE_TASK), move (COMPLETE_TASK) and hand over
    * (ASSIGN_TASK, which alone brings the staff list). Offering a control is a hint; create_task, advance_task and
    * assign_task decide.
    */
   export async function getTaskOptions() {
     const [codes, keys, staff] = await Promise.all([catalogCodes(["task_type_code", "priority_code"]), getPermissionKeys(), getStaff()]);
     const mayAssign = keys.has("ASSIGN_TASK");
     return {
       types: codes.get("task_type_code") ?? [],
       priorities: codes.get("priority_code") ?? [],
       mayCreate: keys.has("CREATE_TASK"),
       mayMove: keys.has("COMPLETE_TASK"),
       mayAssign,
       staffId: staff?.id ?? null,
       assignees: mayAssign && staff ? await taskOwners(keys, staff.id) : [],
   ```

   n) replace the lines
   ```text
    * share the one read.
    */
   const dashboardRows = cache(async () => {
     const now = new Date();
     const days = utcDays(now, CHART_DAYS);
     const { data, error } = await (await database()).rpc("workspace_dashboard", {
       p_sales_since: monthStart(now).toISOString(),
       p_activity_since: days[0],
     });
     if (error) fail("the workspace figures", error);
     const rows = data ?? [];
     return { days, of: (section: "lead" | "sale" | "booking" | "activity") => rows.filter((r) => r.section === section) };
   });

   /** The workspace's four figures and its open-lead chart. Sales are summed per currency, never mixed. */
   export async function getWorkspaceKpis() {
     const [{ of }, currency] = await Promise.all([dashboardRows(), getTenantCurrency()]);
   ```
   with
   ```text
    * share the one read. With a branch chosen in the top bar, branchRows answers in place of all but the caller's own sales.
    */
   const dashboardRows = cache(async (branch?: string) => {
     const now = new Date();
     const days = utcDays(now, CHART_DAYS);
     const { data, error } = await (await database()).rpc("workspace_dashboard", {
       p_sales_since: monthStart(now).toISOString(),
       p_activity_since: days[0],
     });
     if (error) fail("the workspace figures", error);
     const rows: DashboardRow[] = branch ? [...data.filter((r) => r.section === "sale"), ...(await branchRows(branch, days[0]))] : data;
     return { days, of: (section: DashboardRow["section"]) => rows.filter((r) => r.section === section) };
   });

   type DashboardRow = { section: string; code: string; day: string | null; item_count: number; mine_count: number; amount: number };

   /**
    * One branch's lead, booking and activity rows, shaped as workspace_dashboard's. The booking figures come from the
    * reporting views, which group by owner too, so a status or a day has several rows: the readers add them up. Open leads
    * are read whole for their value (everyRow refuses past its cap rather than show a part); closed ones are only counted.
    */
   async function branchRows(branch: string, since: string): Promise<DashboardRow[]> {
     const supabase = await database();
     const closed = async (code: string, codes: readonly string[]) => {
       const { count, error } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("branch_id", branch).in("lead_status_code", codes);
       if (error) fail("the branch's closed leads", error);
       return { section: "lead", code, day: null, item_count: count ?? 0, mine_count: 0, amount: 0 };
     };
     const [staff, open, won, lost, bookings, activity] = await Promise.all([
       getStaff(),
       everyRow("the branch's open leads", (from, to) =>
         supabase.from("leads").select("lead_status_code, owner_user_id, expected_value", { count: "exact" }).eq("branch_id", branch).in("lead_status_code", OPEN_STATUSES).order("id").range(from, to),
       ),
       closed("won", ["won", "converted"]),
       closed("lost", ["lost"]),
       everyRow("the branch's bookings", (from, to) =>
         supabase.from("booking_pipeline").select("booking_status_code, booking_count", { count: "exact" }).eq("branch_id", branch).order("booking_status_code").order("owner_user_id").range(from, to),
       ),
       everyRow("the branch's new bookings", (from, to) =>
         supabase.from("sales_activity").select("activity_date, bookings_created", { count: "exact" }).eq("branch_id", branch).gte("activity_date", since).order("activity_date").order("owner_user_id").range(from, to),
       ),
     ]);
     return [
       ...open.map((r) => ({ section: "lead", code: r.lead_status_code, day: null, item_count: 1, mine_count: r.owner_user_id === staff?.id ? 1 : 0, amount: Number(r.expected_value ?? 0) })),
       won,
       lost,
       ...bookings.map((r) => ({ section: "booking", code: r.booking_status_code ?? "", day: null, item_count: Number(r.booking_count ?? 0), mine_count: 0, amount: 0 })),
       ...activity.map((r) => ({ section: "activity", code: "", day: r.activity_date, item_count: Number(r.bookings_created ?? 0), mine_count: 0, amount: 0 })),
     ];
   }

   /** The workspace's four figures and its open-lead chart. Sales are summed per currency, never mixed. */
   export async function getWorkspaceKpis(branch?: string) {
     const [{ of }, currency] = await Promise.all([dashboardRows(branch), getTenantCurrency()]);
   ```

   o) replace the lines
   ```text
   export async function getBookingCharts() {
     const { days, of } = await dashboardRows();
   ```
   with
   ```text
   export async function getBookingCharts(branch?: string) {
     const { days, of } = await dashboardRows(branch);
   ```

   p) replace the lines
   ```text
   }: {
     status: QuotationStatus | null;
     page: number;
     leadId?: string;
     customerId?: string;
     q?: string;
     sort?: SortOf<"quotations">;
   }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("quotations").select(QUOTATION_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("quotation_status_code", status);
     if (leadId) query = query.eq("lead_id", leadId);
     if (customerId) query = query.eq("customer_id", customerId);
   ```
   with
   ```text
     branch,
   }: {
     status: QuotationStatus | null;
     page: number;
     leadId?: string;
     customerId?: string;
     q?: string;
     sort?: SortOf<"quotations">;
     branch?: string;
   }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("quotations").select(QUOTATION_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("quotation_status_code", status);
     if (leadId) query = query.eq("lead_id", leadId);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
   ```

   q) replace the lines
   ```text
   type DeskList<S> = { status: S | null; page: number; customerId?: string; q?: string };

   /** Service requests as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listServiceRequests({ status, page, customerId, q = "", sort = "newest" }: DeskList<ServiceRequestStatus> & { sort?: SortOf<"service_requests"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("service_requests").select(SERVICE_REQUEST_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("service_request_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
     query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("service requests", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /** Complaints as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listComplaints({ status, page, customerId, q = "", sort = "newest" }: DeskList<ComplaintStatus> & { sort?: SortOf<"complaints"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("complaints").select(COMPLAINT_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("complaint_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
   ```
   with
   ```text
   type DeskList<S> = { status: S | null; page: number; customerId?: string; q?: string; branch?: string };

   /** Service requests as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listServiceRequests({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ServiceRequestStatus> & { sort?: SortOf<"service_requests"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("service_requests").select(SERVICE_REQUEST_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("service_request_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
     if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
     query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("service requests", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /** Complaints as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listComplaints({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ComplaintStatus> & { sort?: SortOf<"complaints"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("complaints").select(COMPLAINT_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("complaint_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
   ```

   r) replace the lines
   ```text
   export async function listConversations({ status, page, customerId, q = "", sort = "updated" }: DeskList<ConversationStatus> & { sort?: SortOf<"conversations"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("conversations").select(CONVERSATION_ROW, { count: "exact" });
     if (status) query = query.eq("conversation_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
   ```
   with
   ```text
   export async function listConversations({ status, page, customerId, q = "", sort = "updated", branch }: DeskList<ConversationStatus> & { sort?: SortOf<"conversations"> }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("conversations").select(CONVERSATION_ROW, { count: "exact" });
     if (status) query = query.eq("conversation_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
   ```

   s) replace the lines
   ```text
   }: {
     status: BookingStatus | null;
     page: number;
     customerId?: string;
     leadId?: string;
     quotationId?: string;
     q?: string;
     sort?: SortOf<"bookings">;
   }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("bookings").select(BOOKING_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("booking_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (leadId) query = query.eq("lead_id", leadId);
     if (quotationId) query = query.eq("quotation_id", quotationId);
   ```
   with
   ```text
     branch,
   }: {
     status: BookingStatus | null;
     page: number;
     customerId?: string;
     leadId?: string;
     quotationId?: string;
     q?: string;
     sort?: SortOf<"bookings">;
     branch?: string;
   }) {
     const { from, to } = pageRange(page);
     let query = (await database()).from("bookings").select(BOOKING_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("booking_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (leadId) query = query.eq("lead_id", leadId);
     if (quotationId) query = query.eq("quotation_id", quotationId);
     if (branch) query = query.eq("branch_id", branch);
   ```

   t) replace the lines
   ```text
   export async function getBookingOptions() {
     const supabase = await database();
     const [keys, codes, currency, place, countries, suppliers, staff] = await Promise.all([
       getPermissionKeys(),
       catalogCodes(["service_type", "booking_cancellation_reason_code", "passenger_type", ...DETAIL_CATALOG_TYPES]),
       getTenantCurrency(),
       placeOptions(),
       supabase.from("countries").select("code").eq("is_active", true).order("code"),
   ```
   with
   ```text
   export async function getBookingOptions(locale: string) {
     const supabase = await database();
     const [keys, codes, currency, place, countries, suppliers, staff] = await Promise.all([
       getPermissionKeys(),
       catalogCodes(["service_type", "booking_cancellation_reason_code", "passenger_type", ...DETAIL_CATALOG_TYPES]),
       getTenantCurrency(),
       placeOptions(),
       supabase.from("countries").select("code, is_active"),
   ```

   u) replace the line
   ```text
       countries: countries.data.map((c) => c.code),
   ```
   with
   ```text
       countries: countryList(locale, countries.data),
   ```

   v) immediately after the lines
   ```text
     return { rows, currency };
   }

   ```
   insert
   ```text
   /**
    * What each seller sold in [from, to), per currency, largest first: the company's, or one branch's. The database
    * function adds up and authorises it (VIEW_FINANCIAL_DOCUMENTS); cancelled and archived items are left out there.
    */
   export async function listTeamSales({ from, to, branch }: { from: string; to: string; branch?: string }) {
     const supabase = await database();
     const [{ data, error }, currency] = await Promise.all([
       supabase.rpc("team_sales_performance", { p_from: from, p_to: to, ...(branch ? { p_branch_id: branch } : {}) }),
       getTenantCurrency(),
     ]);
     if (error) fail("team sales", error);
     return { rows: data, currency };
   }

   ```

   w) replace the lines
   ```text
   /** The company's branches by name, each with its departments; inactive ones are kept and marked. */
   export async function listBranches() {
     const { data, error } = await (await database())
       .from("branches")
       .select("id, name, slug, primary_phone, address, is_active, departments:departments!departments_branch_id_fkey(id, name, department_type_code, is_active)")
       .order("name")
       .order("id");
     if (error) fail("branches", error);
     return data.map((b) => ({ ...b, departments: [...b.departments].sort((x, y) => x.name.localeCompare(y.name)) }));
   }
   ```
   with
   ```text
   /** The company's branches by name, each with its departments; inactive ones are kept and marked. Cached per request. */
   export const listBranches = cache(async () => {
     const { data, error } = await (await database())
       .from("branches")
       .select("id, name, slug, primary_phone, address, is_active, departments:departments!departments_branch_id_fkey(id, name, department_type_code, is_active)")
       .order("name")
       .order("id");
     if (error) fail("branches", error);
     return data.map((b) => ({ ...b, departments: [...b.departments].sort((x, y) => x.name.localeCompare(y.name)) }));
   });
   ```

   x) replace the lines
   ```text
   /**
    * One member as the admin pages show them: every role grant and placement (ended ones kept, newest first), the choices
    * the assign forms offer, and, with MANAGE_PERMISSIONS, their itemised permissions as the database computes them.
    * Null when RLS hides the member (another company) or the id is not one.
    */
   export const getStaffDetail = cache(async (id: string) => {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const [options, user, grants, placements, roles, structure] = await Promise.all([
       getAdminOptions(),
       supabase.from("users").select("id, full_name, email, phone, is_active, auth_user_id, created_at").eq("id", id).maybeSingle(),
       supabase
         .from("user_role_assignments")
         .select(
           "id, scope_type, starts_at, ends_at, is_active, role:roles!user_role_assignments_role_id_fkey(code), branch:branches!user_role_assignments_branch_id_fkey(name), department:departments!user_role_assignments_department_id_fkey(name)",
         )
         .eq("user_id", id)
         .order("created_at", { ascending: false }),
       supabase
         .from("user_branch_assignments")
         .select(
           "id, is_primary, transfer_type_code, starts_at, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(name), department:departments!user_branch_assignments_department_id_fkey(name)",
         )
         .eq("user_id", id)
         .order("created_at", { ascending: false }),
       supabase.from("roles").select("code").eq("is_active", true).order("code"),
       structureChoices(),
     ]);
     if (user.error || grants.error || placements.error || roles.error) fail("the staff member", user.error || grants.error || placements.error || roles.error);
     if (!user.data) return null;
     const now = Date.now();
     const u = user.data;
     let permissions: (MemberPermission & { mayChange: boolean })[] | null = null;
     if (options.mayReadPermissions) {
       const [rows, keys] = await Promise.all([memberPermissions(id), getPermissionKeys()]);
       permissions = rows.map((p) => ({ ...p, mayChange: mayChangePermission(p, keys) }));
     }
     return {
       options,
   ```
   with
   ```text
   const roleGrant = (g: { scope_type: string; branch_id: string | null; department_id: string | null; role: { code: string } | null }) => ({
     role: g.role?.code ?? "",
     scope: g.scope_type === "branch" || g.scope_type === "department" ? (g.scope_type as "branch" | "department") : ("tenant" as const),
     branchId: g.branch_id,
     departmentId: g.department_id,
   });

   /** A person's role grants in force now, with the part of the company each one covers. */
   async function roleGrants(userId: string) {
     const { data, error } = await (await database())
       .from("user_role_assignments")
       .select("scope_type, branch_id, department_id, is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)")
       .eq("user_id", userId);
     if (error) fail("the role grants", error);
     const now = Date.now();
     return data.filter((g) => live(g, now)).map(roleGrant);
   }

   /**
    * One member as the admin pages show them: every role grant and placement (ended ones kept, newest first), the choices
    * the assign forms offer, what the viewer may change about this member (reach.ts: people below them, in the parts of
    * the company they run), and, with MANAGE_PERMISSIONS, their itemised permissions as the database computes them.
    * Null when RLS hides the member (another company) or the id is not one.
    */
   export const getStaffDetail = cache(async (id: string) => {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const [viewer, keys, held, options, user, grants, placements, roles, structure] = await Promise.all([
       getStaff(),
       getPermissionKeys(),
       getHeldKeys(),
       getAdminOptions(),
       supabase.from("users").select("id, full_name, email, phone, is_active, auth_user_id, created_at").eq("id", id).maybeSingle(),
       supabase
         .from("user_role_assignments")
         .select(
           "id, scope_type, branch_id, department_id, starts_at, ends_at, is_active, role:roles!user_role_assignments_role_id_fkey(code), branch:branches!user_role_assignments_branch_id_fkey(name), department:departments!user_role_assignments_department_id_fkey(name)",
         )
         .eq("user_id", id)
         .order("created_at", { ascending: false }),
       supabase
         .from("user_branch_assignments")
         .select(
           "id, is_primary, transfer_type_code, branch_id, department_id, starts_at, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(name), department:departments!user_branch_assignments_department_id_fkey(name)",
         )
         .eq("user_id", id)
         .order("created_at", { ascending: false }),
       listRoles(),
       structureChoices(),
     ]);
     if (user.error || grants.error || placements.error) fail("the staff member", user.error || grants.error || placements.error);
     if (!user.data || !viewer) return null;
     const now = Date.now();
     const u = user.data;
     const notEnded = (row: { ends_at: string | null }) => row.ends_at === null || Date.parse(row.ends_at) > now;
     const manager = { id: viewer.id, grants: await roleGrants(viewer.id) };
     const position = {
       grants: grants.data.filter((g) => g.is_active && notEnded(g)).map(roleGrant),
       placements: placements.data.filter(notEnded).map((p) => ({ scope: "branch" as const, branchId: p.branch_id, departmentId: p.department_id })),
     };
     const mayManageMember = options.mayManageUsers && managesMember(manager, id, position);
     const roleKeys = roles.filter((r) => r.isActive).map((r) => ({ code: r.code, keys: r.permissions.map((p) => p.key) }));
     const grantable = new Set(roleKeys.filter((r) => managesRole(manager, held, r)).map((r) => r.code));
     let permissions: (MemberPermission & { mayChange: boolean })[] | null = null;
     if (options.mayReadPermissions) {
       const reached = reaches(manager, id, position);
       permissions = (await memberPermissions(id)).map((p) => ({ ...p, mayChange: reached && mayChangePermission(p, keys) }));
     }
     return {
       options,
       isSelf: viewer.id === id,
       mayManageMember,
       // The account itself: suspend or restore it, reset its password or authenticator (request_user_security_action).
       maySecure: options.mayManageUsers && u.auth_user_id !== null && reaches(manager, id, position),
       // Suspending a member ends what their roles allow, so it takes every one of those roles (guard_membership_authority).
       maySuspend: position.grants.every((g) => grantable.has(g.role)),
       mayGrantWholeCompany: managesUnit(manager, { scope: "tenant", branchId: null, departmentId: null }),
   ```

   y) immediately after the line
   ```text
         live: live(g, now),
   ```
   insert
   ```text
         mayEnd: mayManageMember && live(g, now) && grantable.has(g.role?.code ?? ""),
   ```

   z) replace the lines
   ```text
         open: p.ends_at === null || Date.parse(p.ends_at) > now,
       })),
       roles: roles.data.map((r) => r.code),
       structure,
   ```
   with
   ```text
         open: notEnded(p),
         mayEnd: mayManageMember && notEnded(p),
       })),
       roles: roleKeys.flatMap((r) => (grantable.has(r.code) ? [r.code] : [])),
       structure: structure.flatMap((b) => {
         const whole = managesUnit(manager, { scope: "branch", branchId: b.id, departmentId: null });
         const departments = b.departments.filter((d) => managesUnit(manager, { scope: "department", branchId: b.id, departmentId: d.id }));
         return whole || departments.length > 0 ? [{ ...b, whole, departments }] : [];
       }),
   ```

   The resulting file's Git blob is a074527d0ec73ef4f31e551194c224028ea5f5e0.

120. Check whether `apps/web/src/lib/csv.test.ts` contains `expect(csvTemplate(IMPORT_COLUMNS.suppliers.columns)).toBe("supplierName,supplierType,phone,email,paymentTerm,creditLimit\r\n");`; if so record Already Applied when its Git blob is e732279267c5984fa51177b3baabca5730cdff00, and otherwise stop and report. Otherwise make exactly this one edit (the CSV reader unit tests), each matched once, and change nothing else:

   a) replace the line
   ```text
       expect(csvTemplate("suppliers")).toBe("supplierName,supplierType,phone,email,paymentTerm,creditLimit\r\n");
   ```
   with
   ```text
       expect(csvTemplate(IMPORT_COLUMNS.suppliers.columns)).toBe("supplierName,supplierType,phone,email,paymentTerm,creditLimit\r\n");
   ```

   The resulting file's Git blob is e732279267c5984fa51177b3baabca5730cdff00.

121. Check whether `apps/web/src/lib/csv.ts` contains `export function csvTemplate(columns: readonly string[]) {`; if so record Already Applied when its Git blob is 19955391f1d5244e65aa3fc6a3860082adfa9bb1, and otherwise stop and report. Otherwise make exactly this one edit (the CSV reader), each matched once, and change nothing else:

   a) replace the lines
   ```text
   export function csvTemplate(entity: ImportEntity) {
     return `${IMPORT_COLUMNS[entity].columns.join(",")}\r\n`;
   ```
   with
   ```text
   export function csvTemplate(columns: readonly string[]) {
     return `${columns.join(",")}\r\n`;
   ```

   The resulting file's Git blob is 19955391f1d5244e65aa3fc6a3860082adfa9bb1.

122. Check whether `apps/web/src/lib/dal.ts` contains `export const getHeldKeys = cache(`; if so record Already Applied when its Git blob is c2d95f447d32837a79ad47e40c7cd431ae897e32, and otherwise stop and report. Otherwise make exactly this one edit (the session checks, with the permission keys of the person), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   export const getPermissionKeys = cache(async () => new Set((await getEffectivePermissions()).flatMap((p) => (p.effective ? [p.permission_key] : []))));

   ```
   insert
   ```text
   /** The keys the caller holds whatever the plan includes: what the database asks of someone granting or ending a role. */
   export const getHeldKeys = cache(
     async () => new Set((await getEffectivePermissions()).flatMap((p) => (!p.user_deny && (p.user_grant || p.from_role) ? [p.permission_key] : []))),
   );

   ```

   The resulting file's Git blob is c2d95f447d32837a79ad47e40c7cd431ae897e32.

123. Check whether `apps/web/src/lib/messages.test.ts` contains `if (FROM_THE_DATABASE.some((p) => key.startsWith(p)) || literals.has(key)) return true;`; if so record Already Applied when its Git blob is 38ea6d02d7c5e11a00a2813e514e89f233be46e0, and otherwise stop and report. Otherwise make exactly these 2 edits (the unit test that finds unused messages), each matched once, and change nothing else:

   a) replace the line
   ```text
   // prefix (`t(\`move.${code}\`)`), or names its parent as a group (`codeLabel(t, "invoiceStatus", code)`).
   ```
   with
   ```text
   // prefix (`t(\`move.${code}\`)`), or names its parent as a group (`codeLabel(t, "invoiceStatus", code)`), or
   // names the whole key (`label: "Shell.groupCrm"`).
   ```

   b) replace the line
   ```text
     if (FROM_THE_DATABASE.some((p) => key.startsWith(p))) return true;
   ```
   with
   ```text
     if (FROM_THE_DATABASE.some((p) => key.startsWith(p)) || literals.has(key)) return true;
   ```

   The resulting file's Git blob is 38ea6d02d7c5e11a00a2813e514e89f233be46e0.

124. Check whether `apps/web/src/lib/sales.test.ts` contains `describe("teamTotals", () => {`; if so record Already Applied when its Git blob is 65c01ae596b84c4324ff1be4002107cf4901ed51, and otherwise stop and report. Otherwise make exactly these 2 edits (the sales totals unit tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { salesTotals, toCsv } from "./sales";
   ```
   with
   ```text
   import { salesTotals, teamTotals, toCsv } from "./sales";
   ```

   b) immediately after the lines
   ```text
       expect(salesTotals([{ currency_code: "EGP", selling_amount: "x", employee_commission: null }])).toEqual([{ currency: "EGP", items: 1, sales: 0, commission: 0 }]);
     });
   });

   ```
   insert
   ```text
   describe("teamTotals", () => {
     const row = (currency_code: string | null, selling_total: string | number, over = {}) => ({ currency_code, item_count: 2, selling_total, cost_total: "0.1", gross_profit: "0.2", commission_total: null, company_profit: "-5.25", ...over });

     it("adds the sellers up per currency, in cents, largest sales first; a loss stays a loss", () => {
       expect(teamTotals([row("EGP", "0.1"), row(null, 0.2, { item_count: 1 }), row("USD", "100")], "EGP")).toEqual([
         { currency: "USD", items: 2, sales: 100, cost: 0.1, grossProfit: 0.2, commission: 0, companyProfit: -5.25 },
         { currency: "EGP", items: 3, sales: 0.3, cost: 0.2, grossProfit: 0.4, commission: 0, companyProfit: -10.5 },
       ]);
     });

     it("answers nothing for no rows", () => {
       expect(teamTotals([])).toEqual([]);
     });
   });

   ```

   The resulting file's Git blob is 65c01ae596b84c4324ff1be4002107cf4901ed51.

125. Check whether `apps/web/src/lib/sales.ts` contains `export function teamTotals(rows: readonly TeamFigures[], fallback = "") {`; if so record Already Applied when its Git blob is a4cda170c70403948816d6038d95a3a9a4f85423, and otherwise stop and report. Otherwise make exactly these 2 edits (the sales totals and CSV text), each matched once, and change nothing else:

   a) replace the line
   ```text
    * Pure helpers for the My sales page and its CSV export: totals per currency and CSV text. No database access;
   ```
   with
   ```text
    * Pure helpers for the My sales and Team sales pages and their CSV exports: totals per currency and CSV text. No database access;
   ```

   b) immediately after the lines
   ```text
       .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
   }

   ```
   insert
   ```text
   export type TeamFigures = { currency_code: string | null; item_count: Amount; selling_total: Amount; cost_total: Amount; gross_profit: Amount; commission_total: Amount; company_profit: Amount };
   export type TeamTotal = { currency: string; items: number; sales: number; cost: number; grossProfit: number; commission: number; companyProfit: number };

   /** The sellers' rows added up per currency, by salesTotals' rules: in cents, never mixed, largest sales first. */
   export function teamTotals(rows: readonly TeamFigures[], fallback = "") {
     const totals = new Map<string, number[]>();
     for (const row of rows) {
       const currency = row.currency_code ?? fallback;
       const parts = [Number(row.item_count ?? 0) * 100, ...[row.selling_total, row.cost_total, row.gross_profit, row.commission_total, row.company_profit].map(cents)];
       const before = totals.get(currency);
       totals.set(currency, before ? before.map((sum, i) => sum + parts[i]) : parts);
     }
     return [...totals]
       .map(([currency, sums]): TeamTotal => {
         const [items, sales, cost, grossProfit, commission, companyProfit] = sums.map((sum) => sum / 100);
         return { currency, items, sales, cost, grossProfit, commission, companyProfit };
       })
       .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
   }

   ```

   The resulting file's Git blob is a4cda170c70403948816d6038d95a3a9a4f85423.

126. Check whether `apps/web/vitest.config.ts` contains `export default defineConfig({ resolve: { tsconfigPaths: true }, test: { include: ["src/**/*.test.ts"] } });`; if so record Already Applied when its Git blob is 28bc280bd885e185a624316974e54635463d8d05, and otherwise stop and report. Otherwise make exactly this one edit (the unit tests read the path aliases of the app), each matched once, and change nothing else:

   a) replace the line
   ```text
   export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
   ```
   with
   ```text
   export default defineConfig({ resolve: { tsconfigPaths: true }, test: { include: ["src/**/*.test.ts"] } });
   ```

   The resulting file's Git blob is 28bc280bd885e185a624316974e54635463d8d05.

127. Check whether `apps/web/e2e/branches.spec.ts` contains `test("a director reads the team's sales, shows one branch at a time, and moves and tags a customer", async ({ page, request }) => {`; if so record Already Applied when its Git blob is b37bc028f2426a52953a3598def108f75a6648dd, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the branch view, branch move and structure tests), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, leadBody, sell, SELLING, SINAI, sql, tokenOf, unfold, unique } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   // G26 and G27: what someone over every branch sees and does. The director is a Sinai CEO (VIEW_ALL_BRANCHES and
   // VIEW_FINANCIAL_DOCUMENTS; high risk, so TOTP is enrolled inline and the account signs in once, in one test). The branch
   // shown narrows lists and figures only: what may be read stays the database's decision.
   const T = en.TeamSales;
   const V = en.BranchView;

   test("a director reads the team's sales, shows one branch at a time, and moves and tags a customer", async ({ page, request }) => {
     test.setTimeout(180_000);
     await signIn(page, "en", accountEmail(test.info().project.name, "director"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     const db = api(request, await tokenOf(page.context()));
     const call = async (fn: string, body: object) => {
       const answer = await db.rpc(fn, body);
       expect(answer.status(), fn).toBe(200);
       return (await answer.json()) as string;
     };
     const otherName = unique("Siwa");
     const other = await call("create_branch", { p_name: otherName, p_slug: `siwa-${randomUUID().slice(0, 8)}` });
     const customerName = unique("Farida Adel");
     const customer = await call("create_customer", { p_customer_type_code: "person", p_full_name: customerName, p_branch_id: SINAI.branch });
     const made = await sell(db);
     const me = "Magdy Anwar";
     const show = async (from: string, to: string) => {
       await page.getByRole("button", { name: `${V.label}: ${from}` }).click();
       await page.getByRole("menuitemradio", { name: to }).click();
       await expect(page.getByTestId("branch-switch")).toContainText(to);
     };
     try {
       // Every seller's sales, cost and profit, with this sale in them and in the CSV.
       await page.goto("/en/app/team-sales");
       await expect(page.getByRole("heading", { level: 1, name: T.title })).toBeVisible();
       const row = page.getByTestId("seller-row").filter({ hasText: me });
       await expect(row).toHaveCount(1);
       await expect(row).toContainText(SELLING.toLocaleString("en-US"));
       await expect(row).toContainText("1,000");
       await expect(page.getByTestId("team-totals").getByTestId("total-sales").first()).toBeVisible();
       await expectAccessible(page);
       const href = (await page.getByTestId("export-csv").getAttribute("href"))!;
       expect(await (await page.request.get(href)).text()).toContain(me);

       // The new branch alone: no sale, no customer; the figures, the list and the export agree.
       await show(V.all, otherName);
       await expect(page.getByText(T.empty)).toBeVisible();
       await expect(page.getByTestId("sales-period")).toContainText(otherName);
       expect(await (await page.request.get(href)).text()).not.toContain(me);
       const find = `/en/app/customers?q=${encodeURIComponent(customerName)}`;
       const found = page.getByRole("link", { name: customerName });
       await page.goto(find);
       await expect(page.getByTestId("branch-switch")).toContainText(otherName);
       await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
       await expect(found).toHaveCount(0);

       // The customer moves to that branch and is now on its list.
       await page.goto(`/en/app/customers/${customer}`);
       const move = await unfold(page, en.Crm.write.moveBranch);
       await move.getByLabel(en.Crm.write.newBranch).selectOption(other);
       await move.getByRole("button", { name: en.Crm.write.moveBranch, exact: true }).click();
       await expect.poll(() => sql(`select branch_id from public.customers where id = '${customer}'`)).toBe(other);
       await page.goto(find);
       await expect(found.first()).toBeVisible();

       // Back to the whole company, where the sale is counted again.
       await show(otherName, V.all);
       await page.goto("/en/app/team-sales");
       await expect(row).toHaveCount(1);

       // Tags: one press adds, the next takes off, on a customer and on a lead.
       const lead = await call("create_lead", { ...leadBody(unique("Siwa weekend")) });
       for (const [path, table, column, id] of [
         ["customers", "customer_tags", "customer_id", customer],
         ["leads", "lead_tags", "lead_id", lead],
       ] as const) {
         const held = () => sql(`select count(*) from public.${table} where ${column} = '${id}' and is_active`);
         await page.goto(`/en/app/${path}/${id}`);
         const vip = page.getByRole("form", { name: en.Crm.tags }).getByRole("button", { name: en.Crm.tag.vip });
         await expect(vip).toHaveAttribute("aria-pressed", "false");
         await vip.click();
         await expect(vip).toHaveAttribute("aria-pressed", "true");
         expect(held()).toBe("1");
         await vip.click();
         await expect(vip).toHaveAttribute("aria-pressed", "false");
         expect(held()).toBe("0");
       }
       await expectAccessible(page);

       // The same page in Arabic, right to left.
       await page.goto("/ar/app/team-sales");
       await expect(page.getByRole("heading", { level: 1, name: ar.TeamSales.title })).toBeVisible();
       await expect(page.getByTestId("branch-switch")).toContainText(ar.BranchView.all);
       await expectAccessible(page);
     } finally {
       await made.cleanup();
       await db.rpc("set_branch_active", { p_branch_id: other, p_is_active: false });
     }
   });

   test("a seller has no branch to choose and no team figures, and a forged choice changes nothing", async ({ page, request }) => {
     await as(page, "seller");
     await expect(page.getByTestId("branch-switch")).toHaveCount(0);
     await page.goto("/en/app/team-sales");
     await expect(page.getByText(T.noKey)).toBeVisible();
     await expect(page.getByTestId("seller-row")).toHaveCount(0);
     const month = new Date().toISOString().slice(0, 7);
     expect((await page.request.get(`/en/app/team-sales/export?month=${month}`)).status()).toBe(403);
     const refused = await api(request, await tokenOf(page.context())).rpc("team_sales_performance", { p_from: `${month}-01`, p_to: `${month}-02` });
     expect(refused.status()).toBe(403);

     // Another branch written into the cookie by hand neither brings the control nor hides this branch's customers.
     const own = sql(`select id from public.customers where branch_id = '${SINAI.branch}' and primary_email is not null limit 1`);
     const ownEmail = sql(`select primary_email from public.customers where id = '${own}'`);
     const elsewhere = sql(`select id from public.branches where id <> '${SINAI.branch}' limit 1`);
     await page.context().addCookies([{ name: "branch", value: elsewhere, url: new URL(page.url()).origin }]);
     await page.goto(`/en/app/customers?q=${encodeURIComponent(ownEmail)}`);
     await expect(page.getByRole("main").locator(`a[href$="/customers/${own}"]`).first()).toBeVisible();
     await expect(page.getByTestId("branch-switch")).toHaveCount(0);

     // Nor may they move a customer or see where one could go.
     await page.goto(`/en/app/customers/${own}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(page.locator("summary", { hasText: en.Crm.write.moveBranch })).toHaveCount(0);
   });
   ```

   The resulting file's Git blob is b37bc028f2426a52953a3598def108f75a6648dd.

128. Check whether `apps/web/e2e/themes.spec.ts` contains `async function asEmployee(page: Page, locale: "en" | "ar") {`; if so record Already Applied when its Git blob is caab443b8a85c4cf0b7302c629a705c878d19e8e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the theme, lighting and Help tests), and change nothing else:

   ```text
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { expectAccessible, signIn } from "./support";

   // G28: the theme and the lighting, two choices apart from each other, and the guide behind Help.
   const THEMES = ["fluent", "glass", "material", "graphite"] as const;
   const LIGHTINGS = ["light", "dark", "dim", "contrast"] as const;
   const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

   async function asEmployee(page: Page, locale: "en" | "ar") {
     await signIn(page, locale, accountEmail(test.info().project.name, "employee"), (locale === "ar" ? ar : en).SignIn);
     await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
   }

   /** The colours the page itself resolves: what a token stands for depends on both choices. */
   const token = (page: Page, name: string) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

   test("the theme and the lighting are chosen apart, and both outlive a reload", async ({ page }) => {
     await page.emulateMedia({ colorScheme: "light" });
     await asEmployee(page, "en");
     const html = page.locator("html");
     await expect(html).not.toHaveAttribute("data-theme");
     await shown(page, "theme-toggle").click();
     await expect(shown(page, "theme-fluent")).toHaveAttribute("aria-checked", "true");
     await shown(page, "theme-glass").click();
     await expect(html).toHaveAttribute("data-theme", "glass");
     await expect(html).toHaveClass(/\blight\b/);
     await shown(page, "lighting-dark").click();
     await expect(html).toHaveClass(/\bdark\b/);
     await expect(html).toHaveAttribute("data-theme", "glass");

     await page.reload();
     await expect(html).toHaveAttribute("data-theme", "glass");
     await expect(html).toHaveClass(/\bdark\b/);

     await page.goto("/en/app/settings");
     await expect(shown(page, "appearance-glass")).toHaveAttribute("aria-pressed", "true");
     await expect(shown(page, "appearance-dark")).toHaveAttribute("aria-pressed", "true");
     await shown(page, "appearance-fluent").click();
     await expect(html).not.toHaveAttribute("data-theme");
     await expect(html).toHaveClass(/\bdark\b/);
   });

   // One test per theme: sixteen axe scans in one test outran its 60 s budget once under a full run (66 s against 41-44 s).
   for (const theme of THEMES) {
     test(`the ${theme} theme is readable in every lighting`, async ({ page }) => {
       await asEmployee(page, "en");
       const html = page.locator("html");
       for (const lighting of LIGHTINGS) {
         await page.evaluate(([t, l]) => {
           localStorage.setItem("orvion.theme", t);
           localStorage.setItem("theme", l);
         }, [theme, lighting] as const);
         await page.goto("/en/app/leads");
         await expect(shown(page, "theme-toggle")).toBeVisible();
         await expect(html).toHaveClass(new RegExp(`\\b${lighting}\\b`));
         if (theme === "fluent") await expect(html).not.toHaveAttribute("data-theme");
         else await expect(html).toHaveAttribute("data-theme", theme);
         await expectAccessible(page);
       }
     });
   }

   test("high contrast looks the same in every theme, and each theme lights differently", async ({ page }) => {
     await asEmployee(page, "en");
     const html = page.locator("html");
     const contrast = new Set<string>();
     const light = new Set<string>();
     for (const theme of THEMES) {
       for (const lighting of ["light", "contrast"] as const) {
         await page.evaluate(([t, l]) => {
           localStorage.setItem("orvion.theme", t);
           localStorage.setItem("theme", l);
         }, [theme, lighting] as const);
         await page.goto("/en/app/leads");
         await expect(html).toHaveClass(new RegExp(`\\b${lighting}\\b`));
         if (lighting === "contrast") contrast.add(await token(page, "--primary"));
         else light.add(`${await token(page, "--canvas")} ${await token(page, "--primary")}`);
       }
     }
     expect(contrast.size).toBe(1);
     expect(light.size).toBe(THEMES.length);
   });

   // Owner 2026-12-18: no two themes may look alike. Seven things a person sees at once; any two themes share at most three.
   test("each theme is its own design language, not a recolour", async ({ page }) => {
     await asEmployee(page, "en");
     const prints: Record<string, string[]> = {};
     for (const theme of THEMES) {
       await page.evaluate((t) => {
         localStorage.setItem("orvion.theme", t);
         localStorage.setItem("theme", "light");
       }, theme);
       await page.goto("/en/app/leads");
       await expect(shown(page, "theme-toggle")).toBeVisible();
       prints[theme] = await page.evaluate(() => {
         const host = document.querySelector("main") ?? document.body;
         const card = host.appendChild(document.createElement("div"));
         card.className = "surface";
         const row = host.appendChild(document.createElement("div"));
         row.className = "surface-row";
         row.textContent = "probe";
         const button = document.querySelector('[data-slot="button"]:not(.rounded-full)');
         const c = getComputedStyle(card);
         const alpha = /\/\s*([\d.]+)\)$/.exec(c.backgroundColor)?.[1] ?? /rgba\([^)]*,\s*([\d.]+)\)$/.exec(c.backgroundColor)?.[1] ?? "1";
         const b = button ? getComputedStyle(button) : null;
         const values = [
           getComputedStyle(document.body).fontFamily,
           c.borderTopLeftRadius,
           alpha,
           c.boxShadow,
           b?.borderTopLeftRadius ?? "none",
           b?.transitionTimingFunction ?? "none",
           getComputedStyle(row).paddingTop,
         ];
         card.remove();
         row.remove();
         return values;
       });
     }
     for (const [i, a] of THEMES.entries()) {
       for (const b of THEMES.slice(i + 1)) {
         const shared = prints[a].filter((v, k) => v === prints[b][k]).length;
         expect(shared, `${a} and ${b} share ${shared} of 7: ${JSON.stringify([prints[a], prints[b]])}`).toBeLessThanOrEqual(3);
       }
     }
   });

   test("a page prints as dark ink on white paper from any look", async ({ page }) => {
     await asEmployee(page, "en");
     await page.evaluate(() => {
       localStorage.setItem("orvion.theme", "glass");
       localStorage.setItem("theme", "dark");
     });
     await page.goto("/en/app/leads");
     await expect(page.locator("html")).toHaveClass(/\bdark\b/);
     await page.emulateMedia({ media: "print" });
     // Painted on a canvas, so a colour in any notation comes back as the bytes it shows.
     const paint = () =>
       page.evaluate(() => {
         const draw = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
         const bytes = (colour: string) => {
           draw.fillStyle = "white";
           draw.fillRect(0, 0, 1, 1);
           draw.fillStyle = colour;
           draw.fillRect(0, 0, 1, 1);
           return Math.max(...draw.getImageData(0, 0, 1, 1).data.slice(0, 3));
         };
         return { paper: bytes(getComputedStyle(document.body).backgroundColor), ink: bytes(getComputedStyle(document.querySelector("main h1")!).color) };
       });
     await expect.poll(async () => (await paint()).paper).toBe(255);
     expect((await paint()).ink).toBeLessThan(90);
   });

   for (const locale of ["en", "ar"] as const) {
     const text = locale === "ar" ? ar : en;
     test(`Help opens on the guide of this page, in ${locale}`, async ({ page }) => {
       await asEmployee(page, locale);
       await page.goto(`/${locale}/app/leads`);
       const open = shown(page, "help-open");
       await expect(open).toHaveAccessibleName(text.Help.title);
       await open.click();
       const panel = page.getByTestId("help-panel");
       await expect(panel.getByTestId("help-topic-leads")).toContainText(text.Crm.newLead);
       await expect(panel).not.toContainText("[");
       await expect(panel.getByText(text.Help.thisPage)).toBeVisible();
       await expectAccessible(page);
       const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
       expect(overflow).toBeLessThanOrEqual(0);

       // Another topic takes the reader to its heading; closing gives focus back to the button.
       await panel.getByRole("button", { name: text.Nav.customers, exact: true }).click();
       await expect(panel.getByRole("heading", { name: text.Nav.customers, exact: true })).toBeFocused();
       await expect(panel.getByText(text.Help.thisPage)).toBeHidden();
       await page.keyboard.press("Escape");
       await expect(panel).toBeHidden();
       await expect(open).toBeFocused();
     });
   }
   ```

   The resulting file's Git blob is caab443b8a85c4cf0b7302c629a705c878d19e8e.

129. Check whether `apps/web/src/app/[locale]/app/team-sales/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/team-sales/export">) {`; if so record Already Applied when its Git blob is df05c4d787c75a99dd9a669b4f01871698f00da5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of the team sales), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { routing } from "@/i18n/routing";
   import { getBranchView } from "@/lib/branch-view";
   import { listTeamSales } from "@/lib/crm";
   import { salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { toCsv } from "@/lib/sales";

   /**
    * The sellers' figures for the page's period and branch as a CSV file: the same read and rules as the page, so the file
    * holds exactly the rows the page shows. Without VIEW_FINANCIAL_DOCUMENTS there is no file, as there is no page.
    */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/team-sales/export">) {
     const { locale: raw } = await params;
     const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
     await requireStaff(locale);
     const t = await getTranslations({ locale, namespace: "TeamSales" });
     if (!(await getPermissionKeys()).has("VIEW_FINANCIAL_DOCUMENTS")) return new Response(t("noKey"), { status: 403, headers: { "Cache-Control": "no-store" } });
     const query = new URL(request.url).searchParams;
     const period = salesPeriod({ month: query.get("month") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined });
     const { rows, currency } = await listTeamSales({ from: period.from, to: period.to, branch: (await getBranchView())?.id });
     const csv = toCsv(
       [t("seller"), t("currency"), t("items"), t("sales"), t("cost"), t("grossProfit"), t("commission"), t("companyProfit")],
       rows.map((r) => [
         r.seller_name ?? t("unassigned"),
         r.currency_code ?? currency,
         ...[r.item_count, r.selling_total, r.cost_total, r.gross_profit, r.commission_total, r.company_profit].map((n) => Number(n ?? 0)),
       ]),
     );
     return new Response(csv, {
       headers: {
         "Content-Type": "text/csv; charset=utf-8",
         "Content-Disposition": `attachment; filename="team-sales-${period.firstDate}-${period.lastDate}.csv"`,
         "Cache-Control": "no-store",
       },
     });
   }
   ```

   The resulting file's Git blob is df05c4d787c75a99dd9a669b4f01871698f00da5.

130. Check whether `apps/web/src/app/[locale]/app/team-sales/page.tsx` contains `export default function TeamSalesPage({ params, searchParams }: PageProps<"/[locale]/app/team-sales">) {`; if so record Already Applied when its Git blob is 9cfc53c34a3f8078d45113ca228cb3f5f707b9ef, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Team sales screen), and change nothing else:

   ```text
   import { Banknote, ChartNoAxesColumn } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, money } from "@/components/crm/display";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Card, CardContent } from "@/components/ui/card";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { getBranchView } from "@/lib/branch-view";
   import { listTeamSales } from "@/lib/crm";
   import { salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { teamTotals } from "@/lib/sales";

   const NUMBER = "text-end tabular-nums";

   /**
    * What each seller sold, cost and earned for a Cairo month or a chosen period, for holders of VIEW_FINANCIAL_DOCUMENTS
    * (the database function refuses the rest): totals per currency, one row per seller and currency, a CSV export and print.
    */
   export default function TeamSalesPage({ params, searchParams }: PageProps<"/[locale]/app/team-sales">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("TeamSales");
     return (
       <Page accent="finance">
         <PageHeader icon={ChartNoAxesColumn} title={t("title")} description={t("intro")} />
         <Suspense fallback={<Busy />}>
           <TeamSales locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function TeamSales({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const t = await getTranslations({ locale, namespace: "TeamSales" });
     if (!(await getPermissionKeys()).has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={ChartNoAxesColumn}>{t("noKey")}</Empty>;
     const period = salesPeriod(await searchParams);
     const branch = await getBranchView();
     const [{ rows, currency }, format] = await Promise.all([listTeamSales({ from: period.from, to: period.to, branch: branch?.id }), getFormatter({ locale })]);
     const sellers = new Set(rows.map((r) => r.sales_owner_user_id)).size;
     return (
       <>
         <SalesPeriod locale={locale} path="/app/team-sales" period={period} place={branch?.name} />
         {rows.length === 0 ? (
           <Empty icon={ChartNoAxesColumn}>{t("empty")}</Empty>
         ) : (
           <>
             <ul className="grid gap-3 lg:grid-cols-2" data-testid="team-totals">
               {teamTotals(rows, currency ?? "").map((total) => {
                 const amount = (value: number) => money(format, value, total.currency || null);
                 const figures = [
                   ["sales", amount(total.sales)],
                   ["cost", amount(total.cost)],
                   ["grossProfit", amount(total.grossProfit)],
                   ["commission", amount(total.commission)],
                   ["companyProfit", amount(total.companyProfit)],
                   ["items", format.number(total.items)],
                 ] as const;
                 return (
                   <li key={total.currency} data-currency={total.currency}>
                     <Card className="h-full">
                       <CardContent className="flex flex-col gap-3">
                         <p className="flex items-center gap-2 text-sm text-muted-foreground">
                           <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                             <Banknote className="size-4" />
                           </span>
                           {t("totalIn", { currency: total.currency || "—" })}
                         </p>
                         <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                           {figures.map(([key, value]) => (
                             <div key={key} className="flex min-w-0 flex-col gap-0.5">
                               <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                               <dd className="font-semibold break-words tabular-nums" data-testid={`total-${key}`}>
                                 {value}
                               </dd>
                             </div>
                           ))}
                         </dl>
                       </CardContent>
                     </Card>
                   </li>
                 );
               })}
             </ul>
             <p className="text-sm text-muted-foreground" role="status">
               {t("sellers", { count: sellers })}
             </p>
             <Surface className="overflow-hidden">
               <Table region={t("tableLabel")}>
                 <TableHeader>
                   <TableRow>
                     <TableHead>{t("seller")}</TableHead>
                     <TableHead>{t("currency")}</TableHead>
                     <TableHead className={NUMBER}>{t("items")}</TableHead>
                     <TableHead className={NUMBER}>{t("sales")}</TableHead>
                     <TableHead className={NUMBER}>{t("cost")}</TableHead>
                     <TableHead className={NUMBER}>{t("grossProfit")}</TableHead>
                     <TableHead className={NUMBER}>{t("commission")}</TableHead>
                     <TableHead className={NUMBER}>{t("companyProfit")}</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {rows.map((row) => {
                     const amount = (value: number | null) => money(format, value ?? 0, row.currency_code ?? currency);
                     return (
                       <TableRow key={`${row.sales_owner_user_id}-${row.currency_code}`} data-testid="seller-row">
                         <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                           {row.seller_name ? <bdi>{row.seller_name}</bdi> : t("unassigned")}
                         </TableHead>
                         <TableCell>{row.currency_code ?? currency ?? "—"}</TableCell>
                         <TableCell className={NUMBER}>{format.number(Number(row.item_count))}</TableCell>
                         <TableCell className={NUMBER}>{amount(row.selling_total)}</TableCell>
                         <TableCell className={NUMBER}>{amount(row.cost_total)}</TableCell>
                         <TableCell className={NUMBER}>{amount(row.gross_profit)}</TableCell>
                         <TableCell className={NUMBER}>{amount(row.commission_total)}</TableCell>
                         <TableCell className={`${NUMBER} font-semibold`}>{amount(row.company_profit)}</TableCell>
                       </TableRow>
                     );
                   })}
                 </TableBody>
               </Table>
             </Surface>
           </>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is 9cfc53c34a3f8078d45113ca228cb3f5f707b9ef.

131. Check whether `apps/web/src/app/actions/branch-view.ts` contains `export async function setBranchView(branchId: string) {`; if so record Already Applied when its Git blob is 0da527b3812d3ad114238e70d577706d9dab2e59, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the action that keeps the chosen branch in a session cookie), and change nothing else:

   ```text
   "use server";

   import { cookies } from "next/headers";
   import { BRANCH_VIEW_COOKIE, getBranchChoices } from "@/lib/branch-view";

   /** Narrow the lists and figures to one branch, or show all again (""); anything not offered to the caller is ignored. */
   export async function setBranchView(branchId: string) {
     const jar = await cookies();
     if (branchId === "") jar.delete(BRANCH_VIEW_COOKIE);
     else if ((await getBranchChoices()).some((b) => b.id === branchId)) jar.set(BRANCH_VIEW_COOKIE, branchId, { httpOnly: true, sameSite: "lax", path: "/" });
   }
   ```

   The resulting file's Git blob is 0da527b3812d3ad114238e70d577706d9dab2e59.

132. Check whether `apps/web/src/components/app/allowed.tsx` contains `export function Allowed(props: Props) {`; if so record Already Applied when its Git blob is a7dfd2485fbacbdfd72d5b8b1305522a4331ae14, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the part that offers an action only to a holder of its permission key), and change nothing else:

   ```text
   import { Suspense } from "react";
   import { getPermissionKeys } from "@/lib/dal";

   type Props = { needs: string; children: React.ReactNode };

   /** Offers an action only to a holder of its permission key, so nobody opens a form they cannot save; the database still decides. */
   export function Allowed(props: Props) {
     return (
       <Suspense>
         <Held {...props} />
       </Suspense>
     );
   }

   async function Held({ needs, children }: Props) {
     return (await getPermissionKeys()).has(needs) ? children : null;
   }
   ```

   The resulting file's Git blob is a7dfd2485fbacbdfd72d5b8b1305522a4331ae14.

133. Check whether `apps/web/src/components/app/branch-switch.tsx` contains `export function BranchSwitch({ branches, current }: { branches: { id: string; name: string; isActive: boolean }[]; current: string }) {`; if so record Already Applied when its Git blob is 7c73146f1c4af4f1a02c4fc165218b32720ad812, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the switch between all branches and one branch), and change nothing else:

   ```text
   "use client";

   import { ChevronDown, Store } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { useTransition } from "react";
   import { setBranchView } from "@/app/actions/branch-view";
   import {
     DropdownMenu,
     DropdownMenuContent,
     DropdownMenuLabel,
     DropdownMenuRadioGroup,
     DropdownMenuRadioItem,
     DropdownMenuSeparator,
     DropdownMenuTrigger,
   } from "@/components/ui/dropdown-menu";
   import { usePathname, useRouter } from "@/i18n/navigation";
   import { cn } from "cn";

   /**
    * The branch shown, under the company name (G26): all of them, or one at a time. Offered only to those who see every
    * branch. The choice is a cookie the server reads, so every list, figure and export follows it.
    */
   export function BranchSwitch({ branches, current }: { branches: { id: string; name: string; isActive: boolean }[]; current: string }) {
     const t = useTranslations("BranchView");
     const closed = useTranslations("Admin")("closed");
     const pathname = usePathname();
     const router = useRouter();
     const [pending, startTransition] = useTransition();
     const name = branches.find((b) => b.id === current)?.name ?? t("all");
     const choose = (id: string) =>
       startTransition(async () => {
         await setBranchView(id);
         // A list deep in its pages may not reach that far for another branch: start it again.
         const query = new URLSearchParams(window.location.search);
         if (!query.has("page")) return;
         query.delete("page");
         router.replace(query.size ? `${pathname}?${query}` : pathname);
       });
     return (
       <DropdownMenu>
         <DropdownMenuTrigger
           aria-label={`${t("label")}: ${name}`}
           aria-busy={pending || undefined}
           data-testid="branch-switch"
           className={cn(
             "-ms-1 flex h-6 max-w-full min-w-0 items-center gap-1 rounded-md px-1 text-xs outline-none transition-[background-color,color,scale] hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 aria-expanded:bg-accent",
             current ? "font-medium text-primary" : "text-muted-foreground",
           )}
         >
           <Store aria-hidden className="size-3.5 shrink-0" />
           <span dir="auto" className="truncate">
             {name}
           </span>
           <ChevronDown aria-hidden className={cn("size-3.5 shrink-0", pending && "animate-pulse")} />
         </DropdownMenuTrigger>
         <DropdownMenuContent align="start" className="max-w-72 min-w-56">
           <DropdownMenuRadioGroup aria-label={t("label")} value={current} onValueChange={choose}>
             <DropdownMenuLabel aria-hidden>{t("label")}</DropdownMenuLabel>
             <DropdownMenuRadioItem value="">{t("all")}</DropdownMenuRadioItem>
             {branches.map((branch) => (
               <DropdownMenuRadioItem key={branch.id} value={branch.id}>
                 <span dir="auto" className="min-w-0 truncate">
                   {branch.name}
                 </span>
                 {branch.isActive ? null : <span className="shrink-0 text-xs text-muted-foreground">{closed}</span>}
               </DropdownMenuRadioItem>
             ))}
           </DropdownMenuRadioGroup>
           <DropdownMenuSeparator />
           <p className="px-2 py-1.5 text-xs text-pretty text-muted-foreground">{t("hint")}</p>
         </DropdownMenuContent>
       </DropdownMenu>
     );
   }
   ```

   The resulting file's Git blob is 7c73146f1c4af4f1a02c4fc165218b32720ad812.

134. Check whether `apps/web/src/components/app/help.tsx` contains `export function Help({ modules, open, onOpenChange }: Props) {`; if so record Already Applied when its Git blob is 2ca00f7db941ddd7c8b1709330e104597d90a1a7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Help guide behind a question mark), and change nothing else:

   ```text
   "use client";

   import { Bell, CircleHelp, Compass, FileUp, Search, type LucideIcon } from "lucide-react";
   import { useLocale, useTranslations } from "next-intl";
   import { Suspense, use, useEffect, useRef, useState } from "react";
   import { SETTINGS, sectionsFor } from "@/components/app/sections";
   import { Button } from "@/components/ui/button";
   import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
   import { Skeleton } from "@/components/ui/skeleton";
   import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
   import { GENERAL_TOPICS, type Guide, loadGuide, parts, topicOf, topicsFor, type TopicKey } from "@/help/guide";
   import { usePathname } from "@/i18n/navigation";
   import { cn } from "cn";

   const GENERAL_ICONS: Record<(typeof GENERAL_TOPICS)[number], LucideIcon> = { start: Compass, search: Search, notifications: Bell, import: FileUp };
   const isGeneral = (key: TopicKey): key is (typeof GENERAL_TOPICS)[number] => (GENERAL_TOPICS as readonly string[]).includes(key);

   type Props = { modules: readonly string[]; open: boolean; onOpenChange: (open: boolean) => void };

   /**
    * Help, in the same place on every page (WCAG 2.2 Consistent Help): a side panel that opens on the guide of the page the
    * reader is on, then offers the other topics their role opens, in the language of the app. The page stays where it is.
    */
   export function Help({ modules, open, onOpenChange }: Props) {
     const t = useTranslations("Help");
     return (
       <Dialog open={open} onOpenChange={onOpenChange}>
         <Tooltip>
           <TooltipTrigger asChild>
             <DialogTrigger asChild>
               <Button type="button" variant="ghost" size="sm" className="max-lg:size-9 max-lg:px-0" data-testid="help-open">
                 <CircleHelp aria-hidden className="size-4" />
                 {/* The name is the label itself, read where only the icon shows (WCAG 2.5.3). */}
                 <span className="max-lg:sr-only">{t("title")}</span>
               </Button>
             </DialogTrigger>
           </TooltipTrigger>
           <TooltipContent className="lg:hidden">{t("title")}</TooltipContent>
         </Tooltip>
         <DialogContent
           data-testid="help-panel"
           className={cn(
             "start-auto end-0 top-0 flex h-dvh max-w-[min(100%,26rem)] translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 sm:max-w-[26rem] sm:rounded-s-2xl rtl:translate-x-0",
             "data-open:zoom-in-100 data-open:slide-in-from-bottom-0 data-open:slide-in-from-right-16 rtl:data-open:slide-in-from-left-16 data-closed:zoom-out-100",
           )}
         >
           <div className="border-b p-4 pe-12">
             <DialogTitle className="flex items-center gap-2">
               <CircleHelp aria-hidden className="size-5 text-primary" />
               {t("title")}
             </DialogTitle>
             <DialogDescription className="mt-1.5">{t("description")}</DialogDescription>
           </div>
           <Panel modules={modules} />
         </DialogContent>
       </Dialog>
     );
   }

   /** Mounted with each opening, so it starts on the page's own topic. */
   function Panel({ modules }: { modules: readonly string[] }) {
     const locale = useLocale();
     // A guide that cannot be fetched (offline, or a new release since the page loaded) is said here, never a broken page.
     const [guide] = useState(() => loadGuide(locale).catch(() => null));
     return (
       <Suspense fallback={<Loading />}>
         <Topics guide={guide} modules={modules} />
       </Suspense>
     );
   }

   function Topics({ guide: loading, modules }: { guide: Promise<Guide | null>; modules: readonly string[] }) {
     const t = useTranslations("Help");
     const nav = useTranslations("Nav");
     const guide = use(loading);
     const page = topicOf(usePathname());
     const [shown, setShown] = useState<TopicKey>(page);
     const scroller = useRef<HTMLDivElement>(null);
     const heading = useRef<HTMLHeadingElement>(null);
     const picked = useRef(false);
     // A topic picked from the list is read from its top, so focus moves to its heading once that heading is on screen.
     useEffect(() => {
       if (!picked.current) return;
       scroller.current?.scrollTo({ top: 0 });
       heading.current?.focus({ preventScroll: true });
     }, [shown]);
     if (!guide) return <p className="p-4 text-muted-foreground" role="alert">{t("failed")}</p>;

     const name = (key: TopicKey) => (isGeneral(key) ? t(`topic.${key}`) : nav(key));
     const icons = new Map(sectionsFor(modules).map((s) => [s.key, s.icon]));
     const icon = (key: TopicKey) => (isGeneral(key) ? GENERAL_ICONS[key] : (icons.get(key) ?? SETTINGS.icon));
     const show = (key: TopicKey) => {
       picked.current = true;
       setShown(key);
     };
     const topic = guide[shown];
     return (
       <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
         <article key={shown} className="page-rise" data-testid={`help-topic-${shown}`}>
           {shown === page ? <p className="mb-1 text-xs font-medium text-primary">{t("thisPage")}</p> : null}
           <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
             {name(shown)}
           </h3>
           <p className="mt-1 leading-relaxed text-muted-foreground">
             <Line text={topic.about} />
           </p>
           <ol className="mt-4 flex flex-col gap-3">
             {topic.steps.map((step, i) => (
               <li key={step} className="flex gap-3 leading-relaxed">
                 <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary tabular-nums">
                   {i + 1}
                 </span>
                 <span className="min-w-0">
                   <Line text={step} />
                 </span>
               </li>
             ))}
           </ol>
           {topic.tips ? (
             <div className="mt-4 rounded-lg bg-muted/60 p-3">
               <h4 className="text-xs font-semibold">{t("tips")}</h4>
               <ul className="mt-1.5 flex flex-col gap-1.5 leading-relaxed">
                 {topic.tips.map((tip) => (
                   <li key={tip}>
                     <Line text={tip} />
                   </li>
                 ))}
               </ul>
             </div>
           ) : null}
         </article>
         <nav aria-labelledby="help-topics" className="mt-6 border-t pt-4">
           <h3 id="help-topics" className="text-xs font-semibold text-muted-foreground">
             {t("topics")}
           </h3>
           <ul className="mt-2 grid grid-cols-2 gap-1">
             {topicsFor(modules).map((key) => {
               const Icon = icon(key);
               return (
                 <li key={key}>
                   <button
                     type="button"
                     aria-current={key === shown ? "true" : undefined}
                     onClick={() => show(key)}
                     className={cn(
                       "flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                       key === shown ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted active:bg-muted",
                     )}
                   >
                     <Icon aria-hidden className="size-4 shrink-0" />
                     <span className="min-w-0">{name(key)}</span>
                   </button>
                 </li>
               );
             })}
           </ul>
         </nav>
       </div>
     );
   }

   /** A line of the guide, with each label exactly as the screen shows it. */
   function Line({ text }: { text: string }) {
     const t = useTranslations();
     // The keys come from the guide, not the source, so their type is only string; guide.test.ts checks each one exists.
     const label = t as unknown as (key: string) => string;
     return parts(text).map((part, i) => ("label" in part ? <strong key={i} className="font-semibold text-foreground">{label(part.label)}</strong> : part.text));
   }

   function Loading() {
     return (
       <div aria-busy className="flex flex-col gap-3 p-4">
         <Skeleton className="h-6 w-1/2" />
         {["w-full", "w-5/6", "w-11/12", "w-3/4"].map((w) => (
           <Skeleton key={w} className={cn("h-4", w)} />
         ))}
       </div>
     );
   }
   ```

   The resulting file's Git blob is 2ca00f7db941ddd7c8b1709330e104597d90a1a7.

135. Check whether `apps/web/src/components/app/sections.ts` contains `export type Section = {`; if so record Already Applied when its Git blob is 74bd5954f5d26c04892e91407b5cf8fd581b65ec, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the menu groups and sections in one list), and change nothing else:

   ```text
   import { BadgeDollarSign, Building2, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, HandCoins, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, Truck, Undo2, UserCog, Users, type LucideIcon } from "lucide-react";

   /** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
   export type Section = {
     href: string;
     key: "workspace" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "documents" | "marketing" | "adminUsers" | "adminBranches" | "adminRoles" | "settings";
     icon: LucideIcon;
     module: string | null;
   };

   /** The menu in order: each group's name (a message key) and its sections. */
   const GROUPS = [
     { id: "overview", label: "Shell.groupOverview", items: [{ href: "/app", key: "workspace", icon: LayoutDashboard, module: null }] },
     {
       id: "crm",
       label: "Shell.groupCrm",
       items: [
         { href: "/app/customers", key: "customers", icon: Users, module: "CRM" },
         { href: "/app/leads", key: "leads", icon: Inbox, module: "CRM" },
         { href: "/app/tasks", key: "tasks", icon: ListTodo, module: "CRM" },
         { href: "/app/calendar", key: "calendar", icon: CalendarDays, module: "CRM" },
         { href: "/app/quotations", key: "quotations", icon: FileText, module: "CRM" },
         // The caller's own sales and commission (owner vision G5); my_sales_performance shows only the caller's rows.
         { href: "/app/my-sales", key: "mySales", icon: BadgeDollarSign, module: "CRM" },
       ],
     },
     {
       // The service desk (FE-6): its keys are all in the CRM capability group.
       id: "service",
       label: "Nav.serviceDesk",
       items: [
         { href: "/app/service-requests", key: "serviceRequests", icon: LifeBuoy, module: "CRM" },
         { href: "/app/complaints", key: "complaints", icon: MessageSquareWarning, module: "CRM" },
         { href: "/app/conversations", key: "conversations", icon: MessagesSquare, module: "CRM" },
       ],
     },
     {
       // Suppliers sit with bookings: their writes need the Booking capability group's keys.
       id: "booking",
       label: "Shell.groupBooking",
       items: [
         { href: "/app/bookings", key: "bookings", icon: Plane, module: "Booking" },
         { href: "/app/suppliers", key: "suppliers", icon: Truck, module: "Booking" },
       ],
     },
     {
       id: "finance",
       label: "Shell.groupFinance",
       items: [
         { href: "/app/invoices", key: "invoices", icon: ReceiptText, module: "Finance" },
         { href: "/app/refunds", key: "refunds", icon: Undo2, module: "Finance" },
         { href: "/app/supplier-payments", key: "supplierPayments", icon: HandCoins, module: "Finance" },
         { href: "/app/statements", key: "statements", icon: ScrollText, module: "Finance" },
         { href: "/app/team-sales", key: "teamSales", icon: ChartNoAxesColumn, module: "Finance" },
       ],
     },
     { id: "documents", label: "Shell.groupDocuments", items: [{ href: "/app/documents", key: "documents", icon: FolderOpen, module: "Documents" }] },
     { id: "marketing", label: "Shell.groupMarketing", items: [{ href: "/app/marketing", key: "marketing", icon: Megaphone, module: "Marketing" }] },
     {
       // Every member of the Organization group reads these pages; each form shows only with its own key, which the RPC checks.
       id: "admin",
       label: "Shell.groupAdmin",
       items: [
         { href: "/app/admin/users", key: "adminUsers", icon: UserCog, module: "Organization" },
         { href: "/app/admin/branches", key: "adminBranches", icon: Building2, module: "Organization" },
         { href: "/app/admin/roles", key: "adminRoles", icon: ShieldCheck, module: "Organization" },
       ],
     },
   ] as const satisfies readonly { id: string; label: string; items: readonly Section[] }[];

   /** Settings stands apart at the foot of the menu. */
   export const SETTINGS: Section = { href: "/app/settings", key: "settings", icon: Settings, module: null };

   /** The menu groups the user's modules open, without the empty ones. */
   export const groupsFor = (modules: readonly string[]) =>
     GROUPS.map(({ id, label, items }) => ({ id, label, items: items.filter((i: Section) => i.module === null || modules.includes(i.module)) as Section[] })).filter((g) => g.items.length > 0);

   /** Every section the user's modules open, in menu order: one list for the tab bar, the command menu and the guide. */
   export const sectionsFor = (modules: readonly string[]): Section[] => [...groupsFor(modules).flatMap((g) => g.items), SETTINGS];

   /** Whether the page belongs to the section; the workspace is only its own page, since every path starts with it. */
   export const isCurrent = (pathname: string | null, { href }: Section) =>
     pathname !== null && (pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`)));

   /** The section a page belongs to, whoever may open it. */
   export const currentSection = (pathname: string): Section | undefined => [...GROUPS.flatMap((g): readonly Section[] => g.items), SETTINGS].find((s) => isCurrent(pathname, s));
   ```

   The resulting file's Git blob is 74bd5954f5d26c04892e91407b5cf8fd581b65ec.

136. Check whether `apps/web/src/components/crm/sales-period.tsx` contains `import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";`; if so record Already Applied when its Git blob is 9216cf54b298f6fa70cf5c8c85c0f9b9d473f69d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the period, export and print bar shared by My sales and Team sales), and change nothing else:

   ```text
   import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
   import Form from "next/form";
   import { getFormatter, getTranslations } from "next-intl/server";
   import { PrintButton } from "@/components/app/print-button";
   import { Button, buttonVariants } from "@/components/ui/button";
   import { Input } from "@/components/ui/input";
   import { Label } from "@/components/ui/label";
   import { getPathname, Link } from "@/i18n/navigation";
   import { MAX_PERIOD_DAYS, type salesPeriod } from "@/lib/crm-params";
   import { cn } from "cn";

   const UTC = { timeZone: "UTC" } as const;

   /**
    * The period of a sales page (My sales, Team sales): month arrows, a chosen range, the CSV export and print, then the
    * period as a heading, with the branch when only one is shown. The export lives at `path`/export.
    */
   export async function SalesPeriod({ locale, path, period, place }: { locale: string; path: string; period: ReturnType<typeof salesPeriod>; place?: string }) {
     const [t, format] = await Promise.all([getTranslations({ locale, namespace: "MySales" }), getFormatter({ locale })]);
     const day = (text: string) => format.dateTime(new Date(`${text}T00:00:00Z`), { dateStyle: "medium", ...UTC });
     const heading = period.month
       ? format.dateTime(new Date(`${period.month}-01T00:00:00Z`), { month: "long", year: "numeric", ...UTC })
       : t("range", { from: day(period.firstDate), to: day(period.lastDate) });
     const range = new URLSearchParams({ from: period.firstDate, to: period.lastDate }).toString();
     const nav = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));

     return (
       <>
         <nav aria-label={t("periods")} data-print="hide" className="flex flex-wrap items-center gap-2">
           {period.prev ? (
             <Link href={`${path}?month=${period.prev}`} aria-label={t("prev")} className={nav}>
               <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
             </Link>
           ) : null}
           {period.next ? (
             <Link href={`${path}?month=${period.next}`} aria-label={t("next")} className={nav}>
               <ChevronRight aria-hidden className="rtl:-scale-x-100" />
             </Link>
           ) : null}
           <Link href={path} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
             {t("thisMonth")}
           </Link>
           <div className="ms-auto flex flex-wrap gap-2">
             <a href={`/${locale}${path}/export?${range}`} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
               <Download aria-hidden />
               {t("export")}
             </a>
             <PrintButton label={t("print")} />
           </div>
         </nav>
         <Form
           action={getPathname({ href: path, locale })}
           aria-label={t("custom")}
           data-print="hide"
           className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
         >
           <div className="flex flex-1 flex-col gap-1.5">
             <Label htmlFor="from">{t("from")}</Label>
             <Input id="from" name="from" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.firstDate} />
           </div>
           <div className="flex flex-1 flex-col gap-1.5">
             <Label htmlFor="to">{t("to")}</Label>
             <Input id="to" name="to" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={period.lastDate} />
           </div>
           <Button type="submit">
             <Search aria-hidden />
             {t("show")}
           </Button>
         </Form>
         {period.refused ? (
           <p role="alert" data-testid="period-refused" className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
             {t("refused", { days: MAX_PERIOD_DAYS })}
           </p>
         ) : null}
         <h2 className="text-lg font-semibold" data-testid="sales-period">
           {heading}
           {place ? (
             <>
               {" · "}
               <bdi>{place}</bdi>
             </>
           ) : null}
         </h2>
       </>
     );
   }
   ```

   The resulting file's Git blob is 9216cf54b298f6fa70cf5c8c85c0f9b9d473f69d.

137. Check whether `apps/web/src/help/ar.ts` contains `export const guide: Guide = {`; if so record Already Applied when its Git blob is 829164d705a82b80e6b451d60d2a8309649a67d9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Arabic Help guide), and change nothing else:

   ```text
   import type { Guide } from "@/help/guide";

   export const guide: Guide = {
     start: {
       about: "يتابع أورفيون الرحلة من أول مكالمة حتى آخر دفعة. كل خطوة سجل مرتبط بما قبله، فمن يتولى العمل يرى القصة كاملة.",
       steps: [
         "يسأل شخص عن رحلة: أضف فرصة في [Nav.leads]، وفيها ما يريده ومن يتابعه.",
         "سعّر الرحلة في [Nav.quotations] وأرسل العرض.",
         "وافق العميل: افتح حجزًا في [Nav.bookings] بخدماته ومسافريه.",
         "احفظ الجوازات والتأشيرات والقسائم في [Nav.documents].",
         "تُصدر المالية الفاتورة في [Nav.invoices] وتسجل كل دفعة.",
         "خدمة ما بعد البيع في [Nav.serviceRequests] و[Nav.complaints].",
       ],
       tips: [
         "ترى فقط الأقسام والسجلات والأزرار التي يسمح بها دورك. إن غاب عنك شيء فاسأل مسؤول النظام.",
         "تظهر أزرار تغيير الحالة فقط حين يكون التغيير ممكنًا الآن.",
         "يُحفظ كل تغيير بوقته واسم من أجراه.",
       ],
     },
     search: {
       about: "خانة واحدة للوصول إلى أي صفحة أو بدء سجل أو العثور على أي شيء يحق لك رؤيته.",
       steps: [
         "اضغط Ctrl K (أو ⌘K على أجهزة ماك)، أو [Command.open] أعلى الصفحة.",
         "اكتب اسم صفحة أو إجراء، مثل [Crm.newLead]، ثم اضغط Enter.",
         "للعثور على سجل، اكتب اسمًا أو هاتفًا أو رقمًا أو عنوانًا واختر سطر البحث في آخر القائمة.",
       ],
       tips: ["تشمل النتائج كل القوائم معًا، وكل مجموعة تفتح قائمتها الكاملة."],
     },
     notifications: {
       about: "ما يحتاج انتباهك: فرصة أُسندت إليك أو مهمة أو طلب اعتماد.",
       steps: [
         "يعرض الجرس أعلى الصفحة عدد غير المقروء.",
         "اضغط [Notifications.open] للذهاب إلى السجل مباشرة.",
         "اضغط [Notifications.markRead]، أو [Notifications.markAllRead] لإنهائها كلها.",
       ],
     },
     import: {
       about: "يضيف عددًا كبيرًا من العملاء أو الفرص أو الموردين دفعة واحدة من جدول.",
       steps: [
         "اختر ما تريد استيراده، ثم اضغط [Import.template].",
         "املأ القالب في Excel أو Google Sheets. اترك الصف الأول كما هو، واحفظ الملف بصيغة CSV UTF-8.",
         "اختر الملف واضغط [Import.submit].",
         "اقرأ النتيجة سطرًا سطرًا: يبيّن كل صف هل حُفظ أم هو موجود من قبل أم ما الذي يلزم تصحيحه.",
       ],
       tips: ["صحح الصفوف التي لم تُحفظ فقط وأعد الاستيراد: الصف الموجود من قبل لا يُضاف مرتين."],
     },
     workspace: {
       about: "يومك في نظرة: فرصك ومبيعاتك وحجوزاتك، والأقسام التي يمكنك فتحها.",
       steps: [
         "اقرأ الأرقام في الأعلى، وهي تخص السجلات التي يحق لك رؤيتها فقط.",
         "اضغط قسمًا من وحداتك لفتحه.",
         "ابدأ يومك من [Nav.tasks]: المتأخر يأتي أولًا.",
       ],
       tips: ["اضغط عنوان مجموعة في القائمة الجانبية لطيها، ويتذكر التطبيق ذلك على هذا الجهاز."],
     },
     customers: {
       about: "كل من تتعامل معهم، ولكل عميل صفحة واحدة فيها بيانات التواصل والملاحظات والموافقات والفرص والسجل.",
       steps: [
         "ابحث بالاسم أو الهاتف أو البريد قبل إضافة أي شخص.",
         "اضغط [Crm.newCustomer]، واكتب الاسم مع هاتف أو بريد، ثم اضغط [Crm.write.createCustomer].",
         "إن عرض التطبيق عملاء بالبيانات نفسها فافتح السجل الموجود بدل إضافة سجل ثانٍ.",
         "في صفحة العميل استخدم [Crm.write.logInteraction] بعد كل مكالمة أو رسالة، و[Crm.write.addNote] لما ينبغي أن يعرفه زملاؤك.",
       ],
       tips: [
         "سجلان لشخص واحد؟ استخدم [Crm.merge.title] في السجل الذي تريد إغلاقه. لا يمكن التراجع عن ذلك من التطبيق.",
         "الملاحظة السرية يراها أنت ومن يطّلع على بيانات الشركة كلها فقط.",
       ],
     },
     leads: {
       about: "كل فرصة طلب رحلة واحد، يُتابَع حتى يُكسب أو يُخسر.",
       steps: [
         "اضغط [Crm.newLead] واكتب ما يريده العميل ومن أين عرفنا.",
         "اتصل به، ثم اضغط [Crm.write.logInteraction] لتنتقل الفرصة إلى «تم التواصل».",
         "انقل الفرصة إلى مرحلتها التالية من لوحة [Crm.work.title] كلما تقدمت.",
         "عند انتهائها اضغط [Crm.work.close] واختر السبب الحقيقي. ويمكن تحويل صاحب الفرصة الرابحة بزر [Crm.work.convert].",
       ],
       tips: [
         "رتّب القائمة حسب موعد المتابعة لتعرف بمن تتصل أولًا.",
         "يحدد المديرون الفرص الجديدة ويضغطون [Crm.routing.send] لتوزيعها بعدل.",
       ],
     },
     tasks: {
       about: "ما وعدت بإنجازه ومتى، والمتأخر أولًا.",
       steps: [
         "اضغط [Crm.tasks.new]، واكتب المهمة وحدد موعدها.",
         "اضغط [Crm.tasks.move.in_progress] حين تبدأ و[Crm.tasks.move.completed] حين تنتهي.",
         "لتمرير مهمة إلى زميل افتحها واستخدم [Crm.tasks.handOver].",
       ],
       tips: ["أضف المهمة من صفحة عميل أو فرصة أو حجز لتبقى مرتبطة بذلك السجل."],
     },
     calendar: {
       about: "المهام المستحقة ومواعيد المغادرة والعودة وانتهاء المستندات في شهر واحد، بتوقيت القاهرة.",
       steps: ["تنقّل بين الشهور بالسهمين، أو عُد بزر [Calendar.today].", "اضغط أي بند لفتح سجله."],
     },
     quotations: {
       about: "عروض مسعّرة: تُكتب مسودة، ثم تُرسل، ثم تُقبل أو تُرفض.",
       steps: [
         "اضغط [Quotations.new]، واختر العميل والفرصة إن وُجدت.",
         "أضف كل خدمة بكميتها وسعرها. لا تتغير الأسعار إلا والعرض مسودة.",
         "اضغط [Quotations.move.sent]، ثم [Quotations.print] لتعطي العميل نسخة.",
         "سجّل الرد بزر [Quotations.move.accepted] أو [Quotations.move.rejected].",
         "افتح حجزًا من العرض المقبول.",
       ],
       tips: ["تعرض [Quotations.board] العروض نفسها في أعمدة، واسحب البطاقة لتغيير حالتها."],
     },
     mySales: {
       about: "الخدمات التي بعتها وعمولتك، لشهر أو لأي فترة.",
       steps: ["اختر شهرًا بالسهمين، أو حدد تاريخين واضغط [MySales.show].", "اضغط [MySales.export] لفتح القائمة في Excel، أو [MySales.print]."],
       tips: ["ترى هنا مبيعاتك أنت فقط."],
     },
     teamSales: {
       about: "ما باعه كل بائع وتكلفته وما ربحته الشركة، لشهر أو لأي فترة.",
       steps: [
         "اختر شهرًا بالسهمين، أو حدد تاريخين واضغط [MySales.show].",
         "اقرأ [TeamSales.companyProfit]: إجمالي الربح بعد عمولة البائع.",
         "اضغط [MySales.export] لفتح القائمة في Excel، أو [MySales.print].",
       ],
       tips: ["لكل عملة إجمالي خاص بها ولا تُجمع العملات معًا.", "إن كنت تستطيع تبديل الفرع تحت اسم الشركة فالصفحة تتبع الفرع الذي تختاره."],
     },
     serviceRequests: {
       about: "ما يطلبه العميل حول رحلته: تعديل أو إضافة أو ورقة.",
       steps: [
         "اضغط [ServiceRequests.new]، واختر العميل واربط الحجز إن وُجد.",
         "اضغط [ServiceRequests.move.in_progress] حين تبدأ، وبيّن من تنتظر رده.",
         "اضغط [ServiceRequests.move.resolved] عند الانتهاء، ثم [ServiceRequests.move.closed].",
       ],
     },
     complaints: {
       about: "ما ساء في تجربة العميل، من أول كلمة حتى الحل.",
       steps: [
         "اضغط [Complaints.new] وصفها بكلمات العميل وحدد درجة خطورتها.",
         "اضغط [Complaints.move.acknowledged] ليعرف الجميع أنها قيد المتابعة.",
         "اكتب ما تم في [Complaints.resolution]، ثم اضغط [Complaints.move.resolved].",
       ],
       tips: ["اختيار التصنيف الصحيح يُظهر للشركة ما يتكرر من أخطاء."],
     },
     conversations: {
       about: "سلسلة واحدة لكل محادثة مهما كانت القناة: مكالمات أو واتساب أو بريد.",
       steps: [
         "اضغط [Conversations.new] واختر القناة والعميل.",
         "أضف كل رسالة أرسلتها أو استلمتها بزر [Conversations.send].",
         "بيّن من ننتظر رده، واضغط [Conversations.move.closed] في النهاية.",
       ],
       tips: ["الرسائل هنا سجل لما قيل، والتطبيق لا يرسلها إلى العميل."],
     },
     bookings: {
       about: "كل رحلة مبيعة: خدماتها ومسافروها وتكاليفها وتقدمها.",
       steps: [
         "اضغط [Bookings.new]، واختر العميل واربط عرض السعر المقبول.",
         "أضف كل خدمة (طيران أو فندق أو تأشيرة) بتكلفتها وسعرها وموردها، ثم مسافريها.",
         "اضغط [Bookings.move.pending_approval]، ثم يضغط المدير [Bookings.move.confirmed].",
         "أكّد كل خدمة مع موردها، واكتب تفاصيلها كمواعيد الرحلة أو اسم الفندق.",
         "اضغط [Bookings.move.completed] بعد انتهاء الرحلة.",
       ],
       tips: ["الخدمة المحددة بخيار [Bookings.financeApproval] لا تبدأ حتى توافق المالية.", "إلغاء الحجز أو الخدمة يحتاج سببًا يُحفظ في السجل."],
     },
     suppliers: {
       about: "شركات الطيران والفنادق والشركاء الذين تشتري منهم، بشروط الدفع والائتمان.",
       steps: ["اضغط [Suppliers.new] واكتب الاسم والنوع وشرط الدفع.", "افتح صفحة المورد لترى بيانات التواصل وما استُخدم من ائتمانه."],
     },
     invoices: {
       about: "ما على كل عميل، مع كل دفعة وإيصال.",
       steps: [
         "اضغط [Invoices.new]، واختر العميل والحجز وحدد المبلغ.",
         "راجع المسودة ثم اضغط [Invoices.move.issued]. المسودة لا تقبل دفعات.",
         "حين يصل المال اضغط [Invoices.pay]، ثم [Invoices.issueReceipt].",
         "اضغط [Invoices.print] لنسخة ورقية أو PDF.",
       ],
       tips: ["الفاتورة الخاطئة تُلغى بسبب مكتوب ولا تُحذف أبدًا."],
     },
     refunds: {
       about: "المال الذي يُرد إلى العميل، من الطلب حتى الصرف.",
       steps: [
         "اضغط [Refunds.new]، واختر العميل والدفعة واكتب السبب.",
         "يضغط من يملك حق الاعتماد [Refunds.move.approved] أو [Refunds.move.rejected].",
         "اضغط [Refunds.move.processing] حين يبدأ الصرف و[Refunds.move.completed] حين يخرج المال.",
       ],
     },
     supplierPayments: {
       about: "ما دفعته لمورديك وكيف دفعته.",
       steps: ["اضغط [SupplierPayments.new]، واختر المورد واكتب المبلغ وطريقة الدفع.", "أضف مرجع البنك أو المحفظة ليسهل تتبع الدفعة."],
     },
     statements: {
       about: "ما بقي لك عند العملاء وما بقي عليك للموردين.",
       steps: ["بدّل بين [Statements.customers] و[Statements.suppliers].", "ابحث عن اسم، أو اضغط [Statements.print] لمشاركة القائمة."],
       tips: ["تُحسب كل عملة وحدها، ولا تُجمع مبالغ بعملات مختلفة أبدًا."],
     },
     documents: {
       about: "الجوازات والتأشيرات والتذاكر والقسائم، كل منها محفوظ مع مسافره أو حجزه أو مورده.",
       steps: [
         "اضغط [Documents.new]، واختر ما يتبعه المستند ونوعه والملف.",
         "أضف تاريخ الانتهاء للجوازات والتأشيرات.",
         "استخدم عروض الانتهاء لترى ما ينتهي خلال 30 أو 60 أو 90 يومًا.",
         "لاستبدال ملف افتح المستند واستخدم [Documents.addVersion]، وتبقى النسخة القديمة محفوظة.",
       ],
       tips: ["المستند السري يفتحه فقط من يحق له رؤية المستندات المالية."],
     },
     marketing: {
       about: "حملاتك والمكالمات التي تجلبها، ليتعلم Google Ads أي الإعلانات أنفع.",
       steps: [
         "أضف كل حملة بزر [Marketing.new] بالمعرّف نفسه الظاهر في منصة الإعلان.",
         "اضغط [Marketing.logCall] لكل مكالمة جاءت من إعلان.",
         "افتح الفرصة الجيدة واضغط [Marketing.record] ليعرف Google Ads أن المكالمة كانت مفيدة.",
       ],
     },
     adminUsers: {
       about: "زملاؤك وأدوارهم وفروعهم.",
       steps: [
         "اضغط [Admin.newMember] واكتب الاسم والبريد.",
         "في صفحة العضو امنحه دورًا من [Admin.assignRole] وحدد نطاقه.",
         "ضعه في فرع من [Admin.placeMember].",
         "أضف صلاحيات مفردة أو احذفها إن لم يناسبه الدور تمامًا.",
       ],
       tips: ["غادر أحدهم أو فقد هاتفه؟ افتح [Admin.securitySection] في صفحته لإيقاف الحساب أو إعادة ضبط دخوله."],
     },
     adminBranches: {
       about: "مكاتبك وأقسام كل منها.",
       steps: ["أضف مكتبًا من [Admin.newBranch].", "أضف أقسامه من [Admin.newDepartment]: تُوزَّع الفرص والموظفون حسب الفرع والقسم."],
     },
     adminRoles: {
       about: "الأدوار التي يمكنك منحها وما يسمح به كل دور. هذه الصفحة للاطلاع.",
       steps: ["افتح دورًا لترى صلاحياته.", "امنح الأدوار من صفحة الزميل في [Nav.adminUsers]."],
     },
     settings: {
       about: "بياناتك وشكل التطبيق وأمان حسابك.",
       steps: [
         "اختر ما يعجبك من [Appearance.theme] و[Appearance.lighting]. يُحفظ اختيارك على هذا الجهاز.",
         "غيّر اللغة من أعلى أي صفحة.",
         "فقدت هاتفًا أو حاسوبًا؟ اضغط [Settings.signOutEverywhere].",
       ],
       tips: ["اسمك وبريدك وهاتفك يحفظها مسؤول النظام."],
     },
   };
   ```

   The resulting file's Git blob is 829164d705a82b80e6b451d60d2a8309649a67d9.

138. Check whether `apps/web/src/help/en.ts` contains `export const guide: Guide = {`; if so record Already Applied when its Git blob is a9592c98289c01c5212acea08d104282108abefc, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the English Help guide), and change nothing else:

   ```text
   import type { Guide } from "@/help/guide";

   export const guide: Guide = {
     start: {
       about: "ORVION follows a trip from the first call to the last payment. Each step is a record linked to the one before it, so anyone who picks up the work sees the whole story.",
       steps: [
         "Someone asks about a trip: add a lead in [Nav.leads]. It holds what they want and who follows it up.",
         "Price the trip in [Nav.quotations] and send the offer.",
         "The customer agrees: open a booking in [Nav.bookings] with its services and travellers.",
         "Keep the passports, visas and vouchers in [Nav.documents].",
         "Finance issues the invoice in [Nav.invoices] and records each payment.",
         "Help after the sale goes in [Nav.serviceRequests] and [Nav.complaints].",
       ],
       tips: [
         "You see only the sections, records and buttons your role allows. If something is missing, ask your administrator.",
         "Buttons that change a status appear only when that change is possible now.",
         "Every change is saved with its time and the person who made it.",
       ],
     },
     search: {
       about: "One box to reach any page, start a record or find anything you may see.",
       steps: [
         "Press Ctrl K (⌘K on a Mac), or [Command.open] at the top of the page.",
         "Type a page or an action, such as [Crm.newLead], and press Enter.",
         "To find a record, type a name, phone, number or title and choose the search line at the end of the list.",
       ],
       tips: ["The results cover every list at once; each group links to its full list."],
     },
     notifications: {
       about: "What needs your attention: a lead given to you, a task, an approval.",
       steps: [
         "The bell at the top shows how many are unread.",
         "Press [Notifications.open] to go straight to the record.",
         "Press [Notifications.markRead], or [Notifications.markAllRead] to clear them all.",
       ],
     },
     import: {
       about: "Adds many customers, leads or suppliers at once from a spreadsheet.",
       steps: [
         "Choose what to import, then press [Import.template].",
         "Fill the template in Excel or Google Sheets. Keep the first row as it is, and save the file as CSV UTF-8.",
         "Choose the file and press [Import.submit].",
         "Read the result line by line: each row says if it was saved, already exists, or what to correct.",
       ],
       tips: ["Correct only the rows that were not saved and import again: a row that already exists is not added twice."],
     },
     workspace: {
       about: "Your day at a glance: your leads, sales and bookings, and the sections you can open.",
       steps: [
         "Read the figures at the top; they cover only the records you may see.",
         "Press a section under your modules to open it.",
         "Start the day in [Nav.tasks]: what is late comes first.",
       ],
       tips: ["Press a group title in the side menu to fold it. The app remembers it on this device."],
     },
     customers: {
       about: "Everyone you deal with, each with contacts, notes, consents, leads and history on one page.",
       steps: [
         "Search by name, phone or email before adding anyone.",
         "Press [Crm.newCustomer], fill in the name and a phone or email, then press [Crm.write.createCustomer].",
         "If the app shows customers with the same details, open the existing one instead of adding a second.",
         "On the customer's page, use [Crm.write.logInteraction] after each call or message, and [Crm.write.addNote] for what colleagues should know.",
       ],
       tips: [
         "Two records for one person? Use [Crm.merge.title] on the one to close. It cannot be undone from the app.",
         "A confidential note is seen only by you and by staff who read the whole company.",
       ],
     },
     leads: {
       about: "Each lead is one request for a trip, followed until it is won or lost.",
       steps: [
         "Press [Crm.newLead] and write what the customer wants and where they came from.",
         "Call them, then press [Crm.write.logInteraction]: the lead moves to contacted.",
         "Move the lead on from its [Crm.work.title] panel as it advances.",
         "When it ends, press [Crm.work.close] and choose the real reason. A won lead can be turned into a customer with [Crm.work.convert].",
       ],
       tips: [
         "Sort by next follow-up to see who to call first.",
         "Managers tick new leads and press [Crm.routing.send] to share them fairly.",
       ],
     },
     tasks: {
       about: "What you have promised to do and when, with the late tasks first.",
       steps: [
         "Press [Crm.tasks.new], write the task and set when it is due.",
         "Press [Crm.tasks.move.in_progress] when you begin and [Crm.tasks.move.completed] when you finish.",
         "To pass a task to a colleague, open it and use [Crm.tasks.handOver].",
       ],
       tips: ["Add a task from a customer, lead or booking page and it stays linked to that record."],
     },
     calendar: {
       about: "Due tasks, departures, returns and document expiries on one month, in Cairo time.",
       steps: ["Move between months with the arrows, or return with [Calendar.today].", "Press an entry to open its record."],
     },
     quotations: {
       about: "Priced offers: written as a draft, sent, then accepted or rejected.",
       steps: [
         "Press [Quotations.new], choose the customer and, if there is one, the lead.",
         "Add each service with its quantity and price. Prices can change only while the quotation is a draft.",
         "Press [Quotations.move.sent], then [Quotations.print] to give the customer a copy.",
         "Record the answer with [Quotations.move.accepted] or [Quotations.move.rejected].",
         "Open a booking from the accepted quotation.",
       ],
       tips: ["[Quotations.board] shows the same quotations in columns; drag a card to change its status."],
     },
     mySales: {
       about: "The services you sold and your commission, for a month or any period.",
       steps: [
         "Choose a month with the arrows, or set two dates and press [MySales.show].",
         "Press [MySales.export] to open the list in Excel, or [MySales.print].",
       ],
       tips: ["You see only your own sales here."],
     },
     teamSales: {
       about: "What each seller sold, what it cost and what the company earned, for a month or any period.",
       steps: [
         "Choose a month with the arrows, or set two dates and press [MySales.show].",
         "Read [TeamSales.companyProfit]: the gross profit after the seller's commission.",
         "Press [MySales.export] to open the list in Excel, or [MySales.print].",
       ],
       tips: ["Each currency has its own total; they are never mixed.", "If you can switch branches under the company name, the page follows the branch you choose."],
     },
     serviceRequests: {
       about: "What a customer asks for around a trip: a change, an extra, a paper.",
       steps: [
         "Press [ServiceRequests.new], choose the customer and link the booking if there is one.",
         "Press [ServiceRequests.move.in_progress] when you start, and show who you are waiting for.",
         "Press [ServiceRequests.move.resolved] when it is done, then [ServiceRequests.move.closed].",
       ],
     },
     complaints: {
       about: "What went wrong for a customer, from the first word to the solution.",
       steps: [
         "Press [Complaints.new] and describe it in the customer's words, with its severity.",
         "Press [Complaints.move.acknowledged] so everyone knows it is in hand.",
         "Write what was done in [Complaints.resolution], then press [Complaints.move.resolved].",
       ],
       tips: ["An honest category helps the company see what keeps going wrong."],
     },
     conversations: {
       about: "One thread for each conversation, whatever the channel: calls, WhatsApp, email.",
       steps: [
         "Press [Conversations.new] and choose the channel and the customer.",
         "Add each message you sent or received with [Conversations.send].",
         "Show who it is waiting for, and press [Conversations.move.closed] at the end.",
       ],
       tips: ["Messages are a record of what was said; the app does not send them to the customer."],
     },
     bookings: {
       about: "Each trip sold: its services, travellers, costs and progress.",
       steps: [
         "Press [Bookings.new], choose the customer and link the accepted quotation.",
         "Add each service (flight, hotel, visa) with its cost, price and supplier, then its travellers.",
         "Press [Bookings.move.pending_approval]. A manager then uses [Bookings.move.confirmed].",
         "Confirm each service with its supplier, and write its details such as flight times or the hotel.",
         "Press [Bookings.move.completed] when the trip is over.",
       ],
       tips: [
         "A service marked [Bookings.financeApproval] cannot start until finance agrees.",
         "Cancelling a booking or a service needs a reason, kept in its history.",
       ],
     },
     suppliers: {
       about: "The airlines, hotels and partners you buy from, with their payment terms and credit.",
       steps: ["Press [Suppliers.new] and fill in the name, type and payment term.", "Open a supplier to see its contacts and how much of its credit is in use."],
     },
     invoices: {
       about: "What each customer owes, with every payment and receipt.",
       steps: [
         "Press [Invoices.new], choose the customer and booking, and set the amount.",
         "Check the draft, then press [Invoices.move.issued]. A draft takes no payments.",
         "When money arrives, press [Invoices.pay], then [Invoices.issueReceipt].",
         "Press [Invoices.print] for a paper or PDF copy.",
       ],
       tips: ["A wrong invoice is voided with a reason, never deleted."],
     },
     refunds: {
       about: "Money returned to a customer, from the request to the payout.",
       steps: [
         "Press [Refunds.new], choose the customer and the payment, and write the reason.",
         "Someone with the right to approve presses [Refunds.move.approved] or [Refunds.move.rejected].",
         "Press [Refunds.move.processing] when the payout begins and [Refunds.move.completed] when the money has left.",
       ],
     },
     supplierPayments: {
       about: "What you paid your suppliers, and how.",
       steps: ["Press [SupplierPayments.new], choose the supplier and write the amount and method.", "Add the bank or wallet reference so the payment can be traced."],
     },
     statements: {
       about: "What customers still owe you and what you still owe suppliers.",
       steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list."],
       tips: ["Each currency is counted on its own; amounts in different currencies are never added together."],
     },
     documents: {
       about: "Passports, visas, tickets and vouchers, each kept with its traveller, booking or supplier.",
       steps: [
         "Press [Documents.new], choose what it belongs to, its type and the file.",
         "Add the expiry date for passports and visas.",
         "Use the expiry views to see what runs out in the next 30, 60 or 90 days.",
         "To replace a file, open the document and use [Documents.addVersion]. The old one is kept.",
       ],
       tips: ["A confidential document opens only for staff who may see financial documents."],
     },
     marketing: {
       about: "Your campaigns and the calls they bring, so Google Ads learns which ads work.",
       steps: [
         "Add each campaign with [Marketing.new], using the same ID the ad platform shows.",
         "Press [Marketing.logCall] for each call from an ad.",
         "Open a good lead and press [Marketing.record]: Google Ads is told the call was worth it.",
       ],
     },
     adminUsers: {
       about: "Your colleagues, their roles and their branches.",
       steps: [
         "Press [Admin.newMember] and fill in the name and email.",
         "On the member's page, give a role with [Admin.assignRole] and choose how far it reaches.",
         "Place them in a branch with [Admin.placeMember].",
         "Add or remove single permissions if the role does not fit exactly.",
       ],
       tips: ["Someone left or lost a phone? Open [Admin.securitySection] on their page to suspend the account or reset its sign-in."],
     },
     adminBranches: {
       about: "Your offices and the departments in each.",
       steps: ["Add an office with [Admin.newBranch].", "Add its departments with [Admin.newDepartment]: leads and staff are shared out by branch and department."],
     },
     adminRoles: {
       about: "The roles you can give and what each one allows. This page is for reading.",
       steps: ["Open a role to see its permissions.", "Give roles to a colleague on their page in [Nav.adminUsers]."],
     },
     settings: {
       about: "Your details, how the app looks, and your account's safety.",
       steps: [
         "Choose the [Appearance.theme] and the [Appearance.lighting] you like. They are kept on this device.",
         "Change the language at the top of any page.",
         "Lost a phone or laptop? Press [Settings.signOutEverywhere].",
       ],
       tips: ["Your name, email and phone are kept by your administrator."],
     },
   };
   ```

   The resulting file's Git blob is a9592c98289c01c5212acea08d104282108abefc.

139. Check whether `apps/web/src/help/guide.test.ts` contains `import { describe, expect, it } from "vitest";`; if so record Already Applied when its Git blob is c0a9700fce2b67006f1bf6276714a7716abf08de, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Help topics unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import arMessages from "../../messages/ar.json";
   import enMessages from "../../messages/en.json";
   import { guide as ar } from "@/help/ar";
   import { guide as en } from "@/help/en";
   import { type Guide, parts, topicOf, topicsFor } from "@/help/guide";

   const lines = (guide: Guide) => Object.entries(guide).flatMap(([key, t]) => [t.about, ...t.steps, ...(t.tips ?? [])].map((line) => [key, line] as const));
   const labels = (line: string) => parts(line).flatMap((p) => ("label" in p ? [p.label] : []));
   const message = (messages: object, key: string) => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], messages);

   describe.each([
     ["en", en, enMessages],
     ["ar", ar, arMessages],
   ] as const)("the %s guide", (_, guide, messages) => {
     it("names only labels the app shows, without values to fill in", () => {
       const wrong = lines(guide).flatMap(([topic, line]) => labels(line).filter((key) => !/^[^{}]+$/.test(String(message(messages, key) ?? "{"))).map((key) => `${topic}: ${key}`));
       expect(wrong).toEqual([]);
     });
     it("leaves no stray bracket", () => {
       expect(lines(guide).filter(([, line]) => parts(line).some((p) => "text" in p && /[[\]]/.test(p.text)))).toEqual([]);
     });
   });

   it("says the same steps in both languages", () => {
     const shape = (guide: Guide) => Object.entries(guide).map(([key, t]) => [key, t.steps.map(labels), (t.tips ?? []).map(labels)]);
     expect(shape(ar)).toEqual(shape(en));
   });

   it("opens on the page's own topic", () => {
     expect(topicOf("/app")).toBe("workspace");
     expect(topicOf("/app/leads/123")).toBe("leads");
     expect(topicOf("/app/admin/users/new")).toBe("adminUsers");
     expect(topicOf("/app/import")).toBe("import");
     expect(topicOf("/app/unknown")).toBe("start");
   });

   it("offers only the topics the reader's modules open", () => {
     expect(topicsFor([])).toEqual(["start", "search", "notifications", "workspace", "settings"]);
     expect(topicsFor(["Finance"])).not.toContain("bookings");
   });
   ```

   The resulting file's Git blob is c0a9700fce2b67006f1bf6276714a7716abf08de.

140. Check whether `apps/web/src/help/guide.ts` contains `export const GENERAL_TOPICS = ["start", "search", "notifications", "import"] as const;`; if so record Already Applied when its Git blob is 9d12c1e7183d39527f374b5933a360ff92d731ae, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the Help topics, one for each section of the menu), and change nothing else:

   ```text
   import { currentSection, sectionsFor, type Section } from "@/components/app/sections";

   /** Everything the guide explains: one topic for each section of the menu, and four that belong to the whole app. */
   export const GENERAL_TOPICS = ["start", "search", "notifications", "import"] as const;
   export type TopicKey = Section["key"] | (typeof GENERAL_TOPICS)[number];

   /**
    * One topic: what the page is for, what to do on it in order, and what is good to know. A label of the screen is
    * written as its message key in brackets, such as [Crm.newLead], and shown as the screen shows it: the guide can
    * never name a button the app does not have (src/help/guide.test.ts).
    */
   type Topic = { about: string; steps: readonly string[]; tips?: readonly string[] };
   export type Guide = Record<TopicKey, Topic>;

   /** The guide in the reader's language, fetched when it is first opened so no page carries its text. */
   export const loadGuide = (locale: string): Promise<Guide> =>
     locale === "ar" ? import("@/help/ar").then((m) => m.guide) : import("@/help/en").then((m) => m.guide);

   const GENERAL_PAGES: Record<string, TopicKey> = { "/app/search": "search", "/app/notifications": "notifications", "/app/import": "import" };

   /** The topic of the page the reader is on; a page outside the guide opens on the first steps. */
   export const topicOf = (pathname: string): TopicKey => GENERAL_PAGES[pathname] ?? currentSection(pathname)?.key ?? "start";

   /** The topics a reader may use: the general ones and one for each section their modules open. */
   export const topicsFor = (modules: readonly string[]): TopicKey[] => {
     const general: TopicKey[] = modules.some((m) => m === "CRM" || m === "Booking") ? ["start", "search", "notifications", "import"] : ["start", "search", "notifications"];
     return [...general, ...sectionsFor(modules).map((s) => s.key)];
   };

   /** A line of the guide as plain words and label keys, in order. */
   export const parts = (line: string): ({ label: string } | { text: string })[] =>
     line.split(/\[([\w.]+)\]/).map((text, i) => (i % 2 ? { label: text } : { text }));
   ```

   The resulting file's Git blob is 9d12c1e7183d39527f374b5933a360ff92d731ae.

141. Check whether `apps/web/src/hooks/use-stored-value.ts` contains `function subscribe(onChange: () => void) {`; if so record Already Applied when its Git blob is 6cf147fae673252a145b3aeb465c9bc62cd91337, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the hook that keeps one value in browser storage), and change nothing else:

   ```text
   "use client";

   import { useSyncExternalStore } from "react";

   const EVENT = "orvion-stored-value";
   /** This page view's copy of each value, so a change holds even when storage refuses it (private mode, quota). */
   const memory = new Map<string, string>();

   function subscribe(onChange: () => void) {
     // Another tab wrote storage: its value replaces this page view's copy.
     const onStorage = (event: StorageEvent) => {
       if (event.key === null) memory.clear();
       else memory.delete(event.key);
       onChange();
     };
     window.addEventListener("storage", onStorage);
     window.addEventListener(EVENT, onChange);
     return () => {
       window.removeEventListener("storage", onStorage);
       window.removeEventListener(EVENT, onChange);
     };
   }

   /**
    * A text kept on this device under one localStorage key. Read through useSyncExternalStore so the server and the first
    * client render agree (the empty text) and a change in another tab follows. When storage refuses (private mode, quota)
    * the value still changes for this page view.
    */
   export function useStoredValue(key: string) {
     const read = () => {
       const held = memory.get(key);
       if (held !== undefined) return held;
       try {
         return window.localStorage.getItem(key) ?? "";
       } catch {
         return "";
       }
     };
     const value = useSyncExternalStore(subscribe, read, () => "");
     const setValue = (next: string) => {
       memory.set(key, next);
       try {
         window.localStorage.setItem(key, next);
       } catch {
         // Storage refused: the page view keeps the change through memory.
       }
       window.dispatchEvent(new Event(EVENT));
     };
     return [value, setValue] as const;
   }
   ```

   The resulting file's Git blob is 6cf147fae673252a145b3aeb465c9bc62cd91337.

142. Check whether `apps/web/src/hooks/use-theme-name.ts` contains `export function useThemeName() {`; if so record Already Applied when its Git blob is 8a0db1a466282c7a2746c1af2d4ec519a29061f8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the hook that reads the theme kept on the device), and change nothing else:

   ```text
   "use client";

   import { THEME_KEY, THEMES, type ThemeName } from "@/components/app/themes";
   import { useStoredValue } from "./use-stored-value";

   /** The theme kept on this device (components/app/themes.ts); an unknown or missing value is the default one. */
   export function useThemeName() {
     const [stored, setStored] = useStoredValue(THEME_KEY);
     const name: ThemeName = THEMES.find(({ value }) => value === stored)?.value ?? THEMES[0].value;
     return [name, setStored as (name: ThemeName) => void] as const;
   }
   ```

   The resulting file's Git blob is 8a0db1a466282c7a2746c1af2d4ec519a29061f8.

143. Check whether `apps/web/src/lib/branch-view.ts` contains `export const BRANCH_VIEW_COOKIE = "branch";`; if so record Already Applied when its Git blob is 859c3e6a9728300f48eb2ac96fdad4114a2d10f0, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the branch chosen in the top bar), and change nothing else:

   ```text
   import "server-only";
   import { cookies } from "next/headers";
   import { cache } from "react";
   import { listBranches } from "@/lib/crm";
   import { isUuid } from "@/lib/crm-params";
   import { getPermissionKeys } from "@/lib/dal";

   /** The session cookie holding the branch chosen in the top bar (a branch id, no secret); none means every branch. */
   export const BRANCH_VIEW_COOKIE = "branch";

   /**
    * The branches the caller may switch between: the company's, for a holder of VIEW_ALL_BRANCHES where there is more than
    * one; none for everybody else, whose view RLS already limits to their placements.
    */
   export const getBranchChoices = cache(async () => {
     if (!(await getPermissionKeys()).has("VIEW_ALL_BRANCHES")) return [];
     const branches = await listBranches();
     return branches.length > 1 ? branches.map(({ id, name, is_active }) => ({ id, name, isActive: is_active })) : [];
   });

   /**
    * The one branch the lists and figures are narrowed to, or null for all. It only narrows what is shown: RLS alone
    * decides what may be read, so a forged, foreign or stale cookie shows no more than no cookie.
    */
   export const getBranchView = cache(async () => {
     const id = (await cookies()).get(BRANCH_VIEW_COOKIE)?.value;
     if (!id || !isUuid(id)) return null;
     return (await getBranchChoices()).find((b) => b.id === id) ?? null;
   });
   ```

   The resulting file's Git blob is 859c3e6a9728300f48eb2ac96fdad4114a2d10f0.

144. Check whether `apps/web/src/lib/countries.test.ts` contains `describe("countries", () => {`; if so record Already Applied when its Git blob is 0c9ee28c70d8cb300e7f7266037161668044aa49, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the country names unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { countryList, countryName } from "./countries";

   describe("countries", () => {
     it("names a country the way its people read it, in both languages", () => {
       expect(countryName("en", "EG")).toBe("Egypt");
       expect(countryName("ar", "PS")).toBe("فلسطين");
       expect(countryName("en", "HK")).toBe("Hong Kong");
       expect(countryName("en", "GB")).toBe("United Kingdom");
     });

     it("sorts by the name, not the code, and keeps an inactive country marked", () => {
       const list = countryList("en", [
         { code: "DE", is_active: true },
         { code: "AT", is_active: false },
         { code: "CH", is_active: true },
       ]);
       expect(list.map((c) => c.name)).toEqual(["Austria", "Germany", "Switzerland"]);
       expect(list[0].active).toBe(false);
     });
   });
   ```

   The resulting file's Git blob is 0c9ee28c70d8cb300e7f7266037161668044aa49.

145. Check whether `apps/web/src/lib/countries.ts` contains `export type Country = { code: string; name: string; active: boolean };`; if so record Already Applied when its Git blob is e1533f0b5bfb51d1a2e4a9731f620ff73adbb05d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the country names, read on the server only), and change nothing else:

   ```text
   /** A country as the screens offer it: an inactive one still names an old record, but is not offered for a new one. */
   export type Country = { code: string; name: string; active: boolean };

   /** Where the long name is a formality no customer uses; browsers shorten the same ones. */
   const SHORT = new Set(["HK", "MO", "PS"]);

   /**
    * A country's name in the reader's language. Only the server may call it: a browser carries its own names for a few
    * countries, so naming them again there would change the text (and the order) the server already sent.
    */
   export function countryName(locale: string, code: string) {
     const style = SHORT.has(code) ? "short" : "long";
     return new Intl.DisplayNames([locale], { type: "region", style }).of(code) ?? code;
   }

   /** Countries sorted by the name the reader sees. */
   export function countryList(locale: string, rows: readonly { code: string; is_active: boolean }[]): Country[] {
     return rows
       .map(({ code, is_active }) => ({ code, name: countryName(locale, code), active: is_active }))
       .sort((a, b) => a.name.localeCompare(b.name, locale));
   }
   ```

   The resulting file's Git blob is e1533f0b5bfb51d1a2e4a9731f620ff73adbb05d.

146. Check whether `apps/web/src/lib/reach.test.ts` contains `describe("reaches", () => {`; if so record Already Applied when its Git blob is 33435d62293320e0f94b585c7a9c6a68acd5993a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the staff reach unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { type Manager, managesMember, managesRole, managesUnit, type Position, reaches, type RoleGrant, type Unit } from "./reach";

   const whole: Unit = { scope: "tenant", branchId: null, departmentId: null };
   const branch = (branchId: string): Unit => ({ scope: "branch", branchId, departmentId: null });
   const department = (branchId: string, departmentId: string): Unit => ({ scope: "department", branchId, departmentId });
   const holds = (role: string, unit: Unit): RoleGrant => ({ role, ...unit });
   const who = (id: string, ...grants: RoleGrant[]): Manager => ({ id, grants });
   const at = (grants: RoleGrant[], ...placements: Unit[]): Position => ({ grants, placements });

   const owner = who("owner", holds("owner", whole));
   const ceo = who("ceo", holds("ceo", whole));
   const cairoManager = who("cairo", holds("branch_manager", branch("cairo")));
   const salesManager = who("sales", holds("department_manager", department("cairo", "sales")));

   describe("reaches", () => {
     it("lets a branch manager manage the people of that branch only", () => {
       expect(reaches(cairoManager, "x", at([holds("employee", branch("cairo"))], department("cairo", "sales")))).toBe(true);
       expect(reaches(cairoManager, "x", at([holds("employee", branch("alex"))], department("alex", "sales")))).toBe(false);
       expect(reaches(cairoManager, "x", at([holds("employee", branch("cairo"))], department("cairo", "sales"), branch("alex")))).toBe(false);
       expect(reaches(cairoManager, "x", at([holds("employee", whole)], department("cairo", "sales")))).toBe(false);
     });
     it("lets a department manager manage that department, not the whole branch", () => {
       expect(reaches(salesManager, "x", at([holds("employee", department("cairo", "sales"))], department("cairo", "sales")))).toBe(true);
       expect(reaches(salesManager, "x", at([], department("cairo", "visa")))).toBe(false);
       expect(reaches(salesManager, "x", at([], branch("cairo")))).toBe(false);
     });
     it("stops at an equal or higher role", () => {
       expect(reaches(cairoManager, "x", at([holds("finance_manager", branch("cairo"))]))).toBe(false);
       expect(reaches(ceo, "x", at([holds("ceo", whole)]))).toBe(false);
       expect(reaches(ceo, "x", at([holds("owner", whole)]))).toBe(false);
       expect(reaches(who("e", holds("employee", whole)), "x", at([]))).toBe(false);
     });
     it("lets a new member with no role or place be managed, and an owner manage everyone else", () => {
       expect(reaches(salesManager, "x", at([]))).toBe(true);
       expect(reaches(ceo, "x", at([holds("branch_manager", branch("alex"))]))).toBe(true);
       expect(reaches(owner, "x", at([holds("owner", whole)]))).toBe(true);
     });
     it("never includes oneself; only an owner changes their own roles and placements", () => {
       expect(reaches(owner, "owner", at(owner.grants))).toBe(false);
       expect(managesMember(owner, "owner", at(owner.grants))).toBe(true);
       expect(managesMember(ceo, "ceo", at(ceo.grants))).toBe(false);
     });
   });

   describe("managesUnit", () => {
     it("offers the company, a branch or a department only to whoever runs it", () => {
       expect(managesUnit(ceo, whole)).toBe(true);
       expect(managesUnit(cairoManager, whole)).toBe(false);
       expect(managesUnit(cairoManager, department("cairo", "visa"))).toBe(true);
       expect(managesUnit(cairoManager, branch("alex"))).toBe(false);
       expect(managesUnit(salesManager, branch("cairo"))).toBe(false);
       expect(managesUnit(who("b", holds("branch_manager", whole)), whole)).toBe(true);
       expect(managesUnit(who("e", holds("employee", branch("cairo"))), branch("cairo"))).toBe(false);
     });
   });

   describe("managesRole", () => {
     const keys = new Set(["CREATE_LEAD", "VIEW_BRANCH_DATA"]);
     it("needs a role below one's own and every permission it carries", () => {
       expect(managesRole(cairoManager, keys, { code: "employee", keys: ["CREATE_LEAD"] })).toBe(true);
       expect(managesRole(cairoManager, keys, { code: "employee", keys: ["CREATE_LEAD", "VIEW_DEPARTMENT_QUEUE"] })).toBe(true);
       expect(managesRole(cairoManager, keys, { code: "senior_employee", keys: ["ISSUE_BOOKING"] })).toBe(false);
       expect(managesRole(cairoManager, keys, { code: "finance_manager", keys: [] })).toBe(false);
     });
     it("leaves the owner and system administrator roles to an owner", () => {
       expect(managesRole(ceo, keys, { code: "system_administrator", keys: [] })).toBe(false);
       expect(managesRole(ceo, keys, { code: "owner", keys: [] })).toBe(false);
       expect(managesRole(owner, keys, { code: "owner", keys: ["CREATE_LEAD"] })).toBe(true);
     });
   });
   ```

   The resulting file's Git blob is 33435d62293320e0f94b585c7a9c6a68acd5993a.

147. Check whether `apps/web/src/lib/reach.ts` contains `export type Unit = { scope: "tenant" | "branch" | "department"; branchId: string | null; departmentId: string | null };`; if so record Already Applied when its Git blob is 087ab4a6394af99f1c143ba17a3b2e7ba0560b7b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the rule of which staff a person may administer, as the database has it), and change nothing else:

   ```text
   /**
    * Whom a manager may manage, as the staff pages offer it: the org-chart rule of SPEC-356 (app.can_reach_user and the
    * role and placement guards), read from the role grants and placements every colleague may read. It only decides what is
    * offered; the database decides every write again, so a difference here could show or hide a form, never allow a change.
    */

   /** A role grant or a placement as a place in the company: the whole company, a branch, or one department of it. */
   export type Unit = { scope: "tenant" | "branch" | "department"; branchId: string | null; departmentId: string | null };
   export type RoleGrant = Unit & { role: string };
   /** A person in the chart: their role grants and placements that have not ended. */
   export type Position = { grants: RoleGrant[]; placements: Unit[] };
   /** The person looking: their id and the role grants in force now. */
   export type Manager = { id: string; grants: RoleGrant[] };

   const RANK: Record<string, number> = { owner: 5, ceo: 4, system_administrator: 4, branch_manager: 3, finance_manager: 3, department_manager: 2 };
   const rankOf = (role: string) => RANK[role] ?? 1;
   const topRank = (grants: RoleGrant[]) => Math.max(0, ...grants.map((g) => rankOf(g.role)));
   const isOwner = (manager: Manager) => manager.grants.some((g) => g.role === "owner");

   /** Whether a place lies inside the parts of the company the manager runs. */
   export function managesUnit(manager: Manager, unit: Unit) {
     if (topRank(manager.grants) >= 4) return true;
     return manager.grants.some(
       (g) =>
         rankOf(g.role) >= 2 &&
         (g.scope === "tenant" ||
           (unit.scope !== "tenant" &&
             g.branchId === unit.branchId &&
             (g.scope === "branch" || (g.scope === "department" && unit.departmentId !== null && g.departmentId === unit.departmentId)))),
     );
   }

   /** Whether the manager stands above another member, with every place of that member inside the manager's parts. */
   export function reaches(manager: Manager, memberId: string, member: Position) {
     if (memberId === manager.id) return false;
     if (isOwner(manager)) return true;
     const rank = topRank(manager.grants);
     if (rank < 2 || topRank(member.grants) >= rank) return false;
     return [...member.grants, ...member.placements].every((unit) => managesUnit(manager, unit));
   }

   /** Whether the manager may change a member's roles and placements: those they reach, and an owner their own. */
   export const managesMember = (manager: Manager, memberId: string, member: Position) =>
     reaches(manager, memberId, member) || (memberId === manager.id && isOwner(manager));

   /** A key that another key already includes: whoever reads every branch, or a whole branch, reads its departments. */
   const WIDER: Record<string, string[]> = {
     VIEW_BRANCH_DATA: ["VIEW_ALL_BRANCHES"],
     VIEW_DEPARTMENT_RECORDS: ["VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA"],
     VIEW_DEPARTMENT_QUEUE: ["VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA"],
   };

   /** Whether the manager may grant or end a role: one below theirs, with no permission they do not hold themselves. */
   export function managesRole(manager: Manager, keys: ReadonlySet<string>, role: { code: string; keys: string[] }) {
     if (!isOwner(manager) && (role.code === "owner" || role.code === "system_administrator" || rankOf(role.code) >= topRank(manager.grants))) return false;
     return role.keys.every((key) => keys.has(key) || (WIDER[key] ?? []).some((wider) => keys.has(wider)));
   }
   ```

   The resulting file's Git blob is 087ab4a6394af99f1c143ba17a3b2e7ba0560b7b.

148. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-363: Themes, help and actions that match the permissions.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the company admin tests. `check: blob apps/web/e2e/admin.spec.ts 28aa4bd1c149584feec0980789d9eb6e9aaae532`
- [x] Accepted content: the hostile-input tests, whose aborted request is now declared. `check: blob apps/web/e2e/adversarial.spec.ts fcfe06606fdadfd669f8d003364bee779067dfcd`
- [x] Accepted content: the sign-in and TOTP tests, with the company name aligned to the reading side in Arabic. `check: blob apps/web/e2e/auth.spec.ts 5fa073590a0e25ddd0ee67272239704ef61e5d47`
- [x] Accepted content: the bookings tests. `check: blob apps/web/e2e/bookings.spec.ts 34ca2c7f087099af53b4ffc7215c07a63e4283c3`
- [x] Accepted content: the command menu tests. `check: blob apps/web/e2e/command.spec.ts a509912cad63223c07aadbb39b4c8d287d5e8c6b`
- [x] Accepted content: the finance desk tests. `check: blob apps/web/e2e/finance.spec.ts c618caf6add2a4454462e787cd1f76a36c9bfd29`
- [x] Accepted content: the end-to-end fixture that fails a test when its page throws, unless the error is declared or is the framework signal for a missing record. `check: blob apps/web/e2e/fixtures.ts e59f1265d2ade99e4ed964c863b3413ac321636d`
- [x] Accepted content: the My sales tests, whose sale helper moved to the staff helpers. `check: blob apps/web/e2e/my-sales.spec.ts f9c89c92b02a3067ec473d6832b64d1801ffed77`
- [x] Accepted content: the account settings tests with the two look controls. `check: blob apps/web/e2e/settings.spec.ts 72aadcc088ef8efaa057c46c76919e66f25c58eb`
- [x] Accepted content: the shell and language tests, with the font that draws each script. `check: blob apps/web/e2e/shell.spec.ts 984972c7b1dfdfc291fd36cb6a70cbda45851b06`
- [x] Accepted content: the end-to-end staff accounts and the replay sender. `check: blob apps/web/e2e/staff.ts 254c9ce5a603193b24b74e000adfdb0b6e9ee2b3`
- [x] Accepted content: the document record and booked service tests. `check: blob apps/web/e2e/stewards.spec.ts 42b0661f120ab37a3ece2b0282e829e79c3ef999`
- [x] Accepted content: the tasks tests. `check: blob apps/web/e2e/tasks.spec.ts 5414838a547ff8ac9de32ecc8e0259daeb8ae311`
- [x] Accepted content: the write tests, with the refused interaction proven at the database. `check: blob apps/web/e2e/writes.spec.ts a58519c235071c6c77ec952a5bf53f974119b93b`
- [x] Accepted content: the unused-code check no longer excuses unused exports of the kit parts. `check: blob apps/web/knip.json c1bf107466c600464988f4c71f9374885cb35d9c`
- [x] Accepted content: the Arabic messages of the changed screens. `check: blob apps/web/messages/ar.json ddb4c12397368b5cd4fd8ba02748d3f71d6e5872`
- [x] Accepted content: the English messages of the changed screens. `check: blob apps/web/messages/en.json 474e1c4bea4286f099e7b56a26a129ae64dca217`
- [x] Accepted content: the local fixture adds the director account, another CEO. `check: blob apps/web/scripts/local-fixture.mjs 2b774632cac6629ac9be0e8376fcfba50c277b9d`
- [x] Accepted content: the training company has its own id prefix and a default currency. `check: blob apps/web/scripts/seed-training.mjs 6f313bb78117a3a30a8b9a147bdd08e7952016b3`
- [x] Accepted content: the branches screen for a new record. `check: blob apps/web/src/app/[locale]/app/admin/branches/new/page.tsx 96c653d870c6ba2e507a77dc98fa3ebec872239a`
- [x] Accepted content: the branches screen. `check: blob apps/web/src/app/[locale]/app/admin/branches/page.tsx ed2db255a2674ba10f03fa18d283f4733c901912`
- [x] Accepted content: the roles and permissions screen. `check: blob apps/web/src/app/[locale]/app/admin/roles/page.tsx 223b5b8d37bfce54e6709a918a54f28c6721bedf`
- [x] Accepted content: the users screen of one record. `check: blob apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx f510e1a9d00e02e8fd5e3b19b991ed727db94393`
- [x] Accepted content: the users screen for a new record. `check: blob apps/web/src/app/[locale]/app/admin/users/new/page.tsx 147cf990481d311c5ce588b1ac3ba72161852e5e`
- [x] Accepted content: the bookings screen of one record. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 23f94a813b297880c16a3856274ab8744e920c27`
- [x] Accepted content: the bookings board screen. `check: blob apps/web/src/app/[locale]/app/bookings/board/page.tsx 67213f58d63f9179f54fc30ef1348487b42e1a1b`
- [x] Accepted content: the bookings screen for a new record. `check: blob apps/web/src/app/[locale]/app/bookings/new/page.tsx 4b48112f15d4ff08d66aa5379cd25383d3fb525c`
- [x] Accepted content: the bookings screen. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx 548eff02992440db8ed1533337df5812cc1db5d1`
- [x] Accepted content: the calendar screen. `check: blob apps/web/src/app/[locale]/app/calendar/page.tsx d034a314430d5e761d603629045684fe111627ee`
- [x] Accepted content: the complaints screen of one record. `check: blob apps/web/src/app/[locale]/app/complaints/[id]/page.tsx bf12ebe71dfd3a31a42c8e6b908198a4d112d3a0`
- [x] Accepted content: the complaints screen for a new record. `check: blob apps/web/src/app/[locale]/app/complaints/new/page.tsx 5076b47250622f2b0420c16e390a2fcc1ae470db`
- [x] Accepted content: the complaints screen. `check: blob apps/web/src/app/[locale]/app/complaints/page.tsx c315e4ed6e225d3c817fb042d9a1e2c764884502`
- [x] Accepted content: the conversations screen of one record. `check: blob apps/web/src/app/[locale]/app/conversations/[id]/page.tsx 9fc32bd97c1ff2d87b88ca3312cea3132796f831`
- [x] Accepted content: the conversations screen for a new record. `check: blob apps/web/src/app/[locale]/app/conversations/new/page.tsx b92881ec3bb3effc2078259f766b09e739671195`
- [x] Accepted content: the conversations screen. `check: blob apps/web/src/app/[locale]/app/conversations/page.tsx 126008cdd5076b2860e168c825747c6c1b1bc33b`
- [x] Accepted content: the customers screen of one record. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 61f22ab11d58b35213c15167546db41a41053a03`
- [x] Accepted content: the customers screen for a new record. `check: blob apps/web/src/app/[locale]/app/customers/new/page.tsx d816b51fcb232ae42245cbc72a96fcb662d56482`
- [x] Accepted content: the customers screen. `check: blob apps/web/src/app/[locale]/app/customers/page.tsx 512f5437999e584840626feeffd1588ac01298c3`
- [x] Accepted content: the documents screen of one record. `check: blob apps/web/src/app/[locale]/app/documents/[id]/page.tsx d86b1721dbeb6ce367e71aa29804355d8882b46b`
- [x] Accepted content: the documents screen for a new record. `check: blob apps/web/src/app/[locale]/app/documents/new/page.tsx ede6c4f7a686b8cd5314053430dfbf246d6faa4f`
- [x] Accepted content: the documents screen. `check: blob apps/web/src/app/[locale]/app/documents/page.tsx 42615af5c14a23d4e77f963ce34efd6969e8b64c`
- [x] Accepted content: the CSV import screen. `check: blob apps/web/src/app/[locale]/app/import/page.tsx 5fc64884385ec1001f37d27fe66accc46d4f4111`
- [x] Accepted content: the invoices screen of one record. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx 2eaad1b1eb28aa1273274260a37555542156014f`
- [x] Accepted content: the invoices screen for a new record. `check: blob apps/web/src/app/[locale]/app/invoices/new/page.tsx e96d4b19495493d670e5850626a27ef7d4109c21`
- [x] Accepted content: the signed-in shell with the branch switch, the look controls and Help. `check: blob apps/web/src/app/[locale]/app/layout.tsx 18d4124a89876d93d2e55dbfec050fc64ae262ac`
- [x] Accepted content: the leads screen of one record. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx 4f1cbbecbc94fe22b2578661d4e24c42d18ebb2f`
- [x] Accepted content: the leads screen for a new record. `check: blob apps/web/src/app/[locale]/app/leads/new/page.tsx 4c205a7a286fe4fa121f6baccf490bd89d4fbfd1`
- [x] Accepted content: the leads screen. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 9e51b2a1197d5f2a3b887cda725d13e0fa7f0ea9`
- [x] Accepted content: the marketing screen. `check: blob apps/web/src/app/[locale]/app/marketing/page.tsx c6d285c2af489eac71811219a62181fb3d34c58b`
- [x] Accepted content: the My sales screen. `check: blob apps/web/src/app/[locale]/app/my-sales/page.tsx d6cfb125392a958caa5eb05d99fdc47d7539d590`
- [x] Accepted content: the workspace screen narrowed to the chosen branch. `check: blob apps/web/src/app/[locale]/app/page.tsx ff749618482e79732cb5155f3cd4ea948d5a4e32`
- [x] Accepted content: the quotations screen of one record. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx 0cd6fff01f93abbd50b5e0c9e04a137eb7c115b3`
- [x] Accepted content: the quotations board screen. `check: blob apps/web/src/app/[locale]/app/quotations/board/page.tsx fe275bca94108b8247c7fe476e70036e0b341c80`
- [x] Accepted content: the quotations screen for a new record. `check: blob apps/web/src/app/[locale]/app/quotations/new/page.tsx 43ea2ce93b545b46eaf6cb4e6fdc375ceba7868a`
- [x] Accepted content: the quotations screen. `check: blob apps/web/src/app/[locale]/app/quotations/page.tsx db3a097391a6044ec0f57a9669d22e99a7359798`
- [x] Accepted content: the refunds screen of one record. `check: blob apps/web/src/app/[locale]/app/refunds/[id]/page.tsx 7723732b24d115af0ab9c5991405475f5f8e2ce7`
- [x] Accepted content: the refunds screen for a new record. `check: blob apps/web/src/app/[locale]/app/refunds/new/page.tsx 3a6ca5db8ff169ce7f2a228d9da3c2fd9971b35f`
- [x] Accepted content: the service requests screen of one record. `check: blob apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx 14d3ab56164208f740916de29cec1e57cb44297f`
- [x] Accepted content: the service requests screen for a new record. `check: blob apps/web/src/app/[locale]/app/service-requests/new/page.tsx 2c096007d0a67f5e77109cd71701585ea6dc7851`
- [x] Accepted content: the service requests screen. `check: blob apps/web/src/app/[locale]/app/service-requests/page.tsx 2d6360a4a2d6d14b80d8f75ed8927a3df9cf6db4`
- [x] Accepted content: the account settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 0ac06d148f5d9a4b8a66270a61122661094f34fd`
- [x] Accepted content: the supplier payments screen for a new record. `check: blob apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx c71ecb981be4e4835a73b92145ab5d124209ed27`
- [x] Accepted content: the suppliers screen of one record. `check: blob apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx 26e283d5d2b711471bf2ceb8b4848f2a25ac1a47`
- [x] Accepted content: the suppliers screen for a new record. `check: blob apps/web/src/app/[locale]/app/suppliers/new/page.tsx 7187e8c8bbbc94f8321d11f88928acd847065a74`
- [x] Accepted content: the tasks screen. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx 87b862c1b72e84e31d87385321411e92ddee0e95`
- [x] Accepted content: the document frame, where Arabic falls to its own font. `check: blob apps/web/src/app/[locale]/layout.tsx 2c6ce4a15004804c56533d86d1e1218d0cc3411b`
- [x] Accepted content: the company admin writes: edit a member, end a placement, edit or close a branch or department. `check: blob apps/web/src/app/actions/admin.ts 9bbf7badced7ef09d98a08953a23253a416959eb`
- [x] Accepted content: the sign-in actions, which clear the branch view at a new sign-in. `check: blob apps/web/src/app/actions/auth.ts ca8cd52770c376778b15d41f5cab605c41b1a762`
- [x] Accepted content: the CRM writes, with customer and lead tags and the move of a customer to another branch. `check: blob apps/web/src/app/actions/crm.ts 18aebfe362d596ff6e36c8a1732b094498ecbeaa`
- [x] Accepted content: the finance writes through their own database functions. `check: blob apps/web/src/app/actions/finance.ts 0713e1b4a12b89ef60676f83b56b0c20d0f16bd2`
- [x] Accepted content: the CSV import that writes each row through its entity's own database function. `check: blob apps/web/src/app/actions/import.ts b5129bf54a1cf83a88001c92c22fda13a46aafb2`
- [x] Accepted content: the theme and lighting tokens, the shared surface and motion that stops on reduced motion. `check: blob apps/web/src/app/globals.css 330f41962495cf2ed503e9d20706161f90af8915`
- [x] Accepted content: the theme choice and the lighting choice. `check: blob apps/web/src/components/app/appearance-choice.tsx 2a7bba7e302a2981477fac076d1a842d3b27c65a`
- [x] Accepted content: the product mark. `check: blob apps/web/src/components/app/brand.tsx c3a41baac45edb740c5274a33d9a206c83bb5a49`
- [x] Accepted content: the command menu. `check: blob apps/web/src/components/app/command-menu.tsx 1c1e5d38a68185c7ebec0112892a77cb5e2542b4`
- [x] Accepted content: the collapsible section that opens on an invalid field. `check: blob apps/web/src/components/app/disclosure.tsx d223b8b008abe0d0d16ac299b632bcfdeeac75b8`
- [x] Accepted content: the workspace figures at a size that keeps the currency whole. `check: blob apps/web/src/components/app/kpi-cards.tsx 16da6b90f22f84698853b75f1d25ff2c99aa90d0`
- [x] Accepted content: the grouped menu, the phone tabs and the More sheet, read from the section list. `check: blob apps/web/src/components/app/nav-links.tsx ee819955b85868479713ab263ff570e2034bf3fa`
- [x] Accepted content: the page frame. `check: blob apps/web/src/components/app/page.tsx e57be9880c08279d98a46f22ae5413fdecb29e13`
- [x] Accepted content: the theme provider. `check: blob apps/web/src/components/app/theme-provider.tsx da66130b0b43d9f75bfd708192fb60489c4b5b05`
- [x] Accepted content: the look menu of the top bar. `check: blob apps/web/src/components/app/theme-toggle.tsx cd4d2c3fc52e5b7ec557b1e2a7022b7ac0301b1d`
- [x] Accepted content: the list of themes and lightings. `check: blob apps/web/src/components/app/themes.ts 8d764d8fc04396238a3bf3aaf972e378ecc2a45f`
- [x] Accepted content: the frame of the sign-in steps. `check: blob apps/web/src/components/auth/auth-shell.tsx e2078c47236fc08b6d1273af7849bcad53d3919f`
- [x] Accepted content: the company admin forms. `check: blob apps/web/src/components/crm/admin-forms.tsx e23e95bb9bb934a6d233bafad9ce5dbab8e2f6d3`
- [x] Accepted content: the pipeline board. `check: blob apps/web/src/components/crm/board.tsx 247a419e829940f5a3e507a2f443f25b3468ba3b`
- [x] Accepted content: the bookings list. `check: blob apps/web/src/components/crm/booking-list.tsx 094d0b90648199ca22088c549b646a0d38b83d40`
- [x] Accepted content: the loading block. `check: blob apps/web/src/components/crm/busy.tsx 0d2960e3cf9a9f4aeae8bd2dfe0f1a509e762d6a`
- [x] Accepted content: the customer picker. `check: blob apps/web/src/components/crm/customer-picker.tsx 22d5d7ba85b4b0ae2f85140ea73fc514a1e1b2a5`
- [x] Accepted content: the service desk forms. `check: blob apps/web/src/components/crm/desk-forms.tsx 994c7a1f6ae32ea7bd26579c6330f305e6fa3db2`
- [x] Accepted content: the service desk lists. `check: blob apps/web/src/components/crm/desk-list.tsx a30059460ffc74ee0671aeb6dc140fa03c7f3a27`
- [x] Accepted content: the shared record display parts. `check: blob apps/web/src/components/crm/display.tsx 787b74d82444e36e1b1f9968d150b3293fbe4fdf`
- [x] Accepted content: the list filter links. `check: blob apps/web/src/components/crm/filter-links.tsx 0d6fee0aaf844e4d0a9690feeb1e765522b316d3`
- [x] Accepted content: the finance forms. `check: blob apps/web/src/components/crm/finance-forms.tsx 791aadea6035f17364c4ed618632a5d1e2ff4d4b`
- [x] Accepted content: the finance lists. `check: blob apps/web/src/components/crm/finance-list.tsx 4c9be5b9ad13998ed03ef70c6ba2fe00fbdc167b`
- [x] Accepted content: the CSV import form. `check: blob apps/web/src/components/crm/import-form.tsx 97b4f7406c1ace01729561825a7fc2e5811c9bf6`
- [x] Accepted content: the leads list. `check: blob apps/web/src/components/crm/lead-list.tsx 0f9843caca4edbf48d89e078182f3995ac86b4ac`
- [x] Accepted content: the quotations list. `check: blob apps/web/src/components/crm/quotation-list.tsx 33be3ca048cde05d5a56282be05ecd4da33c9597`
- [x] Accepted content: the tasks list. `check: blob apps/web/src/components/crm/task-list.tsx 5cfdfe7920651ad29542ac5cbd558664bf0c0b5c`
- [x] Accepted content: the record timeline. `check: blob apps/web/src/components/crm/timeline.tsx 736ef2c5165c2745222ea111bed84b05cb9541af`
- [x] Accepted content: the CRM write forms. `check: blob apps/web/src/components/crm/write-forms.tsx fa11a35b0677d219a73fcc0a89feaf3d1b17b79c`
- [x] Accepted content: the shadcn alert part without its unused pieces. `check: blob apps/web/src/components/ui/alert.tsx 82bf55b8d2d295d84aabaa2e10d0b0adb0af1d42`
- [x] Accepted content: the shadcn badge part without its unused export. `check: blob apps/web/src/components/ui/badge.tsx b80c9d617a9779079fb99712ccd0cca6ff4a0dbf`
- [x] Accepted content: the shadcn button part with press feedback. `check: blob apps/web/src/components/ui/button.tsx 0e01d7f92b712aa78775cc6c9b262ba9ee56731f`
- [x] Accepted content: the shadcn card part without its unused pieces. `check: blob apps/web/src/components/ui/card.tsx 95cba285afe3906acb86b6c836af660c04a4f0d3`
- [x] Accepted content: the shadcn chart part without its unused pieces. `check: blob apps/web/src/components/ui/chart.tsx 8d5e54b8450cf7ee7fbb1378c4c781d3209f2973`
- [x] Accepted content: the shadcn command part without its unused pieces. `check: blob apps/web/src/components/ui/command.tsx bab23ef8876a0495903c7fb40b6c91e61e50017e`
- [x] Accepted content: the shadcn dialog part without its unused pieces. `check: blob apps/web/src/components/ui/dialog.tsx 5d1e6bf2c2fc609526c0a689dba5828cf397f964`
- [x] Accepted content: the shadcn dropdown menu part without its unused pieces. `check: blob apps/web/src/components/ui/dropdown-menu.tsx 19b59aa925dc17240937b473114440ad134120ce`
- [x] Accepted content: the shadcn field part without its unused pieces. `check: blob apps/web/src/components/ui/field.tsx 5018b5b155085ab00f3b4ddba3ab0bf2ac8af34b`
- [x] Accepted content: the shadcn input group part without its unused pieces. `check: blob apps/web/src/components/ui/input-group.tsx 3fc76b7e06af1a093955abb906df3ef197324045`
- [x] Accepted content: the shadcn input part on the field colour. `check: blob apps/web/src/components/ui/input.tsx 5459bb4fe07ffd56f5e5df7c56d56fba0fe132ba`
- [x] Accepted content: the shadcn native select part on the field colour. `check: blob apps/web/src/components/ui/native-select.tsx 76212167b0165a07665b246d5338493e85471b34`
- [x] Accepted content: the shadcn sidebar part without its unused pieces. `check: blob apps/web/src/components/ui/sidebar.tsx 4c482659c686471220e032c354593f1e5fc9fd35`
- [x] Accepted content: the shadcn table part, which scrolls by keyboard. `check: blob apps/web/src/components/ui/table.tsx 52cd6b1fd631792631aa2a9277cbd49f9d661445`
- [x] Accepted content: the shadcn text area part on the field colour. `check: blob apps/web/src/components/ui/textarea.tsx 0dc7dbd970c41d1bfd2dadd05b4af6342a7b1b71`
- [x] Accepted content: the hook that keeps a set in browser storage. `check: blob apps/web/src/hooks/use-stored-set.ts f7306a158414498136c714e0df4e6408eadc1ba6`
- [x] Accepted content: the form parser unit tests. `check: blob apps/web/src/lib/crm-forms.test.ts 8281e465b311f59cf29d5618993559409b15a7f1`
- [x] Accepted content: the form parsers. `check: blob apps/web/src/lib/crm-forms.ts db9aa26fc1832b84fdbd01730aadccf73eb8a391`
- [x] Accepted content: the CRM reads under row security. `check: blob apps/web/src/lib/crm.ts a074527d0ec73ef4f31e551194c224028ea5f5e0`
- [x] Accepted content: the CSV reader unit tests. `check: blob apps/web/src/lib/csv.test.ts e732279267c5984fa51177b3baabca5730cdff00`
- [x] Accepted content: the CSV reader. `check: blob apps/web/src/lib/csv.ts 19955391f1d5244e65aa3fc6a3860082adfa9bb1`
- [x] Accepted content: the session checks, with the permission keys of the person. `check: blob apps/web/src/lib/dal.ts c2d95f447d32837a79ad47e40c7cd431ae897e32`
- [x] Accepted content: the unit test that finds unused messages. `check: blob apps/web/src/lib/messages.test.ts 38ea6d02d7c5e11a00a2813e514e89f233be46e0`
- [x] Accepted content: the sales totals unit tests. `check: blob apps/web/src/lib/sales.test.ts 65c01ae596b84c4324ff1be4002107cf4901ed51`
- [x] Accepted content: the sales totals and CSV text. `check: blob apps/web/src/lib/sales.ts a4cda170c70403948816d6038d95a3a9a4f85423`
- [x] Accepted content: the unit tests read the path aliases of the app. `check: blob apps/web/vitest.config.ts 28bc280bd885e185a624316974e54635463d8d05`
- [x] Accepted content: the branch view, branch move and structure tests. `check: blob apps/web/e2e/branches.spec.ts b37bc028f2426a52953a3598def108f75a6648dd`
- [x] Accepted content: the theme, lighting and Help tests. `check: blob apps/web/e2e/themes.spec.ts caab443b8a85c4cf0b7302c629a705c878d19e8e`
- [x] Accepted content: the CSV export of the team sales. `check: blob apps/web/src/app/[locale]/app/team-sales/export/route.ts df05c4d787c75a99dd9a669b4f01871698f00da5`
- [x] Accepted content: the Team sales screen. `check: blob apps/web/src/app/[locale]/app/team-sales/page.tsx 9cfc53c34a3f8078d45113ca228cb3f5f707b9ef`
- [x] Accepted content: the action that keeps the chosen branch in a session cookie. `check: blob apps/web/src/app/actions/branch-view.ts 0da527b3812d3ad114238e70d577706d9dab2e59`
- [x] Accepted content: the part that offers an action only to a holder of its permission key. `check: blob apps/web/src/components/app/allowed.tsx a7dfd2485fbacbdfd72d5b8b1305522a4331ae14`
- [x] Accepted content: the switch between all branches and one branch. `check: blob apps/web/src/components/app/branch-switch.tsx 7c73146f1c4af4f1a02c4fc165218b32720ad812`
- [x] Accepted content: the Help guide behind a question mark. `check: blob apps/web/src/components/app/help.tsx 2ca00f7db941ddd7c8b1709330e104597d90a1a7`
- [x] Accepted content: the menu groups and sections in one list. `check: blob apps/web/src/components/app/sections.ts 74bd5954f5d26c04892e91407b5cf8fd581b65ec`
- [x] Accepted content: the period, export and print bar shared by My sales and Team sales. `check: blob apps/web/src/components/crm/sales-period.tsx 9216cf54b298f6fa70cf5c8c85c0f9b9d473f69d`
- [x] Accepted content: the Arabic Help guide. `check: blob apps/web/src/help/ar.ts 829164d705a82b80e6b451d60d2a8309649a67d9`
- [x] Accepted content: the English Help guide. `check: blob apps/web/src/help/en.ts a9592c98289c01c5212acea08d104282108abefc`
- [x] Accepted content: the Help topics unit tests. `check: blob apps/web/src/help/guide.test.ts c0a9700fce2b67006f1bf6276714a7716abf08de`
- [x] Accepted content: the Help topics, one for each section of the menu. `check: blob apps/web/src/help/guide.ts 9d12c1e7183d39527f374b5933a360ff92d731ae`
- [x] Accepted content: the hook that keeps one value in browser storage. `check: blob apps/web/src/hooks/use-stored-value.ts 6cf147fae673252a145b3aeb465c9bc62cd91337`
- [x] Accepted content: the hook that reads the theme kept on the device. `check: blob apps/web/src/hooks/use-theme-name.ts 8a0db1a466282c7a2746c1af2d4ec519a29061f8`
- [x] Accepted content: the branch chosen in the top bar. `check: blob apps/web/src/lib/branch-view.ts 859c3e6a9728300f48eb2ac96fdad4114a2d10f0`
- [x] Accepted content: the country names unit tests. `check: blob apps/web/src/lib/countries.test.ts 0c9ee28c70d8cb300e7f7266037161668044aa49`
- [x] Accepted content: the country names, read on the server only. `check: blob apps/web/src/lib/countries.ts e1533f0b5bfb51d1a2e4a9731f620ff73adbb05d`
- [x] Accepted content: the staff reach unit tests. `check: blob apps/web/src/lib/reach.test.ts 33435d62293320e0f94b585c7a9c6a68acd5993a`
- [x] Accepted content: the rule of which staff a person may administer, as the database has it. `check: blob apps/web/src/lib/reach.ts 087ab4a6394af99f1c143ba17a3b2e7ba0560b7b`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @712976d12918719a51ea273a39508256f063dfe3`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @712976d12918719a51ea273a39508256f063dfe3`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @712976d12918719a51ea273a39508256f063dfe3`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @712976d12918719a51ea273a39508256f063dfe3`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @712976d12918719a51ea273a39508256f063dfe3`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @712976d12918719a51ea273a39508256f063dfe3`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @712976d12918719a51ea273a39508256f063dfe3`
- [x] The root package manifest is unchanged. `check: same package.json @712976d12918719a51ea273a39508256f063dfe3`
- [x] The root lockfile is unchanged. `check: same package-lock.json @712976d12918719a51ea273a39508256f063dfe3`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @712976d12918719a51ea273a39508256f063dfe3`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @712976d12918719a51ea273a39508256f063dfe3`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @712976d12918719a51ea273a39508256f063dfe3`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @712976d12918719a51ea273a39508256f063dfe3`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @712976d12918719a51ea273a39508256f063dfe3`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 268 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-19 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 712976d12918719a51ea273a39508256f063dfe3 and every source anchor matched there; Draft allocated as bc76bf9 and approved as 22a27c3 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/admin.spec.ts` edited exactly as the step states; blob 28aa4bd1c149584feec0980789d9eb6e9aaae532 (93 insertions, 4 deletions).
- Step 3 Applied: `apps/web/e2e/adversarial.spec.ts` edited exactly as the step states; blob fcfe06606fdadfd669f8d003364bee779067dfcd (2 insertions, 1 deletions).
- Step 4 Applied: `apps/web/e2e/auth.spec.ts` edited exactly as the step states; blob 5fa073590a0e25ddd0ee67272239704ef61e5d47 (2 insertions, 0 deletions).
- Step 5 Applied: `apps/web/e2e/bookings.spec.ts` edited exactly as the step states; blob 34ca2c7f087099af53b4ffc7215c07a63e4283c3 (2 insertions, 0 deletions).
- Step 6 Applied: `apps/web/e2e/command.spec.ts` edited exactly as the step states; blob a509912cad63223c07aadbb39b4c8d287d5e8c6b (12 insertions, 2 deletions).
- Step 7 Applied: `apps/web/e2e/finance.spec.ts` edited exactly as the step states; blob c618caf6add2a4454462e787cd1f76a36c9bfd29 (26 insertions, 0 deletions).
- Step 8 Applied: `apps/web/e2e/fixtures.ts` edited exactly as the step states; blob e59f1265d2ade99e4ed964c863b3413ac321636d (29 insertions, 1 deletions).
- Step 9 Applied: `apps/web/e2e/my-sales.spec.ts` edited exactly as the step states; blob f9c89c92b02a3067ec473d6832b64d1801ffed77 (1 insertions, 25 deletions).
- Step 10 Applied: `apps/web/e2e/settings.spec.ts` edited exactly as the step states; blob 72aadcc088ef8efaa057c46c76919e66f25c58eb (7 insertions, 7 deletions).
- Step 11 Applied: `apps/web/e2e/shell.spec.ts` edited exactly as the step states; blob 984972c7b1dfdfc291fd36cb6a70cbda45851b06 (17 insertions, 0 deletions).
- Step 12 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob 254c9ce5a603193b24b74e000adfdb0b6e9ee2b3 (37 insertions, 2 deletions).
- Step 13 Applied: `apps/web/e2e/stewards.spec.ts` edited exactly as the step states; blob 42b0661f120ab37a3ece2b0282e829e79c3ef999 (1 insertions, 10 deletions).
- Step 14 Applied: `apps/web/e2e/tasks.spec.ts` edited exactly as the step states; blob 5414838a547ff8ac9de32ecc8e0259daeb8ae311 (7 insertions, 0 deletions).
- Step 15 Applied: `apps/web/e2e/writes.spec.ts` edited exactly as the step states; blob a58519c235071c6c77ec952a5bf53f974119b93b (10 insertions, 4 deletions).
- Step 16 Applied: `apps/web/knip.json` edited exactly as the step states; blob c1bf107466c600464988f4c71f9374885cb35d9c (1 insertions, 5 deletions).
- Step 17 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob ddb4c12397368b5cd4fd8ba02748d3f71d6e5872 (95 insertions, 11 deletions).
- Step 18 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 474e1c4bea4286f099e7b56a26a129ae64dca217 (95 insertions, 11 deletions).
- Step 19 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob 2b774632cac6629ac9be0e8376fcfba50c277b9d (2 insertions, 0 deletions).
- Step 20 Applied: `apps/web/scripts/seed-training.mjs` edited exactly as the step states; blob 6f313bb78117a3a30a8b9a147bdd08e7952016b3 (4 insertions, 3 deletions).
- Step 21 Applied: `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` edited exactly as the step states; blob 96c653d870c6ba2e507a77dc98fa3ebec872239a (1 insertions, 1 deletions).
- Step 22 Applied: `apps/web/src/app/[locale]/app/admin/branches/page.tsx` edited exactly as the step states; blob ed2db255a2674ba10f03fa18d283f4733c901912 (28 insertions, 10 deletions).
- Step 23 Applied: `apps/web/src/app/[locale]/app/admin/roles/page.tsx` edited exactly as the step states; blob 223b5b8d37bfce54e6709a918a54f28c6721bedf (1 insertions, 1 deletions).
- Step 24 Applied: `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` edited exactly as the step states; blob f510e1a9d00e02e8fd5e3b19b991ed727db94393 (49 insertions, 34 deletions).
- Step 25 Applied: `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` edited exactly as the step states; blob 147cf990481d311c5ce588b1ac3ba72161852e5e (1 insertions, 1 deletions).
- Step 26 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob 23f94a813b297880c16a3856274ab8744e920c27 (3 insertions, 3 deletions).
- Step 27 Applied: `apps/web/src/app/[locale]/app/bookings/board/page.tsx` edited exactly as the step states; blob 67213f58d63f9179f54fc30ef1348487b42e1a1b (12 insertions, 7 deletions).
- Step 28 Applied: `apps/web/src/app/[locale]/app/bookings/new/page.tsx` edited exactly as the step states; blob 4b48112f15d4ff08d66aa5379cd25383d3fb525c (2 insertions, 2 deletions).
- Step 29 Applied: `apps/web/src/app/[locale]/app/bookings/page.tsx` edited exactly as the step states; blob 548eff02992440db8ed1533337df5812cc1db5d1 (12 insertions, 7 deletions).
- Step 30 Applied: `apps/web/src/app/[locale]/app/calendar/page.tsx` edited exactly as the step states; blob d034a314430d5e761d603629045684fe111627ee (2 insertions, 2 deletions).
- Step 31 Applied: `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` edited exactly as the step states; blob bf12ebe71dfd3a31a42c8e6b908198a4d112d3a0 (1 insertions, 1 deletions).
- Step 32 Applied: `apps/web/src/app/[locale]/app/complaints/new/page.tsx` edited exactly as the step states; blob 5076b47250622f2b0420c16e390a2fcc1ae470db (1 insertions, 1 deletions).
- Step 33 Applied: `apps/web/src/app/[locale]/app/complaints/page.tsx` edited exactly as the step states; blob c315e4ed6e225d3c817fb042d9a1e2c764884502 (12 insertions, 7 deletions).
- Step 34 Applied: `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` edited exactly as the step states; blob 9fc32bd97c1ff2d87b88ca3312cea3132796f831 (1 insertions, 1 deletions).
- Step 35 Applied: `apps/web/src/app/[locale]/app/conversations/new/page.tsx` edited exactly as the step states; blob b92881ec3bb3effc2078259f766b09e739671195 (1 insertions, 1 deletions).
- Step 36 Applied: `apps/web/src/app/[locale]/app/conversations/page.tsx` edited exactly as the step states; blob 126008cdd5076b2860e168c825747c6c1b1bc33b (12 insertions, 7 deletions).
- Step 37 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob 61f22ab11d58b35213c15167546db41a41053a03 (20 insertions, 8 deletions).
- Step 38 Applied: `apps/web/src/app/[locale]/app/customers/new/page.tsx` edited exactly as the step states; blob d816b51fcb232ae42245cbc72a96fcb662d56482 (1 insertions, 1 deletions).
- Step 39 Applied: `apps/web/src/app/[locale]/app/customers/page.tsx` edited exactly as the step states; blob 512f5437999e584840626feeffd1588ac01298c3 (6 insertions, 3 deletions).
- Step 40 Applied: `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` edited exactly as the step states; blob d86b1721dbeb6ce367e71aa29804355d8882b46b (3 insertions, 3 deletions).
- Step 41 Applied: `apps/web/src/app/[locale]/app/documents/new/page.tsx` edited exactly as the step states; blob ede6c4f7a686b8cd5314053430dfbf246d6faa4f (1 insertions, 1 deletions).
- Step 42 Applied: `apps/web/src/app/[locale]/app/documents/page.tsx` edited exactly as the step states; blob 42615af5c14a23d4e77f963ce34efd6969e8b64c (1 insertions, 1 deletions).
- Step 43 Applied: `apps/web/src/app/[locale]/app/import/page.tsx` edited exactly as the step states; blob 5fc64884385ec1001f37d27fe66accc46d4f4111 (6 insertions, 4 deletions).
- Step 44 Applied: `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` edited exactly as the step states; blob 2eaad1b1eb28aa1273274260a37555542156014f (8 insertions, 3 deletions).
- Step 45 Applied: `apps/web/src/app/[locale]/app/invoices/new/page.tsx` edited exactly as the step states; blob e96d4b19495493d670e5850626a27ef7d4109c21 (1 insertions, 1 deletions).
- Step 46 Applied: `apps/web/src/app/[locale]/app/layout.tsx` edited exactly as the step states; blob 18d4124a89876d93d2e55dbfec050fc64ae262ac (38 insertions, 25 deletions).
- Step 47 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob 4f1cbbecbc94fe22b2578661d4e24c42d18ebb2f (21 insertions, 8 deletions).
- Step 48 Applied: `apps/web/src/app/[locale]/app/leads/new/page.tsx` edited exactly as the step states; blob 4c205a7a286fe4fa121f6baccf490bd89d4fbfd1 (2 insertions, 2 deletions).
- Step 49 Applied: `apps/web/src/app/[locale]/app/leads/page.tsx` edited exactly as the step states; blob 9e51b2a1197d5f2a3b887cda725d13e0fa7f0ea9 (6 insertions, 3 deletions).
- Step 50 Applied: `apps/web/src/app/[locale]/app/marketing/page.tsx` edited exactly as the step states; blob c6d285c2af489eac71811219a62181fb3d34c58b (12 insertions, 9 deletions).
- Step 51 Applied: `apps/web/src/app/[locale]/app/my-sales/page.tsx` edited exactly as the step states; blob d6cfb125392a958caa5eb05d99fdc47d7539d590 (6 insertions, 68 deletions).
- Step 52 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob ff749618482e79732cb5155f3cd4ea948d5a4e32 (4 insertions, 2 deletions).
- Step 53 Applied: `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` edited exactly as the step states; blob 0cd6fff01f93abbd50b5e0c9e04a137eb7c115b3 (1 insertions, 1 deletions).
- Step 54 Applied: `apps/web/src/app/[locale]/app/quotations/board/page.tsx` edited exactly as the step states; blob fe275bca94108b8247c7fe476e70036e0b341c80 (12 insertions, 7 deletions).
- Step 55 Applied: `apps/web/src/app/[locale]/app/quotations/new/page.tsx` edited exactly as the step states; blob 43ea2ce93b545b46eaf6cb4e6fdc375ceba7868a (1 insertions, 1 deletions).
- Step 56 Applied: `apps/web/src/app/[locale]/app/quotations/page.tsx` edited exactly as the step states; blob db3a097391a6044ec0f57a9669d22e99a7359798 (12 insertions, 7 deletions).
- Step 57 Applied: `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` edited exactly as the step states; blob 7723732b24d115af0ab9c5991405475f5f8e2ce7 (1 insertions, 1 deletions).
- Step 58 Applied: `apps/web/src/app/[locale]/app/refunds/new/page.tsx` edited exactly as the step states; blob 3a6ca5db8ff169ce7f2a228d9da3c2fd9971b35f (1 insertions, 1 deletions).
- Step 59 Applied: `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` edited exactly as the step states; blob 14d3ab56164208f740916de29cec1e57cb44297f (1 insertions, 1 deletions).
- Step 60 Applied: `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` edited exactly as the step states; blob 2c096007d0a67f5e77109cd71701585ea6dc7851 (1 insertions, 1 deletions).
- Step 61 Applied: `apps/web/src/app/[locale]/app/service-requests/page.tsx` edited exactly as the step states; blob 2d6360a4a2d6d14b80d8f75ed8927a3df9cf6db4 (12 insertions, 7 deletions).
- Step 62 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 0ac06d148f5d9a4b8a66270a61122661094f34fd (2 insertions, 2 deletions).
- Step 63 Applied: `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` edited exactly as the step states; blob c71ecb981be4e4835a73b92145ab5d124209ed27 (1 insertions, 1 deletions).
- Step 64 Applied: `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` edited exactly as the step states; blob 26e283d5d2b711471bf2ceb8b4848f2a25ac1a47 (2 insertions, 2 deletions).
- Step 65 Applied: `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` edited exactly as the step states; blob 7187e8c8bbbc94f8321d11f88928acd847065a74 (1 insertions, 1 deletions).
- Step 66 Applied: `apps/web/src/app/[locale]/app/tasks/page.tsx` edited exactly as the step states; blob 87b862c1b72e84e31d87385321411e92ddee0e95 (3 insertions, 1 deletions).
- Step 67 Applied: `apps/web/src/app/[locale]/layout.tsx` edited exactly as the step states; blob 2c6ce4a15004804c56533d86d1e1218d0cc3411b (13 insertions, 3 deletions).
- Step 68 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob 9bbf7badced7ef09d98a08953a23253a416959eb (70 insertions, 0 deletions).
- Step 69 Applied: `apps/web/src/app/actions/auth.ts` edited exactly as the step states; blob ca8cd52770c376778b15d41f5cab605c41b1a762 (4 insertions, 0 deletions).
- Step 70 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 18aebfe362d596ff6e36c8a1732b094498ecbeaa (33 insertions, 3 deletions).
- Step 71 Applied: `apps/web/src/app/actions/finance.ts` edited exactly as the step states; blob 0713e1b4a12b89ef60676f83b56b0c20d0f16bd2 (3 insertions, 3 deletions).
- Step 72 Applied: `apps/web/src/app/actions/import.ts` edited exactly as the step states; blob b5129bf54a1cf83a88001c92c22fda13a46aafb2 (2 insertions, 2 deletions).
- Step 73 Applied: `apps/web/src/app/globals.css` edited exactly as the step states; blob 330f41962495cf2ed503e9d20706161f90af8915 (521 insertions, 169 deletions).
- Step 74 Applied: `apps/web/src/components/app/appearance-choice.tsx` edited exactly as the step states; blob 2a7bba7e302a2981477fac076d1a842d3b27c65a (54 insertions, 33 deletions).
- Step 75 Applied: `apps/web/src/components/app/brand.tsx` edited exactly as the step states; blob c3a41baac45edb740c5274a33d9a206c83bb5a49 (2 insertions, 2 deletions).
- Step 76 Applied: `apps/web/src/components/app/command-menu.tsx` edited exactly as the step states; blob 1c1e5d38a68185c7ebec0112892a77cb5e2542b4 (65 insertions, 55 deletions).
- Step 77 Applied: `apps/web/src/components/app/disclosure.tsx` edited exactly as the step states; blob d223b8b008abe0d0d16ac299b632bcfdeeac75b8 (2 insertions, 2 deletions).
- Step 78 Applied: `apps/web/src/components/app/kpi-cards.tsx` edited exactly as the step states; blob 16da6b90f22f84698853b75f1d25ff2c99aa90d0 (1 insertions, 1 deletions).
- Step 79 Applied: `apps/web/src/components/app/nav-links.tsx` edited exactly as the step states; blob ee819955b85868479713ab263ff570e2034bf3fa (13 insertions, 80 deletions).
- Step 80 Applied: `apps/web/src/components/app/page.tsx` edited exactly as the step states; blob e57be9880c08279d98a46f22ae5413fdecb29e13 (2 insertions, 2 deletions).
- Step 81 Applied: `apps/web/src/components/app/theme-provider.tsx` edited exactly as the step states; blob da66130b0b43d9f75bfd708192fb60489c4b5b05 (27 insertions, 7 deletions).
- Step 82 Applied: `apps/web/src/components/app/theme-toggle.tsx` edited exactly as the step states; blob cd4d2c3fc52e5b7ec557b1e2a7022b7ac0301b1d (28 insertions, 21 deletions).
- Step 83 Applied: `apps/web/src/components/app/themes.ts` edited exactly as the step states; blob 8d764d8fc04396238a3bf3aaf972e378ecc2a45f (25 insertions, 6 deletions).
- Step 84 Applied: `apps/web/src/components/auth/auth-shell.tsx` edited exactly as the step states; blob e2078c47236fc08b6d1273af7849bcad53d3919f (1 insertions, 1 deletions).
- Step 85 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob e23e95bb9bb934a6d233bafad9ce5dbab8e2f6d3 (154 insertions, 12 deletions).
- Step 86 Applied: `apps/web/src/components/crm/board.tsx` edited exactly as the step states; blob 247a419e829940f5a3e507a2f443f25b3468ba3b (2 insertions, 2 deletions).
- Step 87 Applied: `apps/web/src/components/crm/booking-list.tsx` edited exactly as the step states; blob 094d0b90648199ca22088c549b646a0d38b83d40 (5 insertions, 4 deletions).
- Step 88 Applied: `apps/web/src/components/crm/busy.tsx` edited exactly as the step states; blob 0d2960e3cf9a9f4aeae8bd2dfe0f1a509e762d6a (1 insertions, 1 deletions).
- Step 89 Applied: `apps/web/src/components/crm/customer-picker.tsx` edited exactly as the step states; blob 22d5d7ba85b4b0ae2f85140ea73fc514a1e1b2a5 (1 insertions, 1 deletions).
- Step 90 Applied: `apps/web/src/components/crm/desk-forms.tsx` edited exactly as the step states; blob 994c7a1f6ae32ea7bd26579c6330f305e6fa3db2 (5 insertions, 5 deletions).
- Step 91 Applied: `apps/web/src/components/crm/desk-list.tsx` edited exactly as the step states; blob a30059460ffc74ee0671aeb6dc140fa03c7f3a27 (1 insertions, 1 deletions).
- Step 92 Applied: `apps/web/src/components/crm/display.tsx` edited exactly as the step states; blob 787b74d82444e36e1b1f9968d150b3293fbe4fdf (7 insertions, 4 deletions).
- Step 93 Applied: `apps/web/src/components/crm/filter-links.tsx` edited exactly as the step states; blob 0d6fee0aaf844e4d0a9690feeb1e765522b316d3 (2 insertions, 2 deletions).
- Step 94 Applied: `apps/web/src/components/crm/finance-forms.tsx` edited exactly as the step states; blob 791aadea6035f17364c4ed618632a5d1e2ff4d4b (6 insertions, 5 deletions).
- Step 95 Applied: `apps/web/src/components/crm/finance-list.tsx` edited exactly as the step states; blob 4c9be5b9ad13998ed03ef70c6ba2fe00fbdc167b (1 insertions, 1 deletions).
- Step 96 Applied: `apps/web/src/components/crm/import-form.tsx` edited exactly as the step states; blob 97b4f7406c1ace01729561825a7fc2e5811c9bf6 (1 insertions, 1 deletions).
- Step 97 Applied: `apps/web/src/components/crm/lead-list.tsx` edited exactly as the step states; blob 0f9843caca4edbf48d89e078182f3995ac86b4ac (1 insertions, 1 deletions).
- Step 98 Applied: `apps/web/src/components/crm/quotation-list.tsx` edited exactly as the step states; blob 33be3ca048cde05d5a56282be05ecd4da33c9597 (1 insertions, 1 deletions).
- Step 99 Applied: `apps/web/src/components/crm/task-list.tsx` edited exactly as the step states; blob 5cfdfe7920651ad29542ac5cbd558664bf0c0b5c (1 insertions, 1 deletions).
- Step 100 Applied: `apps/web/src/components/crm/timeline.tsx` edited exactly as the step states; blob 736ef2c5165c2745222ea111bed84b05cb9541af (2 insertions, 2 deletions).
- Step 101 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob fa11a35b0677d219a73fcc0a89feaf3d1b17b79c (128 insertions, 50 deletions).
- Step 102 Applied: `apps/web/src/components/ui/alert.tsx` edited exactly as the step states; blob 82bf55b8d2d295d84aabaa2e10d0b0adb0af1d42 (1 insertions, 24 deletions).
- Step 103 Applied: `apps/web/src/components/ui/badge.tsx` edited exactly as the step states; blob b80c9d617a9779079fb99712ccd0cca6ff4a0dbf (1 insertions, 1 deletions).
- Step 104 Applied: `apps/web/src/components/ui/button.tsx` edited exactly as the step states; blob 0e01d7f92b712aa78775cc6c9b262ba9ee56731f (5 insertions, 5 deletions).
- Step 105 Applied: `apps/web/src/components/ui/card.tsx` edited exactly as the step states; blob 95cba285afe3906acb86b6c836af660c04a4f0d3 (2 insertions, 36 deletions).
- Step 106 Applied: `apps/web/src/components/ui/chart.tsx` edited exactly as the step states; blob 8d5e54b8450cf7ee7fbb1378c4c781d3209f2973 (1 insertions, 269 deletions).
- Step 107 Applied: `apps/web/src/components/ui/command.tsx` edited exactly as the step states; blob bab23ef8876a0495903c7fb40b6c91e61e50017e (1 insertions, 15 deletions).
- Step 108 Applied: `apps/web/src/components/ui/dialog.tsx` edited exactly as the step states; blob 5d1e6bf2c2fc609526c0a689dba5828cf397f964 (7 insertions, 43 deletions).
- Step 109 Applied: `apps/web/src/components/ui/dropdown-menu.tsx` edited exactly as the step states; blob 19b59aa925dc17240937b473114440ad134120ce (2 insertions, 142 deletions).
- Step 110 Applied: `apps/web/src/components/ui/field.tsx` edited exactly as the step states; blob 5018b5b155085ab00f3b4ddba3ab0bf2ac8af34b (1 insertions, 153 deletions).
- Step 111 Applied: `apps/web/src/components/ui/input-group.tsx` edited exactly as the step states; blob 3fc76b7e06af1a093955abb906df3ef197324045 (2 insertions, 94 deletions).
- Step 112 Applied: `apps/web/src/components/ui/input.tsx` edited exactly as the step states; blob 5459bb4fe07ffd56f5e5df7c56d56fba0fe132ba (1 insertions, 1 deletions).
- Step 113 Applied: `apps/web/src/components/ui/native-select.tsx` edited exactly as the step states; blob 76212167b0165a07665b246d5338493e85471b34 (1 insertions, 1 deletions).
- Step 114 Applied: `apps/web/src/components/ui/sidebar.tsx` edited exactly as the step states; blob 4c482659c686471220e032c354593f1e5fc9fd35 (2 insertions, 194 deletions).
- Step 115 Applied: `apps/web/src/components/ui/table.tsx` edited exactly as the step states; blob 52cd6b1fd631792631aa2a9277cbd49f9d661445 (8 insertions, 38 deletions).
- Step 116 Applied: `apps/web/src/components/ui/textarea.tsx` edited exactly as the step states; blob 0dc7dbd970c41d1bfd2dadd05b4af6342a7b1b71 (1 insertions, 1 deletions).
- Step 117 Applied: `apps/web/src/hooks/use-stored-set.ts` edited exactly as the step states; blob f7306a158414498136c714e0df4e6408eadc1ba6 (5 insertions, 41 deletions).
- Step 118 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 8281e465b311f59cf29d5618993559409b15a7f1 (50 insertions, 0 deletions).
- Step 119 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob db9aa26fc1832b84fdbd01730aadccf73eb8a391 (75 insertions, 2 deletions).
- Step 120 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob a074527d0ec73ef4f31e551194c224028ea5f5e0 (198 insertions, 47 deletions).
- Step 121 Applied: `apps/web/src/lib/csv.test.ts` edited exactly as the step states; blob e732279267c5984fa51177b3baabca5730cdff00 (1 insertions, 1 deletions).
- Step 122 Applied: `apps/web/src/lib/csv.ts` edited exactly as the step states; blob 19955391f1d5244e65aa3fc6a3860082adfa9bb1 (2 insertions, 2 deletions).
- Step 123 Applied: `apps/web/src/lib/dal.ts` edited exactly as the step states; blob c2d95f447d32837a79ad47e40c7cd431ae897e32 (5 insertions, 0 deletions).
- Step 124 Applied: `apps/web/src/lib/messages.test.ts` edited exactly as the step states; blob 38ea6d02d7c5e11a00a2813e514e89f233be46e0 (3 insertions, 2 deletions).
- Step 125 Applied: `apps/web/src/lib/sales.test.ts` edited exactly as the step states; blob 65c01ae596b84c4324ff1be4002107cf4901ed51 (16 insertions, 1 deletions).
- Step 126 Applied: `apps/web/src/lib/sales.ts` edited exactly as the step states; blob a4cda170c70403948816d6038d95a3a9a4f85423 (21 insertions, 1 deletions).
- Step 127 Applied: `apps/web/vitest.config.ts` edited exactly as the step states; blob 28bc280bd885e185a624316974e54635463d8d05 (1 insertions, 1 deletions).
- Step 128 Applied: `apps/web/e2e/branches.spec.ts` edited exactly as the step states; blob b37bc028f2426a52953a3598def108f75a6648dd (135 insertions, 0 deletions (created)).
- Step 129 Applied: `apps/web/e2e/themes.spec.ts` edited exactly as the step states; blob caab443b8a85c4cf0b7302c629a705c878d19e8e (181 insertions, 0 deletions (created)).
- Step 130 Applied: `apps/web/src/app/[locale]/app/team-sales/export/route.ts` edited exactly as the step states; blob df05c4d787c75a99dd9a669b4f01871698f00da5 (37 insertions, 0 deletions (created)).
- Step 131 Applied: `apps/web/src/app/[locale]/app/team-sales/page.tsx` edited exactly as the step states; blob 9cfc53c34a3f8078d45113ca228cb3f5f707b9ef (131 insertions, 0 deletions (created)).
- Step 132 Applied: `apps/web/src/app/actions/branch-view.ts` edited exactly as the step states; blob 0da527b3812d3ad114238e70d577706d9dab2e59 (11 insertions, 0 deletions (created)).
- Step 133 Applied: `apps/web/src/components/app/allowed.tsx` edited exactly as the step states; blob a7dfd2485fbacbdfd72d5b8b1305522a4331ae14 (17 insertions, 0 deletions (created)).
- Step 134 Applied: `apps/web/src/components/app/branch-switch.tsx` edited exactly as the step states; blob 7c73146f1c4af4f1a02c4fc165218b32720ad812 (74 insertions, 0 deletions (created)).
- Step 135 Applied: `apps/web/src/components/app/help.tsx` edited exactly as the step states; blob 2ca00f7db941ddd7c8b1709330e104597d90a1a7 (179 insertions, 0 deletions (created)).
- Step 136 Applied: `apps/web/src/components/app/sections.ts` edited exactly as the step states; blob 74bd5954f5d26c04892e91407b5cf8fd581b65ec (86 insertions, 0 deletions (created)).
- Step 137 Applied: `apps/web/src/components/crm/sales-period.tsx` edited exactly as the step states; blob 9216cf54b298f6fa70cf5c8c85c0f9b9d473f69d (86 insertions, 0 deletions (created)).
- Step 138 Applied: `apps/web/src/help/ar.ts` edited exactly as the step states; blob 829164d705a82b80e6b451d60d2a8309649a67d9 (233 insertions, 0 deletions (created)).
- Step 139 Applied: `apps/web/src/help/en.ts` edited exactly as the step states; blob a9592c98289c01c5212acea08d104282108abefc (239 insertions, 0 deletions (created)).
- Step 140 Applied: `apps/web/src/help/guide.test.ts` edited exactly as the step states; blob c0a9700fce2b67006f1bf6276714a7716abf08de (41 insertions, 0 deletions (created)).
- Step 141 Applied: `apps/web/src/help/guide.ts` edited exactly as the step states; blob 9d12c1e7183d39527f374b5933a360ff92d731ae (32 insertions, 0 deletions (created)).
- Step 142 Applied: `apps/web/src/hooks/use-stored-value.ts` edited exactly as the step states; blob 6cf147fae673252a145b3aeb465c9bc62cd91337 (50 insertions, 0 deletions (created)).
- Step 143 Applied: `apps/web/src/hooks/use-theme-name.ts` edited exactly as the step states; blob 8a0db1a466282c7a2746c1af2d4ec519a29061f8 (11 insertions, 0 deletions (created)).
- Step 144 Applied: `apps/web/src/lib/branch-view.ts` edited exactly as the step states; blob 859c3e6a9728300f48eb2ac96fdad4114a2d10f0 (29 insertions, 0 deletions (created)).
- Step 145 Applied: `apps/web/src/lib/countries.test.ts` edited exactly as the step states; blob 0c9ee28c70d8cb300e7f7266037161668044aa49 (21 insertions, 0 deletions (created)).
- Step 146 Applied: `apps/web/src/lib/countries.ts` edited exactly as the step states; blob e1533f0b5bfb51d1a2e4a9731f620ff73adbb05d (21 insertions, 0 deletions (created)).
- Step 147 Applied: `apps/web/src/lib/reach.test.ts` edited exactly as the step states; blob 33435d62293320e0f94b585c7a9c6a68acd5993a (71 insertions, 0 deletions (created)).
- Step 148 Applied: `apps/web/src/lib/reach.ts` edited exactly as the step states; blob 087ab4a6394af99f1c143ba17a3b2e7ba0560b7b (57 insertions, 0 deletions (created)).
- Step 149 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-19 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-363 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), on the live order "Next: SPEC-363 Draft and Gate 1, then the hosted run, then press every control in all roles." (owner-2026-12-19-spec363-draft-gate1-hosted-press.txt, SHA-256 5976E0C1FB0B38484988015FA27704D34E79A57B8141359006D6F4267A0D265D), carrying out the glass, theme and button-test words (SHA-256 C52A3D8A120F6DC672FD72722690DB2A18BE9EEBCEED3E0DD5E223557844E5D2), the Help words (SHA-256 D6A4D7227998E9BD6A071C99031506B11885C97433E0E066582A2BA59D5C0318) and the distinct-themes words (SHA-256 13270F68A23DC6EA3D6B386CAE84FC03ABA211EDD79600B380C82A3D11F3BADB); design decisions DECISION-SPEC-363.md (SHA-256 FB96D2C9E2D92F3A1DE82628E395231868ED216AAF2307FADC839792114AF988). Exact Draft SHA-256 CFEF13E6292187102E56E1AD6266270608054E7EDBC2FF801B0DFDDE09D85199, Git blob 1b958eebe8cd10d0101c8e9f5e48caae69ee2df0, CRM baseline 712976d (SPEC-362 Complete and released). Themes, Help and permission-matched actions: 147 changed or new paths under apps/web, no deletion, no package change; no migration, grant, policy, key, hosting or deployment change. On target tree e4cfd0f, all local: 218 unit and 268 end-to-end tests (proto363-checks.log SHA-256 D3D1B37728622486139ED96F59EDB83FE2DC4DEDDEFA049566846C38F90AEE28), account security 0 failed (proto363-account-security.log SHA-256 3D9F5BA1DD2D80121F6DD76B02F2764284E2C5C86F2A17508C50E1FB307B7DE2), consistency CLEAN; native isolated Approve f754bf7, implement f999b84, criterion checks 161 with 0 failed (sandbox-criteria.log SHA-256 90C034558C0901CFA2EF9EF741F7627CEB3FF4D6F563FD594F141365C3B898D3), range gate READY on f999b84 (range-gate.log SHA-256 47816F6CD0B431BD07E4A97221AED745CFEC64D887EB448B7D6C8071529570F2). Gate 1 only; no Gate 2 in this contract. Immediately before allocation the hash, the Draft blob 1b958eebe8cd10d0101c8e9f5e48caae69ee2df0, all 126 source anchors, the baseline HEAD 712976d12918719a51ea273a39508256f063dfe3 against refreshed origin/main 712976d12918719a51ea273a39508256f063dfe3 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as bc76bf9. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft CFEF13E6292187102E56E1AD6266270608054E7EDBC2FF801B0DFDDE09D85199, allocated blob 1b958eebe8cd10d0101c8e9f5e48caae69ee2df0, the 147 literal outputs (each Git blob equal to the Draft's), regenerated discovery (manifest, ai-map.json, repository-index.md), the 11 unchanged files and the declared scope verified; the five guards and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 33b0d6b2ec49f46bdd8d16825f0fdc329533c75b67ea1c15b078107a6a8ec0ad, finishHead 9c7d5d4729985ed6f34f0df994dbf86886c5334b, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 33b0d6b2ec49f46bdd8d16825f0fdc329533c75b67ea1c15b078107a6a8ec0ad and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 712976d12918719a51ea273a39508256f063dfe3 (SPEC-362 Complete and released; CRM main).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-16 morning Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-16-glass-theme-approved-polish-button-test.txt`, SHA-256 C52A3D8A120F6DC672FD72722690DB2A18BE9EEBCEED3E0DD5E223557844E5D2: the glass theme is approved for the main interface, with a theme control beside the lighting control and up to four themes; make buttons, icons, windows and menus livelier by good practice and taste; clean up the code; test every button.
- 2026-12-16 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-16-help-guide.txt`, SHA-256 D6A4D7227998E9BD6A071C99031506B11885C97433E0E066582A2BA59D5C0318: a small question-mark icon named Help with a guide on how to use the system, in the language in use; its form and place are left to the agent.
- 2026-12-16 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-16-futuristic-glass-theme.txt`, SHA-256 3FE4B40D594535DC221EF20406F2B7E26794D12EA6117B580CCAED11D7809AB0: learn the current soft glass style, its colours, font and movement, for the whole CRM.
- 2026-12-08 ~18:18 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-branch-independence-and-key-question.txt`, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5: branches are completely independent, only the company manager views both, and a manager resets a password or TOTP.
- 2026-12-07 afternoon Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-07-compressed-forms-viewpoints-services.txt`, SHA-256 E0CE3898D6972742E053C2FE13B732753A583DDD808E9614D9C0D09BAA5CC403: fix the compressed forms, make less critical sections collapsible, give account settings and an account for each viewpoint, with freedom to improve the user experience and the themes.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define each frontend step, learn first, reuse free open source and aim for a world-class CRM interface.
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 712976d12918719a51ea273a39508256f063dfe3 and no history names SPEC-363 (`git grep`, `git log -S`), so this release takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec363/runtime/` and `data/records/batch6/fe4/spec363/DECISION-SPEC-363.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/admin.spec.ts` | `9ea710c5b07e6eff12bb173a48eedfa285bc0c1f` |
| `apps/web/e2e/adversarial.spec.ts` | `d164c2347cf4d7950115bfe175e7c68143b63300` |
| `apps/web/e2e/auth.spec.ts` | `629fc3da650f0646b40141208567e1f2428ea521` |
| `apps/web/e2e/bookings.spec.ts` | `113693a081eb81108cfa50f32782a081220b482b` |
| `apps/web/e2e/command.spec.ts` | `23ca8f1acdcbab31a3356c358752006c197a71a2` |
| `apps/web/e2e/finance.spec.ts` | `3b09513d5f73327046cdbde4d50526d088e66fc7` |
| `apps/web/e2e/fixtures.ts` | `859e1fb40348f8a01a8597d850f4c1ea0a55649d` |
| `apps/web/e2e/my-sales.spec.ts` | `90cffda4f72533de18d29dd6e40b70abfd4a0033` |
| `apps/web/e2e/settings.spec.ts` | `6230e3ce8cd095cd6d42f58194d6395a02dc05ee` |
| `apps/web/e2e/shell.spec.ts` | `8d0f02c01ed61dbfd36fba96e1addac979cb3d12` |
| `apps/web/e2e/staff.ts` | `7f456b4c7fefc38689040776e2fb3c1f22775b6d` |
| `apps/web/e2e/stewards.spec.ts` | `b0381e1f407268f0064d9b7cc7203ed6008877b3` |
| `apps/web/e2e/tasks.spec.ts` | `2f11097de7e7b150afc4127028e49eaf7bd7b8ac` |
| `apps/web/e2e/writes.spec.ts` | `aa09b32ebaf18c89ab94706a0895a32cdacffc11` |
| `apps/web/knip.json` | `95cdb49bf72ccd7d9b005072566dc22e7acf5a94` |
| `apps/web/messages/ar.json` | `cabf8d751511dbed646c64853516764fecc6032d` |
| `apps/web/messages/en.json` | `101c22578a53d3ce46b21ea11327eae4f1513a07` |
| `apps/web/scripts/local-fixture.mjs` | `c464afd7d1a3236f120160b02d4a18b4f2eb2faf` |
| `apps/web/scripts/seed-training.mjs` | `c088b52f503f7b60731d5380491b27e1c8c46424` |
| `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` | `59c08643691493f358e3e8b12da4bd01922ee022` |
| `apps/web/src/app/[locale]/app/admin/branches/page.tsx` | `53477f0de6d29faee1b4138cbe1b2512b6eef13f` |
| `apps/web/src/app/[locale]/app/admin/roles/page.tsx` | `053f9ba9f9db9e577575a54e9df3f6a44092a1bd` |
| `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` | `78de953ea15896da337876bcdcc086a1d48fd3d4` |
| `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` | `a42f9c63401319a9413c8c064a193e4772901e5a` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `8096c80596e22ded32c24ab5fb32a8add34e3070` |
| `apps/web/src/app/[locale]/app/bookings/board/page.tsx` | `e277ce2c06854c2e00624ca9c3b29c268ae1caec` |
| `apps/web/src/app/[locale]/app/bookings/new/page.tsx` | `c800a7e907bab6e3c539caa6766a4468e7201116` |
| `apps/web/src/app/[locale]/app/bookings/page.tsx` | `38eb2cf44dda8fa17b3e059e4d053ca3629439e4` |
| `apps/web/src/app/[locale]/app/calendar/page.tsx` | `43cec600a50a1cbde1c268537817ffbd7d712eae` |
| `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` | `0ed5707153e47a7cea93b6e6b6a2dedb3bdcd05f` |
| `apps/web/src/app/[locale]/app/complaints/new/page.tsx` | `a64b3bd951abec566cc3b1700e34d99e91f78ffc` |
| `apps/web/src/app/[locale]/app/complaints/page.tsx` | `e56811dc40089d2bd7175c472f239870b2fc557b` |
| `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` | `a8ecd606c7b84ef2d57ea9c6f2544389f13e6623` |
| `apps/web/src/app/[locale]/app/conversations/new/page.tsx` | `61ca009b6fac04443f6a2e736172fa698486735e` |
| `apps/web/src/app/[locale]/app/conversations/page.tsx` | `753c3cc8d2395908d95954394b379ef5dbc562a2` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `55ebb771adb57d3c261c6df6606dd4e9021c8fa3` |
| `apps/web/src/app/[locale]/app/customers/new/page.tsx` | `c762b0e3265d0986dcaa3369ceabef24c219e8a7` |
| `apps/web/src/app/[locale]/app/customers/page.tsx` | `86e9e3769fab2a431d4e8b0c8c807ab5d566bf90` |
| `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` | `781e316cd581cf04ad1ea9eb1cd583019dad8265` |
| `apps/web/src/app/[locale]/app/documents/new/page.tsx` | `d675dd1a69369f2aeee32410754545285cb11785` |
| `apps/web/src/app/[locale]/app/documents/page.tsx` | `6444589c0bfb787cb52fea40f99a25507ae27b3d` |
| `apps/web/src/app/[locale]/app/import/page.tsx` | `c9fea3fc7acc7b251f70c623df4272e2594320cb` |
| `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` | `49f8578dddb6a10e1f6217c042ad212f7b5a161c` |
| `apps/web/src/app/[locale]/app/invoices/new/page.tsx` | `6cbddaa15f7168d328d54086e370aeace58d4607` |
| `apps/web/src/app/[locale]/app/layout.tsx` | `848eabda0757ec10d1cad457997056b058f35c64` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `b1235ed8607c21b27848074c5c49262ac1924ee4` |
| `apps/web/src/app/[locale]/app/leads/new/page.tsx` | `911ac8ddfbfe206f978b29c7068a6d56a73ac667` |
| `apps/web/src/app/[locale]/app/leads/page.tsx` | `7cb62e34025c2a16a10b9770a9fd222d8de6efaa` |
| `apps/web/src/app/[locale]/app/marketing/page.tsx` | `5ada88bf697224048a69a7fcaa5ff66ba46f5614` |
| `apps/web/src/app/[locale]/app/my-sales/page.tsx` | `aba2632e698c926a1b4a39ba6563854679fcebf6` |
| `apps/web/src/app/[locale]/app/page.tsx` | `e22924a179e4df4eb014be55e80fc5bfaacaf19c` |
| `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` | `473500e82c07c4a62c42861d3af7fe4392f34a93` |
| `apps/web/src/app/[locale]/app/quotations/board/page.tsx` | `166c2637d77ef5993e619b44e3e6e99e63eeec4b` |
| `apps/web/src/app/[locale]/app/quotations/new/page.tsx` | `3aad34777a4dfa94267e3fd3420cc2e20992338e` |
| `apps/web/src/app/[locale]/app/quotations/page.tsx` | `83b9538a1ac8f7bacbe7665b79ad2a1d095541f9` |
| `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` | `78d16e2913cfbf24c4acfe09b7cf5e01f63d5b3d` |
| `apps/web/src/app/[locale]/app/refunds/new/page.tsx` | `3db58beb588625cea8ab20eeda29f6d0d06370d8` |
| `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` | `523734898031ec924a2df7388b0937bb9535acd1` |
| `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` | `036b79f19b5db7691e4a6eaef4491d2fbe988ea1` |
| `apps/web/src/app/[locale]/app/service-requests/page.tsx` | `4d07256da89e7119f75265503d423d2e9746e184` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `93798cfea1cde2dc200f1dcfce8d8117e336c2c3` |
| `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` | `c217dbfbb33416597be4845670660793e38e5e2d` |
| `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` | `82b1a4c93fa965750357393acfa3ad7134a43f8a` |
| `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` | `106c9a65f6f5a22d94d96871dc582e6da824de1c` |
| `apps/web/src/app/[locale]/app/tasks/page.tsx` | `862a99cf8925c746dda48b204f147eb1fd545a26` |
| `apps/web/src/app/[locale]/layout.tsx` | `500633ea463fa36cdb68cf2c9f0d45e3c5a3259b` |
| `apps/web/src/app/actions/admin.ts` | `880ab4ce02040a3776f9ff71d54e20f91c7f8ecd` |
| `apps/web/src/app/actions/auth.ts` | `04c5b330ed9515ef8c626d83a8cae247529b5f39` |
| `apps/web/src/app/actions/crm.ts` | `8c29fe572974217c92444d1e43b15702325138af` |
| `apps/web/src/app/actions/finance.ts` | `02682e81afd688a67594cfb95fbe78fc2c6b768c` |
| `apps/web/src/app/actions/import.ts` | `6c3bf1c61f35f2c884966b00f17b6a48b4e7ec59` |
| `apps/web/src/app/globals.css` | `3a7dbd9ad0b53b92c53d58bdf04cd305a55a8e40` |
| `apps/web/src/components/app/appearance-choice.tsx` | `5c20e068de7ba3c351bb08408051d2723f56b29f` |
| `apps/web/src/components/app/brand.tsx` | `c1c962a77e5ed370f9b1b438e524fc1905d9a2c5` |
| `apps/web/src/components/app/command-menu.tsx` | `b6b54d1ad1b3eec23d94494d4b155bd9611e2207` |
| `apps/web/src/components/app/disclosure.tsx` | `5a9dba2a28574c9ce682c9bf7beadd1fa4c98377` |
| `apps/web/src/components/app/kpi-cards.tsx` | `4a7ec5d9709366323f9e400a03a2942580afb9f7` |
| `apps/web/src/components/app/nav-links.tsx` | `12c5ba5135fdc1c9c56fae347df8db0817400a7f` |
| `apps/web/src/components/app/page.tsx` | `84018d4c3319157d5d73ef611a23924f3e226058` |
| `apps/web/src/components/app/theme-provider.tsx` | `20eb0c755dc4c24a1cd09dd3be6fea2d26b98952` |
| `apps/web/src/components/app/theme-toggle.tsx` | `98945cbecb2a3fb6464b6fd287f9532dd2d78ba4` |
| `apps/web/src/components/app/themes.ts` | `20023e3e02274ba4000c2e79f15188b2be3f654c` |
| `apps/web/src/components/auth/auth-shell.tsx` | `ce65629dddb706afa17bba5b0b3434aed106f139` |
| `apps/web/src/components/crm/admin-forms.tsx` | `315b2d3ec920ca448572404a23a2b38c129277de` |
| `apps/web/src/components/crm/board.tsx` | `76708c418bc5c69da53a303be699ccebf7701248` |
| `apps/web/src/components/crm/booking-list.tsx` | `22891258e67bbd231e9dfb0122609d043c9c7fcc` |
| `apps/web/src/components/crm/busy.tsx` | `93002279fc881a2325b758f5d67d082ed66df80f` |
| `apps/web/src/components/crm/customer-picker.tsx` | `5b6ab0560a095cda103639753afeb87d1f3d38f0` |
| `apps/web/src/components/crm/desk-forms.tsx` | `637ee7e14320e51ff80d2bdca33c5cd06d5fb8d3` |
| `apps/web/src/components/crm/desk-list.tsx` | `ddb6fa605896f90d75660e53e50db2ae6ed4d683` |
| `apps/web/src/components/crm/display.tsx` | `a706003adfc29bef37fe799bb6a7e9f1bc66295f` |
| `apps/web/src/components/crm/filter-links.tsx` | `941f937374dda376fb86e4e239ea5240397786f4` |
| `apps/web/src/components/crm/finance-forms.tsx` | `af14c1f465d72a1423b2c527020a37bc9ff37188` |
| `apps/web/src/components/crm/finance-list.tsx` | `a4c34b05b3531575f2da84ad28301f997d29f02f` |
| `apps/web/src/components/crm/import-form.tsx` | `9d380ab9779a2313bcd334d9015b42401e62d575` |
| `apps/web/src/components/crm/lead-list.tsx` | `296b33d3e2d7950bc0157015676d106c488a4e8b` |
| `apps/web/src/components/crm/quotation-list.tsx` | `fa33a1137afb04a213987b0ccb73dbe20c182315` |
| `apps/web/src/components/crm/task-list.tsx` | `367967f36ae6459850510f29ba207ea677dfc0e6` |
| `apps/web/src/components/crm/timeline.tsx` | `5cde290f31a8f9287669821998a673d26848fb25` |
| `apps/web/src/components/crm/write-forms.tsx` | `8b2626f6d40395125d771d23311f16875e73283e` |
| `apps/web/src/components/ui/alert.tsx` | `babd45484aa891c006567085aa24636b62c454b4` |
| `apps/web/src/components/ui/badge.tsx` | `0e26528723f2c803cdc603a5c1da120d445ece39` |
| `apps/web/src/components/ui/button.tsx` | `56920f3a43d02bea322d933295450dfdfd1c373d` |
| `apps/web/src/components/ui/card.tsx` | `cf02f4845b73e9895881a1a2e1b00a52bc576cd4` |
| `apps/web/src/components/ui/chart.tsx` | `09c6329e960223e6f33856ed7cb0f94fac80f9d4` |
| `apps/web/src/components/ui/command.tsx` | `1f224c7ba02e0df16dc845eeb82e75c83fd5d6c6` |
| `apps/web/src/components/ui/dialog.tsx` | `194cba248bd2e9f0f021ba9b0ce1e3ffb83dcfd5` |
| `apps/web/src/components/ui/dropdown-menu.tsx` | `c0ffb775af329f0ccc439f7a51f2365625fda2ee` |
| `apps/web/src/components/ui/field.tsx` | `8bb6199c06ac1e4ceee95b371a71215a3540da0b` |
| `apps/web/src/components/ui/input-group.tsx` | `40d0c438869654e690f73b7a568778bce8604bcd` |
| `apps/web/src/components/ui/input.tsx` | `7aa671b8616521b253353547db474097e502fdf0` |
| `apps/web/src/components/ui/native-select.tsx` | `09535b2a800dde7467dbf9b956a45778b53bb20f` |
| `apps/web/src/components/ui/sidebar.tsx` | `e21e2adc800fc0b13bf452945181897cfbb51540` |
| `apps/web/src/components/ui/table.tsx` | `b3cb1fb6cc4c1953b60eb5e90f952fb21219b845` |
| `apps/web/src/components/ui/textarea.tsx` | `5141de794cdc57aa317c8beba328a7284475d767` |
| `apps/web/src/hooks/use-stored-set.ts` | `baafce63f7a144a44fa3ea1ff209e05352ed8ede` |
| `apps/web/src/lib/crm-forms.test.ts` | `50d56a5e1e806e4f3e286281ce2ff3ebc722d95d` |
| `apps/web/src/lib/crm-forms.ts` | `fbb7425b2b253c05178bd7b015d8f615a91305d5` |
| `apps/web/src/lib/crm.ts` | `128c4360b2f5a3561123d2f54bc174c8fe4a9004` |
| `apps/web/src/lib/csv.test.ts` | `700ea2a68568c4478821bee9ae841cbc36fce425` |
| `apps/web/src/lib/csv.ts` | `60e188c3404fe2ed2efbb6dc868c979962be4a7c` |
| `apps/web/src/lib/dal.ts` | `01b61e48c4d6d7d158d22f17c5df0c3a07949a43` |
| `apps/web/src/lib/messages.test.ts` | `2af13973f5d255145644b13ded8fadcbd1d63a6f` |
| `apps/web/src/lib/sales.test.ts` | `f5e756d0b3511440df58f42ae1dc6f1ab1ce37e4` |
| `apps/web/src/lib/sales.ts` | `d6e24aedc7574c9886a799165d6467d10fd15365` |
| `apps/web/vitest.config.ts` | `89edcdada2c2b8b941f5664f40e0d3c24a826644` |
