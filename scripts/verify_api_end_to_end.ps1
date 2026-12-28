# ORVION -- the employee journey, proven over HTTP (API-1 / Phase B).
#
# WHY THIS EXISTS. The pgTAP suite proves what SQL does. It cannot prove that a travel-agency
# employee holding a JWT can actually do their job, because it never opens a socket -- which is
# exactly how API-1 (the entire `app` schema being unreachable) stayed invisible behind 600 green
# assertions. This script walks the real revenue lifecycle through the real door:
#
#   customer -> lead -> interaction -> task -> quotation -> send -> convert -> booking
#            -> booking item (cost/selling) -> passenger -> document -> invoice -> payment
#            -> receipt -> personal performance (gross profit, commission, company profit)
#
# Every call is POST /rest/v1/rpc/<name> with a real user JWT. No step uses `postgres`, and no step
# uses `service_role` except where a platform action genuinely requires it.
#
# ON THE KEYS. Read from `npx supabase status`; they belong to the local development stack only
# (`iss: supabase-demo`) on 127.0.0.1 -- the values Supabase publishes in its own documentation. No
# production credential is read or required. Never point this at a hosted project.

$ErrorActionPreference = 'Stop'
$pass = 0; $fail = 0
function Check($name, $condition, $detail = '') {
    if ($condition) { $script:pass++; Write-Host "  ok   $name" -ForegroundColor Green }
    else { $script:fail++; Write-Host "  FAIL $name  $detail" -ForegroundColor Red }
}

Write-Host "`n== ORVION employee journey over HTTP ==" -ForegroundColor Cyan

$status = (npx supabase status -o json 2>$null) | ConvertFrom-Json
$API = $status.API_URL
$SERVICE = $status.SERVICE_ROLE_KEY
$ANON = $status.ANON_KEY
$JWT_SECRET = $status.JWT_SECRET
if (-not $API) { throw "local stack is not running" }

function New-UserJwt([string]$sub, [bool]$aal2) {
    $exp = [int](Get-Date -UFormat %s) + 3600
    $aal = if ($aal2) { ',"aal":"aal2"' } else { '' }
    $pay = "{""sub"":""$sub"",""role"":""authenticated"",""aud"":""authenticated"",""exp"":$exp$aal}"
    function B64([byte[]]$b) { [Convert]::ToBase64String($b).TrimEnd('=').Replace('+', '-').Replace('/', '_') }
    $h = B64 ([Text.Encoding]::UTF8.GetBytes('{"alg":"HS256","typ":"JWT"}'))
    $p = B64 ([Text.Encoding]::UTF8.GetBytes($pay))
    $hmac = [System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($JWT_SECRET))
    "$h.$p." + (B64 ($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes("$h.$p"))))
}
function Psql([string]$sql) {
    $sql | docker exec -i supabase_db_ORVION psql -U postgres -d postgres -q -t -A -v ON_ERROR_STOP=1 -f - 2>&1
}
# Every application call goes through this. `$jwt` is a real user token, never the service key.
function Rpc($jwt, $name, $body) {
    Invoke-WebRequest -Uri "$API/rest/v1/rpc/$name" -Method Post -SkipHttpErrorCheck `
        -Headers @{ apikey = $ANON; Authorization = "Bearer $jwt" } `
        -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 6 -Compress)
}
function Get-Rest($jwt, $path) {
    Invoke-WebRequest -Uri "$API/rest/v1/$path" -Method Get -SkipHttpErrorCheck `
        -Headers @{ apikey = $ANON; Authorization = "Bearer $jwt" }
}
# A direct table write over the REST door (SPEC-357 service details are written this way, held by
# their triggers and row level security, not by an RPC).
function Send-Rest($jwt, $method, $path, $body) {
    $req = @{ Uri = "$API/rest/v1/$path"; Method = $method; SkipHttpErrorCheck = $true
        Headers = @{ apikey = $ANON; Authorization = "Bearer $jwt"; Prefer = 'return=representation' } }
    if ($null -ne $body) { $req.ContentType = 'application/json'; $req.Body = ($body | ConvertTo-Json -Depth 6 -Compress) }
    Invoke-WebRequest @req
}
function Val($resp) { if ($resp.StatusCode -lt 300) { ($resp.Content | ConvertFrom-Json) } else { $null } }

$TA = '0a710000-0000-0000-0000-0000000000a0'
$TB = '0a710000-0000-0000-0000-0000000000b0'
$AU_OWNER = '0a710000-0000-0000-0000-0000000000a1'
$AU_EMP = '0a710000-0000-0000-0000-0000000000a2'
$AU_OTHER = '0a710000-0000-0000-0000-0000000000b1'

$existing = (Psql "select count(*) from public.tenants where id in ('$TA','$TB');").Trim()
if ($existing -ne '0') {
    Write-Host "  fixture tenants already present -- run 'npx supabase db reset' first" -ForegroundColor Yellow
    exit 1
}

# ---------------------------------------------------------------------------------------------
# Fixture: one agency with an owner and a frontline employee, plus a second agency whose user is
# the cross-tenant control. Built as postgres because this is establishing the world, not the
# thing under test -- every assertion below runs as a real JWT-bearing user.
# ---------------------------------------------------------------------------------------------
Psql @"
insert into auth.users (id, email) values
  ('$AU_OWNER','owner@journey.test'),('$AU_EMP','emp@journey.test'),('$AU_OTHER','other@journey.test');
insert into public.tenants (id, name, slug, status) values
  ('$TA','Journey Travel','journey-travel','active'), ('$TB','Rival Travel','rival-travel','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
where sp.plan_code='enterprise' and t.id in ('$TA','$TB');
insert into public.branches (id, tenant_id, name, slug) values
  ('0a710000-0000-0000-0000-00000000aa01','$TA','Cairo','journey-cairo'),
  ('0a710000-0000-0000-0000-00000000bb01','$TB','Giza','rival-giza');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('0a710000-0000-0000-0000-00000000aa02','$TA','0a710000-0000-0000-0000-00000000aa01','sales','Sales'),
  ('0a710000-0000-0000-0000-00000000bb02','$TB','0a710000-0000-0000-0000-00000000bb01','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('0a710000-0000-0000-0000-00000000aa03','$TA','Journey Owner','owner@journey.test',true,'$AU_OWNER'),
  ('0a710000-0000-0000-0000-00000000aa04','$TA','Mona Employee','emp@journey.test',true,'$AU_EMP'),
  ('0a710000-0000-0000-0000-00000000bb03','$TB','Rival Owner','other@journey.test',true,'$AU_OTHER');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('$TA','0a710000-0000-0000-0000-00000000aa03','0a710000-0000-0000-0000-00000000aa01','0a710000-0000-0000-0000-00000000aa02',true),
  ('$TA','0a710000-0000-0000-0000-00000000aa04','0a710000-0000-0000-0000-00000000aa01','0a710000-0000-0000-0000-00000000aa02',true),
  ('$TB','0a710000-0000-0000-0000-00000000bb03','0a710000-0000-0000-0000-00000000bb01','0a710000-0000-0000-0000-00000000bb02',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t, v.u, r.id, 'tenant' from (values
  ('$TA'::uuid,'0a710000-0000-0000-0000-00000000aa03'::uuid,'owner'),
  ('$TA'::uuid,'0a710000-0000-0000-0000-00000000aa04'::uuid,'employee'),
  ('$TB'::uuid,'0a710000-0000-0000-0000-00000000bb03'::uuid,'owner')) v(t,u,rc)
join public.roles r on r.code = v.rc;
select 'FIXTURE_OK';
"@ | Out-Null

$jwtOwner = New-UserJwt $AU_OWNER $true
$jwtEmp = New-UserJwt $AU_EMP $false
$jwtOther = New-UserJwt $AU_OTHER $true

# =============================================================================================
# 0. THE DOOR ITSELF. Before API-1 every one of these was a 404.
# =============================================================================================
Write-Host "`n-- the API exists --"
$anonTry = Invoke-WebRequest -Uri "$API/rest/v1/rpc/create_customer" -Method Post -SkipHttpErrorCheck `
    -Headers @{ apikey = $ANON; Authorization = "Bearer $ANON" } -ContentType 'application/json' `
    -Body '{"p_customer_type_code":"person","p_full_name":"Anon"}'
Check "anon is REFUSED by the endpoint (not 404)" ($anonTry.StatusCode -ge 400 -and $anonTry.StatusCode -ne 404) "$($anonTry.StatusCode)"

# =============================================================================================
# 1-4. CUSTOMER -> LEAD -> INTERACTION -> TASK, all as the frontline employee.
# =============================================================================================
Write-Host "`n-- customer and lead --"
$r = Rpc $jwtEmp 'create_customer' @{ p_customer_type_code = 'person'; p_full_name = 'Ahmed Hassan'; p_primary_phone = '+201001234567'; p_primary_email = 'ahmed@example.com' }
Check "employee creates a customer over HTTP" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$customerId = Val $r
# PH8-4 / AUDIT-4: the consent record has exactly one door, this RPC; the table has none.
$r = Rpc $jwtEmp 'record_customer_consent' @{ p_customer_id = $customerId; p_purpose_code = 'ad_user_data'; p_consent_status_code = 'granted'; p_channel_code = 'phone'; p_evidence = 'agreed on the call' }
Check "employee records the customer's ad_user_data consent over HTTP" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$r = Invoke-WebRequest -Uri "$API/rest/v1/customer_consents" -Method Post -SkipHttpErrorCheck `
    -Headers @{ apikey = $ANON; Authorization = "Bearer $jwtEmp" } -ContentType 'application/json' `
    -Body (@{ tenant_id = $TA; customer_id = $customerId; purpose_code = 'ad_user_data'; consent_status_code = 'granted'; channel_code = 'phone' } | ConvertTo-Json -Compress)
Check "...and cannot write one at the table, where its actor and time could be forged" ($r.StatusCode -in 401, 403) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtEmp 'create_lead' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_lead_source_code = 'manual_entry'; p_title = 'Umrah package for 2'; p_customer_id = $customerId; p_expected_value = 40000 }
Check "employee creates a lead" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$leadId = Val $r

# ASSIGNMENT IS SUPERVISORY, and the first run of this script asserted otherwise. The `employee`
# role holds CREATE_LEAD but not ASSIGN_LEAD, and that is correct rather than a gap: the leads policy
# already grants visibility on `owner_user_id`, so a lead its creator can see does not need a
# self-assignment. Deciding who ELSE works a lead is a manager's act. Both halves are asserted.
$r = Rpc $jwtEmp 'assign_lead' @{ p_lead_id = $leadId; p_assignee_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_reason = 'self' }
Check "an employee CANNOT assign a lead -- assignment is supervisory" ($r.StatusCode -eq 403) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtOwner 'assign_lead' @{ p_lead_id = $leadId; p_assignee_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_reason = 'walk-in owner' }
Check "...and the OWNER assigns it to the employee -- the positive control" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtEmp 'record_lead_interaction' @{ p_lead_id = $leadId; p_interaction_type_code = 'phone_call'; p_summary = 'Discussed dates and budget' }
Check "employee records a follow-up interaction" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 5-7. QUOTATION -> PRICING -> SEND.
# =============================================================================================
Write-Host "`n-- quotation --"
$r = Rpc $jwtEmp 'create_quotation' @{ p_customer_id = $customerId; p_currency_code = 'EGP'; p_lead_id = $leadId }
Check "employee creates a quotation" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$quotationId = Val $r

$r = Rpc $jwtEmp 'add_quotation_item' @{ p_quotation_id = $quotationId; p_service_type_code = 'flight_ticket'; p_unit_price = 18000; p_quantity = 2; p_description = 'CAI-JED return' }
Check "employee prices a quotation line" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtEmp 'advance_quotation' @{ p_quotation_id = $quotationId; p_to_status = 'sent'; p_reason = 'emailed to customer' }
Check "employee sends the quotation" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 8-11. BOOKING -> ITEM -> PASSENGER, and the financial lineage.
# =============================================================================================
Write-Host "`n-- booking --"
$r = Rpc $jwtEmp 'create_booking' @{ p_customer_id = $customerId; p_lead_id = $leadId; p_title = 'Umrah Nov'; p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_department_id = '0a710000-0000-0000-0000-00000000aa02' }
Check "employee creates a booking" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$bookingId = Val $r

$r = Rpc $jwtEmp 'create_booking_item' @{ p_booking_id = $bookingId; p_service_type_code = 'flight_ticket'; p_currency_code = 'EGP'; p_cost_amount = 30000; p_selling_amount = 36000 }
Check "employee creates a booking item with cost and selling" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$itemId = Val $r

$r = Rpc $jwtEmp 'create_passenger' @{ p_first_name = 'Ahmed'; p_family_name = 'Hassan'; p_passenger_type_code = 'adult'; p_customer_id = $customerId }
Check "employee registers a passenger" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$paxId = Val $r

$r = Rpc $jwtEmp 'link_passenger_to_booking_item' @{ p_booking_item_id = $itemId; p_passenger_id = $paxId }
Check "the passenger is linked to the booking item" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 12. DOCUMENTS -- the passport, through the endpoint.
# =============================================================================================
Write-Host "`n-- documents --"
$r = Rpc $jwtEmp 'upload_document' @{ p_document_type_code = 'passport'; p_title = 'Ahmed passport'; p_file_name = 'passport.pdf'; p_file_type_code = 'pdf'; p_link_target_type = 'passenger'; p_link_target_id = $paxId }
Check "employee prepares a passenger document (its file: verify_storage_end_to_end)" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 13-15. INVOICE -> PAYMENT -> RECEIPT.
# =============================================================================================
Write-Host "`n-- finance --"
$r = Rpc $jwtOwner 'create_invoice' @{ p_customer_id = $customerId; p_currency_code = 'EGP'; p_total_amount = 36000; p_booking_id = $bookingId }
Check "an invoice is raised" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$invoiceId = Val $r

$r = Rpc $jwtOwner 'issue_invoice' @{ p_invoice_id = $invoiceId; p_reason = 'issued to customer' }
Check "the invoice is issued" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtOwner 'record_payment' @{ p_invoice_id = $invoiceId; p_amount = 36000; p_payment_method_code = 'cash' }
Check "the customer's payment is recorded" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$paymentId = Val $r

$r = Rpc $jwtOwner 'issue_receipt' @{ p_payment_id = $paymentId }
Check "a receipt is issued" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 16-19. THE MONEY. gross = 36000 - 30000 = 6000; commission = 600; company profit = 5400.
#        Read through the employee's OWN report endpoint, as the employee.
# =============================================================================================
Write-Host "`n-- personal performance --"
$r = Get-Rest $jwtEmp "my_sales_performance?select=*"
Check "employee reads their own performance report over HTTP" ($r.StatusCode -eq 200) "$($r.StatusCode) $($r.Content)"
$perf = @(Val $r)
Check "...and it contains exactly their one booking item" ($perf.Count -eq 1) "rows=$($perf.Count)"
if ($perf.Count -eq 1) {
    $row = $perf[0]
    Check "gross profit = selling - cost = 6000" ([decimal]$row.gross_profit -eq 6000) "gross=$($row.gross_profit)"
    Check "commission = 10% of positive gross = 600" ([decimal]$row.employee_commission -eq 600) "commission=$($row.employee_commission)"
    Check "company profit = gross - commission = 5400" ([decimal]$row.company_profit -eq 5400) "company=$($row.company_profit)"
}

# =============================================================================================
# 19a. ADMINISTRATION AND TAGS (SPEC-353). Each new door over HTTP with a real JWT: the holder of
#      the key succeeds and the state really changes; a caller without it, or from another tenant,
#      is refused; and the last active owner cannot be switched off.
# =============================================================================================
Write-Host "`n-- administration and tags --"
$r = Rpc $jwtEmp 'add_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
$custTag = Val $r
Check "the employee tags their customer VIP over HTTP" (($r.StatusCode -eq 200) -and $custTag) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'remove_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
$live = (Psql "select is_active from public.customer_tags where id = '$custTag';").Trim()
Check "...and removes it; the row stays as history, inactive" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

$r = Rpc $jwtEmp 'add_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'repeat' }
$leadTag = Val $r
Check "the assigned handler tags the lead over HTTP" (($r.StatusCode -eq 200) -and $leadTag) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'remove_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'repeat' }
$live = (Psql "select is_active from public.lead_tags where id = '$leadTag';").Trim()
Check "...and removes it" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

$r = Rpc $jwtOther 'add_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
Check "the rival agency's owner cannot tag this agency's customer" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOther 'add_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'vip' }
Check "...nor its lead" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtEmp 'update_branch' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_name = 'Taken Over'; p_branch_type = $null; p_primary_phone = $null; p_address = $null }
Check "an employee cannot edit a branch" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'grant_user_permission' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_permission_key = 'ASSIGN_LEAD'; p_effect = 'grant' }
Check "...nor grant themselves a permission" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtOwner 'update_branch' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_name = 'Cairo HQ'; p_branch_type = $null; p_primary_phone = '+20 2 0000 0000'; p_address = $null }
$name = (Psql "select name from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
Check "the owner renames the branch over HTTP" (($r.StatusCode -lt 300) -and $name -eq 'Cairo HQ') "$($r.StatusCode) name=$name $($r.Content)"
$r1 = Rpc $jwtOwner 'set_branch_active' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_active = $false }
$off = (Psql "select is_active from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
$r2 = Rpc $jwtOwner 'set_branch_active' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_active = $true }
$on = (Psql "select is_active from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
Check "...switches it off and on again" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"

$r = Rpc $jwtOwner 'update_department' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_name = 'Sales Floor'; p_department_type_code = 'sales' }
$name = (Psql "select name from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
Check "the owner renames the department over HTTP" (($r.StatusCode -lt 300) -and $name -eq 'Sales Floor') "$($r.StatusCode) name=$name $($r.Content)"
$r1 = Rpc $jwtOwner 'set_department_active' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_is_active = $false }
$off = (Psql "select is_active from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
$r2 = Rpc $jwtOwner 'set_department_active' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_is_active = $true }
$on = (Psql "select is_active from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
Check "...switches it off and on again" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"

$r = Rpc $jwtOwner 'update_tenant_user' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_full_name = 'Mona Employee'; p_phone = '+20 100 000 0000' }
$phone = (Psql "select phone from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
Check "the owner edits the employee's profile over HTTP" (($r.StatusCode -lt 300) -and $phone -eq '+20 100 000 0000') "$($r.StatusCode) phone=$phone $($r.Content)"
$r1 = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_is_active = $false }
$off = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
$r2 = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_is_active = $true }
$on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
Check "...deactivates and reactivates the employee" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"
$r = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_is_active = $false }
$on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa03';").Trim()
Check "the last active owner cannot switch themselves off" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"

$r = Rpc $jwtOwner 'grant_user_permission' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_permission_key = 'ASSIGN_LEAD'; p_effect = 'grant' }
$grantId = Val $r
Check "the owner grants the employee ASSIGN_LEAD over HTTP" (($r.StatusCode -eq 200) -and $grantId) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOwner 'revoke_user_permission' @{ p_grant_id = $grantId }
$live = (Psql "select is_active from public.user_permission_grants where id = '$grantId';").Trim()
Check "...and revokes it" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

$r = Rpc $jwtOwner 'assign_user_branch' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_primary = $false; p_transfer_type_code = 'permanent' }
$asg = (Psql "select id from public.user_branch_assignments where user_id = '0a710000-0000-0000-0000-00000000aa04' and not is_primary order by created_at desc limit 1;").Trim()
Check "a second posting exists to end" (($r.StatusCode -lt 300) -and $asg) "$($r.StatusCode) id=$asg $($r.Content)"
$r = Rpc $jwtOwner 'end_user_branch' @{ p_assignment_id = $asg }
$ended = (Psql "select (ends_at is not null and ends_at <= now())::text from public.user_branch_assignments where id = '$asg';").Trim()
Check "the owner ends that posting over HTTP" (($r.StatusCode -lt 300) -and $ended -eq 'true') "$($r.StatusCode) ended=$ended $($r.Content)"

# =============================================================================================
# 19b. THE TEAM'S SALES AND THE WORKSPACE FIGURES (SPEC-354). The owner reads the team's sales and
#      commission per seller over HTTP only with VIEW_FINANCIAL_DOCUMENTS and MFA; the employee and
#      an owner without MFA are refused; the rival agency sees none of it. The workspace figures come
#      back in one call, scoped by the same row-level security as the reads they replace.
# =============================================================================================
Write-Host "`n-- team sales and workspace figures --"
$r = Rpc $jwtOwner 'team_sales_performance' @{}
$team = @(Val $r)
Check "the owner reads the team's sales and commission over HTTP" (($r.StatusCode -eq 200) -and $team.Count -eq 1) "$($r.StatusCode) rows=$($team.Count) $($r.Content)"
if ($team.Count -eq 1) {
    $row = $team[0]
    Check "...one seller, the employee, with the same money as their own report" (($row.sales_owner_user_id -eq '0a710000-0000-0000-0000-00000000aa04') -and ([decimal]$row.selling_total -eq 36000) -and ([decimal]$row.cost_total -eq 30000) -and ([decimal]$row.gross_profit -eq 6000) -and ([decimal]$row.commission_total -eq 600) -and ([decimal]$row.company_profit -eq 5400)) "$($r.Content)"
}
$r = Rpc $jwtEmp 'team_sales_performance' @{}
Check "the employee cannot read the team's sales" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$jwtOwnerNoMfa = New-UserJwt $AU_OWNER $false
$r = Rpc $jwtOwnerNoMfa 'team_sales_performance' @{}
Check "...nor can the owner without MFA" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOther 'team_sales_performance' @{}
Check "the rival agency's owner sees none of this agency's sales" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"

$since = (Get-Date).ToUniversalTime().AddDays(-1).ToString('o')
$day0 = (Get-Date).ToUniversalTime().AddDays(-29).ToString('yyyy-MM-dd')
$r = Rpc $jwtEmp 'workspace_dashboard' @{ p_sales_since = $since; p_activity_since = $day0 }
$dash = @(Val $r)
$sale = @($dash | Where-Object { $_.section -eq 'sale' -and $_.code -eq 'EGP' })
Check "the employee's workspace figures arrive in one call" (($r.StatusCode -eq 200) -and $dash.Count -gt 0) "$($r.StatusCode) rows=$($dash.Count)"
Check "...with their own sale of 36000 EGP" (($sale.Count -eq 1) -and ([decimal]$sale[0].amount -eq 36000) -and ([int]$sale[0].item_count -eq 1)) "$($sale | ConvertTo-Json -Compress)"
$r = Rpc $jwtOther 'workspace_dashboard' @{ p_sales_since = $since; p_activity_since = $day0 }
$rival = @(Val $r)
Check "the rival agency's owner sees no sale of this agency" (($r.StatusCode -eq 200) -and @($rival | Where-Object { $_.section -eq 'sale' }).Count -eq 0) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 19c. ACCOUNT CONTROL AND BRANCH CUSTOMERS (SPEC-356). The owner suspends, restores and resets
#      the employee's account over HTTP and gets back the sign-in identity the Edge Function acts
#      on; the employee, the owner on themselves and the rival agency are refused. A customer moves
#      between branches only by a company-wide manager, and the move really hides the customer
#      from a branch employee outside the new branch.
# =============================================================================================
Write-Host "`n-- account control and branch customers --"
$AA04 = '0a710000-0000-0000-0000-00000000aa04'
$r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'suspend' }
$off = (Psql "select is_active from public.users where id = '$AA04';").Trim()
Check "the owner suspends the employee over HTTP and gets their sign-in identity" (($r.StatusCode -eq 200) -and ((Val $r) -eq $AU_EMP) -and $off -eq 'f') "$($r.StatusCode) is_active=$off $($r.Content)"
$r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'unsuspend' }
$on = (Psql "select is_active from public.users where id = '$AA04';").Trim()
Check "...and restores them" (($r.StatusCode -eq 200) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
$r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'reset_mfa' }
$ev = (Psql "select count(*) from public.events where tenant_id = '$TA' and event_type_code = 'totp_reset' and severity_code = 'security' and entity_id = '$AA04';").Trim()
Check "the owner resets the employee's TOTP; a security event records it" (($r.StatusCode -eq 200) -and $ev -eq '1') "$($r.StatusCode) events=$ev $($r.Content)"
$r = Rpc $jwtEmp 'request_user_security_action' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_action = 'suspend' }
$on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa03';").Trim()
Check "the employee cannot suspend the owner" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
$r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_action = 'reset_password' }
Check "...nor does the owner act on their own account here" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOther 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'suspend' }
$on = (Psql "select is_active from public.users where id = '$AA04';").Trim()
Check "the rival agency's owner cannot suspend this agency's employee" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
$r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'delete' }
Check "an unknown account action is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

# A second branch of the same agency, established as postgres like the fixture above.
$ALEX = '0a710000-0000-0000-0000-00000000aa05'
Psql "insert into public.branches (id, tenant_id, name, slug) values ('$ALEX','$TA','Alexandria','journey-alexandria');" | Out-Null
$r = Rpc $jwtEmp 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
$br = (Psql "select branch_id from public.customers where id = '$customerId';").Trim()
Check "the employee cannot move their customer to another branch" (($r.StatusCode -ge 400) -and $br -eq '0a710000-0000-0000-0000-00000000aa01') "$($r.StatusCode) branch=$br $($r.Content)"
$r = Rpc $jwtOther 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
Check "...nor can the rival agency's owner" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOwner 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
$br = (Psql "select branch_id from public.customers where id = '$customerId';").Trim()
$ev = (Psql "select count(*) from public.events where tenant_id = '$TA' and event_type_code = 'customer_branch_reassigned' and entity_id = '$customerId';").Trim()
Check "the owner moves the customer to Alexandria over HTTP; an event records it" (($r.StatusCode -lt 300) -and $br -eq $ALEX -and $ev -eq '1') "$($r.StatusCode) branch=$br events=$ev $($r.Content)"
$r = Get-Rest $jwtEmp "customers?select=id&id=eq.$customerId"
Check "...and the Cairo employee no longer sees that customer" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtOwner 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = '0a710000-0000-0000-0000-00000000aa01' }
$r2 = Get-Rest $jwtEmp "customers?select=id&id=eq.$customerId"
Check "moved back to Cairo, the employee sees it again" (($r.StatusCode -lt 300) -and ($r2.StatusCode -eq 200) -and @(Val $r2).Count -eq 1) "$($r.StatusCode)/$($r2.StatusCode) $($r2.Content)"

# =============================================================================================
# 19d. SERVICE DETAILS (SPEC-357). The employee records a flight segment on their flight item over
#      the REST door and the row really lands; a hotel stay on a flight item, the rival agency and a
#      DELETE are refused; removal is a stamped flag, so the row stays as history.
# =============================================================================================
Write-Host "`n-- service details --"
# Travel dates are computed from today, so the check never carries a fixed future date.
$svcDay = (Get-Date).ToUniversalTime().Date
$svcOut = $svcDay.AddDays(30).ToString('yyyy-MM-dd')
$svcEnd = $svcDay.AddDays(32).ToString('yyyy-MM-dd')
$svcBack = $svcDay.AddDays(40).ToString('yyyy-MM-dd')
$r = Send-Rest $jwtEmp 'POST' 'booking_item_flight_segments' @{ tenant_id = $TA; booking_item_id = $itemId; passenger_id = $paxId; airline_code = 'MS'; flight_number = '915'; origin_airport_code = 'CAI'; destination_airport_code = 'JED'; departs_at = "${svcOut}T08:00:00Z"; cabin_class_code = 'economy'; ticket_number = '077-1234567890' }
$segId = if ($r.StatusCode -eq 201) { @($r.Content | ConvertFrom-Json)[0].id } else { $null }
$seen = if ($segId) { (Psql "select count(*) from public.booking_item_flight_segments where id = '$segId' and booking_item_id = '$itemId';").Trim() } else { '0' }
Check "the employee records a flight segment on their item over REST, and it lands" (($r.StatusCode -eq 201) -and $seen -eq '1') "$($r.StatusCode) $($r.Content)"
$r = Send-Rest $jwtEmp 'POST' 'booking_item_hotel_stays' @{ tenant_id = $TA; booking_item_id = $itemId; hotel_name = 'Wrong door'; check_in_on = $svcOut; check_out_on = $svcEnd }
Check "...a hotel stay on a flight item is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Get-Rest $jwtOther "booking_item_flight_segments?select=id&booking_item_id=eq.$itemId"
Check "...the rival agency reads none of it" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
$r = Send-Rest $jwtOther 'POST' 'booking_item_flight_segments' @{ tenant_id = $TA; booking_item_id = $itemId; airline_code = 'MS'; flight_number = '916'; origin_airport_code = 'JED'; destination_airport_code = 'CAI'; departs_at = "${svcBack}T08:00:00Z" }
Check "...and cannot write a segment onto the other agency's item" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Send-Rest $jwtEmp 'DELETE' "booking_item_flight_segments?id=eq.$segId" $null
$left = if ($segId) { (Psql "select count(*) from public.booking_item_flight_segments where id = '$segId';").Trim() } else { '0' }
Check "...a DELETE is refused and the row stays" (($r.StatusCode -ge 400) -and $left -eq '1') "$($r.StatusCode) rows=$left"
$r = Send-Rest $jwtEmp 'PATCH' "booking_item_flight_segments?id=eq.$segId" @{ is_active = $false }
$stamp = if ($segId) { (Psql "select is_active::text || ':' || (removed_at is not null)::text || ':' || (removed_by is not null)::text from public.booking_item_flight_segments where id = '$segId';").Trim() } else { '' }
Check "...removal is a stamped flag: inactive, with when and by whom" (($r.StatusCode -lt 300) -and $stamp -eq 'false:true:true') "$($r.StatusCode) $stamp"

# =============================================================================================
# 19e. COMPANY ASSETS (SPEC-360). The owner records a digital asset with its cost and renewal dates;
#      the asset lands in the owner's branch. The cost is read only through company_asset_register by a
#      finance key: the employee of the same branch sees the asset with its cost masked and cannot ask
#      the table for the cost column; the rival agency sees nothing; an end before the start is refused.
# =============================================================================================
Write-Host "`n-- company assets --"
$caStart = (Get-Date).ToUniversalTime().Date.ToString('yyyy-MM-dd')
$caEnd = (Get-Date).ToUniversalTime().Date.AddDays(365).ToString('yyyy-MM-dd')
$r = Send-Rest $jwtOwner 'POST' 'company_assets?select=id,branch_id,asset_kind' @{ tenant_id = $TA; name = 'Booking engine licence'; asset_type = 'software'; asset_kind = 'digital'; status = 'active'; purchase_amount = 12000; currency_code = 'EGP'; starts_on = $caStart; ends_on = $caEnd }
$caRow = if ($r.StatusCode -eq 201) { @($r.Content | ConvertFrom-Json)[0] } else { $null }
Check "the owner records a digital asset over REST and it lands in the owner's branch" (($r.StatusCode -eq 201) -and $caRow.branch_id -eq '0a710000-0000-0000-0000-00000000aa01' -and $caRow.asset_kind -eq 'digital') "$($r.StatusCode) $($r.Content)"
$caId = if ($caRow) { $caRow.id } else { '00000000-0000-0000-0000-000000000000' }
$r = Get-Rest $jwtOwner "company_asset_register?select=purchase_amount,cost_permitted&id=eq.$caId"
$own = @(Val $r)
Check "...the owner reads its cost through the register" (($own.Count -eq 1) -and [decimal]$own[0].purchase_amount -eq 12000 -and $own[0].cost_permitted -eq $true) "$($r.StatusCode) $($r.Content)"
$r = Get-Rest $jwtEmp "company_asset_register?select=name,purchase_amount,cost_permitted&id=eq.$caId"
$emp = @(Val $r)
Check "...the employee of the same branch sees the asset with its cost masked" (($emp.Count -eq 1) -and $null -eq $emp[0].purchase_amount -and $emp[0].cost_permitted -eq $false) "$($r.StatusCode) $($r.Content)"
$r = Get-Rest $jwtEmp "company_assets?select=purchase_amount&id=eq.$caId"
Check "...and cannot ask the table for the cost column" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
$r = Get-Rest $jwtOther "company_asset_register?select=id&id=eq.$caId"
Check "...the rival agency sees none of it" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
$r = Send-Rest $jwtOwner 'POST' 'company_assets?select=id' @{ tenant_id = $TA; name = 'Backwards term'; asset_type = 'software'; asset_kind = 'digital'; status = 'active'; starts_on = $caEnd; ends_on = $caStart }
Check "...a renewal that ends before it starts is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 20-22. ISOLATION. A rival agency's owner -- a fully privileged user in ANOTHER tenant.
# =============================================================================================
Write-Host "`n-- isolation --"
$r = Get-Rest $jwtOther "my_sales_performance?select=*"
$otherPerf = @(Val $r)
Check "the rival agency's owner sees NOTHING in the report" ($otherPerf.Count -eq 0) "rows=$($otherPerf.Count)"

$r = Rpc $jwtOther 'customer_timeline' @{ p_customer_id = $customerId }
$tl = @(Val $r)
Check "...and cannot read the customer's timeline" (($r.StatusCode -ge 400) -or ($tl.Count -eq 0)) "$($r.StatusCode) rows=$($tl.Count)"

$r = Rpc $jwtOther 'create_booking_item' @{ p_booking_id = $bookingId; p_service_type_code = 'hotel'; p_currency_code = 'EGP'; p_cost_amount = 1; p_selling_amount = 2 }
Check "...and cannot append an item to the other agency's booking" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

# =============================================================================================
# 23. INTERNAL HELPERS ARE NOT ENDPOINTS. record_event is the audit spine's only writer.
# =============================================================================================
Write-Host "`n-- decision-closure endpoint reachability --"
$r = Rpc $jwtEmp 'correct_passenger_manifest' @{ p_booking_item_passenger_id = '00000000-0000-0000-0000-000000000001'; p_new_passenger_id = '00000000-0000-0000-0000-000000000002'; p_reason = 'reachability probe' }
Check "correct_passenger_manifest is exposed over HTTP (business refusal, not 404)" ($r.StatusCode -ne 404) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'withdraw_finance_approval' @{ p_booking_item_id = '00000000-0000-0000-0000-000000000001'; p_reason = 'reachability probe' }
Check "withdraw_finance_approval is exposed over HTTP (authority refusal, not 404)" ($r.StatusCode -ne 404) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'reassign_booking_item' @{ p_booking_item_id = '00000000-0000-0000-0000-000000000001'; p_reason = 'reachability probe'; p_owner_user_id = $null; p_sales_owner_user_id = $null; p_operational_owner_user_id = $null }
Check "reassign_booking_item is exposed over HTTP (input refusal, not 404)" ($r.StatusCode -ne 404) "$($r.StatusCode) $($r.Content)"
$r = Rpc $jwtEmp 'set_document_legal_hold' @{ p_document_id = '00000000-0000-0000-0000-000000000001'; p_active = $true; p_reason = 'reachability probe' }
Check "set_document_legal_hold is exposed over HTTP (authority/row refusal, not 404)" ($r.StatusCode -ne 404) "$($r.StatusCode) $($r.Content)"

Write-Host "`n-- the surface is closed --"
$r = Rpc $jwtEmp 'record_event' @{ p_tenant_id = $TA; p_event_type_code = 'booking_created'; p_entity_type = 'booking'; p_entity_id = $bookingId }
Check "record_event is NOT reachable -- audit forgery has no front door" ($r.StatusCode -eq 404) "$($r.StatusCode) $($r.Content)"

$r = Rpc $jwtEmp 'has_permission' @{ p_permission_key = 'MANAGE_USERS' }
Check "has_permission is NOT reachable -- no permission-probing oracle" ($r.StatusCode -eq 404) "$($r.StatusCode)"

$r = Rpc $jwtEmp 'platform_activate_subscription' @{ p_tenant_id = $TA; p_plan_code = 'enterprise'; p_billing_period_code = 'annual' }
Check "platform_* is NOT reachable -- a tenant cannot elevate its own subscription" ($r.StatusCode -eq 404) "$($r.StatusCode)"

Write-Host "`n== $pass passed, $fail failed ==" -ForegroundColor $(if ($fail -eq 0) { 'Green' } else { 'Red' })
Write-Host "(fixture rows remain by design -- the audit spine is append-only; 'npx supabase db reset' is the reset)"
if ($fail -gt 0) { exit 1 }
