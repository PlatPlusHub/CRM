# Change Request — SPEC-367
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[ ] Complete
[x] Cancelled

## Objective

Give staff the screens for the finance, agenda, marketing and settings functions that SPEC-365 and SPEC-366 already released in the database, as one application-only change of 91 paths under `apps/web/` (46 changed, 45 new, none deleted). It adds:

- an agenda of everything with a date, a visa board, a departure checklist on each booking, birthday wishes, and a choice of reminders for each person;
- an instalment plan and a cancellation settlement on a booking, a daily cash page by branch and currency, margins by booking, supplier, seller or month, customer and supplier statements with a running balance, monthly sales targets, and quotation renewal;
- customer groups chosen by saved rules, and a report of which lead sources become paid bookings;
- company settings (logo, licence number, reminder days) and Hajj and Umrah price caps for those who may manage them;
- printed quotations, invoices and receipts with the company letterhead and the amount in words;
- links that open WhatsApp with a ready text that the person reads and sends;
- the remembered language sent once: the proxy could send the same cookie twice when a second passed between two copies of a response;
- a CSV export on the record lists and the reports, a workspace with live figures, a list of first steps for a new company, and an app that can be installed from the browser.

No `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

The owner asked on 2026-12-19 for reminders of passport and visa expiry, a Hajj and Umrah price cap check, supplier statements, a daily cash close, a day agenda and WhatsApp messaging before the hosted launch, then asked for more features that are worth their cost and kept simple, and ordered the work to go ahead. SPEC-365 and SPEC-366 released the database part. Without these screens no member of staff can use it.

## Risks

- Size: 91 paths. Each changed file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (149aa1600efd83898be37b53e9fc2dad11d0c33c).
- Security boundary: every read and write runs as the signed-in person through the released functions, views and row security; the application holds no service key. A hidden control is a convenience only: the database refuses the same act. An export runs the read of its page as the same person, and an end-to-end test compares a seller's file with that seller's own rows.
- Personal data leaves the application when a person exports a list or opens WhatsApp. An export holds only rows that person already sees. A WhatsApp link opens on the person's device with a text and the customer's number, the application sends nothing by itself, and there is no WhatsApp integration or key.
- Money figures: the application adds no accounting rule. Amounts, balances, settlements and margins come from the released functions; the screens format them and split an instalment plan, with unit tests on the split and the sums.
- Disclosed limit: nothing in the database marks an invoice as overdue, so the overdue filter and figure mean past the due date and unpaid. A mobile number added later as a contact does not reach the customer's main phone; the customer page falls back to it, and the database correction belongs to the next CRM database contract.
- Disclosed limit: in the earlier failed run the document page's read passed the database's 8 second limit twice. Its statement runs in 27 ms on average but takes 220 to 400 ms to plan, because the document access rules nest; the page then shows its error state and writes nothing. The rules are database work and belong to the next CRM database contract.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do were run again on this exact tree, its production build and the full local stack: 26 of 26 checks of the `user-security` function and 30 of 30 browser checks (Workbench `data/records/batch6/fe4/spec367/runtime/proto367-account-security.log`).

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-365 and SPEC-366 (the released functions these screens call), SPEC-363 (themes, Help and controls that match the permissions), SPEC-356 (account control) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-367-company-screens-for-agenda-finance-marketing-and-settings.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/tasks.spec.ts`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/page.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/customers/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/page.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/leads/page.tsx`
- `apps/web/src/app/[locale]/app/my-sales/export/route.ts`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/statements/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/page.tsx`
- `apps/web/src/app/[locale]/app/team-sales/export/route.ts`
- `apps/web/src/app/[locale]/app/team-sales/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/finance.ts`
- `apps/web/src/components/app/page.tsx`
- `apps/web/src/components/app/sections.ts`
- `apps/web/src/components/crm/finance-forms.tsx`
- `apps/web/src/components/crm/finance-list.tsx`
- `apps/web/src/components/crm/sales-period.tsx`
- `apps/web/src/components/crm/search-form.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/components/ui/dropdown-menu.tsx`
- `apps/web/src/components/ui/native-select.tsx`
- `apps/web/src/help/ar.ts`
- `apps/web/src/help/en.ts`
- `apps/web/src/help/guide.test.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-params.test.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/sales.test.ts`
- `apps/web/src/lib/sales.ts`
- `apps/web/src/proxy.ts`
- `apps/web/e2e/agenda.spec.ts`
- `apps/web/e2e/company.spec.ts`
- `apps/web/src/app/[locale]/app/agenda/page.tsx`
- `apps/web/src/app/[locale]/app/cash/export/route.ts`
- `apps/web/src/app/[locale]/app/cash/page.tsx`
- `apps/web/src/app/[locale]/app/conversion/export/route.ts`
- `apps/web/src/app/[locale]/app/conversion/page.tsx`
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`
- `apps/web/src/app/[locale]/app/margins/export/route.ts`
- `apps/web/src/app/[locale]/app/margins/page.tsx`
- `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/segments/[id]/export/route.ts`
- `apps/web/src/app/[locale]/app/segments/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/segments/page.tsx`
- `apps/web/src/app/[locale]/app/statements/[party]/[id]/export/route.ts`
- `apps/web/src/app/[locale]/app/statements/[party]/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/targets/page.tsx`
- `apps/web/src/app/actions/settings.ts`
- `apps/web/src/app/icons/[name]/route.ts`
- `apps/web/src/app/manifest.ts`
- `apps/web/src/components/app/module-cards.tsx`
- `apps/web/src/components/app/setup-checklist.tsx`
- `apps/web/src/components/app/today-block.tsx`
- `apps/web/src/components/crm/agenda-list.tsx`
- `apps/web/src/components/crm/booking-money-forms.tsx`
- `apps/web/src/components/crm/departure-checklist.tsx`
- `apps/web/src/components/crm/letterhead.tsx`
- `apps/web/src/components/crm/profit.tsx`
- `apps/web/src/components/crm/segment-criteria.ts`
- `apps/web/src/components/crm/segment-forms.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/components/crm/step-nav.tsx`
- `apps/web/src/components/crm/visa-board.tsx`
- `apps/web/src/components/crm/whatsapp-menu.tsx`
- `apps/web/src/components/crm/whatsapp.tsx`
- `apps/web/src/lib/amount-words.test.ts`
- `apps/web/src/lib/amount-words.ts`
- `apps/web/src/lib/app-icon.tsx`
- `apps/web/src/lib/csv-export.ts`
- `apps/web/src/lib/instalments.test.ts`
- `apps/web/src/lib/instalments.ts`
- `apps/web/src/lib/setup.test.ts`
- `apps/web/src/lib/setup.ts`
- `apps/web/src/lib/whatsapp.test.ts`
- `apps/web/src/lib/whatsapp.ts`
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

Pass 1 Design: 91 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in the Workbench sandbox and consolidated in an isolated clone at 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255. Each screen reads and writes only through the released functions, views and row security as the signed-in person. The new screens reuse the page frame, lists, forms, period bar and CSV text that the application already has. The app icons are drawn in code from the mark of the existing icon, so the contract carries text only.

Pass 2 Adversarial Review: A permission gate on each export route was rejected: row security already limits the page and the file to the same rows, and a second rule could drift from it; an end-to-end test proves the equality. A new browser package for spreadsheets, charts or messages was rejected: CSV opens in Excel, and the installed packages are enough. Sending WhatsApp messages from the server was rejected: it needs a paid integration and a key, which are the owner's choice. A separate customer payments export was rejected: there is no such list, and the daily cash export holds the receipts. An offline mode was rejected: the installed app needs only a manifest and icons, and stored customer data on a device would be a new exposure. Writing an overdue state into invoices was rejected here: it is a database change. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-21. In the isolated clone at 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 carrying this exact payload (tree 149aa1600efd83898be37b53e9fc2dad11d0c33c), on the local stack in the Web CI form: lint, type check, Vitest (320 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 290 of 290 with zero axe violations (Workbench `data/records/batch6/fe4/spec367/runtime/proto367-checks.log`). An earlier run on tree c83d5139 passed 287 and failed 3 (`runtime/proto367-checks-1-failed.log`): a language cookie sent twice, a real defect, fixed in `apps/web/src/proxy.ts`; and two timeouts, `tasks.spec.ts:83` at 390 px and `stewards.spec.ts:66` on the desktop. All three pass here with their tests unchanged. The cause of the two timeouts is unproven: with every processor busy both still pass three times of three, in about twice the time (`runtime/load-test.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-367; selected: screens for the released agenda, finance, marketing and settings functions, with exports, branded documents, WhatsApp links, setup steps and an installable app, as one application-only change of 91 paths, with no database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| New agenda, daily cash, margins, statements, targets, customer group, lead conversion and receipt screens | Staff whose keys open each section | WRITE | The menu and each page follow the person's permission keys; the database refuses the rest. 290 end-to-end tests pass on this tree. |
| Workspace, bookings, customers, invoices, leads, quotations, refunds, supplier payments, sales and settings screens | Current CRM users on phone and desktop | WRITE | The released actions stay; the end-to-end cases of the baseline pass on this tree. |
| CSV exports | Staff who may read the list | WRITE | Each runs the read of its page as the same person; a seller's file equals that seller's own rows in an end-to-end test. |
| Select component | Every form that uses it | WRITE | A refused form keeps the chosen value; the form cases of the baseline pass. |
| Install manifest and icons | Browsers that offer to install the app | WRITE | Public files without company or customer data; no worker stores pages on the device. |
| Help guide and messages | Arabic and English users | WRITE | Each menu section has a Help topic, checked by a unit test in both languages. |
| Sign-in, session and account-security flows | Every user; the company admin's account controls | UNAFFECTED | The session code is unchanged; the proxy change touches only the language cookie; 26 of 26 and 30 of 30 rig checks pass on this tree. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 92 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The new end-to-end and unit tests are more cases in the existing suites, which Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/e2e/staff.ts` contains `type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter";`; if so record Already Applied when its Git blob is 461ca47d05512f3ba3be77ac2362b3038a9f02db, and otherwise stop and report. Otherwise make exactly this one edit (the end-to-end staff accounts), each matched once, and change nothing else:

   a) replace the line
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director";
   ```
   with
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter";
   ```

   The resulting file's Git blob is 461ca47d05512f3ba3be77ac2362b3038a9f02db.

2. Check whether `apps/web/e2e/tasks.spec.ts` contains `import ar from "../messages/ar.json";`; if so record Already Applied when its Git blob is b98bccdb4c927eaa1116264c225aeeba303eb690, and otherwise stop and report. Otherwise make exactly these 2 edits (the menu and task counter end-to-end tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { expect, type Page, test } from "./fixtures";
   ```
   insert
   ```text
   import ar from "../messages/ar.json";
   ```

   b) immediately after the line
   ```text
       expect(overflow).toBeLessThanOrEqual(0);
   ```
   insert
   ```text

       // The tasks and their count keep their place in the menu; on a phone the agenda is one tap away under "More".
       const nav = (locale === "ar" ? ar : en).Nav;
       const menu = page.getByRole("navigation", { name: nav.label, exact: true });
       const tasks = menu.locator(`a[href="/${locale}/app/tasks"]`);
       await expect(tasks).toBeInViewport({ ratio: 1 });
       await expect(tasks).toContainText(new RegExp(`(^|\\D)${openTasksOf(userId("seller"))}(\\D|$)`));
       const phone = (page.viewportSize()?.width ?? 0) < 768;
       if (phone) await menu.getByTestId("nav-more").click();
       const agenda = (phone ? page.getByRole("dialog", { name: nav.more }) : menu).locator(`a[href="/${locale}/app/agenda"]`);
       await expect(agenda).toBeInViewport({ ratio: 1 });
       await agenda.click();
       await expect(page).toHaveURL(new RegExp(`/${locale}/app/agenda$`));
   ```

   The resulting file's Git blob is b98bccdb4c927eaa1116264c225aeeba303eb690.

3. Check whether `apps/web/messages/ar.json` contains `"payments": {`; if so record Already Applied when its Git blob is e5d50b025201fae6964ca71d327eddd3eb5f0ff8, and otherwise stop and report. Otherwise make exactly these 14 edits (the Arabic messages of the new and changed screens), each matched once, and change nothing else:

   a) replace the lines
   ```text
       "modulesEmpty": "لا يملك دورك أي وحدات بعد. اطلب الصلاحية من المسؤول.",
       "permissions": "{count, plural, zero {لا صلاحيات} one {صلاحية واحدة} two {صلاحيتان} few {# صلاحيات} many {# صلاحية} other {# صلاحية}}",
   ```
   with
   ```text
       "modulesEmpty": "لا يملك دورك أي وحدات بعد. اطلب الصلاحية من المسؤول.",
   ```

   b) replace the line
   ```text
       "teamSales": "مبيعات الفريق"
   ```
   with
   ```text
       "teamSales": "مبيعات الفريق",
       "targets": "أهداف المبيعات",
       "cash": "النقدية اليومية",
       "margins": "هوامش الربح",
       "agenda": "الأجندة",
       "conversion": "مصادر الفرص",
       "segments": "مجموعات العملاء"
   ```

   c) replace the line
   ```text
           "noCurrency": "لم تُحدَّد عملة الشركة بعد، لذلك لا يمكن حفظ المبالغ. اطلب من دعم ORVION تحديدها."
   ```
   with
   ```text
           "noCurrency": "لم تُحدَّد عملة الشركة بعد، لذلك لا يمكن حفظ المبالغ. اطلب من دعم ORVION تحديدها.",
           "priceCap": "الحد الأقصى لسعر الحج أو العمرة لا يسمح بهذا البند. اختر الفئة، وسعر وحدة لا يتجاوز الحد الأقصى لها."
   ```

   d) replace the lines
   ```text
         "lead_reassigned": "إعادة إسناد عميل محتمل",
         "lead_sla_warning": "تحذير مهلة عميل محتمل",
   ```
   with
   ```text
         "lead_reassigned": "إعادة إسناد فرصة",
         "lead_sla_warning": "تحذير مهلة فرصة",
   ```

   e) replace the line
   ```text
         "premium": "مميز"
   ```
   with
   ```text
         "premium": "مميز",
         "vip": "كبار الشخصيات"
   ```

   f) replace the lines
   ```text
         "vip": "كبار العملاء"
       }
   ```
   with
   ```text
         "vip": "كبار العملاء"
       },
       "exportCsv": "تصدير CSV"
   ```

   g) replace the lines
   ```text
       "boardTitle": "مسار عروض الأسعار",
       "print": "طباعة"
   ```
   with
   ```text
       "boardTitle": "مسار عروض الأسعار",
       "print": "طباعة",
       "renew": "تمديد الصلاحية",
       "renewUntil": "آخر يوم الجديد",
       "renewHint": "تبقى الأسعار كما هي. تنتهي بنهاية هذا اليوم بتوقيت القاهرة، ويجب أن يكون بعد التاريخ الحالي.",
       "category": "فئة الحج أو العمرة",
       "noCategory": "دون فئة",
       "capHint": "أعلى سعر للوحدة اليوم: {caps}"
   ```

   h) immediately after the lines
   ```text
           "permit_reference": "مرجع التصريح"
         }
   ```
   insert
   ```text
       },
       "payments": {
         "title": "جدول الدفعات",
         "none": "لا فواتير لهذا الحجز بعد.",
         "invoice": "الفاتورة",
         "due": "الاستحقاق",
         "noDue": "بلا تاريخ استحقاق",
         "total": "الإجمالي",
         "paid": "المدفوع",
         "outstanding": "المتبقي",
         "status": "الحالة",
         "plan": "إنشاء خطة أقساط ({currency})",
         "planHint": "يجب أن يساوي مجموع الأقساط سعر الحجز {price}. كل قسط يصبح فاتورة صادرة بتاريخ استحقاقه.",
         "count": "عدد الأقساط",
         "first": "أول استحقاق",
         "split": "تقسيم شهري متساوٍ",
         "dueOf": "استحقاق القسط {number}",
         "amountOf": "مبلغ القسط {number}",
         "addRow": "إضافة قسط",
         "removeRow": "حذف القسط {number}",
         "left": "متبقٍ {amount} لم يُوزَّع.",
         "over": "الأقساط تزيد {amount} على سعر الحجز.",
         "matches": "مجموع الأقساط {price}.",
         "sameDay": "قسطان لهما تاريخ استحقاق واحد. اجعل لكل قسط تاريخه.",
         "create": "إصدار الأقساط"
       },
       "settlement": {
         "title": "الخدمات الملغاة",
         "cancel": "إلغاء مع الاسترداد",
         "settle": "تسجيل المبالغ المستردة",
         "customerRefund": "المبلغ المسترد للعميل ({currency})",
         "supplierRefund": "المبلغ المسترد من {supplier} ({currency})",
         "upTo": "بحد أقصى {amount}. اكتب 0 إذا لم يُسترد شيء.",
         "keeps": "تحتفظ الشركة بمبلغ {amount}.",
         "loses": "تخسر الشركة {amount}.",
         "refundReason": "سبب الاسترداد",
         "hint": "يُسجَّل كل استرداد كطلب ويبقى محتاجًا إلى اعتماده.",
         "customerBack": "المسترد للعميل",
         "supplierBack": "المسترد من المورد",
         "penalty": "غرامة المورد",
         "result": "ما احتفظت به الشركة"
       },
       "checklist": {
         "title": "قائمة مراجعة المغادرة",
         "empty": "لا شيء للمراجعة بعد. أضف الخدمات والمسافرين أولًا.",
         "ready": "كل شيء جاهز للمغادرة.",
         "open": "{count, plural, one {بند واحد يحتاج إلى متابعة.} two {بندان يحتاجان إلى متابعة.} few {# بنود تحتاج إلى متابعة.} many {# بندًا يحتاج إلى متابعة.} other {# بند يحتاج إلى متابعة.}}",
         "ok": "جاهز",
         "check": {
           "passport": "جواز السفر",
           "visa": "التأشيرة",
           "ticket": "التذكرة",
           "balance": "الرصيد"
         },
         "reason": {
           "not_visible": "ليست لديك صلاحية رؤية جواز سفر هذا المسافر",
           "missing": "رقم جواز السفر أو تاريخ انتهائه غير مسجل",
           "no_return_date": "أضف تاريخ العودة لمراجعة جواز السفر",
           "expires_early": "ينتهي قبل مرور ستة أشهر على العودة",
           "no_passenger": "لم يُحدد مسافر",
           "no_application": "لا يوجد طلب تأشيرة بعد",
           "expires_before_travel": "تنتهي التأشيرة قبل الرحلة",
           "awaiting_issue": "تم التقديم وفي انتظار التأشيرة",
           "not_submitted": "لم تُقدَّم بعد",
           "no_ticket": "لا يوجد رقم تذكرة بعد",
           "no_segment": "لا توجد تفاصيل طيران بعد",
           "outstanding": "لم يُسدد بعد",
           "no_invoice": "لا توجد فاتورة بعد"
         }
   ```

   i) replace the lines
   ```text
         "system_administrator": "مسؤول النظام"
       }
   ```
   with
   ```text
         "system_administrator": "مسؤول النظام"
       },
       "save": "حفظ",
       "saved": "تم الحفظ.",
       "reminders": "تذكيراتي",
       "remindersHint": "اختر ما يذكّرك به التطبيق. يغيّر هذا إشعاراتك أنت فقط.",
       "reminder": {
         "passport_expiry": "جواز سفر يقترب انتهاؤه",
         "document_expiry": "مستند يقترب انتهاؤه",
         "payment_due": "دفعة عميل يقترب موعدها",
         "ticketing_deadline": "موعد إصدار التذاكر يقترب",
         "quotation_expiry": "عرض سعر يقترب انتهاؤه"
       },
       "companySettings": "إعدادات الشركة",
       "companySettingsHint": "تسري على كل الزملاء وعلى المستندات التي تطبعها.",
       "logo": "الشعار على المستندات المطبوعة",
       "logoHint": "اختر من الصور المرفوعة في المستندات كصورة أو ملف آخر. لا تظهر الصور السرية.",
       "logoNone": "بدون شعار، اطبع اسم الشركة",
       "logoCurrent": "احتفظ بالشعار الحالي",
       "licence": "رقم ترخيص السياحة",
       "expiryDays": "الأيام قبل انتهاء الجواز أو المستند",
       "expiryDaysHint": "كم يومًا قبل الموعد يصل التذكير.",
       "paymentDays": "الأيام قبل موعد الدفعة",
       "quotationDays": "الأيام قبل انتهاء عرض السعر",
       "caps": "الحد الأقصى لأسعار الحج والعمرة",
       "capsHint": "أعلى سعر مسموح به لكل فئة في الموسم. تُرفض بنود عروض الأسعار التي تتجاوزه. وما دام لا يوجد حد سارٍ، فلا يُفحص أي بند.",
       "capsNone": "لا يوجد حد أقصى للأسعار بعد.",
       "capsList": "حدود الأسعار",
       "capService": "الخدمة",
       "capCategory": "الفئة",
       "capSeason": "الموسم",
       "capAmountIn": "أعلى سعر ({currency})",
       "capFrom": "أول يوم",
       "capTo": "آخر يوم",
       "capSource": "المصدر الرسمي",
       "capSourceHint": "قرار الوزارة أو منشورها الذي حدّد السعر.",
       "capAdd": "إضافة حد أقصى",
       "capEnd": "إيقاف",
       "capEnded": "انتهى",
       "capNoCurrency": "حدّد عملة الشركة قبل إضافة حدود الأسعار."
   ```

   j) replace the lines
   ```text
       "leadsTitle": "العملاء المحتملون المفتوحون حسب المرحلة",
       "leadsCaption": "العملاء المحتملون الجاري العمل عليهم، حسب مرحلتهم.",
       "leadsEmpty": "لا يوجد عملاء محتملون مفتوحون.",
   ```
   with
   ```text
       "leadsTitle": "الفرص المفتوحة حسب المرحلة",
       "leadsCaption": "الفرص الجاري العمل عليها، حسب مرحلتها.",
       "leadsEmpty": "لا توجد فرص مفتوحة.",
   ```

   k) replace the lines
   ```text
       "searchSuppliers": "اسم المورّد",
       "print": "طباعة"
   ```
   with
   ```text
       "searchSuppliers": "اسم المورّد",
       "print": "طباعة",
       "statement": "كشف الحساب",
       "openStatement": "فتح كشف حساب {name}",
       "ofCustomer": "كشف حساب عميل",
       "ofSupplier": "كشف حساب مورّد",
       "noKey": "أدوارك لا تشمل كشوف الحساب.",
       "noCurrency": "اختر عملة الشركة من إعداداتها أولًا؛ فكل كشف حساب بعملة واحدة.",
       "noStatement": "لا يوجد كشف حساب كهذا.",
       "balanceOfCustomer": "الرصيد هو ما على العميل لك؛ وإن كان أقل من صفر فهو له عليك.",
       "balanceOfSupplier": "الرصيد هو ما عليك للمورّد؛ وإن كان أقل من صفر فهو لك عليه.",
       "tableLabel": "بنود كشف حساب {name}",
       "currency": "العملة",
       "date": "التاريخ",
       "type": "القيد",
       "reference": "المرجع",
       "debit": "مدين",
       "credit": "دائن",
       "balance": "الرصيد",
       "open": "فتح",
       "entry": {
         "opening": "رصيد افتتاحي",
         "invoice": "فاتورة",
         "payment": "دفعة",
         "refund": "استرداد",
         "cost": "تكلفة",
         "supplier_payment": "دفعة للمورّد",
         "closing": "رصيد ختامي"
       }
   ```

   l) replace the line
   ```text
       "leadBatch": "يأخذ كل عميل محتمل في الملف هذا القسم وهذا المصدر.",
   ```
   with
   ```text
       "leadBatch": "تأخذ كل فرصة في الملف هذا القسم وهذا المصدر.",
   ```

   m) replace the line
   ```text
         "invalid": "اختر قسمًا ومصدرًا لهؤلاء العملاء المحتملين.",
   ```
   with
   ```text
         "invalid": "اختر قسمًا ومصدرًا لهذه الفرص.",
   ```

   n) immediately after the line
   ```text
       "hint": "تعرض القوائم واللوحات ومبيعات الفريق وأرقام مساحة العمل هذا الفرع فقط. المالية والموردون والمستندات والبحث تشمل الشركة كلها دائمًا."
   ```
   insert
   ```text
     },
     "Cash": {
       "title": "النقدية اليومية",
       "intro": "الأموال الداخلة والخارجة في يوم واحد، حسب الفرع والعملة.",
       "noKey": "أدوارك لا تشمل أرقام نقدية الشركة.",
       "days": "التنقل بين الأيام",
       "prev": "اليوم السابق",
       "next": "اليوم التالي",
       "today": "اليوم",
       "choose": "اختر يومًا",
       "date": "التاريخ",
       "show": "عرض",
       "refused": "هذا ليس يومًا صحيحًا، لذلك يُعرض اليوم الحالي.",
       "empty": "لم تتحرك أي أموال في هذا اليوم.",
       "totalIn": "الإجمالي بعملة {currency}",
       "tableLabel": "النقدية حسب الفرع والعملة",
       "branch": "الفرع",
       "noBranch": "بلا فرع",
       "currency": "العملة",
       "entries": "الحركات",
       "customerReceived": "المستلم من العملاء",
       "supplierPaid": "المدفوع للموردين",
       "customerRefunded": "المسترد للعملاء",
       "supplierRefunded": "المسترد من الموردين",
       "net": "الصافي",
       "export": "تصدير CSV",
       "print": "طباعة"
     },
     "Margins": {
       "title": "هوامش الربح",
       "intro": "ما بعته وتكلفته وما ربحته الشركة، حسب الحجز أو المورّد أو البائع أو الشهر.",
       "noKey": "أدوارك لا تشمل هوامش ربح الشركة.",
       "by": "التجميع حسب",
       "group": {
         "booking": "الحجز",
         "supplier": "المورّد",
         "seller": "البائع",
         "month": "الشهر"
       },
       "none": {
         "booking": "بلا حجز",
         "supplier": "بلا مورّد مسجل",
         "seller": "بلا بائع مسجل",
         "month": "بلا شهر"
       },
       "empty": "لا مبيعات في هذه الفترة.",
       "tableLabel": "المبيعات والتكلفة والربح حسب المجموعة",
       "count": "{count, plural, zero {لا صفوف} one {صف واحد} two {صفان} few {# صفوف} many {# صفًا} other {# صف}}",
       "shown": "أول {shown, number} من {count, number} صف، الأكبر مبيعًا أولًا. ملف التصدير يضمها كلها."
     },
     "Targets": {
       "title": "أهداف المبيعات",
       "intro": "هدف مبيعاتك لهذا الشهر ومدى اقترابك منه.",
       "introTeam": "هدف مبيعات كل موظف لهذا الشهر ومدى اقترابه منه.",
       "months": "التنقل بين الشهور",
       "prev": "الشهر السابق",
       "next": "الشهر التالي",
       "thisMonth": "هذا الشهر",
       "print": "طباعة",
       "empty": "ليس لك هدف مبيعات لهذا الشهر.",
       "emptyTeam": "لا أهداف مبيعات لهذا الشهر بعد. حدد الأول أدناه.",
       "progressOf": "تقدم {name}",
       "sold": "المباع",
       "target": "الهدف",
       "left": "المتبقي",
       "reached": "تحقق",
       "items": "{count, plural, =0 {لم يُبع أي بند بعد} one {بند واحد مباع} two {بندان مباعان} few {# بنود مباعة} many {# بندًا مباعًا} other {# بند مباع}}",
       "set": "تحديد هدف",
       "employee": "الموظف",
       "choose": "اختر موظفًا",
       "amount": "مبلغ الهدف ({currency})",
       "amountHint": "للشهر المعروض أعلاه. تحديده مرة أخرى يستبدل المبلغ السابق.",
       "save": "حفظ الهدف",
       "remove": "إزالة الهدف",
       "removeOf": "إزالة هدف {name}",
       "noCurrency": "اختر عملة الشركة من إعداداتها قبل تحديد الأهداف."
     },
     "Agenda": {
       "title": "الأجندة",
       "intro": "كل ما له تاريخ، يومًا بيوم: المهام والرحلات والمواعيد النهائية والمدفوعات وانتهاء الصلاحية وأعياد الميلاد.",
       "views": "العرض",
       "view": {
         "all": "الكل",
         "tasks": "المهام",
         "travel": "السفر",
         "checklist": "مراجعات المغادرة",
         "money": "المال",
         "expiry": "انتهاء الصلاحية",
         "birthdays": "أعياد الميلاد",
         "visa": "لوحة التأشيرات"
       },
       "period": "الفترة",
       "prev": "أيام سابقة",
       "next": "أيام لاحقة",
       "today": "اليوم",
       "length": "المدة",
       "days": "{count, plural, one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}}",
       "print": "طباعة",
       "refused": "هذا ليس يومًا صحيحًا، لذلك تبدأ الأجندة من اليوم.",
       "everyBranch": "تشمل الأجندة كل الفروع التي يمكنك رؤيتها، وليس الفرع المختار في الأعلى فقط.",
       "empty": "لا شيء مستحق في هذه الأيام.",
       "count": "{count, plural, one {بند واحد} two {بندان} few {# بنود} many {# بندًا} other {# بند}}",
       "untitled": "بدون عنوان",
       "customer": "العميل: {name}",
       "openChecks": "{count, plural, one {مراجعة مفتوحة} two {مراجعتان مفتوحتان} few {# مراجعات مفتوحة} many {# مراجعة مفتوحة} other {# مراجعة مفتوحة}}",
       "kind": {
         "task_due": "مهمة مستحقة",
         "booking_start": "بداية الرحلة",
         "booking_end": "نهاية الرحلة",
         "flight_departure": "إقلاع الطائرة",
         "flight_return": "طيران العودة",
         "hotel_check_in": "دخول الفندق",
         "hotel_check_out": "مغادرة الفندق",
         "transfer": "انتقال",
         "ticketing_deadline": "آخر موعد لإصدار التذاكر",
         "passport_expiry": "انتهاء جواز السفر",
         "visa_expiry": "انتهاء التأشيرة",
         "document_expiry": "انتهاء مستند",
         "payment_due": "دفعة مستحقة",
         "quotation_expiry": "انتهاء عرض السعر",
         "birthday": "عيد ميلاد"
       },
       "visa": {
         "empty": "لا توجد طلبات تأشيرة بعد. تأتي من خدمات التأشيرة في حجوزاتك.",
         "none": "لا يوجد",
         "noTraveller": "لم يُحدد مسافر",
         "travels": "السفر",
         "expires": "تنتهي",
         "waiting": "{count, plural, =0 {في الانتظار منذ اليوم} one {في الانتظار منذ يوم} two {في الانتظار منذ يومين} few {في الانتظار منذ # أيام} many {في الانتظار منذ # يومًا} other {في الانتظار منذ # يوم}}",
         "status": {
           "to_submit": "للتقديم",
           "submitted": "مُقدَّمة",
           "issued": "صادرة",
           "expired": "منتهية"
         }
       }
     },
     "WhatsApp": {
       "open": "واتساب",
       "language": {
         "ar": "بالعربية",
         "en": "بالإنجليزية"
       },
       "template": {
         "hello": "تحية",
         "birthday": "تهنئة بعيد الميلاد",
         "followUp": "متابعة",
         "confirmed": "تأكيد الحجز",
         "payment": "تذكير بالدفع",
         "documents": "طلب المستندات",
         "departure": "قبل الرحلة"
       },
       "text": {
         "hello": "أهلًا {name}، معك {sender} من {company}. كيف يمكننا مساعدتك؟",
         "birthday": "كل عام وأنتم بخير يا {name}! أسرة {company} تتمنى لكم عامًا سعيدًا.",
         "followUp": "أهلًا {name}، معك {sender} من {company}. شكرًا لتواصلك معنا بخصوص رحلتك. ما الوقت المناسب للحديث عن التفاصيل؟",
         "confirmed": "أهلًا {name}، تم تأكيد حجزك رقم {reference} مع {company}. شكرًا لاختياركم لنا.",
         "payment": "أهلًا {name}، نذكّركم بالدفعة المستحقة على الحجز رقم {reference}. يسعدنا الرد على أي استفسار. {company}",
         "documents": "أهلًا {name}، ما زلنا نحتاج بعض المستندات لاستكمال الحجز رقم {reference}. برجاء إرسال صورة واضحة من جواز سفر كل مسافر. {company}",
         "departure": "أهلًا {name}، موعد رحلتكم على الحجز رقم {reference} يقترب. برجاء تجهيز جوازات السفر والتذاكر، ونحن معكم إذا احتجتم أي شيء. {company}"
       }
     },
     "Conversion": {
       "title": "مصادر الفرص",
       "intro": "كم فرصة جاءت من كل مصدر، وكم منها أصبح حجزًا، وما دفعه هؤلاء العملاء.",
       "noKey": "أدوارك لا تشمل تقارير الإدارة.",
       "empty": "لم تُسجَّل فرص في هذه الفترة.",
       "leads": "الفرص",
       "quoted": "قُدّم لها عرض",
       "booked": "تم حجزها",
       "rate": "نسبة الحجز",
       "paid": "المدفوع",
       "source": "المصدر",
       "month": "الشهر",
       "paidIn": "المدفوع بعملة {currency}",
       "note": "تُحسب الفرصة في شهر تسجيلها، دون المكرر. المدفوع هو ما دفعه عملاء هذه الفرص."
     },
     "Segments": {
       "title": "مجموعات العملاء",
       "intro": "قوائم عملاء تُختار حسب الوسوم والرحلات والمدفوعات. كل قائمة تحدّث نفسها.",
       "noKey": "أدوارك لا تشمل الحملات التسويقية.",
       "noSpendKey": "هذه المجموعة تعتمد على المدفوعات، وأدوارك لا تشملها.",
       "new": "مجموعة جديدة",
       "edit": "تعديل المجموعة",
       "create": "إنشاء المجموعة",
       "save": "حفظ",
       "archive": "أرشفة المجموعة",
       "archiveHint": "تختفي المجموعة من القائمة. لا يتغير أي عميل.",
       "name": "الاسم",
       "nameHint": "مثال: عائلات العمرة، العام الماضي.",
       "nameTaken": "توجد مجموعة أخرى بهذا الاسم.",
       "tags": "الوسوم",
       "tagsHint": "العملاء الذين لديهم أي من هذه الوسوم، على العميل أو على إحدى فرصه.",
       "lastTripMin": "آخر رحلة قبل (أيام) على الأقل",
       "lastTripMinHint": "يستبعد من سافر بعد ذلك.",
       "lastTripMax": "آخر رحلة خلال (أيام) على الأكثر",
       "lastTripMaxHint": "يستبعد من لم يسافر منذ مدة أطول.",
       "country": "الوجهة",
       "months": "أشهر السفر",
       "monthsHint": "إذا اخترت وجهة أيضًا فيجب أن تطابق الرحلة نفسها الاثنين. تُحسب الرحلات المباعة التي بدأت فقط.",
       "minSpend": "دفع على الأقل ({currency})",
       "minSpendHint": "المدفوعات ناقص المبالغ المستردة المكتملة، بهذه العملة فقط.",
       "everyone": "كل العملاء",
       "empty": "لا توجد مجموعات بعد. أنشئ الأولى.",
       "count": "{count, plural, =0 {لا يوجد عملاء} one {عميل واحد} two {عميلان} few {# عملاء} many {# عميلًا} other {# عميل}}",
       "export": "تصدير CSV",
       "gone": "هذه المجموعة لم تعد متاحة.",
       "noCustomers": "لا يوجد عميل يطابق هذه المجموعة الآن.",
       "customer": "العميل",
       "phone": "الهاتف",
       "email": "البريد الإلكتروني",
       "optIn": "الموافقة على التسويق",
       "optInNote": "أرسل العروض فقط لمن وافق على استلامها.",
       "lastTripOn": "آخر رحلة",
       "spend": "المدفوع",
       "currency": "العملة",
       "yes": "نعم",
       "no": "لا",
       "shown": "يظهر أول {shown} فقط. صدّر القائمة لترى الجميع.",
       "lastTrip": "آخر رحلة",
       "daysBetween": "قبل {min} إلى {max} يومًا",
       "daysAtLeast": "قبل {min} يومًا على الأقل",
       "daysAtMost": "خلال آخر {max} يومًا",
       "spendRule": "دفع على الأقل"
     },
     "Export": {
       "noList": "لا توجد قائمة بهذا الاسم.",
       "column": {
         "name": "الاسم",
         "phone": "الهاتف",
         "email": "البريد الإلكتروني",
         "type": "النوع",
         "lastInteraction": "آخر تواصل",
         "title": "العنوان",
         "customer": "العميل",
         "status": "الحالة",
         "priority": "الأولوية",
         "service": "الخدمة",
         "expectedValue": "القيمة المتوقعة",
         "followUp": "المتابعة القادمة",
         "lastContact": "آخر اتصال",
         "department": "القسم",
         "owner": "المسؤول",
         "created": "تاريخ الإنشاء",
         "booking": "الحجز",
         "travelStart": "بداية السفر",
         "travelEnd": "نهاية السفر",
         "city": "المدينة",
         "country": "البلد",
         "quotation": "عرض السعر",
         "amount": "المبلغ",
         "currency": "العملة",
         "validUntil": "صالح حتى",
         "invoice": "الفاتورة",
         "invoiceDate": "تاريخ الفاتورة",
         "due": "الاستحقاق",
         "reason": "السبب",
         "requested": "تاريخ الطلب",
         "supplier": "المورّد",
         "method": "طريقة الدفع",
         "reference": "المرجع",
         "paidAt": "تاريخ الدفع",
         "recordedBy": "سجّلها"
       }
     },
     "Letterhead": {
       "kind": {
         "quotation": "عرض سعر",
         "invoice": "فاتورة",
         "receipt": "إيصال استلام",
         "statement": "كشف حساب"
       },
       "licence": "ترخيص رقم"
     },
     "Receipts": {
       "from": "استلمنا من",
       "amount": "المبلغ المستلم",
       "method": "طريقة الدفع",
       "reference": "رقم المرجع",
       "paidAt": "تاريخ الدفع",
       "issuedAt": "تاريخ إصدار الإيصال",
       "invoices": "الفاتورة"
     },
     "Today": {
       "title": "المطلوب اليوم",
       "open": "افتح الأجندة",
       "all": "اعرض الكل في الأجندة ({count})",
       "empty": "لا شيء مطلوب اليوم."
     },
     "Figures": {
       "tasks": "مهامي المفتوحة",
       "quotations": "عروض أسعار تنتظر الرد",
       "requests": "طلبات خدمة جديدة",
       "complaints": "شكاوى جديدة",
       "approvals": "حجوزات تنتظر الاعتماد",
       "visas": "تأشيرات للمتابعة",
       "overdue": "فواتير متأخرة",
       "refunds": "استردادات للمراجعة",
       "received": "المحصّل اليوم",
       "expiring": "تنتهي خلال 30 يومًا",
       "campaigns": "حملات نشطة",
       "segments": "مجموعات العملاء",
       "staff": "أعضاء الفريق النشطون",
       "branches": "الفروع النشطة"
     },
     "Setup": {
       "title": "جهّز شركتك",
       "progress": "تم {done} من {total} خطوات. تختفي هذه القائمة وحدها عند إتمام الخطوات اللازمة.",
       "done": "تم",
       "step": {
         "branches": "أضف أول فرع",
         "staff": "أضف فريقك",
         "suppliers": "أضف موردًا",
         "caps": "حدد الحد الأقصى لأسعار الحج والعمرة",
         "customers": "استورد عملاءك",
         "quotations": "أنشئ أول عرض سعر"
       },
       "hint": {
         "branches": "كل عميل وحجز وموظف يتبع فرعًا.",
         "staff": "أضف زميلًا واحدًا على الأقل وحدد دور كل منهم.",
         "suppliers": "شركات الطيران والفنادق والوكلاء الذين تشتري منهم.",
         "caps": "فقط إن كنت تبيع الحج أو العمرة: لا يتجاوز أي عرض سعر هذا الحد.",
         "customers": "انقلهم من Excel أو Google Sheets.",
         "quotations": "افتح فرصة، ثم أنشئ عرض سعرها."
       }
   ```

   The resulting file's Git blob is e5d50b025201fae6964ca71d327eddd3eb5f0ff8.

4. Check whether `apps/web/messages/en.json` contains `"teamSales": "Team sales",`; if so record Already Applied when its Git blob is 89c399209f72fa7586aa019bd55ea7f28c9fbfae, and otherwise stop and report. Otherwise make exactly these 10 edits (the English messages of the new and changed screens), each matched once, and change nothing else:

   a) replace the lines
   ```text
       "modulesEmpty": "Your role has no modules yet. Ask your administrator for access.",
       "permissions": "{count, plural, one {# permission} other {# permissions}}",
   ```
   with
   ```text
       "modulesEmpty": "Your role has no modules yet. Ask your administrator for access.",
   ```

   b) replace the line
   ```text
       "teamSales": "Team sales"
   ```
   with
   ```text
       "teamSales": "Team sales",
       "targets": "Sales targets",
       "cash": "Daily cash",
       "margins": "Margins",
       "agenda": "Agenda",
       "conversion": "Lead sources",
       "segments": "Customer groups"
   ```

   c) replace the line
   ```text
           "noCurrency": "The company's currency is not set yet, so amounts cannot be saved. Ask ORVION support to set it."
   ```
   with
   ```text
           "noCurrency": "The company's currency is not set yet, so amounts cannot be saved. Ask ORVION support to set it.",
           "priceCap": "The Hajj or Umrah price cap does not allow this line. Choose its category, and a unit price no higher than that category's cap."
   ```

   d) replace the line
   ```text
         "premium": "Premium"
   ```
   with
   ```text
         "premium": "Premium",
         "vip": "VIP"
   ```

   e) replace the lines
   ```text
         "group": "Group",
         "vip": "VIP"
       }
   ```
   with
   ```text
         "group": "Group",
         "vip": "VIP"
       },
       "exportCsv": "Export CSV"
   ```

   f) replace the lines
   ```text
       "boardTitle": "Quotation pipeline",
       "print": "Print"
   ```
   with
   ```text
       "boardTitle": "Quotation pipeline",
       "print": "Print",
       "renew": "Extend validity",
       "renewUntil": "New last day",
       "renewHint": "Keeps the same prices. Ends at the close of that day, Cairo time, and must be later than the current one.",
       "category": "Hajj or Umrah category",
       "noCategory": "No category",
       "capHint": "Highest unit price today: {caps}"
   ```

   g) immediately after the lines
   ```text
           "permit_reference": "Permit reference"
         }
   ```
   insert
   ```text
       },
       "payments": {
         "title": "Payment schedule",
         "none": "No invoices for this booking yet.",
         "invoice": "Invoice",
         "due": "Due",
         "noDue": "No due date",
         "total": "Total",
         "paid": "Paid",
         "outstanding": "Outstanding",
         "status": "Status",
         "plan": "Create an instalment plan ({currency})",
         "planHint": "The instalments must add up to the booking price, {price}. Each one becomes an issued invoice with its due date.",
         "count": "Instalments",
         "first": "First due date",
         "split": "Split evenly by month",
         "dueOf": "Due date {number}",
         "amountOf": "Amount {number}",
         "addRow": "Add an instalment",
         "removeRow": "Remove instalment {number}",
         "left": "{amount} still to plan.",
         "over": "{amount} more than the booking price.",
         "matches": "The instalments add up to {price}.",
         "sameDay": "Two instalments share a due date. Give each its own.",
         "create": "Issue the instalments"
       },
       "settlement": {
         "title": "Cancelled services",
         "cancel": "Cancel with refunds",
         "settle": "Record the refunds",
         "customerRefund": "Refund to the customer ({currency})",
         "supplierRefund": "Refund from {supplier} ({currency})",
         "upTo": "Up to {amount}. Enter 0 when nothing comes back.",
         "keeps": "The company keeps {amount}.",
         "loses": "The company loses {amount}.",
         "refundReason": "Refund reason",
         "hint": "Each refund is recorded as requested and still needs its approval.",
         "customerBack": "Refunded to the customer",
         "supplierBack": "Refunded by the supplier",
         "penalty": "Supplier penalty",
         "result": "Kept by the company"
       },
       "checklist": {
         "title": "Departure checklist",
         "empty": "Nothing to check yet. Add the services and travellers first.",
         "ready": "Everything is ready for departure.",
         "open": "{count, plural, one {# thing still needs attention.} other {# things still need attention.}}",
         "ok": "Ready",
         "check": {
           "passport": "Passport",
           "visa": "Visa",
           "ticket": "Ticket",
           "balance": "Balance"
         },
         "reason": {
           "not_visible": "You do not have access to this traveller's passport",
           "missing": "Passport number or expiry date is missing",
           "no_return_date": "Add the trip's return date to check the passport",
           "expires_early": "Expires less than six months after the return",
           "no_passenger": "No traveller chosen",
           "no_application": "No visa application yet",
           "expires_before_travel": "The visa expires before the trip",
           "awaiting_issue": "Submitted, waiting for the visa",
           "not_submitted": "Not submitted yet",
           "no_ticket": "No ticket number yet",
           "no_segment": "No flight details yet",
           "outstanding": "Still to be paid",
           "no_invoice": "No invoice yet"
         }
   ```

   h) replace the lines
   ```text
         "system_administrator": "System administrator"
       }
   ```
   with
   ```text
         "system_administrator": "System administrator"
       },
       "save": "Save",
       "saved": "Saved.",
       "reminders": "My reminders",
       "remindersHint": "Choose what the app reminds you about. This changes only your own notifications.",
       "reminder": {
         "passport_expiry": "A passport is about to expire",
         "document_expiry": "A document is about to expire",
         "payment_due": "A customer payment is due",
         "ticketing_deadline": "A ticketing deadline is close",
         "quotation_expiry": "A quotation is about to expire"
       },
       "companySettings": "Company settings",
       "companySettingsHint": "Used for every colleague and on the documents you print.",
       "logo": "Logo on printed documents",
       "logoHint": "Choose from the images uploaded in Documents as a photo or other file. Confidential images are not listed.",
       "logoNone": "No logo, print the company name",
       "logoCurrent": "Keep the current logo",
       "licence": "Tourism licence number",
       "expiryDays": "Days before a passport or document expires",
       "expiryDaysHint": "How early the reminder arrives.",
       "paymentDays": "Days before a payment is due",
       "quotationDays": "Days before a quotation expires",
       "caps": "Hajj and Umrah price caps",
       "capsHint": "The highest price allowed for each category in a season. Quotation lines above it are refused. While no cap is in force, no line is checked.",
       "capsNone": "No price cap yet.",
       "capsList": "Price caps",
       "capService": "Service",
       "capCategory": "Category",
       "capSeason": "Season",
       "capAmountIn": "Highest price ({currency})",
       "capFrom": "First day",
       "capTo": "Last day",
       "capSource": "Official source",
       "capSourceHint": "The ministry decision or circular the cap comes from.",
       "capAdd": "Add a price cap",
       "capEnd": "Switch off",
       "capEnded": "Ended",
       "capNoCurrency": "Set the company currency before adding price caps."
   ```

   i) replace the lines
   ```text
       "searchSuppliers": "Supplier name",
       "print": "Print"
   ```
   with
   ```text
       "searchSuppliers": "Supplier name",
       "print": "Print",
       "statement": "Statement",
       "openStatement": "Open the statement of {name}",
       "ofCustomer": "Customer statement of account",
       "ofSupplier": "Supplier statement of account",
       "noKey": "Your roles do not include account statements.",
       "noCurrency": "Choose the company's currency in its settings first; a statement is kept in one currency.",
       "noStatement": "There is no such statement.",
       "balanceOfCustomer": "The balance is what the customer owes you; below zero, you owe them.",
       "balanceOfSupplier": "The balance is what you owe the supplier; below zero, they owe you.",
       "tableLabel": "Statement lines of {name}",
       "currency": "Currency",
       "date": "Date",
       "type": "Entry",
       "reference": "Reference",
       "debit": "Debit",
       "credit": "Credit",
       "balance": "Balance",
       "open": "Open",
       "entry": {
         "opening": "Opening balance",
         "invoice": "Invoice",
         "payment": "Payment",
         "refund": "Refund",
         "cost": "Cost",
         "supplier_payment": "Payment to supplier",
         "closing": "Closing balance"
       }
   ```

   j) immediately after the line
   ```text
       "hint": "Lists, boards, team sales and the workspace figures show this branch only. Finance, suppliers, documents and search always cover the whole company."
   ```
   insert
   ```text
     },
     "Cash": {
       "title": "Daily cash",
       "intro": "The money that came in and went out on one day, by branch and currency.",
       "noKey": "Your roles do not include the company's cash figures.",
       "days": "Day",
       "prev": "Previous day",
       "next": "Next day",
       "today": "Today",
       "choose": "Choose a day",
       "date": "Date",
       "show": "Show",
       "refused": "That is not a valid day, so today is shown.",
       "empty": "No money moved on this day.",
       "totalIn": "Total in {currency}",
       "tableLabel": "Cash by branch and currency",
       "branch": "Branch",
       "noBranch": "No branch",
       "currency": "Currency",
       "entries": "Entries",
       "customerReceived": "Received from customers",
       "supplierPaid": "Paid to suppliers",
       "customerRefunded": "Refunded to customers",
       "supplierRefunded": "Refunded by suppliers",
       "net": "Net",
       "export": "Export CSV",
       "print": "Print"
     },
     "Margins": {
       "title": "Margins",
       "intro": "What you sold, what it cost and what the company earned, by booking, supplier, seller or month.",
       "noKey": "Your roles do not include the company's margins.",
       "by": "Group by",
       "group": {
         "booking": "Booking",
         "supplier": "Supplier",
         "seller": "Seller",
         "month": "Month"
       },
       "none": {
         "booking": "No booking",
         "supplier": "No supplier recorded",
         "seller": "No seller recorded",
         "month": "No month"
       },
       "empty": "Nothing was sold in this period.",
       "tableLabel": "Sales, cost and profit by group",
       "count": "{count, plural, one {# row} other {# rows}}",
       "shown": "The first {shown, number} of {count, number} rows, largest sales first. The export has them all."
     },
     "Targets": {
       "title": "Sales targets",
       "intro": "Your sales target for the month and how close you are.",
       "introTeam": "Each employee's sales target for the month and how close they are.",
       "months": "Month",
       "prev": "Previous month",
       "next": "Next month",
       "thisMonth": "This month",
       "print": "Print",
       "empty": "You have no sales target for this month.",
       "emptyTeam": "No sales targets for this month yet. Set the first one below.",
       "progressOf": "Progress of {name}",
       "sold": "Sold",
       "target": "Target",
       "left": "Left",
       "reached": "Reached",
       "items": "{count, plural, =0 {No items sold yet} one {# item sold} other {# items sold}}",
       "set": "Set a target",
       "employee": "Employee",
       "choose": "Choose an employee",
       "amount": "Target amount ({currency})",
       "amountHint": "For the month shown above. Setting it again replaces the earlier amount.",
       "save": "Save target",
       "remove": "Remove target",
       "removeOf": "Remove the target of {name}",
       "noCurrency": "Choose the company's currency in its settings before setting targets."
     },
     "Agenda": {
       "title": "Agenda",
       "intro": "Everything with a date, day by day: tasks, trips, deadlines, payments, expiries and birthdays.",
       "views": "Show",
       "view": {
         "all": "Everything",
         "tasks": "Tasks",
         "travel": "Travel",
         "checklist": "Departure checks",
         "money": "Money",
         "expiry": "Expiries",
         "birthdays": "Birthdays",
         "visa": "Visa board"
       },
       "period": "Period",
       "prev": "Earlier days",
       "next": "Later days",
       "today": "Today",
       "length": "Length",
       "days": "{count, plural, one {# day} other {# days}}",
       "print": "Print",
       "refused": "That is not a valid day, so the agenda starts today.",
       "everyBranch": "The agenda covers every branch you can see, not only the one chosen at the top.",
       "empty": "Nothing is due in these days.",
       "count": "{count, plural, one {# entry} other {# entries}}",
       "untitled": "No title",
       "customer": "Customer: {name}",
       "openChecks": "{count, plural, one {# open check} other {# open checks}}",
       "kind": {
         "task_due": "Task due",
         "booking_start": "Trip starts",
         "booking_end": "Trip ends",
         "flight_departure": "Flight departs",
         "flight_return": "Return flight",
         "hotel_check_in": "Hotel check-in",
         "hotel_check_out": "Hotel check-out",
         "transfer": "Transfer",
         "ticketing_deadline": "Ticketing deadline",
         "passport_expiry": "Passport expires",
         "visa_expiry": "Visa expires",
         "document_expiry": "Document expires",
         "payment_due": "Payment due",
         "quotation_expiry": "Quotation ends",
         "birthday": "Birthday"
       },
       "visa": {
         "empty": "No visa applications yet. They come from the visa services on your bookings.",
         "none": "None",
         "noTraveller": "No traveller chosen",
         "travels": "Travels",
         "expires": "Expires",
         "waiting": "{count, plural, =0 {Waiting since today} one {Waiting # day} other {Waiting # days}}",
         "status": {
           "to_submit": "To submit",
           "submitted": "Submitted",
           "issued": "Issued",
           "expired": "Expired"
         }
       }
     },
     "WhatsApp": {
       "open": "WhatsApp",
       "language": {
         "ar": "In Arabic",
         "en": "In English"
       },
       "template": {
         "hello": "Greeting",
         "birthday": "Birthday wishes",
         "followUp": "Follow up",
         "confirmed": "Booking confirmed",
         "payment": "Payment reminder",
         "documents": "Ask for documents",
         "departure": "Before the trip"
       },
       "text": {
         "hello": "Hello {name}, this is {sender} from {company}. How can we help you?",
         "birthday": "Happy birthday, {name}! Everyone at {company} wishes you a wonderful year.",
         "followUp": "Hello {name}, this is {sender} from {company}. Thank you for contacting us about your trip. When would be a good time to talk about the details?",
         "confirmed": "Hello {name}, your booking {reference} with {company} is confirmed. Thank you for choosing us.",
         "payment": "Hello {name}, this is a friendly reminder of the payment due on your booking {reference}. Please tell us if you have any questions. {company}",
         "documents": "Hello {name}, we still need some documents to complete your booking {reference}. Please send us a clear photo of each traveller's passport. {company}",
         "departure": "Hello {name}, your trip on booking {reference} is coming up soon. Please keep your passports and tickets at hand, and message us if you need anything. {company}"
       }
     },
     "Conversion": {
       "title": "Lead sources",
       "intro": "How many leads each source brought, how many became bookings, and what those customers paid.",
       "noKey": "Your roles do not include the management reports.",
       "empty": "No leads were created in this period.",
       "leads": "Leads",
       "quoted": "Quoted",
       "booked": "Booked",
       "rate": "Booking rate",
       "paid": "Paid",
       "source": "Source",
       "month": "Month",
       "paidIn": "Paid in {currency}",
       "note": "Leads are counted in the month they were created, without duplicates. Paid is what the customers of those leads have paid."
     },
     "Segments": {
       "title": "Customer groups",
       "intro": "Lists of customers chosen by tags, trips and spending. Each list updates itself.",
       "noKey": "Your roles do not include marketing campaigns.",
       "noSpendKey": "This group filters by spending, which your roles do not include.",
       "new": "New group",
       "edit": "Edit group",
       "create": "Create group",
       "save": "Save",
       "archive": "Archive group",
       "archiveHint": "The group leaves the list. No customer is changed.",
       "name": "Name",
       "nameHint": "For example: Umrah families, last year.",
       "nameTaken": "Another group already has this name.",
       "tags": "Tags",
       "tagsHint": "Customers with any of these tags, on the customer or on one of their leads.",
       "lastTripMin": "Last trip at least (days ago)",
       "lastTripMinHint": "Leaves out customers who travelled more recently.",
       "lastTripMax": "Last trip at most (days ago)",
       "lastTripMaxHint": "Leaves out customers who have not travelled for longer.",
       "country": "Destination",
       "months": "Travel months",
       "monthsHint": "If you choose a destination too, one same trip must match both. Only sold trips that have started count.",
       "minSpend": "Paid at least ({currency})",
       "minSpendHint": "Payments less completed refunds, in this currency only.",
       "everyone": "All customers",
       "empty": "No groups yet. Create the first one.",
       "count": "{count, plural, =0 {No customers} one {# customer} other {# customers}}",
       "export": "Export CSV",
       "gone": "This group is no longer available.",
       "noCustomers": "No customer matches this group now.",
       "customer": "Customer",
       "phone": "Phone",
       "email": "Email",
       "optIn": "Marketing consent",
       "optInNote": "Send offers only to customers who agreed to receive them.",
       "lastTripOn": "Last trip",
       "spend": "Paid",
       "currency": "Currency",
       "yes": "Yes",
       "no": "No",
       "shown": "The first {shown} are shown. Export the list to see everyone.",
       "lastTrip": "Last trip",
       "daysBetween": "{min} to {max} days ago",
       "daysAtLeast": "At least {min} days ago",
       "daysAtMost": "In the last {max} days",
       "spendRule": "Paid at least"
     },
     "Export": {
       "noList": "There is no such list.",
       "column": {
         "name": "Name",
         "phone": "Phone",
         "email": "Email",
         "type": "Type",
         "lastInteraction": "Last interaction",
         "title": "Title",
         "customer": "Customer",
         "status": "Status",
         "priority": "Priority",
         "service": "Service",
         "expectedValue": "Expected value",
         "followUp": "Next follow-up",
         "lastContact": "Last contact",
         "department": "Department",
         "owner": "Owner",
         "created": "Created",
         "booking": "Booking",
         "travelStart": "Travel start",
         "travelEnd": "Travel end",
         "city": "City",
         "country": "Country",
         "quotation": "Quotation",
         "amount": "Amount",
         "currency": "Currency",
         "validUntil": "Valid until",
         "invoice": "Invoice",
         "invoiceDate": "Invoice date",
         "due": "Due",
         "reason": "Reason",
         "requested": "Requested",
         "supplier": "Supplier",
         "method": "Payment method",
         "reference": "Reference",
         "paidAt": "Paid",
         "recordedBy": "Recorded by"
       }
     },
     "Letterhead": {
       "kind": {
         "quotation": "Quotation",
         "invoice": "Invoice",
         "receipt": "Receipt",
         "statement": "Statement of account"
       },
       "licence": "Licence No."
     },
     "Receipts": {
       "from": "Received from",
       "amount": "Amount received",
       "method": "Paid by",
       "reference": "Reference",
       "paidAt": "Paid on",
       "issuedAt": "Receipt issued",
       "invoices": "Invoice"
     },
     "Today": {
       "title": "Due today",
       "open": "Open the agenda",
       "all": "See all {count} in the agenda",
       "empty": "Nothing is due today."
     },
     "Figures": {
       "tasks": "My open tasks",
       "quotations": "Quotations awaiting an answer",
       "requests": "New service requests",
       "complaints": "New complaints",
       "approvals": "Bookings awaiting approval",
       "visas": "Visas to follow",
       "overdue": "Overdue invoices",
       "refunds": "Refunds to review",
       "received": "Received today",
       "expiring": "Expiring within 30 days",
       "campaigns": "Active campaigns",
       "segments": "Customer groups",
       "staff": "Active team members",
       "branches": "Active branches"
     },
     "Setup": {
       "title": "Set up your company",
       "progress": "{done} of {total} steps done. This list leaves by itself when the needed steps are done.",
       "done": "Done",
       "step": {
         "branches": "Add your first branch",
         "staff": "Add your team",
         "suppliers": "Add a supplier",
         "caps": "Set the Hajj and Umrah price caps",
         "customers": "Import your customers",
         "quotations": "Make your first quotation"
       },
       "hint": {
         "branches": "Customers, bookings and staff belong to a branch.",
         "staff": "Add one colleague at least and give each their role.",
         "suppliers": "Airlines, hotels and agents you buy from.",
         "caps": "Only if you sell Hajj or Umrah: no quotation may pass the cap.",
         "customers": "Bring them in from Excel or Google Sheets.",
         "quotations": "Open a lead, then make its quotation."
       }
   ```

   The resulting file's Git blob is 89c399209f72fa7586aa019bd55ea7f28c9fbfae.

5. Check whether `apps/web/scripts/local-fixture.mjs` contains `* reporter: the CEO of the company spec (F3: figures, targets, groups, price caps, instalments, settlement).`; if so record Already Applied when its Git blob is b348bdfb85682a2fc379d1fb041aa004a69f7bdf, and otherwise stop and report. Otherwise make exactly these 2 edits (the local test accounts with the company screens reporter), each matched once, and change nothing else:

   a) immediately after the line
   ```text
    * director: another CEO, for what one sees across branches (team sales, the branch shown, moving a customer), in one test.
   ```
   insert
   ```text
    * reporter: the CEO of the company spec (F3: figures, targets, groups, price caps, instalments, settlement).
   ```

   b) immediately after the line
   ```text
     director: { tenant: "c", role: "ceo", name: "Magdy Anwar" },
   ```
   insert
   ```text
     reporter: { tenant: "c", role: "ceo", name: "Sherine Fawzy" },
   ```

   The resulting file's Git blob is b348bdfb85682a2fc379d1fb041aa004a69f7bdf.

6. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `import { InstalmentPlanForm, SettlementForm } from "@/components/crm/booking-money-forms";`; if so record Already Applied when its Git blob is 02c40f2c4f1868eca7299e43981622d9df96ac4e, and otherwise stop and report. Otherwise make exactly these 13 edits (the bookings screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { destination, tripDays } from "@/components/crm/booking-list";
   ```
   insert
   ```text
   import { InstalmentPlanForm, SettlementForm } from "@/components/crm/booking-money-forms";
   ```

   b) replace the line
   ```text
   import { BookingItemStatusBadge, BookingStatusBadge, codeLabel, Facts, money, Section, When } from "@/components/crm/display";
   ```
   with
   ```text
   import { BookingItemStatusBadge, BookingStatusBadge, codeLabel, Facts, FinanceStatusBadge, Ltr, money, Section, When } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   import { NUMBER } from "@/components/crm/profit";
   ```

   c) immediately after the line
   ```text
   } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { DepartureChecklist } from "@/components/crm/departure-checklist";
   import { WhatsApp, type WhatsAppMessage } from "@/components/crm/whatsapp";
   ```

   d) immediately after the line
   ```text
   import { Timeline } from "@/components/crm/timeline";
   ```
   insert
   ```text
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   ```

   e) replace the lines
   ```text
   import { bookingMoves, getBooking, getBookingOptions, getBookingTimeline, getCustomerPassengers, getServiceDetails } from "@/lib/crm";
   import { BOOKING_MOVES } from "@/lib/crm-params";
   ```
   with
   ```text
   import {
     bookingMoves,
     getBooking,
     getBookingOptions,
     getBookingTimeline,
     getCancellationSettlement,
     getCustomerPassengers,
     getDepartureChecklist,
     getPaymentSchedule,
     getServiceDetails,
   } from "@/lib/crm";
   import { BOOKING_ITEM_MOVES, BOOKING_MOVES, zonedDay } from "@/lib/crm-params";
   ```

   f) immediately after the line
   ```text
   const CLOSED_BOOKING = new Set(["completed", "cancelled"]);
   ```
   insert
   ```text
   /** Where the customer can be told the trip is agreed. */
   const SOLD = new Set(["confirmed", "in_progress", "issued"]);
   ```

   g) replace the line
   ```text
     const [passengers, { timeline, actors }, serviceDetails] = await Promise.all([
   ```
   with
   ```text
     const [passengers, { timeline, actors }, serviceDetails, schedule, settled, checks] = await Promise.all([
   ```

   h) immediately after the line
   ```text
       getServiceDetails(items.map((i) => i.id)),
   ```
   insert
   ```text
       getPaymentSchedule(booking.id),
       items.some((i) => CLOSED_ITEM.has(i.base_status_code)) ? getCancellationSettlement(booking.id) : Promise.resolve([]),
       open ? getDepartureChecklist(booking.id) : Promise.resolve([]),
   ```

   i) immediately after the lines
   ```text
       open ? getDepartureChecklist(booking.id) : Promise.resolve([]),
     ]);
   ```
   insert
   ```text
     // The saved WhatsApp texts that fit where the booking stands; a closed booking keeps only the greeting.
     const about = { name: booking.customer?.full_name ?? "", reference: booking.booking_reference };
     const messages: WhatsAppMessage[] = !open
       ? [["hello", { name: about.name }]]
       : [...(SOLD.has(booking.booking_status_code) ? ([["confirmed", about]] as const) : []), ["payment", about], ["documents", about], ["departure", about]];
     // The booking's price per currency, as create_instalment_plan sums it, less the currencies already invoiced.
     const prices = new Map<string, number>();
     for (const i of items) if (!CLOSED_ITEM.has(i.base_status_code)) prices.set(i.currency_code, (prices.get(i.currency_code) ?? 0) + Number(i.selling_amount));
     const invoiced = new Set(schedule.map((r) => r.currency_code));
     const toPlan =
       options.mayPlanInstalments && booking.customer && booking.booking_status_code !== "cancelled"
         ? [...prices].flatMap(([currency, sum]) => (sum > 0 && !invoiced.has(currency) ? [{ currency, price: Math.round(sum * 100) / 100 }] : []))
         : [];
     const settleable = (item: (typeof items)[number]) => ({
       id: item.id,
       selling: Number(item.selling_amount),
       cost: item.cost_amount === null ? null : Number(item.cost_amount),
       currency: item.currency_code,
       supplier: item.supplier?.name ?? null,
     });
   ```

   j) replace the line
   ```text
         <PageHeader icon={Plane} title={booking.booking_reference} description={<BookingStatusBadge t={crm} code={status} />} actions={<PrintButton label={b("print")} />}>
   ```
   with
   ```text
         <PageHeader icon={Plane} title={booking.booking_reference} description={<BookingStatusBadge t={crm} code={status} />} actions={
             <>
               <WhatsApp locale={locale} phone={booking.contact?.primary_phone} messages={messages} />
               <PrintButton label={b("print")} />
             </>
           }
         >
   ```

   k) immediately after the lines
   ```text
           />
         </Section>

   ```
   insert
   ```text
         {open ? <DepartureChecklist locale={locale} checks={checks} /> : null}

   ```

   l) immediately after the lines
   ```text
                                   <FinanceWithdrawForm key={`withdraw-${since}`} bookingId={booking.id} itemId={item.id} />
                                 ) : null}
   ```
   insert
   ```text
                                 {options.maySettle && options.mayMoveItem && itemOpen && BOOKING_ITEM_MOVES[item.base_status_code]?.includes("cancelled") ? (
                                   <SettlementForm
                                     key={`settle-${since}`}
                                     bookingId={booking.id}
                                     item={settleable(item)}
                                     cancelled={false}
                                     reasons={options.cancellationReasons}
                                     refundReasons={options.refundReasons}
                                   />
                                 ) : null}
   ```

   m) immediately after the lines
   ```text
           )}
         </Section>

   ```
   insert
   ```text
         <Section id="payments" title={b("payments.title")}>
           {schedule.length ? (
             <Table>
               <TableHeader>
                 <TableRow>
                   <TableHead>{b("payments.invoice")}</TableHead>
                   <TableHead>{b("payments.due")}</TableHead>
                   <TableHead className={NUMBER}>{b("payments.total")}</TableHead>
                   <TableHead className={NUMBER}>{b("payments.paid")}</TableHead>
                   <TableHead className={NUMBER}>{b("payments.outstanding")}</TableHead>
                   <TableHead>{b("payments.status")}</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {schedule.map((row) => (
                   <TableRow key={row.invoice_id} data-testid="schedule-row">
                     <TableHead scope="row">
                       <Link href={`/app/invoices/${row.invoice_id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                         <Ltr>{row.invoice_number}</Ltr>
                       </Link>
                     </TableHead>
                     <TableCell>{row.due_date ? <Day value={row.due_date} format={format} /> : b("payments.noDue")}</TableCell>
                     <TableCell className={NUMBER}>{money(format, Number(row.total_amount), row.currency_code)}</TableCell>
                     <TableCell className={NUMBER}>{money(format, Number(row.paid_amount), row.currency_code)}</TableCell>
                     <TableCell className={NUMBER}>{money(format, Number(row.outstanding_amount), row.currency_code)}</TableCell>
                     <TableCell>
                       <FinanceStatusBadge t={crm} group="invoiceStatus" code={row.is_overdue ? "overdue" : row.status_code} />
                     </TableCell>
                   </TableRow>
                 ))}
               </TableBody>
             </Table>
           ) : (
             <p className="text-sm text-muted-foreground">{b("payments.none")}</p>
           )}
           {toPlan.map(({ currency, price }) => (
             <InstalmentPlanForm key={`${currency}-${since}`} bookingId={booking.id} currency={currency} price={price} today={zonedDay(since)} />
           ))}
         </Section>

         {settled.length ? (
           <Section id="settlement" title={b("settlement.title")}>
             <ul className="flex flex-col gap-3">
               {settled.flatMap((row) => {
                 const item = items.find((i) => i.id === row.booking_item_id);
                 if (!item) return [];
                 const amount = (value: number | null) => money(format, Number(value ?? 0), row.currency_code);
                 const inner = (value: number | null) => <span data-print="hide">{amount(value)}</span>;
                 const refunded = Number(row.customer_refund) + Number(row.supplier_refund) > 0;
                 return [
                   <li key={item.id} data-testid="settlement-row">
                     <Surface className="flex flex-col gap-4 p-4 md:p-5">
                       <div className="flex flex-wrap items-center justify-between gap-2">
                         <h3 className="font-medium">{codeLabel(crm, "serviceType", item.service_type_code)}</h3>
                         <BookingItemStatusBadge t={crm} code={row.base_status_code} />
                       </div>
                       <Facts
                         items={[
                           [b("sellingLabel"), amount(row.selling_amount)],
                           [b("settlement.customerBack"), amount(row.customer_refund)],
                           ...optional(row.cost_amount !== null, b("costLabel"), inner(row.cost_amount)),
                           ...optional(row.cost_amount !== null, b("settlement.supplierBack"), inner(row.supplier_refund)),
                           ...optional(row.supplier_penalty !== null, b("settlement.penalty"), inner(row.supplier_penalty)),
                           ...optional(row.agency_result !== null, b("settlement.result"), inner(row.agency_result)),
                         ]}
                       />
                       {options.maySettle && !refunded ? (
                         <SettlementForm
                           key={`settle-${since}`}
                           bookingId={booking.id}
                           item={settleable(item)}
                           cancelled
                           reasons={options.cancellationReasons}
                           refundReasons={options.refundReasons}
                         />
                       ) : null}
                     </Surface>
                   </li>,
                 ];
               })}
             </ul>
           </Section>
         ) : null}

   ```

   The resulting file's Git blob is 02c40f2c4f1868eca7299e43981622d9df96ac4e.

7. Check whether `apps/web/src/app/[locale]/app/bookings/page.tsx` contains `exportLabel={crm("exportCsv")}`; if so record Already Applied when its Git blob is d4c0d9df3dc8f173ee29d4cffeba89a158499bff, and otherwise stop and report. Otherwise make exactly this one edit (the bookings screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={crm("clear")}
   ```
   insert
   ```text
           exportLabel={crm("exportCsv")}
   ```

   The resulting file's Git blob is d4c0d9df3dc8f173ee29d4cffeba89a158499bff.

8. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `import { WhatsApp } from "@/components/crm/whatsapp";`; if so record Already Applied when its Git blob is 41e1f75c1a77ee457a604215501eeab10fc1a536, and otherwise stop and report. Otherwise make exactly these 6 edits (the customers screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { ConsentForm, ContactForm, CustomerBranchForm, MergeForm, NoteForm, Tags } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { WhatsApp } from "@/components/crm/whatsapp";
   ```

   b) immediately after the line
   ```text
     const whatsapp = contacts.find((c) => c.contact_method_type_code === "whatsapp")?.value ?? null;
   ```
   insert
   ```text
     // A number added later as a contact method does not reach the customer's own phone field.
     const phones = contacts.filter((c) => c.contact_method_type_code === "primary_phone");
     const phone = customer.primary_phone ?? (phones.find((c) => c.is_primary) ?? phones[0])?.value ?? null;
   ```

   c) replace the line
   ```text
       ? ((await findCustomerDuplicates({ phone: customer.primary_phone, email: customer.primary_email, whatsapp })) ?? []).filter((d) => d.customer_id !== customer.id)
   ```
   with
   ```text
       ? ((await findCustomerDuplicates({ phone, email: customer.primary_email, whatsapp })) ?? []).filter((d) => d.customer_id !== customer.id)
   ```

   d) replace the line
   ```text
               {customer.primary_phone ? <Ltr>{customer.primary_phone}</Ltr> : null}
   ```
   with
   ```text
               {phone ? <Ltr>{phone}</Ltr> : null}
   ```

   e) immediately after the line
   ```text
           }
   ```
   insert
   ```text
           actions={
             <WhatsApp
               locale={locale}
               phone={whatsapp ?? phone}
               messages={[
                 ["hello", { name: customer.full_name }],
                 ["birthday", { name: customer.full_name }],
               ]}
             />
           }
   ```

   f) replace the line
   ```text
               [t("phone"), customer.primary_phone ? <Ltr>{customer.primary_phone}</Ltr> : null],
   ```
   with
   ```text
               [t("phone"), phone ? <Ltr>{phone}</Ltr> : null],
   ```

   The resulting file's Git blob is 41e1f75c1a77ee457a604215501eeab10fc1a536.

9. Check whether `apps/web/src/app/[locale]/app/customers/page.tsx` contains `exportLabel={t("exportCsv")}`; if so record Already Applied when its Git blob is c23ea037141b1f6fb08f811167dfa26faa903776, and otherwise stop and report. Otherwise make exactly this one edit (the customers screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={t("clear")}
   ```
   insert
   ```text
           exportLabel={t("exportCsv")}
   ```

   The resulting file's Git blob is c23ea037141b1f6fb08f811167dfa26faa903776.

10. Check whether `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` contains `import { Letterhead, TotalInWords } from "@/components/crm/letterhead";`; if so record Already Applied when its Git blob is 11066a25603b2e9aa95cf91d6dad802c1b8176fe, and otherwise stop and report. Otherwise make exactly these 7 edits (the invoices screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Day } from "@/components/crm/finance-list";
   ```
   insert
   ```text
   import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
   ```

   b) immediately after the line
   ```text
       <>
   ```
   insert
   ```text
         <Letterhead kind="invoice" branchId={invoice.booking?.branch_id} />
   ```

   c) replace the line
   ```text
               ...optional(invoice.author, t("createdBy"), invoice.author?.full_name),
   ```
   with
   ```text
               ...optional(invoice.author, t("createdBy"), <span key="author" data-print="hide">{invoice.author?.full_name}</span>),
   ```

   d) replace the line
   ```text
               [t("updatedAt"), <When key="updated" value={invoice.updated_at} format={format} />],
   ```
   with
   ```text
               [t("updatedAt"), <span key="updated" data-print="hide"><When value={invoice.updated_at} format={format} /></span>],
   ```

   e) immediately after the lines
   ```text
           />
         </Section>

   ```
   insert
   ```text
         <TotalInWords amount={invoice.total_amount} currency={currency} />

   ```

   f) replace the line
   ```text
                           {t("receipt")} <Ltr>{r.receipt_number}</Ltr>
   ```
   with
   ```text
                           {t("receipt")} {link(`/app/receipts/${r.id}`, r.receipt_number)}
   ```

   g) replace the lines
   ```text
         <Section id="timeline" title={crm("timeline")}>
           <Timeline t={crm} format={format} events={timeline} actors={actors} />
         </Section>
   ```
   with
   ```text
         <div data-print="hide">
           <Section id="timeline" title={crm("timeline")}>
             <Timeline t={crm} format={format} events={timeline} actors={actors} />
           </Section>
         </div>
   ```

   The resulting file's Git blob is 11066a25603b2e9aa95cf91d6dad802c1b8176fe.

11. Check whether `apps/web/src/app/[locale]/app/invoices/page.tsx` contains `exportLabel={crm("exportCsv")}`; if so record Already Applied when its Git blob is 6d24e96cfad2131b4d5a44200bb4aca856652069, and otherwise stop and report. Otherwise make exactly this one edit (the invoices screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={crm("clear")}
   ```
   insert
   ```text
           exportLabel={crm("exportCsv")}
   ```

   The resulting file's Git blob is 6d24e96cfad2131b4d5a44200bb4aca856652069.

12. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `import { WhatsApp } from "@/components/crm/whatsapp";`; if so record Already Applied when its Git blob is fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6, and otherwise stop and report. Otherwise make exactly these 2 edits (the leads screen of one record), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm, Tags } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { WhatsApp } from "@/components/crm/whatsapp";
   ```

   b) immediately after the line
   ```text
           }
   ```
   insert
   ```text
           actions={
             <WhatsApp
               locale={locale}
               phone={phone}
               messages={(["hello", "followUp"] as const).map((key) => [key, { name: lead.customer?.full_name ?? lead.customer_name_snapshot ?? "" }] as const)}
             />
           }
   ```

   The resulting file's Git blob is fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6.

13. Check whether `apps/web/src/app/[locale]/app/leads/page.tsx` contains `exportLabel={t("exportCsv")}`; if so record Already Applied when its Git blob is 8ec26a1b0931c126e80b76005313662698dc7413, and otherwise stop and report. Otherwise make exactly this one edit (the leads screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={t("clear")}
   ```
   insert
   ```text
           exportLabel={t("exportCsv")}
   ```

   The resulting file's Git blob is 8ec26a1b0931c126e80b76005313662698dc7413.

14. Check whether `apps/web/src/app/[locale]/app/my-sales/export/route.ts` contains `import { cairoTime, csvFile, exportCaller } from "@/lib/csv-export";`; if so record Already Applied when its Git blob is fd85edc3c6af00f7a5f68ab9d1d2077149265c0d, and otherwise stop and report. Otherwise make exactly these 6 edits (the CSV export of My sales), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { getTranslations } from "next-intl/server";
   import { routing } from "@/i18n/routing";
   ```
   with
   ```text
   import { getTranslations } from "next-intl/server";
   ```

   b) replace the lines
   ```text
   import { requireStaff } from "@/lib/dal";
   import { toCsv } from "@/lib/sales";
   ```
   with
   ```text
   import { cairoTime, csvFile, exportCaller } from "@/lib/csv-export";
   ```

   c) replace the lines
   ```text
     const { locale: raw } = await params;
     const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
     await requireStaff(locale);
     const query = new URL(request.url).searchParams;
     const period = salesPeriod({ month: query.get("month") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined });
   ```
   with
   ```text
     const { locale, query } = await exportCaller(request, (await params).locale);
     const period = salesPeriod(query);
   ```

   d) replace the line
   ```text
     const csv = toCsv(
   ```
   with
   ```text
     return csvFile(
       `my-sales-${period.firstDate}-${period.lastDate}`,
   ```

   e) replace the line
   ```text
         r.sold_at,
   ```
   with
   ```text
         cairoTime(r.sold_at),
   ```

   f) replace the lines
   ```text
     );
     return new Response(csv, {
       headers: {
         "Content-Type": "text/csv; charset=utf-8",
         "Content-Disposition": `attachment; filename="my-sales-${period.firstDate}-${period.lastDate}.csv"`,
         "Cache-Control": "no-store",
       },
     });
   ```
   with
   ```text
     );
   ```

   The resulting file's Git blob is fd85edc3c6af00f7a5f68ab9d1d2077149265c0d.

15. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `import { LayoutDashboard } from "lucide-react";`; if so record Already Applied when its Git blob is 8a7c43cd4c5e044a771c35d5819ebe92901b9873, and otherwise stop and report. Otherwise make exactly these 10 edits (the workspace with setup steps, today and the live figures), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Building, CalendarCheck, CreditCard, FileText, LayoutDashboard, Megaphone, Users, Wallet, type LucideIcon } from "lucide-react";
   ```
   with
   ```text
   import { LayoutDashboard } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { AccentIcon, Page, PageHeader } from "@/components/app/page";
   ```
   with
   ```text
   import { ModuleCards } from "@/components/app/module-cards";
   import { Page, PageHeader } from "@/components/app/page";
   import { SetupChecklist } from "@/components/app/setup-checklist";
   import { TodayBlock } from "@/components/app/today-block";
   ```

   c) replace the lines
   ```text
   import { ClaimForm } from "@/components/crm/write-forms";
   import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
   import { Link } from "@/i18n/navigation";
   ```
   with
   ```text
   import { ClaimForm } from "@/components/crm/write-forms";
   ```

   d) replace the lines
   ```text

   const ICONS: Record<Module, LucideIcon> = {
     CRM: Users,
     Booking: CalendarCheck,
     Documents: FileText,
     Finance: Wallet,
     Marketing: Megaphone,
     Organization: Building,
     Subscription: CreditCard,
   };

   ```
   with
   ```text

   ```

   e) replace the line
   ```text
     const [staff, modules, memberships, t, tm, tn, tk, tc, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [staff, modules, memberships, t, tk, tc, crm, format] = await Promise.all([
   ```

   f) replace the lines
   ```text
       getTranslations({ locale, namespace: "App" }),
       getTranslations({ locale, namespace: "Modules" }),
       getTranslations({ locale, namespace: "Nav" }),
   ```
   with
   ```text
       getTranslations({ locale, namespace: "App" }),
   ```

   g) immediately after the line
   ```text
     const has = (module: Module) => staff !== null && modules.some((m) => m.module === module);
   ```
   insert
   ```text
     const names = modules.map((m) => m.module);
   ```

   h) immediately after the line
   ```text
         <PageHeader icon={LayoutDashboard} title={staff ? t("greeting", { name: staff.full_name }) : t("title")} />
   ```
   insert
   ```text
         {has("Organization") ? (
           <Suspense>
             <SetupChecklist locale={locale} modules={names} />
           </Suspense>
         ) : null}
   ```

   i) immediately after the line
   ```text
         <DashboardCharts kpis={kpis} bookings={bookings} t={tc} crm={crm} format={format} />
   ```
   insert
   ```text
         {staff ? (
           <Suspense fallback={<Busy className="h-40" />}>
             <TodayBlock locale={locale} />
           </Suspense>
         ) : null}
   ```

   j) replace the lines
   ```text
               <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="modules">
                 {modules.map(({ module, count }) => {
                   const Icon = ICONS[module];
                   return (
                     <li key={module} data-module={module}>
                       <Card className="h-full">
                         <CardHeader className="flex items-center gap-3">
                           <AccentIcon icon={Icon} className="size-9 rounded-lg" />
                           <div className="flex min-w-0 flex-col gap-1">
                             <CardTitle>
                               <h3>{tm(module)}</h3>
                             </CardTitle>
                             <CardDescription>{t("permissions", { count })}</CardDescription>
                           </div>
                         </CardHeader>
                         {module === "CRM" ? (
                           <CardContent className="flex gap-4 text-sm">
                             <Link href="/app/customers" className="font-medium text-primary underline-offset-4 hover:underline">
                               {tn("customers")}
                             </Link>
                             <Link href="/app/leads" className="font-medium text-primary underline-offset-4 hover:underline">
                               {tn("leads")}
                             </Link>
                           </CardContent>
                         ) : null}
                       </Card>
                     </li>
                   );
                 })}
               </ul>
   ```
   with
   ```text
               <Suspense fallback={<Busy className="h-64" />}>
                 <ModuleCards locale={locale} modules={names} branch={branch} />
               </Suspense>
   ```

   The resulting file's Git blob is 8a7c43cd4c5e044a771c35d5819ebe92901b9873.

16. Check whether `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` contains `import { Letterhead, TotalInWords } from "@/components/crm/letterhead";`; if so record Already Applied when its Git blob is e1e261fc3ba31d942ec11c8117ac6ea475619171, and otherwise stop and report. Otherwise make exactly these 14 edits (the quotations screen of one record), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { QuotationItemForm, QuotationMoves } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
   import { QuotationItemForm, QuotationMoves, QuotationRenewal } from "@/components/crm/write-forms";
   ```

   b) replace the line
   ```text
   import { getQuotation, getQuotationOptions } from "@/lib/crm";
   ```
   with
   ```text
   import { getQuotation, getQuotationOptions, listPriceCaps } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";
   ```

   c) replace the line
   ```text
     const [data, options, q, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [data, options, allCaps, q, crm, format] = await Promise.all([
   ```

   d) immediately after the line
   ```text
       getQuotationOptions(),
   ```
   insert
   ```text
       listPriceCaps(),
   ```

   e) immediately after the line
   ```text
     const currency = quotation.currency_code ?? options.currency;
   ```
   insert
   ```text
     const today = zonedDay(since);
     const caps = allCaps
       .filter((cap) => cap.currency_code === currency && cap.valid_from <= today && cap.valid_to >= today)
       .map((cap) => ({ service: cap.service_type_code, category: cap.program_category_code, amount: cap.cap_amount }));
   ```

   f) immediately after the line
   ```text
       <>
   ```
   insert
   ```text
         <Letterhead kind="quotation" branchId={quotation.owner_branch_id} />
   ```

   g) immediately after the line
   ```text
         <QuotationMoves key={quotation.quotation_status_code} quotationId={quotation.id} from={quotation.quotation_status_code} keys={[...options.keys]} hasItems={items.length > 0} />
   ```
   insert
   ```text
         {quotation.quotation_status_code === "sent" && options.keys.has("SEND_QUOTATION") ? <QuotationRenewal key={quotation.valid_until} quotationId={quotation.id} /> : null}
   ```

   h) replace the line
   ```text
               [q("lead"), quotation.lead ? link(`/app/leads/${quotation.lead.id}`, quotation.lead.title) : q("noLead")],
   ```
   with
   ```text
               [q("lead"), <span key="lead" data-print="hide">{quotation.lead ? link(`/app/leads/${quotation.lead.id}`, quotation.lead.title) : q("noLead")}</span>],
   ```

   i) replace the line
   ```text
               [q("updatedAt"), <When key="updated" value={quotation.updated_at} format={format} />],
   ```
   with
   ```text
               [q("updatedAt"), <span key="updated" data-print="hide"><When value={quotation.updated_at} format={format} /></span>],
   ```

   j) replace the line
   ```text
                         <span className="font-medium">{codeLabel(crm, "serviceType", item.service_type_code)}</span>
   ```
   with
   ```text
                         <span className="font-medium">
                           {codeLabel(crm, "serviceType", item.service_type_code)}
                           {item.program_category_code ? ` · ${codeLabel(crm, "pilgrimageCategory", item.program_category_code) ?? item.program_category_code}` : null}
                         </span>
   ```

   k) replace the line
   ```text
             <p className="text-sm text-muted-foreground">{q("itemsDraftOnly")}</p>
   ```
   with
   ```text
             <p className="text-sm text-muted-foreground" data-print="hide">{q("itemsDraftOnly")}</p>
   ```

   l) replace the line
   ```text
             <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} currency={currency} />
   ```
   with
   ```text
             <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} categories={options.categories} caps={caps} currency={currency} />
   ```

   m) immediately after the lines
   ```text
           )}
         </Section>

   ```
   insert
   ```text
         <TotalInWords amount={quotation.total_amount} currency={quotation.currency_code} />

   ```

   n) replace the lines
   ```text
           <RecordBookings
             locale={locale}
             format={format}
             type="quotation"
             id={quotation.id}
             newQuery={quotation.customer ? { customer: quotation.customer.id, quotation: quotation.id } : null}
           />
   ```
   with
   ```text
           <div data-print="hide">
             <RecordBookings
               locale={locale}
               format={format}
               type="quotation"
               id={quotation.id}
               newQuery={quotation.customer ? { customer: quotation.customer.id, quotation: quotation.id } : null}
             />
           </div>
   ```

   The resulting file's Git blob is e1e261fc3ba31d942ec11c8117ac6ea475619171.

17. Check whether `apps/web/src/app/[locale]/app/quotations/page.tsx` contains `exportLabel={crm("exportCsv")}`; if so record Already Applied when its Git blob is 8fba9ef914d05d1e250924521375b1c95651f465, and otherwise stop and report. Otherwise make exactly this one edit (the quotations screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={crm("clear")}
   ```
   insert
   ```text
           exportLabel={crm("exportCsv")}
   ```

   The resulting file's Git blob is 8fba9ef914d05d1e250924521375b1c95651f465.

18. Check whether `apps/web/src/app/[locale]/app/refunds/page.tsx` contains `exportLabel={crm("exportCsv")}`; if so record Already Applied when its Git blob is 0caaafd81c98e35f330399e43ee469af1c8a9ee7, and otherwise stop and report. Otherwise make exactly this one edit (the refunds screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={crm("clear")}
   ```
   insert
   ```text
           exportLabel={crm("exportCsv")}
   ```

   The resulting file's Git blob is 0caaafd81c98e35f330399e43ee469af1c8a9ee7.

19. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `export default function SettingsPage({ params, searchParams }: PageProps<"/[locale]/app/settings">) {`; if so record Already Applied when its Git blob is 004d45ebce3e4a4d81782d74562f988dfbf876b4, and otherwise stop and report. Otherwise make exactly these 15 edits (the account and company settings screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { KeyRound, Languages, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```
   with
   ```text
   import { Bell, Building2, Gauge, KeyRound, Languages, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```

   c) replace the line
   ```text
   import { codeLabel, Ltr } from "@/components/crm/display";
   ```
   with
   ```text
   import { codeLabel, Ltr, money } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   ```

   d) immediately after the line
   ```text
   import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
   ```
   insert
   ```text
   import { CompanyForm, PriceCapEnd, PriceCapForm, RemindersForm } from "@/components/crm/settings-forms";
   ```

   e) replace the line
   ```text
   import { activeRoleCodes, getMemberships, getMfaState, getSession, getStaff, requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getCompanySettings, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";
   import { activeRoleCodes, getMemberships, getMfaState, getPermissionKeys, getSession, getStaff, requireStaff } from "@/lib/dal";
   ```

   f) replace the line
   ```text
    * two-step verification and signing out everywhere.
   ```
   with
   ```text
    * the reminders they want, two-step verification and signing out everywhere. With the settings key, the company's own
    * settings too.
   ```

   g) replace the line
   ```text
   export default function SettingsPage({ params }: PageProps<"/[locale]/app/settings">) {
   ```
   with
   ```text
   export default function SettingsPage({ params, searchParams }: PageProps<"/[locale]/app/settings">) {
   ```

   h) replace the line
   ```text
           <Settings locale={locale} />
   ```
   with
   ```text
           <Settings locale={locale} searchParams={searchParams} />
   ```

   i) replace the line
   ```text
   function Section({ icon: Icon, title, description, children, id }: { icon: typeof UserRound; title: string; description?: string; children: ReactNode; id: string }) {
   ```
   with
   ```text
   function Section({ icon: Icon, title, description, children, id, className }: { icon: typeof UserRound; title: string; description?: string; children: ReactNode; id: string; className?: string }) {
   ```

   j) replace the line
   ```text
       <Card aria-labelledby={`${id}-heading`} role="region" data-testid={`settings-${id}`}>
   ```
   with
   ```text
       <Card className={className} aria-labelledby={`${id}-heading`} role="region" data-testid={`settings-${id}`}>
   ```

   k) replace the line
   ```text
   async function Settings({ locale }: { locale: string }) {
   ```
   with
   ```text
   async function Settings({ locale, searchParams }: { locale: string } & Pick<PageProps<"/[locale]/app/settings">, "searchParams">) {
   ```

   l) replace the line
   ```text
     const [session, staff, memberships, mfa, t, ta] = await Promise.all([
   ```
   with
   ```text
     const [{ saved }, keys, choices, session, staff, memberships, mfa, t, ta] = await Promise.all([
       searchParams,
       getPermissionKeys(),
       getReminderChoices(),
   ```

   m) immediately after the lines
   ```text
           <AppearanceChoice />
         </Section>

   ```
   insert
   ```text
         <Section id="reminders" icon={Bell} title={t("reminders")} description={t("remindersHint")}>
           {saved === "reminders" ? <Saved text={t("saved")} /> : null}
           <RemindersForm choices={choices} />
         </Section>

         {keys.has("MANAGE_TENANT_SETTINGS") ? (
           <Section id="company" icon={Building2} title={t("companySettings")} description={t("companySettingsHint")}>
             {saved === "company" ? <Saved text={t("saved")} /> : null}
             <CompanySettings />
           </Section>
         ) : null}

         {keys.has("MANAGE_TENANT_SETTINGS") ? (
           <Section id="price-caps" icon={Gauge} title={t("caps")} description={t("capsHint")} className="md:col-span-2">
             {saved === "caps" ? <Saved text={t("saved")} /> : null}
             <PriceCaps locale={locale} />
           </Section>
         ) : null}

   ```

   n) immediately after the lines
   ```text
       </div>
     );
   }

   ```
   insert
   ```text
   const Saved = ({ text }: { text: string }) => (
     <p role="status" className="mb-4 text-sm font-medium" data-testid="settings-saved">
       {text}
     </p>
   );

   /** The company's settings, read only for staff who may change them. A stored logo no longer in the list can be kept. */
   async function CompanySettings() {
     const [{ logoPath, licenceNumber, ...values }, images] = await Promise.all([getCompanySettings(), listLogoImages()]);
     const chosen = images.find((image) => image.path === logoPath)?.id;
     return <CompanyForm values={{ ...values, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
   }

   ```

   o) immediately after the lines
   ```text
       </a>
     );
   }
   ```
   insert
   ```text

   /** The price caps in use, each with its switch, then the form for a new one in the company's currency. */
   async function PriceCaps({ locale }: { locale: string }) {
     const [caps, options, t, crm, format] = await Promise.all([
       listPriceCaps(),
       getPriceCapOptions(),
       getTranslations({ locale, namespace: "Settings" }),
       getTranslations({ locale, namespace: "Crm" }),
       getFormatter({ locale }),
     ]);
     const today = zonedDay(new Date().toISOString());
     return (
       <div className="flex flex-col gap-6">
         {caps.length ? (
           <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
             {caps.map((cap) => {
               const label = [codeLabel(crm, "serviceType", cap.service_type_code), codeLabel(crm, "pilgrimageCategory", cap.program_category_code), cap.season_label].filter(Boolean).join(" · ");
               return (
                 <li key={cap.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
                   <div className="min-w-48 flex-1 text-sm">
                     <p className="flex flex-wrap items-center gap-2 font-medium">
                       {label}
                       {cap.valid_to < today ? <Badge variant="secondary">{t("capEnded")}</Badge> : null}
                     </p>
                     <p className="text-muted-foreground">
                       <Day value={cap.valid_from} format={format} /> – <Day value={cap.valid_to} format={format} /> · {cap.source_reference}
                     </p>
                   </div>
                   <span className="font-semibold tabular-nums">{money(format, cap.cap_amount, cap.currency_code)}</span>
                   <PriceCapEnd capId={cap.id} label={label} />
                 </li>
               );
             })}
           </ul>
         ) : (
           <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
         )}
         {options.currency ? <PriceCapForm key={caps.length} categories={options.categories} currency={options.currency} /> : <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>}
       </div>
     );
   }
   ```

   The resulting file's Git blob is 004d45ebce3e4a4d81782d74562f988dfbf876b4.

20. Check whether `apps/web/src/app/[locale]/app/statements/page.tsx` contains `import { buttonVariants } from "@/components/ui/button";`; if so record Already Applied when its Git blob is c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640, and otherwise stop and report. Otherwise make exactly these 9 edits (the statements screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { SearchForm } from "@/components/crm/search-form";
   ```
   insert
   ```text
   import { buttonVariants } from "@/components/ui/button";
   ```

   b) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { cn } from "cn";
   ```

   c) immediately after the line
   ```text
                 format={format}
   ```
   insert
   ```text
                 label={t("statement")}
                 open={(name) => t("openStatement", { name })}
   ```

   d) immediately after the line
   ```text
                   href: r.supplier_id ? `/app/suppliers/${r.supplier_id}` : null,
   ```
   insert
   ```text
                   statement: r.supplier_id ? { pathname: `/app/statements/supplier/${r.supplier_id}`, query: { currency: r.currency_code ?? "" } } : null,
   ```

   e) immediately after the lines
   ```text
               testid="customer-balance"
               format={format}
   ```
   insert
   ```text
               label={t("statement")}
               open={(name) => t("openStatement", { name })}
   ```

   f) immediately after the line
   ```text
                 href: r.customer_id ? `/app/customers/${r.customer_id}` : null,
   ```
   insert
   ```text
                 statement: options.mayView && r.customer_id ? { pathname: `/app/statements/customer/${r.customer_id}`, query: { currency: r.currency_code ?? "" } } : null,
   ```

   g) immediately after the line
   ```text
     href: string | null;
   ```
   insert
   ```text
     statement: { pathname: string; query: { currency: string } } | null;
   ```

   h) replace the lines
   ```text
   /** One row per party and currency: the name opens the party, the figures wrap under it on a phone, the balance last. */
   function Balances({ rows, format, testid }: { rows: Balance[]; format: Formatter; testid: string }) {
   ```
   with
   ```text
   /** One row per party and currency: the name opens the party, the figures wrap under it on a phone, the balance, then its statement. */
   function Balances({ rows, format, testid, label, open }: { rows: Balance[]; format: Formatter; testid: string; label: string; open: (name: string) => string }) {
   ```

   i) immediately after the line
   ```text
               </dl>
   ```
   insert
   ```text
               {row.statement ? (
                 <Link href={row.statement} aria-label={open(row.name)} data-print="hide" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit")}>
                   <ScrollText aria-hidden />
                   {label}
                 </Link>
               ) : null}
   ```

   The resulting file's Git blob is c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640.

21. Check whether `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` contains `exportLabel={crm("exportCsv")}`; if so record Already Applied when its Git blob is e4d34d45207885088f334a306e888ea49d9d7ce4, and otherwise stop and report. Otherwise make exactly this one edit (the supplier payments screen), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           clear={crm("clear")}
   ```
   insert
   ```text
           exportLabel={crm("exportCsv")}
   ```

   The resulting file's Git blob is e4d34d45207885088f334a306e888ea49d9d7ce4.

22. Check whether `apps/web/src/app/[locale]/app/team-sales/export/route.ts` contains `import { csvFile, exportCaller, noExport } from "@/lib/csv-export";`; if so record Already Applied when its Git blob is 01cd4abb4d9326507e3d18e8e1600c1e596647bf, and otherwise stop and report. Otherwise make exactly these 6 edits (the CSV export of the team sales), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { getTranslations } from "next-intl/server";
   import { routing } from "@/i18n/routing";
   ```
   with
   ```text
   import { getTranslations } from "next-intl/server";
   ```

   b) replace the lines
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { toCsv } from "@/lib/sales";
   ```
   with
   ```text
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";
   ```

   c) replace the lines
   ```text
     const { locale: raw } = await params;
     const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
     await requireStaff(locale);
   ```
   with
   ```text
     const { locale, keys, query } = await exportCaller(request, (await params).locale);
   ```

   d) replace the lines
   ```text
     if (!(await getPermissionKeys()).has("VIEW_FINANCIAL_DOCUMENTS")) return new Response(t("noKey"), { status: 403, headers: { "Cache-Control": "no-store" } });
     const query = new URL(request.url).searchParams;
     const period = salesPeriod({ month: query.get("month") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined });
   ```
   with
   ```text
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     const period = salesPeriod(query);
   ```

   e) replace the line
   ```text
     const csv = toCsv(
   ```
   with
   ```text
     return csvFile(
       `team-sales-${period.firstDate}-${period.lastDate}`,
   ```

   f) replace the lines
   ```text
     );
     return new Response(csv, {
       headers: {
         "Content-Type": "text/csv; charset=utf-8",
         "Content-Disposition": `attachment; filename="team-sales-${period.firstDate}-${period.lastDate}.csv"`,
         "Cache-Control": "no-store",
       },
     });
   ```
   with
   ```text
     );
   ```

   The resulting file's Git blob is 01cd4abb4d9326507e3d18e8e1600c1e596647bf.

23. Check whether `apps/web/src/app/[locale]/app/team-sales/page.tsx` contains `import { ChartNoAxesColumn } from "lucide-react";`; if so record Already Applied when its Git blob is 3faf7b02c4f024ea444936166473cee39dd258ae, and otherwise stop and report. Otherwise make exactly these 8 edits (the Team sales screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Banknote, ChartNoAxesColumn } from "lucide-react";
   ```
   with
   ```text
   import { ChartNoAxesColumn } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   ```

   c) replace the line
   ```text
   import { Page, PageHeader, Surface } from "@/components/app/page";
   ```
   with
   ```text
   import { Page, PageHeader } from "@/components/app/page";
   ```

   d) replace the line
   ```text
   import { Empty, money } from "@/components/crm/display";
   ```
   with
   ```text
   import { Empty } from "@/components/crm/display";
   import { ProfitReport } from "@/components/crm/profit";
   ```

   e) replace the lines
   ```text
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Card, CardContent } from "@/components/ui/card";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   ```
   with
   ```text
   import { SalesPeriod } from "@/components/crm/sales-period";
   ```

   f) replace the lines
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { teamTotals } from "@/lib/sales";

   const NUMBER = "text-end tabular-nums";
   ```
   with
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```

   g) replace the line
   ```text
     const [{ rows, currency }, format] = await Promise.all([listTeamSales({ from: period.from, to: period.to, branch: branch?.id }), getFormatter({ locale })]);
   ```
   with
   ```text
     const { rows, currency } = await listTeamSales({ from: period.from, to: period.to, branch: branch?.id });
   ```

   h) replace the lines
   ```text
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
   ```
   with
   ```text
           <ProfitReport
             locale={locale}
             rows={rows.map((r) => ({ ...r, key: `${r.sales_owner_user_id}-${r.currency_code}`, name: r.seller_name ? <bdi>{r.seller_name}</bdi> : t("unassigned") }))}
             currency={currency}
             group={t("seller")}
             label={t("tableLabel")}
             note={t("sellers", { count: sellers })}
             testid={{ totals: "team-totals", row: "seller-row" }}
           />
   ```

   The resulting file's Git blob is 3faf7b02c4f024ea444936166473cee39dd258ae.

24. Check whether `apps/web/src/app/[locale]/layout.tsx` contains `title: "ORVION",`; if so record Already Applied when its Git blob is e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c, and otherwise stop and report. Otherwise make exactly this one edit (the page frame, naming the browser and home screen icons), each matched once, and change nothing else:

   a) replace the line
   ```text
   export const metadata: Metadata = { title: "ORVION" };
   ```
   with
   ```text
   export const metadata: Metadata = {
     title: "ORVION",
     // Named here, not by an `apple-icon` file: that route has no file extension, so the locale proxy answers it with a page.
     icons: { icon: { url: "/icon.svg", type: "image/svg+xml", sizes: "any" }, apple: { url: "/icons/apple-180.png", sizes: "180x180" } },
   };
   ```

   The resulting file's Git blob is e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c.

25. Check whether `apps/web/src/app/actions/crm.ts` contains `export async function renewQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {`; if so record Already Applied when its Git blob is 2992068964c1479fcf741f6fd820cbbbecbe070b, and otherwise stop and report. Otherwise make exactly these 4 edits (the CRM write actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseQuotationMoveForm,
   ```
   insert
   ```text
     parseQuotationRenewalForm,
   ```

   b) replace the line
   ```text
   const ITEM_FIELDS = ["serviceType", "quantity", "unitPrice", "description"] as const;
   ```
   with
   ```text
   const ITEM_FIELDS = ["serviceType", "quantity", "unitPrice", "description", "category"] as const;
   ```

   c) immediately after the lines
   ```text
       p_unit_price: input.unitPrice,
       p_description: input.description ?? undefined,
   ```
   insert
   ```text
       p_program_category_code: input.category ?? undefined,
   ```

   d) immediately after the lines
   ```text
     if (formData.get("back") === "board") return redirect({ href: "/app/quotations/board", locale: localeOf(formData) });
     return quotationPage(input.quotationId, formData);
   }

   ```
   insert
   ```text
   /** A later last day for a sent quotation (renew_quotation, SEND_QUOTATION); a replay finds the day already set. */
   export async function renewQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["validUntil"]);
     const parsed = parseQuotationRenewalForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("renew_quotation", { p_quotation_id: input.quotationId, p_valid_until: input.validUntil });
     if (error) {
       const refused = await settle(
         getQuotationState(input.quotationId),
         error,
         (quotation) => quotation.valid_until !== null && Date.parse(quotation.valid_until) === Date.parse(input.validUntil),
         (quotation) => quotation.quotation_status_code === "sent",
       );
       if (refused) return { error: refused, values };
     }
     return quotationPage(input.quotationId, formData);
   }

   ```

   The resulting file's Git blob is 2992068964c1479fcf741f6fd820cbbbecbe070b.

26. Check whether `apps/web/src/app/actions/finance.ts` contains `export async function setSalesTarget(_prev: WriteState, formData: FormData): Promise<WriteState> {`; if so record Already Applied when its Git blob is 6e53b4726553aed28f285435d4c356a586d327b0, and otherwise stop and report. Otherwise make exactly these 5 edits (the finance write actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     findOwnSupplierPayment,
   ```
   insert
   ```text
     getCancellationSettlement,
   ```

   b) immediately after the line
   ```text
     getInvoiceState,
   ```
   insert
   ```text
     getPaymentSchedule,
   ```

   c) immediately after the line
   ```text
     echo,
   ```
   insert
   ```text
     parseInstalmentPlanForm,
   ```

   d) immediately after the line
   ```text
     parseRefundMoveForm,
   ```
   insert
   ```text
     parseSalesTargetForm,
     parseSalesTargetRemoval,
     parseSettlementForm,
   ```

   e) immediately after the lines
   ```text
     return page("/app/supplier-payments", formData);
   }
   ```
   insert
   ```text

   /** An employee's sales target for a month in the company's currency (set_sales_target, MANAGE_USERS); a second one replaces the first. */
   export async function setSalesTarget(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["userId", "amount"]);
     const parsed = parseSalesTargetForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const currency = await getTenantCurrency();
     if (!currency) return { error: "noCurrency", values };
     const { userId, month, amount } = parsed.value;
     const { error } = await supabase.rpc("set_sales_target", {
       p_user_id: userId,
       p_month: month,
       p_currency_code: currency,
       p_amount: amount,
     });
     if (error) return { error: writeError(error), values };
     return page(`/app/targets?month=${month.slice(0, 7)}`, formData);
   }

   /** Remove one target: set_sales_target reads a null amount as "none" (its generated type cannot say so). */
   export async function removeSalesTarget(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseSalesTargetRemoval(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { userId, month, currency } = parsed.value;
     const { error } = await supabase.rpc("set_sales_target", {
       p_user_id: userId,
       p_month: month,
       p_currency_code: currency,
       p_amount: null as unknown as number,
     });
     if (error) return { error: writeError(error), values: {} };
     return page(`/app/targets?month=${month.slice(0, 7)}`, formData);
   }

   /**
    * The booking's price in one currency as dated, issued invoices (create_instalment_plan, CREATE_INVOICE). The database
    * refuses a second plan, so a refusal is a replay when the schedule already holds exactly the instalments sent.
    */
   export async function createInstalmentPlan(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = {};
     const parsed = parseInstalmentPlanForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { bookingId, currency, instalments } = parsed.value;
     const { error } = await supabase.rpc("create_instalment_plan", { p_booking_id: bookingId, p_currency_code: currency, p_instalments: instalments });
     if (error) {
       const lines = (rows: { due_date: string; amount: number }[]) => rows.map((r) => `${r.due_date} ${r.amount.toFixed(2)}`).sort().join();
       const now = (await getPaymentSchedule(bookingId)).filter((r) => r.currency_code === currency);
       const same = lines(now.map((r) => ({ due_date: r.due_date, amount: Number(r.total_amount) }))) === lines(instalments);
       if (!same) return { error: writeError(error), values };
     }
     return page(`/app/bookings/${bookingId}`, formData);
   }

   /**
    * Cancels a service, or settles one already cancelled, with what the customer and the supplier get back
    * (cancel_with_supplier_penalty, RECORD_REFUND). Settling twice is refused, so the same two refunds are a replay.
    */
   export async function settleCancellation(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["cancellationReason", "refundReason", "reason"]);
     const parsed = parseSettlementForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.rpc("cancel_with_supplier_penalty", {
       p_booking_item_id: input.itemId,
       p_customer_refund: input.customerRefund,
       p_supplier_refund: input.supplierRefund,
       p_cancellation_reason_code: input.cancellationReason ?? undefined,
       p_refund_reason_code: input.refundReason,
       p_reason: input.reason ?? undefined,
     });
     if (error) {
       const now = (await getCancellationSettlement(input.bookingId)).find((r) => r.booking_item_id === input.itemId);
       const same = !!now && Number(now.customer_refund) === input.customerRefund && Number(now.supplier_refund) === input.supplierRefund;
       if (!same || input.customerRefund + input.supplierRefund === 0) return { error: writeError(error), values };
     }
     return page(`/app/bookings/${input.bookingId}`, formData);
   }
   ```

   The resulting file's Git blob is 6e53b4726553aed28f285435d4c356a586d327b0.

27. Check whether `apps/web/src/components/app/page.tsx` contains `<Link href={href} data-print="hide" className="inline-flex min-h-8 w-fit items-center gap-1 rounded-`; if so record Already Applied when its Git blob is f345b44f99fb458e7acad788ef78c31a04b1a47c, and otherwise stop and report. Otherwise make exactly this one edit (the page frame), each matched once, and change nothing else:

   a) replace the line
   ```text
       <Link href={href} className="inline-flex min-h-8 w-fit items-center gap-1 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
   ```
   with
   ```text
       <Link href={href} data-print="hide" className="inline-flex min-h-8 w-fit items-center gap-1 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
   ```

   The resulting file's Git blob is f345b44f99fb458e7acad788ef78c31a04b1a47c.

28. Check whether `apps/web/src/components/app/sections.ts` contains `// After the tasks, which keep their place (and their count) in the phone's bar. staff_agenda shows only what each`; if so record Already Applied when its Git blob is e76b9390439f726e4d8eef8649c7c8d3aa4f15ce, and otherwise stop and report. Otherwise make exactly these 6 edits (the menu groups and sections in one list), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { BadgeDollarSign, Building2, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, HandCoins, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, Truck, Undo2, UserCog, Users, type LucideIcon } from "lucide-react";
   ```
   with
   ```text
   import { BadgeDollarSign, Building2, CalendarClock, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, Funnel, HandCoins, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, Target, TrendingUp, Truck, Undo2, UserCog, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
   ```

   b) replace the line
   ```text
     key: "workspace" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "documents" | "marketing" | "adminUsers" | "adminBranches" | "adminRoles" | "settings";
   ```
   with
   ```text
     key: "workspace" | "agenda" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "targets" | "cash" | "margins" | "documents" | "marketing" | "segments" | "conversion" | "adminUsers" | "adminBranches" | "adminRoles" | "settings";
   ```

   c) immediately after the line
   ```text
         { href: "/app/tasks", key: "tasks", icon: ListTodo, module: "CRM" },
   ```
   insert
   ```text
         // After the tasks, which keep their place (and their count) in the phone's bar. staff_agenda shows only what each
         // reader's permissions let them see, so every role has it.
         { href: "/app/agenda", key: "agenda", icon: CalendarClock, module: null },
   ```

   d) immediately after the line
   ```text
         { href: "/app/my-sales", key: "mySales", icon: BadgeDollarSign, module: "CRM" },
   ```
   insert
   ```text
         { href: "/app/targets", key: "targets", icon: Target, module: "CRM" },
   ```

   e) immediately after the line
   ```text
         { href: "/app/team-sales", key: "teamSales", icon: ChartNoAxesColumn, module: "Finance" },
   ```
   insert
   ```text
         { href: "/app/margins", key: "margins", icon: TrendingUp, module: "Finance" },
         { href: "/app/cash", key: "cash", icon: Wallet, module: "Finance" },
   ```

   f) replace the line
   ```text
     { id: "marketing", label: "Shell.groupMarketing", items: [{ href: "/app/marketing", key: "marketing", icon: Megaphone, module: "Marketing" }] },
   ```
   with
   ```text
     {
       id: "marketing",
       label: "Shell.groupMarketing",
       items: [
         { href: "/app/marketing", key: "marketing", icon: Megaphone, module: "Marketing" },
         { href: "/app/segments", key: "segments", icon: UsersRound, module: "Marketing" },
         { href: "/app/conversion", key: "conversion", icon: Funnel, module: "Marketing" },
       ],
     },
   ```

   The resulting file's Git blob is e76b9390439f726e4d8eef8649c7c8d3aa4f15ce.

29. Check whether `apps/web/src/components/crm/finance-forms.tsx` contains `export const AMOUNT_PATTERN = "\\d{1,12}(\\.\\d{1,2})?";`; if so record Already Applied when its Git blob is dd3e27065e0541e85a772d35b27611a496ec7840, and otherwise stop and report. Otherwise make exactly these 7 edits (the finance forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { advanceRefund, createInvoice, issueReceipt, moveInvoice, recordPayment, recordRefund, recordSupplierPayment } from "@/app/actions/finance";
   ```
   with
   ```text
   import { advanceRefund, createInvoice, issueReceipt, moveInvoice, recordPayment, recordRefund, recordSupplierPayment, removeSalesTarget, setSalesTarget } from "@/app/actions/finance";
   ```

   b) replace the line
   ```text
   const AMOUNT_PATTERN = "\\d{1,12}(\\.\\d{1,2})?";
   ```
   with
   ```text
   export const AMOUNT_PATTERN = "\\d{1,12}(\\.\\d{1,2})?";
   ```

   c) replace the line
   ```text
   function AmountField({ id, label, hint, value }: { id: string; label: string; hint?: string; value?: string }) {
   ```
   with
   ```text
   /** An amount above or at zero. With `onChange` the caller holds the value, to work something out from it as it is typed. */
   export function AmountField({
     id,
     name = id,
     label,
     hint,
     value,
     required = true,
     onChange,
   }: {
     id: string;
     name?: string;
     label: string;
     hint?: string;
     value?: string;
     required?: boolean;
     onChange?: (value: string) => void;
   }) {
   ```

   d) replace the line
   ```text
           name={id}
   ```
   with
   ```text
           name={name}
   ```

   e) replace the line
   ```text
           required
   ```
   with
   ```text
           required={required}
   ```

   f) replace the line
   ```text
           defaultValue={value}
   ```
   with
   ```text
           {...(onChange ? { value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) } : { defaultValue: value })}
   ```

   g) immediately after the lines
   ```text
           <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("reference")} values={v} />
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }
   ```
   insert
   ```text

   /** One employee's sales target for the month on screen (MANAGE_USERS); setting it again replaces the amount. */
   export function SalesTargetForm({ month, currency, staff }: { month: string; currency: string; staff: { id: string; name: string }[] }) {
     const t = useTranslations("Targets");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(setSalesTarget, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("set")} data-print="hide" className={FORM}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="month" value={month} />
         <FieldGroup>
           <h2 className="text-base font-semibold">{t("set")}</h2>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="userId">{t("employee")}</FieldLabel>
             <NativeSelect id="userId" name="userId" required defaultValue={v?.userId ?? ""} className="w-full">
               <NativeSelectOption value="" disabled>
                 {t("choose")}
               </NativeSelectOption>
               {staff.map((s) => (
                 <NativeSelectOption key={s.id} value={s.id}>
                   {s.name}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
           </Field>
           <AmountField id="amount" label={t("amount", { currency })} hint={t("amountHint")} value={v?.amount} />
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("save")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** Remove one employee's target for the month; what they sold stays. */
   export function SalesTargetRemove({ userId, name, month, currency }: { userId: string; name: string; month: string; currency: string }) {
     const t = useTranslations("Targets");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(removeSalesTarget, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} data-print="hide" className="mt-auto flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="userId" value={userId} />
         <input type="hidden" name="month" value={month} />
         <input type="hidden" name="currency" value={currency} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="ghost" size="sm" disabled={!hydrated || pending} aria-label={t("removeOf", { name })} className="w-fit">
           {pending ? c("pending") : t("remove")}
         </Button>
       </form>
     );
   }
   ```

   The resulting file's Git blob is dd3e27065e0541e85a772d35b27611a496ec7840.

30. Check whether `apps/web/src/components/crm/finance-list.tsx` contains `import { isPastDue } from "@/lib/crm-params";`; if so record Already Applied when its Git blob is 9d9017c075360a9bf975a97cded5bece0396d634, and otherwise stop and report. Otherwise make exactly these 2 edits (the finance lists), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import type { InvoiceRow, RefundRow, SupplierPaymentRow } from "@/lib/crm";
   ```
   insert
   ```text
   import { isPastDue } from "@/lib/crm-params";
   ```

   b) immediately after the line
   ```text
                 <span className={AMOUNT}>{money(format, row.total_amount, row.currency_code)}</span>
   ```
   insert
   ```text
                 {isPastDue(row) ? <FinanceStatusBadge t={crm} group="invoiceStatus" code="overdue" /> : null}
   ```

   The resulting file's Git blob is 9d9017c075360a9bf975a97cded5bece0396d634.

31. Check whether `apps/web/src/components/crm/sales-period.tsx` contains `import { Search } from "lucide-react";`; if so record Already Applied when its Git blob is 180ea22ca9f4f0a05ba096b1c39b5405f0e0fa1a, and otherwise stop and report. Otherwise make exactly these 8 edits (the period, export and print bar), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
   ```
   with
   ```text
   import { Search } from "lucide-react";
   ```

   b) replace the lines
   ```text
   import { PrintButton } from "@/components/app/print-button";
   import { Button, buttonVariants } from "@/components/ui/button";
   ```
   with
   ```text
   import { StepNav } from "@/components/crm/step-nav";
   import { Button } from "@/components/ui/button";
   ```

   c) replace the lines
   ```text
   import { getPathname, Link } from "@/i18n/navigation";
   import { MAX_PERIOD_DAYS, type salesPeriod } from "@/lib/crm-params";
   import { cn } from "cn";
   ```
   with
   ```text
   import { getPathname } from "@/i18n/navigation";
   import { compactQuery, MAX_PERIOD_DAYS, type salesPeriod } from "@/lib/crm-params";
   ```

   d) replace the lines
   ```text
    * The period of a sales page (My sales, Team sales): month arrows, a chosen range, the CSV export and print, then the
    * period as a heading, with the branch when only one is shown. The export lives at `path`/export.
   ```
   with
   ```text
    * The period of a report (My sales, Team sales, Margins): month arrows, a chosen range, the CSV export and print, then the
    * period as a heading, with the branch when only one is shown. The export lives at `path`/export. `keep` holds the
    * page's other choices (a currency, a grouping) through every link, the form and the export.
   ```

   e) replace the line
   ```text
   export async function SalesPeriod({ locale, path, period, place }: { locale: string; path: string; period: ReturnType<typeof salesPeriod>; place?: string }) {
   ```
   with
   ```text
   export async function SalesPeriod({
     locale,
     path,
     period,
     place,
     keep = {},
   }: {
     locale: string;
     path: string;
     period: ReturnType<typeof salesPeriod>;
     place?: string;
     keep?: Record<string, string | undefined>;
   }) {
   ```

   f) replace the lines
   ```text
     const range = new URLSearchParams({ from: period.firstDate, to: period.lastDate }).toString();
     const nav = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));
   ```
   with
   ```text
     const kept = compactQuery(keep);
     const range = new URLSearchParams({ ...kept, from: period.firstDate, to: period.lastDate }).toString();
   ```

   g) replace the lines
   ```text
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
   ```
   with
   ```text
         <StepNav
           label={t("periods")}
           prev={period.prev ? { href: { pathname: path, query: { ...kept, month: period.prev } }, label: t("prev") } : null}
           next={period.next ? { href: { pathname: path, query: { ...kept, month: period.next } }, label: t("next") } : null}
           home={{ href: { pathname: path, query: kept }, label: t("thisMonth") }}
           exportFile={{ href: `/${locale}${path}/export?${range}`, label: t("export") }}
           print={t("print")}
         />
   ```

   h) immediately after the line
   ```text
         >
   ```
   insert
   ```text
           {Object.entries(kept).map(([name, value]) => (
             <input key={name} type="hidden" name={name} value={value} />
           ))}
   ```

   The resulting file's Git blob is 180ea22ca9f4f0a05ba096b1c39b5405f0e0fa1a.

32. Check whether `apps/web/src/components/crm/search-form.tsx` contains `import { Download, Search } from "lucide-react";`; if so record Already Applied when its Git blob is 117b36503be6b93fb71cdd640885d2d9d4833855, and otherwise stop and report. Otherwise make exactly these 4 edits (the list search form with its export link), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Search } from "lucide-react";
   ```
   with
   ```text
   import { Download, Search } from "lucide-react";
   ```

   b) immediately after the line
   ```text
     clear,
   ```
   insert
   ```text
     exportLabel,
   ```

   c) immediately after the line
   ```text
     clear: string;
   ```
   insert
   ```text
     /** Names the CSV link of a list `app/export/[list]` serves; the file holds every row this search and these filters find. */
     exportLabel?: string;
   ```

   d) immediately after the line
   ```text
           ) : null}
   ```
   insert
   ```text
           {exportLabel ? (
             <Button asChild variant="outline">
               <a href={getPathname({ href: { pathname: pathname.replace("/app/", "/app/export/"), query: compactQuery({ ...kept, q: q || undefined }) }, locale })} data-testid="export-csv">
                 <Download aria-hidden />
                 {exportLabel}
               </a>
             </Button>
           ) : null}
   ```

   The resulting file's Git blob is 117b36503be6b93fb71cdd640885d2d9d4833855.

33. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `export function QuotationRenewal({ quotationId }: { quotationId: string }) {`; if so record Already Applied when its Git blob is 4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156, and otherwise stop and report. Otherwise make exactly these 9 edits (the CRM write forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useActionState, useState } from "react";
   ```

   b) immediately after the line
   ```text
     createQuotation,
   ```
   insert
   ```text
     renewQuotation,
   ```

   c) replace the line
   ```text
   import { DOCUMENT_ACCEPT } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { DOCUMENT_ACCEPT, isPilgrimage } from "@/lib/crm-forms";
   ```

   d) replace the line
   ```text
   export function QuotationItemForm({ quotationId, since, services, currency }: { quotationId: string; since: string; services: string[]; currency: string }) {
   ```
   with
   ```text
   export function QuotationItemForm({
     quotationId,
     since,
     services,
     categories,
     caps,
     currency,
   }: {
     quotationId: string;
     since: string;
     services: string[];
     categories: string[];
     /** Today's price caps in the quotation's currency; a service with any cap needs a category. */
     caps: { service: string; category: string; amount: number }[];
     currency: string;
   }) {
     const crm = useTranslations("Crm");
     const format = useFormatter();
   ```

   e) immediately after the lines
   ```text
     const [state, action, pending] = useActionState(addQuotationItem, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
   ```
   insert
   ```text
     const [service, setService] = useState("");
     const capped = caps.filter((cap) => cap.service === service);
   ```

   f) replace the lines
   ```text
     const capped = caps.filter((cap) => cap.service === service);
     return (
       <form action={action} aria-label={t("addItem")} className="surface p-4">
   ```
   with
   ```text
     const capped = caps.filter((cap) => cap.service === service);
     return (
       <form
         action={action}
         aria-label={t("addItem")}
         className="surface p-4"
         onChange={(event) => {
           const field = event.target;
           if (field instanceof HTMLSelectElement && field.name === "serviceType") setService(field.value);
         }}
       >
   ```

   g) immediately after the lines
   ```text
               <Input id="unitPrice" name="unitPrice" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.unitPrice} />
             </Field>
           </div>
   ```
   insert
   ```text
           {isPilgrimage(service) ? (
             <div className="flex flex-col gap-2">
               <CodeSelect
                 id="category"
                 label={t("category")}
                 group="pilgrimageCategory"
                 codes={categories}
                 required={capped.length > 0}
                 empty={capped.length > 0 ? undefined : t("noCategory")}
                 value={v?.category}
               />
               {capped.length > 0 ? (
                 <p className="text-sm text-muted-foreground" data-testid="cap-hint">
                   {t("capHint", {
                     caps: capped.map((cap) => `${codeLabel(crm, "pilgrimageCategory", cap.category) ?? cap.category} ${format.number(cap.amount, { style: "currency", currency })}`).join(" · "),
                   })}
                 </p>
               ) : null}
             </div>
           ) : null}
   ```

   h) immediately after the lines
   ```text
         ) : null}
       </form>
     );
   }

   ```
   insert
   ```text
   /** A sent quotation given a later last day, instead of a new quotation with the same prices (renew_quotation). */
   export function QuotationRenewal({ quotationId }: { quotationId: string }) {
     const t = useTranslations("Quotations");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(renewQuotation, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("renew")} className="flex flex-col gap-3 surface p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="quotationId" value={quotationId} />
         <WriteAlert error={state?.error} />
         <Field>
           <FieldLabel htmlFor="validUntil">{t("renewUntil")}</FieldLabel>
           <Input id="validUntil" name="validUntil" type="date" dir="ltr" required className="w-fit" aria-describedby="validUntil-hint" defaultValue={state?.values?.validUntil} />
           <FieldDescription id="validUntil-hint">{t("renewHint")}</FieldDescription>
         </Field>
         <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("renew")}
         </Button>
       </form>
     );
   }

   ```

   i) replace the line
   ```text
   function CountrySelect({ id, name, label, countries, value }: { id: string; name: string; label: string; countries: readonly Country[]; value?: string }) {
   ```
   with
   ```text
   export function CountrySelect({ id, name, label, countries, value }: { id: string; name: string; label: string; countries: readonly Country[]; value?: string }) {
   ```

   The resulting file's Git blob is 4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156.

34. Check whether `apps/web/src/components/ui/dropdown-menu.tsx` contains `function DropdownMenuItem({`; if so record Already Applied when its Git blob is 37ab239396dd3cf988747e9048f977ef94a14418, and otherwise stop and report. Otherwise make exactly these 2 edits (the menu component with a plain item), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       </DropdownMenuPrimitive.Portal>
     )
   }

   ```
   insert
   ```text
   function DropdownMenuItem({
     className,
     ...props
   }: React.ComponentProps<typeof DropdownMenuPrimitive.Item>) {
     return (
       <DropdownMenuPrimitive.Item
         data-slot="dropdown-menu-item"
         className={cn(
           "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
           className
         )}
         {...props}
       />
     )
   }

   ```

   b) immediately after the line
   ```text
     DropdownMenuContent,
   ```
   insert
   ```text
     DropdownMenuItem,
   ```

   The resulting file's Git blob is 37ab239396dd3cf988747e9048f977ef94a14418.

35. Check whether `apps/web/src/components/ui/native-select.tsx` contains `{/* React resets a form after its action, and a select then goes back to the option it was first drawn with, not to a`; if so record Already Applied when its Git blob is 064e793c34a88fd0824310200cc07aa38266184c, and otherwise stop and report. Otherwise make exactly these 2 edits (the select component that keeps a refused value), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       >
   ```
   insert
   ```text
         {/* React resets a form after its action, and a select then goes back to the option it was first drawn with, not to a
             changed defaultValue (the fields' own refused values). A new default therefore draws the select anew. */}
   ```

   b) immediately after the line
   ```text
         <select
   ```
   insert
   ```text
           key={String(props.defaultValue)}
   ```

   The resulting file's Git blob is 064e793c34a88fd0824310200cc07aa38266184c.

36. Check whether `apps/web/src/help/ar.ts` contains `targets: {`; if so record Already Applied when its Git blob is 06661ab788c94d1dc57672c5f6f892aea05f212b, and otherwise stop and report. Otherwise make exactly these 14 edits (the Arabic Help guide), each matched once, and change nothing else:

   a) replace the line
   ```text
       about: "يومك في نظرة: فرصك ومبيعاتك وحجوزاتك، والأقسام التي يمكنك فتحها.",
   ```
   with
   ```text
       about: "يومك في نظرة: المطلوب اليوم، وفرصك ومبيعاتك وحجوزاتك، وما ينتظر في كل قسم يمكنك فتحه.",
   ```

   b) replace the lines
   ```text
         "اضغط قسمًا من وحداتك لفتحه.",
         "ابدأ يومك من [Nav.tasks]: المتأخر يأتي أولًا.",
   ```
   with
   ```text
         "تحت [App.modules] اضغط رقمًا لفتح القائمة التي وراءه، أو اسم صفحة لفتحها.",
         "ابدأ يومك من [Today.title] ثم [Nav.tasks]: المتأخر يأتي أولًا.",
   ```

   c) replace the line
   ```text
       tips: ["اضغط عنوان مجموعة في القائمة الجانبية لطيها، ويتذكر التطبيق ذلك على هذا الجهاز."],
   ```
   with
   ```text
       tips: ["في الشركة الجديدة يعرض [Setup.title] الخطوات الأولى للمدير، ويضع علامة على كل خطوة عند إتمامها.", "اضغط عنوان مجموعة في القائمة الجانبية لطيها، ويتذكر التطبيق ذلك على هذا الجهاز."],
   ```

   d) immediately after the line
   ```text
         "في صفحة العميل استخدم [Crm.write.logInteraction] بعد كل مكالمة أو رسالة، و[Crm.write.addNote] لما ينبغي أن يعرفه زملاؤك.",
   ```
   insert
   ```text
         "اضغط [WhatsApp.open] لفتح محادثة بنص جاهز بالعربية أو الإنجليزية. لا يُرسل شيء حتى ترسله أنت من واتساب.",
   ```

   e) immediately after the line
   ```text
         "رتّب القائمة حسب موعد المتابعة لتعرف بمن تتصل أولًا.",
   ```
   insert
   ```text
         "اضغط [WhatsApp.open] في صفحة الفرصة لمراسلة العميل بنص جاهز.",
   ```

   f) immediately after the lines
   ```text
       tips: ["أضف المهمة من صفحة عميل أو فرصة أو حجز لتبقى مرتبطة بذلك السجل."],
     },
   ```
   insert
   ```text
     agenda: {
       about: "قائمة واحدة لكل ما له تاريخ: المهام والرحلات والمواعيد النهائية والمدفوعات وانتهاء الصلاحية وأعياد الميلاد.",
       steps: [
         "اختر ما تريد رؤيته في الأعلى، وعدد الأيام.",
         "اضغط أي بند لفتح سجله. الرحلة التي عليها مراجعات مفتوحة تفتح [Bookings.checklist.title].",
         "في [Agenda.view.birthdays] اضغط [WhatsApp.open] لإرسال التهنئة. أنت تقرأ النص وترسله بنفسك.",
         "تعرض [Agenda.view.visa] كل طلبات التأشيرة حسب المرحلة، والأطول انتظارًا أولًا.",
       ],
       tips: ["ترى فقط ما يسمح به دورك."],
     },
   ```

   g) immediately after the line
   ```text
         "اضغط [Quotations.move.sent]، ثم [Quotations.print] لتعطي العميل نسخة.",
   ```
   insert
   ```text
         "إذا احتاج العميل وقتًا أطول، اختر يومًا لاحقًا في [Quotations.renewUntil] واضغط [Quotations.renew].",
   ```

   h) immediately after the lines
   ```text
       tips: ["ترى هنا مبيعاتك أنت فقط."],
     },
   ```
   insert
   ```text
     targets: {
       about: "هدف مبيعات كل موظف لشهر وما باعه مقابله.",
       steps: [
         "اختر شهرًا بالسهمين، أو اضغط [Targets.thisMonth].",
         "اقرأ [Targets.sold] و[Targets.target] و[Targets.left] في كل بطاقة.",
         "لتحديد هدف اختر الموظف واكتب المبلغ واضغط [Targets.save]. و[Targets.remove] تزيله.",
       ],
       tips: ["ترى هدفك دائمًا. ولا يحدد الأهداف إلا من يدير المستخدمين.", "يحسب الهدف المبيعات بعملته فقط."],
     },
   ```

   i) immediately after the line
   ```text
         "أكّد كل خدمة مع موردها، واكتب تفاصيلها كمواعيد الرحلة أو اسم الفندق.",
   ```
   insert
   ```text
         "من [Bookings.payments.title] قسّم السعر إلى أقساط بتواريخ واضغط [Bookings.payments.create]، فيصبح كل قسط فاتورة.", "قبل السفر، أنهِ كل بنود [Bookings.checklist.title]: الجوازات والتأشيرات والتذاكر والرصيد.",
   ```

   j) replace the line
   ```text
       tips: ["الخدمة المحددة بخيار [Bookings.financeApproval] لا تبدأ حتى توافق المالية.", "إلغاء الحجز أو الخدمة يحتاج سببًا يُحفظ في السجل."],
   ```
   with
   ```text
       tips: ["الخدمة المحددة بخيار [Bookings.financeApproval] لا تبدأ حتى توافق المالية.", "إلغاء الحجز أو الخدمة يحتاج سببًا يُحفظ في السجل.", "لإلغاء خدمة مع رد مبلغ استخدم [Bookings.settlement.cancel]، فهو يعرض ما تحتفظ به الشركة قبل الحفظ."],
   ```

   k) immediately after the lines
   ```text
       steps: ["اضغط [SupplierPayments.new]، واختر المورد واكتب المبلغ وطريقة الدفع.", "أضف مرجع البنك أو المحفظة ليسهل تتبع الدفعة."],
     },
   ```
   insert
   ```text
     cash: {
       about: "الأموال الداخلة والخارجة في يوم واحد، حسب الفرع والعملة.",
       steps: [
         "اختر يومًا بالسهمين، أو حدد التاريخ واضغط [Cash.show].",
         "اقرأ [Cash.net]: الداخل ناقص الخارج.",
         "اضغط [Cash.export] لفتحها في Excel، أو [Cash.print].",
       ],
       tips: ["لكل عملة إجمالي خاص بها ولا تُجمع العملات معًا."],
     },
     margins: {
       about: "ما بعته وتكلفته وما ربحته الشركة.",
       steps: [
         "اختر طريقة التجميع: [Margins.group.booking] أو [Margins.group.supplier] أو [Margins.group.seller] أو [Margins.group.month].",
         "اختر شهرًا بالسهمين، أو حدد تاريخين واضغط [MySales.show].",
         "اضغط حجزًا أو مورّدًا لفتحه، أو [MySales.export] للقائمة كاملة.",
       ],
       tips: ["البنود الملغاة لا تُحسب.", "الصفحة تتبع الفرع الذي تختاره تحت اسم الشركة."],
     },
   ```

   l) replace the line
   ```text
       steps: ["بدّل بين [Statements.customers] و[Statements.suppliers].", "ابحث عن اسم، أو اضغط [Statements.print] لمشاركة القائمة."],
   ```
   with
   ```text
       steps: ["بدّل بين [Statements.customers] و[Statements.suppliers].", "ابحث عن اسم، أو اضغط [Statements.print] لمشاركة القائمة.", "اضغط [Statements.statement] بجوار الاسم لترى كل قيد والرصيد بعده، لأي شهر أو فترة."],
   ```

   m) immediately after the lines
   ```text
         "افتح الفرصة الجيدة واضغط [Marketing.record] ليعرف Google Ads أن المكالمة كانت مفيدة.",
       ],
     },
   ```
   insert
   ```text
     segments: {
       about: "مجموعات عملاء للتواصل معهم من جديد، تُختار حسب الوسوم والرحلات السابقة والمدفوعات.",
       steps: [
         "اضغط [Segments.new] وسمِّ المجموعة واملأ الشروط التي تحتاجها فقط.",
         "افتح المجموعة لترى من يطابقها اليوم. القائمة تحدّث نفسها.",
         "اضغط [Segments.export] لاستخدام القائمة في برنامج آخر.",
       ],
       tips: ["راجع [Segments.optIn] قبل إرسال أي عرض: تواصل فقط مع من وافق."],
     },
     conversion: {
       about: "أي المصادر تجلب فرصًا تتحول إلى حجوزات مدفوعة.",
       steps: ["اختر الشهر أو الربع أو السنة من الأعلى.", "قارن [Conversion.rate] و[Conversion.paid] لكل مصدر، لا عدد الفرص فقط."],
     },
   ```

   n) immediately after the line
   ```text
         "غيّر اللغة من أعلى أي صفحة.",
   ```
   insert
   ```text
         "من [Settings.reminders] أوقف ما لا تحتاجه.",
         "إن كنت تدير إعدادات الشركة فاختر الشعار ورقم الترخيص وأيام التذكير من [Settings.companySettings].",
   ```

   The resulting file's Git blob is 06661ab788c94d1dc57672c5f6f892aea05f212b.

37. Check whether `apps/web/src/help/en.ts` contains `about: "Your day at a glance: what is due today, your leads, sales and bookings, and what waits in each section you can open.",`; if so record Already Applied when its Git blob is 5c9221b544f13ee21b439a0a0e20bee494efcd3a, and otherwise stop and report. Otherwise make exactly these 14 edits (the English Help guide), each matched once, and change nothing else:

   a) replace the line
   ```text
       about: "Your day at a glance: your leads, sales and bookings, and the sections you can open.",
   ```
   with
   ```text
       about: "Your day at a glance: what is due today, your leads, sales and bookings, and what waits in each section you can open.",
   ```

   b) replace the lines
   ```text
         "Press a section under your modules to open it.",
         "Start the day in [Nav.tasks]: what is late comes first.",
   ```
   with
   ```text
         "Under [App.modules], press a number to open the list behind it, or a page name to open the page.",
         "Start the day with [Today.title], then [Nav.tasks]: what is late comes first.",
   ```

   c) replace the line
   ```text
       tips: ["Press a group title in the side menu to fold it. The app remembers it on this device."],
   ```
   with
   ```text
       tips: ["In a new company, [Setup.title] lists the first steps for the administrator and ticks each one as it is done.", "Press a group title in the side menu to fold it. The app remembers it on this device."],
   ```

   d) immediately after the line
   ```text
         "On the customer's page, use [Crm.write.logInteraction] after each call or message, and [Crm.write.addNote] for what colleagues should know.",
   ```
   insert
   ```text
         "Press [WhatsApp.open] to open a chat with a ready text in Arabic or English. Nothing is sent until you send it in WhatsApp.",
   ```

   e) immediately after the line
   ```text
         "Sort by next follow-up to see who to call first.",
   ```
   insert
   ```text
         "Press [WhatsApp.open] on a lead to write to the customer with a ready text.",
   ```

   f) immediately after the lines
   ```text
       tips: ["Add a task from a customer, lead or booking page and it stays linked to that record."],
     },
   ```
   insert
   ```text
     agenda: {
       about: "One list of everything with a date: tasks, trips, deadlines, payments, expiries and birthdays.",
       steps: [
         "Choose what to see at the top, and how many days.",
         "Press an entry to open its record. A trip marked with open checks opens its [Bookings.checklist.title].",
         "Under [Agenda.view.birthdays], press [WhatsApp.open] to send wishes. You read the text and send it yourself.",
         "[Agenda.view.visa] shows every visa application by stage, the longest waiting first.",
       ],
       tips: ["You see only what your role lets you see."],
     },
   ```

   g) immediately after the line
   ```text
         "Press [Quotations.move.sent], then [Quotations.print] to give the customer a copy.",
   ```
   insert
   ```text
         "If the customer needs more time, choose a later day under [Quotations.renewUntil] and press [Quotations.renew].",
   ```

   h) immediately after the lines
   ```text
       tips: ["You see only your own sales here."],
     },
   ```
   insert
   ```text
     targets: {
       about: "Each employee's sales target for a month and what they have sold against it.",
       steps: [
         "Choose a month with the arrows, or press [Targets.thisMonth].",
         "Read [Targets.sold], [Targets.target] and [Targets.left] on each card.",
         "To set one, choose the employee, write the amount and press [Targets.save]. [Targets.remove] takes it away.",
       ],
       tips: ["You always see your own target. Only those who manage users set targets.", "A target counts sales in its own currency only."],
     },
   ```

   i) immediately after the line
   ```text
         "Confirm each service with its supplier, and write its details such as flight times or the hotel.",
   ```
   insert
   ```text
         "Under [Bookings.payments.title], split the price into dated instalments and press [Bookings.payments.create]; each one becomes an invoice.", "Before departure, clear every line of [Bookings.checklist.title]: passports, visas, tickets and the balance.",
   ```

   j) replace the line
   ```text
         "Cancelling a booking or a service needs a reason, kept in its history.",
   ```
   with
   ```text
         "Cancelling a booking or a service needs a reason, kept in its history.", "To cancel a service and give money back, use [Bookings.settlement.cancel]: it shows what the company keeps before you save.",
   ```

   k) immediately after the lines
   ```text
       steps: ["Press [SupplierPayments.new], choose the supplier and write the amount and method.", "Add the bank or wallet reference so the payment can be traced."],
     },
   ```
   insert
   ```text
     cash: {
       about: "The money that came in and went out on one day, by branch and currency.",
       steps: [
         "Choose a day with the arrows, or set the date and press [Cash.show].",
         "Read [Cash.net]: what came in less what went out.",
         "Press [Cash.export] to open it in Excel, or [Cash.print].",
       ],
       tips: ["Each currency has its own total; they are never mixed."],
     },
     margins: {
       about: "What you sold, what it cost and what the company earned.",
       steps: [
         "Choose how to group it: [Margins.group.booking], [Margins.group.supplier], [Margins.group.seller] or [Margins.group.month].",
         "Choose a month with the arrows, or set two dates and press [MySales.show].",
         "Press a booking or a supplier to open it, or [MySales.export] for the whole list.",
       ],
       tips: ["Cancelled items are not counted.", "The page follows the branch you choose under the company name."],
     },
   ```

   l) replace the line
   ```text
       steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list."],
   ```
   with
   ```text
       steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list.", "Press [Statements.statement] beside a name to see every entry with the balance after it, for any month or period."],
   ```

   m) immediately after the lines
   ```text
         "Open a good lead and press [Marketing.record]: Google Ads is told the call was worth it.",
       ],
     },
   ```
   insert
   ```text
     segments: {
       about: "Groups of customers to contact again, chosen by tags, past trips and spending.",
       steps: [
         "Press [Segments.new], name the group and fill in only the rules you need.",
         "Open the group to see who matches today. The list updates itself.",
         "Press [Segments.export] to use the list in another program.",
       ],
       tips: ["Check [Segments.optIn] before sending an offer: contact only customers who agreed."],
     },
     conversion: {
       about: "Which sources bring leads that turn into paid bookings.",
       steps: ["Choose the month, quarter or year at the top.", "Compare [Conversion.rate] and [Conversion.paid] for each source, not only the number of leads."],
     },
   ```

   n) immediately after the line
   ```text
         "Change the language at the top of any page.",
   ```
   insert
   ```text
         "Under [Settings.reminders], turn off the ones you do not need.",
         "If you manage the company's settings, choose the logo, licence number and reminder days under [Settings.companySettings].",
   ```

   The resulting file's Git blob is 5c9221b544f13ee21b439a0a0e20bee494efcd3a.

38. Check whether `apps/web/src/help/guide.test.ts` contains `expect(topicsFor([])).toEqual(["start", "search", "notifications", "workspace", "agenda", "settings"]);`; if so record Already Applied when its Git blob is 6713cd993f180b1e55d7512ebd204b3744d87b7d, and otherwise stop and report. Otherwise make exactly this one edit (the Help topics unit tests), each matched once, and change nothing else:

   a) replace the line
   ```text
     expect(topicsFor([])).toEqual(["start", "search", "notifications", "workspace", "settings"]);
   ```
   with
   ```text
     expect(topicsFor([])).toEqual(["start", "search", "notifications", "workspace", "agenda", "settings"]);
   ```

   The resulting file's Git blob is 6713cd993f180b1e55d7512ebd204b3744d87b7d.

39. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `describe("parsePriceCapForm", () => {`; if so record Already Applied when its Git blob is 01b8f365bfa846b451f326c087d9b2f1584c675f, and otherwise stop and report. Otherwise make exactly these 10 edits (the form parser unit tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   import { describe, expect, it } from "vitest";
   import {
   ```
   insert
   ```text
     parseCompanySettingsForm,
     parseReminderChoices,
     parseSegmentForm,
   ```

   b) immediately after the line
   ```text
     DOCUMENT_MAX_BYTES,
   ```
   insert
   ```text
     parseInstalmentPlanForm,
     parseSettlementForm,
   ```

   c) immediately after the line
   ```text
     parseRefundMoveForm,
   ```
   insert
   ```text
     parseSalesTargetForm,
     parseSalesTargetRemoval,
   ```

   d) immediately after the line
   ```text
     parseQuotationForm,
   ```
   insert
   ```text
     parsePriceCapForm,
     parsePriceCapId,
   ```

   e) immediately after the line
   ```text
     parseQuotationMoveForm,
   ```
   insert
   ```text
     parseQuotationRenewalForm,
   ```

   f) immediately after the line
   ```text
       expect(writeError({ code: "23514", message: "a removed service detail does not change" })).toBe("stale");
   ```
   insert
   ```text
       for (const message of [
         "a hajj line needs a pilgrimage category: a price cap is set for this season",
         "no hajj price cap for category premium in EGP this season",
         "price above the hajj cap for category economy: 300 EGP, cap 200 EGP",
       ]) {
         expect(writeError({ code: "23514", message })).toBe("priceCap");
       }
   ```

   g) immediately after the lines
   ```text
         expect(parseQuotationForm(quotation(over), NOW)).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("parsePriceCapForm", () => {
     const cap = (over: Record<string, string> = {}) =>
       form({ service: "hajj", category: "economy", season: " Hajj 1448 ", amount: "250000", from: "2025-12-01", to: "2026-06-30", source: "Circular 12", ...over });
     it("reads a season's cap, also for a single day", () => {
       expect(parsePriceCapForm(cap())).toEqual({
         ok: true,
         value: { service: "hajj", category: "economy", season: "Hajj 1448", amount: 250000, from: "2025-12-01", to: "2026-06-30", source: "Circular 12" },
       });
       expect(parsePriceCapForm(cap({ service: "umrah", to: "2025-12-01" }))).toMatchObject({ ok: true, value: { service: "umrah", to: "2025-12-01" } });
     });
     it("refuses another service, a missing field, no price, an impossible day and an end before the start", () => {
       for (const over of <Record<string, string>[]>[
         { service: "hotel" },
         { category: "" },
         { season: "" },
         { season: "a".repeat(61) },
         { amount: "0" },
         { amount: "-1" },
         { from: "2026-02-30" },
         { to: "" },
         { to: "2025-11-30" },
         { source: "" },
       ]) {
         expect(parsePriceCapForm(cap(over))).toEqual({ ok: false });
       }
     });
     it("reads a cap's own id only", () => {
       expect(parsePriceCapId(form({ capId: KEY }))).toBe(KEY);
       expect(parsePriceCapId(form({ capId: "1; drop" }))).toBeNull();
     });
   });

   ```

   h) replace the line
   ```text
       expect(parseQuotationItemForm(item())).toEqual({ ok: true, value: { quotationId: KEY, serviceTypeCode: "hotel", quantity: 1, unitPrice: 1500.5, description: null, since: null } });
   ```
   with
   ```text
       expect(parseQuotationItemForm(item())).toEqual({ ok: true, value: { quotationId: KEY, serviceTypeCode: "hotel", quantity: 1, unitPrice: 1500.5, description: null, category: null, since: null } });
   ```

   i) immediately after the lines
   ```text
       expect(parseQuotationItemForm(item({ quantity: "2.5", unitPrice: "0", description: " غرفة مزدوجة " }))).toMatchObject({ ok: true, value: { quantity: 2.5, unitPrice: 0, description: "غرفة مزدوجة" } });
     });
   ```
   insert
   ```text
     it("keeps the category of a Hajj or Umrah line only", () => {
       expect(parseQuotationItemForm(item({ serviceType: "hajj", category: "standard" }))).toMatchObject({ ok: true, value: { category: "standard" } });
       expect(parseQuotationItemForm(item({ serviceType: "umrah", category: "" }))).toMatchObject({ ok: true, value: { category: null } });
       expect(parseQuotationItemForm(item({ category: "standard" }))).toMatchObject({ ok: true, value: { category: null } });
       expect(parseQuotationItemForm(item({ serviceType: "hajj", category: "Standard!" }))).toEqual({ ok: false });
     });
   ```

   j) immediately after the lines
   ```text
         expect(parseServiceDetailRemoval(form({ bookingId: B, itemId: I, kind: "visa", detailId: D, ...over }))).toEqual({ ok: false });
       }
     });
   });
   ```
   insert
   ```text

   describe("sales targets", () => {
     const U = "1b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
     it("sets an employee's month to an amount", () => {
       const good = { userId: U, month: "2025-12", amount: "250000.50" };
       expect(parseSalesTargetForm(form(good))).toEqual({ ok: true, value: { userId: U, month: "2025-12-01", amount: 250000.5 } });
       // An empty amount must never reach the database: it reads a null amount as "remove the target".
       for (const over of <Record<string, string>[]>[{ userId: "" }, { month: "2025-13" }, { month: "" }, { amount: "" }, { amount: "-1" }, { amount: "0" }, { amount: "1.234" }]) {
         expect(parseSalesTargetForm(form({ ...good, ...over })), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
     it("removes one target in its own currency", () => {
       const good = { userId: U, month: "2025-12", currency: "USD" };
       expect(parseSalesTargetRemoval(form(good))).toEqual({ ok: true, value: { userId: U, month: "2025-12-01", currency: "USD" } });
       for (const over of <Record<string, string>[]>[{ userId: "x" }, { month: "12-2025" }, { currency: "usd" }, { currency: "" }]) {
         expect(parseSalesTargetRemoval(form({ ...good, ...over }))).toEqual({ ok: false });
       }
     });
   });

   describe("the money of one booking", () => {
     const U = "7b1f6a0e-0000-4000-8000-00000000000a";
     const plan = (rows: [string, string][], over: Record<string, string> = {}) => {
       const data = form({ bookingId: U, currency: "EGP", ...over });
       for (const [due, amount] of rows) {
         data.append("dueDate", due);
         data.append("instalment", amount);
       }
       return data;
     };

     it("reads each instalment's day with its amount", () => {
       expect(parseInstalmentPlanForm(plan([["2026-01-31", "500.50"], ["2026-02-28", "499.50"]]))).toEqual({
         ok: true,
         value: { bookingId: U, currency: "EGP", instalments: [{ due_date: "2026-01-31", amount: 500.5 }, { due_date: "2026-02-28", amount: 499.5 }] },
       });
     });
     it("refuses an empty, uneven, repeated, malformed or oversized plan", () => {
       const days = (n: number) => Array.from({ length: n }, (_, i): [string, string] => [new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), "1"]);
       expect(parseInstalmentPlanForm(plan([]))).toEqual({ ok: false });
       const uneven = plan([["2026-01-01", "1"]]);
       uneven.append("dueDate", "2026-02-01");
       expect(parseInstalmentPlanForm(uneven)).toEqual({ ok: false });
       expect(parseInstalmentPlanForm(plan([["2026-01-01", "1"], ["2026-01-01", "2"]]))).toEqual({ ok: false });
       for (const due of ["2026-02-30", "", "x"]) expect(parseInstalmentPlanForm(plan([[due, "1"]]))).toEqual({ ok: false });
       for (const amount of ["", "0", "-1", "1.234", "x"]) expect(parseInstalmentPlanForm(plan([["2026-01-01", amount]]))).toEqual({ ok: false });
       expect(parseInstalmentPlanForm(plan([["2026-01-01", "1"]], { currency: "egp" }))).toEqual({ ok: false });
       expect(parseInstalmentPlanForm(plan([["2026-01-01", "1"]], { bookingId: "x" }))).toEqual({ ok: false });
       expect(parseInstalmentPlanForm(plan(days(60))).ok).toBe(true);
       expect(parseInstalmentPlanForm(plan(days(61)))).toEqual({ ok: false });
     });
     it("reads a settlement whose refunds may be zero, and one with no supplier", () => {
       const good = { bookingId: U, itemId: U, customerRefund: "0", refundReason: "customer_cancelled" };
       const value = { bookingId: U, itemId: U, customerRefund: 0, supplierRefund: 0, cancellationReason: null, refundReason: "customer_cancelled", reason: null };
       expect(parseSettlementForm(form(good))).toEqual({ ok: true, value });
       expect(parseSettlementForm(form({ ...good, customerRefund: "80.5", supplierRefund: "60", cancellationReason: "customer_request", reason: " by phone " }))).toEqual({
         ok: true,
         value: { ...value, customerRefund: 80.5, supplierRefund: 60, cancellationReason: "customer_request", reason: "by phone" },
       });
       for (const over of <Record<string, string>[]>[{ itemId: "x" }, { customerRefund: "" }, { customerRefund: "-1" }, { supplierRefund: "1.234" }, { refundReason: "" }, { cancellationReason: "A b" }, { reason: "x".repeat(501) }]) {
         expect(parseSettlementForm(form({ ...good, ...over }))).toEqual({ ok: false });
       }
     });
     it("sorts the two functions' refusals", () => {
       expect(writeError({ code: "P0001", message: "booking already has an invoice in EGP; void it before writing a plan" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "booking item is already settled; reject or cancel its refunds first" })).toBe("stale");
       expect(writeError({ code: "P0001", message: "booking has no price in USD" })).toBe("invalid");
       expect(writeError({ code: "P0001", message: "instalments total 90 but the booking price in EGP is 100" })).toBe("invalid");
     });
   });

   describe("parseQuotationRenewalForm", () => {
     const quotationId = "3f0c3c1e-8f7b-4a53-9d3e-1c2b3a4d5e6f";
     it("ends the quotation at the close of the day in Cairo", () =>
       expect(parseQuotationRenewalForm(form({ quotationId, validUntil: "2026-01-31" }))).toEqual({ ok: true, value: { quotationId, validUntil: "2026-01-31T21:59:00.000Z" } }));
     it.each([[{ quotationId }], [{ quotationId, validUntil: "2026-02-30" }], [{ quotationId: "x", validUntil: "2026-01-31" }], [{ validUntil: "2026-01-31" }]])("refuses %j", (fields) =>
       expect(parseQuotationRenewalForm(form(fields as Record<string, string>))).toEqual({ ok: false }),
     );
   });

   describe("settings and segments", () => {
     const ID = "3f0c3c1e-8f7b-4a53-9d3e-1c2b3a4d5e6f";
     const many = (values: Record<string, string>, lists: Record<string, string[]> = {}) => {
       const data = form(values);
       for (const [name, list] of Object.entries(lists)) for (const value of list) data.append(name, value);
       return data;
     };
     it("keeps only the reminder kinds it knows", () => expect([...parseReminderChoices(many({}, { kind: ["payment_due", "x", "passport_expiry"] }))]).toEqual(["passport_expiry", "payment_due"]));

     const company = { logo: "", licenceNumber: " 123 ", expiryDays: "7, 30\u060c 90 30", paymentDays: "7", quotationDays: "2" };
     it("reads the company's settings, the days in any order and with either comma", () => {
       const value = { logo: null, licenceNumber: "123", expiryDays: [90, 30, 7], paymentDays: 7, quotationDays: 2 };
       expect(parseCompanySettingsForm(form(company))).toEqual({ ok: true, value });
       expect(parseCompanySettingsForm(form({ ...company, logo: ID }))).toEqual({ ok: true, value: { ...value, logo: ID } });
       expect(parseCompanySettingsForm(form({ ...company, logo: "current" }))).toEqual({ ok: true, value: { ...value, logo: "current" } });
     });
     it.each([{ logo: "tenant/logo.png" }, { licenceNumber: "x".repeat(101) }, { expiryDays: "" }, { expiryDays: "0" }, { expiryDays: "366" }, { expiryDays: "1.5" }, { expiryDays: "1 2 3 4 5 6" }, { paymentDays: "91" }, { paymentDays: "" }, { quotationDays: "31" }])("refuses company settings with %j", (over) =>
       expect(parseCompanySettingsForm(form({ ...company, ...over }))).toEqual({ ok: false }),
     );

     const rules = { name: " Lapsed Umrah ", lastTripMin: "180", lastTripMax: "", country: "SA", minSpend: "" };
     it("reads a segment's rules, and one with no rule", () => {
       expect(parseSegmentForm(many({ ...rules, segmentId: ID, minSpend: "1000.50" }, { tag: ["vip", "vip"], month: ["9", "3"] }))).toEqual({
         ok: true,
         value: { segmentId: ID, name: "Lapsed Umrah", tags: ["vip"], lastTripMin: 180, lastTripMax: null, country: "SA", months: [3, 9], minSpend: 1000.5 },
       });
       expect(parseSegmentForm(form({ name: "All" }))).toEqual({ ok: true, value: { segmentId: null, name: "All", tags: [], lastTripMin: null, lastTripMax: null, country: null, months: [], minSpend: null } });
     });
     it.each([
       [{ name: "" }, {}],
       [{ segmentId: "x" }, {}],
       [{ lastTripMax: "10" }, {}],
       [{ lastTripMin: "-1" }, {}],
       [{ lastTripMin: "36501" }, {}],
       [{ country: "Saudi" }, {}],
       [{ minSpend: "0" }, {}],
       [{}, { month: ["13"] }],
       [{}, { month: ["x"] }],
       [{}, { tag: ["A b"] }],
     ])("refuses a segment with %j %j", (over, lists) => expect(parseSegmentForm(many({ ...rules, ...(over as Record<string, string>) }, lists as Record<string, string[]>))).toEqual({ ok: false }));
   });
   ```

   The resulting file's Git blob is 01b8f365bfa846b451f326c087d9b2f1584c675f.

40. Check whether `apps/web/src/lib/crm-forms.ts` contains `export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "failed";`; if so record Already Applied when its Git blob is 129081ad8135dd1e3f424f62a27687eb9b7001d8, and otherwise stop and report. Otherwise make exactly these 10 edits (the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   } from "./crm-params";
   ```
   insert
   ```text
   import { MAX_INSTALMENTS } from "./instalments";
   ```

   b) replace the line
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "failed";
   ```
   with
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "failed";
   ```

   c) immediately after the line
   ```text
   const DATE = /^\d{4}-\d{2}-\d{2}$/;
   ```
   insert
   ```text
   const isDay = (day: string) => DATE.test(day) && zonedLocalToIso(`${day}T12:00`) !== null;
   ```

   d) replace the lines
   ```text
   /** A quotation line (add_quotation_item): a service, a quantity above zero and a unit price of zero or more. */
   export type QuotationItemInput = { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; since: string | null };
   ```
   with
   ```text
   /** A sent quotation's later last day (renew_quotation), as the close of that day in Cairo; the database refuses a past or earlier one. */
   export function parseQuotationRenewalForm(fields: Fields): Parsed<{ quotationId: string; validUntil: string }> {
     const quotationId = uuid(fields, "quotationId");
     const day = text(fields, "validUntil");
     const validUntil = DATE.test(day) ? zonedLocalToIso(`${day}T23:59`) : null;
     return quotationId && validUntil ? { ok: true, value: { quotationId, validUntil } } : { ok: false };
   }

   /** A quotation line (add_quotation_item): a service, a quantity above zero, a unit price of zero or more, and a Hajj or Umrah line's category. */
   export type QuotationItemInput = { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; category: string | null; since: string | null };

   /** The services a price cap can be set for; the database checks the cap on every line. */
   export const PILGRIMAGE_SERVICES = ["hajj", "umrah"] as const;
   export const isPilgrimage = (service: string) => PILGRIMAGE_SERVICES.some((s) => s === service);
   ```

   e) replace the lines
   ```text
     if (!quotationId || !serviceTypeCode || description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
     return { ok: true, value: { quotationId, serviceTypeCode, quantity: Number(quantity), unitPrice: Number(price), description, since: replaySince(fields, now) } };
   ```
   with
   ```text
     const category = code(fields, "category");
     if (!quotationId || !serviceTypeCode || category === undefined || description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
     return { ok: true, value: { quotationId, serviceTypeCode, quantity: Number(quantity), unitPrice: Number(price), description, category: isPilgrimage(serviceTypeCode) ? category : null, since: replaySince(fields, now) } };
   ```

   f) immediately after the lines
   ```text
     return { ok: true, value: { customerId, branchId } };
   }

   ```
   insert
   ```text
   export type InstalmentPlanInput = { bookingId: string; currency: string; instalments: { due_date: string; amount: number }[] };

   /** An instalment plan: each due date with its amount, in the order shown. The database checks the sum against the price. */
   export function parseInstalmentPlanForm(fields: Fields & ListFields): Parsed<InstalmentPlanInput> {
     const bookingId = uuid(fields, "bookingId");
     const currency = text(fields, "currency");
     const dates = fields.getAll("dueDate");
     const amounts = fields.getAll("instalment");
     if (!bookingId || !CURRENCY.test(currency) || dates.length !== amounts.length || dates.length < 1 || dates.length > MAX_INSTALMENTS) return { ok: false };
     const instalments: InstalmentPlanInput["instalments"] = [];
     for (const [i, date] of dates.entries()) {
       const due = day({ get: () => date }, "dueDate");
       const amount = money({ get: () => amounts[i] }, "instalment");
       if (!due || !amount) return { ok: false };
       instalments.push({ due_date: due, amount });
     }
     if (new Set(instalments.map((r) => r.due_date)).size < instalments.length) return { ok: false };
     return { ok: true, value: { bookingId, currency, instalments } };
   }

   export type SettlementInput = {
     bookingId: string;
     itemId: string;
     customerRefund: number;
     supplierRefund: number;
     cancellationReason: string | null;
     refundReason: string;
     reason: string | null;
   };

   /** A cancelled service's two refunds, either of them zero; without a supplier there is no supplier refund to send. */
   export function parseSettlementForm(fields: Fields): Parsed<SettlementInput> {
     const bookingId = uuid(fields, "bookingId");
     const itemId = uuid(fields, "itemId");
     const customerRefund = text(fields, "customerRefund");
     const supplierRefund = text(fields, "supplierRefund") || "0";
     const cancellationReason = code(fields, "cancellationReason");
     const refundReason = code(fields, "refundReason");
     const reason = line(fields, "reason", 500);
     if (!bookingId || !itemId || !AMOUNT.test(customerRefund) || !AMOUNT.test(supplierRefund)) return { ok: false };
     if (cancellationReason === undefined || !refundReason || reason === undefined) return { ok: false };
     return {
       ok: true,
       value: { bookingId, itemId, customerRefund: Number(customerRefund), supplierRefund: Number(supplierRefund), cancellationReason, refundReason, reason },
     };
   }

   ```

   g) immediately after the line
   ```text
     "exceeds invoice outstanding",
   ```
   insert
   ```text
     "instalments total",
     "has no price in",
     "no customer to invoice",
   ```

   h) immediately after the line
   ```text
         "a removed service detail does not change",
   ```
   insert
   ```text
         "already has an invoice in",
         "is already settled",
   ```

   i) immediately after the line
   ```text
     if (code === "23505") return "duplicate";
   ```
   insert
   ```text
     // guard_quotation_item_price_cap: a Hajj or Umrah line above its cap, without a category, or in a category with no cap.
     if (/needs a pilgrimage category|price cap for category|^price above the/.test(message)) return "priceCap";
   ```

   j) immediately after the lines
   ```text
     return { ok: true, value: { bookingId, itemId, kind, detailId } };
   }
   ```
   insert
   ```text

   /** An employee's sales target for one month (set_sales_target); the month is `YYYY-MM`, sent as its first day. */
   export type SalesTargetInput = { userId: string; month: string; amount: number };

   function targetMonth(fields: Fields) {
     const month = text(fields, "month");
     return /^2[01]\d{2}-(?:0[1-9]|1[0-2])$/.test(month) ? `${month}-01` : undefined;
   }

   export function parseSalesTargetForm(fields: Fields): Parsed<SalesTargetInput> {
     const userId = uuid(fields, "userId");
     const month = targetMonth(fields);
     const amount = money(fields, "amount");
     if (!userId || !month || amount === undefined) return { ok: false };
     return { ok: true, value: { userId, month, amount } };
   }

   /** Which target to remove: the row's own currency, which may not be the company's current one. */
   export function parseSalesTargetRemoval(fields: Fields): Parsed<{ userId: string; month: string; currency: string }> {
     const userId = uuid(fields, "userId");
     const month = targetMonth(fields);
     const currency = text(fields, "currency");
     if (!userId || !month || !CURRENCY.test(currency)) return { ok: false };
     return { ok: true, value: { userId, month, currency } };
   }

   /** The kinds of reminder a user can turn off, as the database names them. */
   export const REMINDER_KINDS = ["passport_expiry", "document_expiry", "payment_due", "ticketing_deadline", "quotation_expiry"] as const;
   export type ReminderKind = (typeof REMINDER_KINDS)[number];

   /** The ticked kinds of the reminders form; anything else the browser sends is left out. */
   export function parseReminderChoices(fields: ListFields): Set<ReminderKind> {
     const ticked = fields.getAll("kind");
     return new Set(REMINDER_KINDS.filter((kind) => ticked.includes(kind)));
   }

   /** A whole number from `min` to `max`; null when empty, undefined when it is anything else. */
   function whole(fields: Fields, name: string, min: number, max: number) {
     const value = text(fields, name);
     if (!value) return null;
     return /^\d{1,5}$/.test(value) && Number(value) >= min && Number(value) <= max ? Number(value) : undefined;
   }

   export type CompanySettingsInput = { logo: string | null; licenceNumber: string | null; expiryDays: number[]; paymentDays: number; quotationDays: number };

   /** The company settings: `logo` is a document's id, "current" to keep the one saved, or null for none. */
   export function parseCompanySettingsForm(fields: Fields): Parsed<CompanySettingsInput> {
     const logo = text(fields, "logo") === "current" ? "current" : uuid(fields, "logo");
     const licenceNumber = line(fields, "licenceNumber", 100);
     const days = text(fields, "expiryDays").split(/[\s,\u060c]+/).filter(Boolean);
     const expiryDays = [...new Set(days.map(Number))].sort((a, b) => b - a);
     const paymentDays = whole(fields, "paymentDays", 1, 90);
     const quotationDays = whole(fields, "quotationDays", 1, 30);
     if (logo === undefined || licenceNumber === undefined || !paymentDays || !quotationDays) return { ok: false };
     if (!days.every((day) => /^\d{1,3}$/.test(day)) || expiryDays.length < 1 || expiryDays.length > 5 || expiryDays.some((day) => day < 1 || day > 365)) return { ok: false };
     return { ok: true, value: { logo, licenceNumber, expiryDays, paymentDays, quotationDays } };
   }

   export type PriceCapInput = { service: string; category: string; season: string; amount: number; from: string; to: string; source: string };

   /** A Hajj or Umrah price cap (pilgrimage_price_caps): its first and last day, and the ministry source it was read from. */
   export function parsePriceCapForm(fields: Fields): Parsed<PriceCapInput> {
     const service = code(fields, "service");
     const category = code(fields, "category");
     const season = line(fields, "season", 60);
     const amount = money(fields, "amount");
     const from = text(fields, "from");
     const to = text(fields, "to");
     const source = line(fields, "source", 300);
     if (!service || !isPilgrimage(service) || !category || !season || !amount || !source || !isDay(from) || !isDay(to) || to < from) return { ok: false };
     return { ok: true, value: { service, category, season, amount, from, to, source } };
   }

   export const parsePriceCapId = (fields: Fields) => uuid(fields, "capId") ?? null;

   export type SegmentInput = { segmentId: string | null; name: string; tags: string[]; lastTripMin: number | null; lastTripMax: number | null; country: string | null; months: number[]; minSpend: number | null };

   /** A customer segment's rules, by save_customer_segment's limits. No rule at all is allowed: every customer. */
   export function parseSegmentForm(fields: Fields & ListFields): Parsed<SegmentInput> {
     const list = (name: string) => [...new Set(fields.getAll(name).map((v) => (typeof v === "string" ? v.trim() : "")))];
     const segmentId = uuid(fields, "segmentId");
     const name = line(fields, "name", 100);
     const tags = list("tag");
     const lastTripMin = whole(fields, "lastTripMin", 0, 36500);
     const lastTripMax = whole(fields, "lastTripMax", 0, 36500);
     const country = text(fields, "country") || null;
     const months = list("month").map(Number).sort((a, b) => a - b);
     const minSpend = text(fields, "minSpend") ? money(fields, "minSpend") : null;
     if (segmentId === undefined || !name || lastTripMin === undefined || lastTripMax === undefined || minSpend === undefined) return { ok: false };
     if (lastTripMin !== null && lastTripMax !== null && lastTripMin > lastTripMax) return { ok: false };
     if (!tags.every((tag) => CODE.test(tag)) || (country && !COUNTRY.test(country)) || !months.every((month) => Number.isInteger(month) && month >= 1 && month <= 12)) return { ok: false };
     return { ok: true, value: { segmentId, name, tags, lastTripMin, lastTripMax, country, months, minSpend } };
   }

   /** Which segment to archive. */
   export const parseSegmentId = (fields: Fields) => uuid(fields, "segmentId") ?? null;
   ```

   The resulting file's Git blob is 129081ad8135dd1e3f424f62a27687eb9b7001d8.

41. Check whether `apps/web/src/lib/crm-params.test.ts` contains `describe("businessDay", () => {`; if so record Already Applied when its Git blob is 15122ee7736986d52df39c9bba2575f1608b81a0, and otherwise stop and report. Otherwise make exactly these 6 edits (the page address parser unit tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   import en from "../../messages/en.json";
   import {
   ```
   insert
   ```text
     AGENDA_VIEWS,
     agendaPeriod,
     agendaView,
   ```

   b) immediately after the line
   ```text
     bookingStatus,
   ```
   insert
   ```text
     businessDay,
   ```

   c) immediately after the line
   ```text
     calendarMonth,
   ```
   insert
   ```text
     chosenCurrency,
   ```

   d) immediately after the line
   ```text
     ilikeAny,
   ```
   insert
   ```text
     isStatementParty,
     inAgendaView,
     isPastDue,
   ```

   e) immediately after the line
   ```text
     isUuid,
   ```
   insert
   ```text
     marginGroup,
   ```

   f) immediately after the lines
   ```text
       expect(salesPeriod({}, new Date("2025-12-05T10:00:00Z"))).toMatchObject({ month: "2025-12", firstDate: "2025-12-01", lastDate: "2025-12-31", refused: false });
     });
   });
   ```
   insert
   ```text

   describe("businessDay", () => {
     // 23:30 UTC on 21 December is already 22 December in Cairo.
     const now = new Date("2025-12-21T23:30:00Z");
     it("is today in Cairo until a real day is asked for", () => {
       expect(businessDay(undefined, now)).toEqual({ date: "2025-12-22", prev: "2025-12-21", next: "2025-12-23", refused: false });
       expect(businessDay("2024-02-29", now)).toEqual({ date: "2024-02-29", prev: "2024-02-28", next: "2024-03-01", refused: false });
     });
     it("says so when the asked day is not one, and stops at the ends of the calendar", () => {
       for (const bad of ["2025-02-30", "2025-1-1", "x", "1999-12-31"]) expect(businessDay(bad, now), bad).toMatchObject({ date: "2025-12-22", refused: true });
       expect(businessDay("2000-01-01", now)).toMatchObject({ date: "2000-01-01", prev: null });
       expect(businessDay("2100-12-31", now)).toMatchObject({ date: "2100-12-31", next: null });
     });
   });

   describe("statements and margins", () => {
     it("takes only the groupings, parties and currencies there are", () => {
       expect([marginGroup("seller"), marginGroup("branch"), marginGroup(undefined)]).toEqual(["seller", "booking", "booking"]);
       expect([isStatementParty("customer"), isStatementParty("supplier"), isStatementParty("employee")]).toEqual([true, true, false]);
       expect([chosenCurrency("USD", ["EGP", "USD"]), chosenCurrency("SAR", ["EGP", "USD"]), chosenCurrency("USD", [])]).toEqual(["USD", "EGP", null]);
     });
   });

   describe("the agenda", () => {
     const now = new Date("2025-12-21T23:30:00Z"); // already the 22nd in Cairo
     it("starts today in Cairo for a week", () =>
       expect(agendaPeriod({}, now)).toEqual({ day: "2025-12-22", days: 7, until: "2025-12-28", prev: "2025-12-15", next: "2025-12-29", refused: false }));
     it("moves by its own length, across a year", () =>
       expect(agendaPeriod({ day: "2025-12-20", days: "30" }, now)).toMatchObject({ until: "2026-01-18", prev: "2025-11-20", next: "2026-01-19" }));
     it("says so when the day is not a date, and ignores a length it does not offer", () =>
       expect(agendaPeriod({ day: "2025-02-30", days: "400" }, now)).toMatchObject({ day: "2025-12-22", days: 7, refused: true }));
     it("falls back to every entry for an unknown view", () => {
       expect(agendaView("money")).toBe("money");
       expect(agendaView("toString")).toBe("all");
       expect(agendaView(undefined)).toBe("all");
     });
     it("shows a trip in the checklist only while a check is open", () => {
       expect(inAgendaView("checklist", { kind: "booking_start", open_checks: 2 })).toBe(true);
       expect(inAgendaView("checklist", { kind: "booking_start", open_checks: 0 })).toBe(false);
       expect(inAgendaView("checklist", { kind: "booking_start", open_checks: null })).toBe(false);
       expect(inAgendaView("travel", { kind: "booking_start", open_checks: 0 })).toBe(true);
     });
     it("puts every kind of staff_agenda in one view besides all", () => {
       for (const kind of Object.keys(en.Agenda.kind)) {
         const views = AGENDA_VIEWS.filter((v) => v !== "all" && v !== "checklist" && inAgendaView(v, { kind, open_checks: 1 }));
         expect(views, kind).toHaveLength(1);
         expect(inAgendaView("all", { kind, open_checks: null })).toBe(true);
       }
     });
   });

   describe("isPastDue", () => {
     const now = new Date("2025-12-21T23:00:00Z"); // already 22 December in Cairo
     it("marks an unpaid invoice the day after its due day, in Cairo time", () => {
       expect(isPastDue({ status_code: "issued", due_date: "2025-12-21" }, now)).toBe(true);
       expect(isPastDue({ status_code: "partially_paid", due_date: "2025-12-22" }, now)).toBe(false);
     });
     it("leaves out paid, draft and voided invoices, those without a due day, and those already recorded overdue", () => {
       for (const status_code of ["paid", "draft", "voided", "overdue"]) expect(isPastDue({ status_code, due_date: "2025-01-01" }, now), status_code).toBe(false);
       expect(isPastDue({ status_code: "issued", due_date: null }, now)).toBe(false);
     });
   });
   ```

   The resulting file's Git blob is 15122ee7736986d52df39c9bba2575f1608b81a0.

42. Check whether `apps/web/src/lib/crm-params.ts` contains `export const MARGIN_GROUPS = ["booking", "supplier", "seller", "month"] as const;`; if so record Already Applied when its Git blob is 595c7ae44633376380f6704d4ef12ec92c2c639f, and otherwise stop and report. Otherwise make exactly these 3 edits (the page address parsers), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return { month: month.key, firstDate: month.firstDate, lastDate: month.lastDate, from: month.from, to: month.to, prev: month.prev, next: month.next, refused: asked };
   }

   ```
   insert
   ```text
   /** How the margin report groups the sold items. */
   export const MARGIN_GROUPS = ["booking", "supplier", "seller", "month"] as const;
   export type MarginGroup = (typeof MARGIN_GROUPS)[number];

   /** The grouping `?by=` asks for, by booking unless it names another. */
   export const marginGroup = (value: string | string[] | undefined): MarginGroup => MARGIN_GROUPS.find((group) => group === one(value)) ?? "booking";

   /** Whose statement of account: the two kinds of party the company keeps balances with. */
   export const isStatementParty = (value: string): value is "customer" | "supplier" => value === "customer" || value === "supplier";

   /** The asked currency when it is one of the choices, else the first choice; null when there is none. */
   export const chosenCurrency = (value: string | string[] | undefined, choices: readonly string[]) =>
     choices.find((code) => code === one(value)) ?? choices[0] ?? null;

   /** One Cairo day from `?date=YYYY-MM-DD`, or today when absent or not a day, with its neighbours (null past 2000 to 2100). */
   export function businessDay(value: Raw, now = new Date(), zone = BUSINESS_ZONE) {
     const asked = plainDate(value);
     const date = asked?.text ?? zonedDay(now.toISOString(), zone);
     const near = (days: number) => plainDate(new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10))?.text ?? null;
     return { date, prev: near(-1), next: near(1), refused: Boolean(one(value)) && !asked };
   }

   /** How many days the agenda shows; the first is its default (staff_agenda reads at most 62). */
   export const AGENDA_SPANS = [7, 14, 30] as const;

   /** The agenda's days from `?day=` (a Cairo date, today when missing or refused) and `?days=`; `until` is included. */
   export function agendaPeriod(query: { day?: Raw; days?: Raw }, now = new Date()) {
     const { date: day, refused } = businessDay(query.day, now);
     const days = AGENDA_SPANS.find((n) => String(n) === one(query.days)) ?? AGENDA_SPANS[0];
     const move = (n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
     const near = (n: number) => plainDate(move(n))?.text ?? null;
     return { day, days, until: move(days - 1), prev: near(-days), next: near(days), refused };
   }

   /** The agenda's views and the staff_agenda kinds each shows. The checklist and the visa board read more than a kind. */
   const AGENDA_KINDS = {
     all: null,
     tasks: ["task_due", "ticketing_deadline"],
     travel: ["booking_start", "booking_end", "flight_departure", "flight_return", "hotel_check_in", "hotel_check_out", "transfer"],
     checklist: ["booking_start"],
     money: ["payment_due", "quotation_expiry"],
     expiry: ["passport_expiry", "visa_expiry", "document_expiry"],
     birthdays: ["birthday"],
     visa: [],
   } as const satisfies Record<string, readonly string[] | null>;
   export type AgendaView = keyof typeof AGENDA_KINDS;
   export const AGENDA_VIEWS = Object.keys(AGENDA_KINDS) as AgendaView[];
   export const agendaView = (value: Raw): AgendaView => AGENDA_VIEWS.find((v) => v === one(value)) ?? "all";

   /** Whether a view shows an entry: its kind, and for the checklist only a trip with a check still open. */
   export function inAgendaView(view: AgendaView, entry: { kind: string; open_checks: number | null }) {
     const kinds: readonly string[] | null = AGENDA_KINDS[view];
     if (kinds && !kinds.includes(entry.kind)) return false;
     return view !== "checklist" || Number(entry.open_checks ?? 0) > 0;
   }

   ```

   b) immediately after the line
   ```text
   export const PAYABLE_INVOICE_STATUSES: readonly string[] = ["issued", "partially_paid", "overdue"];
   ```
   insert
   ```text

   /** An unpaid invoice whose due day has passed, still recorded as issued or partially paid. */
   export const isPastDue = (invoice: { status_code: string; due_date: string | null }, now = new Date()) =>
     invoice.due_date !== null && invoice.status_code !== "overdue" && PAYABLE_INVOICE_STATUSES.includes(invoice.status_code) && invoice.due_date < zonedDay(now.toISOString());
   ```

   c) immediately after the lines
   ```text
     return Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])));
   }
   ```
   insert
   ```text

   /** The twelve months, numbered, with their full names in the page's language. */
   export function monthNames(locale: string) {
     const name = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
     return Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: name.format(new Date(Date.UTC(2026, i, 1))) }));
   }
   ```

   The resulting file's Git blob is 595c7ae44633376380f6704d4ef12ec92c2c639f.

43. Check whether `apps/web/src/lib/crm.ts` contains `async function listed<T>(what: string, page: ListPage, read: Parameters<typeof everyRow<T>>[1]) {`; if so record Already Applied when its Git blob is 2951896221135cd2ba40e5542d11d5898b273c5b, and otherwise stop and report. Otherwise make exactly these 26 edits (the CRM reads under row security), each matched once, and change nothing else:

   a) replace the lines
   ```text
     monthStart,
     OPEN_STATUSES,
   ```
   with
   ```text
     PAYABLE_INVOICE_STATUSES,
     monthStart,
     OPEN_STATUSES,
     type MarginGroup,
   ```

   b) replace the lines
   ```text
   } from "@/lib/crm-params";
   import { dailySeries, totalsBy, utcDays } from "@/lib/charts";
   ```
   with
   ```text
     monthNames,
     zonedDay,
   } from "@/lib/crm-params";
   import { dailySeries, totalsBy, utcDays } from "@/lib/charts";
   import { REMINDER_KINDS } from "@/lib/crm-forms";
   ```

   c) immediately after the lines
   ```text
   const pastEnd = (error: { code?: string } | null) => error?.code === "PGRST103";

   ```
   insert
   ```text
   /** A page of a list, or all of it for its CSV file. */
   type ListPage = number | "all";

   /** One page of a list with its full count, or every row. `read` sets the range of a query already ordered by a unique key. */
   async function listed<T>(what: string, page: ListPage, read: Parameters<typeof everyRow<T>>[1]) {
     if (page === "all") {
       const rows = await everyRow(what, read);
       return { rows, total: rows.length };
     }
     const { from, to } = pageRange(page);
     const { data, count, error } = await read(from, to);
     if (error && !pastEnd(error)) fail(what, error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   ```

   d) replace the lines
   ```text
   export async function listCustomers({ q, page, sort = "name", branch }: { q: string; page: number; sort?: SortOf<"customers">; branch?: string }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
   ```
   with
   ```text
   export async function listCustomers({ q, page, sort = "name", branch }: { q: string; page: ListPage; sort?: SortOf<"customers">; branch?: string }) {
     const supabase = await database();
   ```

   e) replace the lines
   ```text
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("customers", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     const ordered = query.order("id");
     return listed("customers", page, (from, to) => ordered.range(from, to));
   ```

   f) replace the lines
   ```text
     page: number;
     q?: string;
     sort?: SortOf<"leads">;
     branch?: string;
   }) {
     const supabase = await database();
     const { from, to } = pageRange(page);
   ```
   with
   ```text
     page: ListPage;
     q?: string;
     sort?: SortOf<"leads">;
     branch?: string;
   }) {
     const supabase = await database();
   ```

   g) replace the lines
   ```text
     const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, to);
     if (error && !pastEnd(error)) fail("leads", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     const ordered = query.order("created_at", { ascending: false }).order("id");
     return listed("leads", page, (from, to) => ordered.range(from, to));
   ```

   h) replace the lines
   ```text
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
     if (q) query = query.or(ilikeAny(["quotation_number"], q) + (await customerClause(q)));
     if (sort === "value") query = query.order("total_amount", { ascending: false });
     else if (sort === "valid_until") query = query.order("valid_until", { ascending: true, nullsFirst: false });
     const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, to);
     if (error && !pastEnd(error)) fail("quotations", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /** One quotation with its lead and its items in the order they were added, or null when RLS hides it or it is archived. */
   export const getQuotation = cache(async (id: string) => {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const { data: quotation, error } = await supabase
       .from("quotations")
       .select(`${QUOTATION_ROW}, sent_at, accepted_at, rejected_at, updated_at, lead:leads!quotations_lead_id_fkey(id, title)`)
       .eq("id", id)
       .eq("is_archived", false)
       .maybeSingle();
     if (error) fail("the quotation", error);
     if (!quotation) return null;
     const items = await supabase
       .from("quotation_items")
       .select("id, service_type_code, description, quantity, unit_price, total_amount, currency_code")
   ```
   with
   ```text
     page: ListPage;
     leadId?: string;
     customerId?: string;
     q?: string;
     sort?: SortOf<"quotations">;
     branch?: string;
   }) {
     let query = (await database()).from("quotations").select(QUOTATION_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("quotation_status_code", status);
     if (leadId) query = query.eq("lead_id", leadId);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
     if (q) query = query.or(ilikeAny(["quotation_number"], q) + (await customerClause(q)));
     if (sort === "value") query = query.order("total_amount", { ascending: false });
     else if (sort === "valid_until") query = query.order("valid_until", { ascending: true, nullsFirst: false });
     const ordered = query.order("created_at", { ascending: false }).order("id");
     return listed("quotations", page, (from, to) => ordered.range(from, to));
   }

   /** One quotation with its lead and its items in the order they were added, or null when RLS hides it or it is archived. */
   export const getQuotation = cache(async (id: string) => {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const { data: quotation, error } = await supabase
       .from("quotations")
       .select(`${QUOTATION_ROW}, sent_at, accepted_at, rejected_at, updated_at, owner_branch_id, lead:leads!quotations_lead_id_fkey(id, title)`)
       .eq("id", id)
       .eq("is_archived", false)
       .maybeSingle();
     if (error) fail("the quotation", error);
     if (!quotation) return null;
     const items = await supabase
       .from("quotation_items")
       .select("id, service_type_code, program_category_code, description, quantity, unit_price, total_amount, currency_code")
   ```

   i) replace the lines
   ```text
     const { data, error } = await (await database()).from("quotations").select("quotation_status_code").eq("id", id).maybeSingle();
     if (error) return null;
     return data;
   }

   /** What the quotation screens offer: the service codes, the company currency and the caller's quotation permissions. */
   export async function getQuotationOptions() {
     const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["service_type"]), getTenantCurrency()]);
     return { keys, currency, services: codes.get("service_type") ?? [], mayCreate: keys.has("CREATE_QUOTATION") };
   ```
   with
   ```text
     const { data, error } = await (await database()).from("quotations").select("quotation_status_code, valid_until").eq("id", id).maybeSingle();
     if (error) return null;
     return data;
   }

   /** What the quotation screens offer: the service codes, the company currency and the caller's quotation permissions. */
   export async function getQuotationOptions() {
     const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["service_type", "pilgrimage_category"]), getTenantCurrency()]);
     return { keys, currency, services: codes.get("service_type") ?? [], categories: codes.get("pilgrimage_category") ?? [], mayCreate: keys.has("CREATE_QUOTATION") };
   ```

   j) replace the line
   ```text
   export async function findQuotationItem(input: { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; since: string }) {
   ```
   with
   ```text
   export async function findQuotationItem(input: { quotationId: string; serviceTypeCode: string; quantity: number; unitPrice: number; description: string | null; category: string | null; since: string }) {
   ```

   k) immediately after the line
   ```text
     query = input.description ? query.eq("description", input.description) : query.is("description", null);
   ```
   insert
   ```text
     query = input.category ? query.eq("program_category_code", input.category) : query.is("program_category_code", null);
   ```

   l) replace the lines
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
     if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
     query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("complaints", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /**
    * Conversations as the caller may see them, last active first (a message moves its conversation up) or newest; `q`
    * matches the customer. Conversations are never archived.
    */
   export async function listConversations({ status, page, customerId, q = "", sort = "updated", branch }: DeskList<ConversationStatus> & { sort?: SortOf<"conversations"> }) {
     const { from, to } = pageRange(page);
   ```
   with
   ```text
   type DeskList<S> = { status: S | null; page: ListPage; customerId?: string; q?: string; branch?: string };

   /** Service requests as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listServiceRequests({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ServiceRequestStatus> & { sort?: SortOf<"service_requests"> }) {
     let query = (await database()).from("service_requests").select(SERVICE_REQUEST_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("service_request_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
     if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
     query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
     const ordered = query.order("id");
     return listed("service requests", page, (from, to) => ordered.range(from, to));
   }

   /** Complaints as the caller may see them, newest first (or last changed); `q` matches the title or the customer. */
   export async function listComplaints({ status, page, customerId, q = "", sort = "newest", branch }: DeskList<ComplaintStatus> & { sort?: SortOf<"complaints"> }) {
     let query = (await database()).from("complaints").select(COMPLAINT_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("complaint_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (branch) query = query.eq("owner_branch_id", branch);
     if (q) query = query.or(ilikeAny(["title"], q) + (await customerClause(q)));
     query = query.order(sort === "updated" ? "updated_at" : "created_at", { ascending: false });
     const ordered = query.order("id");
     return listed("complaints", page, (from, to) => ordered.range(from, to));
   }

   /**
    * Conversations as the caller may see them, last active first (a message moves its conversation up) or newest; `q`
    * matches the customer. Conversations are never archived.
    */
   export async function listConversations({ status, page, customerId, q = "", sort = "updated", branch }: DeskList<ConversationStatus> & { sort?: SortOf<"conversations"> }) {
   ```

   m) replace the lines
   ```text
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("conversations", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     const ordered = query.order("id");
     return listed("conversations", page, (from, to) => ordered.range(from, to));
   ```

   n) replace the lines
   ```text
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
     if (q) query = query.or(ilikeAny(["title", "booking_reference", "destination_city"], q) + (await customerClause(q)));
     if (sort === "travel") query = query.order("travel_start_date", { ascending: true, nullsFirst: false });
     const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, to);
     if (error && !pastEnd(error)) fail("bookings", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     page: ListPage;
     customerId?: string;
     leadId?: string;
     quotationId?: string;
     q?: string;
     sort?: SortOf<"bookings">;
     branch?: string;
   }) {
     let query = (await database()).from("bookings").select(BOOKING_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("booking_status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (leadId) query = query.eq("lead_id", leadId);
     if (quotationId) query = query.eq("quotation_id", quotationId);
     if (branch) query = query.eq("branch_id", branch);
     if (q) query = query.or(ilikeAny(["title", "booking_reference", "destination_city"], q) + (await customerClause(q)));
     if (sort === "travel") query = query.order("travel_start_date", { ascending: true, nullsFirst: false });
     const ordered = query.order("created_at", { ascending: false }).order("id");
     return listed("bookings", page, (from, to) => ordered.range(from, to));
   ```

   o) replace the line
   ```text
         `${BOOKING_ROW}, updated_at, cancelled_at, completed_at, quotation:quotations!bookings_quotation_id_fkey(id, quotation_number), lead:leads!bookings_lead_id_fkey(id, title), branch:branches!bookings_branch_id_fkey(name), department:departments!bookings_department_id_fkey(name)`,
   ```
   with
   ```text
         `${BOOKING_ROW}, updated_at, contact:customers!bookings_customer_id_fkey(primary_phone), cancelled_at, completed_at, quotation:quotations!bookings_quotation_id_fkey(id, quotation_number), lead:leads!bookings_lead_id_fkey(id, title), branch:branches!bookings_branch_id_fkey(name), department:departments!bookings_department_id_fkey(name)`,
   ```

   p) replace the line
   ```text
       catalogCodes(["service_type", "booking_cancellation_reason_code", "passenger_type", ...DETAIL_CATALOG_TYPES]),
   ```
   with
   ```text
       catalogCodes(["service_type", "booking_cancellation_reason_code", "refund_reason_code", "passenger_type", ...DETAIL_CATALOG_TYPES]),
   ```

   q) immediately after the line
   ```text
       cancellationReasons: codes.get("booking_cancellation_reason_code") ?? [],
   ```
   insert
   ```text
       refundReasons: codes.get("refund_reason_code") ?? [],
   ```

   r) replace the lines
   ```text
       mayWithdrawFinance: keys.has("WITHDRAW_FINANCE_APPROVAL"),
     };
   }

   ```
   with
   ```text
       mayWithdrawFinance: keys.has("WITHDRAW_FINANCE_APPROVAL"),
       mayPlanInstalments: keys.has("CREATE_INVOICE"),
       maySettle: keys.has("RECORD_REFUND"),
     };
   }

   /** The booking's live invoices by due date, each with what is paid and what is still owed (booking_payment_schedule). */
   export async function getPaymentSchedule(bookingId: string) {
     const { data, error } = await (await database()).rpc("booking_payment_schedule", { p_booking_id: bookingId });
     if (error) fail("the payment schedule", error);
     return data;
   }

   /** What each cancelled service gave back and what the company kept (cancellation_settlement); null where the cost is hidden. */
   export async function getCancellationSettlement(bookingId: string) {
     const { data, error } = await (await database()).rpc("cancellation_settlement", { p_booking_id: bookingId });
     if (error) fail("the cancellation settlement", error);
     type Hidden = { cost_amount: number | null; supplier_penalty: number | null; agency_result: number | null };
     return data as (Omit<(typeof data)[number], keyof Hidden> & Hidden)[];
   }

   ```

   s) replace the lines
   ```text
     const { from, to } = pageRange(page);
     let query = (await database()).from("invoices").select(INVOICE_ROW, { count: "exact" }).eq("is_archived", false);
     if (status) query = query.eq("status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (q) query = query.or(ilikeAny(["invoice_number"], q) + (await customerClause(q)));
     if (sort === "due") query = query.order("due_date", { ascending: true, nullsFirst: false });
     else if (sort === "amount") query = query.order("total_amount", { ascending: false });
     const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, to);
     if (error && !pastEnd(error)) fail("invoices", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   ```
   with
   ```text
     let query = (await database()).from("invoices").select(INVOICE_ROW, { count: "exact" }).eq("is_archived", false);
     // Nothing in the database turns an unpaid invoice "overdue" when its day passes, so the filter reads the due date.
     if (status === "overdue") query = query.in("status_code", PAYABLE_INVOICE_STATUSES).lt("due_date", zonedDay(new Date().toISOString()));
     else if (status) query = query.eq("status_code", status);
     if (customerId) query = query.eq("customer_id", customerId);
     if (q) query = query.or(ilikeAny(["invoice_number"], q) + (await customerClause(q)));
     if (sort === "due") query = query.order("due_date", { ascending: true, nullsFirst: false });
     else if (sort === "amount") query = query.order("total_amount", { ascending: false });
     const ordered = query.order("created_at", { ascending: false }).order("id");
     return listed("invoices", page, (from, to) => ordered.range(from, to));
   }

   /** One receipt with the payment it proves and the invoices that payment settles; the branch is the first invoice's booking's. */
   export const getReceipt = cache(async (id: string) => {
     if (!isUuid(id)) return null;
     const { data, error } = await (await database())
       .from("receipts")
       .select(
         "id, receipt_number, issued_at, payment:payments!receipts_payment_id_fkey(id, amount, currency_code, payment_method_code, reference_number, paid_at, customer:customers!payments_customer_id_fkey(id, full_name), allocations:payment_allocations!payment_allocations_payment_id_fkey(invoice:invoices!payment_allocations_invoice_id_fkey(id, invoice_number, booking:bookings!invoices_booking_id_fkey(branch_id))))",
       )
       .eq("id", id)
       .maybeSingle();
     if (error) fail("the receipt", error);
     if (!data?.payment) return null;
     const { payment, ...receipt } = data;
     const invoices = payment.allocations.flatMap((a) => (a.invoice ? [a.invoice] : []));
     return { receipt, payment, invoices, branchId: invoices[0]?.booking?.branch_id ?? null };
   });

   ```

   t) replace the line
   ```text
         `${INVOICE_ROW}, voided_at, void_reason, updated_at, booking:bookings!invoices_booking_id_fkey(id, title, booking_reference), author:users!invoices_created_by_fkey(full_name)`,
   ```
   with
   ```text
         `${INVOICE_ROW}, voided_at, void_reason, updated_at, booking:bookings!invoices_booking_id_fkey(id, title, booking_reference, branch_id), author:users!invoices_created_by_fkey(full_name)`,
   ```

   u) replace the lines
   ```text
   export async function listRefunds({ status, page, customerId, q = "", sort = "newest" }: DeskList<RefundStatus> & { sort?: SortOf<"refunds"> }) {
     const { from, to } = pageRange(page);
   ```
   with
   ```text
   export async function listRefunds({ status, page, customerId, q = "", sort = "newest" }: DeskList<RefundStatus> & { sort?: SortOf<"refunds"> }) {
   ```

   v) replace the lines
   ```text
     const { data, count, error } = await query.order("id").range(from, to);
     if (error && !pastEnd(error)) fail("refunds", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     const ordered = query.order("id");
     return listed("refunds", page, (from, to) => ordered.range(from, to));
   ```

   w) replace the lines
   ```text
   export async function listSupplierPayments({ page, q = "", sort = "newest" }: { page: number; q?: string; sort?: SortOf<"supplier_payments"> }) {
     const { from, to } = pageRange(page);
   ```
   with
   ```text
   export async function listSupplierPayments({ page, q = "", sort = "newest" }: { page: ListPage; q?: string; sort?: SortOf<"supplier_payments"> }) {
   ```

   x) replace the lines
   ```text
     const { data, count, error } = await query.order("paid_at", { ascending: false }).order("id").range(from, to);
     if (error && !pastEnd(error)) fail("supplier payments", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /** What customers owe, largest first, one row per customer and currency with a balance; `q` matches the name. */
   export async function listCustomerOutstanding({ page, q = "" }: { page: number; q?: string }) {
     const { from, to } = pageRange(page);
     let query = (await database())
       .from("customer_outstanding")
       .select("customer_id, full_name, currency_code, invoiced_amount, paid_amount, refunded_amount, outstanding_balance", { count: "exact" })
       .neq("outstanding_balance", 0);
     if (q) query = query.or(ilikeAny(["full_name"], q));
     const { data, count, error } = await query.order("outstanding_balance", { ascending: false }).order("customer_id").order("currency_code").range(from, to);
     if (error && !pastEnd(error)) fail("customer balances", error);
     return { rows: data ?? [], total: count ?? 0 };
   }

   /** What the company owes suppliers, largest first; only for VIEW_FINANCIAL_DOCUMENTS, as supplier_balance refuses anyone else. */
   export async function listSupplierOutstanding({ page, q = "" }: { page: number; q?: string }) {
     const { from, to } = pageRange(page);
     let query = (await database())
       .from("supplier_outstanding")
       .select("supplier_id, supplier_name, currency_code, cost_amount, paid_amount, outstanding_payable", { count: "exact" })
       .neq("outstanding_payable", 0);
     if (q) query = query.or(ilikeAny(["supplier_name"], q));
     const { data, count, error } = await query.order("outstanding_payable", { ascending: false }).order("supplier_id").order("currency_code").range(from, to);
     if (error && !pastEnd(error)) fail("supplier balances", error);
     return { rows: data ?? [], total: count ?? 0 };
   ```
   with
   ```text
     const ordered = query.order("paid_at", { ascending: false }).order("id");
     return listed("supplier payments", page, (from, to) => ordered.range(from, to));
   }

   /** What customers owe, largest first, one row per customer and currency with a balance; `q` matches the name. */
   export async function listCustomerOutstanding({ page, q = "" }: { page: number; q?: string }) {
     let query = (await database())
       .from("customer_outstanding")
       .select("customer_id, full_name, currency_code, invoiced_amount, paid_amount, refunded_amount, outstanding_balance", { count: "exact" })
       .neq("outstanding_balance", 0);
     if (q) query = query.or(ilikeAny(["full_name"], q));
     const ordered = query.order("outstanding_balance", { ascending: false }).order("customer_id").order("currency_code");
     return listed("customer balances", page, (from, to) => ordered.range(from, to));
   }

   /** What the company owes suppliers, largest first; only for VIEW_FINANCIAL_DOCUMENTS, as supplier_balance refuses anyone else. */
   export async function listSupplierOutstanding({ page, q = "" }: { page: number; q?: string }) {
     let query = (await database())
       .from("supplier_outstanding")
       .select("supplier_id, supplier_name, currency_code, cost_amount, paid_amount, outstanding_payable", { count: "exact" })
       .neq("outstanding_payable", 0);
     if (q) query = query.or(ilikeAny(["supplier_name"], q));
     const ordered = query.order("outstanding_payable", { ascending: false }).order("supplier_id").order("currency_code");
     return listed("supplier balances", page, (from, to) => ordered.range(from, to));
   ```

   y) immediately after the lines
   ```text
     return { rows: data, currency };
   }

   ```
   insert
   ```text
   /**
    * Sales, cost and profit in [from, to) per booking, supplier, seller or month and currency: months in order, anything
    * else by sales, largest first. margin_report adds up and authorises it (VIEW_FINANCIAL_DOCUMENTS).
    */
   export async function listMargins({ by, from, to, branch }: { by: MarginGroup; from: string; to: string; branch?: string }) {
     const supabase = await database();
     const [rows, currency] = await Promise.all([
       everyRow("margins", (first, last) =>
         supabase
           .rpc("margin_report", { p_by: by, p_from: from, p_to: to, ...(branch ? { p_branch_id: branch } : {}) }, { count: "exact" })
           .order("group_key")
           .order("currency_code")
           .range(first, last),
       ),
       getTenantCurrency(),
     ]);
     return { rows: by === "month" ? rows : rows.sort((a, b) => Number(b.selling_total) - Number(a.selling_total)), currency };
   }

   /** Money in and out on one Cairo day per branch and currency (daily_cash_summary, VIEW_FINANCIAL_DOCUMENTS). */
   export async function getDailyCash({ date, branch }: { date: string; branch?: string }) {
     const { data, error } = await (await database()).rpc("daily_cash_summary", { p_date: date });
     if (error) fail("the day's cash", error);
     return branch ? data.filter((row) => row.branch_id === branch) : data;
   }

   type StatementParty = "customer" | "supplier";

   /**
    * Whose statement it is, and the currencies it can be read in: the company's first, then any other the party has a
    * balance in. Null when RLS hides the party.
    */
   export async function getStatementParty(party: StatementParty, id: string) {
     if (!isUuid(id)) return null;
     const supabase = await database();
     const [record, balances, currency] = await Promise.all([
       party === "customer"
         ? supabase.from("customers").select("id, name:full_name, branch_id").eq("id", id).maybeSingle()
         : supabase.from("suppliers").select("id, name, branch_id:internal_branch_id").eq("id", id).maybeSingle(),
       party === "customer"
         ? supabase.from("customer_outstanding").select("currency_code").eq("customer_id", id)
         : supabase.from("supplier_outstanding").select("currency_code").eq("supplier_id", id),
       getTenantCurrency(),
     ]);
     if (record.error || balances.error) fail("the statement's party", record.error || balances.error);
     if (!record.data) return null;
     const currencies = [...new Set([currency, ...balances.data.map((b) => b.currency_code).sort()])].filter((c) => c !== null);
     return { ...record.data, currencies };
   }

   /** Every line of one party's statement in one currency, opening to closing balance (account_statement, VIEW_FINANCIAL_DOCUMENTS). */
   export async function getStatement({ party, id, currency, from, to }: { party: StatementParty; id: string; currency: string; from: string; to: string }) {
     const supabase = await database();
     return everyRow("the statement", (first, last) =>
       supabase
         .rpc("account_statement", { p_party: party, p_party_id: id, p_currency_code: currency, p_from: from, p_to: to }, { count: "exact" })
         .order("line_no")
         .range(first, last),
     );
   }

   /** The month's sales targets and what each employee sold against them: everyone's for managers and finance, else the caller's own. */
   export async function listSalesTargets(month: string) {
     const { data, error } = await (await database()).rpc("sales_target_progress", { p_month: month });
     if (error) fail("sales targets", error);
     return data;
   }

   ```

   z) immediately after the lines
   ```text
     return (await newest(query, "recent departments"))?.id ?? null;
   }
   ```
   insert
   ```text

   /*
    * F3: the agenda, the departure checklist and the visa board. staff_agenda and visa_application_board return only what
    * RLS lets the caller see; the agenda takes no branch.
    */

   /** Everything dated between two Cairo days, each day's whole-day entries first. */
   export async function getAgenda({ from, to }: { from: string; to: string }) {
     const supabase = await database();
     return everyRow("the agenda", (first, last) =>
       supabase
         .rpc("staff_agenda", { p_from: from, p_to: to }, { count: "exact" })
         .order("agenda_on")
         .order("starts_at", { nullsFirst: true })
         .order("kind")
         .order("entity_id")
         .range(first, last),
     );
   }

   /** Each traveller's customer, for the agenda entries that are about a traveller; one the caller may not see is missing. */
   export async function getPassengerCustomers(ids: string[]) {
     const supabase = await database();
     const unique = [...new Set(ids)];
     const chunks = Array.from({ length: Math.ceil(unique.length / 100) }, (_, i) => unique.slice(i * 100, i * 100 + 100));
     const parts = await Promise.all(
       chunks.map(async (chunk) => {
         const { data, error } = await supabase.from("passengers").select("id, customer:customers(id, full_name, primary_phone)").in("id", chunk);
         if (error) fail("the travellers' customers", error);
         return data;
       }),
     );
     return new Map(parts.flat().flatMap((p) => (p.customer ? [[p.id, p.customer] as const] : [])));
   }

   /** What still stands between a booking and its departure: passports, visas, tickets and the balance. */
   export async function getDepartureChecklist(bookingId: string) {
     const { data, error } = await (await database()).rpc("booking_departure_checklist", { p_booking_id: bookingId });
     if (error) fail("the departure checklist", error);
     return data;
   }

   /** The visa applications in progress, issued or expired, the longest waiting first. */
   export async function getVisaBoard(branch?: string) {
     const supabase = await database();
     return everyRow("the visa board", (first, last) =>
       supabase
         .rpc("visa_application_board", { p_branch_id: branch }, { count: "exact" })
         .order("days_waiting", { ascending: false, nullsFirst: false })
         .order("visa_application_id")
         .range(first, last),
     );
   }

   /** Leads by the month they came and their source: how many were quoted and booked, and what was paid (lead_conversion_report). */
   export async function getLeadConversion(from: string, to: string) {
     const { data, error } = await (await database()).rpc("lead_conversion_report", { p_from: from, p_to: to });
     if (error) fail("the lead conversion", error);
     return data;
   }

   const SEGMENT_ROW = "id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code, season_months, min_spend, spend_currency_code, is_archived";

   /** The company's customer segments by name (RLS: MANAGE_MARKETING_CAMPAIGN). */
   export async function listSegments() {
     const supabase = await database();
     return everyRow("segments", (first, last) => supabase.from("customer_segments").select(SEGMENT_ROW, { count: "exact" }).eq("is_archived", false).order("name").order("id").range(first, last));
   }

   export const getSegment = cache(async (id: string) => {
     const { data, error } = await (await database()).from("customer_segments").select(SEGMENT_ROW).eq("id", id).maybeSingle();
     if (error) fail("the segment", error);
     return data;
   });

   /** Every customer who meets the segment's rules now. */
   export async function listSegmentCustomers(id: string) {
     const supabase = await database();
     return everyRow("the segment's customers", (first, last) => supabase.rpc("segment_customers", { p_segment_id: id }, { count: "exact" }).order("full_name").order("customer_id").range(first, last));
   }

   /** What a segment's form offers. The least spend is money: only for someone who may see the company's finances. */
   export async function getSegmentOptions(locale: string) {
     const [codes, countries, currency, keys] = await Promise.all([
       catalogCodes(["record_tag"]),
       (await database()).from("countries").select("code, is_active"),
       getTenantCurrency(),
       getPermissionKeys(),
     ]);
     if (countries.error) fail("countries", countries.error);
     return { tags: codes.get("record_tag") ?? [], months: monthNames(locale), countries: countryList(locale, countries.data), currency, maySpend: keys.has("VIEW_FINANCIAL_DOCUMENTS") };
   }

   /** The company's branding and reminder days; a company that saved none has the database's defaults. */
   export const getCompanySettings = cache(async () => {
     const { data, error } = await (await database()).from("tenant_settings").select("logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days").maybeSingle();
     if (error) fail("the company settings", error);
     return {
       logoPath: data?.logo_path ?? null,
       licenceNumber: data?.licence_number ?? null,
       expiryDays: data?.expiry_lead_days ?? [90, 30, 7],
       paymentDays: data?.payment_lead_days ?? 7,
       quotationDays: data?.quotation_lead_days ?? 2,
     };
   });

   /** How long a printed document's logo link lives: a page left open is still printable, its image is already loaded. */
   const LOGO_SECONDS = 300;

   /** A short-lived link to the company's logo, or null when none is chosen or this caller may not read its document. */
   export const getCompanyLogoUrl = cache(async () => {
     const { logoPath } = await getCompanySettings();
     if (!logoPath) return null;
     const { data } = await (await database()).storage.from("documents").createSignedUrl(logoPath, LOGO_SECONDS);
     return data?.signedUrl ?? null;
   });

   /** The Hajj and Umrah price caps in use, the current and coming ones first. A wrong cap is switched off, never deleted. */
   export const listPriceCaps = cache(async () => {
     const { data, error } = await (await database())
       .from("pilgrimage_price_caps")
       .select("id, service_type_code, program_category_code, season_label, currency_code, cap_amount, source_reference, valid_from, valid_to")
       .eq("is_active", true)
       .order("valid_to", { ascending: false })
       .order("service_type_code")
       .order("cap_amount")
       .limit(200);
     if (error) fail("the price caps", error);
     return data;
   });

   /** What the price cap form offers: the pilgrimage categories and the company's currency, the one its quotations use. */
   export async function getPriceCapOptions() {
     const [codes, currency] = await Promise.all([catalogCodes(["pilgrimage_category"]), getTenantCurrency()]);
     return { categories: codes.get("pilgrimage_category") ?? [], currency };
   }

   /** Each reminder kind and whether the caller receives it: a kind they never chose is on. */
   export async function getReminderChoices() {
     const staff = await getStaff();
     if (!staff) return [];
     const { data, error } = await (await database()).from("user_reminder_preferences").select("notification_type_code, is_enabled").eq("user_id", staff.id);
     if (error) fail("your reminders", error);
     return REMINDER_KINDS.map((kind) => ({ kind, on: data.find((row) => row.notification_type_code === kind)?.is_enabled ?? true }));
   }

   /** The images that may be the company's logo: a photo or other document, open to all staff and not archived, whose current file is an image. */
   const logoImages = (supabase: Awaited<ReturnType<typeof database>>) =>
     supabase
       .from("documents")
       .select("id, title, current:document_versions!documents_current_version_id_fkey!inner(storage_path)", { count: "exact" })
       .eq("is_archived", false)
       .eq("is_confidential", false)
       .in("document_type_code", ["photo", "other"])
       .in("current.file_type_code", ["jpg", "jpeg", "png", "webp"]);

   export async function listLogoImages() {
     const supabase = await database();
     const rows = await everyRow("images", (first, last) => logoImages(supabase).order("title").order("id").range(first, last));
     return rows.map(({ id, title, current }) => ({ id, title, path: current.storage_path }));
   }

   /** Where the chosen logo's image is kept, or null when it is not one listLogoImages offers. */
   export async function findLogoPath(id: string) {
     const { data, error } = await logoImages(await database()).eq("id", id).maybeSingle();
     if (error) fail("the logo", error);
     return data?.current.storage_path ?? null;
   }

   /** One count, or null when the database refuses it: a figure that cannot be read shows as unknown, never as zero. */
   const counted = async (read: PromiseLike<{ count: number | null; error: unknown }>) => {
     const { count, error } = await read;
     return error ? null : (count ?? 0);
   };

   const HEAD = { count: "exact", head: true } as const;

   /**
    * The workspace's live figures, per module the caller has. Each one counts what the list it opens shows: the lists that
    * follow the chosen branch are counted for that branch, the others for everything RLS lets the caller see.
    */
   export async function getModuleFigures(modules: readonly string[], branch?: string) {
     const supabase = await database();
     const has = (module: string) => modules.includes(module);
     const quotations = () => {
       const query = supabase.from("quotations").select("id", HEAD).eq("is_archived", false).eq("quotation_status_code", "sent");
       return counted(branch ? query.eq("owner_branch_id", branch) : query);
     };
     const requests = () => {
       const query = supabase.from("service_requests").select("id", HEAD).eq("is_archived", false).eq("service_request_status_code", "requested");
       return counted(branch ? query.eq("owner_branch_id", branch) : query);
     };
     const complaints = () => {
       const query = supabase.from("complaints").select("id", HEAD).eq("is_archived", false).eq("complaint_status_code", "new");
       return counted(branch ? query.eq("owner_branch_id", branch) : query);
     };
     const bookings = () => {
       const query = supabase.from("bookings").select("id", HEAD).eq("is_archived", false).eq("booking_status_code", "pending_approval");
       return counted(branch ? query.eq("branch_id", branch) : query);
     };
     const today = zonedDay(new Date().toISOString());
     const [crm, booking, finance, documents, marketing, organization] = await Promise.all([
       has("CRM") ? Promise.all([countMyOpenTasks(), quotations(), requests(), complaints()]) : null,
       has("Booking") ? Promise.all([bookings(), counted(supabase.rpc("visa_application_board", { p_branch_id: branch }, { count: "exact" }).range(0, 0))]) : null,
       has("Finance")
         ? Promise.all([
             counted(supabase.from("invoices").select("id", HEAD).eq("is_archived", false).in("status_code", PAYABLE_INVOICE_STATUSES).lt("due_date", today)),
             counted(supabase.from("refunds").select("id", HEAD).eq("refund_status_code", "requested")),
           ])
         : null,
       has("Documents") ? counted(supabase.rpc("expiring_documents", { p_within_days: 30 }, { count: "exact" }).range(0, 0)) : null,
       has("Marketing")
         ? Promise.all([
             counted(supabase.from("marketing_campaigns").select("id", HEAD).eq("status_code", "active")),
             counted(supabase.from("customer_segments").select("id", HEAD).eq("is_archived", false)),
           ])
         : null,
       has("Organization")
         ? Promise.all([counted(supabase.from("users").select("id", HEAD).eq("is_active", true)), counted(supabase.from("branches").select("id", HEAD).eq("is_active", true))])
         : null,
     ]);
     return { crm, booking, finance, documents, marketing, organization };
   }

   /** How much of the company's own data exists, for the first-steps checklist; null is a count the database refused. */
   export async function getSetupCounts() {
     const supabase = await database();
     const [branches, staff, suppliers, caps, customers, quotations] = await Promise.all([
       counted(supabase.from("branches").select("id", HEAD).eq("is_active", true)),
       counted(supabase.from("users").select("id", HEAD).eq("is_active", true)),
       counted(supabase.from("suppliers").select("id", HEAD).eq("is_archived", false)),
       counted(supabase.from("pilgrimage_price_caps").select("id", HEAD).eq("is_active", true)),
       counted(supabase.from("customers").select("id", HEAD).eq("is_archived", false)),
       counted(supabase.from("quotations").select("id", HEAD)),
     ]);
     return { branches, staff, suppliers, caps, customers, quotations };
   }
   ```

   The resulting file's Git blob is 2951896221135cd2ba40e5542d11d5898b273c5b.

44. Check whether `apps/web/src/lib/sales.test.ts` contains `describe("currencyTotals", () => {`; if so record Already Applied when its Git blob is b35b02760ec0c03db3cf97d2f9489d51094a6d5b, and otherwise stop and report. Otherwise make exactly these 2 edits (the sales totals unit tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { salesTotals, teamTotals, toCsv } from "./sales";
   ```
   with
   ```text
   import { conversionBySource, currencyTotals, paidCurrencies, salesTotals, targetProgress, teamTotals, toCsv } from "./sales";
   ```

   b) immediately after the lines
   ```text
       expect(toCsv(["n"], [[-2], [Number.NaN]])).toBe('\uFEFF"n"\r\n-2\r\n\r\n');
     });
   });
   ```
   insert
   ```text

   describe("currencyTotals", () => {
     it("adds the named figures in cents, each currency apart", () => {
       expect(
         currencyTotals(
           [
             { currency_code: "EGP", net: 0.1 },
             { currency_code: "EGP", net: 0.2 },
             { currency_code: "USD", net: -5 },
           ],
           ["net"],
         ),
       ).toEqual([
         { currency: "EGP", sums: { net: 0.3 } },
         { currency: "USD", sums: { net: -5 } },
       ]);
     });
   });

   describe("targetProgress", () => {
     it("gives the share reached, a bar that stays in its track and what is left", () => {
       expect(targetProgress(50, 200)).toEqual({ share: 0.25, bar: 0.25, left: 150 });
       expect(targetProgress(300, 200)).toEqual({ share: 1.5, bar: 1, left: 0 });
       // A refund can turn the month's sales negative.
       expect(targetProgress(-50, 200)).toEqual({ share: -0.25, bar: 0, left: 250 });
       expect(targetProgress(10, null)).toEqual({ share: 0, bar: 0, left: 0 });
     });
   });

   describe("conversionBySource", () => {
     const row = (lead_source_code: string, leads: number, quoted_leads: number, booked_leads: number, paid_by_currency: unknown = {}) => ({ lead_source_code, leads, quoted_leads, booked_leads, paid_by_currency });
     it("adds a source's months, keeps currencies apart and works the rate out again from the sums", () => {
       const { sources, total } = conversionBySource([row("referral", 1, 1, 1, { USD: 5 }), row("whatsapp", 3, 2, 1, { EGP: 0.1, USD: 10 }), row("whatsapp", 1, 1, 1, { EGP: "0.2" })]);
       expect(sources).toEqual([
         { source: "whatsapp", leads: 4, quoted: 3, booked: 2, rate: 0.5, paid: [{ currency: "EGP", amount: 0.3 }, { currency: "USD", amount: 10 }] },
         { source: "referral", leads: 1, quoted: 1, booked: 1, rate: 1, paid: [{ currency: "USD", amount: 5 }] },
       ]);
       expect(total).toEqual({ leads: 5, quoted: 4, booked: 3, rate: 0.6 });
     });
     it("has no rate without leads", () => expect(conversionBySource([])).toEqual({ sources: [], total: { leads: 0, quoted: 0, booked: 0, rate: 0 } }));
     it("reads no money as no currencies", () => expect([null, [], "x"].map(paidCurrencies)).toEqual([[], [], []]));
   });
   ```

   The resulting file's Git blob is b35b02760ec0c03db3cf97d2f9489d51094a6d5b.

45. Check whether `apps/web/src/lib/sales.ts` contains `export function targetProgress(actual: number | null, target: number | null) {`; if so record Already Applied when its Git blob is 8613b1a34c88bbaacb394e322f0a1fc574bcf853, and otherwise stop and report. Otherwise make exactly these 5 edits (the sales totals and CSV text), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * Pure helpers for the My sales and Team sales pages and their CSV exports: totals per currency and CSV text. No database access;
    * unit-tested in sales.test.ts.
   ```
   with
   ```text
    * Pure helpers for the sales and finance reports and their CSV exports: totals per currency and CSV text. No database
    * access; unit-tested in sales.test.ts.
   ```

   b) replace the lines
   ```text
   /** The sellers' rows added up per currency, by salesTotals' rules: in cents, never mixed, largest sales first. */
   export function teamTotals(rows: readonly TeamFigures[], fallback = "") {
   ```
   with
   ```text
   /** Each named figure added up per currency, by salesTotals' rules: in cents, never mixed, the first figure's largest first. */
   export function currencyTotals<K extends string>(rows: readonly ({ currency_code: string | null } & Record<K, Amount>)[], figures: readonly K[], fallback = "") {
   ```

   c) replace the line
   ```text
       const parts = [Number(row.item_count ?? 0) * 100, ...[row.selling_total, row.cost_total, row.gross_profit, row.commission_total, row.company_profit].map(cents)];
   ```
   with
   ```text
       const parts = figures.map((figure) => cents(row[figure]));
   ```

   d) replace the lines
   ```text
       .map(([currency, sums]): TeamTotal => {
         const [items, sales, cost, grossProfit, commission, companyProfit] = sums.map((sum) => sum / 100);
         return { currency, items, sales, cost, grossProfit, commission, companyProfit };
       })
       .sort((a, b) => b.sales - a.sales || a.currency.localeCompare(b.currency));
   ```
   with
   ```text
       .sort(([a, x], [b, y]) => y[0] - x[0] || a.localeCompare(b))
       .map(([currency, sums]) => ({ currency, sums: Object.fromEntries(figures.map((figure, i) => [figure, sums[i] / 100])) as Record<K, number> }));
   }

   /** The sellers' (or any margin group's) rows added up per currency. */
   export function teamTotals(rows: readonly TeamFigures[], fallback = "") {
     return currencyTotals(rows, ["selling_total", "cost_total", "gross_profit", "commission_total", "company_profit", "item_count"], fallback).map(
       ({ currency, sums }): TeamTotal => ({
         currency,
         items: sums.item_count,
         sales: sums.selling_total,
         cost: sums.cost_total,
         grossProfit: sums.gross_profit,
         commission: sums.commission_total,
         companyProfit: sums.company_profit,
       }),
     );
   ```

   e) immediately after the lines
   ```text
     return "\uFEFF" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
   }
   ```
   insert
   ```text

   /** How far sales got to a target: the whole share (over 1 when beaten), the bar's length (0 to 1) and what is left to sell. */
   export function targetProgress(actual: number | null, target: number | null) {
     const [sold, goal] = [actual, target].map((n) => Math.round(Number(n ?? 0) * 100));
     const share = goal > 0 ? sold / goal : 0;
     return { share, bar: Math.min(Math.max(share, 0), 1), left: Math.max(goal - sold, 0) / 100 };
   }

   /** lead_conversion_report's totals: a JSON object of currency and amount, or nothing paid. */
   export function paidCurrencies(paid: unknown): { currency: string; amount: number }[] {
     if (!paid || typeof paid !== "object" || Array.isArray(paid)) return [];
     return Object.entries(paid)
       .map(([currency, amount]) => ({ currency, amount: Number(amount) || 0 }))
       .sort((a, b) => a.currency.localeCompare(b.currency));
   }

   type ConversionRow = { lead_source_code: string; leads: number; quoted_leads: number; booked_leads: number; paid_by_currency: unknown };

   /** The conversion report's months added up per source, the most leads first, and all sources together. A rate is booked leads over leads. */
   export function conversionBySource(rows: readonly ConversionRow[]) {
     const sources = new Map<string, { leads: number; quoted: number; booked: number; paid: Map<string, number> }>();
     const total = { leads: 0, quoted: 0, booked: 0 };
     for (const row of rows) {
       const source = sources.get(row.lead_source_code) ?? { leads: 0, quoted: 0, booked: 0, paid: new Map<string, number>() };
       for (const sum of [source, total]) {
         sum.leads += Number(row.leads);
         sum.quoted += Number(row.quoted_leads);
         sum.booked += Number(row.booked_leads);
       }
       for (const { currency, amount } of paidCurrencies(row.paid_by_currency)) source.paid.set(currency, (source.paid.get(currency) ?? 0) + cents(amount));
       sources.set(row.lead_source_code, source);
     }
     const rate = ({ leads, booked }: { leads: number; booked: number }) => (leads ? booked / leads : 0);
     return {
       sources: [...sources]
         .map(([source, sums]) => ({ ...sums, source, rate: rate(sums), paid: [...sums.paid].map(([currency, sum]) => ({ currency, amount: sum / 100 })).sort((a, b) => a.currency.localeCompare(b.currency)) }))
         .sort((a, b) => b.leads - a.leads || a.source.localeCompare(b.source)),
       total: { ...total, rate: rate(total) },
     };
   }
   ```

   The resulting file's Git blob is 8613b1a34c88bbaacb394e322f0a1fc574bcf853.

46. Check whether `apps/web/src/proxy.ts` contains `const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;`; if so record Already Applied when its Git blob is 0c3d8f5dc2a14c5f5b48522cf83a0ef7509c29a6, and otherwise stop and report. Otherwise make exactly these 2 edits (the remembered language cookie sent once), each matched once, and change nothing else:

   a) replace the line
   ```text
   const ONE_YEAR = 60 * 60 * 24 * 365;
   ```
   with
   ```text
   const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
   ```

   b) replace the line
   ```text
       response.cookies.set(LOCALE_COOKIE, current, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
   ```
   with
   ```text
       // A fixed date, not maxAge: Next dates a maxAge again at every copy of the response, and sends both copies when a
       // second passes between them.
       response.cookies.set(LOCALE_COOKIE, current, { path: "/", expires: new Date(Date.now() + ONE_YEAR_MS), sameSite: "lax" });
   ```

   The resulting file's Git blob is 0c3d8f5dc2a14c5f5b48522cf83a0ef7509c29a6.

47. Check whether `apps/web/e2e/agenda.spec.ts` contains `test("the agenda lists a task on its day, links to it and keeps it from other sellers", async ({ page, browser }) => {`; if so record Already Applied when its Git blob is 57f905a00ef74ff9b320eb42d3adec4c6976c4a3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the agenda and visa board end-to-end tests), and change nothing else:

   ```text
   import en from "../messages/en.json";
   import { expect, test } from "./fixtures";
   import { as, tokenOf, unique, userId } from "./staff";
   import { api, expectAccessible } from "./support";

   // F3: the agenda is one list by day of what falls due; everyone has it, each with their own right to its rows.
   test("the agenda lists a task on its day, links to it and keeps it from other sellers", async ({ page, browser }) => {
     await as(page, "seller");
     const db = api(page.request, await tokenOf(page.context()));
     const title = unique("Call the Dahab hotel");
     const made = await db.rpc("create_task", {
       p_title: title,
       p_task_type_code: "follow_up",
       p_due_at: new Date(Date.now() + 60_000).toISOString(),
       p_owner_user_id: userId("seller"),
     });
     expect(made.status(), await made.text()).toBe(200);
     await page.goto("/en/app/agenda");
     const row = page.getByTestId("agenda-row").filter({ hasText: title });
     await expect(row).toHaveCount(1);
     await expect(page.getByTestId("agenda-day").first()).toBeVisible();
     await expectAccessible(page);
     await page.goto("/en/app");
     await expect(page.getByTestId("today")).toContainText(en.Today.title);

     const other = await browser.newContext();
     const reader = await other.newPage();
     await as(reader, "other");
     await reader.goto("/en/app/agenda");
     await expect(reader.locator("main h1")).toBeVisible();
     await expect(reader.getByText(title)).toHaveCount(0);
     await other.close();
   });
   ```

   The resulting file's Git blob is 57f905a00ef74ff9b320eb42d3adec4c6976c4a3.

48. Check whether `apps/web/e2e/company.spec.ts` contains `async function ok(sent: ReturnType<Db["rpc"]>) {`; if so record Already Applied when its Git blob is 174864c35f8a559d1e84ad88385b9ae17243b00a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company screens end-to-end tests), and change nothing else:

   ```text
   import type { Browser, Locator, Page } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail, WRITERS } from "../scripts/local-fixture.mjs";
   import { expect, test } from "./fixtures";
   import { as, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   // F3: what the company's head sees and sets. The reporter is a Sinai CEO (high risk, so TOTP is enrolled once, in the
   // first test, and the later tests carry the same session). A seller sells through the RPCs the app writes with; the
   // tests run in order because each reads what the one before it recorded: sold, invoiced, paid, then cancelled.
   test.describe.configure({ mode: "serial" });

   type Cookies = Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>>;
   type Db = ReturnType<typeof api>;

   let session: Cookies = [];
   const made = { customer: "", customerName: "", booking: "", reference: "", item: "", supplierName: "", invoice: "", receipt: "" };

   /** A date `days` from today in Cairo, as the date fields and the database write it. */
   const cairo = (days = 0) => new Date(Date.now() + 2 * 3600_000 + days * 86_400_000).toISOString().slice(0, 10);
   const project = () => test.info().project.name;
   const rowOf = (rows: Locator, text: string) => rows.filter({ hasText: text });
   /** An amount as the English page writes it, whatever its fraction digits. */
   const amount = (value: string) => new RegExp(value.replace(",", ",?") + "(\\.00)?(?!\\d)");

   async function ok(sent: ReturnType<Db["rpc"]>) {
     const answer = await sent;
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   }

   /** The page as the reporter, already past the two steps. */
   async function enter(page: Page) {
     await page.context().addCookies(session);
     return api(page.request, await tokenOf(page.context()));
   }

   async function withStaff<T>(browser: Browser, who: "seller" | "manager", work: (db: Db, page: Page) => Promise<T>) {
     const context = await browser.newContext();
     try {
       const page = await context.newPage();
       await as(page, who);
       return await work(api(page.request, await tokenOf(context)), page);
     } finally {
       await context.close();
     }
   }

   /** A CSV the page offers: the file, its name and that nothing keeps a copy. */
   async function csv(page: Page, path: string) {
     const file = await page.request.get(path);
     expect(file.status(), path).toBe(200);
     expect(file.headers()["content-type"], path).toBe("text/csv; charset=utf-8");
     expect(file.headers()["content-disposition"], path).toMatch(/^attachment; filename="[A-Za-z0-9-]+\.csv"$/);
     expect(file.headers()["cache-control"], path).toContain("no-store");
     return file.text();
   }

   test("the workspace shows the company's setup, the day and the figures of every open module", async ({ page, browser }) => {
     test.setTimeout(180_000);
     // The supplier is a manager's (ASSIGN_SUPPLIER); the customer and the booking are the seller's, so the sale is theirs.
     made.supplierName = unique("Sinai Hotels");
     const supplier = await withStaff(browser, "manager", (db) => ok(db.rpc("create_supplier", { p_name: made.supplierName, p_supplier_type_code: "general_supplier" })));
     made.customerName = unique("Salma Adel");
     await withStaff(browser, "seller", async (db) => {
       made.customer = await ok(db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: made.customerName, p_branch_id: SINAI.branch }));
       await ok(db.rpc("add_customer_contact_method", { p_customer_id: made.customer, p_contact_method_type_code: "primary_phone", p_value: "+201001234567", p_is_primary: true }));
       made.booking = await ok(db.rpc("create_booking", { p_customer_id: made.customer, p_title: unique("Nuweiba camp"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales }));
       await ok(db.rpc("create_booking_item", { p_booking_id: made.booking, p_service_type_code: "transport", p_currency_code: "EGP", p_cost_amount: 200, p_selling_amount: 500 }));
     });
     made.reference = sql(`select booking_reference from public.bookings where id = '${made.booking}'`);

     await signIn(page, "en", accountEmail(project(), "reporter"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);
     session = await page.context().cookies();
     const db = api(page.request, await tokenOf(page.context()));
     made.item = await ok(
       db.rpc("create_booking_item", {
         p_booking_id: made.booking,
         p_service_type_code: "hotel",
         p_currency_code: "EGP",
         p_cost_amount: 1000,
         p_selling_amount: 2500,
         p_supplier_id: supplier,
       }),
     );

     await page.reload();
     const modules = page.getByTestId("modules");
     await expect(modules).toBeVisible();
     for (const figure of ["overdue", "approvals", "staff", "branches", "segments"]) {
       await expect(modules.locator(`[data-figure="${figure}"]`), figure).toBeVisible();
     }
     await expect(page.getByTestId("today")).toBeVisible();
     await page.getByTestId("today").getByRole("link", { name: en.Today.open }).click();
     await expect(page).toHaveURL(/\/en\/app\/agenda$/);
     // The app installs from the browser: its manifest and icons are named in the head and are served.
     const manifest = await page.locator('link[rel="manifest"]').getAttribute("href");
     const facts = await (await page.request.get(manifest!)).json();
     expect(facts.display).toBe("standalone");
     for (const src of [...facts.icons.map((icon: { src: string }) => icon.src), await page.locator('link[rel="apple-touch-icon"]').first().getAttribute("href")]) {
       expect((await page.request.get(src)).headers()["content-type"], src).toContain("image/png");
     }
     await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /^\/icon\.svg/);
   });

   test("a booking's price becomes instalments, a payment a printed receipt, and WhatsApp opens with the text written", async ({ page }) => {
     test.setTimeout(120_000);
     const db = await enter(page);
     const P = en.Bookings.payments;
     await page.goto(`/en/app/bookings/${made.booking}`);
     const plan = await unfold(page, P.plan.replace("{currency}", "EGP"));
     const rows = plan.getByTestId("instalment");
     await expect(rows).toHaveCount(2);
     const issue = plan.getByRole("button", { name: P.create });
     await expect(issue).toBeEnabled();
     // Too little, too much and a repeated day are each refused before anything is sent.
     await rows.nth(0).locator('[name="instalment"]').fill("1000");
     await expect(plan.getByTestId("plan-left")).toHaveText(new RegExp(amount("500").source + ".*"));
     await expect(issue).toBeDisabled();
     await rows.nth(0).locator('[name="instalment"]').fill("1500");
     const second = await rows.nth(1).locator('[name="dueDate"]').inputValue();
     await rows.nth(0).locator('[name="dueDate"]').fill(second);
     await expect(plan.getByTestId("plan-left")).toHaveText(P.sameDay);
     await expect(issue).toBeDisabled();
     await plan.getByRole("button", { name: P.addRow }).click();
     await expect(rows).toHaveCount(3);
     await plan.getByRole("button", { name: P.removeRow.replace("{number}", "3") }).click();
     await plan.locator("#plan-EGP-count").fill("3");
     await plan.locator("#plan-EGP-first").fill(cairo(1));
     await plan.getByRole("button", { name: P.split }).click();
     await expect(rows).toHaveCount(3);
     await issue.click();
     const schedule = page.getByTestId("schedule-row");
     await expect(schedule).toHaveCount(3);
     await expect(page.getByRole("form", { name: P.plan.replace("{currency}", "EGP") })).toHaveCount(0);
     expect(sql(`select count(*) || '|' || sum(total_amount)::numeric(12,2) || '|' || min(due_date) from public.invoices where booking_id = '${made.booking}' and status_code = 'issued'`)).toBe(
       `3|3000.00|${cairo(1)}`,
     );

     made.invoice = sql(`select id from public.invoices where booking_id = '${made.booking}' order by due_date limit 1`);
     const payment = await ok(db.rpc("record_payment", { p_invoice_id: made.invoice, p_amount: 1000, p_payment_method_code: "cash", p_paid_at: new Date().toISOString() }));
     made.receipt = await ok(db.rpc("issue_receipt", { p_payment_id: payment }));
     await page.goto(`/en/app/receipts/${made.receipt}`);
     await expect(page.getByTestId("receipt-amount")).toHaveText(amount("1,000"));
     await expect(page.getByTestId("letterhead")).toBeHidden();
     await page.emulateMedia({ media: "print" });
     await expect(page.getByTestId("letterhead")).toBeVisible();
     // A printed document names itself in both languages, whichever one the staff member works in.
     await expect(page.getByTestId("letterhead")).toContainText(en.Letterhead.kind.receipt);
     await expect(page.getByTestId("letterhead")).toContainText(ar.Letterhead.kind.receipt);
     await expect(page.getByTestId("total-in-words")).toContainText(/one thousand/i);
     await page.emulateMedia({ media: "screen" });

     await page.goto(`/en/app/customers/${made.customer}`);
     await page.getByTestId("whatsapp").click();
     const links = page.getByRole("menuitem");
     await expect(links.first()).toBeVisible();
     for (const link of await links.all()) {
       expect(await link.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/201001234567\?text=.+/);
       expect(await link.getAttribute("target")).toBe("_blank");
     }
   });

   test("sales, margins, cash and lead sources read the sale and each gives its file", async ({ page }) => {
     test.setTimeout(120_000);
     await enter(page);
     const month = `from=${cairo().slice(0, 8)}01&to=${cairo()}`;
     await page.goto("/en/app/team-sales");
     await expect(page.getByRole("row").filter({ hasText: WRITERS.seller.name }).first()).toBeVisible();
     expect(await csv(page, "/en/app/team-sales/export")).toContain(WRITERS.seller.name);
     // A period that ends before it starts is refused, and says so.
     await page.goto(`/en/app/team-sales?from=${cairo()}&to=${cairo(-5)}`);
     await expect(page.getByTestId("period-refused")).toBeVisible();
     const period = page.getByRole("form", { name: en.MySales.custom });
     await period.locator("#from").fill(cairo(-3));
     await period.locator("#to").fill(cairo());
     await period.getByRole("button", { name: en.MySales.show }).click();
     await expect(page).toHaveURL(new RegExp(`from=${cairo(-3)}`));
     await expect(page.getByTestId("period-refused")).toHaveCount(0);

     await page.goto("/en/app/margins");
     const groups = page.getByTestId("margin-row");
     await expect(rowOf(groups, made.reference)).toContainText(amount("3,000"));
     await page.getByRole("link", { name: en.Margins.group.supplier, exact: true }).click();
     await expect(rowOf(groups, made.supplierName)).toContainText(amount("1,500"));
     await page.getByRole("link", { name: en.Margins.group.seller, exact: true }).click();
     await expect(rowOf(groups, WRITERS.seller.name).first()).toBeVisible();
     await page.getByRole("link", { name: en.Margins.group.month, exact: true }).click();
     await expect(groups.first()).toBeVisible();
     expect(await csv(page, `/en/app/margins/export?by=supplier&${month}`)).toContain(made.supplierName);

     await page.goto("/en/app/cash");
     await expect(rowOf(page.getByTestId("cash-row"), "EGP").first()).toBeVisible();
     const today = await page.getByTestId("cash-day").textContent();
     await page.getByRole("link", { name: en.Cash.prev, exact: true }).click();
     await expect(page.getByTestId("cash-day")).not.toHaveText(today!);
     const choose = page.getByRole("form", { name: en.Cash.choose });
     await choose.locator("#date").fill(cairo());
     await choose.getByRole("button", { name: en.Cash.show }).click();
     await expect(page.getByTestId("cash-day")).toHaveText(today!);
     await page.goto("/en/app/cash?date=2026-02-31");
     await expect(page.getByTestId("day-refused")).toBeVisible();
     expect(await csv(page, `/en/app/cash/export?date=${cairo()}`)).toContain("EGP");

     await page.goto("/en/app/conversion");
     await expect(page.getByTestId("conversion-leads")).toBeVisible();
     await csv(page, "/en/app/conversion/export");
     await csv(page, "/en/app/my-sales/export");

     // Every list, each with the key it needs, and the record made above in the lists that hold it.
     for (const list of ["customers", "leads", "bookings", "quotations", "invoices", "refunds", "supplier-payments"]) {
       const text = await csv(page, `/en/app/export/${list}`);
       if (list === "customers" || list === "invoices") expect(text, list).toContain(made.customerName);
       if (list === "bookings") expect(text, list).toContain(made.reference);
     }
     expect((await page.request.get("/en/app/export/salaries")).status()).toBe(404);
     await page.goto(`/en/app/statements/customer/${made.customer}?currency=EGP`);
     await expect(page.getByTestId("statement-line").first()).toBeVisible();
     await csv(page, `/en/app/statements/customer/${made.customer}/export?currency=EGP`);

     // Unpaid past its day is overdue, on the list and in its filter, though no job ever writes that status.
     sql(`update public.invoices set invoice_date = '${cairo(-9)}', due_date = '${cairo(-2)}' where id = (select id from public.invoices where booking_id = '${made.booking}' and status_code = 'issued' order by due_date limit 1)`);
     await page.goto("/en/app/invoices?status=overdue");
     await expect(page.getByRole("main")).toContainText(made.customerName);
   });

   test("a manager sets an employee's target, the employee sees only their own, and it can be removed", async ({ page, browser }) => {
     await enter(page);
     const T = en.Targets;
     // Each project works in a month of its own: both share the company and its employees.
     const year = Number(cairo().slice(0, 4)) + 1;
     const month = project() === "desktop" ? `${year}-03` : `${year}-04`;
     await page.goto(`/en/app/targets?month=${month}`);
     const form = page.getByRole("form", { name: T.set });
     await form.locator("#userId").selectOption(userId("seller"));
     await form.locator("#amount").fill("50000");
     await form.getByRole("button", { name: T.save }).click();
     const row = rowOf(page.getByTestId("target-row"), WRITERS.seller.name);
     await expect(row.getByTestId("target-target")).toHaveText(amount("50,000"));
     await form.locator("#userId").selectOption(userId("seller"));
     await form.locator("#amount").fill("60000");
     await form.getByRole("button", { name: T.save }).click();
     await expect(row.getByTestId("target-target")).toHaveText(amount("60,000"));
     await expect(row).toHaveCount(1);
     await withStaff(browser, "seller", async (_db, seller) => {
       await seller.goto(`/en/app/targets?month=${month}`);
       await expect(seller.getByTestId("target-row")).toHaveCount(1);
       await expect(seller.getByRole("form", { name: T.set })).toHaveCount(0);
       await expect(seller.getByRole("button", { name: T.removeOf.replace("{name}", WRITERS.seller.name) })).toHaveCount(0);
     });
     await row.getByRole("button", { name: T.removeOf.replace("{name}", WRITERS.seller.name) }).click();
     await expect(row).toHaveCount(0);
   });

   test("a customer group finds who fits, refuses a taken name, gives its file and leaves the list", async ({ page }) => {
     await enter(page);
     const S = en.Segments;
     const name = unique("Paying guests");
     const create = async () => {
       await page.goto("/en/app/segments");
       const form = page.getByRole("form", { name: S.new });
       if (!(await form.isVisible())) await unfold(page, S.new);
       await form.locator("#segmentName").fill(name);
       await form.locator("#minSpend").fill("1000");
       await form.getByRole("button", { name: S.create }).click();
     };
     await create();
     await expect(page).toHaveURL(/\/en\/app\/segments\/[0-9a-f-]{36}$/);
     const path = new URL(page.url()).pathname;
     await expect(rowOf(page.getByTestId("segment-customer"), made.customerName)).toHaveCount(1);
     expect(await csv(page, `${path}/export`)).toContain(made.customerName);
     await create();
     await expect(page.getByText(S.nameTaken)).toBeVisible();
     await page.goto(path);
     const edit = page.getByRole("form", { name: S.edit });
     if (!(await edit.isVisible())) await unfold(page, S.edit);
     await edit.locator("#minSpend").fill("999999999");
     await edit.getByRole("button", { name: S.save, exact: true }).click();
     await expect(page.getByTestId("segment-customer")).toHaveCount(0);
     await (await unfold(page, S.archive)).getByRole("button", { name: S.archive }).click();
     await expect(page).toHaveURL(/\/en\/app\/segments$/);
     await expect(rowOf(page.getByTestId("segment-row"), name)).toHaveCount(0);
   });

   test("the company's settings, reminders and price caps are kept, and a cap binds the quotation", async ({ page }) => {
     test.setTimeout(120_000);
     const db = await enter(page);
     const S = en.Settings;
     // The logo is one of the company's own pictures, uploaded as any document is.
     const picture = unique("Company logo");
     await page.goto("/en/app/documents");
     await page.getByRole("link", { name: en.Documents.new }).click();
     const upload = page.getByRole("form", { name: en.Documents.new });
     await upload.locator("#targetId").selectOption((await upload.locator("#targetId option:not([disabled])").first().getAttribute("value"))!);
     await upload.locator("#file").setInputFiles({
       name: "logo.png",
       mimeType: "image/png",
       buffer: await (await page.request.get("/icons/icon-192.png")).body(),
     });
     await upload.locator("#documentType").selectOption("other");
     await upload.locator("#title").fill(picture);
     await upload.getByRole("button", { name: en.Documents.upload }).click();
     await expect.poll(() => sql(`select count(*) from public.documents where title = '${picture}'`)).toBe("1");
     await page.goto("/en/app/settings");
     // Both projects write the same company, so they write the same licence.
     const company = page.getByRole("form", { name: S.companySettings });
     await company.locator("#logo").selectOption({ label: picture });
     await company.locator("#licenceNumber").fill("TA-2041");
     await company.getByRole("button", { name: S.save }).click();
     await expect(page.getByTestId("settings-saved")).toBeVisible();
     await expect(company.locator("#licenceNumber")).toHaveValue("TA-2041");
     const reminders = page.getByRole("form", { name: S.reminders });
     const kind = reminders.getByLabel(S.reminder.ticketing_deadline);
     await kind.uncheck();
     await reminders.getByRole("button").click();
     // The company's own save has already shown the same notice, so the address says which one this is.
     await expect(page).toHaveURL(/saved=reminders$/);
     await expect(page.getByTestId("settings-saved")).toBeVisible();
     await page.goto("/en/app/settings");
     await expect(kind).not.toBeChecked();

     // A cap per project's own category, so neither project's quotation meets the other's cap.
     const category = project() === "desktop" ? "premium" : "economy";
     const season = unique("Season");
     // A run that stopped half way leaves its cap in force; this project's own category starts without one.
     sql(`update public.pilgrimage_price_caps set is_active = false where program_category_code = '${category}' and season_label like 'Season ${project()} %'`);
     const cap = page.getByRole("form", { name: S.capAdd });
     await cap.locator("#cap-service").selectOption("umrah");
     await cap.locator("#cap-category").selectOption(category);
     await cap.locator("#cap-season").fill(season);
     await cap.locator("#cap-amount").fill("30000");
     await cap.locator("#cap-from").fill(cairo());
     await cap.locator("#cap-to").fill(cairo(-1));
     await cap.locator("#cap-source").fill("Ministry circular 7");
     await cap.getByRole("button").click();
     await expect(writeError(page)).toBeVisible();
     // A refused form keeps every value, the chosen options too.
     await expect(cap.locator("#cap-service")).toHaveValue("umrah");
     await expect(cap.locator("#cap-category")).toHaveValue(category);
     await cap.locator("#cap-to").fill(cairo(60));
     await cap.getByRole("button").click();
     const caps = page.getByTestId("price-caps").getByRole("listitem").filter({ hasText: season });
     await expect(caps).toHaveCount(1);

     const quotation = await ok(db.rpc("create_quotation", { p_customer_id: made.customer, p_currency_code: "EGP", p_valid_until: `${cairo(5)}T21:59:59Z` }));
     await page.goto(`/en/app/quotations/${quotation}`);
     const line = page.getByRole("form", { name: en.Quotations.addItem });
     await expect(line.locator("#category")).toHaveCount(0);
     await line.locator("#serviceType").selectOption("umrah");
     await line.locator("#category").selectOption(category);
     await line.locator("#quantity").fill("1");
     await line.locator("#unitPrice").fill("30001");
     await expect(page.getByTestId("cap-hint")).toContainText(amount("30,000"));
     const add = line.getByRole("button", { name: en.Quotations.addItem, exact: true });
     await add.click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.priceCap);
     await expect(page.getByTestId("quotation-item")).toHaveCount(0);
     await line.locator("#unitPrice").fill("30000");
     await add.click();
     await expect(page.getByTestId("quotation-item")).toHaveCount(1);
     await page.emulateMedia({ media: "print" });
     await expect(page.getByTestId("letterhead")).toContainText("TA-2041");
     await expect(page.getByTestId("letterhead").locator("img")).toBeVisible();
     await expect(page.getByTestId("total-in-words")).toContainText(/thirty thousand/i);
     await page.emulateMedia({ media: "screen" });

     // A sent quotation is extended, with its prices as they were.
     await page.getByRole("form", { name: en.Quotations.moves }).getByRole("button", { name: en.Quotations.move.sent }).click();
     const renew = page.getByRole("form", { name: en.Quotations.renew });
     await renew.locator("#validUntil").fill(cairo(30));
     await renew.getByRole("button").click();
     await expect.poll(() => sql(`select (valid_until at time zone 'Africa/Cairo')::date from public.quotations where id = '${quotation}'`)).toBe(cairo(30));

     await page.goto("/en/app/settings");
     await caps.getByRole("button").click();
     await expect(caps).toHaveCount(0);
   });

   test("a cancelled service records both refunds and what the company keeps", async ({ page }) => {
     await enter(page);
     const S = en.Bookings.settlement;
     await page.goto(`/en/app/bookings/${made.booking}`);
     const id = (name: string) => `[id="${made.item}-settle-${name}"]`;
     // The form's own fold is the innermost one; the service's card may fold around it.
     await page.locator("details").filter({ has: page.locator(id("customer")) }).last().locator("summary").click();
     const form = page.getByRole("form", { name: S.cancel }).filter({ has: page.locator(id("customer")) });
     await form.locator(id("customer")).fill("2000");
     await form.locator(id("supplier")).fill("600");
     await expect(form.getByTestId("agency-keeps")).toHaveText(new RegExp(amount("100").source));
     await form.locator(id("reason-code")).selectOption("customer_cancelled");
     await form.getByRole("button", { name: S.cancel }).click();
     const row = page.getByTestId("settlement-row");
     await expect(row).toHaveCount(1);
     await expect(row).toContainText(amount("2,000"));
     expect(sql(`select string_agg(payment_direction_code || ':' || amount::numeric(12,2) || ':' || refund_status_code, ',' order by amount desc) from public.refunds where booking_item_id = '${made.item}'`)).toMatch(
       /^\w+:2000\.00:requested,\w+:600\.00:requested$/,
     );
   });

   test("a seller holds none of the company's figures, files or settings", async ({ page }) => {
     await as(page, "seller");
     for (const [path, text] of [
       ["team-sales", en.TeamSales.noKey],
       ["cash", en.Cash.noKey],
       ["margins", en.Margins.noKey],
       ["conversion", en.Conversion.noKey],
       ["segments", en.Segments.noKey],
     ]) {
       await page.goto(`/en/app/${path}`);
       await expect(page.getByRole("main").getByText(text), path).toBeVisible();
       if (path !== "segments") expect((await page.request.get(`/en/app/${path}/export`)).status(), path).toBe(403);
     }
     // What they may read they may also take with them, and no more: every invoice in the file is one their own sign-in can read.
     await csv(page, "/en/app/export/leads");
     const taken = (await csv(page, "/en/app/export/invoices")).trimEnd().split(/\r?\n/).slice(1).map((line) => line.split(",")[0].replaceAll('"', ""));
     const readable = await api(page.request, await tokenOf(page.context())).get("invoices?select=invoice_number");
     expect(readable.status()).toBe(200);
     const theirs = ((await readable.json()) as { invoice_number: string | null }[]).map((row) => row.invoice_number ?? "");
     expect(taken.length).toBeGreaterThan(0);
     expect(theirs).toEqual(expect.arrayContaining(taken));
     await page.goto("/en/app/settings");
     await expect(page.getByRole("form", { name: en.Settings.reminders })).toBeVisible();
     await expect(page.getByRole("form", { name: en.Settings.companySettings })).toHaveCount(0);
     await expect(page.getByRole("form", { name: en.Settings.capAdd })).toHaveCount(0);
     await page.goto(`/en/app/bookings/${made.booking}`);
     await expect(page.getByRole("heading", { level: 1, name: made.reference })).toBeVisible();
     await expect(page.locator(`form[aria-label="${en.Bookings.settlement.cancel}"], form[aria-label^="Create an instalment plan"]`)).toHaveCount(0);
   });

   test("every page of the company's head reads in both languages, on this width, without a barrier", async ({ page }) => {
     test.setTimeout(300_000);
     await enter(page);
     for (const locale of ["ar", "en"]) {
       for (const path of ["", "/agenda", "/team-sales", "/margins", "/cash", "/conversion", "/targets", "/segments", "/settings", "/invoices", `/bookings/${made.booking}`, `/receipts/${made.receipt}`]) {
         await page.goto(`/${locale}/app${path}`);
         await expect(page.locator("html"), path).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
         await expect(page.locator("main h1").first(), path).toBeVisible();
         await expectAccessible(page);
         expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${locale}${path}`).toBeLessThanOrEqual(0);
         await page.screenshot({ path: test.info().outputPath(`${locale}${path.split("/")[1] ? `-${path.split("/")[1]}` : "-home"}.png`), fullPage: true });
       }
     }
   });
   ```

   The resulting file's Git blob is 174864c35f8a559d1e84ad88385b9ae17243b00a.

49. Check whether `apps/web/src/app/[locale]/app/agenda/page.tsx` contains `export default function AgendaPage({ params, searchParams }: PageProps<"/[locale]/app/agenda">) {`; if so record Already Applied when its Git blob is fc8a29fa54524ffd798132cc9ee592c5f6257437, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the agenda screen), and change nothing else:

   ```text
   import { CalendarClock } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { AgendaDays } from "@/components/crm/agenda-list";
   import { Busy } from "@/components/crm/busy";
   import { FilterLinks } from "@/components/crm/filter-links";
   import { StepNav } from "@/components/crm/step-nav";
   import { VisaBoard } from "@/components/crm/visa-board";
   import { getBranchView } from "@/lib/branch-view";
   import { getAgenda, getVisaBoard } from "@/lib/crm";
   import { AGENDA_SPANS, AGENDA_VIEWS, agendaPeriod, agendaView, compactQuery, inAgendaView, zonedDay } from "@/lib/crm-params";
   import { requireStaff } from "@/lib/dal";

   const PATH = "/app/agenda";

   type Query = Record<string, string | string[] | undefined>;

   export default function AgendaPage({ params, searchParams }: PageProps<"/[locale]/app/agenda">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="calendar">
         <Suspense fallback={<Busy />}>
           <Agenda locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Agenda({ locale, searchParams }: { locale: string; searchParams: Promise<Query> }) {
     await requireStaff(locale);
     const [t, format, query, branch] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getFormatter({ locale }), searchParams, getBranchView()]);
     const period = agendaPeriod(query);
     const view = agendaView(query.view);
     const keep = compactQuery({ days: period.days === AGENDA_SPANS[0] ? undefined : String(period.days), view: view === "all" ? undefined : view });
     const day = period.day === zonedDay(new Date().toISOString()) ? undefined : period.day;
     const step = (date: string, label: string) => ({ href: { pathname: PATH, query: { ...keep, day: date } }, label });
     const board = view === "visa";
     return (
       <>
         <PageHeader icon={CalendarClock} title={t("title")} description={t("intro")} />
         <FilterLinks
           look="segmented"
           label={t("views")}
           pathname={PATH}
           options={AGENDA_VIEWS.map((v) => ({ key: v, label: t(`view.${v}`), query: { ...keep, day, view: v === "all" ? undefined : v }, current: v === view }))}
         />
         {board ? (
           <VisaBoard locale={locale} rows={await getVisaBoard(branch?.id)} />
         ) : (
           <>
             <div className="flex flex-wrap items-center justify-between gap-3">
               <StepNav
                 label={t("period")}
                 prev={period.prev ? step(period.prev, t("prev")) : null}
                 next={period.next ? step(period.next, t("next")) : null}
                 home={{ href: { pathname: PATH, query: keep }, label: t("today") }}
                 print={t("print")}
               />
               <FilterLinks
                 look="chips"
                 label={t("length")}
                 pathname={PATH}
                 options={AGENDA_SPANS.map((n) => ({
                   key: String(n),
                   label: t("days", { count: n }),
                   query: { ...keep, day, days: n === AGENDA_SPANS[0] ? undefined : String(n) },
                   current: n === period.days,
                 }))}
               />
             </div>
             {period.refused ? (
               <p role="alert" data-testid="day-refused" className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
                 {t("refused")}
               </p>
             ) : null}
             {branch ? <p className="text-sm text-muted-foreground">{t("everyBranch")}</p> : null}
             <AgendaDays locale={locale} format={format} entries={(await getAgenda({ from: period.day, to: period.until })).filter((e) => inAgendaView(view, e))} />
           </>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is fc8a29fa54524ffd798132cc9ee592c5f6257437.

50. Check whether `apps/web/src/app/[locale]/app/cash/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/export">) {`; if so record Already Applied when its Git blob is 9f8d1e574e29cda8afd53d4a504255a93b9194b5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of the daily cash), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { getBranchView } from "@/lib/branch-view";
   import { getDailyCash } from "@/lib/crm";
   import { businessDay } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

   /** The day's cash for the page's day and branch as a CSV file. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/export">) {
     const { locale, keys, query } = await exportCaller(request, (await params).locale);
     const t = await getTranslations({ locale, namespace: "Cash" });
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     const { date } = businessDay(query.date);
     const branch = await getBranchView();
     const rows = await getDailyCash({ date, branch: branch?.id });
     return csvFile(
       `cash-${date}`,
       [
         t("date"),
         t("branch"),
         t("currency"),
         t("entries"),
         t("customerReceived"),
         t("supplierPaid"),
         t("customerRefunded"),
         t("supplierRefunded"),
         t("net"),
       ],
       rows.map((r) => [
         date,
         r.branch_name ?? t("noBranch"),
         r.currency_code,
         ...[r.entry_count, r.customer_received, r.supplier_paid, r.customer_refunded, r.supplier_refunded, r.net].map((n) => Number(n ?? 0)),
       ]),
     );
   }
   ```

   The resulting file's Git blob is 9f8d1e574e29cda8afd53d4a504255a93b9194b5.

51. Check whether `apps/web/src/app/[locale]/app/cash/page.tsx` contains `export default function CashPage({ params, searchParams }: PageProps<"/[locale]/app/cash">) {`; if so record Already Applied when its Git blob is 56ac6c88a01cc0d5c00a949df0de6716fb6c50fa, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the daily cash screen), and change nothing else:

   ```text
   import { Search, Wallet } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import Form from "next/form";
   import { Suspense, use } from "react";
   import { Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, money } from "@/components/crm/display";
   import { NUMBER, TotalCards } from "@/components/crm/profit";
   import { StepNav } from "@/components/crm/step-nav";
   import { Button } from "@/components/ui/button";
   import { Input } from "@/components/ui/input";
   import { Label } from "@/components/ui/label";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { getPathname } from "@/i18n/navigation";
   import { getBranchView } from "@/lib/branch-view";
   import { getDailyCash } from "@/lib/crm";
   import { businessDay } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { currencyTotals } from "@/lib/sales";

   const PATH = "/app/cash";
   const FIGURES = [
     ["customer_received", "customerReceived"],
     ["supplier_paid", "supplierPaid"],
     ["customer_refunded", "customerRefunded"],
     ["supplier_refunded", "supplierRefunded"],
     ["net", "net"],
   ] as const;

   /**
    * The money of one day per branch and currency: what customers paid, what went to suppliers, what was refunded each way
    * and what is left. A read-only summary; the page follows the branch chosen in the app shell.
    */
   export default function CashPage({ params, searchParams }: PageProps<"/[locale]/app/cash">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Cash locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Cash({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, format, keys, query, branch] = await Promise.all([
       getTranslations({ locale, namespace: "Cash" }),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
       getBranchView(),
     ]);
     const header = <PageHeader icon={Wallet} title={t("title")} description={t("intro")} />;
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           {header}
           <Empty icon={Wallet}>{t("noKey")}</Empty>
         </>
       );
     }
     const day = businessDay(query.date);
     const rows = await getDailyCash({ date: day.date, branch: branch?.id });
     const step = (date: string, label: string) => ({ href: { pathname: PATH, query: { date } }, label });
     const totals = currencyTotals(
       rows,
       FIGURES.map(([column]) => column),
     );
     return (
       <>
         {header}
         <StepNav
           label={t("days")}
           prev={day.prev ? step(day.prev, t("prev")) : null}
           next={day.next ? step(day.next, t("next")) : null}
           home={{ href: { pathname: PATH, query: {} }, label: t("today") }}
           exportFile={{ href: `/${locale}${PATH}/export?date=${day.date}`, label: t("export") }}
           print={t("print")}
         />
         <Form
           action={getPathname({ href: PATH, locale })}
           aria-label={t("choose")}
           data-print="hide"
           className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
         >
           <div className="flex flex-1 flex-col gap-1.5">
             <Label htmlFor="date">{t("date")}</Label>
             <Input key={day.date} id="date" name="date" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={day.date} />
           </div>
           <Button type="submit">
             <Search aria-hidden />
             {t("show")}
           </Button>
         </Form>
         {day.refused ? (
           <p
             role="alert"
             data-testid="day-refused"
             className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
           >
             {t("refused")}
           </p>
         ) : null}
         <h2 className="text-lg font-semibold" data-testid="cash-day">
           {format.dateTime(new Date(`${day.date}T00:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}
           {branch ? (
             <>
               {" · "}
               <bdi>{branch.name}</bdi>
             </>
           ) : null}
         </h2>
         {rows.length === 0 ? (
           <Empty icon={Wallet}>{t("empty")}</Empty>
         ) : (
           <>
             <TotalCards
               testid="cash-totals"
               cards={totals.map(({ currency, sums }) => ({
                 currency,
                 title: t("totalIn", { currency }),
                 figures: FIGURES.map(([column, key]) => [key, t(key), money(format, sums[column], currency)] as const),
               }))}
             />
             <Surface className="overflow-hidden">
               <Table region={t("tableLabel")}>
                 <TableHeader>
                   <TableRow>
                     <TableHead>{t("branch")}</TableHead>
                     <TableHead>{t("currency")}</TableHead>
                     <TableHead className={NUMBER}>{t("entries")}</TableHead>
                     {FIGURES.map(([column, key]) => (
                       <TableHead key={column} className={`${NUMBER} whitespace-normal`}>
                         {t(key)}
                       </TableHead>
                     ))}
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {rows.map((row) => (
                     <TableRow key={`${row.branch_id}-${row.currency_code}`} data-testid="cash-row">
                       <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                         {row.branch_name ? <bdi>{row.branch_name}</bdi> : t("noBranch")}
                       </TableHead>
                       <TableCell>{row.currency_code}</TableCell>
                       <TableCell className={NUMBER}>{format.number(Number(row.entry_count))}</TableCell>
                       {FIGURES.map(([column]) => (
                         <TableCell key={column} className={column === "net" ? `${NUMBER} font-semibold` : NUMBER}>
                           {money(format, Number(row[column] ?? 0), row.currency_code)}
                         </TableCell>
                       ))}
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </Surface>
           </>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is 56ac6c88a01cc0d5c00a949df0de6716fb6c50fa.

52. Check whether `apps/web/src/app/[locale]/app/conversion/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/conversion/export">) {`; if so record Already Applied when its Git blob is 3ff06f5c2181094f58df4b78d33568e50d462650, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of lead conversion), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { codeLabel } from "@/components/crm/display";
   import { getLeadConversion } from "@/lib/crm";
   import { salesPeriod } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";
   import { paidCurrencies } from "@/lib/sales";

   /** The lead conversion report for the page's period as a CSV file: each month and source apart, a column per currency paid. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/conversion/export">) {
     const { locale, keys, query } = await exportCaller(request, (await params).locale);
     const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Conversion" }), getTranslations({ locale, namespace: "Crm" })]);
     if (!keys.has("VIEW_ADVANCED_DASHBOARDS")) return noExport(t("noKey"));
     const period = salesPeriod(query);
     const rows = await getLeadConversion(period.firstDate, period.lastDate);
     const currencies = [...new Set(rows.flatMap((row) => paidCurrencies(row.paid_by_currency).map((p) => p.currency)))].sort();
     return csvFile(
       `conversion-${period.firstDate}-${period.lastDate}`,
       [t("month"), t("source"), t("leads"), t("quoted"), t("booked"), t("rate"), ...currencies.map((currency) => t("paidIn", { currency }))],
       rows.map((row) => {
         const paid = new Map(paidCurrencies(row.paid_by_currency).map((p) => [p.currency, p.amount]));
         return [
           row.month_start.slice(0, 7),
           codeLabel(crm, "leadSource", row.lead_source_code),
           ...[row.leads, row.quoted_leads, row.booked_leads, row.conversion_rate].map(Number),
           ...currencies.map((currency) => paid.get(currency) ?? 0),
         ];
       }),
     );
   }
   ```

   The resulting file's Git blob is 3ff06f5c2181094f58df4b78d33568e50d462650.

53. Check whether `apps/web/src/app/[locale]/app/conversion/page.tsx` contains `export default function ConversionPage({ params, searchParams }: PageProps<"/[locale]/app/conversion">) {`; if so record Already Applied when its Git blob is 7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the lead conversion screen), and change nothing else:

   ```text
   import { Funnel } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, money } from "@/components/crm/display";
   import { NUMBER } from "@/components/crm/profit";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { getLeadConversion } from "@/lib/crm";
   import { salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { conversionBySource } from "@/lib/sales";

   const PATH = "/app/conversion";

   /**
    * Which sources bring customers: the leads created in the period, how many were quoted and booked, and what those
    * customers paid. For whoever may view the advanced dashboards (lead_conversion_report refuses anyone else).
    */
   export default function ConversionPage({ params, searchParams }: PageProps<"/[locale]/app/conversion">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="marketing">
         <Suspense fallback={<Busy />}>
           <Conversion locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Conversion({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, crm, format, keys, query] = await Promise.all([
       getTranslations({ locale, namespace: "Conversion" }),
       getTranslations({ locale, namespace: "Crm" }),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
     ]);
     const header = <PageHeader icon={Funnel} title={t("title")} description={t("intro")} />;
     if (!keys.has("VIEW_ADVANCED_DASHBOARDS")) {
       return (
         <>
           {header}
           <Empty icon={Funnel}>{t("noKey")}</Empty>
         </>
       );
     }
     const period = salesPeriod(query);
     const { sources, total } = conversionBySource(await getLeadConversion(period.firstDate, period.lastDate));
     const percent = (rate: number) => format.number(rate, { style: "percent", maximumFractionDigits: 1 });
     return (
       <>
         {header}
         <SalesPeriod locale={locale} path={PATH} period={period} />
         {sources.length === 0 ? (
           <Empty icon={Funnel}>{t("empty")}</Empty>
         ) : (
           <>
             <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
               {(
                 [
                   ["leads", format.number(total.leads)],
                   ["quoted", format.number(total.quoted)],
                   ["booked", format.number(total.booked)],
                   ["rate", percent(total.rate)],
                 ] as const
               ).map(([key, value]) => (
                 <div key={key} className="flex flex-col gap-1 surface p-4">
                   <dt className="text-sm text-muted-foreground">{t(key)}</dt>
                   <dd className="text-2xl font-semibold tabular-nums" data-testid={`conversion-${key}`}>
                     {value}
                   </dd>
                 </div>
               ))}
             </dl>
             <div className="surface">
               <Table region={t("title")}>
                 <TableHeader>
                   <TableRow>
                     <TableHead>{t("source")}</TableHead>
                     {(["leads", "quoted", "booked", "rate", "paid"] as const).map((key) => (
                       <TableHead key={key} className={NUMBER}>
                         {t(key)}
                       </TableHead>
                     ))}
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {sources.map((row) => (
                     <TableRow key={row.source} data-testid="conversion-row" data-source={row.source}>
                       <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                         {codeLabel(crm, "leadSource", row.source)}
                       </TableHead>
                       <TableCell className={NUMBER}>{format.number(row.leads)}</TableCell>
                       <TableCell className={NUMBER}>{format.number(row.quoted)}</TableCell>
                       <TableCell className={NUMBER}>{format.number(row.booked)}</TableCell>
                       <TableCell className={NUMBER}>{percent(row.rate)}</TableCell>
                       <TableCell className={NUMBER}>
                         {row.paid.length ? row.paid.map(({ currency, amount }) => <div key={currency}>{money(format, amount, currency)}</div>) : "—"}
                       </TableCell>
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </div>
             <p className="text-xs text-muted-foreground">{t("note")}</p>
           </>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is 7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6.

54. Check whether `apps/web/src/app/[locale]/app/export/[list]/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/export/[list]">) {`; if so record Already Applied when its Git blob is 5d4069ba2577057181c5100fa15ba6a80efc2756, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of the record lists), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { getBranchView } from "@/lib/branch-view";
   import { countryName } from "@/lib/countries";
   import { listBookings, listCustomers, listInvoices, listLeads, listQuotations, listRefunds, listSupplierPayments } from "@/lib/crm";
   import { bookingStatus, invoiceStatus, priorityFilter, quotationStatus, refundStatus, searchTerm, sortOf, statusView } from "@/lib/crm-params";
   import { cairoTime, csvFile, exportCaller, noExport } from "@/lib/csv-export";

   type Cell = string | number | null | undefined;
   type Asked = { query: Record<string, string | undefined>; q: string; branch: string | undefined; locale: string; label: (group: string, code: string | null) => string | null };
   /** A list's rows for the file, and its columns: a heading key and what the row holds under it. */
   type Sheet = { heads: string[]; rows: Cell[][] };

   const sheet = <T,>(rows: T[], columns: Record<string, (row: T) => Cell>): Sheet => ({
     heads: Object.keys(columns),
     rows: rows.map((row) => Object.values(columns).map((cell) => cell(row))),
   });
   const amount = (value: number | null) => (value === null ? null : Number(value));

   /** Each list the app shows, read by the list page's own reader with the page's own filters, search and order. */
   const LISTS: Record<string, (asked: Asked) => Promise<Sheet>> = {
     customers: async ({ query, q, branch, label }) =>
       sheet((await listCustomers({ q, page: "all", sort: sortOf("customers", query.sort), branch })).rows, {
         name: (r) => r.full_name,
         phone: (r) => r.primary_phone,
         email: (r) => r.primary_email,
         type: (r) => label("customerType", r.customer_type_code),
         lastInteraction: (r) => cairoTime(r.last_interaction_at),
       }),
     leads: async ({ query, q, branch, label }) =>
       sheet(
         (await listLeads({ status: statusView(query.status), priority: priorityFilter(query.priority), page: "all", q, sort: sortOf("leads", query.sort), branch })).rows,
         {
           title: (r) => r.title,
           customer: (r) => r.customer?.full_name ?? r.customer_name_snapshot,
           status: (r) => label("leadStatus", r.lead_status_code),
           priority: (r) => label("priorityCode", r.priority_code),
           service: (r) => label("serviceType", r.requested_service_type_code),
           expectedValue: (r) => amount(r.expected_value),
           followUp: (r) => cairoTime(r.next_follow_up_at),
           lastContact: (r) => cairoTime(r.last_contact_at),
           department: (r) => r.department?.name,
           owner: (r) => r.assignee?.full_name,
           created: (r) => cairoTime(r.created_at),
         },
       ),
     bookings: async ({ query, q, branch, locale, label }) =>
       sheet((await listBookings({ status: bookingStatus(query.status), page: "all", q, sort: sortOf("bookings", query.sort), branch })).rows, {
         booking: (r) => r.booking_reference,
         title: (r) => r.title,
         customer: (r) => r.customer?.full_name,
         status: (r) => label("bookingStatus", r.booking_status_code),
         travelStart: (r) => r.travel_start_date,
         travelEnd: (r) => r.travel_end_date,
         city: (r) => r.destination_city,
         country: (r) => (r.destination_country_code ? countryName(locale, r.destination_country_code) : null),
         owner: (r) => r.owner?.full_name,
         created: (r) => cairoTime(r.created_at),
       }),
     quotations: async ({ query, q, branch, label }) =>
       sheet((await listQuotations({ status: quotationStatus(query.status), page: "all", q, sort: sortOf("quotations", query.sort), branch })).rows, {
         quotation: (r) => r.quotation_number,
         customer: (r) => r.customer?.full_name,
         status: (r) => label("quotationStatus", r.quotation_status_code),
         amount: (r) => amount(r.total_amount),
         currency: (r) => r.currency_code,
         validUntil: (r) => cairoTime(r.valid_until),
         owner: (r) => r.owner?.full_name,
         created: (r) => cairoTime(r.created_at),
       }),
     invoices: async ({ query, q, label }) =>
       sheet((await listInvoices({ status: invoiceStatus(query.status), page: "all", q, sort: sortOf("invoices", query.sort) })).rows, {
         invoice: (r) => r.invoice_number,
         customer: (r) => r.customer?.full_name,
         status: (r) => label("invoiceStatus", r.status_code),
         invoiceDate: (r) => r.invoice_date,
         due: (r) => r.due_date,
         amount: (r) => amount(r.total_amount),
         currency: (r) => r.currency_code,
         created: (r) => cairoTime(r.created_at),
       }),
     refunds: async ({ query, q, label }) =>
       sheet((await listRefunds({ status: refundStatus(query.status), page: "all", q, sort: sortOf("refunds", query.sort) })).rows, {
         customer: (r) => r.customer?.full_name,
         status: (r) => label("refundStatus", r.refund_status_code),
         reason: (r) => label("refundReason", r.refund_reason_code),
         amount: (r) => amount(r.amount),
         currency: (r) => r.currency_code,
         requested: (r) => cairoTime(r.requested_at ?? r.created_at),
       }),
     "supplier-payments": async ({ query, q, label }) =>
       sheet((await listSupplierPayments({ page: "all", q, sort: sortOf("supplier_payments", query.sort) })).rows, {
         supplier: (r) => r.supplier?.name,
         amount: (r) => amount(r.amount),
         currency: (r) => r.currency_code,
         method: (r) => label("paymentMethod", r.payment_method_code),
         reference: (r) => r.reference_number,
         paidAt: (r) => cairoTime(r.paid_at),
         recordedBy: (r) => r.author?.full_name,
       }),
   };

   /** A list with the page's filters, search, order and branch as a CSV file: every row the caller may see, however many pages it takes. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/export/[list]">) {
     const { locale: raw, list } = await params;
     const { locale, query } = await exportCaller(request, raw);
     const [t, crm, branch] = await Promise.all([getTranslations({ locale, namespace: "Export" }), getTranslations({ locale, namespace: "Crm" }), getBranchView()]);
     const read = Object.hasOwn(LISTS, list) ? LISTS[list] : undefined;
     if (!read) return noExport(t("noList"), 404);
     const label = (group: string, code: string | null) => (code && crm.has(`${group}.${code}`) ? crm(`${group}.${code}`) : code);
     const { heads, rows } = await read({ query, q: searchTerm(query.q), branch: branch?.id, locale, label });
     return csvFile(list, heads.map((head) => t(`column.${head}`)), rows);
   }
   ```

   The resulting file's Git blob is 5d4069ba2577057181c5100fa15ba6a80efc2756.

55. Check whether `apps/web/src/app/[locale]/app/margins/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/margins/export">) {`; if so record Already Applied when its Git blob is 9904c33cb28a8e5ae8da3863a330c8f3c51230d8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of the margins), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { getBranchView } from "@/lib/branch-view";
   import { listMargins } from "@/lib/crm";
   import { marginGroup, salesPeriod } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

   /** The margin report for the page's grouping, period and branch as a CSV file: every group, however many the page lists. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/margins/export">) {
     const { locale, keys, query } = await exportCaller(request, (await params).locale);
     const [t, team, branch] = await Promise.all([
       getTranslations({ locale, namespace: "Margins" }),
       getTranslations({ locale, namespace: "TeamSales" }),
       getBranchView(),
     ]);
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     const by = marginGroup(query.by);
     const period = salesPeriod(query);
     const { rows, currency } = await listMargins({ by, from: period.from, to: period.to, branch: branch?.id });
     return csvFile(
       `margins-${by}-${period.firstDate}-${period.lastDate}`,
       [
         t(`group.${by}`),
         team("currency"),
         team("items"),
         team("sales"),
         team("cost"),
         team("grossProfit"),
         team("commission"),
         team("companyProfit"),
       ],
       rows.map((r) => [
         r.group_label ?? r.group_key ?? t(`none.${by}`),
         r.currency_code ?? currency,
         ...[r.item_count, r.selling_total, r.cost_total, r.gross_profit, r.commission_total, r.company_profit].map((n) => Number(n ?? 0)),
       ]),
     );
   }
   ```

   The resulting file's Git blob is 9904c33cb28a8e5ae8da3863a330c8f3c51230d8.

56. Check whether `apps/web/src/app/[locale]/app/margins/page.tsx` contains `export default function MarginsPage({ params, searchParams }: PageProps<"/[locale]/app/margins">) {`; if so record Already Applied when its Git blob is 35d8f46a6a81226397b1ea70e6c37ddfa2fdb21e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the margins screen), and change nothing else:

   ```text
   import { TrendingUp } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { FilterLinks } from "@/components/crm/filter-links";
   import { ProfitReport } from "@/components/crm/profit";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Link } from "@/i18n/navigation";
   import { getBranchView } from "@/lib/branch-view";
   import { listMargins } from "@/lib/crm";
   import { MARGIN_GROUPS, marginGroup, salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   const PATH = "/app/margins";
   /** The most groups the table lists; the totals and the export always hold every one. */
   const SHOWN = 200;
   const RECORD = { booking: "/app/bookings", supplier: "/app/suppliers", seller: null, month: null } as const;

   /**
    * What the company earned on what it sold, by booking, supplier, seller or month, for a month or a chosen period: sales,
    * cost, commission and company profit, never mixing currencies. margin_report authorises it and does the sums.
    */
   export default function MarginsPage({ params, searchParams }: PageProps<"/[locale]/app/margins">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Margins locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Margins({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, format, keys, query, branch] = await Promise.all([
       getTranslations({ locale, namespace: "Margins" }),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
       getBranchView(),
     ]);
     const header = <PageHeader icon={TrendingUp} title={t("title")} description={t("intro")} />;
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           {header}
           <Empty icon={TrendingUp}>{t("noKey")}</Empty>
         </>
       );
     }
     const by = marginGroup(query.by);
     const record = RECORD[by];
     const period = salesPeriod(query);
     const { rows, currency } = await listMargins({ by, from: period.from, to: period.to, branch: branch?.id });
     const name = (key: string | null, label: string | null) => {
       if (!key) return t(`none.${by}`);
       if (by === "month") return format.dateTime(new Date(`${key}-01T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });
       const text = <bdi>{label ?? key}</bdi>;
       if (!record) return text;
       return (
         <Link href={`${record}/${key}`} className="underline underline-offset-4">
           {text}
         </Link>
       );
     };
     const profit = rows.map((row) => ({ ...row, key: `${row.group_key}-${row.currency_code}`, name: name(row.group_key, row.group_label) }));
     const span: Record<string, string> = period.month ? { month: period.month } : { from: period.firstDate, to: period.lastDate };
     return (
       <>
         {header}
         <FilterLinks
           look="segmented"
           label={t("by")}
           pathname={PATH}
           options={MARGIN_GROUPS.map((group) => ({ key: group, label: t(`group.${group}`), query: { by: group, ...span }, current: group === by }))}
         />
         <SalesPeriod locale={locale} path={PATH} period={period} place={branch?.name} keep={{ by }} />
         {rows.length === 0 ? (
           <Empty icon={TrendingUp}>{t("empty")}</Empty>
         ) : (
           <ProfitReport
             locale={locale}
             rows={profit}
             shown={profit.slice(0, SHOWN)}
             currency={currency}
             group={t(`group.${by}`)}
             label={t("tableLabel")}
             note={rows.length > SHOWN ? t("shown", { shown: SHOWN, count: rows.length }) : t("count", { count: rows.length })}
             testid={{ totals: "margin-totals", row: "margin-row" }}
             linked={record !== null}
           />
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is 35d8f46a6a81226397b1ea70e6c37ddfa2fdb21e.

57. Check whether `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx` contains `export default function ReceiptPage({ params }: PageProps<"/[locale]/app/receipts/[id]">) {`; if so record Already Applied when its Git blob is b11ceff7855cbd080b3d0b8b3f1724b518d78c3f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the receipts screen of one record), and change nothing else:

   ```text
   import { ReceiptText } from "lucide-react";
   import { notFound } from "next/navigation";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader } from "@/components/app/page";
   import { PrintButton } from "@/components/app/print-button";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Facts, Ltr, money, Section, When } from "@/components/crm/display";
   import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
   import { Link } from "@/i18n/navigation";
   import { getReceipt } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";

   /** One receipt as it is handed to the customer: who paid, how much, how, and the invoice it settles. */
   export default function ReceiptPage({ params }: PageProps<"/[locale]/app/receipts/[id]">) {
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy className="h-64 surface" />}>
           <Receipt params={params} />
         </Suspense>
       </Page>
     );
   }

   async function Receipt({ params }: { params: Promise<{ locale: string; id: string }> }) {
     const { locale, id } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [data, t, invoices, crm, format] = await Promise.all([
       getReceipt(id),
       getTranslations({ locale, namespace: "Receipts" }),
       getTranslations({ locale, namespace: "Invoices" }),
       getTranslations({ locale, namespace: "Crm" }),
       getFormatter({ locale }),
     ]);
     if (!data) notFound();
     const { receipt, payment, invoices: settled, branchId } = data;
     return (
       <>
         <Letterhead kind="receipt" branchId={branchId} />
         <PageHeader icon={ReceiptText} title={receipt.receipt_number} actions={<PrintButton label={invoices("print")} />}>
           {settled[0] ? <BackLink href={`/app/invoices/${settled[0].id}`}>{settled[0].invoice_number}</BackLink> : <BackLink href="/app/invoices">{invoices("title")}</BackLink>}
         </PageHeader>
         <Section id="details" title={invoices("details")}>
           <Facts
             items={[
               [t("from"), payment.customer?.full_name ?? "—"],
               [
                 t("amount"),
                 <span key="amount" className="font-semibold tabular-nums" data-testid="receipt-amount">
                   {money(format, payment.amount, payment.currency_code)}
                 </span>,
               ],
               [t("method"), codeLabel(crm, "paymentMethod", payment.payment_method_code)],
               ...(payment.reference_number ? [[t("reference"), <Ltr key="reference">{payment.reference_number}</Ltr>] as [string, React.ReactNode]] : []),
               [t("paidAt"), <When key="paid" value={payment.paid_at} format={format} />],
               [t("issuedAt"), <When key="issued" value={receipt.issued_at} format={format} />],
               ...(settled.length
                 ? [
                     [
                       t("invoices"),
                       <span key="invoices" className="flex flex-wrap gap-x-3">
                         {settled.map((invoice) => (
                           <Link key={invoice.id} href={`/app/invoices/${invoice.id}`} className="underline-offset-4 hover:text-mod hover:underline">
                             <Ltr>{invoice.invoice_number}</Ltr>
                           </Link>
                         ))}
                       </span>,
                     ] as [string, React.ReactNode],
                   ]
                 : []),
             ]}
           />
         </Section>
         <TotalInWords amount={payment.amount} currency={payment.currency_code} />
       </>
     );
   }
   ```

   The resulting file's Git blob is b11ceff7855cbd080b3d0b8b3f1724b518d78c3f.

58. Check whether `apps/web/src/app/[locale]/app/segments/[id]/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/segments/[id]/export">) {`; if so record Already Applied when its Git blob is 973cb79be35fabb4755696d5b7b5e079c2a3c481, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of one customer group), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { getSegment, listSegmentCustomers } from "@/lib/crm";
   import { isUuid } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

   /** Every customer in the segment as a CSV file, with who agreed to marketing. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/segments/[id]/export">) {
     const { locale: raw, id } = await params;
     const { locale, keys } = await exportCaller(request, raw);
     const t = await getTranslations({ locale, namespace: "Segments" });
     if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) return noExport(t("noKey"));
     const segment = isUuid(id) ? await getSegment(id) : null;
     if (!segment || segment.is_archived) return noExport(t("gone"), 404);
     if (segment.min_spend !== null && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noSpendKey"));
     const customers = await listSegmentCustomers(id);
     const spend = segment.min_spend !== null;
     return csvFile(
       `segment-${id.slice(0, 8)}`,
       [t("customer"), t("phone"), t("email"), t("optIn"), t("lastTripOn"), ...(spend ? [t("spend"), t("currency")] : [])],
       customers.map((c) => [
         c.full_name,
         c.primary_phone ?? "",
         c.primary_email ?? "",
         c.marketing_opt_in ? t("yes") : t("no"),
         c.last_trip_on ?? "",
         ...(spend ? [Number(c.spend ?? 0), c.spend_currency_code ?? ""] : []),
       ]),
     );
   }
   ```

   The resulting file's Git blob is 973cb79be35fabb4755696d5b7b5e079c2a3c481.

59. Check whether `apps/web/src/app/[locale]/app/segments/[id]/page.tsx` contains `export default function SegmentPage({ params }: PageProps<"/[locale]/app/segments/[id]">) {`; if so record Already Applied when its Git blob is ca0fa5cab4127dc73dc47d0698e212e13532c1c1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer groups screen of one record), and change nothing else:

   ```text
   import { Download, UsersRound } from "lucide-react";
   import { notFound } from "next/navigation";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { Disclosure } from "@/components/app/disclosure";
   import { BackLink, Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, Facts, Ltr, money } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   import { NUMBER } from "@/components/crm/profit";
   import { SegmentArchive, SegmentForm } from "@/components/crm/segment-forms";
   import { segmentCriteria } from "@/components/crm/segment-criteria";
   import { WhatsApp } from "@/components/crm/whatsapp";
   import { buttonVariants } from "@/components/ui/button";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { getPathname, Link } from "@/i18n/navigation";
   import { getSegment, getSegmentOptions, listSegmentCustomers } from "@/lib/crm";
   import { isUuid } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   /** Rows the page shows; the CSV file holds every customer. */
   const SHOWN = 100;

   /** One segment: its rules, how many customers are in it now, the customers, and its CSV file. */
   export default function SegmentPage({ params }: PageProps<"/[locale]/app/segments/[id]">) {
     return (
       <Page accent="marketing">
         <Suspense fallback={<Busy />}>
           <Segment params={params} />
         </Suspense>
       </Page>
     );
   }

   async function Segment({ params }: { params: Promise<{ locale: string; id: string }> }) {
     const { locale, id } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [t, format, keys] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getFormatter({ locale }), getPermissionKeys()]);
     const back = <BackLink href="/app/segments">{t("title")}</BackLink>;
     if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) {
       return (
         <>
           <PageHeader icon={UsersRound} title={t("title")} description={t("intro")} />
           <Empty icon={UsersRound}>{t("noKey")}</Empty>
         </>
       );
     }
     const segment = isUuid(id) ? await getSegment(id) : null;
     if (!segment || segment.is_archived) notFound();
     if (segment.min_spend !== null && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           <PageHeader icon={UsersRound} title={segment.name}>
             {back}
           </PageHeader>
           <Empty icon={UsersRound}>{t("noSpendKey")}</Empty>
         </>
       );
     }
     const [criteria, options, customers] = await Promise.all([segmentCriteria(locale, segment), getSegmentOptions(locale), listSegmentCustomers(id)]);
     const spend = segment.min_spend !== null;
     return (
       <>
         <PageHeader
           icon={UsersRound}
           title={segment.name}
           description={t("count", { count: customers.length })}
           actions={
             customers.length ? (
               <a href={`${getPathname({ href: `/app/segments/${id}`, locale })}/export`} download className={buttonVariants({ variant: "outline" })}>
                 <Download aria-hidden />
                 {t("export")}
               </a>
             ) : null
           }
         >
           {back}
         </PageHeader>
         {criteria.length ? <Facts items={criteria} /> : <p className="text-sm text-muted-foreground">{t("everyone")}</p>}
         {customers.length === 0 ? (
           <Empty icon={UsersRound}>{t("noCustomers")}</Empty>
         ) : (
           <>
             <div className="surface">
               <Table>
                 <TableHeader>
                   <TableRow>
                     <TableHead>{t("customer")}</TableHead>
                     <TableHead>{t("phone")}</TableHead>
                     <TableHead>{t("lastTripOn")}</TableHead>
                     <TableHead>{t("optIn")}</TableHead>
                     {spend ? <TableHead className={NUMBER}>{t("spend")}</TableHead> : null}
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {customers.slice(0, SHOWN).map((c) => (
                     <TableRow key={c.customer_id} data-testid="segment-customer">
                       <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                         <Link href={`/app/customers/${c.customer_id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                           {c.full_name}
                         </Link>
                       </TableHead>
                       <TableCell>{c.primary_phone ? <Ltr>{c.primary_phone}</Ltr> : "—"}</TableCell>
                       <TableCell>{c.last_trip_on ? <Day value={c.last_trip_on} format={format} /> : "—"}</TableCell>
                       <TableCell>
                         <span className="flex items-center gap-2">
                           {c.marketing_opt_in ? t("yes") : t("no")}
                           {c.marketing_opt_in ? <WhatsApp locale={locale} phone={c.primary_phone} messages={[["hello", { name: c.full_name }]]} /> : null}
                         </span>
                       </TableCell>
                       {spend ? <TableCell className={NUMBER}>{money(format, Number(c.spend ?? 0), c.spend_currency_code ?? "")}</TableCell> : null}
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </div>
             <p className="text-xs text-muted-foreground">{customers.length > SHOWN ? t("shown", { shown: SHOWN }) : t("optInNote")}</p>
           </>
         )}
         <Disclosure title={t("edit")}>
           <SegmentForm
             options={{ ...options, currency: segment.spend_currency_code ?? options.currency }}
             segment={{
               id,
               name: segment.name,
               tags: segment.tag_codes ?? [],
               lastTripMin: segment.last_trip_min_days_ago,
               lastTripMax: segment.last_trip_max_days_ago,
               country: segment.destination_country_code,
               months: segment.season_months ?? [],
               minSpend: segment.min_spend === null ? null : Number(segment.min_spend),
             }}
           />
         </Disclosure>
         <Disclosure title={t("archive")}>
           <SegmentArchive segmentId={id} />
         </Disclosure>
       </>
     );
   }
   ```

   The resulting file's Git blob is ca0fa5cab4127dc73dc47d0698e212e13532c1c1.

60. Check whether `apps/web/src/app/[locale]/app/segments/page.tsx` contains `export default function SegmentsPage({ params }: PageProps<"/[locale]/app/segments">) {`; if so record Already Applied when its Git blob is c572e64a8da14cca6eec063effb7f5284fad40c7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer groups screen), and change nothing else:

   ```text
   import { UsersRound } from "lucide-react";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Disclosure } from "@/components/app/disclosure";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { SegmentForm } from "@/components/crm/segment-forms";
   import { segmentCriteria } from "@/components/crm/segment-criteria";
   import { Link } from "@/i18n/navigation";
   import { getSegmentOptions, listSegments } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   /** The company's saved customer segments (feature 21) and the form for a new one. MANAGE_MARKETING_CAMPAIGN. */
   export default function SegmentsPage({ params }: PageProps<"/[locale]/app/segments">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="marketing">
         <Suspense fallback={<Busy />}>
           <Segments locale={locale} />
         </Suspense>
       </Page>
     );
   }

   async function Segments({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [t, keys] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getPermissionKeys()]);
     const header = <PageHeader icon={UsersRound} title={t("title")} description={t("intro")} />;
     if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) {
       return (
         <>
           {header}
           <Empty icon={UsersRound}>{t("noKey")}</Empty>
         </>
       );
     }
     const [segments, options] = await Promise.all([listSegments(), getSegmentOptions(locale)]);
     const rows = await Promise.all(segments.map(async (segment) => ({ segment, criteria: await segmentCriteria(locale, segment) })));
     return (
       <>
         {header}
         <Disclosure title={t("new")} open={rows.length === 0}>
           <SegmentForm options={options} />
         </Disclosure>
         {rows.length === 0 ? (
           <Empty icon={UsersRound}>{t("empty")}</Empty>
         ) : (
           <ul className="flex flex-col surface" aria-label={t("title")}>
             {rows.map(({ segment, criteria }) => (
               <li key={segment.id} className="flex flex-col gap-1 border-b px-4 py-3 text-sm last:border-b-0" data-testid="segment-row">
                 <Link href={`/app/segments/${segment.id}`} className="w-fit font-medium underline-offset-4 hover:text-mod hover:underline">
                   {segment.name}
                 </Link>
                 <span className="text-muted-foreground">{criteria.length ? criteria.map(([label, value]) => `${label}: ${value}`).join(" · ") : t("everyone")}</span>
               </li>
             ))}
           </ul>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is c572e64a8da14cca6eec063effb7f5284fad40c7.

61. Check whether `apps/web/src/app/[locale]/app/statements/[party]/[id]/export/route.ts` contains `export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/statements/[party]/[id]/export">) {`; if so record Already Applied when its Git blob is d8c79aafeb5503d338e1c1fbc94b4a780c697473, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the CSV export of one statement), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { getStatement, getStatementParty } from "@/lib/crm";
   import { chosenCurrency, isStatementParty, salesPeriod } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";

   /** One party's statement for the page's currency and period as a CSV file: the page's own read, line for line. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/statements/[party]/[id]/export">) {
     const { locale: raw, party, id } = await params;
     const { locale, keys, query } = await exportCaller(request, raw);
     const t = await getTranslations({ locale, namespace: "Statements" });
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     if (!isStatementParty(party)) return noExport(t("noStatement"), 404);
     const who = await getStatementParty(party, id);
     const currency = who && chosenCurrency(query.currency, who.currencies);
     if (!who || !currency) return noExport(t("noStatement"), 404);
     const period = salesPeriod(query);
     const lines = await getStatement({ party, id, currency, from: period.firstDate, to: period.lastDate });
     return csvFile(
       `statement-${party}-${currency}-${period.firstDate}-${period.lastDate}`,
       [t(party), t("date"), t("type"), t("reference"), t("currency"), t("debit"), t("credit"), t("balance")],
       lines.map((line) => [
         who.name,
         line.entry_date,
         t.has(`entry.${line.entry_type}`) ? t(`entry.${line.entry_type}`) : line.entry_type,
         line.reference,
         currency,
         Number(line.debit ?? 0),
         Number(line.credit ?? 0),
         Number(line.balance ?? 0),
       ]),
     );
   }
   ```

   The resulting file's Git blob is d8c79aafeb5503d338e1c1fbc94b4a780c697473.

62. Check whether `apps/web/src/app/[locale]/app/statements/[party]/[id]/page.tsx` contains `export default function StatementPage({ params, searchParams }: PageProps<"/[locale]/app/statements/[party]/[id]">) {`; if so record Already Applied when its Git blob is e2af45364139c8213a2fcd5bdeb47371c1930434, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer and supplier statement screen of one record), and change nothing else:

   ```text
   import { ScrollText } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { notFound } from "next/navigation";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, Ltr, money } from "@/components/crm/display";
   import { FilterLinks } from "@/components/crm/filter-links";
   import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
   import { NUMBER } from "@/components/crm/profit";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import { getStatement, getStatementParty } from "@/lib/crm";
   import { chosenCurrency, isStatementParty, salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   /** The page of the record a statement line came from; a payment and a supplier's cost have none of their own. */
   const SOURCE: Record<string, string> = { invoice: "/app/invoices", refund: "/app/refunds" };

   /**
    * One customer's or supplier's statement of account in one currency for a month or a chosen period: opening balance,
    * every entry with the balance after it, closing balance. account_statement authorises it and does the sums.
    */
   export default function StatementPage({ params, searchParams }: PageProps<"/[locale]/app/statements/[party]/[id]">) {
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Statement params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Statement({
     params,
     searchParams,
   }: {
     params: Promise<{ locale: string; party: string; id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
   }) {
     const { locale, party, id } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     if (!isStatementParty(party)) notFound();
     const [t, format, keys, query] = await Promise.all([
       getTranslations({ locale, namespace: "Statements" }),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
     ]);
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={ScrollText}>{t("noKey")}</Empty>;
     const who = await getStatementParty(party, id);
     if (!who) notFound();
     const customer = party === "customer";
     const path = `/app/statements/${party}/${id}`;
     const currency = chosenCurrency(query.currency, who.currencies);
     const header = (
       <>
         <Letterhead kind="statement" branchId={who.branch_id} />
         <BackLink href={customer ? "/app/statements" : "/app/statements?view=suppliers"}>{t("title")}</BackLink>
         <PageHeader icon={ScrollText} title={who.name} description={t(customer ? "ofCustomer" : "ofSupplier")} />
       </>
     );
     if (!currency) {
       return (
         <>
           {header}
           <Empty icon={ScrollText}>{t("noCurrency")}</Empty>
         </>
       );
     }
     const period = salesPeriod(query);
     const lines = await getStatement({ party, id, currency, from: period.firstDate, to: period.lastDate });
     const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
     const amount = (value: number | null) => (Number(value ?? 0) === 0 ? "" : money(format, Number(value), currency));
     const closing = lines.findLast((line) => line.entry_type === "closing");
     const span: Record<string, string> = period.month ? { month: period.month } : { from: period.firstDate, to: period.lastDate };
     return (
       <>
         {header}
         {who.currencies.length > 1 ? (
           <FilterLinks
             look="segmented"
             label={t("currency")}
             pathname={path}
             options={who.currencies.map((code) => ({ key: code, label: code, query: { currency: code, ...span }, current: code === currency }))}
           />
         ) : null}
         <SalesPeriod locale={locale} path={path} period={period} place={currency} keep={{ currency }} />
         <p className="text-sm text-muted-foreground">{t(customer ? "balanceOfCustomer" : "balanceOfSupplier")}</p>
         <Surface className="overflow-hidden">
           <Table aria-label={t("tableLabel", { name: who.name })}>
             <TableHeader>
               <TableRow>
                 <TableHead>{t("date")}</TableHead>
                 <TableHead>{t("type")}</TableHead>
                 <TableHead>{t("reference")}</TableHead>
                 <TableHead className={NUMBER}>{t("debit")}</TableHead>
                 <TableHead className={NUMBER}>{t("credit")}</TableHead>
                 <TableHead className={NUMBER}>{t("balance")}</TableHead>
               </TableRow>
             </TableHeader>
             <TableBody>
               {lines.map((line) => {
                 const edge = line.entry_type === "opening" || line.entry_type === "closing";
                 const source = SOURCE[line.entry_type];
                 const reference = line.reference ? <Ltr>{line.reference}</Ltr> : null;
                 return (
                   <TableRow
                     key={line.line_no}
                     data-testid="statement-line"
                     data-entry={line.entry_type}
                     className={edge ? "bg-muted/50 font-semibold" : undefined}
                   >
                     <TableCell className="whitespace-nowrap">
                       <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                     </TableCell>
                     <TableCell>{t.has(`entry.${line.entry_type}`) ? t(`entry.${line.entry_type}`) : line.entry_type}</TableCell>
                     <TableCell>
                       {source && line.source_id ? (
                         <Link href={`${source}/${line.source_id}`} className="underline underline-offset-4">
                           {reference ?? t("open")}
                         </Link>
                       ) : (
                         reference
                       )}
                     </TableCell>
                     <TableCell className={NUMBER}>{amount(line.debit)}</TableCell>
                     <TableCell className={NUMBER}>{amount(line.credit)}</TableCell>
                     <TableCell className={`${NUMBER} font-semibold`}>{money(format, Number(line.balance ?? 0), currency)}</TableCell>
                   </TableRow>
                 );
               })}
             </TableBody>
           </Table>
         </Surface>
         {closing ? <TotalInWords amount={Number(closing.balance ?? 0)} currency={currency} /> : null}
       </>
     );
   }
   ```

   The resulting file's Git blob is e2af45364139c8213a2fcd5bdeb47371c1930434.

63. Check whether `apps/web/src/app/[locale]/app/targets/page.tsx` contains `export default function TargetsPage({ params, searchParams }: PageProps<"/[locale]/app/targets">) {`; if so record Already Applied when its Git blob is 6842450afcf16fb03f68945809d33d8bef1d9116, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the sales targets screen), and change nothing else:

   ```text
   import { Target } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, money } from "@/components/crm/display";
   import { SalesTargetForm, SalesTargetRemove } from "@/components/crm/finance-forms";
   import { StepNav } from "@/components/crm/step-nav";
   import { getAdminOptions, getTenantCurrency, listSalesTargets, listStaff } from "@/lib/crm";
   import { calendarMonth } from "@/lib/crm-params";
   import { requireStaff } from "@/lib/dal";
   import { targetProgress } from "@/lib/sales";

   const PATH = "/app/targets";

   /**
    * Each employee's sales target for a month and what they sold against it. Everyone sees their own; managers and finance
    * see the team's (sales_target_progress decides), and whoever manages users also sets and removes targets.
    */
   export default function TargetsPage({ params, searchParams }: PageProps<"/[locale]/app/targets">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Targets locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Targets({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, format, options, query] = await Promise.all([
       getTranslations({ locale, namespace: "Targets" }),
       getFormatter({ locale }),
       getAdminOptions(),
       searchParams,
     ]);
     const manages = options.mayManageUsers;
     const month = calendarMonth(query.month);
     const [rows, staff, currency] = await Promise.all([
       listSalesTargets(month.firstDate),
       manages ? listStaff() : [],
       manages ? getTenantCurrency() : null,
     ]);
     const step = (key: string, label: string) => ({ href: { pathname: PATH, query: { month: key } }, label });
     return (
       <>
         <PageHeader icon={Target} title={t("title")} description={t(manages ? "introTeam" : "intro")} />
         <StepNav
           label={t("months")}
           prev={month.prev ? step(month.prev, t("prev")) : null}
           next={month.next ? step(month.next, t("next")) : null}
           home={{ href: { pathname: PATH, query: {} }, label: t("thisMonth") }}
           print={t("print")}
         />
         <h2 className="text-lg font-semibold" data-testid="target-month">
           {format.dateTime(new Date(`${month.firstDate}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })}
         </h2>
         {rows.length === 0 ? (
           <Empty icon={Target}>{t(manages ? "emptyTeam" : "empty")}</Empty>
         ) : (
           <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
             {rows.map((row) => {
               const name = row.employee_name ?? "—";
               const progress = targetProgress(row.actual_amount, row.target_amount);
               const figures = [
                 ["sold", money(format, Number(row.actual_amount ?? 0), row.currency_code)],
                 ["target", money(format, Number(row.target_amount ?? 0), row.currency_code)],
                 ["left", progress.left === 0 ? t("reached") : money(format, progress.left, row.currency_code)],
               ] as const;
               return (
                 <li
                   key={`${row.user_id}-${row.currency_code}`}
                   data-testid="target-row"
                   data-currency={row.currency_code}
                   className="flex flex-col gap-3 surface p-4"
                 >
                   <div className="flex items-start justify-between gap-2">
                     <p className="min-w-0 font-medium break-words">
                       <bdi>{name}</bdi>
                     </p>
                     <p className="text-sm font-semibold tabular-nums" data-testid="target-share">
                       {format.number(progress.share, { style: "percent" })}
                     </p>
                   </div>
                   <progress
                     value={progress.bar}
                     max={1}
                     aria-label={t("progressOf", { name })}
                     className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                   />
                   <dl className="grid grid-cols-3 gap-2 text-sm">
                     {figures.map(([key, value]) => (
                       <div key={key} className="flex min-w-0 flex-col gap-0.5">
                         <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                         <dd className="font-medium break-words tabular-nums" data-testid={`target-${key}`}>
                           {value}
                         </dd>
                       </div>
                     ))}
                   </dl>
                   <p className="text-xs text-muted-foreground">{t("items", { count: Number(row.item_count) })}</p>
                   {manages ? <SalesTargetRemove userId={row.user_id} name={name} month={month.key} currency={row.currency_code} /> : null}
                 </li>
               );
             })}
           </ul>
         )}
         {manages && currency ? (
           <SalesTargetForm
             key={month.key}
             month={month.key}
             currency={currency}
             staff={staff.filter((s) => s.isActive).map((s) => ({ id: s.id, name: s.fullName }))}
           />
         ) : null}
         {manages && !currency ? <Empty icon={Target}>{t("noCurrency")}</Empty> : null}
       </>
     );
   }
   ```

   The resulting file's Git blob is 6842450afcf16fb03f68945809d33d8bef1d9116.

64. Check whether `apps/web/src/app/actions/settings.ts` contains `export async function saveReminders(_prev: WriteState, formData: FormData): Promise<WriteState> {`; if so record Already Applied when its Git blob is 31131083f44da9c126c61b15299d82ae490da075, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the settings, price cap and customer group write actions), and change nothing else:

   ```text
   "use server";

   import type { WriteState } from "@/app/actions/crm";
   import { redirect } from "@/i18n/navigation";
   import { localeOf } from "@/i18n/routing";
   import { findLogoPath, getCompanySettings, getReminderChoices, getSegment, getTenantCurrency, listPriceCaps } from "@/lib/crm";
   import { echo, parseCompanySettingsForm, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   import { getPermissionKeys, getStaff } from "@/lib/dal";
   import { settle, writer } from "@/lib/writes";

   /*
    * Settings writes of FE-4 (F3): the caller's own reminders, the company's documents and reminder days, and customer
    * segments. The database holds each rule (own row; MANAGE_TENANT_SETTINGS; MANAGE_MARKETING_CAMPAIGN).
    */

   const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

   /** Which reminders the caller wants (set_my_reminder_preference): one call for each kind that changed. */
   export async function saveReminders(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const wanted = parseReminderChoices(formData);
     const changed = (await getReminderChoices()).filter(({ kind, on }) => wanted.has(kind) !== on);
     const results = await Promise.all(changed.map(({ kind, on }) => supabase.rpc("set_my_reminder_preference", { p_kind: kind, p_is_enabled: !on })));
     const refused = results.find(({ error }) => error)?.error;
     if (refused) return { error: writeError(refused), values: {} };
     return page("/app/settings?saved=reminders", formData);
   }

   /**
    * The company's logo, licence number and reminder days (set_tenant_settings writes them all). The form names a document,
    * never a storage path: the path is read here from that document's current image.
    */
   export async function saveCompanySettings(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["logo", "licenceNumber", "expiryDays", "paymentDays", "quotationDays"]);
     const parsed = parseCompanySettingsForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { logo, licenceNumber, expiryDays, paymentDays, quotationDays } = parsed.value;
     const path = logo === "current" ? (await getCompanySettings()).logoPath : logo ? await findLogoPath(logo) : null;
     if (logo && logo !== "current" && !path) return { error: "invalid", values };
     const { error } = await supabase.rpc("set_tenant_settings", {
       p_logo_path: path ?? "",
       p_licence_number: licenceNumber ?? "",
       p_expiry_lead_days: expiryDays,
       p_payment_lead_days: paymentDays,
       p_quotation_lead_days: quotationDays,
     });
     if (error) return { error: writeError(error), values };
     return page("/app/settings?saved=company", formData);
   }

   /**
    * A new Hajj or Umrah price cap in the company's currency (RLS and its guard: MANAGE_TENANT_SETTINGS). The same cap sent
    * twice is a replay; a cap is never edited: the wrong one is switched off and the right one added.
    */
   export async function addPriceCap(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["service", "category", "season", "amount", "from", "to", "source"]);
     const parsed = parsePriceCapForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { service, category, season, amount, from, to, source } = parsed.value;
     const [staff, currency, caps] = await Promise.all([getStaff(), getTenantCurrency(), listPriceCaps()]);
     if (!staff) return { error: "denied", values };
     if (!currency) return { error: "noCurrency", values };
     const same = caps.some(
       (cap) =>
         cap.service_type_code === service &&
         cap.program_category_code === category &&
         cap.currency_code === currency &&
         cap.season_label === season &&
         cap.cap_amount === amount &&
         cap.valid_from === from &&
         cap.valid_to === to,
     );
     if (!same) {
       const { error } = await supabase.from("pilgrimage_price_caps").insert({
         tenant_id: staff.tenant_id,
         service_type_code: service,
         program_category_code: category,
         currency_code: currency,
         season_label: season,
         cap_amount: amount,
         source_reference: source,
         valid_from: from,
         valid_to: to,
       });
       if (error) return { error: writeError(error), values };
     }
     return page("/app/settings?saved=caps", formData);
   }

   /** Switch a price cap off: quotations stop being checked against it. One already off is a replay. */
   export async function endPriceCap(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const capId = parsePriceCapId(formData);
     if (!capId) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase || !(await getPermissionKeys()).has("MANAGE_TENANT_SETTINGS")) return { error: "denied", values: {} };
     const { error } = await supabase.from("pilgrimage_price_caps").update({ is_active: false }).eq("id", capId);
     if (error) return { error: writeError(error), values: {} };
     if ((await listPriceCaps()).some((cap) => cap.id === capId)) return { error: "denied", values: {} };
     return page("/app/settings?saved=caps", formData);
   }

   /**
    * A new segment or one's rules changed (save_customer_segment, MANAGE_MARKETING_CAMPAIGN). The least spend is in the
    * segment's own currency, or the company's for a new one; the browser never names it.
    */
   export async function saveSegment(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const list = (name: string) => formData.getAll(name).filter((v) => typeof v === "string").join(",").slice(0, 2000);
     const values = { ...echo(formData, ["name", "lastTripMin", "lastTripMax", "country", "minSpend"]), tag: list("tag"), month: list("month") };
     const parsed = parseSegmentForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { segmentId, name, tags, lastTripMin, lastTripMax, country, months, minSpend } = parsed.value;
     const [now, keys] = await Promise.all([segmentId ? getSegment(segmentId) : null, getPermissionKeys()]);
     if (segmentId && !now) return { error: "denied", values };
     // Money needs its own key: without it nobody sets the spend rule, and saving must not drop it in silence.
     if ((minSpend !== null || now?.min_spend != null) && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) return { error: "denied", values };
     const currency = minSpend === null ? null : (now?.spend_currency_code ?? (await getTenantCurrency()));
     if (minSpend !== null && !currency) return { error: "noCurrency", values };
     const { data, error } = await supabase.rpc("save_customer_segment", {
       p_segment_id: segmentId as string,
       p_name: name,
       p_tag_codes: tags,
       p_last_trip_min_days: lastTripMin ?? undefined,
       p_last_trip_max_days: lastTripMax ?? undefined,
       p_destination_country_code: country ?? undefined,
       p_season_months: months,
       p_min_spend: minSpend ?? undefined,
       p_spend_currency_code: currency ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     return page(`/app/segments/${data}`, formData);
   }

   /** Take a segment off the list (archive_customer_segment). One already archived is a replay. */
   export async function archiveSegment(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const segmentId = parseSegmentId(formData);
     if (!segmentId) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { error } = await supabase.rpc("archive_customer_segment", { p_segment_id: segmentId });
     if (error) {
       const refused = await settle(getSegment(segmentId), error, (now) => now.is_archived, () => true);
       if (refused) return { error: refused, values: {} };
     }
     return page("/app/segments", formData);
   }
   ```

   The resulting file's Git blob is 31131083f44da9c126c61b15299d82ae490da075.

65. Check whether `apps/web/src/app/icons/[name]/route.ts` contains `export function generateStaticParams() {`; if so record Already Applied when its Git blob is 30d47f9d196dc7a6560422f4aa8779ec43234fb3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the icons of the installed app), and change nothing else:

   ```text
   import { appIcon } from "@/lib/app-icon";

   // The icons the manifest and the head name. An iPhone or iPad rounds its own home-screen icon. A maskable icon fills the square and keeps the mark inside the safe zone.
   const ICONS: Record<string, () => Response> = {
     "icon-192.png": () => appIcon(192, { rounded: true }),
     "icon-512.png": () => appIcon(512, { rounded: true }),
     "apple-180.png": () => appIcon(180),
     "maskable-512.png": () => appIcon(512, { scale: 0.9 }),
   };

   export function generateStaticParams() {
     return Object.keys(ICONS).map((name) => ({ name }));
   }

   export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
     const { name } = await params;
     return Object.hasOwn(ICONS, name) ? ICONS[name]() : new Response(null, { status: 404 });
   }
   ```

   The resulting file's Git blob is 30d47f9d196dc7a6560422f4aa8779ec43234fb3.

66. Check whether `apps/web/src/app/manifest.ts` contains `export default function manifest(): MetadataRoute.Manifest {`; if so record Already Applied when its Git blob is 68bba6aeea1d9f03e37f0c51ce227b9ed68f3659, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the install manifest), and change nothing else:

   ```text
   import type { MetadataRoute } from "next";

   /** Makes ORVION installable from the browser. It opens on the dashboard; the proxy adds the reader's language. No offline mode. */
   export default function manifest(): MetadataRoute.Manifest {
     return {
       id: "/app",
       name: "ORVION",
       short_name: "ORVION",
       start_url: "/app",
       scope: "/",
       display: "standalone",
       background_color: "#1e293b",
       theme_color: "#1e293b",
       icons: [
         { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
         { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
         { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
       ],
     };
   }
   ```

   The resulting file's Git blob is 68bba6aeea1d9f03e37f0c51ce227b9ed68f3659.

67. Check whether `apps/web/src/components/app/module-cards.tsx` contains `export async function ModuleCards({ locale, modules, branch }: { locale: string; modules: readonly Module[]; branch?: string }) {`; if so record Already Applied when its Git blob is f34c8f9dc79dda916b1a57c78e2a24fc0d965696, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the live figure cards of the workspace), and change nothing else:

   ```text
   import { Building, CalendarCheck, CreditCard, FileText, type LucideIcon, Megaphone, Users, Wallet } from "lucide-react";
   import { getFormatter, getTranslations } from "next-intl/server";
   import { AccentIcon } from "@/components/app/page";
   import { sectionsFor } from "@/components/app/sections";
   import { money } from "@/components/crm/display";
   import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
   import { Link } from "@/i18n/navigation";
   import { getDailyCash, getModuleFigures } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";
   import { getPermissionKeys, type Module } from "@/lib/dal";
   import { currencyTotals } from "@/lib/sales";

   const ICONS: Record<Module, LucideIcon> = {
     CRM: Users,
     Booking: CalendarCheck,
     Documents: FileText,
     Finance: Wallet,
     Marketing: Megaphone,
     Organization: Building,
     Subscription: CreditCard,
   };

   type Figure = { id: string; label: string; value: string; href: string };

   /** A card per module: its live figures, each opening the list it counts, and every page of the module. */
   export async function ModuleCards({ locale, modules, branch }: { locale: string; modules: readonly Module[]; branch?: string }) {
     const keys = await getPermissionKeys();
     const cash = modules.includes("Finance") && keys.has("VIEW_FINANCIAL_DOCUMENTS");
     const [figures, received, t, tm, tn, format] = await Promise.all([
       getModuleFigures(modules, branch),
       cash ? getDailyCash({ date: zonedDay(new Date().toISOString()), branch }) : null,
       getTranslations({ locale, namespace: "Figures" }),
       getTranslations({ locale, namespace: "Modules" }),
       getTranslations({ locale, namespace: "Nav" }),
       getFormatter({ locale }),
     ]);
     const number = (n: number | null) => (n === null ? "—" : format.number(n));
     const { crm, booking, finance, documents, marketing, organization } = figures;
     const shown: Partial<Record<Module, Figure[]>> = {
       CRM: crm
         ? [
             { id: "tasks", label: t("tasks"), value: number(crm[0]), href: "/app/tasks" },
             { id: "quotations", label: t("quotations"), value: number(crm[1]), href: "/app/quotations?status=sent" },
             { id: "requests", label: t("requests"), value: number(crm[2]), href: "/app/service-requests?status=requested" },
             { id: "complaints", label: t("complaints"), value: number(crm[3]), href: "/app/complaints?status=new" },
           ]
         : [],
       Booking: booking
         ? [
             { id: "approvals", label: t("approvals"), value: number(booking[0]), href: "/app/bookings?status=pending_approval" },
             { id: "visas", label: t("visas"), value: number(booking[1]), href: "/app/agenda?view=visa" },
           ]
         : [],
       Finance: finance
         ? [
             { id: "overdue", label: t("overdue"), value: number(finance[0]), href: "/app/invoices?status=overdue" },
             { id: "refunds", label: t("refunds"), value: number(finance[1]), href: "/app/refunds?status=requested" },
           ]
         : [],
       Documents: !modules.includes("Documents") ? [] : [{ id: "expiring", label: t("expiring"), value: number(documents), href: "/app/documents?view=30" }],
       Marketing: marketing
         ? [
             { id: "campaigns", label: t("campaigns"), value: number(marketing[0]), href: "/app/marketing" },
             { id: "segments", label: t("segments"), value: number(marketing[1]), href: "/app/segments" },
           ]
         : [],
       Organization: organization
         ? [
             { id: "staff", label: t("staff"), value: number(organization[0]), href: "/app/admin/users" },
             { id: "branches", label: t("branches"), value: number(organization[1]), href: "/app/admin/branches" },
           ]
         : [],
     };
     if (received) {
       const sums = currencyTotals(received, ["customer_received"]).map((s) => money(format, s.sums.customer_received, s.currency));
       shown.Finance?.push({ id: "received", label: t("received"), value: sums.length === 0 ? number(0) : sums.join(" · "), href: "/app/cash" });
     }
     const pages = sectionsFor(modules);
     return (
       <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="modules">
         {modules.map((module) => {
           const links = pages.filter((p) => p.module === module);
           const list = shown[module] ?? [];
           return (
             <li key={module} data-module={module}>
               <Card className="h-full">
                 <CardHeader className="flex items-center gap-3">
                   <AccentIcon icon={ICONS[module]} className="size-9 rounded-lg" />
                   <CardTitle>
                     <h3>{tm(module)}</h3>
                   </CardTitle>
                 </CardHeader>
                 {list.length + links.length > 0 ? (
                   <CardContent className="flex grow flex-col gap-4 text-sm">
                     {list.length > 0 ? (
                       <ul className="flex flex-col divide-y">
                         {list.map((f) => (
                           <li key={f.id} data-figure={f.id}>
                             <Link href={f.href} className="group flex min-h-9 items-center justify-between gap-3 py-1.5">
                               <span className="text-muted-foreground underline-offset-4 group-hover:underline">{f.label}</span>
                               <span className="text-end text-base font-semibold tabular-nums">{f.value}</span>
                             </Link>
                           </li>
                         ))}
                       </ul>
                     ) : null}
                     <p className="mt-auto flex flex-wrap gap-x-4 gap-y-2">
                       {links.map((p) => (
                         <Link key={p.key} href={p.href} className="font-medium text-primary underline-offset-4 hover:underline">
                           {tn(p.key)}
                         </Link>
                       ))}
                     </p>
                   </CardContent>
                 ) : null}
               </Card>
             </li>
           );
         })}
       </ul>
     );
   }
   ```

   The resulting file's Git blob is f34c8f9dc79dda916b1a57c78e2a24fc0d965696.

68. Check whether `apps/web/src/components/app/setup-checklist.tsx` contains `export async function SetupChecklist({ locale, modules }: { locale: string; modules: readonly string[] }) {`; if so record Already Applied when its Git blob is 71d8c6e52496e141ba352f518ee482d81dffb9f1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the setup steps of a new company), and change nothing else:

   ```text
   import { CircleCheck, CircleDashed } from "lucide-react";
   import { getTranslations } from "next-intl/server";
   import { Badge } from "@/components/ui/badge";
   import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
   import { Link } from "@/i18n/navigation";
   import { getSetupCounts } from "@/lib/crm";
   import { getPermissionKeys } from "@/lib/dal";
   import { setupSteps } from "@/lib/setup";

   /** What a new company still has to put in before work can start; it ticks itself and leaves when it is done. */
   export async function SetupChecklist({ locale, modules }: { locale: string; modules: readonly string[] }) {
     const [counts, keys, t, app] = await Promise.all([
       getSetupCounts(),
       getPermissionKeys(),
       getTranslations({ locale, namespace: "Setup" }),
       getTranslations({ locale, namespace: "App" }),
     ]);
     const steps = setupSteps(counts, modules, keys);
     if (steps.length === 0) return null;
     const done = steps.filter((s) => s.done).length;
     return (
       <section aria-labelledby="setup-heading" data-testid="setup">
         <Card>
           <CardHeader>
             <CardTitle>
               <h2 id="setup-heading">{t("title")}</h2>
             </CardTitle>
             <CardDescription>{t("progress", { done, total: steps.length })}</CardDescription>
             <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
               <div className="h-full rounded-full bg-primary" style={{ width: `${(done / steps.length) * 100}%` }} />
             </div>
           </CardHeader>
           <CardContent>
             <ol className="grid gap-x-6 gap-y-3 md:grid-cols-2">
               {steps.map((s) => {
                 const Icon = s.done ? CircleCheck : CircleDashed;
                 return (
                   <li key={s.id} data-step={s.id} data-done={s.done} className="flex items-start gap-3">
                     <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${s.done ? "text-primary" : "text-muted-foreground"}`} />
                     <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                       <span className="flex flex-wrap items-center gap-2">
                         <Link href={s.href} className="font-medium underline-offset-4 hover:underline">
                           {t(`step.${s.id}`)}
                         </Link>
                         {s.done ? <Badge variant="secondary">{t("done")}</Badge> : null}
                         {!s.done && s.optional ? <Badge variant="outline">{app("optional")}</Badge> : null}
                       </span>
                       <span className="text-muted-foreground">{t(`hint.${s.id}`)}</span>
                     </div>
                   </li>
                 );
               })}
             </ol>
           </CardContent>
         </Card>
       </section>
     );
   }
   ```

   The resulting file's Git blob is 71d8c6e52496e141ba352f518ee482d81dffb9f1.

69. Check whether `apps/web/src/components/app/today-block.tsx` contains `export async function TodayBlock({ locale }: { locale: string }) {`; if so record Already Applied when its Git blob is c35b3b34788c8f11962bfc081fa4afce45750d40, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the today block of the workspace), and change nothing else:

   ```text
   import { getFormatter, getTranslations } from "next-intl/server";
   import { AgendaBrief } from "@/components/crm/agenda-list";
   import { Link } from "@/i18n/navigation";
   import { getAgenda } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";

   const SHOWN = 6;

   /** What is due today, first entries only, with the way to the whole agenda. */
   export async function TodayBlock({ locale }: { locale: string }) {
     const today = zonedDay(new Date().toISOString());
     const [entries, t, format] = await Promise.all([
       getAgenda({ from: today, to: today }),
       getTranslations({ locale, namespace: "Today" }),
       getFormatter({ locale }),
     ]);
     return (
       <section aria-labelledby="today-heading" data-testid="today" className="flex flex-col gap-3">
         <div className="flex flex-wrap items-baseline justify-between gap-2">
           <h2 id="today-heading" className="text-base font-semibold">
             {t("title")}
           </h2>
           <Link href="/app/agenda" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
             {entries.length > SHOWN ? t("all", { count: entries.length }) : t("open")}
           </Link>
         </div>
         {entries.length === 0 ? (
           <p className="surface px-4 py-3 text-sm text-muted-foreground">{t("empty")}</p>
         ) : (
           <AgendaBrief locale={locale} format={format} entries={entries.slice(0, SHOWN)} />
         )}
       </section>
     );
   }
   ```

   The resulting file's Git blob is c35b3b34788c8f11962bfc081fa4afce45750d40.

70. Check whether `apps/web/src/components/crm/agenda-list.tsx` contains `export async function AgendaDays({ locale, format, entries }: { locale: string; format: Formatter; entries: Entry[] }) {`; if so record Already Applied when its Git blob is 0c55ef29eb395a839c508a11d47780e41544c2aa, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the dated agenda list), and change nothing else:

   ```text
   import {
     BedDouble,
     Bus,
     CakeSlice,
     CalendarClock,
     FileClock,
     FileText,
     Hourglass,
     ListTodo,
     type LucideIcon,
     Plane,
     PlaneLanding,
     PlaneTakeoff,
     ReceiptText,
     Stamp,
     Ticket,
   } from "lucide-react";
   import { getTranslations } from "next-intl/server";
   import { codeLabel, Empty, type Formatter, Ltr, money } from "@/components/crm/display";
   import { WhatsApp } from "@/components/crm/whatsapp";
   import { Badge } from "@/components/ui/badge";
   import { Link } from "@/i18n/navigation";
   import { type getAgenda, getPassengerCustomers } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";

   type Entry = Awaited<ReturnType<typeof getAgenda>>[number];
   type AgendaLabels = Awaited<ReturnType<typeof getTranslations<"Agenda">>>;

   /** The customer behind each entry that is about a traveller. */
   const travellersOf = (entries: Entry[]) => getPassengerCustomers(entries.flatMap((e) => (e.entity_type === "passenger" ? [e.entity_id] : [])));

   const ICON: Record<string, LucideIcon> = {
     task_due: ListTodo,
     booking_start: PlaneTakeoff,
     booking_end: PlaneLanding,
     flight_departure: Plane,
     flight_return: Plane,
     hotel_check_in: BedDouble,
     hotel_check_out: BedDouble,
     transfer: Bus,
     ticketing_deadline: Ticket,
     passport_expiry: Hourglass,
     visa_expiry: Stamp,
     document_expiry: FileClock,
     payment_due: ReceiptText,
     quotation_expiry: FileText,
     birthday: CakeSlice,
   };

   /** Dated work grouped by day, each day under its own heading. */
   export async function AgendaDays({ locale, format, entries }: { locale: string; format: Formatter; entries: Entry[] }) {
     const [t, customers] = await Promise.all([
       getTranslations({ locale, namespace: "Agenda" }),
       travellersOf(entries),
     ]);
     if (entries.length === 0) return <Empty icon={CalendarClock}>{t("empty")}</Empty>;
     const today = zonedDay(new Date().toISOString());
     const days = new Map<string, Entry[]>();
     for (const e of entries) days.set(e.agenda_on, [...(days.get(e.agenda_on) ?? []), e]);
     return (
       <div className="flex flex-col gap-5">
         {[...days].map(([date, list]) => (
           <section key={date} aria-labelledby={`day-${date}`} data-testid="agenda-day" className="flex flex-col gap-2">
             <h2 id={`day-${date}`} className="flex flex-wrap items-center gap-2 text-base font-semibold">
               {format.dateTime(new Date(`${date}T00:00:00Z`), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
               {date === today ? <Badge>{t("today")}</Badge> : null}
               <span className="text-sm font-normal text-muted-foreground">{t("count", { count: list.length })}</span>
             </h2>
             <AgendaRows t={t} locale={locale} format={format} entries={list} customers={customers} />
           </section>
         ))}
       </div>
     );
   }

   /** The first entries of one day, for the workspace. */
   export async function AgendaBrief({ locale, format, entries }: { locale: string; format: Formatter; entries: Entry[] }) {
     const [t, customers] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), travellersOf(entries)]);
     return <AgendaRows t={t} locale={locale} format={format} entries={entries} customers={customers} />;
   }

   function AgendaRows({
     t,
     locale,
     format,
     entries,
     customers,
   }: {
     t: AgendaLabels;
     locale: string;
     format: Formatter;
     entries: Entry[];
     customers: Awaited<ReturnType<typeof getPassengerCustomers>>;
   }) {
     return (
       <ul className="flex flex-col surface">
         {entries.map((e, i) => (
           <Row key={`${e.kind}-${e.entity_id}-${i}`} t={t} locale={locale} format={format} entry={e} customer={customers.get(e.entity_id)} />
         ))}
       </ul>
     );
   }

   function target(e: Entry, customerId: string | undefined) {
     if (e.entity_type === "task") return "/app/tasks";
     if (e.entity_type === "booking") return `/app/bookings/${e.entity_id}`;
     if (e.entity_type === "document") return `/app/documents/${e.entity_id}`;
     if (e.entity_type === "invoice") return `/app/invoices/${e.entity_id}`;
     if (e.entity_type === "quotation") return `/app/quotations/${e.entity_id}`;
     return customerId ? `/app/customers/${customerId}` : null;
   }

   function Row({
     t,
     locale,
     format,
     entry: e,
     customer,
   }: {
     t: AgendaLabels;
     locale: string;
     format: Formatter;
     entry: Entry;
     customer: { id: string; full_name: string; primary_phone: string | null } | undefined;
   }) {
     const Icon = ICON[e.kind] ?? CalendarClock;
     const href = target(e, customer?.id);
     const title = e.title || e.reference || t("untitled");
     const checks = Number(e.open_checks ?? 0);
     return (
       <li data-testid="agenda-row" data-kind={e.kind} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 text-sm last:border-b-0">
         <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-mod/10 text-mod">
           <Icon aria-hidden className="size-4.5" />
         </span>
         <div className="flex min-w-40 flex-1 flex-col gap-0.5">
           <span className="text-xs text-muted-foreground">
             {codeLabel(t, "kind", e.kind)}
             {e.starts_at ? <> · {format.dateTime(new Date(e.starts_at), { timeStyle: "short" })}</> : null}
           </span>
           {href ? (
             <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
               <bdi>{title}</bdi>
             </Link>
           ) : (
             <bdi className="font-medium">{title}</bdi>
           )}
           {e.reference && e.reference !== title ? (
             <span className="text-xs text-muted-foreground">
               <Ltr>{e.reference}</Ltr>
             </span>
           ) : null}
           {customer && customer.full_name !== title ? <span className="text-xs text-muted-foreground">{t("customer", { name: customer.full_name })}</span> : null}
         </div>
         {e.amount != null && e.currency_code ? <span className="font-medium tabular-nums">{money(format, Number(e.amount), e.currency_code)}</span> : null}
         {checks > 0 ? (
           <Link href={`/app/bookings/${e.entity_id}#checklist`} data-testid="open-checks">
             <Badge variant="outline" className="border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300">
               {t("openChecks", { count: checks })}
             </Badge>
           </Link>
         ) : null}
         {e.kind === "birthday" && customer ? <WhatsApp locale={locale} phone={customer.primary_phone} messages={[["birthday", { name: e.title }]]} /> : null}
       </li>
     );
   }
   ```

   The resulting file's Git blob is 0c55ef29eb395a839c508a11d47780e41544c2aa.

71. Check whether `apps/web/src/components/crm/booking-money-forms.tsx` contains `export function InstalmentPlanForm({ bookingId, currency, price, today }: { bookingId: string; currency: string; price: number; today: string }) {`; if so record Already Applied when its Git blob is bdabc419e5b8125cbeb6c236555adeb5429ab14d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the instalment and cancellation settlement forms), and change nothing else:

   ```text
   "use client";

   import { Plus, X } from "lucide-react";
   import { useFormatter, useLocale, useTranslations } from "next-intl";
   import { useActionState, useState } from "react";
   import { createInstalmentPlan, settleCancellation } from "@/app/actions/finance";
   import { Disclosure } from "@/components/app/disclosure";
   import { money } from "@/components/crm/display";
   import { AMOUNT_PATTERN, AmountField } from "@/components/crm/finance-forms";
   import { CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { agencyKeeps, type Instalment, leftToPlan, MAX_INSTALMENTS, splitEvenly } from "@/lib/instalments";

   // F3: the money of one booking. Both forms only prepare what the database then checks: the instalments against the
   // booking's price, and the two refunds against what the customer pays and what the supplier charged.

   type Row = Instalment & { key: number };

   const numbered = (rows: Instalment[], from = 0): Row[] => rows.map((row, i) => ({ ...row, key: from + i }));

   /** The booking's price in one currency as dated instalments; each becomes an issued invoice (create_instalment_plan). */
   export function InstalmentPlanForm({ bookingId, currency, price, today }: { bookingId: string; currency: string; price: number; today: string }) {
     const t = useTranslations("Bookings.payments");
     const c = useTranslations("Crm.write");
     const format = useFormatter();
     const locale = useLocale();
     const hydrated = useHydrated();
     const [state, action, pending] = useActionState(createInstalmentPlan, undefined);
     const [rows, setRows] = useState(() => numbered(splitEvenly(price, 2, today)));
     const [count, setCount] = useState("2");
     const [first, setFirst] = useState(today);
     const id = (name: string) => `plan-${currency}-${name}`;
     const left = leftToPlan(price, rows);
     const next = Math.max(...rows.map((r) => r.key)) + 1;
     const parts = Number(count);
     const maySplit = Number.isInteger(parts) && parts >= 1 && parts <= MAX_INSTALMENTS && !!first;
     const repeated = new Set(rows.map((r) => r.dueDate)).size < rows.length;
     const change = (key: number, value: Partial<Instalment>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...value } : r)));
     return (
       <Disclosure title={t("plan", { currency })} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={t("plan", { currency })}>
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="bookingId" value={bookingId} />
           <input type="hidden" name="currency" value={currency} />
           <FieldGroup>
             <WriteAlert error={state?.error} />
             <FieldDescription>{t("planHint", { price: money(format, price, currency) ?? "" })}</FieldDescription>
             <div className="grid items-end gap-3 sm:grid-cols-[8rem_12rem_auto]">
               <Field>
                 <FieldLabel htmlFor={id("count")}>{t("count")}</FieldLabel>
                 <Input id={id("count")} type="number" min={1} max={MAX_INSTALMENTS} step={1} dir="ltr" value={count} onChange={(e) => setCount(e.target.value)} />
               </Field>
               <Field>
                 <FieldLabel htmlFor={id("first")}>{t("first")}</FieldLabel>
                 <Input id={id("first")} type="date" dir="ltr" value={first} onChange={(e) => setFirst(e.target.value)} />
               </Field>
               <Button type="button" variant="outline" className="w-fit" disabled={!hydrated || !maySplit} onClick={() => setRows(numbered(splitEvenly(price, parts, first), next))}>
                 {t("split")}
               </Button>
             </div>
             <ol className="flex flex-col gap-2">
               {rows.map((row, i) => (
                 <li key={row.key} data-testid="instalment" className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                   <Field>
                     <FieldLabel htmlFor={id(`due-${row.key}`)}>{t("dueOf", { number: i + 1 })}</FieldLabel>
                     <Input id={id(`due-${row.key}`)} name="dueDate" type="date" dir="ltr" required value={row.dueDate} onChange={(e) => change(row.key, { dueDate: e.target.value })} />
                   </Field>
                   <Field>
                     <FieldLabel htmlFor={id(`amount-${row.key}`)}>{t("amountOf", { number: i + 1 })}</FieldLabel>
                     <Input
                       id={id(`amount-${row.key}`)}
                       name="instalment"
                       inputMode="decimal"
                       pattern={AMOUNT_PATTERN}
                       required
                       autoComplete="off"
                       dir="ltr"
                       value={row.amount}
                       onChange={(e) => change(row.key, { amount: e.target.value })}
                     />
                   </Field>
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     aria-label={t("removeRow", { number: i + 1 })}
                     disabled={!hydrated || rows.length === 1}
                     onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                   >
                     <X aria-hidden />
                   </Button>
                 </li>
               ))}
             </ol>
             <Button
               type="button"
               variant="outline"
               size="sm"
               className="w-fit"
               disabled={!hydrated || rows.length >= MAX_INSTALMENTS}
               onClick={() => setRows((all) => [...all, { key: next, dueDate: "", amount: left > 0 ? left.toFixed(2) : "" }])}
             >
               <Plus aria-hidden />
               {t("addRow")}
             </Button>
             <p role="status" data-testid="plan-left" className={left === 0 && !repeated ? "text-sm text-muted-foreground" : "text-sm font-medium text-destructive"}>
               {repeated
                 ? t("sameDay")
                 : left === 0
                   ? t("matches", { price: money(format, price, currency) ?? "" })
                   : t(left > 0 ? "left" : "over", { amount: money(format, Math.abs(left), currency) ?? "" })}
             </p>
             <Button type="submit" size="sm" disabled={!hydrated || pending || left !== 0 || repeated} className="w-fit">
               {pending ? c("pending") : t("create")}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }

   const amountOf = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

   /** Cancels a service with what each side gives back: the customer's refund, and the supplier's when its cost is known. */
   export function SettlementForm({
     bookingId,
     item,
     cancelled,
     reasons,
     refundReasons,
   }: {
     bookingId: string;
     item: { id: string; selling: number; cost: number | null; currency: string; supplier: string | null };
     cancelled: boolean;
     reasons: string[];
     refundReasons: string[];
   }) {
     const t = useTranslations("Bookings.settlement");
     const b = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const format = useFormatter();
     const locale = useLocale();
     const hydrated = useHydrated();
     const [state, action, pending] = useActionState(settleCancellation, undefined);
     const [refunds, setRefunds] = useState({ customerRefund: "0", supplierRefund: "0" });
     const id = (name: string) => `${item.id}-settle-${name}`;
     const v = state?.values;
     const keeps =
       item.cost === null
         ? null
         : agencyKeeps({ selling: item.selling, cost: item.cost, customerRefund: amountOf(refunds.customerRefund), supplierRefund: amountOf(refunds.supplierRefund) });
     const title = cancelled ? t("settle") : t("cancel");
     return (
       <Disclosure title={title} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={title}>
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="bookingId" value={bookingId} />
           <input type="hidden" name="itemId" value={item.id} />
           <FieldGroup>
             <WriteAlert error={state?.error} />
             <div className="grid gap-4 sm:grid-cols-2">
               <AmountField
                 id={id("customer")}
                 name="customerRefund"
                 label={t("customerRefund", { currency: item.currency })}
                 hint={t("upTo", { amount: money(format, item.selling, item.currency) ?? "" })}
                 value={refunds.customerRefund}
                 onChange={(customerRefund) => setRefunds((r) => ({ ...r, customerRefund }))}
               />
               {item.supplier && item.cost !== null ? (
                 <AmountField
                   id={id("supplier")}
                   name="supplierRefund"
                   label={t("supplierRefund", { supplier: item.supplier, currency: item.currency })}
                   hint={t("upTo", { amount: money(format, item.cost, item.currency) ?? "" })}
                   value={refunds.supplierRefund}
                   onChange={(supplierRefund) => setRefunds((r) => ({ ...r, supplierRefund }))}
                 />
               ) : null}
             </div>
             {keeps === null ? null : (
               <p role="status" data-testid="agency-keeps" className={keeps < 0 ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"}>
                 {t(keeps < 0 ? "loses" : "keeps", { amount: money(format, Math.abs(keeps), item.currency) ?? "" })}
               </p>
             )}
             <div className="grid gap-4 sm:grid-cols-2">
               {cancelled ? null : (
                 <CodeSelect id={id("reason-code")} name="cancellationReason" label={b("cancellationReason")} group="cancellationReason" codes={reasons} required value={v?.cancellationReason} />
               )}
               <CodeSelect id={id("refund-reason")} name="refundReason" label={t("refundReason")} group="refundReason" codes={refundReasons} required value={v?.refundReason ?? "customer_cancelled"} />
             </div>
             <ReasonField id={id("note")} label={b("optionalReason")} hint={t("hint")} value={v?.reason} />
             <Button type="submit" size="sm" variant={cancelled ? "default" : "destructive"} disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : title}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }
   ```

   The resulting file's Git blob is bdabc419e5b8125cbeb6c236555adeb5429ab14d.

72. Check whether `apps/web/src/components/crm/departure-checklist.tsx` contains `export async function DepartureChecklist({ locale, checks }: { locale: string; checks: Awaited<ReturnType<typeof getDepartureChecklist>> }) {`; if so record Already Applied when its Git blob is 2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the departure checklist), and change nothing else:

   ```text
   import { CircleAlert, CircleCheck } from "lucide-react";
   import { getFormatter, getTranslations } from "next-intl/server";
   import { codeLabel, Ltr, money, Section } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   import type { getDepartureChecklist } from "@/lib/crm";

   /** What still stands between a booking and its departure, each line read live from the records it checks. */
   export async function DepartureChecklist({ locale, checks }: { locale: string; checks: Awaited<ReturnType<typeof getDepartureChecklist>> }) {
     const [t, format] = await Promise.all([getTranslations({ locale, namespace: "Bookings.checklist" }), getFormatter({ locale })]);
     const open = checks.filter((c) => !c.is_ok).length;
     return (
       <Section id="checklist" title={t("title")}>
         {checks.length === 0 ? (
           <p className="text-sm text-muted-foreground">{t("empty")}</p>
         ) : (
           <>
             <p data-testid="checklist-summary" className="text-sm text-muted-foreground">
               {open ? t("open", { count: open }) : t("ready")}
             </p>
             <ul className="flex flex-col surface">
               {checks.map((c, i) => (
                 <li
                   key={`${c.check_code}-${c.booking_item_id}-${c.passenger_id}-${c.currency_code}-${i}`}
                   data-testid="check"
                   data-ok={c.is_ok}
                   className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3 text-sm last:border-b-0"
                 >
                   {c.is_ok ? <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" /> : <CircleAlert aria-hidden className="size-5 shrink-0 text-amber-700 dark:text-amber-400" />}
                   <span className="min-w-24 font-medium">{codeLabel(t, "check", c.check_code)}</span>
                   <span className="flex-1 text-muted-foreground">
                     {c.passenger_name ? <bdi className="text-foreground">{c.passenger_name}</bdi> : null}
                     {c.passenger_name ? " · " : null}
                     {c.is_ok ? t("ok") : codeLabel(t, "reason", c.reason_code)}
                   </span>
                   {c.reference ? (
                     <span className="text-xs text-muted-foreground">
                       <Ltr>{c.reference}</Ltr>
                     </span>
                   ) : null}
                   {c.amount != null && c.currency_code ? <span className="font-medium tabular-nums">{money(format, Number(c.amount), c.currency_code)}</span> : null}
                   {c.relevant_on ? (
                     <span className="text-xs text-muted-foreground">
                       <Day value={c.relevant_on} format={format} />
                     </span>
                   ) : null}
                 </li>
               ))}
             </ul>
           </>
         )}
       </Section>
     );
   }
   ```

   The resulting file's Git blob is 2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b.

73. Check whether `apps/web/src/components/crm/letterhead.tsx` contains `export async function Letterhead({ kind, branchId }: { kind: "quotation" | "invoice" | "receipt" | "statement"; branchId?: string | null }) {`; if so record Already Applied when its Git blob is a6c48f54fef27c9451f3f85efdf88cb10b185c13, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company letterhead of printed documents), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { Ltr } from "@/components/crm/display";
   import { amountInWords } from "@/lib/amount-words";
   import { getCompanyLogoUrl, getCompanySettings, listBranches } from "@/lib/crm";
   import { getMemberships, getStaff } from "@/lib/dal";

   /** The two languages every printed document carries, whatever language the app shows. */
   const LANGUAGES = ["en", "ar"] as const;

   /**
    * The head of a printed quotation, invoice, receipt or statement (feature 22): the company's logo and name, its licence
    * number, the branch and what the paper is, in English and in Arabic. On paper only: the browser prints it or saves it
    * as a PDF. Without a readable logo the name stands alone.
    */
   export async function Letterhead({ kind, branchId }: { kind: "quotation" | "invoice" | "receipt" | "statement"; branchId?: string | null }) {
     const [staff, memberships, settings, logo, branches, ...languages] = await Promise.all([
       getStaff(),
       getMemberships(),
       getCompanySettings(),
       getCompanyLogoUrl(),
       branchId ? listBranches() : [],
       ...LANGUAGES.map((locale) => getTranslations({ locale, namespace: "Letterhead" })),
     ]);
     const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
     const branch = branches.find((b) => b.id === branchId);
     return (
       <div data-testid="letterhead" className="hidden items-start justify-between gap-6 border-b pb-4 print:flex">
         <div className="flex min-w-0 items-center gap-4">
           {logo ? (
             // A signed link to a private file: next/image would fetch it again without the reader's right to it.
             // eslint-disable-next-line @next/next/no-img-element
             <img src={logo} alt="" className="max-h-20 max-w-40 object-contain" />
           ) : null}
           <div className="flex min-w-0 flex-col gap-0.5 text-sm">
             <p dir="auto" className="text-lg font-semibold text-align-parent">
               {company}
             </p>
             {branch ? (
               <p>
                 <bdi>{branch.name}</bdi>
                 {branch.address ? (
                   <>
                     {" · "}
                     <bdi>{branch.address}</bdi>
                   </>
                 ) : null}
               </p>
             ) : null}
             {branch?.primary_phone ? (
               <p>
                 <Ltr>{branch.primary_phone}</Ltr>
               </p>
             ) : null}
           </div>
         </div>
         <div className="flex shrink-0 flex-col gap-0.5 text-end text-sm">
           {languages.map((t, i) => (
             <p key={LANGUAGES[i]} lang={LANGUAGES[i]} className="text-lg font-semibold">
               {t(`kind.${kind}`)}
             </p>
           ))}
           {settings.licenceNumber
             ? languages.map((t, i) => (
                 <p key={LANGUAGES[i]} lang={LANGUAGES[i]}>
                   {t("licence")} <Ltr>{settings.licenceNumber}</Ltr>
                 </p>
               ))
             : null}
         </div>
       </div>
     );
   }

   /** The document's total in words in both languages, on paper only; nothing where the amount has no words (see amountInWords). */
   export function TotalInWords({ amount, currency }: { amount: number; currency: string | null | undefined }) {
     const words = amountInWords(amount, currency);
     if (!words) return null;
     return (
       <div data-testid="total-in-words" className="hidden flex-col gap-1 border-t pt-3 text-sm font-medium print:flex">
         {LANGUAGES.map((language) => (
           <p key={language} lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
             {words[language]}
           </p>
         ))}
       </div>
     );
   }
   ```

   The resulting file's Git blob is a6c48f54fef27c9451f3f85efdf88cb10b185c13.

74. Check whether `apps/web/src/components/crm/profit.tsx` contains `export const NUMBER = "text-end tabular-nums";`; if so record Already Applied when its Git blob is 0cca84082a6a3f8d43a00b641a844db43dce03c8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the money figures shared by the finance screens), and change nothing else:

   ```text
   import { Banknote } from "lucide-react";
   import { getFormatter, getTranslations } from "next-intl/server";
   import { Surface } from "@/components/app/page";
   import { money } from "@/components/crm/display";
   import { Card, CardContent } from "@/components/ui/card";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { type TeamFigures, teamTotals } from "@/lib/sales";

   /** A money or count cell: at the row's end, digits lined up. */
   export const NUMBER = "text-end tabular-nums";

   export type TotalCard = { currency: string; title: string; figures: readonly (readonly [key: string, label: string, value: string | null])[] };

   /** One card per currency with its totals; figures in different currencies are never added together. */
   export function TotalCards({ cards, testid }: { cards: TotalCard[]; testid: string }) {
     return (
       <ul className="grid gap-3 lg:grid-cols-2" data-testid={testid}>
         {cards.map((card) => (
           <li key={card.currency} data-currency={card.currency}>
             <Card className="h-full">
               <CardContent className="flex flex-col gap-3">
                 <p className="flex items-center gap-2 text-sm text-muted-foreground">
                   <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                     <Banknote className="size-4" />
                   </span>
                   {card.title}
                 </p>
                 <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                   {card.figures.map(([key, label, value]) => (
                     <div key={key} className="flex min-w-0 flex-col gap-0.5">
                       <dt className="text-xs text-muted-foreground">{label}</dt>
                       <dd className="font-semibold break-words tabular-nums" data-testid={`total-${key}`}>
                         {value}
                       </dd>
                     </div>
                   ))}
                 </dl>
               </CardContent>
             </Card>
           </li>
         ))}
       </ul>
     );
   }

   export type ProfitRow = TeamFigures & { key: string; name: React.ReactNode };

   /**
    * Sales, cost and profit: totals per currency, then one row per group (a seller, a booking, a supplier, a month) and
    * currency. `linked` says the names are links, so the table itself needs no tab stop to scroll by keyboard.
    */
   export async function ProfitReport({
     locale,
     rows,
     shown = rows,
     currency,
     group,
     label,
     note,
     testid,
     linked = false,
   }: {
     locale: string;
     /** Every row, for the totals. */
     rows: ProfitRow[];
     /** The rows the table lists, when it lists fewer than the totals count. */
     shown?: ProfitRow[];
     currency: string | null;
     /** The first column's heading. */
     group: string;
     label: string;
     note: string;
     testid: { totals: string; row: string };
     linked?: boolean;
   }) {
     const [t, format] = await Promise.all([getTranslations({ locale, namespace: "TeamSales" }), getFormatter({ locale })]);
     const cards = teamTotals(rows, currency ?? "").map((total): TotalCard => {
       const amounts = (["sales", "cost", "grossProfit", "commission", "companyProfit"] as const).map((key) => [key, t(key), money(format, total[key], total.currency || null)] as const);
       return { currency: total.currency, title: t("totalIn", { currency: total.currency || "—" }), figures: [...amounts, ["items", t("items"), format.number(total.items)]] };
     });
     return (
       <>
         <TotalCards cards={cards} testid={testid.totals} />
         <p className="text-sm text-muted-foreground" role="status">
           {note}
         </p>
         <Surface className="overflow-hidden">
           <Table region={linked ? undefined : label} aria-label={linked ? label : undefined}>
             <TableHeader>
               <TableRow>
                 <TableHead>{group}</TableHead>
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
               {shown.map((row) => {
                 const amount = (value: ProfitRow["selling_total"]) => money(format, Number(value ?? 0), row.currency_code ?? currency);
                 return (
                   <TableRow key={row.key} data-testid={testid.row}>
                     <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                       {row.name}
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
     );
   }
   ```

   The resulting file's Git blob is 0cca84082a6a3f8d43a00b641a844db43dce03c8.

75. Check whether `apps/web/src/components/crm/segment-criteria.ts` contains `export async function segmentCriteria(locale: string, segment: Segment): Promise<[label: string, value: string][]> {`; if so record Already Applied when its Git blob is f69f7341bb5bea8c340eb4d3feedc098b86229b6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer group rules in words), and change nothing else:

   ```text
   import { getFormatter, getTranslations } from "next-intl/server";
   import { codeLabel, money } from "@/components/crm/display";
   import { countryName } from "@/lib/countries";
   import type { listSegments } from "@/lib/crm";
   import { monthNames } from "@/lib/crm-params";

   type Segment = Awaited<ReturnType<typeof listSegments>>[number];

   /** A segment's rules in words, only those it has: a segment with none holds every customer. */
   export async function segmentCriteria(locale: string, segment: Segment): Promise<[label: string, value: string][]> {
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
     const months = monthNames(locale);
     const any = (names: string[]) => format.list(names, { type: "disjunction" });
     const { tag_codes: tags, last_trip_min_days_ago: min, last_trip_max_days_ago: max, destination_country_code: country, season_months: season } = segment;
     const rules: [string, string][] = [];
     if (tags?.length) rules.push([t("tags"), any(tags.map((tag) => codeLabel(crm, "tag", tag) ?? tag))]);
     if (min !== null && max !== null) rules.push([t("lastTrip"), t("daysBetween", { min, max })]);
     else if (min !== null) rules.push([t("lastTrip"), t("daysAtLeast", { min })]);
     else if (max !== null) rules.push([t("lastTrip"), t("daysAtMost", { max })]);
     if (country) rules.push([t("country"), countryName(locale, country) ?? country]);
     if (season?.length) rules.push([t("months"), any(season.map((month) => months[month - 1].label))]);
     const spend = segment.min_spend === null ? null : money(format, Number(segment.min_spend), segment.spend_currency_code);
     if (spend) rules.push([t("spendRule"), spend]);
     return rules;
   }
   ```

   The resulting file's Git blob is f69f7341bb5bea8c340eb4d3feedc098b86229b6.

76. Check whether `apps/web/src/components/crm/segment-forms.tsx` contains `export function SegmentForm({ options, segment }: { options: SegmentOptions; segment?: SegmentValues }) {`; if so record Already Applied when its Git blob is 0985b5f22087a298d0ccab2218aa5ca383ea179f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer group forms), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { archiveSegment, saveSegment } from "@/app/actions/settings";
   import { codeLabel } from "@/components/crm/display";
   import { AmountField } from "@/components/crm/finance-forms";
   import { CountrySelect, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { useHydrated } from "@/hooks/use-hydrated";
   import type { Country } from "@/lib/countries";

   export type SegmentOptions = { tags: string[]; months: { value: number; label: string }[]; countries: Country[]; currency: string | null; maySpend: boolean };
   export type SegmentValues = { id: string; name: string; tags: string[]; lastTripMin: number | null; lastTripMax: number | null; country: string | null; months: number[]; minSpend: number | null };

   function Ticks({ legend, hint, name, options, chosen }: { legend: string; hint: string; name: string; options: { value: string; label: string }[]; chosen: string[] }) {
     return (
       <fieldset className="flex flex-col gap-2">
         <legend className="mb-1 text-sm font-medium">{legend}</legend>
         <p className="text-sm text-muted-foreground">{hint}</p>
         <div className="flex flex-wrap gap-x-4 gap-y-2">
           {options.map(({ value, label }) => (
             <label key={value} className="flex items-center gap-2 text-sm">
               <input type="checkbox" name={name} value={value} defaultChecked={chosen.includes(value)} className="size-4 shrink-0 accent-primary" />
               {label}
             </label>
           ))}
         </div>
       </fieldset>
     );
   }

   /** A new segment, or `segment`'s rules changed (save_customer_segment writes every rule, so the form always holds them all). */
   export function SegmentForm({ options, segment }: { options: SegmentOptions; segment?: SegmentValues }) {
     const t = useTranslations("Segments");
     const crm = useTranslations("Crm");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveSegment, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const number = (value: number | null | undefined) => (value === null || value === undefined ? undefined : String(value));
     const list = (sent: string | undefined, saved: (string | number)[] = []) => (sent === undefined ? saved.map(String) : sent.split(","));
     const label = segment ? t("edit") : t("new");
     return (
       <form action={action} aria-label={label}>
         <input type="hidden" name="locale" value={locale} />
         {segment ? <input type="hidden" name="segmentId" value={segment.id} /> : null}
         <FieldGroup>
           <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("nameTaken") : undefined} />
           <Field>
             <FieldLabel htmlFor="segmentName">{t("name")}</FieldLabel>
             <Input id="segmentName" name="name" required maxLength={100} autoComplete="off" defaultValue={v?.name ?? segment?.name} aria-describedby="segmentName-hint" />
             <FieldDescription id="segmentName-hint">{t("nameHint")}</FieldDescription>
           </Field>
           <Ticks
             legend={t("tags")}
             hint={t("tagsHint")}
             name="tag"
             options={options.tags.map((tag) => ({ value: tag, label: codeLabel(crm, "tag", tag) ?? tag }))}
             chosen={list(v?.tag, segment?.tags)}
           />
           <div className="grid gap-4 sm:grid-cols-2">
             {(["lastTripMin", "lastTripMax"] as const).map((name) => (
               <Field key={name}>
                 <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
                 <Input id={name} name={name} type="number" min={0} max={36500} step={1} inputMode="numeric" dir="ltr" defaultValue={v?.[name] ?? number(segment?.[name])} aria-describedby={`${name}-hint`} />
                 <FieldDescription id={`${name}-hint`}>{name === "lastTripMin" ? t("lastTripMinHint") : t("lastTripMaxHint")}</FieldDescription>
               </Field>
             ))}
           </div>
           <CountrySelect id="segmentCountry" name="country" label={t("country")} countries={options.countries} value={v?.country ?? segment?.country ?? undefined} />
           <Ticks
             legend={t("months")}
             hint={t("monthsHint")}
             name="month"
             options={options.months.map((m) => ({ value: String(m.value), label: m.label }))}
             chosen={list(v?.month, segment?.months)}
           />
           {options.maySpend && options.currency ? (
             <AmountField id="minSpend" required={false} label={t("minSpend", { currency: options.currency })} hint={t("minSpendHint")} value={v?.minSpend ?? number(segment?.minSpend)} />
           ) : null}
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : segment ? t("save") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** Archive a segment: it leaves the list and its name is free again. The customers in it are untouched. */
   export function SegmentArchive({ segmentId }: { segmentId: string }) {
     const t = useTranslations("Segments");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(archiveSegment, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("archive")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="segmentId" value={segmentId} />
         <p className="text-sm text-muted-foreground">{t("archiveHint")}</p>
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("archive")}
         </Button>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 0985b5f22087a298d0ccab2218aa5ca383ea179f.

77. Check whether `apps/web/src/components/crm/settings-forms.tsx` contains `export function RemindersForm({ choices }: { choices: { kind: ReminderKind; on: boolean }[] }) {`; if so record Already Applied when its Git blob is ee119ad6cb904560833bfd43e721f7312aaec6e2, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the reminder, company settings and price cap forms), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { addPriceCap, endPriceCap, saveCompanySettings, saveReminders } from "@/app/actions/settings";
   import { AmountField } from "@/components/crm/finance-forms";
   import { CodeSelect, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";

   /** Which reminders the signed-in user receives. A new user receives them all. */
   export function RemindersForm({ choices }: { choices: { kind: ReminderKind; on: boolean }[] }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveReminders, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("reminders")} className="flex flex-col gap-4">
         <input type="hidden" name="locale" value={locale} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-col gap-3">
           {choices.map(({ kind, on }) => (
             <label key={kind} className="flex items-center gap-2 text-sm">
               <input type="checkbox" name="kind" value={kind} defaultChecked={on} className="size-4 shrink-0 accent-primary" />
               {t(`reminder.${kind}`)}
             </label>
           ))}
         </div>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("save")}
         </Button>
       </form>
     );
   }

   export type CompanyValues = { logo: string; licenceNumber: string; expiryDays: number[]; paymentDays: number; quotationDays: number };

   /** What branded documents carry and when the company's reminders are sent (MANAGE_TENANT_SETTINGS). */
   export function CompanyForm({ values, logos }: { values: CompanyValues; logos: { id: string; title: string }[] }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveCompanySettings, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("companySettings")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="logo">{t("logo")}</FieldLabel>
             <NativeSelect id="logo" name="logo" defaultValue={v?.logo ?? values.logo} className="w-full" aria-describedby="logo-hint">
               <NativeSelectOption value="">{t("logoNone")}</NativeSelectOption>
               {values.logo === "current" ? <NativeSelectOption value="current">{t("logoCurrent")}</NativeSelectOption> : null}
               {logos.map(({ id, title }) => (
                 <NativeSelectOption key={id} value={id}>
                   {title}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
             <FieldDescription id="logo-hint">{t("logoHint")}</FieldDescription>
           </Field>
           <Field>
             <FieldLabel htmlFor="licenceNumber">{t("licence")}</FieldLabel>
             <Input id="licenceNumber" name="licenceNumber" maxLength={100} autoComplete="off" dir="auto" defaultValue={v?.licenceNumber ?? values.licenceNumber} />
           </Field>
           <Field>
             <FieldLabel htmlFor="expiryDays">{t("expiryDays")}</FieldLabel>
             <Input id="expiryDays" name="expiryDays" required maxLength={40} inputMode="text" autoComplete="off" dir="ltr" defaultValue={v?.expiryDays ?? values.expiryDays.join(", ")} aria-describedby="expiryDays-hint" />
             <FieldDescription id="expiryDays-hint">{t("expiryDaysHint")}</FieldDescription>
           </Field>
           <div className="grid gap-4 sm:grid-cols-2">
             {(
               [
                 ["paymentDays", 90],
                 ["quotationDays", 30],
               ] as const
             ).map(([name, max]) => (
               <Field key={name}>
                 <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
                 <Input id={name} name={name} type="number" required min={1} max={max} step={1} inputMode="numeric" dir="ltr" defaultValue={v?.[name] ?? values[name]} />
               </Field>
             ))}
           </div>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("save")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** A Hajj or Umrah price cap: the highest price of a category in a season, and the official source it comes from. */
   export function PriceCapForm({ categories, currency }: { categories: string[]; currency: string }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addPriceCap, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("capAdd")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <CodeSelect id="cap-service" name="service" label={t("capService")} group="serviceType" codes={[...PILGRIMAGE_SERVICES]} required value={v?.service} />
             <CodeSelect id="cap-category" name="category" label={t("capCategory")} group="pilgrimageCategory" codes={categories} required value={v?.category} />
             <Field>
               <FieldLabel htmlFor="cap-season">{t("capSeason")}</FieldLabel>
               <Input id="cap-season" name="season" maxLength={60} required autoComplete="off" defaultValue={v?.season} />
             </Field>
             <AmountField id="cap-amount" name="amount" label={t("capAmountIn", { currency })} value={v?.amount} />
             <Field>
               <FieldLabel htmlFor="cap-from">{t("capFrom")}</FieldLabel>
               <Input id="cap-from" name="from" type="date" dir="ltr" required defaultValue={v?.from} />
             </Field>
             <Field>
               <FieldLabel htmlFor="cap-to">{t("capTo")}</FieldLabel>
               <Input id="cap-to" name="to" type="date" dir="ltr" required defaultValue={v?.to} />
             </Field>
           </div>
           <Field>
             <FieldLabel htmlFor="cap-source">{t("capSource")}</FieldLabel>
             <Input id="cap-source" name="source" maxLength={300} required autoComplete="off" defaultValue={v?.source} aria-describedby="cap-source-hint" />
             <FieldDescription id="cap-source-hint">{t("capSourceHint")}</FieldDescription>
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("capAdd")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** Switches one price cap off; the cap stays in the records. */
   export function PriceCapEnd({ capId, label }: { capId: string; label: string }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(endPriceCap, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="capId" value={capId} />
         <WriteAlert error={state?.error} />
         <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
           {pending ? c("pending") : t("capEnd")}
         </Button>
       </form>
     );
   }
   ```

   The resulting file's Git blob is ee119ad6cb904560833bfd43e721f7312aaec6e2.

78. Check whether `apps/web/src/components/crm/step-nav.tsx` contains `export function StepNav({`; if so record Already Applied when its Git blob is 656216a156c084b39a169b11ad0403fce1ab521e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the previous and next period links), and change nothing else:

   ```text
   import { ChevronLeft, ChevronRight, Download } from "lucide-react";
   import { PrintButton } from "@/components/app/print-button";
   import { buttonVariants } from "@/components/ui/button";
   import { Link } from "@/i18n/navigation";
   import { cn } from "cn";

   type Step = { href: { pathname: string; query: Record<string, string> }; label: string };

   /**
    * One period at a time as plain links (a month, a day): back, forward and "now", then the page's export and print.
    * A missing `prev` or `next` is the edge of the calendar the app accepts.
    */
   export function StepNav({
     label,
     prev,
     next,
     home,
     exportFile,
     print,
   }: {
     label: string;
     prev: Step | null;
     next: Step | null;
     home: Step;
     exportFile?: { href: string; label: string };
     print: string;
   }) {
     const arrow = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));
     return (
       <nav aria-label={label} data-print="hide" className="flex flex-wrap items-center gap-2">
         {prev ? (
           <Link href={prev.href} aria-label={prev.label} className={arrow}>
             <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
           </Link>
         ) : null}
         {next ? (
           <Link href={next.href} aria-label={next.label} className={arrow}>
             <ChevronRight aria-hidden className="rtl:-scale-x-100" />
           </Link>
         ) : null}
         <Link href={home.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
           {home.label}
         </Link>
         <div className="ms-auto flex flex-wrap gap-2">
           {exportFile ? (
             <a href={exportFile.href} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
               <Download aria-hidden />
               {exportFile.label}
             </a>
           ) : null}
           <PrintButton label={print} />
         </div>
       </nav>
     );
   }
   ```

   The resulting file's Git blob is 656216a156c084b39a169b11ad0403fce1ab521e.

79. Check whether `apps/web/src/components/crm/visa-board.tsx` contains `export async function VisaBoard({ locale, rows }: { locale: string; rows: Awaited<ReturnType<typeof getVisaBoard>> }) {`; if so record Already Applied when its Git blob is 6972ec8bb60c793d986a3fba724c6548d1ac92ff, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the visa board), and change nothing else:

   ```text
   import { Stamp } from "lucide-react";
   import { getFormatter, getTranslations } from "next-intl/server";
   import { codeLabel, Empty, Ltr } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   import { Badge } from "@/components/ui/badge";
   import { Link } from "@/i18n/navigation";
   import { countryName } from "@/lib/countries";
   import type { getVisaBoard } from "@/lib/crm";

   const COLUMNS = ["to_submit", "submitted", "issued", "expired"] as const;

   /** Every visa application by its stage, as cards: the traveller, the visa, the trip and how long it has waited. */
   export async function VisaBoard({ locale, rows }: { locale: string; rows: Awaited<ReturnType<typeof getVisaBoard>> }) {
     const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
     if (rows.length === 0) return <Empty icon={Stamp}>{t("visa.empty")}</Empty>;
     return (
       <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
         {COLUMNS.map((column) => {
           const cards = rows.filter((r) => r.board_status === column);
           return (
             <section key={column} aria-labelledby={`visa-${column}`} data-testid="visa-column" className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
               <h2 id={`visa-${column}`} className="flex items-center justify-between gap-2 px-1 text-sm font-semibold">
                 {t(`visa.status.${column}`)}
                 <Badge variant="secondary">{format.number(cards.length)}</Badge>
               </h2>
               {cards.length === 0 ? <p className="px-1 py-2 text-sm text-muted-foreground">{t("visa.none")}</p> : null}
               <ul className="flex flex-col gap-2">
                 {cards.map((r) => (
                   <li key={r.visa_application_id} data-testid="visa-card" className="flex flex-col gap-1.5 surface p-3 text-sm">
                     <bdi className="font-medium">{r.passenger_name ?? t("visa.noTraveller")}</bdi>
                     <span className="text-muted-foreground">
                       {[codeLabel(crm, "visaType", r.visa_type_code), r.destination_country_code ? countryName(locale, r.destination_country_code) : null].filter(Boolean).join(" · ")}
                     </span>
                     <Link href={`/app/bookings/${r.booking_id}`} className="w-fit font-medium underline-offset-4 hover:text-mod hover:underline">
                       <Ltr>{r.booking_reference}</Ltr>
                     </Link>
                     <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                       {r.travel_start_date ? (
                         <span>
                           {t("visa.travels")} <Day value={r.travel_start_date} format={format} />
                         </span>
                       ) : null}
                       {r.expires_on ? (
                         <span>
                           {t("visa.expires")} <Day value={r.expires_on} format={format} />
                         </span>
                       ) : null}
                       {r.days_waiting != null ? <span>{t("visa.waiting", { count: Number(r.days_waiting) })}</span> : null}
                     </span>
                   </li>
                 ))}
               </ul>
             </section>
           );
         })}
       </div>
     );
   }
   ```

   The resulting file's Git blob is 6972ec8bb60c793d986a3fba724c6548d1ac92ff.

80. Check whether `apps/web/src/components/crm/whatsapp-menu.tsx` contains `export type WhatsAppGroup = { language: string; label: string; items: { key: string; label: string; href: string }[] };`; if so record Already Applied when its Git blob is 40d0c160603767095f0f67c1798b83615d21cf70, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the WhatsApp message menu), and change nothing else:

   ```text
   "use client";

   import { MessageCircle } from "lucide-react";
   import { Fragment } from "react";
   import { Button } from "@/components/ui/button";
   import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

   export type WhatsAppGroup = { language: string; label: string; items: { key: string; label: string; href: string }[] };

   /** The saved texts of each language as links that open WhatsApp in a new tab with the text written, never sent. */
   export function WhatsAppMenu({ label, groups }: { label: string; groups: WhatsAppGroup[] }) {
     return (
       <DropdownMenu>
         <DropdownMenuTrigger asChild>
           <Button type="button" variant="outline" data-print="hide" data-testid="whatsapp">
             <MessageCircle aria-hidden />
             {label}
           </Button>
         </DropdownMenuTrigger>
         <DropdownMenuContent align="start" className="max-w-72 min-w-56">
           {groups.map((group, i) => (
             <Fragment key={group.language}>
               {i > 0 ? <DropdownMenuSeparator /> : null}
               <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
               {group.items.map((item) => (
                 <DropdownMenuItem key={item.key} asChild>
                   <a href={item.href} target="_blank" rel="noopener noreferrer">
                     {item.label}
                   </a>
                 </DropdownMenuItem>
               ))}
             </Fragment>
           ))}
         </DropdownMenuContent>
       </DropdownMenu>
     );
   }
   ```

   The resulting file's Git blob is 40d0c160603767095f0f67c1798b83615d21cf70.

81. Check whether `apps/web/src/components/crm/whatsapp.tsx` contains `export type WhatsAppMessage = { [K in keyof Texts]: readonly [K, Texts[K]] }[keyof Texts];`; if so record Already Applied when its Git blob is ebc17f5f331bd1650f8b03897388207c56a0ed81, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the WhatsApp links with their message texts), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { WhatsAppMenu } from "@/components/crm/whatsapp-menu";
   import { getMemberships, getStaff } from "@/lib/dal";
   import { whatsappLink } from "@/lib/whatsapp";

   /** The saved texts (messages WhatsApp.text) and what each needs besides the sender and the company. */
   type Texts = { hello: { name: string }; birthday: { name: string }; followUp: { name: string }; confirmed: { name: string; reference: string }; payment: { name: string; reference: string }; documents: { name: string; reference: string }; departure: { name: string; reference: string } };
   export type WhatsAppMessage = { [K in keyof Texts]: readonly [K, Texts[K]] }[keyof Texts];

   /** Arabic first: most customers write it. */
   const LANGUAGES = ["ar", "en"] as const;

   /**
    * WhatsApp click-to-chat (W1): each saved text in Arabic and in English, whatever language the app shows. Nothing is
    * sent by the app: WhatsApp opens on the staff member's own account and they press send. No menu without a usable number.
    */
   export async function WhatsApp({ locale, phone, messages }: { locale: string; phone: string | null | undefined; messages: WhatsAppMessage[] }) {
     if (!whatsappLink(phone, "")) return null;
     const [t, staff, memberships] = await Promise.all([getTranslations({ locale, namespace: "WhatsApp" }), getStaff(), getMemberships()]);
     const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
     const groups = await Promise.all(
       LANGUAGES.map(async (language) => {
         const text = await getTranslations({ locale: language, namespace: "WhatsApp.text" });
         return {
           language,
           label: t(`language.${language}`),
           items: messages.map(([key, values]) => ({
             key,
             label: t(`template.${key}`),
             href: whatsappLink(phone, text(key, { ...values, reference: "reference" in values ? values.reference : "", sender: staff?.full_name ?? "", company })) ?? "",
           })),
         };
       }),
     );
     return <WhatsAppMenu label={t("open")} groups={groups} />;
   }
   ```

   The resulting file's Git blob is ebc17f5f331bd1650f8b03897388207c56a0ed81.

82. Check whether `apps/web/src/lib/amount-words.test.ts` contains `describe("amountInWords", () => {`; if so record Already Applied when its Git blob is 1b9e71b452a0c974ec23795877bbc01565826765, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the amount in words unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { amountInWords } from "./amount-words";

   describe("amountInWords", () => {
     it.each([
       [0, "EGP", "Zero Egyptian pounds only", "فقط صفر جنيه مصري لا غير"],
       [1, "EGP", "One Egyptian pound only", "فقط جنيه مصري واحد لا غير"],
       [2, "EGP", "Two Egyptian pounds only", "فقط جنيهان مصريان لا غير"],
       [3, "EGP", "Three Egyptian pounds only", "فقط ثلاثة جنيهات مصرية لا غير"],
       [11, "EGP", "Eleven Egyptian pounds only", "فقط أحد عشر جنيهًا مصريًا لا غير"],
       [25, "EGP", "Twenty-five Egyptian pounds only", "فقط خمسة وعشرون جنيهًا مصريًا لا غير"],
       [100, "EGP", "One hundred Egyptian pounds only", "فقط مائة جنيه مصري لا غير"],
       [200, "EGP", "Two hundred Egyptian pounds only", "فقط مائتا جنيه مصري لا غير"],
       [2000, "EGP", "Two thousand Egyptian pounds only", "فقط ألفا جنيه مصري لا غير"],
       [2200, "EGP", "Two thousand two hundred Egyptian pounds only", "فقط ألفان ومائتا جنيه مصري لا غير"],
       [12500.5, "EGP", "Twelve thousand five hundred Egyptian pounds and fifty piastres only", "فقط اثنا عشر ألفًا وخمسمائة جنيه مصري وخمسون قرشًا لا غير"],
       [200000, "EGP", "Two hundred thousand Egyptian pounds only", "فقط مائتا ألف جنيه مصري لا غير"],
       [3000115, "EGP", "Three million one hundred and fifteen Egyptian pounds only", "فقط ثلاثة ملايين ومائة وخمسة عشر جنيهًا مصريًا لا غير"],
       [13, "TRY", "Thirteen Turkish liras only", "فقط ثلاث عشرة ليرة تركية لا غير"],
       [21, "INR", "Twenty-one Indian rupees only", "فقط إحدى وعشرون روبية هندية لا غير"],
       [5.125, "KWD", "Five Kuwaiti dinars and one hundred and twenty-five fils only", "فقط خمسة دنانير كويتية ومائة وخمسة وعشرون فلسًا لا غير"],
       [0.05, "SAR", "Five halalas only", "فقط خمس هللات لا غير"],
       [1500, "JPY", "One thousand five hundred Japanese yen only", "فقط ألف وخمسمائة ين ياباني لا غير"],
     ])("writes %s %s", (amount, code, en, ar) => expect(amountInWords(amount, code)).toEqual({ en, ar }));

     it("rounds to the currency's own smallest unit", () => {
       expect(amountInWords(1.999, "USD")?.en).toBe("Two US dollars only");
       expect(amountInWords(0.1 + 0.2, "USD")?.en).toBe("Thirty cents only");
     });

     it.each([
       [10, "XYZ"],
       [10, null],
       [-1, "EGP"],
       [1e12, "EGP"],
       [Number.NaN, "EGP"],
     ])("writes nothing for %s %s", (amount, code) => expect(amountInWords(amount, code)).toBeNull());
   });
   ```

   The resulting file's Git blob is 1b9e71b452a0c974ec23795877bbc01565826765.

83. Check whether `apps/web/src/lib/amount-words.ts` contains `function groups(value: number) {`; if so record Already Applied when its Git blob is 06a669f6421d6796481200082e5e2f1c8b7fe48b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the amount in words), and change nothing else:

   ```text
   /*
    * A money amount in words, as an Egyptian quotation, invoice or receipt ends ("Only ... " / "فقط ... لا غير"). The
    * Arabic follows the counted noun: one and two carry no number, 3 to 10 take the plural, 11 to 99 the accusative
    * singular, a round hundred or thousand the singular.
    */

   const EN_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
   const EN_TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
   const EN_SCALES = ["", "thousand", "million", "billion"];

   /** 0 to 999 billion and more: anything the scales cannot name is not written in words. */
   const LIMIT = 1e12;

   /** The number's groups of three digits, lowest first. */
   function groups(value: number) {
     const parts: number[] = [];
     for (let rest = value; rest > 0; rest = Math.floor(rest / 1000)) parts.push(rest % 1000);
     return parts;
   }

   function englishGroup(value: number): string {
     const hundreds = Math.floor(value / 100);
     const rest = value % 100;
     const tail = rest < 20 ? EN_ONES[rest] : EN_TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${EN_ONES[rest % 10]}` : "");
     return [hundreds ? `${EN_ONES[hundreds]} hundred` : "", rest ? tail : ""].filter(Boolean).join(" and ");
   }

   function english(value: number) {
     if (value === 0) return EN_ONES[0];
     return groups(value)
       .map((part, scale) => (part ? `${englishGroup(part)} ${EN_SCALES[scale]}`.trim() : ""))
       .filter(Boolean)
       .reverse()
       .join(" ");
   }

   /** An Arabic noun as it is counted: one, two, three to ten, eleven to ninety-nine; and whether it is feminine. */
   type Noun = { one: string; two: string; few: string; many: string; feminine?: true };

   const AR_MASCULINE = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
   const AR_FEMININE = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثمان", "تسع", "عشر"];
   const AR_TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
   const AR_HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
   const AR_SCALES: Noun[] = [
     { one: "ألف", two: "ألفان", few: "آلاف", many: "ألفًا" },
     { one: "مليون", two: "مليونان", few: "ملايين", many: "مليونًا" },
     { one: "مليار", two: "ملياران", few: "مليارات", many: "مليارًا" },
   ];

   function arabicBelowHundred(value: number, feminine = false) {
     const ones = feminine ? AR_FEMININE : AR_MASCULINE;
     if (value <= 10) return ones[value];
     if (value === 11) return feminine ? "إحدى عشرة" : "أحد عشر";
     if (value === 12) return feminine ? "اثنتا عشرة" : "اثنا عشر";
     if (value < 20) return `${ones[value - 10]} ${feminine ? "عشرة" : "عشر"}`;
     const unit = value % 10;
     const first = unit === 1 && feminine ? "إحدى" : ones[unit];
     return [first, AR_TENS[Math.floor(value / 10)]].filter(Boolean).join(" و");
   }

   /** A dual followed straight by its noun loses its last letter: "مائتا جنيه", not "مائتان جنيه". */
   const beforeNoun = (words: string) => words.replace(/(مائت|ألف|مليون|مليار)ان$/, "$1ا");

   /** A whole number and its noun: "ثلاثة آلاف وخمسمائة جنيه مصري". */
   function arabic(value: number, noun: Noun): string {
     if (value === 0) return `صفر ${noun.one}`;
     if (value === 1) return `${noun.one} ${noun.feminine ? "واحدة" : "واحد"}`;
     if (value === 2) return noun.two;
     const parts = groups(value)
       .map((part, scale) => {
         if (part === 0) return "";
         if (scale === 0) return arabicGroup(part, noun.feminine);
         const name = AR_SCALES[scale - 1];
         return part === 1 ? name.one : part === 2 ? name.two : `${beforeNoun(arabicGroup(part))} ${counted(part, name)}`;
       })
       .filter(Boolean)
       .reverse();
     return `${beforeNoun(parts.join(" و"))} ${counted(value, noun)}`;
   }

   function arabicGroup(value: number, feminine?: boolean) {
     return [AR_HUNDREDS[Math.floor(value / 100)], arabicBelowHundred(value % 100, feminine)].filter(Boolean).join(" و");
   }

   /** The form a noun takes after its number: the last two digits decide. */
   function counted(value: number, noun: Noun) {
     const last = value % 100;
     return last >= 3 && last <= 10 ? noun.few : last >= 11 ? noun.many : noun.one;
   }

   /** A masculine Arabic noun with its nationality: "جنيه مصري", "جنيهان مصريان", "جنيهات مصرية", "جنيهًا مصريًا". */
   const masculine = (one: string, few: string, of = ""): Noun => ({
     one: of ? `${one} ${of}` : one,
     two: of ? `${one}ان ${of}ان` : `${one}ان`,
     few: of ? `${few} ${of}ة` : few,
     many: of ? `${one}ًا ${of}ًا` : `${one}ًا`,
   });

   /** A feminine one, given without its last letter: "لير" and "تركي" make "ليرة تركية", "ليرتان تركيتان". */
   const feminine = (stem: string, of = ""): Noun => ({
     one: of ? `${stem}ة ${of}ة` : `${stem}ة`,
     two: of ? `${stem}تان ${of}تان` : `${stem}تان`,
     few: of ? `${stem}ات ${of}ة` : `${stem}ات`,
     many: of ? `${stem}ة ${of}ة` : `${stem}ة`,
     feminine: true,
   });

   type Currency = { en: [one: string, many: string]; enMinor: [one: string, many: string]; ar: Noun; arMinor: Noun; decimals?: 0 | 3 };

   const dollar = (en: string, ar: string): Currency => ({
     en: [`${en} dollar`, `${en} dollars`],
     enMinor: ["cent", "cents"],
     ar: masculine("دولار", "دولارات", ar),
     arMinor: masculine("سنت", "سنتات"),
   });
   const fils = masculine("فلس", "فلوس");
   const dinar = (en: string, ar: string): Currency => ({
     en: [`${en} dinar`, `${en} dinars`],
     enMinor: ["fils", "fils"],
     ar: masculine("دينار", "دنانير", ar),
     arMinor: fils,
     decimals: 3,
   });
   const piastre = masculine("قرش", "قروش");

   /** Every currency the database's list holds (public.currencies). */
   const CURRENCIES: Record<string, Currency> = {
     EGP: { en: ["Egyptian pound", "Egyptian pounds"], enMinor: ["piastre", "piastres"], ar: masculine("جنيه", "جنيهات", "مصري"), arMinor: piastre },
     SAR: { en: ["Saudi riyal", "Saudi riyals"], enMinor: ["halala", "halalas"], ar: masculine("ريال", "ريالات", "سعودي"), arMinor: feminine("هلل") },
     AED: { en: ["UAE dirham", "UAE dirhams"], enMinor: ["fils", "fils"], ar: masculine("درهم", "دراهم", "إماراتي"), arMinor: fils },
     QAR: { en: ["Qatari riyal", "Qatari riyals"], enMinor: ["dirham", "dirhams"], ar: masculine("ريال", "ريالات", "قطري"), arMinor: masculine("درهم", "دراهم") },
     OMR: { en: ["Omani rial", "Omani rials"], enMinor: ["baisa", "baisas"], ar: masculine("ريال", "ريالات", "عماني"), arMinor: feminine("بيس"), decimals: 3 },
     KWD: dinar("Kuwaiti", "كويتي"),
     BHD: dinar("Bahraini", "بحريني"),
     JOD: dinar("Jordanian", "أردني"),
     USD: dollar("US", "أمريكي"),
     AUD: dollar("Australian", "أسترالي"),
     CAD: dollar("Canadian", "كندي"),
     EUR: {
       en: ["euro", "euros"],
       enMinor: ["cent", "cents"],
       ar: { one: "يورو", two: "اثنان يورو", few: "يورو", many: "يورو" },
       arMinor: masculine("سنت", "سنتات"),
     },
     GBP: { en: ["pound sterling", "pounds sterling"], enMinor: ["penny", "pence"], ar: masculine("جنيه", "جنيهات", "إسترليني"), arMinor: masculine("بنس", "بنسات") },
     CHF: { en: ["Swiss franc", "Swiss francs"], enMinor: ["centime", "centimes"], ar: masculine("فرنك", "فرنكات", "سويسري"), arMinor: masculine("سنتيم", "سنتيمات") },
     CNY: { en: ["Chinese yuan", "Chinese yuan"], enMinor: ["fen", "fen"], ar: masculine("يوان", "يوانات", "صيني"), arMinor: masculine("فن", "فنات") },
     INR: { en: ["Indian rupee", "Indian rupees"], enMinor: ["paisa", "paise"], ar: feminine("روبي", "هندي"), arMinor: feminine("بيس") },
     JPY: { en: ["Japanese yen", "Japanese yen"], enMinor: ["sen", "sen"], ar: masculine("ين", "ينات", "ياباني"), arMinor: masculine("سن", "سنات"), decimals: 0 },
     TRY: { en: ["Turkish lira", "Turkish liras"], enMinor: ["kurus", "kurus"], ar: feminine("لير", "تركي"), arMinor: piastre },
   };

   /**
    * The amount in words in both languages, or null for a currency this list does not name, a negative amount or one past
    * the scales: the printed figure then stands alone, never beside wrong words.
    */
   export function amountInWords(amount: number, code: string | null | undefined): { en: string; ar: string } | null {
     const currency = code ? CURRENCIES[code] : undefined;
     if (!currency || !Number.isFinite(amount) || amount < 0 || amount >= LIMIT) return null;
     const unit = 10 ** (currency.decimals ?? 2);
     const total = Math.round(amount * unit);
     const major = Math.floor(total / unit);
     const minor = total % unit;
     const [first, ...rest] = [
       ...(major || !minor ? [`${english(major)} ${currency.en[major === 1 ? 0 : 1]}`] : []),
       ...(minor ? [`${english(minor)} ${currency.enMinor[minor === 1 ? 0 : 1]}`] : []),
     ].join(" and ");
     return {
       en: `${first.toUpperCase()}${rest.join("")} only`,
       ar: `فقط ${[...(major || !minor ? [arabic(major, currency.ar)] : []), ...(minor ? [arabic(minor, currency.arMinor)] : [])].join(" و")} لا غير`,
     };
   }
   ```

   The resulting file's Git blob is 06a669f6421d6796481200082e5e2f1c8b7fe48b.

84. Check whether `apps/web/src/lib/app-icon.tsx` contains `export function appIcon(size: number, { rounded = false, scale = 1 } = {}) {`; if so record Already Applied when its Git blob is 0aade25838c4e764f3f65b7f6623385d51a8a27a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the app icon drawn in code), and change nothing else:

   ```text
   import { ImageResponse } from "next/og";

   /** The product mark of `src/app/icon.svg` as a square PNG. The ring keeps the share of the 32-unit drawing times `scale`. */
   export function appIcon(size: number, { rounded = false, scale = 1 } = {}) {
     const unit = (size / 32) * scale;
     return new ImageResponse(
       <div
         style={{
           display: "flex",
           alignItems: "center",
           justifyContent: "center",
           width: "100%",
           height: "100%",
           background: "#1e293b",
           borderRadius: rounded ? (size * 7) / 32 : 0,
         }}
       >
         <div style={{ width: 19.5 * unit, height: 19.5 * unit, border: `${3.5 * unit}px solid #f8fafc`, borderRadius: "50%" }} />
       </div>,
       { width: size, height: size },
     );
   }
   ```

   The resulting file's Git blob is 0aade25838c4e764f3f65b7f6623385d51a8a27a.

85. Check whether `apps/web/src/lib/csv-export.ts` contains `export async function exportCaller(request: Request, raw: string) {`; if so record Already Applied when its Git blob is 2f4bdba74191fa05cf9ec330f9219c248aaffb71, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the shared parts of every CSV export), and change nothing else:

   ```text
   import "server-only";
   import { routing } from "@/i18n/routing";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { toCsv } from "@/lib/sales";

   /*
    * What every CSV route shares. An export runs the page's own read as the signed-in user, so the file holds what the
    * page shows; nothing is cached, because the next caller may hold other keys.
    */

   const NO_STORE = { "Cache-Control": "no-store" } as const;

   /** The route's locale, the caller's permission keys and its query as plain values; a visitor who is not staff is sent to sign in. */
   export async function exportCaller(request: Request, raw: string) {
     const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
     await requireStaff(locale);
     return { locale, keys: await getPermissionKeys(), query: Object.fromEntries(new URL(request.url).searchParams) as Record<string, string | undefined> };
   }

   /** No file, and why: the caller lacks the key (403) or the record is not theirs to see (404). */
   export const noExport = (reason: string, status: 403 | 404 = 403) => new Response(reason, { status, headers: NO_STORE });

   export const csvFile = (name: string, ...content: Parameters<typeof toCsv>) =>
     new Response(toCsv(...content), {
       headers: { ...NO_STORE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` },
     });

   const CAIRO = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" });

   /** A moment as the agency's clock reads it, in the form a spreadsheet takes as a date: 2026-12-21 14:05. */
   export const cairoTime = (value: string | null | undefined) => (value ? CAIRO.format(new Date(value)) : null);
   ```

   The resulting file's Git blob is 2f4bdba74191fa05cf9ec330f9219c248aaffb71.

86. Check whether `apps/web/src/lib/instalments.test.ts` contains `describe("an instalment plan", () => {`; if so record Already Applied when its Git blob is 0e1d7e55932d8ff972700b4ce5281e8ad5bcf6b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the instalment split unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { agencyKeeps, leftToPlan, splitEvenly } from "@/lib/instalments";

   describe("an instalment plan", () => {
     it("splits a price into equal monthly parts that add up to it exactly", () => {
       const rows = splitEvenly(100, 3, "2025-12-21");
       expect(rows).toEqual([
         { dueDate: "2025-12-21", amount: "33.33" },
         { dueDate: "2026-01-21", amount: "33.33" },
         { dueDate: "2026-02-21", amount: "33.34" },
       ]);
       expect(leftToPlan(100, rows)).toBe(0);
       expect(leftToPlan(19999.99, splitEvenly(19999.99, 7, "2026-01-01"))).toBe(0);
     });
     it("keeps to a shorter month's last day without drifting, and never repeats a date", () => {
       expect(splitEvenly(400, 4, "2026-01-31").map((r) => r.dueDate)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
       expect(new Set(splitEvenly(6000, 60, "2026-01-31").map((r) => r.dueDate)).size).toBe(60);
     });
     it("says what is left, or how far over the price the rows are", () => {
       expect(leftToPlan(0.3, [{ dueDate: "", amount: "0.1" }, { dueDate: "", amount: "" }])).toBe(0.2);
       expect(leftToPlan(50, [{ dueDate: "", amount: "60.05" }, { dueDate: "", amount: "x" }])).toBe(-10.05);
     });
   });

   describe("a cancelled service", () => {
     it("is a fee kept when above zero and a loss below it", () => {
       expect(agencyKeeps({ selling: 1000, cost: 800, customerRefund: 700, supplierRefund: 600 })).toBe(100);
       expect(agencyKeeps({ selling: 1000, cost: 800, customerRefund: 1000, supplierRefund: 600 })).toBe(-200);
       expect(agencyKeeps({ selling: 0.3, cost: 0.1, customerRefund: 0, supplierRefund: 0 })).toBe(0.2);
     });
   });
   ```

   The resulting file's Git blob is 0e1d7e55932d8ff972700b4ce5281e8ad5bcf6b9.

87. Check whether `apps/web/src/lib/instalments.ts` contains `export type Instalment = { dueDate: string; amount: string };`; if so record Already Applied when its Git blob is d139bbf6775854cff88398d14b530325359cb318, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the instalment split), and change nothing else:

   ```text
   export type Instalment = { dueDate: string; amount: string };

   /** The most instalments create_instalment_plan takes. */
   export const MAX_INSTALMENTS = 60;

   const cents = (value: number) => Math.round(value * 100);

   /** The same day `months` later, or that month's last day when it is shorter (31 January, then 28 February). */
   function monthsLater(day: string, months: number) {
     const [year, month, date] = day.split("-").map(Number);
     const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
     return new Date(Date.UTC(year, month - 1 + months, Math.min(date, last))).toISOString().slice(0, 10);
   }

   /** `count` equal monthly instalments from `first` that add up to `total` exactly: the last one takes the odd cents. */
   export function splitEvenly(total: number, count: number, first: string): Instalment[] {
     const whole = cents(total);
     const share = Math.floor(whole / count);
     return Array.from({ length: count }, (_, i) => ({
       dueDate: monthsLater(first, i),
       amount: ((i === count - 1 ? whole - share * (count - 1) : share) / 100).toFixed(2),
     }));
   }

   /** What the instalments still leave of the price (below zero when they are over it); an amount not yet a number counts as nothing. */
   export function leftToPlan(total: number, rows: readonly Instalment[]) {
     return (cents(total) - rows.reduce((sum, row) => sum + (Number.isFinite(Number(row.amount)) ? cents(Number(row.amount)) : 0), 0)) / 100;
   }

   /** What the company keeps of a cancelled service: what it kept of the price less what the supplier kept of the cost. */
   export function agencyKeeps({ selling, cost, customerRefund, supplierRefund }: { selling: number; cost: number; customerRefund: number; supplierRefund: number }) {
     return (cents(selling) - cents(customerRefund) - (cents(cost) - cents(supplierRefund))) / 100;
   }
   ```

   The resulting file's Git blob is d139bbf6775854cff88398d14b530325359cb318.

88. Check whether `apps/web/src/lib/setup.test.ts` contains `describe("setupSteps", () => {`; if so record Already Applied when its Git blob is 1de655c2c324859f6cf532e6dcb4afc2d1541af5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the setup steps unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { setupSteps } from "@/lib/setup";

   const MODULES = ["Organization", "Booking", "CRM"];
   const KEYS = new Set(["MANAGE_TENANT_SETTINGS", "CREATE_CUSTOMER"]);
   const FULL = { branches: 1, staff: 2, suppliers: 1, caps: 1, customers: 1, quotations: 1 };

   describe("setupSteps", () => {
     it("lists every step for a new company, and one person is not a team yet", () => {
       const steps = setupSteps({ branches: 0, staff: 1, suppliers: 0, caps: 0, customers: 0, quotations: 0 }, MODULES, KEYS);
       expect(steps.map((s) => s.id)).toEqual(["branches", "staff", "suppliers", "caps", "customers", "quotations"]);
       expect(steps.some((s) => s.done)).toBe(false);
     });
     it("goes away once the needed steps are done, with or without price caps", () => {
       expect(setupSteps(FULL, MODULES, KEYS)).toEqual([]);
       expect(setupSteps({ ...FULL, caps: 0 }, MODULES, KEYS)).toEqual([]);
     });
     it("leaves out a step whose screen the caller cannot use", () => {
       const steps = setupSteps({ ...FULL, branches: 0 }, ["Organization"], new Set());
       expect(steps.map((s) => s.id)).toEqual(["branches", "staff"]);
     });
     it("leaves out a count that could not be read instead of calling it undone", () => {
       expect(setupSteps({ ...FULL, suppliers: null }, MODULES, KEYS)).toEqual([]);
       expect(setupSteps({ ...FULL, suppliers: null, customers: 0 }, MODULES, KEYS).map((s) => s.id)).not.toContain("suppliers");
     });
   });
   ```

   The resulting file's Git blob is 1de655c2c324859f6cf532e6dcb4afc2d1541af5.

89. Check whether `apps/web/src/lib/setup.ts` contains `export type SetupCounts = Record<"branches" | "staff" | "suppliers" | "caps" | "customers" | "quotations", number | null>;`; if so record Already Applied when its Git blob is f64d5343bd8b1b1b6a20d15faf7d3bbe5d9c5bb7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the setup steps of a new company in one list), and change nothing else:

   ```text
   export type SetupCounts = Record<"branches" | "staff" | "suppliers" | "caps" | "customers" | "quotations", number | null>;

   type SetupStep = { id: keyof SetupCounts; href: string; done: boolean; optional: boolean };

   /** Each first step: what must be there for it to be done, and the module and permission its screen asks for. */
   const STEPS: readonly { id: keyof SetupCounts; href: string; need: number; module: string; key?: string; optional?: boolean }[] = [
     { id: "branches", href: "/app/admin/branches", need: 1, module: "Organization" },
     { id: "staff", href: "/app/admin/users", need: 2, module: "Organization" },
     { id: "suppliers", href: "/app/suppliers", need: 1, module: "Booking" },
     // Only a company that sells Hajj or Umrah needs price caps, so this step never holds the checklist open.
     { id: "caps", href: "/app/settings#price-caps-heading", need: 1, module: "Organization", key: "MANAGE_TENANT_SETTINGS", optional: true },
     { id: "customers", href: "/app/import?type=customers", need: 1, module: "CRM", key: "CREATE_CUSTOMER" },
     { id: "quotations", href: "/app/quotations", need: 1, module: "CRM" },
   ];

   /**
    * The first steps the caller can take, each ticked by what the company already has. Empty once every step that is not
    * optional is done, and a count that could not be read (null) leaves its step out rather than calling it undone.
    */
   export function setupSteps(counts: SetupCounts, modules: readonly string[], keys: ReadonlySet<string>): SetupStep[] {
     const steps = STEPS.flatMap(({ id, href, need, module, key, optional = false }) => {
       const count = counts[id];
       return count === null || !modules.includes(module) || (key && !keys.has(key)) ? [] : [{ id, href, done: count >= need, optional }];
     });
     return steps.some((s) => !s.done && !s.optional) ? steps : [];
   }
   ```

   The resulting file's Git blob is f64d5343bd8b1b1b6a20d15faf7d3bbe5d9c5bb7.

90. Check whether `apps/web/src/lib/whatsapp.test.ts` contains `describe("whatsappNumber", () => {`; if so record Already Applied when its Git blob is 09a37c030982dffc0efd29f8e342a8d82df481e1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the WhatsApp link unit tests), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { whatsappLink, whatsappNumber } from "./whatsapp";

   describe("whatsappNumber", () => {
     it.each([
       ["+20 100 123 4567", "201001234567"],
       ["00201001234567", "201001234567"],
       ["01001234567", "201001234567"],
       ["010-0123-4567", "201001234567"],
       ["966501234567", "966501234567"],
       ["+44 7700 900123", "447700900123"],
     ])("reads %s", (typed, digits) => expect(whatsappNumber(typed)).toBe(digits));

     it.each([[null], [undefined], [""], ["call the office"], ["0225551234"], ["12345"], ["+0100123456"], ["1234567890123456"]])("refuses %s", (typed) =>
       expect(whatsappNumber(typed)).toBeNull(),
     );
   });

   describe("whatsappLink", () => {
     it("writes the text into the link and keeps it one value", () => {
       const link = whatsappLink("01001234567", "أهلا & welcome?\n#1");
       expect(link).toBe(`https://wa.me/201001234567?text=${encodeURIComponent("أهلا & welcome?\n#1")}`);
       expect(new URL(link ?? "").searchParams.get("text")).toBe("أهلا & welcome?\n#1");
     });
     it("is null without a number", () => expect(whatsappLink("n/a", "hello")).toBeNull());
   });
   ```

   The resulting file's Git blob is 09a37c030982dffc0efd29f8e342a8d82df481e1.

91. Check whether `apps/web/src/lib/whatsapp.ts` contains `export function whatsappNumber(phone: string | null | undefined) {`; if so record Already Applied when its Git blob is 57a040e63b1a17ec37db6d6c78b64628682a0ac6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the WhatsApp link), and change nothing else:

   ```text
   const INTERNATIONAL = /^[1-9]\d{7,14}$/;

   /**
    * The digits wa.me takes (country code, no plus, no leading zeros) from a phone number as staff type it, or null when it
    * is not one. An Egyptian mobile without its country code (01x) gets 20; any other local number is not guessed.
    */
   export function whatsappNumber(phone: string | null | undefined) {
     const typed = (phone ?? "").trim();
     let digits = typed.replace(/\D/g, "");
     if (digits.startsWith("00")) digits = digits.slice(2);
     else if (!typed.startsWith("+") && /^01\d{9}$/.test(digits)) digits = `20${digits.slice(1)}`;
     return INTERNATIONAL.test(digits) ? digits : null;
   }

   /** A click-to-chat link that opens WhatsApp with the text written and not sent: the sender reads it and presses send. */
   export function whatsappLink(phone: string | null | undefined, message: string) {
     const number = whatsappNumber(phone);
     return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
   }
   ```

   The resulting file's Git blob is 57a040e63b1a17ec37db6d6c78b64628682a0ac6.

92. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-367: Company screens for agenda, finance, marketing and settings.**` via the normal lifecycle.

## Acceptance Criteria

- [ ] Accepted content: the end-to-end staff accounts. `check: blob apps/web/e2e/staff.ts 461ca47d05512f3ba3be77ac2362b3038a9f02db`
- [ ] Accepted content: the menu and task counter end-to-end tests. `check: blob apps/web/e2e/tasks.spec.ts b98bccdb4c927eaa1116264c225aeeba303eb690`
- [ ] Accepted content: the Arabic messages of the new and changed screens. `check: blob apps/web/messages/ar.json e5d50b025201fae6964ca71d327eddd3eb5f0ff8`
- [ ] Accepted content: the English messages of the new and changed screens. `check: blob apps/web/messages/en.json 89c399209f72fa7586aa019bd55ea7f28c9fbfae`
- [ ] Accepted content: the local test accounts with the company screens reporter. `check: blob apps/web/scripts/local-fixture.mjs b348bdfb85682a2fc379d1fb041aa004a69f7bdf`
- [ ] Accepted content: the bookings screen of one record. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 02c40f2c4f1868eca7299e43981622d9df96ac4e`
- [ ] Accepted content: the bookings screen. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx d4c0d9df3dc8f173ee29d4cffeba89a158499bff`
- [ ] Accepted content: the customers screen of one record. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx 41e1f75c1a77ee457a604215501eeab10fc1a536`
- [ ] Accepted content: the customers screen. `check: blob apps/web/src/app/[locale]/app/customers/page.tsx c23ea037141b1f6fb08f811167dfa26faa903776`
- [ ] Accepted content: the invoices screen of one record. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx 11066a25603b2e9aa95cf91d6dad802c1b8176fe`
- [ ] Accepted content: the invoices screen. `check: blob apps/web/src/app/[locale]/app/invoices/page.tsx 6d24e96cfad2131b4d5a44200bb4aca856652069`
- [ ] Accepted content: the leads screen of one record. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6`
- [ ] Accepted content: the leads screen. `check: blob apps/web/src/app/[locale]/app/leads/page.tsx 8ec26a1b0931c126e80b76005313662698dc7413`
- [ ] Accepted content: the CSV export of My sales. `check: blob apps/web/src/app/[locale]/app/my-sales/export/route.ts fd85edc3c6af00f7a5f68ab9d1d2077149265c0d`
- [ ] Accepted content: the workspace with setup steps, today and the live figures. `check: blob apps/web/src/app/[locale]/app/page.tsx 8a7c43cd4c5e044a771c35d5819ebe92901b9873`
- [ ] Accepted content: the quotations screen of one record. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx e1e261fc3ba31d942ec11c8117ac6ea475619171`
- [ ] Accepted content: the quotations screen. `check: blob apps/web/src/app/[locale]/app/quotations/page.tsx 8fba9ef914d05d1e250924521375b1c95651f465`
- [ ] Accepted content: the refunds screen. `check: blob apps/web/src/app/[locale]/app/refunds/page.tsx 0caaafd81c98e35f330399e43ee469af1c8a9ee7`
- [ ] Accepted content: the account and company settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 004d45ebce3e4a4d81782d74562f988dfbf876b4`
- [ ] Accepted content: the statements screen. `check: blob apps/web/src/app/[locale]/app/statements/page.tsx c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640`
- [ ] Accepted content: the supplier payments screen. `check: blob apps/web/src/app/[locale]/app/supplier-payments/page.tsx e4d34d45207885088f334a306e888ea49d9d7ce4`
- [ ] Accepted content: the CSV export of the team sales. `check: blob apps/web/src/app/[locale]/app/team-sales/export/route.ts 01cd4abb4d9326507e3d18e8e1600c1e596647bf`
- [ ] Accepted content: the Team sales screen. `check: blob apps/web/src/app/[locale]/app/team-sales/page.tsx 3faf7b02c4f024ea444936166473cee39dd258ae`
- [ ] Accepted content: the page frame, naming the browser and home screen icons. `check: blob apps/web/src/app/[locale]/layout.tsx e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c`
- [ ] Accepted content: the CRM write actions. `check: blob apps/web/src/app/actions/crm.ts 2992068964c1479fcf741f6fd820cbbbecbe070b`
- [ ] Accepted content: the finance write actions. `check: blob apps/web/src/app/actions/finance.ts 6e53b4726553aed28f285435d4c356a586d327b0`
- [ ] Accepted content: the page frame. `check: blob apps/web/src/components/app/page.tsx f345b44f99fb458e7acad788ef78c31a04b1a47c`
- [ ] Accepted content: the menu groups and sections in one list. `check: blob apps/web/src/components/app/sections.ts e76b9390439f726e4d8eef8649c7c8d3aa4f15ce`
- [ ] Accepted content: the finance forms. `check: blob apps/web/src/components/crm/finance-forms.tsx dd3e27065e0541e85a772d35b27611a496ec7840`
- [ ] Accepted content: the finance lists. `check: blob apps/web/src/components/crm/finance-list.tsx 9d9017c075360a9bf975a97cded5bece0396d634`
- [ ] Accepted content: the period, export and print bar. `check: blob apps/web/src/components/crm/sales-period.tsx 180ea22ca9f4f0a05ba096b1c39b5405f0e0fa1a`
- [ ] Accepted content: the list search form with its export link. `check: blob apps/web/src/components/crm/search-form.tsx 117b36503be6b93fb71cdd640885d2d9d4833855`
- [ ] Accepted content: the CRM write forms. `check: blob apps/web/src/components/crm/write-forms.tsx 4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156`
- [ ] Accepted content: the menu component with a plain item. `check: blob apps/web/src/components/ui/dropdown-menu.tsx 37ab239396dd3cf988747e9048f977ef94a14418`
- [ ] Accepted content: the select component that keeps a refused value. `check: blob apps/web/src/components/ui/native-select.tsx 064e793c34a88fd0824310200cc07aa38266184c`
- [ ] Accepted content: the Arabic Help guide. `check: blob apps/web/src/help/ar.ts 06661ab788c94d1dc57672c5f6f892aea05f212b`
- [ ] Accepted content: the English Help guide. `check: blob apps/web/src/help/en.ts 5c9221b544f13ee21b439a0a0e20bee494efcd3a`
- [ ] Accepted content: the Help topics unit tests. `check: blob apps/web/src/help/guide.test.ts 6713cd993f180b1e55d7512ebd204b3744d87b7d`
- [ ] Accepted content: the form parser unit tests. `check: blob apps/web/src/lib/crm-forms.test.ts 01b8f365bfa846b451f326c087d9b2f1584c675f`
- [ ] Accepted content: the form parsers. `check: blob apps/web/src/lib/crm-forms.ts 129081ad8135dd1e3f424f62a27687eb9b7001d8`
- [ ] Accepted content: the page address parser unit tests. `check: blob apps/web/src/lib/crm-params.test.ts 15122ee7736986d52df39c9bba2575f1608b81a0`
- [ ] Accepted content: the page address parsers. `check: blob apps/web/src/lib/crm-params.ts 595c7ae44633376380f6704d4ef12ec92c2c639f`
- [ ] Accepted content: the CRM reads under row security. `check: blob apps/web/src/lib/crm.ts 2951896221135cd2ba40e5542d11d5898b273c5b`
- [ ] Accepted content: the sales totals unit tests. `check: blob apps/web/src/lib/sales.test.ts b35b02760ec0c03db3cf97d2f9489d51094a6d5b`
- [ ] Accepted content: the sales totals and CSV text. `check: blob apps/web/src/lib/sales.ts 8613b1a34c88bbaacb394e322f0a1fc574bcf853`
- [ ] Accepted content: the remembered language cookie sent once. `check: blob apps/web/src/proxy.ts 0c3d8f5dc2a14c5f5b48522cf83a0ef7509c29a6`
- [ ] Accepted content: the agenda and visa board end-to-end tests. `check: blob apps/web/e2e/agenda.spec.ts 57f905a00ef74ff9b320eb42d3adec4c6976c4a3`
- [ ] Accepted content: the company screens end-to-end tests. `check: blob apps/web/e2e/company.spec.ts 174864c35f8a559d1e84ad88385b9ae17243b00a`
- [ ] Accepted content: the agenda screen. `check: blob apps/web/src/app/[locale]/app/agenda/page.tsx fc8a29fa54524ffd798132cc9ee592c5f6257437`
- [ ] Accepted content: the CSV export of the daily cash. `check: blob apps/web/src/app/[locale]/app/cash/export/route.ts 9f8d1e574e29cda8afd53d4a504255a93b9194b5`
- [ ] Accepted content: the daily cash screen. `check: blob apps/web/src/app/[locale]/app/cash/page.tsx 56ac6c88a01cc0d5c00a949df0de6716fb6c50fa`
- [ ] Accepted content: the CSV export of lead conversion. `check: blob apps/web/src/app/[locale]/app/conversion/export/route.ts 3ff06f5c2181094f58df4b78d33568e50d462650`
- [ ] Accepted content: the lead conversion screen. `check: blob apps/web/src/app/[locale]/app/conversion/page.tsx 7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6`
- [ ] Accepted content: the CSV export of the record lists. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts 5d4069ba2577057181c5100fa15ba6a80efc2756`
- [ ] Accepted content: the CSV export of the margins. `check: blob apps/web/src/app/[locale]/app/margins/export/route.ts 9904c33cb28a8e5ae8da3863a330c8f3c51230d8`
- [ ] Accepted content: the margins screen. `check: blob apps/web/src/app/[locale]/app/margins/page.tsx 35d8f46a6a81226397b1ea70e6c37ddfa2fdb21e`
- [ ] Accepted content: the receipts screen of one record. `check: blob apps/web/src/app/[locale]/app/receipts/[id]/page.tsx b11ceff7855cbd080b3d0b8b3f1724b518d78c3f`
- [ ] Accepted content: the CSV export of one customer group. `check: blob apps/web/src/app/[locale]/app/segments/[id]/export/route.ts 973cb79be35fabb4755696d5b7b5e079c2a3c481`
- [ ] Accepted content: the customer groups screen of one record. `check: blob apps/web/src/app/[locale]/app/segments/[id]/page.tsx ca0fa5cab4127dc73dc47d0698e212e13532c1c1`
- [ ] Accepted content: the customer groups screen. `check: blob apps/web/src/app/[locale]/app/segments/page.tsx c572e64a8da14cca6eec063effb7f5284fad40c7`
- [ ] Accepted content: the CSV export of one statement. `check: blob apps/web/src/app/[locale]/app/statements/[party]/[id]/export/route.ts d8c79aafeb5503d338e1c1fbc94b4a780c697473`
- [ ] Accepted content: the customer and supplier statement screen of one record. `check: blob apps/web/src/app/[locale]/app/statements/[party]/[id]/page.tsx e2af45364139c8213a2fcd5bdeb47371c1930434`
- [ ] Accepted content: the sales targets screen. `check: blob apps/web/src/app/[locale]/app/targets/page.tsx 6842450afcf16fb03f68945809d33d8bef1d9116`
- [ ] Accepted content: the settings, price cap and customer group write actions. `check: blob apps/web/src/app/actions/settings.ts 31131083f44da9c126c61b15299d82ae490da075`
- [ ] Accepted content: the icons of the installed app. `check: blob apps/web/src/app/icons/[name]/route.ts 30d47f9d196dc7a6560422f4aa8779ec43234fb3`
- [ ] Accepted content: the install manifest. `check: blob apps/web/src/app/manifest.ts 68bba6aeea1d9f03e37f0c51ce227b9ed68f3659`
- [ ] Accepted content: the live figure cards of the workspace. `check: blob apps/web/src/components/app/module-cards.tsx f34c8f9dc79dda916b1a57c78e2a24fc0d965696`
- [ ] Accepted content: the setup steps of a new company. `check: blob apps/web/src/components/app/setup-checklist.tsx 71d8c6e52496e141ba352f518ee482d81dffb9f1`
- [ ] Accepted content: the today block of the workspace. `check: blob apps/web/src/components/app/today-block.tsx c35b3b34788c8f11962bfc081fa4afce45750d40`
- [ ] Accepted content: the dated agenda list. `check: blob apps/web/src/components/crm/agenda-list.tsx 0c55ef29eb395a839c508a11d47780e41544c2aa`
- [ ] Accepted content: the instalment and cancellation settlement forms. `check: blob apps/web/src/components/crm/booking-money-forms.tsx bdabc419e5b8125cbeb6c236555adeb5429ab14d`
- [ ] Accepted content: the departure checklist. `check: blob apps/web/src/components/crm/departure-checklist.tsx 2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b`
- [ ] Accepted content: the company letterhead of printed documents. `check: blob apps/web/src/components/crm/letterhead.tsx a6c48f54fef27c9451f3f85efdf88cb10b185c13`
- [ ] Accepted content: the money figures shared by the finance screens. `check: blob apps/web/src/components/crm/profit.tsx 0cca84082a6a3f8d43a00b641a844db43dce03c8`
- [ ] Accepted content: the customer group rules in words. `check: blob apps/web/src/components/crm/segment-criteria.ts f69f7341bb5bea8c340eb4d3feedc098b86229b6`
- [ ] Accepted content: the customer group forms. `check: blob apps/web/src/components/crm/segment-forms.tsx 0985b5f22087a298d0ccab2218aa5ca383ea179f`
- [ ] Accepted content: the reminder, company settings and price cap forms. `check: blob apps/web/src/components/crm/settings-forms.tsx ee119ad6cb904560833bfd43e721f7312aaec6e2`
- [ ] Accepted content: the previous and next period links. `check: blob apps/web/src/components/crm/step-nav.tsx 656216a156c084b39a169b11ad0403fce1ab521e`
- [ ] Accepted content: the visa board. `check: blob apps/web/src/components/crm/visa-board.tsx 6972ec8bb60c793d986a3fba724c6548d1ac92ff`
- [ ] Accepted content: the WhatsApp message menu. `check: blob apps/web/src/components/crm/whatsapp-menu.tsx 40d0c160603767095f0f67c1798b83615d21cf70`
- [ ] Accepted content: the WhatsApp links with their message texts. `check: blob apps/web/src/components/crm/whatsapp.tsx ebc17f5f331bd1650f8b03897388207c56a0ed81`
- [ ] Accepted content: the amount in words unit tests. `check: blob apps/web/src/lib/amount-words.test.ts 1b9e71b452a0c974ec23795877bbc01565826765`
- [ ] Accepted content: the amount in words. `check: blob apps/web/src/lib/amount-words.ts 06a669f6421d6796481200082e5e2f1c8b7fe48b`
- [ ] Accepted content: the app icon drawn in code. `check: blob apps/web/src/lib/app-icon.tsx 0aade25838c4e764f3f65b7f6623385d51a8a27a`
- [ ] Accepted content: the shared parts of every CSV export. `check: blob apps/web/src/lib/csv-export.ts 2f4bdba74191fa05cf9ec330f9219c248aaffb71`
- [ ] Accepted content: the instalment split unit tests. `check: blob apps/web/src/lib/instalments.test.ts 0e1d7e55932d8ff972700b4ce5281e8ad5bcf6b9`
- [ ] Accepted content: the instalment split. `check: blob apps/web/src/lib/instalments.ts d139bbf6775854cff88398d14b530325359cb318`
- [ ] Accepted content: the setup steps unit tests. `check: blob apps/web/src/lib/setup.test.ts 1de655c2c324859f6cf532e6dcb4afc2d1541af5`
- [ ] Accepted content: the setup steps of a new company in one list. `check: blob apps/web/src/lib/setup.ts f64d5343bd8b1b1b6a20d15faf7d3bbe5d9c5bb7`
- [ ] Accepted content: the WhatsApp link unit tests. `check: blob apps/web/src/lib/whatsapp.test.ts 09a37c030982dffc0efd29f8e342a8d82df481e1`
- [ ] Accepted content: the WhatsApp link. `check: blob apps/web/src/lib/whatsapp.ts 57a040e63b1a17ec37db6d6c78b64628682a0ac6`
- [ ] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The governance pins are unchanged. `check: same GOVERNANCE.md @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The local stack configuration is unchanged. `check: same supabase/config.toml @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The root package manifest is unchanged. `check: same package.json @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The root lockfile is unchanged. `check: same package-lock.json @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The web package manifest is unchanged. `check: same apps/web/package.json @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The web lockfile is unchanged. `check: same apps/web/package-lock.json @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @50d35c9aebeb1ea1f6632715c1eb7635a9f8f255`
- [ ] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 290 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-22 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 and every source anchor matched there; Draft allocated as 58aec2f and approved as b653a11 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob 461ca47d05512f3ba3be77ac2362b3038a9f02db (1 insertions, 1 deletions).
- Step 3 Applied: `apps/web/e2e/tasks.spec.ts` edited exactly as the step states; blob b98bccdb4c927eaa1116264c225aeeba303eb690 (14 insertions, 0 deletions).
- Step 4 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob e5d50b025201fae6964ca71d327eddd3eb5f0ff8 (488 insertions, 15 deletions).
- Step 5 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 89c399209f72fa7586aa019bd55ea7f28c9fbfae (481 insertions, 8 deletions).
- Step 6 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob b348bdfb85682a2fc379d1fb041aa004a69f7bdf (2 insertions, 0 deletions).
- Step 7 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob 02c40f2c4f1868eca7299e43981622d9df96ac4e (148 insertions, 5 deletions).
- Step 8 Applied: `apps/web/src/app/[locale]/app/bookings/page.tsx` edited exactly as the step states; blob d4c0d9df3dc8f173ee29d4cffeba89a158499bff (1 insertions, 0 deletions).
- Step 9 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob 41e1f75c1a77ee457a604215501eeab10fc1a536 (17 insertions, 3 deletions).
- Step 10 Applied: `apps/web/src/app/[locale]/app/customers/page.tsx` edited exactly as the step states; blob c23ea037141b1f6fb08f811167dfa26faa903776 (1 insertions, 0 deletions).
- Step 11 Applied: `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` edited exactly as the step states; blob 11066a25603b2e9aa95cf91d6dad802c1b8176fe (12 insertions, 6 deletions).
- Step 12 Applied: `apps/web/src/app/[locale]/app/invoices/page.tsx` edited exactly as the step states; blob 6d24e96cfad2131b4d5a44200bb4aca856652069 (1 insertions, 0 deletions).
- Step 13 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob fe7d4d9a8b094a496c4175356ff68f8b97ecdfb6 (8 insertions, 0 deletions).
- Step 14 Applied: `apps/web/src/app/[locale]/app/leads/page.tsx` edited exactly as the step states; blob 8ec26a1b0931c126e80b76005313662698dc7413 (1 insertions, 0 deletions).
- Step 15 Applied: `apps/web/src/app/[locale]/app/my-sales/export/route.ts` edited exactly as the step states; blob fd85edc3c6af00f7a5f68ab9d1d2077149265c0d (6 insertions, 17 deletions).
- Step 16 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob 8a7c43cd4c5e044a771c35d5819ebe92901b9873 (20 insertions, 47 deletions).
- Step 17 Applied: `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` edited exactly as the step states; blob e1e261fc3ba31d942ec11c8117ac6ea475619171 (31 insertions, 15 deletions).
- Step 18 Applied: `apps/web/src/app/[locale]/app/quotations/page.tsx` edited exactly as the step states; blob 8fba9ef914d05d1e250924521375b1c95651f465 (1 insertions, 0 deletions).
- Step 19 Applied: `apps/web/src/app/[locale]/app/refunds/page.tsx` edited exactly as the step states; blob 0caaafd81c98e35f330399e43ee469af1c8a9ee7 (1 insertions, 0 deletions).
- Step 20 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 004d45ebce3e4a4d81782d74562f988dfbf876b4 (92 insertions, 11 deletions).
- Step 21 Applied: `apps/web/src/app/[locale]/app/statements/page.tsx` edited exactly as the step states; blob c33b3dbb8f1e0adb93bc4053c4fdda38db7b1640 (17 insertions, 2 deletions).
- Step 22 Applied: `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` edited exactly as the step states; blob e4d34d45207885088f334a306e888ea49d9d7ce4 (1 insertions, 0 deletions).
- Step 23 Applied: `apps/web/src/app/[locale]/app/team-sales/export/route.ts` edited exactly as the step states; blob 01cd4abb4d9326507e3d18e8e1600c1e596647bf (6 insertions, 17 deletions).
- Step 24 Applied: `apps/web/src/app/[locale]/app/team-sales/page.tsx` edited exactly as the step states; blob 3faf7b02c4f024ea444936166473cee39dd258ae (15 insertions, 87 deletions).
- Step 25 Applied: `apps/web/src/app/[locale]/layout.tsx` edited exactly as the step states; blob e6beb65a8efd9a6599ac962461fc9ad8c2f41e2c (5 insertions, 1 deletions).
- Step 26 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 2992068964c1479fcf741f6fd820cbbbecbe070b (24 insertions, 1 deletions).
- Step 27 Applied: `apps/web/src/app/actions/finance.ts` edited exactly as the step states; blob 6e53b4726553aed28f285435d4c356a586d327b0 (91 insertions, 0 deletions).
- Step 28 Applied: `apps/web/src/components/app/page.tsx` edited exactly as the step states; blob f345b44f99fb458e7acad788ef78c31a04b1a47c (1 insertions, 1 deletions).
- Step 29 Applied: `apps/web/src/components/app/sections.ts` edited exactly as the step states; blob e76b9390439f726e4d8eef8649c7c8d3aa4f15ce (17 insertions, 3 deletions).
- Step 30 Applied: `apps/web/src/components/crm/finance-forms.tsx` edited exactly as the step states; blob dd3e27065e0541e85a772d35b27611a496ec7840 (81 insertions, 6 deletions).
- Step 31 Applied: `apps/web/src/components/crm/finance-list.tsx` edited exactly as the step states; blob 9d9017c075360a9bf975a97cded5bece0396d634 (2 insertions, 0 deletions).
- Step 32 Applied: `apps/web/src/components/crm/sales-period.tsx` edited exactly as the step states; blob 180ea22ca9f4f0a05ba096b1c39b5405f0e0fa1a (34 insertions, 33 deletions).
- Step 33 Applied: `apps/web/src/components/crm/search-form.tsx` edited exactly as the step states; blob 117b36503be6b93fb71cdd640885d2d9d4833855 (12 insertions, 1 deletions).
- Step 34 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 4ee4c00cf0e5b9b1c34b637f529f8d5031a0b156 (77 insertions, 5 deletions).
- Step 35 Applied: `apps/web/src/components/ui/dropdown-menu.tsx` edited exactly as the step states; blob 37ab239396dd3cf988747e9048f977ef94a14418 (17 insertions, 0 deletions).
- Step 36 Applied: `apps/web/src/components/ui/native-select.tsx` edited exactly as the step states; blob 064e793c34a88fd0824310200cc07aa38266184c (3 insertions, 0 deletions).
- Step 37 Applied: `apps/web/src/help/ar.ts` edited exactly as the step states; blob 06661ab788c94d1dc57672c5f6f892aea05f212b (62 insertions, 6 deletions).
- Step 38 Applied: `apps/web/src/help/en.ts` edited exactly as the step states; blob 5c9221b544f13ee21b439a0a0e20bee494efcd3a (62 insertions, 6 deletions).
- Step 39 Applied: `apps/web/src/help/guide.test.ts` edited exactly as the step states; blob 6713cd993f180b1e55d7512ebd204b3744d87b7d (1 insertions, 1 deletions).
- Step 40 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 01b8f365bfa846b451f326c087d9b2f1584c675f (177 insertions, 1 deletions).
- Step 41 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 129081ad8135dd1e3f424f62a27687eb9b7001d8 (170 insertions, 5 deletions).
- Step 42 Applied: `apps/web/src/lib/crm-params.test.ts` edited exactly as the step states; blob 15122ee7736986d52df39c9bba2575f1608b81a0 (71 insertions, 0 deletions).
- Step 43 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob 595c7ae44633376380f6704d4ef12ec92c2c639f (66 insertions, 0 deletions).
- Step 44 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob 2951896221135cd2ba40e5542d11d5898b273c5b (403 insertions, 64 deletions).
- Step 45 Applied: `apps/web/src/lib/sales.test.ts` edited exactly as the step states; blob b35b02760ec0c03db3cf97d2f9489d51094a6d5b (43 insertions, 1 deletions).
- Step 46 Applied: `apps/web/src/lib/sales.ts` edited exactly as the step states; blob 8613b1a34c88bbaacb394e322f0a1fc574bcf853 (62 insertions, 10 deletions).
- Step 47 Applied: `apps/web/src/proxy.ts` edited exactly as the step states; blob 0c3d8f5dc2a14c5f5b48522cf83a0ef7509c29a6 (4 insertions, 2 deletions).
- Step 48 Applied: `apps/web/e2e/agenda.spec.ts` edited exactly as the step states; blob 57f905a00ef74ff9b320eb42d3adec4c6976c4a3 (33 insertions, 0 deletions (created)).
- Step 49 Applied: `apps/web/e2e/company.spec.ts` edited exactly as the step states; blob 174864c35f8a559d1e84ad88385b9ae17243b00a (450 insertions, 0 deletions (created)).
- Step 50 Applied: `apps/web/src/app/[locale]/app/agenda/page.tsx` edited exactly as the step states; blob fc8a29fa54524ffd798132cc9ee592c5f6257437 (84 insertions, 0 deletions (created)).
- Step 51 Applied: `apps/web/src/app/[locale]/app/cash/export/route.ts` edited exactly as the step states; blob 9f8d1e574e29cda8afd53d4a504255a93b9194b5 (35 insertions, 0 deletions (created)).
- Step 52 Applied: `apps/web/src/app/[locale]/app/cash/page.tsx` edited exactly as the step states; blob 56ac6c88a01cc0d5c00a949df0de6716fb6c50fa (163 insertions, 0 deletions (created)).
- Step 53 Applied: `apps/web/src/app/[locale]/app/conversion/export/route.ts` edited exactly as the step states; blob 3ff06f5c2181094f58df4b78d33568e50d462650 (29 insertions, 0 deletions (created)).
- Step 54 Applied: `apps/web/src/app/[locale]/app/conversion/page.tsx` edited exactly as the step states; blob 7642fc0eaf3f978ae38c11e31fbaa8189fab1bd6 (114 insertions, 0 deletions (created)).
- Step 55 Applied: `apps/web/src/app/[locale]/app/export/[list]/route.ts` edited exactly as the step states; blob 5d4069ba2577057181c5100fa15ba6a80efc2756 (112 insertions, 0 deletions (created)).
- Step 56 Applied: `apps/web/src/app/[locale]/app/margins/export/route.ts` edited exactly as the step states; blob 9904c33cb28a8e5ae8da3863a330c8f3c51230d8 (37 insertions, 0 deletions (created)).
- Step 57 Applied: `apps/web/src/app/[locale]/app/margins/page.tsx` edited exactly as the step states; blob 35d8f46a6a81226397b1ea70e6c37ddfa2fdb21e (99 insertions, 0 deletions (created)).
- Step 58 Applied: `apps/web/src/app/[locale]/app/receipts/[id]/page.tsx` edited exactly as the step states; blob b11ceff7855cbd080b3d0b8b3f1724b518d78c3f (78 insertions, 0 deletions (created)).
- Step 59 Applied: `apps/web/src/app/[locale]/app/segments/[id]/export/route.ts` edited exactly as the step states; blob 973cb79be35fabb4755696d5b7b5e079c2a3c481 (29 insertions, 0 deletions (created)).
- Step 60 Applied: `apps/web/src/app/[locale]/app/segments/[id]/page.tsx` edited exactly as the step states; blob ca0fa5cab4127dc73dc47d0698e212e13532c1c1 (141 insertions, 0 deletions (created)).
- Step 61 Applied: `apps/web/src/app/[locale]/app/segments/page.tsx` edited exactly as the step states; blob c572e64a8da14cca6eec063effb7f5284fad40c7 (63 insertions, 0 deletions (created)).
- Step 62 Applied: `apps/web/src/app/[locale]/app/statements/[party]/[id]/export/route.ts` edited exactly as the step states; blob d8c79aafeb5503d338e1c1fbc94b4a780c697473 (32 insertions, 0 deletions (created)).
- Step 63 Applied: `apps/web/src/app/[locale]/app/statements/[party]/[id]/page.tsx` edited exactly as the step states; blob e2af45364139c8213a2fcd5bdeb47371c1930434 (141 insertions, 0 deletions (created)).
- Step 64 Applied: `apps/web/src/app/[locale]/app/targets/page.tsx` edited exactly as the step states; blob 6842450afcf16fb03f68945809d33d8bef1d9116 (122 insertions, 0 deletions (created)).
- Step 65 Applied: `apps/web/src/app/actions/settings.ts` edited exactly as the step states; blob 31131083f44da9c126c61b15299d82ae490da075 (152 insertions, 0 deletions (created)).
- Step 66 Applied: `apps/web/src/app/icons/[name]/route.ts` edited exactly as the step states; blob 30d47f9d196dc7a6560422f4aa8779ec43234fb3 (18 insertions, 0 deletions (created)).
- Step 67 Applied: `apps/web/src/app/manifest.ts` edited exactly as the step states; blob 68bba6aeea1d9f03e37f0c51ce227b9ed68f3659 (20 insertions, 0 deletions (created)).
- Step 68 Applied: `apps/web/src/components/app/module-cards.tsx` edited exactly as the step states; blob f34c8f9dc79dda916b1a57c78e2a24fc0d965696 (122 insertions, 0 deletions (created)).
- Step 69 Applied: `apps/web/src/components/app/setup-checklist.tsx` edited exactly as the step states; blob 71d8c6e52496e141ba352f518ee482d81dffb9f1 (58 insertions, 0 deletions (created)).
- Step 70 Applied: `apps/web/src/components/app/today-block.tsx` edited exactly as the step states; blob c35b3b34788c8f11962bfc081fa4afce45750d40 (34 insertions, 0 deletions (created)).
- Step 71 Applied: `apps/web/src/components/crm/agenda-list.tsx` edited exactly as the step states; blob 0c55ef29eb395a839c508a11d47780e41544c2aa (165 insertions, 0 deletions (created)).
- Step 72 Applied: `apps/web/src/components/crm/booking-money-forms.tsx` edited exactly as the step states; blob bdabc419e5b8125cbeb6c236555adeb5429ab14d (203 insertions, 0 deletions (created)).
- Step 73 Applied: `apps/web/src/components/crm/departure-checklist.tsx` edited exactly as the step states; blob 2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b (53 insertions, 0 deletions (created)).
- Step 74 Applied: `apps/web/src/components/crm/letterhead.tsx` edited exactly as the step states; blob a6c48f54fef27c9451f3f85efdf88cb10b185c13 (87 insertions, 0 deletions (created)).
- Step 75 Applied: `apps/web/src/components/crm/profit.tsx` edited exactly as the step states; blob 0cca84082a6a3f8d43a00b641a844db43dce03c8 (124 insertions, 0 deletions (created)).
- Step 76 Applied: `apps/web/src/components/crm/segment-criteria.ts` edited exactly as the step states; blob f69f7341bb5bea8c340eb4d3feedc098b86229b6 (25 insertions, 0 deletions (created)).
- Step 77 Applied: `apps/web/src/components/crm/segment-forms.tsx` edited exactly as the step states; blob 0985b5f22087a298d0ccab2218aa5ca383ea179f (111 insertions, 0 deletions (created)).
- Step 78 Applied: `apps/web/src/components/crm/settings-forms.tsx` edited exactly as the step states; blob ee119ad6cb904560833bfd43e721f7312aaec6e2 (159 insertions, 0 deletions (created)).
- Step 79 Applied: `apps/web/src/components/crm/step-nav.tsx` edited exactly as the step states; blob 656216a156c084b39a169b11ad0403fce1ab521e (55 insertions, 0 deletions (created)).
- Step 80 Applied: `apps/web/src/components/crm/visa-board.tsx` edited exactly as the step states; blob 6972ec8bb60c793d986a3fba724c6548d1ac92ff (58 insertions, 0 deletions (created)).
- Step 81 Applied: `apps/web/src/components/crm/whatsapp-menu.tsx` edited exactly as the step states; blob 40d0c160603767095f0f67c1798b83615d21cf70 (37 insertions, 0 deletions (created)).
- Step 82 Applied: `apps/web/src/components/crm/whatsapp.tsx` edited exactly as the step states; blob ebc17f5f331bd1650f8b03897388207c56a0ed81 (36 insertions, 0 deletions (created)).
- Step 83 Applied: `apps/web/src/lib/amount-words.test.ts` edited exactly as the step states; blob 1b9e71b452a0c974ec23795877bbc01565826765 (38 insertions, 0 deletions (created)).
- Step 84 Applied: `apps/web/src/lib/amount-words.ts` edited exactly as the step states; blob 06a669f6421d6796481200082e5e2f1c8b7fe48b (172 insertions, 0 deletions (created)).
- Step 85 Applied: `apps/web/src/lib/app-icon.tsx` edited exactly as the step states; blob 0aade25838c4e764f3f65b7f6623385d51a8a27a (22 insertions, 0 deletions (created)).
- Step 86 Applied: `apps/web/src/lib/csv-export.ts` edited exactly as the step states; blob 2f4bdba74191fa05cf9ec330f9219c248aaffb71 (31 insertions, 0 deletions (created)).
- Step 87 Applied: `apps/web/src/lib/instalments.test.ts` edited exactly as the step states; blob 0e1d7e55932d8ff972700b4ce5281e8ad5bcf6b9 (31 insertions, 0 deletions (created)).
- Step 88 Applied: `apps/web/src/lib/instalments.ts` edited exactly as the step states; blob d139bbf6775854cff88398d14b530325359cb318 (33 insertions, 0 deletions (created)).
- Step 89 Applied: `apps/web/src/lib/setup.test.ts` edited exactly as the step states; blob 1de655c2c324859f6cf532e6dcb4afc2d1541af5 (26 insertions, 0 deletions (created)).
- Step 90 Applied: `apps/web/src/lib/setup.ts` edited exactly as the step states; blob f64d5343bd8b1b1b6a20d15faf7d3bbe5d9c5bb7 (26 insertions, 0 deletions (created)).
- Step 91 Applied: `apps/web/src/lib/whatsapp.test.ts` edited exactly as the step states; blob 09a37c030982dffc0efd29f8e342a8d82df481e1 (26 insertions, 0 deletions (created)).
- Step 92 Applied: `apps/web/src/lib/whatsapp.ts` edited exactly as the step states; blob 57a040e63b1a17ec37db6d6c78b64628682a0ac6 (19 insertions, 0 deletions (created)).
- Step 93 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-22 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-367 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner order to add the features before the hosted launch (owner-2026-12-19-features-before-hosted-launch.txt, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823) with more-features (SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F), more-features-worth-it (SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763), features-improve-refine (SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95), ok-go-ahead (SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41) and the simplicity rule set-aside-heavy-keep-simple (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), the owner words of 2026-12-21 trusting the agent's own assessment (SHA-256 8AECAB1FA87C8C58A7D72C0CB9C574341B38E075E9A9FC8366B84F15D8A65174), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-367.md (SHA-256 236F1A34B29554548CE1E21E4387B53598585B9C6A0C1E8BC3A8377D473B9F61). Exact Draft SHA-256 7C1A62CE1D9EF9D1E0133EACD3323024D95CAC46C31E5BBB3B263C166D2F0976, Git blob 283bb4671f193a338301f8c768a1d76a5583138b, CRM baseline 50d35c9 (SPEC-366 Complete, released). Ninety literal files under apps/web, no migration and no Primary write. Web CI steps on the exact tree 149aa1600efd83898be37b53e9fc2dad11d0c33c all exit 0 with 320 unit and 290 end-to-end tests (proto367-checks.log SHA-256 19EB66F60B1108F02381375C688C411D558E8A6DBA9CA3E3D33D14261D2416AD); account security 26 and 30 checks, 0 failed (SHA-256 28FD2C1724EC6E7C4377AA7D72975DE7F0E73E18C859E3B95E752A928ABB97F3); exact Draft apply proof (SHA-256 7EDEDDF407FFE5F57CD33FB1C956EA70FBC8A3B51557046068B4C0FC0CE50DE5); repository consistency CLEAN; native isolated Approve 755e7ce and implement 8631724, criterion checks 105 of 105 (sandbox-criteria.log SHA-256 1159D36D41C514FAB6718119C3B19C5AA6A7DB4157CA664A6DC8B54A18BAB696), failing with one baseline file (SHA-256 4BCCA708159CDF4C7E030923A40FAE9652D033631E58C95DA32F71F9CE737264); range gate exit 0 (SHA-256 1DDC21A309F3BD5AECEA9B429F105F6AE447B8EB8A8CEEB4F68D05569312FC7B). Gate 1 only; no Gate 2 is needed. Immediately before allocation the hash, the Draft blob 283bb4671f193a338301f8c768a1d76a5583138b, all 46 source anchors, the baseline HEAD 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 against refreshed origin/main 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 58aec2f. No implementation performed before this transition.

### 2026-12-22 — Cancelled (DELEGATED owner command)

- **Authority.** The owner's AFK Mode (Workbench `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner's words of 2026-12-22 "ok continue" (`data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377) and the constitution deciding in the owner's absence (`data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). The question "SPEC-367: Cancel and carry it by one successor whose company end-to-end test no longer assumes at most six entries due that day?" was answered yes by the constitution and recorded as DELEGATED, never as typed by the owner (Workbench `data/records/batch6/fe4/spec367/DELEGATED-CANCEL.md`). `In Progress → Cancelled` is a human-only transition (`CR_LIFECYCLE.md` §4); this commit records that delegated command, as SPEC-339 (78c71bd) and SPEC-335 (b787391) did.
- **Why.** The native Finish at 3f170a5 passed repository consistency, the five guard suites, the installation, lint, type check, unit tests, Knip, the local environment and the build, then stopped with `ADDITIONAL_VERIFICATION_FAILED` on `npm --prefix apps/web run test:e2e`: 272 passed, 2 failed, 16 did not run. Both failures are `company.spec.ts:60` (phone and desktop). The test waited for the link "Open the agenda", which the workspace card shows when at most six entries are due; eight were due in the local database, so the card correctly said "See all 8 in the agenda". The fault is in an approved literal output, which cannot be edited after approval, and an unchanged rerun is not lawful.
- **What stands.** The implementation commit 3f170a5 stays in history unchanged. It holds no migration and no database object; Primary (`vrvtsxexkiiiivlkdxzp`) was never written, Founder Secondary was never contacted, and nothing was pushed.
- **What remains.** One successor contract carries the outputs forward, corrects that one test and names this file in its `Supersedes / Depends On`. The manifest names no active change request and `ai-map.json` is regenerated by its script.

## Review Gate

- [ ] Every change matches the accepted implementation steps.
- [ ] All changed paths are within Write Scope.
- [ ] Every acceptance criterion is confirmed by local evidence.
- [ ] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 (SPEC-366 Complete and released; CRM main).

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

Numbering: no tracked text at 50d35c9aebeb1ea1f6632715c1eb7635a9f8f255 and no history names SPEC-367 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec367/runtime/` and `data/records/batch6/fe4/spec367/DECISION-SPEC-367.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/staff.ts` | `254c9ce5a603193b24b74e000adfdb0b6e9ee2b3` |
| `apps/web/e2e/tasks.spec.ts` | `5414838a547ff8ac9de32ecc8e0259daeb8ae311` |
| `apps/web/messages/ar.json` | `a60bc8b6323d4ff2a8175f084de2701c2331cbd7` |
| `apps/web/messages/en.json` | `e1ba9c954dd11df83c2cb7516f285108eab98ade` |
| `apps/web/scripts/local-fixture.mjs` | `2b774632cac6629ac9be0e8376fcfba50c277b9d` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `23f94a813b297880c16a3856274ab8744e920c27` |
| `apps/web/src/app/[locale]/app/bookings/page.tsx` | `548eff02992440db8ed1533337df5812cc1db5d1` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `61f22ab11d58b35213c15167546db41a41053a03` |
| `apps/web/src/app/[locale]/app/customers/page.tsx` | `512f5437999e584840626feeffd1588ac01298c3` |
| `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` | `2eaad1b1eb28aa1273274260a37555542156014f` |
| `apps/web/src/app/[locale]/app/invoices/page.tsx` | `ba3a52d3ec49edd3c0534f378ecd0c37de4d004d` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `4f1cbbecbc94fe22b2578661d4e24c42d18ebb2f` |
| `apps/web/src/app/[locale]/app/leads/page.tsx` | `9e51b2a1197d5f2a3b887cda725d13e0fa7f0ea9` |
| `apps/web/src/app/[locale]/app/my-sales/export/route.ts` | `01f10cdfc7ffeb3a044cbaaaa3636626a07efcaa` |
| `apps/web/src/app/[locale]/app/page.tsx` | `ff749618482e79732cb5155f3cd4ea948d5a4e32` |
| `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` | `0cd6fff01f93abbd50b5e0c9e04a137eb7c115b3` |
| `apps/web/src/app/[locale]/app/quotations/page.tsx` | `db3a097391a6044ec0f57a9669d22e99a7359798` |
| `apps/web/src/app/[locale]/app/refunds/page.tsx` | `9f59b5ed9a3e8f01a2006dfd3a7ba4482bbe2b4c` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `2ca671dbec5cb34862733cd2dc5a59bc9a16ae34` |
| `apps/web/src/app/[locale]/app/statements/page.tsx` | `5aa56efb4f0bbdbbef872c4aa43866dafa8e9bee` |
| `apps/web/src/app/[locale]/app/supplier-payments/page.tsx` | `0b9a611f58fdf5b8eef91dbe2fbe7aa4bfa154f2` |
| `apps/web/src/app/[locale]/app/team-sales/export/route.ts` | `df05c4d787c75a99dd9a669b4f01871698f00da5` |
| `apps/web/src/app/[locale]/app/team-sales/page.tsx` | `9cfc53c34a3f8078d45113ca228cb3f5f707b9ef` |
| `apps/web/src/app/[locale]/layout.tsx` | `2c6ce4a15004804c56533d86d1e1218d0cc3411b` |
| `apps/web/src/app/actions/crm.ts` | `18aebfe362d596ff6e36c8a1732b094498ecbeaa` |
| `apps/web/src/app/actions/finance.ts` | `0713e1b4a12b89ef60676f83b56b0c20d0f16bd2` |
| `apps/web/src/components/app/page.tsx` | `e57be9880c08279d98a46f22ae5413fdecb29e13` |
| `apps/web/src/components/app/sections.ts` | `74bd5954f5d26c04892e91407b5cf8fd581b65ec` |
| `apps/web/src/components/crm/finance-forms.tsx` | `791aadea6035f17364c4ed618632a5d1e2ff4d4b` |
| `apps/web/src/components/crm/finance-list.tsx` | `4c9be5b9ad13998ed03ef70c6ba2fe00fbdc167b` |
| `apps/web/src/components/crm/sales-period.tsx` | `9216cf54b298f6fa70cf5c8c85c0f9b9d473f69d` |
| `apps/web/src/components/crm/search-form.tsx` | `328a9ed761f599cf8eb8a0947422f314afb0a49b` |
| `apps/web/src/components/crm/write-forms.tsx` | `fa11a35b0677d219a73fcc0a89feaf3d1b17b79c` |
| `apps/web/src/components/ui/dropdown-menu.tsx` | `19b59aa925dc17240937b473114440ad134120ce` |
| `apps/web/src/components/ui/native-select.tsx` | `76212167b0165a07665b246d5338493e85471b34` |
| `apps/web/src/help/ar.ts` | `829164d705a82b80e6b451d60d2a8309649a67d9` |
| `apps/web/src/help/en.ts` | `a9592c98289c01c5212acea08d104282108abefc` |
| `apps/web/src/help/guide.test.ts` | `c0a9700fce2b67006f1bf6276714a7716abf08de` |
| `apps/web/src/lib/crm-forms.test.ts` | `8281e465b311f59cf29d5618993559409b15a7f1` |
| `apps/web/src/lib/crm-forms.ts` | `db9aa26fc1832b84fdbd01730aadccf73eb8a391` |
| `apps/web/src/lib/crm-params.test.ts` | `4759475f33251905f919a726d16901d5ca722ec6` |
| `apps/web/src/lib/crm-params.ts` | `f6c9a7d6a115fc73f5db519969db4fc0ddbf6c97` |
| `apps/web/src/lib/crm.ts` | `a074527d0ec73ef4f31e551194c224028ea5f5e0` |
| `apps/web/src/lib/sales.test.ts` | `65c01ae596b84c4324ff1be4002107cf4901ed51` |
| `apps/web/src/lib/sales.ts` | `a4cda170c70403948816d6038d95a3a9a4f85423` |
| `apps/web/src/proxy.ts` | `b42eba6af0c98f58a5b3b96792c882482687a70b` |
