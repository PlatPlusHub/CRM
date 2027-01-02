# Change Request — SPEC-379
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Give the released web application the English and Arabic names that the next database steps bring, before those steps are released, as one change of 10 paths (all changed, none new, none deleted). It adds:

- the names of 14 recorded events, two notifications, two agenda deadlines, one feature, one trip check, one company list and its seven built-in values, 28 names in each language;
- the two hotel deadlines in the task view of the agenda;
- the page of the expense categories, shown only when the database has that list. Its address answers "not found" until then;
- whole reads of the company's choices. The lists page, the names a company gave and the choices in the forms were each read in one request, which answers at most 1,000 rows.

The browser test of the company lists asks the database which lists a company may change, and requires a page and both names for each. Only the expense categories may be known one version early, and only while they are not shown. The test gives its company 1,001 more choices first, so it also proves what comes after the first thousand.

No `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

A release moves the database first and the web application after it. Between the two, the released application met names it had no words for and showed staff the bare code. In the rehearsal of the next steps this failed six of its 354 end-to-end tests: three list checks, each at two screen sizes (Workbench `data/records/batch6/fe4/upgrade-rehearsal/final-r22/browser/e2e.txt`). With the words released first, the same application passes on the database before and after.

## Risks

- Names of steps that are not released: a name is shown only when the database sends its code, so nobody sees a name early. A step that changes a code must change its name in the same release. Owner: Claude. Trigger: the Draft of each later step. Containment: the browser tests compare the names with the database.
- The test of the company lists changes. It no longer refuses a list that the application knows and the database does not. It allows that for the expense categories only. It still refuses a list of the database without a page or a name, and it requires that the page shows exactly the lists of the database.
- The reads of the choices have no cap, so a company with very many choices gets slow pages instead of closed ones. The reads that sum money keep their cap of 20,000 rows. From about 200,000 choices in one list the editor of that list does not open. Owner: Claude. Trigger: the next change of that page.
- A company with more than 1,000 choices can see one choice twice and miss another when somebody reorders the list during that same read. The next opening is right again. Owner: Claude. Trigger: a later step whose reader reads such answers twice.
- A company list without any value answers "not found" instead of an empty form. Every built-in list has values, and a value can be switched off but not deleted.
- Known before this change: database test 110 expects invoice numbers of 2026, so two of its checks are red since 1 January 2027, at the baseline too. The application numbers correctly by the invoice date. This change may not touch `supabase/`, and neither its Finish nor its hosted runs execute the database tests. Owner: Claude. Trigger: the next contract, whose first change corrects the test. Containment: the database tests were run here with that correction, and the next release moves only after Migration CI passes.
- Not proven: a hosted run. Containment: main moves only after hosted success on the exact head.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-378 (Complete and released at 270d98fdc584614692dc62bb6fe6c71ec9e8fab6), SPEC-372 (the company lists) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-379-names-for-the-coming-database-steps.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/rows.ts`
- `apps/web/src/lib/rows.test.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/company-names.ts`
- `apps/web/src/lib/labels.ts`
- `apps/web/src/app/[locale]/app/admin/lists/page.tsx`
- `apps/web/e2e/control.spec.ts`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
- `GOVERNANCE.md`
- `apps/web/package-lock.json`
- `apps/web/package.json`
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
- `changes/SPEC-372-company-control-screens-bulk-actions-and-passport-reading.md`: the company lists page and its test.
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

Pass 1 Design: 10 literal file steps, each bound by its exact Git blob, then one verification step. The applied steps must reproduce the `apps/web` tree that was tested (ec27d3c63e94bfd3f6f6056c6bff5f37565fe1ce, inside the repository tree 3796c41a86959dcc295cad83d04a565c99269a55).

Pass 2 Adversarial Review: Weakening the three list checks was rejected, because they find a real gap between the application and the database. Hiding a code without a name was rejected, because it would hide such a gap from staff and from the tests. Releasing the web application before the database was rejected, because its screens call functions that are not there yet. Adding the names inside the next step was rejected, because the application of that step comes after its database. Showing a list only when a value of it came back would hide a list from a company with more than 1,000 choices, so the reads take every page. Codex's third check of the tested commit gave ACCEPT with no HIGH or MEDIUM finding; its two LOW findings are named limits under Risks.

Pass 3 Evidence Refresh: 2027-01-02. The tested commit is da587b57da75ba165134f0e06998ed3ee3c2ef24 (tree b43f455da348a1abeac8b76bff9bc7d47c494edb): f75717ad5016b5db72da9d562e0cf0a1f7eef77e plus the corrected year of database test 110, so its `apps/web` tree is the same. There, in the Web CI form, on a clean local database at the released migrations: lint, type check, Vitest (420 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 354 of 354 with zero axe violations (Workbench `data/records/batch6/fe4/words-first/checks/words4`). On a database filled at the released state and then moved to the later steps, the same application passes 354 of 354 (Workbench `data/records/batch6/fe4/upgrade-rehearsal/final-words3/summary.txt`). The hosted workflow has not run this tree.

Selected Version: SPEC-379; selected: the names of the coming database steps in both languages, released before those steps, as one web change of 10 paths, with no database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The names in both languages | History, notifications, agenda, features and lists screens | WRITE | Only additions; no released name changes, except that one line gains a comma. |
| The task view of the agenda | Staff | WRITE | Two more kinds; the released database sends neither, so today's view is the same. |
| The company lists page | Company admins and managers | WRITE | The same lists as before on the released database; one more when the database has it. |
| The reads of the choices | Lists page, every form with a choice, every screen with a company's own name | WRITE | The same rows and the same order; past 1,000 rows the rest follows. |
| The company lists browser test | Web CI and the native Finish | WRITE | Compares pages and names with the database. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 11 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The corrected end-to-end test is an existing case of a suite that Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/messages/ar.json` contains `"SHARE_TRIP_LINK": "مشاركة رابط الرحلة مع العميل",`; if so record Already Applied when its Git blob is affc7fbbb60885c234f0115b91c0ffdab6642df3, and otherwise stop and report. Otherwise make exactly these 12 edits (the Arabic names), each matched once, and change nothing else:

   a) immediately after the line

   ```text
       "SEND_QUOTATION": "إرسال عروض الأسعار",
   ```

   insert

   ```text
       "SHARE_TRIP_LINK": "مشاركة رابط الرحلة مع العميل",
   ```

   b) immediately after the line

   ```text
         "supplier_assigned_to_booking_item": "تعيين المورد",
   ```

   insert

   ```text
         "trip_package_saved": "حُفظت باقة رحلة",
         "trip_link_created": "أُنشئ رابط الرحلة",
         "trip_links_stopped": "أُوقفت روابط الرحلة",
   ```

   c) immediately after the line

   ```text
         "quotation_revised": "تعديل عرض السعر",
   ```

   insert

   ```text
         "quotation_line_corrected": "تصحيح بند في عرض السعر",
   ```

   d) immediately after the line

   ```text
         "attribution_click_captured": "تسجيل نقرة الإعلان",
   ```

   insert

   ```text
         "ad_connection_changed": "تغيير ربط Google Ads",
         "ad_account_changed_by_script": "تغيير حساب Google Ads بواسطة برنامج نصي",
         "ad_audience_changed": "تغيير قائمة العملاء في Google Ads",
   ```

   e) immediately after the line

   ```text
         "branch_changed": "تعديل الفرع",
   ```

   insert

   ```text
         "branch_hours_changed": "تعديل مواعيد عمل الفرع",
         "holiday_changed": "تعديل العطلات",
   ```

   f) immediately after the line

   ```text
         "exchange_rate_set": "تحديد سعر الصرف",
   ```

   insert

   ```text
         "money_account_changed": "تعديل حساب نقدية",
         "expense_recorded": "تسجيل مصروف",
         "expense_cancelled": "إلغاء مصروف",
         "work_handed_over": "تسليم العمل",
         "statement_mark_changed": "تعديل علامة كشف الحساب",
   ```

   g) immediately after the line

   ```text
         "finance_approval_result": "نتيجة اعتماد مالي",
   ```

   insert

   ```text
         "hotel_deadline": "موعد نهائي للفندق",
   ```

   h) replace the line

   ```text
         "ticketing_deadline": "موعد إصدار التذكرة"
   ```

   with

   ```text
         "ticketing_deadline": "موعد إصدار التذكرة",
         "lead_received": "فرصة جديدة من نموذج إعلان"
   ```

   i) immediately after the lines

   ```text
         "completed": "تم الصرف",
         "rejected": "مرفوض",
         "cancelled": "ملغى"
   ```

   insert

   ```text
       },
       "expenseCategory": {
         "advertising": "إعلانات",
         "office": "مكتب",
         "bank_fees": "رسوم بنكية",
         "transportation": "انتقالات",
         "utilities": "مرافق",
         "commission": "عمولة",
         "other": "أخرى"
   ```

   j) immediately after the line

   ```text
           "no_segment": "لا توجد تفاصيل طيران بعد",
   ```

   insert

   ```text
           "flights_differ": "رحلات المسافرين في هذه الخدمة مختلفة: راجعها أو احجزها كخدمة منفصلة",
   ```

   k) immediately after the line

   ```text
         "transfer_vehicle_type": "مركبات الانتقال",
   ```

   insert

   ```text
         "expense_category": "بنود المصروفات",
   ```

   l) immediately after the line

   ```text
         "ticketing_deadline": "آخر موعد لإصدار التذاكر",
   ```

   insert

   ```text
         "hotel_option_deadline": "تأكيد غرفة الفندق",
         "hotel_cancellation_deadline": "انتهاء الإلغاء المجاني للفندق",
   ```

   The resulting file's Git blob is affc7fbbb60885c234f0115b91c0ffdab6642df3.

2. Check whether `apps/web/messages/en.json` contains `"SHARE_TRIP_LINK": "Share a trip link with the customer",`; if so record Already Applied when its Git blob is 2d088ad4bd902d7f61e379b1dd9e6191aef42a70, and otherwise stop and report. Otherwise make exactly these 12 edits (the English names), each matched once, and change nothing else:

   a) immediately after the line

   ```text
       "SEND_QUOTATION": "Send quotations",
   ```

   insert

   ```text
       "SHARE_TRIP_LINK": "Share a trip link with the customer",
   ```

   b) immediately after the line

   ```text
         "supplier_assigned_to_booking_item": "Supplier assigned",
   ```

   insert

   ```text
         "trip_package_saved": "Trip package saved",
         "trip_link_created": "Trip link made",
         "trip_links_stopped": "Trip links stopped",
   ```

   c) immediately after the line

   ```text
         "quotation_revised": "Quotation revised",
   ```

   insert

   ```text
         "quotation_line_corrected": "Quotation item corrected",
   ```

   d) immediately after the line

   ```text
         "attribution_click_captured": "Ad click captured",
   ```

   insert

   ```text
         "ad_connection_changed": "Google Ads connection changed",
         "ad_account_changed_by_script": "Google Ads account changed by a script",
         "ad_audience_changed": "Customer list in Google Ads changed",
   ```

   e) immediately after the line

   ```text
         "branch_changed": "Branch changed",
   ```

   insert

   ```text
         "branch_hours_changed": "Branch opening hours changed",
         "holiday_changed": "Holiday changed",
   ```

   f) immediately after the line

   ```text
         "exchange_rate_set": "Exchange rate set",
   ```

   insert

   ```text
         "money_account_changed": "Money account changed",
         "expense_recorded": "Expense recorded",
         "expense_cancelled": "Expense cancelled",
         "work_handed_over": "Work handed over",
         "statement_mark_changed": "Statement mark changed",
   ```

   g) immediately after the line

   ```text
         "finance_approval_result": "Finance approval",
   ```

   insert

   ```text
         "hotel_deadline": "Hotel deadline",
   ```

   h) replace the lines

   ```text
         "supplier_balance": "Supplier balance",
         "ticketing_deadline": "Ticketing deadline"
   ```

   with

   ```text
         "supplier_balance": "Supplier balance",
         "ticketing_deadline": "Ticketing deadline",
         "lead_received": "New lead from an ad form"
   ```

   i) immediately after the lines

   ```text
         "completed": "Completed",
         "rejected": "Rejected",
         "cancelled": "Cancelled"
   ```

   insert

   ```text
       },
       "expenseCategory": {
         "advertising": "Advertising",
         "office": "Office",
         "bank_fees": "Bank fees",
         "transportation": "Transport",
         "utilities": "Utilities",
         "commission": "Commission",
         "other": "Other"
   ```

   j) immediately after the line

   ```text
           "no_segment": "No flight details yet",
   ```

   insert

   ```text
           "flights_differ": "Flights differ between the travellers of this service: check, or book separately",
   ```

   k) immediately after the line

   ```text
         "transfer_vehicle_type": "Transfer vehicles",
   ```

   insert

   ```text
         "expense_category": "Expense categories",
   ```

   l) immediately after the lines

   ```text
         "transfer": "Transfer",
         "ticketing_deadline": "Ticketing deadline",
   ```

   insert

   ```text
         "hotel_option_deadline": "Confirm the hotel room",
         "hotel_cancellation_deadline": "Free hotel cancellation ends",
   ```

   The resulting file's Git blob is 2d088ad4bd902d7f61e379b1dd9e6191aef42a70.

3. Check whether `apps/web/src/lib/crm-params.ts` contains `tasks: ["task_due", "ticketing_deadline", "hotel_option_deadline", "hotel_cancellation_dea`; if so record Already Applied when its Git blob is 38b0bd63e162bb9649477d06414d40134af8e7de, and otherwise stop and report. Otherwise make exactly this one edit (the task view of the agenda), each matched once, and change nothing else:

   a) replace the line

   ```text
     tasks: ["task_due", "ticketing_deadline"],
   ```

   with

   ```text
     tasks: ["task_due", "ticketing_deadline", "hotel_option_deadline", "hotel_cancellation_deadline"],
   ```

   The resulting file's Git blob is 38b0bd63e162bb9649477d06414d40134af8e7de.

4. Check whether `apps/web/src/lib/rows.ts` contains `* between pages) ends the read. A company's own choices are shown, not summed: their reads`; if so record Already Applied when its Git blob is c784db1e21f76ec8d270deb41903033a1703c48a, and otherwise stop and report. Otherwise make exactly these 3 edits (the reader of whole answers), each matched once, and change nothing else:

   a) replace the line

   ```text
    * between pages) ends the read.
   ```

   with

   ```text
    * between pages) ends the read. A company's own choices are shown, not summed: their reads pass `Infinity` as `most`, so
    * a very long list is slow but never closes a page.
   ```

   b) replace the line

   ```text
   export async function everyRow<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
   ```

   with

   ```text
   export async function everyRow<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most = MOST_ROWS): Promise<T[]> {
   ```

   c) replace the line

   ```text
       if (error || count === null || count > MOST_ROWS) throw new Error(`Could not read ${what}`, { cause: error ?? { count } });
   ```

   with

   ```text
       if (error || count === null || count > most) throw new Error(`Could not read ${what}`, { cause: error ?? { count } });
   ```

   The resulting file's Git blob is c784db1e21f76ec8d270deb41903033a1703c48a.

5. Check whether `apps/web/src/lib/rows.test.ts` contains `it("reads past that when the rows are shown, not summed", async () => {`; if so record Already Applied when its Git blob is fa5bcc4a5260824d55bf52cb3334111d7e97bfbc, and otherwise stop and report. Otherwise make exactly this one edit (its unit test), each matched once, and change nothing else:

   a) immediately after the lines

   ```text
       await expect(everyRow("figures", read)).rejects.toThrow("Could not read figures");
       expect(asked).toHaveLength(1);
     });

   ```

   insert

   ```text
     it("reads past that when the rows are shown, not summed", async () => {
       const rows = await everyRow("choices", view(MOST_ROWS + 1).read, Infinity);
       expect(rows).toHaveLength(MOST_ROWS + 1);
       expect(new Set(rows).size).toBe(MOST_ROWS + 1);
     });

   ```

   The resulting file's Git blob is fa5bcc4a5260824d55bf52cb3334111d7e97bfbc.

6. Check whether `apps/web/src/lib/crm.ts` contains `(from, to) => supabase.from("catalog_values").select("catalog_type_code, code, tenant_id,`; if so record Already Applied when its Git blob is 50cd15d2654a4ee89210c1f31b7165f2856a4602, and otherwise stop and report. Otherwise make exactly these 5 edits (the reads of the choices), each matched once, and change nothing else:

   a) replace the lines

   ```text
     const { data, error } = await (await database())
       .from("catalog_values")
       .select("catalog_type_code, code, tenant_id, sort_order, is_active")
       .in("catalog_type_code", types);
     if (error) fail("the catalog", error);
     return orderedCodes(data, types);
   ```

   with

   ```text
     const supabase = await database();
     const rows = await everyRow(
       "the catalog",
       (from, to) => supabase.from("catalog_values").select("catalog_type_code, code, tenant_id, sort_order, is_active", { count: "exact" }).in("catalog_type_code", types).order("id").range(from, to),
       Infinity,
     );
     return orderedCodes(rows, types);
   ```

   b) replace the line

   ```text
   /** Every choice of the lists a company can word itself, in its own order. */
   ```

   with

   ```text
   /** Every choice of the lists a company can word itself, in its own order, read whole: a part would hide a list. */
   ```

   c) replace the line

   ```text
       supabase.rpc("list_values"),
   ```

   with

   ```text
       everyRow(
         "the lists",
         (from, to) => supabase.rpc("list_values", undefined, { count: "exact" }).order("list_code").order("sort_order").order("label").order("code").range(from, to),
         Infinity,
       ),
   ```

   d) replace the line

   ```text
     if (values.error || builtIn.error) fail("the lists", values.error || builtIn.error);
   ```

   with

   ```text
     if (builtIn.error) fail("the lists", builtIn.error);
   ```

   e) replace the line

   ```text
     return values.data.flatMap((v) =>
   ```

   with

   ```text
     return values.flatMap((v) =>
   ```

   The resulting file's Git blob is 50cd15d2654a4ee89210c1f31b7165f2856a4602.

7. Check whether `apps/web/src/lib/company-names.ts` contains `import { everyRow } from "./rows";`; if so record Already Applied when its Git blob is ce0e52c0a43db066af3bc39a53f5a309b6f62027, and otherwise stop and report. Otherwise make exactly these 2 edits (the read of the names a company gave), each matched once, and change nothing else:

   a) immediately after the line

   ```text
   import { COMPANY_LISTS, type CompanyNames, companyNamesOf, withCompanyNames } from "./labels";
   ```

   insert

   ```text
   import { everyRow } from "./rows";
   ```

   b) replace the lines

   ```text
     const { data, error } = await session.supabase.from("catalog_values").select("catalog_type_code, code, label, tenant_id").in("catalog_type_code", Object.keys(COMPANY_LISTS));
     if (error) throw new Error("Could not read the list names", { cause: error });
     return companyNamesOf(data);
   ```

   with

   ```text
     const rows = await everyRow(
       "the list names",
       (from, to) =>
         session.supabase
           .from("catalog_values")
           .select("catalog_type_code, code, label, tenant_id", { count: "exact" })
           .in("catalog_type_code", Object.keys(COMPANY_LISTS))
           .order("id")
           .range(from, to),
       Infinity,
     );
     return companyNamesOf(rows);
   ```

   The resulting file's Git blob is ce0e52c0a43db066af3bc39a53f5a309b6f62027.

8. Check whether `apps/web/src/lib/labels.ts` contains `* may stand here one version before the database has it, so its page and its names are rea`; if so record Already Applied when its Git blob is 65342d205faabab243a5641e40f88e615c47c93a, and otherwise stop and report. Otherwise make exactly these 2 edits (the lists a company may word itself), each matched once, and change nothing else:

   a) replace the line

   ```text
    * The database decides which they are (catalog_types.ownership_type); e2e/control.spec.ts holds the two together.
   ```

   with

   ```text
    * The database decides which they are (catalog_types.ownership_type); e2e/control.spec.ts holds the two together. A list
    * may stand here one version before the database has it, so its page and its names are ready; until then it is not shown.
   ```

   b) immediately after the line

   ```text
     pilgrimage_category: "pilgrimageCategory",
   ```

   insert

   ```text
     expense_category: "expenseCategory",
   ```

   The resulting file's Git blob is 65342d205faabab243a5641e40f88e615c47c93a.

9. Check whether `apps/web/src/app/[locale]/app/admin/lists/page.tsx` contains `{(Object.keys(COMPANY_LISTS) as CompanyList[]).filter((code) => values.some((v) => v.list`; if so record Already Applied when its Git blob is fa7b6f2739f96d81ac207452f932a3269b5d4ad4, and otherwise stop and report. Otherwise make exactly these 2 edits (the page of those lists), each matched once, and change nothing else:

   a) replace the line

   ```text
             {(Object.keys(COMPANY_LISTS) as CompanyList[]).map((code) => (
   ```

   with

   ```text
             {(Object.keys(COMPANY_LISTS) as CompanyList[]).filter((code) => values.some((v) => v.list === code)).map((code) => (
   ```

   b) immediately after the line

   ```text
     const values = all.filter((v) => v.list === list);
   ```

   insert

   ```text
     if (values.length === 0) notFound();
   ```

   The resulting file's Git blob is fa7b6f2739f96d81ac207452f932a3269b5d4ad4.

10. Check whether `apps/web/e2e/control.spec.ts` contains `/** The lists the database lets a company change. The app may know one more, a version ahe`; if so record Already Applied when its Git blob is f47a994a47dd9d11001a626d549eb723737f5d4a, and otherwise stop and report. Otherwise make exactly these 5 edits (the browser test of those lists), each matched once, and change nothing else:

   a) replace the lines

   ```text
   test("the lists a company may word itself are the ones the database lets it change", () => {
     const lists = sql("select code from public.catalog_types where ownership_type = 'tenant_extendable_system' and is_active").split(/\r?\n/).sort();
     expect(Object.keys(COMPANY_LISTS).sort()).toEqual(lists);
   ```

   with

   ```text
   /** The lists the database lets a company change. The app may know one more, a version ahead, and then does not show it. */
   const changeable = () => sql("select code from public.catalog_types where ownership_type = 'tenant_extendable_system' and is_active").split(/\r?\n/).sort();

   test("every list the database lets a company change has a page and a name", () => {
     const lists = changeable();
     expect(lists.length).toBeGreaterThan(7);
     expect(lists.filter((code) => !Object.hasOwn(COMPANY_LISTS, code))).toEqual([]);
     // The one list named a version early.
     expect(Object.keys(COMPANY_LISTS).filter((code) => !lists.includes(code) && code !== "expense_category")).toEqual([]);
     for (const messages of [en, ar]) expect(lists.filter((code) => !Object.hasOwn(messages.Lists.list, code))).toEqual([]);
   ```

   b) immediately after the lines

   ```text
       `update public.catalog_values v set label = b.label from public.catalog_values b where v.tenant_id = '${tenant}' and b.tenant_id is null and v.catalog_type_code = 'lead_source' and b.catalog_type_code = v.catalog_type_code and b.code = v.code and v.code = '${builtIn}'`,
     );
   ```

   insert

   ```text
     // More choices than the API answers at once: a thousand retired tags, then one in use. What comes after them still shows.
     sql(
       `insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system) select '${tenant}', 'record_tag', 'old_' || n, case n when 1001 then 'Newest tag' else 'Old tag ' || n end, 0, n = 1001, false from generate_series(1, 1001) n on conflict do nothing`,
     );
   ```

   c) replace the line

   ```text
     await test.step("the eight lists", async () => {
   ```

   with

   ```text
     await test.step("exactly the lists the database lets a company change", async () => {
   ```

   d) replace the line

   ```text
       await expect(page.locator("a[data-list]")).toHaveCount(Object.keys(COMPANY_LISTS).length);
   ```

   with

   ```text
       await expect(page.locator("a[data-list]").first()).toBeVisible();
       expect((await page.locator("a[data-list]").evaluateAll((all) => all.map((a) => a.getAttribute("data-list")))).sort()).toEqual(changeable());
   ```

   e) immediately after the line

   ```text
       expect(list).not.toContain(renamed);
   ```

   insert

   ```text
     });

     await test.step("a choice past the first thousand is offered by its name", async () => {
       await page.goto("/en/app/segments");
       await expect(page.locator('label:has(input[name="tag"][value="old_1001"])')).toHaveText("Newest tag");
       await expect(page.locator('input[name="tag"][value="old_1"]')).toHaveCount(0);
   ```

   The resulting file's Git blob is f47a994a47dd9d11001a626d549eb723737f5d4a.

11. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-379: Names for the coming database steps.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the Arabic names. `check: blob apps/web/messages/ar.json affc7fbbb60885c234f0115b91c0ffdab6642df3`
- [x] Accepted content: the English names. `check: blob apps/web/messages/en.json 2d088ad4bd902d7f61e379b1dd9e6191aef42a70`
- [x] Accepted content: the task view of the agenda. `check: blob apps/web/src/lib/crm-params.ts 38b0bd63e162bb9649477d06414d40134af8e7de`
- [x] Accepted content: the reader of whole answers. `check: blob apps/web/src/lib/rows.ts c784db1e21f76ec8d270deb41903033a1703c48a`
- [x] Accepted content: its unit test. `check: blob apps/web/src/lib/rows.test.ts fa5bcc4a5260824d55bf52cb3334111d7e97bfbc`
- [x] Accepted content: the reads of the choices. `check: blob apps/web/src/lib/crm.ts 50cd15d2654a4ee89210c1f31b7165f2856a4602`
- [x] Accepted content: the read of the names a company gave. `check: blob apps/web/src/lib/company-names.ts ce0e52c0a43db066af3bc39a53f5a309b6f62027`
- [x] Accepted content: the lists a company may word itself. `check: blob apps/web/src/lib/labels.ts 65342d205faabab243a5641e40f88e615c47c93a`
- [x] Accepted content: the page of those lists. `check: blob apps/web/src/app/[locale]/app/admin/lists/page.tsx fa7b6f2739f96d81ac207452f932a3269b5d4ad4`
- [x] Accepted content: the browser test of those lists. `check: blob apps/web/e2e/control.spec.ts f47a994a47dd9d11001a626d549eb723737f5d4a`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The root package manifest is unchanged. `check: same package.json @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The root lockfile is unchanged. `check: same package-lock.json @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @270d98fdc584614692dc62bb6fe6c71ec9e8fab6`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 354 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2027-01-02 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 and every source anchor matched there; Draft allocated as 1c0870c and approved as f0d9fc0 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob affc7fbbb60885c234f0115b91c0ffdab6642df3 (31 insertions, 1 deletions).
- Step 3 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 2d088ad4bd902d7f61e379b1dd9e6191aef42a70 (31 insertions, 1 deletions).
- Step 4 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob 38b0bd63e162bb9649477d06414d40134af8e7de (1 insertions, 1 deletions).
- Step 5 Applied: `apps/web/src/lib/rows.ts` edited exactly as the step states; blob c784db1e21f76ec8d270deb41903033a1703c48a (4 insertions, 3 deletions).
- Step 6 Applied: `apps/web/src/lib/rows.test.ts` edited exactly as the step states; blob fa5bcc4a5260824d55bf52cb3334111d7e97bfbc (6 insertions, 0 deletions).
- Step 7 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob 50cd15d2654a4ee89210c1f31b7165f2856a4602 (15 insertions, 10 deletions).
- Step 8 Applied: `apps/web/src/lib/company-names.ts` edited exactly as the step states; blob ce0e52c0a43db066af3bc39a53f5a309b6f62027 (13 insertions, 3 deletions).
- Step 9 Applied: `apps/web/src/lib/labels.ts` edited exactly as the step states; blob 65342d205faabab243a5641e40f88e615c47c93a (3 insertions, 1 deletions).
- Step 10 Applied: `apps/web/src/app/[locale]/app/admin/lists/page.tsx` edited exactly as the step states; blob fa7b6f2739f96d81ac207452f932a3269b5d4ad4 (2 insertions, 1 deletions).
- Step 11 Applied: `apps/web/e2e/control.spec.ts` edited exactly as the step states; blob f47a994a47dd9d11001a626d549eb723737f5d4a (23 insertions, 5 deletions).
- Step 12 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2027-01-02 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-379 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), with the owner words of 2027-01-02 (staged release, SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5). Exact Draft SHA-256 06981A1766471462715555A1436D2A6F9705766C1199FBEDEEBFC4CA666FC03D, Git blob bf2085361e1eb89d1ae1985072eae5d21a6e24e3, baseline 270d98fdc584614692dc62bb6fe6c71ec9e8fab6. No migration, no Primary write, no Gate 2; the release has its own record. Decided 2027-01-02 02:35 Cairo by Claude main claude-opus-5-6; never typed by the owner. Workbench record GATE1-SPEC-379-DELEGATED.md, SHA-256 45B8D5DCEDC771741A496BCEA630639D5FBE1A8AF88B52376E20588E48684068. Immediately before allocation the hash, the Draft blob bf2085361e1eb89d1ae1985072eae5d21a6e24e3, all 10 source anchors, the baseline HEAD 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 against refreshed origin/main 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 1c0870c. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 06981A1766471462715555A1436D2A6F9705766C1199FBEDEEBFC4CA666FC03D, allocated blob bf2085361e1eb89d1ae1985072eae5d21a6e24e3, the ten changed web files (each Git blob equal to the Draft's), the 14 unchanged files and the declared scope verified; the guards and the apps/web npm commands (clean install, lint, typecheck, unit tests, knip, build and the Playwright e2e suite) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db203 (database id 7726003186349219872) from a clean clone at 529c53a72fc0a5451456d80ff451ba17c97b507a, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 309 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt 341749b369ffcbc0e9a5ab138ca843c0c0d12ec232a6c6a0312009c37e7bccd9, finishHead 529c53a72fc0a5451456d80ff451ba17c97b507a, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 341749b369ffcbc0e9a5ab138ca843c0c0d12ec232a6c6a0312009c37e7bccd9 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 (SPEC-378 Complete and released).

Authority: DELEGATED under the owner's delegation and AFK Mode, answered by the constitution; never typed by the owner. No Gate 2 is needed: nothing is written to Primary. This contract grants nothing beyond the following owner's words:

- 2027-01-02 (Cairo), Workbench `data/records/batch6/owner-words/owner-2027-01-02-staged-release.md`, SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5: the staged release, starting with this change, only when its exact version, native release gate, integrity check, recovery and post-release verification are satisfied
- 2026-12-31 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-31-continuity.md`, SHA-256 580AD3D0CDDEA8E70AD603378E7FA28423D4E11B4C42A6B7C18FB17AF721CBAB: continue already authorized work without routine approvals; actual release stays apart from preparation
- 2026-12-30 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-30-phase8-10-delegation.md`, SHA-256 5D62D91249D6043192997B6D0F0C7B2D9DD436429DD2A4F3B969BEEAE72ECB6A: continue the CRM plan and resolve the existing old-app compatibility failures; no release without its own requirements being met
- 2026-12-30 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-30-step2-third-review-only.md`, SHA-256 AB08D6AB2C23EC967AFC1101FEAE4E10FC353A0BDC126612A7437D4721AAA44C: the six old-app compatibility failures are real open obligations
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 names SPEC-379 (`git grep`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/words-first/checks/words4` and `data/records/batch6/fe4/upgrade-rehearsal/RECORD.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/messages/ar.json` | `c9806655da1b180ac6dc68cc8ca8e3d08b0095d2` |
| `apps/web/messages/en.json` | `5627d49ada31d60ca0fec940716fbe9f514212e3` |
| `apps/web/src/lib/crm-params.ts` | `856b456e830d14406991bc46fb008dd58c9b58f2` |
| `apps/web/src/lib/rows.ts` | `dd1336501946baed522b655ffea94c914dc47548` |
| `apps/web/src/lib/rows.test.ts` | `1fd1422a77072082f8a53774179e90a0484ecfc2` |
| `apps/web/src/lib/crm.ts` | `ca613ef8b24042fb078c4c7dd0911753b4cdf157` |
| `apps/web/src/lib/company-names.ts` | `be7b2662263b32c89f9efc93f44bcf9c5e7c62ca` |
| `apps/web/src/lib/labels.ts` | `86a123256615487cc83bda6cd753ede8dc542045` |
| `apps/web/src/app/[locale]/app/admin/lists/page.tsx` | `df32670abdd3996ac5a52d2fb430ce863c5689ef` |
| `apps/web/e2e/control.spec.ts` | `882e564abf2e8b91618141b3fb69e3f0709365f6` |
