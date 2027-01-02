# ORVION -- Master API Capability Contract

Class: Reference (GENERATED -- do not hand-edit; see SS0)
Generated: by `scripts/generate-api-contract.ps1` from the live local database

---

## 0. How this file is produced, and why it is generated

Every row below is DERIVED from `pg_catalog` and `app.status_transitions`. Nothing here is
hand-maintained, because a hand-maintained interface document is a claim about the system, and
this programme has repeatedly found that an unverified claim is worse than none -- SEC-1b was a
ceiling whose predicate did not measure what its description said.

`scripts/check_database_parity.ps1` regenerates this file and FAILS if the committed copy
differs, the same way Check 7 keeps `ai-map.json` honest. Regenerate with:

```
pwsh -File scripts/generate-api-contract.ps1
```

Where a property cannot be derived from the database -- what a request field MEANS to the
business, what a caller should DO about an error -- this contract says so rather than inventing.

## 1. Platform rules (true for every endpoint; not repeated per row)

| Property | Rule |
|---|---|
| Transport | PostgREST at `/rest/v1`. Only the `public` and `graphql_public` schemas are exposed; `app` is not (API-1). |
| Authentication | Supabase JWT in `Authorization: Bearer`, plus the `apikey` header. `anon` holds no privilege on any table or endpoint. |
| Tenant | Never a parameter. Derived from the JWT by `app.current_tenant_id()`. A caller cannot name another tenant. |
| Step-up | `app.authorize` composes MFA. `owner`, `ceo`, `finance_manager` and `system_administrator` require `aal2`; a missing claim raises 42501. |
| RPC method | `POST /rest/v1/rpc/<name>`, JSON body of named arguments. |
| Void return | HTTP **204 No Content** is success, not failure. |
| Error shape | PostgreSQL error surfaced as JSON `{code, message, details, hint}`. `42501` = permission/authorization; `23514` = check/catalog violation; `23503` = foreign key; `P0001` = business rule raised by an RPC. |
| Pagination | Table and view reads: `?limit=&offset=` or the `Range` header. RPCs return whole sets. |
| Filtering / sorting | Table and view reads: PostgREST operators (`?col=eq.x`, `?order=col.desc`). |
| Row scope | RLS, always. A read returns an empty set rather than 403 when scope excludes the row -- so an empty result is NOT evidence of a missing endpoint. |

## 2. RPC endpoints

`permission` is read from the `app` implementation of the same name: a literal
`app.authorize('X')` where one exists; for the `advance_*` family the permissions come from
`app.status_transitions`, which is the source `app.enforce_status_transition` reads at runtime
(a literal regex misses these because they authorize a VARIABLE -- the same detector-shape mistake
SEC-1b was); `-` means no capability check, which for a read is correct and governed by RLS.

`http` is a REPOSITORY fact, not an execution one: a `verify_*.ps1` suite contains a
call-shaped reference to the endpoint (comment lines excluded). It says a suite is WRITTEN to
call it -- see section 6 for what that does and does not establish.

| endpoint | args | returns | sec | permission | inserts | updates | raises | http |
|---|---|---|---|---|---|---|---|---|
| `account_statement` | p_party text, p_party_id uuid, p_currency_code text, p_from date, p_to date | `TABLE(line_no integer, entry_date date, entry_type text, reference text, source_id uuid, debit numeric, credit numeric, balance numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 6 | -- |
| `activate_membership` |  | `TABLE(membership_id uuid, tenant_id uuid, tenant_name text, is_active boolean)` | invoker | - | - | users | 4 | yes |
| `activity_log` | p_user_id uuid, p_event_type_code text, p_entity_type text, p_entity_id uuid, p_from da... | `TABLE(seq bigint, created_at timestamp with time zone, event_type_code text, severity_code text, actor_user_id uuid, actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)` | invoker | VIEW_AUDIT_LOG | - | - | 2 | -- |
| `add_customer_contact_method` | p_customer_id uuid, p_contact_method_type_code text, p_value text, p_is_primary boolean | `uuid` | invoker | CREATE_CUSTOMER | customer_contact_methods | customer_contact_methods | 4 | yes |
| `add_customer_note` | p_customer_id uuid, p_note_text text, p_is_pinned boolean, p_is_confidential boolean, p... | `uuid` | invoker | CREATE_CUSTOMER | customer_notes | - | 3 | yes |
| `add_customer_tag` | p_customer_id uuid, p_tag_code text | `uuid` | invoker | CREATE_CUSTOMER | customer_tags | - | 2 | yes |
| `add_document_version` | p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint, p_idem... | `uuid` | invoker | CREATE_DOCUMENT_VERSION | document_versions | - | 4 | yes |
| `add_lead_tag` | p_lead_id uuid, p_tag_code text | `uuid` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | lead_tags | - | 2 | yes |
| `add_package_to_quotation` | p_quotation_id uuid, p_package_id uuid, p_travellers integer, p_lines_seen integer, p_p... | `integer` | invoker | CREATE_QUOTATION | - | - | 9 | -- |
| `add_quotation_item` | p_quotation_id uuid, p_service_type_code text, p_unit_price numeric, p_quantity numeric... | `uuid` | invoker | CREATE_QUOTATION | quotation_items | - | 5 | yes |
| `add_quotation_lines_to_booking` | p_booking_id uuid, p_lines uuid[] | `integer` | invoker | CREATE_BOOKING_ITEM | - | booking_items | 10 | -- |
| `advance_booking` | p_booking_id uuid, p_to_status text, p_reason text | `text` | invoker | per transition: APPROVE_BOOKING, CANCEL_BOOKING, CREATE_BOOKING, ISSUE_BOOKING, REFUND_BOOKING, REISSUE_BOOKING | - | bookings | 4 | yes |
| `advance_booking_item` | p_booking_item_id uuid, p_to_status text, p_reason text, p_sub_status_code text, p_canc... | `text` | invoker | UPDATE_BOOKING_ITEM_STATUS + per transition: UPDATE_BOOKING_ITEM_STATUS | - | booking_items | 9 | yes |
| `advance_complaint` | p_complaint_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: RESOLVE_COMPLAINT | - | complaints | 3 | yes |
| `advance_conversation` | p_conversation_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: CLOSE_CONVERSATION, ESCALATE_CONVERSATION, SEND_MESSAGE | - | conversations | 3 | yes |
| `advance_lead` | p_lead_id uuid, p_to_status text, p_reason text, p_closure_reason_code text | `text` | invoker | CLOSE_LEAD + per transition: ASSIGN_LEAD, CLOSE_LEAD | - | leads | 7 | yes |
| `advance_marketing_campaign` | p_campaign_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: MANAGE_MARKETING_CAMPAIGN | - | marketing_campaigns | 3 | yes |
| `advance_quotation` | p_quotation_id uuid, p_to_status text, p_reason text | `text` | invoker | per transition: ACCEPT_QUOTATION, CREATE_QUOTATION, SEND_QUOTATION | - | quotations | 4 | yes |
| `advance_refund` | p_refund_id uuid, p_to_status text, p_reason text, p_financial_account_id uuid, p_excha... | `text` | invoker | RECORD_REFUND + per transition: RECORD_REFUND | - | refunds | 5 | yes |
| `advance_service_request` | p_service_request_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: RESOLVE_SERVICE_REQUEST | - | service_requests | 3 | yes |
| `advance_task` | p_task_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: COMPLETE_TASK | - | tasks | 3 | yes |
| `archive_customer_segment` | p_segment_id uuid | `void` | invoker | MANAGE_MARKETING_CAMPAIGN | - | customer_segments | 2 | -- |
| `archive_document` | p_document_id uuid, p_reason text | `text` | invoker | ARCHIVE_DOCUMENT | - | documents | 4 | yes |
| `assign_lead` | p_lead_id uuid, p_assignee_user_id uuid, p_reason text | `uuid` | invoker | ASSIGN_LEAD | lead_assignments | leads | 4 | yes |
| `assign_lead_round_robin` | p_lead_id uuid, p_reason text | `uuid` | invoker | ASSIGN_LEAD | - | - | 4 | yes |
| `assign_task` | p_task_id uuid, p_owner_user_id uuid, p_owner_department_id uuid, p_owner_branch_id uui... | `void` | invoker | ASSIGN_TASK | - | tasks | 4 | yes |
| `assign_user_branch` | p_user_id uuid, p_branch_id uuid, p_department_id uuid, p_is_primary boolean, p_transfe... | `uuid` | invoker | MANAGE_USERS | user_branch_assignments | - | 4 | yes |
| `assign_user_role` | p_user_id uuid, p_role_code text, p_scope_type text, p_branch_id uuid, p_department_id ... | `uuid` | invoker | MANAGE_USERS | user_role_assignments | - | 3 | yes |
| `booking_departure_checklist` | p_booking_id uuid | `TABLE(check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid, passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)` | invoker | - | - | - | 2 | -- |
| `booking_message_number` | p_booking_id uuid, p_customer_id uuid | `text` | invoker | - | - | - | 0 | -- |
| `booking_payment_schedule` | p_booking_id uuid | `TABLE(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric, paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)` | invoker | - | - | - | 2 | -- |
| `booking_readiness` | p_booking_id uuid | `TABLE(booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date, lines jsonb)` | invoker | - | - | - | 0 | -- |
| `bookings_readiness` | p_booking_ids uuid[] | `TABLE(booking_id uuid, state_code text, open_count integer, unseen_count integer, travel_on date)` | invoker | - | - | - | 2 | -- |
| `cancel_with_supplier_penalty` | p_booking_item_id uuid, p_customer_refund numeric, p_supplier_refund numeric, p_cancell... | `integer` | invoker | RECORD_REFUND | refunds | - | 9 | -- |
| `cancellation_settlement` | p_booking_id uuid | `TABLE(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric, cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric, agency_result numeric)` | invoker | - | - | - | 1 | -- |
| `confirm_document_file` | p_version_id uuid | `text` | invoker | - | - | document_versions | 3 | yes |
| `convert_lead` | p_lead_id uuid, p_customer_id uuid, p_reason text | `uuid` | invoker | inline has_permission check | - | leads | 7 | yes |
| `copy_quotation` | p_quotation_id uuid, p_customer_id uuid, p_currency_code text, p_lines jsonb, p_valid_u... | `uuid` | invoker | CREATE_QUOTATION | - | - | 7 | -- |
| `correct_passenger_manifest` | p_booking_item_passenger_id uuid, p_new_passenger_id uuid, p_reason text | `void` | invoker | - | - | booking_item_passengers | 5 | yes |
| `correct_quotation_item` | p_quotation_item_id uuid, p_quantity numeric, p_unit_price numeric, p_description text | `uuid` | invoker | CREATE_QUOTATION | - | quotation_items | 5 | -- |
| `create_booking` | p_customer_id uuid, p_lead_id uuid, p_title text, p_branch_id uuid, p_department_id uui... | `uuid` | invoker | CREATE_BOOKING | bookings | - | 10 | yes |
| `create_booking_item` | p_booking_id uuid, p_service_type_code text, p_currency_code text, p_cost_amount numeri... | `uuid` | invoker | CREATE_BOOKING_ITEM | booking_items | - | 9 | yes |
| `create_branch` | p_name text, p_slug text, p_branch_type text, p_primary_phone text, p_address text | `uuid` | invoker | MANAGE_BRANCHES | branches | - | 1 | yes |
| `create_complaint` | p_customer_id uuid, p_title text, p_complaint_category_code text, p_complaint_severity_... | `uuid` | invoker | CREATE_COMPLAINT | complaints | - | 6 | yes |
| `create_customer` | p_customer_type_code text, p_full_name text, p_first_name text, p_family_name text, p_c... | `uuid` | invoker | CREATE_CUSTOMER | customer_identity_signals, customers | - | 5 | yes |
| `create_department` | p_branch_id uuid, p_department_type_code text, p_name text | `uuid` | invoker | MANAGE_DEPARTMENTS | departments | - | 3 | yes |
| `create_instalment_plan` | p_booking_id uuid, p_currency_code text, p_instalments jsonb | `integer` | invoker | CREATE_INVOICE | - | - | 11 | -- |
| `create_invoice` | p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid, p_... | `uuid` | invoker | CREATE_INVOICE | invoices | - | 5 | yes |
| `create_journal_entry` | p_source_type_code text, p_entry_date date, p_description text, p_lines jsonb, p_source... | `uuid` | invoker | CREATE_JOURNAL_ENTRY | journal_entries, journal_entry_lines | - | 7 | yes |
| `create_lead` | p_branch_id uuid, p_department_id uuid, p_lead_source_code text, p_title text, p_priori... | `uuid` | invoker | CREATE_LEAD | leads | - | 6 | yes |
| `create_marketing_campaign` | p_campaign_name text, p_platform_code text, p_external_campaign_id text, p_started_at t... | `uuid` | invoker | MANAGE_MARKETING_CAMPAIGN | marketing_campaigns | - | 3 | yes |
| `create_passenger` | p_first_name text, p_family_name text, p_full_name text, p_passenger_type_code text, p_... | `uuid` | invoker | CREATE_BOOKING_ITEM | passengers | - | 7 | yes |
| `create_quotation` | p_customer_id uuid, p_currency_code text, p_lead_id uuid, p_valid_until timestamp with ... | `uuid` | invoker | CREATE_QUOTATION | quotations | - | 5 | yes |
| `create_service_request` | p_customer_id uuid, p_title text, p_service_request_type_code text, p_service_request_s... | `uuid` | invoker | CREATE_SERVICE_REQUEST | service_requests | - | 6 | yes |
| `create_supplier` | p_name text, p_supplier_type_code text, p_phone text, p_email text, p_payment_term_code... | `uuid` | invoker | ASSIGN_SUPPLIER | suppliers | - | 5 | yes |
| `create_task` | p_title text, p_task_type_code text, p_owner_user_id uuid, p_owner_department_id uuid, ... | `uuid` | invoker | CREATE_TASK | tasks | - | 7 | yes |
| `create_tenant_user` | p_full_name text, p_email text, p_phone text, p_auth_user_id uuid | `uuid` | invoker | MANAGE_USERS | users | - | 1 | yes |
| `create_trip_link` | p_booking_id uuid, p_ends_on date | `text` | invoker | - | - | - | 1 | -- |
| `current_placement` |  | `TABLE(branch_id uuid, department_id uuid)` | invoker | - | - | - | 0 | yes |
| `customer_credit` | p_customer_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, may_view boolean, exposure numeric, over_limit boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 3 | yes |
| `customer_timeline` | p_customer_id uuid | `TABLE(seq bigint, occurred_at timestamp with time zone, event_type_code text, entity_type text, entity_id uuid, actor_user_id uuid, previous_state text, new_state text, reason text, payload jsonb)` | invoker | - | - | - | 0 | yes |
| `daily_cash_summary` | p_date date | `TABLE(branch_id uuid, branch_name text, currency_code text, customer_received numeric, supplier_paid numeric, customer_refunded numeric, supplier_refunded numeric, expenses_paid numeric, net numeric, entry_count integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
| `effective_permissions` | p_user_id uuid | `TABLE(permission_key text, capability_group text, action_kind text, from_role boolean, user_grant boolean, user_deny boolean, plan_allows boolean, effective boolean)` | invoker | inline has_permission check | - | - | 0 | yes |
| `end_user_branch` | p_assignment_id uuid | `void` | invoker | MANAGE_USERS | - | user_branch_assignments | 2 | yes |
| `expiring_documents` | p_within_days integer | `TABLE(document_id uuid, document_type_code text, title text, expires_at timestamp with time zone, days_until_expiry integer, is_confidential boolean)` | invoker | - | - | - | 2 | yes |
| `feature_catalog` |  | `TABLE(permission_key text, built_in_group text, group_code text, is_enabled boolean, can_switch_off boolean, plan_allows boolean)` | invoker | MANAGE_PERMISSIONS | - | - | 1 | -- |
| `feature_group_list` |  | `TABLE(code text, name text, sort_order integer, is_built_in boolean, is_active boolean)` | invoker | MANAGE_PERMISSIONS | - | - | 1 | -- |
| `financial_account_balances` |  | `TABLE(financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean, opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamp with time zone, statement_balance numeric, unseen integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
| `financial_account_movements` | p_financial_account_id uuid, p_from date, p_to date, p_unseen_only boolean | `jsonb` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 3 | -- |
| `financial_documents` |  | `TABLE(document_id uuid, document_type_code text, title text, lifecycle_status_code text, is_confidential boolean, invoice_id uuid, receipt_id uuid)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | yes |
| `find_customer_duplicates` | p_phone text, p_email text, p_whatsapp text, p_passport_number text, p_document_number ... | `TABLE(customer_id uuid, full_name text, matched_signal_type text, matched_value text)` | invoker | - | - | - | 0 | yes |
| `grant_user_permission` | p_user_id uuid, p_permission_key text, p_effect text, p_ends_at timestamp with time zone | `uuid` | invoker | MANAGE_PERMISSIONS | user_permission_grants | - | 3 | yes |
| `hand_over_work` | p_from_user_id uuid, p_to_user_id uuid, p_reason text | `bigint` | invoker | MANAGE_USERS | - | bookings, conversations, quotations | 7 | -- |
| `issue_invoice` | p_invoice_id uuid, p_reason text | `text` | invoker | CREATE_INVOICE | - | invoices | 4 | yes |
| `issue_receipt` | p_payment_id uuid | `uuid` | invoker | CREATE_RECEIPT | receipts | - | 3 | yes |
| `lead_booking_readiness` | p_lead_id uuid | `TABLE(lead_id uuid, is_ready boolean, reason_code text, reason text, customer_id uuid, lead_status_code text, requested_service_type_code text, branch_id uuid, department_id uuid, assigned_user_id uuid, expected_value numeric, title text)` | invoker | - | - | - | 2 | yes |
| `lead_conversion_report` | p_from date, p_to date | `TABLE(month_start date, lead_source_code text, leads bigint, quoted_leads bigint, booked_leads bigint, conversion_rate numeric, paid_by_currency jsonb)` | invoker | VIEW_ADVANCED_DASHBOARDS | - | - | 2 | -- |
| `lead_origin` | p_lead_id uuid | `TABLE(first_user_id uuid, first_assigned_at timestamp with time zone, current_user_id uuid, assignment_count integer)` | invoker | - | - | - | 0 | yes |
| `lead_timeline` | p_lead_id uuid | `TABLE(seq bigint, occurred_at timestamp with time zone, event_type_code text, entity_type text, entity_id uuid, actor_user_id uuid, previous_state text, new_state text, reason text, payload jsonb)` | invoker | - | - | - | 0 | yes |
| `link_internal_supplier` | p_booking_item_id uuid, p_provider_branch_id uuid, p_provider_department_id uuid, p_rea... | `uuid` | invoker | ASSIGN_SUPPLIER | internal_supplier_links | - | 5 | yes |
| `link_passenger_to_booking_item` | p_booking_item_id uuid, p_passenger_id uuid, p_selling_amount_override numeric, p_cost_... | `uuid` | invoker | CREATE_BOOKING_ITEM | booking_item_passengers | - | 7 | yes |
| `list_values` |  | `TABLE(list_code text, list_name text, code text, label text, sort_order integer, is_active boolean, is_built_in boolean, is_changed boolean)` | invoker | - | - | - | 0 | -- |
| `margin_report` | p_by text, p_from timestamp with time zone, p_to timestamp with time zone, p_branch_id ... | `TABLE(group_key text, group_label text, currency_code text, item_count bigint, selling_total numeric, cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 2 | -- |
| `mark_statement_lines` | p_financial_account_id uuid, p_lines jsonb, p_statement_date date | `integer` | invoker | RECORD_PAYMENT | - | expenses, payments, refunds | 4 | -- |
| `merge_customer_identity` | p_source_customer_id uuid, p_target_customer_id uuid, p_reason text | `uuid` | invoker | MERGE_CUSTOMER_IDENTITY | customer_identity_merges | customer_contact_methods, customers | 10 | yes |
| `money_posting` | p_kind text, p_id uuid | `TABLE(financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric, statement_date date)` | invoker | inline has_permission check | - | - | 0 | -- |
| `move_features` | p_permission_keys text[], p_group_code text | `integer` | invoker | MANAGE_PERMISSIONS | tenant_features | - | 2 | -- |
| `my_commission_payouts` | p_from date, p_to date | `TABLE(commission_month date, currency_code text, amount numeric, paid_at timestamp with time zone)` | invoker | - | - | - | 0 | -- |
| `my_memberships` |  | `TABLE(membership_id uuid, tenant_id uuid, tenant_name text, is_active boolean)` | invoker | - | - | - | 0 | yes |
| `my_trusted_devices` |  | `TABLE(id uuid, device_identifier text, status_code text, first_seen_at timestamp with time zone, last_seen_at timestamp with time zone, verified_at timestamp with time zone, revoked_at timestamp with time zone)` | invoker | - | - | - | 0 | yes |
| `open_work_counts` | p_user_id uuid | `TABLE(kind text, open_count bigint)` | invoker | - | - | - | 0 | -- |
| `pilgrimage_season_board` |  | `TABLE(id uuid, service_type_code text, program_category_code text, season_label text, departs_from date, departs_to date, places integer, source_reference text, confirmed integer, arranging integer, unnamed integer, undated integer)` | invoker | CREATE_QUOTATION | - | - | 1 | -- |
| `reassign_booking_item` | p_booking_item_id uuid, p_reason text, p_owner_user_id uuid, p_sales_owner_user_id uuid... | `void` | invoker | - | - | booking_items | 5 | yes |
| `reassign_customer_branch` | p_customer_id uuid, p_branch_id uuid | `void` | invoker | VIEW_ALL_BRANCHES | - | customers | 3 | yes |
| `reassign_lead` | p_lead_id uuid, p_assignee_user_id uuid, p_reason text | `uuid` | invoker | REASSIGN_LEAD | lead_assignments | lead_assignments, leads | 6 | yes |
| `record_customer_consent` | p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code tex... | `uuid` | invoker | CREATE_CUSTOMER | customer_consents | - | 4 | yes |
| `record_lead_interaction` | p_lead_id uuid, p_interaction_type_code text, p_summary text, p_metadata jsonb, p_idemp... | `uuid` | invoker | inline has_permission check | lead_interactions | leads | 5 | yes |
| `record_offline_conversion` | p_conversion_event_type_code text, p_lead_id uuid, p_booking_id uuid, p_booking_item_id... | `uuid` | invoker | MANAGE_MARKETING_CAMPAIGN | offline_conversions | - | 6 | yes |
| `record_payment` | p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp wi... | `uuid` | invoker | RECORD_PAYMENT | payment_allocations, payments | - | 7 | yes |
| `record_refund` | p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text, ... | `uuid` | invoker | RECORD_REFUND | refunds | - | 6 | yes |
| `record_supplier_payment` | p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,... | `uuid` | invoker | RECORD_PAYMENT | payments | - | 5 | yes |
| `record_trusted_device` | p_device_identifier text | `uuid` | invoker | - | trusted_devices | - | 1 | yes |
| `redeem_license_token` | p_token text | `void` | invoker | MANAGE_TENANT_SETTINGS | security_events | tenant_license_activations | 3 | yes |
| `remove_customer_tag` | p_customer_id uuid, p_tag_code text | `void` | invoker | CREATE_CUSTOMER | - | customer_tags | 2 | yes |
| `remove_feature_group` | p_code text | `void` | invoker | MANAGE_PERMISSIONS | feature_groups | feature_groups | 2 | -- |
| `remove_holiday` | p_holiday_id uuid | `uuid` | invoker | - | - | - | 2 | -- |
| `remove_lead_tag` | p_lead_id uuid, p_tag_code text | `void` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | - | lead_tags | 2 | yes |
| `renew_quotation` | p_quotation_id uuid, p_valid_until timestamp with time zone | `uuid` | invoker | SEND_QUOTATION | - | quotations | 4 | -- |
| `request_finance_approval` | p_booking_item_id uuid, p_reason text | `uuid` | invoker | CREATE_BOOKING_ITEM | approval_requests | booking_items | 5 | yes |
| `request_user_security_action` | p_user_id uuid, p_action text, p_reason text | `uuid` | invoker | MANAGE_USERS | - | users | 9 | yes |
| `review_finance_approval` | p_approval_request_id uuid, p_decision text, p_reason text | `text` | invoker | APPROVE_FINANCE or CREATE_BOOKING_ITEM | - | approval_requests, booking_items | 7 | yes |
| `revoke_trusted_device` | p_device_id uuid | `void` | invoker | - | - | trusted_devices | 2 | yes |
| `revoke_user_permission` | p_grant_id uuid | `void` | invoker | MANAGE_PERMISSIONS | - | user_permission_grants | 2 | yes |
| `revoke_user_role` | p_assignment_id uuid | `void` | invoker | MANAGE_USERS | - | user_role_assignments | 2 | yes |
| `sales_target_progress` | p_month date | `TABLE(user_id uuid, employee_name text, target_month date, currency_code text, target_amount numeric, actual_amount numeric, item_count bigint)` | invoker | inline has_permission check | - | - | 1 | -- |
| `save_customer_segment` | p_segment_id uuid, p_name text, p_tag_codes text[], p_last_trip_min_days integer, p_las... | `uuid` | invoker | MANAGE_MARKETING_CAMPAIGN | customer_segments | customer_segments | 4 | -- |
| `save_feature_group` | p_code text, p_name text, p_sort_order integer | `text` | invoker | MANAGE_PERMISSIONS | feature_groups | - | 2 | -- |
| `save_list_value` | p_list_code text, p_code text, p_label text, p_sort_order integer, p_is_active boolean | `text` | invoker | MANAGE_TENANT_SETTINGS | catalog_values | - | 6 | -- |
| `save_trip_package` | p_package_id uuid, p_name text, p_nights integer, p_currency_code text, p_is_active boo... | `uuid` | invoker | MANAGE_TENANT_SETTINGS | trip_package_lines, trip_packages | trip_packages | 10 | -- |
| `seed_default_chart_of_accounts` |  | `integer` | invoker | CREATE_JOURNAL_ENTRY | chart_of_accounts | - | 1 | yes |
| `segment_customers` | p_segment_id uuid | `TABLE(customer_id uuid, full_name text, primary_phone text, primary_email text, marketing_opt_in boolean, last_trip_on date, spend numeric, spend_currency_code text)` | invoker | MANAGE_MARKETING_CAMPAIGN or VIEW_FINANCIAL_DOCUMENTS | - | - | 2 | -- |
| `send_conversation_message` | p_conversation_id uuid, p_message_direction_code text, p_sender_type_code text, p_body ... | `uuid` | invoker | SEND_MESSAGE | conversation_messages | - | 3 | yes |
| `set_branch_active` | p_branch_id uuid, p_is_active boolean | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
| `set_branch_hours` | p_branch_id uuid, p_periods jsonb | `integer` | invoker | MANAGE_BRANCHES | branch_business_hours | - | 5 | -- |
| `set_department_active` | p_department_id uuid, p_is_active boolean | `void` | invoker | MANAGE_DEPARTMENTS | - | departments | 2 | yes |
| `set_document_legal_hold` | p_document_id uuid, p_active boolean, p_reason text | `void` | invoker | - | - | documents | 5 | yes |
| `set_member_features` | p_user_id uuid, p_keys_on text[], p_keys_off text[] | `integer` | invoker | MANAGE_PERMISSIONS | - | - | 4 | -- |
| `set_minimum_markup` | p_percent numeric | `void` | invoker | MANAGE_TENANT_SETTINGS | tenant_settings | - | 1 | -- |
| `set_my_phone` | p_phone text | `void` | invoker | - | - | users | 3 | -- |
| `set_my_reminder_preference` | p_kind text, p_is_enabled boolean | `uuid` | invoker | - | user_reminder_preferences | - | 2 | -- |
| `set_sales_target` | p_user_id uuid, p_month date, p_currency_code text, p_amount numeric | `uuid` | invoker | MANAGE_USERS | sales_targets | - | 3 | -- |
| `set_tenant_settings` | p_logo_path text, p_licence_number text, p_expiry_lead_days integer[], p_payment_lead_d... | `uuid` | invoker | MANAGE_TENANT_SETTINGS | tenant_settings | - | 3 | -- |
| `set_user_active` | p_user_id uuid, p_is_active boolean, p_reason text | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
| `staff_agenda` | p_from date, p_to date | `TABLE(agenda_on date, starts_at timestamp with time zone, kind text, title text, reference text, entity_type text, entity_id uuid, booking_id uuid, amount numeric, currency_code text, open_checks integer)` | invoker | - | - | - | 2 | -- |
| `start_conversation` | p_channel_code text, p_customer_id uuid, p_lead_id uuid, p_booking_id uuid, p_booking_i... | `uuid` | invoker | SEND_MESSAGE | conversations | - | 5 | yes |
| `stop_trip_links` | p_booking_id uuid | `integer` | invoker | - | - | - | 1 | -- |
| `supplier_credit` | p_supplier_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, permitted boolean, exposure_amount numeric, threshold_exceeded boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 2 | yes |
| `switch_features` | p_permission_keys text[], p_is_enabled boolean | `integer` | invoker | MANAGE_PERMISSIONS | tenant_features | - | 2 | -- |
| `team_sales_performance` | p_from timestamp with time zone, p_to timestamp with time zone, p_branch_id uuid | `TABLE(sales_owner_user_id uuid, seller_name text, currency_code text, item_count bigint, selling_total numeric, cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | yes |
| `tenant_capabilities` |  | `TABLE(feature_code text, is_enabled boolean, limit_value numeric)` | invoker | - | - | - | 0 | yes |
| `update_branch` | p_branch_id uuid, p_name text, p_branch_type text, p_primary_phone text, p_address text | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
| `update_company_details` | p_name text, p_legal_name text, p_primary_phone text, p_primary_email text | `void` | invoker | MANAGE_TENANT_SETTINGS | - | tenants | 4 | -- |
| `update_department` | p_department_id uuid, p_name text, p_department_type_code text | `void` | invoker | MANAGE_DEPARTMENTS | - | departments | 2 | yes |
| `update_tenant_user` | p_user_id uuid, p_full_name text, p_phone text | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
| `upload_document` | p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_lin... | `uuid` | invoker | UPLOAD_DOCUMENT | document_links, document_versions, documents | - | 8 | yes |
| `upload_subscription_payment_proof` | p_file_name text, p_file_type_code text, p_file_size bigint, p_note text | `uuid` | invoker | MANAGE_TENANT_SETTINGS | document_links, document_versions, documents, subscription_payment_proofs | documents | 4 | yes |
| `visa_application_board` | p_branch_id uuid | `TABLE(visa_application_id uuid, board_status text, days_waiting integer, booking_id uuid, booking_reference text, booking_item_id uuid, branch_id uuid, passenger_id uuid, passenger_name text, destination_country_code text, visa_type_code text, application_reference text, submitted_on date, issued_on date, expires_on date, travel_start_date date)` | invoker | - | - | - | 1 | -- |
| `void_invoice` | p_invoice_id uuid, p_reason text | `uuid` | invoker | VOID_INVOICE | - | invoices | 4 | yes |
| `withdraw_finance_approval` | p_booking_item_id uuid, p_reason text | `void` | invoker | - | - | approval_requests, booking_items | 4 | yes |
| `workspace_dashboard` | p_sales_since timestamp with time zone, p_activity_since date | `TABLE(section text, code text, day date, item_count bigint, mine_count bigint, amount numeric)` | invoker | - | - | - | 0 | yes |

**150 RPC endpoints executable by `authenticated`; 98 exercised over HTTP by a suite.**

## 3. Reporting views

| view | columns | security | select |
|---|---|---|---|
| `reporting.booking_item_profit` | 7 | invoker | authenticated |
| `reporting.booking_pipeline` | 5 | invoker | authenticated |
| `reporting.customer_debt_age` | 12 | invoker | authenticated |
| `reporting.customer_outstanding` | 8 | invoker | authenticated |
| `reporting.lead_performance` | 7 | invoker | authenticated |
| `reporting.my_sales_performance` | 22 | invoker | authenticated |
| `reporting.sales_activity` | 5 | invoker | authenticated |
| `reporting.subscription_state` | 10 | invoker | authenticated |
| `reporting.supplier_outstanding` | 7 | invoker | authenticated |

## 4. The table surface -- the other half of the door

PostgREST serves TABLES as well as RPCs, so `POST /rest/v1/complaints` is as reachable from a
browser as `POST /rest/v1/rpc/create_complaint`. A contract covering only the RPCs would describe
a minority of what a client can touch; SEC-1b was found precisely here.

`insert guard` requires a trigger that FIRES ON INSERT and charges capability.
`update guard` says **conditional** where such a trigger exists but returns early unless a status
or archive flag changes -- so a DESCRIPTIVE edit passes it. That is SEC-2, and it is stated as
`conditional` rather than `yes` deliberately.

| table | SIUD | insert guard | update guard | RLS policies |
|---|---|---|---|---|
| `approval_requests` | `-IU-` | yes | conditional | scope_insert, scope_read, scope_update |
| `attribution_clicks` | `S---` | no | no | scope_isolation |
| `booking_item_flight_segments` | `SIU-` | yes | conditional | scope_isolation |
| `booking_item_hotel_stays` | `SIU-` | yes | conditional | scope_isolation |
| `booking_item_insurance_policies` | `SIU-` | yes | conditional | scope_isolation |
| `booking_item_passengers` | `-IU-` | yes | conditional | scope_isolation |
| `booking_item_pilgrimages` | `SIU-` | yes | conditional | scope_isolation |
| `booking_item_transfer_legs` | `SIU-` | yes | conditional | scope_isolation |
| `booking_item_visa_applications` | `SIU-` | yes | conditional | scope_isolation |
| `booking_items` | `-IU-` | yes | conditional | scope_isolation |
| `bookings` | `SIU-` | yes | conditional | scope_isolation |
| `branch_business_hours` | `SIU-` | yes | conditional | tenant_isolation |
| `branches` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `campaign_daily_metrics` | `SIU-` | yes | conditional | scope_isolation |
| `catalog_types` | `S---` | no | no | read_all_authenticated |
| `catalog_values` | `SIU-` | yes | conditional | catalog_read, catalog_tenant_delete, catalog_tenant_insert, catalog_tenant_update |
| `chart_of_accounts` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `company_assets` | `-IU-` | yes | conditional | tenant_isolation |
| `complaints` | `SIU-` | yes | conditional | scope_isolation |
| `conversation_messages` | `SIU-` | yes | conditional | scope_isolation |
| `conversations` | `SIU-` | yes | conditional | scope_isolation |
| `countries` | `S---` | no | no | read_all_authenticated |
| `currencies` | `S---` | no | no | read_all_authenticated |
| `customer_consents` | `S---` | no | no | tenant_isolation |
| `customer_contact_methods` | `SIU-` | yes | conditional | tenant_isolation |
| `customer_identity_merges` | `S---` | yes | conditional | tenant_isolation |
| `customer_identity_signals` | `SI--` | yes | conditional | tenant_isolation |
| `customer_notes` | `SIU-` | yes | conditional | scope_isolation |
| `customer_segments` | `S---` | no | no | marketing_read |
| `customer_tags` | `SIU-` | yes | conditional | scope_isolation |
| `customers` | `-IU-` | yes | conditional | tenant_isolation |
| `departments` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `document_links` | `SIU-` | yes | conditional | scope_isolation |
| `document_retention_policies` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
| `document_versions` | `SIU-` | yes | conditional | scope_isolation |
| `documents` | `SIU-` | yes | conditional | scope_isolation |
| `events` | `S---` | no | no | audit_insert, audit_read, events_money_accounts_read |
| `exchange_rate_adjustments` | `SI--` | yes | conditional | scope_insert, scope_read |
| `exchange_rates` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `expenses` | `SI--` | yes | conditional | scope_insert, scope_read, scope_update |
| `feature_entitlements` | `S---` | no | no | read_all_authenticated |
| `feature_groups` | `S---` | no | no | tenant_read |
| `financial_accounts` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
| `holidays` | `SIU-` | yes | conditional | tenant_isolation |
| `internal_supplier_links` | `SIU-` | yes | conditional | tenant_isolation |
| `invoices` | `SIU-` | yes | conditional | scope_isolation |
| `journal_entries` | `S---` | no | no | scope_delete, scope_insert, scope_read, scope_update |
| `journal_entry_lines` | `S---` | no | no | scope_delete, scope_insert, scope_read, scope_update |
| `languages` | `S---` | no | no | read_all_authenticated |
| `lead_assignments` | `SIU-` | yes | conditional | scope_isolation |
| `lead_interactions` | `SI--` | yes | conditional | scope_isolation |
| `lead_tags` | `SIU-` | yes | conditional | scope_isolation |
| `leads` | `SIU-` | yes | conditional | scope_isolation |
| `marketing_campaigns` | `SIU-` | yes | conditional | scope_isolation |
| `nationalities` | `S---` | no | no | read_all_authenticated |
| `notification_deliveries` | `S---` | no | no | scope_isolation |
| `notifications` | `S---` | no | no | scope_isolation |
| `offline_conversion_deliveries` | `S---` | no | no | tenant_isolation |
| `offline_conversions` | `SIU-` | yes | conditional | scope_isolation |
| `otp_challenges` | `S---` | no | no | owner_only |
| `passengers` | `SIU-` | yes | conditional | tenant_isolation |
| `payment_allocations` | `SIU-` | yes | conditional | scope_isolation |
| `payments` | `-I--` | yes | conditional | scope_isolation |
| `permissions` | `S---` | no | no | read_all_authenticated |
| `pilgrimage_price_caps` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
| `pilgrimage_season_places` | `SI--` | yes | conditional | scope_insert, scope_read, scope_update |
| `quotation_items` | `SIU-` | yes | conditional | scope_isolation |
| `quotations` | `SIU-` | yes | conditional | scope_isolation |
| `receipts` | `SIU-` | yes | conditional | scope_isolation |
| `refunds` | `-I--` | yes | conditional | scope_isolation |
| `role_permissions` | `S---` | no | no | read_all_authenticated |
| `roles` | `S---` | no | no | read_all_authenticated |
| `sales_targets` | `S---` | no | no | scope_read |
| `security_events` | `S---` | no | no | audit_insert, audit_read |
| `service_requests` | `SIU-` | yes | conditional | scope_isolation |
| `subscription_payment_proofs` | `SIU-` | no | no | scope_insert, scope_read, scope_update |
| `subscription_plans` | `S---` | no | no | read_all_authenticated |
| `subscriptions` | `SIU-` | no | no | scope_delete, scope_insert, scope_read, scope_update |
| `suppliers` | `-IU-` | yes | conditional | tenant_isolation |
| `tasks` | `SIU-` | yes | conditional | scope_isolation |
| `tenant_features` | `S---` | no | no | tenant_read |
| `tenant_settings` | `S---` | no | no | tenant_read |
| `tenants` | `SI--` | no | no | scope_delete, scope_insert, scope_read, scope_update |
| `totp_enrollments` | `SIU-` | no | no | owner_only |
| `trip_package_lines` | `S---` | no | no | scope_read |
| `trip_packages` | `S---` | no | no | scope_read |
| `trusted_devices` | `SIU-` | no | no | owner_only |
| `usage_counters` | `S---` | no | no | tenant_isolation |
| `user_branch_assignments` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `user_permission_grants` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
| `user_reminder_preferences` | `S---` | no | no | own_read |
| `user_role_assignments` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |
| `users` | `SIU-` | yes | conditional | scope_delete, scope_insert, scope_read, scope_update |

## 5. Known exposure a client author must design around

- **SEC-2 (open, owner decision).** A role holding only VIEW permissions can UPDATE *descriptive*
  columns of rows already in its read scope. Reproduced: a `trainee` holding
  `CREATE_LEAD=f, CLOSE_LEAD=f` renamed the lead assigned to them. BOUNDED -- the same trainee
  could not see or edit a colleague-owned complaint (0 rows, `UPDATE 0`). Status transitions,
  monetary columns, acquisition attribution and assignment history are all separately guarded, so
  what remains reachable is non-governed descriptive text within scope.
- **No DELETE anywhere.** `authenticated` holds DELETE on zero tables. A client cannot destroy
  a row through any door; archival is an explicit, permissioned act.
- **Excluded on purpose (API-1).** `record_event` (audit forgery), `authorize` /
  `has_permission` / `current_tenant_id` (a permission-probing oracle) and every `platform_*`
  function are NOT exposed. A client cannot mint audit rows, probe the permission matrix, or
  elevate its own subscription.

## 6. What this contract does NOT establish

- Request-field SEMANTICS. Types and defaults are derived; what a field means to the business is
  in canon, not in `pg_catalog`.
- Remedies for business errors. The `raises` column counts the raise sites in each
  implementation; it does not say what a client should do about each one.
- Endpoints with `http = --` are NOT proven reachable. pgTAP proves database behaviour; only an
  HTTP suite proves the browser-facing door. API-1 was 600 green pgTAP assertions over an entirely
  unreachable API, and that is the standing reason this column exists.
- `http = yes` is a REPOSITORY fact and NOT an execution fact. It is derived from suite SOURCE
  TEXT, so it establishes that a suite is written to call the endpoint -- not that the call ran,
  returned, or was even reached on the last run. The execution fact lives in the suite's own
  pass/fail output, which is recorded in the session report. Keeping these two evidence classes
  apart is the point: on 2026-08-26 a repository-only guard's CLEAN was read as live parity while
  the local database sat 29 migrations behind.
- **This whole file describes ONE database** -- the local one it was generated from. It is not
  evidence about Primary. `scripts/check_database_parity.ps1` (Check L4/P4, PAR-3) is what
  compares the two, across all ten structural surfaces.
