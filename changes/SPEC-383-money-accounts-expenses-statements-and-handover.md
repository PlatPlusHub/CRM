# Change Request — SPEC-383

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Let the company see where its money is, without accounting software, as one change of 85 paths (54 changed, 31 new, none deleted). It changes seven things:

- a customer payment, a supplier payment and a completed refund name the cash box or bank account they went through, and each account shows its lines and its balance;
- the debt of each customer is split by how late it is, and the page says who collects it;
- an office expense is recorded with its category, branch and account, and a wrong one is cancelled with a reason;
- a line that a person found on the bank statement or in the cash count is marked, and its money is then frozen until the mark is taken off;
- a commission paid to an employee is recorded once for each month and currency, beside the amount that the system works out;
- a manager hands all open work of an employee to one colleague in one press, all of it or none;
- a line of a draft quotation is corrected or taken off, and the history keeps what it said.

One table, seven columns on three existing tables, two views, one catalog type, thirteen catalog values and twenty-three triggers are added, with nineteen new functions in `app` and eight in `public`. No permission is added. The only existing rows that may change are money accounts of one company that share a name: the oldest keeps it, the newer ones get a part of their own number behind it, with an event each.

## Business Reason

Measured on 2026-12-25 in the local test company: none of the recorded payments named an account, because no screen and no function could set one, so nobody could compare the CRM with a bank statement or a cash count. Office expenses and paid commissions had no place at all. The work of a leaving employee had to be moved record by record. The owner put this step fourth in the release order of 2026-12-27.

## Risks

The seven migrations change live objects:

- `20261228100000`: adds `source_note` to `public.exchange_rates` and four account columns to `public.refunds`; replaces `app.guard_exchange_rate_write`, `app.emit_exchange_rate_set` and `app.forbid_used_account_redenomination`; drops and creates again the payment, supplier payment and refund functions with two more optional parameters; gives the start of a rate a default; creates the account guards, the guard of the decimals a currency has, events, balances and lines; renames accounts that share a name in one company, then creates one unique key on the name;
- `20261228110000`: creates the view `customer_debt_age` in `reporting` and `public`, which runs with the reader's own rights;
- `20261228120000`: creates `public.expenses`, its rules and its events; drops and creates again `app.daily_cash_summary` and `public.daily_cash_summary` with one more column;
- `20261228130000`: adds `statement_date` to `public.payments`, `public.refunds` and `public.expenses`, one guard and one event on each; replaces `app.guard_refund_integrity`; creates `app.mark_statement_lines` and `app.money_posting`; gives `payments` and `refunds` their read and write grants column by column; adds one restrictive row rule to `public.events`;
- `20261228140000`: adds the paid employee and month to `public.expenses`, and creates `app.my_commission_payouts`;
- `20261228150000`: creates `app.open_work`, `app.open_work_counts` and `app.hand_over_work`, and lets signed-in people run `app.can_reach_user`;
- `20261228160000`: creates `app.drop_draft_quotation_line` and `app.correct_quotation_item`.

It moves pinned facts:

- public tables 99 to 100, all under row-level security; catalog types 82 to 83; catalog values 702 to 715; 79 permissions and 329 `role_permissions` rows stay;
- the tables a member may insert into 62 to 63, because of `expenses`;
- the suite grows from 243 files and 6,158 assertions to 250 files and 6,561 assertions;
- the generated API contract names 150 client functions, from 142.

What each new door may do:

- the account functions run with their owner's rights, ask for `VIEW_FINANCIAL_DOCUMENTS` and read only the caller's company. They return every money line of the company, because a balance that hides a line is wrong, and they name a customer only to a reader whose branches hold that customer;
- `app.mark_statement_lines` asks for `RECORD_PAYMENT`, locks the account and marks all the given lines or none. Each line carries the version the person saw, and a line that changed since refuses the whole set. It is the only way to set the mark of a payment or a refund;
- `app.money_posting` answers the account, rate, converted amount and statement date of one payment or refund, only to a reader with `VIEW_FINANCIAL_DOCUMENTS` whose second sign-in step is done;
- the history lines of accounts, expenses and marks ask for the same key and the same second step;
- `app.advance_refund` takes the moment the page saw the refund and refuses when it was saved since;
- `public.expenses` is written under `RECORD_PAYMENT` and read under `VIEW_FINANCIAL_DOCUMENTS`. After the insert a member can change only its account, its mark and its cancel reason; nobody deletes a row;
- `app.my_commission_payouts` returns only the caller's own payouts, and nobody records or cancels their own;
- `app.hand_over_work` asks for `MANAGE_USERS` and reach over the employee, and moves each record through the function or row rule that already governs its move.

Known limits:

- a payment sent before this change under a key and repeated after it is still recognized, because a request that names no account keeps its old digest;
- the opening balance of an account can be corrected after lines were marked. Owner: Claude. Trigger: the first real account. Containment: it needs the bookkeeping right and leaves an entry;
- two people correcting one draft line at the same moment: the last one wins, and the entry keeps what stood before. Owner: Claude. Trigger: a report of a lost correction. Containment: only a draft can be corrected, by a person who can open it;
- a signed-in caller of the API who reads payments or refunds with `select *` is refused and must name the columns, as on every table with a closed column. Owner: Claude. Trigger: an outside client that needs it. Containment: the released application names its columns;
- an account switched off in the same moment as a posting may still take that posting, as if it had come first. Owner: Claude. Trigger: a report of it. Containment: the account's lines show it;
- one posting of 10^14 or more, and a browser preview of a sum above about 9x10^11 with four decimals, are not exact. Owner: Claude. Trigger: a currency that needs such amounts. Containment: the database keeps the stored amounts exact;
- a long list other than the lines of one account is read in pages, twice until both reads agree, and gives up after five reads. Owner: Claude. Trigger: a report that keeps failing. Containment: it shows an error, never a part;
- two writers that take the same work in opposite orders: the database stops one of them, and nothing is half moved. Owner: Claude. Trigger: a repeated report. Containment: the press can be repeated;
- one hand-written SQL transaction that saves a refund twice and then advances it can pass the check of the moment. Owner: Claude. Trigger: a new caller that is not the application. Containment: it needs the refund right;
- a mark set in the very moment a repeated payout is looked up answers "changed meanwhile". Owner: Claude. Trigger: a report of it. Containment: nothing is paid twice, and the next look is right;
- a rate changed in the same instant as the first money that uses it is not caught. Owner: Claude. Trigger: a report of a wrong converted amount. Containment: a rate change needs its own right and leaves an entry;
- no profit and loss, salary total, tax or posting to the ledger. Owner: the project owner. Trigger: the open decision on management finance. Containment: the help texts say what the numbers are;
- nothing hosted is proven. Owner: the project owner. Trigger: the hosting step. Containment: no customer uses the application yet.

The rollback path is a separately authorized corrective migration and a revert of the application files. A payment recorded with an account stays valid without the screens.

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-382 (Complete and released at 4da599db012e5485571dcfc973d259eeb1214545), and the released payment, refund, booking, quotation and user functions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-383-money-accounts-expenses-statements-and-handover.md`
- `supabase/migrations/20261228100000_money_accounts.sql`
- `supabase/migrations/20261228110000_customer_debt_age.sql`
- `supabase/migrations/20261228120000_office_expenses.sql`
- `supabase/migrations/20261228130000_statement_marks.sql`
- `supabase/migrations/20261228140000_commission_payouts.sql`
- `supabase/migrations/20261228150000_hand_over_work.sql`
- `supabase/migrations/20261228160000_correct_a_draft_quotation_line.sql`
- `supabase/tests/244_money_accounts_test.sql`
- `supabase/tests/245_customer_debt_age_test.sql`
- `supabase/tests/246_office_expenses_test.sql`
- `supabase/tests/247_statement_marks_test.sql`
- `supabase/tests/248_commission_payouts_test.sql`
- `supabase/tests/249_hand_over_work_test.sql`
- `supabase/tests/250_correct_a_draft_quotation_line_test.sql`
- `apps/web/e2e/commission.spec.ts`
- `apps/web/e2e/expenses.spec.ts`
- `apps/web/e2e/handover.spec.ts`
- `apps/web/e2e/money-accounts.spec.ts`
- `apps/web/e2e/quotation-correction.spec.ts`
- `apps/web/src/app/[locale]/app/cash/accounts/[id]/export/route.ts`
- `apps/web/src/app/[locale]/app/cash/accounts/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/cash/accounts/page.tsx`
- `apps/web/src/app/[locale]/app/cash/expenses/export/route.ts`
- `apps/web/src/app/[locale]/app/cash/expenses/new/page.tsx`
- `apps/web/src/app/[locale]/app/cash/expenses/page.tsx`
- `apps/web/src/app/[locale]/app/team-sales/commission/page.tsx`
- `apps/web/src/app/actions/money-accounts.ts`
- `apps/web/src/components/crm/debt-age.tsx`
- `apps/web/src/components/crm/expense-forms.tsx`
- `apps/web/src/components/crm/money-account-forms.tsx`
- `apps/web/src/lib/money-accounts.ts`
- `scripts/verify_database.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/83_actor_attribution_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/126_payment_write_capability_parity_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `_ORVION_CANONICAL/31_schema_draft.md`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/rows.ts`
- `apps/web/src/lib/rows.test.ts`
- `apps/web/src/hooks/use-action-state.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/crm-params.test.ts`
- `apps/web/src/lib/sales.ts`
- `apps/web/src/lib/sales.test.ts`
- `apps/web/src/help/en.ts`
- `apps/web/src/help/ar.ts`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/finance.ts`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/src/components/crm/finance-forms.tsx`
- `apps/web/src/components/crm/task-list.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/cash/export/route.ts`
- `apps/web/src/app/[locale]/app/cash/page.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/my-sales/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/statements/page.tsx`
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`
- `apps/web/src/app/[locale]/app/team-sales/page.tsx`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/e2e/finance.spec.ts`
- `apps/web/e2e/notifications.spec.ts`
- `apps/web/e2e/support.ts`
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
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `payments`, `refunds`, `financial_accounts`, `exchange_rates`, `quotation_items` and `users` rows
- `reports/master/MASTER_API_CONTRACT.md`
- `_ORVION_CANONICAL/25_catalog_registry.md`, `_ORVION_CANONICAL/27_event_catalog.md`, `_ORVION_CANONICAL/28_permissions_matrix.md` and `_ORVION_CANONICAL/31_schema_draft.md`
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

Pass 1 Design: 85 literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261228100000_money_accounts.sql`: the money account migration: recorded money names its cash box or bank account (`febc5fe945a6fcc899383c05963d7938b23a0de6`).
- `supabase/migrations/20261228110000_customer_debt_age.sql`: the debt age migration: one view (`d75536eef67a8c53b65c426e65f32413bf7103a8`).
- `supabase/migrations/20261228120000_office_expenses.sql`: the expense migration: one table and its rules (`05b7b9cf8d4f52492f35c41dc170d3ff3ec229a8`).
- `supabase/migrations/20261228130000_statement_marks.sql`: the statement migration: marks on recorded money (`ed8127c5c192dfc1f230d4e5f589250f9ebaf8ad`).
- `supabase/migrations/20261228140000_commission_payouts.sql`: the commission migration: a payout names its employee and month (`f3b88a780d7a8e5bb3d65ad5b0703cd34d754639`).
- `supabase/migrations/20261228150000_hand_over_work.sql`: the hand-over migration: all open work of a person moves (`9e2829a21eca6c7c15957c3f3002d1125cfbafae`).
- `supabase/migrations/20261228160000_correct_a_draft_quotation_line.sql`: the correction migration: a line of a draft quotation changes (`fc6723858cd890d511f279c50296aa821bf04a92`).
- `supabase/tests/244_money_accounts_test.sql`: test 244: money accounts (`8f7e6906386c324360be876e2422b61fd109ab4d`).
- `supabase/tests/245_customer_debt_age_test.sql`: test 245: the age of debt (`1b395968f038250076c18df6e2f6b345d8ae8a6d`).
- `supabase/tests/246_office_expenses_test.sql`: test 246: office expenses (`ca58f833e8e316c4aecc1b1beebb398a06e7c49d`).
- `supabase/tests/247_statement_marks_test.sql`: test 247: statement marks (`b02190b5302fc4f91f0ba7b98de6e7f011fd92d8`).
- `supabase/tests/248_commission_payouts_test.sql`: test 248: commission payouts (`55ec420fa459dfb36132328100c488adbc9eb8e5`).
- `supabase/tests/249_hand_over_work_test.sql`: test 249: handing over work (`9097abc78971114a7e788c221fe0d9847e05b015`).
- `supabase/tests/250_correct_a_draft_quotation_line_test.sql`: test 250: correcting a line (`788b18e2615db3301573b68e8407adc97fb3a71c`).
- `apps/web/e2e/commission.spec.ts`: browser tests of the commission payouts (`ff2dbde888554e3117e8ca5ef0e85c9942790967`).
- `apps/web/e2e/expenses.spec.ts`: browser tests of the office expenses (`45b28fa647a6ddc48897968a917c08b7d174f1cf`).
- `apps/web/e2e/handover.spec.ts`: browser tests of the hand-over (`424ca23c5ff4403b0b7f2dffbc9cdec0146b447c`).
- `apps/web/e2e/money-accounts.spec.ts`: browser tests of the money accounts and marks (`a4f9a3726061a04ccdfb4a63237c5b34a6280241`).
- `apps/web/e2e/quotation-correction.spec.ts`: browser tests of the line correction (`b76c220056146d6956817e987503727853f8cc4e`).
- `apps/web/src/app/[locale]/app/cash/accounts/[id]/export/route.ts`: the export of one account (`4ef852b065d837e14b470fd6ee635371c895e5a2`).
- `apps/web/src/app/[locale]/app/cash/accounts/[id]/page.tsx`: the page of one account (`79060dd9e00abb4b4c04a496d141c78a78277e7a`).
- `apps/web/src/app/[locale]/app/cash/accounts/page.tsx`: the accounts page (`0b59da80610ff22a568dd6bf38c0f99edd8adfff`).
- `apps/web/src/app/[locale]/app/cash/expenses/export/route.ts`: the export of the expenses (`2c851dddec9b4216cdb7247fe9072739cf0fae63`).
- `apps/web/src/app/[locale]/app/cash/expenses/new/page.tsx`: the new expense page (`82461377c0a298fbe9d6870eb2f68d42c18ccb9b`).
- `apps/web/src/app/[locale]/app/cash/expenses/page.tsx`: the expenses page (`b893bc4d4f25f72a4d94c5a0a8e3a1890ea05490`).
- `apps/web/src/app/[locale]/app/team-sales/commission/page.tsx`: the commission page (`206a7405c69fda7a5cdbcee3e57ccd1053cb5431`).
- `apps/web/src/app/actions/money-accounts.ts`: the actions of accounts, expenses and marks (`910361e4e4dd286e70c40f51fdb3ad92a6df69c0`).
- `apps/web/src/components/crm/debt-age.tsx`: the debt age table (`7ab64842131187c84c7063e9b384f203d4dc2147`).
- `apps/web/src/components/crm/expense-forms.tsx`: the expense and commission forms (`1eaf3880f5c40ec6f2d8fd8ca92d6807b3e3f0d3`).
- `apps/web/src/components/crm/money-account-forms.tsx`: the account, rate and mark forms (`f5f4c73f06fd73b707584a7bb7b50dd499a347be`).
- `apps/web/src/lib/money-accounts.ts`: the reads of accounts and expenses (`12146e354a95b307b8f7d2e6ffd8583b2a4372e4`).
- `scripts/verify_database.sql`: the database smoke test: 100 tables, 83 catalog types and 715 catalog values (`a9df64633b5219eed9b224a06e790aa21fe147bd`).
- `supabase/tests/10_grant_model_test.sql`: test 10: the tables a member may insert into (`de6ea497272523b511f5155519b4fd4a36f74804`).
- `supabase/tests/53_api_surface_test.sql`: test 53: the public functions (`65b85abf39ef0297ae65dc54bbcf27f660715ffe`).
- `supabase/tests/83_actor_attribution_test.sql`: test 83: columns that name a person (`329d210aaaa2c8204bb60d1c641f6a3eaae9a1e7`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102: tables under row rules and the account event (`023968ee49d6b25b19fa498fe9821fecaf953c2e`).
- `supabase/tests/126_payment_write_capability_parity_test.sql`: test 126: the payment triggers (`686ac9d4a83f41cc66b984e1a39df094a21688db`).
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: test 187: the named members of each ceiling (`04cdf03a08ad30c60b949d3113b1dd1ace27e961`).
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`: test 257: the signatures of the write-once doors (`be8adba9c5365aff22c63cf63fbf9ec0007eff27`).
- `_ORVION_CANONICAL/25_catalog_registry.md`: canon 25: the expense categories (`88dd49c76fda2f220ec8a15de07a44d0be449f8f`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the new events (`29f0d80674c59830648ddde9389565d14698a5fc`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: who may do each new act (`df8900406e8bf5161dfd1fffcd95068a479bdc33`).
- `_ORVION_CANONICAL/31_schema_draft.md`: canon 31: the new table and columns (`a9c4076903257c166fa3f995052044d6d38afde0`).
- `apps/web/scripts/local-fixture.mjs`: the local test company (`f3789712035b66a6cc0c565155c66662a22e1c1f`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`1138c5009aebca462c89b36138c868e69b458a6b`).
- `apps/web/src/lib/rows.ts`: the reads of more than one page (`54402d45a64834824fa2b5d016c1232cfd294c8b`).
- `apps/web/src/lib/rows.test.ts`: unit tests of the long reads (`5092eab9e31aae7aa1eb5b4a91266d6d945fcab9`).
- `apps/web/src/hooks/use-action-state.ts`: the hook of the writing forms (`05317c4c3e0c928153f4dd3fdbd0b03544cbf423`).
- `apps/web/src/lib/crm.ts`: the record reads (`fb2da56a0c3b58b54cc4bada1e8e750363538449`).
- `apps/web/src/lib/crm-forms.ts`: the form parsers (`e978e4d5732f5278ba1047aed17bf228ce7f2439`).
- `apps/web/src/lib/crm-forms.test.ts`: unit tests of the form parsers (`c369003a7e3114c928d80091ab037a33cfc9031d`).
- `apps/web/src/lib/crm-params.ts`: the page parameters (`6b4d3b69ac6a79925ba4c8e274d81cd0b448a32f`).
- `apps/web/src/lib/crm-params.test.ts`: unit tests of the page parameters (`42b5dafa891da596ee66ee241700479f3d484963`).
- `apps/web/src/lib/sales.ts`: the sales figures (`e6a320aadd06ff77eeba4fa04e7a62fd5b816a6f`).
- `apps/web/src/lib/sales.test.ts`: unit tests of the sales figures (`8ba3ac59e9c6591d33761296c806713dfd880f5a`).
- `apps/web/src/help/en.ts`: the English help (`7d7adb225338555651e77df07f83fcdf41338d3f`).
- `apps/web/src/help/ar.ts`: the Arabic help (`e826f3b2a3db1d3a9d6a7fa623ef1fe2860b3f9d`).
- `apps/web/src/app/actions/admin.ts`: the administration actions (`5871eaf4df46b8a2eef6fca99678807338dcd5a0`).
- `apps/web/src/app/actions/crm.ts`: the record actions (`7fefcd0a6bea532fc58f9679cdf2222ef7b07e35`).
- `apps/web/src/app/actions/finance.ts`: the finance actions (`8d166a028ecee3a3f206cf438ad68ea7b2ae5a2f`).
- `apps/web/src/components/crm/admin-forms.tsx`: the administration forms (`fe8d3e1e98d1a4e8016a7870b8b44b7c4514b872`).
- `apps/web/src/components/crm/finance-forms.tsx`: the finance forms (`3268b9335bcbdd0f0a5806ae2451b1f27dcfc835`).
- `apps/web/src/components/crm/task-list.tsx`: the task list (`a7776113da4db483880090b5c85abf2b4ecd47f5`).
- `apps/web/src/components/crm/write-forms.tsx`: the record forms (`8834203db6945d74fe2a158fb9c82bbda6524867`).
- `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx`: the employee page (`ae3881d3d488f5a8df281a8fa21185006f2c70e6`).
- `apps/web/src/app/[locale]/app/cash/export/route.ts`: the daily cash export (`dc813e4cceac56c50bb01017a7603979ad9e4913`).
- `apps/web/src/app/[locale]/app/cash/page.tsx`: the daily cash page (`fb96f8733529061af9fe7e9d7a7d39b220f8e5fc`).
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`: the customer page (`ad526b283d27ad920fa420f28fe4a7aa2337988a`).
- `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx`: the invoice page (`a914e97b89f82743911397ccbee2b6d401fb9e4b`).
- `apps/web/src/app/[locale]/app/my-sales/page.tsx`: the own sales page (`8bd6fee520f0c8e7f0fbf7795d45918777e0d70d`).
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`: the quotation page (`c5a0ad41ce6e7470710125592f5a29688853b483`).
- `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx`: the refund page (`df78fd78af3938415b9de8177ae10e951c9fb004`).
- `apps/web/src/app/[locale]/app/statements/page.tsx`: the statements page (`e57cdb9d76fb82a7cfcee6cb24d254be8e18ac34`).
- `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx`: the supplier payment page (`caf80423792872b04295cfa8691f157043ea1a46`).
- `apps/web/src/app/[locale]/app/team-sales/page.tsx`: the team sales page (`eab37653082b161634aac2dff5cd5744f22d3489`).
- `apps/web/messages/en.json`: the English texts (`86fad5be6b523e03bcfc8089ddd6589f5b4d4ce3`).
- `apps/web/messages/ar.json`: the Arabic texts (`84bc5927a0e3e04f0d4018960f12e7f983a3a5d7`).
- `apps/web/e2e/finance.spec.ts`: the finance browser tests (`122c623557b656cbad034c3d1417617faa33ad19`).
- `apps/web/e2e/notifications.spec.ts`: the notification browser tests (`9699046efffa7165b40f2835dbab6234d8dcef7d`).
- `apps/web/e2e/support.ts`: the shared helper of the browser tests (`87c63b190f2abedce1023ac14212bd1f64cd33b0`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`e23a850354ba76a2d4be927ff9660efac40f22c6`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register (`1dbc116e2d7e4ae690297207bb4571458aabdfad`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition (`e16a80e030f50a50d6ba5fbc305aafd94591df1e`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the execution plan (`9505f636af49cda59b602edabc78d81208af7889`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 330 migrations and the measured suite (`63f2d9d7a4e9e118e43aacfbca075896e0672f94`).

The rule that freezes a used rate and the rule that freezes a used account keep their one home each; both now also know the expenses.

The manifest carries the pre-deploy Live state until the Primary readback.

Pass 2 Adversarial Review: The rejected alternatives:

- posting every payment to the ledger: the choice of revenue and cost accounts is the company's, and nobody has made it;
- a table of bank statement lines with a file import: no sample of a bank or airline file is held, and a mark with a date answers the question;
- `payments.verified_at` as the mark: the register records that column as a second copy of the approval workflow, and refunds and expenses have none;
- an expense that can be edited: a changed amount would rewrite a day that was already counted;
- a table of commission payouts: a payout is an expense with an employee and a month, and one more table would need its own balances, marks and cancels;
- an amount forced to equal the worked-out commission: when a commission counts as earned is the company's policy;
- a hand-over that skips what the manager cannot move: the employee would leave with work that nobody sees;
- a direct delete right on quotation lines: a line would vanish without an entry.

Independent check: Codex, an agent that did not write this change, accepted its content at commit `c39b311` with two low findings (Workbench `data/records/batch6/fe4/v1-4-accounting/independent/FINDINGS-codex-s4-run10.md`) and its placement on the words-first version at commit `83444fd` (`data/records/batch6/fe4/words-first/independent/FINDINGS-codex-words-run3.md`). It read the source and ran scenarios with mocked answers and no database test. After that only checks changed: the released corrections of tests 110, 233 and 234, and the smoke test, which expects 100 tables, 83 catalog types and 715 catalog values. Both low findings, S4Y-04 and S4Z-01, are among the known limits of this contract.

Pass 3 Evidence Refresh: 2027-01-02.

Mutation and overlap evidence, on a local stack: 245 deliberate faults, one at a time, in the new and replaced functions, the row rules, the grants and the triggers: every one fails a test (Workbench `data/records/batch6/fe4/spec383/checks/faults.txt`). Twenty-four checks of two sessions that truly overlap pass (`checks/overlap.txt`).

On separate, empty local stacks, on the exact payload tree `faae2f82ed0becad87b4c179a44a412c22947263` or on a tree that differs from it only by the generated contract, the master reports and the manifest:

- the full pgTAP suite passes: 250 files / 6,561 assertions;
- the HTTP checks pass: 525 checks in six scripts, 0 failed, and the invitation script;
- type check, lint, Vitest (493 passed) and Knip exit 0, and the browser suite passes 408 at phone and desktop size with zero axe violations;
- the browser checks of account security, recovery and suspension pass: 26, 30 and 30.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2027-01-02T08:34Z (`primary-preflight-read.log`):

- 323 migrations, latest `20261227200000`, fingerprint `c63c40edce1cc30f1b2e1aa7127252b5`, and no version from 20261228100000 on;
- 99 public tables, 82 catalog types, 702 values, 79 permissions and 329 `role_permissions` rows;
- no `expenses` table, none of the seven new columns and none of the nineteen new `app` functions;
- `payments`, `refunds`, `financial_accounts`, `exchange_rates`, `quotations` and `quotation_items` hold 0 rows, so no account is renamed.

Recheck live at the deployment boundary.

Selected Version: SPEC-383; selected: the next unreserved number after the contract of V1 step 3, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `record_payment`, `record_supplier_payment`, `advance_refund` (more optional parameters) | Payment, supplier payment and refund forms; API readers | WRITE | Test 244: a call without an account works as before and is written once; test 257 pins the signatures; `money-accounts.spec.ts` |
| `financial_account_balances`, `financial_account_movements` (new) | Accounts pages and their export | WRITE | Test 244: each line, the balance after it, and a name only inside the reader's branches |
| `financial_accounts` and `exchange_rates` (new events, one unique name) | Accounts page; history | WRITE | Tests 102, 244 and 246: a used account and a used rate stay as they were |
| `customer_debt_age` (new view) | Statements page | WRITE | Test 245: the parts add up to the outstanding balance; another branch and company see their own rows only |
| `expenses` (new) | Expenses pages; daily cash; account lines | WRITE | Test 246; `expenses.spec.ts` |
| `daily_cash_summary` (one more column) | Daily cash page and export | WRITE | Test 246: the other columns keep their figures |
| `statement_date`, `mark_statement_lines` (new) | Account page | WRITE | Test 247; `money-accounts.spec.ts` |
| Column grants of `payments` and `refunds`; `money_posting` (new) | Payment and refund pages; API readers | WRITE | Tests 113 and 247: every column that was open stays open, and the new ones are read through the function with the finance key |
| Row rule on `events` | History pages; API readers | WRITE | Tests 186, 246 and 247: lines of accounts, expenses and marks need the finance key, and every other line stays as it was |
| Commission payouts, `my_commission_payouts` (new) | Commission page; own sales page | WRITE | Test 248; `commission.spec.ts` |
| `open_work_counts`, `hand_over_work` (new) | Employee page | WRITE | Test 249; `handover.spec.ts` |
| `correct_quotation_item` (new) | Quotation page | WRITE | Test 250; `quotation-correction.spec.ts` |
| Generated database types and API contract | Web application; API readers | WRITE | Regenerated by the native method; the diff check exits 0. |
| `scripts/verify_database.sql` (99 to 100 tables, 82 to 83 catalog types, 702 to 715 catalog values) | The database smoke test, locally and in Migration CI | WRITE | The migrations add the table, the list and the thirteen values; with the old numbers the smoke test stops. Only the numbers and their history lines change |
| Invoice balances and allocations | Finance | UNAFFECTED | The account of a payment is not part of any invoice sum; the full suite passes. |
| Tenant isolation and every other refusal | All tables | UNAFFECTED | The full suite passes 250 files and 6,561 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 87 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 86 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 88 | Step 89 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 86 | Step 87 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 87 | Step 88 | Step 89 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.record_payment`, the write-once keys, `app.authorize`, `app.record_event`, `app.reassign_lead`, `app.reassign_booking_item`, `app.assign_task`, the catalog and subscription guards, row-level security and the column grants.

Added Property: money that names an account carries the amount in that account's currency at a recorded rate; money marked on a statement is frozen; an expense is never rewritten or deleted; one commission is paid for each employee, month and currency; open work moves whole or not at all; a changed quotation line leaves its earlier text.

Causal Negative: each of the 245 deliberate faults above fails a test, and the same tests pass on the unchanged migrations.

Positive Test Design: a payment, a refund and an expense in two currencies give the balance worked out by hand; lines marked with a date give the balance of the statement; every kind of open work of one employee reaches the colleague; a corrected line gives the new total.

Negative Test Design:

- another company sees and changes no account, expense, mark, payout, open work or line, and a person without the right is refused by each function;
- money through an account of another currency without a rate, with a rate of another pair or with a rate that starts later is refused;
- a switched-off account takes no new money;
- marked money, a used rate and a used account refuse a change by any door;
- a set of lines with one line that is already marked, changed since it was read or belongs to another account marks nothing;
- a member without the finance key reads neither the account of a refund nor a statement date nor the history of a mark, and nobody writes a mark past the function;
- an employee neither records nor cancels the own commission, and a second payout for the same month and currency is refused;
- work that the manager cannot move stops the whole hand-over;
- a refund saved since the page was read is not advanced;
- a line of a sent quotation is refused.

Non-Empty Population Obligation: Before testing the refusals, tests 244 to 250 create two companies with members, accounts, payments, refunds, expenses, quotations and open work that the refusals touch.

Mutation Obligation: 245 deliberate faults, one at a time, in the new and replaced functions, the row rules, the grants and the triggers: every one fails a test (Workbench `data/records/batch6/fe4/spec383/checks/faults.txt`). Twenty-four checks of two sessions that truly overlap pass (`checks/overlap.txt`).

Post-Implementation Proof Obligation: All of the following must hold:

- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the seven ledger rows, the table with its row rules and column grants, the seven columns with their keys, the two views, the nineteen new `app` and eight new `public` functions with their grants, the column grants of `payments` and `refunds`, the row rule on `events`, the twenty-three triggers, the catalog type and the thirteen values;
- on Primary the role `anon` can run none of the new functions and read neither view nor table;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261228100000_money_accounts.sql` contains `-- Money accounts: a payment or a completed refund can name the cash box or bank account it moved through.`; if so record Already Applied when its Git blob is febc5fe945a6fcc899383c05963d7938b23a0de6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the money account migration: recorded money names its cash box or bank account), and change nothing else:

   ```text
   -- Money accounts: a payment or a completed refund can name the cash box or bank account it moved through.
   --
   -- WHAT WAS THERE. `financial_accounts`, `exchange_rates` and the FA-2 guard on `payments` exist, but no function takes an
   -- account, so every payment has none, and a refund has no column for one. FA-2 (owner, 2026-09-09) is used as it is: an
   -- account in another currency needs a recorded rate for exactly that pair. An invoice is still paid only in its own currency.
   --
   -- WHAT THIS ADDS. (1) Account and rate on the three functions that move money, optional, so every old call still works.
   -- (2) The same rule for refunds. (3) The source of a rate, beside its date and its setter (owner note P-02, 2026-12-23).
   -- (4) A switched-off account takes no new money. (5) A trace for a new account and for every later change. (6) Two reads:
   -- the balances, and one account's movements. Money with no account is shown as such, never hidden in a total.

   -- 1. The source of a rate, in words ("Central bank, sell rate"). Frozen with the rate once recorded money cites it.
   alter table public.exchange_rates add column source_note text
       constraint exchange_rates_source_note_check check (length(btrim(source_note)) between 1 and 200);
   -- A rate sent without a time starts when it is saved, the same instant as created_at, so the same form sent again can tell.
   alter table public.exchange_rates alter column effective_at set default now();

   CREATE OR REPLACE FUNCTION app.guard_exchange_rate_write()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   begin
       if tg_op = 'UPDATE'
          and (new.tenant_id, new.from_currency_code, new.to_currency_code, new.rate, new.effective_at, new.source_note)
              is distinct from (old.tenant_id, old.from_currency_code, old.to_currency_code, old.rate, old.effective_at, old.source_note) then
           -- Wait for money that is still going in at this rate: its foreign key holds the row, and only then is it visible below.
           perform 1 from public.exchange_rates r where r.tenant_id = old.tenant_id and r.id = old.id for update;
           if exists (select 1 from public.booking_items b
                       where b.tenant_id = old.tenant_id and b.exchange_rate_id = old.id)
              or exists (select 1 from public.payments p
                          where p.tenant_id = old.tenant_id and p.exchange_rate_id = old.id)
              or exists (select 1 from public.refunds r
                          where r.tenant_id = old.tenant_id and r.exchange_rate_id = old.id)
              or exists (select 1 from public.payment_allocations a
                          where a.tenant_id = old.tenant_id and a.exchange_rate_id = old.id)
              or exists (select 1 from public.exchange_rate_adjustments x
                          where x.tenant_id = old.tenant_id
                            and (x.original_exchange_rate_id = old.id or x.new_exchange_rate_id = old.id)) then
               raise exception 'exchange rate % is cited by recorded money: set a new rate and record an adjustment', old.id
                   using errcode = 'check_violation';
           end if;
       end if;
       if (select auth.uid()) is null then
           return new;
       end if;
       perform app.authorize('SET_EXCHANGE_RATE');
       return new;
   end;
   $function$;

   CREATE OR REPLACE FUNCTION app.emit_exchange_rate_set()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_prev jsonb;
       v_next jsonb;
   begin
       v_next := jsonb_build_object('from_currency_code', new.from_currency_code, 'to_currency_code', new.to_currency_code,
           'rate', new.rate, 'effective_at', new.effective_at, 'source_note', new.source_note);
       if tg_op = 'UPDATE' then
           v_prev := jsonb_build_object('from_currency_code', old.from_currency_code, 'to_currency_code', old.to_currency_code,
               'rate', old.rate, 'effective_at', old.effective_at, 'source_note', old.source_note);
           if v_prev = v_next then
               return null;
           end if;
       end if;
       perform app.record_event(
           new.tenant_id, 'exchange_rate_set', 'exchange_rate', new.id,
           null, null, null, null,
           jsonb_build_object('exchange_rate_id', new.id, 'previous', v_prev, 'current', v_next),
           'critical');
       return null;
   end;
   $function$;

   -- 2. A refund names its account when it is completed, because that is when the money moves.
   alter table public.refunds
       add column financial_account_id uuid,
       add column exchange_rate_id uuid,
       add column account_currency_code text,
       add column account_amount numeric(18, 4),
       add constraint refunds_financial_account_id_fkey foreign key (tenant_id, financial_account_id)
           references public.financial_accounts (tenant_id, id) on delete restrict,
       add constraint refunds_exchange_rate_id_fkey foreign key (tenant_id, exchange_rate_id)
           references public.exchange_rates (tenant_id, id) on delete restrict,
       add constraint refunds_account_currency_code_fkey foreign key (account_currency_code)
           references public.currencies (code) on delete restrict,
       add constraint refunds_account_when_completed_check
           check (financial_account_id is null or refund_status_code = 'completed'),
       -- What left the account is an amount with its currency, from a named account, or nothing at all.
       add constraint refunds_account_amount_needs_currency_check
           check ((account_amount is null) = (account_currency_code is null)
              and (account_amount is null) = (financial_account_id is null)
              and (exchange_rate_id is null or financial_account_id is not null)),
       add constraint refunds_account_amount_no_nan_check check (account_amount is distinct from 'NaN'::numeric),
       add constraint refunds_account_amount_nonneg_check check (account_amount is null or account_amount >= 0);

   create index refunds_financial_account_id_idx on public.refunds (tenant_id, financial_account_id)
       where financial_account_id is not null;
   create index refunds_exchange_rate_id_idx on public.refunds (tenant_id, exchange_rate_id) where exchange_rate_id is not null;
   create index payments_financial_account_id_idx on public.payments (tenant_id, financial_account_id)
       where financial_account_id is not null;

   -- FA-2's rule for a row that is not a payment. `payments` keeps its own ratified guard, which also freezes a verified
   -- payment; a refund has no verification step. The account's currency and amount are derived, never accepted. The account and
   -- the rate are held (`for key share`) while they are read, so neither can change between this and the row that uses it.
   create function app.guard_account_posting()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_currency text;
       v_rate record;
   begin
       -- This reads past the row rules, so a signed-in caller gets no answer about another company's accounts and rates.
       if (select auth.uid()) is not null and new.tenant_id is distinct from app.current_tenant_id() then
           raise exception 'this money is not in your tenant' using errcode = '42501';
       end if;
       if new.financial_account_id is null then
           if new.exchange_rate_id is not null then
               raise exception 'money with no account cannot carry an exchange rate: there is no account currency to convert into'
                   using errcode = '23514';
           end if;
           new.account_currency_code := null;
           new.account_amount := null;
           return new;
       end if;

       select a.currency_code into v_currency
       from public.financial_accounts a
       where a.id = new.financial_account_id and a.tenant_id = new.tenant_id
       for key share;
       if not found then
           return new; -- the foreign key refuses it
       end if;

       new.account_currency_code := v_currency;
       if new.currency_code = v_currency then
           if new.exchange_rate_id is not null then
               raise exception 'currency % already matches the account: no exchange rate may be attached', new.currency_code
                   using errcode = '23514';
           end if;
           new.account_amount := new.amount;
           return new;
       end if;

       if new.exchange_rate_id is null then
           raise exception 'cross-currency posting refused: % money through a % account requires an explicit exchange_rate_id (FA-2)',
               new.currency_code, v_currency using errcode = '23514';
       end if;
       select r.rate, r.from_currency_code, r.to_currency_code into v_rate
       from public.exchange_rates r
       where r.id = new.exchange_rate_id and r.tenant_id = new.tenant_id
       for key share;
       if not found then
           raise exception 'exchange rate is not in your tenant' using errcode = '23514';
       end if;
       if v_rate.from_currency_code is distinct from new.currency_code or v_rate.to_currency_code is distinct from v_currency then
           raise exception 'exchange rate converts % -> %, but this posting converts % -> %',
               v_rate.from_currency_code, v_rate.to_currency_code, new.currency_code, v_currency using errcode = '23514';
       end if;
       new.account_amount := new.amount * v_rate.rate;
       return new;
   end;
   $$;
   revoke all on function app.guard_account_posting() from public, anon, authenticated;

   -- Triggers fire in the order of their names: this one after the guards that ask for the caller's key, because its refusals
   -- name the currency of the account.
   create trigger refunds_guard_money_account_posting before insert or update on public.refunds
       for each row execute function app.guard_account_posting();

   -- 3. A switched-off account takes no new money (money already in it stays readable and unchanged), and money is never
   -- converted at a rate that started after it moved, whichever of the two is written last.
   create function app.guard_money_account_is_open()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_starts timestamptz;
       v_active boolean;
   begin
       if (select auth.uid()) is not null and new.tenant_id is distinct from app.current_tenant_id() then
           raise exception 'this money is not in your tenant' using errcode = '42501';
       end if;
       -- On a payment this runs before the guard that asks for the key, so it asks first: without the key no answer about the
       -- account or the rate. The guards of a refund and of an expense have asked by now.
       if tg_table_name = 'payments' and (select auth.uid()) is not null then
           if tg_op = 'INSERT' then
               perform app.authorize('RECORD_PAYMENT');
           elsif (new.financial_account_id, new.exchange_rate_id, new.paid_at) is distinct from (old.financial_account_id, old.exchange_rate_id, old.paid_at) then
               perform app.authorize('RECORD_PAYMENT');
           end if;
       end if;
       -- Held while read, as in `guard_account_posting`: on a payment this runs before the ratified guard derives the amount.
       select a.is_active into v_active from public.financial_accounts a
        where a.tenant_id = new.tenant_id and a.id = new.financial_account_id for key share;
       select r.effective_at into v_starts from public.exchange_rates r
        where r.tenant_id = new.tenant_id and r.id = new.exchange_rate_id for key share;
       if v_starts > coalesce((to_jsonb(new) ->> 'paid_at')::timestamptz, (to_jsonb(new) ->> 'completed_at')::timestamptz, now()) then
           raise exception 'the exchange rate starts after the money moved' using errcode = '23514';
       end if;
       if tg_op = 'UPDATE' and new.financial_account_id is not distinct from old.financial_account_id then
           return new;
       end if;
       if not v_active then
           raise exception 'this money account is switched off' using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke all on function app.guard_money_account_is_open() from public, anon, authenticated;

   -- Triggers fire in the order of their names: this one before `payments_guard_currency_conversion`.
   create trigger payments_guard_account_is_open before insert or update of financial_account_id, exchange_rate_id, paid_at on public.payments
       for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();
   create trigger refunds_guard_money_account_is_open before insert or update of financial_account_id, exchange_rate_id, completed_at on public.refunds
       for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();

   -- An amount is in steps its currency has: a pound's third decimal would be counted and shown as nothing. The trigger names the
   -- column. An older row that already has a finer one keeps it until it is changed.
   create function app.guard_amount_step()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_amount numeric := (to_jsonb(new) ->> tg_argv[0])::numeric;
   begin
       if tg_op = 'UPDATE' then
           if new.currency_code = old.currency_code and v_amount is not distinct from (to_jsonb(old) ->> tg_argv[0])::numeric then
               return new;
           end if;
       end if;
       if v_amount <> round(v_amount, (select c.decimal_places from public.currencies c where c.code = new.currency_code)) then
           raise exception 'the amount has more decimals than its currency' using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke all on function app.guard_amount_step() from public, anon, authenticated;
   create trigger financial_accounts_guard_amount_step before insert or update of opening_balance, currency_code on public.financial_accounts
       for each row execute function app.guard_amount_step('opening_balance');

   -- A completed refund is money moved through the account too, so it also fixes the account's currency and type.
   CREATE OR REPLACE FUNCTION app.forbid_used_account_redenomination()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_column text;
   begin
       if new.currency_code is not distinct from old.currency_code
          and new.financial_account_type_code is not distinct from old.financial_account_type_code then
           return new;
       end if;

       -- Wait for money that is still going in: its foreign key holds the account, and only then is it visible below.
       perform 1 from public.financial_accounts a where a.tenant_id = old.tenant_id and a.id = old.id for update;

       -- Tenant-qualified even though RLS is bypassed here, because it is bypassed here: the composite
       -- FK guarantees a payment's account is in its own tenant, and this predicate says so out loud
       -- rather than relying on the reader to remember it.
       if exists (
           select 1
           from public.payments p
           where p.tenant_id            = old.tenant_id
             and p.financial_account_id = old.id
       ) or exists (
           select 1 from public.refunds r where r.tenant_id = old.tenant_id and r.financial_account_id = old.id
       ) then
           v_column := case
               when new.currency_code is distinct from old.currency_code then 'currency_code'
               else 'financial_account_type_code'
           end;
           raise exception
               'financial_accounts.% is fixed once money has moved through the account: '
               'payments are already recorded against account %',
               v_column, old.id
               using errcode = '42501';
       end if;

       return new;
   end
   $function$;

   -- 4. The trace. `financial_account_created` was registered with no producer; a later change gets one new name.
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
   values (null, 'event_type', 'money_account_changed', 'Money Account Changed', 952, true, true);

   create function app.emit_money_account_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_new jsonb := to_jsonb(new);
       v_old jsonb;
       v_cols text[] := case when tg_table_name = 'financial_accounts'
           then array['name', 'financial_account_type_code', 'currency_code', 'opening_balance', 'is_active']
           else array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount'] end;
       v_prev jsonb;
       v_next jsonb;
   begin
       select jsonb_object_agg(c, v_new -> c) into v_next from unnest(v_cols) as c;
       if tg_op = 'INSERT' then
           perform app.record_event(new.tenant_id, 'financial_account_created', 'financial_account', new.id, app.current_user_id(),
               null, null, null, v_next, 'info');
           return null;
       end if;
       v_old := to_jsonb(old);
       select jsonb_object_agg(c, v_old -> c) into v_prev from unnest(v_cols) as c;
       if v_prev is distinct from v_next then
           perform app.record_event(new.tenant_id, 'money_account_changed',
               case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' else 'refund' end,
               new.id, app.current_user_id(), null, null, null,
               jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return null;
   end;
   $$;
   revoke all on function app.emit_money_account_event() from public, anon, authenticated;

   create trigger financial_accounts_emit_event after insert or update on public.financial_accounts
       for each row execute function app.emit_money_account_event();
   -- Two accounts of one company never share a name. Nothing stopped that before, so of accounts that already do, the oldest
   -- keeps its name and each other one gets the start of its id behind it, as much of it as makes the name free, with the trace
   -- above. A company whose subscription ended is included: this is the upgrade, not the company writing.
   alter table public.financial_accounts disable trigger financial_accounts_enforce_subscription_write_gate;
   do $$
   declare
       v_twin record;
       v_name text;
       v_size integer;
   begin
       for v_twin in
           select d.* from (select x.id, x.tenant_id, btrim(x.name) as name,
                                   row_number() over (partition by x.tenant_id, lower(btrim(x.name)) order by x.created_at, x.id) as n
                            from public.financial_accounts x) d
           where d.n > 1 order by d.tenant_id, d.name, d.n
       loop
           v_size := 8;
           loop
               v_name := v_twin.name || ' (' || left(v_twin.id::text, v_size) || repeat('+', v_size - 36) || ')';
               exit when not exists (select 1 from public.financial_accounts x
                                     where x.tenant_id = v_twin.tenant_id and lower(btrim(x.name)) = lower(v_name));
               v_size := v_size + 1;
           end loop;
           update public.financial_accounts set name = v_name where id = v_twin.id;
       end loop;
   end $$;
   alter table public.financial_accounts enable trigger financial_accounts_enforce_subscription_write_gate;
   create unique index financial_accounts_tenant_name_key on public.financial_accounts (tenant_id, lower(btrim(name)));
   create trigger payments_emit_account_change after update of financial_account_id, exchange_rate_id on public.payments
       for each row execute function app.emit_money_account_event();
   -- Completing a refund already records `refund_completed`; only a later change of its account is news.
   create trigger refunds_emit_account_change after update of financial_account_id, exchange_rate_id on public.refunds
       for each row when (old.refund_status_code = 'completed') execute function app.emit_money_account_event();

   -- 5. The three functions that move money. A new argument makes a new signature, so the old one goes first.
   drop function public.record_payment(uuid, numeric, text, timestamptz, text, uuid);
   drop function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid);
   drop function app.record_payment(uuid, numeric, text, timestamptz, text);
   drop function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid);
   drop function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid);
   drop function app.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text);
   drop function public.advance_refund(uuid, text, text);
   drop function app.advance_refund(uuid, text, text);

   CREATE OR REPLACE FUNCTION app.record_payment(p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone DEFAULT now(), p_reference_number text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_inv record;
       v_already numeric;
       v_remaining numeric;
       v_payment_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_amount is null or p_amount <= 0 then
           raise exception 'payment amount must be greater than zero';
       end if;
       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'payment_method' and code = p_payment_method_code
       ) then
           raise exception 'unknown payment_method: %', p_payment_method_code;
       end if;

       select id, customer_id, booking_id, booking_item_id, currency_code, total_amount, status_code, voided_at, is_archived
         into v_inv
       from public.invoices
       where id = p_invoice_id and tenant_id = v_tenant;
       if not found then
           raise exception 'invoice is not in your tenant';
       end if;
       if v_inv.is_archived or v_inv.voided_at is not null then
           raise exception 'invoice is archived or voided';
       end if;
       if v_inv.status_code not in ('issued', 'partially_paid', 'overdue') then
           raise exception 'only an issued/partially_paid/overdue invoice can be paid (is %)', v_inv.status_code;
       end if;

       perform app.authorize('RECORD_PAYMENT');

       -- Serialise allocation for this invoice so concurrent payments cannot over-allocate.
       perform pg_advisory_xact_lock(hashtextextended(p_invoice_id::text, 0));

       select coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) into v_already
       from public.payment_allocations pa
       where pa.invoice_id = p_invoice_id and pa.tenant_id = v_tenant;

       v_remaining := v_inv.total_amount - v_already;
       if p_amount > v_remaining then
           raise exception 'payment % exceeds invoice outstanding % (total %, already allocated %)',
               p_amount, v_remaining, v_inv.total_amount, v_already;
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       insert into public.payments (
           tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id, currency_code,
           payment_method_code, reference_number, amount, paid_at, received_by, created_by,
           financial_account_id, exchange_rate_id
       ) values (
           v_tenant, 'customer_payment', v_inv.customer_id, v_inv.booking_id, v_inv.booking_item_id, v_inv.currency_code,
           p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor,
           p_financial_account_id, p_exchange_rate_id
       ) returning id into v_payment_id;

       -- PAY-5 / FIN-11: `payment_allocations_settle_invoice` moves the invoice to partially_paid / paid
       -- and records invoice_partially_paid / invoice_paid on every door.
       insert into public.payment_allocations (
           tenant_id, payment_id, invoice_id, allocated_amount, currency_code, created_by
       ) values (
           v_tenant, v_payment_id, p_invoice_id, p_amount, v_inv.currency_code, v_actor
       );

       -- PAY-3: `payment_recorded` is produced at commit by `payments_emit_recorded` on every door,
       -- from this payment and the allocation above.

       return v_payment_id;
   end;
   $function$;

   CREATE OR REPLACE FUNCTION app.record_supplier_payment(p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid DEFAULT NULL::uuid, p_paid_at timestamp with time zone DEFAULT now(), p_reference_number text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_payment_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_amount is null or p_amount <= 0 then
           raise exception 'payment amount must be greater than zero';
       end if;
       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'payment_method' and code = p_payment_method_code
       ) then
           raise exception 'unknown payment_method: %', p_payment_method_code;
       end if;

       perform 1 from public.suppliers where id = p_supplier_id and tenant_id = v_tenant;
       if not found then
           raise exception 'supplier is not in your tenant';
       end if;
       if p_booking_id is not null then
           perform 1 from public.bookings where id = p_booking_id and tenant_id = v_tenant;
           if not found then
               raise exception 'booking is not in your tenant';
           end if;
       end if;

       perform app.authorize('RECORD_PAYMENT');

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       insert into public.payments (
           tenant_id, payment_direction_code, supplier_id, booking_id, currency_code,
           payment_method_code, reference_number, amount, paid_at, received_by, created_by,
           financial_account_id, exchange_rate_id
       ) values (
           v_tenant, 'supplier_payment', p_supplier_id, p_booking_id, p_currency_code,
           p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor,
           p_financial_account_id, p_exchange_rate_id
       ) returning id into v_payment_id;

       -- PAY-3: `supplier_payment_recorded` is produced at commit by `payments_emit_recorded` on every
       -- door, from this row.

       return v_payment_id;
   end;
   $function$;

   CREATE OR REPLACE FUNCTION app.advance_refund(p_refund_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_financial_account_id uuid DEFAULT NULL::uuid, p_exchange_rate_id uuid DEFAULT NULL::uuid, p_seen_updated_at timestamptz DEFAULT NULL::timestamptz)
    RETURNS text
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_rf record;
       v_event text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       select id, refund_status_code, customer_id, amount, currency_code, updated_at
         into v_rf
       from public.refunds
       where id = p_refund_id and tenant_id = v_tenant
       for update; -- a second completion waits here, then finds the refund already completed
       if not found then
           raise exception 'refund is not in your tenant';
       end if;

       select t.ev into v_event
       from (values
           ('requested',  'approved',   'refund_approved'),
           ('requested',  'rejected',   'refund_rejected'),
           ('requested',  'cancelled',  'refund_cancelled'),
           ('approved',   'processing', 'refund_processing'),
           ('approved',   'completed',  'refund_completed'),
           ('approved',   'cancelled',  'refund_cancelled'),
           ('processing', 'completed',  'refund_completed'),
           ('processing', 'cancelled',  'refund_cancelled')
       ) as t(frm, to_s, ev)
       where t.frm = v_rf.refund_status_code and t.to_s = p_to_status;

       if v_event is null then
           raise exception 'refund transition not allowed: % -> %', v_rf.refund_status_code, p_to_status;
       end if;

       perform app.authorize('RECORD_REFUND');

       -- A person decides on the refund their page showed. Read under the lock, so a correction cannot slip in between.
       if p_seen_updated_at is not null and p_seen_updated_at is distinct from v_rf.updated_at then
           raise exception 'the refund was changed since you opened it' using errcode = 'P0001';
       end if;

       if p_to_status <> 'completed' and (p_financial_account_id is not null or p_exchange_rate_id is not null) then
           raise exception 'only a completed refund names the account its money moved through' using errcode = '22023';
       end if;

       perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
       update public.refunds
       set refund_status_code = p_to_status,
           completed_at = case when p_to_status = 'completed' then now() else completed_at end,
           financial_account_id = p_financial_account_id,
           exchange_rate_id = p_exchange_rate_id,
           updated_at = now()
       where id = p_refund_id;

       return p_to_status;
   end;
   $function$;

   -- The doors of the two payments stay the write-once ones (20261226110000): the account and the rate are part of the
   -- request, so the same key with another account is refused, never answered with the first payment.
   create function app.record_payment_once(
       p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null,
       p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to((jsonb_build_array(
               p_invoice_id, p_amount, p_payment_method_code, p_paid_at, p_reference_number)
               -- Without either, the request is the one a form opened before this change sends again.
               || case when p_financial_account_id is null and p_exchange_rate_id is null then '[]'::jsonb
                       else jsonb_build_array(p_financial_account_id, p_exchange_rate_id) end)::text, 'UTF8')), 'hex');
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
           p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number,
           p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('record_payment', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   create function public.record_payment(
       p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null,
       p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.record_payment_once(
       p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
       p_paid_at => p_paid_at, p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key,
       p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id)
   $function$;

   create function app.record_supplier_payment_once(
       p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
       p_booking_id uuid default null, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null,
       p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
    returns uuid
    language plpgsql
    set search_path to ''
   as $function$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to((jsonb_build_array(
               p_supplier_id, p_amount, p_currency_code, p_payment_method_code, p_booking_id, p_paid_at,
               p_reference_number)
               -- Without either, the request is the one a form opened before this change sends again.
               || case when p_financial_account_id is null and p_exchange_rate_id is null then '[]'::jsonb
                       else jsonb_build_array(p_financial_account_id, p_exchange_rate_id) end)::text, 'UTF8')), 'hex');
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
           p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number,
           p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $function$;

   create function public.record_supplier_payment(
       p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
       p_booking_id uuid default null, p_paid_at timestamptz default null,
       p_reference_number text default null, p_idempotency_key uuid default null,
       p_financial_account_id uuid default null, p_exchange_rate_id uuid default null)
    returns uuid
    language sql
    set search_path to ''
   as $function$
     select app.record_supplier_payment_once(
       p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
       p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id, p_paid_at => p_paid_at,
       p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key,
       p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id)
   $function$;

   create function public.advance_refund(p_refund_id uuid, p_to_status text, p_reason text default null,
       p_financial_account_id uuid default null, p_exchange_rate_id uuid default null, p_seen_updated_at timestamptz default null)
   returns text
   language sql
   set search_path = ''
   as $$ select app.advance_refund(p_refund_id => p_refund_id, p_to_status => p_to_status, p_reason => p_reason, p_financial_account_id => p_financial_account_id, p_exchange_rate_id => p_exchange_rate_id,
       p_seen_updated_at => p_seen_updated_at); $$;

   -- 6. The reads. What counts as money moved is written once, here, exactly as `daily_cash_summary` counts it.
   create function app.money_movements()
   returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
       account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text)
   language sql
   stable
   set search_path = ''
   as $$
       select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
              s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number
       from public.payments p
       cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
       where p.tenant_id = (select app.current_tenant_id())
         and p.payment_direction_code in ('customer_payment', 'supplier_payment')
       union all
       select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
              r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null
       from public.refunds r
       cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
       where r.tenant_id = (select app.current_tenant_id())
         and r.refund_status_code = 'completed'
         and r.payment_direction_code in ('customer_refund', 'supplier_refund')
   $$;
   revoke all on function app.money_movements() from public, anon, authenticated;

   -- One row per account, then one row per currency for money that names no account (its id and name are empty).
   create function app.financial_account_balances()
   returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
       opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       return query
       with m as materialized (select * from app.money_movements())
       select a.id, a.name, a.financial_account_type_code, a.currency_code, a.is_active, a.opening_balance,
              coalesce(sum(m.account_amount) filter (where m.account_amount > 0), 0),
              coalesce(-sum(m.account_amount) filter (where m.account_amount < 0), 0),
              a.opening_balance + coalesce(sum(m.account_amount), 0),
              count(m.source_id)::integer, max(m.happened_at)
       from public.financial_accounts a
       left join m on m.financial_account_id = a.id
       where a.tenant_id = v_tenant
       group by a.id
       union all
       select null, null, null, m.currency_code, null, null,
              coalesce(sum(m.amount) filter (where m.amount > 0), 0),
              coalesce(-sum(m.amount) filter (where m.amount < 0), 0),
              null, count(*)::integer, max(m.happened_at)
       from m
       where m.financial_account_id is null
       group by m.currency_code
       order by 5 desc nulls last, 2 nulls last, 4;
   end;
   $$;

   -- One account's movements with the balance after each; line 0 is the balance before the period. Without an account id it
   -- lists money that names none, with no balance, so that it can be put right.
   create function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
   returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
       currency_code text, rate numeric, account_amount numeric, balance numeric)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_to date := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
       v_from date := coalesce(p_from, date_trunc('month', v_to)::date);
       v_before numeric;
       -- A customer is named only to a reader whose branches hold the customer, as on the customer's own page.
       v_all boolean := app.has_tenant_wide_read();
       v_branches uuid[] := array(select app.visible_branch_ids());
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
       if v_from > v_to then
           raise exception 'the period starts after its end' using errcode = '22023';
       end if;
       if p_financial_account_id is not null then
           select a.opening_balance + coalesce((select sum(m.account_amount) from app.money_movements() m
                    where m.financial_account_id = a.id and (m.happened_at at time zone 'Africa/Cairo')::date < v_from), 0)
             into v_before
           from public.financial_accounts a
           where a.id = p_financial_account_id and a.tenant_id = v_tenant;
           if not found then
               raise exception 'money account is not in your tenant';
           end if;
       end if;

       return query
       select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before
       where p_financial_account_id is not null
       union all
       select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
              coalesce(c.full_name, c.company_name, s.name), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
              v_before + sum(m.account_amount) over w
       from app.money_movements() m
       left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
       left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
       left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
       where m.financial_account_id is not distinct from p_financial_account_id
         and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
       -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
       window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
       order by 1;
   end;
   $$;

   create function public.financial_account_balances()
   returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
       opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.financial_account_balances() $$;

   create function public.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
   returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
       currency_code text, rate numeric, account_amount numeric, balance numeric)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.financial_account_movements(p_financial_account_id, p_from, p_to) $$;

   do $$
   declare
       f regprocedure;
   begin
       foreach f in array array[
           'app.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid)',
           'app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)',
           'public.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)',
           'app.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid)',
           'app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid, uuid)',
           'public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid, uuid, uuid)',
           'app.advance_refund(uuid, text, text, uuid, uuid, timestamptz)',
           'public.advance_refund(uuid, text, text, uuid, uuid, timestamptz)',
           'app.financial_account_balances()', 'public.financial_account_balances()',
           'app.financial_account_movements(uuid, date, date)', 'public.financial_account_movements(uuid, date, date)'
       ]::regprocedure[] loop
           execute format('revoke execute on function %s from public, anon', f);
           execute format('grant execute on function %s to authenticated', f);
       end loop;
   end $$;
   ```

   The resulting file's Git blob is febc5fe945a6fcc899383c05963d7938b23a0de6.

2. Check whether `supabase/migrations/20261228110000_customer_debt_age.sql` contains `-- How old each customer's debt is, beside the balance the statements page already shows (reporting.customer_outstanding).`; if so record Already Applied when its Git blob is d75536eef67a8c53b65c426e65f32413bf7103a8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the debt age migration: one view), and change nothing else:

   ```text
   -- How old each customer's debt is, beside the balance the statements page already shows (reporting.customer_outstanding).
   --
   -- One line for each customer and currency: what is still unpaid on open invoices, split by how many days it is past its due
   -- day in Cairo. An invoice with no due day, or one due today, is not late. `other_amount` is the rest of the balance: money
   -- paid or refunded that is tied to no open invoice. So the columns always add up to outstanding_balance, and this page can
   -- never disagree with the statement. Like the balance, it counts only the rows the caller may read.
   create view reporting.customer_debt_age with (security_invoker = true) as
   with unpaid as (
       select i.tenant_id, i.customer_id, i.currency_code, i.due_date,
              greatest(i.total_amount - coalesce(a.settled, 0), 0) as amount,
              greatest(coalesce((now() at time zone 'Africa/Cairo')::date - i.due_date, 0), 0) as days_late
       from public.invoices i
       left join lateral (
           select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)) as settled
           from public.payment_allocations pa
           where pa.invoice_id = i.id and pa.tenant_id = i.tenant_id
       ) a on true
       where i.status_code in ('issued', 'partially_paid', 'overdue')
         and i.voided_at is null
         and not i.is_archived
   ), aged as (
       select u.tenant_id, u.customer_id, u.currency_code,
              sum(u.amount) as open_amount,
              sum(u.amount) filter (where u.days_late = 0) as not_late,
              sum(u.amount) filter (where u.days_late between 1 and 30) as late_1_30,
              sum(u.amount) filter (where u.days_late between 31 and 60) as late_31_60,
              sum(u.amount) filter (where u.days_late between 61 and 90) as late_61_90,
              sum(u.amount) filter (where u.days_late > 90) as late_over_90,
              min(u.due_date) filter (where u.days_late > 0) as oldest_due_date
       from unpaid u
       where u.amount > 0
       group by u.tenant_id, u.customer_id, u.currency_code
   )
   select o.tenant_id, o.customer_id, o.full_name, o.currency_code,
          coalesce(g.not_late, 0) as not_late,
          coalesce(g.late_1_30, 0) as late_1_30,
          coalesce(g.late_31_60, 0) as late_31_60,
          coalesce(g.late_61_90, 0) as late_61_90,
          coalesce(g.late_over_90, 0) as late_over_90,
          o.outstanding_balance - coalesce(g.open_amount, 0) as other_amount,
          o.outstanding_balance,
          g.oldest_due_date
   from reporting.customer_outstanding o
   left join aged g
     on g.tenant_id = o.tenant_id and g.customer_id = o.customer_id and g.currency_code = o.currency_code
   where o.outstanding_balance <> 0 or g.open_amount is not null;

   revoke all on reporting.customer_debt_age from public, anon, authenticated;
   grant select on reporting.customer_debt_age to authenticated;

   create view public.customer_debt_age with (security_invoker = true) as select * from reporting.customer_debt_age;
   revoke all on public.customer_debt_age from public, anon, authenticated;
   grant select on public.customer_debt_age to authenticated;
   ```

   The resulting file's Git blob is d75536eef67a8c53b65c426e65f32413bf7103a8.

3. Check whether `supabase/migrations/20261228120000_office_expenses.sql` contains `-- Office expenses: money the company pays that belongs to no customer, supplier or booking (rent, bank fees, advertising).`; if so record Already Applied when its Git blob is 05b7b9cf8d4f52492f35c41dc170d3ff3ec229a8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the expense migration: one table and its rules), and change nothing else:

   ```text
   -- Office expenses: money the company pays that belongs to no customer, supplier or booking (rent, bank fees, advertising).
   --
   -- One row per expense. It is never rewritten and never deleted: a wrong one is cancelled with a reason and typed again. It
   -- may name the cash box or bank account it was paid from, under the same rules as a payment (FA-2, 20261228100000).
   -- Two canon categories are not offered. `supplier_cost`: a supplier is paid as a supplier payment, and writing it here too
   -- would count it twice. `salaries`: who may see salaries is still the owner's open decision (OD-1, OD-8).

   -- 1. The categories, which a company may add to (canon 25), and the two events.
   insert into public.catalog_types (code, name, ownership_type, description, is_active)
   values ('expense_category', 'Expense Category', 'tenant_extendable_system', 'What an office expense was for.', true);
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
   values (null, 'expense_category', 'advertising', 'Advertising', 10, true, true),
          (null, 'expense_category', 'office', 'Office', 20, true, true),
          (null, 'expense_category', 'bank_fees', 'Bank Fees', 30, true, true),
          (null, 'expense_category', 'transportation', 'Transportation', 40, true, true),
          (null, 'expense_category', 'utilities', 'Utilities', 50, true, true),
          (null, 'expense_category', 'other', 'Other', 60, true, true),
          (null, 'event_type', 'expense_recorded', 'Expense Recorded', 953, true, true),
          (null, 'event_type', 'expense_cancelled', 'Expense Cancelled', 954, true, true);

   -- 2. The table.
   create table public.expenses (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       -- Empty means the cost belongs to the whole company.
       branch_id uuid,
       expense_category_code text not null,
       amount numeric(19, 4) not null,
       currency_code text not null references public.currencies (code) on delete restrict,
       paid_at timestamptz not null default now(),
       paid_to text check (length(btrim(paid_to)) between 1 and 200),
       reference_number text check (length(btrim(reference_number)) between 1 and 100),
       note text check (length(btrim(note)) between 1 and 500),
       financial_account_id uuid,
       exchange_rate_id uuid,
       account_currency_code text references public.currencies (code) on delete restrict,
       account_amount numeric(18, 4),
       cancel_reason text check (length(btrim(cancel_reason)) between 1 and 500),
       cancelled_at timestamptz,
       cancelled_by uuid,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint expenses_branch_id_fkey foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict,
       constraint expenses_financial_account_id_fkey foreign key (tenant_id, financial_account_id)
           references public.financial_accounts (tenant_id, id) on delete restrict,
       constraint expenses_exchange_rate_id_fkey foreign key (tenant_id, exchange_rate_id)
           references public.exchange_rates (tenant_id, id) on delete restrict,
       constraint expenses_created_by_fkey foreign key (tenant_id, created_by) references public.users (tenant_id, id) on delete restrict,
       constraint expenses_cancelled_by_fkey foreign key (tenant_id, cancelled_by) references public.users (tenant_id, id) on delete restrict,
       constraint expenses_amount_positive_check check (amount > 0 and amount is distinct from 'NaN'::numeric),
       constraint expenses_cancelled_with_reason_check check ((cancelled_at is null) = (cancel_reason is null)),
       constraint expenses_account_amount_needs_currency_check
           check ((account_amount is null) = (account_currency_code is null)
              and (account_amount is null) = (financial_account_id is null)
              and (exchange_rate_id is null or financial_account_id is not null)),
       constraint expenses_account_amount_nonneg_check
           check (account_amount is null or (account_amount >= 0 and account_amount is distinct from 'NaN'::numeric))
   );
   comment on table public.expenses is
       'Money the company paid that belongs to no customer, supplier or booking. A wrong row is cancelled with a reason, never rewritten.';
   create index expenses_paid_at_idx on public.expenses (tenant_id, paid_at desc);
   create index expenses_branch_id_idx on public.expenses (tenant_id, branch_id);
   create index expenses_financial_account_id_idx on public.expenses (tenant_id, financial_account_id);
   create index expenses_exchange_rate_id_idx on public.expenses (tenant_id, exchange_rate_id);
   create index expenses_created_by_idx on public.expenses (tenant_id, created_by);
   create index expenses_cancelled_by_idx on public.expenses (tenant_id, cancelled_by);

   -- 3. Who may write, and what may change afterwards: the account, or a cancel with its reason. Nothing after a cancel.
   create function app.guard_expense_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_open text[] := array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount',
           'cancel_reason', 'cancelled_at', 'cancelled_by', 'updated_at'];
   begin
       if (select auth.uid()) is not null then
           perform app.authorize('RECORD_PAYMENT');
       end if;
       if tg_op = 'INSERT' then
           if new.cancel_reason is not null or new.cancelled_at is not null or new.cancelled_by is not null then
               raise exception 'an expense starts uncancelled' using errcode = '23514';
           end if;
           if (new.paid_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
               raise exception 'an expense cannot be dated after today' using errcode = '23514';
           end if;
           return new;
       end if;
       if old.cancelled_at is not null then
           raise exception 'this expense is cancelled and never changes again' using errcode = '23514';
       end if;
       if to_jsonb(new) - v_open is distinct from to_jsonb(old) - v_open then
           raise exception 'an expense is never rewritten: cancel it and record the right one' using errcode = '23514';
       end if;
       new.cancelled_at := case when new.cancel_reason is null then null else now() end;
       new.cancelled_by := case when new.cancel_reason is null then null else app.current_user_id() end;
       new.updated_at := now();
       return new;
   end;
   $$;
   revoke all on function app.guard_expense_change() from public, anon, authenticated;

   create trigger expenses_guard_amount_step before insert on public.expenses
       for each row execute function app.guard_amount_step('amount');
   create trigger expenses_derive_created_by before insert or update on public.expenses
       for each row execute function app.derive_created_by();
   create trigger expenses_enforce_catalog_codes before insert or update on public.expenses
       for each row execute function app.enforce_catalog_codes('expense_category_code', 'expense_category');
   create trigger expenses_enforce_subscription_write_gate before insert or update or delete on public.expenses
       for each row execute function app.enforce_subscription_write_gate();
   create trigger expenses_guard_change before insert or update on public.expenses
       for each row execute function app.guard_expense_change();
   create trigger expenses_guard_money_account_is_open before insert or update of financial_account_id, exchange_rate_id on public.expenses
       for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();
   -- After `expenses_guard_change`, which asks for the key: this one's refusals name the currency of the account.
   create trigger expenses_guard_money_account_posting before insert or update on public.expenses
       for each row execute function app.guard_account_posting();

   -- Read with the key, and after the second step of signing in where the role asks for one.
   alter table public.expenses enable row level security;
   create policy scope_read on public.expenses for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
              and (select app.mfa_satisfied()));
   create policy scope_insert on public.expenses for insert to authenticated
       with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')));
   create policy scope_update on public.expenses for update to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')))
       with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')));
   revoke all on table public.expenses from anon, authenticated;
   grant select, insert, update (financial_account_id, exchange_rate_id, cancel_reason) on table public.expenses to authenticated;

   -- 4. The trace: recorded, cancelled, and (through the money accounts' own trigger) moved to another account.
   create function app.emit_expense_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   begin
       perform app.record_event(new.tenant_id, case tg_op when 'INSERT' then 'expense_recorded' else 'expense_cancelled' end,
           'expense', new.id, app.current_user_id(), null, null, new.cancel_reason,
           jsonb_build_object('expense_category_code', new.expense_category_code, 'amount', new.amount, 'currency_code', new.currency_code,
               'paid_at', new.paid_at, 'branch_id', new.branch_id, 'financial_account_id', new.financial_account_id), 'info');
       return null;
   end;
   $$;
   revoke all on function app.emit_expense_event() from public, anon, authenticated;
   create trigger expenses_emit_recorded after insert on public.expenses
       for each row execute function app.emit_expense_event();
   create trigger expenses_emit_cancelled after update of cancel_reason on public.expenses
       for each row when (old.cancelled_at is null and new.cancelled_at is not null) execute function app.emit_expense_event();

   create or replace function app.emit_money_account_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_new jsonb := to_jsonb(new);
       v_old jsonb;
       v_cols text[] := case when tg_table_name = 'financial_accounts'
           then array['name', 'financial_account_type_code', 'currency_code', 'opening_balance', 'is_active']
           else array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount'] end;
       v_prev jsonb;
       v_next jsonb;
   begin
       select jsonb_object_agg(c, v_new -> c) into v_next from unnest(v_cols) as c;
       if tg_op = 'INSERT' then
           perform app.record_event(new.tenant_id, 'financial_account_created', 'financial_account', new.id, app.current_user_id(),
               null, null, null, v_next, 'info');
           return null;
       end if;
       v_old := to_jsonb(old);
       select jsonb_object_agg(c, v_old -> c) into v_prev from unnest(v_cols) as c;
       if v_prev is distinct from v_next then
           perform app.record_event(new.tenant_id, 'money_account_changed',
               case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' when 'expenses' then 'expense' else 'refund' end,
               new.id, app.current_user_id(), null, null, null,
               jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return null;
   end;
   $$;
   create trigger expenses_emit_account_change after update of financial_account_id, exchange_rate_id on public.expenses
       for each row when (new.cancelled_at is null) execute function app.emit_money_account_event();

   -- An expense fixes the account's currency and type like any other money.
   CREATE OR REPLACE FUNCTION app.forbid_used_account_redenomination()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_column text;
   begin
       if new.currency_code is not distinct from old.currency_code
          and new.financial_account_type_code is not distinct from old.financial_account_type_code then
           return new;
       end if;

       -- Wait for money that is still going in: its foreign key holds the account, and only then is it visible below.
       perform 1 from public.financial_accounts a where a.tenant_id = old.tenant_id and a.id = old.id for update;

       -- Tenant-qualified even though RLS is bypassed here, because it is bypassed here: the composite
       -- FK guarantees a payment's account is in its own tenant, and this predicate says so out loud
       -- rather than relying on the reader to remember it.
       if exists (
           select 1
           from public.payments p
           where p.tenant_id            = old.tenant_id
             and p.financial_account_id = old.id
       ) or exists (
           select 1 from public.refunds r where r.tenant_id = old.tenant_id and r.financial_account_id = old.id
       ) or exists (
           select 1 from public.expenses e where e.tenant_id = old.tenant_id and e.financial_account_id = old.id
       ) then
           v_column := case
               when new.currency_code is distinct from old.currency_code then 'currency_code'
               else 'financial_account_type_code'
           end;
           raise exception
               'financial_accounts.% is fixed once money has moved through the account: '
               'payments are already recorded against account %',
               v_column, old.id
               using errcode = '42501';
       end if;

       return new;
   end
   $function$;

   -- A rate an expense was paid at keeps its meaning like any other used rate. Without this, rewriting the rate changed the
   -- expense's amount in its account the next time the row was touched.
   CREATE OR REPLACE FUNCTION app.guard_exchange_rate_write()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   begin
       if tg_op = 'UPDATE'
          and (new.tenant_id, new.from_currency_code, new.to_currency_code, new.rate, new.effective_at, new.source_note)
              is distinct from (old.tenant_id, old.from_currency_code, old.to_currency_code, old.rate, old.effective_at, old.source_note) then
           -- Wait for money that is still going in at this rate: its foreign key holds the row, and only then is it visible below.
           perform 1 from public.exchange_rates r where r.tenant_id = old.tenant_id and r.id = old.id for update;
           if exists (select 1 from public.booking_items b
                       where b.tenant_id = old.tenant_id and b.exchange_rate_id = old.id)
              or exists (select 1 from public.payments p
                          where p.tenant_id = old.tenant_id and p.exchange_rate_id = old.id)
              or exists (select 1 from public.refunds r
                          where r.tenant_id = old.tenant_id and r.exchange_rate_id = old.id)
              or exists (select 1 from public.expenses e
                          where e.tenant_id = old.tenant_id and e.exchange_rate_id = old.id)
              or exists (select 1 from public.payment_allocations a
                          where a.tenant_id = old.tenant_id and a.exchange_rate_id = old.id)
              or exists (select 1 from public.exchange_rate_adjustments x
                          where x.tenant_id = old.tenant_id
                            and (x.original_exchange_rate_id = old.id or x.new_exchange_rate_id = old.id)) then
               raise exception 'exchange rate % is cited by recorded money: set a new rate and record an adjustment', old.id
                   using errcode = 'check_violation';
           end if;
       end if;
       if (select auth.uid()) is null then
           return new;
       end if;
       perform app.authorize('SET_EXCHANGE_RATE');
       return new;
   end;
   $function$;

   -- 5. An expense paid from an account is a movement of that account, and one that names none is listed with the others.
   drop function app.money_movements();
   create function app.money_movements()
   returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
       account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text, payee text)
   language sql
   stable
   set search_path = ''
   as $$
       select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
              s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number, null
       from public.payments p
       cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
       where p.tenant_id = (select app.current_tenant_id())
         and p.payment_direction_code in ('customer_payment', 'supplier_payment')
       union all
       select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
              r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null, null
       from public.refunds r
       cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
       where r.tenant_id = (select app.current_tenant_id())
         and r.refund_status_code = 'completed'
         and r.payment_direction_code in ('customer_refund', 'supplier_refund')
       union all
       select 'office_expense', e.id, e.paid_at, e.financial_account_id, -e.amount, e.currency_code, -e.account_amount, e.exchange_rate_id,
              null, null, e.reference_number, e.paid_to
       from public.expenses e
       where e.tenant_id = (select app.current_tenant_id()) and e.cancelled_at is null
   $$;
   revoke all on function app.money_movements() from public, anon, authenticated;

   create or replace function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
   returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
       currency_code text, rate numeric, account_amount numeric, balance numeric)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_to date := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
       v_from date := coalesce(p_from, date_trunc('month', v_to)::date);
       v_before numeric;
       -- A customer is named only to a reader whose branches hold the customer, as on the customer's own page.
       v_all boolean := app.has_tenant_wide_read();
       v_branches uuid[] := array(select app.visible_branch_ids());
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
       if v_from > v_to then
           raise exception 'the period starts after its end' using errcode = '22023';
       end if;
       if p_financial_account_id is not null then
           select a.opening_balance + coalesce((select sum(m.account_amount) from app.money_movements() m
                    where m.financial_account_id = a.id and (m.happened_at at time zone 'Africa/Cairo')::date < v_from), 0)
             into v_before
           from public.financial_accounts a
           where a.id = p_financial_account_id and a.tenant_id = v_tenant;
           if not found then
               raise exception 'money account is not in your tenant';
           end if;
       end if;

       return query
       select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before
       where p_financial_account_id is not null
       union all
       select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
              coalesce(c.full_name, c.company_name, s.name, m.payee), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
              v_before + sum(m.account_amount) over w
       from app.money_movements() m
       left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
       left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
       left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
       where m.financial_account_id is not distinct from p_financial_account_id
         and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
       -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
       window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
       order by 1;
   end;
   $$;

   -- 6. The day's cash takes the expenses off, or the drawer and the page would never agree. The other columns do not change.
   drop function public.daily_cash_summary(date);
   drop function app.daily_cash_summary(date);
   create function app.daily_cash_summary(p_date date default null)
   returns table(
       branch_id uuid,
       branch_name text,
       currency_code text,
       customer_received numeric,
       supplier_paid numeric,
       customer_refunded numeric,
       supplier_refunded numeric,
       expenses_paid numeric,
       net numeric,
       entry_count integer)
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $function$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_date date;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       v_date := coalesce(p_date, (now() at time zone 'Africa/Cairo')::date);

       return query
       with m as (
           select p.booking_id, coalesce(p.received_by, p.created_by) as uid, p.paid_at as at, p.currency_code as cur,
                  case when p.payment_direction_code = 'customer_payment' then p.amount else 0 end as c_in,
                  case when p.payment_direction_code = 'supplier_payment' then p.amount else 0 end as s_out,
                  0::numeric as c_out, 0::numeric as s_in, 0::numeric as e_out, null::uuid as own_branch, false as is_expense
           from public.payments p
           where p.tenant_id = v_tenant
             and p.payment_direction_code in ('customer_payment', 'supplier_payment')
             and (p.paid_at at time zone 'Africa/Cairo')::date = v_date
           union all
           select r.booking_id, r.created_by, coalesce(r.completed_at, r.requested_at), r.currency_code,
                  0, 0,
                  case when r.payment_direction_code = 'customer_refund' then r.amount else 0 end,
                  case when r.payment_direction_code = 'supplier_refund' then r.amount else 0 end,
                  0, null, false
           from public.refunds r
           where r.tenant_id = v_tenant
             and r.refund_status_code = 'completed'
             and r.payment_direction_code in ('customer_refund', 'supplier_refund')
             and (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date = v_date
           union all
           -- An expense names its branch itself; one of the whole company stays without a branch.
           select null, e.created_by, e.paid_at, e.currency_code, 0, 0, 0, 0, e.amount, e.branch_id, true
           from public.expenses e
           where e.tenant_id = v_tenant and e.cancelled_at is null
             and (e.paid_at at time zone 'Africa/Cairo')::date = v_date
       ),
       mb as (
           select case when m.is_expense then m.own_branch else coalesce(
                      (select b.branch_id from public.bookings b where b.id = m.booking_id and b.tenant_id = v_tenant),
                      (select a.branch_id from public.user_branch_assignments a
                        where a.tenant_id = v_tenant and a.user_id = m.uid and a.is_primary
                          and a.starts_at <= m.at and (a.ends_at is null or a.ends_at > m.at)
                        order by a.starts_at desc limit 1)) end as bid,
                  m.*
           from m
       )
       select mb.bid, br.name, mb.cur,
              sum(mb.c_in), sum(mb.s_out), sum(mb.c_out), sum(mb.s_in), sum(mb.e_out),
              sum(mb.c_in + mb.s_in - mb.s_out - mb.c_out - mb.e_out),
              count(*)::integer
       from mb
       left join public.branches br on br.id = mb.bid and br.tenant_id = v_tenant
       group by mb.bid, br.name, mb.cur
       order by br.name nulls last, mb.cur;
   end;
   $function$;
   create function public.daily_cash_summary(p_date date default null)
   returns table(
       branch_id uuid,
       branch_name text,
       currency_code text,
       customer_received numeric,
       supplier_paid numeric,
       customer_refunded numeric,
       supplier_refunded numeric,
       expenses_paid numeric,
       net numeric,
       entry_count integer)
   language sql
   set search_path to ''
   as $function$ select * from app.daily_cash_summary(p_date => p_date); $function$;
   revoke all on function app.daily_cash_summary(date), public.daily_cash_summary(date) from public, anon, authenticated;
   grant execute on function app.daily_cash_summary(date), public.daily_cash_summary(date) to authenticated;
   ```

   The resulting file's Git blob is 05b7b9cf8d4f52492f35c41dc170d3ff3ec229a8.

4. Check whether `supabase/migrations/20261228130000_statement_marks.sql` contains `-- Matching: which money the company has already seen on the statement of its bank account or in its cash count.`; if so record Already Applied when its Git blob is ed8127c5c192dfc1f230d4e5f589250f9ebaf8ad, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the statement migration: marks on recorded money), and change nothing else:

   ```text
   -- Matching: which money the company has already seen on the statement of its bank account or in its cash count.
   --
   -- One date on the money itself, no new table and no second approval (not `payments.verified_at`: VERIFY-1, 202607059300).
   -- Several lines are marked in one step, all of them or none. While a line is marked its money, account and date are
   -- frozen: a balance that agreed with the bank must not move silently afterwards. Take the mark off first, then correct.

   -- 1. The date, and the event.
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
   values (null, 'event_type', 'statement_mark_changed', 'Statement Mark Changed', 955, true, true);
   alter table public.payments add column statement_date date;
   alter table public.refunds add column statement_date date;
   alter table public.expenses add column statement_date date;

   -- 2. The rule, on the row, whoever writes it. Signed-in staff change a mark only through the function in part 4.
   -- Only a completed refund names an account, and a cancelled expense never changes, so an account is all the mark asks for.
   create function app.guard_statement_mark()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_new jsonb := to_jsonb(new);
       v_old jsonb;
       v_frozen text[] := array['tenant_id', 'financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount', 'amount',
           'currency_code', 'payment_direction_code', 'paid_at', 'refund_status_code', 'completed_at', 'cancelled_at'];
       v_moved boolean;
   begin
       if tg_op = 'INSERT' then
           if new.statement_date is not null then
               raise exception 'new money starts without a statement mark' using errcode = '23514';
           end if;
           return new;
       end if;
       v_old := to_jsonb(old);
       v_moved := exists (select 1 from unnest(v_frozen) c where v_new -> c is distinct from v_old -> c);
       -- The key comes first, so whoever lacks it gets one answer whether the money is marked or not. The guards of a refund and
       -- of an expense have already asked for theirs, and so has a payment's own, but not for its company. (What it is in the
       -- account is worked out on every save, whatever is typed.)
       if (select auth.uid()) is not null and (new.statement_date is distinct from old.statement_date
               or (tg_table_name = 'payments' and new.tenant_id is distinct from old.tenant_id)) then
           perform app.authorize('RECORD_PAYMENT');
       end if;
       if new.statement_date is null then
           return new;
       end if;
       if old.statement_date is not null and v_moved then
           raise exception 'this money is marked as seen on a statement: take the mark off first' using errcode = '23514';
       end if;
       if new.statement_date is not distinct from old.statement_date then
           return new;
       end if;
       if new.financial_account_id is null then
           raise exception 'money with no account cannot be on a statement' using errcode = '23514';
       end if;
       if new.statement_date > (now() at time zone 'Africa/Cairo')::date then
           raise exception 'a statement cannot be dated after today' using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke all on function app.guard_statement_mark() from public, anon, authenticated;
   create trigger payments_guard_statement_mark before insert or update on public.payments
       for each row execute function app.guard_statement_mark();
   create trigger refunds_guard_statement_mark before insert or update on public.refunds
       for each row execute function app.guard_statement_mark();
   create trigger expenses_guard_statement_mark before insert or update on public.expenses
       for each row execute function app.guard_statement_mark();

   -- An expense is still never rewritten; its mark is one more thing that may change.
   create or replace function app.guard_expense_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_open text[] := array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount',
           'statement_date', 'cancel_reason', 'cancelled_at', 'cancelled_by', 'updated_at'];
   begin
       if (select auth.uid()) is not null then
           perform app.authorize('RECORD_PAYMENT');
       end if;
       if tg_op = 'INSERT' then
           if new.cancel_reason is not null or new.cancelled_at is not null or new.cancelled_by is not null then
               raise exception 'an expense starts uncancelled' using errcode = '23514';
           end if;
           if (new.paid_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
               raise exception 'an expense cannot be dated after today' using errcode = '23514';
           end if;
           return new;
       end if;
       if old.cancelled_at is not null then
           raise exception 'this expense is cancelled and never changes again' using errcode = '23514';
       end if;
       if to_jsonb(new) - v_open is distinct from to_jsonb(old) - v_open then
           raise exception 'an expense is never rewritten: cancel it and record the right one' using errcode = '23514';
       end if;
       new.cancelled_at := case when new.cancel_reason is null then null else now() end;
       new.cancelled_by := case when new.cancel_reason is null then null else app.current_user_id() end;
       new.updated_at := now();
       return new;
   end;
   $$;

   -- 3. The trace: who set, moved or took off a mark, with the date before and after.
   create or replace function app.emit_money_account_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_new jsonb := to_jsonb(new);
       v_old jsonb;
       v_cols text[] := case when tg_table_name = 'financial_accounts'
           then array['name', 'financial_account_type_code', 'currency_code', 'opening_balance', 'is_active']
           when tg_name like '%\_emit\_statement\_mark' then array['statement_date', 'financial_account_id']
           else array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount'] end;
       v_prev jsonb;
       v_next jsonb;
   begin
       select jsonb_object_agg(c, v_new -> c) into v_next from unnest(v_cols) as c;
       if tg_op = 'INSERT' then
           perform app.record_event(new.tenant_id, 'financial_account_created', 'financial_account', new.id, app.current_user_id(),
               null, null, null, v_next, 'info');
           return null;
       end if;
       v_old := to_jsonb(old);
       select jsonb_object_agg(c, v_old -> c) into v_prev from unnest(v_cols) as c;
       if v_prev is distinct from v_next then
           perform app.record_event(new.tenant_id, case when tg_name like '%\_emit\_statement\_mark' then 'statement_mark_changed' else 'money_account_changed' end,
               case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' when 'expenses' then 'expense' else 'refund' end,
               new.id, app.current_user_id(), null, null, null,
               jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return null;
   end;
   $$;

   create trigger payments_emit_statement_mark after update of statement_date on public.payments
       for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();
   create trigger refunds_emit_statement_mark after update of statement_date on public.refunds
       for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();
   create trigger expenses_emit_statement_mark after update of statement_date on public.expenses
       for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();

   -- A refund's own guard asks RECORD_REFUND for every change. A mark is no change of the refund, and the rule above already asks
   -- for its key, so setting or taking off a mark alone passes here.
   create or replace function app.guard_refund_integrity()
   returns trigger
   language plpgsql
   security invoker
   set search_path = ''
   as $$
   begin
       if (select auth.uid()) is null then
           return new;
       end if;

       if new.amount <= 0 then
           raise exception 'refund amount must be greater than zero'
               using errcode = '23514';
       end if;

       if tg_op = 'INSERT' then
           if new.refund_status_code is distinct from 'requested'
              or new.completed_at is not null then
               raise exception 'a refund starts requested without a completion time'
                   using errcode = '23514';
           end if;
           return new;
       end if;

       if new.statement_date is distinct from old.statement_date
          and to_jsonb(new) - array['statement_date', 'updated_at'] = to_jsonb(old) - array['statement_date', 'updated_at'] then
           return new;
       end if;
       perform app.authorize('RECORD_REFUND');

       if new.refund_status_code = 'completed'
          and old.refund_status_code is distinct from 'completed' then
           new.completed_at := now();
       else
           new.completed_at := old.completed_at;
       end if;

       return new;
   end;
   $$;

   -- 4. Mark the chosen lines of one account, or take their marks off (no date). The account row is locked first, so two people
   -- never wait for each other in a circle. Each line is its id and the version the reader got with it, which stands for its kind,
   -- its signed amount in the account, its day and its mark, to the last digit. The kind is in it because a payment, a refund and an
   -- expense may hold one id: each line sent finds one row or none. A line that no longer has its version is refused, and then nothing
   -- of the call stays. A line whose amount in the account is not known has no version, so it is never marked.
   create function app.money_line_version(p_kind text, p_account_amount numeric, p_happened_at timestamptz, p_statement_date date)
   returns text
   language sql
   stable
   set search_path = ''
   as $$
       -- Written as JSON, whose dates read the same in every session.
       select case when p_account_amount is not null
           then md5(jsonb_build_array(p_kind, trim_scale(p_account_amount), (p_happened_at at time zone 'Africa/Cairo')::date, p_statement_date)::text) end
   $$;
   revoke all on function app.money_line_version(text, numeric, timestamptz, date) from public, anon, authenticated;

   create function app.mark_statement_lines(p_financial_account_id uuid, p_lines jsonb, p_statement_date date default null)
   returns integer
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_done integer := 0;
       v_part integer;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('RECORD_PAYMENT');
       if jsonb_typeof(p_lines) is distinct from 'array' or p_lines = '[]' then
           raise exception 'choose at least one line' using errcode = '22023';
       end if;
       perform 1 from public.financial_accounts a where a.id = p_financial_account_id and a.tenant_id = v_tenant for no key update;
       if not found then
           raise exception 'money account is not in your tenant';
       end if;

       update public.payments p set statement_date = p_statement_date
       from jsonb_to_recordset(p_lines) as l(id uuid, version text)
       where p.id = l.id and p.tenant_id = v_tenant and p.financial_account_id = p_financial_account_id
         and p.payment_direction_code in ('customer_payment', 'supplier_payment')
         and (p.statement_date is null) = (p_statement_date is not null)
         and l.version = app.money_line_version(p.payment_direction_code, case p.payment_direction_code when 'customer_payment' then 1 else -1 end * p.account_amount,
               p.paid_at, p.statement_date);
       get diagnostics v_part = row_count;
       v_done := v_done + v_part;
       update public.refunds r set statement_date = p_statement_date
       from jsonb_to_recordset(p_lines) as l(id uuid, version text)
       where r.id = l.id and r.tenant_id = v_tenant and r.financial_account_id = p_financial_account_id
         and r.payment_direction_code in ('customer_refund', 'supplier_refund')
         and (r.statement_date is null) = (p_statement_date is not null)
         and l.version = app.money_line_version(r.payment_direction_code, case r.payment_direction_code when 'supplier_refund' then 1 else -1 end * r.account_amount,
               coalesce(r.completed_at, r.requested_at), r.statement_date);
       get diagnostics v_part = row_count;
       v_done := v_done + v_part;
       update public.expenses e set statement_date = p_statement_date
       from jsonb_to_recordset(p_lines) as l(id uuid, version text)
       where e.id = l.id and e.tenant_id = v_tenant and e.financial_account_id = p_financial_account_id
         and (e.statement_date is null) = (p_statement_date is not null)
         and l.version = app.money_line_version('office_expense', -e.account_amount, e.paid_at, e.statement_date);
       get diagnostics v_part = row_count;
       v_done := v_done + v_part;

       if v_done <> jsonb_array_length(p_lines) then
           raise exception 'some of these lines changed since you opened the page' using errcode = '23514';
       end if;
       return v_done;
   end;
   $$;
   create function public.mark_statement_lines(p_financial_account_id uuid, p_lines jsonb, p_statement_date date default null)
   returns integer
   language sql
   set search_path = ''
   as $$ select app.mark_statement_lines(p_financial_account_id, p_lines, p_statement_date) $$;

   -- 5. Reading it: the mark on every line, the lines not seen yet over all time, and what the statement should say.
   drop function public.financial_account_movements(uuid, date, date);
   drop function app.financial_account_movements(uuid, date, date);
   drop function public.financial_account_balances();
   drop function app.financial_account_balances();
   drop function app.money_movements();
   create function app.money_movements()
   returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
       account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text, payee text, statement_date date)
   language sql
   stable
   set search_path = ''
   as $$
       select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
              s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number, null, p.statement_date
       from public.payments p
       cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
       where p.tenant_id = (select app.current_tenant_id())
         and p.payment_direction_code in ('customer_payment', 'supplier_payment')
       union all
       select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
              r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null, null, r.statement_date
       from public.refunds r
       cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
       where r.tenant_id = (select app.current_tenant_id())
         and r.refund_status_code = 'completed'
         and r.payment_direction_code in ('customer_refund', 'supplier_refund')
       union all
       select 'office_expense', e.id, e.paid_at, e.financial_account_id, -e.amount, e.currency_code, -e.account_amount, e.exchange_rate_id,
              null, null, e.reference_number, e.paid_to, e.statement_date
       from public.expenses e
       where e.tenant_id = (select app.current_tenant_id()) and e.cancelled_at is null
   $$;
   revoke all on function app.money_movements() from public, anon, authenticated;

   create function app.financial_account_balances()
   returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
       opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz,
       statement_balance numeric, unseen integer)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       return query
       with m as materialized (select * from app.money_movements())
       select a.id, a.name, a.financial_account_type_code, a.currency_code, a.is_active, a.opening_balance,
              coalesce(sum(m.account_amount) filter (where m.account_amount > 0), 0),
              coalesce(-sum(m.account_amount) filter (where m.account_amount < 0), 0),
              a.opening_balance + coalesce(sum(m.account_amount), 0),
              count(m.source_id)::integer, max(m.happened_at),
              a.opening_balance + coalesce(sum(m.account_amount) filter (where m.statement_date is not null), 0),
              (count(m.source_id) filter (where m.statement_date is null))::integer
       from public.financial_accounts a
       left join m on m.financial_account_id = a.id
       where a.tenant_id = v_tenant
       group by a.id
       union all
       select null, null, null, m.currency_code, null, null,
              coalesce(sum(m.amount) filter (where m.amount > 0), 0),
              coalesce(-sum(m.amount) filter (where m.amount < 0), 0),
              null, count(*)::integer, max(m.happened_at), null, null
       from m
       where m.financial_account_id is null
       group by m.currency_code
       order by 5 desc nulls last, 2 nulls last, 4;
   end;
   $$;

   -- With p_unseen_only: every line not seen yet, from the first day, without a running balance.
   create function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null,
       p_unseen_only boolean default false)
   returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
       currency_code text, rate numeric, account_amount numeric, balance numeric, statement_date date, line_version text)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_to date := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
       v_from date := coalesce(p_from, date_trunc('month', v_to)::date);
       v_before numeric;
       -- A customer is named only to a reader whose branches hold the customer, as on the customer's own page.
       v_all boolean := app.has_tenant_wide_read();
       v_branches uuid[] := array(select app.visible_branch_ids());
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
       if v_from > v_to then
           raise exception 'the period starts after its end' using errcode = '22023';
       end if;
       if p_unseen_only then
           v_from := '-infinity';
       end if;
       if p_financial_account_id is not null then
           select a.opening_balance + coalesce((select sum(m.account_amount) from app.money_movements() m
                    where m.financial_account_id = a.id and (m.happened_at at time zone 'Africa/Cairo')::date < v_from), 0)
             into v_before
           from public.financial_accounts a
           where a.id = p_financial_account_id and a.tenant_id = v_tenant;
           if not found then
               raise exception 'money account is not in your tenant';
           end if;
       end if;

       return query
       select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before, null::date, null::text
       where p_financial_account_id is not null and not p_unseen_only
       union all
       select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
              coalesce(c.full_name, c.company_name, s.name, m.payee), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
              case when not p_unseen_only then v_before + sum(m.account_amount) over w end, m.statement_date,
              app.money_line_version(m.kind, m.account_amount, m.happened_at, m.statement_date)
       from app.money_movements() m
       left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
       left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
       left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
       where m.financial_account_id is not distinct from p_financial_account_id
         and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
         and (not p_unseen_only or m.statement_date is null)
       -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
       window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
       order by 1;
   end;
   $$;

   create function public.financial_account_balances()
   returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
       opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz,
       statement_balance numeric, unseen integer)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.financial_account_balances() $$;

   -- The whole list in one answer: read a page at a time, a payment moved between two pages could stand in it twice or not at all.
   -- The unseen lines stop at the most one save marks, and one nobody can mark takes no place from one that can be; a period stops one
   -- past the most the app reads, which then refuses it.
   create function public.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null,
       p_unseen_only boolean default false)
   returns jsonb
   language sql
   stable
   set search_path = ''
   as $$
       select coalesce(jsonb_agg(to_jsonb(m) order by m.line_no), '[]')
       from (select * from app.financial_account_movements(p_financial_account_id, p_from, p_to, p_unseen_only)
             order by p_unseen_only and line_version is null, line_no limit case when p_unseen_only then 500 else 20001 end) m
   $$;

   -- 6. Which account money moved through is finance's own reading. Staff who may open a payment or a refund still read all the
   -- rest of it, so the new columns close and this answers for one payment or refund, and says nothing to anyone without the key
   -- or without the second step their role asks for.
   create function app.money_posting(p_kind text, p_id uuid)
   returns table (financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric,
       statement_date date)
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       select m.financial_account_id, a.name, m.exchange_rate_id, m.account_currency_code, m.account_amount, m.statement_date
       from (select p.tenant_id, p.financial_account_id, p.exchange_rate_id, p.account_currency_code, p.account_amount, p.statement_date
             from public.payments p where p_kind = 'payment' and p.id = p_id
             union all
             select r.tenant_id, r.financial_account_id, r.exchange_rate_id, r.account_currency_code, r.account_amount, r.statement_date
             from public.refunds r where p_kind = 'refund' and r.id = p_id) m
       left join public.financial_accounts a on a.tenant_id = m.tenant_id and a.id = m.financial_account_id
       where m.tenant_id = (select app.current_tenant_id()) and (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
         and (select app.mfa_satisfied())
   $$;
   create function public.money_posting(p_kind text, p_id uuid)
   returns table (financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric,
       statement_date date)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.money_posting(p_kind, p_id) $$;

   -- The four columns `payments` already had stay in its grant, as released (test 113); its mark and all five of a refund are new.
   revoke select on public.payments, public.refunds from authenticated;
   grant select (id, tenant_id, payment_direction_code, customer_id, supplier_id, booking_id, booking_item_id, payment_method_code,
       reference_number, currency_code, amount, paid_at, received_by, verified_by, verified_at, created_by, created_at, updated_at,
       financial_account_id, exchange_rate_id, account_currency_code, account_amount)
       on public.payments to authenticated;
   grant select (id, tenant_id, payment_direction_code, original_payment_id, customer_id, supplier_id, booking_id, booking_item_id,
       refund_reason_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by, created_at, updated_at)
       on public.refunds to authenticated;
   -- A mark is set by its function only. Written directly it would skip the look at what the reader saw, and which write is refused
   -- would tell anyone who may open the payment whether it has a mark. Every column that was open to a direct write stays open.
   revoke update on public.payments, public.refunds from authenticated;
   grant update (id, tenant_id, payment_direction_code, customer_id, supplier_id, booking_id, booking_item_id, payment_method_code,
       reference_number, currency_code, amount, paid_at, received_by, verified_by, verified_at, created_by, created_at, updated_at,
       financial_account_id, exchange_rate_id, account_currency_code, account_amount)
       on public.payments to authenticated;
   grant update (id, tenant_id, payment_direction_code, original_payment_id, customer_id, supplier_id, booking_id, booking_item_id,
       refund_reason_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by, created_at, updated_at,
       financial_account_id, exchange_rate_id, account_currency_code, account_amount)
       on public.refunds to authenticated;

   -- The trace of an account, an expense and a mark tells the same things, so it is read with the same key and the same second
   -- step of signing in.
   create policy events_money_accounts_read on public.events as restrictive for select to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and ((entity_type not in ('expense', 'financial_account') and event_type_code not in ('money_account_changed', 'statement_mark_changed'))
                   or ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) and (select app.mfa_satisfied()))));

   do $$
   declare
       f regprocedure;
   begin
       foreach f in array array[
           'app.mark_statement_lines(uuid, jsonb, date)', 'public.mark_statement_lines(uuid, jsonb, date)',
           'app.money_posting(text, uuid)', 'public.money_posting(text, uuid)',
           'app.financial_account_balances()', 'public.financial_account_balances()',
           'app.financial_account_movements(uuid, date, date, boolean)', 'public.financial_account_movements(uuid, date, date, boolean)'
       ]::regprocedure[] loop
           execute format('revoke execute on function %s from public, anon', f);
           execute format('grant execute on function %s to authenticated', f);
       end loop;
   end $$;
   ```

   The resulting file's Git blob is ed8127c5c192dfc1f230d4e5f589250f9ebaf8ad.

5. Check whether `supabase/migrations/20261228140000_commission_payouts.sql` contains `-- Commission payouts: an office expense that names the employee and the month it pays for.`; if so record Already Applied when its Git blob is f3b88a780d7a8e5bb3d65ad5b0703cd34d754639, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the commission migration: a payout names its employee and month), and change nothing else:

   ```text
   -- Commission payouts: an office expense that names the employee and the month it pays for.
   --
   -- Team sales already calculates each seller's commission (app.team_sales_performance). This records that it was paid, once
   -- for one employee, month and currency. It is an ordinary expense in every other way: its account, rate, daily cash,
   -- statement mark, cancelling and history are the expense's own. The amount is what was paid, so a company keeps its own
   -- policy on when commission is earned or taken back; no rule here decides that.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
   values (null, 'expense_category', 'commission', 'Commission', 55, true, true);

   alter table public.expenses
       add column commission_user_id uuid,
       -- The first day of the month whose sales it pays for.
       add column commission_month date,
       add constraint expenses_commission_user_id_fkey foreign key (tenant_id, commission_user_id)
           references public.users (tenant_id, id) on delete restrict,
       add constraint expenses_commission_month_check check (extract(day from commission_month) = 1),
       add constraint expenses_commission_names_who_and_when_check
           check ((expense_category_code = 'commission') = (commission_user_id is not null)
              and (commission_user_id is null) = (commission_month is null));
   create unique index expenses_one_commission_per_month_key
       on public.expenses (tenant_id, commission_user_id, commission_month, currency_code)
       where commission_user_id is not null and cancelled_at is null;
   create index expenses_commission_user_id_idx on public.expenses (tenant_id, commission_user_id) where commission_user_id is not null;

   create or replace function app.guard_expense_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_open text[] := array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount',
           'statement_date', 'cancel_reason', 'cancelled_at', 'cancelled_by', 'updated_at'];
   begin
       if (select auth.uid()) is not null then
           perform app.authorize('RECORD_PAYMENT');
       end if;
       if new.commission_user_id is not null then
           -- The payee neither records nor cancels it (as nobody approves their own request, SPEC-145). They may still tick it on a statement.
           if new.commission_user_id = app.current_user_id() and (tg_op = 'INSERT' or new.cancel_reason is distinct from old.cancel_reason) then
               raise exception 'nobody records or cancels their own commission' using errcode = '42501';
           end if;
           if new.commission_month > (now() at time zone 'Africa/Cairo')::date then
               raise exception 'commission cannot be paid for a month that has not started' using errcode = '23514';
           end if;
       end if;
       if tg_op = 'INSERT' then
           if new.cancel_reason is not null or new.cancelled_at is not null or new.cancelled_by is not null then
               raise exception 'an expense starts uncancelled' using errcode = '23514';
           end if;
           if (new.paid_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
               raise exception 'an expense cannot be dated after today' using errcode = '23514';
           end if;
           -- The name every list and statement shows is the employee's own, whatever was typed.
           if new.commission_user_id is not null then
               new.paid_to := (select left(u.full_name, 200) from public.users u where u.tenant_id = new.tenant_id and u.id = new.commission_user_id);
           end if;
           return new;
       end if;
       if old.cancelled_at is not null then
           raise exception 'this expense is cancelled and never changes again' using errcode = '23514';
       end if;
       if to_jsonb(new) - v_open is distinct from to_jsonb(old) - v_open then
           raise exception 'an expense is never rewritten: cancel it and record the right one' using errcode = '23514';
       end if;
       new.cancelled_at := case when new.cancel_reason is null then null else now() end;
       new.cancelled_by := case when new.cancel_reason is null then null else app.current_user_id() end;
       new.updated_at := now();
       return new;
   end;
   $$;

   create or replace function app.emit_expense_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   begin
       perform app.record_event(new.tenant_id, case tg_op when 'INSERT' then 'expense_recorded' else 'expense_cancelled' end,
           'expense', new.id, app.current_user_id(), null, null, new.cancel_reason,
           jsonb_strip_nulls(jsonb_build_object('commission_user_id', new.commission_user_id, 'commission_month', new.commission_month))
           || jsonb_build_object('expense_category_code', new.expense_category_code, 'amount', new.amount, 'currency_code', new.currency_code,
               'paid_at', new.paid_at, 'branch_id', new.branch_id, 'financial_account_id', new.financial_account_id), 'info');
       return null;
   end;
   $$;

   -- What the signed-in employee was paid, and for which month: never the account, the note or who recorded it. Row security
   -- on expenses asks VIEW_FINANCIAL_DOCUMENTS, so this reads as its owner and keeps to the caller's own rows.
   create function app.my_commission_payouts(p_from date, p_to date)
   returns table (commission_month date, currency_code text, amount numeric, paid_at timestamptz)
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       select e.commission_month, e.currency_code, e.amount, e.paid_at
       from public.expenses e
       where e.tenant_id = app.current_tenant_id()
         and e.commission_user_id = app.current_user_id()
         and e.cancelled_at is null
         and e.commission_month between date_trunc('month', p_from::timestamp)::date and p_to
       order by e.commission_month desc, e.currency_code;
   $$;
   create function public.my_commission_payouts(p_from date, p_to date)
   returns table (commission_month date, currency_code text, amount numeric, paid_at timestamptz)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.my_commission_payouts(p_from, p_to) $$;
   revoke execute on function app.my_commission_payouts(date, date), public.my_commission_payouts(date, date) from public, anon;
   grant execute on function app.my_commission_payouts(date, date), public.my_commission_payouts(date, date) to authenticated;
   ```

   The resulting file's Git blob is f3b88a780d7a8e5bb3d65ad5b0703cd34d754639.

6. Check whether `supabase/migrations/20261228150000_hand_over_work.sql` contains `-- Handing over a leaving employee's open work, in one step.`; if so record Already Applied when its Git blob is 9e2829a21eca6c7c15957c3f3002d1125cfbafae, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the hand-over migration: all open work of a person moves), and change nothing else:

   ```text
   -- Handing over a leaving employee's open work, in one step.
   --
   -- Leads, services and tasks already move one at a time through app.reassign_lead, app.reassign_booking_item and
   -- app.assign_task. This moves everything open that a colleague owns to one other colleague, all of it or none, through
   -- those same functions, as the caller: every key, row rule and event stays theirs, so it opens no new way to anything.
   -- A complaint and a service request keep the person who filed them (20261011090000, 20261010120000): their department and
   -- its managers already read and finish them, so they are not moved and not counted.
   -- What an employee sold stays sold by them (sales_owner_user_id), so a handover never moves their commission.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'work_handed_over', 'Work Handed Over', 955, true, true);

   -- What is open in a colleague's name, as far as the caller may read it: the one definition the count and the move share.
   create function app.open_work(p_user_id uuid)
   returns table (kind text, id uuid)
   language sql
   stable
   set search_path = ''
   as $$
       select 'lead', l.id from public.leads l
        where l.tenant_id = app.current_tenant_id() and l.assigned_user_id = p_user_id and not l.is_archived
          and l.lead_status_code not in ('won', 'converted', 'lost', 'spam', 'duplicate')
       union all
       select 'quotation', q.id from public.quotations q
        where q.tenant_id = app.current_tenant_id() and q.owner_user_id = p_user_id and not q.is_archived
          and q.quotation_status_code in ('draft', 'sent')
       union all
       select 'booking', b.id from public.bookings b
        where b.tenant_id = app.current_tenant_id() and b.owner_user_id = p_user_id and not b.is_archived
          and b.booking_status_code not in ('void', 'refunded', 'completed', 'cancelled')
       union all
       select 'service', i.id from public.booking_items i
        where i.tenant_id = app.current_tenant_id() and p_user_id in (i.owner_user_id, i.operational_owner_user_id) and not i.is_archived
          and i.base_status_code not in ('completed', 'cancelled', 'no_show')
       union all
       select 'task', t.id from public.tasks t
        where t.tenant_id = app.current_tenant_id() and t.owner_user_id = p_user_id and not t.is_archived
          and t.task_status_code not in ('completed', 'cancelled')
       union all
       select 'conversation', c.id from public.conversations c
        where c.tenant_id = app.current_tenant_id() and c.owner_user_id = p_user_id and c.conversation_status_code <> 'closed';
   $$;

   create function app.open_work_counts(p_user_id uuid)
   returns table (kind text, open_count bigint)
   language sql
   stable
   set search_path = ''
   as $$ select w.kind, count(*) from app.open_work(p_user_id) w group by w.kind order by w.kind $$;

   create function app.hand_over_work(p_from_user_id uuid, p_to_user_id uuid, p_reason text)
   returns bigint
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_from   text;
       v_to     text;
       v_why    text := btrim(coalesce(p_reason, ''));
       v_work   record;
       v_moved  jsonb := '{}';
       v_total  bigint := 0;
       v_held   text[];
       v_kind   text;
       v_table  text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = '42501';
       end if;
       perform app.authorize('MANAGE_USERS');
       if not app.can_reach_user(p_from_user_id) then
           raise exception 'permission denied: the user is outside the part of the organisation you manage' using errcode = '42501';
       end if;
       if v_why = '' then
           raise exception 'handing work over requires a reason' using errcode = '23514';
       end if;
       if p_to_user_id is not distinct from p_from_user_id then
           raise exception 'work is handed to another employee' using errcode = '23514';
       end if;
       -- The new owner stays active until this commits, and two handovers of one person's work follow each other.
       select u.full_name into v_to from public.users u
        where u.id = p_to_user_id and u.tenant_id = v_tenant and u.is_active
          for share;
       if not found then
           raise exception 'the new owner is not an active user in your tenant' using errcode = '42501';
       end if;
       select u.full_name into v_from from public.users u where u.id = p_from_user_id and u.tenant_id = v_tenant;
       perform pg_advisory_xact_lock(hashtextextended('hand_over_work:' || p_from_user_id::text, 0));
       -- Hold everything found, in the order it is moved below, then look again: work a colleague gave to someone else meanwhile is
       -- not taken from that person. Only what is held moves; work that arrives later is seen at the end, and then nothing moves.
       -- A piece of work is its kind and its id: two tables may hold the same id.
       v_held := array(select w.kind || ' ' || w.id from app.open_work(p_from_user_id) w order by 1);
       for v_kind, v_table in values ('booking', 'bookings'), ('conversation', 'conversations'), ('lead', 'leads'), ('quotation', 'quotations'),
                                     ('service', 'booking_items'), ('task', 'tasks') loop
           execute format('select 1 from public.%I x where x.id in (select split_part(h, '' '', 2)::uuid from unnest($1) h where split_part(h, '' '', 1) = $2)
                           order by x.id for no key update', v_table) using v_held, v_kind;
       end loop;
       if v_held is distinct from array(select w.kind || ' ' || w.id from app.open_work(p_from_user_id) w order by 1) then
           raise exception 'the work of this colleague changed while it was being handed over; nothing moved, try again';
       end if;

       -- A service keeps the reason of its last move and asks for a different one each time, so the two names are part of it.
       v_why := v_why || ' (' || v_from || ' > ' || v_to || ')';
       for v_work in select w.kind, w.id from app.open_work(p_from_user_id) w where w.kind || ' ' || w.id = any (v_held) order by w.kind, w.id loop
           case v_work.kind
               when 'lead' then
                   perform app.reassign_lead(v_work.id, p_to_user_id, v_why);
               when 'service' then
                   perform app.reassign_booking_item(v_work.id, v_why,
                       p_owner_user_id => case when i.owner_user_id = p_from_user_id then p_to_user_id end,
                       p_operational_owner_user_id => case when i.operational_owner_user_id = p_from_user_id then p_to_user_id end)
                   from public.booking_items i where i.id = v_work.id and i.tenant_id = v_tenant;
               when 'task' then
                   perform app.assign_task(v_work.id, p_to_user_id, p_reason => v_why);
               when 'booking' then
                   update public.bookings set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
               when 'quotation' then
                   update public.quotations set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
               when 'conversation' then
                   update public.conversations set owner_user_id = p_to_user_id where id = v_work.id and tenant_id = v_tenant;
           end case;
           v_moved := jsonb_set(v_moved, array[v_work.kind], coalesce(v_moved -> v_work.kind, '[]') || to_jsonb(v_work.id));
           v_total := v_total + 1;
       end loop;
       -- A row the caller may read but not change is skipped by its row rule without an error, so the move is checked.
       if exists (select 1 from app.open_work(p_from_user_id)) then
           raise exception 'the work of this colleague changed while it was being handed over; nothing moved, try again';
       end if;
       if v_total > 0 then
           perform app.record_event(v_tenant, 'work_handed_over', 'user', p_from_user_id, app.current_user_id(), null, null, btrim(p_reason),
               jsonb_build_object('to_user_id', p_to_user_id, 'moved', v_moved), 'info');
       end if;
       return v_total;
   end;
   $$;

   create function public.open_work_counts(p_user_id uuid)
   returns table (kind text, open_count bigint)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.open_work_counts(p_user_id) $$;

   create function public.hand_over_work(p_from_user_id uuid, p_to_user_id uuid, p_reason text)
   returns bigint
   language sql
   set search_path = ''
   as $$ select app.hand_over_work(p_from_user_id, p_to_user_id, p_reason) $$;

   -- The handover runs as its caller, so the caller must be able to ask whether they manage the leaver: a yes or no about their
   -- own reach in their own company, in a schema the API does not serve.
   grant execute on function app.can_reach_user(uuid) to authenticated;
   revoke execute on function app.open_work(uuid), app.open_work_counts(uuid), app.hand_over_work(uuid, uuid, text),
       public.open_work_counts(uuid), public.hand_over_work(uuid, uuid, text) from public, anon;
   grant execute on function app.open_work(uuid), app.open_work_counts(uuid), app.hand_over_work(uuid, uuid, text),
       public.open_work_counts(uuid), public.hand_over_work(uuid, uuid, text) to authenticated;
   ```

   The resulting file's Git blob is 9e2829a21eca6c7c15957c3f3002d1125cfbafae.

7. Check whether `supabase/migrations/20261228160000_correct_a_draft_quotation_line.sql` contains `-- Correcting a line of a draft quotation.`; if so record Already Applied when its Git blob is fc6723858cd890d511f279c50296aa821bf04a92, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the correction migration: a line of a draft quotation changes), and change nothing else:

   ```text
   -- Correcting a line of a draft quotation.
   --
   -- A line could be added to a draft and never changed or taken off, so a wrong price meant a new quotation, and a rejected
   -- quotation reopened as a draft could not be repriced. app.guard_quotation_item_parent_editable (20261010140000) already
   -- holds what a changed line must be: on a draft, on its own quotation, in its currency, at quantity times unit price. This
   -- adds the act itself. The quotation's total follows from app.recompute_quotation_total, and a Hajj or Umrah price cap is
   -- judged again by its own guard.
   -- What the line said before is kept in the event: a quotation that was sent, rejected and reopened keeps what the customer saw.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'quotation_line_corrected', 'Quotation Line Corrected', 956, true, true);

   -- Nobody signed in may delete from any table, and that stays. This takes off one line of a draft, for app.correct_quotation_item.
   -- It runs past the row rules, so it asks the quotations' own rule itself: who may not open a quotation takes nothing off it.
   create function app.drop_draft_quotation_line(p_quotation_item_id uuid)
   returns void
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_QUOTATION');
       delete from public.quotation_items i using public.quotations q
        where i.id = p_quotation_item_id and i.tenant_id = v_tenant
          and q.id = i.quotation_id and q.tenant_id = v_tenant and q.quotation_status_code = 'draft'
          and ((select app.has_tenant_wide_read())
               or (select app.current_user_id()) = q.owner_user_id
               or (q.owner_branch_id in (select app.visible_branch_ids())
                   and ((select app.has_permission('VIEW_BRANCH_DATA'))
                        or ((select app.has_permission('VIEW_DEPARTMENT_RECORDS'))
                            and q.owner_department_id in (select app.visible_department_ids())))));
       if not found then
           raise exception 'the line is not on a draft quotation in your tenant' using errcode = '42501';
       end if;
   end;
   $$;

   create function app.correct_quotation_item(p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text default null)
   returns uuid
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_quotation uuid;
       v_status text;
       v_old public.quotation_items;
       v_description text := nullif(btrim(p_description), '');
       -- As the line stores them, so the comparison, the total and the event all speak of the same numbers.
       v_quantity numeric := round(p_quantity, 2);
       v_unit_price numeric := round(p_unit_price, 4);
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_QUOTATION');
       -- The quotation is locked first, as adding a line and sending it do, so a correction and a send follow each other.
       select q.id, q.quotation_status_code into v_quotation, v_status
         from public.quotations q
        where q.tenant_id = v_tenant
          and q.id = (select i.quotation_id from public.quotation_items i where i.id = p_quotation_item_id and i.tenant_id = v_tenant)
          for update;
       if found then
           select i.* into v_old from public.quotation_items i where i.id = p_quotation_item_id and i.quotation_id = v_quotation;
       end if;
       if v_old.id is null then
           raise exception 'the quotation line is not in your tenant' using errcode = '42501';
       end if;
       if v_status <> 'draft' then
           raise exception 'a line can only be corrected on a draft quotation (status: %)', v_status using errcode = '23514';
       end if;
       if p_quantity is null or p_quantity < 0 or p_quantity = 'NaN' or (p_quantity > 0 and (p_unit_price is null or p_unit_price < 0 or p_unit_price = 'NaN')) then
           raise exception 'a line needs a quantity, or zero to take it off, and a unit price of zero or more' using errcode = '23514';
       end if;

       if p_quantity > 0 and v_quantity = 0 then
           raise exception 'a quantity has at most two decimals' using errcode = '23514';
       end if;

       if v_quantity = 0 then
           perform app.drop_draft_quotation_line(p_quotation_item_id);
       elsif (v_quantity, v_unit_price, v_description) is not distinct from (v_old.quantity, v_old.unit_price, v_old.description) then
           return v_quotation;
       else
           update public.quotation_items
              set quantity = v_quantity, unit_price = v_unit_price, total_amount = v_quantity * v_unit_price, description = v_description
            where id = p_quotation_item_id;
       end if;
       perform app.record_event(v_tenant, 'quotation_line_corrected', 'quotation', v_quotation, app.current_user_id(), null, null, null,
           jsonb_build_object('line_id', v_old.id, 'service_type_code', v_old.service_type_code, 'currency_code', v_old.currency_code,
               'before', jsonb_build_object('quantity', v_old.quantity, 'unit_price', v_old.unit_price, 'description', v_old.description),
               'after', case when v_quantity > 0
                   then jsonb_build_object('quantity', v_quantity, 'unit_price', v_unit_price, 'description', v_description) end), 'info');
       return v_quotation;
   end;
   $$;

   comment on function app.correct_quotation_item(uuid, numeric, numeric, text) is
       'Changes the quantity, unit price and description of a line on a draft quotation, or takes the line off at quantity zero. Returns the quotation. The event keeps what the line said before.';

   create function public.correct_quotation_item(p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text default null)
   returns uuid
   language sql
   set search_path = ''
   as $$ select app.correct_quotation_item(p_quotation_item_id, p_quantity, p_unit_price, p_description) $$;

   revoke execute on function app.drop_draft_quotation_line(uuid), app.correct_quotation_item(uuid, numeric, numeric, text),
       public.correct_quotation_item(uuid, numeric, numeric, text) from public, anon;
   grant execute on function app.drop_draft_quotation_line(uuid), app.correct_quotation_item(uuid, numeric, numeric, text),
       public.correct_quotation_item(uuid, numeric, numeric, text) to authenticated;
   ```

   The resulting file's Git blob is fc6723858cd890d511f279c50296aa821bf04a92.

8. Check whether `supabase/tests/244_money_accounts_test.sql` contains `-- Money accounts: which cash box or bank account a payment or a refund moved through (20261228100000).`; if so record Already Applied when its Git blob is 8f7e6906386c324360be876e2422b61fd109ab4d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 244: money accounts), and change nothing else:

   ```text
   -- Money accounts: which cash box or bank account a payment or a refund moved through (20261228100000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
   -- permission. A rival company has one owner, `riv`, with one account and one rate of its own. The company keeps EGP cash that
   -- starts with 1000, an empty EGP bank account and an empty SAR cash box. 1 SAR = 14.60 EGP; 1 EGP = 0.0685 SAR.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(109);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24400000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q244.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q244 Travel','q244-travel','active','EGP'), (pg_temp.id('2'),'Q244 Rival','q244-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q244-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q244-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q244.test', true, pg_temp.id('a' || n)
   from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
          case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
   from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
   insert into public.suppliers (id, tenant_id, name, supplier_type_code) values (pg_temp.id('e1'),pg_temp.id('1'),'Hotel in Makkah','general_supplier');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
     (pg_temp.id('f9'),pg_temp.id('2'),'cash','Rival cash','EGP');
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values
     (pg_temp.id('99'),pg_temp.id('2'),'SAR','EGP',13,now() - interval '1 day');

   -- What happened when this ran: 'done', or the error code.
   create function pg_temp.try(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlstate; end $$;
   create function pg_temp.says(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlerrm; end $$;
   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   create function pg_temp.account(p_id text, p_type text, p_name text, p_currency text, p_opening text default '0', p_tenant text default '1')
   returns text language sql as $$
     select pg_temp.try(format('insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
       values (%L,%L,%L,%L,%L,%s)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_type, p_name, p_currency, p_opening)) $$;
   create function pg_temp.rate(p_id text, p_from text, p_to text, p_rate text, p_source text, p_starts text default '-1 hour') returns text language sql as $$
     select pg_temp.try(format('insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at, source_note)
       values (%L,%L,%L,%L,%s,now() + interval %L,%L)', pg_temp.id(p_id), pg_temp.id('1'), p_from, p_to, p_rate, p_starts, p_source)) $$;
   -- A payment to the supplier through an account; the answer is the account's amount and currency, or the error text.
   create function pg_temp.supplier(p_amount text, p_currency text, p_account text, p_rate text default null) returns text language plpgsql as $$
   declare v uuid; a text;
   begin
     v := public.record_supplier_payment(pg_temp.id('e1'), p_amount::numeric, p_currency, 'cash',
            p_financial_account_id => pg_temp.id(p_account), p_exchange_rate_id => pg_temp.id(p_rate));
     select account_amount || ' ' || account_currency_code into a from public.money_posting('payment', v);
     return a;
   exception when others then return sqlerrm; end $$;
   -- One balance line: in, out, balance.
   create function pg_temp.balance(p_name text) returns text language sql as $$
     select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || coalesce(trim_scale(balance)::text, '-')
     from public.financial_account_balances() where name is not distinct from p_name $$;
   create temp table kept (k text primary key, v uuid);
   grant all on kept to authenticated;

   -- SHAPE AND DOORS.
   select ok(not has_function_privilege('anon', 'public.financial_account_balances()', 'EXECUTE')
     and not has_function_privilege('anon', 'public.financial_account_movements(uuid, date, date, boolean)', 'EXECUTE')
     and not has_function_privilege('anon', 'public.record_payment(uuid, numeric, text, timestamptz, text, uuid, uuid, uuid)', 'EXECUTE')
     and not has_function_privilege('anon', 'public.advance_refund(uuid, text, text, uuid, uuid, timestamptz)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
   select ok(not has_function_privilege('authenticated', 'app.money_movements()', 'EXECUTE'), 'the shared list of movements is not a door of its own');
   select is((select count(*)::int from pg_proc where proname in ('record_payment','record_supplier_payment','advance_refund')
     and pronamespace in ('app'::regnamespace,'public'::regnamespace)), 6, 'each money function has one version, not two');

   -- ACCOUNTS AND RATES.
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is(pg_temp.account('f1','cash','Office cash','EGP'), '42501', 'an employee cannot add an account');
   select is(pg_temp.rate('91','SAR','EGP','14.60','Bank sell rate'), '42501', 'nor set a rate');
   select pg_temp.sign_in('a5');
   select is(pg_temp.account('f1','cash','Office cash','EGP','1000'), 'done', 'the finance manager adds the cash box with 1000 in it');
   select is(pg_temp.account('f2','bank','Bank','EGP'), 'done', 'and the bank account');
   select is(pg_temp.account('f3','cash','Riyal cash','SAR'), 'done', 'and the SAR cash box');
   select isnt(pg_temp.account('f4','cash','Theirs','EGP','0','2'), 'done', 'but no account inside another company');
   select is(pg_temp.account('f5','bank',' office CASH ','EGP'), '23505', 'nor a second account with the name of the first');
   select is(pg_temp.rate('91','SAR','EGP','14.60','Bank sell rate'), 'done', 'the finance manager sets the SAR rate with its source');
   select is(pg_temp.rate('92','EGP','SAR','0.0685','Bank buy rate'), 'done', 'and the rate the other way');
   select is(pg_temp.rate('93','USD','EGP','50','  '), '23514', 'a blank source is refused');
   select is(pg_temp.rate('94','SAR','EGP','15','Tomorrow''s rate','1 day'), 'done', 'a rate that starts tomorrow is set');
   reset role;
   select is((select count(*)::int from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'financial_account_created'
     and actor_user_id = pg_temp.id('15')), 3, 'each new account leaves a trace with the person who added it');
   select is((select payload -> 'current' ->> 'source_note' from public.events where event_type_code = 'exchange_rate_set' and entity_id = pg_temp.id('91')),
     'Bank sell rate', 'the trace of a rate carries its source');

   -- CUSTOMER MONEY.
   set local role authenticated;
   select pg_temp.sign_in('a5');
   insert into kept values ('inv', public.create_invoice(pg_temp.id('d1'), 'EGP', 5000));
   select public.issue_invoice((select v from kept where k = 'inv'));
   insert into kept values ('p1', public.record_payment((select v from kept where k = 'inv'), 2000, 'cash', p_financial_account_id => pg_temp.id('f1')));
   select is((select trim_scale(account_amount) || ' ' || account_currency_code from public.money_posting('payment', (select v from kept where k = 'p1'))), '2000 EGP',
     'a customer payment goes into the cash box');
   insert into kept values ('p2', public.record_payment((select v from kept where k = 'inv'), 500, 'cash'));
   select ok((select financial_account_id is null and account_amount is null from public.money_posting('payment', (select v from kept where k = 'p2'))),
     'a payment that names no account still works, as before');
   select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_financial_account_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('f3'))),
     'cross-currency posting refused', 'EGP into the SAR box without a rate is refused');
   select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_financial_account_id => %L, p_exchange_rate_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('f3'), pg_temp.id('91'))),
     'exchange rate converts SAR -> EGP', 'and with the rate of the other direction');
   select matches(pg_temp.says(format('select public.record_payment(%L, 10, ''cash'', p_exchange_rate_id => %L)', (select v from kept where k = 'inv'), pg_temp.id('91'))),
     'no financial account', 'a rate with no account is refused');
   select is((select trim_scale(sum(allocated_amount)) from public.payment_allocations where invoice_id = (select v from kept where k = 'inv')), 2500::numeric,
     'a refused payment leaves nothing on the invoice');

   -- SUPPLIER MONEY.
   select is(pg_temp.supplier('100','SAR','f2','91'), '1460.0000 EGP', '100 SAR paid from the EGP bank takes 1460 EGP at the recorded rate');
   select is(pg_temp.supplier('40','SAR','f3'), '40.0000 SAR', 'SAR from the SAR box needs no rate');
   select matches(pg_temp.supplier('40','SAR','f3','91'), 'no conversion applies', 'and takes none');
   select matches(pg_temp.supplier('40','SAR','f2'), 'cross-currency posting refused', 'SAR from the EGP bank without a rate is refused');
   select matches(pg_temp.supplier('40','SAR','f2','99'), 'not in your tenant', 'the rate of another company is refused');
   select matches(pg_temp.supplier('40','SAR','f2','94'), 'starts after the money moved', 'a rate that starts after the payment is refused');
   select is((select count(*)::int from public.payments where amount = 40 and currency_code = 'SAR'), 1, 'and only the first of these is recorded');
   select matches(pg_temp.says('update public.payments set paid_at = now() - interval ''2 days'' where amount = 100 and currency_code = ''SAR'''), 'starts after the money moved',
     'and a payment is not moved to a day before its rate began');
   select isnt(pg_temp.supplier('40','EGP','f9'), '40.0000 EGP', 'the account of another company is refused');
   select pg_temp.sign_in('a2');
   select matches(pg_temp.supplier('40','EGP','f1'), 'permission denied', 'an employee cannot pay a supplier');

   -- REFUNDS.
   select pg_temp.sign_in('a5');
   insert into kept select 'r' || n, public.record_refund(pg_temp.id('d1'), a, 'EGP', 'other') from (values (1,300),(2,33.33),(3,50),(4,70)) v(n, a);
   select public.advance_refund(v, 'approved') from kept where k in ('r1','r2','r4');
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''approved'', null, %L)', (select v from kept where k = 'r3'), pg_temp.id('f1'))),
     'only a completed refund', 'a refund that is only approved cannot name an account');
   select is(pg_temp.try(format('update public.refunds set financial_account_id = %L where id = %L', pg_temp.id('f1'), (select v from kept where k = 'r3'))), '23514',
     'nor by a direct change');
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'))),
     'cross-currency posting refused', 'an EGP refund from the SAR box without a rate is refused');
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'), pg_temp.id('91'))),
     'exchange rate converts SAR -> EGP', 'and with the rate of the other direction');
   select is((select refund_status_code from public.refunds where id = (select v from kept where k = 'r2')), 'approved', 'and the refund stays approved');
   -- A page sends back when the refund it shows was last saved. `now()` stands still in this test, so a page that saw another save sends
   -- another moment, down to the microsecond.
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, null, %L)', (select v from kept where k = 'r1'), pg_temp.id('f1'),
     (select updated_at - interval '1 microsecond' from public.refunds where id = (select v from kept where k = 'r1')))),
     'refund was changed since you opened it', 'a refund changed since its page opened is not paid out');
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''cancelled'', null, null, null, %L)', (select v from kept where k = 'r1'),
     (select updated_at + interval '1 microsecond' from public.refunds where id = (select v from kept where k = 'r1')))),
     'refund was changed since you opened it', 'nor moved any other way');
   select is((select refund_status_code from public.refunds where id = (select v from kept where k = 'r1')), 'approved', 'and it stays as it was');
   select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, null, %L)', (select v from kept where k = 'r1'), pg_temp.id('f1'),
     (select updated_at from public.refunds where id = (select v from kept where k = 'r1')))), 'done',
     'a refund is completed from the cash box by the page that shows it as it is');
   select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L, %L)', (select v from kept where k = 'r2'), pg_temp.id('f3'), pg_temp.id('92'))), 'done',
     'and one from the SAR box with the rate');
   select is((select account_amount || ' ' || account_currency_code from public.money_posting('refund', (select v from kept where k = 'r2'))), '2.2831 SAR',
     '33.33 EGP at 0.0685 is 2.2831 SAR, kept to four decimals');
   select is(pg_temp.says(format('select public.advance_refund(%L, ''completed'')', (select v from kept where k = 'r4'))), 'done', 'a refund with no account still completes, as before');

   -- A RATE THAT MONEY CITES IS HISTORY.
   select is(pg_temp.try(format('update public.exchange_rates set source_note = ''Another source'' where id = %L', pg_temp.id('91'))), '23514', 'the source of a used rate cannot change');
   select is(pg_temp.try(format('update public.exchange_rates set rate = 1 where id = %L', pg_temp.id('92'))), '23514', 'nor the rate that only a refund used');

   -- THE BALANCES.
   select is(pg_temp.balance('Office cash'), '2000 300 2700', 'cash: 1000 at the start, 2000 in, 300 refunded, 2700 now');
   select is(pg_temp.balance('Bank'), '0 1460 -1460', 'the bank shows what left it in its own currency');
   select is(pg_temp.balance('Riyal cash'), '0 42.2831 -42.2831', 'the SAR box shows SAR');
   select is(pg_temp.balance(null), '500 70 -', 'money with no account is one line of its own with no balance; a refund not yet completed is nowhere');
   select is((select string_agg(line_no || ' ' || kind || ' ' || coalesce(party_name, '-') || ' ' || trim_scale(balance), '; ' order by line_no)
     from app.financial_account_movements(pg_temp.id('f1'))), '0 opening - 1000; 1 customer_payment Buyer 3000; 2 customer_refund Buyer 2700',
     'the cash box line by line, with the balance after each');
   select is((select string_agg(line_no || ' ' || trim_scale(balance), '; ') from app.financial_account_movements(pg_temp.id('f1'), current_date + 2, current_date + 9)), '0 2700',
     'a later period opens with the balance so far');
   select is((select trim_scale(rate) || ' ' || trim_scale(amount) || ' ' || currency_code from app.financial_account_movements(pg_temp.id('f2')) where line_no = 1), '14.6 -100 SAR',
     'a converted line shows its own amount, currency and rate');
   select is((select count(*)::int from app.financial_account_movements() where balance is null and line_no > 0), 2, 'the money with no account can be listed');
   select is(pg_temp.try('select * from app.financial_account_movements(null, current_date, current_date - 1)'), '22023', 'a period that ends before it starts is refused');

   -- PUTTING IT RIGHT, AND SWITCHING OFF.
   create temp table cash_before as select pg_temp.balance('Office cash') as v;
   select is(pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f1'), (select v from kept where k = 'p2'))), 'done',
     'a payment with no account is given one later');
   select is(pg_temp.balance('Office cash'), '2500 300 3200', 'and the balance follows');
   select is(pg_temp.try(format('update public.financial_accounts set currency_code = ''SAR'' where id = %L', pg_temp.id('f3'))), 'done', 'the same currency again is no change');
   select is(pg_temp.try(format('update public.financial_accounts set is_active = false where id = %L', pg_temp.id('f2'))), 'done', 'an account is switched off');
   select matches(pg_temp.supplier('5','EGP','f2'), 'switched off', 'it takes no new money');
   select public.advance_refund((select v from kept where k = 'r3'), 'approved');
   select matches(pg_temp.says(format('select public.advance_refund(%L, ''completed'', null, %L)', (select v from kept where k = 'r3'), pg_temp.id('f2'))), 'switched off',
     'and gives no refund');
   select is(pg_temp.balance('Bank'), '0 1460 -1460', 'and its history stays');
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, booking_status_code, title, booking_reference)
   values (pg_temp.id('b7'), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), pg_temp.id('d1'), pg_temp.id('12'), 'confirmed', 'Own trip', 'Q244-1');
   insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
   values (pg_temp.id('b8'), pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), pg_temp.id('b7'), 3, 'EGP', 'cash', null, now(), pg_temp.id('11'));
   insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, refund_reason_code, amount, currency_code, refund_status_code)
   values (pg_temp.id('be'), pg_temp.id('1'), 'customer_refund', pg_temp.id('d1'), pg_temp.id('b7'), 'other', 2, 'EGP', 'requested');
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is((select count(*)::int from public.payments where id = pg_temp.id('b8')), 1, 'an employee sees the money of their own booking');
   select is(pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f1'), pg_temp.id('b8'))), '42501', 'and cannot put it in an account');
   -- Without the key every account answers alike: one in pounds, one in riyals, one that is switched off, one that is not there.
   create function pg_temp.answers(p_sql text) returns text language sql as $$
     select string_agg(distinct regexp_replace(pg_temp.says(format(p_sql, a)), '^permission denied.*', 'denied'), ' | ')
     from unnest(array[pg_temp.id('f1'), pg_temp.id('f2'), pg_temp.id('f3'), pg_temp.id('f8')]) a $$;
   select is(pg_temp.answers('update public.payments set financial_account_id = %L where id = ' || quote_literal(pg_temp.id('b8'))), 'denied', 'nor learn about the account from the refusal');
   select is(pg_temp.answers('insert into public.payments (tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id)
     values (' || quote_literal(pg_temp.id('1')) || ', ''supplier_payment'', ' || quote_literal(pg_temp.id('e1')) || ', ' || quote_literal(pg_temp.id('b7')) || ', 3, ''EGP'', ''cash'', %L)'), 'denied', 'nor from a new payment');
   select is((select count(*)::int from public.refunds where id = pg_temp.id('be')), 1, 'the refund of that booking is open to them too');
   select is(pg_temp.answers('update public.refunds set financial_account_id = %L where id = ' || quote_literal(pg_temp.id('be'))), 'denied', 'and answers no more');
   select pg_temp.try(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f3'), (select v from kept where k = 'p1')));
   select pg_temp.try(format('update public.refunds set financial_account_id = null, exchange_rate_id = null where id = %L', (select v from kept where k = 'r1')));
   select is(pg_temp.try('select * from public.financial_account_balances()'), '42501', 'an employee cannot read the balances');
   select is(pg_temp.try(format('select * from app.financial_account_movements(%L)', pg_temp.id('f1'))), '42501', 'nor an account');
   -- THE CUSTOMER'S NAME. Fin has the money of every branch, and the customers of Cairo only.
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.branches (id, tenant_id, name, slug) values (pg_temp.id('b3'),pg_temp.id('1'),'Alexandria','q244-alexandria');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d3'),pg_temp.id('1'),'person','Far buyer',pg_temp.id('b3'));
   insert into public.payments (id, tenant_id, payment_direction_code, customer_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
   values (pg_temp.id('b9'), pg_temp.id('1'), 'customer_payment', pg_temp.id('d3'), 7, 'EGP', 'cash', null, now(), pg_temp.id('11'));
   set local role authenticated;
   select pg_temp.sign_in('a5');
   select is((select count(*)::int from public.customers where id = pg_temp.id('d3')), 0, 'the finance manager cannot open a customer of another branch');
   select is((select coalesce(party_name, '-') || ' ' || trim_scale(amount) from app.financial_account_movements() where source_id = pg_temp.id('b9')), '- 7',
     'so the line shows the money and leaves the name out');
   select is((select count(*)::int from app.financial_account_movements(pg_temp.id('f1')) where party_name = 'Buyer'), (select count(*)::int from app.financial_account_movements(pg_temp.id('f1')) where kind like 'customer%'),
     'a customer of their own branch is still named');
   select pg_temp.sign_in('a1');
   select is((select party_name from app.financial_account_movements() where source_id = pg_temp.id('b9')), 'Far buyer', 'someone who sees every branch reads the name');
   select pg_temp.sign_in('a4');
   select is((select string_agg(name, ',') from public.financial_account_balances()), 'Rival cash', 'the rival owner sees only the rival''s account');
   select matches(pg_temp.says(format('select * from app.financial_account_movements(%L)', pg_temp.id('f1'))), 'not in your tenant', 'and cannot open this one');
   reset role;
   select is((select financial_account_id from public.payments where id = (select v from kept where k = 'p1')), pg_temp.id('f1'), 'the employee''s try at moving a payment changed nothing');
   select is((select financial_account_id from public.refunds where id = (select v from kept where k = 'r1')), pg_temp.id('f1'), 'nor did the try at taking a completed refund off its account');
   select is((select string_agg(entity_type || ' ' || (payload -> 'previous' ->> case entity_type when 'payment' then 'financial_account_id' else 'is_active' end is null)::text, ', ' order by entity_type)
     from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'money_account_changed'), 'financial_account false, payment true',
     'both later changes left a trace with what was there before, and nothing else did');
   select pg_temp.sign_in('a5');
   select is(pg_temp.try(format('update public.payments set financial_account_id = null where id = %L', (select v from kept where k = 'p2'))), 'done', 'finance takes a payment off the wrong account');
   select is(pg_temp.balance('Office cash'), (select v from cash_before), 'and the balance goes back to what it was before that payment');
   reset role;
   select is((select count(*)::int from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'money_account_changed' and entity_id = (select v from kept where k = 'p2')
     and payload -> 'previous' ->> 'financial_account_id' = pg_temp.id('f1')::text and payload -> 'current' ->> 'financial_account_id' is null and actor_user_id = pg_temp.id('15')), 1,
     'and the log names the account it left and who did it');

   -- THE SAME FORM SENT TWICE, WITH AN ACCOUNT. The account is part of the request.
   set local role authenticated;
   select pg_temp.sign_in('a5');
   insert into kept values ('inv2', public.create_invoice(pg_temp.id('d1'), 'EGP', 100));
   select public.issue_invoice((select v from kept where k = 'inv2'));
   insert into kept values ('p3', public.record_payment((select v from kept where k = 'inv2'), 20, 'cash', p_idempotency_key => pg_temp.id('e901'), p_financial_account_id => pg_temp.id('f1')));
   select is(public.record_payment((select v from kept where k = 'inv2'), 20, 'cash', p_idempotency_key => pg_temp.id('e901'), p_financial_account_id => pg_temp.id('f1')),
     (select v from kept where k = 'p3'), 'the same payment sent again answers with the first');
   select is(pg_temp.says(format('select public.record_payment(%L, 20, ''cash'', p_idempotency_key => %L, p_financial_account_id => %L)', (select v from kept where k = 'inv2'), pg_temp.id('e901'), pg_temp.id('f2'))) ~ 'different', true,
     'the same key into another account is refused');
   select is(pg_temp.says(format('select public.record_payment(%L, 20, ''cash'', p_idempotency_key => %L)', (select v from kept where k = 'inv2'), pg_temp.id('e901'))) ~ 'different', true,
     'and so is the same key with the account left out');
   insert into kept values ('p4', public.record_payment((select v from kept where k = 'inv2'), 30, 'cash', p_idempotency_key => pg_temp.id('e902')));
   select is(public.record_payment((select v from kept where k = 'inv2'), 30, 'cash', p_idempotency_key => pg_temp.id('e902')), (select v from kept where k = 'p4'),
     'a payment that names no account is written once too');
   select is((select count(*)::int from public.payments where id in (select payment_id from public.payment_allocations where invoice_id = (select v from kept where k = 'inv2'))), 2,
     'five sendings made two payments');

   -- A RATE WITH NO TIME starts when it is saved, so the same form sent again can tell its own rate from another.
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate) values (pg_temp.id('97'), pg_temp.id('1'), 'USD', 'EGP', 50);
   select is((select effective_at = created_at from public.exchange_rates where id = pg_temp.id('97')), true, 'a rate sent without a time starts at the moment it is saved');

   -- THE LIST AS ONE ANSWER: what the app reads is one state, never two pages of two states.
   select is(public.financial_account_movements(pg_temp.id('f1')), (select jsonb_agg(to_jsonb(m) order by m.line_no) from app.financial_account_movements(pg_temp.id('f1')) m),
     'the public reader answers the same lines in the same order, as one list');
   select is(public.financial_account_movements(pg_temp.id('f1'), null, null, true) = '[]' or jsonb_typeof(public.financial_account_movements(pg_temp.id('f1'), null, null, true) -> 0) = 'object', true,
     'and a list either way');
   select is(public.financial_account_movements(null, current_date + 5, current_date + 6), '[]', 'a period with nothing in it is an empty list, not nothing');

   -- AN ACCOUNT THAT ONLY A REFUND USED, and its lines in the order the money moved.
   select pg_temp.account('f6', 'cash', 'Refund box', 'EGP');
   select public.advance_refund((select v from kept where k = 'r3'), 'completed', null, pg_temp.id('f6'));
   select is(pg_temp.try(format('update public.financial_accounts set currency_code = ''SAR'' where id = %L', pg_temp.id('f6'))), '42501', 'one refund alone fixes the currency of its account');
   insert into kept values ('p5', public.record_supplier_payment(pg_temp.id('e1'), 5, 'EGP', 'cash', p_paid_at => now() - interval '3 days', p_financial_account_id => pg_temp.id('f6'),
     p_idempotency_key => pg_temp.id('e903')));
   select is((select string_agg(line_no || ' ' || kind || ' ' || trim_scale(balance), '; ' order by line_no) from app.financial_account_movements(pg_temp.id('f6'), current_date - 9)),
     '0 opening 0; 1 supplier_payment -5; 2 customer_refund -55', 'the older line comes first, whichever was typed first');
   select is(pg_temp.says(format('select public.record_supplier_payment(%L, 5, ''EGP'', ''cash'', p_paid_at => %L, p_financial_account_id => %L, p_idempotency_key => %L)',
     pg_temp.id('e1'), now() - interval '3 days', pg_temp.id('f1'), pg_temp.id('e903'))) ~ 'different', true, 'the same key pays no supplier from another account');
   select is(pg_temp.try(format('update public.refunds set financial_account_id = null where id = %L', (select v from kept where k = 'r3'))), 'done', 'finance takes a refund off the wrong account');
   reset role;
   select is((select count(*)::int from public.events where event_type_code = 'money_account_changed' and entity_type = 'refund' and entity_id = (select v from kept where k = 'r3')
     and payload -> 'previous' ->> 'financial_account_id' = pg_temp.id('f6')::text and actor_user_id = pg_temp.id('15')), 1, 'and that leaves its trace too');

   -- MONEY OF ANOTHER COMPANY, money a supplier gives back, and a customer of no branch.
   select set_config('request.jwt.claims', '', true);
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d5'),pg_temp.id('2'),'person','Theirs',pg_temp.id('b2')), (pg_temp.id('d6'),pg_temp.id('1'),'person','No branch',null);
   insert into public.payments (id, tenant_id, payment_direction_code, customer_id, amount, currency_code, payment_method_code, paid_at) values
     (pg_temp.id('ba'), pg_temp.id('2'), 'customer_payment', pg_temp.id('d5'), 11, 'EGP', 'cash', now()),
     (pg_temp.id('bb'), pg_temp.id('1'), 'customer_payment', pg_temp.id('d6'), 12, 'EGP', 'cash', now());
   insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, supplier_id, amount, currency_code, refund_status_code, refund_reason_code, requested_at, completed_at) values
     (pg_temp.id('bc'), pg_temp.id('2'), 'customer_refund', pg_temp.id('d5'), null, 4, 'EGP', 'completed', 'other', now(), now()),
     (pg_temp.id('bd'), pg_temp.id('1'), 'supplier_refund', null, pg_temp.id('e1'), 6, 'EGP', 'completed', 'other', now(), now());
   select is((select branch_id from public.customers where id = pg_temp.id('d6')), null, 'one customer belongs to no branch');
   set local role authenticated;
   select pg_temp.sign_in('a4');
   select is(pg_temp.balance(null), '11 4 -', 'the rival owner counts the rival''s money');
   select pg_temp.sign_in('a1');
   select is((select count(*)::int from app.financial_account_movements() where source_id in (pg_temp.id('ba'), pg_temp.id('bc'))), 0, 'and it is on nobody else''s list');
   select is((select trim_scale(amount) from app.financial_account_movements() where source_id = pg_temp.id('bd')), 6::numeric, 'money a supplier gives back comes in');
   select is((select party_name from app.financial_account_movements() where source_id = pg_temp.id('bb')), 'No branch', 'someone who sees every branch reads the name of a customer of none');
   reset role;

   select set_config('request.jwt.claims', '', true);
   select matches(pg_temp.says(format('update public.refunds set completed_at = now() - interval ''2 days'' where id = %L', (select v from kept where k = 'r2'))),
     'starts after the money moved', 'nor is a refund');
   -- A caller who names another company learns nothing about its accounts and rates: the answer is the same whether they exist or not.
   set local role authenticated;
   select pg_temp.sign_in('a5');
   create function pg_temp.theirs(p_table text, p_account text, p_rate text) returns text language sql as $$
     select pg_temp.says(format(case p_table
       when 'payments' then 'insert into public.payments (tenant_id, payment_direction_code, supplier_id, payment_method_code, amount, currency_code, financial_account_id, exchange_rate_id) values (%L, ''supplier_payment'', %L, ''cash'', 5, ''SAR'', %L, %L)'
       when 'refunds' then 'insert into public.refunds (tenant_id, payment_direction_code, customer_id, refund_reason_code, amount, currency_code, financial_account_id, exchange_rate_id, refund_status_code) values (%L, ''customer_refund'', %L, ''other'', 5, ''SAR'', %L, %L, ''requested'')'
       else 'insert into public.expenses (tenant_id, expense_category_code, note, amount, currency_code, financial_account_id, exchange_rate_id) values (%L, ''office'', %L, 5, ''SAR'', %L, %L)' end,
       pg_temp.id('2'), pg_temp.id('d1'), pg_temp.id(p_account), pg_temp.id(p_rate))) $$;
   select is((select string_agg(distinct pg_temp.theirs(t, a, r), ' | ') from unnest(array['payments', 'refunds', 'expenses']) t, unnest(array['f9', 'ff']) a, unnest(array['99', '98', null]) r),
     'this money is not in your tenant', 'every try at another company''s account or rate gets one answer');
   reset role;

   -- TWO PEOPLE AT ONCE cannot be shown inside one transaction, so the locks that decide it are pinned here: money holds the
   -- account and the rate it reads, a change of either waits for that money, and a refund is completed once.
   select is((select string_agg(proname, ' ' order by proname) from pg_proc where pronamespace = 'app'::regnamespace and (
       (proname in ('guard_account_posting', 'guard_money_account_is_open') and (length(prosrc) - length(replace(prosrc, 'for key share', ''))) / length('for key share') = 2)
       or (proname in ('forbid_used_account_redenomination', 'guard_exchange_rate_write', 'advance_refund') and prosrc ~ 'for update'))),
     'advance_refund forbid_used_account_redenomination guard_account_posting guard_exchange_rate_write guard_money_account_is_open', 'each side of an overlap holds the row it reads');
   select ok((select min(tgname) filter (where tgfoid = 'app.guard_money_account_is_open'::regproc) < min(tgname) filter (where tgfoid = 'app.guard_payment_currency_conversion'::regproc)
     from pg_trigger where tgrelid = 'public.payments'::regclass), 'and on a payment it is held before the amount is worked out');
   select is((select count(*)::int from pg_trigger t join pg_trigger k on k.tgrelid = t.tgrelid and k.tgname < t.tgname
       and k.tgfoid in ('app.guard_refund_integrity'::regproc, 'app.guard_financial_capability'::regproc, 'app.guard_expense_change'::regproc)
     where t.tgfoid = 'app.guard_account_posting'::regproc), 3, 'on a refund and an expense the guards that ask for the key run first');

   -- THE STEP OF THE CURRENCY holds for what an account starts with, however it is written. An older finer amount stays until it is changed.
   alter table public.financial_accounts disable trigger financial_accounts_guard_amount_step;
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
   values (pg_temp.id('fe'), pg_temp.id('1'), 'cash', 'Old box', 'EGP', 5.005);
   alter table public.financial_accounts enable trigger financial_accounts_guard_amount_step;
   set local role authenticated;
   select pg_temp.sign_in('a5');
   select is(array[pg_temp.account('fa', 'cash', 'Fine box', 'EGP', '1.005'), pg_temp.account('fa', 'cash', 'Fine box', 'JPY', '-0.5'), pg_temp.account('fa', 'cash', 'Fine box', 'KWD', '1.005')],
     array['23514', '23514', 'done'], 'an account starts with an amount its currency has');
   select is(pg_temp.try(format('update public.financial_accounts set opening_balance = opening_balance, name = ''Older box'' where id = %L', pg_temp.id('fe'))), 'done', 'an older one is still renamed');
   select is(array[pg_temp.says(format('update public.financial_accounts set opening_balance = 6.005 where id = %L', pg_temp.id('fe'))) ~ 'more decimals',
       pg_temp.says(format('update public.financial_accounts set currency_code = ''JPY'' where id = %L', pg_temp.id('fe'))) ~ 'more decimals'], array[true, true], 'and changed only to an amount its currency has');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 8f7e6906386c324360be876e2422b61fd109ab4d.

9. Check whether `supabase/tests/245_customer_debt_age_test.sql` contains `-- How old each customer's debt is (20261228110000).`; if so record Already Applied when its Git blob is 1b395968f038250076c18df6e2f6b345d8ae8a6d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 245: the age of debt), and change nothing else:

   ```text
   -- How old each customer's debt is (20261228110000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who holds no money permission.
   -- A rival company has one owner, `riv`. `Late` owes in every age and in two currencies, `Paid` owes nothing, `Back` paid in
   -- full and was then refunded. Each day is counted from today in Cairo, so the test reads the same on any day.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(21);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24500000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q245.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q245 Travel','q245-travel','active','EGP'), (pg_temp.id('2'),'Q245 Rival','q245-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q245-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q245-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q245.test', true, pg_temp.id('a' || n)
   from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
          case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
   from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Late',pg_temp.id('b1')), (pg_temp.id('d2'),pg_temp.id('1'),'person','Paid',pg_temp.id('b1')),
     (pg_temp.id('d3'),pg_temp.id('1'),'person','Back',pg_temp.id('b1'));

   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   -- An invoice due so many days from today (null: no due day), issued unless it stays a draft.
   create function pg_temp.bill(p_customer text, p_amount numeric, p_due int, p_currency text default 'EGP', p_issue boolean default true)
   returns uuid language plpgsql as $$
   declare v uuid; d date := (now() at time zone 'Africa/Cairo')::date;
   begin
     v := public.create_invoice(pg_temp.id(p_customer), p_currency, p_amount, p_invoice_date => d - 200, p_due_date => d + p_due);
     if p_issue then perform public.issue_invoice(v); end if;
     return v;
   end $$;
   -- One line as text: not late, 1-30, 31-60, 61-90, over 90, other, balance.
   create function pg_temp.line(p_name text, p_currency text default 'EGP') returns text language sql as $$
     select concat_ws(' ', trim_scale(not_late), trim_scale(late_1_30), trim_scale(late_31_60), trim_scale(late_61_90),
                      trim_scale(late_over_90), trim_scale(other_amount), trim_scale(outstanding_balance))
     from public.customer_debt_age where full_name = p_name and currency_code = p_currency $$;
   create temp table kept (k text primary key, v uuid);
   grant all on kept to authenticated;

   select ok(not has_table_privilege('anon', 'public.customer_debt_age', 'SELECT')
     and not has_table_privilege('anon', 'reporting.customer_debt_age', 'SELECT'), 'nobody reads debts without signing in');
   select ok((select bool_and(c.reloptions @> array['security_invoker=true']) from pg_class c
     where c.oid in ('public.customer_debt_age'::regclass, 'reporting.customer_debt_age'::regclass)), 'both views read as the person who asks');
   select ok(not has_table_privilege('authenticated', 'public.customer_debt_age', 'INSERT, UPDATE, DELETE'), 'the page only reads');

   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is((select count(*) from public.customer_debt_age), 0::bigint, 'with no invoices there is no debt');

   -- EACH EDGE OF EACH AGE.
   insert into kept values ('old', pg_temp.bill('d1', 1000, -91));
   select pg_temp.bill('d1', 500, -90), pg_temp.bill('d1', 40, -61);
   insert into kept values ('late', pg_temp.bill('d1', 400, -60));
   select pg_temp.bill('d1', 200, -31);
   select pg_temp.bill('d1', 150, -30), pg_temp.bill('d1', 50, -1);
   select pg_temp.bill('d1', 90, 0), pg_temp.bill('d1', 7, 20), pg_temp.bill('d1', 3, null);
   select is(pg_temp.line('Late'), '100 200 600 540 1000 0 2440', 'every edge falls in its own age, and due today is not late');
   select is((select oldest_due_date from public.customer_debt_age where full_name = 'Late'),
     (now() at time zone 'Africa/Cairo')::date - 91, 'the oldest late invoice gives its due day');

   -- ONLY WHAT IS STILL UNPAID.
   select lives_ok($$select public.record_payment((select v from kept where k = 'old'), 300, 'cash')$$, 'part of the oldest invoice is paid');
   select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'only its unpaid part is still counted');
   insert into kept values ('draft', pg_temp.bill('d1', 999, -10, p_issue => false)), ('void', pg_temp.bill('d1', 888, -10));
   select lives_ok($$select public.void_invoice((select v from kept where k = 'void'), 'typed twice')$$, 'an invoice is voided');
   select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'a draft and a voided invoice are no debt');
   select isnt(pg_temp.bill('d1', 75, -5, 'USD'), null, 'one invoice in dollars');
   select is(pg_temp.line('Late', 'USD') || ' | ' || pg_temp.line('Late'), '0 75 0 0 0 0 75 | 100 200 600 540 700 0 2140', 'each currency has its own line');

   -- A STATUS OF ITS OWN, AND THE ARCHIVE. No door writes either on these invoices, so the platform does.
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.invoices set status_code = 'overdue' where id = (select v from kept where k = 'late');
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'an invoice called overdue is still a late invoice');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.invoices set is_archived = true where id = (select v from kept where k = 'late');
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.line('Late'), '100 200 200 540 700 0 1740', 'an archived invoice is no debt');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.invoices set is_archived = false where id = (select v from kept where k = 'late');
   set local role authenticated;
   select pg_temp.sign_in('a1');

   -- PAID IN FULL, AND PAID THEN REFUNDED.
   insert into kept values ('paid', pg_temp.bill('d2', 60, -40)), ('back', pg_temp.bill('d3', 80, -40));
   select public.record_payment((select v from kept where k = 'paid'), 60, 'cash');
   select is(pg_temp.line('Paid'), null, 'a customer who paid everything is not on the list');
   select public.record_payment((select v from kept where k = 'back'), 80, 'cash');
   insert into kept values ('refund', public.record_refund(pg_temp.id('d3'), 30, 'EGP', 'price_difference'));
   select is(pg_temp.line('Back'), null, 'a refund that is only asked for changes no balance');
   select public.advance_refund((select v from kept where k = 'refund'), 'approved');
   select public.advance_refund((select v from kept where k = 'refund'), 'completed');
   select is(pg_temp.line('Back'), '0 0 0 0 0 30 30', 'money given back is shown apart, never as a late invoice');

   -- THE COLUMNS ALWAYS ADD UP TO THE BALANCE THE STATEMENT SHOWS.
   select is((select count(*) from public.customer_debt_age a join public.customer_outstanding o using (customer_id, currency_code)
     where a.not_late + a.late_1_30 + a.late_31_60 + a.late_61_90 + a.late_over_90 + a.other_amount = o.outstanding_balance), 3::bigint, 'every line adds up to the balance');

   -- WHO READS IT.
   select pg_temp.sign_in('a5');
   select is(pg_temp.line('Late'), '100 200 600 540 700 0 2140', 'the finance manager reads the same');
   select pg_temp.sign_in('a2');
   select is((select count(*) from public.customer_debt_age), 0::bigint, 'an employee without the money permission reads no debt');
   select pg_temp.sign_in('a4');
   select is((select count(*) from public.customer_debt_age), 0::bigint, 'another company reads none of it');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 1b395968f038250076c18df6e2f6b345d8ae8a6d.

10. Check whether `supabase/tests/246_office_expenses_test.sql` contains `-- Office expenses: money the company pays that belongs to no customer, supplier or booking (20261228120000).`; if so record Already Applied when its Git blob is ca58f833e8e316c4aecc1b1beebb398a06e7c49d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 246: office expenses), and change nothing else:

   ```text
   -- Office expenses: money the company pays that belongs to no customer, supplier or booking (20261228120000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
   -- permission. A rival company has one owner, `riv`, with one account and one branch of its own. The company keeps EGP cash that
   -- starts with 1000 and an empty SAR cash box. 1 EGP = 0.0685 SAR.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(60);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24600000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q246.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q246 Travel','q246-travel','active','EGP'), (pg_temp.id('2'),'Q246 Rival','q246-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q246-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q246-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q246.test', true, pg_temp.id('a' || n)
   from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
          case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
   from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
   insert into public.suppliers (id, tenant_id, name, supplier_type_code) values (pg_temp.id('e1'),pg_temp.id('1'),'Hotel in Makkah','general_supplier');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
     (pg_temp.id('f9'),pg_temp.id('2'),'cash','Rival cash','EGP');
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values
     (pg_temp.id('99'),pg_temp.id('2'),'SAR','EGP',13,now() - interval '1 day');

   -- What happened when this ran: 'done', or the error code.
   create function pg_temp.try(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlstate; end $$;
   create function pg_temp.says(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlerrm; end $$;
   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   create function pg_temp.account(p_id text, p_type text, p_name text, p_currency text, p_opening text default '0', p_tenant text default '1')
   returns text language sql as $$
     select pg_temp.try(format('insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
       values (%L,%L,%L,%L,%L,%s)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_type, p_name, p_currency, p_opening)) $$;
   create function pg_temp.rate(p_id text, p_from text, p_to text, p_rate text, p_source text, p_starts text default '-1 hour') returns text language sql as $$
     select pg_temp.try(format('insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at, source_note)
       values (%L,%L,%L,%L,%s,now() + interval %L,%L)', pg_temp.id(p_id), pg_temp.id('1'), p_from, p_to, p_rate, p_starts, p_source)) $$;
   create function pg_temp.balance(p_name text) returns text language sql as $$
     select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || coalesce(trim_scale(balance)::text, '-')
     from public.financial_account_balances() where name is not distinct from p_name $$;
   -- An expense typed by whoever is signed in: 'done', or the error text.
   create function pg_temp.spend(p_id text, p_category text, p_amount text, p_currency text default 'EGP', p_account text default null,
     p_rate text default null, p_branch text default 'b1', p_at timestamptz default now(), p_to text default null, p_tenant text default '1')
   returns text language sql as $$
     select pg_temp.says(format('insert into public.expenses (id, tenant_id, branch_id, expense_category_code, amount, currency_code, financial_account_id,
       exchange_rate_id, paid_at, paid_to) values (%L,%L,%L,%L,%L,%L,%L,%L,%L,%L)', pg_temp.id(p_id), pg_temp.id(p_tenant), pg_temp.id(p_branch),
       p_category, p_amount, p_currency, pg_temp.id(p_account), pg_temp.id(p_rate), p_at, p_to)) $$;
   -- The day's cash: branch, received, paid to suppliers, expenses, net.
   create function pg_temp.day(p_currency text) returns text language sql as $$
     select string_agg(coalesce(branch_name, '-') || ' ' || trim_scale(customer_received) || ' ' || trim_scale(supplier_paid) || ' ' ||
       trim_scale(expenses_paid) || ' ' || trim_scale(net) || ' ' || entry_count, ' | ' order by branch_name nulls last)
     from public.daily_cash_summary() where currency_code = p_currency $$;

   -- SHAPE AND DOORS.
   select ok((select relrowsecurity from pg_class where oid = 'public.expenses'::regclass), 'the table is behind row security');
   select is((select string_agg(distinct privilege_type, ',' order by privilege_type) from information_schema.role_table_grants
     where table_schema = 'public' and table_name = 'expenses' and grantee = 'authenticated'), 'INSERT,SELECT', 'a signed-in person reads and adds, and deletes nothing');
   select is((select string_agg(column_name, ',' order by column_name) from information_schema.role_column_grants
     where table_schema = 'public' and table_name = 'expenses' and grantee = 'authenticated' and privilege_type = 'UPDATE'),
     'cancel_reason,exchange_rate_id,financial_account_id', 'only the account, its rate and a cancel reason may change');
   select ok(not has_table_privilege('anon', 'public.expenses', 'SELECT') and not has_table_privilege('anon', 'public.expenses', 'INSERT')
     and not has_function_privilege('anon', 'public.daily_cash_summary(date)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
   select is((select string_agg(code, ',' order by code) from public.catalog_values where catalog_type_code = 'expense_category' and tenant_id is null),
     'advertising,bank_fees,commission,office,other,transportation,utilities', 'salaries and supplier cost are not offered');

   -- EVERY TABLE THAT HOLDS A RATE OR AN ACCOUNT is known to the rule that freezes it: a new one fails here until it is added.
   create function pg_temp.unknown_to(p_rule text, p_table text) returns text language sql as $$
     select string_agg(distinct t.relname, ', ') from pg_constraint c join pg_class t on t.oid = c.conrelid
     where c.contype = 'f' and c.confrelid = p_table::regclass
       and (select f.prosrc from pg_proc f where f.oid = p_rule::regproc) !~ ('public\.' || t.relname || '\M') $$;
   select is(pg_temp.unknown_to('app.guard_exchange_rate_write', 'public.exchange_rates'), null, 'the rule for a used rate looks at every table that names one');
   select is(pg_temp.unknown_to('app.forbid_used_account_redenomination', 'public.financial_accounts'), null, 'the rule for a used account looks at every table that names one');

   -- RECORDING.
   set local role authenticated;
   select pg_temp.sign_in('a5');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance) values
     (pg_temp.id('f1'),pg_temp.id('1'),'cash','Office cash','EGP',1000), (pg_temp.id('f3'),pg_temp.id('1'),'cash','Riyal box','SAR',0);
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at, source_note) values
     (pg_temp.id('92'),pg_temp.id('1'),'EGP','SAR',0.0685,now() - interval '1 hour','Bank sheet');
   select public.record_supplier_payment(pg_temp.id('e1'), 100, 'EGP', 'cash');
   select is(pg_temp.day('EGP'), 'Cairo 0 100 0 -100 1', 'before any expense the day reads as it always did');
   select is(pg_temp.spend('71', 'office', '250.50', p_account => 'f1', p_to => 'Paper shop'), 'done', 'an expense is paid from the cash box');
   select is(pg_temp.balance('Office cash'), '0 250.5 749.5', 'and the box holds that much less');
   select is((select kind || ' ' || party_name || ' ' || trim_scale(account_amount) || ' ' || trim_scale(balance)
     from app.financial_account_movements(pg_temp.id('f1')) where line_no = 1), 'office_expense Paper shop -250.5 749.5', 'the account names who was paid');
   select matches(pg_temp.says(format('update public.financial_accounts set currency_code = ''USD'' where id = %L', pg_temp.id('f1'))),
     'is fixed once money has moved', 'an expense alone already fixes the currency of its account');
   select matches(pg_temp.spend('72', 'office', '10', p_account => 'f3'), 'cross-currency posting refused', 'pounds do not leave the riyal box without a rate');
   select is(pg_temp.spend('72', 'utilities', '100', p_account => 'f3', p_rate => '92'), 'done', 'with a recorded rate they do');
   select is((select trim_scale(account_amount) || ' ' || account_currency_code from public.expenses where id = pg_temp.id('72')), '6.85 SAR', 'and the row keeps what left the box');
   select matches(pg_temp.says(format('update public.exchange_rates set rate = 0.5 where id = %L', pg_temp.id('92'))),
     'is cited by recorded money', 'the rate it was paid at is not rewritten afterwards');
   select is((select trim_scale(rate) from public.exchange_rates where id = pg_temp.id('92')), 0.0685, 'and still says what it said');
   select is(pg_temp.spend('73', 'bank_fees', '40', p_branch => null), 'done', 'an expense of the whole company needs no branch and no account');
   select is(pg_temp.spend('74', 'transportation', '30', 'SAR'), 'done', 'an expense may be in another currency');
   select is(pg_temp.day('EGP'), 'Cairo 0 100 350.5 -450.5 3 | - 0 0 40 -40 1', 'the day takes them off, each under its own branch');
   select is(pg_temp.day('SAR'), 'Cairo 0 0 30 -30 1', 'and never mixes currencies');
   select is((select created_by from public.expenses where id = pg_temp.id('71')), pg_temp.id('15'), 'the row names who typed it');

   -- WHAT IS REFUSED.
   select matches(pg_temp.spend('75', 'salaries', '10'), 'not an active value', 'a salary is not an office expense');
   select matches(pg_temp.spend('75', 'supplier_cost', '10'), 'not an active value', 'nor is a supplier''s cost');
   select matches(pg_temp.spend('75', 'office', '0'), 'expenses_amount_positive_check', 'nothing is not an expense');
   select matches(pg_temp.spend('75', 'office', '-5'), 'violates check', 'nor is less than nothing');
   select matches(pg_temp.spend('75', 'office', 'NaN'), 'expenses_amount_positive_check', 'nor is no number at all');
   select matches(pg_temp.spend('75', 'office', '10', p_at => now() + interval '2 days'), 'after today', 'an expense is not dated ahead');
   select matches(pg_temp.spend('75', 'office', '10', p_branch => 'b2'), 'expenses_branch_id_fkey', 'another company''s branch is refused');
   select matches(pg_temp.spend('75', 'office', '10', p_account => 'f9'), 'expenses_account_amount_needs_currency_check', 'and so is its account');
   select matches(pg_temp.spend('75', 'office', '10', p_branch => null, p_tenant => '2'), '^this money is not in your tenant$', 'and so is writing into that company');
   select matches(pg_temp.says(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, cancel_reason, cancelled_at)
     values (%L, ''office'', 1, ''EGP'', ''x'', now())', pg_temp.id('1'))), 'starts uncancelled', 'an expense is not born cancelled');
   insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, created_by, paid_at)
   values (pg_temp.id('76'), pg_temp.id('1'), 'other', 5, 'EGP', pg_temp.id('11'), now() - interval '40 days');
   select is((select created_by from public.expenses where id = pg_temp.id('76')), pg_temp.id('15'), 'nobody writes one in another person''s name');
   select is(pg_temp.try(format('update public.expenses set amount = 1 where id = %L', pg_temp.id('71'))), '42501', 'an amount is never rewritten');
   select is(pg_temp.try(format('delete from public.expenses where id = %L', pg_temp.id('71'))), '42501', 'and no expense is deleted');

   -- A SWITCHED-OFF BOX, AND A COMPANY WHOSE SUBSCRIPTION ENDED.
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, is_active) values
     (pg_temp.id('f4'),pg_temp.id('1'),'cash','Closed box','EGP',false);
   select matches(pg_temp.spend('75', 'office', '10', p_account => 'f4'), 'switched off', 'no expense leaves a box that is switched off');
   reset role;
   update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = pg_temp.id('1');
   set local role authenticated;
   select matches(pg_temp.spend('75', 'office', '10'), 'does not permit writes', 'a company whose subscription is suspended records none');
   reset role;
   update public.subscriptions set subscription_status_code = 'active' where tenant_id = pg_temp.id('1');
   set local role authenticated;

   -- CANCELLING AND MOVING.
   select is(pg_temp.try(format('update public.expenses set cancel_reason = ''  '' where id = %L', pg_temp.id('71'))), '23514', 'a cancel says why');
   select is(pg_temp.try(format('update public.expenses set financial_account_id = %L where id = %L', pg_temp.id('f1'), pg_temp.id('73'))), 'done', 'an expense with no account is given one later');
   select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Typed twice'' where id = %L', pg_temp.id('71'))), 'done', 'an expense is cancelled');
   select is(pg_temp.balance('Office cash'), '0 40 960', 'the box has that money back and the moved expense out');
   select is(pg_temp.day('EGP'), 'Cairo 0 100 100 -200 2 | - 0 0 40 -40 1', 'and the day no longer counts it');
   select is((select cancel_reason || ' ' || (cancelled_by = pg_temp.id('15'))::text || ' ' || trim_scale(amount) from public.expenses where id = pg_temp.id('71')),
     'Typed twice true 250.5', 'the row stays, with who cancelled it and why');
   select matches(pg_temp.says(format('update public.expenses set cancel_reason = ''Again'' where id = %L', pg_temp.id('71'))), 'never changes again', 'a cancelled expense never changes again');

   -- THE STEP OF THE CURRENCY: no amount that the paper shows as nothing, or as another one.
   select is((select array_agg(pg_temp.spend('7c', 'office', a, c) ~ 'more decimals than its currency' order by a, c) from (values ('0.001', 'EGP'), ('10.005', 'SAR'), ('7.5', 'JPY'), ('1.2345', 'KWD')) v(a, c)),
     array_fill(true, array[4]), 'an amount finer than its currency is refused');
   select is((select count(*)::int from public.expenses where id = pg_temp.id('7c')), 0, 'and nothing of it is kept');
   select is(pg_temp.spend('7c', 'office', '1.234', 'KWD'), 'done', 'a currency with three decimals takes three');

   -- WHO.
   select pg_temp.sign_in('a2');
   select is(pg_temp.try(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code) values (%L, ''office'', 1, ''EGP'')', pg_temp.id('1'))), '42501', 'an employee records none');
   select is((select string_agg(distinct regexp_replace(pg_temp.spend('75', 'office', '10', p_account => a), '^permission denied.*', 'denied'), ' | ') from unnest(array['f1', 'f3', 'f4', 'f8']) a), 'denied',
     'and learns nothing about an account: in pounds, in riyals, switched off or not there');
   select pg_temp.try(format('update public.expenses set cancel_reason = ''Mine'' where id = %L', pg_temp.id('72')));
   select is((select count(*)::int from public.expenses), 0, 'an employee sees none');
   select is(pg_temp.try('select * from public.daily_cash_summary()'), '42501', 'nor the cash of the day');
   select pg_temp.sign_in('a4');
   select is((select count(*)::int from public.expenses), 0, 'nor does the rival owner');
   select is(pg_temp.spend('7b', 'office', '8', p_branch => 'b2', p_tenant => '2'), 'done', 'who records one in their own company');
   select is(pg_temp.day('EGP'), 'Rival 0 0 8 -8 1', 'and finds it alone in their own day');
   select pg_temp.sign_in('a5');
   select is(pg_temp.day('EGP'), 'Cairo 0 100 100 -200 2 | - 0 0 40 -40 1', 'the first company''s day is what it was');
   select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id('a5'), 'aal', 'aal1')::text, true);
   select is((select count(*)::int from public.expenses), 0, 'nor does the finance manager before the second step of signing in');
   select pg_temp.sign_in('a5');
   select is((select count(*)::int from app.financial_account_movements() where source_id = pg_temp.id('7b')), 0, 'and its lists do not hold it');
   reset role;
   select is((select cancelled_at from public.expenses where id = pg_temp.id('72')), null, 'the employee''s try at cancelling changed nothing');
   select is((select string_agg(event_type_code || ' ' || n, ', ' order by event_type_code) from (select event_type_code, count(*) n from public.events
     where tenant_id = pg_temp.id('1') and entity_type = 'expense' group by 1) e), 'expense_cancelled 1, expense_recorded 6, money_account_changed 1',
     'each expense, the cancel and the move left one trace');

   -- The row rule holds the company by itself too, without the guard that answers first above.
   alter table public.expenses disable trigger expenses_guard_money_account_posting;
   set local role authenticated;
   select pg_temp.sign_in('a5');
   select matches(pg_temp.spend('75', 'office', '10', p_branch => null, p_tenant => '2'), 'row-level security', 'the row rule alone keeps another company closed');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is ca58f833e8e316c4aecc1b1beebb398a06e7c49d.

11. Check whether `supabase/tests/247_statement_marks_test.sql` contains `-- Matching: which money was already seen on the statement of its account (20261228130000).`; if so record Already Applied when its Git blob is b02190b5302fc4f91f0ba7b98de6e7f011fd92d8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 247: statement marks), and change nothing else:

   ```text
   -- Matching: which money was already seen on the statement of its account (20261228130000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
   -- permission. A rival company has one owner, `riv`, with one account and one branch of its own. Two people marking the same
   -- line at the same moment is proven outside this file (one transaction cannot race itself): see the contract's evidence.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(93);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24700000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q247.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q247 Travel','q247-travel','active','EGP'), (pg_temp.id('2'),'Q247 Rival','q247-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q247-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q247-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q247.test', true, pg_temp.id('a' || n)
   from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
          case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
   from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
   insert into public.suppliers (id, tenant_id, name, supplier_type_code) values (pg_temp.id('e1'),pg_temp.id('1'),'Hotel in Makkah','general_supplier');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
     (pg_temp.id('f9'),pg_temp.id('2'),'cash','Rival cash','EGP');
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values
     (pg_temp.id('99'),pg_temp.id('2'),'SAR','EGP',13,now() - interval '1 day');

   -- What happened when this ran: 'done', or the error code.
   create function pg_temp.try(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlstate; end $$;
   create function pg_temp.says(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlerrm; end $$;
   create function pg_temp.sign_in(p text, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', p_aal)::text, true) $$;
   create temp table kept (k text primary key, v uuid);
   grant all on kept to authenticated;
   -- One account's line: in, out, balance, what the statement should say, lines not seen yet.
   create function pg_temp.box(p_name text) returns text language sql as $$
     select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || trim_scale(balance) || ' / ' || trim_scale(statement_balance) || ' ' || unseen
     from public.financial_account_balances() where name = p_name $$;
   -- A line as a page would have read it just now, past the row rules; the second argument is what that page had wrong.
   create function pg_temp.line(p_line text, p_wrong jsonb default '{}') returns jsonb language sql security definer as $$
     select jsonb_build_object('id', x.id, 'version', app.money_line_version(x.kind, coalesce((p_wrong ->> 'amount')::numeric, x.amount),
       coalesce(((p_wrong ->> 'date') || ' 12:00+02')::timestamptz, x.at), case when p_wrong ? 'seen' then (p_wrong ->> 'seen')::date else x.statement_date end))
     from (select payment_direction_code as kind, id, case payment_direction_code when 'customer_payment' then 1 else -1 end * account_amount as amount, paid_at as at, statement_date from public.payments
       union all select payment_direction_code, id, case payment_direction_code when 'supplier_refund' then 1 else -1 end * account_amount, coalesce(completed_at, requested_at), statement_date from public.refunds
       union all select 'office_expense', id, -account_amount, paid_at, statement_date from public.expenses) x
     where x.id = coalesce((select v from kept where k = p_line), pg_temp.id(p_line)) $$;
   create function pg_temp.send(p_account text, p_lines jsonb, p_date date default current_date) returns text language sql as $$
     select pg_temp.says(format('select public.mark_statement_lines(%L, %L, %L)', pg_temp.id(p_account), p_lines, p_date)) $$;
   create function pg_temp.mark(p_account text, p_lines text[], p_date date default current_date) returns text language sql as $$
     select pg_temp.send(p_account, (select jsonb_agg(pg_temp.line(l)) from unnest(p_lines) l), p_date) $$;
   create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Africa/Cairo')::date $$;
   create function pg_temp.seen(p_line text) returns date language sql security definer as $$
     select statement_date from (select id, statement_date from public.payments union all select id, statement_date from public.refunds
       union all select id, statement_date from public.expenses) x where id = coalesce((select v from kept where k = p_line), pg_temp.id(p_line)) $$;

   -- DOORS.
   select ok(not has_function_privilege('anon', 'public.mark_statement_lines(uuid, jsonb, date)', 'EXECUTE')
     and not has_function_privilege('anon', 'public.financial_account_balances()', 'EXECUTE')
     and not has_function_privilege('anon', 'public.financial_account_movements(uuid, date, date, boolean)', 'EXECUTE'), 'a signed-out visitor reaches none of it');
   select ok(not has_column_privilege('authenticated', 'public.' || t, 'statement_date', 'UPDATE'), t || ' are marked through the function only') from unnest(array['payments', 'refunds', 'expenses']) t;
   -- Everything else that was open to a direct write stays open: only the mark is new, and only the mark is closed.
   select is((select string_agg(c.relname || '.' || a.attname, ', ' order by 1) from pg_attribute a join pg_class c on c.oid = a.attrelid
     where a.attrelid in ('public.payments'::regclass, 'public.refunds'::regclass) and a.attnum > 0 and not a.attisdropped and not has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')),
     'payments.statement_date, refunds.statement_date', 'and no other column of a payment or a refund closed with it');

   -- THE MONEY. Cash box: 1000 at the start, 100 and 200 to a hotel, 50 for paper, 30 given back to a buyer.
   set local role authenticated;
   select pg_temp.sign_in('a5');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance) values
     (pg_temp.id('f1'),pg_temp.id('1'),'cash','Office cash','EGP',1000), (pg_temp.id('f2'),pg_temp.id('1'),'cash','Second box','EGP',0);
   insert into kept values ('p1', public.record_supplier_payment(pg_temp.id('e1'), 100, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f1')));
   insert into kept values ('p2', public.record_supplier_payment(pg_temp.id('e1'), 200, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f1')));
   insert into kept values ('p3', public.record_supplier_payment(pg_temp.id('e1'), 7, 'EGP', 'cash'));
   insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, paid_to) values
     (pg_temp.id('71'),pg_temp.id('1'),'office',50,'EGP',pg_temp.id('f1'),'Paper shop'), (pg_temp.id('72'),pg_temp.id('1'),'office',9,'EGP',pg_temp.id('f1'),'Wrong one');
   update public.expenses set cancel_reason = 'Typed twice' where id = pg_temp.id('72');
   insert into kept values ('r1', public.record_refund(pg_temp.id('d1'), 30, 'EGP', 'other')), ('r2', public.record_refund(pg_temp.id('d1'), 5, 'EGP', 'other'));
   select public.advance_refund(v, 'approved') from kept where k = 'r1';
   select public.advance_refund((select v from kept where k = 'r1'), 'completed', null, pg_temp.id('f1'));
   select is(pg_temp.box('Office cash'), '0 380 620 / 1000 4', 'before any mark: 620 in the box, the statement still says 1000, four lines not seen');
   create temp table was as select * from public.daily_cash_summary();

   -- MARKING.
   select is(pg_temp.mark('f1', '{p1,71,r1}', pg_temp.today() - 1), 'done', 'a payment, an expense and a refund are marked in one step');
   select is(pg_temp.box('Office cash'), '0 380 620 / 820 1', 'the balance is the same; the statement should say 820; one line is left');
   select is((select string_agg(coalesce(party_name, '-') || ' ' || trim_scale(account_amount) || ' ' || coalesce(balance::text, '-'), '; ')
     from app.financial_account_movements(pg_temp.id('f1'), null, null, true)), 'Hotel in Makkah -200 -', 'the list of lines not seen holds that one, with no balance and no opening line');
   select is((select count(statement_date)::int || ' of ' || count(*) from app.financial_account_movements(pg_temp.id('f1'))), '3 of 5', 'the month still shows every line, three with their date');
   select is((select count(*)::int from (select * from was except select * from public.daily_cash_summary()) d), 0, 'the day''s cash did not move');

   -- ALL OR NONE.
   select matches(pg_temp.mark('f1', '{p2,p1}'), 'changed since you opened', 'a line someone else already marked stops the whole step');
   select is(pg_temp.seen('p2'), null, 'and the other line of that step stays unmarked');
   select matches(pg_temp.mark('f1', '{p3}'), 'changed since you opened', 'money of no account is not a line of this one');
   select matches(pg_temp.mark('f2', '{p2}'), 'changed since you opened', 'nor is money of the other box');
   select is(array[pg_temp.mark('f2', '{r1}', null) ~ 'changed since', pg_temp.mark('f2', '{71}', null) ~ 'changed since'], array[true, true], 'and a refund or an expense keeps its mark when the other box asks');
   select is(array[pg_temp.mark('f1', '{r1}') ~ 'changed since', pg_temp.mark('f1', '{71}') ~ 'changed since'], array[true, true], 'nor is either marked a second time');
   select matches(pg_temp.mark('f1', '{72}'), 'never changes again', 'a cancelled expense is on no statement');
   select matches(pg_temp.mark('f1', '{p2}', pg_temp.today() + 1), 'after today', 'a statement is not dated ahead');
   select is(array[pg_temp.send('f1', '[]'), pg_temp.send('f1', null), pg_temp.send('f1', '{}')], array_fill('choose at least one line'::text, array[3]), 'an empty choice is refused');
   -- What the page showed is no longer so: the line is not marked behind the person's back.
   select is((select array_agg(pg_temp.send('f1', jsonb_build_array(pg_temp.line(l, w::jsonb)), d) ~ 'changed since you opened') from (values
       ('p2', '{"amount": -201}', current_date), ('p2', '{"amount": 200}', current_date), ('p2', '{"date": "2020-01-01"}', current_date), ('p1', '{"seen": null}', current_date),
       ('r1', '{"amount": -31}', null), ('r1', '{"date": "2020-01-01"}', null), ('r1', '{"seen": "2020-01-01"}', null),
       ('71', '{"amount": -51}', null), ('71', '{"date": "2020-01-01"}', null), ('71', '{"seen": "2020-01-01"}', null), ('p1', '{"seen": "2020-01-01"}', null)) v(l, w, d)),
     array_fill(true, array[11]), 'a line whose signed amount, direction, day or mark is not what the page showed is refused, whichever kind it is');
   select matches(pg_temp.send('f1', jsonb_build_array(pg_temp.line('p2'), pg_temp.line('p2'))), 'changed since you opened', 'nor is one line sent twice counted as two');
   select is((select array_agg(pg_temp.send('f1', jsonb_build_array(jsonb_build_object('id', (select v from kept where k = 'p2')) || w)) ~ 'changed since you opened') from (values
       ('{}'::jsonb), ('{"version": null}'), ('{"version": ""}'), ('{"version": "00000000000000000000000000000000"}'), ('{"amount": -200, "seen": null}')) v(w)),
     array_fill(true, array[5]), 'a line sent without its version, or with one that was never its own, is refused');
   select is(array[pg_temp.seen('p2'), pg_temp.seen('p1'), pg_temp.seen('r1'), pg_temp.seen('71')], array[null, pg_temp.today() - 1, pg_temp.today() - 1, pg_temp.today() - 1], 'and none of that moved a mark');
   select matches(pg_temp.mark('f9', '{p2}'), 'not in your tenant', 'another company''s account is refused');
   select matches(pg_temp.mark('f1', '{p2}', null), 'changed since you opened', 'a mark that is not there cannot be taken off');

   -- FROZEN WHILE MARKED.
   select matches(pg_temp.says(format('update public.payments set amount = 1 where id = %L', (select v from kept where k = 'p1'))), 'take the mark off first', 'a marked payment keeps its amount');
   select matches(pg_temp.says(format('update public.payments set financial_account_id = %L where id = %L', pg_temp.id('f2'), (select v from kept where k = 'p1'))), 'take the mark off first', 'and its account');
   select matches(pg_temp.says(format('update public.payments set paid_at = paid_at - interval ''9 days'' where id = %L', (select v from kept where k = 'p1'))), 'take the mark off first', 'and its day');
   select matches(pg_temp.says(format('update public.refunds set financial_account_id = %L where id = %L', pg_temp.id('f2'), (select v from kept where k = 'r1'))), 'take the mark off first', 'so does a refund');
   select matches(pg_temp.says(format('update public.expenses set cancel_reason = ''Wrong'' where id = %L', pg_temp.id('71'))), 'take the mark off first', 'a marked expense is not cancelled');
   select is(pg_temp.says(format('update public.payments set reference_number = ''INV-9'' where id = %L', (select v from kept where k = 'p1'))), 'done', 'a note on it may still change');
   select is(pg_temp.mark('f1', '{71}', null), 'done', 'the mark is taken off');
   select is(pg_temp.says(format('update public.expenses set cancel_reason = ''Wrong'' where id = %L', pg_temp.id('71'))), 'done', 'then the expense is cancelled');
   select is(pg_temp.box('Office cash'), '0 330 670 / 870 1', 'and both balances give its money back');
   select pg_temp.says(format('update public.financial_accounts set is_active = false where id = %L', pg_temp.id('f1')));
   select is(pg_temp.mark('f1', '{p2}'), 'done', 'a switched-off box can still be compared with its last statement');
   select is(pg_temp.box('Office cash'), '0 330 670 / 670 0', 'and with every line seen both balances agree');
   select is(pg_temp.mark('f1', '{p2}', null), 'done', 'that mark is taken off again');
   select pg_temp.says(format('update public.financial_accounts set is_active = true where id = %L', pg_temp.id('f1')));

   insert into kept values ('p4', public.record_supplier_payment(pg_temp.id('e1'), 8, 'EGP', 'cash', p_paid_at => now() - interval '40 days', p_financial_account_id => pg_temp.id('f2')));
   select is((select string_agg(trim_scale(account_amount)::text, ' ') from app.financial_account_movements(pg_temp.id('f2'), null, null, true)), '-8', 'a line of an earlier month waits on the list until it is seen');

   -- PAST THE FUNCTION. Nobody signed in writes a mark directly, finance neither.
   select is(array[pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2'))),
       pg_temp.try(format('update public.refunds set statement_date = null where id = %L', (select v from kept where k = 'r1')))], array['42501', '42501'], 'the finance manager marks through the function only');
   -- The rule of the row still holds alone, for any writer that has the column.
   reset role;
   select matches(pg_temp.says(format('update public.payments set statement_date = %L where id = %L', pg_temp.today() + 3, (select v from kept where k = 'p2'))), 'after today', 'a direct update meets the same rule');
   select matches(pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p3'))), 'no account cannot be', 'and money with no account is refused there too');
   select matches(pg_temp.says(format('update public.refunds set statement_date = current_date where id = %L', (select v from kept where k = 'r2'))), 'no account cannot be', 'and a refund still waiting');
   select pg_temp.sign_in('a2');
   select is(pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2'))), '42501', 'and it asks for the key of payments itself');
   select pg_temp.sign_in('a5');
   set local role authenticated;
   select matches(pg_temp.says(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, financial_account_id, statement_date)
     values (%L, ''office'', 1, ''EGP'', %L, current_date)', pg_temp.id('1'), pg_temp.id('f1'))), 'starts without a statement mark', 'nothing is born marked');

   -- WHO. The employee really sees the money of its own booking, so only the rule stands between it and the mark.
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, booking_status_code, title, booking_reference)
   values (pg_temp.id('b7'), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), pg_temp.id('d1'), pg_temp.id('12'), 'confirmed', 'Own trip', 'Q247-1');
   insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, booking_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
   values (pg_temp.id('b8'), pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), pg_temp.id('b7'), 3, 'EGP', 'cash', pg_temp.id('f2'), now(), pg_temp.id('11'));
   insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, refund_reason_code, amount, currency_code, refund_status_code, completed_at, financial_account_id)
   values (pg_temp.id('b9'), pg_temp.id('1'), 'customer_refund', pg_temp.id('d1'), pg_temp.id('b7'), 'other', 2, 'EGP', 'completed', now(), pg_temp.id('f2'));
   -- What each change of a frozen part of this money answers whoever is signed in; nothing of it is kept.
   create function pg_temp.edits(p_table text, p_id text) returns text language plpgsql as $$
   declare c text; v text; a text := '';
   begin
     for c, v in select * from (values ('tenant_id', null), ('tenant_id', pg_temp.id('2')::text), ('financial_account_id', null), ('financial_account_id', pg_temp.id('f1')::text), ('exchange_rate_id', pg_temp.id('99')::text),
         ('account_currency_code', 'SAR'), ('account_amount', '1'), ('amount', '9'), ('currency_code', 'SAR'), ('payment_direction_code', 'customer_payment'),
         (case p_table when 'payments' then 'paid_at' else 'completed_at' end, '2020-01-01'), (case p_table when 'payments' then 'reference_number' else 'refund_status_code' end, 'requested')) x loop
       begin
         execute format('update public.%I set %I = %L where id = %L', p_table, c, v, pg_temp.id(p_id));
         raise exception 'passed' using errcode = 'P0099';
       exception when others then a := a || c || ': ' || sqlstate || ' ' || sqlerrm || E'\n';
       end;
     end loop;
     return a;
   end $$;
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is((select count(*)::int from public.payments where id = pg_temp.id('b8')) + (select count(*)::int from public.refunds where id = pg_temp.id('b9')), 2, 'an employee sees the money of their own booking');
   create temp table edits as select t, pg_temp.edits(t, i) as unmarked from (values ('payments', 'b8'), ('refunds', 'b9')) v(t, i);
   select matches((select unmarked from edits where t = 'payments'), '^tenant_id: 42501 permission denied.*reference_number: P0099 passed', 'who may write a note on it and nothing else');
   select is(pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))), '42501', 'and cannot mark it');
   create temp table refusal as select pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))) as unmarked;
   select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date)', pg_temp.id('f1'), jsonb_build_array(pg_temp.line('p1')))), '42501', 'nor learn from the refusal whether a line is marked');
   select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date)', pg_temp.id('f1'), jsonb_build_array(pg_temp.line('p2')))), '42501', 'an employee marks nothing');
   select pg_temp.try(format('update public.payments set statement_date = current_date where id = %L', (select v from kept where k = 'p2')));
   select pg_temp.try(format('update public.payments set statement_date = null where id = %L', (select v from kept where k = 'p1')));
   select pg_temp.sign_in('a4');
   select matches(pg_temp.mark('f1', '{p2}'), 'not in your tenant', 'the rival owner marks nothing here');
   select matches(pg_temp.mark('f9', '{p2}'), 'changed since you opened', 'not even through an account of their own');
   reset role;
   select is(array[pg_temp.seen('p2'), pg_temp.seen('p1')], array[null, pg_temp.today() - 1], 'neither try changed a mark');
   select is((select string_agg(entity_type || ' ' || n, ', ' order by entity_type) from (select entity_type, count(*) n from public.events
     where tenant_id = pg_temp.id('1') and event_type_code = 'statement_mark_changed' group by 1) e), 'expense 2, payment 3, refund 1', 'each mark set or taken off left one trace');
   select is((select payload -> 'previous' ->> 'statement_date' || ' ' || coalesce(payload -> 'current' ->> 'statement_date', '-') from public.events
     where entity_id = pg_temp.id('71') and event_type_code = 'statement_mark_changed' and payload -> 'current' ->> 'statement_date' is null), (pg_temp.today() - 1) || ' -', 'with the date before and after');

   -- WHO READS IT. The employee still opens the money of the own booking; the box it went through, its mark and their trace are finance's.
   select set_config('request.jwt.claims', '', true);
   update public.payments set statement_date = current_date where id = pg_temp.id('b8');
   update public.refunds set statement_date = current_date where id = pg_temp.id('b9');
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is(pg_temp.edits(t, i), (select unmarked from edits e where e.t = v.t), 'no change of ' || t || ' answers otherwise once they are marked') from (values ('payments', 'b8'), ('refunds', 'b9')) v(t, i);
   select is(pg_temp.says(format('update public.payments set statement_date = current_date where id = %L', pg_temp.id('b8'))), (select unmarked from refusal), 'the refusal is the same words before and after the mark');
   select is((select trim_scale(amount) || ' ' || currency_code from public.payments where id = pg_temp.id('b8')), '3 EGP', 'an employee reads the amount of that payment');
   select is((select string_agg(pg_temp.try(format('select %I from public.%I', c, t)), ' ') from unnest(array['financial_account_id', 'exchange_rate_id', 'account_currency_code',
       'account_amount', 'statement_date']) c, unnest(array['payments', 'refunds']) t where t = 'refunds' or c = 'statement_date'), repeat('42501 ', 5) || '42501', 'but not its mark, nor the account of a refund');
   select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))), 0, 'nor through the reader');
   select is((select count(*)::int from public.events where entity_id = pg_temp.id('b8') and event_type_code = 'statement_mark_changed'), 0, 'nor in the trace');
   select pg_temp.sign_in('a5');
   select is((select account_name || ' ' || trim_scale(account_amount) || ' ' || account_currency_code || ' ' || statement_date from public.money_posting('payment', pg_temp.id('b8'))),
     'Second box 3 EGP ' || current_date, 'the finance manager reads the account and the mark of a payment');
   select pg_temp.sign_in('a5', 'aal1');
   select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))), 0, 'and nothing before the second step of signing in');
   select pg_temp.sign_in('a5');
   select is((select account_name || ' ' || trim_scale(account_amount) from public.money_posting('refund', (select v from kept where k = 'r1'))), 'Office cash 30', 'and of a refund');
   select is((select count(*)::int from public.money_posting('refund', pg_temp.id('b8'))) + (select count(*)::int from public.money_posting('payment', (select v from kept where k = 'r1')))
     + (select count(*)::int from public.money_posting('expense', pg_temp.id('71'))), 0, 'each asked for by its own kind');
   select pg_temp.sign_in('a4');
   select is((select count(*)::int from public.money_posting('payment', pg_temp.id('b8'))) + (select count(*)::int from public.money_posting('refund', (select v from kept where k = 'r1'))), 0,
     'the rival owner reads neither');
   select pg_temp.sign_in('a1');
   select is((select count(*)::int from public.events where entity_id = pg_temp.id('b8') and event_type_code = 'statement_mark_changed'), 1, 'the CEO reads the trace of the mark');
   create function pg_temp.traces() returns text language sql as $$
     select count(*) filter (where entity_type = 'expense') || ' ' || count(*) filter (where entity_type = 'financial_account') || ' '
       || count(*) filter (where event_type_code = 'statement_mark_changed') || ' ' || (count(*) filter (where entity_type = 'refund' and event_type_code <> 'statement_mark_changed') > 0)
     from public.events $$;
   select matches(pg_temp.traces(), '^[1-9]\d* [1-9]\d* [1-9]\d* true$', 'and those of expenses and accounts');
   select pg_temp.sign_in('a5');
   select matches(pg_temp.traces(), '^[1-9]\d* [1-9]\d* [1-9]\d* true$', 'the finance manager reads them as well');
   select pg_temp.sign_in('a5', 'aal1');
   select matches(pg_temp.traces(), '^0 0 0 (true|false)$', 'and none of them before the second step of signing in');
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select pg_temp.id('1'), pg_temp.id(u), p.id, 'deny', 'Q247 fixture' from public.permissions p, (values ('11', 'VIEW_FINANCIAL_DOCUMENTS'), ('15', 'RECORD_REFUND')) d(u, k) where p.key = d.k;
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select matches(pg_temp.traces(), '^0 0 0 (true|false)$', 'without the key to financial documents none of them');
   select cmp_ok((select count(*)::int from public.events), '>', 0, 'while the rest of the log stays');

   -- A MARK IS NO CHANGE OF THE REFUND: whoever records payments ticks it, and changes nothing else of it.
   select pg_temp.sign_in('a5');
   select is(pg_temp.mark('f1', '{r1}', null), 'done', 'without the key to refunds its mark comes off');
   select is(pg_temp.mark('f1', '{r1}'), 'done', 'and goes on');
   select is(pg_temp.mark('f1', '{r1}', null), 'done', 'and off again');
   reset role;
   select is(pg_temp.try(format('update public.refunds set statement_date = current_date, requested_at = requested_at - interval ''1 day'' where id = %L', (select v from kept where k = 'r1'))), '42501', 'but nothing else moves with it');
   select is(pg_temp.try(format('update public.refunds set financial_account_id = null where id = %L', (select v from kept where k = 'r1'))), '42501', 'nor alone');

   -- THE LIST AND THE MARK SPEAK OF THE SAME LINE, to the last of four decimals, and one save takes no more than the list gives.
   set local role authenticated;
   insert into kept values ('p5', public.record_supplier_payment(pg_temp.id('e1'), 900719925474.0993, 'EGP', 'cash', p_financial_account_id => pg_temp.id('f2')));
   create function pg_temp.shown() returns jsonb language sql as $$
     select jsonb_agg(jsonb_build_object('id', l ->> 'source_id', 'version', l ->> 'line_version')) from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l $$;
   select is(pg_temp.send('f2', pg_temp.shown() || '[]'), 'done', 'every line of the list is marked by what the list gave with it');
   select is(array[pg_temp.seen('p4'), pg_temp.seen('p5')], array[current_date, current_date], 'the largest and the oldest too');
   reset role;
   insert into public.payments (tenant_id, payment_direction_code, supplier_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
   select pg_temp.id('1'), 'supplier_payment', pg_temp.id('e1'), 1, 'EGP', 'cash', pg_temp.id('f2'), now(), pg_temp.id('11') from generate_series(1, 501);
   set local role authenticated;
   select is((select count(*)::int from app.financial_account_movements(pg_temp.id('f2'), null, null, true)), 501, 'of 501 lines not seen yet');
   select is(jsonb_array_length(public.financial_account_movements(pg_temp.id('f2'), null, null, true)), 500, 'the list gives 500, the most one save marks');
   reset role;

   -- THE VERSION is the same in every session, and a line whose amount in the account nobody knows has none (older rows may be so).
   create temp table versions as select app.money_line_version('office_expense', -5.10, '2026-12-05 23:30+02', '2026-12-06') as iso;
   select set_config('DateStyle', 'SQL, DMY', true);
   select is(app.money_line_version('office_expense', -5.1, '2026-12-05 23:30+02'::timestamptz, make_date(2026, 12, 6)), (select iso from versions), 'another way of writing dates gives the same version');
   select set_config('DateStyle', 'ISO, MDY', true);
   set constraints all immediate;
   alter table public.payments disable trigger payments_guard_currency_conversion;
   update public.payments set account_amount = null, account_currency_code = null where id = (select v from kept where k = 'p3');
   update public.payments set financial_account_id = pg_temp.id('f2'), paid_at = '2020-01-01' where id = (select v from kept where k = 'p3');
   alter table public.payments enable trigger payments_guard_currency_conversion;
   set local role authenticated;
   select matches(pg_temp.mark('f2', '{p3}'), 'changed since you opened', 'a line with no amount in the account is not marked');
   select is((select count(l ->> 'line_version')::int from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l), 500, 'and, though the oldest, takes no place from one that can be');
   select pg_temp.send('f2', pg_temp.shown());
   select is((select string_agg(coalesce(l ->> 'line_version', 'none'), ' ' order by l ->> 'line_version' nulls first) ~ '^none \S+$' from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f2'), null, null, true)) l), true, 'once there is room it is shown beside the last one');
   reset role;

   -- ONE ID, SEVERAL KINDS. A payment, a refund and an expense hold one id, one amount and one day: each is still a line of its own.
   select set_config('request.jwt.claims', '', true);
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values (pg_temp.id('f3'), pg_temp.id('1'), 'cash', 'Third box', 'EGP');
   insert into public.payments (id, tenant_id, payment_direction_code, supplier_id, amount, currency_code, payment_method_code, financial_account_id, paid_at, created_by)
   select pg_temp.id(i), pg_temp.id('1'), d, pg_temp.id('e1'), a, 'EGP', 'cash', pg_temp.id('f3'), now(), pg_temp.id('11')
   from (values ('ab', 'supplier_payment', 100), ('ac', 'supplier_payment', 50), ('ad', 'customer_refund', 10), ('ae', 'supplier_payment', 20), ('af', 'supplier_payment', 60)) v(i, d, a);
   insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, refund_reason_code, amount, currency_code, refund_status_code, completed_at, financial_account_id)
   select pg_temp.id(i), pg_temp.id('1'), d, pg_temp.id('d1'), 'other', a, 'EGP', 'completed', now(), pg_temp.id('f3')
   from (values ('ab', 'customer_refund', 100), ('ad', 'customer_refund', 10), ('ae', 'supplier_payment', 20), ('af', 'customer_refund', 60)) v(i, d, a);
   insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, paid_to, paid_at)
   values (pg_temp.id('ab'), pg_temp.id('1'), 'office', 100, 'EGP', pg_temp.id('f3'), 'Paper shop', now());
   -- The lines of the third box as its page gives them: 'kind id', of those not seen yet.
   create function pg_temp.left_over() returns text language sql as $$
     select string_agg((l ->> 'kind') || ' ' || right(l ->> 'source_id', 2), ', ' order by l ->> 'kind', l ->> 'source_id') from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f3'), null, null, true)) l $$;
   create function pg_temp.pick(p_lines text[]) returns jsonb language sql as $$
     select jsonb_agg(jsonb_build_object('id', l ->> 'source_id', 'version', l ->> 'line_version')) from jsonb_array_elements(public.financial_account_movements(pg_temp.id('f3'), null, null, true)) l
     where (l ->> 'kind') || ' ' || right(l ->> 'source_id', 2) = any (p_lines) $$;
   set local role authenticated;
   select pg_temp.sign_in('a5');
   select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'the third box lists each of them');
   create temp table page as select pg_temp.pick('{supplier_payment af,supplier_payment ac}') as ticked;
   update public.payments set amount = 55 where id = pg_temp.id('ac');
   select matches(pg_temp.send('f3', (select ticked from page)), 'changed since you opened', 'a chosen line that changed stops the step, though a line of another kind has the id of the first');
   select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'and nothing is marked in its place');
   select is(pg_temp.send('f3', pg_temp.pick('{supplier_payment ab}')), 'done', 'the payment is marked');
   select is(pg_temp.left_over(), 'customer_refund ab, customer_refund ad, customer_refund af, office_expense ab, supplier_payment ac, supplier_payment ae, supplier_payment af', 'and neither the refund nor the expense with its id');
   select is(pg_temp.send('f3', pg_temp.pick('{office_expense ab,customer_refund ab,customer_refund ad,customer_refund af,supplier_payment ae,supplier_payment af}')), 'done', 'the others are marked together, past rows whose direction is of no such line');
   select is(pg_temp.left_over(), 'supplier_payment ac', 'and only the one not chosen is left');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is b02190b5302fc4f91f0ba7b98de6e7f011fd92d8.

12. Check whether `supabase/tests/248_commission_payouts_test.sql` contains `-- Commission payouts: an office expense that names the employee and the month it pays for (20261228140000).`; if so record Already Applied when its Git blob is 55ec420fa459dfb36132328100c488adbc9eb8e5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 248: commission payouts), and change nothing else:

   ```text
   -- Commission payouts: an office expense that names the employee and the month it pays for (20261228140000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company: `boss` is its CEO, `fin` its finance manager, `emp` an employee who sells and holds no money
   -- permission. A rival company has one owner, `riv`. The company keeps EGP cash that starts with 1000.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(33);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24800000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q248.test' from (values (1,'boss'),(2,'emp'),(4,'riv'),(5,'fin')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q248 Travel','q248-travel','active','EGP'), (pg_temp.id('2'),'Q248 Rival','q248-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q248-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q248-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), f, lower(f) || '@q248.test', true, pg_temp.id('a' || n)
   from (values (1,'1','Boss'),(2,'1','Emp'),(4,'2','Riv'),(5,'1','Fin')) v(n, t, f);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when pg_temp.id('1') then pg_temp.id('b1') else pg_temp.id('b2') end,
          case tenant_id when pg_temp.id('1') then pg_temp.id('c1') else pg_temp.id('c2') end, true
   from public.users where tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in (pg_temp.id('1'), pg_temp.id('2'));
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
   insert into public.suppliers (id, tenant_id, name, supplier_type_code) values (pg_temp.id('e1'),pg_temp.id('1'),'Hotel in Makkah','general_supplier');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
     (pg_temp.id('f9'),pg_temp.id('2'),'cash','Rival cash','EGP');
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values
     (pg_temp.id('99'),pg_temp.id('2'),'SAR','EGP',13,now() - interval '1 day');

   -- What happened when this ran: 'done', or the error code.
   create function pg_temp.try(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlstate; end $$;
   create function pg_temp.says(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlerrm; end $$;
   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   create function pg_temp.account(p_id text, p_type text, p_name text, p_currency text, p_opening text default '0', p_tenant text default '1')
   returns text language sql as $$
     select pg_temp.try(format('insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code, opening_balance)
       values (%L,%L,%L,%L,%L,%s)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_type, p_name, p_currency, p_opening)) $$;
   create function pg_temp.balance(p_name text) returns text language sql as $$
     select trim_scale(money_in) || ' ' || trim_scale(money_out) || ' ' || coalesce(trim_scale(balance)::text, '-')
     from public.financial_account_balances() where name is not distinct from p_name $$;
   -- An expense typed by whoever is signed in: 'done', or the error text.
   create function pg_temp.spend(p_id text, p_category text, p_amount text, p_currency text default 'EGP', p_account text default null,
     p_rate text default null, p_branch text default 'b1', p_at timestamptz default now(), p_to text default null, p_tenant text default '1')
   returns text language sql as $$
     select pg_temp.says(format('insert into public.expenses (id, tenant_id, branch_id, expense_category_code, amount, currency_code, financial_account_id,
       exchange_rate_id, paid_at, paid_to) values (%L,%L,%L,%L,%L,%L,%L,%L,%L,%L)', pg_temp.id(p_id), pg_temp.id(p_tenant), pg_temp.id(p_branch),
       p_category, p_amount, p_currency, pg_temp.id(p_account), pg_temp.id(p_rate), p_at, p_to)) $$;
   -- The day's cash: branch, received, paid to suppliers, expenses, net.
   create function pg_temp.day(p_currency text) returns text language sql as $$
     select string_agg(coalesce(branch_name, '-') || ' ' || trim_scale(customer_received) || ' ' || trim_scale(supplier_paid) || ' ' ||
       trim_scale(expenses_paid) || ' ' || trim_scale(net) || ' ' || entry_count, ' | ' order by branch_name nulls last)
     from public.daily_cash_summary() where currency_code = p_currency $$;

   -- A commission typed by whoever is signed in: 'done', or the error code. Months are counted back from this one.
   create function pg_temp.month(p_back integer) returns date language sql stable as $$
     select (date_trunc('month', now() at time zone 'Africa/Cairo') - make_interval(months => p_back))::date $$;
   create function pg_temp.pay(p_id text, p_user text, p_back integer, p_amount text default '100', p_currency text default 'EGP', p_account text default null,
     p_tenant text default '1', p_category text default 'commission') returns text language sql as $$
     select pg_temp.try(format('insert into public.expenses (id, tenant_id, expense_category_code, amount, currency_code, financial_account_id, commission_user_id,
       commission_month, paid_to) values (%L,%L,%L,%L,%L,%L,%L,%L,%L)', pg_temp.id(p_id), pg_temp.id(p_tenant), p_category, p_amount, p_currency,
       pg_temp.id(p_account), pg_temp.id(p_user), pg_temp.month(p_back), 'Somebody else')) $$;
   create function pg_temp.mine() returns text language sql as $$
     select coalesce(string_agg((commission_month = pg_temp.month(0))::text || ' ' || currency_code || ' ' || trim_scale(amount), ' | '), 'none')
     from public.my_commission_payouts(pg_temp.month(3), pg_temp.month(0)) $$;

   -- DOORS.
   select ok(not has_function_privilege('anon', 'public.my_commission_payouts(date, date)', 'execute')
     and not has_function_privilege('anon', 'app.my_commission_payouts(date, date)', 'execute'), 'nobody signed out can ask what was paid');
   select ok(not has_column_privilege('authenticated', 'public.expenses', 'commission_user_id', 'update')
     and not has_column_privilege('authenticated', 'public.expenses', 'commission_month', 'update'), 'the employee and the month cannot be edited');

   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.account('f1', 'cash', 'Cash EGP', 'EGP', '1000'), 'done', 'the company has a cash box');

   -- INPUT: a commission says who and when, and nothing else does.
   select pg_temp.sign_in('a5');
   select is(pg_temp.pay('01', null, 1), '23514', 'a commission without an employee is refused');
   select is(pg_temp.pay('02', '12', null), '23514', 'a commission without a month is refused');
   select is(pg_temp.pay('03', '12', 1, p_category => 'office'), '23514', 'another expense cannot name an employee and a month');
   select is(pg_temp.try(format('insert into public.expenses (tenant_id, expense_category_code, amount, currency_code, commission_user_id, commission_month)
     values (%L,''commission'',5,''EGP'',%L,%L)', pg_temp.id('1'), pg_temp.id('12'), pg_temp.month(1) + 4)), '23514', 'the month is its first day, so one month is never two');
   select is(pg_temp.pay('04', '12', -1), '23514', 'a month that has not started is refused');

   -- BUSINESS and REPLAY: once for one employee, month and currency.
   select is(pg_temp.pay('11', '12', 1, '300', p_account => 'f1'), 'done', 'the finance manager records what a seller was paid for last month');
   select is((select paid_to from public.expenses where id = pg_temp.id('11')), 'Emp', 'it shows the employee''s own name, not the one typed');
   select is(pg_temp.pay('12', '12', 1, '40'), '23505', 'the same employee and month a second time is refused');
   select is(pg_temp.pay('13', '12', 1, '20', 'SAR'), 'done', 'the same month in another currency is its own payout');
   select is(pg_temp.pay('14', '12', 0, '50'), 'done', 'the month that is running may be paid');
   select is(pg_temp.pay('15', '11', 1, '70'), 'done', 'another employee is paid for the same month');
   select is(pg_temp.balance('Cash EGP'), '0 300 700', 'the cash box is lower by what was paid from it');
   select is(pg_temp.day('EGP'), '- 0 0 420 -420 3', 'the day''s cash counts all three as expenses');

   -- PRIVILEGE: nobody pays themselves.
   select is(pg_temp.pay('16', '15', 1), '42501', 'the finance manager cannot record their own commission');
   select pg_temp.sign_in('a1');
   select is(pg_temp.pay('16', '15', 1, '90', p_account => 'f1'), 'done', 'someone else can');
   select pg_temp.sign_in('a5');
   select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Never paid'' where id = %L', pg_temp.id('16'))), '42501',
     'and the finance manager cannot cancel it, which would let it be paid twice');
   select is(pg_temp.try(format('select public.mark_statement_lines(%L, %L, current_date - 0)', pg_temp.id('f1'),
     (select jsonb_agg(jsonb_build_object('id', source_id, 'version', line_version)) from app.financial_account_movements(pg_temp.id('f1')) where source_id = pg_temp.id('16')))), 'done',
     'but can tick it on the cash count like any other line');

   -- STATE: a wrong one is cancelled and recorded again, never rewritten.
   select is(pg_temp.try(format('update public.expenses set cancel_reason = ''Wrong amount'' where id = %L', pg_temp.id('11'))), 'done', 'a wrong payout is cancelled');
   select is(pg_temp.pay('17', '12', 1, '310', p_account => 'f1'), 'done', 'then the right one is recorded for the same month');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select is(pg_temp.try(format('update public.expenses set commission_month = %L where id = %L', pg_temp.month(2), pg_temp.id('17'))), '23514', 'its month is never rewritten, by any road');
   select is(pg_temp.try(format('update public.expenses set commission_user_id = %L where id = %L', pg_temp.id('11'), pg_temp.id('17'))), '23514', 'nor its employee');
   select is((select (payload ->> 'commission_user_id') || ' ' || (payload ->> 'commission_month') from public.events
     where entity_id = pg_temp.id('17') and event_type_code = 'expense_recorded'), pg_temp.id('12') || ' ' || pg_temp.month(1), 'the history says whose commission and for which month');

   -- AUTH: an employee sees their own payouts and nothing else of the money.
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is(pg_temp.mine(), 'true EGP 50 | false EGP 310 | false SAR 20', 'the seller sees what was paid, without the cancelled one');
   select is((select count(*)::integer from public.my_commission_payouts(pg_temp.month(0), pg_temp.month(0))), 1, 'only for the months asked');
   select is((select count(*)::integer from public.expenses), 0, 'and no expense row, not even their own');
   select is(pg_temp.pay('21', '11', 2), '42501', 'a seller records nobody''s commission');
   select pg_temp.sign_in('a5');
   select is(pg_temp.mine(), 'false EGP 90', 'the finance manager''s own list holds only their own');

   -- TENANT.
   select pg_temp.sign_in('a4');
   select is(pg_temp.pay('31', '12', 1, p_tenant => '2'), '23503', 'another company cannot name this company''s employee');
   select is(pg_temp.pay('32', '12', 2), '42501', 'nor write in this company');
   select is(pg_temp.mine() || ' ' || (select count(*) from public.expenses), 'none 0', 'and sees none of it');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 55ec420fa459dfb36132328100c488adbc9eb8e5.

13. Check whether `supabase/tests/249_hand_over_work_test.sql` contains `-- Handing over a leaving employee's open work in one step (20261228150000).`; if so record Already Applied when its Git blob is 9097abc78971114a7e788c221fe0d9847e05b015, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 249: handing over work), and change nothing else:

   ```text
   -- Handing over a leaving employee's open work in one step (20261228150000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company, one branch, two departments. `boss` is its CEO, `mgr` runs Sales, `ops` runs Operations. `lea` is
   -- the seller who leaves, `tak` takes over, both in Sales; `off` is switched off. A rival company has one owner, `riv`.
   -- `lea` owns two of each kind of work, one open and one finished, plus an open booking filed under Operations.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(37);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('24900000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q249.test'
   from (values (1,'boss'),(2,'mgr'),(3,'ops'),(4,'riv'),(5,'lea'),(6,'tak'),(7,'off')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q249 Travel','q249-travel','active','EGP'), (pg_temp.id('2'),'Q249 Rival','q249-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q249-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q249-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c3'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Operations'),
     (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   create temp table staff on commit drop as
   select * from (values (1,'1','Boss','ceo','tenant',null,'c1'), (2,'1','Mgr','department_manager','department','c1','c1'),
     (3,'1','Ops','department_manager','department','c3','c3'), (4,'2','Riv','owner','tenant',null,'c2'), (5,'1','Lea','employee','department','c1','c1'),
     (6,'1','Tak','employee','department','c1','c1'), (7,'1','Off','employee','department','c1','c1')) v(n, t, name, role, scope, scope_dept, dept);
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), name, lower(name) || '@q249.test', name <> 'Off', pg_temp.id('a' || n) from staff;
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select pg_temp.id(t), pg_temp.id('1' || n), pg_temp.id('b' || t), pg_temp.id(dept), true from staff;
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select pg_temp.id(t), pg_temp.id('1' || n), r.id, scope, case when scope = 'department' then pg_temp.id('b' || t) end, pg_temp.id(scope_dept)
   from staff join public.roles r on r.code = role;
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));

   -- Work typed for `lea`: x1 open, x2 finished.
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id('c1'), 'whatsapp', 'new', 'Lead ' || i from (values ('21'),('22')) v(i);
   insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current)
   select pg_temp.id('1'), pg_temp.id(i), pg_temp.id('15'), true from (values ('21'),('22')) v(i);
   update public.leads set assigned_user_id = pg_temp.id('15'), owner_user_id = pg_temp.id('15'), owner_branch_id = pg_temp.id('b1'),
     owner_department_id = pg_temp.id('c1'), lead_status_code = 'assigned' where tenant_id = pg_temp.id('1');
   update public.leads set lead_status_code = 'lost' where id = pg_temp.id('22');
   insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('d1'), s, 'Q249-' || i, 'EGP', pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1')
   from (values ('31','draft'),('32','cancelled')) v(i, s);
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('b1'), pg_temp.id(d), pg_temp.id('d1'), s, 'Trip ' || i, 'BK249-' || i, pg_temp.id('15')
   from (values ('41','draft','c1'),('42','cancelled','c1'),('43','draft','c3')) v(i, s, d);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, sales_owner_user_id, operational_owner_user_id)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('41'), 'hotel', s, 'EGP', pg_temp.id(o), pg_temp.id('15'), pg_temp.id(op)
   from (values ('51','draft','15','15'),('52','cancelled','15','15'),('53','draft','16','15'),('54','draft','15','12')) v(i, s, o, op);
   insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('15'), pg_temp.id('c1'), pg_temp.id('b1'), 'follow_up', 'open', 'Task ' || i
   from (values ('61'),('62')) v(i);
   update public.tasks set task_status_code = 'completed' where id = pg_temp.id('62');
   insert into public.conversations (id, tenant_id, channel_code, conversation_status_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.id(i), pg_temp.id('1'), 'whatsapp', 'open', pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1') from (values ('71'),('72')) v(i);
   update public.conversations set conversation_status_code = 'closed' where id = pg_temp.id('72');
   insert into public.complaints (id, tenant_id, customer_id, owner_user_id, owner_branch_id, owner_department_id, complaint_category_code, complaint_severity_code, complaint_status_code, title)
   values (pg_temp.id('81'), pg_temp.id('1'), pg_temp.id('d1'), pg_temp.id('15'), pg_temp.id('b1'), pg_temp.id('c1'), 'pricing', 'normal', 'new', 'Complaint');

   create function pg_temp.says(p text) returns text language plpgsql as $$
   begin execute p; return 'done'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   -- A handover by whoever is signed in: the number moved, or the error.
   create function pg_temp.hand(p_from text, p_to text, p_reason text default 'Lea leaves on Thursday') returns text language plpgsql as $$
   begin return public.hand_over_work(pg_temp.id(p_from), pg_temp.id(p_to), p_reason)::text; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
   create function pg_temp.counts(p_user text) returns text language sql as $$
     select coalesce(string_agg(kind || ' ' || open_count, ', ' order by kind), 'none') from public.open_work_counts(pg_temp.id(p_user)) $$;
   -- Read past the row rules: who owns every record of the fixture.
   create function pg_temp.owned_by(p_user text) returns text language sql security definer as $$
     select coalesce(string_agg(right(id::text, 2), ' ' order by id), '-') from (
       select id, assigned_user_id o from public.leads union all select id, owner_user_id from public.quotations
       union all select id, owner_user_id from public.bookings union all select id, owner_user_id from public.booking_items
       union all select id, operational_owner_user_id from public.booking_items
       union all select id, owner_user_id from public.tasks union all select id, owner_user_id from public.conversations
       union all select id, owner_user_id from public.complaints) w where o = pg_temp.id(p_user) $$;
   create function pg_temp.events(p_type text) returns bigint language sql security definer as $$
     select count(*) from public.events where event_type_code = p_type and tenant_id = pg_temp.id('1') $$;
   create temp table was on commit drop as select pg_temp.owned_by('15') as lea, pg_temp.owned_by('16') as tak;
   grant select on was to authenticated;

   set local role authenticated;

   -- WHAT IS OPEN
   select pg_temp.sign_in('a1');
   select is(pg_temp.counts('15'), 'booking 2, conversation 1, lead 1, quotation 1, service 3, task 1', 'the CEO counts every open piece of work, and nothing finished');
   select is(pg_temp.counts('16'), 'service 1', 'a colleague''s count is their own');
   select pg_temp.sign_in('a2');
   select is(pg_temp.counts('15'), 'booking 1, conversation 1, lead 1, quotation 1, service 3, task 1', 'a manager counts only what they can open: the Operations booking is not listed');
   select pg_temp.sign_in('a4');
   select is(pg_temp.counts('15'), 'none', 'another company counts nothing');

   -- WHO MAY NOT
   select is(pg_temp.hand('15', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'another company''s owner cannot hand it over');
   select pg_temp.sign_in('a6');
   select matches(pg_temp.hand('15', '16'), '^42501 .*MANAGE_USERS', 'an employee cannot take a colleague''s work');
   select pg_temp.sign_in('a5');
   select matches(pg_temp.hand('15', '16'), '^42501 .*MANAGE_USERS', 'an employee cannot hand over their own work');
   select pg_temp.sign_in('a3');
   select is(pg_temp.hand('15', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'the manager of another department cannot');
   select pg_temp.sign_in('a2');
   select is(pg_temp.hand('11', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'a manager cannot hand over their own boss''s work');
   select is(pg_temp.hand('12', '16'), '42501 permission denied: the user is outside the part of the organisation you manage', 'nor their own');

   -- WHAT IS REFUSED
   select pg_temp.sign_in('a1');
   select is(pg_temp.hand('15', '16', '  '), '23514 handing work over requires a reason', 'a blank reason is refused');
   select is(pg_temp.hand('15', '16', null), '23514 handing work over requires a reason', 'and no reason');
   select is(pg_temp.hand('15', '15'), '23514 work is handed to another employee', 'work is not handed to the same person');
   select is(pg_temp.hand('15', '17'), '42501 the new owner is not an active user in your tenant', 'nor to someone switched off');
   select is(pg_temp.hand('15', '14'), '42501 the new owner is not an active user in your tenant', 'nor to another company');

   -- ALL OR NOTHING: a manager who may move services and tasks but not leads moves none of it
   reset role;
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select pg_temp.id('1'), pg_temp.id('12'), p.id, 'deny', 'Q249 fixture' from public.permissions p where p.key = 'REASSIGN_LEAD';
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select matches(pg_temp.hand('15', '16'), '^42501 .*REASSIGN_LEAD', 'without the key for leads the whole handover is refused');
   select is(pg_temp.owned_by('15'), (select lea from was), 'and after every refusal the leaver still owns all of it');
   select is(pg_temp.owned_by('16'), (select tak from was), 'and the colleague has nothing new');
   select is(pg_temp.events('work_handed_over'), 0::bigint, 'and nothing is recorded');
   reset role;
   delete from public.user_permission_grants where user_id = pg_temp.id('12');
   set local role authenticated;

   -- THE HANDOVER, by the manager of the department
   select pg_temp.sign_in('a2');
   select is(pg_temp.hand('15', '16'), '8', 'the manager moves the eight pieces of open work they can open');
   select is(pg_temp.owned_by('16'), '21 31 41 51 51 53 53 54 61 71', 'the colleague owns the open work');
   select is(pg_temp.owned_by('15'), '22 32 42 43 52 52 62 72 81',
     'finished work stays, so does the Operations booking the manager cannot open, and the complaint stays with who filed it');
   reset role;
   select is((select string_agg(distinct right(sales_owner_user_id::text, 2), ' ') from public.booking_items where booking_id = pg_temp.id('41')), '15',
     'every sale stays the seller''s, so a handover never moves their commission');
   select is((select right(operational_owner_user_id::text, 2) from public.booking_items where id = pg_temp.id('54')), '12', 'a colleague''s own part of a service is not touched');
   select is((select string_agg(right(assigned_user_id::text, 2), ' ') from public.lead_assignments where lead_id = pg_temp.id('21') and is_current), '16', 'the lead''s history names the new owner');
   select is((select count(*) from public.events where tenant_id = pg_temp.id('1') and event_type_code = 'lead_reassigned' and reason = 'Lea leaves on Thursday (Lea > Tak)'), 1::bigint,
     'the lead records its own move, with the reason and both names');
   select is((select entity_type || ' ' || right(entity_id::text, 2) || ' ' || right(actor_user_id::text, 2) || ' ' || reason from public.events
     where tenant_id = pg_temp.id('1') and event_type_code = 'work_handed_over'), 'user 15 12 Lea leaves on Thursday', 'one event on the leaver says who did it and why');
   select is((select string_agg(k || ' ' || (select string_agg(right(x, 2), '+' order by x) from jsonb_array_elements_text(v) x), ', ' order by k)
     from public.events e, jsonb_each(e.payload -> 'moved') m(k, v) where e.tenant_id = pg_temp.id('1') and event_type_code = 'work_handed_over'),
     'booking 41, conversation 71, lead 21, quotation 31, service 51+53+54, task 61', 'and names every record that moved');
   set local role authenticated;

   -- AGAIN, THE REST, AND BACK
   select pg_temp.sign_in('a2');
   select is(pg_temp.hand('15', '16'), '0', 'doing it again moves nothing');
   select is(pg_temp.events('work_handed_over'), 1::bigint, 'and records nothing');
   select pg_temp.sign_in('a1');
   select is(pg_temp.hand('15', '16'), '1', 'the CEO moves the Operations booking');
   select is(pg_temp.counts('15'), 'none', 'and nothing open is left');
   select is(pg_temp.hand('16', '15'), '9', 'the same reason hands all of it back');
   select is(pg_temp.hand('15', '16'), '9', 'and over again');
   reset role;
   -- Two pieces of work with one id, a lead and a task: each is its own.
   insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
   values (pg_temp.id('21'), pg_temp.id('1'), pg_temp.id('16'), pg_temp.id('c1'), pg_temp.id('b1'), 'follow_up', 'open', 'Same id');
   update public.users set is_active = false where id = pg_temp.id('16');
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.hand('16', '11'), '10', 'the work of an account already switched off can still be handed over');
   select is((select string_agg(k || ' ' || jsonb_array_length(v), ', ' order by k) from public.events e, jsonb_each(e.payload -> 'moved') m(k, v)
     where e.event_type_code = 'work_handed_over' and e.entity_id = pg_temp.id('16') and v ? pg_temp.id('21')::text and e.payload ->> 'to_user_id' = pg_temp.id('11')::text),
     'lead 1, task 2', 'a task with the id of a lead moves beside it');

   -- THE DOORS
   reset role;
   select is((select string_agg(p.proname, ' ' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('app', 'public') and p.proname in ('open_work', 'open_work_counts', 'hand_over_work') and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))), null,
     'none of them runs with more than the caller''s rights, and nobody signed out may call them');
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 9097abc78971114a7e788c221fe0d9847e05b015.

14. Check whether `supabase/tests/250_correct_a_draft_quotation_line_test.sql` contains `-- Correcting or taking off a line of a draft quotation (20261228160000).`; if so record Already Applied when its Git blob is 788b18e2615db3301573b68e8407adc97fb3a71c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 250: correcting a line), and change nothing else:

   ```text
   -- Correcting or taking off a line of a draft quotation (20261228160000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company with two departments. `boss` is its CEO, `lea` sells in Sales, `opi` works in Operations; a rival company has
   -- one owner, `riv`. `lea` owns three quotations in EGP: 31 a draft with two lines, 32 already sent with one, 33 a draft holding one Umrah
   -- line under a price cap of 5,000.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(50);

   create function pg_temp.id(p text) returns uuid language sql immutable as $$
     select ('25000000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid $$;
   insert into auth.users (id, email) select pg_temp.id('a' || n), e || '@q250.test' from (values (1,'boss'),(2,'lea'),(3,'opi'),(4,'riv')) v(n, e);
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.id('1'),'Q250 Travel','q250-travel','active','EGP'), (pg_temp.id('2'),'Q250 Rival','q250-rival','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array[pg_temp.id('1'), pg_temp.id('2')]) t where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.id('b1'),pg_temp.id('1'),'Cairo','q250-cairo'), (pg_temp.id('b2'),pg_temp.id('2'),'Rival','q250-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.id('c1'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Sales'), (pg_temp.id('c3'),pg_temp.id('1'),pg_temp.id('b1'),'sales','Operations'),
     (pg_temp.id('c2'),pg_temp.id('2'),pg_temp.id('b2'),'sales','Sales');
   create temp table staff on commit drop as
   select * from (values (1,'1','Boss','ceo','tenant',null,'c1'), (2,'1','Lea','employee','department','c1','c1'),
     (3,'1','Opi','employee','department','c3','c3'), (4,'2','Riv','owner','tenant',null,'c2')) v(n, t, name, role, scope, scope_dept, dept);
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id)
   select pg_temp.id('1' || n), pg_temp.id(t), name, lower(name) || '@q250.test', true, pg_temp.id('a' || n) from staff;
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select pg_temp.id(t), pg_temp.id('1' || n), pg_temp.id('b' || t), pg_temp.id(dept), true from staff;
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select pg_temp.id(t), pg_temp.id('1' || n), r.id, scope, case when scope = 'department' then pg_temp.id('b' || t) end, pg_temp.id(scope_dept)
   from staff join public.roles r on r.code = role;
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     (pg_temp.id('d1'),pg_temp.id('1'),'person','Buyer',pg_temp.id('b1'));
   insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id('d1'), 'draft', 'Q250-' || i, 'EGP', pg_temp.id('12'), pg_temp.id('b1'), pg_temp.id('c1')
   from (values ('31'),('32'),('33')) v(i);
   insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
   values (pg_temp.id('1'), 'umrah', 'standard', 'EGP', 'Q250', current_date - 1, current_date + 30, 5000, 'Q250 fixture');
   insert into public.quotation_items (id, tenant_id, quotation_id, service_type_code, program_category_code, description, quantity, unit_price, total_amount, currency_code)
   select pg_temp.id(i), pg_temp.id('1'), pg_temp.id(q), s, c, d, n, p, n * p, 'EGP' from (values
     ('41','31','hotel',null,'Two nights in Dahab',2::numeric,900::numeric), ('42','31','visa',null,null,1,300),
     ('43','32','hotel',null,'Sent as it is',1,700), ('44','33','umrah','standard',null,1,4800)) v(i, q, s, c, d, n, p);

   create function pg_temp.sign_in(p text) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'aal', 'aal2')::text, true) $$;
   -- A correction by whoever is signed in: 'ok' and the quotation's last two characters, or the error.
   create function pg_temp.fix(p_line text, p_quantity numeric, p_price numeric, p_text text default null) returns text language plpgsql as $$
   begin return 'ok ' || right(public.correct_quotation_item(pg_temp.id(p_line), p_quantity, p_price, p_text)::text, 2);
   exception when others then return sqlstate || ' ' || sqlerrm; end $$;
   create function pg_temp.drop_line(p_line text) returns text language plpgsql as $$
   begin perform app.drop_draft_quotation_line(pg_temp.id(p_line)); return 'gone'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
   create function pg_temp.move(p_quotation text, p_to text, p_reason text default null) returns text language plpgsql as $$
   begin perform public.advance_quotation(pg_temp.id(p_quotation), p_to, p_reason); return 'moved'; exception when others then return sqlstate || ' ' || sqlerrm; end $$;
   -- Read past the row rules: every line of a quotation, its total, and the events of a correction.
   create function pg_temp.lines(p_quotation text) returns text language sql security definer as $$
     select coalesce(string_agg(right(i.id::text, 2) || ': ' || trim_scale(i.quantity) || ' x ' || trim_scale(i.unit_price) || coalesce(' ' || i.description, ''), ', ' order by i.id), 'none')
       || ' = ' || (select trim_scale(q.total_amount) from public.quotations q where q.id = pg_temp.id(p_quotation))
     from public.quotation_items i where i.quotation_id = pg_temp.id(p_quotation) $$;
   create function pg_temp.events() returns bigint language sql security definer as $$
     select count(*) from public.events where event_type_code = 'quotation_line_corrected' and tenant_id = pg_temp.id('1') $$;
   create function pg_temp.last_event() returns text language sql security definer as $$
     select entity_type || ' ' || right(entity_id::text, 2) || ' by ' || right(actor_user_id::text, 2) || ', line ' || right(payload ->> 'line_id', 2) || ' '
       || (payload ->> 'service_type_code') || ' ' || (payload ->> 'currency_code') || ': ' || trim_scale((payload #>> '{before,quantity}')::numeric) || ' x '
       || trim_scale((payload #>> '{before,unit_price}')::numeric) || coalesce(' ' || (payload #>> '{before,description}'), '') || ' > '
       || case when payload -> 'after' = 'null' then 'off' else coalesce(trim_scale((payload #>> '{after,quantity}')::numeric)::text, '?') || ' x '
         || coalesce(trim_scale((payload #>> '{after,unit_price}')::numeric)::text, '?') || coalesce(' ' || (payload #>> '{after,description}'), '') end
     from public.events where event_type_code = 'quotation_line_corrected' and tenant_id = pg_temp.id('1') order by seq desc limit 1 $$;

   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is(pg_temp.lines('31'), '41: 2 x 900 Two nights in Dahab, 42: 1 x 300 = 2100', 'the draft starts at 2,100');
   select is(pg_temp.move('32', 'sent'), 'moved', 'and the second quotation is sent as it is');

   -- WHO MAY NOT
   select pg_temp.sign_in('a4');
   select is(pg_temp.fix('41', 1, 1), '42501 the quotation line is not in your tenant', 'another company cannot correct a line');
   select is(pg_temp.fix('41', 0, null), '42501 the quotation line is not in your tenant', 'nor take it off');
   select is(pg_temp.drop_line('41'), '42501 the line is not on a draft quotation in your tenant', 'nor through the inner function');
   select pg_temp.sign_in('a3');
   select is(pg_temp.fix('41', 1, 1), '42501 the quotation line is not in your tenant', 'a colleague who cannot open the quotation cannot correct it');
   select is(pg_temp.fix('41', 0, null), '42501 the quotation line is not in your tenant', 'nor take a line off it');
   select is(pg_temp.drop_line('41'), '42501 the line is not on a draft quotation in your tenant', 'not even through the inner function');
   select pg_temp.sign_in('a1');
   reset role;
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select pg_temp.id('1'), pg_temp.id('12'), p.id, 'deny', 'Q250 fixture' from public.permissions p where p.key = 'CREATE_QUOTATION';
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select matches(pg_temp.fix('41', 2, 900, 'Two nights in Dahab, breakfast'), '^42501 .*CREATE_QUOTATION', 'without the key to quote, not even the words change');
   select matches(pg_temp.fix('41', 0, null), '^42501 .*CREATE_QUOTATION', 'and no line comes off');
   select matches(pg_temp.drop_line('41'), '^42501 .*CREATE_QUOTATION', 'nor through the inner function');
   select pg_temp.sign_in('a1');
   reset role;
   delete from public.user_permission_grants where user_id = pg_temp.id('12');
   set local role authenticated;
   select set_config('request.jwt.claims', '{}', true);
   select is(pg_temp.fix('41', 1, 1), 'P0001 no active tenant for caller', 'a caller with no company is refused');
   select is(pg_temp.drop_line('41'), 'P0001 no active tenant for caller', 'by both functions');

   -- WHAT IS REFUSED
   select pg_temp.sign_in('a2');
   select is(pg_temp.fix('41', -1, 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'a quantity below zero is refused');
   select is(pg_temp.fix('41', null, 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and no quantity');
   select is(pg_temp.fix('41', 'NaN', 900), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and a quantity that is not a number');
   select is(pg_temp.fix('41', 2, -1), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'a price below zero is refused');
   select is(pg_temp.fix('41', 2, null), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and no price');
   select is(pg_temp.fix('41', 2, 'NaN'), '23514 a line needs a quantity, or zero to take it off, and a unit price of zero or more', 'and a price that is not a number');
   select is(pg_temp.fix('99', 1, 1), '42501 the quotation line is not in your tenant', 'a line that does not exist is refused');
   select is(pg_temp.fix('43', 1, 1), '23514 a line can only be corrected on a draft quotation (status: sent)', 'a sent quotation keeps its lines');
   select is(pg_temp.fix('43', 0, null), '23514 a line can only be corrected on a draft quotation (status: sent)', 'all of them');
   select is(pg_temp.drop_line('43'), '42501 the line is not on a draft quotation in your tenant', 'even through the inner function');
   select matches(pg_temp.fix('44', 1, 5200), '^[0-9A-Z]{5} .*5,?000', 'an Umrah line cannot be corrected above its price cap');
   select is(pg_temp.lines('31') || ' / ' || pg_temp.lines('32') || ' / ' || pg_temp.lines('33'),
     '41: 2 x 900 Two nights in Dahab, 42: 1 x 300 = 2100 / 43: 1 x 700 Sent as it is = 700 / 44: 1 x 4800 = 4800', 'and after every refusal nothing has moved');
   select is(pg_temp.events(), 0::bigint, 'and nothing is recorded');

   -- THE CORRECTION
   select is(pg_temp.fix('41', 3, 850.5, '  Three nights in Dahab '), 'ok 31', 'the seller corrects the quantity, the price and the words');
   select is(pg_temp.lines('31'), '41: 3 x 850.5 Three nights in Dahab, 42: 1 x 300 = 2851.5', 'and the quotation''s total follows');
   select is(pg_temp.last_event(), 'quotation 31 by 12, line 41 hotel EGP: 2 x 900 Two nights in Dahab > 3 x 850.5 Three nights in Dahab', 'the event keeps both');
   select is(pg_temp.fix('41', 3, 850.50, 'Three nights in Dahab'), 'ok 31', 'saving the same thing again is accepted');
   select is(pg_temp.events(), 1::bigint, 'and recorded once');
   select is(pg_temp.fix('41', 3.004, 850.50004, 'Three nights in Dahab'), 'ok 31', 'numbers that are the same once stored are the same');
   select is(pg_temp.events(), 1::bigint, 'and nothing more is recorded');
   select is(pg_temp.fix('41', 0.004, 900), '23514 a quantity has at most two decimals', 'a quantity too small to store does not take the line off');
   select is(pg_temp.fix('41', 2.005, 100.00005, 'Rounded'), 'ok 31', 'finer numbers are stored as the line keeps them');
   select is(pg_temp.lines('31'), '41: 2.01 x 100.0001 Rounded, 42: 1 x 300 = 501.0002', 'with a total of what is stored');
   select is(pg_temp.last_event(), 'quotation 31 by 12, line 41 hotel EGP: 3 x 850.5 Three nights in Dahab > 2.01 x 100.0001 Rounded', 'and the event says the same');
   select is(pg_temp.fix('41', 3, 850.5, 'Three nights in Dahab'), 'ok 31', 'and back');
   select is(pg_temp.fix('44', 1, 5000), 'ok 33', 'an Umrah line may be corrected up to its cap');
   select pg_temp.sign_in('a1');
   select is(pg_temp.fix('42', 0, null), 'ok 31', 'the CEO takes a line off');
   select is(pg_temp.lines('31'), '41: 3 x 850.5 Three nights in Dahab = 2551.5', 'and the total follows again');
   select is(pg_temp.last_event(), 'quotation 31 by 11, line 42 visa EGP: 1 x 300 > off', 'the event keeps what was taken off');
   select is(pg_temp.fix('42', 0, null), '42501 the quotation line is not in your tenant', 'a line comes off once');

   -- A REJECTED QUOTATION, REOPENED
   select pg_temp.sign_in('a2');
   select is(pg_temp.move('32', 'rejected', 'Too dear') || ' ' || pg_temp.move('32', 'draft', 'New price'), 'moved moved', 'a sent quotation is rejected and reopened');
   select is(pg_temp.fix('43', 1, 650, 'Sent as it is') || ' ' || pg_temp.lines('32'), 'ok 32 43: 1 x 650 Sent as it is = 650', 'and now takes its new price');
   select is(pg_temp.last_event(), 'quotation 32 by 12, line 43 hotel EGP: 1 x 700 Sent as it is > 1 x 650 Sent as it is', 'the event keeps the price the customer rejected');

   -- THE DOORS
   reset role;
   select is((select string_agg(n.nspname || '.' || p.proname, ' ' order by n.nspname, p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('app', 'public') and p.proname in ('correct_quotation_item', 'drop_draft_quotation_line') and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))),
     'app.drop_draft_quotation_line', 'only the inner function runs with more than the caller''s rights, and nobody signed out may call either');
   select ok(not has_table_privilege('authenticated', 'public.quotation_items', 'delete'), 'and nobody signed in may delete a line directly');
   -- app.drop_draft_quotation_line repeats this rule. When this test fails, change the function with the rule, then the number here.
   select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.quotations'::regclass and polname = 'scope_isolation'),
     '5168b2f13f7a8b57dde030fcf1d54c36', 'the quotations rule is the one the inner function repeats');
   select is((select count(*)::int from pg_policy where polrelid = 'public.quotations'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a quotation');
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 788b18e2615db3301573b68e8407adc97fb3a71c.

15. Check whether `apps/web/e2e/commission.spec.ts` contains `import { expect, test } from "./fixtures";`; if so record Already Applied when its Git blob is ff2dbde888554e3117e8ca5ef0e85c9942790967, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the commission payouts), and change nothing else:

   ```text
   import { expect, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, count, sell, sql, tokenOf, userId, writeError } from "./staff";
   import { api, expectAccessible, expectInSight, freshCode, signIn } from "./support";

   // Step 4: what each seller's month earned them and what was paid for it. Each project has a month of its own long past, so
   // no other test's sale is read here. The paymaster is a Sinai finance manager (TOTP is enrolled once per seed).
   const C = en.Commission;
   const TEN_PERCENT = "332.15"; // of the 3,321.50 left between the price and the cost of one `sell`

   test("a finance manager pays a month's commission once, the seller sees it, and a cancelled payout can be made again", async ({ page, browser, request }) => {
     test.setTimeout(180_000);
     const month = test.info().project.name === "desktop" ? "2021-04" : "2021-03";
     const email = accountEmail(test.info().project.name, "paymaster");
     const paymaster = sql(`select id from public.users where email = '${email}'`);

     const sellerContext = await browser.newContext();
     const seller = await sellerContext.newPage();
     await as(seller, "seller");
     const db = api(request, await tokenOf(sellerContext));
     const [mine, theirs] = [await sell(db), await sell(db)];
     // What an earlier run left in this month goes first, or its sales and payouts would be counted again.
     sql(`delete from public.expenses where commission_month = '${month}-01'`);
     sql(`update public.booking_items set created_at = '2020-01-15 10:00+02' where to_char(created_at at time zone 'Africa/Cairo', 'YYYY-MM') = '${month}'`);
     const past = `commission_rate = 0.1, created_at = '${month}-15 10:00+02'`;
     sql(`update public.booking_items set ${past} where id = '${mine.itemId}'`);
     sql(`update public.booking_items set ${past}, sales_owner_user_id = '${paymaster}' where id = '${theirs.itemId}'`);

     await signIn(page, "en", email, en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     await page.goto("/en/app/team-sales");
     await page.getByRole("link", { name: en.TeamSales.payouts, exact: true }).click();
     await expect(page.getByRole("heading", { level: 1, name: C.title })).toBeVisible();
     const name = sql(`select full_name from public.users where id = '${userId("seller")}'`);
     const here = `/en/app/team-sales/commission?month=${month}`;
     await page.goto(here);
     const row = page.getByTestId("commission-row").filter({ hasText: name });
     const own = page.getByTestId("commission-row").filter({ hasText: "Dalia Mansour" });
     await expect(row).toHaveCount(1);
     await expect(row).toContainText(TEN_PERCENT);
     await expect(row).toContainText(C.notPaid);
     // The payer's own commission is listed, but only somebody else can record it.
     await expect(own).toContainText(TEN_PERCENT);
     await expect(own.getByRole("link")).toHaveCount(0);
     await page.goto(`${here}&pay=${paymaster}&currency=EGP`);
     await expect(own).toHaveCount(1);
     await expect(page.getByRole("form", { name: C.record })).toHaveCount(0);

     await expectInSight(row.getByRole("link"));
     await row.getByRole("link").click();
     const form = page.getByRole("form", { name: C.record });
     await expect(form.locator("#amount")).toHaveValue(TEN_PERCENT);
     await expectAccessible(page);
     // The same payout open in a second tab.
     const second = await page.context().newPage();
     await second.goto(page.url());
     const late = second.getByRole("form", { name: C.record });
     await expect(late.locator("#amount")).toHaveValue(TEN_PERCENT);

     await form.locator("#amount").fill("300");
     await form.getByRole("button", { name: C.save, exact: true }).click();
     await expect(row).toHaveAttribute("data-paid", "true");
     await expect(row).toContainText("300.00");
     await expect(row).toContainText("32.15");
     await expect(row.getByRole("link")).toHaveCount(0);
     await late.getByRole("button", { name: C.save, exact: true }).click();
     await expect(writeError(second)).toHaveText(en.Crm.write.error.commissionPaid);
     await second.close();
     const paid = `from public.expenses where commission_user_id = '${userId("seller")}' and commission_month = '${month}-01'`;
     expect(sql(`select string_agg(trim_scale(amount) || ' ' || paid_to, ',') ${paid}`)).toBe(`300 ${name}`);

     await seller.goto(`/en/app/my-sales?month=${month}`);
     await expect(seller.getByTestId("my-commission")).toContainText("300.00");
     await expectAccessible(seller);
     await seller.goto(here);
     await expect(seller.getByText(en.TeamSales.noKey)).toBeVisible();
     await expect(seller.getByTestId("commission-row")).toHaveCount(0);

     // It is an office expense like any other, so a wrong one is cancelled there and the month can be paid again.
     await page.goto("/en/app/cash/expenses");
     const expense = page.getByTestId("expense").filter({ hasText: name }).filter({ hasText: month === "2021-04" ? "April 2021" : "March 2021" });
     await expect(expense).toContainText("300.00");
     await expense.getByRole("link").click();
     const canceller = page.getByRole("form", { name: en.Expenses.cancel });
     await canceller.locator("#reason").fill("Paid too little");
     await canceller.getByRole("button", { name: en.Expenses.cancelThis, exact: true }).click();
     await expect(expense).toHaveAttribute("data-cancelled", "true");
     await seller.goto(`/en/app/my-sales?month=${month}`);
     await expect(seller.getByTestId("sale-row")).toHaveCount(1);
     await expect(seller.getByTestId("my-commission")).toHaveCount(0);
     await sellerContext.close();

     await page.goto(`/ar/app/team-sales/commission?month=${month}`);
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await row.getByRole("link", { name: ar.Commission.record }).click();
     await page.getByRole("form", { name: ar.Commission.record }).getByRole("button", { name: ar.Commission.save, exact: true }).click();
     await expect(row).toHaveAttribute("data-paid", "true");
     await expectAccessible(page);
     expect(count(`select count(*) ${paid} and cancelled_at is null and amount = ${TEN_PERCENT}`)).toBe(1);
   });
   ```

   The resulting file's Git blob is ff2dbde888554e3117e8ca5ef0e85c9942790967.

16. Check whether `apps/web/e2e/expenses.spec.ts` contains `import { expect, test } from "./fixtures";`; if so record Already Applied when its Git blob is 45b28fa647a6ddc48897968a917c08b7d174f1cf, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the office expenses), and change nothing else:

   ```text
   import { expect, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, count, loseAnswer, sql, unique, writeError } from "./staff";
   import { expectAccessible, expectInSight, freshCode, signIn } from "./support";

   // Step 4: what the company spends that belongs to no customer, supplier or booking. The bursar is a Sinai finance manager
   // with an account of its own (TOTP is enrolled once per seed). The cash box and every expense are named by this run, so no
   // other test's money can change what is read here.
   const E = en.Expenses;

   test("a finance manager records an office expense, sees it leave the cash box, and cancels a wrong one", async ({ page, browser }) => {
     test.setTimeout(180_000);
     const email = accountEmail(test.info().project.name, "bursar");
     await signIn(page, "en", email, en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     const box = unique("Expense box");
     const tenant = `(select tenant_id from public.users where email = '${email}')`;
     sql(`insert into public.financial_accounts (tenant_id, financial_account_type_code, name, currency_code, opening_balance) values (${tenant}, 'cash', '${box}', 'EGP', 1000)`);
     const boxId = sql(`select id from public.financial_accounts where name = '${box}'`);

     await page.goto("/en/app/cash");
     await page.getByRole("link", { name: en.Cash.expenses, exact: true }).click();
     await expect(page).toHaveURL(/\/en\/app\/cash\/expenses$/);
     await expect(page.getByRole("heading", { level: 1, name: E.title })).toBeVisible();
     await page.getByRole("link", { name: E.new, exact: true }).click();
     await expect(page).toHaveURL(/\/expenses\/new$/);

     const form = page.getByRole("form", { name: E.new });
     // Salaries and supplier costs are not offered here.
     await expect(form.locator("#category option")).toHaveCount(7);
     await expect(form.locator('#category option[value="salaries"], #category option[value="supplier_cost"]')).toHaveCount(0);
     await expectAccessible(page);
     const shop = unique("Paper shop");
     const spend = async (over: { amount: string; to: string; at?: string }) => {
       await page.goto("/en/app/cash/expenses/new");
       await form.locator("#category").selectOption("office");
       await form.locator("#amount").fill(over.amount);
       await form.locator("#paidTo").fill(over.to);
       if (over.at) await form.locator("#paidAt").fill(over.at);
       await form.locator("#accountId").selectOption(boxId);
       await form.getByRole("button", { name: E.create, exact: true }).click();
     };
     const row = (text: string) => page.getByTestId("expense").filter({ hasText: text });
     await spend({ amount: "250.50", to: shop });
     await expect(page).toHaveURL(/\/en\/app\/cash\/expenses$/);
     await expect(row(shop)).toHaveCount(1);
     await expectInSight(row(shop).getByRole("cell", { name: /250\.50/ }).first());
     await expect(row(shop)).toContainText(box);

     // A day that has not come is refused, what was typed stays, and nothing is written.
     const ahead = unique("Tomorrow shop");
     await spend({ amount: "10", to: ahead, at: "2099-01-01T10:00" });
     await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
     await expect(form.locator("#paidTo")).toHaveValue(ahead);
     expect(count(`select count(*) from public.expenses where paid_to = '${ahead}'`)).toBe(0);

     // Another currency needs a rate for that account, and the form says where to add one.
     await form.locator("#currency").selectOption("USD");
     await expect(form.getByRole("link", { name: en.Accounts.setRate })).toBeVisible();

     // Two forms open with the same values are two expenses; one form whose answer was lost, sent again, stays one.
     const twin = unique("Taxi");
     const twins = `select count(*) from public.expenses where paid_to = '${twin}'`;
     const fill = async (on: typeof page) => {
       await on.goto("/en/app/cash/expenses/new");
       const at = on.getByRole("form", { name: E.new });
       await at.locator("#category").selectOption("office");
       await at.locator("#amount").fill("7");
       await at.locator("#paidTo").fill(twin);
       return () => at.getByRole("button", { name: E.create, exact: true }).click();
     };
     const other = await page.context().newPage();
     const sendOther = await fill(other);
     const sendThis = await fill(page);
     await loseAnswer(page, sendThis);
     await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
     expect(count(twins)).toBe(1);
     await sendOther();
     await expect(other).toHaveURL(/\/cash\/expenses$/);
     expect(count(twins)).toBe(2);
     await other.close();
     // The same form with another amount is refused, not taken for the first; with the first values it is answered.
     await form.locator("#amount").fill("8");
     await sendThis();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
     await form.locator("#amount").fill("7");
     // Another day is another expense too: a day typed now is not the moment it was saved.
     await form.locator("#paidAt").fill("2026-01-02T10:00");
     await sendThis();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
     await form.locator("#paidAt").fill("");
     await sendThis();
     await expect(page).toHaveURL(/\/cash\/expenses$/);
     expect(count(twins)).toBe(2);

     const wrong = unique("Typed twice");
     await spend({ amount: "99", to: wrong });
     await expect(row(wrong)).toHaveCount(1);
     await page.goto(`/en/app/cash/accounts/${boxId}`);
     await expect(page.getByTestId("account-line").filter({ hasText: wrong })).toContainText("650.50");
     await expect(page.getByTestId("account-line").filter({ hasText: shop })).toContainText(en.Accounts.kind.office_expense);

     // Cancelling asks why; the row stays, struck out with its reason, and the box has its money back.
     await page.goto("/en/app/cash/expenses");
     await row(wrong).getByRole("link").click();
     const canceller = page.getByRole("form", { name: E.cancel });
     await canceller.locator("#reason").fill("Recorded two times");
     await canceller.getByRole("button", { name: E.cancelThis, exact: true }).click();
     await expect(canceller).toHaveCount(0);
     await expect(row(wrong)).toHaveAttribute("data-cancelled", "true");
     await expect(row(wrong)).toContainText("Recorded two times");
     await expect(row(wrong).getByRole("link")).toHaveCount(0);
     await expectAccessible(page);
     await page.goto(`/en/app/cash/accounts/${boxId}`);
     await expect(page.getByTestId("account-line")).toHaveCount(2);
     await expect(page.getByTestId("account-line").filter({ hasText: shop })).toContainText("749.50");
     expect(sql(`select string_agg(event_type_code, ',' order by created_at, event_type_code) from public.events where entity_type = 'expense' and entity_id = (select id from public.expenses where paid_to = '${wrong}')`)).toBe(
       "expense_recorded,expense_cancelled",
     );

     // One found on the box's own count can no longer be cancelled, and the refusal says what to do first.
     await page.getByRole("link", { name: en.Accounts.tickOpen, exact: true }).click();
     const ticks = page.getByRole("form", { name: en.Accounts.tickForm });
     await ticks.getByRole("checkbox", { name: shop }).check();
     await ticks.getByRole("button", { name: en.Accounts.tickSave, exact: true }).click();
     await expect(ticks.getByText(en.Accounts.allSeen)).toBeVisible();
     await page.goto("/en/app/cash/expenses");
     await row(shop).getByRole("link").click();
     await canceller.locator("#reason").fill("Not ours");
     await canceller.getByRole("button", { name: E.cancelThis, exact: true }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.onStatement);
     expect(count(`select count(*) from public.expenses where paid_to = '${shop}' and cancelled_at is null and statement_date is not null`)).toBe(1);

     const file = await page.request.get("/en/app/cash/expenses/export");
     expect(file.status()).toBe(200);
     const text = await file.text();
     expect(text).toContain(shop);
     expect(text).toContain("Recorded two times");

     await page.goto("/ar/app/cash/expenses");
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(row(shop)).toContainText(ar.Crm.expenseCategory.office);
     await expectAccessible(page);

     // Neither a seller of the same company nor an employee of another one sees an expense or the form.
     for (const who of ["seller", "other"] as const) {
       const context = await browser.newContext();
       const reader = await context.newPage();
       await as(reader, who);
       await reader.goto("/en/app/cash/expenses");
       await expect(reader.getByText(E.noKey)).toBeVisible();
       await expect(reader.getByText(shop)).toHaveCount(0);
       await reader.goto("/en/app/cash/expenses/new");
       await expect(reader.getByText(en.Crm.write.error.denied)).toBeVisible();
       await expect(reader.getByRole("form", { name: E.new })).toHaveCount(0);
       await context.close();
     }
   });
   ```

   The resulting file's Git blob is 45b28fa647a6ddc48897968a917c08b7d174f1cf.

17. Check whether `apps/web/e2e/handover.spec.ts` contains `import { randomUUID } from "node:crypto";`; if so record Already Applied when its Git blob is 424ca23c5ff4403b0b7f2dffbc9cdec0146b447c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the hand-over), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";
   import { expect, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { as, count, sell, SINAI, sql, tokenOf, unique, userId } from "./staff";
   import { api, expectAccessible } from "./support";

   // Step 4: an employee leaves, and their department manager hands what they have open to a colleague from their page.
   const A = en.Admin;

   test("a manager hands a leaver's open work to a colleague once; the sale stays the leaver's", async ({ page, browser, request }) => {
     test.setTimeout(120_000);
     const sellerContext = await browser.newContext();
     const seller = await sellerContext.newPage();
     await as(seller, "seller");
     const sold = await sell(api(request, await tokenOf(sellerContext)));

     // The leaver: an employee of Sinai sales with no sign-in, who sold that service and holds one task.
     const [leaver, name, tenant] = [randomUUID(), unique("Karim Leaver"), sql(`select tenant_id from public.users where id = '${userId("seller")}'`)];
     sql(`insert into public.users (id, tenant_id, full_name, email, is_active) values ('${leaver}', '${tenant}', '${name}', '${leaver}@e2e.test', true);
       insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values ('${tenant}', '${leaver}', '${SINAI.branch}', '${SINAI.sales}', true);
       insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
         select '${tenant}', '${leaver}', id, 'department', '${SINAI.branch}', '${SINAI.sales}' from public.roles where code = 'employee';
       update public.bookings set owner_user_id = '${leaver}' where id = '${sold.bookingId}';
       update public.booking_items set owner_user_id = '${leaver}', sales_owner_user_id = '${leaver}', operational_owner_user_id = null where id = '${sold.itemId}';
       insert into public.tasks (tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
         values ('${tenant}', '${leaver}', '${SINAI.sales}', '${SINAI.branch}', 'follow_up', 'open', 'Call the hotel')`);
     const owners = `select b.owner_user_id || ' ' || i.owner_user_id || ' ' || i.sales_owner_user_id || ' ' || t.owner_user_id from public.bookings b
       join public.booking_items i on i.booking_id = b.id join public.tasks t on t.title = 'Call the hotel' and t.tenant_id = b.tenant_id
       where b.id = '${sold.bookingId}' and t.owner_user_id in ('${leaver}', '${userId("seller")}') order by t.created_at desc limit 1`;
     const here = `/en/app/admin/users/${leaver}`;

     // Whoever may not manage them is not offered it.
     await seller.goto(here);
     await expect(seller.locator("#handover")).toHaveCount(0);

     await as(page, "manager");
     await page.goto(`/en/app/admin/users/${userId("admin")}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(page.locator("#handover")).toHaveCount(0);

     await page.goto(`/ar/app/admin/users/${leaver}`);
     await expect(page.getByRole("form", { name: ar.Admin.handover })).toBeVisible();
     await expectAccessible(page);

     await page.goto(here);
     const work = page.getByTestId("open-work").getByRole("listitem");
     await expect(work).toHaveText([`${en.Nav.bookings}: 1`, `${en.Bookings.items}: 1`, `${en.Nav.tasks}: 1`]);
     const late = await page.context().newPage();
     await late.goto(here);

     const hand = async (tab: typeof page) => {
       const form = tab.getByRole("form", { name: A.handover });
       await expect(form.locator("#toUserId option", { hasText: name })).toHaveCount(0);
       await form.locator("#toUserId").selectOption(userId("seller"));
       await form.getByLabel(A.handoverReason).fill("Karim leaves on Thursday");
       await form.getByRole("button", { name: A.handoverSave, exact: true }).click();
       await expect(tab.getByTestId("no-open-work")).toBeVisible();
     };
     await hand(page);
     await expectAccessible(page);
     const to = userId("seller");
     expect(sql(owners)).toBe(`${to} ${to} ${leaver} ${to}`);
     // A tab left open on the old page finds nothing more to move, and says the same.
     await hand(late);
     await late.close();
     const moved = `from public.events where event_type_code = 'work_handed_over' and entity_id = '${leaver}'`;
     expect(sql(`select reason || ' ' || (actor_user_id = '${userId("manager")}') ${moved}`)).toBe("Karim leaves on Thursday true");
     expect(count(`select count(*) ${moved}`)).toBe(1);

     await seller.goto(`/en/app/bookings/${sold.bookingId}`);
     await expect(seller.getByRole("main")).toContainText(sold.title);
     sql(`update public.tasks set task_status_code = 'cancelled' where title = 'Call the hotel' and owner_user_id = '${to}' and task_status_code = 'open'; update public.users set is_active = false where id = '${leaver}'`);
     await sold.cleanup();
     await sellerContext.close();
   });
   ```

   The resulting file's Git blob is 424ca23c5ff4403b0b7f2dffbc9cdec0146b447c.

18. Check whether `apps/web/e2e/money-accounts.spec.ts` contains `import { expect, test } from "./fixtures";`; if so record Already Applied when its Git blob is a4f9a3726061a04ccdfb4a63237c5b34a6280241, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the money accounts and marks), and change nothing else:

   ```text
   import { expect, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { as, count, loseAnswer, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible, expectInSight, freshCode, signIn } from "./support";

   // Step 4: what is in each cash box and bank account. The treasurer is a Sinai finance manager with an account of its own
   // (TOTP is enrolled once per seed). Every row is named by this run, so no other test's money can change what is read here.
   const A = en.Accounts;
   const P = en.SupplierPayments;
   const R = en.Refunds;

   test("a finance manager follows a cash box and a foreign bank account, and puts money with no account right", async ({ page, browser, request }) => {
     test.setTimeout(240_000);
     const managerContext = await browser.newContext();
     await as(await managerContext.newPage(), "manager");
     const supplierName = unique("Delta Hotels");
     const made = await api(request, await tokenOf(managerContext)).rpc("create_supplier", { p_name: supplierName, p_supplier_type_code: "general_supplier" });
     expect(made.status(), await made.text()).toBe(200);
     const supplierId = (await made.json()) as string;
     // Two buyers, each owed a refund later on.
     const buyers: string[] = [];
     for (const who of ["Mona Adel", "Tarek Aziz"]) {
       const buyer = await api(request, await tokenOf(managerContext)).rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique(who), p_branch_id: SINAI.branch });
       expect(buyer.status(), await buyer.text()).toBe(200);
       buyers.push((await buyer.json()) as string);
     }
     await managerContext.close();

     await signIn(page, "en", accountEmail(test.info().project.name, "treasurer"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     await page.goto("/en/app/cash");
     await page.getByRole("link", { name: en.Cash.accounts, exact: true }).click();
     await expect(page).toHaveURL(/\/en\/app\/cash\/accounts$/);
     await expect(page.getByRole("heading", { level: 1, name: A.title })).toBeVisible();

     // Two accounts: a cash box in the company's currency with money in it, and an empty bank account in riyals.
     const box = unique("Cash box");
     const bank = unique("Riyal bank");
     const adder = page.getByRole("form", { name: A.add });
     const add = async (name: string, type: string, currency: string, opening: string) => {
       await adder.locator("#account-name").fill(name);
       await adder.locator("#account-type").selectOption(type);
       await adder.locator("#account-currency").selectOption(currency);
       await adder.locator("#account-opening").fill(opening);
       await adder.getByRole("button", { name: A.add, exact: true }).click();
     };
     const row = (name: string) => page.getByTestId("account-row").filter({ hasText: name });
     await add(box, "cash", "EGP", "1000");
     await expect(row(box)).toHaveCount(1);
     await expect(row(box)).toContainText("1,000.00");
     await expectInSight(row(box).getByRole("cell").last());
     await add(bank, "bank", "SAR", "");
     await expect(row(bank)).toHaveCount(1);
     // The same name, whatever its case, is refused with its reason, and nothing is added.
     await add(box.toUpperCase(), "cash", "EGP", "5");
     await expect(writeError(page)).toHaveText(en.Crm.write.error.nameTaken);
     expect(count(`select count(*) from public.financial_accounts where lower(name) = lower('${box}')`)).toBe(1);
     await expectAccessible(page);

     // A rate from pounds to riyals. It is only ever added, never changed.
     const source = unique("Bank sheet");
     const rate = page.getByRole("form", { name: A.addRate });
     await rate.locator("#rate-from").selectOption("EGP");
     await rate.locator("#rate-to").selectOption("SAR");
     await rate.locator("#rate-rate").fill("0.07");
     await rate.locator("#rate-source").fill(source);
     await rate.getByRole("button", { name: A.addRate, exact: true }).click();
     await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: source })).toHaveCount(1);

     const boxId = sql(`select id from public.financial_accounts where name = '${box}'`);
     const bankId = sql(`select id from public.financial_accounts where name = '${bank}'`);
     const rateId = sql(`select id from public.exchange_rates where source_note = '${source}'`);
     const pay = page.getByRole("form", { name: P.new });
     const paySupplier = async (amount: string, account: string | null) => {
       await page.goto("/en/app/supplier-payments/new");
       await pay.locator("#supplierId").selectOption(supplierId);
       await pay.locator("#amount").fill(amount);
       await pay.locator("#method").selectOption("cash");
       const ref = unique("MA").replace(/\s+/g, "-");
       await pay.locator("#reference").fill(ref);
       if (account) await pay.locator("#accountId").selectOption(account);
       if (account === bankId) await pay.locator("#rateId").selectOption(rateId);
       await pay.getByRole("button", { name: P.create, exact: true }).click();
       await expect(page).toHaveURL(/\/en\/app\/supplier-payments$/);
       await expect(page.getByTestId("supplier-payment-row").filter({ hasText: ref })).toHaveCount(1);
       return ref;
     };
     const balance = (id: string) => sql(`select round(opening_balance - coalesce((select sum(account_amount) from public.payments where financial_account_id = a.id), 0), 2) from public.financial_accounts a where id = '${id}'`);
     await paySupplier("350", boxId);
     await paySupplier("100", bankId);
     const loose = await paySupplier("120", null);
     expect([balance(boxId), balance(bankId)]).toEqual(["650.00", "-7.00"]);

     await page.goto("/en/app/cash/accounts");
     await expect(row(box)).toContainText("650.00");
     await expect(row(bank)).toContainText("7.00");

     // The payment that named no account is listed apart, and its account can be named afterwards, once.
     await page.getByTestId("account-loose").getByRole("link", { name: A.looseOpen }).click();
     await expect(page.getByRole("heading", { level: 1, name: A.looseTitle })).toBeVisible();
     const line = page.getByTestId("account-line").filter({ hasText: loose });
     await expect(line).toHaveCount(1);
     await line.getByRole("link").click();
     const placer = page.getByRole("form", { name: A.place });
     await placer.locator("#accountId").selectOption(boxId);
     const place = placer.getByRole("button", { name: A.place, exact: true });
     // Corrected by someone else after the form opened, into money coming in or into another amount, currency or day: refused each time.
     const isNow = (direction: string, supplier: string | null, customer: string | null, amount: number, currency: string, days = 0) => {
       const party = (id: string | null) => (id ? `'${id}'` : "null");
       return sql(
         `update public.payments set payment_direction_code = '${direction}', supplier_id = ${party(supplier)}, customer_id = ${party(customer)}, amount = ${amount}, currency_code = '${currency}', paid_at = created_at - interval '${days} days' where reference_number = '${loose}' returning coalesce(financial_account_id::text, 'none')`,
       );
     };
     const corrected: Parameters<typeof isNow>[] = [
       ["customer_payment", null, buyers[0], 120, "EGP"],
       ["supplier_payment", supplierId, null, 121, "EGP"],
       ["supplier_payment", supplierId, null, 120, "SAR"],
       ["supplier_payment", supplierId, null, 120, "EGP", 1],
     ];
     for (const change of corrected) {
       expect(isNow(...change)).toContain("none");
       await place.click();
       await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
       await expect(place).toBeEnabled();
       expect(sql(`select coalesce(financial_account_id::text, 'none') from public.payments where reference_number = '${loose}'`)).toBe("none");
       expect(isNow("supplier_payment", supplierId, null, 120, "EGP")).toContain("none");
       await page.reload();
       await placer.locator("#accountId").selectOption(boxId);
     }
     // An account already named is left alone, even by a press that carries the payment's newest save.
     const named = (accountId: string | null) =>
       sql(`update public.payments set financial_account_id = ${accountId ? `'${accountId}'` : "null"} where reference_number = '${loose}' returning to_json(updated_at) #>> '{}'`).split("\n")[0];
     const newest = named(boxId);
     await placer.locator('input[name="seen"]').evaluate((field: HTMLInputElement, value) => { field.value = value; }, newest);
     await place.click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(sql(`select to_json(updated_at) #>> '{}' from public.payments where reference_number = '${loose}'`)).toBe(newest);
     named(null);
     await page.reload();
     await placer.locator("#accountId").selectOption(boxId);
     await place.click();
     await expect(page).toHaveURL(new RegExp(`/en/app/cash/accounts/${boxId}$`));
     expect(balance(boxId)).toBe("530.00");
     await page.goto("/en/app/cash/accounts/none");
     await expect(page.getByRole("heading", { level: 1, name: A.looseTitle })).toBeVisible();
     await expect(line).toHaveCount(0);

     // The account's own page: what was there before, each movement, and the balance after each one.
     await page.goto(`/en/app/cash/accounts/${boxId}`);
     await expect(page.getByRole("heading", { level: 1, name: box })).toBeVisible();
     await expectInSight(page.getByTestId("account-line").filter({ hasText: loose }).getByRole("cell", { name: /530\.00/ }));
     await expect(page.getByTestId("account-line")).toHaveCount(3);
     await expect(page.locator('[data-testid="account-line"][data-kind="opening"]')).toContainText("1,000.00");
     await expectAccessible(page);
     const file = await page.request.get(`/en/app/cash/accounts/${boxId}/export`);
     expect(file.status()).toBe(200);
     expect(await file.text()).toContain(loose);

     // The box is counted: each line found is ticked, and what the count should say follows the ticks.
     const now = page.getByTestId("statement-now");
     await expect(now).toContainText("1,000.00");
     await page.getByRole("link", { name: A.tickOpen, exact: true }).click();
     await expect(page).toHaveURL(/view=unseen/);
     const ticks = page.getByRole("form", { name: A.tickForm });
     await expect(ticks.getByTestId("unseen-line")).toHaveCount(2);
     await expect(ticks.getByRole("button", { name: A.tickSave, exact: true })).toBeDisabled();
     await ticks.getByRole("checkbox", { name: loose }).check();
     await expect(ticks.getByTestId("statement-after")).toContainText("880.00");
     await ticks.getByRole("button", { name: A.tickAll, exact: true }).click();
     await expect(ticks.getByTestId("statement-after")).toContainText("530.00");
     await expectAccessible(page);
     // Meanwhile the same person marks one of them in a second tab: the first tab's save is refused whole, not in part.
     const marks = () => count(`select count(*) from public.payments where financial_account_id = '${boxId}' and statement_date is not null`);
     const second = await page.context().newPage();
     await second.goto(`/en/app/cash/accounts/${boxId}?view=unseen`);
     const others = second.getByRole("form", { name: A.tickForm });
     await others.getByRole("checkbox", { name: loose }).check();
     await others.getByRole("button", { name: A.tickSave, exact: true }).click();
     await expect(others.getByRole("status")).toHaveText(A.saved);
     await expect(others.getByTestId("unseen-line")).toHaveCount(1);
     await expect(others.getByTestId("statement-after")).toContainText("880.00");
     await second.close();
     await ticks.getByRole("button", { name: A.tickSave, exact: true }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(marks()).toBe(1);
     // Both ticks are still shown, as the total beside them says.
     await expect(ticks.getByRole("checkbox", { checked: true })).toHaveCount(2);
     await expect(ticks.getByTestId("statement-after")).toContainText("530.00");
     await page.reload();
     await expect(ticks.getByTestId("unseen-line")).toHaveCount(1);
     await ticks.getByRole("checkbox").check();
     await ticks.getByRole("button", { name: A.tickSave, exact: true }).click();
     await expect(ticks.getByText(A.allSeen)).toBeVisible();
     await expect(now).toContainText("530.00");
     expect(marks()).toBe(2);
     // Back on the account: each line shows its day, and a mark can be taken off.
     await page.goto(`/en/app/cash/accounts/${boxId}`);
     await expect(now).toContainText(A.allSeen);
     const seen = page.getByTestId("account-line").filter({ hasText: loose });
     await seen.getByRole("button", { name: new RegExp(`^${A.unmark}`) }).click();
     await expect(seen).toContainText(A.notSeen);
     await expectInSight(seen.getByText(A.notSeen).filter({ visible: true }));
     await expect(now).toContainText("650.00");
     expect(marks()).toBe(1);
     await expectAccessible(page);

     // A dated rate whose answer was lost, sent again without its day, asks for another rate: it is not taken for the saved one.
     await page.goto("/en/app/cash/accounts");
     const dated = unique("Dated sheet");
     // One rate per pair and moment in a company, so each run takes its own minute of January.
     const day = new Date(Date.UTC(2026, 0, 2) + Math.floor(Math.random() * 38_880) * 60_000).toISOString().slice(0, 16);
     await rate.locator("#rate-from").selectOption("EGP");
     await rate.locator("#rate-to").selectOption("SAR");
     await rate.locator("#rate-rate").fill("0.06");
     await rate.locator("#rate-at").fill(day);
     await rate.locator("#rate-source").fill(dated);
     const addRate = () => rate.getByRole("button", { name: A.addRate, exact: true }).click();
     await loseAnswer(page, addRate);
     await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
     await rate.locator("#rate-at").fill("");
     await addRate();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
     await rate.locator("#rate-at").fill(day);
     await addRate();
     await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: dated })).toHaveCount(1);
     expect(count(`select count(*) from public.exchange_rates where source_note = '${dated}'`)).toBe(1);

     // A newer rate for the same pair, so the list has a first choice that is not the one picked below.
     const newer = unique("Later sheet");
     await rate.locator("#rate-from").selectOption("EGP");
     await rate.locator("#rate-to").selectOption("SAR");
     await rate.locator("#rate-rate").fill("0.08");
     await rate.locator("#rate-source").fill(newer);
     await rate.getByRole("button", { name: A.addRate, exact: true }).click();
     await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: newer })).toHaveCount(1);
     const bankIs = (open: boolean) => sql(`update public.financial_accounts set is_active = ${open} where id = '${bankId}' returning is_active`);
     const refunds = page.getByRole("form", { name: R.moves });
     const approved = async (customer: string) => {
       const asked = await api(request, await tokenOf(page.context())).rpc("record_refund", { p_customer_id: customer, p_amount: 50, p_currency_code: "EGP", p_refund_reason_code: "other" });
       expect(asked.status(), await asked.text()).toBe(200);
       const id = (await asked.json()) as string;
       await page.goto(`/en/app/refunds/${id}`);
       await refunds.getByRole("button", { name: R.move.approved, exact: true }).click();
       await expect(refunds.getByRole("button", { name: R.move.completed, exact: true })).toBeVisible();
       return id;
     };
     const paidFrom = (id: string) => sql(`select refund_status_code || ' ' || financial_account_id || ' ' || account_amount::numeric(12, 2) from public.refunds where id = '${id}'`);

     // A payment or a refund refused once keeps the account and the rate picked: neither falls back to the first in its list.
     await page.goto("/en/app/supplier-payments/new");
     await pay.locator("#supplierId").selectOption(supplierId);
     await pay.locator("#amount").fill("10");
     await pay.locator("#method").selectOption("cash");
     const kept = async (form: typeof pay, button: string) => {
       await form.locator("#accountId").selectOption(bankId);
       await form.locator("#rateId").selectOption(rateId);
       bankIs(false);
       await form.getByRole("button", { name: button, exact: true }).click();
       await expect(writeError(page)).toHaveText(en.Crm.write.error.accountOff);
       bankIs(true);
       await expect(form.locator("#accountId")).toHaveValue(bankId);
       await expect(form.locator("#rateId")).toHaveValue(rateId);
       await form.getByRole("button", { name: button, exact: true }).click();
     };
     await kept(pay, P.create);
     await expect(page).toHaveURL(/\/en\/app\/supplier-payments$/);
     expect(sql(`select account_amount::numeric(12, 2) from public.payments where financial_account_id = '${bankId}' and amount = 10`)).toBe("0.70");
     const first = await approved(buyers[0]);
     // Its amount was corrected after the page opened: the press pays out nothing, and the page has to be read again.
     const amountIs = (amount: number) => sql(`update public.refunds set amount = ${amount} where id = '${first}' returning refund_status_code || ' ' || coalesce(financial_account_id::text, 'none')`);
     expect(amountIs(55)).toContain("approved none");
     await refunds.locator("#accountId").selectOption(boxId);
     await refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(amountIs(50)).toContain("approved none");
     await page.reload();
     await kept(refunds, R.move.completed);
     await expect(refunds).toHaveCount(0);
     expect(paidFrom(first)).toBe(`completed ${bankId} 3.50`);
     await expect(page.getByRole("main")).toContainText(bank);

     // Two tabs pay the same refund out of two accounts: one does, and the other is told so instead of being shown a success.
     const twice = await approved(buyers[1]);
     const later = await page.context().newPage();
     await later.goto(`/en/app/refunds/${twice}`);
     await later.getByRole("form", { name: R.moves }).locator("#accountId").selectOption(bankId);
     await refunds.locator("#accountId").selectOption(boxId);
     await refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
     await expect(refunds).toHaveCount(0);
     await later.getByRole("form", { name: R.moves }).getByRole("button", { name: R.move.completed, exact: true }).click();
     await expect(writeError(later)).toHaveText(en.Crm.write.error.stale);
     await later.reload();
     await expect(later.getByRole("main")).toContainText(box);
     await later.close();
     expect(paidFrom(twice)).toBe(`completed ${boxId} 50.00`);

     // The answer to a payout was lost: the same press again finds it done. A colleague's payout of a corrected amount is not that one.
     const payOut = () => refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
     const lost = await approved(buyers[0]);
     await refunds.locator("#accountId").selectOption(boxId);
     await loseAnswer(page, payOut);
     await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
     await payOut();
     await expect(refunds).toHaveCount(0);
     expect(paidFrom(lost)).toBe(`completed ${boxId} 50.00`);
     const other = await approved(buyers[1]);
     await refunds.locator("#accountId").selectOption(boxId);
     sql(`update public.refunds set amount = 55 where id = '${other}'`);
     const paid = await api(request, await tokenOf(page.context())).rpc("advance_refund", { p_refund_id: other, p_to_status: "completed", p_financial_account_id: boxId });
     expect(paid.status(), await paid.text()).toBe(200);
     await payOut();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(paidFrom(other)).toBe(`completed ${boxId} 55.00`);

     // A switched-off account keeps its history and is no longer offered for new money.
     await page.goto(`/en/app/cash/accounts/${bankId}`);
     await page.getByRole("form", { name: A.change }).getByRole("button", { name: A.switchOff, exact: true }).click();
     await expect(page.getByRole("button", { name: A.switchOn, exact: true })).toBeVisible();
     await page.goto("/en/app/supplier-payments/new");
     await expect(pay.locator(`#accountId option[value="${boxId}"]`)).toHaveCount(1);
     await expect(pay.locator(`#accountId option[value="${bankId}"]`)).toHaveCount(0);

     await page.goto(`/ar/app/cash/accounts/${boxId}`);
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(page.getByTestId("account-line").filter({ hasText: loose })).toContainText(ar.Accounts.kind.supplier_payment);
     await expectAccessible(page);

     // Neither a seller of the same company nor an employee of another one sees the account. Both only read.
     for (const who of ["seller", "other"] as const) {
       const context = await browser.newContext();
       const reader = await context.newPage();
       await as(reader, who);
       await reader.goto(`/en/app/cash/accounts/${boxId}`);
       await expect(reader.getByText(A.noKey)).toBeVisible();
       await expect(reader.getByText(box)).toHaveCount(0);
       await context.close();
     }
   });
   ```

   The resulting file's Git blob is a4f9a3726061a04ccdfb4a63237c5b34a6280241.

19. Check whether `apps/web/e2e/quotation-correction.spec.ts` contains `import { expect, type Page, test } from "./fixtures";`; if so record Already Applied when its Git blob is b76c220056146d6956817e987503727853f8cc4e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the line correction), and change nothing else:

   ```text
   import { expect, type Page, test } from "./fixtures";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { as, capture, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible } from "./support";

   // V1 step 4: a wrong line of a draft quotation is corrected in place or taken off (correct_quotation_item). The database
   // decides; the test checks what the seller sees, that the total follows, and that what the line said before is kept.
   const Q = en.Quotations;
   const field = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
   const itemsOf = (id: string) => count(`select count(*) from public.quotation_items where quotation_id = '${id}'`);
   const corrections = (id: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = 'quotation_line_corrected'`);
   const row = (page: Page, text: string) => page.getByTestId("quotation-item").filter({ hasText: text });
   const correct = (page: Page, text: string) => row(page, text).getByRole("link", { name: /^Correct: / });
   const form = (page: Page) => page.getByRole("form", { name: /^Correct: / });

   /** A draft for a new customer: three nights at 1,250.50 and two visas at 900. */
   async function draft(db: ReturnType<typeof api>) {
     const customer = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Nadia Fouad"), p_branch_id: SINAI.branch });
     expect(customer.status()).toBe(200);
     const made = await db.rpc("create_quotation", { p_customer_id: await customer.json(), p_currency_code: "EGP" });
     expect(made.status()).toBe(200);
     const id: string = await made.json();
     const lines = [
       { p_service_type_code: "hotel", p_quantity: 3, p_unit_price: 1250.5, p_description: "Three nights in Dahab" },
       { p_service_type_code: "visa", p_quantity: 2, p_unit_price: 900, p_description: "Two visas" },
     ];
     for (const line of lines) expect((await db.rpc("add_quotation_item", { p_quotation_id: id, ...line })).status()).toBe(200);
     return id;
   }
   const lineOf = (id: string, text: string) => sql(`select id from public.quotation_items where quotation_id = '${id}' and description = '${text}'`);

   test("a seller corrects a line of a draft and takes another off; the total follows and the old line is kept", async ({ page, request }) => {
     test.setTimeout(90_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await draft(db);
     expect(Number(field(id, "total_amount"))).toBe(5551.5);

     // The line opens filled in, in place of the form that adds one.
     await page.goto(`/en/app/quotations/${id}`);
     await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
     await correct(page, "Three nights in Dahab").click();
     await expect(form(page)).toBeVisible();
     await expect(page.getByRole("form", { name: Q.addItem })).toHaveCount(0);
     await expect(form(page).locator("#quantity")).toHaveValue("3");
     await expect(form(page).locator("#unitPrice")).toHaveValue("1250.5");
     await expect(form(page).locator("#description")).toHaveValue("Three nights in Dahab");
     await expectAccessible(page);

     // Corrected, its post sent twice: one change, one event with the line as it was, and the database's total.
     await form(page).locator("#quantity").fill("2");
     await form(page).locator("#unitPrice").fill("1000");
     await form(page).locator("#description").fill("Two nights in Dahab");
     const save = await capture(page, () => form(page).getByRole("button", { name: Q.correctSave }).click());
     for (let i = 0; i < 2; i++) expect((await save(page.request)).status()).toBeLessThan(400);
     expect(itemsOf(id)).toBe(2);
     expect(Number(field(id, "total_amount"))).toBe(3800);
     expect(corrections(id)).toBe(1);
     const was = `select (payload->'before'->>'quantity')::numeric::int || '|' || (payload->'before'->>'unit_price')::numeric(12,2) || '|' || (payload->'before'->>'description')`;
     expect(sql(`${was} from public.events where entity_id = '${id}' and event_type_code = 'quotation_line_corrected'`)).toBe("3|1250.50|Three nights in Dahab");

     // Taken off with one press, back on the quotation with the form that adds a line.
     await page.goto(`/en/app/quotations/${id}`);
     await correct(page, "Two visas").click();
     await form(page).getByRole("button", { name: Q.correctRemove }).click();
     await expect(row(page, "Two visas")).toHaveCount(0);
     await expect(page).toHaveURL(new RegExp(`/en/app/quotations/${id}$`));
     await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
     expect(itemsOf(id)).toBe(1);
     expect(Number(field(id, "total_amount"))).toBe(2000);
     expect(corrections(id)).toBe(2);

     // Leaving it as it is writes nothing; printing drops the links.
     await correct(page, "Two nights in Dahab").click();
     await form(page).getByRole("link", { name: Q.correctLeave }).click();
     await expect(form(page)).toHaveCount(0);
     expect(corrections(id)).toBe(2);
     await page.emulateMedia({ media: "print" });
     await expect(correct(page, "Two nights in Dahab")).toBeHidden();
     await expect(row(page, "Two nights in Dahab")).toBeVisible();
   });

   test("a sent quotation keeps its lines, also for a page left open; rejected and reopened, it is priced again", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await draft(db);
     const line = lineOf(id, "Two visas");

     // The page was open on the line when the quotation went out.
     await page.goto(`/en/app/quotations/${id}?line=${line}`);
     await expect(form(page)).toBeVisible();
     expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "sent" })).status()).toBe(200);
     await form(page).locator("#unitPrice").fill("1");
     await form(page).getByRole("button", { name: Q.correctSave }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(Number(field(id, "total_amount"))).toBe(5551.5);

     // Sent, it offers no correction, from its own address or straight at the database.
     await page.goto(`/en/app/quotations/${id}?line=${line}`);
     await expect(page.getByText(Q.itemsDraftOnly)).toBeVisible();
     await expect(form(page)).toHaveCount(0);
     await expect(page.getByRole("link", { name: /^Correct: / })).toHaveCount(0);
     for (const quantity of [1, 0]) {
       const refused = await db.rpc("correct_quotation_item", { p_quotation_item_id: line, p_quantity: quantity, p_unit_price: 1 });
       expect(refused.status()).toBeGreaterThanOrEqual(400);
     }
     expect(itemsOf(id)).toBe(2);

     // The customer finds it dear: rejected, reopened, and the same line gets its new price.
     expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "rejected", p_reason: "Too dear" })).status()).toBe(200);
     expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "draft" })).status()).toBe(200);
     await page.goto(`/en/app/quotations/${id}`);
     await correct(page, "Two visas").click();
     await form(page).locator("#unitPrice").fill("750");
     await form(page).getByRole("button", { name: Q.correctSave }).click();
     await expect(form(page)).toHaveCount(0);
     await expect.poll(() => Number(field(id, "total_amount"))).toBe(5251.5);
     expect(corrections(id)).toBe(1);
   });

   test("another company corrects none of a company's lines, a wrong address opens the plain page, and Arabic reads well", async ({ page, browser, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await draft(db);
     const line = lineOf(id, "Three nights in Dahab");

     const otherContext = await browser.newContext();
     const other = await otherContext.newPage();
     await as(other, "other");
     const foreign = api(request, await tokenOf(otherContext));
     await otherContext.close();
     for (const quantity of [1, 0]) {
       const refused = await foreign.rpc("correct_quotation_item", { p_quotation_item_id: line, p_quantity: quantity, p_unit_price: 1 });
       expect(refused.status()).toBeGreaterThanOrEqual(400);
     }
     expect(itemsOf(id)).toBe(2);
     expect(corrections(id)).toBe(0);
     expect(Number(field(id, "total_amount"))).toBe(5551.5);

     await page.goto(`/en/app/quotations/${id}?line=not-a-line`);
     await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
     await expect(form(page)).toHaveCount(0);

     await page.goto(`/ar/app/quotations/${id}?line=${line}`);
     await expect(page.getByRole("button", { name: ar.Quotations.correctSave })).toBeVisible();
     await expect(page.getByRole("button", { name: ar.Quotations.correctRemove })).toBeVisible();
     await expectAccessible(page);
     const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
     expect(wide).toBeLessThanOrEqual(0);
   });
   ```

   The resulting file's Git blob is b76c220056146d6956817e987503727853f8cc4e.

20. Check whether `apps/web/src/app/[locale]/app/cash/accounts/[id]/export/route.ts` contains `import { getTranslations } from "next-intl/server";`; if so record Already Applied when its Git blob is 4ef852b065d837e14b470fd6ee635371c895e5a2, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the export of one account), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { salesPeriod } from "@/lib/crm-params";
   import { csvFile, exportCaller, noExport } from "@/lib/csv-export";
   import { getAccountMovements, getMoneyAccount } from "@/lib/money-accounts";

   /** One account's movements for the page's period as a CSV file: the page's own read, line for line. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/accounts/[id]/export">) {
     const { locale: raw, id } = await params;
     const { locale, keys, query } = await exportCaller(request, raw);
     const t = await getTranslations({ locale, namespace: "Accounts" });
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     const account = id === "none" ? null : await getMoneyAccount(id);
     if (id !== "none" && !account) return noExport(t("noAccount"), 404);
     const period = salesPeriod(query);
     const lines = await getAccountMovements({ id: account?.id ?? null, from: period.firstDate, to: period.lastDate });
     return csvFile(
       `account-${period.firstDate}-${period.lastDate}`,
       [t("name"), t("date"), t("what"), t("who"), t("reference"), t("amount"), t("currency"), t("rate"), t("inAccount"), t("balance"), t("onStatement")],
       lines.map((line) => [
         account?.name ?? t("looseTitle"),
         line.entry_date,
         t.has(`kind.${line.kind}`) ? t(`kind.${line.kind}`) : line.kind,
         line.party_name,
         line.reference,
         line.amount === null ? null : Number(line.amount),
         line.currency_code ?? account?.currency_code ?? null,
         line.rate === null ? null : Number(line.rate),
         line.account_amount === null ? null : Number(line.account_amount),
         line.balance === null ? null : Number(line.balance),
         line.statement_date,
       ]),
     );
   }
   ```

   The resulting file's Git blob is 4ef852b065d837e14b470fd6ee635371c895e5a2.

21. Check whether `apps/web/src/app/[locale]/app/cash/accounts/[id]/page.tsx` contains `import { Landmark } from "lucide-react";`; if so record Already Applied when its Git blob is 79060dd9e00abb4b4c04a496d141c78a78277e7a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the page of one account), and change nothing else:

   ```text
   import { Landmark } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { notFound } from "next/navigation";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, Ltr, money } from "@/components/crm/display";
   import { AccountChangeForm, PlaceMoneyForm, StatementForm, UnmarkForm } from "@/components/crm/money-account-forms";
   import { NUMBER } from "@/components/crm/profit";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import { getLabels } from "@/lib/company-names";
   import { salesPeriod, zonedDay } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { getAccountBalances, getAccountChoices, getAccountMovements, getMoneyAccount, getMoneySeen, getUnseenMovements } from "@/lib/money-accounts";

   /**
    * One account's money for a month or a chosen period: what was in it, every movement with the balance after it. The id
    * `none` lists the money that names no account. financial_account_movements authorises it and does the sums. With
    * `view=unseen` it is the list to tick against the bank or box statement instead.
    */
   export default function AccountPage({ params, searchParams }: PageProps<"/[locale]/app/cash/accounts/[id]">) {
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Account params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Account({
     params,
     searchParams,
   }: {
     params: Promise<{ locale: string; id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
   }) {
     const { locale, id } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [t, crm, format, keys, query] = await Promise.all([
       getTranslations({ locale, namespace: "Accounts" }),
       getLabels(locale),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
     ]);
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={Landmark}>{t("noKey")}</Empty>;
     const loose = id === "none";
     const account = loose ? null : await getMoneyAccount(id);
     if (!loose && !account) notFound();
     const mayMark = Boolean(account) && keys.has("RECORD_PAYMENT");
     const totals = account ? (await getAccountBalances()).find((row) => row.financial_account_id === account.id) : undefined;
     if (account && totals && mayMark && query.view === "unseen") {
       const unseen = await getUnseenMovements(account.id);
       return (
         <>
           <PageHeader icon={Landmark} title={t("tickTitle", { name: account.name })} description={t("tickIntro")}>
             <BackLink href={`/app/cash/accounts/${account.id}`}>{account.name}</BackLink>
           </PageHeader>
           <Surface className="flex flex-col gap-1 p-4">
             <p data-testid="statement-now">
               {t("statementNow")} <span className="font-semibold tabular-nums">{money(format, totals.statement_balance, account.currency_code)}</span>
             </p>
             {totals.unseen > unseen.length ? <p className="text-sm text-muted-foreground">{t("unseenPart", { shown: unseen.length, count: totals.unseen })}</p> : null}
           </Surface>
           <StatementForm
             accountId={account.id}
             currency={account.currency_code}
             balance={Number(totals.statement_balance)}
             today={zonedDay(new Date().toISOString())}
             lines={unseen.map((line) => ({
               id: line.source_id ?? "",
               version: line.line_version ?? "",
               date: line.entry_date,
               kind: line.kind,
               party: line.party_name,
               reference: line.reference,
               amount: line.account_amount === null ? null : Number(line.account_amount),
             }))}
           />
         </>
       );
     }
     const period = salesPeriod(query);
     // Money with no account: the line the caller chose to put right, when they may. When it was last saved is read before the lines, so
     // a change between the two reads is refused at the save, never taken for the line shown.
     const mayPlace = (kind: string) => loose && keys.has(kind.endsWith("refund") ? "RECORD_REFUND" : "RECORD_PAYMENT");
     const [chosenKind = "", chosenId = ""] = typeof query.line === "string" ? query.line.split(".") : [];
     const seenAt = mayPlace(chosenKind) ? await getMoneySeen(chosenKind, chosenId) : null;
     const lines = await getAccountMovements({ id: account?.id ?? null, from: period.firstDate, to: period.lastDate });
     const path = `/app/cash/accounts/${id}`;
     const which = (line: (typeof lines)[number]) => `${line.kind}.${line.source_id}`;
     const open = lines.find((line) => line.source_id && which(line) === query.line && mayPlace(line.kind));
     const choices = open ? await getAccountChoices(open.currency_code) : null;
     const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
     /** Whether the line was found on a statement, and the button that takes the mark off. */
     const seen = (line: (typeof lines)[number]) =>
       line.statement_date ? (
             <span className="flex flex-wrap items-center gap-2 whitespace-nowrap">
               <time dateTime={line.statement_date}>{day(line.statement_date)}</time>
               {account && mayMark ? (
                 <UnmarkForm accountId={account.id} line={{ id: line.source_id ?? "", version: line.line_version ?? "" }} what={`${line.party_name ?? ""} ${money(format, line.account_amount, account.currency_code) ?? ""}`.trim()} />
               ) : null}
             </span>
           ) : line.source_id ? (
             <span className="text-muted-foreground">{t("notSeen")}</span>
           ) : null;

     return (
       <>
         <PageHeader
           icon={Landmark}
           title={account?.name ?? t("looseTitle")}
           description={
             account
               ? [codeLabel(crm, "financialAccountType", account.financial_account_type_code), account.currency_code, account.is_active ? null : t("off")].filter(Boolean).join(" · ")
               : t("looseIntro")
           }
         >
           <BackLink href="/app/cash/accounts">{t("title")}</BackLink>
         </PageHeader>
         {account && totals ? (
           <Surface className="flex flex-wrap items-center justify-between gap-3 p-4">
             <p data-testid="statement-now">
               {t("statementNow")} <span className="font-semibold tabular-nums">{money(format, totals.statement_balance, account.currency_code)}</span>
               <span className="block text-sm text-muted-foreground">{totals.unseen ? t("unseen", { count: totals.unseen }) : t("allSeen")}</span>
             </p>
             {mayMark && totals.unseen ? (
               <Link href={{ pathname: path, query: { view: "unseen" } }} className="underline underline-offset-4" data-print="hide">
                 {t("tickOpen")}
               </Link>
             ) : null}
           </Surface>
         ) : null}
         <SalesPeriod locale={locale} path={path} period={period} place={account?.currency_code} />
         {open && choices ? (
           <PlaceMoneyForm
             key={which(open)}
             kind={open.kind}
             id={open.source_id ?? ""}
             seen={seenAt ?? ""}
             currency={open.currency_code ?? ""}
             accounts={choices.accounts}
             rates={choices.rates}
           />
         ) : null}
         {lines.length === 0 ? (
           <Empty icon={Landmark}>{t("noMoves")}</Empty>
         ) : (
           <Surface className="overflow-hidden">
             <Table region={account?.name ?? t("looseTitle")}>
               <TableHeader>
                 <TableRow>
                   <TableHead className="hidden sm:table-cell">{t("date")}</TableHead>
                   <TableHead>{t("what")}</TableHead>
                   <TableHead className="hidden sm:table-cell">{t("who")}</TableHead>
                   <TableHead className={NUMBER}>{t("amount")}</TableHead>
                   {account ? <TableHead className={NUMBER}>{t("balance")}</TableHead> : <TableHead data-print="hide">{t("account")}</TableHead>}
                   {account ? <TableHead className="hidden sm:table-cell">{t("onStatement")}</TableHead> : null}
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {lines.map((line) => (
                   <TableRow key={line.line_no} data-testid="account-line" data-kind={line.kind} className={line.kind === "opening" ? "bg-muted/50 font-semibold" : undefined}>
                     <TableCell className="hidden sm:table-cell">
                       <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                     </TableCell>
                     <TableCell className="whitespace-normal">
                       {line.kind === "customer_refund" && line.source_id ? (
                         <Link href={`/app/refunds/${line.source_id}`} className="underline underline-offset-4">
                           {t("kind.customer_refund")}
                         </Link>
                       ) : t.has(`kind.${line.kind}`) ? (
                         t(`kind.${line.kind}`)
                       ) : (
                         line.kind
                       )}
                       {line.reference ? (
                         <span className="block break-all text-muted-foreground max-sm:text-xs sm:ms-2 sm:inline">
                           <Ltr>{line.reference}</Ltr>
                         </span>
                       ) : null}
                       <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                         {line.party_name ? (
                           <span className="block">
                             <bdi>{line.party_name}</bdi>
                           </span>
                         ) : null}
                         <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                         {account && line.source_id ? (
                           <span className="block">
                             {t("onStatement")}: {seen(line)}
                           </span>
                         ) : null}
                       </span>
                     </TableCell>
                     <TableCell className="hidden sm:table-cell whitespace-normal">
                       <bdi>{line.party_name}</bdi>
                     </TableCell>
                     <TableCell className={NUMBER}>
                       {money(format, line.account_amount ?? line.amount, account?.currency_code ?? line.currency_code)}
                       {line.rate ? (
                         <span className="block text-xs text-muted-foreground">
                           {money(format, line.amount, line.currency_code)} <Ltr>{`× ${line.rate}`}</Ltr>
                         </span>
                       ) : null}
                     </TableCell>
                     {account ? (
                       <TableCell className={`${NUMBER} font-semibold`}>{money(format, line.balance, account.currency_code)}</TableCell>
                     ) : (
                       <TableCell data-print="hide">
                         {mayPlace(line.kind) ? (
                           <Link
                             href={{ pathname: path, query: { from: period.firstDate, to: period.lastDate, line: which(line) } }}
                             aria-label={`${t("place")}: ${line.party_name ?? ""} ${money(format, line.amount, line.currency_code) ?? ""}`}
                             className="underline underline-offset-4"
                           >
                             {t("place")}
                           </Link>
                         ) : null}
                       </TableCell>
                     )}
                     {account ? <TableCell className="hidden sm:table-cell">{seen(line)}</TableCell> : null}
                   </TableRow>
                 ))}
               </TableBody>
             </Table>
           </Surface>
         )}
         {account && keys.has("CREATE_JOURNAL_ENTRY") ? (
           <AccountChangeForm key={`${account.name}-${account.is_active}`} id={account.id} name={account.name} active={account.is_active} />
         ) : null}
       </>
     );
   }
   ```

   The resulting file's Git blob is 79060dd9e00abb4b4c04a496d141c78a78277e7a.

22. Check whether `apps/web/src/app/[locale]/app/cash/accounts/page.tsx` contains `import { ArrowLeftRight, Landmark } from "lucide-react";`; if so record Already Applied when its Git blob is 0b59da80610ff22a568dd6bf38c0f99edd8adfff, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the accounts page), and change nothing else:

   ```text
   import { ArrowLeftRight, Landmark } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, Ltr, money, Section } from "@/components/crm/display";
   import { AccountForm, RateForm } from "@/components/crm/money-account-forms";
   import { NUMBER } from "@/components/crm/profit";
   import { Badge } from "@/components/ui/badge";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import { getLabels } from "@/lib/company-names";
   import { getTenantCurrency } from "@/lib/crm";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   import { getAccountBalances, getCurrencyCodes, getExchangeRates } from "@/lib/money-accounts";

   const TYPES = ["cash", "bank"];

   /** The company's cash boxes and bank accounts with what is in each, and the exchange rates it recorded. */
   export default function AccountsPage({ params }: PageProps<"/[locale]/app/cash/accounts">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Accounts locale={locale} />
         </Suspense>
       </Page>
     );
   }

   async function Accounts({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [t, crm, format, keys] = await Promise.all([getTranslations({ locale, namespace: "Accounts" }), getLabels(locale), getFormatter({ locale }), getPermissionKeys()]);
     const header = (
       <PageHeader icon={Landmark} title={t("title")} description={t("intro")}>
         <BackLink href="/app/cash">{t("cash")}</BackLink>
       </PageHeader>
     );
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           {header}
           <Empty icon={Landmark}>{t("noKey")}</Empty>
         </>
       );
     }
     const [rows, rates, currencies, currency] = await Promise.all([getAccountBalances(), getExchangeRates(), getCurrencyCodes(), getTenantCurrency()]);
     const accounts = rows.filter((row) => row.financial_account_id);
     const loose = rows.filter((row) => !row.financial_account_id);
     return (
       <>
         {header}
         {accounts.length === 0 ? (
           <Empty icon={Landmark}>{t("empty")}</Empty>
         ) : (
           <Surface className="overflow-hidden">
             <Table aria-label={t("title")}>
               <TableHeader>
                 <TableRow>
                   <TableHead>{t("name")}</TableHead>
                   <TableHead className="hidden sm:table-cell">{t("type")}</TableHead>
                   <TableHead className={`${NUMBER} hidden sm:table-cell`}>{t("in")}</TableHead>
                   <TableHead className={`${NUMBER} hidden sm:table-cell`}>{t("out")}</TableHead>
                   <TableHead className={NUMBER}>{t("balance")}</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {accounts.map((row) => (
                   <TableRow key={row.financial_account_id} data-testid="account-row">
                     <TableCell className="whitespace-normal">
                       <Link href={`/app/cash/accounts/${row.financial_account_id}`} className="font-medium underline underline-offset-4">
                         <bdi>{row.name}</bdi>
                       </Link>
                       {row.is_active ? null : (
                         <Badge variant="outline" className="ms-2">
                           {t("off")}
                         </Badge>
                       )}
                     </TableCell>
                     <TableCell className="hidden sm:table-cell">{codeLabel(crm, "financialAccountType", row.financial_account_type_code)}</TableCell>
                     <TableCell className={`${NUMBER} hidden sm:table-cell`}>{money(format, row.money_in, row.currency_code)}</TableCell>
                     <TableCell className={`${NUMBER} hidden sm:table-cell`}>{money(format, row.money_out, row.currency_code)}</TableCell>
                     <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.balance, row.currency_code)}</TableCell>
                   </TableRow>
                 ))}
               </TableBody>
             </Table>
           </Surface>
         )}
         {loose.length ? (
           <p className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300" data-testid="account-loose">
             {t("loose", { count: loose.reduce((sum, row) => sum + row.movements, 0) })}{" "}
             <Link href="/app/cash/accounts/none" className="underline underline-offset-4">
               {t("looseOpen")}
             </Link>
           </p>
         ) : null}
         {keys.has("CREATE_JOURNAL_ENTRY") ? (
           <Section id="add" title={t("add")}>
             <AccountForm key={accounts.length} types={TYPES} currencies={currencies} currency={currency} />
           </Section>
         ) : null}
         <Section id="rates" title={t("rates")}>
           <p className="text-sm text-muted-foreground">{t("ratesIntro")}</p>
           {rates.length === 0 ? (
             <Empty icon={ArrowLeftRight}>{t("noRates")}</Empty>
           ) : (
             <ul className="divide-y" data-testid="rate-list" aria-label={t("rates")}>
               {rates.map((rate) => (
                 <li key={rate.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2 text-sm">
                   <span className="font-medium">
                     <Ltr>{`1 ${rate.from_currency_code} = ${rate.rate} ${rate.to_currency_code}`}</Ltr>
                   </span>
                   <time dateTime={rate.effective_at} className="text-muted-foreground">
                     {format.dateTime(new Date(rate.effective_at), { dateStyle: "medium", timeStyle: "short" })}
                   </time>
                   <span className="text-muted-foreground">
                     <bdi>{[rate.source_note, rate.setter?.full_name].filter(Boolean).join(" · ")}</bdi>
                   </span>
                 </li>
               ))}
             </ul>
           )}
           {keys.has("SET_EXCHANGE_RATE") ? <RateForm key={rates[0]?.id ?? "first"} currencies={currencies} idempotencyKey={crypto.randomUUID()} /> : null}
         </Section>
       </>
     );
   }
   ```

   The resulting file's Git blob is 0b59da80610ff22a568dd6bf38c0f99edd8adfff.

23. Check whether `apps/web/src/app/[locale]/app/cash/expenses/export/route.ts` contains `import { getTranslations } from "next-intl/server";`; if so record Already Applied when its Git blob is 2c851dddec9b4216cdb7247fe9072739cf0fae63, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the export of the expenses), and change nothing else:

   ```text
   import { getTranslations } from "next-intl/server";
   import { codeLabel } from "@/components/crm/display";
   import { getBranchView } from "@/lib/branch-view";
   import { getLabels } from "@/lib/company-names";
   import { salesPeriod } from "@/lib/crm-params";
   import { cairoTime, csvFile, exportCaller, noExport } from "@/lib/csv-export";
   import { listExpenses } from "@/lib/money-accounts";

   /** The office expenses of the page's period and branch as a CSV file, the cancelled ones with their reason. */
   export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/cash/expenses/export">) {
     const { locale, keys, query } = await exportCaller(request, (await params).locale);
     const [t, crm] = await Promise.all([getTranslations({ locale, namespace: "Expenses" }), getLabels(locale)]);
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return noExport(t("noKey"));
     const period = salesPeriod(query);
     const rows = await listExpenses({ from: period.from, to: period.to, branch: (await getBranchView())?.id });
     return csvFile(
       `expenses-${period.firstDate}-${period.lastDate}`,
       [t("date"), t("category"), t("amount"), t("currency"), t("paidTo"), t("commissionOf"), t("reference"), t("note"), t("branch"), t("account"), t("recordedBy"), t("cancelledFor")],
       rows.map((row) => [
         cairoTime(row.paid_at),
         codeLabel(crm, "expenseCategory", row.expense_category_code),
         Number(row.amount),
         row.currency_code,
         row.paid_to,
         row.commission_month?.slice(0, 7) ?? null,
         row.reference_number,
         row.note,
         row.branch?.name ?? t("wholeCompany"),
         row.account?.name ?? null,
         row.author?.full_name ?? null,
         row.cancel_reason,
       ]),
     );
   }
   ```

   The resulting file's Git blob is 2c851dddec9b4216cdb7247fe9072739cf0fae63.

24. Check whether `apps/web/src/app/[locale]/app/cash/expenses/new/page.tsx` contains `import { getTranslations, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 82461377c0a298fbe9d6870eb2f68d42c18ccb9b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the new expense page), and change nothing else:

   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty } from "@/components/crm/display";
   import { ExpenseForm } from "@/components/crm/expense-forms";
   import { getBranchView } from "@/lib/branch-view";
   import { getLabels } from "@/lib/company-names";
   import { getFinanceOptions, listBranches } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";
   import { getAccountChoices, getCurrencyCodes } from "@/lib/money-accounts";

   /** An expense that belongs to no customer, supplier or booking (RECORD_PAYMENT). A supplier is paid as a supplier payment. */
   export default function NewExpensePage({ params }: PageProps<"/[locale]/app/cash/expenses/new">) {
     return (
       <Page accent="finance" width="narrow">
         <Suspense fallback={<Busy className="h-96 surface" />}>
           <NewExpense params={params} />
         </Suspense>
       </Page>
     );
   }

   async function NewExpense({ params }: { params: Promise<{ locale: string }> }) {
     const { locale } = await params;
     setRequestLocale(locale);
     await requireStaff(locale);
     const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Expenses" }), getLabels(locale)]);
     const header = (
       <PageHeader title={t("new")} description={t("newIntro")}>
         <BackLink href="/app/cash/expenses">{t("title")}</BackLink>
       </PageHeader>
     );
     if (!options.mayPay) {
       return (
         <>
           {header}
           <Empty>{crm("write.error.denied")}</Empty>
         </>
       );
     }
     const [money, currencies, all, view] = await Promise.all([getAccountChoices(null, true), getCurrencyCodes(), listBranches(), getBranchView()]);
     const branches = all.filter((branch) => branch.is_active).map(({ id, name }) => ({ id, name }));
     // One expense per form, however often it is sent.
     const idempotencyKey = crypto.randomUUID();
     return (
       <>
         {header}
         <ExpenseForm
           key={idempotencyKey}
           idempotencyKey={idempotencyKey}
           categories={options.expenseCategories.filter((code) => code !== "commission")}
           currencies={currencies}
           currency={options.currency ?? ""}
           branches={branches}
           branch={view?.id ?? (branches.length === 1 ? branches[0].id : "")}
           money={money}
         />
       </>
     );
   }
   ```

   The resulting file's Git blob is 82461377c0a298fbe9d6870eb2f68d42c18ccb9b.

25. Check whether `apps/web/src/app/[locale]/app/cash/expenses/page.tsx` contains `import { Plus, ReceiptText } from "lucide-react";`; if so record Already Applied when its Git blob is b893bc4d4f25f72a4d94c5a0a8e3a1890ea05490, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the expenses page), and change nothing else:

   ```text
   import { Plus, ReceiptText } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty, Ltr, money } from "@/components/crm/display";
   import { CancelExpenseForm } from "@/components/crm/expense-forms";
   import { NUMBER, TotalCards } from "@/components/crm/profit";
   import { SalesPeriod } from "@/components/crm/sales-period";
   import { Button } from "@/components/ui/button";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import { getBranchView } from "@/lib/branch-view";
   import { getLabels } from "@/lib/company-names";
   import { salesPeriod } from "@/lib/crm-params";
   import { getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
   import { listExpenses } from "@/lib/money-accounts";
   import { expenseTotals } from "@/lib/sales";

   const PATH = "/app/cash/expenses";

   /**
    * What the company spent in a month or a chosen period that belongs to no customer, supplier or booking, with the totals
    * by category. A cancelled expense stays in the list with its reason and is not counted.
    */
   export default function ExpensesPage({ params, searchParams }: PageProps<"/[locale]/app/cash/expenses">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Expenses locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Expenses({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, crm, format, keys, query, branch, staff] = await Promise.all([
       getTranslations({ locale, namespace: "Expenses" }),
       getLabels(locale),
       getFormatter({ locale }),
       getPermissionKeys(),
       searchParams,
       getBranchView(),
       getStaff(),
     ]);
     const mayRecord = keys.has("RECORD_PAYMENT");
     const header = (
       <PageHeader
         icon={ReceiptText}
         title={t("title")}
         description={t("intro")}
         actions={
           mayRecord ? (
             <Button asChild data-print="hide">
               <Link href={`${PATH}/new`}>
                 <Plus aria-hidden />
                 {t("new")}
               </Link>
             </Button>
           ) : null
         }
       >
         <BackLink href="/app/cash">{t("cash")}</BackLink>
       </PageHeader>
     );
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           {header}
           <Empty icon={ReceiptText}>{t("noKey")}</Empty>
         </>
       );
     }
     const period = salesPeriod(query);
     const rows = await listExpenses({ from: period.from, to: period.to, branch: branch?.id });
     const counted = rows.filter((row) => !row.cancelled_at);
     // Nobody cancels their own commission; the database refuses it too.
     const mayCancel = (row: (typeof rows)[number]) => !row.cancelled_at && row.commission_user_id !== staff?.id;
     const open = mayRecord ? rows.find((row) => row.id === query.cancel && mayCancel(row)) : undefined;
     const category = (code: string) => codeLabel(crm, "expenseCategory", code);
     return (
       <>
         {header}
         <SalesPeriod locale={locale} path={PATH} period={period} place={branch?.name} />
         {open ? <CancelExpenseForm key={open.id} id={open.id} what={`${category(open.expense_category_code)} · ${money(format, open.amount, open.currency_code)}`} /> : null}
         {rows.length === 0 ? (
           <Empty icon={ReceiptText}>{t("empty")}</Empty>
         ) : (
           <>
             <TotalCards
               testid="expense-totals"
               cards={expenseTotals(counted).map(({ currency, total, categories }) => ({
                 currency,
                 title: t("spentIn", { currency }),
                 figures: [
                   ["total", t("total"), money(format, total, currency)],
                   ...categories.map(({ code, amount }) => [code, category(code) ?? code, money(format, amount, currency)] as const),
                 ],
               }))}
             />
             <Surface className="overflow-hidden">
               <Table region={t("title")}>
                 <TableHeader>
                   <TableRow>
                     <TableHead className="hidden sm:table-cell">{t("date")}</TableHead>
                     <TableHead>{t("what")}</TableHead>
                     <TableHead className="hidden sm:table-cell">{t("from")}</TableHead>
                     <TableHead className={NUMBER}>{t("amount")}</TableHead>
                     {mayRecord ? (
                       <TableHead data-print="hide">
                         <span className="sr-only">{t("cancelRow")}</span>
                       </TableHead>
                     ) : null}
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {rows.map((row) => (
                     <TableRow key={row.id} data-testid="expense" data-cancelled={Boolean(row.cancelled_at)} className={row.cancelled_at ? "text-muted-foreground" : undefined}>
                       <TableCell className="hidden sm:table-cell">
                         <time dateTime={row.paid_at}>{format.dateTime(new Date(row.paid_at), { dateStyle: "medium" })}</time>
                       </TableCell>
                       <TableCell className="whitespace-normal">
                         <span className="font-medium">{category(row.expense_category_code)}</span>
                         {row.commission_month ? (
                           <span className="block text-xs text-muted-foreground">
                             {t("commissionMonth", {
                               month: format.dateTime(new Date(`${row.commission_month}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" }),
                             })}
                           </span>
                         ) : null}
                         {row.paid_to ? (
                           <span className="block">
                             <bdi>{row.paid_to}</bdi>
                           </span>
                         ) : null}
                         {row.reference_number ? (
                           <span className="block text-xs text-muted-foreground">
                             <Ltr>{row.reference_number}</Ltr>
                           </span>
                         ) : null}
                         {row.note ? (
                           <span className="block text-xs break-words whitespace-normal text-muted-foreground">
                             <bdi>{row.note}</bdi>
                           </span>
                         ) : null}
                         {row.cancelled_at ? (
                           <span className="block text-xs whitespace-normal">
                             {t("cancelledWhy", { name: row.canceller?.full_name ?? "", reason: row.cancel_reason ?? "" })}
                           </span>
                         ) : null}
                         <span className="block text-xs text-muted-foreground sm:hidden">
                           {row.branch ? <span className="block"><bdi>{row.branch.name}</bdi></span> : null}
                           <span className="block"><bdi>{row.account?.name ?? t("noAccount")}</bdi></span>
                           <time dateTime={row.paid_at}>{format.dateTime(new Date(row.paid_at), { dateStyle: "medium" })}</time>
                         </span>
                       </TableCell>
                       <TableCell className="hidden sm:table-cell">
                         <bdi>{row.branch?.name ?? t("wholeCompany")}</bdi>
                         <span className="block text-xs text-muted-foreground">
                           <bdi>{row.account?.name ?? t("noAccount")}</bdi>
                         </span>
                       </TableCell>
                       <TableCell className={NUMBER}>
                         <span className={row.cancelled_at ? "line-through" : "font-semibold"}>{money(format, row.amount, row.currency_code)}</span>
                         {row.exchange_rate_id ? (
                           <span className="block text-xs text-muted-foreground">{money(format, row.account_amount, row.account_currency_code)}</span>
                         ) : null}
                       </TableCell>
                       {mayRecord ? (
                         <TableCell data-print="hide">
                           {!mayCancel(row) ? null : (
                             <Link
                               href={{ pathname: PATH, query: { from: period.firstDate, to: period.lastDate, cancel: row.id } }}
                               aria-label={`${t("cancelRow")}: ${category(row.expense_category_code)} ${money(format, row.amount, row.currency_code)}`}
                               className="underline underline-offset-4"
                             >
                               {t("cancelRow")}
                             </Link>
                           )}
                         </TableCell>
                       ) : null}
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

   The resulting file's Git blob is b893bc4d4f25f72a4d94c5a0a8e3a1890ea05490.

26. Check whether `apps/web/src/app/[locale]/app/team-sales/commission/page.tsx` contains `import { HandCoins } from "lucide-react";`; if so record Already Applied when its Git blob is 206a7405c69fda7a5cdbcee3e57ccd1053cb5431, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the commission page), and change nothing else:

   ```text
   import { HandCoins } from "lucide-react";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { Empty, money } from "@/components/crm/display";
   import { CommissionForm } from "@/components/crm/expense-forms";
   import { NUMBER, TotalCards } from "@/components/crm/profit";
   import { StepNav } from "@/components/crm/step-nav";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import { listTeamSales } from "@/lib/crm";
   import { calendarMonth } from "@/lib/crm-params";
   import { getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
   import { getAccountChoices, listCommissionPayouts } from "@/lib/money-accounts";
   import { commissionRows, currencyTotals } from "@/lib/sales";

   const PATH = "/app/team-sales/commission";

   /**
    * What each employee's sales of one Cairo month earned them, the same figure as Team sales, beside what was paid for it.
    * Last month opens first. A payout is an office expense of the kind commission (RECORD_PAYMENT, never one's own).
    */
   export default function CommissionPage({ params, searchParams }: PageProps<"/[locale]/app/team-sales/commission">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Page accent="finance">
         <Suspense fallback={<Busy />}>
           <Commission locale={locale} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Commission({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     await requireStaff(locale);
     const [t, s, team, format, keys, staff, query] = await Promise.all([
       getTranslations({ locale, namespace: "Commission" }),
       getTranslations({ locale, namespace: "MySales" }),
       getTranslations({ locale, namespace: "TeamSales" }),
       getFormatter({ locale }),
       getPermissionKeys(),
       getStaff(),
       searchParams,
     ]);
     const header = (
       <PageHeader icon={HandCoins} title={t("title")} description={t("intro")}>
         <BackLink href="/app/team-sales">{team("title")}</BackLink>
       </PageHeader>
     );
     if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
       return (
         <>
           {header}
           <Empty icon={HandCoins}>{team("noKey")}</Empty>
         </>
       );
     }
     const current = calendarMonth(undefined);
     const month = calendarMonth(query.month ?? current.prev ?? undefined);
     const [{ rows: sales, currency }, payouts] = await Promise.all([listTeamSales({ from: month.from, to: month.to }), listCommissionPayouts(month.firstDate)]);
     const rows = commissionRows(sales, payouts, currency ?? "");
     const monthName = format.dateTime(new Date(`${month.firstDate}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });
     const mayPay = (row: (typeof rows)[number]) => keys.has("RECORD_PAYMENT") && !row.paid && row.userId !== staff?.id && month.key <= current.key;
     const open = rows.find((row) => row.userId === query.pay && row.currency === query.currency && mayPay(row));
     const choices = open ? await getAccountChoices(open.currency) : null;
     return (
       <>
         {header}
         <StepNav
           label={s("periods")}
           prev={month.prev ? { href: { pathname: PATH, query: { month: month.prev } }, label: s("prev") } : null}
           next={month.next && month.key < current.key ? { href: { pathname: PATH, query: { month: month.next } }, label: s("next") } : null}
           home={{ href: { pathname: PATH, query: {} }, label: t("lastMonth") }}
           print={s("print")}
         />
         <h2 className="text-lg font-semibold" data-testid="commission-month">
           {monthName}
         </h2>
         {month.key === current.key ? <p className="text-sm text-muted-foreground">{t("running")}</p> : null}
         {open && choices ? (
           <CommissionForm
             key={`${open.userId}-${open.currency}-${month.key}`}
             userId={open.userId}
             title={`${open.name} · ${monthName}`}
             month={month.key}
             currency={open.currency}
             earned={open.earned}
             earnedText={money(format, open.earned, open.currency) ?? ""}
             money={choices}
           />
         ) : null}
         {rows.length === 0 ? (
           <Empty icon={HandCoins}>{t("empty")}</Empty>
         ) : (
           <>
             <TotalCards
               testid="commission-totals"
               cards={currencyTotals(
                 rows.map((row) => ({ currency_code: row.currency, earned: row.earned, paid: row.paid?.amount ?? 0 })),
                 ["earned", "paid"],
               ).map((total) => ({
                 currency: total.currency,
                 title: s("totalIn", { currency: total.currency || "—" }),
                 figures: [
                   ["earned", t("earned"), money(format, total.sums.earned, total.currency || null)],
                   ["paid", t("paid"), money(format, total.sums.paid, total.currency || null)],
                 ],
               }))}
             />
             <Surface className="overflow-hidden">
               <Table region={t("title")}>
                 <TableHeader>
                   <TableRow>
                     <TableHead>{team("seller")}</TableHead>
                     <TableHead className={NUMBER}>{t("earned")}</TableHead>
                     <TableHead className={NUMBER}>{t("paid")}</TableHead>
                     <TableHead className={NUMBER}>{t("difference")}</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {rows.map((row) => (
                     <TableRow key={`${row.userId}-${row.currency}`} data-testid="commission-row" data-paid={Boolean(row.paid)}>
                       <TableCell className="font-medium whitespace-normal">
                         <bdi>{row.name || "—"}</bdi>
                       </TableCell>
                       <TableCell className={NUMBER}>{money(format, row.earned, row.currency || null)}</TableCell>
                       <TableCell className={NUMBER}>
                         {row.paid ? (
                           <>
                             <span className="font-semibold">{money(format, row.paid.amount, row.currency || null)}</span>
                             <time dateTime={row.paid.at} className="block text-xs text-muted-foreground">
                               {format.dateTime(new Date(row.paid.at), { dateStyle: "medium" })}
                             </time>
                           </>
                         ) : (
                           <span className="text-muted-foreground">{t("notPaid")}</span>
                         )}
                         {mayPay(row) ? (
                           <Link
                             href={{ pathname: PATH, query: { month: month.key, pay: row.userId, currency: row.currency } }}
                             aria-label={`${t("record")}: ${row.name} ${money(format, row.earned, row.currency || null)}`}
                             className="block py-1 underline underline-offset-4"
                             data-print="hide"
                           >
                             {t("record")}
                           </Link>
                         ) : null}
                       </TableCell>
                       <TableCell className={NUMBER}>{row.difference === null ? "—" : money(format, row.difference, row.currency || null)}</TableCell>
                     </TableRow>
                   ))}
                 </TableBody>
               </Table>
             </Surface>
             <p className="text-sm text-muted-foreground">{t("note")}</p>
           </>
         )}
       </>
     );
   }
   ```

   The resulting file's Git blob is 206a7405c69fda7a5cdbcee3e57ccd1053cb5431.

27. Check whether `apps/web/src/app/actions/money-accounts.ts` contains `"use server";`; if so record Already Applied when its Git blob is 910361e4e4dd286e70c40f51fdb3ad92a6df69c0, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the actions of accounts, expenses and marks), and change nothing else:

   ```text
   "use server";

   import { refresh } from "next/cache";
   import type { SavedState, WriteState } from "@/app/actions/crm";
   import { redirect } from "@/i18n/navigation";
   import { localeOf } from "@/i18n/routing";
   import { echo, parseCommissionForm, parseExpenseCancelForm, parseExpenseForm, parseMoneyAccountChange, parseMoneyAccountForm, parsePlaceMoneyForm, parseRateForm, parseStatementForm, placedTable, writeError } from "@/lib/crm-forms";
   import { getMoneyPosting } from "@/lib/crm";
   import { getStaff } from "@/lib/dal";
   import { writer } from "@/lib/writes";

   // The company's cash boxes, bank accounts and exchange rates. Each write runs as the signed-in user: the table's own
   // guard asks for CREATE_JOURNAL_ENTRY (an account) or SET_EXCHANGE_RATE (a rate), and every change leaves an event.

   /** Whether a saved row carries the time a form asks for; an empty time means the moment of saving, which `created_at` holds. */
   const sameTime = (asked: string | null, saved: string, created: string) => (asked ? Date.parse(saved) === Date.parse(asked) : saved === created);

   /** A new account. The same one sent twice is a replay: a name is used once in a company. */
   export async function addMoneyAccount(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["name", "type", "currency", "opening"]);
     const parsed = parseMoneyAccountForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     const staff = supabase ? await getStaff() : null;
     if (!supabase || !staff) return { error: "denied", values };
     const { name, type, currency, opening } = parsed.value;
     const row = { name, financial_account_type_code: type, currency_code: currency, opening_balance: opening };
     const { error } = await supabase.from("financial_accounts").insert({ tenant_id: staff.tenant_id, ...row });
     if (error) {
       const refused = writeError(error);
       if (refused !== "nameTaken") return { error: refused, values };
       const { count } = await supabase.from("financial_accounts").select("id", { count: "exact", head: true }).match(row);
       if (!count) return { error: refused, values };
     }
     refresh();
     return { saved: true };
   }

   /** Rename an account or switch it off or on. Its currency and opening amount are not changed here. */
   export async function changeMoneyAccount(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["name"]);
     const parsed = parseMoneyAccountChange(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { id, change } = parsed.value;
     const { data, error } = await supabase.from("financial_accounts").update(change).eq("id", id).select("id");
     if (error || !data.length) return { error: error ? writeError(error) : "denied", values };
     refresh();
     return { saved: true };
   }

   /** A new rate, saved under the form's own key: the same form sent again finds its first row, and a second form is a second rate. */
   export async function addExchangeRate(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["from", "to", "rate", "paidAt", "source"]);
     const parsed = parseRateForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     const staff = supabase ? await getStaff() : null;
     if (!supabase || !staff) return { error: "denied", values };
     const { from, to, rate, at, source, key } = parsed.value;
     const row = { from_currency_code: from, to_currency_code: to, rate, source_note: source };
     const { error } = await supabase.from("exchange_rates").insert({ id: key, tenant_id: staff.tenant_id, ...row, effective_at: at ?? undefined });
     if (error) {
       const { data: first } = await supabase
         .from("exchange_rates")
         .select("from_currency_code, to_currency_code, rate, source_note, effective_at, created_at")
         .match({ id: key, set_by: staff.id })
         .maybeSingle();
       if (!first) return { error: writeError(error), values };
       const same = Object.entries(row).every(([name, value]) => first[name as keyof typeof row] === value);
       if (!same || !sameTime(at, first.effective_at, first.created_at)) return { error: "conflict", values };
     }
     refresh();
     return { saved: true };
   }

   /** Names the account of a payment, a completed refund or an expense that has none (RECORD_PAYMENT, RECORD_REFUND). One already named is left alone. */
   export async function placeMoney(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["accountId", "rateId"]);
     const parsed = parsePlaceMoneyForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { kind, id, seen, accountId, rateId } = parsed.value;
     const place = { financial_account_id: accountId, exchange_rate_id: rateId };
     let write;
     if (kind === "office_expense") {
       // An expense's amount, currency and day are never rewritten, so its id is enough.
       write = supabase.from("expenses").update(place).eq("id", id).is("financial_account_id", null).select("id");
     } else {
       // The page showed the row as it was saved at `seen`, with no account. Saved again since, in any way, it is not the money this
       // account was chosen for: another amount, currency, day or direction. The row does not show its account, the reader does; an
       // account named after that look is a later save too.
       const posting = await getMoneyPosting(placedTable(kind) === "payments" ? "payment" : "refund", id);
       if (!posting || posting.financial_account_id) return { error: "stale", values };
       write = supabase.from(placedTable(kind)).update(place).match({ id, payment_direction_code: kind, updated_at: seen }).select("id");
     }
     const { data, error } = await write;
     if (error || !data.length) return { error: error ? writeError(error) : "stale", values };
     return redirect({ href: `/app/cash/accounts/${accountId}`, locale: localeOf(formData) });
   }

   /**
    * An office expense (RECORD_PAYMENT), saved under the form's own key: the same form sent again finds its first row, and a
    * second form with the same values is a second expense.
    */
   export async function recordExpense(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["category", "amount", "currency", "paidTo", "branchId", "paidAt", "reference", "accountId", "rateId", "note"]);
     const parsed = parseExpenseForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     const staff = supabase ? await getStaff() : null;
     if (!supabase || !staff) return { error: "denied", values };
     const input = parsed.value;
     const row = {
       expense_category_code: input.category,
       amount: input.amount,
       currency_code: input.currency,
       branch_id: input.branchId,
       paid_to: input.paidTo,
       reference_number: input.reference,
       note: input.note,
       financial_account_id: input.accountId,
       exchange_rate_id: input.rateId,
     };
     const { error } = await supabase.from("expenses").insert({ id: input.key, tenant_id: staff.tenant_id, ...row, paid_at: input.paidAt ?? undefined });
     if (error) {
       const { data: first } = await supabase
         .from("expenses")
         .select("expense_category_code, amount, currency_code, branch_id, paid_to, reference_number, note, financial_account_id, exchange_rate_id, paid_at, created_at")
         .match({ id: input.key, created_by: staff.id })
         .maybeSingle();
       if (!first) return { error: writeError(error), values };
       const same = Object.entries(row).every(([name, value]) => first[name as keyof typeof row] === value);
       if (!same || !sameTime(input.paidAt, first.paid_at, first.created_at)) return { error: "conflict", values };
     }
     return redirect({ href: { pathname: "/app/cash/expenses", query: input.month ? { month: input.month } : {} }, locale: localeOf(formData) });
   }

   /**
    * One employee's commission for a month (RECORD_PAYMENT). The database takes one per employee, month and currency, so a
    * second save is refused, and nobody records their own; it also writes the employee's name on it.
    */
   export async function recordCommission(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["amount", "paidAt", "reference", "accountId", "rateId", "note"]);
     const parsed = parseCommissionForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     const staff = supabase ? await getStaff() : null;
     if (!supabase || !staff) return { error: "denied", values };
     const input = parsed.value;
     const { error } = await supabase.from("expenses").insert({
       tenant_id: staff.tenant_id,
       expense_category_code: "commission",
       commission_user_id: input.userId,
       commission_month: `${input.month}-01`,
       amount: input.amount,
       currency_code: input.currency,
       paid_at: input.paidAt ?? undefined,
       reference_number: input.reference,
       note: input.note,
       financial_account_id: input.accountId,
       exchange_rate_id: input.rateId,
     });
     if (error) return { error: writeError(error), values };
     return redirect({ href: { pathname: "/app/team-sales/commission", query: { month: input.month } }, locale: localeOf(formData) });
   }

   /** Cancels an expense with its reason (RECORD_PAYMENT). One already cancelled is left alone. */
   export async function cancelExpense(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["reason"]);
     const parsed = parseExpenseCancelForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { id, reason } = parsed.value;
     const { data, error } = await supabase.from("expenses").update({ cancel_reason: reason }).eq("id", id).is("cancelled_at", null).select("id");
     if (error || !data.length) return { error: error ? writeError(error) : "stale", values };
     refresh();
     return { saved: true };
   }

   /** Marks an account's lines as seen on its statement, or takes the mark off (RECORD_PAYMENT): all of them or none. */
   export async function markStatement(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["date"]);
     const parsed = parseStatementForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { accountId, lines, date } = parsed.value;
     const { error } = await supabase.rpc("mark_statement_lines", { p_financial_account_id: accountId, p_lines: lines, p_statement_date: date ?? undefined });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   }
   ```

   The resulting file's Git blob is 910361e4e4dd286e70c40f51fdb3ad92a6df69c0.

28. Check whether `apps/web/src/components/crm/debt-age.tsx` contains `import { getFormatter, getTranslations } from "next-intl/server";`; if so record Already Applied when its Git blob is 7ab64842131187c84c7063e9b384f203d4dc2147, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the debt age table), and change nothing else:

   ```text
   import { getFormatter, getTranslations } from "next-intl/server";
   import { Surface } from "@/components/app/page";
   import { money } from "@/components/crm/display";
   import { NUMBER } from "@/components/crm/profit";
   import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
   import { Link } from "@/i18n/navigation";
   import type { Collectors, DebtAgeRow, DebtAgeTotal } from "@/lib/crm";
   import { COLLECT_TASK, DEBT_AGES } from "@/lib/crm-params";

   /**
    * What each customer still owes by how late it is, the longest overdue first, with the whole company's total per
    * currency. Under a late customer stands who collects it, or, for someone who may create a task, the way to ask for it.
    */
   export async function DebtAge({
     locale,
     rows,
     totals,
     collectors,
     mayAsk,
   }: {
     locale: string;
     rows: DebtAgeRow[];
     totals: DebtAgeTotal[];
     collectors: Collectors;
     mayAsk: boolean;
   }) {
     const [t, format] = await Promise.all([getTranslations({ locale, namespace: "Statements" }), getFormatter({ locale })]);
     const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
     const collection = (row: DebtAgeRow) => {
       const by = collectors.get(row.customer_id);
       if (by) {
         const text = by.due ? t("collectingBy", { name: by.name, date: format.dateTime(new Date(by.due), { dateStyle: "medium" }) }) : t("collecting", { name: by.name });
         return <span className="block text-xs text-muted-foreground">{text}</span>;
       }
       if (!mayAsk || !(row.late_1_30 || row.late_31_60 || row.late_61_90 || row.late_over_90)) return null;
       return (
         <Link
           href={`/app/customers/${row.customer_id}?task=${COLLECT_TASK}#tasks`}
           aria-label={`${t("askCollect")}: ${row.full_name}`}
           className="mt-1 block text-xs underline underline-offset-4"
           data-print="hide"
         >
           {t("askCollect")}
         </Link>
       );
     };
     const cells = (row: DebtAgeRow | DebtAgeTotal) =>
       [...DEBT_AGES, "other_amount" as const].map((age) => (
         <TableCell key={age} className={`${NUMBER} ${age === "late_over_90" && row[age] ? "font-semibold text-destructive" : ""}`}>
           {row[age] ? money(format, row[age], row.currency_code) : "–"}
         </TableCell>
       ));
     return (
       <Surface className="overflow-hidden">
         <Table aria-label={t("age")}>
           <TableHeader>
             <TableRow>
               <TableHead>{t("customer")}</TableHead>
               <TableHead className={NUMBER}>{t("outstanding")}</TableHead>
               {[...DEBT_AGES, "other_amount" as const].map((age) => (
                 <TableHead key={age} className={NUMBER}>
                   {t(`ages.${age}`)}
                 </TableHead>
               ))}
             </TableRow>
           </TableHeader>
           <TableBody>
             {rows.map((row) => (
               <TableRow key={`${row.customer_id}-${row.currency_code}`} data-testid="debt-age-row">
                 <TableCell className="whitespace-normal">
                   <Link href={{ pathname: `/app/statements/customer/${row.customer_id}`, query: { currency: row.currency_code } }} className="font-medium underline underline-offset-4">
                     <bdi>{row.full_name}</bdi>
                   </Link>
                   {row.oldest_due_date ? <span className="block text-xs text-muted-foreground">{t("oldestDue", { date: day(row.oldest_due_date) })}</span> : null}
                   {collection(row)}
                 </TableCell>
                 <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.outstanding_balance, row.currency_code)}</TableCell>
                 {cells(row)}
               </TableRow>
             ))}
           </TableBody>
           <tfoot className="border-t bg-muted/50">
             {totals.map((row) => (
               <TableRow key={row.currency_code} data-testid="debt-age-total">
                 <TableCell className="whitespace-normal">{t("allCustomers", { currency: row.currency_code })}</TableCell>
                 <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.outstanding_balance, row.currency_code)}</TableCell>
                 {cells(row)}
               </TableRow>
             ))}
           </tfoot>
         </Table>
       </Surface>
     );
   }
   ```

   The resulting file's Git blob is 7ab64842131187c84c7063e9b384f203d4dc2147.

29. Check whether `apps/web/src/components/crm/expense-forms.tsx` contains `"use client";`; if so record Already Applied when its Git blob is 1eaf3880f5c40ec6f2d8fd8ca92d6807b3e3f0d3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the expense and commission forms), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useState } from "react";
   import { cancelExpense, recordCommission, recordExpense } from "@/app/actions/money-accounts";
   import { AmountField, PaidFields } from "@/components/crm/finance-forms";
   import { AccountFields, type AccountChoice, CurrencySelect, type RateChoice } from "@/components/crm/money-account-forms";
   import { CodeSelect, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { keepTyped, useActionState } from "@/hooks/use-action-state";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { amountPattern, currencyDecimals } from "@/lib/crm-forms";

   /** A new office expense. It may be in any currency; from an account in another one, a recorded rate is picked. */
   export function ExpenseForm({
     idempotencyKey,
     categories,
     currencies,
     currency,
     branches,
     branch,
     money,
   }: {
     idempotencyKey: string;
     categories: string[];
     currencies: string[];
     currency: string;
     branches: { id: string; name: string }[];
     branch: string;
     money: { accounts: AccountChoice[]; rates: RateChoice[] };
   }) {
     const t = useTranslations("Expenses");
     const a = useTranslations("Accounts");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordExpense, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const [paidIn, setPaidIn] = useState(v?.currency ?? currency);
     return (
       <form action={action} onReset={keepTyped} aria-label={t("new")} className="surface p-4 sm:p-6">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <CodeSelect id="category" label={t("category")} group="expenseCategory" codes={categories} value={v?.category} required />
           <div className="grid gap-4 sm:grid-cols-2">
             <AmountField id="amount" pattern={amountPattern(paidIn)} label={t("amount")} value={v?.amount} />
             <CurrencySelect id="currency" label={t("currency")} currencies={currencies} value={paidIn} onChange={setPaidIn} />
           </div>
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="paidTo">{t("paidToOptional")}</FieldLabel>
               <Input id="paidTo" name="paidTo" maxLength={200} autoComplete="off" defaultValue={v?.paidTo} />
             </Field>
             <Field>
               <FieldLabel htmlFor="branchId">{t("branch")}</FieldLabel>
               <NativeSelect id="branchId" name="branchId" defaultValue={v?.branchId ?? branch} className="w-full">
                 <NativeSelectOption value="">{t("wholeCompany")}</NativeSelectOption>
                 {branches.map(({ id, name }) => (
                   <NativeSelectOption key={id} value={id}>
                     {name}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
           </div>
           <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("referenceOptional")} values={v} />
           <AccountFields key={paidIn} label={a("paidFrom")} currency={paidIn} {...money} values={v} />
           <Field>
             <FieldLabel htmlFor="note">{t("noteOptional")}</FieldLabel>
             <Input id="note" name="note" maxLength={500} autoComplete="off" defaultValue={v?.note} aria-describedby="note-hint" />
             <FieldDescription id="note-hint">{t("noteHint")}</FieldDescription>
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** Pays one employee's commission for a month in the currency it was earned in. The amount starts at the worked-out one. */
   export function CommissionForm({
     userId,
     title,
     month,
     currency,
     earned,
     earnedText,
     money,
   }: {
     userId: string;
     title: string;
     month: string;
     currency: string;
     earned: number;
     earnedText: string;
     money: { accounts: AccountChoice[]; rates: RateChoice[] };
   }) {
     const t = useTranslations("Commission");
     const e = useTranslations("Expenses");
     const a = useTranslations("Accounts");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordCommission, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} onReset={keepTyped} aria-label={t("record")} className="surface p-4 sm:p-6">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="userId" value={userId} />
         <input type="hidden" name="month" value={month} />
         <input type="hidden" name="currency" value={currency} />
         <FieldGroup>
           <h3 className="font-semibold">
             <bdi>{title}</bdi>
           </h3>
           <WriteAlert error={state?.error} />
           <AmountField id="amount" pattern={amountPattern(currency)} label={t("amountIn", { currency })} hint={t("amountHint", { amount: earnedText })} value={v?.amount ?? (earned > 0 ? String(Number(earned.toFixed(currencyDecimals(currency)))) : "")} />
           <PaidFields label={e("paidAt")} hint={e("paidAtHint")} reference={e("referenceOptional")} values={v} />
           <AccountFields label={a("paidFrom")} currency={currency} {...money} values={v} />
           <Field>
             <FieldLabel htmlFor="note">{e("noteOptional")}</FieldLabel>
             <Input id="note" name="note" maxLength={500} autoComplete="off" defaultValue={v?.note} />
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("save")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** Cancels one expense with its reason. It stays in the list and is no longer counted. */
   export function CancelExpenseForm({ id, what }: { id: string; what: string }) {
     const t = useTranslations("Expenses");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(cancelExpense, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("cancel")} className="surface p-4" data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="id" value={id} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="reason">{t("why", { what })}</FieldLabel>
             <Input id="reason" name="reason" maxLength={500} required autoComplete="off" defaultValue={state?.values?.reason} aria-describedby="reason-hint" />
             <FieldDescription id="reason-hint">{t("cancelHint")}</FieldDescription>
           </Field>
           <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("cancelThis")}
           </Button>
         </FieldGroup>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 1eaf3880f5c40ec6f2d8fd8ca92d6807b3e3f0d3.

30. Check whether `apps/web/src/components/crm/money-account-forms.tsx` contains `"use client";`; if so record Already Applied when its Git blob is f5f4c73f06fd73b707584a7bb7b50dd499a347be, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the account, rate and mark forms), and change nothing else:

   ```text
   "use client";

   import { useFormatter, useLocale, useTranslations } from "next-intl";
   import { useState } from "react";
   import { addExchangeRate, addMoneyAccount, changeMoneyAccount, markStatement, placeMoney } from "@/app/actions/money-accounts";
   import type { SavedState } from "@/app/actions/crm";
   import { Ltr, money } from "@/components/crm/display";
   import { CodeSelect, TICK, WriteAlert } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
   import { keepTyped, useActionState } from "@/hooks/use-action-state";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { Link } from "@/i18n/navigation";
   import { amountPattern, statementLineValue, tickedLines, tickOf, type StatementLine } from "@/lib/crm-forms";
   import { fromUnits, toUnits } from "@/lib/sales";

   // The money accounts and exchange rates. An account's currency is chosen once; a rate is never edited, a new one is
   // added. The database holds each rule (CREATE_JOURNAL_ENTRY for an account, SET_EXCHANGE_RATE for a rate).

   export type AccountChoice = { id: string; name: string; currency_code: string };
   export type RateChoice = { id: string; from_currency_code: string; to_currency_code: string; rate: number; effective_at: string; source_note: string | null };

   function Submit({ state, pending, label }: { state: SavedState; pending: boolean; label: string }) {
     const c = useTranslations("Crm.write");
     const t = useTranslations("Accounts");
     const hydrated = useHydrated();
     return (
       <div className="flex flex-wrap items-center gap-3">
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : label}
         </Button>
         <p role="status" className="text-sm text-muted-foreground">
           {state?.saved && !pending ? t("saved") : ""}
         </p>
       </div>
     );
   }

   export function CurrencySelect({
     id,
     name = id,
     label,
     currencies,
     value,
     onChange,
   }: {
     id: string;
     name?: string;
     label: string;
     currencies: string[];
     value?: string;
     onChange?: (code: string) => void;
   }) {
     const c = useTranslations("Crm.write");
     return (
       <Field>
         <FieldLabel htmlFor={id}>{label}</FieldLabel>
         <NativeSelect id={id} name={name} required {...(onChange ? { value, onChange: (event) => onChange(event.target.value) } : { defaultValue: value ?? "" })} className="w-full">
           <NativeSelectOption value="" disabled>
             {c("choose")}
           </NativeSelectOption>
           {currencies.map((code) => (
             <NativeSelectOption key={code} value={code}>
               {code}
             </NativeSelectOption>
           ))}
         </NativeSelect>
       </Field>
     );
   }

   /** A new cash box or bank account, with what is in it on the day it is added. */
   export function AccountForm({ types, currencies, currency }: { types: string[]; currencies: string[]; currency: string | null }) {
     const t = useTranslations("Accounts");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addMoneyAccount, undefined);
     const v = state?.values;
     const [kept, setKept] = useState(v?.currency ?? currency ?? "");
     return (
       <form action={action} onReset={keepTyped} aria-label={t("add")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="account-name">{t("name")}</FieldLabel>
               <Input id="account-name" name="name" maxLength={100} required autoComplete="off" defaultValue={v?.name} />
             </Field>
             <CodeSelect id="account-type" name="type" label={t("type")} group="financialAccountType" codes={types} required value={v?.type} />
             <CurrencySelect id="account-currency" name="currency" label={t("currency")} currencies={currencies} value={kept} onChange={setKept} />
             <Field>
               <FieldLabel htmlFor="account-opening">{t("opening")}</FieldLabel>
               <Input
                 id="account-opening"
                 name="opening"
                 inputMode="decimal"
                 dir="ltr"
                 pattern={`-?${amountPattern(kept)}`}
                 autoComplete="off"
                 defaultValue={v?.opening}
                 aria-describedby="account-opening-hint"
               />
               <FieldDescription id="account-opening-hint">{t("openingHint")}</FieldDescription>
             </Field>
           </div>
           <Submit state={state} pending={pending} label={t("add")} />
         </FieldGroup>
       </form>
     );
   }

   /** Rename an account, or switch it off (it takes no new money and keeps its history) and on again. */
   export function AccountChangeForm({ id, name, active }: { id: string; name: string; active: boolean }) {
     const t = useTranslations("Accounts");
     const locale = useLocale();
     const [state, action, pending] = useActionState(changeMoneyAccount, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("change")} className="flex flex-col gap-4 surface p-4" data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="id" value={id} />
         <input type="hidden" name="active" value={String(active)} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
           <Field className="flex-1">
             <FieldLabel htmlFor="account-name">{t("name")}</FieldLabel>
             <Input id="account-name" name="name" maxLength={100} required autoComplete="off" defaultValue={state?.values?.name ?? name} />
           </Field>
           <Button type="submit" name="do" value="rename" disabled={!hydrated || pending}>
             {t("rename")}
           </Button>
           <Button type="submit" name="do" value={active ? "off" : "on"} variant="outline" disabled={!hydrated || pending}>
             {t(active ? "switchOff" : "switchOn")}
           </Button>
         </div>
         <p className="text-sm text-muted-foreground">{t(active ? "offHint" : "onHint")}</p>
         <p role="status" className="text-sm text-muted-foreground">
           {state?.saved && !pending ? t("saved") : ""}
         </p>
       </form>
     );
   }

   /** A rate from its day on, with where it came from. A used rate is never changed: add the next one. */
   export function RateForm({ currencies, idempotencyKey }: { currencies: string[]; idempotencyKey: string }) {
     const t = useTranslations("Accounts");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addExchangeRate, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("addRate")}>
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <CurrencySelect id="rate-from" name="from" label={t("rateFrom")} currencies={currencies} value={v?.from} />
             <CurrencySelect id="rate-to" name="to" label={t("rateTo")} currencies={currencies} value={v?.to} />
             <Field>
               <FieldLabel htmlFor="rate-rate">{t("rate")}</FieldLabel>
               <Input
                 id="rate-rate"
                 name="rate"
                 inputMode="decimal"
                 dir="ltr"
                 required
                 pattern="\d{1,9}(\.\d{1,8})?"
                 autoComplete="off"
                 defaultValue={v?.rate}
                 aria-describedby="rate-rate-hint"
               />
               <FieldDescription id="rate-rate-hint">{t("rateHint")}</FieldDescription>
             </Field>
             <Field>
               <FieldLabel htmlFor="rate-at">{t("rateAt")}</FieldLabel>
               <Input id="rate-at" name="paidAt" type="datetime-local" dir="ltr" defaultValue={v?.paidAt} aria-describedby="rate-at-hint" />
               <FieldDescription id="rate-at-hint">{t("rateAtHint")}</FieldDescription>
             </Field>
           </div>
           <Field>
             <FieldLabel htmlFor="rate-source">{t("source")}</FieldLabel>
             <Input id="rate-source" name="source" maxLength={200} required autoComplete="off" defaultValue={v?.source} aria-describedby="rate-source-hint" />
             <FieldDescription id="rate-source-hint">{t("sourceHint")}</FieldDescription>
           </Field>
           <Submit state={state} pending={pending} label={t("addRate")} />
         </FieldGroup>
       </form>
     );
   }

   /**
    * Which account the money goes into or comes from (optional). When the account keeps another currency, the recorded
    * rate for exactly that pair must be picked, newest first; the database checks it again and works out the amount.
    */
   export function AccountFields({
     label,
     currency,
     accounts,
     rates,
     values,
   }: {
     label: string;
     currency: string;
     accounts: AccountChoice[];
     rates: RateChoice[];
     values?: Record<string, string>;
   }) {
     const t = useTranslations("Accounts");
     const format = useFormatter();
     const [chosen, setChosen] = useState(values?.accountId ?? "");
     if (!accounts.length) return null;
     const account = accounts.find(({ id }) => id === chosen);
     const pair = account && account.currency_code !== currency ? rates.filter((r) => r.from_currency_code === currency && r.to_currency_code === account.currency_code) : null;
     return (
       <div className="grid gap-4 sm:grid-cols-2">
         <Field>
           <FieldLabel htmlFor="accountId">{label}</FieldLabel>
           <NativeSelect id="accountId" name="accountId" value={chosen} onChange={(event) => setChosen(event.target.value)} className="w-full">
             <NativeSelectOption value="">{t("noneChosen")}</NativeSelectOption>
             {accounts.map((a) => (
               <NativeSelectOption key={a.id} value={a.id}>
                 {`${a.name} (${a.currency_code})`}
               </NativeSelectOption>
             ))}
           </NativeSelect>
         </Field>
         {pair && account ? (
           pair.length ? (
             <Field>
               <FieldLabel htmlFor="rateId">{t("rateFor", { from: currency, to: account.currency_code })}</FieldLabel>
               <NativeSelect key={account.id} id="rateId" name="rateId" required defaultValue={values?.rateId || pair[0]?.id} className="w-full">
                 {pair.map((r) => (
                   <NativeSelectOption key={r.id} value={r.id}>
                     {[`1 ${r.from_currency_code} = ${r.rate} ${r.to_currency_code}`, format.dateTime(new Date(r.effective_at), { dateStyle: "medium", timeStyle: "short" }), r.source_note].filter(Boolean).join(" · ")}
                   </NativeSelectOption>
                 ))}
               </NativeSelect>
             </Field>
           ) : (
             <p role="alert" className="self-end text-sm text-amber-800 dark:text-amber-300">
               {t("noRate", { from: currency, to: account.currency_code })}{" "}
               <Link href="/app/cash/accounts#rates" className="underline underline-offset-4">
                 {t("setRate")}
               </Link>
             </p>
           )
         ) : null}
       </div>
     );
   }

   /** Names the account of money that was recorded without one. It sends back when the money it shows was last saved. */
   export function PlaceMoneyForm({ kind, id, seen, currency, accounts, rates }: { kind: string; id: string; seen: string; currency: string; accounts: AccountChoice[]; rates: RateChoice[] }) {
     const t = useTranslations("Accounts");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(placeMoney, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} onReset={keepTyped} aria-label={t("place")} className="surface p-4" data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="kind" value={kind} />
         <input type="hidden" name="id" value={id} />
         <input type="hidden" name="seen" value={seen} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <AccountFields label={t("account")} currency={currency} accounts={accounts} rates={rates} values={state?.values} />
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("place")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export type UnseenLine = StatementLine & { amount: number | null; date: string; kind: string; party: string | null; reference: string | null };

   /**
    * Tick the lines found on the bank or box statement of one day. What the statement should say follows the ticks, so a
    * difference shows before it is saved.
    */
   export function StatementForm({ accountId, currency, balance, lines, today }: { accountId: string; currency: string; balance: number; lines: UnseenLine[]; today: string }) {
     const t = useTranslations("Accounts");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const format = useFormatter();
     const [state, action, pending] = useActionState(markStatement, undefined);
     const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
     const hydrated = useHydrated();
     const { known, chosen } = tickedLines(lines, ticked);
     const all = known.length > 0 && chosen.length === known.length;
     const after = fromUnits(chosen.reduce((sum, line) => sum + toUnits(line.amount ?? 0), toUnits(balance)));
     const toggle = (which: string) => {
       const next = new Set(ticked);
       if (!next.delete(which)) next.add(which);
       setTicked(next);
     };
     return (
       <form action={action} onReset={keepTyped} aria-label={t("tickForm")} className="surface p-4 sm:p-6">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="accountId" value={accountId} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           {lines.length ? (
             <>
               <fieldset className="flex flex-col gap-2">
                 <legend className="mb-2 font-medium">{t("tickHint")}</legend>
                 <Button type="button" variant="outline" size="sm" className="w-fit" disabled={!hydrated || !known.length} onClick={() => setTicked(new Set(all ? [] : known.map(tickOf)))}>
                   {all ? t("tickNone") : t("tickAll")}
                 </Button>
                 <ul className="flex flex-col divide-y">
                   {lines.map((line) => (
                     <li key={tickOf(line)} data-testid="unseen-line">
                       <label className="flex min-h-11 items-center gap-3 py-3 text-sm">
                         <input type="checkbox" name="line" value={statementLineValue(line)} checked={chosen.includes(line)} disabled={!hydrated || !line.version} onChange={() => toggle(tickOf(line))} className={TICK} />
                         <span className="flex min-w-0 flex-1 flex-col">
                           <span>
                             {t.has(`kind.${line.kind}`) ? t(`kind.${line.kind}`) : line.kind} <bdi className="font-medium">{line.party}</bdi>
                           </span>
                           <span className="text-xs text-muted-foreground">
                             <time dateTime={line.date}>{format.dateTime(new Date(`${line.date}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>
                             {line.reference ? (
                               <>
                                 {" · "}
                                 <Ltr>{line.reference}</Ltr>
                               </>
                             ) : null}
                             {line.version ? null : ` · ${t("noAmount")}`}
                           </span>
                         </span>
                         <span className="shrink-0 tabular-nums">{money(format, line.amount, currency) ?? "—"}</span>
                       </label>
                     </li>
                   ))}
                 </ul>
               </fieldset>
               <p className="font-medium" data-testid="statement-after">
                 {t("statementAfter", { count: chosen.length })} <span className="tabular-nums">{money(format, after, currency)}</span>
               </p>
               <Field>
                 <FieldLabel htmlFor="statement-date">{t("statementDate")}</FieldLabel>
                 <Input id="statement-date" name="date" type="date" required max={today} defaultValue={state?.values?.date || today} className="w-fit" aria-describedby="statement-date-hint" />
                 <FieldDescription id="statement-date-hint">{t("statementDateHint")}</FieldDescription>
               </Field>
             </>
           ) : null}
           <div className="flex flex-wrap items-center gap-3">
             {lines.length ? (
               <Button type="submit" disabled={!hydrated || pending || !chosen.length} className="w-fit">
                 {pending ? c("pending") : t("tickSave")}
               </Button>
             ) : (
               <p className="text-sm">{t("allSeen")}</p>
             )}
             <p role="status" className="text-sm text-muted-foreground">
               {state?.saved && !pending ? t("saved") : ""}
             </p>
           </div>
         </FieldGroup>
       </form>
     );
   }

   /** Takes one line's mark off, so the line can be changed or cancelled again. */
   export function UnmarkForm({ accountId, line, what }: { accountId: string; line: StatementLine; what: string }) {
     const t = useTranslations("Accounts");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(markStatement, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="accountId" value={accountId} />
         <input type="hidden" name="line" value={statementLineValue(line)} />
         <input type="hidden" name="off" value="1" />
         <Button type="submit" variant="outline" size="sm" disabled={!hydrated || pending} aria-label={`${t("unmark")}: ${what}`}>
           {pending ? c("pending") : t("unmark")}
         </Button>
         <WriteAlert error={state?.error} />
       </form>
     );
   }
   ```

   The resulting file's Git blob is f5f4c73f06fd73b707584a7bb7b50dd499a347be.

31. Check whether `apps/web/src/lib/money-accounts.ts` contains `import { cache } from "react";`; if so record Already Applied when its Git blob is 12146e354a95b307b8f7d2e6ffd8583b2a4372e4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the reads of accounts and expenses), and change nothing else:

   ```text
   import { cache } from "react";
   import { getSession } from "@/lib/dal";
   import { isUuid } from "@/lib/crm-params";
   import { placedTable } from "@/lib/crm-forms";
   import { everyRow, MOST_ROWS } from "@/lib/rows";

   /** Reads for the money accounts and exchange rates, as the signed-in user. Balances and movements are the database's sums. */

   async function database() {
     const session = await getSession();
     if (!session) throw new Error("No session");
     return session.supabase;
   }

   function fail(what: string, cause: unknown): never {
     throw new Error(`Could not read ${what}`, { cause });
   }

   const RATES_SHOWN = 50;
   const RATE = "id, from_currency_code, to_currency_code, rate, effective_at, source_note";

   /** One row per account, then one per currency for money that names no account (its id is empty). */
   export async function getAccountBalances() {
     const { data, error } = await (await database()).rpc("financial_account_balances");
     if (error) fail("the money accounts", error);
     return data;
   }

   /** One account, or null when RLS hides it. */
   export async function getMoneyAccount(id: string) {
     if (!isUuid(id)) return null;
     const { data, error } = await (await database())
       .from("financial_accounts")
       .select("id, name, financial_account_type_code, currency_code, is_active")
       .eq("id", id)
       .maybeSingle();
     if (error) fail("the money account", error);
     return data;
   }

   /** One line of app.financial_account_movements, which the public function answers as one JSON list, so a list is one state. */
   type AccountMovement = {
     line_no: number;
     entry_date: string;
     kind: string;
     /** Empty on the opening line only, like its version. */
     source_id: string | null;
     party_name: string | null;
     reference: string | null;
     amount: number | null;
     currency_code: string | null;
     rate: number | null;
     account_amount: number | null;
     balance: number | null;
     statement_date: string | null;
     line_version: string | null;
   };

   /** When a payment or a refund was last saved, null when this reader does not see it. An expense's money is never rewritten, so it has none. */
   export async function getMoneySeen(kind: string, id: string) {
     if (!isUuid(id) || kind === "office_expense") return null;
     const { data, error } = await (await database()).from(placedTable(kind)).select("updated_at").eq("id", id).maybeSingle();
     if (error) fail("when this money was last saved", error);
     return data?.updated_at ?? null;
   }

   /** The movements of a period with the balance after each, read whole; without an id, the money that names no account. */
   export async function getAccountMovements({ id, from, to }: { id: string | null; from: string; to: string }) {
     const { data, error } = await (await database()).rpc("financial_account_movements", { p_financial_account_id: id ?? undefined, p_from: from, p_to: to });
     const lines = data as AccountMovement[] | null;
     if (error || !lines || lines.length > MOST_ROWS) fail("the account's movements", error ?? { count: lines?.length });
     return lines;
   }

   /** An account's oldest lines not yet marked as seen on its statement, as many as one save takes. */
   export async function getUnseenMovements(id: string) {
     const { data, error } = await (await database()).rpc("financial_account_movements", { p_financial_account_id: id, p_unseen_only: true });
     if (error) fail("the lines not on a statement", error);
     return data as AccountMovement[];
   }

   /** The newest rates with who set each. */
   export async function getExchangeRates() {
     const { data, error } = await (await database())
       .from("exchange_rates")
       .select(`${RATE}, setter:users!exchange_rates_set_by_fkey(full_name)`)
       .order("effective_at", { ascending: false })
       .order("id")
       .limit(RATES_SHOWN);
     if (error) fail("the exchange rates", error);
     return data;
   }

   /** The currencies an account or a rate can be in. */
   export async function getCurrencyCodes() {
     const { data, error } = await (await database()).from("currencies").select("code").eq("is_active", true).order("code");
     if (error) fail("the currencies", error);
     return data.map(({ code }) => code);
   }

   /**
    * What a payment form offers: the accounts in use, and the rates out of the payment's currency that already started,
    * newest first (`every`: out of any currency, for a form that lets the currency be chosen). Both are empty for someone who
    * may not see the accounts, and the form then leaves the choice out.
    */
   export const getAccountChoices = cache(async (currency: string | null, every = false) => {
     const supabase = await database();
     const accounts = await supabase.from("financial_accounts").select("id, name, currency_code").eq("is_active", true).order("name").order("id");
     if (accounts.error) fail("the money accounts", accounts.error);
     if (!every && (!currency || accounts.data.every((a) => a.currency_code === currency))) return { accounts: accounts.data, rates: [] };
     const started = supabase.from("exchange_rates").select(RATE).lte("effective_at", new Date().toISOString());
     const rates = await (every || !currency ? started : started.eq("from_currency_code", currency))
       .order("effective_at", { ascending: false })
       .order("id")
       .limit(RATES_SHOWN);
     if (rates.error) fail("the exchange rates", rates.error);
     return { accounts: accounts.data, rates: rates.data };
   });

   /** The office expenses paid in [from, to), newest first, read whole so the totals are never a part; the cancelled ones too. */
   export async function listExpenses({ from, to, branch }: { from: string; to: string; branch?: string }) {
     const supabase = await database();
     return everyRow("the office expenses", (start, end) => {
       const read = supabase
         .from("expenses")
         .select(
           "id, expense_category_code, amount, currency_code, paid_at, paid_to, reference_number, note, exchange_rate_id, account_currency_code, account_amount, commission_user_id, commission_month, cancel_reason, cancelled_at, branch:branches!expenses_branch_id_fkey(name), account:financial_accounts!expenses_financial_account_id_fkey(name), author:users!expenses_created_by_fkey(full_name), canceller:users!expenses_cancelled_by_fkey(full_name)",
           { count: "exact" },
         )
         .gte("paid_at", from)
         .lt("paid_at", to);
       return (branch ? read.eq("branch_id", branch) : read).order("paid_at", { ascending: false }).order("id").range(start, end);
     });
   }

   /** The commission payouts recorded for one month (its first day), without the cancelled ones. */
   export async function listCommissionPayouts(month: string) {
     const supabase = await database();
     return everyRow("the commission payouts", (start, end) =>
       supabase
         .from("expenses")
         .select("id, commission_user_id, currency_code, amount, paid_at, paid_to", { count: "exact" })
         .eq("commission_month", month)
         .is("cancelled_at", null)
         .order("id")
         .range(start, end),
     );
   }

   /** The commission paid to the signed-in person for the months of a period; nobody else's is readable this way. */
   export async function listMyCommission({ firstDate, lastDate }: { firstDate: string; lastDate: string }) {
     const supabase = await database();
     const { data, error } = await supabase.rpc("my_commission_payouts", { p_from: firstDate, p_to: lastDate });
     if (error) fail("your commission payouts", error);
     return data;
   }
   ```

   The resulting file's Git blob is 12146e354a95b307b8f7d2e6ffd8583b2a4372e4.

32. Check whether `scripts/verify_database.sql` contains `-- Expected values track the frozen baseline: 100 public base tables, 83 catalog types, 71`; if so record Already Applied when its Git blob is a9df64633b5219eed9b224a06e790aa21fe147bd, and otherwise stop and report. Otherwise make exactly these 5 edits (the database smoke test: 100 tables, 83 catalog types and 715 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 99 public base tables, 82 catalog types, 702 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 100 public base tables, 83 catalog types, 715 catalog
   ```

   b) replace the line
   ```text
       if n <> 99 then raise exception 'CHECK 2 FAILED: expected 99 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 100 since 20261228120000 (V1 step 4): `expenses` holds what an office paid out, written only by its RPCs.
       if n <> 100 then raise exception 'CHECK 2 FAILED: expected 100 public tables, found %', n; end if;
   ```

   c) replace the line
   ```text
       if n <> 82 then raise exception 'CHECK 6a FAILED: expected 82 catalog_types, found %', n; end if;
   ```
   with
   ```text
       -- 82 -> 83: (20261228120000) registered expense_category.
       if n <> 83 then raise exception 'CHECK 6a FAILED: expected 83 catalog_types, found %', n; end if;
   ```

   d) replace the line
   ```text
       if n <> 702 then raise exception 'CHECK 6b FAILED: expected 702 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 702 -> 715: (20261228100000) registered money_account_changed, (20261228120000) six expense_category values,
       -- expense_recorded and expense_cancelled, (20261228130000) statement_mark_changed, (20261228140000) the expense
       -- category commission, (20261228150000) work_handed_over and (20261228160000) quotation_line_corrected.
       if n <> 715 then raise exception 'CHECK 6b FAILED: expected 715 catalog_values, found %', n; end if;
   ```

   e) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (99 tables, RLS + policies, resolver + read-scope model, 82/702 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (100 tables, RLS + policies, resolver + read-scope model, 83/715 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is a9df64633b5219eed9b224a06e790aa21fe147bd.

33. Check whether `supabase/tests/10_grant_model_test.sql` contains `--      caller, so the SECOND number stays. 63, no slack: Test 187 names every member.`; if so record Already Applied when its Git blob is de6ea497272523b511f5155519b4fd4a36f74804, and otherwise stop and report. Otherwise make exactly these 5 edits (test 10: the tables a member may insert into), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   --      `app.authorize('MANAGE_TENANT_SETTINGS')`, so the SECOND number stays. 62, no slack: Test 187 names every member.
   ```
   insert
   ```text
   --
   --      RAISED 62 -> 63 by `20261228120000` (V1 step 4, 2026-12-27), which added `expenses`, the office expenses. Its guard
   --      `app.guard_expense_change` charges `app.authorize('RECORD_PAYMENT')` on every INSERT and UPDATE of a signed-in
   --      caller, so the SECOND number stays. 63, no slack: Test 187 names every member.
   ```

   b) replace the lines
   ```text
     '<=', 62,
     'SEC-1 ceiling: at most 62 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');
   ```
   with
   ```text
     '<=', 63,
     'SEC-1 ceiling: at most 63 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');
   ```

   c) immediately after the line
   ```text
   -- guard; its refusals are pinned by `243_...`.
   ```
   insert
   ```text
   --
   -- TWENTY-EIGHT SINCE 2026-12-27 (V1 step 4, `20261228120000`): `expenses` joined through `app.guard_expense_change`, which
   -- charges `app.authorize('RECORD_PAYMENT')` before anything else; its refusals are pinned by `246_...`.
   ```

   d) replace the line
   ```text
           'catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','invoices','lead_interactions','lead_tags','payment_allocations',
   ```
   with
   ```text
           'catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','expenses','invoices','lead_interactions','lead_tags','payment_allocations',
   ```

   e) replace the line
   ```text
     'MEAS-2: exactly these TWENTY-SEVEN tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```
   with
   ```text
     'MEAS-2: exactly these TWENTY-EIGHT tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```

   The resulting file's Git blob is de6ea497272523b511f5155519b4fd4a36f74804.

34. Check whether `supabase/tests/53_api_surface_test.sql` contains `('my_commission_payouts'),`; if so record Already Applied when its Git blob is 65b85abf39ef0297ae65dc54bbcf27f660715ffe, and otherwise stop and report. Otherwise make exactly these 5 edits (test 53: the public functions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('merge_customer_identity'),
   ```
   insert
   ```text
       ('my_commission_payouts'),
       ('open_work_counts'),
       ('hand_over_work'),
       ('correct_quotation_item'),
   ```

   b) immediately after the line
   ```text
       ('feature_catalog'),
   ```
   insert
   ```text
       ('financial_account_balances'),
       ('financial_account_movements'),
   ```

   c) immediately after the line
   ```text
       ('list_values'),
   ```
   insert
   ```text
       ('mark_statement_lines'),
       ('money_posting'),
   ```

   d) replace the line
   ```text
     148,
   ```
   with
   ```text
     156,
   ```

   e) replace the line
   ```text
     'POSITIVE CONTROL: 148 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 156 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is 65b85abf39ef0297ae65dc54bbcf27f660715ffe.

35. Check whether `supabase/tests/83_actor_attribution_test.sql` contains `--     derived. Classified in MASTER_GAP_REGISTER.md under ATTR-2 before this line was edi`; if so record Already Applied when its Git blob is 329d210aaaa2c8204bb60d1c641f6a3eaae9a1e7, and otherwise stop and report. Otherwise make exactly these 2 edits (test 83: columns that name a person), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   --     MASTER_GAP_REGISTER.md under RBAC-3 before this line was edited, per the rule below.
   ```
   insert
   ```text
   --   * `expenses.commission_user_id` -- SUBJECT: the employee a commission was paid to. `created_by` is the actor and is
   --     derived. Classified in MASTER_GAP_REGISTER.md under ATTR-2 before this line was edited; 248 proves the refusals.
   ```

   b) replace the line
   ```text
     'booking_items.operational_owner_user_id, booking_items.owner_user_id, booking_items.sales_owner_user_id, bookings.owner_user_id, customers.last_interaction_user_id, lead_assignments.assigned_user_id, leads.assigned_user_id, leads.owner_user_id, payments.verified_by, quotations.owner_user_id, tasks.owner_user_id, totp_enrollments.auth_user_id, trusted_devices.auth_user_id, user_branch_assignments.user_id, user_permission_grants.user_id, user_role_assignments.user_id, users.auth_user_id',
   ```
   with
   ```text
     'booking_items.operational_owner_user_id, booking_items.owner_user_id, booking_items.sales_owner_user_id, bookings.owner_user_id, customers.last_interaction_user_id, expenses.commission_user_id, lead_assignments.assigned_user_id, leads.assigned_user_id, leads.owner_user_id, payments.verified_by, quotations.owner_user_id, tasks.owner_user_id, totp_enrollments.auth_user_id, trusted_devices.auth_user_id, user_branch_assignments.user_id, user_permission_grants.user_id, user_role_assignments.user_id, users.auth_user_id',
   ```

   The resulting file's Git blob is 329d210aaaa2c8204bb60d1c641f6a3eaae9a1e7.

36. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `100,  -- 99 -> 100: V1 step 4 (20261228120000) added expenses, RLS-enabled; 98 -> 99: P3 (`; if so record Already Applied when its Git blob is 023968ee49d6b25b19fa498fe9821fecaf953c2e, and otherwise stop and report. Otherwise make exactly these 3 edits (test 102: tables under row rules and the account event), each matched once, and change nothing else:

   a) replace the lines
   ```text
     99,  -- 98 -> 99: P3 (20261227200000) added pilgrimage_season_places, RLS-enabled; 97 -> 98: P3 (20261227170000) added trip_links, RLS-enabled; 95 -> 97: P3 (20261227160000) added trip_packages and trip_package_lines, each RLS-enabled; 93 -> 95: F4 (20261222090000) added feature_groups and tenant_features, each RLS-enabled; 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 99 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     100,  -- 99 -> 100: V1 step 4 (20261228120000) added expenses, RLS-enabled; 98 -> 99: P3 (20261227200000) added pilgrimage_season_places, RLS-enabled; 97 -> 98: P3 (20261227170000) added trip_links, RLS-enabled; 95 -> 97: P3 (20261227160000) added trip_packages and trip_package_lines, each RLS-enabled; 93 -> 95: F4 (20261222090000) added feature_groups and tenant_features, each RLS-enabled; 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 100 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   b) replace the line
   ```text
   -- OBSERVABILITY. 18. Recorded rather than fixed: the event type exists and nothing emits it.
   ```
   with
   ```text
   -- OBSERVABILITY. 18. It was a registered event with no producer until the money accounts (20261228100000) began to write it.
   ```

   c) replace the lines
   ```text
     0,
     'OBSERVABILITY: `financial_account_created` is a REGISTERED event type with NO producer -- opening a bank account leaves no trace in the audit spine. Inside EVT-2''s known class, asserted here so it cannot be silently counted as covered by this slice');
   ```
   with
   ```text
     1,
     'OBSERVABILITY: `financial_account_created` has exactly one producer -- opening a cash box or a bank account leaves its trace in the audit spine');
   ```

   The resulting file's Git blob is 023968ee49d6b25b19fa498fe9821fecaf953c2e.

37. Check whether `supabase/tests/126_payment_write_capability_parity_test.sql` contains `15,'the installed payment trigger inventory is the nine guards, PAY-3''s creation-event em`; if so record Already Applied when its Git blob is 686ac9d4a83f41cc66b984e1a39df094a21688db, and otherwise stop and report. Otherwise make exactly this one edit (test 126: the payment triggers), each matched once, and change nothing else:

   a) replace the line
   ```text
     11,'the installed payment trigger inventory is the nine guards plus PAY-3''s creation-event emitter and PAY-7''s allocation check');
   ```
   with
   ```text
     15,'the installed payment trigger inventory is the nine guards, PAY-3''s creation-event emitter, PAY-7''s allocation check, the money accounts'' open-account guard and change-event emitter, and the statement mark''s guard and emitter');
   ```

   The resulting file's Git blob is 686ac9d4a83f41cc66b984e1a39df094a21688db.

38. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `'EC-7: the 32 event codes no function or trigger emits are exactly the reserved vocabulary`; if so record Already Applied when its Git blob is 04cdf03a08ad30c60b949d3113b1dd1ace27e961, and otherwise stop and report. Otherwise make exactly these 5 edits (test 187: the named members of each ceiling), each matched once, and change nothing else:

   a) replace the lines
   ```text
   --     Test 10 `<= 62`  -- 62 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables; F1 `pilgrimage_price_caps`; V1 step 3 `pilgrimage_season_places`) `authenticated` may INSERT into;
   ```
   with
   ```text
   --     Test 10 `<= 63`  -- 63 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables; F1 `pilgrimage_price_caps`; V1 step 3 `pilgrimage_season_places`; V1 step 4 `expenses`) `authenticated` may INSERT into;
   ```

   b) replace the line
   ```text
              ('financial_account_created'),('lead_reopened'),('login_attempt'),('login_failure'),('login_success'),
   ```
   with
   ```text
              ('lead_reopened'),('login_attempt'),('login_failure'),('login_success'),
   ```

   c) replace the line
   ```text
     'EC-7: the 33 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```
   with
   ```text
     'EC-7: the 32 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```

   d) replace the line
   ```text
              ('exchange_rates'),('financial_accounts'),('holidays'),('internal_supplier_links'),('invoices'),
   ```
   with
   ```text
              ('exchange_rates'),('expenses'),('financial_accounts'),('holidays'),('internal_supplier_links'),('invoices'),
   ```

   e) replace the line
   ```text
     'EC-7: the 62 member-insertable tables are named (Test 10 <= 62)'
   ```
   with
   ```text
     'EC-7: the 63 member-insertable tables are named (Test 10 <= 63)'
   ```

   The resulting file's Git blob is 04cdf03a08ad30c60b949d3113b1dd1ace27e961.

39. Check whether `supabase/tests/257_money_and_documents_are_written_once_test.sql` contains `time zone, p_reference_number text, p_idempotency_key uuid,`; if so record Already Applied when its Git blob is be8adba9c5365aff22c63cf63fbf9ec0007eff27, and otherwise stop and report. Otherwise make exactly these 2 edits (test 257: the signatures of the write-once doors), each matched once, and change nothing else:

   a) replace the line
   ```text
       ('record_payment', 'p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid'),
   ```
   with
   ```text
       ('record_payment', 'p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid, p_financial_account_id uuid, p_exchange_rate_id uuid'),
   ```

   b) replace the line
   ```text
       ('record_supplier_payment', 'p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid'),
   ```
   with
   ```text
       ('record_supplier_payment', 'p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid, p_financial_account_id uuid, p_exchange_rate_id uuid'),
   ```

   The resulting file's Git blob is be8adba9c5365aff22c63cf63fbf9ec0007eff27.

40. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `Not offered when recording an office expense:`; if so record Already Applied when its Git blob is 88dd49c76fda2f220ec8a15de07a44d0be449f8f, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 25: the expense categories), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   - utilities
   - other
   ```
   insert
   ```text
   - commission

   Not offered when recording an office expense:

   - `commission`: recorded from Commission payouts only, for one employee and one month.
   - `salaries`: who may see salaries is an open owner decision (OD-1, OD-8).
   - `supplier_cost`: a supplier is paid as a supplier payment, and recording it here too would count it twice.
   ```

   b) replace the line
   ```text
   - Future expense recording
   ```
   with
   ```text
   - Office expenses (`expenses`, V1 step 4)
   ```

   The resulting file's Git blob is 88dd49c76fda2f220ec8a15de07a44d0be449f8f.

41. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `Created when a cash box or a bank account is opened, with its kind, name, currency and ope`; if so record Already Applied when its Git blob is 29f0d80674c59830648ddde9389565d14698a5fc, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 27: the new events), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   ## financial_account_created

   Severity: info

   ```
   insert
   ```text
   Created when a cash box or a bank account is opened, with its kind, name, currency and opening balance.

   ## money_account_changed

   Severity: info

   Created by every change of an account's name or of whether it is switched on, and when the account of a recorded payment, of a completed refund or of an office expense is set, corrected or taken off. Only someone who may record that money can do it, and each entry keeps the previous and the current account. The entries of accounts and expenses, this one and `statement_mark_changed` are read with `VIEW_FINANCIAL_DOCUMENTS`.

   ## expense_recorded

   Severity: info

   Created when an office expense is recorded, with its category, amount, currency, date, branch and account, and for a commission payout its employee and month.

   ## expense_cancelled

   Severity: info

   Created when an office expense is cancelled, with the reason. An expense is never rewritten, so there is no event for a change.

   ## statement_mark_changed

   Severity: info

   Created when a payment, refund or office expense is marked as seen on its money account's statement, or the mark is taken off, with the statement date before and after.

   ## work_handed_over

   Severity: info

   Created on the employee whose open work a manager handed to one colleague, with the reason, the new owner and the ids of every record that moved, by kind. A lead, a booked service and a task also record their own move.

   ```

   b) immediately after the lines
   ```text
   ## quotation_revised

   Severity: info

   ```
   insert
   ```text
   ## quotation_line_corrected

   Severity: info

   Created on a draft quotation when one of its lines is changed or taken off, with the line, its service and currency, and its quantity, unit price and description before and after; `after` is empty for a line taken off.

   ```

   The resulting file's Git blob is 29f0d80674c59830648ddde9389565d14698a5fc.

42. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `the caller's own month, currency, amount and payment time.`; if so record Already Applied when its Git blob is df8900406e8bf5161dfd1fffcd95068a479bdc33, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 28: who may do each new act), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   manager without the key is refused. `public.workspace_dashboard` is SECURITY INVOKER: RLS decides each figure.

   ```
   insert
   ```text
   Commission payouts (V1 step 4) are office expenses: `RECORD_PAYMENT` records and cancels them, never the employee's own,
   and `VIEW_FINANCIAL_DOCUMENTS` reads them all. `public.my_commission_payouts(p_from, p_to)` needs no key and returns only
   the caller's own month, currency, amount and payment time.

   Money accounts (V1 step 4): the account, rate and converted amount of a refund, and the statement date of a payment or a
   refund, are not in the general read grant; `public.money_posting(kind, id)` returns them for one payment or refund to a holder of
   `VIEW_FINANCIAL_DOCUMENTS` who passed the second step, and nothing to anyone else. The expenses, their events and those of money accounts, `money_account_changed`
   and `statement_mark_changed` are read with the same key and the same second step. `public.mark_statement_lines(account, lines, date)` asks
   `RECORD_PAYMENT`, for refunds too, and refuses all of it when one line is no longer what the page showed: each line is its id and
   the version the list gave with it. No signed-in person may write a statement date directly, so a mark is set by that function only.

   Correcting a draft quotation's line (V1 step 4): `public.correct_quotation_item` asks `CREATE_QUOTATION`, as adding one does,
   and runs as its caller on a quotation the caller can open. It changes the quantity, unit price and description, or takes the
   line off at quantity zero. A sent, accepted, rejected, expired or cancelled quotation keeps its lines.

   Handing over open work (V1 step 4): `public.hand_over_work(from, to, reason)` asks `MANAGE_USERS` and reach over the
   employee, and runs as its caller. It moves every open lead, quotation, booking, booked service, task and conversation the
   caller can read to one active colleague, all of it or none, each through the key its own move already needs, and refuses when
   that work changed meanwhile.
   `sales_owner_user_id` never moves, so commission stays with the seller. A complaint and a service request keep the person
   who filed them; `public.open_work_counts(user)` counts only what would move.

   ```

   b) immediately after the line
   ```text
   | `public.request_user_security_action` | MANAGE_USERS, and reach over the target |
   ```
   insert
   ```text
   | `public.correct_quotation_item` | CREATE_QUOTATION, on a draft the caller can open |
   | `public.mark_statement_lines` | RECORD_PAYMENT |
   | `public.money_posting` | VIEW_FINANCIAL_DOCUMENTS, else nothing |
   | `public.hand_over_work` | MANAGE_USERS, reach over the employee, and the key of each move |
   ```

   The resulting file's Git blob is df8900406e8bf5161dfd1fffcd95068a479bdc33.

43. Check whether `_ORVION_CANONICAL/31_schema_draft.md` contains `- name (unique in the company, whatever its case)`; if so record Already Applied when its Git blob is a9c4076903257c166fa3f995052044d6d38afde0, and otherwise stop and report. Otherwise make exactly these 7 edits (canon 31: the new table and columns), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - `public.copy_quotation` makes a new draft from chosen lines; the lead, validity, status and approval are not copied.
   ```
   insert
   ```text
   - A line is changed or taken off only while its quotation is a draft; the event `quotation_line_corrected` keeps what it said before.
   ```

   b) replace the lines
   ```text
   - financial_account_type_code
   - name
   ```
   with
   ```text
   - financial_account_type_code
   - name (unique in the company, whatever its case)
   ```

   c) replace the line
   ```text
   - financial_account_id nullable
   ```
   with
   ```text
   - financial_account_id nullable (which cash box or bank account it went through)
   - exchange_rate_id nullable (only when the account has another currency)
   - account_currency_code nullable
   - account_amount numeric nullable
   - statement_date nullable (the day of the account statement a person found it on (`RECORD_PAYMENT`). While it is set, the money, account, rate and dates are frozen, and it cannot be cancelled: take the mark off first)
   ```

   d) immediately after the lines
   ```text
   - requested_at
   - completed_at nullable
   ```
   insert
   ```text
   - financial_account_id nullable (which cash box or bank account it went through; only once completed)
   - exchange_rate_id nullable (only when the account has another currency)
   - account_currency_code nullable
   - account_amount numeric nullable
   - statement_date nullable (the day of the account statement it was seen on; see `payments`)
   - created_by
   - created_at
   - updated_at

   ## expenses

   Purpose:

   Office expenses: money the company pays that belongs to no customer, supplier or booking.

   Core fields:

   - id
   - tenant_id
   - branch_id nullable (none means the whole company)
   - expense_category_code
   - amount numeric (> 0, with no more decimals than its currency has)
   - currency_code
   - paid_at (never after today)
   - paid_to nullable
   - reference_number nullable
   - note nullable
   - financial_account_id nullable (which cash box or bank account paid it)
   - exchange_rate_id nullable (only when the account has another currency)
   - account_currency_code nullable
   - account_amount numeric nullable
   - statement_date nullable (the day of the account statement it was seen on; see `payments`)
   - commission_user_id nullable (the employee paid; only with the category `commission`)
   - commission_month date nullable (the first day of the month the commission was earned in; only with that category)
   - cancel_reason nullable
   - cancelled_at nullable
   - cancelled_by nullable
   ```

   e) immediately after the lines
   ```text
   - cancelled_by nullable
   - created_by
   - created_at
   - updated_at

   ```
   insert
   ```text
   Rules:

   - Recorded and cancelled with `RECORD_PAYMENT`, read with `VIEW_FINANCIAL_DOCUMENTS`.
   - An expense is never rewritten and never deleted: a wrong one is cancelled with a reason and recorded again. Only its account may be set or corrected.
   - A cancelled expense leaves every total and every account balance, and stays readable.
   - A commission payout names its employee and month, and `paid_to` is that employee's own name. Each employee has at most one uncancelled payout per month and currency (unique index), nobody records or cancels their own, and a month that has not started cannot be paid.
   - The amount is what was really paid. It is compared with the figure `team_sales_performance` works out, never forced to equal it: when a commission counts as earned stays the company's own policy.

   ```

   f) replace the line
   ```text
   - effective_at
   ```
   with
   ```text
   - effective_at (the moment it is saved when none is given)
   ```

   g) immediately after the line
   ```text
   - set_by
   ```
   insert
   ```text
   - source_note nullable (where the rate came from)
   ```

   The resulting file's Git blob is a9c4076903257c166fa3f995052044d6d38afde0.

44. Check whether `apps/web/scripts/local-fixture.mjs` contains `demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "ff2", "fe`; if so record Already Applied when its Git blob is f3789712035b66a6cc0c565155c66662a22e1c1f, and otherwise stop and report. Otherwise make exactly these 5 edits (the local test company), each matched once, and change nothing else:

   a) replace the lines
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "ff0.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef", "ff1"], domain: () => "e2e.test" },
   ```
   with
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "ff2", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "ff0.test", "ff2.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef", "ff1", "ff3"], domain: () => "e2e.test" },
   ```

   b) replace the line
   ```text
   /** planner: a CEO for trip packages (the packages spec); registrar: another for season places (the seasons spec). */
   ```
   with
   ```text
   /**
    * planner: a CEO for trip packages (the packages spec); registrar: another for season places (the seasons spec);
    * treasurer: a finance manager for the money accounts (their spec).
    */
   ```

   c) immediately after the line
   ```text
     registrar: { tenant: "c", role: "ceo", name: "Heba Sami" },
   ```
   insert
   ```text
     treasurer: { tenant: "c", role: "finance_manager", name: "Karim Naguib" },
   };

   /** bursar and paymaster: finance managers for office expenses and commission payouts; each enrols TOTP in its one test. */
   export const BURSARS = {
     bursar: { tenant: "c", role: "finance_manager", name: "Nadia Samir" },
     paymaster: { tenant: "c", role: "finance_manager", name: "Dalia Mansour" },
   ```

   d) replace the line
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, PLANNERS, VIEWPOINTS];
   ```
   with
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, PLANNERS, BURSARS, VIEWPOINTS];
   ```

   e) replace the line
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS | keyof typeof PLANNERS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```
   with
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS | keyof typeof PLANNERS | keyof typeof BURSARS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```

   The resulting file's Git blob is f3789712035b66a6cc0c565155c66662a22e1c1f.

45. Check whether `apps/web/src/lib/database.types.ts` contains `"created_at"?: string,"effective_at"?: string,"from_currency_code": string,"id"?: string,"`; if so record Already Applied when its Git blob is 1138c5009aebca462c89b36138c868e69b458a6b, and otherwise stop and report. Otherwise make exactly these 24 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "created_at": string,"effective_at": string,"from_currency_code": string,"id": string,"rate": number,"set_by": string | null,"tenant_id": string,"to_currency_code": string
   ```
   with
   ```text
                       "created_at": string,"effective_at": string,"from_currency_code": string,"id": string,"rate": number,"set_by": string | null,"source_note": string | null,"tenant_id": string,"to_currency_code": string
   ```

   b) replace the line
   ```text
                       "created_at"?: string,"effective_at": string,"from_currency_code": string,"id"?: string,"rate": number,"set_by"?: string | null,"tenant_id": string,"to_currency_code": string
   ```
   with
   ```text
                       "created_at"?: string,"effective_at"?: string,"from_currency_code": string,"id"?: string,"rate": number,"set_by"?: string | null,"source_note"?: string | null,"tenant_id": string,"to_currency_code": string
   ```

   c) replace the line
   ```text
                       "created_at"?: string,"effective_at"?: string,"from_currency_code"?: string,"id"?: string,"rate"?: number,"set_by"?: string | null,"tenant_id"?: string,"to_currency_code"?: string
   ```
   with
   ```text
                       "created_at"?: string,"effective_at"?: string,"from_currency_code"?: string,"id"?: string,"rate"?: number,"set_by"?: string | null,"source_note"?: string | null,"tenant_id"?: string,"to_currency_code"?: string
   ```

   d) immediately after the lines
   ```text
         columns: ["to_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
   ```
   insert
   ```text
       }
                     ]
                   },"expenses": {
                     Row: {
                       "account_amount": number | null,"account_currency_code": string | null,"amount": number,"branch_id": string | null,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_month": string | null,"commission_user_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"expense_category_code": string,"financial_account_id": string | null,"id": string,"note": string | null,"paid_at": string,"paid_to": string | null,"reference_number": string | null,"statement_date": string | null,"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount": number,"branch_id"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_month"?: string | null,"commission_user_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"expense_category_code": string,"financial_account_id"?: string | null,"id"?: string,"note"?: string | null,"paid_at"?: string,"paid_to"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"branch_id"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_month"?: string | null,"commission_user_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"expense_category_code"?: string,"financial_account_id"?: string | null,"id"?: string,"note"?: string | null,"paid_at"?: string,"paid_to"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "expenses_account_currency_code_fkey"
         columns: ["account_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "expenses_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_cancelled_by_fkey"
         columns: ["tenant_id","cancelled_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_commission_user_id_fkey"
         columns: ["tenant_id","commission_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "expenses_exchange_rate_id_fkey"
         columns: ["tenant_id","exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_financial_account_id_fkey"
         columns: ["tenant_id","financial_account_id"]
   isOneToOne: false
         referencedRelation: "financial_accounts"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "expenses_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```

   e) replace the line
   ```text
                       "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"paid_at": string,"payment_direction_code": string,"payment_method_code": string,"received_by": string | null,"reference_number": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string,"verified_at": string | null,"verified_by": string | null
   ```
   with
   ```text
                       "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"paid_at": string,"payment_direction_code": string,"payment_method_code": string,"received_by": string | null,"reference_number": string | null,"statement_date": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string,"verified_at": string | null,"verified_by": string | null
   ```

   f) replace the line
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code": string,"payment_method_code": string,"received_by"?: string | null,"reference_number"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
   ```
   with
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code": string,"payment_method_code": string,"received_by"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
   ```

   g) replace the line
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code"?: string,"payment_method_code"?: string,"received_by"?: string | null,"reference_number"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
   ```
   with
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code"?: string,"payment_method_code"?: string,"received_by"?: string | null,"reference_number"?: string | null,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
   ```

   h) replace the line
   ```text
                       "amount": number,"booking_id": string | null,"booking_item_id": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"id": string,"original_payment_id": string | null,"payment_direction_code": string,"refund_reason_code": string | null,"refund_status_code": string,"requested_at": string,"supplier_id": string | null,"tenant_id": string,"updated_at": string
   ```
   with
   ```text
                       "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"original_payment_id": string | null,"payment_direction_code": string,"refund_reason_code": string | null,"refund_status_code": string,"requested_at": string,"statement_date": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
   ```

   i) replace the line
   ```text
                       "amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code": string,"refund_reason_code"?: string | null,"refund_status_code": string,"requested_at"?: string,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
   ```
   with
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code": string,"refund_reason_code"?: string | null,"refund_status_code": string,"requested_at"?: string,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
   ```

   j) replace the line
   ```text
                       "amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code"?: string,"refund_reason_code"?: string | null,"refund_status_code"?: string,"requested_at"?: string,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```
   with
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code"?: string,"refund_reason_code"?: string | null,"refund_status_code"?: string,"requested_at"?: string,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```

   k) immediately after the lines
   ```text
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code"?: string,"refund_reason_code"?: string | null,"refund_status_code"?: string,"requested_at"?: string,"statement_date"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
   ```
   insert
   ```text
         foreignKeyName: "refunds_account_currency_code_fkey"
         columns: ["account_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
   ```

   l) immediately after the lines
   ```text
         foreignKeyName: "refunds_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "refunds_exchange_rate_id_fkey"
         columns: ["tenant_id","exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_financial_account_id_fkey"
         columns: ["tenant_id","financial_account_id"]
   isOneToOne: false
         referencedRelation: "financial_accounts"
         referencedColumns: ["tenant_id","id"]
   ```

   m) immediately after the lines
   ```text
                     ComputedFields: never
                     Relationships: [
                       {
         foreignKeyName: "company_assets_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "company_assets_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "company_assets_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
   ```
   insert
   ```text
                     ]
                   },"customer_debt_age": {
                     Row: {
                       "currency_code": string | null,"customer_id": string,"full_name": string,"late_1_30": number | null,"late_31_60": number | null,"late_61_90": number | null,"late_over_90": number | null,"not_late": number | null,"oldest_due_date": string | null,"other_amount": number | null,"outstanding_balance": number | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
   ```

   n) replace the line
   ```text
   { Args: { "p_reason"?: string,"p_refund_id": string,"p_to_status": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_reason"?: string,"p_refund_id": string,"p_seen_updated_at"?: string,"p_to_status": string }; Returns: string
   ```

   o) immediately after the lines
   ```text
   { Args: { "p_booking_item_passenger_id": string,"p_new_passenger_id": string,"p_reason": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "correct_quotation_item":
   { Args: { "p_description"?: string,"p_quantity": number,"p_quotation_item_id": string,"p_unit_price": number }; Returns: string
                              },
   ```

   p) replace the line
   ```text
                 "branch_id": string,"branch_name": string,"currency_code": string,"customer_received": number,"customer_refunded": number,"entry_count": number,"net": number,"supplier_paid": number,"supplier_refunded": number
   ```
   with
   ```text
                 "branch_id": string,"branch_name": string,"currency_code": string,"customer_received": number,"customer_refunded": number,"entry_count": number,"expenses_paid": number,"net": number,"supplier_paid": number,"supplier_refunded": number
   ```

   q) immediately after the lines
   ```text
                 "code": string,"is_active": boolean,"is_built_in": boolean,"name": string,"sort_order": number
               }[]
                              },
   ```
   insert
   ```text
   "financial_account_balances":
   { Args: Record<PropertyKey, never>; Returns: {
                 "balance": number,"currency_code": string,"financial_account_id": string,"financial_account_type_code": string,"is_active": boolean,"last_at": string,"money_in": number,"money_out": number,"movements": number,"name": string,"opening_balance": number,"statement_balance": number,"unseen": number
               }[]
                              },
   "financial_account_movements":
   { Args: { "p_financial_account_id"?: string,"p_from"?: string,"p_to"?: string,"p_unseen_only"?: boolean }; Returns: Json
                              },
   ```

   r) immediately after the lines
   ```text
   { Args: { "p_effect"?: string,"p_ends_at"?: string,"p_permission_key": string,"p_user_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "hand_over_work":
   { Args: { "p_from_user_id": string,"p_reason": string,"p_to_user_id": string }; Returns: number
                              },
   ```

   s) immediately after the lines
   ```text
                 "commission_total": number,"company_profit": number,"cost_total": number,"currency_code": string,"gross_profit": number,"group_key": string,"group_label": string,"item_count": number,"selling_total": number
               }[]
                              },
   ```
   insert
   ```text
   "mark_statement_lines":
   { Args: { "p_financial_account_id": string,"p_lines": Json,"p_statement_date"?: string }; Returns: number
                              },
   ```

   t) immediately after the lines
   ```text
   { Args: { "p_reason"?: string,"p_source_customer_id": string,"p_target_customer_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "money_posting":
   { Args: { "p_id": string,"p_kind": string }; Returns: {
                 "account_amount": number,"account_currency_code": string,"account_name": string,"exchange_rate_id": string,"financial_account_id": string,"statement_date": string
               }[]
                              },
   ```

   u) immediately after the lines
   ```text
   { Args: { "p_group_code": string,"p_permission_keys": (string)[] }; Returns: number
                              },
   ```
   insert
   ```text
   "my_commission_payouts":
   { Args: { "p_from": string,"p_to": string }; Returns: {
                 "amount": number,"commission_month": string,"currency_code": string,"paid_at": string
               }[]
                              },
   ```

   v) immediately after the lines
   ```text
                 "device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string,"status_code": string,"verified_at": string
               }[]
                              },
   ```
   insert
   ```text
   "open_work_counts":
   { Args: { "p_user_id": string }; Returns: {
                 "kind": string,"open_count": number
               }[]
                              },
   ```

   w) replace the line
   ```text
   { Args: { "p_amount": number,"p_idempotency_key"?: string,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_amount": number,"p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_idempotency_key"?: string,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
   ```

   x) replace the line
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_idempotency_key"?: string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
   ```
   with
   ```text
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_exchange_rate_id"?: string,"p_financial_account_id"?: string,"p_idempotency_key"?: string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
   ```

   The resulting file's Git blob is 1138c5009aebca462c89b36138c868e69b458a6b.

46. Check whether `apps/web/src/lib/rows.ts` contains `/** How often an answer of several pages is read before it is given up as always changing.`; if so record Already Applied when its Git blob is 54402d45a64834824fa2b5d016c1232cfd294c8b, and otherwise stop and report. Otherwise make exactly these 7 edits (the reads of more than one page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   export const MOST_ROWS = 20_000;
   ```
   insert
   ```text
   /** How often an answer of several pages is read before it is given up as always changing. */
   const PASSES = 5;
   ```

   b) immediately after the line
   ```text
    * a very long list is slow but never closes a page.
   ```
   insert
   ```text
    *
    * Pages are separate requests, so a row written between two of them could be missed or counted twice with the count still
    * right. An answer that needed more than one page is therefore read again until two reads in a row say the same.
   ```

   c) immediately after the line
   ```text
   export async function everyRow<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most = MOST_ROWS): Promise<T[]> {
   ```
   insert
   ```text
     let before: string | null = null;
     for (let pass = 0; pass < PASSES; pass += 1) {
       const { rows, pages } = await onePass(what, read, most);
       if (pages <= 1) return rows;
       const now = JSON.stringify(rows);
       if (now === before) return rows;
       before = now;
     }
     throw new Error(`Could not read ${what}`, { cause: "the rows kept changing" });
   }

   /**
    * A row with what a second read says about it. The second read counts only when the row was not saved from before it to
    * after it, so facts of two moments are never joined; otherwise `beside` is null, as when it cannot be read.
    */
   export async function rowWith<R extends { updated_at: string }, T>(row: () => Promise<R | null>, beside: () => Promise<T | null>): Promise<{ row: R; beside: T | null } | null> {
     const before = await row();
     const found = await beside();
     const now = await row();
     return now && { row: now, beside: before?.updated_at === now.updated_at ? found : null };
   }

   async function onePass<T>(what: string, read: (from: number, to: number) => PromiseLike<Page<T>>, most: number): Promise<{ rows: T[]; pages: number }> {
   ```

   d) immediately after the line
   ```text
     const rows: T[] = [];
   ```
   insert
   ```text
     let pages = 0;
   ```

   e) immediately after the line
   ```text
     for (;;) {
   ```
   insert
   ```text
       pages += 1;
   ```

   f) replace the line
   ```text
       if (error?.code === "PGRST103") return rows;
   ```
   with
   ```text
       if (error?.code === "PGRST103") return { rows, pages };
   ```

   g) replace the line
   ```text
       if (rows.length >= count || !data?.length) return rows;
   ```
   with
   ```text
       if (rows.length >= count || !data?.length) return { rows, pages };
   ```

   The resulting file's Git blob is 54402d45a64834824fa2b5d016c1232cfd294c8b.

47. Check whether `apps/web/src/lib/rows.test.ts` contains `import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "./rows";`; if so record Already Applied when its Git blob is 5092eab9e31aae7aa1eb5b4a91266d6d945fcab9, and otherwise stop and report. Otherwise make exactly these 7 edits (unit tests of the long reads), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { everyRow, MOST_ROWS, PAGE_ROWS } from "./rows";
   ```
   with
   ```text
   import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "./rows";
   ```

   b) replace the line
   ```text
     it("reads past the API's row cap, one page at a time, each row once", async () => {
   ```
   with
   ```text
     it("reads past the API's row cap, one page at a time, each row once, and once more to be sure", async () => {
   ```

   c) immediately after the line
   ```text
         [2000, 2999],
   ```
   insert
   ```text
         [0, 999],
         [1000, 1999],
         [2000, 2999],
   ```

   d) immediately after the lines
   ```text
       ]);
     });

   ```
   insert
   ```text
     it("answers a single page in one request", async () => {
       const { asked, read } = view(PAGE_ROWS);
       expect(await everyRow("figures", read)).toHaveLength(PAGE_ROWS);
       expect(asked).toHaveLength(1);
     });

     /** 1,500 rows; before the request numbered `at`, one row is written at the front and the last one goes, so the count stays. */
     function shifting(at: (request: number) => boolean) {
       let request = 0;
       let first = 0;
       return async (from: number, to: number) => {
         request += 1;
         if (at(request)) first -= 1;
         const start = first;
         return { data: Array.from({ length: Math.min(to, 1_499) - from + 1 }, (_, i) => start + from + i), count: 1_500, error: null };
       };
     }

     it("never answers rows of two moments when a row is written between two pages", async () => {
       const rows = await everyRow("figures", shifting((request) => request === 2));
       expect(new Set(rows).size).toBe(1_500);
       expect(rows).toEqual(Array.from({ length: 1_500 }, (_, i) => i - 1));
     });

     it("refuses rows that never stay the same", async () => {
       await expect(everyRow("figures", shifting(() => true))).rejects.toThrow("Could not read figures");
     });

   ```

   e) replace the lines
   ```text
     it("ends at a page past the end when rows went away between pages", async () => {
       let call = 0;
   ```
   with
   ```text
     it("ends at a page past the end when rows went away between pages", async () => {
   ```

   f) replace the lines
   ```text
         call += 1;
         if (call === 1) return { data: Array.from({ length: PAGE_ROWS }, (_, i) => from + i), count: 1_500, error: null };
   ```
   with
   ```text
         if (from === 0) return { data: Array.from({ length: PAGE_ROWS }, (_, i) => from + i), count: 1_500, error: null };
   ```

   g) immediately after the lines
   ```text
     });
   });
   ```
   insert
   ```text

   describe("rowWith", () => {
     /** A refund paid 50 through B, corrected to 55 through A in one save before the read numbered `at` (0 is the first). */
     const refund = (at: number) => {
       let reads = 0;
       const now = () => (reads++ < at ? { updated_at: "1", amount: 50, account: "B" } : { updated_at: "2", amount: 55, account: "A" });
       return rowWith(
         async () => {
           const { updated_at, amount } = now();
           return { updated_at, amount };
         },
         async () => now().account,
       );
     };

     it("joins the two reads only when the row was not saved between them", async () => {
       expect(await refund(3)).toEqual({ row: { updated_at: "1", amount: 50 }, beside: "B" });
       expect(await refund(0)).toEqual({ row: { updated_at: "2", amount: 55 }, beside: "A" });
       for (const at of [1, 2]) expect(await refund(at), String(at)).toEqual({ row: { updated_at: "2", amount: 55 }, beside: null });
     });

     it("answers nothing for a row that is not there", async () => {
       expect(await rowWith(async () => null, async () => "A")).toBeNull();
     });
   });
   ```

   The resulting file's Git blob is 5092eab9e31aae7aa1eb5b4a91266d6d945fcab9.

48. Check whether `apps/web/src/hooks/use-action-state.ts` contains `import { type FormEvent, useActionState as useReactActionState } from "react";`; if so record Already Applied when its Git blob is 05317c4c3e0c928153f4dd3fdbd0b03544cbf423, and otherwise stop and report. Otherwise make exactly these 2 edits (the hook of the writing forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState as useReactActionState } from "react";
   ```
   with
   ```text
   import { type FormEvent, useActionState as useReactActionState } from "react";
   ```

   b) immediately after the lines
   ```text
     return typed;
   }

   ```
   insert
   ```text
   /**
    * For a form with a select or a tick whose value React holds (`onReset={keepTyped}`). React empties a form after its action: such
    * a field then shows, and sends, its first choice again while the page still works with the chosen one.
    */
   export const keepTyped = (event: FormEvent) => event.preventDefault();

   ```

   The resulting file's Git blob is 05317c4c3e0c928153f4dd3fdbd0b03544cbf423.

49. Check whether `apps/web/src/lib/crm.ts` contains `import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "@/lib/rows";`; if so record Already Applied when its Git blob is fb2da56a0c3b58b54cc4bada1e8e750363538449, and otherwise stop and report. Otherwise make exactly these 14 edits (the record reads), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     PAYABLE_INVOICE_STATUSES,
   ```
   insert
   ```text
     debtTotals,
   ```

   b) immediately after the line
   ```text
     type MarginGroup,
   ```
   insert
   ```text
     COLLECT_TASK,
   ```

   c) immediately after the line
   ```text
     REMINDER_KINDS,
   ```
   insert
   ```text
     refundHeld,
   ```

   d) replace the line
   ```text
   import { everyRow, MOST_ROWS, PAGE_ROWS } from "@/lib/rows";
   ```
   with
   ```text
   import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "@/lib/rows";
   ```

   e) replace the line
   ```text
     "id, amount, currency_code, refund_status_code, refund_reason_code, requested_at, created_at, updated_at, customer:customers!refunds_customer_id_fkey(id, full_name)";
   ```
   with
   ```text
     "id, amount, currency_code, refund_status_code, refund_reason_code, requested_at, created_at, customer:customers!refunds_customer_id_fkey(id, full_name)";

   /** What a refund pays, for `refundHeld`. */
   const REFUND_HELD = "payment_direction_code, customer_id, supplier_id, exact_amount:amount::text, currency_code";
   ```

   f) replace the line
   ```text
         `${REFUND_ROW}, completed_at, booking:bookings!refunds_booking_id_fkey(id, title, booking_reference), payment:payments!refunds_original_payment_id_fkey(id, amount, currency_code, paid_at, reference_number), author:users!refunds_created_by_fkey(full_name)`,
   ```
   with
   ```text
         `${REFUND_ROW}, ${REFUND_HELD}, updated_at, completed_at, booking:bookings!refunds_booking_id_fkey(id, title, booking_reference), payment:payments!refunds_original_payment_id_fkey(id, amount, currency_code, paid_at, reference_number), author:users!refunds_created_by_fkey(full_name)`,
   ```

   g) replace the line
   ```text
     return { refund, ...(await eventsFor(`and(entity_type.eq.refund,entity_id.eq.${id})`)) };
   ```
   with
   ```text
     const [posting, history] = await Promise.all([getMoneyPosting("refund", id), eventsFor(`and(entity_type.eq.refund,entity_id.eq.${id})`)]);
     return { refund, posting, ...history };
   ```

   h) replace the lines
   ```text
   /** What a refund holds now, for the same check on a refund move. */
   export async function getRefundState(id: string) {
     const { data, error } = await (await database()).from("refunds").select("refund_status_code").eq("id", id).maybeSingle();
     if (error) return null;
   ```
   with
   ```text
   /** The account a payment or a refund moved through, its rate and its mark; null for a reader without VIEW_FINANCIAL_DOCUMENTS. */
   export async function getMoneyPosting(kind: "payment" | "refund", id: string) {
     const { data, error } = await (await database()).rpc("money_posting", { p_kind: kind, p_id: id }).maybeSingle();
     if (error) fail("the account of this money", error);
   ```

   i) immediately after the lines
   ```text
     if (error) fail("the account of this money", error);
     return data;
   }

   ```
   insert
   ```text
   /** Where a refund stands and what it pays now, for the same check on a refund move; its posting is null when this reader does not get to see it, or when the refund was saved while it was read. */
   export async function getRefundState(id: string) {
     const now = await rowWith(
       async () => (await (await database()).from("refunds").select(`refund_status_code, updated_at, ${REFUND_HELD}`).eq("id", id).maybeSingle()).data,
       () => getMoneyPosting("refund", id).catch(() => null),
     );
     return now && { refund_status_code: now.row.refund_status_code, held: refundHeld(now.row), posting: now.beside };
   }

   ```

   j) immediately after the lines
   ```text
     return listed("customer balances", page, (from, to) => ordered.range(from, to));
   }

   ```
   insert
   ```text
   const DEBT_AGE_ROW = "customer_id, full_name, currency_code, not_late, late_1_30, late_31_60, late_61_90, late_over_90, other_amount, outstanding_balance, oldest_due_date";
   // A view's columns are nullable to the generated types; customer_debt_age fills every one but the oldest due day.
   export type DebtAgeRow = { customer_id: string; full_name: string; currency_code: string; oldest_due_date: string | null } & Omit<DebtAgeTotal, "currency_code">;
   export type DebtAgeTotal = ReturnType<typeof debtTotals>[number];

   /** What customers still owe by how late it is, the longest overdue first, and the company's totals whatever is searched. */
   export async function listDebtAge({ page, q = "" }: { page: number; q?: string }) {
     const db = await database();
     let query = db.from("customer_debt_age").select(DEBT_AGE_ROW, { count: "exact" });
     if (q) query = query.or(ilikeAny(["full_name"], q));
     const ordered = query.order("oldest_due_date", { nullsFirst: false }).order("outstanding_balance", { ascending: false }).order("customer_id").order("currency_code");
     const [{ rows, total }, all] = await Promise.all([
       listed("debt ages", page, (from, to) => ordered.range(from, to)),
       everyRow("the debt totals", (from, to) =>
         db.from("customer_debt_age").select(DEBT_AGE_ROW, { count: "exact" }).order("customer_id").order("currency_code").range(from, to),
       ),
     ]);
     const collectors = await collectorsOf([...new Set((rows as DebtAgeRow[]).map((row) => row.customer_id))]);
     return { rows: rows as DebtAgeRow[], total, totals: debtTotals(all as DebtAgeRow[]), collectors };
   }

   export type Collectors = Awaited<ReturnType<typeof collectorsOf>>;

   /** Who collects these customers' debts: the open "collect payment" task due first that names someone, as RLS shows it. */
   async function collectorsOf(customers: string[]) {
     const found = new Map<string, { name: string; due: string | null }>();
     if (!customers.length) return found;
     const { data, error } = await (await database())
       .from("tasks")
       .select("related_entity_id, due_at, owner:users!tasks_owner_user_id_fkey(full_name), department:departments!tasks_owner_department_id_fkey(name)")
       .eq("related_entity_type", "customer")
       .eq("task_type_code", COLLECT_TASK)
       .eq("is_archived", false)
       .in("task_status_code", [...OPEN_TASK_STATUSES])
       .in("related_entity_id", customers)
       .order("due_at", { ascending: true, nullsFirst: false })
       .order("id");
     if (error) fail("collection tasks", error);
     for (const task of data) {
       const name = task.owner?.full_name ?? task.department?.name;
       if (name && task.related_entity_id && !found.has(task.related_entity_id)) found.set(task.related_entity_id, { name, due: task.due_at });
     }
     return found;
   }

   ```

   k) replace the line
   ```text
     const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["payment_method", "refund_reason_code"]), getTenantCurrency()]);
   ```
   with
   ```text
     const [keys, codes, currency] = await Promise.all([getPermissionKeys(), catalogCodes(["payment_method", "refund_reason_code", "expense_category"]), getTenantCurrency()]);
   ```

   l) immediately after the lines
   ```text
       methods: codes.get("payment_method") ?? [],
       refundReasons: codes.get("refund_reason_code") ?? [],
   ```
   insert
   ```text
       expenseCategories: codes.get("expense_category") ?? [],
   ```

   m) immediately after the lines
   ```text
     return data.filter((g) => live(g, now)).map(roleGrant);
   }

   ```
   insert
   ```text
   /** What a member has open, by kind, as far as the viewer may open it (open_work_counts): what a handover would move. */
   const OPEN_WORK = ["lead", "quotation", "booking", "service", "task", "conversation"] as const;

   export async function listOpenWork(userId: string) {
     const supabase = await database();
     const { data, error } = await supabase.rpc("open_work_counts", { p_user_id: userId });
     if (error) throw new Error(`open work: ${error.message}`);
     return OPEN_WORK.flatMap((kind) => {
       const row = data.find((r) => r.kind === kind);
       return row ? [{ kind, count: row.open_count }] : [];
     });
   }

   ```

   n) immediately after the line
   ```text
       mayManageMember,
   ```
   insert
   ```text
       // Handing over what they have open asks the key and the reach over them (hand_over_work), signed in or not.
       mayHandOver: options.mayManageUsers && reaches(manager, id, position),
   ```

   The resulting file's Git blob is fb2da56a0c3b58b54cc4bada1e8e750363538449.

50. Check whether `apps/web/src/lib/crm-forms.ts` contains `/** The decimals a currency has: two for a pound, three for a Kuwaiti dinar, none for a ye`; if so record Already Applied when its Git blob is e978e4d5732f5278ba1047aed17bf228ce7f2439, and otherwise stop and report. Otherwise make exactly these 17 edits (the form parsers), each matched once, and change nothing else:

   a) replace the line
   ```text
   export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "seasonTaken" | "needsApproval" | "priceChanged" | "noFile" | "failed";
   ```
   with
   ```text
   export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "seasonTaken" | "nameTaken" | "accountOff" | "onStatement" | "commissionPaid" | "rateLater" | "needsApproval" | "priceChanged" | "noFile" | "failed";
   ```

   b) immediately after the line
   ```text
   const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
   ```
   insert
   ```text
   /** The decimals a currency has: two for a pound, three for a Kuwaiti dinar, none for a yen. The database holds the same. */
   export const currencyDecimals = (currency: string) =>
     CURRENCY.test(currency) ? (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2) : 2;
   /** The money of an account or an expense, in the currency's own steps, for a field's `pattern` and for the check here. */
   export const amountPattern = (currency: string) => {
     const decimals = currencyDecimals(currency);
     return decimals ? `\\d{1,12}(\\.\\d{1,${decimals}})?` : "\\d{1,12}";
   };
   const amountOf = (currency: string) => new RegExp(`^${amountPattern(currency)}$`);
   ```

   c) immediately after the lines
   ```text
     return { ok: true, value: { quotationId, serviceTypeCode, quantity: Number(quantity), unitPrice: Number(price), description, category: isPilgrimage(serviceTypeCode) ? category : null, since: replaySince(fields, now) } };
   }

   ```
   insert
   ```text
   /** A draft quotation's line corrected in place, or taken off, which the database reads as quantity zero (correct_quotation_item). */
   export function parseQuotationLineForm(fields: Fields): Parsed<{ itemId: string; quantity: number; unitPrice: number; description: string | null }> {
     const itemId = uuid(fields, "itemId");
     if (itemId && text(fields, "do") === "remove") return { ok: true, value: { itemId, quantity: 0, unitPrice: 0, description: null } };
     const quantity = text(fields, "quantity");
     const price = text(fields, "unitPrice");
     const description = line(fields, "description", 500);
     if (!itemId || description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
     return { ok: true, value: { itemId, quantity: Number(quantity), unitPrice: Number(price), description } };
   }

   ```

   d) replace the line
   ```text
   function money(fields: Fields, name: string) {
   ```
   with
   ```text
   function money(fields: Fields, name: string, shape = AMOUNT) {
   ```

   e) replace the line
   ```text
     return AMOUNT.test(value) && Number(value) > 0 ? Number(value) : undefined;
   ```
   with
   ```text
     return shape.test(value) && Number(value) > 0 ? Number(value) : undefined;
   ```

   f) replace the line
   ```text
   export type PaymentInput = { invoiceId: string; amount: number; methodCode: string; paidAt: string | null; reference: string | null; key: string };
   ```
   with
   ```text
   export type PaymentInput = AccountUse & { invoiceId: string; amount: number; methodCode: string; paidAt: string | null; reference: string | null; key: string };
   ```

   g) replace the lines
   ```text
     if (!idempotencyKey || !invoiceId || amount === undefined || !methodCode || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { invoiceId, amount, methodCode, paidAt: at, reference, key: idempotencyKey } };
   ```
   with
   ```text
     const use = accountUse(fields);
     if (!idempotencyKey || !invoiceId || amount === undefined || !methodCode || at === undefined || reference === undefined || !use) return { ok: false };
     return { ok: true, value: { invoiceId, amount, methodCode, paidAt: at, reference, key: idempotencyKey, ...use } };
   ```

   h) replace the line
   ```text
   export const parseRefundMoveForm = (fields: Fields) => parseDeskMove(fields, REFUND_MOVES);
   ```
   with
   ```text
   /** A refund's move, on the refund as it was last saved when the page showed it. Only the one that pays it out names the account the money left. */
   export function parseRefundMoveForm(fields: Fields): Parsed<DeskMoveInput & AccountUse & { seen: string; held: string }> {
     const move = parseDeskMove(fields, REFUND_MOVES);
     const use = accountUse(fields);
     const seen = text(fields, "seen");
     const held = text(fields, "held");
     if (!move.ok || !use || !seen || !held) return { ok: false };
     return { ok: true, value: { ...move.value, seen, held, ...(move.value.to === "completed" ? use : { accountId: null, rateId: null }) } };
   }
   ```

   i) replace the line
   ```text
   export type SupplierPaymentInput = { supplierId: string; amount: number; methodCode: string; bookingId: string | null; paidAt: string | null; reference: string | null; key: string };
   ```
   with
   ```text
   export type SupplierPaymentInput = AccountUse & { supplierId: string; amount: number; methodCode: string; bookingId: string | null; paidAt: string | null; reference: string | null; key: string };
   ```

   j) replace the lines
   ```text
     if (!idempotencyKey || !supplierId || amount === undefined || !methodCode || bookingId === undefined || at === undefined || reference === undefined) return { ok: false };
     return { ok: true, value: { supplierId, amount, methodCode, bookingId, paidAt: at, reference, key: idempotencyKey } };
   ```
   with
   ```text
     const use = accountUse(fields);
     if (!idempotencyKey || !supplierId || amount === undefined || !methodCode || bookingId === undefined || at === undefined || reference === undefined || !use) return { ok: false };
     return { ok: true, value: { supplierId, amount, methodCode, bookingId, paidAt: at, reference, key: idempotencyKey, ...use } };
   ```

   k) immediately after the lines
   ```text
     return { ok: true, value: { userId, fullName, phone: phone ?? "" } };
   }

   ```
   insert
   ```text
   /** A member's open work handed to one colleague (hand_over_work); the database asks for the reason too. */
   export type HandoverInput = { userId: string; toUserId: string; reason: string };

   export function parseHandoverForm(fields: Fields): Parsed<HandoverInput> {
     const userId = uuid(fields, "userId");
     const toUserId = uuid(fields, "toUserId");
     const why = reason(fields);
     if (!userId || !toUserId || toUserId === userId || !why.ok || !why.value) return { ok: false };
     return { ok: true, value: { userId, toUserId, reason: why.value } };
   }

   ```

   l) immediately after the line
   ```text
     if (code === "22023" && message.includes("idempotency key reused")) return "conflict";
   ```
   insert
   ```text
     // Someone else took the line off since the page loaded; whoever sees the line can open its quotation.
     if (message.includes("quotation line is not in your tenant")) return "stale";
   ```

   m) immediately after the line
   ```text
         "the package was changed since you opened it",
   ```
   insert
   ```text
         "the refund was changed since you opened it",
   ```

   n) immediately after the line
   ```text
         "the quotation was changed since you opened it",
   ```
   insert
   ```text
         "a line can only be corrected on a draft quotation",
   ```

   o) immediately after the line
   ```text
         "already has services typed by hand",
   ```
   insert
   ```text
         "this expense is cancelled",
         "some of these lines changed since you opened the page",
   ```

   p) immediately after the line
   ```text
     if (message.includes("pilgrimage_season_places_in_use_key")) return "seasonTaken";
   ```
   insert
   ```text
     if (message.includes("financial_accounts_tenant_name_key")) return "nameTaken";
     if (message.includes("money account is switched off")) return "accountOff";
     if (message.includes("take the mark off first")) return "onStatement";
     if (message.includes("expenses_one_commission_per_month_key")) return "commissionPaid";
     if (message.includes("exchange rate starts after the money moved")) return "rateLater";
   ```

   q) immediately after the lines
   ```text
   export const parseSeasonPlacesId = (fields: Fields) => uuid(fields, "placesId") ?? null;

   ```
   insert
   ```text
   const RATE = /^\d{1,9}(\.\d{1,8})?$/;
   const currencyCode = (fields: Fields, name: string) => (CURRENCY.test(text(fields, name)) ? text(fields, name) : null);

   export type MoneyAccountInput = { name: string; type: string; currency: string; opening: number };

   /** A cash box or bank account; what was in it may be nothing or below zero (an overdraft). */
   export function parseMoneyAccountForm(fields: Fields): Parsed<MoneyAccountInput> {
     const name = line(fields, "name", 100);
     const type = code(fields, "type");
     const currency = currencyCode(fields, "currency");
     const opening = text(fields, "opening") || "0";
     if (!name || !type || !currency || !amountOf(currency).test(opening.replace(/^-/, ""))) return { ok: false };
     return { ok: true, value: { name, type, currency, opening: Number(opening) } };
   }

   /** One change of an account: its name, or on or off. */
   export function parseMoneyAccountChange(fields: Fields): Parsed<{ id: string; change: { name: string } | { is_active: boolean } }> {
     const id = uuid(fields, "id");
     const name = line(fields, "name", 100);
     const act = text(fields, "do");
     if (!id) return { ok: false };
     if (act === "on" || act === "off") return { ok: true, value: { id, change: { is_active: act === "on" } } };
     return act === "rename" && name ? { ok: true, value: { id, change: { name } } } : { ok: false };
   }

   export type RateInput = { from: string; to: string; rate: number; at: string | null; source: string; key: string };

   /** An exchange rate between two currencies with its source, from now or an earlier time on. */
   export function parseRateForm(fields: Fields, now = Date.now()): Parsed<RateInput> {
     const from = currencyCode(fields, "from");
     const to = currencyCode(fields, "to");
     const rate = text(fields, "rate");
     const at = paidAt(fields, now);
     const source = line(fields, "source", 200);
     const key = uuid(fields, "idempotencyKey");
     if (!key || !from || !to || from === to || !RATE.test(rate) || !(Number(rate) > 0) || at === undefined || !source) return { ok: false };
     return { ok: true, value: { from, to, rate: Number(rate), at, source, key } };
   }

   type AccountUse = { accountId: string | null; rateId: string | null };

   /** The account money goes through (optional) and, when its currency differs, the recorded rate. A rate needs an account. */
   function accountUse(fields: Fields): AccountUse | null {
     const accountId = uuid(fields, "accountId");
     const rateId = uuid(fields, "rateId");
     if (accountId === undefined || rateId === undefined || (rateId && !accountId)) return null;
     return { accountId, rateId };
   }

   const PLACED_KINDS = ["customer_payment", "supplier_payment", "customer_refund", "supplier_refund", "office_expense"];

   /** The table that holds a payment or a refund by the kind of its line. */
   export const placedTable = (kind: string) => (kind.endsWith("payment") ? "payments" : "refunds");

   type PlaceMoneyInput = { kind: string; id: string; seen: string; accountId: string; rateId: string | null };

   /** Money recorded without an account, when the page saw a payment or a refund last saved, and the account it went through. */
   export function parsePlaceMoneyForm(fields: Fields): Parsed<PlaceMoneyInput> {
     const kind = text(fields, "kind");
     const id = uuid(fields, "id");
     const seen = text(fields, "seen");
     const use = accountUse(fields);
     if (!PLACED_KINDS.includes(kind) || !id || (!seen && kind !== "office_expense") || !use?.accountId) return { ok: false };
     return { ok: true, value: { kind, id, seen, accountId: use.accountId, rateId: use.rateId } };
   }

   export type ExpenseInput = AccountUse & {
     category: string;
     amount: number;
     currency: string;
     branchId: string | null;
     paidAt: string | null;
     /** The Cairo month the typed time falls in, so the list opens where the expense is. */
     month: string | null;
     paidTo: string | null;
     reference: string | null;
     note: string | null;
     key: string;
   };

   /** An office expense by the limits of public.expenses; an empty branch means the whole company, an empty time now. */
   export function parseExpenseForm(fields: Fields, now = Date.now()): Parsed<ExpenseInput> {
     const key = uuid(fields, "idempotencyKey");
     const category = code(fields, "category");
     const currency = currencyCode(fields, "currency");
     const amount = money(fields, "amount", amountOf(currency ?? ""));
     const branchId = uuid(fields, "branchId");
     const at = paidAt(fields, now);
     const paidTo = line(fields, "paidTo", 200);
     const reference = line(fields, "reference", 100);
     const note = line(fields, "note", 500);
     const use = accountUse(fields);
     if (!key || !category || amount === undefined || !currency || !use) return { ok: false };
     if (branchId === undefined || at === undefined || paidTo === undefined || reference === undefined || note === undefined) return { ok: false };
     const month = at ? text(fields, "paidAt").slice(0, 7) : null;
     return { ok: true, value: { category, amount, currency, branchId, paidAt: at, month, paidTo, reference, note, key, ...use } };
   }

   export type CommissionInput = AccountUse & {
     userId: string;
     /** The month the commission was earned in, "YYYY-MM". */
     month: string;
     amount: number;
     currency: string;
     paidAt: string | null;
     reference: string | null;
     note: string | null;
   };

   /** One employee's commission for one month and currency, by the limits of public.expenses; an empty time means now. */
   export function parseCommissionForm(fields: Fields, now = Date.now()): Parsed<CommissionInput> {
     const userId = uuid(fields, "userId");
     const month = text(fields, "month");
     const currency = currencyCode(fields, "currency");
     const amount = money(fields, "amount", amountOf(currency ?? ""));
     const at = paidAt(fields, now);
     const reference = line(fields, "reference", 100);
     const note = line(fields, "note", 500);
     const use = accountUse(fields);
     if (!userId || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(month) || amount === undefined || !currency || !use) return { ok: false };
     if (at === undefined || reference === undefined || note === undefined) return { ok: false };
     return { ok: true, value: { userId, month, amount, currency, paidAt: at, reference, note, ...use } };
   }

   /** What a refund pays, to whom and which way, exactly: its amount is the database's own text, never a rounded number. */
   export const refundHeld = (r: { payment_direction_code: string; customer_id: string | null; supplier_id: string | null; exact_amount: string; currency_code: string }) =>
     [r.payment_direction_code, r.customer_id ?? "-", r.supplier_id ?? "-", r.exact_amount, r.currency_code].join(" ");

   /**
    * Whether a refund already stands where this press wanted it, holding what the page showed. Paid out by someone else through
    * another account, or at another rate, is not that. When the account is not shown to this person, a paid refund cannot be told to be theirs.
    */
   export const refundIsDone = (
     { refund_status_code, held, posting }: { refund_status_code: string; held: string; posting: { financial_account_id: string | null; exchange_rate_id: string | null } | null },
     { to, held: shown, accountId, rateId }: { to: string; held: string } & AccountUse,
   ) => refund_status_code === to && held === shown && (posting ? posting.financial_account_id === accountId && posting.exchange_rate_id === rateId : to !== "completed");

   /** The cancel of an expense, with its reason. */
   export function parseExpenseCancelForm(fields: Fields): Parsed<{ id: string; reason: string }> {
     const id = uuid(fields, "id");
     const reason = line(fields, "reason", 500);
     return id && reason ? { ok: true, value: { id, reason } } : { ok: false };
   }

   /** The lines one save marks, and the unseen lines one page shows. */
   export const STATEMENT_LINES_MAX = 500;

   /** A line and the version the database gave with it, sent back untouched, so a line changed since is refused. */
   export type StatementLine = { id: string; version: string };

   /** One line in one form value: a tick sends all of it or nothing. */
   export const statementLineValue = ({ id, version }: StatementLine) => `${id}|${version}`;

   /** A payment, a refund and an expense may hold the same id, so a tick remembers the kind too. */
   export const tickOf = ({ kind, id }: { kind: string; id: string }) => `${kind} ${id}`;

   /**
    * The lines that can be ticked and those that are. An older line whose amount in this account is not known has no version
    * and is marked by nobody; a saved line leaves the list, so its tick does not count again.
    */
   export function tickedLines<T extends StatementLine & { kind: string }>(lines: readonly T[], ticked: ReadonlySet<string>) {
     const known = lines.filter((line) => line.version);
     return { known, chosen: known.filter((line) => ticked.has(tickOf(line))) };
   }

   function statementLine(value: string): StatementLine | null {
     const [id, version, more] = value.split("|");
     return more === undefined && isUuid(id) && /^[0-9a-f]{32}$/.test(version ?? "") ? { id, version } : null;
   }

   /** The ticked lines of an account and the statement they were seen on; `date` is null when the mark is taken off. */
   export function parseStatementForm(fields: Fields & ListFields): Parsed<{ accountId: string; lines: StatementLine[]; date: string | null }> {
     const accountId = uuid(fields, "accountId");
     const lines = [...new Set(fields.getAll("line").map((v) => String(v).toLowerCase()))].map(statementLine).filter((l) => l !== undefined);
     const off = text(fields, "off") === "1";
     const date = day(fields, "date");
     if (!accountId || !lines.length || lines.length > STATEMENT_LINES_MAX || (off ? date !== null : !date)) return { ok: false };
     const read = lines.filter((l) => l !== null);
     return read.length === lines.length ? { ok: true, value: { accountId, lines: read, date: date ?? null } } : { ok: false };
   }

   ```

   The resulting file's Git blob is e978e4d5732f5278ba1047aed17bf228ce7f2439.

51. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `parseMoneyAccountChange,`; if so record Already Applied when its Git blob is c369003a7e3114c928d80091ab037a33cfc9031d, and otherwise stop and report. Otherwise make exactly these 12 edits (unit tests of the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseTripPackageForm,
   ```
   insert
   ```text
     parseMoneyAccountChange,
     parseMoneyAccountForm,
   ```

   b) immediately after the line
   ```text
     parsePaymentForm,
   ```
   insert
   ```text
     parseCommissionForm,
     parseExpenseCancelForm,
     parseStatementForm,
     STATEMENT_LINES_MAX,
     refundHeld,
     refundIsDone,
     statementLineValue,
     tickedLines,
     tickOf,
     parseExpenseForm,
     parsePlaceMoneyForm,
     parseRateForm,
   ```

   c) immediately after the line
   ```text
     parseManifestForm,
   ```
   insert
   ```text
     parseHandoverForm,
   ```

   d) immediately after the line
   ```text
     parseQuotationItemForm,
   ```
   insert
   ```text
     parseQuotationLineForm,
   ```

   e) immediately after the lines
   ```text
   } from "./crm-forms";

   ```
   insert
   ```text
   const SEEN = "2026-12-26T10:00:00.123456+00:00";
   ```

   f) immediately after the lines
   ```text
       expect(parsePriceCapId(form({ capId: "1; drop" }))).toBeNull();
     });
   });

   ```
   insert
   ```text
   describe("parseQuotationLineForm", () => {
     const fixed = (over: Record<string, string> = {}) => form({ itemId: KEY, quantity: "2", unitPrice: "850.50", description: " Half board ", ...over });
     it("reads a corrected line, and a line taken off whatever else was typed", () => {
       expect(parseQuotationLineForm(fixed())).toEqual({ ok: true, value: { itemId: KEY, quantity: 2, unitPrice: 850.5, description: "Half board" } });
       expect(parseQuotationLineForm(fixed({ unitPrice: "0", description: "" }))).toMatchObject({ ok: true, value: { unitPrice: 0, description: null } });
       expect(parseQuotationLineForm(fixed({ do: "remove", quantity: "", unitPrice: "x" }))).toEqual({ ok: true, value: { itemId: KEY, quantity: 0, unitPrice: 0, description: null } });
     });
     it("refuses a missing or zero quantity, a bad price, a forged line and a long description", () => {
       for (const over of <Record<string, string>[]>[
         { quantity: "" },
         { quantity: "0" },
         { quantity: "-1" },
         { unitPrice: "" },
         { unitPrice: "-5" },
         { itemId: "x" },
         { itemId: "x", do: "remove" },
         { description: "a".repeat(501) },
       ]) {
         expect(parseQuotationLineForm(fixed(over))).toEqual({ ok: false });
       }
     });
     it("tells a line that moved on from one the caller may not touch", () => {
       expect(writeError({ code: "42501", message: "the quotation line is not in your tenant" })).toBe("stale");
       expect(writeError({ code: "23514", message: "a line can only be corrected on a draft quotation (status: sent)" })).toBe("stale");
       expect(writeError({ code: "42501", message: "permission denied: CREATE_QUOTATION" })).toBe("denied");
     });
   });

   ```

   g) replace the line
   ```text
       expect(parsePaymentForm(form(pay), NOW_F)).toEqual({ ok: true, value: { invoiceId: KEY, amount: 500, methodCode: "bank_transfer", paidAt: "2026-12-05T09:30:00.000Z", reference: "TRX-77", key: SEND } });
   ```
   with
   ```text
       expect(parsePaymentForm(form(pay), NOW_F)).toEqual({ ok: true, value: { invoiceId: KEY, amount: 500, methodCode: "bank_transfer", paidAt: "2026-12-05T09:30:00.000Z", reference: "TRX-77", key: SEND, accountId: null, rateId: null } });
   ```

   h) immediately after the lines
   ```text
         expect(parsePaymentForm(form({ ...pay, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   ```
   insert
   ```text
     it("reads the account money goes through, and a rate only with an account", () => {
       const pay = { invoiceId: KEY, amount: "500", method: "cash", idempotencyKey: SEND };
       expect(parsePaymentForm(form({ ...pay, accountId: OTHER }), NOW_F)).toMatchObject({ ok: true, value: { accountId: OTHER, rateId: null } });
       expect(parsePaymentForm(form({ ...pay, accountId: OTHER, rateId: KEY }), NOW_F)).toMatchObject({ ok: true, value: { accountId: OTHER, rateId: KEY } });
       for (const over of <Record<string, string>[]>[{ rateId: KEY }, { accountId: "42" }, { accountId: OTHER, rateId: "x" }]) {
         expect(parsePaymentForm(form({ ...pay, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
         expect(parseSupplierPaymentForm(form({ supplierId: KEY, amount: "5", method: "cash", idempotencyKey: SEND, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
       }
       // Only the move that pays a refund out may name an account.
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "processing", to: "completed", accountId: OTHER, rateId: KEY }))).toMatchObject({ ok: true, value: { accountId: OTHER, rateId: KEY } });
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "requested", to: "approved", accountId: OTHER }))).toMatchObject({ ok: true, value: { accountId: null, rateId: null } });
       const loose = { kind: "supplier_payment", id: KEY, seen: SEEN, accountId: OTHER };
       expect(parsePlaceMoneyForm(form(loose))).toEqual({
         ok: true,
         value: { kind: "supplier_payment", id: KEY, seen: SEEN, accountId: OTHER, rateId: null },
       });
       for (const over of <Record<string, string>[]>[{ accountId: "" }, { id: "" }, { kind: "opening" }, { accountId: "", rateId: KEY }, { seen: "" }, { kind: "customer_refund", seen: "" }]) {
         expect(parsePlaceMoneyForm(form({ ...loose, ...over })), JSON.stringify(over)).toEqual({ ok: false });
       }
       // An expense's money is never rewritten, so its form has no time to send back.
       expect(parsePlaceMoneyForm(form({ ...loose, kind: "office_expense", seen: "" }))).toMatchObject({ ok: true, value: { kind: "office_expense", id: KEY } });
     });
     it("reads a money account, its one change and an exchange rate", () => {
       const box = { name: " Main  box ", type: "cash", currency: "EGP", opening: "1000.50" };
       expect(parseMoneyAccountForm(form(box))).toMatchObject({ ok: true, value: { type: "cash", currency: "EGP", opening: 1000.5 } });
       expect(parseMoneyAccountForm(form({ ...box, opening: "" }))).toMatchObject({ ok: true, value: { opening: 0 } });
       expect(parseMoneyAccountForm(form({ ...box, opening: "-250" }))).toMatchObject({ ok: true, value: { opening: -250 } });
       // A Kuwaiti dinar has a thousand fils.
       expect(parseMoneyAccountForm(form({ ...box, currency: "KWD", opening: "-1.234" }))).toMatchObject({ ok: true, value: { opening: -1.234 } });
       for (const over of <Record<string, string>[]>[{ name: " " }, { type: "" }, { currency: "egp" }, { currency: "" }, { opening: "1.2345" }, { opening: "1.234" }, { opening: "ten" }]) {
         expect(parseMoneyAccountForm(form({ ...box, ...over })), JSON.stringify(over)).toEqual({ ok: false });
       }
       expect(parseMoneyAccountChange(form({ id: KEY, name: "Safe", do: "rename" }))).toEqual({ ok: true, value: { id: KEY, change: { name: "Safe" } } });
       expect(parseMoneyAccountChange(form({ id: KEY, name: "Safe", do: "off" }))).toEqual({ ok: true, value: { id: KEY, change: { is_active: false } } });
       expect(parseMoneyAccountChange(form({ id: KEY, name: "", do: "on" }))).toEqual({ ok: true, value: { id: KEY, change: { is_active: true } } });
       for (const over of <Record<string, string>[]>[{ id: "" }, { name: " " }, { do: "" }, { do: "delete" }]) {
         expect(parseMoneyAccountChange(form({ id: KEY, name: "Safe", do: "rename", ...over })), JSON.stringify(over)).toEqual({ ok: false });
       }
       const rate = { from: "SAR", to: "EGP", rate: "14.6", source: "Bank sell rate", paidAt: "2026-12-05T11:30", idempotencyKey: SEND };
       expect(parseRateForm(form(rate), NOW_F)).toEqual({ ok: true, value: { from: "SAR", to: "EGP", rate: 14.6, at: "2026-12-05T09:30:00.000Z", source: "Bank sell rate", key: SEND } });
       for (const over of <Record<string, string>[]>[{ to: "SAR" }, { rate: "0" }, { rate: "-1" }, { rate: "1.123456789" }, { rate: "" }, { source: "" }, { from: "" }, { paidAt: "2026-12-06T12:00" }, { idempotencyKey: "" }, { idempotencyKey: "x" }]) {
         expect(parseRateForm(form({ ...rate, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
     it("reads an office expense and its cancel", () => {
       const rent = { category: "office", amount: "1500.50", currency: "EGP", branchId: OTHER, paidAt: "2026-12-05T11:30", paidTo: "Landlord", note: "Rent", idempotencyKey: SEND };
       expect(parseExpenseForm(form(rent), NOW_F)).toEqual({
         ok: true,
         value: {
           category: "office",
           amount: 1500.5,
           currency: "EGP",
           branchId: OTHER,
           paidAt: "2026-12-05T09:30:00.000Z",
           month: "2026-12",
           paidTo: "Landlord",
           reference: null,
           note: "Rent",
           key: SEND,
           accountId: null,
           rateId: null,
         },
       });
       expect(parseExpenseForm(form({ ...rent, amount: "7.125", currency: "KWD" }), NOW_F)).toMatchObject({ ok: true, value: { amount: 7.125 } });
       expect(parseExpenseForm(form({ category: "other", amount: "1", currency: "USD", idempotencyKey: SEND }), NOW_F)).toMatchObject({ ok: true, value: { branchId: null, paidAt: null, month: null } });
       for (const over of <Record<string, string>[]>[{ category: "" }, { amount: "0" }, { amount: "1.2345" }, { amount: "0.001" }, { amount: "7.5", currency: "JPY" }, { amount: "7.1255", currency: "KWD" }, { amount: "" }, { currency: "" }, { branchId: "x" }, { paidAt: "2099-01-01T10:00" }, { paidTo: "x".repeat(201) }, { rateId: KEY }, { idempotencyKey: "" }]) {
         expect(parseExpenseForm(form({ ...rent, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
       }
       expect(parseExpenseCancelForm(form({ id: KEY, reason: " Typed twice " }))).toEqual({ ok: true, value: { id: KEY, reason: "Typed twice" } });
       for (const over of <Record<string, string>[]>[{ id: "" }, { reason: " " }, { reason: "x".repeat(501) }]) {
         expect(parseExpenseCancelForm(form({ id: KEY, reason: "Typed twice", ...over })), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
     it("reads a commission payout for one employee and month", () => {
       const pay = { userId: OTHER, month: "2026-11", amount: "332.15", currency: "EGP", paidAt: "2026-12-05T11:30", reference: "T-9", note: "" };
       expect(parseCommissionForm(form(pay), NOW_F)).toEqual({
         ok: true,
         value: { userId: OTHER, month: "2026-11", amount: 332.15, currency: "EGP", paidAt: "2026-12-05T09:30:00.000Z", reference: "T-9", note: null, accountId: null, rateId: null },
       });
       expect(parseCommissionForm(form({ ...pay, amount: "3.005", currency: "KWD" }), NOW_F)).toMatchObject({ ok: true, value: { amount: 3.005 } });
       for (const over of <Record<string, string>[]>[{ userId: "" }, { month: "" }, { month: "2026-13" }, { month: "2026-11-01" }, { amount: "0" }, { amount: "-5" }, { amount: "0.001" }, { amount: "3.0051", currency: "KWD" }, { currency: "" }, { paidAt: "2099-01-01T10:00" }, { note: "x".repeat(501) }, { rateId: KEY }]) {
         expect(parseCommissionForm(form({ ...pay, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
       }
       expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "expenses_one_commission_per_month_key"' })).toBe("commissionPaid");
       expect(writeError({ code: "42501", message: "nobody records or cancels their own commission" })).toBe("denied");
     });
     it("says what a refund pays with both of its parties, so no change of either is missed", () => {
       const refund = { payment_direction_code: "supplier_refund", customer_id: KEY, supplier_id: OTHER, exact_amount: "50.0000", currency_code: "EGP" };
       const changes = [{}, { supplier_id: KEY }, { supplier_id: null }, { customer_id: null }, { customer_id: null, supplier_id: KEY }, { exact_amount: "55.0000" }, { currency_code: "SAR" }, { payment_direction_code: "customer_refund" }];
       expect(new Set(changes.map((change) => refundHeld({ ...refund, ...change }))).size).toBe(changes.length);
     });
     it("takes a refused refund move for done only when the refund stands as this press asked", () => {
       const HELD = "customer_refund x 50.0000 EGP";
       const paid = { to: "completed", held: HELD, accountId: KEY, rateId: null };
       const now = (refund_status_code: string, posting: { financial_account_id: string | null; exchange_rate_id: string | null } | null) => ({ refund_status_code, held: HELD, posting });
       expect(refundIsDone(now("completed", { financial_account_id: KEY, exchange_rate_id: null }), paid)).toBe(true);
       expect(refundIsDone(now("completed", { financial_account_id: OTHER, exchange_rate_id: null }), paid)).toBe(false);
       expect(refundIsDone(now("completed", { financial_account_id: KEY, exchange_rate_id: OTHER }), paid)).toBe(false);
       expect(refundIsDone(now("approved", { financial_account_id: KEY, exchange_rate_id: null }), paid)).toBe(false);
       // The same account paid out another amount: that is somebody else's payout.
       expect(refundIsDone({ ...now("completed", { financial_account_id: KEY, exchange_rate_id: null }), held: "customer_refund x 55.0000 EGP" }, paid)).toBe(false);
       // The account is hidden from this person: a paid refund may be someone else's payout, an approved one has no account.
       expect(refundIsDone(now("completed", null), paid)).toBe(false);
       expect(refundIsDone(now("completed", null), { to: "completed", held: HELD, accountId: null, rateId: null })).toBe(false);
       expect(refundIsDone(now("approved", null), { to: "approved", held: HELD, accountId: null, rateId: null })).toBe(true);
       expect(refundIsDone(now("approved", null), { to: "approved", held: "customer_refund x 55.0000 EGP", accountId: null, rateId: null })).toBe(false);
     });
     it("reads the lines ticked against a statement, and a mark taken off", () => {
       const seen = [
         { id: KEY, version: "0123456789abcdef0123456789abcdef" },
         { id: OTHER, version: "fedcba9876543210fedcba9876543210" },
       ];
       const [first, second] = seen.map(statementLineValue);
       const ticks = (over: Record<string, string>, lines: string[] = [first, second]) => {
         const data = form({ accountId: KEY, date: "2026-12-20", ...over });
         for (const id of lines) data.append("line", id);
         return parseStatementForm(data);
       };
       expect(ticks({})).toEqual({ ok: true, value: { accountId: KEY, lines: seen, date: "2026-12-20" } });
       // The same line twice is one line; taking a mark off sends no date.
       expect(ticks({}, [first, first.toUpperCase()])).toMatchObject({ ok: true, value: { lines: [seen[0]] } });
       expect(ticks({ off: "1", date: "" }, [first])).toEqual({ ok: true, value: { accountId: KEY, lines: [seen[0]], date: null } });
       // Without a date nothing is taken off by accident: it must be asked for.
       for (const over of <Record<string, string>[]>[{ date: "" }, { date: "2026-02-30" }, { accountId: "" }, { accountId: "x" }, { off: "1" }]) {
         expect(ticks(over), JSON.stringify(over)).toEqual({ ok: false });
       }
       expect(ticks({}, [])).toEqual({ ok: false });
       // A line without the version it was shown with is not a line.
       for (const bad of ["x", KEY, `${KEY}|`, `${KEY}|0123`, `${KEY}|${"g".repeat(32)}`, `x|${seen[0].version}`, `${first}|1`]) expect(ticks({}, [first, bad]), bad).toEqual({ ok: false });
       const many = Array.from({ length: STATEMENT_LINES_MAX + 1 }, (_, i) => statementLineValue({ ...seen[0], id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` }));
       expect(ticks({}, many)).toEqual({ ok: false });
       expect(ticks({}, many.slice(1))).toMatchObject({ ok: true });
     });
     it("ticks a statement line by its kind and id, and never one that has no version", () => {
       const refund = { id: KEY, kind: "refund", version: "a".repeat(32) };
       const lines = [{ id: KEY, kind: "payment", version: "" }, refund, { ...refund, kind: "expense" }];
       expect(tickedLines(lines, new Set([tickOf(refund)]))).toEqual({ known: lines.slice(1), chosen: [refund] });
       expect(tickedLines(lines, new Set(lines.map(tickOf))).chosen).toEqual(lines.slice(1));
       // A line saved since is no longer listed, and its tick counts no more.
       expect(tickedLines([], new Set([tickOf(refund)])).chosen).toEqual([]);
     });
   ```

   i) replace the lines
   ```text
       expect(parseRefundMoveForm(form({ id: KEY, from: "requested", to: "approved" }))).toMatchObject({ ok: true });
       expect(parseRefundMoveForm(form({ id: KEY, from: "processing", to: "completed" }))).toMatchObject({ ok: true });
       expect(parseRefundMoveForm(form({ id: KEY, from: "completed", to: "cancelled" }))).toEqual({ ok: false });
       expect(parseRefundMoveForm(form({ id: KEY, from: "requested", to: "processing" }))).toEqual({ ok: false });
   ```
   with
   ```text
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "requested", to: "approved" }))).toMatchObject({ ok: true, value: { seen: SEEN } });
       expect(parseRefundMoveForm(form({ id: KEY, held: "x", from: "requested", to: "approved" }))).toEqual({ ok: false });
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, from: "requested", to: "approved" }))).toEqual({ ok: false });
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "processing", to: "completed" }))).toMatchObject({ ok: true });
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "completed", to: "cancelled" }))).toEqual({ ok: false });
       expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "requested", to: "processing" }))).toEqual({ ok: false });
   ```

   j) replace the line
   ```text
         value: { supplierId: KEY, amount: 300.25, methodCode: "cash", bookingId: OTHER, paidAt: null, reference: null, key: SEND },
   ```
   with
   ```text
         value: { supplierId: KEY, amount: 300.25, methodCode: "cash", bookingId: OTHER, paidAt: null, reference: null, key: SEND, accountId: null, rateId: null },
   ```

   k) immediately after the line
   ```text
     it("read a member, a branch and a department, trimmed, a blank optional field as blank", () => {
   ```
   insert
   ```text
       const other = "3f0e8a52-1111-4222-8333-444455556666";
       const work = { userId: KEY, toUserId: other, reason: " Leaves on Thursday " };
       expect(parseHandoverForm(form(work))).toEqual({ ok: true, value: { userId: KEY, toUserId: other, reason: "Leaves on Thursday" } });
       for (const over of [{ userId: "x" }, { toUserId: "" }, { toUserId: KEY }, { reason: " " }]) expect(parseHandoverForm(form({ ...work, ...over }))).toEqual({ ok: false });
   ```

   l) replace the lines
   ```text
   describe("parseTripPackageForm", () => {
     const SEEN = "2026-12-26T10:00:00.123456+00:00";
   ```
   with
   ```text
   describe("parseTripPackageForm", () => {
   ```

   The resulting file's Git blob is c369003a7e3114c928d80091ab037a33cfc9031d.

52. Check whether `apps/web/src/lib/crm-params.ts` contains `import { fromUnits, toUnits } from "@/lib/sales";`; if so record Already Applied when its Git blob is 6b4d3b69ac6a79925ba4c8e274d81cd0b448a32f, and otherwise stop and report. Otherwise make exactly these 3 edits (the page parameters), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
    * reduced here to a known value before it reaches a query. No database access; unit-tested in crm-params.test.ts.
    */

   ```
   insert
   ```text
   import { fromUnits, toUnits } from "@/lib/sales";

   ```

   b) immediately after the lines
   ```text
   export const PAGE_SIZE = 20;

   ```
   insert
   ```text
   /** The ages of what a customer still owes, as the database splits them: whole days past the due day. */
   export const DEBT_AGES = ["not_late", "late_1_30", "late_31_60", "late_61_90", "late_over_90"] as const;

   type DebtAmounts = Record<(typeof DEBT_AGES)[number] | "other_amount" | "outstanding_balance", number>;

   /** The company's debt by age, one line for each currency: two currencies are never added together. */
   export function debtTotals<Row extends DebtAmounts & { currency_code: string }>(rows: readonly Row[]) {
     const totals = new Map<string, DebtAmounts & { currency_code: string }>();
     for (const row of rows) {
       const total = totals.get(row.currency_code) ?? {
         currency_code: row.currency_code, not_late: 0, late_1_30: 0, late_31_60: 0, late_61_90: 0, late_over_90: 0, other_amount: 0, outstanding_balance: 0,
       };
       // Whole units, so that a long list adds up exactly.
       for (const key of [...DEBT_AGES, "other_amount", "outstanding_balance"] as const) total[key] = fromUnits(toUnits(total[key]) + toUnits(row[key]));
       totals.set(row.currency_code, total);
     }
     return [...totals.values()].sort((a, b) => a.currency_code.localeCompare(b.currency_code));
   }

   ```

   c) immediately after the line
   ```text
   export const OPEN_TASK_STATUSES = ["open", "in_progress", "overdue"] as const;
   ```
   insert
   ```text

   /** The task type of someone asked to collect a customer's debt. */
   export const COLLECT_TASK = "collect_payment";
   ```

   The resulting file's Git blob is 6b4d3b69ac6a79925ba4c8e274d81cd0b448a32f.

53. Check whether `apps/web/src/lib/crm-params.test.ts` contains `describe("the totals under the age of debt", () => {`; if so record Already Applied when its Git blob is 42b5dafa891da596ee66ee241700479f3d484963, and otherwise stop and report. Otherwise make exactly these 2 edits (unit tests of the page parameters), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     dayStart,
   ```
   insert
   ```text
     debtTotals,
   ```

   b) immediately after the lines
   ```text
       expect(isPastDue({ status_code: "issued", due_date: null }, now)).toBe(false);
     });
   });
   ```
   insert
   ```text

   describe("the totals under the age of debt", () => {
     const none = { not_late: 0, late_1_30: 0, late_31_60: 0, late_61_90: 0, late_over_90: 0, other_amount: 0, outstanding_balance: 0 };
     it("adds each currency apart, to the cent, and never mixes pounds with riyals", () => {
       const cents = Array.from({ length: 10 }, () => ({ ...none, currency_code: "EGP", late_1_30: 0.1, outstanding_balance: 0.1 }));
       expect(
         debtTotals([
           { ...none, currency_code: "SAR", late_over_90: 70, outstanding_balance: 70 },
           ...cents,
           { ...none, currency_code: "EGP", not_late: 20.55, other_amount: -5.5, outstanding_balance: 15.05 },
         ]),
       ).toEqual([
         { ...none, currency_code: "EGP", not_late: 20.55, late_1_30: 1, other_amount: -5.5, outstanding_balance: 16.05 },
         { ...none, currency_code: "SAR", late_over_90: 70, outstanding_balance: 70 },
       ]);
     });
     it("keeps the third decimal of a currency that has one", () => {
       const fils = { ...none, currency_code: "KWD", not_late: 0.005, outstanding_balance: 0.005 };
       expect(debtTotals([fils, fils, fils])).toEqual([{ ...none, currency_code: "KWD", not_late: 0.015, outstanding_balance: 0.015 }]);
     });
     it("has no total when nobody owes anything", () => {
       expect(debtTotals([])).toEqual([]);
     });
   });
   ```

   The resulting file's Git blob is 42b5dafa891da596ee66ee241700479f3d484963.

54. Check whether `apps/web/src/lib/sales.ts` contains `/** Money is kept to four decimals, so a sum is made of whole ten-thousandths: exact for e`; if so record Already Applied when its Git blob is e6a320aadd06ff77eeba4fa04e7a62fd5b816a6f, and otherwise stop and report. Otherwise make exactly these 11 edits (the sales figures), each matched once, and change nothing else:

   a) replace the line
   ```text
   const cents = (value: Amount) => Math.round(Number(value ?? 0) * 100) || 0;
   ```
   with
   ```text
   /** Money is kept to four decimals, so a sum is made of whole ten-thousandths: exact for every currency, the dinar's three too. */
   const UNITS = 10_000;
   export const toUnits = (value: Amount) => Math.round(Number(value ?? 0) * UNITS) || 0;
   export const fromUnits = (units: number) => units / UNITS;
   ```

   b) replace the line
   ```text
    * Items, sales and commission per currency, summed in cents so decimals do not drift, never mixed across currencies;
   ```
   with
   ```text
    * Items, sales and commission per currency, summed in whole units so decimals do not drift, never mixed across currencies;
   ```

   c) replace the lines
   ```text
       total.sales += cents(row.selling_amount);
       total.commission += cents(row.employee_commission);
   ```
   with
   ```text
       total.sales += toUnits(row.selling_amount);
       total.commission += toUnits(row.employee_commission);
   ```

   d) replace the line
   ```text
       .map(([currency, t]): SalesTotal => ({ currency, items: t.items, sales: t.sales / 100, commission: t.commission / 100 }))
   ```
   with
   ```text
       .map(([currency, t]): SalesTotal => ({ currency, items: t.items, sales: fromUnits(t.sales), commission: fromUnits(t.commission) }))
   ```

   e) replace the line
   ```text
   /** Each named figure added up per currency, by salesTotals' rules: in cents, never mixed, the first figure's largest first. */
   ```
   with
   ```text
   /** Each named figure added up per currency, by salesTotals' rules: in whole units, never mixed, the first figure's largest first. */
   ```

   f) replace the line
   ```text
       const parts = figures.map((figure) => cents(row[figure]));
   ```
   with
   ```text
       const parts = figures.map((figure) => toUnits(row[figure]));
   ```

   g) replace the line
   ```text
       .map(([currency, sums]) => ({ currency, sums: Object.fromEntries(figures.map((figure, i) => [figure, sums[i] / 100])) as Record<K, number> }));
   ```
   with
   ```text
       .map(([currency, sums]) => ({ currency, sums: Object.fromEntries(figures.map((figure, i) => [figure, fromUnits(sums[i])])) as Record<K, number> }));
   }

   /** What was spent per currency and, inside each, per category; the largest first. */
   export function expenseTotals(rows: readonly { currency_code: string; expense_category_code: string; amount: Amount }[]) {
     return currencyTotals(rows, ["amount"]).map(({ currency, sums }) => {
       const inIt = rows.filter((row) => row.currency_code === currency);
       const categories = [...new Set(inIt.map((row) => row.expense_category_code))].map((code) => ({
         code,
         amount: currencyTotals(inIt.filter((row) => row.expense_category_code === code), ["amount"])[0].sums.amount,
       }));
       return { currency, total: sums.amount, categories: categories.sort((a, b) => b.amount - a.amount || a.code.localeCompare(b.code)) };
     });
   }

   export type CommissionSale = { sales_owner_user_id: string | null; seller_name: string | null; currency_code: string | null; commission_total: Amount };
   export type CommissionPayout = { id: string; commission_user_id: string | null; currency_code: string; amount: Amount; paid_at: string; paid_to: string | null };
   export type CommissionRow = { userId: string; name: string; currency: string; earned: number; paid: { amount: number; at: string } | null; difference: number | null };

   /**
    * One row per employee and currency: the commission their sales worked out to and the payout recorded for it. A payout
    * stays even when its sales are gone; sales without a seller, and sellers with neither figure, are left out.
    */
   export function commissionRows(sales: readonly CommissionSale[], payouts: readonly CommissionPayout[], fallback = ""): CommissionRow[] {
     const rows = new Map<string, { userId: string; name: string; currency: string; earned: number; payout?: CommissionPayout }>();
     const row = (userId: string, name: string | null, currency: string) => {
       const key = `${userId} ${currency}`;
       const found = rows.get(key) ?? { userId, name: name ?? "", currency, earned: 0 };
       rows.set(key, found);
       return found;
     };
     for (const sale of sales) {
       if (sale.sales_owner_user_id) row(sale.sales_owner_user_id, sale.seller_name, sale.currency_code ?? fallback).earned += toUnits(sale.commission_total);
     }
     for (const payout of payouts) {
       if (payout.commission_user_id) row(payout.commission_user_id, payout.paid_to, payout.currency_code).payout = payout;
     }
     return [...rows.values()]
       .filter(({ earned, payout }) => earned > 0 || payout)
       .map(({ earned, payout, ...rest }) => ({
         ...rest,
         earned: fromUnits(earned),
         paid: payout ? { amount: Number(payout.amount), at: payout.paid_at } : null,
         difference: payout ? fromUnits(toUnits(payout.amount) - earned) : null,
       }))
       .sort((a, b) => a.name.localeCompare(b.name) || a.currency.localeCompare(b.currency));
   ```

   h) replace the line
   ```text
     const [sold, goal] = [actual, target].map((n) => Math.round(Number(n ?? 0) * 100));
   ```
   with
   ```text
     const [sold, goal] = [actual, target].map(toUnits);
   ```

   i) replace the line
   ```text
     return { share, bar: Math.min(Math.max(share, 0), 1), left: Math.max(goal - sold, 0) / 100 };
   ```
   with
   ```text
     return { share, bar: Math.min(Math.max(share, 0), 1), left: fromUnits(Math.max(goal - sold, 0)) };
   ```

   j) replace the line
   ```text
       for (const { currency, amount } of paidCurrencies(row.paid_by_currency)) source.paid.set(currency, (source.paid.get(currency) ?? 0) + cents(amount));
   ```
   with
   ```text
       for (const { currency, amount } of paidCurrencies(row.paid_by_currency)) source.paid.set(currency, (source.paid.get(currency) ?? 0) + toUnits(amount));
   ```

   k) replace the line
   ```text
         .map(([source, sums]) => ({ ...sums, source, rate: rate(sums), paid: [...sums.paid].map(([currency, sum]) => ({ currency, amount: sum / 100 })).sort((a, b) => a.currency.localeCompare(b.currency)) }))
   ```
   with
   ```text
         .map(([source, sums]) => ({ ...sums, source, rate: rate(sums), paid: [...sums.paid].map(([currency, sum]) => ({ currency, amount: fromUnits(sum) })).sort((a, b) => a.currency.localeCompare(b.currency)) }))
   ```

   The resulting file's Git blob is e6a320aadd06ff77eeba4fa04e7a62fd5b816a6f.

55. Check whether `apps/web/src/lib/sales.test.ts` contains `import { commissionRows, conversionBySource, currencyTotals, expenseTotals, paidCurrencies`; if so record Already Applied when its Git blob is 8ba3ac59e9c6591d33761296c806713dfd880f5a, and otherwise stop and report. Otherwise make exactly these 3 edits (unit tests of the sales figures), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { conversionBySource, currencyTotals, paidCurrencies, salesTotals, targetProgress, teamTotals, toCsv } from "./sales";
   ```
   with
   ```text
   import { commissionRows, conversionBySource, currencyTotals, expenseTotals, paidCurrencies, salesTotals, targetProgress, teamTotals, toCsv } from "./sales";
   ```

   b) immediately after the lines
   ```text
       expect(toCsv(["n"], [[-2], [Number.NaN]])).toBe('\uFEFF"n"\r\n-2\r\n\r\n');
     });
   });

   ```
   insert
   ```text
   describe("expenseTotals", () => {
     const row = (currency_code: string, expense_category_code: string, amount: number | string) => ({ currency_code, expense_category_code, amount });
     it("adds up each currency and its categories apart, in cents, largest first", () => {
       expect(expenseTotals([row("EGP", "office", "0.1"), row("EGP", "bank_fees", 5), row("USD", "advertising", 90), row("EGP", "office", 0.2)])).toEqual([
         { currency: "USD", total: 90, categories: [{ code: "advertising", amount: 90 }] },
         { currency: "EGP", total: 5.3, categories: [{ code: "bank_fees", amount: 5 }, { code: "office", amount: 0.3 }] },
       ]);
     });
     it("keeps the third decimal of a currency that has one", () => {
       const row = (amount: number) => ({ currency_code: "KWD", expense_category_code: "office", amount });
       expect(expenseTotals([row(0.005), row(0.005), row(1.125)])).toEqual([{ currency: "KWD", total: 1.135, categories: [{ code: "office", amount: 1.135 }] }]);
       expect(commissionRows([{ sales_owner_user_id: "u", seller_name: "Lea", currency_code: "KWD", commission_total: 3.005 }], [{ id: "p", commission_user_id: "u", currency_code: "KWD", amount: 3, paid_at: "2026-12-05", paid_to: "Lea" }])).toMatchObject([{ earned: 3.005, difference: -0.005 }]);
     });
     it("has no card without expenses", () => expect(expenseTotals([])).toEqual([]));
   });

   ```

   c) immediately after the lines
   ```text
       expect(targetProgress(10, null)).toEqual({ share: 0, bar: 0, left: 0 });
     });
   });

   ```
   insert
   ```text
   describe("commissionRows", () => {
     const sale = (sales_owner_user_id: string | null, seller_name: string | null, currency_code: string | null, commission_total: number | string) => ({ sales_owner_user_id, seller_name, currency_code, commission_total });
     const payout = (commission_user_id: string, currency_code: string, amount: number, paid_to: string | null) => ({ id: "p", commission_user_id, currency_code, amount, paid_at: "2026-12-02T08:00:00Z", paid_to });
     it("puts each payout beside its own employee and currency, with what is over or short", () => {
       const rows = commissionRows([sale("b", "Omar", "EGP", "332.15"), sale("b", "Omar", "USD", 20), sale("a", "Aya", null, 0.3)], [payout("b", "EGP", 300, "Omar"), payout("a", "EGP", 0.1, "Aya")], "EGP");
       expect(rows).toEqual([
         { userId: "a", name: "Aya", currency: "EGP", earned: 0.3, paid: { amount: 0.1, at: "2026-12-02T08:00:00Z" }, difference: -0.2 },
         { userId: "b", name: "Omar", currency: "EGP", earned: 332.15, paid: { amount: 300, at: "2026-12-02T08:00:00Z" }, difference: -32.15 },
         { userId: "b", name: "Omar", currency: "USD", earned: 20, paid: null, difference: null },
       ]);
     });
     it("keeps a payout whose sales are gone, and leaves out sales without a seller or a commission", () => {
       expect(commissionRows([sale(null, null, "EGP", 50), sale("c", "Mona", "EGP", 0)], [payout("d", "EGP", 75, "Tarek")])).toEqual([
         { userId: "d", name: "Tarek", currency: "EGP", earned: 0, paid: { amount: 75, at: "2026-12-02T08:00:00Z" }, difference: 75 },
       ]);
       expect(commissionRows([], [])).toEqual([]);
     });
   });

   ```

   The resulting file's Git blob is 8ba3ac59e9c6591d33761296c806713dfd880f5a.

56. Check whether `apps/web/src/help/en.ts` contains `"Add each service with its quantity and price. While the quotation is a draft, press [Quot`; if so record Already Applied when its Git blob is 7d7adb225338555651e77df07f83fcdf41338d3f, and otherwise stop and report. Otherwise make exactly these 7 edits (the English help), each matched once, and change nothing else:

   a) replace the line
   ```text
         "Add each service with its quantity and price. Prices can change only while the quotation is a draft.",
   ```
   with
   ```text
         "Add each service with its quantity and price. While the quotation is a draft, press [Quotations.correct] on an item to change or remove it.",
   ```

   b) replace the line
   ```text
       tips: ["You see only your own sales here."],
   ```
   with
   ```text
       tips: ["You see only your own sales here.", "Once your commission is paid, it shows under [MySales.paidToYou]."],
   ```

   c) immediately after the line
   ```text
         "Read [TeamSales.companyProfit]: the gross profit after the seller's commission.",
   ```
   insert
   ```text
         "Press [TeamSales.payouts] to see each employee's commission for a month and record what you paid.",
   ```

   d) immediately after the line
   ```text
         "Press [Cash.export] to open it in Excel, or [Cash.print].",
   ```
   insert
   ```text
         "Press [Cash.accounts] to see what is in each cash box and bank account, add one, or record an exchange rate.",
         "Open an account and press [Accounts.tickOpen] to tick the lines you find on the bank statement or in the counted cash.",
         "Press [Cash.expenses] to record rent, bank fees, advertising and other office costs, or to cancel a wrong one.",
   ```

   e) replace the line
   ```text
       tips: ["Each currency has its own total; they are never mixed."],
   ```
   with
   ```text
       tips: ["Each currency has its own total; they are never mixed.", "Money recorded without an account is listed under [Accounts.looseTitle], where you can choose its account."],
   ```

   f) replace the line
   ```text
       steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list.", "Press [Statements.statement] beside a name to see every entry with the balance after it, for any month or period."],
   ```
   with
   ```text
       steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list.", "Open [Statements.age] to see how late each debt is, and press [Statements.askCollect] under a late customer.", "Press [Statements.statement] beside a name to see every entry with the balance after it, for any month or period."],
   ```

   g) replace the line
   ```text
       tips: ["Someone left or lost a phone? Open [Admin.securitySection] on their page to suspend the account or reset its sign-in."],
   ```
   with
   ```text
       tips: ["Someone is leaving? On their page, [Admin.handover] moves what they have open to a colleague; then suspend the account under [Admin.securitySection]. A lost phone is reset there too."],
   ```

   The resulting file's Git blob is 7d7adb225338555651e77df07f83fcdf41338d3f.

57. Check whether `apps/web/src/help/ar.ts` contains `"أضف كل خدمة بكميتها وسعرها. وما دام العرض مسودة، اضغط [Quotations.correct] على البند لتعد`; if so record Already Applied when its Git blob is e826f3b2a3db1d3a9d6a7fa623ef1fe2860b3f9d, and otherwise stop and report. Otherwise make exactly these 7 edits (the Arabic help), each matched once, and change nothing else:

   a) replace the line
   ```text
         "أضف كل خدمة بكميتها وسعرها. لا تتغير الأسعار إلا والعرض مسودة.",
   ```
   with
   ```text
         "أضف كل خدمة بكميتها وسعرها. وما دام العرض مسودة، اضغط [Quotations.correct] على البند لتعديله أو إزالته.",
   ```

   b) replace the line
   ```text
       tips: ["ترى هنا مبيعاتك أنت فقط."],
   ```
   with
   ```text
       tips: ["ترى هنا مبيعاتك أنت فقط.", "بعد دفع عمولتك تظهر تحت [MySales.paidToYou]."],
   ```

   c) immediately after the line
   ```text
         "اقرأ [TeamSales.companyProfit]: إجمالي الربح بعد عمولة البائع.",
   ```
   insert
   ```text
         "اضغط [TeamSales.payouts] لترى عمولة كل موظف عن شهر وتسجّل ما دفعته منها.",
   ```

   d) immediately after the line
   ```text
         "اضغط [Cash.export] لفتحها في Excel، أو [Cash.print].",
   ```
   insert
   ```text
         "اضغط [Cash.accounts] لترى رصيد كل خزينة وحساب بنكي، أو لتضيف حسابًا أو تسجّل سعر صرف.",
         "افتح حسابًا واضغط [Accounts.tickOpen] لتعليم الحركات التي تجدها في كشف البنك أو في النقدية التي عددتها.",
         "اضغط [Cash.expenses] لتسجّل الإيجار والرسوم البنكية والإعلانات وغيرها من مصروفات المكتب، أو لتلغي مصروفًا خاطئًا.",
   ```

   e) replace the line
   ```text
       tips: ["لكل عملة إجمالي خاص بها ولا تُجمع العملات معًا."],
   ```
   with
   ```text
       tips: ["لكل عملة إجمالي خاص بها ولا تُجمع العملات معًا.", "الأموال المسجلة بلا حساب تظهر في [Accounts.looseTitle]، ويمكنك اختيار حسابها هناك."],
   ```

   f) replace the line
   ```text
       steps: ["بدّل بين [Statements.customers] و[Statements.suppliers].", "ابحث عن اسم، أو اضغط [Statements.print] لمشاركة القائمة.", "اضغط [Statements.statement] بجوار الاسم لترى كل قيد والرصيد بعده، لأي شهر أو فترة."],
   ```
   with
   ```text
       steps: ["بدّل بين [Statements.customers] و[Statements.suppliers].", "ابحث عن اسم، أو اضغط [Statements.print] لمشاركة القائمة.", "افتح [Statements.age] لترى كم تأخر كل دين، واضغط [Statements.askCollect] تحت العميل المتأخر.", "اضغط [Statements.statement] بجوار الاسم لترى كل قيد والرصيد بعده، لأي شهر أو فترة."],
   ```

   g) replace the line
   ```text
       tips: ["غادر أحدهم أو فقد هاتفه؟ افتح [Admin.securitySection] في صفحته لإيقاف الحساب أو إعادة ضبط دخوله."],
   ```
   with
   ```text
       tips: ["هل سيغادر أحد الموظفين؟ في صفحته ينقل [Admin.handover] عمله المفتوح إلى زميل، ثم أوقف الحساب من [Admin.securitySection]. ومن هناك أيضًا تُعاد تهيئة الدخول لمن فقد هاتفه."],
   ```

   The resulting file's Git blob is e826f3b2a3db1d3a9d6a7fa623ef1fe2860b3f9d.

58. Check whether `apps/web/src/app/actions/admin.ts` contains `/** Everything a member has open, handed to one colleague in one step (hand_over_work); a`; if so record Already Applied when its Git blob is 5871eaf4df46b8a2eef6fca99678807338dcd5a0, and otherwise stop and report. Otherwise make exactly these 2 edits (the administration actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseGroupCode,
   ```
   insert
   ```text
     parseHandoverForm,
   ```

   b) immediately after the lines
   ```text
     return page(`/app/admin/users/${userId}`, formData);
   }

   ```
   insert
   ```text
   /** Everything a member has open, handed to one colleague in one step (hand_over_work); a second send finds nothing left. */
   export async function handOverWork(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["toUserId", "reason"]);
     const parsed = parseHandoverForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { userId, toUserId, reason } = parsed.value;
     const { error } = await supabase.rpc("hand_over_work", { p_from_user_id: userId, p_to_user_id: toUserId, p_reason: reason });
     if (error) return { error: writeError(error), values };
     return page(`/app/admin/users/${userId}`, formData);
   }

   ```

   The resulting file's Git blob is 5871eaf4df46b8a2eef6fca99678807338dcd5a0.

59. Check whether `apps/web/src/app/actions/crm.ts` contains `* Correct a line of a draft quotation, or take it off (correct_quotation_item, CREATE_QUOT`; if so record Already Applied when its Git blob is 7fefcd0a6bea532fc58f9679cdf2222ef7b07e35, and otherwise stop and report. Otherwise make exactly these 2 edits (the record actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseQuotationItemForm,
   ```
   insert
   ```text
     parseQuotationLineForm,
   ```

   b) immediately after the lines
   ```text
     if (error) return { error: writeError(error), values };
     return quotationPage(input.quotationId, formData);
   }

   ```
   insert
   ```text
   /**
    * Correct a line of a draft quotation, or take it off (correct_quotation_item, CREATE_QUOTATION); the database follows with
    * the total and keeps what the line said before. The same values again write nothing.
    */
   export async function correctQuotationItem(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["quantity", "unitPrice", "description"]);
     const parsed = parseQuotationLineForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
     const { data, error } = await supabase.rpc("correct_quotation_item", {
       p_quotation_item_id: input.itemId,
       p_quantity: input.quantity,
       p_unit_price: input.unitPrice,
       p_description: input.description ?? undefined,
     });
     if (error || !data) return { error: error ? writeError(error) : "failed", values };
     return quotationPage(data, formData);
   }

   ```

   The resulting file's Git blob is 7fefcd0a6bea532fc58f9679cdf2222ef7b07e35.

60. Check whether `apps/web/src/app/actions/finance.ts` contains `/** The account the money goes through and the recorded rate, when the form named them. */`; if so record Already Applied when its Git blob is 8d166a028ecee3a3f206cf438ad68ea7b2ae5a2f, and otherwise stop and report. Otherwise make exactly these 9 edits (the finance actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseSupplierPaymentForm,
   ```
   insert
   ```text
     refundIsDone,
   ```

   b) immediately after the lines
   ```text
   const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

   ```
   insert
   ```text
   /** The account the money goes through and the recorded rate, when the form named them. */
   const through = ({ accountId, rateId }: { accountId: string | null; rateId: string | null }) => ({
     p_financial_account_id: accountId ?? undefined,
     p_exchange_rate_id: rateId ?? undefined,
   });

   ```

   c) replace the line
   ```text
     const values = echo(formData, ["amount", "method", "paidAt", "reference"]);
   ```
   with
   ```text
     const values = echo(formData, ["amount", "method", "paidAt", "reference", "accountId", "rateId"]);
   ```

   d) immediately after the lines
   ```text
       p_payment_method_code: input.methodCode,
       p_paid_at: input.paidAt ?? undefined,
       p_reference_number: input.reference ?? undefined,
   ```
   insert
   ```text
       ...through(input),
   ```

   e) replace the lines
   ```text
   export async function advanceRefund(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["reason"]);
   ```
   with
   ```text
   export async function advanceRefund(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["reason", "accountId", "rateId"]);
   ```

   f) replace the line
   ```text
     const { error } = await supabase.rpc("advance_refund", { p_refund_id: input.id, p_to_status: input.to, p_reason: input.reason ?? undefined });
   ```
   with
   ```text
     // The person decides on the refund the page showed: saved again since, the database refuses the move.
     const { error } = await supabase.rpc("advance_refund", {
       p_refund_id: input.id,
       p_to_status: input.to,
       p_reason: input.reason ?? undefined,
       ...through(input),
       p_seen_updated_at: input.seen,
     });
   ```

   g) replace the line
   ```text
       const refused = await settle(getRefundState(input.id), error, (now) => now.refund_status_code === input.to, (now) => now.refund_status_code === input.from);
   ```
   with
   ```text
       const refused = await settle(getRefundState(input.id), error, (after) => refundIsDone(after, input), (after) => after.refund_status_code === input.from);
   ```

   h) replace the line
   ```text
     const values = echo(formData, ["supplierId", "amount", "method", "paidAt", "reference"]);
   ```
   with
   ```text
     const values = echo(formData, ["supplierId", "amount", "method", "paidAt", "reference", "accountId", "rateId"]);
   ```

   i) immediately after the lines
   ```text
       p_booking_id: input.bookingId ?? undefined,
       p_paid_at: input.paidAt ?? undefined,
       p_reference_number: input.reference ?? undefined,
   ```
   insert
   ```text
       ...through(input),
   ```

   The resulting file's Git blob is 8d166a028ecee3a3f206cf438ad68ea7b2ae5a2f.

61. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `/** A member's open work, all of it, to one colleague (hand_over_work). */`; if so record Already Applied when its Git blob is fe8d3e1e98d1a4e8016a7870b8b44b7c4514b872, and otherwise stop and report. Otherwise make exactly these 2 edits (the administration forms), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     endPlacement,
   ```
   insert
   ```text
     handOverWork,
   ```

   b) immediately after the lines
   ```text
           {pending ? c("pending") : t("revoke")}
         </Button>
       </form>
     );
   }

   ```
   insert
   ```text
   /** A member's open work, all of it, to one colleague (hand_over_work). */
   export function HandoverForm({ userId, colleagues }: { userId: string; colleagues: { id: string; name: string }[] }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(handOverWork, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("handover")} className="w-full max-w-lg">
         <Hidden userId={userId} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <Field>
             <FieldLabel htmlFor="toUserId">{t("handoverTo")}</FieldLabel>
             <NativeSelect id="toUserId" name="toUserId" required defaultValue={v?.toUserId ?? ""} className="w-full">
               <NativeSelectOption value="" disabled>
                 {c("choose")}
               </NativeSelectOption>
               {colleagues.map((m) => (
                 <NativeSelectOption key={m.id} value={m.id}>
                   {m.name}
                 </NativeSelectOption>
               ))}
             </NativeSelect>
           </Field>
           <ReasonField id="handover-reason" label={t("handoverReason")} required value={v?.reason} />
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("handoverSave")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   ```

   The resulting file's Git blob is fe8d3e1e98d1a4e8016a7870b8b44b7c4514b872.

62. Check whether `apps/web/src/components/crm/finance-forms.tsx` contains `import { keepTyped, useActionState } from "@/hooks/use-action-state";`; if so record Already Applied when its Git blob is 3268b9335bcbdd0f0a5806ae2451b1f27dcfc835, and otherwise stop and report. Otherwise make exactly these 20 edits (the finance forms), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { useActionState } from "@/hooks/use-action-state";
   ```
   with
   ```text
   import { keepTyped, useActionState } from "@/hooks/use-action-state";
   ```

   b) immediately after the line
   ```text
   import { advanceRefund, createInvoice, issueReceipt, moveInvoice, recordPayment, recordRefund, recordSupplierPayment, removeSalesTarget, setSalesTarget } from "@/app/actions/finance";
   ```
   insert
   ```text
   import { type AccountChoice, AccountFields, type RateChoice } from "@/components/crm/money-account-forms";
   ```

   c) immediately after the lines
   ```text
   type PaymentChoice = { id: string; amount: number; currency_code: string; paid_at: string; reference_number: string | null };

   ```
   insert
   ```text
   /** The accounts money can go through, and the recorded rates out of its currency. */
   type Money = { accounts: AccountChoice[]; rates: RateChoice[] };

   ```

   d) immediately after the line
   ```text
     required = true,
   ```
   insert
   ```text
     pattern = AMOUNT_PATTERN,
   ```

   e) immediately after the line
   ```text
     required?: boolean;
   ```
   insert
   ```text
     pattern?: string;
   ```

   f) replace the line
   ```text
           pattern={AMOUNT_PATTERN}
   ```
   with
   ```text
           pattern={pattern}
   ```

   g) replace the line
   ```text
   function PaidFields({ label, hint, reference, values }: { label: string; hint: string; reference: string; values?: Record<string, string> }) {
   ```
   with
   ```text
   export function PaidFields({ label, hint, reference, values }: { label: string; hint: string; reference: string; values?: Record<string, string> }) {
   ```

   h) replace the line
   ```text
   export function PaymentForm({ invoiceId, idempotencyKey, currency, methods }: { invoiceId: string; idempotencyKey: string; currency: string; methods: string[] }) {
   ```
   with
   ```text
   export function PaymentForm({ invoiceId, idempotencyKey, currency, methods, money }: { invoiceId: string; idempotencyKey: string; currency: string; methods: string[]; money: Money }) {
   ```

   i) immediately after the lines
   ```text
   export function PaymentForm({ invoiceId, idempotencyKey, currency, methods, money }: { invoiceId: string; idempotencyKey: string; currency: string; methods: string[]; money: Money }) {
     const t = useTranslations("Invoices");
   ```
   insert
   ```text
     const a = useTranslations("Accounts");
   ```

   j) replace the line
   ```text
       <form action={action} aria-label={t("pay")} className={FORM} data-print="hide">
   ```
   with
   ```text
       <form action={action} onReset={keepTyped} aria-label={t("pay")} className={FORM} data-print="hide">
   ```

   k) immediately after the lines
   ```text
             <AmountField id="amount" label={t("amount")} hint={t("payHint", { currency })} value={v?.amount} />
             <CodeSelect id="method" label={t("method")} group="paymentMethod" codes={methods} value={v?.method} required />
           </div>
           <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("reference")} values={v} />
   ```
   insert
   ```text
           <AccountFields label={a("paidInto")} currency={currency} {...money} values={v} />
   ```

   l) replace the line
   ```text
   export function RefundMoves({ id, from, mayMove }: { id: string; from: string; mayMove: boolean }) {
   ```
   with
   ```text
   export function RefundMoves({ id, from, seen, held, mayMove, currency, money }: { id: string; from: string; seen: string; held: string; mayMove: boolean; currency: string; money: Money }) {
   ```

   m) immediately after the lines
   ```text
   export function RefundMoves({ id, from, seen, held, mayMove, currency, money }: { id: string; from: string; seen: string; held: string; mayMove: boolean; currency: string; money: Money }) {
     const t = useTranslations("Refunds");
   ```
   insert
   ```text
     const a = useTranslations("Accounts");
   ```

   n) replace the line
   ```text
       <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
   ```
   with
   ```text
       <form action={action} onReset={keepTyped} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4" data-print="hide">
   ```

   o) immediately after the lines
   ```text
         <input type="hidden" name="id" value={id} />
         <input type="hidden" name="from" value={from} />
   ```
   insert
   ```text
         <input type="hidden" name="seen" value={seen} />
         <input type="hidden" name="held" value={held} />
   ```

   p) immediately after the line
   ```text
         <ReasonField id="reason" label={t("reason")} hint={t("reasonHint")} value={state?.values?.reason} />
   ```
   insert
   ```text
         {moves.includes("completed") ? <AccountFields label={a("refundFrom")} currency={currency} {...money} values={state?.values} /> : null}
   ```

   q) replace the line
   ```text
   export function SupplierPaymentForm({ idempotencyKey, suppliers, methods, currency }: { idempotencyKey: string; suppliers: { id: string; name: string }[]; methods: string[]; currency: string }) {
   ```
   with
   ```text
   export function SupplierPaymentForm({
     idempotencyKey,
     suppliers,
     methods,
     currency,
     money,
   }: {
     idempotencyKey: string;
     suppliers: { id: string; name: string }[];
     methods: string[];
     currency: string;
     money: Money;
   }) {
   ```

   r) immediately after the line
   ```text
     const t = useTranslations("SupplierPayments");
   ```
   insert
   ```text
     const a = useTranslations("Accounts");
   ```

   s) replace the lines
   ```text
     const [state, action, pending] = useActionState(recordSupplierPayment, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("new")} className={FORM}>
   ```
   with
   ```text
     const [state, action, pending] = useActionState(recordSupplierPayment, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} onReset={keepTyped} aria-label={t("new")} className={FORM}>
   ```

   t) immediately after the lines
   ```text
             <AmountField id="amount" label={t("amount")} hint={t("currencyNote", { currency })} value={v?.amount} />
             <CodeSelect id="method" label={t("method")} group="paymentMethod" codes={methods} value={v?.method} required />
           </div>
           <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("reference")} values={v} />
   ```
   insert
   ```text
           <AccountFields label={a("paidFrom")} currency={currency} {...money} values={v} />
   ```

   The resulting file's Git blob is 3268b9335bcbdd0f0a5806ae2451b1f27dcfc835.

63. Check whether `apps/web/src/components/crm/task-list.tsx` contains `* kind the new task starts with when a page asks for one.`; if so record Already Applied when its Git blob is a7776113da4db483880090b5c85abf2b4ecd47f5, and otherwise stop and report. Otherwise make exactly these 3 edits (the task list), each matched once, and change nothing else:

   a) replace the line
   ```text
    * dynamic reads, so each render, and each return after a write, gives the form a new idempotency key.
   ```
   with
   ```text
    * dynamic reads, so each render, and each return after a write, gives the form a new idempotency key. `taskType` is the
    * kind the new task starts with when a page asks for one.
   ```

   b) replace the line
   ```text
   export async function RecordTasks({ t, format, type, id }: { t: Labels; format: Formatter; type: TaskRelated; id: string }) {
   ```
   with
   ```text
   export async function RecordTasks({ t, format, type, id, taskType }: { t: Labels; format: Formatter; type: TaskRelated; id: string; taskType?: string }) {
   ```

   c) replace the line
   ```text
         {options.mayCreate ? <TaskForm key={idempotencyKey} idempotencyKey={idempotencyKey} back={back} options={options} related={{ type, id }} /> : null}
   ```
   with
   ```text
         {options.mayCreate ? <TaskForm key={idempotencyKey} idempotencyKey={idempotencyKey} back={back} options={options} related={{ type, id }} taskType={taskType} /> : null}
   ```

   The resulting file's Git blob is a7776113da4db483880090b5c85abf2b4ecd47f5.

64. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `export function TaskForm({ idempotencyKey, back, options, related, taskType = "follow_up"`; if so record Already Applied when its Git blob is 8834203db6945d74fe2a158fb9c82bbda6524867, and otherwise stop and report. Otherwise make exactly these 4 edits (the record forms), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     addQuotationItem,
   ```
   insert
   ```text
     correctQuotationItem,
   ```

   b) replace the line
   ```text
   export function TaskForm({ idempotencyKey, back, options, related }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
   ```
   with
   ```text
   export function TaskForm({ idempotencyKey, back, options, related, taskType = "follow_up" }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string }; taskType?: string }) {
   ```

   c) replace the line
   ```text
             <CodeSelect id="taskType" label={t("tasks.type")} group="taskType" codes={options.types} required value={v?.taskType ?? (options.types.includes("follow_up") ? "follow_up" : "")} />
   ```
   with
   ```text
             <CodeSelect id="taskType" label={t("tasks.type")} group="taskType" codes={options.types} required value={v?.taskType ?? (options.types.includes(taskType) ? taskType : "")} />
   ```

   d) immediately after the lines
   ```text
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("addItem")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   ```
   insert
   ```text
   /** One line of a draft quotation, corrected in place or taken off. Its service stays: another service is another line. */
   export function QuotationLineForm({
     quotationId,
     line,
     name,
   }: {
     quotationId: string;
     line: { id: string; quantity: number; unit_price: number; description: string | null; currency_code: string };
     name: string;
   }) {
     const t = useTranslations("Quotations");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const hydrated = useHydrated();
     const [state, action, pending] = useActionState(correctQuotationItem, undefined);
     const v = state?.values;
     return (
       <form id="correct" action={action} aria-label={t("correctNamed", { name })} className="surface scroll-mt-20 p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="itemId" value={line.id} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <p className="font-medium">{t("correctNamed", { name })}</p>
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="quantity">{t("quantity")}</FieldLabel>
               <Input id="quantity" name="quantity" type="number" inputMode="decimal" min={0.01} max={10000} step="0.01" dir="ltr" required defaultValue={v?.quantity ?? line.quantity} />
             </Field>
             <Field>
               <FieldLabel htmlFor="unitPrice">{t("unitPrice", { currency: line.currency_code })}</FieldLabel>
               <Input id="unitPrice" name="unitPrice" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.unitPrice ?? line.unit_price} />
             </Field>
           </div>
           <Field>
             <FieldLabel htmlFor="description">{t("description")}</FieldLabel>
             <Textarea id="description" name="description" maxLength={500} rows={2} defaultValue={v?.description ?? line.description ?? ""} />
           </Field>
           <div className="flex flex-wrap gap-2">
             <Button type="submit" disabled={!hydrated || pending}>
               {pending ? c("pending") : t("correctSave")}
             </Button>
             <Button type="submit" name="do" value="remove" variant="outline" formNoValidate disabled={!hydrated || pending}>
               {t("correctRemove")}
             </Button>
             <Button asChild variant="ghost">
               <Link href={`/app/quotations/${quotationId}`}>{t("correctLeave")}</Link>
             </Button>
           </div>
         </FieldGroup>
       </form>
     );
   }

   ```

   The resulting file's Git blob is 8834203db6945d74fe2a158fb9c82bbda6524867.

65. Check whether `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` contains `import { AccountSecurityForm, EndForm, HandoverForm, MemberEditForm, PlacementForm, RoleAs`; if so record Already Applied when its Git blob is ae3881d3d488f5a8df281a8fa21185006f2c70e6, and otherwise stop and report. Otherwise make exactly these 7 edits (the employee page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { AccountSecurityForm, EndForm, MemberEditForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
   ```
   with
   ```text
   import { AccountSecurityForm, EndForm, HandoverForm, MemberEditForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
   ```

   b) replace the line
   ```text
   import { getStaffDetail, getUsableKeys, listStaff } from "@/lib/crm";
   ```
   with
   ```text
   import { getStaffDetail, getUsableKeys, listOpenWork, listStaff } from "@/lib/crm";
   ```

   c) immediately after the line
   ```text
   const CHIP = "rounded-full border px-2 py-0.5 text-xs";
   ```
   insert
   ```text
   const WORK = { lead: "Nav.leads", quotation: "Nav.quotations", booking: "Nav.bookings", service: "Bookings.items", task: "Nav.tasks", conversation: "Nav.conversations" } as const;
   ```

   d) replace the line
   ```text
     const [query, data, keys, a, s, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [query, data, keys, a, s, crm, format, t] = await Promise.all([
   ```

   e) immediately after the line
   ```text
       getFormatter({ locale }),
   ```
   insert
   ```text
       getTranslations({ locale }),
   ```

   f) replace the line
   ```text
     const colleagues = permissions?.some((p) => p.mayChange) ? (await listStaff()).filter((m) => m.isActive && m.id !== user.id) : [];
   ```
   with
   ```text
     const mayCopy = permissions?.some((p) => p.mayChange) ?? false;
     const [openWork, staff] = await Promise.all([data.mayHandOver ? listOpenWork(user.id) : null, mayCopy || data.mayHandOver ? listStaff() : []]);
     const others = staff.filter((m) => m.isActive && m.id !== user.id);
     const colleagues = mayCopy ? others : [];
   ```

   g) immediately after the lines
   ```text
               <PlacementForm key={since} userId={user.id} since={since} structure={data.structure} transferTypes={options.transferTypes} />
             </Disclosure>
           ) : null}
         </Section>

   ```
   insert
   ```text
         {openWork ? (
           <Section id="handover" title={a("handover")}>
             <p className="text-sm text-muted-foreground">{a("handoverIntro")}</p>
             {openWork.length > 0 ? (
               <>
                 <ul data-testid="open-work" className="flex flex-wrap gap-2">
                   {openWork.map((w) => (
                     <li key={w.kind} className={CHIP}>
                       {t(WORK[w.kind])}: {format.number(w.count)}
                     </li>
                   ))}
                 </ul>
                 <HandoverForm userId={user.id} colleagues={others.map((m) => ({ id: m.id, name: m.fullName }))} />
               </>
             ) : (
               <p data-testid="no-open-work" className="text-sm">
                 {a("noOpenWork")}
               </p>
             )}
           </Section>
         ) : null}

   ```

   The resulting file's Git blob is ae3881d3d488f5a8df281a8fa21185006f2c70e6.

66. Check whether `apps/web/src/app/[locale]/app/cash/export/route.ts` contains `t("expensesPaid"),`; if so record Already Applied when its Git blob is dc813e4cceac56c50bb01017a7603979ad9e4913, and otherwise stop and report. Otherwise make exactly these 2 edits (the daily cash export), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         t("supplierRefunded"),
   ```
   insert
   ```text
         t("expensesPaid"),
   ```

   b) replace the line
   ```text
         ...[r.entry_count, r.customer_received, r.supplier_paid, r.customer_refunded, r.supplier_refunded, r.net].map((n) => Number(n ?? 0)),
   ```
   with
   ```text
         ...[r.entry_count, r.customer_received, r.supplier_paid, r.customer_refunded, r.supplier_refunded, r.expenses_paid, r.net].map((n) => Number(n ?? 0)),
   ```

   The resulting file's Git blob is dc813e4cceac56c50bb01017a7603979ad9e4913.

67. Check whether `apps/web/src/app/[locale]/app/cash/page.tsx` contains `import { getPathname, Link } from "@/i18n/navigation";`; if so record Already Applied when its Git blob is fb96f8733529061af9fe7e9d7a7d39b220f8e5fc, and otherwise stop and report. Otherwise make exactly these 4 edits (the daily cash page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getPathname } from "@/i18n/navigation";
   ```
   with
   ```text
   import { getPathname, Link } from "@/i18n/navigation";
   ```

   b) immediately after the line
   ```text
     ["supplier_refunded", "supplierRefunded"],
   ```
   insert
   ```text
     ["expenses_paid", "expensesPaid"],
   ```

   c) replace the lines
   ```text
    * The money of one day per branch and currency: what customers paid, what went to suppliers, what was refunded each way
    * and what is left. A read-only summary; the page follows the branch chosen in the app shell.
   ```
   with
   ```text
    * The money of one day per branch and currency: what customers paid, what went to suppliers, what was refunded each
    * way, what the office spent and what is left. A read-only summary; the page follows the branch chosen in the app shell.
   ```

   d) replace the line
   ```text
     const header = <PageHeader icon={Wallet} title={t("title")} description={t("intro")} />;
   ```
   with
   ```text
     const header = (
       <PageHeader
         icon={Wallet}
         title={t("title")}
         description={t("intro")}
         actions={
           keys.has("VIEW_FINANCIAL_DOCUMENTS") ? (
             <>
               <Button asChild variant="outline" data-print="hide">
                 <Link href="/app/cash/accounts">{t("accounts")}</Link>
               </Button>
               <Button asChild variant="outline" data-print="hide">
                 <Link href="/app/cash/expenses">{t("expenses")}</Link>
               </Button>
             </>
           ) : null
         }
       />
     );
   ```

   The resulting file's Git blob is fb96f8733529061af9fe7e9d7a7d39b220f8e5fc.

68. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `import { COLLECT_TASK } from "@/lib/crm-params";`; if so record Already Applied when its Git blob is ad526b283d27ad920fa420f28fe4a7aa2337988a, and otherwise stop and report. Otherwise make exactly these 5 edits (the customer page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { findCustomerDuplicates, getCustomer360, getCustomerFormOptions, getMergeTarget, listBranches } from "@/lib/crm";
   ```
   insert
   ```text
   import { COLLECT_TASK } from "@/lib/crm-params";
   ```

   b) replace the line
   ```text
   export default function CustomerPage({ params }: PageProps<"/[locale]/app/customers/[id]">) {
   ```
   with
   ```text
   export default function CustomerPage({ params, searchParams }: PageProps<"/[locale]/app/customers/[id]">) {
   ```

   c) replace the line
   ```text
           <Customer params={params} />
   ```
   with
   ```text
           <Customer params={params} searchParams={searchParams} />
   ```

   d) replace the lines
   ```text
   async function Customer({ params }: { params: Promise<{ locale: string; id: string }> }) {
     const { locale, id } = await params;
   ```
   with
   ```text
   async function Customer({
     params,
     searchParams,
   }: {
     params: Promise<{ locale: string; id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
   }) {
     const [{ locale, id }, { task }] = await Promise.all([params, searchParams]);
   ```

   e) replace the line
   ```text
         <RecordTasks t={t} format={format} type="customer" id={customer.id} />
   ```
   with
   ```text
         <RecordTasks t={t} format={format} type="customer" id={customer.id} taskType={task === COLLECT_TASK ? COLLECT_TASK : undefined} />
   ```

   The resulting file's Git blob is ad526b283d27ad920fa420f28fe4a7aa2337988a.

69. Check whether `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` contains `import { getAccountChoices } from "@/lib/money-accounts";`; if so record Already Applied when its Git blob is a914e97b89f82743911397ccbee2b6d401fb9e4b, and otherwise stop and report. Otherwise make exactly these 2 edits (the invoice page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { getAccountChoices } from "@/lib/money-accounts";
   ```

   b) replace the line
   ```text
             <PaymentForm key={idempotencyKey} invoiceId={invoice.id} idempotencyKey={idempotencyKey} currency={currency} methods={options.methods} />
   ```
   with
   ```text
             <PaymentForm key={idempotencyKey} invoiceId={invoice.id} idempotencyKey={idempotencyKey} currency={currency} methods={options.methods} money={await getAccountChoices(currency)} />
   ```

   The resulting file's Git blob is a914e97b89f82743911397ccbee2b6d401fb9e4b.

70. Check whether `apps/web/src/app/[locale]/app/my-sales/page.tsx` contains `import { listMyCommission } from "@/lib/money-accounts";`; if so record Already Applied when its Git blob is 8bd6fee520f0c8e7f0fbf7795d45918777e0d70d, and otherwise stop and report. Otherwise make exactly these 4 edits (the own sales page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { listMyCommission } from "@/lib/money-accounts";
   ```

   b) replace the line
   ```text
     const [{ rows, currency }, t, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [{ rows, currency }, payouts, t, crm, format] = await Promise.all([
   ```

   c) immediately after the line
   ```text
       listMySales(period),
   ```
   insert
   ```text
       listMyCommission(period),
   ```

   d) immediately after the line
   ```text
         <SalesPeriod locale={locale} path="/app/my-sales" period={period} />
   ```
   insert
   ```text
         {payouts.length ? (
           <Surface className="flex flex-col gap-2 p-4 md:px-5">
             <h3 className="font-semibold">{t("paidToYou")}</h3>
             <ul className="flex flex-col gap-1 text-sm" data-testid="my-commission">
               {payouts.map((payout) => (
                 <li key={`${payout.commission_month}-${payout.currency_code}`} className="flex flex-wrap items-baseline justify-between gap-x-4">
                   <span>
                     {t("paidFor", {
                       month: format.dateTime(new Date(`${payout.commission_month}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" }),
                       day: format.dateTime(new Date(payout.paid_at), { dateStyle: "medium" }),
                     })}
                   </span>
                   <span className="font-semibold tabular-nums">{money(format, payout.amount, payout.currency_code)}</span>
                 </li>
               ))}
             </ul>
           </Surface>
         ) : null}
   ```

   The resulting file's Git blob is 8bd6fee520f0c8e7f0fbf7795d45918777e0d70d.

71. Check whether `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` contains `import { QuotationItemForm, QuotationLineForm, QuotationMoves, QuotationRenewal, UsePackag`; if so record Already Applied when its Git blob is c5a0ad41ce6e7470710125592f5a29688853b483, and otherwise stop and report. Otherwise make exactly these 7 edits (the quotation page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { QuotationItemForm, QuotationMoves, QuotationRenewal, UsePackageForm } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { QuotationItemForm, QuotationLineForm, QuotationMoves, QuotationRenewal, UsePackageForm } from "@/components/crm/write-forms";
   ```

   b) replace the line
   ```text
   export default function QuotationPage({ params }: PageProps<"/[locale]/app/quotations/[id]">) {
   ```
   with
   ```text
   export default function QuotationPage({ params, searchParams }: PageProps<"/[locale]/app/quotations/[id]">) {
   ```

   c) replace the line
   ```text
           <Quotation params={params} />
   ```
   with
   ```text
           <Quotation params={params} searchParams={searchParams} />
   ```

   d) replace the lines
   ```text
   async function Quotation({ params }: { params: Promise<{ locale: string; id: string }> }) {
     const { locale, id } = await params;
   ```
   with
   ```text
   async function Quotation({
     params,
     searchParams,
   }: {
     params: Promise<{ locale: string; id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
   }) {
     const [{ locale, id }, { line }] = await Promise.all([params, searchParams]);
   ```

   e) immediately after the line
   ```text
     const currency = quotation.currency_code ?? options.currency;
   ```
   insert
   ```text
     // A draft's line is corrected in place of the add form, from its own link (?line=).
     const mayCorrect = draft && options.mayCreate;
     const correcting = mayCorrect ? items.find((item) => item.id === line) : undefined;
     const nameOf = (item: (typeof items)[number]) => [codeLabel(crm, "serviceType", item.service_type_code), item.description].filter(Boolean).join(" · ");
   ```

   f) immediately after the line
   ```text
                         {item.description ? <p className="text-xs text-muted-foreground">{item.description}</p> : null}
   ```
   insert
   ```text
                         {mayCorrect ? (
                           <Button asChild variant="outline" size="sm" className="mt-2 flex w-fit" data-print="hide">
                             <Link href={`/app/quotations/${quotation.id}?line=${item.id}#correct`} aria-label={q("correctNamed", { name: nameOf(item) })}>
                               {q("correct")}
                             </Link>
                           </Button>
                         ) : null}
   ```

   g) replace the line
   ```text
           ) : !options.mayCreate ? null : currency ? (
   ```
   with
   ```text
           ) : !options.mayCreate ? null : correcting ? (
             <QuotationLineForm key={correcting.id} quotationId={quotation.id} line={correcting} name={nameOf(correcting)} />
           ) : currency ? (
   ```

   The resulting file's Git blob is c5a0ad41ce6e7470710125592f5a29688853b483.

72. Check whether `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` contains `import { refundHeld } from "@/lib/crm-forms";`; if so record Already Applied when its Git blob is df78fd78af3938415b9de8177ae10e951c9fb004, and otherwise stop and report. Otherwise make exactly these 8 edits (the refund page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getFinanceOptions, getRefund } from "@/lib/crm";
   ```
   insert
   ```text
   import { refundHeld } from "@/lib/crm-forms";
   ```

   b) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { getAccountChoices } from "@/lib/money-accounts";
   ```

   c) replace the line
   ```text
     const [data, options, t, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [data, options, t, a, crm, format] = await Promise.all([
   ```

   d) immediately after the line
   ```text
       getTranslations({ locale, namespace: "Refunds" }),
   ```
   insert
   ```text
       getTranslations({ locale, namespace: "Accounts" }),
   ```

   e) replace the line
   ```text
     const { refund, timeline, actors } = data;
   ```
   with
   ```text
     const { refund, posting, timeline, actors } = data;
   ```

   f) immediately after the line
   ```text
     const status = refund.refund_status_code;
   ```
   insert
   ```text
     const accounts = await getAccountChoices(refund.currency_code);
   ```

   g) replace the line
   ```text
         <RefundMoves key={status} id={refund.id} from={status} mayMove={options.mayRefund} />
   ```
   with
   ```text
         <RefundMoves key={status} id={refund.id} from={status} seen={refund.updated_at} held={refundHeld(refund)} mayMove={options.mayRefund} currency={refund.currency_code} money={accounts} />
   ```

   h) immediately after the line
   ```text
               ...optional(refund.completed_at, t("completedAt"), <When key="completed" value={refund.completed_at} format={format} />),
   ```
   insert
   ```text
               ...optional(
                 posting?.account_name,
                 a("account"),
                 posting?.account_name ? (
                   <span key="account">
                     <bdi>{posting.account_name}</bdi> · {money(format, posting.account_amount, posting.account_currency_code)}
                   </span>
                 ) : null,
               ),
   ```

   The resulting file's Git blob is df78fd78af3938415b9de8177ae10e951c9fb004.

73. Check whether `apps/web/src/app/[locale]/app/statements/page.tsx` contains `import { DebtAge } from "@/components/crm/debt-age";`; if so record Already Applied when its Git blob is e57cdb9d76fb82a7cfcee6cb24d254be8e18ac34, and otherwise stop and report. Otherwise make exactly these 8 edits (the statements page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { Empty, type Formatter, money } from "@/components/crm/display";
   ```
   insert
   ```text
   import { DebtAge } from "@/components/crm/debt-age";
   ```

   b) replace the line
   ```text
   import { getFinanceOptions, listCustomerOutstanding, listSupplierOutstanding } from "@/lib/crm";
   ```
   with
   ```text
   import { getFinanceOptions, listCustomerOutstanding, listDebtAge, listSupplierOutstanding } from "@/lib/crm";
   ```

   c) replace the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```

   d) replace the line
   ```text
   type View = "customers" | "suppliers";
   ```
   with
   ```text
   const VIEWS = ["customers", "age", "suppliers"] as const;
   type View = (typeof VIEWS)[number];
   ```

   e) replace the lines
   ```text
     // Suppliers only for those who may see them; anyone else asking for them gets the customer side.
     const view: View = one(query.view) === "suppliers" && options.mayView ? "suppliers" : "customers";
   ```
   with
   ```text
     // Ages and suppliers only for those who may see the money; anyone else asking for them gets the customer side.
     const view: View = (options.mayView && VIEWS.find((v) => v === one(query.view))) || "customers";
   ```

   f) replace the line
   ```text
         placeholder={view === "customers" ? t("searchCustomers") : t("searchSuppliers")}
   ```
   with
   ```text
         placeholder={view === "suppliers" ? t("searchSuppliers") : t("searchCustomers")}
   ```

   g) replace the line
   ```text
         options={(["customers", "suppliers"] as const).map((v) => ({
   ```
   with
   ```text
         options={VIEWS.map((v) => ({
   ```

   h) immediately after the lines
   ```text
     ) : null;

   ```
   insert
   ```text
     if (view === "age") {
       const [{ rows, total, totals, collectors }, keys] = await Promise.all([listDebtAge({ page, q: term }), getPermissionKeys()]);
       return (
         <>
           {header}
           {toggle}
           {search}
           <p className="text-sm text-muted-foreground">{t("ageIntro")}</p>
           {rows.length === 0 ? <Empty icon={Building2}>{term ? crm("noMatch", { q: term }) : t("emptyCustomers")}</Empty> : <DebtAge locale={locale} rows={rows} totals={totals} collectors={collectors} mayAsk={keys.has("CREATE_TASK")} />}
           <Pagination t={crm} pathname={pathname} query={{ view: viewQuery, q: term || undefined }} page={page} total={total} />
         </>
       );
     }

   ```

   The resulting file's Git blob is e57cdb9d76fb82a7cfcee6cb24d254be8e18ac34.

74. Check whether `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` contains `import { getAccountChoices } from "@/lib/money-accounts";`; if so record Already Applied when its Git blob is caf80423792872b04295cfa8691f157043ea1a46, and otherwise stop and report. Otherwise make exactly these 3 edits (the supplier payment page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { getAccountChoices } from "@/lib/money-accounts";
   ```

   b) replace the line
   ```text
     const suppliers = await getSupplierChoices();
   ```
   with
   ```text
     const [suppliers, money] = await Promise.all([getSupplierChoices(), getAccountChoices(options.currency)]);
   ```

   c) replace the line
   ```text
           <SupplierPaymentForm key={idempotencyKey} idempotencyKey={idempotencyKey} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} />
   ```
   with
   ```text
           <SupplierPaymentForm key={idempotencyKey} idempotencyKey={idempotencyKey} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} money={money} />
   ```

   The resulting file's Git blob is caf80423792872b04295cfa8691f157043ea1a46.

75. Check whether `apps/web/src/app/[locale]/app/team-sales/page.tsx` contains `import { Button } from "@/components/ui/button";`; if so record Already Applied when its Git blob is eab37653082b161634aac2dff5cd5744f22d3489, and otherwise stop and report. Otherwise make exactly these 2 edits (the team sales page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { SalesPeriod } from "@/components/crm/sales-period";
   ```
   insert
   ```text
   import { Button } from "@/components/ui/button";
   import { Link } from "@/i18n/navigation";
   ```

   b) immediately after the line
   ```text
       <>
   ```
   insert
   ```text
         <Button asChild variant="outline" className="self-start" data-print="hide">
           <Link href="/app/team-sales/commission">{t("payouts")}</Link>
         </Button>
   ```

   The resulting file's Git blob is eab37653082b161634aac2dff5cd5744f22d3489.

76. Check whether `apps/web/messages/en.json` contains `"nameTaken": "You already have a money account with this name. Choose another name.",`; if so record Already Applied when its Git blob is 86fad5be6b523e03bcfc8089ddd6589f5b4d4ce3, and otherwise stop and report. Otherwise make exactly these 10 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "seasonTaken": "This season already has a number for that service and category. Switch the old one off first, then add the new one.",
   ```
   insert
   ```text
           "nameTaken": "You already have a money account with this name. Choose another name.",
           "accountOff": "This money account is switched off. Choose another one.",
           "onStatement": "This money is marked as seen on a statement. Take the mark off in its money account first.",
           "commissionPaid": "This employee's commission for that month and currency is already recorded. To replace it, cancel it under Office expenses first.",
           "rateLater": "This exchange rate starts after the money moved. Choose an earlier rate or change the time.",
   ```

   b) immediately after the lines
   ```text
         "commission": "Commission",
         "other": "Other"
       },
   ```
   insert
   ```text
       "financialAccountType": {
         "cash": "Cash box",
         "bank": "Bank account"
       },
   ```

   c) replace the line
   ```text
       "itemsDraftOnly": "Items are added while the quotation is a draft.",
   ```
   with
   ```text
       "itemsDraftOnly": "Items are added and corrected while the quotation is a draft.",
       "correct": "Correct",
       "correctNamed": "Correct: {name}",
       "correctSave": "Save the correction",
       "correctRemove": "Remove the item",
       "correctLeave": "Leave it as it is",
   ```

   d) immediately after the line
   ```text
       "title": "My sales",
   ```
   insert
   ```text
       "paidToYou": "Commission paid to you",
       "paidFor": "For {month}, paid on {day}",
   ```

   e) immediately after the line
   ```text
     "Statements": {
   ```
   insert
   ```text
       "age": "Age of debt",
       "ageIntro": "What customers still owe, by how many days it is past its due day. Longest overdue first.",
       "oldestDue": "Oldest due {date}",
       "allCustomers": "All customers, {currency}",
       "askCollect": "Ask someone to collect",
       "collecting": "{name} is collecting",
       "collectingBy": "{name} is collecting, by {date}",
       "ages": {
         "not_late": "Not late",
         "late_1_30": "1–30 days",
         "late_31_60": "31–60 days",
         "late_61_90": "61–90 days",
         "late_over_90": "Over 90 days",
         "other_amount": "Not on an open invoice"
       },
   ```

   f) immediately after the line
   ```text
       "noPermissions": "No permissions.",
   ```
   insert
   ```text
       "handover": "Hand over open work",
       "handoverIntro": "Moves everything they have open, as far as you can open it, to one colleague in one step. What they sold still counts as their sale. Complaints and service requests stay with their department.",
       "handoverTo": "New owner",
       "handoverReason": "Reason",
       "handoverSave": "Hand over",
       "noOpenWork": "They have nothing open that you can hand over.",
   ```

   g) replace the line
   ```text
       "tableLabel": "Sales by seller"
   ```
   with
   ```text
       "tableLabel": "Sales by seller",
       "payouts": "Commission payouts"
     },
     "Commission": {
       "title": "Commission payouts",
       "intro": "What each employee's sales of a month earned them, and what was paid for it.",
       "lastMonth": "Last month",
       "running": "This month has not ended, so the commission can still change.",
       "empty": "No commission in this month.",
       "earned": "Commission",
       "paid": "Paid",
       "notPaid": "Not paid",
       "difference": "Difference",
       "record": "Record payout",
       "amountIn": "Amount paid in {currency}",
       "amountHint": "Worked out from the month's sales: {amount}",
       "save": "Save payout",
       "note": "If a sale changes after the payout, the difference shows it. A wrong payout is cancelled under Office expenses."
   ```

   h) immediately after the lines
   ```text
       "hint": "Lists, boards, team sales and the workspace figures show this branch only. Finance, suppliers, documents and search always cover the whole company."
     },
   ```
   insert
   ```text
     "Accounts": {
       "title": "Money accounts",
       "intro": "What is in each cash box and bank account, and the exchange rates you recorded.",
       "cash": "Daily cash",
       "noKey": "Your roles do not include the company's money accounts.",
       "noAccount": "There is no such money account.",
       "empty": "No money accounts yet. Add your cash box or bank account to follow what is in it.",
       "name": "Account name",
       "type": "Kind",
       "currency": "Currency",
       "in": "Money in",
       "out": "Money out",
       "balance": "Balance",
       "off": "Switched off",
       "loose": "{count, plural, one {# payment, refund or expense names} other {# payments, refunds and expenses name}} no account, so the balances leave {count, plural, one {it} other {them}} out.",
       "looseOpen": "See and put right",
       "looseTitle": "Money with no account",
       "looseIntro": "Payments, refunds and expenses that do not say which account they went through.",
       "add": "Add account",
       "opening": "Amount in it now",
       "openingHint": "Leave empty for zero. For an overdraft, start with a minus. It cannot be changed here later.",
       "saved": "Saved.",
       "change": "Change this account",
       "rename": "Save name",
       "switchOff": "Switch off",
       "switchOn": "Switch on",
       "offHint": "A switched-off account takes no new money and keeps its history.",
       "onHint": "Switch it on to use it for new money again.",
       "rates": "Exchange rates",
       "ratesIntro": "A rate is used only when money goes through an account in another currency. A recorded rate is never changed; add a new one.",
       "noRates": "No exchange rates yet.",
       "addRate": "Add rate",
       "rateFrom": "From currency",
       "rateTo": "To currency",
       "rate": "Rate",
       "rateHint": "How much of the second currency one unit of the first is worth.",
       "rateAt": "From when",
       "rateAtHint": "Leave empty for now.",
       "source": "Where the rate came from",
       "sourceHint": "For example: the bank and its sell rate.",
       "account": "Account",
       "paidInto": "Into which account (optional)",
       "paidFrom": "From which account (optional)",
       "refundFrom": "Paid out from which account (optional)",
       "noneChosen": "Not chosen",
       "rateFor": "Rate from {from} to {to}",
       "noRate": "No rate from {from} to {to} is recorded yet.",
       "setRate": "Add one",
       "place": "Choose its account",
       "noMoves": "No money moved in this period.",
       "statementNow": "By the lines you marked, the statement says",
       "unseen": "{count, plural, one {# line is} other {# lines are}} not marked as seen on a statement yet.",
       "allSeen": "Every line is marked as seen on a statement.",
       "tickOpen": "Check against a statement",
       "tickTitle": "Check {name} against its statement",
       "tickIntro": "Put the bank statement or the counted cash next to this list and tick each line you find on it.",
       "tickForm": "Lines to check",
       "tickHint": "Lines not marked yet, oldest first",
       "tickAll": "Tick all",
       "tickNone": "Untick all",
       "statementAfter": "{count, plural, =0 {With nothing ticked, the statement should say} one {With # line ticked, the statement should say} other {With # lines ticked, the statement should say}}",
       "statementDate": "Date of the statement",
       "statementDateHint": "The last day the statement covers. If its balance differs from the one above, look for the missing or wrong line before you save.",
       "tickSave": "Mark as seen",
       "unseenPart": "Showing {shown} of {count}: first those you can tick, from the oldest. Save these to see the rest.",
       "onStatement": "Seen on statement",
       "notSeen": "Not yet",
       "noAmount": "Its amount in this account is not known, so it cannot be ticked.",
       "unmark": "Take the mark off",
       "date": "Date",
       "what": "What",
       "who": "Who",
       "reference": "Reference",
       "amount": "Amount",
       "inAccount": "Amount in the account",
       "kind": {
         "opening": "In the account before",
         "customer_payment": "Received from customer",
         "supplier_payment": "Paid to supplier",
         "customer_refund": "Refunded to customer",
         "supplier_refund": "Refunded by supplier",
         "office_expense": "Office expense"
       }
     },
     "Expenses": {
       "title": "Office expenses",
       "commissionMonth": "For {month}",
       "commissionOf": "Commission month",
       "intro": "What the company spends that belongs to no customer, supplier or booking.",
       "cash": "Daily cash",
       "noKey": "Your roles do not include the company's expenses.",
       "new": "Record an expense",
       "newIntro": "Pay a supplier under Supplier payments instead, so the cost is not counted twice.",
       "create": "Save expense",
       "empty": "No expenses in this period.",
       "spentIn": "Spent in {currency}",
       "total": "Total",
       "category": "Kind",
       "amount": "Amount",
       "currency": "Currency",
       "paidTo": "Paid to",
       "paidToOptional": "Paid to (optional)",
       "branch": "Branch",
       "wholeCompany": "Whole company",
       "account": "Account",
       "noAccount": "No account named",
       "paidAt": "Paid at (optional)",
       "paidAtHint": "Cairo time. Leave empty for now.",
       "reference": "Reference",
       "referenceOptional": "Reference (optional)",
       "note": "Note",
       "noteOptional": "Note (optional)",
       "noteHint": "For example: rent for January.",
       "date": "Date",
       "what": "What",
       "from": "Paid by",
       "recordedBy": "Recorded by",
       "cancel": "Cancel an expense",
       "cancelRow": "Cancel",
       "cancelThis": "Cancel this expense",
       "why": "Why cancel {what}?",
       "cancelHint": "It stays in the list with this reason and is no longer counted. This cannot be undone.",
       "cancelledWhy": "Cancelled by {name}: {reason}",
       "cancelledFor": "Cancelled because"
     },
   ```

   i) immediately after the line
   ```text
     "Cash": {
   ```
   insert
   ```text
       "accounts": "Money accounts",
       "expenses": "Office expenses",
   ```

   j) immediately after the line
   ```text
       "supplierRefunded": "Refunded by suppliers",
   ```
   insert
   ```text
       "expensesPaid": "Office expenses",
   ```

   The resulting file's Git blob is 86fad5be6b523e03bcfc8089ddd6589f5b4d4ce3.

77. Check whether `apps/web/messages/ar.json` contains `"nameTaken": "يوجد لديك حساب نقدية بهذا الاسم. اختر اسمًا آخر.",`; if so record Already Applied when its Git blob is 84bc5927a0e3e04f0d4018960f12e7f983a3a5d7, and otherwise stop and report. Otherwise make exactly these 10 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "seasonTaken": "لهذا الموسم رقم مسجَّل بالفعل لهذه الخدمة والفئة. أوقف القديم أولًا ثم أضف الجديد.",
   ```
   insert
   ```text
           "nameTaken": "يوجد لديك حساب نقدية بهذا الاسم. اختر اسمًا آخر.",
           "accountOff": "حساب النقدية هذا موقوف. اختر حسابًا آخر.",
           "onStatement": "هذا المبلغ معلَّم كموجود في كشف حساب. أزل العلامة من حساب النقدية أولًا.",
           "commissionPaid": "عمولة هذا الموظف عن هذا الشهر بهذه العملة مسجَّلة بالفعل. لاستبدالها ألغِها أولًا من «مصروفات المكتب».",
           "rateLater": "يبدأ سعر الصرف هذا بعد وقت حركة المال. اختر سعرًا أسبق أو غيّر الوقت.",
   ```

   b) immediately after the lines
   ```text
         "commission": "عمولة",
         "other": "أخرى"
       },
   ```
   insert
   ```text
       "financialAccountType": {
         "cash": "خزينة",
         "bank": "حساب بنكي"
       },
   ```

   c) replace the line
   ```text
       "itemsDraftOnly": "تُضاف البنود ما دام العرض مسودة.",
   ```
   with
   ```text
       "itemsDraftOnly": "تُضاف البنود وتُصحَّح ما دام العرض مسودة.",
       "correct": "تصحيح",
       "correctNamed": "تصحيح: {name}",
       "correctSave": "حفظ التصحيح",
       "correctRemove": "إزالة البند",
       "correctLeave": "تركه كما هو",
   ```

   d) immediately after the line
   ```text
       "title": "مبيعاتي",
   ```
   insert
   ```text
       "paidToYou": "العمولة المدفوعة لك",
       "paidFor": "عن {month}، دُفعت في {day}",
   ```

   e) immediately after the line
   ```text
     "Statements": {
   ```
   insert
   ```text
       "age": "أعمار الديون",
       "ageIntro": "ما لا يزال على العملاء، حسب عدد الأيام بعد موعد الاستحقاق. الأقدم تأخرًا أولًا.",
       "oldestDue": "أقدم استحقاق {date}",
       "allCustomers": "كل العملاء، {currency}",
       "askCollect": "كلّف زميلًا بالتحصيل",
       "collecting": "التحصيل مع {name}",
       "collectingBy": "التحصيل مع {name}، حتى {date}",
       "ages": {
         "not_late": "غير متأخر",
         "late_1_30": "من 1 إلى 30 يومًا",
         "late_31_60": "من 31 إلى 60 يومًا",
         "late_61_90": "من 61 إلى 90 يومًا",
         "late_over_90": "أكثر من 90 يومًا",
         "other_amount": "خارج الفواتير المفتوحة"
       },
   ```

   f) immediately after the line
   ```text
       "noPermissions": "لا صلاحيات.",
   ```
   insert
   ```text
       "handover": "تسليم العمل المفتوح",
       "handoverIntro": "ينقل كل ما لديه من عمل مفتوح يمكنك فتحه إلى زميل واحد دفعة واحدة. ما باعه يبقى محسوبًا له. تبقى الشكاوى وطلبات الخدمة مع قسمها.",
       "handoverTo": "المسؤول الجديد",
       "handoverReason": "السبب",
       "handoverSave": "تسليم",
       "noOpenWork": "لا يوجد لديه عمل مفتوح يمكنك تسليمه.",
   ```

   g) replace the line
   ```text
       "tableLabel": "المبيعات حسب البائع"
   ```
   with
   ```text
       "tableLabel": "المبيعات حسب البائع",
       "payouts": "صرف العمولات"
     },
     "Commission": {
       "title": "صرف العمولات",
       "intro": "عمولة كل موظف عن مبيعات الشهر، وما دُفع له منها.",
       "lastMonth": "الشهر الماضي",
       "running": "لم ينتهِ هذا الشهر بعد، لذا قد تتغير العمولة.",
       "empty": "لا توجد عمولات في هذا الشهر.",
       "earned": "العمولة",
       "paid": "المدفوع",
       "notPaid": "لم تُدفع",
       "difference": "الفرق",
       "record": "تسجيل الصرف",
       "amountIn": "المبلغ المدفوع بعملة {currency}",
       "amountHint": "المحسوب من مبيعات الشهر: {amount}",
       "save": "حفظ الصرف",
       "note": "إذا تغيّر بيع بعد الصرف ظهر الفرق هنا. الصرف الخاطئ يُلغى من «مصروفات المكتب»."
   ```

   h) immediately after the lines
   ```text
       "hint": "تعرض القوائم واللوحات ومبيعات الفريق وأرقام مساحة العمل هذا الفرع فقط. المالية والموردون والمستندات والبحث تشمل الشركة كلها دائمًا."
     },
   ```
   insert
   ```text
     "Accounts": {
       "title": "حسابات النقدية",
       "intro": "رصيد كل خزينة وحساب بنكي، وأسعار الصرف التي سجّلتها.",
       "cash": "النقدية اليومية",
       "noKey": "أدوارك لا تشمل حسابات نقدية الشركة.",
       "noAccount": "لا يوجد حساب نقدية كهذا.",
       "empty": "لا توجد حسابات نقدية بعد. أضف خزينتك أو حسابك البنكي لتتابع رصيده.",
       "name": "اسم الحساب",
       "type": "النوع",
       "currency": "العملة",
       "in": "الوارد",
       "out": "الصادر",
       "balance": "الرصيد",
       "off": "موقوف",
       "loose": "{count, plural, one {حركة واحدة} two {حركتان} few {# حركات} many {# حركة} other {# حركة}} من الدفعات والمبالغ المستردة والمصروفات بلا حساب، ولذلك لا تدخل في الأرصدة.",
       "looseOpen": "اعرضها وصحّحها",
       "looseTitle": "أموال بلا حساب",
       "looseIntro": "دفعات ومبالغ مستردة ومصروفات لم يُذكر الحساب الذي مرّت به.",
       "add": "إضافة حساب",
       "opening": "المبلغ الموجود فيه الآن",
       "openingHint": "اتركه فارغًا إن كان صفرًا. وللسحب على المكشوف ابدأ بعلامة ناقص. لا يمكن تغييره هنا لاحقًا.",
       "saved": "تم الحفظ.",
       "change": "تعديل هذا الحساب",
       "rename": "حفظ الاسم",
       "switchOff": "إيقاف",
       "switchOn": "تشغيل",
       "offHint": "الحساب الموقوف لا يستقبل أموالًا جديدة ويحتفظ بسجله.",
       "onHint": "شغّله لاستخدامه في الأموال الجديدة من جديد.",
       "rates": "أسعار الصرف",
       "ratesIntro": "يُستخدم السعر فقط عندما يمر المال بحساب بعملة أخرى. السعر المسجَّل لا يُعدَّل؛ أضف سعرًا جديدًا.",
       "noRates": "لا توجد أسعار صرف بعد.",
       "addRate": "إضافة سعر",
       "rateFrom": "من عملة",
       "rateTo": "إلى عملة",
       "rate": "السعر",
       "rateHint": "كم تساوي الوحدة الواحدة من العملة الأولى بالعملة الثانية.",
       "rateAt": "يبدأ من",
       "rateAtHint": "اتركه فارغًا ليبدأ الآن.",
       "source": "مصدر السعر",
       "sourceHint": "مثال: البنك وسعر البيع لديه.",
       "account": "الحساب",
       "paidInto": "إلى أي حساب (اختياري)",
       "paidFrom": "من أي حساب (اختياري)",
       "refundFrom": "صُرف من أي حساب (اختياري)",
       "noneChosen": "لم يُحدَّد",
       "rateFor": "السعر من {from} إلى {to}",
       "noRate": "لا يوجد سعر مسجَّل من {from} إلى {to} بعد.",
       "setRate": "أضف سعرًا",
       "place": "اختر حسابها",
       "noMoves": "لم يتحرك مال في هذه الفترة.",
       "statementNow": "حسب الحركات التي علّمتها، رصيد كشف الحساب",
       "unseen": "{count, plural, one {حركة واحدة لم تُعلَّم} two {حركتان لم تُعلَّما} few {# حركات لم تُعلَّم} many {# حركة لم تُعلَّم} other {# حركة لم تُعلَّم}} بعد كموجودة في كشف حساب.",
       "allSeen": "كل الحركات معلَّمة كموجودة في كشف حساب.",
       "tickOpen": "راجع على كشف الحساب",
       "tickTitle": "مراجعة {name} على كشف الحساب",
       "tickIntro": "ضع كشف البنك أو النقدية التي عددتها بجانب هذه القائمة، وعلّم كل حركة تجدها فيه.",
       "tickForm": "حركات للمراجعة",
       "tickHint": "الحركات غير المعلَّمة، الأقدم أولًا",
       "tickAll": "علّم الكل",
       "tickNone": "ألغِ تعليم الكل",
       "statementAfter": "{count, plural, =0 {بدون أي تعليم، المفروض أن يكون رصيد الكشف} one {بعد تعليم حركة واحدة، المفروض أن يكون رصيد الكشف} two {بعد تعليم حركتين، المفروض أن يكون رصيد الكشف} few {بعد تعليم # حركات، المفروض أن يكون رصيد الكشف} many {بعد تعليم # حركة، المفروض أن يكون رصيد الكشف} other {بعد تعليم # حركة، المفروض أن يكون رصيد الكشف}}",
       "statementDate": "تاريخ كشف الحساب",
       "statementDateHint": "آخر يوم يغطيه الكشف. إذا اختلف رصيده عن الرصيد أعلاه فابحث عن الحركة الناقصة أو الخاطئة قبل الحفظ.",
       "tickSave": "احفظ كموجودة في الكشف",
       "unseenPart": "تظهر {shown} من {count}: أولًا ما يمكن تعليمه، من الأقدم. احفظها لترى الباقي.",
       "onStatement": "في كشف الحساب",
       "notSeen": "ليس بعد",
       "noAmount": "مبلغها في هذا الحساب غير معروف، لذلك لا يمكن تعليمها.",
       "unmark": "أزل العلامة",
       "date": "التاريخ",
       "what": "الحركة",
       "who": "الطرف",
       "reference": "المرجع",
       "amount": "المبلغ",
       "inAccount": "المبلغ في الحساب",
       "kind": {
         "opening": "الموجود في الحساب قبلها",
         "customer_payment": "مستلم من عميل",
         "supplier_payment": "مدفوع لمورد",
         "customer_refund": "مسترد لعميل",
         "supplier_refund": "مسترد من مورد",
         "office_expense": "مصروف مكتب"
       }
     },
     "Expenses": {
       "title": "مصروفات المكتب",
       "commissionMonth": "عن {month}",
       "commissionOf": "شهر العمولة",
       "intro": "ما تنفقه الشركة ولا يخص عميلًا أو موردًا أو حجزًا.",
       "cash": "النقدية اليومية",
       "noKey": "أدوارك لا تشمل مصروفات الشركة.",
       "new": "تسجيل مصروف",
       "newIntro": "ادفع للمورّد من «مدفوعات الموردين» حتى لا تُحسب التكلفة مرتين.",
       "create": "حفظ المصروف",
       "empty": "لا توجد مصروفات في هذه الفترة.",
       "spentIn": "المصروف بعملة {currency}",
       "total": "الإجمالي",
       "category": "النوع",
       "amount": "المبلغ",
       "currency": "العملة",
       "paidTo": "دُفع إلى",
       "paidToOptional": "دُفع إلى (اختياري)",
       "branch": "الفرع",
       "wholeCompany": "الشركة كلها",
       "account": "الحساب",
       "noAccount": "بلا حساب",
       "paidAt": "وقت الدفع (اختياري)",
       "paidAtHint": "بتوقيت القاهرة؛ الفارغ يعني الآن.",
       "reference": "المرجع",
       "referenceOptional": "المرجع (اختياري)",
       "note": "ملاحظة",
       "noteOptional": "ملاحظة (اختياري)",
       "noteHint": "مثال: إيجار يناير.",
       "date": "التاريخ",
       "what": "البيان",
       "from": "دفعه",
       "recordedBy": "سجّله",
       "cancel": "إلغاء مصروف",
       "cancelRow": "إلغاء",
       "cancelThis": "إلغاء هذا المصروف",
       "why": "لماذا تلغي {what}؟",
       "cancelHint": "يبقى في القائمة مع هذا السبب ولا يُحسب بعد الآن. لا يمكن التراجع عن الإلغاء.",
       "cancelledWhy": "ألغاه {name}: {reason}",
       "cancelledFor": "سبب الإلغاء"
     },
   ```

   i) immediately after the line
   ```text
     "Cash": {
   ```
   insert
   ```text
       "accounts": "حسابات النقدية",
       "expenses": "مصروفات المكتب",
   ```

   j) immediately after the line
   ```text
       "supplierRefunded": "المسترد من الموردين",
   ```
   insert
   ```text
       "expensesPaid": "مصروفات المكتب",
   ```

   The resulting file's Git blob is 84bc5927a0e3e04f0d4018960f12e7f983a3a5d7.

78. Check whether `apps/web/e2e/finance.spec.ts` contains `import { as, capture, count, loseAnswer, SINAI, sql, tokenOf, unique, userId } from "./sta`; if so record Already Applied when its Git blob is 122c623557b656cbad034c3d1417617faa33ad19, and otherwise stop and report. Otherwise make exactly these 3 edits (the finance browser tests), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { as, capture, count, loseAnswer, SINAI, sql, tokenOf, unique } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";
   ```
   with
   ```text
   import { as, capture, count, loseAnswer, SINAI, sql, tokenOf, unique, userId } from "./staff";
   import { api, expectAccessible, expectInSight, freshCode, signIn } from "./support";
   ```

   b) immediately after the line
   ```text
     const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
   ```
   insert
   ```text
     // A seller has no financial documents, so neither the age of debt nor its rows are offered, even at its own address.
     await seller.goto("/en/app/statements?view=age");
     await expect(seller.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(seller.getByRole("link", { name: S.age, exact: true })).toHaveCount(0);
     await expect(seller.getByTestId("debt-age-row")).toHaveCount(0);
   ```

   c) immediately after the lines
   ```text
     await expect(balance.getByTestId("balance")).toContainText("600.00");
     await expectAccessible(page);

   ```
   insert
   ```text
     // How old that debt is: not late without a due day, then 31 to 60 days once the invoice was due 45 days ago.
     await page.getByRole("link", { name: S.age, exact: true }).click();
     await expect(page).toHaveURL(/view=age/);
     const aged = page.getByTestId("debt-age-row").filter({ hasText: name });
     const cells = async () => (await aged.getByRole("cell").allInnerTexts()).slice(1).map((cell) => cell.replace(/[^\d.,–]/g, ""));
     await expect(aged).toHaveCount(1);
     // The whole debt comes first, in sight on a phone; its age follows.
     await expectInSight(aged.getByRole("cell").nth(1));
     expect(await cells()).toEqual(["600.00", "600.00", "–", "–", "–", "–", "–"]);
     sql(`update public.invoices set due_date = current_date - 45 where id = '${invoiceId}' returning 1`);
     await page.goto(`/en/app/statements?view=age&q=${encodeURIComponent(name)}`);
     expect(await cells()).toEqual(["600.00", "–", "–", "600.00", "–", "–", "–"]);
     await expectAccessible(page);

     // Who collects it: a finance manager may not create tasks, so is offered nothing; once the company grants this one
     // person the right, the link opens the customer's task form on "collect payment", and the debt then names the person.
     const ask = aged.getByRole("link", { name: `${S.askCollect}: ${name}`, exact: true });
     const granted = `tenant_id = (select tenant_id from public.users where id = '${userId("cashier")}') and user_id = '${userId("cashier")}'`;
     const ungrant = () => sql(`delete from public.user_permission_grants where ${granted}`);
     ungrant();
     await page.reload();
     await expect(aged).toHaveCount(1);
     await expect(ask).toHaveCount(0);
     sql(
       `insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason) select u.tenant_id, u.id, p.id, 'grant', 'Collects debts' from public.users u, public.permissions p where u.id = '${userId("cashier")}' and p.key in ('CREATE_TASK', 'VIEW_ASSIGNED_TASKS')`,
     );
     await page.reload();
     await expectInSight(ask);
     await ask.click();
     await expect(page).toHaveURL(new RegExp(`/en/app/customers/${customerId}\\?task=collect_payment#tasks$`));
     const collect = page.getByRole("form", { name: C.tasks.new });
     await expect(collect.getByLabel(C.tasks.type)).toHaveValue("collect_payment");
     await collect.getByLabel(C.tasks.name).fill("Call about the unpaid invoice");
     await collect.getByLabel(C.tasks.due).fill("2099-01-15T10:00");
     await collect.getByRole("button", { name: C.tasks.add, exact: true }).click();
     await expect(page.getByText("Call about the unpaid invoice", { exact: true })).toBeVisible();
     await page.goto(`/en/app/statements?view=age&q=${encodeURIComponent(name)}`);
     await expect(aged).toContainText(S.collectingBy.replace("{name}", sql(`select full_name from public.users where id = '${userId("cashier")}'`)).replace("{date}", "Jan 15, 2099"));
     await expect(ask).toHaveCount(0);
     await expectAccessible(page);
     ungrant();

   ```

   The resulting file's Git blob is 122c623557b656cbad034c3d1417617faa33ad19.

79. Check whether `apps/web/e2e/notifications.spec.ts` contains `// Newest first. The late-reply job writes every minute too, so only a newer row may stand`; if so record Already Applied when its Git blob is 9699046efffa7165b40f2835dbab6234d8dcef7d, and otherwise stop and report. Otherwise make exactly these 2 edits (the notification browser tests), each matched once, and change nothing else:

   a) replace the lines
   ```text
     // Newest first: the one just written heads the list and opens its lead.
     const row = page.getByTestId("notification-row").first();
   ```
   with
   ```text
     // Newest first. The late-reply job writes every minute too, so only a newer row may stand above the one just written.
     const href = `/en/app/leads/${leadId}`;
     const rows = page.getByTestId("notification-row");
     const row = rows.filter({ has: page.locator(`a[href="${href}"]`) });
   ```

   b) replace the line
   ```text
     await expect(row.getByRole("link", { name: N.open })).toHaveAttribute("href", `/en/app/leads/${leadId}`);
   ```
   with
   ```text
     await expect(row.getByRole("link", { name: N.open })).toHaveAttribute("href", href);
     const above = await rows.evaluateAll((all, link) => all.findIndex((one) => one.querySelector(`a[href="${link}"]`)), href);
     const newer = count(
       `select count(*) from public.notifications n join public.notifications mine on mine.target_user_id = n.target_user_id
        where mine.id = '${notification}' and n.created_at > mine.created_at`,
     );
     expect(above).toBeLessThanOrEqual(newer);
   ```

   The resulting file's Git blob is 9699046efffa7165b40f2835dbab6234d8dcef7d.

80. Check whether `apps/web/e2e/support.ts` contains `import { type APIRequestContext, type BrowserContext, expect, type Locator, type Page } fr`; if so record Already Applied when its Git blob is 87c63b190f2abedce1023ac14212bd1f64cd33b0, and otherwise stop and report. Otherwise make exactly these 2 edits (the shared helper of the browser tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type APIRequestContext, type BrowserContext, expect, type Page } from "@playwright/test";
   ```
   with
   ```text
   import { type APIRequestContext, type BrowserContext, expect, type Locator, type Page } from "@playwright/test";
   ```

   b) immediately after the lines
   ```text
    * call closeNav after.
    */
   ```
   insert
   ```text
   /** The cell or link lies wholly in the visible part of its table: nobody has to scroll sideways to find it, in either direction. */
   export async function expectInSight(target: Locator) {
     await expect(target).toBeVisible();
     const cut = await target.evaluate((node) => {
       const box = node.getBoundingClientRect();
       const frame = node.closest('[data-slot="table-container"]')!.getBoundingClientRect();
       return Math.max(frame.left - box.left, box.right - frame.right, 0);
     });
     expect(cut).toBeLessThanOrEqual(1);
   }

   ```

   The resulting file's Git blob is 87c63b190f2abedce1023ac14212bd1f64cd33b0.

81. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `| p_refund_id uuid, p_to_status text, p_reason text, p_financial_account_id uuid, p_excha.`; if so record Already Applied when its Git blob is e23a850354ba76a2d4be927ff9660efac40f22c6, and otherwise stop and report. Otherwise make exactly these 15 edits (the generated API contract), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `advance_refund` | p_refund_id uuid, p_to_status text, p_reason text | `text` | invoker | RECORD_REFUND + per transition: RECORD_REFUND | - | refunds | 3 | yes |
   ```
   with
   ```text
   | `advance_refund` | p_refund_id uuid, p_to_status text, p_reason text, p_financial_account_id uuid, p_excha... | `text` | invoker | RECORD_REFUND + per transition: RECORD_REFUND | - | refunds | 5 | yes |
   ```

   b) immediately after the line
   ```text
   | `correct_passenger_manifest` | p_booking_item_passenger_id uuid, p_new_passenger_id uuid, p_reason text | `void` | invoker | - | - | booking_item_passengers | 5 | yes |
   ```
   insert
   ```text
   | `correct_quotation_item` | p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text | `uuid` | invoker | CREATE_QUOTATION | - | quotation_items | 5 | -- |
   ```

   c) replace the line
   ```text
   | `daily_cash_summary` | p_date date | `TABLE(branch_id uuid, branch_name text, currency_code text, customer_received numeric, supplier_paid numeric, customer_refunded numeric, supplier_refunded numeric, net numeric, entry_count integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
   ```
   with
   ```text
   | `daily_cash_summary` | p_date date | `TABLE(branch_id uuid, branch_name text, currency_code text, customer_received numeric, supplier_paid numeric, customer_refunded numeric, supplier_refunded numeric, expenses_paid numeric, net numeric, entry_count integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
   ```

   d) immediately after the line
   ```text
   | `feature_group_list` |  | `TABLE(code text, name text, sort_order integer, is_built_in boolean, is_active boolean)` | invoker | MANAGE_PERMISSIONS | - | - | 1 | -- |
   ```
   insert
   ```text
   | `financial_account_balances` |  | `TABLE(financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean, opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamp with time zone, statement_balance numeric, unseen integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
   | `financial_account_movements` | p_financial_account_id uuid, p_from date, p_to date, p_unseen_only boolean | `jsonb` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 3 | -- |
   ```

   e) immediately after the line
   ```text
   | `grant_user_permission` | p_user_id uuid, p_permission_key text, p_effect text, p_ends_at timestamp with time zone | `uuid` | invoker | MANAGE_PERMISSIONS | user_permission_grants | - | 3 | yes |
   ```
   insert
   ```text
   | `hand_over_work` | p_from_user_id uuid, p_to_user_id uuid, p_reason text | `bigint` | invoker | MANAGE_USERS | - | bookings, conversations, quotations | 7 | -- |
   ```

   f) immediately after the line
   ```text
   | `margin_report` | p_by text, p_from timestamp with time zone, p_to timestamp with time zone, p_branch_id ... | `TABLE(group_key text, group_label text, currency_code text, item_count bigint, selling_total numeric, cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 2 | -- |
   ```
   insert
   ```text
   | `mark_statement_lines` | p_financial_account_id uuid, p_lines jsonb, p_statement_date date | `integer` | invoker | RECORD_PAYMENT | - | expenses, payments, refunds | 4 | -- |
   ```

   g) immediately after the line
   ```text
   | `merge_customer_identity` | p_source_customer_id uuid, p_target_customer_id uuid, p_reason text | `uuid` | invoker | MERGE_CUSTOMER_IDENTITY | customer_identity_merges | customer_contact_methods, customers | 10 | yes |
   ```
   insert
   ```text
   | `money_posting` | p_kind text, p_id uuid | `TABLE(financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric, statement_date date)` | invoker | inline has_permission check | - | - | 0 | -- |
   ```

   h) immediately after the line
   ```text
   | `move_features` | p_permission_keys text[], p_group_code text | `integer` | invoker | MANAGE_PERMISSIONS | tenant_features | - | 2 | -- |
   ```
   insert
   ```text
   | `my_commission_payouts` | p_from date, p_to date | `TABLE(commission_month date, currency_code text, amount numeric, paid_at timestamp with time zone)` | invoker | - | - | - | 0 | -- |
   ```

   i) immediately after the line
   ```text
   | `my_trusted_devices` |  | `TABLE(id uuid, device_identifier text, status_code text, first_seen_at timestamp with time zone, last_seen_at timestamp with time zone, verified_at timestamp with time zone, revoked_at timestamp with time zone)` | invoker | - | - | - | 0 | yes |
   ```
   insert
   ```text
   | `open_work_counts` | p_user_id uuid | `TABLE(kind text, open_count bigint)` | invoker | - | - | - | 0 | -- |
   ```

   j) replace the line
   ```text
   **142 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **150 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```

   k) immediately after the line
   ```text
   | `reporting.booking_pipeline` | 5 | invoker | authenticated |
   ```
   insert
   ```text
   | `reporting.customer_debt_age` | 12 | invoker | authenticated |
   ```

   l) replace the line
   ```text
   | `events` | `S---` | no | no | audit_insert, audit_read |
   ```
   with
   ```text
   | `events` | `S---` | no | no | audit_insert, audit_read, events_money_accounts_read |
   ```

   m) immediately after the line
   ```text
   | `exchange_rates` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
   ```
   insert
   ```text
   | `expenses` | `SI--` | yes | conditional | scope_insert, scope_read, scope_update |
   ```

   n) replace the line
   ```text
   | `payments` | `SIU-` | yes | conditional | scope_isolation |
   ```
   with
   ```text
   | `payments` | `-I--` | yes | conditional | scope_isolation |
   ```

   o) replace the line
   ```text
   | `refunds` | `SIU-` | yes | conditional | scope_isolation |
   ```
   with
   ```text
   | `refunds` | `-I--` | yes | conditional | scope_isolation |
   ```

   The resulting file's Git blob is e23a850354ba76a2d4be927ff9660efac40f22c6.

82. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2027-01-02 (CRM SPEC-383: FA-3 and FA-4 found and fixed; guard test 244.)`; if so record Already Applied when its Git blob is 1dbc116e2d7e4ae690297207bb4571458aabdfad, and otherwise stop and report. Otherwise make exactly these 3 edits (the gap register), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382: BOOK-16 and CUST-19 found and fixed; guard tests 238 and 242.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-383: FA-3 and FA-4 found and fixed; guard test 244.)

   Previously: 2027-01-02 (CRM SPEC-382: BOOK-16 and CUST-19 found and fixed; guard tests 238 and 242.)
   ```

   b) immediately after the line
   ```text
   | FA-2 | Cross-currency account/payment combinations require explicit conversion evidence | finance integrity | Low | O | 6 | — | ✅ | **RESOLVED 2026-09-09.** Allowed only with positive rate, account-currency amount, and server-derived evidence time; silent cross-currency treatment is rejected (`20260909131000`, test 113). | — | session-2026-09-09-ten-decision-closure | 09-05 | 09-09 |
   ```
   insert
   ```text
   | FA-3 | **Opening or changing a bank account or cash box left no record** | audit trail · financial | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-383, `20261228100000`).** `financial_account_created` was a registered event, and nothing emitted it, so nobody could tell who opened an account, changed its opening balance or switched it off. Repair: one trigger on `public.financial_accounts` records the opening, and one new event records a later change with the person and the time. Guard: `244_money_accounts_test.sql`. | — | SPEC-383-money-accounts-expenses-statements-and-handover | 01-02 | 01-02 |
   | FA-4 | **No recorded money said which cash box or bank account it went through** | data integrity · financial | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-383, `20261228100000`).** `payments.financial_account_id` existed, but no function and no screen could set it, and a refund had no such column, so no account had lines or a balance to compare with a bank statement. Repair: the payment, supplier payment and refund functions take an account, a guard refuses a closed account and an account of another company, and each account shows its lines and its balance. Guard: `244_money_accounts_test.sql`. | — | SPEC-383-money-accounts-expenses-statements-and-handover | 01-02 | 01-02 |
   ```

   c) immediately after the line
   ```text
   - **Test requirement (met):** `62_action_attribution_test.sql` (9) — finance decides the request by direct DML naming the owner as reviewer and the row records FINANCE; an unrelated update by the owner leaves the reviewer unchanged (the assertion that justifies the on-change condition); the uploader derived on the same shape; the session-less path proven to keep what it sets.
   ```
   insert
   ```text
   - **SUBJECT, not an actor (2026-12-27):** `expenses.commission_user_id` names the employee a commission was paid to, so the caller supplies it. The actor is `created_by`, which `app.derive_created_by` derives. The table's foreign key keeps the person inside the company, `app.guard_expense_change` refuses a payout to oneself, and one unique index allows one payout per employee, month and currency; `248_commission_payouts_test.sql` proves each on a direct INSERT.
   ```

   The resulting file's Git blob is 1dbc116e2d7e4ae690297207bb4571458aabdfad.

83. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2027-01-02 (CRM SPEC-383:`; if so record Already Applied when its Git blob is e16a80e030f50a50d6ba5fbc305aafd94591df1e, and otherwise stop and report. Otherwise make exactly these 7 edits (the surface disposition), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382: `trip_packages`, `trip_package_lines`, `trip_links` and `pilgrimage_season_places` are born `AUDITED` at `ADVERSARIAL`, proved by tests 239, 240 and 243; `booking_items` and `customer_contact_methods` gain BOOK-16 and CUST-19, both fixed.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-383: `expenses` is born `AUDITED` at `ADVERSARIAL`, proved by test 246; `financial_accounts` gains FA-3, `payments` and `refunds` gain FA-4, all fixed.)

   Previously: 2027-01-02 (CRM SPEC-382: `trip_packages`, `trip_package_lines`, `trip_links` and `pilgrimage_season_places` are born `AUDITED` at `ADVERSARIAL`, proved by tests 239, 240 and 243; `booking_items` and `customer_contact_methods` gain BOOK-16 and CUST-19, both fixed.)
   ```

   b) replace the line
   ```text
   **99 of 99 recorded · 83 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **100 of 100 recorded · 84 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 99 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 100 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) immediately after the line
   ```text
   | `exchange_rates` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | FX-5, FX-6 | `166_an_exchange_rate_is_set_with_step_up_and_keeps_its_meaning_once_cited_test.sql` (12 assertions, ten attack classes declared, TENANT, STATE, CONCURRENCY and REPLAY N/A) proves that a finance manager sets a rate only at `aal2` and an employee without `SET_EXCHANGE_RATE` is refused; that a rate a booking item cites cannot be rewritten, re-dated or turned around by any writer, the platform included, while a rate nothing cites may still be corrected; that every set and correction is recorded once as `exchange_rate_set` (critical) with the previous and current values; and that a session-less platform write sets a rate. Tests 101 (the rate guard only reads adjustments) and 155 (64b: the cited rate's rewrite is refused) moved for those reasons; 26, 29, 39, 83, 95, 98, 106, 113 and 126 pass unchanged. **Swept and classified as non-defects:** another tenant reads no rate (the scope policies); no DELETE grant; an employee is refused by RLS. 0 hosted rates. |
   ```
   insert
   ```text
   | `expenses` | **AUDITED** | ADVERSARIAL | `SPEC-383-money-accounts-expenses-statements-and-handover` | — | `246_office_expenses_test.sql` (60 assertions; AUTH, TENANT, DOOR, STATE, INPUT, REPLAY, BUSINESS, PRIVILEGE declared) proves that an expense is written only under RECORD_PAYMENT and read only under VIEW_FINANCIAL_DOCUMENTS, that its amount, currency, day and category never change after the insert, that a cancel needs a reason and stays, that nobody deletes a row, and that another company reads and writes none. Born with the table (`20261228120000`). | — |
   ```

   e) replace the line
   ```text
   | `financial_accounts` | **AUDITED** | ADVERSARIAL | `session-2026-09-05-batch6-adversarial-program` | FA-1, FA-2, BRANCH-4 | `113_cross_currency_payment_evidence_test.sql`: FA-2 is resolved (migration `20260909131000`). A payment into an account in another currency needs explicit conversion evidence: the rate, the account-currency amount and a server-derived evidence time. Re-dispositioned 2026-11-22 by SPEC-331; superseded Next: FA-2 is an owner question: may a bank account receive a payment in another currency? **2026-12-13 (CRM SPEC-361, BRANCH-4):** read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read; writes stay tenant-scoped and charged by their trigger; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```
   with
   ```text
   | `financial_accounts` | **AUDITED** | ADVERSARIAL | `session-2026-09-05-batch6-adversarial-program` | FA-1, FA-2, BRANCH-4, FA-3 | `113_cross_currency_payment_evidence_test.sql`: FA-2 is resolved (migration `20260909131000`). A payment into an account in another currency needs explicit conversion evidence: the rate, the account-currency amount and a server-derived evidence time. Re-dispositioned 2026-11-22 by SPEC-331; superseded Next: FA-2 is an owner question: may a bank account receive a payment in another currency? **2026-12-13 (CRM SPEC-361, BRANCH-4):** read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read; writes stay tenant-scoped and charged by their trigger; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```

   f) replace the line
   ```text
   | `payments` | **AUDITED** | ADVERSARIAL | `SPEC-238-payment-is-recorded-on-every-door` | PAY-2, PAY-3, PAY-4 | `126_payment_write_capability_parity_test.sql` proves an employee who sees the payment but lacks RECORD_PAYMENT is refused by the guard's own message on direction, customer, supplier, booking, item, account, currency, method, paid time and rate, with both customers' balances unchanged; same-value assignments, reference edits, the owner's amount correction and a session-less guarded change still land. An installed amount-only mutant lets the same employee's direction, customer and currency rewrites persist and move real balances; the original function is restored byte-identically. **2026-09-28 (SPEC-238):** `140_payment_is_recorded_on_every_door_test.sql` closes **PAY-3** — one deferred-trigger creation event per customer or supplier payment on the RPC, table and platform doors (refund directions stay PAY-4's), `payment_recorded` for customer and `supplier_payment_recorded` for supplier payments, with an in-file mutation. **PAY-4 remains OPEN.** **2026-11-22 (CRM SPEC-327):** `AUDITED`, because PAY-4 is fixed in the gap register: `20261122100000` adds the validated `payments_amount_positive_check` (`amount > 0`) and `185_...` proves a zero `customer_refund` row refused at the table door for the owner at aal2 and for the platform, a recorded payment that cannot be emptied to zero, the smallest positive amount and `app.record_payment` still accepted, verified on Platinum Primary. |
   ```
   with
   ```text
   | `payments` | **AUDITED** | ADVERSARIAL | `SPEC-238-payment-is-recorded-on-every-door` | PAY-2, PAY-3, PAY-4, FA-4 | `126_payment_write_capability_parity_test.sql` proves an employee who sees the payment but lacks RECORD_PAYMENT is refused by the guard's own message on direction, customer, supplier, booking, item, account, currency, method, paid time and rate, with both customers' balances unchanged; same-value assignments, reference edits, the owner's amount correction and a session-less guarded change still land. An installed amount-only mutant lets the same employee's direction, customer and currency rewrites persist and move real balances; the original function is restored byte-identically. **2026-09-28 (SPEC-238):** `140_payment_is_recorded_on_every_door_test.sql` closes **PAY-3** — one deferred-trigger creation event per customer or supplier payment on the RPC, table and platform doors (refund directions stay PAY-4's), `payment_recorded` for customer and `supplier_payment_recorded` for supplier payments, with an in-file mutation. **PAY-4 remains OPEN.** **2026-11-22 (CRM SPEC-327):** `AUDITED`, because PAY-4 is fixed in the gap register: `20261122100000` adds the validated `payments_amount_positive_check` (`amount > 0`) and `185_...` proves a zero `customer_refund` row refused at the table door for the owner at aal2 and for the platform, a recorded payment that cannot be emptied to zero, the smallest positive amount and `app.record_payment` still accepted, verified on Platinum Primary. |
   ```

   g) replace the line
   ```text
   | `refunds` | **AUDITED** | ADVERSARIAL | `SPEC-217-refund-door-integrity` | RFD-1, RFD-2, RFD-3 | `123_refund_door_integrity_test.sql` proves real-row visibility, absent RECORD_REFUND, unchanged balance after refused direction and currency changes, the RPC's three-event lifecycle, allowed direct customer and supplier paths, the requested positive entry rule, server-derived completion, MFA and tenant boundaries. SPEC-217 closes **RFD-1**, **RFD-2** and the `refunds` instance of **ENTRY-1** with one refund-local guard; catalog, subscription, status-transition and creator-attribution controls remain. **RFD-3 remains OPEN:** a legal authorized direct status progression still emits no refund event; changing event authority while retaining RPC `p_reason` is a separate repair. `authenticated` has no DELETE grant. **2026-11-21 (CRM SPEC-326):** `AUDITED`, because RFD-3 is fixed in the gap register: `20261121110000` and `184_refund_conversation_and_settlement_are_recorded_on_every_door_test.sql` prove that the table door records a refund's request, approval and completion once each under the caller, that the RPC door records the same three acts once each with its reasons, and that `completed_at` is server-stamped on both doors, verified on Platinum Primary. |
   ```
   with
   ```text
   | `refunds` | **AUDITED** | ADVERSARIAL | `SPEC-217-refund-door-integrity` | RFD-1, RFD-2, RFD-3, FA-4 | `123_refund_door_integrity_test.sql` proves real-row visibility, absent RECORD_REFUND, unchanged balance after refused direction and currency changes, the RPC's three-event lifecycle, allowed direct customer and supplier paths, the requested positive entry rule, server-derived completion, MFA and tenant boundaries. SPEC-217 closes **RFD-1**, **RFD-2** and the `refunds` instance of **ENTRY-1** with one refund-local guard; catalog, subscription, status-transition and creator-attribution controls remain. **RFD-3 remains OPEN:** a legal authorized direct status progression still emits no refund event; changing event authority while retaining RPC `p_reason` is a separate repair. `authenticated` has no DELETE grant. **2026-11-21 (CRM SPEC-326):** `AUDITED`, because RFD-3 is fixed in the gap register: `20261121110000` and `184_refund_conversation_and_settlement_are_recorded_on_every_door_test.sql` prove that the table door records a refund's request, approval and completion once each under the caller, that the RPC door records the same three acts once each with its reasons, and that `completed_at` is server-stamped on both doors, verified on Platinum Primary. |
   ```

   The resulting file's Git blob is e16a80e030f50a50d6ba5fbc305aafd94591df1e.

84. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2027-01-02 (CRM SPEC-383, V1 step 4, under the owner's release order of 2026`; if so record Already Applied when its Git blob is 9505f636af49cda59b602edabc78d81208af7889, and otherwise stop and report. Otherwise make exactly this one edit (the execution plan), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382, V1 step 3, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: the lines of an accepted quotation become booked services in one press, trips that are sold again are saved as packages, a quotation can be copied, a booking prints as an itinerary and a service as a voucher, a customer opens the trip by a private link, and Hajj and Umrah places are counted per season. Migrations `20261227140000` to `20261227200000`, guard tests 237 to 243.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-383, V1 step 4, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: payments and refunds name the cash box or bank account they went through and each account shows its lines and balance, customer debt is split by how late it is, office expenses and paid commissions are recorded, a line found on the bank statement is marked and frozen, a manager hands the open work of an employee to a colleague, and a draft quotation line is corrected or taken off. Migrations `20261228100000` to `20261228160000`, guard tests 244 to 250.)

   Previously: 2027-01-02 (CRM SPEC-382, V1 step 3, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: the lines of an accepted quotation become booked services in one press, trips that are sold again are saved as packages, a quotation can be copied, a booking prints as an itinerary and a service as a voucher, a customer opens the trip by a private link, and Hajj and Umrah places are counted per season. Migrations `20261227140000` to `20261227200000`, guard tests 237 to 243.)
   ```

   The resulting file's Git blob is 9505f636af49cda59b602edabc78d81208af7889.

85. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 330 migrations** (latest`; if so record Already Applied when its Git blob is 63f2d9d7a4e9e118e43aacfbca075896e0672f94, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 330 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 323 migrations** (latest `20261227200000`), ledger `c63c40edce1cc30f1b2e1aa7127252b5`. full-function-surface hash `b3569951235b1d6b70244b2a1fd08f78` (563 functions), structural-surface hash `9e7cfc90ac3d0338f527acf065d4fb61` (4,173 objects). All ten surfaces match. Ledger read FROM Primary 2027-01-02. **142 client RPCs**. Suite **243 files / 6,158 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 330 migrations** (latest `20261228160000`), ledger `46ac687360766b0e40b4d513e5d5d06c`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 323 (`20261227200000`) until SPEC-383 is applied; at that state: full-function-surface hash `b3569951235b1d6b70244b2a1fd08f78` (563 functions), structural-surface hash `9e7cfc90ac3d0338f527acf065d4fb61` (4,173 objects). All ten surfaces match. Ledger read FROM Primary 2027-01-02. **150 client RPCs**. Suite **250 files / 6,561 assertions**.
   ```

   The resulting file's Git blob is 63f2d9d7a4e9e118e43aacfbca075896e0672f94.

86. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 100 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 330 migrations, latest `20261228160000`, fingerprint `46ac687360766b0e40b4d513e5d5d06c`, 250 files and 6,561 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 323, `20261227200000` and `c63c40edce1cc30f1b2e1aa7127252b5`; the seven versions, the table `expenses`, the seven new columns and the nineteen new `app` functions absent; accounts of one company that share a name counted (the first version renames the newer ones); certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `payments`, `refunds`, `financial_accounts`, `exchange_rates`, `quotations`, `quotation_items`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 85. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

87. **Apply the seven exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261228100000`, `20261228110000`, `20261228120000`, `20261228130000`, `20261228140000`, `20261228150000` and `20261228160000`. Afterward verify the seven ledger rows; the table `expenses` with its row rules and column grants; the seven columns with their keys; the two views `customer_debt_age`, each with the rights of its reader; the replaced and re-created functions, each once and with their former grants; the nineteen new `app` functions and the eight new `public` ones, none executable by `anon`; the column grants of `payments` and `refunds`, without the statement date of either and without the account, rate and converted amount of a refund; the restrictive row rule on `events`; the twenty-three triggers; the new catalog type and the thirteen values; 100 public tables, 83 catalog types, 715 values, 79 permissions and 329 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

88. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 85. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

89. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 87. Set `Last Completed: **SPEC-383: Money accounts, expenses, statements and handover of work.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] A payment or completed refund names the account it went through. `check: blob supabase/migrations/20261228100000_money_accounts.sql febc5fe945a6fcc899383c05963d7938b23a0de6`
- [x] The unpaid invoices of a customer are split by how late they are. `check: blob supabase/migrations/20261228110000_customer_debt_age.sql d75536eef67a8c53b65c426e65f32413bf7103a8`
- [x] An office expense is recorded once and cancelled with a reason. `check: blob supabase/migrations/20261228120000_office_expenses.sql 05b7b9cf8d4f52492f35c41dc170d3ff3ec229a8`
- [x] Money seen on a statement is marked and then frozen. `check: blob supabase/migrations/20261228130000_statement_marks.sql ed8127c5c192dfc1f230d4e5f589250f9ebaf8ad`
- [x] A commission is paid once for each employee, month and currency. `check: blob supabase/migrations/20261228140000_commission_payouts.sql f3b88a780d7a8e5bb3d65ad5b0703cd34d754639`
- [x] All open work of one person moves to a colleague, or none. `check: blob supabase/migrations/20261228150000_hand_over_work.sql 9e2829a21eca6c7c15957c3f3002d1125cfbafae`
- [x] A line of a draft quotation is corrected or taken off. `check: blob supabase/migrations/20261228160000_correct_a_draft_quotation_line.sql fc6723858cd890d511f279c50296aa821bf04a92`
- [x] Test 244 proves the money accounts. `check: blob supabase/tests/244_money_accounts_test.sql 8f7e6906386c324360be876e2422b61fd109ab4d`
- [x] Test 245 proves the age of debt. `check: blob supabase/tests/245_customer_debt_age_test.sql 1b395968f038250076c18df6e2f6b345d8ae8a6d`
- [x] Test 246 proves the office expenses. `check: blob supabase/tests/246_office_expenses_test.sql ca58f833e8e316c4aecc1b1beebb398a06e7c49d`
- [x] Test 247 proves the statement marks. `check: blob supabase/tests/247_statement_marks_test.sql b02190b5302fc4f91f0ba7b98de6e7f011fd92d8`
- [x] Test 248 proves the commission payouts. `check: blob supabase/tests/248_commission_payouts_test.sql 55ec420fa459dfb36132328100c488adbc9eb8e5`
- [x] Test 249 proves the hand-over. `check: blob supabase/tests/249_hand_over_work_test.sql 9097abc78971114a7e788c221fe0d9847e05b015`
- [x] Test 250 proves the correction of a line. `check: blob supabase/tests/250_correct_a_draft_quotation_line_test.sql 788b18e2615db3301573b68e8407adc97fb3a71c`
- [x] Browser tests prove the commission payouts. `check: blob apps/web/e2e/commission.spec.ts ff2dbde888554e3117e8ca5ef0e85c9942790967`
- [x] Browser tests prove the office expenses. `check: blob apps/web/e2e/expenses.spec.ts 45b28fa647a6ddc48897968a917c08b7d174f1cf`
- [x] Browser tests prove the hand-over. `check: blob apps/web/e2e/handover.spec.ts 424ca23c5ff4403b0b7f2dffbc9cdec0146b447c`
- [x] Browser tests prove the accounts and the marks. `check: blob apps/web/e2e/money-accounts.spec.ts a4f9a3726061a04ccdfb4a63237c5b34a6280241`
- [x] Browser tests prove the line correction. `check: blob apps/web/e2e/quotation-correction.spec.ts b76c220056146d6956817e987503727853f8cc4e`
- [x] The export holds every line of the account. `check: blob apps/web/src/app/[locale]/app/cash/accounts/[id]/export/route.ts 4ef852b065d837e14b470fd6ee635371c895e5a2`
- [x] The account page shows each line and the balance after it. `check: blob apps/web/src/app/[locale]/app/cash/accounts/[id]/page.tsx 79060dd9e00abb4b4c04a496d141c78a78277e7a`
- [x] The accounts page shows each balance. `check: blob apps/web/src/app/[locale]/app/cash/accounts/page.tsx 0b59da80610ff22a568dd6bf38c0f99edd8adfff`
- [x] The expenses can be exported. `check: blob apps/web/src/app/[locale]/app/cash/expenses/export/route.ts 2c851dddec9b4216cdb7247fe9072739cf0fae63`
- [x] An expense is typed on its own page. `check: blob apps/web/src/app/[locale]/app/cash/expenses/new/page.tsx 82461377c0a298fbe9d6870eb2f68d42c18ccb9b`
- [x] The expenses page shows a month and its totals. `check: blob apps/web/src/app/[locale]/app/cash/expenses/page.tsx b893bc4d4f25f72a4d94c5a0a8e3a1890ea05490`
- [x] The commission page shows earned beside paid. `check: blob apps/web/src/app/[locale]/app/team-sales/commission/page.tsx 206a7405c69fda7a5cdbcee3e57ccd1053cb5431`
- [x] The money actions run as the signed-in person. `check: blob apps/web/src/app/actions/money-accounts.ts 910361e4e4dd286e70c40f51fdb3ad92a6df69c0`
- [x] The table shows the whole debt first and who collects it. `check: blob apps/web/src/components/crm/debt-age.tsx 7ab64842131187c84c7063e9b384f203d4dc2147`
- [x] The forms send each expense under its own key. `check: blob apps/web/src/components/crm/expense-forms.tsx 1eaf3880f5c40ec6f2d8fd8ca92d6807b3e3f0d3`
- [x] The forms offer only open accounts and fitting rates. `check: blob apps/web/src/components/crm/money-account-forms.tsx f5f4c73f06fd73b707584a7bb7b50dd499a347be`
- [x] The money reads have one home. `check: blob apps/web/src/lib/money-accounts.ts 12146e354a95b307b8f7d2e6ffd8583b2a4372e4`
- [x] The smoke test expects the new table, the new list and the thirteen new catalog values. `check: blob scripts/verify_database.sql a9df64633b5219eed9b224a06e790aa21fe147bd`
- [x] Test 10 counts one more table. `check: blob supabase/tests/10_grant_model_test.sql de6ea497272523b511f5155519b4fd4a36f74804`
- [x] Test 53 pins the public functions. `check: blob supabase/tests/53_api_surface_test.sql 65b85abf39ef0297ae65dc54bbcf27f660715ffe`
- [x] Test 83 names the paid employee as a subject. `check: blob supabase/tests/83_actor_attribution_test.sql 329d210aaaa2c8204bb60d1c641f6a3eaae9a1e7`
- [x] Test 102 counts the table and the event producer. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 023968ee49d6b25b19fa498fe9821fecaf953c2e`
- [x] Test 126 counts fifteen payment triggers. `check: blob supabase/tests/126_payment_write_capability_parity_test.sql 686ac9d4a83f41cc66b984e1a39df094a21688db`
- [x] Test 187 names the new table and one emitted event. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 04cdf03a08ad30c60b949d3113b1dd1ace27e961`
- [x] Test 257 pins the two longer payment signatures. `check: blob supabase/tests/257_money_and_documents_are_written_once_test.sql be8adba9c5365aff22c63cf63fbf9ec0007eff27`
- [x] Canon 25 describes the expense categories. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 88dd49c76fda2f220ec8a15de07a44d0be449f8f`
- [x] Canon 27 describes the new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md 29f0d80674c59830648ddde9389565d14698a5fc`
- [x] Canon 28 describes who may do each new act. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md df8900406e8bf5161dfd1fffcd95068a479bdc33`
- [x] Canon 31 describes the new table and columns. `check: blob _ORVION_CANONICAL/31_schema_draft.md a9c4076903257c166fa3f995052044d6d38afde0`
- [x] The local test company has the data of this step. `check: blob apps/web/scripts/local-fixture.mjs f3789712035b66a6cc0c565155c66662a22e1c1f`
- [x] The generated types match the database. `check: blob apps/web/src/lib/database.types.ts 1138c5009aebca462c89b36138c868e69b458a6b`
- [x] A long read is repeated until two reads agree. `check: blob apps/web/src/lib/rows.ts 54402d45a64834824fa2b5d016c1232cfd294c8b`
- [x] Unit tests prove the repeated read. `check: blob apps/web/src/lib/rows.test.ts 5092eab9e31aae7aa1eb5b4a91266d6d945fcab9`
- [x] A form keeps the chosen values after an answer. `check: blob apps/web/src/hooks/use-action-state.ts 05317c4c3e0c928153f4dd3fdbd0b03544cbf423`
- [x] The record reads include accounts and debt. `check: blob apps/web/src/lib/crm.ts fb2da56a0c3b58b54cc4bada1e8e750363538449`
- [x] The new forms are parsed strictly. `check: blob apps/web/src/lib/crm-forms.ts e978e4d5732f5278ba1047aed17bf228ce7f2439`
- [x] Unit tests prove the new form parsers. `check: blob apps/web/src/lib/crm-forms.test.ts c369003a7e3114c928d80091ab037a33cfc9031d`
- [x] The page parameters are parsed strictly. `check: blob apps/web/src/lib/crm-params.ts 6b4d3b69ac6a79925ba4c8e274d81cd0b448a32f`
- [x] Unit tests prove the page parameters. `check: blob apps/web/src/lib/crm-params.test.ts 42b5dafa891da596ee66ee241700479f3d484963`
- [x] Earned and paid commission are compared. `check: blob apps/web/src/lib/sales.ts e6a320aadd06ff77eeba4fa04e7a62fd5b816a6f`
- [x] Unit tests prove the comparison. `check: blob apps/web/src/lib/sales.test.ts 8ba3ac59e9c6591d33761296c806713dfd880f5a`
- [x] The English help explains the new screens. `check: blob apps/web/src/help/en.ts 7d7adb225338555651e77df07f83fcdf41338d3f`
- [x] The Arabic help explains the new screens. `check: blob apps/web/src/help/ar.ts e826f3b2a3db1d3a9d6a7fa623ef1fe2860b3f9d`
- [x] The hand-over runs as the signed-in manager. `check: blob apps/web/src/app/actions/admin.ts 5871eaf4df46b8a2eef6fca99678807338dcd5a0`
- [x] The line correction runs as the signed-in person. `check: blob apps/web/src/app/actions/crm.ts 7fefcd0a6bea532fc58f9679cdf2222ef7b07e35`
- [x] Payments and refunds carry their account. `check: blob apps/web/src/app/actions/finance.ts 8d166a028ecee3a3f206cf438ad68ea7b2ae5a2f`
- [x] The hand-over form asks for a colleague and a reason. `check: blob apps/web/src/components/crm/admin-forms.tsx fe8d3e1e98d1a4e8016a7870b8b44b7c4514b872`
- [x] The payment and refund forms offer the account. `check: blob apps/web/src/components/crm/finance-forms.tsx 3268b9335bcbdd0f0a5806ae2451b1f27dcfc835`
- [x] A task form can open on a given type. `check: blob apps/web/src/components/crm/task-list.tsx a7776113da4db483880090b5c85abf2b4ecd47f5`
- [x] The record forms correct a line. `check: blob apps/web/src/components/crm/write-forms.tsx 8834203db6945d74fe2a158fb9c82bbda6524867`
- [x] The employee page shows open work and hands it over. `check: blob apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx ae3881d3d488f5a8df281a8fa21185006f2c70e6`
- [x] The daily cash export has the expenses. `check: blob apps/web/src/app/[locale]/app/cash/export/route.ts dc813e4cceac56c50bb01017a7603979ad9e4913`
- [x] The daily cash page has the expenses. `check: blob apps/web/src/app/[locale]/app/cash/page.tsx fb96f8733529061af9fe7e9d7a7d39b220f8e5fc`
- [x] The customer page opens the collection task. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx ad526b283d27ad920fa420f28fe4a7aa2337988a`
- [x] The invoice page offers the account. `check: blob apps/web/src/app/[locale]/app/invoices/[id]/page.tsx a914e97b89f82743911397ccbee2b6d401fb9e4b`
- [x] An employee sees the own payouts. `check: blob apps/web/src/app/[locale]/app/my-sales/page.tsx 8bd6fee520f0c8e7f0fbf7795d45918777e0d70d`
- [x] The quotation page corrects a draft line. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx c5a0ad41ce6e7470710125592f5a29688853b483`
- [x] The refund page offers the account. `check: blob apps/web/src/app/[locale]/app/refunds/[id]/page.tsx df78fd78af3938415b9de8177ae10e951c9fb004`
- [x] The statements page has the age of debt. `check: blob apps/web/src/app/[locale]/app/statements/page.tsx e57cdb9d76fb82a7cfcee6cb24d254be8e18ac34`
- [x] The supplier payment page offers the account. `check: blob apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx caf80423792872b04295cfa8691f157043ea1a46`
- [x] The team sales page links to the commission page. `check: blob apps/web/src/app/[locale]/app/team-sales/page.tsx eab37653082b161634aac2dff5cd5744f22d3489`
- [x] Every new screen text exists in English. `check: blob apps/web/messages/en.json 86fad5be6b523e03bcfc8089ddd6589f5b4d4ce3`
- [x] Every new screen text exists in Arabic. `check: blob apps/web/messages/ar.json 84bc5927a0e3e04f0d4018960f12e7f983a3a5d7`
- [x] Browser tests prove the age of debt and its collector. `check: blob apps/web/e2e/finance.spec.ts 122c623557b656cbad034c3d1417617faa33ad19`
- [x] The notification test allows a newer row. `check: blob apps/web/e2e/notifications.spec.ts 9699046efffa7165b40f2835dbab6234d8dcef7d`
- [x] The helper proves that a cell is in sight. `check: blob apps/web/e2e/support.ts 87c63b190f2abedce1023ac14212bd1f64cd33b0`
- [x] The API contract names the new functions. `check: blob reports/master/MASTER_API_CONTRACT.md e23a850354ba76a2d4be927ff9660efac40f22c6`
- [x] The gap register records what this change closes. `check: blob reports/master/MASTER_GAP_REGISTER.md 1dbc116e2d7e4ae690297207bb4571458aabdfad`
- [x] The surface disposition names the changed surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md e16a80e030f50a50d6ba5fbc305aafd94591df1e`
- [x] The execution plan records this change. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 9505f636af49cda59b602edabc78d81208af7889`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The root package manifest is unchanged. `check: same package.json @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The root lockfile is unchanged. `check: same package-lock.json @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @4da599db012e5485571dcfc973d259eeb1214545`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **250 files / 6,561 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2027-01-02 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 4da599db012e5485571dcfc973d259eeb1214545 and every source anchor matched there; Draft allocated as bebe23b and approved as c4f73db with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261228100000_money_accounts.sql` edited exactly as the step states; blob febc5fe945a6fcc899383c05963d7938b23a0de6 (868 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261228110000_customer_debt_age.sql` edited exactly as the step states; blob d75536eef67a8c53b65c426e65f32413bf7103a8 (53 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261228120000_office_expenses.sql` edited exactly as the step states; blob 05b7b9cf8d4f52492f35c41dc170d3ff3ec229a8 (458 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/migrations/20261228130000_statement_marks.sql` edited exactly as the step states; blob ed8127c5c192dfc1f230d4e5f589250f9ebaf8ad (502 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/migrations/20261228140000_commission_payouts.sql` edited exactly as the step states; blob f3b88a780d7a8e5bb3d65ad5b0703cd34d754639 (113 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/migrations/20261228150000_hand_over_work.sql` edited exactly as the step states; blob 9e2829a21eca6c7c15957c3f3002d1125cfbafae (157 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/migrations/20261228160000_correct_a_draft_quotation_line.sql` edited exactly as the step states; blob fc6723858cd890d511f279c50296aa821bf04a92 (115 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/244_money_accounts_test.sql` edited exactly as the step states; blob 8f7e6906386c324360be876e2422b61fd109ab4d (365 insertions, 0 deletions (created)).
- Step 10 Applied: `supabase/tests/245_customer_debt_age_test.sql` edited exactly as the step states; blob 1b395968f038250076c18df6e2f6b345d8ae8a6d (132 insertions, 0 deletions (created)).
- Step 11 Applied: `supabase/tests/246_office_expenses_test.sql` edited exactly as the step states; blob ca58f833e8e316c4aecc1b1beebb398a06e7c49d (197 insertions, 0 deletions (created)).
- Step 12 Applied: `supabase/tests/247_statement_marks_test.sql` edited exactly as the step states; blob b02190b5302fc4f91f0ba7b98de6e7f011fd92d8 (328 insertions, 0 deletions (created)).
- Step 13 Applied: `supabase/tests/248_commission_payouts_test.sql` edited exactly as the step states; blob 55ec420fa459dfb36132328100c488adbc9eb8e5 (149 insertions, 0 deletions (created)).
- Step 14 Applied: `supabase/tests/249_hand_over_work_test.sql` edited exactly as the step states; blob 9097abc78971114a7e788c221fe0d9847e05b015 (181 insertions, 0 deletions (created)).
- Step 15 Applied: `supabase/tests/250_correct_a_draft_quotation_line_test.sql` edited exactly as the step states; blob 788b18e2615db3301573b68e8407adc97fb3a71c (157 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/e2e/commission.spec.ts` edited exactly as the step states; blob ff2dbde888554e3117e8ca5ef0e85c9942790967 (108 insertions, 0 deletions (created)).
- Step 17 Applied: `apps/web/e2e/expenses.spec.ts` edited exactly as the step states; blob 45b28fa647a6ddc48897968a917c08b7d174f1cf (166 insertions, 0 deletions (created)).
- Step 18 Applied: `apps/web/e2e/handover.spec.ts` edited exactly as the step states; blob 424ca23c5ff4403b0b7f2dffbc9cdec0146b447c (76 insertions, 0 deletions (created)).
- Step 19 Applied: `apps/web/e2e/money-accounts.spec.ts` edited exactly as the step states; blob a4f9a3726061a04ccdfb4a63237c5b34a6280241 (346 insertions, 0 deletions (created)).
- Step 20 Applied: `apps/web/e2e/quotation-correction.spec.ts` edited exactly as the step states; blob b76c220056146d6956817e987503727853f8cc4e (151 insertions, 0 deletions (created)).
- Step 21 Applied: `apps/web/src/app/[locale]/app/cash/accounts/[id]/export/route.ts` edited exactly as the step states; blob 4ef852b065d837e14b470fd6ee635371c895e5a2 (33 insertions, 0 deletions (created)).
- Step 22 Applied: `apps/web/src/app/[locale]/app/cash/accounts/[id]/page.tsx` edited exactly as the step states; blob 79060dd9e00abb4b4c04a496d141c78a78277e7a (238 insertions, 0 deletions (created)).
- Step 23 Applied: `apps/web/src/app/[locale]/app/cash/accounts/page.tsx` edited exactly as the step states; blob 0b59da80610ff22a568dd6bf38c0f99edd8adfff (129 insertions, 0 deletions (created)).
- Step 24 Applied: `apps/web/src/app/[locale]/app/cash/expenses/export/route.ts` edited exactly as the step states; blob 2c851dddec9b4216cdb7247fe9072739cf0fae63 (34 insertions, 0 deletions (created)).
- Step 25 Applied: `apps/web/src/app/[locale]/app/cash/expenses/new/page.tsx` edited exactly as the step states; blob 82461377c0a298fbe9d6870eb2f68d42c18ccb9b (61 insertions, 0 deletions (created)).
- Step 26 Applied: `apps/web/src/app/[locale]/app/cash/expenses/page.tsx` edited exactly as the step states; blob b893bc4d4f25f72a4d94c5a0a8e3a1890ea05490 (194 insertions, 0 deletions (created)).
- Step 27 Applied: `apps/web/src/app/[locale]/app/team-sales/commission/page.tsx` edited exactly as the step states; blob 206a7405c69fda7a5cdbcee3e57ccd1053cb5431 (162 insertions, 0 deletions (created)).
- Step 28 Applied: `apps/web/src/app/actions/money-accounts.ts` edited exactly as the step states; blob 910361e4e4dd286e70c40f51fdb3ad92a6df69c0 (196 insertions, 0 deletions (created)).
- Step 29 Applied: `apps/web/src/components/crm/debt-age.tsx` edited exactly as the step states; blob 7ab64842131187c84c7063e9b384f203d4dc2147 (94 insertions, 0 deletions (created)).
- Step 30 Applied: `apps/web/src/components/crm/expense-forms.tsx` edited exactly as the step states; blob 1eaf3880f5c40ec6f2d8fd8ca92d6807b3e3f0d3 (162 insertions, 0 deletions (created)).
- Step 31 Applied: `apps/web/src/components/crm/money-account-forms.tsx` edited exactly as the step states; blob f5f4c73f06fd73b707584a7bb7b50dd499a347be (385 insertions, 0 deletions (created)).
- Step 32 Applied: `apps/web/src/lib/money-accounts.ts` edited exactly as the step states; blob 12146e354a95b307b8f7d2e6ffd8583b2a4372e4 (156 insertions, 0 deletions (created)).
- Step 33 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob a9df64633b5219eed9b224a06e790aa21fe147bd (10 insertions, 5 deletions).
- Step 34 Applied: `supabase/tests/10_grant_model_test.sql` edited exactly as the step states; blob de6ea497272523b511f5155519b4fd4a36f74804 (11 insertions, 4 deletions).
- Step 35 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob 65b85abf39ef0297ae65dc54bbcf27f660715ffe (10 insertions, 2 deletions).
- Step 36 Applied: `supabase/tests/83_actor_attribution_test.sql` edited exactly as the step states; blob 329d210aaaa2c8204bb60d1c641f6a3eaae9a1e7 (3 insertions, 1 deletions).
- Step 37 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 023968ee49d6b25b19fa498fe9821fecaf953c2e (5 insertions, 5 deletions).
- Step 38 Applied: `supabase/tests/126_payment_write_capability_parity_test.sql` edited exactly as the step states; blob 686ac9d4a83f41cc66b984e1a39df094a21688db (1 insertions, 1 deletions).
- Step 39 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 04cdf03a08ad30c60b949d3113b1dd1ace27e961 (6 insertions, 6 deletions).
- Step 40 Applied: `supabase/tests/257_money_and_documents_are_written_once_test.sql` edited exactly as the step states; blob be8adba9c5365aff22c63cf63fbf9ec0007eff27 (2 insertions, 2 deletions).
- Step 41 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob 88dd49c76fda2f220ec8a15de07a44d0be449f8f (8 insertions, 1 deletions).
- Step 42 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob 29f0d80674c59830648ddde9389565d14698a5fc (38 insertions, 0 deletions).
- Step 43 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob df8900406e8bf5161dfd1fffcd95068a479bdc33 (26 insertions, 0 deletions).
- Step 44 Applied: `_ORVION_CANONICAL/31_schema_draft.md` edited exactly as the step states; blob a9c4076903257c166fa3f995052044d6d38afde0 (54 insertions, 3 deletions).
- Step 45 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob f3789712035b66a6cc0c565155c66662a22e1c1f (15 insertions, 5 deletions).
- Step 46 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 1138c5009aebca462c89b36138c868e69b458a6b (139 insertions, 13 deletions).
- Step 47 Applied: `apps/web/src/lib/rows.ts` edited exactly as the step states; blob 54402d45a64834824fa2b5d016c1232cfd294c8b (32 insertions, 2 deletions).
- Step 48 Applied: `apps/web/src/lib/rows.test.ts` edited exactly as the step states; blob 5092eab9e31aae7aa1eb5b4a91266d6d945fcab9 (59 insertions, 5 deletions).
- Step 49 Applied: `apps/web/src/hooks/use-action-state.ts` edited exactly as the step states; blob 05317c4c3e0c928153f4dd3fdbd0b03544cbf423 (7 insertions, 1 deletions).
- Step 50 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob fb2da56a0c3b58b54cc4bada1e8e750363538449 (86 insertions, 9 deletions).
- Step 51 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob e978e4d5732f5278ba1047aed17bf228ce7f2439 (243 insertions, 10 deletions).
- Step 52 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob c369003a7e3114c928d80091ab037a33cfc9031d (198 insertions, 7 deletions).
- Step 53 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob 6b4d3b69ac6a79925ba4c8e274d81cd0b448a32f (24 insertions, 0 deletions).
- Step 54 Applied: `apps/web/src/lib/crm-params.test.ts` edited exactly as the step states; blob 42b5dafa891da596ee66ee241700479f3d484963 (25 insertions, 0 deletions).
- Step 55 Applied: `apps/web/src/lib/sales.ts` edited exactly as the step states; blob e6a320aadd06ff77eeba4fa04e7a62fd5b816a6f (60 insertions, 12 deletions).
- Step 56 Applied: `apps/web/src/lib/sales.test.ts` edited exactly as the step states; blob 8ba3ac59e9c6591d33761296c806713dfd880f5a (36 insertions, 1 deletions).
- Step 57 Applied: `apps/web/src/help/en.ts` edited exactly as the step states; blob 7d7adb225338555651e77df07f83fcdf41338d3f (9 insertions, 5 deletions).
- Step 58 Applied: `apps/web/src/help/ar.ts` edited exactly as the step states; blob e826f3b2a3db1d3a9d6a7fa623ef1fe2860b3f9d (9 insertions, 5 deletions).
- Step 59 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob 5871eaf4df46b8a2eef6fca99678807338dcd5a0 (14 insertions, 0 deletions).
- Step 60 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob 7fefcd0a6bea532fc58f9679cdf2222ef7b07e35 (22 insertions, 0 deletions).
- Step 61 Applied: `apps/web/src/app/actions/finance.ts` edited exactly as the step states; blob 8d166a028ecee3a3f206cf438ad68ea7b2ae5a2f (21 insertions, 5 deletions).
- Step 62 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob fe8d3e1e98d1a4e8016a7870b8b44b7c4514b872 (35 insertions, 0 deletions).
- Step 63 Applied: `apps/web/src/components/crm/finance-forms.tsx` edited exactly as the step states; blob 3268b9335bcbdd0f0a5806ae2451b1f27dcfc835 (35 insertions, 9 deletions).
- Step 64 Applied: `apps/web/src/components/crm/task-list.tsx` edited exactly as the step states; blob a7776113da4db483880090b5c85abf2b4ecd47f5 (4 insertions, 3 deletions).
- Step 65 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 8834203db6945d74fe2a158fb9c82bbda6524867 (56 insertions, 2 deletions).
- Step 66 Applied: `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` edited exactly as the step states; blob ae3881d3d488f5a8df281a8fa21185006f2c70e6 (31 insertions, 4 deletions).
- Step 67 Applied: `apps/web/src/app/[locale]/app/cash/export/route.ts` edited exactly as the step states; blob dc813e4cceac56c50bb01017a7603979ad9e4913 (2 insertions, 1 deletions).
- Step 68 Applied: `apps/web/src/app/[locale]/app/cash/page.tsx` edited exactly as the step states; blob fb96f8733529061af9fe7e9d7a7d39b220f8e5fc (23 insertions, 4 deletions).
- Step 69 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob ad526b283d27ad920fa420f28fe4a7aa2337988a (12 insertions, 5 deletions).
- Step 70 Applied: `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` edited exactly as the step states; blob a914e97b89f82743911397ccbee2b6d401fb9e4b (2 insertions, 1 deletions).
- Step 71 Applied: `apps/web/src/app/[locale]/app/my-sales/page.tsx` edited exactly as the step states; blob 8bd6fee520f0c8e7f0fbf7795d45918777e0d70d (21 insertions, 1 deletions).
- Step 72 Applied: `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` edited exactly as the step states; blob c5a0ad41ce6e7470710125592f5a29688853b483 (25 insertions, 6 deletions).
- Step 73 Applied: `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` edited exactly as the step states; blob df78fd78af3938415b9de8177ae10e951c9fb004 (16 insertions, 3 deletions).
- Step 74 Applied: `apps/web/src/app/[locale]/app/statements/page.tsx` edited exactly as the step states; blob e57cdb9d76fb82a7cfcee6cb24d254be8e18ac34 (23 insertions, 7 deletions).
- Step 75 Applied: `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` edited exactly as the step states; blob caf80423792872b04295cfa8691f157043ea1a46 (3 insertions, 2 deletions).
- Step 76 Applied: `apps/web/src/app/[locale]/app/team-sales/page.tsx` edited exactly as the step states; blob eab37653082b161634aac2dff5cd5744f22d3489 (5 insertions, 0 deletions).
- Step 77 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 86fad5be6b523e03bcfc8089ddd6589f5b4d4ce3 (184 insertions, 2 deletions).
- Step 78 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 84bc5927a0e3e04f0d4018960f12e7f983a3a5d7 (184 insertions, 2 deletions).
- Step 79 Applied: `apps/web/e2e/finance.spec.ts` edited exactly as the step states; blob 122c623557b656cbad034c3d1417617faa33ad19 (49 insertions, 2 deletions).
- Step 80 Applied: `apps/web/e2e/notifications.spec.ts` edited exactly as the step states; blob 9699046efffa7165b40f2835dbab6234d8dcef7d (11 insertions, 3 deletions).
- Step 81 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 87c63b190f2abedce1023ac14212bd1f64cd33b0 (12 insertions, 1 deletions).
- Step 82 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob e23a850354ba76a2d4be927ff9660efac40f22c6 (16 insertions, 6 deletions).
- Step 83 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 1dbc116e2d7e4ae690297207bb4571458aabdfad (6 insertions, 1 deletions).
- Step 84 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob e16a80e030f50a50d6ba5fbc305aafd94591df1e (9 insertions, 6 deletions).
- Step 85 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 9505f636af49cda59b602edabc78d81208af7889 (3 insertions, 1 deletions).
- Step 86 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 85, pre-deploy Live state, blob 63f2d9d7a4e9e118e43aacfbca075896e0672f94); Draft Step 88 then replaced that Live state with the verified 330 state, committed blob 06f177dd03e23fa51849793433f098c8ec5ddff0 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 86 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 250 files / 6561 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 100 tables and 83/715 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec383/runtime/original-readiness.log, SHA-256 960f24c4d7338f6b4b3c4b18ab7ba7b16d45c46b11b49c91b761c90ac90c78cc); local ledger 330 / 20261228160000 / 46ac687360766b0e40b4d513e5d5d06c, migration blobs and the generated API contract PASS (original-step86-local-full.log, SHA-256 8988c95608e1b0ca7f55bf43f682af5fa96be69de30972274aba9cb68689c141; consistency reported only RECOVER-1); local parity 330 recorded (original-local-parity-330.log, local-target-facts-330.json); Primary read-only preflight 323 / 20261227200000 / c63c40edce1cc30f1b2e1aa7127252b5, the seven targets absent, MATCH (primary-preflight-step86.log, SHA-256 33f4d12fbd0c7d1e88da26d716e91bb0852923975de955ddbadf4ba4e094d37d).
- Draft Step 87 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-383-DELEGATED.md, SHA-256 7b1a2e05e6ef282872a6209e436b73b696cbaa67c9cda8fa385c5cba6fb8e88b; not repeated), the seven migrations 20261228100000, 20261228110000, 20261228120000, 20261228130000, 20261228140000, 20261228150000, 20261228160000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (7/7 MATCH, gate2-transcription-md5.log, SHA-256 fab39fea1c4c9ba763d214fa179ae5c6cf7bd9a5aa162863eccdef81e380f73d); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 f44bbe227889f1ba19a2b82bf2a61766ebc0010dfb873166210c1fc97559b089), guards passed; post-deploy ledger 330 / 20261228160000 / 46ac687360766b0e40b4d513e5d5d06c, the target facts equal local-target-facts-330.json in every field but read time, rows and the named hosted default right, and all ten ACL parity surfaces plus combined 724dcdac2e95b27e7d7b0a2bcf5dc4d5 (4325) and functions 75ae1102006617856b0f01cab546cdde (590) equal the local 330 state (original-primary-postdeploy-read.log, SHA-256 a692f1c221c5650a6e1590e1710ccf80da4407b12ccb0b592755e715018b4c42). Founder Secondary untouched.
- Draft Step 88 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 330-entry ledger read from Primary at 2027-01-02T10:15:11.471482Z at the Approve commit (fingerprint 46ac687360766b0e40b4d513e5d5d06c), function surface 75ae1102006617856b0f01cab546cdde (590) and structural surface 724dcdac2e95b27e7d7b0a2bcf5dc4d5 (4325) with all ten section hashes, blob 1ba5e546ddb1c96928fad3f3c10a83a0d99466ba (17 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 250 / 6561; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step88.log, SHA-256 1c303ede3a504e7e60e5083de625d562cf97b89f881372d2735e64df2496d2bb); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2027-01-02 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-383 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2027-01-02-staged-release.md (SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5). Exact Draft SHA-256 DCAF7A53F2B3E7DBABAEAF9ABDD8C4E17838DA2A07CD3E0A42B6AD5892AAEFB8, Git blob 886c543f48b242d51d13a96ddcaa1fc49db79269, baseline 4da599db012e5485571dcfc973d259eeb1214545. Not typed by the owner. Primary apply needs its own Gate 2 record. Workbench record GATE1-SPEC-383-DELEGATED.md, SHA-256 D3DD93A71355E1CCE721C723785BE2567992110C96F05F7BAFD649B77574DE32. Immediately before allocation the hash, the Draft blob 886c543f48b242d51d13a96ddcaa1fc49db79269, all 54 source anchors, the baseline HEAD 4da599db012e5485571dcfc973d259eeb1214545 against refreshed origin/main 4da599db012e5485571dcfc973d259eeb1214545 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as bebe23b. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft DCAF7A53F2B3E7DBABAEAF9ABDD8C4E17838DA2A07CD3E0A42B6AD5892AAEFB8, allocated blob 886c543f48b242d51d13a96ddcaa1fc49db79269, the 85 literal outputs (seven migrations: money accounts on payments and refunds, the age of a debt, expenses, statement marks, commission payouts, the hand-over of work, the correction of a draft quotation line; seven new pgTAP tests and the updated ones; the database smoke count; the web app pages, actions, messages, unit tests and browser tests; the regenerated database types and generated API contract; the canon texts and master registers; and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 9 unchanged files and the declared scope verified; the seven migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guard suites (four guard self-tests and the readiness self-test), the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db220 (database id 7726154678225154080) from a clean clone at 9e023fe2ceb345cebaffb716fe32e8613fa87fd2, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 330 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt 97754ee45b552dcddc1c6d9778492e46527a19a8c15ff911f38be60378000e8b, finishHead 9e023fe2ceb345cebaffb716fe32e8613fa87fd2, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 97754ee45b552dcddc1c6d9778492e46527a19a8c15ff911f38be60378000e8b and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the native Review is a self-review; the independent check is the one recorded under Pass 2.

## Notes

Baseline: 4da599db012e5485571dcfc973d259eeb1214545 (SPEC-382 Complete and released; CRM main at 4da599d).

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

The decisions are Workbench `data/records/batch6/fe4/spec383/DECISION-SPEC-383.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec383/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `scripts/verify_database.sql` | `e09117f67a27f5c0c36f718b77db11001a735b0c` |
| `supabase/tests/10_grant_model_test.sql` | `b677b94dc829b2c77b70957e957ea0a32714420a` |
| `supabase/tests/53_api_surface_test.sql` | `eca69552bfbc49c215fb66eeda5af1e00f585918` |
| `supabase/tests/83_actor_attribution_test.sql` | `b5c93a24be9bac49778e0df0ddc650a8070fa26c` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `c8bc71194ffc47e0c9e0c357b3690e12068f3e3b` |
| `supabase/tests/126_payment_write_capability_parity_test.sql` | `176a6f9f0d2f1cfc1e59f27ab29564b040e9af69` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e` |
| `supabase/tests/257_money_and_documents_are_written_once_test.sql` | `8f2de230567e3f36166caee50d1ede8accf79f6a` |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `7174b808398a5bee8e654b74ebf0c399a15dd46f` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `c8b7b711d1373d0320d3dd46d9d84044b7a37ee2` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `f51d6836d37b1114ca1b03e9361faa9f78075788` |
| `_ORVION_CANONICAL/31_schema_draft.md` | `791f98ae890dde2bfa89c6ebbba188073b33f919` |
| `apps/web/scripts/local-fixture.mjs` | `fe75403f8a9d4e0a2470684de74dbe25715f54e3` |
| `apps/web/src/lib/database.types.ts` | `04c38c098b747bc04a2562aa5b71a424f19c4a3d` |
| `apps/web/src/lib/rows.ts` | `c784db1e21f76ec8d270deb41903033a1703c48a` |
| `apps/web/src/lib/rows.test.ts` | `fa5bcc4a5260824d55bf52cb3334111d7e97bfbc` |
| `apps/web/src/hooks/use-action-state.ts` | `4866d7db5a717cfbc2c9957c5394a33416fead8c` |
| `apps/web/src/lib/crm.ts` | `e3df8022559a44ce32f3589df060ee5fa230f5ac` |
| `apps/web/src/lib/crm-forms.ts` | `2a89def9b24a7886dd79a31748dcefaa477d088f` |
| `apps/web/src/lib/crm-forms.test.ts` | `4f9b026f96020cf2c5875585d32715f249aabc1d` |
| `apps/web/src/lib/crm-params.ts` | `4494ecf504c5e390613bfacc7c9c7da67d0166a0` |
| `apps/web/src/lib/crm-params.test.ts` | `56fd1edce277de61192b340fadf4681589114c6f` |
| `apps/web/src/lib/sales.ts` | `8613b1a34c88bbaacb394e322f0a1fc574bcf853` |
| `apps/web/src/lib/sales.test.ts` | `b35b02760ec0c03db3cf97d2f9489d51094a6d5b` |
| `apps/web/src/help/en.ts` | `87a930051d2be024dac8d1eb6bd1cdf181374788` |
| `apps/web/src/help/ar.ts` | `8f6e94fb81f9dcd55d5312736f4e3237cc6ae01e` |
| `apps/web/src/app/actions/admin.ts` | `39f43bb0a45ff5616354409443f59681aa02ad64` |
| `apps/web/src/app/actions/crm.ts` | `e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402` |
| `apps/web/src/app/actions/finance.ts` | `81cd2265c8c0b2e3ba8a7c23bd62d8f148758957` |
| `apps/web/src/components/crm/admin-forms.tsx` | `e2f3bea02590afa02cf93b658ded2f95ef490796` |
| `apps/web/src/components/crm/finance-forms.tsx` | `843ee7d3b131708f9390db162e920456e9ede610` |
| `apps/web/src/components/crm/task-list.tsx` | `5cfdfe7920651ad29542ac5cbd558664bf0c0b5c` |
| `apps/web/src/components/crm/write-forms.tsx` | `5ab45623c7debb5733b4e133a3692e01f33821fa` |
| `apps/web/src/app/[locale]/app/admin/users/[id]/page.tsx` | `7ca9b5f2bbac7698bbaa80189362ce79f03abf83` |
| `apps/web/src/app/[locale]/app/cash/export/route.ts` | `9f8d1e574e29cda8afd53d4a504255a93b9194b5` |
| `apps/web/src/app/[locale]/app/cash/page.tsx` | `56ac6c88a01cc0d5c00a949df0de6716fb6c50fa` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `d19e11d0c336566b14aa940ad70363357c7a25cf` |
| `apps/web/src/app/[locale]/app/invoices/[id]/page.tsx` | `66e810d6d35326f9d4600104a3c2c042b6b2d4d6` |
| `apps/web/src/app/[locale]/app/my-sales/page.tsx` | `8f61e6caf0dc4bbf51f8d5551155fea20aa4c742` |
| `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` | `36ad4470e1144e440245b0eeeb96347595db11d3` |
| `apps/web/src/app/[locale]/app/refunds/[id]/page.tsx` | `fe25a9a63638a494b7ed50520dbeb858db83ae38` |
| `apps/web/src/app/[locale]/app/statements/page.tsx` | `8b57a60d6f914fb22066d7b14066ee3608c60673` |
| `apps/web/src/app/[locale]/app/supplier-payments/new/page.tsx` | `94f78f596568af5825a7b8f7188653e0da367140` |
| `apps/web/src/app/[locale]/app/team-sales/page.tsx` | `3faf7b02c4f024ea444936166473cee39dd258ae` |
| `apps/web/messages/en.json` | `64a97df954bcf3fd853e8e1554834f8ef420eb42` |
| `apps/web/messages/ar.json` | `1889152e8567c1170a3d5d5d686ea74b23a5b48f` |
| `apps/web/e2e/finance.spec.ts` | `0986ff34bc8c44b1ee8a5f6989c7895c39d32e4b` |
| `apps/web/e2e/notifications.spec.ts` | `6e9e443d67bbb4138aba84b16b78094ec1671011` |
| `apps/web/e2e/support.ts` | `d904d90cb76bcf205c2e11c1717dc4b66091692c` |
| `reports/master/MASTER_API_CONTRACT.md` | `58a4680f2c6a7cfbade66a960821029c3c39e85a` |
| `reports/master/MASTER_GAP_REGISTER.md` | `5053d0228e2721320d82531a8f41894f1063afb2` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `53967ef6a066e238eda093bf6eadab661ffa2452` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `9e3e440ab90d96e7ecb001dc25626d77fd088331` |
| `_ORVION_CANONICAL/manifest.md` | `def5a8a3148e9a4c940b797f1ccd443b65da5f2b` |
