
# Change Request — SPEC-375
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[ ] Complete
[x] Cancelled

## Objective

Make failures visible and safe, remove dead ends for booking staff, give each of the four themes its own layout, and move the web framework to a version without its published advisories, as one application-only change of 36 paths under `apps/web/` (33 changed, 3 new, none deleted). It adds:

- one set of response headers for every address: a content policy that allows only the application's own origin and the storage origin of the company logo, no framing, and no address leaks to other sites;
- one log line for each server error, with a reference that the error page shows, and an error page for the sign-in screens;
- an unreachable sign-in server shown as an error and no longer as a sign-out;
- "Ask again at the new price" on a booking service whose price or currency changed while finance had not answered;
- a form for a person's own phone and, for managers with the settings key, a form for the company's details;
- in the activity log, which plain detail of the company, a branch, a department or the retention period changed;
- a different layout for each theme (menu, top bar, headings, lists, tabs, fields, phone bar), with the same screens and actions;
- the words of the Supplier line in the travel checks, and browser tests for issue, reissue, void and cancelling a request;
- Next.js and `eslint-config-next` 16.5.3 in place of 16.4.6, and the setting that keeps Arabic text in its own font under that version.

No `supabase/` file, migration, grant, policy or workflow changes, and nothing is hosted, deployed or keyed. No package is added to the web manifest. The web lock file also gains the twelve platform files of `@next/safe-image-optimization` 0.0.5, which Next.js 16.5 itself requires, and moves `@swc/helpers`, `cross-spawn`, `minimatch`, `brace-expansion` and `@isaacs/nonrecursive-glob-match` to newer releases.

## Business Reason

The owner said on 2026-12-24 that some of the four themes do not seem fundamentally different and named the platform styles wanted (Microsoft, Apple, Android and one other), and on 2026-12-23 asked for features that serve the booking and employee workflow and the customer. The readiness review of 2026-12-24 found response headers and error reporting missing before launch, and published advisories against the present Next.js version (Workbench `data/records/batch6/fe4/portfolio/R2-READINESS.md`). The owner approved the download of Next.js 16.5.3 on 2026-12-24.

## Risks

- Size: 36 paths. Each changed file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (898196b67a1cf7fb053d4d218d8990e32e1c26d8).
- The content policy keeps inline scripts allowed, because a per-request nonce would switch partial prerendering off. It refuses foreign origins; it does not stop a script injected into the page itself. React's escaping stays the control for that.
- The policy names the logo storage origin from `SUPABASE_URL` at build time. A hosted build without that value refuses the logo.
- A change of cost only is private to finance, so the page cannot say it; the database refuses the approval, as before.
- The log line carries the route pattern, type, method and reference, never the address, headers or message.
- The four layouts are CSS on named parts. Not looked at by eye: drop-down fields, the folded menu, and menus and dialogs in each theme.
- Framework step: Next.js 16.5.3 generates a stand-in Arial face for each font unless `adjustFontFallback` is off, and Arial then drew the Arabic letters. The setting is now off for all five interface fonts, and the browser test that found it is unchanged.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do ran on this web tree, its production build and a separate local stack: 26 of 26 and 30 of 30 checks pass.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-374 (the released functions `set_my_phone` and `update_company_details` and the price bound to each request, carried from SPEC-373), SPEC-372 (the settings forms and the activity log), SPEC-363 (themes, Help and controls that match the permissions) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-375-visible-failures-distinct-themes-and-nextjs-16-5-3.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/company.spec.ts`
- `apps/web/e2e/settings.spec.ts`
- `apps/web/e2e/stewards.spec.ts`
- `apps/web/e2e/themes.spec.ts`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/next.config.ts`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `apps/web/src/app/[locale]/app/admin/activity/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/error.tsx`
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`
- `apps/web/src/app/[locale]/app/import/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/settings.ts`
- `apps/web/src/app/globals.css`
- `apps/web/src/components/app/nav-links.tsx`
- `apps/web/src/components/app/page.tsx`
- `apps/web/src/components/crm/filter-links.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/lib/activity.test.ts`
- `apps/web/src/lib/activity.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/dal.ts`
- `apps/web/e2e/safety-net.spec.ts`
- `apps/web/src/app/[locale]/error.tsx`
- `apps/web/src/instrumentation.ts`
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
- `changes/SPEC-374-price-approval-refusal-and-github-reader-reconnect.md`.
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

Pass 1 Design: 36 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in the Workbench sandbox and consolidated in an isolated clone at b42a19148cb62aaa767370199a75e81210307d6b. Each write goes through a released function as the signed-in person, and each read goes through the released read rules.

Pass 2 Adversarial Review: A per-request nonce was rejected: it makes every page dynamic. An outside error service was rejected: cost and data transfer. A cancel step before asking again was rejected: the database already replaces the stale request. Reading whole event payloads into the activity log was rejected: they can carry amounts the reader may not see. A second on/off form for a member was rejected: it would leave the sign-in open. Keeping Next.js 16.4.6 was rejected: its advisories are fixed only from 16.5.2. Listing the Arabic font first was rejected: it would also draw Latin letters and digits. The itinerary, the age of a debt, copying a quotation and the simpler menu are left out: they wait for the owner's yes.

Pass 3 Evidence Refresh: 2026-12-24. In an isolated clone whose `apps/web` and `supabase` trees equal those of this payload (tree 898196b67a1cf7fb053d4d218d8990e32e1c26d8), on Next.js 16.5.3 and a separate, empty local stack in the Web CI form: type check, lint, Vitest (410 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 332 of 332 with zero axe violations. The two account-security rigs pass 26 of 26 and 30 of 30. Disclosed red runs before it: on 16.5.3 without the font setting the Arabic font test failed (Arial in place of Noto Sans Arabic), and an earlier run on a used local database failed the customer-search case at both widths because of leftover rows. Neither test was changed for its result.

Selected Version: SPEC-375; selected: visible failures, distinct themes and Next.js 16.5.3 as one application-only change of 36 paths, with no database, grant, policy, key, workflow, hosting or deployment change.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Response headers of every address | Every browser | WRITE | `e2e/safety-net.spec.ts`: headers present and a foreign script refused, at both widths. |
| Sign-in, session and account-security flows | Every user; the company admin's account controls | WRITE | Only an unreachable server now raises an error (`src/lib/dal.ts`); other answers are unchanged. The outage, `auth` and `adversarial` tests pass, and 26 of 26 and 30 of 30 rig checks pass on this web tree. |
| Error pages and server log | Every user; whoever reads the hosting log | WRITE | The reference on the page equals the one in the log line. |
| Booking services and finance requests | Booking staff and finance | WRITE | `e2e/stewards.spec.ts` and `e2e/bookings.spec.ts`; the database's refusal of a stale approval stays tested. |
| Account and company settings | Every signed-in person; managers with the settings key | WRITE | `e2e/settings.spec.ts` and `e2e/company.spec.ts`; the saved row and its event are read back. |
| Activity log page and its export | Owner and chief executive | WRITE | Four named event types, plain fields only; `src/lib/activity.test.ts`. |
| All screens in the four themes | Every user on phone and desktop | WRITE | `e2e/themes.spec.ts` compares the layout parts with colour left out; the contrast cases of the baseline stay. |
| Interface fonts | Arabic and English users | WRITE | `e2e/shell.spec.ts`, unchanged: Arabic in its own font, Latin letters and digits in theirs, at both widths. |
| Web manifest and lock file | Web CI, the native Finish and every web checkout | WRITE | `npm ci`, registry signatures, Knip and the production build pass on these two files. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 37 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The new end-to-end and unit tests are more cases in the existing suites, which Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/e2e/adversarial.spec.ts` contains `import { type BrowserContext, expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is 1cd4b87abc47d47197f0ad8e5d8e1496d6c2c2d4, and otherwise stop and report. Otherwise make exactly these 4 edits (the adversarial browser test), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type BrowserContext, expect, expectPageError, type Page, test } from "./fixtures";
   ```
   with
   ```text
   import { type BrowserContext, expect, type Page, test } from "./fixtures";
   ```

   b) replace the lines
   ```text
     // Capture the browser's own sign-out action request, stop it, and replay it with the attacker's Origin.
     expectPageError("Failed to fetch");
   ```
   with
   ```text
     // Capture the browser's own sign-out action request, stop it, and replay it with the attacker's Origin.
   ```

   c) replace the lines
   ```text
     });
     const reported = page.waitForEvent("pageerror");
   ```
   with
   ```text
     });
   ```

   d) replace the lines
   ```text
     // The page reports the stopped request in its own time; leaving first would lose the error this test declares.
     await reported;
   ```
   with
   ```text
     // The stopped request ends on the error page instead of an uncaught error, and the person is still signed in.
     await expect(page.getByRole("heading", { level: 1, name: en.Error.title })).toBeVisible();
   ```

   The resulting file's Git blob is 1cd4b87abc47d47197f0ad8e5d8e1496d6c2c2d4.

2. Check whether `apps/web/e2e/bookings.spec.ts` contains `const advance = (to: string) => db.rpc("advance_booking", { p_booking_id: id, p_to_status: to });`; if so record Already Applied when its Git blob is a5b424755cd8aac9474dac18c49f073afc261f31, and otherwise stop and report. Otherwise make exactly this one edit (the bookings browser test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expectAccessible(page);
     await cancel(db, id);
   });
   ```
   insert
   ```text

   test("a branch manager issues, reissues and voids a booking; a seller is neither offered nor allowed the issue", async ({ page, browser, request }) => {
     test.setTimeout(120_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const advance = (to: string) => db.rpc("advance_booking", { p_booking_id: id, p_to_status: to });
     const status = () => field(id, "booking_status_code");
     const id = await newBooking(db, await newCustomer(db, unique("Hoda Selim")), "Luxor weekend");
     expect((await advance("pending_approval")).ok()).toBe(true);

     // The branch manager (APPROVE_BOOKING, ISSUE_BOOKING, REISSUE_BOOKING, CANCEL_BOOKING) approves it on its page.
     const stewardContext = await browser.newContext();
     const steward = await stewardContext.newPage();
     await as(steward, "steward");
     await steward.goto(`/en/app/bookings/${id}`);
     await move(steward, "confirmed").click();
     await expect.poll(status).toBe("confirmed");

     // The seller starts the work; issuing it is not offered on the page, and the database refuses it when asked directly.
     await page.goto(`/en/app/bookings/${id}`);
     await move(page, "in_progress").click();
     await expect.poll(status).toBe("in_progress");
     await expect(move(page, "in_progress")).toHaveCount(0);
     await expect(move(page, "issued")).toHaveCount(0);
     expect((await advance("issued")).ok()).toBe(false);
     expect(status()).toBe("in_progress");

     // Issued, reopened for a reissue, issued again, then voided: each step from the page, one at a time.
     await steward.goto(`/en/app/bookings/${id}`);
     for (const to of ["issued", "reissue", "issued", "void"] as const) {
       await move(steward, to).click();
       await expect.poll(status).toBe(to);
       await expect(move(steward, to)).toHaveCount(0);
     }
     const events = (type: string) => count(`select count(*) from public.events where entity_type = 'booking' and entity_id = '${id}' and event_type_code = '${type}'`);
     expect(events("booking_issued")).toBe(2);
     expect(events("booking_reissue_started")).toBe(1);

     // A voided booking can only be closed, and a seller may do that.
     await page.goto(`/en/app/bookings/${id}`);
     await expect(moves(page).getByRole("button")).toHaveText([B.move.completed]);
     await stewardContext.close();
   });
   ```

   The resulting file's Git blob is a5b424755cd8aac9474dac18c49f073afc261f31.

3. Check whether `apps/web/e2e/company.spec.ts` contains `// Who the company is: one project writes it, gives back what it found, and the change is in the company's log.`; if so record Already Applied when its Git blob is a55ac6be596f18b15c9c194408c4ee711e576c2a, and otherwise stop and report. Otherwise make exactly these 2 edits (the company browser test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await page.goto("/en/app/settings");
     await expect(kind).not.toBeChecked();
   ```
   insert
   ```text
     // Who the company is: one project writes it, gives back what it found, and the change is in the company's log.
     const details = page.getByRole("form", { name: S.companyDetails });
     await expect(details.locator("#companyName")).toHaveValue(/\S/);
     if (project() === "desktop") {
       const tenant = `(select tenant_id from public.branches where id = '${SINAI.branch}')`;
       const kept = () => sql(`select concat_ws('|', name, legal_name, primary_phone, primary_email) from public.tenants where id = ${tenant}`);
       const logged = () => Number(sql(`select count(*) from public.events where entity_id = ${tenant} and event_type_code = 'company_details_changed'`));
       const fields = ["#companyName", "#legalName", "#companyPhone", "#companyEmail"];
       const before = await Promise.all(fields.map((field) => details.locator(field).inputValue()));
       const events = logged();
       const legal = unique("Legal name");
       for (const [i, typed] of [legal, "+20 69 360 0101", "Office@Sinai.example"].entries()) await details.locator(fields[i + 1]).fill(typed);
       await details.getByRole("button", { name: S.save }).click();
       await expect(details.getByTestId("settings-saved")).toHaveText(S.saved);
       expect(kept()).toBe([before[0], legal, "+20693600101", "office@sinai.example"].join("|"));
       expect(logged()).toBeGreaterThan(events);
       // The company's log tells which detail changed, on the page and in its file.
       const log = await page.context().newPage();
       await log.goto("/en/app/admin/activity?event=company_details_changed");
       const latest = log.getByTestId("activity-entry").first();
       await expect(latest.getByTestId("activity-field").filter({ hasText: en.Activity.field.legal_name })).toHaveText(
         `${en.Activity.field.legal_name}: ${before[1] || en.Activity.notSet} → ${legal}`,
       );
       const written = await log.request.get((await log.getByTestId("export-csv").getAttribute("href"))!);
       expect((await written.text()).split(/\r?\n/)[1]).toContain(`${en.Activity.field.legal_name}: ${legal}`);
       await log.goto("/ar/app/admin/activity?event=company_details_changed");
       await expect(log.getByTestId("activity-field").first().locator("bdi")).toHaveCount(2);
       await log.close();
       await details.locator("#companyPhone").fill("12");
       await details.getByRole("button", { name: S.save }).click();
       await expect(details.getByRole("alert")).toBeVisible();
       for (const [i, value] of before.entries()) await details.locator(fields[i]).fill(value);
       await details.getByRole("button", { name: S.save }).click();
       await expect.poll(kept).toBe(before.filter((value, i) => i === 0 || value).join("|"));
     }
   ```

   b) immediately after the line
   ```text
     await expect(page.getByRole("form", { name: en.Settings.reminders })).toBeVisible();
   ```
   insert
   ```text
     await expect(page.getByRole("form", { name: en.Settings.ownPhone })).toBeVisible();
     await expect(page.getByRole("form", { name: en.Settings.companyDetails })).toHaveCount(0);
   ```

   The resulting file's Git blob is a55ac6be596f18b15c9c194408c4ee711e576c2a.

4. Check whether `apps/web/e2e/settings.spec.ts` contains `test("a user keeps their own phone, and a number that is none is refused", async ({ page }) => {`; if so record Already Applied when its Git blob is 06ede90e5a1e9a0efcdbf1ab0bdd3a4f982f701c, and otherwise stop and report. Otherwise make exactly this one edit (the settings browser test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(shown(page, "settings-roles")).toHaveText(ar.Settings.role.employee);
     await expectAccessible(page);
     await expectNoOverflow(page);
   });

   ```
   insert
   ```text
   test("a user keeps their own phone, and a number that is none is refused", async ({ page }) => {
     await as(page, "employee");
     await page.goto("/en/app/settings");
     const form = page.getByRole("form", { name: en.Settings.ownPhone });
     const phone = form.locator("#ownPhone");
     const save = form.getByRole("button", { name: en.Settings.save });
     const before = await phone.inputValue();
     await phone.fill(" +20 (100) 765-4321 ");
     await save.click();
     await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
     await expect(phone).toHaveValue("+201007654321");
     await phone.fill("call me");
     await save.click();
     await expect(form.getByRole("alert")).toBeVisible();
     await expect(phone).toHaveValue("call me");
     await page.reload();
     await expect(phone).toHaveValue("+201007654321");
     await phone.fill(before);
     await save.click();
     await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
     await page.reload();
     await expect(phone).toHaveValue(before);
   });

   ```

   The resulting file's Git blob is 06ede90e5a1e9a0efcdbf1ab0bdd3a4f982f701c.

5. Check whether `apps/web/e2e/stewards.spec.ts` contains `// Cancelled by the one who asked: closed once however often it is sent, never approved, and finance can be asked again.`; if so record Already Applied when its Git blob is f05689c3cc98e89a3afa4d0851bfc6a8bea67b92, and otherwise stop and report. Otherwise make exactly these 7 edits (the finance request browser test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect(line.locator(`form[aria-label="${B.manifest}"]`)).toHaveCount(0);
     await expect(line.locator(`form[aria-label="${B.financeWithdraw}"]`)).toHaveCount(0);

   ```
   insert
   ```text
     // Cancelled by the one who asked: closed once however often it is sent, never approved, and finance can be asked again.
     const cancelling = await capture(page, () => review.getByRole("button", { name: B.cancelRequest }).click());
     for (let i = 0; i < 2; i++) expect((await cancelling(page.request)).status()).toBeLessThan(400);
     expect(["pending", "approved", "cancelled"].map((status) => approvals(service, status))).toEqual([0, 0, 1]);
     await page.reload();
     await expect(line.getByTestId("approvals").locator('li[data-status="cancelled"]')).toHaveCount(1);
     await expect(line.locator(`form[aria-label="${B.financeReview}"]`)).toHaveCount(0);
     await expect(line.locator(`form[aria-label="${B.financeRequest}"]`)).toHaveCount(1);

   ```

   b) replace the line
   ```text
     // Read again, the request still names the old price: it cannot be approved, and the refusal changes nothing.
   ```
   with
   ```text
     // Read again, the page names both prices and offers no approval of the old one; the database refuses it too.
   ```

   c) immediately after the lines
   ```text
     // Read again, the page names both prices and offers no approval of the old one; the database refuses it too.
     await page.reload();
   ```
   insert
   ```text
     const moved = line.getByTestId("price-moved");
     await expect(moved).toContainText("3,900");
     await expect(moved).toContainText("3,950");
   ```

   d) replace the lines
   ```text
     await superseded.getByRole("button", { name: B.approve }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.priceChanged);
   ```
   with
   ```text
     await expect(superseded.getByRole("button", { name: B.approve })).toHaveCount(0);
     await expect(superseded.getByRole("button", { name: B.reject })).toBeVisible();
     await expect(superseded.getByRole("button", { name: B.cancelRequest })).toBeVisible();
     const pending = () => sql(`select id from public.approval_requests where booking_item_id = '${service}' and approval_status_code = 'pending'`);
     const outdatedRequest = pending();
     const forced = await db.rpc("review_finance_approval", { p_approval_request_id: outdatedRequest, p_decision: "approved" });
     expect(forced.status()).toBe(400);
     expect((await forced.json()).message).toContain("the price has changed since this approval was requested");
   ```

   e) replace the lines
   ```text
     // The way out is on the page: cancel the outdated request, ask again at the new price, approve that one.
     await superseded.getByRole("button", { name: B.cancelRequest }).click();
     const again = await unfold(page, B.financeRequest, line);
   ```
   with
   ```text
     // One step asks again: the outdated request is cancelled and one new request names the new price, however often it is sent.
     const again = await unfold(page, B.financeAgain, line);
     const askingAgain = await capture(page, () => again.getByRole("button", { name: B.financeAgain }).click());
     for (let i = 0; i < 2; i++) expect((await askingAgain(page.request)).status()).toBeLessThan(400);
   ```

   f) replace the line
   ```text
     await again.getByRole("button", { name: B.financeRequest }).click();
   ```
   with
   ```text
     expect(approvals(service, "pending")).toBe(1);
     expect(pending()).not.toBe(outdatedRequest);
     expect(Number(sql(`select requested_selling_amount from public.approval_requests where id = '${pending()}'`))).toBe(3950);
     // A changed cost is private to finance, so the page cannot name it: the approval is refused and changes nothing.
     sql(`update public.booking_items set cost_amount = 3100 where id = '${service}'`);
     await page.reload();
     await expect(moved).toHaveCount(0);
     const costMoved = await unfold(page, B.financeReview, line);
     await costMoved.getByRole("button", { name: B.approve }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.priceChanged);
     expect(approvals(service, "pending")).toBe(1);
     expect(approvals(service, "approved")).toBe(0);
     expect(item(service, "finance_approval_status_code")).toBe("pending");
     // The way out is on the page: cancel that request, ask for approval, approve the new one.
     await costMoved.getByRole("button", { name: B.cancelRequest }).click();
     const fresh = await unfold(page, B.financeRequest, line);
     expect(approvals(service, "cancelled")).toBe(2);
     await fresh.getByRole("button", { name: B.financeRequest }).click();
   ```

   g) replace the lines
   ```text
     expect(approvals(service, "pending")).toBe(0);
     expect(approvals(service, "cancelled")).toBe(1);
   ```
   with
   ```text
     expect(approvals(service, "pending")).toBe(0);
     expect(approvals(service, "cancelled")).toBe(2);
   ```

   The resulting file's Git blob is f05689c3cc98e89a3afa4d0851bfc6a8bea67b92.

6. Check whether `apps/web/e2e/themes.spec.ts` contains `test("each theme lays its parts out in its own way", async ({ page }) => {`; if so record Already Applied when its Git blob is ba90c052b7b059a55e7f8bad0455eb58872757b2, and otherwise stop and report. Otherwise make exactly this one edit (the themes browser test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     }
   });

   ```
   insert
   ```text
   /** The parts a person recognises a design by. Colours are left out: a recolour must not pass for a new layout. */
   const PARTS = {
     "current menu item": '[data-slot="sidebar-menu-button"][aria-current], [data-slot="tab"]:is([aria-current], [data-current])',
     "page heading": '[data-slot="page-header"]',
     "page actions": '[data-slot="page-actions"]',
     "current filter": '[data-slot="filter"][aria-current]',
     field: '[data-slot="input"]',
   } as const;

   test("each theme lays its parts out in its own way", async ({ page }) => {
     await asEmployee(page, "en");
     const looks: Record<string, Record<string, string>> = {};
     for (const theme of THEMES) {
       await page.evaluate((t) => {
         localStorage.setItem("orvion.theme", t);
         localStorage.setItem("theme", "light");
       }, theme);
       await page.goto("/en/app/leads");
       await expect(shown(page, "theme-toggle")).toBeVisible();
       looks[theme] = await page.evaluate((parts) => {
         const SHAPE = ["display", "position", "borderTopLeftRadius", "borderBottomLeftRadius", "borderTopWidth", "borderBottomWidth", "paddingTop", "paddingLeft", "fontSize", "fontWeight"] as const;
         const shape = (el: Element, pseudo?: string) => {
           const c = getComputedStyle(el, pseudo);
           if (pseudo && (c.content === "none" || c.content === "normal")) return "";
           const filled = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(c.backgroundColor);
           return [...SHAPE.map((k) => c[k]), filled, ...(pseudo ? [c.width, c.height] : [])].join(" ");
         };
         const found = (selector: string) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0);
         return Object.fromEntries(
           Object.entries(parts).map(([name, selector]) => {
             const el = found(selector);
             if (!el) return [name, "missing"];
             const inner = el.querySelector("h1, [data-slot='tab-icon'], [data-slot='button']");
             return [name, [shape(el), shape(el, "::before"), shape(el, "::after"), inner ? shape(inner) : ""].join(" | ")];
           }),
         );
       }, PARTS);
     }
     for (const part of Object.keys(PARTS)) {
       const seen = THEMES.map((theme) => looks[theme][part]);
       expect(seen, `${part} is on the page`).not.toContain("missing");
       expect(new Set(seen).size, `${part} has one layout per theme: ${JSON.stringify(seen, null, 1)}`).toBe(THEMES.length);
     }
   });

   test("the task and import choices wear each theme's tabs, and an empty command bar is not drawn", async ({ page }) => {
     await asEmployee(page, "en");
     const shape = () =>
       page.locator('[data-slot="filter"][aria-current]').first().evaluate((el) => {
         const c = getComputedStyle(el);
         return [c.borderTopLeftRadius, c.borderTopWidth, c.borderBottomWidth, c.fontWeight, c.backgroundColor, c.color].join(" ");
       });
     for (const theme of THEMES) {
       await page.evaluate((t) => {
         localStorage.setItem("orvion.theme", t);
         localStorage.setItem("theme", "light");
       }, theme);
       const shapes: string[] = [];
       for (const path of ["/en/app/leads", "/en/app/tasks", "/en/app/import"]) {
         await page.goto(path);
         await expect(page.locator('[data-slot="filter"][aria-current]').first()).toBeVisible();
         shapes.push(await shape());
       }
       expect(new Set(shapes).size, `${theme}: ${JSON.stringify(shapes)}`).toBe(1);
       // A page whose only action does not apply leaves the bar empty, so the same bar without children is measured.
       await page.goto("/en/app/leads");
       const empty = await page.locator('[data-slot="page-actions"]').first().evaluate((el) => {
         const bare = el.cloneNode(false) as Element;
         el.after(bare);
         return getComputedStyle(bare).display;
       });
       expect(empty, `${theme}: an empty command bar`).toBe("none");
     }
   });

   ```

   The resulting file's Git blob is ba90c052b7b059a55e7f8bad0455eb58872757b2.

7. Check whether `apps/web/messages/ar.json` contains `"field": {`; if so record Already Applied when its Git blob is 54b442a5e5bb5429400fb5511dec8e2e482e2f69, and otherwise stop and report. Otherwise make exactly these 8 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "financeRequest": "طلب موافقة مالية",
   ```
   insert
   ```text
       "financeAgain": "إعادة الطلب بالسعر الجديد",
       "priceMoved": "كان السعر {from} عند طلب الموافقة المالية وأصبح {to} الآن، لذلك يجب إرسال الطلب من جديد.",
   ```

   b) replace the line
   ```text
           "balance": "الرصيد"
   ```
   with
   ```text
           "balance": "الرصيد",
           "supplier": "المورد"
   ```

   c) replace the line
   ```text
           "no_invoice": "لا توجد فاتورة بعد"
   ```
   with
   ```text
           "no_invoice": "لا توجد فاتورة بعد",
           "not_confirmed": "لم يُؤكَّد بعد",
           "no_confirmation": "لا يوجد رقم تأكيد بعد"
   ```

   d) immediately after the line
   ```text
       "body": "تعذر تحميل هذه الصفحة. بياناتك لم تتغير؛ حاول مرة أخرى.",
   ```
   insert
   ```text
       "reference": "رقم الخطأ: {code}",
   ```

   e) replace the line
   ```text
       "profileHint": "يحتفظ المسؤول بهذه البيانات. اطلب منه تغيير أي شيء هنا.",
   ```
   with
   ```text
       "profileHint": "يحتفظ المسؤول باسمك وبريدك الإلكتروني وأدوارك، ورقم هاتفك تحدّثه بنفسك.",
   ```

   f) replace the lines
   ```text
       "email": "البريد الإلكتروني",
       "phone": "الهاتف",
   ```
   with
   ```text
       "email": "البريد الإلكتروني",
   ```

   g) immediately after the lines
   ```text
         "quotation_expiry": "عرض سعر يقترب انتهاؤه"
       },
   ```
   insert
   ```text
       "ownPhone": "هاتفي",
       "phoneHint": "من 6 إلى 15 رقمًا، ويمكن أن يبدأ بعلامة +. اتركه فارغًا إن لم يوجد.",
       "companyDetails": "بيانات الشركة",
       "companyDetailsHint": "اسم الشركة هنا وعلى المستندات التي تطبعها، وطرق التواصل معها. يُسجَّل كل تغيير.",
       "companyName": "اسم الشركة",
       "legalName": "الاسم القانوني",
       "legalNameHint": "كما في السجل التجاري، إن اختلف.",
       "companyPhone": "هاتف الشركة",
       "companyEmail": "بريد الشركة الإلكتروني",
   ```

   h) immediately after the line
   ```text
       "notOffered": "توقف عرضه",
   ```
   insert
   ```text
       "notSet": "غير محدد",
       "fieldChange": "{field}: <value>{from}</value> ← <value>{to}</value>",
       "field": {
         "name": "الاسم",
         "legal_name": "الاسم القانوني",
         "primary_phone": "الهاتف",
         "primary_email": "البريد الإلكتروني",
         "default_currency_code": "العملة الأساسية",
         "address": "العنوان",
         "retention_days": "أيام الاحتفاظ"
       },
   ```

   The resulting file's Git blob is 54b442a5e5bb5429400fb5511dec8e2e482e2f69.

8. Check whether `apps/web/messages/en.json` contains `"financeAgain": "Ask again at the new price",`; if so record Already Applied when its Git blob is ecf27418b31514d265c90280cbbea508880a3641, and otherwise stop and report. Otherwise make exactly these 8 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "financeRequest": "Request finance approval",
   ```
   insert
   ```text
       "financeAgain": "Ask again at the new price",
       "priceMoved": "Finance was asked to approve {from}. The price is now {to}, so the request must be sent again.",
   ```

   b) replace the line
   ```text
           "balance": "Balance"
   ```
   with
   ```text
           "balance": "Balance",
           "supplier": "Supplier"
   ```

   c) replace the line
   ```text
           "no_invoice": "No invoice yet"
   ```
   with
   ```text
           "no_invoice": "No invoice yet",
           "not_confirmed": "Not confirmed yet",
           "no_confirmation": "No confirmation number yet"
   ```

   d) immediately after the line
   ```text
       "body": "This page could not be loaded. Your data is unchanged; try again.",
   ```
   insert
   ```text
       "reference": "Error reference: {code}",
   ```

   e) replace the line
   ```text
       "profileHint": "Your administrator keeps these details. Ask them to change anything here.",
   ```
   with
   ```text
       "profileHint": "Your administrator keeps your name, email and roles. You keep your phone number.",
   ```

   f) replace the lines
   ```text
       "email": "Email",
       "phone": "Phone",
   ```
   with
   ```text
       "email": "Email",
   ```

   g) immediately after the lines
   ```text
         "quotation_expiry": "A quotation is about to expire"
       },
   ```
   insert
   ```text
       "ownPhone": "My phone",
       "phoneHint": "6 to 15 digits; it may start with +. Leave it empty for none.",
       "companyDetails": "Company details",
       "companyDetailsHint": "The company's name here and on the documents you print, and how to reach it. Each change is logged.",
       "companyName": "Company name",
       "legalName": "Legal name",
       "legalNameHint": "As on the commercial register, if it differs.",
       "companyPhone": "Company phone",
       "companyEmail": "Company email",
   ```

   h) immediately after the line
   ```text
       "notOffered": "no longer offered",
   ```
   insert
   ```text
       "notSet": "not set",
       "fieldChange": "{field}: <value>{from}</value> → <value>{to}</value>",
       "field": {
         "name": "Name",
         "legal_name": "Legal name",
         "primary_phone": "Phone",
         "primary_email": "Email",
         "default_currency_code": "Main currency",
         "address": "Address",
         "retention_days": "Days kept"
       },
   ```

   The resulting file's Git blob is ecf27418b31514d265c90280cbbea508880a3641.

9. Check whether `apps/web/next.config.ts` contains `const development = process.env.NODE_ENV === "development";`; if so record Already Applied when its Git blob is f336cf2dcb174db7673db3028698d4904359a0c6, and otherwise stop and report. Otherwise make exactly these 2 edits (the response headers), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   import createNextIntlPlugin from "next-intl/plugin";

   ```
   insert
   ```text
   const development = process.env.NODE_ENV === "development";

   // The app talks only to its own server; the browser reaches Supabase for one thing, a company's logo by its signed
   // address. Static on purpose: a nonce would switch partial prerendering off (Next's Content Security Policy guide), so
   // inline scripts and styles stay allowed and every other origin is refused. 'wasm-unsafe-eval' is for the passport
   // reader, which runs in the browser from the app's own files; data: is for the two-step sign-in picture.
   const contentSecurityPolicy = [
     "default-src 'self'",
     `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${development ? " 'unsafe-eval'" : ""}`,
     "style-src 'self' 'unsafe-inline'",
     `img-src 'self' data: blob:${process.env.SUPABASE_URL ? ` ${new URL(process.env.SUPABASE_URL).origin}` : ""}`,
     `connect-src 'self'${development ? " ws:" : ""}`,
     "object-src 'none'",
     "base-uri 'self'",
     "form-action 'self'",
     "frame-ancestors 'none'",
   ].join("; ");

   ```

   b) immediately after the line
   ```text
   const nextConfig: NextConfig = {
   ```
   insert
   ```text
     headers: async () => [
       {
         source: "/(.*)",
         headers: [
           { key: "Content-Security-Policy", value: contentSecurityPolicy },
           { key: "X-Content-Type-Options", value: "nosniff" },
           { key: "Referrer-Policy", value: "same-origin" },
           { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
           { key: "Strict-Transport-Security", value: "max-age=63072000" },
         ],
       },
     ],
   ```

   The resulting file's Git blob is f336cf2dcb174db7673db3028698d4904359a0c6.

10. Check whether `apps/web/package-lock.json` contains `"next": "16.5.3",`; if so record Already Applied when its Git blob is be06d9b14aa34bc46b4c98455b7cb7665fad63e5, and otherwise stop and report. Otherwise make exactly these 25 edits (the locked package versions), each matched once, and change nothing else:

   a) replace the line
   ```text
           "next": "16.4.6",
   ```
   with
   ```text
           "next": "16.5.3",
   ```

   b) replace the line
   ```text
           "eslint-config-next": "16.4.6",
   ```
   with
   ```text
           "eslint-config-next": "16.5.3",
   ```

   c) replace the lines
   ```text
         "version": "1.1.0",
         "resolved": "https://registry.npmjs.org/@isaacs/nonrecursive-glob-match/-/nonrecursive-glob-match-1.1.0.tgz",
         "integrity": "sha512-GPm/Dbvk5RLmhRnxXIa7nTpK0xtl4E0wj0MslsuNiJ1FIROU+2+9lgUC/dgF7Ey4QCWhfEsgxilMRMCdHPfDfw==",
   ```
   with
   ```text
         "version": "1.1.10",
         "resolved": "https://registry.npmjs.org/@isaacs/nonrecursive-glob-match/-/nonrecursive-glob-match-1.1.10.tgz",
         "integrity": "sha512-pQMvZGBgtTvvolXXMI9LP5wlvBWgSXYV9tsjn46E7oh6+LSm+xKCLwBEGblk6XUlyjcbKd1m4khoIwaiMCXs+w==",
   ```

   d) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/env/-/env-16.4.6.tgz",
         "integrity": "sha512-SunBjJ6t+oBtecS3dTjdVuMhUogP5wD/vrGL5EVuQYM1iS4O5ilL51HkiJ3sPjMzRHiCChvr4dbaSJbR7F3lxA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/env/-/env-16.5.3.tgz",
         "integrity": "sha512-nbG6LWUHzmaOmclRdHMWDlSUXqnCcYGlnDjSWCWt5YeuKNsRec3GQaBuG6mdK1lDYPnGTm6eurl7qbI4rwadwA==",
   ```

   e) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/eslint-plugin-next/-/eslint-plugin-next-16.4.6.tgz",
         "integrity": "sha512-HdqERVOafOD8JaUSAkwf9aSu/1rsHlkN8C5GcXYBH3C/z1MxBhZFxB5rz/xqMMRiIj7r9tIv8OCLQ9JWUxCvWA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/eslint-plugin-next/-/eslint-plugin-next-16.5.3.tgz",
         "integrity": "sha512-n4h3UnNTOGCuab2o9msLmXKU/mWU8dkUeNzsVdq0tgRBgY3vvhR1W01vE3TfUkqvZdDnLQPd9WW4WjVgGRiqpw==",
   ```

   f) replace the lines
   ```text
       "node_modules/@next/swc-darwin-arm64": {
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-darwin-arm64/-/swc-darwin-arm64-16.4.6.tgz",
         "integrity": "sha512-kJ4VVZkley17xKaJx72QN2IBqjrj7zenCQZaUF0l9ShS/1Mt2kW4+Z5KGG6vgr3L/J562xTOizVyM1iA/u5nlg==",
   ```
   with
   ```text
       "node_modules/@next/safe-image-optimization": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization/-/safe-image-optimization-0.0.5.tgz",
         "integrity": "sha512-KlYlGEYo8Jc80n00QN9d2UALO5V92sk8/b7iR1/AFgVEtmU+gXK5OWCSBIt+a3+jUPe4clOXEi8LaQuXVKEbLw==",
         "license": "MIT",
         "engines": {
           "node": ">= 20.9.0"
         },
         "optionalDependencies": {
           "@next/safe-image-optimization-darwin-arm64": "0.0.5",
           "@next/safe-image-optimization-darwin-x64": "0.0.5",
           "@next/safe-image-optimization-freebsd-wasm": "0.0.5",
           "@next/safe-image-optimization-linux-arm64-gnu": "0.0.5",
           "@next/safe-image-optimization-linux-arm64-musl": "0.0.5",
           "@next/safe-image-optimization-linux-riscv64-gnu": "0.0.5",
           "@next/safe-image-optimization-linux-x64-gnu": "0.0.5",
           "@next/safe-image-optimization-linux-x64-musl": "0.0.5",
           "@next/safe-image-optimization-webcontainers-wasm": "0.0.5",
           "@next/safe-image-optimization-win32-arm64-msvc": "0.0.5",
           "@next/safe-image-optimization-win32-x64-msvc": "0.0.5"
         },
         "peerDependencies": {
           "@next/safe-image-optimization-wasm32": "0.0.5"
         },
         "peerDependenciesMeta": {
           "@next/safe-image-optimization-wasm32": {
             "optional": true
           }
         }
       },
       "node_modules/@next/safe-image-optimization-darwin-arm64": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-darwin-arm64/-/safe-image-optimization-darwin-arm64-0.0.5.tgz",
         "integrity": "sha512-eLmNqQUXb15/Rxdax/VJAgumutFqlSs5pcWYFYv/34UXaI9uTaguhBcPCkSlJWzrpmtLhDWR/iF86efmmcglJA==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ]
       },
       "node_modules/@next/safe-image-optimization-darwin-x64": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-darwin-x64/-/safe-image-optimization-darwin-x64-0.0.5.tgz",
         "integrity": "sha512-SpqHyvCK+jtk3M+59OVW03TMhBzTiCIUBsXyRljwywbY55TaihFHeh0LbIxEx4jICQ/bSP/WtaD4CzBjYqU8Jg==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ]
       },
       "node_modules/@next/safe-image-optimization-freebsd-wasm": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-freebsd-wasm/-/safe-image-optimization-freebsd-wasm-0.0.5.tgz",
         "integrity": "sha512-S/xpJgpT896h4810OAeeuktMUvpYZkufyZNmtJt1IqJ//0a/nRrDjS8gN2UZZqkdiZ26mGYQCxBj8TpObcDzHg==",
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ]
       },
       "node_modules/@next/safe-image-optimization-linux-arm64-gnu": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-linux-arm64-gnu/-/safe-image-optimization-linux-arm64-gnu-0.0.5.tgz",
         "integrity": "sha512-pZYheG6IhQq12VBIdLtUAtbq1yPNzNQEYfqZJXqtQ1+P19rejv44Wxrtfe3JaAciOo+UTXeM+rS9FICrwWJ7/w==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@next/safe-image-optimization-linux-arm64-musl": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-linux-arm64-musl/-/safe-image-optimization-linux-arm64-musl-0.0.5.tgz",
         "integrity": "sha512-g2lSdTmpnU2ULugbJtNhzhV669YSpPY6byzu7YV/7qV03jbqagfH8P4YimUAsh19WXNqggSYbdR1UlQ//z1n1Q==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@next/safe-image-optimization-linux-riscv64-gnu": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-linux-riscv64-gnu/-/safe-image-optimization-linux-riscv64-gnu-0.0.5.tgz",
         "integrity": "sha512-N1R6Dznkh17P0YMNCBQ51L92wEsiDP9aN8XyscAl0oCV7wUopTKLK48FY7WQRNh24jwmOOUDW7IN+QL5ULN8TA==",
         "cpu": [
           "riscv64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@next/safe-image-optimization-linux-x64-gnu": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-linux-x64-gnu/-/safe-image-optimization-linux-x64-gnu-0.0.5.tgz",
         "integrity": "sha512-rxBGESBTQdfisRmo+FgeQCVlPW5MQNLG3A6SSRsXNvQKO7K94jeVcauKNC/q1XVLbLxESBIyCEl8Gn766IqZiw==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@next/safe-image-optimization-linux-x64-musl": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-linux-x64-musl/-/safe-image-optimization-linux-x64-musl-0.0.5.tgz",
         "integrity": "sha512-KEi4amkdIZWcjhs8p1oadtcyYMJFczwgmv3yuwoCFevOf1X2Xz0nkM1zu6HFnwOUQMqnzpMaDccxBkGovbPqtg==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@next/safe-image-optimization-webcontainers-wasm": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-webcontainers-wasm/-/safe-image-optimization-webcontainers-wasm-0.0.5.tgz",
         "integrity": "sha512-IhmSJ+5fTIVQW8bWqtviIQo43RZuiVmoJaCOB86Bi2tRrov1GdrFOvA9dboUJXy4sgCy38wxt2Ea0aLWLhG1+w==",
         "cpu": [
           "wasm32"
         ],
         "license": "MIT",
         "optional": true
       },
       "node_modules/@next/safe-image-optimization-win32-arm64-msvc": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-win32-arm64-msvc/-/safe-image-optimization-win32-arm64-msvc-0.0.5.tgz",
         "integrity": "sha512-P1NN2LzIXhZ79/F5VP+BURACSoqF7UnGT9Xm8fGFg4SHFRjxA3kT0czdEPkSkYOnNtpcUc5G4gkONBV9nTT4kQ==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ]
       },
       "node_modules/@next/safe-image-optimization-win32-x64-msvc": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@next/safe-image-optimization-win32-x64-msvc/-/safe-image-optimization-win32-x64-msvc-0.0.5.tgz",
         "integrity": "sha512-TgGf3u/dnGZnnHd+BPBnZC80Uj7qt5ZGVF8sH2yc5+qTPZZERnqAhLW2/r6KTCdf/E0dIJWmka7KYOtyF5zqjw==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ]
       },
       "node_modules/@next/swc-darwin-arm64": {
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-darwin-arm64/-/swc-darwin-arm64-16.5.3.tgz",
         "integrity": "sha512-xo53+fVGnnL/jeFeLj0UvT9b1DV7g7MMok5prtyeyfZTITRXwEJCTZbD1i1GMB/imHrhgdRHoPyo7fZKxmIb4w==",
   ```

   g) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-darwin-x64/-/swc-darwin-x64-16.4.6.tgz",
         "integrity": "sha512-eIPGZIqC+8JKaeZmvnCANJQF4xWkkHqSnAAajtFxgwDMAOnCgxNvP52SeWZ41PyVwoe+Le/NQuZSaQ8j7YshSA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-darwin-x64/-/swc-darwin-x64-16.5.3.tgz",
         "integrity": "sha512-UvvF2wy1pJ/wWflVN5JyfGv2LZjJis9DkubPA3sEtEs6VQ6iYYycmCo4E90BluPY18QVm6cBgRShrpMAKpzzkA==",
   ```

   h) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-gnu/-/swc-linux-arm64-gnu-16.4.6.tgz",
         "integrity": "sha512-9nI6O8vvczH2D9ZNdMGqb/3NuT15T9ksOZnAmx9/gjF2cOi74+xxyf1Hk96uIMfm14c9y6wHeBq6SH8g6udvcA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-gnu/-/swc-linux-arm64-gnu-16.5.3.tgz",
         "integrity": "sha512-WkT2WuWhFtTstXYxzg+v3tHkZb/+9ju4+ymnkUfcVGEFq7/gMFHTkgytLeirT8H9F3sHPvruCqIvrjfDoK2zTg==",
   ```

   i) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-musl/-/swc-linux-arm64-musl-16.4.6.tgz",
         "integrity": "sha512-7/qPhTxDp2ScluOJOhLuhWmlA17o1yZ0SIgpISBCpBxXgtnK4+KGywBpFkfLPiU1rnSM1faFGzYkH6i7JdTrqA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-arm64-musl/-/swc-linux-arm64-musl-16.5.3.tgz",
         "integrity": "sha512-SE6N1V+VNpyubI5A0ubBsFs2KLqyUoGLWdR79Wbm5K1xyzOO/37LbYREyQ+8DZtkZajTqDd0trj/9WMV7NNb7g==",
   ```

   j) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-gnu/-/swc-linux-x64-gnu-16.4.6.tgz",
         "integrity": "sha512-oOpbNa8XOW1qCGd9VvzC4fbkkRxEls7/WI6tz+YHC0xRA7KpV1U7DrAnCPjzVyOk/karzWEepCOcTIDmwK8FwQ==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-gnu/-/swc-linux-x64-gnu-16.5.3.tgz",
         "integrity": "sha512-a4NaZ57dpkNJdm82l+tzHht5LzPuM5zlHQ1dQfBAP2WMNSREJc9DGI34QHCHuKb6i5CrrvtG0nyaeTTdZoMLMA==",
   ```

   k) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-musl/-/swc-linux-x64-musl-16.4.6.tgz",
         "integrity": "sha512-aM8CZ+OR2EwXaAYw7KGkW2GDmNDsLBIRe1MMRZCJPTdw/xhTD0IMUVO4sf3KqrzuRouGzwwLZn34+gFeVXiUQA==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-linux-x64-musl/-/swc-linux-x64-musl-16.5.3.tgz",
         "integrity": "sha512-fTRp3ylpYTflgPS0mK5JI0zQVpux2wO8plcuXA/NUb1QsvfGejG4uQREWtiGLwYePQy12UL/QbtUEUXPEbCC1Q==",
   ```

   l) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-win32-arm64-msvc/-/swc-win32-arm64-msvc-16.4.6.tgz",
         "integrity": "sha512-U0p7/tEtqvHX2crhd841CDwKtp5CFkKXVjOhmfccR3Pvp64sj8KBwRqsvltqLOwVBbj0NtkxwXSDpEHYGbxeXQ==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-win32-arm64-msvc/-/swc-win32-arm64-msvc-16.5.3.tgz",
         "integrity": "sha512-zcyCKbHd5ICLWYVSxZlbexmkMsnMk0p+1n7/ZU2YiVOQ1A/hYBuxcJJxNBzb+DyTn09hxSpFiO7psgbBT0dxNg==",
   ```

   m) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/@next/swc-win32-x64-msvc/-/swc-win32-x64-msvc-16.4.6.tgz",
         "integrity": "sha512-3ZG15/5WIdlTQsIEvc9sPTTSL5XFrlLklIKmfF4fwsDnoAhu6NcBDXsk3mbGxNyo6aVLEGex+fHCv2MahY7a9g==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/@next/swc-win32-x64-msvc/-/swc-win32-x64-msvc-16.5.3.tgz",
         "integrity": "sha512-TwnpMTU8jLdN/bPCQpCebVV/8piHpVtp8hbKWoowMWNJnclFgWAgO9kfdqiFTes8E7CofNZSgOL6rgHh8NodUA==",
   ```

   n) replace the lines
   ```text
         "version": "0.5.23",
         "resolved": "https://registry.npmjs.org/@swc/helpers/-/helpers-0.5.23.tgz",
         "integrity": "sha512-5lSsMOTXURePglDfvuAQUqkGek9Hg2kksOYay2m0+XR++b2NWYL/4sWyuvVBIs8oKnJaxkdi9whaL/sqN13afw==",
         "license": "Apache-2.0",
         "dependencies": {
           "tslib": "^2.8.0"
         }
   ```
   with
   ```text
         "version": "0.5.24",
         "resolved": "https://registry.npmjs.org/@swc/helpers/-/helpers-0.5.24.tgz",
         "integrity": "sha512-6tcXo4kA8HgGO7AVmawB57RYi/piBPYVHVcO6dXjX+SZw8GoHmi262sp4v2Ha2kNP9Cx84qei27yT+fjS1lxgg==",
         "license": "Apache-2.0"
   ```

   o) replace the lines
   ```text
       "node_modules/@ts-morph/common/node_modules/brace-expansion": {
         "version": "5.1.0",
         "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.0.tgz",
         "integrity": "sha512-aa11Dv491GKnYqxaul3aRJ0szew7yMJMfZPnqD44NjGrZXoj62l41OEDDpdpC4eE2P88vBFfLuSyRhpG91NUvg==",
   ```
   with
   ```text
       "node_modules/@ts-morph/common/node_modules/brace-expansion": {
         "version": "5.1.6",
         "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.6.tgz",
         "integrity": "sha512-5lEFQ+l0ycwynRkc7f9Cny32Pe2tmBvE2G7qtlXR+bFo270j9N0v5pUDuJQDzbzFPwVjEEijs70FMeAnv4bsSw==",
   ```

   p) replace the lines
   ```text
         "version": "11.0.9",
         "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.9.tgz",
         "integrity": "sha512-KCFkfyjqerNlSstjlhIGNXIKZGA/6O4V4RlhZ+Dsr621SPPw0mzlypE9D9ZOoPiVefHID+j7/XuMMlqfD/F60Q==",
         "license": "BlueOak-1.0.0",
         "dependencies": {
           "@isaacs/nonrecursive-glob-match": "^1.1.0",
           "brace-expansion": "^5.0.12"
   ```
   with
   ```text
         "version": "11.0.22",
         "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.22.tgz",
         "integrity": "sha512-1/hfIjxy9W/DwrhEJSixQiEok82IMlLFK8Wsov3AkQrDz4nYD2jkRhSApxw0enJAodDGUf6Z14aS0IFj5f9SxA==",
         "license": "BlueOak-1.0.0",
         "dependencies": {
           "@isaacs/nonrecursive-glob-match": "^1.1.10",
           "brace-expansion": "^5.1.6"
   ```

   q) replace the lines
   ```text
         "version": "5.1.0",
         "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.0.tgz",
         "integrity": "sha512-aa11Dv491GKnYqxaul3aRJ0szew7yMJMfZPnqD44NjGrZXoj62l41OEDDpdpC4eE2P88vBFfLuSyRhpG91NUvg==",
   ```
   with
   ```text
         "version": "5.1.6",
         "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.6.tgz",
         "integrity": "sha512-5lEFQ+l0ycwynRkc7f9Cny32Pe2tmBvE2G7qtlXR+bFo270j9N0v5pUDuJQDzbzFPwVjEEijs70FMeAnv4bsSw==",
   ```

   r) replace the lines
   ```text
         "version": "11.0.9",
         "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.9.tgz",
         "integrity": "sha512-KCFkfyjqerNlSstjlhIGNXIKZGA/6O4V4RlhZ+Dsr621SPPw0mzlypE9D9ZOoPiVefHID+j7/XuMMlqfD/F60Q==",
   ```
   with
   ```text
         "version": "11.0.22",
         "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.22.tgz",
         "integrity": "sha512-1/hfIjxy9W/DwrhEJSixQiEok82IMlLFK8Wsov3AkQrDz4nYD2jkRhSApxw0enJAodDGUf6Z14aS0IFj5f9SxA==",
   ```

   s) replace the lines
   ```text
           "@isaacs/nonrecursive-glob-match": "^1.1.0",
           "brace-expansion": "^5.0.12"
   ```
   with
   ```text
           "@isaacs/nonrecursive-glob-match": "^1.1.10",
           "brace-expansion": "^5.1.6"
   ```

   t) replace the lines
   ```text
         "version": "7.1.0",
         "resolved": "https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.0.tgz",
         "integrity": "sha512-/PHUIV1x/hZLpJN8KmyV2aYkT8pll4RjQ59TmhwkL/9B4HdOtlBQ2pos6iB2cfVRzpGHk3HXlRa8sdVYrPjIYw==",
   ```
   with
   ```text
         "version": "7.1.2",
         "resolved": "https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz",
         "integrity": "sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg==",
   ```

   u) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/eslint-config-next/-/eslint-config-next-16.4.6.tgz",
         "integrity": "sha512-IBGGrVf9E6pL0NGL0hmeicVGeSyv1VEzIWq6IecDqkw+YFByhEtDJS9u1r6s6a1VxK6rssh69KyNFQUgfaacqw==",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/eslint-config-next/-/eslint-config-next-16.5.3.tgz",
         "integrity": "sha512-MItL1xNBNFF9dakKh/m9JVb6vq767G7nN3YgpWSZ2zohvj6ihlXSrz94r0GUMBGuohEgyM1MxxUgDLNHM96ySA==",
   ```

   v) replace the line
   ```text
           "@next/eslint-plugin-next": "16.4.6",
   ```
   with
   ```text
           "@next/eslint-plugin-next": "16.5.3",
   ```

   w) replace the line
   ```text
           "typescript": ">=3.3.1"
   ```
   with
   ```text
           "typescript": ">=4.8.4 <6.1.0"
   ```

   x) replace the lines
   ```text
         "version": "16.4.6",
         "resolved": "https://registry.npmjs.org/next/-/next-16.4.6.tgz",
         "integrity": "sha512-QZJiYhaZLJMo2KpkQGQIwvmd79WVsAWeYIU554a8d7zArS3si/IRy3lBNV/rtYhE70oLwdLYhPAXLPx8HwcwtA==",
         "license": "MIT",
         "dependencies": {
           "@next/env": "16.4.6",
           "@swc/helpers": "0.5.23",
   ```
   with
   ```text
         "version": "16.5.3",
         "resolved": "https://registry.npmjs.org/next/-/next-16.5.3.tgz",
         "integrity": "sha512-B70cRnJcU6bYtTNOp3dA2kQypTQ1hLvqUvKqK/nsuRDXOj6dMpsC3KLk2AFCE3ZAM22/9ZRRbnOkuonQN4k1tA==",
         "license": "MIT",
         "dependencies": {
           "@next/env": "16.5.3",
           "@next/safe-image-optimization": "0.0.5",
           "@swc/helpers": "0.5.24",
   ```

   y) replace the lines
   ```text
           "@next/swc-darwin-arm64": "16.4.6",
           "@next/swc-darwin-x64": "16.4.6",
           "@next/swc-linux-arm64-gnu": "16.4.6",
           "@next/swc-linux-arm64-musl": "16.4.6",
           "@next/swc-linux-x64-gnu": "16.4.6",
           "@next/swc-linux-x64-musl": "16.4.6",
           "@next/swc-win32-arm64-msvc": "16.4.6",
           "@next/swc-win32-x64-msvc": "16.4.6",
           "sharp": "^0.35.5"
   ```
   with
   ```text
           "@next/swc-darwin-arm64": "16.5.3",
           "@next/swc-darwin-x64": "16.5.3",
           "@next/swc-linux-arm64-gnu": "16.5.3",
           "@next/swc-linux-arm64-musl": "16.5.3",
           "@next/swc-linux-x64-gnu": "16.5.3",
           "@next/swc-linux-x64-musl": "16.5.3",
           "@next/swc-win32-arm64-msvc": "16.5.3",
           "@next/swc-win32-x64-msvc": "16.5.3",
           "sharp": "^0.35.6"
   ```

   The resulting file's Git blob is be06d9b14aa34bc46b4c98455b7cb7665fad63e5.

11. Check whether `apps/web/package.json` contains `"next": "16.5.3",`; if so record Already Applied when its Git blob is 0095ba5378b9b359edf4dc5cbb48da672520d9c7, and otherwise stop and report. Otherwise make exactly these 2 edits (the package versions), each matched once, and change nothing else:

   a) replace the line
   ```text
       "next": "16.4.6",
   ```
   with
   ```text
       "next": "16.5.3",
   ```

   b) replace the line
   ```text
       "eslint-config-next": "16.4.6",
   ```
   with
   ```text
       "eslint-config-next": "16.5.3",
   ```

   The resulting file's Git blob is 0095ba5378b9b359edf4dc5cbb48da672520d9c7.

12. Check whether `apps/web/src/app/[locale]/app/admin/activity/page.tsx` contains `const [{ rows, records, changes, older }, staff, events, crm, settings, permissions, format] = await Promise.all([`; if so record Already Applied when its Git blob is 8e8b2ec689b7a07eaebf59fb54cfb876a4288dcd, and otherwise stop and report. Otherwise make exactly these 2 edits (the activity log screen), each matched once, and change nothing else:

   a) replace the line
   ```text
     const [{ rows, records, older }, staff, events, crm, settings, permissions, format] = await Promise.all([
   ```
   with
   ```text
     const [{ rows, records, changes, older }, staff, events, crm, settings, permissions, format] = await Promise.all([
   ```

   b) immediately after the line
   ```text
                   {from && to ? <span>{crm("transition", { from, to })}</span> : to || from ? <bdi>{to ?? from}</bdi> : null}
   ```
   insert
   ```text
                   {changes.get(row.seq)?.map(({ field, from, to }) => (
                     <span key={field} data-testid="activity-field" className="min-w-0 break-words">
                       {t.rich("fieldChange", {
                         field: t(`field.${field}`),
                         from: from ?? t("notSet"),
                         to: to ?? t("notSet"),
                         value: (text) => <bdi>{text}</bdi>,
                       })}
                     </span>
                   ))}
   ```

   The resulting file's Git blob is 8e8b2ec689b7a07eaebf59fb54cfb876a4288dcd.

13. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `import { priceMoved, priceSeen } from "@/lib/crm-forms";`; if so record Already Applied when its Git blob is 6ca597207df89fcc9282f065f9c3e5e24fc4b9f8, and otherwise stop and report. Otherwise make exactly these 4 edits (the booking screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { priceSeen } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { priceMoved, priceSeen } from "@/lib/crm-forms";
   ```

   b) immediately after the line
   ```text
                         const pendingApproval = item.approvals.find((a) => a.approval_status_code === "pending");
   ```
   insert
   ```text
                         const moved = !!pendingApproval && priceMoved(item, pendingApproval);
   ```

   c) replace the lines
   ```text
                                 {options.mayRequestFinance && itemOpen && !pendingApproval && item.finance_approval_status_code !== "approved" ? (
                                   <FinanceRequestForm key={`finance-${since}`} bookingId={booking.id} itemId={item.id} />
   ```
   with
   ```text
                                 {moved ? (
                                   <p data-testid="price-moved" data-print="hide" className="text-sm font-medium">
                                     {b("priceMoved", { from: money(format, pendingApproval.requested_selling_amount, pendingApproval.requested_currency_code) ?? "", to: money(format, item.selling_amount, item.currency_code) ?? "" })}
                                   </p>
                                 ) : null}
                                 {options.mayRequestFinance && itemOpen && (moved || (!pendingApproval && item.finance_approval_status_code !== "approved")) ? (
                                   <FinanceRequestForm key={`finance-${since}`} bookingId={booking.id} itemId={item.id} again={moved} />
   ```

   d) immediately after the line
   ```text
                                     seen={priceSeen(item)}
   ```
   insert
   ```text
                                     moved={moved}
   ```

   The resulting file's Git blob is 6ca597207df89fcc9282f065f9c3e5e24fc4b9f8.

14. Check whether `apps/web/src/app/[locale]/app/error.tsx` contains `export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {`; if so record Already Applied when its Git blob is b4f95bfd1c5ad169adce4222fdea47459a0efb4f, and otherwise stop and report. Otherwise make exactly these 2 edits (the error page inside the application), each matched once, and change nothing else:

   a) replace the lines
   ```text
   /** A failed read shows a plain retry; the error itself stays in the server log, never on the page. */
   export default function AppError({ retry }: { error: unknown; retry: () => void }) {
   ```
   with
   ```text
   /**
    * A failed read shows a plain retry; the error itself stays in the server log, never on the page. A server error carries
    * a reference that finds its line there; an error in the browser has none.
    */
   export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
   ```

   b) immediately after the line
   ```text
         <p className="text-muted-foreground">{t("body")}</p>
   ```
   insert
   ```text
         {error.digest && <p className="text-sm text-muted-foreground">{t("reference", { code: error.digest })}</p>}
   ```

   The resulting file's Git blob is b4f95bfd1c5ad169adce4222fdea47459a0efb4f.

15. Check whether `apps/web/src/app/[locale]/app/export/[list]/route.ts` contains `// One side of an entry: its state, then each changed field by name.`; if so record Already Applied when its Git blob is ee642966e16571171e39d4a34ddfefdda6e9ad3d, and otherwise stop and report. Otherwise make exactly these 2 edits (the list exports), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     const rows = found.rows.map((r) => ({ ...r, change: changeOf(r, { crm, log, settings }), name: found.records.get(r.entity_id ?? "")?.name }));
   ```
   insert
   ```text
     // One side of an entry: its state, then each changed field by name.
     const side = (r: (typeof rows)[number], end: "from" | "to") =>
       [r.change[end], ...(found.changes.get(r.seq) ?? []).map((c) => `${log(`field.${c.field}`)}: ${c[end] ?? log("notSet")}`)].filter(Boolean).join("; ") || null;
   ```

   b) replace the lines
   ```text
       from: (r) => r.change.from,
       to: (r) => r.change.to,
   ```
   with
   ```text
       from: (r) => side(r, "from"),
       to: (r) => side(r, "to"),
   ```

   The resulting file's Git blob is ee642966e16571171e39d4a34ddfefdda6e9ad3d.

16. Check whether `apps/web/src/app/[locale]/app/import/page.tsx` contains `<nav aria-label={t("kind")} data-slot="filters" className="flex flex-wrap gap-2">`; if so record Already Applied when its Git blob is 14bf2eebecceacdcd1885fcbfb50e1b40f5b312c, and otherwise stop and report. Otherwise make exactly these 2 edits (the import screen), each matched once, and change nothing else:

   a) replace the line
   ```text
           <nav aria-label={t("kind")} className="flex flex-wrap gap-2">
   ```
   with
   ```text
           <nav aria-label={t("kind")} data-slot="filters" className="flex flex-wrap gap-2">
   ```

   b) replace the line
   ```text
                 <Link href={`/app/import?type=${e}`} aria-current={e === entity ? "page" : undefined}>
   ```
   with
   ```text
                 <Link data-slot="filter" href={`/app/import?type=${e}`} aria-current={e === entity ? "page" : undefined}>
   ```

   The resulting file's Git blob is 14bf2eebecceacdcd1885fcbfb50e1b40f5b312c.

17. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `async function CompanyIdentity() {`; if so record Already Applied when its Git blob is 4626baa9afcf254164cf902d8bd9c7f7a683df4d, and otherwise stop and report. Otherwise make exactly these 7 edits (the settings screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Bell, Building2, Gauge, KeyRound, Languages, ListChecks, LogOut, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```
   with
   ```text
   import { Bell, Building2, Contact, Gauge, KeyRound, Languages, ListChecks, LogOut, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { CompanyForm, MinimumMarkupForm, PriceCapForm, PriceCapList, RemindersForm } from "@/components/crm/settings-forms";
   ```
   with
   ```text
   import { CompanyDetailsForm, CompanyForm, MinimumMarkupForm, OwnPhoneForm, PriceCapForm, PriceCapList, RemindersForm } from "@/components/crm/settings-forms";
   ```

   c) replace the line
   ```text
   import { getCompanySettings, getMyAccess, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   ```
   with
   ```text
   import { getCompanyDetails, getCompanySettings, getMyAccess, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   ```

   d) replace the lines
   ```text
             <dd>{session?.user.email ? <Ltr>{session.user.email}</Ltr> : empty}</dd>
             <dt className="text-muted-foreground">{t("phone")}</dt>
             <dd>{staff?.phone ? <Ltr>{staff.phone}</Ltr> : empty}</dd>
   ```
   with
   ```text
             <dd>{session?.user.email ? <Ltr>{session.user.email}</Ltr> : empty}</dd>
   ```

   e) immediately after the lines
   ```text
             </dd>
           </dl>
   ```
   insert
   ```text
           <div className="mt-4 border-t pt-4">
             <OwnPhoneForm phone={staff?.phone ?? ""} />
           </div>
   ```

   f) immediately after the lines
   ```text
           <RemindersForm choices={choices} />
         </Section>

   ```
   insert
   ```text
         {keys.has("MANAGE_TENANT_SETTINGS") ? (
           <Section id="company-details" icon={Contact} title={t("companyDetails")} description={t("companyDetailsHint")}>
             <CompanyIdentity />
           </Section>
         ) : null}

   ```

   g) immediately after the lines
   ```text
     return <CompanyForm values={{ expiryDays, paymentDays, quotationDays, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
   }

   ```
   insert
   ```text
   async function CompanyIdentity() {
     const { name, legalName, phone, email } = await getCompanyDetails();
     return <CompanyDetailsForm values={{ companyName: name, legalName, companyPhone: phone, companyEmail: email }} />;
   }

   ```

   The resulting file's Git blob is 4626baa9afcf254164cf902d8bd9c7f7a683df4d.

18. Check whether `apps/web/src/app/[locale]/app/tasks/page.tsx` contains `import { FilterLinks } from "@/components/crm/filter-links";`; if so record Already Applied when its Git blob is cc22c1147120a5985f8208719ea18d94a551e9ea, and otherwise stop and report. Otherwise make exactly these 3 edits (the tasks screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty } from "@/components/crm/display";
   ```
   insert
   ```text
   import { FilterLinks } from "@/components/crm/filter-links";
   ```

   b) replace the lines
   ```text
   import { BulkTasksForm, TaskForm } from "@/components/crm/write-forms";
   import { Link } from "@/i18n/navigation";
   ```
   with
   ```text
   import { BulkTasksForm, TaskForm } from "@/components/crm/write-forms";
   ```

   c) replace the lines
   ```text
         <nav aria-label={t("tasks.label")} className="flex flex-wrap gap-1 border-b">
           {TASK_VIEWS.map((v) => (
             <Link
               key={v}
               href={v === "mine" ? "/app/tasks" : `/app/tasks?view=${v}`}
               aria-current={v === view ? "page" : undefined}
               className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-mod aria-[current=page]:font-medium aria-[current=page]:text-foreground"
             >
               {t(`tasks.views.${v}`)}
             </Link>
           ))}
         </nav>
   ```
   with
   ```text
         <FilterLinks
           label={t("tasks.label")}
           pathname="/app/tasks"
           look="segmented"
           options={TASK_VIEWS.map((v) => ({ key: v, label: t(`tasks.views.${v}`), query: { view: v === "mine" ? undefined : v }, current: v === view }))}
         />
   ```

   The resulting file's Git blob is cc22c1147120a5985f8208719ea18d94a551e9ea.

19. Check whether `apps/web/src/app/[locale]/layout.tsx` contains `// No automatic fallback for any of these fonts: it is Arial, which would draw Arabic before the Arabic fonts can, and`; if so record Already Applied when its Git blob is d7a2db23ea641723f1408e2d9c8470f0df60777f, and otherwise stop and report. Otherwise make exactly these 3 edits (the font setup), each matched once, and change nothing else:

   a) replace the lines
   ```text
   // No automatic fallback for Inter: it is Arial, which has Arabic letters of its own and would draw them before Noto can.
   const inter = Inter({ subsets: ["latin"], variable: "--font-inter", fallback: [] });
   const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });
   ```
   with
   ```text
   // No automatic fallback for any of these fonts: it is Arial, which would draw Arabic before the Arabic fonts can, and
   // the one made for an Arabic font is so wide that it would stretch English text while the page loads.
   const inter = Inter({ subsets: ["latin"], variable: "--font-inter", adjustFontFallback: false });
   const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic", adjustFontFallback: false });
   ```

   b) replace the lines
   ```text
   const material = Roboto_Flex({ subsets: ["latin"], variable: "--font-material", preload: false, fallback: [] });
   const graphite = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-graphite", preload: false, fallback: [] });
   ```
   with
   ```text
   const material = Roboto_Flex({ subsets: ["latin"], variable: "--font-material", preload: false, adjustFontFallback: false });
   const graphite = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-graphite", preload: false, adjustFontFallback: false });
   ```

   c) immediately after the line
   ```text
     preload: false,
   ```
   insert
   ```text
     adjustFontFallback: false,
   ```

   The resulting file's Git blob is d7a2db23ea641723f1408e2d9c8470f0df60777f.

20. Check whether `apps/web/src/app/actions/crm.ts` contains `getFinanceWait,`; if so record Already Applied when its Git blob is 5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c, and otherwise stop and report. Otherwise make exactly these 3 edits (the record actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     getBookingItemFacts,
   ```
   insert
   ```text
     getFinanceWait,
   ```

   b) replace the line
   ```text
   /** Ask finance to approve a booked service (request_finance_approval, CREATE_BOOKING_ITEM); a resend finds it pending. */
   ```
   with
   ```text
   /** Ask finance to approve a booked service (request_finance_approval, CREATE_BOOKING_ITEM); a resend finds it waiting at this price. */
   ```

   c) replace the line
   ```text
       const refused = await settle(getBookingItemFacts(input.itemId), error, (item) => item.finance_approval_status_code === "pending", () => true);
   ```
   with
   ```text
       const refused = await settle(getFinanceWait(input.itemId), error, (item) => item.atThisPrice, () => true);
   ```

   The resulting file's Git blob is 5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c.

21. Check whether `apps/web/src/app/actions/settings.ts` contains `export async function saveOwnPhone(_prev: SavedState, formData: FormData): Promise<SavedState> {`; if so record Already Applied when its Git blob is bba843c7821391367c177a858350853e4da7550f, and otherwise stop and report. Otherwise make exactly these 2 edits (the settings actions), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { echo, parseCompanySettingsForm, parseMinimumMarkup, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { echo, parseCompanyDetailsForm, parseCompanySettingsForm, parseMinimumMarkup, parseOwnPhone, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   ```

   b) immediately after the lines
   ```text
     if (refused) return { error: writeError(refused), values: {} };
     refresh();
     return { saved: true };
   }

   ```
   insert
   ```text
   /** The caller's own phone (set_my_phone); their name and email stay with the administrator. */
   export async function saveOwnPhone(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["ownPhone"]);
     const parsed = parseOwnPhone(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { error } = await supabase.rpc("set_my_phone", { p_phone: parsed.value ?? "" });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   }

   /** The company's name, legal name, phone and email (update_company_details, which also logs the change). */
   export async function saveCompanyDetails(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["companyName", "legalName", "companyPhone", "companyEmail"]);
     const parsed = parseCompanyDetailsForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { name, legalName, phone, email } = parsed.value;
     const { error } = await supabase.rpc("update_company_details", {
       p_name: name,
       p_legal_name: legalName ?? "",
       p_primary_phone: phone ?? "",
       p_primary_email: email ?? "",
     });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   }

   ```

   The resulting file's Git blob is bba843c7821391367c177a858350853e4da7550f.

22. Check whether `apps/web/src/app/globals.css` contains `* Each theme's own layout of the same parts, after the platform it follows: where the current section is marked, how a`; if so record Already Applied when its Git blob is 39f02c34511112830058ed6f70e56f3502e1d871, and otherwise stop and report. Otherwise make exactly this one edit (the theme layouts), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         padding-block: var(--row-pad);
       }
     }

   ```
   insert
   ```text
     /*
      * Each theme's own layout of the same parts, after the platform it follows: where the current section is marked, how a
      * page is headed, how a list is divided, how filters, fields and the phone bar look. Same parts, actions and order in
      * all four; high contrast keeps the plain layout.
      */

     /* Windows: an accent bar marks the current item, actions sit in a command bar, filters are underlined tabs. */
     :root:not([data-theme]):not(.contrast) {
       & [data-slot="sidebar-menu-button"][data-active="true"] {
         position: relative;
         &::before {
           content: "";
           position: absolute;
           inset-block: 25%;
           inset-inline-start: 0;
           width: 3px;
           border-radius: 3px;
           background: var(--primary);
         }
       }
       & [data-slot="page-actions"] {
         flex-basis: 100%;
         padding: 0.25rem;
         border: 1px solid var(--border);
         border-radius: var(--radius);
         background: var(--surface);
         & [data-slot="button"][data-variant="outline"] {
           border-color: transparent;
           background: transparent;
           box-shadow: none;
           &:hover {
             background: var(--muted);
           }
         }
       }
       & [data-slot="filters"] {
         gap: 0.25rem;
         padding: 0;
         border-radius: 0;
         background: transparent;
       }
       & [data-slot="filter"] {
         border: 0;
         border-block-end: 2px solid transparent;
         border-radius: 0;
         background: transparent;
         box-shadow: none;
         &:hover {
           border-color: var(--border);
         }
         &[aria-current] {
           border-color: var(--primary);
           color: var(--foreground);
           font-weight: 600;
         }
       }
       & :is([data-slot="input"], [data-slot="textarea"], [data-slot="native-select"]) {
         border-block-end-color: var(--muted-foreground);
         &:focus-visible {
           border-block-end: 2px solid var(--primary);
         }
         &[aria-invalid="true"] {
           border-block-end-color: var(--destructive);
         }
       }
       & [data-slot="tab"]:is([aria-current], [data-current]) {
         position: relative;
         &::before {
           content: "";
           position: absolute;
           inset-block-start: 0;
           inset-inline: 0;
           width: 2rem;
           height: 3px;
           margin-inline: auto;
           border-radius: 0 0 3px 3px;
           background: var(--primary);
         }
       }
     }

     /* Apple: a large title, inset separators in a grouped list, a segmented control, a floating glass bar on phones. */
     [data-theme="glass"]:not(.contrast) {
       & [data-slot="page-icon"] {
         display: none;
       }
       & [data-slot="page-title"] {
         font-size: 2rem;
         line-height: 1.15;
         font-weight: 700;
         letter-spacing: -0.022em;
       }
       & [data-slot="page-title"]:lang(ar) {
         letter-spacing: 0;
       }
       & [data-slot="sidebar-menu-button"] {
         border-radius: 0.75rem;
       }
       & .surface-row {
         border: 0;
         &:not(:last-child)::after {
           content: "";
           position: absolute;
           inset-block-end: 0;
           inset-inline: 1.25rem 0;
           height: 1px;
           background: var(--border);
         }
       }
       & [data-slot="filters"] {
         gap: 0.125rem;
         width: fit-content;
         padding: 0.1875rem;
         border-radius: 1.25rem;
         background: var(--muted);
       }
       & [data-slot="filter"] {
         border: 0;
         border-radius: 9999px;
         background: transparent;
         &[aria-current] {
           background: var(--field);
           color: var(--foreground);
           font-weight: 600;
           box-shadow: 0 1px 4px rgb(0 0 0 / 0.16);
         }
       }
       & :is([data-slot="input"], [data-slot="native-select"]) {
         border-radius: 9999px;
         padding-inline-start: 0.875rem;
       }
       & [data-slot="textarea"] {
         border-radius: 1rem;
       }
       @media (width < 48rem) {
         & [data-slot="tab-bar"] {
           inset-inline: 0.75rem;
           inset-block-end: calc(0.75rem + env(safe-area-inset-bottom));
           padding: 0.25rem;
           border: 1px solid var(--border);
           border-radius: 9999px;
           box-shadow: var(--shadow-lift);
         }
         & [data-slot="tab"] {
           height: 3rem;
           border-radius: 9999px;
           &:is([aria-current], [data-current]) {
             background: color-mix(in oklab, var(--primary) 12%, transparent);
           }
         }
         & #content {
           padding-block-end: calc(5.5rem + env(safe-area-inset-bottom));
         }
       }
     }

     /* Android: pills mark what is current, rows are separate tonal cards, filters are chips, "New" floats on phones. */
     [data-theme="material"]:not(.contrast) {
       & [data-slot="sidebar-container"] {
         border: 0;
       }
       & [data-slot="sidebar-menu-button"] {
         border-radius: 9999px;
         padding-inline: 0.875rem;
         &[data-active="true"] {
           background: color-mix(in oklab, var(--primary) 20%, var(--sidebar));
           color: var(--foreground);
           font-weight: 600;
         }
       }
       & [data-slot="app-bar"] {
         border: 0;
         background: var(--canvas);
         box-shadow: none;
       }
       & [data-slot="page-icon"] {
         border-radius: 9999px;
       }
       & [data-slot="page-title"] {
         font-size: 1.75rem;
         font-weight: 400;
         letter-spacing: 0;
       }
       & .surface:has(> ul > .surface-row) {
         overflow: visible;
         background: transparent;
         box-shadow: none;
       }
       & ul:has(> .surface-row) {
         display: flex;
         flex-direction: column;
         gap: 0.5rem;
       }
       & .surface-row {
         border: 0;
         border-radius: 1rem;
         background: var(--surface);
         &::before {
           display: none;
         }
         &:hover {
           background: color-mix(in oklab, var(--primary) 8%, var(--surface));
         }
       }
       & [data-slot="filters"] {
         gap: 0.5rem;
         padding: 0;
         background: transparent;
       }
       & [data-slot="filter"] {
         border: 1px solid var(--input);
         border-radius: 0.5rem;
         background: transparent;
         box-shadow: none;
         &[aria-current] {
           border-color: transparent;
           background: color-mix(in oklab, var(--primary) 20%, var(--canvas));
           color: var(--foreground);
           &::before {
             content: "\2713" / "";
             margin-inline-end: 0.375rem;
           }
         }
       }
       & :is([data-slot="input"], [data-slot="textarea"], [data-slot="native-select"]) {
         border: 0;
         border-block-end: 1px solid var(--muted-foreground);
         border-radius: 0.375rem 0.375rem 0 0;
         background-color: color-mix(in oklab, var(--foreground) 7%, var(--field));
         &:focus-visible {
           border-block-end: 2px solid var(--primary);
         }
         &[aria-invalid="true"] {
           border-block-end: 2px solid var(--destructive);
         }
       }
       @media (width < 48rem) {
         & [data-slot="tab-bar"] {
           border: 0;
           background: color-mix(in oklab, var(--primary) 6%, var(--surface));
         }
         & [data-slot="tab-icon"] {
           display: flex;
           padding: 0.25rem 1.125rem;
           border-radius: 9999px;
         }
         & [data-slot="tab"]:is([aria-current], [data-current]) {
           color: var(--foreground);
           & [data-slot="tab-icon"] {
             background: color-mix(in oklab, var(--primary) 22%, var(--surface));
           }
         }
         & [data-slot="page-actions"] > :nth-child(1 of [data-slot="button"][data-variant="default"]) {
           position: fixed;
           z-index: 15;
           inset-block-end: calc(4.5rem + env(safe-area-inset-bottom));
           inset-inline-end: 1rem;
           height: 3.5rem;
           padding-inline: 1.25rem;
           border-radius: 1rem;
           font-size: 0.9375rem;
           box-shadow: var(--shadow-lift);
         }
         & #content:has([data-slot="page-actions"] > [data-slot="button"][data-variant="default"]) {
           padding-block-end: 8.5rem;
         }
       }
     }

     /* Compact: a tool for long days. Narrow menu, one-line heading, a ruled table, joined square tabs, small controls. */
     [data-theme="graphite"]:not(.contrast) {
       & [data-slot="sidebar-wrapper"] {
         --sidebar-width: 13rem !important;
       }
       & [data-slot="sidebar-menu-button"] {
         border-radius: 0;
         &[data-active="true"] {
           background: var(--primary);
           color: var(--primary-foreground);
         }
       }
       & [data-slot="page-icon"] {
         display: none;
       }
       & [data-slot="page-heading"] {
         padding-block-end: 0.5rem;
         border-block-end: 1px solid var(--border);
       }
       & [data-slot="page-title"] {
         font-size: 1.125rem;
         line-height: 1.5;
         letter-spacing: 0;
       }
       & .surface {
         box-shadow: none;
       }
       & .surface-row:nth-child(even) {
         background: color-mix(in oklab, var(--muted) 55%, transparent);
       }
       & [data-slot="filters"] {
         gap: 0;
         padding: 0;
         border-radius: 0;
         background: transparent;
       }
       & [data-slot="filter"] {
         border: 1px solid var(--input);
         border-radius: 0;
         margin-inline-end: -1px;
         background: var(--field);
         box-shadow: none;
         &[aria-current] {
           border-color: var(--primary);
           background: var(--primary);
           color: var(--primary-foreground);
         }
       }
       & [data-slot="table-cell"]:not(:last-child),
       & [data-slot="table-head"]:not(:last-child) {
         border-inline-end: 1px solid var(--border);
       }
       @media (width >= 48rem) {
         & [data-slot="app-bar"] {
           height: 2.75rem;
         }
         & [data-slot="sidebar-menu-button"] {
           height: 1.75rem;
         }
       }
       @media (width < 48rem) {
         & [data-slot="tab"]:is([aria-current], [data-current]) {
           background: var(--primary);
           color: var(--primary-foreground);
         }
       }
     }

   ```

   The resulting file's Git blob is 39f02c34511112830058ed6f70e56f3502e1d871.

23. Check whether `apps/web/src/components/app/nav-links.tsx` contains `data-slot={inSheet ? undefined : "tab"}`; if so record Already Applied when its Git blob is 1b0db280dea83697f8a0a4055d5635c0c5c7cc58, and otherwise stop and report. Otherwise make exactly these 6 edits (the menu and phone bar), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           href={item.href}
   ```
   insert
   ```text
           data-slot={inSheet ? undefined : "tab"}
   ```

   b) replace the line
   ```text
           <span className="relative">
   ```
   with
   ```text
           <span data-slot={inSheet ? undefined : "tab-icon"} className="relative">
   ```

   c) immediately after the line
   ```text
         aria-label={t("label")}
   ```
   insert
   ```text
         data-slot="tab-bar"
   ```

   d) replace the lines
   ```text
               <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} data-testid="nav-more" className={tabClass(moreCurrent)}>
                 <Ellipsis aria-hidden className="size-5" />
   ```
   with
   ```text
               <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} data-testid="nav-more" data-slot="tab" data-current={moreCurrent || undefined} className={tabClass(moreCurrent)}>
                 <span data-slot="tab-icon">
                   <Ellipsis aria-hidden className="size-5" />
                 </span>
   ```

   e) replace the line
   ```text
         <div aria-hidden data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden">
   ```
   with
   ```text
         <div aria-hidden data-slot="tab-bar" data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden">
   ```

   f) replace the line
   ```text
               <li key={w} className="flex h-14 flex-1 flex-col items-center justify-center gap-1">
   ```
   with
   ```text
               <li key={w} data-slot="tab" className="flex h-14 flex-1 flex-col items-center justify-center gap-1">
   ```

   The resulting file's Git blob is 1b0db280dea83697f8a0a4055d5635c0c5c7cc58.

24. Check whether `apps/web/src/components/app/page.tsx` contains `<header data-slot="page-header" className="flex flex-col gap-3">`; if so record Already Applied when its Git blob is 673cd90c894487f91503997bca1a56d913306111, and otherwise stop and report. Otherwise make exactly these 5 edits (the page frame), each matched once, and change nothing else:

   a) replace the line
   ```text
       <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-mod/10 text-mod ring-1 ring-mod/15 ring-inset", className)}>
   ```
   with
   ```text
       <span aria-hidden data-slot="page-icon" className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-mod/10 text-mod ring-1 ring-mod/15 ring-inset", className)}>
   ```

   b) replace the line
   ```text
       <header className="flex flex-col gap-3">
   ```
   with
   ```text
       <header data-slot="page-header" className="flex flex-col gap-3">
   ```

   c) replace the line
   ```text
         <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
   ```
   with
   ```text
         <div data-slot="page-heading" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
   ```

   d) replace the line
   ```text
               <h1 className="text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
   ```
   with
   ```text
               <h1 data-slot="page-title" className="text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
   ```

   e) replace the line
   ```text
           {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
   ```
   with
   ```text
           {actions ? <div data-slot="page-actions" className="flex flex-wrap gap-2 empty:hidden">{actions}</div> : null}
   ```

   The resulting file's Git blob is 673cd90c894487f91503997bca1a56d913306111.

25. Check whether `apps/web/src/components/crm/filter-links.tsx` contains `data-slot="filter"`; if so record Already Applied when its Git blob is af34446c1f1eba62adc8b37a663d4595b0cfe51f, and otherwise stop and report. Otherwise make exactly these 2 edits (the filter links), each matched once, and change nothing else:

   a) replace the line
   ```text
       <div role="group" aria-label={label} className={cn("flex max-w-full flex-wrap items-center", look === "segmented" ? "w-fit gap-0.5 rounded-lg bg-muted p-0.5" : "gap-1.5")}>
   ```
   with
   ```text
       <div role="group" aria-label={label} data-slot="filters" data-look={look} className={cn("flex max-w-full flex-wrap items-center", look === "segmented" ? "w-fit gap-0.5 rounded-lg bg-muted p-0.5" : "gap-1.5")}>
   ```

   b) immediately after the line
   ```text
             key={o.key}
   ```
   insert
   ```text
             data-slot="filter"
   ```

   The resulting file's Git blob is af34446c1f1eba62adc8b37a663d4595b0cfe51f.

26. Check whether `apps/web/src/components/crm/settings-forms.tsx` contains `export function OwnPhoneForm({ phone }: { phone: string }) {`; if so record Already Applied when its Git blob is d8c2cc2df6a6f893e2164ddc7796b00b23d23786, and otherwise stop and report. Otherwise make exactly these 2 edits (the settings forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { addPriceCap, endPriceCap, saveCompanySettings, saveMinimumMarkup, saveReminders } from "@/app/actions/settings";
   ```
   with
   ```text
   import { addPriceCap, endPriceCap, saveCompanyDetails, saveCompanySettings, saveMinimumMarkup, saveOwnPhone, saveReminders } from "@/app/actions/settings";
   ```

   b) immediately after the lines
   ```text
       </p>
     );
   }

   ```
   insert
   ```text
   /** The signed-in user's own phone, the one detail of the profile they keep themselves. */
   export function OwnPhoneForm({ phone }: { phone: string }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveOwnPhone, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("ownPhone")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="ownPhone">{t("ownPhone")}</FieldLabel>
             <Input id="ownPhone" name="ownPhone" type="tel" maxLength={40} autoComplete="tel" dir="ltr" defaultValue={state?.values?.ownPhone ?? phone} aria-describedby="ownPhone-hint" />
             <FieldDescription id="ownPhone-hint">{t("phoneHint")}</FieldDescription>
           </Field>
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

   export type CompanyDetails = { companyName: string; legalName: string; companyPhone: string; companyEmail: string };

   /** Who the company is and how to reach it. */
   export function CompanyDetailsForm({ values }: { values: CompanyDetails }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveCompanyDetails, undefined);
     const hydrated = useHydrated();
     const v = { ...values, ...state?.values };
     return (
       <form action={action} aria-label={t("companyDetails")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="companyName">{t("companyName")}</FieldLabel>
             <Input id="companyName" name="companyName" required maxLength={200} autoComplete="organization" dir="auto" defaultValue={v.companyName} />
           </Field>
           <Field>
             <FieldLabel htmlFor="legalName">{t("legalName")}</FieldLabel>
             <Input id="legalName" name="legalName" maxLength={200} autoComplete="off" dir="auto" defaultValue={v.legalName} aria-describedby="legalName-hint" />
             <FieldDescription id="legalName-hint">{t("legalNameHint")}</FieldDescription>
           </Field>
           <Field>
             <FieldLabel htmlFor="companyPhone">{t("companyPhone")}</FieldLabel>
             <Input id="companyPhone" name="companyPhone" type="tel" maxLength={40} autoComplete="off" dir="ltr" defaultValue={v.companyPhone} aria-describedby="companyPhone-hint" />
             <FieldDescription id="companyPhone-hint">{t("phoneHint")}</FieldDescription>
           </Field>
           <Field>
             <FieldLabel htmlFor="companyEmail">{t("companyEmail")}</FieldLabel>
             <Input id="companyEmail" name="companyEmail" type="email" maxLength={254} autoComplete="off" dir="ltr" defaultValue={v.companyEmail} />
           </Field>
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

   ```

   The resulting file's Git blob is d8c2cc2df6a6f893e2164ddc7796b00b23d23786.

27. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `export function FinanceRequestForm({ bookingId, itemId, again = false }: { bookingId: string; itemId: string; again?: boolean }) {`; if so record Already Applied when its Git blob is 6fee197912fddc17cdba0486cc227c982fc8347b, and otherwise stop and report. Otherwise make exactly these 7 edits (the record forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   /** Ask finance to approve a booked service (request_finance_approval); the service waits for the answer to confirm. */
   export function FinanceRequestForm({ bookingId, itemId }: { bookingId: string; itemId: string }) {
   ```
   with
   ```text
   /**
    * Ask finance to approve a booked service (request_finance_approval); the service waits for the answer to confirm.
    * With `again` a request at the old price is waiting: the database cancels it and opens one at the new price.
    */
   export function FinanceRequestForm({ bookingId, itemId, again = false }: { bookingId: string; itemId: string; again?: boolean }) {
   ```

   b) immediately after the lines
   ```text
   export function FinanceRequestForm({ bookingId, itemId, again = false }: { bookingId: string; itemId: string; again?: boolean }) {
     const t = useTranslations("Bookings");
   ```
   insert
   ```text
     const title = t(again ? "financeAgain" : "financeRequest");
   ```

   c) replace the lines
   ```text
       <Disclosure title={t("financeRequest")} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={t("financeRequest")}>
   ```
   with
   ```text
       <Disclosure title={title} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={title}>
   ```

   d) replace the line
   ```text
               {pending ? c("pending") : t("financeRequest")}
   ```
   with
   ```text
               {pending ? c("pending") : title}
   ```

   e) immediately after the line
   ```text
    * cancel to those who may request; the database still checks who asked. The pressed button carries the decision.
   ```
   insert
   ```text
    * A request whose price moved cannot be approved, so `moved` leaves only the ways to close it.
   ```

   f) replace the line
   ```text
   export function FinanceReviewForm({ bookingId, approvalId, seen, mayDecide, mayCancel }: { bookingId: string; approvalId: string; seen: string; mayDecide: boolean; mayCancel: boolean }) {
   ```
   with
   ```text
   export function FinanceReviewForm({ bookingId, approvalId, seen, moved, mayDecide, mayCancel }: { bookingId: string; approvalId: string; seen: string; moved: boolean; mayDecide: boolean; mayCancel: boolean }) {
   ```

   g) replace the lines
   ```text
                   <Button type="submit" size="sm" name="decision" value="approved" disabled={busy}>
                     {pending ? c("pending") : t("approve")}
                   </Button>
   ```
   with
   ```text
                   {moved ? null : (
                     <Button type="submit" size="sm" name="decision" value="approved" disabled={busy}>
                       {pending ? c("pending") : t("approve")}
                     </Button>
                   )}
   ```

   The resulting file's Git blob is 6fee197912fddc17cdba0486cc227c982fc8347b.

28. Check whether `apps/web/src/lib/activity.test.ts` contains `describe("fieldChanges", () => {`; if so record Already Applied when its Git blob is 68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8, and otherwise stop and report. Otherwise make exactly these 3 edits (the unit test of the activity details), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { changeOf, type Entry, logFilter, RECORD_KINDS, reasonOf, stateGroup } from "./activity";
   ```
   with
   ```text
   import { changeOf, type Entry, fieldChanges, logFilter, RECORD_KINDS, reasonOf, stateGroup } from "./activity";
   ```

   b) immediately after the lines
   ```text
       expect(changeOf(entry({ ...list, previous_state: "Visitor", new_state: "Visitor (retired)" }), EN)).toEqual({ from: "Visitor", to: "Visitor (no longer offered)" });
     });
   });

   ```
   insert
   ```text
   describe("fieldChanges", () => {
     it("tells each named field that changed, and one that was or is empty", () => {
       const before = { name: "Sinai Tours", legal_name: null, primary_phone: "+20693600000", primary_email: "a@sinai.example" };
       const after = { name: "Sinai Tours", legal_name: "Sinai Tours LLC", primary_phone: "+20693600101", primary_email: null };
       expect(fieldChanges("company_details_changed", before, after)).toEqual([
         { field: "legal_name", from: null, to: "Sinai Tours LLC" },
         { field: "primary_phone", from: "+20693600000", to: "+20693600101" },
         { field: "primary_email", from: "a@sinai.example", to: null },
       ]);
       expect(fieldChanges("document_retention_policy_changed", null, { retention_days: 365 })).toEqual([{ field: "retention_days", from: null, to: "365" }]);
     });

     it("never shows an event or a field it does not name, or a value that is not plain", () => {
       expect(fieldChanges("exchange_rate_set", { rate: 48 }, { rate: 49 })).toEqual([]);
       expect(fieldChanges("booking_item_cost_changed", { name: "a" }, { name: "b" })).toEqual([]);
       expect(fieldChanges("branch_changed", { branch_type: "main", cost: 1 }, { branch_type: "sub", cost: 2 })).toEqual([]);
       expect(fieldChanges("branch_changed", { name: { a: 1 } }, { name: ["b"] })).toEqual([]);
       expect(fieldChanges("branch_changed", undefined, "text")).toEqual([]);
     });
   });

   ```

   c) immediately after the line
   ```text
   describe("the log's words", () => {
   ```
   insert
   ```text
     it("name every field it can show in both languages", () => {
       const every = { name: "n", legal_name: "l", primary_phone: "p", primary_email: "e", default_currency_code: "EGP", address: "a", retention_days: 1 };
       const shown = ["company_details_changed", "branch_changed", "department_changed", "document_retention_policy_changed"].flatMap((type) => fieldChanges(type, null, every));
       expect(new Set(shown.map(({ field }) => field))).toEqual(new Set(Object.keys(every)));
       for (const { field } of shown) for (const log of [words(en.Activity), words(ar.Activity)]) expect(log.has(`field.${field}`), field).toBe(true);
     });

   ```

   The resulting file's Git blob is 68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8.

29. Check whether `apps/web/src/lib/activity.ts` contains `export const showsFields = (type: string) => Object.hasOwn(SHOWN_FIELDS, type);`; if so record Already Applied when its Git blob is 6c442453a3ecdf2613b39574926e42359d1a878f, and otherwise stop and report. Otherwise make exactly this one edit (the activity details), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return from && to && from !== to ? { from, to } : { from: null, to: null };
   }

   ```
   insert
   ```text
   /**
    * The plain fields an event may show from its before and after. An event or a field not named here is never shown: a
    * payload can carry amounts the reader's other keys do not cover.
    */
   const SHOWN_FIELDS: Record<string, readonly string[]> = {
     company_details_changed: ["name", "legal_name", "primary_phone", "primary_email", "default_currency_code"],
     branch_changed: ["name", "primary_phone", "address"],
     department_changed: ["name"],
     document_retention_policy_changed: ["retention_days"],
   };
   export const showsFields = (type: string) => Object.hasOwn(SHOWN_FIELDS, type);

   export type FieldChange = { field: string; from: string | null; to: string | null };

   /** The fields an event changed, each with its value before and after; null where there was or is none. */
   export function fieldChanges(type: string, previous: unknown, current: unknown): FieldChange[] {
     if (!showsFields(type)) return [];
     const read = (side: unknown, field: string) => {
       const value = side && typeof side === "object" && Object.hasOwn(side, field) ? (side as Record<string, unknown>)[field] : null;
       return typeof value === "number" || (typeof value === "string" && value) ? String(value) : null;
     };
     return SHOWN_FIELDS[type].map((field) => ({ field, from: read(previous, field), to: read(current, field) })).filter(({ from, to }) => from !== to);
   }

   ```

   The resulting file's Git blob is 6c442453a3ecdf2613b39574926e42359d1a878f.

30. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `parseCompanyDetailsForm,`; if so record Already Applied when its Git blob is d481abb4035532d8422b466ce2f3af0555c973db, and otherwise stop and report. Otherwise make exactly these 5 edits (the unit test of the form checks), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseCompanySettingsForm,
   ```
   insert
   ```text
     parseCompanyDetailsForm,
   ```

   b) immediately after the line
   ```text
     parseMinimumMarkup,
   ```
   insert
   ```text
     parseOwnPhone,
   ```

   c) immediately after the line
   ```text
     parseFinanceReviewForm,
   ```
   insert
   ```text
     priceMoved,
   ```

   d) immediately after the lines
   ```text
       expect(priceSeen({ ...price, cost_amount: null })).toBe("3900.00/-/EGP");
     });
   ```
   insert
   ```text
     it("knows a finance request made at another price, and says nothing about one that stored no price", () => {
       const item = { selling_amount: 3950, currency_code: "EGP" };
       const request = { requested_selling_amount: 3950, requested_currency_code: "EGP" };
       expect(priceMoved(item, request)).toBe(false);
       expect(priceMoved(item, { ...request, requested_selling_amount: "3950.00" })).toBe(false);
       expect(priceMoved(item, { ...request, requested_selling_amount: 3900 })).toBe(true);
       expect(priceMoved(item, { ...request, requested_selling_amount: 3950.01 })).toBe(true);
       expect(priceMoved(item, { ...request, requested_currency_code: "USD" })).toBe(true);
       expect(priceMoved(item, { requested_selling_amount: null, requested_currency_code: null })).toBe(false);
     });
   ```

   e) immediately after the lines
   ```text
     it.each(["-1", "100.01", "101", "1.234", "1e2", "NaN", "ten"])("refuses the lowest markup %j", (markup) => expect(parseMinimumMarkup(form({ markup }))).toEqual({ ok: false }));

   ```
   insert
   ```text
     it.each([["", null], [" +20 (100) 765-4321 ", "+201007654321"], ["01007654321", "01007654321"]] as const)("reads the own phone %j", (ownPhone, value) =>
       expect(parseOwnPhone(form({ ownPhone }))).toEqual({ ok: true, value }),
     );
     it.each(["12345", "1234567890123456", "call me", "+", "20+1007654321"])("refuses the own phone %j", (ownPhone) => expect(parseOwnPhone(form({ ownPhone }))).toEqual({ ok: false }));

     const details = { companyName: " Nile Travel ", legalName: "", companyPhone: "+20 2 2555 0100", companyEmail: "office@nile.example" };
     it("reads the company's details, and refuses one without a name or with a phone or an email that is none", () => {
       expect(parseCompanyDetailsForm(form(details))).toEqual({ ok: true, value: { name: "Nile Travel", legalName: null, phone: "+20225550100", email: "office@nile.example" } });
       for (const [name, wrong] of [["companyName", " "], ["companyPhone", "12"], ["companyEmail", "office"]]) expect(parseCompanyDetailsForm(form({ ...details, [name]: wrong }))).toEqual({ ok: false });
     });

   ```

   The resulting file's Git blob is d481abb4035532d8422b466ce2f3af0555c973db.

31. Check whether `apps/web/src/lib/crm-forms.ts` contains `export function priceMoved(`; if so record Already Applied when its Git blob is 86afe6dbe935ce375c282b0a9a2084d3c1899df7, and otherwise stop and report. Otherwise make exactly these 2 edits (the form checks), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return [Number(item.selling_amount).toFixed(2), item.cost_amount === null ? "-" : Number(item.cost_amount).toFixed(2), item.currency_code].join("/");
   }

   ```
   insert
   ```text
   /** Whether a waiting finance request was made at another price than the service has now. An old request that stored no price tells nothing. */
   export function priceMoved(
     item: { selling_amount: number | string; currency_code: string },
     request: { requested_selling_amount: number | string | null; requested_currency_code: string | null },
   ) {
     if (request.requested_selling_amount === null || request.requested_currency_code === null) return false;
     return Number(request.requested_selling_amount).toFixed(2) !== Number(item.selling_amount).toFixed(2) || request.requested_currency_code !== item.currency_code;
   }

   ```

   b) immediately after the lines
   ```text
     return { ok: true, value: { logo, licenceNumber, expiryDays, paymentDays, quotationDays } };
   }

   ```
   insert
   ```text
   /** A phone as the database keeps it (app.normalize_phone, then its rule): null when empty, undefined when it is no number. */
   function phoneNumber(fields: Fields, name: string) {
     const value = text(fields, name).replace(/[\s().-]/g, "");
     if (!value) return null;
     return /^\+?\d{6,15}$/.test(value) ? value : undefined;
   }

   /** The signed-in user's own phone (set_my_phone); empty takes it away. */
   export function parseOwnPhone(fields: Fields): Parsed<string | null> {
     const phone = phoneNumber(fields, "ownPhone");
     return phone === undefined ? { ok: false } : { ok: true, value: phone };
   }

   export type CompanyDetailsInput = { name: string; legalName: string | null; phone: string | null; email: string | null };

   /** Who the company is and how to reach it (update_company_details); only the name is required. */
   export function parseCompanyDetailsForm(fields: Fields): Parsed<CompanyDetailsInput> {
     const name = line(fields, "companyName", 200);
     const legalName = line(fields, "legalName", 200);
     const phone = phoneNumber(fields, "companyPhone");
     const email = line(fields, "companyEmail", 254);
     if (!name || legalName === undefined || phone === undefined || email === undefined || (email && !EMAIL.test(email))) return { ok: false };
     return { ok: true, value: { name, legalName, phone, email } };
   }

   ```

   The resulting file's Git blob is 86afe6dbe935ce375c282b0a9a2084d3c1899df7.

32. Check whether `apps/web/src/lib/crm.ts` contains `export const getCompanyDetails = cache(async () => {`; if so record Already Applied when its Git blob is e6b36020b7d14a1216179442408649955bb0a2c1, and otherwise stop and report. Otherwise make exactly these 8 edits (the record reads), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type Entry, isRecordKind, type LogFilter, RECORD_KINDS, type RecordKind } from "./activity";
   ```
   with
   ```text
   import { type Entry, type FieldChange, fieldChanges, isRecordKind, type LogFilter, RECORD_KINDS, type RecordKind, showsFields } from "./activity";
   ```

   b) replace the line
   ```text
   import { priceSeen, REMINDER_KINDS } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { priceMoved, priceSeen, REMINDER_KINDS } from "@/lib/crm-forms";
   ```

   c) immediately after the lines
   ```text
     return data?.default_currency_code ?? null;
   });

   ```
   insert
   ```text
   /** The company as its own settings show it: its name, legal name, phone and email. */
   export const getCompanyDetails = cache(async () => {
     const { data, error } = await (await database()).from("tenants").select("name, legal_name, primary_phone, primary_email").maybeSingle();
     if (error) fail("the company", error);
     return { name: data?.name ?? "", legalName: data?.legal_name ?? "", phone: data?.primary_phone ?? "", email: data?.primary_email ?? "" };
   });

   ```

   d) replace the line
   ```text
         "id, service_type_code, base_status_code, sub_status_code, selling_amount, currency_code, cancellation_reason_code, finance_approval_required, finance_approval_status_code, cost_locked_at, supplier:suppliers!booking_items_supplier_id_fkey(name), travellers:booking_item_passengers!booking_item_passengers_booking_item_id_fkey(id, passenger:passengers!booking_item_passengers_passenger_id_fkey(id, full_name, passenger_type_code)), owner:users!booking_items_owner_user_id_fkey(id, full_name), sales_owner:users!booking_items_sales_owner_user_id_fkey(id, full_name), operational_owner:users!booking_items_operational_owner_user_id_fkey(id, full_name), links:internal_supplier_links!internal_supplier_links_booking_item_id_fkey(id, created_at, branch:branches!internal_supplier_links_provider_branch_id_fkey(name), department:departments!internal_supplier_links_provider_department_id_fkey(name)), approvals:approval_requests!approval_requests_booking_item_id_fkey(id, approval_type_code, approval_status_code, requested_at, reviewed_at, reason, rejection_reason)",
   ```
   with
   ```text
         "id, service_type_code, base_status_code, sub_status_code, selling_amount, currency_code, cancellation_reason_code, finance_approval_required, finance_approval_status_code, cost_locked_at, supplier:suppliers!booking_items_supplier_id_fkey(name), travellers:booking_item_passengers!booking_item_passengers_booking_item_id_fkey(id, passenger:passengers!booking_item_passengers_passenger_id_fkey(id, full_name, passenger_type_code)), owner:users!booking_items_owner_user_id_fkey(id, full_name), sales_owner:users!booking_items_sales_owner_user_id_fkey(id, full_name), operational_owner:users!booking_items_operational_owner_user_id_fkey(id, full_name), links:internal_supplier_links!internal_supplier_links_booking_item_id_fkey(id, created_at, branch:branches!internal_supplier_links_provider_branch_id_fkey(name), department:departments!internal_supplier_links_provider_department_id_fkey(name)), approvals:approval_requests!approval_requests_booking_item_id_fkey(id, approval_type_code, approval_status_code, requested_at, reviewed_at, reason, rejection_reason, requested_selling_amount, requested_currency_code)",
   ```

   e) immediately after the lines
   ```text
     return data?.approval_status_code ?? null;
   }

   ```
   insert
   ```text
   /** Whether a service waits for finance at the price it has now, or null when that cannot be read. */
   export async function getFinanceWait(itemId: string) {
     if (!isUuid(itemId)) return null;
     const { data, error } = await (await database())
       .from("booking_items")
       .select("finance_approval_status_code, selling_amount, currency_code, approvals:approval_requests!approval_requests_booking_item_id_fkey(requested_selling_amount, requested_currency_code)")
       .eq("id", itemId)
       .eq("approvals.approval_status_code", "pending")
       .maybeSingle();
     if (error || !data) return null;
     return { atThisPrice: data.finance_approval_status_code === "pending" && data.approvals.some((request) => !priceMoved(data, request)) };
   }

   ```

   f) replace the line
   ```text
   /** One page of the activity log, what its records are called, and where the older entries start (null when there are none). */
   ```
   with
   ```text
   /** The fields some entries changed, by entry. Only the events and fields activity.ts names, under the events' own read rule. */
   async function fieldChangesOf(entries: ActivityRow[]) {
     const seqs = entries.filter((e) => showsFields(e.event_type_code)).map((e) => e.seq);
     const changes = new Map<number, FieldChange[]>();
     if (!seqs.length) return changes;
     const supabase = await database();
     for (let at = 0; at < seqs.length; at += NAMES_AT_ONCE) {
       const { data, error } = await supabase
         .from("events")
         .select("seq, event_type_code, previous:payload->previous, current:payload->current")
         .in("seq", seqs.slice(at, at + NAMES_AT_ONCE));
       if (error) fail("the changed fields of the activity log", error);
       for (const e of data) changes.set(e.seq, fieldChanges(e.event_type_code, e.previous, e.current));
     }
     return changes;
   }

   /** One page of the activity log, what its records are called and what changed in them, and where the older entries start (null when there are none). */
   ```

   g) replace the line
   ```text
     return { rows, records: await recordsOf(rows), older: read.length > LOG_PAGE ? rows[LOG_PAGE - 1].seq : null };
   ```
   with
   ```text
     const [records, changes] = await Promise.all([recordsOf(rows), fieldChangesOf(rows)]);
     return { rows, records, changes, older: read.length > LOG_PAGE ? rows[LOG_PAGE - 1].seq : null };
   ```

   h) replace the line
   ```text
       if (read.length < PAGE_ROWS) return { rows, records: await recordsOf(rows) };
   ```
   with
   ```text
       if (read.length < PAGE_ROWS) {
         const [records, changes] = await Promise.all([recordsOf(rows), fieldChangesOf(rows)]);
         return { rows, records, changes };
       }
   ```

   The resulting file's Git blob is e6b36020b7d14a1216179442408649955bb0a2c1.

33. Check whether `apps/web/src/lib/dal.ts` contains `import { isAuthApiError, isAuthRetryableFetchError, isAuthSessionMissingError } from "@supabase/supabase-js";`; if so record Already Applied when its Git blob is 32bdbcbd2daa1cfab61b6bfc5f227bd1ffc39bb1, and otherwise stop and report. Otherwise make exactly these 3 edits (the session check), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { isAuthApiError, isAuthSessionMissingError } from "@supabase/supabase-js";
   ```
   with
   ```text
   import { isAuthApiError, isAuthRetryableFetchError, isAuthSessionMissingError } from "@supabase/supabase-js";
   ```

   b) replace the line
   ```text
    * makes the client drop it, and every later read would fail). Any other Auth failure is an error, never a sign-in.
   ```
   with
   ```text
    * makes the client drop it, and every later read would fail). Any other Auth failure is an error, never a sign-in:
    * an Auth server that cannot be reached says nothing about the session, so the person sees the error page.
   ```

   c) immediately after the line
   ```text
     const { data, error } = await supabase.auth.getClaims();
   ```
   insert
   ```text
     if (isAuthRetryableFetchError(error)) throw new Error("Could not verify the session");
   ```

   The resulting file's Git blob is 32bdbcbd2daa1cfab61b6bfc5f227bd1ffc39bb1.

34. Check whether `apps/web/e2e/safety-net.spec.ts` contains `test("the app's own pages break none of those rules, and a foreign script is refused", async ({ page }) => {`; if so record Already Applied when its Git blob is a583534c1867538e0b0af0a5c80ff1c4d15801b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the headers and outage browser test), and change nothing else:

   ```text
   import { spawn } from "node:child_process";
   import { expect, test } from "./fixtures";
   import en from "../messages/en.json";
   import { as } from "./staff";
   import { signIn } from "./support";

   // What the browser is told to refuse on every answer, and what a person sees when the server cannot be reached.

   for (const path of ["/en/sign-in", "/icon.svg", "/en/app"]) {
     test(`${path} tells the browser what to refuse`, async ({ request }) => {
       const headers = (await request.get(path, { maxRedirects: 0 })).headers();
       const policy = headers["content-security-policy"] ?? "";
       for (const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) {
         expect(policy).toContain(rule);
       }
       expect(policy).not.toContain("'unsafe-eval'");
       expect(headers["x-content-type-options"]).toBe("nosniff");
       expect(headers["referrer-policy"]).toBe("same-origin");
       expect(headers["permissions-policy"]).toContain("camera=()");
       expect(headers["strict-transport-security"]).toContain("max-age=");
     });
   }

   test("the app's own pages break none of those rules, and a foreign script is refused", async ({ page }) => {
     const refused: string[] = [];
     page.on("console", (message) => {
       if (message.type() === "error" && message.text().includes("Content Security Policy")) refused.push(message.text());
     });
     await as(page, "seller");
     for (const path of ["/en/app", "/en/app/leads", "/en/app/customers", "/en/app/bookings", "/en/app/calendar", "/en/app/settings"]) {
       await page.goto(path);
       await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     }
     expect(refused).toEqual([]);

     await page.evaluate(() => {
       const script = document.createElement("script");
       script.src = "https://attacker.example/steal.js";
       document.head.append(script);
     });
     await expect.poll(() => refused.length).toBe(1);
     expect(refused[0]).toContain("attacker.example");
   });

   test("sign-in that cannot reach the server offers a retry instead of a blank page", async ({ page }) => {
     await page.goto("/en/sign-in");
     await page.route("**/*", (route, request) => (request.method() === "POST" ? route.abort() : route.continue()));
     await signIn(page, "en", "nobody@fe1.test", en.SignIn, "not-the-password");
     await expect(page.getByRole("heading", { name: en.Error.title })).toBeVisible();
     await expect(page.getByText(en.Error.body)).toBeVisible();
     await page.unroute("**/*");
     await page.getByRole("button", { name: en.Error.retry }).click();
     await expect(page.getByLabel(en.SignIn.email)).toBeVisible();
   });

   test("an unreachable server is an error with a reference in the log, never a sign-out", async ({ page }, info) => {
     test.setTimeout(180_000);
     // The same built app, with a database address that nobody answers on.
     const origin = `http://127.0.0.1:${info.project.name === "desktop" ? 3102 : 3101}`;
     let log = "";
     const server = spawn(
       process.execPath,
       ["node_modules/next/dist/bin/next", "start", "--port", new URL(origin).port, "--hostname", "127.0.0.1"],
       { env: { ...process.env, SUPABASE_URL: "http://127.0.0.1:59999" } },
     );
     server.stdout.on("data", (part) => (log += part));
     server.stderr.on("data", (part) => (log += part));
     try {
       await expect.poll(() => log, { timeout: 60_000 }).toContain("Ready");
       await as(page, "seller");
       for (const path of ["/en/app", "/en/app/leads"]) {
         await page.goto(`${origin}${path}`);
         await expect(page.getByRole("heading", { level: 1, name: en.Error.title })).toBeVisible();
         expect(new URL(page.url()).pathname).toBe(path);
         const reference = /Error reference: (\S+)/.exec(await page.locator("body").innerText())?.[1];
         expect(reference).toBeTruthy();
         await expect
           .poll(() => log.split("\n").filter((line) => line.includes('"event":"request_error"')).join("\n"))
           .toContain(`"reference":"${reference}"`);
       }
     } finally {
       server.kill();
     }
     // The outage said nothing about the session, so the person is still signed in.
     await page.goto("/en/app");
     await expect(page).toHaveURL(/\/en\/app$/);
     await expect(page.getByRole("heading", { name: en.Error.title })).toHaveCount(0);
   });
   ```

   The resulting file's Git blob is a583534c1867538e0b0af0a5c80ff1c4d15801b9.

35. Check whether `apps/web/src/app/[locale]/error.tsx` contains `export { default } from "./app/error";`; if so record Already Applied when its Git blob is 7f3d0644691e398db13fdda112ce83e63c9228a5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the error page outside the application), and change nothing else:

   ```text
   "use client";

   /** The pages outside /app (sign-in, second factor, password) and the app's own frame fail to the same plain retry. */
   export { default } from "./app/error";
   ```

   The resulting file's Git blob is 7f3d0644691e398db13fdda112ce83e63c9228a5.

36. Check whether `apps/web/src/instrumentation.ts` contains `export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {`; if so record Already Applied when its Git blob is 58556034b4e829c5f0a0000082c2281f18261d50, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the server error log line), and change nothing else:

   ```text
   import type { Instrumentation } from "next";

   /**
    * One line per server error, so the log can be searched and counted: where it happened and the reference the error page
    * shows. Never the address, headers or message: an address can carry a search, and a database message a person's data.
    */
   export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
     console.error(
       JSON.stringify({
         event: "request_error",
         reference: (error as { digest?: string }).digest ?? null,
         route: context.routePath,
         type: context.routeType,
         method: request.method,
       }),
     );
   };
   ```

   The resulting file's Git blob is 58556034b4e829c5f0a0000082c2281f18261d50.

37. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, the ROOT package manifest and lockfile (not those of `apps/web/`), the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-375: Visible failures, distinct themes and Next.js 16.5.3.**` via the normal lifecycle.

## Acceptance Criteria

- [ ] Accepted content: the adversarial browser test. `check: blob apps/web/e2e/adversarial.spec.ts 1cd4b87abc47d47197f0ad8e5d8e1496d6c2c2d4`
- [ ] Accepted content: the bookings browser test. `check: blob apps/web/e2e/bookings.spec.ts a5b424755cd8aac9474dac18c49f073afc261f31`
- [ ] Accepted content: the company browser test. `check: blob apps/web/e2e/company.spec.ts a55ac6be596f18b15c9c194408c4ee711e576c2a`
- [ ] Accepted content: the settings browser test. `check: blob apps/web/e2e/settings.spec.ts 06ede90e5a1e9a0efcdbf1ab0bdd3a4f982f701c`
- [ ] Accepted content: the finance request browser test. `check: blob apps/web/e2e/stewards.spec.ts f05689c3cc98e89a3afa4d0851bfc6a8bea67b92`
- [ ] Accepted content: the themes browser test. `check: blob apps/web/e2e/themes.spec.ts ba90c052b7b059a55e7f8bad0455eb58872757b2`
- [ ] Accepted content: the Arabic texts. `check: blob apps/web/messages/ar.json 54b442a5e5bb5429400fb5511dec8e2e482e2f69`
- [ ] Accepted content: the English texts. `check: blob apps/web/messages/en.json ecf27418b31514d265c90280cbbea508880a3641`
- [ ] Accepted content: the response headers. `check: blob apps/web/next.config.ts f336cf2dcb174db7673db3028698d4904359a0c6`
- [ ] Accepted content: the locked package versions. `check: blob apps/web/package-lock.json be06d9b14aa34bc46b4c98455b7cb7665fad63e5`
- [ ] Accepted content: the package versions. `check: blob apps/web/package.json 0095ba5378b9b359edf4dc5cbb48da672520d9c7`
- [ ] Accepted content: the activity log screen. `check: blob apps/web/src/app/[locale]/app/admin/activity/page.tsx 8e8b2ec689b7a07eaebf59fb54cfb876a4288dcd`
- [ ] Accepted content: the booking screen. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 6ca597207df89fcc9282f065f9c3e5e24fc4b9f8`
- [ ] Accepted content: the error page inside the application. `check: blob apps/web/src/app/[locale]/app/error.tsx b4f95bfd1c5ad169adce4222fdea47459a0efb4f`
- [ ] Accepted content: the list exports. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts ee642966e16571171e39d4a34ddfefdda6e9ad3d`
- [ ] Accepted content: the import screen. `check: blob apps/web/src/app/[locale]/app/import/page.tsx 14bf2eebecceacdcd1885fcbfb50e1b40f5b312c`
- [ ] Accepted content: the settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 4626baa9afcf254164cf902d8bd9c7f7a683df4d`
- [ ] Accepted content: the tasks screen. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx cc22c1147120a5985f8208719ea18d94a551e9ea`
- [ ] Accepted content: the font setup. `check: blob apps/web/src/app/[locale]/layout.tsx d7a2db23ea641723f1408e2d9c8470f0df60777f`
- [ ] Accepted content: the record actions. `check: blob apps/web/src/app/actions/crm.ts 5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c`
- [ ] Accepted content: the settings actions. `check: blob apps/web/src/app/actions/settings.ts bba843c7821391367c177a858350853e4da7550f`
- [ ] Accepted content: the theme layouts. `check: blob apps/web/src/app/globals.css 39f02c34511112830058ed6f70e56f3502e1d871`
- [ ] Accepted content: the menu and phone bar. `check: blob apps/web/src/components/app/nav-links.tsx 1b0db280dea83697f8a0a4055d5635c0c5c7cc58`
- [ ] Accepted content: the page frame. `check: blob apps/web/src/components/app/page.tsx 673cd90c894487f91503997bca1a56d913306111`
- [ ] Accepted content: the filter links. `check: blob apps/web/src/components/crm/filter-links.tsx af34446c1f1eba62adc8b37a663d4595b0cfe51f`
- [ ] Accepted content: the settings forms. `check: blob apps/web/src/components/crm/settings-forms.tsx d8c2cc2df6a6f893e2164ddc7796b00b23d23786`
- [ ] Accepted content: the record forms. `check: blob apps/web/src/components/crm/write-forms.tsx 6fee197912fddc17cdba0486cc227c982fc8347b`
- [ ] Accepted content: the unit test of the activity details. `check: blob apps/web/src/lib/activity.test.ts 68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8`
- [ ] Accepted content: the activity details. `check: blob apps/web/src/lib/activity.ts 6c442453a3ecdf2613b39574926e42359d1a878f`
- [ ] Accepted content: the unit test of the form checks. `check: blob apps/web/src/lib/crm-forms.test.ts d481abb4035532d8422b466ce2f3af0555c973db`
- [ ] Accepted content: the form checks. `check: blob apps/web/src/lib/crm-forms.ts 86afe6dbe935ce375c282b0a9a2084d3c1899df7`
- [ ] Accepted content: the record reads. `check: blob apps/web/src/lib/crm.ts e6b36020b7d14a1216179442408649955bb0a2c1`
- [ ] Accepted content: the session check. `check: blob apps/web/src/lib/dal.ts 32bdbcbd2daa1cfab61b6bfc5f227bd1ffc39bb1`
- [ ] Accepted content: the headers and outage browser test. `check: blob apps/web/e2e/safety-net.spec.ts a583534c1867538e0b0af0a5c80ff1c4d15801b9`
- [ ] Accepted content: the error page outside the application. `check: blob apps/web/src/app/[locale]/error.tsx 7f3d0644691e398db13fdda112ce83e63c9228a5`
- [ ] Accepted content: the server error log line. `check: blob apps/web/src/instrumentation.ts 58556034b4e829c5f0a0000082c2281f18261d50`
- [ ] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The governance pins are unchanged. `check: same GOVERNANCE.md @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The local stack configuration is unchanged. `check: same supabase/config.toml @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The root package manifest is unchanged. `check: same package.json @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The root lockfile is unchanged. `check: same package-lock.json @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @b42a19148cb62aaa767370199a75e81210307d6b`
- [ ] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 332 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-24 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was b42a19148cb62aaa767370199a75e81210307d6b and every source anchor matched there; Draft allocated as 1031351 and approved as 1786c1d with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/adversarial.spec.ts` edited exactly as the step states; blob 1cd4b87abc47d47197f0ad8e5d8e1496d6c2c2d4 (3 insertions, 5 deletions).
- Step 3 Applied: `apps/web/e2e/bookings.spec.ts` edited exactly as the step states; blob a5b424755cd8aac9474dac18c49f073afc261f31 (43 insertions, 0 deletions).
- Step 4 Applied: `apps/web/e2e/company.spec.ts` edited exactly as the step states; blob a55ac6be596f18b15c9c194408c4ee711e576c2a (37 insertions, 0 deletions).
- Step 5 Applied: `apps/web/e2e/settings.spec.ts` edited exactly as the step states; blob 06ede90e5a1e9a0efcdbf1ab0bdd3a4f982f701c (24 insertions, 0 deletions).
- Step 6 Applied: `apps/web/e2e/stewards.spec.ts` edited exactly as the step states; blob f05689c3cc98e89a3afa4d0851bfc6a8bea67b92 (44 insertions, 8 deletions).
- Step 7 Applied: `apps/web/e2e/themes.spec.ts` edited exactly as the step states; blob ba90c052b7b059a55e7f8bad0455eb58872757b2 (75 insertions, 0 deletions).
- Step 8 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 54b442a5e5bb5429400fb5511dec8e2e482e2f69 (29 insertions, 4 deletions).
- Step 9 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob ecf27418b31514d265c90280cbbea508880a3641 (29 insertions, 4 deletions).
- Step 10 Applied: `apps/web/next.config.ts` edited exactly as the step states; blob f336cf2dcb174db7673db3028698d4904359a0c6 (30 insertions, 0 deletions).
- Step 11 Applied: `apps/web/package-lock.json` edited exactly as the step states; blob be06d9b14aa34bc46b4c98455b7cb7665fad63e5 (260 insertions, 80 deletions).
- Step 12 Applied: `apps/web/package.json` edited exactly as the step states; blob 0095ba5378b9b359edf4dc5cbb48da672520d9c7 (2 insertions, 2 deletions).
- Step 13 Applied: `apps/web/src/app/[locale]/app/admin/activity/page.tsx` edited exactly as the step states; blob 8e8b2ec689b7a07eaebf59fb54cfb876a4288dcd (11 insertions, 1 deletions).
- Step 14 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob 6ca597207df89fcc9282f065f9c3e5e24fc4b9f8 (10 insertions, 3 deletions).
- Step 15 Applied: `apps/web/src/app/[locale]/app/error.tsx` edited exactly as the step states; blob b4f95bfd1c5ad169adce4222fdea47459a0efb4f (6 insertions, 2 deletions).
- Step 16 Applied: `apps/web/src/app/[locale]/app/export/[list]/route.ts` edited exactly as the step states; blob ee642966e16571171e39d4a34ddfefdda6e9ad3d (5 insertions, 2 deletions).
- Step 17 Applied: `apps/web/src/app/[locale]/app/import/page.tsx` edited exactly as the step states; blob 14bf2eebecceacdcd1885fcbfb50e1b40f5b312c (2 insertions, 2 deletions).
- Step 18 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 4626baa9afcf254164cf902d8bd9c7f7a683df4d (17 insertions, 5 deletions).
- Step 19 Applied: `apps/web/src/app/[locale]/app/tasks/page.tsx` edited exactly as the step states; blob cc22c1147120a5985f8208719ea18d94a551e9ea (7 insertions, 13 deletions).
- Step 20 Applied: `apps/web/src/app/[locale]/layout.tsx` edited exactly as the step states; blob d7a2db23ea641723f1408e2d9c8470f0df60777f (7 insertions, 5 deletions).
- Step 21 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c (3 insertions, 2 deletions).
- Step 22 Applied: `apps/web/src/app/actions/settings.ts` edited exactly as the step states; blob bba843c7821391367c177a858350853e4da7550f (33 insertions, 1 deletions).
- Step 23 Applied: `apps/web/src/app/globals.css` edited exactly as the step states; blob 39f02c34511112830058ed6f70e56f3502e1d871 (337 insertions, 0 deletions).
- Step 24 Applied: `apps/web/src/components/app/nav-links.tsx` edited exactly as the step states; blob 1b0db280dea83697f8a0a4055d5635c0c5c7cc58 (9 insertions, 5 deletions).
- Step 25 Applied: `apps/web/src/components/app/page.tsx` edited exactly as the step states; blob 673cd90c894487f91503997bca1a56d913306111 (5 insertions, 5 deletions).
- Step 26 Applied: `apps/web/src/components/crm/filter-links.tsx` edited exactly as the step states; blob af34446c1f1eba62adc8b37a663d4595b0cfe51f (2 insertions, 1 deletions).
- Step 27 Applied: `apps/web/src/components/crm/settings-forms.tsx` edited exactly as the step states; blob d8c2cc2df6a6f893e2164ddc7796b00b23d23786 (73 insertions, 1 deletions).
- Step 28 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 6fee197912fddc17cdba0486cc227c982fc8347b (16 insertions, 9 deletions).
- Step 29 Applied: `apps/web/src/lib/activity.test.ts` edited exactly as the step states; blob 68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8 (29 insertions, 1 deletions).
- Step 30 Applied: `apps/web/src/lib/activity.ts` edited exactly as the step states; blob 6c442453a3ecdf2613b39574926e42359d1a878f (24 insertions, 0 deletions).
- Step 31 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob d481abb4035532d8422b466ce2f3af0555c973db (24 insertions, 0 deletions).
- Step 32 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 86afe6dbe935ce375c282b0a9a2084d3c1899df7 (34 insertions, 0 deletions).
- Step 33 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob e6b36020b7d14a1216179442408649955bb0a2c1 (47 insertions, 6 deletions).
- Step 34 Applied: `apps/web/src/lib/dal.ts` edited exactly as the step states; blob 32bdbcbd2daa1cfab61b6bfc5f227bd1ffc39bb1 (4 insertions, 2 deletions).
- Step 35 Applied: `apps/web/e2e/safety-net.spec.ts` edited exactly as the step states; blob a583534c1867538e0b0af0a5c80ff1c4d15801b9 (88 insertions, 0 deletions (created)).
- Step 36 Applied: `apps/web/src/app/[locale]/error.tsx` edited exactly as the step states; blob 7f3d0644691e398db13fdda112ce83e63c9228a5 (4 insertions, 0 deletions (created)).
- Step 37 Applied: `apps/web/src/instrumentation.ts` edited exactly as the step states; blob 58556034b4e829c5f0a0000082c2281f18261d50 (17 insertions, 0 deletions (created)).
- Step 38 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-24 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-375 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), with the owner words of 2026-12-23 (decision clarification, SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB) and of 2026-12-24 (distinct themes, SHA-256 25269F9A32E523F8F4D0322B83311BD82656E4DFB0DC6D5FF8ECE6933256C7FA; Next.js 16.5.3, SHA-256 D8192A5972931217185E06646C2200ECB59A5ED9ED80AFED425EA80BFDA5C6C6). Exact Draft SHA-256 B25AAAA6BCE21454773ABBD6074028BB6497EC73BA78F99A0E2B2DB67B4823B1, Git blob 410ebe6d0fafe51f14ddca01497d9c7fccc79d35, baseline b42a19148cb62aaa767370199a75e81210307d6b. No migration, no Primary write, no Gate 2; the release has its own record. Decided 2026-12-24 23:01 Cairo by Claude main claude-opus-5-6; never typed by the owner. Workbench record GATE1-SPEC-375-DELEGATED.md, SHA-256 2CC79B6DA5102C341E97D3F7B547F622865EF0386E34AF2CF6FFD9A4B82A9DE4. Immediately before allocation the hash, the Draft blob 410ebe6d0fafe51f14ddca01497d9c7fccc79d35, all 33 source anchors, the baseline HEAD b42a19148cb62aaa767370199a75e81210307d6b against refreshed origin/main b42a19148cb62aaa767370199a75e81210307d6b and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 1031351. No implementation performed before this transition.

### 2026-12-25 — Cancelled (DELEGATED owner command)

- **Authority.** The owner's AFK Mode (`data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner's delegation of 2026-12-23 (`data/records/batch6/owner-words/owner-2026-12-23-afk-decision-clarification.md`, SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB), the owner's words of 2026-12-24 on Next.js 16.5.3 and the first version (`data/records/batch6/owner-words/owner-2026-12-24-nextjs-v1-scope-and-blockers.txt`, SHA-256 D8192A5972931217185E06646C2200ECB59A5ED9ED80AFED425EA80BFDA5C6C6) and the constitution deciding in the owner's absence (`data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); all paths are in the Workbench. The question "SPEC-375: Cancel and carry it by one successor whose outage test accepts either order?" was answered yes, recorded as DELEGATED and never as typed by the owner, in `data/records/batch6/fe4/spec375/DELEGATED-CANCEL.md`.
- **Why.** The native Finish at cb81d2c passed every check before the end-to-end suite, then stopped with `ADDITIONAL_VERIFICATION_FAILED` on `npm --prefix apps/web run test:e2e`: 331 passed, 1 failed, `safety-net.spec.ts:56` on the desktop size. The test opens pages of a second server whose database cannot be reached. That server sends the marks of the failed parts and then the error page; when the answer pauses between them, React reports each marked part to the window as error 419 with its reference. The test accepted only the order without a pause. With a forced pause 24 of 24 loads report it, without one none of 12, and every reference is in that server's log. This contract binds the test by its exact blob, an approved contract cannot be edited, and an unchanged rerun is not lawful.
- **What stands.** The implementation commit cb81d2c stays in history unchanged. Nothing was pushed or deployed, and neither Primary nor Founder Secondary was written.
- **What remains.** One successor contract carries the outputs forward, corrects that one test and names this file in its `Supersedes / Depends On`. The manifest names no active change request and `ai-map.json` is regenerated by its script.

## Review Gate

- [ ] Every change matches the accepted implementation steps.
- [ ] All changed paths are within Write Scope.
- [ ] Every acceptance criterion is confirmed by local evidence.
- [ ] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: b42a19148cb62aaa767370199a75e81210307d6b (SPEC-374 Complete and released; CRM main).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. No Gate 2 is needed: nothing is written to Primary. This contract grants nothing beyond the following owner's words:

- 2026-12-24 about 20:17 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-24-nextjs-v1-scope-and-blockers.txt`, SHA-256 D8192A5972931217185E06646C2200ECB59A5ED9ED80AFED425EA80BFDA5C6C6: download Next.js 16.5.3 and continue
- 2026-12-24 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-24-features-themes-saas-erp.txt`, SHA-256 25269F9A32E523F8F4D0322B83311BD82656E4DFB0DC6D5FF8ECE6933256C7FA: the four themes need the distinct styles of the popular platforms
- 2026-12-23 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-23-account-emails-and-workflow-features.txt`, SHA-256 4B4775E6F0199856E69493224D6CDF689A45FFDE50AEF459153E6DDE905E85AA: features that serve the booking and employee workflow and the customer
- 2026-12-22 about 01:11 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ocr-estimate-and-theme-refinement.txt`, SHA-256 50B46F95B3A286F94A85D4F2E3A51033535DA69FFCA207FF01A110B4E66F256E: the themes and their components may always be refined
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at b42a19148cb62aaa767370199a75e81210307d6b and no history names SPEC-375 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec375/runtime/`, `data/records/batch6/fe4/next-16-5-3/` and `data/records/batch6/fe4/screens-next/logs/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/adversarial.spec.ts` | `048a15026190a1f3287266ac95733b2540f4437c` |
| `apps/web/e2e/bookings.spec.ts` | `39444d1a787fe6fffcbdafbda7e46ea3c342770d` |
| `apps/web/e2e/company.spec.ts` | `dea8138ceec5d13bebf22a6f862bb03b02afef07` |
| `apps/web/e2e/settings.spec.ts` | `72aadcc088ef8efaa057c46c76919e66f25c58eb` |
| `apps/web/e2e/stewards.spec.ts` | `e0c9b9e59eb42c1ebf29adfced0a666bb98c9635` |
| `apps/web/e2e/themes.spec.ts` | `caab443b8a85c4cf0b7302c629a705c878d19e8e` |
| `apps/web/messages/ar.json` | `952195816957c306409b1f452da834bcf53b6bf6` |
| `apps/web/messages/en.json` | `ed0534dacd09fa9b7e9dae99b88d43007020e8f6` |
| `apps/web/next.config.ts` | `9fe2c45e2c5de02045889dac832dddc9cec7f0e9` |
| `apps/web/package-lock.json` | `c68f197145a6a1933359ba994c6401c0efea3301` |
| `apps/web/package.json` | `71210d9c81ab8539ecfe09beb8e0890288710cf9` |
| `apps/web/src/app/[locale]/app/admin/activity/page.tsx` | `5ef6c4f4de12d399eed9ae60b458e2995e6a198d` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `b293349857e2b7a08ddbaf92c0ba9f77f9de452b` |
| `apps/web/src/app/[locale]/app/error.tsx` | `ad9e69558eb85c270f0452cfdc31267db5624d3f` |
| `apps/web/src/app/[locale]/app/export/[list]/route.ts` | `a580b759d2c67e70de68f7f88410ba4bed145f16` |
| `apps/web/src/app/[locale]/app/import/page.tsx` | `f4fc7b27e0c04610b927bef2fa40216ee31a5794` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `9a23f66a0f267a3ac09be13cf1b3b245874e4dc4` |
| `apps/web/src/app/[locale]/app/tasks/page.tsx` | `e615383cb38a7eaee8253647ee2fa1f52dafa5f2` |
| `apps/web/src/app/[locale]/layout.tsx` | `e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c` |
| `apps/web/src/app/actions/crm.ts` | `e869f7189b4d11282c7f6e4df8336c13cbdf12eb` |
| `apps/web/src/app/actions/settings.ts` | `fb08130683149613e1bb2b0694022df887b3de3b` |
| `apps/web/src/app/globals.css` | `76099ed3a286d39b0d9394a500fe8ba0f667865d` |
| `apps/web/src/components/app/nav-links.tsx` | `ee819955b85868479713ab263ff570e2034bf3fa` |
| `apps/web/src/components/app/page.tsx` | `f345b44f99fb458e7acad788ef78c31a04b1a47c` |
| `apps/web/src/components/crm/filter-links.tsx` | `0d6fee0aaf844e4d0a9690feeb1e765522b316d3` |
| `apps/web/src/components/crm/settings-forms.tsx` | `e3d9d9aa837f5c5d739301c1d945d2874b1190ce` |
| `apps/web/src/components/crm/write-forms.tsx` | `da655ceb997b3ed4507776b772712a78902513cd` |
| `apps/web/src/lib/activity.test.ts` | `f5273066f32f89a064f5d2d723227cbf8cc33201` |
| `apps/web/src/lib/activity.ts` | `5bfe78122ef9a45f932e703fba16311dc4635cdc` |
| `apps/web/src/lib/crm-forms.test.ts` | `af4deda3149973adb0be329f50303f72daa4d094` |
| `apps/web/src/lib/crm-forms.ts` | `0c91b7bfb4b3487fc81d09543f1c51f47bd69dbd` |
| `apps/web/src/lib/crm.ts` | `c11c5f30832ec20b6f1f67b726e80dc3336d3243` |
| `apps/web/src/lib/dal.ts` | `c2d95f447d32837a79ad47e40c7cd431ae897e32` |
