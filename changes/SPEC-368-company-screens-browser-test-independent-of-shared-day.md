# Change Request — SPEC-368
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Carry the 91 outputs of SPEC-367 (implementation 3f170a5f055598e1feecc511b887105c402ec157, the screens for the finance, agenda, marketing and settings functions that SPEC-365 and SPEC-366 released) to completion, 90 of them unchanged, and correct the one end-to-end test that stopped the SPEC-367 Finish. `apps/web/e2e/company.spec.ts` assumed that at most six agenda entries are due on the day it runs. The workspace card shows six entries and then names the total instead ("See all 8 in the agenda"), so the test failed on a day with eight. It now accepts both forms and checks that each appears only when it should.

No application code, `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

SPEC-365 and SPEC-366 released the database part of the features the owner asked for on 2026-12-19. Without these screens no member of staff can use it. The screens passed every check of the SPEC-367 Finish except this one test, and a contract whose Finish failed cannot be rerun unchanged, so one successor carries them.

## Risks

- Size: one changed path, `apps/web/e2e/company.spec.ts`, on top of the 90 carried outputs. All 91 are bound by their exact Git blobs in the acceptance criteria, and the applied step must reproduce the `apps/web` tree that was tested (ad8c4512022c9aea23b417e627f754c841e3312e, inside the sandbox repository tree e656edf1e856e9c6baf309694fee7bf5b583487e).
- A test changed after a failure can hide a defect. The failure page showed the card working as designed: eight entries due, the first six listed and the link naming all eight (`today-block.tsx`, `SHOWN = 6`). The new assertions are stricter: a link that names a count must name more than six and stand beside exactly six entries, and the plain link must stand beside at most six.
- Security boundary: every read and write runs as the signed-in person through the released functions, views and row security; the application holds no service key. A hidden control is a convenience only: the database refuses the same act. An export runs the read of its page as the same person, and an end-to-end test compares a seller's file with that seller's own rows.
- Personal data leaves the application when a person exports a list or opens WhatsApp. An export holds only rows that person already sees. A WhatsApp link opens on the person's device with a text and the customer's number, the application sends nothing by itself, and there is no WhatsApp integration or key.
- Money figures: the application adds no accounting rule. Amounts, balances, settlements and margins come from the released functions; the screens format them and split an instalment plan, with unit tests on the split and the sums.
- Disclosed limit: nothing in the database marks an invoice as overdue, so the overdue filter and figure mean past the due date and unpaid. A mobile number added later as a contact does not reach the customer's main phone; the customer page falls back to it, and the database correction belongs to the next CRM database contract.
- Disclosed limit: in an earlier failed run of SPEC-367 the document page's read passed the database's 8 second limit twice. Its statement runs in 27 ms on average but takes 220 to 400 ms to plan, because the document access rules nest; the page then shows its error state and writes nothing. The rules are database work and belong to the next CRM database contract.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do ran on the SPEC-367 tree 149aa1600efd83898be37b53e9fc2dad11d0c33c: 26 of 26 checks of the `user-security` function and 30 of 30 browser checks (Workbench `data/records/batch6/fe4/spec367/runtime/proto367-account-security.log`). They were not run again, because no application file differs between that tree and this one.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes `changes/SPEC-367-company-screens-for-agenda-finance-marketing-and-settings.md` (Cancelled at 2a621c89937194ea6748556900eb4b9705a1d224) and carries its committed implementation 3f170a5f055598e1feecc511b887105c402ec157 unchanged except the one test. Depends on SPEC-365 and SPEC-366 (the released functions these screens call), SPEC-363 (themes, Help and controls that match the permissions), SPEC-356 (account control) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-368-company-screens-browser-test-independent-of-shared-day.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/company.spec.ts`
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
- `changes/SPEC-365-finance-gates-price-caps-statements-and-instalments.md` and `changes/SPEC-366-reminders-agenda-segments-and-tenant-settings.md`.
- `changes/SPEC-367-company-screens-for-agenda-finance-marketing-and-settings.md`: its steps, and why it was Cancelled.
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

Pass 1 Design: One literal edit bound by its exact Git blob, then one verification step. The other 90 outputs are already in the baseline 2a621c89937194ea6748556900eb4b9705a1d224 through 3f170a5f055598e1feecc511b887105c402ec157; the acceptance criteria bind each of them by its exact blob, so any drift fails Complete. The test keeps its path through the application: it opens the agenda from the workspace card, then continues exactly as before.

Pass 2 Adversarial Review: Running the SPEC-367 Finish again was rejected: its cause lies inside the candidate, so an unchanged rerun is not lawful. Resetting the local database so that the old test passes was rejected: the test would still fail on any company day with more than six entries. Removing the assertion was rejected: the card would go unchecked. Seeding a separate company for this test was rejected: it adds a fixture for something the test can read from the page. Changing the card to always show the plain link was rejected: the count is the designed behaviour. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-22. In the isolated clone carrying these exact 91 outputs (repository tree e656edf1e856e9c6baf309694fee7bf5b583487e), on the local stack in the Web CI form: lint, type check, Vitest (320 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 290 of 290 with zero axe violations (Workbench `data/records/batch6/fe4/spec368/runtime/proto367-checks.log`). It ran on the same local database as the failed Finish, without a reset, on the same Cairo day. The three cases that failed in the first SPEC-367 sandbox run pass on this tree with their tests unchanged, on the phone and the desktop: `shell.spec.ts:36`, `stewards.spec.ts:66` and `tasks.spec.ts:83`. The cause of the two timeouts among them (`stewards` and `tasks`) remains unproven. The SPEC-367 Finish at 3f170a5 passed every check before the end-to-end suite, where 272 passed, 2 failed (`company.spec.ts:60`, phone and desktop) and 16 did not run (Workbench `data/records/batch6/fe4/spec367/runtime/finish-attempt-1-company-spec/`). The hosted workflow has not run this tree.

Selected Version: SPEC-368; selected: the SPEC-367 screens carried unchanged with one end-to-end test corrected to accept any number of entries due that day, as a change of one path, with no application, database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Company end-to-end test | Web CI and the native Finish | WRITE | Reads the agenda card in both forms; 290 end-to-end tests pass on this tree. |
| Carried screens, exports, documents, Help, icons and proxy of SPEC-367 | Staff, phone and desktop users | UNAFFECTED | Each blob equals 3f170a5; no application file changes here. |
| Sign-in, session and account-security flows | Every user; the company admin's account controls | UNAFFECTED | No application file changes here. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 2 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The corrected end-to-end test is an existing case of a suite that Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/e2e/company.spec.ts` contains `const agenda = today.getByRole("link"`; if so record Already Applied when its Git blob is 0cc153e53586bf33fb30481e78810ce32a52d4d2, and otherwise stop and report. Otherwise make exactly this one edit (the company test reads the agenda card in both of its forms), each matched once, and change nothing else:

   a) replace the lines

   ```text
     await expect(page.getByTestId("today")).toBeVisible();
     await page.getByTestId("today").getByRole("link", { name: en.Today.open }).click();
   ```

   with

   ```text
     // The day belongs to the company, not to this test: past the six entries it shows, the card names the count instead.
     const today = page.getByTestId("today");
     const agenda = today.getByRole("link", { name: new RegExp(`^(${en.Today.open}|${en.Today.all.replace("{count}", "[\\d,]+")})$`) });
     await expect(agenda).toBeVisible();
     const due = Number((await agenda.innerText()).replace(/\D/g, ""));
     const shown = await today.getByRole("listitem").count();
     if (due) expect({ pastSix: due > 6, shown }).toEqual({ pastSix: true, shown: 6 });
     else expect(shown).toBeLessThanOrEqual(6);
     await agenda.click();
   ```

   The resulting file's Git blob is 0cc153e53586bf33fb30481e78810ce32a52d4d2.

2. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-368: Company screens for agenda, finance, marketing and settings, with a browser test independent of the shared day.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the end-to-end staff accounts. `check: blob apps/web/e2e/staff.ts 461ca47d05512f3ba3be77ac2362b3038a9f02db`
- [x] Accepted content: the menu and task counter end-to-end tests. `check: blob apps/web/e2e/tasks.spec.ts b98bccdb4c927eaa1116264c225aeeba303eb690`
- [x] Accepted content: the Arabic messages of the new and changed screens. `check: blob apps/web/messages/ar.json e5d50b025201fae6964ca71d327eddd3eb5f0ff8`
- [x] Accepted content: the English messages of the new and changed screens. `check: blob apps/web/messages/en.json 89c399209f72fa7586aa019bd55ea7f28c9fbfae`
- [x] Accepted content: the local test accounts with the company screens reporter. `check: blob apps/web/scripts/local-fixture.mjs b348bdfb85682a2fc379d1fb041aa004a69f7bdf`
- [x] Accepted content: the bookings screen of one record. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 02c40f2c4f1868eca7299e43981622d9df96ac4e`
- [x] Accepted content: the bookings screen. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx d4c0d9df3dc8f173ee29d4cffeba89a158499bff`
- [x] Accepted content: the customers screen of one record. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 41e1f75c1a77ee457a604215501eeab10fc1a536`
- [x] Accepted content: the customers screen. `check: blob apps/web/src/app/[locale]/app/customers/page.tsx c23ea037141b1f6fb08f811167dfa26faa903776`
- [x] Accepted content: the invoices screen of one record. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx 11066a25603b2e9aa95cf91d6dad802c1b8176fe`
- [x] Accepted content: the invoices screen. `check: blob apps/web/src/app/[locale]/app/invoices/page.tsx 6d24e96cfad2131b4d5a44200bb4aca856652069`
- [x] Accepted content: the leads screen of one record. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6`
- [x] Accepted content: the leads screen. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 8ec26a1b0931c126e80b76005313662698dc7413`
- [x] Accepted content: the CSV export of My sales. `check: blob apps/web/src/app/[locale]/app/my-sales/export/route.ts fd85edc3c6af00f7a5f68ab9d1d2077149265c0d`
- [x] Accepted content: the workspace with setup steps, today and the live figures. `check: blob apps/web/src/app/[locale]/app/page.tsx 8a7c43cd4c5e044a771c35d5819ebe92901b9873`
- [x] Accepted content: the quotations screen of one record. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx e1e261fc3ba31d942ec11c8117ac6ea475619171`
- [x] Accepted content: the quotations screen. `check: blob apps/web/src/app/[locale]/app/quotations/page.tsx 8fba9ef914d05d1e250924521375b1c95651f465`
- [x] Accepted content: the refunds screen. `check: blob apps/web/src/app/[locale]/app/refunds/page.tsx 0caaafd81c98e35f330399e43ee469af1c8a9ee7`
- [x] Accepted content: the account and company settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 004d45ebce3e4a4d81782d74562f988dfbf876b4`
- [x] Accepted content: the statements screen. `check: blob apps/web/src/app/[locale]/app/statements/page.tsx c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640`
- [x] Accepted content: the supplier payments screen. `check: blob apps/web/src/app/[locale]/app/supplier-payments/page.tsx e4d34d45207885088f334a306e888ea49d9d7ce4`
- [x] Accepted content: the CSV export of the team sales. `check: blob apps/web/src/app/[locale]/app/team-sales/export/route.ts 01cd4abb4d9326507e3d18e8e1600c1e596647bf`
- [x] Accepted content: the Team sales screen. `check: blob apps/web/src/app/[locale]/app/team-sales/page.tsx 3faf7b02c4f024ea444936166473cee39dd258ae`
- [x] Accepted content: the page frame, naming the browser and home screen icons. `check: blob apps/web/src/app/[locale]/layout.tsx e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c`
- [x] Accepted content: the CRM write actions. `check: blob apps/web/src/app/actions/crm.ts 2992068964c1479fcf741f6fd820cbbbecbe070b`
- [x] Accepted content: the finance write actions. `check: blob apps/web/src/app/actions/finance.ts 6e53b4726553aed28f285435d4c356a586d327b0`
- [x] Accepted content: the page frame. `check: blob apps/web/src/components/app/page.tsx f345b44f99fb458e7acad788ef78c31a04b1a47c`
- [x] Accepted content: the menu groups and sections in one list. `check: blob apps/web/src/components/app/sections.ts e76b9390439f726e4d8eef8649c7c8d3aa4f15ce`
- [x] Accepted content: the finance forms. `check: blob apps/web/src/components/crm/finance-forms.tsx dd3e27065e0541e85a772d35b27611a496ec7840`
- [x] Accepted content: the finance lists. `check: blob apps/web/src/components/crm/finance-list.tsx 9d9017c075360a9bf975a97cded5bece0396d634`
- [x] Accepted content: the period, export and print bar. `check: blob apps/web/src/components/crm/sales-period.tsx 180ea22ca9f4f0a05ba096b1c39b5405f0e0fa1a`
- [x] Accepted content: the list search form with its export link. `check: blob apps/web/src/components/crm/search-form.tsx 117b36503be6b93fb71cdd640885d2d9d4833855`
- [x] Accepted content: the CRM write forms. `check: blob apps/web/src/components/crm/write-forms.tsx 4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156`
- [x] Accepted content: the menu component with a plain item. `check: blob apps/web/src/components/ui/dropdown-menu.tsx 37ab239396dd3cf988747e9048f977ef94a14418`
- [x] Accepted content: the select component that keeps a refused value. `check: blob apps/web/src/components/ui/native-select.tsx 064e793c34a88fd0824310200cc07aa38266184c`
- [x] Accepted content: the Arabic Help guide. `check: blob apps/web/src/help/ar.ts 06661ab788c94d1dc57672c5f6f892aea05f212b`
- [x] Accepted content: the English Help guide. `check: blob apps/web/src/help/en.ts 5c9221b544f13ee21b439a0a0e20bee494efcd3a`
- [x] Accepted content: the Help topics unit tests. `check: blob apps/web/src/help/guide.test.ts 6713cd993f180b1e55d7512ebd204b3744d87b7d`
- [x] Accepted content: the form parser unit tests. `check: blob apps/web/src/lib/crm-forms.test.ts 01b8f365bfa846b451f326c087d9b2f1584c675f`
- [x] Accepted content: the form parsers. `check: blob apps/web/src/lib/crm-forms.ts 129081ad8135dd1e3f424f62a27687eb9b7001d8`
- [x] Accepted content: the page address parser unit tests. `check: blob apps/web/src/lib/crm-params.test.ts 15122ee7736986d52df39c9bba2575f1608b81a0`
- [x] Accepted content: the page address parsers. `check: blob apps/web/src/lib/crm-params.ts 595c7ae44633376380f6704d4ef12ec92c2c639f`
- [x] Accepted content: the CRM reads under row security. `check: blob apps/web/src/lib/crm.ts 2951896221135cd2ba40e5542d11d5898b273c5b`
- [x] Accepted content: the sales totals unit tests. `check: blob apps/web/src/lib/sales.test.ts b35b02760ec0c03db3cf97d2f9489d51094a6d5b`
- [x] Accepted content: the sales totals and CSV text. `check: blob apps/web/src/lib/sales.ts 8613b1a34c88bbaacb394e322f0a1fc574bcf853`
- [x] Accepted content: the remembered language cookie sent once. `check: blob apps/web/src/proxy.ts 0c3d8f5dc2a14c5f5b48522cf83a0ef7509c29a6`
- [x] Accepted content: the agenda and visa board end-to-end tests. `check: blob apps/web/e2e/agenda.spec.ts 57f905a00ef74ff9b320eb42d3adec4c6976c4a3`
- [x] Accepted content: the company screens end-to-end tests. `check: blob apps/web/e2e/company.spec.ts 0cc153e53586bf33fb30481e78810ce32a52d4d2`
- [x] Accepted content: the agenda screen. `check: blob apps/web/src/app/[locale]/app/agenda/page.tsx fc8a29fa54524ffd798132cc9ee592c5f6257437`
- [x] Accepted content: the CSV export of the daily cash. `check: blob apps/web/src/app/[locale]/app/cash/export/route.ts 9f8d1e574e29cda8afd53d4a504255a93b9194b5`
- [x] Accepted content: the daily cash screen. `check: blob apps/web/src/app/[locale]/app/cash/page.tsx 56ac6c88a01cc0d5c00a949df0de6716fb6c50fa`
- [x] Accepted content: the CSV export of lead conversion. `check: blob apps/web/src/app/[locale]/app/conversion/export/route.ts 3ff06f5c2181094f58df4b78d33568e50d462650`
- [x] Accepted content: the lead conversion screen. `check: blob apps/web/src/app/[locale]/app/conversion/page.tsx 7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6`
- [x] Accepted content: the CSV export of the record lists. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts 5d4069ba2577057181c5100fa15ba6a80efc2756`
- [x] Accepted content: the CSV export of the margins. `check: blob apps/web/src/app/[locale]/app/margins/export/route.ts 9904c33cb28a8e5ae8da3863a330c8f3c51230d8`
- [x] Accepted content: the margins screen. `check: blob apps/web/src/app/[locale]/app/margins/page.tsx 35d8f46a6a81226397b1ea70e6c37ddfa2fdb21e`
- [x] Accepted content: the receipts screen of one record. `check: blob apps/web/src/app/[locale]/app/receipts/[id]/page.tsx b11ceff7855cbd080b3d0b8b3f1724b518d78c3f`
- [x] Accepted content: the CSV export of one customer group. `check: blob apps/web/src/app/[locale]/app/segments/[id]/export/route.ts 973cb79be35fabb4755696d5b7b5e079c2a3c481`
- [x] Accepted content: the customer groups screen of one record. `check: blob apps/web/src/app/[locale]/app/segments/[id]/page.tsx ca0fa5cab4127dc73dc47d0698e212e13532c1c1`
- [x] Accepted content: the customer groups screen. `check: blob apps/web/src/app/[locale]/app/segments/page.tsx c572e64a8da14cca6eec063effb7f5284fad40c7`
- [x] Accepted content: the CSV export of one statement. `check: blob apps/web/src/app/[locale]/app/statements/[party]/[id]/export/route.ts d8c79aafeb5503d338e1c1fbc94b4a780c697473`
- [x] Accepted content: the customer and supplier statement screen of one record. `check: blob apps/web/src/app/[locale]/app/statements/[party]/[id]/page.tsx e2af45364139c8213a2fcd5bdeb47371c1930434`
- [x] Accepted content: the sales targets screen. `check: blob apps/web/src/app/[locale]/app/targets/page.tsx 6842450afcf16fb03f68945809d33d8bef1d9116`
- [x] Accepted content: the settings, price cap and customer group write actions. `check: blob apps/web/src/app/actions/settings.ts 31131083f44da9c126c61b15299d82ae490da075`
- [x] Accepted content: the icons of the installed app. `check: blob apps/web/src/app/icons/[name]/route.ts 30d47f9d196dc7a6560422f4aa8779ec43234fb3`
- [x] Accepted content: the install manifest. `check: blob apps/web/src/app/manifest.ts 68bba6aeea1d9f03e37f0c51ce227b9ed68f3659`
- [x] Accepted content: the live figure cards of the workspace. `check: blob apps/web/src/components/app/module-cards.tsx f34c8f9dc79dda916b1a57c78e2a24fc0d965696`
- [x] Accepted content: the setup steps of a new company. `check: blob apps/web/src/components/app/setup-checklist.tsx 71d8c6e52496e141ba352f518ee482d81dffb9f1`
- [x] Accepted content: the today block of the workspace. `check: blob apps/web/src/components/app/today-block.tsx c35b3b34788c8f11962bfc081fa4afce45750d40`
- [x] Accepted content: the dated agenda list. `check: blob apps/web/src/components/crm/agenda-list.tsx 0c55ef29eb395a839c508a11d47780e41544c2aa`
- [x] Accepted content: the instalment and cancellation settlement forms. `check: blob apps/web/src/components/crm/booking-money-forms.tsx bdabc419e5b8125cbeb6c236555adeb5429ab14d`
- [x] Accepted content: the departure checklist. `check: blob apps/web/src/components/crm/departure-checklist.tsx 2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b`
- [x] Accepted content: the company letterhead of printed documents. `check: blob apps/web/src/components/crm/letterhead.tsx a6c48f54fef27c9451f3f85efdf88cb10b185c13`
- [x] Accepted content: the money figures shared by the finance screens. `check: blob apps/web/src/components/crm/profit.tsx 0cca84082a6a3f8d43a00b641a844db43dce03c8`
- [x] Accepted content: the customer group rules in words. `check: blob apps/web/src/components/crm/segment-criteria.ts f69f7341bb5bea8c340eb4d3feedc098b86229b6`
- [x] Accepted content: the customer group forms. `check: blob apps/web/src/components/crm/segment-forms.tsx 0985b5f22087a298d0ccab2218aa5ca383ea179f`
- [x] Accepted content: the reminder, company settings and price cap forms. `check: blob apps/web/src/components/crm/settings-forms.tsx ee119ad6cb904560833bfd43e721f7312aaec6e2`
- [x] Accepted content: the previous and next period links. `check: blob apps/web/src/components/crm/step-nav.tsx 656216a156c084b39a169b11ad0403fce1ab521e`
- [x] Accepted content: the visa board. `check: blob apps/web/src/components/crm/visa-board.tsx 6972ec8bb60c793d986a3fba724c6548d1ac92ff`
- [x] Accepted content: the WhatsApp message menu. `check: blob apps/web/src/components/crm/whatsapp-menu.tsx 40d0c160603767095f0f67c1798b83615d21cf70`
- [x] Accepted content: the WhatsApp links with their message texts. `check: blob apps/web/src/components/crm/whatsapp.tsx ebc17f5f331bd1650f8b03897388207c56a0ed81`
- [x] Accepted content: the amount in words unit tests. `check: blob apps/web/src/lib/amount-words.test.ts 1b9e71b452a0c974ec23795877bbc01565826765`
- [x] Accepted content: the amount in words. `check: blob apps/web/src/lib/amount-words.ts 06a669f6421d6796481200082e5e2f1c8b7fe48b`
- [x] Accepted content: the app icon drawn in code. `check: blob apps/web/src/lib/app-icon.tsx 0aade25838c4e764f3f65b7f6623385d51a8a27a`
- [x] Accepted content: the shared parts of every CSV export. `check: blob apps/web/src/lib/csv-export.ts 2f4bdba74191fa05cf9ec330f9219c248aaffb71`
- [x] Accepted content: the instalment split unit tests. `check: blob apps/web/src/lib/instalments.test.ts 0e1d7e55932d8ff972700b4ce5281e8ad5bcf6b9`
- [x] Accepted content: the instalment split. `check: blob apps/web/src/lib/instalments.ts d139bbf6775854cff88398d14b530325359cb318`
- [x] Accepted content: the setup steps unit tests. `check: blob apps/web/src/lib/setup.test.ts 1de655c2c324859f6cf532e6dcb4afc2d1541af5`
- [x] Accepted content: the setup steps of a new company in one list. `check: blob apps/web/src/lib/setup.ts f64d5343bd8b1b1b6a20d15faf7d3bbe5d9c5bb7`
- [x] Accepted content: the WhatsApp link unit tests. `check: blob apps/web/src/lib/whatsapp.test.ts 09a37c030982dffc0efd29f8e342a8d82df481e1`
- [x] Accepted content: the WhatsApp link. `check: blob apps/web/src/lib/whatsapp.ts 57a040e63b1a17ec37db6d6c78b64628682a0ac6`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The root package manifest is unchanged. `check: same package.json @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The root lockfile is unchanged. `check: same package-lock.json @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @2a621c89937194ea6748556900eb4b9705a1d224`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 290 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-22 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 2a621c89937194ea6748556900eb4b9705a1d224 and every source anchor matched there; Draft allocated as f83e513 and approved as 8b17cfa with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/company.spec.ts` edited exactly as the step states; blob 0cc153e53586bf33fb30481e78810ce32a52d4d2 (9 insertions, 2 deletions).
- Step 3 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-22 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-368 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner order to add the features before the hosted launch (owner-2026-12-19-features-before-hosted-launch.txt, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823) with more-features (SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F), more-features-worth-it (SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763), features-improve-refine (SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95), ok-go-ahead (SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41) and the simplicity rule set-aside-heavy-keep-simple (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), the owner words of 2026-12-21 trusting the agent's own assessment (SHA-256 8AECAB1FA87C8C58A7D72C0CB9C574341B38E075E9A9FC8366B84F15D8A65174), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); the owner words ok continue (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377); Cancel and carry decision spec367/DELEGATED-CANCEL.md (SHA-256 4C6163145E7216F59F31BE912C9F008F1C0C461729D85230A3DFB300E381DABE). Exact Draft SHA-256 9EE1D594613414829BDAC7FBE6753AA1D32571524A3659D969F4529EBC67BE88, Git blob e89c6d1d08e96b4feb86b90aaa62bf1e473c2d42, CRM baseline 2a621c8 (the Cancel commit of the superseded contract). One corrected end-to-end test, the 90 other outputs carried at their exact blobs, no migration and no Primary write. Web CI steps on the exact tree e656edf1e856e9c6baf309694fee7bf5b583487e all exit 0 with 320 unit and 290 end-to-end tests (proto367-checks.log SHA-256 4CDFECD94592DBBAA997B02593A2102AE023B67E3FD5D2646F724368D298E9CB); account security on tree 149aa160 with no application file changed since, 26 and 30 checks, 0 failed (SHA-256 28FD2C1724EC6E7C4377AA7D72975DE7F0E73E18C859E3B95E752A928ABB97F3); exact Draft apply proof (SHA-256 803668BAE0923D6FB8B551B4777FA567C7CAE7E1CB07735E6794FF924FEFFE8A); repository consistency CLEAN; native isolated Approve 225a119 and implement 6992e6f, criterion checks 105 of 105 (sandbox-criteria.log SHA-256 D14EA8FA655765D2A256FA355C025FCFB0586D81A00383F541EDA4AFA1EF516E), failing with one baseline file (SHA-256 FED7D76462DA3A999471A182D9393CF9B90CA890ACB4D56C1B23A4A888D2AC5C); range gate exit 0 (SHA-256 137871D95EFE16F87F5839C8B8956198794C5FBF9F445206FBE66D19C687DADA). Gate 1 only; no Gate 2 is needed. Immediately before allocation the hash, the Draft blob e89c6d1d08e96b4feb86b90aaa62bf1e473c2d42, all 1 source anchors, the baseline HEAD 2a621c89937194ea6748556900eb4b9705a1d224 against refreshed origin/main 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as f83e513. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 9EE1D594613414829BDAC7FBE6753AA1D32571524A3659D969F4529EBC67BE88, allocated blob e89c6d1d08e96b4feb86b90aaa62bf1e473c2d42, the one corrected test and the 90 carried outputs (each Git blob equal to the Draft's), the 14 unchanged files and the declared scope verified; the five guards and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 6 containers (web-ci.yml exclusions), ports 553xx). This original root owns fresh receipt bdde11a41253417092f21c47e4942eec2be60e993116467117202ee5febc4980, finishHead 6210f5e583600c0ba2dc0a90504406a0d50e2e92, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt bdde11a41253417092f21c47e4942eec2be60e993116467117202ee5febc4980 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 2a621c89937194ea6748556900eb4b9705a1d224 (the SPEC-367 Cancel, which keeps its implementation 3f170a5; origin/main is 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255, SPEC-366 Complete and released).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-19 about 00:50 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-features-before-hosted-launch.txt`, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823: expiry reminders, a price cap check, supplier statements, a daily cash close, a day agenda and WhatsApp messaging before the hosted launch
- 2026-12-19 about 01:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features.txt`, SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F: the owner likes the proposed features and allows more
- 2026-12-19 about 02:05 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features-worth-it.txt`, SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763: more features when they are worth it, earn it and stay simple
- 2026-12-19 about 04:16 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-ok-go-ahead.txt`, SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41: go ahead, in answer to a next list that ends with F1, F2 and F3; this change is F3
- 2026-12-19 about 11:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-set-aside-heavy-keep-simple.txt`, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932: set aside what is resource-intensive; keep the application simple
- 2026-12-21 about 14:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-domain-vercel-landing-pwa-ai-toggles.txt`, SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943: the application can be installed from the browser, with a full dashboard and a modern design
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.
- 2026-12-22 about 01:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377: continue.

Numbering: no tracked text at 2a621c89937194ea6748556900eb4b9705a1d224 and no history names SPEC-368 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec368/runtime/`, `data/records/batch6/fe4/spec367/DELEGATED-CANCEL.md` and `data/records/batch6/fe4/spec367/DECISION-SPEC-367.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/company.spec.ts` | `174864c35f8a559d1e84ad88385b9ae17243b00a` |
