# Change Request — SPEC-378

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Stop the application from losing a record, saving one twice, publishing a document without its file, or refusing a large document, as one change of 67 paths (59 changed, 8 new, none deleted). It changes five things:

- a document's file goes from the browser straight to the documents storage, by a signed link that the person's own rights give. It no longer passes through the application server, whose host may refuse a large post;
- a document version waits until its file is in storage. Only then does the database itself make it current, so a cut connection never publishes an empty document and never hides the good file it was to replace;
- an invoice, payment, supplier payment, refund, quotation, document and document version carry one request key for each open form. The database makes one record for a key, also when two sends overlap, and refuses the same key with other details;
- every other form that is sent again counts as the same record only when every typed detail is the same; a long text or a passport number is compared inside the server and no longer put into a request address;
- when the answer to a save never arrives, the form keeps what was typed and says that the result is not known.

One column, one check and ten functions in `app` are added, and one function in `public`. No table, permission key or catalog value is added, and no hosted setting changes.

## Business Reason

Staff work with several forms open and on phones with weak signals. A payment that disappears, a payment that is written twice, a passport scan that opens nothing, or a scan that a host refuses costs the agency money and trust. The owner asked on 2026-12-27 for these repairs to be released directly after SPEC-377 and before the next features.

## Risks

The two migrations change live objects:

- `20261226100000`: adds `public.document_versions.awaiting_file` (not null, default false) and the check `document_versions_awaiting_is_not_current`; replaces the bodies of `app.upload_document`, `app.add_document_version`, `app.enforce_document_version_integrity`, `app.suppress_held_retention_candidate`, `app.expiring_documents`, `app.reminders_due`, `app.staff_agenda` and `app.financial_documents`; creates the trigger function `app.publish_document_version()` with its trigger `document_versions_publish_arrived`, `app.confirm_document_file(uuid)` and `app.documents_awaiting_file()`, which names the waiting documents the caller may see and runs under the caller's own row rules; and changes the storage policies `documents_read_own_tenant` and `documents_write_own_tenant`;
- `20261226110000`: replaces the check `idempotency_keys_operation_code_check` with one that allows thirteen operation codes, and the body of `app.record_idempotency_key`; creates seven `app` functions whose names end in `_once`; drops seven public functions and creates them again with one more optional argument, `p_idempotency_key uuid`; and creates `public.confirm_document_file(uuid)`. On each, execute is revoked from `public` and granted to `authenticated`; `app.publish_document_version()` is granted to nobody.

It moves pinned facts:

- 95 public tables, 82 catalog types, 696 values, 78 permissions and 323 `role_permissions` rows stay;
- the suite grows from 231 files and 5,374 assertions to 232 files and 5494 assertions;
- the generated API contract names 130 client functions, from 129.

No row is rewritten and no table or column is dropped.

- The seven public functions are dropped and created again inside one transaction. The new argument is optional, so an older page of the application keeps working; a page loaded before the release sends no key and writes as before.
- A member's step from waiting to arrived is an update under the member's own row rules. The integrity trigger asks for the right and the uploader, takes the document's lock and reads the document again. `app.publish_document_version` then runs with its owner's rights, checks the archive state and the stored file's size and type, and moves the current version. It is a trigger, so no role can call it.
- The table row of a waiting document stays visible to whoever may read that document, and says that it waits. Its bytes are readable only by the member who sent them.
- A digest of the file's bytes is not checked: the uploader decides which bytes are the document, and storage never replaces a stored object.
- The browser may now send to one path of the storage origin, read from `SUPABASE_URL` at build time; a hosted build without that value refuses uploads and the logo.
- After a lost answer, ticks of a bulk action and of a confirmation are cleared on purpose, so nothing is repeated by accident.

Known limits, Workbench `data/records/batch6/fe4/spec378/DECISION-SPEC-378.md` item 8:

- the forms without a request key keep a look-up before the write, so two sends of one of them that truly overlap can still make two records. They move no money and publish no file. Owner: Claude. Trigger: the first overlap seen in use, or the next change of those writes. Containment: one page sends one form at a time;
- a file stored for a version that nobody confirmed stays in storage until the reconciler's report is handled. Owner: the project owner. Trigger: that report. Containment: nobody sees the version;
- nothing hosted, no real phone and no real slow network is proven. Owner: the project owner. Trigger: the hosting step. Containment: no customer uses the application yet.

The rollback path is a separately authorized corrective migration and a revert of the application files.

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-377 (Complete and released at 1b36b80c42be10cedcd10fba736fb33c908bcd48), SPEC-376 (the response headers and the error pages), and the released document, finance and request-key functions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-378-large-documents-two-open-forms-and-a-lost-answer.md`
- `supabase/migrations/20261226100000_a_document_version_needs_its_file.sql`
- `supabase/migrations/20261226110000_money_quotations_and_documents_are_written_once.sql`
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`
- `apps/web/e2e/lost-answer.spec.ts`
- `apps/web/src/hooks/use-action-state.ts`
- `apps/web/src/hooks/use-action-state.test.ts`
- `apps/web/src/lib/send-file.ts`
- `apps/web/src/lib/send-file.test.ts`
- `supabase/tests/46_document_write_integrity_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/81_task_supplier_financial_test.sql`
- `supabase/tests/122_document_door_parity_test.sql`
- `supabase/tests/135_document_version_clock_and_object_test.sql`
- `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql`
- `scripts/verify_storage_end_to_end.ps1`
- `scripts/verify_api_end_to_end.ps1`
- `scripts/verify_journey_branches.ps1`
- `scripts/verify_lifecycle_branches.ps1`
- `_ORVION_CANONICAL/26_state_machines.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/31_schema_draft.md`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/crm-params.test.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/finance.ts`
- `apps/web/src/app/actions/desk.ts`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/components/crm/finance-forms.tsx`
- `apps/web/src/components/crm/booking-money-forms.tsx`
- `apps/web/src/components/crm/desk-forms.tsx`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/src/components/crm/feature-forms.tsx`
- `apps/web/src/components/crm/list-forms.tsx`
- `apps/web/src/components/crm/segment-forms.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/app/[locale]/app/documents/page.tsx`
- `apps/web/src/app/[locale]/app/documents/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/documents/new/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/new/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/new/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`
- `apps/web/next.config.ts`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/e2e/support.ts`
- `apps/web/e2e/staff.ts`
- `apps/web/e2e/finance.spec.ts`
- `apps/web/e2e/calendar.spec.ts`
- `apps/web/e2e/documents.spec.ts`
- `apps/web/e2e/quotations.spec.ts`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/service-desk.spec.ts`
- `apps/web/e2e/marketing.spec.ts`
- `apps/web/e2e/company.spec.ts`
- `apps/web/e2e/stewards.spec.ts`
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
- `reports/master/MASTER_GAP_REGISTER.md`: DOC-12 and DC-2
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `documents`, `document_versions` and `idempotency_keys` rows
- `reports/master/MASTER_API_CONTRACT.md`
- `_ORVION_CANONICAL/26_state_machines.md`, `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/31_schema_draft.md`
- `apps/web/AGENTS.md` and `apps/web/README.md`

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

Pass 1 Design: 67 literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261226100000_a_document_version_needs_its_file.sql`: the document migration: a version waits until its file is in storage (`e94e00ab615562f4d3d23e11b16703382c470bae`).
- `supabase/migrations/20261226110000_money_quotations_and_documents_are_written_once.sql`: the request-key migration: seven writes are made once (`3881a91279aad00b6703591322e1dac761453454`).
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`: test 257: the keyed writes, the waiting version and their refusals (`217b4cd773e7164d08565378b07214cafbf544e0`).
- `apps/web/e2e/lost-answer.spec.ts`: browser tests of an answer that never arrives (`6566c8d240968b2510d7be1c2dd13d99607fcf73`).
- `apps/web/src/hooks/use-action-state.ts`: the form state that keeps what was typed (`4866d7db5a717cfbc2c9957c5394a33416fead8c`).
- `apps/web/src/hooks/use-action-state.test.ts`: unit tests of the form state (`8ff6ddfc9c75868d54337cc4b872445cd242e9b3`).
- `apps/web/src/lib/send-file.ts`: the sending of a file from the browser to storage (`641118e2d50da0164b60c5288de53469eac3ce9c`).
- `apps/web/src/lib/send-file.test.ts`: unit tests of the sending of a file (`b0354177654057bd114d8991ede830fb9193eb99`).
- `supabase/tests/46_document_write_integrity_test.sql`: test 46: a version by the table door waits (`9f6ce1777c8ca23df20f6ee37b4a123499f800b4`).
- `supabase/tests/53_api_surface_test.sql`: test 53: the public functions with the request key (`a08abd991af07a7999f920c0791382281b2c611c`).
- `supabase/tests/81_task_supplier_financial_test.sql`: test 81: its financial documents have their files (`25d8ab4f56ad1b4c491075d13e85dfdbecb4d13e`).
- `supabase/tests/122_document_door_parity_test.sql`: test 122: both document doors keep one set of rules (`279910191ecd708bc98009d0a4c2f10158276494`).
- `supabase/tests/135_document_version_clock_and_object_test.sql`: test 135: the clock and the stored object of a version (`7fb280e63bd320e4be4e35157c437843d5aa5040`).
- `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql`: test 197: the refusals of a prepared version (`a0c08fb07ec103e36209e1b943eb4fb01b01cd77`).
- `scripts/verify_storage_end_to_end.ps1`: the storage HTTP check: announce, store, confirm (`0e982dd0005fabe4e90dd5921e5b1b165011b926`).
- `scripts/verify_api_end_to_end.ps1`: the API HTTP check: a document is prepared, not uploaded (`503fd55e31bb70d35e0818b37389653c92f36dde`).
- `scripts/verify_journey_branches.ps1`: the journey HTTP check: its documents are confirmed (`094ab4ef1481f79efe786f9f2a55388e066d6c37`).
- `scripts/verify_lifecycle_branches.ps1`: the lifecycle HTTP check: a waiting passport is not reported (`236663be91536f4b0a9b3460270c36b00de829c9`).
- `_ORVION_CANONICAL/26_state_machines.md`: canon 26: the waiting version (`33733d25b6e3aabe37e25a90303c68cd2753f528`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: when the document events are written (`b9e62bbc6b84e151681992871b7730569cacc9e5`).
- `_ORVION_CANONICAL/31_schema_draft.md`: canon 31: the new column and the request keys (`c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`a660c2c4cbee3c32b44944ccfbea599892d61ade`).
- `apps/web/src/lib/crm.ts`: the record reads and the remaining resend checks (`ca613ef8b24042fb078c4c7dd0911753b4cdf157`).
- `apps/web/src/lib/crm-forms.ts`: the form parsers with the request key (`3901721d5f84644f3c9e44b8b69b3da5e696b099`).
- `apps/web/src/lib/crm-forms.test.ts`: unit tests of the form parsers (`5ac81823dc1c46893db4727cfeb230598c241b27`).
- `apps/web/src/lib/crm-params.ts`: the time parser: a local time that does not exist is refused (`856b456e830d14406991bc46fb008dd58c9b58f2`).
- `apps/web/src/lib/crm-params.test.ts`: unit tests of the time parser (`56fd1edce277de61192b340fadf4681589114c6f`).
- `apps/web/src/app/actions/crm.ts`: the record actions (`0c443ee3e63e90c70190f2485ebb115c3f4928ad`).
- `apps/web/src/app/actions/finance.ts`: the finance actions (`81cd2265c8c0b2e3ba8a7c23bd62d8f148758957`).
- `apps/web/src/app/actions/desk.ts`: the service desk actions (`6cbda52f4f22266760bf3954d6ab43127cd063a9`).
- `apps/web/src/app/actions/admin.ts`: the administration actions (`d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac`).
- `apps/web/src/components/crm/write-forms.tsx`: the record forms (`c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749`).
- `apps/web/src/components/crm/finance-forms.tsx`: the finance forms (`843ee7d3b131708f9390db162e920456e9ede610`).
- `apps/web/src/components/crm/booking-money-forms.tsx`: the booking money forms (`6d8ffe2dc3a6f90ab9e3a1f285c6760bab77f829`).
- `apps/web/src/components/crm/desk-forms.tsx`: the service desk forms (`0f63135b1d33dd179f2340f6edfd710fb86c1ed8`).
- `apps/web/src/components/crm/admin-forms.tsx`: the administration forms (`429a5b0acf45da27fb8e5c7e50f9c45ede1b4523`).
- `apps/web/src/components/crm/feature-forms.tsx`: the feature switch forms (`cc598a0ea22abfeb383a4f40321cba565de32e19`).
- `apps/web/src/components/crm/list-forms.tsx`: the list forms (`8ed914ec725bbddc71341a111a11e14b7990c7cf`).
- `apps/web/src/components/crm/segment-forms.tsx`: the segment forms (`68eb51e8c5a3d0bfb5424b06bfd09f46c2d689ab`).
- `apps/web/src/components/crm/settings-forms.tsx`: the settings forms (`1be05f045e432926946d105582e6dd5c4f08b264`).
- `apps/web/src/app/[locale]/app/documents/page.tsx`: the document list (`651fdd4caed105715c3b0a1aa0159d3a79a511fa`).
- `apps/web/src/app/[locale]/app/documents/[id]/page.tsx`: the document page (`9740870ba0f24a2f9ec457c49a6b001ab649cd4c`).
- `apps/web/src/app/[locale]/app/documents/new/page.tsx`: the new document page (`404286cee2a99face828f8ad82317cb0f862f1d3`).
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`: the invoice page (`66e810d6d35326f9d4600104a3c2c042b6b2d4d6`).
- `apps/web/src/app/[locale]/app/invoices/new/page.tsx`: the new invoice page (`d603af12da919652b457ead91339a729e63a1539`).
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`: the new quotation page (`db0354cc3357354bc515eb36a04bfaea40314ab8`).
- `apps/web/src/app/[locale]/app/refunds/new/page.tsx`: the new refund page (`a18a0da4f25ea52fa449600919f15ce20136853b`).
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`: the new supplier payment page (`94f78f596568af5825a7b8f7188653e0da367140`).
- `apps/web/next.config.ts`: the response headers and the largest post (`d9d6c5d22711e26189398980935ad15e6de620e4`).
- `apps/web/messages/en.json`: the English texts (`5627d49ada31d60ca0fec940716fbe9f514212e3`).
- `apps/web/messages/ar.json`: the Arabic texts (`c9806655da1b180ac6dc68cc8ca8e3d08b0095d2`).
- `apps/web/e2e/support.ts`: the shared helper of the browser tests (`d904d90cb76bcf205c2e11c1717dc4b66091692c`).
- `apps/web/e2e/staff.ts`: the staff helper of the browser tests (`ddefa27f7b5191a3c0d4745f45597694ba30e35c`).
- `apps/web/e2e/finance.spec.ts`: browser tests of the money forms (`0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b`).
- `apps/web/e2e/calendar.spec.ts`: the browser test of the calendar (`217808ad8e2c72e6b02b94db19b64d292ce78dd3`).
- `apps/web/e2e/documents.spec.ts`: browser tests of documents and cut uploads (`8a111573eecf870234e3a29d4b4d493b38fed068`).
- `apps/web/e2e/quotations.spec.ts`: browser tests of quotations (`9b9d867996ece4b385cd0752c35bb9369c92cfa4`).
- `apps/web/e2e/bookings.spec.ts`: browser tests of bookings (`609314331c45ac119fc2ec0aeb918a17c13258f4`).
- `apps/web/e2e/service-desk.spec.ts`: browser tests of the service desk (`7348445094ee61e0fb48a4fd961f1785283bec1a`).
- `apps/web/e2e/marketing.spec.ts`: browser tests of marketing (`826bd45c2aaf7aa9f2d1df37aff0abf9b66a0c18`).
- `apps/web/e2e/company.spec.ts`: browser tests of the company pages (`91096afc48a1ed3f4a07a4204e622c3f4c8c9ccb`).
- `apps/web/e2e/stewards.spec.ts`: browser tests of the stewards (`0229bfff32fe55e2d9fa2501893330ba10087948`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`e2bbf57efb553347a8acf12b91b38cf78d5ad46a`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register: DOC-12 closed, DC-2 extended (`6674f34aa22a1d6dac5d96871dba8c050bbbdad0`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition (`bd62e3d8a990f0e97d97de4944c6100de6124bac`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the execution plan (`a786261da668002e627c4b402a3a336e2a810613`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 309 migrations and the measured suite (`18d3009a84fbe40bcb0e33be91655d498c13dcee`).

The database decides whether a record exists already and whether a file has arrived; the browser's opinion decides neither.

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec378/DECISION-SPEC-378.md`.

Pass 2 Adversarial Review: The rejected alternatives:

- a look-up before the write for money: two overlapping sends both find nothing and both write;
- a new table of request keys: the released table `idempotency_keys` already does it for six writes;
- publishing at once and repairing later: a cut upload hides a working document until somebody notices;
- a trigger on the storage tables: they belong to the storage service, and a check at confirmation reads the same fact;
- a higher limit for a post to the application: a host limits it whatever the application says;
- the general error page after a lost answer: it drops the form's key, so the next send would write a second record.

Independent check: Codex, an agent that did not write this change, read it in six rounds. It refused five versions; every accepted finding is repaired and has a test that fails without its repair. Round 6 accepted commit `0a40969` on 2026-12-28 (Workbench `data/records/batch6/fe4/spec378/independent/FINDINGS-codex-run6.md`). It read the source and ran no database and no browser. Its one low finding, that no test holds a document in the lists while a newer version waits, is a missing test and not a defect: owner Claude, trigger the next change of test 257, containment: the three lists already read the confirmed version.

Pass 3 Evidence Refresh: 2026-12-28.

Mutation evidence, on a local stack, Workbench `data/records/batch6/fe4/spec378/mutants/`: 67 of 67 deliberate faults fail a test, and all 20 checks of real overlaps with two connections pass. In some of them a document becomes confidential, or the member loses the right, while a confirmation waits for its lock: nothing is published.

On separate, empty local stacks, on the exact payload tree `45e3eee1a7342f660439d78fc97aa50bcdd595a4` or on a tree that differs from it only by the generated contract, the master reports, the manifest and the spelling of five fixed future days, three in test 257 and two in `quotations.spec.ts`, because the CRM accepts no future date in a test or a contract:

- the full pgTAP suite passes: 232 files / 5494 assertions;
- the HTTP checks pass: 525 checks in six scripts, 0 failed;
- type check, lint, Vitest (418 passed) and Knip exit 0, and the browser suite passes 354 at phone and desktop size with zero axe violations;
- the browser checks of account security, recovery and suspension pass: 26, 30 and 30.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-28T12:20Z (`primary-preflight-read.log`):

- 307 migrations, latest `20261224120000`, fingerprint `26f40ebd43097cb1c7d183c8d35ad997`, and no version from 20261226 on;
- 95 public tables, 82 catalog types, 696 values, 78 permissions and 323 `role_permissions` rows;
- no column `awaiting_file`, none of the eleven new functions (only the six released `_once` functions), and six allowed operation codes;
- `documents`, `document_versions`, `idempotency_keys`, `invoices`, `payments`, `refunds` and `quotations` hold 0 rows.

Recheck live at the deployment boundary.

Selected Version: SPEC-378; selected: the next unreserved number after SPEC-377, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `create_invoice`, `record_payment`, `record_supplier_payment`, `record_refund`, `create_quotation` (new optional last argument) | Finance and sales forms; HTTP checks; any API caller | WRITE | Test 257; `finance.spec.ts` and `quotations.spec.ts` send one form several times and count one record. A call without a key writes as before: tests 53 and the finance suites |
| `upload_document`, `add_document_version` (new optional last argument; the version waits) | Document forms; the four HTTP checks | WRITE | Test 257; `documents.spec.ts` cuts the sending for a first file and for a new version |
| `confirm_document_file` (new) | Document forms | WRITE | Test 257: missing, wrong size, wrong type, other member, lost right, lost sight of the document, overtaken version |
| Storage policies of the documents bucket | Upload and download links | WRITE | Test 257: the upload link needs the right and the second factor at that moment; a colleague reads the bytes only once they are confirmed; `verify_storage_end_to_end.ps1` |
| Expiry list, reminders, staff agenda and financial documents | Agenda, documents page, reminder job, finance staff | WRITE | Tests 81 and 257 and `verify_lifecycle_branches.ps1`: a waiting document is not reported |
| Retention proposals | Retention steward | WRITE | Test 257: a waiting version is not proposed for disposal |
| `upload_subscription_payment_proof` | Subscription payments | UNAFFECTED | Its version is current at once, as before; the full suite |
| Booking, service, traveller, service request, complaint, message, conversion and administration forms | Booking, service, marketing and administration staff | WRITE | `bookings.spec.ts`, `service-desk.spec.ts`, `marketing.spec.ts`, `company.spec.ts`, `stewards.spec.ts` |
| Every form that writes, when the answer is lost | Every user | WRITE | `lost-answer.spec.ts` and `use-action-state.test.ts`; an error that the server reports, and a page left open over a release (`finance.spec.ts`), open the error page |
| Response headers | Every browser | WRITE | `connect-src` gains one storage path only; `safety-net.spec.ts`, unchanged, still refuses a foreign origin |
| Generated database types and API contract | Web application; API readers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Event list, permission keys and catalog values | All | UNAFFECTED | No code is added; the two document events are written at confirmation |
| Tenant isolation, the other column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 232 files and 5494 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | The closed gap is recorded, 95 of 95 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins and every script except the four HTTP checks | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 69 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 68 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 70 | Step 71 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 68 | Step 69 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 69 | Step 70 | Step 71 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `public.idempotency_keys` with `app.record_idempotency_key` (six writes already use it), `app.authorize`, the integrity trigger of `document_versions`, the storage policy of the documents bucket, row-level security and the function grants.

Added Property: one request key makes one record in seven more writes, and the same key with other details is refused; a document version becomes current only when the stored file has the declared size and type, and only for the member who started the upload, still holds the right and can still read the document.

Causal Negative: each of the 67 deliberate faults above fails a test; with the migrations tests 46, 53, 81, 122, 135, 197 and 257 pass.

Positive Test Design: a form sent twice answers the first record; a stored file is confirmed and its version becomes current; a new version replaces the old one only after its own file arrived.

Negative Test Design:

- the same key with another amount, title, expiry or confidentiality is refused;
- a repeat by a member who lost the right, the second factor or the sight of the record is refused;
- a confirmation is refused once the document is out of the member's sight, also when that happened while it waited;
- a colleague cannot read bytes that are not confirmed;
- a missing file answers waiting; a wrong size, a wrong type and missing facts of the stored object are refused;
- another member, another company and `anon` can neither confirm nor store the file;
- a member's own table write cannot publish a version, move its clock or change its declared facts;
- a waiting document stays out of the expiry list, the agenda, the reminders, the financial documents and the disposal proposals.

Non-Empty Population Obligation: Before testing the refusals, test 257 creates two companies, their members, invoices, bills, quotations, documents and stored objects that its refusals touch.

Mutation Obligation: 67 of 67 deliberate faults are noticed; none is hidden.

Post-Implementation Proof Obligation: All of the following must hold:

- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the two ledger rows, the column, both checks, the eleven new functions (ten in `app`, one in `public`), the seven public functions with their key, the trigger and the two changed policies;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261226100000_a_document_version_needs_its_file.sql` contains `-- An interrupted upload never replaces a working document, and never publishes a document without its file.`; if so record Already Applied when its Git blob is e94e00ab615562f4d3d23e11b16703382c470bae, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the document migration: a version waits until its file is in storage), and change nothing else:

   ```text
   -- An interrupted upload never replaces a working document, and never publishes a document without its file.
   --
   -- FOUND (independent review of the 27 December repairs, SPEC-378): the browser now sends a document's file straight to
   --   storage, AFTER `upload_document` or `add_document_version` has committed. Both functions make the new version current
   --   at once. When the connection drops in between, a new document is published with no file behind it, and a new version
   --   hides the good file it replaces.
   --
   -- THE SHAPE.
   --   * `document_versions.awaiting_file` (default false) says that a version's file has not arrived. A CHECK keeps an
   --     awaiting version from ever being the current one.
   --   * `app.upload_document` and `app.add_document_version` keep their signatures and only prepare: the version waits, the
   --     document keeps the version it had, or has none yet, and `document_uploaded` / `document_version_created` is not
   --     recorded.
   --   * `app.confirm_document_file(version)` answers `waiting` while the object is not in storage; otherwise the version
   --     becomes current, the event is recorded, and it answers `current`. A version overtaken by a newer current one is
   --     recorded too, answers `earlier` and stays history. Asked again, it answers the same and writes nothing. Only the
   --     member who started the upload may ask, and only while the document is visible to them.
   --   * The step from waiting to arrived is an UPDATE under the member's own row rules, so a version of a document they can
   --     no longer read cannot be published by any door. `app.enforce_document_version_integrity` asks for the right, the
   --     uploader and, after taking the document's lock, the document as it is then; a member's own INSERT always waits and
   --     a member never sets `is_current`. The trigger `app.publish_document_version` then runs as the owner of the tables:
   --     it refuses an object whose size or media type is not the declared one, and moves the current version. No role can
   --     call it.
   --   * Bytes that have not been confirmed are read only by the member who sent them. The document's row, with a version
   --     that says it is waiting, stays visible to whoever may read that document.
   --   * Version numbers are given one at a time per document, so two uploads started together both succeed.
   --   * The retention clock `uploaded_at` starts when the file is confirmed, not when it was announced.
   --   * An upload link needs the right to add a version at the moment the link is made, not only when the upload began.
   --   * An awaiting version is not a superseded one, so retention never proposes its file for disposal; a document whose
   --     first file has not arrived is not in the expiry list, the agenda, the reminders or the financial documents.
   --
   -- DERIVED: no existing row changes; every version already stored is not waiting.
   --
   -- NOT CHANGED: `app.upload_subscription_payment_proof`, whose version is current at once, as before; the storage path,
   --   size and type rules; who may read a document; the reconciler, which goes on reporting a version whose object is
   --   missing.

   alter table public.document_versions
     add column awaiting_file boolean not null default false,
     add constraint document_versions_awaiting_is_not_current check (not (is_current and awaiting_file));

   comment on column public.document_versions.awaiting_file is
     'True until app.confirm_document_file finds this version''s file in storage. An awaiting version is never the current one.';

   CREATE OR REPLACE FUNCTION app.upload_document(p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_link_target_type text, p_link_target_id uuid, p_file_size bigint DEFAULT NULL::bigint, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_is_confidential boolean DEFAULT false)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_document_id uuid;
       v_target_ok boolean;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       if not exists (select 1 from public.catalog_values
                      where catalog_type_code = 'document_type' and code = p_document_type_code) then
           raise exception 'unknown document_type: %', p_document_type_code;
       end if;
       if lower(coalesce(p_file_type_code, '')) not in ('pdf', 'jpg', 'jpeg', 'png', 'webp') then
           raise exception 'file type % is not allowed (MVP: pdf, jpg, jpeg, png, webp)', p_file_type_code;
       end if;
       if p_file_size is not null and p_file_size <= 0 then
           raise exception 'file_size must be greater than zero';
       end if;
       if not exists (select 1 from public.catalog_values
                      where catalog_type_code = 'document_link_target_type' and code = p_link_target_type) then
           raise exception 'unknown document_link_target_type: %', p_link_target_type;
       end if;

       -- Placement rules (16): passport at passenger level; ticket/visa/hotel_voucher at booking item level.
       if p_document_type_code = 'passport' and p_link_target_type <> 'passenger' then
           raise exception 'passport documents are stored at passenger level';
       end if;
       if p_document_type_code in ('ticket', 'visa', 'hotel_voucher') and p_link_target_type <> 'booking_item' then
           raise exception '% documents are stored at booking item level', p_document_type_code;
       end if;

       -- Target entity must exist in the caller's tenant.
       v_target_ok := case p_link_target_type
           when 'passenger'    then exists (select 1 from public.passengers    where id = p_link_target_id and tenant_id = v_tenant)
           when 'booking'      then exists (select 1 from public.bookings       where id = p_link_target_id and tenant_id = v_tenant)
           when 'booking_item' then exists (select 1 from public.booking_items  where id = p_link_target_id and tenant_id = v_tenant)
           when 'invoice'      then exists (select 1 from public.invoices       where id = p_link_target_id and tenant_id = v_tenant)
           when 'receipt'      then exists (select 1 from public.receipts       where id = p_link_target_id and tenant_id = v_tenant)
           when 'supplier'     then exists (select 1 from public.suppliers      where id = p_link_target_id and tenant_id = v_tenant)
           else false
       end;
       if not v_target_ok then
           raise exception '% target % is not in your tenant (or that target type is not yet supported)',
               p_link_target_type, p_link_target_id;
       end if;

       perform app.authorize('UPLOAD_DOCUMENT');

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       insert into public.documents (
           tenant_id, document_type_code, title, lifecycle_status_code,
           is_confidential, expires_at, created_by
       ) values (
           v_tenant, p_document_type_code, p_title, 'active',
           p_is_confidential, p_expires_at, v_actor
       ) returning id into v_document_id;

       -- `version_number`, `storage_path` and `uploaded_by` are omitted on purpose: the integrity
       -- trigger derives all three. Naming them here would re-create the illusion that this function
       -- decides them.
       -- The file has not arrived yet, so the version waits: `app.confirm_document_file` makes it current,
       -- and records `document_uploaded`, once the object is in storage.
       insert into public.document_versions (
           tenant_id, document_id, file_name, file_type_code, file_size, is_current, awaiting_file
       ) values (
           v_tenant, v_document_id, p_file_name, lower(p_file_type_code), p_file_size, false, true
       );

       insert into public.document_links (
           tenant_id, document_id, passenger_id, booking_id, booking_item_id,
           invoice_id, receipt_id, supplier_id, created_by
       ) values (
           v_tenant, v_document_id,
           case when p_link_target_type = 'passenger'    then p_link_target_id end,
           case when p_link_target_type = 'booking'      then p_link_target_id end,
           case when p_link_target_type = 'booking_item' then p_link_target_id end,
           case when p_link_target_type = 'invoice'      then p_link_target_id end,
           case when p_link_target_type = 'receipt'      then p_link_target_id end,
           case when p_link_target_type = 'supplier'     then p_link_target_id end,
           v_actor
       );

       perform app.record_event(
           v_tenant, 'document_linked', 'document', v_document_id, v_actor,
           null, p_link_target_type, null,
           jsonb_build_object('link_target_type', p_link_target_type, 'link_target_id', p_link_target_id),
           'info'
       );

       return v_document_id;
   end;
   $function$;

   comment on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) is
     'Creates a document, its first version and its link. The storage path is NOT a parameter: it is derived by app.document_storage_path and cannot be influenced by the caller on any path. The version waits for app.confirm_document_file.';

   revoke execute on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) from public;
   grant  execute on function app.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean) to authenticated;

   CREATE OR REPLACE FUNCTION app.add_document_version(p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint DEFAULT NULL::bigint)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_doc record;
       v_version_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if lower(coalesce(p_file_type_code, '')) not in ('pdf', 'jpg', 'jpeg', 'png', 'webp') then
           raise exception 'file type % is not allowed (MVP: pdf, jpg, jpeg, png, webp)', p_file_type_code;
       end if;

       select id, lifecycle_status_code, is_archived
         into v_doc
       from public.documents
       where id = p_document_id and tenant_id = v_tenant;
       if not found then
           raise exception 'document is not in your tenant';
       end if;
       if v_doc.is_archived or v_doc.lifecycle_status_code = 'archived' then
           raise exception 'cannot add a version to an archived document';
       end if;

       perform app.authorize('CREATE_DOCUMENT_VERSION');

       -- The working version stays in place: `app.confirm_document_file` replaces it once the file is in storage.
       insert into public.document_versions (
           tenant_id, document_id, file_name, file_type_code, file_size, is_current, awaiting_file
       ) values (
           v_tenant, p_document_id, p_file_name, lower(p_file_type_code), p_file_size, false, true
       ) returning id into v_version_id;

       return v_version_id;
   end;
   $function$;

   comment on function app.add_document_version(uuid, text, text, bigint) is
     'Prepares a new version of a document. Version number, storage path and uploader are all system-derived; a version''s identity is immutable once written. The working version stays until app.confirm_document_file.';

   revoke execute on function app.add_document_version(uuid, text, text, bigint) from public;
   grant  execute on function app.add_document_version(uuid, text, text, bigint) to authenticated;

   create function app.publish_document_version()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
   as $function$
   declare
       v_actor uuid := app.current_user_id();
       v_doc record;
       v_stored jsonb;
       v_overtaken boolean;
   begin
       -- service_role / migration path, as in app.enforce_document_version_integrity.
       if (select auth.uid()) is null then
           return null;
       end if;

       select o.metadata into v_stored
       from storage.objects o
       where o.bucket_id = app.document_bucket() and o.name = new.storage_path;
       if not found then
           raise exception 'the file of this version is not in storage' using errcode = '23514';
       end if;

       -- Storage measured the file itself. One that is not the declared size and type is another file: it is never
       -- published, and because a stored object is never replaced, the member sends a new version.
       if (new.file_size is not null and (v_stored ->> 'size')::bigint is distinct from new.file_size)
          or lower(split_part(coalesce(v_stored ->> 'mimetype', ''), ';', 1)) is distinct from
             (case new.file_type_code when 'pdf' then 'application/pdf' when 'jpg' then 'image/jpeg'
                   else 'image/' || new.file_type_code end) then
           raise exception 'the stored file is not the one this version describes' using errcode = '23514';
       end if;

       -- The integrity trigger holds the document's lock: two uploads of one document arrive one after the other.
       select d.document_type_code, d.current_version_id, d.is_archived, d.lifecycle_status_code
         into v_doc
       from public.documents d
       where d.id = new.document_id and d.tenant_id = new.tenant_id;
       if v_doc.is_archived or v_doc.lifecycle_status_code = 'archived' then
           raise exception 'cannot add a version to an archived document';
       end if;

       v_overtaken := exists (select 1 from public.document_versions dv
                               where dv.document_id = new.document_id and dv.tenant_id = new.tenant_id
                                 and dv.is_current and dv.version_number > new.version_number);
       if not v_overtaken then
           -- Demote first: the partial unique index permits one current version per document.
           update public.document_versions set is_current = false
           where document_id = new.document_id and tenant_id = new.tenant_id and is_current;
           update public.document_versions set is_current = true where id = new.id;
           update public.documents set current_version_id = new.id, updated_at = now() where id = new.document_id;
       end if;

       if v_doc.current_version_id is null then
           perform app.record_event(
               new.tenant_id, 'document_uploaded', 'document', new.document_id, v_actor,
               null, 'active', null,
               jsonb_build_object('document_type_code', v_doc.document_type_code, 'file_type_code', new.file_type_code,
                                  'version_id', new.id),
               'info'
           );
       else
           perform app.record_event(
               new.tenant_id, 'document_version_created', 'document', new.document_id, v_actor,
               null, 'active', null,
               jsonb_build_object('version_id', new.id, 'file_type_code', new.file_type_code)
                 || case when v_overtaken then jsonb_build_object('overtaken', true) else '{}'::jsonb end,
               'info'
           );
       end if;
       return null;
   end;
   $function$;

   comment on function app.publish_document_version() is
     'The one place where a document version becomes the current one: a trigger on the step from waiting to arrived, once storage holds the declared file.';

   revoke execute on function app.publish_document_version() from public;

   create trigger document_versions_publish_arrived
       after update of awaiting_file on public.document_versions
       for each row when (old.awaiting_file and not new.awaiting_file)
       execute function app.publish_document_version();

   create function app.confirm_document_file(p_version_id uuid)
    returns text
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_version record;
   begin
       if app.current_tenant_id() is null then
           raise exception 'no active tenant for caller';
       end if;

       -- Everything here is read and written under the caller's own row rules.
       select dv.awaiting_file, dv.storage_path, dv.document_id, d.document_type_code
         into v_version
       from public.document_versions dv
       join public.documents d on d.id = dv.document_id and d.tenant_id = dv.tenant_id
       where dv.id = p_version_id and dv.uploaded_by = app.current_user_id();
       if not found then
           raise exception 'the upload is not in your tenant, or it is not yours';
       end if;

       -- The right is asked before any answer, so a member who lost it is told that and not that a file is missing.
       perform app.authorize(case when v_version.document_type_code = 'payment_proof' then 'MANAGE_TENANT_SETTINGS'
                                  else 'CREATE_DOCUMENT_VERSION' end);

       if v_version.awaiting_file then
           if not exists (select 1 from storage.objects o
                           where o.bucket_id = app.document_bucket() and o.name = v_version.storage_path) then
               return 'waiting';
           end if;
           -- Wait here for whoever is working on the document, while this holds nothing else. The update then starts after the
           -- wait, so the integrity trigger asks for the right and the sight of the document as they are now.
           perform 1 from public.documents d where d.id = v_version.document_id for no key update;
           update public.document_versions set awaiting_file = false where id = p_version_id and awaiting_file;
       end if;

       select dv.is_current into v_version from public.document_versions dv where dv.id = p_version_id;
       if not found then
           raise exception 'the upload is not in your tenant, or it is not yours';
       end if;
       return case when v_version.is_current then 'current' else 'earlier' end;
   end;
   $function$;

   comment on function app.confirm_document_file(uuid) is
     'Makes the caller''s uploaded version current once its file is in storage. Answers waiting, current or earlier; asked again it writes nothing.';

   revoke execute on function app.confirm_document_file(uuid) from public;
   grant  execute on function app.confirm_document_file(uuid) to authenticated;

   CREATE OR REPLACE FUNCTION app.enforce_document_version_integrity()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_actor uuid;
       v_doc_type text;
   begin
       -- service_role / migration path (canon 35 principle 6), consistent with every other guard here.
       if (select auth.uid()) is null then
           if tg_op = 'INSERT' and new.storage_path is null then
               new.storage_path := app.document_storage_path(
                   new.tenant_id, new.document_id, coalesce(new.version_number, 1));
           end if;
           return new;
       end if;

       -- LIC-3: a version of a payment-proof document costs MANAGE_TENANT_SETTINGS, the permission its
       -- RPC charges, because CREATE_DOCUMENT_VERSION is gated on the `documents` entitlement that a
       -- `starter` tenant does not have -- and paying for your plan cannot be a plan feature. If the
       -- parent is not visible the lookup yields NULL and we fall through to the STRICTER default,
       -- which is the safe direction (BOOK-1: an RLS-filtered read must never weaken a guard).
       select d.document_type_code into v_doc_type
       from public.documents d
       where d.id = new.document_id and d.tenant_id = new.tenant_id;

       -- Direct DML now costs the same permission the RPC always charged. Every role holding
       -- UPLOAD_DOCUMENT also holds CREATE_DOCUMENT_VERSION (verified against the live seed), so this
       -- adds no new barrier to any legitimate upload.
       if v_doc_type = 'payment_proof' then
           perform app.authorize('MANAGE_TENANT_SETTINGS');
       else
           perform app.authorize('CREATE_DOCUMENT_VERSION');
       end if;

       v_actor := app.current_user_id();

       if tg_op = 'INSERT' then
           -- One number at a time: without this lock two uploads started together both take the same next number.
           perform 1 from public.documents d2
           where d2.id = new.document_id and d2.tenant_id = new.tenant_id
           for no key update;

           -- A member's version always waits for its file. Only the payment proof of a subscription is current at once.
           if current_user <> 'postgres' and v_doc_type is distinct from 'payment_proof' then
               new.awaiting_file := true;
               new.is_current := false;
           end if;

           -- Derived, not accepted. Whatever the caller sent for these four columns is discarded --
           -- that discarding IS the security property, exactly as in SPEC-155.
           new.version_number := coalesce((
               select max(dv.version_number)
               from public.document_versions dv
               where dv.document_id = new.document_id and dv.tenant_id = new.tenant_id
           ), 0) + 1;

           new.storage_path := app.document_storage_path(
               new.tenant_id, new.document_id, new.version_number);

           new.uploaded_by := v_actor;

           -- DOC-7: the retention clock. Every RPC takes the column default; so does this door now.
           new.uploaded_at := now();
           return new;
       end if;

       -- UPDATE: the identity of a version is immutable, and so is what its file was checked against.
       -- Its clock starts once, when its file is confirmed.
       if new.document_id    is distinct from old.document_id
          or new.tenant_id      is distinct from old.tenant_id
          or new.version_number is distinct from old.version_number
          or new.storage_path   is distinct from old.storage_path
          or new.uploaded_by    is distinct from old.uploaded_by
          or new.file_type_code is distinct from old.file_type_code
          or new.file_size      is distinct from old.file_size
          or new.uploaded_at    is distinct from old.uploaded_at then
           raise exception
               'a document version''s identity is immutable: add a new version instead of rewriting one'
               using errcode = 'insufficient_privilege';
       end if;

       -- Which version people open is decided by app.publish_document_version, which looks at the stored file.
       if current_user <> 'postgres'
          and (new.is_current is distinct from old.is_current or (new.awaiting_file and not old.awaiting_file)) then
           raise exception 'a document version is published only by app.confirm_document_file'
               using errcode = 'insufficient_privilege';
       end if;

       -- The file arrived. A member who can no longer see the document does not change the file others open. The lock is never
       -- waited for here: app.confirm_document_file holds it already, and an update that waited while it holds a version could
       -- use a right that was taken away meanwhile, or block another confirmation for good.
       if old.awaiting_file and not new.awaiting_file then
           perform 1 from public.documents d2
           where d2.id = new.document_id and d2.tenant_id = new.tenant_id
           for no key update nowait;
           if not found or old.uploaded_by is distinct from v_actor then
               raise exception 'the upload is not in your tenant, or it is not yours' using errcode = 'insufficient_privilege';
           end if;
           new.uploaded_at := now();
       end if;

       return new;
   end
   $function$;

   CREATE OR REPLACE FUNCTION app.suppress_held_retention_candidate()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   begin
       if new.finding_type_code = 'retention_expired'
          and exists (
              select 1
              from public.document_versions dv
              join public.documents d
                on d.tenant_id = dv.tenant_id and d.id = dv.document_id
              where dv.tenant_id = new.tenant_id
                and dv.id = new.document_version_id
                and (d.legal_hold_active or dv.awaiting_file)
          ) then
           return null;
       end if;
       return new;
   end
   $function$;

   alter policy documents_write_own_tenant on storage.objects
     with check (
       bucket_id = 'documents'
       and (storage.foldername(name))[1] = (select app.current_tenant_id())::text
       and exists (
         select 1 from public.document_versions dv
         join public.documents d on d.id = dv.document_id and d.tenant_id = dv.tenant_id
         where dv.storage_path = objects.name
           and dv.uploaded_by = (select app.current_user_id())
           and app.has_permission(case when d.document_type_code = 'payment_proof' then 'MANAGE_TENANT_SETTINGS'
                                       else 'CREATE_DOCUMENT_VERSION' end)
       )
       and (select app.mfa_satisfied())
     );

   -- Bytes nobody has checked yet are for the member who sent them, not for whoever may read the finished document.
   alter policy documents_read_own_tenant on storage.objects
     using (
       bucket_id = 'documents'
       and (storage.foldername(name))[1] = (select app.current_tenant_id())::text
       and exists (
         select 1 from public.document_versions dv
         where dv.storage_path = objects.name
           and (not dv.awaiting_file or dv.uploaded_by = (select app.current_user_id()))
       )
     );

   -- The documents that have a version still waiting for its file, among those the caller may see: the member's own row rules
   -- decide. The three lists below ask this once each. Reading `document_versions` inside them instead would plan the rules of
   -- documents, their links and every linked record once more on every call; this is planned only when a listed document has no
   -- current version.
   create function app.documents_awaiting_file()
   returns uuid[]
   language sql
   stable
   security invoker
   set search_path = ''
   as $$
       select coalesce(array_agg(distinct w.document_id), '{}')
       from public.document_versions w
       where w.tenant_id = app.current_tenant_id()
         and w.awaiting_file;
   $$;

   comment on function app.documents_awaiting_file() is
     'The documents the caller may see that have a version whose file has not arrived. Runs under the caller''s row rules.';

   revoke execute on function app.documents_awaiting_file() from public;
   grant execute on function app.documents_awaiting_file() to authenticated;

   -- A document whose first file has not arrived is not yet a document to act on. Each of these four is its earlier body
   -- with that one condition more; rights are kept by `create or replace`.
   create or replace function app.expiring_documents(
       p_within_days integer default 30
   )
   returns table (
       document_id uuid,
       document_type_code text,
       title text,
       expires_at timestamptz,
       days_until_expiry integer,
       is_confidential boolean
   )
   language plpgsql
   stable
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_within_days is null or p_within_days < 0 then
           raise exception 'p_within_days must be zero or positive';
       end if;

       return query
       select
           d.id,
           d.document_type_code,
           d.title,
           d.expires_at,
           (d.expires_at::date - current_date) as days_until_expiry,
           d.is_confidential
       from public.documents d
       where d.tenant_id = v_tenant
         and d.expires_at is not null
         and d.is_archived = false
         and d.lifecycle_status_code <> 'archived'
         and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
         and d.expires_at <= now() + make_interval(days => p_within_days)
       order by d.expires_at;
   end;
   $$;

   create or replace function app.reminders_due()
   returns table (
       tenant_id uuid,
       kind text,
       entity_type text,
       entity_id uuid,
       window_key text,
       title text,
       body text,
       owner_ids uuid[],
       branch_id uuid,
       department_id uuid
   )
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       with clock as (
           select (now() at time zone 'Africa/Cairo')::date as today
       ), cfg as (
           select t.id as tenant_id,
                  coalesce(s.expiry_lead_days, '{90,30,7}'::integer[]) as expiry_days,
                  coalesce(s.payment_lead_days, 7) as payment_days,
                  coalesce(s.quotation_lead_days, 2) as quotation_days
           from public.tenants t
           left join public.tenant_settings s on s.tenant_id = t.id
       ), open_booking as (
           select b.id, b.tenant_id, b.booking_reference, b.travel_start_date, b.owner_user_id,
                  coalesce(b.owner_branch_id, b.branch_id) as branch_id,
                  coalesce(b.owner_department_id, b.department_id) as department_id
           from public.bookings b
           where not b.is_archived
             and b.booking_status_code not in ('completed', 'cancelled', 'void', 'refunded')
       ), open_item as (
           select bi.id, bi.tenant_id, bi.booking_id, coalesce(bi.owner_user_id, b.owner_user_id) as owner_user_id,
                  b.booking_reference, b.travel_start_date,
                  coalesce(bi.owner_branch_id, b.branch_id) as branch_id,
                  coalesce(bi.owner_department_id, b.department_id) as department_id
           from public.booking_items bi
           join open_booking b on b.id = bi.booking_id and b.tenant_id = bi.tenant_id
           where not bi.is_archived and bi.base_status_code not in ('completed', 'cancelled', 'no_show')
       ), traveller as (
           select p.id, p.tenant_id, p.full_name, p.passport_expiry_date, p.visa_expiry_date,
                  coalesce(o.branch_id, p.branch_id, cu.branch_id) as branch_id,
                  o.owner_ids, o.owner_ids is not null as is_travelling
           from public.passengers p
           left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
           left join lateral (
               select array_agg(distinct i.owner_user_id) as owner_ids,
                      (array_agg(i.branch_id order by i.travel_start_date, i.id))[1] as branch_id
               from public.booking_item_passengers bp
               join open_item i on i.id = bp.booking_item_id and i.tenant_id = bp.tenant_id
               where bp.passenger_id = p.id and bp.tenant_id = p.tenant_id
           ) o on true
           where not p.is_archived
       ), dated as (
           select t.tenant_id, 'passport_expiry' as kind, 'passenger' as entity_type, t.id as entity_id,
                  t.passport_expiry_date as due_on, 'Passport expiring' as title,
                  'The passport of ' || t.full_name as subject,
                  t.owner_ids, t.branch_id, null::uuid as department_id
           from traveller t
           where t.passport_expiry_date is not null
           union all
           -- A visa matters only while its holder is still travelling; most lapse by themselves after the trip.
           select t.tenant_id, 'document_expiry', 'passenger', t.id, v.due_on, 'Visa expiring',
                  'The visa of ' || t.full_name, t.owner_ids, t.branch_id, null::uuid
           from traveller t
           cross join lateral (
               select t.visa_expiry_date as due_on
               union
               select a.expires_on
               from public.booking_item_visa_applications a
               join open_item i on i.id = a.booking_item_id and i.tenant_id = a.tenant_id
               where a.passenger_id = t.id and a.tenant_id = t.tenant_id and a.is_active
           ) v
           where t.is_travelling and v.due_on is not null
           union all
           -- A confidential document is named by nothing but its existence.
           select d.tenant_id, 'document_expiry', 'document', d.id, (d.expires_at at time zone 'Africa/Cairo')::date,
                  'Document expiring',
                  case when d.is_confidential then 'A confidential document' else 'The document ' || d.title end,
                  array[d.created_by], l.branch_id, l.department_id
           from public.documents d
           left join lateral (
               select coalesce(b.owner_branch_id, b.branch_id, p.branch_id, cu.branch_id) as branch_id,
                      coalesce(b.owner_department_id, b.department_id) as department_id
               from public.document_links k
               left join public.booking_items bi on bi.id = k.booking_item_id and bi.tenant_id = k.tenant_id
               left join public.bookings b on b.id = coalesce(k.booking_id, bi.booking_id) and b.tenant_id = k.tenant_id
               left join public.passengers p on p.id = k.passenger_id and p.tenant_id = k.tenant_id
               left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
               where k.document_id = d.id and k.tenant_id = d.tenant_id
                 and (b.id is not null or p.id is not null)
               order by b.id nulls last, p.id
               limit 1
           ) l on true
           where not d.is_archived and d.lifecycle_status_code = 'active' and d.expires_at is not null
             and not (d.current_version_id is null
                      and exists (select 1 from public.document_versions w where w.document_id = d.id and w.awaiting_file))
       ), owed as (
           select i.id, i.tenant_id, i.booking_id, i.customer_id, i.invoice_number, i.due_date, i.currency_code, i.created_by,
                  i.total_amount - coalesce((
                      select sum(coalesce(a.allocated_amount_invoice_currency, a.allocated_amount))
                      from public.payment_allocations a
                      where a.tenant_id = i.tenant_id and a.invoice_id = i.id), 0) as outstanding
           from public.invoices i
           where i.voided_at is null and not i.is_archived
             and i.status_code in ('issued', 'partially_paid', 'overdue')
       )
       -- Passports, visas and documents: the smallest lead-day window that the date has reached.
       select d.tenant_id, d.kind, d.entity_type, d.entity_id, d.due_on || '/' || w.lead_day,
              d.title, d.subject || ' expires on ' || d.due_on || '.',
              d.owner_ids, d.branch_id, d.department_id
       from dated d
       cross join clock c
       join cfg on cfg.tenant_id = d.tenant_id
       cross join lateral (
           select min(u.lead_day) as lead_day
           from unnest(cfg.expiry_days) as u(lead_day)
           where d.due_on - c.today <= u.lead_day
       ) w
       where d.due_on >= c.today and w.lead_day is not null
       union all
       select o.tenant_id, 'payment_due', 'invoice', o.id, o.due_date::text, 'Payment due',
              'Invoice ' || o.invoice_number || ' has ' || to_char(o.outstanding, 'FM999,999,999,999,990.00') || ' '
                  || o.currency_code || ' outstanding, due on ' || o.due_date || '.',
              array[coalesce(b.owner_user_id, o.created_by)],
              coalesce(b.owner_branch_id, b.branch_id, cu.branch_id), coalesce(b.owner_department_id, b.department_id)
       from owed o
       cross join clock c
       join cfg on cfg.tenant_id = o.tenant_id
       join public.customers cu on cu.id = o.customer_id and cu.tenant_id = o.tenant_id
       left join public.bookings b on b.id = o.booking_id and b.tenant_id = o.tenant_id
       where o.outstanding > 0 and o.due_date between c.today and c.today + cfg.payment_days
       union all
       -- Travel is close and money is still open. One line per currency: amounts are never added across currencies.
       select b.tenant_id, 'payment_due', 'booking', b.id, b.travel_start_date::text, 'Unpaid balance before travel',
              'Booking ' || b.booking_reference || ' travels on ' || b.travel_start_date || ' with '
                  || m.balances || ' outstanding.',
              array[b.owner_user_id], b.branch_id, b.department_id
       from open_booking b
       cross join clock c
       join cfg on cfg.tenant_id = b.tenant_id
       cross join lateral (
           select string_agg(to_char(x.amount, 'FM999,999,999,999,990.00') || ' ' || x.currency_code, ' and '
                             order by x.currency_code) as balances
           from (select o.currency_code, sum(o.outstanding) as amount
                 from owed o
                 where o.booking_id = b.id and o.tenant_id = b.tenant_id and o.outstanding > 0
                 group by o.currency_code) x
       ) m
       where m.balances is not null and b.travel_start_date between c.today and c.today + cfg.payment_days
       union all
       -- One reminder per booking item and deadline, however many segments and travellers share it.
       select i.tenant_id, 'ticketing_deadline', 'booking_item', i.id,
              extract(epoch from g.ticketing_deadline_at)::bigint || '/' || w.hours,
              'Ticketing deadline',
              'Booking ' || i.booking_reference || ' has ' || g.segments || ' flight segment(s) without a ticket number. The deadline is '
                  || to_char(g.ticketing_deadline_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.',
              array[i.owner_user_id], i.branch_id, i.department_id
       from (
           select s.tenant_id, s.booking_item_id, s.ticketing_deadline_at, count(*) as segments
           from public.booking_item_flight_segments s
           where s.is_active and s.ticket_number is null
             and s.ticketing_deadline_at > now() and s.ticketing_deadline_at <= now() + interval '48 hours'
           group by s.tenant_id, s.booking_item_id, s.ticketing_deadline_at
       ) g
       join open_item i on i.id = g.booking_item_id and i.tenant_id = g.tenant_id
       cross join lateral (
           select case when g.ticketing_deadline_at <= now() + interval '24 hours' then 24 else 48 end as hours
       ) w
       union all
       select q.tenant_id, 'quotation_expiry', 'quotation', q.id, extract(epoch from q.valid_until)::bigint::text,
              'Quotation expiring',
              'Quotation ' || q.quotation_number || ' is valid until '
                  || to_char(q.valid_until at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time and has no answer yet.',
              array[q.owner_user_id], q.owner_branch_id, q.owner_department_id
       from public.quotations q
       cross join clock c
       join cfg on cfg.tenant_id = q.tenant_id
       where not q.is_archived and q.quotation_status_code = 'sent' and q.valid_until > now()
         and (q.valid_until at time zone 'Africa/Cairo')::date <= c.today + cfg.quotation_days;
   $$;

   create or replace function app.staff_agenda(p_from date, p_to date)
   returns table (
       agenda_on date,
       starts_at timestamptz,
       kind text,
       title text,
       reference text,
       entity_type text,
       entity_id uuid,
       booking_id uuid,
       amount numeric,
       currency_code text,
       open_checks integer
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
       v_lo timestamptz;
       v_hi timestamptz;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 61 then
           raise exception 'the agenda needs a first and a last day, at most 62 days in all' using errcode = '22023';
       end if;
       -- The window as instants: from the first Cairo midnight up to, not including, the one after the last day.
       v_lo := p_from::timestamp at time zone 'Africa/Cairo';
       v_hi := (p_to + 1)::timestamp at time zone 'Africa/Cairo';

       return query
       with live_booking as (
           select b.id, b.title, b.booking_reference, b.travel_start_date, b.travel_end_date, b.booking_status_code
           from public.bookings b
           where b.tenant_id = v_tenant and not b.is_archived and b.booking_status_code not in ('cancelled', 'void', 'refunded')
       ),
       live_item as (
           select i.id, b.id as booking_id, b.booking_reference
           from public.booking_items i
           join live_booking b on b.id = i.booking_id
           where i.tenant_id = v_tenant and not i.is_archived and i.base_status_code not in ('cancelled', 'no_show')
       ),
       entry as (
           select null::date as d, t.due_at as ts, 'task_due'::text as k, t.title as ttl, null::text as ref,
                  'task'::text as et, t.id as eid, null::uuid as bid, null::numeric as amt, null::text as cur, null::integer as checks
           from public.tasks t
           where t.tenant_id = v_tenant and not t.is_archived and t.task_status_code in ('open', 'in_progress', 'overdue')
             and t.due_at >= v_lo and t.due_at < v_hi
           union all
           select b.travel_start_date, null, 'booking_start', b.title, b.booking_reference, 'booking', b.id, b.id, null, null,
                  -- Counted only while there is still time to act.
                  case when b.travel_start_date >= v_today and b.booking_status_code <> 'completed' then
                      (select count(*)::integer from app.booking_departure_checklist(b.id) c where not c.is_ok) end
           from live_booking b where b.travel_start_date between p_from and p_to
           union all
           select b.travel_end_date, null, 'booking_end', b.title, b.booking_reference, 'booking', b.id, b.id, null, null, null
           from live_booking b where b.travel_end_date between p_from and p_to
           union all
           -- One line per flight of a booking, however many passengers are on it.
           select null, f.departs_at, case when f.is_return then 'flight_return' else 'flight_departure' end,
                  f.airline_code || f.flight_number || ' ' || f.origin_airport_code || '-' || f.destination_airport_code,
                  f.booking_reference, 'booking', f.booking_id, f.booking_id, null, null, null
           from (
               select distinct s.departs_at, s.airline_code, s.flight_number, s.origin_airport_code, s.destination_airport_code,
                      i.booking_reference, i.booking_id,
                      -- Going back to an airport the same traveller left earlier on this booking.
                      exists (select 1 from public.booking_item_flight_segments o
                              join live_item oi on oi.id = o.booking_item_id
                              where oi.booking_id = i.booking_id and o.is_active
                                and o.passenger_id is not distinct from s.passenger_id
                                and o.departs_at < s.departs_at
                                and o.origin_airport_code = s.destination_airport_code) as is_return
               from public.booking_item_flight_segments s
               join live_item i on i.id = s.booking_item_id
               where s.is_active and s.departs_at >= v_lo and s.departs_at < v_hi
           ) f
           union all
           select h.day, null, h.k, h.hotel_name, i.booking_reference, 'booking', i.booking_id, i.booking_id, null, null, null
           from (
               select s.booking_item_id, s.hotel_name, e.k, e.day
               from public.booking_item_hotel_stays s
               cross join lateral (values ('hotel_check_in', s.check_in_on), ('hotel_check_out', s.check_out_on)) as e(k, day)
               where s.is_active and e.day between p_from and p_to
           ) h
           join live_item i on i.id = h.booking_item_id
           union all
           select null, l.pickup_at, 'transfer', l.pickup_location || ' - ' || l.dropoff_location, i.booking_reference,
                  'booking', i.booking_id, i.booking_id, null, null, null
           from public.booking_item_transfer_legs l
           join live_item i on i.id = l.booking_item_id
           where l.is_active and l.pickup_at >= v_lo and l.pickup_at < v_hi
           union all
           select distinct null::date, s.ticketing_deadline_at, 'ticketing_deadline',
                  s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
                  i.booking_reference, 'booking', i.booking_id, i.booking_id, null::numeric, null::text, null::integer
           from public.booking_item_flight_segments s
           join live_item i on i.id = s.booking_item_id
           where s.is_active and s.ticket_number is null and s.ticketing_deadline_at >= v_lo and s.ticketing_deadline_at < v_hi
           union all
           select p.passport_expiry_date, null, 'passport_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
           from public.passengers p
           where p.tenant_id = v_tenant and not p.is_archived and p.passport_expiry_date between p_from and p_to
           union all
           -- The date on the passenger and the one on an application are often the same visa: one line per date.
           select v.day, null, 'visa_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
           from (
               select x.id as pax_id, x.visa_expiry_date as day from public.passengers x where x.tenant_id = v_tenant
               union
               select a.passenger_id, a.expires_on
               from public.booking_item_visa_applications a
               join live_item i on i.id = a.booking_item_id
               where a.is_active
           ) v
           join public.passengers p on p.id = v.pax_id and not p.is_archived
           where v.day between p_from and p_to
           union all
           select (d.expires_at at time zone 'Africa/Cairo')::date, null, 'document_expiry', d.title, null, 'document', d.id, null, null, null, null
           from public.documents d
           where d.tenant_id = v_tenant and not d.is_archived and d.lifecycle_status_code = 'active'
             and d.expires_at >= v_lo and d.expires_at < v_hi
             and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
           union all
           select i.due_date, null, 'payment_due', c.full_name, i.invoice_number, 'invoice', i.id, i.booking_id, o.owed, i.currency_code, null
           from public.invoices i
           left join public.customers c on c.id = i.customer_id
           cross join lateral (
               select i.total_amount - coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) as owed
               from public.payment_allocations pa where pa.invoice_id = i.id) o
           where i.tenant_id = v_tenant and not i.is_archived and i.voided_at is null
             and i.status_code in ('issued', 'partially_paid', 'overdue')
             and i.due_date between p_from and p_to and o.owed > 0
           union all
           select null, q.valid_until, 'quotation_expiry', c.full_name, q.quotation_number, 'quotation', q.id, null, null, null, null
           from public.quotations q
           left join public.customers c on c.id = q.customer_id
           where q.tenant_id = v_tenant and not q.is_archived and q.quotation_status_code = 'sent'
             and q.valid_until >= v_lo and q.valid_until < v_hi
           union all
           -- Somebody born on 29 February is greeted on the 28th in a common year.
           select g.day::date, null, 'birthday', p.full_name, null, 'passenger', p.id, null, null, null, null
           from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as g(day)
           join public.passengers p
             on p.date_of_birth < g.day::date
            and (to_char(p.date_of_birth, 'MMDD') = to_char(g.day, 'MMDD')
                 or (to_char(p.date_of_birth, 'MMDD') = '0229' and to_char(g.day, 'MMDD') = '0228'
                     and to_char(g.day + interval '1 day', 'MMDD') = '0301'))
           where p.tenant_id = v_tenant and not p.is_archived
       )
       select coalesce(e.d, (e.ts at time zone 'Africa/Cairo')::date), e.ts, e.k, e.ttl, e.ref, e.et, e.eid, e.bid, e.amt, e.cur, e.checks
       from entry e
       order by 1, e.ts nulls first, e.k, e.ttl, e.ref, e.eid;
   end;
   $$;

   create or replace function app.financial_documents()
   returns table (
       document_id uuid,
       document_type_code text,
       title text,
       lifecycle_status_code text,
       is_confidential boolean,
       invoice_id uuid,
       receipt_id uuid
   )
   language plpgsql
   stable
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       return query
       select
           d.id,
           d.document_type_code,
           d.title,
           d.lifecycle_status_code,
           d.is_confidential,
           dl.invoice_id,
           dl.receipt_id
       from public.documents d
       left join lateral (
           select l.invoice_id, l.receipt_id
           from public.document_links l
           where l.document_id = d.id
             and (l.invoice_id is not null or l.receipt_id is not null)
           limit 1
       ) dl on true
       where d.tenant_id = v_tenant
         and d.is_archived = false
         and not (d.current_version_id is null and d.id = any ((select app.documents_awaiting_file())::uuid[]))
         and (d.document_type_code in ('invoice', 'receipt')
              or dl.invoice_id is not null
              or dl.receipt_id is not null)
       order by d.created_at desc;
   end;
   $$;
   ```

   The resulting file's Git blob is e94e00ab615562f4d3d23e11b16703382c470bae.

2. Check whether `supabase/migrations/20261226110000_money_quotations_and_documents_are_written_once.sql` contains `-- Money, quotations and documents are written once, however often a form is sent.`; if so record Already Applied when its Git blob is 3881a91279aad00b6703591322e1dac761453454, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the request-key migration: seven writes are made once), and change nothing else:

   ```text
   -- Money, quotations and documents are written once, however often a form is sent.
   --
   -- FOUND (independent review of the 27 December repairs, SPEC-378, findings 1, 3, 4, 5 and 6): these seven writes carried
   --   no request identity, so the web looked for "the same record since the form opened" and saved only when it found
   --   none. The look-up and the save are two steps: two overlapping sends both find nothing and both save, and one
   --   payment is recorded twice. A look-up also compares only the details it names, so a changed detail could be
   --   answered with the old record.
   --
   -- THE SHAPE: the pattern `create_lead` and five other writes already use (20261129100000, 20261201100000).
   --   * `idempotency_keys` accepts the seven operation codes, and `app.record_idempotency_key` maps each to a record the
   --     caller created.
   --   * Seven invoker functions `app.<name>_once` take the key under a lock, compare a digest of EVERY argument, and call
   --     the unchanged original once. The same key with the same request returns the first record; the same key with
   --     another request is refused (22023).
   --   * Each public function keeps its name and gains `p_idempotency_key uuid default null` as its last argument.
   --   * A repeat is answered only while the caller still holds the operation's right and second factor, and can still read
   --     the record it made.
   --   * `public.confirm_document_file` is the door to `app.confirm_document_file`.
   --
   -- DERIVED: a null key writes every time, as before. The date defaults (`p_invoice_date`, `p_paid_at`) move inside the
   --   wrapper, so a blank date is the same request when it is sent again later; a null date now means today or now.
   --
   -- NOT CHANGED: the seven original functions' rules, charges and events, and every other public function.

   alter table public.idempotency_keys drop constraint idempotency_keys_operation_code_check;
   alter table public.idempotency_keys add constraint idempotency_keys_operation_code_check
     check (operation_code in ('create_lead', 'record_lead_interaction', 'create_task', 'create_customer', 'add_customer_note',
       'record_customer_consent', 'create_invoice', 'record_payment', 'record_supplier_payment', 'record_refund',
       'create_quotation', 'upload_document', 'add_document_version'));

   CREATE OR REPLACE FUNCTION app.record_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text, p_result_id uuid)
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
       elsif p_operation_code in ('create_invoice', 'record_payment', 'record_supplier_payment', 'record_refund',
                                  'create_quotation', 'upload_document', 'add_document_version') then
           if not (case p_operation_code
                   when 'create_invoice' then exists (select 1 from public.invoices i
                       where i.id = p_result_id and i.tenant_id = v_tenant and i.created_by = v_user)
                   when 'record_payment' then exists (select 1 from public.payments p
                       where p.id = p_result_id and p.tenant_id = v_tenant and p.created_by = v_user and p.supplier_id is null)
                   when 'record_supplier_payment' then exists (select 1 from public.payments p
                       where p.id = p_result_id and p.tenant_id = v_tenant and p.created_by = v_user and p.supplier_id is not null)
                   when 'record_refund' then exists (select 1 from public.refunds r
                       where r.id = p_result_id and r.tenant_id = v_tenant and r.created_by = v_user)
                   when 'create_quotation' then exists (select 1 from public.quotations q
                       where q.id = p_result_id and q.tenant_id = v_tenant and q.created_by = v_user)
                   when 'upload_document' then exists (select 1 from public.documents d
                       where d.id = p_result_id and d.tenant_id = v_tenant and d.created_by = v_user)
                   else exists (select 1 from public.document_versions dv
                       where dv.id = p_result_id and dv.tenant_id = v_tenant and dv.uploaded_by = v_user)
                   end) then
               raise exception 'idempotency result is not a record you created' using errcode = '22023';
           end if;
       else
           raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
       end if;
       insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
       values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
   end;
   $function$;

   -- create_invoice
   create function app.create_invoice_once(
       p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid default null,
       p_booking_item_id uuid default null, p_invoice_date date default null, p_due_date date default null,
       p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_customer_id, p_currency_code, p_total_amount, p_booking_id, p_booking_item_id, p_invoice_date,
               p_due_date)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('create_invoice', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('CREATE_INVOICE');
               if not exists (select 1 from public.invoices x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.create_invoice(
           p_customer_id => p_customer_id, p_currency_code => p_currency_code,
           p_total_amount => p_total_amount, p_booking_id => p_booking_id,
           p_booking_item_id => p_booking_item_id, p_invoice_date => coalesce(p_invoice_date, current_date),
           p_due_date => p_due_date);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('create_invoice', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.create_invoice_once(uuid, text, numeric, uuid, uuid, date, date, uuid) from public;
   grant  execute on function app.create_invoice_once(uuid, text, numeric, uuid, uuid, date, date, uuid) to authenticated;

   drop function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date);
   create function public.create_invoice(
       p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid default null,
       p_booking_item_id uuid default null, p_invoice_date date default null, p_due_date date default null,
       p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.create_invoice_once(
       p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_total_amount => p_total_amount,
       p_booking_id => p_booking_id, p_booking_item_id => p_booking_item_id, p_invoice_date => p_invoice_date,
       p_due_date => p_due_date, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date, uuid) from public;
   grant  execute on function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date, uuid) to authenticated;

   -- record_payment
   create function app.record_payment_once(
       p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_invoice_id, p_amount, p_payment_method_code, p_paid_at, p_reference_number)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('record_payment', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('RECORD_PAYMENT');
               if not exists (select 1 from public.payments x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.record_payment(
           p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
           p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('record_payment', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid) from public;
   grant  execute on function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid) to authenticated;

   drop function public.record_payment(uuid, numeric, text, timestamptz, text);
   create function public.record_payment(
       p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.record_payment_once(
       p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
       p_paid_at => p_paid_at, p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.record_payment(uuid, numeric, text, timestamptz, text, uuid) from public;
   grant  execute on function public.record_payment(uuid, numeric, text, timestamptz, text, uuid) to authenticated;

   -- record_supplier_payment
   create function app.record_supplier_payment_once(
       p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
       p_booking_id uuid default null, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_supplier_id, p_amount, p_currency_code, p_payment_method_code, p_booking_id, p_paid_at,
               p_reference_number)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('RECORD_PAYMENT');
               if not exists (select 1 from public.payments x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.record_supplier_payment(
           p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
           p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id,
           p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid) from public;
   grant  execute on function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid) to authenticated;

   drop function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text);
   create function public.record_supplier_payment(
       p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
       p_booking_id uuid default null, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.record_supplier_payment_once(
       p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
       p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id, p_paid_at => p_paid_at,
       p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid) from public;
   grant  execute on function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid) to authenticated;

   -- record_refund
   create function app.record_refund_once(
       p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text,
       p_booking_id uuid default null, p_original_payment_id uuid default null,
       p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_customer_id, p_amount, p_currency_code, p_refund_reason_code, p_booking_id,
               p_original_payment_id)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('record_refund', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('RECORD_REFUND');
               if not exists (select 1 from public.refunds x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.record_refund(
           p_customer_id => p_customer_id, p_amount => p_amount, p_currency_code => p_currency_code,
           p_refund_reason_code => p_refund_reason_code, p_booking_id => p_booking_id,
           p_original_payment_id => p_original_payment_id);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('record_refund', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.record_refund_once(uuid, numeric, text, text, uuid, uuid, uuid) from public;
   grant  execute on function app.record_refund_once(uuid, numeric, text, text, uuid, uuid, uuid) to authenticated;

   drop function public.record_refund(uuid, numeric, text, text, uuid, uuid);
   create function public.record_refund(
       p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text,
       p_booking_id uuid default null, p_original_payment_id uuid default null,
       p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.record_refund_once(
       p_customer_id => p_customer_id, p_amount => p_amount, p_currency_code => p_currency_code,
       p_refund_reason_code => p_refund_reason_code, p_booking_id => p_booking_id,
       p_original_payment_id => p_original_payment_id, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.record_refund(uuid, numeric, text, text, uuid, uuid, uuid) from public;
   grant  execute on function public.record_refund(uuid, numeric, text, text, uuid, uuid, uuid) to authenticated;

   -- create_quotation
   create function app.create_quotation_once(
       p_customer_id uuid, p_currency_code text, p_lead_id uuid default null,
       p_valid_until timestamptz default null, p_quotation_number text default null,
       p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_customer_id, p_currency_code, p_lead_id, p_valid_until, p_quotation_number)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('create_quotation', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('CREATE_QUOTATION');
               if not exists (select 1 from public.quotations x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.create_quotation(
           p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_lead_id => p_lead_id,
           p_valid_until => p_valid_until, p_quotation_number => p_quotation_number);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('create_quotation', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.create_quotation_once(uuid, text, uuid, timestamptz, text, uuid) from public;
   grant  execute on function app.create_quotation_once(uuid, text, uuid, timestamptz, text, uuid) to authenticated;

   drop function public.create_quotation(uuid, text, uuid, timestamptz, text);
   create function public.create_quotation(
       p_customer_id uuid, p_currency_code text, p_lead_id uuid default null,
       p_valid_until timestamptz default null, p_quotation_number text default null,
       p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.create_quotation_once(
       p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_lead_id => p_lead_id,
       p_valid_until => p_valid_until, p_quotation_number => p_quotation_number,
       p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.create_quotation(uuid, text, uuid, timestamptz, text, uuid) from public;
   grant  execute on function public.create_quotation(uuid, text, uuid, timestamptz, text, uuid) to authenticated;

   -- upload_document
   create function app.upload_document_once(
       p_document_type_code text, p_title text, p_file_name text, p_file_type_code text,
       p_link_target_type text, p_link_target_id uuid, p_file_size bigint default null,
       p_expires_at timestamptz default null, p_is_confidential boolean default false,
       p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_document_type_code, p_title, p_file_name, p_file_type_code, p_link_target_type,
               p_link_target_id, p_file_size, p_expires_at, p_is_confidential)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('upload_document', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('UPLOAD_DOCUMENT');
               if not exists (select 1 from public.documents x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.upload_document(
           p_document_type_code => p_document_type_code, p_title => p_title, p_file_name => p_file_name,
           p_file_type_code => p_file_type_code, p_link_target_type => p_link_target_type,
           p_link_target_id => p_link_target_id, p_file_size => p_file_size, p_expires_at => p_expires_at,
           p_is_confidential => p_is_confidential);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('upload_document', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.upload_document_once(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) from public;
   grant  execute on function app.upload_document_once(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) to authenticated;

   drop function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean);
   create function public.upload_document(
       p_document_type_code text, p_title text, p_file_name text, p_file_type_code text,
       p_link_target_type text, p_link_target_id uuid, p_file_size bigint default null,
       p_expires_at timestamptz default null, p_is_confidential boolean default false,
       p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.upload_document_once(
       p_document_type_code => p_document_type_code, p_title => p_title, p_file_name => p_file_name,
       p_file_type_code => p_file_type_code, p_link_target_type => p_link_target_type,
       p_link_target_id => p_link_target_id, p_file_size => p_file_size, p_expires_at => p_expires_at,
       p_is_confidential => p_is_confidential, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) from public;
   grant  execute on function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) to authenticated;

   -- add_document_version
   create function app.add_document_version_once(
       p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint default null,
       p_idempotency_key uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               p_document_id, p_file_name, p_file_type_code, p_file_size)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('add_document_version', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('CREATE_DOCUMENT_VERSION');
               if not exists (select 1 from public.document_versions x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.add_document_version(
           p_document_id => p_document_id, p_file_name => p_file_name, p_file_type_code => p_file_type_code,
           p_file_size => p_file_size);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('add_document_version', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   revoke execute on function app.add_document_version_once(uuid, text, text, bigint, uuid) from public;
   grant  execute on function app.add_document_version_once(uuid, text, text, bigint, uuid) to authenticated;

   drop function public.add_document_version(uuid, text, text, bigint);
   create function public.add_document_version(
       p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint default null,
       p_idempotency_key uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.add_document_version_once(
       p_document_id => p_document_id, p_file_name => p_file_name, p_file_type_code => p_file_type_code,
       p_file_size => p_file_size, p_idempotency_key => p_idempotency_key)
   $function$;

   revoke execute on function public.add_document_version(uuid, text, text, bigint, uuid) from public;
   grant  execute on function public.add_document_version(uuid, text, text, bigint, uuid) to authenticated;

   -- The door to app.confirm_document_file.
   create function public.confirm_document_file(p_version_id uuid)
    returns text
    language sql
    set search_path to ''
   as $function$ select app.confirm_document_file(p_version_id => p_version_id) $function$;

   revoke execute on function public.confirm_document_file(uuid) from public;
   grant  execute on function public.confirm_document_file(uuid) to authenticated;
   ```

   The resulting file's Git blob is 3881a91279aad00b6703591322e1dac761453454.

3. Check whether `supabase/tests/257_money_and_documents_are_written_once_test.sql` contains `-- pgTAP: an invoice, a payment, a supplier payment, a refund, a quotation, a document and a document version are written`; if so record Already Applied when its Git blob is 217b4cd773e7164d08565378b07214cafbf544e0, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 257: the keyed writes, the waiting version and their refusals), and change nothing else:

   ```text
   -- pgTAP: an invoice, a payment, a supplier payment, a refund, a quotation, a document and a document version are written
   -- once however often a form is sent, and a document version is current only when its file is in storage (SPEC-378).
   -- ATTACK-CLASSES: TENANT AUTH STATE INPUT BUSINESS
   -- DC-3: each of the seven keyed writes replayed with the same key and request returns the first record and writes
   --   nothing more; EVERY argument counts, read from the function itself; another member's same key is another request; a
   --   mapping cannot be forged onto a record the caller did not create; a null key is the old behaviour.
   -- DOC-11: a document whose file has not arrived has no current version and no upload event; a new version leaves the
   --   working one in place; only the uploader confirms and only the uploader stores; confirming twice writes once; an older
   --   version never replaces a newer one; neither the table door nor an archived document lets a waiting version through;
   --   retention never proposes a waiting version. The stored file must have the declared size and type; a member's own
   --   INSERT waits like any other; the clock starts at the arrival; a link and a repeat need the right as it is now; a
   --   document without its file is in no expiry list, agenda, reminder or list of financial documents. Every door to
   --   publication asks what the member may do and see at that moment; unconfirmed bytes are for their sender alone; a
   --   repeat is not answered once its record is out of the member's sight.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(120);

   create function pg_temp.e(p_call text) returns text language plpgsql as $t$
   declare v text;
   begin
     begin
       execute p_call;
       raise exception using errcode = 'OK257', message = 'SUCCESS';
     exception when others then v := sqlstate || '|' || sqlerrm;
     end;
     return v;
   end $t$;
   create function pg_temp.as_user(p_sub text) returns void language sql as $a$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
   $a$;
   -- What the storage service records about an object it received.
   create function pg_temp.store(p_version uuid, p_meta jsonb) returns void language sql as $s$
     insert into storage.objects (bucket_id, name, metadata) select 'documents', storage_path, p_meta from public.document_versions where id = p_version;
   $s$;
   create function pg_temp.pdf(p_size bigint) returns jsonb language sql as $p$ select jsonb_build_object('size', p_size, 'mimetype', 'application/pdf') $p$;
   create function pg_temp.id(p_name text) returns uuid language sql as $i$ select current_setting('s257.' || p_name)::uuid $i$;

   insert into auth.users (id, email, email_confirmed_at) values
     ('c2570000-0000-0000-0000-0000000000b1','owner-a@spec378.test',now()),
     ('c2570000-0000-0000-0000-0000000000b2','second-a@spec378.test',now()),
     ('c2570000-0000-0000-0000-0000000000b3','owner-b@spec378.test',now());
   insert into public.tenants (id, name, slug, status) values
     ('c2570000-0000-0000-0000-00000000000a','Spec378 A','spec378-a','active'),
     ('c2570000-0000-0000-0000-00000000000b','Spec378 B','spec378-b','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp,
     unnest(array['c2570000-0000-0000-0000-00000000000a'::uuid,'c2570000-0000-0000-0000-00000000000b'::uuid]) t
   where sp.plan_code='enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-00000000000a','HQ A','spec378-hq-a'),
     ('c2570000-0000-0000-0000-0000000000e2','c2570000-0000-0000-0000-00000000000b','HQ B','spec378-hq-b');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2570000-0000-0000-0000-0000000000f1','c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-0000000000e1','sales','Sales A'),
     ('c2570000-0000-0000-0000-0000000000f2','c2570000-0000-0000-0000-00000000000b','c2570000-0000-0000-0000-0000000000e2','sales','Sales B');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2570000-0000-0000-0000-000000000021','c2570000-0000-0000-0000-00000000000a','Owner A','owner-a@spec378.test',true,'c2570000-0000-0000-0000-0000000000b1'),
     ('c2570000-0000-0000-0000-000000000022','c2570000-0000-0000-0000-00000000000a','Second A','second-a@spec378.test',true,'c2570000-0000-0000-0000-0000000000b2'),
     ('c2570000-0000-0000-0000-000000000023','c2570000-0000-0000-0000-00000000000b','Owner B','owner-b@spec378.test',true,'c2570000-0000-0000-0000-0000000000b3');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-000000000021','c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-0000000000f1',true),
     ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-000000000022','c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-0000000000f1',true),
     ('c2570000-0000-0000-0000-00000000000b','c2570000-0000-0000-0000-000000000023','c2570000-0000-0000-0000-0000000000e2','c2570000-0000-0000-0000-0000000000f2',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u, public.roles r
   where u.tenant_id in ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-00000000000b') and r.code='owner';
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('c2570000-0000-0000-0000-0000000000d1','c2570000-0000-0000-0000-00000000000a','person','Buyer A','+201000378001');
   insert into public.suppliers (id, tenant_id, name, supplier_type_code)
   select 'c2570000-0000-0000-0000-0000000000d2','c2570000-0000-0000-0000-00000000000a','Supplier A', code
   from public.catalog_values where catalog_type_code='supplier_type' order by code limit 1;
   insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code)
   values ('c2570000-0000-0000-0000-0000000000d3','c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-0000000000e1',
           'c2570000-0000-0000-0000-0000000000f1','c2570000-0000-0000-0000-0000000000d1','whatsapp','Trip A','new');

   -- Owner A, with a booking to charge.
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select set_config('s257.booking', public.create_booking(p_customer_id => 'c2570000-0000-0000-0000-0000000000d1', p_title => 'Trip A',
     p_lead_id => 'c2570000-0000-0000-0000-0000000000d3')::text, true);
   select set_config('s257.due', public.create_invoice('c2570000-0000-0000-0000-0000000000d1','EGP',9000,pg_temp.id('booking'))::text, true);
   select public.issue_invoice(pg_temp.id('due'));

   -- The seven writes, each as one request with every argument that has no default.
   create temp table w257 (op text primary key, args jsonb, tbl text) on commit drop;
   insert into w257 values
     ('create_invoice', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_currency_code','EGP','p_total_amount',500,'p_booking_id',pg_temp.id('booking')), 'invoices'),
     ('record_payment', jsonb_build_object('p_invoice_id',pg_temp.id('due'),'p_amount',100,'p_payment_method_code','cash'), 'payments'),
     ('record_supplier_payment', jsonb_build_object('p_supplier_id','c2570000-0000-0000-0000-0000000000d2','p_amount',70,'p_currency_code','EGP','p_payment_method_code','cash'), 'payments'),
     ('record_refund', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_amount',30,'p_currency_code','EGP',
        'p_refund_reason_code','customer_cancelled','p_booking_id',pg_temp.id('booking')), 'refunds'),
     ('create_quotation', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_currency_code','EGP','p_lead_id','c2570000-0000-0000-0000-0000000000d3'), 'quotations'),
     ('upload_document', jsonb_build_object('p_document_type_code','contract','p_title','Terms','p_file_name','terms.pdf','p_file_type_code','pdf','p_link_target_type','booking','p_link_target_id',pg_temp.id('booking')), 'documents'),
     ('add_document_version', jsonb_build_object('p_document_id',null,'p_file_name','terms-2.pdf','p_file_type_code','pdf'), 'document_versions');

   -- One call of a public function from its arguments: `p_other` names one argument to send with another value.
   create function pg_temp.call(p_op text, p_args jsonb, p_key uuid, p_other text default null) returns uuid language plpgsql as $c$
   declare v_list text; v_id uuid;
   begin
     select string_agg(format('%I => %s', a.name, case
              when a.name = 'p_idempotency_key' then coalesce(quote_literal(p_key) || '::uuid', 'null')
              when a.name = p_other then case a.type
                when 'uuid' then quote_literal(gen_random_uuid()) || '::uuid'
                when 'text' then quote_literal(coalesce(p_args ->> a.name, '') || 'x')
                when 'boolean' then 'true'
                when 'date' then quote_literal(current_date + 1500) || '::date'
                when 'timestamp with time zone' then quote_literal(date_trunc('day', now()) + interval '1500 days') || '::timestamptz'
                else (coalesce((p_args ->> a.name)::numeric, 0) + 1)::text || '::' || a.type end
              else quote_nullable(p_args ->> a.name) || '::' || a.type end), ', ')
       into v_list
     from (select unnest(p.proargnames) as name, format_type(unnest(p.proargtypes::oid[]), null) as type
             from pg_proc p where p.oid = ('public.' || p_op)::regproc) a
     where a.name in ('p_idempotency_key', p_other) or p_args ? a.name;
     execute format('select public.%I(%s)', p_op, v_list) into v_id;
     return v_id;
   end $c$;
   create function pg_temp.rows_of(p_tbl text) returns bigint language plpgsql as $r$
   declare v bigint; begin execute format('select count(*) from public.%I', p_tbl) into v; return v; end $r$;
   create function pg_temp.key(p_op text) returns uuid language sql as $k$ select md5('s257' || p_op)::uuid $k$;

   select set_config('s257.doc', pg_temp.call('upload_document', args, gen_random_uuid())::text, true) from w257 where op='upload_document';
   update w257 set args = args || jsonb_build_object('p_document_id', pg_temp.id('doc')) where op='add_document_version';

   create temp table r257 (op text, first uuid, again uuid, before bigint, after bigint, other text) on commit drop;
   do $d$
   declare w record; v_first uuid; v_again uuid; v_before bigint; v_after bigint; v_missed text; a record;
   begin
     for w in select * from w257 order by op loop
       v_first := pg_temp.call(w.op, w.args, pg_temp.key(w.op));
       v_before := pg_temp.rows_of(w.tbl);
       v_again := pg_temp.call(w.op, w.args, pg_temp.key(w.op));
       v_after := pg_temp.rows_of(w.tbl);
       v_missed := '';
       for a in select unnest(p.proargnames) as name from pg_proc p where p.oid = ('public.' || w.op)::regproc loop
         continue when a.name = 'p_idempotency_key';
         begin
           perform pg_temp.call(w.op, w.args, pg_temp.key(w.op), a.name);
           v_missed := v_missed || a.name || ' ';
         exception when others then
           if sqlerrm <> 'idempotency key reused with a different request' or sqlstate <> '22023' then v_missed := v_missed || a.name || '(' || sqlerrm || ') '; end if;
         end;
       end loop;
       insert into r257 values (w.op, v_first, v_again, v_before, v_after, v_missed);
     end loop;
   end $d$;
   select is(again, first, 'DC-3: ' || op || ' sent again returns the first record') from r257 order by op;
   select is(after, before, 'DC-3: ' || op || ' sent again writes nothing more') from r257 order by op;
   select is(other, '', 'DC-3: ' || op || ' with any one argument changed is refused, for every argument') from r257 order by op;
   select isnt(pg_temp.call(op, args, null), pg_temp.call(op, args, null), 'DC-3: ' || op || ' without a key writes each time') from w257 where op in ('record_payment','record_refund') order by op;
   select is((select count(*) from public.payment_allocations where payment_id = (select first from r257 where op='record_payment')), 1::bigint,
     'DC-3: the replayed payment is allocated once');

   -- The second member of tenant A sends the same key: it is that member's own request.
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select isnt(pg_temp.call('record_refund', args, pg_temp.key('record_refund')), (select first from r257 where op='record_refund'),
     'DC-3: another member''s same key is another request') from w257 where op='record_refund';
   select is(pg_temp.e(format('select app.record_idempotency_key(%L, gen_random_uuid(), repeat(''a'', 64), %L)', op, first)),
     '22023|idempotency result is not a record you created', 'DC-3: ' || op || ' cannot be mapped onto a colleague''s record') from r257 order by op;

   -- Owner A again: a document without its file.
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   select set_config('s257.d1', (select first from r257 where op='upload_document')::text, true);
   select set_config('s257.v1', (select id from public.document_versions where document_id = pg_temp.id('d1'))::text, true);
   select results_eq($$select d.current_version_id is null, v.awaiting_file, v.is_current from public.documents d join public.document_versions v on v.document_id = d.id where d.id = pg_temp.id('d1')$$,
     $$values (true, true, false)$$, 'DOC-11: a document whose file has not arrived has no current version');
   select is(public.confirm_document_file(pg_temp.id('v1')), 'waiting', 'DOC-11: without a file the answer is waiting');
   reset role;
   select is((select count(*) from public.events where entity_id = pg_temp.id('d1') and event_type_code = 'document_uploaded'), 0::bigint,
     'DOC-11: no upload is recorded before the file arrives');
   select matches(pg_temp.e($$update public.document_versions set is_current = true where id = pg_temp.id('v1')$$),
     '^23514\|.*document_versions_awaiting_is_not_current', 'DOC-11: not even the owner of the tables makes a waiting version current');
   set local role authenticated;
   select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('v1')$$),
     '23514|the file of this version is not in storage', 'DOC-11: the table door refuses a version without its file');
   select is(pg_temp.e($$update public.document_versions set is_current = true where id = pg_temp.id('v1')$$),
     '42501|a document version is published only by app.confirm_document_file', 'DOC-11: a waiting version cannot be made current');
   select is(pg_temp.e($$update public.document_versions set is_current = true, awaiting_file = false where id = pg_temp.id('v1')$$),
     '42501|a document version is published only by app.confirm_document_file', 'DOC-11: nor both at once');

   -- Only the uploader stores and confirms.
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v1'), pg_temp.pdf(10))$$),
     '^42501\|', 'DOC-11: a colleague who may read the document cannot store its file');
   select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v1'))$$), 'it is not yours', 'DOC-11: a colleague cannot confirm the upload');
   select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('v1')$$),
     '42501|the upload is not in your tenant, or it is not yours', 'DOC-11: nor at the table door');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b3');
   select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v1'))$$), 'not in your tenant', 'DOC-11: another company cannot confirm the upload');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   select lives_ok($$select pg_temp.store(pg_temp.id('v1'), pg_temp.pdf(10))$$,
     'DOC-11: the uploader stores the file at the version''s own path');
   create function pg_temp.bytes(p_name text) returns bigint language sql as $b$
     select count(*) from storage.objects o join public.document_versions v on v.storage_path = o.name where v.id = pg_temp.id(p_name);
   $b$;
   select is(pg_temp.bytes('v1'), 1::bigint, 'DOC-11: the sender reads the bytes before they are confirmed');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select is(pg_temp.bytes('v1'), 0::bigint, 'DOC-11: a colleague who may read the document does not');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   select is(public.confirm_document_file(pg_temp.id('v1')), 'current', 'DOC-11: once the file is there the version is current');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select is(pg_temp.bytes('v1'), 1::bigint, 'DOC-11: once confirmed the colleague reads them');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   select is(public.confirm_document_file(pg_temp.id('v1')), 'current', 'DOC-11: asked again the answer is the same');
   select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v1'), 'DOC-11: the document points at the arrived version');
   select is(pg_temp.e($$update public.document_versions set is_current = false, awaiting_file = true where id = pg_temp.id('v1')$$),
     '42501|a document version is published only by app.confirm_document_file', 'DOC-11: an arrived version cannot go back to waiting');

   -- A new version leaves the working one in place until its file arrives, and an older one never replaces a newer one.
   select set_config('s257.v2', public.add_document_version(pg_temp.id('d1'), 'two.pdf', 'pdf', 20)::text, true);
   select set_config('s257.v3', public.add_document_version(pg_temp.id('d1'), 'three.pdf', 'pdf', 30)::text, true);
   select is(public.confirm_document_file(pg_temp.id('v2')), 'waiting', 'DOC-11: a new version without its file waits');
   select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v1'), 'DOC-11: the working version stays while the new one waits');
   select pg_temp.store(pg_temp.id('v2'), pg_temp.pdf(20));
   select pg_temp.store(pg_temp.id('v3'), pg_temp.pdf(30));
   select is(public.confirm_document_file(pg_temp.id('v3')), 'current', 'DOC-11: the newest arrived version becomes current');
   select is(public.confirm_document_file(pg_temp.id('v2')), 'earlier', 'DOC-11: a version confirmed after a newer one stays history');
   select results_eq($$select version_number, is_current, awaiting_file from public.document_versions where document_id = pg_temp.id('d1') order by 1$$,
     $$values (1, false, false), (2, false, false), (3, true, false)$$, 'DOC-11: one current version, none waiting');
   reset role;
   select results_eq($$select event_type_code, count(*), count(*) filter (where payload ? 'overtaken') from public.events where entity_id = pg_temp.id('d1') and event_type_code in ('document_uploaded','document_version_created') group by 1 order by 1$$,
     $$values ('document_uploaded'::text, 1::bigint, 0::bigint), ('document_version_created'::text, 2::bigint, 1::bigint)$$, 'DOC-11: each file that arrived is recorded once, and the overtaken one says so');
   set local role authenticated;

   -- The stored file must be the declared one: its size and its type, as the storage service measured them.
   select set_config('s257.doc2', pg_temp.call('upload_document', args || jsonb_build_object('p_title','Files','p_file_size',50,'p_expires_at',date_trunc('day', now()) + interval '1600 days'), gen_random_uuid())::text, true) from w257 where op='upload_document';
   create temp table f257 (n int, what text, ext text, size bigint, meta jsonb, answer text) on commit drop;
   insert into f257 values
     (1, 'another size', 'pdf', 50, '{"size":51,"mimetype":"application/pdf"}', 'refused'),
     (2, 'another type', 'pdf', 50, '{"size":50,"mimetype":"image/png"}', 'refused'),
     (3, 'no size recorded', 'pdf', 50, '{"mimetype":"application/pdf"}', 'refused'),
     (4, 'no type recorded', 'pdf', 50, '{"size":50}', 'refused'),
     (5, 'nothing recorded', 'pdf', 50, null, 'refused'),
     (6, 'a jpg photo', 'jpg', 50, '{"size":50,"mimetype":"image/jpeg"}', 'current'),
     (7, 'a jpeg photo', 'jpeg', 50, '{"size":50,"mimetype":"image/jpeg"}', 'current'),
     (8, 'a png picture', 'png', 50, '{"size":50,"mimetype":"image/png"}', 'current'),
     (9, 'a webp picture', 'webp', 50, '{"size":50,"mimetype":"image/webp"}', 'current'),
     (10, 'a type with parameters', 'pdf', 50, '{"size":50,"mimetype":"application/pdf; charset=binary"}', 'current');
   create temp table g257 (n int, what text, answer text, got text) on commit drop;
   do $g$
   declare f record; v uuid; r text;
   begin
     for f in select * from f257 order by n loop
       v := public.add_document_version(pg_temp.id('doc2'), 'f.' || f.ext, f.ext, f.size);
       perform pg_temp.store(v, f.meta);
       begin r := public.confirm_document_file(v);
       exception when others then r := case when sqlstate = '23514' and sqlerrm = 'the stored file is not the one this version describes' then 'refused' else sqlerrm end;
       end;
       insert into g257 values (f.n, f.what, f.answer, r);
     end loop;
   end $g$;
   select is(got, answer, 'DOC-11: the stored file is compared with the declared one: ' || what) from g257 order by n;
   select is(pg_temp.e($$update public.document_versions set file_size = 51 where document_id = pg_temp.id('doc2') and version_number = 2$$),
     '42501|a document version''s identity is immutable: add a new version instead of rewriting one', 'DOC-11: the declared size cannot be rewritten to fit');
   select set_config('s257.door', public.add_document_version(pg_temp.id('doc2'), 'door.pdf', 'pdf', 50)::text, true);
   select pg_temp.store(pg_temp.id('door'), pg_temp.pdf(51));
   select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('door')$$),
     '23514|the stored file is not the one this version describes', 'DOC-11: the table door compares the file too');

   -- The table door: a member's own row waits, whatever it claims.
   with n as (insert into public.document_versions (tenant_id, document_id, file_name, file_type_code, is_current, awaiting_file)
     select tenant_id, id, 'direct.pdf', 'pdf', true, false from public.documents where id = pg_temp.id('d1') returning id)
   select set_config('s257.direct', id::text, true) from n;
   select results_eq($$select is_current, awaiting_file from public.document_versions where id = pg_temp.id('direct')$$, $$values (false, true)$$,
     'DOC-11: a version written at the table door waits for its file');
   select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v3'), 'DOC-11: and the working version stays');

   -- A member sends a new version of a colleague's document; it is made confidential before that file is confirmed.
   select set_config('s257.shared', pg_temp.call('upload_document', args || '{"p_title":"Shared"}'::jsonb, gen_random_uuid())::text, true) from w257 where op='upload_document';
   select set_config('s257.s1', (select id from public.document_versions where document_id = pg_temp.id('shared'))::text, true);
   select pg_temp.store(pg_temp.id('s1'), pg_temp.pdf(10));
   select public.confirm_document_file(pg_temp.id('s1'));
   reset role;
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select 'c2570000-0000-0000-0000-00000000000a', 'c2570000-0000-0000-0000-000000000022', id, 'deny', 'Spec378'
   from public.permissions where key in ('VIEW_ALL_BRANCHES','VIEW_FINANCIAL_DOCUMENTS');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   set local role authenticated;
   select set_config('s257.s2', public.add_document_version(pg_temp.id('shared'), 's2.pdf', 'pdf', 10, pg_temp.key('shared'))::text, true);
   select pg_temp.store(pg_temp.id('s2'), pg_temp.pdf(10));
   select ok(pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: a colleague who sees the document is told that a version waits');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   update public.documents set is_confidential = true where id = pg_temp.id('shared');
   select ok(pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: who still sees the confidential document is told, though another sent the version');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select is((select count(*) from public.documents where id = pg_temp.id('shared')), 0::bigint, 'DOC-11: the confidential document is out of the colleague''s sight');
   select ok(not pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: and no longer says to them that a version waits, their own included');
   select is(pg_temp.e($$select public.confirm_document_file(pg_temp.id('s2'))$$), 'P0001|the upload is not in your tenant, or it is not yours',
     'DOC-11: who can no longer see the document does not change the file others open');
   select is(pg_temp.e($$select public.add_document_version(pg_temp.id('shared'), 's2.pdf', 'pdf', 10, pg_temp.key('shared'))$$),
     '42501|the record this request made is no longer visible to you', 'DC-3: nor is told again which version it was');
   update public.document_versions set awaiting_file = false where id = pg_temp.id('s2');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   select is((select current_version_id from public.documents where id = pg_temp.id('shared')), pg_temp.id('s1'), 'DOC-11: and the table door changed nothing');
   update public.documents set is_confidential = false where id = pg_temp.id('shared');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select is(public.confirm_document_file(pg_temp.id('s2')), 'current', 'DOC-11: visible again, the same upload is confirmed');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');

   -- A document whose first file has not arrived is not one to act on yet.
   select set_config('s257.bill', pg_temp.call('upload_document', args || '{"p_title":"Bill","p_document_type_code":"invoice"}'::jsonb, gen_random_uuid())::text, true) from w257 where op='upload_document';
   select is((select count(*) from app.financial_documents() where document_id = pg_temp.id('bill')), 0::bigint, 'DOC-11: a financial document without its file is not listed');
   select pg_temp.store(id, pg_temp.pdf(10)) from public.document_versions where document_id = pg_temp.id('bill');
   select public.confirm_document_file(id) from public.document_versions where document_id = pg_temp.id('bill');
   select is((select count(*) from app.financial_documents() where document_id = pg_temp.id('bill')), 1::bigint, 'DOC-11: and is once it arrived');
   select set_config('s257.soon', pg_temp.call('upload_document', args || jsonb_build_object('p_title', 'Soon', 'p_expires_at', now() + interval '3 days'), gen_random_uuid())::text, true) from w257 where op='upload_document';
   create function pg_temp.seen() returns text language sql as $n$
     select concat_ws(' ', (select count(*) from app.expiring_documents(30) where document_id = pg_temp.id('soon')),
       (select count(*) from app.staff_agenda(current_date, current_date + 10) where entity_id = pg_temp.id('soon')));
   $n$;
   select is(pg_temp.seen(), '0 0', 'DOC-11: a document without its file is in no expiry list and no agenda');
   select ok(pg_temp.id('soon') = any (app.documents_awaiting_file()), 'DOC-11: the document says that it waits');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
   select is((select count(*) from public.documents where id = pg_temp.id('soon')) || ' ' || pg_temp.seen(), '1 0 0', 'DOC-11: nor in those of a colleague who sees the document');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b3');
   select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: and says nothing to another company');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000ff');
   select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: nor to a login that is no member');
   select set_config('request.jwt.claims', '', true);
   select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: nor to a session without a login');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   reset role;
   select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 0::bigint, 'DOC-11: nor in the reminders');
   -- The clock: the upload was announced nine days ago and its file arrives now.
   select set_config('request.jwt.claims', '', true);
   update public.document_versions set uploaded_at = now() - interval '9 days' where document_id = pg_temp.id('soon');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select pg_temp.store(id, pg_temp.pdf(60)) from public.document_versions where document_id = pg_temp.id('soon');
   select is(public.confirm_document_file(id), 'current', 'DOC-11: the late file is confirmed') from public.document_versions where document_id = pg_temp.id('soon');
   select is((select uploaded_at from public.document_versions where document_id = pg_temp.id('soon')), now(), 'DOC-11: the retention clock starts when the file arrives');
   select ok(not pg_temp.id('soon') = any (app.documents_awaiting_file()), 'DOC-11: and the document waits no more');
   select is(pg_temp.seen(), '1 1', 'DOC-11: the arrived document is in the expiry list and the agenda');
   reset role;
   select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 1::bigint, 'DOC-11: and in the reminders');
   set local role authenticated;

   -- An archived document takes no waiting version, and retention leaves a waiting version alone.
   select set_config('s257.v4', public.add_document_version(pg_temp.id('d1'), 'four.pdf', 'pdf', 40)::text, true);
   reset role;
   insert into public.document_retention_policies (tenant_id, document_type_code, retention_days) values ('c2570000-0000-0000-0000-00000000000a', 'contract', 1);
   select set_config('request.jwt.claims', '', true);
   update public.document_versions set uploaded_at = now() - interval '9 days' where document_id = pg_temp.id('d1');
   select app.reconcile_document_storage();
   select results_eq($$select v.version_number from public.document_storage_findings f join public.document_versions v on v.id = f.document_version_id
     where f.finding_type_code = 'retention_expired' and v.document_id = pg_temp.id('d1') order by 1$$, $$values (1), (2)$$,
     'DOC-11: retention proposes the replaced versions, never a waiting one');
   select pg_temp.store(pg_temp.id('v4'), pg_temp.pdf(40));
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select public.archive_document(pg_temp.id('d1'), 'Spec378 closed');
   select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v4'))$$), 'cannot add a version to an archived document', 'DOC-11: an archived document takes no waiting version');

   -- A repeat is answered from the record itself, so a member from whom the record is hidden gets no answer.
   reset role;
   do $h$ declare x text; begin
     for x in select distinct tbl from w257 loop execute format('create policy hide257 on public.%I as restrictive for select to authenticated using (false)', x); end loop;
   end $h$;
   set local role authenticated;
   select is(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)),
     '42501|the record this request made is no longer visible to you', 'DC-3: ' || op || ' gives no earlier answer about a record out of sight') from w257 order by op;
   reset role;
   do $h$ declare x text; begin
     for x in select distinct tbl from w257 loop execute format('drop policy hide257 on public.%I', x); end loop;
   end $h$;
   set local role authenticated;

   -- The second factor is asked again too: the link and the earlier answer are not for a session without it.
   select set_config('s257.v5', public.add_document_version(pg_temp.id('doc2'), 'late.pdf', 'pdf', 70)::text, true);
   select set_config('request.jwt.claims', '{"sub":"c2570000-0000-0000-0000-0000000000b1","aal":"aal1"}', true);
   select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v5'), pg_temp.pdf(70))$$), '^42501\|', 'DOC-11: without the second factor no file is stored');
   select matches(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)), '^42501\|multi-factor', 'DC-3: nor is an earlier answer given') from w257 where op = 'record_payment';
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   -- The right is asked again: a member who lost it after starting gets no link and no earlier answer.
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select 'c2570000-0000-0000-0000-00000000000a', 'c2570000-0000-0000-0000-000000000021', id, 'deny', 'Spec378'
   from public.permissions where key in ('CREATE_DOCUMENT_VERSION','UPLOAD_DOCUMENT','CREATE_INVOICE','RECORD_PAYMENT','RECORD_REFUND','CREATE_QUOTATION');
   select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is((select count(*) from public.document_versions where id = pg_temp.id('v5')), 1::bigint, 'DOC-11: the member still reads the document');
   select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v5'))$$), '^42501\|', 'DOC-11: a waiting upload is not answered without the right');
   select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v3'))$$), '^42501\|', 'DOC-11: nor an arrived one');
   select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v5'), pg_temp.pdf(70))$$), '^42501\|.*row-level security', 'DOC-11: without the right no file is stored');
   select matches(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)), '^42501\|', 'DC-3: ' || op || ' gives no earlier answer to a member who lost the right') from w257 order by op;
   reset role;

   select results_eq($$select p.proname::text collate "C", pg_get_function_identity_arguments(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace
       and (p.proname::text = 'confirm_document_file' or p.proname::text in (select op from w257)) order by 1$$,
     $$values
       ('add_document_version'::text collate "C", 'p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint, p_idempotency_key uuid'::text),
       ('confirm_document_file', 'p_version_id uuid'),
       ('create_invoice', 'p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid, p_booking_item_id uuid, p_invoice_date date, p_due_date date, p_idempotency_key uuid'),
       ('create_quotation', 'p_customer_id uuid, p_currency_code text, p_lead_id uuid, p_valid_until timestamp with time zone, p_quotation_number text, p_idempotency_key uuid'),
       ('record_payment', 'p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid'),
       ('record_refund', 'p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text, p_booking_id uuid, p_original_payment_id uuid, p_idempotency_key uuid'),
       ('record_supplier_payment', 'p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid'),
       ('upload_document', 'p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_link_target_type text, p_link_target_id uuid, p_file_size bigint, p_expires_at timestamp with time zone, p_is_confidential boolean, p_idempotency_key uuid')$$, 'DC-3: the public doors keep exactly these arguments');
   select ok((select prosecdef and prorettype = 'trigger'::regtype and not has_function_privilege('anon', oid, 'execute') and not has_function_privilege('authenticated', oid, 'execute')
       and (select count(*) = 1 from pg_trigger where tgfoid = p.oid and tgrelid = 'public.document_versions'::regclass and tgenabled = 'O') from pg_proc p where oid = 'app.publish_document_version'::regproc),
     'DOC-11: a version is published by one trigger that runs as its owner and that nobody can call');
   select ok((select bool_and(has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute') and not p.prosecdef)
              and count(*) = 15
              from pg_proc p where p.oid in (select ('public.' || op)::regproc from w257 union select ('app.' || op || '_once')::regproc from w257
                union select 'public.confirm_document_file'::regproc)), 'DC-3, DOC-11: the doors are open to members only and run under their own rights');
   select ok((select not prosecdef and proconfig = array['search_path=""'] and has_function_privilege('authenticated', oid, 'execute') and not has_function_privilege('anon', oid, 'execute')
       from pg_proc where oid = 'app.documents_awaiting_file'::regproc), 'DOC-11: which documents wait is asked by members only, under their own row rules');
   -- These run under the member's row rules too: one more table with nested rules triples the work of planning them.
   select is((select count(*) from pg_proc where oid in ('app.staff_agenda'::regproc, 'app.expiring_documents'::regproc, 'app.financial_documents'::regproc)
       and prosrc ~ '\(select app\.documents_awaiting_file\(\)\)' and prosrc !~ 'document_versions'), 3::bigint,
     'DOC-11: the member''s lists ask it once each, and do not read the versions table themselves');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 217b4cd773e7164d08565378b07214cafbf544e0.

4. Check whether `apps/web/e2e/lost-answer.spec.ts` contains `import { expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is 6566c8d240968b2510d7be1c2dd13d99607fcf73, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of an answer that never arrives), and change nothing else:

   ```text
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import { as, count, loseAnswer, SINAI, sql, tokenOf, unique } from "./staff";
   import { api, navLink } from "./support";

   // A weak phone signal, in Arabic: the server saves and its answer is lost, the send never leaves, or everything is slow.
   // Each time the form keeps what was typed, says what is known, and the same send again leaves one record.
   const UNSURE = ar.Crm.write.error.unsure;
   type Db = ReturnType<typeof api>;

   async function start(page: Page, request: Parameters<typeof api>[0]) {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const customer = await ok(db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Weak Signal"), p_branch_id: SINAI.branch }));
     return { db, customer };
   }

   async function ok(call: ReturnType<Db["rpc"]>) {
     const answer = await call;
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   }

   test("a booking whose answer is lost stays as typed, and sent again is one booking", async ({ page, request }) => {
     const { customer } = await start(page, request);
     const bookings = () => count(`select count(*) from public.bookings where customer_id = '${customer}'`);
     await page.goto(`/ar/app/bookings/new?customer=${customer}`);
     const form = page.getByRole("form", { name: ar.Bookings.new });
     const send = () => form.getByRole("button", { name: ar.Bookings.create }).click();
     await form.locator("#title").fill("أسبوع في الأقصر");
     await loseAnswer(page, send);
     await expect(form.getByText(UNSURE)).toBeVisible();
     await expect(form.locator("#title")).toHaveValue("أسبوع في الأقصر");
     expect(bookings()).toBe(1);
     await send();
     await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/);
     expect(bookings()).toBe(1);
   });

   test("a booking that never left the phone is sent once the signal is back", async ({ page, request }) => {
     const { customer } = await start(page, request);
     const bookings = () => count(`select count(*) from public.bookings where customer_id = '${customer}'`);
     await page.goto(`/ar/app/bookings/new?customer=${customer}`);
     const form = page.getByRole("form", { name: ar.Bookings.new });
     const send = () => form.getByRole("button", { name: ar.Bookings.create }).click();
     await form.locator("#title").fill("رحلة نيلية");
     await page.context().setOffline(true);
     await send();
     await expect(form.getByText(UNSURE)).toBeVisible();
     await expect(form.locator("#title")).toHaveValue("رحلة نيلية");
     expect(bookings()).toBe(0);
     await page.context().setOffline(false);
     await send();
     await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/);
     expect(bookings()).toBe(1);
   });

   test("a long message whose answer is lost keeps every letter, and sent again is one message", async ({ page, request }) => {
     const { db, customer } = await start(page, request);
     const talk = await ok(db.rpc("start_conversation", { p_channel_code: "whatsapp", p_customer_id: customer }));
     const long = "مرحبا بكم ".repeat(400).trimEnd().padEnd(4000, "ا");
     await page.goto(`/ar/app/conversations/${talk}`);
     const form = page.getByRole("form", { name: ar.Conversations.send });
     const send = () => form.getByRole("button", { name: ar.Conversations.send }).click();
     await form.locator("#body").fill(long);
     await loseAnswer(page, send);
     await expect(form.getByText(UNSURE)).toBeVisible();
     await expect(form.locator("#body")).toHaveValue(long);
     await send();
     await expect(form.locator("#body")).toHaveValue("");
     expect(sql(`select count(*) || ':' || max(length(message_text)) from public.conversation_messages where conversation_id = '${talk}'`)).toBe("1:4000");
   });

   test("on a slow phone the Arabic menu, a form and a double press still give one booking", async ({ page, request }) => {
     test.setTimeout(180_000);
     const { customer } = await start(page, request);
     const chrome = await page.context().newCDPSession(page);
     await chrome.send("Network.enable");
     await chrome.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
     await chrome.send("Emulation.setCPUThrottlingRate", { rate: 4 });
     await page.goto("/ar/app", { timeout: 60_000 });
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await (await navLink(page, ar.Nav.bookings)).click();
     await expect(page).toHaveURL(/\/ar\/app\/bookings$/, { timeout: 30_000 });
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Bookings.title, { timeout: 30_000 });
     await page.goto(`/ar/app/bookings/new?customer=${customer}`, { timeout: 60_000 });
     const form = page.getByRole("form", { name: ar.Bookings.new });
     await form.locator("#title").fill("أسبوع في أسوان");
     await form.getByRole("button", { name: ar.Bookings.create }).dblclick({ timeout: 30_000 });
     await expect(form.getByRole("button", { name: ar.Crm.write.pending })).toBeDisabled();
     await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/, { timeout: 30_000 });
     await expect(page.getByRole("main").getByText("أسبوع في أسوان").first()).toBeVisible({ timeout: 30_000 });
     expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
     expect(count(`select count(*) from public.bookings where customer_id = '${customer}'`)).toBe(1);
   });
   ```

   The resulting file's Git blob is 6566c8d240968b2510d7be1c2dd13d99607fcf73.

5. Check whether `apps/web/src/hooks/use-action-state.ts` contains `import { useActionState as useReactActionState } from "react";`; if so record Already Applied when its Git blob is 4866d7db5a717cfbc2c9957c5394a33416fead8c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the form state that keeps what was typed), and change nothing else:

   ```text
   import { useActionState as useReactActionState } from "react";
   import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";

   type Unsure = { error: "unsure"; values: Record<string, string> };

   /** What was typed, by field name; several ticks of one name are joined by commas, as the server hands them back. */
   export function typedFields(data: Iterable<[string, FormDataEntryValue]>) {
     const typed: Record<string, string> = {};
     for (const [name, value] of data) {
       if (typeof value !== "string" || name.startsWith("$")) continue;
       typed[name] = typed[name] === undefined ? value : `${typed[name]},${value}`;
     }
     return typed;
   }

   /**
    * React's useActionState for a form that writes. When the answer never arrives (a phone loses its signal after Save), nobody
    * knows whether the server saved. The form then stays as it was typed and says so; sent again it carries the same page time
    * or key, by which the server finds what the first send made. The error page would drop both, so a second record followed.
    * An error the server itself reports has a digest and still opens the error page, which shows its reference. So does a page
    * left open over a release: the server did not know its action and saved nothing, and sending again can never work.
    */
   export function useActionState<State>(send: (Unsure extends State ? unknown : never) & ((prev: State, data: FormData) => State | Promise<State>), initial: State) {
     return useReactActionState<State, FormData>(async (prev, data) => {
       try {
         return await send(prev as State, data);
       } catch (error) {
         unstable_rethrow(error);
         if ((error as { digest?: string }).digest || unstable_isUnrecognizedActionError(error)) throw error;
         return { error: "unsure", values: typedFields(data) } satisfies Unsure as State;
       }
     }, initial as Awaited<State>);
   }
   ```

   The resulting file's Git blob is 4866d7db5a717cfbc2c9957c5394a33416fead8c.

6. Check whether `apps/web/src/hooks/use-action-state.test.ts` contains `import { expect, it } from "vitest";`; if so record Already Applied when its Git blob is 8ff6ddfc9c75868d54337cc4b872445cd242e9b3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (unit tests of the form state), and change nothing else:

   ```text
   import { expect, it } from "vitest";
   import { typedFields } from "./use-action-state";

   it("keeps what was typed: text once, several ticks joined, neither files nor the framework's own fields", () => {
     const data = new FormData();
     for (const [name, value] of [["$ACTION_ID_1", "x"], ["title", ""], ["month", "1"], ["month", "5"], ["month", "12"]]) data.append(name, value);
     data.append("file", new File(["a"], "a.pdf"));
     expect(typedFields(data)).toEqual({ title: "", month: "1,5,12" });
   });
   ```

   The resulting file's Git blob is 8ff6ddfc9c75868d54337cc4b872445cd242e9b3.

7. Check whether `apps/web/src/lib/send-file.ts` contains `import { DOCUMENT_MAX_BYTES } from "./crm-forms";`; if so record Already Applied when its Git blob is 641118e2d50da0164b60c5288de53469eac3ce9c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the sending of a file from the browser to storage), and change nothing else:

   ```text
   import { DOCUMENT_MAX_BYTES } from "./crm-forms";

   /**
    * What makes two chosen files the same file: the name, the type and every byte. Its date is left out, because a phone may
    * give one file a new date each time it is chosen. A file over the limit is refused anyway, so it is not read.
    */
   export async function fileIdentity(file: File) {
     const hash = file.size > DOCUMENT_MAX_BYTES ? new ArrayBuffer(0) : await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
     return JSON.stringify([file.name, file.type, file.size, ...new Uint8Array(hash)]);
   }

   /**
    * Sends a document's file from the browser to the one storage path its signed link names. The bucket checks the size and
    * the media type as the file arrives. It answers nothing: a cut connection hides a file that did arrive, so whether it is
    * there is asked of the database (confirmDocumentFile).
    */
   export async function sendFile(link: string, file: File) {
     await fetch(link, { method: "PUT", headers: { "content-type": file.type }, body: file }).catch(() => null);
   }
   ```

   The resulting file's Git blob is 641118e2d50da0164b60c5288de53469eac3ce9c.

8. Check whether `apps/web/src/lib/send-file.test.ts` contains `import { expect, it, vi } from "vitest";`; if so record Already Applied when its Git blob is b0354177654057bd114d8991ede830fb9193eb99, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (unit tests of the sending of a file), and change nothing else:

   ```text
   import { expect, it, vi } from "vitest";
   import { DOCUMENT_MAX_BYTES } from "./crm-forms";
   import { fileIdentity } from "./send-file";

   const scan = (bytes: string, name = "scan.pdf", lastModified = 1) => new File([bytes], name, { type: "application/pdf", lastModified });

   it("knows a file by its name, type and content, whatever date the phone gives it", async () => {
     const first = await fileIdentity(scan("page one"));
     expect(await fileIdentity(scan("page one", "scan.pdf", 2))).toBe(first);
     for (const other of [scan("page two"), scan("page one", "scan-2.pdf"), new File(["page one"], "scan.pdf", { type: "image/png" })]) expect(await fileIdentity(other)).not.toBe(first);
   });

   it("does not read a file that is refused for its size", async () => {
     const large = scan("x");
     Object.defineProperty(large, "size", { value: DOCUMENT_MAX_BYTES + 1 });
     const read = vi.spyOn(large, "arrayBuffer");
     await fileIdentity(large);
     expect(read).not.toHaveBeenCalled();
   });
   ```

   The resulting file's Git blob is b0354177654057bd114d8991ede830fb9193eb99.

9. Check whether `supabase/tests/46_document_write_integrity_test.sql` contains `-- Its file arrives and is confirmed, which makes it the current version (SPEC-378).`; if so record Already Applied when its Git blob is 9f6ce1777c8ca23df20f6ee37b4a123499f800b4, and otherwise stop and report. Otherwise make exactly this one edit (test 46: a version by the table door waits), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     'superseding the document with a new version also needs no path');
   ```
   insert
   ```text
   -- Its file arrives and is confirmed, which makes it the current version (SPEC-378).
   insert into storage.objects (bucket_id, name, metadata)
   select 'documents', storage_path, '{"size":1,"mimetype":"application/pdf"}' from public.document_versions where file_name = 'layla-v2.pdf';
   select app.confirm_document_file(id) from public.document_versions where file_name = 'layla-v2.pdf';
   ```

   The resulting file's Git blob is 9f6ce1777c8ca23df20f6ee37b4a123499f800b4.

10. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- SPEC-378 (2026-12-27): a document's file arrives after its record. SECURITY INVOKER ove`; if so record Already Applied when its Git blob is a08abd991af07a7999f920c0791382281b2c611c, and otherwise stop and report. Otherwise make exactly these 3 edits (test 53: the public functions with the request key), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   insert into _expected_endpoints (name) values ('withdraw_finance_approval');
   ```
   insert
   ```text
   -- SPEC-378 (2026-12-27): a document's file arrives after its record. SECURITY INVOKER over
   -- app.confirm_document_file, which answers only the member who started the upload and asks storage itself.
   insert into _expected_endpoints (name) values ('confirm_document_file');
   ```

   b) replace the line
   ```text
     133,
   ```
   with
   ```text
     134,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 133 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 134 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is a08abd991af07a7999f920c0791382281b2c611c.

11. Check whether `supabase/tests/81_task_supplier_financial_test.sql` contains `-- Their files arrive and are confirmed: until then they are not financial documents to ac`; if so record Already Applied when its Git blob is 25d8ab4f56ad1b4c491075d13e85dfdbecb4d13e, and otherwise stop and report. Otherwise make exactly this one edit (test 81: its financial documents have their files), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   create temp table d2 as select app.upload_document('invoice','Confidential invoice','inv2.pdf','pdf','booking',(select id from bk),null,null,true) as id;
   ```
   insert
   ```text
   -- Their files arrive and are confirmed: until then they are not financial documents to act on (SPEC-378).
   insert into storage.objects (bucket_id, name, metadata)
   select 'documents', storage_path, '{"size":1,"mimetype":"application/pdf"}' from public.document_versions where document_id in (select id from d1 union select id from d2);
   select app.confirm_document_file(id) from public.document_versions where document_id in (select id from d1 union select id from d2);
   ```

   The resulting file's Git blob is 25d8ab4f56ad1b4c491075d13e85dfdbecb4d13e.

12. Check whether `supabase/tests/122_document_door_parity_test.sql` contains `-- The file of the document's waiting version arrives and is confirmed, as the web app doe`; if so record Already Applied when its Git blob is 279910191ecd708bc98009d0a4c2f10158276494, and otherwise stop and report. Otherwise make exactly these 3 edits (test 122: both document doors keep one set of rules), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     'PREMISE: emp holds UPLOAD_DOCUMENT and CREATE_DOCUMENT_VERSION and neither ARCHIVE_DOCUMENT nor MANAGE_TENANT_SETTINGS');

   ```
   insert
   ```text
   -- The file of the document's waiting version arrives and is confirmed, as the web app does it (SPEC-378).
   create function pg_temp.arrive(p_document uuid) returns text language plpgsql as $arrive$
   declare v record;
   begin
     select id, storage_path, file_size into strict v from public.document_versions
     where document_id = p_document and awaiting_file order by version_number desc limit 1;
     insert into storage.objects (bucket_id, name, metadata)
     values ('documents', v.storage_path, jsonb_build_object('size', coalesce(v.file_size, 1), 'mimetype', 'application/pdf'));
     return app.confirm_document_file(v.id);
   end $arrive$;
   ```

   b) replace the lines
   ```text
                     select app.upload_document('contract','Emp visa letter','c.pdf','pdf','supplier','12200000-0000-0000-0000-0000000000e1',100,null,false)$$,
     'POSITIVE CONTROL: the RPC still creates a document and points it at its first version');
   ```
   with
   ```text
                     select app.upload_document('contract','Emp visa letter','c.pdf','pdf','supplier','12200000-0000-0000-0000-0000000000e1',100,null,false);
                     select pg_temp.arrive(id) from public.documents where title in ('Emp contract', 'Emp visa letter')$$,
     'POSITIVE CONTROL: the RPC still creates a document, and its first file makes it point at its first version');
   ```

   c) replace the lines
   ```text
   select lives_ok($$select app.add_document_version((select id from public.documents where title = 'Emp contract'), 'a2.pdf','pdf',100)$$,
     'POSITIVE CONTROL: app.add_document_version still moves the pointer to the version it has just made current');
   ```
   with
   ```text
   select lives_ok($$select app.add_document_version((select id from public.documents where title = 'Emp contract'), 'a2.pdf','pdf',100);
                     select pg_temp.arrive(id) from public.documents where title = 'Emp contract'$$,
     'POSITIVE CONTROL: a new version still moves the pointer, once its file has arrived');
   ```

   The resulting file's Git blob is 279910191ecd708bc98009d0a4c2f10158276494.

13. Check whether `supabase/tests/135_document_version_clock_and_object_test.sql` contains `-- The file of the document's waiting version arrives and is confirmed, as the web app doe`; if so record Already Applied when its Git blob is 7fb280e63bd320e4be4e35157c437843d5aa5040, and otherwise stop and report. Otherwise make exactly these 4 edits (test 135: the clock and the stored object of a version), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   grant select, insert on s135 to authenticated;

   ```
   insert
   ```text
   -- The file of the document's waiting version arrives and is confirmed, as the web app does it (SPEC-378).
   create function pg_temp.arrive(p_document uuid) returns text language plpgsql as $arrive$
   declare v record;
   begin
     select id, storage_path, file_size into strict v from public.document_versions
     where document_id = p_document and awaiting_file order by version_number desc limit 1;
     insert into storage.objects (bucket_id, name, metadata)
     values ('documents', v.storage_path, jsonb_build_object('size', coalesce(v.file_size, 1), 'mimetype', 'application/pdf'));
     return app.confirm_document_file(v.id);
   end $arrive$;

   ```

   b) immediately after the line
   ```text
   insert into s135 select 'doc', app.upload_document('contract','Supplier contract','orig.pdf','pdf','supplier','13500000-0000-0000-0000-0000000005a1',100);
   ```
   insert
   ```text
   select pg_temp.arrive((select v from s135 where k = 'doc')::uuid);
   ```

   c) immediately after the line
   ```text
   insert into s135 select 'v2', app.add_document_version((select v from s135 where k = 'doc')::uuid,'amended.pdf','pdf',120);
   ```
   insert
   ```text
   select pg_temp.arrive((select v from s135 where k = 'doc')::uuid);
   ```

   d) replace the line
   ```text
   select lives_ok(format($$select app.add_document_version(%L, 'third.pdf', 'pdf', 10)$$, (select v from s135 where k = 'doc')),
   ```
   with
   ```text
   select lives_ok(format($$select app.add_document_version(%1$L, 'third.pdf', 'pdf', 10); select pg_temp.arrive(%1$L)$$, (select v from s135 where k = 'doc')),
   ```

   The resulting file's Git blob is 7fb280e63bd320e4be4e35157c437843d5aa5040.

14. Check whether `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` contains `-- Its file arrives and is confirmed, so the document has a current version (SPEC-378).`; if so record Already Applied when its Git blob is a0c08fb07ec103e36209e1b943eb4fb01b01cd77, and otherwise stop and report. Otherwise make exactly this one edit (test 197: the refusals of a prepared version), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   select set_config('l.d', app.upload_document('ticket','Spec338 doc','v.pdf','pdf','booking_item',current_setting('l.i')::uuid,1000)::text, true);
   ```
   insert
   ```text
   -- Its file arrives and is confirmed, so the document has a current version (SPEC-378).
   insert into storage.objects (bucket_id, name, metadata)
   select 'documents', storage_path, '{"size":1000,"mimetype":"application/pdf"}' from public.document_versions where document_id = current_setting('l.d')::uuid;
   select app.confirm_document_file(id) from public.document_versions where document_id = current_setting('l.d')::uuid;
   ```

   The resulting file's Git blob is a0c08fb07ec103e36209e1b943eb4fb01b01cd77.

15. Check whether `scripts/verify_storage_end_to_end.ps1` contains `values ('$TA','$DOC',1,'v1.pdf','pdf',false, now() - interval '400 days', '0e2e0000-0000-0`; if so record Already Applied when its Git blob is 0e982dd0005fabe4e90dd5921e5b1b165011b926, and otherwise stop and report. Otherwise make exactly these 3 edits (the storage HTTP check: announce, store, confirm), each matched once, and change nothing else:

   a) replace the lines
   ```text
   insert into public.document_versions (tenant_id, document_id, version_number, file_name, file_type_code, is_current, uploaded_at)
   values ('$TA','$DOC',1,'v1.pdf','pdf',false, now() - interval '400 days'),
          ('$TA','$DOC',2,'v2.pdf','pdf',true,  now());
   ```
   with
   ```text
   insert into public.document_versions (tenant_id, document_id, version_number, file_name, file_type_code, is_current, uploaded_at, uploaded_by)
   values ('$TA','$DOC',1,'v1.pdf','pdf',false, now() - interval '400 days', '0e2e0000-0000-0000-0000-00000000aa03'),
          ('$TA','$DOC',2,'v2.pdf','pdf',true,  now(), '0e2e0000-0000-0000-0000-00000000aa03');
   ```

   b) immediately after the lines
   ```text
       ($invOwner.StatusCode -eq 200 -and (AsText $invOwner.Content) -match $DINV) "$($invOwner.StatusCode) $(AsText $invOwner.Content)"

   ```
   insert
   ```text
   # =================================================================================================
   # SPEC-378 -- a version counts only once its file is in storage (`20261226100000`, `20261226110000`).
   #
   # pgTAP proves the rule with rows it writes into `storage.objects` itself. This proves it with the
   # storage service that writes them in life: the record first, then the bytes, then the question.
   # =================================================================================================
   function Current-Version([string]$doc) { "$(Psql "select dv.version_number from public.document_versions dv join public.documents d on d.current_version_id = dv.id where d.id = '$doc';")".Trim() }
   function Version-Row([string]$doc, [int]$n) { "$(Psql "select id::text || ' ' || storage_path from public.document_versions where document_id = '$doc' and version_number = $n;")".Trim() -split ' ' }
   function Confirm-File([string]$version) { AsText (Req POST "$API/rest/v1/rpc/confirm_document_file" $hdrJson "{""p_version_id"":""$version""}" 'application/json').Content }

   $sendDoc = { param($title) Req POST "$API/rest/v1/rpc/upload_document" $hdrJson `
       "{""p_document_type_code"":""quotation"",""p_title"":""$title"",""p_file_name"":""offer.pdf"",""p_file_type_code"":""pdf"",""p_link_target_type"":""booking"",""p_link_target_id"":""0e2e0000-0000-0000-0000-0000000000b7"",""p_idempotency_key"":""0e2e0000-0000-4000-8000-000000000378""}" 'application/json' }
   $sent1 = & $sendDoc 'E2E offer'; $sent2 = & $sendDoc 'E2E offer'; $sent3 = & $sendDoc 'E2E other offer'
   $NEW = "$(AsText $sent1.Content)".Trim().Trim('"')
   Check "SPEC-378: one form sent twice over HTTP is one document" `
       ($sent1.StatusCode -eq 200 -and $sent2.StatusCode -eq 200 -and (AsText $sent2.Content) -eq (AsText $sent1.Content)) "$($sent1.StatusCode) $($sent2.StatusCode) $(AsText $sent2.Content)"
   Check "SPEC-378: ...and the same form with another title is refused, not answered with the old document" ($sent3.StatusCode -eq 400) "$($sent3.StatusCode)"

   $ver1, $path1 = Version-Row $NEW 1
   $ask1 = Confirm-File $ver1
   Check "SPEC-378: before its file arrives the version waits, and the document has none to open" ($ask1 -match 'waiting' -and (Current-Version $NEW) -eq '') "answer=$ask1 current=$(Current-Version $NEW)"
   $byOther = Req POST "$API/storage/v1/object/documents/$path1" $hdrE1 $bytesV1 'application/pdf'
   Check "SPEC-378: a colleague CANNOT store a file for an upload someone else started" ($byOther.StatusCode -ge 400) "$($byOther.StatusCode)"
   $put1 = Req POST "$API/storage/v1/object/documents/$path1" $hdrA $bytesV1 'application/pdf'
   $ask2 = Confirm-File $ver1
   Check "SPEC-378: once its file is stored the version becomes the current one" ($put1.StatusCode -eq 200 -and $ask2 -match 'current' -and (Current-Version $NEW) -eq '1') "put=$($put1.StatusCode) answer=$ask2 current=$(Current-Version $NEW)"

   $next = Req POST "$API/rest/v1/rpc/add_document_version" $hdrJson "{""p_document_id"":""$NEW"",""p_file_name"":""offer-2.pdf"",""p_file_type_code"":""pdf""}" 'application/json'
   Check "SPEC-378: a new version whose file has not arrived leaves the good one current" ($next.StatusCode -eq 200 -and (Current-Version $NEW) -eq '1') "$($next.StatusCode) current=$(Current-Version $NEW)"
   $ver2, $path2 = Version-Row $NEW 2
   $put2 = Req POST "$API/storage/v1/object/documents/$path2" $hdrA $bytesV2 'application/pdf'
   $ask3 = Confirm-File $ver2
   Check "SPEC-378: ...and replaces it once the file is stored" ($put2.StatusCode -eq 200 -and $ask3 -match 'current' -and (Current-Version $NEW) -eq '2') "put=$($put2.StatusCode) answer=$ask3 current=$(Current-Version $NEW)"

   ```

   c) replace the line
   ```text
   foreach ($p in @($V2, "$TA/0000dead-0000-0000-0000-00000000000f/1")) { Req DELETE "$API/storage/v1/object/documents/$p" $hdrCleanup $null $null | Out-Null }
   ```
   with
   ```text
   foreach ($p in @($V2, "$TA/0000dead-0000-0000-0000-00000000000f/1", $path1, $path2)) { Req DELETE "$API/storage/v1/object/documents/$p" $hdrCleanup $null $null | Out-Null }
   ```

   The resulting file's Git blob is 0e982dd0005fabe4e90dd5921e5b1b165011b926.

16. Check whether `scripts/verify_api_end_to_end.ps1` contains `Check "employee prepares a passenger document (its file: verify_storage_end_to_end)" ($r.S`; if so record Already Applied when its Git blob is 503fd55e31bb70d35e0818b37389653c92f36dde, and otherwise stop and report. Otherwise make exactly this one edit (the API HTTP check: a document is prepared, not uploaded), each matched once, and change nothing else:

   a) replace the line
   ```text
   Check "employee uploads a passenger document" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
   ```
   with
   ```text
   Check "employee prepares a passenger document (its file: verify_storage_end_to_end)" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
   ```

   The resulting file's Git blob is 503fd55e31bb70d35e0818b37389653c92f36dde.

17. Check whether `scripts/verify_journey_branches.ps1` contains `# storage suite proves the other half, with real files. The answer names both facts, so no`; if so record Already Applied when its Git blob is 094ab4ef1481f79efe786f9f2a55388e066d6c37, and otherwise stop and report. Otherwise make exactly this one edit (the journey HTTP check: its documents are confirmed), each matched once, and change nothing else:

   a) replace the lines
   ```text
       $cur = (Psql "select version_number from public.document_versions dv join public.documents d on d.current_version_id=dv.id where d.id='$docId';").Trim()
       Check "...and version 2 becomes current" ($cur -eq '2') "current=$cur"
   ```
   with
   ```text
       # SPEC-378 (`20261226100000`): no file was sent for either version, so neither may be the one people open. The
       # storage suite proves the other half, with real files. The answer names both facts, so no answer is never a pass.
       $state = "$(Psql "select count(*) || ' waiting, current ' || coalesce(max(d.current_version_id::text), 'none') from public.documents d join public.document_versions dv on dv.document_id = d.id and dv.awaiting_file where d.id = '$docId';")".Trim()
       Check "...and neither version counts before its file is in storage" ($state -eq '2 waiting, current none') $state
   ```

   The resulting file's Git blob is 094ab4ef1481f79efe786f9f2a55388e066d6c37.

18. Check whether `scripts/verify_lifecycle_branches.ps1` contains `$exp0 = @(Val (Rpc $emp 'expiring_documents' @{ p_within_days = 30 }))`; if so record Already Applied when its Git blob is 236663be91536f4b0a9b3460270c36b00de829c9, and otherwise stop and report. Otherwise make exactly this one edit (the lifecycle HTTP check: a waiting passport is not reported), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Check "two passports are on file: one expiring in 10 days, one in 400" (($null -ne $docSoon) -and ($null -ne $docLater)) "soon=$docSoon later=$docLater"

   ```
   insert
   ```text
   # SPEC-378 (`20261226100000`): a passport nobody has sent is not a passport on file, so it cannot be about to expire.
   $exp0 = @(Val (Rpc $emp 'expiring_documents' @{ p_within_days = 30 }))
   Check "before its scan arrives the expiring passport is not reported -- there is nothing on file to renew" (($exp0 | Where-Object { $_.document_id -eq $docSoon }).Count -eq 0) "rows=$($exp0.Count)"
   foreach ($doc in @($docSoon, $docLater)) {
       $ver, $path = "$(Psql "select id::text || ' ' || storage_path from public.document_versions where document_id = '$doc';")".Trim() -split ' '
       $put = Invoke-WebRequest -Uri "$API/storage/v1/object/documents/$path" -Method Post -SkipHttpErrorCheck `
           -Headers @{ apikey = $ANON; Authorization = "Bearer $emp" } -ContentType 'application/pdf' -Body ([Text.Encoding]::UTF8.GetBytes('%PDF-1.4 passport'))
       $r = Rpc $emp 'confirm_document_file' @{ p_version_id = $ver }
       Check "the scan is stored and its version becomes the one people open" ((Ok $put) -and (Val $r) -eq 'current') "put=$($put.StatusCode) answer=$($r.Content)"
   }

   ```

   The resulting file's Git blob is 236663be91536f4b0a9b3460270c36b00de829c9.

19. Check whether `_ORVION_CANONICAL/26_state_machines.md` contains `- A version becomes the current one only when its file is in storage (SPEC-378). Until the`; if so record Already Applied when its Git blob is 33733d25b6e3aabe37e25a90303c68cd2753f528, and otherwise stop and report. Otherwise make exactly this one edit (canon 26: the waiting version), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - Each new version creates document_version_created event.
   ```
   insert
   ```text
   - A version becomes the current one only when its file is in storage (SPEC-378). Until then it waits: the document keeps the version it had, or has none yet, and no document_uploaded or document_version_created event is recorded. A version overtaken by a newer one while it waited is kept as history.
   ```

   The resulting file's Git blob is 33733d25b6e3aabe37e25a90303c68cd2753f528.

20. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `Recorded when the document's first file is confirmed in storage, not when its details are`; if so record Already Applied when its Git blob is b9e62bbc6b84e151681992871b7730569cacc9e5, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 27: when the document events are written), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   ## document_uploaded

   Severity: info

   ```
   insert
   ```text
   Recorded when the document's first file is confirmed in storage, not when its details are saved (SPEC-378).

   ```

   b) immediately after the lines
   ```text
   ## document_version_created

   Severity: info

   ```
   insert
   ```text
   Recorded when the version's file is confirmed in storage (SPEC-378).

   ```

   The resulting file's Git blob is b9e62bbc6b84e151681992871b7730569cacc9e5.

21. Check whether `_ORVION_CANONICAL/31_schema_draft.md` contains `- awaiting_file`; if so record Already Applied when its Git blob is c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 31: the new column and the request keys), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   - uploaded_at
   - is_current
   ```
   insert
   ```text
   - awaiting_file
   ```

   b) immediately after the line
   ```text
   - At most one document_versions row per document_id may have is_current = true.
   ```
   insert
   ```text
   - awaiting_file is true until `app.confirm_document_file` finds the version's file in storage; a waiting version is never current (SPEC-378).
   ```

   The resulting file's Git blob is c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c.

22. Check whether `apps/web/src/lib/database.types.ts` contains `"awaiting_file": boolean,"document_id": string,"file_name": string,"file_size": number | n`; if so record Already Applied when its Git blob is a660c2c4cbee3c32b44944ccfbea599892d61ade, and otherwise stop and report. Otherwise make exactly these 11 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "document_id": string,"file_name": string,"file_size": number | null,"file_type_code": string,"id": string,"is_current": boolean,"storage_path": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null,"version_number": number
   ```
   with
   ```text
                       "awaiting_file": boolean,"document_id": string,"file_name": string,"file_size": number | null,"file_type_code": string,"id": string,"is_current": boolean,"storage_path": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null,"version_number": number
   ```

   b) replace the line
   ```text
                       "document_id": string,"file_name": string,"file_size"?: number | null,"file_type_code": string,"id"?: string,"is_current"?: boolean,"storage_path": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number": number
   ```
   with
   ```text
                       "awaiting_file"?: boolean,"document_id": string,"file_name": string,"file_size"?: number | null,"file_type_code": string,"id"?: string,"is_current"?: boolean,"storage_path": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number": number
   ```

   c) replace the line
   ```text
                       "document_id"?: string,"file_name"?: string,"file_size"?: number | null,"file_type_code"?: string,"id"?: string,"is_current"?: boolean,"storage_path"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number"?: number
   ```
   with
   ```text
                       "awaiting_file"?: boolean,"document_id"?: string,"file_name"?: string,"file_size"?: number | null,"file_type_code"?: string,"id"?: string,"is_current"?: boolean,"storage_path"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number"?: number
   ```

   d) replace the line
   ```text
   { Args: { "p_document_id": string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_document_id": string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_idempotency_key"?: string }; Returns: string
   ```

   e) immediately after the lines
   ```text
                 "action_code": string,"attempt_count": number,"finding_id": string,"storage_path": string,"tenant_id": string
               }[]
                              },
   ```
   insert
   ```text
   "confirm_document_file":
   { Args: { "p_version_id": string }; Returns: string
                              },
   ```

   f) replace the line
   ```text
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_due_date"?: string,"p_invoice_date"?: string,"p_total_amount": number }; Returns: string
   ```
   with
   ```text
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_due_date"?: string,"p_idempotency_key"?: string,"p_invoice_date"?: string,"p_total_amount": number }; Returns: string
   ```

   g) replace the line
   ```text
   { Args: { "p_currency_code": string,"p_customer_id": string,"p_lead_id"?: string,"p_quotation_number"?: string,"p_valid_until"?: string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_lead_id"?: string,"p_quotation_number"?: string,"p_valid_until"?: string }; Returns: string
   ```

   h) replace the line
   ```text
   { Args: { "p_amount": number,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_amount": number,"p_idempotency_key"?: string,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
   ```

   i) replace the line
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_original_payment_id"?: string,"p_refund_reason_code": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_original_payment_id"?: string,"p_refund_reason_code": string }; Returns: string
   ```

   j) replace the line
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_idempotency_key"?: string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
   ```

   k) replace the line
   ```text
   { Args: { "p_document_type_code": string,"p_expires_at"?: string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_is_confidential"?: boolean,"p_link_target_id": string,"p_link_target_type": string,"p_title": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_document_type_code": string,"p_expires_at"?: string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_link_target_id": string,"p_link_target_type": string,"p_title": string }; Returns: string
   ```

   The resulting file's Git blob is a660c2c4cbee3c32b44944ccfbea599892d61ade.

23. Check whether `apps/web/src/lib/crm.ts` contains `type ReplayEvent = "marketing_campaign_created" | "offline_conversion_created" | "supplier`; if so record Already Applied when its Git blob is ca613ef8b24042fb078c4c7dd0911753b4cdf157, and otherwise stop and report. Otherwise make exactly these 21 edits (the record reads and the remaining resend checks), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { priceMoved, priceSeen, REMINDER_KINDS } from "@/lib/crm-forms";
   ```
   with
   ```text
   import {
     type BookingInput,
     type BookingItemInput,
     type CaseInput,
     type PassengerInput,
     priceMoved,
     priceSeen,
     REMINDER_KINDS,
   } from "@/lib/crm-forms";
   ```

   b) immediately after the lines
   ```text
         .select("id, title, document_type_code, expires_at")
         .eq("is_archived", false)
   ```
   insert
   ```text
         .not("current_version_id", "is", null)
   ```

   c) replace the lines
   ```text
   /**
    * The replay check of the marketing writes, whose tables carry no created_by: the entity of an event this caller
    * recorded at or after `since` with the same payload, or null. Events RLS lets every caller read their own events.
    */
   export async function findOwnRecentEvent(type: "marketing_campaign_created" | "offline_conversion_created" | "supplier_created" | "document_uploaded" | "document_version_created", since: string, payload: Record<string, string | null>) {
   ```
   with
   ```text
   type ReplayEvent = "marketing_campaign_created" | "offline_conversion_created" | "supplier_created";

   /** What a form sent, with the time its page was read. */
   type Sent<Input> = Omit<Input, "since"> & { since: string };

   /**
    * One detail of a replay check, an empty one as null. A resend repeats every detail, so a check compares all that tell two
    * records apart: with fewer, a second form opened before the first was sent would lose its record without a word.
    * A long text or a passport number is compared here, never in the request's address, which is logged and holds about 8,000 bytes.
    */
   const sent = (value: string | null) => [value === null ? "is" : "eq", value] as const;

   /**
    * The replay check of the writes whose tables carry no created_by: the entity of an event this caller recorded at or
    * after `since` with the same payload, or null.
    */
   export async function findOwnRecentEvent(type: ReplayEvent, since: string, payload: Record<string, string | number | null>) {
   ```

   d) replace the lines
   ```text

   /** The replay check of create_quotation: the caller's quotation for the same customer and lead made at or after `since`. */
   export async function findOwnQuotation({ customerId, leadId, since }: { customerId: string; leadId: string | null; since: string }) {
     const staff = await getStaff();
     if (!staff) return null;
     let query = (await database()).from("quotations").select("id").eq("created_by", staff.id).eq("customer_id", customerId).gte("created_at", since);
     query = leadId ? query.eq("lead_id", leadId) : query.is("lead_id", null);
     const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
     if (error) fail("recent quotations", error);
     return data[0]?.id ?? null;
   }

   ```
   with
   ```text

   ```

   e) replace the lines
   ```text
   /** The replay check of create_service_request and create_complaint: the caller's case with that customer and title made at or after `since`. */
   export async function findOwnCase(table: "service_requests" | "complaints", { customerId, title, since }: { customerId: string; title: string; since: string }) {
   ```
   with
   ```text
   /** The replay check of create_service_request and create_complaint: the caller's case of the same words for the customer and booking made at or after `since`. */
   export async function findOwnCase(table: "service_requests" | "complaints", input: Sent<CaseInput>) {
   ```

   f) replace the lines
   ```text
       .select("id")
       .eq("created_by", staff.id)
       .eq("customer_id", customerId)
       .eq("title", title)
       .gte("created_at", since)
       .order("created_at", { ascending: false })
       .limit(1);
     if (error) fail("recent cases", error);
     return data[0]?.id ?? null;
   ```
   with
   ```text
       .select("id, title, description")
       .eq("created_by", staff.id)
       .eq("customer_id", input.customerId)
       .filter("booking_id", ...sent(input.bookingId))
       .gte("created_at", input.since)
       .order("created_at", { ascending: false });
     if (error) fail("recent cases", error);
     return data.find((made) => made.title === input.title && made.description === input.description)?.id ?? null;
   ```

   g) replace the lines
   ```text
       .from("conversation_messages")
       .select("id")
   ```
   with
   ```text
       .from("conversation_messages")
       .select("id, message_text")
   ```

   h) replace the lines
   ```text
       .eq("message_text", body)
       .gte("created_at", since)
       .limit(1);
     if (error) fail("recent messages", error);
     return data[0]?.id ?? null;
   ```
   with
   ```text
       .gte("created_at", since);
     if (error) fail("recent messages", error);
     return data.find((message) => message.message_text === body)?.id ?? null;
   ```

   i) replace the line
   ```text
       let query = supabase.from("documents").select(DOCUMENT_ROW, { count: "exact" }).eq("is_archived", false);
   ```
   with
   ```text
       // A document whose first file has not arrived is shown to the member who started it, who can still send the file.
       const me = await getStaff();
       let query = supabase.from("documents").select(DOCUMENT_ROW, { count: "exact" }).eq("is_archived", false);
       query = me ? query.or(`current_version_id.not.is.null,created_by.eq.${me.id}`) : query.not("current_version_id", "is", null);
   ```

   j) replace the lines
   ```text

   /** The current version's storage path of a document the caller just uploaded: where its file goes. */
   export async function getDocumentUploadPath(id: string) {
     const file = await getDocumentFile(id);
     return file?.storage_path ?? null;
   }

   ```
   with
   ```text

   ```

   k) replace the line
   ```text
           `${DOCUMENT_ROW}, lifecycle_status_code, is_archived, archived_at, archive_reason, legal_hold_active, legal_hold_reason, legal_hold_changed_at, versions:document_versions!document_versions_document_id_fkey(id, version_number, file_name, file_type_code, file_size, uploaded_at, is_current, uploader:users!document_versions_uploaded_by_fkey(full_name))`,
   ```
   with
   ```text
           `${DOCUMENT_ROW}, lifecycle_status_code, is_archived, archived_at, archive_reason, legal_hold_active, legal_hold_reason, legal_hold_changed_at, versions:document_versions!document_versions_document_id_fkey(id, version_number, file_name, file_type_code, file_size, uploaded_at, is_current, awaiting_file, uploader:users!document_versions_uploaded_by_fkey(full_name))`,
   ```

   l) replace the lines
   ```text
   /** The storage path a new version's file goes to. */
   export async function getVersionPath(versionId: string) {
     if (!isUuid(versionId)) return null;
     const { data, error } = await (await database()).from("document_versions").select("storage_path").eq("id", versionId).maybeSingle();
     if (error) fail("the document version", error);
     return data?.storage_path ?? null;
   }

   /** The newest version of a document with this file name added at or after `since`: a replayed new version. */
   export async function findRecentVersion(documentId: string, fileName: string, since: string) {
     const { data, error } = await (await database())
       .from("document_versions")
       .select("id, storage_path")
       .eq("document_id", documentId)
       .eq("file_name", fileName)
       .gte("uploaded_at", since)
       .order("uploaded_at", { ascending: false })
       .limit(1);
     if (error) fail("the document versions", error);
     return data[0] ?? null;
   ```
   with
   ```text
   /**
    * The version an upload's file goes to and its storage path: the version just added (by its own id), or the first version
    * of the document just made.
    */
   export async function getUpload(by: "id" | "document_id", id: string) {
     const { data, error } = await (await database()).from("document_versions").select("id, storage_path").eq(by, id).order("version_number").limit(1).maybeSingle();
     if (error) fail("the document version", error);
     return data;
   ```

   m) replace the lines
   ```text
   /** The replay check of create_booking: the caller's booking for the same customer, quotation and lead made at or after `since`. */
   export async function findOwnBooking({ customerId, quotationId, leadId, since }: { customerId: string; quotationId: string | null; leadId: string | null; since: string }) {
   ```
   with
   ```text
   /** The replay check of create_booking: the caller's booking of the same trip for the customer made at or after `since`. The typed words are compared here, so they never travel in a request address. */
   export async function findOwnBooking(input: Sent<BookingInput>) {
   ```

   n) replace the lines
   ```text
     let query = (await database()).from("bookings").select("id").eq("created_by", staff.id).eq("customer_id", customerId).gte("created_at", since);
     query = quotationId ? query.eq("quotation_id", quotationId) : query.is("quotation_id", null);
     query = leadId ? query.eq("lead_id", leadId) : query;
     const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
     if (error) fail("recent bookings", error);
     return data[0]?.id ?? null;
   ```
   with
   ```text
     let query = (await database())
       .from("bookings")
       .select("id, title, destination_city")
       .eq("created_by", staff.id)
       .eq("customer_id", input.customerId)
       .filter("quotation_id", ...sent(input.quotationId))
       .filter("travel_start_date", ...sent(input.travelStart))
       .filter("travel_end_date", ...sent(input.travelEnd))
       .filter("destination_country_code", ...sent(input.countryCode))
       .gte("created_at", input.since);
     if (input.leadId) query = query.eq("lead_id", input.leadId);
     const { data, error } = await query.order("created_at", { ascending: false });
     if (error) fail("recent bookings", error);
     return data.find((made) => made.title === input.title && made.destination_city === input.city)?.id ?? null;
   ```

   o) replace the line
   ```text
   export async function findBookingItem(input: { bookingId: string; serviceTypeCode: string; costAmount: number; sellingAmount: number; since: string }) {
   ```
   with
   ```text
   export async function findBookingItem(input: Sent<BookingItemInput>) {
   ```

   p) replace the line
   ```text
       .eq("selling_amount", input.sellingAmount)
   ```
   with
   ```text
       .eq("currency_code", input.currencyCode)
       .eq("selling_amount", input.sellingAmount)
       .filter("supplier_id", ...sent(input.supplierId))
   ```

   q) replace the lines
   ```text
   /** The replay check of create_passenger: the customer's traveller of the same name added at or after `since`. */
   export async function findPassenger(input: { customerId: string; firstName: string; familyName: string; since: string }) {
   ```
   with
   ```text
   /** The replay check of create_passenger: the customer's traveller of the same name, birth date and passport added at or after `since`. */
   export async function findPassenger(input: Sent<PassengerInput> & { firstName: string; familyName: string }) {
   ```

   r) replace the lines
   ```text
       .from("passengers")
       .select("id")
   ```
   with
   ```text
       .from("passengers")
       .select("id, date_of_birth, nationality_code, passport_number, passport_expiry_date")
   ```

   s) replace the lines
   ```text
       .order("created_at", { ascending: false })
       .limit(1);
     if (error) fail("travellers", error);
     return data[0]?.id ?? null;
   ```
   with
   ```text
       .order("created_at", { ascending: false });
     if (error) fail("travellers", error);
     const same = data.find(
       (traveller) =>
         traveller.date_of_birth === input.birthDate &&
         traveller.nationality_code === input.nationality &&
         traveller.passport_number === input.passportNumber &&
         traveller.passport_expiry_date === input.passportExpiry,
     );
     return same?.id ?? null;
   ```

   t) replace the line
   ```text
   /** The newest row of a replay check, or null; the finance functions take no idempotency key. */
   ```
   with
   ```text
   /** The newest row of a replay check, or null. */
   ```

   u) replace the lines
   ```text

   /** The replay check of create_invoice: the caller's invoice for the same customer and total made at or after `since`. */
   export async function findOwnInvoice({ customerId, totalAmount, since }: { customerId: string; totalAmount: number; since: string }) {
     const staff = await getStaff();
     if (!staff) return null;
     const query = (await database())
       .from("invoices")
       .select("id")
       .eq("created_by", staff.id)
       .eq("customer_id", customerId)
       .eq("total_amount", totalAmount)
       .gte("created_at", since)
       .order("created_at", { ascending: false })
       .limit(1);
     return (await newest(query, "recent invoices"))?.id ?? null;
   }

   /** The replay check of record_payment: the caller's payment of the same amount allocated to the invoice since `since`. */
   export async function findOwnPayment({ invoiceId, amount, since }: { invoiceId: string; amount: number; since: string }) {
     const staff = await getStaff();
     if (!staff) return null;
     const query = (await database())
       .from("payment_allocations")
       .select("payment_id")
       .eq("created_by", staff.id)
       .eq("invoice_id", invoiceId)
       .eq("allocated_amount", amount)
       .gte("created_at", since)
       .order("created_at", { ascending: false })
       .limit(1);
     return (await newest(query, "recent payments"))?.payment_id ?? null;
   }

   /** The replay check of record_refund: the caller's refund of the same amount for the customer since `since`. */
   export async function findOwnRefund({ customerId, amount, since }: { customerId: string; amount: number; since: string }) {
     const staff = await getStaff();
     if (!staff) return null;
     const query = (await database())
       .from("refunds")
       .select("id")
       .eq("created_by", staff.id)
       .eq("customer_id", customerId)
       .eq("amount", amount)
       .gte("created_at", since)
       .order("created_at", { ascending: false })
       .limit(1);
     return (await newest(query, "recent refunds"))?.id ?? null;
   }

   /** The replay check of record_supplier_payment: the caller's payment of the same amount to the supplier since `since`. */
   export async function findOwnSupplierPayment({ supplierId, amount, since }: { supplierId: string; amount: number; since: string }) {
     const staff = await getStaff();
     if (!staff) return null;
     const query = (await database())
       .from("payments")
       .select("id")
       .eq("created_by", staff.id)
       .eq("payment_direction_code", "supplier_payment")
       .eq("supplier_id", supplierId)
       .eq("amount", amount)
       .gte("created_at", since)
       .order("created_at", { ascending: false })
       .limit(1);
     return (await newest(query, "recent supplier payments"))?.id ?? null;
   }

   ```
   with
   ```text

   ```

   The resulting file's Git blob is ca613ef8b24042fb078c4c7dd0911753b4cdf157.

24. Check whether `apps/web/src/lib/crm-forms.ts` contains `export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplica`; if so record Already Applied when its Git blob is 3901721d5f84644f3c9e44b8b69b3da5e696b099, and otherwise stop and report. Otherwise make exactly these 22 edits (the form parsers with the request key), each matched once, and change nothing else:

   a) replace the line
   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "priceChanged" | "failed";
   ```
   with
   ```text
   export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "priceChanged" | "noFile" | "failed";
   ```

   b) replace the line
   ```text
   export type QuotationInput = { customerId: string; leadId: string | null; validUntil: string | null; since: string | null };
   ```
   with
   ```text
   export type QuotationInput = { customerId: string; leadId: string | null; validUntil: string | null; key: string };
   ```

   c) replace the line
   ```text
   export function parseQuotationForm(fields: Fields, now = Date.now()): Parsed<QuotationInput> {
   ```
   with
   ```text
   export function parseQuotationForm(fields: Fields): Parsed<QuotationInput> {
     const idempotencyKey = key(fields);
   ```

   d) replace the lines
   ```text
     if (!customerId || leadId === undefined || (day && !validUntil)) return { ok: false };
     return { ok: true, value: { customerId, leadId, validUntil, since: replaySince(fields, now) } };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || leadId === undefined || (day && !validUntil)) return { ok: false };
     return { ok: true, value: { customerId, leadId, validUntil, key: idempotencyKey } };
   ```

   e) replace the lines
   ```text
     isConfidential: boolean;
     since: string | null;
   ```
   with
   ```text
     isConfidential: boolean;
     key: string;
   ```

   f) replace the line
   ```text
   export function parseDocumentForm(fields: Fields, now = Date.now()): Parsed<DocumentInput> {
   ```
   with
   ```text
   export function parseDocumentForm(fields: Fields): Parsed<DocumentInput> {
     const idempotencyKey = key(fields);
   ```

   g) replace the line
   ```text
     if (!targetType || !targetId || !typeCode || !TYPES_BY_TARGET[targetType].includes(typeCode) || !title || expires === undefined) return { ok: false };
   ```
   with
   ```text
     if (!idempotencyKey || !targetType || !targetId || !typeCode || !TYPES_BY_TARGET[targetType].includes(typeCode) || !title || expires === undefined) return { ok: false };
   ```

   h) replace the line
   ```text
       value: { targetType, targetId, typeCode, title, expiresAt: expires ? `${expires}T23:59:59Z` : null, isConfidential: flag(fields, "confidential"), since: replaySince(fields, now) },
   ```
   with
   ```text
       value: { targetType, targetId, typeCode, title, expiresAt: expires ? `${expires}T23:59:59Z` : null, isConfidential: flag(fields, "confidential"), key: idempotencyKey },
   ```

   i) replace the lines
   ```text
   export type DocumentFile = { file: File; fileName: string; fileTypeCode: string; size: number; contentType: string };

   /** The uploaded file: non-empty, at most 10 MiB, a known extension and the media type that extension implies. */
   export function documentFile(value: FormDataEntryValue | null): DocumentFile | null {
     if (!value || typeof value === "string") return null;
   ```
   with
   ```text
   export type DocumentFile = { fileName: string; fileTypeCode: string; size: number; contentType: string };

   /** What a form says about the file its browser will send to storage: the file itself never passes through the app. */
   export function declaredFile(fields: Fields) {
     const size = text(fields, "fileSize");
     return { name: text(fields, "fileName"), type: text(fields, "fileType"), size: /^\d{1,9}$/.test(size) ? Number(size) : 0 };
   }

   /**
    * The file a form names: non-empty, at most 10 MiB, a known extension and the media type that extension implies. The
    * bucket applies the same size and media types to the file that arrives.
    */
   export function documentFile(value: { name: string; type: string; size: number }): DocumentFile | null {
   ```

   j) replace the line
   ```text
     return { file: value, fileName, fileTypeCode: ext, size: value.size, contentType };
   ```
   with
   ```text
     return { fileName, fileTypeCode: ext, size: value.size, contentType };
   ```

   k) replace the lines
   ```text
   export type VersionInput = { documentId: string; since: string | null };

   export function parseVersionForm(fields: Fields, now = Date.now()): Parsed<VersionInput> {
     const documentId = uuid(fields, "documentId");
     if (!documentId) return { ok: false };
     return { ok: true, value: { documentId, since: replaySince(fields, now) } };
   ```
   with
   ```text
   export type VersionInput = { documentId: string; key: string };

   export function parseVersionForm(fields: Fields): Parsed<VersionInput> {
     const idempotencyKey = key(fields);
     const documentId = uuid(fields, "documentId");
     if (!idempotencyKey || !documentId) return { ok: false };
     return { ok: true, value: { documentId, key: idempotencyKey } };
   ```

   l) replace the lines
   ```text
   export type InvoiceInput = { customerId: string; bookingId: string | null; totalAmount: number; invoiceDate: string | null; dueDate: string | null; since: string | null };

   export function parseInvoiceForm(fields: Fields, now = Date.now()): Parsed<InvoiceInput> {
   ```
   with
   ```text
   export type InvoiceInput = { customerId: string; bookingId: string | null; totalAmount: number; invoiceDate: string | null; dueDate: string | null; key: string };

   export function parseInvoiceForm(fields: Fields): Parsed<InvoiceInput> {
     const idempotencyKey = key(fields);
   ```

   m) replace the lines
   ```text
     if (!customerId || bookingId === undefined || totalAmount === undefined || invoiceDate === undefined || dueDate === undefined) return { ok: false };
     if (invoiceDate && dueDate && dueDate < invoiceDate) return { ok: false };
     return { ok: true, value: { customerId, bookingId, totalAmount, invoiceDate, dueDate, since: replaySince(fields, now) } };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || bookingId === undefined || totalAmount === undefined || invoiceDate === undefined || dueDate === undefined) return { ok: false };
     if (invoiceDate && dueDate && dueDate < invoiceDate) return { ok: false };
     return { ok: true, value: { customerId, bookingId, totalAmount, invoiceDate, dueDate, key: idempotencyKey } };
   ```

   n) replace the line
   ```text
   export type PaymentInput = { invoiceId: string; amount: number; methodCode: string; paidAt: string | null; reference: string | null; since: string | null };
   ```
   with
   ```text
   export type PaymentInput = { invoiceId: string; amount: number; methodCode: string; paidAt: string | null; reference: string | null; key: string };
   ```

   o) immediately after the line
   ```text
   export function parsePaymentForm(fields: Fields, now = Date.now()): Parsed<PaymentInput> {
   ```
   insert
   ```text
     const idempotencyKey = key(fields);
   ```

   p) replace the lines
   ```text
     if (!invoiceId || amount === undefined || !methodCode || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { invoiceId, amount, methodCode, paidAt: at, reference, since: replaySince(fields, now) } };
   ```
   with
   ```text
     if (!idempotencyKey || !invoiceId || amount === undefined || !methodCode || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { invoiceId, amount, methodCode, paidAt: at, reference, key: idempotencyKey } };
   ```

   q) replace the lines
   ```text
   export type RefundInput = { customerId: string; amount: number; reasonCode: string; bookingId: string | null; originalPaymentId: string | null; since: string | null };

   export function parseRefundForm(fields: Fields, now = Date.now()): Parsed<RefundInput> {
   ```
   with
   ```text
   export type RefundInput = { customerId: string; amount: number; reasonCode: string; bookingId: string | null; originalPaymentId: string | null; key: string };

   export function parseRefundForm(fields: Fields): Parsed<RefundInput> {
     const idempotencyKey = key(fields);
   ```

   r) replace the lines
   ```text
     if (!customerId || amount === undefined || !reasonCode || bookingId === undefined || originalPaymentId === undefined) return { ok: false };
     return { ok: true, value: { customerId, amount, reasonCode, bookingId, originalPaymentId, since: replaySince(fields, now) } };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || amount === undefined || !reasonCode || bookingId === undefined || originalPaymentId === undefined) return { ok: false };
     return { ok: true, value: { customerId, amount, reasonCode, bookingId, originalPaymentId, key: idempotencyKey } };
   ```

   s) replace the line
   ```text
   export type SupplierPaymentInput = { supplierId: string; amount: number; methodCode: string; bookingId: string | null; paidAt: string | null; reference: string | null; since: string | null };
   ```
   with
   ```text
   export type SupplierPaymentInput = { supplierId: string; amount: number; methodCode: string; bookingId: string | null; paidAt: string | null; reference: string | null; key: string };
   ```

   t) immediately after the line
   ```text
   export function parseSupplierPaymentForm(fields: Fields, now = Date.now()): Parsed<SupplierPaymentInput> {
   ```
   insert
   ```text
     const idempotencyKey = key(fields);
   ```

   u) replace the lines
   ```text
     if (!supplierId || amount === undefined || !methodCode || bookingId === undefined || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { supplierId, amount, methodCode, bookingId, paidAt: at, reference, since: replaySince(fields, now) } };
   ```
   with
   ```text
     if (!idempotencyKey || !supplierId || amount === undefined || !methodCode || bookingId === undefined || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { supplierId, amount, methodCode, bookingId, paidAt: at, reference, key: idempotencyKey } };
   ```

   v) replace the line
   ```text
     return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, 2000)]));
   ```
   with
   ```text
     return Object.fromEntries(names.map((name) => [name, text(fields, name).slice(0, MESSAGE_MAX)]));
   ```

   The resulting file's Git blob is 3901721d5f84644f3c9e44b8b69b3da5e696b099.

25. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `/** The key a form carries, made by its page. */`; if so record Already Applied when its Git blob is 5ac81823dc1c46893db4727cfeb230598c241b27, and otherwise stop and report. Otherwise make exactly these 22 edits (unit tests of the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseSettlementForm,
   ```
   insert
   ```text
     declaredFile,
   ```

   b) immediately after the line
   ```text
   const KEY = "0b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
   ```
   insert
   ```text
   /** The key a form carries, made by its page. */
   const SEND = "7e6d5c4b-3a29-4180-9f8e-7d6c5b4a3928";
   ```

   c) immediately after the lines
   ```text
       expect(echo(form({ title: " t ", idempotencyKey: KEY }), ["title", "missing"])).toEqual({ title: "t", missing: "" });
     });
   ```
   insert
   ```text
     it("gives a refused message back whole: the longest one allowed is not cut", () => {
       const body = "م".repeat(MESSAGE_MAX);
       expect(echo(form({ body }), ["body"]).body).toBe(body);
     });
   ```

   d) replace the lines
   ```text
     const NOW = Date.parse("2026-12-02T10:00:00Z");
     const quotation = (over: Record<string, string> = {}) => form({ customerId: KEY, ...over });
   ```
   with
   ```text
     const quotation = (over: Record<string, string> = {}) => form({ customerId: KEY, idempotencyKey: SEND, ...over });
   ```

   e) replace the lines
   ```text
       expect(parseQuotationForm(quotation(), NOW)).toEqual({ ok: true, value: { customerId: KEY, leadId: null, validUntil: null, since: null } });
       expect(parseQuotationForm(quotation({ leadId: LEAD, validUntil: "2026-12-11", since: "2026-12-02T09:59:00.000Z" }), NOW)).toEqual({
   ```
   with
   ```text
       expect(parseQuotationForm(quotation())).toEqual({ ok: true, value: { customerId: KEY, leadId: null, validUntil: null, key: SEND } });
       expect(parseQuotationForm(quotation({ leadId: LEAD, validUntil: "2026-12-11" }))).toEqual({
   ```

   f) replace the line
   ```text
         value: { customerId: KEY, leadId: LEAD, validUntil: "2026-12-11T21:59:00.000Z", since: "2026-12-02T09:59:00.000Z" },
   ```
   with
   ```text
         value: { customerId: KEY, leadId: LEAD, validUntil: "2026-12-11T21:59:00.000Z", key: SEND },
   ```

   g) replace the lines
   ```text
     it("refuses a missing or forged customer, a forged lead and an impossible day", () => {
       for (const over of <Record<string, string>[]>[{ customerId: "" }, { customerId: "x" }, { leadId: "1; drop" }, { validUntil: "2026-02-30" }, { validUntil: "31/12/2026" }]) {
         expect(parseQuotationForm(quotation(over), NOW)).toEqual({ ok: false });
   ```
   with
   ```text
     it("refuses a missing or forged customer or key, a forged lead and an impossible day", () => {
       for (const over of <Record<string, string>[]>[{ customerId: "" }, { customerId: "x" }, { idempotencyKey: "" }, { idempotencyKey: "x" }, { leadId: "1; drop" }, { validUntil: "2026-02-30" }, { validUntil: "31/12/2026" }]) {
         expect(parseQuotationForm(quotation(over))).toEqual({ ok: false });
   ```

   h) replace the line
   ```text
     form({ targetType: "passenger", targetId: KEY, documentType: "passport", title: " Passport scan ", expiresOn: "", ...over });
   ```
   with
   ```text
     form({ targetType: "passenger", targetId: KEY, documentType: "passport", title: " Passport scan ", expiresOn: "", idempotencyKey: SEND, ...over });
   ```

   i) replace the line
   ```text
         value: { targetType: "passenger", targetId: KEY, typeCode: "passport", title: "Passport scan", expiresAt: null, isConfidential: false, since: null },
   ```
   with
   ```text
         value: { targetType: "passenger", targetId: KEY, typeCode: "passport", title: "Passport scan", expiresAt: null, isConfidential: false, key: SEND },
   ```

   j) replace the line
   ```text
     it("refuses a pairing upload_document would refuse, an unknown target, no title and an impossible day", () => {
   ```
   with
   ```text
     it("refuses a pairing upload_document would refuse, an unknown target, no title, no key and an impossible day", () => {
   ```

   k) immediately after the lines
   ```text
         { targetId: "x" },
         { title: "  " },
   ```
   insert
   ```text
         { idempotencyKey: "" },
   ```

   l) replace the lines
   ```text
       expect(documentFile(null)).toBeNull();
       expect(documentFile("a.pdf")).toBeNull();
   ```
   with
   ```text
       // A post without the file's details, or with a size that is no plain number, names no file.
       expect(documentFile(declaredFile(new FormData()))).toBeNull();
       const declared = (size: string) => {
         const form = new FormData();
         form.set("fileName", "a.pdf");
         form.set("fileType", "application/pdf");
         form.set("fileSize", size);
         return documentFile(declaredFile(form));
       };
       expect(declared("10")).toMatchObject({ fileName: "a.pdf", size: 10 });
       for (const size of ["", "-1", "1e3", "10.5", "0", String(DOCUMENT_MAX_BYTES + 1)]) expect(declared(size)).toBeNull();
   ```

   m) replace the lines
   ```text
       expect(parseVersionForm(form({ documentId: KEY }))).toEqual({ ok: true, value: { documentId: KEY, since: null } });
       expect(parseVersionForm(form({ documentId: "x" }))).toEqual({ ok: false });
   ```
   with
   ```text
       expect(parseVersionForm(form({ documentId: KEY, idempotencyKey: SEND }))).toEqual({ ok: true, value: { documentId: KEY, key: SEND } });
       expect(parseVersionForm(form({ documentId: "x", idempotencyKey: SEND }))).toEqual({ ok: false });
       expect(parseVersionForm(form({ documentId: KEY }))).toEqual({ ok: false });
   ```

   n) replace the lines
   ```text
     const NOW_F = Date.parse("2026-12-05T10:00:00Z");
     const SINCE_F = "2026-12-05T09:55:00.000Z";
   ```
   with
   ```text
     const NOW_F = Date.parse("2026-12-05T10:00:00Z");
   ```

   o) replace the lines
   ```text
       const invoice = { customerId: KEY, totalAmount: "1250.50", invoiceDate: "2026-12-05", dueDate: "2026-12-12", since: SINCE_F };
       expect(parseInvoiceForm(form(invoice), NOW_F)).toEqual({ ok: true, value: { customerId: KEY, bookingId: null, totalAmount: 1250.5, invoiceDate: "2026-12-05", dueDate: "2026-12-12", since: SINCE_F } });
       expect(parseInvoiceForm(form({ customerId: KEY, totalAmount: "10", bookingId: OTHER }), NOW_F)).toEqual({ ok: true, value: { customerId: KEY, bookingId: OTHER, totalAmount: 10, invoiceDate: null, dueDate: null, since: null } });
       for (const over of <Record<string, string>[]>[{ totalAmount: "0" }, { totalAmount: "0.00" }, { totalAmount: "-5" }, { totalAmount: "1.234" }, { totalAmount: "" }, { dueDate: "2026-12-01" }, { invoiceDate: "2026-02-30" }, { customerId: "" }, { bookingId: "x" }]) {
         expect(parseInvoiceForm(form({ ...invoice, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
   ```
   with
   ```text
       const invoice = { customerId: KEY, totalAmount: "1250.50", invoiceDate: "2026-12-05", dueDate: "2026-12-12", idempotencyKey: SEND };
       expect(parseInvoiceForm(form(invoice))).toEqual({ ok: true, value: { customerId: KEY, bookingId: null, totalAmount: 1250.5, invoiceDate: "2026-12-05", dueDate: "2026-12-12", key: SEND } });
       expect(parseInvoiceForm(form({ customerId: KEY, totalAmount: "10", bookingId: OTHER, idempotencyKey: SEND }))).toEqual({ ok: true, value: { customerId: KEY, bookingId: OTHER, totalAmount: 10, invoiceDate: null, dueDate: null, key: SEND } });
       for (const over of <Record<string, string>[]>[{ totalAmount: "0" }, { totalAmount: "0.00" }, { totalAmount: "-5" }, { totalAmount: "1.234" }, { totalAmount: "" }, { dueDate: "2026-12-01" }, { invoiceDate: "2026-02-30" }, { customerId: "" }, { bookingId: "x" }, { idempotencyKey: "" }]) {
         expect(parseInvoiceForm(form({ ...invoice, ...over })), JSON.stringify(over)).toEqual({ ok: false });
   ```

   p) replace the lines
   ```text
       const pay = { invoiceId: KEY, amount: "500", method: "bank_transfer", paidAt: "2026-12-05T11:30", reference: " TRX-77 ", since: SINCE_F };
       expect(parsePaymentForm(form(pay), NOW_F)).toEqual({ ok: true, value: { invoiceId: KEY, amount: 500, methodCode: "bank_transfer", paidAt: "2026-12-05T09:30:00.000Z", reference: "TRX-77", since: SINCE_F } });
       expect(parsePaymentForm(form({ invoiceId: KEY, amount: "1", method: "cash" }), NOW_F)).toMatchObject({ ok: true, value: { paidAt: null, reference: null } });
       for (const over of <Record<string, string>[]>[{ amount: "0" }, { method: "" }, { method: "Cash!" }, { paidAt: "2026-12-06T12:00" }, { paidAt: "soon" }, { reference: "x".repeat(101) }]) {
   ```
   with
   ```text
       const pay = { invoiceId: KEY, amount: "500", method: "bank_transfer", paidAt: "2026-12-05T11:30", reference: " TRX-77 ", idempotencyKey: SEND };
       expect(parsePaymentForm(form(pay), NOW_F)).toEqual({ ok: true, value: { invoiceId: KEY, amount: 500, methodCode: "bank_transfer", paidAt: "2026-12-05T09:30:00.000Z", reference: "TRX-77", key: SEND } });
       expect(parsePaymentForm(form({ invoiceId: KEY, amount: "1", method: "cash", idempotencyKey: SEND }), NOW_F)).toMatchObject({ ok: true, value: { paidAt: null, reference: null } });
       for (const over of <Record<string, string>[]>[{ amount: "0" }, { method: "" }, { method: "Cash!" }, { paidAt: "2026-12-06T12:00" }, { paidAt: "soon" }, { reference: "x".repeat(101) }, { idempotencyKey: "" }]) {
   ```

   q) replace the line
   ```text
       expect(parseRefundForm(form({ customerId: KEY, amount: "75", refundReason: "supplier_cancelled", originalPaymentId: OTHER, since: SINCE_F }), NOW_F)).toEqual({
   ```
   with
   ```text
       const refund = { customerId: KEY, amount: "75", refundReason: "supplier_cancelled", originalPaymentId: OTHER, idempotencyKey: SEND };
       expect(parseRefundForm(form(refund))).toEqual({
   ```

   r) replace the line
   ```text
         value: { customerId: KEY, amount: 75, reasonCode: "supplier_cancelled", bookingId: null, originalPaymentId: OTHER, since: SINCE_F },
   ```
   with
   ```text
         value: { customerId: KEY, amount: 75, reasonCode: "supplier_cancelled", bookingId: null, originalPaymentId: OTHER, key: SEND },
   ```

   s) replace the line
   ```text
       expect(parseRefundForm(form({ customerId: KEY, amount: "75", refundReason: "" }), NOW_F)).toEqual({ ok: false });
   ```
   with
   ```text
       expect(parseRefundForm(form({ ...refund, refundReason: "" }))).toEqual({ ok: false });
       expect(parseRefundForm(form({ ...refund, idempotencyKey: "" }))).toEqual({ ok: false });
   ```

   t) replace the line
   ```text
       expect(parseSupplierPaymentForm(form({ supplierId: KEY, amount: "300.25", method: "cash", bookingId: OTHER }), NOW_F)).toEqual({
   ```
   with
   ```text
       const paid = { supplierId: KEY, amount: "300.25", method: "cash", bookingId: OTHER, idempotencyKey: SEND };
       expect(parseSupplierPaymentForm(form(paid), NOW_F)).toEqual({
   ```

   u) replace the line
   ```text
         value: { supplierId: KEY, amount: 300.25, methodCode: "cash", bookingId: OTHER, paidAt: null, reference: null, since: null },
   ```
   with
   ```text
         value: { supplierId: KEY, amount: 300.25, methodCode: "cash", bookingId: OTHER, paidAt: null, reference: null, key: SEND },
   ```

   v) replace the line
   ```text
       expect(parseSupplierPaymentForm(form({ supplierId: KEY, amount: "0", method: "cash" }), NOW_F)).toEqual({ ok: false });
   ```
   with
   ```text
       expect(parseSupplierPaymentForm(form({ ...paid, amount: "0" }), NOW_F)).toEqual({ ok: false });
       expect(parseSupplierPaymentForm(form({ ...paid, idempotencyKey: "" }), NOW_F)).toEqual({ ok: false });
   ```

   The resulting file's Git blob is 5ac81823dc1c46893db4727cfeb230598c241b27.

26. Check whether `apps/web/src/lib/crm-params.ts` contains `* not a real date and time in 2000 to 2100, the hour the clocks skip in spring included. T`; if so record Already Applied when its Git blob is 856b456e830d14406991bc46fb008dd58c9b58f2, and otherwise stop and report. Otherwise make exactly these 2 edits (the time parser: a local time that does not exist is refused), each matched once, and change nothing else:

   a) replace the line
   ```text
    * not a real date and time in 2000 to 2100. The business keeps Cairo time whatever the browser's zone.
   ```
   with
   ```text
    * not a real date and time in 2000 to 2100, the hour the clocks skip in spring included. The business keeps Cairo time
    * whatever the browser's zone.
   ```

   b) replace the line
   ```text
     return zonedInstant(zone, year, month, day, hour, minute).toISOString();
   ```
   with
   ```text
     const at = zonedInstant(zone, year, month, day, hour, minute);
     const shown = at.getTime() + offsetAt(zone, at) * 60_000;
     return shown === Date.UTC(year, month - 1, day, hour, minute) ? at.toISOString() : null;
   ```

   The resulting file's Git blob is 856b456e830d14406991bc46fb008dd58c9b58f2.

27. Check whether `apps/web/src/lib/crm-params.test.ts` contains `it("refuses the hour the Cairo clocks skip in spring, and takes the hours around it", () =`; if so record Already Applied when its Git blob is 56fd1edce277de61192b340fadf4681589114c6f, and otherwise stop and report. Otherwise make exactly this one edit (unit tests of the time parser), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         expect(zonedLocalToIso(bad), bad).toBeNull();
       }
     });
   ```
   insert
   ```text
     it("refuses the hour the Cairo clocks skip in spring, and takes the hours around it", () => {
       expect(zonedLocalToIso("2026-04-23T23:59")).toBe("2026-04-23T21:59:00.000Z");
       expect(zonedLocalToIso("2026-04-24T00:00")).toBeNull();
       expect(zonedLocalToIso("2026-04-24T00:59")).toBeNull();
       expect(zonedLocalToIso("2026-04-24T01:00")).toBe("2026-04-23T22:00:00.000Z");
       expect(zonedLocalToIso("2026-10-29T23:30")).not.toBeNull();
       expect(zonedLocalToIso("2026-10-30T00:00")).toBe("2026-10-29T22:00:00.000Z");
     });
   ```

   The resulting file's Git blob is 56fd1edce277de61192b340fadf4681589114c6f.

28. Check whether `apps/web/src/app/actions/crm.ts` contains `import { isUuid } from "@/lib/crm-params";`; if so record Already Applied when its Git blob is 0c443ee3e63e90c70190f2485ebb115c3f4928ad, and otherwise stop and report. Otherwise make exactly these 24 edits (the record actions), each matched once, and change nothing else:

   a) replace the lines
   ```text
     findOwnBooking,
     findOwnQuotation,
   ```
   with
   ```text
     findOwnBooking,
   ```

   b) replace the lines
   ```text
     findRecentInternalLink,
     findRecentVersion,
   ```
   with
   ```text
     findRecentInternalLink,
   ```

   c) replace the line
   ```text
     getDocumentUploadPath,
   ```
   with
   ```text
     getUpload,
   ```

   d) replace the lines
   ```text
     getTenantCurrency,
     getVersionPath,
   ```
   with
   ```text
     getTenantCurrency,
   ```

   e) immediately after the lines
   ```text
   } from "@/lib/crm";
   import {
   ```
   insert
   ```text
     declaredFile,
   ```

   f) immediately after the line
   ```text
   } from "@/lib/crm-forms";
   ```
   insert
   ```text
   import { isUuid } from "@/lib/crm-params";
   ```

   g) replace the line
   ```text
   export type ClaimState = { error: "none" | "failed" } | undefined;
   ```
   with
   ```text
   export type ClaimState = { error: "unsure" | "none" | "failed" } | undefined;
   ```

   h) replace the line
   ```text
     const same = { conversion_event_type_code: input.typeCode, lead_id: input.leadId };
   ```
   with
   ```text
     const same = { conversion_event_type_code: input.typeCode, lead_id: input.leadId, conversion_value: input.value };
   ```

   i) replace the lines
   ```text
    * currency is the company's, read here as the caller; the number is the database's. Keyless, so a replay since the form
    * opened is found as the caller's own quotation for the same customer and lead, and opens it instead of adding another.
   ```
   with
   ```text
    * currency is the company's, read here as the caller; the number is the database's. The form's key makes one quotation: a
    * repeat opens the first one, also after lines were added to it, and other details under the same key are refused.
   ```

   j) replace the lines
   ```text
     const input = parsed.value;
     const seen = input.since ? await findOwnQuotation({ customerId: input.customerId, leadId: input.leadId, since: input.since }) : null;
     if (seen) return quotationPage(seen, formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   k) immediately after the line
   ```text
       p_valid_until: input.validUntil ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   l) replace the lines
   ```text
     const seen = input.since
       ? await findOwnBooking({ customerId: input.customerId, quotationId: input.quotationId, leadId: input.leadId, since: input.since })
       : null;
   ```
   with
   ```text
     const seen = input.since ? await findOwnBooking({ ...input, since: input.since }) : null;
   ```

   m) replace the lines
   ```text
       const name = { customerId: input.customerId, firstName: input.firstName, familyName: input.familyName };
       passengerId = input.since ? await findPassenger({ ...name, since: input.since }) : null;
   ```
   with
   ```text
       const { firstName, familyName, since } = input;
       passengerId = since ? await findPassenger({ ...input, firstName, familyName, since }) : null;
   ```

   n) replace the lines
   ```text
   /** A storage refusal that only says the object is already there: a resend of an upload that reached storage once. */
   const alreadyStored = (error: { message?: string; statusCode?: string | number } & object) => String(error.statusCode ?? "") === "409" || /already exists/i.test(error.message ?? "");
   ```
   with
   ```text
   /** A form whose file the browser sends itself: a refusal, or the version the file belongs to and the link that takes it. */
   export type FileState = WriteState | { version: string; link: string | null; error?: undefined; values: Record<string, string> };

   /**
    * The version a file belongs to and the link the browser sends it to, made under the caller's own storage rights for that
    * one path. No link when storage gives none, because the file is already there (a stored file is never written twice) or
    * because it did not answer: confirmDocumentFile then says whether the file still has to come.
    */
   async function fileAnswer(supabase: Writer, by: "id" | "document_id", id: string, values: Record<string, string>): Promise<FileState> {
     const upload = await getUpload(by, id);
     if (!upload?.storage_path) return { error: "failed", values };
     const { data } = await supabase.storage.from("documents").createSignedUploadUrl(upload.storage_path);
     return { version: upload.id, link: data?.signedUrl ?? null, values };
   }
   ```

   o) replace the lines
   ```text
    * Upload a document (upload_document, then its file to the private documents bucket at the path the new version names;
    * the storage policies accept an object only there). The table's own replay check is the caller's document_uploaded
    * event for the same type and target since the form was drawn: a resend finds that document and only retries the file,
    * which also repairs a first send whose file did not reach storage. A file the browser kept is never written twice.
   ```
   with
   ```text
    * Upload a document (upload_document): its details first, then a link for its file to the private documents bucket at the
    * path the new version names; the storage policies accept an object only there. The document has no file to open until the
    * browser's file arrived and was confirmed. The key makes one document: a repeat gets the same version back and only sends
    * the file that is still missing.
   ```

   p) replace the line
   ```text
   export async function uploadDocument(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function uploadDocument(_prev: WriteState, formData: FormData): Promise<FileState> {
   ```

   q) replace the lines
   ```text
     const parsed = parseDocumentForm(formData);
     const file = documentFile(formData.get("file"));
   ```
   with
   ```text
     const parsed = parseDocumentForm(formData);
     const file = documentFile(declaredFile(formData));
   ```

   r) replace the lines
   ```text
     const replay = input.since
       ? await findOwnRecentEvent("document_uploaded", input.since, { document_type_code: input.typeCode, link_target_type: input.targetType, link_target_id: input.targetId })
       : null;
     let id = replay;
     if (!id) {
       const { data, error } = await supabase.rpc("upload_document", {
         p_document_type_code: input.typeCode,
         p_title: input.title,
         p_file_name: file.fileName,
         p_file_type_code: file.fileTypeCode,
         p_file_size: file.size,
         p_link_target_type: input.targetType,
         p_link_target_id: input.targetId,
         p_expires_at: input.expiresAt ?? undefined,
         p_is_confidential: input.isConfidential,
       });
       if (error) return { error: writeError(error), values };
       id = data;
     }
     const path = await getDocumentUploadPath(id);
     if (!path) return { error: "failed", values };
     const { error: stored } = await supabase.storage.from("documents").upload(path, file.file, { contentType: file.contentType, upsert: false });
     if (stored && !alreadyStored(stored)) return { error: "failed", values };
     return redirect({ href: "/app/documents", locale: localeOf(formData) });
   ```
   with
   ```text
     const { data, error } = await supabase.rpc("upload_document", {
       p_document_type_code: input.typeCode,
       p_title: input.title,
       p_file_name: file.fileName,
       p_file_type_code: file.fileTypeCode,
       p_file_size: file.size,
       p_link_target_type: input.targetType,
       p_link_target_id: input.targetId,
       p_expires_at: input.expiresAt ?? undefined,
       p_is_confidential: input.isConfidential,
       p_idempotency_key: input.key,
     });
     if (error || !data) return { error: error ? writeError(error) : "failed", values };
     return fileAnswer(supabase, "document_id", data, values);
   ```

   s) replace the lines
   ```text

   const documentPage = (documentId: string, formData: FormData) => redirect({ href: `/app/documents/${documentId}`, locale: localeOf(formData) });

   ```
   with
   ```text

   ```

   t) replace the lines
   ```text
    * A new version of a document (add_document_version, CREATE_DOCUMENT_VERSION), then its file at the path the version
    * names. Keyless, so a resend finds the version of the same file name added since the form opened and only retries the
    * file; a file already stored is never written twice.
   ```
   with
   ```text
    * A new version of a document (add_document_version, CREATE_DOCUMENT_VERSION), then the link for its file. The version
    * before it stays the current one until the new file arrived and was confirmed, so a cut upload never takes a good file away.
   ```

   u) replace the line
   ```text
   export async function addDocumentVersion(_prev: WriteState, formData: FormData): Promise<WriteState> {
   ```
   with
   ```text
   export async function addDocumentVersion(_prev: WriteState, formData: FormData): Promise<FileState> {
   ```

   v) replace the line
   ```text
     const file = documentFile(formData.get("file"));
   ```
   with
   ```text
     const file = documentFile(declaredFile(formData));
   ```

   w) replace the lines
   ```text
     const replay = input.since ? await findRecentVersion(input.documentId, file.fileName, input.since) : null;
     let path = replay?.storage_path ?? null;
     if (!replay) {
       const { data, error } = await supabase.rpc("add_document_version", {
         p_document_id: input.documentId,
         p_file_name: file.fileName,
         p_file_type_code: file.fileTypeCode,
         p_file_size: file.size,
       });
       if (error) return { error: writeError(error), values };
       path = await getVersionPath(data);
     }
     if (!path) return { error: "failed", values };
     const { error: stored } = await supabase.storage.from("documents").upload(path, file.file, { contentType: file.contentType, upsert: false });
     if (stored && !alreadyStored(stored)) return { error: "failed", values };
     return documentPage(input.documentId, formData);
   ```
   with
   ```text
     const { data, error } = await supabase.rpc("add_document_version", {
       p_document_id: input.documentId,
       p_file_name: file.fileName,
       p_file_type_code: file.fileTypeCode,
       p_file_size: file.size,
       p_idempotency_key: input.key,
     });
     if (error || !data) return { error: error ? writeError(error) : "failed", values };
     return fileAnswer(supabase, "id", data, values);
   }

   /**
    * The end of an upload (confirm_document_file): the database looks for the file in storage itself and only then makes the
    * version current. What the browser says about the file is never taken for it; asked again it writes nothing.
    */
   export async function confirmDocumentFile(version: string): Promise<WriteError | null> {
     const supabase = await writer();
     if (!supabase || !isUuid(version)) return "denied";
     const { data, error } = await supabase.rpc("confirm_document_file", { p_version_id: version });
     if (error) return writeError(error);
     return data === "waiting" ? "noFile" : null;
   ```

   x) immediately after the lines
   ```text
     return data === "waiting" ? "noFile" : null;
   }

   ```
   insert
   ```text
   const documentPage = (documentId: string, formData: FormData) => redirect({ href: `/app/documents/${documentId}`, locale: localeOf(formData) });

   ```

   The resulting file's Git blob is 0c443ee3e63e90c70190f2485ebb115c3f4928ad.

29. Check whether `apps/web/src/app/actions/finance.ts` contains `// tenant, the amount against what is owed and the state. A create carries its form's idem`; if so record Already Applied when its Git blob is 81cd2265c8c0b2e3ba8a7c23bd62d8f148758957, and otherwise stop and report. Otherwise make exactly these 10 edits (the finance actions), each matched once, and change nothing else:

   a) replace the lines
   ```text
     financeLinksFit,
     findOwnInvoice,
     findOwnPayment,
     findOwnRefund,
     findOwnSupplierPayment,
   ```
   with
   ```text
     financeLinksFit,
   ```

   b) replace the lines
   ```text
   // tenant, the amount against what is owed and the state. None takes an idempotency key, so a create is replay-checked
   // against the caller's own rows made since the form opened, and a refused move reads the record again (settle). The
   // currency is never the browser's: the company's for an invoice, refund or supplier payment, the invoice's for a payment.
   ```
   with
   ```text
   // tenant, the amount against what is owed and the state. A create carries its form's idempotency key: the database makes
   // one record for a key however often or however close together it arrives, answers a repeat with that record, and refuses
   // the key with other details. A refused move reads the record again (settle). The currency is never the browser's: the
   // company's for an invoice, refund or supplier payment, the invoice's for a payment.
   ```

   c) replace the lines
   ```text
     const input = parsed.value;
     const seen = input.since ? await findOwnInvoice({ customerId: input.customerId, totalAmount: input.totalAmount, since: input.since }) : null;
     if (seen) return page(`/app/invoices/${seen}`, formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   d) immediately after the line
   ```text
       p_due_date: input.dueDate ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   e) replace the lines
   ```text
     const path = `/app/invoices/${input.invoiceId}`;
     if (input.since && (await findOwnPayment({ invoiceId: input.invoiceId, amount: input.amount, since: input.since }))) return page(path, formData);
   ```
   with
   ```text
     const path = `/app/invoices/${input.invoiceId}`;
   ```

   f) immediately after the lines
   ```text
       p_payment_method_code: input.methodCode,
       p_paid_at: input.paidAt ?? undefined,
       p_reference_number: input.reference ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   g) replace the lines
   ```text
     const input = parsed.value;
     const seen = input.since ? await findOwnRefund({ customerId: input.customerId, amount: input.amount, since: input.since }) : null;
     if (seen) return page(`/app/refunds/${seen}`, formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   h) immediately after the line
   ```text
       p_original_payment_id: input.originalPaymentId ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   i) replace the lines
   ```text
     const input = parsed.value;
     if (input.since && (await findOwnSupplierPayment({ supplierId: input.supplierId, amount: input.amount, since: input.since }))) return page("/app/supplier-payments", formData);
   ```
   with
   ```text
     const input = parsed.value;
   ```

   j) immediately after the lines
   ```text
       p_booking_id: input.bookingId ?? undefined,
       p_paid_at: input.paidAt ?? undefined,
       p_reference_number: input.reference ?? undefined,
   ```
   insert
   ```text
       p_idempotency_key: input.key,
   ```

   The resulting file's Git blob is 81cd2265c8c0b2e3ba8a7c23bd62d8f148758957.

30. Check whether `apps/web/src/app/actions/desk.ts` contains `const seen = input.since ? await findOwnCase(table, { ...input, since: input.since }) : nu`; if so record Already Applied when its Git blob is 6cbda52f4f22266760bf3954d6ab43127cd063a9, and otherwise stop and report. Otherwise make exactly this one edit (the service desk actions), each matched once, and change nothing else:

   a) replace the line
   ```text
     const seen = input.since ? await findOwnCase(table, { customerId: input.customerId, title: input.title, since: input.since }) : null;
   ```
   with
   ```text
     const seen = input.since ? await findOwnCase(table, { ...input, since: input.since }) : null;
   ```

   The resulting file's Git blob is 6cbda52f4f22266760bf3954d6ab43127cd063a9.

31. Check whether `apps/web/src/app/actions/admin.ts` contains `type SecurityError = "unsure" | "invalid" | "denied" | "rateLimited" | "noEmail" | "failed`; if so record Already Applied when its Git blob is d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac, and otherwise stop and report. Otherwise make exactly these 2 edits (the administration actions), each matched once, and change nothing else:

   a) replace the lines
   ```text
   type SecurityError = "invalid" | "denied" | "rateLimited" | "noEmail" | "failed";
   export type SecurityState = { error: SecurityError; reason: string } | { done: SecurityAction } | undefined;
   ```
   with
   ```text
   type SecurityError = "unsure" | "invalid" | "denied" | "rateLimited" | "noEmail" | "failed";
   export type SecurityState = { error: SecurityError; values: Record<string, string> } | { done: SecurityAction } | undefined;
   ```

   b) replace the line
   ```text
     const refuse = (error: SecurityError) => ({ error, reason: String(formData.get("reason") ?? "") });
   ```
   with
   ```text
     const refuse = (error: SecurityError) => ({ error, values: echo(formData, ["reason"]) });
   ```

   The resulting file's Git blob is d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac.

32. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `import { useRef, useState } from "react";`; if so record Already Applied when its Git blob is c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749, and otherwise stop and report. Otherwise make exactly these 19 edits (the record forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState, useState } from "react";
   ```
   with
   ```text
   import { useRef, useState } from "react";
   ```

   b) immediately after the line
   ```text
   import { PassportReader } from "@/components/crm/passport-reader";
   ```
   insert
   ```text
   import { typedFields, useActionState } from "@/hooks/use-action-state";
   ```

   c) immediately after the line
   ```text
     claimMembership,
   ```
   insert
   ```text
     confirmDocumentFile,
   ```

   d) immediately after the line
   ```text
     addDocumentVersion,
   ```
   insert
   ```text
     type FileState,
     type WriteState,
   ```

   e) replace the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   with
   ```text
   import { Link, useRouter } from "@/i18n/navigation";
   ```

   f) immediately after the line
   ```text
   import { BATCH_MAX, DOCUMENT_ACCEPT, isPilgrimage } from "@/lib/crm-forms";
   ```
   insert
   ```text
   import { fileIdentity, sendFile } from "@/lib/send-file";
   ```

   g) replace the line
   ```text
   type BulkReport = { error?: BulkResult["error"]; done: number; refused: (BulkResult["refused"][number] & { title: string })[] };
   ```
   with
   ```text
   type BulkReport = { error: NonNullable<BulkResult["error"]> } | { error?: undefined; done: number; refused: (BulkResult["refused"][number] & { title: string })[] };
   ```

   h) replace the lines
   ```text
       const result = await send(data);
       return { ...result, refused: result.refused.map((r) => ({ ...r, title: rows.find((row) => row.id === r.id)?.title ?? "" })) };
   ```
   with
   ```text
       const { error, ...result } = await send(data);
       return error ? { error } : { ...result, refused: result.refused.map((r) => ({ ...r, title: rows.find((row) => row.id === r.id)?.title ?? "" })) };
   ```

   i) replace the lines
   ```text
    * company's and the number the database's; the browser sends only the customer, the lead and the validity date. It
    * carries `since`, so a resend finds the quotation this user already made for them and opens it.
   ```
   with
   ```text
    * company's and the number the database's; the browser sends only the customer, the lead, the validity date and the
    * form's key, under which the database makes one quotation.
   ```

   j) replace the line
   ```text
   export function QuotationForm({ since, customer, lead, currency }: { since: string; customer: { id: string; full_name: string }; lead: { id: string; title: string } | null; currency: string | null }) {
   ```
   with
   ```text
   export function QuotationForm({ idempotencyKey, customer, lead, currency }: { idempotencyKey: string; customer: { id: string; full_name: string }; lead: { id: string; title: string } | null; currency: string | null }) {
   ```

   k) replace the lines
   ```text
     const [state, action, pending] = useActionState(createQuotation, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
     const [state, action, pending] = useActionState(createQuotation, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   l) immediately after the lines
   ```text
             ) : null}
           </div>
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
   /**
    * A form with a document's file. The app gets the file's name, type and size and answers with a link; the browser then
    * sends the file there itself, because a host takes a request of about 4.5 MB at most and a document may have 10 MB. The
    * document changes only when the database has seen the file. Each chosen file has its own key, the first one the page's:
    * the same file sent again continues the same upload, and another file is another upload.
    */
   function useFileForm(idempotencyKey: string, save: (prev: WriteState, data: FormData) => Promise<FileState>, done: () => void) {
     const keys = useRef(new Map<string, string>());
     return useActionState(async (prev: WriteState, data: FormData): Promise<WriteState> => {
       const file = data.get("file");
       data.delete("file");
       if (!(file instanceof File)) return { error: "invalid", values: {} };
       const chosen = await fileIdentity(file).catch(() => null);
       if (!chosen) return { error: "failed", values: typedFields(data) };
       const key = keys.current.get(chosen) ?? (keys.current.size === 0 ? idempotencyKey : crypto.randomUUID());
       keys.current.set(chosen, key);
       data.set("idempotencyKey", key);
       data.set("fileName", file.name);
       data.set("fileType", file.type);
       data.set("fileSize", String(file.size));
       const next = await save(prev, data);
       if (!next || !("version" in next)) return next;
       if (next.link) await sendFile(next.link, file);
       const refused = await confirmDocumentFile(next.version);
       if (refused) return { error: refused, values: next.values };
       done();
       return undefined;
     }, undefined);
   }

   ```

   m) replace the lines
   ```text
    * type list is only the types placed on that kind; the database refuses any other. A file the browser sends again after
    * the document went through is matched to that document and only its file is retried.
   ```
   with
   ```text
    * type list is only the types placed on that kind; the database refuses any other.
   ```

   n) replace the line
   ```text
   export function DocumentForm({ since, options }: { since: string; options: DocumentFormOptions }) {
   ```
   with
   ```text
   export function DocumentForm({ idempotencyKey, options }: { idempotencyKey: string; options: DocumentFormOptions }) {
   ```

   o) replace the line
   ```text
     const [state, action, pending] = useActionState(uploadDocument, undefined);
   ```
   with
   ```text
     const router = useRouter();
     const [state, action, pending] = useFileForm(idempotencyKey, uploadDocument, () => router.push("/app/documents"));
   ```

   p) replace the lines
   ```text
     const [state, action, pending] = useFileForm(idempotencyKey, uploadDocument, () => router.push("/app/documents"));
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
     const [state, action, pending] = useFileForm(idempotencyKey, uploadDocument, () => router.push("/app/documents"));
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className="surface p-4">
         <input type="hidden" name="locale" value={locale} />
   ```

   q) replace the lines
   ```text
   /** A new version of a document's file (add_document_version); the page keys it on its start, so one form is one version. */
   export function DocumentVersionForm({ documentId, since }: { documentId: string; since: string }) {
   ```
   with
   ```text
   /** A new version of a document's file (add_document_version); the page draws it again with a new key after each version. */
   export function DocumentVersionForm({ documentId, idempotencyKey }: { documentId: string; idempotencyKey: string }) {
   ```

   r) replace the line
   ```text
     const [state, action, pending] = useActionState(addDocumentVersion, undefined);
   ```
   with
   ```text
     const router = useRouter();
     const [state, action, pending] = useFileForm(idempotencyKey, addDocumentVersion, () => router.refresh());
   ```

   s) replace the lines
   ```text
         <form action={action} aria-label={t("addVersion")}>
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
         <form action={action} aria-label={t("addVersion")}>
           <input type="hidden" name="locale" value={locale} />
   ```

   The resulting file's Git blob is c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749.

33. Check whether `apps/web/src/components/crm/finance-forms.tsx` contains `import { useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 843ee7d3b131708f9390db162e920456e9ede610, and otherwise stop and report. Otherwise make exactly these 11 edits (the finance forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   b) replace the lines
   ```text
   // signed-in user; the currency is never the browser's (the action reads the company's, or the invoice's), and a keyless
   // create carries `since` (when the page was read) so a resend finds what the first made.
   ```
   with
   ```text
   // signed-in user; the currency is never the browser's (the action reads the company's, or the invoice's), and a create
   // carries the key its page made, under which the database makes one record.
   ```

   c) replace the line
   ```text
   export function InvoiceForm({ since, customer, bookings, currency }: { since: string; customer: Party; bookings: BookingChoice[]; currency: string }) {
   ```
   with
   ```text
   export function InvoiceForm({ idempotencyKey, customer, bookings, currency }: { idempotencyKey: string; customer: Party; bookings: BookingChoice[]; currency: string }) {
   ```

   d) replace the lines
   ```text
     const [state, action, pending] = useActionState(createInvoice, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className={FORM}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
     const [state, action, pending] = useActionState(createInvoice, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className={FORM}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   e) replace the line
   ```text
   export function PaymentForm({ invoiceId, since, currency, methods }: { invoiceId: string; since: string; currency: string; methods: string[] }) {
   ```
   with
   ```text
   export function PaymentForm({ invoiceId, idempotencyKey, currency, methods }: { invoiceId: string; idempotencyKey: string; currency: string; methods: string[] }) {
   ```

   f) replace the lines
   ```text
       <form action={action} aria-label={t("pay")} className={FORM} data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
       <form action={action} aria-label={t("pay")} className={FORM} data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   g) replace the line
   ```text
     since,
   ```
   with
   ```text
     idempotencyKey,
   ```

   h) replace the line
   ```text
     since: string;
   ```
   with
   ```text
     idempotencyKey: string;
   ```

   i) replace the lines
   ```text
     const [state, action, pending] = useActionState(recordRefund, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className={FORM}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
     const [state, action, pending] = useActionState(recordRefund, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className={FORM}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   j) replace the line
   ```text
   export function SupplierPaymentForm({ since, suppliers, methods, currency }: { since: string; suppliers: { id: string; name: string }[]; methods: string[]; currency: string }) {
   ```
   with
   ```text
   export function SupplierPaymentForm({ idempotencyKey, suppliers, methods, currency }: { idempotencyKey: string; suppliers: { id: string; name: string }[]; methods: string[]; currency: string }) {
   ```

   k) replace the line
   ```text
         <input type="hidden" name="since" value={since} />
   ```
   with
   ```text
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
   ```

   The resulting file's Git blob is 843ee7d3b131708f9390db162e920456e9ede610.

34. Check whether `apps/web/src/components/crm/booking-money-forms.tsx` contains `import { useState } from "react";`; if so record Already Applied when its Git blob is 6d8ffe2dc3a6f90ab9e3a1f285c6760bab77f829, and otherwise stop and report. Otherwise make exactly these 2 edits (the booking money forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState, useState } from "react";
   ```
   with
   ```text
   import { useState } from "react";
   ```

   b) immediately after the line
   ```text
   import { Input } from "@/components/ui/input";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   The resulting file's Git blob is 6d8ffe2dc3a6f90ab9e3a1f285c6760bab77f829.

35. Check whether `apps/web/src/components/crm/desk-forms.tsx` contains `import { useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 0f63135b1d33dd179f2340f6edfd710fb86c1ed8, and otherwise stop and report. Otherwise make exactly these 2 edits (the service desk forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useLocale, useTranslations } from "next-intl";
   ```

   b) immediately after the line
   ```text
   import { useLabels } from "@/components/crm/labels";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   The resulting file's Git blob is 0f63135b1d33dd179f2340f6edfd710fb86c1ed8.

36. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `import { useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 429a5b0acf45da27fb8e5c7e50f9c45ede1b4523, and otherwise stop and report. Otherwise make exactly these 2 edits (the administration forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   b) replace the line
   ```text
             <ReasonField id={`${action}-reason`} label={t("securityReason")} hint={t("securityReasonHint")} value={state && "error" in state ? state.reason : undefined} />
   ```
   with
   ```text
             <ReasonField id={`${action}-reason`} label={t("securityReason")} hint={t("securityReasonHint")} value={state && "error" in state ? state.values.reason : undefined} />
   ```

   The resulting file's Git blob is 429a5b0acf45da27fb8e5c7e50f9c45ede1b4523.

37. Check whether `apps/web/src/components/crm/feature-forms.tsx` contains `import { type FormEvent, type ReactNode, useState } from "react";`; if so record Already Applied when its Git blob is cc598a0ea22abfeb383a4f40321cba565de32e19, and otherwise stop and report. Otherwise make exactly these 2 edits (the feature switch forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type FormEvent, type ReactNode, useActionState, useState } from "react";
   ```
   with
   ```text
   import { type FormEvent, type ReactNode, useState } from "react";
   ```

   b) immediately after the line
   ```text
   import { Input } from "@/components/ui/input";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   The resulting file's Git blob is cc598a0ea22abfeb383a4f40321cba565de32e19.

38. Check whether `apps/web/src/components/crm/list-forms.tsx` contains `import { useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 8ed914ec725bbddc71341a111a11e14b7990c7cf, and otherwise stop and report. Otherwise make exactly these 2 edits (the list forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useTranslations } from "next-intl";
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useTranslations } from "next-intl";
   ```

   b) immediately after the line
   ```text
   import { Input } from "@/components/ui/input";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   The resulting file's Git blob is 8ed914ec725bbddc71341a111a11e14b7990c7cf.

39. Check whether `apps/web/src/components/crm/segment-forms.tsx` contains `import { useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 68eb51e8c5a3d0bfb5424b06bfd09f46c2d689ab, and otherwise stop and report. Otherwise make exactly these 3 edits (the segment forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   ```
   with
   ```text
   import { useLocale, useTranslations } from "next-intl";
   ```

   b) immediately after the line
   ```text
   import { Input } from "@/components/ui/input";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   c) replace the line
   ```text
     const list = (sent: string | undefined, saved: (string | number)[] = []) => (sent === undefined ? saved.map(String) : sent.split(","));
   ```
   with
   ```text
     const list = (sent: string | undefined, saved: (string | number)[] = []) => (v ? (sent ?? "").split(",") : saved.map(String));
   ```

   The resulting file's Git blob is 68eb51e8c5a3d0bfb5424b06bfd09f46c2d689ab.

40. Check whether `apps/web/src/components/crm/settings-forms.tsx` contains `import { type ReactNode } from "react";`; if so record Already Applied when its Git blob is 1be05f045e432926946d105582e6dd5c4f08b264, and otherwise stop and report. Otherwise make exactly these 4 edits (the settings forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type ReactNode, useActionState } from "react";
   ```
   with
   ```text
   import { type ReactNode } from "react";
   ```

   b) immediately after the line
   ```text
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   ```
   insert
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```

   c) immediately after the lines
   ```text
     const [state, action, pending] = useActionState(saveReminders, undefined);
     const hydrated = useHydrated();
   ```
   insert
   ```text
     const sent = state?.error === "unsure" ? (state.values.kind ?? "").split(",") : null;
   ```

   d) replace the line
   ```text
               <input type="checkbox" name="kind" value={kind} defaultChecked={on} className={TICK} />
   ```
   with
   ```text
               <input type="checkbox" name="kind" value={kind} defaultChecked={sent ? sent.includes(kind) : on} className={TICK} />
   ```

   The resulting file's Git blob is 1be05f045e432926946d105582e6dd5c4f08b264.

41. Check whether `apps/web/src/app/[locale]/app/documents/page.tsx` contains `{d("notReceived")}`; if so record Already Applied when its Git blob is 651fdd4caed105715c3b0a1aa0159d3a79a511fa, and otherwise stop and report. Otherwise make exactly this one edit (the document list), each matched once, and change nothing else:

   a) replace the lines
   ```text
                               {size ? ` · ${size}` : ""}
                             </Detail>
                           ) : null}
   ```
   with
   ```text
                               {size ? ` · ${size}` : ""}
                             </Detail>
                           ) : (
                             <Detail icon={FileText} label={d("file")}>
                               {d("notReceived")}
                             </Detail>
                           )}
   ```

   The resulting file's Git blob is 651fdd4caed105715c3b0a1aa0159d3a79a511fa.

42. Check whether `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is 9740870ba0f24a2f9ec457c49a6b001ab649cd4c, and otherwise stop and report. Otherwise make exactly these 3 edits (the document page), each matched once, and change nothing else:

   a) replace the line
   ```text
     const since = new Date().toISOString();
   ```
   with
   ```text
     const idempotencyKey = crypto.randomUUID();
   ```

   b) immediately after the line
   ```text
                       {v.is_current ? <span className={`${badge} bg-mod/10 text-foreground`}>{d("current")}</span> : null}
   ```
   insert
   ```text
                       {v.awaiting_file ? <span className={`${badge} text-muted-foreground`}>{d("notReceived")}</span> : null}
   ```

   c) replace the line
   ```text
             {mayAddVersion ? <DocumentVersionForm key={since} documentId={doc.id} since={since} /> : null}
   ```
   with
   ```text
             {mayAddVersion ? <DocumentVersionForm key={idempotencyKey} documentId={doc.id} idempotencyKey={idempotencyKey} /> : null}
   ```

   The resulting file's Git blob is 9740870ba0f24a2f9ec457c49a6b001ab649cd4c.

43. Check whether `apps/web/src/app/[locale]/app/documents/new/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is 404286cee2a99face828f8ad82317cb0f862f1d3, and otherwise stop and report. Otherwise make exactly these 2 edits (the new document page), each matched once, and change nothing else:

   a) replace the line
   ```text
     const since = new Date().toISOString();
   ```
   with
   ```text
     const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
               <DocumentForm key={`${target}-${since}`} since={since} options={{ target, types: options.types, choices: options.choices, selected }} />
   ```
   with
   ```text
               <DocumentForm key={`${target}-${idempotencyKey}`} idempotencyKey={idempotencyKey} options={{ target, types: options.types, choices: options.choices, selected }} />
   ```

   The resulting file's Git blob is 404286cee2a99face828f8ad82317cb0f862f1d3.

44. Check whether `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is 66e810d6d35326f9d4600104a3c2c042b6b2d4d6, and otherwise stop and report. Otherwise make exactly these 2 edits (the invoice page), each matched once, and change nothing else:

   a) replace the line
   ```text
     const since = new Date().toISOString();
   ```
   with
   ```text
     const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
             <PaymentForm key={since} invoiceId={invoice.id} since={since} currency={currency} methods={options.methods} />
   ```
   with
   ```text
             <PaymentForm key={idempotencyKey} invoiceId={invoice.id} idempotencyKey={idempotencyKey} currency={currency} methods={options.methods} />
   ```

   The resulting file's Git blob is 66e810d6d35326f9d4600104a3c2c042b6b2d4d6.

45. Check whether `apps/web/src/app/[locale]/app/invoices/new/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is d603af12da919652b457ead91339a729e63a1539, and otherwise stop and report. Otherwise make exactly these 2 edits (the new invoice page), each matched once, and change nothing else:

   a) replace the line
   ```text
       const since = new Date().toISOString();
   ```
   with
   ```text
       const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
             <InvoiceForm key={since} since={since} customer={parties.customer} bookings={parties.bookings} currency={options.currency ?? ""} />
   ```
   with
   ```text
             <InvoiceForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} bookings={parties.bookings} currency={options.currency ?? ""} />
   ```

   The resulting file's Git blob is d603af12da919652b457ead91339a729e63a1539.

46. Check whether `apps/web/src/app/[locale]/app/quotations/new/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is db0354cc3357354bc515eb36a04bfaea40314ab8, and otherwise stop and report. Otherwise make exactly these 2 edits (the new quotation page), each matched once, and change nothing else:

   a) replace the line
   ```text
       const since = new Date().toISOString();
   ```
   with
   ```text
       const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
             <QuotationForm key={since} since={since} customer={parties.customer} lead={parties.lead} currency={options.currency} />
   ```
   with
   ```text
             <QuotationForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} lead={parties.lead} currency={options.currency} />
   ```

   The resulting file's Git blob is db0354cc3357354bc515eb36a04bfaea40314ab8.

47. Check whether `apps/web/src/app/[locale]/app/refunds/new/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is a18a0da4f25ea52fa449600919f15ce20136853b, and otherwise stop and report. Otherwise make exactly these 2 edits (the new refund page), each matched once, and change nothing else:

   a) replace the line
   ```text
       const since = new Date().toISOString();
   ```
   with
   ```text
       const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
             <RefundForm key={since} since={since} customer={parties.customer} bookings={parties.bookings} payments={parties.payments} reasons={options.refundReasons} currency={options.currency ?? ""} />
   ```
   with
   ```text
             <RefundForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} bookings={parties.bookings} payments={parties.payments} reasons={options.refundReasons} currency={options.currency ?? ""} />
   ```

   The resulting file's Git blob is a18a0da4f25ea52fa449600919f15ce20136853b.

48. Check whether `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` contains `const idempotencyKey = crypto.randomUUID();`; if so record Already Applied when its Git blob is 94f78f596568af5825a7b8f7188653e0da367140, and otherwise stop and report. Otherwise make exactly these 2 edits (the new supplier payment page), each matched once, and change nothing else:

   a) replace the line
   ```text
     const since = new Date().toISOString();
   ```
   with
   ```text
     const idempotencyKey = crypto.randomUUID();
   ```

   b) replace the line
   ```text
           <SupplierPaymentForm key={since} since={since} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} />
   ```
   with
   ```text
           <SupplierPaymentForm key={idempotencyKey} idempotencyKey={idempotencyKey} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} />
   ```

   The resulting file's Git blob is 94f78f596568af5825a7b8f7188653e0da367140.

49. Check whether `apps/web/next.config.ts` contains `// The app talks only to its own server; the browser reaches Supabase for two things, a co`; if so record Already Applied when its Git blob is d9d6c5d22711e26189398980935ad15e6de620e4, and otherwise stop and report. Otherwise make exactly these 3 edits (the response headers and the largest post), each matched once, and change nothing else:

   a) replace the lines
   ```text
   // The app talks only to its own server; the browser reaches Supabase for one thing, a company's logo by its signed
   // address. Static on purpose: a nonce would switch partial prerendering off (Next's Content Security Policy guide), so
   // inline scripts and styles stay allowed and every other origin is refused. 'wasm-unsafe-eval' is for the passport
   // reader, which runs in the browser from the app's own files; data: is for the two-step sign-in picture.
   ```
   with
   ```text
   // The app talks only to its own server; the browser reaches Supabase for two things, a company's logo and a document's
   // file on its way in, each by a signed address, and may send only to the address such a file has. Static on purpose: a
   // nonce would switch partial prerendering off (Next's Content Security Policy guide), so inline scripts and styles stay
   // allowed and every other origin is refused. 'wasm-unsafe-eval' is for the passport reader, which runs in the browser from
   // the app's own files; data: is for the two-step sign-in picture.
   const storage = process.env.SUPABASE_URL ? ` ${new URL(process.env.SUPABASE_URL).origin}` : "";
   ```

   b) replace the lines
   ```text
     `img-src 'self' data: blob:${process.env.SUPABASE_URL ? ` ${new URL(process.env.SUPABASE_URL).origin}` : ""}`,
     `connect-src 'self'${development ? " ws:" : ""}`,
   ```
   with
   ```text
     `img-src 'self' data: blob:${storage}`,
     `connect-src 'self'${storage && `${storage}/storage/v1/object/upload/sign/documents/`}${development ? " ws:" : ""}`,
   ```

   c) replace the lines
   ```text
     // A document upload is one Server Action post of at most 10 MiB (the documents bucket's limit) plus the multipart
     // overhead; the proxy buffers the same body (serverActions.bodySizeLimit, proxyClientMaxBodySize; both default lower).
     experimental: {
       serverActions: { bodySizeLimit: "11mb" },
       proxyClientMaxBodySize: "11mb",
     },
   ```
   with
   ```text
     // The largest post is a CSV import: 1 MiB (lib/csv) plus the multipart overhead, just over the default of 1 MB. A
     // document's file never passes through the app, so every post stays under a host's own limit of about 4.5 MB.
     experimental: { serverActions: { bodySizeLimit: "2mb" } },
   ```

   The resulting file's Git blob is d9d6c5d22711e26189398980935ad15e6de620e4.

50. Check whether `apps/web/messages/en.json` contains `"unsure": "No answer came back, so we do not know whether this was saved. Send it again wi`; if so record Already Applied when its Git blob is 5627d49ada31d60ca0fec940716fbe9f514212e3, and otherwise stop and report. Otherwise make exactly these 5 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "error": {
   ```
   insert
   ```text
           "unsure": "No answer came back, so we do not know whether this was saved. Send it again without changing it: it will not be saved twice.",
   ```

   b) immediately after the line
   ```text
           "conflict": "This form was already sent with different values. Reload the page to start a new one.",
   ```
   insert
   ```text
           "noFile": "The details are saved, but the file did not arrive. Choose the same file and send it again; nothing is added twice.",
   ```

   c) immediately after the lines
   ```text
       "status": "Status",
       "active": "Active",
   ```
   insert
   ```text
       "notReceived": "File not received yet",
   ```

   d) replace the line
   ```text
       "body": "This page could not be loaded. Your data is unchanged; try again.",
   ```
   with
   ```text
       "body": "This page could not be loaded. If you were saving something, check whether it was saved before you send it again.",
   ```

   e) immediately after the line
   ```text
       "securityError": {
   ```
   insert
   ```text
         "unsure": "No answer came back, so we do not know whether this was done. Check the member's account, then do it again if it was not.",
   ```

   The resulting file's Git blob is 5627d49ada31d60ca0fec940716fbe9f514212e3.

51. Check whether `apps/web/messages/ar.json` contains `"unsure": "لم يصل رد، فلا نعرف هل حُفظ هذا أم لا. أرسله مرة أخرى دون أي تغيير، ولن يُحفظ م`; if so record Already Applied when its Git blob is c9806655da1b180ac6dc68cc8ca8e3d08b0095d2, and otherwise stop and report. Otherwise make exactly these 5 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "error": {
   ```
   insert
   ```text
           "unsure": "لم يصل رد، فلا نعرف هل حُفظ هذا أم لا. أرسله مرة أخرى دون أي تغيير، ولن يُحفظ مرتين.",
   ```

   b) immediately after the line
   ```text
           "conflict": "أُرسل هذا النموذج من قبل بقيم مختلفة. أعد تحميل الصفحة لبدء نموذج جديد.",
   ```
   insert
   ```text
           "noFile": "حُفظت البيانات، لكن الملف لم يصل. اختر الملف نفسه وأرسله مرة أخرى، ولن يُضاف شيء مرتين.",
   ```

   c) immediately after the lines
   ```text
       "status": "الحالة",
       "active": "نشط",
   ```
   insert
   ```text
       "notReceived": "لم يصل الملف بعد",
   ```

   d) replace the line
   ```text
       "body": "تعذر تحميل هذه الصفحة. بياناتك لم تتغير؛ حاول مرة أخرى.",
   ```
   with
   ```text
       "body": "تعذر تحميل هذه الصفحة. إذا كنت تحفظ شيئًا، فتحقق هل حُفظ قبل إرساله مرة أخرى.",
   ```

   e) immediately after the line
   ```text
       "securityError": {
   ```
   insert
   ```text
         "unsure": "لم يصل رد، فلا نعرف هل تم هذا أم لا. راجع حساب العضو، ثم كرره إن لم يكن قد تم.",
   ```

   The resulting file's Git blob is c9806655da1b180ac6dc68cc8ca8e3d08b0095d2.

52. Check whether `apps/web/e2e/support.ts` contains `storeFile: (path: string, bytes: Buffer, type: string) =>`; if so record Already Applied when its Git blob is d904d90cb76bcf205c2e11c1717dc4b66091692c, and otherwise stop and report. Otherwise make exactly this one edit (the shared helper of the browser tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       get: (path: string) => request.get(`${url}/rest/v1/${path}`, { headers }),
   ```
   insert
   ```text
       uploadLink: (path: string) => request.post(`${url}/storage/v1/object/upload/sign/documents/${path}`, { headers, data: {} }),
       storeFile: (path: string, bytes: Buffer, type: string) =>
         request.post(`${url}/storage/v1/object/documents/${path}`, { headers: { ...headers, "content-type": type }, data: bytes }),
   ```

   The resulting file's Git blob is d904d90cb76bcf205c2e11c1717dc4b66091692c.

53. Check whether `apps/web/e2e/staff.ts` contains `export async function loseAnswer(page: Page, press: () => Promise<void>) {`; if so record Already Applied when its Git blob is ddefa27f7b5191a3c0d4745f45597694ba30e35c, and otherwise stop and report. Otherwise make exactly this one edit (the staff helper of the browser tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return (request: APIRequestContext) => request.post(url, { headers: { ...keep, connection: "close" }, data: body ?? undefined, maxRedirects: 0 });
   }

   ```
   insert
   ```text
   /** `press` sends a form; the server does its work, but the answer never reaches the page, as when a phone loses its signal. */
   export async function loseAnswer(page: Page, press: () => Promise<void>) {
     let lost = 0;
     await page.route("**/*", async (route, request) => {
       if (request.method() !== "POST" || !request.headers()["next-action"]) return route.continue();
       await route.fetch({ maxRedirects: 0 });
       lost += 1;
       return route.abort("connectionreset");
     });
     await press();
     await expect.poll(() => lost).toBe(1);
     await page.unroute("**/*");
   }

   ```

   The resulting file's Git blob is ddefa27f7b5191a3c0d4745f45597694ba30e35c.

54. Check whether `apps/web/e2e/finance.spec.ts` contains `import { as, capture, count, loseAnswer, SINAI, sql, tokenOf, unique } from "./staff";`; if so record Already Applied when its Git blob is 0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b, and otherwise stop and report. Otherwise make exactly these 2 edits (browser tests of the money forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, SINAI, sql, tokenOf, unique } from "./staff";
   ```
   with
   ```text
   import { as, capture, count, loseAnswer, SINAI, sql, tokenOf, unique } from "./staff";
   ```

   b) immediately after the lines
   ```text
     await expect(page.getByRole("heading", { name: ar.Invoices.payments })).toBeVisible();
     await expectAccessible(page);
   ```
   insert
   ```text

     // Two forms open at once with the same sum and one other detail apart are two records. Each form's first send saves,
     // four sends of it at once still save one, and sending it again later adds none.
     const otherBooking = await ok(
       await db.rpc("create_booking", { p_customer_id: customerId, p_title: unique("Luxor cruise"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
     );
     const twoForms = async (path: string, form: string, button: string, fields: Record<string, string>, differs: [string, string, string], made: string, kept: string) => {
       const [field, ...answers] = differs;
       const before = count(made);
       const sends = [];
       for (const answer of answers) {
         await page.goto(path);
         const open = page.getByRole("form", { name: form });
         for (const [id, value] of Object.entries({ ...fields, [field]: answer })) {
           const input = open.locator(`#${id}`);
           if (await input.evaluate((el) => el.tagName === "SELECT")) await input.selectOption(value);
           else await input.fill(value);
         }
         sends.push(await capture(page, () => open.getByRole("button", { name: button, exact: true }).click()));
       }
       for (const [n, send] of sends.entries()) {
         const answers = await Promise.all(Array.from({ length: 4 }, () => send(page.request)));
         expect(answers.map((a) => a.status() < 400)).toEqual(Array(4).fill(true));
         expect.soft(count(made) - before, `${path}: ${field}, form ${n + 1}`).toBe(n + 1);
       }
       for (const send of sends) expect((await send(page.request)).status()).toBeLessThan(400);
       expect.soft(count(made) - before, `${path}: ${field}, sent again`).toBe(2);
       // The two records hold what each form said.
       expect.soft(sql(made.replace("count(*)", `string_agg((${kept})::text, ' ' order by created_at)`)).split(" ").slice(-2), `${path}: ${field}, as saved`).toEqual(answers);
     };
     const pays = `select count(*) from public.payments where payment_direction_code = 'supplier_payment' and supplier_id = '${supplierId}'`;
     const pay3 = { supplierId, amount: "410", method: "cash", reference: "" };
     await twoForms("/en/app/supplier-payments/new", P.new, P.create, pay3, ["reference", "SP-A", "SP-B"], pays, "reference_number");
     await twoForms("/en/app/supplier-payments/new", P.new, P.create, { ...pay3, amount: "420" }, ["method", "cash", "bank_transfer"], pays, "payment_method_code");
     await twoForms("/en/app/supplier-payments/new", P.new, P.create, { ...pay3, amount: "430" }, ["paidAt", "2026-12-01T10:00", "2026-12-08T10:00"], pays, `to_char(paid_at at time zone 'Africa/Cairo', 'YYYY-MM-DD"T"HH24:MI')`);
     const invoices = `select count(*) from public.invoices where customer_id = '${customerId}'`;
     await twoForms(`/en/app/invoices/new?customer=${customerId}`, I.new, I.create, { totalAmount: "700" }, ["bookingId", bookingId, otherBooking], invoices, "booking_id");
     const refunds = `select count(*) from public.refunds where customer_id = '${customerId}'`;
     await twoForms(`/en/app/refunds/new?customer=${customerId}`, R.new, R.create, { amount: "50", refundReason: "price_difference" }, ["bookingId", bookingId, otherBooking], refunds, "booking_id");
     const owed = sql(`select id from public.invoices where customer_id = '${customerId}' and booking_id = '${bookingId}' and total_amount = 700`);
     const cashier = api(request, await tokenOf(page.context()));
     expect((await cashier.rpc("issue_invoice", { p_invoice_id: owed, p_reason: "Sent to the customer" })).status()).toBeLessThan(300);
     const allocated = `select count(*) from public.payment_allocations where invoice_id = '${owed}'`;
     await twoForms(`/en/app/invoices/${owed}`, I.pay, I.pay, { amount: "150", method: "bank_transfer" }, ["reference", "TRX-1", "TRX-2"], allocated, "select p.reference_number from public.payments p where p.id = payment_id");

     // The payment is saved but its answer is lost: the form keeps what was typed, and the same send again adds no second one.
     const before = count(pays);
     const saved = () => sql(`select id || ' ' || amount::int || ' ' || payment_method_code from public.payments where supplier_id = '${supplierId}' order by created_at desc limit 1`);
     await page.goto("/en/app/supplier-payments/new");
     const paying = page.getByRole("form", { name: P.new });
     await paying.locator("#supplierId").selectOption(supplierId);
     await paying.locator("#amount").fill("440");
     await paying.locator("#method").selectOption("cash");
     const send = () => paying.getByRole("button", { name: P.create, exact: true }).click();
     await loseAnswer(page, send);
     await expect(paying.getByText(C.write.error.unsure)).toBeVisible();
     await expect(paying.locator("#supplierId")).toHaveValue(supplierId);
     await expect(paying.locator("#amount")).toHaveValue("440");
     await expect(paying.locator("#method")).toHaveValue("cash");
     expect(count(pays) - before).toBe(1);
     const first = saved();
     expect(first).toMatch(/ 440 cash$/);
     await send();
     await expect(page).not.toHaveURL(/\/new$/);
     expect(count(pays) - before).toBe(1);
     expect(saved()).toBe(first);

     // A page left open over a release sends an action the server no longer knows: nothing is saved, and the page says it
     // failed instead of asking for the same send again, which could never work.
     await page.goto("/en/app/supplier-payments/new");
     await paying.locator("#supplierId").selectOption(supplierId);
     await paying.locator("#amount").fill("450");
     await paying.locator("#method").selectOption("cash");
     await page.route("**/supplier-payments/new", (route, sent) =>
       sent.method() === "POST" ? route.continue({ headers: { ...sent.headers(), "next-action": "0".repeat(42) } }) : route.continue(),
     );
     await send();
     await expect(page.getByRole("heading", { name: en.Error.title })).toBeVisible();
     expect(count(pays) - before).toBe(1);
     await page.unroute("**/supplier-payments/new");
     await page.getByRole("button", { name: en.Error.retry }).click();
     await expect(paying.locator("#amount")).toBeVisible();
   ```

   The resulting file's Git blob is 0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b.

55. Check whether `apps/web/e2e/calendar.spec.ts` contains `// upload form keeps it) with its file stored, plus one whose file never arrived. Each tes`; if so record Already Applied when its Git blob is 217808ad8e2c72e6b02b94db19b64d292ce78dd3, and otherwise stop and report. Otherwise make exactly these 5 edits (the browser test of the calendar), each matched once, and change nothing else:

   a) replace the line
   ```text
   // upload form keeps it). Each test cancels or archives what it made.
   ```
   with
   ```text
   // upload form keeps it) with its file stored, plus one whose file never arrived. Each test cancels or archives what it made.
   ```

   b) replace the lines
   ```text
     const documentId = await ok(
       await db.rpc("upload_document", {
         p_document_type_code: "contract",
         p_title: title,
         p_file_name: "contract.pdf",
         p_file_type_code: "pdf",
         p_file_size: 1024,
         p_link_target_type: "booking",
         p_link_target_id: bookingId,
         p_expires_at: `${month}-20T23:59:59Z`,
         p_is_confidential: false,
       }),
     );
   ```
   with
   ```text
     const file = Buffer.from("%PDF-1.4\n% contract\n%%EOF\n");
     const contract = async (name: string) =>
       ok(
         await db.rpc("upload_document", {
           p_document_type_code: "contract",
           p_title: name,
           p_file_name: "contract.pdf",
           p_file_type_code: "pdf",
           p_file_size: file.length,
           p_link_target_type: "booking",
           p_link_target_id: bookingId,
           p_expires_at: `${month}-20T23:59:59Z`,
           p_is_confidential: false,
         }),
       );
     const documentId = await contract(title);
     const [versionId, path] = sql(`select id || ' ' || storage_path from public.document_versions where document_id = '${documentId}'`).split(" ");
     const stored = await db.storeFile(path, file, "application/pdf");
     expect(stored.status(), await stored.text()).toBe(200);
     expect(await ok(await db.rpc("confirm_document_file", { p_version_id: versionId }))).toBe("current");
     const waitingTitle = unique("Contract without its file");
     const waitingId = await contract(waitingTitle);
   ```

   c) replace the line
   ```text
       await db.rpc("archive_document", { p_document_id: documentId, p_reason: "e2e cleanup" });
   ```
   with
   ```text
       for (const id of [documentId, waitingId]) await db.rpc("archive_document", { p_document_id: id, p_reason: "e2e cleanup" });
   ```

   d) replace the line
   ```text
     return { title, leadId, bookingId, documentId, reference, due, cleanup };
   ```
   with
   ```text
     return { title, waitingTitle, leadId, bookingId, documentId, reference, due, cleanup };
   ```

   e) immediately after the line
   ```text
     await expect(entry("20", "expiry")).toHaveAttribute("href", `/en/app/documents/${made.documentId}`);
   ```
   insert
   ```text
     // An upload whose file has not arrived is not yet a document to act on, so its expiry is not on the calendar.
     await expect(page.getByTestId("calendar-entry").filter({ hasText: made.waitingTitle })).toHaveCount(0);
   ```

   The resulting file's Git blob is 217808ad8e2c72e6b02b94db19b64d292ce78dd3.

56. Check whether `apps/web/e2e/documents.spec.ts` contains `import type { BrowserContext, Page } from "@playwright/test";`; if so record Already Applied when its Git blob is 8a111573eecf870234e3a29d4b4d493b38fed068, and otherwise stop and report. Otherwise make exactly these 14 edits (browser tests of documents and cut uploads), each matched once, and change nothing else:

   a) replace the line
   ```text
   import type { Page } from "@playwright/test";
   ```
   with
   ```text
   import type { BrowserContext, Page } from "@playwright/test";
   ```

   b) replace the lines
   ```text
   import { as, capture, count, sql, unique, writeError } from "./staff";
   import { expectAccessible } from "./support";
   ```
   with
   ```text
   import { as, capture, count, sell, SINAI, sql, tokenOf, unfold, unique, writeError } from "./staff";
   import { api, expectAccessible, readSession } from "./support";
   ```

   c) immediately after the line
   ```text
     );
   ```
   insert
   ```text
   /** A document's versions, first to last: its file name, then whether it is the one people open, still waits for its file, or was replaced. */
   const versions = (title: string) =>
     sql(
       `select string_agg(v.file_name || ':' || case when v.awaiting_file then 'waiting' when v.is_current then 'current' else 'earlier' end, ' ' order by v.version_number) from public.document_versions v join public.documents d on d.id = v.document_id where d.title = '${title}'`,
     );
   const STORAGE = "**/storage/v1/object/upload/sign/**";
   /** Cuts the connection each time a file is on its way to storage. */
   const cutUploads = (page: Page) => page.route(STORAGE, (route) => (route.request().method() === "PUT" ? route.abort() : route.continue()));
   ```

   d) immediately after the lines
   ```text
     throw new Error(`"${title}" is not in the ${days}-day view`);
   }

   ```
   insert
   ```text
   /** Signs the manager in; on a new database the company first gets a booking, for a document to belong to. */
   async function manager(page: Page) {
     await as(page, "manager");
     if (count(`select count(*) from public.bookings where branch_id = '${SINAI.branch}' and not is_archived`) === 0) await sell(api(page.request, await tokenOf(page.context())));
   }

   ```

   e) replace the lines
   ```text
   test("a manager uploads a document once per send, sees it in the expiry views, and downloads it by a signed link", async ({ page }) => {
     test.setTimeout(90_000);
     await as(page, "manager");
   ```
   with
   ```text
   test("a manager uploads a document once per send, sees it in the expiry views, and downloads it by a signed link", async ({ page }) => {
     test.setTimeout(90_000);
     await manager(page);
   ```

   f) replace the line
   ```text
     // The form's own post, sent twice more after the browser's send was stopped: one document, one stored file.
   ```
   with
   ```text
     // The form's own post, stopped in the browser and then sent four times at once: one document, and a link for its file.
   ```

   g) replace the line
   ```text
     for (let i = 0; i < 2; i++) expect((await upload(page.request)).status()).toBeLessThan(400);
   ```
   with
   ```text
     const sent = await Promise.all(Array.from({ length: 4 }, () => upload(page.request)));
     expect(sent.map((s) => s.status() < 400)).toEqual(Array(4).fill(true));
     const answer = await sent[0].text();
   ```

   h) immediately after the line
   ```text
     expect(titled(title)).toBe(1);
   ```
   insert
   ```text
     expect(stored(title)).toBe(0);
     // Until the file arrives there is nothing to open: the list says so, and nobody can declare it arrived.
     const id = sql(`select id from public.documents where title = '${title}'`);
     const db = api(page.request, await tokenOf(page.context()));
     const confirm = async () => (await db.rpc("confirm_document_file", { p_version_id: sql(`select id from public.document_versions where document_id = '${id}'`) })).json();
     expect(await confirm()).toBe("waiting");
     expect(versions(title)).toBe("contract.pdf:waiting");
     const waiting = await page.context().newPage();
     await waiting.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
     await expect(waiting.getByTestId("document-row").filter({ hasText: title })).toContainText(D.notReceived);
     await waiting.close();
     // The link takes a file of the bucket's own kinds and size, once; only then does the document have a file to open.
     const link = /https?:[^"\\]+\/object\/upload\/sign\/documents\/[^"\\]+/.exec(answer)![0];
     const put = async (type: string, data: Buffer) => (await page.request.put(link, { headers: { "content-type": type }, data })).status();
     expect(await put("text/html", Buffer.from("<p>not a document</p>"))).toBeGreaterThanOrEqual(400);
     expect(await put("application/pdf", Buffer.alloc(10 * 1024 * 1024 + 1))).toBeGreaterThanOrEqual(400);
     expect(stored(title)).toBe(0);
     expect(await put("application/pdf", pdf("contract.pdf").buffer)).toBe(200);
     expect(await put("application/pdf", pdf("another.pdf").buffer)).toBeGreaterThanOrEqual(400);
   ```

   i) immediately after the line
   ```text
     expect(stored(title)).toBe(1);
   ```
   insert
   ```text
     expect(await confirm()).toBe("current");
     expect((await upload(page.request)).status()).toBeLessThan(400);
     expect([titled(title), versions(title)]).toEqual([1, "contract.pdf:current"]);
   ```

   j) replace the lines
   ```text
     // The download is a redirect to a signed link on the private bucket, with the original file name.
     const id = sql(`select id from public.documents where title = '${title}'`);
   ```
   with
   ```text
     // The download is a redirect to a signed link on the private bucket, with the original file name.
   ```

   k) immediately after the lines
   ```text
     expect((await body.body()).toString()).toContain("contract.pdf");
   });

   ```
   insert
   ```text
   test("a large file goes straight to storage, and one that a cut connection stopped is sent again to the same document", async ({ page, browser }) => {
     test.setTimeout(120_000);
     await manager(page);
     // What the app's own server is sent: a host refuses a request over about 4.5 MB, so a document's file is never in one.
     let largest = 0;
     page.on("request", (request) => {
       if (request.method() === "POST" && new URL(request.url()).origin === new URL(page.url()).origin) largest = Math.max(largest, request.postDataBuffer()?.length ?? 0);
     });
     const big = (name: string) => ({ ...pdf(name), buffer: Buffer.concat([pdf(name).buffer, Buffer.alloc(9 * 1024 * 1024, 32)]) });
     const form = await bookingForm(page);
     const title = unique("Scanned contract");
     await form.locator("#file").setInputFiles(big("scan.pdf"));
     await form.locator("#documentType").selectOption("contract");
     await form.locator("#title").fill(title);

     // The connection is cut while the file is on its way: the form says so and keeps what was typed.
     await cutUploads(page);
     await form.getByRole("button", { name: D.upload }).click();
     await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
     await expect(form.locator("#title")).toHaveValue(title);
     expect([titled(title), stored(title), versions(title)]).toEqual([1, 0, "scan.pdf:waiting"]);
     await page.unroute(STORAGE);

     // The place now waits for its file. Storage gives a link to it only to someone who may read the document.
     const path = sql(`select v.storage_path from public.document_versions v join public.documents d on d.id = v.document_id where d.title = '${title}'`);
     const linkFor = async (context: BrowserContext) => api(page.request, (await readSession(context)).session.access_token).uploadLink(path);
     expect((await linkFor(page.context())).status()).toBe(200);
     const stranger = await browser.newContext();
     await as(await stranger.newPage(), "other");
     const refused = await linkFor(stranger);
     expect(refused.status()).toBeGreaterThanOrEqual(400);
     expect(await refused.text()).toContain("row-level security");
     await stranger.close();

     // Until then only the member who started it has it in the documents list.
     const lists = async (viewer: Page) => {
       await viewer.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
       await expect(viewer.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
       return viewer.getByTestId("document-row").filter({ hasText: title }).count();
     };
     const colleague = await (await browser.newContext()).newPage();
     await as(colleague, "steward");
     const mine = await page.context().newPage();
     expect([await lists(mine), await lists(colleague)]).toEqual([1, 0]);
     await mine.close();

     await form.locator("#file").setInputFiles(big("scan.pdf"));
     await form.getByRole("button", { name: D.upload }).click();
     await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 30_000 });
     expect([titled(title), stored(title), versions(title)]).toEqual([1, 1, "scan.pdf:current"]);
     expect(await lists(colleague)).toBe(1);
     await colleague.context().close();
     const size = `select (o.metadata->>'size')::int from storage.objects o join public.document_versions v on v.storage_path = o.name join public.documents d on d.id = v.document_id where d.title = '${title}' order by v.uploaded_at desc limit 1`;
     expect(count(size)).toBe(big("scan.pdf").buffer.length);

     // A new version's file takes the same way. Cut on its way, it leaves the file people open where it was.
     const id = sql(`select id from public.documents where title = '${title}'`);
     await page.goto(`/en/app/documents/${id}`);
     const version = await unfold(page, D.addVersion);
     const add = async () => {
       await version.locator("#version-file").setInputFiles(big("scan-signed.pdf"));
       await version.getByRole("button", { name: D.addVersion }).click();
     };
     await cutUploads(page);
     await add();
     await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
     expect(versions(title)).toBe("scan.pdf:current scan-signed.pdf:waiting");
     const other = await page.context().newPage();
     await other.goto(`/en/app/documents/${id}`);
     await expect(other.getByTestId("document-version").filter({ hasText: "scan-signed.pdf" })).toContainText(D.notReceived);
     const open = await page.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 });
     expect(open.headers().location).toContain("download=scan.pdf");
     await other.close();
     await page.unroute(STORAGE);

     // The same file sent again completes the same version; the page then lists both.
     await add();
     await expect(page.getByTestId("document-version")).toHaveCount(2, { timeout: 30_000 });
     await expect.poll(() => versions(title)).toBe("scan.pdf:earlier scan-signed.pdf:current");
     expect(stored(title)).toBe(2);
     expect(count(size)).toBe(big("scan-signed.pdf").buffer.length);
     expect(largest).toBeGreaterThan(0);
     expect(largest).toBeLessThan(100_000);
   });

   test("another file is another document: from a second open form, and on a second try", async ({ page }) => {
     await manager(page);
     const title = unique("Contract page");
     const fill = async (form: Awaited<ReturnType<typeof bookingForm>>, name: string) => {
       await form.locator("#file").setInputFiles(pdf(name));
       await form.locator("#documentType").selectOption("contract");
       await form.locator("#title").fill(title);
       await form.getByRole("button", { name: D.upload }).click();
     };
     const files = () => sql(`select string_agg(v.file_name, ',' order by v.file_name) from public.document_versions v join public.documents d on d.id = v.document_id join storage.objects o on o.name = v.storage_path where d.title = '${title}'`);

     // Two forms for the same booking, both open before either is sent.
     const second = await page.context().newPage();
     const [one, two] = [await bookingForm(page), await bookingForm(second)];
     await fill(one, "page-1.pdf");
     await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
     await fill(two, "page-2.pdf");
     await expect(second).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
     await second.close();
     expect(files()).toBe("page-1.pdf,page-2.pdf");

     // A file that did not arrive, then a different one: the second is kept under its own name.
     await cutUploads(page);
     const form = await bookingForm(page);
     await fill(form, "page-3-blurred.pdf");
     await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
     await page.unroute(STORAGE);
     await fill(form, "page-3.pdf");
     await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
     expect(files()).toBe("page-1.pdf,page-2.pdf,page-3.pdf");
   });

   test("a file that arrived counts even when its answer is lost, and a changed detail is refused, not answered with the old document", async ({ page }) => {
     await manager(page);
     const title = unique("Lost receipt");
     const form = await bookingForm(page);
     const send = () => form.getByRole("button", { name: D.upload }).click();
     await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
     await form.locator("#documentType").selectOption("contract");
     await form.locator("#title").fill(title);

     // Sent with one detail, then with another on the same form: the first stays as it was and the form says why.
     await cutUploads(page);
     await send();
     await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
     await page.unroute(STORAGE);
     await form.locator("#title").fill(`${title} changed`);
     await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
     await send();
     await expect(writeError(page)).toContainText(en.Crm.write.error.conflict);
     expect([titled(title), titled(`${title} changed`), stored(title)]).toEqual([1, 0, 0]);

     // Storage keeps the file, but its answer never reaches the page: the database is asked, so the send still counts.
     let arrived = 0;
     await page.route(STORAGE, async (route) => {
       if (route.request().method() !== "PUT") return route.continue();
       await route.fetch();
       arrived += 1;
       return route.abort("connectionreset");
     });
     await form.locator("#title").fill(title);
     await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
     await send();
     await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
     expect(arrived).toBe(1);
     expect([titled(title), stored(title), versions(title)]).toEqual([1, 1, "receipt.pdf:current"]);
   });

   ```

   l) replace the lines
   ```text
   test("a file the app does not accept is refused and leaves no document", async ({ page }) => {
     await as(page, "manager");
   ```
   with
   ```text
   test("a file the app does not accept is refused and leaves no document", async ({ page }) => {
     await manager(page);
   ```

   m) replace the lines
   ```text
     test.setTimeout(90_000);
     await as(page, "manager");
   ```
   with
   ```text
     test.setTimeout(90_000);
     await manager(page);
   ```

   n) replace the lines
   ```text
   test("ar: the documents list and the upload form render right to left and are accessible", async ({ page }) => {
     await as(page, "manager");
   ```
   with
   ```text
   test("ar: the documents list and the upload form render right to left and are accessible", async ({ page }) => {
     await manager(page);
   ```

   The resulting file's Git blob is 8a111573eecf870234e3a29d4b4d493b38fed068.

57. Check whether `apps/web/e2e/quotations.spec.ts` contains `test("quotation forms open at once each make their quotation, and one sent twice makes one`; if so record Already Applied when its Git blob is 9b9d867996ece4b385cd0752c35bb9369c92cfa4, and otherwise stop and report. Otherwise make exactly this one edit (browser tests of quotations), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await page.goto(`/en/app/customers/${customerId}`);
     await expect(page.getByRole("region", { name: Q.title }).getByTestId("quotation-row")).toHaveCount(1);
   });

   ```
   insert
   ```text
   test("quotation forms open at once each make their quotation, and one sent twice makes one", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const customerId = await newCustomer(db, unique("Nadia Fouad"));
     const sends: Awaited<ReturnType<typeof capture>>[] = [];
     const [may, june] = ["1 May 2031 UTC", "1 Jun 2031 UTC"].map((day) => new Date(day).toISOString().slice(0, 10));
     for (const lastDay of [may, june, may]) {
       await page.goto(`/en/app/quotations/new?customer=${customerId}`);
       const form = page.getByRole("form", { name: Q.new });
       await form.locator("#validUntil").fill(lastDay);
       sends.push(await capture(page, () => form.getByRole("button", { name: Q.create }).click()));
     }
     // Three sends at once, then one more.
     const again = async (send: (typeof sends)[number]) => {
       const answers = await Promise.all(Array.from({ length: 3 }, () => send(page.request)));
       for (const answer of [...answers, await send(page.request)]) expect(answer.status()).toBeLessThan(400);
     };
     const [first, longer, secondOption] = sends;
     await again(first);
     expect(quotationsOf(customerId)).toBe(1);
     const id = quotationOf(customerId);
     await again(longer);
     expect(sql(`select string_agg((valid_until at time zone 'Africa/Cairo')::date::text, ' ' order by valid_until) from public.quotations where customer_id = '${customerId}'`)).toBe(`${may} ${june}`);

     // The first form sent again after its quotation was priced still adds none; a third form with the same last day is another option.
     const priced = await db.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: "hotel", p_quantity: 1, p_unit_price: 1500 });
     expect(priced.status(), await priced.text()).toBe(200);
     await again(first);
     expect(quotationsOf(customerId)).toBe(2);
     await again(secondOption);
     expect(quotationsOf(customerId)).toBe(3);
     expect(itemsOf(id)).toBe(1);
   });

   ```

   The resulting file's Git blob is 9b9d867996ece4b385cd0752c35bb9369c92cfa4.

58. Check whether `apps/web/e2e/bookings.spec.ts` contains `test("two booking forms open at once make two bookings, and two equal services and two nam`; if so record Already Applied when its Git blob is 609314331c45ac119fc2ec0aeb918a17c13258f4, and otherwise stop and report. Otherwise make exactly this one edit (browser tests of bookings), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   const cancel = (db: ReturnType<typeof api>, id: string) => db.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "e2e cleanup" });

   ```
   insert
   ```text
   test("two booking forms open at once make two bookings, and two equal services and two namesakes stay two", async ({ page, browser, request }) => {
     const manager = await browser.newContext();
     await as(await manager.newPage(), "manager");
     const supplier = await api(request, await tokenOf(manager)).rpc("create_supplier", { p_name: unique("Marina Hotels"), p_supplier_type_code: "general_supplier" });
     expect(supplier.status()).toBe(200);
     const supplierId = (await supplier.json()) as string;
     await manager.close();

     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const customerId = await newCustomer(db, unique("Hala Samir"));
     const sendBoth = async (sends: Awaited<ReturnType<typeof capture>>[]) => {
       for (const send of [...sends, ...sends]) expect((await send(page.request)).status()).toBeLessThan(400);
     };

     const trips = [];
     for (const title of ["Family week", "Honeymoon"]) {
       await page.goto(`/en/app/bookings/new?customer=${customerId}`);
       const form = page.getByRole("form", { name: B.new });
       await form.locator("#title").fill(title);
       trips.push(await capture(page, () => form.getByRole("button", { name: B.create }).click()));
     }
     await sendBoth(trips);
     expect.soft(sql(`select string_agg(title, ',' order by title) from public.bookings where customer_id = '${customerId}'`)).toBe("Family week,Honeymoon");

     const id = sql(`select id from public.bookings where customer_id = '${customerId}' and title = 'Family week'`);
     const services = [];
     for (const chosen of ["", supplierId]) {
       await page.goto(`/en/app/bookings/${id}`);
       const items = page.getByRole("form", { name: B.addItem });
       await items.locator("#serviceType").selectOption("hotel");
       await items.locator("#supplier").selectOption(chosen);
       await items.locator("#costAmount").fill("4000");
       await items.locator("#sellingAmount").fill("5250.75");
       services.push(await capture(page, () => items.getByRole("button", { name: B.addItem }).click()));
     }
     await sendBoth(services);
     expect.soft(itemsOf(id)).toBe(2);

     // A grandfather and a grandson of one name: two travellers, each with his own birth date and passport.
     const item = sql(`select id from public.booking_items where booking_id = '${id}' order by created_at limit 1`);
     const namesakes = [];
     for (const [birthDate, passport] of [["1948-02-03", "A10000001"], ["2011-05-06", "A20000002"]]) {
       await page.goto(`/en/app/bookings/${id}`);
       const line = page.getByTestId("booking-item").filter({ has: page.locator(`[id="${item}-firstName"]`) });
       await line.locator("summary", { hasText: B.addTraveller }).click();
       const traveller = line.getByRole("form", { name: B.addTraveller });
       await traveller.locator(`[id="${item}-firstName"]`).fill("Mahmoud");
       await traveller.locator(`[id="${item}-familyName"]`).fill("Samir");
       await traveller.locator(`[id="${item}-birthDate"]`).fill(birthDate);
       await traveller.locator(`[id="${item}-passportNumber"]`).fill(passport);
       namesakes.push(await capture(page, () => traveller.getByRole("button", { name: B.addTraveller }).click()));
     }
     await sendBoth(namesakes);
     expect(sql(`select string_agg(passport_number, ',' order by passport_number) from public.passengers where customer_id = '${customerId}'`)).toBe("A10000001,A20000002");
     expect(count(`select count(*) from public.booking_item_passengers where booking_item_id = '${item}'`)).toBe(2);
   });

   ```

   The resulting file's Git blob is 609314331c45ac119fc2ec0aeb918a17c13258f4.

59. Check whether `apps/web/e2e/service-desk.spec.ts` contains `test("two cases of one title filed from two open forms stay two, and the longest Arabic me`; if so record Already Applied when its Git blob is 7348445094ee61e0fb48a4fd961f1785283bec1a, and otherwise stop and report. Otherwise make exactly this one edit (browser tests of the service desk), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return (await response.json()) as string;
   }

   ```
   insert
   ```text
   test("two cases of one title filed from two open forms stay two, and the longest Arabic message goes once per send", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const customerId = await newCustomer(db, unique("Rania Adel"));
     const long = "رحلة شرم الشيخ ".repeat(400).slice(0, 3999) + "م";
     for (const [path, form, button, table] of [
       ["service-requests", R.new, R.create, "service_requests"],
       ["complaints", C.new, C.create, "complaints"],
     ] as const) {
       const sends = [];
       for (const description of ["The outbound flight.", long]) {
         await page.goto(`/en/app/${path}/new?customer=${customerId}`);
         const open = page.getByRole("form", { name: form });
         await open.locator("#title").fill("Late departure");
         await open.locator("#kind").selectOption({ index: 1 });
         await open.locator("#description").fill(description);
         sends.push(await capture(page, () => open.getByRole("button", { name: button }).click()));
       }
       for (const send of [...sends, ...sends]) expect.soft((await send(page.request)).status(), path).toBeLessThan(400);
       expect.soft(count(`select count(*) from public.${table} where customer_id = '${customerId}'`), path).toBe(2);
     }

     const talk = await made(await db.rpc("start_conversation", { p_channel_code: "whatsapp", p_customer_id: customerId }));
     await page.goto(`/en/app/conversations/${talk}`);
     const composer = page.getByRole("form", { name: V.send });
     await composer.locator("#body").fill(long);
     const send = await capture(page, () => composer.getByRole("button", { name: V.send }).click());
     for (let i = 0; i < 2; i++) expect.soft((await send(page.request)).status(), "long message").toBeLessThan(400);
     expect(sql(`select count(*) || ':' || max(length(message_text)) from public.conversation_messages where conversation_id = '${talk}'`)).toBe("1:4000");
   });

   ```

   The resulting file's Git blob is 7348445094ee61e0fb48a4fd961f1785283bec1a.

60. Check whether `apps/web/e2e/marketing.spec.ts` contains `// The same kind with a value, from a second form opened before the first was sent: a conv`; if so record Already Applied when its Git blob is 826bd45c2aaf7aa9f2d1df37aff0abf9b66a0c18, and otherwise stop and report. Otherwise make exactly these 2 edits (browser tests of marketing), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     const record = await capture(page, () => form.getByRole("button", { name: M.record }).click());
   ```
   insert
   ```text
     // The same kind with a value, from a second form opened before the first was sent: a conversion of its own, sent at the end.
     await page.reload();
     await page.locator("#conversionValue").fill("750");
     const valued = await capture(page, () => form.getByRole("button", { name: M.record }).click());
   ```

   b) immediately after the line
   ```text
     await expect(listed).toContainText(M.delivery.none);
   ```
   insert
   ```text

     for (let i = 0; i < 2; i++) expect((await valued(page.request)).status()).toBeLessThan(400);
     expect(sql(`select string_agg(coalesce(trim_scale(conversion_value)::text, '-'), ' ' order by conversion_value) from public.offline_conversions where lead_id = '${leadId}'`)).toBe("750 -");
   ```

   The resulting file's Git blob is 826bd45c2aaf7aa9f2d1df37aff0abf9b66a0c18.

61. Check whether `apps/web/e2e/company.spec.ts` contains `import { as, loseAnswer, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from ".`; if so record Already Applied when its Git blob is 91096afc48a1ed3f4a07a4204e622c3f4c8c9ccb, and otherwise stop and report. Otherwise make exactly these 5 edits (browser tests of the company pages), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { as, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   ```
   with
   ```text
   import { as, loseAnswer, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   ```

   b) replace the line
   ```text
     await edit.getByRole("button", { name: S.save, exact: true }).click();
   ```
   with
   ```text
     // Every tick stays when the answer is lost, so sending it again saves the same group.
     const months = edit.locator('input[name="month"]');
     for (const month of [0, 4]) await months.nth(month).check();
     const save = () => edit.getByRole("button", { name: S.save, exact: true }).click();
     await loseAnswer(page, save);
     await expect(edit.getByText(en.Crm.write.error.unsure)).toBeVisible();
     for (const month of [0, 4]) await expect(months.nth(month)).toBeChecked();
     await expect(months.nth(1)).not.toBeChecked();
     await save();
   ```

   c) replace the line
   ```text
     await expect.poll(() => sql(`select count(*) from public.documents where title = '${picture}'`)).toBe("1");
   ```
   with
   ```text
     // The list opens once the picture itself has reached storage.
     await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
     expect(sql(`select count(*) from public.documents where title = '${picture}'`)).toBe("1");
   ```

   d) immediately after the line
   ```text
     const kind = reminders.getByLabel(S.reminder.ticketing_deadline);
   ```
   insert
   ```text
     // On first, whatever an earlier run left, so switching it off is a real change.
     await kind.check();
     await reminders.getByRole("button").click();
     await expect(reminders.getByTestId("settings-saved")).toHaveText(S.saved);
   ```

   e) immediately after the line
   ```text
     await kind.uncheck();
   ```
   insert
   ```text
     // The first answer is lost: the choice stays as it was made, and sending it again settles it.
     await loseAnswer(page, () => reminders.getByRole("button").click());
     await expect(reminders.getByText(en.Crm.write.error.unsure)).toBeVisible();
     await expect(kind).not.toBeChecked();
   ```

   The resulting file's Git blob is 91096afc48a1ed3f4a07a4204e622c3f4c8c9ccb.

62. Check whether `apps/web/e2e/stewards.spec.ts` contains `/** The name of the file people open: the document's current version. */`; if so record Already Applied when its Git blob is 0229bfff32fe55e2d9fa2501893330ba10087948, and otherwise stop and report. Otherwise make exactly these 4 edits (browser tests of the stewards), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   const versions = (id: string) => count(`select count(*) from public.document_versions where document_id = '${id}'`);
   ```
   insert
   ```text
   /** The name of the file people open: the document's current version. */
   const current = (id: string) =>
     sql(`select v.file_name from public.documents d join public.document_versions v on v.id = d.current_version_id where d.id = '${id}'`);
   ```

   b) replace the line
   ```text
     // The version form's own post, stopped and sent twice more: one new version, and it is the current one.
   ```
   with
   ```text
     // The version form's own post, stopped and sent twice by the test: one new version. Its file goes from the page to
     // storage only after an answered post, so the version waits and the first file stays the one people open.
   ```

   c) replace the lines
   ```text
     await form.locator("#version-file").setInputFiles(pdf("contract-signed.pdf"));
     const send = await capture(page, () => form.getByRole("button", { name: D.addVersion }).click());
   ```
   with
   ```text
     const add = async () => {
       await form.locator("#version-file").setInputFiles(pdf("contract-signed.pdf"));
       await form.getByRole("button", { name: D.addVersion }).click();
     };
     const send = await capture(page, add);
   ```

   d) replace the lines
   ```text
     expect(versions(id)).toBe(2);
     expect(sql(`select v.file_name from public.documents d join public.document_versions v on v.id = d.current_version_id where d.id = '${id}'`)).toBe("contract-signed.pdf");
   ```
   with
   ```text
     expect([versions(id), current(id)]).toEqual([2, "contract.pdf"]);
     // The page never saw an answer and says so. The same file sent again from it is the same version, and now the current
     // one; the first post sent once more after that changes nothing.
     await expect(writeError(page)).toContainText(en.Crm.write.error.unsure);
     await add();
     await expect.poll(() => current(id), { timeout: 20_000 }).toBe("contract-signed.pdf");
     expect((await send(page.request)).status()).toBeLessThan(400);
     expect([versions(id), current(id)]).toEqual([2, "contract-signed.pdf"]);
   ```

   The resulting file's Git blob is 0229bfff32fe55e2d9fa2501893330ba10087948.

63. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `| p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint, p_idem.`; if so record Already Applied when its Git blob is e2bbf57efb553347a8acf12b91b38cf78d5ad46a, and otherwise stop and report. Otherwise make exactly these 4 edits (the generated API contract), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `add_document_version` | p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint | `uuid` | invoker | CREATE_DOCUMENT_VERSION | document_versions | document_versions, documents | 4 | yes |
   ```
   with
   ```text
   | `add_document_version` | p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint, p_idem... | `uuid` | invoker | CREATE_DOCUMENT_VERSION | document_versions | - | 4 | yes |
   ```

   b) immediately after the line
   ```text
   | `cancellation_settlement` | p_booking_id uuid | `TABLE(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric, cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric, agency_result numeric)` | invoker | - | - | - | 1 | -- |
   ```
   insert
   ```text
   | `confirm_document_file` | p_version_id uuid | `text` | invoker | - | - | document_versions | 3 | yes |
   ```

   c) replace the line
   ```text
   | `upload_document` | p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_lin... | `uuid` | invoker | UPLOAD_DOCUMENT | document_links, document_versions, documents | documents | 8 | yes |
   ```
   with
   ```text
   | `upload_document` | p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_lin... | `uuid` | invoker | UPLOAD_DOCUMENT | document_links, document_versions, documents | - | 8 | yes |
   ```

   d) replace the line
   ```text
   **129 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **130 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```

   The resulting file's Git blob is e2bbf57efb553347a8acf12b91b38cf78d5ad46a.

64. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-28 (CRM SPEC-378: DOC-12 found and fixed, DC-2 extended to seven mor`; if so record Already Applied when its Git blob is 6674f34aa22a1d6dac5d96871dba8c050bbbdad0, and otherwise stop and report. Otherwise make exactly these 3 edits (the gap register: DOC-12 closed, DC-2 extended), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377: USR-8, OPS-8 and BOOK-15 found and fixed; migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231.)
   ```
   with
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378: DOC-12 found and fixed, DC-2 extended to seven more writes; migrations `20261226100000` and `20261226110000`, guard test 257.)

   Previously: 2026-12-25 (CRM SPEC-377: USR-8, OPS-8 and BOOK-15 found and fixed; migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231.)
   ```

   b) replace the line
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`) for the client writes that exist; extended 2026-12-01 (CRM SPEC-350, `20261201100000`).** `public.create_lead`, `public.record_lead_interaction`, `public.create_task`, `public.create_customer`, `public.add_customer_note` and `public.record_customer_consent` take `p_idempotency_key uuid default null` as their last argument: a replayed key returns the first result and writes nothing, and a key reused with another operation or request is refused (22023). The remaining rule and its trigger are in the detail block. Guard: `199_a_client_write_is_applied_once_test.sql`, `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` and the race runs in the FE-3 sandbox record | — | cert-2026-07 | 07-10 | 12-01 |
   ```
   with
   ```text
   | DC-2 | write-idempotency keys on mutating RPCs | correctness | High | R | 1 | A | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`) for the client writes that exist; extended 2026-12-01 (CRM SPEC-350, `20261201100000`) and 2026-12-28 (CRM SPEC-378, `20261226110000`: `create_invoice`, `record_payment`, `record_supplier_payment`, `record_refund`, `create_quotation`, `upload_document`, `add_document_version`).** `public.create_lead`, `public.record_lead_interaction`, `public.create_task`, `public.create_customer`, `public.add_customer_note` and `public.record_customer_consent` take `p_idempotency_key uuid default null` as their last argument: a replayed key returns the first result and writes nothing, and a key reused with another operation or request is refused (22023). The remaining rule and its trigger are in the detail block. Guard: `199_a_client_write_is_applied_once_test.sql`, `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` `257_money_and_documents_are_written_once_test.sql` and the race runs in the FE-3 sandbox record | — | cert-2026-07 | 07-10 | 12-28 |
   ```

   c) immediately after the line
   ```text
   | DOC-11 | **A document created at the table door records no `document_uploaded`, while `app.upload_document` records the same act** | audit completeness · observability | Low | R | 6 | — | 📋 | **OPEN — found by the SPEC-335 re-sweep of `documents` and `quotations` (the gate's `GATE-EVAL` row), deliberately not repaired.** MEASURED at `676df3e`, rolled back: an `employee` at aal2 uploaded a document through `app.upload_document`, which recorded `document_uploaded` and `document_linked`, and inserted another at the table door, which recorded no event. Its creator is server-derived and it carries no file until a recorded version is added. **Low, and the bound is measured:** the only readers of these events are `app.customer_timeline` and `app.lead_timeline`, so the loss is timeline completeness. CAMP-4's and BRANCH-2's shape; it joins their registry row at `ENABLE-SURFACE-WORKFLOW`. The door's caller-writable `created_at` is STAMP-1. `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN and fails when it is repaired. | — | SPEC-335-the-exit-evidence-gaps-are-pinned-and-the-re-sweep-registered | 11-23 | 11-23 |
   ```
   insert
   ```text
   | DOC-12 | **A document could be published with no file behind it, and an interrupted new version hid the good one** | data integrity · operations | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-28 (CRM SPEC-378, `20261226100000`).** `upload_document` and `add_document_version` made the new version current before its file had reached storage, so a dropped connection left a document that opened nothing, or replaced a working file with none. Repair: a version waits (`document_versions.awaiting_file`) and a CHECK keeps a waiting version from being current; `app.confirm_document_file` makes it current only when `storage.objects` holds a file of the declared size and type, only for the member who started the upload, while they still hold the right and can still read the document; only that member may store the file, and nobody else reads it before it is confirmed. A member's own table write cannot publish a version, two uploads started together take two numbers, the retention clock starts at confirmation, and a document whose first file has not arrived stays out of the expiry list, the agenda, the reminders and the financial documents. No stored row changes. Guard: `257_money_and_documents_are_written_once_test.sql`. | — | SPEC-378-large-documents-two-open-forms-and-a-lost-answer | 12-28 | 12-28 |
   ```

   The resulting file's Git blob is 6674f34aa22a1d6dac5d96871dba8c050bbbdad0.

65. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-28 (CRM SPEC-378:`; if so record Already Applied when its Git blob is bd62e3d8a990f0e97d97de4944c6100de6124bac, and otherwise stop and report. Otherwise make exactly these 2 edits (the surface disposition), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377: `users` and `booking_items` keep their dispositions and gain USR-8 and BOOK-15, proved by tests 223 and 230.)
   ```
   with
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378: `documents`, `document_versions` and `idempotency_keys` keep their dispositions and gain DOC-12 and the wider DC-2, proved by test 257.)

   Previously: 2026-12-25 (CRM SPEC-377: `users` and `booking_items` keep their dispositions and gain USR-8 and BOOK-15, proved by tests 223 and 230.)
   ```

   b) replace the lines
   ```text
   | `document_versions` | **AUDITED** | ADVERSARIAL | `SPEC-231-document-version-clock-and-object` | DOC-7, DOC-8 | `135_document_version_clock_and_object_test.sql` proves that an `employee` holding CREATE_DOCUMENT_VERSION but not MANAGE_TENANT_SETTINGS, who sees both of the owner's versions and cannot touch the ten-year retention policy, is refused backdating the owner's superseded version and forward-dating a due one (the identity freeze), that a version it inserts is born at the server's clock, and that nothing of the tenant becomes a destruction candidate; that a platform-aged version is still claimed under the policy, the session-less path still writes the clock and adding a version still demotes the current one; that `storage_path` is unique and a second row on one key is refused `23505`; and that another tenant's version cannot be reached. An installed/restored pre-repair trigger and dropped index let the backdate make the owner's version claimable and a second row land on one key. Swept and classified as non-defects: `file_name`, `file_type_code` and `file_size` stay editable by an actor who can already add a version, as SPEC-216 ruled for a title, and nothing server-side reads them; a disagreement between `is_current` and the document's pointer only keeps a version longer (retention fails closed at claim and at resolve) and clears on the next version; both doors accept CREATE_DOCUMENT_VERSION at `aal1`, so step-up is not this surface's control; a direct INSERT emits no `document_version_created`, CAMP-4's shape, and nothing outside the event registry reads it; the parent document's type, hold, pointer and archive state, the retention policy and the findings table each refused the employee; DELETE has no grant. Trainee refusal, key and number derivation and renumbering stay `46_...`'s |
   | `documents` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-216-document-door-parity` | DOC-4, DOC-5, DOC-6, DOC-LC-3, DOC-11 | The table door's entry state, type, version pointer and archive representations were swept and **DOC-4**, **DOC-5**, **DOC-6** and **DOC-LC-3** closed: `122_document_door_parity_test.sql` pins them with 25 assertions — an `employee` holding neither ARCHIVE_DOCUMENT nor MANAGE_TENANT_SETTINGS, a `finance_manager` holding no MANAGE_TENANT_SETTINGS, and a pointer attack aimed at a version the caller CAN see, so no permission or visibility is the refuser — and `69_…` 18-19 now assert DOC-LC-3's refusal. The same guard closed the `documents` instances of **ARCH-2** (a document born archived) and **ENTRY-1** (born `archived` or `superseded`). **Swept and classified as non-defects, not registered:** tenant relocation (refused by `scope_isolation`); `created_by` (derived and immutable, `61_…`); confidentiality and title (editable by an actor who already holds the file, so no escalation; a `payment_proof` stays under MANAGE_TENANT_SETTINGS for every edit); both doors agreeing at `aal1`; no DELETE grant; the subscription gate on every door. **`PARTIAL` because two axes were probed and deliberately not classified:** (1) event parity for a document created at the door — it records no `document_uploaded`, while its creator is server-derived and it carries no file until a recorded version is added (`quotations` names the same axis); (2) `created_at`, writable at the door and read only by `app.financial_documents`' listing, a question that stands on every table with such a column. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: both axes are classified. Axis (1) is **DOC-11** (`ENABLE-SURFACE-WORKFLOW`) and axis (2) is **STAMP-1**, an accepted residual; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins DOC-11 OPEN |
   ```
   with
   ```text
   | `document_versions` | **AUDITED** | ADVERSARIAL | `SPEC-231-document-version-clock-and-object` | DOC-7, DOC-8, DOC-12 | `135_document_version_clock_and_object_test.sql` proves that an `employee` holding CREATE_DOCUMENT_VERSION but not MANAGE_TENANT_SETTINGS, who sees both of the owner's versions and cannot touch the ten-year retention policy, is refused backdating the owner's superseded version and forward-dating a due one (the identity freeze), that a version it inserts is born at the server's clock, and that nothing of the tenant becomes a destruction candidate; that a platform-aged version is still claimed under the policy, the session-less path still writes the clock and adding a version still demotes the current one; that `storage_path` is unique and a second row on one key is refused `23505`; and that another tenant's version cannot be reached. An installed/restored pre-repair trigger and dropped index let the backdate make the owner's version claimable and a second row land on one key. Swept and classified as non-defects: `file_name`, `file_type_code` and `file_size` stay editable by an actor who can already add a version, as SPEC-216 ruled for a title, and nothing server-side reads them; a disagreement between `is_current` and the document's pointer only keeps a version longer (retention fails closed at claim and at resolve) and clears on the next version; both doors accept CREATE_DOCUMENT_VERSION at `aal1`, so step-up is not this surface's control; a direct INSERT emits no `document_version_created`, CAMP-4's shape, and nothing outside the event registry reads it; the parent document's type, hold, pointer and archive state, the retention policy and the findings table each refused the employee; DELETE has no grant. Trainee refusal, key and number derivation and renumbering stay `46_...`'s |
   | `documents` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-216-document-door-parity` | DOC-4, DOC-5, DOC-6, DOC-LC-3, DOC-11, DOC-12 | The table door's entry state, type, version pointer and archive representations were swept and **DOC-4**, **DOC-5**, **DOC-6** and **DOC-LC-3** closed: `122_document_door_parity_test.sql` pins them with 25 assertions — an `employee` holding neither ARCHIVE_DOCUMENT nor MANAGE_TENANT_SETTINGS, a `finance_manager` holding no MANAGE_TENANT_SETTINGS, and a pointer attack aimed at a version the caller CAN see, so no permission or visibility is the refuser — and `69_…` 18-19 now assert DOC-LC-3's refusal. The same guard closed the `documents` instances of **ARCH-2** (a document born archived) and **ENTRY-1** (born `archived` or `superseded`). **Swept and classified as non-defects, not registered:** tenant relocation (refused by `scope_isolation`); `created_by` (derived and immutable, `61_…`); confidentiality and title (editable by an actor who already holds the file, so no escalation; a `payment_proof` stays under MANAGE_TENANT_SETTINGS for every edit); both doors agreeing at `aal1`; no DELETE grant; the subscription gate on every door. **`PARTIAL` because two axes were probed and deliberately not classified:** (1) event parity for a document created at the door — it records no `document_uploaded`, while its creator is server-derived and it carries no file until a recorded version is added (`quotations` names the same axis); (2) `created_at`, writable at the door and read only by `app.financial_documents`' listing, a question that stands on every table with such a column. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: both axes are classified. Axis (1) is **DOC-11** (`ENABLE-SURFACE-WORKFLOW`) and axis (2) is **STAMP-1**, an accepted residual; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins DOC-11 OPEN |
   ```

   The resulting file's Git blob is bd62e3d8a990f0e97d97de4944c6100de6124bac.

66. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-28 (CRM SPEC-378, under the owner's release order of 2026-12-27 and`; if so record Already Applied when its Git blob is a786261da668002e627c4b402a3a336e2a810613, and otherwise stop and report. Otherwise make exactly this one edit (the execution plan), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-25 (CRM SPEC-377, under the owner's order of 2026-12-23 that account e-mails must work before launch and the standing Gate 2 of 2026-11-30: an administrator invites a member to sign in by e-mail and never sees a password or a link, a suspension can carry a note, a scheduled job that failed or stopped is reported, and the departure checklist asks whether the supplier confirmed. Migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231. No hosted setting changes: the hosted e-mail sender and the outside watcher come with the online launch.)
   ```
   with
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: a document's file goes straight to storage and counts only once it is there, an invoice, payment, supplier payment, refund, quotation, document or document version is written once however often its form is sent, and a form keeps what was typed when the answer is lost. Migrations `20261226100000` and `20261226110000`, guard test 257. An independent review refused five earlier versions of this change; every finding that was accepted is repaired here.)

   Previously: 2026-12-25 (CRM SPEC-377, under the owner's order of 2026-12-23 that account e-mails must work before launch and the standing Gate 2 of 2026-11-30: an administrator invites a member to sign in by e-mail and never sees a password or a link, a suspension can carry a note, a scheduled job that failed or stopped is reported, and the departure checklist asks whether the supplier confirmed. Migrations `20261224100000`, `20261224110000` and `20261224120000`, guard tests 223, 230 and 231. No hosted setting changes: the hosted e-mail sender and the outside watcher come with the online launch.)
   ```

   The resulting file's Git blob is a786261da668002e627c4b402a3a336e2a810613.

67. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 309 migrations** (latest`; if so record Already Applied when its Git blob is 18d3009a84fbe40bcb0e33be91655d498c13dcee, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 309 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 307 migrations** (latest `20261224120000`), ledger `26f40ebd43097cb1c7d183c8d35ad997`. full-function-surface hash `d4b338a6e997a32254ab10e9fc5c847e` (502 functions), structural-surface hash `fb3bd224a95ea2a6c985c771e223e4e4` (3,957 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-25. **129 client RPCs**. Suite **231 files / 5374 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 309 migrations** (latest `20261226110000`), ledger `2e1660c12af696785f4d14a2908ac648`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 307 (`20261224120000`) until SPEC-378 is applied; at that state: full-function-surface hash `d4b338a6e997a32254ab10e9fc5c847e` (502 functions), structural-surface hash `fb3bd224a95ea2a6c985c771e223e4e4` (3,957 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-25. **130 client RPCs**. Suite **232 files / 5494 assertions**.
   ```

   The resulting file's Git blob is 18d3009a84fbe40bcb0e33be91655d498c13dcee.

68. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 95 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 309 migrations, latest `20261226110000`, fingerprint `2e1660c12af696785f4d14a2908ac648`, 232 files and 5494 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 307, `20261224120000` and `26f40ebd43097cb1c7d183c8d35ad997`; the two versions, the column `awaiting_file` and the eleven new functions absent (`confirm_document_file`, `documents_awaiting_file`, `publish_document_version` and the seven new `_once` functions); certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `documents`, `document_versions`, `idempotency_keys`, `invoices`, `payments`, `refunds`, `quotations`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 67. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

69. **Apply the two exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261226100000` and `20261226110000`. Afterward verify the two ledger rows; the column `document_versions.awaiting_file` with its check; the replaced bodies and unchanged grants of `app.upload_document`, `app.add_document_version`, `app.enforce_document_version_integrity`, `app.suppress_held_retention_candidate`, `app.expiring_documents`, `app.reminders_due`, `app.staff_agenda`, `app.financial_documents` and `app.record_idempotency_key`; the thirteen operation codes; the eleven new functions; the seven public functions, each once and with `p_idempotency_key`, none executable by `anon`; the trigger `document_versions_publish_arrived`; the policies `documents_read_own_tenant` and `documents_write_own_tenant`; 95 public tables, 82 catalog types, 696 values, 78 permissions and 323 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

70. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 67. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

71. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 69. Set `Last Completed: **SPEC-378: Large documents, two open forms and a lost answer.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] A document version becomes current only when its file is in storage. `check: blob supabase/migrations/20261226100000_a_document_version_needs_its_file.sql e94e00ab615562f4d3d23e11b16703382c470bae`
- [x] The seven keyed writes are made once. `check: blob supabase/migrations/20261226110000_money_quotations_and_documents_are_written_once.sql 3881a91279aad00b6703591322e1dac761453454`
- [x] Test 257 proves the keyed writes and the waiting version. `check: blob supabase/tests/257_money_and_documents_are_written_once_test.sql 217b4cd773e7164d08565378b07214cafbf544e0`
- [x] Browser tests prove that a form keeps what was typed when the answer is lost. `check: blob apps/web/e2e/lost-answer.spec.ts 6566c8d240968b2510d7be1c2dd13d99607fcf73`
- [x] A lost answer is told apart from an error the server reports. `check: blob apps/web/src/hooks/use-action-state.ts 4866d7db5a717cfbc2c9957c5394a33416fead8c`
- [x] Unit tests prove the form state. `check: blob apps/web/src/hooks/use-action-state.test.ts 8ff6ddfc9c75868d54337cc4b872445cd242e9b3`
- [x] A file is known by its content and goes straight to storage. `check: blob apps/web/src/lib/send-file.ts 641118e2d50da0164b60c5288de53469eac3ce9c`
- [x] Unit tests prove the sending of a file. `check: blob apps/web/src/lib/send-file.test.ts b0354177654057bd114d8991ede830fb9193eb99`
- [x] Test 46 agrees with the waiting version. `check: blob supabase/tests/46_document_write_integrity_test.sql 9f6ce1777c8ca23df20f6ee37b4a123499f800b4`
- [x] Test 53 pins the public functions. `check: blob supabase/tests/53_api_surface_test.sql a08abd991af07a7999f920c0791382281b2c611c`
- [x] Test 81 lets the files of its documents arrive. `check: blob supabase/tests/81_task_supplier_financial_test.sql 25d8ab4f56ad1b4c491075d13e85dfdbecb4d13e`
- [x] Test 122 proves that both document doors agree. `check: blob supabase/tests/122_document_door_parity_test.sql 279910191ecd708bc98009d0a4c2f10158276494`
- [x] Test 135 proves the clock and the stored object. `check: blob supabase/tests/135_document_version_clock_and_object_test.sql 7fb280e63bd320e4be4e35157c437843d5aa5040`
- [x] Test 197 reaches each refusal. `check: blob supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql a0c08fb07ec103e36209e1b943eb4fb01b01cd77`
- [x] The storage HTTP check follows the three steps of an upload. `check: blob scripts/verify_storage_end_to_end.ps1 0e982dd0005fabe4e90dd5921e5b1b165011b926`
- [x] The API HTTP check says what it proves about a document. `check: blob scripts/verify_api_end_to_end.ps1 503fd55e31bb70d35e0818b37389653c92f36dde`
- [x] The journey HTTP check confirms its documents. `check: blob scripts/verify_journey_branches.ps1 094ab4ef1481f79efe786f9f2a55388e066d6c37`
- [x] The lifecycle HTTP check covers a waiting passport. `check: blob scripts/verify_lifecycle_branches.ps1 236663be91536f4b0a9b3460270c36b00de829c9`
- [x] Canon 26 describes the waiting version. `check: blob _ORVION_CANONICAL/26_state_machines.md 33733d25b6e3aabe37e25a90303c68cd2753f528`
- [x] Canon 27 says when the document events are written. `check: blob _ORVION_CANONICAL/27_event_catalog.md b9e62bbc6b84e151681992871b7730569cacc9e5`
- [x] Canon 31 names the new column. `check: blob _ORVION_CANONICAL/31_schema_draft.md c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c`
- [x] The generated types match the database. `check: blob apps/web/src/lib/database.types.ts a660c2c4cbee3c32b44944ccfbea599892d61ade`
- [x] Long texts and passport numbers stay out of request addresses. `check: blob apps/web/src/lib/crm.ts ca613ef8b24042fb078c4c7dd0911753b4cdf157`
- [x] A keyed form without its key is refused. `check: blob apps/web/src/lib/crm-forms.ts 3901721d5f84644f3c9e44b8b69b3da5e696b099`
- [x] Unit tests prove the form parsers. `check: blob apps/web/src/lib/crm-forms.test.ts 5ac81823dc1c46893db4727cfeb230598c241b27`
- [x] A local time that does not exist is refused. `check: blob apps/web/src/lib/crm-params.ts 856b456e830d14406991bc46fb008dd58c9b58f2`
- [x] Unit tests prove the time parser. `check: blob apps/web/src/lib/crm-params.test.ts 56fd1edce277de61192b340fadf4681589114c6f`
- [x] The record actions send the request key. `check: blob apps/web/src/app/actions/crm.ts 0c443ee3e63e90c70190f2485ebb115c3f4928ad`
- [x] The finance actions send the request key. `check: blob apps/web/src/app/actions/finance.ts 81cd2265c8c0b2e3ba8a7c23bd62d8f148758957`
- [x] The service desk actions compare every typed detail. `check: blob apps/web/src/app/actions/desk.ts 6cbda52f4f22266760bf3954d6ab43127cd063a9`
- [x] The administration actions compare every typed detail. `check: blob apps/web/src/app/actions/admin.ts d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac`
- [x] The record forms send the file to storage and keep what was typed. `check: blob apps/web/src/components/crm/write-forms.tsx c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749`
- [x] The finance forms carry one request key each. `check: blob apps/web/src/components/crm/finance-forms.tsx 843ee7d3b131708f9390db162e920456e9ede610`
- [x] The booking money forms keep what was typed. `check: blob apps/web/src/components/crm/booking-money-forms.tsx 6d8ffe2dc3a6f90ab9e3a1f285c6760bab77f829`
- [x] The service desk forms keep what was typed. `check: blob apps/web/src/components/crm/desk-forms.tsx 0f63135b1d33dd179f2340f6edfd710fb86c1ed8`
- [x] The administration forms keep what was typed. `check: blob apps/web/src/components/crm/admin-forms.tsx 429a5b0acf45da27fb8e5c7e50f9c45ede1b4523`
- [x] The feature switch forms keep what was typed. `check: blob apps/web/src/components/crm/feature-forms.tsx cc598a0ea22abfeb383a4f40321cba565de32e19`
- [x] The list forms keep what was typed. `check: blob apps/web/src/components/crm/list-forms.tsx 8ed914ec725bbddc71341a111a11e14b7990c7cf`
- [x] The segment forms keep what was typed. `check: blob apps/web/src/components/crm/segment-forms.tsx 68eb51e8c5a3d0bfb5424b06bfd09f46c2d689ab`
- [x] The settings forms keep what was typed. `check: blob apps/web/src/components/crm/settings-forms.tsx 1be05f045e432926946d105582e6dd5c4f08b264`
- [x] The document list leaves out a document whose first file has not arrived, except for its uploader. `check: blob apps/web/src/app/[locale]/app/documents/page.tsx 651fdd4caed105715c3b0a1aa0159d3a79a511fa`
- [x] The document page tells a waiting version. `check: blob apps/web/src/app/[locale]/app/documents/[id]/page.tsx 9740870ba0f24a2f9ec457c49a6b001ab649cd4c`
- [x] The new document page gives its form a request key. `check: blob apps/web/src/app/[locale]/app/documents/new/page.tsx 404286cee2a99face828f8ad82317cb0f862f1d3`
- [x] The invoice page gives its payment form a request key. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx 66e810d6d35326f9d4600104a3c2c042b6b2d4d6`
- [x] The new invoice page gives its form a request key. `check: blob apps/web/src/app/[locale]/app/invoices/new/page.tsx d603af12da919652b457ead91339a729e63a1539`
- [x] The new quotation page gives its form a request key. `check: blob apps/web/src/app/[locale]/app/quotations/new/page.tsx db0354cc3357354bc515eb36a04bfaea40314ab8`
- [x] The new refund page gives its form a request key. `check: blob apps/web/src/app/[locale]/app/refunds/new/page.tsx a18a0da4f25ea52fa449600919f15ce20136853b`
- [x] The new supplier payment page gives its form a request key. `check: blob apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx 94f78f596568af5825a7b8f7188653e0da367140`
- [x] The browser may send only to the document upload path of storage. `check: blob apps/web/next.config.ts d9d6c5d22711e26189398980935ad15e6de620e4`
- [x] Every new screen text exists in English. `check: blob apps/web/messages/en.json 5627d49ada31d60ca0fec940716fbe9f514212e3`
- [x] Every new screen text exists in Arabic. `check: blob apps/web/messages/ar.json c9806655da1b180ac6dc68cc8ca8e3d08b0095d2`
- [x] The shared browser helper is bound. `check: blob apps/web/e2e/support.ts d904d90cb76bcf205c2e11c1717dc4b66091692c`
- [x] The staff browser helper is bound. `check: blob apps/web/e2e/staff.ts ddefa27f7b5191a3c0d4745f45597694ba30e35c`
- [x] Browser tests prove that a money form is saved once. `check: blob apps/web/e2e/finance.spec.ts 0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b`
- [x] A document whose file never arrived is not on the calendar. `check: blob apps/web/e2e/calendar.spec.ts 217808ad8e2c72e6b02b94db19b64d292ce78dd3`
- [x] Browser tests prove cut uploads. `check: blob apps/web/e2e/documents.spec.ts 8a111573eecf870234e3a29d4b4d493b38fed068`
- [x] Browser tests prove the repeated quotation form. `check: blob apps/web/e2e/quotations.spec.ts 9b9d867996ece4b385cd0752c35bb9369c92cfa4`
- [x] Browser tests prove the repeated booking forms. `check: blob apps/web/e2e/bookings.spec.ts 609314331c45ac119fc2ec0aeb918a17c13258f4`
- [x] Browser tests prove the repeated service desk forms. `check: blob apps/web/e2e/service-desk.spec.ts 7348445094ee61e0fb48a4fd961f1785283bec1a`
- [x] Browser tests prove the repeated marketing forms. `check: blob apps/web/e2e/marketing.spec.ts 826bd45c2aaf7aa9f2d1df37aff0abf9b66a0c18`
- [x] Browser tests prove the repeated company forms. `check: blob apps/web/e2e/company.spec.ts 91096afc48a1ed3f4a07a4204e622c3f4c8c9ccb`
- [x] Browser tests prove the steward pages. `check: blob apps/web/e2e/stewards.spec.ts 0229bfff32fe55e2d9fa2501893330ba10087948`
- [x] The API contract names the request key and the confirm function. `check: blob reports/master/MASTER_API_CONTRACT.md e2bbf57efb553347a8acf12b91b38cf78d5ad46a`
- [x] The gap register records what this change closes. `check: blob reports/master/MASTER_GAP_REGISTER.md 6674f34aa22a1d6dac5d96871dba8c050bbbdad0`
- [x] The surface disposition names the changed surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md bd62e3d8a990f0e97d97de4944c6100de6124bac`
- [x] The execution plan records this change. `check: blob reports/master/MASTER_EXECUTION_PLAN.md a786261da668002e627c4b402a3a336e2a810613`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The root package manifest is unchanged. `check: same package.json @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The root lockfile is unchanged. `check: same package-lock.json @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @1b36b80c42be10cedcd10fba736fb33c908bcd48`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **232 files / 5494 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-28 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 1b36b80c42be10cedcd10fba736fb33c908bcd48 and every source anchor matched there; Draft allocated as ea84b18 and approved as 1c8f2a2 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261226100000_a_document_version_needs_its_file.sql` edited exactly as the step states; blob e94e00ab615562f4d3d23e11b16703382c470bae (956 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261226110000_money_quotations_and_documents_are_written_once.sql` edited exactly as the step states; blob 3881a91279aad00b6703591322e1dac761453454 (523 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/257_money_and_documents_are_written_once_test.sql` edited exactly as the step states; blob 217b4cd773e7164d08565378b07214cafbf544e0 (415 insertions, 0 deletions (created)).
- Step 5 Applied: `apps/web/e2e/lost-answer.spec.ts` edited exactly as the step states; blob 6566c8d240968b2510d7be1c2dd13d99607fcf73 (95 insertions, 0 deletions (created)).
- Step 6 Applied: `apps/web/src/hooks/use-action-state.ts` edited exactly as the step states; blob 4866d7db5a717cfbc2c9957c5394a33416fead8c (33 insertions, 0 deletions (created)).
- Step 7 Applied: `apps/web/src/hooks/use-action-state.test.ts` edited exactly as the step states; blob 8ff6ddfc9c75868d54337cc4b872445cd242e9b3 (9 insertions, 0 deletions (created)).
- Step 8 Applied: `apps/web/src/lib/send-file.ts` edited exactly as the step states; blob 641118e2d50da0164b60c5288de53469eac3ce9c (19 insertions, 0 deletions (created)).
- Step 9 Applied: `apps/web/src/lib/send-file.test.ts` edited exactly as the step states; blob b0354177654057bd114d8991ede830fb9193eb99 (19 insertions, 0 deletions (created)).
- Step 10 Applied: `supabase/tests/46_document_write_integrity_test.sql` edited exactly as the step states; blob 9f6ce1777c8ca23df20f6ee37b4a123499f800b4 (4 insertions, 0 deletions).
- Step 11 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob a08abd991af07a7999f920c0791382281b2c611c (5 insertions, 2 deletions).
- Step 12 Applied: `supabase/tests/81_task_supplier_financial_test.sql` edited exactly as the step states; blob 25d8ab4f56ad1b4c491075d13e85dfdbecb4d13e (4 insertions, 0 deletions).
- Step 13 Applied: `supabase/tests/122_document_door_parity_test.sql` edited exactly as the step states; blob 279910191ecd708bc98009d0a4c2f10158276494 (16 insertions, 4 deletions).
- Step 14 Applied: `supabase/tests/135_document_version_clock_and_object_test.sql` edited exactly as the step states; blob 7fb280e63bd320e4be4e35157c437843d5aa5040 (14 insertions, 1 deletions).
- Step 15 Applied: `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` edited exactly as the step states; blob a0c08fb07ec103e36209e1b943eb4fb01b01cd77 (4 insertions, 0 deletions).
- Step 16 Applied: `scripts/verify_storage_end_to_end.ps1` edited exactly as the step states; blob 0e982dd0005fabe4e90dd5921e5b1b165011b926 (38 insertions, 4 deletions).
- Step 17 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob 503fd55e31bb70d35e0818b37389653c92f36dde (1 insertions, 1 deletions).
- Step 18 Applied: `scripts/verify_journey_branches.ps1` edited exactly as the step states; blob 094ab4ef1481f79efe786f9f2a55388e066d6c37 (4 insertions, 2 deletions).
- Step 19 Applied: `scripts/verify_lifecycle_branches.ps1` edited exactly as the step states; blob 236663be91536f4b0a9b3460270c36b00de829c9 (11 insertions, 0 deletions).
- Step 20 Applied: `_ORVION_CANONICAL/26_state_machines.md` edited exactly as the step states; blob 33733d25b6e3aabe37e25a90303c68cd2753f528 (1 insertions, 0 deletions).
- Step 21 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob b9e62bbc6b84e151681992871b7730569cacc9e5 (4 insertions, 0 deletions).
- Step 22 Applied: `_ORVION_CANONICAL/31_schema_draft.md` edited exactly as the step states; blob c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c (2 insertions, 0 deletions).
- Step 23 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob a660c2c4cbee3c32b44944ccfbea599892d61ade (13 insertions, 10 deletions).
- Step 24 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob ca613ef8b24042fb078c4c7dd0911753b4cdf157 (78 insertions, 135 deletions).
- Step 25 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 3901721d5f84644f3c9e44b8b69b3da5e696b099 (48 insertions, 33 deletions).
- Step 26 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 5ac81823dc1c46893db4727cfeb230598c241b27 (51 insertions, 31 deletions).
- Step 27 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob 856b456e830d14406991bc46fb008dd58c9b58f2 (5 insertions, 2 deletions).
- Step 28 Applied: `apps/web/src/lib/crm-params.test.ts` edited exactly as the step states; blob 56fd1edce277de61192b340fadf4681589114c6f (8 insertions, 0 deletions).
- Step 29 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 0c443ee3e63e90c70190f2485ebb115c3f4928ad (72 insertions, 70 deletions).
- Step 30 Applied: `apps/web/src/app/actions/finance.ts` edited exactly as the step states; blob 81cd2265c8c0b2e3ba8a7c23bd62d8f148758957 (8 insertions, 13 deletions).
- Step 31 Applied: `apps/web/src/app/actions/desk.ts` edited exactly as the step states; blob 6cbda52f4f22266760bf3954d6ab43127cd063a9 (1 insertions, 1 deletions).
- Step 32 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac (3 insertions, 3 deletions).
- Step 33 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749 (52 insertions, 18 deletions).
- Step 34 Applied: `apps/web/src/components/crm/finance-forms.tsx` edited exactly as the step states; blob 843ee7d3b131708f9390db162e920456e9ede610 (12 insertions, 12 deletions).
- Step 35 Applied: `apps/web/src/components/crm/booking-money-forms.tsx` edited exactly as the step states; blob 6d8ffe2dc3a6f90ab9e3a1f285c6760bab77f829 (2 insertions, 1 deletions).
- Step 36 Applied: `apps/web/src/components/crm/desk-forms.tsx` edited exactly as the step states; blob 0f63135b1d33dd179f2340f6edfd710fb86c1ed8 (1 insertions, 1 deletions).
- Step 37 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob 429a5b0acf45da27fb8e5c7e50f9c45ede1b4523 (2 insertions, 2 deletions).
- Step 38 Applied: `apps/web/src/components/crm/feature-forms.tsx` edited exactly as the step states; blob cc598a0ea22abfeb383a4f40321cba565de32e19 (2 insertions, 1 deletions).
- Step 39 Applied: `apps/web/src/components/crm/list-forms.tsx` edited exactly as the step states; blob 8ed914ec725bbddc71341a111a11e14b7990c7cf (1 insertions, 1 deletions).
- Step 40 Applied: `apps/web/src/components/crm/segment-forms.tsx` edited exactly as the step states; blob 68eb51e8c5a3d0bfb5424b06bfd09f46c2d689ab (2 insertions, 2 deletions).
- Step 41 Applied: `apps/web/src/components/crm/settings-forms.tsx` edited exactly as the step states; blob 1be05f045e432926946d105582e6dd5c4f08b264 (4 insertions, 2 deletions).
- Step 42 Applied: `apps/web/src/app/[locale]/app/documents/page.tsx` edited exactly as the step states; blob 651fdd4caed105715c3b0a1aa0159d3a79a511fa (5 insertions, 1 deletions).
- Step 43 Applied: `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` edited exactly as the step states; blob 9740870ba0f24a2f9ec457c49a6b001ab649cd4c (3 insertions, 2 deletions).
- Step 44 Applied: `apps/web/src/app/[locale]/app/documents/new/page.tsx` edited exactly as the step states; blob 404286cee2a99face828f8ad82317cb0f862f1d3 (2 insertions, 2 deletions).
- Step 45 Applied: `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` edited exactly as the step states; blob 66e810d6d35326f9d4600104a3c2c042b6b2d4d6 (2 insertions, 2 deletions).
- Step 46 Applied: `apps/web/src/app/[locale]/app/invoices/new/page.tsx` edited exactly as the step states; blob d603af12da919652b457ead91339a729e63a1539 (2 insertions, 2 deletions).
- Step 47 Applied: `apps/web/src/app/[locale]/app/quotations/new/page.tsx` edited exactly as the step states; blob db0354cc3357354bc515eb36a04bfaea40314ab8 (2 insertions, 2 deletions).
- Step 48 Applied: `apps/web/src/app/[locale]/app/refunds/new/page.tsx` edited exactly as the step states; blob a18a0da4f25ea52fa449600919f15ce20136853b (2 insertions, 2 deletions).
- Step 49 Applied: `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` edited exactly as the step states; blob 94f78f596568af5825a7b8f7188653e0da367140 (2 insertions, 2 deletions).
- Step 50 Applied: `apps/web/next.config.ts` edited exactly as the step states; blob d9d6c5d22711e26189398980935ad15e6de620e4 (11 insertions, 12 deletions).
- Step 51 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 5627d49ada31d60ca0fec940716fbe9f514212e3 (5 insertions, 1 deletions).
- Step 52 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob c9806655da1b180ac6dc68cc8ca8e3d08b0095d2 (5 insertions, 1 deletions).
- Step 53 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob d904d90cb76bcf205c2e11c1717dc4b66091692c (3 insertions, 0 deletions).
- Step 54 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob ddefa27f7b5191a3c0d4745f45597694ba30e35c (14 insertions, 0 deletions).
- Step 55 Applied: `apps/web/e2e/finance.spec.ts` edited exactly as the step states; blob 0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b (83 insertions, 1 deletions).
- Step 56 Applied: `apps/web/e2e/calendar.spec.ts` edited exactly as the step states; blob 217808ad8e2c72e6b02b94db19b64d292ce78dd3 (27 insertions, 16 deletions).
- Step 57 Applied: `apps/web/e2e/documents.spec.ts` edited exactly as the step states; blob 8a111573eecf870234e3a29d4b4d493b38fed068 (200 insertions, 10 deletions).
- Step 58 Applied: `apps/web/e2e/quotations.spec.ts` edited exactly as the step states; blob 9b9d867996ece4b385cd0752c35bb9369c92cfa4 (34 insertions, 0 deletions).
- Step 59 Applied: `apps/web/e2e/bookings.spec.ts` edited exactly as the step states; blob 609314331c45ac119fc2ec0aeb918a17c13258f4 (58 insertions, 0 deletions).
- Step 60 Applied: `apps/web/e2e/service-desk.spec.ts` edited exactly as the step states; blob 7348445094ee61e0fb48a4fd961f1785283bec1a (31 insertions, 0 deletions).
- Step 61 Applied: `apps/web/e2e/marketing.spec.ts` edited exactly as the step states; blob 826bd45c2aaf7aa9f2d1df37aff0abf9b66a0c18 (7 insertions, 0 deletions).
- Step 62 Applied: `apps/web/e2e/company.spec.ts` edited exactly as the step states; blob 91096afc48a1ed3f4a07a4204e622c3f4c8c9ccb (21 insertions, 3 deletions).
- Step 63 Applied: `apps/web/e2e/stewards.spec.ts` edited exactly as the step states; blob 0229bfff32fe55e2d9fa2501893330ba10087948 (18 insertions, 5 deletions).
- Step 64 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob e2bbf57efb553347a8acf12b91b38cf78d5ad46a (4 insertions, 3 deletions).
- Step 65 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 6674f34aa22a1d6dac5d96871dba8c050bbbdad0 (5 insertions, 2 deletions).
- Step 66 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob bd62e3d8a990f0e97d97de4944c6100de6124bac (5 insertions, 3 deletions).
- Step 67 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob a786261da668002e627c4b402a3a336e2a810613 (3 insertions, 1 deletions).
- Step 68 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 67, pre-deploy Live state, blob 18d3009a84fbe40bcb0e33be91655d498c13dcee); Draft Step 70 then replaced that Live state with the verified 309 state, committed blob b9a5d14800c2c4da7ecb7788b700afb56bab5ec2 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 68 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 232 files / 5494 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 95 tables and 82/696 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec378/runtime/original-readiness.log, SHA-256 7735f4add183d1b82cacfe409261052c0ac3d123245994997f3895ba95149e7b); local ledger 309 / 20261226110000 / 2e1660c12af696785f4d14a2908ac648, migration blobs and the generated API contract PASS (original-step68-local-full.log, SHA-256 447ea04eae36c7426f0e398dde32db86d093666b89b43bbe733633f638abe8f7; consistency reported only RECOVER-1); local parity 309 recorded (original-local-parity-309.log, local-target-facts-309.json); Primary read-only preflight 307 / 20261224120000 / 26f40ebd43097cb1c7d183c8d35ad997, the two targets absent, MATCH (primary-preflight-step68.log, SHA-256 3558ab5a874b693b26a3378dd5f397ded61397d068829396691e3640a129959c).
- Draft Step 69 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-378-DELEGATED.md, SHA-256 bf9945922b48fa4cf93c9df504d817a4ac18bc780573b2d133591500e6270be7; not repeated), the two migrations 20261226100000 and 20261226110000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (2/2 MATCH, gate2-transcription-md5.log, SHA-256 e40938cd8b95fff7a4f83948125d55e53abcbfc6a7a20376edb3e41e0bfa3b95); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 16b3fdf5f82b905bcf61b678be42261d047f6b84a205f34decfaad64a7400ec5), guards passed; post-deploy ledger 309 / 20261226110000 / 2e1660c12af696785f4d14a2908ac648, the target facts equal local-target-facts-309.json in every field but read time, rows, the named hosted default right and the raw text of app.create_invoice, app.create_quotation and app.record_supplier_payment, which this change does not touch and which differed before the apply only in one comment word and line endings (GATE2-READBACK-DECISION.md, SHA-256 1b28620cd8a162839b98f8f08253e9c5068051f701ab4eb276f10fc359e29ee4), and all ten ACL parity surfaces plus combined 10e9c54562cbbb58f504f321f769b267 (3971) and functions 4070bbfd4b0f84abb1d7f6fe066ecd51 (513) equal the local 309 state (original-primary-postdeploy-read.log, SHA-256 0e083436ff01688d3bea09cdc7229ad6ca5af6b4b8aa45327e7bb531f3e3f327). Founder Secondary untouched.
- Draft Step 70 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 309-entry ledger read from Primary at 2026-12-28T14:25:59.742789Z at the Approve commit (fingerprint 2e1660c12af696785f4d14a2908ac648), function surface 4070bbfd4b0f84abb1d7f6fe066ecd51 (513) and structural surface 10e9c54562cbbb58f504f321f769b267 (3971) with all ten section hashes, blob 09e6421c5e602c17113e34229ca130d774e12e50 (12 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 232 / 5494; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step70.log, SHA-256 1c9a6b2cdc06fede45b841d7d0a38c9877a077c6bcbc7fa3c45b1794f10f41a7); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-28 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-378 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2026-12-27-v1-release-authorization.md (SHA-256 013793CA7D514ABFE89A45713DA3F83E0DC5341661767DADDD1F31C9A2252F4F), owner-2026-12-28-spec378-sixth-check-and-release.md (SHA-256 32B074993B98D6330C6128AC952F2BE0C86AB2275ED08EC74FC80FEC595B514E); design decisions DECISION-SPEC-378.md (SHA-256 67149A1FC00C3F581470CB40631EE64BB61ADABD4CF020F300D64FC04C281392). Exact Draft SHA-256 B176335DF8E6DC54B056F72E78C9A21235A5CE6B576C82D516A8BDEB6E2B0AB7, baseline 1b36b80c42be10cedcd10fba736fb33c908bcd48. Not typed by the owner. Primary apply needs its own Gate 2 record; no e-mail, no hosted setting. Immediately before allocation the hash, the Draft blob 0a89f07401482c79b675522ca6c9a420f19cd782, all 59 source anchors, the baseline HEAD 1b36b80c42be10cedcd10fba736fb33c908bcd48 against refreshed origin/main 1b36b80c42be10cedcd10fba736fb33c908bcd48 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as ea84b18. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft B176335DF8E6DC54B056F72E78C9A21235A5CE6B576C82D516A8BDEB6E2B0AB7, allocated blob 0a89f07401482c79b675522ca6c9a420f19cd782, the 67 literal outputs (two migrations: a document version waits until its file is in storage; an invoice, payment, supplier payment, refund, quotation, document and document version are written once for one request key; the new pgTAP test 257 and the updated tests 46, 53, 81, 122, 135 and 197; four HTTP check scripts; the web app forms, server actions, pages, messages, response headers, unit tests and browser tests; the regenerated database types and generated API contract; the canon texts and master registers; and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 9 unchanged files and the declared scope verified; the two migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guard suites (four guard self-tests and the readiness self-test), the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db75 (database id 7724365725290827808) from a clean clone at 543dd4eba20df8b9f02f4cc555ae72820e8c8e45, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 309 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt d358245994d60a0c55c5cf044d35e39017e30b59ee1c2bc14ccc63610cc6e23d, finishHead 543dd4eba20df8b9f02f4cc555ae72820e8c8e45, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt d358245994d60a0c55c5cf044d35e39017e30b59ee1c2bc14ccc63610cc6e23d and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the native Review is a self-review; the independent check is the one recorded under Pass 2.

## Notes

Baseline: 1b36b80c42be10cedcd10fba736fb33c908bcd48 (SPEC-377 Complete and released; CRM main at 1b36b80).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-27 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-27-v1-release-authorization.md`, SHA-256 013793CA7D514ABFE89A45713DA3F83E0DC5341661767DADDD1F31C9A2252F4F: release SPEC-377, then these repairs, then V1 steps 2 to 7, each when its checks pass, without asking again; exact target, recovery, security and tenancy are checked before each write.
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

The decisions are Workbench `data/records/batch6/fe4/spec378/DECISION-SPEC-378.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec378/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/46_document_write_integrity_test.sql` | `29887b920d045ef71d422328263a44e4a4f45822` |
| `supabase/tests/53_api_surface_test.sql` | `98fd295746cc19861260f4a7c3c14bc474c6855b` |
| `supabase/tests/81_task_supplier_financial_test.sql` | `fae4e966a8a71f37f8657221669143f6772747c1` |
| `supabase/tests/122_document_door_parity_test.sql` | `9cfc51e5924859c16bc9d8db10ed6c85724f4e89` |
| `supabase/tests/135_document_version_clock_and_object_test.sql` | `8ebd797d24131a5b740c3277575ffda15ef81970` |
| `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` | `f125262ad0d0f573545b4aae8bc075363ce851ba` |
| `scripts/verify_storage_end_to_end.ps1` | `711e9c96712fe7d0c5526e4026f19351e5728989` |
| `scripts/verify_api_end_to_end.ps1` | `e63d4cd5643ff236308402cdbd24975e918ba616` |
| `scripts/verify_journey_branches.ps1` | `93daf45c046538c471799582380eb7d9ca6a70dd` |
| `scripts/verify_lifecycle_branches.ps1` | `4397047624bf0ae02f47fe3c5484891c9441c256` |
| `_ORVION_CANONICAL/26_state_machines.md` | `97890844814de75f271d37cacf84f87c17081a22` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `015dd7010925a0402dc46f897acaecbe79194e8d` |
| `_ORVION_CANONICAL/31_schema_draft.md` | `d32914bac7e5517e4497e467f22573ff1991a07a` |
| `apps/web/src/lib/database.types.ts` | `1a84e51d876062961b29ac1f987bf55b481f4211` |
| `apps/web/src/lib/crm.ts` | `1682751aeb87d8461fb67b753db63ebe09006101` |
| `apps/web/src/lib/crm-forms.ts` | `d4be59e50a8a843bc2d912803e0d25bf62db083c` |
| `apps/web/src/lib/crm-forms.test.ts` | `6c4edf6ffa81af9a40c935f5ef64d66aab9be259` |
| `apps/web/src/lib/crm-params.ts` | `a2150214516a4378c3c65c2773efba71ddd28139` |
| `apps/web/src/lib/crm-params.test.ts` | `15122ee7736986d52df39c9bba2575f1608b81a0` |
| `apps/web/src/app/actions/crm.ts` | `5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c` |
| `apps/web/src/app/actions/finance.ts` | `6e53b4726553aed28f285435d4c356a586d327b0` |
| `apps/web/src/app/actions/desk.ts` | `73a53202ae05329974d33e2bf3ae15b8aa1beaea` |
| `apps/web/src/app/actions/admin.ts` | `a28aaa3055998ca64994596a67ea04b850e5d31c` |
| `apps/web/src/components/crm/write-forms.tsx` | `6fee197912fddc17cdba0486cc227c982fc8347b` |
| `apps/web/src/components/crm/finance-forms.tsx` | `dd3e27065e0541e85a772d35b27611a496ec7840` |
| `apps/web/src/components/crm/booking-money-forms.tsx` | `bdabc419e5b8125cbeb6c236555adeb5429ab14d` |
| `apps/web/src/components/crm/desk-forms.tsx` | `a77c1feb73507d666c183c43765dad658f32de9b` |
| `apps/web/src/components/crm/admin-forms.tsx` | `6540e01d512714819916ce4847f76e66ebb94a76` |
| `apps/web/src/components/crm/feature-forms.tsx` | `95c804d955751d7ec716eaf81c827f4fd13c3156` |
| `apps/web/src/components/crm/list-forms.tsx` | `3db9dd0b3664dbcfff7ccdcd53996af27ca0c958` |
| `apps/web/src/components/crm/segment-forms.tsx` | `11d9be54c7b87ebb74798843087d89de763389cc` |
| `apps/web/src/components/crm/settings-forms.tsx` | `d8c2cc2df6a6f893e2164ddc7796b00b23d23786` |
| `apps/web/src/app/[locale]/app/documents/page.tsx` | `8352973e794b974f04adfda412026d103560d4c1` |
| `apps/web/src/app/[locale]/app/documents/[id]/page.tsx` | `006ea1872b8a2e6f3ed591d2df4e07849121448d` |
| `apps/web/src/app/[locale]/app/documents/new/page.tsx` | `4326cc0c530541138b6a37e4a1d91b65a9f1e3ae` |
| `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` | `4c5870a9c16129156b8b6f19547e79fb1783ad6d` |
| `apps/web/src/app/[locale]/app/invoices/new/page.tsx` | `56b61e4fca6332341e729d439ba169ac90fc184b` |
| `apps/web/src/app/[locale]/app/quotations/new/page.tsx` | `bc8e2212793e264ff43d4b4a9d15b7fb000d1657` |
| `apps/web/src/app/[locale]/app/refunds/new/page.tsx` | `0f52d38e8f98496b89adefd21f0b0a5e40580f06` |
| `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` | `e4e88f9fbcef5a8bc39f586262e6407828829232` |
| `apps/web/next.config.ts` | `f336cf2dcb174db7673db3028698d4904359a0c6` |
| `apps/web/messages/en.json` | `65ae70ed4df29eb15f9ddea8afb3a8ce9f0a6229` |
| `apps/web/messages/ar.json` | `33798160aa32e7616997e0cac0c6749eeb39c9f9` |
| `apps/web/e2e/support.ts` | `3a37d83f0733fcdf22c15d3f75a2df2f1397ccf7` |
| `apps/web/e2e/staff.ts` | `66581fcee5543cd1f309383da8ebd5318dc861e2` |
| `apps/web/e2e/finance.spec.ts` | `f048fdc914f545f8601a5e7b665182e8d144209b` |
| `apps/web/e2e/calendar.spec.ts` | `14ee5fac46f2ee7ef8e3e22f7eb580351944b0e8` |
| `apps/web/e2e/documents.spec.ts` | `f7cba28b7cb9c3a39c309c9c0e9436407b8103a3` |
| `apps/web/e2e/quotations.spec.ts` | `08682f1e21acdef70af3c67965ff28b09833a535` |
| `apps/web/e2e/bookings.spec.ts` | `a5b424755cd8aac9474dac18c49f073afc261f31` |
| `apps/web/e2e/service-desk.spec.ts` | `0934e3095a57ff863baecc85c4530e17c080d132` |
| `apps/web/e2e/marketing.spec.ts` | `ca54e9fe6b74d127420b4328cb5bdb7623d0ddd0` |
| `apps/web/e2e/company.spec.ts` | `a55ac6be596f18b15c9c194408c4ee711e576c2a` |
| `apps/web/e2e/stewards.spec.ts` | `f05689c3cc98e89a3afa4d0851bfc6a8bea67b92` |
| `reports/master/MASTER_API_CONTRACT.md` | `b9e2c1a62bd61184817821fc3a21d3d03f0ddfac` |
| `reports/master/MASTER_GAP_REGISTER.md` | `a877cafc89fcf9d2ddb8a698fb6728d5a59e60d0` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `ce08ef27a74afdf13e27f4d7dea790edeb606b10` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `c0183f27ce5dec7787e5f8713c36e2424d18ead1` |
| `_ORVION_CANONICAL/manifest.md` | `c9fc28f192d9c4e9a8e8a82403bd1e738ebfe816` |
