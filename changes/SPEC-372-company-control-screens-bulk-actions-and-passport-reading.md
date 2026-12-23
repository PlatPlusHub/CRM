# Change Request — SPEC-372
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Give staff the screens for the feature switches, company lists, activity log and low-price approval that SPEC-369 already released in the database, as one application-only change of 123 paths under `apps/web/` (101 changed, 22 new, none deleted). It adds:

- a features and access page: a company names its own groups, moves features between them, switches one feature or several at once on or off for the company, and gives a member a whole group or single features, or copies the access of another member;
- a lists page where a company renames, adds, orders and hides the values of its eight own lists, and those names on every screen, filter and export;
- an activity log of who did what and when, with filters and a CSV export, and the person's own access on the settings page;
- team list filters, handing over several leads at once and changing several tasks at once, at most 25 in one send;
- the company's minimum markup as a setting, the state of the needed approval on a booking service, an approve form that shows the price it approves, and a customer credit warning;
- reading the two machine-readable lines of a passport picture in the browser to fill the passenger form, which the person then checks;
- settings forms that save in place, so text typed in another form of the page stays.

No `supabase/` file, migration, grant, policy or workflow changes, and nothing is hosted, deployed or keyed. Three pinned web packages are added for the passport reader: `tesseract.js` 7.0.0, `tesseract.js-core` 7.0.0 and `@tesseract.js-data/eng` 1.0.0.

## Business Reason

The owner asked on 2026-12-19 for one section of the control panel with a switch for each feature and each user, and for a compact log of user activity; on 2026-12-21 to control each feature alone and in groups with complete authority over the application; and on 2026-12-22 for optical character recognition and refined themes. SPEC-369 released the database part. Without these screens no member of staff can use it.

## Risks

- Size: 123 paths. Each changed file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (a90cacc89883156402ce121b74959d3bea51d77a).
- Security boundary: every read and write runs as the signed-in person through the released functions, views and row security; the application holds no service key. A hidden control is a convenience only: the database refuses the same act. An export runs the read of its page as the same person, and an end-to-end test compares a seller's file with that seller's own rows.
- Personal data: the activity export holds only events that the owner or the chief executive already reads on the page. A passport picture is read inside the browser and goes to no reading service; the picture is stored only if the person uploads it as a document, as before.
- Passport reading can be wrong. A value is offered only when its check digit agrees; a doubtful value stays empty and the person confirms every field. On 960 generated pages no wrong number, nationality, birth date or expiry was offered (Workbench `data/records/batch6/fe4/passport-reading/judge-kept-readings-final.log`). Names have no check digit, sex was not measured, and no real passport was tested.
- New packages: the reader loads about 6.7 MB from the application itself, only when a person chooses a picture. The versions are pinned and locked.
- Disclosed limits: the approve form refuses a price that changed after the page was opened, but the database function does not compare it; that binding belongs to the next CRM database contract. On a detail page, saving one form still discards text typed in another open form, as before this change.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do were run again on this exact tree, its production build and the full local stack: 26 of 26 checks of the `user-security` function and 30 of 30 browser checks (Workbench `data/records/batch6/fe4/spec372/runtime/ui370-account-security.log`).

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-369 (the released functions these screens call), SPEC-371 and SPEC-368 (the released application and its browser tests), SPEC-363 (themes, Help and controls that match the permissions), SPEC-356 (account control) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-372-company-control-screens-bulk-actions-and-passport-reading.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/admin.spec.ts`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/company.spec.ts`
- `apps/web/e2e/finance.spec.ts`
- `apps/web/e2e/routing.spec.ts`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/stewards.spec.ts`
- `apps/web/e2e/support.ts`
- `apps/web/e2e/tasks.spec.ts`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `apps/web/playwright.config.ts`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx`
- `apps/web/src/app/[locale]/app/admin/branches/page.tsx`
- `apps/web/src/app/[locale]/app/admin/roles/page.tsx`
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/admin/users/new/page.tsx`
- `apps/web/src/app/[locale]/app/admin/users/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/board/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/new/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/new/page.tsx`
- `apps/web/src/app/[locale]/app/complaints/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/new/page.tsx`
- `apps/web/src/app/[locale]/app/conversations/page.tsx`
- `apps/web/src/app/[locale]/app/conversion/export/route.ts`
- `apps/web/src/app/[locale]/app/conversion/page.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/customers/new/page.tsx`
- `apps/web/src/app/[locale]/app/customers/page.tsx`
- `apps/web/src/app/[locale]/app/documents/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/documents/new/page.tsx`
- `apps/web/src/app/[locale]/app/documents/page.tsx`
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`
- `apps/web/src/app/[locale]/app/import/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/new/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/page.tsx`
- `apps/web/src/app/[locale]/app/layout.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/leads/new/page.tsx`
- `apps/web/src/app/[locale]/app/leads/page.tsx`
- `apps/web/src/app/[locale]/app/my-sales/export/route.ts`
- `apps/web/src/app/[locale]/app/my-sales/page.tsx`
- `apps/web/src/app/[locale]/app/notifications/page.tsx`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/board/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/page.tsx`
- `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/new/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/page.tsx`
- `apps/web/src/app/[locale]/app/search/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/new/page.tsx`
- `apps/web/src/app/[locale]/app/service-requests/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/statements/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/page.tsx`
- `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/suppliers/new/page.tsx`
- `apps/web/src/app/[locale]/app/suppliers/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/settings.ts`
- `apps/web/src/app/globals.css`
- `apps/web/src/components/app/sections.ts`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/src/components/crm/booking-list.tsx`
- `apps/web/src/components/crm/customer-picker.tsx`
- `apps/web/src/components/crm/desk-forms.tsx`
- `apps/web/src/components/crm/desk-list.tsx`
- `apps/web/src/components/crm/import-form.tsx`
- `apps/web/src/components/crm/pagination.tsx`
- `apps/web/src/components/crm/quotation-list.tsx`
- `apps/web/src/components/crm/segment-criteria.ts`
- `apps/web/src/components/crm/segment-forms.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/components/crm/timeline.tsx`
- `apps/web/src/components/crm/visa-board.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/help/ar.ts`
- `apps/web/src/help/en.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/csv-export.ts`
- `apps/web/src/lib/messages.test.ts`
- `apps/web/src/lib/reach.test.ts`
- `apps/web/src/lib/reach.ts`
- `apps/web/e2e/control.spec.ts`
- `apps/web/e2e/specimen-passport.txt`
- `apps/web/src/app/[locale]/app/admin/activity/page.tsx`
- `apps/web/src/app/[locale]/app/admin/features/page.tsx`
- `apps/web/src/app/[locale]/app/admin/lists/page.tsx`
- `apps/web/src/components/crm/credit-warning.tsx`
- `apps/web/src/components/crm/feature-forms.tsx`
- `apps/web/src/components/crm/labels.tsx`
- `apps/web/src/components/crm/list-forms.tsx`
- `apps/web/src/components/crm/passport-reader.tsx`
- `apps/web/src/lib/activity.test.ts`
- `apps/web/src/lib/activity.ts`
- `apps/web/src/lib/company-names.ts`
- `apps/web/src/lib/features.test.ts`
- `apps/web/src/lib/features.ts`
- `apps/web/src/lib/labels.test.ts`
- `apps/web/src/lib/labels.ts`
- `apps/web/src/lib/passport-picture.ts`
- `apps/web/src/lib/passport.test.ts`
- `apps/web/src/lib/passport.ts`
- `apps/web/src/lib/staff.test.ts`
- `apps/web/src/lib/staff.ts`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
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
- `changes/SPEC-369-feature-switches-company-lists-activity-log-and-low-price-approval.md`.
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

Pass 1 Design: 123 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in the Workbench sandbox and consolidated in an isolated clone at 8784b23decc3ef98bcd3555b67958aade6245d32. Each screen reads and writes only through the released functions, views and row security as the signed-in person. The new screens reuse the page frame, forms, folding sections, filters and CSV text that the application already has. The specimen passport picture of one browser test is generated and carried as base64 text, so the contract carries text only.

Pass 2 Adversarial Review: An outside character recognition service was rejected: it would send passport pictures to a third party and need a key. A binary specimen file was rejected: the contract carries text only. A narrower rule in the application for who may give a feature was rejected after it hid three features that the database lets an owner give; the page now follows the database rule. Company names in the per-request message configuration were rejected: they belong to one company and would enter a shared path. Redirecting after a settings save was rejected: it rebuilt the page and discarded text typed in the other forms. A screen for the company's own legal name and phone was rejected here: no released function records that change, so it belongs to a database contract. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-23. In the isolated clone at 8784b23decc3ef98bcd3555b67958aade6245d32 carrying this exact payload (tree a90cacc89883156402ce121b74959d3bea51d77a), on the local stack in the Web CI form: lint, type check, Vitest (397 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 312 of 312 with zero axe violations (Workbench `data/records/batch6/fe4/spec372/runtime/ui370-checks.log`). An earlier full run passed 306, failed 1 and did not run 3 (`runtime/earlier/e2e370-9.log`): `company.spec.ts:299` on the desktop showed a real defect, a settings save that discarded text typed in another form (`runtime/earlier/keep-1.log`). It is fixed at its cause in the settings actions, and that test passes at both widths. Three later full runs on two earlier trees were red as well: 308 passed and 2 failed, 306 passed and 4 failed, then 309 passed and 1 failed. Five of those seven failures fell in stops of the whole test machine (`runtime/checks-4290d9da-failed-2/CHECKS-4290D9DA-2-CAUSE.md`), so the browser tests now run with two workers locally and still three on the hosted runner. The other two were the axe target size rule, once on tick boxes and once on a filter chip this change does not touch: axe measures only the part of a control that shows beside a fixed bar (dequelabs/axe-core issue 3720), so the result depended on the scroll position (`runtime/tick-probe-red.log`, `runtime/chip-probe-red.log`). This changes one shared check, `expectAccessible` in `e2e/support.ts`: a target size finding is measured again by the same rule with the control clear of the bars, and fails if it is still there; every other rule is unchanged. A permanent test passes with a chip almost under the bar and still refuses chips that are too small (`runtime/chip-red.log`, `runtime/chip-green.log`). The tick boxes keep the larger 24 px size in 44 px rows as an improvement. No test, time limit or other assertion was relaxed. Other companies' isolation for the new functions is proven by the database tests 224 to 227 released with SPEC-369. The hosted workflow has not run this tree.

Selected Version: SPEC-372; selected: screens for the released feature switches, company lists, activity log and low-price approval, with bulk actions and passport reading in the browser, as one application-only change of 123 paths, with three pinned web packages and no database, grant, policy, key, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Features and access, lists and activity log pages | Owner, chief executive and other managers whose keys open them | WRITE | The menu and each page follow the person's permission keys; the database refuses the rest. 312 end-to-end tests pass on this tree. |
| Workspace, bookings, customers, leads, tasks, quotations, invoices, suppliers, team, settings and the other record screens | Current CRM users on phone and desktop | WRITE | The released actions stay; the end-to-end cases of the baseline pass on this tree. |
| CSV exports | Staff who may read the list | WRITE | Each runs the read of its page as the same person and now carries the company's own list names; the activity export needs the key of its page. |
| Web packages and lockfile | Web CI, the native Finish and every web checkout | WRITE | `npm ci`, Knip and the production build accept the three pinned packages on this tree. |
| Settings forms | Every signed-in person; managers with the settings key | WRITE | A save answers on the page and keeps the other forms' text; tested at both widths. |
| Browser test settings | Web CI and the native Finish | WRITE | Two workers without the `CI` variable, three with it, as before on the hosted runner. The tests, time limits and retries are unchanged. |
| Shared accessibility check | Every browser test that calls it | WRITE | One rule changes: a target size finding is judged with the control clear of the fixed bars, and a control that is really too small still fails (`e2e/routing.spec.ts`). All other rules are unchanged. |
| Help guide and messages | Arabic and English users | WRITE | Each menu section has a Help topic, checked by a unit test in both languages. |
| Sign-in, session and account-security flows | Every user; the company admin's account controls | UNAFFECTED | The session code and the proxy are unchanged; 26 of 26 and 30 of 30 rig checks pass on this tree. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 124 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The new end-to-end and unit tests are more cases in the existing suites, which Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/e2e/admin.spec.ts` contains `// The team list finds them by email among the invited, says so when nobody matches, and clears back to everyone.`; if so record Already Applied when its Git blob is 749fde0360e6ac899d38134fc53d5e219b620dff, and otherwise stop and report. Otherwise make exactly these 3 edits (the administration end-to-end tests with filters and copied access), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(page.getByRole("main").getByText(A.noGrants)).toBeVisible();

   ```
   insert
   ```text
     // The team list finds them by email among the invited, says so when nobody matches, and clears back to everyone.
     await page.goto("/en/app/admin/users");
     const search = page.getByRole("searchbox", { name: A.searchMembers });
     await search.fill(mail.toUpperCase());
     await search.press("Enter");
     await expect(page).toHaveURL(/[?&]q=/);
     await expect(page.getByTestId("member-row")).toHaveCount(1);
     await expect(page.getByTestId("member-row")).toContainText(name);
     const status = page.getByRole("group", { name: en.Crm.status });
     await status.getByRole("link", { name: A.invited, exact: true }).click();
     await expect(status.getByRole("link", { name: A.invited, exact: true })).toHaveAttribute("aria-current", "true");
     await expect(page.getByTestId("member-row")).toHaveCount(1);
     await status.getByRole("link", { name: A.active, exact: true }).click();
     await expect(page.getByRole("main").getByText(A.noMemberMatches)).toBeVisible();
     await expect(search).toHaveValue(mail.toUpperCase());
     await expectAccessible(page);
     await page.goto("/en/app/admin/users?role=ceo&status=nonsense");
     await expect(page.getByTestId("member-row").first()).toBeVisible();
     for (const row of await page.getByTestId("member-row").all()) await expect(row).toContainText(en.Settings.role.ceo);

   ```

   b) immediately after the lines
   ```text
     expect(sql(`select a.is_active || ':' || (a.ends_at is not null) ${grantOf}`)).toBe("false:true");
     await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "false");

   ```
   insert
   ```text
     // A colleague's access is marked for review and changes nothing until it is saved; then the member can do what the
     // colleague can, and it stays the member's own when the page is opened again.
     const usable = async () => (await permissions.locator('[data-effective="true"]').evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.permission))).sort();
     const memberPage = `/en/app/admin/users/${memberId}`;
     await page.goto(`/en/app/admin/users/${userId("seller")}`);
     await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
     const sellers = await usable();
     await page.goto(memberPage);
     await expect(permissions).toBeVisible();
     expect(await usable()).toEqual([]);
     await expect(page.locator(`#copyFrom option[value="${memberId}"]`)).toHaveCount(0);
     await page.locator("#copyFrom").selectOption(userId("seller"));
     await page.getByRole("button", { name: A.markAccess, exact: true }).click();
     await expect(page.getByTestId("access-copied")).toBeVisible();
     await expect(box("CREATE_CUSTOMER")).toBeChecked();
     await expect(box("MANAGE_USERS")).not.toBeChecked();
     expect(sql(`select count(*) ${overrides} and g.is_active`)).toBe("0");
     await expectAccessible(page);
     await save.getByRole("button", { name: A.savePermissions, exact: true }).click();
     await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
     expect(await usable()).toEqual(sellers);
     expect(sql(`select count(*) ${overrides} and g.is_active and g.effect = 'grant'`)).toBe(String(sellers.length));
     await page.goto(memberPage);
     await expect(box("CREATE_CUSTOMER")).toBeChecked();
     await expect(page.getByTestId("access-copied")).toHaveCount(0);

     // The member's own line in the activity log is one step away.
     await page.getByRole("link", { name: A.memberActivity, exact: true }).click();
     await expect(page).toHaveURL(new RegExp(`/en/app/admin/activity\\?person=${memberId}$`));
     await expect(page.locator("#person")).toHaveValue(memberId);

   ```

   c) replace the lines
   ```text
     await expect(employee).toContainText("CREATE_CUSTOMER");
     await expect(employee).not.toContainText("MANAGE_USERS");
   ```
   with
   ```text
     await expect(employee).toContainText(en.Permissions.CREATE_CUSTOMER);
     await expect(employee).not.toContainText(en.Permissions.MANAGE_USERS);
   ```

   The resulting file's Git blob is 749fde0360e6ac899d38134fc53d5e219b620dff.

2. Check whether `apps/web/e2e/bookings.spec.ts` contains `test("a service under way that comes to need finance approval cannot be completed", async ({ page, request }) => {`; if so record Already Applied when its Git blob is 39444d1a787fe6fffcbdafbda7e46ea3c342770d, and otherwise stop and report. Otherwise make exactly these 3 edits (the booking end-to-end tests with the passport picture and the credit warning), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { expect, type Page, test } from "./fixtures";
   ```
   with
   ```text
   import { readFileSync } from "node:fs";
   import type { Request } from "@playwright/test";
   import { expect, type Page, test } from "./fixtures";
   ```

   b) immediately after the lines
   ```text
     await expect(line.getByText(en.Crm.cancellationReason.customer_cancelled)).toBeVisible();
     await cancel(db, id);
   });

   ```
   insert
   ```text
   test("a service under way that comes to need finance approval cannot be completed", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await newBooking(db, await newCustomer(db, unique("Hany Adel")), "Hotel night");
     const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150 });
     expect(made.status()).toBe(200);
     const item: string = await made.json();
     for (const to of ["pending", "confirmed", "in_progress"]) expect((await db.rpc("advance_booking_item", { p_booking_item_id: item, p_to_status: to })).status()).toBe(200);
     await page.goto(`/en/app/bookings/${id}`);
     const line = page.getByTestId("booking-item");
     await expect(itemMove(page, "completed")).toBeVisible();

     // The page offered the move before approval was asked of this service: the database refuses, and the form says why.
     sql(`update public.booking_items set finance_approval_required = true where id = '${item}'`);
     await itemMove(page, "completed").click();
     await expect(line.locator("[data-error]")).toHaveText(en.Crm.write.error.needsApproval);
     expect(itemStatus(item)).toBe("in_progress");

     await page.reload();
     await expect(line.getByText(B.financeBlocked)).toBeVisible();
     await expect(itemMove(page, "completed")).toHaveCount(0);
     await expect(itemMove(page, "cancelled")).toBeVisible();
     await cancel(db, id);
   });

   ```

   c) immediately after the lines
   ```text
     expect(stays(false)).toBe(1);
     await cancel(db, id);
   });
   ```
   insert
   ```text

   // The picture is nobody's document: a drawn page with invented details (e2e/specimen-passport.txt, a JPEG kept as
   // base64 text).
   test("a passport picture or its two lines fill the traveller form on this device, and a doubtful one fills nothing", async ({ page, request }) => {
     test.setTimeout(180_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await newBooking(db, await newCustomer(db, unique("Nour Amin")), "Sharm trip");
     const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150, p_finance_approval_required: false });
     expect(made.status()).toBe(200);
     const item = itemOf(id);
     const R = B.passportReader;

     await page.goto(`/en/app/bookings/${id}`);
     const line = page.getByTestId("booking-item");
     await line.locator("summary", { hasText: B.addTraveller }).click();
     const form = line.getByRole("form", { name: B.addTraveller });
     await form.locator("summary", { hasText: R.title }).click();
     const input = (name: string) => form.locator(`[id="${item}-${name}"]`);
     const status = form.getByTestId("passport-status");
     const holds = async (values: Record<string, string>) => {
       for (const [name, value] of Object.entries(values)) await expect(input(name), name).toHaveValue(value);
     };
     const lines = (number: string) => `P<EGYSPECIMEN<<NOUR<AMIN<<<<<<<<<<<<<<<<<<<<\n${number}9EGY9002144F3511303<<<<<<<<<<<<<<<2`;

     // A wrong sign in the number and in the birth date: the check digits refuse the line, and what was typed by hand stays.
     await input("firstName").fill("Typed by hand");
     await input("passport-lines").fill(lines("A41937266").replace("9002144", "9002145"));
     await form.getByRole("button", { name: R.useLines }).click();
     await expect(status).toHaveText(R.failed);
     await holds({ firstName: "Typed by hand", familyName: "", birthDate: "", passportNumber: "", passportExpiry: "" });

     // A file that is no picture is refused the same way.
     await input("passport-picture").setInputFiles({ name: "page.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a picture") });
     await expect(status).toHaveText(R.failed);
     await holds({ firstName: "Typed by hand", passportNumber: "" });

     // The right two lines fill every field.
     const passportExpiry = new Date("30 Nov 2035 UTC").toISOString().slice(0, 10);
     const details = { firstName: "NOUR AMIN", familyName: "SPECIMEN", birthDate: "1990-02-14", nationality: "EG", passportNumber: "A41937265", passportExpiry };
     await input("passport-lines").fill(lines("A41937265"));
     await form.getByRole("button", { name: R.useLines }).click();
     await expect(status).toHaveText(R.read);
     await holds(details);
     await expectAccessible(page);

     // So does the picture, and nothing leaves this device while it is read: only the reader's own files are fetched.
     for (const name of ["firstName", "familyName", "birthDate", "passportNumber", "passportExpiry"]) await input(name).fill("");
     const asked: string[] = [];
     const note = (sent: Request) => void asked.push(`${sent.method()} ${new URL(sent.url()).origin}${sent.postData() ? " with a body" : ""}`);
     page.on("request", note);
     await input("passport-picture").setInputFiles({
       name: "passport.jpg",
       mimeType: "image/jpeg",
       buffer: Buffer.from(readFileSync("e2e/specimen-passport.txt", "utf8"), "base64"),
     });
     await expect(status).toHaveText(R.read, { timeout: 60_000 });
     page.off("request", note);
     await holds(details);
     const own = new URL(page.url()).origin;
     expect(asked.filter((sent) => sent !== `GET ${own}` && sent !== "GET null")).toEqual([]);

     // Compared and saved by the person: the traveller is stored with these details, and the next form starts empty.
     await form.getByRole("button", { name: B.addTraveller }).click();
     await expect(line.getByTestId("traveller")).toHaveCount(1);
     await expect(form).toBeHidden();
     await line.locator("summary", { hasText: B.addTraveller }).click();
     await holds({ firstName: "", familyName: "", birthDate: "", passportNumber: "", passportExpiry: "", "passport-lines": "" });
     await expect(status).toBeEmpty();
     const stored = "p.first_name, p.family_name, p.date_of_birth, p.nationality_code, p.passport_number, p.passport_expiry_date";
     expect(sql(`select concat_ws('|', ${stored}) from public.passengers p join public.booking_item_passengers i on i.passenger_id = p.id where i.booking_item_id = '${item}'`)).toBe(
       ["NOUR AMIN", "SPECIMEN", "1990-02-14", "EG", "A41937265", passportExpiry].join("|"),
     );

     // In Arabic the panel reads right to left, its two lines stay left to right, and nothing runs off the screen.
     await page.goto(`/ar/app/bookings/${id}`);
     await line.locator("summary", { hasText: ar.Bookings.addTraveller }).click();
     const arabic = line.getByRole("form", { name: ar.Bookings.addTraveller });
     const panel = arabic.locator("details", { hasText: ar.Bookings.passportReader.title });
     if (!(await panel.evaluate((box: HTMLDetailsElement) => box.open))) await panel.locator("summary").click();
     await expect(arabic.locator(`[id="${item}-passport-lines"]`)).toHaveAttribute("dir", "ltr");
     await expect(arabic.getByRole("button", { name: ar.Bookings.passportReader.useLines })).toBeVisible();
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
     await expectAccessible(page);
     await cancel(db, id);
   });
   ```

   The resulting file's Git blob is 39444d1a787fe6fffcbdafbda7e46ea3c342770d.

3. Check whether `apps/web/e2e/company.spec.ts` contains `// Each setting the database keeps for a company has its control here; one added without a control fails.`; if so record Already Applied when its Git blob is dea8138ceec5d13bebf22a6f862bb03b02afef07, and otherwise stop and report. Otherwise make exactly these 12 edits (the company screens end-to-end tests with settings that save in place), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     const company = page.getByRole("form", { name: S.companySettings });
   ```
   insert
   ```text
     // Each setting the database keeps for a company has its control here; one added without a control fails.
     const controls = {
       expiry_lead_days: "#expiryDays",
       licence_number: "#licenceNumber",
       logo_path: "#logo",
       minimum_markup_percent: "#markup",
       payment_lead_days: "#paymentDays",
       quotation_lead_days: "#quotationDays",
     };
     expect(
       sql(
         `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'tenant_settings'
           and column_name not in ('id', 'tenant_id', 'created_by', 'created_at', 'updated_by', 'updated_at') order by column_name collate "C"`,
       ).split(/\r?\n/),
     ).toEqual(Object.keys(controls));
     for (const control of Object.values(controls)) await expect(page.locator(control)).toBeEditable();
   ```

   b) replace the lines
   ```text
     await company.getByRole("button", { name: S.save }).click();
     await expect(page.getByTestId("settings-saved")).toBeVisible();
   ```
   with
   ```text
     await company.getByRole("button", { name: S.save }).click();
     await expect(company.getByTestId("settings-saved")).toHaveText(S.saved);
   ```

   c) immediately after the line
   ```text
     await expect(company.locator("#licenceNumber")).toHaveValue("TA-2041");
   ```
   insert
   ```text
     await expect(company.locator("#logo").locator("option:checked")).toHaveText(picture);
     const cap = page.getByRole("form", { name: S.capAdd });
     await cap.locator("#cap-source").fill("Half typed");
   ```

   d) replace the lines
   ```text
     // The company's own save has already shown the same notice, so the address says which one this is.
     await expect(page).toHaveURL(/saved=reminders$/);
     await expect(page.getByTestId("settings-saved")).toBeVisible();
   ```
   with
   ```text
     await expect(reminders.getByTestId("settings-saved")).toHaveText(S.saved);
     await expect(kind).not.toBeChecked();
     // Saving one form leaves what is typed in another as it is.
     await expect(cap.locator("#cap-source")).toHaveValue("Half typed");
   ```

   e) immediately after the lines
   ```text
     await page.goto("/en/app/settings");
     await expect(kind).not.toBeChecked();
   ```
   insert
   ```text
     // The rule binds every price of the company, so one project writes it, at the value no other test's price is under.
     if (project() === "desktop") {
       const kept = () => sql(`select coalesce(minimum_markup_percent::text, 'none') from public.branches b left join public.tenant_settings s using (tenant_id) where b.id = '${SINAI.branch}'`);
       const markup = page.getByRole("form", { name: S.markup });
       for (const [typed, stored] of [["0", "0.00"], ["", "none"]] as const) {
         await markup.locator("#markup").fill(typed);
         await markup.getByRole("button", { name: S.save }).click();
         await expect.poll(kept).toBe(stored);
         await expect(markup.getByTestId("settings-saved")).toHaveText(S.saved);
         await expect(markup.locator("#markup")).toHaveValue(typed);
       }
     }
   ```

   f) replace the lines
   ```text
     sql(`update public.pilgrimage_price_caps set is_active = false where program_category_code = '${category}' and season_label like 'Season ${project()} %'`);
     const cap = page.getByRole("form", { name: S.capAdd });
   ```
   with
   ```text
     sql(`update public.pilgrimage_price_caps set is_active = false where program_category_code = '${category}' and season_label like 'Season ${project()} %'`);
   ```

   g) immediately after the line
   ```text
     await expect(caps).toHaveCount(1);
   ```
   insert
   ```text
     await expect(cap.getByTestId("settings-saved")).toHaveText(S.saved);
     await expect(cap.locator("#cap-season")).toHaveValue("");
     await expect(cap.locator("#cap-category")).toHaveValue("");
   ```

   h) immediately after the line
   ```text
     const quotation = await ok(db.rpc("create_quotation", { p_customer_id: made.customer, p_currency_code: "EGP", p_valid_until: `${cairo(5)}T21:59:59Z` }));
   ```
   insert
   ```text
     // The customer still owes on this booking's invoices: over the limit, whoever quotes and may read the figures is told.
     const limit = (value: string) => sql(`update public.customers set credit_limit_amount = ${value}, credit_limit_currency_code = ${value === "null" ? value : "'EGP'"} where id = '${made.customer}' returning 1`);
     const warning = page.getByTestId("credit-warning");
     limit("1234");
     await page.goto(`/en/app/quotations/new?customer=${made.customer}`);
     await expect(warning).toContainText(amount("1,234"));
   ```

   i) immediately after the line
   ```text
     await page.goto(`/en/app/quotations/${quotation}`);
   ```
   insert
   ```text
     await expect(warning).toContainText(amount("1,234"));
     await page.emulateMedia({ media: "print" });
     await expect(warning).toBeHidden();
     await page.emulateMedia({ media: "screen" });
     limit("null");
     await page.reload();
   ```

   j) immediately after the line
   ```text
     const line = page.getByRole("form", { name: en.Quotations.addItem });
   ```
   insert
   ```text
     await expect(line).toBeVisible();
     await expect(warning).toHaveCount(0);
   ```

   k) immediately after the line
   ```text
     await expect(caps).toHaveCount(0);
   ```
   insert
   ```text
     await expect(page.getByTestId("settings-saved").filter({ hasText: S.saved })).toHaveCount(1);
   ```

   l) immediately after the line
   ```text
     await expect(page.getByRole("form", { name: en.Settings.capAdd })).toHaveCount(0);
   ```
   insert
   ```text
     await expect(page.getByRole("form", { name: en.Settings.markup })).toHaveCount(0);
     // Their own access, read by themselves: the count and the reasons, and nothing to change.
     const access = page.getByTestId("settings-access");
     await access.locator("summary").click();
     await expect(access.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
     await expect(access.locator('[data-permission="MANAGE_TENANT_SETTINGS"]')).toHaveAttribute("data-effective", "false");
     await expect(access.locator("summary")).toHaveText(
       en.Settings.accessCount.replace("{usable}", String(await access.locator('[data-effective="true"]').count())).replace("{all}", String(await access.locator("[data-permission]").count())),
     );
     await expect(access.locator("input")).toHaveCount(0);
   ```

   The resulting file's Git blob is dea8138ceec5d13bebf22a6f862bb03b02afef07.

4. Check whether `apps/web/e2e/finance.spec.ts` contains `// 600 owed against a limit of 500 is said where more would be sold, to people who read the figures, and never on paper.`; if so record Already Applied when its Git blob is f048fdc914f545f8601a5e7b665182e8d144209b, and otherwise stop and report. Otherwise make exactly this one edit (the finance end-to-end tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(balance.getByTestId("balance")).toContainText("600.00");
     await expectAccessible(page);

   ```
   insert
   ```text
     // 600 owed against a limit of 500 is said where more would be sold, to people who read the figures, and never on paper.
     const limit = (amount: number) =>
       sql(`update public.customers set credit_limit_amount = ${amount}, credit_limit_currency_code = 'EGP' where id = '${customerId}' returning 1`);
     const warning = page.getByTestId("credit-warning");
     limit(500);
     await page.goto(`/en/app/bookings/${bookingId}`);
     await expect(warning).toContainText("600.00");
     await expect(warning).toContainText("500.00");
     await expectAccessible(page);
     await page.emulateMedia({ media: "print" });
     await expect(warning).toBeHidden();
     await page.emulateMedia({ media: "screen" });
     limit(5000);
     await page.goto(`/en/app/bookings/${bookingId}`);
     await expect(page.getByRole("heading", { level: 1, name: reference })).toBeVisible();
     await expect(warning).toHaveCount(0);

   ```

   The resulting file's Git blob is f048fdc914f545f8601a5e7b665182e8d144209b.

5. Check whether `apps/web/e2e/routing.spec.ts` contains `test("the size check judges a filter chip clear of the top bar, and still refuses chips that are too small", async ({ page }) => {`; if so record Already Applied when its Git blob is c2b3ec972f6926f40a730d780c926b2e3c4c43b7, and otherwise stop and report. Otherwise make exactly these 4 edits (the routing end-to-end tests with bulk assignment and the size check beside the top bar), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   ```
   with
   ```text
   import { as, capture, count, leadBody, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   ```

   b) immediately after the line
   ```text
   const M = en.Crm.merge;
   ```
   insert
   ```text
   const B = en.Crm.bulk;
   ```

   c) immediately after the lines
   ```text
     await expect(page.locator('[data-testid="assignment"][data-current="false"]')).toContainText(K.ended);
     await expectAccessible(page);
   });

   ```
   insert
   ```text
   test("the size check judges a filter chip clear of the top bar, and still refuses chips that are too small", async ({ page }) => {
     await as(page, "manager");
     await page.goto("/en/app/leads");
     const chip = page.locator('a[href$="status=assigned"]').filter({ visible: true });
     const almostUnderTheBar = () =>
       chip.evaluate((link) => {
         const bar = document.querySelector("header")!.getBoundingClientRect();
         scrollBy({ top: link.getBoundingClientRect().bottom - bar.bottom - 6, behavior: "instant" });
       });
     await almostUnderTheBar();
     await expectAccessible(page);
     await page.addStyleTag({ content: '*:has(> a[href*="status="]) { gap: 0 } a[href*="status="] { width: 1rem; height: 1rem; min-height: 0; padding: 0; overflow: hidden }' });
     await almostUnderTheBar();
     await expect(expectAccessible(page)).rejects.toThrow("target-size");
   });

   test("a manager gives several leads to one person, and one taken meanwhile is named", async ({ page, request }) => {
     await as(page, "manager");
     const db = api(request, await tokenOf(page.context()));
     const titles = ["Aswan cruise", "Dahab family week", "Cairo stopover"].map(unique);
     const ids: string[] = [];
     for (const title of titles) {
       const created = await db.rpc("create_lead", leadBody(title));
       expect(created.status()).toBe(200);
       ids.push(await created.json());
     }
     const assign = (id: string) => db.rpc("assign_lead", { p_lead_id: id, p_assignee_user_id: userId("manager"), p_reason: null });
     expect((await assign(ids[0])).status()).toBeLessThan(300);

     // A lead that is held needs a reason, one that is new does not; the form asks as the ticks change.
     await page.goto("/en/app/leads");
     await unfold(page, B.leads);
     const form = page.getByRole("form", { name: B.leads });
     await form.getByRole("checkbox", { name: titles[1] }).check();
     await form.getByRole("checkbox", { name: titles[2] }).check();
     await expect(form.getByLabel(K.note)).not.toHaveAttribute("required");
     await form.getByRole("checkbox", { name: titles[0] }).check();
     await expect(form.getByLabel(K.why)).toHaveAttribute("required");
     await expectAccessible(page);

     // The third is taken behind the open page: it stays with who took it, and the other two reach the seller.
     expect((await assign(ids[2])).status()).toBeLessThan(300);
     const why = unique("Season desk");
     await form.getByLabel(K.handler).selectOption(userId("seller"));
     await form.getByLabel(K.why).fill(why);
     await button(page, K.assign).click();
     const report = page.getByRole("status").filter({ hasText: "changed" });
     await expect(report).toContainText("2 changed");
     await expect(report.locator("[data-error]")).toHaveCount(1);
     await expect(report.locator('[data-error="stale"]')).toContainText(titles[2]);
     expect(ids.map(leadState)).toEqual([`assigned|${userId("seller")}`, `assigned|${userId("seller")}`, `assigned|${userId("manager")}`]);
     expect(ids.map(assignments)).toEqual([2, 1, 1]);
     expect(sql(`select assignment_reason from public.lead_assignments where lead_id = '${ids[0]}' and is_current`)).toBe(why);
     await expectAccessible(page);
   });

   ```

   d) immediately after the line
   ```text
     await expect(page.locator('input[name="leadId"]')).toHaveCount(0);
   ```
   insert
   ```text
     await expect(page.locator(`form[aria-label="${B.leads}"]`)).toHaveCount(0);
   ```

   The resulting file's Git blob is c2b3ec972f6926f40a730d780c926b2e3c4c43b7.

6. Check whether `apps/web/e2e/staff.ts` contains `" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator";`; if so record Already Applied when its Git blob is 66581fcee5543cd1f309383da8ebd5318dc861e2, and otherwise stop and report. Otherwise make exactly this one edit (the end-to-end staff accounts), each matched once, and change nothing else:

   a) replace the line
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter";
   ```
   with
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator";
   ```

   The resulting file's Git blob is 66581fcee5543cd1f309383da8ebd5318dc861e2.

7. Check whether `apps/web/e2e/stewards.spec.ts` contains `// The price changed after the page was read: the approval is refused and nothing is decided until it is read again.`; if so record Already Applied when its Git blob is 4b73459d4d2df56fed1506cbb6dca91a5fe3e0f4, and otherwise stop and report. Otherwise make exactly this one edit (the approval end-to-end tests with a price that changed), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     expect((await db.rpc("request_finance_approval", { p_booking_item_id: service, p_reason: "Supplier prepayment" })).status()).toBe(200);
     await page.goto(`/en/app/bookings/${booking}`);
     const line = page.getByTestId("booking-item");
   ```
   insert
   ```text
     // The price changed after the page was read: the approval is refused and nothing is decided until it is read again.
     const outdated = await unfold(page, B.financeReview, line);
     sql(`update public.booking_items set selling_amount = 3950 where id = '${service}'`);
     await outdated.getByRole("button", { name: B.approve }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(approvals(service, "pending")).toBe(1);
     expect(approvals(service, "approved")).toBe(0);
     await page.reload();
   ```

   The resulting file's Git blob is 4b73459d4d2df56fed1506cbb6dca91a5fe3e0f4.

8. Check whether `apps/web/e2e/support.ts` contains `const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();`; if so record Already Applied when its Git blob is 3a37d83f0733fcdf22c15d3f75a2df2f1397ccf7, and otherwise stop and report. Otherwise make exactly this one edit (the shared browser test helpers, with target size judged clear of the fixed bars), each matched once, and change nothing else:

   a) replace the lines
   ```text
     const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
     expect(result.violations).toEqual([]);
   ```
   with
   ```text
     const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
     // axe measures only the part of a target that shows beside a sticky or fixed bar, so any link scrolled almost under the
     // top bar or the phone menu can fail the size rule (dequelabs/axe-core#3720). WCAG 2.5.8 is about the target's own size
     // and spacing: bring each reported target clear of the bars and keep what the same rule still reports there.
     for (const finding of violations.filter(({ id }) => id === "target-size")) {
       const kept: typeof finding.nodes = [];
       for (const { target } of finding.nodes) {
         const selector = String(target[0]);
         await page.locator(selector).evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
         const clear = await new AxeBuilder({ page }).include(selector).withRules("target-size").analyze();
         kept.push(...clear.violations.flatMap(({ nodes }) => nodes));
       }
       finding.nodes = kept;
     }
     expect(violations.filter(({ nodes }) => nodes.length > 0)).toEqual([]);
   ```

   The resulting file's Git blob is 3a37d83f0733fcdf22c15d3f75a2df2f1397ccf7.

9. Check whether `apps/web/e2e/tasks.spec.ts` contains `test("a manager hands over and closes several tasks at once, and one that changed meanwhile is named", async ({ page, request }) => {`; if so record Already Applied when its Git blob is fbd506c778824762a19bb7f579e5edfdc48457be, and otherwise stop and report. Otherwise make exactly these 4 edits (the menu and task end-to-end tests with bulk changes and the tick box size), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, capture, count, leadBody, sql, tokenOf, unique, userId, writeError } from "./staff";
   ```
   with
   ```text
   import { as, capture, count, leadBody, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   ```

   b) immediately after the line
   ```text
   const T = en.Crm.tasks;
   ```
   insert
   ```text
   const B = en.Crm.bulk;
   ```

   c) immediately after the line
   ```text
     const taskId = await openTask(db, title);
   ```
   insert
   ```text
     // Without ASSIGN_TASK the bulk form of the list moves tasks only: it offers nobody to hand them to.
     await page.goto("/en/app/tasks");
     await expect((await unfold(page, B.tasks)).locator("#bulkDo optgroup")).toHaveCount(0);
   ```

   d) immediately after the lines
   ```text
     expect(statusOf(taskId)).toBe("cancelled");
   });

   ```
   insert
   ```text
   test("a manager hands over and closes several tasks at once, and one that changed meanwhile is named", async ({ page, request }) => {
     await as(page, "manager");
     const db = api(request, await tokenOf(page.context()));
     const titles = ["Visa photos", "Hotel voucher", "Flight times"].map(unique);
     const ids: string[] = [];
     for (const title of titles) ids.push(await openTask(db, title));

     await page.goto("/en/app/tasks?view=all");
     await unfold(page, B.tasks);
     const form = page.getByRole("form", { name: B.tasks });
     const send = form.getByRole("button", { name: B.apply });
     await expect(send).toBeDisabled();
     // A tick box is a small target in a close list: it keeps the full 24 px WCAG 2.5.8 asks for, not only the spacing.
     expect((await form.getByRole("checkbox").first().boundingBox())!.height).toBeGreaterThanOrEqual(24);
     await expectAccessible(page);
     const report = page.getByRole("status").filter({ hasText: "changed" });

     // Two of the three to the seller: each has one hand-over of its own in the log, and the third keeps its owner.
     for (const title of titles.slice(0, 2)) await form.getByRole("checkbox", { name: title }).check();
     await form.getByLabel(B.do).selectOption(`owner:${userId("seller")}`);
     await send.click();
     await expect(report).toContainText("2 changed");
     await expect(form.getByRole("checkbox", { checked: true })).toHaveCount(0);
     expect(ids.map(ownerOf)).toEqual([userId("seller"), userId("seller"), userId("manager")]);
     expect(ids.map((id) => eventsOf(id, "task_assigned"))).toEqual([1, 1, 0]);

     // One is finished behind the open page: the database refuses to cancel it, the other two go through.
     for (const title of titles) await form.getByRole("checkbox", { name: title }).check();
     expect((await db.rpc("advance_task", { p_task_id: ids[2], p_to_status: "completed", p_reason: null })).status()).toBeLessThan(300);
     await form.getByLabel(B.do).selectOption("status:cancelled");
     await send.click();
     await expect(report).toContainText("1 refused");
     await expect(report).toContainText("2 changed");
     await expect(report.locator("[data-error]")).toHaveCount(1);
     await expect(report.locator('[data-error="stale"]')).toContainText(titles[2]);
     expect(ids.map(statusOf)).toEqual(["cancelled", "cancelled", "completed"]);
     await expectAccessible(page);
   });

   ```

   The resulting file's Git blob is fbd506c778824762a19bb7f579e5edfdc48457be.

10. Check whether `apps/web/messages/ar.json` contains `"Permissions": {`; if so record Already Applied when its Git blob is 7a08cb6e4d9bc1a4c86574827e6d5f7690226aa5, and otherwise stop and report. Otherwise make exactly these 11 edits (the Arabic messages of the new and changed screens), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       "API": "الوصول البرمجي"
     },
   ```
   insert
   ```text
     "Permissions": {
       "ACCESS_API_FULL": "وصول كامل عبر API",
       "ACCESS_API_READ_ONLY": "وصول للقراءة فقط عبر API",
       "ALLOW_ISSUE_WITH_NEGATIVE_BALANCE": "الإصدار مع وجود مبلغ مستحق على العميل",
       "APPROVE_BOOKING": "اعتماد الحجوزات",
       "ASSIGN_SUPPLIER": "اختيار المورّد",
       "CANCEL_BOOKING": "إلغاء الحجوزات",
       "CORRECT_PASSENGER_MANIFEST": "تصحيح قائمة المسافرين",
       "CREATE_BOOKING": "إنشاء الحجوزات",
       "CREATE_BOOKING_ITEM": "إضافة خدمات إلى الحجز",
       "ENTER_COST": "إدخال التكلفة",
       "ENTER_SELLING_PRICE": "إدخال سعر البيع",
       "ISSUE_BOOKING": "إصدار الحجوزات",
       "REASSIGN_BOOKING_ITEM": "نقل خدمة إلى زميل",
       "REFUND_BOOKING": "استرداد الحجوزات",
       "REISSUE_BOOKING": "إعادة إصدار الحجوزات",
       "UPDATE_BOOKING_ITEM_STATUS": "تحديث حالة الخدمة",
       "ACCEPT_QUOTATION": "قبول عروض الأسعار",
       "ASSIGN_LEAD": "إسناد الفرص",
       "ASSIGN_TASK": "إسناد المهام",
       "CLOSE_CONVERSATION": "إغلاق المحادثات",
       "CLOSE_LEAD": "إغلاق الفرص",
       "COMPLETE_TASK": "إنجاز المهام",
       "CREATE_COMPLAINT": "تسجيل الشكاوى",
       "CREATE_CUSTOMER": "إضافة العملاء",
       "CREATE_LEAD": "إضافة الفرص",
       "CREATE_QUOTATION": "إنشاء عروض الأسعار",
       "CREATE_SERVICE_REQUEST": "تسجيل طلبات الخدمة",
       "CREATE_TASK": "إنشاء المهام",
       "ESCALATE_CONVERSATION": "تصعيد المحادثات",
       "MERGE_CUSTOMER_IDENTITY": "دمج العملاء المكررين",
       "REASSIGN_LEAD": "نقل الفرص إلى زميل",
       "RESOLVE_COMPLAINT": "حل الشكاوى",
       "RESOLVE_SERVICE_REQUEST": "إنهاء طلبات الخدمة",
       "SEND_MESSAGE": "إرسال الرسائل",
       "SEND_QUOTATION": "إرسال عروض الأسعار",
       "VIEW_ASSIGNED_LEADS": "عرض فرصه الخاصة",
       "VIEW_ASSIGNED_TASKS": "عرض مهامه الخاصة",
       "VIEW_COMPLAINT": "عرض الشكاوى",
       "VIEW_CONVERSATION": "عرض المحادثات",
       "VIEW_DEPARTMENT_QUEUE": "عرض فرص القسم",
       "VIEW_DEPARTMENT_TASK_QUEUE": "عرض مهام القسم",
       "VIEW_SERVICE_REQUEST": "عرض طلبات الخدمة",
       "ARCHIVE_DOCUMENT": "أرشفة الوثائق",
       "CREATE_DOCUMENT_VERSION": "استبدال وثيقة بنسخة أحدث",
       "UPLOAD_DOCUMENT": "رفع الوثائق",
       "VIEW_TRAVEL_DOCUMENTS": "عرض وثائق السفر",
       "APPROVE_FINANCE": "منح الموافقة المالية",
       "CREATE_EXCHANGE_RATE_ADJUSTMENT": "تسجيل فروق العملة",
       "CREATE_INVOICE": "إنشاء الفواتير",
       "CREATE_JOURNAL_ENTRY": "تسجيل قيود اليومية",
       "CREATE_RECEIPT": "إنشاء الإيصالات",
       "EDIT_LOCKED_COST": "تعديل تكلفة مقفلة",
       "MANAGE_SUPPLIER_CREDIT": "إدارة ائتمان المورّدين",
       "RECORD_PAYMENT": "تسجيل المدفوعات",
       "RECORD_REFUND": "تسجيل المبالغ المستردة",
       "REVIEW_APPROVAL_REQUEST": "البت في طلبات الموافقة",
       "SET_EXCHANGE_RATE": "تحديد أسعار الصرف",
       "VIEW_FINANCIAL_DOCUMENTS": "عرض المستندات المالية",
       "WITHDRAW_FINANCE_APPROVAL": "سحب الموافقة المالية",
       "MANAGE_MARKETING_CAMPAIGN": "إدارة الحملات",
       "VIEW_MARKETING_DASHBOARD": "عرض لوحة التسويق",
       "MANAGE_BRANCHES": "إدارة الفروع",
       "MANAGE_DEPARTMENTS": "إدارة الأقسام",
       "MANAGE_PERMISSIONS": "إدارة المزايا والصلاحيات",
       "MANAGE_ROLES": "إدارة الأدوار",
       "MANAGE_TENANT_SETTINGS": "إدارة إعدادات الشركة",
       "MANAGE_USERS": "إدارة الفريق",
       "VIEW_ALL_BRANCHES": "عرض كل الفروع",
       "VIEW_AUDIT_LOG": "عرض سجل النشاط",
       "VIEW_BRANCH_DATA": "عرض بيانات الفرع بالكامل",
       "ARCHIVE_RECORD": "أرشفة السجلات",
       "MANAGE_CUSTOMER_CREDIT": "إدارة ائتمان العملاء",
       "VIEW_ADVANCED_DASHBOARDS": "عرض اللوحات المتقدمة",
       "VIEW_DEPARTMENT_RECORDS": "عرض سجلات القسم",
       "VOID_INVOICE": "إبطال الفواتير",
       "MANAGE_SUBSCRIPTION": "إدارة الاشتراك",
       "REVIEW_SUBSCRIPTION_PAYMENT": "مراجعة مدفوعات الاشتراك",
       "VIEW_SUBSCRIPTION_STATUS": "عرض حالة الاشتراك"
     },
   ```

   b) replace the lines
   ```text
       "conversion": "مصادر الفرص",
       "segments": "مجموعات العملاء"
   ```
   with
   ```text
       "conversion": "مصادر الفرص",
       "segments": "مجموعات العملاء",
       "adminFeatures": "المزايا والصلاحيات",
       "adminLists": "القوائم",
       "adminActivity": "سجل النشاط"
   ```

   c) immediately after the line
   ```text
       "withinLimit": "ضمن الحد",
   ```
   insert
   ```text
       "creditOver": "تجاوز هذا العميل حد الائتمان: المستخدم {exposure} من {limit}.",
   ```

   d) replace the line
   ```text
         "customer_branch_reassigned": "نُقل العميل إلى فرع آخر"
   ```
   with
   ```text
         "customer_branch_reassigned": "نُقل العميل إلى فرع آخر",
         "account_locked": "قفل الحساب",
         "branch_changed": "تعديل الفرع",
         "branch_created": "إنشاء الفرع",
         "company_asset_created": "إضافة أصل للشركة",
         "department_changed": "تعديل القسم",
         "department_created": "إنشاء القسم",
         "exchange_rate_adjustment_created": "إضافة تسوية فرق عملة",
         "exchange_rate_set": "تحديد سعر الصرف",
         "feature_group_changed": "تعديل مجموعة مزايا",
         "feature_switched": "تشغيل ميزة أو إيقافها",
         "financial_account_created": "إنشاء حساب مالي",
         "journal_entry_created": "إنشاء قيد يومية",
         "list_value_changed": "تعديل اختيار في قائمة",
         "login_attempt": "محاولة تسجيل دخول",
         "login_failure": "فشل تسجيل الدخول",
         "login_success": "تسجيل الدخول",
         "notification_created": "إنشاء إشعار",
         "notification_delivery_dead_lettered": "إيقاف إرسال الإشعار بعد تكرار الفشل",
         "notification_delivery_failed": "فشل توصيل الإشعار",
         "notification_delivery_sent": "توصيل الإشعار",
         "notification_failed": "فشل الإشعار",
         "notification_read": "قراءة الإشعار",
         "notification_sent": "إرسال الإشعار",
         "otp_expired": "انتهاء صلاحية رمز التحقق",
         "otp_failed": "رفض رمز التحقق",
         "otp_requested": "طلب رمز التحقق",
         "otp_verified": "قبول رمز التحقق",
         "password_changed": "تغيير كلمة المرور",
         "password_reset": "إعادة تعيين كلمة المرور",
         "permission_granted": "منح صلاحية",
         "permission_revoked": "سحب صلاحية",
         "role_assigned": "إسناد دور",
         "role_removed": "سحب دور",
         "subscription_activated": "تفعيل الاشتراك",
         "subscription_cancelled": "إلغاء الاشتراك",
         "subscription_created": "إنشاء الاشتراك",
         "subscription_entered_grace_period": "دخول الاشتراك فترة السماح",
         "subscription_entered_read_only": "تحول الاشتراك إلى القراءة فقط",
         "subscription_expired": "انتهاء الاشتراك",
         "subscription_payment_approved": "اعتماد دفعة الاشتراك",
         "subscription_payment_proof_uploaded": "رفع إثبات دفع الاشتراك",
         "subscription_payment_rejected": "رفض دفعة الاشتراك",
         "subscription_reactivated": "إعادة تفعيل الاشتراك",
         "subscription_suspended": "تعليق الاشتراك",
         "totp_challenge_failure": "رفض رمز تطبيق المصادقة",
         "totp_challenge_success": "قبول رمز تطبيق المصادقة",
         "totp_enrolled": "إعداد تطبيق المصادقة",
         "totp_reset": "إعادة ضبط تطبيق المصادقة",
         "trusted_device_created": "توثيق جهاز",
         "trusted_device_expired": "انتهاء توثيق الجهاز",
         "trusted_device_reverified": "إعادة التحقق من الجهاز",
         "trusted_device_revoked": "إلغاء توثيق الجهاز",
         "user_branch_assignment_changed": "تغيير فرع العضو",
         "user_branch_transfer_completed": "إتمام نقل العضو إلى فرع آخر",
         "user_branch_transfer_started": "بدء نقل العضو إلى فرع آخر",
         "user_created": "إضافة عضو",
         "user_deactivated": "إيقاف حساب عضو",
         "user_identity_bound": "ربط تسجيل دخول العضو",
         "user_reactivated": "إعادة تفعيل حساب عضو"
   ```

   e) replace the line
   ```text
           "priceCap": "الحد الأقصى لسعر الحج أو العمرة لا يسمح بهذا البند. اختر الفئة، وسعر وحدة لا يتجاوز الحد الأقصى لها."
   ```
   with
   ```text
           "priceCap": "الحد الأقصى لسعر الحج أو العمرة لا يسمح بهذا البند. اختر الفئة، وسعر وحدة لا يتجاوز الحد الأقصى لها.",
           "needsApproval": "تحتاج هذه الخدمة إلى موافقة مالية قبل أن تبدأ أو تكتمل. اطلب الموافقة أولًا."
   ```

   f) immediately after the lines
   ```text
         "send": "توزيع"
       },
   ```
   insert
   ```text
       "bulk": {
         "leads": "إسناد عدة فرص",
         "tasks": "تغيير عدة مهام",
         "hint": "اختر حتى {max}. يُفحص كل اختيار ويُسجّل وحده.",
         "all": "اختيار الكل",
         "first": "اختيار أول {max}",
         "ticked": "{count, plural, =0 {لا شيء مختار} other {المختار: #}}",
         "do": "الإجراء",
         "apply": "تطبيق",
         "done": "{count, plural, =0 {لم يتغيّر شيء} other {تم تغيير: #}}",
         "refused": "{count, plural, other {مرفوض: #}}"
       },
   ```

   g) replace the line
   ```text
       "financeBlocked": "تنتظر هذه الخدمة اعتماد المالية قبل أن تبدأ.",
   ```
   with
   ```text
       "financeBlocked": "تنتظر هذه الخدمة اعتماد المالية قبل أن تبدأ أو تكتمل.",
   ```

   h) immediately after the line
   ```text
       "passportExpiry": "انتهاء الجواز (اختياري)",
   ```
   insert
   ```text
       "passportReader": {
         "title": "التعبئة من جواز السفر",
         "picture": "صورة صفحة الجواز",
         "pictureHint": "تُقرأ على هذا الجهاز: لا تُرسل الصورة ولا تُحفظ. أظهر الصفحة كاملة، مستوية وواضحة، مع سطري الحروف والعلامات في أسفلها.",
         "lines": "أو السطران في أسفل الصفحة",
         "linesHint": "اكتبهما أو الصقهما، أو استخدم قارئ جوازات.",
         "useLines": "التعبئة من هذين السطرين",
         "reading": "جارٍ القراءة…",
         "failed": "تعذّرت قراءة الجواز بشكل مؤكد، فلم يُعبّأ شيء. جرّب صورة أوضح، أو أدخل البيانات بنفسك.",
         "read": "تمت التعبئة. قارن كل بيان بالجواز قبل إضافة المسافر، والأسماء أولًا.",
         "partly": "تمت التعبئة، ما عدا ما لم يمكن تأكيده. أكمل الحقول الفارغة، وقارن كل بيان بالجواز، والأسماء أولًا."
       },
   ```

   i) replace the line
   ```text
       "capNoCurrency": "حدّد عملة الشركة قبل إضافة حدود الأسعار."
   ```
   with
   ```text
       "capNoCurrency": "حدّد عملة الشركة قبل إضافة حدود الأسعار.",
       "access": "صلاحياتي",
       "accessHint": "ما يمكنك استخدامه في التطبيق، وسبب عدم إتاحة غيره لك. يغيّره مسؤول النظام.",
       "accessCount": "يمكنك استخدام {usable} من {all} ميزة",
       "markup": "أقل هامش ربح",
       "markupHint": "أي خدمة يقل سعرها عنه تحتاج موافقة مالية قبل بدء العمل عليها.",
       "markupPercent": "الهامش فوق التكلفة (%)",
       "markupPercentHint": "الصفر يعني عدم البيع بأقل من التكلفة. اتركه فارغًا إن لم ترد قاعدة."
   ```

   j) replace the line
   ```text
       "reopenHint": "مغلق الآن. أعد فتحه لتعيين أشخاص هنا من جديد."
   ```
   with
   ```text
       "reopenHint": "مغلق الآن. أعد فتحه لتعيين أشخاص هنا من جديد.",
       "searchMembers": "البحث بالاسم أو البريد الإلكتروني",
       "find": "بحث",
       "everyone": "الجميع",
       "active": "نشط",
       "anyRole": "أي دور",
       "anyBranch": "أي فرع",
       "noMemberMatches": "لا أحد يطابق هذا البحث.",
       "copyAccess": "نسخ الصلاحيات من زميل",
       "markAccess": "تعليم صلاحياته",
       "accessCopied": "عُلّمت كما هي لدى {name} الآن، فيما يمكنك تغييره. راجع العلامات: لا يتغير شيء قبل الحفظ.",
       "accessNotMarked": "لم يُعلَّم لأنه ليس لك أن تمنحه: {features}.",
       "memberActivity": "ما فعله هذا العضو"
     },
     "Features": {
       "title": "المزايا والصلاحيات",
       "intro": "حدّد من يستخدم ماذا، لشخص واحد أو لمجموعة كاملة مرة واحدة، والمزايا التي تستخدمها الشركة أصلاً.",
       "noAccess": "لا يفتح هذه الصفحة إلا من يدير المزايا والصلاحيات. اسأل مالك الشركة.",
       "view": "ما الذي تريد تغييره",
       "members": "الأشخاص",
       "company": "الشركة",
       "groups": "المجموعات",
       "membersIntro": "العلامة تعني أن الشخص يستخدم الميزة. ضع علامة على المجموعة لتغييرها كلها، أو افتحها لاختيار مزايا محددة. يمكنك منح ما تملكه أنت فقط، ولمن تديرهم.",
       "companyIntro": "عند إيقاف ميزة لا يستطيع أحد في الشركة استخدامها مهما كان دوره. وتعود صلاحياتهم عند تشغيلها مرة أخرى.",
       "groupsIntro": "سمِّ المجموعات ورتبها كما تراها شركتك. نقل الميزة يغيّر مكان ظهورها فقط، ولا يغيّر من يستخدمها.",
       "search": "البحث بالاسم",
       "find": "بحث",
       "noMembers": "لا يوجد عضو نشط بهذا الاسم.",
       "table": "المزايا لكل شخص",
       "feature": "الميزة",
       "open": "عرض المزايا في {group}",
       "cell": "{feature}: {name}",
       "groupCell": "كل {group}: {name}",
       "allOf": "كل {group}",
       "offForCompany": "موقوفة للشركة",
       "alwaysOn": "تعمل دائماً",
       "changes": "{count, plural, =0 {لا توجد تغييرات بعد} one {تغيير واحد غير محفوظ} two {تغييران غير محفوظين} few {# تغييرات غير محفوظة} many {# تغييراً غير محفوظ} other {# تغيير غير محفوظ}}",
       "save": "حفظ التغييرات",
       "saved": "تم الحفظ.",
       "partly": "حُفظت بعض التغييرات قبل رفض أحدها. ما زال غير المحفوظ ظاهراً ولم يتغير.",
       "groupName": "اسم المجموعة",
       "groupOrder": "الترتيب في القائمة",
       "newGroup": "مجموعة جديدة",
       "addGroup": "إضافة المجموعة",
       "editGroup": "تعديل {group}",
       "groupCount": "{count, plural, =0 {لا توجد مزايا} one {ميزة واحدة} two {ميزتان} few {# مزايا} many {# ميزة} other {# ميزة}}",
       "inGroup": "المزايا في هذه المجموعة",
       "homeGroup": "تنتمي إلى هنا. لنقلها ضع علامتها في مجموعة أخرى.",
       "nowIn": "حالياً في {group}",
       "removeGroup": "إزالة المجموعة",
       "removeHint": "تعود مزاياها إلى مجموعاتها الأصلية، ولا يفقد أحد صلاحياته.",
       "backToGroups": "كل المجموعات"
     },
     "Lists": {
       "title": "القوائم",
       "intro": "الاختيارات التي ينتقي منها فريقك. غيّر أسماءها ورتبها كما تريد وأضف اختياراتك أو أوقف عرض أحدها.",
       "noAccess": "لا يفتح هذه الصفحة إلا من يدير إعدادات الشركة. اسأل مالك الشركة.",
       "back": "كل القوائم",
       "inUse": "{count, plural, =0 {لا شيء معروض} one {اختيار واحد} two {اختياران} few {# اختيارات} many {# اختيارًا} other {# اختيار}}",
       "hint": "يظهر التغيير في كل مكان فورًا. الترتيب الأصغر يظهر أولًا. الاختيار الذي توقف عرضه يبقى في السجلات التي تحمله.",
       "name": "الاسم",
       "position": "الترتيب",
       "offered": "معروض",
       "own": "أضافته شركتك",
       "original": "الاسم الأصلي: {name}. امسح الاسم لتعود إليه.",
       "edit": "تعديل {name}",
       "save": "حفظ",
       "saved": "تم الحفظ.",
       "new": "اختيار جديد",
       "add": "إضافة اختيار",
       "added": "تمت الإضافة.",
       "duplicate": "تعرض هذه القائمة اختيارًا بهذا الاسم بالفعل.",
       "list": {
         "lead_source": "مصادر الفرص",
         "service_type": "الخدمات",
         "supplier_type": "أنواع الموردين",
         "payment_method": "طرق الدفع",
         "record_tag": "الوسوم",
         "transfer_vehicle_type": "مركبات الانتقال",
         "visa_type": "أنواع التأشيرات",
         "pilgrimage_category": "فئات الحج والعمرة"
       }
     },
     "Activity": {
       "title": "سجل النشاط",
       "intro": "من فعل ماذا ومتى. لا يمكن تعديل السجل أو حذفه.",
       "noAccess": "لا يفتح هذه الصفحة إلا من يُسمح له برؤية سجل النشاط. اسأل مالك الشركة.",
       "filters": "تصفية سجل النشاط",
       "person": "الشخص",
       "anyone": "أي شخص",
       "event": "ما حدث",
       "anyEvent": "أي شيء",
       "record": "نوع السجل",
       "anyRecord": "أي سجل",
       "from": "من",
       "to": "إلى",
       "show": "عرض",
       "clear": "إزالة التصفية",
       "export": "تصدير CSV",
       "list": "السجلات، الأحدث أولًا",
       "none": "لا شيء يطابق هذه التصفية.",
       "pages": "صفحات سجل النشاط",
       "older": "الأقدم",
       "newest": "الأحدث",
       "otherRecord": "سجل آخر",
       "notOffered": "توقف عرضه",
       "tooMany": "يوجد أكثر من {count, number} سجل، وهذا كثير على ملف واحد. ارجع واختر فترة أقصر ثم صدّر مرة أخرى.",
       "kind": {
         "attribution_click": "نقرة إعلان",
         "booking": "حجز",
         "booking_item": "بند حجز",
         "branch": "فرع",
         "catalog_value": "اختيار في قائمة",
         "company_asset": "أصل للشركة",
         "complaint": "شكوى",
         "conversation": "محادثة",
         "customer": "عميل",
         "department": "قسم",
         "document": "مستند",
         "document_retention_policy": "قاعدة حفظ المستندات",
         "exchange_rate": "سعر صرف",
         "feature_group": "مجموعة مزايا",
         "financial_account": "حساب مالي",
         "invoice": "فاتورة",
         "journal_entry": "قيد يومية",
         "lead": "فرصة",
         "marketing_campaign": "حملة تسويقية",
         "notification": "إشعار",
         "offline_conversion": "تحويل خارج الإنترنت",
         "passenger": "مسافر",
         "payment": "دفعة",
         "payment_allocation": "تخصيص دفعة",
         "quotation": "عرض سعر",
         "receipt": "إيصال",
         "refund": "استرداد",
         "service_request": "طلب خدمة",
         "subscription": "اشتراك",
         "supplier": "مورد",
         "task": "مهمة",
         "tenant_feature": "ميزة",
         "trusted_device": "جهاز موثوق",
         "user": "عضو"
       },
       "state": {
         "active": "نشط",
         "inactive": "غير نشط",
         "archived": "مؤرشف",
         "draft": "مسودة",
         "held": "محجوز عن الحذف",
         "not_held": "غير محجوز عن الحذف",
         "on": "قيد التشغيل",
         "off": "متوقفة",
         "removed": "محذوفة"
       }
   ```

   k) replace the line
   ```text
         "recordedBy": "سجّلها"
   ```
   with
   ```text
         "recordedBy": "سجّلها",
         "when": "الوقت",
         "person": "الشخص",
         "event": "ما حدث",
         "record": "السجل",
         "from": "من",
         "to": "إلى"
   ```

   The resulting file's Git blob is 7a08cb6e4d9bc1a4c86574827e6d5f7690226aa5.

11. Check whether `apps/web/messages/en.json` contains `"Permissions": {`; if so record Already Applied when its Git blob is ae4fb0c2829bd23a3235475fdc1de050dbcb8a42, and otherwise stop and report. Otherwise make exactly these 11 edits (the English messages of the new and changed screens), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       "API": "API access"
     },
   ```
   insert
   ```text
     "Permissions": {
       "ACCESS_API_FULL": "Full API access",
       "ACCESS_API_READ_ONLY": "Read-only API access",
       "ALLOW_ISSUE_WITH_NEGATIVE_BALANCE": "Issue when the customer owes money",
       "APPROVE_BOOKING": "Approve bookings",
       "ASSIGN_SUPPLIER": "Choose the supplier",
       "CANCEL_BOOKING": "Cancel bookings",
       "CORRECT_PASSENGER_MANIFEST": "Correct the passenger list",
       "CREATE_BOOKING": "Create bookings",
       "CREATE_BOOKING_ITEM": "Add services to a booking",
       "ENTER_COST": "Enter the cost",
       "ENTER_SELLING_PRICE": "Enter the selling price",
       "ISSUE_BOOKING": "Issue bookings",
       "REASSIGN_BOOKING_ITEM": "Move a service to a colleague",
       "REFUND_BOOKING": "Refund bookings",
       "REISSUE_BOOKING": "Reissue bookings",
       "UPDATE_BOOKING_ITEM_STATUS": "Update a service's status",
       "ACCEPT_QUOTATION": "Accept quotations",
       "ASSIGN_LEAD": "Assign leads",
       "ASSIGN_TASK": "Assign tasks",
       "CLOSE_CONVERSATION": "Close conversations",
       "CLOSE_LEAD": "Close leads",
       "COMPLETE_TASK": "Complete tasks",
       "CREATE_COMPLAINT": "Record complaints",
       "CREATE_CUSTOMER": "Add customers",
       "CREATE_LEAD": "Add leads",
       "CREATE_QUOTATION": "Create quotations",
       "CREATE_SERVICE_REQUEST": "Record service requests",
       "CREATE_TASK": "Create tasks",
       "ESCALATE_CONVERSATION": "Escalate conversations",
       "MERGE_CUSTOMER_IDENTITY": "Merge duplicate customers",
       "REASSIGN_LEAD": "Move leads to a colleague",
       "RESOLVE_COMPLAINT": "Resolve complaints",
       "RESOLVE_SERVICE_REQUEST": "Resolve service requests",
       "SEND_MESSAGE": "Send messages",
       "SEND_QUOTATION": "Send quotations",
       "VIEW_ASSIGNED_LEADS": "See own leads",
       "VIEW_ASSIGNED_TASKS": "See own tasks",
       "VIEW_COMPLAINT": "See complaints",
       "VIEW_CONVERSATION": "See conversations",
       "VIEW_DEPARTMENT_QUEUE": "See the department's leads",
       "VIEW_DEPARTMENT_TASK_QUEUE": "See the department's tasks",
       "VIEW_SERVICE_REQUEST": "See service requests",
       "ARCHIVE_DOCUMENT": "Archive documents",
       "CREATE_DOCUMENT_VERSION": "Replace a document with a newer one",
       "UPLOAD_DOCUMENT": "Upload documents",
       "VIEW_TRAVEL_DOCUMENTS": "See travel documents",
       "APPROVE_FINANCE": "Give finance approval",
       "CREATE_EXCHANGE_RATE_ADJUSTMENT": "Record exchange differences",
       "CREATE_INVOICE": "Create invoices",
       "CREATE_JOURNAL_ENTRY": "Record journal entries",
       "CREATE_RECEIPT": "Create receipts",
       "EDIT_LOCKED_COST": "Change a locked cost",
       "MANAGE_SUPPLIER_CREDIT": "Manage supplier credit",
       "RECORD_PAYMENT": "Record payments",
       "RECORD_REFUND": "Record refunds",
       "REVIEW_APPROVAL_REQUEST": "Decide approval requests",
       "SET_EXCHANGE_RATE": "Set exchange rates",
       "VIEW_FINANCIAL_DOCUMENTS": "See financial documents",
       "WITHDRAW_FINANCE_APPROVAL": "Withdraw a finance approval",
       "MANAGE_MARKETING_CAMPAIGN": "Manage campaigns",
       "VIEW_MARKETING_DASHBOARD": "See the marketing dashboard",
       "MANAGE_BRANCHES": "Manage branches",
       "MANAGE_DEPARTMENTS": "Manage departments",
       "MANAGE_PERMISSIONS": "Manage features and access",
       "MANAGE_ROLES": "Manage roles",
       "MANAGE_TENANT_SETTINGS": "Manage company settings",
       "MANAGE_USERS": "Manage the team",
       "VIEW_ALL_BRANCHES": "See every branch",
       "VIEW_AUDIT_LOG": "See the activity log",
       "VIEW_BRANCH_DATA": "See the whole branch",
       "ARCHIVE_RECORD": "Archive records",
       "MANAGE_CUSTOMER_CREDIT": "Manage customer credit",
       "VIEW_ADVANCED_DASHBOARDS": "See advanced dashboards",
       "VIEW_DEPARTMENT_RECORDS": "See the department's records",
       "VOID_INVOICE": "Void invoices",
       "MANAGE_SUBSCRIPTION": "Manage the subscription",
       "REVIEW_SUBSCRIPTION_PAYMENT": "Review subscription payments",
       "VIEW_SUBSCRIPTION_STATUS": "See the subscription"
     },
   ```

   b) replace the lines
   ```text
       "conversion": "Lead sources",
       "segments": "Customer groups"
   ```
   with
   ```text
       "conversion": "Lead sources",
       "segments": "Customer groups",
       "adminFeatures": "Features and access",
       "adminLists": "Lists",
       "adminActivity": "Activity log"
   ```

   c) immediately after the line
   ```text
       "withinLimit": "Within limit",
   ```
   insert
   ```text
       "creditOver": "This customer is over the credit limit: {exposure} in use of {limit}.",
   ```

   d) replace the line
   ```text
         "customer_branch_reassigned": "Customer moved to another branch"
   ```
   with
   ```text
         "customer_branch_reassigned": "Customer moved to another branch",
         "account_locked": "Account locked",
         "branch_changed": "Branch changed",
         "branch_created": "Branch created",
         "company_asset_created": "Company asset added",
         "department_changed": "Department changed",
         "department_created": "Department created",
         "exchange_rate_adjustment_created": "Exchange rate adjustment added",
         "exchange_rate_set": "Exchange rate set",
         "feature_group_changed": "Feature group changed",
         "feature_switched": "Feature switched on or off",
         "financial_account_created": "Financial account created",
         "journal_entry_created": "Journal entry created",
         "list_value_changed": "List choice changed",
         "login_attempt": "Sign-in attempted",
         "login_failure": "Sign-in failed",
         "login_success": "Signed in",
         "notification_created": "Notification created",
         "notification_delivery_dead_lettered": "Notification given up after repeated failures",
         "notification_delivery_failed": "Notification delivery failed",
         "notification_delivery_sent": "Notification delivered",
         "notification_failed": "Notification failed",
         "notification_read": "Notification read",
         "notification_sent": "Notification sent",
         "otp_expired": "One-time code expired",
         "otp_failed": "One-time code refused",
         "otp_requested": "One-time code requested",
         "otp_verified": "One-time code accepted",
         "password_changed": "Password changed",
         "password_reset": "Password reset",
         "permission_granted": "Permission granted",
         "permission_revoked": "Permission taken away",
         "role_assigned": "Role given",
         "role_removed": "Role taken away",
         "subscription_activated": "Subscription activated",
         "subscription_cancelled": "Subscription cancelled",
         "subscription_created": "Subscription created",
         "subscription_entered_grace_period": "Subscription entered its grace period",
         "subscription_entered_read_only": "Subscription became read-only",
         "subscription_expired": "Subscription expired",
         "subscription_payment_approved": "Subscription payment approved",
         "subscription_payment_proof_uploaded": "Subscription payment proof uploaded",
         "subscription_payment_rejected": "Subscription payment rejected",
         "subscription_reactivated": "Subscription reactivated",
         "subscription_suspended": "Subscription suspended",
         "totp_challenge_failure": "Authenticator code refused",
         "totp_challenge_success": "Authenticator code accepted",
         "totp_enrolled": "Authenticator app set up",
         "totp_reset": "Authenticator app reset",
         "trusted_device_created": "Device trusted",
         "trusted_device_expired": "Device trust expired",
         "trusted_device_reverified": "Device verified again",
         "trusted_device_revoked": "Device trust removed",
         "user_branch_assignment_changed": "Member's branch changed",
         "user_branch_transfer_completed": "Member's branch transfer completed",
         "user_branch_transfer_started": "Member's branch transfer started",
         "user_created": "Member added",
         "user_deactivated": "Member deactivated",
         "user_identity_bound": "Member's sign-in linked",
         "user_reactivated": "Member reactivated"
   ```

   e) replace the line
   ```text
           "priceCap": "The Hajj or Umrah price cap does not allow this line. Choose its category, and a unit price no higher than that category's cap."
   ```
   with
   ```text
           "priceCap": "The Hajj or Umrah price cap does not allow this line. Choose its category, and a unit price no higher than that category's cap.",
           "needsApproval": "This service needs finance approval before it can start or be completed. Request the approval first."
   ```

   f) immediately after the lines
   ```text
         "send": "Distribute"
       },
   ```
   insert
   ```text
       "bulk": {
         "leads": "Assign several leads",
         "tasks": "Change several tasks",
         "hint": "Tick up to {max}. Each one is checked and logged on its own.",
         "all": "Tick all",
         "first": "Tick the first {max}",
         "ticked": "{count, plural, =0 {None ticked} other {# ticked}}",
         "do": "What to do",
         "apply": "Apply",
         "done": "{count, plural, =0 {None was changed} other {# changed}}",
         "refused": "{count, plural, other {# refused}}"
       },
   ```

   g) replace the line
   ```text
       "financeBlocked": "This service waits for finance approval before it can start.",
   ```
   with
   ```text
       "financeBlocked": "This service waits for finance approval before it can start or be completed.",
   ```

   h) immediately after the line
   ```text
       "passportExpiry": "Passport expiry (optional)",
   ```
   insert
   ```text
       "passportReader": {
         "title": "Fill from a passport",
         "picture": "Picture of the passport page",
         "pictureHint": "Read on this device: the picture is not sent or kept. Show the whole page, flat and sharp, with the two lines of letters and signs at the bottom.",
         "lines": "Or the two lines at the bottom of the page",
         "linesHint": "Type or paste them, or use a passport scanner.",
         "useLines": "Fill from these lines",
         "reading": "Reading…",
         "failed": "The passport could not be read with certainty, so nothing was filled in. Try a sharper picture, or enter the details yourself.",
         "read": "Filled in. Compare every detail with the passport before you add the traveller, the names above all.",
         "partly": "Filled in, except for what could not be confirmed. Complete the empty fields, and compare every detail with the passport, the names above all."
       },
   ```

   i) replace the line
   ```text
       "capNoCurrency": "Set the company currency before adding price caps."
   ```
   with
   ```text
       "capNoCurrency": "Set the company currency before adding price caps.",
       "access": "My access",
       "accessHint": "What you can use in the app, and why something is not open to you. Your administrator changes it.",
       "accessCount": "You can use {usable} of {all} features",
       "markup": "Lowest markup",
       "markupHint": "A service priced under it needs a finance approval before work on it starts.",
       "markupPercent": "Markup over cost (%)",
       "markupPercentHint": "0 means never below cost. Leave it empty for no rule."
   ```

   j) replace the line
   ```text
       "reopenHint": "It is closed now. Reopen it to place people here again."
   ```
   with
   ```text
       "reopenHint": "It is closed now. Reopen it to place people here again.",
       "searchMembers": "Search by name or email",
       "find": "Search",
       "everyone": "Everyone",
       "active": "Active",
       "anyRole": "Any role",
       "anyBranch": "Any branch",
       "noMemberMatches": "Nobody matches this search.",
       "copyAccess": "Copy access from a colleague",
       "markAccess": "Mark their access",
       "accessCopied": "Marked as {name} has it now, where you may change it. Check the ticks: nothing changes until you save.",
       "accessNotMarked": "Not marked, because you cannot give it: {features}.",
       "memberActivity": "What this member did"
     },
     "Features": {
       "title": "Features and access",
       "intro": "Decide who can use what, for one person or a whole group at a time, and which features the company uses at all.",
       "noAccess": "Only someone who manages features and access can open this page. Ask the company's owner.",
       "view": "What to change",
       "members": "People",
       "company": "Company",
       "groups": "Groups",
       "membersIntro": "A tick means the person can use the feature. Tick a group to change all of it, or open the group to pick single features. You can only give what you hold yourself, to people you manage.",
       "companyIntro": "Switch a feature off and nobody in the company can use it, whatever their role. Their access comes back when you switch it on again.",
       "groupsIntro": "Name and arrange the groups as your company sees them. Moving a feature changes where it is listed, never who can use it.",
       "search": "Search by name",
       "find": "Search",
       "noMembers": "No active member has this name.",
       "table": "Features by person",
       "feature": "Feature",
       "open": "Show the features in {group}",
       "cell": "{feature}: {name}",
       "groupCell": "All of {group}: {name}",
       "allOf": "All of {group}",
       "offForCompany": "Off for the company",
       "alwaysOn": "Always on",
       "changes": "{count, plural, =0 {No changes yet} one {# change not saved} other {# changes not saved}}",
       "save": "Save changes",
       "saved": "Saved.",
       "partly": "Some of the changes were saved before one was refused. What is still marked as not saved was not changed.",
       "groupName": "Group name",
       "groupOrder": "Position in the list",
       "newGroup": "New group",
       "addGroup": "Add group",
       "editGroup": "Edit {group}",
       "groupCount": "{count, plural, =0 {No features} one {# feature} other {# features}}",
       "inGroup": "Features in this group",
       "homeGroup": "Belongs here. To move it, tick it in another group.",
       "nowIn": "Now in {group}",
       "removeGroup": "Remove group",
       "removeHint": "Its features go back to the groups they came from. Nobody loses access.",
       "backToGroups": "All groups"
     },
     "Lists": {
       "title": "Lists",
       "intro": "The choices your team picks from. Rename them, put them in your order, add your own, or stop offering one.",
       "noAccess": "Only someone who manages the company's settings can open this page. Ask the company's owner.",
       "back": "All lists",
       "inUse": "{count, plural, =0 {None offered} one {# choice} other {# choices}}",
       "hint": "A change shows everywhere at once. Lower positions come first. A choice that is no longer offered stays on the records that have it.",
       "name": "Name",
       "position": "Position",
       "offered": "Offered",
       "own": "Added by your company",
       "original": "Original name: {name}. Clear the name to use it again.",
       "edit": "Change {name}",
       "save": "Save",
       "saved": "Saved.",
       "new": "New choice",
       "add": "Add choice",
       "added": "Added.",
       "duplicate": "This list already offers a choice with this name.",
       "list": {
         "lead_source": "Lead sources",
         "service_type": "Services",
         "supplier_type": "Supplier types",
         "payment_method": "Payment methods",
         "record_tag": "Tags",
         "transfer_vehicle_type": "Transfer vehicles",
         "visa_type": "Visa types",
         "pilgrimage_category": "Hajj and Umrah categories"
       }
     },
     "Activity": {
       "title": "Activity log",
       "intro": "Who did what, and when. Entries cannot be changed or deleted.",
       "noAccess": "Only someone allowed to see the activity log can open this page. Ask the company's owner.",
       "filters": "Filter the activity log",
       "person": "Person",
       "anyone": "Anyone",
       "event": "What happened",
       "anyEvent": "Anything",
       "record": "Kind of record",
       "anyRecord": "Any record",
       "from": "From",
       "to": "To",
       "show": "Show",
       "clear": "Clear filters",
       "export": "Export CSV",
       "list": "Entries, newest first",
       "none": "Nothing matches these filters.",
       "pages": "Pages of the activity log",
       "older": "Older",
       "newest": "Newest",
       "otherRecord": "Another record",
       "notOffered": "no longer offered",
       "tooMany": "There are more than {count, number} entries, too many for one file. Go back, choose a shorter period, and export again.",
       "kind": {
         "attribution_click": "Ad click",
         "booking": "Booking",
         "booking_item": "Booking item",
         "branch": "Branch",
         "catalog_value": "List choice",
         "company_asset": "Company asset",
         "complaint": "Complaint",
         "conversation": "Conversation",
         "customer": "Customer",
         "department": "Department",
         "document": "Document",
         "document_retention_policy": "Document retention rule",
         "exchange_rate": "Exchange rate",
         "feature_group": "Feature group",
         "financial_account": "Financial account",
         "invoice": "Invoice",
         "journal_entry": "Journal entry",
         "lead": "Lead",
         "marketing_campaign": "Marketing campaign",
         "notification": "Notification",
         "offline_conversion": "Offline conversion",
         "passenger": "Passenger",
         "payment": "Payment",
         "payment_allocation": "Payment allocation",
         "quotation": "Quotation",
         "receipt": "Receipt",
         "refund": "Refund",
         "service_request": "Service request",
         "subscription": "Subscription",
         "supplier": "Supplier",
         "task": "Task",
         "tenant_feature": "Feature",
         "trusted_device": "Trusted device",
         "user": "Member"
       },
       "state": {
         "active": "Active",
         "inactive": "Inactive",
         "archived": "Archived",
         "draft": "Draft",
         "held": "On hold",
         "not_held": "Not on hold",
         "on": "On",
         "off": "Off",
         "removed": "Removed"
       }
   ```

   k) replace the line
   ```text
         "recordedBy": "Recorded by"
   ```
   with
   ```text
         "recordedBy": "Recorded by",
         "when": "When",
         "person": "Person",
         "event": "What happened",
         "record": "Record",
         "from": "From",
         "to": "To"
   ```

   The resulting file's Git blob is ae4fb0c2829bd23a3235475fdc1de050dbcb8a42.

12. Check whether `apps/web/package-lock.json` contains `"@tesseract.js-data/eng": "1.0.0",`; if so record Already Applied when its Git blob is c68f197145a6a1933359ba994c6401c0efea3301, and otherwise stop and report. Otherwise make exactly these 13 edits (the web lockfile with the three pinned reader packages), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "@supabase/supabase-js": "2.119.0",
   ```
   insert
   ```text
           "@tesseract.js-data/eng": "1.0.0",
   ```

   b) immediately after the line
   ```text
           "shadcn": "4.23.1",
   ```
   insert
   ```text
           "tesseract.js": "7.0.0",
           "tesseract.js-core": "7.0.0",
   ```

   c) immediately after the lines
   ```text
           "@tailwindcss/oxide": "4.3.3",
           "tailwindcss": "4.3.3"
         }
       },
   ```
   insert
   ```text
       "node_modules/@tesseract.js-data/eng": {
         "version": "1.0.0",
         "resolved": "https://registry.npmjs.org/@tesseract.js-data/eng/-/eng-1.0.0.tgz",
         "integrity": "sha512-mbTumm6KQPUHyzTPQaF3ObXYnx0SqqfV2nabqFVQBwD6Kl7PhGSLSzOlfFTWy0P3BjghaSKA2W9GB19Jk+ZcTg==",
         "license": "MIT"
       },
   ```

   d) immediately after the lines
   ```text
           "baseline-browser-mapping": "dist/cli.cjs"
         },
         "engines": {
           "node": ">=6.0.0"
         }
       },
   ```
   insert
   ```text
       "node_modules/bmp-js": {
         "version": "0.1.0",
         "resolved": "https://registry.npmjs.org/bmp-js/-/bmp-js-0.1.0.tgz",
         "integrity": "sha512-vHdS19CnY3hwiNdkaqk93DvjVLfbEcI8mys4UjuWrlX1haDmroo8o4xCzh4wD6DGV6HxRCyauwhHRqMTfERtjw==",
         "license": "MIT"
       },
   ```

   e) immediately after the lines
   ```text
           "@formatjs/icu-messageformat-parser": "^3.4.0"
         }
       },
   ```
   insert
   ```text
       "node_modules/idb-keyval": {
         "version": "6.3.0",
         "resolved": "https://registry.npmjs.org/idb-keyval/-/idb-keyval-6.3.0.tgz",
         "integrity": "sha512-um+2dgAWmYsu615EXpWVwSmapJhON0G43t3Ka/EVaohzPQXSMqKEqeDK/oIW3Ow+BXaF2PvSc+oBTFp793A5Ow==",
         "license": "Apache-2.0"
       },
   ```

   f) immediately after the lines
   ```text
         "integrity": "sha512-mE00Gnza5EEB3Ds0HfMyllZzbBrmLOX3vfWoj9A9PEnTfratQ/BcaJOuMhnkhjXvb2+FkY3VuHqtAGpTPmglFQ==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
   ```
   insert
   ```text
       "node_modules/is-url": {
         "version": "1.2.4",
         "resolved": "https://registry.npmjs.org/is-url/-/is-url-1.2.4.tgz",
         "integrity": "sha512-ITvGim8FhRiYe4IQ5uHSkj7pVaPDrCTkNd3yq3cV7iZAcJdHTUMPMEHcqSOy9xZ9qFenQCvi+2wjH9a1nXqHww==",
         "license": "MIT"
       },
   ```

   g) immediately after the lines
   ```text
           "semver": "^6.3.1"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
   ```
   insert
   ```text
       "node_modules/node-fetch": {
         "version": "2.7.0",
         "resolved": "https://registry.npmjs.org/node-fetch/-/node-fetch-2.7.0.tgz",
         "integrity": "sha512-c4FRfUm/dbcWZ7U+1Wq0AwCyFL+3nt2bEw05wfxSz+DWpWsitgmSgYmy2dQdWyKC1694ELPqMs/YzUSNozLt8A==",
         "license": "MIT",
         "dependencies": {
           "whatwg-url": "^5.0.0"
         },
         "engines": {
           "node": "4.x || >=6.0.0"
         },
         "peerDependencies": {
           "encoding": "^0.1.0"
         },
         "peerDependenciesMeta": {
           "encoding": {
             "optional": true
           }
         }
       },
   ```

   h) immediately after the lines
   ```text
           "wsl-utils": "^1.0.0"
         },
         "engines": {
           "node": ">=20"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
   ```
   insert
   ```text
       "node_modules/opencollective-postinstall": {
         "version": "2.0.3",
         "resolved": "https://registry.npmjs.org/opencollective-postinstall/-/opencollective-postinstall-2.0.3.tgz",
         "integrity": "sha512-8AV/sCtuzUeTo8gQK5qDZzARrulB3egtLzFgteqB2tcT4Mw7B8Kt7JcDHmltjz6FOAHsvTevk70gZEbhM4ZS9Q==",
         "license": "MIT",
         "bin": {
           "opencollective-postinstall": "index.js"
         }
       },
   ```

   i) immediately after the lines
   ```text
           "which-builtin-type": "^1.2.1"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
   ```
   insert
   ```text
       "node_modules/regenerator-runtime": {
         "version": "0.13.11",
         "resolved": "https://registry.npmjs.org/regenerator-runtime/-/regenerator-runtime-0.13.11.tgz",
         "integrity": "sha512-kY1AZVr2Ra+t+piVaJ4gxaFaReZVH40AKNo7UCX6W+dEwBo/2oZJzqfuN1qLq1oL45o56cPaTXELwrTh8Fpggg==",
         "license": "MIT"
       },
   ```

   j) immediately after the lines
   ```text
           "url": "https://opencollective.com/webpack"
         }
       },
   ```
   insert
   ```text
       "node_modules/tesseract.js": {
         "version": "7.0.0",
         "resolved": "https://registry.npmjs.org/tesseract.js/-/tesseract.js-7.0.0.tgz",
         "integrity": "sha512-exPBkd+z+wM1BuMkx/Bjv43OeLBxhL5kKWsz/9JY+DXcXdiBjiAch0V49QR3oAJqCaL5qURE0vx9Eo+G5YE7mA==",
         "hasInstallScript": true,
         "license": "Apache-2.0",
         "dependencies": {
           "bmp-js": "^0.1.0",
           "idb-keyval": "^6.2.0",
           "is-url": "^1.2.4",
           "node-fetch": "^2.6.9",
           "opencollective-postinstall": "^2.0.3",
           "regenerator-runtime": "^0.13.3",
           "tesseract.js-core": "^7.0.0",
           "wasm-feature-detect": "^1.8.0",
           "zlibjs": "^0.3.1"
         }
       },
       "node_modules/tesseract.js-core": {
         "version": "7.0.0",
         "resolved": "https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-7.0.0.tgz",
         "integrity": "sha512-WnNH518NzmbSq9zgTPeoF8c+xmilS8rFIl1YKbk/ptuuc7p6cLNELNuPAzcmsYw450ca6bLa8j3t0VAtq435Vw==",
         "license": "Apache-2.0"
       },
   ```

   k) immediately after the lines
   ```text
           "node": ">=8.0"
         }
       },
   ```
   insert
   ```text
       "node_modules/tr46": {
         "version": "0.0.3",
         "resolved": "https://registry.npmjs.org/tr46/-/tr46-0.0.3.tgz",
         "integrity": "sha512-N3WMsuqV66lT30CrXNbEjx4GEwlow3v6rr4mCcv6prnfwhS01rkgyFdjPNBYd9br7LpXV1+Emh01fHnq2Gdgrw==",
         "license": "MIT"
       },
   ```

   l) immediately after the lines
   ```text
         "license": "ISC",
         "engines": {
           "node": "20 || >=22"
         }
       },
   ```
   insert
   ```text
       "node_modules/wasm-feature-detect": {
         "version": "1.10.1",
         "resolved": "https://registry.npmjs.org/wasm-feature-detect/-/wasm-feature-detect-1.10.1.tgz",
         "integrity": "sha512-+wz9+WpMKgQ7H1tm41nJbFwAvwX4DqY0jNY8Blw5Qe6hHg1yhCJ+AqU0R4lgX7p3pyo8irYIl1+mMNoBwSj2Zg==",
         "license": "Apache-2.0"
       },
       "node_modules/webidl-conversions": {
         "version": "3.0.1",
         "resolved": "https://registry.npmjs.org/webidl-conversions/-/webidl-conversions-3.0.1.tgz",
         "integrity": "sha512-2JAn3z8AR6rjK8Sm8orRC0h/bcl/DqL7tRPdGZ4I1CjdF+EaMLmYxBHyXuKL849eucPFhvBoxMsflfOb8kxaeQ==",
         "license": "BSD-2-Clause"
       },
       "node_modules/whatwg-url": {
         "version": "5.0.0",
         "resolved": "https://registry.npmjs.org/whatwg-url/-/whatwg-url-5.0.0.tgz",
         "integrity": "sha512-saE57nupxk6v3HY35+jzBwYa0rKSy0XR8JSxZPwgLr7ys0IBzhGviA1/TUGJLmSVqs8pb9AnvICXEuOHLprYTw==",
         "license": "MIT",
         "dependencies": {
           "tr46": "~0.0.3",
           "webidl-conversions": "^3.0.0"
         }
       },
   ```

   m) immediately after the lines
   ```text
         "integrity": "sha512-xYqdZFUK/VYazNl/oCDYN+3WloWQwMfZxBoiNt6qNyk+xfOdi598muWE42rNZFp1kNOiqW936q5RhUdnpqElSg==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
   ```
   insert
   ```text
       "node_modules/zlibjs": {
         "version": "0.3.1",
         "resolved": "https://registry.npmjs.org/zlibjs/-/zlibjs-0.3.1.tgz",
         "integrity": "sha512-+J9RrgTKOmlxFSDHo0pI1xM6BLVUv+o0ZT9ANtCxGkjIVCCUdx9alUF8Gm+dGLKbkkkidWIHFDZHDMpfITt4+w==",
         "license": "MIT",
         "engines": {
           "node": "*"
         }
       },
   ```

   The resulting file's Git blob is c68f197145a6a1933359ba994c6401c0efea3301.

13. Check whether `apps/web/package.json` contains `"@tesseract.js-data/eng": "1.0.0",`; if so record Already Applied when its Git blob is 71210d9c81ab8539ecfe09beb8e0890288710cf9, and otherwise stop and report. Otherwise make exactly these 2 edits (the web manifest with the three pinned reader packages), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "@supabase/supabase-js": "2.119.0",
   ```
   insert
   ```text
       "@tesseract.js-data/eng": "1.0.0",
   ```

   b) immediately after the line
   ```text
       "shadcn": "4.23.1",
   ```
   insert
   ```text
       "tesseract.js": "7.0.0",
       "tesseract.js-core": "7.0.0",
   ```

   The resulting file's Git blob is 71210d9c81ab8539ecfe09beb8e0890288710cf9.

14. Check whether `apps/web/playwright.config.ts` contains `// Two on that host since the suite passed 300 tests: with three it held all eight cores at 95 to 100 % for the whole`; if so record Already Applied when its Git blob is c8ee967a62426d67c420d27a21d41d464c9cc413, and otherwise stop and report. Otherwise make exactly this one edit (the browser test settings with two local workers and three hosted ones), each matched once, and change nothing else:

   a) replace the line
   ```text
     workers: 3,
   ```
   with
   ```text
     // Two on that host since the suite passed 300 tests: with three it held all eight cores at 95 to 100 % for the whole
     // half hour, and the stack's machine stood still for 22 s. The hosted runner has only this job to do and keeps three.
     workers: process.env.CI ? 3 : 2,
   ```

   The resulting file's Git blob is c8ee967a62426d67c420d27a21d41d464c9cc413.

15. Check whether `apps/web/scripts/local-fixture.mjs` contains `export const CONTROLLERS = {`; if so record Already Applied when its Git blob is 88b212923fc453a42110fa2e6bd1948f4c63e26e, and otherwise stop and report. Otherwise make exactly these 5 edits (the local test accounts with the two access controllers), each matched once, and change nothing else:

   a) replace the line
   ```text
    * Per world: the tenant id prefix, one staff id prefix per group (ROLES, WRITERS, SOLO, STEWARDS, ADMINS, VIEWPOINTS), and
   ```
   with
   ```text
    * Per world: the tenant id prefix, one staff id prefix per group (the order of GROUPS), and
   ```

   b) replace the lines
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb"], domain: () => "e2e.test" },
   ```
   with
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef"], domain: () => "e2e.test" },
   ```

   c) immediately after the lines
   ```text
     reporter: { tenant: "c", role: "ceo", name: "Sherine Fawzy" },
   };

   ```
   insert
   ```text
   /** Two more CEOs, for the control spec (F4): controller, the features and who may use them; curator, the lists and the activity log. */
   export const CONTROLLERS = {
     controller: { tenant: "c", role: "ceo", name: "Laila Hassan" },
     curator: { tenant: "c", role: "ceo", name: "Samia Refaat" },
   };

   ```

   d) replace the line
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, VIEWPOINTS];
   ```
   with
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, VIEWPOINTS];
   ```

   e) replace the line
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```
   with
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```

   The resulting file's Git blob is 88b212923fc453a42110fa2e6bd1948f4c63e26e.

16. Check whether `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 08a52d5e3e7f5e0c64ca09daec5f9c38dfb9cca7, and otherwise stop and report. Otherwise make exactly these 2 edits (the branches screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 08a52d5e3e7f5e0c64ca09daec5f9c38dfb9cca7.

17. Check whether `apps/web/src/app/[locale]/app/admin/branches/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 5258f7591acad1da6c4ace6449ac18abc0677832, and otherwise stop and report. Otherwise make exactly these 2 edits (the branches screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 5258f7591acad1da6c4ace6449ac18abc0677832.

18. Check whether `apps/web/src/app/[locale]/app/admin/roles/page.tsx` contains `<span key={p.key} data-permission={p.key} className="rounded border bg-muted/40 px-1.5 py-0.5">`; if so record Already Applied when its Git blob is 06dc468ccd554042ab091472b2fd8324dd512888, and otherwise stop and report. Otherwise make exactly this one edit (the roles screen), each matched once, and change nothing else:

   a) replace the lines
   ```text
                                 <code key={p.key} dir="ltr" className="rounded border bg-muted/40 px-1.5 py-0.5">
                                   {p.key}
                                 </code>
   ```
   with
   ```text
                                 <span key={p.key} data-permission={p.key} className="rounded border bg-muted/40 px-1.5 py-0.5">
                                   {codeLabel(m, "Permissions", p.key)}
                                 </span>
   ```

   The resulting file's Git blob is 06dc468ccd554042ab091472b2fd8324dd512888.

19. Check whether `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` contains `export default function MemberPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users/[id]">) {`; if so record Already Applied when its Git blob is 65439acbccfa12ad596b3c8dca7acddd62b9c043, and otherwise stop and report. Otherwise make exactly these 16 edits (the team screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { UserCog } from "lucide-react";
   ```
   insert
   ```text
   import Form from "next/form";
   ```

   b) replace the line
   ```text
   import { AccountSecurityForm, EndForm, MemberEditForm, PermissionsForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
   ```
   with
   ```text
   import { AccountSecurityForm, EndForm, MemberEditForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
   ```

   c) immediately after the line
   ```text
   import { Busy } from "@/components/crm/busy";
   ```
   insert
   ```text
   import { PermissionsForm } from "@/components/crm/feature-forms";
   ```

   d) replace the lines
   ```text
   import { getStaffDetail } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { Button } from "@/components/ui/button";
   import { Label } from "@/components/ui/label";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { getPathname, Link } from "@/i18n/navigation";
   import { getLabels } from "@/lib/company-names";
   import { getStaffDetail, getUsableKeys, listStaff } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```

   e) replace the line
   ```text
    * holders of MANAGE_USERS, and for holders of MANAGE_PERMISSIONS the permissions the database computes for them.
   ```
   with
   ```text
    * holders of MANAGE_USERS, and for holders of MANAGE_PERMISSIONS the permissions the database computes for them, which
    * `copyFrom` marks as a colleague has them, for review: only Save changes anything.
   ```

   f) replace the line
   ```text
   export default function MemberPage({ params }: PageProps<"/[locale]/app/admin/users/[id]">) {
   ```
   with
   ```text
   export default function MemberPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users/[id]">) {
   ```

   g) replace the line
   ```text
           <Member params={params} />
   ```
   with
   ```text
           <Member params={params} searchParams={searchParams} />
   ```

   h) replace the line
   ```text
   async function Member({ params }: { params: Promise<{ locale: string; id: string }> }) {
   ```
   with
   ```text
   type MemberProps = { params: Promise<{ locale: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

   async function Member({ params, searchParams }: MemberProps) {
   ```

   i) replace the line
   ```text
     const [data, a, s, crm, m, format] = await Promise.all([
   ```
   with
   ```text
     const [query, data, keys, a, s, crm, format] = await Promise.all([
       searchParams,
   ```

   j) immediately after the line
   ```text
       getStaffDetail(id),
   ```
   insert
   ```text
       getPermissionKeys(),
   ```

   k) replace the lines
   ```text
       getTranslations({ locale, namespace: "Crm" }),
       getTranslations({ locale }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   l) replace the line
   ```text
     const { user, grants, placements, options, permissions, isSelf, mayManageMember } = data;
   ```
   with
   ```text
     const { user, grants, placements, options, permissions, featureGroups, isSelf, mayManageMember } = data;
     const colleagues = permissions?.some((p) => p.mayChange) ? (await listStaff()).filter((m) => m.isActive && m.id !== user.id) : [];
     const source = colleagues.find((m) => m.id === query.copyFrom);
     const copied = source ? { name: source.fullName, keys: await getUsableKeys(source.id) } : undefined;
   ```

   m) replace the lines
   ```text
       g.scope === "tenant" ? a("scopeTenant") : g.scope === "branch" ? a("scopeBranchNamed", { name: g.place ?? "—" }) : g.scope === "department" ? a("scopeDepartmentNamed", { name: g.place ?? "—" }) : a("scopePlatform");
     const groups = permissions ? [...new Set(permissions.map((p) => p.group))] : [];
   ```
   with
   ```text
       g.scope === "tenant" ? a("scopeTenant") : g.scope === "branch" ? a("scopeBranchNamed", { name: g.place ?? "—" }) : g.scope === "department" ? a("scopeDepartmentNamed", { name: g.place ?? "—" }) : a("scopePlatform");
   ```

   n) immediately after the lines
   ```text
             ]}
           />
   ```
   insert
   ```text
           {keys.has("VIEW_AUDIT_LOG") ? (
             <Button asChild variant="outline" className="self-start">
               <Link href={{ pathname: "/app/admin/activity", query: { person: user.id } }}>{a("memberActivity")}</Link>
             </Button>
           ) : null}
   ```

   o) replace the lines
   ```text
             {permissions.some((p) => p.mayChange) ? (
               <PermissionsForm
                 key={permissions.map((p) => (p.effective ? "1" : "0")).join("")}
                 userId={user.id}
                 permissions={permissions}
                 groups={groups.map((g) => ({ code: g, label: g === "" ? a("otherGroup") : (codeLabel(m, "Modules", g) ?? g) }))}
               />
             ) : (
               <>
                 <p className="text-sm text-muted-foreground">{a("permissionsIntro")}</p>
                 <div data-testid="member-permissions" className="grid gap-3 md:grid-cols-2">
                   {groups.map((group) => (
                     <Surface key={group} className="p-4">
                       <h3 className="mb-2 text-sm font-semibold">{group === "" ? a("otherGroup") : codeLabel(m, "Modules", group)}</h3>
                       <ul className="flex flex-col gap-1.5 text-xs">
                         {permissions
                           .filter((p) => p.group === group)
                           .map((p) => (
                             <li key={p.key} data-permission={p.key} data-effective={p.effective} className="flex flex-wrap items-center justify-between gap-2">
                               <code dir="ltr" className={p.effective ? "font-medium" : "text-muted-foreground line-through"}>
                                 {p.key}
                               </code>
                               <span className="text-muted-foreground">
                                 {p.deny ? a("denied") : !p.planAllows ? a("notInPlan") : p.grant ? a("granted") : p.fromRole ? a("fromRole") : a("notAllowed")}
                               </span>
                             </li>
                           ))}
                       </ul>
                     </Surface>
                   ))}
   ```
   with
   ```text
             {colleagues.length > 0 ? (
               <Form
                 action={getPathname({ href: `/app/admin/users/${user.id}`, locale })}
                 scroll={false}
                 aria-label={a("copyAccess")}
                 className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
               >
                 <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                   <Label htmlFor="copyFrom">{a("copyAccess")}</Label>
                   <NativeSelect key={source?.id} id="copyFrom" name="copyFrom" required defaultValue={source?.id ?? ""} className="w-full">
                     <NativeSelectOption value="" disabled>
                       {crm("write.choose")}
                     </NativeSelectOption>
                     {colleagues.map((m) => (
                       <NativeSelectOption key={m.id} value={m.id}>
                         {m.fullName}
                       </NativeSelectOption>
                     ))}
                   </NativeSelect>
   ```

   p) replace the lines
   ```text
               </>
             )}
   ```
   with
   ```text
                 <Button type="submit" variant="outline">
                   {a("markAccess")}
                 </Button>
               </Form>
             ) : null}
             <PermissionsForm key={source?.id} userId={user.id} permissions={permissions} groups={featureGroups} copied={copied} />
   ```

   The resulting file's Git blob is 65439acbccfa12ad596b3c8dca7acddd62b9c043.

20. Check whether `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e5557d31f9b7196844e6ba634ac30172d3cfd4c0, and otherwise stop and report. Otherwise make exactly these 2 edits (the team screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is e5557d31f9b7196844e6ba634ac30172d3cfd4c0.

21. Check whether `apps/web/src/app/[locale]/app/admin/users/page.tsx` contains `export default function UsersPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users">) {`; if so record Already Applied when its Git blob is 04fc3cffad56e80b402414ef3a5dd3c2eeb1d1ef, and otherwise stop and report. Otherwise make exactly these 12 edits (the team screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Suspense, use } from "react";
   ```
   with
   ```text
   import { Suspense } from "react";
   ```

   b) immediately after the line
   ```text
   import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
   ```
   insert
   ```text
   import { FilterLinks } from "@/components/crm/filter-links";
   import { SearchForm } from "@/components/crm/search-form";
   ```

   c) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { filterStaff, STAFF_STATUSES, staffChoices, staffFilter } from "@/lib/staff";

   const PATH = "/app/admin/users";
   ```

   d) replace the lines
   ```text
   export default function UsersPage({ params }: PageProps<"/[locale]/app/admin/users">) {
     const { locale } = use(params);
     setRequestLocale(locale);
   ```
   with
   ```text
   export default function UsersPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users">) {
   ```

   e) replace the line
   ```text
           <Users locale={locale} />
   ```
   with
   ```text
           <Users params={params} searchParams={searchParams} />
   ```

   f) replace the line
   ```text
   async function Users({ locale }: { locale: string }) {
   ```
   with
   ```text
   async function Users({ params, searchParams }: Pick<PageProps<"/[locale]/app/admin/users">, "params" | "searchParams">) {
     const { locale } = await params;
     setRequestLocale(locale);
   ```

   g) replace the line
   ```text
     const [rows, options, a, s] = await Promise.all([
   ```
   with
   ```text
     const [query, team, options, a, s, crm] = await Promise.all([
       searchParams,
   ```

   h) immediately after the line
   ```text
       getTranslations({ locale, namespace: "Settings" }),
   ```
   insert
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```

   i) immediately after the line
   ```text
     ]);
   ```
   insert
   ```text
     const filter = staffFilter(query);
     const rows = filterStaff(team, filter);
     const { roles, branches } = staffChoices(team);
     const chosen = { q: filter.q || undefined, status: filter.status ?? undefined, role: filter.role ?? undefined, branch: filter.branch ?? undefined };
     /** One filter's links: "all" first, then its choices, each keeping what the other filters say. */
     const choices = (name: "status" | "role" | "branch", all: string, options: { key: string; label: string }[]) =>
       [{ key: "", label: all }, ...options].map((o) => ({ ...o, query: { ...chosen, [name]: o.key || undefined }, current: (chosen[name] ?? "") === o.key }));
   ```

   j) immediately after the line
   ```text
         />
   ```
   insert
   ```text
         <SearchForm
           locale={locale}
           pathname={PATH}
           q={filter.q}
           keep={{ ...chosen, q: undefined }}
           label={a("searchMembers")}
           placeholder={a("searchMembers")}
           submit={a("find")}
           clear={crm("clear")}
         />
         <div className="flex flex-col gap-2">
           <FilterLinks label={crm("status")} pathname={PATH} look="segmented" options={choices("status", a("everyone"), STAFF_STATUSES.map((key) => ({ key, label: a(key) })))} />
           <FilterLinks label={a("role")} pathname={PATH} look="chips" options={choices("role", a("anyRole"), roles.map((key) => ({ key, label: codeLabel(s, "role", key) ?? key })))} />
           {branches.length > 1 ? (
             <FilterLinks label={a("branch")} pathname={PATH} look="chips" options={choices("branch", a("anyBranch"), branches.map(({ id, name }) => ({ key: id, label: name })))} />
           ) : null}
         </div>
   ```

   k) replace the line
   ```text
           <Empty icon={UserCog}>{a("noMembers")}</Empty>
   ```
   with
   ```text
           <Empty icon={UserCog}>{a(team.length === 0 ? "noMembers" : "noMemberMatches")}</Empty>
   ```

   l) replace the line
   ```text
                           {row.branch ? <bdi>{row.branch}</bdi> : a("noBranch")}
   ```
   with
   ```text
                           {row.branch ? <bdi>{row.branch.name}</bdi> : a("noBranch")}
   ```

   The resulting file's Git blob is 04fc3cffad56e80b402414ef3a5dd3c2eeb1d1ef.

22. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `import { CreditWarning } from "@/components/crm/credit-warning";`; if so record Already Applied when its Git blob is b293349857e2b7a08ddbaf92c0ba9f77f9de452b, and otherwise stop and report. Otherwise make exactly these 5 edits (the bookings screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Badge } from "@/components/ui/badge";
   ```
   insert
   ```text
   import { CreditWarning } from "@/components/crm/credit-warning";
   ```

   b) immediately after the line
   ```text
   } from "@/lib/crm";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   import { priceSeen } from "@/lib/crm-forms";
   ```

   c) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   d) immediately after the line
   ```text
         </PageHeader>
   ```
   insert
   ```text
         {open && booking.customer ? <CreditWarning customerId={booking.customer.id} locale={locale} /> : null}
   ```

   e) immediately after the line
   ```text
                                     approvalId={pendingApproval.id}
   ```
   insert
   ```text
                                     seen={priceSeen(item)}
   ```

   The resulting file's Git blob is b293349857e2b7a08ddbaf92c0ba9f77f9de452b.

23. Check whether `apps/web/src/app/[locale]/app/bookings/board/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 5d91c10af5e92bca0ba8d1a9bf6ef9bc7dc8ee4c, and otherwise stop and report. Otherwise make exactly these 2 edits (the bookings board screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 5d91c10af5e92bca0ba8d1a9bf6ef9bc7dc8ee4c.

24. Check whether `apps/web/src/app/[locale]/app/bookings/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 8920d68445ed47f0ea55897d46fd8d3cd609737d, and otherwise stop and report. Otherwise make exactly these 2 edits (the bookings screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { BookingForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, b, crm] = await Promise.all([getBookingOptions(locale), getTranslations({ locale, namespace: "Bookings" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, b, crm] = await Promise.all([getBookingOptions(locale), getTranslations({ locale, namespace: "Bookings" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 8920d68445ed47f0ea55897d46fd8d3cd609737d.

25. Check whether `apps/web/src/app/[locale]/app/bookings/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 0fa51357dd0d838355dafde9090088fbd3499adc, and otherwise stop and report. Otherwise make exactly these 2 edits (the bookings screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 0fa51357dd0d838355dafde9090088fbd3499adc.

26. Check whether `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 4f0e35df0bbdb4efbfbe620d66ae9881dc9a8eef, and otherwise stop and report. Otherwise make exactly these 2 edits (the complaints screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 4f0e35df0bbdb4efbfbe620d66ae9881dc9a8eef.

27. Check whether `apps/web/src/app/[locale]/app/complaints/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 2f22faf58b78b865ec4be099e5a1a69291be3d43, and otherwise stop and report. Otherwise make exactly these 2 edits (the complaints screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Complaints" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Complaints" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 2f22faf58b78b865ec4be099e5a1a69291be3d43.

28. Check whether `apps/web/src/app/[locale]/app/complaints/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e28257a492c7cb4e7903671afa2818564600f19e, and otherwise stop and report. Otherwise make exactly these 2 edits (the complaints screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is e28257a492c7cb4e7903671afa2818564600f19e.

29. Check whether `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 014eca4335b991e879472909c235e24cb60ea4d8, and otherwise stop and report. Otherwise make exactly these 2 edits (the conversations screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 014eca4335b991e879472909c235e24cb60ea4d8.

30. Check whether `apps/web/src/app/[locale]/app/conversations/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is fc79dae4814e07e4a49e26e0d3326d8e9bcc7c9e, and otherwise stop and report. Otherwise make exactly these 2 edits (the conversations screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Conversations" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Conversations" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is fc79dae4814e07e4a49e26e0d3326d8e9bcc7c9e.

31. Check whether `apps/web/src/app/[locale]/app/conversations/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 64b3c2bf270a27d6caa0682bb1679333e0f1b3d2, and otherwise stop and report. Otherwise make exactly these 2 edits (the conversations screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 64b3c2bf270a27d6caa0682bb1679333e0f1b3d2.

32. Check whether `apps/web/src/app/[locale]/app/conversion/export/route.ts` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f1305cc04daf363eeaed023194966167dfa22214, and otherwise stop and report. Otherwise make exactly these 2 edits (the CSV export of lead conversion), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { codeLabel } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Conversion" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Conversion" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is f1305cc04daf363eeaed023194966167dfa22214.

33. Check whether `apps/web/src/app/[locale]/app/conversion/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 0443ceecf5545dadffad119172a40c87556f49f5, and otherwise stop and report. Otherwise make exactly these 2 edits (the lead conversion screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 0443ceecf5545dadffad119172a40c87556f49f5.

34. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `import { getFormatter, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 4bf17911a8e20ee2946fb014aa42593115861da0, and otherwise stop and report. Otherwise make exactly these 3 edits (the customers screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, setRequestLocale } from "next-intl/server";
   ```

   b) immediately after the line
   ```text
   import { Link, permanentRedirect } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 4bf17911a8e20ee2946fb014aa42593115861da0.

35. Check whether `apps/web/src/app/[locale]/app/customers/new/page.tsx` contains `import { setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 91dba65c84dc7314a6aebecd29707e45c23b932c, and otherwise stop and report. Otherwise make exactly these 3 edits (the customers screen for a new record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { setRequestLocale } from "next-intl/server";
   ```

   b) immediately after the line
   ```text
   import { CustomerForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
     const [options, keys, t] = await Promise.all([getCustomerFormOptions(), getPermissionKeys(), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, keys, t] = await Promise.all([getCustomerFormOptions(), getPermissionKeys(), getLabels(locale)]);
   ```

   The resulting file's Git blob is 91dba65c84dc7314a6aebecd29707e45c23b932c.

36. Check whether `apps/web/src/app/[locale]/app/customers/page.tsx` contains `import { getFormatter, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is fb461d6527e0707cb9a91096e9224afa1e1b0639, and otherwise stop and report. Otherwise make exactly these 3 edits (the customers screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, setRequestLocale } from "next-intl/server";
   ```

   b) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
     const [{ rows, total }, t, format] = await Promise.all([listCustomers({ q, page, sort, branch }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const [{ rows, total }, t, format] = await Promise.all([listCustomers({ q, page, sort, branch }), getLabels(locale), getFormatter({ locale })]);
   ```

   The resulting file's Git blob is fb461d6527e0707cb9a91096e9224afa1e1b0639.

37. Check whether `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 006ea1872b8a2e6f3ed591d2df4e07849121448d, and otherwise stop and report. Otherwise make exactly these 2 edits (the documents screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Button } from "@/components/ui/button";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 006ea1872b8a2e6f3ed591d2df4e07849121448d.

38. Check whether `apps/web/src/app/[locale]/app/documents/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 4326cc0c530541138b6a37e4a1d91b65a9f1e3ae, and otherwise stop and report. Otherwise make exactly these 2 edits (the documents screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { DocumentForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, d, crm] = await Promise.all([getDocumentOptions(target), getTranslations({ locale, namespace: "Documents" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, d, crm] = await Promise.all([getDocumentOptions(target), getTranslations({ locale, namespace: "Documents" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 4326cc0c530541138b6a37e4a1d91b65a9f1e3ae.

39. Check whether `apps/web/src/app/[locale]/app/documents/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 8352973e794b974f04adfda412026d103560d4c1, and otherwise stop and report. Otherwise make exactly these 2 edits (the documents screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 8352973e794b974f04adfda412026d103560d4c1.

40. Check whether `apps/web/src/app/[locale]/app/export/[list]/route.ts` contains `async function activity(locale: string, query: Asked["query"], label: Asked["label"]): Promise<Sheet | string> {`; if so record Already Applied when its Git blob is a580b759d2c67e70de68f7f88410ba4bed145f16, and otherwise stop and report. Otherwise make exactly these 7 edits (the CSV export of the record lists and the activity log), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getTranslations } from "next-intl/server";
   ```
   insert
   ```text
   import { changeOf, isRecordKind, logFilter, reasonOf } from "@/lib/activity";
   ```

   b) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
   import { listBookings, listCustomers, listInvoices, listLeads, listQuotations, listRefunds, listSupplierPayments } from "@/lib/crm";
   ```
   with
   ```text
   import { getAllActivity, listBookings, listCustomers, listInvoices, listLeads, listQuotations, listRefunds, listSupplierPayments } from "@/lib/crm";
   ```

   d) immediately after the line
   ```text
   import { cairoTime, csvFile, exportCaller, noExport } from "@/lib/csv-export";
   ```
   insert
   ```text
   import { featureLabel } from "@/lib/features";
   import { MOST_ROWS } from "@/lib/rows";
   ```

   e) immediately after the lines
   ```text
       }),
   };

   ```
   insert
   ```text
   /** The activity log with the page's filters: whole, or not at all. */
   async function activity(locale: string, query: Asked["query"], label: Asked["label"]): Promise<Sheet | string> {
     const [log, settings, permissions, crm, found] = await Promise.all([
       getTranslations({ locale, namespace: "Activity" }),
       getTranslations({ locale, namespace: "Settings" }),
       getTranslations({ locale, namespace: "Permissions" }),
       getLabels(locale),
       getAllActivity(logFilter(query)),
     ]);
     if (!found) return log("tooMany", { count: MOST_ROWS });
     const rows = found.rows.map((r) => ({ ...r, change: changeOf(r, { crm, log, settings }), name: found.records.get(r.entity_id ?? "")?.name }));
     return sheet(rows, {
       when: (r) => cairoTime(r.created_at),
       person: (r) => r.actor_name ?? crm("system"),
       event: (r) => label("event", r.event_type_code),
       record: (r) => log(isRecordKind(r.entity_type) ? `kind.${r.entity_type}` : "otherRecord"),
       name: (r) => (r.name && r.entity_type === "tenant_feature" ? featureLabel(permissions, r.name) : r.name),
       from: (r) => r.change.from,
       to: (r) => r.change.to,
       reason: (r) => reasonOf(r, crm),
     });
   }

   ```

   f) replace the lines
   ```text
     const { locale, query } = await exportCaller(request, raw);
     const [t, crm, branch] = await Promise.all([getTranslations({ locale, namespace: "Export" }), getTranslations({ locale, namespace: "Crm" }), getBranchView()]);
   ```
   with
   ```text
     const { locale, query, keys } = await exportCaller(request, raw);
     const [t, crm, branch] = await Promise.all([getTranslations({ locale, namespace: "Export" }), getLabels(locale), getBranchView()]);
     const label = (group: string, code: string | null) => (code && crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
     const file = ({ heads, rows }: Sheet) => csvFile(list, heads.map((head) => t(`column.${head}`)), rows);
     if (list === "activity") {
       if (!keys.has("VIEW_AUDIT_LOG")) return noExport((await getTranslations({ locale, namespace: "Activity" }))("noAccess"));
       const found = await activity(locale, query, label);
       return typeof found === "string" ? noExport(found, 422) : file(found);
     }
   ```

   g) replace the lines
   ```text
     const label = (group: string, code: string | null) => (code && crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
     const { heads, rows } = await read({ query, q: searchTerm(query.q), branch: branch?.id, locale, label });
     return csvFile(list, heads.map((head) => t(`column.${head}`)), rows);
   ```
   with
   ```text
     return file(await read({ query, q: searchTerm(query.q), branch: branch?.id, locale, label }));
   ```

   The resulting file's Git blob is a580b759d2c67e70de68f7f88410ba4bed145f16.

41. Check whether `apps/web/src/app/[locale]/app/import/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f4fc7b27e0c04610b927bef2fa40216ee31a5794, and otherwise stop and report. Otherwise make exactly these 2 edits (the import screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is f4fc7b27e0c04610b927bef2fa40216ee31a5794.

42. Check whether `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 4c5870a9c16129156b8b6f19547e79fb1783ad6d, and otherwise stop and report. Otherwise make exactly these 2 edits (the invoices screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 4c5870a9c16129156b8b6f19547e79fb1783ad6d.

43. Check whether `apps/web/src/app/[locale]/app/invoices/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 56b61e4fca6332341e729d439ba169ac90fc184b, and otherwise stop and report. Otherwise make exactly these 2 edits (the invoices screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { InvoiceForm } from "@/components/crm/finance-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Invoices" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Invoices" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 56b61e4fca6332341e729d439ba169ac90fc184b.

44. Check whether `apps/web/src/app/[locale]/app/invoices/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is ddd0b6ac1892dd8a92392f3a184692747dbb9413, and otherwise stop and report. Otherwise make exactly these 2 edits (the invoices screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is ddd0b6ac1892dd8a92392f3a184692747dbb9413.

45. Check whether `apps/web/src/app/[locale]/app/layout.tsx` contains `import { CompanyNamesProvider } from "@/components/crm/labels";`; if so record Already Applied when its Git blob is d9ef57587261a4723e3d2697f0c17525c3985b23, and otherwise stop and report. Otherwise make exactly these 4 edits (the application layout with the company names of lists and groups), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { ThemeToggle } from "@/components/app/theme-toggle";
   ```
   insert
   ```text
   import { CompanyNamesProvider } from "@/components/crm/labels";
   ```

   b) immediately after the line
   ```text
   import { getBranchChoices, getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getCompanyNames } from "@/lib/company-names";
   ```

   c) immediately after the line
   ```text
     const shell = useTranslations("Shell");
   ```
   insert
   ```text
     // Not awaited: the forms that show a list's names wait for it, inside their own Suspense, never the shell.
     const names = getCompanyNames();
   ```

   d) replace the line
   ```text
             {children}
   ```
   with
   ```text
             <CompanyNamesProvider names={names}>{children}</CompanyNamesProvider>
   ```

   The resulting file's Git blob is d9ef57587261a4723e3d2697f0c17525c3985b23.

46. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 7b3efd998421aae00a2f25163d91a31933caba11, and otherwise stop and report. Otherwise make exactly these 2 edits (the leads screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 7b3efd998421aae00a2f25163d91a31933caba11.

47. Check whether `apps/web/src/app/[locale]/app/leads/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f506baf3d794de4e8f2a63ae13b1f9c35e04f20e, and otherwise stop and report. Otherwise make exactly these 2 edits (the leads screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is f506baf3d794de4e8f2a63ae13b1f9c35e04f20e.

48. Check whether `apps/web/src/app/[locale]/app/leads/page.tsx` contains `import { getFormatter, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 4f34703e5d999045a28d127099bc515f1f46604e, and otherwise stop and report. Otherwise make exactly these 6 edits (the leads screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, setRequestLocale } from "next-intl/server";
   ```

   b) replace the line
   ```text
   import { DistributeForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { BulkAssignForm, DistributeForm } from "@/components/crm/write-forms";
   ```

   c) replace the lines
   ```text
   import { listLeads } from "@/lib/crm";
   import { CLOSED_STATUSES, OPEN_STATUSES, pageNumber, PRIORITIES, priorityFilter, searchTerm, sortOf, sortQuery, statusView } from "@/lib/crm-params";
   ```
   with
   ```text
   import { getLabels } from "@/lib/company-names";
   import { getLeadAssignees, listLeads } from "@/lib/crm";
   import { CLOSED_STATUSES, isFinished, OPEN_STATUSES, pageNumber, PRIORITIES, priorityFilter, searchTerm, sortOf, sortQuery, statusView } from "@/lib/crm-params";
   ```

   d) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   e) immediately after the line
   ```text
     const waiting = keys.has("ASSIGN_LEAD") ? rows.filter((r) => r.lead_status_code === "new" && !r.assigned_user_id).map((r) => ({ id: r.id, title: r.title })) : [];
   ```
   insert
   ```text
     // The bulk form (28) offers what the lead's own page would: a new lead to assign, or one still open to hand on.
     const mayAssign = keys.has("ASSIGN_LEAD");
     const mayReassign = keys.has("REASSIGN_LEAD");
     const movable = rows.filter((r) => (r.assigned_user_id ? mayReassign && !isFinished(r.lead_status_code) : mayAssign && r.lead_status_code === "new"));
     const assignees = mayAssign || mayReassign ? await getLeadAssignees() : [];
   ```

   f) immediately after the line
   ```text
         {waiting.length ? <DistributeForm key={waiting.map((w) => w.id).join()} leads={waiting} /> : null}
   ```
   insert
   ```text
         {mayAssign || mayReassign ? <BulkAssignForm leads={movable.map((r) => ({ id: r.id, title: r.title, handler: r.assigned_user_id }))} assignees={assignees} /> : null}
   ```

   The resulting file's Git blob is 4f34703e5d999045a28d127099bc515f1f46604e.

49. Check whether `apps/web/src/app/[locale]/app/my-sales/export/route.ts` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 767f8eaadf1991088758ac9e33e7030b22774c8e, and otherwise stop and report. Otherwise make exactly these 2 edits (the CSV export of My sales), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getTranslations } from "next-intl/server";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 767f8eaadf1991088758ac9e33e7030b22774c8e.

50. Check whether `apps/web/src/app/[locale]/app/my-sales/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 8f61e6caf0dc4bbf51f8d5551155fea20aa4c742, and otherwise stop and report. Otherwise make exactly these 2 edits (the My sales screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 8f61e6caf0dc4bbf51f8d5551155fea20aa4c742.

51. Check whether `apps/web/src/app/[locale]/app/notifications/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 90f598b949833b6e4a8ba1e587a30bedf3743afc, and otherwise stop and report. Otherwise make exactly these 2 edits (the notifications screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 90f598b949833b6e4a8ba1e587a30bedf3743afc.

52. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is c3dabc446cb29a732a67326cccfc34a7b03b1d9e, and otherwise stop and report. Otherwise make exactly these 2 edits (the workspace), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is c3dabc446cb29a732a67326cccfc34a7b03b1d9e.

53. Check whether `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` contains `import { CreditWarning } from "@/components/crm/credit-warning";`; if so record Already Applied when its Git blob is fb89fe5bf33de68aab14f2cacc6ea273d5cf4007, and otherwise stop and report. Otherwise make exactly these 4 edits (the quotations screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Busy } from "@/components/crm/busy";
   ```
   insert
   ```text
   import { CreditWarning } from "@/components/crm/credit-warning";
   ```

   b) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   d) immediately after the line
   ```text
         </PageHeader>
   ```
   insert
   ```text
         {quotation.customer && ["draft", "sent"].includes(quotation.quotation_status_code) ? <CreditWarning customerId={quotation.customer.id} locale={locale} /> : null}
   ```

   The resulting file's Git blob is fb89fe5bf33de68aab14f2cacc6ea273d5cf4007.

54. Check whether `apps/web/src/app/[locale]/app/quotations/board/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e24516c10e2e3ad1994f81f295d98671e98c2c27, and otherwise stop and report. Otherwise make exactly these 2 edits (the quotations board screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is e24516c10e2e3ad1994f81f295d98671e98c2c27.

55. Check whether `apps/web/src/app/[locale]/app/quotations/new/page.tsx` contains `import { CreditWarning } from "@/components/crm/credit-warning";`; if so record Already Applied when its Git blob is bc8e2212793e264ff43d4b4a9d15b7fb000d1657, and otherwise stop and report. Otherwise make exactly these 4 edits (the quotations screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Busy } from "@/components/crm/busy";
   ```
   insert
   ```text
   import { CreditWarning } from "@/components/crm/credit-warning";
   ```

   b) immediately after the line
   ```text
   import { QuotationForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
     const [options, q, crm] = await Promise.all([getQuotationOptions(), getTranslations({ locale, namespace: "Quotations" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, q, crm] = await Promise.all([getQuotationOptions(), getTranslations({ locale, namespace: "Quotations" }), getLabels(locale)]);
   ```

   d) immediately after the lines
   ```text
       const since = new Date().toISOString();
       return (
         <>
           {header}
   ```
   insert
   ```text
           {parties ? <CreditWarning customerId={customerId} locale={locale} /> : null}
   ```

   The resulting file's Git blob is bc8e2212793e264ff43d4b4a9d15b7fb000d1657.

56. Check whether `apps/web/src/app/[locale]/app/quotations/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is b305e5e91980e59e3b8f3b06816b87856af91b34, and otherwise stop and report. Otherwise make exactly these 2 edits (the quotations screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is b305e5e91980e59e3b8f3b06816b87856af91b34.

57. Check whether `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 5abf8adfdfcd977dbabd5a525af42ededa938c53, and otherwise stop and report. Otherwise make exactly these 2 edits (the receipts screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 5abf8adfdfcd977dbabd5a525af42ededa938c53.

58. Check whether `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is fe25a9a63638a494b7ed50520dbeb858db83ae38, and otherwise stop and report. Otherwise make exactly these 2 edits (the refunds screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is fe25a9a63638a494b7ed50520dbeb858db83ae38.

59. Check whether `apps/web/src/app/[locale]/app/refunds/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 0f52d38e8f98496b89adefd21f0b0a5e40580f06, and otherwise stop and report. Otherwise make exactly these 2 edits (the refunds screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { RefundForm } from "@/components/crm/finance-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Refunds" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Refunds" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 0f52d38e8f98496b89adefd21f0b0a5e40580f06.

60. Check whether `apps/web/src/app/[locale]/app/refunds/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is ef690598698a991760f33fac24bdfc8a336de40f, and otherwise stop and report. Otherwise make exactly these 2 edits (the refunds screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is ef690598698a991760f33fac24bdfc8a336de40f.

61. Check whether `apps/web/src/app/[locale]/app/search/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 1bd8309ae518bf2460804e10d4b37f5dc87c0f17, and otherwise stop and report. Otherwise make exactly these 2 edits (the search screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 1bd8309ae518bf2460804e10d4b37f5dc87c0f17.

62. Check whether `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is fc134877e4c43998db72da90485a73a4e051ad6c, and otherwise stop and report. Otherwise make exactly these 2 edits (the service requests screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is fc134877e4c43998db72da90485a73a4e051ad6c.

63. Check whether `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 430d9e1579c818eba1455a74b9ff6224df655c31, and otherwise stop and report. Otherwise make exactly these 2 edits (the service requests screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "ServiceRequests" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "ServiceRequests" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 430d9e1579c818eba1455a74b9ff6224df655c31.

64. Check whether `apps/web/src/app/[locale]/app/service-requests/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e82c33dd7c2559806027d24aeb5f425e76cd0460, and otherwise stop and report. Otherwise make exactly these 2 edits (the service requests screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is e82c33dd7c2559806027d24aeb5f425e76cd0460.

65. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `export default function SettingsPage({ params }: PageProps<"/[locale]/app/settings">) {`; if so record Already Applied when its Git blob is 9a23f66a0f267a3ac09be13cf1b3b245874e4dc4, and otherwise stop and report. Otherwise make exactly these 19 edits (the account and company settings screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Bell, Building2, Gauge, KeyRound, Languages, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```
   with
   ```text
   import { Bell, Building2, Gauge, KeyRound, Languages, ListChecks, LogOut, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```

   b) immediately after the line
   ```text
   import { type ReactNode, Suspense, use } from "react";
   ```
   insert
   ```text
   import { Disclosure } from "@/components/app/disclosure";
   ```

   c) replace the line
   ```text
   import { CompanyForm, PriceCapEnd, PriceCapForm, RemindersForm } from "@/components/crm/settings-forms";
   ```
   with
   ```text
   import { CompanyForm, MinimumMarkupForm, PriceCapForm, PriceCapList, RemindersForm } from "@/components/crm/settings-forms";
   import { AccessList } from "@/components/crm/feature-forms";
   ```

   d) replace the line
   ```text
   import { getCompanySettings, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   ```
   with
   ```text
   import { getLabels } from "@/lib/company-names";
   import { getCompanySettings, getMyAccess, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   ```

   e) replace the line
   ```text
    * the reminders they want, two-step verification and signing out everywhere. With the settings key, the company's own
   ```
   with
   ```text
    * the reminders they want, what they can use, two-step verification and signing out everywhere. With the settings key, the company's own
   ```

   f) replace the line
   ```text
   export default function SettingsPage({ params, searchParams }: PageProps<"/[locale]/app/settings">) {
   ```
   with
   ```text
   export default function SettingsPage({ params }: PageProps<"/[locale]/app/settings">) {
   ```

   g) replace the line
   ```text
           <Settings locale={locale} searchParams={searchParams} />
   ```
   with
   ```text
           <Settings locale={locale} />
   ```

   h) replace the line
   ```text
   async function Settings({ locale, searchParams }: { locale: string } & Pick<PageProps<"/[locale]/app/settings">, "searchParams">) {
   ```
   with
   ```text
   async function Settings({ locale }: { locale: string }) {
   ```

   i) replace the lines
   ```text
     const [{ saved }, keys, choices, session, staff, memberships, mfa, t, ta] = await Promise.all([
       searchParams,
   ```
   with
   ```text
     const [keys, choices, session, staff, memberships, mfa, t, ta] = await Promise.all([
   ```

   j) replace the lines
   ```text
         <Section id="reminders" icon={Bell} title={t("reminders")} description={t("remindersHint")}>
           {saved === "reminders" ? <Saved text={t("saved")} /> : null}
   ```
   with
   ```text
         <Section id="reminders" icon={Bell} title={t("reminders")} description={t("remindersHint")}>
   ```

   k) replace the lines
   ```text
           <Section id="company" icon={Building2} title={t("companySettings")} description={t("companySettingsHint")}>
             {saved === "company" ? <Saved text={t("saved")} /> : null}
   ```
   with
   ```text
           <Section id="company" icon={Building2} title={t("companySettings")} description={t("companySettingsHint")}>
   ```

   l) replace the lines
   ```text
           <Section id="price-caps" icon={Gauge} title={t("caps")} description={t("capsHint")} className="md:col-span-2">
             {saved === "caps" ? <Saved text={t("saved")} /> : null}
   ```
   with
   ```text
           <Section id="price-caps" icon={Gauge} title={t("caps")} description={t("capsHint")} className="md:col-span-2">
   ```

   m) immediately after the lines
   ```text
             <PriceCaps locale={locale} />
           </Section>
         ) : null}

   ```
   insert
   ```text
         {keys.has("MANAGE_TENANT_SETTINGS") ? (
           <Section id="markup" icon={Percent} title={t("markup")} description={t("markupHint")}>
             <MinimumMarkup />
           </Section>
         ) : null}

         <Section id="access" icon={ListChecks} title={t("access")} description={t("accessHint")} className="md:col-span-2">
           <MyAccess mayReadFeatures={keys.has("MANAGE_PERMISSIONS")} />
         </Section>

   ```

   n) replace the lines
   ```text

   const Saved = ({ text }: { text: string }) => (
     <p role="status" className="mb-4 text-sm font-medium" data-testid="settings-saved">
       {text}
     </p>
   );

   ```
   with
   ```text

   ```

   o) replace the line
   ```text
     const [{ logoPath, licenceNumber, ...values }, images] = await Promise.all([getCompanySettings(), listLogoImages()]);
   ```
   with
   ```text
     const [{ logoPath, licenceNumber, expiryDays, paymentDays, quotationDays }, images] = await Promise.all([getCompanySettings(), listLogoImages()]);
   ```

   p) replace the line
   ```text
     return <CompanyForm values={{ ...values, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
   ```
   with
   ```text
     return <CompanyForm values={{ expiryDays, paymentDays, quotationDays, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
   }

   async function MinimumMarkup() {
     return <MinimumMarkupForm percent={(await getCompanySettings()).minimumMarkup} />;
   }

   /** Everything the reader can and cannot use, and why: the count first, the list on demand. */
   async function MyAccess({ mayReadFeatures }: { mayReadFeatures: boolean }) {
     const [{ permissions, groups }, t] = await Promise.all([getMyAccess(mayReadFeatures), getTranslations("Settings")]);
     return (
       <Disclosure title={t("accessCount", { usable: permissions.filter((p) => p.effective).length, all: permissions.length })}>
         <AccessList permissions={permissions} groups={groups} />
       </Disclosure>
     );
   ```

   q) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   r) replace the lines
   ```text
         {caps.length ? (
           <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
             {caps.map((cap) => {
               const label = [codeLabel(crm, "serviceType", cap.service_type_code), codeLabel(crm, "pilgrimageCategory", cap.program_category_code), cap.season_label].filter(Boolean).join(" · ");
               return (
                 <li key={cap.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
   ```
   with
   ```text
         <PriceCapList
           caps={caps.map((cap) => {
             const label = [codeLabel(crm, "serviceType", cap.service_type_code), codeLabel(crm, "pilgrimageCategory", cap.program_category_code), cap.season_label].filter(Boolean).join(" · ");
             return {
               id: cap.id,
               label,
               content: (
                 <>
   ```

   s) replace the lines
   ```text
                   <PriceCapEnd capId={cap.id} label={label} />
                 </li>
               );
             })}
           </ul>
         ) : (
           <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
         )}
         {options.currency ? <PriceCapForm key={caps.length} categories={options.categories} currency={options.currency} /> : <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>}
   ```
   with
   ```text
                 </>
               ),
             };
           })}
         />
         {options.currency ? <PriceCapForm categories={options.categories} currency={options.currency} /> : <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>}
   ```

   The resulting file's Git blob is 9a23f66a0f267a3ac09be13cf1b3b245874e4dc4.

66. Check whether `apps/web/src/app/[locale]/app/statements/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 8b57a60d6f914fb22066d7b14066ee3608c60673, and otherwise stop and report. Otherwise make exactly these 2 edits (the statements screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const crm = await getTranslations({ locale, namespace: "Crm" });
   ```
   with
   ```text
     const crm = await getLabels(locale);
   ```

   The resulting file's Git blob is 8b57a60d6f914fb22066d7b14066ee3608c60673.

67. Check whether `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e4e88f9fbcef5a8bc39f586262e6407828829232, and otherwise stop and report. Otherwise make exactly these 2 edits (the supplier payments screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { SupplierPaymentForm } from "@/components/crm/finance-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "SupplierPayments" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "SupplierPayments" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is e4e88f9fbcef5a8bc39f586262e6407828829232.

68. Check whether `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 030acd6f5bce57cae30a9cd0743f25e5aeafddf2, and otherwise stop and report. Otherwise make exactly these 2 edits (the supplier payments screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 030acd6f5bce57cae30a9cd0743f25e5aeafddf2.

69. Check whether `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is debf98882d919490703ca56ea0bf0fed144e76c6, and otherwise stop and report. Otherwise make exactly these 2 edits (the suppliers screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Timeline } from "@/components/crm/timeline";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is debf98882d919490703ca56ea0bf0fed144e76c6.

70. Check whether `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 337f99974dd8bff968a482c1831646703dec217f, and otherwise stop and report. Otherwise make exactly these 2 edits (the suppliers screen for a new record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { SupplierForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [options, s, crm] = await Promise.all([getSupplierOptions(), getTranslations({ locale, namespace: "Suppliers" }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [options, s, crm] = await Promise.all([getSupplierOptions(), getTranslations({ locale, namespace: "Suppliers" }), getLabels(locale)]);
   ```

   The resulting file's Git blob is 337f99974dd8bff968a482c1831646703dec217f.

71. Check whether `apps/web/src/app/[locale]/app/suppliers/page.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f7123c71e8e068ea93e7258297dfeb417474fa56, and otherwise stop and report. Otherwise make exactly these 2 edits (the suppliers screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is f7123c71e8e068ea93e7258297dfeb417474fa56.

72. Check whether `apps/web/src/app/[locale]/app/tasks/page.tsx` contains `import { getFormatter, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is e615383cb38a7eaee8253647ee2fa1f52dafa5f2, and otherwise stop and report. Otherwise make exactly these 5 edits (the tasks screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, setRequestLocale } from "next-intl/server";
   ```

   b) replace the line
   ```text
   import { TaskForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { BulkTasksForm, TaskForm } from "@/components/crm/write-forms";
   ```

   c) immediately after the line
   ```text
   import { getBranchView } from "@/lib/branch-view";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   d) replace the line
   ```text
     const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view, branch }), getTaskOptions(), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view, branch }), getTaskOptions(), getLabels(locale), getFormatter({ locale })]);
   ```

   e) immediately after the line
   ```text
         ) : null}
   ```
   insert
   ```text
         {view !== "done" && (options.mayMove || options.mayAssign) ? (
           <BulkTasksForm
             tasks={rows.map((r) => ({ id: r.id, title: r.title, status: r.task_status_code, owner: r.owner_user_id }))}
             mayMove={options.mayMove}
             assignees={options.assignees}
           />
         ) : null}
   ```

   The resulting file's Git blob is e615383cb38a7eaee8253647ee2fa1f52dafa5f2.

73. Check whether `apps/web/src/app/actions/admin.ts` contains `export type FeatureState = { saved: true } | { error: WriteError; partly?: boolean } | undefined;`; if so record Already Applied when its Git blob is aedeae74f7be609756d6d8f3013e036c0536022c, and otherwise stop and report. Otherwise make exactly these 11 edits (the administration write actions), each matched once, and change nothing else:

   a) replace the line
   ```text
   import type { WriteState } from "@/app/actions/crm";
   ```
   with
   ```text
   import { refresh } from "next/cache";
   import type { SavedState, WriteState } from "@/app/actions/crm";
   ```

   b) replace the line
   ```text
   import { findNewBranch, findNewDepartment, findNewMember, findOwnGrant, findOwnPlacement, getPermissionSaveState } from "@/lib/crm";
   ```
   with
   ```text
   import { findNewBranch, findNewDepartment, findNewMember, findOwnGrant, findOwnPlacement } from "@/lib/crm";
   ```

   c) immediately after the line
   ```text
     parseDepartmentForm,
   ```
   insert
   ```text
     parseFeatureChanges,
     parseFeatureGroupForm,
     parseGroupCode,
     parseListValueForm,
     parseMemberFeatureChanges,
   ```

   d) replace the lines
   ```text
     parseRoleAssignForm,
     parsePermissionsForm,
   ```
   with
   ```text
     parseRoleAssignForm,
   ```

   e) replace the lines
   ```text
     parseStructureActiveForm,
     planPermissionChanges,
   ```
   with
   ```text
     parseStructureActiveForm,
   ```

   f) immediately after the line
   ```text
     parseUserForm,
   ```
   insert
   ```text
     type WriteError,
   ```

   g) immediately after the lines
   ```text
     const { error } = await supabase.rpc("revoke_user_role", { p_assignment_id: parsed.value.assignmentId });
     if (error) return { error: writeError(error), values: {} };
     return page(`/app/admin/users/${parsed.value.userId}`, formData);
   }

   ```
   insert
   ```text
   /** What a tick form shows after a save: nothing yet, "Saved.", or a refusal (`partly` when some of it was saved first). */
   export type FeatureState = { saved: true } | { error: WriteError; partly?: boolean } | undefined;

   ```

   h) replace the lines
   ```text
    * One member's permission ticks (SPEC-356 G20), saved through the override RPCs. What may change and the live override
    * ids are re-read here, never taken from the form; the database still checks the key, step-up, the org chart and that the
    * caller holds what it grants. There is no batch RPC, so the writes run in order: each is idempotent and the plan is
    * recomputed from fresh state, so saving again after a partial refusal converges on the ticked state.
   ```
   with
   ```text
    * Runs the calls in order and stops at the first refusal. The page is read again whenever something was saved, so the
    * ticks show what the database holds and what is left stays marked as not saved.
   ```

   i) replace the lines
   ```text
   export async function savePermissions(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parsePermissionsForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
   ```
   with
   ```text
   async function saveTicks(calls: (() => PromiseLike<{ error: Parameters<typeof writeError>[0] | null }>)[]): Promise<FeatureState> {
     for (const [done, call] of calls.entries()) {
       const { error } = await call();
       if (!error) continue;
       if (done > 0) refresh();
       return { error: writeError(error), partly: done > 0 };
     }
     refresh();
     return { saved: true };
   }

   /**
    * The changed ticks of one or more members (set_member_features): one transaction per member, so a member is saved
    * whole or not at all. The database checks the key, step-up, the org chart and that the caller holds what it grants.
    */
   export async function saveMemberFeatures(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
     const parsed = parseMemberFeatureChanges(formData);
     if (!parsed.ok) return { error: "invalid" };
     const supabase = await writer();
     if (!supabase) return { error: "denied" };
     return saveTicks(parsed.value.map(({ userId, on, off }) => () => supabase.rpc("set_member_features", { p_user_id: userId, p_keys_on: on, p_keys_off: off })));
   }

   /** The features the whole company uses (switch_features). */
   export async function saveCompanyFeatures(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
     const parsed = parseFeatureChanges(formData);
     if (!parsed.ok) return { error: "invalid" };
     const supabase = await writer();
     if (!supabase) return { error: "denied" };
     const { on, off } = parsed.value;
     const calls = [
       { keys: on, isOn: true },
       { keys: off, isOn: false },
     ].filter((c) => c.keys.length > 0);
     return saveTicks(calls.map(({ keys, isOn }) => () => supabase.rpc("switch_features", { p_permission_keys: keys, p_is_enabled: isOn })));
   }

   const NO_NAME = null as unknown as string; // the generated types miss that these arguments may be null

   /** A group's name, place and features: ticked ones move in, unticked ones go back to the group they came from. */
   export async function saveFeatureGroup(_prev: FeatureState, formData: FormData): Promise<FeatureState> {
     const code = parseGroupCode(formData);
     const parsed = parseFeatureGroupForm(formData);
     if (!code || !parsed.ok) return { error: "invalid" };
     const supabase = await writer();
     if (!supabase) return { error: "denied" };
     const { name, sortOrder, on, off } = parsed.value;
     return saveTicks([
       () => supabase.rpc("save_feature_group", { p_code: code, p_name: name ?? NO_NAME, p_sort_order: sortOrder }),
       ...(on.length > 0 ? [() => supabase.rpc("move_features", { p_permission_keys: on, p_group_code: code })] : []),
       ...(off.length > 0 ? [() => supabase.rpc("move_features", { p_permission_keys: off, p_group_code: NO_NAME })] : []),
     ]);
   }

   /** A new group, opened at once so its features can be ticked. */
   export async function addFeatureGroup(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["name", "sortOrder"]);
     const parsed = parseFeatureGroupForm(formData);
     if (!parsed.ok || !parsed.value.name) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { data, error } = await supabase.rpc("save_feature_group", { p_code: NO_NAME, p_name: parsed.value.name, p_sort_order: parsed.value.sortOrder });
     if (error) return { error: writeError(error), values };
     return page(`/app/admin/features?view=groups&group=${encodeURIComponent(data)}`, formData);
   }

   /** Takes a company's own group away, after its features go back to the groups they came from. */
   export async function removeFeatureGroup(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const code = parseGroupCode(formData);
     if (!code) return { error: "invalid", values: {} };
   ```

   j) replace the lines
   ```text
     const { userId, offered, ticked } = parsed.value;
     const state = await getPermissionSaveState(userId);
     if (!state) return { error: "invalid", values: {} };
     for (const change of planPermissionChanges(state.permissions, state.changeable, offered, ticked, state.grantIds, state.denyIds)) {
       const { error } =
         change.op === "revoke"
           ? await supabase.rpc("revoke_user_permission", { p_grant_id: change.grantId })
           : await supabase.rpc("grant_user_permission", { p_user_id: userId, p_permission_key: change.key, p_effect: change.effect });
   ```
   with
   ```text
     const catalog = await supabase.rpc("feature_catalog");
     if (catalog.error) return { error: writeError(catalog.error), values: {} };
     const keys = catalog.data.filter((f) => f.group_code === code).map((f) => f.permission_key);
     if (keys.length > 0) {
       const { error } = await supabase.rpc("move_features", { p_permission_keys: keys, p_group_code: NO_NAME });
   ```

   k) replace the lines
   ```text
     }
     return page(`/app/admin/users/${userId}`, formData);
   ```
   with
   ```text
     }
     const { error } = await supabase.rpc("remove_feature_group", { p_code: code });
     if (error) return { error: writeError(error), values: {} };
     return page("/app/admin/features?view=groups", formData);
   }

   /** One choice of a company list: its name, place and whether it is offered, or a new one (save_list_value). */
   export async function saveListValue(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["name", "sortOrder", "isActive"]);
     const parsed = parseListValueForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { list, code, label, sortOrder, isActive } = parsed.value;
     const { error } = await supabase.rpc("save_list_value", { p_list_code: list, p_code: code ?? NO_NAME, p_label: label, p_sort_order: sortOrder, p_is_active: isActive });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   ```

   The resulting file's Git blob is aedeae74f7be609756d6d8f3013e036c0536022c.

74. Check whether `apps/web/src/app/actions/crm.ts` contains `export type SavedState = { saved: true; error?: undefined; values?: undefined } | (NonNullable<WriteState> & { saved?: undefined }) | undefined;`; if so record Already Applied when its Git blob is e869f7189b4d11282c7f6e4df8336c13cbdf12eb, and otherwise stop and report. Otherwise make exactly these 11 edits (the CRM write actions with bulk assignment and the seen price), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     findRecentVersion,
   ```
   insert
   ```text
     getApprovalPrice,
   ```

   b) immediately after the line
   ```text
     parseAssignForm,
   ```
   insert
   ```text
     parseBulkAssignForm,
     parseBulkTaskForm,
   ```

   c) immediately after the line
   ```text
     parseVersionForm,
   ```
   insert
   ```text
     type AssignInput,
     type Parsed,
     type TaskAssignInput,
     type TaskMoveInput,
   ```

   d) immediately after the line
   ```text
   export type WriteState = { error: WriteError; values: Record<string, string>; duplicates?: Duplicate[] } | undefined;
   ```
   insert
   ```text

   /** What a form that stays on its page shows after a save: "Saved.", or a refusal with what was typed. */
   export type SavedState = { saved: true; error?: undefined; values?: undefined } | (NonNullable<WriteState> & { saved?: undefined }) | undefined;
   ```

   e) immediately after the line
   ```text
   export type ClaimState = { error: "none" | "failed" } | undefined;
   ```
   insert
   ```text
   /** What a bulk action came to: how many records went through, and which were refused, each with its own reason. */
   export type BulkResult = { error?: WriteError; done: number; refused: { id: string; error: WriteError }[] };
   ```

   f) immediately after the lines
   ```text
         (lead) => lead.lead_status_code === "won",
       );
       if (refused) return { error: refused, values };
     }
     return leadPage(input.leadId, formData);
   }

   ```
   insert
   ```text
   type Writer = NonNullable<Awaited<ReturnType<typeof writer>>>;

   /**
    * One write per chosen record, in order, so every record keeps its own checks and its own event in the log. A refusal
    * never stops the rest: it is reported beside the record it belongs to, and what went through stays.
    */
   async function writeEach<T>(parsed: Parsed<T[]>, idOf: (item: T) => string, write: (supabase: Writer, item: T) => Promise<WriteError | null>): Promise<BulkResult> {
     if (!parsed.ok) return { error: "invalid", done: 0, refused: [] };
     const supabase = await writer();
     if (!supabase) return { error: "denied", done: 0, refused: [] };
     const refused: BulkResult["refused"] = [];
     for (const item of parsed.value) {
       const error = await write(supabase, item);
       if (error) refused.push({ id: idOf(item), error });
     }
     refresh();
     return { done: parsed.value.length - refused.length, refused };
   }

   async function handLead(supabase: Writer, input: AssignInput) {
     const args = { p_lead_id: input.leadId, p_assignee_user_id: input.assigneeId, p_reason: input.reason ?? undefined };
     const { error } = await supabase.rpc(input.current ? "reassign_lead" : "assign_lead", args);
     if (!error) return null;
     return settle(
       getLeadState(input.leadId),
       error,
       (lead) => lead.assigned_user_id === input.assigneeId,
       (lead) => lead.assigned_user_id === input.current,
     );
   }

   /** Several leads of the list handed to one person: assignLead's own write, once per ticked lead. */
   export async function assignLeads(formData: FormData): Promise<BulkResult> {
     return writeEach(parseBulkAssignForm(formData), (lead) => lead.leadId, handLead);
   }

   ```

   g) replace the lines
   ```text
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
   ```
   with
   ```text
     const refused = await handLead(supabase, parsed.value);
     if (refused) return { error: refused, values };
     return leadPage(parsed.value.leadId, formData);
   ```

   h) immediately after the lines
   ```text
     if (error) return { error: writeError(error), values };
     return taskReturn(input.back, formData);
   }

   ```
   insert
   ```text
   async function moveTask(supabase: Writer, input: Omit<TaskMoveInput, "back">) {
     const { error } = await supabase.rpc("advance_task", { p_task_id: input.taskId, p_to_status: input.to, p_reason: input.reason ?? undefined });
     if (!error) return null;
     return settle(
       getTaskState(input.taskId),
       error,
       (task) => task.task_status_code === input.to,
       (task) => task.task_status_code === input.from,
     );
   }

   async function handTask(supabase: Writer, input: Omit<TaskAssignInput, "back">) {
     const { error } = await supabase.rpc("assign_task", { p_task_id: input.taskId, p_owner_user_id: input.ownerId, p_reason: input.reason ?? undefined });
     if (!error) return null;
     return settle(
       getTaskState(input.taskId),
       error,
       (task) => task.owner_user_id === input.ownerId,
       (task) => task.owner_user_id === input.current,
     );
   }

   /** Several tasks of the list completed, cancelled or handed to one person: the single task's own write, once per task. */
   export async function changeTasks(formData: FormData): Promise<BulkResult> {
     return writeEach(
       parseBulkTaskForm(formData),
       (task) => task.taskId,
       (supabase, task) => ("to" in task ? moveTask(supabase, task) : handTask(supabase, task)),
     );
   }

   ```

   i) replace the lines
   ```text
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
   ```
   with
   ```text
     const refused = await moveTask(supabase, parsed.value);
     if (refused) return { error: refused, values };
     return taskReturn(parsed.value.back, formData);
   ```

   j) replace the lines
   ```text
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
   ```
   with
   ```text
     const refused = await handTask(supabase, parsed.value);
     if (refused) return { error: refused, values };
     return taskReturn(parsed.value.back, formData);
   ```

   k) immediately after the lines
   ```text
     const parsed = parseFinanceReviewForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
   ```
   insert
   ```text
     // An approval is of the price on the page: when it changed since, or cannot be read, the approver looks again first.
     if (input.decision === "approved" && (await getApprovalPrice(input.approvalId)) !== input.seen) return { error: "stale", values };
   ```

   The resulting file's Git blob is e869f7189b4d11282c7f6e4df8336c13cbdf12eb.

75. Check whether `apps/web/src/app/actions/settings.ts` contains `export async function saveReminders(_prev: SavedState, formData: FormData): Promise<SavedState> {`; if so record Already Applied when its Git blob is fb08130683149613e1bb2b0694022df887b3de3b, and otherwise stop and report. Otherwise make exactly these 10 edits (the settings, price cap and customer group write actions), each matched once, and change nothing else:

   a) replace the line
   ```text
   import type { WriteState } from "@/app/actions/crm";
   ```
   with
   ```text
   import { refresh } from "next/cache";
   import type { SavedState, WriteState } from "@/app/actions/crm";
   ```

   b) replace the line
   ```text
   import { echo, parseCompanySettingsForm, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { echo, parseCompanySettingsForm, parseMinimumMarkup, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   ```

   c) replace the line
   ```text
   export async function saveReminders(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function saveReminders(_prev: SavedState, formData: FormData): Promise<SavedState> {
   ```

   d) replace the line
   ```text
     return page("/app/settings?saved=reminders", formData);
   ```
   with
   ```text
     refresh();
     return { saved: true };
   ```

   e) replace the line
   ```text
   export async function saveCompanySettings(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function saveCompanySettings(_prev: SavedState, formData: FormData): Promise<SavedState> {
   ```

   f) replace the line
   ```text
     return page("/app/settings?saved=company", formData);
   ```
   with
   ```text
     refresh();
     return { saved: true };
   }

   /** The lowest markup the company sells at without an approval (set_minimum_markup); empty takes the rule away. */
   export async function saveMinimumMarkup(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["markup"]);
     const parsed = parseMinimumMarkup(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { error } = await supabase.rpc("set_minimum_markup", parsed.value === null ? {} : { p_percent: parsed.value });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   ```

   g) replace the line
   ```text
   export async function addPriceCap(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function addPriceCap(_prev: SavedState, formData: FormData): Promise<SavedState> {
   ```

   h) replace the lines
   ```text
     }
     return page("/app/settings?saved=caps", formData);
   ```
   with
   ```text
     }
     refresh();
     return { saved: true };
   ```

   i) replace the line
   ```text
   export async function endPriceCap(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function endPriceCap(_prev: SavedState, formData: FormData): Promise<SavedState> {
   ```

   j) replace the line
   ```text
     return page("/app/settings?saved=caps", formData);
   ```
   with
   ```text
     refresh();
     return { saved: true };
   ```

   The resulting file's Git blob is fb08130683149613e1bb2b0694022df887b3de3b.

76. Check whether `apps/web/src/app/globals.css` contains `/* What stays in place inside a page while its rows move behind it: a save bar, a table's first column. Glass cards let`; if so record Already Applied when its Git blob is 76099ed3a286d39b0d9394a500fe8ba0f667865d, and otherwise stop and report. Otherwise make exactly this one edit (the theme styles with the pinned surface), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       backdrop-filter: var(--bar-filter);
     }

   ```
   insert
   ```text
     /* What stays in place inside a page while its rows move behind it: a save bar, a table's first column. Glass cards let
        the page through, so here the same colour lies on an opaque ground. */
     .pinned {
       background: linear-gradient(var(--surface), var(--surface)) var(--canvas);
     }

   ```

   The resulting file's Git blob is 76099ed3a286d39b0d9394a500fe8ba0f667865d.

77. Check whether `apps/web/src/components/app/sections.ts` contains `{ href: "/app/admin/features", key: "adminFeatures", icon: SlidersHorizontal, module: "Organization" },`; if so record Already Applied when its Git blob is ca5fb184f1e0c8ed8a8b593859704f3f3ca6e196, and otherwise stop and report. Otherwise make exactly these 3 edits (the menu groups and sections in one list), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { BadgeDollarSign, Building2, CalendarClock, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, Funnel, HandCoins, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, Target, TrendingUp, Truck, Undo2, UserCog, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
   ```
   with
   ```text
   import { BadgeDollarSign, Building2, CalendarClock, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, Funnel, HandCoins, History, Inbox, LayoutDashboard, LifeBuoy, ListChecks, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, SlidersHorizontal, Target, TrendingUp, Truck, Undo2, UserCog, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
   ```

   b) replace the line
   ```text
     key: "workspace" | "agenda" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "targets" | "cash" | "margins" | "documents" | "marketing" | "segments" | "conversion" | "adminUsers" | "adminBranches" | "adminRoles" | "settings";
   ```
   with
   ```text
     key: "workspace" | "agenda" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "targets" | "cash" | "margins" | "documents" | "marketing" | "segments" | "conversion" | "adminUsers" | "adminBranches" | "adminRoles" | "adminFeatures" | "adminLists" | "adminActivity" | "settings";
   ```

   c) immediately after the line
   ```text
         { href: "/app/admin/roles", key: "adminRoles", icon: ShieldCheck, module: "Organization" },
   ```
   insert
   ```text
         { href: "/app/admin/features", key: "adminFeatures", icon: SlidersHorizontal, module: "Organization" },
         { href: "/app/admin/lists", key: "adminLists", icon: ListChecks, module: "Organization" },
         { href: "/app/admin/activity", key: "adminActivity", icon: History, module: "Organization" },
   ```

   The resulting file's Git blob is ca5fb184f1e0c8ed8a8b593859704f3f3ca6e196.

78. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `import { Surface } from "@/components/app/page";`; if it does not, record Already Applied when its Git blob is f21bedad58ed35c1b7819ba78197df9a53181a45, and otherwise stop and report. If it does, make exactly these 3 edits (the administration forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
     revokeRole,
     savePermissions,
   ```
   with
   ```text
     revokeRole,
   ```

   b) replace the lines
   ```text
   } from "@/app/actions/admin";
   import { Surface } from "@/components/app/page";
   ```
   with
   ```text
   } from "@/app/actions/admin";
   ```

   c) replace the lines
   ```text

   export type PermissionRow = { key: string; group: string; effective: boolean; fromRole: boolean; grant: boolean; deny: boolean; planAllows: boolean; mayChange: boolean };

   /**
    * One member's permissions (SPEC-356 G20): a tick per key the viewer may change and one Save; the rest stay read-only
    * with how the member holds them. The save re-reads what may change, and the database decides every write.
    */
   export function PermissionsForm({ userId, permissions, groups }: { userId: string; permissions: PermissionRow[]; groups: { code: string; label: string }[] }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(savePermissions, undefined);
     const hydrated = useHydrated();
     const status = (p: PermissionRow) => (p.deny ? t("denied") : !p.planAllows ? t("notInPlan") : p.grant ? t("granted") : p.fromRole ? t("fromRole") : t("notAllowed"));
     return (
       <form action={action} aria-label={t("savePermissions")} className="flex flex-col gap-4">
         <Hidden userId={userId} />
         <p className="text-sm text-muted-foreground">{t("permissionsEditIntro")}</p>
         <WriteAlert error={state?.error} />
         <div data-testid="member-permissions" className="grid gap-3 md:grid-cols-2">
           {groups.map((group) => (
             <Surface key={group.code} className="p-4">
               <h3 className="mb-2 text-sm font-semibold">{group.label}</h3>
               <ul className="flex flex-col gap-1.5 text-xs">
                 {permissions
                   .filter((p) => p.group === group.code)
                   .map((p) => (
                     <li key={p.key} data-permission={p.key} data-effective={p.effective} className="flex flex-wrap items-center justify-between gap-2">
                       {p.mayChange ? (
                         <label className="flex min-h-11 cursor-pointer items-center gap-3">
                           <input type="hidden" name="offered" value={p.key} />
                           <input type="checkbox" name="perm" value={p.key} defaultChecked={p.effective} className="size-6 shrink-0 accent-primary" />
                           <code dir="ltr" className="font-medium">
                             {p.key}
                           </code>
                         </label>
                       ) : (
                         <code dir="ltr" className={p.effective ? "font-medium" : "text-muted-foreground line-through"}>
                           {p.key}
                         </code>
                       )}
                       <span className="text-muted-foreground">{status(p)}</span>
                     </li>
                   ))}
               </ul>
             </Surface>
           ))}
         </div>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("savePermissions")}
         </Button>
       </form>
     );
   }

   ```
   with
   ```text

   ```

   The resulting file's Git blob is f21bedad58ed35c1b7819ba78197df9a53181a45.

79. Check whether `apps/web/src/components/crm/booking-list.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 147dbe63794b5a00c19acce06df978e9d7e9ab7a, and otherwise stop and report. Otherwise make exactly these 2 edits (the booking list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 147dbe63794b5a00c19acce06df978e9d7e9ab7a.

80. Check whether `apps/web/src/components/crm/customer-picker.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f3281a2a68782a4f6c3a017922cbc314f8f3563b, and otherwise stop and report. Otherwise make exactly these 3 edits (the customer picker), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getTranslations } from "next-intl/server";
   ```
   with
   ```text

   ```

   b) immediately after the line
   ```text
   import { getPathname, Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   c) replace the line
   ```text
     const [{ rows }, crm] = await Promise.all([listCustomers({ q: term, page: 1 }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [{ rows }, crm] = await Promise.all([listCustomers({ q: term, page: 1 }), getLabels(locale)]);
   ```

   The resulting file's Git blob is f3281a2a68782a4f6c3a017922cbc314f8f3563b.

81. Check whether `apps/web/src/components/crm/desk-forms.tsx` contains `import { useLabels } from "@/components/crm/labels";`; if so record Already Applied when its Git blob is a77c1feb73507d666c183c43765dad658f32de9b, and otherwise stop and report. Otherwise make exactly these 2 edits (the desk forms), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { useActionState } from "react";
   ```
   insert
   ```text
   import { useLabels } from "@/components/crm/labels";
   ```

   b) replace the line
   ```text
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     const crm = useLabels();
   ```

   The resulting file's Git blob is a77c1feb73507d666c183c43765dad658f32de9b.

82. Check whether `apps/web/src/components/crm/desk-list.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is e4498959b15030dc7b364a8ac827d2eb305eac44, and otherwise stop and report. Otherwise make exactly these 2 edits (the desk list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [{ rows, total }, options, t, crm] = await Promise.all([read, getDeskOptions(), getTranslations({ locale, namespace: k.ns }), getTranslations({ locale, namespace: "Crm" })]);
   ```
   with
   ```text
     const [{ rows, total }, options, t, crm] = await Promise.all([read, getDeskOptions(), getTranslations({ locale, namespace: k.ns }), getLabels(locale)]);
   ```

   The resulting file's Git blob is e4498959b15030dc7b364a8ac827d2eb305eac44.

83. Check whether `apps/web/src/components/crm/import-form.tsx` contains `import { useLabels } from "@/components/crm/labels";`; if so record Already Applied when its Git blob is bd5a67932f74c4eedc58237ae23d585cae75addb, and otherwise stop and report. Otherwise make exactly these 2 edits (the import form), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { codeLabel } from "@/components/crm/display";
   ```
   insert
   ```text
   import { useLabels } from "@/components/crm/labels";
   ```

   b) replace the line
   ```text
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     const crm = useLabels();
   ```

   The resulting file's Git blob is bd5a67932f74c4eedc58237ae23d585cae75addb.

84. Check whether `apps/web/src/components/crm/pagination.tsx` contains `const pages = Math.max(1, Math.ceil(total / size));`; if so record Already Applied when its Git blob is 8796aeb48053d9f0e6b6253d21c1aa58a11944d9, and otherwise stop and report. Otherwise make exactly this one edit (the page links of a list), each matched once, and change nothing else:

   a) replace the lines
   ```text
   export function Pagination({ t, pathname, query, page, total }: { t: Labels; pathname: string; query: Query; page: number; total: number }) {
     const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
   ```
   with
   ```text
   export function Pagination({ t, pathname, query, page, total, size = PAGE_SIZE }: { t: Labels; pathname: string; query: Query; page: number; total: number; size?: number }) {
     const pages = Math.max(1, Math.ceil(total / size));
   ```

   The resulting file's Git blob is 8796aeb48053d9f0e6b6253d21c1aa58a11944d9.

85. Check whether `apps/web/src/components/crm/quotation-list.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is 0513d86650bf3589e0020a358e0095abd65abb9a, and otherwise stop and report. Otherwise make exactly these 2 edits (the quotation list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
       getTranslations({ locale, namespace: "Crm" }),
   ```
   with
   ```text
       getLabels(locale),
   ```

   The resulting file's Git blob is 0513d86650bf3589e0020a358e0095abd65abb9a.

86. Check whether `apps/web/src/components/crm/segment-criteria.ts` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is f86ae6bfce95de2b8ee1264bd8378ca3549954c0, and otherwise stop and report. Otherwise make exactly these 2 edits (the customer group rules in words), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { codeLabel, money } from "@/components/crm/display";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getLabels(locale), getFormatter({ locale })]);
   ```

   The resulting file's Git blob is f86ae6bfce95de2b8ee1264bd8378ca3549954c0.

87. Check whether `apps/web/src/components/crm/segment-forms.tsx` contains `import { useLabels } from "@/components/crm/labels";`; if so record Already Applied when its Git blob is 11d9be54c7b87ebb74798843087d89de763389cc, and otherwise stop and report. Otherwise make exactly these 4 edits (the customer group forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { CountrySelect, WriteAlert } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { useLabels } from "@/components/crm/labels";
   import { CountrySelect, TICK, TICK_ROW, WriteAlert } from "@/components/crm/write-forms";
   ```

   b) replace the line
   ```text
         <div className="flex flex-wrap gap-x-4 gap-y-2">
   ```
   with
   ```text
         <div className="flex flex-wrap gap-x-5">
   ```

   c) replace the lines
   ```text
             <label key={value} className="flex items-center gap-2 text-sm">
               <input type="checkbox" name={name} value={value} defaultChecked={chosen.includes(value)} className="size-4 shrink-0 accent-primary" />
   ```
   with
   ```text
             <label key={value} className={TICK_ROW}>
               <input type="checkbox" name={name} value={value} defaultChecked={chosen.includes(value)} className={TICK} />
   ```

   d) replace the line
   ```text
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     const crm = useLabels();
   ```

   The resulting file's Git blob is 11d9be54c7b87ebb74798843087d89de763389cc.

88. Check whether `apps/web/src/components/crm/settings-forms.tsx` contains `function Saved({ shown }: { shown: boolean }) {`; if so record Already Applied when its Git blob is e3d9d9aa837f5c5d739301c1d945d2874b1190ce, and otherwise stop and report. Otherwise make exactly these 11 edits (the reminder, company settings, minimum markup and price cap forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useActionState } from "react";
   import { addPriceCap, endPriceCap, saveCompanySettings, saveReminders } from "@/app/actions/settings";
   ```
   with
   ```text
   import { type ReactNode, useActionState } from "react";
   import { addPriceCap, endPriceCap, saveCompanySettings, saveMinimumMarkup, saveReminders } from "@/app/actions/settings";
   ```

   b) replace the line
   ```text
   import { CodeSelect, WriteAlert } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { CodeSelect, TICK, TICK_ROW, WriteAlert } from "@/components/crm/write-forms";
   ```

   c) immediately after the lines
   ```text
   import { PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";

   ```
   insert
   ```text
   /** The word that a form's save worked, beside its button; always on the page, so a screen reader hears it arrive. */
   function Saved({ shown }: { shown: boolean }) {
     const t = useTranslations("Settings");
     return (
       <p role="status" className="text-sm font-medium" data-testid="settings-saved">
         {shown ? t("saved") : null}
       </p>
     );
   }

   ```

   d) replace the line
   ```text
         <div className="flex flex-col gap-3">
   ```
   with
   ```text
         <div className="flex flex-col">
   ```

   e) replace the lines
   ```text
             <label key={kind} className="flex items-center gap-2 text-sm">
               <input type="checkbox" name="kind" value={kind} defaultChecked={on} className="size-4 shrink-0 accent-primary" />
   ```
   with
   ```text
             <label key={kind} className={TICK_ROW}>
               <input type="checkbox" name="kind" value={kind} defaultChecked={on} className={TICK} />
   ```

   f) replace the lines
   ```text
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("save")}
         </Button>
   ```
   with
   ```text
         <div className="flex flex-wrap items-center gap-3">
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("save")}
           </Button>
           <Saved shown={Boolean(state?.saved) && !pending} />
         </div>
   ```

   g) replace the lines
   ```text
           </div>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("save")}
           </Button>
   ```
   with
   ```text
           </div>
           <div className="flex flex-wrap items-center gap-3">
             <Button type="submit" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("save")}
             </Button>
             <Saved shown={Boolean(state?.saved) && !pending} />
           </div>
         </FieldGroup>
       </form>
     );
   }

   /** The lowest markup a service is sold at without a finance approval (MANAGE_TENANT_SETTINGS); empty means no rule. */
   export function MinimumMarkupForm({ percent }: { percent: number | null }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveMinimumMarkup, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("markup")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="markup">{t("markupPercent")}</FieldLabel>
             <Input id="markup" name="markup" type="number" min={0} max={100} step={0.01} inputMode="decimal" autoComplete="off" dir="ltr" defaultValue={state?.values?.markup ?? percent ?? ""} aria-describedby="markup-hint" />
             <FieldDescription id="markup-hint">{t("markupPercentHint")}</FieldDescription>
           </Field>
           <div className="flex flex-wrap items-center gap-3">
             <Button type="submit" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("save")}
             </Button>
             <Saved shown={Boolean(state?.saved) && !pending} />
           </div>
   ```

   h) replace the lines
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("capAdd")}
           </Button>
   ```
   with
   ```text
           <div className="flex flex-wrap items-center gap-3">
             <Button type="submit" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("capAdd")}
             </Button>
             <Saved shown={Boolean(state?.saved) && !pending} />
           </div>
   ```

   i) replace the lines
   ```text
   /** Switches one price cap off; the cap stays in the records. */
   export function PriceCapEnd({ capId, label }: { capId: string; label: string }) {
   ```
   with
   ```text
   /**
    * The price caps in use, each with its switch. One form state for the whole list: the row that is switched off goes, and
    * the word that it worked stays.
    */
   export function PriceCapList({ caps }: { caps: { id: string; label: string; content: ReactNode }[] }) {
   ```

   j) replace the lines
   ```text
       <form action={action} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="capId" value={capId} />
   ```
   with
   ```text
       <div className="flex flex-col gap-3">
   ```

   k) replace the lines
   ```text
         <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
           {pending ? c("pending") : t("capEnd")}
         </Button>
       </form>
   ```
   with
   ```text
         {caps.length ? (
           <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
             {caps.map(({ id, label, content }) => (
               <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
                 {content}
                 <form action={action}>
                   <input type="hidden" name="locale" value={locale} />
                   <input type="hidden" name="capId" value={id} />
                   <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
                     {pending ? c("pending") : t("capEnd")}
                   </Button>
                 </form>
               </li>
             ))}
           </ul>
         ) : (
           <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
         )}
         <Saved shown={Boolean(state?.saved) && !pending} />
       </div>
   ```

   The resulting file's Git blob is e3d9d9aa837f5c5d739301c1d945d2874b1190ce.

89. Check whether `apps/web/src/components/crm/timeline.tsx` contains `import { reasonOf, stateGroup, stateLabel } from "@/lib/activity";`; if so record Already Applied when its Git blob is ec49c2c12d2fec6acda42f359f615a0bb88c27cc, and otherwise stop and report. Otherwise make exactly these 4 edits (the record timeline), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Disclosure } from "@/components/app/disclosure";
   ```
   insert
   ```text
   import { reasonOf, stateGroup, stateLabel } from "@/lib/activity";
   ```

   b) replace the lines
   ```text

   /** The catalog a state change belongs to: approvals, then the entity's own status; null when none is known. */
   function stateGroup(e: TimelineEvent) {
     if (e.event_type_code.startsWith("finance_approval_") || e.event_type_code.startsWith("approval_")) return "approvalStatus";
     return (
       { lead: "leadStatus", quotation: "quotationStatus", booking: "bookingStatus", booking_item: "bookingItemStatus", service_request: "serviceRequestStatus", complaint: "complaintStatus", conversation: "conversationStatus", invoice: "invoiceStatus", refund: "refundStatus" }[e.entity_type] ?? null
     );
   }

   /** A state in the reader's language, or null when it has no label (a raw code or an id is never shown). */
   function stateLabel(t: Labels, group: string | null, code: string | null) {
     return group && code && t.has(`${group}.${code}`) ? t(`${group}.${code}`) : null;
   }

   ```
   with
   ```text

   ```

   c) immediately after the line
   ```text
       const to = stateLabel(t, group, e.new_state);
   ```
   insert
   ```text
       const reason = reasonOf(e, t);
   ```

   d) replace the line
   ```text
           {e.reason ? <span className="text-muted-foreground">{codeLabel(t, e.entity_type === "refund" ? "refundReason" : "closureReason", e.reason)}</span> : null}
   ```
   with
   ```text
           {reason ? <span className="text-muted-foreground">{reason}</span> : null}
   ```

   The resulting file's Git blob is ec49c2c12d2fec6acda42f359f615a0bb88c27cc.

90. Check whether `apps/web/src/components/crm/visa-board.tsx` contains `import { getLabels } from "@/lib/company-names";`; if so record Already Applied when its Git blob is ab122d9abd691397c3224da271b67a746f31f06e, and otherwise stop and report. Otherwise make exactly these 2 edits (the visa board), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   insert
   ```text
   import { getLabels } from "@/lib/company-names";
   ```

   b) replace the line
   ```text
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
   ```
   with
   ```text
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getLabels(locale), getFormatter({ locale })]);
   ```

   The resulting file's Git blob is ab122d9abd691397c3224da271b67a746f31f06e.

91. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `export const TICK = "size-6 shrink-0 accent-primary";`; if so record Already Applied when its Git blob is da655ceb997b3ed4507776b772712a78902513cd, and otherwise stop and report. Otherwise make exactly these 25 edits (the CRM write forms with one tick box size and row height for every list), each matched once, and change nothing else:

   a) replace the lines
   ```text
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
   ```
   with
   ```text
   import { useLabels } from "@/components/crm/labels";
   import { PassportReader } from "@/components/crm/passport-reader";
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
     assignLeads,
     assignTask,
     changeTasks,
   ```

   b) replace the lines
   ```text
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
   import { DOCUMENT_ACCEPT, isPilgrimage } from "@/lib/crm-forms";
   import type { Country } from "@/lib/countries";
   import { DETAIL_CATALOGS, type DetailCatalog, type DetailField, type DetailKind, detailKindsFor, SERVICE_DETAILS, type ServiceDetail } from "@/lib/service-details";
   import { BOOKING_ITEM_MOVES, CAMPAIGN_MOVES, QUOTATION_MOVE_PERMISSION, QUOTATION_MOVES, TASK_MOVES, type DocumentTarget } from "@/lib/crm-params";

   /**
    * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
    * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
    * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
    */

   type Place = { value: string; branch: string; department: string };
   export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

   /** A refusal in the person's words; `message` replaces the general wording where a form knows better (a duplicate campaign). */
   export function WriteAlert({ error, message }: { error: string | undefined; message?: string }) {
     const t = useTranslations("Crm.write");
     if (!error) return null;
     return (
       <Alert variant="destructive">
         <AlertDescription data-error={error}>{message ?? t(`error.${error}`)}</AlertDescription>
       </Alert>
     );
   }

   /**
    * A new lead. With `call` it is a logged phone call (the Marketing "Log a call" link): the source starts at the ad call
    * and the caller's number is required, so the call can be followed up and later marked by quality for Google Ads.
    */
   export function LeadForm({ idempotencyKey, options, customer, call }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null; call?: boolean }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
     type BulkResult,
   } from "@/app/actions/crm";
   import { Disclosure, GroupTitle } from "@/components/app/disclosure";
   import { codeLabel } from "@/components/crm/display";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Badge } from "@/components/ui/badge";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
   import { Textarea } from "@/components/ui/textarea";
   import { Link } from "@/i18n/navigation";
   import { BATCH_MAX, DOCUMENT_ACCEPT, isPilgrimage } from "@/lib/crm-forms";
   import type { Country } from "@/lib/countries";
   import { DETAIL_CATALOGS, type DetailCatalog, type DetailField, type DetailKind, detailKindsFor, SERVICE_DETAILS, type ServiceDetail } from "@/lib/service-details";
   import { BOOKING_ITEM_MOVES, CAMPAIGN_MOVES, QUOTATION_MOVE_PERMISSION, QUOTATION_MOVES, TASK_MOVES, type DocumentTarget } from "@/lib/crm-params";

   /**
    * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
    * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
    * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
    */

   type Place = { value: string; branch: string; department: string };
   export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

   /** A tick box and its row in a list, 24 and 44 px high: rows closer than that fail the 24 px target rule as soon as the top bar covers part of one. */
   export const TICK = "size-6 shrink-0 accent-primary";
   export const TICK_ROW = "flex min-h-11 items-center gap-3 text-sm";

   /** A refusal in the person's words; `message` replaces the general wording where a form knows better (a duplicate campaign). */
   export function WriteAlert({ error, message }: { error: string | undefined; message?: string }) {
     const t = useTranslations("Crm.write");
     if (!error) return null;
     return (
       <Alert variant="destructive">
         <AlertDescription data-error={error}>{message ?? t(`error.${error}`)}</AlertDescription>
       </Alert>
     );
   }

   /**
    * A new lead. With `call` it is a logged phone call (the Marketing "Log a call" link): the source starts at the ad call
    * and the caller's number is required, so the call can be followed up and later marked by quality for Google Ads.
    */
   export function LeadForm({ idempotencyKey, options, customer, call }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null; call?: boolean }) {
     const t = useLabels();
   ```

   c) replace the lines
   ```text
   export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
     const t = useLabels();
   ```

   d) replace the lines
   ```text
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
     const hydrated = useHydrated();
     const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
     return (
       <form action={action} aria-label={label} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="to" value={to} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : label}
         </Button>
       </form>
     );
   }

   export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
     const t = useLabels();
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
     const hydrated = useHydrated();
     const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
     return (
       <form action={action} aria-label={label} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="to" value={to} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : label}
         </Button>
       </form>
     );
   }

   export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
     const t = useLabels();
   ```

   e) replace the lines
   ```text
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(convertLead, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : t("work.convert")}
         </Button>
       </form>
     );
   }

   type Assignee = { id: string; full_name: string; email: string | null };

   export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
     const t = useLabels();
     const locale = useLocale();
     const [state, action, pending] = useActionState(convertLead, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : t("work.convert")}
         </Button>
       </form>
     );
   }

   type Assignee = { id: string; full_name: string; email: string | null };

   export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
     const t = useLabels();
   ```

   f) replace the lines
   ```text
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(distributeLeads, undefined);
     const hydrated = useHydrated();
     return (
       <Disclosure title={t("routing.title", { count: leads.length })} open={!!state?.error}>
         <form action={action} aria-label={t("routing.title", { count: leads.length })} className="flex flex-col gap-3">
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
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("routing.send")}
           </Button>
         </form>
       </Disclosure>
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
   ```
   with
   ```text
     const t = useLabels();
     const locale = useLocale();
     const [state, action, pending] = useActionState(distributeLeads, undefined);
     const hydrated = useHydrated();
     return (
       <Disclosure title={t("routing.title", { count: leads.length })} open={!!state?.error}>
         <form action={action} aria-label={t("routing.title", { count: leads.length })} className="flex flex-col gap-3">
           <input type="hidden" name="locale" value={locale} />
           <WriteAlert error={state?.error} />
           <fieldset className="flex flex-col">
             <legend className="mb-2 text-sm text-muted-foreground">{t("routing.hint")}</legend>
             {leads.map((lead) => (
               <label key={lead.id} className={TICK_ROW}>
                 <input type="checkbox" name="leadId" value={lead.id} className={TICK} />
                 <span className="min-w-0 break-words">{lead.title}</span>
               </label>
             ))}
           </fieldset>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("routing.send")}
           </Button>
         </form>
       </Disclosure>
     );
   }

   /** A record a bulk form offers: the value its tick box sends says what the page showed, so a later change is refused. */
   type BulkRow = { id: string; title: string; value: string };
   type BulkReport = { error?: BulkResult["error"]; done: number; refused: (BulkResult["refused"][number] & { title: string })[] };

   /**
    * One action on several ticked records of the page (28). Every record is written on its own, so the answer names how
    * many went through and which were refused, and why. The report outlives the list: a record that was the last to offer
    * leaves the page with the answer still on it. The ticks go with the send, so a second press can never repeat one.
    */
   function BulkForm({ name, rows, send, submit, children }: { name: string; rows: BulkRow[]; send: (data: FormData) => Promise<BulkResult>; submit: string; children: (ticked: string[]) => React.ReactNode }) {
     const t = useLabels();
     const locale = useLocale();
     const hydrated = useHydrated();
     const [ticked, setTicked] = useState<string[]>([]);
     const [state, action, pending] = useActionState(async (_: BulkReport | undefined, data: FormData): Promise<BulkReport> => {
       const result = await send(data);
       return { ...result, refused: result.refused.map((r) => ({ ...r, title: rows.find((row) => row.id === r.id)?.title ?? "" })) };
     }, undefined);
     const count = (form: HTMLFormElement) => setTicked(new FormData(form).getAll("row").map(String));
     const tickAll = (form: HTMLFormElement) => {
       form.querySelectorAll<HTMLInputElement>('input[name="row"]').forEach((box, i) => {
         box.checked = i < BATCH_MAX;
       });
       count(form);
     };
     if (!rows.length && !state) return null;
     return (
       <Disclosure title={name} open={!!state}>
         <div className="flex flex-col gap-4">
           <WriteAlert error={state?.error} />
           {state && !state.error ? (
             <div role="status" className="flex flex-col gap-1 text-sm">
               <p className="font-medium">{t("bulk.done", { count: state.done })}</p>
               {state.refused.length ? (
                 <>
                   <p>{t("bulk.refused", { count: state.refused.length })}</p>
                   <ul className="flex list-disc flex-col gap-1 ps-5">
                     {state.refused.map((r) => (
                       <li key={r.id} data-error={r.error} className="break-words">
                         <span className="font-medium">{r.title}</span>: {t(`write.error.${r.error}`)}
                       </li>
                     ))}
                   </ul>
                 </>
               ) : null}
             </div>
           ) : null}
           {rows.length ? (
             <form action={action} aria-label={name} onChange={(event) => count(event.currentTarget)} onReset={() => setTicked([])} className="flex flex-col gap-4">
               <input type="hidden" name="locale" value={locale} />
               <fieldset className="flex flex-col">
                 <legend className="mb-2 text-sm text-muted-foreground">{t("bulk.hint", { max: BATCH_MAX })}</legend>
                 {rows.map((row) => (
                   <label key={row.id} className={TICK_ROW}>
                     <input type="checkbox" name="row" value={row.value} className={TICK} />
                     <span className="min-w-0 break-words">{row.title}</span>
                   </label>
                 ))}
               </fieldset>
               <div className="flex flex-wrap items-center gap-3">
                 <Button type="button" variant="outline" size="sm" disabled={!hydrated || pending} onClick={(event) => event.currentTarget.form && tickAll(event.currentTarget.form)}>
                   {rows.length > BATCH_MAX ? t("bulk.first", { max: BATCH_MAX }) : t("bulk.all")}
                 </Button>
                 <p className="text-sm text-muted-foreground">{t("bulk.ticked", { count: ticked.length })}</p>
               </div>
               <FieldGroup>{children(ticked)}</FieldGroup>
               <Button type="submit" disabled={!hydrated || pending || !ticked.length || ticked.length > BATCH_MAX} className="w-fit">
                 {pending ? t("write.pending") : submit}
               </Button>
             </form>
           ) : null}
         </div>
       </Disclosure>
     );
   }

   const personName = (a: Assignee) => (a.email ? `${a.full_name} · ${a.email}` : a.full_name);

   /** Several leads to one person. A lead somebody already holds is reassigned, and that asks for a reason, as on its page. */
   export function BulkAssignForm({ leads, assignees }: { leads: { id: string; title: string; handler: string | null }[]; assignees: Assignee[] }) {
     const t = useLabels();
     const rows = leads.map((lead) => ({ id: lead.id, title: lead.title, value: `${lead.id}|${lead.handler ?? ""}` }));
     return (
       <BulkForm name={t("bulk.leads")} rows={rows} send={assignLeads} submit={t("work.assign")}>
         {(ticked) => {
           const held = ticked.some((value) => !value.endsWith("|"));
           return (
             <>
               <Field>
                 <FieldLabel htmlFor="bulkAssignee">{t("work.handler")}</FieldLabel>
                 <NativeSelect id="bulkAssignee" name="assignee" required defaultValue="" className="w-full">
                   <NativeSelectOption value="" disabled>
                     {t("write.choose")}
                   </NativeSelectOption>
                   {assignees.map((a) => (
                     <NativeSelectOption key={a.id} value={a.id}>
                       {personName(a)}
                     </NativeSelectOption>
                   ))}
                 </NativeSelect>
               </Field>
               <Field>
                 <FieldLabel htmlFor="bulkReason">{held ? t("work.why") : t("work.note")}</FieldLabel>
                 <Textarea id="bulkReason" name="reason" maxLength={500} rows={2} required={held} />
               </Field>
             </>
           );
         }}
       </BulkForm>
     );
   }

   /** Several open tasks completed, cancelled or handed to one person; the choices follow what the reader may do. */
   export function BulkTasksForm({ tasks, mayMove, assignees }: { tasks: { id: string; title: string; status: string; owner: string | null }[]; mayMove: boolean; assignees: Assignee[] }) {
     const t = useLabels();
     const rows = tasks.map((task) => ({ id: task.id, title: task.title, value: `${task.id}|${task.status}|${task.owner ?? ""}` }));
     return (
       <BulkForm name={t("bulk.tasks")} rows={rows} send={changeTasks} submit={t("bulk.apply")}>
         {() => (
           <>
             <Field>
               <FieldLabel htmlFor="bulkDo">{t("bulk.do")}</FieldLabel>
               <NativeSelect id="bulkDo" name="do" required defaultValue="" className="w-full">
                 <NativeSelectOption value="" disabled>
                   {t("write.choose")}
                 </NativeSelectOption>
                 {mayMove
                   ? (["completed", "cancelled"] as const).map((status) => (
                       <NativeSelectOption key={status} value={`status:${status}`}>
                         {t(`tasks.move.${status}`)}
                       </NativeSelectOption>
                     ))
                   : null}
                 {assignees.length ? (
                   <NativeSelectOptGroup label={t("tasks.handOver")}>
                     {assignees.map((a) => (
                       <NativeSelectOption key={a.id} value={`owner:${a.id}`}>
                         {personName(a)}
                       </NativeSelectOption>
                     ))}
                   </NativeSelectOptGroup>
                 ) : null}
               </NativeSelect>
             </Field>
             <Field>
               <FieldLabel htmlFor="bulkNote">{t("tasks.note")}</FieldLabel>
               <Textarea id="bulkNote" name="reason" maxLength={500} rows={2} />
             </Field>
           </>
         )}
       </BulkForm>
     );
   }

   type MergeCandidate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };

   /**
    * Merge this customer into another record of the same person. The source (this page) is archived and the target keeps
    * everything; it cannot be undone here, so the form needs a reason and a ticked confirmation, and the database checks
    * the permission (MERGE_CUSTOMER_IDENTITY), the tenant and that neither record was merged already.
    */
   export function MergeForm({ sourceId, name, candidates }: { sourceId: string; name: string; candidates: MergeCandidate[] }) {
     const t = useLabels();
   ```

   g) replace the lines
   ```text
   export function Check({ id, label, hint, defaultChecked }: { id: string; label: string; hint?: string; defaultChecked?: boolean }) {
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

   /** `name` only where one page repeats the form per record, so ids stay unique while the action reads the same field. */
   export function CodeSelect({ id, name = id, label, group, codes, value, required, empty }: { id: string; name?: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function Check({ id, name = id, label, hint, defaultChecked }: { id: string; name?: string; label: string; hint?: string; defaultChecked?: boolean }) {
     return (
       <Field orientation="horizontal">
         <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} className={TICK} aria-describedby={hint ? `${id}-hint` : undefined} />
         <div className="flex flex-col gap-1">
           <FieldLabel htmlFor={id}>{label}</FieldLabel>
           {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
         </div>
       </Field>
     );
   }

   /** `name` only where one page repeats the form per record, so ids stay unique while the action reads the same field. */
   export function CodeSelect({ id, name = id, label, group, codes, value, required, empty }: { id: string; name?: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
     const t = useLabels();
   ```

   h) replace the lines
   ```text
   export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
     const t = useLabels();
   ```

   i) replace the lines
   ```text
   export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
     const t = useLabels();
   ```

   j) replace the lines
   ```text
   export function CustomerBranchForm({ customerId, branchId, branches }: { customerId: string; branchId: string | null; branches: { id: string; name: string }[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function CustomerBranchForm({ customerId, branchId, branches }: { customerId: string; branchId: string | null; branches: { id: string; name: string }[] }) {
     const t = useLabels();
   ```

   k) replace the lines
   ```text
   export function Tags({ on, id, tags, codes, mayChange }: { on: "customer" | "lead"; id: string; tags: string[]; codes: string[]; mayChange: boolean }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function Tags({ on, id, tags, codes, mayChange }: { on: "customer" | "lead"; id: string; tags: string[]; codes: string[]; mayChange: boolean }) {
     const t = useLabels();
   ```

   l) replace the lines
   ```text
   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useLabels();
   ```

   m) replace the lines
   ```text
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useLabels();
   ```

   n) replace the lines
   ```text
   export function TaskForm({ idempotencyKey, back, options, related }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function TaskForm({ idempotencyKey, back, options, related }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
     const t = useLabels();
   ```

   o) replace the lines
   ```text
   export function TaskMoves({ taskId, from, back }: { taskId: string; from: string; back: string }) {
     const t = useTranslations("Crm");
   ```
   with
   ```text
   export function TaskMoves({ taskId, from, back }: { taskId: string; from: string; back: string }) {
     const t = useLabels();
   ```

   p) replace the line
   ```text
     const t = useTranslations("Crm");
   ```
   with
   ```text
     const t = useLabels();
   ```

   q) replace the lines
   ```text
   }) {
     const crm = useTranslations("Crm");
   ```
   with
   ```text
   }) {
     const crm = useLabels();
   ```

   r) replace the lines
   ```text
     options: BookingFormOptions;
   }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     options: BookingFormOptions;
   }) {
     const t = useTranslations("Bookings");
     const crm = useLabels();
   ```

   s) replace the lines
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
   ```
   with
   ```text
    * database demands. A service waiting for finance can neither start nor be done, not even when it is already under way:
    * the form says so and offers neither move until finance approves.
    * Ids carry the item, so several services' forms share a page.
    */
   export function BookingItemMoves({ bookingId, itemId, from, reasons, waitsForFinance }: { bookingId: string; itemId: string; from: string; reasons: string[]; waitsForFinance: boolean }) {
     const t = useTranslations("Bookings");
     const crm = useLabels();
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceBookingItem, undefined);
     const hydrated = useHydrated();
     const held = waitsForFinance ? ["in_progress", "completed"] : [];
   ```

   t) replace the lines
   ```text
   export function PassengerForm({ bookingId, itemId, customerId, since, options }: { bookingId: string; itemId: string; customerId: string; since: string; options: PassengerFormOptions }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
   ```
   with
   ```text
   export function PassengerForm({ bookingId, itemId, customerId, since, options }: { bookingId: string; itemId: string; customerId: string; since: string; options: PassengerFormOptions }) {
     const t = useTranslations("Bookings");
     const crm = useLabels();
   ```

   u) immediately after the lines
   ```text
                 <FieldDescription id={id("passengerId-hint")}>{t("onFileHint")}</FieldDescription>
               </Field>
             ) : null}
   ```
   insert
   ```text
             <PassportReader id={itemId} />
   ```

   v) replace the lines
   ```text
     const t = useTranslations("Documents");
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     const t = useTranslations("Documents");
     const crm = useLabels();
   ```

   w) replace the lines
   ```text
   export function FinanceReviewForm({ bookingId, approvalId, mayDecide, mayCancel }: { bookingId: string; approvalId: string; mayDecide: boolean; mayCancel: boolean }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(reviewFinanceApproval, undefined);
     const hydrated = useHydrated();
     const id = `${approvalId}-review-reason`;
     const busy = !hydrated || pending;
     return (
       <Disclosure title={t("financeReview")} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={t("financeReview")}>
           <input type="hidden" name="locale" value={locale} />
   ```
   with
   ```text
   export function FinanceReviewForm({ bookingId, approvalId, seen, mayDecide, mayCancel }: { bookingId: string; approvalId: string; seen: string; mayDecide: boolean; mayCancel: boolean }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(reviewFinanceApproval, undefined);
     const hydrated = useHydrated();
     const id = `${approvalId}-review-reason`;
     const busy = !hydrated || pending;
     return (
       <Disclosure title={t("financeReview")} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={t("financeReview")}>
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="seen" value={seen} />
   ```

   x) replace the lines
   ```text
   function ServiceDetailRow({ bookingId, detail, options, mayEdit }: { bookingId: string; detail: ServiceDetail; options: ServiceDetailOptions; mayEdit: boolean }) {
     const t = useTranslations("Bookings");
     const crm = useTranslations("Crm");
   ```
   with
   ```text
   function ServiceDetailRow({ bookingId, detail, options, mayEdit }: { bookingId: string; detail: ServiceDetail; options: ServiceDetailOptions; mayEdit: boolean }) {
     const t = useTranslations("Bookings");
     const crm = useLabels();
   ```

   y) replace the line
   ```text
     const crm = useTranslations("Crm");
   ```
   with
   ```text
     const crm = useLabels();
   ```

   The resulting file's Git blob is da655ceb997b3ed4507776b772712a78902513cd.

92. Check whether `apps/web/src/help/ar.ts` contains `adminFeatures: {`; if so record Already Applied when its Git blob is 8f6e94fb81f9dcd55d5312736f4e3237cc6ae01e, and otherwise stop and report. Otherwise make exactly these 7 edits (the Arabic Help guide), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "يحدد المديرون الفرص الجديدة ويضغطون [Crm.routing.send] لتوزيعها بعدل.",
   ```
   insert
   ```text
         "لإسناد عدة فرص إلى شخص واحد افتح [Crm.bulk.leads] وحددها ثم اختر المسؤول.",
   ```

   b) immediately after the line
   ```text
         "لتمرير مهمة إلى زميل افتحها واستخدم [Crm.tasks.handOver].",
   ```
   insert
   ```text
         "لإنجاز عدة مهام أو إلغائها أو تسليمها مرة واحدة افتح [Crm.bulk.tasks] وحددها.",
   ```

   c) replace the line
   ```text
       tips: ["الخدمة المحددة بخيار [Bookings.financeApproval] لا تبدأ حتى توافق المالية.", "إلغاء الحجز أو الخدمة يحتاج سببًا يُحفظ في السجل.", "لإلغاء خدمة مع رد مبلغ استخدم [Bookings.settlement.cancel]، فهو يعرض ما تحتفظ به الشركة قبل الحفظ."],
   ```
   with
   ```text
       tips: ["الخدمة المحددة بخيار [Bookings.financeApproval] لا تبدأ حتى توافق المالية.", "إلغاء الحجز أو الخدمة يحتاج سببًا يُحفظ في السجل.", "لإلغاء خدمة مع رد مبلغ استخدم [Bookings.settlement.cancel]، فهو يعرض ما تحتفظ به الشركة قبل الحفظ.",
         "لتوفير الكتابة، افتح [Bookings.passportReader.title] في نموذج المسافر واختر صورة للجواز، أو اكتب السطرين في أسفله. تبقى الصورة على جهازك. ثم قارن كل بيان بالجواز.",
       ],
   ```

   d) immediately after the lines
   ```text
       about: "زملاؤك وأدوارهم وفروعهم.",
       steps: [
   ```
   insert
   ```text
         "ابحث عن زميل بالاسم أو البريد، أو ضيّق القائمة بالحالة أو الدور أو الفرع.",
   ```

   e) replace the line
   ```text
         "أضف صلاحيات مفردة أو احذفها إن لم يناسبه الدور تمامًا.",
   ```
   with
   ```text
         "أضف صلاحيات مفردة أو احذفها إن لم يناسبه الدور تمامًا، أو ابدأ من [Admin.copyAccess] وراجع العلامات قبل الحفظ.",
   ```

   f) immediately after the lines
   ```text
       steps: ["افتح دورًا لترى صلاحياته.", "امنح الأدوار من صفحة الزميل في [Nav.adminUsers]."],
     },
   ```
   insert
   ```text
     adminFeatures: {
       about: "من يستخدم ماذا: ميزة واحدة أو مجموعة كاملة دفعة واحدة، لشخص واحد أو للشركة كلها.",
       steps: [
         "في [Features.members] ابحث عن الشخص وعلّم على مجموعة، أو افتح المجموعة وعلّم على مزايا مفردة.",
         "في [Features.company] أزل العلامة عن ميزة لا ينبغي أن يستخدمها أحد في الشركة.",
         "في [Features.groups] سمِّ المجموعات بطريقتك واختر ما يظهر في كل منها.",
         "اضغط [Features.save]: لا يتغير شيء قبل ذلك.",
       ],
       tips: ["يمكنك منح ما تملكه أنت فقط، ولمن تديرهم فقط."],
     },
     adminLists: {
       about: "الاختيارات التي ينتقي منها فريقك، مثل الخدمات ومصادر الفرص وطرق الدفع.",
       steps: ["افتح قائمة وغيّر اسمًا أو [Lists.position] ثم اضغط [Lists.save].", "أزل علامة [Lists.offered] لإيقاف عرض اختيار.", "أضف اختياراتك من [Lists.add]."],
       tips: ["تحتفظ السجلات باختيارها حتى لو توقف عرضه."],
     },
     adminActivity: {
       about: "كل ما حدث في الشركة: من فعله، وما الذي تغير، ومتى.",
       steps: [
         "اختر [Activity.person] أو [Activity.event] أو [Activity.record] أو الأيام، ثم اضغط [Activity.show].",
         "افتح اسم السجل لتراه.",
         "اضغط [Activity.export] لنقل السجلات نفسها إلى جدول بيانات.",
       ],
       tips: ["لا يمكن لأي شخص تعديل السجل أو حذفه."],
     },
   ```

   g) replace the line
   ```text
         "إن كنت تدير إعدادات الشركة فاختر الشعار ورقم الترخيص وأيام التذكير من [Settings.companySettings].",
   ```
   with
   ```text
         "إن كنت تدير إعدادات الشركة فاختر الشعار ورقم الترخيص وأيام التذكير من [Settings.companySettings]، وحدّد [Settings.markup] الذي لا يحتاج موافقة.",
         "اعرف ما يمكنك استخدامه وسبب إغلاق غيره من [Settings.access].",
   ```

   The resulting file's Git blob is 8f6e94fb81f9dcd55d5312736f4e3237cc6ae01e.

93. Check whether `apps/web/src/help/en.ts` contains `"To give many leads to one person, open [Crm.bulk.leads], tick them and choose the handler.",`; if so record Already Applied when its Git blob is 87a930051d2be024dac8d1eb6bd1cdf181374788, and otherwise stop and report. Otherwise make exactly these 7 edits (the English Help guide), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "Managers tick new leads and press [Crm.routing.send] to share them fairly.",
   ```
   insert
   ```text
         "To give many leads to one person, open [Crm.bulk.leads], tick them and choose the handler.",
   ```

   b) immediately after the line
   ```text
         "To pass a task to a colleague, open it and use [Crm.tasks.handOver].",
   ```
   insert
   ```text
         "To finish, cancel or hand over many at once, open [Crm.bulk.tasks] and tick them.",
   ```

   c) immediately after the line
   ```text
         "Cancelling a booking or a service needs a reason, kept in its history.", "To cancel a service and give money back, use [Bookings.settlement.cancel]: it shows what the company keeps before you save.",
   ```
   insert
   ```text
         "To save typing, open [Bookings.passportReader.title] in the traveller's form and choose a picture of the passport, or type its two bottom lines. The picture stays on your device. Then compare every detail with the passport.",
   ```

   d) immediately after the lines
   ```text
       about: "Your colleagues, their roles and their branches.",
       steps: [
   ```
   insert
   ```text
         "Find a colleague by name or email, or narrow the list by status, role or branch.",
   ```

   e) replace the line
   ```text
         "Add or remove single permissions if the role does not fit exactly.",
   ```
   with
   ```text
         "Add or remove single permissions if the role does not fit exactly, or start from [Admin.copyAccess] and check the ticks before you save.",
   ```

   f) immediately after the lines
   ```text
       steps: ["Open a role to see its permissions.", "Give roles to a colleague on their page in [Nav.adminUsers]."],
     },
   ```
   insert
   ```text
     adminFeatures: {
       about: "Who can use what: one feature or a whole group at a time, for one person or for the company.",
       steps: [
         "In [Features.members], find the person and tick a group, or open the group and tick single features.",
         "In [Features.company], untick a feature nobody in the company should use.",
         "In [Features.groups], name the groups your way and choose what is listed in each.",
         "Press [Features.save]: nothing changes before that.",
       ],
       tips: ["You can give only what you hold yourself, and only to people you manage."],
     },
     adminLists: {
       about: "The choices your team picks from, such as services, lead sources and payment methods.",
       steps: ["Open a list, change a name or its [Lists.position], and press [Lists.save].", "Untick [Lists.offered] to stop offering a choice.", "Add your own with [Lists.add]."],
       tips: ["Records keep the choice they have, even when it is no longer offered."],
     },
     adminActivity: {
       about: "Everything done in the company: who did it, what changed, and when.",
       steps: [
         "Choose a [Activity.person], [Activity.event], a [Activity.record] or days, then press [Activity.show].",
         "Open the record's name to see it.",
         "Press [Activity.export] to take the same entries to a spreadsheet.",
       ],
       tips: ["Entries cannot be changed or deleted, by anyone."],
     },
   ```

   g) replace the line
   ```text
         "If you manage the company's settings, choose the logo, licence number and reminder days under [Settings.companySettings].",
   ```
   with
   ```text
         "If you manage the company's settings, choose the logo, licence number and reminder days under [Settings.companySettings], and the [Settings.markup] that needs no approval.",
         "See what you can use, and why the rest is closed, under [Settings.access].",
   ```

   The resulting file's Git blob is 87a930051d2be024dac8d1eb6bd1cdf181374788.

94. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `describe("parseBulkAssignForm", () => {`; if so record Already Applied when its Git blob is 92741496bc79c9bb90b410b122cd9fa2e9548250, and otherwise stop and report. Otherwise make exactly these 19 edits (the form parser unit tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseCompanySettingsForm,
   ```
   insert
   ```text
     parseMinimumMarkup,
     parseListValueForm,
   ```

   b) replace the line
   ```text
     DISTRIBUTE_MAX,
   ```
   with
   ```text
     BATCH_MAX,
   ```

   c) immediately after the line
   ```text
     parseBookingMoveForm,
   ```
   insert
   ```text
     parseBulkAssignForm,
     parseBulkTaskForm,
   ```

   d) immediately after the line
   ```text
     parseFinanceReviewForm,
   ```
   insert
   ```text
     priceSeen,
   ```

   e) replace the lines
   ```text
     parsePermissionsForm,
     planPermissionChanges,
     PERMISSIONS_MAX,
   ```
   with
   ```text
     parseFeatureChanges,
     parseMemberFeatureChanges,
     parseFeatureGroupForm,
     parseGroupCode,
   ```

   f) immediately after the lines
   ```text
         expect(writeError({ code: "23514", message })).toBe("priceCap");
       }
   ```
   insert
   ```text
       expect(writeError({ code: "P0001", message: "execution blocked: finance approval is required and not approved for this booking item" })).toBe("needsApproval");
       expect(writeError({ code: "23514", message: "execution blocked: the price is under the company minimum and is not approved" })).toBe("needsApproval");
   ```

   g) replace the line
   ```text
       const ids = Array.from({ length: DISTRIBUTE_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}`);
   ```
   with
   ```text
       const ids = Array.from({ length: BATCH_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}`);
   ```

   h) replace the line
   ```text
       expect(parseDistributeForm(many(ids.slice(0, DISTRIBUTE_MAX))).ok).toBe(true);
   ```
   with
   ```text
       expect(parseDistributeForm(many(ids.slice(0, BATCH_MAX))).ok).toBe(true);
     });
   });

   /** A bulk form's fields: its ticked rows, then the rest. */
   const bulk = (rows: string[], rest: Record<string, string>) => {
     const data = form(rest);
     for (const row of rows) data.append("row", row);
     return data;
   };
   const manyRows = (tail: string) => Array.from({ length: BATCH_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}${tail}`);

   describe("parseBulkAssignForm", () => {
     const person = STAFF.toLowerCase();

     it("reads each ticked lead with the handler the page showed", () => {
       expect(parseBulkAssignForm(bulk([`${LEAD}|`, `${STAFF}|${LEAD}`, ` ${LEAD.toUpperCase()}| `], { assignee: STAFF, reason: " On leave " }))).toEqual({
         ok: true,
         value: [
           { leadId: LEAD, current: null, assigneeId: person, reason: "On leave" },
           { leadId: person, current: LEAD, assigneeId: person, reason: "On leave" },
         ],
       });
     });

     it("asks for a reason only once a ticked lead has a handler", () => {
       expect(parseBulkAssignForm(bulk([`${LEAD}|`], { assignee: STAFF }))).toEqual({ ok: true, value: [{ leadId: LEAD, current: null, assigneeId: person, reason: null }] });
       expect(parseBulkAssignForm(bulk([`${LEAD}|`, `${STAFF}|${LEAD}`], { assignee: STAFF, reason: "  " })).ok).toBe(false);
     });

     it("refuses nobody to assign, no row, a malformed row and more than the limit", () => {
       expect(parseBulkAssignForm(bulk([`${LEAD}|`], {})).ok).toBe(false);
       for (const rows of [[], [LEAD], ["x|"], [`${LEAD}|x`], [`${LEAD}||`], manyRows("|")]) {
         expect(parseBulkAssignForm(bulk(rows, { assignee: STAFF, reason: "r" })).ok, rows[0]).toBe(false);
       }
       expect(parseBulkAssignForm(bulk(manyRows("|").slice(1), { assignee: STAFF })).ok).toBe(true);
     });
   });

   describe("parseBulkTaskForm", () => {
     const person = STAFF.toLowerCase();

     it("moves every ticked task from the status the page showed", () => {
       expect(parseBulkTaskForm(bulk([`${LEAD}|open|`, `${STAFF}|overdue|${LEAD}`], { do: "status:completed", reason: " Done by phone " }))).toEqual({
         ok: true,
         value: [
           { taskId: LEAD, from: "open", to: "completed", reason: "Done by phone" },
           { taskId: person, from: "overdue", to: "completed", reason: "Done by phone" },
         ],
       });
     });

     it("hands every ticked task from the owner the page showed", () => {
       expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`], { do: `owner:${STAFF}` }))).toEqual({ ok: true, value: [{ taskId: LEAD, current: LEAD, ownerId: person, reason: null }] });
     });

     it("refuses the lot when one task may not make the move", () => {
       expect(parseBulkTaskForm(bulk([`${LEAD}|open|`, `${STAFF}|completed|`], { do: "status:cancelled" })).ok).toBe(false);
       expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`, `${STAFF}|open|`], { do: `owner:${STAFF}` })).ok).toBe(false);
       expect(parseBulkTaskForm(bulk([`${LEAD}|constructor|`], { do: "status:completed" })).ok).toBe(false);
     });

     it("refuses no action, an unknown one, no row and more than the limit", () => {
       for (const what of ["", "status:", "status:archived", "owner:", "owner:x", `delete:${LEAD}`]) {
         expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`], { do: what })).ok, what).toBe(false);
       }
       for (const rows of [[], [LEAD], [`${LEAD}|open`], manyRows("|open|")]) {
         expect(parseBulkTaskForm(bulk(rows, { do: "status:completed" })).ok, rows[0]).toBe(false);
       }
   ```

   i) immediately after the lines
   ```text
       expect(parseInternalLinkForm(form({ ...item, placement: BRANCH }))).toEqual({ ok: false });
     });
   ```
   insert
   ```text
     it("tells one price from another, and never shows a cost the reader may not see", () => {
       const price = { selling_amount: 3900, cost_amount: 3000, currency_code: "EGP" };
       expect(priceSeen(price)).toBe("3900.00/3000.00/EGP");
       expect(priceSeen({ ...price, selling_amount: "3900.00" })).toBe(priceSeen(price));
       for (const changed of [{ selling_amount: 3900.01 }, { cost_amount: 3000.01 }, { cost_amount: null }, { currency_code: "USD" }])
         expect(priceSeen({ ...price, ...changed })).not.toBe(priceSeen(price));
       expect(priceSeen({ ...price, cost_amount: null })).toBe("3900.00/-/EGP");
     });
   ```

   j) replace the line
   ```text
       expect(parseFinanceReviewForm(form({ bookingId: KEY, approvalId: DEPARTMENT, decision: "approved" }))).toEqual({
   ```
   with
   ```text
       expect(parseFinanceReviewForm(form({ bookingId: KEY, approvalId: DEPARTMENT, decision: "approved", seen: "3900.00/3000.00/EGP" }))).toEqual({
   ```

   k) replace the line
   ```text
         value: { bookingId: KEY, approvalId: DEPARTMENT, decision: "approved", reason: null },
   ```
   with
   ```text
         value: { bookingId: KEY, approvalId: DEPARTMENT, decision: "approved", reason: null, seen: "3900.00/3000.00/EGP" },
   ```

   l) replace the lines
   ```text
   describe("parsePermissionsForm", () => {
     const perms = (offered: string[], ticked: string[], userId = BRANCH) => {
       const data = new FormData();
       data.set("userId", userId);
       for (const k of offered) data.append("offered", k);
       for (const k of ticked) data.append("perm", k);
       return data;
     };
     it("reads the offered and ticked keys and collapses repeats", () => {
       expect(parsePermissionsForm(perms(["VIEW_LEADS", "EDIT_LEADS", "VIEW_LEADS"], ["EDIT_LEADS"]))).toEqual({ ok: true, value: { userId: BRANCH, offered: ["VIEW_LEADS", "EDIT_LEADS"], ticked: ["EDIT_LEADS"] } });
       expect(parsePermissionsForm(perms(["VIEW_LEADS"], []))).toEqual({ ok: true, value: { userId: BRANCH, offered: ["VIEW_LEADS"], ticked: [] } });
   ```
   with
   ```text
   const changesOf = (changes: string[], fields: Record<string, string> = {}) => {
     const data = form(fields);
     for (const change of changes) data.append("change", change);
     return data;
   };

   describe("parseFeatureChanges", () => {
     it("sorts the changed ticks into on and off, each once", () => {
       expect(parseFeatureChanges(changesOf(["CREATE_LEAD:on", "CREATE_TASK:off", "CREATE_LEAD:on"]))).toEqual({ ok: true, value: { on: ["CREATE_LEAD"], off: ["CREATE_TASK"] } });
     });

     it("refuses nothing, too much, a malformed change and one feature asked for both ways", () => {
       for (const bad of [[], ["CREATE_LEAD"], ["create_lead:on"], ["CREATE_LEAD:maybe"], ["CREATE_LEAD:on", "CREATE_LEAD:off"], Array.from({ length: 1001 }, (_, i) => `KEY_${i}:on`)])
         expect(parseFeatureChanges(changesOf(bad)), bad.slice(0, 2).join()).toEqual({ ok: false });
     });
   });

   describe("parseMemberFeatureChanges", () => {
     it("gathers the changes per member", () => {
       expect(parseMemberFeatureChanges(changesOf([`${BRANCH}:CREATE_LEAD:on`, `${DEPARTMENT}:CREATE_LEAD:off`, `${BRANCH}:CREATE_TASK:off`]))).toEqual({
         ok: true,
         value: [
           { userId: BRANCH, on: ["CREATE_LEAD"], off: ["CREATE_TASK"] },
           { userId: DEPARTMENT, on: [], off: ["CREATE_LEAD"] },
         ],
       });
     });

     it("refuses the whole save when any part is wrong", () => {
       for (const bad of [[], ["CREATE_LEAD:on"], ["x:CREATE_LEAD:on"], [`${BRANCH}:CREATE_LEAD:on`, `${BRANCH}:CREATE_LEAD:off`], [`${BRANCH}:CREATE_LEAD:on`, `${DEPARTMENT}:`]])
         expect(parseMemberFeatureChanges(changesOf(bad)), bad.join()).toEqual({ ok: false });
     });
   });

   describe("parseFeatureGroupForm", () => {
     it("reads the name, the place and the features moved", () => {
       expect(parseFeatureGroupForm(changesOf(["CREATE_LEAD:on", "CREATE_TASK:off"], { name: " Front desk ", sortOrder: "15" }))).toEqual({
         ok: true,
         value: { name: "Front desk", sortOrder: 15, on: ["CREATE_LEAD"], off: ["CREATE_TASK"] },
       });
     });

     it("keeps a built-in group translated when its shown name is unchanged or cleared", () => {
       for (const name of ["Bookings", ""])
         expect(parseFeatureGroupForm(form({ name, shown: "Bookings", sortOrder: "1" }))).toEqual({ ok: true, value: { name: null, sortOrder: 1, on: [], off: [] } });
   ```

   m) replace the lines
   ```text
     it("refuses a missing user, no offered key, a malformed key, a tick that was not offered and too many keys", () => {
       expect(parsePermissionsForm(perms(["VIEW_LEADS"], [], ""))).toEqual({ ok: false });
       expect(parsePermissionsForm(perms([], []))).toEqual({ ok: false });
       expect(parsePermissionsForm(perms(["view_leads"], []))).toEqual({ ok: false });
       expect(parsePermissionsForm(perms(["VIEW_LEADS"], ["MANAGE_PERMISSIONS"]))).toEqual({ ok: false });
       expect(parsePermissionsForm(perms(Array.from({ length: PERMISSIONS_MAX + 1 }, (_, i) => `KEY_${i}`), []))).toEqual({ ok: false });
   ```
   with
   ```text

     it("refuses a custom group without a name, a long name, a place out of range and a malformed change", () => {
       for (const bad of [{ name: "", sortOrder: "1" }, { name: "x".repeat(61), sortOrder: "1" }, { name: "A", sortOrder: "1001" }, { name: "A", sortOrder: "-1" }])
         expect(parseFeatureGroupForm(form(bad))).toEqual({ ok: false });
       expect(parseFeatureGroupForm(changesOf(["nope"], { name: "A", sortOrder: "1" }))).toEqual({ ok: false });
   ```

   n) replace the lines
   ```text
   describe("planPermissionChanges", () => {
     const s = (key: string, over: Partial<{ effective: boolean; fromRole: boolean }> = {}) => ({ key, effective: false, fromRole: false, ...over });
     const all = new Set(["A_KEY", "B_KEY", "C_KEY", "D_KEY"]);
     const keys = [...all];
     it("grants a ticked key no role carries and denies an unticked key a role carries", () => {
       expect(planPermissionChanges([s("A_KEY"), s("B_KEY", { effective: true, fromRole: true })], all, keys, ["A_KEY"], new Map(), new Map())).toEqual([
         { op: "grant", key: "A_KEY", effect: "grant" },
         { op: "grant", key: "B_KEY", effect: "deny" },
       ]);
   ```
   with
   ```text
   describe("parseListValueForm", () => {
     const choice = (over: Record<string, string> = {}) =>
       form({ list: "lead_source", code: "walk_in", name: "Walk-in", shown: "Walk-in", label: "Walk in", original: "Walk in", sortOrder: "3", isActive: "on", ...over });
     const saved = (over: Record<string, string> = {}) => parseListValueForm(choice(over));

     it("reads a renamed choice, its place and whether it is offered", () => {
       expect(saved({ name: " Came to the office ", sortOrder: "7" })).toEqual({ ok: true, value: { list: "lead_source", code: "walk_in", label: "Came to the office", sortOrder: 7, isActive: true } });
       expect(parseListValueForm(form({ list: "lead_source", code: "walk_in", name: "Other", shown: "Walk-in", label: "Walk in", original: "Walk in", sortOrder: "3" }))).toMatchObject({ ok: true, value: { isActive: false } });
   ```

   o) replace the lines
   ```text
     it("lifts a live deny instead of adding a grant when a role carries the key", () => {
       expect(planPermissionChanges([s("A_KEY", { fromRole: true })], all, keys, ["A_KEY"], new Map(), new Map([["A_KEY", "d1"]]))).toEqual([{ op: "revoke", grantId: "d1" }]);
   ```
   with
   ```text

     it("keeps the stored name when the shown translation is unchanged, so moving a choice never renames it", () => {
       expect(saved({ name: "زيارة", shown: "زيارة", sortOrder: "9" })).toMatchObject({ ok: true, value: { label: "Walk in", sortOrder: 9 } });
   ```

   p) replace the lines
   ```text
     it("lifts a live deny and adds a grant when no role carries the key", () => {
       expect(planPermissionChanges([s("A_KEY")], all, keys, ["A_KEY"], new Map(), new Map([["A_KEY", "d1"]]))).toEqual([
         { op: "revoke", grantId: "d1" },
         { op: "grant", key: "A_KEY", effect: "grant" },
       ]);
   ```
   with
   ```text

     it("returns to the built-in name when the name is cleared, and refuses that for the company's own choice", () => {
       expect(saved({ name: "", label: "Came to the office", shown: "Came to the office" })).toMatchObject({ ok: true, value: { label: "Walk in" } });
       expect(saved({ name: "", original: "" })).toEqual({ ok: false });
   ```

   q) replace the lines
   ```text
     it("ends a live grant, and also denies when a role still carries the key", () => {
       const grants = new Map([["A_KEY", "g1"], ["B_KEY", "g2"]]);
       expect(planPermissionChanges([s("A_KEY", { effective: true }), s("B_KEY", { effective: true, fromRole: true })], all, keys, [], grants, new Map())).toEqual([
         { op: "revoke", grantId: "g1" },
         { op: "revoke", grantId: "g2" },
         { op: "grant", key: "B_KEY", effect: "deny" },
       ]);
   ```
   with
   ```text

     it("reads a new choice without a code", () => {
       expect(parseListValueForm(form({ list: "record_tag", name: "VIP family", sortOrder: "", isActive: "on" }))).toEqual({ ok: true, value: { list: "record_tag", code: null, label: "VIP family", sortOrder: 0, isActive: true } });
   ```

   r) replace the lines
   ```text
     it("writes nothing where the tick matches, for keys the caller may not change, or keys the page did not offer", () => {
       expect(planPermissionChanges([s("A_KEY", { effective: true, fromRole: true }), s("C_KEY")], all, keys, ["A_KEY"], new Map(), new Map())).toEqual([]);
       expect(planPermissionChanges([s("D_KEY")], new Set(["A_KEY"]), keys, ["D_KEY"], new Map(), new Map())).toEqual([]);
       expect(planPermissionChanges([s("D_KEY")], all, ["A_KEY"], ["D_KEY"], new Map(), new Map())).toEqual([]);
   ```
   with
   ```text

     it("refuses a list the company does not own, a malformed code, a long name and a place out of range", () => {
       for (const over of <Record<string, string>[]>[{ list: "" }, { list: "approval_status_code" }, { list: "toString" }, { code: "a;drop" }, { name: "x".repeat(81) }, { sortOrder: "-1" }, { sortOrder: "10001" }, { sortOrder: "1.5" }])
         expect(saved(over), JSON.stringify(over)).toEqual({ ok: false });
     });
   });

   describe("parseGroupCode", () => {
     it("reads a code and nothing else", () => {
       expect(parseGroupCode(form({ code: "custom_1f" }))).toBe("custom_1f");
       for (const code of ["", "1a", "a b", "a;drop", "x".repeat(61)]) expect(parseGroupCode(form({ code }))).toBeNull();
   ```

   s) immediately after the lines
   ```text
       expect(parseCompanySettingsForm(form({ ...company, ...over }))).toEqual({ ok: false }),
     );

   ```
   insert
   ```text
     it.each([["", null], [" ", null], ["0", 0], ["12.5", 12.5], ["100", 100], ["100.00", 100]])("reads the lowest markup %j", (markup, value) =>
       expect(parseMinimumMarkup(form({ markup }))).toEqual({ ok: true, value }),
     );
     it.each(["-1", "100.01", "101", "1.234", "1e2", "NaN", "ten"])("refuses the lowest markup %j", (markup) => expect(parseMinimumMarkup(form({ markup }))).toEqual({ ok: false }));

   ```

   The resulting file's Git blob is 92741496bc79c9bb90b410b122cd9fa2e9548250.

95. Check whether `apps/web/src/lib/crm-forms.ts` contains `export type Parsed<T> = { ok: true; value: T } | { ok: false };`; if so record Already Applied when its Git blob is e6ae417764a7a479078257bb3d291563400c57b9, and otherwise stop and report. Otherwise make exactly these 16 edits (the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { MAX_INSTALMENTS } from "./instalments";
   ```
   insert
   ```text
   import { type CompanyList, isCompanyList } from "./labels";
   ```

   b) replace the line
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "failed";
   ```
   with
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "failed";
   ```

   c) replace the line
   ```text
   type Parsed<T> = { ok: true; value: T } | { ok: false };
   ```
   with
   ```text
   export type Parsed<T> = { ok: true; value: T } | { ok: false };
   ```

   d) replace the lines
   ```text
   /** The most leads one distribution sends: one page of the inbox. */
   export const DISTRIBUTE_MAX = 25;
   ```
   with
   ```text
   /** The most records one send touches: one page of the inbox. */
   export const BATCH_MAX = 25;

   /** The ticked rows (`row`) of a bulk form, each `id|what the page showed of it`; null when none, too many or malformed. */
   function tickedRows(fields: ListFields, size: number) {
     const rows = new Map<string, string[]>();
     for (const value of fields.getAll("row")) {
       const parts = typeof value === "string" ? value.trim().toLowerCase().split("|") : [];
       if (parts.length !== size || !isUuid(parts[0])) return null;
       rows.set(parts[0], parts);
     }
     return rows.size > 0 && rows.size <= BATCH_MAX ? [...rows.values()] : null;
   }

   /**
    * Several leads handed to one person. Each ticked row is `lead|handler the page showed` (empty when none), so every lead
    * keeps parseAssignForm's rule: taking one from its handler needs a reason.
    */
   export function parseBulkAssignForm(fields: Fields & ListFields): Parsed<AssignInput[]> {
     const rows = tickedRows(fields, 2);
     const assigneeId = uuid(fields, "assignee");
     const why = reason(fields);
     if (!rows || !assigneeId || !why.ok) return { ok: false };
     if (rows.some(([, current]) => current && (!isUuid(current) || !why.value))) return { ok: false };
     return { ok: true, value: rows.map(([leadId, current]) => ({ leadId, current: current || null, assigneeId, reason: why.value })) };
   }
   ```

   e) replace the line
   ```text
     if (ids.length === 0 || ids.length > DISTRIBUTE_MAX || !ids.every(isUuid)) return { ok: false };
   ```
   with
   ```text
     if (ids.length === 0 || ids.length > BATCH_MAX || !ids.every(isUuid)) return { ok: false };
   ```

   f) immediately after the lines
   ```text
     return { ok: true, value: { taskId, current, ownerId, reason: why.value, back: backPath(fields) } };
   }

   ```
   insert
   ```text
   /**
    * Several tasks completed, cancelled or handed over at once. Each ticked row is `task|status|owner` as the page showed
    * them; `do` is `status:<code>` or `owner:<person>`. Every task keeps the rules its own form has.
    */
   export type BulkTaskInput = Omit<TaskMoveInput, "back"> | Omit<TaskAssignInput, "back">;

   export function parseBulkTaskForm(fields: Fields & ListFields): Parsed<BulkTaskInput[]> {
     const rows = tickedRows(fields, 3);
     const [what, target = ""] = text(fields, "do").split(":");
     const why = reason(fields);
     if (!rows || !why.ok) return { ok: false };
     if (what === "status" && rows.every(([, from]) => Object.hasOwn(TASK_MOVES, from) && TASK_MOVES[from].includes(target))) {
       return { ok: true, value: rows.map(([taskId, from]) => ({ taskId, from, to: target, reason: why.value })) };
     }
     if (what === "owner" && isUuid(target) && rows.every(([, , current]) => isUuid(current))) {
       return { ok: true, value: rows.map(([taskId, , current]) => ({ taskId, current, ownerId: target.toLowerCase(), reason: why.value })) };
     }
     return { ok: false };
   }

   ```

   g) replace the line
   ```text
   export type FinanceReviewInput = { bookingId: string; approvalId: string; decision: FinanceDecision; reason: string | null };
   ```
   with
   ```text
   export type FinanceReviewInput = { bookingId: string; approvalId: string; decision: FinanceDecision; reason: string | null; seen: string };

   /** What a finance approval was looking at: the price, the cost (when the reader may see it) and the currency. */
   export function priceSeen(item: { selling_amount: number | string; cost_amount: number | string | null; currency_code: string }) {
     return [Number(item.selling_amount).toFixed(2), item.cost_amount === null ? "-" : Number(item.cost_amount).toFixed(2), item.currency_code].join("/");
   }
   ```

   h) replace the line
   ```text
     return { ok: true, value: { bookingId, approvalId, decision, reason: why.value } };
   ```
   with
   ```text
     return { ok: true, value: { bookingId, approvalId, decision, reason: why.value, seen: text(fields, "seen") } };
   ```

   i) replace the lines
   ```text
   /**
    * One member's permission ticks (SPEC-356 G20): the keys the page offered as changeable and the ones left ticked. A key
    * is SCREAMING_SNAKE as permissions.key holds it; repeats collapse; a ticked key the page did not offer is refused.
    */
   export type PermissionsInput = { userId: string; offered: string[]; ticked: string[] };
   const PERMISSION_KEY = /^[A-Z][A-Z0-9_]{1,63}$/;
   export const PERMISSIONS_MAX = 200;
   ```
   with
   ```text
   /** Features to switch on and to switch off, each named once. */
   export type FeatureChanges = { on: string[]; off: string[] };
   const FEATURE_CHANGES_MAX = 1000;
   ```

   j) replace the lines
   ```text
   export function parsePermissionsForm(fields: Fields & ListFields): Parsed<PermissionsInput> {
     const userId = uuid(fields, "userId");
     const list = (name: string) => [...new Set(fields.getAll(name).map((v) => (typeof v === "string" ? v.trim() : "")))];
     const offered = list("offered");
     const ticked = list("perm");
     if (!userId || offered.length === 0 || offered.length > PERMISSIONS_MAX) return { ok: false };
     if (![...offered, ...ticked].every((k) => PERMISSION_KEY.test(k))) return { ok: false };
     if (!ticked.every((k) => offered.includes(k))) return { ok: false };
     return { ok: true, value: { userId, offered, ticked } };
   ```
   with
   ```text
   /** Ticks the page changed, each "KEY:on" or "KEY:off"; null when one is malformed or a key is asked for both ways. */
   function featureChanges(values: readonly string[]): FeatureChanges | null {
     const wanted = new Map<string, string>();
     for (const value of values) {
       const [, key, state] = /^([A-Z][A-Z0-9_]{1,63}):(on|off)$/.exec(value) ?? [];
       if (!key || !state || (wanted.get(key) ?? state) !== state) return null;
       wanted.set(key, state);
     }
     const all = (state: string) => [...wanted].flatMap(([key, s]) => (s === state ? [key] : []));
     return { on: all("on"), off: all("off") };
   }

   const changeValues = (fields: ListFields) => fields.getAll("change").map((v) => (typeof v === "string" ? v.trim() : ""));

   /** The company's own switches that changed. */
   export function parseFeatureChanges(fields: ListFields): Parsed<FeatureChanges> {
     const values = changeValues(fields);
     const value = values.length > 0 && values.length <= FEATURE_CHANGES_MAX ? featureChanges(values) : null;
     return value ? { ok: true, value } : { ok: false };
   }

   /** The changed ticks of one or more members, each "<member id>:KEY:on|off", gathered per member. */
   export function parseMemberFeatureChanges(fields: ListFields): Parsed<(FeatureChanges & { userId: string })[]> {
     const values = changeValues(fields);
     if (values.length === 0 || values.length > FEATURE_CHANGES_MAX) return { ok: false };
     const perMember = new Map<string, string[]>();
     for (const value of values) {
       const at = value.indexOf(":");
       const userId = value.slice(0, Math.max(at, 0));
       if (!isUuid(userId)) return { ok: false };
       perMember.set(userId, [...(perMember.get(userId) ?? []), value.slice(at + 1)]);
     }
     const members: (FeatureChanges & { userId: string })[] = [];
     for (const [userId, own] of perMember) {
       const changes = featureChanges(own);
       if (!changes) return { ok: false };
       members.push({ userId, ...changes });
     }
     return { ok: true, value: members };
   ```

   k) replace the lines
   ```text
   /** What a key holds now, as effective_permissions and the live overrides report it. */
   export type PermissionState = { key: string; effective: boolean; fromRole: boolean };
   export type PermissionChange = { op: "revoke"; grantId: string } | { op: "grant"; key: string; effect: "grant" | "deny" };
   ```
   with
   ```text
   const GROUP_CODE = /^[A-Za-z][\w-]{0,59}$/;

   /** A group's code from a hidden field, or null when it is not one. */
   export function parseGroupCode(fields: Fields) {
     const code = text(fields, "code");
     return code && GROUP_CODE.test(code) ? code : null;
   }
   ```

   l) replace the lines
   ```text
    * The override writes that turn the current state into the ticked one, only for keys the caller may change (re-read on
    * the server, never trusted from the form) and only where the tick differs from what the member holds. Ticking lifts a
    * live deny, then adds a grant unless a role already carries the key; unticking ends a live grant, then denies a key a
    * role still carries. The writes are idempotent, so a retry after a partial failure converges on the same state.
   ```
   with
   ```text
    * A feature group: its name and place, and the features ticked into or out of it. `shown` is the translated name of a
    * built-in group the company never renamed: sent back unchanged it stays translated (name null).
   ```

   m) replace the lines
   ```text
   export function planPermissionChanges(
     state: readonly PermissionState[],
     changeable: ReadonlySet<string>,
     offered: readonly string[],
     ticked: readonly string[],
     grantIds: ReadonlyMap<string, string>,
     denyIds: ReadonlyMap<string, string>,
   ): PermissionChange[] {
     const wanted = new Set(ticked);
     const changes: PermissionChange[] = [];
     for (const p of state) {
       if (!changeable.has(p.key) || !offered.includes(p.key)) continue;
       const want = wanted.has(p.key);
       if (want === p.effective) continue;
       const denyId = denyIds.get(p.key);
       const grantId = grantIds.get(p.key);
       if (want) {
         if (denyId) changes.push({ op: "revoke", grantId: denyId });
         if (!p.fromRole && !grantId) changes.push({ op: "grant", key: p.key, effect: "grant" });
       } else {
         if (grantId) changes.push({ op: "revoke", grantId });
         if (p.fromRole && !denyId) changes.push({ op: "grant", key: p.key, effect: "deny" });
       }
     }
     return changes;
   ```
   with
   ```text
   export type FeatureGroupInput = FeatureChanges & { name: string | null; sortOrder: number };
   export function parseFeatureGroupForm(fields: Fields & ListFields): Parsed<FeatureGroupInput> {
     const name = text(fields, "name");
     const shown = text(fields, "shown");
     const sortOrder = whole(fields, "sortOrder", 0, 1000);
     const values = changeValues(fields);
     const changes = values.length <= FEATURE_CHANGES_MAX ? featureChanges(values) : null;
     if ((!name && !shown) || (name && name.length > 60) || sortOrder === undefined || !changes) return { ok: false };
     return { ok: true, value: { name: name && name !== shown ? name : null, sortOrder: sortOrder ?? 0, ...changes } };
   }

   /**
    * One choice of a company list (save_list_value); no code adds one. A choice still under its translated name (`shown`)
    * is sent back with the name the database holds (`label`), and a cleared name goes back to the original.
    */
   export type ListValueInput = { list: CompanyList; code: string | null; label: string; sortOrder: number; isActive: boolean };
   export function parseListValueForm(fields: Fields): Parsed<ListValueInput> {
     const list = text(fields, "list");
     const value = code(fields, "code");
     const name = line(fields, "name", 80);
     const sortOrder = whole(fields, "sortOrder", 0, 10000);
     if (!list || !isCompanyList(list) || value === undefined || name === undefined || sortOrder === undefined) return { ok: false };
     const label = name === null ? line(fields, "original", 80) : name === text(fields, "shown") ? line(fields, "label", 80) : name;
     if (!label) return { ok: false };
     return { ok: true, value: { list, code: value, label, sortOrder: sortOrder ?? 0, isActive: flag(fields, "isActive") } };
   ```

   n) replace the lines
   ```text
     "cost and selling amounts must be non-negative",
     "execution blocked",
   ```
   with
   ```text
     "cost and selling amounts must be non-negative",
   ```

   o) immediately after the line
   ```text
     if (/needs a pilgrimage category|price cap for category|^price above the/.test(message)) return "priceCap";
   ```
   insert
   ```text
     // The finance gate and the company minimum price: a service neither starts nor completes without its approval.
     if (message.startsWith("execution blocked")) return "needsApproval";
   ```

   p) immediately after the lines
   ```text
     return { ok: true, value: { logo, licenceNumber, expiryDays, paymentDays, quotationDays } };
   }

   ```
   insert
   ```text
   /** The lowest markup over cost, in percent with at most two decimals; null when empty: no rule. 0 means never below cost. */
   export function parseMinimumMarkup(fields: Fields): Parsed<number | null> {
     const value = text(fields, "markup");
     if (!value) return { ok: true, value: null };
     return /^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100 ? { ok: true, value: Number(value) } : { ok: false };
   }

   ```

   The resulting file's Git blob is e6ae417764a7a479078257bb3d291563400c57b9.

96. Check whether `apps/web/src/lib/crm-params.ts` contains `export function pageRange(page: number, size = PAGE_SIZE) {`; if so record Already Applied when its Git blob is a2150214516a4378c3c65c2773efba71ddd28139, and otherwise stop and report. Otherwise make exactly these 2 edits (the page address parsers), each matched once, and change nothing else:

   a) replace the lines
   ```text
   export function pageRange(page: number) {
     const from = (page - 1) * PAGE_SIZE;
     return { from, to: from + PAGE_SIZE - 1 };
   ```
   with
   ```text
   export function pageRange(page: number, size = PAGE_SIZE) {
     const from = (page - 1) * size;
     return { from, to: from + size - 1 };
   ```

   b) replace the line
   ```text
   function plainDate(value: Raw) {
   ```
   with
   ```text
   export function plainDate(value: Raw) {
   ```

   The resulting file's Git blob is a2150214516a4378c3c65c2773efba71ddd28139.

97. Check whether `apps/web/src/lib/crm.ts` contains `export const getCustomerCredit = cache(async (customerId: string) => {`; if so record Already Applied when its Git blob is c11c5f30832ec20b6f1f67b726e80dc3336d3243, and otherwise stop and report. Otherwise make exactly these 19 edits (the CRM reads under row security), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { countryList } from "./countries";
   ```
   with
   ```text
   import { type Entry, isRecordKind, type LogFilter, RECORD_KINDS, type RecordKind } from "./activity";
   import { countryList } from "./countries";
   import { type Feature, type FeatureGroup, OTHER_GROUP } from "./features";
   import { COMPANY_LISTS, type CompanyList, isCompanyList, orderedCodes } from "./labels";
   ```

   b) replace the lines
   ```text
   import { REMINDER_KINDS } from "@/lib/crm-forms";
   import { everyRow } from "@/lib/rows";
   import { getHeldKeys, getPermissionKeys, getSession, getStaff } from "@/lib/dal";
   import { managesMember, managesRole, managesUnit, reaches } from "@/lib/reach";
   ```
   with
   ```text
   import { priceSeen, REMINDER_KINDS } from "@/lib/crm-forms";
   import { everyRow, MOST_ROWS, PAGE_ROWS } from "@/lib/rows";
   import { getHeldKeys, getPermissionKeys, getSession, getStaff } from "@/lib/dal";
   import { coversKey, managesMember, managesRole, managesUnit, reaches } from "@/lib/reach";
   ```

   c) immediately after the lines
   ```text
       actors: await actorNames(events.map((e) => e.actor_user_id)),
     };
   });

   ```
   insert
   ```text
   /**
    * What the customer owes against the credit limit, or null when the caller may not read it: the database refuses a
    * customer outside the caller's branches (42501), and a booking of such a customer is still theirs to open.
    */
   export const getCustomerCredit = cache(async (customerId: string) => {
     const supabase = await database();
     const { data, error } = await supabase.rpc("customer_credit", { p_customer_id: customerId }).maybeSingle();
     if (error?.code === "42501") return null;
     if (error) fail("credit", error);
     return data?.may_view ? data : null;
   });

   ```

   d) immediately after the lines
   ```text
   type LeadForControls = { id: string; lead_status_code: string; assigned_user_id: string | null };

   ```
   insert
   ```text
   /** The active people a lead may be handed to. */
   export async function getLeadAssignees() {
     const { data, error } = await (await database()).from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
     if (error) fail("staff", error);
     return data;
   }

   ```

   e) replace the lines
   ```text
     let assignees: { id: string; full_name: string; email: string | null }[] = [];
     if (mayAssign || mayReassign) {
       const { data, error } = await supabase.from("users").select("id, full_name, email").eq("is_active", true).order("full_name").order("email");
       if (error) fail("staff", error);
       assignees = data;
     }
   ```
   with
   ```text
     const assignees = mayAssign || mayReassign ? await getLeadAssignees() : [];
   ```

   f) replace the line
   ```text
   /** Active catalog codes of the given types in catalog order, each code once (a tenant row and a shared row may share a code). */
   ```
   with
   ```text
   /** Active catalog codes of the given types in the company's order, each once: a company's own row speaks for the built-in one. */
   ```

   g) replace the lines
   ```text
       .select("catalog_type_code, code, tenant_id, sort_order")
       .in("catalog_type_code", types)
       .eq("is_active", true)
       .order("sort_order")
       .order("code");
     if (error) fail("the catalog", error);
     const byType = new Map<string, string[]>(types.map((t) => [t, []]));
     for (const row of data) {
       const codes = byType.get(row.catalog_type_code);
       if (codes && !codes.includes(row.code)) codes.push(row.code);
     }
     return byType;
   ```
   with
   ```text
       .select("catalog_type_code, code, tenant_id, sort_order, is_active")
       .in("catalog_type_code", types);
     if (error) fail("the catalog", error);
     return orderedCodes(data, types);
   ```

   h) immediately after the lines
   ```text
     return data?.approval_status_code ?? null;
   }

   ```
   insert
   ```text
   /** The price and cost a finance request stands for now, as the caller sees them, or null when they cannot be read. */
   export async function getApprovalPrice(id: string) {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const request = await supabase.from("approval_requests").select("item:booking_items!approval_requests_booking_item_id_fkey(id, selling_amount, currency_code)").eq("id", id).maybeSingle();
     const item = request.data?.item;
     if (!item) return null;
     const profit = await supabase.from("booking_item_profit").select("cost_amount").eq("booking_item_id", item.id).maybeSingle();
     if (profit.error) return null;
     return priceSeen({ ...item, cost_amount: profit.data?.cost_amount ?? null });
   }

   ```

   i) replace the line
   ```text
     "id, full_name, email, is_active, auth_user_id, grants:user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)), placements:user_branch_assignments!user_branch_assignments_user_id_fkey(is_primary, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(name))";
   ```
   with
   ```text
     "id, full_name, email, is_active, auth_user_id, grants:user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)), placements:user_branch_assignments!user_branch_assignments_user_id_fkey(is_primary, ends_at, branch:branches!user_branch_assignments_branch_id_fkey(id, name))";
   ```

   j) replace the line
   ```text
       branch: u.placements.find((p) => p.is_primary && p.ends_at === null)?.branch?.name ?? null,
   ```
   with
   ```text
       branch: u.placements.find((p) => p.is_primary && p.ends_at === null)?.branch ?? null,
   ```

   k) replace the lines
   ```text
   /** Whether the viewer may tick a key (G20): in the plan, held by the viewer, not platform-only. The database still decides. */
   function mayChangePermission(p: MemberPermission, viewerKeys: ReadonlySet<string>) {
     return p.planAllows && viewerKeys.has(p.key) && !PLATFORM_KEYS.has(p.key);
   ```
   with
   ```text
   /**
    * Whether the viewer may tick a key (G20): in the plan, not switched off for the company, theirs to give (coversKey),
    * not platform-only. The database still decides.
    */
   export function mayChangePermission(p: { key: string; planAllows: boolean; companyOff: boolean }, mayGive: (key: string) => boolean) {
     return p.planAllows && !p.companyOff && mayGive(p.key) && !PLATFORM_KEYS.has(p.key);
   ```

   l) replace the line
   ```text
   async function memberPermissions(id: string): Promise<MemberPermission[]> {
   ```
   with
   ```text
   /** The keys some role in use carries. */
   const carriedKeys = (roles: Awaited<ReturnType<typeof listRoles>>) => new Set(roles.flatMap((r) => (r.isActive ? r.permissions.map((p) => p.key) : [])));

   /** One member's permissions; without an id the caller's own, which everyone may read. */
   async function memberPermissions(id?: string): Promise<MemberPermission[]> {
   ```

   m) replace the lines
   ```text
   /**
    * What the permissions form needs to save (G20), read fresh at the save: the member's permissions, the keys the viewer
    * may change, and the id of each live override (grant or deny) by key, which revoke_user_permission takes.
    */
   export async function getPermissionSaveState(id: string) {
     if (!isUuid(id)) return null;
     const now = new Date().toISOString();
     const [rows, keys, overrides] = await Promise.all([
       memberPermissions(id),
       getPermissionKeys(),
       (await database())
         .from("user_permission_grants")
         .select("id, effect, permission:permissions!user_permission_grants_permission_id_fkey(key)")
         .eq("user_id", id)
         .eq("is_active", true)
         .lte("starts_at", now)
         .or(`ends_at.is.null,ends_at.gt.${now}`),
     ]);
     if (overrides.error) fail("the member's permission overrides", overrides.error);
     const grantIds = new Map<string, string>();
     const denyIds = new Map<string, string>();
     for (const o of overrides.data) {
       const key = o.permission?.key;
       if (key) (o.effect === "deny" ? denyIds : grantIds).set(key, o.id);
     }
     return { permissions: rows, changeable: new Set(rows.filter((p) => mayChangePermission(p, keys)).map((p) => p.key)), grantIds, denyIds };
   ```
   with
   ```text
   /** The keys a member can use now, as the database computes them: what copying their access offers for review. */
   export async function getUsableKeys(id: string) {
     return (await memberPermissions(id)).filter((p) => p.effective).map((p) => p.key);
   }

   /**
    * What the caller can use and why not the rest. Only a holder of the features key may read the company's switches, so a
    * switched-off feature is told by what is left: held, in the plan, and still not usable.
    */
   export async function getMyAccess(mayReadFeatures: boolean) {
     const [rows, catalog] = await Promise.all([memberPermissions(), mayReadFeatures ? getFeatures() : null]);
     const placed = new Map(catalog?.features.map((f) => [f.key, f.group]));
     return {
       groups: catalog?.groups ?? [],
       permissions: rows
         .filter((p) => p.effective || !PLATFORM_KEYS.has(p.key))
         .map((p) => ({ ...p, group: placed.get(p.key) ?? (p.group || OTHER_GROUP), companyOff: (p.grant || p.fromRole) && !p.deny && p.planAllows && !p.effective, mayChange: false })),
     };
   }

   /** The features a company can use, with the group each is listed under, and the groups in the company's order. */
   export const getFeatures = cache(async (): Promise<{ features: Feature[]; groups: FeatureGroup[] }> => {
     const supabase = await database();
     const [catalog, groups] = await Promise.all([supabase.rpc("feature_catalog"), supabase.rpc("feature_group_list")]);
     if (catalog.error || groups.error) fail("the features", catalog.error || groups.error);
     return {
       features: catalog.data.map((f) => ({
         key: f.permission_key,
         builtIn: f.built_in_group,
         group: f.group_code,
         isOn: f.is_enabled,
         canSwitchOff: f.can_switch_off,
         planAllows: f.plan_allows,
       })),
       groups: groups.data.filter((g) => g.is_active).map((g) => ({ code: g.code, name: g.name, sortOrder: g.sort_order, isBuiltIn: g.is_built_in })),
     };
   });

   /** A choice of a company list. `original` is the built-in name behind it, or null for one the company added. */
   export type ListValue = { list: CompanyList; code: string; label: string; original: string | null; sortOrder: number; isActive: boolean };

   /** Every choice of the lists a company can word itself, in its own order. */
   export async function getLists(): Promise<ListValue[]> {
     const supabase = await database();
     const [values, builtIn] = await Promise.all([
       supabase.rpc("list_values"),
       supabase.from("catalog_values").select("catalog_type_code, code, label").is("tenant_id", null).in("catalog_type_code", Object.keys(COMPANY_LISTS)),
     ]);
     if (values.error || builtIn.error) fail("the lists", values.error || builtIn.error);
     const originals = new Map(builtIn.data.map((v) => [`${v.catalog_type_code}.${v.code}`, v.label]));
     return values.data.flatMap((v) =>
       isCompanyList(v.list_code)
         ? [{ list: v.list_code, code: v.code, label: v.label, original: originals.get(`${v.list_code}.${v.code}`) ?? null, sortOrder: v.sort_order, isActive: v.is_active }]
         : [],
     );
   }

   type Database = Awaited<ReturnType<typeof database>>;
   type Named = { id: string; name: string | null; /** The record whose page shows it, when that is another one. */ shownOn?: string };
   type NameRead = (supabase: Database, ids: string[]) => PromiseLike<{ data: Named[] | null; error: unknown }>;

   const byCustomer = (rows: { id: string; customer: { full_name: string } | null }[] | null) => rows?.map((r) => ({ id: r.id, name: r.customer?.full_name ?? null })) ?? null;

   /** How a record of each kind is called, read under RLS: a record the reader may not see stays unnamed and unlinked. */
   const NAMES: Partial<Record<RecordKind, NameRead>> = {
     customer: (db, ids) => db.from("customers").select("id, name:full_name").in("id", ids),
     lead: (db, ids) => db.from("leads").select("id, name:title").in("id", ids),
     quotation: (db, ids) => db.from("quotations").select("id, name:quotation_number").in("id", ids),
     booking: (db, ids) => db.from("bookings").select("id, name:booking_reference").in("id", ids),
     booking_item: async (db, ids) => {
       const { data, error } = await db.from("booking_items").select("id, booking:bookings(id, booking_reference)").in("id", ids);
       return { data: data?.map((r) => ({ id: r.id, name: r.booking?.booking_reference ?? null, shownOn: r.booking?.id })) ?? null, error };
     },
     invoice: (db, ids) => db.from("invoices").select("id, name:invoice_number").in("id", ids),
     receipt: (db, ids) => db.from("receipts").select("id, name:receipt_number").in("id", ids),
     complaint: (db, ids) => db.from("complaints").select("id, name:title").in("id", ids),
     service_request: (db, ids) => db.from("service_requests").select("id, name:title").in("id", ids),
     document: (db, ids) => db.from("documents").select("id, name:title").in("id", ids),
     supplier: (db, ids) => db.from("suppliers").select("id, name").in("id", ids),
     user: (db, ids) => db.from("users").select("id, name:full_name").in("id", ids),
     branch: (db, ids) => db.from("branches").select("id, name").in("id", ids),
     department: (db, ids) => db.from("departments").select("id, name").in("id", ids),
     passenger: (db, ids) => db.from("passengers").select("id, name:full_name").in("id", ids),
     task: (db, ids) => db.from("tasks").select("id, name:title").in("id", ids),
     marketing_campaign: (db, ids) => db.from("marketing_campaigns").select("id, name:campaign_name").in("id", ids),
     conversation: async (db, ids) => {
       const { data, error } = await db.from("conversations").select("id, customer:customers(full_name)").in("id", ids);
       return { data: byCustomer(data), error };
     },
     refund: async (db, ids) => {
       const { data, error } = await db.from("refunds").select("id, customer:customers(full_name)").in("id", ids);
       return { data: byCustomer(data), error };
     },
     payment: (db, ids) => db.from("payments").select("id, name:reference_number").in("id", ids),
     company_asset: (db, ids) => db.from("company_assets").select("id, name").in("id", ids),
     financial_account: (db, ids) => db.from("financial_accounts").select("id, name").in("id", ids),
     feature_group: (db, ids) => db.from("feature_groups").select("id, name").in("id", ids),
     tenant_feature: async (db, ids) => {
       const { data, error } = await db.from("tenant_features").select("id, feature:permissions(key)").in("id", ids);
       return { data: data?.map((r) => ({ id: r.id, name: r.feature?.key ?? null })) ?? null, error };
     },
   };

   /** The records a request may name at once: their ids travel in its address. */
   const NAMES_AT_ONCE = 100;

   /** The records some entries are about, by id: each one's name, and its page when it has one. */
   async function recordsOf(entries: { entity_type: string; entity_id: string | null }[]) {
     const supabase = await database();
     const ids = new Map<RecordKind, Set<string>>();
     for (const { entity_type: kind, entity_id: id } of entries) {
       if (id && isRecordKind(kind)) ids.set(kind, (ids.get(kind) ?? new Set()).add(id));
     }
     const records = new Map<string, { name: string | null; href: string | null }>();
     await Promise.all(
       [...ids].map(async ([kind, set]) => {
         const read = NAMES[kind];
         if (!read) return;
         const all = [...set];
         for (let at = 0; at < all.length; at += NAMES_AT_ONCE) {
           const { data, error } = await read(supabase, all.slice(at, at + NAMES_AT_ONCE));
           if (error || !data) fail("the records of the activity log", error);
           const path = RECORD_KINDS[kind];
           for (const r of data) records.set(r.id, { name: r.name, href: path ? `${path}/${r.shownOn ?? r.id}` : null });
         }
       }),
     );
     return records;
   }

   export type ActivityRow = Entry & { seq: number; created_at: string; actor_user_id: string | null; actor_name: string | null; entity_id: string | null };

   /** Entries on one page of the activity log. */
   const LOG_PAGE = 50;

   /** The log's own read, newest first: the database checks the key and keeps to the caller's company. */
   async function activityRows(filter: LogFilter, limit: number): Promise<ActivityRow[]> {
     const { data, error } = await (await database()).rpc("activity_log", {
       p_user_id: filter.person,
       p_event_type_code: filter.event,
       p_entity_type: filter.kind,
       p_from: filter.from,
       p_to: filter.to,
       p_before: filter.before,
       p_limit: limit,
     });
     if (error) fail("the activity log", error);
     return data;
   }

   /** One page of the activity log, what its records are called, and where the older entries start (null when there are none). */
   export async function getActivity(filter: LogFilter) {
     const read = await activityRows(filter, LOG_PAGE + 1);
     const rows = read.slice(0, LOG_PAGE);
     return { rows, records: await recordsOf(rows), older: read.length > LOG_PAGE ? rows[LOG_PAGE - 1].seq : null };
   }

   /** Every entry the filter matches, for the file; null when there are more than one file may hold, so a part never passes for the whole. */
   export async function getAllActivity(filter: LogFilter) {
     const rows: ActivityRow[] = [];
     for (let before = filter.before; ; before = rows[rows.length - 1].seq) {
       const read = await activityRows({ ...filter, before }, PAGE_ROWS);
       rows.push(...read);
       if (rows.length > MOST_ROWS) return null;
       if (read.length < PAGE_ROWS) return { rows, records: await recordsOf(rows) };
     }
   }

   /** The kinds of event the log's filter offers. */
   export const getEventTypes = async () => (await catalogCodes(["event_type"])).get("event_type") ?? [];

   /** People across the features table at once: few enough to read side by side. */
   export const MEMBERS_PER_PAGE = 8;

   /**
    * The active members by name, a few at a time, each with the features they can use now and whether the viewer may
    * change them (reach.ts). The database decides every change again.
    */
   export async function listMemberFeatures({ page, q }: { page: number; q: string | null }) {
     const supabase = await database();
     const viewer = await getStaff();
     if (!viewer) return { members: [], total: 0, mayGive: () => false };
     let query = supabase
       .from("users")
       .select(
         "id, full_name, grants:user_role_assignments!user_role_assignments_user_id_fkey(scope_type, branch_id, department_id, is_active, starts_at, ends_at, role:roles!user_role_assignments_role_id_fkey(code)), placements:user_branch_assignments!user_branch_assignments_user_id_fkey(branch_id, department_id, ends_at)",
         { count: "exact" },
       )
       .eq("is_active", true);
     if (q) query = query.or(ilikeAny(["full_name", "email"], q));
     const { from, to } = pageRange(page, MEMBERS_PER_PAGE);
     const [{ data, count, error }, mine, held, roles] = await Promise.all([
       query.order("full_name").order("id").range(from, to),
       roleGrants(viewer.id),
       getHeldKeys(),
       listRoles(),
     ]);
     if (error) fail("the members", error);
     const now = Date.now();
     const manager = { id: viewer.id, grants: mine };
     const carried = carriedKeys(roles);
     const members = await Promise.all(
       data.map(async (u) => ({
         id: u.id,
         name: u.full_name,
         reached: reaches(manager, u.id, {
           grants: u.grants.filter((g) => live(g, now)).map(roleGrant),
           placements: u.placements
             .filter((p) => p.ends_at === null || Date.parse(p.ends_at) > now)
             .map((p) => ({ scope: "branch" as const, branchId: p.branch_id, departmentId: p.department_id })),
         }),
         on: (await memberPermissions(u.id)).filter((p) => p.effective).map((p) => p.key),
       })),
     );
     return { members, total: count ?? 0, mayGive: (key: string) => coversKey(manager, held, carried, key) };
   ```

   n) replace the lines
   ```text
     const [viewer, keys, held, options, user, grants, placements, roles, structure] = await Promise.all([
       getStaff(),
       getPermissionKeys(),
   ```
   with
   ```text
     const [viewer, held, options, user, grants, placements, roles, structure] = await Promise.all([
       getStaff(),
   ```

   o) replace the line
   ```text
     let permissions: (MemberPermission & { mayChange: boolean })[] | null = null;
   ```
   with
   ```text
     let permissions: (MemberPermission & { companyOff: boolean; mayChange: boolean })[] | null = null;
     let featureGroups: FeatureGroup[] = [];
   ```

   p) replace the line
   ```text
       permissions = (await memberPermissions(id)).map((p) => ({ ...p, mayChange: reached && mayChangePermission(p, keys) }));
   ```
   with
   ```text
       const [rows, catalog] = await Promise.all([memberPermissions(id), getFeatures()]);
       const features = new Map(catalog.features.map((f) => [f.key, f]));
       const carried = carriedKeys(roles);
       featureGroups = catalog.groups;
       permissions = rows.map((p) => {
         const feature = features.get(p.key);
         const row = { ...p, group: feature?.group ?? (p.group || OTHER_GROUP), companyOff: feature ? !feature.isOn : false };
         return { ...row, mayChange: reached && mayChangePermission(row, (key) => coversKey(manager, held, carried, key)) };
       });
   ```

   q) immediately after the line
   ```text
       permissions,
   ```
   insert
   ```text
       featureGroups,
   ```

   r) replace the lines
   ```text
   /** The company's branding and reminder days; a company that saved none has the database's defaults. */
   export const getCompanySettings = cache(async () => {
     const { data, error } = await (await database()).from("tenant_settings").select("logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days").maybeSingle();
   ```
   with
   ```text
   /** The company's branding, reminder days and lowest markup (null: no rule); a company that saved none has the database's defaults. */
   export const getCompanySettings = cache(async () => {
     const { data, error } = await (await database()).from("tenant_settings").select("logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days, minimum_markup_percent").maybeSingle();
   ```

   s) immediately after the line
   ```text
       quotationDays: data?.quotation_lead_days ?? 2,
   ```
   insert
   ```text
       minimumMarkup: data?.minimum_markup_percent ?? null,
   ```

   The resulting file's Git blob is c11c5f30832ec20b6f1f67b726e80dc3336d3243.

98. Check whether `apps/web/src/lib/csv-export.ts` contains `export const noExport = (reason: string, status: 403 | 404 | 422 = 403) => new Response(reason, { status, headers: NO_STORE });`; if so record Already Applied when its Git blob is 77f2f537884c883d218a686974aab284c549f72d, and otherwise stop and report. Otherwise make exactly this one edit (the shared parts of every CSV export), each matched once, and change nothing else:

   a) replace the lines
   ```text
   /** No file, and why: the caller lacks the key (403) or the record is not theirs to see (404). */
   export const noExport = (reason: string, status: 403 | 404 = 403) => new Response(reason, { status, headers: NO_STORE });
   ```
   with
   ```text
   /** No file, and why: the caller lacks the key (403), the record is not theirs to see (404) or the file would be too long (422). */
   export const noExport = (reason: string, status: 403 | 404 | 422 = 403) => new Response(reason, { status, headers: NO_STORE });
   ```

   The resulting file's Git blob is 77f2f537884c883d218a686974aab284c549f72d.

99. Check whether `apps/web/src/lib/messages.test.ts` contains `* capability group (Modules.<group>) and a permission (Permissions.<key>) by the catalog the admin pages list. */`; if so record Already Applied when its Git blob is 6eea2361788613297ba277eb0e963e2f4cbfef0d, and otherwise stop and report. Otherwise make exactly this one edit (the message coverage unit tests), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * capability group (Modules.<group>) by the permission catalog the admin pages list. */
   const FROM_THE_DATABASE = ["Crm.write.signal.", "Modules."];
   ```
   with
   ```text
    * capability group (Modules.<group>) and a permission (Permissions.<key>) by the catalog the admin pages list. */
   const FROM_THE_DATABASE = ["Crm.write.signal.", "Modules.", "Permissions."];
   ```

   The resulting file's Git blob is 6eea2361788613297ba277eb0e963e2f4cbfef0d.

100. Check whether `apps/web/src/lib/reach.test.ts` contains `describe("coversKey", () => {`; if so record Already Applied when its Git blob is 5a058f574cc81deefc935d53ddd3a84a4821814d, and otherwise stop and report. Otherwise make exactly these 2 edits (the database reach and access rule unit tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type Manager, managesMember, managesRole, managesUnit, type Position, reaches, type RoleGrant, type Unit } from "./reach";
   ```
   with
   ```text
   import { coversKey, type Manager, managesMember, managesRole, managesUnit, type Position, reaches, type RoleGrant, type Unit } from "./reach";
   ```

   b) immediately after the lines
   ```text
       expect(managesUnit(who("e", holds("employee", branch("cairo"))), branch("cairo"))).toBe(false);
     });
   });

   ```
   insert
   ```text
   describe("coversKey", () => {
     const carried = new Set(["CREATE_LEAD", "VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA", "VIEW_DEPARTMENT_RECORDS", "ISSUE_BOOKING"]);
     it("is a key one holds, or one that a wider key includes", () => {
       const keys = new Set(["CREATE_LEAD", "VIEW_BRANCH_DATA"]);
       expect(coversKey(cairoManager, keys, carried, "CREATE_LEAD")).toBe(true);
       expect(coversKey(cairoManager, keys, carried, "VIEW_DEPARTMENT_RECORDS")).toBe(true);
       expect(coversKey(cairoManager, keys, carried, "VIEW_ALL_BRANCHES")).toBe(false);
       expect(coversKey(owner, new Set(["VIEW_ALL_BRANCHES"]), carried, "ISSUE_BOOKING")).toBe(false);
     });
     it("leaves a key no role carries to whoever runs the whole company", () => {
       expect(coversKey(owner, new Set(), carried, "ACCESS_API_FULL")).toBe(true);
       expect(coversKey(ceo, new Set(), carried, "ACCESS_API_FULL")).toBe(true);
       expect(coversKey(cairoManager, new Set(), carried, "ACCESS_API_FULL")).toBe(false);
     });
   });

   ```

   The resulting file's Git blob is 5a058f574cc81deefc935d53ddd3a84a4821814d.

101. Check whether `apps/web/src/lib/reach.ts` contains `export const coversKey = (manager: Manager, keys: ReadonlySet<string>, carried: ReadonlySet<string>, key: string) =>`; if so record Already Applied when its Git blob is 8f605727c36e97503ec46d4dc385a58c1a26c78d, and otherwise stop and report. Otherwise make exactly these 2 edits (the access reach rules), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     VIEW_DEPARTMENT_QUEUE: ["VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA"],
   };

   ```
   insert
   ```text
   const includesKey = (keys: ReadonlySet<string>, key: string) => keys.has(key) || (WIDER[key] ?? []).some((wider) => keys.has(wider));

   /**
    * Whether the manager may give someone a key (app.caller_covers_key): one they hold, one a wider key of theirs includes,
    * or, for whoever runs the whole company, one that no role carries and so nobody could hold first.
    */
   export const coversKey = (manager: Manager, keys: ReadonlySet<string>, carried: ReadonlySet<string>, key: string) =>
     includesKey(keys, key) || (!carried.has(key) && topRank(manager.grants) >= 4);

   ```

   b) replace the line
   ```text
     return role.keys.every((key) => keys.has(key) || (WIDER[key] ?? []).some((wider) => keys.has(wider)));
   ```
   with
   ```text
     return role.keys.every((key) => includesKey(keys, key));
   ```

   The resulting file's Git blob is 8f605727c36e97503ec46d4dc385a58c1a26c78d.

102. Check whether `apps/web/e2e/control.spec.ts` contains `async function enrol(page: Page, who: "controller" | "curator") {`; if so record Already Applied when its Git blob is 882e564abf2e8b91618141b3fb69e3f0709365f6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the features, lists and activity log end-to-end tests), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { readdirSync, readFileSync } from "node:fs";
   import type { Page } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { COMPANY_LISTS } from "../src/lib/labels";
   import { expect, test } from "./fixtures";
   import { as, sql, unique, userId, writeError } from "./staff";
   import { closeNav, expectAccessible, freshCode, navLink, signIn } from "./support";

   // F4: the control panel. Its accounts are CEOs of Sinai Trips (high risk, so TOTP is enrolled inline and each account
   // signs in once, in one test). Every write is read back from the database, and a refused one never says it was saved.
   const F = en.Features;
   const PATH = "/en/app/admin/features";
   const L = en.Lists;
   const LOG = en.Activity;

   async function enrol(page: Page, who: "controller" | "curator") {
     await signIn(page, "en", accountEmail(test.info().project.name, who), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);
   }

   test("the lists a company may word itself are the ones the database lets it change", () => {
     const lists = sql("select code from public.catalog_types where ownership_type = 'tenant_extendable_system' and is_active").split(/\r?\n/).sort();
     expect(Object.keys(COMPANY_LISTS).sort()).toEqual(lists);
   });

   test("every event the company can record has a name in both languages", () => {
     const codes = sql("select code from public.catalog_values where catalog_type_code = 'event_type' and is_active").split(/\r?\n/);
     for (const messages of [en, ar]) expect(codes.filter((code) => !Object.hasOwn(messages.Crm.event, code))).toEqual([]);
   });

   /** Every feature a company can switch: the platform keeps its own two, about the subscription. */
   const switchable = () =>
     sql("select key from public.permissions where is_active and key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT') order by key collate \"C\"").split(/\r?\n/);

   test("every permission the app asks for exists, and every feature has a name in both languages", () => {
     const asked = new Set(
       readdirSync("src", { recursive: true, encoding: "utf8" })
         .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|database\.types/.test(file))
         .flatMap((file) => [...readFileSync(`src/${file}`, "utf8").matchAll(/"([A-Z]+(?:_[A-Z]+)+)"/g)].map(([, key]) => key)),
     );
     // The reading itself works: a page whose keys it missed would pass here without a check.
     expect(asked.size).toBeGreaterThan(50);
     const features = switchable();
     expect([...asked].filter((key) => !features.includes(key)).sort()).toEqual(["MANAGE_SUBSCRIPTION", "REVIEW_SUBSCRIPTION_PAYMENT"]);
     for (const messages of [en, ar]) expect(features.filter((key) => !Object.hasOwn(messages.Permissions, key))).toEqual([]);
   });

   test("a seller sees who to ask, and nothing to change", async ({ page }) => {
     await as(page, "seller");
     for (const [path, answer] of [["lists", L.noAccess], ["lists?list=lead_source", L.noAccess], ["activity", LOG.noAccess]]) {
       await page.goto(`/en/app/admin/${path}`);
       await expect(page.getByText(answer)).toBeVisible();
       await expect(page.getByRole("main").getByRole("form")).toHaveCount(0);
       await expect(page.getByTestId("activity-entry")).toHaveCount(0);
       await expectAccessible(page);
     }
     const file = await page.request.get("/en/app/export/activity");
     expect(file.status()).toBe(403);
     expect(await file.text()).toBe(LOG.noAccess);
     for (const view of ["", "?view=company", "?view=groups"]) {
       await page.goto(PATH + view);
       await expect(page.getByText(F.noAccess)).toBeVisible();
       await expect(page.getByRole("main").getByRole("checkbox")).toHaveCount(0);
     }
     await expectAccessible(page);
   });

   test("a manager gives one feature or a whole group, switches a feature off for the company, and arranges the groups", async ({ page }) => {
     test.setTimeout(300_000);
     await enrol(page, "controller");
     const tenant = sql(`select tenant_id from public.users where id = '${userId("controller")}'`);
     const save = page.getByRole("button", { name: F.save, exact: true });
     const status = page.getByRole("main").getByRole("status");

     // A person of this test's own, with no role: every feature starts off.
     const name = unique("Hany Adel");
     await page.goto("/en/app/admin/users/new");
     const form = page.getByRole("form", { name: en.Admin.newMember });
     await form.locator("#fullName").fill(name);
     await form.locator("#email").fill(`member-${randomUUID().slice(0, 8)}@example.test`);
     await form.getByRole("button", { name: en.Admin.createMember, exact: true }).click();
     await expect(page).toHaveURL(/\/en\/app\/admin\/users\/[0-9a-f-]{36}$/);
     const member = page.url().split("/").pop()!;
     const grants = (where = "true") =>
       sql(
         `select coalesce(string_agg(p.key || ':' || g.effect, ',' order by p.key), '') from public.user_permission_grants g join public.permissions p on p.id = g.permission_id where g.user_id = '${member}' and g.is_active and ${where}`,
       );

     await test.step("people", async () => {
       await (await navLink(page, en.Nav.adminFeatures)).click();
       await expect(page).toHaveURL(new RegExp(`${PATH}$`));
       await expect(page.getByRole("heading", { level: 1 })).toHaveText(F.title);
       await closeNav(page);
       const search = page.getByRole("search", { name: F.search });
       await search.locator("#q").fill(unique("Nobody"));
       await search.getByRole("button", { name: F.find }).click();
       await expect(page.getByText(F.noMembers)).toBeVisible();
       await search.locator("#q").fill(name);
       await search.getByRole("button", { name: F.find }).click();
       const table = page.getByRole("form", { name: F.table });
       await expect(table.getByRole("columnheader", { name })).toBeVisible();
       await expect(table.getByRole("columnheader")).toHaveCount(2);
       await expect(save).toBeDisabled();

       // One feature inside a group: the group's own tick is then half on.
       const crm = table.locator('tbody[data-group="CRM"]');
       const group = crm.getByRole("checkbox", { name: F.groupCell.replace("{group}", en.Modules.CRM).replace("{name}", name) });
       const one = crm.locator('[data-permission="CREATE_CUSTOMER"]').getByRole("checkbox");
       await expect(one).toHaveCount(0);
       await crm.getByRole("button", { name: F.open.replace("{group}", en.Modules.CRM) }).click();
       await expect(one).not.toBeChecked();
       await one.check();
       await expect(group).toHaveJSProperty("indeterminate", true);
       await expect(status).toHaveText("1 change not saved");
       await expectAccessible(page);
       await save.click();
       await expect(status).toHaveText(F.saved);
       expect(grants()).toBe("CREATE_CUSTOMER:grant");

       // The whole group at once, then all of it back.
       await group.click();
       await expect(group).toBeChecked();
       await save.click();
       await expect(status).toHaveText(F.saved);
       const size = sql("select count(*) from public.permissions where capability_group = 'CRM' and is_active");
       expect(sql(`select count(*) from public.user_permission_grants g join public.permissions p on p.id = g.permission_id where g.user_id = '${member}' and g.is_active and g.effect = 'grant' and p.capability_group = 'CRM'`)).toBe(size);
       await page.reload();
       await expect(group).toBeChecked();
       await group.click();
       await expect(group).not.toBeChecked();
       await save.click();
       await expect(status).toHaveText(F.saved);
       expect(grants()).toBe("");
     });

     await test.step("a refused save keeps its ticks and does not say saved", async () => {
       const crm = page.getByRole("form", { name: F.table }).locator('tbody[data-group="CRM"]');
       await crm.getByRole("button", { name: F.open.replace("{group}", en.Modules.CRM) }).click();
       const one = crm.locator('[data-permission="CREATE_CUSTOMER"]').getByRole("checkbox");
       await one.check();
       // Their own authority is withdrawn while the page is open: the database refuses the save.
       const me = userId("controller");
       sql(
         `insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect) select '${tenant}', '${me}', id, 'deny' from public.permissions where key = 'MANAGE_PERMISSIONS'`,
       );
       await save.click();
       await expect(writeError(page)).toBeVisible();
       await expect(status).toHaveText("1 change not saved");
       await expect(one).toBeChecked();
       expect(grants()).toBe("");
       sql(`delete from public.user_permission_grants where user_id = '${me}' and effect = 'deny'`);
     });

     await test.step("the company", async () => {
       // One key per project, since both projects share the company; no other test uses either key.
       const key = test.info().project.name === "desktop" ? "ACCESS_API_READ_ONLY" : "ACCESS_API_FULL";
       const isOn = () => sql(`select f.is_enabled from public.tenant_features f join public.permissions p on p.id = f.permission_id where f.tenant_id = '${tenant}' and p.key = '${key}'`);
       await page.getByRole("link", { name: F.company, exact: true }).click();
       await expect(page).toHaveURL(/view=company$/);
       const company = page.getByRole("form", { name: F.company });
       const box = company.locator(`input[type="checkbox"][value="${key}"]`);
       await expect(company.locator('input[value="MANAGE_PERMISSIONS"]')).toBeDisabled();
       await expect(company.locator('[data-permission="MANAGE_PERMISSIONS"]')).toContainText(F.alwaysOn);
       await expect(box).toBeChecked();
       // Every feature has its switch, and only the three that keep the company manageable are held on.
       const ticks = company.locator('[data-permission] input[type="checkbox"]');
       const shown = await ticks.evaluateAll((boxes) => boxes.map((box) => ({ key: (box as HTMLInputElement).value, held: (box as HTMLInputElement).disabled })));
       expect(shown.map(({ key }) => key).sort()).toEqual(switchable());
       expect(shown.filter(({ held }) => held).map(({ key }) => key).sort()).toEqual(["MANAGE_PERMISSIONS", "MANAGE_TENANT_SETTINGS", "MANAGE_USERS"]);
       await expectAccessible(page);
       await box.uncheck();
       await save.click();
       await expect(status).toHaveText(F.saved);
       expect(isOn()).toBe("f");
       await page.goto(`${PATH}?q=${encodeURIComponent(name)}`);
       const api = page.locator('tbody[data-group="API"]');
       await api.getByRole("button", { name: F.open.replace("{group}", en.Modules.API) }).click();
       await expect(api.locator(`[data-permission="${key}"]`)).toContainText(F.offForCompany);
       await expect(api.locator(`[data-permission="${key}"]`).getByRole("checkbox")).toBeDisabled();
       await page.goto(`${PATH}?view=company`);
       await expect(box).not.toBeChecked();
       await box.check();
       await save.click();
       await expect(status).toHaveText(F.saved);
       expect(isOn()).toBe("t");
     });

     await test.step("the groups", async () => {
       const key = test.info().project.name === "desktop" ? "ACCESS_API_READ_ONLY" : "ACCESS_API_FULL";
       const title = unique("Integrations");
       await page.goto(`${PATH}?view=groups`);
       await expect(page.locator('a[data-group="CRM"]')).toBeVisible();
       await expectAccessible(page);
       const add = page.getByRole("form", { name: F.newGroup });
       await add.locator("#new-group-name").fill(title);
       await add.getByRole("button", { name: F.addGroup }).click();
       await expect(page).toHaveURL(/view=groups&group=custom_/);
       const code = new URL(page.url()).searchParams.get("group")!;
       const edit = page.getByRole("form", { name: F.editGroup.replace("{group}", title) });
       await edit.locator(`input[type="checkbox"][value="${key}"]`).check();
       await save.click();
       await expect(status).toHaveText(F.saved);
       const home = () => sql(`select coalesce(f.group_code, p.capability_group) from public.tenant_features f join public.permissions p on p.id = f.permission_id where f.tenant_id = '${tenant}' and p.key = '${key}'`);
       expect(home()).toBe(code);
       await page.goto(`${PATH}?view=groups`);
       await expect(page.locator(`a[data-group="${code}"]`)).toContainText(title);
       await expect(page.locator(`a[data-group="${code}"]`)).toContainText("1 feature");

       // Taking the group away sends its feature home.
       await page.locator(`a[data-group="${code}"]`).click();
       await page.getByRole("form", { name: F.removeGroup }).getByRole("button", { name: F.removeGroup }).click();
       await expect(page).toHaveURL(/view=groups$/);
       await expect(page.locator(`a[data-group="${code}"]`)).toHaveCount(0);
       expect(home()).toBe("API");
     });

     await test.step("Arabic", async () => {
       await page.goto(`/ar/app/admin/features?q=${encodeURIComponent(name)}`);
       await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
       await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Features.title);
       await expect(page.getByRole("columnheader", { name })).toBeVisible();
       await expectAccessible(page);
     });

     await test.step("in Glass, no row shows through the save bar or the fixed first column", async () => {
       await page.evaluate(() => (document.documentElement.dataset.theme = "glass"));
       const pinned = page.locator("main form .sticky");
       expect(await pinned.count()).toBeGreaterThan(1);
       // A colour with an alpha is written with a slash, or as rgba().
       for (const ground of await pinned.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundColor))) {
         expect(ground).not.toMatch(/\/|rgba/);
       }
     });
   });

   test("a manager words a list the company's way, and reads who changed what in the activity log", async ({ page }) => {
     test.setTimeout(300_000);
     await enrol(page, "curator");
     const me = userId("curator");
     const tenant = sql(`select tenant_id from public.users where id = '${me}'`);
     const sources = "/en/app/admin/lists?list=lead_source";
     const status = page.getByRole("main").getByRole("status");
     // One built-in source per project, since both projects share the company; no other test reads either name.
     const [builtIn, original] = test.info().project.name === "desktop" ? ["repeat_customer", en.Crm.leadSource.repeat_customer] : ["meta_ads", en.Crm.leadSource.meta_ads];
     // A run that stopped half way leaves its own word in force; this project's source starts with the built-in one.
     sql(
       `update public.catalog_values v set label = b.label from public.catalog_values b where v.tenant_id = '${tenant}' and b.tenant_id is null and v.catalog_type_code = 'lead_source' and b.catalog_type_code = v.catalog_type_code and b.code = v.code and v.code = '${builtIn}'`,
     );
     const choice = (code: string) => page.locator(`form[data-choice="${code}"]`);
     const stored = (code: string) =>
       sql(`select label, sort_order, is_active from public.catalog_values where tenant_id = '${tenant}' and catalog_type_code = 'lead_source' and code = '${code}'`);
     /** What a seller is offered as the source of a new lead, in order. */
     const offered = async () => {
       await page.goto("/en/app/leads/new?customer=none");
       await expect(page.locator("#leadSource")).toBeVisible();
       return (await page.locator("#leadSource option").allTextContents()).map((label) => label.trim());
     };
     const recorded = () => Number(sql(`select count(*) from public.events where actor_user_id = '${me}' and event_type_code = 'list_value_changed'`));
     const earlier = recorded();
     const renamed = unique("Came back");
     const own = unique("Travel fair");
     let code = "";

     await test.step("the eight lists", async () => {
       await (await navLink(page, en.Nav.adminLists)).click();
       await expect(page).toHaveURL(/\/en\/app\/admin\/lists$/);
       await closeNav(page);
       await expect(page.locator("a[data-list]")).toHaveCount(Object.keys(COMPANY_LISTS).length);
       await expectAccessible(page);
       await page.locator('a[data-list="lead_source"]').click();
       await expect(choice(builtIn).getByLabel(L.name)).toHaveValue(original);
       await expectAccessible(page);
     });

     await test.step("a new name shows where the choice is made, and clearing it brings the original back", async () => {
       await choice(builtIn).getByLabel(L.name).fill(renamed);
       await choice(builtIn).getByRole("button", { name: L.save }).click();
       await expect(status).toHaveText(L.saved);
       expect(stored(builtIn)).toMatch(new RegExp(`^${renamed}\\|\\d+\\|t$`));
       let list = await offered();
       expect(list).toContain(renamed);
       expect(list).not.toContain(original);

       await page.goto(sources);
       await expect(choice(builtIn)).toContainText(L.original.replace("{name}", original));
       await choice(builtIn).getByLabel(L.name).fill("");
       await choice(builtIn).getByRole("button", { name: L.save }).click();
       await expect(status).toHaveText(L.saved);
       await expect(choice(builtIn).getByLabel(L.name)).toHaveValue(original);
       list = await offered();
       expect(list).toContain(original);
       expect(list).not.toContain(renamed);
     });

     await test.step("the company's own choice, in its place", async () => {
       await page.goto(sources);
       const add = page.getByRole("form", { name: L.new });
       await add.getByLabel(L.name).fill(own);
       await add.getByLabel(L.position).fill("0");
       await add.getByRole("button", { name: L.add }).click();
       await expect(status).toHaveText(L.added);
       code = sql(`select code from public.catalog_values where tenant_id = '${tenant}' and catalog_type_code = 'lead_source' and label = '${own}'`);
       expect(code).not.toBe("");
       expect(stored(code)).toBe(`${own}|0|t`);
       await expect(choice(code)).toContainText(L.own);
       const list = await offered();
       expect(list).toContain(own);
       expect(list.indexOf(own)).toBeLessThan(list.indexOf(original));
     });

     await test.step("a name the list already offers is refused, and nothing says it was saved", async () => {
       await page.goto(sources);
       const add = page.getByRole("form", { name: L.new });
       await add.getByLabel(L.name).fill(own);
       await add.getByRole("button", { name: L.add }).click();
       await expect(writeError(page)).toHaveText(L.duplicate);
       await expect(add.getByLabel(L.name)).toHaveValue(own);
       await expect(status).toHaveCount(0);
       expect(sql(`select count(*) from public.catalog_values where tenant_id = '${tenant}' and label = '${own}'`)).toBe("1");
     });

     await test.step("a save the database refuses keeps what was typed", async () => {
       await page.goto(sources);
       // Their own authority is withdrawn while the page is open.
       sql(
         `insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect) select '${tenant}', '${me}', id, 'deny' from public.permissions where key = 'MANAGE_TENANT_SETTINGS'`,
       );
       const before = stored(code);
       await choice(code).getByLabel(L.name).fill(`${own} again`);
       await choice(code).getByRole("button", { name: L.save }).click();
       await expect(writeError(page)).toBeVisible();
       await expect(status).toHaveCount(0);
       expect(stored(code)).toBe(before);
       sql(`delete from public.user_permission_grants where user_id = '${me}' and effect = 'deny'`);
     });

     await test.step("a choice no longer offered leaves the form", async () => {
       await page.goto(sources);
       await choice(code).getByLabel(L.offered).uncheck();
       await choice(code).getByRole("button", { name: L.save }).click();
       await expect(status).toHaveText(L.saved);
       expect(stored(code)).toBe(`${own}|0|f`);
       expect(await offered()).not.toContain(own);
     });

     await test.step("the activity log says who, what, and from what to what", async () => {
       await (await navLink(page, en.Nav.adminActivity)).click();
       await expect(page).toHaveURL(/\/en\/app\/admin\/activity$/);
       await closeNav(page);
       const filters = page.getByRole("form", { name: LOG.filters });
       await filters.getByLabel(LOG.person).selectOption(me);
       await filters.getByLabel(LOG.event).selectOption("list_value_changed");
       await filters.getByRole("button", { name: LOG.show }).click();
       await expect(page).toHaveURL(new RegExp(`person=${me}`));
       const entries = page.getByTestId("activity-entry");
       // Newest first: no longer offered, added, original name back, renamed. The refused saves left nothing.
       expect(recorded()).toBe(earlier + 4);
       await expect(entries).toHaveCount(Math.min(earlier + 4, 50));
       await expect(entries.nth(0)).toContainText(en.Crm.transition.replace("{from}", own).replace("{to}", `${own} (${LOG.notOffered})`));
       await expect(entries.nth(0)).toContainText("Samia Refaat");
       await expect(entries.nth(1)).toContainText(own);
       await expect(entries.nth(3)).toContainText(renamed);
       for (const entry of await entries.all()) await expect(entry).toHaveAttribute("data-event", "list_value_changed");
       await expectAccessible(page);

       const file = await page.request.get((await page.getByTestId("export-csv").getAttribute("href"))!);
       expect(file.status()).toBe(200);
       const rows = (await file.text()).trim().split(/\r?\n/);
       expect(rows).toHaveLength(1 + earlier + 4);
       expect(rows[1]).toContain(`${own} (${LOG.notOffered})`);

       await page.getByRole("link", { name: LOG.clear }).click();
       await expect(page).toHaveURL(/\/en\/app\/admin\/activity$/);
       await expect(filters.getByLabel(LOG.event)).toHaveValue("");
     });

     await test.step("older entries, and back to the newest", async () => {
       // More than one page of a kind no other test records for a list choice, written by the system in this test's own name.
       sql(
         `select app.record_event('${tenant}', 'document_archived', 'catalog_value', (select id from public.catalog_values where tenant_id = '${tenant}' and code = '${code}'), null, null, null, null, '{}'::jsonb) from generate_series(1, 51)`,
       );
       await page.goto("/en/app/admin/activity?event=document_archived&kind=catalog_value");
       const entries = page.getByTestId("activity-entry");
       await expect(entries).toHaveCount(50);
       const seq = async () => Number(await entries.last().getAttribute("data-seq"));
       const last = await seq();
       await page.getByRole("link", { name: LOG.older }).click();
       await expect(page).toHaveURL(new RegExp(`before=${last}`));
       await expect.poll(seq).toBeLessThan(last);
       await page.getByRole("link", { name: LOG.newest }).click();
       await expect(page).not.toHaveURL(/before=/);
       await expect(entries).toHaveCount(50);
     });

     await test.step("Arabic", async () => {
       for (const [path, title] of [["lists", ar.Lists.title], ["lists?list=lead_source", ar.Lists.list.lead_source], [`activity?person=${me}`, ar.Activity.title]]) {
         await page.goto(`/ar/app/admin/${path}`);
         await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
         await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
         await expectAccessible(page);
       }
       await expect(page.getByTestId("activity-entry").first()).toBeVisible();
     });
   });
   ```

   The resulting file's Git blob is 882e564abf2e8b91618141b3fb69e3f0709365f6.

103. Check whether `apps/web/e2e/specimen-passport.txt` contains `/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdC`; if so record Already Applied when its Git blob is 09d2769cb28db25673ad130ce18a80589c7a0bcd, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the synthetic specimen passport picture as text), and change nothing else:

   ```text
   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
   GSnX2q7FV23Tcr6XFVCp+0v0A2ZeCTwzSXalDrdC0+odS3a6Nzdt1ddFNXS6ZUxUoaAsrJSCAAPF
   u4rjqjqXS4fVTB734AQsCBLwee9o7zo6l1xPT5wB6h5ZN+CW7lNy3TXS/stSepQDfgbiQA3wNxIl
   AN+BDyJ9RvgBAhYG7EcsB4CUOlABLwNxKEvACORCG+BvwAhFgkPIh5AoJDyxDyBSQhDyhvgBCwIE
   vAlAN8jfgSigSeGJWSgACQsCOWBQTfI3AQsCEJeBPDARyxHLE8MTwwEcsRyxPA3wAgQsDcRyBSNi
   CwgJPDG5ZRJxIDfI6UN8DfIFhLyBI5YhAUEhYHSsICgnSsIdKwBQSCxywAJvku+AJCOT2xtfo/p/
   5OtPDOT2xvet/wBIGgACNAAA8AAAfT0N9FO3kvM+YPp7bXd07+SESrvhe43yOpZLPqVCHkkeol4G
   /ACFgpIyywsASUJ4KTqXqA34EcieGN8IBCLBNxvkCgkPIh5AoJDyN8gX9CQsDfCE8AI9RDyJQTkB
   usMTwUASVkoJCwBQSOWN8gUkLA3whLwA6Vz7iOWJ4Yn1ARyxHLE8MTwAjljpXIl4G4DpWAN8iEAl
   LzE8MQsBtAJeEa3aU/L7+/8AIzZnhmLVW672muWqYTrpaTbA06dQ69KqKdHeqbohTTCexhuujT29
   Ho9RcpSX27jb228F7/4OrbpqotUU1PdJJwYLelfxN69daqdcKnhIDB2VeobvaeitV00VTQ0/5WSz
   TrNFS6LVq3qLMtpqqKjPc0aeqt36GqYTprUfeTMdGk1OnXd6e/R3U7KuiXSB4pt2dXoK7en/ANJ9
   e9NXlVMwyXr1+mzVTr9KqrP81durw5jxM3y6l6aq1Vcbrqq63cjfqySvS6u9Q7V7UW+7e1Tpoip/
   +xRjvXXR2nart26rqdhwqY8J5PTpv6nWWbtVh2aLMuampe3hsbC0qp1NF2lpU0W+hUwZoXPuQaXZ
   CnT11v79VyrqY1CVPaulqo2qrVSq5UHurR3Ld2u5pb/d9bmqmqnqTeT1Y0lVF537t13brUTEJLhA
   aOivam1Yu9zpqbtKuVueuH44g2ezE73e6qqqjqutfZp/lj/kz6TTvS26qZ6uqt1T6ks6ZWNRcuW6
   mqLm7ojacgY7X/et9T/4dP8Aybm5hps006qu+qt66VTHoZgEvBh1N92FTXC6OpKtvaFky19SpfQk
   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
   jTVUUVXW96lPgebdjtZXKXXqbLplTC8vYDpA1e07tyxobty3VFVK2cGLsjWV6vSTXvcocVeX6gb8
   LAj1NLsnUXNRpHXdfVV1tTHkbjqSUtwuQLDyN+DSp7Sou6qmxp7buqft1rZUm7PIDfCG+DV1naFn
   SfZc13X923Tu2ZrFyuvTqu7b7utqXTMwBk3x+43wcbsXX3bt+5Z1Fbqb3odX+Db01+urtTVW6q26
   KaaelYA3t+BDyaPaWqu0u1ptM4vXnCq/KsmCmrVdnam1TfvO/Zuvpmr+WoDqwIWDW7Trro0F6umr
   pqVOzR70jdeis11VNt202/0Az+HiSV5b+hodjV1XdJU7lTqauVKXuYNRTf1Pa1yxRqa7NNNtVLpA
   62+BvwczS16jTdoLS3b7v0V0dVNTW6OnPACORCNLV9pU2a+5s099ffhRT5eps6d3nZpd9U03I3VP
   ggMkLBTkdtXL7u27Fi5VTUqarlXS42Rv6K67+ktXereqlN+oGwDg9tu6tdS7ddX+nb64nDMPauqr
   1F2iq3W1RRRTU4fm2B9ISFg80S7dO/kji6vQuntGzbV+9F51N/a8PQDuQsCOf3PFmjurVNv7VXSo
   l7tnD1Gor0/bld6X3dLVNXo0B398jfBztdX/ANp6GKtm34eh0gJOUxKyaOp7Si53Gko7+/x4U+rN
   rTU3lYpWoqpqu+bShAZQa2s1djSUTcq+0/CleLMWiq1t+7316LVpr7NuJb5YG8NjzXWrdLrrqSpX
   i2c2vW6jXVO3oKemhOHfqW36AdOEIJR1U0JVTU0obyamr7Sos19zapd2+9lRT5eoG5HIjk1dDTqk
   qq9VXNVfhQltQZdRqrWlt9d6rpXllgZY5Ecs5tq5rNddpuUp6fTpyvzVnSbhTEJZAR6iFg517tG7
   fuOxoKFcr8Hc/lpNzS2btmyqLt53a/F1MDMJRq6zXWdIumqa7r+7bW7Zj0dvWXL3xGpr7umPs2af
   L1A3pG+DxdvW7NDruVqmlebZznqNV2jV0aVOzY87r8avQDpxyWDzQnRRTS26ulRLe7NHU9ovve40
   lPfXvOPu0+rA6ELANXRae/aVVeov1XLle7XlT6HrV6uxpKOq7Vu/CnxbA2Acy1b1euu03bzens0u
   abdL+1V6nRrdFFLqqappXi2B6By69Xe1tbtaCmKFtVeqWy9De0mmWmsq311XHMuqp+LAzA0tX2hR
   Zr7mzS719+FFL8PU86TSX3eWp1d5u5G1FL+zSBvgxajUW9Nb671apX+Tnzq+1PDq0+m/9VYHVhCO
   Txbpps2qaFKppUbmje7QrvXHY0FPeV/zXH92kDoy+GJ4NXRaN6bqruXart2v71TZdZr7Wl+y5ruv
   7tunxZRs9SXi4GxzbWk1GsuU39bU6KU5ps0vZepv3bluzbdy61TQvFsgyETT8GmcvvtT2k+nS9Vj
   T+d1+NXob2l0tGks93bbjxbe8sDORtJpNqX4LJoantFq69Ppae+veceFPqy6TQV0XfidVc72/wCW
   KfQDe2DSSlwkjDq9Xa0lvru1RPgl4s0VZ1XacVX27Gn8ra8avUDqLpqSdMNPzRYMdFFFi0qaYpoo
   Xsjn162/rK3Z0C+ynFV5+C9AOmqqXU6U11LxXmVs1dHoLelmqXcu1ferqe7POt19GlqVqih3L9X3
   aEBs3Ltu3T1V1qlZbPUvyRz7OguXriv6+tV1Lem2vu0nQlAN+EI5ZZ4JuBYWAI5YhAJR4utd3X6M
   9webn4dXowPmwARoAAGMAADpdiv/AFbn9KOadHsX8a5/SCuvKyUEhYKyoJHI34AsHi6l3dW3kz1v
   g83J7urbyYHD7M7W02l0NFm4rjrpnZLk3OyaLld3U6uuiq1TeqXTS/GF5nrsJ/8AZlvbzf8Ak6E8
   Mo5vaPaFdi9TprK/1a/CuvalGTSdm02q+/v1u9ff878vQ2dTp7Wqt9F631L/AAaFFvW9n1pW+rU6
   aY6X96kg2u01/wBnajd/cZz9H2ldt6S1RTobtappS6l4M6PaMvs+/t/IzQ0Pa+js6O1bruNVU0pP
   7LZR1rT67dNTo6XUpafkczs65Tbu9oaiufs3HMKXCOhpr9vVWVdtVN0viDmd7T2X2je79NWL76qa
   0pSZBt6PtXT6y67dtXFUlP2lBs6i1RqLFdqtSqlBzNNqLWq7b72w3VbVnpdUNKZOvKA4fZlq/f1l
   NOo3p0adKnPkdyG/M53Zv8br9v8AxDo7+UAceNR2TcudNp3tLXU6vs+NJ0tLes6iyrtiOmrfZRuc
   +32t3DuWtc3TdpqcRRtUvIy9iW61Yu3HS6Kbtx1U0vBRh7SvvTdr6e73dVyLbXTT4sl27qO1Llm3
   Tpq7VuitV1VV8GbU0/8Abul226Kv+TpdKwBg138Ff/oq/wAHL0Or7Qo0dqm1oVXQqYVU+J1dZROk
   vJUy3Q49jk6LtW3p9JbtVae63SobVIHatVV1WqXXT01NKVPgzn29+37s+VlQbmkv06qwrtNFdCba
   irxNHX9ej19vW026q7bp6K1T4og6pDQ0Osu6zU3KqaKqdPTTCdS3dRtai87Fmq50O50/y0rdgafZ
   /wD3lr/6l/g3NTSvhrv9D/wcfSa2u1rL916S9F6pQo8Ds6jfT3FDl0v/AAUfNXrVa0ekuW5Tu0u3
   V7nU7Pt9z2rqbdMRTboX7Gfsq1S+zbCu0KaZaVS8HJ501FS7a1VTpapdFMONmBi7Xd6nWaKqwqXd
   mrpVXh4GbS19pO+lqaLKt+bp8Tx2t3lGo0l63Zruq3U21SKO1L1ddNPy+8pcS/IDL2xv2Zf9P+TT
   07+C12nq8LWqtpPiqDe7Wtuvs68qaXVU1sktzDq9JVf7JopSau0UKqnhpAOwf4Kr/wDZUa3aVy9V
   rFa1brs6Nv71HhV6s2OwqLlGgi5TVS3W3FSOhXbVyh0VpVUvxTXiB40tuxbs0rT00q35dPmYe1Hq
   qdK3pKU6/PKXBitdn3dLqFVpb3TZqf27VW6/Q6G/BBy+xqdJVT1Ut1an+fvPvJnUaUM09Z2dRqau
   8pfdXl4XKfEz6ei9RYppvXFXcSh1JeJRwbVFVvQW9ZbX2rF5zzTJv6Gum52vqa6XNNVulr2PfZem
   qWguWr9Lp6q6pT80YOxtHf02rvq7RUqEummp+D3AzX/+/tPPh3bicl7da+BUfe7ynp9T32lpblxW
   7+mS7+y5pX5lgwKnU9o6m1VfsOxZsvqip71MDa7UbfZt/b+Q96Cfl9jw/Dp/wZNTbpv6e5ab+/S0
   cy3c7T01laWnSq46V00XOraAMvYS/wCkuf8A7av+DX1NOqfbNz4OqimtWk31YOh2dpatJpVbqqTr
   bdVTWWeKdPdXa9d9p927ap6p8wNbsaivUXK9ZqLvXdX2OmI6Tc7So1FzTOnSXFTX57w2sIx0aW5Z
   7Uqu26ZsXaft7+FRv+HgiDk9kXdJa/0e7dnU/wA3X41fqdWTX1eisaymLtP2l4VrxRk09qqzYpt1
   3HcqpX3qvFgce5raLfa+orrtXLiVPdroUxk2ewbyq0ldqGu7raSa3hmfszTXLFF2q8ouXLjqe87e
   Qsaa5a7T1F1JdzdpTmfMDX1VCu9s26H4VWKl/k5y0ldjsrU13U1U7lNKTwmdqvTXKu1bWpUd3Tbd
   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
   Xdr2oo6/Fgdz9RKNPsvSV6XSKi7V1Vt9T44Nq5cotUOuupU0rxbA9Tgm5zVrdRrbqWip6LKf2rta
   8eEdKcJsBDyIRo6rtFUXO401HfX3/Kt0vU2NHTqKbM6mtVVtz9lbLgDODBqtTZ0tvrvVxPgvN+iN
   bSV6vU31erpVnT+VDW9XqB0JWSShU6aaXVU0kvFs5tzX3dXW7PZ9MpbVXqlsvQDpSiyjxZoqotU0
   119dSW9UeJr6ztC1pn3dKd28/C3T4/qBtysiVk1NDRq26rurrSdXhbpW1Jnv3rWntu5dqpppXmwM
   gOZTe1XaFxPTp6fTp/fa+1V6HSiPNgUHP1HaNVdx2NDT313wdX8tP6mzo7V61ai/dd2upy3jhAZ4
   RI5NfV66zpKf9Rt1v7tC3bMGlWs1F6m/fr7m2vu2qfP1A6G/Al4JcuUWqHXcqVNK8Wzm1arU9oVO
   jRJ27PneqXj6AdOUJWTxZtu1Zpt9dVfSo6qnuzU1XaNNFzuNNR399+S8KfUDfBpaHS36Kqr2pvOu
   5Wvup/Zp9DNqtVZ0lHVdrjCXi/QDODl0UavtGpV3HVp9P4qlP7VXqdJxRTNVUJLxbA9A5lzXXtXW
   7XZ6lL716r7q9Db0el+GtOl3K7lVTmqqp+LA2BKXmaes19rTPopTu3n4UU+Ji02k1F69TqdZX0ul
   zRaocKn1A6EoS/JHi9et6e27l2pUUrJzne1XaT6bPVY03nW19qr0A6il4EZbPFi1Tp7NNqiemlfz
   M0r/AGjXXden0NPe3fN/y0/qB0Np8jFqdXY0tKd64qZ8F5v9DDo9DVZrd+/dqu36lDc7LhGxXp7N
   dym5Xbpqqp8G1MAYdP2jpdTX0W7n2vytQ2bUnK7Qdu5r9LasJO/TXNTp/lXJ1ShPA3wAA3wN8AAN
   8Eb2ezKH4Mg+ZfiCvxZCNAAAxgAAdDsb+Jq/p/5Oeb/Y38VV/SB2iQhvwN+CskLAhYG/A34AQsCF
   gb8EcrdsDj6u18Z2jqaIlWbHSvV7m92Vd77s+zU3uqel/oc3R6K5rqr+qp1Ny113Gl0+aRtdjLuK
   tTo6nLtVym/NMoydsXqqdPTYtP8A1b76EljzM+nqs2HRo6H9uiiemPLJrazQ6q5rqNTp7tunophK
   tTBpU0a9dspVX7Tu93vUqdumfADt3rfe2qrbbpVSiU90crWaW1pK9BbtUwu+3fmzrzw2c7taXf0P
   /wC5EHS6UcnSXbek7S1dOpqVuq5V1U1VbJr1OrDyavaT0tux3mqopuRtSnvLwgNW5ftantrS/D1K
   t0U1ddVPhEHU6llHO7H0Xc0Vai5QqLl3fpS+6sG7qNTY0qpd6tUKpwmwOO7ty32h8T2hYr7tOKGt
   6aDuKumqlNOU90zm9pa/TXNJXZtVq9cuLpppp33N7R26rWktW6/vU0JMow9o6v4XTzQuq7W+mhZY
   7O0q0tl9dXVdrfVXU/NmHVLvO2tLQ/CiiquOTokEqrpppdVVSVK3bb8DlXbj7V1dqmxS+4s19VVx
   +bwh23dp77TWbtbosVObjXml5Gez2l2dSqbVq7Sl4JJNFG5qLqsWLl2rwopbOHoa9cqq9atKrrub
   9TcOODrdoWKr+hvW6J6qqdlk1NL2tpbekopu193coph0OneUQbuj1VGssK7QmvJ0vxTNXV6LV1a7
   4nS3LVP2OmK5HY1Fymxdu1UOlXbjrVL8kZ9R2jpdNU6L13prSl0w2wMWi1d6rUVaXV0qm9SupOnw
   qRO2Ldx27N6ml1qzcVdVK80Y9F3ms7Qetqodu3TT0UKrxq5OoBytX2xo7mjuU01uqqqlpUx5m52b
   S7XZ9mitNNUbrBo02qe0tcq6bap01mr70R3lR1yjhafUaqzq9ZTp9Oryd1tuYg62iu6i9ab1Fnuq
   phKZlHKs66jQ6zVq7avVddxtdNMnQ0Wvta2qqm3au09Kma6YAxan7Xbmkpq+7TRVUvUt/ta3YvO3
   Xp76Sq6erp2ZO1bVyiqxq7FLrrs1faS8XS/E09d2ha19m3Y09F2q46k3T0+AHdXhJwtdprlPaHw1
   urps6tqqpYjxO4lst2c/W0v5tonu19og6FFKooVFKimlQkcu5XV2d2hev3LdVVi8k+qlT0vk6sev
   uYNbeen07rotO5W3FNKyBzKtXR2l2nplYpq6LLdVVVSg2O23NvTr/wDNSZuzdJVp6Krt59V+65re
   OB2tp69RpP8AT/EoqVdKy0UbF7ezWo26WanYrqfZdvfwn/LMNztO7d07tUaO+r9S6d6fsp5k3dBY
   em0duy1vSt/UDW7CU6Op/wD5aieH/wDkELzs/wDJhsXb3Zl27ar0925aqrdVFVumTNoLd3Ua67rb
   tuq2nT0UU1eMAb969bsWncu1KmheLOYu+7Vv266qHb0turqpT8a3k99s0XKq9N02Kr1umrqrpp8z
   1R2lebVPy68lIHR8fJwc3tpKnSWlTSqUrtMI6ZodsWq7umoVul1NXKXCIN6Xg5errWq7UtaeppW7
   P265fi/JHUk1b/Zujv3Xcu2VVW/F9TX+GBNPrXd1l+y+jptx0tPxkvaWqel0ddxL7T+zT6s1NH2Z
   btdo3qnYi3Q07TbZ0b+ntam33d6hV0zMMDm279HZ2hsU26rdVdda6/tT4+LOqq6alNLTT80crX9k
   2Vbt/Daf7XeLqhv7vmdSzZt2Lat2qVTQvBAcnXU37nbNC0tymi53P3nuolnR0VvU27bWru03a52d
   KiEYK7Fx9s0XlQ+7Vp0urmTegCV09VLplqVEryOPd017sil6ixedy31LvKK14nQ1l3VWel6eyry/
   mTcM07tOu7RSs3bC09mU6m3LZR1KWq6FV5VKTn19i6eHVaru263umqvBm+vs0QqXstkc6u/2lqJt
   0aenTp7OuqrwIM/ZWouajSvvHNdup0N5g3N8GHRaanSaem1Q5jdvLyZwOb2Jtb1K/wDzVHRlGn2X
   Yuaem+rtMdV11LfyN0Dm9oNfMdA5/mZ0pNPWae5d1mkuUJdNupurc24WANbXaK3raKablVSVLlQz
   W0Vd3S66rRXbruUdHVRVV4rg9V3O1KLlSp09i5TP2alVG3ue9Fo7tF6rVaqtVXq1EU+FKAx65r5r
   oXO01f4M3azXy2//AEl7R0lWqt0O1WqLturqob8JNW7Z7Q11Csaim3ZtT9uqly6ije0U/B2dt+hf
   4MWs7Os6ytXLnVTWlCqpq8DZa6bXRbqVLSil+MHP6e11T0d5p35d5Dkg99l3LvVf0t2t1uxVCq82
   jF2ror927Reo/wBa3R42W/E29BpPhLVSdXXcrfVXW/NmzDyBq6HW2NRT3dtd3XTs7bUNGTWWqr+n
   qt0XXbqq/mR41OgsaiumupOm5S5VdLhm1AHG0N6nsx9xq7Pdup7XluqvVnYpq6qU6Yafg52Z5u27
   d2h0XaVVS/JmPSaa3pLbot1VOluYbmAObqNLf02serdHxVD3afjR6HS0urtaujqs3E48afNepnlG
   t8FYWqp1NNLpuKZ6dlV6gY+09FXrLKpouul07x5Veph0etpsNaXU21pq1soX2avRnTn1MWosWtTb
   6L1HUuV4Ae6qeqlrqalRKORRau9k3qrjt9/Zqcu4l9un1OtZt0WbVNuiemlQp3PUp7bAY7Got6m2
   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
   gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/2Q==
   ```

   The resulting file's Git blob is 09d2769cb28db25673ad130ce18a80589c7a0bcd.

104. Check whether `apps/web/src/app/[locale]/app/admin/activity/page.tsx` contains `export default function ActivityPage({ params, searchParams }: PageProps<"/[locale]/app/admin/activity">) {`; if so record Already Applied when its Git blob is 5ef6c4f4de12d399eed9ae60b458e2995e6a198d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the activity log screen), and change nothing else:

   ```text
   import { ChevronLeft, ChevronRight, Download, History, Search } from "lucide-react";
   import Form from "next/form";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, When } from "@/components/crm/display";
   import { Button } from "@/components/ui/button";
   import { Input } from "@/components/ui/input";
   import { Label } from "@/components/ui/label";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { getPathname, Link } from "@/i18n/navigation";
   import { changeOf, isRecordKind, logFilter, RECORD_KINDS, reasonOf } from "@/lib/activity";
   import { getLabels } from "@/lib/company-names";
   import { getActivity, getEventTypes, listStaff } from "@/lib/crm";
   import { compactQuery } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { featureLabel } from "@/lib/features";

   const PATH = "/app/admin/activity";

   type Search = Promise<Record<string, string | string[] | undefined>>;

   export default function ActivityPage({ params, searchParams }: PageProps<"/[locale]/app/admin/activity">) {
     return (
       <Page accent="settings">
         <Suspense fallback={<Busy className="h-64 surface" />}>
           <ActivityLog params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   /** The options of one filter, by name in the reader's alphabet. */
   const byLabel = (options: { value: string; label: string }[], locale: string) => options.sort((a, b) => a.label.localeCompare(b.label, locale));

   /** Every entry of the company's log, newest first, narrowed by person, event, kind of record and days. */
   async function ActivityLog({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [query, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Activity" })]);
     const header = <PageHeader icon={History} title={t("title")} description={t("intro")} />;
     if (!keys.has("VIEW_AUDIT_LOG")) {
       return (
         <>
           {header}
           <Empty icon={History}>{t("noAccess")}</Empty>
         </>
       );
     }

     const filter = logFilter(query);
     const [{ rows, records, older }, staff, events, crm, settings, permissions, format] = await Promise.all([
       getActivity(filter),
       listStaff(),
       getEventTypes(),
       getLabels(locale),
       getTranslations({ locale, namespace: "Settings" }),
       getTranslations({ locale, namespace: "Permissions" }),
       getFormatter({ locale }),
     ]);
     const kept = compactQuery({ person: filter.person, event: filter.event, kind: filter.kind, from: filter.from, to: filter.to });
     const choices = [
       { name: "person", label: t("person"), any: t("anyone"), value: filter.person, options: staff.map((p) => ({ value: p.id, label: p.fullName })) },
       { name: "event", label: t("event"), any: t("anyEvent"), value: filter.event, options: events.map((code) => ({ value: code, label: codeLabel(crm, "event", code) ?? code })) },
       { name: "kind", label: t("record"), any: t("anyRecord"), value: filter.kind, options: Object.keys(RECORD_KINDS).map((kind) => ({ value: kind, label: t(`kind.${kind}`) })) },
     ];

     return (
       <>
         {header}
         <Form
           // A new filter starts from its own address, so the fields follow Clear and Back too.
           key={JSON.stringify(kept)}
           action={getPathname({ href: PATH, locale })}
           aria-label={t("filters")}
           data-print="hide"
           className="grid gap-3 surface p-4 sm:grid-cols-2 lg:grid-cols-5"
         >
           {choices.map(({ name, label, any, value, options }) => (
             <div key={name} className="flex min-w-0 flex-col gap-1.5">
               <Label htmlFor={name}>{label}</Label>
               <NativeSelect id={name} name={name} defaultValue={value ?? ""} className="w-full">
                 <NativeSelectOption value="">{any}</NativeSelectOption>
                 {byLabel(options, locale).map((o) => (
                   <NativeSelectOption key={o.value} value={o.value}>
                     {o.label}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </div>
           ))}
           {(["from", "to"] as const).map((name) => (
             <div key={name} className="flex min-w-0 flex-col gap-1.5">
               <Label htmlFor={name}>{t(name)}</Label>
               <Input id={name} name={name} type="date" min="2000-01-01" max="2100-12-31" defaultValue={filter[name]} />
             </div>
           ))}
           <div className="flex flex-wrap gap-2 sm:col-span-full">
             <Button type="submit">
               <Search aria-hidden />
               {t("show")}
             </Button>
             {Object.keys(kept).length ? (
               <Button asChild variant="ghost">
                 <Link href={PATH}>{t("clear")}</Link>
               </Button>
             ) : null}
             <Button asChild variant="outline">
               <a href={getPathname({ href: { pathname: "/app/export/activity", query: kept }, locale })} data-testid="export-csv">
                 <Download aria-hidden />
                 {t("export")}
               </a>
             </Button>
           </div>
         </Form>

         {rows.length ? (
           <ol aria-label={t("list")} className="flex flex-col surface">
             {rows.map((row) => {
               const record = records.get(row.entity_id ?? "");
               const name = record?.name && row.entity_type === "tenant_feature" ? featureLabel(permissions, record.name) : record?.name;
               const { from, to } = changeOf(row, { crm, log: t, settings });
               const reason = reasonOf(row, crm);
               return (
                 <li
                   key={row.seq}
                   data-testid="activity-entry"
                   data-event={row.event_type_code}
                   data-seq={row.seq}
                   className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0"
                 >
                   <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                     <span className="font-medium">{codeLabel(crm, "event", row.event_type_code)}</span>
                     <span className="text-xs text-muted-foreground">
                       <When value={row.created_at} format={format} />
                     </span>
                   </div>
                   <span className="min-w-0 break-words">
                     <span className="text-muted-foreground">{t(isRecordKind(row.entity_type) ? `kind.${row.entity_type}` : "otherRecord")}</span>
                     {name ? (
                       <>
                         {" · "}
                         {record?.href ? (
                           <Link href={record.href} className="font-medium underline-offset-4 hover:underline">
                             <bdi>{name}</bdi>
                           </Link>
                         ) : (
                           <bdi>{name}</bdi>
                         )}
                       </>
                     ) : null}
                   </span>
                   {from && to ? <span>{crm("transition", { from, to })}</span> : to || from ? <bdi>{to ?? from}</bdi> : null}
                   {reason ? <span className="break-words text-muted-foreground">{reason}</span> : null}
                   <span className="text-xs text-muted-foreground">{row.actor_name ? crm("by", { name: row.actor_name }) : crm("system")}</span>
                 </li>
               );
             })}
           </ol>
         ) : (
           <Empty icon={History}>{t("none")}</Empty>
         )}

         {filter.before || older ? (
           <nav aria-label={t("pages")} data-print="hide" className="flex justify-between gap-2">
             {filter.before ? (
               <Button asChild variant="outline" size="sm">
                 <Link href={{ pathname: PATH, query: kept }}>
                   <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
                   {t("newest")}
                 </Link>
               </Button>
             ) : (
               <span />
             )}
             {older ? (
               <Button asChild variant="outline" size="sm">
                 <Link href={{ pathname: PATH, query: { ...kept, before: String(older) } }}>
                   {t("older")}
                   <ChevronRight aria-hidden className="rtl:-scale-x-100" />
                 </Link>
               </Button>
             ) : null}
           </nav>
         ) : null}
       </>
     );
   }
   ```

   The resulting file's Git blob is 5ef6c4f4de12d399eed9ae60b458e2995e6a198d.

105. Check whether `apps/web/src/app/[locale]/app/admin/features/page.tsx` contains `export default function FeaturesPage({ params, searchParams }: PageProps<"/[locale]/app/admin/features">) {`; if so record Already Applied when its Git blob is c41e00fbd232410d4ed9a31876539ad24b5e78b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the features and access screen), and change nothing else:

   ```text
   import { ChevronRight, SlidersHorizontal } from "lucide-react";
   import { notFound } from "next/navigation";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { CompanyFeaturesForm, FeatureGroupForm, MemberFeaturesForm, NewGroupForm, RemoveGroupForm } from "@/components/crm/feature-forms";
   import { FilterLinks } from "@/components/crm/filter-links";
   import { Pagination } from "@/components/crm/pagination";
   import { SearchForm } from "@/components/crm/search-form";
   import { Link } from "@/i18n/navigation";
   import { getFeatures, listMemberFeatures, mayChangePermission, MEMBERS_PER_PAGE } from "@/lib/crm";
   import { pageNumber, searchTerm } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { groupLabel } from "@/lib/features";

   const PATH = "/app/admin/features";
   type Search = Promise<Record<string, string | string[] | undefined>>;

   /**
    * Who can use what: ticks for people side by side, the features the company uses at all, and the groups they are
    * listed in. For holders of MANAGE_PERMISSIONS; the database checks every change again.
    */
   export default function FeaturesPage({ params, searchParams }: PageProps<"/[locale]/app/admin/features">) {
     return (
       <Page accent="settings">
         <Suspense fallback={<Busy className="h-64 surface" />}>
           <Features params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Features({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [search, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Features" })]);
     const header = <PageHeader icon={SlidersHorizontal} title={t("title")} description={t("intro")} />;
     if (!keys.has("MANAGE_PERMISSIONS"))
       return (
         <>
           {header}
           <Empty icon={SlidersHorizontal}>{t("noAccess")}</Empty>
         </>
       );
     const view = search.view === "company" || search.view === "groups" ? search.view : "members";
     return (
       <>
         {header}
         <FilterLinks
           label={t("view")}
           pathname={PATH}
           look="segmented"
           options={(["members", "company", "groups"] as const).map((key) => ({
             key,
             label: t(key),
             query: { view: key === "members" ? undefined : key },
             current: view === key,
           }))}
         />
         {view === "members" ? (
           <Members locale={locale} search={search} />
         ) : view === "company" ? (
           <Company locale={locale} />
         ) : (
           <Groups locale={locale} code={typeof search.group === "string" ? search.group : null} />
         )}
       </>
     );
   }

   async function Members({ locale, search }: { locale: string; search: Awaited<Search> }) {
     const q = searchTerm(search.q);
     const page = pageNumber(search.page);
     const [{ features, groups }, { members, total, mayGive }, t, crm] = await Promise.all([
       getFeatures(),
       listMemberFeatures({ page, q }),
       getTranslations({ locale, namespace: "Features" }),
       getTranslations({ locale, namespace: "Crm" }),
     ]);
     return (
       <>
         <p className="text-sm text-muted-foreground">{t("membersIntro")}</p>
         <SearchForm locale={locale} pathname={PATH} q={q ?? ""} label={t("search")} placeholder={t("search")} submit={t("find")} clear={crm("clear")} />
         {members.length === 0 ? (
           <Empty icon={SlidersHorizontal}>{t("noMembers")}</Empty>
         ) : (
           <MemberFeaturesForm
             key={`${page}:${q ?? ""}`}
             members={members}
             features={features.map((f) => ({ ...f, mayChange: mayChangePermission({ ...f, companyOff: !f.isOn }, mayGive) }))}
             groups={groups}
           />
         )}
         <Pagination t={crm} pathname={PATH} query={{ q: q ?? undefined }} page={page} total={total} size={MEMBERS_PER_PAGE} />
       </>
     );
   }

   async function Company({ locale }: { locale: string }) {
     const [{ features, groups }, t] = await Promise.all([getFeatures(), getTranslations({ locale, namespace: "Features" })]);
     return (
       <>
         <p className="text-sm text-muted-foreground">{t("companyIntro")}</p>
         <CompanyFeaturesForm features={features} groups={groups} />
       </>
     );
   }

   async function Groups({ locale, code }: { locale: string; code: string | null }) {
     const [{ features, groups }, t, m] = await Promise.all([getFeatures(), getTranslations({ locale, namespace: "Features" }), getTranslations({ locale })]);
     if (code !== null) {
       const group = groups.find((g) => g.code === code);
       if (!group) notFound();
       return (
         <>
           <BackLink href={`${PATH}?view=groups`}>{t("backToGroups")}</BackLink>
           <FeatureGroupForm key={group.code} group={group} features={features} groups={groups} />
           {group.isBuiltIn ? null : <RemoveGroupForm code={group.code} />}
         </>
       );
     }
     return (
       <>
         <p className="text-sm text-muted-foreground">{t("groupsIntro")}</p>
         <Surface>
           <ul className="divide-y">
             {groups.map((g) => (
               <li key={g.code}>
                 <Link
                   href={{ pathname: PATH, query: { view: "groups", group: g.code } }}
                   data-group={g.code}
                   className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                 >
                   <span className="min-w-0 flex-1 font-medium">{groupLabel(groups, m, g.code)}</span>
                   <span className="text-sm text-muted-foreground">{t("groupCount", { count: features.filter((f) => f.group === g.code).length })}</span>
                   <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                 </Link>
               </li>
             ))}
           </ul>
         </Surface>
         <NewGroupForm sortOrder={Math.min(1000, Math.max(0, ...groups.map((g) => g.sortOrder)) + 10)} />
       </>
     );
   }
   ```

   The resulting file's Git blob is c41e00fbd232410d4ed9a31876539ad24b5e78b9.

106. Check whether `apps/web/src/app/[locale]/app/admin/lists/page.tsx` contains `export default function ListsPage({ params, searchParams }: PageProps<"/[locale]/app/admin/lists">) {`; if so record Already Applied when its Git blob is df32670abdd3996ac5a52d2fb430ce863c5689ef, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company lists screen), and change nothing else:

   ```text
   import { ChevronRight, ListChecks } from "lucide-react";
   import { notFound } from "next/navigation";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { type Choice, ListValueForm } from "@/components/crm/list-forms";
   import { Link } from "@/i18n/navigation";
   import { getLists } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { COMPANY_LISTS, type CompanyList, isCompanyList } from "@/lib/labels";

   const PATH = "/app/admin/lists";
   type Search = Promise<Record<string, string | string[] | undefined>>;

   /**
    * The lists a company words itself: names, order, its own choices and what is offered. For holders of
    * MANAGE_TENANT_SETTINGS; the database checks every change again.
    */
   export default function ListsPage({ params, searchParams }: PageProps<"/[locale]/app/admin/lists">) {
     return (
       <Page accent="settings">
         <Suspense fallback={<Busy className="h-64 surface" />}>
           <Lists params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Lists({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [{ list }, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Lists" })]);
     if (!keys.has("MANAGE_TENANT_SETTINGS")) {
       return (
         <>
           <PageHeader icon={ListChecks} title={t("title")} description={t("intro")} />
           <Empty icon={ListChecks}>{t("noAccess")}</Empty>
         </>
       );
     }
     if (list === undefined) return <AllLists locale={locale} />;
     if (typeof list !== "string" || !isCompanyList(list)) notFound();
     return <OneList locale={locale} list={list} />;
   }

   async function AllLists({ locale }: { locale: string }) {
     const [values, t] = await Promise.all([getLists(), getTranslations({ locale, namespace: "Lists" })]);
     return (
       <>
         <PageHeader icon={ListChecks} title={t("title")} description={t("intro")} />
         <Surface>
           <ul className="divide-y">
             {(Object.keys(COMPANY_LISTS) as CompanyList[]).map((code) => (
               <li key={code}>
                 <Link
                   href={{ pathname: PATH, query: { list: code } }}
                   data-list={code}
                   className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                 >
                   <span className="min-w-0 flex-1 font-medium">{t(`list.${code}`)}</span>
                   <span className="text-sm text-muted-foreground">{t("inUse", { count: values.filter((v) => v.list === code && v.isActive).length })}</span>
                   <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                 </Link>
               </li>
             ))}
           </ul>
         </Surface>
       </>
     );
   }

   async function OneList({ locale, list }: { locale: string; list: CompanyList }) {
     // The plain translator, not the company's names: the form has to know which name is the translation.
     const [all, t, crm] = await Promise.all([getLists(), getTranslations({ locale, namespace: "Lists" }), getTranslations({ locale, namespace: "Crm" })]);
     const values = all.filter((v) => v.list === list);
     const choices = values.map((v): Choice => {
       const key = `${COMPANY_LISTS[list]}.${v.code}` as Parameters<typeof crm.has>[0];
       const translated = v.original === null ? null : crm.has(key) ? crm(key as Parameters<typeof crm>[0]) : v.original;
       const isRenamed = v.original !== null && v.label !== v.original;
       return {
         code: v.code,
         name: isRenamed || translated === null ? v.label : translated,
         label: v.label,
         original: v.original,
         renamedFrom: isRenamed ? translated : null,
         sortOrder: v.sortOrder,
         isActive: v.isActive,
       };
     });
     return (
       <>
         <BackLink href={PATH}>{t("back")}</BackLink>
         <PageHeader icon={ListChecks} title={t(`list.${list}`)} description={t("hint")} />
         <Surface>
           <ul className="divide-y">
             {choices.map((choice) => (
               <li key={choice.code}>
                 <ListValueForm list={list} choice={choice} />
               </li>
             ))}
           </ul>
         </Surface>
         <Surface>
           <h2 className="px-4 pt-4 font-semibold">{t("new")}</h2>
           <ListValueForm list={list} nextPosition={Math.min(10000, Math.max(0, ...values.map((v) => v.sortOrder)) + 10)} />
         </Surface>
       </>
     );
   }
   ```

   The resulting file's Git blob is df32670abdd3996ac5a52d2fb430ce863c5689ef.

107. Check whether `apps/web/src/components/crm/credit-warning.tsx` contains `export async function CreditWarning({ customerId, locale }: { customerId: string; locale: string }) {`; if so record Already Applied when its Git blob is f8c85795056d32f54a3dc7fa1085f82f54b7454d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer credit warning), and change nothing else:

   ```text
   import { CircleAlert } from "lucide-react";
   import { getFormatter } from "next-intl/server";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { getLabels } from "@/lib/company-names";
   import { getCustomerCredit } from "@/lib/crm";
   import { money } from "./display";

   /**
    * Says that the customer is over the credit limit, where more is about to be sold. Shown only to people who may read the
    * company's figures, and never printed: a quotation or a booking paper goes to the customer.
    */
   export async function CreditWarning({ customerId, locale }: { customerId: string; locale: string }) {
     const [credit, t, format] = await Promise.all([getCustomerCredit(customerId), getLabels(locale), getFormatter({ locale })]);
     if (!credit?.over_limit) return null;
     const currency = credit.credit_limit_currency_code;
     return (
       <Alert variant="destructive" role="status" data-testid="credit-warning" data-print="hide">
         <CircleAlert aria-hidden />
         <AlertDescription>
           <p>{t("creditOver", { exposure: money(format, credit.exposure, currency) ?? "", limit: money(format, credit.credit_limit_amount, currency) ?? "" })}</p>
           {credit.unconvertible_currencies?.length ? <p>{t("unconvertible", { currencies: credit.unconvertible_currencies.join(", ") })}</p> : null}
         </AlertDescription>
       </Alert>
     );
   }
   ```

   The resulting file's Git blob is f8c85795056d32f54a3dc7fa1085f82f54b7454d.

108. Check whether `apps/web/src/components/crm/feature-forms.tsx` contains `function useTicks(save: SaveTicks, isHeld: (id: string) => boolean, proposed: ReadonlyMap<string, boolean> = new Map()) {`; if so record Already Applied when its Git blob is 95c804d955751d7ec716eaf81c827f4fd13c3156, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the features and access forms), and change nothing else:

   ```text
   "use client";

   import { ChevronRight } from "lucide-react";
   import { useFormatter, useLocale, useTranslations } from "next-intl";
   import { type FormEvent, type ReactNode, useActionState, useState } from "react";
   import { addFeatureGroup, type FeatureState, removeFeatureGroup, saveCompanyFeatures, saveFeatureGroup, saveMemberFeatures } from "@/app/actions/admin";
   import { Surface } from "@/components/app/page";
   import { TICK, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { Link } from "@/i18n/navigation";
   import { byGroup, type Feature, type FeatureGroup, featureLabel, groupLabel } from "@/lib/features";
   import { cn } from "cn";

   // Who can use what (F4): the ticks for people, for the whole company and for one group, each one form with one Save.
   // Only the ticks that changed are sent, and the database decides every one of them.

   const FORM = "surface p-4 sm:p-6";

   /** The two forms that open another page post the locale to stay in. */
   const LocaleField = () => <input type="hidden" name="locale" value={useLocale()} />;

   type SaveTicks = (state: FeatureState, formData: FormData) => Promise<FeatureState>;

   /** The ticks of one form: what the database holds, plus what was changed here (or proposed) and is not saved yet. */
   function useTicks(save: SaveTicks, isHeld: (id: string) => boolean, proposed: ReadonlyMap<string, boolean> = new Map()) {
     const [state, action, pending] = useActionState(save, undefined);
     const [answered, setAnswered] = useState(state);
     const [wanted, setWanted] = useState(proposed);
     const [touched, setTouched] = useState(false);
     if (state !== answered) {
       setAnswered(state);
       if (state && "saved" in state) {
         setWanted(new Map());
         setTouched(false);
       }
     }
     const isOn = (id: string) => wanted.get(id) ?? isHeld(id);
     const set = (ids: readonly string[], on: boolean) => setWanted((was) => new Map([...was, ...ids.map((id) => [id, on] as const)]));
     const changes = [...wanted].filter(([id, on]) => on !== isHeld(id));
     const form = {
       action,
       onInput: () => setTouched(true),
       // React empties a form after its action; here that would undo the ticks a refused save has to keep.
       onReset: (e: FormEvent) => e.preventDefault(),
     };
     return { state, pending, touched, isOn, set, changes, form };
   }
   type Ticks = ReturnType<typeof useTicks>;

   /** The changed ticks as posted, how many there are, the answer to the last save, and Save, kept in view. */
   function SaveBar({ ticks, label, always = false }: { ticks: Ticks; label?: string; always?: boolean }) {
     const t = useTranslations("Features");
     const c = useTranslations("Crm.write");
     const hydrated = useHydrated();
     const { state, changes, pending, touched } = ticks;
     const refused = state && "error" in state ? state : undefined;
     const isSaved = state !== undefined && "saved" in state && changes.length === 0 && !touched;
     return (
       <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-3 rounded-lg border pinned p-3 shadow-md md:bottom-4">
         {changes.map(([id, on]) => (
           <input key={id} type="hidden" name="change" value={`${id}:${on ? "on" : "off"}`} />
         ))}
         <WriteAlert error={refused?.error} message={refused?.partly ? t("partly") : undefined} />
         <div className="flex flex-wrap items-center justify-between gap-3">
           <p role="status" className="text-sm text-muted-foreground">
             {isSaved ? t("saved") : t("changes", { count: changes.length })}
           </p>
           <Button type="submit" disabled={!hydrated || pending || (!always && changes.length === 0)}>
             {pending ? c("pending") : (label ?? t("save"))}
           </Button>
         </div>
       </div>
     );
   }

   /** One tick for several: on when all are, half when some are; it changes every one of `ids`. */
   function GroupTick({ ticks, ids, shown, label }: { ticks: Ticks; ids: string[]; shown: string[]; label: string }) {
     const on = shown.filter(ticks.isOn).length;
     const isMixed = on > 0 && on < shown.length;
     return (
       <input
         type="checkbox"
         aria-label={label}
         className={TICK}
         checked={on > 0 && on === shown.length}
         ref={(box) => {
           if (box) box.indeterminate = isMixed;
         }}
         disabled={ids.length === 0}
         onChange={() => ticks.set(ids, !ids.every(ticks.isOn))}
       />
     );
   }

   const useNote = () => {
     const t = useTranslations();
     return (f: { planAllows: boolean; isOn: boolean }) => (!f.planAllows ? t("Admin.notInPlan") : !f.isOn ? t("Features.offForCompany") : null);
   };

   export type MemberTicks = { id: string; name: string; reached: boolean; on: string[] };

   /** People side by side: a row per group with one tick each, opened to its single features. */
   export function MemberFeaturesForm({ members, features, groups }: { members: MemberTicks[]; features: (Feature & { mayChange: boolean })[]; groups: FeatureGroup[] }) {
     const m = useTranslations();
     const t = useTranslations("Features");
     const note = useNote();
     const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
     const held = new Set(members.flatMap((u) => u.on.map((key) => `${u.id}:${key}`)));
     const ticks = useTicks(saveMemberFeatures, (id) => held.has(id));
     const toggle = (code: string) =>
       setOpen((was) => {
         const next = new Set(was);
         if (!next.delete(code)) next.add(code);
         return next;
       });
     const HEAD = "sticky start-0 z-[1] pinned p-3 text-start";
     return (
       <form {...ticks.form} aria-label={t("table")} className="flex flex-col gap-4">
         <Surface
           role="region"
           aria-label={t("table")}
           tabIndex={0}
           className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
         >
           <table className="w-full text-sm">
             <thead>
               <tr className="border-b">
                 <th scope="col" className={cn(HEAD, "min-w-44 font-medium")}>
                   {t("feature")}
                 </th>
                 {members.map((u) => (
                   <th key={u.id} scope="col" className="min-w-24 p-3 text-center align-bottom font-medium">
                     <Link href={`/app/admin/users/${u.id}`} className="underline-offset-4 hover:underline">
                       {u.name}
                     </Link>
                   </th>
                 ))}
               </tr>
             </thead>
             {byGroup(features, groups).map(({ code, rows }) => {
               const group = groupLabel(groups, m, code);
               const isOpen = open.has(code);
               return (
                 <tbody key={code} data-group={code} className="border-b last:border-b-0">
                   <tr className="bg-muted/30">
                     <th scope="row" className={cn(HEAD, "p-0 font-semibold")}>
                       <button
                         type="button"
                         aria-expanded={isOpen}
                         aria-label={t("open", { group })}
                         onClick={() => toggle(code)}
                         className="flex min-h-11 w-full items-center gap-2 p-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                       >
                         <ChevronRight aria-hidden className={cn("size-4 shrink-0 transition-transform", isOpen ? "rotate-90" : "rtl:rotate-180")} />
                         {group}
                       </button>
                     </th>
                     {members.map((u) => (
                       <td key={u.id} className="p-3 text-center align-middle">
                         <GroupTick
                           ticks={ticks}
                           shown={rows.map((f) => `${u.id}:${f.key}`)}
                           ids={u.reached ? rows.filter((f) => f.mayChange).map((f) => `${u.id}:${f.key}`) : []}
                           label={t("groupCell", { group, name: u.name })}
                         />
                       </td>
                     ))}
                   </tr>
                   {isOpen
                     ? rows.map((f) => {
                         const feature = featureLabel(m, f.key);
                         const why = note(f);
                         return (
                           <tr key={f.key} data-permission={f.key} className="border-t">
                             <th scope="row" className={cn(HEAD, "ps-9 font-normal")}>
                               {feature}
                               {why ? <span className="block text-xs text-muted-foreground">{why}</span> : null}
                             </th>
                             {members.map((u) => {
                               const id = `${u.id}:${f.key}`;
                               return (
                                 <td key={u.id} className="p-3 text-center align-middle">
                                   <input
                                     type="checkbox"
                                     className={TICK}
                                     aria-label={t("cell", { feature, name: u.name })}
                                     checked={ticks.isOn(id)}
                                     disabled={!u.reached || !f.mayChange}
                                     onChange={(e) => ticks.set([id], e.target.checked)}
                                   />
                                 </td>
                               );
                             })}
                           </tr>
                         );
                       })
                     : null}
                 </tbody>
               );
             })}
           </table>
         </Surface>
         <SaveBar ticks={ticks} />
       </form>
     );
   }

   /** One feature as a labelled tick with a short note beside it. */
   function FeatureTick({ ticks, id, value, label, note, disabled, checked }: { ticks: Ticks; id: string; value: string; label: string; note: ReactNode; disabled: boolean; checked?: boolean }) {
     return (
       <li data-permission={value} className="flex flex-wrap items-center justify-between gap-x-3">
         <label className={cn("flex min-h-11 items-center gap-3", disabled ? "" : "cursor-pointer")}>
           <input type="checkbox" value={value} className={TICK} checked={checked ?? ticks.isOn(id)} disabled={disabled} onChange={(e) => ticks.set([id], e.target.checked)} />
           {label}
         </label>
         {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
       </li>
     );
   }

   /** What the whole company uses: a feature switched off here is off for everyone, whatever their role. */
   export function CompanyFeaturesForm({ features, groups }: { features: Feature[]; groups: FeatureGroup[] }) {
     const m = useTranslations();
     const t = useTranslations("Features");
     const on = new Set(features.filter((f) => f.isOn).map((f) => f.key));
     const ticks = useTicks(saveCompanyFeatures, (key) => on.has(key));
     return (
       <form {...ticks.form} aria-label={t("company")} className="flex flex-col gap-4">
         <div className="grid gap-3 md:grid-cols-2">
           {byGroup(features, groups).map(({ code, rows }) => {
             const group = groupLabel(groups, m, code);
             return (
               <Surface key={code} data-group={code} className="p-4">
                 <div className="mb-2 flex items-center gap-3 border-b pb-3">
                   <GroupTick
                     ticks={ticks}
                     shown={rows.map((f) => f.key)}
                     ids={rows.filter((f) => f.planAllows && f.canSwitchOff).map((f) => f.key)}
                     label={t("allOf", { group })}
                   />
                   <h2 className="text-sm font-semibold">{group}</h2>
                 </div>
                 <ul className="flex flex-col text-sm">
                   {rows.map((f) => (
                     <FeatureTick
                       key={f.key}
                       ticks={ticks}
                       id={f.key}
                       value={f.key}
                       label={featureLabel(m, f.key)}
                       disabled={!f.canSwitchOff || !f.planAllows}
                       note={!f.planAllows ? m("Admin.notInPlan") : f.canSwitchOff ? null : t("alwaysOn")}
                     />
                   ))}
                 </ul>
               </Surface>
             );
           })}
         </div>
         <SaveBar ticks={ticks} />
       </form>
     );
   }

   function GroupFields({ id, name, sortOrder }: { id: string; name?: string; sortOrder: string | number }) {
     const t = useTranslations("Features");
     return (
       <FieldGroup className="grid gap-4 sm:grid-cols-2">
         <Field>
           <FieldLabel htmlFor={`${id}-name`}>{t("groupName")}</FieldLabel>
           <Input id={`${id}-name`} name="name" defaultValue={name} maxLength={60} required />
         </Field>
         <Field>
           <FieldLabel htmlFor={`${id}-order`}>{t("groupOrder")}</FieldLabel>
           <Input id={`${id}-order`} name="sortOrder" type="number" min={0} max={1000} step={1} defaultValue={sortOrder} required />
         </Field>
       </FieldGroup>
     );
   }

   /** One group: its name, its place, and which features are listed in it. Moving a feature changes nobody's access. */
   export function FeatureGroupForm({ group, features, groups }: { group: FeatureGroup; features: Feature[]; groups: FeatureGroup[] }) {
     const m = useTranslations();
     const t = useTranslations("Features");
     const inside = new Set(features.filter((f) => f.group === group.code).map((f) => f.key));
     const ticks = useTicks(saveFeatureGroup, (key) => inside.has(key));
     const name = groupLabel(groups, m, group.code);
     const rows = [...features.filter((f) => inside.has(f.key)), ...byGroup(features, groups).flatMap((g) => g.rows.filter((f) => !inside.has(f.key)))];
     return (
       <form {...ticks.form} aria-label={t("editGroup", { group: name })} className={cn(FORM, "flex flex-col gap-5")}>
         <input type="hidden" name="code" value={group.code} />
         {group.isBuiltIn ? <input type="hidden" name="shown" value={groupLabel([], m, group.code)} /> : null}
         <GroupFields id="group" name={name} sortOrder={group.sortOrder} />
         <fieldset>
           <legend className="mb-1 text-sm font-semibold">{t("inGroup")}</legend>
           <ul className="grid gap-x-6 text-sm md:grid-cols-2">
             {rows.map((f) => {
               const isHome = f.builtIn === group.code && inside.has(f.key);
               return (
                 <FeatureTick
                   key={f.key}
                   ticks={ticks}
                   id={f.key}
                   value={f.key}
                   label={featureLabel(m, f.key)}
                   disabled={isHome}
                   note={isHome ? t("homeGroup") : inside.has(f.key) ? null : t("nowIn", { group: groupLabel(groups, m, f.group) })}
                 />
               );
             })}
           </ul>
         </fieldset>
         <SaveBar ticks={ticks} always />
       </form>
     );
   }

   export function NewGroupForm({ sortOrder }: { sortOrder: number }) {
     const t = useTranslations("Features");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(addFeatureGroup, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("newGroup")} className={cn(FORM, "flex flex-col gap-4")}>
         <LocaleField />
         <h2 className="font-semibold">{t("newGroup")}</h2>
         <WriteAlert error={state?.error} />
         <GroupFields id="new-group" name={state?.values.name} sortOrder={state?.values.sortOrder ?? sortOrder} />
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("addGroup")}
         </Button>
       </form>
     );
   }

   /** Takes a company's own group away; the hint says what happens to its features. */
   export function RemoveGroupForm({ code }: { code: string }) {
     const t = useTranslations("Features");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(removeFeatureGroup, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("removeGroup")} className={cn(FORM, "flex flex-col gap-3")}>
         <LocaleField />
         <input type="hidden" name="code" value={code} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("removeHint")}</p>
         <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("removeGroup")}
         </Button>
       </form>
     );
   }

   export type PermissionRow = {
     key: string;
     group: string;
     effective: boolean;
     fromRole: boolean;
     grant: boolean;
     deny: boolean;
     planAllows: boolean;
     companyOff: boolean;
     mayChange: boolean;
   };

   /** Why a member can or cannot use a feature: what stops it first, then what gives it. */
   function usePermissionStatus() {
     const m = useTranslations();
     return (p: PermissionRow) =>
       p.deny
         ? m("Admin.denied")
         : p.companyOff
           ? m("Features.offForCompany")
           : !p.planAllows
             ? m("Admin.notInPlan")
             : p.grant
               ? m("Admin.granted")
               : p.fromRole
                 ? m("Admin.fromRole")
                 : m("Admin.notAllowed");
   }

   /** Features by group with how each is held; `tick` draws the box of one that may be changed here. */
   export function AccessList({ permissions, groups, tick }: { permissions: PermissionRow[]; groups: FeatureGroup[]; tick?: (p: PermissionRow, label: string) => ReactNode }) {
     const m = useTranslations();
     const status = usePermissionStatus();
     return (
       <div data-testid="member-permissions" className="grid gap-3 md:grid-cols-2">
         {byGroup(permissions, groups).map(({ code, rows }) => (
           <Surface key={code} className="p-4">
             <h3 className="mb-2 text-sm font-semibold">{groupLabel(groups, m, code)}</h3>
             <ul className="flex flex-col gap-1.5 text-xs">
               {rows.map((p) => {
                 const label = featureLabel(m, p.key);
                 return (
                   <li key={p.key} data-permission={p.key} data-effective={p.effective} className="flex flex-wrap items-center justify-between gap-2">
                     {tick && p.mayChange ? tick(p, label) : <span className={p.effective ? "font-medium" : "text-muted-foreground line-through"}>{label}</span>}
                     <span className="text-muted-foreground">{status(p)}</span>
                   </li>
                 );
               })}
             </ul>
           </Surface>
         ))}
       </div>
     );
   }

   /** What a colleague can do now, offered for another member. */
   type CopiedAccess = { name: string; keys: string[] };

   /**
    * One member's features by group, each with how they hold it: ticks where the viewer may change them, plain text where
    * not, and no Save when nothing may be changed. `copied` is a colleague's access, marked for review and not yet saved.
    */
   export function PermissionsForm({ userId, permissions, groups, copied }: { userId: string; permissions: PermissionRow[]; groups: FeatureGroup[]; copied?: CopiedAccess }) {
     const m = useTranslations();
     const t = useTranslations("Admin");
     const format = useFormatter();
     const held = new Set(permissions.filter((p) => p.effective).map((p) => `${userId}:${p.key}`));
     // What the colleague has and this member would still go without, since only someone who has a feature may give it.
     const notMarked = permissions.filter((p) => copied?.keys.includes(p.key) && !p.mayChange && !p.effective).map((p) => featureLabel(m, p.key));
     const proposed = new Map(copied ? permissions.filter((p) => p.mayChange).map((p) => [`${userId}:${p.key}`, copied.keys.includes(p.key)]) : []);
     const ticks = useTicks(saveMemberFeatures, (id) => held.has(id), proposed);
     const mayChange = permissions.some((p) => p.mayChange);
     if (!mayChange)
       return (
         <>
           <p className="text-sm text-muted-foreground">{t("permissionsIntro")}</p>
           <AccessList permissions={permissions} groups={groups} />
         </>
       );
     return (
       <form {...ticks.form} aria-label={t("savePermissions")} className="flex flex-col gap-4">
         <p className="text-sm text-muted-foreground">{t("permissionsEditIntro")}</p>
         {copied ? (
           <p data-testid="access-copied" className="text-sm font-medium">
             {t("accessCopied", { name: copied.name })}
             {notMarked.length > 0 ? ` ${t("accessNotMarked", { features: format.list(notMarked) })}` : null}
           </p>
         ) : null}
         <AccessList
           permissions={permissions}
           groups={groups}
           tick={(p, label) => {
             const id = `${userId}:${p.key}`;
             return (
               <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
                 <input type="checkbox" value={p.key} checked={ticks.isOn(id)} onChange={(e) => ticks.set([id], e.target.checked)} className={TICK} />
                 {label}
               </label>
             );
           }}
         />
         <SaveBar ticks={ticks} label={t("savePermissions")} />
       </form>
     );
   }
   ```

   The resulting file's Git blob is 95c804d955751d7ec716eaf81c827f4fd13c3156.

109. Check whether `apps/web/src/components/crm/labels.tsx` contains `export function CompanyNamesProvider({ names, children }: { names: Promise<CompanyNames>; children: React.ReactNode }) {`; if so record Already Applied when its Git blob is 9520922879418be7962872e3076a717a4d9c308c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company names of list values for every screen), and change nothing else:

   ```text
   "use client";

   import { useTranslations } from "next-intl";
   import { createContext, use, useMemo } from "react";
   import { type CompanyNames, withCompanyNames } from "@/lib/labels";

   const Names = createContext<Promise<CompanyNames> | null>(null);

   /** Hands the company's list names to the forms below without holding the page for them. */
   export function CompanyNamesProvider({ names, children }: { names: Promise<CompanyNames>; children: React.ReactNode }) {
     return <Names value={names}>{children}</Names>;
   }

   /** The Crm translator for a form: every message, with the company's own names for its lists. */
   export function useLabels() {
     const t = useTranslations("Crm");
     const pending = use(Names);
     const names = pending ? use(pending) : null;
     return useMemo(() => (names ? withCompanyNames(t, names) : t), [t, names]);
   }
   ```

   The resulting file's Git blob is 9520922879418be7962872e3076a717a4d9c308c.

110. Check whether `apps/web/src/components/crm/list-forms.tsx` contains `export function ListValueForm({ list, choice, nextPosition }: { list: CompanyList; choice?: Choice; nextPosition?: number }) {`; if so record Already Applied when its Git blob is 3db9dd0b3664dbcfff7ccdcd53996af27ca0c958, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company list forms), and change nothing else:

   ```text
   "use client";

   import { useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { saveListValue } from "@/app/actions/admin";
   import { Check, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { useHydrated } from "@/hooks/use-hydrated";
   import type { CompanyList } from "@/lib/labels";

   /** `name` is what the page shows; `label` is what the database holds; `original` is the built-in name, when renamed. */
   export type Choice = { code: string; name: string; label: string; original: string | null; renamedFrom: string | null; sortOrder: number; isActive: boolean };

   /** One choice of a list, or with no `choice` a new one: its name, its place and whether it is offered. */
   export function ListValueForm({ list, choice, nextPosition }: { list: CompanyList; choice?: Choice; nextPosition?: number }) {
     const t = useTranslations("Lists");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(saveListValue, undefined);
     const hydrated = useHydrated();
     const refused = state?.error ? state : undefined;
     const id = choice ? `choice-${choice.code}` : "choice-new";
     const hint = choice?.renamedFrom ? t("original", { name: choice.renamedFrom }) : choice && !choice.original ? t("own") : null;
     return (
       <form action={action} aria-label={choice ? t("edit", { name: choice.name }) : t("new")} data-choice={choice?.code} className="flex flex-col gap-3 p-4">
         <input type="hidden" name="list" value={list} />
         {choice ? (
           <>
             <input type="hidden" name="code" value={choice.code} />
             <input type="hidden" name="shown" value={choice.name} />
             <input type="hidden" name="label" value={choice.label} />
             <input type="hidden" name="original" value={choice.original ?? ""} />
           </>
         ) : null}
         <WriteAlert error={refused?.error} message={refused?.error === "duplicate" ? t("duplicate") : undefined} />
         <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto]">
           <Field>
             <FieldLabel htmlFor={`${id}-name`}>{t("name")}</FieldLabel>
             <Input id={`${id}-name`} name="name" required={!choice?.original} maxLength={80} defaultValue={refused?.values.name ?? choice?.name} aria-describedby={hint ? `${id}-hint` : undefined} />
           </Field>
           <Field>
             <FieldLabel htmlFor={`${id}-position`}>{t("position")}</FieldLabel>
             <Input id={`${id}-position`} name="sortOrder" type="number" inputMode="numeric" min={0} max={10000} required defaultValue={refused?.values.sortOrder ?? choice?.sortOrder ?? nextPosition} />
           </Field>
           <div className="flex min-h-9 items-center">
             <Check id={`${id}-offered`} name="isActive" label={t("offered")} defaultChecked={refused ? refused.values.isActive === "on" : (choice?.isActive ?? true)} />
           </div>
           <Button type="submit" variant={choice ? "outline" : "default"} disabled={!hydrated || pending}>
             {pending ? c("pending") : choice ? t("save") : t("add")}
           </Button>
         </div>
         {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
         <p role="status" className="text-sm text-muted-foreground empty:hidden">
           {state?.saved && !pending ? t(choice ? "saved" : "added") : null}
         </p>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 3db9dd0b3664dbcfff7ccdcd53996af27ca0c958.

111. Check whether `apps/web/src/components/crm/passport-reader.tsx` contains `function fill(form: HTMLFormElement, details: PassportDetails): boolean {`; if so record Already Applied when its Git blob is c06bad886e3be92934a2258129d1b191e75d8243, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the passport picture reader form), and change nothing else:

   ```text
   "use client";

   import { useTranslations } from "next-intl";
   import { useEffect, useRef, useState } from "react";
   import { Disclosure } from "@/components/app/disclosure";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { Textarea } from "@/components/ui/textarea";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { readPassport, type PassportDetails } from "@/lib/passport";

   /** Kinds every browser opens; naming them also makes an iPhone hand its own pictures over as JPEG. */
   const PICTURES = "image/jpeg,image/png,image/webp";

   /** Puts what was read in the form's own fields, and says whether every one of them got a value. */
   function fill(form: HTMLFormElement, details: PassportDetails): boolean {
     const put = (name: string, value: string) => {
       const field = form.elements.namedItem(name);
       if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) return true;
       field.value = value;
       // A select without this choice (a country the company does not offer) ends with none chosen.
       if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.value = "";
       return field.value !== "";
     };
     put("passengerId", "");
     // Every field is replaced, also by nothing: what is left from another passport must not mix with this one.
     return Object.entries(details).map(([name, value]) => put(name, value)).every(Boolean);
   }

   /**
    * Fills the traveller's fields around it from a passport: from a picture, read on this device, or from its two
    * machine-readable lines, typed, pasted or sent by a scanner. Its own two fields have no name, so neither is sent with
    * the form. What does not check out fills nothing, and the person compares the rest with the passport before saving.
    */
   export function PassportReader({ id }: { id: string }) {
     const t = useTranslations("Bookings.passportReader");
     const hydrated = useHydrated();
     const [status, setStatus] = useState<"reading" | "failed" | "read" | "partly">();
     const root = useRef<HTMLDivElement>(null);
     // The reading under way: a later one, or a form that was sent and emptied meanwhile, makes its result void.
     const turn = useRef(0);

     useEffect(() => {
       const form = root.current?.closest("form");
       const clear = () => {
         turn.current++;
         setStatus(undefined);
       };
       form?.addEventListener("reset", clear);
       return () => form?.removeEventListener("reset", clear);
     }, []);

     const read = async (source: () => PassportDetails | null | Promise<PassportDetails | null>) => {
       const mine = ++turn.current;
       setStatus("reading");
       let details: PassportDetails | null = null;
       try {
         details = await source();
       } catch {
         // Not a picture this browser can open, or the reader did not load: the same to the person as unreadable.
       }
       const form = root.current?.closest("form");
       if (mine !== turn.current || !form) return;
       if (!details) setStatus("failed");
       else setStatus(fill(form, details) ? "read" : "partly");
     };

     const picture = `${id}-passport-picture`;
     const lines = `${id}-passport-lines`;
     return (
       <div ref={root}>
         <Disclosure title={t("title")} need="optional" remember="passport-reader" className="shadow-none">
           <FieldGroup>
             <Field>
               <FieldLabel htmlFor={picture}>{t("picture")}</FieldLabel>
               <Input
                 id={picture}
                 type="file"
                 accept={PICTURES}
                 disabled={!hydrated}
                 aria-describedby={`${picture}-hint`}
                 className="cursor-pointer"
                 onChange={({ currentTarget: { files } }) => {
                   const file = files?.[0];
                   if (file) void read(async () => (await import("@/lib/passport-picture")).readPassportPicture(file));
                 }}
               />
               <FieldDescription id={`${picture}-hint`}>{t("pictureHint")}</FieldDescription>
             </Field>
             <Field>
               <FieldLabel htmlFor={lines}>{t("lines")}</FieldLabel>
               <Textarea
                 id={lines}
                 dir="ltr"
                 rows={2}
                 maxLength={200}
                 autoComplete="off"
                 autoCapitalize="characters"
                 spellCheck={false}
                 aria-describedby={`${lines}-hint`}
                 className="font-mono"
               />
               <FieldDescription id={`${lines}-hint`}>{t("linesHint")}</FieldDescription>
             </Field>
             <Button
               type="button"
               variant="outline"
               size="sm"
               disabled={!hydrated}
               className="w-fit"
               onClick={() => {
                 const typed = root.current?.querySelector("textarea")?.value ?? "";
                 void read(() => readPassport(typed));
               }}
             >
               {t("useLines")}
             </Button>
           </FieldGroup>
         </Disclosure>
         <p role="status" data-testid="passport-status" className="mt-2 text-sm empty:mt-0">
           {status ? t(status) : null}
         </p>
       </div>
     );
   }
   ```

   The resulting file's Git blob is c06bad886e3be92934a2258129d1b191e75d8243.

112. Check whether `apps/web/src/lib/activity.test.ts` contains `function words(namespace: object) {`; if so record Already Applied when its Git blob is f5273066f32f89a064f5d2d723227cbf8cc33201, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the activity log rule unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import ar from "../../messages/ar.json";
   import en from "../../messages/en.json";
   import { changeOf, type Entry, logFilter, RECORD_KINDS, reasonOf, stateGroup } from "./activity";

   const PERSON = "3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b";

   /** Looks a dotted key up in one namespace of a message file, as a translator does. */
   function words(namespace: object) {
     const find = (key: string) => key.split(".").reduce<unknown>((at, part) => (at && typeof at === "object" && Object.hasOwn(at, part) ? (at as Record<string, unknown>)[part] : undefined), namespace);
     return Object.assign((key: string) => String(find(key)), { has: (key: string) => typeof find(key) === "string" });
   }
   const EN = { crm: words(en.Crm), log: words(en.Activity), settings: words(en.Settings) };
   const entry = (e: Partial<Entry>): Entry => ({ event_type_code: "customer_updated", entity_type: "customer", previous_state: null, new_state: null, reason: null, ...e });

   describe("logFilter", () => {
     it("reads every part of the address", () => {
       expect(logFilter({ person: PERSON, event: "lead_created", kind: "lead", from: "2026-12-01", to: "2026-12-22", before: "4512" })).toEqual({
         person: PERSON,
         event: "lead_created",
         kind: "lead",
         from: "2026-12-01",
         to: "2026-12-22",
         before: 4512,
       });
     });

     it("leaves out what cannot be one", () => {
       const nothing = { person: undefined, event: undefined, kind: undefined, from: undefined, to: undefined, before: undefined };
       expect(logFilter({})).toEqual(nothing);
       expect(logFilter({ person: "me", event: "Lead created", kind: "toString", from: "2026-02-30", to: "yesterday", before: "-1" })).toEqual(nothing);
       expect(logFilter({ person: [PERSON, PERSON], event: ["a", "b"], kind: ["lead"], before: ["1"] })).toEqual(nothing);
       expect(logFilter({ before: "0" }).before).toBeUndefined();
       expect(logFilter({ before: "1e3" }).before).toBeUndefined();
       expect(logFilter({ before: "9999999999999999" }).before).toBeUndefined();
     });
   });

   describe("stateGroup", () => {
     it("knows an approval, then the record's own status, and nothing it was not told", () => {
       expect(stateGroup(entry({ event_type_code: "finance_approval_requested", entity_type: "booking_item" }))).toBe("approvalStatus");
       expect(stateGroup(entry({ entity_type: "task" }))).toBe("taskStatus");
       expect(stateGroup(entry({ entity_type: "constructor" }))).toBeNull();
     });
   });

   describe("changeOf", () => {
     it("words a change of status", () => {
       const change = changeOf(entry({ event_type_code: "booking_status_changed", entity_type: "booking", previous_state: "draft", new_state: "confirmed" }), EN);
       expect(change).toEqual({ from: en.Crm.bookingStatus.draft, to: en.Crm.bookingStatus.confirmed });
     });

     it("words a switch turned off", () => {
       expect(changeOf(entry({ event_type_code: "feature_switched", entity_type: "tenant_feature", previous_state: "on", new_state: "off" }), EN)).toEqual({
         from: en.Activity.state.on,
         to: en.Activity.state.off,
       });
     });

     it("never shows a raw code, an id, or one end alone", () => {
       const none = { from: null, to: null };
       expect(changeOf(entry({ previous_state: "zz_unknown", new_state: "zz_other" }), EN)).toEqual(none);
       expect(changeOf(entry({ previous_state: PERSON, new_state: PERSON }), EN)).toEqual(none);
       expect(changeOf(entry({ new_state: "active" }), EN)).toEqual(none);
       expect(changeOf(entry({ previous_state: "active", new_state: "active" }), EN)).toEqual(none);
     });

     it("names the role given or taken", () => {
       const role = { entity_type: "user", event_type_code: "role_assigned" };
       expect(changeOf(entry({ ...role, new_state: "ceo" }), EN)).toEqual({ from: null, to: en.Settings.role.ceo });
       expect(changeOf(entry({ ...role, event_type_code: "role_removed", previous_state: "ceo" }), EN)).toEqual({ from: en.Settings.role.ceo, to: null });
       expect(changeOf(entry({ ...role, new_state: "zz_role" }), EN)).toEqual({ from: null, to: null });
     });

     it("shows a list choice in the company's own words", () => {
       const list = { entity_type: "catalog_value", event_type_code: "list_value_changed" };
       expect(changeOf(entry({ ...list, previous_state: "Walk-in", new_state: "Visitor" }), EN)).toEqual({ from: "Walk-in", to: "Visitor" });
       expect(changeOf(entry({ ...list, new_state: "Visitor" }), EN)).toEqual({ from: null, to: "Visitor" });
       expect(changeOf(entry({ ...list, previous_state: "Visitor", new_state: "Visitor" }), EN)).toEqual({ from: null, to: "Visitor" });
       expect(changeOf(entry({ ...list, previous_state: "Visitor", new_state: "Visitor (retired)" }), EN)).toEqual({ from: "Visitor", to: "Visitor (no longer offered)" });
     });
   });

   describe("reasonOf", () => {
     it("leaves out what a trigger writes for itself", () => {
       for (const reason of ["INSERT", "UPDATE", "DELETE", null]) expect(reasonOf(entry({ reason }), EN.crm)).toBeNull();
     });

     it("words a listed reason, and keeps a person's own", () => {
       expect(reasonOf(entry({ event_type_code: "user_branch_transfer_started", entity_type: "user", reason: "temporary" }), EN.crm)).toBe(en.Crm.transferType.temporary);
       expect(reasonOf(entry({ reason: "Asked by phone" }), EN.crm)).toBe("Asked by phone");
     });
   });

   describe("the log's words", () => {
     it("name every kind of record in both languages", () => {
       for (const messages of [en, ar]) expect(Object.keys(messages.Activity.kind).sort()).toEqual(Object.keys(RECORD_KINDS).sort());
     });
   });
   ```

   The resulting file's Git blob is f5273066f32f89a064f5d2d723227cbf8cc33201.

113. Check whether `apps/web/src/lib/activity.ts` contains `export const RECORD_KINDS = {`; if so record Already Applied when its Git blob is 6d55c2e9264b3c25642afb0b84a01188f853aa14, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the activity log rules), and change nothing else:

   ```text
   import { isUuid, plainDate } from "./crm-params";

   /** The labels a sentence is built from: a translator, or the company-worded one. */
   type Words = { (key: string): string; has(key: string): boolean };

   /** The kinds of record the log can name, each with the page that shows one record of it; null when none does. */
   export const RECORD_KINDS = {
     attribution_click: null,
     booking: "/app/bookings",
     booking_item: "/app/bookings",
     branch: null,
     catalog_value: null,
     company_asset: null,
     complaint: "/app/complaints",
     conversation: "/app/conversations",
     customer: "/app/customers",
     department: null,
     document: "/app/documents",
     document_retention_policy: null,
     exchange_rate: null,
     feature_group: null,
     financial_account: null,
     invoice: "/app/invoices",
     journal_entry: null,
     lead: "/app/leads",
     marketing_campaign: null,
     notification: null,
     offline_conversion: null,
     passenger: null,
     payment: null,
     payment_allocation: null,
     quotation: "/app/quotations",
     receipt: "/app/receipts",
     refund: "/app/refunds",
     service_request: "/app/service-requests",
     subscription: null,
     supplier: "/app/suppliers",
     task: null,
     tenant_feature: null,
     trusted_device: null,
     user: "/app/admin/users",
   } as const satisfies Record<string, string | null>;

   export type RecordKind = keyof typeof RECORD_KINDS;
   export const isRecordKind = (kind: string): kind is RecordKind => Object.hasOwn(RECORD_KINDS, kind);

   /** What the log is narrowed to. Days are the business's own; `before` is the entry a page of older ones starts under. */
   export type LogFilter = { person?: string; event?: string; kind?: RecordKind; from?: string; to?: string; before?: number };

   /** The filter an address asks for. A part that cannot be one is left out, so a mistyped address shows more, never an error. */
   export function logFilter(query: Record<string, string | string[] | undefined>): LogFilter {
     const { person, event, kind, before } = query;
     return {
       person: typeof person === "string" && isUuid(person) ? person : undefined,
       event: typeof event === "string" && /^[a-z0-9_]{1,80}$/.test(event) ? event : undefined,
       kind: typeof kind === "string" && isRecordKind(kind) ? kind : undefined,
       from: plainDate(query.from)?.text,
       to: plainDate(query.to)?.text,
       before: typeof before === "string" && /^[1-9]\d{0,14}$/.test(before) ? Number(before) : undefined,
     };
   }

   /** The part of an entry its wording needs, as the events table and the log's own read both return it. */
   export type Entry = { event_type_code: string; entity_type: string; previous_state: string | null; new_state: string | null; reason: string | null };

   const STATUS_GROUPS: Record<string, string> = {
     lead: "leadStatus",
     quotation: "quotationStatus",
     booking: "bookingStatus",
     booking_item: "bookingItemStatus",
     service_request: "serviceRequestStatus",
     complaint: "complaintStatus",
     conversation: "conversationStatus",
     invoice: "invoiceStatus",
     refund: "refundStatus",
     task: "taskStatus",
   };

   /** The catalog a state change belongs to: approvals, then the entity's own status; null when none is known. */
   export function stateGroup(e: Pick<Entry, "event_type_code" | "entity_type">) {
     if (e.event_type_code.startsWith("finance_approval_") || e.event_type_code.startsWith("approval_")) return "approvalStatus";
     return Object.hasOwn(STATUS_GROUPS, e.entity_type) ? STATUS_GROUPS[e.entity_type] : null;
   }

   /** A state in the reader's language, or null when it has no label (a raw code or an id is never shown). */
   export function stateLabel(t: Words, group: string | null, code: string | null) {
     return group && code && t.has(`${group}.${code}`) ? t(`${group}.${code}`) : null;
   }

   type Dictionaries = { crm: Words; log: Words; settings: Words };

   /**
    * What an entry changed, from and to, in words. Most events name their change themselves, so one end alone says nothing
    * new and is left out; a role given or taken and a list choice are told by that one end.
    */
   export function changeOf(e: Entry, { crm, log, settings }: Dictionaries): { from: string | null; to: string | null } {
     if (e.event_type_code === "list_value_changed") {
       // The database writes its own mark after the name of a choice that is no longer offered.
       const [from, to] = [e.previous_state, e.new_state].map((name) => name && name.replace(/ \(retired\)$/, ` (${log("notOffered")})`));
       return { from: from === to ? null : from, to };
     }
     if (e.event_type_code === "role_assigned" || e.event_type_code === "role_removed") {
       const [from, to] = [e.previous_state, e.new_state].map((code) => stateLabel(settings, "role", code));
       return from === to ? { from: null, to } : { from, to };
     }
     const [from, to] = [e.previous_state, e.new_state].map((code) => stateLabel(crm, stateGroup(e), code) ?? stateLabel(log, "state", code));
     return from && to && from !== to ? { from, to } : { from: null, to: null };
   }

   /** The words a trigger writes for itself in place of a reason. */
   const NOT_REASONS = new Set(["INSERT", "UPDATE", "DELETE"]);

   /** Why it was done: a listed reason in the reader's language, or the person's own words. */
   export function reasonOf(e: Entry, crm: Words) {
     if (!e.reason || NOT_REASONS.has(e.reason)) return null;
     const group = e.entity_type === "refund" ? "refundReason" : e.event_type_code.startsWith("user_branch_transfer_") ? "transferType" : "closureReason";
     return stateLabel(crm, group, e.reason) ?? e.reason;
   }
   ```

   The resulting file's Git blob is 6d55c2e9264b3c25642afb0b84a01188f853aa14.

114. Check whether `apps/web/src/lib/company-names.ts` contains `export const getCompanyNames = cache(async (): Promise<CompanyNames> => {`; if so record Already Applied when its Git blob is be7b2662263b32c89f9efc93f44bcf9c5e7c62ca, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the reading of the company names of lists and groups), and change nothing else:

   ```text
   import "server-only";
   import { getTranslations } from "next-intl/server";
   import { cache } from "react";
   import { getSession } from "./dal";
   import { COMPANY_LISTS, type CompanyNames, companyNamesOf, withCompanyNames } from "./labels";

   /** The company's own list names, read once per request. With no session there are none: the page itself sends the visitor to sign in. */
   export const getCompanyNames = cache(async (): Promise<CompanyNames> => {
     const session = await getSession();
     if (!session) return {};
     const { data, error } = await session.supabase.from("catalog_values").select("catalog_type_code, code, label, tenant_id").in("catalog_type_code", Object.keys(COMPANY_LISTS));
     if (error) throw new Error("Could not read the list names", { cause: error });
     return companyNamesOf(data);
   });

   /** The Crm translator for the signed-in pages: every message, with the company's own names for its lists. */
   export async function getLabels(locale: string) {
     const [t, names] = await Promise.all([getTranslations({ locale, namespace: "Crm" }), getCompanyNames()]);
     return withCompanyNames(t, names);
   }
   ```

   The resulting file's Git blob is be7b2662263b32c89f9efc93f44bcf9c5e7c62ca.

115. Check whether `apps/web/src/lib/features.test.ts` contains `describe("groupLabel", () => {`; if so record Already Applied when its Git blob is 3f38965c7c5b7149021a854020ac8c4bf21e2e7b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the feature switch rule unit tests), and change nothing else:

   ```text
   import { createTranslator } from "next-intl";
   import { describe, expect, it } from "vitest";
   import en from "../../messages/en.json";
   import type { Labels } from "@/components/crm/display";
   import { byGroup, featureLabel, groupLabel, OTHER_GROUP, type FeatureGroup } from "./features";

   const t = createTranslator({ locale: "en", messages: en }) as unknown as Labels;
   const group = (code: string, name: string | null = null): FeatureGroup => ({ code, name, sortOrder: 0, isBuiltIn: name === null });
   const groups = [group("Finance"), group("custom_1", "Front desk"), group("CRM", "Clients")];

   describe("groupLabel", () => {
     it("uses the company's name, then the translation, then the last group's", () => {
       expect(["CRM", "custom_1", "Finance", OTHER_GROUP, "gone"].map((code) => groupLabel(groups, t, code))).toEqual(["Clients", "Front desk", en.Modules.Finance, en.Admin.otherGroup, en.Admin.otherGroup]);
     });
   });

   describe("byGroup", () => {
     it("keeps the company's order, drops empty groups and puts unlisted rows last", () => {
       const rows = [{ group: "gone", key: "a" }, { group: "CRM", key: "b" }, { group: "Finance", key: "c" }, { group: "CRM", key: "d" }];
       expect(byGroup(rows, groups).map((g) => [g.code, g.rows.map((r) => r.key).join()])).toEqual([["Finance", "c"], ["CRM", "b,d"], [OTHER_GROUP, "a"]]);
     });
   });

   describe("featureLabel", () => {
     it("names a feature, and shows the key of one without a name", () => {
       expect(featureLabel(t, "CREATE_LEAD")).toBe(en.Permissions.CREATE_LEAD);
       expect(featureLabel(t, "NOT_NAMED")).toBe("NOT_NAMED");
     });
   });
   ```

   The resulting file's Git blob is 3f38965c7c5b7149021a854020ac8c4bf21e2e7b.

116. Check whether `apps/web/src/lib/features.ts` contains `export const OTHER_GROUP = "other";`; if so record Already Applied when its Git blob is 7ada6a370e74c569416402f1a3e1270793e23746, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the feature switch rules), and change nothing else:

   ```text
   import { codeLabel, type Labels } from "@/components/crm/display";

   /** The group a feature with none is listed under; the database gives it the same code and it is always last. */
   export const OTHER_GROUP = "other";

   export type Feature = { key: string; builtIn: string; group: string; isOn: boolean; canSwitchOff: boolean; planAllows: boolean };
   export type FeatureGroup = { code: string; name: string | null; sortOrder: number; isBuiltIn: boolean };

   /** A group in the company's own words, or in the reader's language when the company never renamed it. */
   export function groupLabel(groups: readonly FeatureGroup[], t: Labels, code: string) {
     const name = groups.find((g) => g.code === code)?.name;
     if (name) return name;
     return t.has(`Modules.${code}`) ? t(`Modules.${code}`) : t("Admin.otherGroup");
   }

   /** Rows by group, in the company's order, without the empty groups; a row whose group is not listed goes to the last one. */
   export function byGroup<T extends { group: string }>(rows: readonly T[], groups: readonly FeatureGroup[]) {
     const codes = groups.map((g) => g.code);
     const at = (row: T) => (codes.includes(row.group) ? row.group : OTHER_GROUP);
     return [...codes, OTHER_GROUP].map((code) => ({ code, rows: rows.filter((row) => at(row) === code) })).filter((g) => g.rows.length > 0);
   }

   export const featureLabel = (t: Labels, key: string) => codeLabel(t, "Permissions", key) ?? key;
   ```

   The resulting file's Git blob is 7ada6a370e74c569416402f1a3e1270793e23746.

117. Check whether `apps/web/src/lib/labels.test.ts` contains `describe("companyNamesOf", () => {`; if so record Already Applied when its Git blob is 94d7b0c00a434e8e63707d02e14689f51d8e4261, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the list value naming unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import ar from "../../messages/ar.json";
   import en from "../../messages/en.json";
   import { COMPANY_LISTS, companyNamesOf, type ListRow, orderedCodes, withCompanyNames } from "./labels";

   const row = (code: string, label: string, tenant_id: string | null = null, catalog_type_code = "service_type"): ListRow => ({ catalog_type_code, code, label, tenant_id });

   describe("companyNamesOf", () => {
     it("keeps a name only where the company gave one", () => {
       const names = companyNamesOf([
         row("hotel", "Hotel"),
         row("hotel", "Stays", "t1"),
         row("cruise", "Cruise"),
         row("cruise", "Cruise", "t1"), // reordered or switched off, never renamed
         row("custom_1", "Desert camp", "t1"),
       ]);
       expect(names).toEqual({ "serviceType.hotel": "Stays", "serviceType.custom_1": "Desert camp" });
     });

     it("answers the same whichever row comes first, and leaves the lists a company cannot change", () => {
       expect(companyNamesOf([row("hotel", "Stays", "t1"), row("hotel", "Hotel")])).toEqual({ "serviceType.hotel": "Stays" });
       expect(companyNamesOf([row("pending", "Waiting", "t1", "approval_status_code")])).toEqual({});
     });
   });

   describe("COMPANY_LISTS", () => {
     it.each(Object.values(COMPANY_LISTS))("has a %s message group in both languages", (group) => {
       expect(Object.keys(en.Crm[group]).length).toBeGreaterThan(0);
       expect(Object.keys(ar.Crm[group]).sort()).toEqual(Object.keys(en.Crm[group]).sort());
     });
   });

   describe("withCompanyNames", () => {
     const messages: Record<string, string> = { "serviceType.hotel": "Hotel", "serviceType.cruise": "Cruise" };
     const t = Object.assign((key: string, values?: { n: number }) => (messages[key] ?? key) + (values ? values.n : ""), { has: (key: string) => Object.hasOwn(messages, key) });
     const named = withCompanyNames(t, { "serviceType.hotel": "Stays", "serviceType.custom_1": "Desert camp" });

     it("answers with the company's name first, then the translation", () => {
       expect(named("serviceType.hotel")).toBe("Stays");
       expect(named("serviceType.custom_1")).toBe("Desert camp");
       expect(named("serviceType.cruise", { n: 2 })).toBe("Cruise2");
     });

     it("knows a code the messages do not", () => {
       expect(named.has("serviceType.custom_1")).toBe(true);
       expect(named.has("serviceType.cruise")).toBe(true);
       expect(named.has("serviceType.unknown")).toBe(false);
       expect(named.has("toString")).toBe(false);
     });
   });

   describe("orderedCodes", () => {
     const entry = (code: string, sort_order: number | null, tenant_id: string | null = null, is_active = true, catalog_type_code = "visa_type") => ({ catalog_type_code, code, tenant_id, sort_order, is_active });

     it("lets the company's row speak for a code, whichever comes first", () => {
       const rows = [entry("work", 1), entry("tourist", 2), entry("tourist", 0, "t1"), entry("hajj", 9, "t1"), entry("hajj", 0)];
       expect(orderedCodes(rows, ["visa_type"]).get("visa_type")).toEqual(["tourist", "work", "hajj"]);
     });

     it("drops what the company switched off, and orders equal places by code", () => {
       const rows = [entry("work", 1), entry("work", 1, "t1", false), entry("umrah", 1), entry("study", 1), entry("business", null)];
       expect(orderedCodes(rows, ["visa_type"]).get("visa_type")).toEqual(["business", "study", "umrah"]);
     });

     it("answers for every list asked about and no other", () => {
       const codes = orderedCodes([entry("work", 1), entry("vip", 1, null, true, "record_tag")], ["visa_type", "service_type"]);
       expect([...codes]).toEqual([["visa_type", ["work"]], ["service_type", []]]);
     });
   });
   ```

   The resulting file's Git blob is 94d7b0c00a434e8e63707d02e14689f51d8e4261.

118. Check whether `apps/web/src/lib/labels.ts` contains `export const COMPANY_LISTS = {`; if so record Already Applied when its Git blob is 86a123256615487cc83bda6cd753ede8dc542045, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the list value naming rules), and change nothing else:

   ```text
   /**
    * The lists a company can add to and rename (settings, Lists), each with the message group that names its built-in codes.
    * The database decides which they are (catalog_types.ownership_type); e2e/control.spec.ts holds the two together.
    */
   export const COMPANY_LISTS = {
     lead_source: "leadSource",
     service_type: "serviceType",
     supplier_type: "supplierType",
     payment_method: "paymentMethod",
     record_tag: "tag",
     transfer_vehicle_type: "transferVehicleType",
     visa_type: "visaType",
     pilgrimage_category: "pilgrimageCategory",
   } as const;
   export type CompanyList = keyof typeof COMPANY_LISTS;
   export const isCompanyList = (code: string): code is CompanyList => Object.hasOwn(COMPANY_LISTS, code);

   /** The company's own names by message key ("serviceType.cruise"). */
   export type CompanyNames = Record<string, string>;
   export type ListRow = { catalog_type_code: string; code: string; label: string; tenant_id: string | null };

   /**
    * The names a company gave its list values. A built-in value it only reordered or switched off keeps the translated
    * name, so its Arabic is not lost to the English label the database carries.
    */
   export function companyNamesOf(rows: ListRow[]): CompanyNames {
     const key = (r: ListRow) => `${r.catalog_type_code}.${r.code}`;
     const builtIn = new Map(rows.filter((r) => !r.tenant_id).map((r) => [key(r), r.label]));
     const names: CompanyNames = {};
     for (const r of rows) {
       if (r.tenant_id && isCompanyList(r.catalog_type_code) && r.label !== builtIn.get(key(r))) names[`${COMPANY_LISTS[r.catalog_type_code]}.${r.code}`] = r.label;
     }
     return names;
   }

   /** The same translator, answering with the company's own name where it gave one. */
   export function withCompanyNames<T extends object>(t: T, names: CompanyNames): T {
     const named = (key: unknown): key is string => typeof key === "string" && Object.hasOwn(names, key);
     return new Proxy(t, {
       apply: (target, self, args) => (named(args[0]) ? names[args[0]] : Reflect.apply(target as never, self, args)),
       get: (target, prop, receiver) => {
         const value = Reflect.get(target, prop, receiver);
         return prop === "has" ? (key: string) => named(key) || (value as (key: string) => boolean)(key) : value;
       },
     });
   }

   /** One list's codes in the order the company set: its own row speaks for a code, the built-in one where it has none. */
   export function orderedCodes(rows: { catalog_type_code: string; code: string; tenant_id: string | null; sort_order: number | null; is_active: boolean }[], types: string[]) {
     const chosen = new Map<string, (typeof rows)[number]>();
     for (const row of rows) {
       const key = `${row.catalog_type_code}.${row.code}`;
       if (row.tenant_id || !chosen.has(key)) chosen.set(key, row);
     }
     const byType = new Map<string, string[]>(types.map((t) => [t, []]));
     const order = (r: (typeof rows)[number]) => r.sort_order ?? 0;
     for (const row of [...chosen.values()].sort((a, b) => order(a) - order(b) || (a.code < b.code ? -1 : 1))) {
       if (row.is_active) byType.get(row.catalog_type_code)?.push(row.code);
     }
     return byType;
   }
   ```

   The resulting file's Git blob is 86a123256615487cc83bda6cd753ede8dc542045.

119. Check whether `apps/web/src/lib/passport-picture.ts` contains `function blank(width: number, height: number) {`; if so record Already Applied when its Git blob is 60cc30077426340249c4acc6955b173951a7380a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the preparation of a passport picture), and change nothing else:

   ```text
   import type { Page, Symbol as Sign } from "tesseract.js";
   import { readPassport, type PassportDetails } from "@/lib/passport";

   /*
    * Reads the two machine-readable lines from a picture of a passport, in the browser: the picture
    * stays on the device. The lines are found as the lowest two rows printed across the whole page,
    * straightened, brought to the size the reader knows, evened out, and read. The reader's program
    * and its English data are this app's own files; nothing comes from another site.
    */

   /** Widths in points: the picture while looking for the lines, and one sign of a line when read. */
   const SEARCH_WIDTH = 900;
   const SIGN_WIDTH = 24;
   const SIGNS = 44;

   interface Grey {
     points: Uint8ClampedArray;
     width: number;
     height: number;
   }
   type Span = [from: number, to: number];

   function blank(width: number, height: number) {
     const canvas = document.createElement("canvas");
     canvas.width = width;
     canvas.height = height;
     const context = canvas.getContext("2d", { willReadFrequently: true });
     if (!context) throw new Error("no canvas");
     return { canvas, context };
   }

   function greyOf(canvas: HTMLCanvasElement): Grey {
     const { width, height } = canvas;
     const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
     const points = new Uint8ClampedArray(width * height);
     for (let i = 0; i < points.length; i++)
       points[i] = 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2];
     return { points, width, height };
   }

   /** The picture at a width, turned by an angle about its middle. */
   function drawn(picture: ImageBitmap, width: number, angle = 0) {
     const scale = width / picture.width;
     const height = Math.max(1, Math.round(picture.height * scale));
     const { canvas, context } = blank(width, height);
     context.imageSmoothingQuality = "high";
     context.fillStyle = "#fff";
     context.fillRect(0, 0, width, height);
     context.translate(width / 2, height / 2);
     context.rotate(angle);
     context.scale(scale, scale);
     context.drawImage(picture, -picture.width / 2, -picture.height / 2);
     return canvas;
   }

   /** How sharply light turns to dark from left to right at each point: rows of print are full of it. */
   function edgesOf({ points, width, height }: Grey) {
     const edges = new Float32Array(width * height);
     for (let y = 1; y < height - 1; y++)
       for (let x = 2; x < width - 2; x++) {
         const i = y * width + x;
         const left = points[i - 1] + points[i - 2] + points[i - 1 - width] + points[i - 1 + width];
         const right = points[i + 1] + points[i + 2] + points[i + 1 - width] + points[i + 1 + width];
         edges[i] = Math.abs(left - right) / 4;
       }
     return edges;
   }

   /** The angle, in radians within 8 degrees, at which the rows of print stand out the most. */
   function slant(grey: Grey) {
     const { width, height } = grey;
     const edges = edgesOf(grey);
     let best = { sharpness: -1, degrees: 0 };
     for (let degrees = -8; degrees <= 8; degrees += 0.5) {
       const slope = Math.tan((degrees * Math.PI) / 180);
       const rows = new Float32Array(height);
       for (let y = 1; y < height - 1; y++)
         for (let x = 2; x < width - 2; x += 2) {
           const edge = edges[y * width + x];
           if (edge < 14) continue;
           const row = Math.round(y - (x - width / 2) * slope);
           if (row >= 0 && row < height) rows[row] += edge;
         }
       let sharpness = 0;
       for (let y = 1; y < height; y++) sharpness += (rows[y] - rows[y - 1]) ** 2;
       if (sharpness > best.sharpness) best = { sharpness, degrees };
     }
     return (best.degrees * Math.PI) / 180;
   }

   /** The rows printed nearly all the way across, from the top down. */
   function fullRows(grey: Grey): Span[] {
     const { width, height } = grey;
     const edges = edgesOf(grey);
     const blocks = 48;
     const block = width / blocks;
     const least = Math.max(12, (edges.reduce((sum, edge) => sum + edge, 0) / edges.length) * 1.8);

     const filled = new Float32Array(height);
     for (let y = 2; y < height - 2; y++)
       for (let b = 0; b < blocks; b++) {
         let count = 0;
         for (let x = Math.floor(b * block); x < Math.floor((b + 1) * block); x++)
           for (let near = -2; near <= 2; near++) if (edges[(y + near) * width + x] > least) count++;
         if (count > block * 5 * 0.12) filled[y] += 1 / blocks;
       }

     const enough = Math.max(0.5, Math.max(...filled) * 0.72);
     const rows: Span[] = [];
     let from = -1;
     for (let y = 0; y <= height; y++) {
       if (y < height && filled[y] >= enough) {
         if (from < 0) from = y;
       } else if (from >= 0) {
         if (y - from >= 4) rows.push([from, y]);
         from = -1;
       }
     }
     return rows;
   }

   /** Where a row's print begins and ends: its longest stretch without a wide gap. */
   function printed(grey: Grey, [top, bottom]: Span): Span {
     const { width } = grey;
     const edges = edgesOf(grey);
     const step = 9;
     const inked: boolean[] = [];
     for (let x = 0; x < width; x += step) {
       let columns = 0;
       for (let at = x; at < Math.min(width, x + step); at++) {
         let sharp = 0;
         for (let y = top; y < bottom; y++) if (edges[y * width + at] > 25) sharp++;
         if (sharp >= (bottom - top) * 0.25) columns++;
       }
       inked.push(columns >= 2);
     }

     let best: Span = [0, 0];
     let from = -1;
     let gap = 0;
     for (let i = 0; i <= inked.length; i++) {
       if (inked[i]) {
         if (from < 0) from = i;
         gap = 0;
       } else if (from >= 0 && (++gap > 3 || i === inked.length)) {
         if (i - gap - from > best[1] - best[0]) best = [from, i - gap + 1];
         from = -1;
         gap = 0;
       }
     }
     return [best[0] * step, Math.min(width, best[1] * step)];
   }

   /** The two lines alone, level, at the reader's size; null when the picture has no such rows. */
   function linesIn(picture: ImageBitmap) {
     const angle = -slant(greyOf(drawn(picture, SEARCH_WIDTH)));
     const level = greyOf(drawn(picture, SEARCH_WIDTH, angle));
     const rows = fullRows(level);
     const last = rows.at(-1);
     if (!last) return null;

     const tall = last[1] - last[0];
     const above = rows.at(-2);
     let top = last[0] - tall * 2.6;
     if (above && last[0] - above[1] < tall * 2.5) top = Math.min(top, above[0] - tall * 0.6);
     const bottom = last[1] + tall * 0.7;

     const [left, right] = printed(level, last);
     const span = right - left > SEARCH_WIDTH * 0.4 ? right - left : SEARCH_WIDTH * 0.9;
     const margin = (span / SIGNS) * 1.5;
     const scale = Math.min(4, (SIGN_WIDTH * SIGNS) / span);
     const page = drawn(picture, Math.round(SEARCH_WIDTH * scale), angle);

     const x = Math.max(0, Math.floor((left - margin) * scale));
     const y = Math.max(0, Math.floor(top * scale));
     const { canvas, context } = blank(
       Math.min(page.width, Math.floor((right + margin) * scale)) - x,
       Math.min(page.height, Math.floor(bottom * scale)) - y,
     );
     context.drawImage(page, -x, -y);
     return canvas;
   }

   /** The same picture without its light and shade: each point against the average around it. */
   function evened(canvas: HTMLCanvasElement) {
     const { points, width, height } = greyOf(canvas);
     const reach = 24;
     // Sums of everything above and to the left, so that any average takes four look-ups.
     const sums = new Float64Array((width + 1) * (height + 1));
     const sum = (x: number, y: number) => sums[y * (width + 1) + x];
     for (let y = 0; y < height; y++) {
       let row = 0;
       for (let x = 0; x < width; x++) {
         row += points[y * width + x];
         sums[(y + 1) * (width + 1) + x + 1] = sum(x + 1, y) + row;
       }
     }

     const result = blank(width, height);
     const image = result.context.createImageData(width, height);
     for (let y = 0; y < height; y++)
       for (let x = 0; x < width; x++) {
         const [x0, x1] = [Math.max(0, x - reach), Math.min(width, x + reach)];
         const [y0, y1] = [Math.max(0, y - reach), Math.min(height, y + reach)];
         const total = sum(x1, y1) - sum(x1, y0) - sum(x0, y1) + sum(x0, y0);
         const average = total / ((x1 - x0) * (y1 - y0));
         const at = 4 * (y * width + x);
         image.data[at] =
           image.data[at + 1] =
           image.data[at + 2] =
             (255 * (points[y * width + x] / average - 0.35)) / 0.6;
         image.data[at + 3] = 255;
       }
     result.context.putImageData(image, 0, 0);
     return result.canvas;
   }

   /**
    * Whether the sign in a box is the empty place `<`: its ink meets the left side only half-way up,
    * and none stands on the right at that height, as it would in K, L, C or E.
    */
   function isWedge({ points, width }: Grey, [left, right]: Span, [top, bottom]: Span) {
     let dark = 255;
     let light = 0;
     for (let y = top; y < bottom; y++)
       for (let x = left; x < right; x++) {
         const point = points[y * width + x];
         dark = Math.min(dark, point);
         light = Math.max(light, point);
       }
     if (light - dark < 50) return false;

     const ink = (x: number, y: number) => points[y * width + x] < (dark + light) / 2;
     const starts: Span[] = [];
     let end = -1;
     for (let y = top; y < bottom; y++) {
       let start = -1;
       for (let x = left; x < right; x++)
         if (ink(x, y)) {
           if (start < 0) start = x;
           end = Math.max(end, x);
         }
       if (start >= 0) starts.push([y, start]);
     }
     if (!starts.length) return false;
     const start = Math.min(...starts.map(([, x]) => x));
     const first = starts[0][0];
     const wide = end - start;
     const tall = starts[starts.length - 1][0] - first;
     if (wide < 5 || tall < 6) return false;

     const atLeft = starts.filter(([, x]) => x <= start + wide * 0.3).map(([y]) => (y - first) / tall);
     let atRight = 0;
     for (let y = Math.round(first + tall * 0.42); y <= first + tall * 0.58; y++)
       for (let x = Math.round(start + wide * 0.6); x <= end; x++) if (ink(x, y)) atRight++;
     return (
       atLeft.every((height) => height >= 0.2 && height <= 0.8) &&
       atLeft.length <= tall * 0.55 &&
       atRight <= wide * 0.4
     );
   }

   /**
    * The lines again, sign by sign. The print has a fixed pitch, so each sign is put in its own place,
    * and a place the reader left out or took for one of the letters `<` resembles is looked at again.
    * A place it left out that is not empty reads as `?`: a sign stands there, and nobody knows which.
    */
   function placedText(page: Page, canvas: HTMLCanvasElement) {
     const grey = greyOf(canvas);
     const lines = (page.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((p) => p.lines));
     return lines
       .flatMap((line) => {
         const signs = line.words
           .flatMap((word) => word.symbols)
           .filter((sign) => /[A-Z0-9<]/.test(sign.text));
         if (signs.length < 28) return [];
         const middle = ({ bbox }: Sign) => (bbox.x0 + bbox.x1) / 2;
         const middles = signs.map(middle);
         const gaps = middles
           .slice(1)
           .map((x, i) => x - middles[i])
           .filter((gap) => gap > 10)
           .sort((a, b) => a - b);
         const usual = gaps[gaps.length >> 1];
         const near = gaps.filter((gap) => Math.abs(gap / usual - 1) < 0.18);
         const about = near.reduce((sum, gap) => sum + gap, 0) / near.length;

         // The pitch, and where it starts, that bring the signs closest to whole places.
         let best = { fit: -1, pitch: about, start: 0 };
         for (let pitch = about * 0.985; pitch <= about * 1.015; pitch += 0.02) {
           let [cos, sin] = [0, 0];
           for (const x of middles) {
             cos += Math.cos((2 * Math.PI * x) / pitch);
             sin += Math.sin((2 * Math.PI * x) / pitch);
           }
           const fit = Math.hypot(cos, sin);
           if (fit > best.fit)
             best = { fit, pitch, start: (Math.atan2(sin, cos) / (2 * Math.PI)) * pitch };
         }

         const { pitch, start } = best;
         const place = (sign: Sign) => Math.round((middle(sign) - start) / pitch);
         const off = (sign: Sign) => Math.abs(middle(sign) - start - place(sign) * pitch);
         const places = signs.map(place);
         let text = "";
         for (let at = Math.min(...places); at <= Math.max(...places); at++) {
           const here = signs.filter((_, i) => places[i] === at).sort((a, b) => off(a) - off(b));
           const box: Span = [
             Math.round(start + (at - 0.5) * pitch),
             Math.round(start + (at + 0.5) * pitch),
           ];
           const empty =
             here.every((sign) => /[KLCSEX<]/.test(sign.text)) &&
             isWedge(grey, box, [line.bbox.y0, line.bbox.y1]);
           text += empty ? "<" : (here[0]?.text ?? "?");
         }
         return [text];
       })
       .join("\n");
   }

   /** What the reader's own files are called once built; the last is packed, and unpacked by the reader. */
   const PROGRAM = new URL("tesseract.js/dist/worker.min.js", import.meta.url).href;
   const CORE = new URL("tesseract.js-core/tesseract-core-simd-lstm.wasm.js", import.meta.url).href;
   const ENGLISH = new URL(
     "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
     import.meta.url,
   ).href;

   /** The details in a picture of a passport, or null when its lines cannot be read or do not check out. */
   export async function readPassportPicture(file: Blob): Promise<PassportDetails | null> {
     const picture = await createImageBitmap(file);
     const lines = linesIn(picture);
     picture.close();
     if (!lines) return null;
     const canvas = evened(lines);

     const { createWorker, OEM, PSM } = await import("tesseract.js");
     const reader = await createWorker("eng", OEM.LSTM_ONLY, {
       workerPath: PROGRAM,
       workerBlobURL: false,
       corePath: CORE,
       // The reader adds "/eng.traineddata.gz" to this; after the # that is no part of the address.
       langPath: `${ENGLISH}#`,
       cacheMethod: "none",
     });
     try {
       await reader.setParameters({
         tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
         tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
         user_defined_dpi: "300",
       });
       const { data } = await reader.recognize(canvas, {}, { text: true, blocks: true });
       return readPassport(data.text, placedText(data, canvas));
     } finally {
       await reader.terminate();
     }
   }
   ```

   The resulting file's Git blob is 60cc30077426340249c4acc6955b173951a7380a.

120. Check whether `apps/web/src/lib/passport.test.ts` contains `function lines({`; if so record Already Applied when its Git blob is 17dfb6a97f18ed1e98388e825e33bb510b5284ac, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the passport line unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { checkDigit, readPassport } from "./passport";

   const TODAY = "2020-12-22";
   const pad = (text: string, length: number) => text.padEnd(length, "<");
   const checked = (text: string) => text + checkDigit(text);

   /** The two lines of a made-up passport. */
   function lines({
     issuer = "EGY",
     nationality = "EGY",
     names = "HASSAN<<LAILA<NOUR",
     number = "A12345678",
     birth = "900214",
     expiry = "250630",
   } = {}) {
     const second = [checked(pad(number, 9)), checked(birth), checked(expiry + pad("", 14))];
     const parts = `${second[0]}${pad(nationality, 3)}${second[1]}F${checked(expiry)}${pad("", 14)}0`;
     return [pad(`P<${pad(issuer, 3)}${names}`, 44), parts + checkDigit(second.join(""))];
   }
   const read = (from?: Parameters<typeof lines>[0]) => readPassport(lines(from).join("\n"), "", TODAY);

   const LAILA = {
     firstName: "LAILA NOUR",
     familyName: "HASSAN",
     birthDate: "1990-02-14",
     nationality: "EG",
     passportNumber: "A12345678",
     passportExpiry: "2025-06-30",
   };

   describe("readPassport", () => {
     it("reads ICAO's own specimen", () => {
       const specimen = [
         "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<",
         "L898902C36UTO7408122F1204159ZE184226B<<<<<10",
       ];
       expect(checkDigit("L898902C3")).toBe("6");
       // Utopia is no country, so its passport is no passport.
       expect(readPassport(specimen.join("\n"), "", TODAY)).toBeNull();
       const german = specimen.map((line) => line.replace("UTO", "D<<")).join("\n");
       expect(readPassport(german, "", TODAY)).toEqual({
         firstName: "ANNA MARIA",
         familyName: "ERIKSSON",
         birthDate: "1974-08-12",
         nationality: "DE",
         passportNumber: "L898902C3",
         passportExpiry: "2012-04-15",
       });
     });

     it("reads the lines however they arrive", () => {
       const [first, second] = lines();
       expect(first).toHaveLength(44);
       expect(second).toHaveLength(44);
       expect(read()).toEqual(LAILA);
       for (const text of [
         `  ${first}\r\n${second}  \r\n`,
         first + second,
         `${first}\n${second}`.toLowerCase(),
         `PASSPORT\nHassan\n${first}\n${second}\n`,
         `${first.replaceAll("<<", "«")}\n${second.replaceAll("<", "‹ ")}`,
       ])
         expect(readPassport(text, "", TODAY), text).toEqual(LAILA);
     });

     it("refuses a number, a birth date or an expiry date whose check digit disagrees", () => {
       const [first, second] = lines();
       for (const at of [3, 9, 15, 19, 23, 27]) {
         const wrong = second.slice(0, at) + ((Number(second[at]) + 1) % 10) + second.slice(at + 1);
         expect(readPassport(`${first}\n${wrong}`, "", TODAY), wrong).toBeNull();
       }
       expect(readPassport(first, "", TODAY)).toBeNull();
       expect(readPassport("", "", TODAY)).toBeNull();
       expect(readPassport("a customer's note", "", TODAY)).toBeNull();
     });

     it("refuses a date that does not exist and a country that is not one", () => {
       expect(read({ birth: "900230" })).toBeNull();
       expect(read({ expiry: "311301" })).toBeNull();
       expect(read({ nationality: "QQQ", issuer: "QQQ" })).toBeNull();
     });

     it("puts a birth in the past and an expiry in this century", () => {
       expect(read({ birth: "201222" })?.birthDate).toBe("2020-12-22");
       expect(read({ birth: "201223" })?.birthDate).toBe("1920-12-23");
       expect(read({ birth: "000101" })?.birthDate).toBe("2000-01-01");
       expect(read({ expiry: "251231" })?.passportExpiry).toBe("2025-12-31");
     });

     it("settles O and 0 by the check digit, and leaves the number out when both readings agree", () => {
       const [first, second] = lines({ number: "L01234567" });
       expect(second.startsWith("L0")).toBe(true);
       for (const wrong of [second.replace("L0", "LO"), second.replace("L0", "LO0")])
         expect(readPassport(`${first}\n${wrong}`, "", TODAY)?.passportNumber).toBe("L01234567");
       // At weights 7 and 3 the two letters add 8 and 2: the check digit cannot tell 00 from OO.
       const twice = lines({ number: "00A234567" });
       const doubled = twice[1].replace("00A", "00OA");
       expect(readPassport(`${twice[0]}\n${doubled}`, "", TODAY)).toMatchObject({
         passportNumber: "",
         birthDate: "1990-02-14",
       });
     });

     it("leaves out a number that keeps a letter O, whose check digit proves too little", () => {
       // Measured on a poor picture: C read as 4 and 00 as OO, and every check digit still agrees.
       const [first, second] = lines({ number: "C59700689" });
       const misread = second.replace("C59700689", "4597OO689");
       expect(checkDigit("4597OO689")).toBe(checkDigit("C59700689"));
       for (const text of [misread, lines({ number: "AO1234567" })[1]])
         expect(readPassport(`${first}\n${text}`, "", TODAY), text).toEqual({ ...LAILA, passportNumber: "" });
     });

     it("takes names and nationality only when both lines name the same country", () => {
       const { firstName, familyName, nationality, ...rest } = LAILA;
       expect([firstName, familyName, nationality].every(Boolean)).toBe(true);
       const none = { ...rest, firstName: "", familyName: "", nationality: "" };
       expect(read({ issuer: "SAU" })).toEqual(none);
       expect(readPassport(lines()[1], "", TODAY)).toEqual(none);
     });

     it("takes a number only when the line's last check digit agrees too", () => {
       const [first, second] = lines();
       expect(readPassport(`${first}\n${second}`, "", TODAY)).toEqual(LAILA);
       const last = (Number(second[43]) + 1) % 10;
       for (const doubtful of [second.slice(0, 43) + last, second.slice(0, 40)])
         expect(readPassport(`${first}\n${doubtful}`, "", TODAY), doubtful).toEqual({
           ...LAILA,
           passportNumber: "",
         });
       // Seen in a poor picture: the first sign lost and the rest moved along, its own check digit agreeing.
       const moved = checked("194638683") + lines({ number: "A19463868" })[1].slice(10);
       expect(readPassport(`${first}\n${moved}`, "", TODAY)?.passportNumber).toBe("");
     });

     it("takes the last check digit from either reading, or a number both readings give", () => {
       const [first, second] = lines();
       const text = `${first}\n${second.slice(0, 28)}<<<K<LKLLK<<K0`;
       const number = (placed: string) => readPassport(text, `${first}\n${placed}`, TODAY)?.passportNumber;
       // The empty places were garbled as text and are clear on the line's pitch.
       expect(number(second)).toBe(LAILA.passportNumber);
       // The last sign is not read anywhere, and both readings still give one number.
       expect(number(second.slice(0, 43) + "?")).toBe(LAILA.passportNumber);
       // Two numbers, and only one of them agrees with the last check digit.
       const other = checked("A12345679") + second.slice(10);
       expect(readPassport(`${first}\n${other}`, `${first}\n${second}`, TODAY)?.passportNumber).toBe(
         LAILA.passportNumber,
       );
       // Two numbers that both agree with it, as an A and a K, or a 1 and an L, count the same: a person settles that.
       for (const lookalike of ["K12345678", "AL2345678"])
         expect(number(checked(lookalike) + second.slice(10)), lookalike).toBe("");
     });

     it("finds the second line behind a few signs read from the picture's edge", () => {
       const [first, second] = lines();
       for (const edge of ["1", "1 ", "4???"])
         expect(readPassport(`${first}\n${edge}${second}`, "", TODAY), edge).toEqual(LAILA);
     });

     it("leaves out a name with an unread sign, and both names when the filler was misread", () => {
       const [first, second] = lines();
       const names = (line: string) => {
         const found = readPassport(`${first}\n${second}`, line, TODAY);
         return [found?.familyName, found?.firstName, found?.nationality];
       };
       expect(names(first)).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
       // The text above reads every name, and still a doubt on the line's pitch wins.
       expect(names(first.replace("LAILA", "LA?LA"))).toEqual(["HASSAN", "", "EG"]);
       expect(names(first.replace("HASSAN", "HAS?AN"))).toEqual(["", "LAILA NOUR", "EG"]);
       expect(names(first.replace("HASSAN<<", "HASSAN<?"))).toEqual(["", "", "EG"]);
       expect(names(first.replace("NOUR<<<<<", "NOUR<<<<C"))).toEqual(["", "", "EG"]);
       // An unread country, or no line on the pitch at all: the text's names are not taken instead.
       for (const line of [first.replace("EGY", "?GY"), second])
         expect(names(line)).toEqual(["", "", ""]);
       // Stray marks before the line, an unread first sign or kind of document: no doubt about names.
       expect(names(`1???${first}`)).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
       expect(names(first.replace("P<", "P??<"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
       expect(names(first.replace("P<", "?<"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
       expect(names(first.replace("P<", "P?"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
     });

     it("reads one name, short names and names that fill the line", () => {
       expect(read({ names: "SUKARNO" })).toMatchObject({ familyName: "SUKARNO", firstName: "" });
       expect(read({ names: "LEE<<LEE" })).toMatchObject({ familyName: "LEE", firstName: "LEE" });
       expect(read({ names: "HASSANKLAILA".padEnd(39, "K") })).toMatchObject({
         familyName: "",
         firstName: "",
       });
       expect(read({ names: "EL<SAYED<<ALI" })).toMatchObject({
         familyName: "EL SAYED",
         firstName: "ALI",
       });
       expect(read({ names: "ABDELRAHMAN<<MOHAMED<ABDELMONEIM<ELSAY" })).toMatchObject({
         familyName: "ABDELRAHMAN",
         firstName: "MOHAMED ABDELMONEIM ELSAY",
       });
     });

     it("takes the names read on the line's pitch and the number from the reading that has it", () => {
       const [first, second] = lines();
       const misread = `${first.replace("LAILA<NOUR<<<<", "LAILAKNOURKLKL")}\n${second}`;
       const placed = `${first}\n${second.replace("A1", "A?")}`;
       expect(readPassport(misread, placed, TODAY)).toEqual(LAILA);
       expect(readPassport("nothing here", `${first}\n${second}`, TODAY)).toEqual(LAILA);
     });

     it("knows the codes that are not countries of their own", () => {
       expect(read({ issuer: "GBD", nationality: "GBD" })?.nationality).toBe("GB");
       expect(read({ issuer: "RKS", nationality: "RKS" })?.nationality).toBe("XK");
       expect(read({ issuer: "XXA", nationality: "XXA" })).toMatchObject({
         familyName: "HASSAN",
         nationality: "",
       });
     });
   });
   ```

   The resulting file's Git blob is 17dfb6a97f18ed1e98388e825e33bb510b5284ac.

121. Check whether `apps/web/src/lib/passport.ts` contains `export interface PassportDetails {`; if so record Already Applied when its Git blob is 34ab02cc2353216c5adac2246553f490d0269a92, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the passport line rules and check digits), and change nothing else:

   ```text
   import { zonedDay } from "@/lib/crm-params";

   /*
    * The two machine-readable lines at the foot of a passport's picture page (ICAO Doc 9303 part 4,
    * TD3): 44 signs each, `<` for an empty place, and check digits over the number, the birth date and
    * the expiry date. Those digits decide what is accepted here. Names and nationality have none, so
    * they are taken only when both lines name the same country, and a person checks every field.
    */

   /** What the lines said; "" for a detail that could not be confirmed. */
   export interface PassportDetails {
     firstName: string;
     familyName: string;
     birthDate: string;
     /** Two letters, as the country list holds it. */
     nationality: string;
     passportNumber: string;
     passportExpiry: string;
   }

   /** Every ISO 3166-1 country, its three letters and then its two. */
   const ISO = `
     ABWAW AFGAF AGOAO AIAAI ALAAX ALBAL ANDAD AREAE ARGAR ARMAM ASMAS ATAAQ ATFTF ATGAG AUSAU AUTAT AZEAZ BDIBI
     BELBE BENBJ BESBQ BFABF BGDBD BGRBG BHRBH BHSBS BIHBA BLMBL BLRBY BLZBZ BMUBM BOLBO BRABR BRBBB BRNBN BTNBT
     BVTBV BWABW CAFCF CANCA CCKCC CHECH CHLCL CHNCN CIVCI CMRCM CODCD COGCG COKCK COLCO COMKM CPVCV CRICR CUBCU
     CUWCW CXRCX CYMKY CYPCY CZECZ DEUDE DJIDJ DMADM DNKDK DOMDO DZADZ ECUEC EGYEG ERIER ESHEH ESPES ESTEE ETHET
     FINFI FJIFJ FLKFK FRAFR FROFO FSMFM GABGA GBRGB GEOGE GGYGG GHAGH GIBGI GINGN GLPGP GMBGM GNBGW GNQGQ GRCGR
     GRDGD GRLGL GTMGT GUFGF GUMGU GUYGY HKGHK HMDHM HNDHN HRVHR HTIHT HUNHU IDNID IMNIM INDIN IOTIO IRLIE IRNIR
     IRQIQ ISLIS ISRIL ITAIT JAMJM JEYJE JORJO JPNJP KAZKZ KENKE KGZKG KHMKH KIRKI KNAKN KORKR KWTKW LAOLA LBNLB
     LBRLR LBYLY LCALC LIELI LKALK LSOLS LTULT LUXLU LVALV MACMO MAFMF MARMA MCOMC MDAMD MDGMG MDVMV MEXMX MHLMH
     MKDMK MLIML MLTMT MMRMM MNEME MNGMN MNPMP MOZMZ MRTMR MSRMS MTQMQ MUSMU MWIMW MYSMY MYTYT NAMNA NCLNC NERNE
     NFKNF NGANG NICNI NIUNU NLDNL NORNO NPLNP NRUNR NZLNZ OMNOM PAKPK PANPA PCNPN PERPE PHLPH PLWPW PNGPG POLPL
     PRIPR PRKKP PRTPT PRYPY PSEPS PYFPF QATQA REURE ROURO RUSRU RWARW SAUSA SDNSD SENSN SGPSG SGSGS SHNSH SJMSJ
     SLBSB SLESL SLVSV SMRSM SOMSO SPMPM SRBRS SSDSS STPST SURSR SVKSK SVNSI SWESE SWZSZ SXMSX SYCSC SYRSY TCATC
     TCDTD TGOTG THATH TJKTJ TKLTK TKMTM TLSTL TONTO TTOTT TUNTN TURTR TUVTV TWNTW TZATZ UGAUG UKRUA UMIUM URYUY
     USAUS UZBUZ VATVA VCTVC VENVE VGBVG VIRVI VNMVN VUTVU WLFWF WSMWS XKKXK YEMYE ZAFZA ZMBZM ZWEZW
   `;

   /** The passport codes that are not ISO's: Germany's one letter, the kinds of British national, Kosovo. */
   const OTHERS = "D:DE GBD:GB GBN:GB GBO:GB GBP:GB GBS:GB RKS:XK";

   /** Codes a passport may carry that name no country: organisations, refugees, stateless persons. */
   const NO_COUNTRY = "EUE UNA UNK UNO XOM XPO XXA XXB XXC XXX";

   const COUNTRIES = new Map<string, string>([
     ...ISO.trim().split(/\s+/).map((pair): [string, string] => [pair.slice(0, 3), pair.slice(3)]),
     ...OTHERS.split(" ").map((pair) => pair.split(":") as [string, string]),
     ...NO_COUNTRY.split(" ").map((code): [string, string] => [code, ""]),
   ]);

   /** What a reader takes for a letter where only a digit can stand, and the other way round. */
   const DIGITS: Record<string, string> = {
     O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", B: "8", G: "6", A: "4", T: "7",
   };
   const LETTERS: Record<string, string> = { 0: "O", 1: "I", 2: "Z", 4: "A", 5: "S", 6: "G", 8: "B" };

   const swap = (text: string, signs: Record<string, string>) =>
     [...text].map((sign) => signs[sign] ?? sign).join("");
   const digits = (text: string) => swap(text, DIGITS);
   const letters = (text: string) => swap(text, LETTERS);
   const trimmed = (text: string) => text.replace(/<+$/, "");

   /** The check digit of a run of signs: weights 7, 3, 1; A is 10; an empty place is 0. */
   export function checkDigit(text: string): string {
     const sum = [...text].reduce((total, sign, at) => {
       const value = sign === "<" ? 0 : /\d/.test(sign) ? Number(sign) : sign.charCodeAt(0) - 55;
       return total + value * [7, 3, 1][at % 3];
     }, 0);
     return String(sum % 10);
   }

   /**
    * The document number: as read when its check digit agrees, otherwise the one reading of its O and 0
    * signs that does. "" when several would, or when it keeps a letter O: issuers avoid that letter, and
    * two of them can cancel out another sign's misreading. null when none does.
    */
   function documentNumber(read: string, check: string): string | null {
     const agrees = (text: string) => /^[A-Z0-9]+<*$/.test(text) && checkDigit(text) === check;
     // One sign too many is a doubled O or 0: the reader gave both.
     const texts =
       read.length === 9
         ? [read]
         : [...read].flatMap((_, at) =>
             /^[O0]{2}$/.test(read.slice(at, at + 2)) ? [read.slice(0, at) + read.slice(at + 1)] : [],
           );
     if (read.length === 9 && agrees(read) && !read.includes("O")) return trimmed(read);

     const found = new Set<string>();
     for (const text of texts) {
       const spots = [...text].flatMap((sign, at) => (/[O0]/.test(sign) ? [at] : []));
       if (spots.length > 5) continue;
       for (let choice = 0; choice < 1 << spots.length; choice++) {
         const signs = [...text];
         spots.forEach((at, bit) => (signs[at] = (choice >> bit) & 1 ? "O" : "0"));
         if (agrees(signs.join(""))) found.add(trimmed(signs.join("")));
       }
     }
     if (found.size === 0) return null;
     const [number] = found;
     return found.size === 1 && !number.includes("O") ? number : "";
   }

   /** Six digits as a day, or null when there is no such day. A birth is never in the future. */
   function day(text: string, today: string, birth: boolean): string | null {
     const rest = `${text.slice(0, 2)}-${text.slice(2, 4)}-${text.slice(4)}`;
     const date = birth && `20${rest}` > today ? `19${rest}` : `20${rest}`;
     const time = new Date(`${date}T00:00:00Z`);
     return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(date) ? date : null;
   }

   type Second = Pick<PassportDetails, "birthDate" | "passportNumber" | "passportExpiry"> & {
     country: string;
     /** What the last check digit covers, up to the expiry date, and what this line shows after it. */
     covered: string;
     rest: string;
   };

   /** Whether the last check digit agrees, over the number, both dates and `rest`, the holder's own number. */
   const agreesOverall = (covered: string, rest: string) =>
     /^[A-Z0-9<]{15}[A-Z0-9]/.test(rest) && checkDigit(covered + rest.slice(0, 15)) === digits(rest[15]);

   /** The second line: found by a real country code with a birth and an expiry date that check out. */
   function secondLine(line: string, today: string): Second | null {
     // A picture's edge can put up to four signs before the number.
     for (let at = 10; at <= 14 && at + 18 <= line.length; at++) {
       const country = trimmed(letters(line.slice(at, at + 3)));
       const birth = digits(line.slice(at + 3, at + 10));
       const expiry = digits(line.slice(at + 11, at + 18));
       const dated = [birth, expiry].every(
         (text) => /^\d{7}$/.test(text) && checkDigit(text.slice(0, 6)) === text[6],
       );
       if (!COUNTRIES.has(country) || !dated) continue;

       const birthDate = day(birth.slice(0, 6), today, true);
       const passportExpiry = day(expiry.slice(0, 6), today, false);
       if (!birthDate || !passportExpiry) continue;

       for (const from of [at - 10, at - 11]) {
         if (from < 0) continue;
         const check = digits(line[at - 1]);
         const passportNumber = documentNumber(line.slice(from, at - 1), check);
         if (passportNumber === null) continue;
         const covered = passportNumber.padEnd(9, "<") + check + birth + expiry;
         return { country, birthDate, passportExpiry, passportNumber, covered, rest: line.slice(at + 18) };
       }
     }
     return null;
   }

   /**
    * The first line of a passport this country issued: the family name, two empty places and the given
    * names. No check digit covers a name, so one with an unread sign stays empty, and both do when the
    * empty places were not all read as empty: a picture that poor misreads names too.
    */
   function firstLine(line: string, country: string) {
     const issued = [...line.matchAll(/(?=[P?][A-Z<?](...))/g)].find(
       ([, code]) => trimmed(letters(code)) === country,
     );
     if (!issued) return null;
     const rest = letters(line.slice(issued.index + 5, issued.index + 44));
     // Three empty places in a row end the names.
     const [names] = rest.split("<<<");
     const clear = rest.includes("<<") && /^<*$/.test(rest.slice(names.length));
     const [family, given = ""] = clear ? trimmed(names).split("<<") : [""];
     const spaced = (text: string) => (text.includes("?") ? "" : text.replace(/</g, " ").trim());
     return { familyName: spaced(family), firstName: spaced(given) };
   }

   /** The lines in a text: a hardware reader joins the two, and a phone may print the empty places as « or ‹. */
   function linesOf(text: string): string[] {
     return text
       .toUpperCase()
       .replace(/«/g, "<<")
       .replace(/‹/g, "<")
       .split(/\r?\n/)
       .map((line) => line.replace(/[^A-Z0-9<?]/g, ""))
       .flatMap((line) => (line.length >= 80 ? [line.slice(0, 44), line.slice(44)] : [line]))
       .filter((line) => line.length > 20)
       .reverse();
   }

   /**
    * The details in the text of a passport's machine-readable lines, or null when they do not check
    * out. `placed` is a second reading of the same picture, sign by sign on the line's fixed pitch,
    * and the only one trusted for names: in the first, empty places are taken for letters.
    */
   export function readPassport(
     text: string,
     placed = "",
     today = zonedDay(new Date().toISOString()),
   ): PassportDetails | null {
     const read = linesOf(text);
     const onPitch = linesOf(placed);

     const found = (lines: string[]) => lines.flatMap((line) => secondLine(line, today) ?? []);
     const [asText, asPlaced] = [found(read), found(onPitch)];
     const seconds = [...asText, ...asPlaced];
     if (!seconds.length) return null;

     // A number whose signs moved, one lost and another put in, can pass its own check digit. So it is
     // taken only when the line's last check digit agrees too, in either reading as the first often
     // garbles the empty places before it, or when both readings give the same number. Two confirmed
     // numbers that differ settle nothing: no check digit tells an A from a K.
     const confirmed = seconds.filter(
       ({ covered, passportNumber }) =>
         seconds.some(({ rest }) => agreesOverall(covered, rest)) ||
         [asText, asPlaced].every((one) => one.some((other) => other.passportNumber === passportNumber)),
     );
     const sure = confirmed.every((one) => one.passportNumber === confirmed[0].passportNumber)
       ? confirmed[0]
       : undefined;
     const { country, birthDate, passportExpiry } = sure ?? seconds[0];
     const names = (placed ? onPitch : read)
       .map((line) => firstLine(line, country))
       .find((first) => first !== null);
     return {
       birthDate,
       passportExpiry,
       passportNumber: sure?.passportNumber ?? "",
       firstName: names?.firstName ?? "",
       familyName: names?.familyName ?? "",
       nationality: names ? (COUNTRIES.get(country) ?? "") : "",
     };
   }
   ```

   The resulting file's Git blob is 34ab02cc2353216c5adac2246553f490d0269a92.

122. Check whether `apps/web/src/lib/staff.test.ts` contains `test("a member who is switched off is inactive, even one who never signed up", () => {`; if so record Already Applied when its Git blob is 0356e95bd36f98021838e5cbd1021017da82e43b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the team filter unit tests), and change nothing else:

   ```text
   import { expect, test } from "vitest";
   import { filterStaff, staffChoices, staffFilter, staffStatus } from "./staff";

   const CAIRO = { id: "11111111-1111-4111-8111-111111111111", name: "Cairo" };
   const ALEX = { id: "22222222-2222-4222-8222-222222222222", name: "Alexandria" };
   const team = [
     { fullName: "Amal Nour", email: "amal@example.test", isActive: true, invited: false, roles: ["ceo", "finance_manager"], branch: CAIRO },
     { fullName: "Basem Adel", email: "b.adel@example.test", isActive: true, invited: true, roles: ["employee"], branch: ALEX },
     { fullName: "سامية رفعت", email: "samia@example.test", isActive: false, invited: true, roles: [], branch: null },
   ];
   const names = (query: Parameters<typeof staffFilter>[0]) => filterStaff(team, staffFilter(query)).map((m) => m.fullName);

   test("a member who is switched off is inactive, even one who never signed up", () => {
     expect(team.map(staffStatus)).toEqual(["active", "invited", "inactive"]);
   });

   test("each filter narrows the team, and together they all apply", () => {
     expect(names({})).toHaveLength(3);
     expect(names({ q: "ADEL" })).toEqual(["Basem Adel"]);
     expect(names({ q: "samia@" })).toEqual(["سامية رفعت"]);
     expect(names({ q: "رفعت" })).toEqual(["سامية رفعت"]);
     expect(names({ status: "invited" })).toEqual(["Basem Adel"]);
     expect(names({ role: "ceo" })).toEqual(["Amal Nour"]);
     expect(names({ branch: ALEX.id })).toEqual(["Basem Adel"]);
     expect(names({ role: "ceo", branch: ALEX.id })).toEqual([]);
   });

   test("a filter the page does not know is no filter", () => {
     expect(staffFilter({ status: "sleeping", role: "Owner'; --", branch: "cairo", q: ["a", "b"] })).toMatchObject({ status: null, role: null, branch: null });
     expect(staffFilter({ role: ["ceo", "owner"] }).role).toBeNull();
   });

   test("the choices are the roles and branches the team has, each once and in order", () => {
     expect(staffChoices(team)).toEqual({ roles: ["ceo", "employee", "finance_manager"], branches: [ALEX, CAIRO] });
   });
   ```

   The resulting file's Git blob is 0356e95bd36f98021838e5cbd1021017da82e43b.

123. Check whether `apps/web/src/lib/staff.ts` contains `export const STAFF_STATUSES = ["active", "invited", "inactive"] as const;`; if so record Already Applied when its Git blob is 95e98e43763c1ccdd8a30df09ba04b00e60c38ad, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the team filter rules), and change nothing else:

   ```text
   import { isUuid, searchTerm } from "./crm-params";

   /** Where a member stands: signed up and active, invited but not yet signed up, or switched off (which wins over both). */
   export const STAFF_STATUSES = ["active", "invited", "inactive"] as const;
   export type StaffStatus = (typeof STAFF_STATUSES)[number];

   type Raw = string | string[] | undefined;
   type Member = { fullName: string; email: string; isActive: boolean; invited: boolean; roles: readonly string[]; branch: { id: string; name: string } | null };
   export type StaffFilter = { q: string; status: StaffStatus | null; role: string | null; branch: string | null };

   export const staffStatus = (member: Pick<Member, "isActive" | "invited">): StaffStatus => (!member.isActive ? "inactive" : member.invited ? "invited" : "active");

   /** The team list's filters from its URL; anything it does not know is no filter, never an error. */
   export function staffFilter(query: { q?: Raw; status?: Raw; role?: Raw; branch?: Raw }): StaffFilter {
     return {
       q: searchTerm(query.q),
       status: STAFF_STATUSES.find((s) => s === query.status) ?? null,
       role: typeof query.role === "string" && /^[a-z][a-z0-9_]{0,59}$/.test(query.role) ? query.role : null,
       branch: typeof query.branch === "string" && isUuid(query.branch) ? query.branch : null,
     };
   }

   /** The members a filter leaves, in their own order; the text is looked for in the name and the email. */
   export function filterStaff<T extends Member>(members: readonly T[], { q, status, role, branch }: StaffFilter): T[] {
     const text = q.toLowerCase();
     return members.filter(
       (m) =>
         (!text || m.fullName.toLowerCase().includes(text) || m.email.toLowerCase().includes(text)) &&
         (!status || staffStatus(m) === status) &&
         (!role || m.roles.includes(role)) &&
         (!branch || m.branch?.id === branch),
     );
   }

   /** The roles and branches the team really has, so a filter never offers an empty answer. */
   export function staffChoices(members: readonly Member[]) {
     const branches = new Map(members.flatMap((m) => (m.branch ? [[m.branch.id, m.branch.name] as const] : [])));
     return {
       roles: [...new Set(members.flatMap((m) => m.roles))].sort(),
       branches: [...branches].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
     };
   }
   ```

   The resulting file's Git blob is 95e98e43763c1ccdd8a30df09ba04b00e60c38ad.

124. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, the root package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-372: Company control screens, bulk actions and passport reading.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the administration end-to-end tests with filters and copied access. `check: blob apps/web/e2e/admin.spec.ts 749fde0360e6ac899d38134fc53d5e219b620dff`
- [x] Accepted content: the booking end-to-end tests with the passport picture and the credit warning. `check: blob apps/web/e2e/bookings.spec.ts 39444d1a787fe6fffcbdafbda7e46ea3c342770d`
- [x] Accepted content: the company screens end-to-end tests with settings that save in place. `check: blob apps/web/e2e/company.spec.ts dea8138ceec5d13bebf22a6f862bb03b02afef07`
- [x] Accepted content: the finance end-to-end tests. `check: blob apps/web/e2e/finance.spec.ts f048fdc914f545f8601a5e7b665182e8d144209b`
- [x] Accepted content: the routing end-to-end tests with bulk assignment and the size check beside the top bar. `check: blob apps/web/e2e/routing.spec.ts c2b3ec972f6926f40a730d780c926b2e3c4c43b7`
- [x] Accepted content: the end-to-end staff accounts. `check: blob apps/web/e2e/staff.ts 66581fcee5543cd1f309383da8ebd5318dc861e2`
- [x] Accepted content: the approval end-to-end tests with a price that changed. `check: blob apps/web/e2e/stewards.spec.ts 4b73459d4d2df56fed1506cbb6dca91a5fe3e0f4`
- [x] Accepted content: the shared browser test helpers, with target size judged clear of the fixed bars. `check: blob apps/web/e2e/support.ts 3a37d83f0733fcdf22c15d3f75a2df2f1397ccf7`
- [x] Accepted content: the menu and task end-to-end tests with bulk changes and the tick box size. `check: blob apps/web/e2e/tasks.spec.ts fbd506c778824762a19bb7f579e5edfdc48457be`
- [x] Accepted content: the Arabic messages of the new and changed screens. `check: blob apps/web/messages/ar.json 7a08cb6e4d9bc1a4c86574827e6d5f7690226aa5`
- [x] Accepted content: the English messages of the new and changed screens. `check: blob apps/web/messages/en.json ae4fb0c2829bd23a3235475fdc1de050dbcb8a42`
- [x] Accepted content: the web lockfile with the three pinned reader packages. `check: blob apps/web/package-lock.json c68f197145a6a1933359ba994c6401c0efea3301`
- [x] Accepted content: the web manifest with the three pinned reader packages. `check: blob apps/web/package.json 71210d9c81ab8539ecfe09beb8e0890288710cf9`
- [x] Accepted content: the browser test settings with two local workers and three hosted ones. `check: blob apps/web/playwright.config.ts c8ee967a62426d67c420d27a21d41d464c9cc413`
- [x] Accepted content: the local test accounts with the two access controllers. `check: blob apps/web/scripts/local-fixture.mjs 88b212923fc453a42110fa2e6bd1948f4c63e26e`
- [x] Accepted content: the branches screen for a new record. `check: blob apps/web/src/app/[locale]/app/admin/branches/new/page.tsx 08a52d5e3e7f5e0c64ca09daec5f9c38dfb9cca7`
- [x] Accepted content: the branches screen. `check: blob apps/web/src/app/[locale]/app/admin/branches/page.tsx 5258f7591acad1da6c4ace6449ac18abc0677832`
- [x] Accepted content: the roles screen. `check: blob apps/web/src/app/[locale]/app/admin/roles/page.tsx 06dc468ccd554042ab091472b2fd8324dd512888`
- [x] Accepted content: the team screen of one record. `check: blob apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx 65439acbccfa12ad596b3c8dca7acddd62b9c043`
- [x] Accepted content: the team screen for a new record. `check: blob apps/web/src/app/[locale]/app/admin/users/new/page.tsx e5557d31f9b7196844e6ba634ac30172d3cfd4c0`
- [x] Accepted content: the team screen. `check: blob apps/web/src/app/[locale]/app/admin/users/page.tsx 04fc3cffad56e80b402414ef3a5dd3c2eeb1d1ef`
- [x] Accepted content: the bookings screen of one record. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx b293349857e2b7a08ddbaf92c0ba9f77f9de452b`
- [x] Accepted content: the bookings board screen. `check: blob apps/web/src/app/[locale]/app/bookings/board/page.tsx 5d91c10af5e92bca0ba8d1a9bf6ef9bc7dc8ee4c`
- [x] Accepted content: the bookings screen for a new record. `check: blob apps/web/src/app/[locale]/app/bookings/new/page.tsx 8920d68445ed47f0ea55897d46fd8d3cd609737d`
- [x] Accepted content: the bookings screen. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx 0fa51357dd0d838355dafde9090088fbd3499adc`
- [x] Accepted content: the complaints screen of one record. `check: blob apps/web/src/app/[locale]/app/complaints/[id]/page.tsx 4f0e35df0bbdb4efbfbe620d66ae9881dc9a8eef`
- [x] Accepted content: the complaints screen for a new record. `check: blob apps/web/src/app/[locale]/app/complaints/new/page.tsx 2f22faf58b78b865ec4be099e5a1a69291be3d43`
- [x] Accepted content: the complaints screen. `check: blob apps/web/src/app/[locale]/app/complaints/page.tsx e28257a492c7cb4e7903671afa2818564600f19e`
- [x] Accepted content: the conversations screen of one record. `check: blob apps/web/src/app/[locale]/app/conversations/[id]/page.tsx 014eca4335b991e879472909c235e24cb60ea4d8`
- [x] Accepted content: the conversations screen for a new record. `check: blob apps/web/src/app/[locale]/app/conversations/new/page.tsx fc79dae4814e07e4a49e26e0d3326d8e9bcc7c9e`
- [x] Accepted content: the conversations screen. `check: blob apps/web/src/app/[locale]/app/conversations/page.tsx 64b3c2bf270a27d6caa0682bb1679333e0f1b3d2`
- [x] Accepted content: the CSV export of lead conversion. `check: blob apps/web/src/app/[locale]/app/conversion/export/route.ts f1305cc04daf363eeaed023194966167dfa22214`
- [x] Accepted content: the lead conversion screen. `check: blob apps/web/src/app/[locale]/app/conversion/page.tsx 0443ceecf5545dadffad119172a40c87556f49f5`
- [x] Accepted content: the customers screen of one record. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 4bf17911a8e20ee2946fb014aa42593115861da0`
- [x] Accepted content: the customers screen for a new record. `check: blob apps/web/src/app/[locale]/app/customers/new/page.tsx 91dba65c84dc7314a6aebecd29707e45c23b932c`
- [x] Accepted content: the customers screen. `check: blob apps/web/src/app/[locale]/app/customers/page.tsx fb461d6527e0707cb9a91096e9224afa1e1b0639`
- [x] Accepted content: the documents screen of one record. `check: blob apps/web/src/app/[locale]/app/documents/[id]/page.tsx 006ea1872b8a2e6f3ed591d2df4e07849121448d`
- [x] Accepted content: the documents screen for a new record. `check: blob apps/web/src/app/[locale]/app/documents/new/page.tsx 4326cc0c530541138b6a37e4a1d91b65a9f1e3ae`
- [x] Accepted content: the documents screen. `check: blob apps/web/src/app/[locale]/app/documents/page.tsx 8352973e794b974f04adfda412026d103560d4c1`
- [x] Accepted content: the CSV export of the record lists and the activity log. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts a580b759d2c67e70de68f7f88410ba4bed145f16`
- [x] Accepted content: the import screen. `check: blob apps/web/src/app/[locale]/app/import/page.tsx f4fc7b27e0c04610b927bef2fa40216ee31a5794`
- [x] Accepted content: the invoices screen of one record. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx 4c5870a9c16129156b8b6f19547e79fb1783ad6d`
- [x] Accepted content: the invoices screen for a new record. `check: blob apps/web/src/app/[locale]/app/invoices/new/page.tsx 56b61e4fca6332341e729d439ba169ac90fc184b`
- [x] Accepted content: the invoices screen. `check: blob apps/web/src/app/[locale]/app/invoices/page.tsx ddd0b6ac1892dd8a92392f3a184692747dbb9413`
- [x] Accepted content: the application layout with the company names of lists and groups. `check: blob apps/web/src/app/[locale]/app/layout.tsx d9ef57587261a4723e3d2697f0c17525c3985b23`
- [x] Accepted content: the leads screen of one record. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx 7b3efd998421aae00a2f25163d91a31933caba11`
- [x] Accepted content: the leads screen for a new record. `check: blob apps/web/src/app/[locale]/app/leads/new/page.tsx f506baf3d794de4e8f2a63ae13b1f9c35e04f20e`
- [x] Accepted content: the leads screen. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 4f34703e5d999045a28d127099bc515f1f46604e`
- [x] Accepted content: the CSV export of My sales. `check: blob apps/web/src/app/[locale]/app/my-sales/export/route.ts 767f8eaadf1991088758ac9e33e7030b22774c8e`
- [x] Accepted content: the My sales screen. `check: blob apps/web/src/app/[locale]/app/my-sales/page.tsx 8f61e6caf0dc4bbf51f8d5551155fea20aa4c742`
- [x] Accepted content: the notifications screen. `check: blob apps/web/src/app/[locale]/app/notifications/page.tsx 90f598b949833b6e4a8ba1e587a30bedf3743afc`
- [x] Accepted content: the workspace. `check: blob apps/web/src/app/[locale]/app/page.tsx c3dabc446cb29a732a67326cccfc34a7b03b1d9e`
- [x] Accepted content: the quotations screen of one record. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx fb89fe5bf33de68aab14f2cacc6ea273d5cf4007`
- [x] Accepted content: the quotations board screen. `check: blob apps/web/src/app/[locale]/app/quotations/board/page.tsx e24516c10e2e3ad1994f81f295d98671e98c2c27`
- [x] Accepted content: the quotations screen for a new record. `check: blob apps/web/src/app/[locale]/app/quotations/new/page.tsx bc8e2212793e264ff43d4b4a9d15b7fb000d1657`
- [x] Accepted content: the quotations screen. `check: blob apps/web/src/app/[locale]/app/quotations/page.tsx b305e5e91980e59e3b8f3b06816b87856af91b34`
- [x] Accepted content: the receipts screen of one record. `check: blob apps/web/src/app/[locale]/app/receipts/[id]/page.tsx 5abf8adfdfcd977dbabd5a525af42ededa938c53`
- [x] Accepted content: the refunds screen of one record. `check: blob apps/web/src/app/[locale]/app/refunds/[id]/page.tsx fe25a9a63638a494b7ed50520dbeb858db83ae38`
- [x] Accepted content: the refunds screen for a new record. `check: blob apps/web/src/app/[locale]/app/refunds/new/page.tsx 0f52d38e8f98496b89adefd21f0b0a5e40580f06`
- [x] Accepted content: the refunds screen. `check: blob apps/web/src/app/[locale]/app/refunds/page.tsx ef690598698a991760f33fac24bdfc8a336de40f`
- [x] Accepted content: the search screen. `check: blob apps/web/src/app/[locale]/app/search/page.tsx 1bd8309ae518bf2460804e10d4b37f5dc87c0f17`
- [x] Accepted content: the service requests screen of one record. `check: blob apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx fc134877e4c43998db72da90485a73a4e051ad6c`
- [x] Accepted content: the service requests screen for a new record. `check: blob apps/web/src/app/[locale]/app/service-requests/new/page.tsx 430d9e1579c818eba1455a74b9ff6224df655c31`
- [x] Accepted content: the service requests screen. `check: blob apps/web/src/app/[locale]/app/service-requests/page.tsx e82c33dd7c2559806027d24aeb5f425e76cd0460`
- [x] Accepted content: the account and company settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 9a23f66a0f267a3ac09be13cf1b3b245874e4dc4`
- [x] Accepted content: the statements screen. `check: blob apps/web/src/app/[locale]/app/statements/page.tsx 8b57a60d6f914fb22066d7b14066ee3608c60673`
- [x] Accepted content: the supplier payments screen for a new record. `check: blob apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx e4e88f9fbcef5a8bc39f586262e6407828829232`
- [x] Accepted content: the supplier payments screen. `check: blob apps/web/src/app/[locale]/app/supplier-payments/page.tsx 030acd6f5bce57cae30a9cd0743f25e5aeafddf2`
- [x] Accepted content: the suppliers screen of one record. `check: blob apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx debf98882d919490703ca56ea0bf0fed144e76c6`
- [x] Accepted content: the suppliers screen for a new record. `check: blob apps/web/src/app/[locale]/app/suppliers/new/page.tsx 337f99974dd8bff968a482c1831646703dec217f`
- [x] Accepted content: the suppliers screen. `check: blob apps/web/src/app/[locale]/app/suppliers/page.tsx f7123c71e8e068ea93e7258297dfeb417474fa56`
- [x] Accepted content: the tasks screen. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx e615383cb38a7eaee8253647ee2fa1f52dafa5f2`
- [x] Accepted content: the administration write actions. `check: blob apps/web/src/app/actions/admin.ts aedeae74f7be609756d6d8f3013e036c0536022c`
- [x] Accepted content: the CRM write actions with bulk assignment and the seen price. `check: blob apps/web/src/app/actions/crm.ts e869f7189b4d11282c7f6e4df8336c13cbdf12eb`
- [x] Accepted content: the settings, price cap and customer group write actions. `check: blob apps/web/src/app/actions/settings.ts fb08130683149613e1bb2b0694022df887b3de3b`
- [x] Accepted content: the theme styles with the pinned surface. `check: blob apps/web/src/app/globals.css 76099ed3a286d39b0d9394a500fe8ba0f667865d`
- [x] Accepted content: the menu groups and sections in one list. `check: blob apps/web/src/components/app/sections.ts ca5fb184f1e0c8ed8a8b593859704f3f3ca6e196`
- [x] Accepted content: the administration forms. `check: blob apps/web/src/components/crm/admin-forms.tsx f21bedad58ed35c1b7819ba78197df9a53181a45`
- [x] Accepted content: the booking list. `check: blob apps/web/src/components/crm/booking-list.tsx 147dbe63794b5a00c19acce06df978e9d7e9ab7a`
- [x] Accepted content: the customer picker. `check: blob apps/web/src/components/crm/customer-picker.tsx f3281a2a68782a4f6c3a017922cbc314f8f3563b`
- [x] Accepted content: the desk forms. `check: blob apps/web/src/components/crm/desk-forms.tsx a77c1feb73507d666c183c43765dad658f32de9b`
- [x] Accepted content: the desk list. `check: blob apps/web/src/components/crm/desk-list.tsx e4498959b15030dc7b364a8ac827d2eb305eac44`
- [x] Accepted content: the import form. `check: blob apps/web/src/components/crm/import-form.tsx bd5a67932f74c4eedc58237ae23d585cae75addb`
- [x] Accepted content: the page links of a list. `check: blob apps/web/src/components/crm/pagination.tsx 8796aeb48053d9f0e6b6253d21c1aa58a11944d9`
- [x] Accepted content: the quotation list. `check: blob apps/web/src/components/crm/quotation-list.tsx 0513d86650bf3589e0020a358e0095abd65abb9a`
- [x] Accepted content: the customer group rules in words. `check: blob apps/web/src/components/crm/segment-criteria.ts f86ae6bfce95de2b8ee1264bd8378ca3549954c0`
- [x] Accepted content: the customer group forms. `check: blob apps/web/src/components/crm/segment-forms.tsx 11d9be54c7b87ebb74798843087d89de763389cc`
- [x] Accepted content: the reminder, company settings, minimum markup and price cap forms. `check: blob apps/web/src/components/crm/settings-forms.tsx e3d9d9aa837f5c5d739301c1d945d2874b1190ce`
- [x] Accepted content: the record timeline. `check: blob apps/web/src/components/crm/timeline.tsx ec49c2c12d2fec6acda42f359f615a0bb88c27cc`
- [x] Accepted content: the visa board. `check: blob apps/web/src/components/crm/visa-board.tsx ab122d9abd691397c3224da271b67a746f31f06e`
- [x] Accepted content: the CRM write forms with one tick box size and row height for every list. `check: blob apps/web/src/components/crm/write-forms.tsx da655ceb997b3ed4507776b772712a78902513cd`
- [x] Accepted content: the Arabic Help guide. `check: blob apps/web/src/help/ar.ts 8f6e94fb81f9dcd55d5312736f4e3237cc6ae01e`
- [x] Accepted content: the English Help guide. `check: blob apps/web/src/help/en.ts 87a930051d2be024dac8d1eb6bd1cdf181374788`
- [x] Accepted content: the form parser unit tests. `check: blob apps/web/src/lib/crm-forms.test.ts 92741496bc79c9bb90b410b122cd9fa2e9548250`
- [x] Accepted content: the form parsers. `check: blob apps/web/src/lib/crm-forms.ts e6ae417764a7a479078257bb3d291563400c57b9`
- [x] Accepted content: the page address parsers. `check: blob apps/web/src/lib/crm-params.ts a2150214516a4378c3c65c2773efba71ddd28139`
- [x] Accepted content: the CRM reads under row security. `check: blob apps/web/src/lib/crm.ts c11c5f30832ec20b6f1f67b726e80dc3336d3243`
- [x] Accepted content: the shared parts of every CSV export. `check: blob apps/web/src/lib/csv-export.ts 77f2f537884c883d218a686974aab284c549f72d`
- [x] Accepted content: the message coverage unit tests. `check: blob apps/web/src/lib/messages.test.ts 6eea2361788613297ba277eb0e963e2f4cbfef0d`
- [x] Accepted content: the database reach and access rule unit tests. `check: blob apps/web/src/lib/reach.test.ts 5a058f574cc81deefc935d53ddd3a84a4821814d`
- [x] Accepted content: the access reach rules. `check: blob apps/web/src/lib/reach.ts 8f605727c36e97503ec46d4dc385a58c1a26c78d`
- [x] Accepted content: the features, lists and activity log end-to-end tests. `check: blob apps/web/e2e/control.spec.ts 882e564abf2e8b91618141b3fb69e3f0709365f6`
- [x] Accepted content: the synthetic specimen passport picture as text. `check: blob apps/web/e2e/specimen-passport.txt 09d2769cb28db25673ad130ce18a80589c7a0bcd`
- [x] Accepted content: the activity log screen. `check: blob apps/web/src/app/[locale]/app/admin/activity/page.tsx 5ef6c4f4de12d399eed9ae60b458e2995e6a198d`
- [x] Accepted content: the features and access screen. `check: blob apps/web/src/app/[locale]/app/admin/features/page.tsx c41e00fbd232410d4ed9a31876539ad24b5e78b9`
- [x] Accepted content: the company lists screen. `check: blob apps/web/src/app/[locale]/app/admin/lists/page.tsx df32670abdd3996ac5a52d2fb430ce863c5689ef`
- [x] Accepted content: the customer credit warning. `check: blob apps/web/src/components/crm/credit-warning.tsx f8c85795056d32f54a3dc7fa1085f82f54b7454d`
- [x] Accepted content: the features and access forms. `check: blob apps/web/src/components/crm/feature-forms.tsx 95c804d955751d7ec716eaf81c827f4fd13c3156`
- [x] Accepted content: the company names of list values for every screen. `check: blob apps/web/src/components/crm/labels.tsx 9520922879418be7962872e3076a717a4d9c308c`
- [x] Accepted content: the company list forms. `check: blob apps/web/src/components/crm/list-forms.tsx 3db9dd0b3664dbcfff7ccdcd53996af27ca0c958`
- [x] Accepted content: the passport picture reader form. `check: blob apps/web/src/components/crm/passport-reader.tsx c06bad886e3be92934a2258129d1b191e75d8243`
- [x] Accepted content: the activity log rule unit tests. `check: blob apps/web/src/lib/activity.test.ts f5273066f32f89a064f5d2d723227cbf8cc33201`
- [x] Accepted content: the activity log rules. `check: blob apps/web/src/lib/activity.ts 6d55c2e9264b3c25642afb0b84a01188f853aa14`
- [x] Accepted content: the reading of the company names of lists and groups. `check: blob apps/web/src/lib/company-names.ts be7b2662263b32c89f9efc93f44bcf9c5e7c62ca`
- [x] Accepted content: the feature switch rule unit tests. `check: blob apps/web/src/lib/features.test.ts 3f38965c7c5b7149021a854020ac8c4bf21e2e7b`
- [x] Accepted content: the feature switch rules. `check: blob apps/web/src/lib/features.ts 7ada6a370e74c569416402f1a3e1270793e23746`
- [x] Accepted content: the list value naming unit tests. `check: blob apps/web/src/lib/labels.test.ts 94d7b0c00a434e8e63707d02e14689f51d8e4261`
- [x] Accepted content: the list value naming rules. `check: blob apps/web/src/lib/labels.ts 86a123256615487cc83bda6cd753ede8dc542045`
- [x] Accepted content: the preparation of a passport picture. `check: blob apps/web/src/lib/passport-picture.ts 60cc30077426340249c4acc6955b173951a7380a`
- [x] Accepted content: the passport line unit tests. `check: blob apps/web/src/lib/passport.test.ts 17dfb6a97f18ed1e98388e825e33bb510b5284ac`
- [x] Accepted content: the passport line rules and check digits. `check: blob apps/web/src/lib/passport.ts 34ab02cc2353216c5adac2246553f490d0269a92`
- [x] Accepted content: the team filter unit tests. `check: blob apps/web/src/lib/staff.test.ts 0356e95bd36f98021838e5cbd1021017da82e43b`
- [x] Accepted content: the team filter rules. `check: blob apps/web/src/lib/staff.ts 95e98e43763c1ccdd8a30df09ba04b00e60c38ad`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The root package manifest is unchanged. `check: same package.json @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The root lockfile is unchanged. `check: same package-lock.json @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @8784b23decc3ef98bcd3555b67958aade6245d32`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 312 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-23 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 8784b23decc3ef98bcd3555b67958aade6245d32 and every source anchor matched there; Draft allocated as 028af90 and approved as 3d29ec6 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/admin.spec.ts` edited exactly as the step states; blob 749fde0360e6ac899d38134fc53d5e219b620dff (53 insertions, 2 deletions).
- Step 3 Applied: `apps/web/e2e/bookings.spec.ts` edited exactly as the step states; blob 39444d1a787fe6fffcbdafbda7e46ea3c342770d (114 insertions, 0 deletions).
- Step 4 Applied: `apps/web/e2e/company.spec.ts` edited exactly as the step states; blob dea8138ceec5d13bebf22a6f862bb03b02afef07 (64 insertions, 5 deletions).
- Step 5 Applied: `apps/web/e2e/finance.spec.ts` edited exactly as the step states; blob f048fdc914f545f8601a5e7b665182e8d144209b (17 insertions, 0 deletions).
- Step 6 Applied: `apps/web/e2e/routing.spec.ts` edited exactly as the step states; blob c2b3ec972f6926f40a730d780c926b2e3c4c43b7 (59 insertions, 1 deletions).
- Step 7 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob 66581fcee5543cd1f309383da8ebd5318dc861e2 (1 insertions, 1 deletions).
- Step 8 Applied: `apps/web/e2e/stewards.spec.ts` edited exactly as the step states; blob 4b73459d4d2df56fed1506cbb6dca91a5fe3e0f4 (8 insertions, 0 deletions).
- Step 9 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 3a37d83f0733fcdf22c15d3f75a2df2f1397ccf7 (15 insertions, 2 deletions).
- Step 10 Applied: `apps/web/e2e/tasks.spec.ts` edited exactly as the step states; blob fbd506c778824762a19bb7f579e5edfdc48457be (44 insertions, 1 deletions).
- Step 11 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 7a08cb6e4d9bc1a4c86574827e6d5f7690226aa5 (341 insertions, 7 deletions).
- Step 12 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob ae4fb0c2829bd23a3235475fdc1de050dbcb8a42 (341 insertions, 7 deletions).
- Step 13 Applied: `apps/web/package-lock.json` edited exactly as the step states; blob c68f197145a6a1933359ba994c6401c0efea3301 (123 insertions, 0 deletions).
- Step 14 Applied: `apps/web/package.json` edited exactly as the step states; blob 71210d9c81ab8539ecfe09beb8e0890288710cf9 (3 insertions, 0 deletions).
- Step 15 Applied: `apps/web/playwright.config.ts` edited exactly as the step states; blob c8ee967a62426d67c420d27a21d41d464c9cc413 (3 insertions, 1 deletions).
- Step 16 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob 88b212923fc453a42110fa2e6bd1948f4c63e26e (11 insertions, 5 deletions).
- Step 17 Applied: `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` edited exactly as the step states; blob 08a52d5e3e7f5e0c64ca09daec5f9c38dfb9cca7 (2 insertions, 1 deletions).
- Step 18 Applied: `apps/web/src/app/[locale]/app/admin/branches/page.tsx` edited exactly as the step states; blob 5258f7591acad1da6c4ace6449ac18abc0677832 (2 insertions, 1 deletions).
- Step 19 Applied: `apps/web/src/app/[locale]/app/admin/roles/page.tsx` edited exactly as the step states; blob 06dc468ccd554042ab091472b2fd8324dd512888 (3 insertions, 3 deletions).
- Step 20 Applied: `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` edited exactly as the step states; blob 65439acbccfa12ad596b3c8dca7acddd62b9c043 (55 insertions, 44 deletions).
- Step 21 Applied: `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` edited exactly as the step states; blob e5557d31f9b7196844e6ba634ac30172d3cfd4c0 (2 insertions, 1 deletions).
- Step 22 Applied: `apps/web/src/app/[locale]/app/admin/users/page.tsx` edited exactly as the step states; blob 04fc3cffad56e80b402414ef3a5dd3c2eeb1d1ef (40 insertions, 9 deletions).
- Step 23 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob b293349857e2b7a08ddbaf92c0ba9f77f9de452b (6 insertions, 1 deletions).
- Step 24 Applied: `apps/web/src/app/[locale]/app/bookings/board/page.tsx` edited exactly as the step states; blob 5d91c10af5e92bca0ba8d1a9bf6ef9bc7dc8ee4c (2 insertions, 1 deletions).
- Step 25 Applied: `apps/web/src/app/[locale]/app/bookings/new/page.tsx` edited exactly as the step states; blob 8920d68445ed47f0ea55897d46fd8d3cd609737d (2 insertions, 1 deletions).
- Step 26 Applied: `apps/web/src/app/[locale]/app/bookings/page.tsx` edited exactly as the step states; blob 0fa51357dd0d838355dafde9090088fbd3499adc (2 insertions, 1 deletions).
- Step 27 Applied: `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` edited exactly as the step states; blob 4f0e35df0bbdb4efbfbe620d66ae9881dc9a8eef (2 insertions, 1 deletions).
- Step 28 Applied: `apps/web/src/app/[locale]/app/complaints/new/page.tsx` edited exactly as the step states; blob 2f22faf58b78b865ec4be099e5a1a69291be3d43 (2 insertions, 1 deletions).
- Step 29 Applied: `apps/web/src/app/[locale]/app/complaints/page.tsx` edited exactly as the step states; blob e28257a492c7cb4e7903671afa2818564600f19e (2 insertions, 1 deletions).
- Step 30 Applied: `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` edited exactly as the step states; blob 014eca4335b991e879472909c235e24cb60ea4d8 (2 insertions, 1 deletions).
- Step 31 Applied: `apps/web/src/app/[locale]/app/conversations/new/page.tsx` edited exactly as the step states; blob fc79dae4814e07e4a49e26e0d3326d8e9bcc7c9e (2 insertions, 1 deletions).
- Step 32 Applied: `apps/web/src/app/[locale]/app/conversations/page.tsx` edited exactly as the step states; blob 64b3c2bf270a27d6caa0682bb1679333e0f1b3d2 (2 insertions, 1 deletions).
- Step 33 Applied: `apps/web/src/app/[locale]/app/conversion/export/route.ts` edited exactly as the step states; blob f1305cc04daf363eeaed023194966167dfa22214 (2 insertions, 1 deletions).
- Step 34 Applied: `apps/web/src/app/[locale]/app/conversion/page.tsx` edited exactly as the step states; blob 0443ceecf5545dadffad119172a40c87556f49f5 (2 insertions, 1 deletions).
- Step 35 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob 4bf17911a8e20ee2946fb014aa42593115861da0 (3 insertions, 2 deletions).
- Step 36 Applied: `apps/web/src/app/[locale]/app/customers/new/page.tsx` edited exactly as the step states; blob 91dba65c84dc7314a6aebecd29707e45c23b932c (3 insertions, 2 deletions).
- Step 37 Applied: `apps/web/src/app/[locale]/app/customers/page.tsx` edited exactly as the step states; blob fb461d6527e0707cb9a91096e9224afa1e1b0639 (3 insertions, 2 deletions).
- Step 38 Applied: `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` edited exactly as the step states; blob 006ea1872b8a2e6f3ed591d2df4e07849121448d (2 insertions, 1 deletions).
- Step 39 Applied: `apps/web/src/app/[locale]/app/documents/new/page.tsx` edited exactly as the step states; blob 4326cc0c530541138b6a37e4a1d91b65a9f1e3ae (2 insertions, 1 deletions).
- Step 40 Applied: `apps/web/src/app/[locale]/app/documents/page.tsx` edited exactly as the step states; blob 8352973e794b974f04adfda412026d103560d4c1 (2 insertions, 1 deletions).
- Step 41 Applied: `apps/web/src/app/[locale]/app/export/[list]/route.ts` edited exactly as the step states; blob a580b759d2c67e70de68f7f88410ba4bed145f16 (38 insertions, 6 deletions).
- Step 42 Applied: `apps/web/src/app/[locale]/app/import/page.tsx` edited exactly as the step states; blob f4fc7b27e0c04610b927bef2fa40216ee31a5794 (2 insertions, 1 deletions).
- Step 43 Applied: `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` edited exactly as the step states; blob 4c5870a9c16129156b8b6f19547e79fb1783ad6d (2 insertions, 1 deletions).
- Step 44 Applied: `apps/web/src/app/[locale]/app/invoices/new/page.tsx` edited exactly as the step states; blob 56b61e4fca6332341e729d439ba169ac90fc184b (2 insertions, 1 deletions).
- Step 45 Applied: `apps/web/src/app/[locale]/app/invoices/page.tsx` edited exactly as the step states; blob ddd0b6ac1892dd8a92392f3a184692747dbb9413 (2 insertions, 1 deletions).
- Step 46 Applied: `apps/web/src/app/[locale]/app/layout.tsx` edited exactly as the step states; blob d9ef57587261a4723e3d2697f0c17525c3985b23 (5 insertions, 1 deletions).
- Step 47 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob 7b3efd998421aae00a2f25163d91a31933caba11 (2 insertions, 1 deletions).
- Step 48 Applied: `apps/web/src/app/[locale]/app/leads/new/page.tsx` edited exactly as the step states; blob f506baf3d794de4e8f2a63ae13b1f9c35e04f20e (2 insertions, 1 deletions).
- Step 49 Applied: `apps/web/src/app/[locale]/app/leads/page.tsx` edited exactly as the step states; blob 4f34703e5d999045a28d127099bc515f1f46604e (12 insertions, 5 deletions).
- Step 50 Applied: `apps/web/src/app/[locale]/app/my-sales/export/route.ts` edited exactly as the step states; blob 767f8eaadf1991088758ac9e33e7030b22774c8e (2 insertions, 1 deletions).
- Step 51 Applied: `apps/web/src/app/[locale]/app/my-sales/page.tsx` edited exactly as the step states; blob 8f61e6caf0dc4bbf51f8d5551155fea20aa4c742 (2 insertions, 1 deletions).
- Step 52 Applied: `apps/web/src/app/[locale]/app/notifications/page.tsx` edited exactly as the step states; blob 90f598b949833b6e4a8ba1e587a30bedf3743afc (2 insertions, 1 deletions).
- Step 53 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob c3dabc446cb29a732a67326cccfc34a7b03b1d9e (2 insertions, 1 deletions).
- Step 54 Applied: `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` edited exactly as the step states; blob fb89fe5bf33de68aab14f2cacc6ea273d5cf4007 (4 insertions, 1 deletions).
- Step 55 Applied: `apps/web/src/app/[locale]/app/quotations/board/page.tsx` edited exactly as the step states; blob e24516c10e2e3ad1994f81f295d98671e98c2c27 (2 insertions, 1 deletions).
- Step 56 Applied: `apps/web/src/app/[locale]/app/quotations/new/page.tsx` edited exactly as the step states; blob bc8e2212793e264ff43d4b4a9d15b7fb000d1657 (4 insertions, 1 deletions).
- Step 57 Applied: `apps/web/src/app/[locale]/app/quotations/page.tsx` edited exactly as the step states; blob b305e5e91980e59e3b8f3b06816b87856af91b34 (2 insertions, 1 deletions).
- Step 58 Applied: `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx` edited exactly as the step states; blob 5abf8adfdfcd977dbabd5a525af42ededa938c53 (2 insertions, 1 deletions).
- Step 59 Applied: `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` edited exactly as the step states; blob fe25a9a63638a494b7ed50520dbeb858db83ae38 (2 insertions, 1 deletions).
- Step 60 Applied: `apps/web/src/app/[locale]/app/refunds/new/page.tsx` edited exactly as the step states; blob 0f52d38e8f98496b89adefd21f0b0a5e40580f06 (2 insertions, 1 deletions).
- Step 61 Applied: `apps/web/src/app/[locale]/app/refunds/page.tsx` edited exactly as the step states; blob ef690598698a991760f33fac24bdfc8a336de40f (2 insertions, 1 deletions).
- Step 62 Applied: `apps/web/src/app/[locale]/app/search/page.tsx` edited exactly as the step states; blob 1bd8309ae518bf2460804e10d4b37f5dc87c0f17 (2 insertions, 1 deletions).
- Step 63 Applied: `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` edited exactly as the step states; blob fc134877e4c43998db72da90485a73a4e051ad6c (2 insertions, 1 deletions).
- Step 64 Applied: `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` edited exactly as the step states; blob 430d9e1579c818eba1455a74b9ff6224df655c31 (2 insertions, 1 deletions).
- Step 65 Applied: `apps/web/src/app/[locale]/app/service-requests/page.tsx` edited exactly as the step states; blob e82c33dd7c2559806027d24aeb5f425e76cd0460 (2 insertions, 1 deletions).
- Step 66 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 9a23f66a0f267a3ac09be13cf1b3b245874e4dc4 (52 insertions, 36 deletions).
- Step 67 Applied: `apps/web/src/app/[locale]/app/statements/page.tsx` edited exactly as the step states; blob 8b57a60d6f914fb22066d7b14066ee3608c60673 (2 insertions, 1 deletions).
- Step 68 Applied: `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` edited exactly as the step states; blob e4e88f9fbcef5a8bc39f586262e6407828829232 (2 insertions, 1 deletions).
- Step 69 Applied: `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` edited exactly as the step states; blob 030acd6f5bce57cae30a9cd0743f25e5aeafddf2 (2 insertions, 1 deletions).
- Step 70 Applied: `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` edited exactly as the step states; blob debf98882d919490703ca56ea0bf0fed144e76c6 (2 insertions, 1 deletions).
- Step 71 Applied: `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` edited exactly as the step states; blob 337f99974dd8bff968a482c1831646703dec217f (2 insertions, 1 deletions).
- Step 72 Applied: `apps/web/src/app/[locale]/app/suppliers/page.tsx` edited exactly as the step states; blob f7123c71e8e068ea93e7258297dfeb417474fa56 (2 insertions, 1 deletions).
- Step 73 Applied: `apps/web/src/app/[locale]/app/tasks/page.tsx` edited exactly as the step states; blob e615383cb38a7eaee8253647ee2fa1f52dafa5f2 (11 insertions, 3 deletions).
- Step 74 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob aedeae74f7be609756d6d8f3013e036c0536022c (106 insertions, 20 deletions).
- Step 75 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob e869f7189b4d11282c7f6e4df8336c13cbdf12eb (90 insertions, 37 deletions).
- Step 76 Applied: `apps/web/src/app/actions/settings.ts` edited exactly as the step states; blob fb08130683149613e1bb2b0694022df887b3de3b (28 insertions, 10 deletions).
- Step 77 Applied: `apps/web/src/app/globals.css` edited exactly as the step states; blob 76099ed3a286d39b0d9394a500fe8ba0f667865d (6 insertions, 0 deletions).
- Step 78 Applied: `apps/web/src/components/app/sections.ts` edited exactly as the step states; blob ca5fb184f1e0c8ed8a8b593859704f3f3ca6e196 (5 insertions, 2 deletions).
- Step 79 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob f21bedad58ed35c1b7819ba78197df9a53181a45 (0 insertions, 55 deletions).
- Step 80 Applied: `apps/web/src/components/crm/booking-list.tsx` edited exactly as the step states; blob 147dbe63794b5a00c19acce06df978e9d7e9ab7a (2 insertions, 1 deletions).
- Step 81 Applied: `apps/web/src/components/crm/customer-picker.tsx` edited exactly as the step states; blob f3281a2a68782a4f6c3a017922cbc314f8f3563b (3 insertions, 2 deletions).
- Step 82 Applied: `apps/web/src/components/crm/desk-forms.tsx` edited exactly as the step states; blob a77c1feb73507d666c183c43765dad658f32de9b (2 insertions, 1 deletions).
- Step 83 Applied: `apps/web/src/components/crm/desk-list.tsx` edited exactly as the step states; blob e4498959b15030dc7b364a8ac827d2eb305eac44 (2 insertions, 1 deletions).
- Step 84 Applied: `apps/web/src/components/crm/import-form.tsx` edited exactly as the step states; blob bd5a67932f74c4eedc58237ae23d585cae75addb (2 insertions, 1 deletions).
- Step 85 Applied: `apps/web/src/components/crm/pagination.tsx` edited exactly as the step states; blob 8796aeb48053d9f0e6b6253d21c1aa58a11944d9 (2 insertions, 2 deletions).
- Step 86 Applied: `apps/web/src/components/crm/quotation-list.tsx` edited exactly as the step states; blob 0513d86650bf3589e0020a358e0095abd65abb9a (2 insertions, 1 deletions).
- Step 87 Applied: `apps/web/src/components/crm/segment-criteria.ts` edited exactly as the step states; blob f86ae6bfce95de2b8ee1264bd8378ca3549954c0 (2 insertions, 1 deletions).
- Step 88 Applied: `apps/web/src/components/crm/segment-forms.tsx` edited exactly as the step states; blob 11d9be54c7b87ebb74798843087d89de763389cc (6 insertions, 5 deletions).
- Step 89 Applied: `apps/web/src/components/crm/settings-forms.tsx` edited exactly as the step states; blob e3d9d9aa837f5c5d739301c1d945d2874b1190ce (88 insertions, 24 deletions).
- Step 90 Applied: `apps/web/src/components/crm/timeline.tsx` edited exactly as the step states; blob ec49c2c12d2fec6acda42f359f615a0bb88c27cc (3 insertions, 14 deletions).
- Step 91 Applied: `apps/web/src/components/crm/visa-board.tsx` edited exactly as the step states; blob ab122d9abd691397c3224da271b67a746f31f06e (2 insertions, 1 deletions).
- Step 92 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob da655ceb997b3ed4507776b772712a78902513cd (201 insertions, 36 deletions).
- Step 93 Applied: `apps/web/src/help/ar.ts` edited exactly as the step states; blob 8f6e94fb81f9dcd55d5312736f4e3237cc6ae01e (33 insertions, 3 deletions).
- Step 94 Applied: `apps/web/src/help/en.ts` edited exactly as the step states; blob 87a930051d2be024dac8d1eb6bd1cdf181374788 (31 insertions, 2 deletions).
- Step 95 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 92741496bc79c9bb90b410b122cd9fa2e9548250 (176 insertions, 52 deletions).
- Step 96 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob e6ae417764a7a479078257bb3d291563400c57b9 (142 insertions, 56 deletions).
- Step 97 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob a2150214516a4378c3c65c2773efba71ddd28139 (4 insertions, 4 deletions).
- Step 98 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob c11c5f30832ec20b6f1f67b726e80dc3336d3243 (282 insertions, 55 deletions).
- Step 99 Applied: `apps/web/src/lib/csv-export.ts` edited exactly as the step states; blob 77f2f537884c883d218a686974aab284c549f72d (2 insertions, 2 deletions).
- Step 100 Applied: `apps/web/src/lib/messages.test.ts` edited exactly as the step states; blob 6eea2361788613297ba277eb0e963e2f4cbfef0d (2 insertions, 2 deletions).
- Step 101 Applied: `apps/web/src/lib/reach.test.ts` edited exactly as the step states; blob 5a058f574cc81deefc935d53ddd3a84a4821814d (17 insertions, 1 deletions).
- Step 102 Applied: `apps/web/src/lib/reach.ts` edited exactly as the step states; blob 8f605727c36e97503ec46d4dc385a58c1a26c78d (10 insertions, 1 deletions).
- Step 103 Applied: `apps/web/e2e/control.spec.ts` edited exactly as the step states; blob 882e564abf2e8b91618141b3fb69e3f0709365f6 (412 insertions, 0 deletions (created)).
- Step 104 Applied: `apps/web/e2e/specimen-passport.txt` edited exactly as the step states; blob 09d2769cb28db25673ad130ce18a80589c7a0bcd (591 insertions, 0 deletions (created)).
- Step 105 Applied: `apps/web/src/app/[locale]/app/admin/activity/page.tsx` edited exactly as the step states; blob 5ef6c4f4de12d399eed9ae60b458e2995e6a198d (190 insertions, 0 deletions (created)).
- Step 106 Applied: `apps/web/src/app/[locale]/app/admin/features/page.tsx` edited exactly as the step states; blob c41e00fbd232410d4ed9a31876539ad24b5e78b9 (148 insertions, 0 deletions (created)).
- Step 107 Applied: `apps/web/src/app/[locale]/app/admin/lists/page.tsx` edited exactly as the step states; blob df32670abdd3996ac5a52d2fb430ce863c5689ef (112 insertions, 0 deletions (created)).
- Step 108 Applied: `apps/web/src/components/crm/credit-warning.tsx` edited exactly as the step states; blob f8c85795056d32f54a3dc7fa1085f82f54b7454d (25 insertions, 0 deletions (created)).
- Step 109 Applied: `apps/web/src/components/crm/feature-forms.tsx` edited exactly as the step states; blob 95c804d955751d7ec716eaf81c827f4fd13c3156 (462 insertions, 0 deletions (created)).
- Step 110 Applied: `apps/web/src/components/crm/labels.tsx` edited exactly as the step states; blob 9520922879418be7962872e3076a717a4d9c308c (20 insertions, 0 deletions (created)).
- Step 111 Applied: `apps/web/src/components/crm/list-forms.tsx` edited exactly as the step states; blob 3db9dd0b3664dbcfff7ccdcd53996af27ca0c958 (59 insertions, 0 deletions (created)).
- Step 112 Applied: `apps/web/src/components/crm/passport-reader.tsx` edited exactly as the step states; blob c06bad886e3be92934a2258129d1b191e75d8243 (126 insertions, 0 deletions (created)).
- Step 113 Applied: `apps/web/src/lib/activity.test.ts` edited exactly as the step states; blob f5273066f32f89a064f5d2d723227cbf8cc33201 (99 insertions, 0 deletions (created)).
- Step 114 Applied: `apps/web/src/lib/activity.ts` edited exactly as the step states; blob 6d55c2e9264b3c25642afb0b84a01188f853aa14 (118 insertions, 0 deletions (created)).
- Step 115 Applied: `apps/web/src/lib/company-names.ts` edited exactly as the step states; blob be7b2662263b32c89f9efc93f44bcf9c5e7c62ca (20 insertions, 0 deletions (created)).
- Step 116 Applied: `apps/web/src/lib/features.test.ts` edited exactly as the step states; blob 3f38965c7c5b7149021a854020ac8c4bf21e2e7b (29 insertions, 0 deletions (created)).
- Step 117 Applied: `apps/web/src/lib/features.ts` edited exactly as the step states; blob 7ada6a370e74c569416402f1a3e1270793e23746 (23 insertions, 0 deletions (created)).
- Step 118 Applied: `apps/web/src/lib/labels.test.ts` edited exactly as the step states; blob 94d7b0c00a434e8e63707d02e14689f51d8e4261 (69 insertions, 0 deletions (created)).
- Step 119 Applied: `apps/web/src/lib/labels.ts` edited exactly as the step states; blob 86a123256615487cc83bda6cd753ede8dc542045 (61 insertions, 0 deletions (created)).
- Step 120 Applied: `apps/web/src/lib/passport-picture.ts` edited exactly as the step states; blob 60cc30077426340249c4acc6955b173951a7380a (358 insertions, 0 deletions (created)).
- Step 121 Applied: `apps/web/src/lib/passport.test.ts` edited exactly as the step states; blob 17dfb6a97f18ed1e98388e825e33bb510b5284ac (215 insertions, 0 deletions (created)).
- Step 122 Applied: `apps/web/src/lib/passport.ts` edited exactly as the step states; blob 34ab02cc2353216c5adac2246553f490d0269a92 (224 insertions, 0 deletions (created)).
- Step 123 Applied: `apps/web/src/lib/staff.test.ts` edited exactly as the step states; blob 0356e95bd36f98021838e5cbd1021017da82e43b (35 insertions, 0 deletions (created)).
- Step 124 Applied: `apps/web/src/lib/staff.ts` edited exactly as the step states; blob 95e98e43763c1ccdd8a30df09ba04b00e60c38ad (42 insertions, 0 deletions (created)).
- Step 125 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-23 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-372 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73): the owner words for the control panel (SHA-256 8A1B95318F451BBDE45B25F5C8B2636B7DE9EDC286650A252F96775DCD64FB98), the activity log (SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F), switches per feature and group (SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943 and A6C3102B97844096ECA3902A9EF58AF47F846A19E91B441069418563D302EF5C), passport reading and the features estimated with it (SHA-256 50B46F95B3A286F94A85D4F2E3A51033535DA69FFCA207FF01A110B4E66F256E) and ok-continue (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377), the simplicity rule (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-372.md (SHA-256 74BFD2B6A005BEE0F5F663D142B8F1B1906DE22C6AB29D928DE2127CE73A95F9). Exact Draft SHA-256 88DEB25CDA7153606A75ECC2228A69F4C3B2A0AE8A15050CB5E12A116E14A181, Git blob 15d162c5fb669a891c4ac405af961755002152d5, CRM baseline 8784b23. Not typed by the owner. Gate 1 only; no Gate 2 (no migration, no Primary write). Immediately before allocation the hash, the Draft blob 15d162c5fb669a891c4ac405af961755002152d5, all 101 source anchors, the baseline HEAD 8784b23decc3ef98bcd3555b67958aade6245d32 against refreshed origin/main 8784b23decc3ef98bcd3555b67958aade6245d32 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 028af90. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 88DEB25CDA7153606A75ECC2228A69F4C3B2A0AE8A15050CB5E12A116E14A181, allocated blob 15d162c5fb669a891c4ac405af961755002152d5, the 121 literal outputs (each Git blob equal to the Draft's), the 12 unchanged files and the declared scope verified; the five guards and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 6 containers (web-ci.yml exclusions), ports 553xx). This original root owns fresh receipt a3a4aac0a347633ede41d306e05a12d0c799b1dfea1703932daa9013a07b2771, finishHead 670018a6eede9b6170e83088d88aeabb757ac140, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt a3a4aac0a347633ede41d306e05a12d0c799b1dfea1703932daa9013a07b2771 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 8784b23decc3ef98bcd3555b67958aade6245d32 (SPEC-371 Complete and released; CRM main).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-22 about 01:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377: continue
- 2026-12-22 about 01:11 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ocr-estimate-and-theme-refinement.txt`, SHA-256 50B46F95B3A286F94A85D4F2E3A51033535DA69FFCA207FF01A110B4E66F256E: optical character recognition suggested, with the time estimated first; the themes and their components may always be refined
- 2026-12-21 about 15:23 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-godaddy-landing-feature-groups-panel.txt`, SHA-256 A6C3102B97844096ECA3902A9EF58AF47F846A19E91B441069418563D302EF5C: control each feature alone and in groups; give a user a whole group or one or two features of it; a control panel with complete authority over the application
- 2026-12-21 about 14:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-domain-vercel-landing-pwa-ai-toggles.txt`, SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943: an on and off switch for every individual feature, and a modern design
- 2026-12-19 about 10:00 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-audit-log.txt`, SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F: a compact log of feature use and user activity
- 2026-12-19 about 09:45 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-feature-control-panel.txt`, SHA-256 8A1B95318F451BBDE45B25F5C8B2636B7DE9EDC286650A252F96775DCD64FB98: one section of the control panel for all features, with a switch for each feature and each user
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 8784b23decc3ef98bcd3555b67958aade6245d32 and no history names SPEC-372 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec372/runtime/` and `data/records/batch6/fe4/spec372/DECISION-SPEC-372.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/admin.spec.ts` | `28aa4bd1c149584feec0980789d9eb6e9aaae532` |
| `apps/web/e2e/bookings.spec.ts` | `34ca2c7f087099af53b4ffc7215c07a63e4283c3` |
| `apps/web/e2e/company.spec.ts` | `0cc153e53586bf33fb30481e78810ce32a52d4d2` |
| `apps/web/e2e/finance.spec.ts` | `c618caf6add2a4454462e787cd1f76a36c9bfd29` |
| `apps/web/e2e/routing.spec.ts` | `a1ee02aaa859a05a7d203aa4e8ec070c0bb6b4f8` |
| `apps/web/e2e/staff.ts` | `461ca47d05512f3ba3be77ac2362b3038a9f02db` |
| `apps/web/e2e/stewards.spec.ts` | `42b0661f120ab37a3ece2b0282e829e79c3ef999` |
| `apps/web/e2e/support.ts` | `7e67eaf378c38688c821b54d168b1a37dcdb3d57` |
| `apps/web/e2e/tasks.spec.ts` | `b98bccdb4c927eaa1116264c225aeeba303eb690` |
| `apps/web/messages/ar.json` | `e5d50b025201fae6964ca71d327eddd3eb5f0ff8` |
| `apps/web/messages/en.json` | `89c399209f72fa7586aa019bd55ea7f28c9fbfae` |
| `apps/web/package-lock.json` | `ffd9becda9dd0f272c83ceece2ec16b1ac95b4a8` |
| `apps/web/package.json` | `b29106354effc2bde2309c043f85598c84414cc7` |
| `apps/web/playwright.config.ts` | `02bbdc0461d1d06fbee45d8a9056ac87c5ec6956` |
| `apps/web/scripts/local-fixture.mjs` | `b348bdfb85682a2fc379d1fb041aa004a69f7bdf` |
| `apps/web/src/app/[locale]/app/admin/branches/new/page.tsx` | `96c653d870c6ba2e507a77dc98fa3ebec872239a` |
| `apps/web/src/app/[locale]/app/admin/branches/page.tsx` | `ed2db255a2674ba10f03fa18d283f4733c901912` |
| `apps/web/src/app/[locale]/app/admin/roles/page.tsx` | `223b5b8d37bfce54e6709a918a54f28c6721bedf` |
| `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` | `f510e1a9d00e02e8fd5e3b19b991ed727db94393` |
| `apps/web/src/app/[locale]/app/admin/users/new/page.tsx` | `147cf990481d311c5ce588b1ac3ba72161852e5e` |
| `apps/web/src/app/[locale]/app/admin/users/page.tsx` | `8dd69e8feefc45472339ac93da6a05cb45d3263b` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `02c40f2c4f1868eca7299e43981622d9df96ac4e` |
| `apps/web/src/app/[locale]/app/bookings/board/page.tsx` | `67213f58d63f9179f54fc30ef1348487b42e1a1b` |
| `apps/web/src/app/[locale]/app/bookings/new/page.tsx` | `4b48112f15d4ff08d66aa5379cd25383d3fb525c` |
| `apps/web/src/app/[locale]/app/bookings/page.tsx` | `d4c0d9df3dc8f173ee29d4cffeba89a158499bff` |
| `apps/web/src/app/[locale]/app/complaints/[id]/page.tsx` | `bf12ebe71dfd3a31a42c8e6b908198a4d112d3a0` |
| `apps/web/src/app/[locale]/app/complaints/new/page.tsx` | `5076b47250622f2b0420c16e390a2fcc1ae470db` |
| `apps/web/src/app/[locale]/app/complaints/page.tsx` | `c315e4ed6e225d3c817fb042d9a1e2c764884502` |
| `apps/web/src/app/[locale]/app/conversations/[id]/page.tsx` | `9fc32bd97c1ff2d87b88ca3312cea3132796f831` |
| `apps/web/src/app/[locale]/app/conversations/new/page.tsx` | `b92881ec3bb3effc2078259f766b09e739671195` |
| `apps/web/src/app/[locale]/app/conversations/page.tsx` | `126008cdd5076b2860e168c825747c6c1b1bc33b` |
| `apps/web/src/app/[locale]/app/conversion/export/route.ts` | `3ff06f5c2181094f58df4b78d33568e50d462650` |
| `apps/web/src/app/[locale]/app/conversion/page.tsx` | `7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `41e1f75c1a77ee457a604215501eeab10fc1a536` |
| `apps/web/src/app/[locale]/app/customers/new/page.tsx` | `d816b51fcb232ae42245cbc72a96fcb662d56482` |
| `apps/web/src/app/[locale]/app/customers/page.tsx` | `c23ea037141b1f6fb08f811167dfa26faa903776` |
| `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` | `d86b1721dbeb6ce367e71aa29804355d8882b46b` |
| `apps/web/src/app/[locale]/app/documents/new/page.tsx` | `ede6c4f7a686b8cd5314053430dfbf246d6faa4f` |
| `apps/web/src/app/[locale]/app/documents/page.tsx` | `42615af5c14a23d4e77f963ce34efd6969e8b64c` |
| `apps/web/src/app/[locale]/app/export/[list]/route.ts` | `5d4069ba2577057181c5100fa15ba6a80efc2756` |
| `apps/web/src/app/[locale]/app/import/page.tsx` | `5fc64884385ec1001f37d27fe66accc46d4f4111` |
| `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` | `11066a25603b2e9aa95cf91d6dad802c1b8176fe` |
| `apps/web/src/app/[locale]/app/invoices/new/page.tsx` | `e96d4b19495493d670e5850626a27ef7d4109c21` |
| `apps/web/src/app/[locale]/app/invoices/page.tsx` | `6d24e96cfad2131b4d5a44200bb4aca856652069` |
| `apps/web/src/app/[locale]/app/layout.tsx` | `18d4124a89876d93d2e55dbfec050fc64ae262ac` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6` |
| `apps/web/src/app/[locale]/app/leads/new/page.tsx` | `4c205a7a286fe4fa121f6baccf490bd89d4fbfd1` |
| `apps/web/src/app/[locale]/app/leads/page.tsx` | `8ec26a1b0931c126e80b76005313662698dc7413` |
| `apps/web/src/app/[locale]/app/my-sales/export/route.ts` | `fd85edc3c6af00f7a5f68ab9d1d2077149265c0d` |
| `apps/web/src/app/[locale]/app/my-sales/page.tsx` | `d6cfb125392a958caa5eb05d99fdc47d7539d590` |
| `apps/web/src/app/[locale]/app/notifications/page.tsx` | `767b0779d1ae4b2367606cf55e366b62f20ffc58` |
| `apps/web/src/app/[locale]/app/page.tsx` | `8a7c43cd4c5e044a771c35d5819ebe92901b9873` |
| `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` | `e1e261fc3ba31d942ec11c8117ac6ea475619171` |
| `apps/web/src/app/[locale]/app/quotations/board/page.tsx` | `fe275bca94108b8247c7fe476e70036e0b341c80` |
| `apps/web/src/app/[locale]/app/quotations/new/page.tsx` | `43ea2ce93b545b46eaf6cb4e6fdc375ceba7868a` |
| `apps/web/src/app/[locale]/app/quotations/page.tsx` | `8fba9ef914d05d1e250924521375b1c95651f465` |
| `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx` | `b11ceff7855cbd080b3d0b8b3f1724b518d78c3f` |
| `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` | `7723732b24d115af0ab9c5991405475f5f8e2ce7` |
| `apps/web/src/app/[locale]/app/refunds/new/page.tsx` | `3a6ca5db8ff169ce7f2a228d9da3c2fd9971b35f` |
| `apps/web/src/app/[locale]/app/refunds/page.tsx` | `0caaafd81c98e35f330399e43ee469af1c8a9ee7` |
| `apps/web/src/app/[locale]/app/search/page.tsx` | `6e4ffcf518ccce1842d587d66155761d7f6cae90` |
| `apps/web/src/app/[locale]/app/service-requests/[id]/page.tsx` | `14d3ab56164208f740916de29cec1e57cb44297f` |
| `apps/web/src/app/[locale]/app/service-requests/new/page.tsx` | `2c096007d0a67f5e77109cd71701585ea6dc7851` |
| `apps/web/src/app/[locale]/app/service-requests/page.tsx` | `2d6360a4a2d6d14b80d8f75ed8927a3df9cf6db4` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `004d45ebce3e4a4d81782d74562f988dfbf876b4` |
| `apps/web/src/app/[locale]/app/statements/page.tsx` | `c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640` |
| `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` | `c71ecb981be4e4835a73b92145ab5d124209ed27` |
| `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` | `e4d34d45207885088f334a306e888ea49d9d7ce4` |
| `apps/web/src/app/[locale]/app/suppliers/[id]/page.tsx` | `26e283d5d2b711471bf2ceb8b4848f2a25ac1a47` |
| `apps/web/src/app/[locale]/app/suppliers/new/page.tsx` | `7187e8c8bbbc94f8321d11f88928acd847065a74` |
| `apps/web/src/app/[locale]/app/suppliers/page.tsx` | `53f3d85163ea050586e1016d2d35920fca5c390d` |
| `apps/web/src/app/[locale]/app/tasks/page.tsx` | `87b862c1b72e84e31d87385321411e92ddee0e95` |
| `apps/web/src/app/actions/admin.ts` | `9bbf7badced7ef09d98a08953a23253a416959eb` |
| `apps/web/src/app/actions/crm.ts` | `2992068964c1479fcf741f6fd820cbbbecbe070b` |
| `apps/web/src/app/actions/settings.ts` | `31131083f44da9c126c61b15299d82ae490da075` |
| `apps/web/src/app/globals.css` | `330f41962495cf2ed503e9d20706161f90af8915` |
| `apps/web/src/components/app/sections.ts` | `e76b9390439f726e4d8eef8649c7c8d3aa4f15ce` |
| `apps/web/src/components/crm/admin-forms.tsx` | `e23e95bb9bb934a6d233bafad9ce5dbab8e2f6d3` |
| `apps/web/src/components/crm/booking-list.tsx` | `094d0b90648199ca22088c549b646a0d38b83d40` |
| `apps/web/src/components/crm/customer-picker.tsx` | `22d5d7ba85b4b0ae2f85140ea73fc514a1e1b2a5` |
| `apps/web/src/components/crm/desk-forms.tsx` | `994c7a1f6ae32ea7bd26579c6330f305e6fa3db2` |
| `apps/web/src/components/crm/desk-list.tsx` | `a30059460ffc74ee0671aeb6dc140fa03c7f3a27` |
| `apps/web/src/components/crm/import-form.tsx` | `97b4f7406c1ace01729561825a7fc2e5811c9bf6` |
| `apps/web/src/components/crm/pagination.tsx` | `b7c9248237cd6ce86186e5554167e019d1282db1` |
| `apps/web/src/components/crm/quotation-list.tsx` | `33be3ca048cde05d5a56282be05ecd4da33c9597` |
| `apps/web/src/components/crm/segment-criteria.ts` | `f69f7341bb5bea8c340eb4d3feedc098b86229b6` |
| `apps/web/src/components/crm/segment-forms.tsx` | `0985b5f22087a298d0ccab2218aa5ca383ea179f` |
| `apps/web/src/components/crm/settings-forms.tsx` | `ee119ad6cb904560833bfd43e721f7312aaec6e2` |
| `apps/web/src/components/crm/timeline.tsx` | `736ef2c5165c2745222ea111bed84b05cb9541af` |
| `apps/web/src/components/crm/visa-board.tsx` | `6972ec8bb60c793d986a3fba724c6548d1ac92ff` |
| `apps/web/src/components/crm/write-forms.tsx` | `4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156` |
| `apps/web/src/help/ar.ts` | `06661ab788c94d1dc57672c5f6f892aea05f212b` |
| `apps/web/src/help/en.ts` | `5c9221b544f13ee21b439a0a0e20bee494efcd3a` |
| `apps/web/src/lib/crm-forms.test.ts` | `01b8f365bfa846b451f326c087d9b2f1584c675f` |
| `apps/web/src/lib/crm-forms.ts` | `129081ad8135dd1e3f424f62a27687eb9b7001d8` |
| `apps/web/src/lib/crm-params.ts` | `595c7ae44633376380f6704d4ef12ec92c2c639f` |
| `apps/web/src/lib/crm.ts` | `2951896221135cd2ba40e5542d11d5898b273c5b` |
| `apps/web/src/lib/csv-export.ts` | `2f4bdba74191fa05cf9ec330f9219c248aaffb71` |
| `apps/web/src/lib/messages.test.ts` | `38ea6d02d7c5e11a00a2813e514e89f233be46e0` |
| `apps/web/src/lib/reach.test.ts` | `33435d62293320e0f94b585c7a9c6a68acd5993a` |
| `apps/web/src/lib/reach.ts` | `087ab4a6394af99f1c143ba17a3b2e7ba0560b7b` |
