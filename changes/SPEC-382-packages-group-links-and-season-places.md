# Change Request — SPEC-382

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Stop staff typing the same trip twice, and let a customer see the trip without a call, as one change of 73 paths (45 changed, 28 new, none deleted). It changes eight things:

- a booking opened from an accepted quotation takes each line of it as a booked service, once, in the quotation's own order;
- a change of the cost or supplier of a booked service leaves an entry in its history, without the amount;
- the company saves the lines of a trip as a package, and staff put it into a draft quotation for a number of travellers in one press;
- chosen lines of an earlier quotation become a new draft for the same or another customer;
- a booking prints as an itinerary, and a confirmed service as a voucher, without any price;
- a customer opens the trip by a private link, without signing in. Staff make and stop the link;
- the company types its Hajj and Umrah places of a season, and staff see beside them what the bookings use;
- a phone or e-mail added to a customer later also fills the customer's own empty field, so that search finds it.

Four tables, one column, three catalog values, one permission key and nineteen triggers are added, with twenty-three functions in `app` and nine in `public`. No row is rewritten.

## Business Reason

Measured on 2026-12-25: a booking made from an accepted quotation of two lines received none of them, so staff typed every service again, and each typing can go wrong. Customers call to ask for flight times and hotel names that the CRM already holds. The owner put this step third in the release order of 2026-12-27.

## Risks

The seven migrations change live objects:

- `20261227140000`: adds a unique key to `public.quotation_items`; adds `quotation_item_id` to `public.booking_items` with a foreign key and one unique key; creates the default `clock_timestamp()` for `created_at` on both tables, two guards with their triggers and `app.add_quotation_lines_to_booking`;
- `20261227150000`: creates one trigger function on `public.booking_items`, which records three event codes that canon 27 already named and nothing emitted;
- `20261227160000`: creates `public.trip_packages` and `public.trip_package_lines`, readable by members and writable only through `app.save_trip_package`, and creates `app.add_package_to_quotation`;
- `20261227170000`: creates `public.trip_links`, the key `SHARE_TRIP_LINK` for the six roles that hold `CREATE_BOOKING`, the functions that make and stop a link, two triggers that stop the links when a booking moves to another customer or the feature is switched off, `app.booking_message_number`, which names the number the link may be sent to, and `app.trip_by_link`. Making a link, moving a booking to another customer and switching the feature off are refused in a transaction stricter than read committed, because such a transaction would decide by an old picture of the rows; the application uses read committed. It lets the role `anon` use the schema `app`, which is not served over HTTP, and run this one function;
- `20261227180000`: creates `app.copy_quotation` and `app.copy_quotation_once`;
- `20261227190000`: creates one trigger on `public.customer_contact_methods` that runs with the caller's own rights;
- `20261227200000`: creates `public.pilgrimage_season_places` and `app.pilgrimage_season_board`.

It moves pinned facts:

- public tables 95 to 99, all under row-level security; permissions 78 to 79; `role_permissions` rows 323 to 329; catalog values 699 to 702; 82 catalog types stay;
- the tables a member may insert into 61 to 62, because of `pilgrimage_season_places`;
- the suite grows from 236 files and 5,749 assertions to 243 files and 6,158 assertions;
- the generated API contract names 142 client functions, from 134.

What each new door may do:

- `public.trip_by_link` is the first function that a signed-out visitor may run. It takes a code of 128 random bits, compares its SHA-256, writes nothing and returns a fixed list of fields: the agency's contacts, dates, place, services, flights, hotels and how many passports are missing. It never returns a name, passport, price, cost, supplier, note or reference. A wrong, ended or stopped link, a suspended company and a switched-off feature give the same empty answer.
- `app.save_trip_package` and `app.pilgrimage_season_board` run with their owner's rights. The first asks for `MANAGE_TENANT_SETTINGS`, the second for `CREATE_QUOTATION`; each touches only the caller's company. The board counts every branch on purpose, or the places left would be wrong; it returns numbers and never a booking.
- Filling a booking, using a package and copying a quotation run with the caller's own rights and through the existing functions, so price caps, the draft-only rule and the row rules decide. One refused line refuses the whole press.

Known limits:

- whoever holds the address of a trip link can open it. Owner: Claude. Trigger: a report of misuse. Containment: the page names nobody, the link ends with the trip, and one press stops it;
- a changed locked cost is recorded without the old amount, the new amount and the reason that canon 27 asks for. Owner: Claude. Trigger: the form that edits a locked cost. Containment: the entry says who and when, and no screen edits a locked cost;
- two bookings made from one quotation each take its lines. Owner: Claude. Trigger: the first report of a double booking. Containment: staff see both bookings on the customer;
- nothing hosted and no real phone is proven. Owner: the project owner. Trigger: the hosting step. Containment: no customer uses the application yet.

The rollback path is a separately authorized corrective migration and a revert of the application files. A trip link can be stopped at once by staff, and the feature can be switched off for a company.

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-381 (Complete and released at 882516a5589604ee8d5c0267cc6cd6abe52bf381), and the released quotation, booking, customer, permission and feature-switch functions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-382-packages-group-links-and-season-places.md`
- `supabase/migrations/20261227140000_quotation_lines_into_booking.sql`
- `supabase/migrations/20261227150000_a_booked_services_cost_and_supplier_leave_a_record.sql`
- `supabase/migrations/20261227160000_trip_packages.sql`
- `supabase/migrations/20261227170000_customer_trip_link.sql`
- `supabase/migrations/20261227180000_copy_quotation.sql`
- `supabase/migrations/20261227190000_added_contact_reaches_the_customer.sql`
- `supabase/migrations/20261227200000_pilgrimage_season_places.sql`
- `supabase/tests/237_quotation_lines_into_booking_test.sql`
- `supabase/tests/238_booking_item_cost_and_supplier_events_test.sql`
- `supabase/tests/239_trip_packages_test.sql`
- `supabase/tests/240_customer_trip_link_test.sql`
- `supabase/tests/241_copy_quotation_test.sql`
- `supabase/tests/242_added_contact_reaches_the_customer_test.sql`
- `supabase/tests/243_pilgrimage_season_places_test.sql`
- `apps/web/e2e/quotation-lines.spec.ts`
- `apps/web/e2e/packages.spec.ts`
- `apps/web/e2e/trip-link.spec.ts`
- `apps/web/e2e/copy-quotation.spec.ts`
- `apps/web/e2e/seasons.spec.ts`
- `apps/web/src/app/[locale]/app/bookings/[id]/itinerary/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/seasons/page.tsx`
- `apps/web/src/app/[locale]/trip/[code]/page.tsx`
- `apps/web/src/components/crm/booking-services.ts`
- `apps/web/src/components/crm/trip-link-section.tsx`
- `apps/web/src/components/crm/trip-link.tsx`
- `apps/web/src/lib/trip.ts`
- `apps/web/src/lib/trip-code.ts`
- `apps/web/src/lib/trip-code.test.ts`
- `scripts/verify_database.sql`
- `supabase/tests/06_rls_initplan_wrapping_test.sql`
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/105_booking_item_service_door_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`
- `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `_ORVION_CANONICAL/31_schema_draft.md`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/whatsapp.ts`
- `apps/web/src/lib/whatsapp.test.ts`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/settings.ts`
- `apps/web/src/components/crm/agenda-list.tsx`
- `apps/web/src/components/crm/letterhead.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/page.tsx`
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`
- `apps/web/src/app/[locale]/app/segments/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/lost-answer.spec.ts`
- `apps/web/e2e/fixtures.ts`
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
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `quotations`, `quotation_items`, `bookings`, `booking_items`, `customers` and `customer_contact_methods` rows
- `reports/master/MASTER_API_CONTRACT.md`
- `_ORVION_CANONICAL/27_event_catalog.md`, `_ORVION_CANONICAL/28_permissions_matrix.md` and `_ORVION_CANONICAL/31_schema_draft.md`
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

Pass 1 Design: 73 literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261227140000_quotation_lines_into_booking.sql`: the quotation line migration: an accepted quotation fills its booking (`0a9690c5e00c97ca009a120588f6c04027f4ec1e`).
- `supabase/migrations/20261227150000_a_booked_services_cost_and_supplier_leave_a_record.sql`: the cost and supplier migration: a change leaves an entry without an amount (`eab4b9e4f2fa24a220d109eab9a5a8b326a95e96`).
- `supabase/migrations/20261227160000_trip_packages.sql`: the package migration: saved price lists and their two functions (`84cf72acd50afe0ca7bec4687339935d91c0dd98`).
- `supabase/migrations/20261227170000_customer_trip_link.sql`: the trip link migration: a private link, its right and the one public reader (`29f06ee52e992c3ef4bc91b4f15080f7137e3c86`).
- `supabase/migrations/20261227180000_copy_quotation.sql`: the copy migration: chosen lines become a new draft (`215003b22627f3e28ecd3d18d6aac641ba14b63d`).
- `supabase/migrations/20261227190000_added_contact_reaches_the_customer.sql`: the contact migration: an added phone or e-mail fills an empty field (`470867718fc79a5739c20f2182badf19a742239c`).
- `supabase/migrations/20261227200000_pilgrimage_season_places.sql`: the season migration: places a company has and what its bookings use (`d7e0757e92c592c763e77166c588bbe18a21ec03`).
- `supabase/tests/237_quotation_lines_into_booking_test.sql`: test 237: quotation lines into the booking (`7215ea3d939d81d7fd0b6ff74fb91db190529a5a`).
- `supabase/tests/238_booking_item_cost_and_supplier_events_test.sql`: test 238: the cost and supplier entries (`05758e53d253cbbd32fe4690cbc73f09abfde8f3`).
- `supabase/tests/239_trip_packages_test.sql`: test 239: trip packages (`b26aecbd5ec799a95bc19f56d698d3c77c1e57e3`).
- `supabase/tests/240_customer_trip_link_test.sql`: test 240: the trip link and what a visitor may run (`6b81b6705a68983738fbc71c9fd3dee13a66d45c`).
- `supabase/tests/241_copy_quotation_test.sql`: test 241: copying a quotation (`8f26790d33fe8baa53cd585659f928aa110291e7`).
- `supabase/tests/242_added_contact_reaches_the_customer_test.sql`: test 242: the added contact (`46f308d28e6f87f474f404e3bddd51edf60df449`).
- `supabase/tests/243_pilgrimage_season_places_test.sql`: test 243: season places and the board (`dee10b6d006e3a189ce6035b874eae22652a03b9`).
- `apps/web/e2e/quotation-lines.spec.ts`: browser tests of the quotation lines, cost and supplier (`dbbfedf963c136758d81945eae1c8b41d9b1862f`).
- `apps/web/e2e/packages.spec.ts`: browser tests of the packages (`4f95ea1749a9e448e05e106fecbe57418f730ef9`).
- `apps/web/e2e/trip-link.spec.ts`: browser tests of the trip link (`64081754b0d773d019d60af9139c067473d61c61`).
- `apps/web/e2e/copy-quotation.spec.ts`: browser tests of the copy (`7d1979b8d5b389dcef5da0e31f19de5a3ca85846`).
- `apps/web/e2e/seasons.spec.ts`: browser tests of the season places (`5815f01420898bb2a4f4823ec9e6567ee1da6646`).
- `apps/web/src/app/[locale]/app/bookings/[id]/itinerary/page.tsx`: the itinerary and voucher page (`84be334539aad1f3554f0d1417eab6cb33d7f7ad`).
- `apps/web/src/app/[locale]/app/bookings/seasons/page.tsx`: the season places page (`402af3e7486fe72c2ce13671ce680f6f2d8f7bbf`).
- `apps/web/src/app/[locale]/trip/[code]/page.tsx`: the customer's trip page (`74c1d53b83715bc6004bccb3f335a739e6b377c8`).
- `apps/web/src/components/crm/booking-services.ts`: the order of the services (`9488f9c42f029a73dcff78b315e51fe2d2b6008e`).
- `apps/web/src/components/crm/trip-link-section.tsx`: the trip link part of the booking page (`ede52bcc19e936e65b76f3f577fa422827d78973`).
- `apps/web/src/components/crm/trip-link.tsx`: the trip link form (`eef8b9618ecc3a9bb9c00cb1fc3ed0687b4bbaf5`).
- `apps/web/src/lib/trip.ts`: the reader behind the trip page (`114d8dd9a598f75816d9cd170fbc7201e8d86d9d`).
- `apps/web/src/lib/trip-code.ts`: the form of a trip code (`df01a1ced99570e0c75572d2de4c8645df1de7a7`).
- `apps/web/src/lib/trip-code.test.ts`: unit tests of the trip code (`6e0135695d3aa319594cc517e11ad1a34f96f3ab`).
- `scripts/verify_database.sql`: the database smoke test: 99 tables and 702 catalog values (`e09117f67a27f5c0c36f718b77db11001a735b0c`).
- `supabase/tests/06_rls_initplan_wrapping_test.sql`: test 06: the fence of each row rule (`5fbf892d4dc804278c85b0e55420e8d07dddedd4`).
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`: test 104: the traveller list functions (`91e6150fe93dee7664e582790282bee10ac8359b`).
- `supabase/tests/10_grant_model_test.sql`: test 10: the tables a member may insert into (`b677b94dc829b2c77b70957e957ea0a32714420a`).
- `supabase/tests/53_api_surface_test.sql`: test 53: the public functions (`eca69552bfbc49c215fb66eeda5af1e00f585918`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102: the number of tables under row rules (`c8bc71194ffc47e0c9e0c357b3690e12068f3e3b`).
- `supabase/tests/105_booking_item_service_door_test.sql`: test 105: the one business key of a booked service (`9fa1094538bc972908d8e023c29ee1cef06ccf93`).
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: test 187: the named members of each ceiling (`3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: the new functions without an active company (`6320cbdfe21dd8e1b72c68955ff46386e941f2ef`).
- `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql`: test 196: each refusal of the new functions (`37141f110089d4b3b0b3783aeebc23b144384417`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the three new events and three that are now emitted (`c8b7b711d1373d0320d3dd46d9d84044b7a37ee2`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: the right to share a trip link (`f51d6836d37b1114ca1b03e9361faa9f78075788`).
- `_ORVION_CANONICAL/31_schema_draft.md`: canon 31: the four new tables and the quotation line link (`791f98ae890dde2bfa89c6ebbba188073b33f919`).
- `apps/web/scripts/local-fixture.mjs`: the local test company (`fe75403f8a9d4e0a2470684de74dbe25715f54e3`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`04c38c098b747bc04a2562aa5b71a424f19c4a3d`).
- `apps/web/src/lib/crm.ts`: the record reads (`e3df8022559a44ce32f3589df060ee5fa230f5ac`).
- `apps/web/src/lib/crm-forms.ts`: the form parsers (`2a89def9b24a7886dd79a31748dcefaa477d088f`).
- `apps/web/src/lib/crm-forms.test.ts`: unit tests of the form parsers (`4f9b026f96020cf2c5875585d32715f249aabc1d`).
- `apps/web/src/lib/whatsapp.ts`: the phone a WhatsApp text goes to (`5285bc813d435d68a1938ee088fad19aa09c7165`).
- `apps/web/src/lib/whatsapp.test.ts`: unit tests of the WhatsApp phone (`2abde7f03b8cfa9577f17f8a7d858eb38864b2d8`).
- `apps/web/src/app/actions/crm.ts`: the record actions (`e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402`).
- `apps/web/src/app/actions/settings.ts`: the settings actions (`38a0389d36af96db13fd4ca08ffad1642200db64`).
- `apps/web/src/components/crm/agenda-list.tsx`: the agenda list (`b3070f320b631a0888fd60abaca6fbf4bb94b2df`).
- `apps/web/src/components/crm/letterhead.tsx`: the letterhead (`738a75595f5179f3ae15e78779f1389639071d82`).
- `apps/web/src/components/crm/settings-forms.tsx`: the settings forms (`66c78bae904d6acecb7eb013429b3a7e7e7ecc47`).
- `apps/web/src/components/crm/write-forms.tsx`: the record forms (`5ab45623c7debb5733b4e133a3692e01f33821fa`).
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`: the booking page (`54f3cab0182c811e08315a363e1ba27d153d61c3`).
- `apps/web/src/app/[locale]/app/bookings/page.tsx`: the bookings page (`d638f397640a2428faa7bdffff0908ed6c1aa8f8`).
- `apps/web/src/app/[locale]/app/customers/[id]/page.tsx`: the customer page (`d19e11d0c336566b14aa940ad70363357c7a25cf`).
- `apps/web/src/app/[locale]/app/leads/[id]/page.tsx`: the lead page (`0eee55bf5abbe8cb1537e1826d8edd6645302a10`).
- `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx`: the quotation page (`36ad4470e1144e440245b0eeeb96347595db11d3`).
- `apps/web/src/app/[locale]/app/quotations/new/page.tsx`: the new quotation page (`f242f33484dd273c881db5ad553475562b9e02c8`).
- `apps/web/src/app/[locale]/app/segments/[id]/page.tsx`: the segment page (`7967b9639f227e3ed9d8c2906295e021a193fd5e`).
- `apps/web/src/app/[locale]/app/settings/page.tsx`: the settings page (`34013cc6d0103d55f60dd9315df8cf458695bbe5`).
- `apps/web/messages/en.json`: the English texts (`64a97df954bcf3fd853e8e1554834f8ef420eb42`).
- `apps/web/messages/ar.json`: the Arabic texts (`1889152e8567c1170a3d5d5d686ea74b23a5b48f`).
- `apps/web/e2e/bookings.spec.ts`: the booking browser tests (`c8b6efa9ef98a8bc14e5106669000bf0917f2cce`).
- `apps/web/e2e/lost-answer.spec.ts`: the lost answer browser tests (`5898b2855f5b36b040f2a6f9e45eb83e8fc484d6`).
- `apps/web/e2e/fixtures.ts`: the shared test data of the browser tests (`a13d39ca57acab1e583811ab9e92e22878a4d9f6`).
- `apps/web/e2e/staff.ts`: the staff helper of the browser tests (`67756999c8032e431545203f7332faa03fd9be96`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`58a4680f2c6a7cfbade66a960821029c3c39e85a`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register (`5053d0228e2721320d82531a8f41894f1063afb2`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition (`53967ef6a066e238eda093bf6eadab661ffa2452`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the execution plan (`9e3e440ab90d96e7ecb001dc25626d77fd088331`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 323 migrations and the measured suite (`d3c37cb0cb0f7198494133f5b9768b9ea14192d8`).

The price rules keep their one home, `app.add_quotation_item`; a package, a copy and a typed line all go through it.

The manifest carries the pre-deploy Live state until the Primary readback.

Pass 2 Adversarial Review: The rejected alternatives:

- one booked service for each unit of a line: the quotation states one total for the line, and several travellers attach to one service;
- a price stored on the package: it would disagree with the sum of its lines sooner or later;
- a sign-in for customers: an account for each traveller costs more support than the calls it saves;
- the code of a trip link kept readable, so that staff can copy it again: a backup or a member's read would open every trip;
- a limit on wrong codes: 128 random bits cannot be guessed, and each try is one index lookup;
- the season number as a hard limit on sales: no published rule gives one number for each company, so a wrong number would stop correct sales;
- the amounts in the cost entry: everybody who can read the booked service can read its history.

Independent check: Codex, an agent that did not write this change, accepted its content at commit `bc6b76b` with one low finding (Workbench `data/records/batch6/fe4/v1-3-packages/independent/FINDINGS-codex-s3-run6.md`) and its placement on the words-first version at commit `ff3ff9a` (`data/records/batch6/fe4/words-first/independent/FINDINGS-codex-words-run3.md`). It read the source, ran a local check of the number reading and no database test. After that only checks changed: the released corrections of tests 110, 233 and 234, and the smoke test, which expects 99 tables and 702 catalog values. The low finding S3-30: a link that a database owner inserts straight into the table while the booking passes to another customer stays open. Owner: Claude; trigger: the first maintenance insert into `trip_links`; containment: no signed-in person and no shipped function writes the table that way. The low finding S2 of SPEC-381 is repaired here: test 06 takes quoted text out before it reads a rule.

Pass 3 Evidence Refresh: 2027-01-02.

Mutation and overlap evidence, on a local stack: 133 deliberate faults, one at a time, in the new and replaced functions, the row rules, the grants and the triggers: every one fails a test (Workbench `data/records/batch6/fe4/spec382/checks/faults.txt`). Eighteen checks of two sessions that truly overlap pass (`checks/overlap.txt`).

On separate, empty local stacks, on the exact payload tree `0b9ca32e385d94d56607a88826401c166202e692` or on a tree that differs from it only by the generated contract, the master reports and the manifest:

- the full pgTAP suite passes: 243 files / 6,158 assertions;
- the HTTP checks pass: 525 checks in six scripts, 0 failed, and the invitation script;
- type check, lint, Vitest (469 passed) and Knip exit 0, and the browser suite passes 394 at phone and desktop size with zero axe violations;
- the browser checks of account security, recovery and suspension pass: 26, 30 and 30.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2027-01-02T05:37Z (`primary-preflight-read.log`):

- 316 migrations, latest `20261227131000`, fingerprint `2ac90bf5860d1e8054db89f05e076917`, and no version from 20261227140000 on;
- 95 public tables, 82 catalog types, 699 values, 78 permissions and 323 `role_permissions` rows;
- none of the four new tables, no `booking_items.quotation_item_id` and none of the twenty-three new `app` functions;
- `quotations`, `quotation_items`, `bookings`, `booking_items`, `customers` and `customer_contact_methods` hold 0 rows;
- the role `anon` can run no function in `app`.

Recheck live at the deployment boundary.

Selected Version: SPEC-382; selected: the next unreserved number after the contract of V1 step 2, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `booking_items.quotation_item_id` and `add_quotation_lines_to_booking` (new) | Booking page | WRITE | Test 237: once for each line, a second press adds none, another company, a denied person, a closed booking; `quotation-lines.spec.ts` |
| `quotation_items` and `booking_items` creation time | Every list ordered by it | WRITE | Test 237: lines added together keep their order; a new row still has a creation time by default |
| `booking_items` cost and supplier | History | WRITE | Test 238: who and when, the supplier before and after, no amount in any entry |
| `trip_packages`, `trip_package_lines` (new) | Settings; quotation page | WRITE | Test 239; `packages.spec.ts` |
| `copy_quotation` (new) | New quotation page | WRITE | Test 241; `copy-quotation.spec.ts`; `lost-answer.spec.ts` |
| `trip_links`, `SHARE_TRIP_LINK`, `trip_by_link` (new) | Booking page; the customer's page without a sign-in | WRITE | Test 240 pins the exact fields and the one function a visitor may run, and searches the whole answer for planted values; `trip-link.spec.ts` |
| `customer_contact_methods` (new trigger) | Search, duplicate check, segments, exports, WhatsApp | WRITE | Test 242: fills only an empty field, never takes another customer's number, and never refuses the contact |
| `pilgrimage_season_places` and its board (new) | Bookings; settings | WRITE | Test 243; `seasons.spec.ts` |
| Itinerary and voucher (new page) | Staff; paper for the customer | WRITE | `bookings.spec.ts`: no price, cost or cancelled service on the paper |
| Generated database types and API contract | Web application; API readers | WRITE | Regenerated by the native method; the diff check exits 0. |
| `scripts/verify_database.sql` (95 to 99 tables, 699 to 702 catalog values) | The database smoke test, locally and in Migration CI | WRITE | The migrations add the four tables and the three values; with the old numbers the smoke test stops. Only the numbers and their history lines change |
| Price caps, the minimum markup and the draft-only rule | Quotations | UNAFFECTED | A package, a copy and a typed line use the same function; tests 239 and 241 reach its refusals |
| Tenant isolation and every other refusal | All tables | UNAFFECTED | The full suite passes 243 files and 6,158 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 75 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 74 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 76 | Step 77 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 74 | Step 75 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 75 | Step 76 | Step 77 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.create_booking_item`, `app.create_quotation`, `app.add_quotation_item`, `app.authorize`, `app.record_event`, the company's feature switches, the price cap guard, row-level security and the function grants.

Added Property: an accepted quotation line becomes at most one service of a booking and keeps that link; a cost or supplier change leaves an entry; a trip is readable without a sign-in only by the holder of a working code, and only in a fixed list of fields; one number of places is in use for each service, category and season.

Causal Negative: each of the 133 deliberate faults above fails a test, and the same tests pass on the unchanged migrations.

Positive Test Design: a quotation of several lines fills a booking in its own order; a package of several lines enters a draft at the price for each traveller times the travellers; a customer's code returns the flights and hotels of the trip; a pilgrim named on an open service uses one place.

Negative Test Design:

- another company sees and changes no package, link, place or quotation line, and a person without the right is refused by each function;
- a second press, and two people at once, add no line twice;
- a cancelled, void, refunded or archived booking gets no link, and its earlier link opens nothing;
- a stopped link, an ended link, a wrong code and a suspended company answer alike;
- a visitor can run no other function and read no table;
- a package saved over a newer one is refused, and a line above the ministry price cap refuses the whole package or copy;
- a company whose subscription has ended can still stop a link, and can make none.

Non-Empty Population Obligation: Before testing the refusals, tests 237 to 243 create two companies with members, quotations, bookings, services, packages, links and places that the refusals touch; test 240 plants a marked value in every field that must not leave the company.

Mutation Obligation: 133 deliberate faults, one at a time, in the new and replaced functions, the row rules, the grants and the triggers: every one fails a test (Workbench `data/records/batch6/fe4/spec382/checks/faults.txt`). Eighteen checks of two sessions that truly overlap pass (`checks/overlap.txt`).

Post-Implementation Proof Obligation: All of the following must hold:

- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the seven ledger rows, the four tables with their row rules and grants, the column with its keys, the twenty-three new `app` and nine new `public` functions with their grants, the nineteen triggers, the three catalog values, the permission key and its six role grants;
- on Primary the role `anon` can run `app.trip_by_link` and `public.trip_by_link` and no other function of the two schemas that it could not run before;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261227140000_quotation_lines_into_booking.sql` contains `-- V1 step 3, part 1: the services of an accepted quotation come into its booking.`; if so record Already Applied when its Git blob is 0a9690c5e00c97ca009a120588f6c04027f4ec1e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the quotation line migration: an accepted quotation fills its booking), and change nothing else:

   ```text
   -- V1 step 3, part 1: the services of an accepted quotation come into its booking.
   --
   -- Before this, a booking opened from an accepted quotation kept a link to the quotation and received none
   -- of its lines, so staff typed every service again (measured: quotation 2 lines, booking 0).
   --
   -- 1. `booking_items.quotation_item_id` names the quotation line an item came from. Null for an item typed by
   --    hand. The description and the quantity stay on the quotation line and are read through the link.
   -- 2. `app.add_quotation_lines_to_booking(booking)` makes one draft item per line that is not in the booking
   --    yet, at the line's own total and currency, cost 0. It returns how many it added: a second press adds 0.
   --    Every item goes through `app.create_booking_item`, so each existing rule still decides, and one refused
   --    line refuses the whole press.
   --    A booking that already holds services typed by hand is not filled blindly: they may be the same hotel. The caller
   --    then names the lines to bring, and the press without names is refused.
   --    The booking shows them in the quotation's own order: see the two defaults below.
   -- 3. A guard holds the table door to the same rule: a link names a line of the booking's own accepted quotation, on an
   --    open item with that line's service, currency and total, and once set it does not change. It reads as the person
   --    who writes, so a quotation that person may not open answers like a line that does not exist.
   --
   -- One line is one item, whatever its quantity: the quotation states one total for the line, and several
   -- travellers attach to one item.
   --
   -- Forward only: a new nullable column, a new unique key on (tenant_id, id), a new function and a new guard.
   -- No existing row changes.

   alter table public.quotation_items
     add constraint quotation_items_tenant_id_id_key unique (tenant_id, id);

   alter table public.booking_items
     add column quotation_item_id uuid,
     add constraint booking_items_quotation_item_id_fkey
       foreign key (tenant_id, quotation_item_id)
       references public.quotation_items (tenant_id, id) on delete restrict,
     add constraint booking_items_one_item_per_quotation_line
       unique (tenant_id, quotation_item_id, booking_id);

   -- Screens and functions list these lines by created_at. now() is one moment for a whole transaction, so lines
   -- added together tied and came out in the order of their random ids; the clock moves on between two lines.
   alter table public.quotation_items alter column created_at set default clock_timestamp();
   alter table public.booking_items alter column created_at set default clock_timestamp();

   comment on column public.booking_items.quotation_item_id is
     'The quotation line this item came from; null when staff typed it. Set once, by add_quotation_lines_to_booking.';

   -- Staff read booking_items column by column (the cost is hidden), so a new column is readable only once granted.
   grant select (quotation_item_id) on public.booking_items to authenticated;

   create function app.guard_booking_item_quotation_line()
   returns trigger
   language plpgsql
   set search_path to ''
   as $$
   begin
       if tg_op = 'UPDATE' then
           if old.quotation_item_id is not null
              and (new.quotation_item_id is distinct from old.quotation_item_id
                   or new.booking_id is distinct from old.booking_id) then
               raise exception using errcode = '23514',
                   message = 'a booking item keeps the quotation line it came from';
           end if;
           if new.quotation_item_id is not distinct from old.quotation_item_id then
               return new;
           end if;
       end if;

       if new.quotation_item_id is null then
           return new;
       end if;
       -- A service that was cancelled before it took the line would keep the line from ever being booked.
       if new.is_archived or new.base_status_code in ('cancelled', 'no_show') then
           raise exception using errcode = '23514',
               message = 'only an open booking item takes a quotation line';
       end if;
       if not exists (
           select 1
           from public.bookings b
           join public.quotation_items qi
             on qi.tenant_id = b.tenant_id and qi.quotation_id = b.quotation_id
           where b.tenant_id = new.tenant_id
             and b.id = new.booking_id
             and qi.id = new.quotation_item_id
           for share of b
       ) then
           raise exception using errcode = '23514',
               message = 'the quotation line does not belong to the quotation of this booking';
       end if;
       -- A link says "this line is booked", and the line is then never offered again. So it is only taken as the customer
       -- accepted it; the price may be changed afterwards by whoever may price.
       if not exists (
           select 1
           from public.bookings b
           join public.quotations q
             on q.tenant_id = b.tenant_id and q.id = b.quotation_id and q.customer_id = b.customer_id
            and q.quotation_status_code = 'accepted'
           join public.quotation_items qi
             on qi.tenant_id = q.tenant_id and qi.quotation_id = q.id
           where b.tenant_id = new.tenant_id
             and b.id = new.booking_id
             and qi.id = new.quotation_item_id
             and qi.service_type_code = new.service_type_code
             and qi.currency_code = new.currency_code
             and qi.total_amount = new.selling_amount
       ) then
           raise exception using errcode = '23514',
               message = 'a quotation line is booked as its customer accepted it: same customer, service, currency and price';
       end if;
       return new;
   end;
   $$;

   revoke all on function app.guard_booking_item_quotation_line() from public, anon, authenticated;

   create trigger booking_items_guard_quotation_line
     before insert or update of quotation_item_id, booking_id on public.booking_items
     for each row execute function app.guard_booking_item_quotation_line();

   -- The other side of the same rule: once services came from a quotation, the booking may not be moved to
   -- another one, or it would hold the services of two. The row lock of this UPDATE and the share lock above
   -- make the two sides wait for each other.
   create function app.guard_booking_quotation_link()
   returns trigger
   language plpgsql
   security definer
   set search_path to ''
   as $$
   begin
       if new.quotation_id is distinct from old.quotation_id and exists (
           select 1 from public.booking_items bi
           where bi.tenant_id = old.tenant_id
             and bi.booking_id = old.id
             and bi.quotation_item_id is not null
       ) then
           raise exception using errcode = '23514',
               message = 'a booking keeps the quotation its services came from';
       end if;
       return new;
   end;
   $$;

   revoke all on function app.guard_booking_quotation_link() from public, anon, authenticated;

   create trigger bookings_guard_quotation_link
     before update of quotation_id on public.bookings
     for each row execute function app.guard_booking_quotation_link();

   -- p_lines: the lines to bring; null brings every line that is not in the booking yet.
   create function app.add_quotation_lines_to_booking(p_booking_id uuid, p_lines uuid[])
   returns integer
   language plpgsql
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_bk record;
       v_quote record;
       v_line record;
       v_item uuid;
       v_added integer := 0;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_BOOKING_ITEM');

       -- The lock makes a second press wait, and then see the items of the first.
       select id, customer_id, quotation_id, booking_status_code, is_archived
         into v_bk
       from public.bookings
       where id = p_booking_id and tenant_id = v_tenant
       for update;
       if not found then
           raise exception 'booking is not in your tenant';
       end if;
       if v_bk.is_archived or v_bk.booking_status_code in ('completed', 'cancelled') then
           raise exception 'cannot add items to a % booking',
               case when v_bk.is_archived then 'archived' else v_bk.booking_status_code end;
       end if;
       if v_bk.quotation_id is null then
           raise exception 'this booking has no quotation';
       end if;

       select quotation_status_code, customer_id into v_quote
       from public.quotations
       where id = v_bk.quotation_id and tenant_id = v_tenant;
       if not found then
           raise exception 'quotation is not in your tenant';
       end if;
       if v_quote.quotation_status_code <> 'accepted' then
           raise exception 'only an accepted quotation can fill a booking (it is %)', v_quote.quotation_status_code;
       end if;
       if v_quote.customer_id <> v_bk.customer_id then
           raise exception 'the quotation belongs to another customer';
       end if;
       if exists (
           select 1 from unnest(p_lines) l(id)
           where not exists (
               select 1 from public.quotation_items qi
               where qi.id = l.id and qi.tenant_id = v_tenant and qi.quotation_id = v_bk.quotation_id
           )
       ) then
           raise exception 'the quotation line does not belong to the quotation of this booking' using errcode = '23514';
       end if;
       if p_lines is null
          and exists (
              select 1 from public.booking_items bi
              where bi.tenant_id = v_tenant and bi.booking_id = v_bk.id and bi.quotation_item_id is null
                and not bi.is_archived and bi.base_status_code <> 'cancelled'
          )
          and exists (
              select 1 from public.quotation_items qi
              where qi.tenant_id = v_tenant and qi.quotation_id = v_bk.quotation_id
                and not exists (
                    select 1 from public.booking_items bi
                    where bi.tenant_id = v_tenant and bi.quotation_item_id = qi.id and bi.booking_id = v_bk.id
                )
          ) then
           raise exception 'the booking already has services typed by hand: choose the lines to add';
       end if;

       for v_line in
           select qi.id, qi.service_type_code, qi.currency_code, qi.total_amount
           from public.quotation_items qi
           where qi.tenant_id = v_tenant
             and qi.quotation_id = v_bk.quotation_id
             and (p_lines is null or qi.id = any (p_lines))
             and not exists (
                 select 1 from public.booking_items bi
                 where bi.tenant_id = v_tenant
                   and bi.quotation_item_id = qi.id
                   and bi.booking_id = v_bk.id
             )
           order by qi.created_at, qi.id
       loop
           v_item := app.create_booking_item(
               p_booking_id => v_bk.id,
               p_service_type_code => v_line.service_type_code,
               p_currency_code => v_line.currency_code,
               p_cost_amount => 0,
               p_selling_amount => v_line.total_amount
           );
           update public.booking_items
              set quotation_item_id = v_line.id
            where id = v_item and tenant_id = v_tenant;
           if not found then
               raise exception 'the new booking item could not be linked to its quotation line';
           end if;
           v_added := v_added + 1;
       end loop;

       return v_added;
   end;
   $$;

   create function public.add_quotation_lines_to_booking(p_booking_id uuid, p_lines uuid[] default null)
   returns integer
   language sql
   set search_path to ''
   as $$ select app.add_quotation_lines_to_booking(p_booking_id => p_booking_id, p_lines => p_lines); $$;

   revoke all on function app.add_quotation_lines_to_booking(uuid, uuid[]) from public, anon, authenticated;
   revoke all on function public.add_quotation_lines_to_booking(uuid, uuid[]) from public, anon, authenticated;
   grant execute on function app.add_quotation_lines_to_booking(uuid, uuid[]) to authenticated;
   grant execute on function public.add_quotation_lines_to_booking(uuid, uuid[]) to authenticated;
   ```

   The resulting file's Git blob is 0a9690c5e00c97ca009a120588f6c04027f4ec1e.

2. Check whether `supabase/migrations/20261227150000_a_booked_services_cost_and_supplier_leave_a_record.sql` contains `-- A booked service's cost and supplier leave a line in its history.`; if so record Already Applied when its Git blob is eab4b9e4f2fa24a220d109eab9a5a8b326a95e96, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the cost and supplier migration: a change leaves an entry without an amount), and change nothing else:

   ```text
   -- A booked service's cost and supplier leave a line in its history.
   --
   -- WHY. Canon 27 names three events for this: booking_item_cost_entered, booking_item_supplier_assigned and
   -- booking_item_locked_cost_edited. All three were registered and labelled, and nothing emitted them, because
   -- no screen could change either value (SPEC-153 left them reserved for the cost-entry workflow). That workflow
   -- now exists: a quotation's services enter a booking with cost 0 and no supplier (20261227140000) and are
   -- filled in afterwards. A direct change of the cost left no record of any kind.
   --
   -- WHAT IT RECORDS. Who changed it and when, on the item. For the supplier, the one before and the one after.
   -- A supplier taken away is recorded under the same code with an empty supplier_id: canon 27 has no other code.
   --
   -- WHAT IT DOES NOT RECORD: the amounts. Every member who may see the item may read its events, payload
   -- included, while the cost needs VIEW_FINANCIAL_DOCUMENTS (canon 14). An amount here would be a way round that.
   -- Canon 27 also asks for the previous cost, the new cost and a reason when a LOCKED cost is edited; that needs
   -- a store ordinary staff cannot read and comes with the locked-cost form.
   --
   -- WHY AFTER UPDATE ONLY. Creation has its own event.
   --
   -- AUTHORITY. booking_items_guard_financials decides who may change the cost, before this runs. The supplier had no such
   -- guard: whoever could add a service could also move it to another supplier, though canon 28 gives that choice to
   -- ASSIGN_SUPPLIER. The first screen that changes it arrives with this step, so the table now asks for that permission.
   create or replace function app.record_booking_item_cost_and_supplier_event()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $fn$
   begin
       -- The same test booking_items_guard_financials uses: a currency change re-prices a non-zero cost.
       if new.cost_amount is distinct from old.cost_amount
          or (new.currency_code is distinct from old.currency_code and coalesce(old.cost_amount, 0) <> 0) then
           if old.cost_locked_at is null then
               perform app.record_event(new.tenant_id, 'booking_item_cost_entered', 'booking_item', new.id);
           else
               perform app.record_event(new.tenant_id, 'booking_item_locked_cost_edited', 'booking_item', new.id,
                   p_severity_code => 'critical');
           end if;
       end if;

       if new.supplier_id is distinct from old.supplier_id then
           perform app.record_event(new.tenant_id, 'booking_item_supplier_assigned', 'booking_item', new.id,
               p_payload => jsonb_build_object('previous_supplier_id', old.supplier_id, 'supplier_id', new.supplier_id));
       end if;
       return null;
   end
   $fn$;

   comment on function app.record_booking_item_cost_and_supplier_event() is
   'Records canon 27''s booking_item_cost_entered, booking_item_locked_cost_edited and booking_item_supplier_assigned when a booked service''s cost or supplier changes. No amount is recorded: events are readable by every member who may see the item, the cost is not.';

   revoke all on function app.record_booking_item_cost_and_supplier_event() from public, anon, authenticated;

   create trigger booking_items_record_cost_and_supplier
       after update on public.booking_items
       for each row execute function app.record_booking_item_cost_and_supplier_event();

   create function app.guard_booking_item_supplier()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   begin
       -- A change made by the system itself has no signed-in person to ask, as in guard_booking_item_financials.
       if (select auth.uid()) is not null then
           perform app.authorize('ASSIGN_SUPPLIER');
       end if;
       return new;
   end;
   $$;

   revoke all on function app.guard_booking_item_supplier() from public, anon, authenticated;

   create trigger booking_items_guard_supplier
       before update of supplier_id on public.booking_items
       for each row when (new.supplier_id is distinct from old.supplier_id)
       execute function app.guard_booking_item_supplier();
   ```

   The resulting file's Git blob is eab4b9e4f2fa24a220d109eab9a5a8b326a95e96.

3. Check whether `supabase/migrations/20261227160000_trip_packages.sql` contains `-- Trip packages: a price list the agency saves once and puts into a quotation in one press.`; if so record Already Applied when its Git blob is 84cf72acd50afe0ca7bec4687339935d91c0dd98, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the package migration: saved price lists and their two functions), and change nothing else:

   ```text
   -- Trip packages: a price list the agency saves once and puts into a quotation in one press.
   --
   -- WHY. The same trip (nights, hotel, visa, transport) is typed line by line into every quotation, and each typing
   -- can go wrong. A saved package holds the lines and the price per person once.
   --
   -- WHAT IT IS. Two tables: the package and its lines. The package price is the sum of its lines and is never stored,
   -- so the two can never disagree. A package is retired, never deleted.
   --
   -- WHO. Every member of the agency may read packages and use them; saving one needs MANAGE_TENANT_SETTINGS, the
   -- same key as the other agency-wide lists. The two functions below are the only way in: `authenticated` holds
   -- SELECT on the tables and nothing else.
   --
   -- WHAT IT DOES NOT CHANGE. The prices are COPIED into the quotation. Editing a package later never touches a
   -- quotation that already used it. Every line still goes through app.add_quotation_item, so the price caps, the
   -- draft-only rule and the currency rule hold exactly as they do for a line typed by hand.

   create table public.trip_packages (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       name text not null check (length(btrim(name)) between 1 and 120),
       nights integer not null check (nights between 0 and 120),
       currency_code text not null references public.currencies (code) on delete restrict,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz not null default now(),
       constraint trip_packages_tenant_id_id_key unique (tenant_id, id),
       constraint trip_packages_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );

   create index trip_packages_created_by_idx on public.trip_packages (tenant_id, created_by);

   -- Two active packages with one name could not be told apart in the list, and a double press on Save would make them.
   create unique index trip_packages_active_name_key
       on public.trip_packages (tenant_id, lower(btrim(name))) where is_active;

   comment on table public.trip_packages is
       'A trip the agency sells again and again. Its price is the sum of trip_package_lines and is never stored. Written only by app.save_trip_package; retired with is_active, never deleted.';

   create table public.trip_package_lines (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       package_id uuid not null,
       sort_order integer not null check (sort_order between 1 and 30),
       service_type_code text not null,
       program_category_code text,
       description text check (description is null or length(btrim(description)) between 1 and 500),
       price_per_person numeric(19, 4) not null check (price_per_person >= 0),
       constraint trip_package_lines_no_nan_check check (price_per_person is distinct from 'NaN'::numeric),
       constraint trip_package_lines_package_order_key unique (tenant_id, package_id, sort_order),
       constraint trip_package_lines_package_fkey foreign key (tenant_id, package_id)
           references public.trip_packages (tenant_id, id) on delete restrict
   );

   comment on table public.trip_package_lines is
       'The services of a trip package, in order, each with its price for one traveller in the package currency. Replaced as a whole by app.save_trip_package.';

   create trigger trip_packages_derive_created_by before insert on public.trip_packages
       for each row execute function app.derive_created_by();
   create trigger trip_packages_set_updated_at before update on public.trip_packages
       for each row execute function moddatetime('updated_at');
   create trigger trip_packages_enforce_subscription_write_gate before insert or update or delete on public.trip_packages
       for each row execute function app.enforce_subscription_write_gate();
   create trigger trip_package_lines_enforce_catalog_codes before insert or update on public.trip_package_lines
       for each row execute function app.enforce_catalog_codes(
           'service_type_code', 'service_type', 'program_category_code', 'pilgrimage_category');
   create trigger trip_package_lines_enforce_subscription_write_gate
       before insert or update or delete on public.trip_package_lines
       for each row execute function app.enforce_subscription_write_gate();

   alter table public.trip_packages enable row level security;
   alter table public.trip_package_lines enable row level security;
   create policy scope_read on public.trip_packages for select to authenticated
       using (tenant_id = (select app.current_tenant_id()));
   create policy scope_read on public.trip_package_lines for select to authenticated
       using (tenant_id = (select app.current_tenant_id()));
   revoke all on table public.trip_packages from anon, authenticated;
   revoke all on table public.trip_package_lines from anon, authenticated;
   grant select on table public.trip_packages to authenticated;
   grant select on table public.trip_package_lines to authenticated;

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'trip_package_saved', 'Trip Package Saved', 949, true, true);

   -- Save a new package (p_package_id null) or replace an existing one, lines included, all or nothing.
   create function app.save_trip_package(
       p_package_id uuid,
       p_name text,
       p_nights integer,
       p_currency_code text,
       p_is_active boolean,
       p_lines jsonb,
       p_seen_updated_at timestamptz default null
   ) returns uuid
   language plpgsql
   security definer
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_package uuid := p_package_id;
       v_seen timestamptz;
       v_was_active boolean;
       v_count integer;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_TENANT_SETTINGS');

       if length(btrim(coalesce(p_name, ''))) not between 1 and 120 then
           raise exception 'a package needs a name of 1 to 120 characters' using errcode = '22023';
       end if;
       if p_nights is null or p_nights not between 0 and 120 then
           raise exception 'nights must be between 0 and 120' using errcode = '22023';
       end if;
       if p_is_active is null then
           raise exception 'a package is either active or retired' using errcode = '22023';
       end if;
       if not exists (select 1 from public.currencies c where c.code = p_currency_code and c.is_active) then
           raise exception 'unknown currency' using errcode = '22023';
       end if;
       if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
           raise exception 'the package lines must be a list' using errcode = '22023';
       end if;
       if jsonb_array_length(p_lines) not between 1 and 30 then
           raise exception 'a package has 1 to 30 lines' using errcode = '22023';
       end if;
       if exists (
           select 1 from jsonb_array_elements(p_lines) e
           where jsonb_typeof(e) <> 'object'
              or coalesce(e ->> 'service_type_code', '') = ''
              or coalesce(e ->> 'price_per_person', '') !~ '^[0-9]{1,15}([.][0-9]{1,4})?$'
              or length(coalesce(e ->> 'description', '')) > 500
       ) then
           raise exception 'each line needs a service, a price of zero or more and a description of at most 500 characters'
               using errcode = '22023';
       end if;

       if v_package is null then
           insert into public.trip_packages (tenant_id, name, nights, currency_code, is_active)
           values (v_tenant, btrim(p_name), p_nights, p_currency_code, p_is_active)
           returning id into v_package;
       else
           select t.updated_at, t.is_active into v_seen, v_was_active
           from public.trip_packages t
           where t.id = v_package and t.tenant_id = v_tenant
           for update;
           if not found then
               raise exception 'the package is not in your tenant' using errcode = '42501';
           end if;
           -- Someone else saved it after this form was opened: their work is not overwritten in silence.
           if p_seen_updated_at is distinct from v_seen then
               raise exception 'the package was changed since you opened it' using errcode = 'P0001';
           end if;
           update public.trip_packages t
           set name = btrim(p_name), nights = p_nights, currency_code = p_currency_code, is_active = p_is_active
           where t.id = v_package and t.tenant_id = v_tenant;
           delete from public.trip_package_lines l where l.package_id = v_package and l.tenant_id = v_tenant;
       end if;

       insert into public.trip_package_lines (
           tenant_id, package_id, sort_order, service_type_code, program_category_code, description, price_per_person)
       select v_tenant, v_package, e.ord::integer, e.line ->> 'service_type_code',
           nullif(e.line ->> 'program_category_code', ''), nullif(btrim(e.line ->> 'description'), ''),
           (e.line ->> 'price_per_person')::numeric(19, 4)
       from jsonb_array_elements(p_lines) with ordinality as e (line, ord);
       get diagnostics v_count = row_count;

       perform app.record_event(
           p_tenant_id => v_tenant,
           p_event_type_code => 'trip_package_saved',
           p_entity_type => 'trip_package',
           p_entity_id => v_package,
           p_actor_user_id => app.current_user_id(),
           p_previous_state => case when v_was_active is null then null when v_was_active then 'active' else 'retired' end,
           p_new_state => case when p_is_active then 'active' else 'retired' end,
           p_payload => jsonb_build_object('lines', v_count));

       return v_package;
   end;
   $$;

   -- Put a package into a draft quotation for a number of travellers. Returns the number of lines added.
   -- p_lines_seen and p_package_seen say what the screen showed: the lines on the quotation, and the package's updated_at.
   -- SECURITY INVOKER: the caller's own rights on the quotation decide, exactly as for one line typed by hand.
   create function app.add_package_to_quotation(
       p_quotation_id uuid,
       p_package_id uuid,
       p_travellers integer,
       p_lines_seen integer,
       p_package_seen timestamptz
   ) returns integer
   language plpgsql
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_status text;
       v_currency text;
       v_active boolean;
       v_updated_at timestamptz;
       v_package_currency text;
       v_lines jsonb;
       v_line jsonb;
       v_there integer;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('CREATE_QUOTATION');
       if p_travellers is null or p_travellers not between 1 and 999 then
           raise exception 'travellers must be between 1 and 999' using errcode = '22023';
       end if;

       select q.quotation_status_code, q.currency_code into v_status, v_currency
       from public.quotations q
       where q.id = p_quotation_id and q.tenant_id = v_tenant
       for update;
       if not found then
           raise exception 'quotation is not in your tenant' using errcode = '42501';
       end if;
       if v_status <> 'draft' then
           raise exception 'items can only be added to a draft quotation (status: %)', v_status;
       end if;

       -- The quotation is locked, so a second press waits here and then finds more lines than its screen showed.
       select count(*)::integer into v_there
       from public.quotation_items i
       where i.quotation_id = p_quotation_id and i.tenant_id = v_tenant;
       if p_lines_seen is distinct from v_there then
           raise exception 'the quotation was changed since you opened it' using errcode = 'P0001';
       end if;

       -- One statement reads the package and its lines, so a save in progress is seen whole or not at all.
       select p.is_active, p.updated_at, p.currency_code,
           (select jsonb_agg(to_jsonb(l) order by l.sort_order) from public.trip_package_lines l
            where l.package_id = p.id and l.tenant_id = p.tenant_id)
       into v_active, v_updated_at, v_package_currency, v_lines
       from public.trip_packages p
       where p.id = p_package_id and p.tenant_id = v_tenant;
       if not found then
           raise exception 'the package is not in your tenant' using errcode = '42501';
       end if;
       if not v_active then
           raise exception 'the package is retired' using errcode = 'P0001';
       end if;
       if p_package_seen is distinct from v_updated_at then
           raise exception 'the package was changed since you opened it' using errcode = 'P0001';
       end if;
       if v_package_currency <> v_currency then
           raise exception 'the package is priced in % and the quotation is in %', v_package_currency, v_currency
               using errcode = '22023';
       end if;

       for v_line in select value from jsonb_array_elements(v_lines) loop
           perform app.add_quotation_item(
               p_quotation_id => p_quotation_id,
               p_service_type_code => v_line ->> 'service_type_code',
               p_unit_price => (v_line ->> 'price_per_person')::numeric,
               p_quantity => p_travellers::numeric,
               p_description => v_line ->> 'description',
               p_program_category_code => v_line ->> 'program_category_code');
       end loop;

       return jsonb_array_length(v_lines);
   end;
   $$;

   create function public.save_trip_package(
       p_package_id uuid,
       p_name text,
       p_nights integer,
       p_currency_code text,
       p_is_active boolean,
       p_lines jsonb,
       p_seen_updated_at timestamptz default null
   ) returns uuid
   language sql
   set search_path to ''
   as $$
       select app.save_trip_package(p_package_id => p_package_id, p_name => p_name, p_nights => p_nights,
           p_currency_code => p_currency_code, p_is_active => p_is_active, p_lines => p_lines,
           p_seen_updated_at => p_seen_updated_at);
   $$;

   create function public.add_package_to_quotation(
       p_quotation_id uuid,
       p_package_id uuid,
       p_travellers integer,
       p_lines_seen integer,
       p_package_seen timestamptz
   ) returns integer
   language sql
   set search_path to ''
   as $$
       select app.add_package_to_quotation(p_quotation_id => p_quotation_id, p_package_id => p_package_id,
           p_travellers => p_travellers, p_lines_seen => p_lines_seen, p_package_seen => p_package_seen);
   $$;

   revoke execute on function app.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) from public, anon;
   revoke execute on function public.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) from public, anon;
   revoke execute on function app.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) from public, anon;
   revoke execute on function public.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) from public, anon;
   grant execute on function app.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) to authenticated;
   grant execute on function public.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) to authenticated;
   grant execute on function app.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) to authenticated;
   grant execute on function public.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) to authenticated;
   ```

   The resulting file's Git blob is 84cf72acd50afe0ca7bec4687339935d91c0dd98.

4. Check whether `supabase/migrations/20261227170000_customer_trip_link.sql` contains `-- A customer opens the trip by a private link, without signing in (V1 step 3).`; if so record Already Applied when its Git blob is 29f06ee52e992c3ef4bc91b4f15080f7137e3c86, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the trip link migration: a private link, its right and the one public reader), and change nothing else:

   ```text
   -- A customer opens the trip by a private link, without signing in (V1 step 3).
   --
   -- The first thing a signed-out visitor can read. Everything about it is therefore narrow: one function, which takes the
   -- code and returns a fixed list of fields; no table is opened to anon, and the function writes nothing.
   -- * The code is 128 random bits, shown once to the person who makes it. Only its SHA-256 is stored, so neither a backup
   --   nor a member who reads the table can open a trip with it.
   -- * A wrong, ended, stopped or switched-off link gives one and the same answer: null.
   -- * Never returned: names, passport data, prices, cost, supplier, balance, notes, booking or ticket references. Whoever
   --   holds the address has the access, so the page must not identify a person or let anyone act on the booking.
   -- * A link belongs to the customer it was made for: when the booking passes to another customer, its links stop for good.
   --   So do all of a company's links when it switches the feature off: switching it on again opens no old address.
   -- * No limit on wrong tries is added: 128 random bits cannot be guessed, and each try is one unique-index lookup.

   create table public.trip_links (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_id uuid not null,
       code_hash bytea not null check (octet_length(code_hash) = 32),
       ends_at timestamptz not null,
       created_by uuid,
       created_at timestamptz not null default now(),
       stopped_at timestamptz,
       constraint trip_links_code_hash_key unique (code_hash),
       constraint trip_links_booking_fkey foreign key (tenant_id, booking_id)
           references public.bookings (tenant_id, id) on delete restrict,
       constraint trip_links_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );

   comment on table public.trip_links is
       'Private links a customer opens a trip with. Holds only the hash of each code. Written only by app.create_trip_link and app.stop_trip_links, and stopped with its customer or the feature; read by a signed-out visitor only through public.trip_by_link.';

   create index trip_links_booking_idx on public.trip_links (tenant_id, booking_id);
   create index trip_links_created_by_idx on public.trip_links (tenant_id, created_by);

   create trigger trip_links_derive_created_by before insert on public.trip_links
       for each row execute function app.derive_created_by();
   -- Not on update: the one update is stopping, and a link in the wrong hands must be stoppable whatever the company
   -- has paid, as a member's access is (test 35).
   create trigger trip_links_enforce_subscription_write_gate before insert or delete on public.trip_links
       for each row execute function app.enforce_subscription_write_gate();

   -- The locks below make two changes wait for each other, and the one that waited then reads what the other saved. That holds
   -- for the ordinary "read committed" transactions of the app; under a stricter level the later one goes on reading the older
   -- picture, and a link could outlive the switch or its customer. So these three writes are refused there.
   create function app.refuse_older_picture()
   returns void
   language plpgsql
   stable
   set search_path = ''
   as $$
   begin
       if current_setting('transaction_isolation') not in ('read committed', 'read uncommitted') then
           raise exception 'trip links change only in a read committed transaction' using errcode = '0A000';
       end if;
   end;
   $$;
   revoke all on function app.refuse_older_picture() from public, anon, authenticated;

   -- The table's own door: no link is made for a booking that is over, or while the company's switch is off, whatever
   -- function writes it. The share lock on the company and the lock of app.stop_trip_links_of_switched_feature make the two
   -- wait for each other: a link is either saved before the switch goes off, and stopped by it, or it meets the new switch.
   create function app.guard_trip_link_booking_state()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_status text;
       v_archived boolean;
   begin
       perform app.refuse_older_picture();
       select b.booking_status_code, b.is_archived into v_status, v_archived
       from public.bookings b
       where b.id = new.booking_id and b.tenant_id = new.tenant_id;
       if v_archived or v_status in ('cancelled', 'void', 'refunded') then
           raise exception 'a % booking cannot be shared', case when v_archived then 'archived' else v_status end
               using errcode = '22023';
       end if;
       perform 1 from public.tenants t where t.id = new.tenant_id for share;
       if exists (
           select 1 from public.tenant_features f
           join public.permissions p on p.id = f.permission_id and p.key = 'SHARE_TRIP_LINK'
           where f.tenant_id = new.tenant_id and not f.is_enabled
       ) then
           raise exception 'the company has switched trip links off' using errcode = '42501';
       end if;
       return new;
   end;
   $$;
   revoke all on function app.guard_trip_link_booking_state() from public, anon, authenticated;
   create trigger trip_links_guard_booking_state before insert on public.trip_links
       for each row execute function app.guard_trip_link_booking_state();

   -- A member sees the links of the bookings the member can see; the hash is granted to nobody.
   alter table public.trip_links enable row level security;
   create policy scope_read on public.trip_links for select to authenticated
       using (tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.bookings b where b.id = booking_id and b.tenant_id = trip_links.tenant_id offset 0));
   revoke all on table public.trip_links from anon, authenticated;
   grant select (id, tenant_id, booking_id, ends_at, created_by, created_at, stopped_at)
       on public.trip_links to authenticated;

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'trip_link_created', 'Trip Link Created', 950, true, true),
          (null, 'event_type', 'trip_links_stopped', 'Trip Links Stopped', 951, true, true);

   -- Its own key, so a company can switch the feature off, or a person's right to it, like every other one. The roles that
   -- create bookings start with it.
   insert into public.permissions (key, name, description, capability_group, action_kind, is_system, is_active)
   values ('SHARE_TRIP_LINK', 'Share a trip link', 'Make and stop the private link a customer opens the trip with.',
           'Booking', 'manage', true, true);
   insert into public.role_permissions (role_id, permission_id)
   select rp.role_id, n.id
   from public.role_permissions rp
   join public.permissions p on p.id = rp.permission_id and p.key = 'CREATE_BOOKING'
   cross join public.permissions n
   where n.key = 'SHARE_TRIP_LINK';

   -- The two functions below run above the row rules, and a signed-in person may call them, so they ask the bookings' own rule
   -- themselves. This is that rule (policy scope_isolation on public.bookings), word for word; test 240 fails when it changes.
   create function app.booking_in_caller_scope(p_booking_id uuid)
   returns boolean
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       select exists (
           select 1 from public.bookings b
           where b.id = p_booking_id
             and b.tenant_id = (select app.current_tenant_id())
             and ((select app.has_tenant_wide_read())
                  or (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
                  or (select app.current_user_id()) = b.owner_user_id
                  or (b.branch_id in (select app.visible_branch_ids())
                      and ((select app.has_permission('VIEW_BRANCH_DATA'))
                           or ((select app.has_permission('VIEW_DEPARTMENT_RECORDS'))
                               and b.department_id in (select app.visible_department_ids()))))));
   $$;
   revoke all on function app.booking_in_caller_scope(uuid) from public, anon, authenticated;

   create function app.store_trip_link(p_booking_id uuid, p_ends_on date)
   returns text
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
       v_code text := encode(extensions.gen_random_bytes(16), 'hex');
       v_bk record;
       v_ends date;
       v_link uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('SHARE_TRIP_LINK');

       -- The lock keeps the booking's state as the table's guard reads it, and its customer, until the link is saved.
       select id, coalesce(travel_end_date, travel_start_date) as last_day into v_bk
       from public.bookings
       where id = p_booking_id and tenant_id = v_tenant
       for share;
       if not found or not app.booking_in_caller_scope(p_booking_id) then
           raise exception 'booking is not in your tenant';
       end if;
       -- Without a chosen day the link lives as long as the trip, or 30 days when the trip has no day ahead.
       v_ends := coalesce(p_ends_on, case when v_bk.last_day >= v_today then v_bk.last_day end, v_today + 30);
       if v_ends < v_today or v_ends > v_today + 366 then
           raise exception 'the link must end between today and one year from today' using errcode = '22023';
       end if;

       insert into public.trip_links (tenant_id, booking_id, code_hash, ends_at)
       values (v_tenant, v_bk.id, extensions.digest(v_code, 'sha256'), (v_ends + 1)::timestamp at time zone 'Africa/Cairo')
       returning id into v_link;

       perform app.record_event(
           p_tenant_id => v_tenant,
           p_event_type_code => 'trip_link_created',
           p_entity_type => 'booking',
           p_entity_id => v_bk.id,
           p_actor_user_id => app.current_user_id(),
           p_payload => jsonb_build_object('link_id', v_link, 'ends_on', v_ends));

       return v_code;
   end;
   $$;

   create function app.end_trip_links(p_booking_id uuid)
   returns integer
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_count integer;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('SHARE_TRIP_LINK');
       perform 1 from public.bookings where id = p_booking_id and tenant_id = v_tenant for share;
       if not found or not app.booking_in_caller_scope(p_booking_id) then
           raise exception 'booking is not in your tenant';
       end if;

       update public.trip_links
          set stopped_at = now()
        where tenant_id = v_tenant and booking_id = p_booking_id and stopped_at is null and ends_at > now();
       get diagnostics v_count = row_count;
       -- A second press finds nothing to stop, and leaves no second line in the history.
       if v_count > 0 then
           perform app.record_event(
               p_tenant_id => v_tenant,
               p_event_type_code => 'trip_links_stopped',
               p_entity_type => 'booking',
               p_entity_id => p_booking_id,
               p_actor_user_id => app.current_user_id(),
               p_payload => jsonb_build_object('links', v_count));
       end if;
       return v_count;
   end;
   $$;

   -- A booking that passes to another customer: the link is in the first one's hands. The row lock of this change and the
   -- share lock above make a link made at the same moment either stopped here or made for the new customer.
   create function app.stop_trip_links_of_reassigned_booking()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_count integer;
   begin
       perform app.refuse_older_picture();
       update public.trip_links
          set stopped_at = now()
        where tenant_id = new.tenant_id and booking_id = new.id and stopped_at is null and ends_at > now();
       get diagnostics v_count = row_count;
       if v_count > 0 then
           perform app.record_event(
               p_tenant_id => new.tenant_id,
               p_event_type_code => 'trip_links_stopped',
               p_entity_type => 'booking',
               p_entity_id => new.id,
               p_actor_user_id => app.current_user_id(),
               p_payload => jsonb_build_object('links', v_count, 'because', 'customer_changed'));
       end if;
       return null;
   end;
   $$;
   revoke all on function app.stop_trip_links_of_reassigned_booking() from public, anon, authenticated;
   create trigger bookings_stop_trip_links_of_first_customer after update of customer_id on public.bookings
       for each row when (new.customer_id is distinct from old.customer_id)
       execute function app.stop_trip_links_of_reassigned_booking();

   -- The company's switch. Off closes every address at once (app.trip_by_link reads the switch); stopping the links as well
   -- keeps them closed when it is switched on again. The lock waits for every link being made at this moment, and holds back
   -- the next ones until the switch is saved; the table's guard then refuses them.
   create function app.stop_trip_links_of_switched_feature()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_row public.tenant_features;
       -- No row means on.
       v_before boolean := true;
       v_after boolean := true;
       v_link record;
   begin
       if tg_op <> 'INSERT' then v_row := old; v_before := old.is_enabled; end if;
       if tg_op <> 'DELETE' then v_row := new; v_after := new.is_enabled; end if;
       if v_after or not v_before
          or not exists (select 1 from public.permissions p where p.id = v_row.permission_id and p.key = 'SHARE_TRIP_LINK') then
           return null;
       end if;
       perform app.refuse_older_picture();
       perform 1 from public.tenants t where t.id = v_row.tenant_id for no key update;
       for v_link in
           with stopped as (
               update public.trip_links
                  set stopped_at = now()
                where tenant_id = v_row.tenant_id and stopped_at is null and ends_at > now()
               returning booking_id
           )
           select booking_id, count(*)::integer as links from stopped group by booking_id order by booking_id
       loop
           perform app.record_event(
               p_tenant_id => v_row.tenant_id,
               p_event_type_code => 'trip_links_stopped',
               p_entity_type => 'booking',
               p_entity_id => v_link.booking_id,
               p_actor_user_id => app.current_user_id(),
               p_payload => jsonb_build_object('links', v_link.links, 'because', 'feature_switched'));
       end loop;
       return null;
   end;
   $$;
   revoke all on function app.stop_trip_links_of_switched_feature() from public, anon, authenticated;
   create trigger tenant_features_stop_trip_links after insert or update or delete on public.tenant_features
       for each row execute function app.stop_trip_links_of_switched_feature();

   -- The digits wa.me takes from a phone number as it is stored, or null when it is not one: the same reading as whatsappNumber
   -- in apps/web/src/lib/whatsapp.ts, with the same examples in test 240. An Egyptian mobile typed 01x gets its 20.
   create function app.whatsapp_number(p_phone text)
   returns text
   language sql
   immutable
   parallel safe
   set search_path = ''
   as $$
       select case when n.number ~ '^[1-9][0-9]{7,14}$' then n.number end
       from (select regexp_replace(p_phone, '[^0-9]', '', 'g') as typed) d
       cross join lateral (
           select case when d.typed like '00%' then substr(d.typed, 3)
                       when p_phone !~ '^[^0-9]*[+]' and d.typed ~ '^01[0-9]{9}$' then '20' || substr(d.typed, 2)
                       else d.typed end as number
       ) n;
   $$;
   revoke all on function app.whatsapp_number(text) from public, anon, authenticated;

   -- The one number a message about this booking may go to, as wa.me takes it: the customer's WhatsApp contact, or without one
   -- the main phone. Null when there is none, when another active customer of the company can be reached at the same number
   -- (also in a branch the caller cannot open, and never saying which customer), and when the caller may not read the booking
   -- or its customer. The caller names the customer the message was written for, so a booking that has passed to another one
   -- gives none either. The customers' own rule (policy tenant_isolation on public.customers) is repeated here word for word,
   -- and test 240 fails when it changes: a booking can stay open to a person after its customer moved to another branch.
   -- The end of a number is compared first because it is cheap: one number typed in two ways has the same last seven digits.
   -- A value with anything else in it than digits and a leading plus is always read in full. "offset 0" keeps that order; as a
   -- join, every number of the company is read in full, 0.4 seconds for 20,000 customers.
   create function app.booking_message_number(p_booking_id uuid, p_customer_id uuid)
   returns text
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       with mine as materialized (
           select c.tenant_id, c.id,
                  app.whatsapp_number(coalesce(
                      (select m.value from public.customer_contact_methods m
                       where m.tenant_id = c.tenant_id and m.customer_id = c.id and m.contact_method_type_code = 'whatsapp'
                       order by m.is_primary desc, m.created_at, m.id limit 1),
                      c.primary_phone)) as number
           from public.bookings b
           join public.customers c on c.tenant_id = b.tenant_id and c.id = b.customer_id
           where b.id = p_booking_id and b.customer_id = p_customer_id
             and (select app.booking_in_caller_scope(p_booking_id))
             and c.tenant_id = (select app.current_tenant_id())
             and ((select app.has_tenant_wide_read()) or c.branch_id in (select app.visible_branch_ids()))
       )
       select mine.number from mine
       where mine.number is not null
         and not exists (select 1 from public.customers o
                         where o.tenant_id = mine.tenant_id and o.id <> mine.id and not o.is_archived
                           and (right(o.primary_phone, 7) = right(mine.number, 7) or o.primary_phone !~ '^[+]?[0-9]+$')
                           and app.whatsapp_number(o.primary_phone) = mine.number offset 0)
         and not exists (select 1 from public.customer_contact_methods m
                         join public.customers o on o.tenant_id = m.tenant_id and o.id = m.customer_id and not o.is_archived
                         where m.tenant_id = mine.tenant_id and m.customer_id <> mine.id
                           and m.contact_method_type_code = 'whatsapp'
                           and (right(m.value, 7) = right(mine.number, 7) or m.value !~ '^[+]?[0-9]+$')
                           and app.whatsapp_number(m.value) = mine.number offset 0);
   $$;

   create function public.booking_message_number(p_booking_id uuid, p_customer_id uuid)
   returns text
   language sql
   stable
   set search_path = ''
   as $$
       select app.booking_message_number(p_booking_id => p_booking_id, p_customer_id => p_customer_id);
   $$;
   revoke all on function app.booking_message_number(uuid, uuid) from public, anon, authenticated;
   revoke all on function public.booking_message_number(uuid, uuid) from public, anon, authenticated;
   grant execute on function app.booking_message_number(uuid, uuid) to authenticated;
   grant execute on function public.booking_message_number(uuid, uuid) to authenticated;

   -- The doors run as the caller, so the booking they look for is one the caller's own row policy shows.
   create function app.create_trip_link(p_booking_id uuid, p_ends_on date)
   returns text
   language plpgsql
   set search_path = ''
   as $$
   begin
       if not exists (select 1 from public.bookings b where b.id = p_booking_id) then
           raise exception 'booking is not in your tenant';
       end if;
       return app.store_trip_link(p_booking_id => p_booking_id, p_ends_on => p_ends_on);
   end;
   $$;

   create function app.stop_trip_links(p_booking_id uuid)
   returns integer
   language plpgsql
   set search_path = ''
   as $$
   begin
       if not exists (select 1 from public.bookings b where b.id = p_booking_id) then
           raise exception 'booking is not in your tenant';
       end if;
       return app.end_trip_links(p_booking_id => p_booking_id);
   end;
   $$;

   create function public.create_trip_link(p_booking_id uuid, p_ends_on date default null)
   returns text
   language sql
   set search_path = ''
   as $$
       select app.create_trip_link(p_booking_id => p_booking_id, p_ends_on => p_ends_on);
   $$;

   create function public.stop_trip_links(p_booking_id uuid)
   returns integer
   language sql
   set search_path = ''
   as $$
       select app.stop_trip_links(p_booking_id => p_booking_id);
   $$;

   -- The one door for a signed-out visitor, built like every other endpoint: a plain function in `public` over a protected
   -- one in `app`. A visitor may therefore look inside `app`, which is not served over HTTP, and may run nothing else there:
   -- no function in it is open to everyone (test 10), and test 240 pins the visitor's list to this one name.
   create function app.trip_by_link(p_code text)
   returns jsonb
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       select jsonb_build_object(
           'agency', jsonb_build_object('name', t.name, 'phone', t.primary_phone, 'email', t.primary_email),
           'starts_on', b.travel_start_date,
           'ends_on', b.travel_end_date,
           'country_code', b.destination_country_code,
           'city', b.destination_city,
           -- How many travellers still owe the agency a passport; who they are is not said.
           'passports_missing', (
               select count(distinct p.id)
               from public.booking_items i
               join public.booking_item_passengers ip on ip.tenant_id = i.tenant_id and ip.booking_item_id = i.id
               join public.passengers p on p.tenant_id = ip.tenant_id and p.id = ip.passenger_id
               where i.tenant_id = b.tenant_id and i.booking_id = b.id and not i.is_archived
                 and i.base_status_code not in ('cancelled', 'no_show') and p.passport_expiry_date is null),
           'services', coalesce((
               select jsonb_agg(jsonb_build_object(
                   'service', i.service_type_code,
                   -- The company's own word for the service when it renamed or added it; the page translates the rest.
                   'name', (
                       select c.label from public.catalog_values c
                       where c.catalog_type_code = 'service_type' and c.tenant_id = i.tenant_id and c.code = i.service_type_code
                         and not exists (select 1 from public.catalog_values g where g.catalog_type_code = c.catalog_type_code
                                         and g.tenant_id is null and g.code = c.code and g.label = c.label)),
                   'confirmed', i.base_status_code in ('confirmed', 'in_progress', 'completed'),
                   'flights', coalesce((
                       select jsonb_agg(to_jsonb(f) order by f.departs_at, f.flight)
                       from (select distinct s.airline_code || s.flight_number as flight, s.origin_airport_code as origin,
                                    s.destination_airport_code as destination, s.departs_at, s.arrives_at
                             from public.booking_item_flight_segments s
                             where s.tenant_id = i.tenant_id and s.booking_item_id = i.id and s.is_active) f), '[]'::jsonb),
                   'stays', coalesce((
                       select jsonb_agg(jsonb_build_object('hotel', h.hotel_name, 'city', h.city, 'country_code', h.country_code,
                           'check_in_on', h.check_in_on, 'check_out_on', h.check_out_on) order by h.check_in_on, h.hotel_name)
                       from public.booking_item_hotel_stays h
                       where h.tenant_id = i.tenant_id and h.booking_item_id = i.id and h.is_active), '[]'::jsonb))
                   order by i.created_at, i.id)
               from public.booking_items i
               where i.tenant_id = b.tenant_id and i.booking_id = b.id and not i.is_archived
                 and i.base_status_code not in ('cancelled', 'no_show')), '[]'::jsonb))
       from public.trip_links l
       join public.bookings b on b.tenant_id = l.tenant_id and b.id = l.booking_id
       join public.tenants t on t.id = l.tenant_id
       where l.code_hash = extensions.digest(p_code, 'sha256')
         and l.stopped_at is null and l.ends_at > now()
         and not b.is_archived and b.booking_status_code not in ('cancelled', 'void', 'refunded')
         and t.status = 'active'
         and not exists (
             select 1 from public.tenant_features f
             join public.permissions p on p.id = f.permission_id and p.key = 'SHARE_TRIP_LINK'
             where f.tenant_id = l.tenant_id and not f.is_enabled);
   $$;

   comment on function app.trip_by_link(text) is
       'What a customer sees with a trip link, or null. The only ORVION function a signed-out visitor may run; it writes nothing and returns no name, passport, price, supplier, note or reference.';

   create function public.trip_by_link(p_code text)
   returns jsonb
   language sql
   stable
   set search_path = ''
   as $$
       select app.trip_by_link(p_code => p_code);
   $$;

   revoke all on function app.store_trip_link(uuid, date) from public, anon, authenticated;
   revoke all on function app.end_trip_links(uuid) from public, anon, authenticated;
   revoke all on function app.create_trip_link(uuid, date) from public, anon, authenticated;
   revoke all on function app.stop_trip_links(uuid) from public, anon, authenticated;
   revoke all on function public.create_trip_link(uuid, date) from public, anon, authenticated;
   revoke all on function public.stop_trip_links(uuid) from public, anon, authenticated;
   revoke all on function app.trip_by_link(text) from public, anon, authenticated;
   revoke all on function public.trip_by_link(text) from public, anon, authenticated;
   grant execute on function app.store_trip_link(uuid, date) to authenticated;
   grant execute on function app.end_trip_links(uuid) to authenticated;
   grant execute on function app.create_trip_link(uuid, date) to authenticated;
   grant execute on function app.stop_trip_links(uuid) to authenticated;
   grant execute on function public.create_trip_link(uuid, date) to authenticated;
   grant execute on function public.stop_trip_links(uuid) to authenticated;
   grant usage on schema app to anon;
   grant execute on function app.trip_by_link(text) to anon;
   grant execute on function public.trip_by_link(text) to anon;
   ```

   The resulting file's Git blob is 29f06ee52e992c3ef4bc91b4f15080f7137e3c86.

5. Check whether `supabase/migrations/20261227180000_copy_quotation.sql` contains `-- V1 step 3, part 4: a new quotation made from the lines of an earlier one.`; if so record Already Applied when its Git blob is 215003b22627f3e28ecd3d18d6aac641ba14b63d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the copy migration: chosen lines become a new draft), and change nothing else:

   ```text
   -- V1 step 3, part 4: a new quotation made from the lines of an earlier one.
   --
   -- Before this, a repeat quotation was typed again line by line.
   --
   -- `app.copy_quotation(source, customer, currency, lines, valid until)` makes one new draft for the same customer or
   -- another one and returns it. `lines` holds, for each source line that is kept, its id with the quantity, the price
   -- and the description the person typed. The service and the pilgrimage category are read from the source line.
   -- The lead, the validity, the status and the approval of the source are not carried.
   --
   -- SECURITY INVOKER: the caller's own rights decide what may be read and written. The draft goes through
   -- app.create_quotation and every line through app.add_quotation_item, so numbering, price caps, catalog codes and
   -- totals stay theirs. One transaction: one refused line refuses the whole copy.

   create function app.copy_quotation(
       p_quotation_id uuid,
       p_customer_id uuid,
       p_currency_code text,
       p_lines jsonb,
       p_valid_until timestamptz default null
   ) returns uuid
   language plpgsql
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_new uuid;
       v_line record;
       v_count integer := 0;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('CREATE_QUOTATION');

       if not exists (select 1 from public.quotations q where q.id = p_quotation_id and q.tenant_id = v_tenant) then
           raise exception 'quotation is not in your tenant' using errcode = 'P0001';
       end if;
       if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
           raise exception 'the lines to copy must be a list' using errcode = '22023';
       end if;
       if jsonb_array_length(p_lines) not between 1 and 100 then
           raise exception 'a copy takes 1 to 100 lines' using errcode = '22023';
       end if;
       if exists (
           select 1 from jsonb_array_elements(p_lines) e
           where jsonb_typeof(e) <> 'object'
              or coalesce(e ->> 'item_id', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
              or coalesce(e ->> 'quantity', '') !~ '^[0-9]{1,12}([.][0-9]{1,2})?$'
              or coalesce(e ->> 'unit_price', '') !~ '^[0-9]{1,15}([.][0-9]{1,4})?$'
              or length(coalesce(e ->> 'description', '')) > 500
       ) then
           raise exception 'each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters'
               using errcode = '22023';
       end if;
       if (select count(distinct e ->> 'item_id') from jsonb_array_elements(p_lines) e) <> jsonb_array_length(p_lines) then
           raise exception 'a source line can be copied once' using errcode = '22023';
       end if;

       v_new := app.create_quotation(
           p_customer_id => p_customer_id,
           p_currency_code => p_currency_code,
           p_valid_until => p_valid_until);

       -- In the order of the source, whatever order the caller sent.
       for v_line in
           select i.service_type_code, i.program_category_code,
                  (e.value ->> 'quantity')::numeric as quantity,
                  (e.value ->> 'unit_price')::numeric as unit_price,
                  nullif(btrim(e.value ->> 'description'), '') as description
           from jsonb_array_elements(p_lines) e
           join public.quotation_items i
             on i.id = (e.value ->> 'item_id')::uuid
            and i.quotation_id = p_quotation_id
            and i.tenant_id = v_tenant
           order by i.created_at, i.id
       loop
           perform app.add_quotation_item(
               p_quotation_id => v_new,
               p_service_type_code => v_line.service_type_code,
               p_unit_price => v_line.unit_price,
               p_quantity => v_line.quantity,
               p_description => v_line.description,
               p_program_category_code => v_line.program_category_code);
           v_count := v_count + 1;
       end loop;

       if v_count <> jsonb_array_length(p_lines) then
           raise exception 'a line to copy is not on this quotation' using errcode = 'P0001';
       end if;

       return v_new;
   end;
   $$;

   -- One form makes one draft, however often it is sent: the key, the digest of every argument and the answer to a repeat
   -- are those of app.create_quotation_once, whose operation code this shares because the result is the same kind of record.
   create function app.copy_quotation_once(
       p_quotation_id uuid,
       p_customer_id uuid,
       p_currency_code text,
       p_lines jsonb,
       p_valid_until timestamptz default null,
       p_idempotency_key uuid default null
   ) returns uuid
   language plpgsql
   set search_path to ''
   as $$
   declare
       v_digest text;
       v_result uuid;
   begin
       if p_idempotency_key is not null then
           v_digest := encode(sha256(convert_to(jsonb_build_array(
               'copy_quotation', p_quotation_id, p_customer_id, p_currency_code, p_lines, p_valid_until)::text, 'UTF8')), 'hex');
           v_result := app.claim_idempotency_key('create_quotation', p_idempotency_key, v_digest);
           if v_result is not null then
               perform app.authorize('CREATE_QUOTATION');
               if not exists (select 1 from public.quotations x where x.id = v_result) then
                   raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
               end if;
               return v_result;
           end if;
       end if;

       v_result := app.copy_quotation(
           p_quotation_id => p_quotation_id, p_customer_id => p_customer_id, p_currency_code => p_currency_code,
           p_lines => p_lines, p_valid_until => p_valid_until);

       if p_idempotency_key is not null then
           perform app.record_idempotency_key('create_quotation', p_idempotency_key, v_digest, v_result);
       end if;
       return v_result;
   end;
   $$;

   create function public.copy_quotation(
       p_quotation_id uuid,
       p_customer_id uuid,
       p_currency_code text,
       p_lines jsonb,
       p_valid_until timestamptz default null,
       p_idempotency_key uuid default null
   ) returns uuid
   language sql
   set search_path to ''
   as $$
     select app.copy_quotation_once(
       p_quotation_id => p_quotation_id, p_customer_id => p_customer_id, p_currency_code => p_currency_code,
       p_lines => p_lines, p_valid_until => p_valid_until, p_idempotency_key => p_idempotency_key)
   $$;

   comment on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) is
       'Makes one new draft quotation from chosen lines of an earlier one, with the quantities, prices and descriptions given; all lines or nothing.';

   revoke all on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) from public, anon, authenticated;
   revoke all on function app.copy_quotation_once(uuid, uuid, text, jsonb, timestamptz, uuid) from public, anon, authenticated;
   revoke all on function public.copy_quotation(uuid, uuid, text, jsonb, timestamptz, uuid) from public, anon, authenticated;
   grant execute on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) to authenticated;
   grant execute on function app.copy_quotation_once(uuid, uuid, text, jsonb, timestamptz, uuid) to authenticated;
   grant execute on function public.copy_quotation(uuid, uuid, text, jsonb, timestamptz, uuid) to authenticated;
   ```

   The resulting file's Git blob is 215003b22627f3e28ecd3d18d6aac641ba14b63d.

6. Check whether `supabase/migrations/20261227190000_added_contact_reaches_the_customer.sql` contains `-- A phone or e-mail added to a customer later reached only the contact list, never the customer's own field, while the`; if so record Already Applied when its Git blob is 470867718fc79a5739c20f2182badf19a742239c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the contact migration: an added phone or e-mail fills an empty field), and change nothing else:

   ```text
   -- A phone or e-mail added to a customer later reached only the contact list, never the customer's own field, while the
   -- customer search, the duplicate check, the segments and the exports read that field: the customer could not be found by
   -- the number staff had just saved. The first one added now fills the field when it is empty. It never replaces a value,
   -- and a number another active customer already holds stays on the list only, because
   -- customers_unique_primary_phone_idx keeps one holder until a person approves the duplicate.
   -- A contact corrected later changes nothing on the customer: the field may hold the same number because somebody typed it
   -- there, and nothing on the row says which. A wrong number is corrected where it stands, on the customer and on the list.
   -- It runs as the caller: both tables ask for the same capability (CREATE_CUSTOMER) and the same branch visibility.
   create function app.fill_customer_field_from_added_contact()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if new.contact_method_type_code = 'primary_phone' then
           update public.customers set primary_phone = new.value
            where id = new.customer_id and tenant_id = new.tenant_id and primary_phone is null;
       elsif new.contact_method_type_code = 'email' then
           update public.customers set primary_email = new.value
            where id = new.customer_id and tenant_id = new.tenant_id and primary_email is null;
       end if;
       return null;
   exception when unique_violation then
       return null;
   end;
   $$;
   revoke all on function app.fill_customer_field_from_added_contact() from public, anon, authenticated;
   create trigger customer_contact_methods_fill_customer_field after insert on public.customer_contact_methods
       for each row execute function app.fill_customer_field_from_added_contact();
   ```

   The resulting file's Git blob is 470867718fc79a5739c20f2182badf19a742239c.

7. Check whether `supabase/migrations/20261227200000_pilgrimage_season_places.sql` contains `-- How many Hajj or Umrah places the company has in a season, and how many its bookings already use.`; if so record Already Applied when its Git blob is d7e0757e92c592c763e77166c588bbe18a21ec03, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the season migration: places a company has and what its bookings use), and change nothing else:

   ```text
   -- How many Hajj or Umrah places the company has in a season, and how many its bookings already use.
   --
   -- The company types its own number and where it comes from (an official letter, a visa allocation, a partner's share): no
   -- published rule gives one number per company, so none lives in code. The board informs and never blocks a sale; only the
   -- ministry price cap (20261219110000) refuses. A wrong row is switched off and the right one added, as with the caps.
   create table public.pilgrimage_season_places (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       service_type_code text not null check (service_type_code in ('hajj', 'umrah')),
       -- Empty means the number covers every category together.
       program_category_code text,
       season_label text not null check (length(btrim(season_label)) between 1 and 60),
       departs_from date not null,
       departs_to date not null,
       places integer not null check (places between 1 and 99999),
       source_reference text not null check (length(btrim(source_reference)) between 1 and 300),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint pilgrimage_season_places_window_check check (departs_to >= departs_from),
       constraint pilgrimage_season_places_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.pilgrimage_season_places is
       'The Hajj or Umrah places a company has for the trips that leave between two days, with the source of the number.';
   create index pilgrimage_season_places_created_by_idx on public.pilgrimage_season_places (tenant_id, created_by);
   -- One number in use per service, category and season: two people adding the same one at once leave one.
   create unique index pilgrimage_season_places_in_use_key on public.pilgrimage_season_places
       (tenant_id, service_type_code, coalesce(program_category_code, ''), lower(btrim(season_label))) where is_active;

   create trigger pilgrimage_season_places_derive_created_by before insert on public.pilgrimage_season_places
       for each row execute function app.derive_created_by();
   create trigger pilgrimage_season_places_enforce_catalog_codes before insert or update on public.pilgrimage_season_places
       for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
   create trigger pilgrimage_season_places_enforce_subscription_write_gate
       before insert or update or delete on public.pilgrimage_season_places
       for each row execute function app.enforce_subscription_write_gate();
   -- The caps' own guard: MANAGE_TENANT_SETTINGS on every write, and the author and creation time never change.
   create trigger pilgrimage_season_places_guard_change before insert or update on public.pilgrimage_season_places
       for each row execute function app.guard_pilgrimage_price_cap_change();

   alter table public.pilgrimage_season_places enable row level security;
   create policy scope_read on public.pilgrimage_season_places for select to authenticated
       using (tenant_id = (select app.current_tenant_id()));
   create policy scope_insert on public.pilgrimage_season_places for insert to authenticated
       with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
   create policy scope_update on public.pilgrimage_season_places for update to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')))
       with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
   revoke all on table public.pilgrimage_season_places from anon, authenticated;
   -- Only the switch may change afterwards; the number, the dates and the source stay as they were typed.
   grant select, insert, update (is_active) on table public.pilgrimage_season_places to authenticated;

   -- The board. A place is one named pilgrim on an open Hajj or Umrah service of a booking that leaves inside the season.
   -- It counts the whole company, whatever branch the reader sees, or "left" would be wrong for a branch's staff; so it runs
   -- with its owner's rights and answers with numbers only, to people who may quote a trip.
   create function app.pilgrimage_season_board()
   returns table (
       id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date,
       places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer
   )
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
       perform app.authorize('CREATE_QUOTATION');

       return query
       with open_services as (
           select i.id, i.service_type_code, b.travel_start_date,
                  i.base_status_code not in ('draft', 'pending') as is_confirmed
           from public.booking_items i
           join public.bookings b on b.id = i.booking_id and b.tenant_id = i.tenant_id
           where i.tenant_id = v_tenant
             and i.service_type_code in ('hajj', 'umrah')
             and not i.is_archived and not b.is_archived
             and i.base_status_code <> 'cancelled'
             and b.booking_status_code not in ('cancelled', 'void', 'refunded')
       ), programmes as (
           -- The programme category written for one traveller, or, with no traveller named, for the whole service. Two
           -- different ones for the same traveller say nothing, so category is then null.
           select p.booking_item_id, p.passenger_id,
                  case when count(distinct p.program_category_code) = 1 then min(p.program_category_code) end as category
           from public.booking_item_pilgrimages p
           where p.tenant_id = v_tenant and p.is_active
           group by p.booking_item_id, p.passenger_id
       ), pilgrims as (
           -- A place is a person: every traveller on the service's list, once. A programme row only says that person's
           -- category; one that names nobody, or somebody since replaced on the list, is not a person.
           select s.id as service_id, s.service_type_code, s.travel_start_date, s.is_confirmed,
                  case when own.booking_item_id is not null then own.category else whole.category end as category
           from open_services s
           join public.booking_item_passengers named on named.booking_item_id = s.id and named.tenant_id = v_tenant
           left join programmes own on own.booking_item_id = s.id and own.passenger_id = named.passenger_id
           left join programmes whole on whole.booking_item_id = s.id and whole.passenger_id is null
       )
       select q.id, q.service_type_code, q.program_category_code, q.season_label, q.departs_from, q.departs_to,
              q.places, q.source_reference,
              (select count(*)::integer from pilgrims p
                where p.is_confirmed and p.service_type_code = q.service_type_code
                  and (q.program_category_code is null or p.category = q.program_category_code)
                  and p.travel_start_date between q.departs_from and q.departs_to),
              (select count(*)::integer from pilgrims p
                where not p.is_confirmed and p.service_type_code = q.service_type_code
                  and (q.program_category_code is null or p.category = q.program_category_code)
                  and p.travel_start_date between q.departs_from and q.departs_to),
              -- What the count cannot see yet: services with no pilgrim named, for a number of one category also those with a
              -- pilgrim whose category is not known, and services of a trip with no date.
              (select count(*)::integer from open_services s
                where s.service_type_code = q.service_type_code and s.travel_start_date between q.departs_from and q.departs_to
                  and (not exists (select 1 from pilgrims p where p.service_id = s.id)
                       or (q.program_category_code is not null
                           and exists (select 1 from pilgrims p where p.service_id = s.id and p.category is null)))),
              (select count(*)::integer from open_services s
                where s.service_type_code = q.service_type_code and s.travel_start_date is null)
       from public.pilgrimage_season_places q
       where q.tenant_id = v_tenant and q.is_active
       order by q.departs_to desc, q.service_type_code, q.season_label, q.program_category_code nulls first;
   end;
   $$;

   create function public.pilgrimage_season_board()
   returns table (
       id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date,
       places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer
   )
   language sql
   stable
   set search_path = ''
   as $$ select * from app.pilgrimage_season_board() $$;

   revoke execute on function app.pilgrimage_season_board() from public, anon;
   revoke execute on function public.pilgrimage_season_board() from public, anon;
   grant execute on function app.pilgrimage_season_board() to authenticated;
   grant execute on function public.pilgrimage_season_board() to authenticated;

   -- A traveller replaced on the list leaves a programme, a visa or a flight behind, and the guard refused to remove it: "the
   -- passenger is not on this booking item". Removing changes nothing else, so only a detail that stays live asks for the
   -- passenger. The body is otherwise the released one (20261210100000).
   create or replace function app.guard_service_detail_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_item_status text;
       v_item_archived boolean;
       v_service text;
       v_booking uuid;
       v_booking_status text;
       v_booking_archived boolean;
       v_passenger uuid;
       v_fits boolean;
   begin
       if tg_op = 'UPDATE' then
           if not old.is_active then
               raise exception 'a removed service detail does not change' using errcode = '23514';
           end if;
           if (new.id, new.tenant_id, new.booking_item_id, new.created_by, new.created_at)
              is distinct from (old.id, old.tenant_id, old.booking_item_id, old.created_by, old.created_at) then
               raise exception 'a service detail keeps its item and its creation' using errcode = '23514';
           end if;
           if not new.is_active then
               if (to_jsonb(new) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by'])
                  is distinct from (to_jsonb(old) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by']) then
                   raise exception 'removing a service detail changes nothing else' using errcode = '23514';
               end if;
               new.updated_at := old.updated_at;
               new.updated_by := old.updated_by;
               new.removed_at := now();
               new.removed_by := app.current_user_id();
           else
               if (new.removed_at, new.removed_by) is distinct from (old.removed_at, old.removed_by) then
                   raise exception 'a live service detail carries no removal stamp' using errcode = '23514';
               end if;
               new.updated_at := now();
               new.updated_by := app.current_user_id();
           end if;
       else
           if not new.is_active or new.removed_at is not null or new.removed_by is not null
              or new.updated_at is not null or new.updated_by is not null then
               raise exception 'a new service detail is live and unchanged' using errcode = '23514';
           end if;
       end if;

       -- The item, read as the caller: a detail is written only where its item is seen.
       select bi.base_status_code, bi.is_archived, bi.service_type_code, bi.booking_id
         into v_item_status, v_item_archived, v_service, v_booking
         from public.booking_items bi
        where bi.id = new.booking_item_id and bi.tenant_id = new.tenant_id;
       if not found then
           raise exception 'booking item is not visible to you' using errcode = '42501';
       end if;
       select b.booking_status_code, b.is_archived
         into v_booking_status, v_booking_archived
         from public.bookings b
        where b.id = v_booking and b.tenant_id = new.tenant_id;
       if not found then
           raise exception 'booking is not visible to you' using errcode = '42501';
       end if;
       if v_item_archived or v_item_status in ('cancelled', 'no_show')
          or v_booking_archived or v_booking_status in ('completed', 'cancelled') then
           raise exception 'the booking item is closed to new service details' using errcode = '23514';
       end if;

       v_fits := case tg_table_name
           when 'booking_item_flight_segments' then v_service in ('flight_ticket', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_hotel_stays' then v_service in ('hotel', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_visa_applications' then v_service in ('visa', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_transfer_legs' then v_service in ('transport', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_insurance_policies' then v_service in ('insurance', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_pilgrimages' then v_service in ('umrah', 'hajj')
           else false
       end;
       if not v_fits then
           raise exception '% does not carry this detail (%)', v_service, tg_table_name using errcode = '23514';
       end if;

       v_passenger := nullif(to_jsonb(new) ->> 'passenger_id', '')::uuid;
       if v_passenger is not null and new.is_active and not exists (
           select 1 from public.booking_item_passengers bip
            where bip.booking_item_id = new.booking_item_id
              and bip.passenger_id = v_passenger
              and bip.tenant_id = new.tenant_id) then
           raise exception 'the passenger is not on this booking item' using errcode = '23514';
       end if;

       if (select auth.uid()) is null then
           return new;
       end if;
       perform app.authorize('CREATE_BOOKING_ITEM');
       return new;
   end;
   $function$;
   ```

   The resulting file's Git blob is d7e0757e92c592c763e77166c588bbe18a21ec03.

8. Check whether `supabase/tests/237_quotation_lines_into_booking_test.sql` contains `-- The services of an accepted quotation come into its booking, once each (20261227140000).`; if so record Already Applied when its Git blob is 7215ea3d939d81d7fd0b6ff74fb91db190529a5a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 237: quotation lines into the booking), and change nothing else:

   ```text
   -- The services of an accepted quotation come into its booking, once each (20261227140000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS CONCURRENCY OBSERVABILITY PRIVILEGE
   -- CONCURRENCY here is a text tripwire (the booking row is locked) plus the unique key; two real sessions
   -- pressing at once are measured outside this file.
   --
   -- THE FIXTURE. One company with a branch. `emp` is an employee; `den` is an employee with an explicit DENY
   -- on CREATE_BOOKING_ITEM. A rival company holds its own quotation, line and booking.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(60);

   insert into auth.users (id, email) values ('23700000-0000-0000-0000-0000000000a1','emp@q237.test'), ('23700000-0000-0000-0000-0000000000a2','den@q237.test');
   insert into public.tenants (id, name, slug, status) values
     ('23700000-0000-0000-0000-000000000001','Q237 Travel','q237-travel','active'), ('23700000-0000-0000-0000-000000000002','Q237 Rival','q237-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23700000-0000-0000-0000-000000000001'::uuid,'23700000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values ('23700000-0000-0000-0000-00000000000a','23700000-0000-0000-0000-000000000001','Cairo','q237-cairo');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name)
   values ('23700000-0000-0000-0000-0000000000c1','23700000-0000-0000-0000-000000000001','23700000-0000-0000-0000-00000000000a','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('23700000-0000-0000-0000-000000000011','23700000-0000-0000-0000-000000000001','Emp','emp@q237.test',true,'23700000-0000-0000-0000-0000000000a1'),
     ('23700000-0000-0000-0000-000000000021','23700000-0000-0000-0000-000000000001','Den','den@q237.test',true,'23700000-0000-0000-0000-0000000000a2');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select '23700000-0000-0000-0000-000000000001', u, '23700000-0000-0000-0000-00000000000a', '23700000-0000-0000-0000-0000000000c1', true from unnest(array['23700000-0000-0000-0000-000000000011'::uuid,'23700000-0000-0000-0000-000000000021']) u;
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '23700000-0000-0000-0000-000000000001', u, r.id, 'tenant' from public.roles r, unnest(array['23700000-0000-0000-0000-000000000011'::uuid,'23700000-0000-0000-0000-000000000021']) u
   where r.code = 'employee';
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select '23700000-0000-0000-0000-000000000001','23700000-0000-0000-0000-000000000021', p.id, 'deny', 'q237: may read bookings, may not add items'
   from public.permissions p where p.key = 'CREATE_BOOKING_ITEM';
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
   values ('23700000-0000-0000-0000-0000000000d1','23700000-0000-0000-0000-000000000001','person','Buyer','23700000-0000-0000-0000-00000000000a'), ('23700000-0000-0000-0000-0000000000d9','23700000-0000-0000-0000-000000000001','person','Other Buyer','23700000-0000-0000-0000-00000000000a');
   insert into public.customers (id, tenant_id, customer_type_code, full_name)
   values ('23700000-0000-0000-0000-0000000000e1','23700000-0000-0000-0000-000000000002','person','Rival Buyer');
   insert into public.branches (id, tenant_id, name, slug) values ('23700000-0000-0000-0000-00000000000b','23700000-0000-0000-0000-000000000002','Rival','q237-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name)
   values ('23700000-0000-0000-0000-0000000000c2','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-00000000000b','sales','Sales');
   -- The rival's rows are finished history: an accepted quotation refuses new lines, so they are written as stored.
   set local session_replication_role = replica;
   insert into public.quotations (id, tenant_id, customer_id, quotation_status_code, quotation_number, currency_code)
   values ('23700000-0000-0000-0000-0000000000f9','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-0000000000e1','accepted','Q237-RIVAL','SAR');
   insert into public.quotation_items (id, tenant_id, quotation_id, service_type_code, quantity, unit_price, total_amount, currency_code)
   values ('23700000-0000-0000-0000-0000000000f8','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-0000000000f9','hotel',1,70,70,'SAR');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, quotation_id, title, booking_reference, booking_status_code)
   values ('23700000-0000-0000-0000-0000000000f7','23700000-0000-0000-0000-000000000002','23700000-0000-0000-0000-00000000000b','23700000-0000-0000-0000-0000000000c2','23700000-0000-0000-0000-0000000000e1','23700000-0000-0000-0000-0000000000f9','Rival trip','B237-RIVAL','draft');
   set local session_replication_role = origin;

   create temp table k (name text primary key, id uuid not null);
   grant select, insert on k to authenticated;
   create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
   create function pg_temp.items(p text) returns bigint language sql as
     $$ select count(*) from public.booking_items where booking_id = pg_temp.k(p) $$;

   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;

   -- An accepted SAR quotation of three lines and its booking; a second one, for a wrong line; a third with a
   -- service that is switched off later; a booking with no quotation.
   insert into k select 'q1', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'SAR');
   insert into k select 'l1', app.add_quotation_item(pg_temp.k('q1'), 'hotel', 1000, 2, 'Four nights in Makkah');
   insert into k select 'l2', app.add_quotation_item(pg_temp.k('q1'), 'flight_ticket', 500.50, 1);
   insert into k select 'l3', app.add_quotation_item(pg_temp.k('q1'), 'visa', 200, 3);
   insert into k select 'q2', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   insert into k select 'l4', app.add_quotation_item(pg_temp.k('q2'), 'hotel', 90, 1);
   insert into k select 'q3', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   insert into k select 'l5', app.add_quotation_item(pg_temp.k('q3'), 'hotel', 40, 1);
   insert into k select 'l6', app.add_quotation_item(pg_temp.k('q3'), 'insurance', 10, 1);
   insert into k select 'q4', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   select app.add_quotation_item(pg_temp.k('q4'), 'hotel', n, 1) from generate_series(1, 8) n;
   insert into k select 'q9', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d9', p_currency_code => 'EGP');
   insert into k select 'l9', app.add_quotation_item(pg_temp.k('q9'), 'hotel', 70, 1);
   insert into k select 'q5', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   insert into k select 'l7', app.add_quotation_item(pg_temp.k('q5'), 'hotel', 300, 1);
   insert into k select 'l8', app.add_quotation_item(pg_temp.k('q5'), 'visa', 50, 1);
   insert into k select 'q6', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   insert into k select 'l10', app.add_quotation_item(pg_temp.k('q6'), 'hotel', 80, 1);
   select app.advance_quotation(pg_temp.k(q), s, 'q237') from unnest(array['q1','q2','q3','q4','q5','q6','q9']) q, unnest(array['sent','accepted']) s;
   insert into k select 'b' || n, app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_quotation_id => pg_temp.k('q' || n), p_title => 'Trip ' || n,
     p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1')
   from generate_series(1, 6) n;
   insert into k select 'b0', app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_title => 'Trip 0', p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1');

   -- THE PRESS.
   select ok(current_user = 'authenticated' and app.has_permission('CREATE_BOOKING_ITEM')
             and app.has_permission('ENTER_SELLING_PRICE'),
     'the actor is a signed-in employee who may add and price items: no refusal below is a missing permission');
   select is(pg_temp.items('b1'), 0::bigint, 'before the press the booking has none of the quotation''s services');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 3, 'the press brings all three services');
   reset role;
   select results_eq(
     $$ select service_type_code, currency_code, selling_amount, cost_amount, base_status_code, supplier_id is null
        from public.booking_items where booking_id = pg_temp.k('b1') order by selling_amount desc $$,
     $$ values ('hotel', 'SAR', 2000::numeric, 0::numeric, 'draft', true),
               ('visa', 'SAR', 600, 0, 'draft', true),
               ('flight_ticket', 'SAR', 500.50, 0, 'draft', true) $$,
     'each item is a draft at its line''s total and currency, with no cost and no supplier');
   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select ok(has_column_privilege('authenticated', 'public.booking_items', 'quotation_item_id', 'select')
             and not has_column_privilege('authenticated', 'public.booking_items', 'cost_amount', 'select'),
     'staff may read which line an item came from, and the cost stays hidden');
   select results_eq(
     $$ select i.quotation_item_id from public.booking_items i where i.booking_id = pg_temp.k('b1') order by i.selling_amount desc $$,
     $$ values (pg_temp.k('l1')), (pg_temp.k('l3')), (pg_temp.k('l2')) $$,
     'each item names the line it came from');
   select is((select sum(selling_amount) from public.booking_items where booking_id = pg_temp.k('b1')),
     (select total_amount from public.quotations where id = pg_temp.k('q1')),
     'the items add up to the accepted quotation, to the last piastre');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 0, 'a second press adds nothing');
   select is(pg_temp.items('b1'), 3::bigint, 'and three services stay three');
   select public.add_quotation_lines_to_booking(pg_temp.k('b4'));
   select is((select string_agg(trim_scale(selling_amount)::text, ',' order by created_at, id) from public.booking_items where booking_id = pg_temp.k('b4')),
     '1,2,3,4,5,6,7,8', 'eight services brought in one press are read back in the order of the quotation');
   select app.advance_booking_item((select id from public.booking_items where quotation_item_id = pg_temp.k('l3')),
     'cancelled', 'customer cancelled', null, 'customer_cancelled');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b1')), 0, 'a cancelled service is not brought back by pressing again');
   -- SERVICES TYPED BY HAND. The booking already has a hotel; the quotation's hotel may be the same one.
   select app.create_booking_item(pg_temp.k('b5'), 'hotel', 'EGP', p_selling_amount => 300);
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5')) $$, 'P0001', 'the booking already has services typed by hand: choose the lines to add', 'beside a service typed by hand, a press that names no line is refused');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), '{}'), 0, 'an empty choice brings nothing');
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8'), pg_temp.k('l4')]) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'a line of another quotation refuses the whole choice');
   select throws_ok(format('insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
        values (%L, %L, %L, ''draft'', %L, %s, 0, %L, ''23700000-0000-0000-0000-000000000011'')', '23700000-0000-0000-0000-000000000001', pg_temp.k('b5'), w.service, w.currency, w.price, pg_temp.k('l7')),
     '23514', 'a quotation line is booked as its customer accepted it: same customer, service, currency and price', 'a direct insert cannot use a line up ' || w.how)
   from (values ('hotel', 'EGP', 0, 'at another price'), ('visa', 'EGP', 300, 'for another service'), ('hotel', 'SAR', 300, 'in another currency')) w(service, currency, price, how);
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8')]), 1, 'the chosen line alone comes in');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l8')]), 0, 'and choosing it again adds nothing');
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b5')) $$, 'P0001', 'the booking already has services typed by hand: choose the lines to add', 'the line left out is still never added unasked');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b5'), array[pg_temp.k('l7'), pg_temp.k('l8')]), 1, 'it can be chosen later');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b5')), 0, 'and once every line is in, a plain press adds nothing and is no error');
   select app.advance_booking_item(app.create_booking_item(pg_temp.k('b6'), 'hotel', 'EGP', p_selling_amount => 80), 'cancelled', 'typed twice', null, 'customer_cancelled');
   select is(public.add_quotation_lines_to_booking(pg_temp.k('b6')), 1, 'a cancelled service typed by hand asks no question');
   -- REFUSALS OF STATE AND INPUT.
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b0')) $$, 'P0001', 'this booking has no quotation', 'a booking without a quotation is refused in plain words');
   select throws_ok($$ select public.add_quotation_lines_to_booking('23700000-0000-0000-0000-0000000000f7') $$, 'P0001', 'booking is not in your tenant', 'a rival company''s booking is refused as unknown');
   select throws_ok($$ select public.add_quotation_lines_to_booking(null) $$, 'P0001', 'booking is not in your tenant', 'no booking at all is refused');
   reset role;
   set local session_replication_role = replica;
   update public.catalog_values set is_active = false where catalog_type_code = 'service_type' and code = 'insurance';
   set local session_replication_role = origin;
   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b3')) $$, '23514', null, 'a service that was switched off refuses the press');
   select is(pg_temp.items('b3'), 0::bigint, 'and the good line before it is not left behind: all lines or none');
   reset role;
   set local session_replication_role = replica;
   update public.quotations set quotation_status_code = 'cancelled' where id = pg_temp.k('q2');
   set local session_replication_role = origin;
   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b2')) $$, 'P0001', 'only an accepted quotation can fill a booking (it is cancelled)', 'a quotation that is no longer accepted fills nothing');
   reset role;
   set local session_replication_role = replica;
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.k('b2');
   update public.bookings set is_archived = true where id = pg_temp.k('b3');
   set local session_replication_role = origin;
   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b2')) $$, 'P0001', 'cannot add items to a cancelled booking', 'a cancelled booking takes no services');
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b3')) $$, 'P0001', 'cannot add items to a archived booking', 'an archived booking takes no services');
   -- THE TABLE DOOR.
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 0, 0, pg_temp.k('l4')) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'a direct insert cannot name a line of another quotation');
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 0, 0, '23700000-0000-0000-0000-0000000000f8') $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'nor a rival company''s line');
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'SAR', 0, 0, pg_temp.k('l1')) $$, '23514', 'the quotation line does not belong to the quotation of this booking', 'nor any line when the booking has no quotation');
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b1'), 'hotel', 'draft', 'SAR', 2000, 0, pg_temp.k('l1'), '23700000-0000-0000-0000-000000000011') $$, '23505', null, 'nor the same line twice in one booking');
   select lives_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'SAR', 0, 0, null) $$, 'an item typed by hand still needs no line');
   select throws_ok($$ update public.booking_items set quotation_item_id = null where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'a link cannot be removed');
   select throws_ok($$ update public.booking_items set quotation_item_id = pg_temp.k('l3') where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'nor moved to another line');
   select throws_ok($$ update public.booking_items set booking_id = pg_temp.k('b0') where quotation_item_id = pg_temp.k('l1') $$, '23514', 'a booking item keeps the quotation line it came from', 'nor carried to another booking');
   select lives_ok($$ update public.booking_items set selling_amount = 2100 where quotation_item_id = pg_temp.k('l1') $$, 'the price may still be changed by someone who may price: the line does not freeze it');
   -- A LINE IS TAKEN BY AN OPEN SERVICE, AND BY SOMEONE WHO CAN OPEN ITS QUOTATION. Trip H has one line, a hotel at 300.
   insert into k select 'qh', app.create_quotation(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   insert into k select 'lh', app.add_quotation_item(pg_temp.k('qh'), 'hotel', 300, 1);
   select app.advance_quotation(pg_temp.k('qh'), s, 'q237') from unnest(array['sent','accepted']) s;
   insert into k select 'bh', app.create_booking(p_customer_id => '23700000-0000-0000-0000-0000000000d1', p_quotation_id => pg_temp.k('qh'), p_title => 'Trip H',
     p_branch_id => '23700000-0000-0000-0000-00000000000a', p_department_id => '23700000-0000-0000-0000-0000000000c1');
   create function pg_temp.claim(p_price numeric) returns text language plpgsql as $$
   declare v_item uuid := app.create_booking_item(pg_temp.k('bh'), 'hotel', 'EGP', p_selling_amount => p_price); v_said text;
   begin
     begin
       update public.booking_items set quotation_item_id = pg_temp.k('lh') where id = v_item;
       raise exception 'taken';
     exception when others then v_said := sqlerrm;
     end;
     perform app.advance_booking_item(v_item, 'cancelled', 'typed by mistake', null, 'customer_cancelled');
     return v_said;
   end $$;
   select is(pg_temp.claim(300), 'taken', 'POSITIVE CONTROL: an open service with the line''s own price takes the line');
   select throws_ok($$ update public.booking_items set quotation_item_id = pg_temp.k('lh') where booking_id = pg_temp.k('bh') and base_status_code = 'cancelled' $$, '23514', 'only an open booking item takes a quotation line', 'a cancelled service with the same price does not');
   reset role;
   update public.quotations set owner_user_id = null, owner_branch_id = null, owner_department_id = null where id = pg_temp.k('qh');
   set local role authenticated;
   select is((select count(*) from public.bookings where id = pg_temp.k('bh')) || '/' || (select count(*) from public.quotations where id = pg_temp.k('qh')), '1/0', 'POSITIVE CONTROL: this employee can no longer open the quotation, and the booking is still theirs');
   select is(pg_temp.claim(300), 'the quotation line does not belong to the quotation of this booking', 'the right price is refused like a line that does not exist');
   select is(pg_temp.claim(299), pg_temp.claim(300), '...and a wrong price gets the same answer, so the hidden price cannot be tried out');
   reset role;
   update public.quotations set owner_user_id = '23700000-0000-0000-0000-000000000011' where id = pg_temp.k('qh');
   set local role authenticated;
   select is(public.add_quotation_lines_to_booking(pg_temp.k('bh')), 1, 'after those cancelled services the line itself still comes in');
   -- THE BOOKING'S OWN LINK.
   select throws_ok($$ update public.bookings set quotation_id = pg_temp.k('q2') where id = pg_temp.k('b1') $$, '23514', 'a booking keeps the quotation its services came from', 'a filled booking cannot be moved to another quotation');
   select throws_ok($$ update public.bookings set quotation_id = null where id = pg_temp.k('b1') $$, '23514', 'a booking keeps the quotation its services came from', 'nor cut loose from its own');
   select lives_ok($$ update public.bookings set title = 'Trip 1 renamed', quotation_id = pg_temp.k('q1') where id = pg_temp.k('b1') $$, 'saving it with the same quotation still works');
   select lives_ok($$ update public.bookings set quotation_id = pg_temp.k('q9') where id = pg_temp.k('b0') $$, 'a booking without such services may still be pointed at one');
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b0')) $$, 'P0001', 'the quotation belongs to another customer', 'but another customer''s services never come in');
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, currency_code, selling_amount, cost_amount, quotation_item_id, owner_user_id)
        values ('23700000-0000-0000-0000-000000000001', pg_temp.k('b0'), 'hotel', 'draft', 'EGP', 70, 0, pg_temp.k('l9'), '23700000-0000-0000-0000-000000000011') $$, '23514', 'a quotation line is booked as its customer accepted it: same customer, service, currency and price', 'nor by a direct insert');
   select is(pg_temp.items('b0'), 1::bigint, 'and nothing of them was written');
   -- PRIVILEGE.
   select set_config('request.jwt.claims','{"sub":"23700000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   select throws_ok($$ select public.add_quotation_lines_to_booking(pg_temp.k('b1')) $$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'someone denied CREATE_BOOKING_ITEM cannot press');
   reset role;
   select is((select count(*) from unnest(array['anon','public']) r,
       unnest(array['app','public']) s where has_function_privilege(r, s || '.add_quotation_lines_to_booking(uuid,uuid[])', 'execute')), 0::bigint,
     'nobody signed out may call it');
   select ok(not has_function_privilege('authenticated', 'app.guard_booking_item_quotation_line()', 'execute'), 'the guard is no one''s to call');
   select is((select bool_or(prosecdef) from pg_proc where proname = 'add_quotation_lines_to_booking'), false, 'the press runs with the caller''s own rights, so the row rules still decide which booking it fills');
   -- OBSERVABILITY AND CONCURRENCY.
   select is((select count(*) from public.events e join public.booking_items i on i.id = e.entity_id
       where e.event_type_code = 'booking_item_created' and i.booking_id = pg_temp.k('b1')), 3::bigint,
     'each service left one record of its creation');
   select ok(pg_get_functiondef('app.add_quotation_lines_to_booking(uuid,uuid[])'::regprocedure) ~* 'from public\.bookings\s+where [^;]*for update',
     'the press locks the booking row, so a second press waits');
   select ok(exists (select 1 from pg_constraint where conrelid = 'public.booking_items'::regclass and contype = 'u'
       and conname = 'booking_items_one_item_per_quotation_line'), 'and the unique key stands behind the lock');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 7215ea3d939d81d7fd0b6ff74fb91db190529a5a.

9. Check whether `supabase/tests/238_booking_item_cost_and_supplier_events_test.sql` contains `-- A booked service's cost and supplier leave a line in its history (20261227150000).`; if so record Already Applied when its Git blob is 05758e53d253cbbd32fe4690cbc73f09abfde8f3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 238: the cost and supplier entries), and change nothing else:

   ```text
   -- A booked service's cost and supplier leave a line in its history (20261227150000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
   --
   -- THE FIXTURE. One company with a branch. `emp` and `oth` are employees, `fin` is a finance manager; the
   -- service belongs to `emp`, who was also given ASSIGN_SUPPLIER, which an employee does not hold. A rival company has one member, `riv`. No assertion here reads an amount
   -- through staff: the last ones prove the record itself holds none.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(30);

   insert into auth.users (id, email) values ('23800000-0000-0000-0000-0000000000a1','emp@q238.test'), ('23800000-0000-0000-0000-0000000000a2','oth@q238.test'),
     ('23800000-0000-0000-0000-0000000000a3','fin@q238.test'), ('23800000-0000-0000-0000-0000000000a4','riv@q238.test');
   insert into public.tenants (id, name, slug, status) values
     ('23800000-0000-0000-0000-000000000001','Q238 Travel','q238-travel','active'), ('23800000-0000-0000-0000-000000000002','Q238 Rival','q238-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23800000-0000-0000-0000-000000000001'::uuid,'23800000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('23800000-0000-0000-0000-00000000000a','23800000-0000-0000-0000-000000000001','Cairo','q238-cairo'), ('23800000-0000-0000-0000-00000000000b','23800000-0000-0000-0000-000000000002','Rival','q238-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('23800000-0000-0000-0000-0000000000c1','23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-00000000000a','sales','Sales'), ('23800000-0000-0000-0000-0000000000c2','23800000-0000-0000-0000-000000000002','23800000-0000-0000-0000-00000000000b','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('23800000-0000-0000-0000-000000000011','23800000-0000-0000-0000-000000000001','Emp','emp@q238.test',true,'23800000-0000-0000-0000-0000000000a1'),
     ('23800000-0000-0000-0000-000000000012','23800000-0000-0000-0000-000000000001','Oth','oth@q238.test',true,'23800000-0000-0000-0000-0000000000a2'),
     ('23800000-0000-0000-0000-000000000013','23800000-0000-0000-0000-000000000001','Fin','fin@q238.test',true,'23800000-0000-0000-0000-0000000000a3'),
     ('23800000-0000-0000-0000-000000000014','23800000-0000-0000-0000-000000000002','Riv','riv@q238.test',true,'23800000-0000-0000-0000-0000000000a4');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when '23800000-0000-0000-0000-000000000001' then '23800000-0000-0000-0000-00000000000a'::uuid else '23800000-0000-0000-0000-00000000000b' end,
          case tenant_id when '23800000-0000-0000-0000-000000000001' then '23800000-0000-0000-0000-0000000000c1'::uuid else '23800000-0000-0000-0000-0000000000c2' end, true
   from public.users where tenant_id in ('23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-000000000002');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Fin' then 'finance_manager' when 'Riv' then 'owner' else 'employee' end
   where u.tenant_id in ('23800000-0000-0000-0000-000000000001','23800000-0000-0000-0000-000000000002');
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select '23800000-0000-0000-0000-000000000001', '23800000-0000-0000-0000-000000000011', p.id, 'grant', 'q238: chooses suppliers'
   from public.permissions p where p.key = 'ASSIGN_SUPPLIER';
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
   values ('23800000-0000-0000-0000-0000000000d1','23800000-0000-0000-0000-000000000001','person','Buyer','23800000-0000-0000-0000-00000000000a');
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
     ('23800000-0000-0000-0000-000000000051','23800000-0000-0000-0000-000000000001','hotel','First Hotel'), ('23800000-0000-0000-0000-000000000052','23800000-0000-0000-0000-000000000001','hotel','Second Hotel'), ('23800000-0000-0000-0000-000000000059','23800000-0000-0000-0000-000000000002','hotel','Rival Hotel');

   create temp table k (name text primary key, id uuid not null);
   grant select, insert on k to authenticated;
   create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
   -- The three codes this file is about, on the one service, oldest first.
   create function pg_temp.trail() returns text language sql as $$
     select coalesce(string_agg(event_type_code, ' ' order by seq), '') from public.events
     where entity_type = 'booking_item' and entity_id = (select id from k where name = 'i')
       and event_type_code in ('booking_item_cost_entered','booking_item_locked_cost_edited','booking_item_supplier_assigned') $$;
   create function pg_temp.last_event() returns public.events language sql as $$
     select e from public.events e where entity_type = 'booking_item' and entity_id = (select id from k where name = 'i')
     order by seq desc limit 1 $$;

   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   insert into k select 'b', app.create_booking(p_customer_id => '23800000-0000-0000-0000-0000000000d1', p_title => 'Trip', p_branch_id => '23800000-0000-0000-0000-00000000000a', p_department_id => '23800000-0000-0000-0000-0000000000c1');
   insert into k select 'i', app.create_booking_item(pg_temp.k('b'), 'hotel', 'EGP', p_selling_amount => 1000);

   select is(pg_temp.trail(), '', 'creating a service writes none of the three: creation has its own record');
   -- THE COST.
   update public.booking_items set cost_amount = 700 where id = pg_temp.k('i');
   select is(pg_temp.trail(), 'booking_item_cost_entered', 'entering the cost leaves one record');
   select ok((pg_temp.last_event()).actor_user_id = '23800000-0000-0000-0000-000000000011' and (pg_temp.last_event()).severity_code = 'info'
             and (pg_temp.last_event()).tenant_id = '23800000-0000-0000-0000-000000000001',
     'it names the person who entered it, in their own company, as ordinary information');
   update public.booking_items set cost_amount = 700 where id = pg_temp.k('i');
   select is(pg_temp.trail(), 'booking_item_cost_entered', 'saving the same cost again adds nothing');
   update public.booking_items set selling_amount = 1100 where id = pg_temp.k('i');
   select is(pg_temp.trail(), 'booking_item_cost_entered', 'a change of another field adds nothing');
   -- THE SUPPLIER.
   update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i');
   select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned', 'choosing the supplier leaves one record');
   select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', null, 'supplier_id', '23800000-0000-0000-0000-000000000051'),
     'it says there was no supplier before and which one there is now');
   update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i');
   select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', '23800000-0000-0000-0000-000000000051', 'supplier_id', '23800000-0000-0000-0000-000000000052'),
     'a change of supplier keeps both, the one before and the one after');
   update public.booking_items set supplier_id = null where id = pg_temp.k('i');
   select is((pg_temp.last_event()).payload, jsonb_build_object('previous_supplier_id', '23800000-0000-0000-0000-000000000052', 'supplier_id', null),
     'a supplier taken away is recorded too');
   update public.booking_items set cost_amount = 750, supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i');
   select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned', 'one save of both leaves one record of each');
   -- REFUSALS LEAVE NOTHING BEHIND.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ update public.booking_items set cost_amount = 1 where id = pg_temp.k('i') $$, '42501', null, 'a colleague the service is not assigned to may not set its cost');
   select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'nor choose its supplier without ASSIGN_SUPPLIER');
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000059' where id = pg_temp.k('i') $$, '23503', null, 'a rival company''s supplier is refused');
   select throws_ok($$ update public.booking_items set cost_amount = -1 where id = pg_temp.k('i') $$, '23514', null, 'a cost below zero is refused');
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
   set local role authenticated;
   select is_empty($$ update public.booking_items set cost_amount = 1 where id = pg_temp.k('i') returning id $$, 'a rival company''s owner changes nothing');
   select is((select count(*) from public.events where entity_id = pg_temp.k('i')), 0::bigint, 'and reads none of its history');
   reset role;
   select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned', 'after five refusals the history is unchanged');
   -- A LOCKED COST.
   set local session_replication_role = replica;
   update public.booking_items set cost_locked_at = now() where id = pg_temp.k('i');
   set local session_replication_role = origin;
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($$ update public.booking_items set cost_amount = 2 where id = pg_temp.k('i') $$, '42501', null, 'an employee may not change a locked cost');
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a3","aal":"aal2"}',true);
   set local role authenticated;
   update public.booking_items set cost_amount = 800 where id = pg_temp.k('i');
   select ok((pg_temp.last_event()).event_type_code = 'booking_item_locked_cost_edited' and (pg_temp.last_event()).severity_code = 'critical'
             and (pg_temp.last_event()).actor_user_id = '23800000-0000-0000-0000-000000000013',
     'a finance manager may, and it is recorded as critical under its own name');
   reset role;
   select is(pg_temp.trail(), 'booking_item_cost_entered booking_item_supplier_assigned booking_item_supplier_assigned booking_item_supplier_assigned booking_item_cost_entered booking_item_supplier_assigned booking_item_locked_cost_edited', 'and not a second time as an ordinary cost');
   -- A CURRENCY CHANGE re-prices a cost that is not zero, and is nothing when the cost is zero.
   set local session_replication_role = replica;
   update public.booking_items set cost_locked_at = null where id = pg_temp.k('i');
   set local session_replication_role = origin;
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   update public.booking_items set currency_code = 'SAR' where id = pg_temp.k('i');
   select is((pg_temp.last_event()).event_type_code, 'booking_item_cost_entered', 'the same number in another currency is another cost');
   update public.booking_items set cost_amount = 0 where id = pg_temp.k('i');
   update public.booking_items set currency_code = 'EGP' where id = pg_temp.k('i');
   select is(array_length(string_to_array(pg_temp.trail(), ' '), 1), 9, 'the cost set to zero is recorded, and the currency of a zero cost is not');
   reset role;
   -- NO AMOUNT IS EVER IN THE RECORD: every member who may see the service may read these rows.
   select ok(count(*) = 9 and bool_and(previous_state is null and new_state is null and reason is null
       and (payload is null or (select array_agg(j order by j) from jsonb_object_keys(payload) j) = array['previous_supplier_id','supplier_id'])),
     'the nine records hold the supplier before and after, and nothing else')
   from public.events where entity_id = pg_temp.k('i') and event_type_code in ('booking_item_cost_entered','booking_item_supplier_assigned','booking_item_locked_cost_edited');
   select ok(not has_function_privilege('authenticated', 'app.record_booking_item_cost_and_supplier_event()', 'execute')
             and not has_function_privilege('anon', 'app.record_booking_item_cost_and_supplier_event()', 'execute'),
     'the recorder is no one''s to call');
   select results_eq(
     $$ select p.proname::text collate "default" from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname in ('app','public') and p.prosrc ~ 'booking_item_cost_entered|booking_item_supplier_assigned|booking_item_locked_cost_edited' $$,
     array['record_booking_item_cost_and_supplier_event'], 'one place writes these records, so no change is written twice');
   -- CONTROL: without the trigger the same save leaves nothing, so the records above come from it.
   alter table public.booking_items disable trigger booking_items_record_cost_and_supplier;
   reset role;
   select set_config('request.jwt.claims','{"sub":"23800000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   update public.booking_items set cost_amount = 5, supplier_id = '23800000-0000-0000-0000-000000000052' where id = pg_temp.k('i');
   select is(array_length(string_to_array(pg_temp.trail(), ' '), 1), 9, 'control: with the trigger off a new cost and supplier leave no record');
   -- THE PERMISSION ITSELF, on one's own service.
   reset role;
   delete from public.user_permission_grants where user_id = '23800000-0000-0000-0000-000000000011';
   set local role authenticated;
   select throws_ok($$ update public.booking_items set supplier_id = '23800000-0000-0000-0000-000000000051' where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'the person who sells the service does not choose its supplier without the permission');
   select throws_ok($$ update public.booking_items set supplier_id = null where id = pg_temp.k('i') $$, '42501', 'permission denied: ASSIGN_SUPPLIER', 'nor takes one away');
   select lives_ok($$ update public.booking_items set cost_amount = 6, supplier_id = supplier_id where id = pg_temp.k('i') $$, 'the cost is another permission: a save that leaves the supplier as it is still works');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select lives_ok($$ update public.booking_items set supplier_id = null where id = pg_temp.k('i') $$, 'the system itself, with nobody signed in, is not asked');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 05758e53d253cbbd32fe4690cbc73f09abfde8f3.

10. Check whether `supabase/tests/239_trip_packages_test.sql` contains `-- Trip packages: a price list the agency writes once and uses on many quotations (20261227160000).`; if so record Already Applied when its Git blob is b26aecbd5ec799a95bc19f56d698d3c77c1e57e3, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 239: trip packages), and change nothing else:

   ```text
   -- Trip packages: a price list the agency writes once and uses on many quotations (20261227160000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
   --
   -- THE FIXTURE. One company with a branch: `boss` is its CEO and may write packages, `emp` is an employee and may
   -- only use them, `fin` is a finance manager. A rival company has one owner, `riv`. Economy Umrah has a price cap
   -- of 20,000 EGP this season. now() is one value inside this one transaction, so a screen that was opened
   -- earlier is written as a different time, not as an older save.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(76);

   insert into auth.users (id, email) values ('23900000-0000-0000-0000-0000000000a1','boss@q239.test'), ('23900000-0000-0000-0000-0000000000a2','emp@q239.test'), ('23900000-0000-0000-0000-0000000000a4','riv@q239.test'), ('23900000-0000-0000-0000-0000000000a5','fin@q239.test');
   insert into public.tenants (id, name, slug, status) values
     ('23900000-0000-0000-0000-000000000001','Q239 Travel','q239-travel','active'), ('23900000-0000-0000-0000-000000000002','Q239 Rival','q239-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['23900000-0000-0000-0000-000000000001'::uuid,'23900000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('23900000-0000-0000-0000-00000000000a','23900000-0000-0000-0000-000000000001','Cairo','q239-cairo'), ('23900000-0000-0000-0000-00000000000b','23900000-0000-0000-0000-000000000002','Rival','q239-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('23900000-0000-0000-0000-0000000000c1','23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-00000000000a','sales','Sales'), ('23900000-0000-0000-0000-0000000000c2','23900000-0000-0000-0000-000000000002','23900000-0000-0000-0000-00000000000b','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('23900000-0000-0000-0000-000000000011','23900000-0000-0000-0000-000000000001','Boss','boss@q239.test',true,'23900000-0000-0000-0000-0000000000a1'),
     ('23900000-0000-0000-0000-000000000012','23900000-0000-0000-0000-000000000001','Emp','emp@q239.test',true,'23900000-0000-0000-0000-0000000000a2'),
     ('23900000-0000-0000-0000-000000000014','23900000-0000-0000-0000-000000000002','Riv','riv@q239.test',true,'23900000-0000-0000-0000-0000000000a4'),
     ('23900000-0000-0000-0000-000000000015','23900000-0000-0000-0000-000000000001','Fin','fin@q239.test',true,'23900000-0000-0000-0000-0000000000a5');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when '23900000-0000-0000-0000-000000000001' then '23900000-0000-0000-0000-00000000000a'::uuid else '23900000-0000-0000-0000-00000000000b' end,
          case tenant_id when '23900000-0000-0000-0000-000000000001' then '23900000-0000-0000-0000-0000000000c1'::uuid else '23900000-0000-0000-0000-0000000000c2' end, true
   from public.users where tenant_id in ('23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-000000000002');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in ('23900000-0000-0000-0000-000000000001','23900000-0000-0000-0000-000000000002');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('23900000-0000-0000-0000-0000000000d1','23900000-0000-0000-0000-000000000001','person','Buyer','23900000-0000-0000-0000-00000000000a'), ('23900000-0000-0000-0000-0000000000d2','23900000-0000-0000-0000-000000000002','person','Rival Buyer','23900000-0000-0000-0000-00000000000b');
   insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code,
     season_label, valid_from, valid_to, cap_amount, source_reference)
   select '23900000-0000-0000-0000-000000000001', 'umrah', 'economy', 'EGP', 'Q239', d - 30, d + 30, 20000, 'fixture'
   from (select (now() at time zone 'Africa/Cairo')::date as d) x;

   create temp table k (name text primary key, id uuid not null);
   grant select, insert on k to authenticated;
   create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
   -- A new package named p with these lines, saved by whoever is signed in.
   create function pg_temp.save(p text, p_lines jsonb, p_currency text default 'EGP') returns uuid language sql as $$
     select app.save_trip_package(null, p, 5, p_currency, true, p_lines) $$;
   create function pg_temp.line(p_service text, p_price text) returns jsonb language sql as $$
     select jsonb_build_array(jsonb_build_object('service_type_code', p_service, 'price_per_person', p_price)) $$;
   -- What a screen that shows the package now would send back with it.
   create function pg_temp.seen(p text) returns timestamptz language sql as $$ select updated_at from public.trip_packages where id = pg_temp.k(p) $$;
   create function pg_temp.items(p text) returns text language sql as $$
     select coalesce(string_agg(service_type_code || ' ' || trim_scale(quantity) || ' x ' || trim_scale(unit_price)
       || coalesce(' ' || description, '') || coalesce(' [' || program_category_code || ']', ''), ', '
       order by service_type_code), '') from public.quotation_items where quotation_id = pg_temp.k(p) $$;
   create function pg_temp.lines(p text) returns text language sql as $$
     select coalesce(string_agg(sort_order || ' ' || service_type_code || ' ' || trim_scale(price_per_person), ', '
       order by sort_order), '') from public.trip_package_lines where package_id = pg_temp.k(p) $$;

   -- WRITING ONE.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   insert into k select 'umrah', app.save_trip_package(null, '  Umrah economy  ', 5, 'EGP', true, '[{"service_type_code":"umrah","program_category_code":"economy","description":" Umrah programme ","price_per_person":"15000"},
       {"service_type_code":"hotel","description":"Four nights near the Haram","price_per_person":2500.5},
       {"service_type_code":"visa","program_category_code":"","description":"  ","price_per_person":"0"}]'::jsonb);
   select results_eq($$ select name, nights, currency_code, is_active, created_by from public.trip_packages where id = pg_temp.k('umrah') $$,
     $$ values ('Umrah economy'::text, 5, 'EGP'::text, true, '23900000-0000-0000-0000-000000000011'::uuid) $$,
     'the CEO saves a package: its name is trimmed and it names who made it');
   select is(pg_temp.lines('umrah'), '1 umrah 15000, 2 hotel 2500.5, 3 visa 0', 'its lines keep their order and prices, a free line included');
   select results_eq($$ select description, program_category_code from public.trip_package_lines where package_id = pg_temp.k('umrah') order by sort_order $$,
     $$ values ('Umrah programme'::text, 'economy'::text), ('Four nights near the Haram', null), (null, null) $$,
     'an empty description or category is stored as none');
   select throws_ok($q$select app.save_trip_package(null, 'umrah ECONOMY', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '23505', $m$duplicate key value violates unique constraint "trip_packages_active_name_key"$m$, $w$a second press on Save, or a second package of the same name, is refused$w$);
   select app.save_trip_package(null, 'Umrah economy', 5, 'EGP', false, pg_temp.line('hotel','10'), null);
   select is((select count(*)::int from public.trip_packages where lower(name) = 'umrah economy'), 2, 'a retired one may keep the name of the active one');
   -- THE HISTORY.
   reset role;
   select results_eq($$ select actor_user_id, previous_state, new_state, payload::text from public.events
     where event_type_code = 'trip_package_saved' and entity_id = pg_temp.k('umrah') $$,
     $$ values ('23900000-0000-0000-0000-000000000011'::uuid, null::text, 'active'::text, '{"lines": 3}'::text) $$,
     'one record says who saved it and how many lines it has, with no price and no name');
   -- WHO MAY.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$permission denied: MANAGE_TENANT_SETTINGS$m$, $w$an employee may not write a package$w$);
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a5","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$permission denied: MANAGE_TENANT_SETTINGS$m$, $w$a finance manager may not write a package$w$);
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal1"}',true);
   set local role authenticated;
   select throws_ok($q$select app.save_trip_package(null, 'Mine', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '42501', $m$multi-factor authentication required for this role$m$, $w$the CEO without the second factor may not write a package$w$);
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   select is((select count(*)::int from public.trip_packages), 2, 'an employee reads the packages of the company');
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$insert into public.trip_packages (tenant_id, name, nights, currency_code) values ('23900000-0000-0000-0000-000000000001','X',1,'EGP')$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: insert$w$);
   select throws_ok($q$update public.trip_packages set tenant_id = tenant_id$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: update$w$);
   select throws_ok($q$delete from public.trip_packages$q$, '42501', $m$permission denied for table trip_packages$m$, $w$nobody writes trip_packages past the function: delete$w$);
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$insert into public.trip_package_lines (tenant_id, package_id, sort_order, service_type_code, price_per_person) select '23900000-0000-0000-0000-000000000001', pg_temp.k('umrah'), 9, 'hotel', 1$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: insert$w$);
   select throws_ok($q$update public.trip_package_lines set tenant_id = tenant_id$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: update$w$);
   select throws_ok($q$delete from public.trip_package_lines$q$, '42501', $m$permission denied for table trip_package_lines$m$, $w$nobody writes trip_package_lines past the function: delete$w$);
   select is((select count(*)::int from unnest(array['app.save_trip_package(uuid,text,integer,text,boolean,jsonb,timestamptz)',
       'public.save_trip_package(uuid,text,integer,text,boolean,jsonb,timestamptz)', 'app.add_package_to_quotation(uuid,uuid,integer,integer,timestamptz)',
       'public.add_package_to_quotation(uuid,uuid,integer,integer,timestamptz)']) f where has_function_privilege('anon', f, 'execute')
       or not has_function_privilege('authenticated', f, 'execute')), 0, 'a signed-out visitor may call none of the four, a member all of them');
   select is((select bool_or(prosecdef) from pg_proc where proname = 'add_package_to_quotation'), false, 'putting a package on a quotation runs with the caller''s own rights, so the row rules still decide which one');
   -- WHAT IS TYPED.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.save_trip_package(null, '   ', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: a blank name$w$);
   select throws_ok($q$select app.save_trip_package(null, null, 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: no name$w$);
   select throws_ok($q$select app.save_trip_package(null, repeat('x',121), 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package needs a name of 1 to 120 characters$m$, $w$refused: a name of 121 characters$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', -1, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: minus one night$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 121, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: 121 nights$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', null, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$nights must be between 0 and 120$m$, $w$refused: no nights$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', null, pg_temp.line('hotel','10'), null)$q$, '22023', $m$a package is either active or retired$m$, $w$refused: neither active nor retired$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'XXX', true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$unknown currency$m$, $w$refused: an unknown currency$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, null, true, pg_temp.line('hotel','10'), null)$q$, '22023', $m$unknown currency$m$, $w$refused: no currency$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, null, null)$q$, '22023', $m$the package lines must be a list$m$, $w$refused: no list of lines$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '{}'::jsonb, null)$q$, '22023', $m$the package lines must be a list$m$, $w$refused: an object for a list$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '[]'::jsonb, null)$q$, '22023', $m$a package has 1 to 30 lines$m$, $w$refused: no line$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, (select jsonb_agg(pg_temp.line('hotel','1') -> 0) from generate_series(1,31)), null)$q$, '22023', $m$a package has 1 to 30 lines$m$, $w$refused: 31 lines$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, '[7]'::jsonb, null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a number for a line$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('','1'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a line without a service$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','-1'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price below zero$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','NaN'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price that is not a number$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel','1.00001'), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a price of five decimals, never rounded in silence$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('hotel',null), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a line without a price$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, jsonb_build_array(jsonb_build_object('service_type_code','hotel','price_per_person','1','description',repeat('x',501))), null)$q$, '22023', $m$each line needs a service, a price of zero or more and a description of at most 500 characters$m$, $w$refused: a description of 501 characters$w$);
   select throws_ok($q$select app.save_trip_package(null, 'Bad', 5, 'EGP', true, pg_temp.line('no_such_service','1'), null)$q$, '23514', null, 'refused: a service that is not in the catalogue');
   select is((select count(*)::int from public.trip_packages where name = 'Bad'), 0, 'and none of the refused ones left a package behind');
   insert into k select 'big', app.save_trip_package(null, repeat('n',120), 120, 'USD', true, (select jsonb_agg(pg_temp.line('hotel','1') -> 0) from generate_series(1,30)));
   insert into k select 'eight', app.save_trip_package(null, 'Eight lines', 3, 'EGP', true, (select jsonb_agg(pg_temp.line('hotel', n::text) -> 0 order by n) from generate_series(1,8) n));
   select is((select count(*)::int from public.trip_package_lines where package_id = pg_temp.k('big')), 30, 'the largest package allowed is saved whole');
   -- USING ONE.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   insert into k select 'q', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   select is(app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah')), 3, 'an employee puts the package on a draft for four travellers: three lines');
   select is(pg_temp.items('q'), 'hotel 4 x 2500.5 Four nights near the Haram, umrah 4 x 15000 Umrah programme [economy], visa 4 x 0', 'each line is one price per person times the travellers');
   select is((select trim_scale(total_amount)::text from public.quotations where id = pg_temp.k('q')), '70002', 'and the quotation total follows');
   insert into k select 'qo', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   select app.add_package_to_quotation(pg_temp.k('qo'), pg_temp.k('eight'), 1, 0, pg_temp.seen('eight'));
   select is((select string_agg(trim_scale(unit_price)::text, ',' order by created_at, id) from public.quotation_items where quotation_id = pg_temp.k('qo')),
     '1,2,3,4,5,6,7,8', 'eight lines added in one press are read back in the order of the package');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, 'P0001', $m$the quotation was changed since you opened it$m$, $w$a second press on the button adds nothing$w$);
   select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 3, 'the lines are still three');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, null, pg_temp.seen('umrah'))$q$, 'P0001', $m$the quotation was changed since you opened it$m$, $w$a caller that does not say what it saw is refused$w$);
   select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 1, 3, pg_temp.seen('umrah'));
   select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 6, 'someone who saw the three lines may add the package again on purpose');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 0, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: 0 travellers$w$);
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 1000, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: 1000 travellers$w$);
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), null, 6, pg_temp.seen('umrah'))$q$, '22023', $m$travellers must be between 1 and 999$m$, $w$refused: null travellers$w$);
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 6, pg_temp.seen('umrah') - interval '1 minute')$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$a package whose prices changed after the screen was opened is not added$w$);
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('umrah'), 4, 6, null)$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$nor by a caller that does not say which prices it saw$w$);
   select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q')), 6, 'and neither left a line');
   -- WHAT STATE.
   insert into k select 'usd', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'USD');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('usd'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '22023', $m$the package is priced in EGP and the quotation is in USD$m$, $w$a package never changes its currency by itself$w$);
   insert into k values ('nothing', '23900000-0000-0000-0000-000000000099');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q'), pg_temp.k('nothing'), 4, 6, pg_temp.seen('nothing'))$q$, '42501', $m$the package is not in your tenant$m$, $w$no package chosen is refused$w$);
   insert into k select 'sent', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   select app.add_package_to_quotation(pg_temp.k('sent'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'));
   select app.advance_quotation(pg_temp.k('sent'), 'sent');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('sent'), pg_temp.k('umrah'), 4, 3, pg_temp.seen('umrah'))$q$, 'P0001', 'items can only be added to a draft quotation (status: sent)', 'a quotation the customer already has takes no package');
   -- CHANGING ONE.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 6, 'EGP', true, pg_temp.line('umrah','19000') || pg_temp.line('hotel','3000'),
     (select updated_at from public.trip_packages where id = pg_temp.k('umrah')));
   select is(pg_temp.lines('umrah'), '1 umrah 19000, 2 hotel 3000', 'a saved change replaces the lines');
   select is((select count(*)::int from public.quotation_items where quotation_id = pg_temp.k('q') and unit_price in (15000, 2500.5)), 4, 'the quotations that already used it keep the prices the customer was given');
   select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 5, 'EGP', true, pg_temp.line('hotel','10'), now() - interval '1 minute')$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$a change from a screen opened earlier is refused$w$);
   select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Umrah economy', 5, 'EGP', true, pg_temp.line('hotel','10'), null)$q$, 'P0001', $m$the package was changed since you opened it$m$, $w$and so is one that does not say what it saw$w$);
   select is(pg_temp.lines('umrah'), '1 umrah 19000, 2 hotel 3000', 'neither changed a line');
   -- ALL OR NOTHING. The first line is fine and the Umrah line has no category while a price cap is in force.
   insert into k select 'mixed', pg_temp.save('Mixed', pg_temp.line('hotel','10') || pg_temp.line('umrah','10'));
   insert into k select 'dear', pg_temp.save('Dear', jsonb_build_array(jsonb_build_object('service_type_code','umrah','program_category_code','economy','price_per_person','20001')));
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   insert into k select 'q2', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('mixed'), 4, 0, pg_temp.seen('mixed'))$q$, '23514', 'a umrah line needs a pilgrimage category: a price cap is set for this season', 'a package cannot go round the season''s category rule');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('dear'), 4, 0, pg_temp.seen('dear'))$q$, '23514', null, 'nor round the season''s price cap');
   select is(pg_temp.items('q2'), '', 'and a refused package leaves no line at all, the good one included');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.catalog_values set is_active = false where code = 'insurance';
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select pg_temp.save('Old service', pg_temp.line('insurance','10'))$q$, '23514', null, 'a service the platform has switched off cannot enter a package');
   -- RETIRING ONE.
   select app.save_trip_package(pg_temp.k('mixed'), 'Mixed', 5, 'EGP', false, pg_temp.line('hotel','10'), (select updated_at from public.trip_packages where id = pg_temp.k('mixed')));
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('mixed'), 4, 0, pg_temp.seen('mixed'))$q$, 'P0001', 'the package is retired', 'a retired package cannot be used');
   reset role;
   select results_eq($$ select previous_state, new_state from public.events where event_type_code = 'trip_package_saved'
     and entity_id = pg_temp.k('mixed') order by seq $$, $$ values (null::text, 'active'::text), ('active', 'retired') $$, 'the history shows it was retired');
   -- THE RIVAL COMPANY.
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
   set local role authenticated;
   select is((select count(*)::int from public.trip_packages) + (select count(*)::int from public.trip_package_lines), 0, 'the rival reads no package and no line');
   select throws_ok($q$select app.save_trip_package(pg_temp.k('umrah'), 'Taken', 5, 'EGP', true, pg_temp.line('hotel','10'), now())$q$, '42501', $m$the package is not in your tenant$m$, $w$the rival cannot save over it$w$);
   insert into k select 'rq', app.create_quotation(p_customer_id => '23900000-0000-0000-0000-0000000000d2', p_currency_code => 'EGP');
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('rq'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '42501', $m$the package is not in your tenant$m$, $w$the rival cannot use it on their own quotation$w$);
   select throws_ok($q$select app.add_package_to_quotation(pg_temp.k('q2'), pg_temp.k('umrah'), 4, 0, pg_temp.seen('umrah'))$q$, '42501', $m$quotation is not in your tenant$m$, $w$nor put anything on ours$w$);
   select lives_ok($q$select pg_temp.save('Umrah economy', pg_temp.line('hotel','1'))$q$, 'two companies may use the same name');
   reset role;
   select set_config('request.jwt.claims','{"sub":"23900000-0000-0000-0000-0000000000a1","aal":"aal2"}',true);
   set local role authenticated;
   select is((select count(*)::int from public.trip_packages where tenant_id <> '23900000-0000-0000-0000-000000000001'), 0, 'and neither sees the other''s');
   -- A COMPANY WHOSE SUBSCRIPTION ENDED.
   reset role;
   update public.subscriptions set subscription_status_code = 'expired' where tenant_id = '23900000-0000-0000-0000-000000000001';
   set local role authenticated;
   select throws_ok($q$select pg_temp.save('Too late', pg_temp.line('hotel','10'))$q$, '42501', null, 'a company whose subscription ended saves no package');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is b26aecbd5ec799a95bc19f56d698d3c77c1e57e3.

11. Check whether `supabase/tests/240_customer_trip_link_test.sql` contains `-- A customer opens the trip by a private link, without signing in (20261227170000).`; if so record Already Applied when its Git blob is 6b81b6705a68983738fbc71c9fd3dee13a66d45c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 240: the trip link and what a visitor may run), and change nothing else:

   ```text
   -- A customer opens the trip by a private link, without signing in (20261227170000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS OBSERVABILITY PRIVILEGE
   --
   -- THE FIXTURE. One company with a branch. `emp` and `oth` are employees, `fin` is a finance manager and holds no right to
   -- share; `far` is an employee of a second branch, Aswan, and cannot open the trip; a rival company has one member, its owner `riv`. The trip is planted with every value that must never leave the
   -- staff area (LEAK in each), so one search over the whole answer finds a leak wherever it is.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(99);

   insert into auth.users (id, email) values ('24000000-0000-0000-0000-0000000000a1','emp@q240.test'), ('24000000-0000-0000-0000-0000000000a2','oth@q240.test'),
     ('24000000-0000-0000-0000-0000000000a3','fin@q240.test'), ('24000000-0000-0000-0000-0000000000a4','riv@q240.test');
   insert into public.tenants (id, name, slug, status) values
     ('24000000-0000-0000-0000-000000000001','Q240 Travel','q240-travel','active'), ('24000000-0000-0000-0000-000000000002','Q240 Rival','q240-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24000000-0000-0000-0000-000000000001'::uuid,'24000000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('24000000-0000-0000-0000-00000000000a','24000000-0000-0000-0000-000000000001','Cairo','q240-cairo'), ('24000000-0000-0000-0000-00000000000b','24000000-0000-0000-0000-000000000002','Rival','q240-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24000000-0000-0000-0000-0000000000c1','24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-00000000000a','sales','Sales'), ('24000000-0000-0000-0000-0000000000c2','24000000-0000-0000-0000-000000000002','24000000-0000-0000-0000-00000000000b','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('24000000-0000-0000-0000-000000000011','24000000-0000-0000-0000-000000000001','Emp','emp@q240.test',true,'24000000-0000-0000-0000-0000000000a1'),
     ('24000000-0000-0000-0000-000000000012','24000000-0000-0000-0000-000000000001','Oth','oth@q240.test',true,'24000000-0000-0000-0000-0000000000a2'),
     ('24000000-0000-0000-0000-000000000013','24000000-0000-0000-0000-000000000001','Fin','fin@q240.test',true,'24000000-0000-0000-0000-0000000000a3'),
     ('24000000-0000-0000-0000-000000000014','24000000-0000-0000-0000-000000000002','Riv','riv@q240.test',true,'24000000-0000-0000-0000-0000000000a4');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when '24000000-0000-0000-0000-000000000001' then '24000000-0000-0000-0000-00000000000a'::uuid else '24000000-0000-0000-0000-00000000000b' end,
          case tenant_id when '24000000-0000-0000-0000-000000000001' then '24000000-0000-0000-0000-0000000000c1'::uuid else '24000000-0000-0000-0000-0000000000c2' end, true
   from public.users where tenant_id in ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000002');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Fin' then 'finance_manager' when 'Riv' then 'owner' else 'employee' end
   where u.tenant_id in ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000002');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
   values ('24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-000000000001','person','Buyer','24000000-0000-0000-0000-00000000000a');

   create temp table k (name text primary key, id uuid not null);
   create temp table codes (name text primary key, code text);
   grant select, insert on k, codes to authenticated;
   grant select on k, codes to anon;
   create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
   create function pg_temp.c(p text) returns text language sql as $$ select code from codes where name = p $$;
   create function pg_temp.today() returns date language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;
   create function pg_temp.be(p text) returns void language sql security definer as $$
     select set_config('request.jwt.claims', case p when 'nobody' then '{"role":"anon"}' else
       json_build_object('sub', (select id from auth.users where email = p || '@q240.test'), 'aal', 'aal2')::text end, true) $$;
   create function pg_temp.trail() returns text language sql as $$
     select coalesce(string_agg(event_type_code, ' ' order by seq), '') from public.events
     where entity_type = 'booking' and entity_id = (select id from k where name = 'b') and event_type_code like 'trip_link%' $$;

   select pg_temp.be('emp');
   set local role authenticated;
   insert into k select 'b', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'LEAK title',
     p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
     p_travel_start_date => pg_temp.today() + 10, p_travel_end_date => pg_temp.today() + 15, p_destination_country_code => 'TR',
     p_destination_city => 'Istanbul', p_booking_reference => 'LEAKREF');
   insert into k select 'air', app.create_booking_item(pg_temp.k('b'), 'flight_ticket', 'EGP', p_selling_amount => 98765);
   insert into k select 'bed', app.create_booking_item(pg_temp.k('b'), 'hotel', 'EGP', p_selling_amount => 98765);
   insert into k select 'off', app.create_booking_item(pg_temp.k('b'), 'insurance', 'EGP', p_selling_amount => 98765);
   insert into k select 'past', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'Past',
     p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
     p_travel_start_date => pg_temp.today() - 10, p_travel_end_date => pg_temp.today() - 5);
   reset role;

   -- The planting is done past the doors, with their triggers off: this file tests what the link shows, not how it got there.
   set local session_replication_role = replica;
   insert into public.passengers (id, tenant_id, first_name, family_name, full_name, passenger_type_code, customer_id, branch_id, passport_number, passport_expiry_date) values
     ('24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-000000000001','LEAKone','LEAKfam','LEAKone LEAKfam','adult','24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-00000000000a','LEAKP1', pg_temp.today() + 900),
     ('24000000-0000-0000-0000-0000000000f2','24000000-0000-0000-0000-000000000001','LEAKtwo','LEAKfam','LEAKtwo LEAKfam','adult','24000000-0000-0000-0000-0000000000d1','24000000-0000-0000-0000-00000000000a',null,null);
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select '24000000-0000-0000-0000-000000000001', pg_temp.k(i), p::uuid from unnest(array['air','bed']) i,
     unnest(array['24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-0000000000f2']) p;
   insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, arrives_at, booking_reference, ticket_number, is_active)
   select '24000000-0000-0000-0000-000000000001', pg_temp.k('air'), p::uuid, n, 'MS', case n when 1 then '737' when 2 then '738' else '999' end,
     case n when 1 then 'CAI' else 'IST' end, case n when 1 then 'IST' else 'CAI' end, now() + n * interval '10 days', now() + n * interval '10 days' + interval '2 hours', 'LEAKPN', '999-8877665544', n < 3
   from unnest(array['24000000-0000-0000-0000-0000000000f1','24000000-0000-0000-0000-0000000000f2']) p, generate_series(1, 3) n;
   insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, confirmation_number, is_active) values
     ('24000000-0000-0000-0000-000000000001', pg_temp.k('bed'), 'Hagia View', 'Istanbul', 'TR', pg_temp.today() + 10, pg_temp.today() + 15, 'LEAKCONF', true),
     ('24000000-0000-0000-0000-000000000001', pg_temp.k('bed'), 'Old Choice', 'Istanbul', 'TR', pg_temp.today() + 10, pg_temp.today() + 15, 'LEAKCONF', false);
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.k('off');
   update public.booking_items set base_status_code = 'confirmed' where id = pg_temp.k('air');
   set local session_replication_role = origin;

   -- WHO MAY MAKE ONE.
   set local role authenticated;
   select pg_temp.be('fin');
   select throws_ok(format('select app.create_trip_link(%L, null)', pg_temp.k('b')), '42501', null, 'a member without the right cannot make a link');
   select pg_temp.be('riv');
   select throws_ok(format('select app.create_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'another company cannot make a link to this trip');
   select throws_ok(format('select app.store_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...nor through the inner function');
   select pg_temp.be('emp');
   insert into codes select 'one', public.create_trip_link(pg_temp.k('b'));
   select matches(pg_temp.c('one'), '^[0-9a-f]{32}$', 'the maker receives a code of 128 random bits');
   select throws_ok('select code_hash from public.trip_links', '42501', null, 'not even the maker can read the stored hash');
   select is((select count(*)::int from public.trip_links where booking_id = pg_temp.k('b') and created_by = '24000000-0000-0000-0000-000000000011'), 1, 'the maker sees the link, with who made it');
   select pg_temp.be('riv');
   select is((select count(*)::int from public.trip_links), 0, 'another company sees no link');
   reset role;
   select is((select code_hash from public.trip_links where booking_id = pg_temp.k('b')), extensions.digest(pg_temp.c('one'), 'sha256'), 'only the SHA-256 of the code is stored');
   select is((select count(*)::int from public.trip_links l where l::text like '%' || pg_temp.c('one') || '%') + (select count(*)::int from public.events e where e::text like '%' || pg_temp.c('one') || '%'), 0, 'the code itself is in no row and no event');
   select is((select ends_at at time zone 'Africa/Cairo' from public.trip_links where booking_id = pg_temp.k('b')), (pg_temp.today() + 16)::timestamp, 'with no day chosen, the link works through the last day of the trip');

   -- WHAT IT SHOWS.
   select pg_temp.be('nobody');
   set local role anon;
   select is((select array_agg(x order by x) from jsonb_object_keys(public.trip_by_link(pg_temp.c('one'))) x), array['agency','city','country_code','ends_on','passports_missing','services','starts_on'], 'a signed-out visitor receives exactly these fields');
   select is((select array_agg(distinct x order by x) from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s, jsonb_object_keys(s) x), array['confirmed','flights','name','service','stays'], '...and of a service exactly these');
   select is((select array_agg(distinct x order by x) from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].flights[*]') s, jsonb_object_keys(s) x), array['arrives_at','departs_at','destination','flight','origin'], '...of a flight exactly these');
   select is((select array_agg(distinct x order by x) from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].stays[*]') s, jsonb_object_keys(s) x), array['check_in_on','check_out_on','city','country_code','hotel'], '...of a stay exactly these');
   select is((select array_agg(x order by x) from jsonb_object_keys(public.trip_by_link(pg_temp.c('one')) -> 'agency') x), array['email','name','phone'], '...and of the agency exactly these');
   select ok(public.trip_by_link(pg_temp.c('one'))::text !~ 'LEAK|98765|Buyer|8877665544', 'no name, passport, title, price or reference is anywhere in the answer');
   select is(public.trip_by_link(pg_temp.c('one')) ->> 'city', 'Istanbul', 'it says where the trip goes');
   select is((public.trip_by_link(pg_temp.c('one')) ->> 'passports_missing')::int, 1, 'one traveller of two still owes a passport, counted once over two services');
   select is((select string_agg(f ->> 'flight', ' ') from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].flights[*]') f), 'MS737 MS738', 'two travellers on two flights read as two flights in order, and a removed one is gone');
   select is((select string_agg(f ->> 'hotel', ' ') from jsonb_path_query(public.trip_by_link(pg_temp.c('one')), '$.services[*].stays[*]') f), 'Hagia View', 'a removed stay is gone');
   select is((select string_agg((s ->> 'service') || ':' || (s ->> 'confirmed'), ' ') from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s), 'flight_ticket:true hotel:false', 'a cancelled service is not listed, and only a confirmed one says so');

   -- THE ONLY DOOR.
   select is(public.trip_by_link(repeat('0', 32)), null, 'a wrong code gives null');
   select is(public.trip_by_link(upper(pg_temp.c('one')) || ' '), null, 'a changed code gives null');
   select is(public.trip_by_link(null), null, 'no code gives null');
   select throws_ok('select 1 from public.trip_links', '42501', null, 'a signed-out visitor cannot read the links');
   select throws_ok('select 1 from public.bookings', '42501', null, '...nor the bookings');
   select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('b')), '42501', null, '...nor make a link');
   select throws_ok(format('select public.stop_trip_links(%L)', pg_temp.k('b')), '42501', null, '...nor stop one');
   reset role;
   select is((select string_agg(p.oid::regprocedure::text, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
                and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')), 'trip_by_link(text)', 'it is the one ORVION endpoint a signed-out visitor may call');
   select is((select string_agg(p.oid::regprocedure::text, ' ' order by 1) from pg_proc p where p.pronamespace = 'app'::regnamespace
     and has_function_privilege('anon', p.oid, 'execute')), 'app.trip_by_link(text)', 'of everything in app, a signed-out visitor may run the trip link and nothing else');
   select is((select count(*)::int from pg_class c where c.relnamespace in ('app'::regnamespace, 'public'::regnamespace, 'reporting'::regnamespace) and c.relkind in ('r','p','v','m','f')
     and has_table_privilege('anon', c.oid, 'select, insert, update, delete')), 0, 'and reads or writes no table or view of ORVION');
   select is((select provolatile::text from pg_proc where oid = 'public.trip_by_link(text)'::regprocedure), 's', 'opening a trip writes nothing');

   -- A SERVICE'S NAME: the built-in ones are translated by the page; the company's own word is shown as it wrote it.
   create function pg_temp.names() returns text language sql as $$
     select string_agg((s ->> 'service') || ':' || coalesce(s ->> 'name', '-'), ' ') from jsonb_array_elements(public.trip_by_link(pg_temp.c('one')) -> 'services') s $$;
   select is(pg_temp.names(), 'flight_ticket:- hotel:-', 'a built-in service carries no name of its own');
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system) values
     ('24000000-0000-0000-0000-000000000001', 'service_type', 'hotel', 'Where you stay', 1, true, false),
     ('24000000-0000-0000-0000-000000000002', 'service_type', 'flight_ticket', 'Rival word', 1, true, false);
   select is(pg_temp.names(), 'flight_ticket:- hotel:Where you stay', '...a renamed one carries the company''s word, never another company''s');

   -- WHEN IT STOPS WORKING. Each change is made, read as a signed-out visitor, and undone by the raise, so each stands alone.
   create function pg_temp.opens_after(p_change text) returns boolean language plpgsql as $$
   declare v boolean;
   begin
     if p_change <> '' then execute p_change; end if;
     set local role anon;
     v := public.trip_by_link((select code from codes where name = 'one')) is not null;
     raise exception using errcode = 'ZZ240', message = v::text;
   exception when sqlstate 'ZZ240' then return sqlerrm::boolean;
   end $$;
   select ok(pg_temp.opens_after(''), 'the link works before any of these');
   select ok(not pg_temp.opens_after('update public.trip_links set ends_at = now()'), 'an ended link gives null');
   set local session_replication_role = replica;
   select ok(not pg_temp.opens_after(format('update public.bookings set booking_status_code = ''cancelled'' where id = %L', pg_temp.k('b'))), 'a cancelled trip gives null');
   select ok(not pg_temp.opens_after(format('update public.bookings set is_archived = true where id = %L', pg_temp.k('b'))), 'an archived trip gives null');
   select ok(not pg_temp.opens_after($c$update public.tenants set status = 'disabled' where id = '24000000-0000-0000-0000-000000000001'$c$), 'a disabled company gives null');
   select ok(not pg_temp.opens_after($c$insert into public.tenant_features (tenant_id, permission_id, is_enabled) select '24000000-0000-0000-0000-000000000001', id, false from public.permissions where key = 'SHARE_TRIP_LINK'$c$), 'a company that switches the feature off closes its links');
   set local session_replication_role = origin;

   -- A COLLEAGUE WHO CANNOT OPEN THE BOOKING. Two of these functions run above the row rules, and any member may call them.
   insert into auth.users (id, email) values ('24000000-0000-0000-0000-0000000000a5','far@q240.test');
   insert into public.branches (id, tenant_id, name, slug) values ('24000000-0000-0000-0000-0000000000aa','24000000-0000-0000-0000-000000000001','Aswan','q240-aswan');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24000000-0000-0000-0000-0000000000c5','24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-0000000000aa','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('24000000-0000-0000-0000-000000000015','24000000-0000-0000-0000-000000000001','Far','far@q240.test',true,'24000000-0000-0000-0000-0000000000a5');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000015','24000000-0000-0000-0000-0000000000aa','24000000-0000-0000-0000-0000000000c5',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '24000000-0000-0000-0000-000000000001','24000000-0000-0000-0000-000000000015', id, 'tenant' from public.roles where code = 'employee';
   select pg_temp.be('far');
   set local role authenticated;
   select ok(app.has_permission('SHARE_TRIP_LINK') and not exists (select 1 from public.bookings where id = pg_temp.k('b')),
     'POSITIVE CONTROL: a colleague of another branch may share trips, and cannot open this one');
   select throws_ok(format('select app.store_trip_link(%L, null)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'so the inner function makes no link to it');
   select throws_ok(format('select app.end_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and stops none');
   select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and the ordinary door makes none');
   select throws_ok(format('select public.stop_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...and stops none');
   reset role;
   select ok(pg_temp.opens_after(''), 'the link still opens after all of them');
   select ok(not has_function_privilege('authenticated', 'app.booking_in_caller_scope(uuid)', 'execute')
     and not has_function_privilege('authenticated', 'app.stop_trip_links_of_reassigned_booking()', 'execute')
     and not has_function_privilege('authenticated', 'app.stop_trip_links_of_switched_feature()', 'execute'), 'the check and the two triggers are no one''s to call');
   -- app.booking_in_caller_scope repeats this rule. When this test fails, change the function with the rule, then the number here.
   select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.bookings'::regclass and polname = 'scope_isolation'),
     'fed5ba973cd78811ac7ee74221bdb190', 'the bookings rule is the one the links repeat');
   select is((select count(*)::int from pg_policy where polrelid = 'public.bookings'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a booking');

   -- STOPPING, AND THE LIMITS OF A LINK.
   select pg_temp.be('emp');
   set local role authenticated;
   insert into codes select 'two', public.create_trip_link(pg_temp.k('b'), pg_temp.today());
   select isnt(pg_temp.c('two'), pg_temp.c('one'), 'a second link has its own code');
   select throws_ok(format('select app.create_trip_link(%L, %L)', pg_temp.k('b'), pg_temp.today() - 1), '22023', 'the link must end between today and one year from today', 'a link cannot end yesterday');
   select throws_ok(format('select app.create_trip_link(%L, %L)', pg_temp.k('b'), pg_temp.today() + 367), '22023', 'the link must end between today and one year from today', '...nor after more than a year');
   insert into codes select 'past', public.create_trip_link(pg_temp.k('past'));
   select is((select (ends_at at time zone 'Africa/Cairo')::date from public.trip_links where booking_id = pg_temp.k('past')), pg_temp.today() + 31, 'a trip with no day ahead gives a link of 30 days');
   select pg_temp.be('fin');
   select throws_ok(format('select app.stop_trip_links(%L)', pg_temp.k('b')), '42501', null, 'a member without the right cannot stop the links');
   select pg_temp.be('riv');
   select throws_ok(format('select app.stop_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', 'another company cannot stop them');
   select throws_ok(format('select app.end_trip_links(%L)', pg_temp.k('b')), 'P0001', 'booking is not in your tenant', '...nor through the inner function');
   -- A link in the wrong hands must be stoppable whatever the company has paid, as a member's access is (test 35).
   reset role;
   update public.subscriptions set subscription_status_code = 'expired' where tenant_id = '24000000-0000-0000-0000-000000000001';
   select pg_temp.be('emp');
   set local role authenticated;
   select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('past')), '42501', null, 'a company whose subscription ended makes no link');
   select lives_ok(format('select public.stop_trip_links(%L)', pg_temp.k('past')), '...but can still stop one');
   select is((select count(*)::int from public.trip_links where booking_id = pg_temp.k('past') and stopped_at is null), 0, '...and it is stopped');
   reset role;
   update public.subscriptions set subscription_status_code = 'active' where tenant_id = '24000000-0000-0000-0000-000000000001';
   set local role authenticated;
   select pg_temp.be('emp');
   select is(public.stop_trip_links(pg_temp.k('b')), 2, 'one press stops every link of the trip');
   select is(public.stop_trip_links(pg_temp.k('b')), 0, 'a second press finds nothing to stop');
   insert into k select 'over', app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => 'Over',
     p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1');
   reset role;
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.k('over');
   set local role authenticated;
   select throws_ok(format('select public.create_trip_link(%L)', pg_temp.k('over')), '22023', 'a cancelled booking cannot be shared', 'a cancelled trip gets no link');
   reset role;
   select ok(not pg_temp.opens_after(''), 'a stopped link gives null');
   select is(pg_temp.trail(), 'trip_link_created trip_link_created trip_links_stopped', 'the history says who made and who stopped, once each');

   -- THE LINK BELONGS TO ITS CUSTOMER.
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id)
   values ('24000000-0000-0000-0000-0000000000d2','24000000-0000-0000-0000-000000000001','person','Second Buyer','24000000-0000-0000-0000-00000000000a');
   create function pg_temp.live(p text) returns int language sql as $$
     select count(*)::int from public.trip_links where booking_id = pg_temp.k(p) and stopped_at is null and ends_at > now() $$;
   create function pg_temp.stops(p text) returns text language sql as $$
     select coalesce(string_agg((payload ->> 'links') || ' ' || coalesce(payload ->> 'because', 'by hand'), ', ' order by seq), '') from public.events
     where event_type_code = 'trip_links_stopped' and entity_id = pg_temp.k(p) $$;
   select pg_temp.be('emp');
   set local role authenticated;
   insert into k select n, app.create_booking(p_customer_id => '24000000-0000-0000-0000-0000000000d1', p_title => n,
     p_branch_id => '24000000-0000-0000-0000-00000000000a', p_department_id => '24000000-0000-0000-0000-0000000000c1',
     p_travel_start_date => pg_temp.today() + 10, p_travel_end_date => pg_temp.today() + 15) from unnest(array['moved','calm']) n;
   insert into codes select 'moved' || n, public.create_trip_link(pg_temp.k('moved')) from generate_series(1, 2) n;
   insert into codes select 'calm', public.create_trip_link(pg_temp.k('calm'));
   reset role;
   update public.bookings set customer_id = customer_id, title = 'Same customer' where id = pg_temp.k('moved');
   select is(pg_temp.live('moved'), 2, 'a save that keeps the customer keeps the links');
   update public.bookings set customer_id = '24000000-0000-0000-0000-0000000000d2' where id = pg_temp.k('moved');
   select is(pg_temp.live('moved'), 0, 'a booking that passes to another customer stops every link the first one was given');
   select is(public.trip_by_link(pg_temp.c('moved1')), null, '...and the first customer''s address is closed');
   select is(pg_temp.stops('moved'), '2 customer_changed', '...with one record that says how many and why');
   select is(pg_temp.live('calm'), 1, '...and no other booking''s link is touched');
   set local role authenticated;
   insert into codes select 'moved3', public.create_trip_link(pg_temp.k('moved'));
   reset role;
   select isnt(public.trip_by_link(pg_temp.c('moved3')), null, 'the new customer can be given a link of their own');

   -- THE COMPANY'S SWITCH, OFF AND ON AGAIN.
   create function pg_temp.switch(p boolean) returns void language sql as $$
     insert into public.tenant_features (tenant_id, permission_id, is_enabled)
     select '24000000-0000-0000-0000-000000000001', id, p from public.permissions where key = 'SHARE_TRIP_LINK'
     on conflict (tenant_id, permission_id) do update set is_enabled = excluded.is_enabled $$;
   select pg_temp.switch(true);
   select is(pg_temp.live('calm'), 1, 'writing "on" where it was on already stops nothing');
   insert into public.tenant_features (tenant_id, permission_id, is_enabled)
   select '24000000-0000-0000-0000-000000000001', id, false from public.permissions where key = 'CREATE_QUOTATION';
   select is(pg_temp.live('calm'), 1, 'nor does switching another feature off');
   select pg_temp.switch(false);
   select is(pg_temp.stops('calm') || ' / ' || pg_temp.stops('moved'), '1 feature_switched / 2 customer_changed, 1 feature_switched', 'switching it off stops every link of the company, with one record for each booking');
   -- Two real sessions, a link held open across both changes, are measured outside this file.
   select throws_ok($$ insert into public.trip_links (tenant_id, booking_id, code_hash, ends_at)
   select tenant_id, id, extensions.digest('late', 'sha256'), now() + interval '5 days' from public.bookings where id = pg_temp.k('calm') $$, '42501', 'the company has switched trip links off', 'while it is off no link is saved, whatever writes it');
   -- Every write that relies on reading what another session has just saved refuses to run on an older picture. The refusals
   -- themselves need transactions of their own, and are measured outside this file.
   select is((select string_agg(p.proname, ' ' order by p.proname) from pg_proc p where p.pronamespace = 'app'::regnamespace and p.prosrc like '%app.refuse_older_picture()%'),
     'guard_trip_link_booking_state stop_trip_links_of_reassigned_booking stop_trip_links_of_switched_feature', 'saving a link, passing a booking on and switching the feature off are the three');
   select pg_temp.switch(true);
   select is(pg_temp.live('calm') + pg_temp.live('moved'), 0, 'switching it on again brings no old link back');
   select is(public.trip_by_link(pg_temp.c('calm')), null, '...and the old address stays closed');
   select pg_temp.be('emp');
   set local role authenticated;
   insert into codes select 'calm2', public.create_trip_link(pg_temp.k('calm'));
   reset role;
   select isnt(public.trip_by_link(pg_temp.c('calm2')), null, '...while a new link works');

   -- THE NUMBER A MESSAGE GOES TO. Only one that is this customer's alone, and only for a person who may read the customer.
   -- The same examples as apps/web/src/lib/whatsapp.test.ts: the app and the database must read a typed number the same way.
   select is((select string_agg(v || ' = ' || coalesce(app.whatsapp_number(v), 'none'), '; ' order by n) from unnest(array[
       '+20 100 123 4567', '00201001234567', '01001234567', '010-0123-4567', '966501234567', '+44 7700 900123', '(+20) 100 123 4567',
       '', 'call the office', '0225551234', '12345', '+0100123456', '1234567890123456', chr(65279) || '+01001234567']) with ordinality t(v, n)) || '; ' || coalesce(app.whatsapp_number(null), 'none'),
     '+20 100 123 4567 = 201001234567; 00201001234567 = 201001234567; 01001234567 = 201001234567; 010-0123-4567 = 201001234567; 966501234567 = 966501234567; '
     || '+44 7700 900123 = 447700900123; (+20) 100 123 4567 = 201001234567;  = none; call the office = none; 0225551234 = none; 12345 = none; +0100123456 = none; 1234567890123456 = none; ' || chr(65279) || '+01001234567 = none; none',
     'a typed number is read as the app reads it');
   create function pg_temp.contact(p_customer text, p_type text, p_value text, p_main boolean default false) returns void language sql as $$
     delete from public.customer_contact_methods where customer_id = ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid and contact_method_type_code = p_type and (p_value is null or is_primary = p_main);
     insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value, is_primary)
     select '24000000-0000-0000-0000-000000000001', ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid, p_type, p_value, p_main where p_value is not null $$;
   create function pg_temp.phone(p_customer text, p_value text) returns void language sql as $$
     update public.customers set primary_phone = p_value where id = ('24000000-0000-0000-0000-0000000000' || p_customer)::uuid $$;
   create function pg_temp.number() returns text language sql as $$ select coalesce(public.booking_message_number(pg_temp.k('calm'), '24000000-0000-0000-0000-0000000000d1'), 'none') $$;
   select pg_temp.phone('d1', '+201500000001'), pg_temp.phone('d2', '+201500000002');
   -- Written as stored: the person signed in here is not the rival company's, and may not archive.
   set local session_replication_role = replica;
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone)
   values ('24000000-0000-0000-0000-0000000000d8','24000000-0000-0000-0000-000000000002','person','Rival Twin','+201500000001');
   set local session_replication_role = origin;
   select is(pg_temp.number(), '201500000001', 'the main phone, though a rival company has the same number');
   select is(coalesce(public.booking_message_number(pg_temp.k('calm'), '24000000-0000-0000-0000-0000000000d2'), 'none') || ' ' || coalesce(public.booking_message_number(pg_temp.k('calm'), null), 'none'), 'none none',
     '...and none for a message written for another customer, as when the booking has passed on meanwhile');
   select pg_temp.contact('d1', 'whatsapp', '01500000002');
   select is(pg_temp.number(), 'none', 'a WhatsApp number that is another customer''s main phone is not used, also typed in the local form');
   select pg_temp.contact('d1', 'whatsapp', '+201500000003');
   select is(pg_temp.number(), '201500000003', '...and a number of their own is');
   select pg_temp.contact('d2', 'whatsapp', '+201500000003');
   select is(pg_temp.number(), 'none', 'one WhatsApp number on two customers is not used');
   set local session_replication_role = replica;
   update public.customers set is_archived = true where id = '24000000-0000-0000-0000-0000000000d2';
   set local session_replication_role = origin;
   select is(pg_temp.number(), '201500000003', '...until the other one is archived');
   set local session_replication_role = replica;
   update public.customers set is_archived = false where id = '24000000-0000-0000-0000-0000000000d2';
   set local session_replication_role = origin;
   select pg_temp.contact('d1', 'whatsapp', '+201500000004', true);
   select is(pg_temp.number(), '201500000004', 'the WhatsApp number marked primary is the one, whatever another number of theirs is to someone else');
   select pg_temp.contact('d1', 'whatsapp', null);
   select is(pg_temp.number(), '201500000001', 'without a WhatsApp number the main phone is the one');
   select pg_temp.contact('d2', 'whatsapp', '+201500000001');
   select is(pg_temp.number(), 'none', '...and another customer''s WhatsApp number takes it away');
   select pg_temp.contact('d2', 'whatsapp', null), pg_temp.contact('d1', 'whatsapp', '+29022123'), pg_temp.phone('d2', '0029022123');
   select is(pg_temp.number(), 'none', 'a short number typed with + here and 00 there is one number');
   select pg_temp.phone('d2', '+290/22123');
   select is(pg_temp.number(), 'none', '...and so is the same number with another sign between its digits');
   select pg_temp.contact('d1', 'whatsapp', '+201501234567'), pg_temp.phone('d2', '+971501234567');
   select is(pg_temp.number(), '201501234567', 'the same last nine digits in two countries are two numbers');
   select pg_temp.contact('d1', 'whatsapp', '0225551234');
   select is(pg_temp.number(), 'none', 'a WhatsApp contact that is no mobile number gives none');
   select pg_temp.contact('d1', 'whatsapp', null);
   select pg_temp.be('far');
   set local role authenticated;
   select is(pg_temp.number(), 'none', 'a colleague who cannot open the booking gets none');
   reset role;
   select pg_temp.be('emp');
   set local role authenticated;
   select is(pg_temp.number(), '201500000001', 'POSITIVE CONTROL: the booking''s owner gets the number');
   reset role;
   -- The customer moves to the branch Aswan; the booking stays with its owner in Cairo.
   set local session_replication_role = replica;
   update public.customers set branch_id = '24000000-0000-0000-0000-0000000000aa' where id = '24000000-0000-0000-0000-0000000000d1';
   set local session_replication_role = origin;
   set local role authenticated;
   select is((select count(*) from public.bookings where id = pg_temp.k('calm')) || ' booking, ' || (select count(*) from public.customers where id = '24000000-0000-0000-0000-0000000000d1') || ' customer, number ' || pg_temp.number(),
     '1 booking, 0 customer, number none', 'once the customer is another branch''s, the owner of the booking gets none');
   reset role;
   select pg_temp.be('far');
   set local role authenticated;
   select is((select count(*) from public.bookings where id = pg_temp.k('calm')) || ' booking, ' || (select count(*) from public.customers where id = '24000000-0000-0000-0000-0000000000d1') || ' customer, number ' || pg_temp.number(),
     '0 booking, 1 customer, number none', '...and so does a colleague of that branch, who opens the customer but not the booking');
   reset role;
   -- app.booking_message_number repeats this rule. When this test fails, change the function with the rule, then the number here.
   select is((select md5(pg_get_expr(polqual, polrelid)) from pg_policy where polrelid = 'public.customers'::regclass and polname = 'tenant_isolation'),
     '852ee34391d719a83686742a0b1aa830', 'the customers rule is the one the number repeats');
   select is((select count(*)::int from pg_policy where polrelid = 'public.customers'::regclass and polcmd in ('*', 'r')), 1, '...and the only one that decides who reads a customer');
   select ok(not has_function_privilege('anon', 'public.booking_message_number(uuid, uuid)', 'execute') and not has_function_privilege('anon', 'app.booking_message_number(uuid, uuid)', 'execute')
     and not has_function_privilege('authenticated', 'app.whatsapp_number(text)', 'execute'), 'a signed-out visitor may not ask, and the reading itself is no one''s to call');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 6b81b6705a68983738fbc71c9fd3dee13a66d45c.

12. Check whether `supabase/tests/241_copy_quotation_test.sql` contains `-- Copying a quotation: chosen lines of an earlier one become one new draft (20261227180000).`; if so record Already Applied when its Git blob is 8f26790d33fe8baa53cd585659f928aa110291e7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 241: copying a quotation), and change nothing else:

   ```text
   -- Copying a quotation: chosen lines of an earlier one become one new draft (20261227180000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company with a branch: `emp` is an employee who makes quotations, `fin` is a finance manager who
   -- may not. A rival company has one owner, `riv`. Economy Umrah has a price cap of 20,000 EGP this season.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(45);

   insert into auth.users (id, email) values ('24100000-0000-0000-0000-0000000000a1','boss@q241.test'), ('24100000-0000-0000-0000-0000000000a2','emp@q241.test'), ('24100000-0000-0000-0000-0000000000a4','riv@q241.test'), ('24100000-0000-0000-0000-0000000000a5','fin@q241.test');
   insert into public.tenants (id, name, slug, status) values
     ('24100000-0000-0000-0000-000000000001','Q241 Travel','q241-travel','active'), ('24100000-0000-0000-0000-000000000002','Q241 Rival','q241-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24100000-0000-0000-0000-000000000001'::uuid,'24100000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('24100000-0000-0000-0000-00000000000a','24100000-0000-0000-0000-000000000001','Cairo','q241-cairo'), ('24100000-0000-0000-0000-00000000000b','24100000-0000-0000-0000-000000000002','Rival','q241-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24100000-0000-0000-0000-0000000000c1','24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-00000000000a','sales','Sales'), ('24100000-0000-0000-0000-0000000000c2','24100000-0000-0000-0000-000000000002','24100000-0000-0000-0000-00000000000b','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('24100000-0000-0000-0000-000000000011','24100000-0000-0000-0000-000000000001','Boss','boss@q241.test',true,'24100000-0000-0000-0000-0000000000a1'),
     ('24100000-0000-0000-0000-000000000012','24100000-0000-0000-0000-000000000001','Emp','emp@q241.test',true,'24100000-0000-0000-0000-0000000000a2'),
     ('24100000-0000-0000-0000-000000000014','24100000-0000-0000-0000-000000000002','Riv','riv@q241.test',true,'24100000-0000-0000-0000-0000000000a4'),
     ('24100000-0000-0000-0000-000000000015','24100000-0000-0000-0000-000000000001','Fin','fin@q241.test',true,'24100000-0000-0000-0000-0000000000a5');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when '24100000-0000-0000-0000-000000000001' then '24100000-0000-0000-0000-00000000000a'::uuid else '24100000-0000-0000-0000-00000000000b' end,
          case tenant_id when '24100000-0000-0000-0000-000000000001' then '24100000-0000-0000-0000-0000000000c1'::uuid else '24100000-0000-0000-0000-0000000000c2' end, true
   from public.users where tenant_id in ('24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-000000000002');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in ('24100000-0000-0000-0000-000000000001','24100000-0000-0000-0000-000000000002');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('24100000-0000-0000-0000-0000000000d1','24100000-0000-0000-0000-000000000001','person','Buyer','24100000-0000-0000-0000-00000000000a'), ('24100000-0000-0000-0000-0000000000d2','24100000-0000-0000-0000-000000000002','person','Rival Buyer','24100000-0000-0000-0000-00000000000b');
   insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code,
     season_label, valid_from, valid_to, cap_amount, source_reference)
   select '24100000-0000-0000-0000-000000000001', 'umrah', 'economy', 'EGP', 'Q241', d - 30, d + 30, 20000, 'fixture'
   from (select (now() at time zone 'Africa/Cairo')::date as d) x;

   create temp table k (name text primary key, id uuid not null);
   grant select, insert on k to authenticated;
   create function pg_temp.k(p text) returns uuid language sql as $$ select id from k where name = p $$;
   create function pg_temp.ln(p text, p_q text, p_p text, p_d text default null) returns jsonb language sql as $$
     select jsonb_build_object('item_id', pg_temp.k(p), 'quantity', p_q, 'unit_price', p_p, 'description', p_d) $$;
   create function pg_temp.items(p uuid) returns text language sql as $$
     select coalesce(string_agg(service_type_code || ' ' || trim_scale(quantity) || ' x ' || trim_scale(unit_price)
       || coalesce(' ' || description, '') || coalesce(' [' || program_category_code || ']', ''), ', '
       order by created_at, id), '') from public.quotation_items where quotation_id = p $$;
   create function pg_temp.made() returns integer language sql as $$ select count(*)::integer from public.quotations $$;

   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('24100000-0000-0000-0000-0000000000d3', '24100000-0000-0000-0000-000000000001', 'person', 'Cousin', '24100000-0000-0000-0000-00000000000a');

   -- THE SOURCE: a sent quotation of four services for Buyer, and a second one in SAR.
   reset role;
   select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   insert into k select 'q', app.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP', p_valid_until => now() + interval '9 days');
   insert into k select 'umrah', app.add_quotation_item(pg_temp.k('q'), 'umrah', 15000, 2, 'Ten nights', 'economy');
   insert into k select 'hotel', app.add_quotation_item(pg_temp.k('q'), 'hotel', 2500.5, 2, 'Near the Haram');
   insert into k select 'visa', app.add_quotation_item(pg_temp.k('q'), 'visa', 900, 2);
   insert into k select 'cover', app.add_quotation_item(pg_temp.k('q'), 'insurance', 120, 2);
   select app.advance_quotation(pg_temp.k('q'), 'sent', 'q241');
   insert into k select 'sar', app.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'SAR');
   insert into k select 'sarhotel', app.add_quotation_item(pg_temp.k('sar'), 'hotel', 400, 1);

   -- COPYING.
   select ok(current_user = 'authenticated' and app.has_permission('CREATE_QUOTATION'), 'the actor is a signed-in employee who may make quotations: no refusal below is a missing permission');
   insert into k select 'same', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP',
     jsonb_build_array(pg_temp.ln('cover', '2', '130'), pg_temp.ln('visa', '2', '950', $d$  Tourist visa  $d$), pg_temp.ln('hotel', '3', '2600.25', $d$Near the Haram$d$), pg_temp.ln('umrah', '2', '15000', $d$Ten nights$d$)), now() + interval '20 days');
   select is(pg_temp.items(pg_temp.k('same')), 'umrah 2 x 15000 Ten nights [economy], hotel 3 x 2600.25 Near the Haram, visa 2 x 950 Tourist visa, insurance 2 x 130',
     'the copy holds the four services in the order of the source, with the quantities, prices and words as typed now');
   select results_eq($$ select quotation_status_code, currency_code, trim_scale(total_amount), customer_id, lead_id, created_by, valid_until, sent_at from public.quotations where id = pg_temp.k('same') $$,
     $$ values ('draft'::text, 'EGP'::text, 39960.75, '24100000-0000-0000-0000-0000000000d1'::uuid, null::uuid, '24100000-0000-0000-0000-000000000012'::uuid, now() + interval '20 days', null::timestamptz) $$,
     'it is a new draft with its own validity and total; the source''s status and sending time are not carried');
   select isnt((select quotation_number from public.quotations where id = pg_temp.k('same')), (select quotation_number from public.quotations where id = pg_temp.k('q')), 'it has its own number');
   select is((select quotation_status_code from public.quotations where id = pg_temp.k('q')) || ': ' || pg_temp.items(pg_temp.k('q')), 'sent: umrah 2 x 15000 Ten nights [economy], hotel 2 x 2500.5 Near the Haram, visa 2 x 900, insurance 2 x 120', 'the source did not change');
   insert into k select 'other', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d3', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '0', $d$   $d$)));
   select is((select customer_id::text from public.quotations where id = pg_temp.k('other')) || ' ' || pg_temp.items(pg_temp.k('other')), '24100000-0000-0000-0000-0000000000d3 visa 1 x 0', 'another customer gets only the line that was kept, a free line included and an empty description left empty');
   insert into k select 'fromsar', app.copy_quotation(pg_temp.k('sar'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('sarhotel', '1', '5200')));
   select is((select currency_code from public.quotation_items where quotation_id = pg_temp.k('fromsar')) || ' ' || pg_temp.items(pg_temp.k('fromsar')), 'EGP hotel 1 x 5200', 'a SAR quotation can be copied into EGP at the price typed, never at the SAR number');
   insert into k select 'forged', app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('hotel','1','10') || '{"service_type_code":"visa","program_category_code":"economy","total_amount":"1"}'));
   select is(pg_temp.items(pg_temp.k('forged')), 'hotel 1 x 10', 'the service comes from the source line, whatever else the browser sends');
   select is((select count(*)::integer from public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))), 1, 'the door in the public schema does the same');
   insert into k select 'copyvisa', id from public.quotation_items where quotation_id = pg_temp.k('other');
   insert into k select 'again', app.copy_quotation(pg_temp.k('other'), (select customer_id from public.quotations where id = pg_temp.k('other')), 'EGP', jsonb_build_array(pg_temp.ln('copyvisa', '1', '5')));
   select is(pg_temp.items(pg_temp.k('again')), 'visa 1 x 5', 'a copy can be copied');
   -- REFUSALS. Nothing below may leave a quotation behind: the number made is kept here and read again at the end.
   create temp table before_refusals as select pg_temp.made() as n;
   grant select on before_refusals to authenticated;
   select cmp_ok((select n from before_refusals), '>', 5, 'the count of quotations is readable here');
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', null)$q$, '22023', $m$the lines to copy must be a list$m$, $w$no list is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '{}'::jsonb)$q$, '22023', $m$the lines to copy must be a list$m$, $w$an object is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[]'::jsonb)$q$, '22023', $m$a copy takes 1 to 100 lines$m$, $w$an empty copy is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', (select jsonb_agg(pg_temp.ln('visa','1','1')) from generate_series(1,101)))$q$, '22023', $m$a copy takes 1 to 100 lines$m$, $w$more than 100 lines are refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[7]'::jsonb)$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line that is not an object is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', '[{"item_id":"x","quantity":"1","unit_price":"1"}]'::jsonb)$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line without a real source id is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a line without a quantity is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '-1', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a negative quantity is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1.005', '1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a quantity finer than two decimals is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '-1')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a negative price is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', 'NaN')))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a price that is not a number is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa','1','1',repeat('d',501))))$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $w$a description over 500 characters is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('visa', '1', '10')))$q$, '22023', $m$a source line can be copied once$m$, $w$one source line twice is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '0', '1')))$q$, 'P0001', $m$unit_price must be >= 0 and quantity > 0$m$, $w$a quantity of zero is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('sarhotel', '1', '10')))$q$, 'P0001', $m$a line to copy is not on this quotation$m$, $w$a line of another quotation is refused, and the good one with it$w$);
   select throws_ok($q$select app.copy_quotation(null, '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', $m$quotation is not in your tenant$m$, $w$no source is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), null, 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$no customer is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d2', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$the rivals customer is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'XXX', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', null, $w$an unknown currency is refused$w$);
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('umrah', '1', '20000.01')))$q$, '23514', $m$price above the umrah cap for category economy: 20000.0100 EGP, cap 20000.0000 EGP$m$, $w$a price over this season’s cap refuses the whole copy$w$);
   reset role;
   set local session_replication_role = replica;
   update public.catalog_values set is_active = false where catalog_type_code = 'service_type' and code = 'insurance';
   set local session_replication_role = origin;
   reset role;
   select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a2","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('cover', '1', '10')))$q$, '23514', null, 'a service that was switched off refuses the whole copy');
   select is(pg_temp.made(), (select n from before_refusals), 'no refused copy left a quotation behind');
   select lives_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10'), pg_temp.ln('hotel', '1', '10')))$q$, 'left out, the switched-off service no longer stops the copy');
   -- ONE FORM, ONE DRAFT. The same key with the same request is the first draft; with any other request it is refused.
   select has_function('app', 'copy_quotation_once', 'the keyed copy exists');
   insert into k select 'keyed', public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '11')), null, '24100000-0000-0000-0000-00000000f001');
   create temp table before_repeat as select pg_temp.made() as n;
   grant select on before_repeat to authenticated;
   select is(public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '11')), null, '24100000-0000-0000-0000-00000000f001'), pg_temp.k('keyed'), 'the form sent twice opens the first draft');
   select throws_ok($q$select public.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '12')), null, '24100000-0000-0000-0000-00000000f001')$q$, '22023', 'idempotency key reused with a different request', 'another price under the same key is refused, not answered with the old draft');
   select throws_ok($q$select public.create_quotation(p_customer_id => '24100000-0000-0000-0000-0000000000d1', p_currency_code => 'EGP', p_idempotency_key => '24100000-0000-0000-0000-00000000f001')$q$, '22023', 'idempotency key reused with a different request', 'nor can an empty quotation be made under a copy''s key');
   select is(pg_temp.made(), (select n from before_repeat), 'and none of the three left another draft');
   -- WHO.
   reset role;
   select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a5","aal":"aal2"}',true);
   set local role authenticated;
   select ok(not app.has_permission('CREATE_QUOTATION'), 'finance may not make quotations');
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d1', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, '42501', null, $w$someone who may not make quotations cannot copy one$w$);
   reset role;
   select set_config('request.jwt.claims','{"sub":"24100000-0000-0000-0000-0000000000a4","aal":"aal2"}',true);
   set local role authenticated;
   select throws_ok($q$select app.copy_quotation(pg_temp.k('q'), '24100000-0000-0000-0000-0000000000d2', 'EGP', jsonb_build_array(pg_temp.ln('visa', '1', '10')))$q$, 'P0001', $m$quotation is not in your tenant$m$, $w$the rival company cannot copy ours$w$);
   select is(pg_temp.made(), 0, 'and sees none of our quotations');
   reset role;
   select is((select count(*)::integer from unnest(array['app.copy_quotation(uuid,uuid,text,jsonb,timestamptz)','app.copy_quotation_once(uuid,uuid,text,jsonb,timestamptz,uuid)','public.copy_quotation(uuid,uuid,text,jsonb,timestamptz,uuid)']) f
     where has_function_privilege('anon', f, 'execute') or not has_function_privilege('authenticated', f, 'execute')), 0, 'only signed-in people have the three doors');
   select is((select bool_or(prosecdef) from pg_proc where proname in ('copy_quotation', 'copy_quotation_once')), false, 'all three run with the caller''s own rights');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 8f26790d33fe8baa53cd585659f928aa110291e7.

13. Check whether `supabase/tests/242_added_contact_reaches_the_customer_test.sql` contains `-- pgTAP: a phone or e-mail added to a customer later also fills the customer's own empty field (20261227190000).`; if so record Already Applied when its Git blob is 46f308d28e6f87f474f404e3bddd51edf60df449, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 242: the added contact), and change nothing else:

   ```text
   -- pgTAP: a phone or e-mail added to a customer later also fills the customer's own empty field (20261227190000).
   --
   -- Search, the duplicate check, segments and exports read that field. The rule never replaces a value and never takes a
   -- number another active customer holds; adding the contact itself must succeed in every one of those cases.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(24);

   insert into auth.users (id, email) values
     ('24200000-0000-0000-0000-0000000000a1','emp@addcontact.example'),
     ('24200000-0000-0000-0000-0000000000a2','own@addcontact.example');
   insert into public.tenants (id, name, slug, status) values
     ('24200000-0000-0000-0000-000000000001','Add Contact Travel','addcontact-travel','active'),
     ('24200000-0000-0000-0000-000000000002','Add Contact Rival','addcontact-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
   insert into public.branches (id, tenant_id, name, slug) values
     ('24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-000000000001','Cairo','addcontact-cairo');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24200000-0000-0000-0000-0000000000c1','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-00000000000a','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('24200000-0000-0000-0000-000000000021','24200000-0000-0000-0000-000000000001','Employee','emp@addcontact.example',true,'24200000-0000-0000-0000-0000000000a1'),
     ('24200000-0000-0000-0000-000000000011','24200000-0000-0000-0000-000000000001','Owner','own@addcontact.example',true,'24200000-0000-0000-0000-0000000000a2');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000021', r.id,'tenant' from public.roles r where r.code='employee';
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000011', r.id,'tenant' from public.roles r where r.code='owner';
   insert into public.user_branch_assignments (id, tenant_id, user_id, branch_id, department_id, is_primary) values
     ('24200000-0000-0000-0000-0000000000b1','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000021','24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-0000000000c1',true),
     ('24200000-0000-0000-0000-0000000000b2','24200000-0000-0000-0000-000000000001','24200000-0000-0000-0000-000000000011','24200000-0000-0000-0000-00000000000a','24200000-0000-0000-0000-0000000000c1',true);
   -- A rival tenant's customer sharing the phone number, for the isolation assertion.
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone)
   values ('24200000-0000-0000-0000-0000000000e9','24200000-0000-0000-0000-000000000002','person','Rival Customer','+201119998888');

   set local role authenticated;
   select set_config('request.jwt.claims','{"sub":"24200000-0000-0000-0000-0000000000a1"}',true);

   select ok(app.has_permission('CREATE_CUSTOMER'),
     'POSITIVE CONTROL: the employee genuinely holds CREATE_CUSTOMER, so what follows is the rule and not a refusal');

   create function pg_temp.made(p_name text, p_phone text default null) returns uuid language sql as
     $$select app.create_customer('person', p_name, null, null, null, p_phone, null, null, null, null, false, null, false)$$;
   create function pg_temp.phone(p_id uuid) returns text language sql as $$select primary_phone from public.customers where id = p_id$$;
   create temp table c as select pg_temp.made('Later Phone') as later, pg_temp.made('Own Phone', '+201240000001') as own, pg_temp.made('Shared Phone') as shared,
     pg_temp.made('Chat Only') as chat, pg_temp.made('Direct Path') as direct, pg_temp.made('No Rule') as norule;

   select is(pg_temp.phone((select later from c)), null, 'POSITIVE CONTROL: the customer starts without a phone');
   select is_empty($$select 1 from app.find_customer_duplicates('+201119998888')$$, 'POSITIVE CONTROL: nobody is found by the number yet');

   select lives_ok($$select app.add_customer_contact_method((select later from c), 'primary_phone', '+20 111 999 8888', false)$$, 'a phone is added later');
   select is(pg_temp.phone((select later from c)), '+201119998888', 'the empty field takes it, in the canonical form, though the rival company holds the same number');
   select isnt_empty($$select 1 from app.find_customer_duplicates('+201119998888')$$, 'the duplicate check now finds the customer by it');

   select app.add_customer_contact_method((select later from c), 'email', 'Later@Example.COM', false);
   select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'an e-mail added later fills the empty e-mail field');
   select app.add_customer_contact_method((select later from c), 'email', 'Second@Example.COM', true);
   select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'a second e-mail never replaces it');

   select app.add_customer_contact_method((select own from c), 'primary_phone', '+201240000002', true);
   select is(pg_temp.phone((select own from c)), '+201240000001', 'a value already there is never replaced, even by a contact marked primary');

   select app.add_customer_contact_method((select chat from c), 'whatsapp', '+201240000003', true);
   select app.add_customer_contact_method((select chat from c), 'secondary_phone', '+201240000004', true);
   select is(pg_temp.phone((select chat from c)), null, 'a WhatsApp number or a second phone is not the customer''s own phone');

   select lives_ok($$select app.add_customer_contact_method((select shared from c), 'primary_phone', '+201119998888', true)$$,
     'a number another customer holds can still be added to the list');
   select is(pg_temp.phone((select shared from c)), null, 'and the field stays empty: one holder until a person approves the duplicate');
   select is((select value from public.customer_contact_methods where customer_id = (select shared from c)), '+201119998888', 'while the list keeps it');
   select is(pg_temp.phone((select later from c)), '+201119998888', 'and the first holder is untouched');

   insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value)
     values ('24200000-0000-0000-0000-000000000001', (select direct from c), 'primary_phone', '+201240000005');
   select is(pg_temp.phone((select direct from c)), '+201240000005', 'the rule is on the table: a direct insert fills the field too');

   -- A CORRECTION of a contact changes the list only: nothing says who typed the number on the customer.
   create function pg_temp.correct(p_id uuid, p_type text, p_old text, p_new text) returns bigint language sql as $$
     with u as (update public.customer_contact_methods set value = p_new where customer_id = p_id and contact_method_type_code = p_type and value = p_old returning 1) select count(*) from u $$;
   select app.add_customer_contact_method((select own from c), 'primary_phone', '+201240000001', false);
   select is(pg_temp.correct((select own from c), 'primary_phone', '+201240000001', '+201119998888'), 1::bigint, 'POSITIVE CONTROL: a contact with the customer''s own number is corrected to another customer''s');
   select is(pg_temp.phone((select own from c)), '+201240000001', 'the number typed on the customer is not emptied');
   select is(pg_temp.correct((select own from c), 'primary_phone', '+201119998888', '+201240000099'), 1::bigint, 'and corrected again, to a free one');
   select is(pg_temp.phone((select own from c)), '+201240000001', '...is not replaced');
   select pg_temp.correct((select later from c), 'email', 'later@example.com', 'right@example.com');
   select is((select primary_email from public.customers where id = (select later from c)), 'later@example.com', 'nor is an e-mail');
   select ok(not has_function_privilege('authenticated', 'app.fill_customer_field_from_added_contact()', 'execute')
     and not has_function_privilege('anon', 'app.fill_customer_field_from_added_contact()', 'execute'), 'nobody may call the trigger function');
   select ok(not (select prosecdef from pg_proc where oid = 'app.fill_customer_field_from_added_contact()'::regprocedure), 'and it runs as the caller, never with more rights');

   reset role;
   select is((select primary_phone from public.customers where id = '24200000-0000-0000-0000-0000000000e9'), '+201119998888', 'the rival company''s customer is untouched');
   drop trigger customer_contact_methods_fill_customer_field on public.customer_contact_methods;
   insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value)
     values ('24200000-0000-0000-0000-000000000001', (select norule from c), 'primary_phone', '+201240000006');
   select is(pg_temp.phone((select norule from c)), null, 'DEFECT INJECTION: without the trigger the field stays empty, so the tests above prove the trigger');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 46f308d28e6f87f474f404e3bddd51edf60df449.

14. Check whether `supabase/tests/243_pilgrimage_season_places_test.sql` contains `-- Hajj and Umrah season places: what the company has, what its bookings use, what is left (20261227200000).`; if so record Already Applied when its Git blob is dee10b6d006e3a189ce6035b874eae22652a03b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 243: season places and the board), and change nothing else:

   ```text
   -- Hajj and Umrah season places: what the company has, what its bookings use, what is left (20261227200000).
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR STATE INPUT REPLAY BUSINESS PRIVILEGE
   --
   -- THE FIXTURE. One company with two branches, Cairo and Aswan. `boss` is its CEO and may write the numbers; `emp` is an
   -- employee of Cairo who may only read them, and who cannot open an Aswan booking; `fin` is a finance manager. A rival
   -- company has one owner, `riv`, and one Umrah pilgrim of its own. The season runs from day 10 to day 40 after today.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(51);

   insert into auth.users (id, email) values ('24300000-0000-0000-0000-0000000000a1','boss@q243.test'), ('24300000-0000-0000-0000-0000000000a2','emp@q243.test'), ('24300000-0000-0000-0000-0000000000a4','riv@q243.test'), ('24300000-0000-0000-0000-0000000000a5','fin@q243.test');
   insert into public.tenants (id, name, slug, status) values
     ('24300000-0000-0000-0000-000000000001','Q243 Travel','q243-travel','active'), ('24300000-0000-0000-0000-000000000002','Q243 Rival','q243-rival','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active' from public.subscription_plans sp, unnest(array['24300000-0000-0000-0000-000000000001'::uuid,'24300000-0000-0000-0000-000000000002']) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('24300000-0000-0000-0000-00000000000a','24300000-0000-0000-0000-000000000001','Cairo','q243-cairo'), ('24300000-0000-0000-0000-00000000000b','24300000-0000-0000-0000-000000000002','Rival','q243-rival-branch');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24300000-0000-0000-0000-0000000000c1','24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-00000000000a','sales','Sales'), ('24300000-0000-0000-0000-0000000000c2','24300000-0000-0000-0000-000000000002','24300000-0000-0000-0000-00000000000b','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('24300000-0000-0000-0000-000000000011','24300000-0000-0000-0000-000000000001','Boss','boss@q243.test',true,'24300000-0000-0000-0000-0000000000a1'),
     ('24300000-0000-0000-0000-000000000012','24300000-0000-0000-0000-000000000001','Emp','emp@q243.test',true,'24300000-0000-0000-0000-0000000000a2'),
     ('24300000-0000-0000-0000-000000000014','24300000-0000-0000-0000-000000000002','Riv','riv@q243.test',true,'24300000-0000-0000-0000-0000000000a4'),
     ('24300000-0000-0000-0000-000000000015','24300000-0000-0000-0000-000000000001','Fin','fin@q243.test',true,'24300000-0000-0000-0000-0000000000a5');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select tenant_id, id, case tenant_id when '24300000-0000-0000-0000-000000000001' then '24300000-0000-0000-0000-00000000000a'::uuid else '24300000-0000-0000-0000-00000000000b' end,
          case tenant_id when '24300000-0000-0000-0000-000000000001' then '24300000-0000-0000-0000-0000000000c1'::uuid else '24300000-0000-0000-0000-0000000000c2' end, true
   from public.users where tenant_id in ('24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-000000000002');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select u.tenant_id, u.id, r.id, 'tenant' from public.users u
   join public.roles r on r.code = case u.full_name when 'Boss' then 'ceo' when 'Emp' then 'employee' when 'Riv' then 'owner' when 'Fin' then 'finance_manager' end
   where u.tenant_id in ('24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-000000000002');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('24300000-0000-0000-0000-0000000000d1','24300000-0000-0000-0000-000000000001','person','Buyer','24300000-0000-0000-0000-00000000000a'), ('24300000-0000-0000-0000-0000000000d2','24300000-0000-0000-0000-000000000002','person','Rival Buyer','24300000-0000-0000-0000-00000000000b');
   insert into public.branches (id, tenant_id, name, slug) values ('24300000-0000-0000-0000-0000000000aa','24300000-0000-0000-0000-000000000001','Aswan','q243-aswan');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('24300000-0000-0000-0000-0000000000c3','24300000-0000-0000-0000-000000000001','24300000-0000-0000-0000-0000000000aa','sales','Sales');
   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('24300000-0000-0000-0000-0000000000d3','24300000-0000-0000-0000-000000000001','person','Buyer in Aswan','24300000-0000-0000-0000-0000000000aa');
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
   select ('24300000-0000-0000-0000-0000000000' || c)::uuid, '24300000-0000-0000-0000-000000000001', '24300000-0000-0000-0000-0000000000d1', c, 'Pilgrim', c || ' Pilgrim', 'adult'
   from unnest(array['71','72']) c;

   create temp table day0 as select (now() at time zone 'Africa/Cairo')::date as d;
   grant select on day0 to authenticated;
   -- One booking n that leaves so many days from today, with one service and so many named pilgrims of one category.
   create function pg_temp.trip(n int, p_days int, p_service text, p_item_status text, p_pilgrims int, p_category text,
     p_booking_status text default 'confirmed', p_aswan boolean default false, p_rival boolean default false)
   returns void language plpgsql as $$
   declare
     t uuid := case when p_rival then '24300000-0000-0000-0000-000000000002' else '24300000-0000-0000-0000-000000000001' end;
     br uuid := case when p_rival then '24300000-0000-0000-0000-00000000000b' when p_aswan then '24300000-0000-0000-0000-0000000000aa' else '24300000-0000-0000-0000-00000000000a' end;
     de uuid := case when p_rival then '24300000-0000-0000-0000-0000000000c2' when p_aswan then '24300000-0000-0000-0000-0000000000c3' else '24300000-0000-0000-0000-0000000000c1' end;
     cu uuid := case when p_rival then '24300000-0000-0000-0000-0000000000d2' when p_aswan then '24300000-0000-0000-0000-0000000000d3' else '24300000-0000-0000-0000-0000000000d1' end;
     ow uuid := case when p_rival then '24300000-0000-0000-0000-000000000014' else '24300000-0000-0000-0000-000000000011' end;
     bk uuid := ('24300000-0000-0000-0000-0000000e' || lpad(n::text, 4, '0'))::uuid;
     it uuid := ('24300000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid;
     who text := coalesce(current_setting('request.jwt.claims', true), '');
   begin
     perform set_config('request.jwt.claims', '', true);
     insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, owner_branch_id,
       owner_department_id, booking_status_code, title, booking_reference, travel_start_date)
     values (bk, t, br, de, cu, ow, br, de, 'confirmed', 'Trip ' || n, 'Q243-' || n, (select d from day0) + p_days);
     insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, owner_user_id,
       owner_branch_id, owner_department_id, currency_code) values (it, t, bk, p_service, case when p_item_status in ('draft', 'pending') then p_item_status else 'confirmed' end, ow, br, de, 'EGP');
     insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
     select ('24300000-0000-0000-0001-' || lpad(n::text, 6, '0') || lpad(i::text, 6, '0'))::uuid, t, cu, 'P' || i, 'Trip' || n, 'P' || i || ' Trip' || n, 'adult' from generate_series(1, p_pilgrims) i;
     insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) select t, it, id from public.passengers where family_name = 'Trip' || n;
     insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
     select t, it, id, p_category from public.passengers where family_name = 'Trip' || n;
     -- Pilgrims are named while the service is open; the end comes after, as it does in the office.
     update public.booking_items set base_status_code = p_item_status where id = it and base_status_code <> p_item_status;
     update public.bookings set booking_status_code = p_booking_status where id = bk and booking_status_code <> p_booking_status;
     perform set_config('request.jwt.claims', who, true);
   end $$;
   -- One fixture statement with nobody signed in.
   create function pg_temp.sys(p text) returns void language plpgsql as $$
   declare who text := coalesce(current_setting('request.jwt.claims', true), '');
   begin
     perform set_config('request.jwt.claims', '', true);
     execute p;
     perform set_config('request.jwt.claims', who, true);
   end $$;
   create function pg_temp.item(n int) returns uuid language sql as $$
     select ('24300000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid $$;
   -- The board as one line per number: service, category, places, then confirmed / arranging / unnamed / undated.
   create function pg_temp.board() returns text language sql as $$
     select coalesce(string_agg(service_type_code || ' ' || coalesce(program_category_code, 'all') || ' ' || places || ': '
       || confirmed || '/' || arranging || '/' || unnamed || '/' || undated, ', '
       order by service_type_code, program_category_code nulls first), '') from public.pilgrimage_season_board() $$;
   -- What one statement does as the person signed in: done, no row, or the error it got.
   create function pg_temp.try(p text) returns text language plpgsql as $$
   declare n bigint;
   begin
     execute p; get diagnostics n = row_count;
     return case when n = 0 then 'no row' else 'done' end;
   exception when others then return sqlstate;
   end $$;
   create function pg_temp.add(p_service text, p_category text, p_places text, p_season text default 'Q243',
     p_from int default 10, p_to int default 40, p_source text default 'letter 7') returns text language sql as $$
     select pg_temp.try(format('insert into public.pilgrimage_season_places (tenant_id, service_type_code,
       program_category_code, season_label, departs_from, departs_to, places, source_reference)
       values (%L,%L,%L,%L,%L,%L,%s,%L)', '24300000-0000-0000-0000-000000000001', p_service, p_category, p_season,
       (select d from day0) + p_from, (select d from day0) + p_to, p_places, p_source)) $$;
   create function pg_temp.sign_in(p text, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', '24300000-0000-0000-0000-0000000000' || p, 'aal', p_aal)::text, true) $$;

   -- SHAPE AND DOORS.
   select ok((select relrowsecurity from pg_class where oid = 'public.pilgrimage_season_places'::regclass),
     'row level security is on');
   select is((select string_agg(p, ',' order by p) from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p
     where has_table_privilege('authenticated', 'public.pilgrimage_season_places', p)), 'INSERT,SELECT',
     'a signed-in person may read and add, and has no table-wide update and no delete');
   select is((select string_agg(attname::text, ',') from pg_attribute where attrelid = 'public.pilgrimage_season_places'::regclass
     and attnum > 0 and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')), 'is_active',
     'the only thing that may change afterwards is the switch');
   select ok(not has_table_privilege('anon', 'public.pilgrimage_season_places', 'SELECT')
     and not has_function_privilege('anon', 'public.pilgrimage_season_board()', 'EXECUTE')
     and not has_function_privilege('anon', 'app.pilgrimage_season_board()', 'EXECUTE'), 'a signed-out visitor reaches none of it');

   -- WRITING THE NUMBERS.
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.board(), '', 'before anyone types a number, the board is empty');
   select is(pg_temp.add('umrah', null, '5'), 'done', 'the CEO adds the Umrah places for every category');
   select is(pg_temp.add('umrah', 'economy', '2'), 'done', 'and the economy share of them');
   select is(pg_temp.add('hajj', null, '9'), 'done', 'and the Hajj places');
   select is(pg_temp.add('umrah', null, '7'), '23505', 'a second number for the same service, category and season is refused');
   select is(pg_temp.add('umrah', null, '7', ' q243 '), '23505', 'also when the season is typed with other letters or spaces');
   select is(pg_temp.add('umrah', 'vip', '0'), '23514', 'zero places is refused');
   select is(pg_temp.add('umrah', 'vip', '100000'), '23514', 'an impossible number is refused');
   select is(pg_temp.add('umrah', 'vip', '4', 'Q243', 40, 10), '23514', 'a season that ends before it starts is refused');
   select is(pg_temp.add('umrah', 'vip', '4', 'Q243', 10, 40, '  '), '23514', 'a number without its source is refused');
   select is(pg_temp.add('umrah', 'vip', '4', ' '), '23514', 'a number without its season is refused');
   select is(pg_temp.add('hotel', null, '4'), '23514', 'only Hajj and Umrah have season places');
   select isnt(pg_temp.add('umrah', 'gold', '4'), 'done', 'a category that is not on the list is refused');
   select is((select count(*)::int from public.pilgrimage_season_places where created_by = '24300000-0000-0000-0000-000000000011'), 3,
     'each number keeps who typed it');
   select is(pg_temp.try('update public.pilgrimage_season_places set places = 50'), '42501', 'a number is never typed over');
   select is(pg_temp.try('delete from public.pilgrimage_season_places'), '42501', 'and never deleted');
   select pg_temp.sign_in('a2');
   select is(pg_temp.add('umrah', 'vip', '4'), '42501', 'an employee cannot add a number');
   select is(pg_temp.try('update public.pilgrimage_season_places set is_active = false'), 'no row',
     'and cannot switch one off');
   select pg_temp.sign_in('a4');
   select is(pg_temp.add('umrah', 'vip', '4'), '42501', 'another company cannot add a number here');
   select is(pg_temp.try('update public.pilgrimage_season_places set is_active = false'), 'no row',
     'and cannot switch one off');
   select is((select count(*)::int from public.pilgrimage_season_places), 0, 'and cannot see one');

   -- WHAT COUNTS. Each step adds one trip and names what it moves.
   select pg_temp.sign_in('a2');
   select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 0/0/0/0, umrah economy 2: 0/0/0/0',
     'an employee reads the board, and nothing is used yet');
   reset role;
   select pg_temp.trip(1, 20, 'umrah', 'confirmed', 2, 'economy');
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 2/0/0/0, umrah economy 2: 2/0/0/0',
     'two pilgrims on a confirmed Umrah use two places, in both Umrah numbers');
   reset role;
   select pg_temp.trip(2, 25, 'umrah', 'pending', 1, 'premium', p_aswan => true);
   set local role authenticated;
   select is((select count(*)::int from public.bookings where booking_reference = 'Q243-2'), 0,
     'POSITIVE CONTROL: the Cairo employee cannot open the Aswan booking');
   select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 2/1/0/0, umrah economy 2: 2/0/0/0',
     'but its pilgrim is counted as being arranged, only in the number that covers premium');
   reset role;
   select pg_temp.trip(3, 10, 'umrah', 'in_progress', 1, 'economy');
   select pg_temp.trip(4, 40, 'umrah', 'no_show', 1, 'economy');
   select pg_temp.trip(5, 9, 'umrah', 'confirmed', 1, 'economy');
   select pg_temp.trip(6, 41, 'umrah', 'confirmed', 1, 'economy');
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 4/1/0/0, umrah economy 2: 4/0/0/0',
     'the first and the last day belong to the season, the day before and the day after do not; more than the places is shown, not blocked');
   reset role;
   select pg_temp.trip(7, 20, 'umrah', 'cancelled', 1, 'economy');
   select pg_temp.trip(8, 20, 'umrah', 'confirmed', 1, 'economy', 'cancelled');
   select pg_temp.trip(9, 20, 'umrah', 'confirmed', 1, 'economy', 'void');
   select pg_temp.trip(10, 20, 'umrah', 'confirmed', 1, 'economy', 'refunded');
   select pg_temp.trip(11, 20, 'umrah', 'confirmed', 1, 'economy');
   select pg_temp.sys($q$update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where booking_reference = 'Q243-11'$q$);
   select pg_temp.trip(12, 20, 'umrah', 'confirmed', 3, 'economy', p_rival => true);
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/0/0/0, umrah all 5: 4/1/0/0, umrah economy 2: 4/0/0/0',
     'a cancelled service, a cancelled, void, refunded or archived booking and another company use no place');
   reset role;
   select pg_temp.trip(13, 20, 'hajj', 'draft', 1, 'vip');
   select pg_temp.trip(14, 20, 'umrah', 'confirmed', 0, 'economy');
   select pg_temp.trip(15, null, 'umrah', 'confirmed', 2, 'economy');
   select pg_temp.trip(16, 20, 'hotel', 'confirmed', 0, 'economy');
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 4/1/1/1, umrah economy 2: 4/0/1/1',
     'Hajj is counted apart; a service with no pilgrim and a trip with no date are named, never guessed');
   reset role;
   select pg_temp.sys($q$insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select '24300000-0000-0000-0000-000000000001', pg_temp.item(14), id from public.passengers where family_name = 'Pilgrim' and tenant_id = '24300000-0000-0000-0000-000000000001'$q$);
   select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
   select '24300000-0000-0000-0000-000000000001', pg_temp.item(14), p::uuid, 'economy' from unnest(array['24300000-0000-0000-0000-000000000071','24300000-0000-0000-0000-000000000071','24300000-0000-0000-0000-000000000072']) p$q$);
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 6/1/0/1, umrah economy 2: 6/0/0/1',
     'one traveller written twice on one service is one place');
   reset role;
   select pg_temp.sys($q$update public.booking_item_pilgrimages set is_active = false, removed_at = now(), removed_by = '24300000-0000-0000-0000-000000000011'
    where booking_item_id = pg_temp.item(14)$q$);
   select pg_temp.sys($q$update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.item(1)$q$);
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 4/1/0/1, umrah economy 2: 2/0/1/1',
     'without their programme the two travellers still use two places, and only their category is not known');
   reset role;
   select pg_temp.sys($q$delete from public.booking_item_passengers where booking_item_id = pg_temp.item(14)$q$);
   set local role authenticated;
   select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah all 5: 2/1/1/1, umrah economy 2: 2/0/1/1',
     'removing the travellers or cancelling the service gives the places back');

   -- WHO IS A PERSON. The numbers of the season after are read alone: one trip, four ways.
   reset role;
   select pg_temp.trip(20, 60, 'umrah', 'confirmed', 0, null);
   set local role authenticated;
   select pg_temp.sign_in('a1');
   select is(pg_temp.add('umrah', null, '30', 'Next', 50, 70) || pg_temp.add('umrah', 'economy', '20', 'Next', 50, 70) || pg_temp.add('umrah', 'vip', '10', 'Next', 50, 70), 'donedonedone', 'three numbers for the season after');
   create function pg_temp.next() returns text language sql as $$
     select string_agg(coalesce(program_category_code, 'all') || ' ' || confirmed || '/' || unnamed, ', ' order by program_category_code nulls first)
     from public.pilgrimage_season_board() where season_label = 'Next' $$;
   reset role;
   select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code)
   select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), 'economy' from generate_series(1, 2)$q$);
   set local role authenticated;
   select is(pg_temp.next(), 'all 0/1, economy 0/1, vip 0/1', 'a programme that names nobody is not a person: the service still waits for names');
   reset role;
   select pg_temp.sys($q$insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), id from public.passengers where family_name = 'Pilgrim'$q$);
   set local role authenticated;
   select is(pg_temp.next(), 'all 2/0, economy 2/0, vip 0/0', 'two travellers on the list are two places, in the category written for the whole service');
   reset role;
   select pg_temp.sys($q$insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, passenger_id, program_category_code)
   select '24300000-0000-0000-0000-000000000001', pg_temp.item(20), '24300000-0000-0000-0000-000000000071', c from unnest(array['economy','vip']) c$q$);
   set local role authenticated;
   select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', 'one written in two categories is one person, counted in neither and named as open');
   -- ONE TRAVELLER REPLACED BY ANOTHER on the list, as the correction after issue does it: their programme stays behind.
   reset role;
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code)
   values ('24300000-0000-0000-0000-000000000073', '24300000-0000-0000-0000-000000000001', '24300000-0000-0000-0000-0000000000d1', '73', 'Later', '73 Later', 'adult');
   select pg_temp.sys($q$insert into public.booking_item_pilgrimages (id, tenant_id, booking_item_id, passenger_id, program_category_code)
   values ('24300000-0000-0000-0000-0000000000f2', '24300000-0000-0000-0000-000000000001', pg_temp.item(20), '24300000-0000-0000-0000-000000000072', 'economy')$q$);
   select pg_temp.sys($q$update public.booking_item_passengers set passenger_id = '24300000-0000-0000-0000-000000000073'
    where booking_item_id = pg_temp.item(20) and passenger_id = '24300000-0000-0000-0000-000000000072'$q$);
   set local role authenticated;
   select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', 'the one who came instead takes the place, and the one who left takes none');
   select is(pg_temp.try($q$update public.booking_item_pilgrimages set program_name = 'x' where id = '24300000-0000-0000-0000-0000000000f2'$q$), '23514', 'the programme left behind cannot be changed');
   select is(pg_temp.try($q$update public.booking_item_pilgrimages set is_active = false where id = '24300000-0000-0000-0000-0000000000f2'$q$), 'done', '...but it can be removed');
   select is(pg_temp.next(), 'all 2/0, economy 1/1, vip 0/1', '...and that changes no place');
   reset role;
   select pg_temp.sys($q$update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.item(20)$q$);
   set local role authenticated;
   update public.pilgrimage_season_places set is_active = false where season_label = 'Next';

   -- WHO MAY READ IT.
   select pg_temp.sign_in('a4');
   select is(pg_temp.board(), '', 'another company sees no number of ours');
   select pg_temp.sign_in('ff');
   select is(pg_temp.try('select * from public.pilgrimage_season_board()'), 'P0001', 'a stranger with a login and no company is refused');
   reset role;
   delete from public.role_permissions rp using public.roles r, public.permissions p
    where rp.role_id = r.id and rp.permission_id = p.id and r.code = 'employee' and p.key = 'CREATE_QUOTATION';
   set local role authenticated;
   select pg_temp.sign_in('a2');
   select is(pg_temp.try('select * from public.pilgrimage_season_board()'), '42501',
     'without the permission to quote a trip, the board is refused');

   -- SWITCHING ONE OFF.
   select pg_temp.sign_in('a1');
   select is(pg_temp.try($q$update public.pilgrimage_season_places set is_active = false
     where service_type_code = 'umrah' and program_category_code is null$q$), 'done', 'the CEO switches a wrong number off');
   select is(pg_temp.board(), 'hajj all 9: 0/1/0/0, umrah economy 2: 2/0/1/1', 'and it leaves the board');
   select is(pg_temp.add('umrah', null, '7'), 'done', 'so the right one can be added');
   select is(pg_temp.try($q$update public.pilgrimage_season_places set is_active = true
     where service_type_code = 'umrah' and program_category_code is null and places = 5$q$), '23505',
     'and the wrong one cannot come back beside it');
   select is((select count(*)::int from public.pilgrimage_season_places where places = 5 and not is_active), 1,
     'the wrong number stays on record');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is dee10b6d006e3a189ce6035b874eae22652a03b9.

15. Check whether `apps/web/e2e/quotation-lines.spec.ts` contains `import type { APIRequestContext, Browser, Page } from "@playwright/test";`; if so record Already Applied when its Git blob is dbbfedf963c136758d81945eae1c8b41d9b1862f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the quotation lines, cost and supplier), and change nothing else:

   ```text
   import type { APIRequestContext, Browser, Page } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { expect, test } from "./fixtures";
   import { as, capture, count, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
   import { api, expectAccessible } from "./support";

   // What the database decides (who may add, whose cost it is, the approved price) is proven in
   // supabase/tests/237 and 238; these tests check that the screen offers it rightly and that a press reaches it once.

   const b = en.Bookings;
   const EGP = "Cost (EGP)";
   type Db = ReturnType<typeof api>;

   const made = async (answer: Awaited<ReturnType<Db["rpc"]>>) => {
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   };

   async function signedIn(page: Page, request: APIRequestContext) {
     await as(page, "seller");
     return api(request, await tokenOf(page.context()));
   }

   async function withStaff<T>(browser: Browser, who: "manager", work: (db: Db, page: Page) => Promise<T>) {
     const context = await browser.newContext();
     try {
       const page = await context.newPage();
       await as(page, who);
       return await work(api(page.request, await tokenOf(context)), page);
     } finally {
       await context.close();
     }
   }

   /** The finance manager approves a price through the same function the screen calls; finance.spec.ts owns that person's sign-in. */
   const approvePrice = (request: string) =>
     sql(
       `begin; select set_config('request.jwt.claims', json_build_object('sub', auth_user_id, 'aal', 'aal2')::text, true) from public.users where id = '${userId("cashier")}'; ` +
         `set local role authenticated; select public.review_finance_approval('${request}', 'approved'); commit;`,
     );

   /** A booking of the seller's; with prices, on an accepted quotation holding one hotel line per price. */
   async function book(db: Db, what: string, prices: number[]) {
     const title = unique(what);
     const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: title, p_branch_id: SINAI.branch }));
     let quotation: string | undefined;
     if (prices.length) {
       quotation = await made(await db.rpc("create_quotation", { p_customer_id: customer, p_currency_code: "EGP" }));
       for (const [i, price] of prices.entries()) {
         await made(
           await db.rpc("add_quotation_item", {
             p_quotation_id: quotation,
             p_service_type_code: "hotel",
             p_unit_price: price,
             p_quantity: 2,
             p_description: `Hotel ${i + 1}`,
           }),
         );
       }
       for (const status of ["sent", "accepted"]) {
         const moved = await db.rpc("advance_quotation", { p_quotation_id: quotation, p_to_status: status });
         expect(moved.ok(), await moved.text()).toBe(true);
       }
     }
     return made(
       await db.rpc("create_booking", {
         p_customer_id: customer,
         p_title: title,
         p_branch_id: SINAI.branch,
         p_department_id: SINAI.sales,
         ...(quotation ? { p_quotation_id: quotation } : {}),
       }),
     );
   }

   const cancel = async (db: Db, booking: string) => {
     const done = await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: "cancelled", p_reason: "e2e cleanup" });
     expect(done.ok(), await done.text()).toBe(true);
   };
   const services = (booking: string) =>
     sql(`select string_agg(selling_amount::float8 || '/' || cost_amount::float8, ' ' order by selling_amount) from public.booking_items where booking_id = '${booking}'`);
   const events = (item: string, code: string) => count(`select count(*) from public.events where entity_id = '${item}' and event_type_code = '${code}'`);
   const addForm = (page: Page) => page.getByRole("form", { name: b.addQuotationLines });

   test("an accepted quotation's services go into its booking once, at their agreed prices", async ({ page, request, context }) => {
     const db = await signedIn(page, request);
     const booking = await book(db, "Quoted trip", [900, 150]);

     await page.goto(`/en/app/bookings/${booking}`);
     await expect(addForm(page).getByRole("heading")).toHaveText(/^2 services in quotation \S+ not booked yet$/);
     await expect(addForm(page).getByRole("listitem")).toHaveCount(2);
     await expect(addForm(page).getByRole("listitem").first()).toContainText("1,800");
     await expectAccessible(page);
     const stale = await context.newPage();
     await stale.goto(`/en/app/bookings/${booking}`);
     await expect(addForm(stale)).toBeVisible();

     // The same press arriving twice at once, then a press on a page that was open all along: still one set of services.
     const send = await capture(page, () => addForm(page).getByRole("button", { name: b.addQuotationLines }).click());
     for (const answer of await Promise.all([send(page.request), send(page.request)])) expect(answer.status()).toBeLessThan(400);
     expect(services(booking)).toBe("300/0 1800/0");
     await addForm(stale).getByRole("button", { name: b.addQuotationLines }).click();
     await expect(addForm(stale)).toHaveCount(0);
     await expect(writeError(stale)).toHaveCount(0);
     expect(services(booking)).toBe("300/0 1800/0");
     await stale.close();

     await page.goto(`/en/app/bookings/${booking}`);
     await expect(page.getByTestId("booking-item")).toHaveCount(2);
     await expect(page.getByTestId("booking-item").first()).toContainText(b.fromQuotation);
     await expect(addForm(page)).toHaveCount(0);
     await cancel(db, booking);
   });

   test("a booking with services typed by hand asks which of the quotation's to add, and books none of them twice", async ({ page, request, context }) => {
     const db = await signedIn(page, request);
     const booking = await book(db, "Typed trip", [900, 150]);
     const early = await context.newPage();
     await early.goto(`/en/app/bookings/${booking}`);
     await expect(addForm(early)).toBeVisible();
     await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: "tour_package", p_currency_code: "EGP", p_cost_amount: 0, p_selling_amount: 1800 }));

     // The whole trip was typed as one package. The page opened before that would have booked its hotels again.
     await addForm(early).getByRole("button", { name: b.addQuotationLines }).click();
     await expect(writeError(early)).toHaveText(en.Crm.write.error.stale);
     expect(services(booking)).toBe("1800/0");
     await early.close();

     await page.goto(`/en/app/bookings/${booking}`);
     await expect(addForm(page)).toContainText(b.quotationLinesChoose);
     const ticks = addForm(page).getByRole("checkbox");
     await expect(ticks).toHaveCount(2);
     // No service here has the kind of a quoted line, and still nothing is ticked for the person.
     for (const tick of await ticks.all()) await expect(tick).not.toBeChecked();
     await expectAccessible(page);
     const press = () => addForm(page).getByRole("button", { name: b.addChosenLines }).click();
     await press();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
     expect(services(booking)).toBe("1800/0");
     await ticks.nth(1).check();
     await press();
     await expect.poll(() => services(booking)).toBe("300/0 1800/0");
     await expect(ticks).toHaveCount(1);
     await cancel(db, booking);
   });

   test("the panel is offered only while a booking is open and has a quotation", async ({ page, request }) => {
     const db = await signedIn(page, request);
     const plain = await book(db, "Unquoted trip", []);
     await page.goto(`/en/app/bookings/${plain}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(addForm(page)).toHaveCount(0);
     await cancel(db, plain);

     const ended = await book(db, "Ended trip", [900]);
     await page.goto(`/ar/app/bookings/${ended}`);
     await expect(page.getByRole("form", { name: ar.Bookings.addQuotationLines })).toBeVisible();
     await expectAccessible(page);
     await cancel(db, ended);
     await page.goto(`/ar/app/bookings/${ended}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(page.getByRole("form", { name: ar.Bookings.addQuotationLines })).toHaveCount(0);
   });

   test("a seller enters the cost of a service they booked, a manager its supplier, and each change is recorded", async ({ page, request, browser }) => {
     const db = await signedIn(page, request);
     const name = unique("Nile Hotel");
     const supplier = await withStaff(browser, "manager", async (manager) =>
       made(await manager.rpc("create_supplier", { p_name: name, p_supplier_type_code: "general_supplier" })),
     );
     const booking = await book(db, "Costed trip", [900]);
     await page.goto(`/en/app/bookings/${booking}`);
     await addForm(page).getByRole("button", { name: b.addQuotationLines }).click();
     await expect(addForm(page)).toHaveCount(0);
     const item = sql(`select id from public.booking_items where booking_id = '${booking}'`);
     const saved = () => sql(`select cost_amount::float8 || '/' || coalesce(supplier_id::text, '') from public.booking_items where id = '${item}'`);
     const card = page.getByTestId("booking-item");

     let form = await unfold(page, b.costAndSupplier, card);
     await expect(form.getByLabel(EGP)).toHaveValue("0");
     await form.getByLabel(EGP).fill("1500.5");
     await form.getByRole("button", { name: b.saveCost }).click();
     await expect.poll(saved).toBe("1500.5/");
     expect(events(item, "booking_item_cost_entered")).toBe(1);
     expect(events(item, "booking_item_supplier_assigned")).toBe(0);

     // Choosing the supplier is not the seller's: the page does not offer it and the database refuses it.
     await page.goto(`/en/app/bookings/${booking}`);
     form = await unfold(page, b.costAndSupplier, card);
     await expect(form.getByLabel(EGP)).toHaveValue("1500.5");
     await expect(form.getByLabel(b.supplier)).toHaveCount(0);
     const refused = await db.patch(`booking_items?id=eq.${item}&select=id`, { supplier_id: supplier });
     expect(refused.status(), await refused.text()).toBe(403);
     expect(saved()).toBe("1500.5/");

     await withStaff(browser, "manager", async (_, theirs) => {
       const line = theirs.getByTestId("booking-item");
       await theirs.goto(`/en/app/bookings/${booking}`);
       form = await unfold(theirs, b.costAndSupplier, line);
       await form.getByLabel(b.supplier).selectOption({ label: name });
       await form.getByRole("button", { name: b.saveCost }).click();
       await expect.poll(saved).toBe(`1500.5/${supplier}`);
       expect(events(item, "booking_item_cost_entered")).toBe(1);
       expect(events(item, "booking_item_supplier_assigned")).toBe(1);
       await theirs.goto(`/ar/app/bookings/${booking}`);
       form = await unfold(theirs, ar.Bookings.costAndSupplier, line);
       await expect(form.getByLabel(ar.Bookings.supplier)).toHaveValue(supplier);
       await expectAccessible(theirs);
     });
     await cancel(db, booking);
   });

   test("another person's cost and an approved cost are not offered, and the database refuses them", async ({ page, request, browser }) => {
     const db = await signedIn(page, request);
     const booking = await book(db, "Guarded trip", [900]);
     await made(await db.rpc("add_quotation_lines_to_booking", { p_booking_id: booking }));
     const item = sql(`select id from public.booking_items where booking_id = '${booking}'`);
     const cost = () => sql(`select cost_amount::float8 from public.booking_items where id = '${item}'`);

     await withStaff(browser, "manager", async (manager, theirs) => {
       await theirs.goto(`/en/app/bookings/${booking}`);
       await expect(theirs.getByTestId("booking-item")).toHaveCount(1);
       await expect(theirs.locator(`[id="${item}-cost-amount"]`)).toHaveCount(0);
       const refused = await manager.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 5 });
       expect(refused.status(), await refused.text()).toBe(403);
     });
     expect(cost()).toBe("0");

     // Control: the same change by the person who booked it goes through until the price is approved.
     expect((await db.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 1500 })).status()).toBe(200);
     await page.goto(`/en/app/bookings/${booking}`);
     await expect(page.locator(`[id="${item}-cost-amount"]`)).toHaveCount(1);
     const asked = await made(await db.rpc("request_finance_approval", { p_booking_item_id: item, p_reason: "Supplier prepayment" }));
     approvePrice(asked);
     expect(sql(`select cost_locked_at is not null from public.booking_items where id = '${item}'`)).toBe("t");
     await page.goto(`/en/app/bookings/${booking}`);
     await expect(page.getByTestId("booking-item")).toHaveCount(1);
     await expect(page.locator(`[id="${item}-cost-amount"]`)).toHaveCount(0);
     const late = await db.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 5 });
     expect(late.status(), await late.text()).toBe(403);
     expect(cost()).toBe("1500");
     await cancel(db, booking);
   });
   ```

   The resulting file's Git blob is dbbfedf963c136758d81945eae1c8b41d9b1862f.

16. Check whether `apps/web/e2e/packages.spec.ts` contains `import type { APIResponse, Page } from "@playwright/test";`; if so record Already Applied when its Git blob is 4f95ea1749a9e448e05e106fecbe57418f730ef9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the packages), and change nothing else:

   ```text
   import type { APIResponse, Page } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { expect, test } from "./fixtures";
   import {
     as,
     capture,
     count,
     SINAI,
     sql,
     tokenOf,
     unfold,
     unique,
     writeError,
   } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   const S = en.Settings;
   const Q = en.Quotations;

   const made = async (answer: APIResponse) => {
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   };
   const hotelLine = [
     {
       service_type_code: "hotel",
       price_per_person: "900",
       description: "Two nights",
     },
   ];
   const newPackage = (name: string, lines: object[] = hotelLine) => ({
     p_package_id: null,
     p_name: name,
     p_nights: 2,
     p_currency_code: "EGP",
     p_is_active: true,
     p_lines: lines,
     p_seen_updated_at: null,
   });
   const versionOf = (id: string) =>
     sql(
       `select to_json(updated_at)#>>'{}' from public.trip_packages where id = '${id}'`,
     );
   const packagesNamed = (name: string) =>
     count(`select count(*) from public.trip_packages where name = '${name}'`);
   const linesOf = (id: string) =>
     sql(`select string_agg(service_type_code || '|' || coalesce(program_category_code, '-') || '|' || price_per_person::numeric(19,2)
       || '|' || coalesce(description, '-'), ';' order by sort_order) from public.trip_package_lines where package_id = '${id}'`);
   const itemsOf = (quotation: string) =>
     sql(`select coalesce(string_agg(service_type_code || '|' || quantity::numeric(19,0) || '|' || unit_price::numeric(19,2), ';'
       order by service_type_code), '') from public.quotation_items where quotation_id = '${quotation}'`);

   /** The planner signs in and turns on the second step, which every write in Settings and Quotations asks for. */
   async function enrol(
     page: Page,
     project: string,
     halfway: () => Promise<void>,
   ) {
     await signIn(page, "en", accountEmail(project, "planner"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await halfway();
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);
   }

   test("a manager prices a trip once, a draft quotation takes it whole, and nothing is added twice", async ({
     page,
     request,
     browser,
   }) => {
     test.setTimeout(300_000);
     const name = unique("Dahab weekend");
     const refused = unique("Refused");

     // A password alone writes nothing, even for the person who may keep packages.
     await enrol(page, test.info().project.name, async () => {
       const half = api(request, await tokenOf(page.context()));
       const answer = await half.rpc("save_trip_package", newPackage(refused));
       expect(answer.ok(), await answer.text()).toBe(false);
     });
     const db = api(request, await tokenOf(page.context()));

     // Three lines, the last one a pilgrimage with its category.
     await page.goto("/en/app/settings");
     const add = await unfold(page, S.packageAdd);
     await add.getByLabel(S.packageName).fill(name);
     await add.getByLabel(S.packageNights).fill("2");
     await add.locator("#package-new-l0-service").selectOption("flight_ticket");
     await add.locator("#package-new-l0-price").fill("1500.50");
     await add.getByRole("button", { name: S.packageAddLine }).click();
     await add.locator("#package-new-l1-service").selectOption("hotel");
     await add.locator("#package-new-l1-price").fill("900");
     await add.locator("#package-new-l1-text").fill("Two nights, breakfast");
     await add.getByRole("button", { name: S.packageAddLine }).click();
     await expect(add.locator("#package-new-l2-category")).toHaveCount(0);
     await add.locator("#package-new-l2-service").selectOption("umrah");
     await add.locator("#package-new-l2-category").selectOption("standard");
     await add.locator("#package-new-l2-price").fill("100");
     await add.getByRole("button", { name: S.packageSave }).click();

     const row = page
       .getByTestId("settings-packages")
       .locator("details")
       .filter({ hasText: name });
     await expect(row).toBeVisible();
     expect(packagesNamed(name)).toBe(1);
     const id = sql(`select id from public.trip_packages where name = '${name}'`);
     expect(linesOf(id)).toBe(
       "flight_ticket|-|1500.50|-;hotel|-|900.00|Two nights, breakfast;umrah|standard|100.00|-",
     );
     await expect(row.locator("summary")).toContainText("2 nights");
     await expect(row.locator("summary")).toContainText("2,500.50");
     await expect(add.getByLabel(S.packageName)).toHaveValue("");
     await expectAccessible(page);

     // The same page open twice: the first save wins, the second is told and changes nothing.
     const other = await page.context().newPage();
     await other.goto("/en/app/settings");
     const late = await unfold(other, name);
     const form = await unfold(page, name);
     await form
       .getByRole("button", { name: S.packageRemoveLine.replace("{number}", "3") })
       .click();
     await form.getByRole("button", { name: S.packageSave }).click();
     await expect(row.locator("summary")).toContainText("2,400.50");
     expect(linesOf(id)).toBe(
       "flight_ticket|-|1500.50|-;hotel|-|900.00|Two nights, breakfast",
     );
     await late.getByLabel(S.packageNights).fill("9");
     await late.getByRole("button", { name: S.packageSave }).click();
     await expect(writeError(other)).toHaveText(en.Crm.write.error.stale);
     await other.close();
     expect(
       sql(`select nights from public.trip_packages where id = '${id}'`),
     ).toBe("2");
     expect(linesOf(id).split(";")).toHaveLength(2);

     // A draft takes the package for three travellers; the same press sent again adds nothing more.
     const customer = await made(
       await db.rpc("create_customer", {
         p_customer_type_code: "person",
         p_full_name: unique("Package buyer"),
         p_branch_id: SINAI.branch,
       }),
     );
     const draft = async () =>
       made(
         await db.rpc("create_quotation", {
           p_customer_id: customer,
           p_currency_code: "EGP",
         }),
       );
     const quotation = await draft();
     await page.goto(`/en/app/quotations/${quotation}`);
     const use = page.getByRole("form", { name: Q.usePackage });
     await use.locator("#use-package").selectOption(id);
     await use.locator("#use-travellers").fill("3");
     await expectAccessible(page);
     const press = await capture(page, () =>
       use.getByRole("button", { name: Q.usePackageAdd }).click(),
     );
     expect(itemsOf(quotation)).toBe("");
     for (let i = 0; i < 2; i++)
       expect((await press(page.request)).status()).toBeLessThan(400);
     expect(itemsOf(quotation)).toBe("flight_ticket|3|1500.50;hotel|3|900.00");
     await page.reload();
     await expect(page.getByTestId("quotation-item")).toHaveCount(2);
     await expect(
       page
         .getByTestId("quotation-item")
         .filter({ hasText: "Two nights, breakfast" }),
     ).toHaveCount(1);

     // A draft left open while the package's price changes: the old price on the screen is not taken for the new one.
     const waiting = await draft();
     await page.goto(`/en/app/quotations/${waiting}`);
     await use.locator("#use-package").selectOption(id);
     const seen = versionOf(id);
     const dearer = await db.rpc("save_trip_package", {
       ...newPackage(name, [
         { service_type_code: "flight_ticket", price_per_person: "1500.50" },
         {
           service_type_code: "hotel",
           price_per_person: "950",
           description: "Two nights, breakfast",
         },
       ]),
       p_package_id: id,
       p_seen_updated_at: seen,
     });
     expect(dearer.ok(), await dearer.text()).toBe(true);
     expect(versionOf(id)).not.toBe(seen);
     await use.getByRole("button", { name: Q.usePackageAdd }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
     expect(itemsOf(waiting)).toBe("");
     await page.reload();
     await use.locator("#use-package").selectOption(id);
     await use.getByRole("button", { name: Q.usePackageAdd }).click();
     await expect
       .poll(() => itemsOf(waiting))
       .toBe("flight_ticket|1|1500.50;hotel|1|950.00");

     // The seller may use a package but not keep one; another company can do neither, nor see it.
     for (const who of ["seller", "other"] as const) {
       const context = await browser.newContext();
       const theirs = await context.newPage();
       await as(theirs, who);
       const them = api(request, await tokenOf(context));
       const saved = await them.rpc("save_trip_package", newPackage(refused));
       expect(saved.ok(), `${who} saved a package`).toBe(false);
       if (who === "other") {
         const seen = await them.get(`trip_packages?id=eq.${id}&select=id`);
         expect(await seen.json()).toEqual([]);
         const used = await them.rpc("add_package_to_quotation", {
           p_quotation_id: quotation,
           p_package_id: id,
           p_travellers: 1,
           p_lines_seen: 2,
           p_package_seen: versionOf(id),
         });
         expect(used.ok(), "another company used the package").toBe(false);
         expect(await used.text()).toContain("not in your tenant");
       }
       await context.close();
     }
     expect(packagesNamed(refused)).toBe(0);
     expect(itemsOf(quotation)).toBe("flight_ticket|3|1500.50;hotel|3|900.00");

     // Retired: it says so in Settings, a new draft no longer offers it, and a direct call is refused.
     await page.goto("/en/app/settings");
     const retire = await unfold(page, name);
     await retire.getByLabel(S.packageActive).uncheck();
     await retire.getByRole("button", { name: S.packageSave }).click();
     await expect(row.locator("summary")).toContainText(S.packageRetired);
     const second = await draft();
     await page.goto(`/en/app/quotations/${second}`);
     await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
     await expect(
       page.locator("#use-package option").filter({ hasText: name }),
     ).toHaveCount(0);
     const direct = await db.rpc("add_package_to_quotation", {
       p_quotation_id: second,
       p_package_id: id,
       p_travellers: 1,
       p_lines_seen: 0,
       p_package_seen: versionOf(id),
     });
     expect(direct.ok()).toBe(false);
     expect(await direct.text()).toContain("retired");
     expect(itemsOf(second)).toBe("");

     await page.goto("/ar/app/settings");
     await expect(
       page.getByRole("heading", { name: ar.Settings.packages }),
     ).toBeVisible();
     await expect(
       page
         .getByTestId("settings-packages")
         .locator("details")
         .filter({ hasText: name }),
     ).toContainText(ar.Settings.packageRetired);
     await expectAccessible(page);
   });
   ```

   The resulting file's Git blob is 4f95ea1749a9e448e05e106fecbe57418f730ef9.

17. Check whether `apps/web/e2e/trip-link.spec.ts` contains `import ar from "../messages/ar.json";`; if so record Already Applied when its Git blob is 64081754b0d773d019d60af9139c067473d61c61, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the trip link), and change nothing else:

   ```text
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { randomInt } from "node:crypto";
   import { expect, scriptless, test } from "./fixtures";
   import { as, count, SINAI, sql, tokenOf, unique } from "./staff";
   import { api, expectAccessible } from "./support";

   const T = en.Trip;
   const REFERENCE = "SECRETPNR";
   const PRICE = "9876.5";

   const day = (n: number) =>
     new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + n * 86_400_000));

   test("a customer opens the trip link signed out, sees only the trip, and loses it when it is stopped", async ({ page, request, browser }) => {
     test.setTimeout(90_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const made = async (answer: Awaited<ReturnType<typeof db.rpc>>) => {
       expect(answer.status(), await answer.text()).toBe(200);
       return (await answer.json()) as string;
     };
     // A number of this run's own: one that another customer already holds is not this customer's, and gets no message.
     const PHONE = `+2010${randomInt(10_000_000, 99_999_999)}`;
     const name = unique("Hidden Customer");
     const title = unique("Hidden Title");
     const hotel = unique("Sea View");
     const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch }));
     await made(await db.rpc("add_customer_contact_method", { p_customer_id: customer, p_contact_method_type_code: "primary_phone", p_value: PHONE, p_is_primary: true }));
     const booking = await made(
       await db.rpc("create_booking", {
         p_customer_id: customer,
         p_title: title,
         p_branch_id: SINAI.branch,
         p_department_id: SINAI.sales,
         p_travel_start_date: day(20),
         p_travel_end_date: day(25),
         p_destination_country_code: "TR",
         p_destination_city: "Istanbul",
       }),
     );
     for (const service of ["flight_ticket", "hotel"])
       await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: service, p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: Number(PRICE) }));
     const item = (service: string) => `(select id from public.booking_items where booking_id = '${booking}' and service_type_code = '${service}')`;
     sql(`insert into public.booking_item_flight_segments (tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, booking_reference)
       select tenant_id, id, 1, 'MS', '737', 'CAI', 'IST', '${day(20)} 13:30 Africa/Cairo', '${REFERENCE}' from public.booking_items where id = ${item("flight_ticket")}`);
     sql(`insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, confirmation_number)
       select tenant_id, id, '${hotel}', 'Istanbul', 'TR', '${day(20)}', '${day(25)}', '${REFERENCE}' from public.booking_items where id = ${item("hotel")}`);

     // The staff side: make one, and its address is shown once.
     await page.goto(`/en/app/bookings/${booking}`);
     const card = page.getByTestId("trip-link");
     await expect(card.getByRole("status")).toHaveText(T.staff.none);
     await expect(card.getByRole("button", { name: T.staff.stop })).toHaveCount(0);
     await card.getByRole("button", { name: T.staff.make }).click();
     const address = card.getByLabel(T.staff.address);
     await expect(address).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
     await expect(card.getByRole("status")).toContainText("One link is working");
     const url = await address.inputValue();
     const code = url.slice(-32);
     expect(count(`select count(*) from public.trip_links where booking_id = '${booking}' and code_hash = extensions.digest('${code}', 'sha256') and stopped_at is null`)).toBe(1);
     for (const [language, label] of Object.entries(T.staff.language)) {
       const href = new URL((await card.getByRole("link", { name: label }).getAttribute("href")) as string);
       expect(href.origin + href.pathname).toBe(`https://wa.me/${PHONE.slice(1)}`);
       expect(href.searchParams.get("text")).toContain(url.replace("/en/trip/", `/${language}/trip/`));
     }
     await expectAccessible(page);
     await page.reload();
     await expect(card.getByRole("status")).toContainText("One link is working");
     await expect(address).toHaveCount(0);

     // The customer's side: another browser with no session, and no JavaScript.
     const visitor = await browser.newContext({ javaScriptEnabled: false });
     const phone = await visitor.newPage();
     scriptless.add(phone);
     const answer = await phone.goto(url);
     expect(answer?.status()).toBe(200);
     // No copy is kept on the way or in the browser, so a stopped link is closed at the next opening.
     expect(answer?.headers()["cache-control"]).toMatch(/no-store/);
     await expect(phone.getByRole("heading", { level: 1 })).toHaveText(/Istanbul/);
     await expect(phone.getByText(hotel)).toBeVisible();
     await expect(phone.getByText("MS737")).toBeVisible();
     await expect(phone.getByText(/1:30\sPM/)).toBeVisible();
     await expect(phone.locator("[data-confirmed]")).toHaveText([T.arranging, T.arranging]);
     await expect(phone.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
     await expect(phone.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
     // The whole answer, its scripts included, holds nothing the page does not say.
     const sent = (await answer?.text()) ?? "";
     const reference = sql(`select booking_reference from public.bookings where id = '${booking}'`);
     for (const secret of [name, title, REFERENCE, reference, PRICE, "9,876", booking, customer]) expect(sent.includes(secret), secret).toBe(false);
     await phone.goto(url.replace("/en/trip/", "/ar/trip/"));
     await expect(phone.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(phone.getByRole("heading", { level: 2, name: ar.Trip.services })).toBeVisible();
     expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

     // A wrong address and a stopped one say the same thing.
     const closed = async (to: string) => {
       await phone.goto(to);
       await expect(phone.getByTestId("trip-closed")).toContainText(T.closed);
       await expect(phone.getByText(hotel)).toHaveCount(0);
       return phone.getByTestId("trip-closed").innerText();
     };
     const wrong = await closed(url.replace(code, "0".repeat(32)));
     await card.getByRole("button", { name: T.staff.stop }).click();
     await expect(card.getByRole("status")).toHaveText(T.staff.none);
     expect(await closed(url)).toBe(wrong);
     expect(await closed(url.replace(code, "not-a-code"))).toBe(wrong);
     await visitor.close();

     // With JavaScript the public page passes the accessibility check too.
     await card.getByRole("button", { name: T.staff.make }).click();
     await expect(address).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
     await page.goto(await address.inputValue());
     await expect(page.getByText(hotel)).toBeVisible();
     await expectAccessible(page);
     await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: "cancelled", p_reason: "e2e cleanup" });
     await page.reload();
     await expect(page.getByTestId("trip-closed")).toBeVisible();
   });

   test("a finished trip's link can still be stopped, and a number another customer holds gets no message", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const made = async (answer: Awaited<ReturnType<typeof db.rpc>>) => {
       expect(answer.status(), await answer.text()).toBe(200);
       return (await answer.json()) as string;
     };
     const shared = `+2011${randomInt(10_000_000, 99_999_999)}`;
     const newCustomer = async () => {
       const id = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Family phone"), p_branch_id: SINAI.branch }));
       await made(await db.rpc("add_customer_contact_method", { p_customer_id: id, p_contact_method_type_code: "primary_phone", p_value: shared, p_is_primary: true }));
       return id;
     };
     const [, customer] = [await newCustomer(), await newCustomer()];
     expect(sql(`select primary_phone is null from public.customers where id = '${customer}'`)).toBe("t");
     const booking = await made(
       await db.rpc("create_booking", { p_customer_id: customer, p_title: unique("Finished trip"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales, p_travel_start_date: day(1), p_travel_end_date: day(5) }),
     );
     await page.goto(`/en/app/bookings/${booking}`);
     const card = page.getByTestId("trip-link");
     await card.getByRole("button", { name: T.staff.make }).click();
     await expect(card.getByLabel(T.staff.address)).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
     for (const label of Object.values(T.staff.language)) await expect(card.getByRole("link", { name: label })).toHaveCount(0);
     await expect(page.getByTestId("whatsapp")).toHaveCount(0);

     // Saved as this customer's WhatsApp the number is still the other one's; a WhatsApp number of their own brings the messages back.
     const whatsapp = await made(await db.rpc("add_customer_contact_method", { p_customer_id: customer, p_contact_method_type_code: "whatsapp", p_value: shared, p_is_primary: true }));
     await page.reload();
     await expect(card.getByRole("status")).toContainText("One link is working");
     await expect(page.getByTestId("whatsapp")).toHaveCount(0);
     const own = `+2012${randomInt(10_000_000, 99_999_999)}`;
     sql(`update public.customer_contact_methods set value = '${own}' where id = '${whatsapp}'`);
     await page.reload();
     await page.getByTestId("whatsapp").click();
     const messages = page.getByRole("menuitem");
     await expect(messages.first()).toBeVisible();
     for (const message of await messages.all()) await expect(message).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${own.slice(1)}\\?text=.+`));

     const advance = async (to: string) => {
       const moved = await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: to });
       expect(moved.ok(), await moved.text()).toBe(true);
     };
     await advance("pending_approval");
     sql(`update public.bookings set booking_status_code = 'confirmed' where id = '${booking}'`);
     for (const to of ["in_progress", "completed"]) await advance(to);
     await page.reload();
     await expect(card.getByRole("status")).toContainText("One link is working");
     await expect(card.getByRole("button", { name: T.staff.make })).toHaveCount(0);
     await expectAccessible(page);
     await card.getByRole("button", { name: T.staff.stop }).click();
     await expect(card).toHaveCount(0);
     expect(count(`select count(*) from public.trip_links where booking_id = '${booking}' and stopped_at is null`)).toBe(0);
   });
   ```

   The resulting file's Git blob is 64081754b0d773d019d60af9139c067473d61c61.

18. Check whether `apps/web/e2e/copy-quotation.spec.ts` contains `import { expect, test } from "./fixtures";`; if so record Already Applied when its Git blob is 7d1979b8d5b389dcef5da0e31f19de5a3ca85846, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the copy), and change nothing else:

   ```text
   import { expect, test } from "./fixtures";
   import en from "../messages/en.json";
   import { as, capture, count, SINAI, sql, tokenOf, unique, userId } from "./staff";
   import { api, expectAccessible } from "./support";

   // Copying a quotation (copy_quotation): chosen lines of an earlier one become one new draft, all of them or nothing. Every
   // rule is the database's; these tests check what the screen offers, sends and says.
   const Q = en.Quotations;
   const PRICE = Q.unitPrice.replace("{currency}", "EGP");
   const quotationsOf = (customer: string) => count(`select count(*) from public.quotations where customer_id = '${customer}'`);
   const field = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
   const lines = (id: string) =>
     sql(`select string_agg(service_type_code || '|' || quantity::float8 || '|' || unit_price::float8 || '|' || coalesce(description, ''), ';' order by created_at, id) from public.quotation_items where quotation_id = '${id}'`);

   async function customer(db: ReturnType<typeof api>, name: string, branch: string = SINAI.branch) {
     const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: branch });
     expect(made.status(), await made.text()).toBe(200);
     return (await made.json()) as string;
   }

   /** A draft of these lines for a customer, made as the caller. */
   async function quotation(db: ReturnType<typeof api>, customerId: string, currency: string, items: [string, number, number, string][]) {
     const made = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: currency });
     expect(made.status(), await made.text()).toBe(200);
     const id: string = await made.json();
     for (const [service, quantity, price, text] of items) {
       const added = await db.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: service, p_quantity: quantity, p_unit_price: price, p_description: text });
       expect(added.status(), await added.text()).toBe(200);
     }
     return id;
   }

   test("a seller copies a quotation for another customer, choosing and pricing each line", async ({ page, request }) => {
     test.setTimeout(120_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const fullName = unique("Tarek Zaki");
     const [first, second] = [await customer(db, unique("Salma Adel")), await customer(db, fullName)];
     const id = await quotation(db, first, "EGP", [
       ["hotel", 3, 1000, "Dahab hotel"],
       ["flight_ticket", 2, 500, "Return flights"],
       ["transport", 1, 200, "Airport car"],
     ]);
     const source = `${lines(id)} ${field(id, "total_amount")} ${field(id, "updated_at")}`;

     // Copy keeps the customer and offers every line; "Another customer" keeps the lines through the search and the pick.
     await page.goto(`/en/app/quotations/${id}`);
     await page.getByRole("link", { name: Q.copy, exact: true }).click();
     await expect(page.getByText(Q.copyFrom.replace("{number}", field(id, "quotation_number")))).toBeVisible();
     const copied = page.getByTestId("copied-line");
     await expect(copied).toHaveCount(3);
     await page.getByRole("link", { name: Q.copyOther }).click();
     await page.getByRole("searchbox", { name: Q.pick }).fill(fullName);
     await page.getByRole("search", { name: Q.pick }).getByRole("button", { name: en.Crm.searchSubmit }).click();
     await page.getByTestId("quote-customer").filter({ hasText: fullName }).getByRole("link").click();
     await expect(page).toHaveURL(new RegExp(`from=${id}`));
     const form = page.getByRole("form", { name: Q.new });
     await expect(form.getByText(fullName)).toBeVisible();
     await expect(copied).toHaveCount(3);
     await expectAccessible(page);

     // One line left out, one price changed; the post sent twice: one draft, the two lines in order and their total.
     await copied.nth(1).getByRole("checkbox", { name: Q.copyUse }).uncheck();
     await expect(copied.nth(1).getByLabel(PRICE)).toBeDisabled();
     await copied.nth(0).getByLabel(PRICE).fill("1100.50");
     const create = await capture(page, () => form.getByRole("button", { name: Q.create }).click());
     // The dearer option, prepared in another form before this one is sent.
     await page.goto(page.url());
     await copied.nth(0).getByLabel(PRICE).fill("1900");
     const dearer = await capture(page, () => form.getByRole("button", { name: Q.create }).click());
     expect(quotationsOf(second)).toBe(0);
     for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
     expect(quotationsOf(second)).toBe(1);
     const copy = sql(`select id from public.quotations where customer_id = '${second}'`);
     expect(lines(copy)).toBe("hotel|3|1100.5|Dahab hotel;transport|1|200|Airport car");
     expect(`${field(copy, "quotation_status_code")} ${Number(field(copy, "total_amount"))}`).toBe("draft 3501.5");
     for (let i = 0; i < 2; i++) expect((await dearer(page.request)).status()).toBeLessThan(400);
     expect.soft(sql(`select string_agg(trim_scale(total_amount)::text, ' ' order by total_amount) from public.quotations where customer_id = '${second}'`)).toBe("3501.5 6900");
     expect(`${lines(id)} ${field(id, "total_amount")} ${field(id, "updated_at")}`).toBe(source);

     // The new draft shows its lines in that order.
     await page.goto(`/en/app/quotations/${copy}`);
     await expect(page.getByTestId("quotation-item")).toHaveCount(2);
     await expect(page.getByTestId("quotation-item").first()).toContainText("Dahab hotel");

     // Arabic, at this width.
     await page.goto(`/ar/app/quotations/new?from=${id}&customer=${first}`);
     await expect(copied).toHaveCount(3);
     await expectAccessible(page);
     expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
   });

   test("a copy with one refused line, or with no line, makes no quotation and keeps what was typed", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const buyer = await customer(db, unique("Mona Hafez"));
     const id = await quotation(db, buyer, "EGP", [["hotel", 1, 1000, "Dahab hotel"], ["visa", 1, 900, "Tourist visa"], ["transport", 1, 200, "Airport car"]]);
     await page.goto(`/en/app/quotations/new?from=${id}&customer=${buyer}`);
     const form = page.getByRole("form", { name: Q.new });
     const copied = page.getByTestId("copied-line");
     const send = () => form.getByRole("button", { name: Q.create }).click();

     // The database cannot hold this line's total: the two good lines are not kept either.
     await copied.nth(2).getByRole("checkbox", { name: Q.copyUse }).uncheck();
     await copied.nth(1).getByLabel(Q.quantity).fill("10000");
     await copied.nth(1).getByLabel(PRICE).fill("999999999999");
     await send();
     await expect(form.locator("[data-error]")).toBeVisible();
     expect(quotationsOf(buyer)).toBe(1);
     await expect(copied.nth(1).getByLabel(PRICE)).toHaveValue("999999999999");
     await expect(copied.nth(2).getByRole("checkbox", { name: Q.copyUse })).not.toBeChecked();

     // Nothing ticked: nothing to copy.
     for (const line of [0, 1]) await copied.nth(line).getByRole("checkbox", { name: Q.copyUse }).uncheck();
     await send();
     await expect(form.locator('[data-error="invalid"]')).toBeVisible();
     expect(quotationsOf(buyer)).toBe(1);

     // Corrected, the same form makes the copy.
     await copied.nth(0).getByRole("checkbox", { name: Q.copyUse }).check();
     await send();
     await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}$/);
     await expect(page.getByTestId("quotation-item")).toHaveCount(1);
     expect(quotationsOf(buyer)).toBe(2);
   });

   test("a quotation in another currency is copied without its prices", async ({ page, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const buyer = await customer(db, unique("Nader Fouad"));
     const id = await quotation(db, buyer, "SAR", [["hotel", 2, 400, "Makkah hotel"]]);
     // The database's clock may run ahead of the web server's: the original then looks newer than the page, and is still not the copy.
     sql(`update public.quotations set created_at = now() + interval '5 seconds' where id = '${id}'`);
     await page.goto(`/en/app/quotations/new?from=${id}&customer=${buyer}`);
     await expect(page.getByText(Q.copyCurrency.replace("{number}", field(id, "quotation_number")).replace("{currency}", "SAR"))).toBeVisible();
     const line = page.getByTestId("copied-line");
     await expect(line.getByLabel(PRICE)).toHaveValue("");
     await expect(line.getByLabel(Q.quantity)).toHaveValue("2");
     await line.getByLabel(PRICE).fill("5200");
     const form = page.getByRole("form", { name: Q.new });
     // A page opened before the company's currency changed: the price typed under the old one is not saved as the new one's.
     const shown = form.locator('[name="currency"]');
     await expect(shown).toHaveValue("EGP");
     const opened = await capture(page, async () => {
       await shown.evaluate((input: HTMLInputElement) => (input.value = "SAR"));
       await form.getByRole("button", { name: Q.create }).click();
     });
     expect(await (await opened(page.request)).text()).toContain('"stale"');
     expect(quotationsOf(buyer)).toBe(1);
     await page.goto(page.url());
     await line.getByLabel(PRICE).fill("5200");
     await form.getByRole("button", { name: Q.create }).click();
     await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}$/);
     const copy = page.url().split("/").pop() as string;
     expect(`${field(copy, "currency_code")} ${lines(copy)}`).toBe("EGP hotel|2|5200|Makkah hotel");
   });

   test("another company is offered none of a quotation's lines and cannot name it", async ({ page, browser, request }) => {
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const id = await quotation(db, await customer(db, unique("Karim Nassar")), "EGP", [["hotel", 1, 777, "Dahab hotel"]]);
     const item = sql(`select id from public.quotation_items where quotation_id = '${id}'`);
     const otherContext = await browser.newContext();
     const other = await otherContext.newPage();
     await as(other, "other");
     // Its own seeded customer: a customer added here would break the test that counts exactly one in that company.
     const own = sql(`select c.id from public.customers c join public.users u on u.tenant_id = c.tenant_id where u.id = '${userId("other")}' order by c.created_at, c.id limit 1`);
     const before = quotationsOf(own);
     await other.goto(`/en/app/quotations/new?customer=${own}&from=${id}`);
     const form = other.getByRole("form", { name: Q.new });
     await expect(form).toBeVisible();
     await expect(other.getByTestId("copied-line")).toHaveCount(0);
     await expect(other.getByText(field(id, "quotation_number"))).toHaveCount(0);

     // A post that names it, with its line, is refused by the database and makes nothing.
     await form.evaluate((node, fields) => {
       for (const [name, value] of fields) node.append(Object.assign(document.createElement("input"), { type: "hidden", name, value }));
     }, [["from", id], ["use", item], [`quantity-${item}`, "1"], [`unitPrice-${item}`, "1"], [`description-${item}`, ""]]);
     await form.getByRole("button", { name: Q.create }).click();
     await expect(form.locator("[data-error]")).toBeVisible();
     expect(quotationsOf(own)).toBe(before);
     await otherContext.close();
   });
   ```

   The resulting file's Git blob is 7d1979b8d5b389dcef5da0e31f19de5a3ca85846.

19. Check whether `apps/web/e2e/seasons.spec.ts` contains `import type { APIResponse, Page } from "@playwright/test";`; if so record Already Applied when its Git blob is 5815f01420898bb2a4f4823ec9e6567ee1da6646, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (browser tests of the season places), and change nothing else:

   ```text
   import type { APIResponse, Page } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail } from "../scripts/local-fixture.mjs";
   import { expect, test } from "./fixtures";
   import { as, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
   import { api, expectAccessible, freshCode, signIn } from "./support";

   const T = en.Seasons;
   const made = async (answer: APIResponse) => {
     expect(answer.status(), await answer.text()).toBe(200);
     return (await answer.json()) as string;
   };
   const refused = async (answer: APIResponse) => expect(answer.ok(), await answer.text()).toBe(false);

   test("a manager types a season's places, sellers see what the bookings leave, and nothing is typed twice", async ({ page, request, browser }) => {
     test.setTimeout(300_000);
     // Each project has a season of its own, far away, so neither run's pilgrims are counted in the other's.
     const far = test.info().project.name === "desktop" ? 400 : 500;
     const day = (offset: number) => sql(`select (now() at time zone 'Africa/Cairo')::date + ${far + offset}`);
     const season = unique("Season");
     const row = { service_type_code: "umrah", season_label: season, departs_from: day(0), departs_to: day(30), places: 9, source_reference: "Letter 7" };
     const kept = (rest = "") => count(`select count(*) from public.pilgrimage_season_places where season_label = '${season}' ${rest}`);

     // A password alone writes nothing, even for the person who may type the number.
     await signIn(page, "en", accountEmail(test.info().project.name, "registrar"), en.SignIn);
     await expect(page).toHaveURL(/\/en\/mfa$/);
     const tenant = sql(`select tenant_id from public.branches where id = '${SINAI.branch}'`);
     await refused(await api(request, await tokenOf(page.context())).post("pilgrimage_season_places", { ...row, tenant_id: tenant }));
     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);
     const db = api(request, await tokenOf(page.context()));

     await page.goto("/en/app/bookings");
     await page.getByRole("link", { name: en.Bookings.seasons }).click();
     await expect(page).toHaveURL(/\/en\/app\/bookings\/seasons$/);
     const form = page.getByRole("form", { name: T.add });
     const press = () => form.getByRole("button", { name: T.add }).click();
     const fill = async (places: string, to = 30) => {
       await form.locator("#places-service").selectOption("umrah");
       await form.locator("#places-season").fill(season);
       await form.locator("#places-count").fill(places);
       await form.locator("#places-from").fill(day(0));
       await form.locator("#places-to").fill(day(to));
       await form.locator("#places-source").fill("Letter 7");
     };

     // A season that ends before it starts is refused, and the form keeps what was typed.
     await fill("3", -1);
     await press();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
     await expect(form.locator("#places-season")).toHaveValue(season);
     await expect(form.locator("#places-service")).toHaveValue("umrah");
     expect(kept()).toBe(0);
     await form.locator("#places-to").fill(day(30));
     await press();
     const list = page.getByTestId("season-list");
     const mine = list.getByRole("listitem").filter({ hasText: season });
     await expect(mine).toHaveCount(1);
     const figures = async (where: Page, places: string, confirmed: string, arranging: string, left: string) => {
       const line = where.getByTestId("season-list").getByRole("listitem").filter({ hasText: season });
       await expect(line.getByTestId("season-places")).toHaveText(places);
       await expect(line.getByTestId("season-confirmed")).toHaveText(confirmed);
       await expect(line.getByTestId("season-arranging")).toHaveText(arranging);
       await expect(line.getByTestId("season-left")).toHaveText(left);
     };
     await figures(page, "3", "0", "0", "3");
     await expect(mine).toContainText(T.allCategories);
     await expect(mine).toContainText("Letter 7");
     await expectAccessible(page);

     // The same number sent again is one number; another number for the same season is refused, and says why.
     await fill("3");
     await press();
     await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
     await expect(form.locator("#places-season")).toHaveValue("");
     expect(kept()).toBe(1);
     await fill("8");
     await press();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.seasonTaken);
     expect(kept()).toBe(1);

     // Two bookings inside the season: one confirmed with three pilgrims, one still being arranged with one.
     const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Pilgrim family"), p_branch_id: SINAI.branch }));
     const trip = async (offset: number, pilgrims: number) => {
       const booking = await made(
         await db.rpc("create_booking", {
           p_customer_id: customer,
           p_title: unique("Umrah"),
           p_branch_id: SINAI.branch,
           p_department_id: SINAI.sales,
           p_travel_start_date: day(offset),
           p_travel_end_date: day(offset + 7),
         }),
       );
       const item = await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: "umrah", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150 }));
       for (let i = 0; i < pilgrims; i += 1) {
         const pilgrim = await made(await db.rpc("create_passenger", { p_customer_id: customer, p_first_name: "Pilgrim", p_family_name: unique("Saleh") }));
         // On the service's own list and on a programme row: still one place.
         const linked = await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: item, p_passenger_id: pilgrim });
         expect(linked.ok(), await linked.text()).toBe(true);
         const added = await db.post("booking_item_pilgrimages", { tenant_id: tenant, booking_item_id: item, passenger_id: pilgrim, program_category_code: "economy" });
         expect(added.status(), await added.text()).toBe(201);
       }
       return item;
     };
     const confirmed = await trip(0, 3);
     await trip(30, 1);
     await trip(31, 1);
     await trip(5, 0);
     sql(`update public.booking_items set base_status_code = 'confirmed' where id = '${confirmed}'`);
     await page.reload();
     await figures(page, "3", "3", "1", T.over.replace("{count, number}", "1"));
     await expect(mine).toContainText("1 service is missing a pilgrim's name or category");

     // A seller reads the same board, and has nothing to type or to switch off.
     const context = await browser.newContext();
     const seller = await context.newPage();
     await as(seller, "seller");
     await seller.goto("/en/app/bookings/seasons");
     await figures(seller, "3", "3", "1", T.over.replace("{count, number}", "1"));
     await expect(seller.getByRole("form", { name: T.add })).toHaveCount(0);
     await expect(seller.getByTestId("season-list").getByRole("button")).toHaveCount(0);
     const theirs = api(request, await tokenOf(context));
     await refused(await theirs.post("pilgrimage_season_places", { ...row, season_label: `${season} seller`, tenant_id: tenant }));
     await seller.goto("/ar/app/bookings/seasons");
     await expect(seller.getByRole("heading", { level: 1 })).toHaveText(ar.Seasons.title);
     await expectAccessible(seller);
     await context.close();

     // The wrong number is switched off: it leaves the board, stays on record, and the right one takes its place.
     await mine.getByRole("button").click();
     await expect(mine).toHaveCount(0);
     expect(kept("and not is_active")).toBe(1);
     await fill("8");
     await press();
     await figures(page, "8", "3", "1", "4");
     await mine.getByRole("button").click();
     await expect(mine).toHaveCount(0);
     expect(kept("and is_active")).toBe(0);
   });
   ```

   The resulting file's Git blob is 5815f01420898bb2a4f4823ec9e6567ee1da6646.

20. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/itinerary/page.tsx` contains `import { Map as MapIcon, Package, UserRound } from "lucide-react";`; if so record Already Applied when its Git blob is 84be334539aad1f3554f0d1417eab6cb33d7f7ad, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the itinerary and voucher page), and change nothing else:

   ```text
   import { Map as MapIcon, Package, UserRound } from "lucide-react";
   import { notFound } from "next/navigation";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense } from "react";
   import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
   import { PrintButton } from "@/components/app/print-button";
   import { destination, tripDays } from "@/components/crm/booking-list";
   import { byService, CLOSED_ITEM, SERVICE_ICON } from "@/components/crm/booking-services";
   import { Busy } from "@/components/crm/busy";
   import { BookingItemStatusBadge, codeLabel, Facts, Section } from "@/components/crm/display";
   import { Letterhead } from "@/components/crm/letterhead";
   import { ServiceDetails } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   import { Link } from "@/i18n/navigation";
   import { getLabels } from "@/lib/company-names";
   import { getBooking, getBookingOptions, getServiceDetails } from "@/lib/crm";
   import { requireStaff } from "@/lib/dal";
   import { detailKindsFor } from "@/lib/service-details";

   /** The states in which the customer may rely on a service; before them the paper says it is not confirmed. */
   const AGREED = new Set(["confirmed", "in_progress", "completed"]);

   /**
    * The customer's itinerary and service voucher: the booking's live services with their travellers and recorded details,
    * on the company's paper. It carries no price, cost, supplier, owner or approval, because the paper leaves the company.
    * With `?service=` it is the voucher of that one service, for the hotel or driver: only a confirmed service has one.
    */
   export default function ItineraryPage({ params, searchParams }: PageProps<"/[locale]/app/bookings/[id]/itinerary">) {
     return (
       <Page accent="bookings">
         <Suspense fallback={<Busy className="h-64 surface" />}>
           <Itinerary params={params} searchParams={searchParams} />
         </Suspense>
       </Page>
     );
   }

   async function Itinerary({ params, searchParams }: Pick<PageProps<"/[locale]/app/bookings/[id]/itinerary">, "params" | "searchParams">) {
     const [{ locale, id }, { service: only }] = await Promise.all([params, searchParams]);
     setRequestLocale(locale);
     await requireStaff(locale);
     const [data, options, b, crm, format] = await Promise.all([
       getBooking(id),
       getBookingOptions(locale),
       getTranslations({ locale, namespace: "Bookings" }),
       getLabels(locale),
       getFormatter({ locale }),
     ]);
     if (!data) notFound();
     const { booking } = data;
     const live = (booking.booking_status_code === "cancelled" ? [] : data.items).filter(
       (i) => !CLOSED_ITEM.has(i.base_status_code) && (only === undefined || (i.id === only && AGREED.has(i.base_status_code))),
     );
     const details = await getServiceDetails(live.map((i) => i.id));
     // The customer's paper leaves out what is not known yet, instead of printing an empty line for it.
     const facts: [string, React.ReactNode][] = [[b("customer"), booking.customer?.full_name ?? "—"]];
     // A voucher is read by one supplier: the rest of the customer's trip is not theirs to know.
     if (only === undefined && (booking.travel_start_date ?? booking.travel_end_date)) facts.push([b("trip"), tripDays(format, booking.travel_start_date, booking.travel_end_date, "")]);
     const place = destination(locale, booking.destination_city, booking.destination_country_code);
     if (only === undefined && place) facts.push([b("destination"), place]);
     return (
       <>
         {live.length ? <Letterhead kind="itinerary" branchId={booking.branch?.id} /> : null}
         <PageHeader
           icon={MapIcon}
           title={booking.booking_reference}
           description={only === undefined ? (booking.title ?? b("itinerary.title")) : b("itinerary.voucher")}
           actions={live.length ? <PrintButton label={b("print")} /> : null}
         >
           {only === undefined ? (
             <BackLink href={`/app/bookings/${booking.id}`}>{booking.booking_reference}</BackLink>
           ) : (
             <BackLink href={`/app/bookings/${booking.id}/itinerary`}>{b("itinerary.title")}</BackLink>
           )}
         </PageHeader>
         <Section id="details" title={b("details")}>
           <Facts items={facts} />
         </Section>
         <Section id="services" title={b("items")}>
           {live.length ? (
             byService(live).flatMap(([service, group]) => {
               const Icon = SERVICE_ICON[service] ?? Package;
               return group.map((item) => {
                 const travellers = item.travellers.flatMap((t) => (t.passenger ? [t.passenger] : []));
                 const recorded = details.get(item.id) ?? [];
                 return (
                   <Surface key={item.id} data-testid="itinerary-service" className="flex break-inside-avoid flex-col gap-4 p-4 md:p-5">
                     <div className="flex flex-wrap items-center gap-2">
                       <Icon aria-hidden className="size-4 text-mod" />
                       <h3 className="font-semibold">{codeLabel(crm, "serviceType", service)}</h3>
                       {AGREED.has(item.base_status_code) ? (
                         <BookingItemStatusBadge t={crm} code={item.base_status_code} />
                       ) : (
                         <strong className="text-sm" data-testid="not-confirmed">
                           {b("itinerary.notConfirmed")}
                         </strong>
                       )}
                       {only === undefined && AGREED.has(item.base_status_code) ? (
                         <Button asChild variant="outline" size="sm" data-print="hide" className="ms-auto">
                           <Link href={`/app/bookings/${booking.id}/itinerary?service=${item.id}`}>{b("itinerary.voucher")}</Link>
                         </Button>
                       ) : null}
                     </div>
                     {travellers.length ? (
                       <ul className="flex flex-wrap gap-2" aria-label={b("travellers")}>
                         {travellers.map((p) => (
                           <li key={p.id} className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-sm">
                             <UserRound aria-hidden className="size-3.5 text-muted-foreground" />
                             {p.full_name}
                           </li>
                         ))}
                       </ul>
                     ) : (
                       <p data-print="hide" className="text-sm text-muted-foreground">
                         {b("noTravellers")}
                       </p>
                     )}
                     {recorded.length ? (
                       <ServiceDetails
                         bookingId={booking.id}
                         itemId={item.id}
                         serviceType={service}
                         since=""
                         details={recorded}
                         options={{ countries: options.countries, catalogs: options.detailCatalogs, travellers }}
                         mayEdit={false}
                       />
                     ) : detailKindsFor(service).length ? (
                       <p data-print="hide" className="text-sm text-muted-foreground">
                         {b("serviceDetails.none")}
                       </p>
                     ) : null}
                   </Surface>
                 );
               });
             })
           ) : (
             <Surface className="p-5 text-sm text-muted-foreground">{b(only === undefined ? "itinerary.nothing" : "itinerary.noVoucher")}</Surface>
           )}
         </Section>
       </>
     );
   }
   ```

   The resulting file's Git blob is 84be334539aad1f3554f0d1417eab6cb33d7f7ad.

21. Check whether `apps/web/src/app/[locale]/app/bookings/seasons/page.tsx` contains `import { MoonStar, Plane } from "lucide-react";`; if so record Already Applied when its Git blob is 402af3e7486fe72c2ce13671ce680f6f2d8f7bbf, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the season places page), and change nothing else:

   ```text
   import { MoonStar, Plane } from "lucide-react";
   import { useTranslations } from "next-intl";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { Page, PageHeader } from "@/components/app/page";
   import { Busy } from "@/components/crm/busy";
   import { codeLabel, Empty } from "@/components/crm/display";
   import { Day } from "@/components/crm/finance-list";
   import { SeasonPlacesForm, SwitchOffList } from "@/components/crm/settings-forms";
   import { Badge } from "@/components/ui/badge";
   import { Button } from "@/components/ui/button";
   import { Link } from "@/i18n/navigation";
   import { getLabels } from "@/lib/company-names";
   import { getPriceCapOptions, listSeasonPlaces } from "@/lib/crm";
   import { zonedDay } from "@/lib/crm-params";
   import { getPermissionKeys, requireStaff } from "@/lib/dal";

   /**
    * The Hajj and Umrah places the company has in a season, beside what its bookings use (pilgrimage_season_board). It informs
    * whoever may quote a trip and never stops a booking; whoever manages the company's settings also types the numbers.
    */
   export default function SeasonsPage({ params }: PageProps<"/[locale]/app/bookings/seasons">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("Seasons");
     return (
       <Page accent="bookings">
         <PageHeader
           icon={MoonStar}
           title={t("title")}
           description={t("intro")}
           actions={
             <Button asChild variant="outline">
               <Link href="/app/bookings">
                 <Plane aria-hidden />
                 {t("bookings")}
               </Link>
             </Button>
           }
         />
         <Suspense fallback={<Busy />}>
           <Seasons locale={locale} />
         </Suspense>
       </Page>
     );
   }

   async function Seasons({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [t, crm, format, keys] = await Promise.all([
       getTranslations({ locale, namespace: "Seasons" }),
       getLabels(locale),
       getFormatter({ locale }),
       getPermissionKeys(),
     ]);
     if (!keys.has("CREATE_QUOTATION")) return <Empty icon={MoonStar}>{t("noKey")}</Empty>;
     const manages = keys.has("MANAGE_TENANT_SETTINGS");
     const [seasons, options] = await Promise.all([listSeasonPlaces(), manages ? getPriceCapOptions() : null]);
     const today = zonedDay(new Date().toISOString());
     const rows = seasons.map((season) => {
       const label = [
         codeLabel(crm, "serviceType", season.service_type_code),
         season.program_category_code ? codeLabel(crm, "pilgrimageCategory", season.program_category_code) : t("allCategories"),
         season.season_label,
       ].join(" · ");
       const used = season.confirmed + season.arranging;
       const left = season.places - used;
       const over = left < 0;
       const ended = season.departs_to < today;
       const figures = [
         ["places", format.number(season.places)],
         ["confirmed", format.number(season.confirmed)],
         ["arranging", format.number(season.arranging)],
         ["left", over ? t("over", { count: -left }) : format.number(left)],
       ] as const;
       return {
         id: season.id,
         label,
         content: (
           <div className="flex min-w-60 flex-1 flex-col gap-2 text-sm">
             <div>
               <p className="flex flex-wrap items-center gap-2 font-medium">
                 {label}
                 {ended ? <Badge variant="secondary">{t("ended")}</Badge> : null}
               </p>
               <p className="text-muted-foreground">
                 <Day value={season.departs_from} format={format} /> – <Day value={season.departs_to} format={format} /> · {season.source_reference}
               </p>
             </div>
             <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
               {figures.map(([key, value]) => (
                 <div key={key} className="flex min-w-0 flex-col gap-0.5">
                   <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                   <dd className={key === "left" && over ? "font-semibold text-destructive" : "font-semibold tabular-nums"} data-testid={`season-${key}`}>
                     {value}
                   </dd>
                 </div>
               ))}
             </dl>
             {season.unnamed ? <p className="text-muted-foreground">{t("unnamed", { count: season.unnamed })}</p> : null}
             {season.undated && !ended ? <p className="text-muted-foreground">{t("undated", { count: season.undated })}</p> : null}
           </div>
         ),
       };
     });
     return (
       <>
         <div className="surface p-4">
           <SwitchOffList kind="places" rows={rows} mayEnd={manages} />
         </div>
         {options ? (
           <section className="flex flex-col gap-4 surface p-4">
             <h2 className="text-lg font-semibold">{t("add")}</h2>
             <SeasonPlacesForm categories={options.categories} />
           </section>
         ) : null}
       </>
     );
   }
   ```

   The resulting file's Git blob is 402af3e7486fe72c2ce13671ce680f6f2d8f7bbf.

22. Check whether `apps/web/src/app/[locale]/trip/[code]/page.tsx` contains `import { BedDouble, Mail, Phone, Plane } from "lucide-react";`; if so record Already Applied when its Git blob is 74c1d53b83715bc6004bccb3f335a739e6b377c8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the customer's trip page), and change nothing else:

   ```text
   import { BedDouble, Mail, Phone, Plane } from "lucide-react";
   import type { Metadata } from "next";
   import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
   import type { ReactNode } from "react";
   import { Backdrop } from "@/components/app/brand";
   import { LocaleSwitch } from "@/components/app/locale-switch";
   import { destination, tripDays } from "@/components/crm/booking-list";
   import { codeLabel } from "@/components/crm/display";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Badge } from "@/components/ui/badge";
   import { buttonVariants } from "@/components/ui/button";
   import { getTripByCode, type Trip } from "@/lib/trip";
   import { whatsappNumber } from "@/lib/whatsapp";

   /** The address is the secret: no search engine may list it, and no page opened from here may learn it. */
   export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer" };

   /** Sent whole, never streamed: a customer opens it from a chat once, and it reads without a script. */
   export const instant = false;

   /** The customer's own page: what is booked, when, and how to reach the agency. Read only, and no sign-in. */
   export default function TripPage({ params }: PageProps<"/[locale]/trip/[code]">) {
     return (
       <main className="relative min-h-dvh bg-muted/40">
         <Backdrop />
         <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-3 pb-16 sm:px-6">
           <div className="flex justify-end" data-print="hide">
             <LocaleSwitch />
           </div>
           <TripBody params={params} />
         </div>
       </main>
     );
   }

   async function TripBody({ params }: { params: Promise<{ locale: string; code: string }> }) {
     const { locale, code } = await params;
     setRequestLocale(locale);
     const [trip, t] = await Promise.all([getTripByCode(code), getTranslations({ locale, namespace: "Trip" })]);
     if (!trip) {
       return (
         <div className="flex flex-col gap-2 surface p-6" data-testid="trip-closed">
           <h1 className="text-xl font-semibold tracking-tight">{t("closed")}</h1>
           <p className="text-muted-foreground">{t("closedHint")}</p>
         </div>
       );
     }
     return <OpenTrip locale={locale} trip={trip} />;
   }

   async function OpenTrip({ locale, trip }: { locale: string; trip: Trip }) {
     const [t, crm, format] = await Promise.all([
       getTranslations({ locale, namespace: "Trip" }),
       getTranslations({ locale, namespace: "Crm" }),
       getFormatter({ locale }),
     ]);
     const place = destination(locale, trip.city, trip.country_code);
     const at = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" });
     const number = whatsappNumber(trip.agency.phone);
     return (
       <>
         <header className="flex flex-col gap-1">
           <p className="text-sm font-medium text-muted-foreground">{trip.agency.name}</p>
           <h1 className="text-2xl font-semibold tracking-tight">{place ? t("to", { place }) : t("title")}</h1>
           <p>{tripDays(format, trip.starts_on, trip.ends_on, t("noDates"))}</p>
         </header>

         {trip.passports_missing > 0 ? (
           <Alert role="note" data-testid="trip-passports">
             <AlertDescription>{t("passports", { count: trip.passports_missing })}</AlertDescription>
           </Alert>
         ) : null}

         <section aria-labelledby="services" className="flex flex-col gap-3">
           <h2 id="services" className="text-base font-semibold">{t("services")}</h2>
           {trip.services.length === 0 ? <p className="surface p-4 text-muted-foreground">{t("noServices")}</p> : null}
           <ul className="flex flex-col gap-3">
             {trip.services.map((service, i) => (
               <li key={i} className="flex flex-col gap-3 surface p-4">
                 <div className="flex flex-wrap items-center justify-between gap-2">
                   <h3 className="font-medium">{service.name ?? codeLabel(crm, "serviceType", service.service)}</h3>
                   <Badge variant="outline" data-confirmed={service.confirmed}>{service.confirmed ? t("confirmed") : t("arranging")}</Badge>
                 </div>
                 {service.flights.map((flight) => (
                   <Detail key={`${flight.flight}${flight.departs_at}`} icon={<Plane aria-hidden className="size-4 rtl:-scale-x-100" />}>
                     <p className="font-medium"><bdi dir="ltr">{flight.flight}</bdi> · {t("route", { from: flight.origin, to: flight.destination })}</p>
                     <p>{t("departs", { at: at(flight.departs_at) })}</p>
                     {flight.arrives_at ? <p>{t("arrives", { at: at(flight.arrives_at) })}</p> : null}
                   </Detail>
                 ))}
                 {service.stays.map((stay) => (
                   <Detail key={`${stay.hotel}${stay.check_in_on}`} icon={<BedDouble aria-hidden className="size-4" />}>
                     <p className="font-medium"><bdi>{stay.hotel}</bdi></p>
                     <p>{destination(locale, stay.city, stay.country_code)}</p>
                     <p>{tripDays(format, stay.check_in_on, stay.check_out_on, t("noDates"))}</p>
                   </Detail>
                 ))}
               </li>
             ))}
           </ul>
           {trip.services.some((s) => s.flights.length > 0) ? <p className="text-sm text-muted-foreground">{t("cairoTime")}</p> : null}
         </section>

         <section aria-labelledby="contact" className="flex flex-col gap-3">
           <h2 id="contact" className="text-base font-semibold">{t("contact", { agency: trip.agency.name })}</h2>
           <div className="flex flex-wrap gap-2">
             {number ? <a className={buttonVariants()} href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">{t("whatsapp")}</a> : null}
             {trip.agency.phone ? (
               <a className={buttonVariants({ variant: "outline" })} href={`tel:${trip.agency.phone.replace(/[^\d+]/g, "")}`}>
                 <Phone aria-hidden />
                 <bdi dir="ltr">{trip.agency.phone}</bdi>
               </a>
             ) : null}
             {trip.agency.email ? (
               <a className={buttonVariants({ variant: "outline" })} href={`mailto:${trip.agency.email}`}>
                 <Mail aria-hidden />
                 <bdi dir="ltr">{trip.agency.email}</bdi>
               </a>
             ) : null}
           </div>
           <p className="text-sm text-muted-foreground">{t("changes")}</p>
         </section>
       </>
     );
   }

   function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
     return (
       <div className="flex gap-3 border-t pt-3 text-sm">
         <span className="mt-0.5 text-muted-foreground">{icon}</span>
         <div className="flex min-w-0 flex-col gap-0.5 break-words">{children}</div>
       </div>
     );
   }
   ```

   The resulting file's Git blob is 74c1d53b83715bc6004bccb3f335a739e6b377c8.

23. Check whether `apps/web/src/components/crm/booking-services.ts` contains `import { BedDouble, Bus, Landmark, type LucideIcon, Map as MapIcon, Plane, ShieldCheck, Stamp } from "lucide-react";`; if so record Already Applied when its Git blob is 9488f9c42f029a73dcff78b315e51fe2d2b6008e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the order of the services), and change nothing else:

   ```text
   import { BedDouble, Bus, Landmark, type LucideIcon, Map as MapIcon, Plane, ShieldCheck, Stamp } from "lucide-react";

   /** Item states that take no more work: the service is cancelled, or the traveller did not come. */
   export const CLOSED_ITEM = new Set(["cancelled", "no_show"]);

   /** A booking's services, grouped by type in the order a travel desk works them: flights, hotels, visas, transport, then the rest. */
   const SERVICE_ORDER = ["flight_ticket", "hotel", "visa", "transport", "umrah", "hajj", "tour_package", "insurance", "custom_service"];
   export const SERVICE_ICON: Record<string, LucideIcon> = {
     flight_ticket: Plane,
     hotel: BedDouble,
     visa: Stamp,
     transport: Bus,
     umrah: Landmark,
     hajj: Landmark,
     tour_package: MapIcon,
     insurance: ShieldCheck,
   };
   export function byService<T extends { service_type_code: string }>(items: readonly T[]) {
     const groups = new Map<string, T[]>();
     for (const item of items) groups.set(item.service_type_code, [...(groups.get(item.service_type_code) ?? []), item]);
     const rank = (code: string) => (SERVICE_ORDER.includes(code) ? SERVICE_ORDER.indexOf(code) : SERVICE_ORDER.length);
     return [...groups].sort(([x], [y]) => rank(x) - rank(y) || x.localeCompare(y));
   }
   ```

   The resulting file's Git blob is 9488f9c42f029a73dcff78b315e51fe2d2b6008e.

24. Check whether `apps/web/src/components/crm/trip-link-section.tsx` contains `import { getFormatter, getTranslations } from "next-intl/server";`; if so record Already Applied when its Git blob is ede52bcc19e936e65b76f3f577fa422827d78973, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the trip link part of the booking page), and change nothing else:

   ```text
   import { getFormatter, getTranslations } from "next-intl/server";
   import { Section } from "@/components/crm/display";
   import { TripLinkForm } from "@/components/crm/trip-link";
   import { zonedDay } from "@/lib/crm-params";
   import { getMemberships, getStaff } from "@/lib/dal";
   import { TRIP_LINK_SLOT } from "@/lib/trip-code";
   import { whatsappLink } from "@/lib/whatsapp";

   /** Arabic first: most customers write it. */
   const LANGUAGES = ["ar", "en"] as const;
   const DAY_MS = 86_400_000;

   /** The booking page's part for the customer's trip link: what is working now, and making or stopping one. */
   export async function TripLinkSection({ locale, bookingId, links, mayMake, customer, phone, now }: { locale: string; bookingId: string; links: { ends_at: string }[]; mayMake: boolean; customer: string; phone: string | null | undefined; now: string }) {
     const [t, format, staff, memberships] = await Promise.all([getTranslations({ locale, namespace: "Trip" }), getFormatter({ locale }), getStaff(), getMemberships()]);
     const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
     const messages = await Promise.all(
       LANGUAGES.map(async (language) => {
         const text = await getTranslations({ locale: language, namespace: "Trip" });
         return { language, label: t(`staff.language.${language}`), href: whatsappLink(phone, text("message", { name: customer, company, link: TRIP_LINK_SLOT })) };
       }),
     );
     // ends_at is the first moment after the link's last day, so the day shown is the one just before it.
     const last = links[0] ? new Date(Date.parse(links[0].ends_at) - 1) : null;
     const today = zonedDay(now);
     return (
       <Section id="trip-link" title={t("staff.title")}>
         <p className="max-w-prose text-sm text-muted-foreground" data-print="hide">{t("staff.intro")}</p>
         <TripLinkForm
           bookingId={bookingId}
           mayMake={mayMake}
           working={last ? t("staff.working", { count: links.length, day: format.dateTime(last, { dateStyle: "medium" }) }) : null}
           firstDay={today}
           lastDay={zonedDay(new Date(Date.parse(`${today}T00:00:00Z`) + 366 * DAY_MS).toISOString().slice(0, 10))}
           messages={messages.flatMap(({ href, ...message }) => (href ? [{ ...message, href }] : []))}
         />
       </Section>
     );
   }
   ```

   The resulting file's Git blob is ede52bcc19e936e65b76f3f577fa422827d78973.

25. Check whether `apps/web/src/components/crm/trip-link.tsx` contains `"use client";`; if so record Already Applied when its Git blob is eef8b9618ecc3a9bb9c00cb1fc3ed0687b4bbaf5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the trip link form), and change nothing else:

   ```text
   "use client";

   import { Copy, MessageCircle } from "lucide-react";
   import { useLocale, useTranslations } from "next-intl";
   import { useState } from "react";
   import { createTripLink, stopTripLinks } from "@/app/actions/crm";
   import { WriteAlert } from "@/components/crm/write-forms";
   import { Button, buttonVariants } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";
   import { useActionState } from "@/hooks/use-action-state";
   import { useHydrated } from "@/hooks/use-hydrated";
   import { TRIP_LINK_SLOT, tripAddress } from "@/lib/trip-code";

   /** A saved WhatsApp text in one language: its link already carries the words, with a slot where the address goes. */
   export type TripMessage = { language: string; label: string; href: string };

   /**
    * Making and stopping a booking's trip links. The new address is on the page only until it is left: the database keeps
    * no copy, so a lost one is replaced by a new link. `working` says what is open now, whoever made it. A trip that is over
    * or called off gets no new link (`mayMake`), and what is still open can be stopped.
    */
   export function TripLinkForm({ bookingId, mayMake, working, firstDay, lastDay, messages }: { bookingId: string; mayMake: boolean; working: string | null; firstDay: string; lastDay: string; messages: TripMessage[] }) {
     const t = useTranslations("Trip.staff");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const hydrated = useHydrated();
     const [made, make, making] = useActionState(createTripLink, undefined);
     const [stopped, stop, stopping] = useActionState(stopTripLinks, undefined);
     // Once every link is stopped the address on the page opens nothing, so it goes too.
     const code = working ? made?.code : undefined;
     const busy = !hydrated || making || stopping;
     return (
       <div className="flex flex-col gap-4 surface p-4" data-testid="trip-link" data-print="hide">
         <div className="flex flex-wrap items-center justify-between gap-3">
           <p role="status">{working ?? t("none")}</p>
           {working ? (
             <form action={stop}>
               <input type="hidden" name="bookingId" value={bookingId} />
               <Button type="submit" variant="destructive" size="sm" disabled={busy}>{stopping ? c("pending") : t("stop")}</Button>
             </form>
           ) : null}
         </div>
         <WriteAlert error={stopped?.error} />
         {code ? <NewAddress code={code} locale={locale} messages={messages} /> : null}
         {mayMake ? (
           <form action={make} aria-label={t("make")}>
             <input type="hidden" name="bookingId" value={bookingId} />
             <FieldGroup>
               <WriteAlert error={made?.error} />
               <Field>
                 <FieldLabel htmlFor="trip-link-ends">{t("endsOn")}</FieldLabel>
                 <Input id="trip-link-ends" name="endsOn" type="date" min={firstDay} max={lastDay} defaultValue={made?.values?.endsOn ?? ""} className="sm:w-56" aria-describedby="trip-link-ends-hint" />
                 <FieldDescription id="trip-link-ends-hint">{t("endsOnHint")}</FieldDescription>
               </Field>
               <Button type="submit" variant={working ? "outline" : "default"} disabled={busy} className="w-fit">{making ? c("pending") : t("make")}</Button>
             </FieldGroup>
           </form>
         ) : null}
       </div>
     );
   }

   function NewAddress({ code, locale, messages }: { code: string; locale: string; messages: TripMessage[] }) {
     const t = useTranslations("Trip.staff");
     const [copied, setCopied] = useState<string | null>(null);
     const address = (language: string) => tripAddress(window.location.origin, language, code);
     const own = address(locale);
     const copy = async () => {
       try {
         await navigator.clipboard.writeText(own);
         setCopied(code);
       } catch {
         // The browser refused the clipboard: the address is selected, ready for the person's own copy.
         (document.getElementById("trip-link-address") as HTMLInputElement | null)?.select();
       }
     };
     return (
       <Field>
         <FieldLabel htmlFor="trip-link-address">{t("address")}</FieldLabel>
         <div className="flex flex-wrap gap-2">
           <Input id="trip-link-address" readOnly dir="ltr" value={own} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 basis-64" aria-describedby="trip-link-address-hint" />
           <Button type="button" variant="outline" onClick={copy}>
             <Copy aria-hidden />
             <span aria-live="polite">{copied === code ? t("copied") : t("copy")}</span>
           </Button>
           {messages.map((message) => (
             <a
               key={message.language}
               className={buttonVariants({ variant: "outline" })}
               href={message.href.replace(encodeURIComponent(TRIP_LINK_SLOT), encodeURIComponent(address(message.language)))}
               target="_blank"
               rel="noopener noreferrer"
             >
               <MessageCircle aria-hidden />
               {message.label}
             </a>
           ))}
         </div>
         <FieldDescription id="trip-link-address-hint">{t("once")}</FieldDescription>
       </Field>
     );
   }
   ```

   The resulting file's Git blob is eef8b9618ecc3a9bb9c00cb1fc3ed0687b4bbaf5.

26. Check whether `apps/web/src/lib/trip.ts` contains `import "server-only";`; if so record Already Applied when its Git blob is 114d8dd9a598f75816d9cd170fbc7201e8d86d9d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the reader behind the trip page), and change nothing else:

   ```text
   import "server-only";
   import { createClient } from "@supabase/supabase-js";
   import type { Database } from "@/lib/database.types";
   import { supabaseEnv } from "@/lib/env";
   import { timedFetch } from "@/lib/supabase/fetch";
   import { isTripCode } from "@/lib/trip-code";

   type Flight = { flight: string; origin: string; destination: string; departs_at: string; arrives_at: string | null };
   type Stay = { hotel: string; city: string | null; country_code: string | null; check_in_on: string; check_out_on: string };
   /** What trip_by_link answers: no name, price, title or reference of anyone, only what the customer's own trip needs. */
   export type Trip = {
     agency: { name: string; phone: string | null; email: string | null };
     starts_on: string | null;
     ends_on: string | null;
     country_code: string | null;
     city: string | null;
     passports_missing: number;
     services: { service: string; name: string | null; confirmed: boolean; flights: Flight[]; stays: Stay[] }[];
   };

   /**
    * The trip behind a customer's link, or null when the link never existed, ended or was stopped: the caller cannot tell
    * which. It asks as a signed-out visitor, with no cookie and no session, so a staff member who opens the link sees
    * exactly what the customer sees.
    */
   export async function getTripByCode(code: string): Promise<Trip | null> {
     if (!isTripCode(code)) return null;
     const { url, key } = supabaseEnv();
     const visitor = createClient<Database>(url, key, {
       global: { fetch: timedFetch },
       auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
     });
     const { data, error } = await visitor.rpc("trip_by_link", { p_code: code });
     if (error) throw new Error(`reading the trip failed (${error.code ?? "no code"})`);
     return data as Trip | null;
   }
   ```

   The resulting file's Git blob is 114d8dd9a598f75816d9cd170fbc7201e8d86d9d.

27. Check whether `apps/web/src/lib/trip-code.ts` contains `/** A trip link's secret as create_trip_link makes it: 128 random bits in hexadecimal. Anything else is never looked up. */`; if so record Already Applied when its Git blob is df01a1ced99570e0c75572d2de4c8645df1de7a7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the form of a trip code), and change nothing else:

   ```text
   /** A trip link's secret as create_trip_link makes it: 128 random bits in hexadecimal. Anything else is never looked up. */
   export const isTripCode = (code: string) => /^[0-9a-f]{32}$/.test(code);

   /** Where the staff form leaves the address inside a saved WhatsApp text; the browser puts the real one there. */
   export const TRIP_LINK_SLOT = "{{trip-link}}";

   /** The address a customer opens, in the language they read. */
   export const tripAddress = (origin: string, language: string, code: string) => `${origin}/${language}/trip/${code}`;
   ```

   The resulting file's Git blob is df01a1ced99570e0c75572d2de4c8645df1de7a7.

28. Check whether `apps/web/src/lib/trip-code.test.ts` contains `import { describe, expect, it } from "vitest";`; if so record Already Applied when its Git blob is 6e0135695d3aa319594cc517e11ad1a34f96f3ab, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (unit tests of the trip code), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { isTripCode, tripAddress } from "@/lib/trip-code";

   const CODE = "0123456789abcdef0123456789abcdef";

   describe("a trip link's code", () => {
     it("is 32 lower-case hexadecimal characters", () => {
       expect(isTripCode(CODE)).toBe(true);
     });

     it.each(["", CODE.slice(1), `${CODE}0`, CODE.toUpperCase(), `${CODE.slice(1)}g`, `${CODE}\n`, ` ${CODE}`, "../../app/bookings"])(
       "refuses %j",
       (code) => {
         expect(isTripCode(code)).toBe(false);
       },
     );

     it("becomes an address in the customer's language", () => {
       expect(tripAddress("https://agency.test", "ar", CODE)).toBe(`https://agency.test/ar/trip/${CODE}`);
     });
   });
   ```

   The resulting file's Git blob is 6e0135695d3aa319594cc517e11ad1a34f96f3ab.

29. Check whether `scripts/verify_database.sql` contains `-- Expected values track the frozen baseline: 99 public base tables, 82 catalog types, 702`; if so record Already Applied when its Git blob is e09117f67a27f5c0c36f718b77db11001a735b0c, and otherwise stop and report. Otherwise make exactly these 4 edits (the database smoke test: 99 tables and 702 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 699 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 99 public base tables, 82 catalog types, 702 catalog
   ```

   b) replace the line
   ```text
       if n <> 95 then raise exception 'CHECK 2 FAILED: expected 95 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 99 since 20261227200000 (V1 step 3): `trip_packages` and `trip_package_lines` hold a company's ready-made trips,
       -- `trip_links` the private links a customer opens a trip with and `pilgrimage_season_places` the places per season.
       if n <> 99 then raise exception 'CHECK 2 FAILED: expected 99 public tables, found %', n; end if;
   ```

   c) replace the line
   ```text
       if n <> 699 then raise exception 'CHECK 6b FAILED: expected 699 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 699 -> 702: (20261227160000) registered trip_package_saved, and (20261227170000) trip_link_created and
       -- trip_links_stopped on event_type.
       if n <> 702 then raise exception 'CHECK 6b FAILED: expected 702 catalog_values, found %', n; end if;
   ```

   d) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/699 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (99 tables, RLS + policies, resolver + read-scope model, 82/702 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is e09117f67a27f5c0c36f718b77db11001a735b0c.

30. Check whether `supabase/tests/06_rls_initplan_wrapping_test.sql` contains `-- EXISTS is looked at from its own place, so one inside another is counted too. Brackets`; if so record Already Applied when its Git blob is 5fbf892d4dc804278c85b0e55420e8d07dddedd4, and otherwise stop and report. Otherwise make exactly these 4 edits (test 06: the fence of each row rule), each matched once, and change nothing else:

   a) replace the lines
   ```text
   -- How many EXISTS of a rule do not themselves end with `offset 0`: brackets are matched four levels deep, and what is
   -- deeper, or stands in another subquery, does not count as fenced.
   ```
   with
   ```text
   -- How many EXISTS of a rule do not themselves end with `offset 0`. Quoted text and quoted names are taken out first; each
   -- EXISTS is looked at from its own place, so one inside another is counted too. Brackets are matched four levels deep, and
   -- what is deeper, or stands in another subquery, does not count as fenced.
   ```

   b) replace the line
   ```text
   declare v_in text := '[^()]';
   ```
   with
   ```text
   declare
     v_in text := '[^()]';
     v_rule text := regexp_replace(p_rule, $q$'(?:[^']|'')*'|"(?:[^"]|"")*"$q$, 'q', 'g');
   ```

   c) replace the line
   ```text
     return regexp_count(p_rule, 'EXISTS \(') - regexp_count(p_rule, 'EXISTS \(' || v_in || '*\sOFFSET 0\)');
   ```
   with
   ```text
     return regexp_count(v_rule, 'EXISTS \(') - regexp_count(v_rule, 'EXISTS (?=\(' || v_in || '*\sOFFSET 0\))');
   ```

   d) replace the lines
   ```text
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = ( SELECT b.k FROM public.b OFFSET 0))))')],
     array[0, 1, 1, 1],
     'and an offset 0 that belongs to another subquery is not taken for its own');
   ```
   with
   ```text
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = ( SELECT b.k FROM public.b OFFSET 0))))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (x.k = '') OFFSET 0)''::text)))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE ((x."it''s" = y.id) AND (x.k = '') OFFSET 0)''::text))))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (EXISTS ( SELECT 1 FROM public.b z WHERE (z.id = x.id) OFFSET 0)) OFFSET 0))'),
           pg_temp.unfenced('(EXISTS ( SELECT 1 FROM public.a x WHERE (EXISTS ( SELECT 1 FROM public.b z WHERE (z.id = x.id))) OFFSET 0))')],
     array[0, 1, 1, 1, 1, 1, 0, 1],
     'and an offset 0 in another subquery or in quoted text is not taken for its own');
   ```

   The resulting file's Git blob is 5fbf892d4dc804278c85b0e55420e8d07dddedd4.

31. Check whether `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` contains `-- door that hands out or changes a row (F2, 2026-12-21, added the read-only departure che`; if so record Already Applied when its Git blob is 91e6150fe93dee7664e582790282bee10ac8359b, and otherwise stop and report. Otherwise make exactly these 3 edits (test 104: the traveller list functions), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(41);
   ```
   with
   ```text
   select plan(42);
   ```

   b) replace the lines
   ```text
   -- door, and all of these are INVOKER (F2, 2026-12-21, added the read-only departure checklist). A definer function naming this table and executable by
   -- `authenticated` would be a privilege path around RLS, and it still fails here.
   ```
   with
   ```text
   -- door that hands out or changes a row (F2, 2026-12-21, added the read-only departure checklist). V1 step 3 added the
   -- one definer here: app.pilgrimage_season_board counts the persons of the whole company's Hajj and Umrah bookings and
   -- returns numbers only, which the second assertion pins by its result. Any other definer still fails here.
   ```

   c) replace the lines
   ```text
     'bookings_departure_lines (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',
     'PRIVILEGE: exactly THREE functions naming this table are executable by authenticated -- the manifest writer, PAX-5''s correction path and the read-only departure checklist -- and NONE is SECURITY DEFINER. A definer door here would be a path around RLS and cannot appear without failing this assertion');
   ```
   with
   ```text
     'bookings_departure_lines (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker), pilgrimage_season_board (DEFINER)',
     'PRIVILEGE: exactly FOUR functions naming this table are executable by authenticated -- the manifest writer, PAX-5''s correction path, the read-only departure checklist and the season board -- and only the board, which counts, is SECURITY DEFINER. Another definer door here would be a path around RLS and cannot appear without failing this assertion');
   select is(
     pg_get_function_result('app.pilgrimage_season_board()'::regprocedure),
     'TABLE(id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date, places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer)',
     'PRIVILEGE: the season board answers with the season''s own numbers and counts, and no column of a person');
   ```

   The resulting file's Git blob is 91e6150fe93dee7664e582790282bee10ac8359b.

32. Check whether `supabase/tests/10_grant_model_test.sql` contains `--      company's Hajj and Umrah places per season, in the price caps' own shape: the same`; if so record Already Applied when its Git blob is b677b94dc829b2c77b70957e957ea0a32714420a, and otherwise stop and report. Otherwise make exactly these 4 edits (test 10: the tables a member may insert into), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   --      so it does not raise the SECOND number. 61, no slack: Test 187 names every member.
   ```
   insert
   ```text
   --
   --      RAISED 61 -> 62 by `20261227200000` (V1 step 3, 2026-12-26), which added `pilgrimage_season_places`, the
   --      company's Hajj and Umrah places per season, in the price caps' own shape: the same guard charges
   --      `app.authorize('MANAGE_TENANT_SETTINGS')`, so the SECOND number stays. 62, no slack: Test 187 names every member.
   ```

   b) replace the lines
   ```text
     '<=', 61,
     'SEC-1 ceiling: at most 61 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');
   ```
   with
   ```text
     '<=', 62,
     'SEC-1 ceiling: at most 62 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');
   ```

   c) immediately after the line
   ```text
   -- signed-in caller on INSERT and UPDATE after its immutability refusal; the session-less exemption is pinned by `215_...`.
   ```
   insert
   ```text
   --
   -- TWENTY-SEVEN SINCE 2026-12-26 (V1 step 3, `20261227200000`): `pilgrimage_season_places` joined through that same
   -- guard; its refusals are pinned by `243_...`.
   ```

   d) replace the lines
   ```text
           'payments','pilgrimage_price_caps','quotation_items','receipts','refunds','user_branch_assignments','user_permission_grants','user_role_assignments','users'],
     'MEAS-2: exactly these TWENTY-SIX tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```
   with
   ```text
           'payments','pilgrimage_price_caps','pilgrimage_season_places','quotation_items','receipts','refunds','user_branch_assignments','user_permission_grants','user_role_assignments','users'],
     'MEAS-2: exactly these TWENTY-SEVEN tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```

   The resulting file's Git blob is b677b94dc829b2c77b70957e957ea0a32714420a.

33. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- V1 step 3 (2026-12-26): the services of an accepted quotation become items of the booki`; if so record Already Applied when its Git blob is eca69552bfbc49c215fb66eeda5af1e00f585918, and otherwise stop and report. Otherwise make exactly these 5 edits (test 53: the public functions), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       ('set_branch_hours');

   ```
   insert
   ```text
   -- V1 step 3 (2026-12-26): the services of an accepted quotation become items of the booking made from it. SECURITY
   -- INVOKER; needs CREATE_BOOKING_ITEM and writes only through create_booking_item's own rules and guards.
   insert into _expected_endpoints (name) values
       ('add_quotation_lines_to_booking');

   -- V1 step 3, trip packages (2026-12-26): save_trip_package writes a package with its lines, SECURITY DEFINER behind
   -- MANAGE_TENANT_SETTINGS (staff have no direct write); add_package_to_quotation copies its lines into a draft
   -- quotation, SECURITY INVOKER, needs CREATE_QUOTATION and writes only through add_quotation_item's own rules.
   insert into _expected_endpoints (name) values
       ('add_package_to_quotation'),
       ('save_trip_package');

   -- V1 step 3, customer trip link (2026-12-26): create_trip_link and stop_trip_links are SECURITY INVOKER wrappers behind
   -- SHARE_TRIP_LINK; trip_by_link is the one door a signed-out visitor has, SECURITY DEFINER, read only, opened by a secret.
   -- booking_message_number gives the one number a message about a booking may go to, only to a caller who can open the booking
   -- and its customer, and null when another customer has the same number.
   insert into _expected_endpoints (name) values
       ('booking_message_number'),
       ('create_trip_link'),
       ('stop_trip_links'),
       ('trip_by_link');

   -- V1 step 3, copy a quotation (2026-12-26): chosen lines of an earlier quotation become one new draft. SECURITY INVOKER,
   -- needs CREATE_QUOTATION and writes only through create_quotation's and add_quotation_item's own rules.
   insert into _expected_endpoints (name) values
       ('copy_quotation');

   -- V1 step 3, Hajj and Umrah season places (2026-12-26): the company's numbers beside what its bookings use. The wrapper is
   -- SECURITY INVOKER over an app function that needs CREATE_QUOTATION, counts the whole company and returns numbers only.
   insert into _expected_endpoints (name) values
       ('pilgrimage_season_board');

   ```

   b) replace the line
   ```text
     139,
   ```
   with
   ```text
     148,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 139 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 148 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   d) replace the lines
   ```text
   -- 7-9. THE GRANT MODEL ON THE SURFACE ITSELF.
   -- =============================================================================================
   select is(
     (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   ```
   with
   ```text
   -- 7-9. THE GRANT MODEL ON THE SURFACE ITSELF.
   -- =============================================================================================
   select is(
     (select string_agg(p.oid::regprocedure::text, ', ' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   ```

   e) replace the lines
   ```text
     0,
     'anon can execute NO endpoint -- ORVION has no anonymous flow');
   ```
   with
   ```text
     'trip_by_link(text)',
     'anon can execute ONE endpoint, the customer trip link -- ORVION has no other anonymous flow');
   ```

   The resulting file's Git blob is eca69552bfbc49c215fb66eeda5af1e00f585918.

34. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `99,  -- 98 -> 99: P3 (20261227200000) added pilgrimage_season_places, RLS-enabled; 97 -> 9`; if so record Already Applied when its Git blob is c8bc71194ffc47e0c9e0c357b3690e12068f3e3b, and otherwise stop and report. Otherwise make exactly this one edit (test 102: the number of tables under row rules), each matched once, and change nothing else:

   a) replace the lines
   ```text
     95,  -- 93 -> 95: F4 (20261222090000) added feature_groups and tenant_features, each RLS-enabled; 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 95 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     99,  -- 98 -> 99: P3 (20261227200000) added pilgrimage_season_places, RLS-enabled; 97 -> 98: P3 (20261227170000) added trip_links, RLS-enabled; 95 -> 97: P3 (20261227160000) added trip_packages and trip_package_lines, each RLS-enabled; 93 -> 95: F4 (20261222090000) added feature_groups and tenant_features, each RLS-enabled; 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 99 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is c8bc71194ffc47e0c9e0c357b3690e12068f3e3b.

35. Check whether `supabase/tests/105_booking_item_service_door_test.sql` contains `-- Two of the constraints that exist are identity only: PRIMARY KEY (id) and UNIQUE (tenan`; if so record Already Applied when its Git blob is 9fa1094538bc972908d8e023c29ee1cef06ccf93, and otherwise stop and report. Otherwise make exactly these 3 edits (test 105: the one business key of a booked service), each matched once, and change nothing else:

   a) replace the lines
   ```text
   -- The two constraints that DO exist are identity only: PRIMARY KEY (id) and UNIQUE (tenant_id, id),
   -- the second being TENANT-1's composite-FK support key rather than a business rule. So the assertion
   -- is about columns, not counts: nothing about WHAT was booked is unique.
   ```
   with
   ```text
   -- Two of the constraints that exist are identity only: PRIMARY KEY (id) and UNIQUE (tenant_id, id),
   -- the second being TENANT-1's composite-FK support key rather than a business rule. The third (V1
   -- step 3, 2026-12-26) lets one accepted quotation line become at most one item of a booking; it says
   -- nothing about an item typed by hand, whose quotation line is null. So the assertion names the one
   -- business constraint that is allowed, and any other still fails it.
   ```

   b) replace the line
   ```text
     (select count(*)::int from pg_constraint c, unnest(c.conkey) k
   ```
   with
   ```text
     (select string_agg(distinct c.conname::text, ', ') from pg_constraint c, unnest(c.conkey) k
   ```

   c) replace the lines
   ```text
     0,
     'REPLAY: no uniqueness on booking_items covers any BUSINESS column -- only id and TENANT-1''s (tenant_id, id) support key -- so a replayed create makes a second distinct service. That is DC-2 (write-idempotency keys, DESIGN-READY), not a slice-5 defect, and it is pinned here so a future constraint cannot arrive unnoticed');
   ```
   with
   ```text
     'booking_items_one_item_per_quotation_line',
     'REPLAY: the only uniqueness on booking_items that covers a BUSINESS column is one item per quotation line, which a hand-typed item does not carry -- so a replayed create makes a second distinct service. That is DC-2 (write-idempotency keys, DESIGN-READY), not a slice-5 defect, and it is pinned here so a future constraint cannot arrive unnoticed');
   ```

   The resulting file's Git blob is 9fa1094538bc972908d8e023c29ee1cef06ccf93.

36. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `$$values ('account_locked'),('approval_resubmitted'),('booking_item_cost_locked'),`; if so record Already Applied when its Git blob is 3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e, and otherwise stop and report. Otherwise make exactly these 5 edits (test 187: the named members of each ceiling), each matched once, and change nothing else:

   a) replace the lines
   ```text
   --     Test 10 `<= 61`  -- 61 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables; F1 `pilgrimage_price_caps`) `authenticated` may INSERT into;
   ```
   with
   ```text
   --     Test 10 `<= 62`  -- 62 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables; F1 `pilgrimage_price_caps`; V1 step 3 `pilgrimage_season_places`) `authenticated` may INSERT into;
   ```

   b) replace the lines
   ```text
     $$values ('account_locked'),('approval_resubmitted'),('booking_item_cost_entered'),('booking_item_cost_locked'),
              ('booking_item_locked_cost_edited'),('booking_item_sub_status_changed'),('booking_item_supplier_assigned'),
   ```
   with
   ```text
     $$values ('account_locked'),('approval_resubmitted'),('booking_item_cost_locked'),
              ('booking_item_sub_status_changed'),
   ```

   c) replace the line
   ```text
     'EC-7: the 36 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```
   with
   ```text
     'EC-7: the 33 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```

   d) replace the line
   ```text
              ('passengers'),('payment_allocations'),('payments'),('pilgrimage_price_caps'),('quotation_items'),('quotations'),('receipts'),
   ```
   with
   ```text
              ('passengers'),('payment_allocations'),('payments'),('pilgrimage_price_caps'),('pilgrimage_season_places'),('quotation_items'),('quotations'),('receipts'),
   ```

   e) replace the line
   ```text
     'EC-7: the 61 member-insertable tables are named (Test 10 <= 61)'
   ```
   with
   ```text
     'EC-7: the 62 member-insertable tables are named (Test 10 <= 62)'
   ```

   The resulting file's Git blob is 3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e.

37. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select throws_ok($q$select app.add_quotation_lines_to_booking(null::uuid, null::uuid[])$q$`; if so record Already Applied when its Git blob is 6320cbdfe21dd8e1b72c68955ff46386e941f2ef, and otherwise stop and report. Otherwise make exactly these 2 edits (test 195: the new functions without an active company), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(110);
   ```
   with
   ```text
   select plan(117);
   ```

   b) immediately after the line
   ```text
   select throws_ok($q$select * from app.remove_holiday(null::uuid)$q$,'P0001','no active tenant for caller','app.remove_holiday refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.add_quotation_lines_to_booking(null::uuid, null::uuid[])$q$,'P0001','no active tenant for caller','app.add_quotation_lines_to_booking refuses a caller with no active tenant');
   select throws_ok($q$select app.add_package_to_quotation(null::uuid, null::uuid, null::integer, null::integer, null::timestamptz)$q$,'P0001','no active tenant for caller','app.add_package_to_quotation refuses a caller with no active tenant');
   select throws_ok($q$select app.copy_quotation(null::uuid, null::uuid, null::text, null::jsonb, null::timestamptz)$q$,'P0001','no active tenant for caller','app.copy_quotation refuses a caller with no active tenant');
   select throws_ok($q$select app.save_trip_package(null::uuid, null::text, null::integer, null::text, null::boolean, null::jsonb)$q$,'P0001','no active tenant for caller','app.save_trip_package refuses a caller with no active tenant');
   select throws_ok($q$select app.store_trip_link(null::uuid, null::date)$q$,'P0001','no active tenant for caller','app.store_trip_link refuses a caller with no active tenant');
   select throws_ok($q$select * from app.pilgrimage_season_board()$q$,'P0001','no active tenant for caller','app.pilgrimage_season_board refuses a caller with no active tenant');
   select throws_ok($q$select app.end_trip_links(null::uuid)$q$,'P0001','no active tenant for caller','app.end_trip_links refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is 6320cbdfe21dd8e1b72c68955ff46386e941f2ef.

38. Check whether `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` contains `select throws_ok($q$select app.add_package_to_quotation(p_quotation_id => 'c3380000-0000-0`; if so record Already Applied when its Git blob is 37141f110089d4b3b0b3783aeebc23b144384417, and otherwise stop and report. Otherwise make exactly these 2 edits (test 196: each refusal of the new functions), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(146);
   ```
   with
   ```text
   select plan(162);
   ```

   b) immediately after the line
   ```text
   select throws_ok($q$select app.advance_quotation(p_quotation_id => current_setting('l.q')::uuid, p_to_status => null, p_reason => 'spec338 reason')$q$, 'P0001', $m$transition not allowed: draft -> <NULL>$m$, $d$app.advance_quotation#3 refuses$d$);
   ```
   insert
   ```text
   select throws_ok($q$select app.add_package_to_quotation(p_quotation_id => current_setting('l.q')::uuid, p_package_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_travellers => 0, p_lines_seen => 0, p_package_seen => null::timestamptz)$q$, '22023', $m$travellers must be between 1 and 999$m$, $d$app.add_package_to_quotation#2 refuses$d$);
   select throws_ok($q$select app.add_package_to_quotation(p_quotation_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_package_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_travellers => 1, p_lines_seen => 0, p_package_seen => null::timestamptz)$q$, '42501', $m$quotation is not in your tenant$m$, $d$app.add_package_to_quotation#3 refuses$d$);
   select throws_ok($q$select app.add_package_to_quotation(p_quotation_id => current_setting('l.q')::uuid, p_package_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_travellers => 1, p_lines_seen => 0, p_package_seen => null::timestamptz)$q$, '42501', $m$the package is not in your tenant$m$, $d$app.add_package_to_quotation#4 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => '[]'::jsonb)$q$, 'P0001', $m$quotation is not in your tenant$m$, $d$app.copy_quotation#2 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => current_setting('l.q')::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => null::jsonb)$q$, '22023', $m$the lines to copy must be a list$m$, $d$app.copy_quotation#3 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => current_setting('l.q')::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => '[]'::jsonb)$q$, '22023', $m$a copy takes 1 to 100 lines$m$, $d$app.copy_quotation#4 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => current_setting('l.q')::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => '[7]'::jsonb)$q$, '22023', $m$each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters$m$, $d$app.copy_quotation#5 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => current_setting('l.q')::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => '[{"item_id":"c3380000-0000-0000-0000-00000000dead","quantity":1,"unit_price":1},{"item_id":"c3380000-0000-0000-0000-00000000dead","quantity":1,"unit_price":1}]'::jsonb)$q$, '22023', $m$a source line can be copied once$m$, $d$app.copy_quotation#6 refuses$d$);
   select throws_ok($q$select app.copy_quotation(p_quotation_id => current_setting('l.q')::uuid, p_customer_id => current_setting('l.c')::uuid, p_currency_code => 'EGP', p_lines => '[{"item_id":"c3380000-0000-0000-0000-00000000dead","quantity":1,"unit_price":1}]'::jsonb)$q$, 'P0001', $m$a line to copy is not on this quotation$m$, $d$app.copy_quotation#7 refuses$d$);
   select throws_ok($q$select app.save_trip_package(p_package_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_name => 'Spec338', p_nights => 1, p_currency_code => 'EGP', p_is_active => true, p_lines => '[{"service_type_code":"hotel","price_per_person":1}]'::jsonb)$q$, '42501', $m$the package is not in your tenant$m$, $d$app.save_trip_package#2 refuses$d$);
   select throws_ok($q$select app.add_quotation_lines_to_booking(p_booking_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_lines => null::uuid[])$q$, 'P0001', $m$booking is not in your tenant$m$, $d$app.add_quotation_lines_to_booking#2 refuses$d$);
   select throws_ok($q$select app.create_trip_link(p_booking_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_ends_on => null::date)$q$, 'P0001', $m$booking is not in your tenant$m$, $d$app.create_trip_link#1 refuses$d$);
   select throws_ok($q$select app.stop_trip_links(p_booking_id => 'c3380000-0000-0000-0000-00000000dead'::uuid)$q$, 'P0001', $m$booking is not in your tenant$m$, $d$app.stop_trip_links#1 refuses$d$);
   select throws_ok($q$select app.store_trip_link(p_booking_id => 'c3380000-0000-0000-0000-00000000dead'::uuid, p_ends_on => null::date)$q$, 'P0001', $m$booking is not in your tenant$m$, $d$app.store_trip_link#2 refuses$d$);
   select throws_ok($q$select app.store_trip_link(p_booking_id => current_setting('l.b')::uuid, p_ends_on => '2000-01-01'::date)$q$, '22023', $m$the link must end between today and one year from today$m$, $d$app.store_trip_link#4 refuses$d$);
   select throws_ok($q$select app.end_trip_links(p_booking_id => 'c3380000-0000-0000-0000-00000000dead'::uuid)$q$, 'P0001', $m$booking is not in your tenant$m$, $d$app.end_trip_links#2 refuses$d$);
   ```

   The resulting file's Git blob is 37141f110089d4b3b0b3783aeebc23b144384417.

39. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `The open links of a booking were stopped, by a member or because the booking passed to ano`; if so record Already Applied when its Git blob is c8b7b711d1373d0320d3dd46d9d84044b7a37ee2, and otherwise stop and report. Otherwise make exactly these 5 edits (canon 27: the three new events and three that are now emitted), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   A company changed its name, legal name, phone, email or default currency, through `public.update_company_details` or directly (`20261223100000`). The payload holds the previous and the current values.

   ```
   insert
   ```text
   ## trip_package_saved

   Severity: info

   A trip package was saved, new or changed (`20261227160000`). It holds the number of lines and whether the package was and is active or retired, and no price.

   ```

   b) immediately after the lines
   ```text
   ## booking_cancelled

   Severity: warning

   Requires:

   - Cancellation reason

   ```
   insert
   ```text
   ## trip_link_created

   Severity: info

   A member made a private link for the customer of a booking (`20261227170000`). It holds the link's id and its last day, never the code.

   ## trip_links_stopped

   Severity: info

   The open links of a booking were stopped, by a member or because the booking passed to another customer (`customer_changed`) or the company switched the feature off (`feature_switched`). It holds how many were stopped and, when no member asked for it, why. Stopping when none is open leaves no entry.

   ```

   c) immediately after the lines
   ```text
   ## booking_item_supplier_assigned

   Severity: info

   ```
   insert
   ```text
   Created when the supplier of a booked service is set, changed or taken off (`20261227150000`), with the supplier before and after.

   ```

   d) immediately after the lines
   ```text
   ## booking_item_cost_entered

   Severity: info

   ```
   insert
   ```text
   Created when an unlocked cost changes, or its currency does while it has a cost. It holds no amount: who may read the booked service may read its events, and the cost needs `VIEW_FINANCIAL_DOCUMENTS`.

   ```

   e) immediately after the lines
   ```text
   - New cost
   - Reason
   ```
   insert
   ```text

   The entry records who and when. The three required values are not recorded yet: they need a store that ordinary staff cannot read, and come with the form that edits a locked cost.
   ```

   The resulting file's Git blob is c8b7b711d1373d0320d3dd46d9d84044b7a37ee2.

40. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `| SHARE_TRIP_LINK | Yes | Yes | Yes | Yes | No | Yes | Yes | No | branch/department |`; if so record Already Applied when its Git blob is f51d6836d37b1114ca1b03e9361faa9f78075788, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 28: the right to share a trip link), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | ALLOW_ISSUE_WITH_NEGATIVE_BALANCE | Yes | Yes | Yes | No | Yes | No | No | No | branch/tenant |
   ```
   insert
   ```text
   | SHARE_TRIP_LINK | Yes | Yes | Yes | Yes | No | Yes | Yes | No | branch/department |
   ```

   b) immediately after the line
   ```text
   - Company assets (SPEC-360) are written under `CREATE_JOURNAL_ENTRY`, unchanged. Their cost (`purchase_amount`) is read only through `app.company_asset_cost` and the view `company_asset_register` by a holder of `VIEW_FINANCIAL_DOCUMENTS`, and is masked for everyone else; which branches' assets a member sees follows `VIEW_ALL_BRANCHES` and branch assignment.
   ```
   insert
   ```text
   - Filling a booking from its accepted quotation (`public.add_quotation_lines_to_booking`, V1 step 3) asks `CREATE_BOOKING_ITEM` and runs as its caller; each line enters once. When services were already typed by hand the caller names the lines.
   - Changing or removing a booked service's supplier asks `ASSIGN_SUPPLIER` (V1 step 3), by any way of writing.
   - `SHARE_TRIP_LINK` (V1 step 3) makes and stops the private link of a booking the caller can open. `public.trip_by_link(code)` is the only function a signed-out visitor may run: it returns the agency's contacts, dates, place, services, flights, hotels and how many passports are missing, and never a name, passport, price, cost, supplier, note or reference. A wrong, ended or stopped link, a suspended company and a feature switched off all answer the same nothing. A link can be stopped after the subscription has ended. Links stop for good when the booking passes to another customer and when the company switches the feature off; none is made while it is off. `public.booking_message_number(booking, customer)` returns the one number a message about the booking may go to, only to a person who can open both the booking and its customer; it returns nothing when the booking is another customer's by then, and nothing when another active customer of the company has the same number, and the page then offers no message.
   ```

   The resulting file's Git blob is f51d6836d37b1114ca1b03e9361faa9f78075788.

41. Check whether `_ORVION_CANONICAL/31_schema_draft.md` contains `- A service names a line only of its booking's accepted quotation, for the same customer,`; if so record Already Applied when its Git blob is 791f98ae890dde2bfa89c6ebbba188073b33f919, and otherwise stop and report. Otherwise make exactly these 3 edits (canon 31: the four new tables and the quotation line link), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - Accepted quotations may create bookings.
   ```
   insert
   ```text
   - `public.add_quotation_lines_to_booking` makes one draft booked service of each line, once, at the line's own total and with cost 0. When the booking has services typed by hand it refuses to add all of them unasked; the caller names the lines.
   - A service names a line only of its booking's accepted quotation, for the same customer, and with the line's service, currency and total; it is open at that moment, and whoever writes it can open the quotation.
   - `public.copy_quotation` makes a new draft from chosen lines; the lead, validity, status and approval are not copied.

   ## trip_packages

   Purpose:

   A trip the agency sells again and again, put into a draft quotation in one press.

   Core fields:

   - id
   - tenant_id
   - name (unique among the active packages of the company)
   - nights (0 to 120)
   - currency_code
   - is_active
   - created_by
   - created_at
   - updated_at

   Rules:

   - Its price is the sum of its lines and is never stored.
   - Every member reads packages. `public.save_trip_package` is the only way to write one and needs `MANAGE_TENANT_SETTINGS`; a save over a newer one is refused.
   - A package is retired, never deleted. Its prices are copied into a quotation, so a later change never touches one.

   ## trip_package_lines

   Purpose:

   The services of a trip package, in order.

   Core fields:

   - id
   - tenant_id
   - package_id
   - sort_order (1 to 30)
   - service_type_code
   - program_category_code nullable
   - description nullable
   - price_per_person numeric (for one traveller, in the package currency)

   Rules:

   - Replaced as a whole when the package is saved.
   - `public.add_package_to_quotation` adds each line through the same function as a typed line, so the price caps and the draft-only rule hold. It names the `updated_at` of the package the caller saw, and is refused when the package has changed since.

   ## pilgrimage_season_places

   Purpose:

   How many Hajj or Umrah places the company has for the trips that leave between two days.

   Core fields:

   - id
   - tenant_id
   - service_type_code (`hajj` or `umrah`)
   - program_category_code nullable (none means every category together)
   - season_label
   - departs_from
   - departs_to
   - places (1 to 99,999)
   - source_reference (where the number comes from)
   - is_active
   - created_by
   - created_at
   - updated_at nullable

   Rules:

   - Written with `MANAGE_TENANT_SETTINGS`. Only `is_active` changes afterwards: a wrong row is switched off and the right one added.
   - `public.pilgrimage_season_board` compares the number with the pilgrims of the whole company and needs `CREATE_QUOTATION`. A person on the traveller list of a service counts once there; their category is their own programme's, or the service's. A service with a person whose category is not known, or with nobody named, is counted as `unnamed`. It informs and never refuses a sale.
   ```

   b) immediately after the lines
   ```text
   - cancelled_at nullable
   - is_archived
   - archived_at
   - archived_by
   - archive_reason

   ```
   insert
   ```text
   ## trip_links

   Purpose:

   The private links a customer opens a booking's trip with, without signing in.

   Core fields:

   - id
   - tenant_id
   - booking_id
   - code_hash (SHA-256 of the code; readable by nobody. The code itself is shown once and never stored)
   - ends_at
   - created_by
   - created_at
   - stopped_at nullable

   Rules:

   - Written only by `public.create_trip_link` and `public.stop_trip_links` (`SHARE_TRIP_LINK`), for a booking that is not cancelled, void, refunded or archived.
   - A link ends with the trip, or after 30 days when the trip has no day ahead, and at most one year from today.
   - A link is its customer's: it stops for good when the booking passes to another customer, and when the company switches the feature off. While it is off no link is made.

   ```

   c) immediately after the lines
   ```text
   One service inside booking.

   Core fields:

   - id
   - tenant_id
   - booking_id
   ```
   insert
   ```text
   - quotation_item_id nullable (the quotation line it came from; never changes once set, one per line and booking)
   ```

   The resulting file's Git blob is 791f98ae890dde2bfa89c6ebbba188073b33f919.

42. Check whether `apps/web/scripts/local-fixture.mjs` contains `demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "fec"], do`; if so record Already Applied when its Git blob is fe75403f8a9d4e0a2470684de74dbe25715f54e3, and otherwise stop and report. Otherwise make exactly these 4 edits (the local test company), each matched once, and change nothing else:

   a) replace the lines
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef"], domain: () => "e2e.test" },
   ```
   with
   ```text
     demo: { tenant: "fe1", staff: ["fe1", "fe3", "fe4", "fe8", "fea", "fee", "ff0", "fec"], domain: (g) => ["fe1.test", "fe3.test", "fe4.test", "fe8.test", "fea.test", "fee.test", "ff0.test", "nile.test"][g] },
     e2e: { tenant: "fe2", staff: ["fe5", "fe6", "fe7", "fe9", "feb", "fef", "ff1"], domain: () => "e2e.test" },
   ```

   b) immediately after the lines
   ```text
     scheduler: { tenant: "c", role: "ceo", name: "Nadia Shaker" },
   };

   ```
   insert
   ```text
   /** planner: a CEO for trip packages (the packages spec); registrar: another for season places (the seasons spec). */
   export const PLANNERS = {
     planner: { tenant: "c", role: "ceo", name: "Salma Adel" },
     registrar: { tenant: "c", role: "ceo", name: "Heba Sami" },
   };

   ```

   c) replace the line
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, VIEWPOINTS];
   ```
   with
   ```text
   const GROUPS = [ROLES, WRITERS, SOLO, STEWARDS, ADMINS, CONTROLLERS, PLANNERS, VIEWPOINTS];
   // A fourth account would take the next slot's first id, and with it that account's identity.
   for (const g of GROUPS) if (g !== VIEWPOINTS && Object.keys(g).length > 3) throw new Error(`Three accounts per group at most: ${Object.keys(g).join(", ")}`);
   ```

   d) replace the line
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```
   with
   ```text
   /** @param {string} slot @param {keyof typeof ROLES | keyof typeof WRITERS | keyof typeof SOLO | keyof typeof STEWARDS | keyof typeof ADMINS | keyof typeof CONTROLLERS | keyof typeof PLANNERS} who (the e2e tests' accounts; the demo world also passes VIEWPOINTS keys) */
   ```

   The resulting file's Git blob is fe75403f8a9d4e0a2470684de74dbe25715f54e3.

43. Check whether `apps/web/src/lib/database.types.ts` contains `foreignKeyName: "booking_items_quotation_item_id_fkey"`; if so record Already Applied when its Git blob is 04c38c098b747bc04a2562aa5b71a424f19c4a3d, and otherwise stop and report. Otherwise make exactly these 15 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_rate": number | null,"completed_at": string | null,"cost_amount": number,"cost_locked_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"finance_approval_required": boolean,"finance_approval_status_code": string | null,"finance_approval_withdrawal_reason": string | null,"finance_approval_withdrawn_at": string | null,"finance_approval_withdrawn_by": string | null,"id": string,"is_archived": boolean,"issued_at": string | null,"no_show_at": string | null,"no_show_recorded_by": string | null,"operational_owner_user_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"reassigned_at": string | null,"reassigned_by": string | null,"reassignment_reason": string | null,"sales_owner_branch_id": string | null,"sales_owner_department_id": string | null,"sales_owner_user_id": string | null,"selling_amount": number,"service_type_code": string,"sub_status_code": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
   ```
   with
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_rate": number | null,"completed_at": string | null,"cost_amount": number,"cost_locked_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"finance_approval_required": boolean,"finance_approval_status_code": string | null,"finance_approval_withdrawal_reason": string | null,"finance_approval_withdrawn_at": string | null,"finance_approval_withdrawn_by": string | null,"id": string,"is_archived": boolean,"issued_at": string | null,"no_show_at": string | null,"no_show_recorded_by": string | null,"operational_owner_user_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_item_id": string | null,"reassigned_at": string | null,"reassigned_by": string | null,"reassignment_reason": string | null,"sales_owner_branch_id": string | null,"sales_owner_department_id": string | null,"sales_owner_user_id": string | null,"selling_amount": number,"service_type_code": string,"sub_status_code": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
   ```

   b) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code": string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_item_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code": string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
   ```

   c) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code"?: string,"booking_id"?: string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code"?: string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code"?: string,"booking_id"?: string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_item_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code"?: string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```

   d) immediately after the lines
   ```text
         foreignKeyName: "booking_items_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "booking_items_quotation_item_id_fkey"
         columns: ["tenant_id","quotation_item_id"]
   isOneToOne: false
         referencedRelation: "quotation_items"
         referencedColumns: ["tenant_id","id"]
   ```

   e) immediately after the lines
   ```text
         foreignKeyName: "pilgrimage_price_caps_tenant_id_fkey"
         columns: ["tenant_id"]
   ```
   insert
   ```text
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"pilgrimage_season_places": {
                     Row: {
                       "created_at": string,"created_by": string | null,"departs_from": string,"departs_to": string,"id": string,"is_active": boolean,"places": number,"program_category_code": string | null,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"departs_from": string,"departs_to": string,"id"?: string,"is_active"?: boolean,"places": number,"program_category_code"?: string | null,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"departs_from"?: string,"departs_to"?: string,"id"?: string,"is_active"?: boolean,"places"?: number,"program_category_code"?: string | null,"season_label"?: string,"service_type_code"?: string,"source_reference"?: string,"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "pilgrimage_season_places_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "pilgrimage_season_places_tenant_id_fkey"
         columns: ["tenant_id"]
   ```

   f) immediately after the lines
   ```text
                       "auth_user_id"?: string,"created_at"?: string,"enrolled_at"?: string,"id"?: string,"is_active"?: boolean,"revoked_at"?: string | null
                     }
                     Relationships: [
                       
   ```
   insert
   ```text
                     ]
                   },"trip_links": {
                     Row: {
                       "booking_id": string,"code_hash": string,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"stopped_at": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_id": string,"code_hash": string,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"stopped_at"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "booking_id"?: string,"code_hash"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"stopped_at"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "trip_links_booking_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "trip_links_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "trip_links_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"trip_package_lines": {
                     Row: {
                       "description": string | null,"id": string,"package_id": string,"price_per_person": number,"program_category_code": string | null,"service_type_code": string,"sort_order": number,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "description"?: string | null,"id"?: string,"package_id": string,"price_per_person": number,"program_category_code"?: string | null,"service_type_code": string,"sort_order": number,"tenant_id": string
                     }
                     Update: {
                       "description"?: string | null,"id"?: string,"package_id"?: string,"price_per_person"?: number,"program_category_code"?: string | null,"service_type_code"?: string,"sort_order"?: number,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "trip_package_lines_package_fkey"
         columns: ["tenant_id","package_id"]
   isOneToOne: false
         referencedRelation: "trip_packages"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "trip_package_lines_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"trip_packages": {
                     Row: {
                       "created_at": string,"created_by": string | null,"currency_code": string,"id": string,"is_active": boolean,"name": string,"nights": number,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"is_active"?: boolean,"name": string,"nights": number,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"nights"?: number,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "trip_packages_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "trip_packages_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "trip_packages_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
   ```

   g) immediately after the lines
   ```text
   { Args: { "p_lead_id": string,"p_tag_code": string }; Returns: string
                              },
   ```
   insert
   ```text
   "add_package_to_quotation":
   { Args: { "p_lines_seen": number,"p_package_id": string,"p_package_seen": string,"p_quotation_id": string,"p_travellers": number }; Returns: number
                              },
   ```

   h) immediately after the lines
   ```text
   { Args: { "p_description"?: string,"p_program_category_code"?: string,"p_quantity"?: number,"p_quotation_id": string,"p_service_type_code": string,"p_unit_price": number }; Returns: string
                              },
   ```
   insert
   ```text
   "add_quotation_lines_to_booking":
   { Args: { "p_booking_id": string,"p_lines"?: (string)[] }; Returns: number
                              },
   ```

   i) immediately after the lines
   ```text
                 "amount": number,"booking_item_id": string,"check_code": string,"currency_code": string,"is_ok": boolean,"passenger_id": string,"passenger_name": string,"reason_code": string,"reference": string,"relevant_on": string
               }[]
                              },
   ```
   insert
   ```text
   "booking_message_number":
   { Args: { "p_booking_id": string,"p_customer_id": string }; Returns: string
                              },
   ```

   j) immediately after the lines
   ```text
   { Args: { "p_customer_id"?: string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                              },
   ```
   insert
   ```text
   "copy_quotation":
   { Args: { "p_currency_code": string,"p_customer_id": string,"p_idempotency_key"?: string,"p_lines": Json,"p_quotation_id": string,"p_valid_until"?: string }; Returns: string
                              },
   ```

   k) immediately after the lines
   ```text
   { Args: { "p_auth_user_id"?: string,"p_email": string,"p_full_name": string,"p_phone"?: string }; Returns: string
                              },
   ```
   insert
   ```text
   "create_trip_link":
   { Args: { "p_booking_id": string,"p_ends_on"?: string }; Returns: string
                              },
   ```

   l) immediately after the lines
   ```text
                 "device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string,"status_code": string,"verified_at": string
               }[]
                              },
   ```
   insert
   ```text
   "pilgrimage_season_board":
   { Args: Record<PropertyKey, never>; Returns: {
                 "arranging": number,"confirmed": number,"departs_from": string,"departs_to": string,"id": string,"places": number,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"undated": number,"unnamed": number
               }[]
                              },
   ```

   m) immediately after the lines
   ```text
   { Args: { "p_code": string,"p_is_active": boolean,"p_label": string,"p_list_code": string,"p_sort_order": number }; Returns: string
                              },
   ```
   insert
   ```text
   "save_trip_package":
   { Args: { "p_currency_code": string,"p_is_active": boolean,"p_lines": Json,"p_name": string,"p_nights": number,"p_package_id": string,"p_seen_updated_at"?: string }; Returns: string
                              },
   ```

   n) immediately after the lines
   ```text
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_channel_code": string,"p_customer_id"?: string,"p_lead_id"?: string }; Returns: string
                              },
   ```
   insert
   ```text
   "stop_trip_links":
   { Args: { "p_booking_id": string }; Returns: number
                              },
   ```

   o) immediately after the lines
   ```text
                 "feature_code": string,"is_enabled": boolean,"limit_value": number
               }[]
                              },
   ```
   insert
   ```text
   "trip_by_link":
   { Args: { "p_code": string }; Returns: Json
                              },
   ```

   The resulting file's Git blob is 04c38c098b747bc04a2562aa5b71a424f19c4a3d.

44. Check whether `apps/web/src/lib/crm.ts` contains `import { customerPhones } from "@/lib/whatsapp";`; if so record Already Applied when its Git blob is e3df8022559a44ce32f3589df060ee5fa230f5ac, and otherwise stop and report. Otherwise make exactly these 14 edits (the record reads), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { coversKey, managesMember, managesRole, managesUnit, reaches } from "@/lib/reach";
   ```
   insert
   ```text
   import { customerPhones } from "@/lib/whatsapp";
   ```

   b) immediately after the lines
   ```text
     return { name: data?.name ?? "", legalName: data?.legal_name ?? "", phone: data?.primary_phone ?? "", email: data?.primary_email ?? "" };
   });

   ```
   insert
   ```text
   /** What customerPhones() reads, for a customer inside another row. */
   const PHONES = "primary_phone, contacts:customer_contact_methods(contact_method_type_code, value, is_primary)" as const;

   ```

   c) replace the line
   ```text
         "id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, follow_up_due_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, primary_phone), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)",
   ```
   with
   ```text
         `id, title, lead_status_code, priority_code, requested_service_type_code, lead_source_code, closure_reason_code, assigned_user_id, expected_value, follow_up_due_at, last_contact_at, closed_at, created_at, customer_name_snapshot, customer_phone_snapshot, attribution_click_id, customer:customers!leads_customer_id_fkey(id, full_name, ${PHONES}), assignee:users!leads_assigned_user_id_fkey(full_name), department:departments!leads_department_id_fkey(name), branch:branches!leads_branch_id_fkey(name)`,
   ```

   d) replace the line
   ```text
         `${BOOKING_ROW}, updated_at, contact:customers!bookings_customer_id_fkey(primary_phone), cancelled_at, completed_at, quotation:quotations!bookings_quotation_id_fkey(id, quotation_number), lead:leads!bookings_lead_id_fkey(id, title), branch:branches!bookings_branch_id_fkey(name), department:departments!bookings_department_id_fkey(name)`,
   ```
   with
   ```text
         `${BOOKING_ROW}, updated_at, cancelled_at, completed_at, quotation:quotations!bookings_quotation_id_fkey(id, quotation_number), lead:leads!bookings_lead_id_fkey(id, title), branch:branches!bookings_branch_id_fkey(id, name), department:departments!bookings_department_id_fkey(name)`,
   ```

   e) replace the line
   ```text
         "id, service_type_code, base_status_code, sub_status_code, selling_amount, currency_code, cancellation_reason_code, finance_approval_required, finance_approval_status_code, cost_locked_at, supplier:suppliers!booking_items_supplier_id_fkey(name), travellers:booking_item_passengers!booking_item_passengers_booking_item_id_fkey(id, passenger:passengers!booking_item_passengers_passenger_id_fkey(id, full_name, passenger_type_code)), owner:users!booking_items_owner_user_id_fkey(id, full_name), sales_owner:users!booking_items_sales_owner_user_id_fkey(id, full_name), operational_owner:users!booking_items_operational_owner_user_id_fkey(id, full_name), links:internal_supplier_links!internal_supplier_links_booking_item_id_fkey(id, created_at, branch:branches!internal_supplier_links_provider_branch_id_fkey(name), department:departments!internal_supplier_links_provider_department_id_fkey(name)), approvals:approval_requests!approval_requests_booking_item_id_fkey(id, approval_type_code, approval_status_code, requested_at, reviewed_at, reason, rejection_reason, requested_selling_amount, requested_currency_code)",
   ```
   with
   ```text
         "id, service_type_code, base_status_code, sub_status_code, selling_amount, currency_code, cancellation_reason_code, finance_approval_required, finance_approval_status_code, cost_locked_at, supplier:suppliers!booking_items_supplier_id_fkey(id, name), quotation_item:quotation_items!booking_items_quotation_item_id_fkey(description, service_type_code), travellers:booking_item_passengers!booking_item_passengers_booking_item_id_fkey(id, passenger:passengers!booking_item_passengers_passenger_id_fkey(id, full_name, passenger_type_code)), owner:users!booking_items_owner_user_id_fkey(id, full_name), sales_owner:users!booking_items_sales_owner_user_id_fkey(id, full_name), operational_owner:users!booking_items_operational_owner_user_id_fkey(id, full_name), links:internal_supplier_links!internal_supplier_links_booking_item_id_fkey(id, created_at, branch:branches!internal_supplier_links_provider_branch_id_fkey(name), department:departments!internal_supplier_links_provider_department_id_fkey(name)), approvals:approval_requests!approval_requests_booking_item_id_fkey(id, approval_type_code, approval_status_code, requested_at, reviewed_at, reason, rejection_reason, requested_selling_amount, requested_currency_code)",
   ```

   f) immediately after the lines
   ```text
       items: items.data.map((item) => ({ ...item, cost_amount: costs.get(item.id)?.cost_amount ?? null, profit: costs.get(item.id)?.profit ?? null })),
     };
   });

   ```
   insert
   ```text
   /**
    * The lines of a booking's accepted quotation that have no service on the booking yet. A cancelled or archived
    * service still holds its line, exactly as add_quotation_lines_to_booking counts them.
    */
   export const getMissingQuotationLines = cache(async (bookingId: string, quotationId: string) => {
     if (!isUuid(bookingId) || !isUuid(quotationId)) return [];
     const supabase = await database();
     const [lines, used] = await Promise.all([
       supabase
         .from("quotation_items")
         .select("id, service_type_code, description, quantity, total_amount, currency_code, quotation:quotations!inner(quotation_status_code)")
         .eq("quotation_id", quotationId)
         .order("created_at")
         .order("id"),
       supabase.from("booking_items").select("quotation_item_id").eq("booking_id", bookingId).not("quotation_item_id", "is", null),
     ]);
     if (lines.error) fail("the quotation's lines", lines.error);
     if (used.error) fail("the booking's quotation lines", used.error);
     const taken = new Set(used.data.map((item) => item.quotation_item_id));
     return lines.data.filter((line) => line.quotation.quotation_status_code === "accepted" && !taken.has(line.id));
   });

   ```

   g) immediately after the line
   ```text
       mayAddItem: keys.has("CREATE_BOOKING_ITEM"),
   ```
   insert
   ```text
       mayEnterCost: keys.has("ENTER_COST"),
   ```

   h) immediately after the line
   ```text
       mayCorrectManifest: keys.has("CORRECT_PASSENGER_MANIFEST"),
   ```
   insert
   ```text
       mayAssignSupplier: keys.has("ASSIGN_SUPPLIER"),
   ```

   i) immediately after the lines
   ```text
     if (error) fail("the payment schedule", error);
     return data;
   }

   ```
   insert
   ```text
   /** The booking's trip links a customer can still open, the longest first; the secret itself is never readable. */
   export async function getWorkingTripLinks(bookingId: string) {
     const { data, error } = await (await database())
       .from("trip_links")
       .select("id, ends_at")
       .eq("booking_id", bookingId)
       .is("stopped_at", null)
       .gt("ends_at", new Date().toISOString())
       .order("ends_at", { ascending: false });
     if (error) fail("the trip links", error);
     return data;
   }

   ```

   j) replace the line
   ```text
         const { data, error } = await supabase.from("passengers").select("id, customer:customers(id, full_name, primary_phone)").in("id", chunk);
   ```
   with
   ```text
         const { data, error } = await supabase.from("passengers").select(`id, customer:customers(id, full_name, ${PHONES})`).in("id", chunk);
   ```

   k) immediately after the lines
   ```text
     return new Map(parts.flat().flatMap((p) => (p.customer ? [[p.id, p.customer] as const] : [])));
   }

   ```
   insert
   ```text
   /**
    * The one number a message about this booking may go to, for the customer the message names; null when there is none, when it
    * is another customer's too, or when the booking has passed to another customer since it was read.
    */
   export async function getBookingMessageNumber(bookingId: string, customerId: string) {
     // The generated type says text and not null; the database answers null as described.
     const { data, error } = await (await database()).rpc("booking_message_number", { p_booking_id: bookingId, p_customer_id: customerId });
     if (error) fail("the number for messages", error);
     return data as string | null;
   }

   ```

   l) immediately after the lines
   ```text
     if (error) fail("the price caps", error);
     return data;
   });

   ```
   insert
   ```text
   /** Each season number in use with what the company's bookings take of it (pilgrimage_season_board, CREATE_QUOTATION). */
   export const listSeasonPlaces = cache(async () => {
     const { data, error } = await (await database()).rpc("pilgrimage_season_board");
     if (error) fail("the season places", error);
     return data;
   });

   ```

   m) immediately after the lines
   ```text
     return { categories: codes.get("pilgrimage_category") ?? [], currency };
   }

   ```
   insert
   ```text
   /** The company's trip packages with their lines and price per person, offered ones first (save_trip_package writes them). */
   export const listTripPackages = cache(async () => {
     const { data, error } = await (await database())
       .from("trip_packages")
       .select("id, name, nights, currency_code, is_active, updated_at, trip_package_lines(sort_order, service_type_code, program_category_code, description, price_per_person)")
       .order("is_active", { ascending: false })
       .order("name")
       .order("sort_order", { referencedTable: "trip_package_lines" })
       .limit(200);
     if (error) fail("the trip packages", error);
     return data.map((pack) => ({
       ...pack,
       price: pack.trip_package_lines.reduce((sum, row) => sum + Math.round(row.price_per_person * 100), 0) / 100,
     }));
   });

   export async function getPackageOptions() {
     const [codes, currency] = await Promise.all([catalogCodes(["service_type", "pilgrimage_category"]), getTenantCurrency()]);
     return { services: codes.get("service_type") ?? [], categories: codes.get("pilgrimage_category") ?? [], currency };
   }

   ```

   n) immediately after the lines
   ```text
     return { branches, staff, suppliers, caps, customers, quotations };
   }
   ```
   insert
   ```text

   /** The number a chat with each of these customers opens. */
   export async function getChatPhones(ids: string[]) {
     const db = await database();
     const unique = [...new Set(ids)];
     const phones = new Map<string, string | null>();
     for (let start = 0; start < unique.length; start += 100) {
       const { data, error } = await db.from("customers").select(`id, ${PHONES}`).in("id", unique.slice(start, start + 100));
       if (error) fail("the customers' phones", error);
       for (const customer of data) phones.set(customer.id, customerPhones(customer).chat);
     }
     return phones;
   }
   ```

   The resulting file's Git blob is e3df8022559a44ce32f3589df060ee5fa230f5ac.

45. Check whether `apps/web/src/lib/crm-forms.ts` contains `const from = uuid(fields, "from");`; if so record Already Applied when its Git blob is 2a89def9b24a7886dd79a31748dcefaa477d088f, and otherwise stop and report. Otherwise make exactly these 11 edits (the form parsers), each matched once, and change nothing else:

   a) replace the line
   ```text
   export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "priceChanged" | "noFile" | "failed";
   ```
   with
   ```text
   export type WriteError = "unsure" | "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "seasonTaken" | "needsApproval" | "priceChanged" | "noFile" | "failed";
   ```

   b) replace the line
   ```text
    * number is left to the database.
   ```
   with
   ```text
    * number is left to the database. `from` names the quotation whose lines the form copies.
   ```

   c) replace the line
   ```text
   export type QuotationInput = { customerId: string; leadId: string | null; validUntil: string | null; key: string };
   ```
   with
   ```text
   /** `currency` is the one the page showed, for the prices of a copy. */
   export type QuotationInput = { customerId: string; leadId: string | null; validUntil: string | null; from: string | null; currency: string; key: string };
   ```

   d) immediately after the lines
   ```text
     const customerId = uuid(fields, "customerId");
     const leadId = uuid(fields, "leadId");
   ```
   insert
   ```text
     const from = uuid(fields, "from");
   ```

   e) replace the lines
   ```text
     if (!idempotencyKey || !customerId || leadId === undefined || (day && !validUntil)) return { ok: false };
     return { ok: true, value: { customerId, leadId, validUntil, key: idempotencyKey } };
   ```
   with
   ```text
     if (!idempotencyKey || !customerId || leadId === undefined || from === undefined || (day && !validUntil)) return { ok: false };
     return { ok: true, value: { customerId, leadId, validUntil, from, currency: text(fields, "currency"), key: idempotencyKey } };
   ```

   f) immediately after the lines
   ```text
     return { ok: true, value: { quotationId, serviceTypeCode, quantity: Number(quantity), unitPrice: Number(price), description, category: isPilgrimage(serviceTypeCode) ? category : null, since: replaySince(fields, now) } };
   }

   ```
   insert
   ```text
   /**
    * The lines a new quotation copies from another (copy_quotation): the ticked ones, each with the quantity, price and
    * description as typed. The service and the category are not read here: the database takes them from the source line.
    */
   export type CopiedLine = { item_id: string; quantity: number; unit_price: number; description: string | null };

   export function parseCopiedLines(fields: Fields & ListFields): Parsed<CopiedLine[]> {
     const lines: CopiedLine[] = [];
     for (const id of fields.getAll("use")) {
       if (typeof id !== "string" || !isUuid(id)) return { ok: false };
       const quantity = text(fields, `quantity-${id}`);
       const price = text(fields, `unitPrice-${id}`);
       const description = line(fields, `description-${id}`, 500);
       if (description === undefined || !QUANTITY.test(quantity) || Number(quantity) <= 0 || !AMOUNT.test(price)) return { ok: false };
       lines.push({ item_id: id, quantity: Number(quantity), unit_price: Number(price), description });
     }
     return lines.length ? { ok: true, value: lines } : { ok: false };
   }

   ```

   g) immediately after the lines
   ```text
     return { branchId: branchId.toLowerCase(), departmentId: departmentId.toLowerCase() };
   }

   ```
   insert
   ```text
   /** A trip link's last day (create_trip_link); empty leaves it to the database: the trip's last day, or 30 days. Stopping sends only the booking. */
   export function parseTripLinkForm(fields: Fields): Parsed<{ bookingId: string; endsOn: string | null }> {
     const bookingId = uuid(fields, "bookingId");
     const endsOn = day(fields, "endsOn");
     return bookingId && endsOn !== undefined ? { ok: true, value: { bookingId, endsOn } } : { ok: false };
   }

   ```

   h) immediately after the lines
   ```text
         financeApproval: flag(fields, "financeApproval"),
         since: replaySince(fields, now),
       },
     };
   }

   ```
   insert
   ```text
   /** Fill a booking with its accepted quotation's lines (add_quotation_lines_to_booking): all of them, or the ticked ones where the page asked. */
   export function parseQuotationLinesForm(fields: Fields & ListFields): Parsed<{ bookingId: string; lines: string[] | null }> {
     const bookingId = uuid(fields, "bookingId");
     if (!bookingId) return { ok: false };
     if (text(fields, "choose") !== "1") return { ok: true, value: { bookingId, lines: null } };
     const lines = fields.getAll("line").filter((id): id is string => typeof id === "string" && isUuid(id));
     return lines.length && lines.length === fields.getAll("line").length ? { ok: true, value: { bookingId, lines } } : { ok: false };
   }

   type ItemCostInput = { bookingId: string; itemId: string; change: { cost_amount?: number; supplier_id?: string } };

   /**
    * A booked service's cost and supplier. Only what the person changed is sent, so saving a supplier never puts back
    * a cost that a colleague corrected after this page was opened.
    */
   export function parseItemCostForm(fields: Fields): Parsed<ItemCostInput> {
     const bookingId = uuid(fields, "bookingId");
     const itemId = uuid(fields, "itemId");
     const cost = text(fields, "costAmount");
     const costWas = text(fields, "costWas");
     const supplierId = uuid(fields, "supplier");
     if (!bookingId || !itemId || supplierId === undefined || (cost && !AMOUNT.test(cost)) || (!cost && costWas)) return { ok: false };
     const change: ItemCostInput["change"] = {};
     if (cost && (!costWas || Number(cost) !== Number(costWas))) change.cost_amount = Number(cost);
     if (supplierId && supplierId !== text(fields, "supplierWas")) change.supplier_id = supplierId;
     return { ok: true, value: { bookingId, itemId, change } };
   }

   ```

   i) immediately after the line
   ```text
         "is already settled",
   ```
   insert
   ```text
         "this booking has no quotation",
         "the quotation belongs to another customer",
         "only an accepted quotation can fill a booking",
         "the package was changed since you opened it",
         "the quotation was changed since you opened it",
         "the package is retired",
         "already has services typed by hand",
   ```

   j) immediately after the line
   ```text
     if (message.includes("no eligible employee")) return "noHandler";
   ```
   insert
   ```text
     // A second number in use for one service, category and season.
     if (message.includes("pilgrimage_season_places_in_use_key")) return "seasonTaken";
   ```

   k) immediately after the lines
   ```text
   export const parsePriceCapId = (fields: Fields) => uuid(fields, "capId") ?? null;

   ```
   insert
   ```text
   export type SeasonPlacesInput = { service: string; category: string | null; season: string; places: number; from: string; to: string; source: string };

   /** The Hajj or Umrah places of a season, by its table's limits. No category means the number covers them all. */
   export function parseSeasonPlacesForm(fields: Fields): Parsed<SeasonPlacesInput> {
     const service = code(fields, "service");
     const category = code(fields, "category");
     const season = line(fields, "season", 60);
     const places = whole(fields, "places", 1, 99999);
     const from = text(fields, "from");
     const to = text(fields, "to");
     const source = line(fields, "source", 300);
     if (!service || !isPilgrimage(service) || category === undefined || !season || !places || !source || !isDay(from) || !isDay(to) || to < from) return { ok: false };
     return { ok: true, value: { service, category, season, places, from, to, source } };
   }

   export const parseSeasonPlacesId = (fields: Fields) => uuid(fields, "placesId") ?? null;

   export const PACKAGE_LINES_MAX = 30;
   const PACKAGE_LINE_FIELDS = ["service", "category", "description", "price"] as const;

   /** Every field name of the package form: its own, then each possible line's. */
   export const packageFields = () => [
     "packageId",
     "seen",
     "packageName",
     "nights",
     "active",
     ...Array.from({ length: PACKAGE_LINES_MAX }, (_, row) => PACKAGE_LINE_FIELDS.map((field) => `l${row}${field}`)).flat(),
   ];

   export type TripPackageInput = {
     packageId: string | null;
     seen: string | null;
     name: string;
     nights: number;
     active: boolean;
     lines: { service_type_code: string; program_category_code: string | null; description: string | null; price_per_person: number }[];
   };

   /** A trip package by save_trip_package's limits. An untouched line is skipped; a price of 0 means included. */
   export function parseTripPackageForm(fields: Fields): Parsed<TripPackageInput> {
     const packageId = uuid(fields, "packageId");
     const seen = text(fields, "seen");
     const name = line(fields, "packageName", 120);
     const nights = whole(fields, "nights", 0, 120);
     if (packageId === undefined || (packageId && Number.isNaN(Date.parse(seen))) || !name || nights == null) return { ok: false };
     const lines: TripPackageInput["lines"] = [];
     for (let row = 0; row < PACKAGE_LINES_MAX; row += 1) {
       if (PACKAGE_LINE_FIELDS.every((field) => !text(fields, `l${row}${field}`))) continue;
       const service = code(fields, `l${row}service`);
       const category = code(fields, `l${row}category`);
       const description = line(fields, `l${row}description`, 500);
       const price = /^0+(\.0{1,2})?$/.test(text(fields, `l${row}price`)) ? 0 : money(fields, `l${row}price`);
       if (!service || category === undefined || description === undefined || price == null) return { ok: false };
       lines.push({ service_type_code: service, program_category_code: isPilgrimage(service) ? category : null, description, price_per_person: price });
     }
     if (lines.length === 0) return { ok: false };
     return { ok: true, value: { packageId, seen: packageId ? seen : null, name, nights, active: text(fields, "active") === "on", lines } };
   }

   export type PackageUseInput = { quotationId: string; packageId: string; travellers: number; linesSeen: number; packageSeen: string };

   export function parsePackageUseForm(fields: Fields): Parsed<PackageUseInput> {
     const quotationId = uuid(fields, "quotationId");
     const packageId = uuid(fields, "packageId");
     const travellers = whole(fields, "travellers", 1, 999);
     const linesSeen = whole(fields, "linesSeen", 0, 99999);
     const packageSeen = text(fields, `seen-${packageId}`);
     if (!quotationId || !packageId || travellers == null || linesSeen == null || Number.isNaN(Date.parse(packageSeen))) return { ok: false };
     return { ok: true, value: { quotationId, packageId, travellers, linesSeen, packageSeen } };
   }

   ```

   The resulting file's Git blob is 2a89def9b24a7886dd79a31748dcefaa477d088f.

46. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `parseQuotationLinesForm,`; if so record Already Applied when its Git blob is 4f9b026f96020cf2c5875585d32715f249aabc1d, and otherwise stop and report. Otherwise make exactly these 12 edits (unit tests of the form parsers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseInvoiceMoveForm,
   ```
   insert
   ```text
     PACKAGE_LINES_MAX,
     packageFields,
     parseItemCostForm,
     parsePackageUseForm,
     parseTripLinkForm,
     parseTripPackageForm,
   ```

   b) immediately after the line
   ```text
     parsePassengerForm,
   ```
   insert
   ```text
     parseCopiedLines,
   ```

   c) immediately after the line
   ```text
     parsePriceCapForm,
   ```
   insert
   ```text
     parseSeasonPlacesForm,
   ```

   d) immediately after the line
   ```text
     parseQuotationItemForm,
   ```
   insert
   ```text
     parseQuotationLinesForm,
   ```

   e) immediately after the lines
   ```text
       expect(parseInteractionForm(interaction({ summary: "a\u0007b" })).ok).toBe(false);
     });
   });

   ```
   insert
   ```text
   describe("parseCopiedLines", () => {
     /** The fields of one offered line; `use` names it only when it is ticked. */
     const offered = (id: string, more: Record<string, string> = {}, ticked = true) => {
       const fields = { quantity: "2", unitPrice: "1250.50", description: " Three nights ", ...more };
       return [...(ticked ? [["use", id]] : []), ...Object.entries(fields).map(([name, value]) => [`${name}-${id}`, value])];
     };
     const parse = (...lines: string[][][]) => {
       const data = new FormData();
       for (const [name, value] of lines.flat()) data.append(name, value);
       return parseCopiedLines(data);
     };

     it("takes the ticked lines as typed, and nothing else of them", () => {
       expect(parse(offered(BRANCH, { serviceType: "visa" }), offered(DEPARTMENT, { description: "" }), offered(KEY, {}, false))).toEqual({
         ok: true,
         value: [
           { item_id: BRANCH, quantity: 2, unit_price: 1250.5, description: "Three nights" },
           { item_id: DEPARTMENT, quantity: 2, unit_price: 1250.5, description: null },
         ],
       });
     });

     it("does not look at the values of a line that was left out", () => {
       expect(parse(offered(BRANCH), offered(KEY, { unitPrice: "" }, false)).ok).toBe(true);
     });

     it("refuses a copy without a line, and the whole copy when one ticked line is wrong", () => {
       expect(parse(offered(BRANCH, {}, false))).toEqual({ ok: false });
       expect(parse(offered("QUO-1"))).toEqual({ ok: false });
       for (const wrong of <Record<string, string>[]>[{ unitPrice: "" }, { unitPrice: "-1" }, { quantity: "" }, { quantity: "0" }, { quantity: "two" }, { description: "x".repeat(501) }])
         expect(parse(offered(BRANCH), offered(DEPARTMENT, wrong)).ok, JSON.stringify(wrong).slice(0, 40)).toBe(false);
     });

     it("names the quotation to copy from only by its id", () => {
       const from = (value: string) => parseQuotationForm(form({ customerId: BRANCH, from: value, idempotencyKey: SEND }));
       expect(from(KEY)).toMatchObject({ ok: true, value: { from: KEY } });
       expect(from("")).toMatchObject({ ok: true, value: { from: null } });
       expect(from("QUO-1").ok).toBe(false);
     });

     it("carries the currency the page showed", () => {
       const shown = (over: Record<string, string>) => parseQuotationForm(form({ customerId: BRANCH, idempotencyKey: SEND, ...over }));
       expect(shown({ currency: "EGP" })).toMatchObject({ ok: true, value: { currency: "EGP" } });
       expect(shown({})).toMatchObject({ ok: true, value: { currency: "" } });
     });
   });

   ```

   f) immediately after the lines
   ```text
         expect(writeError({ code: "23514", message })).toBe("priceCap");
       }
   ```
   insert
   ```text
       expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "pilgrimage_season_places_in_use_key"' })).toBe("seasonTaken");
       expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "customers_pkey"' })).toBe("duplicate");
   ```

   g) replace the line
   ```text
       expect(parseQuotationForm(quotation())).toEqual({ ok: true, value: { customerId: KEY, leadId: null, validUntil: null, key: SEND } });
   ```
   with
   ```text
       expect(parseQuotationForm(quotation())).toEqual({ ok: true, value: { customerId: KEY, from: null, currency: "", leadId: null, validUntil: null, key: SEND } });
   ```

   h) replace the line
   ```text
         value: { customerId: KEY, leadId: LEAD, validUntil: "2026-12-11T21:59:00.000Z", key: SEND },
   ```
   with
   ```text
         value: { customerId: KEY, from: null, currency: "", leadId: LEAD, validUntil: "2026-12-11T21:59:00.000Z", key: SEND },
   ```

   i) immediately after the lines
   ```text
         expect(parseQuotationForm(quotation(over))).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("parseSeasonPlacesForm", () => {
     const places = (over: Record<string, string> = {}) =>
       form({ service: "umrah", category: "", season: " Umrah 1448 ", places: "120", from: "2025-12-01", to: "2026-02-28", source: "Letter 7", ...over });
     it("reads a season's places, for one category or for all of them", () => {
       expect(parseSeasonPlacesForm(places())).toEqual({
         ok: true,
         value: { service: "umrah", category: null, season: "Umrah 1448", places: 120, from: "2025-12-01", to: "2026-02-28", source: "Letter 7" },
       });
       expect(parseSeasonPlacesForm(places({ service: "hajj", category: "vip", to: "2025-12-01" }))).toMatchObject({ ok: true, value: { service: "hajj", category: "vip" } });
     });
     it("refuses another service, a missing field, no whole number of places, an impossible day and an end before the start", () => {
       for (const over of <Record<string, string>[]>[
         { service: "hotel" },
         { service: "" },
         { category: "Not a code" },
         { season: " " },
         { places: "" },
         { places: "0" },
         { places: "1.5" },
         { places: "100000" },
         { from: "2026-02-30" },
         { to: "2025-11-30" },
         { source: "" },
       ]) {
         expect(parseSeasonPlacesForm(places(over)), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   });

   ```

   j) immediately after the lines
   ```text
         expect(parseBookingItemMoveForm(move(over))).toEqual({ ok: false });
       }
     });
   });

   ```
   insert
   ```text
   describe("parseQuotationLinesForm", () => {
     it("reads the booking and refuses anything else", () => {
       expect(parseQuotationLinesForm(form({ bookingId: KEY }))).toEqual({ ok: true, value: { bookingId: KEY, lines: null } });
       for (const bookingId of ["", "not-an-id"]) expect(parseQuotationLinesForm(form({ bookingId }))).toEqual({ ok: false });
     });
     it("takes the ticked lines where the page asked which, and refuses none", () => {
       const ticked = (...lines: string[]) => {
         const fields = form({ bookingId: KEY, choose: "1" });
         for (const line of lines) fields.append("line", line);
         return parseQuotationLinesForm(fields);
       };
       expect(ticked(BRANCH, SEND)).toEqual({ ok: true, value: { bookingId: KEY, lines: [BRANCH, SEND] } });
       expect(ticked()).toEqual({ ok: false });
       expect(ticked(BRANCH, "not-an-id")).toEqual({ ok: false });
     });
   });

   describe("parseItemCostForm", () => {
     const cost = (over: Record<string, string> = {}) =>
       form({ bookingId: KEY, itemId: LEAD, costAmount: "250.50", costWas: "250.5", supplier: BRANCH, supplierWas: BRANCH, ...over });
     const change = (over: Record<string, string>) => {
       const read = parseItemCostForm(cost(over));
       return read.ok ? read.value.change : null;
     };
     it("sends only what the person changed", () => {
       expect(parseItemCostForm(cost())).toEqual({ ok: true, value: { bookingId: KEY, itemId: LEAD, change: {} } });
       expect(change({ costAmount: "300" })).toEqual({ cost_amount: 300 });
       expect(change({ costAmount: "0" })).toEqual({ cost_amount: 0 });
       expect(change({ supplierWas: "" })).toEqual({ supplier_id: BRANCH });
       expect(change({ costAmount: "300", supplierWas: KEY })).toEqual({ cost_amount: 300, supplier_id: BRANCH });
     });
     it("leaves out a field the person was not offered", () => {
       expect(change({ costAmount: "", costWas: "", supplierWas: "" })).toEqual({ supplier_id: BRANCH });
       expect(change({ supplier: "", supplierWas: "", costAmount: "300" })).toEqual({ cost_amount: 300 });
     });
     it("refuses an emptied cost, a cost that is no amount and a forged id", () => {
       for (const over of <Record<string, string>[]>[
         { costAmount: "" },
         { costAmount: "-1" },
         { costAmount: "abc" },
         { costAmount: "1.234" },
         { supplier: "not-an-id" },
         { itemId: "" },
         { bookingId: "not-an-id" },
       ]) {
         expect(parseItemCostForm(cost(over)), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   });

   ```

   k) immediately after the lines
   ```text
       expect(writeError({ code: "P0001", message: "booking item is archived" })).toBe("stale");
     });
   ```
   insert
   ```text
     it("asks for a fresh page when the booking and its quotation no longer fit", () => {
       for (const message of [
         "this booking has no quotation",
         "the quotation belongs to another customer",
         "only an accepted quotation can fill a booking (it is draft)",
         "the package was changed since you opened it",
         "the quotation was changed since you opened it",
         "the package is retired",
         "the booking already has services typed by hand: choose the lines to add",
       ]) {
         expect(writeError({ code: "P0001", message }), message).toBe("stale");
       }
     });
   ```

   l) immediately after the lines
   ```text
     ])("refuses a segment with %j %j", (over, lists) => expect(parseSegmentForm(many({ ...rules, ...(over as Record<string, string>) }, lists as Record<string, string[]>))).toEqual({ ok: false }));
   });
   ```
   insert
   ```text

   describe("parseTripPackageForm", () => {
     const SEEN = "2026-12-26T10:00:00.123456+00:00";
     const pack = (over: Record<string, string> = {}) =>
       parseTripPackageForm(
         form({ packageName: "Umrah 10 nights", nights: "10", active: "on", l0service: "umrah", l0category: "economy", l0description: "Four to a room", l0price: "45000", ...over }),
       );
     const LINE = { service_type_code: "umrah", program_category_code: "economy", description: "Four to a room", price_per_person: 45000 };
     const lines = (over: Record<string, string>) => {
       const read = pack(over);
       return read.ok ? read.value.lines : null;
     };

     it("reads a new package and an edited one", () => {
       const value = { packageId: null, seen: null, name: "Umrah 10 nights", nights: 10, active: true, lines: [LINE] };
       expect(pack()).toEqual({ ok: true, value });
       expect(pack({ packageId: KEY, seen: SEEN, active: "" })).toEqual({ ok: true, value: { ...value, packageId: KEY, seen: SEEN, active: false } });
     });
     it("skips untouched lines and keeps the order of the others", () => {
       expect(lines({ l1service: "", l1price: "", l3service: "visa", l3price: "0" })).toEqual([
         LINE,
         { service_type_code: "visa", program_category_code: null, description: null, price_per_person: 0 },
       ]);
     });
     it("drops a category from a service that has none", () => {
       expect(lines({ l0service: "hotel" })).toEqual([{ ...LINE, service_type_code: "hotel", program_category_code: null }]);
     });
     it("reads exactly the lines the form can show", () => {
       expect(lines({ [`l${PACKAGE_LINES_MAX - 1}service`]: "visa", [`l${PACKAGE_LINES_MAX - 1}price`]: "10" })).toHaveLength(2);
       expect(lines({ [`l${PACKAGE_LINES_MAX}service`]: "visa", [`l${PACKAGE_LINES_MAX}price`]: "10" })).toEqual([LINE]);
       expect(packageFields()).toHaveLength(5 + 4 * PACKAGE_LINES_MAX);
     });
     it("refuses a half-filled line, a bad amount, a missing name and an edit that does not say what it saw", () => {
       for (const over of <Record<string, string>[]>[
         { packageName: "" },
         { packageName: "x".repeat(121) },
         { nights: "" },
         { nights: "121" },
         { l0service: "" },
         { l0price: "" },
         { l0price: "-1" },
         { l0price: "1.234" },
         { l0service: "", l0category: "", l0description: "", l0price: "" },
         { l1description: "no service, no price" },
         { packageId: KEY },
         { packageId: KEY, seen: "yesterday" },
         { packageId: "not-an-id", seen: SEEN },
       ]) {
         expect(pack(over), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   });

   describe("parsePackageUseForm", () => {
     const PACKAGE_SEEN = "2026-12-30T08:15:02.123456+00:00";
     const use = (over: Record<string, string> = {}) => parsePackageUseForm(form({ quotationId: KEY, packageId: LEAD, travellers: "2", linesSeen: "0", [`seen-${LEAD}`]: PACKAGE_SEEN, ...over }));
     it("reads the package, the travellers and how many lines the person saw", () => {
       expect(use()).toEqual({ ok: true, value: { quotationId: KEY, packageId: LEAD, travellers: 2, linesSeen: 0, packageSeen: PACKAGE_SEEN } });
     });
     it("refuses anything the quotation could not take", () => {
       for (const over of <Record<string, string>[]>[
         { quotationId: "" },
         { packageId: "" },
         { travellers: "" },
         { travellers: "0" },
         { travellers: "1000" },
         { travellers: "1.5" },
         { linesSeen: "" },
         { linesSeen: "-1" },
         { [`seen-${LEAD}`]: "" },
         { [`seen-${LEAD}`]: "yesterday" },
       ]) {
         expect(use(over), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   });

   describe("parseTripLinkForm", () => {
     const link = (over: Record<string, string> = {}) => parseTripLinkForm(form({ bookingId: KEY, endsOn: "2025-02-03", ...over }));
     it("reads the booking and the last day the link works", () => {
       expect(link()).toEqual({ ok: true, value: { bookingId: KEY, endsOn: "2025-02-03" } });
     });
     it("leaves the last day to the database when none is chosen", () => {
       expect(link({ endsOn: "" })).toEqual({ ok: true, value: { bookingId: KEY, endsOn: null } });
     });
     it("refuses a missing booking and a day that does not exist", () => {
       for (const over of <Record<string, string>[]>[{ bookingId: "" }, { bookingId: "42" }, { endsOn: "2025-02-30" }, { endsOn: "tomorrow" }]) {
         expect(link(over), JSON.stringify(over)).toEqual({ ok: false });
       }
     });
   });
   ```

   The resulting file's Git blob is 4f9b026f96020cf2c5875585d32715f249aabc1d.

47. Check whether `apps/web/src/lib/whatsapp.ts` contains `* reads a number the same way (app.whatsapp_number): change both together.`; if so record Already Applied when its Git blob is 5285bc813d435d68a1938ee088fad19aa09c7165, and otherwise stop and report. Otherwise make exactly these 4 edits (the phone a WhatsApp text goes to), each matched once, and change nothing else:

   a) replace the line
   ```text
    * is not one. An Egyptian mobile without its country code (01x) gets 20; any other local number is not guessed.
   ```
   with
   ```text
    * is not one. An Egyptian mobile without its country code (01x) gets 20; any other local number is not guessed. The database
    * reads a number the same way (app.whatsapp_number): change both together.
   ```

   b) replace the line
   ```text
     const typed = (phone ?? "").trim();
   ```
   with
   ```text
     const typed = phone ?? "";
   ```

   c) replace the line
   ```text
     else if (!typed.startsWith("+") && /^01\d{9}$/.test(digits)) digits = `20${digits.slice(1)}`;
   ```
   with
   ```text
     else if (!/^\D*\+/.test(typed) && /^01\d{9}$/.test(digits)) digits = `20${digits.slice(1)}`;
   ```

   d) immediately after the lines
   ```text
     return INTERNATIONAL.test(digits) ? digits : null;
   }

   ```
   insert
   ```text
   type Reachable = {
     primary_phone: string | null;
     contacts: { contact_method_type_code: string; value: string; is_primary: boolean }[];
   };

   /**
    * The number staff call and the one a chat opens. A number saved as WhatsApp wins for the chat; a phone another customer
    * already holds stays on the contact list only, so the list answers when the customer's own field is empty. That number may
    * open another person's chat: a text about a booking takes its number from getBookingMessageNumber() instead.
    */
   export function customerPhones({ primary_phone, contacts }: Reachable) {
     const listed = (type: string) => {
       const ofType = contacts.filter((c) => c.contact_method_type_code === type);
       return (ofType.find((c) => c.is_primary) ?? ofType[0])?.value ?? null;
     };
     const phone = primary_phone ?? listed("primary_phone");
     return { phone, chat: listed("whatsapp") ?? phone };
   }

   ```

   The resulting file's Git blob is 5285bc813d435d68a1938ee088fad19aa09c7165.

48. Check whether `apps/web/src/lib/whatsapp.test.ts` contains `import { customerPhones, whatsappLink, whatsappNumber } from "./whatsapp";`; if so record Already Applied when its Git blob is 2abde7f03b8cfa9577f17f8a7d858eb38864b2d8, and otherwise stop and report. Otherwise make exactly these 4 edits (unit tests of the WhatsApp phone), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { whatsappLink, whatsappNumber } from "./whatsapp";
   ```
   with
   ```text
   import { customerPhones, whatsappLink, whatsappNumber } from "./whatsapp";
   ```

   b) immediately after the line
   ```text
       ["+44 7700 900123", "447700900123"],
   ```
   insert
   ```text
       ["(+20) 100 123 4567", "201001234567"],
   ```

   c) replace the line
   ```text
     it.each([[null], [undefined], [""], ["call the office"], ["0225551234"], ["12345"], ["+0100123456"], ["1234567890123456"]])("refuses %s", (typed) =>
   ```
   with
   ```text
     it.each([[null], [undefined], [""], ["call the office"], ["0225551234"], ["12345"], ["+0100123456"], ["\uFEFF+01001234567"], ["1234567890123456"]])("refuses %s", (typed) =>
   ```

   d) immediately after the lines
   ```text
     it("is null without a number", () => expect(whatsappLink("n/a", "hello")).toBeNull());
   });
   ```
   insert
   ```text

   describe("customerPhones", () => {
     const listed = (contact_method_type_code: string, value: string, is_primary = false) => ({ contact_method_type_code, value, is_primary });
     it.each([
       ["the customer's own phone", "+201", [], "+201", "+201"],
       ["a number saved as WhatsApp for the chat only", "+201", [listed("whatsapp", "+202")], "+201", "+202"],
       ["the listed phone when the own field is empty", null, [listed("email", "a@b.c"), listed("primary_phone", "+203")], "+203", "+203"],
       ["a listed WhatsApp number beside a listed phone", null, [listed("primary_phone", "+203"), listed("whatsapp", "+202")], "+203", "+202"],
       ["the listed phone marked primary", null, [listed("primary_phone", "+203"), listed("primary_phone", "+204", true)], "+204", "+204"],
       ["nothing when there is none", null, [listed("email", "a@b.c")], null, null],
     ])("answers %s", (_, primary_phone, contacts, phone, chat) => {
       expect(customerPhones({ primary_phone, contacts })).toEqual({ phone, chat });
     });
   });
   ```

   The resulting file's Git blob is 2abde7f03b8cfa9577f17f8a7d858eb38864b2d8.

49. Check whether `apps/web/src/app/actions/crm.ts` contains `parseQuotationLinesForm,`; if so record Already Applied when its Git blob is e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402, and otherwise stop and report. Otherwise make exactly these 13 edits (the record actions), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     parseConvertForm,
   ```
   insert
   ```text
     parseCopiedLines,
   ```

   b) immediately after the line
   ```text
     parseInternalLinkForm,
   ```
   insert
   ```text
     parseItemCostForm,
   ```

   c) immediately after the line
   ```text
     parseQuotationForm,
   ```
   insert
   ```text
     parsePackageUseForm,
   ```

   d) immediately after the line
   ```text
     parseQuotationItemForm,
   ```
   insert
   ```text
     parseQuotationLinesForm,
   ```

   e) immediately after the line
   ```text
     parseReassignForm,
   ```
   insert
   ```text
     parseTripLinkForm,
   ```

   f) immediately after the line
   ```text
   export type SavedState = { saved: true; error?: undefined; values?: undefined } | (NonNullable<WriteState> & { saved?: undefined }) | undefined;
   ```
   insert
   ```text
   /** A new trip link's secret, shown this once: only its hash is kept. */
   export type TripLinkState = { code: string; error?: undefined; values?: undefined } | (NonNullable<WriteState> & { code?: undefined }) | undefined;
   ```

   g) immediately after the lines
   ```text
   const ITEM_FIELDS = ["serviceType", "quantity", "unitPrice", "description", "category"] as const;

   ```
   insert
   ```text
   /** The copied lines' own fields, one set per line of the source quotation. */
   const COPIED_FIELD = /^(quantity|unitPrice|description)-/;

   ```

   h) immediately after the line
   ```text
    * repeat opens the first one, also after lines were added to it, and other details under the same key are refused.
   ```
   insert
   ```text
    *
    * With `from`, the ticked lines of that quotation come with it (copy_quotation): one write, all of them or no draft.
   ```

   i) replace the line
   ```text
     const values = echo(formData, QUOTATION_FIELDS);
   ```
   with
   ```text
     const values = echo(formData, [...QUOTATION_FIELDS, ...[...formData.keys()].filter((name) => COPIED_FIELD.test(name))]);
   ```

   j) immediately after the lines
   ```text
     const parsed = parseQuotationForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const input = parsed.value;
   ```
   insert
   ```text
     const lines = input.from ? parseCopiedLines(formData) : null;
     if (lines && !lines.ok) return { error: "invalid", values };
   ```

   k) replace the lines
   ```text
     const { data, error } = await supabase.rpc("create_quotation", {
       p_customer_id: input.customerId,
       p_lead_id: input.leadId ?? undefined,
       p_currency_code: currency,
       p_valid_until: input.validUntil ?? undefined,
       p_idempotency_key: input.key,
     });
   ```
   with
   ```text
     // The copied prices were typed in the currency the page showed; under another one the same digits are another price.
     if (input.from && input.currency !== currency) return { error: "stale", values };
     const { data, error } =
       input.from && lines
         ? await supabase.rpc("copy_quotation", {
             p_quotation_id: input.from,
             p_customer_id: input.customerId,
             p_currency_code: currency,
             p_lines: lines.value,
             p_valid_until: input.validUntil ?? undefined,
             p_idempotency_key: input.key,
           })
         : await supabase.rpc("create_quotation", {
             p_customer_id: input.customerId,
             p_lead_id: input.leadId ?? undefined,
             p_currency_code: currency,
             p_valid_until: input.validUntil ?? undefined,
             p_idempotency_key: input.key,
           });
   ```

   l) immediately after the lines
   ```text
     if (error) return { error: writeError(error), values };
     return quotationPage(input.quotationId, formData);
   }

   ```
   insert
   ```text
   /**
    * Add every line of a trip package to a draft quotation (add_package_to_quotation). linesSeen stops a second press, and
    * packageSeen a package whose lines or prices are no longer the ones the page showed.
    */
   export async function addPackageToQuotation(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ["packageId", "travellers"]);
     const parsed = parsePackageUseForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { quotationId, packageId, travellers, linesSeen, packageSeen } = parsed.value;
     const { error } = await supabase.rpc("add_package_to_quotation", {
       p_quotation_id: quotationId,
       p_package_id: packageId,
       p_travellers: travellers,
       p_lines_seen: linesSeen,
       p_package_seen: packageSeen,
     });
     if (error) return { error: writeError(error), values };
     return quotationPage(quotationId, formData);
   }

   /** Make a private link to a booking's trip for its customer (create_trip_link, SHARE_TRIP_LINK). A second press makes a second link; both work. */
   export async function createTripLink(_prev: TripLinkState, formData: FormData): Promise<TripLinkState> {
     const values = echo(formData, ["endsOn"]);
     const parsed = parseTripLinkForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { bookingId, endsOn } = parsed.value;
     const { data, error } = await supabase.rpc("create_trip_link", { p_booking_id: bookingId, p_ends_on: endsOn ?? undefined });
     if (error) return { error: writeError(error), values };
     refresh();
     return { code: data };
   }

   /** Stop every working link of a booking at once (stop_trip_links, SHARE_TRIP_LINK); none left to stop is not an error. */
   export async function stopTripLinks(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseTripLinkForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { error } = await supabase.rpc("stop_trip_links", { p_booking_id: parsed.value.bookingId });
     if (error) return { error: writeError(error), values: {} };
     refresh();
     return undefined;
   }

   ```

   m) immediately after the lines
   ```text
       p_finance_approval_required: input.financeApproval,
     });
     if (error) return { error: writeError(error), values };
     return bookingPage(input.bookingId, formData);
   }

   ```
   insert
   ```text
   /** Fill a booking with its accepted quotation's lines, all or the ticked ones; the database adds each line once, so a second press adds nothing. */
   export async function addQuotationLines(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const parsed = parseQuotationLinesForm(formData);
     if (!parsed.ok) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values: {} };
     const { error } = await supabase.rpc("add_quotation_lines_to_booking", { p_booking_id: parsed.value.bookingId, p_lines: parsed.value.lines ?? undefined });
     if (error) return { error: writeError(error), values: {} };
     return bookingPage(parsed.value.bookingId, formData);
   }

   const ITEM_COST_FIELDS = ["costAmount", "supplier"] as const;

   /** Save a booked service's cost and supplier; the database decides who may, and records who changed what. */
   export async function saveItemCost(_prev: WriteState, formData: FormData): Promise<WriteState> {
     const values = echo(formData, ITEM_COST_FIELDS);
     const parsed = parseItemCostForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { bookingId, itemId, change } = parsed.value;
     if (Object.keys(change).length) {
       const { data, error } = await supabase.from("booking_items").update(change).eq("id", itemId).eq("booking_id", bookingId).select("id");
       if (error) return { error: writeError(error), values };
       if (!data.length) return { error: "denied", values };
     }
     return bookingPage(bookingId, formData);
   }

   ```

   The resulting file's Git blob is e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402.

50. Check whether `apps/web/src/app/actions/settings.ts` contains `import { echo, packageFields, parseCompanyDetailsForm, parseCompanySettingsForm, parseMini`; if so record Already Applied when its Git blob is 38a0389d36af96db13fd4ca08ffad1642200db64, and otherwise stop and report. Otherwise make exactly these 3 edits (the settings actions), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { findLogoPath, getCompanySettings, getReminderChoices, getSegment, getTenantCurrency, listPriceCaps } from "@/lib/crm";
   import { echo, parseCompanyDetailsForm, parseCompanySettingsForm, parseMinimumMarkup, parseOwnPhone, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { findLogoPath, getCompanySettings, getReminderChoices, getSegment, getTenantCurrency, listPriceCaps, listTripPackages } from "@/lib/crm";
   import { echo, packageFields, parseCompanyDetailsForm, parseCompanySettingsForm, parseMinimumMarkup, parseOwnPhone, parsePriceCapForm, parsePriceCapId, parseSeasonPlacesForm, parseSeasonPlacesId, parseReminderChoices, parseSegmentForm, parseSegmentId, parseTripPackageForm, writeError } from "@/lib/crm-forms";
   ```

   b) immediately after the lines
   ```text
     if ((await listPriceCaps()).some((cap) => cap.id === capId)) return { error: "denied", values: {} };
     refresh();
     return { saved: true };
   }

   ```
   insert
   ```text
   /**
    * The places of a Hajj or Umrah season (RLS and its guard: MANAGE_TENANT_SETTINGS). The same number sent twice is a
    * replay; a number is never edited: the wrong one is switched off and the right one added.
    */
   export async function addSeasonPlaces(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, ["service", "category", "season", "places", "from", "to", "source"]);
     const parsed = parseSeasonPlacesForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     const staff = supabase ? await getStaff() : null;
     if (!supabase || !staff) return { error: "denied", values };
     const { service, category, season, places, from, to, source } = parsed.value;
     const row = {
       tenant_id: staff.tenant_id,
       service_type_code: service,
       program_category_code: category,
       season_label: season,
       places,
       departs_from: from,
       departs_to: to,
       source_reference: source,
     };
     const { error } = await supabase.from("pilgrimage_season_places").insert(row);
     if (error) {
       const refused = writeError(error);
       if (refused !== "seasonTaken") return { error: refused, values };
       const same = supabase
         .from("pilgrimage_season_places")
         .select("id", { count: "exact", head: true })
         .match({ service_type_code: service, season_label: season, places, departs_from: from, departs_to: to, source_reference: source, is_active: true });
       const { count } = await (category ? same.eq("program_category_code", category) : same.is("program_category_code", null));
       if (!count) return { error: refused, values };
     }
     refresh();
     return { saved: true };
   }

   /** Switch a season's number off: it leaves the board and stays on record. One already off is a replay. */
   export async function endSeasonPlaces(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const placesId = parseSeasonPlacesId(formData);
     if (!placesId) return { error: "invalid", values: {} };
     const supabase = await writer();
     if (!supabase || !(await getPermissionKeys()).has("MANAGE_TENANT_SETTINGS")) return { error: "denied", values: {} };
     const { data, error } = await supabase.from("pilgrimage_season_places").update({ is_active: false }).eq("id", placesId).select("id");
     if (error || !data.length) return { error: error ? writeError(error) : "denied", values: {} };
     refresh();
     return { saved: true };
   }

   ```

   c) immediately after the lines
   ```text
     return page(`/app/segments/${data}`, formData);
   }

   ```
   insert
   ```text
   /**
    * Add, change or retire a trip package (save_trip_package). A new one is priced in the company's currency and a stored
    * one keeps its own; the browser never names it. `seen` stops one person's save from undoing another's.
    */
   export async function saveTripPackage(_prev: SavedState, formData: FormData): Promise<SavedState> {
     const values = echo(formData, packageFields());
     const parsed = parseTripPackageForm(formData);
     if (!parsed.ok) return { error: "invalid", values };
     const supabase = await writer();
     if (!supabase) return { error: "denied", values };
     const { packageId, seen, name, nights, active, lines } = parsed.value;
     const currency = packageId ? (await listTripPackages()).find((pack) => pack.id === packageId)?.currency_code : await getTenantCurrency();
     if (!currency) return { error: packageId ? "denied" : "noCurrency", values };
     const { error } = await supabase.rpc("save_trip_package", {
       p_package_id: packageId as string,
       p_name: name,
       p_nights: nights,
       p_currency_code: currency,
       p_is_active: active,
       p_lines: lines,
       p_seen_updated_at: seen ?? undefined,
     });
     if (error) return { error: writeError(error), values };
     refresh();
     return { saved: true };
   }

   ```

   The resulting file's Git blob is 38a0389d36af96db13fd4ca08ffad1642200db64.

51. Check whether `apps/web/src/components/crm/agenda-list.tsx` contains `import { customerPhones } from "@/lib/whatsapp";`; if so record Already Applied when its Git blob is b3070f320b631a0888fd60abaca6fbf4bb94b2df, and otherwise stop and report. Otherwise make exactly these 3 edits (the agenda list), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { zonedDay } from "@/lib/crm-params";
   ```
   insert
   ```text
   import { customerPhones } from "@/lib/whatsapp";
   ```

   b) replace the line
   ```text
     customer: { id: string; full_name: string; primary_phone: string | null } | undefined;
   ```
   with
   ```text
     customer: ({ id: string; full_name: string } & Parameters<typeof customerPhones>[0]) | undefined;
   ```

   c) replace the line
   ```text
         {e.kind === "birthday" && customer ? <WhatsApp locale={locale} phone={customer.primary_phone} messages={[["birthday", { name: e.title }]]} /> : null}
   ```
   with
   ```text
         {e.kind === "birthday" && customer ? <WhatsApp locale={locale} phone={customerPhones(customer).chat} messages={[["birthday", { name: e.title }]]} /> : null}
   ```

   The resulting file's Git blob is b3070f320b631a0888fd60abaca6fbf4bb94b2df.

52. Check whether `apps/web/src/components/crm/letterhead.tsx` contains `* The head of a printed quotation, invoice, receipt, statement or itinerary (feature 22):`; if so record Already Applied when its Git blob is 738a75595f5179f3ae15e78779f1389639071d82, and otherwise stop and report. Otherwise make exactly these 2 edits (the letterhead), each matched once, and change nothing else:

   a) replace the line
   ```text
    * The head of a printed quotation, invoice, receipt or statement (feature 22): the company's logo and name, its licence
   ```
   with
   ```text
    * The head of a printed quotation, invoice, receipt, statement or itinerary (feature 22): the company's logo and name, its licence
   ```

   b) replace the line
   ```text
   export async function Letterhead({ kind, branchId }: { kind: "quotation" | "invoice" | "receipt" | "statement"; branchId?: string | null }) {
   ```
   with
   ```text
   export async function Letterhead({ kind, branchId }: { kind: "quotation" | "invoice" | "receipt" | "statement" | "itinerary"; branchId?: string | null }) {
   ```

   The resulting file's Git blob is 738a75595f5179f3ae15e78779f1389639071d82.

53. Check whether `apps/web/src/components/crm/settings-forms.tsx` contains `import { type ReactNode, useState } from "react";`; if so record Already Applied when its Git blob is 66c78bae904d6acecb7eb013429b3a7e7e7ecc47, and otherwise stop and report. Otherwise make exactly these 10 edits (the settings forms), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import { type ReactNode } from "react";
   import { addPriceCap, endPriceCap, saveCompanyDetails, saveCompanySettings, saveMinimumMarkup, saveOwnPhone, saveReminders } from "@/app/actions/settings";
   ```
   with
   ```text
   import { type ReactNode, useState } from "react";
   import { addPriceCap, addSeasonPlaces, endPriceCap, endSeasonPlaces, saveCompanyDetails, saveCompanySettings, saveMinimumMarkup, saveOwnPhone, saveReminders, saveTripPackage } from "@/app/actions/settings";
   ```

   b) replace the line
   ```text
   import { PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";
   ```
   with
   ```text
   import { isPilgrimage, PACKAGE_LINES_MAX, PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";
   ```

   c) immediately after the lines
   ```text
               {pending ? c("pending") : t("capAdd")}
             </Button>
             <Saved shown={Boolean(state?.saved) && !pending} />
           </div>
         </FieldGroup>
       </form>
     );
   }

   ```
   insert
   ```text
   /** The Hajj or Umrah places the company has for the trips of a season, and where the number comes from. */
   export function SeasonPlacesForm({ categories }: { categories: string[] }) {
     const s = useTranslations("Settings");
     const t = useTranslations("Seasons");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addSeasonPlaces, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     return (
       <form action={action} aria-label={t("add")}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <CodeSelect id="places-service" name="service" label={s("capService")} group="serviceType" codes={[...PILGRIMAGE_SERVICES]} required value={v?.service} />
             <CodeSelect id="places-category" name="category" label={s("capCategory")} group="pilgrimageCategory" codes={categories} empty={t("allCategories")} value={v?.category} />
             <Field>
               <FieldLabel htmlFor="places-season">{s("capSeason")}</FieldLabel>
               <Input id="places-season" name="season" maxLength={60} required autoComplete="off" defaultValue={v?.season} />
             </Field>
             <Field>
               <FieldLabel htmlFor="places-count">{t("howMany")}</FieldLabel>
               <Input id="places-count" name="places" type="number" dir="ltr" min={1} max={99999} step={1} required defaultValue={v?.places} />
             </Field>
             <Field>
               <FieldLabel htmlFor="places-from">{t("from")}</FieldLabel>
               <Input id="places-from" name="from" type="date" dir="ltr" required defaultValue={v?.from} />
             </Field>
             <Field>
               <FieldLabel htmlFor="places-to">{t("to")}</FieldLabel>
               <Input id="places-to" name="to" type="date" dir="ltr" required defaultValue={v?.to} />
             </Field>
           </div>
           <Field>
             <FieldLabel htmlFor="places-source">{t("source")}</FieldLabel>
             <Input id="places-source" name="source" maxLength={300} required autoComplete="off" defaultValue={v?.source} aria-describedby="places-source-hint" />
             <FieldDescription id="places-source-hint">{t("sourceHint")}</FieldDescription>
           </Field>
           <div className="flex flex-wrap items-center gap-3">
             <Button type="submit" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("add")}
             </Button>
             <Saved shown={Boolean(state?.saved) && !pending} />
           </div>
         </FieldGroup>
       </form>
     );
   }

   const SWITCH_OFF = {
     cap: { end: endPriceCap, field: "capId", testId: "price-caps", list: "capsList", none: "capsNone" },
     places: { end: endSeasonPlaces, field: "placesId", testId: "season-list", list: "placesList", none: "placesNone" },
   } as const;

   ```

   d) replace the lines
   ```text
    * The price caps in use, each with its switch. One form state for the whole list: the row that is switched off goes, and
    * the word that it worked stays.
   ```
   with
   ```text
    * The price caps or season places in use, each with its switch. One form state for the whole list: the row that is
    * switched off goes, and the word that it worked stays.
   ```

   e) replace the line
   ```text
   export function PriceCapList({ caps }: { caps: { id: string; label: string; content: ReactNode }[] }) {
   ```
   with
   ```text
   export function SwitchOffList({ kind, rows, mayEnd = true }: { kind: keyof typeof SWITCH_OFF; rows: { id: string; label: string; content: ReactNode }[]; mayEnd?: boolean }) {
     const { end, field, testId, list, none } = SWITCH_OFF[kind];
   ```

   f) replace the line
   ```text
     const [state, action, pending] = useActionState(endPriceCap, undefined);
   ```
   with
   ```text
     const [state, action, pending] = useActionState(end, undefined);
   ```

   g) replace the lines
   ```text
         {caps.length ? (
           <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
             {caps.map(({ id, label, content }) => (
   ```
   with
   ```text
         {rows.length ? (
           <ul aria-label={t(list)} className="divide-y" data-testid={testId}>
             {rows.map(({ id, label, content }) => (
   ```

   h) replace the lines
   ```text
                 <form action={action}>
                   <input type="hidden" name="locale" value={locale} />
                   <input type="hidden" name="capId" value={id} />
                   <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
                     {pending ? c("pending") : t("capEnd")}
                   </Button>
                 </form>
   ```
   with
   ```text
                 {mayEnd ? (
                   <form action={action}>
                     <input type="hidden" name="locale" value={locale} />
                     <input type="hidden" name={field} value={id} />
                     <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
                       {pending ? c("pending") : t("capEnd")}
                     </Button>
                   </form>
                 ) : null}
   ```

   i) replace the line
   ```text
           <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
   ```
   with
   ```text
           <p className="text-sm text-muted-foreground">{t(none)}</p>
   ```

   j) immediately after the lines
   ```text
       </div>
     );
   }
   ```
   insert
   ```text

   type PackageLine = { service: string; category: string; description: string; price: string };
   type StoredPackage = { id: string; name: string; nights: number; active: boolean; seen: string; lines: PackageLine[] };
   const EMPTY_LINE: PackageLine = { service: "", category: "", description: "", price: "" };

   /** The lines a package form opens with: those just refused, else the stored ones, else one empty line. */
   function firstLines(values: Record<string, string> | undefined, stored: PackageLine[] | undefined) {
     const lines = values
       ? Array.from({ length: PACKAGE_LINES_MAX }, (_, row) => ({
           service: values[`l${row}service`] ?? "",
           category: values[`l${row}category`] ?? "",
           description: values[`l${row}description`] ?? "",
           price: values[`l${row}price`] ?? "",
         })).filter((entry) => Object.values(entry).some(Boolean))
       : (stored ?? []);
     return lines.length > 0 ? lines : [EMPTY_LINE];
   }

   type PackageLists = { services: string[]; categories: string[]; currency: string };

   function PackageRow({ id, row, line, services, categories, currency, onRemove }: PackageLists & { id: string; row: number; line: PackageLine; onRemove?: () => void }) {
     const t = useTranslations("Settings");
     const [service, setService] = useState(line.service);
     return (
       <fieldset
         className="flex flex-col gap-3 rounded-lg border p-3"
         onChange={(event) => {
           const field = event.target;
           if (field instanceof HTMLSelectElement && field.name.endsWith("service")) setService(field.value);
         }}
       >
         <legend className="px-1 text-sm font-medium">{t("packageLine", { number: row + 1 })}</legend>
         <div className="grid gap-4 sm:grid-cols-2">
           <CodeSelect id={`${id}-service`} name={`l${row}service`} label={t("packageService")} group="serviceType" codes={services} required value={line.service} />
           {isPilgrimage(service) ? (
             <CodeSelect id={`${id}-category`} name={`l${row}category`} label={t("packageCategory")} group="pilgrimageCategory" codes={categories} empty={t("packageNoCategory")} value={line.category} />
           ) : null}
           <Field>
             <FieldLabel htmlFor={`${id}-price`}>{t("packagePrice", { currency })}</FieldLabel>
             <Input id={`${id}-price`} name={`l${row}price`} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={line.price} aria-describedby={`${id}-price-hint`} />
             <FieldDescription id={`${id}-price-hint`}>{t("packagePriceHint")}</FieldDescription>
           </Field>
           <Field>
             <FieldLabel htmlFor={`${id}-text`}>{t("packageText")}</FieldLabel>
             <Input id={`${id}-text`} name={`l${row}description`} maxLength={500} autoComplete="off" defaultValue={line.description} />
           </Field>
         </div>
         {onRemove ? <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onRemove}>{t("packageRemoveLine", { number: row + 1 })}</Button> : null}
       </fieldset>
     );
   }

   /** A package's lines. A line's place gives its field names, so a removed line leaves no gap. */
   function PackageRows({ id, first, ...lists }: PackageLists & { id: string; first: PackageLine[] }) {
     const t = useTranslations("Settings");
     const [rows, setRows] = useState(() => first.map((line, key) => ({ key, line })));
     return (
       <>
         {rows.map(({ key, line }, row) => (
           <PackageRow key={key} id={`${id}-l${key}`} row={row} line={line} onRemove={rows.length > 1 ? () => setRows(rows.filter((other) => other.key !== key)) : undefined} {...lists} />
         ))}
         <Button type="button" variant="outline" className="w-fit" disabled={rows.length >= PACKAGE_LINES_MAX} onClick={() => setRows([...rows, { key: Math.max(...rows.map((other) => other.key)) + 1, line: EMPTY_LINE }])}>
           {t("packageAddLine")}
         </Button>
       </>
     );
   }

   /** One trip package: a new one, or a stored one to change or retire. resetKey starts the fields again after a save. */
   export function TripPackageForm({ pack, resetKey, ...lists }: PackageLists & { pack?: StoredPackage; resetKey: string }) {
     const t = useTranslations("Settings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveTripPackage, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const id = `package-${pack?.id ?? "new"}`;
     return (
       <form action={action} aria-label={pack?.name ?? t("packageAdd")} className="flex flex-col gap-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="packageId" value={pack?.id ?? ""} />
         <input type="hidden" name="seen" value={pack?.seen ?? ""} />
         <WriteAlert error={state?.error} />
         <FieldGroup key={`${resetKey}:${JSON.stringify(v ?? null)}`}>
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor={`${id}-name`}>{t("packageName")}</FieldLabel>
               <Input id={`${id}-name`} name="packageName" maxLength={120} required autoComplete="off" defaultValue={v?.packageName ?? pack?.name} />
             </Field>
             <Field>
               <FieldLabel htmlFor={`${id}-nights`}>{t("packageNights")}</FieldLabel>
               <Input id={`${id}-nights`} name="nights" type="number" inputMode="numeric" min={0} max={120} step={1} dir="ltr" required defaultValue={v?.nights ?? pack?.nights} />
             </Field>
           </div>
           <PackageRows id={id} first={firstLines(v, pack?.lines)} {...lists} />
           <Field>
             <label className={TICK_ROW}>
               <input type="checkbox" name="active" className={TICK} defaultChecked={v ? v.active === "on" : (pack?.active ?? true)} aria-describedby={`${id}-active-hint`} />
               {t("packageActive")}
             </label>
             <FieldDescription id={`${id}-active-hint`}>{t("packageActiveHint")}</FieldDescription>
           </Field>
         </FieldGroup>
         <div className="flex flex-wrap items-center gap-3">
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">{pending ? c("pending") : t("packageSave")}</Button>
           <Saved shown={Boolean(state?.saved) && !pending} />
         </div>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 66c78bae904d6acecb7eb013429b3a7e7e7ecc47.

54. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `* each to keep, change or leave out before the draft is made.`; if so record Already Applied when its Git blob is 5ab45623c7debb5733b4e133a3692e01f33821fa, and otherwise stop and report. Otherwise make exactly these 10 edits (the record forms), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     addPassenger,
   ```
   insert
   ```text
     addPackageToQuotation,
   ```

   b) immediately after the line
   ```text
     addQuotationItem,
   ```
   insert
   ```text
     addQuotationLines,
   ```

   c) immediately after the line
   ```text
     recordInteraction,
   ```
   insert
   ```text
     saveItemCost,
   ```

   d) replace the line
   ```text
    * form's key, under which the database makes one quotation.
   ```
   with
   ```text
    * form's key, under which the database makes one quotation. With `copy` it also offers the lines of another quotation,
    * each to keep, change or leave out before the draft is made.
   ```

   e) replace the line
   ```text
   export function QuotationForm({ idempotencyKey, customer, lead, currency }: { idempotencyKey: string; customer: { id: string; full_name: string }; lead: { id: string; title: string } | null; currency: string | null }) {
   ```
   with
   ```text
   export function QuotationForm({
     idempotencyKey,
     customer,
     lead,
     currency,
     copy,
   }: {
     idempotencyKey: string;
     customer: { id: string; full_name: string };
     lead: { id: string; title: string } | null;
     currency: string | null;
     copy?: { id: string; number: string; currency: string | null; items: CopiedItem[] };
   }) {
   ```

   f) immediately after the lines
   ```text
         <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
         <input type="hidden" name="customerId" value={customer.id} />
   ```
   insert
   ```text
         <input type="hidden" name="currency" value={currency ?? ""} />
   ```

   g) immediately after the lines
   ```text
             <FieldDescription id="validUntil-hint">{currency ? t("validHint", { currency }) : t("validHintNoCurrency")}</FieldDescription>
           </Field>
   ```
   insert
   ```text
           {copy ? (
             <>
               <input type="hidden" name="from" value={copy.id} />
               {copy.currency !== currency ? <p className="text-sm font-medium">{t("copyCurrency", { number: copy.number, currency: copy.currency ?? "—" })}</p> : null}
               {copy.items.map((item) => (
                 <CopiedLine key={item.id} item={item} currency={currency} priced={copy.currency === currency} values={v} hydrated={hydrated} />
               ))}
             </>
           ) : null}
   ```

   h) immediately after the lines
   ```text
           ) : null}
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
   type CopiedItem = { id: string; service_type_code: string; program_category_code: string | null; description: string | null; quantity: number; unit_price: number };

   /**
    * One line of the quotation being copied. The tick is uncontrolled with its default kept in step, so React's form reset
    * after a refusal keeps a line that was left out; a line left out sends nothing and its empty price blocks nothing.
    */
   function CopiedLine({ item, currency, priced, values, hydrated }: { item: CopiedItem; currency: string | null; priced: boolean; values: Record<string, string> | undefined; hydrated: boolean }) {
     const t = useTranslations("Quotations");
     const crm = useLabels();
     const [use, setUse] = useState(true);
     const id = (name: string) => `${name}-${item.id}`;
     const first = (name: string, own: string) => values?.[id(name)] ?? own;
     return (
       <fieldset data-testid="copied-line" className="flex flex-col gap-3 rounded-lg border p-3 sm:p-4">
         <legend className="px-1 text-sm font-medium">
           {codeLabel(crm, "serviceType", item.service_type_code)}
           {item.program_category_code ? ` · ${codeLabel(crm, "pilgrimageCategory", item.program_category_code)}` : null}
         </legend>
         <label className={TICK_ROW}>
           <input type="checkbox" name="use" value={item.id} defaultChecked={use} disabled={!hydrated} onChange={(event) => setUse(event.target.checked)} className={TICK} />
           {t("copyUse")}
         </label>
         <div className="grid gap-4 sm:grid-cols-4">
           <Field className="sm:col-span-2">
             <FieldLabel htmlFor={id("description")}>{t("description")}</FieldLabel>
             <Input id={id("description")} name={id("description")} maxLength={500} dir="auto" disabled={!use} defaultValue={first("description", item.description ?? "")} />
           </Field>
           <Field>
             <FieldLabel htmlFor={id("quantity")}>{t("quantity")}</FieldLabel>
             <Input id={id("quantity")} name={id("quantity")} type="number" inputMode="decimal" min="0.01" max={10000} step="0.01" dir="ltr" required disabled={!use} defaultValue={first("quantity", String(item.quantity))} />
           </Field>
           <Field>
             <FieldLabel htmlFor={id("unitPrice")}>{currency ? t("unitPrice", { currency }) : t("unitPriceLabel")}</FieldLabel>
             <Input id={id("unitPrice")} name={id("unitPrice")} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required disabled={!use} defaultValue={first("unitPrice", priced ? String(item.unit_price) : "")} />
           </Field>
         </div>
       </fieldset>
     );
   }

   ```

   i) immediately after the lines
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
   /** Fill a draft quotation from a trip package: every line at its price per person, for the travellers named. */
   export function UsePackageForm({ quotationId, linesSeen, packages }: { quotationId: string; linesSeen: number; packages: { id: string; name: string; price: string; seen: string }[] }) {
     const t = useTranslations("Quotations");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const hydrated = useHydrated();
     const [state, action, pending] = useActionState(addPackageToQuotation, undefined);
     const v = state?.values;
     return (
       <form action={action} aria-label={t("usePackage")} className="surface p-4" data-print="hide">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="quotationId" value={quotationId} />
         <input type="hidden" name="linesSeen" value={linesSeen} />
         {/* The version of each package this page shows: the one picked is refused when it has changed since. */}
         {packages.map((pack) => <input key={pack.id} type="hidden" name={`seen-${pack.id}`} value={pack.seen} />)}
         <FieldGroup>
           <WriteAlert error={state?.error} />
           <div className="grid gap-4 sm:grid-cols-2">
             <Field>
               <FieldLabel htmlFor="use-package">{t("packagePick")}</FieldLabel>
               <NativeSelect id="use-package" name="packageId" required defaultValue={v?.packageId ?? ""} aria-describedby="use-package-hint">
                 <NativeSelectOption value="" disabled>{c("choose")}</NativeSelectOption>
                 {packages.map((pack) => <NativeSelectOption key={pack.id} value={pack.id}>{t("packageOption", { name: pack.name, price: pack.price })}</NativeSelectOption>)}
               </NativeSelect>
               <FieldDescription id="use-package-hint">{t("usePackageHint")}</FieldDescription>
             </Field>
             <Field>
               <FieldLabel htmlFor="use-travellers">{t("packageTravellers")}</FieldLabel>
               <Input id="use-travellers" name="travellers" type="number" inputMode="numeric" min={1} max={999} step={1} dir="ltr" required defaultValue={v?.travellers ?? 1} />
             </Field>
           </div>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">{pending ? c("pending") : t("usePackageAdd")}</Button>
         </FieldGroup>
       </form>
     );
   }

   ```

   j) immediately after the lines
   ```text
               {pending ? c("pending") : t("internalLink")}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }

   ```
   insert
   ```text
   /**
    * One press that turns the accepted quotation's remaining lines into services of the booking. When services were already
    * typed by hand (`choose`) no line is ticked until the person ticks it, so nothing already on the booking is booked a second time.
    */
   export function QuotationLinesForm({
     bookingId,
     title,
     choose,
     lines,
   }: {
     bookingId: string;
     title: string;
     choose: boolean;
     lines: { id: string; text: string; amount: React.ReactNode }[];
   }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addQuotationLines, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("addQuotationLines")} className="surface flex flex-col gap-3 p-4">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="bookingId" value={bookingId} />
         {choose ? <input type="hidden" name="choose" value="1" /> : null}
         <WriteAlert error={state?.error} />
         <h3 className="font-medium">{title}</h3>
         {choose ? <p className="text-sm font-medium">{t("quotationLinesChoose")}</p> : null}
         <ul className="flex flex-col gap-1 text-sm">
           {lines.map((line) => (
             <li key={line.id} className="flex flex-wrap items-center justify-between gap-x-4">
               {choose ? (
                 <label className={TICK_ROW}>
                   <input type="checkbox" name="line" value={line.id} disabled={!hydrated} className={TICK} />
                   {line.text}
                 </label>
               ) : (
                 <span>{line.text}</span>
               )}
               <span>{line.amount}</span>
             </li>
           ))}
         </ul>
         <p className="text-sm text-muted-foreground">{t("quotationLinesHint")}</p>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? c("pending") : choose ? t("addChosenLines") : t("addQuotationLines")}
         </Button>
       </form>
     );
   }

   type Named = { id: string; name: string };

   /** A booked service's cost and supplier: the cost only for who may enter it, and a supplier is replaced, never emptied. */
   export function ItemCostForm({
     bookingId,
     itemId,
     currency,
     cost,
     supplier,
     suppliers,
   }: {
     bookingId: string;
     itemId: string;
     currency: string;
     cost: number | null;
     supplier: Named | null;
     suppliers: Named[] | null;
   }) {
     const t = useTranslations("Bookings");
     const c = useTranslations("Crm.write");
     const locale = useLocale();
     const [state, action, pending] = useActionState(saveItemCost, undefined);
     const hydrated = useHydrated();
     const v = state?.values;
     const id = (name: string) => `${itemId}-cost-${name}`;
     const known = supplier && suppliers && !suppliers.some((s) => s.id === supplier.id) ? [supplier, ...suppliers] : suppliers;
     return (
       <Disclosure title={t("costAndSupplier")} open={!!state?.error} className="shadow-none">
         <form action={action} aria-label={t("costAndSupplier")}>
           <input type="hidden" name="locale" value={locale} />
           <input type="hidden" name="bookingId" value={bookingId} />
           <input type="hidden" name="itemId" value={itemId} />
           <input type="hidden" name="supplierWas" value={supplier?.id ?? ""} />
           <FieldGroup>
             <WriteAlert error={state?.error} />
             {cost === null ? null : (
               <Field>
                 <input type="hidden" name="costWas" value={cost} />
                 <FieldLabel htmlFor={id("amount")}>{t("cost", { currency })}</FieldLabel>
                 <Input
                   id={id("amount")}
                   name="costAmount"
                   type="number"
                   inputMode="decimal"
                   min={0}
                   step="0.01"
                   dir="ltr"
                   required
                   defaultValue={v?.costAmount ?? cost}
                 />
               </Field>
             )}
             {known ? (
               <Field>
                 <FieldLabel htmlFor={id("supplier")}>{t("supplier")}</FieldLabel>
                 <NativeSelect id={id("supplier")} name="supplier" defaultValue={v?.supplier ?? supplier?.id ?? ""} className="w-full">
                   {supplier ? null : <NativeSelectOption value="">{t("noSupplier")}</NativeSelectOption>}
                   {known.map((s) => (
                     <NativeSelectOption key={s.id} value={s.id}>
                       {s.name}
                     </NativeSelectOption>
                   ))}
                 </NativeSelect>
               </Field>
             ) : null}
             <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
               {pending ? c("pending") : t("saveCost")}
             </Button>
           </FieldGroup>
         </form>
       </Disclosure>
     );
   }

   ```

   The resulting file's Git blob is 5ab45623c7debb5733b4e133a3692e01f33821fa.

55. Check whether `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` contains `import { ChevronDown, Map as MapIcon, Package, Plane, UserRound } from "lucide-react";`; if so record Already Applied when its Git blob is 54f3cab0182c811e08315a363e1ba27d153d61c3, and otherwise stop and report. Otherwise make exactly these 20 edits (the booking page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { BedDouble, Bus, ChevronDown, Landmark, type LucideIcon, Map as MapIcon, Package, Plane, ShieldCheck, Stamp, UserRound } from "lucide-react";
   ```
   with
   ```text
   import { ChevronDown, Map as MapIcon, Package, Plane, UserRound } from "lucide-react";
   ```

   b) immediately after the line
   ```text
   import { InstalmentPlanForm, SettlementForm } from "@/components/crm/booking-money-forms";
   ```
   insert
   ```text
   import { byService, CLOSED_ITEM, SERVICE_ICON } from "@/components/crm/booking-services";
   ```

   c) immediately after the line
   ```text
   import { Badge } from "@/components/ui/badge";
   ```
   insert
   ```text
   import { Button } from "@/components/ui/button";
   ```

   d) immediately after the line
   ```text
     InternalLinkForm,
   ```
   insert
   ```text
     ItemCostForm,
   ```

   e) immediately after the line
   ```text
     PassengerForm,
   ```
   insert
   ```text
     QuotationLinesForm,
   ```

   f) immediately after the line
   ```text
   import { ReadinessBadge } from "@/components/crm/readiness";
   ```
   insert
   ```text
   import { TripLinkSection } from "@/components/crm/trip-link-section";
   ```

   g) immediately after the line
   ```text
     getBooking,
   ```
   insert
   ```text
     getBookingMessageNumber,
   ```

   h) immediately after the line
   ```text
     getCustomerPassengers,
   ```
   insert
   ```text
     getMissingQuotationLines,
   ```

   i) immediately after the line
   ```text
     getServiceDetails,
   ```
   insert
   ```text
     getWorkingTripLinks,
   ```

   j) replace the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   with
   ```text
   import { getStaff, requireStaff } from "@/lib/dal";
   ```

   k) replace the lines
   ```text
   const SOLD = new Set(["confirmed", "in_progress", "issued"]);
   const CLOSED_ITEM = new Set(["cancelled", "no_show"]);

   /** The booking's services, grouped by type in the order a travel desk works them: flights, hotels, visas, transport, then the rest. */
   const SERVICE_ORDER = ["flight_ticket", "hotel", "visa", "transport", "umrah", "hajj", "tour_package", "insurance", "custom_service"];
   const SERVICE_ICON: Record<string, LucideIcon> = {
     flight_ticket: Plane,
     hotel: BedDouble,
     visa: Stamp,
     transport: Bus,
     umrah: Landmark,
     hajj: Landmark,
     tour_package: MapIcon,
     insurance: ShieldCheck,
   };
   function byService<T extends { service_type_code: string }>(items: readonly T[]) {
     const groups = new Map<string, T[]>();
     for (const item of items) groups.set(item.service_type_code, [...(groups.get(item.service_type_code) ?? []), item]);
     const rank = (code: string) => (SERVICE_ORDER.includes(code) ? SERVICE_ORDER.indexOf(code) : SERVICE_ORDER.length);
     return [...groups].sort(([x], [y]) => rank(x) - rank(y) || x.localeCompare(y));
   }
   ```
   with
   ```text
   const SOLD = new Set(["confirmed", "in_progress", "issued"]);
   ```

   l) replace the line
   ```text
     const [passengers, { timeline, actors }, serviceDetails, schedule, settled, { light, checks }] = await Promise.all([
   ```
   with
   ```text
     const mayShare = options.keys.has("SHARE_TRIP_LINK");
     const [passengers, { timeline, actors }, serviceDetails, schedule, settled, { light, checks }, missing, me, links, chat] = await Promise.all([
   ```

   m) immediately after the line
   ```text
       departs ? getBookingReadiness(booking.id) : { light: undefined, checks: [] },
   ```
   insert
   ```text
       open && options.mayAddItem && booking.quotation ? getMissingQuotationLines(booking.id, booking.quotation.id) : Promise.resolve([]),
       getStaff(),
       mayShare ? getWorkingTripLinks(booking.id) : Promise.resolve([]),
       // The texts speak of this customer's trip: the database gives no number that is another customer's too.
       booking.customer ? getBookingMessageNumber(booking.id, booking.customer.id) : Promise.resolve(null),
   ```

   n) immediately after the line
   ```text
     });
   ```
   insert
   ```text
     // Services typed by hand may be the quotation's own, booked before their lines: the database then asks which lines to add.
     const typed = items.some((i) => !i.quotation_item && i.base_status_code !== "cancelled");
   ```

   o) replace the line
   ```text
               <WhatsApp locale={locale} phone={booking.contact?.primary_phone} messages={messages} />
   ```
   with
   ```text
               <WhatsApp locale={locale} phone={chat} messages={messages} />
               {status !== "cancelled" && items.some((i) => !CLOSED_ITEM.has(i.base_status_code)) ? (
                 <Button asChild variant="outline" data-print="hide">
                   <Link href={`/app/bookings/${booking.id}/itinerary`}>
                     <MapIcon aria-hidden />
                     {b("itinerary.title")}
                   </Link>
                 </Button>
               ) : null}
   ```

   p) immediately after the lines
   ```text
         {departs ? <DepartureChecklist locale={locale} checks={checks} /> : null}

   ```
   insert
   ```text
         {mayShare && (departs || links.length) ? (
           <TripLinkSection locale={locale} bookingId={booking.id} links={links} mayMake={departs} customer={about.name} phone={chat} now={since} />
         ) : null}

   ```

   q) immediately after the line
   ```text
                         const itemOpen = open && !CLOSED_ITEM.has(item.base_status_code);
   ```
   insert
   ```text
                         const mine = !!me && [item.owner?.id, item.sales_owner?.id, item.operational_owner?.id].includes(me.id);
                         const mayCost = options.mayEnterCost && !item.cost_locked_at && (mine || options.keys.has("VIEW_ALL_BRANCHES"));
                         const maySupply = options.mayAssignSupplier && options.suppliers.length > 0;
   ```

   r) immediately after the line
   ```text
                                   [b("supplier"), item.supplier?.name ?? b("noSupplier")],
   ```
   insert
   ```text
                                   ...optional(
                                     item.quotation_item,
                                     b("fromQuotation"),
                                     item.quotation_item?.description || codeLabel(crm, "serviceType", item.quotation_item?.service_type_code),
                                   ),
   ```

   s) immediately after the lines
   ```text
                               {item.links.length || item.approvals.length ? <ItemHistory item={item} b={b} crm={crm} format={format} /> : null}
                               <div className="flex flex-col gap-2">
   ```
   insert
   ```text
                                 {itemOpen && (mayCost || maySupply) ? (
                                   <ItemCostForm
                                     key={`${item.id}-${item.cost_amount}-${item.supplier?.id}`}
                                     bookingId={booking.id}
                                     itemId={item.id}
                                     currency={item.currency_code}
                                     cost={mayCost ? item.cost_amount : null}
                                     supplier={item.supplier}
                                     suppliers={maySupply ? options.suppliers : null}
                                   />
                                 ) : null}
   ```

   t) immediately after the lines
   ```text
             <p className="text-sm text-muted-foreground">{b("noItems")}</p>
           )}
   ```
   insert
   ```text
           {missing.length ? (
             <QuotationLinesForm
               key={missing.map((line) => line.id).join()}
               bookingId={booking.id}
               title={b("quotationLinesTitle", { count: missing.length, number: booking.quotation?.quotation_number ?? "" })}
               choose={typed}
               lines={missing.map((line) => ({
                 id: line.id,
                 text: [codeLabel(crm, "serviceType", line.service_type_code), line.description].filter(Boolean).join(" · ") + (line.quantity > 1 ? ` × ${format.number(line.quantity)}` : ""),
                 amount: money(format, line.total_amount, line.currency_code),
               }))}
             />
           ) : null}
   ```

   The resulting file's Git blob is 54f3cab0182c811e08315a363e1ba27d153d61c3.

56. Check whether `apps/web/src/app/[locale]/app/bookings/page.tsx` contains `import { MoonStar, Plane, Plus, SquareKanban } from "lucide-react";`; if so record Already Applied when its Git blob is d638f397640a2428faa7bdffff0908ed6c1aa8f8, and otherwise stop and report. Otherwise make exactly these 2 edits (the bookings page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Plane, Plus, SquareKanban } from "lucide-react";
   ```
   with
   ```text
   import { MoonStar, Plane, Plus, SquareKanban } from "lucide-react";
   ```

   b) immediately after the lines
   ```text
                 </Link>
               </Button>
   ```
   insert
   ```text
               <Allowed needs="CREATE_QUOTATION">
                 <Button asChild variant="outline">
                   <Link href="/app/bookings/seasons">
                     <MoonStar aria-hidden />
                     {t("seasons")}
                   </Link>
                 </Button>
               </Allowed>
   ```

   The resulting file's Git blob is d638f397640a2428faa7bdffff0908ed6c1aa8f8.

57. Check whether `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` contains `import { customerPhones } from "@/lib/whatsapp";`; if so record Already Applied when its Git blob is d19e11d0c336566b14aa940ad70363357c7a25cf, and otherwise stop and report. Otherwise make exactly these 3 edits (the customer page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { getPermissionKeys, requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { customerPhones } from "@/lib/whatsapp";
   ```

   b) replace the lines
   ```text
     // A number added later as a contact method does not reach the customer's own phone field.
     const phones = contacts.filter((c) => c.contact_method_type_code === "primary_phone");
     const phone = customer.primary_phone ?? (phones.find((c) => c.is_primary) ?? phones[0])?.value ?? null;
   ```
   with
   ```text
     const { phone, chat } = customerPhones({ ...customer, contacts });
   ```

   c) replace the line
   ```text
               phone={whatsapp ?? phone}
   ```
   with
   ```text
               phone={chat}
   ```

   The resulting file's Git blob is d19e11d0c336566b14aa940ad70363357c7a25cf.

58. Check whether `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` contains `import { customerPhones } from "@/lib/whatsapp";`; if so record Already Applied when its Git blob is 0eee55bf5abbe8cb1537e1826d8edd6645302a10, and otherwise stop and report. Otherwise make exactly these 3 edits (the lead page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { requireStaff } from "@/lib/dal";
   ```
   insert
   ```text
   import { customerPhones } from "@/lib/whatsapp";
   ```

   b) replace the line
   ```text
     const phone = lead.customer?.primary_phone ?? lead.customer_phone_snapshot;
   ```
   with
   ```text
     const own = lead.customer ? customerPhones(lead.customer) : null;
     const phone = own?.phone ?? lead.customer_phone_snapshot;
   ```

   c) replace the line
   ```text
               phone={phone}
   ```
   with
   ```text
               phone={own?.chat ?? phone}
   ```

   The resulting file's Git blob is 0eee55bf5abbe8cb1537e1826d8edd6645302a10.

59. Check whether `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` contains `import { Copy, FileText } from "lucide-react";`; if so record Already Applied when its Git blob is 36ad4470e1144e440245b0eeeb96347595db11d3, and otherwise stop and report. Otherwise make exactly these 8 edits (the quotation page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { FileText } from "lucide-react";
   ```
   with
   ```text
   import { Copy, FileText } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { QuotationItemForm, QuotationMoves, QuotationRenewal } from "@/components/crm/write-forms";
   ```
   with
   ```text
   import { QuotationItemForm, QuotationMoves, QuotationRenewal, UsePackageForm } from "@/components/crm/write-forms";
   import { Button } from "@/components/ui/button";
   ```

   c) replace the line
   ```text
   import { getQuotation, getQuotationOptions, listPriceCaps } from "@/lib/crm";
   ```
   with
   ```text
   import { getQuotation, getQuotationOptions, listPriceCaps, listTripPackages } from "@/lib/crm";
   ```

   d) replace the line
   ```text
     const [data, options, allCaps, q, crm, format] = await Promise.all([
   ```
   with
   ```text
     const [data, options, allCaps, allPackages, q, crm, format] = await Promise.all([
   ```

   e) immediately after the line
   ```text
       listPriceCaps(),
   ```
   insert
   ```text
       listTripPackages(),
   ```

   f) immediately after the line
   ```text
     const today = zonedDay(since);
   ```
   insert
   ```text
     const offered = allPackages.filter((pack) => pack.is_active && pack.currency_code === currency);
   ```

   g) replace the line
   ```text
           actions={<PrintButton label={q("print")} />}
   ```
   with
   ```text
           actions={
             <>
               {options.mayCreate && items.length ? (
                 <Button asChild variant="outline" data-print="hide">
                   <Link href={`/app/quotations/new?from=${quotation.id}${quotation.customer ? `&customer=${quotation.customer.id}` : ""}`}>
                     <Copy aria-hidden />
                     {q("copy")}
                   </Link>
                 </Button>
               ) : null}
               <PrintButton label={q("print")} />
             </>
           }
   ```

   h) replace the line
   ```text
             <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} categories={options.categories} caps={caps} currency={currency} />
   ```
   with
   ```text
             <>
               <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} categories={options.categories} caps={caps} currency={currency} />
               {offered.length > 0 ? (
                 <UsePackageForm
                   key={`use-${since}`}
                   quotationId={quotation.id}
                   linesSeen={items.length}
                   packages={offered.map((pack) => ({ id: pack.id, name: pack.name, price: money(format, pack.price, pack.currency_code) ?? "", seen: pack.updated_at }))}
                 />
               ) : null}
             </>
   ```

   The resulting file's Git blob is 36ad4470e1144e440245b0eeeb96347595db11d3.

60. Check whether `apps/web/src/app/[locale]/app/quotations/new/page.tsx` contains `import { Button } from "@/components/ui/button";`; if so record Already Applied when its Git blob is f242f33484dd273c881db5ad553475562b9e02c8, and otherwise stop and report. Otherwise make exactly these 7 edits (the new quotation page), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { QuotationForm } from "@/components/crm/write-forms";
   ```
   insert
   ```text
   import { Button } from "@/components/ui/button";
   import { Link } from "@/i18n/navigation";
   ```

   b) replace the line
   ```text
   import { getQuotationOptions, getQuotationParties } from "@/lib/crm";
   ```
   with
   ```text
   import { getQuotation, getQuotationOptions, getQuotationParties } from "@/lib/crm";
   ```

   c) replace the line
   ```text
    * caller may see; from the menu the caller first searches for the customer to quote.
   ```
   with
   ```text
    * caller may see; from the menu the caller first searches for the customer to quote. `from` names a quotation the caller
    * may see: its lines are offered for the new draft, for the same customer or another one.
   ```

   d) replace the line
   ```text
     const [options, q, crm] = await Promise.all([getQuotationOptions(), getTranslations({ locale, namespace: "Quotations" }), getLabels(locale)]);
   ```
   with
   ```text
     const [options, copied, q, crm] = await Promise.all([
       getQuotationOptions(),
       getQuotation(one(query.from)),
       getTranslations({ locale, namespace: "Quotations" }),
       getLabels(locale),
     ]);
     const source = options.mayCreate && copied?.items.length ? copied : null;
     const other = source ? (
       <Button asChild variant="outline">
         <Link href={`/app/quotations/new?from=${source.quotation.id}`}>{q("copyOther")}</Link>
       </Button>
     ) : null;
   ```

   e) replace the line
   ```text
       <PageHeader title={q("new")}>
   ```
   with
   ```text
       <PageHeader title={q("new")} description={source ? q("copyFrom", { number: source.quotation.quotation_number }) : undefined} actions={customerId ? other : null}>
   ```

   f) replace the line
   ```text
             <QuotationForm key={idempotencyKey} idempotencyKey={idempotencyKey} customer={parties.customer} lead={parties.lead} currency={options.currency} />
   ```
   with
   ```text
             <QuotationForm
               key={idempotencyKey}
               idempotencyKey={idempotencyKey}
               customer={parties.customer}
               lead={source ? null : parties.lead}
               currency={options.currency}
               copy={source ? { id: source.quotation.id, number: source.quotation.quotation_number, currency: source.quotation.currency_code, items: source.items } : undefined}
             />
   ```

   g) replace the line
   ```text
         <CustomerPicker locale={locale} pathname="/app/quotations/new" term={searchTerm(query.q)} label={q("pick")} empty={q("noCustomers")} testid="quote-customer" />
   ```
   with
   ```text
         <CustomerPicker
           locale={locale}
           pathname="/app/quotations/new"
           term={searchTerm(query.q)}
           label={q("pick")}
           empty={q("noCustomers")}
           testid="quote-customer"
           keep={source ? { from: source.quotation.id } : undefined}
         />
   ```

   The resulting file's Git blob is f242f33484dd273c881db5ad553475562b9e02c8.

61. Check whether `apps/web/src/app/[locale]/app/segments/[id]/page.tsx` contains `import { getChatPhones, getSegment, getSegmentOptions, listSegmentCustomers } from "@/lib/`; if so record Already Applied when its Git blob is 7967b9639f227e3ed9d8c2906295e021a193fd5e, and otherwise stop and report. Otherwise make exactly these 3 edits (the segment page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { getSegment, getSegmentOptions, listSegmentCustomers } from "@/lib/crm";
   ```
   with
   ```text
   import { getChatPhones, getSegment, getSegmentOptions, listSegmentCustomers } from "@/lib/crm";
   ```

   b) immediately after the line
   ```text
     const [criteria, options, customers] = await Promise.all([segmentCriteria(locale, segment), getSegmentOptions(locale), listSegmentCustomers(id)]);
   ```
   insert
   ```text
     const chats = await getChatPhones(customers.slice(0, SHOWN).filter((c) => c.marketing_opt_in).map((c) => c.customer_id));
   ```

   c) replace the line
   ```text
                           {c.marketing_opt_in ? <WhatsApp locale={locale} phone={c.primary_phone} messages={[["hello", { name: c.full_name }]]} /> : null}
   ```
   with
   ```text
                           {c.marketing_opt_in ? <WhatsApp locale={locale} phone={chats.get(c.customer_id)} messages={[["hello", { name: c.full_name }]]} /> : null}
   ```

   The resulting file's Git blob is 7967b9639f227e3ed9d8c2906295e021a193fd5e.

62. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `import { Bell, Building2, Contact, Gauge, KeyRound, Languages, ListChecks, LogOut, Package`; if so record Already Applied when its Git blob is 34013cc6d0103d55f60dd9315df8cf458695bbe5, and otherwise stop and report. Otherwise make exactly these 6 edits (the settings page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Bell, Building2, Contact, Gauge, KeyRound, Languages, ListChecks, LogOut, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```
   with
   ```text
   import { Bell, Building2, Contact, Gauge, KeyRound, Languages, ListChecks, LogOut, Package, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
   ```

   b) replace the line
   ```text
   import { CompanyDetailsForm, CompanyForm, MinimumMarkupForm, OwnPhoneForm, PriceCapForm, PriceCapList, RemindersForm } from "@/components/crm/settings-forms";
   ```
   with
   ```text
   import { CompanyDetailsForm, CompanyForm, MinimumMarkupForm, OwnPhoneForm, PriceCapForm, SwitchOffList, RemindersForm, TripPackageForm } from "@/components/crm/settings-forms";
   ```

   c) replace the line
   ```text
   import { getCompanyDetails, getCompanySettings, getMyAccess, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
   ```
   with
   ```text
   import { getCompanyDetails, getCompanySettings, getMyAccess, getPackageOptions, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps, listTripPackages } from "@/lib/crm";
   ```

   d) immediately after the lines
   ```text
             <PriceCaps locale={locale} />
           </Section>
         ) : null}

   ```
   insert
   ```text
         {keys.has("MANAGE_TENANT_SETTINGS") ? (
           <Section id="packages" icon={Package} title={t("packages")} description={t("packagesHint")} className="md:col-span-2">
             <TripPackages locale={locale} />
           </Section>
         ) : null}

   ```

   e) immediately after the lines
   ```text
       </a>
     );
   }

   ```
   insert
   ```text
   /** The trip packages, each opening into its own form, then the form for a new one in the company's currency. */
   async function TripPackages({ locale }: { locale: string }) {
     const [packages, options, t, format] = await Promise.all([
       listTripPackages(),
       getPackageOptions(),
       getTranslations({ locale, namespace: "Settings" }),
       getFormatter({ locale }),
     ]);
     return (
       <div className="flex flex-col gap-3">
         {packages.length === 0 ? <p className="text-sm text-muted-foreground">{t("packagesNone")}</p> : null}
         {packages.map((pack) => (
           <Disclosure
             key={pack.id}
             title={
               <span className="flex flex-wrap items-center gap-2">
                 <span>{pack.name}</span>
                 <span className="text-muted-foreground">{t("packageFacts", { nights: pack.nights, price: money(format, pack.price, pack.currency_code) ?? "" })}</span>
                 {pack.is_active ? null : <Badge variant="secondary">{t("packageRetired")}</Badge>}
               </span>
             }
           >
             <TripPackageForm
               pack={{
                 id: pack.id,
                 name: pack.name,
                 nights: pack.nights,
                 active: pack.is_active,
                 seen: pack.updated_at,
                 lines: pack.trip_package_lines.map((row) => ({
                   service: row.service_type_code,
                   category: row.program_category_code ?? "",
                   description: row.description ?? "",
                   price: String(row.price_per_person),
                 })),
               }}
               services={options.services}
               categories={options.categories}
               currency={pack.currency_code}
               resetKey={pack.updated_at}
             />
           </Disclosure>
         ))}
         {options.currency ? (
           <Disclosure title={t("packageAdd")}>
             <TripPackageForm services={options.services} categories={options.categories} currency={options.currency} resetKey={String(packages.length)} />
           </Disclosure>
         ) : (
           <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>
         )}
       </div>
     );
   }

   ```

   f) replace the lines
   ```text
         <PriceCapList
           caps={caps.map((cap) => {
   ```
   with
   ```text
         <SwitchOffList
           kind="cap"
           rows={caps.map((cap) => {
   ```

   The resulting file's Git blob is 34013cc6d0103d55f60dd9315df8cf458695bbe5.

63. Check whether `apps/web/messages/en.json` contains `"seasonTaken": "This season already has a number for that service and category. Switch the`; if so record Already Applied when its Git blob is 64a97df954bcf3fd853e8e1554834f8ef420eb42, and otherwise stop and report. Otherwise make exactly these 10 edits (the English texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "priceCap": "The Hajj or Umrah price cap does not allow this line. Choose its category, and a unit price no higher than that category's cap.",
   ```
   insert
   ```text
           "seasonTaken": "This season already has a number for that service and category. Switch the old one off first, then add the new one.",
   ```

   b) replace the line
   ```text
       "capHint": "Highest unit price today: {caps}"
   ```
   with
   ```text
       "capHint": "Highest unit price today: {caps}",
       "copy": "Copy",
       "copyFrom": "Lines from {number}. Check each price before you send the quotation.",
       "copyOther": "Another customer",
       "copyUse": "Copy this line",
       "copyCurrency": "{number} was priced in {currency}: type each price again.",
       "usePackage": "Use a trip package",
       "usePackageHint": "Adds every line of the package at its price per person, for this many travellers.",
       "packagePick": "Package",
       "packageTravellers": "Travellers",
       "packageOption": "{name} · {price} per person",
       "usePackageAdd": "Add the package"
   ```

   c) immediately after the line
   ```text
       "costLabel": "Cost",
   ```
   insert
   ```text
       "fromQuotation": "From the quotation",
       "quotationLinesTitle": "{count, plural, one {# service} other {# services}} in quotation {number} not booked yet",
       "quotationLinesHint": "Adds them with their agreed prices. Then enter each service's cost and supplier.",
       "addQuotationLines": "Add them to the booking",
       "addChosenLines": "Add the ticked services",
       "quotationLinesChoose": "This booking already has services typed by hand. Tick only the ones that are not on it yet.",
       "costAndSupplier": "Cost and supplier",
       "saveCost": "Save",
   ```

   d) immediately after the lines
   ```text
       "approvals": "Finance requests",
       "board": "Board",
   ```
   insert
   ```text
       "seasons": "Hajj and Umrah places",
   ```

   e) immediately after the lines
   ```text
       "boardTitle": "Booking pipeline",
       "print": "Print",
   ```
   insert
   ```text
       "itinerary": {
         "title": "Travel itinerary",
         "notConfirmed": "Not confirmed yet",
         "nothing": "There is nothing to print: this booking is cancelled or has no active service.",
         "voucher": "Service voucher",
         "noVoucher": "There is no voucher to print: this service is not confirmed or is no longer active."
       },
   ```

   f) immediately after the line
   ```text
       "quotationDays": "Days before a quotation expires",
   ```
   insert
   ```text
       "packages": "Trip packages",
       "packagesHint": "Ready-made trips with a price per person. Staff add one to a draft quotation and every line is filled in.",
       "packagesNone": "No trip package yet.",
       "packageAdd": "Add a package",
       "packageName": "Package name",
       "packageNights": "Nights",
       "packageActive": "Offered in quotations",
       "packageActiveHint": "Untick to retire it. Quotations that already used it do not change.",
       "packageRetired": "Retired",
       "packageLine": "Line {number}",
       "packageService": "Service",
       "packageCategory": "Category",
       "packageNoCategory": "No category",
       "packageText": "Description",
       "packagePrice": "Price per person in {currency}",
       "packagePriceHint": "0 means included in the price.",
       "packageAddLine": "Add a line",
       "packageRemoveLine": "Remove line {number}",
       "packageSave": "Save package",
       "packageFacts": "{nights, plural, =0 {No nights} one {# night} other {# nights}} · {price} per person",
   ```

   g) immediately after the line
   ```text
       "capsList": "Price caps",
   ```
   insert
   ```text
       "placesNone": "No season has its places yet. Someone who manages the company's settings adds them here.",
       "placesList": "Season places",
   ```

   h) immediately after the lines
   ```text
       "noCurrency": "Choose the company's currency in its settings before setting targets."
     },
   ```
   insert
   ```text
     "Seasons": {
       "title": "Hajj and Umrah places",
       "intro": "How many places the company has in each season, and how many its bookings already use. It only informs: it never stops a booking.",
       "bookings": "Bookings",
       "noKey": "Your roles do not include making quotations, so the season places are closed to you.",
       "allCategories": "All categories",
       "ended": "Ended",
       "places": "Places",
       "confirmed": "Confirmed",
       "arranging": "Being arranged",
       "left": "Left",
       "over": "Over by {count, number}",
       "unnamed": "{count, plural, one {# service is missing a pilgrim's name or category, so not everyone in it is counted.} other {# services are missing a pilgrim's name or category, so not everyone in them is counted.}}",
       "undated": "{count, plural, one {# booked service has no travel date, so no season counts it.} other {# booked services have no travel date, so no season counts them.}}",
       "add": "Add a season's places",
       "howMany": "Number of places",
       "from": "First departure day",
       "to": "Last departure day",
       "source": "Where the number comes from",
       "sourceHint": "For example an official letter, a visa share or a partner's allocation."
     },
   ```

   i) immediately after the lines
   ```text
           "expired": "Expired"
         }
       }
     },
   ```
   insert
   ```text
     "Trip": {
       "title": "Your trip",
       "to": "Your trip to {place}",
       "noDates": "The dates are not set yet",
       "closed": "This link does not work",
       "closedHint": "It may have ended or been stopped. Please ask your travel agency for a new one.",
       "passports": "We still need {count, plural, one {the passport of one traveller} other {the passports of # travellers}}. Please send a clear photo to your agency.",
       "services": "Your services",
       "noServices": "Your agency has not added any services yet.",
       "confirmed": "Confirmed",
       "arranging": "Being arranged",
       "route": "{from} to {to}",
       "departs": "Departs {at}",
       "arrives": "Arrives {at}",
       "cairoTime": "Flight times are in Cairo time. Your ticket shows the local time of each airport.",
       "contact": "Contact {agency}",
       "whatsapp": "WhatsApp",
       "changes": "To change anything, please contact your agency. This page only shows your trip.",
       "message": "Hello {name}, here are the details of your trip with {company}: {link}",
       "staff": {
         "title": "Trip link for the customer",
         "intro": "A private page your customer opens without signing in. It shows the dates, flights, hotels and what is still needed. It never shows names, prices or booking numbers. Anyone who has the link can open it.",
         "none": "No link is working now.",
         "working": "{count, plural, one {One link is working} other {# links are working}}, until {day}.",
         "endsOn": "Last day it works",
         "endsOnHint": "Leave it empty to stop on the last day of the trip, or after 30 days if the trip has no dates.",
         "make": "Make a link",
         "stop": "Stop all links",
         "address": "The new link",
         "once": "Copy it now. It is shown only once; if you lose it, make a new one.",
         "copy": "Copy",
         "copied": "Copied",
         "language": {
           "ar": "Send in Arabic",
           "en": "Send in English"
         }
       }
     },
   ```

   j) replace the line
   ```text
         "statement": "Statement of account"
   ```
   with
   ```text
         "statement": "Statement of account",
         "itinerary": "Travel itinerary and service voucher"
   ```

   The resulting file's Git blob is 64a97df954bcf3fd853e8e1554834f8ef420eb42.

64. Check whether `apps/web/messages/ar.json` contains `"seasonTaken": "لهذا الموسم رقم مسجَّل بالفعل لهذه الخدمة والفئة. أوقف القديم أولًا ثم أضف`; if so record Already Applied when its Git blob is 1889152e8567c1170a3d5d5d686ea74b23a5b48f, and otherwise stop and report. Otherwise make exactly these 10 edits (the Arabic texts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
           "priceCap": "الحد الأقصى لسعر الحج أو العمرة لا يسمح بهذا البند. اختر الفئة، وسعر وحدة لا يتجاوز الحد الأقصى لها.",
   ```
   insert
   ```text
           "seasonTaken": "لهذا الموسم رقم مسجَّل بالفعل لهذه الخدمة والفئة. أوقف القديم أولًا ثم أضف الجديد.",
   ```

   b) replace the line
   ```text
       "capHint": "أعلى سعر للوحدة اليوم: {caps}"
   ```
   with
   ```text
       "capHint": "أعلى سعر للوحدة اليوم: {caps}",
       "copy": "نسخ",
       "copyFrom": "البنود من {number}. راجع كل سعر قبل إرسال العرض.",
       "copyOther": "عميل آخر",
       "copyUse": "نسخ هذا البند",
       "copyCurrency": "سُعّر {number} بعملة {currency}: اكتب كل سعر من جديد.",
       "usePackage": "استخدام باقة رحلة",
       "usePackageHint": "تضاف كل بنود الباقة بسعر الفرد لهذا العدد من المسافرين.",
       "packagePick": "الباقة",
       "packageTravellers": "عدد المسافرين",
       "packageOption": "{name} · {price} للفرد",
       "usePackageAdd": "إضافة الباقة"
   ```

   c) immediately after the line
   ```text
       "costLabel": "التكلفة",
   ```
   insert
   ```text
       "fromQuotation": "من عرض السعر",
       "quotationLinesTitle": "{count, plural, one {خدمة واحدة} two {خدمتان} few {# خدمات} many {# خدمة} other {# خدمة}} في عرض السعر {number} لم تُحجز بعد",
       "quotationLinesHint": "تُضاف بأسعارها المتفق عليها، ثم أدخل تكلفة كل خدمة ومورّدها.",
       "addQuotationLines": "أضفها إلى الحجز",
       "addChosenLines": "أضف الخدمات المحددة",
       "quotationLinesChoose": "في هذا الحجز خدمات أُدخلت يدويًا. حدد فقط ما ليس موجودًا فيه بعد.",
       "costAndSupplier": "التكلفة والمورّد",
       "saveCost": "حفظ",
   ```

   d) immediately after the lines
   ```text
       "approvals": "الطلبات المالية",
       "board": "اللوحة",
   ```
   insert
   ```text
       "seasons": "أماكن الحج والعمرة",
   ```

   e) immediately after the lines
   ```text
       "boardTitle": "مسار الحجوزات",
       "print": "طباعة",
   ```
   insert
   ```text
       "itinerary": {
         "title": "برنامج الرحلة",
         "notConfirmed": "لم يتم التأكيد بعد",
         "nothing": "لا يوجد ما يُطبع: الحجز ملغى أو لا يحتوي على خدمة قائمة.",
         "voucher": "قسيمة الخدمة",
         "noVoucher": "لا توجد قسيمة للطباعة: الخدمة غير مؤكدة أو لم تعد قائمة."
       },
   ```

   f) immediately after the line
   ```text
       "quotationDays": "الأيام قبل انتهاء عرض السعر",
   ```
   insert
   ```text
       "packages": "باقات الرحلات",
       "packagesHint": "رحلات جاهزة بسعر للفرد. يضيفها الموظف إلى عرض سعر ما زال مسودة فتُملأ كل البنود.",
       "packagesNone": "لا توجد باقات بعد.",
       "packageAdd": "إضافة باقة",
       "packageName": "اسم الباقة",
       "packageNights": "عدد الليالي",
       "packageActive": "متاحة في عروض الأسعار",
       "packageActiveHint": "أزل العلامة لإيقافها. العروض التي استخدمتها من قبل لا تتغير.",
       "packageRetired": "موقوفة",
       "packageLine": "البند {number}",
       "packageService": "الخدمة",
       "packageCategory": "الفئة",
       "packageNoCategory": "بدون فئة",
       "packageText": "الوصف",
       "packagePrice": "السعر للفرد ({currency})",
       "packagePriceHint": "0 يعني أنه مشمول في السعر.",
       "packageAddLine": "إضافة بند",
       "packageRemoveLine": "حذف البند {number}",
       "packageSave": "حفظ الباقة",
       "packageFacts": "{nights, plural, zero {بدون ليالٍ} one {ليلة واحدة} two {ليلتان} few {# ليالٍ} many {# ليلة} other {# ليلة}} · {price} للفرد",
   ```

   g) immediately after the line
   ```text
       "capsList": "حدود الأسعار",
   ```
   insert
   ```text
       "placesNone": "لم تُسجَّل أماكن أي موسم بعد. يضيفها هنا من يدير إعدادات الشركة.",
       "placesList": "أماكن المواسم",
   ```

   h) immediately after the lines
   ```text
       "noCurrency": "اختر عملة الشركة من إعداداتها قبل تحديد الأهداف."
     },
   ```
   insert
   ```text
     "Seasons": {
       "title": "أماكن الحج والعمرة",
       "intro": "كم مكانًا لدى الشركة في كل موسم، وكم منها تستخدمه الحجوزات. الصفحة للعلم فقط ولا توقف أي حجز.",
       "bookings": "الحجوزات",
       "noKey": "أدوارك لا تشمل إعداد عروض الأسعار، لذلك أماكن المواسم مغلقة أمامك.",
       "allCategories": "كل الفئات",
       "ended": "انتهى",
       "places": "الأماكن",
       "confirmed": "مؤكَّد",
       "arranging": "قيد الترتيب",
       "left": "المتبقي",
       "over": "تجاوز بمقدار {count, number}",
       "unnamed": "{count, plural, one {خدمة واحدة ينقصها اسم حاج أو معتمر أو فئته، فلا يُحسب كل من فيها.} two {خدمتان ينقصهما اسم حاج أو معتمر أو فئته، فلا يُحسب كل من فيهما.} few {# خدمات ينقصها اسم حاج أو معتمر أو فئته، فلا يُحسب كل من فيها.} other {# خدمة ينقصها اسم حاج أو معتمر أو فئته، فلا يُحسب كل من فيها.}}",
       "undated": "{count, plural, one {خدمة واحدة محجوزة بلا تاريخ سفر، فلا يحسبها أي موسم.} two {خدمتان محجوزتان بلا تاريخ سفر، فلا يحسبهما أي موسم.} few {# خدمات محجوزة بلا تاريخ سفر، فلا يحسبها أي موسم.} other {# خدمة محجوزة بلا تاريخ سفر، فلا يحسبها أي موسم.}}",
       "add": "إضافة أماكن موسم",
       "howMany": "عدد الأماكن",
       "from": "أول يوم سفر",
       "to": "آخر يوم سفر",
       "source": "مصدر الرقم",
       "sourceHint": "مثل خطاب رسمي أو حصة تأشيرات أو حصة من شريك."
     },
   ```

   i) immediately after the lines
   ```text
           "expired": "منتهية"
         }
       }
     },
   ```
   insert
   ```text
     "Trip": {
       "title": "رحلتك",
       "to": "رحلتك إلى {place}",
       "noDates": "لم تُحدَّد المواعيد بعد",
       "closed": "هذا الرابط لا يعمل",
       "closedHint": "ربما انتهت مدته أو أُوقف. اطلب من شركة السياحة رابطًا جديدًا.",
       "passports": "ما زلنا نحتاج إلى {count, plural, one {جواز سفر مسافر واحد} two {جوازي سفر مسافرَين} few {جوازات سفر # مسافرين} other {جوازات سفر # مسافرًا}}. أرسل صورة واضحة إلى شركة السياحة.",
       "services": "خدماتك",
       "noServices": "لم تُضف الشركة أي خدمات بعد.",
       "confirmed": "مؤكدة",
       "arranging": "قيد الترتيب",
       "route": "من {from} إلى {to}",
       "departs": "المغادرة {at}",
       "arrives": "الوصول {at}",
       "cairoTime": "مواعيد الطيران بتوقيت القاهرة. تذكرتك تعرض التوقيت المحلي لكل مطار.",
       "contact": "تواصل مع {agency}",
       "whatsapp": "واتساب",
       "changes": "لتغيير أي شيء، تواصل مع الشركة. هذه الصفحة تعرض رحلتك فقط.",
       "message": "مرحبًا {name}، هذه تفاصيل رحلتك مع {company}: {link}",
       "staff": {
         "title": "رابط الرحلة للعميل",
         "intro": "صفحة خاصة يفتحها عميلك دون تسجيل دخول. تعرض المواعيد والرحلات الجوية والفنادق وما ينقص، ولا تعرض أبدًا الأسماء أو الأسعار أو أرقام الحجز. يستطيع كل من لديه الرابط أن يفتحه.",
         "none": "لا يوجد رابط يعمل الآن.",
         "working": "{count, plural, one {رابط واحد يعمل} two {رابطان يعملان} few {# روابط تعمل} other {# رابطًا يعمل}} حتى {day}.",
         "endsOn": "آخر يوم يعمل فيه",
         "endsOnHint": "اتركه فارغًا ليتوقف في آخر يوم من الرحلة، أو بعد 30 يومًا إذا لم تُحدَّد مواعيدها.",
         "make": "إنشاء رابط",
         "stop": "إيقاف كل الروابط",
         "address": "الرابط الجديد",
         "once": "انسخه الآن. يظهر مرة واحدة فقط، وإن فقدته فأنشئ رابطًا جديدًا.",
         "copy": "نسخ",
         "copied": "نُسخ",
         "language": {
           "ar": "إرسال بالعربية",
           "en": "إرسال بالإنجليزية"
         }
       }
     },
   ```

   j) replace the line
   ```text
         "statement": "كشف حساب"
   ```
   with
   ```text
         "statement": "كشف حساب",
         "itinerary": "برنامج الرحلة وقسيمة الخدمات"
   ```

   The resulting file's Git blob is 1889152e8567c1170a3d5d5d686ea74b23a5b48f.

65. Check whether `apps/web/e2e/bookings.spec.ts` contains `test("the travel itinerary prints the live services without retyping, and never a price, a`; if so record Already Applied when its Git blob is c8b6efa9ef98a8bc14e5106669000bf0917f2cce, and otherwise stop and report. Otherwise make exactly this one edit (the booking browser tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await stewardContext.close();
   });
   ```
   insert
   ```text

   test("the travel itinerary prints the live services without retyping, and never a price, a cost or a cancelled service", async ({ page, browser, request }) => {
     test.setTimeout(120_000);
     await as(page, "seller");
     const db = api(request, await tokenOf(page.context()));
     const customer = unique("Laila Nabil");
     const customerId = await newCustomer(db, customer);
     const id = await newBooking(db, customerId, "Aswan winter trip");
     const add = async (service: string) => {
       const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: service, p_currency_code: "EGP", p_cost_amount: 1843297, p_selling_amount: 2956183, p_finance_approval_required: false });
       expect(made.status()).toBe(200);
       return (await made.json()) as string;
     };
     const hotel = await add("hotel");
     const transport = await add("transport");
     const dropped = await add("visa");
     for (const to of ["pending", "confirmed"]) expect((await db.rpc("advance_booking_item", { p_booking_item_id: hotel, p_to_status: to })).status()).toBe(200);
     expect((await db.rpc("advance_booking_item", { p_booking_item_id: dropped, p_to_status: "cancelled", p_reason: "e2e", p_cancellation_reason_code: "customer_cancelled" })).status()).toBe(200);
     const family = unique("Nabil");
     const traveller = await db.rpc("create_passenger", { p_customer_id: customerId, p_first_name: "Laila", p_family_name: family });
     expect(traveller.status()).toBe(200);
     expect((await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: hotel, p_passenger_id: await traveller.json() })).ok()).toBe(true);

     // The hotel stay is typed once, on the booking.
     await page.goto(`/en/app/bookings/${id}`);
     const D = B.serviceDetails;
     const line = page.getByTestId("booking-item").filter({ has: page.locator("summary", { hasText: D.add.hotel }) });
     await line.locator("summary", { hasText: D.add.hotel }).click();
     const form = line.getByRole("form", { name: D.add.hotel });
     const input = (name: string) => form.locator(`[id="${hotel}-hotel-${name}"]`);
     await input("hotel_name").fill("Old Cataract");
     await input("check_in_on").fill("2026-12-10");
     await input("check_out_on").fill("2026-12-13");
     await input("room_count").fill("1");
     await input("confirmation_number").fill("OC-77812");
     await form.getByRole("button", { name: D.add.hotel }).click();
     await expect.poll(() => count(`select count(*) from public.booking_item_hotel_stays where booking_item_id = '${hotel}' and is_active`)).toBe(1);

     // The booking opens its itinerary: two live services, the traveller and the hotel's own confirmation number.
     await page.goto(`/en/app/bookings/${id}`);
     await page.getByRole("link", { name: B.itinerary.title }).click();
     await expect(page).toHaveURL(new RegExp(`/en/app/bookings/${id}/itinerary$`));
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(field(id, "booking_reference"));
     const services = page.getByTestId("itinerary-service");
     await expect(services).toHaveCount(2);
     // This booking has no dates and no destination yet: the customer's paper leaves those lines out.
     const facts = page.getByRole("region", { name: B.details }).filter({ visible: true });
     await expect(facts).toContainText(customer);
     await expect(facts.locator("dt")).toHaveText([B.customer]);
     const stay = services.filter({ hasText: "Old Cataract" });
     await expect(stay).toContainText("OC-77812");
     await expect(stay.getByRole("list", { name: B.travellers })).toContainText(family);
     await expect(stay.getByTestId("not-confirmed")).toHaveCount(0);
     // The service nobody confirmed says so: a customer must not read it as booked.
     await expect(services.getByTestId("not-confirmed")).toHaveText([B.itinerary.notConfirmed]);

     // Nothing about money reaches the page, not even in the data behind it. The page is asked for afresh: after a click the
     // document still holds the booking page's own data, where the seller may see the price.
     const answer = await page.request.get(page.url());
     expect(answer.status()).toBe(200);
     const source = await answer.text();
     expect(source).toContain("OC-77812");
     const money = [/1,?843,?297/, /2,?956,?183/];
     for (const amount of money) expect(source).not.toMatch(amount);
     await expectAccessible(page);

     // On paper it carries the company's head and names itself in both languages; the screen's buttons stay off it.
     const head = page.getByTestId("letterhead");
     await expect(head).toBeHidden();
     await page.emulateMedia({ media: "print" });
     await expect(head).toContainText(en.Letterhead.kind.itinerary);
     await expect(head).toContainText(ar.Letterhead.kind.itinerary);
     // The booking page left behind by the click stays in the document, hidden: neither its button nor its price is printed.
     await expect(page.getByTestId("print").filter({ visible: true })).toHaveCount(0);
     const paper = await page.locator("body").innerText();
     expect(paper).toContain("OC-77812");
     for (const amount of money) expect(paper).not.toMatch(amount);
     await page.emulateMedia({ media: "screen" });
     await expect(page.getByTestId("print").filter({ visible: true })).toHaveCount(1);

     // The hotel's own voucher: only the confirmed service offers one, and it says nothing of the rest of the trip.
     const voucher = services.getByRole("link", { name: B.itinerary.voucher });
     await expect(voucher).toHaveCount(1);
     await voucher.click();
     await expect(page).toHaveURL(new RegExp(`/itinerary\\?service=${hotel}$`));
     const vouched = page.getByTestId("itinerary-service").filter({ visible: true });
     await expect(vouched).toHaveCount(1);
     await expect(vouched).toContainText("Old Cataract");
     await expect(vouched).toContainText("OC-77812");
     await expect(vouched).toContainText(family);
     const slip = await (await page.request.get(page.url())).text();
     expect(slip).toContain("OC-77812");
     for (const secret of [...money, transport]) expect(slip).not.toMatch(secret);
     await expectAccessible(page);
     // A service nobody confirmed, a cancelled one and a made-up one have no voucher, even by address.
     for (const none of [transport, dropped, id]) {
       await page.goto(`/en/app/bookings/${id}/itinerary?service=${none}`);
       await expect(page.getByText(B.itinerary.noVoucher)).toBeVisible();
       await expect(page.getByTestId("itinerary-service")).toHaveCount(0);
       await expect(page.getByTestId("print")).toHaveCount(0);
     }

     // Another company finds no such page.
     const stranger = await browser.newContext();
     const other = await stranger.newPage();
     await as(other, "other");
     for (const address of ["", `?service=${hotel}`]) {
       await other.goto(`/en/app/bookings/${id}/itinerary${address}`);
       await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
     }
     await stranger.close();

     // A cancelled booking prints nothing.
     expect((await cancel(db, id)).status()).toBe(200);
     await page.goto(`/en/app/bookings/${id}/itinerary`);
     await expect(page.getByText(B.itinerary.nothing)).toBeVisible();
     await expect(services).toHaveCount(0);
     await expect(page.getByTestId("print")).toHaveCount(0);
     await page.goto(`/en/app/bookings/${id}`);
     await expect(page.getByRole("link", { name: B.itinerary.title })).toHaveCount(0);
   });
   ```

   The resulting file's Git blob is c8b6efa9ef98a8bc14e5106669000bf0917f2cce.

66. Check whether `apps/web/e2e/lost-answer.spec.ts` contains `test("a copied quotation whose answer is lost keeps its prices and the line left out", asy`; if so record Already Applied when its Git blob is 5898b2855f5b36b040f2a6f9e45eb83e8fc484d6, and otherwise stop and report. Otherwise make exactly this one edit (the lost answer browser tests), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     expect(sql(`select count(*) || ':' || max(length(message_text)) from public.conversation_messages where conversation_id = '${talk}'`)).toBe("1:4000");
   });

   ```
   insert
   ```text
   test("a copied quotation whose answer is lost keeps its prices and the line left out", async ({ page, request }) => {
     const { db, customer } = await start(page, request);
     const source = await ok(db.rpc("create_quotation", { p_customer_id: customer, p_currency_code: "EGP" }));
     for (const [service, price] of [["hotel", 1000], ["transport", 200]] as const) {
       await ok(db.rpc("add_quotation_item", { p_quotation_id: source, p_service_type_code: service, p_quantity: 1, p_unit_price: price, p_description: service }));
     }
     const drafts = `select count(*) from public.quotations where customer_id = '${customer}' and id <> '${source}'`;
     await page.goto(`/ar/app/quotations/new?customer=${customer}&from=${source}`);
     const form = page.getByRole("form", { name: ar.Quotations.new });
     const send = () => form.getByRole("button", { name: ar.Quotations.create }).click();
     const [hotel, car] = [form.getByTestId("copied-line").nth(0), form.getByTestId("copied-line").nth(1)];
     await hotel.locator('input[name^="unitPrice"]').fill("1250.5");
     await car.getByRole("checkbox").uncheck();
     await loseAnswer(page, send);
     await expect(form.getByText(UNSURE)).toBeVisible();
     await expect(hotel.locator('input[name^="unitPrice"]')).toHaveValue("1250.5");
     await expect(car.getByRole("checkbox")).not.toBeChecked();
     await send();
     await expect(page).toHaveURL(/\/ar\/app\/quotations\/[0-9a-f-]{36}$/);
     expect(count(drafts)).toBe(1);
     expect(sql(`select string_agg(i.service_type_code || ' ' || i.unit_price::float8, ',') from public.quotation_items i join public.quotations q on q.id = i.quotation_id where q.customer_id = '${customer}' and q.id <> '${source}'`)).toBe("hotel 1250.5");
   });

   ```

   The resulting file's Git blob is 5898b2855f5b36b040f2a6f9e45eb83e8fc484d6.

67. Check whether `apps/web/e2e/fixtures.ts` contains `if (scriptless.has(page)) return;`; if so record Already Applied when its Git blob is a13d39ca57acab1e583811ab9e92e22878a4d9f6, and otherwise stop and report. Otherwise make exactly these 2 edits (the shared test data of the browser tests), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   export async function streamed(page: Page) {
   ```
   insert
   ```text
     if (scriptless.has(page)) return;
   ```

   b) immediately after the lines
   ```text
         [...document.querySelectorAll("button, form")].every((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))),
     );
   }

   ```
   insert
   ```text
   /** Pages a test opened with JavaScript off: nothing hydrates there, so the load is the end and what shows is all there is. */
   export const scriptless = new WeakSet<Page>();

   ```

   The resulting file's Git blob is a13d39ca57acab1e583811ab9e92e22878a4d9f6.

68. Check whether `apps/web/e2e/staff.ts` contains `| "reporter" | "controller" | "curator" | "scheduler" | "pla`; if so record Already Applied when its Git blob is 67756999c8032e431545203f7332faa03fd9be96, and otherwise stop and report. Otherwise make exactly this one edit (the staff helper of the browser tests), each matched once, and change nothing else:

   a) replace the line
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator" | "scheduler";
   ```
   with
   ```text
   type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator" | "scheduler" | "planner";
   ```

   The resulting file's Git blob is 67756999c8032e431545203f7332faa03fd9be96.

69. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `add_package_to_quotation`; if so record Already Applied when its Git blob is 58a4680f2c6a7cfbade66a960821029c3c39e85a, and otherwise stop and report. Otherwise make exactly these 11 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `add_lead_tag` | p_lead_id uuid, p_tag_code text | `uuid` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | lead_tags | - | 2 | yes |
   ```
   insert
   ```text
   | `add_package_to_quotation` | p_quotation_id uuid, p_package_id uuid, p_travellers integer, p_lines_seen integer, p_p... | `integer` | invoker | CREATE_QUOTATION | - | - | 9 | -- |
   ```

   b) immediately after the line
   ```text
   | `add_quotation_item` | p_quotation_id uuid, p_service_type_code text, p_unit_price numeric, p_quantity numeric... | `uuid` | invoker | CREATE_QUOTATION | quotation_items | - | 5 | yes |
   ```
   insert
   ```text
   | `add_quotation_lines_to_booking` | p_booking_id uuid, p_lines uuid[] | `integer` | invoker | CREATE_BOOKING_ITEM | - | booking_items | 10 | -- |
   ```

   c) immediately after the line
   ```text
   | `booking_departure_checklist` | p_booking_id uuid | `TABLE(check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid, passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)` | invoker | - | - | - | 2 | -- |
   ```
   insert
   ```text
   | `booking_message_number` | p_booking_id uuid, p_customer_id uuid | `text` | invoker | - | - | - | 0 | -- |
   ```

   d) immediately after the line
   ```text
   | `convert_lead` | p_lead_id uuid, p_customer_id uuid, p_reason text | `uuid` | invoker | inline has_permission check | - | leads | 7 | yes |
   ```
   insert
   ```text
   | `copy_quotation` | p_quotation_id uuid, p_customer_id uuid, p_currency_code text, p_lines jsonb, p_valid_u... | `uuid` | invoker | CREATE_QUOTATION | - | - | 7 | -- |
   ```

   e) immediately after the line
   ```text
   | `create_tenant_user` | p_full_name text, p_email text, p_phone text, p_auth_user_id uuid | `uuid` | invoker | MANAGE_USERS | users | - | 1 | yes |
   ```
   insert
   ```text
   | `create_trip_link` | p_booking_id uuid, p_ends_on date | `text` | invoker | - | - | - | 1 | -- |
   ```

   f) immediately after the line
   ```text
   | `my_trusted_devices` |  | `TABLE(id uuid, device_identifier text, status_code text, first_seen_at timestamp with time zone, last_seen_at timestamp with time zone, verified_at timestamp with time zone, revoked_at timestamp with time zone)` | invoker | - | - | - | 0 | yes |
   ```
   insert
   ```text
   | `pilgrimage_season_board` |  | `TABLE(id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date, places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer)` | invoker | CREATE_QUOTATION | - | - | 1 | -- |
   ```

   g) immediately after the line
   ```text
   | `save_list_value` | p_list_code text, p_code text, p_label text, p_sort_order integer, p_is_active boolean | `text` | invoker | MANAGE_TENANT_SETTINGS | catalog_values | - | 6 | -- |
   ```
   insert
   ```text
   | `save_trip_package` | p_package_id uuid, p_name text, p_nights integer, p_currency_code text, p_is_active boo... | `uuid` | invoker | MANAGE_TENANT_SETTINGS | trip_package_lines, trip_packages | trip_packages | 10 | -- |
   ```

   h) immediately after the line
   ```text
   | `start_conversation` | p_channel_code text, p_customer_id uuid, p_lead_id uuid, p_booking_id uuid, p_booking_i... | `uuid` | invoker | SEND_MESSAGE | conversations | - | 5 | yes |
   ```
   insert
   ```text
   | `stop_trip_links` | p_booking_id uuid | `integer` | invoker | - | - | - | 1 | -- |
   ```

   i) replace the line
   ```text
   **134 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **142 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**
   ```

   j) immediately after the line
   ```text
   | `pilgrimage_price_caps` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```
   insert
   ```text
   | `pilgrimage_season_places` | `SI--` | yes | conditional | scope_insert, scope_read, scope_update |
   ```

   k) immediately after the line
   ```text
   | `totp_enrollments` | `SIU-` | no | no | owner_only |
   ```
   insert
   ```text
   | `trip_package_lines` | `S---` | no | no | scope_read |
   | `trip_packages` | `S---` | no | no | scope_read |
   ```

   The resulting file's Git blob is 58a4680f2c6a7cfbade66a960821029c3c39e85a.

70. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2027-01-02 (CRM SPEC-382: BOOK-16 and CUST-19 found and fixed; guard tests 2`; if so record Already Applied when its Git blob is 5053d0228e2721320d82531a8f41894f1063afb2, and otherwise stop and report. Otherwise make exactly these 3 edits (the gap register), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381: LEAD-8, USR-9 and OPS-9 found and fixed; guard tests 230, 231 and 232.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382: BOOK-16 and CUST-19 found and fixed; guard tests 238 and 242.)

   Previously: 2027-01-02 (CRM SPEC-381: LEAD-8, USR-9 and OPS-9 found and fixed; guard tests 230, 231 and 232.)
   ```

   b) immediately after the line
   ```text
   | CUST-18 | **Every authenticated member whose role passed the row policy read the credit ceiling straight from `public.customers`** | CRM customers · property-level read | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-11-30 (CRM SPEC-346, `20261129100000`).** Found by the FE-2 sandbox: `authenticated` held table-level SELECT on `public.customers`, so `credit_limit_amount` and `credit_limit_currency_code` were readable directly, beside `public.customer_credit`, which returns them only under VIEW_FINANCIAL_DOCUMENTS. Holder parity was read for the system roles: ceo, finance_manager and owner hold both MANAGE_CUSTOMER_CREDIT and VIEW_FINANCIAL_DOCUMENTS, so no intended read is lost. The fix follows the supplier pattern of `202607059200`: table SELECT is replaced by a column grant of every column except the two credit columns, derived from the catalog. UPDATE and `public.customer_credit` are unchanged. Guard: Tests 199, 95, 102 and 111, and `apps/web/e2e/adversarial.spec.ts` (403, 42501) | — | SPEC-346-the-fe3-client-writes-are-carried-and-built | 11-29 | 11-29 |
   ```
   insert
   ```text
   | CUST-19 | **A phone or e-mail added to a customer later was not found by search** | data integrity · CRM customers | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-382, `20261227190000`).** Search, the duplicate check, segments and exports read the field on `public.customers`, and a contact added afterwards reached only the contact list. Repair: a trigger on `public.customer_contact_methods` fills the empty field; it never replaces a value and never takes a number that another active customer holds. Guard: `242_added_contact_reaches_the_customer_test.sql`. | — | SPEC-382-packages-group-links-and-season-places | 01-02 | 01-02 |
   ```

   c) immediately after the line
   ```text
   | BOOK-15 | **The departure checklist did not ask whether the supplier had confirmed** | business rule · operations | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-25 (CRM SPEC-377, `20261224120000`).** A trip could look ready while a service was not confirmed or a hotel had no confirmation number. Repair: `app.booking_departure_checklist` returns one more line for each such service. It informs and blocks nothing. Guard: `223_staff_agenda_checklist_board_conversion_and_segments_test.sql`. | — | SPEC-377-member-invitation-stopped-job-alarm-and-supplier-check | 12-25 | 12-25 |
   ```
   insert
   ```text
   | BOOK-16 | **A booked service changed its cost or supplier without any record** | audit trail · financial | Medium | R | 6 | M | ✅ | **✅ FIXED 2027-01-02 (CRM SPEC-382, `20261227150000`).** Canon 27 names three events for these changes, and nothing emitted them, so a changed cost could not be traced to a person. Repair: one trigger on `public.booking_items` records who changed the cost or the supplier and when; a changed locked cost is `critical`. No amount is recorded, because every member who sees the service may read its events. Guard: `238_booking_item_cost_and_supplier_events_test.sql`. | — | SPEC-382-packages-group-links-and-season-places | 01-02 | 01-02 |
   ```

   The resulting file's Git blob is 5053d0228e2721320d82531a8f41894f1063afb2.

71. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2027-01-02 (CRM SPEC-382:`; if so record Already Applied when its Git blob is 53967ef6a066e238eda093bf6eadab661ffa2452, and otherwise stop and report. Otherwise make exactly these 7 edits (the surface disposition), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381: `leads`, `branch_business_hours`, `holidays`, `users`, `booking_item_hotel_stays` and `booking_item_flight_segments` keep their dispositions, proved by tests 230 to 234 and 236.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382: `trip_packages`, `trip_package_lines`, `trip_links` and `pilgrimage_season_places` are born `AUDITED` at `ADVERSARIAL`, proved by tests 239, 240 and 243; `booking_items` and `customer_contact_methods` gain BOOK-16 and CUST-19, both fixed.)

   Previously: 2027-01-02 (CRM SPEC-381: `leads`, `branch_business_hours`, `holidays`, `users`, `booking_item_hotel_stays` and `booking_item_flight_segments` keep their dispositions, proved by tests 230 to 234 and 236.)
   ```

   b) replace the line
   ```text
   **95 of 95 recorded · 79 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **99 of 99 recorded · 83 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 95 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 99 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) replace the line
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, BOOK-14, BOOK-15, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13. **2026-12-20 (CRM SPEC-365, BOOK-14):** one trigger refuses every move into `in_progress` or `completed` while finance approval is required and not approved, on the RPC and the direct UPDATE door alike; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, BOOK-14, BOOK-15, PERF-3, PERF-4, PERF-5, PERF-6, BOOK-16 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13. **2026-12-20 (CRM SPEC-365, BOOK-14):** one trigger refuses every move into `in_progress` or `completed` while finance approval is required and not approved, on the RPC and the direct UPDATE door alike; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```

   e) replace the line
   ```text
   | `customer_contact_methods` | AUDITED | ADVERSARIAL | SPEC-218-customer-contact-event-parity | CM-3, BRANCH-3 | — |
   ```
   with
   ```text
   | `customer_contact_methods` | AUDITED | ADVERSARIAL | SPEC-218-customer-contact-event-parity | CM-3, BRANCH-3, CUST-19 | — |
   ```

   f) immediately after the line
   ```text
   | `pilgrimage_price_caps` | **AUDITED** | ADVERSARIAL | `SPEC-365-finance-gates-price-caps-statements-and-instalments` | — | `215_pilgrimage_price_cap_at_quotation_test.sql` (37 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves only a `MANAGE_TENANT_SETTINGS` holder (with MFA where the role needs it) writes a cap, another tenant neither reads nor writes one, there is no client delete, and every hajj or umrah quotation line above the lowest active cap in its currency and window is refused on every door. Born with the table (`20261219110000`), in the contract that adds it. |
   ```
   insert
   ```text
   | `pilgrimage_season_places` | **AUDITED** | ADVERSARIAL | `SPEC-382-packages-group-links-and-season-places` | — | `243_pilgrimage_season_places_test.sql` (51 assertions; AUTH, TENANT, DOOR, STATE, INPUT, REPLAY, BUSINESS, PRIVILEGE declared) proves that only a MANAGE_TENANT_SETTINGS holder adds a number or switches one off, that a number is never typed over or deleted, that another company sees none, and what the board counts. Born with the table (`20261227200000`). | — |
   ```

   g) immediately after the line
   ```text
   | `totp_enrollments` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-259-a-totp-enrollment-record-decides-nothing` | IDENT-3, OTP-2, AUTH-1 | `151_a_totp_enrollment_record_decides_nothing_test.sql` proves that this record decides nothing. An `owner`, a canon-28 high-risk role, plants two active enrollments of its own, one backdated to 2001, and still fails step-up at `aal1`, where `app.authorize` refuses it for want of MFA and not of permission; with every own enrollment revoked it still passes at `aal2`, because `app.mfa_satisfied()` reads only `app.requires_mfa()` and the JWT `aal` claim (AUTH-1: Supabase Auth is the sole factor store). Another human's enrollment is invisible and cannot be revoked, backdated or taken over; DELETE has no grant and `anon` has none at all. Assertion 12 is a catalog tripwire naming each `app` or `public` function whose `prosrc` names the table, each view, each other table's policy and each trigger on it, today none: an installed `app.mfa_satisfied` that also accepts an active row lets the plant pass step-up at `aal1` and is named by it, and the gate is restored byte for byte. It does not see application, Edge Function or n8n code, a `BEGIN ATOMIC` body, a materialized view or a name assembled at run time. Mutants M1-M6 (a reader view, a trigger, another table's policy, DELETE granted, `anon` admitted, `owner_only` opened) are each killed. `AUDITED-OPEN` because the self-written record (planted, backdated, two active, active while revoked: IDENT-3) is benign only while nothing reads it, and AUTH-1's retirement stays owed on its own trigger, which the tripwire now makes executable for database readers; the test replaces none of the retirement. Four Supabase Auth MFA concerns sit outside this table, UNPROVEN, in SPEC-259's Business Reason, for AUTH-1's client-facing-build trigger: no per-factor failure limit, no used-code record, a first factor enrollable at `aal1`, and `aal2` outliving an unenroll. Swept and classified as non-defects: the table holds no secret, and `auth.mfa_factors` is readable by neither `authenticated` nor `anon`; canon 20's TOTP-for-high-risk-roles rule is enforced through `aal`, as ADR-0017 and canon 34 direct; `app.requires_mfa()` names exactly canon 28's four TOTP roles; canon 29's one-active cardinality describes this inert record; TOTP events are Supabase Auth's (ADMIN-3); `service_role`'s privileges are the platform's (PAR-5) |
   ```
   insert
   ```text
   | `trip_links` | **AUDITED** | ADVERSARIAL | `SPEC-382-packages-group-links-and-season-places` | — | `240_customer_trip_link_test.sql` (99 assertions; AUTH, TENANT, DOOR, STATE, INPUT, REPLAY, BUSINESS, OBSERVABILITY, PRIVILEGE declared) proves that only the SHA-256 of the code is stored and nobody can read it, that a member without SHARE_TRIP_LINK and another company make and stop no link, and that a signed-out visitor receives a fixed list of fields and nothing from an ended, stopped, cancelled, archived, disabled or switched-off trip. Born with the table (`20261227170000`). | — |
   | `trip_package_lines` | **AUDITED** | ADVERSARIAL | `SPEC-382-packages-group-links-and-season-places` | — | `239_trip_packages_test.sql` (76 assertions; AUTH, TENANT, DOOR, STATE, INPUT, REPLAY, BUSINESS, OBSERVABILITY, PRIVILEGE declared) proves that the lines have no direct write, follow the catalogue, are replaced as a whole, and reach a quotation in their order or not at all. Born with the table (`20261227160000`). | — |
   | `trip_packages` | **AUDITED** | ADVERSARIAL | `SPEC-382-packages-group-links-and-season-places` | — | `239_trip_packages_test.sql` (76 assertions; AUTH, TENANT, DOOR, STATE, INPUT, REPLAY, BUSINESS, OBSERVABILITY, PRIVILEGE declared) proves that a package is written only by `app.save_trip_package` under MANAGE_TENANT_SETTINGS, that a save over a newer one is refused, that two active packages cannot share a name, and that another company reads none. Born with the table (`20261227160000`). | — |
   ```

   The resulting file's Git blob is 53967ef6a066e238eda093bf6eadab661ffa2452.

72. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2027-01-02 (CRM SPEC-382, V1 step 3, under the owner's release order of 2026`; if so record Already Applied when its Git blob is 9e3e440ab90d96e7ecb001dc25626d77fd088331, and otherwise stop and report. Otherwise make exactly this one edit (the execution plan), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2027-01-02 (CRM SPEC-381, V1 step 2, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: every booking says whether the trip is ready, the hotel's two deadlines are reminded, the lead clock follows the branch's hours, and a lead shows its next follow-up. Migrations `20261227080000` to `20261227131000`, guard tests 230 to 234 and 236.)
   ```
   with
   ```text
   Last updated: 2027-01-02 (CRM SPEC-382, V1 step 3, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: the lines of an accepted quotation become booked services in one press, trips that are sold again are saved as packages, a quotation can be copied, a booking prints as an itinerary and a service as a voucher, a customer opens the trip by a private link, and Hajj and Umrah places are counted per season. Migrations `20261227140000` to `20261227200000`, guard tests 237 to 243.)

   Previously: 2027-01-02 (CRM SPEC-381, V1 step 2, under the owner's release order of 2026-12-27 and the standing Gate 2 of 2026-11-30: every booking says whether the trip is ready, the hotel's two deadlines are reminded, the lead clock follows the branch's hours, and a lead shows its next follow-up. Migrations `20261227080000` to `20261227131000`, guard tests 230 to 234 and 236.)
   ```

   The resulting file's Git blob is 9e3e440ab90d96e7ecb001dc25626d77fd088331.

73. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 323 migrations** (latest`; if so record Already Applied when its Git blob is d3c37cb0cb0f7198494133f5b9768b9ea14192d8, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 323 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 316 migrations** (latest `20261227131000`), ledger `2ac90bf5860d1e8054db89f05e076917`. full-function-surface hash `7c97b8e466e95a6da485001374c306dc` (531 functions), structural-surface hash `81a2f1bd774eb5b85a70cf3768a44c0a` (4,022 objects). All ten surfaces match. Ledger read FROM Primary 2027-01-02. **134 client RPCs**. Suite **236 files / 5,749 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 323 migrations** (latest `20261227200000`), ledger `c63c40edce1cc30f1b2e1aa7127252b5`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 316 (`20261227131000`) until SPEC-382 is applied; at that state: full-function-surface hash `7c97b8e466e95a6da485001374c306dc` (531 functions), structural-surface hash `81a2f1bd774eb5b85a70cf3768a44c0a` (4,022 objects). All ten surfaces match. Ledger read FROM Primary 2027-01-02. **142 client RPCs**. Suite **243 files / 6,158 assertions**.
   ```

   The resulting file's Git blob is d3c37cb0cb0f7198494133f5b9768b9ea14192d8.

74. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 99 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 323 migrations, latest `20261227200000`, fingerprint `c63c40edce1cc30f1b2e1aa7127252b5`, 243 files and 6,158 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 316, `20261227131000` and `2ac90bf5860d1e8054db89f05e076917`; the seven versions, the tables `trip_packages`, `trip_package_lines`, `trip_links` and `pilgrimage_season_places`, the column `booking_items.quotation_item_id`, the key `SHARE_TRIP_LINK` and the twenty-three new `app` functions absent; the role `anon` able to run no function in `app`; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `customers`, `customer_contact_methods`, `quotations`, `quotation_items`, `bookings`, `booking_items`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 73. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

75. **Apply the seven exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261227140000`, `20261227150000`, `20261227160000`, `20261227170000`, `20261227180000`, `20261227190000` and `20261227200000`. Afterward verify the seven ledger rows; the four tables with their row rules and grants; the column `booking_items.quotation_item_id` with its keys; the twenty-three new `app` functions and the nine new `public` ones with their grants; the nineteen triggers; the three catalog values; the key `SHARE_TRIP_LINK` and its six role grants; the role `anon` able to run `app.trip_by_link` and `public.trip_by_link` and nothing else that it could not run before; 99 public tables, 82 catalog types, 702 values, 79 permissions and 329 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

76. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 73. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

77. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 75. Set `Last Completed: **SPEC-382: Packages, a trip link for the customer and season places.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] Each line of an accepted quotation enters its booking once. `check: blob supabase/migrations/20261227140000_quotation_lines_into_booking.sql 0a9690c5e00c97ca009a120588f6c04027f4ec1e`
- [x] A changed cost or supplier leaves an entry without an amount. `check: blob supabase/migrations/20261227150000_a_booked_services_cost_and_supplier_leave_a_record.sql eab4b9e4f2fa24a220d109eab9a5a8b326a95e96`
- [x] A saved package fills a draft quotation. `check: blob supabase/migrations/20261227160000_trip_packages.sql 84cf72acd50afe0ca7bec4687339935d91c0dd98`
- [x] A customer opens the trip by a private link that names nobody. `check: blob supabase/migrations/20261227170000_customer_trip_link.sql 29f06ee52e992c3ef4bc91b4f15080f7137e3c86`
- [x] Chosen lines of a quotation become one new draft. `check: blob supabase/migrations/20261227180000_copy_quotation.sql 215003b22627f3e28ecd3d18d6aac641ba14b63d`
- [x] An added phone or e-mail fills the empty field of the customer. `check: blob supabase/migrations/20261227190000_added_contact_reaches_the_customer.sql 470867718fc79a5739c20f2182badf19a742239c`
- [x] The season board compares places with named pilgrims. `check: blob supabase/migrations/20261227200000_pilgrimage_season_places.sql d7e0757e92c592c763e77166c588bbe18a21ec03`
- [x] Test 237 proves the quotation lines. `check: blob supabase/tests/237_quotation_lines_into_booking_test.sql 7215ea3d939d81d7fd0b6ff74fb91db190529a5a`
- [x] Test 238 proves the cost and supplier entries. `check: blob supabase/tests/238_booking_item_cost_and_supplier_events_test.sql 05758e53d253cbbd32fe4690cbc73f09abfde8f3`
- [x] Test 239 proves the packages. `check: blob supabase/tests/239_trip_packages_test.sql b26aecbd5ec799a95bc19f56d698d3c77c1e57e3`
- [x] Test 240 proves the trip link and searches it for leaks. `check: blob supabase/tests/240_customer_trip_link_test.sql 6b81b6705a68983738fbc71c9fd3dee13a66d45c`
- [x] Test 241 proves the copy. `check: blob supabase/tests/241_copy_quotation_test.sql 8f26790d33fe8baa53cd585659f928aa110291e7`
- [x] Test 242 proves the added contact. `check: blob supabase/tests/242_added_contact_reaches_the_customer_test.sql 46f308d28e6f87f474f404e3bddd51edf60df449`
- [x] Test 243 proves the season board. `check: blob supabase/tests/243_pilgrimage_season_places_test.sql dee10b6d006e3a189ce6035b874eae22652a03b9`
- [x] Browser tests prove the quotation lines on the booking. `check: blob apps/web/e2e/quotation-lines.spec.ts dbbfedf963c136758d81945eae1c8b41d9b1862f`
- [x] Browser tests prove the packages. `check: blob apps/web/e2e/packages.spec.ts 4f95ea1749a9e448e05e106fecbe57418f730ef9`
- [x] Browser tests prove the trip link without a sign-in. `check: blob apps/web/e2e/trip-link.spec.ts 64081754b0d773d019d60af9139c067473d61c61`
- [x] Browser tests prove the copy. `check: blob apps/web/e2e/copy-quotation.spec.ts 7d1979b8d5b389dcef5da0e31f19de5a3ca85846`
- [x] Browser tests prove the season places. `check: blob apps/web/e2e/seasons.spec.ts 5815f01420898bb2a4f4823ec9e6567ee1da6646`
- [x] The itinerary and voucher carry no price. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/itinerary/page.tsx 84be334539aad1f3554f0d1417eab6cb33d7f7ad`
- [x] Staff see the places of a season beside what is used. `check: blob apps/web/src/app/[locale]/app/bookings/seasons/page.tsx 402af3e7486fe72c2ce13671ce680f6f2d8f7bbf`
- [x] The customer's trip page needs no sign-in and is listed nowhere. `check: blob apps/web/src/app/[locale]/trip/[code]/page.tsx 74c1d53b83715bc6004bccb3f335a739e6b377c8`
- [x] The services have one order on every paper. `check: blob apps/web/src/components/crm/booking-services.ts 9488f9c42f029a73dcff78b315e51fe2d2b6008e`
- [x] The booking page shows the working links. `check: blob apps/web/src/components/crm/trip-link-section.tsx ede52bcc19e936e65b76f3f577fa422827d78973`
- [x] The form shows a new address once. `check: blob apps/web/src/components/crm/trip-link.tsx eef8b9618ecc3a9bb9c00cb1fc3ed0687b4bbaf5`
- [x] The trip page asks as a signed-out visitor. `check: blob apps/web/src/lib/trip.ts 114d8dd9a598f75816d9cd170fbc7201e8d86d9d`
- [x] A code of another form is never looked up. `check: blob apps/web/src/lib/trip-code.ts df01a1ced99570e0c75572d2de4c8645df1de7a7`
- [x] Unit tests prove the form of a trip code. `check: blob apps/web/src/lib/trip-code.test.ts 6e0135695d3aa319594cc517e11ad1a34f96f3ab`
- [x] The smoke test expects the four new tables and the three new catalog values. `check: blob scripts/verify_database.sql e09117f67a27f5c0c36f718b77db11001a735b0c`
- [x] Test 06 reads past quoted text and into each inner rule. `check: blob supabase/tests/06_rls_initplan_wrapping_test.sql 5fbf892d4dc804278c85b0e55420e8d07dddedd4`
- [x] Test 104 names the function that keeps a confirmed list. `check: blob supabase/tests/104_booking_item_passenger_manifest_surface_test.sql 91e6150fe93dee7664e582790282bee10ac8359b`
- [x] Test 10 counts one more table. `check: blob supabase/tests/10_grant_model_test.sql b677b94dc829b2c77b70957e957ea0a32714420a`
- [x] Test 53 pins the public functions. `check: blob supabase/tests/53_api_surface_test.sql eca69552bfbc49c215fb66eeda5af1e00f585918`
- [x] Test 102 counts the new tables. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql c8bc71194ffc47e0c9e0c357b3690e12068f3e3b`
- [x] Test 105 names the one new key. `check: blob supabase/tests/105_booking_item_service_door_test.sql 9fa1094538bc972908d8e023c29ee1cef06ccf93`
- [x] Test 187 names the new table and three emitted events. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e`
- [x] Test 195 reaches the new functions. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql 6320cbdfe21dd8e1b72c68955ff46386e941f2ef`
- [x] Test 196 reaches each new refusal. `check: blob supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql 37141f110089d4b3b0b3783aeebc23b144384417`
- [x] Canon 27 describes the new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md c8b7b711d1373d0320d3dd46d9d84044b7a37ee2`
- [x] Canon 28 describes the new right. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md f51d6836d37b1114ca1b03e9361faa9f78075788`
- [x] Canon 31 describes the new tables. `check: blob _ORVION_CANONICAL/31_schema_draft.md 791f98ae890dde2bfa89c6ebbba188073b33f919`
- [x] The local test company has the data of this step. `check: blob apps/web/scripts/local-fixture.mjs fe75403f8a9d4e0a2470684de74dbe25715f54e3`
- [x] The generated types match the database. `check: blob apps/web/src/lib/database.types.ts 04c38c098b747bc04a2562aa5b71a424f19c4a3d`
- [x] The record reads include packages, links and places. `check: blob apps/web/src/lib/crm.ts e3df8022559a44ce32f3589df060ee5fa230f5ac`
- [x] The new forms are parsed strictly. `check: blob apps/web/src/lib/crm-forms.ts 2a89def9b24a7886dd79a31748dcefaa477d088f`
- [x] Unit tests prove the new form parsers. `check: blob apps/web/src/lib/crm-forms.test.ts 4f9b026f96020cf2c5875585d32715f249aabc1d`
- [x] One rule picks the phone for WhatsApp. `check: blob apps/web/src/lib/whatsapp.ts 5285bc813d435d68a1938ee088fad19aa09c7165`
- [x] Unit tests prove the phone rule. `check: blob apps/web/src/lib/whatsapp.test.ts 2abde7f03b8cfa9577f17f8a7d858eb38864b2d8`
- [x] The new record actions run as the signed-in person. `check: blob apps/web/src/app/actions/crm.ts e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402`
- [x] Packages and places are saved as the signed-in person. `check: blob apps/web/src/app/actions/settings.ts 38a0389d36af96db13fd4ca08ffad1642200db64`
- [x] The agenda uses the same phone rule. `check: blob apps/web/src/components/crm/agenda-list.tsx b3070f320b631a0888fd60abaca6fbf4bb94b2df`
- [x] The letterhead heads the itinerary. `check: blob apps/web/src/components/crm/letterhead.tsx 738a75595f5179f3ae15e78779f1389639071d82`
- [x] The settings hold packages and season places. `check: blob apps/web/src/components/crm/settings-forms.tsx 66c78bae904d6acecb7eb013429b3a7e7e7ecc47`
- [x] The record forms copy, fill and price. `check: blob apps/web/src/components/crm/write-forms.tsx 5ab45623c7debb5733b4e133a3692e01f33821fa`
- [x] The booking page takes the lines and shows the link. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 54f3cab0182c811e08315a363e1ba27d153d61c3`
- [x] The bookings page links to the season places. `check: blob apps/web/src/app/[locale]/app/bookings/page.tsx d638f397640a2428faa7bdffff0908ed6c1aa8f8`
- [x] The customer page uses the same phone rule. `check: blob apps/web/src/app/[locale]/app/customers/[id]/page.tsx d19e11d0c336566b14aa940ad70363357c7a25cf`
- [x] The lead page uses the same phone rule. `check: blob apps/web/src/app/[locale]/app/leads/[id]/page.tsx 0eee55bf5abbe8cb1537e1826d8edd6645302a10`
- [x] The quotation page takes a package and offers a copy. `check: blob apps/web/src/app/[locale]/app/quotations/[id]/page.tsx 36ad4470e1144e440245b0eeeb96347595db11d3`
- [x] A new quotation starts from an earlier one. `check: blob apps/web/src/app/[locale]/app/quotations/new/page.tsx f242f33484dd273c881db5ad553475562b9e02c8`
- [x] The segment page uses the same phone rule. `check: blob apps/web/src/app/[locale]/app/segments/[id]/page.tsx 7967b9639f227e3ed9d8c2906295e021a193fd5e`
- [x] The settings page lists the packages. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 34013cc6d0103d55f60dd9315df8cf458695bbe5`
- [x] Every new screen text exists in English. `check: blob apps/web/messages/en.json 64a97df954bcf3fd853e8e1554834f8ef420eb42`
- [x] Every new screen text exists in Arabic. `check: blob apps/web/messages/ar.json 1889152e8567c1170a3d5d5d686ea74b23a5b48f`
- [x] Browser tests prove the itinerary carries no price. `check: blob apps/web/e2e/bookings.spec.ts c8b6efa9ef98a8bc14e5106669000bf0917f2cce`
- [x] A copy whose answer is lost is made once. `check: blob apps/web/e2e/lost-answer.spec.ts 5898b2855f5b36b040f2a6f9e45eb83e8fc484d6`
- [x] The shared browser test data is bound. `check: blob apps/web/e2e/fixtures.ts a13d39ca57acab1e583811ab9e92e22878a4d9f6`
- [x] The staff browser helper is bound. `check: blob apps/web/e2e/staff.ts 67756999c8032e431545203f7332faa03fd9be96`
- [x] The API contract names the new functions. `check: blob reports/master/MASTER_API_CONTRACT.md 58a4680f2c6a7cfbade66a960821029c3c39e85a`
- [x] The gap register records what this change closes. `check: blob reports/master/MASTER_GAP_REGISTER.md 5053d0228e2721320d82531a8f41894f1063afb2`
- [x] The surface disposition names the changed surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 53967ef6a066e238eda093bf6eadab661ffa2452`
- [x] The execution plan records this change. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 9e3e440ab90d96e7ecb001dc25626d77fd088331`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The root package manifest is unchanged. `check: same package.json @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The root lockfile is unchanged. `check: same package-lock.json @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @882516a5589604ee8d5c0267cc6cd6abe52bf381`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **243 files / 6,158 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2027-01-02 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 882516a5589604ee8d5c0267cc6cd6abe52bf381 and every source anchor matched there; Draft allocated as be5155f and approved as b598d3a with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261227140000_quotation_lines_into_booking.sql` edited exactly as the step states; blob 0a9690c5e00c97ca009a120588f6c04027f4ec1e (262 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261227150000_a_booked_services_cost_and_supplier_leave_a_record.sql` edited exactly as the step states; blob eab4b9e4f2fa24a220d109eab9a5a8b326a95e96 (77 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261227160000_trip_packages.sql` edited exactly as the step states; blob 84cf72acd50afe0ca7bec4687339935d91c0dd98 (309 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/migrations/20261227170000_customer_trip_link.sql` edited exactly as the step states; blob 29f06ee52e992c3ef4bc91b4f15080f7137e3c86 (520 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/migrations/20261227180000_copy_quotation.sql` edited exactly as the step states; blob 215003b22627f3e28ecd3d18d6aac641ba14b63d (160 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/migrations/20261227190000_added_contact_reaches_the_customer.sql` edited exactly as the step states; blob 470867718fc79a5739c20f2182badf19a742239c (29 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/migrations/20261227200000_pilgrimage_season_places.sql` edited exactly as the step states; blob d7e0757e92c592c763e77166c588bbe18a21ec03 (243 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/237_quotation_lines_into_booking_test.sql` edited exactly as the step states; blob 7215ea3d939d81d7fd0b6ff74fb91db190529a5a (236 insertions, 0 deletions (created)).
- Step 10 Applied: `supabase/tests/238_booking_item_cost_and_supplier_events_test.sql` edited exactly as the step states; blob 05758e53d253cbbd32fe4690cbc73f09abfde8f3 (165 insertions, 0 deletions (created)).
- Step 11 Applied: `supabase/tests/239_trip_packages_test.sql` edited exactly as the step states; blob b26aecbd5ec799a95bc19f56d698d3c77c1e57e3 (238 insertions, 0 deletions (created)).
- Step 12 Applied: `supabase/tests/240_customer_trip_link_test.sql` edited exactly as the step states; blob 6b81b6705a68983738fbc71c9fd3dee13a66d45c (371 insertions, 0 deletions (created)).
- Step 13 Applied: `supabase/tests/241_copy_quotation_test.sql` edited exactly as the step states; blob 8f26790d33fe8baa53cd585659f928aa110291e7 (150 insertions, 0 deletions (created)).
- Step 14 Applied: `supabase/tests/242_added_contact_reaches_the_customer_test.sql` edited exactly as the step states; blob 46f308d28e6f87f474f404e3bddd51edf60df449 (102 insertions, 0 deletions (created)).
- Step 15 Applied: `supabase/tests/243_pilgrimage_season_places_test.sql` edited exactly as the step states; blob dee10b6d006e3a189ce6035b874eae22652a03b9 (286 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/e2e/quotation-lines.spec.ts` edited exactly as the step states; blob dbbfedf963c136758d81945eae1c8b41d9b1862f (244 insertions, 0 deletions (created)).
- Step 17 Applied: `apps/web/e2e/packages.spec.ts` edited exactly as the step states; blob 4f95ea1749a9e448e05e106fecbe57418f730ef9 (268 insertions, 0 deletions (created)).
- Step 18 Applied: `apps/web/e2e/trip-link.spec.ts` edited exactly as the step states; blob 64081754b0d773d019d60af9139c067473d61c61 (173 insertions, 0 deletions (created)).
- Step 19 Applied: `apps/web/e2e/copy-quotation.spec.ts` edited exactly as the step states; blob 7d1979b8d5b389dcef5da0e31f19de5a3ca85846 (183 insertions, 0 deletions (created)).
- Step 20 Applied: `apps/web/e2e/seasons.spec.ts` edited exactly as the step states; blob 5815f01420898bb2a4f4823ec9e6567ee1da6646 (144 insertions, 0 deletions (created)).
- Step 21 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/itinerary/page.tsx` edited exactly as the step states; blob 84be334539aad1f3554f0d1417eab6cb33d7f7ad (143 insertions, 0 deletions (created)).
- Step 22 Applied: `apps/web/src/app/[locale]/app/bookings/seasons/page.tsx` edited exactly as the step states; blob 402af3e7486fe72c2ce13671ce680f6f2d8f7bbf (119 insertions, 0 deletions (created)).
- Step 23 Applied: `apps/web/src/app/[locale]/trip/[code]/page.tsx` edited exactly as the step states; blob 74c1d53b83715bc6004bccb3f335a739e6b377c8 (134 insertions, 0 deletions (created)).
- Step 24 Applied: `apps/web/src/components/crm/booking-services.ts` edited exactly as the step states; blob 9488f9c42f029a73dcff78b315e51fe2d2b6008e (23 insertions, 0 deletions (created)).
- Step 25 Applied: `apps/web/src/components/crm/trip-link-section.tsx` edited exactly as the step states; blob ede52bcc19e936e65b76f3f577fa422827d78973 (39 insertions, 0 deletions (created)).
- Step 26 Applied: `apps/web/src/components/crm/trip-link.tsx` edited exactly as the step states; blob eef8b9618ecc3a9bb9c00cb1fc3ed0687b4bbaf5 (103 insertions, 0 deletions (created)).
- Step 27 Applied: `apps/web/src/lib/trip.ts` edited exactly as the step states; blob 114d8dd9a598f75816d9cd170fbc7201e8d86d9d (36 insertions, 0 deletions (created)).
- Step 28 Applied: `apps/web/src/lib/trip-code.ts` edited exactly as the step states; blob df01a1ced99570e0c75572d2de4c8645df1de7a7 (8 insertions, 0 deletions (created)).
- Step 29 Applied: `apps/web/src/lib/trip-code.test.ts` edited exactly as the step states; blob 6e0135695d3aa319594cc517e11ad1a34f96f3ab (21 insertions, 0 deletions (created)).
- Step 30 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob e09117f67a27f5c0c36f718b77db11001a735b0c (8 insertions, 4 deletions).
- Step 31 Applied: `supabase/tests/06_rls_initplan_wrapping_test.sql` edited exactly as the step states; blob 5fbf892d4dc804278c85b0e55420e8d07dddedd4 (14 insertions, 7 deletions).
- Step 32 Applied: `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` edited exactly as the step states; blob 91e6150fe93dee7664e582790282bee10ac8359b (10 insertions, 5 deletions).
- Step 33 Applied: `supabase/tests/10_grant_model_test.sql` edited exactly as the step states; blob b677b94dc829b2c77b70957e957ea0a32714420a (11 insertions, 4 deletions).
- Step 34 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob eca69552bfbc49c215fb66eeda5af1e00f585918 (37 insertions, 5 deletions).
- Step 35 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob c8bc71194ffc47e0c9e0c357b3690e12068f3e3b (2 insertions, 2 deletions).
- Step 36 Applied: `supabase/tests/105_booking_item_service_door_test.sql` edited exactly as the step states; blob 9fa1094538bc972908d8e023c29ee1cef06ccf93 (8 insertions, 6 deletions).
- Step 37 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 3ac288fa3d4a4508c919f3a5bc2fff69db6c7c7e (7 insertions, 7 deletions).
- Step 38 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob 6320cbdfe21dd8e1b72c68955ff46386e941f2ef (8 insertions, 1 deletions).
- Step 39 Applied: `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` edited exactly as the step states; blob 37141f110089d4b3b0b3783aeebc23b144384417 (17 insertions, 1 deletions).
- Step 40 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob c8b7b711d1373d0320d3dd46d9d84044b7a37ee2 (24 insertions, 0 deletions).
- Step 41 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob f51d6836d37b1114ca1b03e9361faa9f78075788 (4 insertions, 0 deletions).
- Step 42 Applied: `_ORVION_CANONICAL/31_schema_draft.md` edited exactly as the step states; blob 791f98ae890dde2bfa89c6ebbba188073b33f919 (100 insertions, 0 deletions).
- Step 43 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob fe75403f8a9d4e0a2470684de74dbe25715f54e3 (12 insertions, 4 deletions).
- Step 44 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 04c38c098b747bc04a2562aa5b71a424f19c4a3d (154 insertions, 3 deletions).
- Step 45 Applied: `apps/web/src/lib/crm.ts` edited exactly as the step states; blob e3df8022559a44ce32f3589df060ee5fa230f5ac (97 insertions, 4 deletions).
- Step 46 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 2a89def9b24a7886dd79a31748dcefaa477d088f (142 insertions, 5 deletions).
- Step 47 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob 4f9b026f96020cf2c5875585d32715f249aabc1d (243 insertions, 2 deletions).
- Step 48 Applied: `apps/web/src/lib/whatsapp.ts` edited exactly as the step states; blob 5285bc813d435d68a1938ee088fad19aa09c7165 (23 insertions, 3 deletions).
- Step 49 Applied: `apps/web/src/lib/whatsapp.test.ts` edited exactly as the step states; blob 2abde7f03b8cfa9577f17f8a7d858eb38864b2d8 (17 insertions, 2 deletions).
- Step 50 Applied: `apps/web/src/app/actions/crm.ts` edited exactly as the step states; blob e4eabc8a3662f92adaf5221ae81c3e4ae7ef7402 (111 insertions, 8 deletions).
- Step 51 Applied: `apps/web/src/app/actions/settings.ts` edited exactly as the step states; blob 38a0389d36af96db13fd4ca08ffad1642200db64 (78 insertions, 2 deletions).
- Step 52 Applied: `apps/web/src/components/crm/agenda-list.tsx` edited exactly as the step states; blob b3070f320b631a0888fd60abaca6fbf4bb94b2df (3 insertions, 2 deletions).
- Step 53 Applied: `apps/web/src/components/crm/letterhead.tsx` edited exactly as the step states; blob 738a75595f5179f3ae15e78779f1389639071d82 (2 insertions, 2 deletions).
- Step 54 Applied: `apps/web/src/components/crm/settings-forms.tsx` edited exactly as the step states; blob 66c78bae904d6acecb7eb013429b3a7e7e7ecc47 (186 insertions, 18 deletions).
- Step 55 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 5ab45623c7debb5733b4e133a3692e01f33821fa (230 insertions, 2 deletions).
- Step 56 Applied: `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` edited exactly as the step states; blob 54f3cab0182c811e08315a363e1ba27d153d61c3 (64 insertions, 24 deletions).
- Step 57 Applied: `apps/web/src/app/[locale]/app/bookings/page.tsx` edited exactly as the step states; blob d638f397640a2428faa7bdffff0908ed6c1aa8f8 (9 insertions, 1 deletions).
- Step 58 Applied: `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` edited exactly as the step states; blob d19e11d0c336566b14aa940ad70363357c7a25cf (3 insertions, 4 deletions).
- Step 59 Applied: `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` edited exactly as the step states; blob 0eee55bf5abbe8cb1537e1826d8edd6645302a10 (4 insertions, 2 deletions).
- Step 60 Applied: `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` edited exactly as the step states; blob 36ad4470e1144e440245b0eeeb96347595db11d3 (31 insertions, 6 deletions).
- Step 61 Applied: `apps/web/src/app/[locale]/app/quotations/new/page.tsx` edited exactly as the step states; blob f242f33484dd273c881db5ad553475562b9e02c8 (35 insertions, 6 deletions).
- Step 62 Applied: `apps/web/src/app/[locale]/app/segments/[id]/page.tsx` edited exactly as the step states; blob 7967b9639f227e3ed9d8c2906295e021a193fd5e (3 insertions, 2 deletions).
- Step 63 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 34013cc6d0103d55f60dd9315df8cf458695bbe5 (66 insertions, 5 deletions).
- Step 64 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 64a97df954bcf3fd853e8e1554834f8ef420eb42 (112 insertions, 2 deletions).
- Step 65 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 1889152e8567c1170a3d5d5d686ea74b23a5b48f (112 insertions, 2 deletions).
- Step 66 Applied: `apps/web/e2e/bookings.spec.ts` edited exactly as the step states; blob c8b6efa9ef98a8bc14e5106669000bf0917f2cce (121 insertions, 0 deletions).
- Step 67 Applied: `apps/web/e2e/lost-answer.spec.ts` edited exactly as the step states; blob 5898b2855f5b36b040f2a6f9e45eb83e8fc484d6 (23 insertions, 0 deletions).
- Step 68 Applied: `apps/web/e2e/fixtures.ts` edited exactly as the step states; blob a13d39ca57acab1e583811ab9e92e22878a4d9f6 (4 insertions, 0 deletions).
- Step 69 Applied: `apps/web/e2e/staff.ts` edited exactly as the step states; blob 67756999c8032e431545203f7332faa03fd9be96 (1 insertions, 1 deletions).
- Step 70 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 58a4680f2c6a7cfbade66a960821029c3c39e85a (12 insertions, 1 deletions).
- Step 71 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 5053d0228e2721320d82531a8f41894f1063afb2 (5 insertions, 1 deletions).
- Step 72 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 53967ef6a066e238eda093bf6eadab661ffa2452 (11 insertions, 5 deletions).
- Step 73 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 9e3e440ab90d96e7ecb001dc25626d77fd088331 (3 insertions, 1 deletions).
- Step 74 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 73, pre-deploy Live state, blob d3c37cb0cb0f7198494133f5b9768b9ea14192d8); Draft Step 76 then replaced that Live state with the verified 323 state, committed blob a72c7ad41a35e7f2e77d848900be49acc5c89b4c (1 insertions, 1 deletions against the Approve commit).
- Draft Step 74 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 243 files / 6158 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 99 tables and 82/702 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec382/runtime/original-readiness.log, SHA-256 6eb74357221b69851743d6e431ec70770be27b4c873b0668ad6c957ebd27e151); local ledger 323 / 20261227200000 / c63c40edce1cc30f1b2e1aa7127252b5, migration blobs and the generated API contract PASS (original-step74-local-full.log, SHA-256 0ad7eb6077dea2353475b599df016f55b46d3a0099e2043c39380e62e4b149e6; consistency reported only RECOVER-1); local parity 323 recorded (original-local-parity-323.log, local-target-facts-323.json); Primary read-only preflight 316 / 20261227131000 / 2ac90bf5860d1e8054db89f05e076917, the seven targets absent, MATCH (primary-preflight-step74.log, SHA-256 c76e5f036c6fe8cacc78645faaea206e92383f5e6596fbc02b262ceada97252d).
- Draft Step 75 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-382-DELEGATED.md, SHA-256 c9d4c24df9e5d88679406d3b6cc10b77d1c9114d7bf6486cf1ec09e378467c64; not repeated), the seven migrations 20261227140000, 20261227150000, 20261227160000, 20261227170000, 20261227180000, 20261227190000, 20261227200000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (7/7 MATCH, gate2-transcription-md5.log, SHA-256 8d00686183b007cb77c70ae7de16325d7654958f4e4b047ad3225ebc552f639b); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 2a640bae67f86e552c07b7112ee085574149dbbf8ecde4a2031cd0434f7659a1), guards passed; post-deploy ledger 323 / 20261227200000 / c63c40edce1cc30f1b2e1aa7127252b5, the target facts equal local-target-facts-323.json in every field but read time, rows and the named hosted default right, and all ten ACL parity surfaces plus combined 9e7cfc90ac3d0338f527acf065d4fb61 (4173) and functions b3569951235b1d6b70244b2a1fd08f78 (563) equal the local 323 state (original-primary-postdeploy-read.log, SHA-256 091ec9b35ab49892db575e9997b5411531c2cf2f810e8e47a0e73f8228d7c24d). Founder Secondary untouched.
- Draft Step 76 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 323-entry ledger read from Primary at 2027-01-02T07:12:59.019866Z at the Approve commit (fingerprint c63c40edce1cc30f1b2e1aa7127252b5), function surface b3569951235b1d6b70244b2a1fd08f78 (563) and structural surface 9e7cfc90ac3d0338f527acf065d4fb61 (4173) with all ten section hashes, blob 47f2e17b821868a4dd183b3829ac022665b22779 (17 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 243 / 6158; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step76.log, SHA-256 d409a987457538a4fd6110c86f4cebe72ca641179e0713eddf7a8396b51af64a); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2027-01-02 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-382 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2027-01-02-staged-release.md (SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5). Exact Draft SHA-256 A3CCF89D9E5B64E86BC7CB4D952307407856F7C26DC0D33632CFEBD4D6B7DAD5, Git blob 67811efdf1f2d33a0bb6860e4deb2ab7708737d4, baseline 882516a5589604ee8d5c0267cc6cd6abe52bf381. Not typed by the owner. Primary apply needs its own Gate 2 record. Workbench record GATE1-SPEC-382-DELEGATED.md, SHA-256 75220326CDA3C3D986F04F1FA68B4FAF5A336AB392336EFAD3332F7798B50156. Immediately before allocation the hash, the Draft blob 67811efdf1f2d33a0bb6860e4deb2ab7708737d4, all 45 source anchors, the baseline HEAD 882516a5589604ee8d5c0267cc6cd6abe52bf381 against refreshed origin/main 882516a5589604ee8d5c0267cc6cd6abe52bf381 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as be5155f. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft A3CCF89D9E5B64E86BC7CB4D952307407856F7C26DC0D33632CFEBD4D6B7DAD5, allocated blob 67811efdf1f2d33a0bb6860e4deb2ab7708737d4, the 73 literal outputs (seven migrations: quotation lines into a booking, a record of a changed cost or supplier, trip packages, the customer trip link, the copy of a quotation, an added contact that reaches the customer, season places; seven new pgTAP tests and the updated ones; the database smoke count; the web app pages, actions, messages, unit tests and browser tests; the regenerated database types and generated API contract; the canon texts and master registers; and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 9 unchanged files and the declared scope verified; the seven migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guard suites (four guard self-tests and the readiness self-test), the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db216 (database id 7726107891609329696) from a clean clone at 2d7035d8fc36c71646598a9ce9b59b5989c69d8f, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 323 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt c4648729777ec521337e440ce35d7da498e42928968451b477d4874eda875e93, finishHead 2d7035d8fc36c71646598a9ce9b59b5989c69d8f, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt c4648729777ec521337e440ce35d7da498e42928968451b477d4874eda875e93 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the native Review is a self-review; the independent check is the one recorded under Pass 2.

## Notes

Baseline: 882516a5589604ee8d5c0267cc6cd6abe52bf381 (SPEC-381 Complete and released; CRM main at 882516a).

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

The decisions are Workbench `data/records/batch6/fe4/spec382/DECISION-SPEC-382.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec382/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `scripts/verify_database.sql` | `3e473cf1a991d1a2b414cba02d4927ead6fb403d` |
| `supabase/tests/06_rls_initplan_wrapping_test.sql` | `ab363c998c78306e21996cb5373365095c79f53b` |
| `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` | `ee1c78e31ae67c8df26f2a1c166195dd7c06881c` |
| `supabase/tests/10_grant_model_test.sql` | `b4ea847325ffc0dac92a1eb07750bbf68f36898b` |
| `supabase/tests/53_api_surface_test.sql` | `feadd89839939089585a9651a295c08ca659aae0` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa` |
| `supabase/tests/105_booking_item_service_door_test.sql` | `3f949f567ada66cbfd6eefd1a377a89f76229128` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `09f0157ca1f6446745b11300e0fe9b3b087b1a1a` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `e54eb986a6c4df897f9738ac818d76804d51cc01` |
| `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` | `06cdc110f0434168555089c6b9307fd23f8a5d84` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `4f6255c0dc8d4ec760ba0f9afe1f0ac58005c4a6` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `a843f236713c4bc2e82e89a119ff02eb95faad10` |
| `_ORVION_CANONICAL/31_schema_draft.md` | `c6be2ef0f3fc5f6f4548a7f90c1a4e3a99ade26c` |
| `apps/web/scripts/local-fixture.mjs` | `8cf1c750d512260e9afd73b6e75cf61f3db45957` |
| `apps/web/src/lib/database.types.ts` | `3139c1ccee9db51e80393e7a65d5c8927d6803ab` |
| `apps/web/src/lib/crm.ts` | `ac1c9a64ef771ca78754f0d16aa5862161dd709c` |
| `apps/web/src/lib/crm-forms.ts` | `89efaaa6f08ee5071cb9257089527b693781f29c` |
| `apps/web/src/lib/crm-forms.test.ts` | `8b8736d4b74ad2047e0990ad16e197d20dd307b4` |
| `apps/web/src/lib/whatsapp.ts` | `57a040e63b1a17ec37db6d6c78b64628682a0ac6` |
| `apps/web/src/lib/whatsapp.test.ts` | `09a37c030982dffc0efd29f8e342a8d82df481e1` |
| `apps/web/src/app/actions/crm.ts` | `0c443ee3e63e90c70190f2485ebb115c3f4928ad` |
| `apps/web/src/app/actions/settings.ts` | `bba843c7821391367c177a858350853e4da7550f` |
| `apps/web/src/components/crm/agenda-list.tsx` | `654f805b21b1784e29727c832c9d9e05653327c4` |
| `apps/web/src/components/crm/letterhead.tsx` | `a6c48f54fef27c9451f3f85efdf88cb10b185c13` |
| `apps/web/src/components/crm/settings-forms.tsx` | `1be05f045e432926946d105582e6dd5c4f08b264` |
| `apps/web/src/components/crm/write-forms.tsx` | `c912a6b918babbbeadb1c3c7c7f8d5d60c0a6749` |
| `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx` | `8bf7999f94603fc32183f03fdca405ab842fcccf` |
| `apps/web/src/app/[locale]/app/bookings/page.tsx` | `43bdc96d47b61ed3edba0265bdf97f0a8d6243b8` |
| `apps/web/src/app/[locale]/app/customers/[id]/page.tsx` | `4bf17911a8e20ee2946fb014aa42593115861da0` |
| `apps/web/src/app/[locale]/app/leads/[id]/page.tsx` | `db254b2a5329a0db88cd96051c6ce275b06c4f63` |
| `apps/web/src/app/[locale]/app/quotations/[id]/page.tsx` | `fb89fe5bf33de68aab14f2cacc6ea273d5cf4007` |
| `apps/web/src/app/[locale]/app/quotations/new/page.tsx` | `db0354cc3357354bc515eb36a04bfaea40314ab8` |
| `apps/web/src/app/[locale]/app/segments/[id]/page.tsx` | `ca0fa5cab4127dc73dc47d0698e212e13532c1c1` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `4626baa9afcf254164cf902d8bd9c7f7a683df4d` |
| `apps/web/messages/en.json` | `0011e72edfcad04af3eeb625f7885da63a7fa230` |
| `apps/web/messages/ar.json` | `3336001211f01d159327451f7faf03c4b7f9a549` |
| `apps/web/e2e/bookings.spec.ts` | `609314331c45ac119fc2ec0aeb918a17c13258f4` |
| `apps/web/e2e/lost-answer.spec.ts` | `6566c8d240968b2510d7be1c2dd13d99607fcf73` |
| `apps/web/e2e/fixtures.ts` | `e59f1265d2ade99e4ed964c863b3413ac321636d` |
| `apps/web/e2e/staff.ts` | `fa649520c13883a71075e12d1f79ca4347b99c7d` |
| `reports/master/MASTER_API_CONTRACT.md` | `6e1bc6f1477c331c77c83667ebbf8b02f7bbc6df` |
| `reports/master/MASTER_GAP_REGISTER.md` | `eb848adcdb7e9e2b831188b6ab57b3b436daf163` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `7e1050cdd493a2eccd6cfe28c6085c402ab283c6` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `550a7deef48e98fe93eb4e5ac1f1f9eba214144d` |
| `_ORVION_CANONICAL/manifest.md` | `2b4dcf54bbc31379b770f007e7420eed2c90540a` |
