# Event Catalog

Version: 0.2
Status: Draft
Canonical: Yes

---

# Purpose

This document defines ORVION's meaningful immutable events.

Events are used to understand the full history of a lead, customer, booking, payment, document, subscription, and security action.

---

# Event Principles

- Every important business action creates an event.
- Events are immutable.
- Events are not physically deleted.
- Events are tenant-scoped where applicable.
- Events must identify actor, target entity, timestamp, and event type.
- Events should record meaningful business milestones, not every UI click.
- Events support timeline views, audit, notifications, reporting, and troubleshooting.
- Canonical event-entity linkage uses the polymorphic entity_type / entity_id pattern as specified in 31_schema_draft.md (see Review Required item #1).

---

# Event Severity

## info

Normal business event.

## warning

Needs attention but does not block the system.

## risk

Business or financial risk was accepted.

## security

Authentication, authorization, or permission event.

## critical

Sensitive or high-impact action.

---

# Event Payload Rule

Event payload may store structured context, but it must not become the primary database model.

Examples of acceptable payload:

- Previous status
- New status
- Reason
- Amount snapshot
- Assignment target
- Approval source
- External delivery response

Do not store full entity records only inside event payload.

---

# Lead Events

## lead_created

Created when a new lead enters the system.

Severity: info

Triggers:

- New lead from call, WhatsApp, website form, Google Ads, Meta Ads, or manual entry

## lead_assigned

Created when a lead is assigned to an employee.

Severity: info

Triggers:

- Round-robin assignment
- Manual assignment

## lead_reassigned

Created when a lead moves from one employee to another.

Severity: warning

Triggers:

- SLA failure
- Manager reassignment
- Employee unavailability

## lead_sla_warning

Created when a lead remains unhandled after the first SLA window.

Severity: warning

Triggers:

- 15 minutes without qualifying interaction

## lead_contacted

Created when valid customer contact is recorded.

Severity: info

Triggers:

- Phone call
- WhatsApp message
- Customer reply
- Chat opened

## lead_qualified

Created when customer intent is confirmed.

Severity: info

## lead_quotation_sent

Created when quotation is sent.

Severity: info

## lead_negotiation_started

Created when customer enters negotiation.

Severity: info

## lead_won

Created when customer agrees to proceed.

Severity: info

## lead_converted

Created when lead becomes a customer and/or booking.

Severity: info

## lead_lost

Created when lead closes without sale.

Severity: info

Requires:

- Closure reason

## lead_marked_spam

Created when lead is classified as spam.

Severity: warning

## lead_marked_duplicate

Created when lead is linked to an existing customer or lead.

Severity: warning

## lead_reopened

Created when a closed lead is reopened.

Severity: warning

Requires:

- Reopen reason
- Authorized actor

---

# Customer Events

## customer_created

Created when a customer record is approved.

Severity: info

## customer_contact_added

Created when contact method is added.

Severity: info

## customer_identity_match_found

Created when duplicate identity signals are detected.

Severity: warning

## customer_identity_merged

Created when identity records are merged or linked.

Severity: critical

Requires:

- Authorized actor
- Source record
- Target record
- Reason

## customer_cross_branch_activity_detected

Created when customer activity exists in another branch.

Severity: info

---

# Organization And User Events

## branch_created

Severity: info

## branch_changed

Severity: info

Recorded on every branch edit that changes the name, type, phone, address or active state, with the previous and current values in the payload (SPEC-353, `app.emit_branch_change`), as `department_changed` already is for departments. An edit that changes none of them records nothing.

## department_created

Severity: info

## department_changed

Severity: info

## user_created

Severity: info

## user_deactivated

Severity: security

Its reason is the one given to `public.set_user_active` (`20261223100000`) or to `public.request_user_security_action`
(`20261224100000`), or empty.

## user_reactivated

Severity: security

## user_identity_bound

Severity: security

## user_branch_transfer_started

Severity: info

## user_branch_transfer_completed

Severity: info

## user_branch_assignment_changed

Severity: security

## role_assigned

Severity: security

## role_removed

Severity: security

## permission_granted

Severity: security

## permission_revoked

Severity: security

`permission_granted` and `permission_revoked` are created when a user permission grant takes or leaves effect. When a live grant moves to another user, permission, effect or tenant, the old row is recorded leaving effect and the new row taking effect (RBAC-7, SPEC-307); an edit that changes no effect, such as a reason, records nothing.

## feature_switched

Severity: security

A company switched one feature (permission key) on or off for all its users, through `public.switch_features` (SPEC-369). Only a real change records it.

## feature_group_changed

Severity: info

A company added, renamed, reordered or removed a feature group, or moved a feature to another group (SPEC-369). A group never decides access.

## list_value_changed

Severity: info

A company added, renamed, reordered or retired a value of one of its own lists, through `public.save_list_value` (SPEC-369).

## user_details_changed

Severity: info

A member's name or phone changed, by an administrator or, for the own phone, through `public.set_my_phone` (`20261223100000`). The payload names the changed fields and never holds their values.

## company_details_changed

Severity: info

A company changed its name, legal name, phone, email or default currency, through `public.update_company_details` or directly (`20261223100000`). The payload holds the previous and the current values.

## trip_package_saved

Severity: info

A trip package was saved, new or changed (`20261227160000`). It holds the number of lines and whether the package was and is active or retired, and no price.

## branch_hours_changed

Severity: info

A branch's opening hours changed, through `public.set_branch_hours` (one entry for one save) or by a direct write of one period (`20261227090000`). The payload holds the hours of each affected day before and after.

## holiday_changed

Severity: info

A holiday was added, changed or removed, for the whole company or for one branch (`20261227090000`). The payload holds its name, date, yearly mark and branch before and after; an added one has no value before, a removed one none after.

---

# Booking Events

## booking_created

Created when a booking is opened from lead, customer, or manual request.

Severity: info

## booking_submitted_for_approval

Created when booking is submitted for approval.

Severity: info

## booking_confirmed

Severity: info

## booking_in_progress

Severity: info

## booking_issued

Severity: info

## booking_voided

Severity: warning

## booking_reissue_started

Severity: warning

## booking_refunded

Severity: warning

## booking_completed

Severity: info

## booking_cancelled

Severity: warning

Requires:

- Cancellation reason

## trip_link_created

Severity: info

A member made a private link for the customer of a booking (`20261227170000`). It holds the link's id and its last day, never the code.

## trip_links_stopped

Severity: info

The open links of a booking were stopped, by a member or because the booking passed to another customer (`customer_changed`) or the company switched the feature off (`feature_switched`). It holds how many were stopped and, when no member asked for it, why. Stopping when none is open leaves no entry.

---

# Booking Item Events

## booking_item_created

Severity: info

## booking_item_pending

Severity: info

## booking_item_confirmed

Severity: info

## booking_item_in_progress

Severity: info

## booking_item_completed

Severity: info

## booking_item_sub_status_changed

Severity: info

Requires:

- Previous sub-status
- New sub-status

## booking_item_supplier_assigned

Severity: info

Created when the supplier of a booked service is set, changed or taken off (`20261227150000`), with the supplier before and after.

## booking_item_cost_entered

Severity: info

Created when an unlocked cost changes, or its currency does while it has a cost. It holds no amount: who may read the booked service may read its events, and the cost needs `VIEW_FINANCIAL_DOCUMENTS`.

## booking_item_cost_locked

Severity: critical

## booking_item_locked_cost_edited

Severity: critical

Requires:

- Previous cost
- New cost
- Reason

The entry records who and when. The three required values are not recorded yet: they need a store that ordinary staff cannot read, and come with the form that edits a locked cost.
- Authorized actor

## booking_item_risk_flag_created

Severity: risk

Triggers:

- Issuance before full collection

Requires:

- Permission used
- Customer balance snapshot
- Reason

## booking_item_cancelled

Severity: warning

Requires:

- Cancellation reason

## booking_item_no_show_recorded

Severity: warning

## booking_item_reassigned

Created whenever responsibility moves away from an occupied booking-item owner field. Requires previous/new owners, actor, reason, and time. Severity: warning.

## finance_approval_requirement_withdrawn

Created when an authorized actor withdraws a still-pending finance requirement. Requires actor, reason, previous/new state, and closure of the pending approval request. Severity: critical.

---

# Passenger Events

## passenger_created

Severity: info

## passenger_document_added

Severity: info

## passenger_passport_expiry_warning

Severity: warning

## booking_item_passenger_linked

Created when a passenger joins a booking-item manifest. After issue, requires correction reason and actor. Severity: info.

## booking_item_passenger_replaced

Created when a manifest row changes passenger. Requires previous/new passenger and, after issue, correction reason and actor. Severity: warning.

## booking_item_passenger_removed

Created when a passenger leaves a booking-item manifest. After issue, requires correction reason and actor. Severity: warning.

## document_legal_hold_placed / document_legal_hold_released

Created for each legal-hold transition with actor and reason. Both are critical because they change destruction eligibility.

## document_retention_policy_changed

Created for each creation or change of a document type's retention policy (type, period, active flag or reason), on every door, with the actor and the previous and current values; an update that moves none of them records nothing. Critical because a period decides destruction eligibility, as the legal hold does (RET-4, SPEC-305).

---

# Supplier Events

## supplier_created

Severity: info

## supplier_assigned_to_booking_item

Severity: info

## internal_supplier_linked

Severity: info

Created by every internal supplier link, through `app.link_internal_supplier` or the table door, with the actor, the link id and the provider and requester org units, and the reason the RPC was given (ISL-1, SPEC-308). A link is never changed or deleted: a new provider is a new link (ISL-2).

## supplier_credit_threshold_exceeded

Created when a supplier's outstanding payable, in the currency its credit ceiling is denominated in, rises above that ceiling. The ceiling WARNS; it never refuses (owner decision 2026-09-04, SUP-4b). Emitted once per breach, not once per write: it is suppressed while the most recent threshold event for the supplier is already this one.

Severity: warning

Triggers:

- a booking-item cost becoming or remaining locked against the supplier
- a supplier payment being recorded, changed or removed

## supplier_credit_threshold_cleared

Created when a supplier previously over its ceiling falls back to or below it. Exists so a later breach alerts again; without it the first breach would silence the supplier forever.

Severity: info

---

# Finance Events

## invoice_voided

Created when an ORVION invoice is voided internally, through `app.void_invoice` or the equivalent table write. Carries NO external or tax meaning: ORVION performs no cancellation with any tax authority, and the payload states `external_effect: none` explicitly. Refused, and therefore never emitted, once payment is allocated to the invoice or once the document has been accepted externally.

Severity: warning

Triggers:

- an invoice moving to `voided` from `draft`, `issued` or `overdue`

## customer_credit_threshold_exceeded

Created when a customer's outstanding receivable rises above the credit ceiling configured on that customer. Exposure held in other currencies is CONVERTED into the ceiling's currency at the tenant's latest manual rate at or before the evaluation instant; any currency with no usable rate is REPORTED in the payload as `unconvertible_currencies` rather than dropped. The ceiling WARNS; it never refuses (owner decision 2026-09-04, CUST-3). Emitted once per breach, not once per write: it is suppressed while the most recent threshold event for the customer is already this one.

Severity: warning

Triggers:

- an invoice for the customer being created, changed or removed
- a customer payment being recorded, changed or removed
- a completed customer refund being recorded, changed or removed

## customer_credit_threshold_cleared

Created when a customer previously over its ceiling falls back to or below it. Exists so a later breach alerts again; without it the first breach would silence the customer forever.

Severity: info

## finance_approval_requested

Severity: info

## finance_approval_approved

Severity: critical

Effects:

- Allows controlled execution gate
- May lock cost

## finance_approval_rejected

Severity: warning

## finance_approval_cancelled

Severity: warning

## finance_approval_resubmitted

Severity: info

## approval_requested

Severity: info

Triggers:

- Any `approval_requests` row created for an `approval_type_code` other than `finance_execution_approval`, which continues to use `finance_approval_requested`

## approval_approved

Severity: critical

## approval_rejected

Severity: warning

## approval_cancelled

Severity: warning

## approval_resubmitted

Severity: info

## payment_recorded

Severity: info

## payment_allocation_created

Severity: info

Requires:

- Invoice
- Payment
- Allocated amount

## payment_allocation_amount_changed

Severity: warning

Requires:

- Payment allocation
- Allocated amount before and after

## receipt_issued

Severity: info

## invoice_created

Severity: info

## refund_requested

Severity: warning

## refund_approved

Severity: info

## refund_rejected

Severity: info

## refund_cancelled

Severity: info

## refund_processing

Severity: info

## refund_completed

Severity: info

## journal_entry_created

Severity: info

## exchange_rate_set

Severity: critical

Created by every set of a rate and every change of its pair, rate or instant, with the rate id and the previous and current pair, rate and instant; previous is null when the rate is first set, and an update that moves none of them records nothing (FX-5, FX-6, SPEC-307). A rate that recorded money cites is never changed: a new rate is set and an `exchange_rate_adjustments` row records the correction.

## exchange_rate_adjustment_created

Severity: critical

Requires:

- Original rate
- New rate
- Affected booking item
- Reason

## financial_account_created

Severity: info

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

## company_asset_created

Severity: info

---

# Document Events

## document_uploaded

Severity: info

Recorded when the document's first file is confirmed in storage, not when its details are saved (SPEC-378).

## document_linked

Severity: info

Created when `app.upload_document` links the document it has just created, and when a link is moved by UPDATE to another document or target, with the link id and the previous and current document and target; an update that moves neither records nothing (DOC-10, SPEC-306). A new link is attributed by its own `created_by`.

## document_version_created

Severity: info

Recorded when the version's file is confirmed in storage (SPEC-378).

## document_archived

Severity: warning

Requires:

- Archive reason

## document_superseded

Severity: info

## document_expiry_warning

Severity: warning

---

# Notification Events

## notification_created

Severity: info

## notification_sent

Severity: info

## notification_failed

Severity: warning

## notification_read

Severity: info

---

# Subscription Events

## subscription_created

Severity: info

## subscription_activated

Severity: info

## subscription_entered_grace_period

Severity: warning

## subscription_entered_read_only

Severity: warning

## subscription_suspended

Severity: critical

## subscription_cancelled

Severity: warning

## subscription_expired

Severity: warning

## subscription_reactivated

Severity: info

## subscription_payment_proof_uploaded

Severity: info

## subscription_payment_approved

Severity: critical

## subscription_payment_rejected

Severity: warning

---

# Authentication And Security Events

## login_attempt

Severity: security

## login_success

Severity: security

## login_failure

Severity: security

## otp_requested

Severity: security

## otp_verified

Severity: security

## otp_failed

Severity: security

## otp_expired

Severity: security

## totp_enrolled

Severity: security

## totp_challenge_success

Severity: security

## totp_challenge_failure

Severity: security

## trusted_device_created

Severity: security

## trusted_device_revoked

Severity: security

## trusted_device_expired

Severity: security

## trusted_device_reverified

Severity: security

## password_changed

Severity: security

## password_reset

Severity: security

## totp_reset

Severity: security

## user_invited

Severity: security

An administrator asked for an invitation e-mail to a member who has no sign-in identity yet (`20261224100000`). It records
the request, not the delivery of the e-mail; `user_identity_bound` records that the member claimed the account.

## account_locked

Severity: security

---

# Offline Conversion Events

## attribution_click_captured

Severity: info

## offline_conversion_created

Severity: info

## offline_conversion_send_attempted

Severity: info

## offline_conversion_sent

Severity: info

## offline_conversion_failed

Severity: warning

## offline_conversion_retried

Severity: warning

---

# Task Events

## task_created

Severity: info

## task_assigned

Severity: info

## task_completed

Severity: info

## task_cancelled

Severity: warning

## task_overdue

Severity: warning

---

# Complaint Events

## complaint_created

Severity: warning

## complaint_acknowledged

Severity: info

## complaint_in_progress

Severity: info

## complaint_awaiting_customer

Severity: info

## complaint_awaiting_supplier

Severity: info

## complaint_resolved

Severity: info

## complaint_closed

Severity: info

## complaint_reopened

Severity: warning

Requires:

- Reopen reason
- Authorized actor

---

# Service Request Events

## service_request_created

Severity: info

## service_request_in_progress

Severity: info

## service_request_awaiting_customer

Severity: info

## service_request_awaiting_supplier

Severity: info

## service_request_resolved

Severity: info

## service_request_closed

Severity: info

## service_request_reopened

Severity: warning

Requires:

- Reopen reason
- Authorized actor

---

# Quotation Events

## quotation_created

Severity: info

## quotation_sent

Severity: info

## quotation_accepted

Severity: info

Effects:

- May produce a Booking referencing the Quotation via `bookings.quotation_id`

## quotation_rejected

Severity: info

## quotation_expired

Severity: warning

## quotation_cancelled

Severity: warning

## quotation_revised

Severity: info

## quotation_line_corrected

Severity: info

Created on a draft quotation when one of its lines is changed or taken off, with the line, its service and currency, and its quantity, unit price and description before and after; `after` is empty for a line taken off.

## quotation_renewed

Severity: info

---

# Conversation Events

## conversation_started

Severity: info

## conversation_assigned

Severity: info

## conversation_escalated

Severity: warning

## conversation_closed

Severity: info

## conversation_reopened

Severity: warning

Requires:

- Reopen reason
- Authorized actor

## conversation_message_received

Severity: info

Created by every inbound conversation message, through `app.send_conversation_message` or the table door, on its conversation, with the actor (none on a session-less integration path), the message id and its direction; the conversation's `updated_at` moves with it (CHAT-3, SPEC-309). On a signed-in door the message's time is the clock's, never the caller's (CHAT-4).

## conversation_message_sent

Severity: info

Created by every outbound conversation message, through `app.send_conversation_message` or the table door, on its conversation, with the actor (none on a session-less integration path), the message id and its direction; the conversation's `updated_at` moves with it (CHAT-3, SPEC-309). On a signed-in door the message's time is the clock's, never the caller's (CHAT-4).

---

# Marketing Campaign Events

## marketing_campaign_created

Severity: info

## marketing_campaign_activated

Severity: info

## marketing_campaign_paused

Severity: info

## marketing_campaign_ended

Severity: info

## marketing_campaign_archived

Severity: info

---

# Events Not Required

The following do not require events unless they cause a business state change:

- Opening a page
- Sorting a table
- Typing without saving
- Hovering UI elements
- Failed client-side validation before submission

---

# Next Step

Create `28_permissions_matrix.md`.

---

# As-built additions & alignments (2026-07-17, evidence-backed sync)

Implementation (Phases 5–7 RPCs) extended the vocabulary beyond v0.2; the emitted codes are the
as-built truth (empty DB, no rename cost). Renamed in place above (unused draft names → emitted
names): internal_supplier_link_created → internal_supplier_linked; receipt_created →
receipt_issued; refund_created → refund_requested. Added below (emitted by issue_invoice /
record_payment / record_supplier_payment):

## invoice_issued

Invoice moved to issued.

## invoice_partially_paid

Invoice partially settled by payment allocation.

## invoice_paid

Invoice fully settled.

## supplier_payment_recorded

Supplier payment recorded against payable.
