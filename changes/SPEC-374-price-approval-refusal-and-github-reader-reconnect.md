# Change Request — SPEC-374

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Carry the outputs of SPEC-373 (implementation f78bbcf4deb3322bb05579e687c375f88bde51b4) to completion; correct the one end-to-end test that stopped the SPEC-373 Finish; tell the person who approves why an outdated request is refused and how to go on; and let the repository's public GitHub reader open a connection again when it never opened.

No migration, database object, grant, policy, type, package or workflow changes, and nothing is written to Primary, hosted, deployed or keyed.

## Business Reason

SPEC-373 made an approval hold only for the price it was asked for. One end-to-end test still expected the old behaviour, that a request made at the old price can be approved after the price changed, so the SPEC-373 Finish failed. The failure also showed a small real defect: the screen gave a general error and not the way out. A contract whose Finish failed cannot be rerun unchanged, so one successor carries its outputs.

The release steps of every contract read the public GitHub API. One of its addresses loses part of the new connections from this workstation, and the reader tried only once, so releases stopped on `PUBLIC_READ:TRANSPORT_UNREADABLE`. The owner asked on 2026-12-23 for a lasting repair. It is a separate part of this contract, it shares no file with the first part, and it uses the same Finish and release.

## Risks

- A test changed after a failure can hide a defect. The old assertion expected exactly what SPEC-373 forbids. The new assertions are stricter: the outdated request is refused with its own message, the request stays pending, the booking item keeps its status and price, and only a fresh request at the new price is approved.
- The message is chosen from the start of the database error text. A later change of that text falls back to the general error, never to an approval: the database decides.
- A reader that repeats requests could hide a real failure or send a request twice. Only a connection that did not open within 3 seconds is opened again. The caller's total limit does not change, a request that reached the server is never repeated, and a refused connection or a wrong certificate still fails at once.
- The outputs of SPEC-373 stay bound by their exact Git blobs in the acceptance criteria. The applied steps must reproduce the `apps/web` tree that was tested, 77ebea4457eaa6f258612a5ed0de6280bd12a67b.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes `changes/SPEC-373-price-bound-approval-own-phone-and-recorded-company-details.md` (Cancelled at ea56db32212327d434d45a4a8751777b3d8ead27) and carries its committed implementation f78bbcf4deb3322bb05579e687c375f88bde51b4 unchanged except the two message files. Its two migrations stay applied to Primary.

Depends on SPEC-372 (Complete and released at 597fef57d0e084971053f22b4f57b3df1851819a). Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-374-price-approval-refusal-and-github-reader-reconnect.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/e2e/stewards.spec.ts`
- `scripts/github_public_read.ps1`
- `scripts/test_github_public_read.ps1`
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

Every file under `supabase/` stays as it is: both SPEC-373 migrations are already applied to Primary. Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `reports/master/MASTER_GAP_REGISTER.md`.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `approval_requests`, `booking_items`, `users`, `tenants` and `events` rows.
- `reports/master/MASTER_API_CONTRACT.md`.
- `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.
- ADR-0020 in `reports/architecture-decision-records.md`.
- `changes/SPEC-373-price-bound-approval-own-phone-and-recorded-company-details.md`: its steps, and why it was Cancelled.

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
- `pwsh -NoProfile -File scripts/test_github_public_read.ps1`

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance

Pass 1 Design: Seven literal steps, each file bound by its exact Git blob, then one read-only check of Primary and one lifecycle step. The other SPEC-373 outputs are already in the baseline ea56db32212327d434d45a4a8751777b3d8ead27 through f78bbcf4deb3322bb05579e687c375f88bde51b4; the acceptance criteria bind each of them by its exact blob, so any drift fails Complete.

Pass 2 Adversarial Review: Running the SPEC-373 Finish again was rejected: its cause lies inside the candidate. Removing the assertion, weakening the database rule and cancelling an outdated request without a person were rejected: each one removes a control or decides for the owner. Resetting the two applied migrations was rejected: they work as designed. For the reader, a hosts-file or DNS change was rejected because it changes the machine and not the cause; a longer limit because a lost connection stays lost; a repeated request because it can hide a server failure. A separate contract for the reader was rejected because it needs a second Finish and release for two files; if this part endangers the first, it leaves for its own contract.

Pass 3 Evidence Refresh: 2026-12-23. In an isolated clone with the exact `apps/web` tree 77ebea4457eaa6f258612a5ed0de6280bd12a67b (repository tree 115fc49cde0734b57a5b44a7bea2b8eed0c2426f), on the local stack in the Web CI form, lint, type check, Vitest (397 passed), Knip and the production build exit 0, and the end-to-end suite passes 312 of 312; the unchanged test fails at both sizes on the same stack. The reader suite passes 103 of 103; against the old reader exactly the four new cases fail; a reader that never reconnects fails 6 cases and one that repeats every failure fails 4. Against the faulty GitHub address the old reader failed 7 of 30 reads and the new reader 0 of 30. All seven files together have the repository tree 84e67dd82036ed2fedda84aa50efef09799b7299. The hosted workflows have not run this tree.

Selected Version: SPEC-374; selected: the SPEC-373 outputs carried with a corrected end-to-end test, a clear refusal of an outdated approval, and a reader that opens an unopened connection again, with no migration, database, grant, policy, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Refusal of an outdated price in `writeError` | Finance review form on the booking page, unit test | WRITE | One new answer; every other error keeps its answer. |
| Message `priceChanged` | English and Arabic screens | WRITE | One new key in each language file; no key is removed. |
| Approval after a price change | `apps/web/e2e/stewards.spec.ts` | WRITE | Refusal, unchanged data, cancel, fresh request and approval, at both sizes. |
| Public GitHub reader | `scripts/check_agent_continuity.ps1`, `scripts/watch_ci.ps1`, `scripts/test_agent_continuity.ps1`, `scripts/test_certification_receipts.ps1` | UNAFFECTED | Same function names, parameters, results, error codes and total limit. |
| Public GitHub reader | `scripts/test_github_public_read.ps1` | WRITE | The 99 earlier cases stay and four are added. |
| SPEC-373 database, type, canon and report outputs | Their consumers listed in `changes/SPEC-373-price-bound-approval-own-phone-and-recorded-company-details.md` | UNAFFECTED | Same blobs as the baseline, bound in the acceptance criteria. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, workflows, database tests and every other script | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency, the guard suites, the public reader suite and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 9 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: the public GitHub reader `scripts/github_public_read.ps1` with its fixture suite `scripts/test_github_public_read.ps1` (99 cases), and the approval rule of SPEC-373 with its end-to-end test.

Added Property: a connection that never opened is opened again inside the caller's one total limit, and no request is ever repeated; the end-to-end test holds the refusal of an outdated price and the way to a fresh approval.

Causal Negative: the old reader fails exactly the four new cases and passes the other 99; the unchanged end-to-end test fails at both sizes on the SPEC-373 database.

Positive Test Design: the first connection stays silent and the second answers: the read succeeds and the fixture counts one request. A fresh approval request at the new price is approved.

Negative Test Design:
- connections that never open are refused at the unchanged total limit;
- a request that reached the server is not repeated when no answer comes;
- a refused connection is not opened again;
- the outdated approval request is refused, stays pending, and the booking item does not change.

Non-Empty Population Obligation: the reader suite reports 103 passed cases, and each new case counts the fixture's connections or requests; the end-to-end test counts pending, approved and cancelled requests.

Mutation Obligation: a reader that never reconnects and a reader that repeats every failure must both make the suite fail.

Post-Implementation Proof Obligation: All of the following must hold:
- the reader suite, the agent continuity suite and the full end-to-end suite pass in the native Finish on the exact candidate;
- the hosted checks pass on the same commit before it is promoted.

## Implementation Steps

1. Check whether `apps/web/src/lib/crm-forms.ts` contains `"priceChanged"`; if so record Already Applied when its Git blob is 0c91b7bfb4b3487fc81d09543f1c51f47bd69dbd, and otherwise stop and report. Otherwise make exactly these two edits (the refusal of an outdated price gets its own answer), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 37)

   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "failed";
   ```

   with

   ```text
   export type WriteError = "invalid" | "denied" | "conflict" | "stale" | "duplicate" | "noHandler" | "noCurrency" | "priceCap" | "needsApproval" | "priceChanged" | "failed";
   ```

   b) replace the lines (baseline line 1489)

   ```text
     if (message.startsWith("execution blocked")) return "needsApproval";
   ```

   with

   ```text
     if (message.startsWith("execution blocked")) return "needsApproval";
     // An approval holds for the price it was asked for (app.guard_approval_request_decision).
     if (message.startsWith("the price has changed since this approval was requested")) return "priceChanged";
   ```

   The resulting file's Git blob is 0c91b7bfb4b3487fc81d09543f1c51f47bd69dbd.

2. Check whether `apps/web/src/lib/crm-forms.test.ts` contains `the price has changed since this approval was requested`; if so record Already Applied when its Git blob is af4deda3149973adb0be329f50303f72daa4d094, and otherwise stop and report. Otherwise make exactly this one edit (the unit test of that answer), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 228)

   ```text
       expect(writeError({ code: "23514", message: "execution blocked: the price is under the company minimum and is not approved" })).toBe("needsApproval");
   ```

   with

   ```text
       expect(writeError({ code: "23514", message: "execution blocked: the price is under the company minimum and is not approved" })).toBe("needsApproval");
       expect(writeError({ code: "23514", message: "the price has changed since this approval was requested: ask for approval again" })).toBe("priceChanged");
   ```

   The resulting file's Git blob is af4deda3149973adb0be329f50303f72daa4d094.

3. Check whether `apps/web/messages/en.json` contains `"priceChanged"`; if so record Already Applied when its Git blob is ed0534dacd09fa9b7e9dae99b88d43007020e8f6, and otherwise stop and report. Otherwise make exactly this one edit (the English text says how to go on), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 620)

   ```text
           "needsApproval": "This service needs finance approval before it can start or be completed. Request the approval first."
   ```

   with

   ```text
           "needsApproval": "This service needs finance approval before it can start or be completed. Request the approval first.",
           "priceChanged": "The price changed after this approval was requested. This request must be cancelled and approval asked for again at the new price."
   ```

   The resulting file's Git blob is ed0534dacd09fa9b7e9dae99b88d43007020e8f6.

4. Check whether `apps/web/messages/ar.json` contains `"priceChanged"`; if so record Already Applied when its Git blob is 952195816957c306409b1f452da834bcf53b6bf6, and otherwise stop and report. Otherwise make exactly this one edit (the Arabic text says how to go on), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 620)

   ```text
           "needsApproval": "تحتاج هذه الخدمة إلى موافقة مالية قبل أن تبدأ أو تكتمل. اطلب الموافقة أولًا."
   ```

   with

   ```text
           "needsApproval": "تحتاج هذه الخدمة إلى موافقة مالية قبل أن تبدأ أو تكتمل. اطلب الموافقة أولًا.",
           "priceChanged": "تغيّر السعر بعد طلب هذه الموافقة. يجب إلغاء هذا الطلب ثم طلب الموافقة من جديد بالسعر الجديد."
   ```

   The resulting file's Git blob is 952195816957c306409b1f452da834bcf53b6bf6.

5. Check whether `apps/web/e2e/stewards.spec.ts` contains `priceChanged`; if so record Already Applied when its Git blob is e0c9b9e59eb42c1ebf29adfced0a666bb98c9635, and otherwise stop and report. Otherwise make exactly this one edit (the outdated request is refused, nothing changes, and a fresh request at the new price is approved), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 234)

   ```text
     await page.reload();
     const review = await unfold(page, B.financeReview, line);
     const approving = await capture(page, () => review.getByRole("button", { name: B.approve }).click());
     for (let i = 0; i < 2; i++) expect((await approving(page.request)).status()).toBeLessThan(400);
     expect(approvals(service, "approved")).toBe(1);
     expect(approvals(service, "pending")).toBe(0);
   ```

   with

   ```text
     // Read again, the request still names the old price: it cannot be approved, and the refusal changes nothing.
     await page.reload();
     const superseded = await unfold(page, B.financeReview, line);
     await superseded.getByRole("button", { name: B.approve }).click();
     await expect(writeError(page)).toHaveText(en.Crm.write.error.priceChanged);
     expect(approvals(service, "pending")).toBe(1);
     expect(approvals(service, "approved")).toBe(0);
     expect(item(service, "finance_approval_status_code")).toBe("pending");
     expect(Number(item(service, "selling_amount"))).toBe(3950);
     // The way out is on the page: cancel the outdated request, ask again at the new price, approve that one.
     await superseded.getByRole("button", { name: B.cancelRequest }).click();
     const again = await unfold(page, B.financeRequest, line);
     expect(approvals(service, "cancelled")).toBe(1);
     await again.getByRole("button", { name: B.financeRequest }).click();
     const review = await unfold(page, B.financeReview, line);
     expect(approvals(service, "pending")).toBe(1);
     const approving = await capture(page, () => review.getByRole("button", { name: B.approve }).click());
     for (let i = 0; i < 2; i++) expect((await approving(page.request)).status()).toBeLessThan(400);
     expect(approvals(service, "approved")).toBe(1);
     expect(approvals(service, "pending")).toBe(0);
     expect(approvals(service, "cancelled")).toBe(1);
   ```

   The resulting file's Git blob is e0c9b9e59eb42c1ebf29adfced0a666bb98c9635.

6. Check whether `scripts/github_public_read.ps1` contains `Test-OrvionConnectTimeout`; if so record Already Applied when its Git blob is 886c3fcb01c3f3453212a9e589e8e879da634324, and otherwise stop and report. Otherwise make exactly these two edits (a connection that never opened is opened again inside the unchanged total limit), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 2)

   ```text
   # No gh, credential discovery, cookies, default credentials, retries, cache or verdicts.
   function Invoke-OrvionPublicHttp([uri]$Uri, [double]$TimeoutSeconds = 20) {
       $handler = [Net.Http.HttpClientHandler]::new()
       $handler.UseDefaultCredentials = $false
   ```

   with

   ```text
   # No gh, credential discovery, cookies, default credentials, cache or verdicts. No request is ever repeated: only a
   # connection that was never established is opened again, inside the caller's one time limit (RFC 8305's idea).
   # True only when no connection was made in time: no request byte left this machine.
   function Test-OrvionConnectTimeout([Exception]$Exception) {
       for ($e = $Exception; $e; $e = $e.InnerException) {
           if ($e -is [TimeoutException] -and $e.Message -like '*ConnectTimeout*') { return $true }
       }
       $false
   }
   function Invoke-OrvionPublicHttp([uri]$Uri, [double]$TimeoutSeconds = 20) {
       $handler = [Net.Http.SocketsHttpHandler]::new()
       $handler.ConnectTimeout = [TimeSpan]::FromSeconds(3)
   ```

   b) replace the lines (baseline line 15)

   ```text
           $response = $client.GetAsync($Uri, [Net.Http.HttpCompletionOption]::ResponseHeadersRead, $cancel.Token).GetAwaiter().GetResult()
   ```

   with

   ```text
           $response = $null
           while (-not $response) {
               try { $response = $client.GetAsync($Uri, [Net.Http.HttpCompletionOption]::ResponseHeadersRead, $cancel.Token).GetAwaiter().GetResult() }
               catch { if ($cancel.IsCancellationRequested -or -not (Test-OrvionConnectTimeout $_.Exception)) { throw } }
           }
   ```

   The resulting file's Git blob is 886c3fcb01c3f3453212a9e589e8e879da634324.

7. Check whether `scripts/test_github_public_read.ps1` contains `a connection that never opened is opened again`; if so record Already Applied when its Git blob is ca67bf71ba1a058ac06cc8ef092482c76247300f, and otherwise stop and report. Otherwise make exactly these two edits (the four cases that prove the reconnect and its limits), each block matched once in the baseline, and change nothing else:

   a) replace the lines (baseline line 12)

   ```text
   using System.Threading; using System.Collections.Concurrent;
   public sealed class OrvionHttpFixture : IDisposable {
    public ConcurrentQueue<string> Replies=new ConcurrentQueue<string>();
    public ConcurrentQueue<string> Requests=new ConcurrentQueue<string>();
    public TcpListener Listener; public Thread Worker; public int Port; volatile bool Done;
   ```

   with

   ```text
   using System.Threading; using System.Collections.Concurrent; using System.Net.Http;
   public sealed class OrvionHttpFixture : IDisposable {
    public ConcurrentQueue<string> Replies=new ConcurrentQueue<string>();
    public ConcurrentQueue<string> Requests=new ConcurrentQueue<string>();
    public TcpListener Listener; public Thread Worker; public int Port; volatile bool Done;
    // A handler whose first stalls connections never complete, as when a network drops the opening packet.
    public int Connects; int Stalls;
    public SocketsHttpHandler Handler(int stalls){Connects=0;Stalls=stalls;var h=new SocketsHttpHandler();h.ConnectCallback=async(ctx,ct)=>{if(Interlocked.Increment(ref Connects)<=Stalls)await System.Threading.Tasks.Task.Delay(Timeout.Infinite,ct);var s=new Socket(SocketType.Stream,ProtocolType.Tcp);try{await s.ConnectAsync(ctx.DnsEndPoint,ct);return (Stream)new NetworkStream(s,true);}catch{s.Dispose();throw;}};return h;}
   ```

   b) replace the lines (baseline line 160)

   ```text
       Check 'real HTTP inaccessible port fails closed' (Refuses {Invoke-OrvionPublicHttp ([uri]"http://127.0.0.1:$port/") 1} 'TRANSPORT_UNREADABLE')
   ```

   with

   ```text
       Check 'real HTTP inaccessible port fails closed' (Refuses {Invoke-OrvionPublicHttp ([uri]"http://127.0.0.1:$port/") 1} 'TRANSPORT_UNREADABLE')
       # A lost connection attempt is made again inside the same limit; a request that may have been sent never is.
       $reconnect=Join-Path $work 'adapter-reconnect.ps1'
       [IO.File]::WriteAllText($reconnect,$original.Replace('[Net.Http.SocketsHttpHandler]::new()','$server.Handler($stalls)'))
       & {
           . $reconnect
           $url=[uri]"http://127.0.0.1:$($server.Port)/reconnect";$clock=[Diagnostics.Stopwatch]::new()
           $stalls=1;$count=$server.Requests.Count;Reply '{"ok":1}';$got=try{Invoke-OrvionPublicHttp $url 10}catch{$null}
           Check 'a connection that never opened is opened again and the request is sent once' ($got.Status-eq200-and$got.Body-eq'{"ok":1}'-and$server.Connects-eq2-and$server.Requests.Count-eq$count+1) "connects=$($server.Connects)"
           $stalls=99;$count=$server.Requests.Count;$clock.Restart();$refused=Refuses {Invoke-OrvionPublicHttp $url 4} 'TRANSPORT_UNREADABLE'
           Check 'connections that never open are refused at the unchanged total limit' ($refused-and$server.Connects-eq2-and$clock.Elapsed.TotalSeconds-lt5.5-and$server.Requests.Count-eq$count) "connects=$($server.Connects) seconds=$($clock.Elapsed.TotalSeconds)"
           $stalls=0;$count=$server.Requests.Count;$server.Replies.Enqueue('garbage')
           Check 'a request that reached the server is never repeated' ((Refuses {Invoke-OrvionPublicHttp $url 5} 'TRANSPORT_UNREADABLE')-and$server.Connects-eq1-and$server.Requests.Count-eq$count+1) "connects=$($server.Connects)"
           Check 'a refused connection is not opened again' ((Refuses {Invoke-OrvionPublicHttp ([uri]"http://127.0.0.1:$port/") 5} 'TRANSPORT_UNREADABLE')-and$server.Connects-eq1) "connects=$($server.Connects)"
       }
   ```

   The resulting file's Git blob is ca67bf71ba1a058ac06cc8ef092482c76247300f.

8. **Confirm that Primary needs nothing.** Read the Primary ledger with the authorized CRM connection: 304 migrations, the latest `20261223100000`, ledger digest `ff13af9eac02750cd9385243637b59ea`, equal to `reports/evidence/primary-ledger-evidence.json`. Send nothing to Primary. Stop and report on any difference.

9. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no Primary write: both migrations are already applied and are only read. Set `Last Completed: **SPEC-374: Price-approval refusal and GitHub reader reconnect.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] The first migration binds an approval to its price and returns the withdrawal to the operator of the item. `check: blob supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql 382171cb8f75f543d2482187da2f69b3f6c4ceb1`
- [x] The second migration adds own phone, the deactivation reason and logged company details. `check: blob supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql d8da433d8b3165359d7569f3417d782780491872`
- [x] Test 228 proves the price-bound approval and the withdrawal. `check: blob supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql 23db30e2b38c99d7ff8222c524863695ee5dd0d8`
- [x] Test 229 proves own phone, the deactivation reason and the company details. `check: blob supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql 35f2bfca610433603185d592677a021de5c99ff8`
- [x] Test 53 lists the two new endpoints. `check: blob supabase/tests/53_api_surface_test.sql 98fd295746cc19861260f4a7c3c14bc474c6855b`
- [x] Test 132 proves the authority over the company row after the narrowed update. `check: blob supabase/tests/132_tenant_row_authority_test.sql 24c5e6cb6b888e9c7e5db1b9f58375d145b0e283`
- [x] Test 195 proves two more refusals without an active tenant. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql 23bb39f290056450b7010a41f6df7d76416c56f4`
- [x] Test 197 prepares the other approval type as its own row. `check: blob supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql f125262ad0d0f573545b4aae8bc075363ce851ba`
- [x] The DATABASE smoke expects 695 catalog values. `check: blob scripts/verify_database.sql 37a2742ba436e1afd2b17d867d62de8b47f472c2`
- [x] Canon 27 defines the two new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md df8bdcdacd07512f27c5b4d6a2aca982858a7a89`
- [x] Canon 28 says who may do the new writes. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md c6ce34297e46de619b85ce21c131ac29767f20f4`
- [x] The English messages label the two new events and explain a refused outdated approval. `check: blob apps/web/messages/en.json ed0534dacd09fa9b7e9dae99b88d43007020e8f6`
- [x] The Arabic messages label the two new events and explain a refused outdated approval. `check: blob apps/web/messages/ar.json 952195816957c306409b1f452da834bcf53b6bf6`
- [x] The activity log knows the company as a record kind. `check: blob apps/web/src/lib/activity.ts 5bfe78122ef9a45f932e703fba16311dc4635cdc`
- [x] The generated types match the migrated schema. `check: blob apps/web/src/lib/database.types.ts 694d65cd16c8a2aee2e95dd090dc3af8b9a45f15`
- [x] The generated API contract lists 129 endpoints. `check: blob reports/master/MASTER_API_CONTRACT.md 7325e5a7e710b1646065dc2a82e13bd583a116d6`
- [x] The gap register records the gaps this contract closes. `check: blob reports/master/MASTER_GAP_REGISTER.md a67dba9a2a2a2be0827437ff3efbffcdf99f5d57`
- [x] The surface disposition covers the changed tables. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 21546f0eed0f94c99b11d8ef2380566d6e48be4a`
- [x] The execution plan carries the dated entry. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 8302ab9517576f748cedd8e9e9ab2311dbe84326`
- [x] Migration CI uses local ports below the range of outgoing connections. `check: blob .github/workflows/migration-ci.yml 51fbf536cf25d6c6050666362d4b0f3a6bebcbbb`
- [x] Web CI uses the same local ports. `check: blob .github/workflows/web-ci.yml 6e08485392759bc6c7543443f07772c1c272ac2d`
- [x] ORVION acceptance uses the same local ports. `check: blob .github/workflows/orvion-acceptance.yml 2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b`
- [x] The refusal of an outdated price has its own answer. `check: blob apps/web/src/lib/crm-forms.ts 0c91b7bfb4b3487fc81d09543f1c51f47bd69dbd`
- [x] The unit test holds that answer. `check: blob apps/web/src/lib/crm-forms.test.ts af4deda3149973adb0be329f50303f72daa4d094`
- [x] The browser test refuses the outdated request, proves nothing changed, and approves a fresh request. `check: blob apps/web/e2e/stewards.spec.ts e0c9b9e59eb42c1ebf29adfced0a666bb98c9635`
- [x] The public reader opens an unopened connection again inside one total limit. `check: blob scripts/github_public_read.ps1 886c3fcb01c3f3453212a9e589e8e879da634324`
- [x] The reader suite holds the four reconnect cases. `check: blob scripts/test_github_public_read.ps1 ca67bf71ba1a058ac06cc8ef092482c76247300f`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The root package manifest is unchanged. `check: same package.json @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The root lockfile is unchanged. `check: same package-lock.json @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @ea56db32212327d434d45a4a8751777b3d8ead27`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **229 files / 5302 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites, the public reader suite and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-23 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was ea56db32212327d434d45a4a8751777b3d8ead27 and every source anchor matched there; Draft allocated as e1b5ea2 and approved as f9add53 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/src/lib/crm-forms.ts` edited exactly as the step states; blob 0c91b7bfb4b3487fc81d09543f1c51f47bd69dbd (3 insertions, 1 deletions).
- Step 3 Applied: `apps/web/src/lib/crm-forms.test.ts` edited exactly as the step states; blob af4deda3149973adb0be329f50303f72daa4d094 (1 insertions, 0 deletions).
- Step 4 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob ed0534dacd09fa9b7e9dae99b88d43007020e8f6 (2 insertions, 1 deletions).
- Step 5 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 952195816957c306409b1f452da834bcf53b6bf6 (2 insertions, 1 deletions).
- Step 6 Applied: `apps/web/e2e/stewards.spec.ts` edited exactly as the step states; blob e0c9b9e59eb42c1ebf29adfced0a666bb98c9635 (15 insertions, 0 deletions).
- Step 7 Applied: `scripts/github_public_read.ps1` edited exactly as the step states; blob 886c3fcb01c3f3453212a9e589e8e879da634324 (16 insertions, 4 deletions).
- Step 8 Applied: `scripts/test_github_public_read.ps1` edited exactly as the step states; blob ca67bf71ba1a058ac06cc8ef092482c76247300f (18 insertions, 1 deletions).
- Step 9 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-23 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-374 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), with the owner words of 2026-12-23: the decision clarification (SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB), the SPEC-373 failure review (SHA-256 805EC2296BCD9D3F846D489F0D58073186D0BE9B2C83948B3EE1165E8314EF78) and the order to fix the GitHub connection drop (SHA-256 403A0CA0CD47E1F6296AEE5CBB2AF7D6D293143A949D0342219031245A33F1F8). Successor of the cancelled SPEC-373. Exact Draft SHA-256 1064C716481CE10ACFA6BB767E7019106594802AFCF1E222CBC289E3764AF9EE, blob 33da9a7ccaad0aa7b587bc9f5ebbd58a84f424ab, baseline ea56db32212327d434d45a4a8751777b3d8ead27. No migration, no Primary write, no Gate 2; the release has its own record. Decided 2026-12-23 22:16 Cairo by Claude main claude-opus-5-6; never typed by the owner. Workbench record GATE1-SPEC-374-DELEGATED.md, SHA-256 1265A056B7C007F3925F4B04D35F185788089D959A18369ED28A73FCFA0BA912. Immediately before allocation the hash, the Draft blob 33da9a7ccaad0aa7b587bc9f5ebbd58a84f424ab, all 7 source anchors, the baseline HEAD ea56db32212327d434d45a4a8751777b3d8ead27 against refreshed origin/main 597fef57d0e084971053f22b4f57b3df1851819a and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as e1b5ea2. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 1064C716481CE10ACFA6BB767E7019106594802AFCF1E222CBC289E3764AF9EE, allocated blob 33da9a7ccaad0aa7b587bc9f5ebbd58a84f424ab, the 7 literal outputs (each Git blob equal to the Draft's), the 9 unchanged files and the declared scope verified; the guards, the reader suite and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite) ran as Additional Verification inside the Finish. This is the second Finish: the first ended exit 1 at verify_api_end_to_end because the kept local database still held fixture companies of an earlier Finish; it certified nothing and its files are preserved. The cause was proven outside this candidate and HEAD did not change. This Finish ran once on a new separate empty local project of the project-local CLI 3.0.0 (orvion_clean_374f, 304 migrations, 0 companies at start), reached through a pass-through container named supabase_db_ORVION; no check or test was changed and nothing was reset or deleted. This original root owns fresh receipt 6edb6624c9d66c90b77adc1fa495f7ce455b7c68296473928910355a0f23bcf1, finishHead 81322903a635fd65740a08e971a6abdf227dafba, profiles CONTROL,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 6edb6624c9d66c90b77adc1fa495f7ce455b7c68296473928910355a0f23bcf1 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: ea56db32212327d434d45a4a8751777b3d8ead27 (the SPEC-373 Cancel, which keeps its implementation f78bbcf4deb3322bb05579e687c375f88bde51b4; origin/main is 597fef57d0e084971053f22b4f57b3df1851819a, SPEC-372 Complete and released).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. No Gate 2 is needed: nothing is written to Primary. This contract grants nothing beyond the following owner's words:

- 2026-12-22 ~01:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377: continue.
- 2026-12-21 ~15:20 to 15:23 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-godaddy-landing-feature-groups-panel.txt`, SHA-256 A6C3102B97844096ECA3902A9EF58AF47F846A19E91B441069418563D302EF5C: control each feature alone and in groups, give a user a whole group or one or two features of it, and a control panel with complete authority over the application.
- 2026-12-21 ~14:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-domain-vercel-landing-pwa-ai-toggles.txt`, SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943: an on and off switch for every individual feature.
- 2026-12-19 ~10:00 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-audit-log.txt`, SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F: a compact log of feature use and user activity.
- 2026-12-19 ~09:45 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-feature-control-panel.txt`, SHA-256 8A1B95318F451BBDE45B25F5C8B2636B7DE9EDC286650A252F96775DCD64FB98: one section of the control panel for all features, with a switch for each feature and each user.
- 2026-12-21 morning, Workbench `data/records/batch6/owner-words/owner-2026-12-21-trust-bypass-governance-own-assessment.txt`, SHA-256 8AECAB1FA87C8C58A7D72C0CB9C574341B38E075E9A9FC8366B84F15D8A65174: the agent may temporarily bypass draining governance and redundant tests on its own assessment, and finish quickly to a high standard.
- 2026-12-19 ~11:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-set-aside-heavy-keep-simple.txt`, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932: set aside a resource-heavy feature and move on; keep everything simple, without complex security or isolation measures.
- 2026-12-19 ~04:16 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-ok-go-ahead.txt`, SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41: go ahead with the Next list ending SPEC-363, then F1, F2 and F3.
- 2026-12-19 ~02:10 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-features-improve-refine.txt`, SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95: more features to improve, enhance and refine.
- 2026-12-19 ~02:05 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features-worth-it.txt`, SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763: add more features as they are worth it, earned and simplified.
- 2026-12-19 ~01:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features.txt`, SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F: the owner likes the proposed features and allows more.
- 2026-12-19 ~00:50 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-features-before-hosted-launch.txt`, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823: add passport and visa reminders, a Hajj and Umrah price cap at quoting, group bookings, supplier statements, a daily cash close per branch, a day agenda, WhatsApp and other features before the hosted launch.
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
- 2026-12-23 about 17:49 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-23-afk-decision-clarification.md`, SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB: the agent may answer open questions itself within the recorded delegation; no new deployment authority.
- 2026-12-23 about 18:05 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-23-spec373-failure-review.md`, SHA-256 805EC2296BCD9D3F846D489F0D58073186D0BE9B2C83948B3EE1165E8314EF78: keep the failed receipts, prove the refusal, the unchanged data and the fresh approval, check the real recovery path, and run the Finish only on the corrected candidate.
- 2026-12-23 about 20:15 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-23-github-connection-drop.txt`, SHA-256 403A0CA0CD47E1F6296AEE5CBB2AF7D6D293143A949D0342219031245A33F1F8: learn why the GitHub connection drops and fix it for good, from community sources, papers and standards.

Numbering: no tracked text at ea56db32212327d434d45a4a8751777b3d8ead27 and no history names SPEC-374 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec374/runtime/`, `data/records/batch6/fe4/spec373/DELEGATED-CANCEL.md`, `data/records/batch6/fe4/spec373/DECISION-SPEC-373.md` and `data/records/batch6/fe4/github-drop/DECISION-2026-12-23.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/src/lib/crm-forms.ts` | `e6ae417764a7a479078257bb3d291563400c57b9` |
| `apps/web/src/lib/crm-forms.test.ts` | `92741496bc79c9bb90b410b122cd9fa2e9548250` |
| `apps/web/messages/en.json` | `46f79725dc34f79b702570b526f1057af05f2789` |
| `apps/web/messages/ar.json` | `3465a49ea053d0e4e6520c6985c113665e955629` |
| `apps/web/e2e/stewards.spec.ts` | `4b73459d4d2df56fed1506cbb6dca91a5fe3e0f4` |
| `scripts/github_public_read.ps1` | `6493a2f5cbf8f65f4e479b0c172e30b1f3521cae` |
| `scripts/test_github_public_read.ps1` | `e7f65ceebfc7f15fb96d4b46150ca0d8d26e6792` |
