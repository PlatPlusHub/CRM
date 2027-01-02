# Change Request — SPEC-381

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Show staff which trips still need work, and stop warnings that come at the wrong hour, as one change of 59 paths (45 changed, 14 new, none deleted). It changes seven things:

- every booking in the list carries one word: ready, to do, urgent, cannot check or no date. The word comes from the same rules as the departure checklist on the booking, so the two never disagree. The booking page reads both at one moment. A booking that is over has no word, and the page of a void or refunded booking shows no checklist, like that of a cancelled one;
- a hotel stay can keep two moments, the end of the option and the end of free cancellation. Both are reminded 48 and 24 hours before and shown on the agenda. A stay that gets the same deadline later is told in a reminder of its own, and more than 40 stays with one deadline are told in several;
- the lead clock counts only the hours a branch is open and stops on its days off, also through the nights when the clocks change. A branch without hours keeps today's behaviour; one whose every day is closed never counts. Each change of hours or days off is written to History;
- the next follow-up of a lead is the earliest open task on it that the reader may see;
- an invitation and a password reset remove a password that was set while the address was unproven, and never one that its proven owner chose;
- a scheduled job that was removed or switched off is reported like one that stopped;
- the row rules that ask another table are planned once instead of twice at every level, so the first document save of a new connection takes a fraction of a second and a connection keeps far less memory. Who sees what stays the same.

Two columns, one view, two indexes, three catalog values and two triggers are added, and thirteen functions in `app` with five in `public`. No table and no permission key is added, and nothing is sent to a customer.

## Business Reason

A trip that leaves without a ticket number, a visa or a confirmed hotel is the most expensive mistake a travel agency makes, and today staff open each booking to find out. A lead that arrives at closing time is warned about and moved to a colleague overnight, although nobody could have answered it. The owner put this step second in the release order of 2026-12-27.

## Risks

The seven migrations change live objects:

- `20261227080000`: creates `app.clear_unclaimed_password(uuid)` and its public wrapper, both executable by `service_role` only. In one statement it removes the password of a sign-in account whose address is unconfirmed;
- `20261227081000`: creates `app.required_scheduled_jobs()` and replaces the body of `app.scheduled_job_health()`;
- `20261227090000`: adds the check `branch_business_hours_day_of_week_check`; creates `app.branch_open_periods`, `app.branch_period_text`, `app.branch_hours_by_day`, `app.set_branch_hours`, `app.remove_holiday`, `app.emit_branch_hours_change` and `app.emit_holiday_change`, two triggers, two public wrappers and one unique index, so a branch or company holds each day off once; replaces the body of `app.process_lead_sla`; and adds the event codes `branch_hours_changed` and `holiday_changed`;
- `20261227100000`: adds `option_expires_at` and `free_cancellation_ends_at` to `public.booking_item_hotel_stays` with their checks, the notification code `hotel_deadline`, a wider `user_reminder_preferences_kind_check`, and new bodies of `app.reminders_due` and `app.staff_agenda`;
- `20261227110000`: creates `app.bookings_trip_days`, `app.bookings_departure_lines`, `app.bookings_readiness`, `app.booking_readiness` and two public wrappers, and replaces the body of `app.booking_departure_checklist`;
- `20261227130000`: creates the view `public.leads_with_follow_up`, which reads with the caller's own rights, and one index;
- `20261227131000`: rewrites the 34 public row rules that ask another table with `offset 0` in each EXISTS. The migration compares every rule with its text before, and changes nothing if one differs by more than those words, if there are not exactly 34, or if a rule holds quoted text that looks like a question. No function, grant or storage rule changes.

It moves pinned facts:

- 95 public tables, 82 catalog types, 78 permissions and 323 `role_permissions` rows stay; the catalog values grow from 696 to 699;
- the suite grows from 232 files and 5,494 assertions to 236 files and 5,749 assertions;
- the generated API contract names 134 client functions, from 130.

No row is rewritten and no table or column is dropped. Test 257 gains one assertion for a rule that SPEC-378 released without its own check. Test 06 gains two: it refuses a row rule whose EXISTS lacks its own `offset 0`, and checks that finding on four samples.

- `app.set_branch_hours` and `app.remove_holiday` run with their owner's rights. Each asks for the right and the second sign-in step, and touches only the caller's company.
- The booking reads and the readiness word run with the caller's own rights, so the row rules decide what each person sees. A line the reader may not see is never called ready.
- The `user-security` and `job-health` functions change. They are deployed only at Step 61 and only after the independent review of this change.

Known limits:

- flight numbers are compared as typed, so `MS 0665` and `MS 665` give a question on the booking. Owner: Claude. Trigger: staff report it. Containment: it asks once and never says ready;
- the hours follow Cairo time for every branch. Owner: Claude. Trigger: the first branch outside Egypt. Containment: a branch without hours keeps the running clock;
- the hosted sign-in settings are the project owner's: "Confirm email" must be on and public sign-up off before the first customer. Owner: the project owner. Trigger: the hosting step. Containment: an account without an invitation belongs to no company and sees no row, and the local project now runs with "Confirm email" on;
- an access token handed out before an address was proven stays valid at the data API until it runs out, one hour at most; its session is over at once. Owner: the project owner. Trigger: the hosting step. Containment: with "Confirm email" on no such token is ever handed out, and the hosted project has no sign-in account today;
- the hours form refuses stored times with parts of a second or 24:00, and leaves out notes on closed rows. Owner: Claude. Trigger: another writer of opening hours. Containment: the form is the only writer and no row exists;
- a yearly clock change that did not fall on a full hour, last in the year 1900, is counted up to an hour wrong. Owner: Claude. Trigger: none expected. Containment: no lead is that old;
- nothing hosted and no real phone is proven. Owner: the project owner. Trigger: the hosting step. Containment: no customer uses the application yet.

The rollback path is a separately authorized corrective migration and a revert of the application files.

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-380 (Complete and released at e2afffe392ab6c791d05f0a16fd9aef3f73735cb), SPEC-378, SPEC-377 (the invitation and the job alarm), and the released booking, lead, reminder and service request functions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-381-trips-that-still-need-work-and-warnings-in-opening-hours.md`
- `supabase/migrations/20261227080000_an_invitation_keeps_a_chosen_password.sql`
- `supabase/migrations/20261227081000_a_missing_job_is_reported.sql`
- `supabase/migrations/20261227090000_lead_clock_follows_branch_hours.sql`
- `supabase/migrations/20261227100000_hotel_deadlines.sql`
- `supabase/migrations/20261227110000_booking_readiness.sql`
- `supabase/migrations/20261227130000_next_follow_up_from_tasks.sql`
- `supabase/migrations/20261227131000_row_rules_are_planned_once.sql`
- `supabase/tests/232_the_lead_clock_follows_branch_hours_test.sql`
- `supabase/tests/233_hotel_deadlines_are_reminded_and_on_the_agenda_test.sql`
- `supabase/tests/234_booking_readiness_test.sql`
- `supabase/tests/236_next_follow_up_test.sql`
- `apps/web/e2e/readiness.spec.ts`
- `apps/web/src/components/crm/readiness.tsx`
- `scripts/verify_invitations.py`
- `supabase/tests/06_rls_initplan_wrapping_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`
- `supabase/tests/230_invite_a_member_to_sign_in_test.sql`
- `supabase/tests/231_a_stopped_job_is_reported_test.sql`
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`
- `scripts/verify_database.sql`
- `supabase/functions/user-security/index.ts`
- `supabase/functions/job-health/index.ts`
- `supabase/config.toml`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/scripts/seed-training.mjs`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-params.ts`
- `apps/web/src/lib/activity.ts`
- `apps/web/src/lib/activity.test.ts`
- `apps/web/src/lib/service-details.ts`
- `apps/web/src/app/actions/admin.ts`
- `apps/web/src/components/crm/admin-forms.tsx`
- `apps/web/src/components/crm/agenda-list.tsx`
- `apps/web/src/components/crm/booking-list.tsx`
- `apps/web/src/components/crm/departure-checklist.tsx`
- `apps/web/src/components/crm/lead-list.tsx`
- `apps/web/src/app/[locale]/app/admin/branches/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/e2e/staff.ts`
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
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `booking_item_hotel_stays`, `branch_business_hours`, `holidays` and `leads` rows
- `reports/master/MASTER_API_CONTRACT.md`
- `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`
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

Pass 1 Design: 59 literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261227080000_an_invitation_keeps_a_chosen_password.sql`: the invitation migration: only a password of an unproven address is cleared (`ca333eef5819a2996f7a433b2a291554535b284b`).
- `supabase/migrations/20261227081000_a_missing_job_is_reported.sql`: the job migration: a job that is gone is a finding (`7bceb6b03daa66d78af8f8bd8a3e1dda8d15abd5`).
- `supabase/migrations/20261227090000_lead_clock_follows_branch_hours.sql`: the lead clock migration: opening hours, days off and their history (`f61ccd60fc250a312596af2dbc7339d2b553a786`).
- `supabase/migrations/20261227100000_hotel_deadlines.sql`: the hotel migration: two moments, their reminders and agenda lines (`931819229639279654ba33eb618f575267c6e8ad`).
- `supabase/migrations/20261227110000_booking_readiness.sql`: the readiness migration: one home for the departure rules (`9449eab914f9efac714e92532c7167742aab49d4`).
- `supabase/migrations/20261227130000_next_follow_up_from_tasks.sql`: the follow-up migration: a view with the reader's own rights (`307339a69b04f3fe2260d1108eb6eae30ddb4424`).
- `supabase/migrations/20261227131000_row_rules_are_planned_once.sql`: the row rule migration: 34 rules are planned once and say the same (`da2c3d65be7109b8d5466a383359733ad318a64d`).
- `supabase/tests/232_the_lead_clock_follows_branch_hours_test.sql`: test 232: the lead clock, opening hours and days off (`e6360b4a71b99693778a832d510423f27be8dbcc`).
- `supabase/tests/233_hotel_deadlines_are_reminded_and_on_the_agenda_test.sql`: test 233: hotel deadlines (`99dd59276a36a97b0fad703a268fbe022b9eda78`).
- `supabase/tests/234_booking_readiness_test.sql`: test 234: the readiness word (`18bbc579c3e60596130d2bbc810411f03c682955`).
- `supabase/tests/236_next_follow_up_test.sql`: test 236: the next follow-up (`0ff65c62a14b5c1a7fb9f5415c611a5ea793042f`).
- `apps/web/e2e/readiness.spec.ts`: browser tests of this step at phone and desktop size (`7d25d7fdcd2f86660da21d5e30f962bddae0833a`).
- `apps/web/src/components/crm/readiness.tsx`: the readiness badge (`5ba1a742f09d4f6eab50d8a064090483f6b39339`).
- `scripts/verify_invitations.py`: the invitation check with real local mail, links and sign-ins (`78a35a69f717d01319724a8787e29b9f636a748d`).
- `supabase/tests/06_rls_initplan_wrapping_test.sql`: test 06: every question a row rule asks is planned once (`ab363c998c78306e21996cb5373365095c79f53b`).
- `supabase/tests/53_api_surface_test.sql`: test 53: the public functions (`feadd89839939089585a9651a295c08ca659aae0`).
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`: test 104: the hotel stay columns (`ee1c78e31ae67c8df26f2a1c166195dd7c06881c`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: the new functions without an active company (`e54eb986a6c4df897f9738ac818d76804d51cc01`).
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`: test 223: a traveller without the flight back is named (`fc60a352ffb510fdceaad117448526d4368c95a0`).
- `supabase/tests/230_invite_a_member_to_sign_in_test.sql`: test 230: whose password an invitation may clear (`6cad3527d787702a7452db9f49c25afb56c5dc0a`).
- `supabase/tests/231_a_stopped_job_is_reported_test.sql`: test 231: the job list equals the scheduled jobs (`e84a5231204705809cccfb2eee4ff8b81a33443e`).
- `supabase/tests/257_money_and_documents_are_written_once_test.sql`: test 257: a waiting newer version leaves the document in its lists (`8f2de230567e3f36166caee50d1ede8accf79f6a`).
- `scripts/verify_database.sql`: the database smoke test: 699 catalog values (`3e473cf1a991d1a2b414cba02d4927ead6fb403d`).
- `supabase/functions/user-security/index.ts`: the user-security Edge Function (`bf1cfff814b334b72b47c55f342813ec08b178a5`).
- `supabase/functions/job-health/index.ts`: the job-health Edge Function (`c5d64d3801343559302566bc026bed57a7e31778`).
- `supabase/config.toml`: the local sign-in settings: an address must be confirmed (`00e0b30958fece2a2a3b50855adb3fa7fe4f2812`).
- `_ORVION_CANONICAL/25_catalog_registry.md`: canon 25: the hotel deadline notification (`7174b808398a5bee8e654b74ebf0c399a15dd46f`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the two new events (`4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: who clears an unowned password (`a843f236713c4bc2e82e89a119ff02eb95faad10`).
- `apps/web/scripts/local-fixture.mjs`: the local test company (`8cf1c750d512260e9afd73b6e75cf61f3db45957`).
- `apps/web/scripts/seed-training.mjs`: the training company (`6fa8936268c8e4f4d228caf2d880fd40ca2ab203`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`3139c1ccee9db51e80393e7a65d5c8927d6803ab`).
- `apps/web/src/lib/crm.ts`: the record reads (`ac1c9a64ef771ca78754f0d16aa5862161dd709c`).
- `apps/web/src/lib/crm-forms.ts`: the form parsers (`89efaaa6f08ee5071cb9257089527b693781f29c`).
- `apps/web/src/lib/crm-forms.test.ts`: unit tests of the form parsers (`8b8736d4b74ad2047e0990ad16e197d20dd307b4`).
- `apps/web/src/lib/crm-params.ts`: the agenda views (`4494ecf504c5e390613bfacc7c9c7da67d0166a0`).
- `apps/web/src/lib/activity.ts`: the History entries (`b968e06962addf9e7a11635d0a08bbc021e1e0fd`).
- `apps/web/src/lib/activity.test.ts`: unit tests of the History entries (`1672d94aebd7c9dde524b85e8991f85a5efcc020`).
- `apps/web/src/lib/service-details.ts`: the service detail fields (`9f06a35ce940253a3f460aca6affea329acb58aa`).
- `apps/web/src/app/actions/admin.ts`: the administration actions (`39f43bb0a45ff5616354409443f59681aa02ad64`).
- `apps/web/src/components/crm/admin-forms.tsx`: the administration forms (`e2f3bea02590afa02cf93b658ded2f95ef490796`).
- `apps/web/src/components/crm/agenda-list.tsx`: the agenda list (`654f805b21b1784e29727c832c9d9e05653327c4`).
- `apps/web/src/components/crm/booking-list.tsx`: the booking list (`f0c68f7cf8a05ecf4334215ef682f5414c94220f`).
- `apps/web/src/components/crm/departure-checklist.tsx`: the departure checklist (`a24df61aa33208ac0fd52a43113f13880e9016b7`).
- `apps/web/src/components/crm/lead-list.tsx`: the lead list (`0842b33d0f510559be1e46402494633b507a8797`).
- `apps/web/src/app/[locale]/app/admin/branches/page.tsx`: the branches page (`8bf1b1c07934391bc058a8778f464bf0033dfc01`).
- `apps/web/src/app/[locale]/app/bookings/page.tsx`: the bookings page (`43bdc96d47b61ed3edba0265bdf97f0a8d6243b8`).
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`: the booking page (`8bf7999f94603fc32183f03fdca405ab842fcccf`).
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`: the list export (`eeaf2175c68a9e4caadededd66f112443d4e9d9a`).
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`: the lead page (`db254b2a5329a0db88cd96051c6ce275b06c4f63`).
- `apps/web/src/app/[locale]/layout.tsx`: the page frame (`d89082cfb05ec7a71f057c89b4736c222f766763`).
- `apps/web/messages/en.json`: the English texts (`0011e72edfcad04af3eeb625f7885da63a7fa230`).
- `apps/web/messages/ar.json`: the Arabic texts (`3336001211f01d159327451f7faf03c4b7f9a549`).
- `apps/web/e2e/staff.ts`: the staff helper of the browser tests (`fa649520c13883a71075e12d1f79ca4347b99c7d`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register (`eb848adcdb7e9e2b831188b6ab57b3b436daf163`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition (`7e1050cdd493a2eccd6cfe28c6085c402ab283c6`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the execution plan (`550a7deef48e98fe93eb4e5ac1f1f9eba214144d`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 316 migrations and the measured suite (`85af2ea439ebaff64c508361769c077985e183e4`).

The readiness word has one home for its rules, `app.bookings_departure_lines`; the list and the booking page both ask it.

The manifest carries the pre-deploy Live state until the Primary readback.

Pass 2 Adversarial Review: The rejected alternatives:

- a stored readiness column: every change of a ticket, visa, invoice or hotel would have to refresh it, and one missed place would show a wrong word;
- a second set of rules for the list: the list and the booking would disagree sooner or later;
- writing the follow-up date into the unused column `leads.next_follow_up_at`: a second copy of the task's own date;
- opening hours in the application: the clock runs in the database every minute, with no application open;
- clearing the password in the Edge Function, as before: a person who confirms between two calls loses the password just chosen.

Independent check: Codex, an agent that did not write this change, accepted its content at commit `fca9094` with two low findings (Workbench `data/records/batch6/fe4/v1-2-readiness/independent/FINDINGS-codex-run8-full.md`) and its placement on the words-first version at commit `3aeeba9` (`data/records/batch6/fe4/words-first/independent/FINDINGS-codex-words-run3.md`). It read the source of the content and ran no database on it. After that only checks changed: SPEC-380 corrected the year in test 110, the smoke test expects three more catalog values, and the fixtures of tests 233 and 234 were strengthened after two planted faults went unseen. The low finding S1 is answered by the count at the deployment boundary. S2: test 06 reads brackets and offsets inside quoted text as SQL, so a future rule that quotes such text could pass it unnoticed. Owner: Claude; trigger: V1 step 3, which repairs it; containment: the migration checks the 34 rules of this change itself, and none holds such text.

Pass 3 Evidence Refresh: 2027-01-02.

Mutation and overlap evidence, on a local stack: 69 deliberate faults, one at a time, in the new and replaced functions, the row rules and the view: every one fails a test (Workbench `data/records/batch6/fe4/spec381/checks/faults.txt`). Seven checks of two sessions that truly overlap pass (`checks/overlap.txt`).

On separate, empty local stacks, on the exact payload tree `a56d4919d98f51e9e698830e0857ce1b417a6eb8` or on a tree that differs from it only by the generated contract, the master reports and the manifest:

- the full pgTAP suite passes: 236 files / 5,749 assertions;
- the HTTP checks pass: 525 checks in six scripts, 0 failed, and the invitation script;
- type check, lint, Vitest (428 passed) and Knip exit 0, and the browser suite passes 364 at phone and desktop size with zero axe violations;
- the browser checks of account security, recovery and suspension pass: 26, 30 and 30.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2027-01-02T03:49Z (`primary-preflight-read.log`):

- 309 migrations, latest `20261226110000`, fingerprint `2e1660c12af696785f4d14a2908ac648`, and no version from 20261227 on;
- 95 public tables, 82 catalog types, 696 values, 78 permissions and 323 `role_permissions` rows;
- none of the thirteen new functions, no view `leads_with_follow_up` and neither hotel column;
- `leads`, `tasks`, `bookings`, `booking_items`, `booking_item_hotel_stays`, `branch_business_hours`, `holidays`, `service_requests` and `user_reminder_preferences` hold 0 rows.

- to add at that boundary (decision 164, S1): a read-only count of the target's row rules that use a quoted name holding an apostrophe; the expected count is 0, and any hit stops the write.

Recheck live at the deployment boundary.

Selected Version: SPEC-381; selected: the next unreserved number after SPEC-380, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `booking_departure_checklist` (same name, columns, order and refusals; new body) | Booking page; agenda; reminders | WRITE | Test 234 compares it with the new set reader. Two rules are stricter: flights of the travellers of one service are compared one by one, so test 223 expects two more open lines, and a hotel inside another confirmed service needs its number too, unless the booking is over |
| `bookings_readiness`, `booking_readiness` (new) | Booking list, export, booking page | WRITE | Test 234; `readiness.spec.ts`. The page takes the word and the lines from one statement |
| `booking_item_hotel_stays` (two optional columns) | Service detail forms; agenda; reminder job | WRITE | Test 233; a stay without the two moments behaves as before |
| `process_lead_sla` | Every-minute job; sales staff and managers | WRITE | Test 232: closed hours, days off, two periods a day, a period past midnight, both nights when the clocks change, no hours set |
| `branch_business_hours`, `holidays` | Branch page; History | WRITE | Test 232: one entry for each save, none when nothing changed, a direct write is recorded too |
| `leads_with_follow_up` (new view) | Lead list and lead page | WRITE | Test 236: another branch's task gives no date |
| `scheduled_job_health` | `job-health` function | WRITE | Test 231 compares the job list with `pg_cron` in both directions |
| `clear_unclaimed_password` (new, platform only) and `user-security` | Member invitation and password reset | WRITE | Test 230 and `scripts/verify_invitations.py` with real local sign-ups, mail, links and sign-ins; the local project asks for a confirmed address, as the hosted one must |
| Document, expiry and reminder lists while a newer version waits for its file | Agenda; financial documents; reminders | UNAFFECTED | One assertion joins test 257: the document stays listed. It closes the low finding U1 of the last independent review of SPEC-378 |
| `scripts/verify_database.sql` (696 to 699 catalog values) | The database smoke test, locally and in Migration CI | WRITE | The migrations register `branch_hours_changed`, `holiday_changed` and `hotel_deadline`; with the old number the smoke test stops at CHECK 6b (found 699). Only the number and its history line change |
| 34 public row rules (planning only) | Every read and write of a signed-in person | WRITE | The migration compares each rule with its text before; test 06 names any rule without the words; the access tests of the suite are unchanged and pass; the lists of an employee hold the same rows with 40, 2,000 and 10,000 documents |
| Generated database types and API contract | Web application; API readers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Tables, permission keys and role grants | All | UNAFFECTED | No table and no key is added |
| Tenant isolation and every other refusal | All tables | UNAFFECTED | The row rules keep their meaning. The full suite passes 236 files and 5,749 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 61 (Platinum Primary deployment and the two Edge Functions)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 60 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 62 | Step 63 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 60 | Step 61 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 61 | Step 62 | Step 63 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.process_lead_sla` and its job, `app.reminders_due`, `app.staff_agenda`, `app.booking_departure_checklist`, `app.scheduled_job_health`, `app.authorize`, the service request and flight functions, row-level security and the function grants.

Added Property: the lead clock counts opening time only; one set of departure rules answers the booking page and the booking list; a job that is no longer scheduled is reported; an invitation or a reset removes only a password that no proven owner chose.

Causal Negative: each of the 69 deliberate faults above fails a test, and the same tests pass on the unchanged migrations.

Positive Test Design: a lead waiting over a closed night gets its warning after the open minutes have passed; a hotel deadline reaches the owner of the item once; a complete, paid booking is ready.

Negative Test Design:

- a list of bookings longer than one page is refused, and another company's booking is left out;
- a traveller or a task that the reader may not see is never reported as ready and gives no date away;
- wrong opening hours are refused, and a suspended company cannot change them;
- a member can neither read what is due for everybody nor run the reminder pass;
- a password is not cleared for an address its owner proved, or by an owner or a visitor.

Non-Empty Population Obligation: Before testing the refusals, tests 230 to 234 and 236 create two companies with members, leads, tasks, bookings, stays and flights that the refusals touch; tests 230, 232, 233, 234 and 236 also create a second branch.

Mutation Obligation: 69 deliberate faults, one at a time, in the new and replaced functions, the row rules and the view: every one fails a test (Workbench `data/records/batch6/fe4/spec381/checks/faults.txt`). Seven checks of two sessions that truly overlap pass (`checks/overlap.txt`).

Post-Implementation Proof Obligation: All of the following must hold:

- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the seven ledger rows, the thirteen new and five replaced `app` functions, the five public functions with their grants, the view, the two columns, the two triggers, the two indexes, the 34 row rules with their added words and the three catalog values;
- both Edge Functions are read back with the reviewed source;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261227080000_an_invitation_keeps_a_chosen_password.sql` contains `-- An invitation never replaces a password its owner chose.`; if so record Already Applied when its Git blob is ca333eef5819a2996f7a433b2a291554535b284b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the invitation migration: only a password of an unproven address is cleared), and change nothing else:

   ```text
   -- An invitation never replaces a password its owner chose.
   --
   -- Anybody can sign up with an address that is not theirs. The account stays unconfirmed but keeps that stranger's
   -- password, so the invitation's own link would confirm it for them. The user-security Edge Function therefore removes
   -- the password before it sends the invitation. It did so in a second call after reading the account, and a person who
   -- finished an earlier invitation between the two calls lost the password they had just chosen.
   -- One statement now decides and removes. It waits for a confirmation in progress and then reads its result.
   -- Auth refuses the password of an unconfirmed address, so nobody has ever signed in with one that is removed here. That
   -- is also true for an account an administrator tied to a member before its address was confirmed: a membership is no
   -- proof of the mailbox. A password email confirms the address too, so the function runs before that email as well.
   create function app.clear_unclaimed_password(p_auth_user_id uuid) returns boolean
   language plpgsql
   security definer
   set search_path to ''
   as $function$
   begin
       update auth.users a
          set encrypted_password = '', updated_at = now()
        where a.id = p_auth_user_id
          and a.email_confirmed_at is null;
       return found;
   end;
   $function$;

   revoke execute on function app.clear_unclaimed_password(uuid) from public, anon, authenticated;
   grant execute on function app.clear_unclaimed_password(uuid) to service_role;

   create function public.clear_unclaimed_password(p_auth_user_id uuid) returns boolean
   language sql
   security invoker
   set search_path to ''
   as $$ select app.clear_unclaimed_password(p_auth_user_id => p_auth_user_id); $$;

   revoke execute on function public.clear_unclaimed_password(uuid) from public, anon, authenticated;
   grant execute on function public.clear_unclaimed_password(uuid) to service_role;

   comment on function public.clear_unclaimed_password(uuid) is
       'Platform only: removes the password of a sign-in account whose address is unconfirmed, and says whether it did. '
       'False means the owner of the address confirmed it, and the password is left alone.';
   ```

   The resulting file's Git blob is ca333eef5819a2996f7a433b2a291554535b284b.

2. Check whether `supabase/migrations/20261227081000_a_missing_job_is_reported.sql` contains `-- A scheduled job that is gone or switched off is reported.`; if so record Already Applied when its Git blob is 7bceb6b03daa66d78af8f8bd8a3e1dda8d15abd5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the job migration: a job that is gone is a finding), and change nothing else:

   ```text
   -- A scheduled job that is gone or switched off is reported.
   --
   -- app.scheduled_job_health() judged the jobs pg_cron holds, so a job that was removed left no row to judge and the
   -- answer was "healthy". The jobs the product needs are named here once, and each one that is absent is a finding.
   -- A migration that adds a job adds its name: test 231 compares this list with pg_cron in both directions.
   create function app.required_scheduled_jobs() returns setof text
   language sql
   immutable
   set search_path to ''
   as $function$
       values ('document-storage-reconciliation'), ('job-history-cleanup'), ('lead-sla-processor'),
              ('staff-reminders'), ('subscription-lifecycle');
   $function$;

   revoke execute on function app.required_scheduled_jobs() from public, anon, authenticated;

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
       union all
       select r.job_name, 'job_missing', 1, 0, null, null, 0
       from app.required_scheduled_jobs() as r (job_name)
       where not exists (select 1 from cron.job j where j.jobname = r.job_name and j.active)
       order by 1, 2;
   $function$;
   ```

   The resulting file's Git blob is 7bceb6b03daa66d78af8f8bd8a3e1dda8d15abd5.

3. Check whether `supabase/migrations/20261227090000_lead_clock_follows_branch_hours.sql` contains `-- The lead clock counts only the hours a branch is open (V1 step 2a).`; if so record Already Applied when its Git blob is f61ccd60fc250a312596af2dbc7339d2b553a786, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the lead clock migration: opening hours, days off and their history), and change nothing else:

   ```text
   -- The lead clock counts only the hours a branch is open (V1 step 2a).
   -- Before this, a lead that arrived at closing time was warned about and reassigned overnight.
   -- Hours are kept per branch in public.branch_business_hours (0 = Sunday ... 6 = Saturday) and days off
   -- in public.holidays. A branch with no hours set keeps today's behaviour: its clock always runs. A branch whose
   -- only rows are marked closed is closed.

   alter table public.branch_business_hours
       add constraint branch_business_hours_day_of_week_check check (day_of_week between 0 and 6);

   -- The same holiday is kept once, also when two people add it at the same moment; an empty branch is the whole company.
   create unique index holidays_one_of_each_idx on public.holidays (tenant_id, branch_id, name, holiday_date) nulls not distinct;

   create or replace function app.branch_open_periods(
       p_tenant_id uuid, p_branch_id uuid, p_from timestamptz, p_to timestamptz)
    returns tstzmultirange
    language sql
    stable
    set search_path to ''
   as $function$
       with hours as (
           select h.day_of_week, h.opens_at, h.closes_at
           from public.branch_business_hours h
           where h.tenant_id = p_tenant_id and h.branch_id = p_branch_id
             and not h.is_closed and h.opens_at is not null and h.closes_at is not null
       ), probe as (
           -- How far Cairo's clock is ahead of UTC, read once for each day around the question.
           select t as at, (t at time zone 'Africa/Cairo') - (t at time zone 'UTC') as shift
           from generate_series(date_trunc('day', p_from - interval '48 hours', 'UTC'), p_to + interval '48 hours',
                                interval '24 hours') t
       ), parts as (
           -- The stretches of time between two clock changes. A change is looked for hour by hour, only on its own day.
           select c.at as starts, lead(c.at) over (order by c.at) as ends, c.shift
           from (
               select case when n.before is null then n.at else (
                          select min(x) from generate_series(n.at - interval '23 hours', n.at, interval '1 hour') x
                          where (x at time zone 'Africa/Cairo') - (x at time zone 'UTC') = n.shift) end as at, n.shift
               from (select p.at, p.shift, lag(p.shift) over (order by p.at) as before from probe p) n
               where n.before is distinct from n.shift
           ) c
       ), days as (
           -- One day earlier, so a period that runs past midnight still covers the first morning.
           select d::date as day,
                  exists (select 1 from public.holidays o
                          where o.tenant_id = p_tenant_id and (o.branch_id is null or o.branch_id = p_branch_id)
                            and (o.holiday_date = d::date
                                 or (o.is_recurring and to_char(o.holiday_date, 'MM-DD') = to_char(d, 'MM-DD')))) as is_off
           from generate_series(
               ((p_from at time zone 'Africa/Cairo')::date - 1)::timestamp,
               ((p_to at time zone 'Africa/Cairo')::date)::timestamp,
               interval '1 day') d
       ), spans as (
           -- What the clock on the wall shows. Closing at or before opening means the next day; the same time twice is a
           -- full day. No period opens on a holiday.
           select false as is_off, d.day + h.opens_at as opens,
                  case when h.closes_at <= h.opens_at then d.day + 1 else d.day end + h.closes_at as closes
           from days d
           join hours h on h.day_of_week = extract(dow from d.day)::int
           where not d.is_off
           union all
           -- And a holiday also ends the period that began the evening before.
           select true, d.day::timestamp, (d.day + 1)::timestamp
           from days d
           where d.is_off
       ), real_time as (
           -- In real time: an hour the clock shows twice counts twice, and an hour it skips does not count.
           select s.is_off, range_agg(tstzrange((s.opens - p.shift) at time zone 'UTC', (s.closes - p.shift) at time zone 'UTC')
                                      * tstzrange(p.starts, p.ends)) as open
           from spans s cross join parts p
           group by s.is_off
       )
       select case when exists (select 1 from public.branch_business_hours h
                                where h.tenant_id = p_tenant_id and h.branch_id = p_branch_id) then
           (coalesce((select t.open from real_time t where not t.is_off), '{}')
            - coalesce((select t.open from real_time t where t.is_off), '{}'))
           * tstzmultirange(tstzrange(p_from, greatest(p_from, p_to), '[)'))
       end;
   $function$;

   revoke all on function app.branch_open_periods(uuid, uuid, timestamptz, timestamptz) from public, anon, authenticated;
   CREATE OR REPLACE FUNCTION app.process_lead_sla(p_warn_after interval DEFAULT '00:15:00'::interval, p_reassign_after interval DEFAULT '00:30:00'::interval)
    RETURNS TABLE(lead_id uuid, action text)
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       r record;
       v_cur_id uuid;
       v_cur_user uuid;
       v_cur_at timestamptz;
       v_warned boolean;
       v_elapsed interval;
       v_open tstzmultirange;
       v_next uuid;
       m record;
       v_acted boolean;
       v_notif uuid;
   begin
       -- LEAD-5 (202607060800): ONE SLA PASS AT A TIME.
       --
       -- MEASURED: `cron.job` schedules `select app.process_lead_sla()` at `* * * * *`. pg_cron starts
       -- each run on schedule and does NOT wait for the previous one to finish, so any pass that
       -- exceeds sixty seconds runs CONCURRENTLY with its successor. The loop is over every `assigned`
       -- lead in every tenant and does real work per lead, so that is a matter of scale, not of luck.
       --
       -- WHAT ACTUALLY BREAKS, measured per branch rather than asserted for both:
       --   REASSIGNMENT is already protected, and by a constraint rather than by timing.
       --   `lead_assignments_one_current_idx` is UNIQUE on (lead_id) WHERE is_current, so a second
       --   concurrent reassignment of the same lead cannot commit. It fails, and the surrounding
       --   handler records `item_failed` -- degraded and noisy, but never two current assignments.
       --
       --   THE WARNING BRANCH HAS NO SUCH CONSTRAINT. It reads `v_warned` from `events`, then inserts
       --   a `lead_sla_warning` event and one notification per responsible manager. Two passes that
       --   read before either writes BOTH see `v_warned = false` and both write: a duplicate event in
       --   the ledger that the SLA's own idempotency depends on, and duplicate notifications to every
       --   manager. Nothing in the schema forbids it.
       --
       -- THE SMALLEST FIX THAT CLOSES IT IS THE ONE THIS REPOSITORY ALREADY USES. `record_payment`,
       -- `issue_receipt` and `create_invoice` each take `pg_advisory_xact_lock(hashtextextended(...))`
       -- for exactly this class of read-then-write. This is that idiom with the TRY variant, because
       -- the correct behaviour for a scheduled job differs from the correct behaviour for a user
       -- request: a caller who cannot get the lock should WAIT, but a minute-ly job that cannot get the
       -- lock should GIVE UP and let the run already in progress finish. Blocking would queue passes
       -- behind a slow one and make the pile-up worse than the duplicate it prevents.
       --
       -- The lock is transaction-scoped, so it is released on commit or rollback with no unlock path to
       -- forget. It is keyed on the function name and NOT on the tenant: the job's own loop is what
       -- must not overlap, and a per-tenant key would still let two passes interleave inside it.
       --
       -- A skipped pass loses nothing. Every lead is re-examined from durable state on the next minute:
       -- `v_elapsed` is derived from `assigned_at` and `v_warned` from the event ledger, so nothing is
       -- carried in memory between passes and a missed pass is indistinguishable from a slow one.
       if not pg_try_advisory_xact_lock(hashtextextended('app.process_lead_sla', 0)) then
           return;
       end if;

       for r in
           select l.id, l.tenant_id, l.branch_id, l.department_id
           from public.leads l
           where l.lead_status_code = 'assigned'
       loop
           -- SPEC-152 gate awareness. Without this the first restricted tenant raises and the entire
           -- multi-tenant run rolls back -- see that migration's header. Kept as a pre-check because a
           -- gated tenant is a DEFERRAL, not a failure: the next minute's pass retries it.
           if not app.subscription_allows_write(r.tenant_id) then
               continue;
           end if;

           v_acted := false;

           begin
               select la.id, la.assigned_user_id, la.assigned_at
                 into v_cur_id, v_cur_user, v_cur_at
               from public.lead_assignments la
               where la.lead_id = r.id and la.is_current
               order by la.assigned_at desc
               limit 1;

               if v_cur_id is not null then
                   -- Only opening hours count. While the branch is closed the time is unknown (null), so the
                   -- lead is neither warned about nor moved. A branch with no hours set always counts.
                   -- The branch that holds the lead now decides, also for the hours before the lead came to it: its people
                   -- are the ones who can answer.
                   -- Open time is never longer than the time that passed, so a lead younger than both limits
                   -- cannot be due and its opening hours are not read.
                   v_elapsed := now() - v_cur_at;
                   if v_elapsed >= least(p_warn_after, p_reassign_after) then
                       v_open := app.branch_open_periods(r.tenant_id, r.branch_id, least(v_cur_at, now()),
                                                         now() + interval '1 microsecond');
                       v_elapsed := case
                           when v_open is null then v_elapsed
                           when not v_open @> now() then null
                           else (select coalesce(sum(upper(p) - lower(p)), interval '0')
                                 from unnest(v_open * tstzmultirange(tstzrange(least(v_cur_at, now()), now()))) p)
                       end;
                   end if;
                   v_warned := exists (
                       select 1 from public.events e
                       where e.entity_type = 'lead' and e.entity_id = r.id
                         and e.event_type_code = 'lead_sla_warning'
                         and e.created_at >= v_cur_at
                   );

                   if v_elapsed >= p_reassign_after and v_warned then
                       -- LEAD-3: candidates are those who may WORK a lead, not merely those placed here.
                       select h.user_id into v_next
                       from app.eligible_lead_handlers(
                                r.tenant_id, r.branch_id, r.department_id, v_cur_user) as h(user_id)
                       left join lateral (
                           select max(la2.assigned_at) as last_at
                           from public.lead_assignments la2
                           where la2.assigned_user_id = h.user_id and la2.tenant_id = r.tenant_id
                       ) x on true
                       order by x.last_at asc nulls first, h.user_id asc
                       limit 1;

                       if v_next is not null then
                           update public.lead_assignments
                           set is_current = false, unassigned_at = now()
                           where id = v_cur_id;

                           insert into public.lead_assignments (
                               tenant_id, lead_id, assigned_user_id, assigned_by, assignment_reason,
                               is_current
                           )
                           values (r.tenant_id, r.id, v_next, null, 'SLA auto-reassignment', true);

                           update public.leads
                           set assigned_user_id = v_next, owner_user_id = v_next
                           where id = r.id;

                           perform app.record_event(
                               r.tenant_id, 'lead_reassigned', 'lead', r.id, null, 'assigned',
                               'assigned', 'SLA auto-reassignment (no qualifying interaction)',
                               jsonb_build_object('from_user_id', v_cur_user, 'to_user_id', v_next),
                               'warning'
                           );

                           insert into public.notifications (
                               tenant_id, target_user_id, notification_type_code, title, body,
                               related_entity_type, related_entity_id
                           )
                           values (
                               r.tenant_id, v_next, 'lead_reassigned', 'Lead reassigned to you',
                               'An SLA-overdue lead was reassigned to you.', 'lead', r.id
                           )
                           returning id into v_notif;

                           -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                           -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                           -- this is the only producer that raised a notification without recording how it was
                           -- meant to reach anyone.
                           insert into public.notification_deliveries (
                               tenant_id, notification_id, channel_code, delivery_status_code
                           )
                           values (r.tenant_id, v_notif, 'email', 'pending');

                           -- canon 10: "After another 15 minutes without response: Notify reassigned
                           -- employee. NOTIFY MANAGER. Record reassignment event." `v_next` is excluded
                           -- because they have just been told directly above. The OUTGOING assignee is
                           -- not excluded -- so a manager who was also the assignee still receives the
                           -- team notification. Canon requires no separate notice to a departing
                           -- assignee who is not a manager, and one is not invented here.
                           for m in select app.lead_responsible_managers(
                                               r.tenant_id, r.branch_id, r.department_id, v_next)
                                               as user_id
                           loop
                               insert into public.notifications (
                                   tenant_id, target_user_id, notification_type_code, title, body,
                                   related_entity_type, related_entity_id
                               )
                               values (
                                   r.tenant_id, m.user_id, 'lead_reassigned',
                                   'Lead reassigned in your team',
                                   'An SLA-overdue lead was reassigned to another employee.',
                                   'lead', r.id
                               )
                               returning id into v_notif;

                               -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                               -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                               -- this is the only producer that raised a notification without recording how it was
                               -- meant to reach anyone.
                               insert into public.notification_deliveries (
                                   tenant_id, notification_id, channel_code, delivery_status_code
                               )
                               values (r.tenant_id, v_notif, 'email', 'pending');
                           end loop;

                           lead_id := r.id; action := 'reassigned'; v_acted := true; return next;
                       else
                           -- Nobody in this branch and department may work a lead. The lead STAYS --
                           -- parking it with someone who cannot act on it is worse than leaving it with
                           -- someone who has not. LEAD-4: this is now DURABLE, not merely returned.
                           perform app.record_job_finding(
                               'process_lead_sla', 'item_deferred', r.tenant_id, 'lead', r.id, null,
                               null,
                               'SLA reassignment is due but no active user in this branch and '
                               'department holds CLOSE_LEAD');
                           lead_id := r.id; action := 'reassignment_blocked'; v_acted := true;
                           return next;
                       end if;

                   elsif v_elapsed >= p_warn_after and not v_warned then
                       perform app.record_event(
                           r.tenant_id, 'lead_sla_warning', 'lead', r.id, null, null, null,
                           'No qualifying interaction within SLA window',
                           jsonb_build_object('assigned_user_id', v_cur_user), 'warning'
                       );

                       insert into public.notifications (
                           tenant_id, target_user_id, notification_type_code, title, body,
                           related_entity_type, related_entity_id
                       )
                       values (
                           r.tenant_id, v_cur_user, 'lead_sla_warning', 'Lead SLA warning',
                           'A lead assigned to you has had no qualifying interaction within the SLA '
                           'window.', 'lead', r.id
                       )
                       returning id into v_notif;

                       -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                       -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                       -- this is the only producer that raised a notification without recording how it was
                       -- meant to reach anyone.
                       insert into public.notification_deliveries (
                           tenant_id, notification_id, channel_code, delivery_status_code
                       )
                       values (r.tenant_id, v_notif, 'email', 'pending');

                       -- canon 04 / canon 10: notify the employee's manager. This is the line that
                       -- never fired, because it used to test only
                       -- `user_role_assignments.branch_id/department_id` -- NULL for every assignment
                       -- `app.assign_user_role` creates by default.
                       for m in select app.lead_responsible_managers(
                                           r.tenant_id, r.branch_id, r.department_id, v_cur_user)
                                           as user_id
                       loop
                           insert into public.notifications (
                               tenant_id, target_user_id, notification_type_code, title, body,
                               related_entity_type, related_entity_id
                           )
                           values (
                               r.tenant_id, m.user_id, 'lead_sla_warning', 'Team lead SLA warning',
                               'A lead in your team has breached its SLA window.', 'lead', r.id
                           )
                           returning id into v_notif;

                           -- P3 (`202607060900`): the obligation is RECORDED on the same footing as every other
                           -- alert. Both credit evaluators already do this; canon 10 requires these notices and
                           -- this is the only producer that raised a notification without recording how it was
                           -- meant to reach anyone.
                           insert into public.notification_deliveries (
                               tenant_id, notification_id, channel_code, delivery_status_code
                           )
                           values (r.tenant_id, v_notif, 'email', 'pending');
                       end loop;

                       lead_id := r.id; action := 'warned'; v_acted := true; return next;
                   end if;
               end if;

               -- This lead was handled without raising. Any standing failure for it is now stale.
               -- Deferrals are NOT resolved here: a `reassignment_blocked` lead is re-recorded above on
               -- every due pass, which reopens it, and a lead that becomes handleable resolves through
               -- the reassignment branch instead.
               perform app.resolve_job_finding(
                   'process_lead_sla', 'item_failed', r.tenant_id, r.id, null,
                   'a later SLA pass processed this lead without error');
               if v_acted and action <> 'reassignment_blocked' then
                   perform app.resolve_job_finding(
                       'process_lead_sla', 'item_deferred', r.tenant_id, r.id, null,
                       'the lead was reassigned or warned on a later pass');
               end if;

           exception when others then
               -- SKIP, NEVER RAISE. One lead's failure must not deny every other tenant its SLA
               -- automation for as long as that lead exists. This is reconcile_document_storage's
               -- established pattern, applied to the job that runs every sixty seconds.
               perform app.record_job_finding(
                   'process_lead_sla', 'item_failed', r.tenant_id, 'lead', r.id, null,
                   sqlstate, sqlerrm);
           end;
       end loop;
   end;
   $function$;

   -- One period as History shows it: a dash when closed, and the seconds only when a time has them.
   create function app.branch_period_text(p_is_closed boolean, p_opens_at time, p_closes_at time)
    returns text
    language sql
    immutable
    set search_path to ''
   as $function$
       select case when p_is_closed or p_opens_at is null or p_closes_at is null then '-'
                   else regexp_replace(p_opens_at::text, ':00$', '') || '-' || regexp_replace(p_closes_at::text, ':00$', '') end;
   $function$;
   revoke execute on function app.branch_period_text(boolean, time, time) from public, anon, authenticated;

   -- A branch's hours in the form History shows them: one text for each day that has a row, a dash for a day marked closed.
   create function app.branch_hours_by_day(p_branch_id uuid)
    returns jsonb
    language sql
    stable
    set search_path to ''
   as $function$
       select coalesce(jsonb_object_agg('day_' || d.day_of_week, d.hours), '{}'::jsonb)
       from (select h.day_of_week, string_agg(app.branch_period_text(h.is_closed, h.opens_at, h.closes_at),
                 ', ' order by h.opens_at, h.closes_at) as hours
             from public.branch_business_hours h
             where h.branch_id = p_branch_id
             group by h.day_of_week) d;
   $function$;
   revoke execute on function app.branch_hours_by_day(uuid) from public, anon, authenticated;

   create or replace function app.set_branch_hours(p_branch_id uuid, p_periods jsonb)
    returns integer
    language plpgsql
    security definer
    set search_path to ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_count integer;
       v_prev jsonb;
       v_next jsonb;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_BRANCHES');
       if p_branch_id is null or p_periods is null or jsonb_typeof(p_periods) <> 'array' then
           raise exception 'a branch and a list of opening periods are required' using errcode = '22023';
       end if;
       if jsonb_array_length(p_periods) > 28 then
           raise exception 'at most 28 opening periods can be set' using errcode = '22023';
       end if;
       if exists (
           select 1 from jsonb_array_elements(p_periods) e
           where coalesce(e ->> 'day', '') !~ '^[0-6]$'
              or coalesce(e ->> 'opens', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$'
              or coalesce(e ->> 'closes', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$') then
           raise exception 'each opening period needs a day from 0 to 6 and two times such as 09:00' using errcode = '22023';
       end if;

       -- The branch row is locked, so two people saving at once leave one whole set, never a mix.
       perform 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant for update;
       if not found then
           raise exception 'branch is not in your tenant' using errcode = '42501';
       end if;

       v_prev := app.branch_hours_by_day(p_branch_id);
       delete from public.branch_business_hours h where h.tenant_id = v_tenant and h.branch_id = p_branch_id;
       insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
       select distinct v_tenant, p_branch_id, (e ->> 'day')::smallint, (e ->> 'opens')::time, (e ->> 'closes')::time, false
       from jsonb_array_elements(p_periods) e;
       get diagnostics v_count = row_count;

       -- One entry for one save, and none when the hours stay as they were.
       v_next := app.branch_hours_by_day(p_branch_id);
       if v_next <> v_prev then
           perform app.record_event(v_tenant, 'branch_hours_changed', 'branch', p_branch_id, null, null, null, null,
               jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return v_count;
   end;
   $function$;

   create or replace function app.remove_holiday(p_holiday_id uuid)
    returns uuid
    language plpgsql
    security definer
    set search_path to ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       -- Either key is enough, and authorize() also asks for the second sign-in step.
       perform app.authorize(case when app.has_permission('MANAGE_TENANT_SETTINGS') then 'MANAGE_TENANT_SETTINGS' else 'MANAGE_BRANCHES' end);
       delete from public.holidays h where h.id = p_holiday_id and h.tenant_id = v_tenant returning h.id into v_id;
       if v_id is null then
           raise exception 'holiday is not in your tenant' using errcode = '42501';
       end if;
       return v_id;
   end;
   $function$;

   create or replace function public.set_branch_hours(p_branch_id uuid, p_periods jsonb)
    returns integer
    language sql
    set search_path to ''
   as $function$ select app.set_branch_hours(p_branch_id => p_branch_id, p_periods => p_periods); $function$;

   create or replace function public.remove_holiday(p_holiday_id uuid)
    returns uuid
    language sql
    set search_path to ''
   as $function$ select app.remove_holiday(p_holiday_id => p_holiday_id); $function$;

   revoke all on function app.set_branch_hours(uuid, jsonb), app.remove_holiday(uuid),
       public.set_branch_hours(uuid, jsonb), public.remove_holiday(uuid) from public, anon, authenticated;
   grant execute on function app.set_branch_hours(uuid, jsonb), app.remove_holiday(uuid),
       public.set_branch_hours(uuid, jsonb), public.remove_holiday(uuid) to authenticated;

   -- History: these hours and days decide when a lead moves to a colleague, so a change names who made it.
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'branch_hours_changed', 'Branch Hours Changed', 960, true, true),
          (null, 'event_type', 'holiday_changed', 'Holiday Changed', 961, true, true);

   -- A signed-in person may also write a single period directly, and that is recorded too. set_branch_hours writes as its
   -- owner and records its whole save itself, so one save is never told twice.
   create function app.emit_branch_hours_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_prev jsonb := '{}';
       v_next jsonb := jsonb_build_object('day_' || new.day_of_week, app.branch_period_text(new.is_closed, new.opens_at, new.closes_at));
   begin
       if tg_op = 'UPDATE' then
           v_prev := jsonb_build_object('day_' || old.day_of_week, app.branch_period_text(old.is_closed, old.opens_at, old.closes_at));
           if old.branch_id <> new.branch_id then
               -- A period moved to another branch left the one and joined the other.
               perform app.record_event(old.tenant_id, 'branch_hours_changed', 'branch', old.branch_id, null, null, null, null,
                   jsonb_build_object('previous', v_prev, 'current', '{}'::jsonb), 'info');
               v_prev := '{}';
           end if;
       end if;
       if v_prev <> v_next then
           perform app.record_event(new.tenant_id, 'branch_hours_changed', 'branch', new.branch_id, null, null, null, null,
               jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return null;
   end;
   $function$;
   revoke execute on function app.emit_branch_hours_change() from public, anon, authenticated;

   create trigger branch_business_hours_emit_change
       after insert or update on public.branch_business_hours
       for each row when (current_user = 'authenticated') execute function app.emit_branch_hours_change();

   -- A holiday is added by a direct write and removed through remove_holiday; the entry belongs to its branch, or to the company.
   create function app.emit_holiday_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_row public.holidays := coalesce(new, old);
       v_prev jsonb;
       v_next jsonb;
   begin
       if (select auth.uid()) is null then
           return null;
       end if;
       if tg_op <> 'INSERT' then
           v_prev := jsonb_build_object('name', old.name, 'holiday_date', old.holiday_date, 'is_recurring', old.is_recurring, 'branch_id', old.branch_id);
       end if;
       if tg_op <> 'DELETE' then
           v_next := jsonb_build_object('name', new.name, 'holiday_date', new.holiday_date, 'is_recurring', new.is_recurring, 'branch_id', new.branch_id);
       end if;
       if v_prev is distinct from v_next then
           perform app.record_event(v_row.tenant_id, 'holiday_changed',
               case when v_row.branch_id is null then 'tenant' else 'branch' end, coalesce(v_row.branch_id, v_row.tenant_id),
               null, null, null, null, jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       end if;
       return null;
   end;
   $function$;
   revoke execute on function app.emit_holiday_change() from public, anon, authenticated;

   create trigger holidays_emit_change
       after insert or update or delete on public.holidays
       for each row execute function app.emit_holiday_change();
   ```

   The resulting file's Git blob is f61ccd60fc250a312596af2dbc7339d2b553a786.

4. Check whether `supabase/migrations/20261227100000_hotel_deadlines.sql` contains `-- Hotel deadlines: when an unconfirmed hotel option runs out, and when free cancellation ends.`; if so record Already Applied when its Git blob is 931819229639279654ba33eb618f575267c6e8ad, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the hotel migration: two moments, their reminders and agenda lines), and change nothing else:

   ```text
   -- Hotel deadlines: when an unconfirmed hotel option runs out, and when free cancellation ends.
   -- Both are reminded 48 and 24 hours before, like the ticketing deadline, and shown on the agenda.
   -- Forward only: two empty columns, one catalog value, one wider check and two replaced read functions.

   alter table public.booking_item_hotel_stays
       add column option_expires_at timestamptz,
       add column free_cancellation_ends_at timestamptz,
       add constraint booking_item_hotel_stays_option_expires_at_check
           check (option_expires_at is null or (option_expires_at at time zone 'Africa/Cairo')::date <= check_in_on),
       add constraint booking_item_hotel_stays_free_cancellation_ends_at_check
           check (free_cancellation_ends_at is null or (free_cancellation_ends_at at time zone 'Africa/Cairo')::date <= check_in_on);

   comment on column public.booking_item_hotel_stays.option_expires_at is
       'When the hotel drops the held rooms unless they are confirmed. Reminded only while there is no confirmation number.';
   comment on column public.booking_item_hotel_stays.free_cancellation_ends_at is
       'The last moment the stay can be cancelled without a charge.';

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'notification_type', 'hotel_deadline', 'Hotel Deadline', 14, true, true);

   alter table public.user_reminder_preferences drop constraint user_reminder_preferences_kind_check;
   alter table public.user_reminder_preferences add constraint user_reminder_preferences_kind_check
       check (notification_type_code in ('passport_expiry', 'document_expiry', 'payment_due', 'ticketing_deadline',
                                         'quotation_expiry', 'hotel_deadline'));

   CREATE OR REPLACE FUNCTION app.reminders_due()
    RETURNS TABLE(tenant_id uuid, kind text, entity_type text, entity_id uuid, window_key text, title text, body text, owner_ids uuid[], branch_id uuid, department_id uuid)
    LANGUAGE sql
    STABLE SECURITY DEFINER
    SET search_path TO ''
   AS $function$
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
       -- One reminder per booking item, sort of deadline and moment, however many stays share it. The window key names the
       -- stays it told about, so a stay that gets the same deadline afterwards is told in a reminder of its own, and a stay
       -- that leaves does not repeat the rest. The log's index holds about 2,700 bytes a row and an id takes 37, so one
       -- reminder names 40 stays at most and a larger group gets several.
       select i.tenant_id, 'hotel_deadline', 'booking_item', i.id,
              g.told_window || g.stays,
              case g.deadline when 'option' then 'Hotel option running out' else 'Free cancellation ending' end,
              'Booking ' || i.booking_reference || ', ' || g.hotels
                  || case g.deadline when 'option' then ': the rooms are not confirmed and the option ends '
                                     else ': free cancellation ends ' end
                  || to_char(g.due_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.',
              array[i.owner_user_id], i.branch_id, i.department_id
       from (
           select n.tenant_id, n.booking_item_id, n.deadline, n.due_at, n.told_window,
                  string_agg(distinct n.hotel_name, ', ' order by n.hotel_name) as hotels,
                  string_agg(n.id::text, ',' order by n.id) as stays
           from (
               select h.tenant_id, h.booking_item_id, h.id, h.hotel_name, d.deadline, d.due_at, w.told_window,
                      (row_number() over (partition by h.tenant_id, h.booking_item_id, d.deadline, d.due_at order by h.hotel_name, h.id) - 1) / 40 as part
               from public.booking_item_hotel_stays h
               cross join lateral (values ('option', case when h.confirmation_number is null then h.option_expires_at end),
                                          ('cancellation', h.free_cancellation_ends_at)) as d(deadline, due_at)
               cross join lateral (
                   select d.deadline || '/' || extract(epoch from d.due_at)::bigint || '/'
                              || case when d.due_at <= now() + interval '24 hours' then 24 else 48 end || '/' as told_window
               ) w
               where h.is_active and d.due_at > now() and d.due_at <= now() + interval '48 hours'
                 and not exists (
                     select 1 from public.reminder_log l
                     where l.tenant_id = h.tenant_id and l.notification_type_code = 'hotel_deadline'
                       and l.entity_type = 'booking_item' and l.entity_id = h.booking_item_id
                       and starts_with(l.window_key, w.told_window) and strpos(l.window_key, h.id::text) > 0)
           ) n
           group by n.tenant_id, n.booking_item_id, n.deadline, n.due_at, n.told_window, n.part
       ) g
       join open_item i on i.id = g.booking_item_id and i.tenant_id = g.tenant_id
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
   $function$;

   CREATE OR REPLACE FUNCTION app.staff_agenda(p_from date, p_to date)
    RETURNS TABLE(agenda_on date, starts_at timestamp with time zone, kind text, title text, reference text, entity_type text, entity_id uuid, booking_id uuid, amount numeric, currency_code text, open_checks integer)
    LANGUAGE plpgsql
    STABLE
    SET search_path TO ''
   AS $function$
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
                      (select count(*)::integer from app.booking_departure_checklist(b.id) c
                       -- A line the reader may not see is not called open, as the light and the checklist do.
                       where not c.is_ok and c.reason_code is distinct from 'not_visible') end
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
           select distinct null::date, d.due_at, d.kind, h.hotel_name, i.booking_reference, 'booking', i.booking_id, i.booking_id,
                  null::numeric, null::text, null::integer
           from public.booking_item_hotel_stays h
           join live_item i on i.id = h.booking_item_id
           cross join lateral (values
               ('hotel_option_deadline', case when h.confirmation_number is null then h.option_expires_at end),
               ('hotel_cancellation_deadline', h.free_cancellation_ends_at)) as d(kind, due_at)
           where h.is_active and d.due_at >= v_lo and d.due_at < v_hi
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
   $function$;
   ```

   The resulting file's Git blob is 931819229639279654ba33eb618f575267c6e8ad.

5. Check whether `supabase/migrations/20261227110000_booking_readiness.sql` contains `-- Booking readiness: one word per booking for a page of bookings, read from the departure checklist,`; if so record Already Applied when its Git blob is 9449eab914f9efac714e92532c7167742aab49d4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the readiness migration: one home for the departure rules), and change nothing else:

   ```text
   -- Booking readiness: one word per booking for a page of bookings, read from the departure checklist,
   -- so the light in the list and the list on the booking can never disagree.
   -- The checklist rules move into one function that reads several bookings at once; the checklist of one booking
   -- keeps its name, its columns, its order and its two refusals, and now asks that function.
   -- Forward only: four read functions, two public wrappers and one replaced read function. Nothing is stored or sent.

   -- The first and the last day of each booking's trip that anything in its file states: its own days and its live flights and
   -- hotels. The checklist and the light both ask here, so a trip is never over for the one and still running for the other.
   -- A booking without a day of its own starts on its first flight or hotel day: staff give those days line by line, and no
   -- screen can add the booking's own day later. A flight lasts until it lands, where the file states that. A booking the caller
   -- may not see gives no row. A booking is over when it is archived, closed in any way, or past its last day.
   create function app.bookings_trip_days(p_booking_ids uuid[])
   returns table(booking_id uuid, starts_on date, returns_on date, is_over boolean)
   language sql
   stable
   set search_path to ''
   as $function$
       select b.id, coalesce(b.travel_start_date, line.first_day), greatest(b.travel_start_date, b.travel_end_date, line.last_day),
              b.is_archived or b.booking_status_code in ('cancelled', 'completed', 'void', 'refunded')
              or coalesce(greatest(b.travel_start_date, b.travel_end_date, line.last_day) < (now() at time zone 'Africa/Cairo')::date, false)
       from public.bookings b
       left join lateral (
           select min(d.first_day) as first_day, max(d.last_day) as last_day
           from public.booking_items i
           cross join lateral (
               select (s.departs_at at time zone 'Africa/Cairo')::date as first_day,
                      (coalesce(s.arrives_at, s.departs_at) at time zone 'Africa/Cairo')::date as last_day
               from public.booking_item_flight_segments s where s.booking_item_id = i.id and s.is_active
               union all
               select h.check_in_on, h.check_out_on
               from public.booking_item_hotel_stays h where h.booking_item_id = i.id and h.is_active
           ) d
           where i.booking_id = b.id and i.tenant_id = b.tenant_id and not i.is_archived
             and i.base_status_code not in ('cancelled', 'no_show')
       ) line on true
       where b.id = any (p_booking_ids) and b.tenant_id = app.current_tenant_id();
   $function$;

   -- The departure checklist of several bookings in one read. The rules live here only; app.booking_departure_checklist asks
   -- it for one booking and app.bookings_readiness for a page of them. A booking the caller may not see gives no line.
   create function app.bookings_departure_lines(p_booking_ids uuid[])
   returns table(booking_id uuid, line_no bigint, check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid,
                 passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)
   language plpgsql
   stable
   set search_path to ''
   as $function$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_bookings uuid[];
       v_items uuid[];
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       select coalesce(array_agg(b.id), '{}') into v_bookings
       from public.bookings b
       where b.id = any (p_booking_ids) and b.tenant_id = v_tenant;

       select coalesce(array_agg(i.id), '{}') into v_items
       from public.booking_items i
       where i.booking_id = any (v_bookings) and i.tenant_id = v_tenant and not i.is_archived
         and i.base_status_code not in ('cancelled', 'no_show');

       return query
       with item as materialized (
           select i.id, i.booking_id as trip_id, i.service_type_code as service, i.base_status_code as status, i.supplier_id
           from public.booking_items i where i.id = any (v_items)
       ),
       segment as materialized (
           select s.booking_item_id as item_id, s.passenger_id as pax_id, s.ticket_number,
                  s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code as ref,
                  s.airline_code as airline, s.flight_number as number, s.origin_airport_code || '-' || s.destination_airport_code as route,
                  s.departs_at, (s.departs_at at time zone 'Africa/Cairo')::date as departs_on
           from public.booking_item_flight_segments s where s.booking_item_id = any (v_items) and s.is_active
       ),
       stay as materialized (
           select h.booking_item_id as item_id, h.hotel_name, h.confirmation_number, h.check_in_on, h.check_out_on
           from public.booking_item_hotel_stays h where h.booking_item_id = any (v_items) and h.is_active
       ),
       application as materialized (
           select v.id, v.booking_item_id as item_id, v.passenger_id as pax_id, v.application_reference as ref, v.submitted_on, v.issued_on, v.expires_on
           from public.booking_item_visa_applications v where v.booking_item_id = any (v_items) and v.is_active
       ),
       trip as materialized (
           select b.id, y.starts_on, b.destination_country_code as destination, y.returns_on, y.is_over
           from public.bookings b
           join app.bookings_trip_days(v_bookings) y on y.booking_id = b.id
           where b.id = any (v_bookings)
       ),
       traveller as materialized (
           select i.trip_id, t.item_id, t.pax_id
           from (select ip.booking_item_id as item_id, ip.passenger_id as pax_id
                 from public.booking_item_passengers ip where ip.booking_item_id = any (v_items)
                 union
                 select s.item_id, s.pax_id from segment s where s.pax_id is not null
                 union
                 select v.item_id, v.pax_id from application v) t
           join item i on i.id = t.item_id
       ),
       unflown as (
           -- Not everybody on a flight item is on the same flights. Flights are compared one by one (airline, number, route and
           -- moment), never counted, and a flight without a name is for everybody. A traveller without any flight on the item
           -- has none, which is certain and one line, whatever the number of routes. Otherwise it may be a missing flight, a copy
           -- with a wrong time or a wish, and the file
           -- cannot tell: the line asks. It names a traveller who does not fly the route at all; where everybody flies it, but
           -- not on the same flight, it is one line for the route, however many travel.
           select distinct t.item_id, case when own.on_route then null else t.pax_id end as pax_id,
                  case when own.on_item then f.route
                       else (select string_agg(distinct s.route, ', ' order by s.route) from segment s where s.item_id = t.item_id) end as route,
                  case when own.on_item then 'flights_differ' else 'no_segment' end as reason
           from (select distinct s.item_id, s.airline, s.number, s.route, s.departs_at from segment s) f
           join traveller t on t.item_id = f.item_id
           cross join lateral (select count(*) > 0 as on_item, coalesce(bool_or(s.route = f.route), false) as on_route,
                                      coalesce(bool_or(s.airline = f.airline and s.number = f.number and s.route = f.route
                                                       and s.departs_at = f.departs_at), false) as on_flight
                               from segment s where s.item_id = t.item_id and (s.pax_id is null or s.pax_id = t.pax_id)) own
           where not own.on_flight
       ),
       person as materialized (
           select p.id, p.full_name, p.nationality_code, p.passport_expiry_date
           from public.passengers p where p.id = any (array(select t.pax_id from traveller t))
       ),
       passport as (
           -- A passenger the caller may not open is reported as such, never as fine.
           select t.trip_id, t.pax_id, p.full_name, p.passport_expiry_date as expiry,
                  case when p.id is null then 'not_visible'
                       -- An Egyptian travelling inside Egypt needs no passport.
                       when b.destination = 'EG' and p.nationality_code = 'EG' then null
                       when p.passport_expiry_date is null then 'missing'
                       when b.returns_on is null then 'no_return_date'
                       when p.passport_expiry_date < (b.returns_on + interval '6 months')::date then 'expires_early'
                  end as reason
           from (select distinct x.trip_id, x.pax_id from traveller x) t
           join trip b on b.id = t.trip_id
           left join person p on p.id = t.pax_id
       ),
       visa as (
           -- Every passenger of a visa item, with the one live application the database allows for them.
           select i.trip_id, n.item_id, n.pax_id, p.full_name, v.ref, v.expires_on as expiry,
                  case when n.pax_id is null then 'no_passenger'
                       when v.id is null then 'no_application'
                       when v.issued_on is not null and v.expires_on < coalesce(b.starts_on, (now() at time zone 'Africa/Cairo')::date) then 'expires_before_travel'
                       when v.issued_on is not null then null
                       when v.submitted_on is not null then 'awaiting_issue'
                       else 'not_submitted'
                  end as reason
           from (select i.id as item_id, t.pax_id from item i left join traveller t on t.item_id = i.id where i.service = 'visa'
                 union
                 select a.item_id, a.pax_id from application a) n
           join item i on i.id = n.item_id
           join trip b on b.id = i.trip_id
           left join person p on p.id = n.pax_id
           left join application v on v.item_id = n.item_id and v.pax_id = n.pax_id
       ),
       invoice as materialized (
           select o.trip_id, o.cur,
                  o.total_amount - coalesce((select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount))
                                             from public.payment_allocations pa where pa.invoice_id = o.id), 0) as owed
           from (select i.id, i.booking_id as trip_id, i.currency_code as cur, i.total_amount
                 from public.invoices i
                 where i.booking_id = any (v_bookings)
                   and i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived and i.status_code not in ('draft', 'voided')
                 union
                 select i.id, bi.booking_id, i.currency_code, i.total_amount
                 from public.booking_items bi
                 join public.invoices i on i.booking_item_id = bi.id
                 where bi.booking_id = any (v_bookings)
                   and i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived and i.status_code not in ('draft', 'voided')) o
       ),
       supplier as (
           -- A hotel is named by its stay, any other service by its supplier. A confirmed hotel is only sure with the hotel's
           -- own number; one that has already begun or ended is not asked for it.
           select i.trip_id, i.id as item_id, coalesce(h.hotel_name, s.name) as named, h.check_in_on,
                  case when i.status in ('draft', 'pending') then 'not_confirmed'
                       when i.status = 'confirmed' and i.service = 'hotel' and h.confirmation_number is null then 'no_confirmation'
                  end as reason
           from item i
           left join stay h on h.item_id = i.id and i.service = 'hotel'
           left join public.suppliers s on s.id = i.supplier_id
           union all
           -- Any other confirmed service, such as a package, stays one line, and one more for each hotel in it without a number.
           -- Nobody can act on that any more once the booking is over.
           select i.trip_id, i.id, h.hotel_name, h.check_in_on, 'no_confirmation'
           from item i
           join stay h on h.item_id = i.id
           join trip b on b.id = i.trip_id and not b.is_over
           where i.service <> 'hotel' and i.status = 'confirmed' and h.confirmation_number is null
       ),
       line as (
           select x.trip_id, 1 as ord, 'passport'::text as code, x.reason, null::uuid as item_id, x.pax_id, x.full_name,
                  null::text as ref, x.expiry as d, null::numeric as amt, null::text as cur
           from passport x
           union all
           select b.id, 1, 'passport', 'no_passenger', null, null, null, null, null, null, null
           from trip b where not exists (select 1 from traveller t where t.trip_id = b.id)
           union all
           select x.trip_id, 2, 'visa', x.reason, x.item_id, x.pax_id, x.full_name, x.ref, x.expiry, null, null
           from visa x
           union all
           select i.trip_id, 3, 'ticket', case when s.ticket_number is null then 'no_ticket' end, s.item_id, s.pax_id, p.full_name,
                  s.ref, s.departs_on, null, null
           from segment s
           join item i on i.id = s.item_id
           left join person p on p.id = s.pax_id
           union all
           select i.trip_id, 3, 'ticket', 'no_segment', i.id, null, null, null, null, null, null
           from item i
           where i.service = 'flight_ticket' and not exists (select 1 from segment s where s.item_id = i.id)
           union all
           select i.trip_id, 3, 'ticket', u.reason, u.item_id, u.pax_id, p.full_name, u.route, null, null, null
           from unflown u
           join item i on i.id = u.item_id
           left join person p on p.id = u.pax_id
           union all
           select x.trip_id, 4, 'supplier', x.reason, x.item_id, null, null, x.named, x.check_in_on, null, null
           from supplier x
           union all
           select x.trip_id, 5, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
           from invoice x group by x.trip_id, x.cur
           union all
           select b.id, 5, 'balance', 'no_invoice', null, null, null, null, null, null, null
           from trip b where not exists (select 1 from invoice x where x.trip_id = b.id)
       )
       select l.trip_id, row_number() over (partition by l.trip_id
                                            order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id),
              l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
       from line l;
   end;
   $function$;

   create or replace function app.booking_departure_checklist(p_booking_id uuid)
   returns table (check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid,
                  passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)
   language plpgsql
   stable
   set search_path to ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       if not exists (select 1 from public.bookings b where b.id = p_booking_id and b.tenant_id = v_tenant) then
           raise exception 'booking is not in your tenant' using errcode = 'P0001';
       end if;
       return query
       select l.check_code, l.is_ok, l.reason_code, l.booking_item_id, l.passenger_id, l.passenger_name, l.reference,
              l.relevant_on, l.amount, l.currency_code
       from app.bookings_departure_lines(array[p_booking_id]) l
       order by l.line_no;
   end;
   $function$;

   create function app.bookings_readiness(p_booking_ids uuid[])
   returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)
   language plpgsql
   stable
   set search_path to ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       if coalesce(cardinality(p_booking_ids), 0) = 0 then
           return;
       end if;
       if cardinality(p_booking_ids) > 100 then
           raise exception 'readiness is read for at most 100 bookings at a time' using errcode = '22023';
       end if;
       return query
       with wanted as materialized (
           -- A booking the reader may not see gives no row.
           select b.id, y.starts_on as starts, y.is_over as ended
           from public.bookings b
           join app.bookings_trip_days(p_booking_ids) y on y.booking_id = b.id
           where b.tenant_id = v_tenant and b.id = any (p_booking_ids)
       ),
       found as (
           select k.booking_id as id,
                  count(*) filter (where k.is_ok is not true and k.reason_code is distinct from 'not_visible')::integer as n_open,
                  count(*) filter (where k.is_ok is not true and k.reason_code = 'not_visible')::integer as n_unseen
           from app.bookings_departure_lines(array(select w.id from wanted w where not w.ended)) k
           group by k.booking_id
       )
       select w.id,
              case when w.ended then null
                   when w.starts is null then 'no_date'
                   when f.n_open > 0 and w.starts <= v_today + 14 then 'urgent'
                   when f.n_open > 0 then 'to_do'
                   -- A line the reader may not see is never called ready.
                   when f.n_unseen > 0 then 'cannot_check'
                   else 'ready' end,
              coalesce(f.n_open, 0), coalesce(f.n_unseen, 0), w.starts
       from wanted w
       left join found f on f.id = w.id
       order by w.starts nulls last, w.id;
   end;
   $function$;

   -- The light of one booking and the lines it was counted from, in one statement: a page that shows both can never show two
   -- different moments. A booking the caller may not see gives no row.
   create function app.booking_readiness(p_booking_id uuid)
   returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)
   language sql
   stable
   set search_path to ''
   as $function$
       select r.booking_id, r.state_code, r.open_count, r.unseen_count, r.travel_on,
              (select jsonb_agg(to_jsonb(l) - 'booking_id' - 'line_no' order by l.line_no) from app.bookings_departure_lines(array[p_booking_id]) l)
       from app.bookings_readiness(array[p_booking_id]) r;
   $function$;

   comment on function app.bookings_trip_days(uuid[]) is
       'The first and last day of each visible booking''s trip, from its own days and its live flights and hotels, and whether the booking is over.';
   comment on function app.bookings_departure_lines(uuid[]) is
       'The departure checklist of several bookings in one read, the one home of its rules. A booking the caller may not see gives no line.';
   comment on function app.bookings_readiness(uuid[]) is
       'One readiness word per visible booking: ready, to_do, urgent, cannot_check, no_date, or null when the trip is over.';

   comment on function app.booking_readiness(uuid) is
       'The readiness word of one visible booking together with the checklist lines it was counted from, read at one moment. A booking that is over has no word and counts nothing; its lines are its history.';

   create function public.bookings_readiness(p_booking_ids uuid[])
   returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)
   language sql
   stable
   set search_path to ''
   as $function$
       select * from app.bookings_readiness(p_booking_ids => p_booking_ids);
   $function$;

   create function public.booking_readiness(p_booking_id uuid)
   returns table (booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)
   language sql
   stable
   set search_path to ''
   as $function$
       select * from app.booking_readiness(p_booking_id => p_booking_id);
   $function$;

   revoke all on function app.bookings_trip_days(uuid[]) from public, anon, authenticated;
   grant execute on function app.bookings_trip_days(uuid[]) to authenticated;
   revoke all on function app.bookings_departure_lines(uuid[]) from public, anon, authenticated;
   grant execute on function app.bookings_departure_lines(uuid[]) to authenticated;
   revoke all on function app.bookings_readiness(uuid[]) from public, anon, authenticated;
   revoke all on function public.bookings_readiness(uuid[]) from public, anon, authenticated;
   grant execute on function app.bookings_readiness(uuid[]) to authenticated;
   grant execute on function public.bookings_readiness(uuid[]) to authenticated;
   revoke all on function app.booking_readiness(uuid) from public, anon, authenticated;
   revoke all on function public.booking_readiness(uuid) from public, anon, authenticated;
   grant execute on function app.booking_readiness(uuid) to authenticated;
   grant execute on function public.booking_readiness(uuid) to authenticated;
   ```

   The resulting file's Git blob is 9449eab914f9efac714e92532c7167742aab49d4.

6. Check whether `supabase/migrations/20261227130000_next_follow_up_from_tasks.sql` contains `-- The next follow-up of a lead is the earliest open task on it that the reader may see.`; if so record Already Applied when its Git blob is 307339a69b04f3fe2260d1108eb6eae30ddb4424, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the follow-up migration: a view with the reader's own rights), and change nothing else:

   ```text
   -- The next follow-up of a lead is the earliest open task on it that the reader may see.
   -- The column leads.next_follow_up_at has no writer in any function or screen; it stays as it is and the screens stop reading it.
   -- One view with the reader's own rights, so the list can be filtered, sorted and paged by it. The tasks are grouped once:
   -- a date worked out lead by lead would check the reader's access again for every lead.
   -- Forward only: one view and one index.

   create index tasks_lead_due_idx on public.tasks (tenant_id, related_entity_id, due_at)
       where related_entity_type = 'lead' and not is_archived;

   create view public.leads_with_follow_up
   with (security_invoker = true)
   as
   select l.id, l.tenant_id, l.branch_id, l.department_id, l.customer_id, l.assigned_user_id,
          l.title, l.lead_status_code, l.lead_source_code, l.priority_code, l.closure_reason_code,
          l.requested_service_type_code, l.expected_value, l.customer_name_snapshot, l.customer_phone_snapshot,
          l.last_contact_at, l.created_at, l.updated_at, l.closed_at, l.is_archived, l.attribution_click_id,
          f.follow_up_due_at
   from public.leads l
   left join (
       select t.tenant_id, t.related_entity_id, min(t.due_at) as follow_up_due_at
       from public.tasks t
       where t.related_entity_type = 'lead'
         and not t.is_archived
         and t.task_status_code not in ('completed', 'cancelled')
       group by t.tenant_id, t.related_entity_id
   ) f on f.tenant_id = l.tenant_id and f.related_entity_id = l.id;

   comment on view public.leads_with_follow_up is
       'Leads as the reader may see them, with the date of the earliest open task on each among the tasks the reader may see.';

   revoke all on public.leads_with_follow_up from public, anon, authenticated;
   grant select on public.leads_with_follow_up to authenticated;
   ```

   The resulting file's Git blob is 307339a69b04f3fe2260d1108eb6eae30ddb4424.

7. Check whether `supabase/migrations/20261227131000_row_rules_are_planned_once.sql` contains `-- A row rule is planned once: each question it asks another table is planned one time, not twice at every level.`; if so record Already Applied when its Git blob is da2c3d65be7109b8d5466a383359733ad318a64d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the row rule migration: 34 rules are planned once and say the same), and change nothing else:

   ```text
   -- A row rule is planned once: each question it asks another table is planned one time, not twice at every level.
   --
   -- FOUND / MEASURED (local, f1bfe03): a rule asks another table with `exists (select 1 from t where t.id = ...)`, and that
   -- table's own rule asks the next one. For such an EXISTS PostgreSQL makes two plans, one by row and one by hash, and later
   -- keeps one (make_subplan in the PostgreSQL 17 source, subselect.c), so the work doubles with every table in the chain.
   -- Planning one read by id took 72 MB for an event, 48 MB for a document version and 24 MB for a document. The first save of
   -- a document on a new connection took 0.7 to 1.5 seconds, a connection grew to 300 to 430 MB, and in a full browser run
   -- saves and the agenda met the 8 second limit.
   --
   -- THE SHAPE. Each of these EXISTS gets `offset 0`, as app.item_financials did in 20261206100000. It leaves out no row, so
   -- every answer stays the same; it only stops the second plan. Every lookup is by the first column of an index.
   -- The change is made from the rules as they stand and checks itself: 34 rules, each equal to its old text but for the
   -- added words, or nothing is changed.
   --
   -- DERIVED (same data): 8, 4 and 4 MB; the first save 0.06 seconds; lists of 40, 2,000 and 10,000 documents show the same
   -- rows in the same time or less. NOT CHANGED: who sees what, roles, grants, functions, and the rules on storage.objects,
   -- which ask one question each. Forward only.
   do $migration$
   declare
     v_ask constant text := '(EXISTS \( SELECT 1\s+FROM [\w.]+ \w+\s+WHERE \((?:[^()]|\([^()]*\))*\))\)';
     v_path text := current_setting('search_path');
     v_rule record;
     v_text text[];
     v_old text[];
     v_done int := 0;
   begin
     -- With an empty path every table in a rule's text carries its schema.
     perform set_config('search_path', '', true);
     for v_rule in
       select p.oid, p.polname, c.oid::regclass as tbl
         from pg_policy p join pg_class c on c.oid = p.polrelid
        where c.relnamespace = 'public'::regnamespace
          and concat(pg_get_expr(p.polqual, p.polrelid), pg_get_expr(p.polwithcheck, p.polrelid)) like '%EXISTS (%'
        order by c.relname, p.polname
     loop
       -- Quoted text that looks like a question is data, not a question: such a rule needs a hand-written change.
       select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
       if exists (select 1 from regexp_matches(concat_ws(' ', v_text[1], v_text[2]), '''(?:[^'']|'''')*''', 'g') q where q[1] ~ 'EXISTS|OFFSET') then
         raise exception 'the row rule % on % holds quoted text that looks like a question; nothing was changed', v_rule.polname, v_rule.tbl;
       end if;
       -- Round 1 stores the rule's own text again, because PostgreSQL writes ((a or b) or c) back as (a or b or c); round 2 adds the words.
       for v_round in 1..2 loop
         select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
         if v_round = 2 then
           v_old := v_text;
           v_text := array[regexp_replace(v_text[1], v_ask, '\1 OFFSET 0)', 'g'), regexp_replace(v_text[2], v_ask, '\1 OFFSET 0)', 'g')];
         end if;
         execute format('alter policy %I on %s', v_rule.polname, v_rule.tbl)
           || coalesce(' using (' || v_text[1] || ')', '') || coalesce(' with check (' || v_text[2] || ')', '');
       end loop;
       select array[pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)] into v_text from pg_policy where oid = v_rule.oid;
       if array[regexp_replace(v_text[1], '\s+OFFSET 0\)', ')', 'g'), regexp_replace(v_text[2], '\s+OFFSET 0\)', ')', 'g')] is distinct from v_old
          or regexp_count(concat(v_text[1], v_text[2]), 'EXISTS \(') <> regexp_count(concat(v_text[1], v_text[2]), '\sOFFSET 0\)') then
         raise exception 'the row rule % on % would change by more than offset 0; nothing was changed', v_rule.polname, v_rule.tbl;
       end if;
       v_done := v_done + 1;
     end loop;
     if v_done <> 34 then raise exception 'expected 34 row rules that ask another table, found %; nothing was changed', v_done; end if;
     perform set_config('search_path', v_path, true);
   end
   $migration$;
   ```

   The resulting file's Git blob is da2c3d65be7109b8d5466a383359733ad318a64d.

8. Check whether `supabase/tests/232_the_lead_clock_follows_branch_hours_test.sql` contains `-- pgTAP: the lead clock counts only the hours a branch is open.`; if so record Already Applied when its Git blob is e6360b4a71b99693778a832d510423f27be8dbcc, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 232: the lead clock, opening hours and days off), and change nothing else:

   ```text
   -- pgTAP: the lead clock counts only the hours a branch is open.
   --
   -- Before this change a lead that arrived at closing time was warned about after 15 minutes and moved
   -- to a colleague after 30, all through the night and on public holidays, so the morning began with
   -- leads that had changed hands while nobody was at work. The clock now counts open time only.
   --
   -- The first part reads the opening periods at fixed instants (Cairo is UTC+2 in winter, UTC+3 in
   -- summer). The second part runs the job itself, with hours placed around the current moment.
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE BUSINESS OBSERVABILITY PRIVILEGE INPUT REPLAY CONCURRENCY=N/A
   --   CONCURRENCY: one connection cannot race itself; set_branch_hours locks the branch row and the job
   --   takes an advisory lock, and both are exercised by the concurrent proof kept with the contract.
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(80);

   insert into auth.users (id, email, email_confirmed_at) values
     ('23200000-0000-0000-0000-0000000000a0','owner232@t.test',now()),
     ('23200000-0000-0000-0000-0000000000a1','emp232a@t.test',now()),
     ('23200000-0000-0000-0000-0000000000a2','emp232b@t.test',now()),
     ('23200000-0000-0000-0000-0000000000a3','mgr232@t.test',now()),
     ('23200000-0000-0000-0000-0000000000b0','owner232x@t.test',now());
   insert into public.tenants (id, name, slug, status) values
     ('23200000-0000-0000-0000-000000000001','Clock A','clock-232-a','active'),
     ('23200000-0000-0000-0000-000000000002','Clock B','clock-232-b','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t, public.subscription_plans sp
   where t.slug in ('clock-232-a','clock-232-b') and sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('23200000-0000-0000-0000-000000000011','23200000-0000-0000-0000-000000000001','A main','a-main-232'),
     ('23200000-0000-0000-0000-000000000012','23200000-0000-0000-0000-000000000001','A second','a-second-232'),
     ('23200000-0000-0000-0000-000000000021','23200000-0000-0000-0000-000000000002','B main','b-main-232');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('23200000-0000-0000-0000-000000000031','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','sales','Sales A');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('23200000-0000-0000-0000-000000000040','23200000-0000-0000-0000-000000000001','Owner A','owner232@t.test',true,'23200000-0000-0000-0000-0000000000a0'),
     ('23200000-0000-0000-0000-000000000041','23200000-0000-0000-0000-000000000001','Emp One','emp232a@t.test',true,'23200000-0000-0000-0000-0000000000a1'),
     ('23200000-0000-0000-0000-000000000042','23200000-0000-0000-0000-000000000001','Emp Two','emp232b@t.test',true,'23200000-0000-0000-0000-0000000000a2'),
     ('23200000-0000-0000-0000-000000000043','23200000-0000-0000-0000-000000000001','Manager','mgr232@t.test',true,'23200000-0000-0000-0000-0000000000a3'),
     ('23200000-0000-0000-0000-000000000050','23200000-0000-0000-0000-000000000002','Owner B','owner232x@t.test',true,'23200000-0000-0000-0000-0000000000b0');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select '23200000-0000-0000-0000-000000000001', u.id, '23200000-0000-0000-0000-000000000011', '23200000-0000-0000-0000-000000000031', true
   from public.users u where u.id in ('23200000-0000-0000-0000-000000000041','23200000-0000-0000-0000-000000000042','23200000-0000-0000-0000-000000000043');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.t::uuid, v.u::uuid, r.id, 'tenant'
   from (values
     ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000040','owner'),
     ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000041','employee'),
     ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000042','employee'),
     ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000043','branch_manager'),
     ('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000050','owner')) v(t, u, c)
   join public.roles r on r.code = v.c;
   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('23200000-0000-0000-0000-000000000061','23200000-0000-0000-0000-000000000001','person','Clock Customer');
   insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code) values
     ('23200000-0000-0000-0000-000000000071','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','23200000-0000-0000-0000-000000000031','23200000-0000-0000-0000-000000000061','direct_call','Clock lead','new');

   -- Helpers of this test only. hours(): the periods of one branch replace what was there.
   create function pg_temp.hours(p_branch uuid, p_rows text) returns void language sql as $$
     delete from public.branch_business_hours where branch_id = p_branch;
     insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
     select b.tenant_id, b.id, split_part(r, ' ', 1)::smallint, split_part(r, ' ', 2)::time, split_part(r, ' ', 3)::time, false
     from public.branches b, unnest(string_to_array(p_rows, ',')) r where b.id = p_branch;
   $$;
   create function pg_temp.open_of(p_from text, p_to text) returns tstzmultirange language sql as $$
     select app.branch_open_periods('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',
                                    p_from::timestamptz, p_to::timestamptz);
   $$;
   create function pg_temp.open_time(p_from text, p_to text) returns interval language sql as $$
     select coalesce(sum(upper(r) - lower(r)), interval '0') from unnest(pg_temp.open_of(p_from, p_to)) r;
   $$;
   -- One period that opened p_ago before now and closes ten minutes from now.
   create function pg_temp.opened_ago(p_ago interval) returns void language sql as $$
     select pg_temp.hours('23200000-0000-0000-0000-000000000011',
       extract(dow from (now() - p_ago) at time zone 'Africa/Cairo')::int || ' '
       || ((now() - p_ago) at time zone 'Africa/Cairo')::time || ' '
       || ((now() + interval '10 minutes') at time zone 'Africa/Cairo')::time);
   $$;
   create function pg_temp.warnings() returns int language sql as $$
     select count(*)::int from public.events where event_type_code = 'lead_sla_warning'
       and entity_id = '23200000-0000-0000-0000-000000000071';
   $$;
   create function pg_temp.handler() returns uuid language sql as $$
     select assigned_user_id from public.lead_assignments
     where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
   $$;

   -- ==================== 1. The opening periods, at fixed instants =========================
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange,
     'a branch with no hours has no answer, so its clock always runs');

   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'),
     '{["2026-01-12 07:00+00","2026-01-12 15:00+00")}'::tstzmultirange, 'Monday 09:00 to 17:00 in Cairo');
   select is(pg_temp.open_of('2026-01-12 14:30+00','2026-01-13 09:00+00'),
     '{["2026-01-12 14:30+00","2026-01-12 15:00+00")}'::tstzmultirange, 'only the part after the start counts');
   select is(pg_temp.open_of('2026-01-13 00:00+00','2026-01-14 00:00+00'), '{}'::tstzmultirange,
     'a day without a period is closed, not unknown');
   select is(pg_temp.open_of('2026-01-12 10:00+00','2026-01-12 09:00+00'), '{}'::tstzmultirange,
     'an end before the start gives no time and no error');
   select is(app.branch_open_periods('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000011',
     '2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange, 'another company never reads these hours');
   select is(app.branch_open_periods('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000012',
     '2026-01-12 00:00+00','2026-01-13 00:00+00'), null::tstzmultirange, 'nor does another branch');

   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 13:00,1 16:00 21:00');
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'),
     '{["2026-01-12 07:00+00","2026-01-12 11:00+00"),["2026-01-12 14:00+00","2026-01-12 19:00+00")}'::tstzmultirange,
     'two periods in one day, with the break left out');

   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 20:00 02:00');
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'),
     '{["2026-01-12 18:00+00","2026-01-13 00:00+00")}'::tstzmultirange, 'a period past midnight ends the next day');
   select is(pg_temp.open_of('2026-01-12 22:30+00','2026-01-14 00:00+00'),
     '{["2026-01-12 22:30+00","2026-01-13 00:00+00")}'::tstzmultirange, '...and is still found when we start after midnight');

   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 00:00 00:00');
   select is(pg_temp.open_time('2026-01-11 00:00+00','2026-01-14 00:00+00'), interval '24 hours', 'the same time twice is a full day');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','0 00:00 00:00,1 00:00 00:00,2 00:00 00:00');
   select is(pg_temp.open_of('2026-01-11 10:00+00','2026-01-13 10:00+00'),
     '{["2026-01-11 10:00+00","2026-01-13 10:00+00")}'::tstzmultirange, 'days that touch become one period, counted once');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00,1 12:00 18:00');
   select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-13 00:00+00'), interval '9 hours', 'periods that overlap are counted once');

   -- A branch whose only rows say closed is closed, not without hours.
   delete from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011';
   insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, is_closed) values
     ('23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',1,true);
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a branch marked closed is closed, not always open');

   -- Days off.
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
   insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000002', null, 'B day off', '2026-01-12', false),
     ('23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000012', 'Second branch off', '2026-01-12', false),
     ('23200000-0000-0000-0000-000000000001', null, 'Old day, once', '2020-01-12', false);
   select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-13 00:00+00'), interval '8 hours',
     'a day off of another company, of another branch, or of another year changes nothing');
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000081','23200000-0000-0000-0000-000000000001', null, 'Company off', '2026-01-12', false);
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a company day off closes the branch');
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000081';
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000082','23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000011', 'Branch off', '2026-01-12', false);
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a day off of this branch closes it');
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000082';
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000083','23200000-0000-0000-0000-000000000001', null, 'Every year', '2019-01-12', true);
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-13 00:00+00'), '{}'::tstzmultirange, 'a yearly day off closes it every year');
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000083';

   -- A period from Monday 22:00 to Tuesday 03:00, with the holiday on either side of midnight.
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 22:00 03:00');
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000082','23200000-0000-0000-0000-000000000001', '23200000-0000-0000-0000-000000000011', 'Tuesday off', '2026-01-13', false);
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'),
     '{["2026-01-12 20:00+00","2026-01-12 22:00+00")}'::tstzmultirange, 'a holiday ends the period that began the evening before');
   update public.holidays set holiday_date = '2020-01-13', is_recurring = true where id = '23200000-0000-0000-0000-000000000082';
   select is(pg_temp.open_time('2026-01-12 00:00+00','2026-01-14 00:00+00'), interval '2 hours', '...a yearly one as well');
   update public.holidays set holiday_date = '2026-01-12', is_recurring = false where id = '23200000-0000-0000-0000-000000000082';
   select is(pg_temp.open_of('2026-01-12 00:00+00','2026-01-14 00:00+00'), '{}'::tstzmultirange, 'and no period opens on a holiday, not even its part after midnight');
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000082';

   -- The two nights on which Cairo changes its clock.
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:30 01:10');
   select lives_ok($$select pg_temp.open_of('2026-04-23 12:00+00','2026-04-25 00:00+00')$$,
     'a short period that starts inside the hour that spring skips raises no error');
   select is(pg_temp.open_time('2026-04-23 12:00+00','2026-04-25 00:00+00'), interval '10 minutes', '...and only its real minutes count');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:10 00:50');
   select is(pg_temp.open_time('2026-04-23 12:00+00','2026-04-25 00:00+00'), interval '0', 'a period wholly inside the skipped hour gives no time');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:30 02:00');
   select is(pg_temp.open_of('2026-04-23 12:00+00','2026-04-25 00:00+00'),
     '{["2026-04-23 22:00+00","2026-04-23 23:00+00")}'::tstzmultirange, 'a longer one starts when the clock has jumped');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','4 23:15 23:45');
   select is(pg_temp.open_of('2026-10-28 12:00+00','2026-10-31 00:00+00'),
     '{["2026-10-29 20:15+00","2026-10-29 20:45+00"),["2026-10-29 21:15+00","2026-10-29 21:45+00")}'::tstzmultirange,
     'a period inside the hour that autumn shows twice counts both times');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','5 00:00 00:00');
   select is(pg_temp.open_time('2026-04-23 00:00+00','2026-04-26 00:00+00'), interval '23 hours', 'the spring day has 23 hours');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','4 00:00 00:00');
   select is(pg_temp.open_time('2026-10-28 00:00+00','2026-10-31 00:00+00'), interval '25 hours', 'the autumn day has 25 hours');
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
   select is(pg_temp.open_of('2026-07-06 00:00+00','2026-07-07 00:00+00'),
     '{["2026-07-06 06:00+00","2026-07-06 14:00+00")}'::tstzmultirange, 'in summer 09:00 in Cairo is 06:00 UTC');

   -- ==================== 2. The job itself ==================================================
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);
   select lives_ok($$select app.assign_lead('23200000-0000-0000-0000-000000000071','23200000-0000-0000-0000-000000000041','initial')$$,
     'fixture: the manager assigns the lead');
   reset role; select set_config('request.jwt.claims', null, true);
   -- The assignment is three hours old. History is immutable by trigger, so only this fixture lifts it.
   set constraints all immediate;
   alter table public.lead_assignments disable trigger lead_assignments_immutable;
   update public.lead_assignments set assigned_at = now() - interval '3 hours'
   where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
   set constraints all immediate;
   alter table public.lead_assignments enable trigger lead_assignments_immutable;
   set constraints all deferred;
   delete from public.holidays where tenant_id = '23200000-0000-0000-0000-000000000001';

   select pg_temp.opened_ago(interval '10 minutes');
   select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'three hours old, but open for ten minutes: nothing is due');
   select is(pg_temp.warnings(), 0, '...and no warning was written');

   select pg_temp.opened_ago(interval '20 minutes');
   select is((select string_agg(s.action, ',') from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 'warned', 'open for twenty minutes: the warning is due');
   select is(pg_temp.warnings(), 1, '...and it is written once');
   select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'the same moment again: not warned twice, not moved');
   select is(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...the handler is unchanged');

   -- Closed now: a company day off today, while every day is open all day.
   select pg_temp.hours('23200000-0000-0000-0000-000000000011',
     '0 00:00 00:00,1 00:00 00:00,2 00:00 00:00,3 00:00 00:00,4 00:00 00:00,5 00:00 00:00,6 00:00 00:00');
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000084','23200000-0000-0000-0000-000000000001', null, 'Today off',
      (now() at time zone 'Africa/Cairo')::date, false);
   select is((select count(*)::int from app.process_lead_sla(interval '0 seconds', interval '0 seconds') s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0,
     'a warned lead is never moved while the branch is closed, however long it has waited');
   select is(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...the handler is unchanged');
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000084';

   select pg_temp.opened_ago(interval '40 minutes');
   select is((select string_agg(s.action, ',') from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 'reassigned', 'open again for forty minutes: the lead moves');
   select isnt(pg_temp.handler(), '23200000-0000-0000-0000-000000000041'::uuid, '...to another handler');

   -- An assignment stamped later than now (a clock that was set back) is new, not an error.
   set constraints all immediate;
   alter table public.lead_assignments disable trigger lead_assignments_immutable;
   update public.lead_assignments set assigned_at = now() + interval '1 hour'
   where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
   select is((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071'), 0, 'an assignment stamped in the future is treated as new');
   update public.lead_assignments set assigned_at = now() - interval '3 hours'
   where lead_id = '23200000-0000-0000-0000-000000000071' and is_current;
   set constraints all immediate;
   alter table public.lead_assignments enable trigger lead_assignments_immutable;
   set constraints all deferred;

   -- No hours at all: today's behaviour stays.
   delete from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011';
   select ok((select count(*)::int from app.process_lead_sla() s where s.lead_id = '23200000-0000-0000-0000-000000000071') = 1, 'a branch with no hours keeps a clock that always runs');

   -- ==================== 3. Who may change the hours, and with what =========================
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$, '42501', null,
     'an employee cannot set the hours');
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal1"}', true);
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$, '42501', null,
     'nor can an owner without the second sign-in step');
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
   select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011',
     '[{"day":1,"opens":"09:00","closes":"13:00"},{"day":1,"opens":"16:00","closes":"21:00"},{"day":1,"opens":"09:00","closes":"13:00"}]'), 2,
     'an owner sets two periods; the one sent twice is kept once');
   select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"02:00"}]'), 1,
     'a second save replaces the whole set');
   select results_eq($$select day_of_week::int, opens_at, closes_at from public.branch_business_hours
     where branch_id = '23200000-0000-0000-0000-000000000011'$$,
     $$values (2, '10:00'::time, '02:00'::time)$$, '...only the new period is left');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000021','[]')$$, '42501', 'branch is not in your tenant',
     'a branch of another company is refused');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":7,"opens":"09:00","closes":"13:00"}]')$$,
     '22023', null, 'day 7 is refused');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"9:00","closes":"24:00"}]')$$,
     '22023', null, 'a time that is not HH:MM is refused');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"09:00:60","closes":"13:00"}]')$$,
     '22023', null, 'nor are 60 seconds a time');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":1,"opens":"09:00"}]')$$,
     '22023', null, 'a period without an end is refused');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','{"day":1}')$$,
     '22023', null, 'something that is not a list is refused');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011',
     (select jsonb_agg(jsonb_build_object('day',1,'opens','09:00','closes','10:00')) from generate_series(1,29)))$$,
     '22023', null, 'more than 28 periods are refused');
   select is((select count(*)::int from public.branch_business_hours where branch_id = '23200000-0000-0000-0000-000000000011'), 1,
     'a refused save leaves the saved hours as they were');
   select is(public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]'), 0, 'an empty list clears the hours');

   -- Days off are removed by the same people.
   reset role; select set_config('request.jwt.claims', null, true);
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000085','23200000-0000-0000-0000-000000000001', null, 'To remove', '2026-01-07', true);
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', null, 'an employee cannot remove a day off');
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000b0","aal":"aal2"}', true);
   select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', 'holiday is not in your tenant',
     'nor can the owner of another company');
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal1"}', true);
   select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000085')$$, '42501', 'multi-factor authentication required for this role',
     'an owner without the second sign-in step cannot remove it');
   select is((select count(*) from public.holidays where id = '23200000-0000-0000-0000-000000000085'), 1::bigint, 'and the day off is still there');
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
   select is(public.remove_holiday('23200000-0000-0000-0000-000000000085'), '23200000-0000-0000-0000-000000000085'::uuid, 'an owner removes it');
   reset role; select set_config('request.jwt.claims', null, true);

   -- History names who changed the hours or a holiday, once for each change, with what stood before and after.
   create function pg_temp.told(p_type text) returns text language sql as $$
     select string_agg(concat_ws(' ', e.entity_type, u.full_name, coalesce(e.payload->'previous', 'null'::jsonb)::text, '>', coalesce(e.payload->'current', 'null'::jsonb)::text), ' | ' order by e.seq)
     from public.events e left join public.users u on u.id = e.actor_user_id
     where e.event_type_code = p_type and e.seq > current_setting('t232.seq')::bigint $$;
   create function pg_temp.mark() returns text language sql as $$
     select set_config('t232.seq', (select max(seq) from public.events)::text, true) $$;
   create function pg_temp.as_owner() returns text language sql as $$
     select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true) $$;
   delete from public.holidays where tenant_id = '23200000-0000-0000-0000-000000000001';
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 13:00,1 14:00 18:00,2 10:00 12:00');
   select pg_temp.mark(); select pg_temp.as_owner(); set local role authenticated;
   select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"12:00"},{"day":3,"opens":"22:00","closes":"02:00"}]');
   reset role;
   select is(pg_temp.told('branch_hours_changed'),
     'branch Owner A {"day_1": "09:00-13:00, 14:00-18:00", "day_2": "10:00-12:00"} > {"day_2": "10:00-12:00", "day_3": "22:00-02:00"}',
     'one save of the hours is one entry, with the person and every day before and after');
   select pg_temp.mark(); set local role authenticated;
   select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":3,"opens":"22:00","closes":"02:00"},{"day":2,"opens":"10:00","closes":"12:00"}]');
   reset role;
   select is(pg_temp.told('branch_hours_changed'), null, 'saving the same hours again records nothing');
   set local role authenticated;
   insert into public.branch_business_hours (id, tenant_id, branch_id, day_of_week, opens_at, closes_at) values
     ('23200000-0000-0000-0000-000000000091','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011',4,'09:00','17:00');
   update public.branch_business_hours set is_closed = true where id = '23200000-0000-0000-0000-000000000091';
   update public.branch_business_hours set notes = 'Stocktaking' where id = '23200000-0000-0000-0000-000000000091';
   reset role;
   select is(pg_temp.told('branch_hours_changed'),
     'branch Owner A {} > {"day_4": "09:00-17:00"} | branch Owner A {"day_4": "09:00-17:00"} > {"day_4": "-"}',
     'a period written directly is recorded too, and a note alone is not a change of hours');
   select pg_temp.mark(); set local role authenticated;
   update public.branch_business_hours set is_closed = false where id = '23200000-0000-0000-0000-000000000091';
   update public.branch_business_hours set opens_at = '09:00:30' where id = '23200000-0000-0000-0000-000000000091';
   update public.branch_business_hours set branch_id = '23200000-0000-0000-0000-000000000012' where id = '23200000-0000-0000-0000-000000000091';
   reset role;
   select is(pg_temp.told('branch_hours_changed'),
     'branch Owner A {"day_4": "-"} > {"day_4": "09:00-17:00"} | branch Owner A {"day_4": "09:00-17:00"} > {"day_4": "09:00:30-17:00"} | branch Owner A {"day_4": "09:00:30-17:00"} > {} | branch Owner A {} > {"day_4": "09:00:30-17:00"}',
     'a change of seconds is recorded, and a period moved to another branch leaves the one and joins the other');
   select is((select string_agg(right(e.entity_id::text, 2), ' ' order by e.seq) from public.events e
     where e.event_type_code = 'branch_hours_changed' and e.seq > current_setting('t232.seq')::bigint), '11 11 11 12', '...each entry on its own branch');
   select pg_temp.mark(); set local role authenticated;
   select is(public.set_branch_hours('23200000-0000-0000-0000-000000000012','[{"day":4,"opens":"09:00:30","closes":"17:00:00"}]'), 1, 'a time may carry its seconds');
   reset role;
   select is(pg_temp.told('branch_hours_changed'), null, '...and saving the same hours again records nothing');
   select pg_temp.mark(); set local role authenticated;
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000087','23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', true),
     ('23200000-0000-0000-0000-000000000088','23200000-0000-0000-0000-000000000001','23200000-0000-0000-0000-000000000011','Move','2026-02-01',false);
   reset role;
   select is(pg_temp.told('holiday_changed'),
     'tenant Owner A null > {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-07", "is_recurring": true} | branch Owner A null > {"name": "Move", "branch_id": "23200000-0000-0000-0000-000000000011", "holiday_date": "2026-02-01", "is_recurring": false}',
     'an added holiday is recorded on the company, or on the one branch it is for');
   set local role authenticated;
   select throws_ok($$insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', false)$$, '23505', null, 'the same company holiday is never kept twice');
   select pg_temp.mark();
   insert into public.holidays (tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000001', null, 'Feast', '2026-01-07', false)
   on conflict (tenant_id, branch_id, name, holiday_date) do update set is_recurring = excluded.is_recurring;
   reset role;
   select is((select count(*)::text || ' ' || bool_or(is_recurring)::text from public.holidays where name = 'Feast'), '1 false', 'added again as once only, it is the same holiday and no longer yearly');
   select matches(pg_temp.told('holiday_changed'), '"is_recurring": true} > .*"is_recurring": false}', '...and History says so');
   update public.holidays set is_recurring = true where id = '23200000-0000-0000-0000-000000000087';
   select pg_temp.mark(); set local role authenticated;
   update public.holidays set holiday_date = '2026-01-08' where id = '23200000-0000-0000-0000-000000000087';
   update public.holidays set description = 'Moved by a day' where id = '23200000-0000-0000-0000-000000000087';
   select public.remove_holiday('23200000-0000-0000-0000-000000000087');
   reset role;
   select is(pg_temp.told('holiday_changed'),
     'tenant Owner A {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-07", "is_recurring": true} > {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-08", "is_recurring": true} | tenant Owner A {"name": "Feast", "branch_id": null, "holiday_date": "2026-01-08", "is_recurring": true} > null',
     'a moved and a removed holiday are recorded, and a description alone is not');
   select pg_temp.mark(); select set_config('request.jwt.claims', null, true);
   delete from public.holidays where id = '23200000-0000-0000-0000-000000000088';
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
   select is(concat(pg_temp.told('holiday_changed'), pg_temp.told('branch_hours_changed')), '', 'the platform''s own upkeep names nobody and records nothing');
   select ok(not has_function_privilege('authenticated','app.branch_hours_by_day(uuid)','execute')
         and not has_function_privilege('authenticated','app.branch_period_text(boolean, time, time)','execute')
         and not has_function_privilege('authenticated','app.emit_branch_hours_change()','execute')
         and not has_function_privilege('authenticated','app.emit_holiday_change()','execute'),
     'nobody signed in calls the recorders themselves');

   -- A company whose subscription has ended reads its hours and changes nothing, also when only clearing.
   insert into public.holidays (id, tenant_id, branch_id, name, holiday_date, is_recurring) values
     ('23200000-0000-0000-0000-000000000086','23200000-0000-0000-0000-000000000001', null, 'Kept', '2026-01-07', true);
   select pg_temp.hours('23200000-0000-0000-0000-000000000011','1 09:00 17:00');
   update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = '23200000-0000-0000-0000-000000000001';
   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"23200000-0000-0000-0000-0000000000a0","aal":"aal2"}', true);
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[{"day":2,"opens":"10:00","closes":"12:00"}]')$$,
     '42501', null, 'a suspended company cannot change its hours');
   select throws_ok($$select public.set_branch_hours('23200000-0000-0000-0000-000000000011','[]')$$,
     '42501', null, '...nor clear them');
   select throws_ok($$select public.remove_holiday('23200000-0000-0000-0000-000000000086')$$,
     '42501', null, '...nor remove a day off');
   reset role; select set_config('request.jwt.claims', null, true);
   select pg_temp.hours('23200000-0000-0000-0000-000000000021','1 09:00 17:00');
   select throws_ok($$insert into public.branch_business_hours (tenant_id, branch_id, day_of_week, opens_at, closes_at, is_closed)
     values ('23200000-0000-0000-0000-000000000002','23200000-0000-0000-0000-000000000021', 9, '09:00','10:00', false)$$,
     '23514', null, 'the table itself refuses a day that does not exist');

   select ok(has_function_privilege('authenticated','public.set_branch_hours(uuid,jsonb)','execute')
         and has_function_privilege('authenticated','public.remove_holiday(uuid)','execute')
         and not has_function_privilege('anon','public.set_branch_hours(uuid,jsonb)','execute')
         and not has_function_privilege('anon','public.remove_holiday(uuid)','execute')
         and not has_function_privilege('authenticated','app.branch_open_periods(uuid,uuid,timestamptz,timestamptz)','execute')
         and not has_function_privilege('authenticated','app.process_lead_sla(interval,interval)','execute'),
     'signed-in people reach the two saves only; the clock and the job stay on the server');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is e6360b4a71b99693778a832d510423f27be8dbcc.

9. Check whether `supabase/tests/233_hotel_deadlines_are_reminded_and_on_the_agenda_test.sql` contains `-- V1 step 2, part b: a hotel option that runs out and a free cancellation that ends are kept on the stay, staff are`; if so record Already Applied when its Git blob is 99dd59276a36a97b0fad703a268fbe022b9eda78, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 233: hotel deadlines), and change nothing else:

   ```text
   -- V1 step 2, part b: a hotel option that runs out and a free cancellation that ends are kept on the stay, staff are
   -- reminded once 48 hours and once 24 hours before, and both stand on the agenda.
   -- FOUND (main ac454eb): booking_item_hotel_stays holds no deadline, so a room is lost or charged with no warning.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(62);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.u(p text) returns uuid language sql immutable as $$
     select ('c2330000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
   $$;
   create function pg_temp.d(n integer) returns date language sql stable as $$
     select (now() at time zone 'Africa/Cairo')::date + n;
   $$;
   -- The instant n hours from now.
   create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
     select now() + n * interval '1 hour';
   $$;
   -- What is due for one booking item, the instant in the window key written as T and the stays it names left out.
   create function pg_temp.due(p text) returns text language sql as $$
     select string_agg(r.kind || ':' || regexp_replace(regexp_replace(r.window_key, '/\d{9,}/', '/T/'), '/[0-9a-f-]{36}(,[0-9a-f-]{36})*$', ''), ' | ' order by r.window_key)
     from app.reminders_due() r where r.entity_id = pg_temp.u(p);
   $$;
   create function pg_temp.told(p text) returns text language sql as $$
     select string_agg(x.full_name || 'x' || x.n, ',' order by x.full_name)
     from (select u.full_name, count(*) as n from public.notifications n join public.users u on u.id = n.target_user_id
           where n.related_entity_id = pg_temp.u(p) group by u.full_name) x;
   $$;
   -- The hotel deadlines the caller sees on the agenda, both days included.
   create function pg_temp.agenda(p_from integer, p_to integer) returns text language sql as $$
     select string_agg(a.kind || ' ' || a.title || ' ' || a.reference, ' | ' order by a.kind, a.title)
     from app.staff_agenda(pg_temp.d(p_from), pg_temp.d(p_to)) a where a.kind like 'hotel%deadline';
   $$;

   insert into auth.users (id, email) values
     (pg_temp.u('a1'),'mgr233@example.com'), (pg_temp.u('a2'),'emp233@example.com'), (pg_temp.u('b1'),'rival233@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.u('1'),'Hotel Travel','hotel-travel-233','active','EGP'),
     (pg_temp.u('2'),'Rival Travel','rival-travel-233','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
     (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr233@example.com',true,pg_temp.u('a1')),
     (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp233@example.com',true,pg_temp.u('a2')),
     (pg_temp.u('13'),pg_temp.u('1'),'Left','left233@example.com',false,null),
     (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival233@example.com',true,pg_temp.u('b1'));
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('2'),pg_temp.u('21'),pg_temp.u('b02'),pg_temp.u('c02'),true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
                (pg_temp.u('2'),pg_temp.u('21'),'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
     (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Private Customer'),
     (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer');
   -- f1 open, f2 archived later, f3 cancelled later, f9 the rival's.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date) values
     (pg_temp.u('f1'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B1','R233-1',pg_temp.u('12'),pg_temp.d(10)),
     (pg_temp.u('f2'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B2','R233-2',pg_temp.u('12'),pg_temp.d(10)),
     (pg_temp.u('f3'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B3','R233-3',pg_temp.u('12'),pg_temp.d(10)),
     (pg_temp.u('f9'),pg_temp.u('2'),pg_temp.u('b02'),pg_temp.u('c02'),pg_temp.u('d2'),'confirmed','B9','R233-9',pg_temp.u('21'),pg_temp.d(10));
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), 'hotel', 'confirmed', 'EGP', pg_temp.u(v.ow), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('401','f1','12'), ('402','f1','12'), ('403','f1','12'), ('404','f1','12'), ('405','f1','12'), ('406','f1','12'), ('407','f1','12'),
                ('408','f2','12'), ('409','f1','12'), ('410','f1','12'), ('411','f1','12'), ('412','f1','13'), ('413','f3','12')) as v(id, bk, ow);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   values (pg_temp.u('499'), pg_temp.u('2'), pg_temp.u('f9'), 'hotel', 'confirmed', 'EGP', pg_temp.u('21'), pg_temp.u('b02'), pg_temp.u('c02'));

   -- option and cancel are hours from now; the number is the supplier's confirmation.
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number, option_expires_at, free_cancellation_ends_at)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.item), v.hotel, pg_temp.d(10), pg_temp.d(12), v.num, pg_temp.h(v.opt), pg_temp.h(v.can)
   from (values ('601','1','401','Alpha',  null, 30::numeric, null::numeric),
                ('602','1','402','Beta',   null,  5,  null),
                ('603','1','403','Gamma',  'C1',  5,  null),
                ('604','1','404','Delta',  'C2',  null, 30),
                ('605','1','405','Nile A', null, 30,  null),
                ('606','1','405','Nile B', null, 30,  null),
                ('607','1','406','Removed',null, 30,  30),
                ('608','1','407','Dropped',null, 30,  30),
                ('609','1','408','Shelved',null, 30,  30),
                ('610','1','409','Past',   null, -1,  49),
                ('611','1','410','Both',   null,  5,  30),
                ('612','1','411','First',  null,  5,  null),
                ('613','1','411','Second', null, 30,  null),
                ('614','1','412','Orphan', null, 30,  null),
                ('615','1','413','Called off', null, 30, 30),
                ('699','2','499','Rival Inn', null, 30, 30)) as v(id, t, item, hotel, num, opt, can);
   update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('607');
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('407');
   update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('f2');
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f3');

   -- 1 the stay keeps both deadlines, and neither can fall after the guests arrive
   select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name = 'booking_item_hotel_stays'
              and column_name in ('option_expires_at','free_cancellation_ends_at') and data_type = 'timestamp with time zone' and is_nullable = 'YES'), 2,
             'a stay keeps an option end and a free cancellation end, both optional');
   select lives_ok($q$ update public.booking_item_hotel_stays set option_expires_at = (pg_temp.d(10) + time '23:59') at time zone 'Africa/Cairo',
     free_cancellation_ends_at = (pg_temp.d(10) + time '23:59') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
     'a deadline late on the day of arrival is accepted, by the Cairo date');
   select throws_ok($q$ update public.booking_item_hotel_stays set option_expires_at = (pg_temp.d(11) + time '00:00') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
     '23514', null, 'an option that ends after arrival is refused');
   select throws_ok($q$ update public.booking_item_hotel_stays set free_cancellation_ends_at = (pg_temp.d(11) + time '00:00') at time zone 'Africa/Cairo' where id = pg_temp.u('603') $q$,
     '23514', null, 'a free cancellation that ends after arrival is refused');
   select throws_ok($q$ update public.booking_item_hotel_stays set check_in_on = pg_temp.d(0), check_out_on = pg_temp.d(1) where id = pg_temp.u('604') $q$,
     '23514', null, 'an earlier arrival cannot leave a deadline behind it');

   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(5) where id = pg_temp.u('603');

   -- 2 what is due
   select is(pg_temp.due('401'), 'hotel_deadline:option/T/48', 'an unconfirmed option inside two days is due');
   select is(pg_temp.due('402'), 'hotel_deadline:option/T/24', 'an unconfirmed option inside one day is due again, as the last call');
   select is(pg_temp.due('403'), null, 'an option on confirmed rooms is not a deadline any more');
   select is(pg_temp.due('404'), 'hotel_deadline:cancellation/T/48', 'free cancellation is due for confirmed rooms too');
   select is(pg_temp.due('405'), 'hotel_deadline:option/T/48', 'two hotels of one item with one deadline are one reminder');
   select is(pg_temp.due('406'), null, 'a removed stay is not due');
   select is(pg_temp.due('407'), null, 'a cancelled item is not due');
   select is(pg_temp.due('408'), null, 'an archived booking is not due');
   select is(pg_temp.due('413'), null, 'a cancelled booking is not due');
   select is(pg_temp.due('409'), null, 'a past option and a cancellation more than two days away are not due');
   select is(pg_temp.due('410'), 'hotel_deadline:cancellation/T/48 | hotel_deadline:option/T/24', 'an option and a free cancellation are two reminders');
   select is((select count(distinct r.window_key)::int from app.reminders_due() r where r.entity_id = pg_temp.u('411')), 2,
     'two hotels with two deadlines are two reminders');
   select is((select r.title || '/' || r.body from app.reminders_due() r where r.entity_id = pg_temp.u('405')),
     'Hotel option running out/Booking R233-1, Nile A, Nile B: the rooms are not confirmed and the option ends '
     || to_char(pg_temp.h(30) at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.', 'the option reminder names the booking, the hotels and the Cairo time');
   select is((select r.title || '/' || r.body from app.reminders_due() r where r.entity_id = pg_temp.u('404')),
     'Free cancellation ending/Booking R233-1, Delta: free cancellation ends '
     || to_char(pg_temp.h(30) at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.', 'the cancellation reminder names the booking, the hotel and the Cairo time');
   select is((select count(*)::int from app.reminders_due() r where r.kind = 'hotel_deadline' and r.body like '%Private Customer%'), 0, 'no reminder carries the customer name');
   select ok((select bool_and(r.entity_type = 'booking_item' and r.branch_id = pg_temp.u('b01') and r.department_id = pg_temp.u('c01'))
              from app.reminders_due() r where r.kind = 'hotel_deadline' and r.tenant_id = pg_temp.u('1')), 'each reminder carries its item, branch and department');

   -- 3 the pass tells the right person once for each window
   select lives_ok($q$ select app.process_reminders() $q$, 'the reminder pass runs');
   select is(pg_temp.told('401'), 'Empx1', 'the owner of the item is told once');
   select is(pg_temp.told('410'), 'Empx2', 'two deadlines of one item are told as two');
   select is(pg_temp.told('412'), 'Mgrx1', 'the branch manager is told when the owner has left');
   select is(pg_temp.told('499'), 'Rivalx2', 'the other company is told about both deadlines of its own stay');
   select is((select count(*)::int from public.notifications n join public.users u on u.id = n.target_user_id
              where n.notification_type_code = 'hotel_deadline' and u.tenant_id <> n.tenant_id), 0, 'nobody is told about another company');
   select is(app.process_reminders(), 0, 'a second pass tells nobody again');
   select is(pg_temp.told('401'), 'Empx1', 'and the owner still has one notification');
   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(31) where id = pg_temp.u('601');
   select app.process_reminders();
   select is(pg_temp.told('401'), 'Empx2', 'a new option date from the hotel is a new reminder');
   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(20) where id = pg_temp.u('601');
   select app.process_reminders();
   select is(pg_temp.told('401'), 'Empx3', 'the last day is told as well');
   update public.booking_item_hotel_stays set confirmation_number = 'A-1' where id = pg_temp.u('601');
   select is(pg_temp.due('401'), null, 'once the hotel confirms, the option is no longer due');

   -- 3b a stay that gets a deadline already told about is told in a reminder of its own; the others are not repeated
   create function pg_temp.stay(p_id text, p_hotel text, p_hours numeric) returns void language sql as $$
     insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
     values (pg_temp.u(p_id), pg_temp.u('1'), pg_temp.u('414'), p_hotel, pg_temp.d(10), pg_temp.d(12), pg_temp.h(p_hours));
   $$;
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   values (pg_temp.u('414'), pg_temp.u('1'), pg_temp.u('f1'), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
   select pg_temp.stay('621', 'Oasis A', 30); select pg_temp.stay('622', 'Oasis B', 30);
   select app.process_reminders();
   select is(pg_temp.told('414'), 'Empx1', 'two hotels with one deadline are told once');
   select pg_temp.stay('623', 'Oasis C', 30);
   select is((select string_agg(split_part(r.body, ':', 1), ' | ') from app.reminders_due() r where r.entity_id = pg_temp.u('414')), 'Booking R233-1, Oasis C',
     'a hotel added later with the same deadline is due, and alone');
   select app.process_reminders();
   select is(pg_temp.told('414'), 'Empx2', 'and is told');
   select pg_temp.stay('624', 'Oasis D', 40); select app.process_reminders();
   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(30) where id = pg_temp.u('624');
   select app.process_reminders();
   select is(pg_temp.told('414'), 'Empx4', 'a hotel whose deadline moves onto that moment is told about it too');
   update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('621');
   select is(pg_temp.due('414'), null, 'a hotel that leaves does not make the others due again');
   select is(app.process_reminders(), 0, 'and nobody is told again');
   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(20) where id in (pg_temp.u('622'), pg_temp.u('623'), pg_temp.u('624'));
   select app.process_reminders();
   select is(pg_temp.told('414'), 'Empx5', 'the last day is one reminder for all of them again');
   update public.booking_item_hotel_stays set is_active = false where booking_item_id = pg_temp.u('414') and is_active;

   -- 3c the last day is told although the same deadline was told two days before
   create function pg_temp.item(p_id text) returns void language sql as $$
     insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
     values (pg_temp.u(p_id), pg_temp.u('1'), pg_temp.u('f1'), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
   $$;
   select pg_temp.item('415');
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
   values (pg_temp.u('631'), pg_temp.u('1'), pg_temp.u('415'), 'Same day', pg_temp.d(10), pg_temp.d(12), pg_temp.h(20));
   -- What the pass wrote when this very deadline was still 48 hours away; the clock of a test does not move.
   insert into public.reminder_log (tenant_id, notification_type_code, entity_type, entity_id, window_key, recipient_count)
   values (pg_temp.u('1'), 'hotel_deadline', 'booking_item', pg_temp.u('415'),
           'option/' || extract(epoch from pg_temp.h(20))::bigint || '/48/' || pg_temp.u('631'), 1);
   select is(pg_temp.due('415'), 'hotel_deadline:option/T/24', 'a deadline told at 48 hours is due again at 24');
   select app.process_reminders(); select app.process_reminders();
   select is(pg_temp.told('415'), 'Empx1', 'and is told once');
   update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('631');

   -- 3d a group larger than one row of the log's index holds is told in parts, all of it and nothing twice
   select pg_temp.item('416');
   insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
   select pg_temp.u('1'), pg_temp.u('416'), 'Tower ' || lpad(n::text, 3, '0'), pg_temp.d(10), pg_temp.d(12), pg_temp.h(30) from generate_series(1, 300) n;
   create function pg_temp.named() returns text language sql as $$
     select count(*) || ' of ' || count(distinct h.id) || ' in ' || count(distinct l.id) || ', key under 2000: ' || bool_and(octet_length(l.window_key) < 2000)
     from public.reminder_log l join public.booking_item_hotel_stays h on h.booking_item_id = l.entity_id and strpos(l.window_key, h.id::text) > 0
     where l.entity_id = pg_temp.u('416');
   $$;
   select lives_ok($q$ select app.process_reminders() $q$, 'the pass runs with 300 hotels on one deadline');
   select is(pg_temp.named(), '300 of 300 in 8, key under 2000: true', 'each of them is named in exactly one of eight reminders');
   select is(pg_temp.told('416'), 'Empx8', 'the owner is told all eight');
   select is((select count(*)::int from public.scheduled_job_findings f where f.job_name = 'process_reminders/hotel_deadline' and f.finding_type_code = 'item_failed'), 0, 'and no reminder failed');
   select is(app.process_reminders(), 0, 'a second pass tells nobody again');
   insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, option_expires_at)
   values (pg_temp.u('1'), pg_temp.u('416'), 'Tower late', pg_temp.d(10), pg_temp.d(12), pg_temp.h(30));
   select app.process_reminders();
   select is(pg_temp.told('416'), 'Empx9', 'and one added later is told alone');
   update public.booking_item_hotel_stays set is_active = false where booking_item_id = pg_temp.u('416');

   -- 4 a person can switch it off
   select ok(exists (select 1 from public.catalog_values where catalog_type_code = 'notification_type' and code = 'hotel_deadline' and is_active), 'the notification type is in the list');
   set local role authenticated;
   select pg_temp.as_user(pg_temp.u('a2'));
   select lives_ok($q$ select public.set_my_reminder_preference('hotel_deadline', false) $q$, 'a person can switch hotel reminders off');
   select throws_ok($q$ select public.set_my_reminder_preference('hotel_dead', false) $q$, '23514', null, 'a kind that does not exist is still refused');
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_item_hotel_stays set option_expires_at = pg_temp.h(21) where id = pg_temp.u('602');
   select app.process_reminders();
   select is(pg_temp.told('402'), 'Empx1', 'after that no new hotel reminder reaches them');

   -- 5 the agenda
   set local role authenticated;
   select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.agenda(-3, 9), 'hotel_cancellation_deadline Both R233-1 | hotel_cancellation_deadline Delta R233-1 | hotel_cancellation_deadline Past R233-1'
     || ' | hotel_option_deadline Beta R233-1 | hotel_option_deadline Both R233-1 | hotel_option_deadline First R233-1 | hotel_option_deadline Nile A R233-1'
     || ' | hotel_option_deadline Nile B R233-1 | hotel_option_deadline Orphan R233-1 | hotel_option_deadline Past R233-1 | hotel_option_deadline Second R233-1',
     'the agenda shows each open deadline, and none of a confirmed option, a removed stay, a cancelled item or booking or an archived one');
   select is(pg_temp.agenda(5, 9), null, 'a day without a deadline shows none');
   select ok((select bool_and(a.agenda_on = (a.starts_at at time zone 'Africa/Cairo')::date and a.entity_type = 'booking' and a.entity_id = pg_temp.u('f1') and a.booking_id = pg_temp.u('f1')
               and a.amount is null) from app.staff_agenda(pg_temp.d(-3), pg_temp.d(9)) a where a.kind like 'hotel%deadline'), 'each line stands on its Cairo day and opens the booking');
   select pg_temp.as_user(pg_temp.u('b1'));
   select is(pg_temp.agenda(-3, 9), 'hotel_cancellation_deadline Rival Inn R233-9 | hotel_option_deadline Rival Inn R233-9', 'another company sees only its own');
   reset role; select set_config('request.jwt.claims', null, true);

   -- 6 rights
   set local role anon;
   select throws_ok($q$ select * from public.booking_item_hotel_stays $q$, '42501', null, 'a visitor cannot read a stay');
   select throws_ok($q$ select * from app.reminders_due() $q$, '42501', null, 'a visitor cannot read what is due');
   reset role;
   set local role authenticated;
   select pg_temp.as_user(pg_temp.u('a2'));
   select throws_ok($q$ select * from app.reminders_due() $q$, '42501', null, 'a member cannot read what is due for everybody');
   select throws_ok($q$ select app.process_reminders() $q$, '42501', null, 'a member cannot run the pass');
   select pg_temp.as_user(pg_temp.u('b1'));
   select is((select count(*)::int from public.booking_item_hotel_stays where tenant_id = pg_temp.u('1')), 0, 'another company reads no stay of this one');
   reset role; select set_config('request.jwt.claims', null, true);
   select is((select string_agg(p.proname || ':' || p.prosecdef::text || ':' || p.provolatile::text, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'app' and p.proname in ('reminders_due','staff_agenda')), 'reminders_due:true:s,staff_agenda:false:s', 'the two functions keep their rights');
   select ok(has_function_privilege('authenticated', 'app.staff_agenda(date,date)', 'execute') and not has_function_privilege('anon', 'app.staff_agenda(date,date)', 'execute'),
     'the agenda stays open to members only');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 99dd59276a36a97b0fad703a268fbe022b9eda78.

10. Check whether `supabase/tests/234_booking_readiness_test.sql` contains `-- V1 step 2, part (c): one light on each booking of a list, from the departure checklist the booking page already shows.`; if so record Already Applied when its Git blob is 18bbc579c3e60596130d2bbc810411f03c682955, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 234: the readiness word), and change nothing else:

   ```text
   -- V1 step 2, part (c): one light on each booking of a list, from the departure checklist the booking page already shows.
   -- FOUND (main ac454eb): readiness exists for one booking at a time only, so a list cannot say which trip needs work first.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   begin;
   create extension if not exists pgtap with schema extensions;
   select plan(73);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.u(p text) returns uuid language sql immutable as $$
     select ('c2340000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
   $$;
   create function pg_temp.d(n integer) returns date language sql stable as $$
     select (now() at time zone 'Africa/Cairo')::date + n;
   $$;
   -- The instant n hours from now.
   create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
     select now() + n * interval '1 hour';
   $$;

   insert into auth.users (id, email) values
     (pg_temp.u('a1'),'mgr234@example.com'), (pg_temp.u('a2'),'emp234@example.com'), (pg_temp.u('b1'),'rival234@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.u('1'),'Trip Travel','trip-travel-234','active','EGP'),
     (pg_temp.u('2'),'Rival Travel','rival-travel-234','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
     (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr234@example.com',true,pg_temp.u('a1')),
     (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp234@example.com',true,pg_temp.u('a2')),
     (pg_temp.u('13'),pg_temp.u('1'),'Left','left234@example.com',false,null),
     (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival234@example.com',true,pg_temp.u('b1'));
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('2'),pg_temp.u('21'),pg_temp.u('b02'),pg_temp.u('c02'),true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
                (pg_temp.u('2'),pg_temp.u('21'),'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
     (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Private Customer'),
     (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer');
   -- Boss sees the whole tenant; customer d3 belongs to a branch the employee does not see.
   insert into auth.users (id, email) values (pg_temp.u('a3'),'boss234@example.com');
   insert into public.branches (id, tenant_id, name, slug) values (pg_temp.u('b03'),pg_temp.u('1'),'Luxor','luxor');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c03'),pg_temp.u('1'),pg_temp.u('b03'),'sales','Luxor Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('14'),pg_temp.u('1'),'Boss','boss234@example.com',true,pg_temp.u('a3'));
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('14'),pg_temp.u('b01'),pg_temp.u('c01'),true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select pg_temp.u('1'), pg_temp.u('14'), r.id, 'tenant' from public.roles r where r.code = 'owner';
   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
     (pg_temp.u('d3'),pg_temp.u('1'),pg_temp.u('b03'),'person','Luxor Customer');
   -- A booking of that branch, which the employee does not see either.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
     owner_user_id, travel_start_date, travel_end_date)
   values (pg_temp.u('f2b'), pg_temp.u('1'), pg_temp.u('b03'), pg_temp.u('c03'), pg_temp.u('d3'), 'confirmed', 'Trip f2b', 'R234-f2b',
     pg_temp.u('14'), pg_temp.d(30), pg_temp.d(35));

   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
     owner_user_id, travel_start_date, travel_end_date)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), v.status, 'Trip ' || v.id, 'R234-' || v.id,
     pg_temp.u('12'), pg_temp.d(v.a), pg_temp.d(v.b)
   from (values ('f01','confirmed',30,35), ('f02','confirmed',15,20), ('f03','confirmed',14,20), ('f04','confirmed',5,9),
     ('f05','draft',null,null), ('f06','cancelled',30,35), ('f07','confirmed',30,35), ('f08','confirmed',-5,-1), ('f0a','in_progress',-1,1),
     ('f0b','in_progress',-3,0), ('f0c','completed',30,35), ('f0d','void',30,35), ('f0e','refunded',30,35), ('f0f','confirmed',-1,null),
     ('f10','confirmed',30,35), ('f11','confirmed',0,null)) as v(id, status, a, b);
   update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('f07');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference,
     owner_user_id, travel_start_date, travel_end_date) values
     (pg_temp.u('f9'),pg_temp.u('2'),pg_temp.u('b02'),pg_temp.u('c02'),pg_temp.u('d2'),'confirmed','Rival trip','R234-f9',pg_temp.u('21'),pg_temp.d(30),pg_temp.d(35));

   -- f01, f04 and f10 have a confirmed hotel with its number, one traveller with a long passport, and an invoice of 1000.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u('e' || v.n), pg_temp.u('1'), pg_temp.u('f' || v.n), 'hotel', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('01'), ('04'), ('10')) as v(n);
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number)
   select pg_temp.u('5' || v.n), pg_temp.u('1'), pg_temp.u('e' || v.n), 'Nile Palace', pg_temp.d(v.a), pg_temp.d(v.b), 'HC-' || v.n
   from (values ('01',30,35), ('04',5,9), ('10',30,35)) as v(n, a, b);
   insert into public.passengers (id, tenant_id, first_name, family_name, full_name, passenger_type_code, customer_id, branch_id, nationality_code, passport_number, passport_expiry_date)
   select pg_temp.u('6' || v.n), pg_temp.u('1'), 'Sara', 'T' || v.n, 'Sara T' || v.n, 'adult', pg_temp.u(v.cust), pg_temp.u(v.branch), 'EG', 'A234' || v.n, pg_temp.d(1500)
   from (values ('01','d1','b01'), ('04','d3','b03'), ('10','d1','b01')) as v(n, cust, branch);
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select pg_temp.u('1'), pg_temp.u('e' || v.n), pg_temp.u('6' || v.n) from (values ('01'), ('04'), ('10')) as v(n);
   insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
   select pg_temp.u('7' || v.n), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f' || v.n), 'INV234-' || v.n, pg_temp.d(0), pg_temp.d(7), 'EGP', 1000, 'issued', pg_temp.u('12')
   from (values ('01'), ('04'), ('10')) as v(n);
   insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
   select pg_temp.u('8' || v.n), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f' || v.n), 'customer_payment', 'cash', 'EGP', v.paid, now()
   from (values ('01',1000), ('04',1000), ('10',400)) as v(n, paid);
   insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code)
   select pg_temp.u('1'), pg_temp.u('8' || v.n), pg_temp.u('7' || v.n), v.paid, 'EGP' from (values ('01',1000), ('04',1000), ('10',400)) as v(n, paid);

   -- f12 to f17 have no day of their own: a hotel in 5 days, a hotel that is over, a cancelled hotel, a stay no longer in use,
   -- a flight in 20 days with a visa that ends in 10, and a flight in 40 days before a hotel in 41.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   select pg_temp.u('f' || v.n), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f' || v.n, 'R234-f' || v.n, pg_temp.u('12')
   from (values ('12'), ('13'), ('14'), ('15'), ('16'), ('17')) as v(n);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.b), v.service, v.status, 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('e12','f12','hotel','confirmed'), ('e13','f13','hotel','confirmed'), ('e14','f14','hotel','confirmed'), ('e15','f15','hotel','confirmed'),
     ('e16','f16','flight_ticket','confirmed'), ('ea6','f16','visa','confirmed'), ('e17','f17','flight_ticket','confirmed'), ('ea7','f17','hotel','confirmed')) as v(id, b, service, status);
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
   select pg_temp.u('5' || v.n), pg_temp.u('1'), pg_temp.u(v.item), 'Nile Palace', pg_temp.d(v.a), pg_temp.d(v.b)
   from (values ('12','e12',5,9), ('13','e13',-9,-1), ('14','e14',5,9), ('15','e15',5,9), ('17','ea7',41,45)) as v(n, item, a, b);
   update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('515');
   insert into public.booking_item_flight_segments (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
   select pg_temp.u('1'), pg_temp.u(v.item), 'MS', '665', 'CAI', 'JED', (pg_temp.d(v.a) + time '00:30') at time zone 'Africa/Cairo'
   from (values ('e16',20), ('e17',40)) as v(item, a);
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('e14');
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values (pg_temp.u('1'), pg_temp.u('ea6'), pg_temp.u('601'));
   insert into public.booking_item_visa_applications (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on) values
     (pg_temp.u('1'), pg_temp.u('ea6'), pg_temp.u('601'), 'SA', 'umrah', pg_temp.d(-9), pg_temp.d(-2), pg_temp.d(10));

   -- f18 began yesterday, states no end, and its hotel ends tomorrow. f19 is paid and has two travellers on one flight item.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date)
   select pg_temp.u('f' || v.n), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f' || v.n, 'R234-f' || v.n, pg_temp.u('12'), pg_temp.d(v.a)
   from (values ('18',-1), ('19',30)) as v(n, a);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u('e' || v.n), pg_temp.u('1'), pg_temp.u('f' || v.n), v.service, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('18','hotel'), ('19','flight_ticket')) as v(n, service);
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on) values
     (pg_temp.u('518'), pg_temp.u('1'), pg_temp.u('e18'), 'Nile Palace', pg_temp.d(-1), pg_temp.d(1));
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     (pg_temp.u('1'), pg_temp.u('e19'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('e19'), pg_temp.u('610'));
   insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by) values
     (pg_temp.u('719'), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f19'), 'INV234-19', pg_temp.d(0), pg_temp.d(7), 'EGP', 1000, 'issued', pg_temp.u('12'));
   insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
     (pg_temp.u('819'), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u('f19'), 'customer_payment', 'cash', 'EGP', 1000, now());
   insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
     (pg_temp.u('1'), pg_temp.u('819'), pg_temp.u('719'), 1000, 'EGP');
   -- A ticketed flight of f19: for one traveller, or for everybody without a name.
   create function pg_temp.fly(p_pax text, p_from text, p_to text, n integer, p_time time default '10:00', p_number text default '665', p_item text default 'e19') returns void language sql as $$
     insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, ticket_number)
     values (pg_temp.u('1'), pg_temp.u(p_item), pg_temp.u(p_pax), 'MS', p_number, p_from, p_to, (pg_temp.d(n) + p_time) at time zone 'Africa/Cairo', '077-1234567890');
   $$;
   create function pg_temp.tickets() returns text language sql as $$
     select string_agg(coalesce(right(c.passenger_name, 2), '-') || ':' || coalesce(c.reason_code || ' ' || c.reference, 'ok'), ', ' order by c.passenger_name nulls last, c.is_ok desc, c.reference)
     from app.booking_departure_checklist(pg_temp.u('f19')) c where c.check_code = 'ticket';
   $$;

   -- One line per booking in the order answered: id, state (- for none), open lines / lines the reader may not see.
   create function pg_temp.ready(p text[]) returns text language sql as $$
     select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || r.open_count || '/' || r.unseen_count, ' | ' order by r.n)
     from public.bookings_readiness((select array_agg(pg_temp.u(x)) from unnest(p) x)) with ordinality as r(booking_id, state_code, open_count, unseen_count, travel_on, n);
   $$;
   -- The same two counts taken from the one checklist the booking page shows.
   create function pg_temp.lines(p text) returns text language sql as $$
     select count(*) filter (where not c.is_ok and c.reason_code is distinct from 'not_visible') || '/' || count(*) filter (where not c.is_ok and c.reason_code = 'not_visible')
     from app.booking_departure_checklist(pg_temp.u(p)) c;
   $$;

   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.ready(array['f01']), 'f01 ready 0/0', 'a complete, paid booking a month away is ready');
   select is(pg_temp.ready(array['f02']), 'f02 to_do 2/0', 'an empty booking 15 days away has two things to do');
   select is(pg_temp.ready(array['f03']), 'f03 urgent 2/0', 'the same booking 14 days away is urgent');
   select is(pg_temp.ready(array['f11']), 'f11 urgent 2/0', 'a booking that leaves today is urgent');
   select is(pg_temp.ready(array['f05']), 'f05 no_date 2/0', 'a booking without a travel date says so and still counts its open lines');
   select is(pg_temp.ready(array['f04']), 'f04 cannot_check 0/1', 'a traveller the employee may not see is never reported as ready');
   select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'a part-paid invoice is one thing to do for an employee');
   select is(pg_temp.ready(array['f0a']), 'f0a urgent 2/0', 'a trip under way with open lines is urgent');
   select is(pg_temp.ready(array['f0b']), 'f0b urgent 2/0', 'the last day of a trip still counts');
   select is(pg_temp.ready(array['f08']), 'f08 - 0/0', 'a trip that ended yesterday has no light');
   select is(pg_temp.ready(array['f0f']), 'f0f - 0/0', 'a trip with no end day is over the day after it starts');
   select is(pg_temp.ready(array['f06']), 'f06 - 0/0', 'a cancelled booking has no light');
   select is(pg_temp.ready(array['f07']), 'f07 - 0/0', 'an archived booking has no light');
   select is(pg_temp.ready(array['f0c']), 'f0c - 0/0', 'a completed booking has no light');
   select is(pg_temp.ready(array['f0d']), 'f0d - 0/0', 'a void booking has no light');
   select is(pg_temp.ready(array['f0e']), 'f0e - 0/0', 'a refunded booking has no light');
   select is(pg_temp.ready(array['f05','f01','f03','f02','f08']), 'f08 - 0/0 | f03 urgent 2/0 | f02 to_do 2/0 | f01 ready 0/0 | f05 no_date 2/0',
     'a list is answered soonest trip first and undated last');
   select is(pg_temp.ready(array['f01','f01','f01']), 'f01 ready 0/0', 'a repeated booking is answered once');
   select is((select string_agg(x || ' ' || pg_temp.lines(x), ' | ' order by x) from unnest(array['f01','f02','f04','f05','f0a','f10']) x),
     'f01 0/0 | f02 2/0 | f04 0/1 | f05 2/0 | f0a 2/0 | f10 1/0', 'the light counts exactly the lines of the booking''s own checklist');
   select is((select r.travel_on from public.bookings_readiness(array[pg_temp.u('f03')]) r), pg_temp.d(14), 'the travel day is returned');
   select is(pg_temp.ready(array['f01','f9']), 'f01 ready 0/0', 'another company''s booking is left out');
   -- The state and the first day, counted from today, of bookings without a day of their own.
   select is((select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || coalesce((r.travel_on - pg_temp.d(0))::text, '-'), ' | ' order by r.booking_id)
       from public.bookings_readiness(array[pg_temp.u('f12'), pg_temp.u('f17')]) r),
     'f12 urgent 5 | f17 to_do 40', 'a booking without a day of its own starts on its first hotel or flight day');
   select is((select coalesce(r.state_code, '-') from public.bookings_readiness(array[pg_temp.u('f13')]) r), '-', 'it is over once its last hotel day has passed');
   select is((select string_agg(r.state_code || ' ' || coalesce(r.travel_on::text, '-'), ' | ' order by r.booking_id)
       from public.bookings_readiness(array[pg_temp.u('f14'), pg_temp.u('f15')]) r),
     'no_date - | no_date -', 'a cancelled line or a stay no longer in use gives no day');
   select is((select string_agg(c.reason_code, ',') from app.booking_departure_checklist(pg_temp.u('f16')) c where c.reason_code like 'expires%'),
     'expires_before_travel', 'a visa that ends before the first flight is a problem although the booking has no day of its own');
   select is((select r.state_code || ' ' || r.open_count from public.bookings_readiness(array[pg_temp.u('f16')]) r),
     'to_do ' || split_part(pg_temp.lines('f16'), '/', 1), 'and the light counts it with the checklist''s own number');
   select is((select count(*) from public.bookings_readiness(null)), 0::bigint, 'no list gives no rows');
   select is((select count(*) from public.bookings_readiness('{}'::uuid[])), 0::bigint, 'an empty list gives no rows');
   select is((select count(*) from public.bookings_readiness((select array_agg(gen_random_uuid()) from generate_series(1, 100)))), 0::bigint, 'a full page of unknown ids is answered with nothing');
   select throws_ok($$select * from public.bookings_readiness((select array_agg(gen_random_uuid()) from generate_series(1, 101)))$$,
     '22023', 'readiness is read for at most 100 bookings at a time', 'a longer list is refused');
   -- A trip lasts as long as its last hotel or flight, also when the booking states only its first day.
   select is(pg_temp.ready(array['f18']), 'f18 urgent ' || pg_temp.lines('f18'), 'a trip whose hotel ends tomorrow is still under way');
   select is((select string_agg(ltrim(right(y.booking_id::text, 12), '0') || ' ' || coalesce((y.starts_on - pg_temp.d(0))::text, '-') || ' ' || coalesce((y.returns_on - pg_temp.d(0))::text, '-'), ' | ' order by y.booking_id)
       from app.bookings_trip_days((select array_agg(pg_temp.u(x)) from unnest(array['f01','f05','f0f','f12','f14','f17','f18','f2b','f9']) x)) y),
     'f01 30 35 | f05 - - | f0f -1 -1 | f12 5 9 | f14 - - | f17 40 45 | f18 -1 1', 'the first and last day of each trip, from one place, without another branch''s or company''s');
   -- Every traveller of a flight item is on the same flights, or the checklist says so. Without any flight the traveller has none;
   -- with other flights than the rest the line only asks, because the file cannot tell a missing flight from a wish.
   reset role; select pg_temp.fly('601','CAI','JED',30); set local role authenticated;
   select is(pg_temp.tickets(), '01:ok, 10:no_segment CAI-JED', 'a flight named for one traveller leaves the other one open');
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...so the booking is not ready');
   reset role; select pg_temp.fly('610','CAI','JED',31); set local role authenticated;
   select is(pg_temp.tickets(), '01:ok, 10:ok, -:flights_differ CAI-JED', 'one flight each, but on different days, is asked about once');
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'equal numbers of flights are never called ready when the flights are not the same');
   reset role; update public.booking_item_flight_segments set is_active = false where passenger_id = pg_temp.u('610') and booking_item_id = pg_temp.u('e19'); set local role authenticated;
   reset role; select pg_temp.fly('610','CAI','JED',30); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'it is ready once both are on the same flight');
   reset role; select pg_temp.fly('601','JED','CAI',40); set local role authenticated;
   select is(pg_temp.tickets(), '01:ok, 01:ok, 10:ok, 10:flights_differ JED-CAI', 'a flight back for one of them leaves the other one open again');
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and the booking is not ready');
   reset role; select pg_temp.fly(null,'JED','CAI',40); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'a flight without a name is for everybody, and with a named copy beside it is still one flight');
   reset role; select pg_temp.fly('601','CAI','JED',50); set local role authenticated;
   select is(pg_temp.tickets(), '01:ok, 01:ok, 01:ok, 10:ok, -:ok, -:flights_differ CAI-JED', 'the same route a second time is a flight of its own');
   reset role; select pg_temp.fly('610','CAI','JED',50); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'both fly it again');
   reset role; select pg_temp.fly('601','CAI','JED',50,'19:00'); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'the same route twice on one day is two flights: the one who has only the first is not ready');
   reset role; select pg_temp.fly('610','CAI','JED',50,'19:00'); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'and is once they have both');
   -- One flight for everybody at 10:00 and a named copy a minute later: the two times disagree, but nobody is told that a flight is missing.
   reset role; select pg_temp.fly(null,'JED','CAI',60); select pg_temp.fly('601','JED','CAI',60,'10:01'); set local role authenticated;
   select is((select string_agg(coalesce(right(c.passenger_name, 2), '-') || ':' || c.reason_code || ' ' || c.reference, ', ') from app.booking_departure_checklist(pg_temp.u('f19')) c where c.check_code = 'ticket' and not c.is_ok),
     '-:flights_differ JED-CAI', 'a copy with another time is a question about the route, not a missing flight for the other traveller');
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and the booking waits for the answer');
   reset role; update public.booking_item_flight_segments set departs_at = (pg_temp.d(60) + time '10:00') at time zone 'Africa/Cairo' where departs_at = (pg_temp.d(60) + time '10:01') at time zone 'Africa/Cairo'; set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'once the copy has the right time it is one flight again');
   reset role; select pg_temp.fly('601','CAI','MED',70); select pg_temp.fly('610','CAI','MED',70,'10:00','777'); set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'two flights of one route at one moment are still two flights');
   -- A wanted difference gets a service of its own, and nothing is left to ask.
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_item_flight_segments set is_active = false where destination_airport_code = 'MED';
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f19'), 'flight_ticket', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01') from (values ('ea9'), ('eb9')) as v(id);
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     (pg_temp.u('1'), pg_temp.u('ea9'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('eb9'), pg_temp.u('610'));
   select pg_temp.fly('601','CAI','MED',70,'10:00','665','ea9'); select pg_temp.fly('610','CAI','MED',70,'10:00','777','eb9');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'two travellers on their own flights in two services are ready');

   -- Two flights are one only when airline and number are each the same, not when both written together look the same.
   reset role; select pg_temp.fly('601','CAI','RUH',80); select pg_temp.fly('610','CAI','RUH',80,'10:00','65');
   update public.booking_item_flight_segments set airline_code = 'MS6' where flight_number = '65'; set local role authenticated;
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', 'MS 665 and MS6 65 at one moment are two flights');
   select is((select string_agg(c.reason_code || ' ' || c.reference, ', ') from app.booking_departure_checklist(pg_temp.u('f19')) c where not c.is_ok), 'flights_differ CAI-RUH', '...and the route is asked about');
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_item_flight_segments set is_active = false where destination_airport_code = 'RUH';
   -- A traveller without any flight has one thing missing, whatever the number of routes.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('f19'), v.service, v.status, 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('ec1','flight_ticket','confirmed'), ('ec2','tour_package','draft')) as v(id, service, status);
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     (pg_temp.u('1'), pg_temp.u('ec1'), pg_temp.u('601')), (pg_temp.u('1'), pg_temp.u('ec1'), pg_temp.u('610'));
   select pg_temp.fly('601','CAI','DXB',90,'10:00','665','ec1'); select pg_temp.fly('601','DXB','CAI',95,'10:00','665','ec1');
   create function pg_temp.open_lines() returns text language sql as $$
     select string_agg(c.check_code || ':' || c.reason_code || ' ' || coalesce(c.reference, '-'), ' | ' order by c.check_code, c.reason_code, c.reference)
     from app.booking_departure_checklist(pg_temp.u('f19')) c where not c.is_ok;
   $$;
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.open_lines(), 'supplier:not_confirmed - | ticket:no_segment CAI-DXB, DXB-CAI', 'a traveller with no flight on a service of two routes is one line that names both');
   -- The hotels inside a package are asked for their own numbers once the package is confirmed.
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('ec1');
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on, confirmation_number) values
     (pg_temp.u('5c1'), pg_temp.u('1'), pg_temp.u('ec2'), 'Makkah Inn', pg_temp.d(30), pg_temp.d(33), 'M-1'),
     (pg_temp.u('5c2'), pg_temp.u('1'), pg_temp.u('ec2'), 'Madinah Inn', pg_temp.d(33), pg_temp.d(35), null);
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.open_lines(), 'supplier:not_confirmed -', 'an unconfirmed package is one thing to do, whatever its hotels');
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_items set base_status_code = 'confirmed' where id = pg_temp.u('ec2');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.open_lines(), 'supplier:no_confirmation Madinah Inn', 'a confirmed package still needs the number of each of its hotels');
   select is(pg_temp.ready(array['f19']), 'f19 to_do 1/0', '...and is not ready without it');
   -- Once a booking is over in any way, nobody is asked for that number any more; its other lines stay as they were.
   reset role;
   create function pg_temp.over(p_status text, p_archived boolean) returns text language plpgsql as $$
   declare v_was text; v_said text;
   begin
     perform set_config('request.jwt.claims', null, true);
     select booking_status_code into v_was from public.bookings where id = pg_temp.u('f19');
     update public.bookings set booking_status_code = p_status, is_archived = p_archived, archived_at = case when p_archived then now() end,
       archive_reason = case when p_archived then 'fixture' end where id = pg_temp.u('f19');
     perform pg_temp.as_user(pg_temp.u('a2'));
     select coalesce(r.state_code, '-') || ' ' || r.open_count || ' ' || (select count(*) from jsonb_array_elements(r.lines) l where l->>'reason_code' = 'no_confirmation')
         || ' ' || (jsonb_array_length(r.lines) > 0)
       into v_said from app.booking_readiness(pg_temp.u('f19')) r;
     perform set_config('request.jwt.claims', null, true);
     update public.bookings set booking_status_code = v_was, is_archived = false, archived_at = null, archive_reason = null where id = pg_temp.u('f19');
     return v_said;
   end $$;
   select is((select string_agg(s || case when a then ' archived' else '' end || ': ' || pg_temp.over(s, a), ' | ' order by n)
       from (values (1,'confirmed',false), (2,'cancelled',false), (3,'completed',false), (4,'void',false), (5,'refunded',false), (6,'confirmed',true)) v(n, s, a)),
     'confirmed: to_do 1 1 true | cancelled: - 0 0 true | completed: - 0 0 true | void: - 0 0 true | refunded: - 0 0 true | confirmed archived: - 0 0 true',
     'a booking that is over has no word, no count and no question about the hotels of its package');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   reset role; select set_config('request.jwt.claims', null, true);
   update public.booking_item_hotel_stays set confirmation_number = 'M-2' where id = pg_temp.u('5c2');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.ready(array['f19']), 'f19 ready 0/0', 'it is ready once every hotel has its number');
   -- A trip is not over while its last flight is in the air: this one left yesterday evening and lands today.
   reset role; select set_config('request.jwt.claims', null, true);
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   values (pg_temp.u('f1a'), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u('d1'), 'confirmed', 'Trip f1a', 'R234-f1a', pg_temp.u('12'));
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   values (pg_temp.u('e1a'), pg_temp.u('1'), pg_temp.u('f1a'), 'flight_ticket', 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'));
   select pg_temp.fly(null,'CAI','JFK',-1,'23:00','985','e1a');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(split_part(pg_temp.ready(array['f1a']), ' ', 2), '-', 'a flight without a landing time ends the trip on the day it leaves');
   reset role; update public.booking_item_flight_segments set arrives_at = (pg_temp.d(0) + time '09:00') at time zone 'Africa/Cairo' where booking_item_id = pg_temp.u('e1a'); set local role authenticated;
   select is(split_part(pg_temp.ready(array['f1a']), ' ', 2), 'urgent', 'a flight that lands today keeps the trip under way today');
   select is((select (y.starts_on - pg_temp.d(0)) || ' ' || (y.returns_on - pg_temp.d(0)) from app.bookings_trip_days(array[pg_temp.u('f1a')]) y), '-1 0', 'its last day is the day it lands');
   -- The agenda does not call a line open that the reader may not see.
   select is((select a.open_checks from app.staff_agenda(pg_temp.d(5), pg_temp.d(5)) a where a.title = 'Trip f04' and a.kind = 'booking_start'), 0, 'the agenda counts only lines the reader can check');
   select is((select a.open_checks from app.staff_agenda(pg_temp.d(30), pg_temp.d(30)) a where a.title = 'Trip f10' and a.kind = 'booking_start'), 1, 'and still counts an open one');
   -- One booking's light and its lines in one answer.
   select is((select string_agg(ltrim(right(r.booking_id::text, 12), '0') || ' ' || coalesce(r.state_code, '-') || ' ' || r.open_count || '/' || r.unseen_count || ' of ' || jsonb_array_length(r.lines), ' | ' order by x)
       from unnest(array['f01','f04','f08','f10']) x cross join lateral public.booking_readiness(pg_temp.u(x)) r),
     'f01 ready 0/0 of 3 | f04 cannot_check 0/1 of 3 | f08 - 0/0 of 2 | f10 to_do 1/0 of 3', 'the light of one booking comes with its lines');
   select ok((select r.lines = (select jsonb_agg(to_jsonb(c)) from public.booking_departure_checklist(pg_temp.u('f10')) c) from public.booking_readiness(pg_temp.u('f10')) r),
     'the lines are the checklist''s own, with the same fields and order');
   select is((select count(*) from public.booking_readiness(pg_temp.u('f9'))), 0::bigint, 'another company''s booking gives no row');

   set local role authenticated; select pg_temp.as_user(pg_temp.u('a1'));
   select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'the branch manager sees the same open balance');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a3'));
   select is(pg_temp.ready(array['f04']), 'f04 ready 0/0', 'the owner, who may see the traveller, gets the real answer');
   select is(pg_temp.ready(array['f10']), 'f10 to_do 1/0', 'the owner sees the same open balance');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('b1'));
   select is(pg_temp.ready(array['f01','f9']), 'f9 to_do 2/0', 'the rival sees only the rival''s booking');
   reset role; select set_config('request.jwt.claims', null, true);
   set local role anon;
   select throws_ok($$select * from public.bookings_readiness(array[gen_random_uuid()])$$, '42501', null, 'a visitor who is not signed in is refused');
   select throws_ok($$select * from public.booking_readiness(gen_random_uuid())$$, '42501', null, 'and so for one booking');
   reset role;
   select is((select string_agg(n.nspname || ' ' || has_function_privilege('authenticated', p.oid, 'execute')::text || ' ' || has_function_privilege('anon', p.oid, 'execute')::text
       || ' ' || p.prosecdef::text, ', ' order by n.nspname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname = 'booking_readiness'),
     'app true false false, public true false false', 'the one-booking read has the same rights');
   select is((select string_agg(n.nspname || ' ' || has_function_privilege('authenticated', p.oid, 'execute')::text || ' ' || has_function_privilege('anon', p.oid, 'execute')::text
       || ' ' || p.prosecdef::text, ', ' order by n.nspname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname = 'bookings_readiness'),
     'app true false false, public true false false', 'only signed-in people may call it, and it runs with their own rights');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 18bbc579c3e60596130d2bbc810411f03c682955.

11. Check whether `supabase/tests/236_next_follow_up_test.sql` contains `-- V1 step 2, part (e): the next follow-up of a lead is the earliest open task of that lead.`; if so record Already Applied when its Git blob is 0ff65c62a14b5c1a7fb9f5415c611a5ea793042f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 236: the next follow-up), and change nothing else:

   ```text
   -- V1 step 2, part (e): the next follow-up of a lead is the earliest open task of that lead.
   -- FOUND (main ac454eb): the lead list shows and sorts by a stored date that no task ever fills.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   begin;
   create extension if not exists pgtap with schema extensions;
   select plan(14);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.u(p text) returns uuid language sql immutable as $$
     select ('c2360000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
   $$;
   create function pg_temp.d(n integer) returns date language sql stable as $$
     select (now() at time zone 'Africa/Cairo')::date + n;
   $$;
   -- The instant n hours from now.
   create function pg_temp.h(n numeric) returns timestamptz language sql stable as $$
     select now() + n * interval '1 hour';
   $$;

   insert into auth.users (id, email) values
     (pg_temp.u('a1'),'mgr236@example.com'), (pg_temp.u('a2'),'emp236@example.com'), (pg_temp.u('b1'),'rival236@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.u('1'),'Trip Travel','trip-travel-236','active','EGP'),
     (pg_temp.u('2'),'Rival Travel','rival-travel-236','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'));
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
     (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr236@example.com',true,pg_temp.u('a1')),
     (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp236@example.com',true,pg_temp.u('a2')),
     (pg_temp.u('13'),pg_temp.u('1'),'Left','left236@example.com',false,null),
     (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival236@example.com',true,pg_temp.u('b1'));
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('2'),pg_temp.u('21'),pg_temp.u('b02'),pg_temp.u('c02'),true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
                (pg_temp.u('2'),pg_temp.u('21'),'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
     (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Private Customer'),
     (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer');
   -- A second department of the same branch, where the employee does not work.
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b01'),'operations','Cairo Operations');
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u('b0' || v.t), pg_temp.u('c0' || v.t), 'referral', 'new', 'Lead ' || v.id
   from (values ('31','1'), ('32','1'), ('33','1'), ('34','1'), ('35','1'), ('39','2')) as v(id, t);
   -- An assignee needs its own current assignment row first.
   insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id)
   select l.tenant_id, l.id, case when l.tenant_id = pg_temp.u('1') then pg_temp.u('12') else pg_temp.u('21') end
   from public.leads l where l.id in (pg_temp.u('31'), pg_temp.u('32'), pg_temp.u('33'), pg_temp.u('34'), pg_temp.u('35'), pg_temp.u('39'));
   update public.leads l set lead_status_code = 'assigned', owner_user_id = a.assigned_user_id, assigned_user_id = a.assigned_user_id
   from public.lead_assignments a where a.lead_id = l.id and a.is_current;
   -- A booking with the same id as lead 33: a task about that booking is not a follow-up of the lead.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   values (pg_temp.u('33'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'draft','Trip 33','C236-33',pg_temp.u('12'));
   insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, related_entity_type, related_entity_id, task_type_code, task_status_code, title, due_at)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.who), pg_temp.u(v.dept), pg_temp.u('b0' || v.t), v.kind, pg_temp.u(v.ent), 'follow_up', v.status, 'Task ' || v.id, pg_temp.h(v.h)
   from (values
     ('41','1','12','c01','lead','31','open',72), ('42','1','12','c01','lead','31','in_progress',24), ('43','1','12','c01','lead','31','open',1),
     ('44','1','12','c01','lead','31','open',2), ('45','1','12','c01','lead','31','open',3), ('46','1','12','c01','lead','31','open',null),
     ('47','1','12','c01','booking','33','open',5), ('48','1','12','c01','lead','34','overdue',-48), ('49','1','11','c04','lead','35','open',6),
     ('4a','2','21','c02','lead','39','open',7)) as v(id, t, who, dept, kind, ent, status, h);
   update public.tasks set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('45');
   update public.tasks set task_status_code = 'completed', completed_at = now() where id = pg_temp.u('43');
   update public.tasks set task_status_code = 'cancelled' where id = pg_temp.u('44');

   create function pg_temp.due(p text) returns timestamptz language sql as $$
     select l.follow_up_due_at from public.leads_with_follow_up l where l.id = pg_temp.u(p);
   $$;

   set local role authenticated; select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.due('31'), pg_temp.h(24), 'the next follow-up is the earliest open task; completed, cancelled, archived and undated tasks are out');
   select is(pg_temp.due('32'), null, 'a lead with no task has no follow-up');
   select is(pg_temp.due('33'), null, 'a task of something else with the same id is not the lead''s');
   select is(pg_temp.due('34'), pg_temp.h(-48), 'an overdue task is still the next follow-up');
   select is(pg_temp.due('35'), null, 'a task the reader may not see gives no date away');
   select is((select string_agg(ltrim(right(l.id::text, 12), '0'), ' ' order by l.follow_up_due_at nulls last, l.id) from public.leads_with_follow_up l), '34 31 32 33 35', 'the lead list can be put in follow-up order');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('a1'));
   select is(pg_temp.due('35'), pg_temp.h(6), 'the manager, who may see that task, gets its date');
   set local role authenticated; select pg_temp.as_user(pg_temp.u('b1'));
   select is(pg_temp.due('39'), pg_temp.h(7), 'the rival sees the rival''s own follow-up');
   select is(pg_temp.due('31'), null, 'and none of this company''s leads');
   select is((select count(*) from public.leads_with_follow_up l where l.tenant_id = pg_temp.u('1')), 0::bigint, 'and the list gives the rival no lead of this company');
   reset role; select set_config('request.jwt.claims', null, true);
   set local role anon;
   select throws_ok($$select id from public.leads_with_follow_up$$, '42501', null, 'a visitor is refused');
   reset role;
   select is((select ('security_invoker=true' = any(c.reloptions))::text || ' ' || has_table_privilege('authenticated', c.oid, 'select')::text || ' '
       || has_table_privilege('authenticated', c.oid, 'insert, update, delete')::text from pg_class c where c.oid = 'public.leads_with_follow_up'::regclass),
     'true true false', 'it runs with the reader''s own rights and only reads');
   select is((select count(*) from (select l.id from public.leads l left join public.leads_with_follow_up v on v.id = l.id group by l.id having count(v.id) <> 1) wrong), 0::bigint, 'every lead is in it once, with or without a task');
   select is((select count(*) from pg_indexes where schemaname = 'public' and tablename = 'tasks' and indexname = 'tasks_lead_due_idx'), 1::bigint, 'the read has its index');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 0ff65c62a14b5c1a7fb9f5415c611a5ea793042f.

12. Check whether `apps/web/e2e/readiness.spec.ts` contains `import { randomUUID } from "node:crypto";`; if so record Already Applied when its Git blob is 7d25d7fdcd2f86660da21d5e30f962bddae0833a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of this step at phone and desktop size), and change nothing else:

   ```text
   import { randomUUID } from "node:crypto";

   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { expect, test, type Page } from "./fixtures";
   import { as, count, leadBody, SINAI, sql, tokenOf, unfold, unique } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   // Step 2 of the plan: the readiness light, the deadlines, the next follow-up and branch hours.
   // Every test makes its own customer, booking, branch or holiday, so a neighbour cannot change its count.

   type Db = ReturnType<typeof api>;
   const D = en.Bookings.serviceDetails;
   const A = en.Admin;

   /** The day in Cairo, n days from now, as a date input writes it. */
   const day = (n: number) =>
     new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + n * 86_400_000));

   const made = async (answer: Awaited<ReturnType<Db["rpc"]>>) => {
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   };

   /** A booking with one service line on it, not yet described. */
   async function newBooking(db: Db, title: string, service: "hotel" | "flight_ticket") {
     const customer = await made(
       await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: title, p_branch_id: SINAI.branch }),
     );
     const id = await made(
       await db.rpc("create_booking", {
         p_customer_id: customer,
         p_title: title,
         p_branch_id: SINAI.branch,
         p_department_id: SINAI.sales,
       }),
     );
     await made(
       await db.rpc("create_booking_item", {
         p_booking_id: id,
         p_service_type_code: service,
         p_currency_code: "EGP",
         p_cost_amount: 100,
         p_selling_amount: 150,
       }),
     );
     const cancel = () => db.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "e2e cleanup" });
     return { id, item: sql(`select id from public.booking_items where booking_id = '${id}'`), cancel };
   }

   /** Opens the details form of the booking's only line and fills it. */
   async function describe(page: Page, kind: "hotel" | "flight", item: string, values: Record<string, string>) {
     const line = page.getByTestId("booking-item");
     const form = line.getByRole("form", { name: D.add[kind] });
     if (!(await form.isVisible())) await line.locator("summary", { hasText: D.add[kind] }).click();
     for (const [name, value] of Object.entries(values)) {
       const field = form.locator(`[id="${item}-${kind}-${name}"]`);
       if ((await field.evaluate((el) => el.tagName)) === "SELECT") await field.selectOption(value);
       else await field.fill(value);
     }
     await form.getByRole("button", { name: D.add[kind] }).click();
     return form;
   }

   test("the light says what the checklist says, from no date to urgent, and goes out with the booking", async ({
     page,
     request,
   }) => {
     test.setTimeout(150_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const title = unique("Light");
     const booking = await newBooking(db, title, "hotel");
     const light = page.getByTestId("readiness").first();

     await page.goto(`/en/app/bookings/${booking.id}`);
     await expect(light).toHaveAttribute("data-state", "no_date");
     await expect(light).toHaveText(en.Bookings.readiness.no_date);
     await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1e293b");

     await describe(page, "hotel", booking.item, {
       hotel_name: title,
       check_in_on: day(5),
       check_out_on: day(8),
       room_count: "1",
     });
     await expect(page.locator('li[data-detail-kind="hotel"]')).toHaveCount(1);
     await page.reload();
     await expect(light).toHaveAttribute("data-state", "urgent");

     // The number on the light, the sentence over the checklist and the database are one number.
     const [row] = (await (await db.rpc("bookings_readiness", { p_booking_ids: [booking.id] })).json()) as {
       open_count: number;
       travel_on: string;
     }[];
     expect(row.open_count).toBeGreaterThan(0);
     expect(row.travel_on).toBe(day(5));
     await expect(light).toContainText(String(row.open_count));
     await expect(page.getByTestId("checklist-summary")).toContainText(String(row.open_count));
     await expect(page.getByTestId("checklist-summary")).not.toContainText("Everything is ready");
     await expectAccessible(page);

     await page.goto("/en/app/bookings");
     const inList = page.locator("tr, li").filter({ hasText: title }).getByTestId("readiness").filter({ visible: true });
     await expect(inList.first()).toHaveAttribute("data-state", "urgent");
     await page.goto("/ar/app/bookings");
     await expect(inList.first()).toHaveAttribute("data-state", "urgent");
     await expectAccessible(page);

     expect((await booking.cancel()).status()).toBe(200);
     await page.goto(`/en/app/bookings/${booking.id}`);
     await expect(page.getByTestId("booking-item").first()).toBeVisible();
     await expect(page.getByTestId("readiness")).toHaveCount(0);
     await expect(page.getByTestId("check")).toHaveCount(0);

     // A void or refunded booking is not told to get ready either. No screen makes one from here, so the state is set by hand.
     for (const state of ["void", "refunded"]) {
       sql(`update public.bookings set booking_status_code = '${state}' where id = '${booking.id}'`);
       await page.goto(`/en/app/bookings/${booking.id}`);
       await expect(page.getByTestId("booking-item").first()).toBeVisible();
       await expect(page.getByTestId("readiness")).toHaveCount(0);
       await expect(page.getByTestId("check")).toHaveCount(0);
     }
   });

   test("travellers of one service on different flights are asked about, in both languages, until the flights are the same", async ({
     page,
     request,
   }) => {
     test.setTimeout(150_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const booking = await newBooking(db, unique("Flights"), "flight_ticket");
     const customer = sql(`select customer_id from public.bookings where id = '${booking.id}'`);
     const travellers = await Promise.all(
       ["Omar", "Nour"].map(async (first) => {
         const id = await made(
           await db.rpc("create_passenger", { p_customer_id: customer, p_first_name: first, p_family_name: unique("Saleh") }),
         );
         const linked = await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: booking.item, p_passenger_id: id });
         expect(linked.ok(), await linked.text()).toBe(true);
         return id;
       }),
     );
     const flight = {
       segment_number: "1",
       airline_code: "MS",
       flight_number: "986",
       origin_airport_code: "CAI",
       destination_airport_code: "JED",
     };
     const question = page.getByTestId("check").filter({ hasText: "CAI-JED" }).and(page.locator('[data-ok="false"]'));

     await page.goto(`/en/app/bookings/${booking.id}`);
     await describe(page, "flight", booking.item, { ...flight, departs_at: `${day(30)}T10:00`, passenger_id: travellers[0] });
     await expect(page.locator('li[data-detail-kind="flight"]')).toHaveCount(1);
     await describe(page, "flight", booking.item, { ...flight, departs_at: `${day(31)}T10:00`, passenger_id: travellers[1] });
     await expect(page.locator('li[data-detail-kind="flight"]')).toHaveCount(2);

     // The two flights have no ticket yet, and one more line asks about the difference.
     await page.reload();
     const asked = en.Bookings.checklist.reason.flights_differ;
     await expect(question.filter({ hasText: asked })).toHaveCount(1);
     await expect(question).toHaveCount(3);
     await expectAccessible(page);
     await page.goto(`/ar/app/bookings/${booking.id}`);
     await expect(question.filter({ hasText: ar.Bookings.checklist.reason.flights_differ })).toHaveCount(1);

     sql(`update public.booking_item_flight_segments set departs_at = departs_at - interval '1 day' where booking_item_id = '${booking.item}' and passenger_id = '${travellers[1]}'`);
     await page.goto(`/en/app/bookings/${booking.id}`);
     await expect(question).toHaveCount(2);
     await expect(question.filter({ hasText: asked })).toHaveCount(0);
     expect((await booking.cancel()).status()).toBe(200);
   });

   test("a hotel deadline after the check-in is refused, a right one is kept and stands on the agenda", async ({
     page,
     request,
   }) => {
     test.setTimeout(150_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const title = unique("Deadline");
     const booking = await newBooking(db, title, "hotel");
     const kept = () =>
       sql(
         `select count(*) || '|' || count(option_expires_at) || '|' || count(free_cancellation_ends_at)
            from public.booking_item_hotel_stays where booking_item_id = '${booking.item}'`,
       );

     await page.goto(`/en/app/bookings/${booking.id}`);
     const stay = { hotel_name: title, check_in_on: day(40), check_out_on: day(43), room_count: "1" };
     const form = await describe(page, "hotel", booking.item, {
       ...stay,
       option_expires_at: `${day(1)}T12:00`,
       free_cancellation_ends_at: `${day(41)}T12:00`,
     });
     await expect(form.locator("[data-error]").first()).toBeVisible();
     expect(kept()).toBe("0|0|0");

     await describe(page, "hotel", booking.item, {
       ...stay,
       option_expires_at: `${day(1)}T12:00`,
       free_cancellation_ends_at: `${day(2)}T12:00`,
     });
     await expect(page.locator('li[data-detail-kind="hotel"]')).toHaveCount(1);
     expect(kept()).toBe("1|1|1");

     await page.goto("/en/app/agenda");
     const line = page.locator("tr, li").filter({ hasText: title }).filter({ visible: true });
     await expect(line.filter({ hasText: "Free hotel cancellation ends" }).first()).toBeVisible();
     await booking.cancel();
   });

   test("the next follow-up of a lead is its earliest open follow-up task, and nothing once it is done", async ({
     page,
     request,
   }) => {
     test.setTimeout(120_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const title = unique("Follow-up");
     const lead = await made(
       await db.rpc("create_lead", leadBody(title)),
     );
     const follow = async (days: number) =>
       made(
         await db.rpc("create_task", {
           p_title: `${title} +${days}`,
           p_task_type_code: "follow_up",
           p_due_at: `${day(days)}T09:00:00Z`,
           p_related_entity_type: "lead",
           p_related_entity_id: lead,
         }),
       );
     const next = page.locator("dt", { hasText: en.Crm.followUp }).locator("xpath=following-sibling::dd[1]");
     const dayOf = (n: number) => new RegExp(`\\b0?${Number(day(n).slice(8))}\\b`);

     await page.goto(`/en/app/leads/${lead}`);
     const empty = (await next.innerText()).trim();
     const later = await follow(9);
     const sooner = await follow(4);
     await page.reload();
     await expect(next).toHaveText(dayOf(4));

     const finish = async (task: string) => {
       for (const status of ["in_progress", "completed"])
         expect((await db.rpc("advance_task", { p_task_id: task, p_to_status: status })).status()).toBe(204);
     };
     await finish(sooner);
     await page.reload();
     await expect(next).toHaveText(dayOf(9));
     await finish(later);
     await page.reload();
     expect(empty).not.toMatch(/\d/);
     await expect(next).toHaveText(empty);
   });

   test("the owner sets a branch's hours and a holiday; one factor or an employee cannot", async ({
     browser,
     page,
     request,
   }) => {
     test.setTimeout(300_000);
     const holiday = unique("Holiday");
     const branchName = unique("Hours");
     const tenant = sql(`select tenant_id from public.branches where id = '${SINAI.branch}'`);
     const holidays = () => count(`select count(*) from public.holidays where name = '${holiday}'`);
     const entry = { tenant_id: tenant, name: holiday, holiday_date: day(400) };

     await signIn(page, "en", accountEmail(test.info().project.name, "scheduler"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     // The password alone: the same person, before the second step.
     const half = api(request, await tokenOf(page.context()));
     expect((await half.post("holidays", entry)).ok()).toBe(false);
     expect((await half.rpc("set_branch_hours", { p_branch_id: SINAI.branch, p_periods: [] })).ok()).toBe(false);
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);

     const staffContext = await browser.newContext();
     const staffPage = await staffContext.newPage();
     await as(staffPage, "seller");
     const employee = api(request, await tokenOf(staffContext));
     expect((await employee.post("holidays", entry)).ok()).toBe(false);
     expect((await employee.rpc("set_branch_hours", { p_branch_id: SINAI.branch, p_periods: [] })).ok()).toBe(false);
     await staffContext.close();
     expect(holidays()).toBe(0);

     const db = api(request, await tokenOf(page.context()));
     const branch = await made(
       await db.rpc("create_branch", { p_name: branchName, p_slug: `hours-${randomUUID().slice(0, 8)}` }),
     );
     const periods = () => count(`select count(*) from public.branch_business_hours where branch_id = '${branch}'`);
     await page.goto("/en/app/admin/branches");
     const card = page.getByTestId("branch-card").filter({ hasText: branchName });
     const label = A.hoursNamed.replace("{name}", branchName);
     await expect(card.getByTestId("branch-hours")).toContainText(A.hoursNone);

     const hours = card.getByRole("form", { name: label });
     const time = (d: number, edge: string) => hours.locator(`[id="d${d}p0${edge}-${branch}"]`);
     const save = () => hours.getByRole("button", { name: A.saveChanges }).click();
     await unfold(page, label, card);
     await hours.locator('[name="always"]').uncheck();
     await save();
     await expect(hours.locator("[data-error]")).toContainText(A.hoursInvalid);
     expect(periods()).toBe(0);

     // Half a shift is refused. (A shift that closes before it opens is a night shift, so it is allowed.)
     await time(0, "opens").fill("17:00");
     await save();
     await expect(hours.locator("[data-error]")).toContainText(A.hoursInvalid);
     expect(periods()).toBe(0);

     await time(0, "opens").fill("09:00");
     await time(0, "closes").fill("17:00");
     await save();
     await expect(card.getByTestId("branch-hours")).not.toContainText(A.hoursNone);
     expect(periods()).toBe(1);
     await expectAccessible(page);

     await unfold(page, label, card);
     await hours.locator('[name="always"]').check();
     await save();
     await expect(card.getByTestId("branch-hours")).toContainText(A.hoursNone);
     expect(periods()).toBe(0);

     const row = page.getByTestId("holiday-row").filter({ hasText: holiday });
     await unfold(page, A.holidayAdd);
     const add = page.getByRole("form", { name: A.holidayAdd });
     await add.locator("#holidayName").fill(holiday);
     await add.locator("#holidayDate").fill(day(400));
     await add.getByRole("button", { name: A.holidayAdd }).click();
     await expect(row).toHaveCount(1);
     await expect(row).toContainText(A.holidayWholeCompany);
     expect(holidays()).toBe(1);
     // The same day, place and name once more stays one holiday, now every year.
     await page.goto("/en/app/admin/branches");
     await unfold(page, A.holidayAdd);
     await add.locator("#holidayName").fill(holiday);
     await add.locator("#holidayDate").fill(day(400));
     await add.locator("#recurring").check();
     await add.getByRole("button", { name: A.holidayAdd }).click();
     await expect(row).toContainText(A.holidayYearlyMark);
     await expect(row).toHaveCount(1);
     expect(holidays()).toBe(1);
     await page.goto("/ar/app/admin/branches");
     await expect(row).toHaveCount(1);
     await expectAccessible(page);
     await page.goto("/en/app/admin/branches");
     await page.getByRole("button", { name: A.holidayRemoveNamed.replace("{name}", holiday) }).click();
     await expect(row).toHaveCount(0);
     expect(holidays()).toBe(0);

     // History names each change once, with what stood before and after, newest first.
     const told = (about: string) => page.getByTestId("activity-entry").filter({ hasText: about }).getByTestId("activity-field");
     const [F, none] = [en.Activity.field, en.Activity.notSet];
     await page.goto("/en/app/admin/activity?event=branch_hours_changed");
     await expect(told(branchName)).toHaveText([`${F.day_0}: 09:00-17:00 → ${none}`, `${F.day_0}: ${none} → 09:00-17:00`]);
     await page.goto("/en/app/admin/activity?event=holiday_changed");
     await expect(told(holiday).filter({ hasText: holiday })).toHaveText([`${F.name}: ${holiday} → ${none}`, `${F.name}: ${none} → ${holiday}`]);
     await page.goto("/ar/app/admin/activity?event=branch_hours_changed");
     await expect(told(branchName).first().locator("bdi").first()).toHaveText("09:00-17:00");
     await expectAccessible(page);

     // Hours that came in another way, five shifts on one day and one to the second, survive a save that changes nothing.
     const stored = () =>
       sql(
         `select string_agg(opens_at || '-' || closes_at, ' ' order by opens_at)
            from public.branch_business_hours where branch_id = '${branch}'`,
       );
     const shifts = ["06:00:30", "08:00", "10:00", "12:00", "14:00"].map((opens) => ({
       day: 2,
       opens,
       closes: `${opens.slice(0, 2)}:45`,
     }));
     expect((await db.rpc("set_branch_hours", { p_branch_id: branch, p_periods: shifts })).ok()).toBe(true);
     const before = stored();
     expect(before.split(" ")).toHaveLength(5);
     await page.goto("/en/app/admin/branches");
     await unfold(page, label, card);
     const sent = page.waitForResponse((r) => r.request().method() === "POST");
     await save();
     expect((await sent).ok()).toBe(true);
     await expect(hours.locator("[data-error]")).toHaveCount(0);
     expect(stored()).toBe(before);

     // A branch with only a closed day is closed, not always open.
     expect((await db.rpc("set_branch_hours", { p_branch_id: branch, p_periods: [] })).ok()).toBe(true);
     expect((await db.post("branch_business_hours", { tenant_id: tenant, branch_id: branch, day_of_week: 5, is_closed: true })).ok()).toBe(true);
     await page.goto("/en/app/admin/branches");
     await expect(card.getByTestId("branch-hours")).toBeVisible();
     await expect(card.getByTestId("branch-hours")).not.toContainText(A.hoursNone);
   });
   ```

   The resulting file's Git blob is 7d25d7fdcd2f86660da21d5e30f962bddae0833a.

13. Check whether `apps/web/src/components/crm/readiness.tsx` contains `import { CalendarX2, CircleAlert, CircleCheck, CircleHelp, type LucideIcon, TriangleAlert } from "lucide-react";`; if so record Already Applied when its Git blob is 5ba1a742f09d4f6eab50d8a064090483f6b39339, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the readiness badge), and change nothing else:

   ```text
   import { CalendarX2, CircleAlert, CircleCheck, CircleHelp, type LucideIcon, TriangleAlert } from "lucide-react";
   import { Badge } from "@/components/ui/badge";
   import type { BookingLight } from "@/lib/crm";
   import type { Labels } from "./display";

   const SLATE = "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300";
   const LIGHT: Record<string, [LucideIcon, string]> = {
     ready: [CircleCheck, "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"],
     to_do: [CircleAlert, "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300"],
     urgent: [TriangleAlert, "border-destructive/25 bg-destructive/10 text-destructive"],
     no_date: [CalendarX2, SLATE],
     cannot_check: [CircleHelp, SLATE],
   };

   /** How far a booking is from ready to travel, in an icon and words, never colour alone. An ended booking has no light. */
   export function ReadinessBadge({ b, light }: { b: Labels; light: BookingLight | undefined }) {
     const look = light?.state_code ? LIGHT[light.state_code] : undefined;
     if (!light || !look) return null;
     const [Icon, tone] = look;
     return (
       <Badge variant="outline" data-testid="readiness" data-state={light.state_code} className={tone}>
         <Icon aria-hidden />
         {b(`readiness.${light.state_code}`, { count: light.open_count })}
       </Badge>
     );
   }
   ```

   The resulting file's Git blob is 5ba1a742f09d4f6eab50d8a064090483f6b39339.

14. Check whether `scripts/verify_invitations.py` contains `"""Invitations end to end on the local stack: the user-security Edge Function, real emails and real sign-ins.`; if so record Already Applied when its Git blob is 78a35a69f717d01319724a8787e29b9f636a748d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the invitation check with real local mail, links and sign-ins), and change nothing else:

   ```text
   """Invitations end to end on the local stack: the user-security Edge Function, real emails and real sign-ins.

   What pgTAP cannot reach: the email that goes out, the link that opens, and two sessions at once.
   Needs the edge-runtime and mailpit containers. Fixtures remain; reset before release verification.
   A stranger here is a real public sign-up with somebody else's address, on a stack that asks for a confirmed one.
   """
   import base64
   import hashlib
   import hmac
   import json
   import os
   import re
   import subprocess
   import sys
   import time
   import urllib.error
   import urllib.parse
   import urllib.request
   import uuid

   sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
   from verify_customer_concurrency import Session, psql, wait_blocked  # noqa: E402

   FAILED = []


   def check(name, ok, detail=''):
       print(f"  {'ok  ' if ok else 'FAIL'} {name}{'' if ok else '  ' + str(detail)[:200]}", flush=True)
       if not ok:
           FAILED.append(name)


   def stack():
       r = subprocess.run('npx supabase status -o json', shell=True, text=True, capture_output=True)
       s = json.loads(r.stdout[r.stdout.index('{'):])
       s['MAIL'] = s.get('MAILPIT_URL') or s.get('INBUCKET_URL')
       for key in ('API_URL', 'MAIL'):
           if urllib.parse.urlparse(s[key]).hostname not in ('127.0.0.1', 'localhost'):
               raise SystemExit(f'{key} is not local')
       return s


   def call(method, url, key, token=None, body=None):
       request = urllib.request.Request(url, method=method, data=None if body is None else json.dumps(body).encode(),
                                        headers={'apikey': key, 'Authorization': f'Bearer {token or key}',
                                                 'Content-Type': 'application/json'})
       try:
           with urllib.request.urlopen(request, timeout=30) as reply:
               return reply.status, json.loads(reply.read() or b'null')
       except urllib.error.HTTPError as refused:
           text = refused.read().decode()
           return refused.code, json.loads(text) if text.startswith('{') else text


   def signed(secret, sub):
       def part(data):
           return base64.urlsafe_b64encode(data).rstrip(b'=')
       head = part(b'{"alg":"HS256","typ":"JWT"}') + b'.' + part(json.dumps(
           {'sub': sub, 'role': 'authenticated', 'aud': 'authenticated', 'aal': 'aal2', 'exp': int(time.time()) + 3600}).encode())
       return (head + b'.' + part(hmac.new(secret.encode(), head, hashlib.sha256).digest())).decode()


   class Mail:
       def __init__(self, url, key):
           self.url, self.key, self.seen = url, key, set()

       def next(self, address, wait=8):
           """The newest unread email to this address, as (type, token hash), or None. Older ones count as read."""
           until = time.monotonic() + wait
           while time.monotonic() < until:
               found = call('GET', f"{self.url}/api/v1/search?query={urllib.parse.quote('to:' + address)}", self.key)[1]
               unread = [m['ID'] for m in found['messages'] if m['ID'] not in self.seen]
               if unread:
                   self.seen.update(unread)
                   html = call('GET', f"{self.url}/api/v1/message/{unread[0]}", self.key)[1]['HTML'].replace('&amp;', '&')
                   link = re.search(r'token(?:_hash)?=([\w-]+)&type=(\w+)', html)
                   return link.group(2), link.group(1)
               time.sleep(.25)
           return None


   def main():
       s = stack()
       api, anon, service = s['API_URL'], s['ANON_KEY'], s['SERVICE_ROLE_KEY']
       auth, mail = f'{api}/auth/v1', Mail(s['MAIL'], anon)
       run = uuid.uuid4().hex[:8]
       tenant, owner, owner_login = (str(uuid.uuid4()) for _ in range(3))
       people = {name: (str(uuid.uuid4()), f'{name}-{run}@example.test') for name in ('fresh', 'taken', 'again', 'linked', 'reset', 'earlier', 'race', 'queue')}
       psql(f"""
       insert into auth.users(id,email,email_confirmed_at) values('{owner_login}','owner-{run}@example.test',now());
       insert into public.tenants(id,name,slug,status) values('{tenant}','Invitations','inv-{run}','active');
       insert into public.subscriptions(tenant_id,subscription_plan_id,subscription_status_code)
         select '{tenant}',id,'active' from public.subscription_plans where plan_code='enterprise';
       insert into public.users(id,tenant_id,full_name,email,is_active,auth_user_id)
         values('{owner}','{tenant}','Owner','owner-{run}@example.test',true,'{owner_login}');
       insert into public.user_role_assignments(tenant_id,user_id,role_id,scope_type)
         select '{tenant}','{owner}',id,'tenant' from public.roles where code='owner';
       """ + ''.join(f"insert into public.users(id,tenant_id,full_name,email,is_active) values('{i}','{tenant}','{n}','{e}',true);"
                     for n, (i, e) in people.items()))
       caller = signed(s['JWT_SECRET'], owner_login)

       def invite(name, action='invite'):
           return call('POST', f'{api}/functions/v1/user-security', anon, caller, {'user_id': people[name][0], 'action': action})

       def sign_in(name, password):
           return call('POST', f'{auth}/token?grant_type=password', anon, None, {'email': people[name][1], 'password': password})[0] == 200

       def open_link(link):
           status, session = call('POST', f'{auth}/verify', anon, None, {'type': link[0], 'token_hash': link[1]})
           return session.get('access_token') if status == 200 else None

       def sign_up(name, password):
           """What anybody on the internet can do with an address that is not theirs."""
           status, answer = call('POST', f'{auth}/signup', anon, None, {'email': people[name][1], 'password': password})
           assert status == 200, answer
           check(f'signing up as {name} opens no session', 'access_token' not in answer and not sign_in(name, password))
           return psql(f"select id from auth.users where email='{people[name][1]}'")

       def join(session):
           status, joined = call('POST', f'{api}/rest/v1/rpc/activate_membership', anon, session, {})
           return status == 200 and bool(joined) and joined[0]['is_active']

       check('the stack asks for a confirmed address, as the hosted project must',
             call('GET', f'{auth}/settings', anon)[1]['mailer_autoconfirm'] is False)

       print('== a fresh address')
       status, body = invite('fresh')
       check('the invitation is accepted', status == 200, (status, body))
       link = mail.next(people['fresh'][1])
       check('an invitation email arrives', link is not None and link[0] == 'invite', link and link[0])
       session = open_link(link) if link else None
       check('its link signs the person in', session is not None)
       check('the link works once', link is not None and open_link(link) is None)
       chosen = f'Chosen-{run}-1!'
       status, body = call('PUT', f'{auth}/user', anon, session, {'password': chosen})
       check('they choose a password and sign in with it', status == 200 and sign_in('fresh', chosen), status)

       print('== the same person invited again before joining')
       status, body = invite('fresh')
       link = mail.next(people['fresh'][1])
       check('they get the choose-a-password email instead', status == 200 and link is not None and link[0] == 'recovery', (status, link and link[0]))
       check('the password they chose still works', sign_in('fresh', chosen))
       status, body = invite('fresh')
       check('a third one in the same second is refused as too many emails', status == 429, (status, body))
       check('and it leaves the password alone', sign_in('fresh', chosen))
       time.sleep(1.5)
       status, body = invite('fresh')
       check('after the wait it is sent', status == 200 and (mail.next(people['fresh'][1]) or [None])[0] == 'recovery', (status, body))

       print('== an address a stranger registered first')
       typed = f'Stranger-{run}-1!'
       sign_up('taken', typed)
       time.sleep(1.1)
       status, body = invite('taken')
       link = mail.next(people['taken'][1])
       check('the invitation email arrives', status == 200 and link is not None and link[0] == 'invite', (status, link and link[0]))
       session = open_link(link) if link else None
       check('its link signs the person in', session is not None)
       check("the stranger's password opens nothing after that", not sign_in('taken', typed))
       check('the person joins the company with the proven address', join(session))

       print('== the stranger signs up again after the invitation removed the password')
       sign_up('again', typed)
       time.sleep(1.1)
       check('the invitation goes out', invite('again')[0] == 200)
       time.sleep(1.1)
       second = f'Stranger-{run}-2!'
       sign_up('again', second)
       check('no password is kept', psql(f"select coalesce(encrypted_password,'')='' from auth.users where email='{people['again'][1]}'") == 't')
       session = open_link(mail.next(people['again'][1]))
       check('the newest email signs the person in, and they join', session is not None and join(session))
       check("neither of the stranger's passwords opens the account", not sign_in('again', typed) and not sign_in('again', second))

       print('== an unconfirmed account that another company already tied to its member')
       identity, elsewhere = sign_up('linked', typed), uuid.uuid4()
       psql(f"""insert into public.tenants(id,name,slug,status) values('{elsewhere}','Elsewhere','else-{run}','active');
       insert into public.users(tenant_id,full_name,email,is_active,auth_user_id)
         values('{elsewhere}','linked','{people['linked'][1]}',true,'{identity}');""")
       time.sleep(1.1)
       status, body = invite('linked')
       link = mail.next(people['linked'][1])
       check('the invitation email arrives', status == 200 and link is not None and link[0] == 'invite', (status, link and link[0]))
       session = open_link(link) if link else None
       check('its link signs the person in', session is not None)
       check("the stranger's password opens nothing after that", not sign_in('linked', typed))
       psql(f"update public.users set auth_user_id='{sign_up('reset', typed)}' where id='{people['reset'][0]}'")
       time.sleep(1.1)
       status, body = invite('reset', 'reset_password')
       link = mail.next(people['reset'][1])
       check('a password reset for such an account sends its email', status == 200 and link is not None and link[0] == 'recovery', (status, link and link[0]))
       check('its link signs the person in', link is not None and open_link(link) is not None)
       check("and the stranger's password opens nothing after that either", not sign_in('reset', typed))

       print('== a session from before the stack asked for confirmed addresses')
       status, user = call('POST', f'{auth}/admin/users', service, None,
                           {'email': people['earlier'][1], 'password': typed, 'email_confirm': True})
       assert status == 200, user
       old = call('POST', f'{auth}/token?grant_type=password', anon, None, {'email': people['earlier'][1], 'password': typed})[1]
       psql(f"update auth.users set email_confirmed_at=null where id='{user['id']}'")
       check('it cannot join while the address is unconfirmed', not join(old['access_token']))
       status, body = invite('earlier')
       session = open_link(mail.next(people['earlier'][1]))
       check('the invitation signs the person in', status == 200 and session is not None, (status, body))
       check('the earlier session cannot be used or renewed at sign-in', call('GET', f'{auth}/user', anon, old['access_token'])[0] == 403
             and call('POST', f'{auth}/token?grant_type=refresh_token', anon, None, {'refresh_token': old['refresh_token']})[0] == 400)
       check('and its password opens nothing', not sign_in('earlier', typed))
       # The data API reads the token, not the session: what was already handed out counts until it expires.
       held = json.loads(base64.urlsafe_b64decode(old['access_token'].split('.')[1] + '=='))
       check('its last access token runs out within the hour', held['exp'] - held['iat'] <= 3600, held['exp'] - held['iat'])
       print(f"  note until then the data API still lets that token join: {join(old['access_token'])}", flush=True)

       sessions = []
       try:
           print('== the person finishes an earlier invitation while a new one is being sent')
           identity = sign_up('race', typed)
           a, b = Session(f'inv_{run}_person', 'begin;'), Session(f'inv_{run}_invite', 'begin; set local role service_role;')
           sessions += [a, b]
           a.send(f"update auth.users set email_confirmed_at=now(), encrypted_password='just chosen' where id='{identity}';")
           a.ready()
           b.send(f"select 'cleared='||public.clear_unclaimed_password('{identity}');")
           wait_blocked(b, a)
           assert a.finish()[0] == 0
           code, output = b.finish()
           check('the invitation waits, then sees that the account has an owner', code == 0 and 'cleared=false' in output, output)
           check('the password just chosen stays', psql(f"select encrypted_password from auth.users where id='{identity}'") == 'just chosen')

           print("== two requests of one administrator at the limit")
           psql(f"""insert into app.user_security_requests(tenant_id,actor_user_id,target_user_id,action)
               select '{tenant}','{owner}','{people['queue'][0]}','invite'
               from generate_series(1, 19 - (select count(*)::int from app.user_security_requests where actor_user_id='{owner}'));""")
           claims = json.dumps({'sub': owner_login, 'role': 'authenticated', 'aal': 'aal2'})
           ask = f"select 'asked='||coalesce(public.request_user_security_action('{people['queue'][0]}','invite')::text,'yes');"
           start = f"begin; select set_config('request.jwt.claims','{claims}',true); set local role authenticated;"
           a, b = Session(f'inv_{run}_first', start), Session(f'inv_{run}_second', start)
           sessions += [a, b]
           a.send(ask)
           check('the twentieth request passes', 'asked=yes' in a.ready())
           b.send(ask)
           wait_blocked(b, a)
           assert a.finish()[0] == 0
           code, output = b.finish()
           check('the one that arrived beside it waits and is then refused', code != 0 and 'asked=' not in output, output)
           check('twenty are recorded, not twenty-one', psql(f"select count(*) from app.user_security_requests where actor_user_id='{owner}'") == '20')
       finally:
           for session in sessions:
               session.close()

       print(f"INVITATIONS: {'FAIL ' + str(len(FAILED)) if FAILED else 'PASS'}", flush=True)
       return 1 if FAILED else 0


   if __name__ == '__main__':
       sys.exit(main())
   ```

   The resulting file's Git blob is 78a35a69f717d01319724a8787e29b9f636a748d.

15. Check whether `supabase/tests/06_rls_initplan_wrapping_test.sql` contains `-- deeper, or stands in another subquery, does not count as fenced.`; if so record Already Applied when its Git blob is ab363c998c78306e21996cb5373365095c79f53b, and otherwise stop and report. Otherwise make exactly these 2 edits (test 06: every question a row rule asks is planned once), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(1);
   ```
   with
   ```text
   select plan(3);

   -- How many EXISTS of a rule do not themselves end with `offset 0`: brackets are matched four levels deep, and what is
   -- deeper, or stands in another subquery, does not count as fenced.
   create function pg_temp.unfenced(p_rule text) returns integer language plpgsql immutable as $$
   declare v_in text := '[^()]';
   begin
     for i in 1..4 loop v_in := '(?:[^()]|\(' || v_in || '*\))'; end loop;
     return regexp_count(p_rule, 'EXISTS \(') - regexp_count(p_rule, 'EXISTS \(' || v_in || '*\sOFFSET 0\)');
   end $$;
   ```

   b) immediately after the lines
   ```text
     'Every RLS policy referencing app.current_tenant_id() wraps it in a scalar subquery (InitPlan)');

   ```
   insert
   ```text
   -- An EXISTS without `offset 0` is planned twice, and the tables it asks ask others: the work doubles at every level.
   select is_empty(
     $$select tablename || '.' || policyname from pg_policies
        where schemaname = 'public'
          and pg_temp.unfenced(coalesce(qual, '') || ' ' || coalesce(with_check, '')) <> 0$$,
     'Every EXISTS in a row rule ends with offset 0, so it is planned once');
   select is(
     array[pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE ((x.id = y.id) AND (x.k = ( SELECT f() AS f))) OFFSET 0))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.id = y.id)))'),
           pg_temp.unfenced('((EXISTS ( SELECT 1 FROM public.a x WHERE (x.id = y.id))) AND (k = ( SELECT b.k FROM public.b LIMIT 1 OFFSET 0)))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = ( SELECT b.k FROM public.b OFFSET 0))))')],
     array[0, 1, 1, 1],
     'and an offset 0 that belongs to another subquery is not taken for its own');

   ```

   The resulting file's Git blob is ab363c998c78306e21996cb5373365095c79f53b.

16. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- Platform-only: the invitation function removes a password from an account without an ow`; if so record Already Applied when its Git blob is feadd89839939089585a9651a295c08ca659aae0, and otherwise stop and report. Otherwise make exactly these 6 edits (test 53: the public functions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('scheduled_job_health'),
   ```
   insert
   ```text
       -- Platform-only: the invitation function removes a password from an account without an owner (test 230).
       ('clear_unclaimed_password'),
   ```

   b) immediately after the lines
   ```text
       ('set_tenant_settings');

   ```
   insert
   ```text
   -- V1 step 2 (2026-12-26): trip readiness and the branch hours and holidays the lead clock follows. All SECURITY
   -- INVOKER. booking_readiness and bookings_readiness show only bookings the caller may already see; set_branch_hours needs MANAGE_BRANCHES
   -- and remove_holiday needs that key or MANAGE_TENANT_SETTINGS, both with the second sign-in step.
   insert into _expected_endpoints (name) values
       ('booking_readiness'),
       ('bookings_readiness'),
       ('remove_holiday'),
       ('set_branch_hours');

   ```

   c) replace the line
   ```text
     134,
   ```
   with
   ```text
     139,
   ```

   d) replace the line
   ```text
     'POSITIVE CONTROL: 134 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 139 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   e) replace the lines
   ```text
   -- =============================================================================================
   select is(
     (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
   ```
   with
   ```text
   -- =============================================================================================
   select is(
     (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('leads_with_follow_up'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
   ```

   f) replace the line
   ```text
     (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
   ```
   with
   ```text
     (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('leads_with_follow_up'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
   ```

   The resulting file's Git blob is feadd89839939089585a9651a295c08ca659aae0.

17. Check whether `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` contains `'bookings_departure_lines (invoker), correct_passenger_manifest (invoker), link_passenger_`; if so record Already Applied when its Git blob is ee1c78e31ae67c8df26f2a1c166195dd7c06881c, and otherwise stop and report. Otherwise make exactly this one edit (test 104: the hotel stay columns), each matched once, and change nothing else:

   a) replace the line
   ```text
     'booking_departure_checklist (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',
   ```
   with
   ```text
     'bookings_departure_lines (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',
   ```

   The resulting file's Git blob is ee1c78e31ae67c8df26f2a1c166195dd7c06881c.

18. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select throws_ok($q$select * from app.bookings_departure_lines(null::uuid[])$q$,'P0001','n`; if so record Already Applied when its Git blob is e54eb986a6c4df897f9738ac818d76804d51cc01, and otherwise stop and report. Otherwise make exactly these 2 edits (test 195: the new functions without an active company), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(105);
   ```
   with
   ```text
   select plan(110);
   ```

   b) immediately after the lines
   ```text
   select throws_ok($q$select app.withdraw_finance_approval(null::uuid, null::text)$q$,'P0001','no active tenant for caller','app.withdraw_finance_approval refuses a caller with no active tenant');

   ```
   insert
   ```text
   select throws_ok($q$select * from app.bookings_departure_lines(null::uuid[])$q$,'P0001','no active tenant for caller','app.bookings_departure_lines refuses a caller with no active tenant');
   select throws_ok($q$select * from app.booking_readiness(null::uuid)$q$,'P0001','no active tenant for caller','app.booking_readiness refuses a caller with no active tenant');
   select throws_ok($q$select * from app.bookings_readiness(null::uuid[])$q$,'P0001','no active tenant for caller','app.bookings_readiness refuses a caller with no active tenant');
   select throws_ok($q$select * from app.set_branch_hours(null::uuid, null::jsonb)$q$,'P0001','no active tenant for caller','app.set_branch_hours refuses a caller with no active tenant');
   select throws_ok($q$select * from app.remove_holiday(null::uuid)$q$,'P0001','no active tenant for caller','app.remove_holiday refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is e54eb986a6c4df897f9738ac818d76804d51cc01.

19. Check whether `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` contains `select is(pg_temp.chk('1f1','ticket'), 'P521:ok, P522:no_segment, -:no_segment', 'a flight`; if so record Already Applied when its Git blob is fc60a352ffb510fdceaad117448526d4368c95a0, and otherwise stop and report. Otherwise make exactly these 4 edits (test 223: a traveller without the flight back is named), each matched once, and change nothing else:

   a) replace the line
   ```text
   select is(pg_temp.chk('f1','ticket'), 'P501:ok, P501:ok, P502:no_ticket, P502:no_ticket, P503:no_ticket, -:no_segment', 'each live flight needs a ticket, and a flight item needs a flight');
   ```
   with
   ```text
   select is(pg_temp.chk('f1','ticket'), 'P501:ok, P501:ok, P502:no_ticket, P502:no_ticket, P503:no_ticket, P503:flights_differ, -:flights_differ, -:no_segment', 'each live flight needs a ticket, a traveller without the flight out is asked about by name, two flights back on one route are asked about once, and a flight item needs a flight');
   ```

   b) replace the line
   ```text
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '14,2,none',
   ```
   with
   ```text
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '16,2,none',
   ```

   c) replace the line
   ```text
   select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 14, 'and the number is the one the checklist gives');
   ```
   with
   ```text
   select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 16, 'and the number is the one the checklist gives');
   ```

   d) replace the line
   ```text
   select is(pg_temp.chk('1f1','ticket'), 'P521:ok, -:no_segment', 'a flight item whose only flight was removed has no flight');
   ```
   with
   ```text
   select is(pg_temp.chk('1f1','ticket'), 'P521:ok, P522:no_segment, -:no_segment', 'a flight item whose only flight was removed has no flight, and neither has a traveller whose own was');
   ```

   The resulting file's Git blob is fc60a352ffb510fdceaad117448526d4368c95a0.

20. Check whether `supabase/tests/230_invite_a_member_to_sign_in_test.sql` contains `-- A password is removed only from an account whose address nobody has proven, also when a`; if so record Already Applied when its Git blob is 6cad3527d787702a7452db9f49c25afb56c5dc0a, and otherwise stop and report. Otherwise make exactly these 2 edits (test 230: whose password an invitation may clear), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(34);
   ```
   with
   ```text
   select plan(45);
   ```

   b) immediately after the line
   ```text
             'c3750000-0000-0000-0000-0000000000c1'::uuid, 'and it is linked to them');
   ```
   insert
   ```text

   -- A password is removed only from an account whose address nobody has proven, also when a membership already holds it.
   select set_config('request.jwt.claims', '', true);
   insert into auth.users (id, email, email_confirmed_at) values
     ('c3750000-0000-0000-0000-0000000000c3','proven375@example.com', now()),
     ('c3750000-0000-0000-0000-0000000000c4','held375@example.com', null);
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c3750000-0000-0000-0000-000000000022','c3750000-0000-0000-0000-000000000002','Held','held375@example.com',true,'c3750000-0000-0000-0000-0000000000c4');
   update auth.users set encrypted_password = 'typed by ' || email where id::text like 'c3750000-%c_';
   set local role service_role;
   select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2'), true, 'the password a stranger typed for an unproven address is removed');
   select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c1'), false, 'a member who joined has an owner');
   select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c3'), false, 'so has an address its owner proved but has not joined with');
   select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c4'), true, 'a membership is no proof of the address: that password goes too');
   select is(public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000ff'), false, 'an account that does not exist is not cleared');
   select is(public.clear_unclaimed_password(null), false, 'nor is no account at all');
   reset role;
   select results_eq($$ select email::text, encrypted_password::text from auth.users where id::text like 'c3750000-%c_' order by id $$,
     $$ values ('New375@example.com','typed by New375@example.com'), ('stranger375@example.com',''),
               ('proven375@example.com','typed by proven375@example.com'), ('held375@example.com','') $$,
     'only the passwords of unproven addresses are gone; the two owners keep theirs');
   select ok(not has_function_privilege('authenticated', 'app.clear_unclaimed_password(uuid)', 'execute')
             and not has_function_privilege('anon', 'app.clear_unclaimed_password(uuid)', 'execute'),
             'the function behind the door is the platform''s alone');
   select pg_temp.as_user('c3750000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2') $$, '42501', null, 'an owner cannot call it');
   reset role;
   set local role anon;
   select throws_ok($$ select public.clear_unclaimed_password('c3750000-0000-0000-0000-0000000000c2') $$, '42501', null, 'neither can a visitor');
   reset role;
   select is((select count(*)::int from pg_proc where proname = 'clear_unclaimed_password' and prosecdef), 1, 'only the inner function runs as its owner');
   ```

   The resulting file's Git blob is 6cad3527d787702a7452db9f49c25afb56c5dc0a.

21. Check whether `supabase/tests/231_a_stopped_job_is_reported_test.sql` contains `-- 30-35. A job that is gone or switched off leaves no history to judge, so its absence is`; if so record Already Applied when its Git blob is e84a5231204705809cccfb2eee4ff8b81a33443e, and otherwise stop and report. Otherwise make exactly these 2 edits (test 231: the job list equals the scheduled jobs), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(29);
   ```
   with
   ```text
   select plan(35);
   ```

   b) immediately after the lines
   ```text
   reset role;

   ```
   insert
   ```text
   -- 30-35. A job that is gone or switched off leaves no history to judge, so its absence is the finding.
   select set_eq('select app.required_scheduled_jobs()', $$select jobname from cron.job where jobname not like 't231-%'$$,
     'the list of required jobs is exactly what the product schedules');
   select is((select count(*)::int from app.scheduled_job_health() where finding_type_code = 'job_missing'), 0,
     'with every job in place nothing is missing');
   select cron.unschedule('staff-reminders');
   select is(pg_temp.said('staff-reminders'), 'job_missing:1', 'a job that was removed is reported');
   select cron.alter_job((select jobid from cron.job where jobname = 'subscription-lifecycle'), active := false);
   select isnt_empty($$select 1 from app.scheduled_job_health() where job_name = 'subscription-lifecycle' and finding_type_code = 'job_missing'$$,
     'and so is a job that was switched off');
   select is((select count(*)::int from app.scheduled_job_health() where finding_type_code = 'job_missing'), 2,
     'the jobs still in place are not');
   select ok(not has_function_privilege('authenticated', 'app.required_scheduled_jobs()', 'execute')
             and not has_function_privilege('anon', 'app.required_scheduled_jobs()', 'execute'), 'the list is not a tenant''s to read');

   ```

   The resulting file's Git blob is e84a5231204705809cccfb2eee4ff8b81a33443e.

22. Check whether `supabase/tests/257_money_and_documents_are_written_once_test.sql` contains `-- A newer version that still waits takes nothing out of the lists: the earlier version st`; if so record Already Applied when its Git blob is 8f2de230567e3f36166caee50d1ede8accf79f6a, and otherwise stop and report. Otherwise make exactly these 2 edits (test 257: a waiting newer version leaves the document in its lists), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(120);
   ```
   with
   ```text
   select plan(122);
   ```

   b) immediately after the lines
   ```text
   select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 1::bigint, 'DOC-11: and in the reminders');
   set local role authenticated;
   ```
   insert
   ```text
   -- A newer version that still waits takes nothing out of the lists: the earlier version stays the document.
   select public.add_document_version(pg_temp.id(k), 'newer.pdf', 'pdf', 70) from unnest(array['soon', 'bill']) k;
   select is(concat_ws(' ', pg_temp.id('soon') = any (app.documents_awaiting_file()), pg_temp.id('bill') = any (app.documents_awaiting_file()), pg_temp.seen(),
     (select count(*) from app.financial_documents() where document_id = pg_temp.id('bill'))), 't t 1 1 1', 'DOC-11: a document whose newer version waits stays in all three lists');
   reset role;
   select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 1::bigint, 'DOC-11: and in the reminders, once');
   set local role authenticated;
   ```

   The resulting file's Git blob is 8f2de230567e3f36166caee50d1ede8accf79f6a.

23. Check whether `scripts/verify_database.sql` contains `-- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 699`; if so record Already Applied when its Git blob is 3e473cf1a991d1a2b414cba02d4927ead6fb403d, and otherwise stop and report. Otherwise make exactly these 3 edits (the database smoke test: 699 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 696 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 699 catalog
   ```

   b) replace the line
   ```text
       if n <> 696 then raise exception 'CHECK 6b FAILED: expected 696 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 696 -> 699: (20261227090000) registered branch_hours_changed and holiday_changed on event_type, and (20261227100000)
       -- hotel_deadline on notification_type.
       if n <> 699 then raise exception 'CHECK 6b FAILED: expected 699 catalog_values, found %', n; end if;
   ```

   c) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/696 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/699 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 3e473cf1a991d1a2b414cba02d4927ead6fb403d.

24. Check whether `supabase/functions/user-security/index.ts` contains `// database therefore removes that password BEFORE the email goes out, in one step that le`; if so record Already Applied when its Git blob is bf1cfff814b334b72b47c55f342813ec08b178a5, and otherwise stop and report. Otherwise make exactly these 6 edits (the user-security Edge Function), each matched once, and change nothing else:

   a) replace the lines
   ```text
   // password is therefore replaced with a random one BEFORE the email goes out; if that fails, no email is
   // sent. A confirmed account proves its owner reads that mailbox: it gets the ordinary password email.
   ```
   with
   ```text
   // database therefore removes that password BEFORE the email goes out, in one step that leaves a confirmed
   // account alone (`clear_unclaimed_password`); if that fails, no email is sent. The link of a password reset
   // confirms the address too, so a reset takes the same step first. A confirmed
   // account proves its owner reads that mailbox: it keeps its password and gets the ordinary password email,
   // also when the owner confirmed it while this request was running.
   ```

   b) replace the lines
   ```text

   // A password nobody knows, in every character class Auth may ask for, within its 72 bytes.
   const deadPassword = () => `Aa1!${crypto.randomUUID()}`;

   ```
   with
   ```text

   ```

   c) replace the lines
   ```text
         let sendError;
         if (error) {
           if (error.code !== "email_exists") throw error;
           ({ error: sendError } = await sendPasswordEmail(email));
         } else {
           const { error: passwordError } = await admin.auth.admin.updateUserById(data.user.id, { password: deadPassword() });
           if (passwordError) throw passwordError;
   ```
   with
   ```text
         if (error && error.code !== "email_exists") throw error;
         let hasOwner = error !== null;
         let sendError = null;
         if (!hasOwner) {
           const { data: cleared, error: clearError } = await admin.rpc("clear_unclaimed_password", { p_auth_user_id: data.user!.id });
           if (clearError) throw clearError;
           hasOwner = cleared !== true;
         }
         if (!hasOwner) {
   ```

   d) immediately after the line
   ```text
           ({ error: sendError } = await admin.auth.admin.inviteUserByEmail(email));
   ```
   insert
   ```text
           hasOwner = sendError?.code === "email_exists";
   ```

   e) immediately after the lines
   ```text
           hasOwner = sendError?.code === "email_exists";
         }
   ```
   insert
   ```text
         if (hasOwner) ({ error: sendError } = await sendPasswordEmail(email));
   ```

   f) immediately after the line
   ```text
         if (!email) return reply(409, { error: "no_email", message: "the member has no email to send a reset to" });
   ```
   insert
   ```text
         const { error: clearError } = await admin.rpc("clear_unclaimed_password", { p_auth_user_id: authUserId });
         if (clearError) throw clearError;
   ```

   The resulting file's Git blob is bf1cfff814b334b72b47c55f342813ec08b178a5.

25. Check whether `supabase/functions/job-health/index.ts` contains `// every job that stopped and every job that is gone. It is readable by the platform alone`; if so record Already Applied when its Git blob is c5d64d3801343559302566bc026bed57a7e31778, and otherwise stop and report. Otherwise make exactly these 5 edits (the job-health Edge Function), each matched once, and change nothing else:

   a) replace the lines
   ```text
   // `public.scheduled_job_health()` returns a row for every item a job could not finish, every job whose last runs failed
   // and every job that stopped. It is readable by the platform alone. This function reads it with the key the Edge runtime
   ```
   with
   ```text
   // `public.scheduled_job_health()` returns a row for every item a job could not finish, every job whose last runs failed,
   // every job that stopped and every job that is gone. It is readable by the platform alone. This function reads it with the key the Edge runtime
   ```

   b) replace the line
   ```text
   // WHAT A STRANGER CAN COST US: one database read a minute per running copy, because the verdict is kept that long.
   ```
   with
   ```text
   // WHAT A STRANGER CAN COST US: one database read a minute per running copy, because the verdict is kept that long,
   // and callers that arrive while a read is under way wait for that one.
   ```

   c) immediately after the line
   ```text
   let kept: { ok: boolean; at: number } | null = null;
   ```
   insert
   ```text
   let asking: Promise<boolean> | null = null;
   ```

   d) replace the lines
   ```text
   async function verdict(): Promise<boolean> {
     if (kept && Date.now() - kept.at < KEEP_MS) return kept.ok;
   ```
   with
   ```text
   async function ask(): Promise<boolean> {
   ```

   e) immediately after the lines
   ```text
     return kept.ok;
   }

   ```
   insert
   ```text
   async function verdict(): Promise<boolean> {
     if (kept && Date.now() - kept.at < KEEP_MS) return kept.ok;
     asking ??= ask().finally(() => {
       asking = null;
     });
     return await asking;
   }

   ```

   The resulting file's Git blob is c5d64d3801343559302566bc026bed57a7e31778.

26. Check whether `supabase/config.toml` contains `# The hosted project must have this on too ("Confirm email"): a membership is claimed by a`; if so record Already Applied when its Git blob is 00e0b30958fece2a2a3b50855adb3fa7fe4f2812, and otherwise stop and report. Otherwise make exactly this one edit (the local sign-in settings: an address must be confirmed), each matched once, and change nothing else:

   a) replace the lines
   ```text
   # If enabled, users need to confirm their email address before signing in.
   enable_confirmations = false
   ```
   with
   ```text
   # If enabled, users need to confirm their email address before signing in.
   # The hosted project must have this on too ("Confirm email"): a membership is claimed by a confirmed address, and without
   # this Auth calls every address confirmed that somebody typed.
   enable_confirmations = true
   ```

   The resulting file's Git blob is 00e0b30958fece2a2a3b50855adb3fa7fe4f2812.

27. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `- hotel_deadline`; if so record Already Applied when its Git blob is 7174b808398a5bee8e654b74ebf0c399a15dd46f, and otherwise stop and report. Otherwise make exactly this one edit (canon 25: the hotel deadline notification), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - ticketing_deadline
   ```
   insert
   ```text
   - hotel_deadline
   ```

   The resulting file's Git blob is 7174b808398a5bee8e654b74ebf0c399a15dd46f.

28. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## branch_hours_changed`; if so record Already Applied when its Git blob is 4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6, and otherwise stop and report. Otherwise make exactly this one edit (canon 27: the two new events), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   A company changed its name, legal name, phone, email or default currency, through `public.update_company_details` or directly (`20261223100000`). The payload holds the previous and the current values.

   ```
   insert
   ```text
   ## branch_hours_changed

   Severity: info

   A branch's opening hours changed, through `public.set_branch_hours` (one entry for one save) or by a direct write of one period (`20261227090000`). The payload holds the hours of each affected day before and after.

   ## holiday_changed

   Severity: info

   A holiday was added, changed or removed, for the whole company or for one branch (`20261227090000`). The payload holds its name, date, yearly mark and branch before and after; an added one has no value before, a removed one none after.

   ```

   The resulting file's Git blob is 4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6.

29. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `). A password someone typed for`; if so record Already Applied when its Git blob is a843f236713c4bc2e82e89a119ff02eb95faad10, and otherwise stop and report. Otherwise make exactly this one edit (canon 28: who clears an unowned password), each matched once, and change nothing else:

   a) replace the line
   ```text
     for an active member with no sign-in identity, so it returns NULL (`20261224100000`). The Auth admin call lives only
   ```
   with
   ```text
     for an active member with no sign-in identity, so it returns NULL (`20261224100000`). A password someone typed for
     that address before it was confirmed is cleared first by `public.clear_unclaimed_password` (service role only); one
     the person chose for a confirmed address is kept (`20261227080000`); a password reset does the same. The Auth admin call lives only
   ```

   The resulting file's Git blob is a843f236713c4bc2e82e89a119ff02eb95faad10.

30. Check whether `apps/web/scripts/local-fixture.mjs` contains `* scheduler: a third, for a branch's hours and holidays (the readiness spec); each enrols`; if so record Already Applied when its Git blob is 8cf1c750d512260e9afd73b6e75cf61f3db45957, and otherwise stop and report. Otherwise make exactly these 4 edits (the local test company), each matched once, and change nothing else:

   a) replace the line
   ```text
   /** Two more CEOs, for the control spec (F4): controller, the features and who may use them; curator, the lists and the activity log. */
   ```
   with
   ```text
   /**
    * Two more CEOs, for the control spec (F4): controller, the features and who may use them; curator, the lists and the activity log.
    * scheduler: a third, for a branch's hours and holidays (the readiness spec); each enrols TOTP in its one test.
    */
   ```

   b) immediately after the line
   ```text
     curator: { tenant: "c", role: "ceo", name: "Samia Refaat" },
   ```
   insert
   ```text
     scheduler: { tenant: "c", role: "ceo", name: "Nadia Shaker" },
   ```

   c) replace the line
   ```text
     update public.leads set next_follow_up_at = now() + interval '1 day' where id = l;
   ```
   with
   ```text
     perform public.create_task(p_title => 'Follow up the Umrah package', p_task_type_code => 'follow_up', p_owner_user_id => '${employee}',
       p_due_at => now() + interval '1 day', p_related_entity_type => 'lead', p_related_entity_id => l);
   ```

   d) replace the line
   ```text
     update public.leads set next_follow_up_at = now() + interval '3 days' where id = l;
   ```
   with
   ```text
     perform public.create_task(p_title => 'Follow up the Sharm El Sheikh hotel', p_task_type_code => 'follow_up', p_owner_user_id => '${employee}',
       p_due_at => now() + interval '3 days', p_related_entity_type => 'lead', p_related_entity_id => l);
   ```

   The resulting file's Git blob is 8cf1c750d512260e9afd73b6e75cf61f3db45957.

31. Check whether `apps/web/scripts/seed-training.mjs` contains `perform public.create_task(p_title => 'Follow up the qualified lead', p_task_type_code =>`; if so record Already Applied when its Git blob is 6fa8936268c8e4f4d228caf2d880fd40ca2ab203, and otherwise stop and report. Otherwise make exactly this one edit (the training company), each matched once, and change nothing else:

   a) replace the line
   ```text
     update public.leads set next_follow_up_at = now() + interval '2 days' where id = (select id from training_leads where k = 'qualified');
   ```
   with
   ```text
     perform public.create_task(p_title => 'Follow up the qualified lead', p_task_type_code => 'follow_up',
       p_due_at => now() + interval '2 days', p_related_entity_type => 'lead', p_related_entity_id => id) from training_leads where k = 'qualified';
   ```

   The resulting file's Git blob is 6fa8936268c8e4f4d228caf2d880fd40ca2ab203.

32. Check whether `apps/web/src/lib/database.types.ts` contains `},"leads_with_follow_up": {`; if so record Already Applied when its Git blob is 3139c1ccee9db51e80393e7a65d5c8927d6803ab, and otherwise stop and report. Otherwise make exactly these 16 edits (the generated database types), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         foreignKeyName: "attribution_clicks_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "attribution_clicks_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   b) replace the line
   ```text
                       "board_basis_code": string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city": string | null,"confirmation_number": string | null,"country_code": string | null,"created_at": string,"created_by": string | null,"hotel_name": string,"id": string,"is_active": boolean,"removed_at": string | null,"removed_by": string | null,"room_count": number,"room_type": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
   ```
   with
   ```text
                       "board_basis_code": string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city": string | null,"confirmation_number": string | null,"country_code": string | null,"created_at": string,"created_by": string | null,"free_cancellation_ends_at": string | null,"hotel_name": string,"id": string,"is_active": boolean,"option_expires_at": string | null,"removed_at": string | null,"removed_by": string | null,"room_count": number,"room_type": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
   ```

   c) replace the line
   ```text
                       "board_basis_code"?: string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"hotel_name": string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
   ```
   with
   ```text
                       "board_basis_code"?: string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"free_cancellation_ends_at"?: string | null,"hotel_name": string,"id"?: string,"is_active"?: boolean,"option_expires_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
   ```

   d) replace the line
   ```text
                       "board_basis_code"?: string | null,"booking_item_id"?: string,"check_in_on"?: string,"check_out_on"?: string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"hotel_name"?: string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
   ```
   with
   ```text
                       "board_basis_code"?: string | null,"booking_item_id"?: string,"check_in_on"?: string,"check_out_on"?: string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"free_cancellation_ends_at"?: string | null,"hotel_name"?: string,"id"?: string,"is_active"?: boolean,"option_expires_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
   ```

   e) immediately after the lines
   ```text
         foreignKeyName: "bookings_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "bookings_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   f) immediately after the lines
   ```text
         foreignKeyName: "conversations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "conversations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   g) immediately after the lines
   ```text
         foreignKeyName: "lead_assignments_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "lead_assignments_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   h) immediately after the lines
   ```text
         foreignKeyName: "lead_interactions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "lead_interactions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   i) immediately after the lines
   ```text
         foreignKeyName: "lead_tags_lead_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "lead_tags_lead_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   j) immediately after the lines
   ```text
         foreignKeyName: "offline_conversions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "offline_conversions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   k) immediately after the lines
   ```text
         foreignKeyName: "quotations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "quotations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads_with_follow_up"
         referencedColumns: ["tenant_id","id"]
   ```

   l) immediately after the lines
   ```text
                       "expected_value_total": number | null,"lead_count": number | null,"lead_source_code": string,"lead_status_code": string,"owner_user_id": string | null,"requested_service_type_code": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
   ```
   insert
   ```text
                     ]
                   },"leads_with_follow_up": {
                     Row: {
                       "assigned_user_id": string | null,"attribution_click_id": string | null,"branch_id": string,"closed_at": string | null,"closure_reason_code": string | null,"created_at": string,"customer_id": string | null,"customer_name_snapshot": string | null,"customer_phone_snapshot": string | null,"department_id": string,"expected_value": number | null,"follow_up_due_at": string | null,"id": string,"is_archived": boolean,"last_contact_at": string | null,"lead_source_code": string,"lead_status_code": string,"priority_code": string | null,"requested_service_type_code": string | null,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Relationships: [
                       {
         foreignKeyName: "leads_assigned_user_id_fkey"
         columns: ["tenant_id","assigned_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_attribution_click_id_fkey"
         columns: ["tenant_id","attribution_click_id"]
   isOneToOne: false
         referencedRelation: "attribution_clicks"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
   ```

   m) immediately after the lines
   ```text
                 "currency_code": string,"due_date": string,"invoice_id": string,"invoice_number": string,"is_overdue": boolean,"outstanding_amount": number,"paid_amount": number,"status_code": string,"total_amount": number
               }[]
                              },
   ```
   insert
   ```text
   "booking_readiness":
   { Args: { "p_booking_id": string }; Returns: {
                 "booking_id": string,"lines": Json,"open_count": number,"state_code": string,"travel_on": string,"unseen_count": number
               }[]
                              },
   "bookings_readiness":
   { Args: { "p_booking_ids": (string)[] }; Returns: {
                 "booking_id": string,"open_count": number,"state_code": string,"travel_on": string,"unseen_count": number
               }[]
                              },
   ```

   n) immediately after the lines
   ```text
                 "action_code": string,"attempt_count": number,"finding_id": string,"storage_path": string,"tenant_id": string
               }[]
                              },
   ```
   insert
   ```text
   "clear_unclaimed_password":
   { Args: { "p_auth_user_id": string }; Returns: boolean
                              },
   ```

   o) immediately after the lines
   ```text
   { Args: { "p_code": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "remove_holiday":
   { Args: { "p_holiday_id": string }; Returns: string
                              },
   ```

   p) immediately after the lines
   ```text
   { Args: { "p_branch_id": string,"p_is_active": boolean }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_branch_hours":
   { Args: { "p_branch_id": string,"p_periods": Json }; Returns: number
                              },
   ```

   The resulting file's Git blob is 3139c1ccee9db51e80393e7a65d5c8927d6803ab.

33. Check whether `apps/web/src/lib/crm.ts` contains `import type { Database as Schema } from "./database.types";`; if so record Already Applied when its Git blob is ac1c9a64ef771ca78754f0d16aa5862161dd709c, and otherwise stop and report. Otherwise make exactly these 11 edits (the record reads), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { countryList } from "./countries";
   ```
   insert
   ```text
   import type { Database as Schema } from "./database.types";
   ```

   b) replace the line
   ```text
     "id, title, lead_status_code, assigned_user_id, priority_code, requested_service_type_code, expected_value, next_follow_up_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";
   ```
   with
   ```text
     "id, title, lead_status_code, assigned_user_id, priority_code, requested_service_type_code, expected_value, follow_up_due_at, last_contact_at, created_at, customer_name_snapshot, customer:customers!leads_customer_id_fkey(id, full_name), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name)";
   ```

   c) replace the line
   ```text
       supabase.from("leads").select(LEAD_ROW).eq("customer_id", id).eq("is_archived", false).order("created_at", { ascending: false }),
   ```
   with
   ```text
       supabase.from("leads_with_follow_up").select(LEAD_ROW).eq("customer_id", id).eq("is_archived", false).order("created_at", { ascending: false }),
   ```

   d) replace the line
   ```text
     let query = supabase.from("leads").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
   ```
   with
   ```text
     let query = supabase.from("leads_with_follow_up").select(LEAD_ROW, { count: "exact" }).eq("is_archived", false);
   ```

   e) replace the line
   ```text
     else if (sort === "follow_up") query = query.order("next_follow_up_at", { ascending: true, nullsFirst: false });
   ```
   with
   ```text
     else if (sort === "follow_up") query = query.order("follow_up_due_at", { ascending: true, nullsFirst: false });
   ```

   f) replace the lines
   ```text
     const { data: lead, error } = await supabase
       .from("leads")
   ```
   with
   ```text
     const { data: lead, error } = await supabase
       .from("leads_with_follow_up")
   ```

   g) replace the line
   ```text
         "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, next_follow_up_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
   ```
   with
   ```text
         "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, follow_up_due_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
   ```

   h) immediately after the line
   ```text
       mayManageBranches: keys.has("MANAGE_BRANCHES"),
   ```
   insert
   ```text
       mayManageHolidays: keys.has("MANAGE_BRANCHES") || keys.has("MANAGE_TENANT_SETTINGS"),
   ```

   i) immediately after the lines
   ```text
     return data.map((b) => ({ ...b, departments: [...b.departments].sort((x, y) => x.name.localeCompare(y.name)) }));
   });

   ```
   insert
   ```text
   /** Every branch's opening hours, one row per period. A branch without a row has no fixed hours. */
   export const listBranchHours = cache(async () => {
     const supabase = await database();
     return everyRow("the branches' opening hours", (from, to) =>
       supabase
         .from("branch_business_hours")
         .select("id, branch_id, day_of_week, opens_at, closes_at, is_closed", { count: "exact" })
         .order("branch_id")
         .order("day_of_week")
         .order("opens_at")
         .order("id")
         .range(from, to),
     );
   });

   /** The company's holidays; no branch means the whole company. */
   export const listHolidays = cache(async () => {
     const supabase = await database();
     return everyRow("the holidays", (from, to) =>
       supabase
         .from("holidays")
         .select("id, branch_id, name, holiday_date, is_recurring", { count: "exact" })
         .order("holiday_date")
         .order("name")
         .order("id")
         .range(from, to),
     );
   });

   ```

   j) replace the lines
   ```text
   /** What still stands between a booking and its departure: passports, visas, tickets and the balance. */
   export async function getDepartureChecklist(bookingId: string) {
     const { data, error } = await (await database()).rpc("booking_departure_checklist", { p_booking_id: bookingId });
     if (error) fail("the departure checklist", error);
     return data;
   ```
   with
   ```text
   /** One line of what still stands between a booking and its departure: passports, visas, tickets, suppliers and the balance. */
   export type DepartureLine = Schema["public"]["Functions"]["booking_departure_checklist"]["Returns"][number];

   /** One booking's readiness light and the checklist it was counted from, from one read, so the two can never disagree. */
   export async function getBookingReadiness(bookingId: string) {
     const { data, error } = await (await database()).rpc("booking_readiness", { p_booking_id: bookingId });
     if (error) fail("the booking readiness", error);
     const light = data.at(0);
     return { light, checks: (light?.lines ?? []) as unknown as DepartureLine[] };
   }

   /** The readiness light of each of these bookings, by booking: its checklist, counted by the database in one call. */
   export async function getBookingsReadiness(ids: string[]) {
     if (!ids.length) return new Map<string, never>();
     const { data, error } = await (await database()).rpc("bookings_readiness", { p_booking_ids: ids });
     if (error) fail("the booking readiness", error);
     return new Map(data.map((row) => [row.booking_id, row]));
   ```

   k) immediately after the lines
   ```text
     return new Map(data.map((row) => [row.booking_id, row]));
   }
   ```
   insert
   ```text
   export type BookingLight = Awaited<ReturnType<typeof getBookingsReadiness>> extends Map<string, infer Row> ? Row : never;
   ```

   The resulting file's Git blob is ac1c9a64ef771ca78754f0d16aa5862161dd709c.

34. Check whether `apps/web/src/lib/crm-forms.ts` contains `* The most periods the form reads for one day: one more than set_branch_hours takes for th`; if so record Already Applied when its Git blob is 89efaaa6f08ee5071cb9257089527b693781f29c, and otherwise stop and report. Otherwise make exactly these 4 edits (the form parsers), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     return { ok: true, value: { branchId, name, phone: phone ?? "", address: address ?? "" } };
   }

   ```
   insert
   ```text
   /**
    * The most periods the form reads for one day: one more than set_branch_hours takes for the whole week, so a longer set
    * is refused there and never cut short here.
    */
   const DAY_PERIODS = 29;

   const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

   /** The field name of one edge of one period: day 0 is Sunday, as in the database. */
   export function hoursField(day: number, period: number, edge: "opens" | "closes") {
     return `d${day}p${period}${edge}`;
   }

   const WEEK = [0, 1, 2, 3, 4, 5, 6];

   /** Every field of the opening hours form, so that a refused form comes back as it was typed. */
   export const HOURS_FIELDS: readonly string[] = [
     "always",
     ...WEEK.flatMap((day) =>
       Array.from({ length: DAY_PERIODS }, (_, n) => [hoursField(day, n, "opens"), hoursField(day, n, "closes")]).flat(),
     ),
   ];

   export type HoursPeriod = { day: number; opens: string; closes: string };

   /**
    * A branch's opening hours (set_branch_hours replaces the whole set). No period means the clock always runs, so an
    * empty form is refused unless that is what was ticked: a cleared form must not start the clock at night.
    */
   export function parseBranchHoursForm(fields: Fields): Parsed<{ branchId: string; periods: HoursPeriod[] }> {
     const branchId = uuid(fields, "branchId");
     if (!branchId) return { ok: false };
     if (text(fields, "always") === "on") return { ok: true, value: { branchId, periods: [] } };
     const periods: HoursPeriod[] = [];
     for (const day of WEEK) {
       for (let n = 0; n < DAY_PERIODS; n += 1) {
         const opens = text(fields, hoursField(day, n, "opens"));
         const closes = text(fields, hoursField(day, n, "closes"));
         if (!opens && !closes) continue;
         if (!TIME_OF_DAY.test(opens ?? "") || !TIME_OF_DAY.test(closes ?? "")) return { ok: false };
         periods.push({ day, opens: opens ?? "", closes: closes ?? "" });
       }
     }
     return periods.length ? { ok: true, value: { branchId, periods } } : { ok: false };
   }

   export type HolidayInput = { name: string; date: string; branchId: string | null; recurring: boolean };

   /** A holiday of the whole company (no branch) or of one branch. */
   export function parseHolidayForm(fields: Fields): Parsed<HolidayInput> {
     const name = line(fields, "holidayName", 120);
     const date = day(fields, "holidayDate");
     const branchId = uuid(fields, "holidayBranch");
     if (!name || !date || branchId === undefined) return { ok: false };
     return { ok: true, value: { name, date, branchId, recurring: text(fields, "recurring") === "on" } };
   }

   /** The holiday to take off the list (remove_holiday). */
   export function parseHolidayRemoveForm(fields: Fields): Parsed<{ holidayId: string }> {
     const holidayId = uuid(fields, "holidayId");
     return holidayId ? { ok: true, value: { holidayId } } : { ok: false };
   }

   ```

   b) immediately after the lines
   ```text
       values[field.name] = value;
     }
   ```
   insert
   ```text
     const isType = (name: string, type: string) => spec.fields.some((f) => f.name === name && f.type === type);
   ```

   c) replace the line
   ```text
       const a = values[from];
   ```
   with
   ```text
       // A deadline against a plain day is compared by its Cairo day, as the table does: the same day is allowed.
       const byDay = values[from] !== null && isType(from, "datetime") && isType(to, "date");
       const a = byDay ? text(fields, from).slice(0, 10) : values[from];
   ```

   d) replace the line
   ```text
   export const REMINDER_KINDS = ["passport_expiry", "document_expiry", "payment_due", "ticketing_deadline", "quotation_expiry"] as const;
   ```
   with
   ```text
   export const REMINDER_KINDS = ["passport_expiry", "document_expiry", "payment_due", "ticketing_deadline", "hotel_deadline", "quotation_expiry"] as const;
   ```

   The resulting file's Git blob is 89efaaa6f08ee5071cb9257089527b693781f29c.

35. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `describe("parseBranchHoursForm", () => {`; if so record Already Applied when its Git blob is 8b8736d4b74ad2047e0990ad16e197d20dd307b4, and otherwise stop and report. Otherwise make exactly these 5 edits (unit tests of the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseBranchForm,
   ```
   insert
   ```text
     parseBranchHoursForm,
   ```

   b) immediately after the line
   ```text
     parseGroupCode,
   ```
   insert
   ```text
     parseHolidayForm,
     parseHolidayRemoveForm,
   ```

   c) immediately after the lines
   ```text
         expect(parseBranchAssignForm(place(over))).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("parseBranchHoursForm", () => {
     const branchId = "11111111-1111-4111-8111-111111111111";

     it("reads a split shift and skips the days left empty", () => {
       expect(
         parseBranchHoursForm(
           form({ branchId, d6p0opens: "09:00", d6p0closes: "13:00", d6p1opens: "17:00", d6p1closes: "01:00", d5p0opens: "" }),
         ),
       ).toEqual({
         ok: true,
         value: {
           branchId,
           periods: [
             { day: 6, opens: "09:00", closes: "13:00" },
             { day: 6, opens: "17:00", closes: "01:00" },
           ],
         },
       });
     });

     it("carries every stored period of a day and the seconds of a time, and leaves a set over the limit to the database", () => {
       const shifts = (count: number) =>
         Object.fromEntries(
           Array.from({ length: count }, (_, n) => {
             const from = String(n % 24).padStart(2, "0");
             return [
               [`d2p${n}opens`, `${from}:00:30`],
               [`d2p${n}closes`, `${from}:30`],
             ];
           }).flat(),
         );
       const five = parseBranchHoursForm(form({ branchId, ...shifts(5) }));
       expect(five.ok && five.value.periods).toHaveLength(5);
       expect(five.ok && five.value.periods[4]).toEqual({ day: 2, opens: "04:00:30", closes: "04:30" });
       // 28 is the most set_branch_hours takes: 28 pass, and a longer set still arrives as more than 28, so it is refused.
       const most = parseBranchHoursForm(form({ branchId, ...shifts(28) }));
       expect(most.ok && most.value.periods).toHaveLength(28);
       const over = parseBranchHoursForm(form({ branchId, ...shifts(40) }));
       expect(over.ok && over.value.periods.length).toBeGreaterThan(28);
     });

     it("sends no period when the clock always runs, whatever was typed", () => {
       expect(parseBranchHoursForm(form({ branchId, always: "on", d1p0opens: "09:00", d1p0closes: "17:00" }))).toEqual({
         ok: true,
         value: { branchId, periods: [] },
       });
     });

     it("refuses a half period, a wrong time, an empty form and a form without its branch", () => {
       expect(parseBranchHoursForm(form({ branchId, d1p0opens: "09:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId, d1p0closes: "17:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId, d1p0opens: "24:00", d1p0closes: "17:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId, d1p0opens: "9:00", d1p0closes: "17:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId, d1p0opens: "09:00:60", d1p0closes: "17:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId, d1p0opens: "", d1p0closes: "17:00" })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ branchId })).ok).toBe(false);
       expect(parseBranchHoursForm(form({ d1p0opens: "09:00", d1p0closes: "17:00" })).ok).toBe(false);
     });
   });

   describe("parseHolidayForm", () => {
     const holidayBranch = "11111111-1111-4111-8111-111111111111";

     it("reads a holiday of the whole company and one of a branch", () => {
       expect(parseHolidayForm(form({ holidayName: "Sinai Day", holidayDate: "2025-04-25", recurring: "on" }))).toEqual({
         ok: true,
         value: { name: "Sinai Day", date: "2025-04-25", branchId: null, recurring: true },
       });
       expect(parseHolidayForm(form({ holidayName: "Stocktaking", holidayDate: "2025-01-03", holidayBranch }))).toEqual({
         ok: true,
         value: { name: "Stocktaking", date: "2025-01-03", branchId: holidayBranch, recurring: false },
       });
     });

     it("refuses a holiday without a name, without a real day or with a broken branch", () => {
       expect(parseHolidayForm(form({ holidayName: " ", holidayDate: "2025-04-25" })).ok).toBe(false);
       expect(parseHolidayForm(form({ holidayName: "Sinai Day" })).ok).toBe(false);
       expect(parseHolidayForm(form({ holidayName: "Sinai Day", holidayDate: "2025-02-30" })).ok).toBe(false);
       expect(parseHolidayForm(form({ holidayName: "Sinai Day", holidayDate: "2025-04-25", holidayBranch: "x" })).ok).toBe(false);
     });

     it("removes only a holiday it can name", () => {
       expect(parseHolidayRemoveForm(form({ holidayId: holidayBranch }))).toEqual({ ok: true, value: { holidayId: holidayBranch } });
       expect(parseHolidayRemoveForm(form({ holidayId: "x" })).ok).toBe(false);
       expect(parseHolidayRemoveForm(form({})).ok).toBe(false);
     });
   });

   ```

   d) immediately after the line
   ```text
             arrives_at: null,
   ```
   insert
   ```text
             ticketing_deadline_at: null,
   ```

   e) immediately after the lines
   ```text
       expect(parseServiceDetailForm(hotel({ country_code: "EGY" }), NOW)).toEqual({ ok: false });
     });

   ```
   insert
   ```text
     it("takes a deadline up to the moment or the day it protects, and refuses a later one", () => {
       const flightOk = parseServiceDetailForm(flight({ ticketing_deadline_at: "2026-12-20T10:00" }), NOW);
       expect(flightOk).toMatchObject({ ok: true, value: { values: { ticketing_deadline_at: "2026-12-20T08:00:00.000Z" } } });
       expect(parseServiceDetailForm(flight({ ticketing_deadline_at: "2026-12-20T10:01" }), NOW)).toEqual({ ok: false });
       expect(parseServiceDetailForm(flight({ ticketing_deadline_at: "soon" }), NOW)).toEqual({ ok: false });
       for (const name of ["option_expires_at", "free_cancellation_ends_at"]) {
         // The table compares Cairo days: 00:30 and 23:59 on the check-in day both count as that day.
         for (const at of ["2026-12-09T18:00", "2026-12-10T00:30", "2026-12-10T23:59"])
           expect(parseServiceDetailForm(hotel({ [name]: at }), NOW).ok, `${name} ${at}`).toBe(true);
         expect(parseServiceDetailForm(hotel({ [name]: "2026-12-11T00:00" }), NOW), name).toEqual({ ok: false });
       }
       expect(parseServiceDetailForm(hotel(), NOW)).toMatchObject({ ok: true, value: { values: { option_expires_at: null, free_cancellation_ends_at: null } } });
     });

   ```

   The resulting file's Git blob is 8b8736d4b74ad2047e0990ad16e197d20dd307b4.

36. Check whether `apps/web/src/lib/crm-params.ts` contains `export const WEEK_START = 6;`; if so record Already Applied when its Git blob is 4494ecf504c5e390613bfacc7c9c7da67d0166a0, and otherwise stop and report. Otherwise make exactly this one edit (the agenda views), each matched once, and change nothing else:

   a) replace the line
   ```text
   const WEEK_START = 6;
   ```
   with
   ```text
   export const WEEK_START = 6;
   ```

   The resulting file's Git blob is 4494ecf504c5e390613bfacc7c9c7da67d0166a0.

37. Check whether `apps/web/src/lib/activity.ts` contains `branch_hours_changed: ["day_0", "day_1", "day_2", "day_3", "day_4", "day_5", "day_6"],`; if so record Already Applied when its Git blob is b968e06962addf9e7a11635d0a08bbc021e1e0fd, and otherwise stop and report. Otherwise make exactly this one edit (the History entries), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     document_retention_policy_changed: ["retention_days"],
   ```
   insert
   ```text
     branch_hours_changed: ["day_0", "day_1", "day_2", "day_3", "day_4", "day_5", "day_6"],
     holiday_changed: ["name", "holiday_date"],
   ```

   The resulting file's Git blob is b968e06962addf9e7a11635d0a08bbc021e1e0fd.

38. Check whether `apps/web/src/lib/activity.test.ts` contains `expect(fieldChanges("branch_hours_changed", { day_1: "09:00-13:00", day_2: "10:00-12:00" }`; if so record Already Applied when its Git blob is 1672d94aebd7c9dde524b85e8991f85a5efcc020, and otherwise stop and report. Otherwise make exactly these 2 edits (unit tests of the History entries), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       expect(fieldChanges("document_retention_policy_changed", null, { retention_days: 365 })).toEqual([{ field: "retention_days", from: null, to: "365" }]);
   ```
   insert
   ```text
       expect(fieldChanges("branch_hours_changed", { day_1: "09:00-13:00", day_2: "10:00-12:00" }, { day_2: "10:00-12:00", day_3: "22:00-02:00" })).toEqual([
         { field: "day_1", from: "09:00-13:00", to: null },
         { field: "day_3", from: null, to: "22:00-02:00" },
       ]);
   ```

   b) replace the lines
   ```text
       const every = { name: "n", legal_name: "l", primary_phone: "p", primary_email: "e", default_currency_code: "EGP", address: "a", retention_days: 1 };
       const shown = ["company_details_changed", "branch_changed", "department_changed", "document_retention_policy_changed"].flatMap((type) => fieldChanges(type, null, every));
   ```
   with
   ```text
       const every = { name: "n", legal_name: "l", primary_phone: "p", primary_email: "e", default_currency_code: "EGP", address: "a", retention_days: 1, holiday_date: "2026-01-07", ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((day) => [`day_${day}`, "09:00-17:00"])) };
       const shown = ["company_details_changed", "branch_changed", "department_changed", "document_retention_policy_changed", "branch_hours_changed", "holiday_changed"].flatMap((type) => fieldChanges(type, null, every));
   ```

   The resulting file's Git blob is 1672d94aebd7c9dde524b85e8991f85a5efcc020.

39. Check whether `apps/web/src/lib/service-details.ts` contains `{ name: "ticketing_deadline_at", type: "datetime" },`; if so record Already Applied when its Git blob is 9f06a35ce940253a3f460aca6affea329acb58aa, and otherwise stop and report. Otherwise make exactly these 4 edits (the service detail fields), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         { name: "arrives_at", type: "datetime" },
   ```
   insert
   ```text
         { name: "ticketing_deadline_at", type: "datetime" },
   ```

   b) replace the line
   ```text
       order: [{ from: "departs_at", to: "arrives_at" }],
   ```
   with
   ```text
       order: [
         { from: "departs_at", to: "arrives_at" },
         { from: "ticketing_deadline_at", to: "departs_at" },
       ],
   ```

   c) immediately after the line
   ```text
         { name: "board_basis_code", type: "code", catalog: "board_basis" },
   ```
   insert
   ```text
         { name: "option_expires_at", type: "datetime" },
         { name: "free_cancellation_ends_at", type: "datetime" },
   ```

   d) replace the line
   ```text
       order: [{ from: "check_in_on", to: "check_out_on", strict: true }],
   ```
   with
   ```text
       order: [
         { from: "check_in_on", to: "check_out_on", strict: true },
         { from: "option_expires_at", to: "check_in_on" },
         { from: "free_cancellation_ends_at", to: "check_in_on" },
       ],
   ```

   The resulting file's Git blob is 9f06a35ce940253a3f460aca6affea329acb58aa.

40. Check whether `apps/web/src/app/actions/admin.ts` contains `import { getStaff } from "@/lib/dal";`; if so record Already Applied when its Git blob is 39f43bb0a45ff5616354409443f59681aa02ad64, and otherwise stop and report. Otherwise make exactly these 5 edits (the administration actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     echo,
   ```
   insert
   ```text
     HOURS_FIELDS,
   ```

   b) immediately after the line
   ```text
     parseBranchForm,
   ```
   insert
   ```text
     parseBranchHoursForm,
   ```

   c) immediately after the line
   ```text
     parseGroupCode,
   ```
   insert
   ```text
     parseHolidayForm,
     parseHolidayRemoveForm,
   ```

   d) immediately after the line
   ```text
   } from "@/lib/crm-forms";
   ```
   insert
   ```text
   import { getStaff } from "@/lib/dal";
   ```

   e) immediately after the lines
   ```text
     const { error } = await supabase.rpc("update_branch", { p_branch_id: branchId, p_name: name, p_branch_type: "", p_primary_phone: phone, p_address: address });
     if (error) return { error: writeError(error), values };
     return page("/app/admin/branches", formData);
   }

   ```
   insert
   ```text
   /** A branch's opening hours (set_branch_hours replaces the whole set, so a repeat changes nothing). */
   export async function saveBranchHours(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, HOURS_FIELDS);
     const parsed = parseBranchHoursForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { error } = await supabase.rpc("set_branch_hours", { p_branch_id: parsed.value.branchId, p_periods: parsed.value.periods });
     if (error) return { error: writeError(error), values };
     return page("/app/admin/branches", formData);
   }

   /** A holiday, written as the signed-in user; the same day, place and name twice is one holiday, as last given. */
   export async function addHoliday(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["holidayName", "holidayDate", "holidayBranch", "recurring"]);
     const parsed = parseHolidayForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const staff = await getStaff();
     if (!staff) return { error: "denied", values };
     const { name, date, branchId, recurring } = parsed.value;
     const { error } = await supabase
       .from("holidays")
       .upsert(
         { tenant_id: staff.tenant_id, branch_id: branchId, name, holiday_date: date, is_recurring: recurring },
         { onConflict: "tenant_id,branch_id,name,holiday_date" },
       );
     if (error) return { error: writeError(error), values };
     return page("/app/admin/branches", formData);
   }

   /** Takes a holiday off the list (remove_holiday). */
   export async function removeHoliday(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseHolidayRemoveForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { error } = await supabase.rpc("remove_holiday", { p_holiday_id: parsed.value.holidayId });
     if (error) return { error: writeError(error), values: {} };
     return page("/app/admin/branches", formData);
   }

   ```

   The resulting file's Git blob is 39f43bb0a45ff5616354409443f59681aa02ad64.

41. Check whether `apps/web/src/components/crm/admin-forms.tsx` contains `import { hoursField, type HoursPeriod, type SecurityAction } from "@/lib/crm-forms";`; if so record Already Applied when its Git blob is e2f3bea02590afa02cf93b658ded2f95ef490796, and otherwise stop and report. Otherwise make exactly these 5 edits (the administration forms), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   import {
   ```
   insert
   ```text
     addHoliday,
   ```

   b) immediately after the line
   ```text
     placeMember,
   ```
   insert
   ```text
     removeHoliday,
   ```

   c) immediately after the line
   ```text
     revokeRole,
   ```
   insert
   ```text
     saveBranchHours,
   ```

   d) replace the line
   ```text
   import type { SecurityAction } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { hoursField, type HoursPeriod, type SecurityAction } from "@/lib/crm-forms";
   ```

   e) immediately after the lines
   ```text
         <FieldDescription id={at("keep")}>{t("keepHint")}</FieldDescription>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("saveChanges")}
         </Button>
       </form>
     );
   }

   ```
   insert
   ```text
   /**
    * A branch's opening hours, one group per day in the order of the week. Two shifts a day are offered, more where the
    * branch already has them; a day left blank is closed, and "no fixed hours" clears the set, so the lead clock always runs.
    * `always` is how the branch stands now: a branch that is only marked closed has no period and is not always running.
    */
   export function BranchHoursForm({ branch, days, periods, always }: { branch: { id: string; name: string }; days: { day: number; label: string }[]; periods: HoursPeriod[]; always: boolean }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(saveBranchHours, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const at = (field: string) => `${field}-${branch.id}`;
     return (
       <form action={action} aria-label={t("hoursNamed", { name: branch.name })} className="flex flex-col gap-4">
         <Hidden />
         <input type="hidden" name="branchId" value={branch.id} />
         <WriteAlert error={state?.error} message={state?.error === "invalid" ? t("hoursInvalid") : undefined} />
         <FieldDescription>{t("hoursHint")}</FieldDescription>
         <Check id={at("always")} name="always" label={t("hoursAlways")} defaultChecked={v ? v.always === "on" : always} />
         {days.map(({ day, label }) => {
           const own = periods.filter((p) => p.day === day);
           const shifts = Math.max(2, own.length);
           return (
             <fieldset key={day} className="flex flex-col gap-2 rounded-lg border p-3">
               <legend className="px-1 text-sm font-medium">{label}</legend>
               {Array.from({ length: shifts }, (_, n) => (
                 <div key={hoursField(day, n, "opens")} className="grid grid-cols-2 gap-3">
                   {(["opens", "closes"] as const).map((edge) => {
                     const name = hoursField(day, n, edge);
                     const first = edge === "opens" ? "hoursOpens" : "hoursCloses";
                     const later = edge === "opens" ? "hoursOpensShift" : "hoursClosesShift";
                     const value = v?.[name] ?? own[n]?.[edge] ?? "";
                     return (
                       <Field key={name}>
                         <FieldLabel htmlFor={at(name)}>{n === 0 ? t(first) : t(later, { n: n + 1 })}</FieldLabel>
                         <Input id={at(name)} name={name} type="time" step={value.length > 5 ? 1 : undefined} dir="ltr" defaultValue={value} />
                       </Field>
                     );
                   })}
                 </div>
               ))}
             </fieldset>
           );
         })}
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("saveChanges")}
         </Button>
       </form>
     );
   }

   /** A holiday of the whole company, or of one branch. */
   export function HolidayForm({ branches }: { branches: { id: string; name: string }[] }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(addHoliday, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("holidayAdd")} className="flex flex-col gap-4">
         <Hidden />
         <WriteAlert error={state?.error} message={state?.error === "invalid" ? t("holidayInvalid") : undefined} />
         <Field>
           <FieldLabel htmlFor="holidayName">{t("holidayName")}</FieldLabel>
           <Input id="holidayName" name="holidayName" maxLength={120} required autoComplete="off" defaultValue={v?.holidayName} />
         </Field>
         <Field>
           <FieldLabel htmlFor="holidayDate">{t("holidayDate")}</FieldLabel>
           <Input id="holidayDate" name="holidayDate" type="date" required dir="ltr" defaultValue={v?.holidayDate} />
         </Field>
         <Field>
           <FieldLabel htmlFor="holidayBranch">{t("holidayWhere")}</FieldLabel>
           <NativeSelect id="holidayBranch" name="holidayBranch" defaultValue={v?.holidayBranch ?? ""}>
             <NativeSelectOption value="">{t("holidayWholeCompany")}</NativeSelectOption>
             {branches.map((b) => (
               <NativeSelectOption key={b.id} value={b.id}>
                 {b.name}
               </NativeSelectOption>
             ))}
           </NativeSelect>
         </Field>
         <Check id="recurring" label={t("holidayYearly")} defaultChecked={v?.recurring === "on"} />
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : t("holidayAdd")}
         </Button>
       </form>
     );
   }

   /** Takes one holiday off the list. */
   export function HolidayRemoveForm({ id, name }: { id: string; name: string }) {
     const t = useTranslations("Admin");
     const c = useTranslations("Crm.write");
     const [state, action, pending] = useActionState(removeHoliday, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} className="flex flex-col items-start gap-2">
         <Hidden />
         <input type="hidden" name="holidayId" value={id} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" size="sm" aria-label={t("holidayRemoveNamed", { name })} disabled={!hydrated || pending}>
           {pending ? c("pending") : t("holidayRemove")}
         </Button>
       </form>
     );
   }

   ```

   The resulting file's Git blob is e2f3bea02590afa02cf93b658ded2f95ef490796.

42. Check whether `apps/web/src/components/crm/agenda-list.tsx` contains `hotel_option_deadline: BedDouble,`; if so record Already Applied when its Git blob is 654f805b21b1784e29727c832c9d9e05653327c4, and otherwise stop and report. Otherwise make exactly this one edit (the agenda list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     ticketing_deadline: Ticket,
   ```
   insert
   ```text
     hotel_option_deadline: BedDouble,
     hotel_cancellation_deadline: BedDouble,
   ```

   The resulting file's Git blob is 654f805b21b1784e29727c832c9d9e05653327c4.

43. Check whether `apps/web/src/components/crm/booking-list.tsx` contains `import { type BookingLight, type BookingRow, getBookingOptions, getBookingsReadiness, list`; if so record Already Applied when its Git blob is f0c68f7cf8a05ecf4334215ef682f5414c94220f, and otherwise stop and report. Otherwise make exactly these 6 edits (the booking list), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { type BookingRow, getBookingOptions, listBookings } from "@/lib/crm";
   ```
   with
   ```text
   import { type BookingLight, type BookingRow, getBookingOptions, getBookingsReadiness, listBookings } from "@/lib/crm";
   ```

   b) immediately after the line
   ```text
   import { BookingStatusBadge, Detail, Empty, type Formatter, type Labels, Section } from "./display";
   ```
   insert
   ```text
   import { ReadinessBadge } from "./readiness";
   ```

   c) replace the line
   ```text
   export function BookingList({ b, crm, format, locale, rows, showCustomer }: { b: Labels; crm: Labels; format: Formatter; locale: string; rows: BookingRow[]; showCustomer: boolean }) {
   ```
   with
   ```text
   export function BookingList({ b, crm, format, lights, locale, rows, showCustomer }: { b: Labels; crm: Labels; format: Formatter; lights: Map<string, BookingLight>; locale: string; rows: BookingRow[]; showCustomer: boolean }) {
   ```

   d) replace the line
   ```text
                 <div className="flex shrink-0 items-center gap-3">
   ```
   with
   ```text
                 <div className="flex shrink-0 flex-wrap items-center gap-2">
                   <ReadinessBadge b={b} light={lights.get(row.id)} />
   ```

   e) immediately after the line
   ```text
     ]);
   ```
   insert
   ```text
     const lights = await getBookingsReadiness(rows.map((row) => row.id));
   ```

   f) replace the line
   ```text
             <BookingList b={b} crm={crm} format={format} locale={locale} rows={rows} showCustomer={false} />
   ```
   with
   ```text
             <BookingList b={b} crm={crm} format={format} lights={lights} locale={locale} rows={rows} showCustomer={false} />
   ```

   The resulting file's Git blob is f0c68f7cf8a05ecf4334215ef682f5414c94220f.

44. Check whether `apps/web/src/components/crm/departure-checklist.tsx` contains `import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";`; if so record Already Applied when its Git blob is a24df61aa33208ac0fd52a43113f13880e9016b7, and otherwise stop and report. Otherwise make exactly these 6 edits (the departure checklist), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { CircleAlert, CircleCheck } from "lucide-react";
   ```
   with
   ```text
   import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
   ```

   b) replace the line
   ```text
   import type { getDepartureChecklist } from "@/lib/crm";
   ```
   with
   ```text
   import type { DepartureLine } from "@/lib/crm";
   ```

   c) replace the line
   ```text
   export async function DepartureChecklist({ locale, checks }: { locale: string; checks: Awaited<ReturnType<typeof getDepartureChecklist>> }) {
   ```
   with
   ```text
   export async function DepartureChecklist({ locale, checks }: { locale: string; checks: DepartureLine[] }) {
   ```

   d) replace the line
   ```text
     const open = checks.filter((c) => !c.is_ok).length;
   ```
   with
   ```text
     // A line the reader may not see is neither done nor open: it is counted apart, as the readiness light does.
     const unseen = checks.filter((c) => c.reason_code === "not_visible").length;
     const open = checks.filter((c) => !c.is_ok).length - unseen;
   ```

   e) replace the line
   ```text
               {open ? t("open", { count: open }) : t("ready")}
   ```
   with
   ```text
               {[open ? t("open", { count: open }) : unseen ? null : t("ready"), unseen ? t("unseen", { count: unseen }) : null].filter(Boolean).join(" ")}
   ```

   f) replace the line
   ```text
                   {c.is_ok ? <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" /> : <CircleAlert aria-hidden className="size-5 shrink-0 text-amber-700 dark:text-amber-400" />}
   ```
   with
   ```text
                   {c.is_ok ? (
                     <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                   ) : c.reason_code === "not_visible" ? (
                     <CircleHelp aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                   ) : (
                     <CircleAlert aria-hidden className="size-5 shrink-0 text-amber-700 dark:text-amber-400" />
                   )}
   ```

   The resulting file's Git blob is a24df61aa33208ac0fd52a43113f13880e9016b7.

45. Check whether `apps/web/src/components/crm/lead-list.tsx` contains `{lead.follow_up_due_at ? (`; if so record Already Applied when its Git blob is 0842b33d0f510559be1e46402494633b507a8797, and otherwise stop and report. Otherwise make exactly these 2 edits (the lead list), each matched once, and change nothing else:

   a) replace the line
   ```text
                     {lead.next_follow_up_at ? (
   ```
   with
   ```text
                     {lead.follow_up_due_at ? (
   ```

   b) replace the line
   ```text
                         <When value={lead.next_follow_up_at} format={format} />
   ```
   with
   ```text
                         <When value={lead.follow_up_due_at} format={format} />
   ```

   The resulting file's Git blob is 0842b33d0f510559be1e46402494633b507a8797.

46. Check whether `apps/web/src/app/[locale]/app/admin/branches/page.tsx` contains `import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 8bf1b1c07934391bc058a8778f464bf0033dfc01, and otherwise stop and report. Otherwise make exactly these 10 edits (the branches page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   ```
   with
   ```text
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   ```

   b) replace the line
   ```text
   import { BranchEditForm, DepartmentEditForm, DepartmentForm, StructureActiveForm } from "@/components/crm/admin-forms";
   ```
   with
   ```text
   import {
     BranchEditForm,
     BranchHoursForm,
     DepartmentEditForm,
     DepartmentForm,
     HolidayForm,
     HolidayRemoveForm,
     StructureActiveForm,
   } from "@/components/crm/admin-forms";
   ```

   c) immediately after the line
   ```text
   import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
   ```
   insert
   ```text
   import { Day } from "@/components/crm/finance-list";
   ```

   d) replace the line
   ```text
   import { getAdminOptions, listBranches } from "@/lib/crm";
   ```
   with
   ```text
   import { getAdminOptions, listBranches, listBranchHours, listHolidays } from "@/lib/crm";
   import { WEEK_START } from "@/lib/crm-params";
   ```

   e) replace the line
   ```text
    * and reopen branches, and holders of MANAGE_DEPARTMENTS departments; the database checks both again.
   ```
   with
   ```text
    * and reopen branches, and holders of MANAGE_DEPARTMENTS departments; the database checks both again. The opening
    * hours and holidays shown here are what the lead response clock counts by.
   ```

   f) replace the line
   ```text
     const [branches, options, a, crm] = await Promise.all([
   ```
   with
   ```text
     const [branches, options, a, crm, hours, holidays, format] = await Promise.all([
   ```

   g) immediately after the line
   ```text
       getLabels(locale),
   ```
   insert
   ```text
       listBranchHours(),
       listHolidays(),
       getFormatter({ locale }),
   ```

   h) immediately after the line
   ```text
     const open = branches.filter((b) => b.is_active).map((b) => ({ id: b.id, name: b.name }));
   ```
   insert
   ```text
     // 1 January 2023 was a Sunday, which is day 0 in the stored hours.
     const weekday = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
     const days = Array.from({ length: 7 }, (_, i) => (WEEK_START + i) % 7).map((day) => ({
       day,
       label: weekday.format(new Date(Date.UTC(2023, 0, 1 + day))),
     }));
     // A time as its input takes it, with the seconds only when it has them; closing at 24:00 is the next midnight.
     const clock = (time: string) => time.replace(/^(\d\d:\d\d):00$/, "$1");
     const closing = (time: string) => clock(time).replace("24:00", "00:00");
     const alwaysOpen = (branchId: string) => !hours.some((h) => h.branch_id === branchId);
     const periodsOf = (branchId: string) =>
       hours.flatMap((h) =>
         h.branch_id === branchId && !h.is_closed && h.opens_at && h.closes_at
           ? [{ day: h.day_of_week, opens: clock(h.opens_at), closes: closing(h.closes_at) }]
           : [],
       );
   ```

   i) immediately after the line
   ```text
                 )}
   ```
   insert
   ```text
                 <section aria-label={a("hoursNamed", { name: b.name })} data-testid="branch-hours" className="flex flex-col gap-2 text-sm">
                   <h3 className="font-medium">{a("hoursTitle")}</h3>
                   {alwaysOpen(b.id) ? (
                     <p className="text-muted-foreground">{a("hoursNone")}</p>
                   ) : (
                     <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                       {days.map(({ day, label }) => {
                         const own = periodsOf(b.id).filter((p) => p.day === day);
                         return (
                           <div key={day} className="flex justify-between gap-3">
                             <dt className="text-muted-foreground">{label}</dt>
                             <dd className="flex flex-col items-end">
                               {own.length === 0
                                 ? a("hoursClosed")
                                 : own.map((p) => <Ltr key={`${p.opens}${p.closes}`}>{`${p.opens} – ${p.closes}`}</Ltr>)}
                             </dd>
                           </div>
                         );
                       })}
                     </dl>
                   )}
                 </section>
                 {options.mayManageBranches ? (
                   <Disclosure key={`hours-${since}`} title={a("hoursNamed", { name: b.name })}>
                     <BranchHoursForm branch={{ id: b.id, name: b.name }} days={days} periods={periodsOf(b.id)} always={alwaysOpen(b.id)} />
                   </Disclosure>
                 ) : null}
   ```

   j) immediately after the lines
   ```text
           </div>
         )}
   ```
   insert
   ```text
         <Surface className="flex flex-col gap-4 p-4 sm:p-6">
           <div className="flex flex-col gap-1">
             <h2 className="text-lg font-semibold">{a("holidaysTitle")}</h2>
             <p className="text-sm text-muted-foreground">{a("holidaysHint")}</p>
           </div>
           {holidays.length === 0 ? (
             <p className="text-sm text-muted-foreground">{a("holidaysEmpty")}</p>
           ) : (
             <ul aria-label={a("holidaysTitle")} className="flex flex-col divide-y rounded-lg border">
               {holidays.map((h) => (
                 <li key={h.id} data-testid="holiday-row" className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                   <div className="flex flex-col gap-1">
                     <bdi className="font-medium">{h.name}</bdi>
                     <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                       <Day value={h.holiday_date} format={format} />
                       <bdi>{h.branch_id ? (branches.find((b) => b.id === h.branch_id)?.name ?? "") : a("holidayWholeCompany")}</bdi>
                       {h.is_recurring ? <span className={CHIP}>{a("holidayYearlyMark")}</span> : null}
                     </span>
                   </div>
                   {options.mayManageHolidays ? <HolidayRemoveForm id={h.id} name={h.name} /> : null}
                 </li>
               ))}
             </ul>
           )}
           {options.mayManageHolidays ? (
             <Disclosure key={since} title={a("holidayAdd")}>
               <HolidayForm branches={open} />
             </Disclosure>
           ) : null}
         </Surface>
   ```

   The resulting file's Git blob is 8bf1b1c07934391bc058a8778f464bf0033dfc01.

47. Check whether `apps/web/src/app/[locale]/app/bookings/page.tsx` contains `import { getBookingsReadiness, listBookings } from "@/lib/crm";`; if so record Already Applied when its Git blob is 43bdc96d47b61ed3edba0265bdf97f0a8d6243b8, and otherwise stop and report. Otherwise make exactly these 3 edits (the bookings page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { listBookings } from "@/lib/crm";
   ```
   with
   ```text
   import { getBookingsReadiness, listBookings } from "@/lib/crm";
   ```

   b) immediately after the line
   ```text
     ]);
   ```
   insert
   ```text
     const lights = await getBookingsReadiness(rows.map((row) => row.id));
   ```

   c) replace the line
   ```text
             <BookingList b={b} crm={crm} format={format} locale={locale} rows={rows} showCustomer />
   ```
   with
   ```text
             <BookingList b={b} crm={crm} format={format} lights={lights} locale={locale} rows={rows} showCustomer />
   ```

   The resulting file's Git blob is 43bdc96d47b61ed3edba0265bdf97f0a8d6243b8.

48. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `import { ReadinessBadge } from "@/components/crm/readiness";`; if so record Already Applied when its Git blob is 8bf7999f94603fc32183f03fdca405ab842fcccf, and otherwise stop and report. Otherwise make exactly these 8 edits (the booking page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { DepartureChecklist } from "@/components/crm/departure-checklist";
   ```
   insert
   ```text
   import { ReadinessBadge } from "@/components/crm/readiness";
   ```

   b) immediately after the line
   ```text
     getBookingOptions,
   ```
   insert
   ```text
     getBookingReadiness,
   ```

   c) replace the lines
   ```text
     getCustomerPassengers,
     getDepartureChecklist,
   ```
   with
   ```text
     getCustomerPassengers,
   ```

   d) immediately after the line
   ```text
   const CLOSED_BOOKING = new Set(["completed", "cancelled"]);
   ```
   insert
   ```text
   /** Bookings that will not travel, or have: nothing is left to do before a departure. */
   const NO_DEPARTURE = new Set([...CLOSED_BOOKING, "void", "refunded"]);
   ```

   e) replace the line
   ```text
     const [passengers, { timeline, actors }, serviceDetails, schedule, settled, checks] = await Promise.all([
   ```
   with
   ```text
     const departs = !NO_DEPARTURE.has(booking.booking_status_code);
     const [passengers, { timeline, actors }, serviceDetails, schedule, settled, { light, checks }] = await Promise.all([
   ```

   f) replace the line
   ```text
       open ? getDepartureChecklist(booking.id) : Promise.resolve([]),
   ```
   with
   ```text
       // A booking that will not depart any more has no light and no checklist.
       departs ? getBookingReadiness(booking.id) : { light: undefined, checks: [] },
   ```

   g) replace the line
   ```text
         <PageHeader icon={Plane} title={booking.booking_reference} description={<BookingStatusBadge t={crm} code={status} />} actions={
   ```
   with
   ```text
         <PageHeader icon={Plane} title={booking.booking_reference} description={
             <>
               <BookingStatusBadge t={crm} code={status} />
               <ReadinessBadge b={b} light={light} />
             </>
           } actions={
   ```

   h) replace the line
   ```text
         {open ? <DepartureChecklist locale={locale} checks={checks} /> : null}
   ```
   with
   ```text
         {departs ? <DepartureChecklist locale={locale} checks={checks} /> : null}
   ```

   The resulting file's Git blob is 8bf7999f94603fc32183f03fdca405ab842fcccf.

49. Check whether `apps/web/src/app/[locale]/app/export/[list]/route.ts` contains `followUp: (r) => cairoTime(r.follow_up_due_at),`; if so record Already Applied when its Git blob is eeaf2175c68a9e4caadededd66f112443d4e9d9a, and otherwise stop and report. Otherwise make exactly this one edit (the list export), each matched once, and change nothing else:

   a) replace the line
   ```text
           followUp: (r) => cairoTime(r.next_follow_up_at),
   ```
   with
   ```text
           followUp: (r) => cairoTime(r.follow_up_due_at),
   ```

   The resulting file's Git blob is eeaf2175c68a9e4caadededd66f112443d4e9d9a.

50. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `[t("followUp"), <When key="follow" value={lead.follow_up_due_at} format={format} />],`; if so record Already Applied when its Git blob is db254b2a5329a0db88cd96051c6ce275b06c4f63, and otherwise stop and report. Otherwise make exactly this one edit (the lead page), each matched once, and change nothing else:

   a) replace the line
   ```text
               [t("followUp"), <When key="follow" value={lead.next_follow_up_at} format={format} />],
   ```
   with
   ```text
               [t("followUp"), <When key="follow" value={lead.follow_up_due_at} format={format} />],
   ```

   The resulting file's Git blob is db254b2a5329a0db88cd96051c6ce275b06c4f63.

51. Check whether `apps/web/src/app/[locale]/layout.tsx` contains `import type { Metadata, Viewport } from "next";`; if so record Already Applied when its Git blob is d89082cfb05ec7a71f057c89b4736c222f766763, and otherwise stop and report. Otherwise make exactly these 2 edits (the page frame), each matched once, and change nothing else:

   a) replace the line
   ```text
   import type { Metadata } from "next";
   ```
   with
   ```text
   import type { Metadata, Viewport } from "next";
   ```

   b) immediately after the lines
   ```text
     adjustFontFallback: false,
   });

   ```
   insert
   ```text
   /** The colour a phone paints around the page; the same value as the app description (manifest.ts). */
   export const viewport: Viewport = { themeColor: "#1e293b" };

   ```

   The resulting file's Git blob is d89082cfb05ec7a71f057c89b4736c222f766763.

52. Check whether `apps/web/messages/en.json` contains `"ticketing_deadline_at": "Ticketing deadline",`; if so record Already Applied when its Git blob is 0011e72edfcad04af3eeb625f7885da63a7fa230, and otherwise stop and report. Otherwise make exactly these 7 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "arrives_at": "Arrives",
   ```
   insert
   ```text
           "ticketing_deadline_at": "Ticketing deadline",
   ```

   b) immediately after the line
   ```text
           "board_basis_code": "Board",
   ```
   insert
   ```text
           "option_expires_at": "Confirm the room by",
           "free_cancellation_ends_at": "Free cancellation until",
   ```

   c) immediately after the lines
   ```text
         "result": "Kept by the company"
       },
   ```
   insert
   ```text
       "readiness": {
         "ready": "Ready",
         "to_do": "{count} to do",
         "urgent": "Urgent: {count} to do",
         "no_date": "No trip date",
         "cannot_check": "Not fully checked"
       },
   ```

   d) immediately after the line
   ```text
         "open": "{count, plural, one {# thing still needs attention.} other {# things still need attention.}}",
   ```
   insert
   ```text
         "unseen": "{count, plural, one {# thing could not be checked: you do not have access to it.} other {# things could not be checked: you do not have access to them.}}",
   ```

   e) immediately after the line
   ```text
         "ticketing_deadline": "A ticketing deadline is close",
   ```
   insert
   ```text
         "hotel_deadline": "A hotel deadline is close",
   ```

   f) immediately after the line
   ```text
       "editNamed": "Edit {name}",
   ```
   insert
   ```text
       "hoursTitle": "Opening hours",
       "hoursNamed": "Opening hours of {name}",
       "hoursNone": "No hours set: the clock of a new lead always runs.",
       "hoursClosed": "Closed",
       "hoursAlways": "No fixed hours: the clock of a new lead always runs",
       "hoursHint": "The clock of a new lead counts only inside these hours. Leave a day empty when the branch is closed. A closing time at or before the opening time is on the next day; the same time twice is the full 24 hours.",
       "hoursInvalid": "Give an opening and a closing time for each shift, or tick “No fixed hours”.",
       "hoursOpens": "Opens",
       "hoursCloses": "Closes",
       "hoursOpensShift": "Opens, shift {n}",
       "hoursClosesShift": "Closes, shift {n}",
       "holidaysTitle": "Holidays",
       "holidaysHint": "The clock of a new lead stops on these days.",
       "holidaysEmpty": "No holidays yet.",
       "holidayName": "Holiday name",
       "holidayDate": "Date",
       "holidayWhere": "Where",
       "holidayWholeCompany": "The whole company",
       "holidayYearly": "Every year on this date",
       "holidayYearlyMark": "Every year",
       "holidayInvalid": "Give the holiday a name and a date.",
       "holidayAdd": "Add holiday",
       "holidayRemove": "Remove",
       "holidayRemoveNamed": "Remove {name}",
   ```

   g) replace the line
   ```text
         "retention_days": "Days kept"
   ```
   with
   ```text
         "retention_days": "Days kept",
         "holiday_date": "Holiday date",
         "day_0": "Sunday",
         "day_1": "Monday",
         "day_2": "Tuesday",
         "day_3": "Wednesday",
         "day_4": "Thursday",
         "day_5": "Friday",
         "day_6": "Saturday"
   ```

   The resulting file's Git blob is 0011e72edfcad04af3eeb625f7885da63a7fa230.

53. Check whether `apps/web/messages/ar.json` contains `"ticketing_deadline_at": "آخر موعد لإصدار التذكرة",`; if so record Already Applied when its Git blob is 3336001211f01d159327451f7faf03c4b7f9a549, and otherwise stop and report. Otherwise make exactly these 7 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "arrives_at": "الوصول",
   ```
   insert
   ```text
           "ticketing_deadline_at": "آخر موعد لإصدار التذكرة",
   ```

   b) immediately after the line
   ```text
           "board_basis_code": "الإقامة والوجبات",
   ```
   insert
   ```text
           "option_expires_at": "تأكيد الغرفة قبل",
           "free_cancellation_ends_at": "إلغاء مجاني حتى",
   ```

   c) immediately after the lines
   ```text
         "result": "ما احتفظت به الشركة"
       },
   ```
   insert
   ```text
       "readiness": {
         "ready": "جاهز للسفر",
         "to_do": "{count, plural, one {بند واحد للمتابعة} two {بندان للمتابعة} few {# بنود للمتابعة} many {# بندًا للمتابعة} other {# بند للمتابعة}}",
         "urgent": "عاجل: {count, plural, one {بند واحد للمتابعة} two {بندان للمتابعة} few {# بنود للمتابعة} many {# بندًا للمتابعة} other {# بند للمتابعة}}",
         "no_date": "لا يوجد تاريخ للرحلة",
         "cannot_check": "لم تكتمل المراجعة"
       },
   ```

   d) immediately after the line
   ```text
         "open": "{count, plural, one {بند واحد يحتاج إلى متابعة.} two {بندان يحتاجان إلى متابعة.} few {# بنود تحتاج إلى متابعة.} many {# بندًا يحتاج إلى متابعة.} other {# بند يحتاج إلى متابعة.}}",
   ```
   insert
   ```text
         "unseen": "{count, plural, one {تعذّرت مراجعة بند واحد: ليست لديك صلاحية الاطلاع عليه.} two {تعذّرت مراجعة بندين: ليست لديك صلاحية الاطلاع عليهما.} few {تعذّرت مراجعة # بنود: ليست لديك صلاحية الاطلاع عليها.} many {تعذّرت مراجعة # بندًا: ليست لديك صلاحية الاطلاع عليها.} other {تعذّرت مراجعة # بند: ليست لديك صلاحية الاطلاع عليها.}}",
   ```

   e) immediately after the line
   ```text
         "ticketing_deadline": "موعد إصدار التذاكر يقترب",
   ```
   insert
   ```text
         "hotel_deadline": "موعد نهائي للفندق يقترب",
   ```

   f) immediately after the line
   ```text
       "editNamed": "تعديل {name}",
   ```
   insert
   ```text
       "hoursTitle": "ساعات العمل",
       "hoursNamed": "ساعات عمل {name}",
       "hoursNone": "لم تُحدَّد ساعات عمل: يُحتسب وقت الرد على العميل المحتمل طوال اليوم.",
       "hoursClosed": "مغلق",
       "hoursAlways": "بدون ساعات محددة: يُحتسب وقت الرد طوال اليوم",
       "hoursHint": "يُحتسب وقت الرد على العميل المحتمل الجديد داخل هذه الساعات فقط. اترك اليوم فارغًا إذا كان الفرع مغلقًا. وقت الإغلاق المساوي لوقت الفتح أو السابق له يكون في اليوم التالي، وتكرار الوقت نفسه يعني 24 ساعة كاملة.",
       "hoursInvalid": "أدخل وقت الفتح ووقت الإغلاق لكل فترة، أو اختر «بدون ساعات محددة».",
       "hoursOpens": "الفتح",
       "hoursCloses": "الإغلاق",
       "hoursOpensShift": "الفتح، الفترة {n}",
       "hoursClosesShift": "الإغلاق، الفترة {n}",
       "holidaysTitle": "العطلات",
       "holidaysHint": "يتوقف احتساب وقت الرد على العملاء المحتملين في هذه الأيام.",
       "holidaysEmpty": "لا توجد عطلات بعد.",
       "holidayName": "اسم العطلة",
       "holidayDate": "التاريخ",
       "holidayWhere": "المكان",
       "holidayWholeCompany": "الشركة بالكامل",
       "holidayYearly": "كل سنة في هذا التاريخ",
       "holidayYearlyMark": "كل سنة",
       "holidayInvalid": "أدخل اسم العطلة وتاريخها.",
       "holidayAdd": "إضافة عطلة",
       "holidayRemove": "إزالة",
       "holidayRemoveNamed": "إزالة {name}",
   ```

   g) replace the line
   ```text
         "retention_days": "أيام الاحتفاظ"
   ```
   with
   ```text
         "retention_days": "أيام الاحتفاظ",
         "holiday_date": "تاريخ العطلة",
         "day_0": "الأحد",
         "day_1": "الاثنين",
         "day_2": "الثلاثاء",
         "day_3": "الأربعاء",
         "day_4": "الخميس",
         "day_5": "الجمعة",
         "day_6": "السبت"
   ```

   The resulting file's Git blob is 3336001211f01d159327451f7faf03c4b7f9a549.

54. Check whether `apps/web/e2e/staff.ts` contains `| "director" | "reporter" | "controller" | "curator" | "sche`; if so record Already Applied when its Git blob is fa649520c13883a71075e12d1f79ca4347b99c7d, and otherwise stop and report. Otherwise make exactly this one edit (the staff helper of the browser tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator";
   ```
   with
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator" | "scheduler";
   ```

   The resulting file's Git blob is fa649520c13883a71075e12d1f79ca4347b99c7d.

55. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `TABLE(booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_o`; if so record Already Applied when its Git blob is 6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df, and otherwise stop and report. Otherwise make exactly these 4 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `booking_payment_schedule` | p_booking_id uuid | `TABLE(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric, paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)` | invoker | - | - | - | 2 | -- |
   ```
   insert
   ```text
   | `booking_readiness` | p_booking_id uuid | `TABLE(booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)` | invoker | - | - | - | 0 | -- |
   | `bookings_readiness` | p_booking_ids uuid[] | `TABLE(booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)` | invoker | - | - | - | 2 | -- |
   ```

   b) immediately after the line
   ```text
   | `remove_feature_group` | p_code text | `void` | invoker | MANAGE_PERMISSIONS | feature_groups | feature_groups | 2 | -- |
   ```
   insert
   ```text
   | `remove_holiday` | p_holiday_id uuid | `uuid` | invoker | - | - | - | 2 | -- |
   ```

   c) immediately after the line
   ```text
   | `set_branch_active` | p_branch_id uuid, p_is_active boolean | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
   ```
   insert
   ```text
   | `set_branch_hours` | p_branch_id uuid, p_periods jsonb | `integer` | invoker | MANAGE_BRANCHES | branch_business_hours | - | 5 | -- |
   ```

   d) replace the line
   ```text
   **130 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **134 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```

   The resulting file's Git blob is 6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df.

56. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2027-01-02 (CRM SPEC-381: LEAD-8, USR-9 and OPS-9 found and fixed; guard tes`; if so record Already Applied when its Git blob is eb848adcdb7e9e2b831188b6ab57b3b436daf163, and otherwise stop and report. Otherwise make exactly these 4 edits (the gap register), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378: DOC-12 found and fixed, DC-2 extended to seven more writes; migrations `20261226100000` and `20261226110000`, guard test 257.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381: LEAD-8, USR-9 and OPS-9 found and fixed; guard tests 230, 231 and 232.)

   Previously: 2026-12-28 (CRM SPEC-378: DOC-12 found and fixed, DC-2 extended to seven more writes; migrations `20261226100000` and `20261226110000`, guard test 257.)
   ```

   b) immediately after the line
   ```text
   | LEAD-7 | **An employee without ASSIGN_LEAD acted on an unassigned lead, because the handler check compared against a NULL assignee** | routing / authorization | **High** | R | 6 | M | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129110000`).** MEASURED on the local stack at `f8fac95` plus `20261129100000`: found by the FE-3 browser check `e2e/writes.spec.ts` and confirmed by a rolled-back impersonation probe, an `employee` logged an interaction on an unassigned lead of their own department and the call returned an id. The handler rule `not (v_actor is not null and v_actor = v_assigned) and not app.has_permission('ASSIGN_LEAD')` is NULL when the lead has no assignee, so plpgsql skipped the IF and the refusal never ran. It sat in four bodies: `app.record_lead_interaction`, `app.advance_lead` (non-closure), `app.convert_lead` and `app.require_lead_handler`, which the direct-DML guards `app.enforce_status_transition` and `app.guard_lead_interaction_authority` call. A read-only read of Primary found the same expression in all four. Canon 28: ASSIGN_LEAD is No for Employee, so a lead with no assignee has no assigned handler. Repair: `v_actor is not null and v_assigned is not null and v_actor = v_assigned`, nothing else in the four bodies changed. Guard: `200_an_unassigned_lead_has_no_handler_test.sql`, red before the repair (12 of 20 failed) and green after | — | SPEC-346-the-fe3-client-writes-are-carried-and-built | 11-29 | 11-29 |
   ```
   insert
   ```text
   | LEAD-8 | **The lead clock ran while the branch was closed** | business rule · operations | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-381, `20261227090000`).** `app.process_lead_sla` counted every minute, so a lead that arrived at closing time was warned about and moved to a colleague overnight. Repair: it counts only the hours the branch is open and stops on its days off; a branch without hours keeps the running clock; every change of hours or days off is written to History. Guard: `232_the_lead_clock_follows_branch_hours_test.sql`. | — | SPEC-381-trips-that-still-need-work-and-warnings-in-opening-hours | 01-02 | 01-02 |
   ```

   c) immediately after the line
   ```text
   | USR-8 | **A member created by an administrator had no way to a first sign-in, and a suspension carried no note** | product · security | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224100000`).** The member's record existed but nothing sent an invitation, so a sign-in had to be made outside the application. Repair: `request_user_security_action` accepts `invite` for a member of the caller's own company who has no sign-in, under `MANAGE_USERS` and the existing step-up; the Edge Function `user-security` sends one e-mail and the member chooses the password; suspending or lifting a suspension takes an optional note of at most 500 characters, kept on the status change and on the event. No administrator sees a password or a link. Guard: `230_invite_a_member_to_sign_in_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```
   insert
   ```text
   | USR-9 | **An invitation could remove a password its owner had just chosen** | security · data integrity | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-381, `20261227080000`).** `user-security` read the account and removed the password in a second call, so a person who confirmed the address between the two lost the new password. Repair: `app.clear_unclaimed_password`, executable by `service_role` only, decides and removes in one statement, only while the address is unconfirmed; a password reset asks it first too. Guard: `230_invite_a_member_to_sign_in_test.sql`. | — | SPEC-381-trips-that-still-need-work-and-warnings-in-opening-hours | 01-02 | 01-02 |
   ```

   d) immediately after the line
   ```text
   | OPS-8 | **A scheduled job that failed or no longer started was reported to nobody** | operations · observability | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224110000`).** `app.scheduled_job_health` reported missing and switched-off jobs only. Repair: it also reports a job whose latest runs failed and a job that no longer starts; a daily cleanup keeps seven days of run history; the Edge Function `job-health` answers only yes (200) or no (503) to an outside watcher. Guard: `231_a_stopped_job_is_reported_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```
   insert
   ```text
   | OPS-9 | **A scheduled job that was removed was reported to nobody** | operations · observability | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-381, `20261227081000`).** `app.scheduled_job_health` looked only at jobs that exist; the OPS-8 row says that missing jobs were reported, and they were not. Repair: `app.required_scheduled_jobs` names the jobs that must run, and one that is absent or switched off is reported like one that stopped. Guard: `231_a_stopped_job_is_reported_test.sql`. | — | SPEC-381-trips-that-still-need-work-and-warnings-in-opening-hours | 01-02 | 01-02 |
   ```

   The resulting file's Git blob is eb848adcdb7e9e2b831188b6ab57b3b436daf163.

57. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2027-01-02 (CRM SPEC-381:`; if so record Already Applied when its Git blob is 7e1050cdd493a2eccd6cfe28c6085c402ab283c6, and otherwise stop and report. Otherwise make exactly these 3 edits (the surface disposition), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378: `documents`, `document_versions` and `idempotency_keys` keep their dispositions and gain DOC-12 and the wider DC-2, proved by test 257.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381: `leads`, `branch_business_hours`, `holidays`, `users`, `booking_item_hotel_stays` and `booking_item_flight_segments` keep their dispositions, proved by tests 230 to 234 and 236.)

   Previously: 2026-12-28 (CRM SPEC-378: `documents`, `document_versions` and `idempotency_keys` keep their dispositions and gain DOC-12 and the wider DC-2, proved by test 257.)
   ```

   b) replace the line
   ```text
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4, LEAD-7, PERF-6 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) CRM SPEC-346 (2026-11-30) closes LEAD-7: an unassigned lead has no handler, so only an ASSIGN_LEAD holder acts on it through the RPCs and the status guard; `200_an_unassigned_lead_has_no_handler_test.sql` pins it. |
   ```
   with
   ```text
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4, LEAD-7, PERF-6, LEAD-8 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) CRM SPEC-346 (2026-11-30) closes LEAD-7: an unassigned lead has no handler, so only an ASSIGN_LEAD holder acts on it through the RPCs and the status guard; `200_an_unassigned_lead_has_no_handler_test.sql` pins it. |
   ```

   c) replace the line
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6, USR-7, USR-8 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. **2026-12-23 (CRM SPEC-373, USR-7):** `public.set_my_phone` changes only the caller's own phone, `user_details_changed` records changes of name and phone, and a deactivation keeps its reason; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. USR-4 stays open. |
   ```
   with
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6, USR-7, USR-8, USR-9 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. **2026-12-23 (CRM SPEC-373, USR-7):** `public.set_my_phone` changes only the caller's own phone, `user_details_changed` records changes of name and phone, and a deactivation keeps its reason; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. USR-4 stays open. |
   ```

   The resulting file's Git blob is 7e1050cdd493a2eccd6cfe28c6085c402ab283c6.

58. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2027-01-02 (CRM SPEC-381, V1 step 2, under the owner's release order of 2026`; if so record Already Applied when its Git blob is 550a7deef48e98fe93eb4e5ac1f1f9eba214144d, and otherwise stop and report. Otherwise make exactly this one edit (the execution plan), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-28 (CRM SPEC-378, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: a document's file goes straight to storage and counts only once it is there, an invoice, payment, supplier payment, refund, quotation, document or document version is written once however often its form is sent, and a form keeps what was typed when the answer is lost. Migrations `20261226100000` and `20261226110000`, guard test 257. An independent review refused five earlier versions of this change; every finding that was accepted is repaired here.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381, V1 step 2, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: every booking says whether the trip is ready, the hotel's two deadlines are reminded, the lead clock follows the branch's hours, and a lead shows its next follow-up. Migrations `20261227080000` to `20261227131000`, guard tests 230 to 234 and 236.)

   Previously: 2026-12-28 (CRM SPEC-378, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: a document's file goes straight to storage and counts only once it is there, an invoice, payment, supplier payment, refund, quotation, document or document version is written once however often its form is sent, and a form keeps what was typed when the answer is lost. Migrations `20261226100000` and `20261226110000`, guard test 257. An independent review refused five earlier versions of this change; every finding that was accepted is repaired here.)
   ```

   The resulting file's Git blob is 550a7deef48e98fe93eb4e5ac1f1f9eba214144d.

59. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 316 migrations** (latest`; if so record Already Applied when its Git blob is 85af2ea439ebaff64c508361769c077985e183e4, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 316 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 309 migrations** (latest `20261226110000`), ledger `2e1660c12af696785f4d14a2908ac648`. full-function-surface hash `4070bbfd4b0f84abb1d7f6fe066ecd51` (513 functions), structural-surface hash `10e9c54562cbbb58f504f321f769b267` (3,971 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-28. **130 client RPCs**. Suite **232 files / 5494 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 316 migrations** (latest `20261227131000`), ledger `2ac90bf5860d1e8054db89f05e076917`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 309 (`20261226110000`) until SPEC-381 is applied; at that state: full-function-surface hash `4070bbfd4b0f84abb1d7f6fe066ecd51` (513 functions), structural-surface hash `10e9c54562cbbb58f504f321f769b267` (3,971 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-28. **134 client RPCs**. Suite **236 files / 5,749 assertions**.
   ```

   The resulting file's Git blob is 85af2ea439ebaff64c508361769c077985e183e4.

60. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 95 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 316 migrations, latest `20261227131000`, fingerprint `2ac90bf5860d1e8054db89f05e076917`, 236 files and 5,749 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 309, `20261226110000` and `2e1660c12af696785f4d14a2908ac648`; the seven versions, the thirteen new `app` functions and five new `public` ones, the view `leads_with_follow_up`, the columns `option_expires_at` and `free_cancellation_ends_at` and the two new indexes absent; no opening-hours row with a day outside 0 to 6 and no two equal days off; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `branch_business_hours`, `holidays`, `leads`, `tasks`, `bookings`, `booking_items`, `booking_item_hotel_stays`, `booking_item_flight_segments`, `service_requests`, `user_reminder_preferences`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 59. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

61. **Apply the seven exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261227080000`, `20261227081000`, `20261227090000`, `20261227100000`, `20261227110000`, `20261227130000` and `20261227131000`. Afterward verify the seven ledger rows; the replaced bodies and unchanged grants of `app.scheduled_job_health`, `app.process_lead_sla`, `app.reminders_due`, `app.staff_agenda` and `app.booking_departure_checklist`; the thirteen new `app` functions and the five `public` ones, none executable by `anon`, with `clear_unclaimed_password` executable by `service_role` only; the view `leads_with_follow_up` with the rights of its caller; the two columns; the four new or wider checks; the two triggers; the two indexes; the 34 public row rules that ask another table, each with `offset 0` in every EXISTS and otherwise equal to its text before; the three catalog values; 95 public tables, 82 catalog types, 699 values, 78 permissions and 323 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration. After the database readback, deploy the reviewed source of the Edge Functions `user-security` and `job-health` to the same project, each once, and read both back; an unauthenticated call to each must be refused. No secret is written and no message is sent.

62. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 59. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

63. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 61. Set `Last Completed: **SPEC-381: Trips that still need work, and warnings in opening hours.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] An invitation never replaces a password its owner chose. `check: blob supabase/migrations/20261227080000_an_invitation_keeps_a_chosen_password.sql ca333eef5819a2996f7a433b2a291554535b284b`
- [x] A removed or switched-off job is reported. `check: blob supabase/migrations/20261227081000_a_missing_job_is_reported.sql 7bceb6b03daa66d78af8f8bd8a3e1dda8d15abd5`
- [x] The lead clock counts only opening hours. `check: blob supabase/migrations/20261227090000_lead_clock_follows_branch_hours.sql f61ccd60fc250a312596af2dbc7339d2b553a786`
- [x] Hotel deadlines are reminded and on the agenda. `check: blob supabase/migrations/20261227100000_hotel_deadlines.sql 931819229639279654ba33eb618f575267c6e8ad`
- [x] The list and the booking page read one set of departure rules. `check: blob supabase/migrations/20261227110000_booking_readiness.sql 9449eab914f9efac714e92532c7167742aab49d4`
- [x] The next follow-up is the earliest open task the reader may see. `check: blob supabase/migrations/20261227130000_next_follow_up_from_tasks.sql 307339a69b04f3fe2260d1108eb6eae30ddb4424`
- [x] Every row rule that asks another table is planned once. `check: blob supabase/migrations/20261227131000_row_rules_are_planned_once.sql da2c3d65be7109b8d5466a383359733ad318a64d`
- [x] Test 232 proves the lead clock. `check: blob supabase/tests/232_the_lead_clock_follows_branch_hours_test.sql e6360b4a71b99693778a832d510423f27be8dbcc`
- [x] Test 233 proves the hotel deadlines. `check: blob supabase/tests/233_hotel_deadlines_are_reminded_and_on_the_agenda_test.sql 99dd59276a36a97b0fad703a268fbe022b9eda78`
- [x] Test 234 proves the readiness word. `check: blob supabase/tests/234_booking_readiness_test.sql 18bbc579c3e60596130d2bbc810411f03c682955`
- [x] Test 236 proves the next follow-up. `check: blob supabase/tests/236_next_follow_up_test.sql 0ff65c62a14b5c1a7fb9f5415c611a5ea793042f`
- [x] Browser tests prove the new screens. `check: blob apps/web/e2e/readiness.spec.ts 7d25d7fdcd2f86660da21d5e30f962bddae0833a`
- [x] The readiness word has one badge. `check: blob apps/web/src/components/crm/readiness.tsx 5ba1a742f09d4f6eab50d8a064090483f6b39339`
- [x] The invitation check signs in with the links it receives. `check: blob scripts/verify_invitations.py 78a35a69f717d01319724a8787e29b9f636a748d`
- [x] Test 06 refuses a row rule that is planned twice. `check: blob supabase/tests/06_rls_initplan_wrapping_test.sql ab363c998c78306e21996cb5373365095c79f53b`
- [x] Test 53 pins the public functions. `check: blob supabase/tests/53_api_surface_test.sql feadd89839939089585a9651a295c08ca659aae0`
- [x] Test 104 names the new columns. `check: blob supabase/tests/104_booking_item_passenger_manifest_surface_test.sql ee1c78e31ae67c8df26f2a1c166195dd7c06881c`
- [x] Test 195 reaches the new functions. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql e54eb986a6c4df897f9738ac818d76804d51cc01`
- [x] Test 223 names the traveller without a flight back. `check: blob supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql fc60a352ffb510fdceaad117448526d4368c95a0`
- [x] Test 230 proves whose password is cleared. `check: blob supabase/tests/230_invite_a_member_to_sign_in_test.sql 6cad3527d787702a7452db9f49c25afb56c5dc0a`
- [x] Test 231 compares the job list both ways. `check: blob supabase/tests/231_a_stopped_job_is_reported_test.sql e84a5231204705809cccfb2eee4ff8b81a33443e`
- [x] Test 257 keeps a document in its lists while a newer version waits. `check: blob supabase/tests/257_money_and_documents_are_written_once_test.sql 8f2de230567e3f36166caee50d1ede8accf79f6a`
- [x] The smoke test expects the three new catalog values. `check: blob scripts/verify_database.sql 3e473cf1a991d1a2b414cba02d4927ead6fb403d`
- [x] The invitation asks the database to clear a password. `check: blob supabase/functions/user-security/index.ts bf1cfff814b334b72b47c55f342813ec08b178a5`
- [x] The job alarm names a missing job. `check: blob supabase/functions/job-health/index.ts c5d64d3801343559302566bc026bed57a7e31778`
- [x] The local project asks for a confirmed address. `check: blob supabase/config.toml 00e0b30958fece2a2a3b50855adb3fa7fe4f2812`
- [x] Canon 25 lists the hotel deadline notification. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 7174b808398a5bee8e654b74ebf0c399a15dd46f`
- [x] Canon 27 describes the two new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md 4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6`
- [x] Canon 28 describes the password rule. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md a843f236713c4bc2e82e89a119ff02eb95faad10`
- [x] The local test company has follow-up tasks and one more manager. `check: blob apps/web/scripts/local-fixture.mjs 8cf1c750d512260e9afd73b6e75cf61f3db45957`
- [x] The training company has a follow-up task. `check: blob apps/web/scripts/seed-training.mjs 6fa8936268c8e4f4d228caf2d880fd40ca2ab203`
- [x] The generated types match the database. `check: blob apps/web/src/lib/database.types.ts 3139c1ccee9db51e80393e7a65d5c8927d6803ab`
- [x] The record reads include readiness and hours. `check: blob apps/web/src/lib/crm.ts ac1c9a64ef771ca78754f0d16aa5862161dd709c`
- [x] Hours and days off are parsed strictly. `check: blob apps/web/src/lib/crm-forms.ts 89efaaa6f08ee5071cb9257089527b693781f29c`
- [x] Unit tests prove the new form parsers. `check: blob apps/web/src/lib/crm-forms.test.ts 8b8736d4b74ad2047e0990ad16e197d20dd307b4`
- [x] The agenda's task view includes the hotel deadlines. `check: blob apps/web/src/lib/crm-params.ts 4494ecf504c5e390613bfacc7c9c7da67d0166a0`
- [x] History shows hours and days off. `check: blob apps/web/src/lib/activity.ts b968e06962addf9e7a11635d0a08bbc021e1e0fd`
- [x] Unit tests prove the History entries. `check: blob apps/web/src/lib/activity.test.ts 1672d94aebd7c9dde524b85e8991f85a5efcc020`
- [x] A hotel stay carries its two moments. `check: blob apps/web/src/lib/service-details.ts 9f06a35ce940253a3f460aca6affea329acb58aa`
- [x] Hours and days off are saved as the signed-in person. `check: blob apps/web/src/app/actions/admin.ts 39f43bb0a45ff5616354409443f59681aa02ad64`
- [x] The administration forms edit hours and days off. `check: blob apps/web/src/components/crm/admin-forms.tsx e2f3bea02590afa02cf93b658ded2f95ef490796`
- [x] The agenda names the hotel deadlines. `check: blob apps/web/src/components/crm/agenda-list.tsx 654f805b21b1784e29727c832c9d9e05653327c4`
- [x] The booking list shows the readiness word. `check: blob apps/web/src/components/crm/booking-list.tsx f0c68f7cf8a05ecf4334215ef682f5414c94220f`
- [x] The checklist shows a hidden line as not checkable. `check: blob apps/web/src/components/crm/departure-checklist.tsx a24df61aa33208ac0fd52a43113f13880e9016b7`
- [x] The lead list reads the next follow-up from tasks. `check: blob apps/web/src/components/crm/lead-list.tsx 0842b33d0f510559be1e46402494633b507a8797`
- [x] The branches page shows hours and days off. `check: blob apps/web/src/app/[locale]/app/admin/branches/page.tsx 8bf1b1c07934391bc058a8778f464bf0033dfc01`
- [x] The bookings page reads readiness once for a page of rows. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx 43bdc96d47b61ed3edba0265bdf97f0a8d6243b8`
- [x] The booking page shows the readiness word. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 8bf7999f94603fc32183f03fdca405ab842fcccf`
- [x] The export reads the next follow-up from tasks. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts eeaf2175c68a9e4caadededd66f112443d4e9d9a`
- [x] The lead page reads the next follow-up from tasks. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx db254b2a5329a0db88cd96051c6ce275b06c4f63`
- [x] The phone paints the frame in the colour of the application. `check: blob apps/web/src/app/[locale]/layout.tsx d89082cfb05ec7a71f057c89b4736c222f766763`
- [x] Every new screen text exists in English. `check: blob apps/web/messages/en.json 0011e72edfcad04af3eeb625f7885da63a7fa230`
- [x] Every new screen text exists in Arabic. `check: blob apps/web/messages/ar.json 3336001211f01d159327451f7faf03c4b7f9a549`
- [x] The staff browser helper is bound. `check: blob apps/web/e2e/staff.ts fa649520c13883a71075e12d1f79ca4347b99c7d`
- [x] The API contract names the new functions. `check: blob reports/master/MASTER_API_CONTRACT.md 6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df`
- [x] The gap register records what this change closes. `check: blob reports/master/MASTER_GAP_REGISTER.md eb848adcdb7e9e2b831188b6ab57b3b436daf163`
- [x] The surface disposition names the changed surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 7e1050cdd493a2eccd6cfe28c6085c402ab283c6`
- [x] The execution plan records this change. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 550a7deef48e98fe93eb4e5ac1f1f9eba214144d`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The root package manifest is unchanged. `check: same package.json @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The root lockfile is unchanged. `check: same package-lock.json @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @e2afffe392ab6c791d05f0a16fd9aef3f73735cb`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **236 files / 5,749 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2027-01-02 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was e2afffe392ab6c791d05f0a16fd9aef3f73735cb and every source anchor matched there; Draft allocated as b41170b and approved as 209d621 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261227080000_an_invitation_keeps_a_chosen_password.sql` edited exactly as the step states; blob ca333eef5819a2996f7a433b2a291554535b284b (39 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261227081000_a_missing_job_is_reported.sql` edited exactly as the step states; blob 7bceb6b03daa66d78af8f8bd8a3e1dda8d15abd5 (62 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261227090000_lead_clock_follows_branch_hours.sql` edited exactly as the step states; blob f61ccd60fc250a312596af2dbc7339d2b553a786 (561 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/migrations/20261227100000_hotel_deadlines.sql` edited exactly as the step states; blob 931819229639279654ba33eb618f575267c6e8ad (392 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/migrations/20261227110000_booking_readiness.sql` edited exactly as the step states; blob 9449eab914f9efac714e92532c7167742aab49d4 (358 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/migrations/20261227130000_next_follow_up_from_tasks.sql` edited exactly as the step states; blob 307339a69b04f3fe2260d1108eb6eae30ddb4424 (32 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/migrations/20261227131000_row_rules_are_planned_once.sql` edited exactly as the step states; blob da2c3d65be7109b8d5466a383359733ad318a64d (61 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/232_the_lead_clock_follows_branch_hours_test.sql` edited exactly as the step states; blob e6360b4a71b99693778a832d510423f27be8dbcc (406 insertions, 0 deletions (created)).
- Step 10 Applied: `supabase/tests/233_hotel_deadlines_are_reminded_and_on_the_agenda_test.sql` edited exactly as the step states; blob 99dd59276a36a97b0fad703a268fbe022b9eda78 (271 insertions, 0 deletions (created)).
- Step 11 Applied: `supabase/tests/234_booking_readiness_test.sql` edited exactly as the step states; blob 18bbc579c3e60596130d2bbc810411f03c682955 (356 insertions, 0 deletions (created)).
- Step 12 Applied: `supabase/tests/236_next_follow_up_test.sql` edited exactly as the step states; blob 0ff65c62a14b5c1a7fb9f5415c611a5ea793042f (106 insertions, 0 deletions (created)).
- Step 13 Applied: `apps/web/e2e/readiness.spec.ts` edited exactly as the step states; blob 7d25d7fdcd2f86660da21d5e30f962bddae0833a (397 insertions, 0 deletions (created)).
- Step 14 Applied: `apps/web/src/components/crm/readiness.tsx` edited exactly as the step states; blob 5ba1a742f09d4f6eab50d8a064090483f6b39339 (26 insertions, 0 deletions (created)).
- Step 15 Applied: `scripts/verify_invitations.py` edited exactly as the step states; blob 78a35a69f717d01319724a8787e29b9f636a748d (253 insertions, 0 deletions (created)).
- Step 16 Applied: `supabase/tests/06_rls_initplan_wrapping_test.sql` edited exactly as the step states; blob ab363c998c78306e21996cb5373365095c79f53b (24 insertions, 1 deletions).
- Step 17 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob feadd89839939089585a9651a295c08ca659aae0 (15 insertions, 4 deletions).
- Step 18 Applied: `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` edited exactly as the step states; blob ee1c78e31ae67c8df26f2a1c166195dd7c06881c (1 insertions, 1 deletions).
- Step 19 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob e54eb986a6c4df897f9738ac818d76804d51cc01 (6 insertions, 1 deletions).
- Step 20 Applied: `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` edited exactly as the step states; blob fc60a352ffb510fdceaad117448526d4368c95a0 (4 insertions, 4 deletions).
- Step 21 Applied: `supabase/tests/230_invite_a_member_to_sign_in_test.sql` edited exactly as the step states; blob 6cad3527d787702a7452db9f49c25afb56c5dc0a (33 insertions, 1 deletions).
- Step 22 Applied: `supabase/tests/231_a_stopped_job_is_reported_test.sql` edited exactly as the step states; blob e84a5231204705809cccfb2eee4ff8b81a33443e (16 insertions, 1 deletions).
- Step 23 Applied: `supabase/tests/257_money_and_documents_are_written_once_test.sql` edited exactly as the step states; blob 8f2de230567e3f36166caee50d1ede8accf79f6a (8 insertions, 1 deletions).
- Step 24 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 3e473cf1a991d1a2b414cba02d4927ead6fb403d (5 insertions, 3 deletions).
- Step 25 Applied: `supabase/functions/user-security/index.ts` edited exactly as the step states; blob bf1cfff814b334b72b47c55f342813ec08b178a5 (18 insertions, 12 deletions).
- Step 26 Applied: `supabase/functions/job-health/index.ts` edited exactly as the step states; blob c5d64d3801343559302566bc026bed57a7e31778 (14 insertions, 5 deletions).
- Step 27 Applied: `supabase/config.toml` edited exactly as the step states; blob 00e0b30958fece2a2a3b50855adb3fa7fe4f2812 (3 insertions, 1 deletions).
- Step 28 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob 7174b808398a5bee8e654b74ebf0c399a15dd46f (1 insertions, 0 deletions).
- Step 29 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob 4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6 (12 insertions, 0 deletions).
- Step 30 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob a843f236713c4bc2e82e89a119ff02eb95faad10 (3 insertions, 1 deletions).
- Step 31 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob 8cf1c750d512260e9afd73b6e75cf61f3db45957 (9 insertions, 3 deletions).
- Step 32 Applied: `apps/web/scripts/seed-training.mjs` edited exactly as the step states; blob 6fa8936268c8e4f4d228caf2d880fd40ca2ab203 (2 insertions, 1 deletions).
- Step 33 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 3139c1ccee9db51e80393e7a65d5c8927d6803ab (114 insertions, 3 deletions).
- Step 34 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob ac1c9a64ef771ca78754f0d16aa5862161dd709c (55 insertions, 11 deletions).
- Step 35 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 89efaaa6f08ee5071cb9257089527b693781f29c (68 insertions, 2 deletions).
- Step 36 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 8b8736d4b74ad2047e0990ad16e197d20dd307b4 (106 insertions, 0 deletions).
- Step 37 Applied: `apps/web/src/lib/crm-params.ts` edited exactly as the step states; blob 4494ecf504c5e390613bfacc7c9c7da67d0166a0 (1 insertions, 1 deletions).
- Step 38 Applied: `apps/web/src/lib/activity.ts` edited exactly as the step states; blob b968e06962addf9e7a11635d0a08bbc021e1e0fd (2 insertions, 0 deletions).
- Step 39 Applied: `apps/web/src/lib/activity.test.ts` edited exactly as the step states; blob 1672d94aebd7c9dde524b85e8991f85a5efcc020 (6 insertions, 2 deletions).
- Step 40 Applied: `apps/web/src/lib/service-details.ts` edited exactly as the step states; blob 9f06a35ce940253a3f460aca6affea329acb58aa (12 insertions, 2 deletions).
- Step 41 Applied: `apps/web/src/app/actions/admin.ts` edited exactly as the step states; blob 39f43bb0a45ff5616354409443f59681aa02ad64 (48 insertions, 0 deletions).
- Step 42 Applied: `apps/web/src/components/crm/admin-forms.tsx` edited exactly as the step states; blob e2f3bea02590afa02cf93b658ded2f95ef490796 (111 insertions, 1 deletions).
- Step 43 Applied: `apps/web/src/components/crm/agenda-list.tsx` edited exactly as the step states; blob 654f805b21b1784e29727c832c9d9e05653327c4 (2 insertions, 0 deletions).
- Step 44 Applied: `apps/web/src/components/crm/booking-list.tsx` edited exactly as the step states; blob f0c68f7cf8a05ecf4334215ef682f5414c94220f (7 insertions, 4 deletions).
- Step 45 Applied: `apps/web/src/components/crm/departure-checklist.tsx` edited exactly as the step states; blob a24df61aa33208ac0fd52a43113f13880e9016b7 (14 insertions, 6 deletions).
- Step 46 Applied: `apps/web/src/components/crm/lead-list.tsx` edited exactly as the step states; blob 0842b33d0f510559be1e46402494633b507a8797 (2 insertions, 2 deletions).
- Step 47 Applied: `apps/web/src/app/[locale]/app/admin/branches/page.tsx` edited exactly as the step states; blob 8bf1b1c07934391bc058a8778f464bf0033dfc01 (92 insertions, 5 deletions).
- Step 48 Applied: `apps/web/src/app/[locale]/app/bookings/page.tsx` edited exactly as the step states; blob 43bdc96d47b61ed3edba0265bdf97f0a8d6243b8 (3 insertions, 2 deletions).
- Step 49 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob 8bf7999f94603fc32183f03fdca405ab842fcccf (15 insertions, 5 deletions).
- Step 50 Applied: `apps/web/src/app/[locale]/app/export/[list]/route.ts` edited exactly as the step states; blob eeaf2175c68a9e4caadededd66f112443d4e9d9a (1 insertions, 1 deletions).
- Step 51 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob db254b2a5329a0db88cd96051c6ce275b06c4f63 (1 insertions, 1 deletions).
- Step 52 Applied: `apps/web/src/app/[locale]/layout.tsx` edited exactly as the step states; blob d89082cfb05ec7a71f057c89b4736c222f766763 (4 insertions, 1 deletions).
- Step 53 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 0011e72edfcad04af3eeb625f7885da63a7fa230 (45 insertions, 1 deletions).
- Step 54 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 3336001211f01d159327451f7faf03c4b7f9a549 (45 insertions, 1 deletions).
- Step 55 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob fa649520c13883a71075e12d1f79ca4347b99c7d (1 insertions, 1 deletions).
- Step 56 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df (5 insertions, 1 deletions).
- Step 57 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob eb848adcdb7e9e2b831188b6ab57b3b436daf163 (6 insertions, 1 deletions).
- Step 58 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 7e1050cdd493a2eccd6cfe28c6085c402ab283c6 (5 insertions, 3 deletions).
- Step 59 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 550a7deef48e98fe93eb4e5ac1f1f9eba214144d (3 insertions, 1 deletions).
- Step 60 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 59, pre-deploy Live state, blob 85af2ea439ebaff64c508361769c077985e183e4); Draft Step 62 then replaced that Live state with the verified 316 state, committed blob d571bf96aa37bb727742e38bbb86ed0d9f6f1d2b (1 insertions, 1 deletions against the Approve commit).
- Draft Step 60 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 236 files / 5749 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 95 tables and 82/699 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec381/runtime/original-readiness.log, SHA-256 b9858bd6a9bcfa69b01fa3e776598718ea40f8709611d25ccfc9803c830a2881); local ledger 316 / 20261227131000 / 2ac90bf5860d1e8054db89f05e076917, migration blobs and the generated API contract PASS (original-step60-local-full.log, SHA-256 e8ba1d00bd5dadfb33f89048032b27ccad43bce6fb3df4df0d47f41b47136b85; consistency reported only RECOVER-1); local parity 316 recorded (original-local-parity-316.log, local-target-facts-316.json); Primary read-only preflight 309 / 20261226110000 / 2e1660c12af696785f4d14a2908ac648, the seven targets absent, MATCH (primary-preflight-step60.log, SHA-256 39fc269f3ffa32eb086daad302d7abe8de8542d1df601fc29e8ef4f40297e585).
- Draft Step 61 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-381-DELEGATED.md, SHA-256 4fcb421ac2d47b0b8965676ea4245ed2cd5e4a83ec5fd8f6a76fbd5bf779ed46; not repeated), the seven migrations 20261227080000, 20261227081000, 20261227090000, 20261227100000, 20261227110000, 20261227130000, 20261227131000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (7/7 MATCH, gate2-transcription-md5.log, SHA-256 1854d46b2eac0bfcaecfd99f5c419131fea095cd3b4f6e74f37b0abdcdbffaaf); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 dbc8170dc0ec0b74bd0e61e1fa6d41ff4e050e224e241c5197c5a868a8a29a03), guards passed; post-deploy ledger 316 / 20261227131000 / 2ac90bf5860d1e8054db89f05e076917, the target facts equal local-target-facts-316.json in every field but read time, rows and the named hosted default right, and all ten ACL parity surfaces plus combined 81a2f1bd774eb5b85a70cf3768a44c0a (4022) and functions 7c97b8e466e95a6da485001374c306dc (531) equal the local 316 state (original-primary-postdeploy-read.log, SHA-256 e9d436a8495f900f285f337713db651b7e6639d949ff5813ab5c0cd8b8fdcc94). After that, the Edge Functions user-security and job-health were deployed once each, read back equal to the committed source, and refused every call without a login (original-edge-readback.log, SHA-256 d2bfedbf5c5b6271e219d5d2ad17011f6bcea6c81b5fde8feeae9c42cb6a08f1). Founder Secondary untouched.
- Draft Step 62 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 316-entry ledger read from Primary at 2027-01-02T04:14:42.706385Z at the Approve commit (fingerprint 2ac90bf5860d1e8054db89f05e076917), function surface 7c97b8e466e95a6da485001374c306dc (531) and structural surface 81a2f1bd774eb5b85a70cf3768a44c0a (4022) with all ten section hashes, blob 56b142b0975a53beb5f29e0db1d1fd6327009a4e (17 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 236 / 5749; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step62.log, SHA-256 6a0a8bbb5450ad1f5d17e84dde4b72564893fc5498db69b422e454d09580567e); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2027-01-02 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-381 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2027-01-02-staged-release.md (SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5). Exact Draft SHA-256 1C2658FF70F9E317DB594956F17669B132B28FF35C92C981298265D9C7CFE676, Git blob a7468cc947c1ba72d5e0baef40b8400abef7c1c5, baseline e2afffe392ab6c791d05f0a16fd9aef3f73735cb. Not typed by the owner. Primary apply needs its own Gate 2 record. Workbench record GATE1-SPEC-381-DELEGATED.md, SHA-256 ABBE82E03814926CCF2115D32211BC4441F34C02F42122112001E488E4F6BE3B. Immediately before allocation the hash, the Draft blob a7468cc947c1ba72d5e0baef40b8400abef7c1c5, all 45 source anchors, the baseline HEAD e2afffe392ab6c791d05f0a16fd9aef3f73735cb against refreshed origin/main e2afffe392ab6c791d05f0a16fd9aef3f73735cb and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as b41170b. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 1C2658FF70F9E317DB594956F17669B132B28FF35C92C981298265D9C7CFE676, allocated blob a7468cc947c1ba72d5e0baef40b8400abef7c1c5, the 59 literal outputs (seven migrations: an invitation keeps a chosen password, a missing job is reported, the lead clock follows opening hours, two hotel deadlines, the readiness of a booking, the next follow-up of a lead, row rules planned once; five new pgTAP tests and the updated ones; the database smoke count and the invitation check; the Edge Functions user-security and job-health; the web app pages, actions, messages, unit tests and browser tests; the regenerated database types and generated API contract; the canon texts and master registers; and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 9 unchanged files and the declared scope verified; the seven migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence, and both Edge Functions deployed once and read back; the five guard suites (four guard self-tests and the readiness self-test), the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db211 (database id 7726062707744792608) from a clean clone at aa4990085846e8e6bb8bb00a5faea1f7a792745b, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 316 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt 36903882413e60b2f5e01c119adbc89ceee39877cb57d23bdfb12f04f7434da7, finishHead aa4990085846e8e6bb8bb00a5faea1f7a792745b, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 36903882413e60b2f5e01c119adbc89ceee39877cb57d23bdfb12f04f7434da7 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the native Review is a self-review; the independent check is the one recorded under Pass 2.

## Notes

Baseline: e2afffe392ab6c791d05f0a16fd9aef3f73735cb (SPEC-380 Complete and released; CRM main at e2afffe).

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

The decisions are Workbench `data/records/batch6/fe4/spec381/DECISION-SPEC-381.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec381/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/06_rls_initplan_wrapping_test.sql` | `af64b46762a221adfbe8f7f731f3640e0e581f23` |
| `supabase/tests/53_api_surface_test.sql` | `a08abd991af07a7999f920c0791382281b2c611c` |
| `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` | `1a060b9d0953d15b0ff0f915e44b3d8124a70541` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `23bb39f290056450b7010a41f6df7d76416c56f4` |
| `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` | `bd98345a82eff1d621403001f6a9e706550b56f4` |
| `supabase/tests/230_invite_a_member_to_sign_in_test.sql` | `7154a2355614cde5fe04a0cd495e2de321856756` |
| `supabase/tests/231_a_stopped_job_is_reported_test.sql` | `84567d22b2a9f1a5d63335db27bd537ec76b3fe5` |
| `supabase/tests/257_money_and_documents_are_written_once_test.sql` | `217b4cd773e7164d08565378b07214cafbf544e0` |
| `scripts/verify_database.sql` | `c4cc2d51a895a811901cfafbcf09814a84fdcfc0` |
| `supabase/functions/user-security/index.ts` | `45d94ee4289256f9046af29273e1f91446450883` |
| `supabase/functions/job-health/index.ts` | `fbff611d79a5c4d3d0d8d7a3dad3c9d704584d0d` |
| `supabase/config.toml` | `61bb39c043147f3a682d509611d919d4863d0c9e` |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `8d7eedb3872db1bc12ef6eaa92619c6338564ed7` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `b9e62bbc6b84e151681992871b7730569cacc9e5` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `3dc7f7351646fe80c6f0de26d673b6da1b073600` |
| `apps/web/scripts/local-fixture.mjs` | `88b212923fc453a42110fa2e6bd1948f4c63e26e` |
| `apps/web/scripts/seed-training.mjs` | `6f313bb78117a3a30a8b9a147bdd08e7952016b3` |
| `apps/web/src/lib/database.types.ts` | `a660c2c4cbee3c32b44944ccfbea599892d61ade` |
| `apps/web/src/lib/crm.ts` | `50cd15d2654a4ee89210c1f31b7165f2856a4602` |
| `apps/web/src/lib/crm-forms.ts` | `3901721d5f84644f3c9e44b8b69b3da5e696b099` |
| `apps/web/src/lib/crm-forms.test.ts` | `5ac81823dc1c46893db4727cfeb230598c241b27` |
| `apps/web/src/lib/crm-params.ts` | `38b0bd63e162bb9649477d06414d40134af8e7de` |
| `apps/web/src/lib/activity.ts` | `6c442453a3ecdf2613b39574926e42359d1a878f` |
| `apps/web/src/lib/activity.test.ts` | `68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8` |
| `apps/web/src/lib/service-details.ts` | `66a1a925b4034168156c27712b5737983b6f3358` |
| `apps/web/src/app/actions/admin.ts` | `d6217f4bc700c5b11f1639ce2c1be1adc05cf6ac` |
| `apps/web/src/components/crm/admin-forms.tsx` | `429a5b0acf45da27fb8e5c7e50f9c45ede1b4523` |
| `apps/web/src/components/crm/agenda-list.tsx` | `0c55ef29eb395a839c508a11d47780e41544c2aa` |
| `apps/web/src/components/crm/booking-list.tsx` | `147dbe63794b5a00c19acce06df978e9d7e9ab7a` |
| `apps/web/src/components/crm/departure-checklist.tsx` | `2b444c6a4a390a3f09111e6f0c66a4f98d5ea45b` |
| `apps/web/src/components/crm/lead-list.tsx` | `0f9843caca4edbf48d89e078182f3995ac86b4ac` |
| `apps/web/src/app/[locale]/app/admin/branches/page.tsx` | `5258f7591acad1da6c4ace6449ac18abc0677832` |
| `apps/web/src/app/[locale]/app/bookings/page.tsx` | `0fa51357dd0d838355dafde9090088fbd3499adc` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `6ca597207df89fcc9282f065f9c3e5e24fc4b9f8` |
| `apps/web/src/app/[locale]/app/export/[list]/route.ts` | `ee642966e16571171e39d4a34ddfefdda6e9ad3d` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `7b3efd998421aae00a2f25163d91a31933caba11` |
| `apps/web/src/app/[locale]/layout.tsx` | `d7a2db23ea641723f1408e2d9c8470f0df60777f` |
| `apps/web/messages/en.json` | `2d088ad4bd902d7f61e379b1dd9e6191aef42a70` |
| `apps/web/messages/ar.json` | `affc7fbbb60885c234f0115b91c0ffdab6642df3` |
| `apps/web/e2e/staff.ts` | `ddefa27f7b5191a3c0d4745f45597694ba30e35c` |
| `reports/master/MASTER_API_CONTRACT.md` | `e2bbf57efb553347a8acf12b91b38cf78d5ad46a` |
| `reports/master/MASTER_GAP_REGISTER.md` | `6674f34aa22a1d6dac5d96871dba8c050bbbdad0` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `bd62e3d8a990f0e97d97de4944c6100de6124bac` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `a786261da668002e627c4b402a3a336e2a810613` |
| `_ORVION_CANONICAL/manifest.md` | `5512c374fe87ca8af5c1418405318504f3f86ec6` |
