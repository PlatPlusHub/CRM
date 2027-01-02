# Permissions Matrix

Version: 0.2
Status: Draft
Canonical: Yes

---

# Purpose

This document defines ORVION's first permission model before database schema design.

Permissions must support all company departments while keeping tenant, branch, department, assignment, and subscription boundaries clear.

---

# Permission Principles

- Tenant isolation is mandatory.
- Role alone is not enough.
- Permission checks must consider scope.
- Subscription plan can disable features even if a user has role permission.
- Sensitive operations require explicit permission.
- Every permission change creates a security event.
- Every sensitive permission use creates an event.

---

# Scope Types

## tenant

Applies across the whole company tenant.

## branch

Applies only inside one branch.

## department

Applies only inside one department in one branch.

## assigned

Applies only to records assigned to the user.

## platform

Applies to ORVION platform administration, not tenant operations.

---

# Role Model

## owner

Tenant-level owner.

Can manage company-level settings and high-authority actions.

## ceo

Tenant-level executive user.

Can view and manage company operations across branches according to permissions.

## branch_manager

Branch-level manager.

Can view and manage their branch operations.

## department_manager

Department-level manager inside one branch.

Can manage employees and work inside their department and branch only.

## finance_manager

Finance authority.

Can approve finance actions, set exchange rates, and manage finance-sensitive operations.

## senior_employee

Operational senior user.

Can handle assigned work and may receive limited supervisory permissions.

## employee

Standard operational user.

Can handle assigned work.

## trainee

Restricted user.

Can view or perform limited actions only.

## system_administrator

Platform-level or tenant technical administrator depending on scope.

High-risk authentication required.

**Reserved (SYSADMIN-1, owner decision 2026-09-01).** The role holds no permission in the seed, and ORVION invents none for it. The `Optional` cells in the Organization Permissions table are not grants: a capability reaches a holder of this role only through an explicit per-user grant (ADR-0027). Asserted by `138_reserved_role_holds_no_permission_test.sql`.

---

# Feature Access By Plan

| Feature | Starter | Professional | Enterprise |
| --- | --- | --- | --- |
| CRM | Yes | Yes | Yes |
| Customers | Yes | Yes | Yes |
| Booking | No | Yes | Yes |
| Documents | No | Yes | Yes |
| Suppliers | No | Yes | Yes |
| Finance Lite | No | Yes | Yes |
| Full Finance | No | No | Yes |
| Basic Reporting | Limited | Yes | Yes |
| Advanced Dashboards | No | No | Yes |
| API Read Only | No | Yes | Yes |
| API Full | No | No | Yes |
| Automation | No | Limited | Yes |
| Integrations | No | Limited | Yes |
| Offline Conversion | No | Limited | Yes |
| AI Dashboard | No | No | Yes |
| Multi Branch | No | Limited | Yes |

Plan denial overrides user role permission.

---

# CRM Permissions

| Permission | Owner | CEO | Branch Manager | Department Manager | Senior Employee | Employee | Trainee | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CREATE_LEAD | Yes | Yes | Yes | Yes | Yes | Yes | Limited | branch/department |
| ASSIGN_LEAD | Yes | Yes | Yes | Yes | Optional | No | No | branch/department |
| REASSIGN_LEAD | Yes | Yes | Yes | Yes | Optional | No | No | branch/department |
| CLOSE_LEAD | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |
| VIEW_ASSIGNED_LEADS | Yes | Yes | Yes | Yes | Yes | Yes | Limited | assigned |
| VIEW_DEPARTMENT_QUEUE | Yes | Yes | Yes | Yes | Optional | No | No | department |
| CREATE_CUSTOMER | Yes | Yes | Yes | Yes | Yes | Yes | No | branch/department |
| MERGE_CUSTOMER_IDENTITY | Yes | Yes | Optional | No | No | No | No | tenant |

Notes:

- Sales employee sees assigned leads only by default.
- Department queue visibility requires explicit permission.
- Customer merge is sensitive and must create event.

---

# CRM Extension Permissions

| Permission | Owner | CEO | Branch Manager | Department Manager | Senior Employee | Employee | Trainee | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CREATE_TASK | Yes | Yes | Yes | Yes | Yes | Yes | Limited | branch/department |
| ASSIGN_TASK | Yes | Yes | Yes | Yes | Optional | No | No | branch/department |
| COMPLETE_TASK | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned |
| VIEW_ASSIGNED_TASKS | Yes | Yes | Yes | Yes | Yes | Yes | Limited | assigned |
| VIEW_DEPARTMENT_TASK_QUEUE | Yes | Yes | Yes | Yes | Optional | No | No | department |
| CREATE_COMPLAINT | Yes | Yes | Yes | Yes | Yes | Yes | No | branch/department |
| RESOLVE_COMPLAINT | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |
| VIEW_COMPLAINT | Yes | Yes | Yes | Yes | Yes | Assigned only | Limited | assigned/department |
| CREATE_SERVICE_REQUEST | Yes | Yes | Yes | Yes | Yes | Yes | No | branch/department |
| RESOLVE_SERVICE_REQUEST | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |
| VIEW_SERVICE_REQUEST | Yes | Yes | Yes | Yes | Yes | Assigned only | Limited | assigned/department |
| CREATE_QUOTATION | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |
| SEND_QUOTATION | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned |
| ACCEPT_QUOTATION | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned |
| VIEW_CONVERSATION | Yes | Yes | Yes | Yes | Yes | Assigned only | Limited | assigned/department |
| SEND_MESSAGE | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned |
| ESCALATE_CONVERSATION | Yes | Yes | Yes | Yes | Optional | No | No | department |
| CLOSE_CONVERSATION | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned |

Notes:

- Task, Complaint, Service Request, Quotation, and Conversation permissions follow the same assigned/department visibility pattern already established for Leads in the CRM Permissions table above.
- Accepting a Quotation records the customer's decision and is performed by the assigned employee, consistent with the CLOSE_LEAD pattern.

---

# Booking Permissions

| Permission | Owner | CEO | Branch Manager | Department Manager | Finance Manager | Senior Employee | Employee | Trainee | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CREATE_BOOKING | Yes | Yes | Yes | Yes | No | Yes | Assigned only | No | branch/department |
| CREATE_BOOKING_ITEM | Yes | Yes | Yes | Yes | No | Yes | Assigned only | No | branch/department |
| REASSIGN_BOOKING_ITEM | Yes | Yes | Yes | Yes | No | No | No | No | branch/department |
| CORRECT_PASSENGER_MANIFEST | Yes | Yes | Yes | Yes | Yes | No | No | No | branch/department |
| APPROVE_BOOKING | Yes | Yes | Yes | Yes | No | No | No | No | branch/department |
| ISSUE_BOOKING | Yes | Yes | Yes | No | Yes | No | No | No | branch/department |
| CANCEL_BOOKING | Yes | Yes | Yes | No | Yes | No | No | No | branch/department |
| REFUND_BOOKING | Yes | Yes | Yes | No | Yes | No | No | No | branch/department |
| REISSUE_BOOKING | Yes | Yes | Yes | No | Yes | No | No | No | branch/department |
| UPDATE_BOOKING_ITEM_STATUS | Yes | Yes | Yes | Yes | No | Yes | Assigned only | No | assigned/department |
| ASSIGN_SUPPLIER | Yes | Yes | Yes | Yes | Optional | Yes | Optional | No | branch/department |
| ENTER_SELLING_PRICE | Yes | Yes | Yes | Yes | Optional | Yes | Assigned only | No | assigned |
| ENTER_COST | Yes | Yes | Yes | Yes | Optional | Yes | Assigned only | No | assigned |
| ALLOW_ISSUE_WITH_NEGATIVE_BALANCE | Yes | Yes | Yes | No | Yes | No | No | No | branch/tenant |
| SHARE_TRIP_LINK | Yes | Yes | Yes | Yes | No | Yes | Yes | No | branch/department |

Notes:

- Issuing before full collection requires explicit permission and creates risk flag event.
- Department Manager does not receive negative balance issuance permission by default.
- A passenger manifest freezes when its booking item reaches `issued`. A post-issue correction requires `CORRECT_PASSENGER_MANIFEST`, a fresh reason, and server-stamped actor/time; finance managers receive this authority because they already control issue/reissue paths.
- The six service-detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs, insurance policies, pilgrimages; SPEC-357) are written under `CREATE_BOOKING_ITEM`, only while the item and its booking are open; there is no client delete, and removal is soft and server-stamped.
- Company assets (SPEC-360) are written under `CREATE_JOURNAL_ENTRY`, unchanged. Their cost (`purchase_amount`) is read only through `app.company_asset_cost` and the view `company_asset_register` by a holder of `VIEW_FINANCIAL_DOCUMENTS`, and is masked for everyone else; which branches' assets a member sees follows `VIEW_ALL_BRANCHES` and branch assignment.
- Filling a booking from its accepted quotation (`public.add_quotation_lines_to_booking`, V1 step 3) asks `CREATE_BOOKING_ITEM` and runs as its caller; each line enters once. When services were already typed by hand the caller names the lines.
- Changing or removing a booked service's supplier asks `ASSIGN_SUPPLIER` (V1 step 3), by any way of writing.
- `SHARE_TRIP_LINK` (V1 step 3) makes and stops the private link of a booking the caller can open. `public.trip_by_link(code)` is the only function a signed-out visitor may run: it returns the agency's contacts, dates, place, services, flights, hotels and how many passports are missing, and never a name, passport, price, cost, supplier, note or reference. A wrong, ended or stopped link, a suspended company and a feature switched off all answer the same nothing. A link can be stopped after the subscription has ended. Links stop for good when the booking passes to another customer and when the company switches the feature off; none is made while it is off. `public.booking_message_number(booking, customer)` returns the one number a message about the booking may go to, only to a person who can open both the booking and its customer; it returns nothing when the booking is another customer's by then, and nothing when another active customer of the company has the same number, and the page then offers no message.
- Moving any occupied booking-item ownership field requires `REASSIGN_BOOKING_ITEM` independently of `CREATE_BOOKING_ITEM`, with a fresh reason and immutable event history. Its role bundle is exactly the existing `REASSIGN_LEAD` population.
- Booking lifecycle authority is capability-driven (ADR-0020): APPROVE_BOOKING governs the booking-level management approval `pending_approval -> confirmed` ("Required approval granted", 26) and is a management act, distinct from the item-level finance execution approval (APPROVE_FINANCE). ISSUE_BOOKING governs `in_progress -> issued` (issuance) and is finance-consequential (owner/ceo/branch_manager/finance_manager); issuing before full collection additionally requires ALLOW_ISSUE_WITH_NEGATIVE_BALANCE and emits the `booking_item_risk_flag_created` risk event capturing the customer balance snapshot. CANCEL_BOOKING governs the post-approval cancellations (`confirmed/in_progress -> cancelled`) and the void (`issued -> void`) and is finance-consequential (owner/ceo/branch_manager/finance_manager); pre-approval cancels (`draft/pending_approval -> cancelled`) stay under CREATE_BOOKING (discarding not-yet-approved work). Every `cancelled` transition requires a cancellation reason (27). REFUND_BOOKING governs `issued -> refunded` and REISSUE_BOOKING governs `issued -> reissue` (both finance-consequential: owner/ceo/branch_manager/finance_manager); completing a re-issuance (`reissue -> issued`) reuses ISSUE_BOOKING, since every transition into `issued` is issuance and runs the negative-balance risk-flag check. This completes the capability-driven booking lifecycle authority set (Submit/Approve/Issue/Cancel/Refund/Reissue) per ADR-0020.

---

# Finance Permissions

| Permission | Owner | CEO | Finance Manager | Branch Manager | Department Manager | Senior Employee | Employee | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| APPROVE_FINANCE | Yes | Yes | Yes | Optional | No | No | No | tenant/branch |
| WITHDRAW_FINANCE_APPROVAL | Yes | Yes | Yes | Optional | No | No | No | tenant/branch |
| EDIT_LOCKED_COST | Yes | Yes | Yes | No | No | No | No | tenant |
| SET_EXCHANGE_RATE | Yes | Yes | Yes | No | No | No | No | tenant |
| CREATE_EXCHANGE_RATE_ADJUSTMENT | Yes | Yes | Yes | No | No | No | No | tenant |
| VIEW_FINANCIAL_DOCUMENTS | Yes | Yes | Yes | Optional | No | Assigned related only | Assigned related only | tenant/branch/assigned |
| CREATE_INVOICE | Yes | Yes | Yes | Optional | No | No | No | tenant |
| CREATE_RECEIPT | Yes | Yes | Yes | Optional | No | No | No | tenant |
| RECORD_PAYMENT | Yes | Yes | Yes | Optional | No | No | No | tenant |
| RECORD_REFUND | Yes | Yes | Yes | Optional | No | No | No | tenant |
| CREATE_JOURNAL_ENTRY | Yes | Yes | Yes | No | No | No | No | tenant |
| REVIEW_APPROVAL_REQUEST | Yes | Yes | Yes | No | No | No | No | tenant |

Notes:

- Assigned employee may view financial documents directly related to their lead/booking.
- Finance approval is required before controlled execution gate.
- A pending finance requirement may be withdrawn only by the same role population that holds `APPROVE_FINANCE`, through `WITHDRAW_FINANCE_APPROVAL`, with a fresh reason and server-stamped actor/time. Granted, executed, or locked-cost history is never rewritten by withdrawal.
- Operations cannot edit locked cost.
- REVIEW_APPROVAL_REQUEST governs `approval_requests` rows whose `approval_type_code` is not `finance_execution_approval` (covered by APPROVE_FINANCE) and not `subscription_approval` (covered by REVIEW_SUBSCRIPTION_PAYMENT) — i.e. `refund_approval`, `discount_approval`, `booking_override`, `manual_price_change`, `sensitive_data_change`. This is a conservative default; per-type role refinement is an open business decision (see `reports/phase-02-prioritized-findings.md`).

---

# Document Permissions

| Permission | Owner | CEO | Branch Manager | Department Manager | Finance Manager | Senior Employee | Employee | Trainee | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UPLOAD_DOCUMENT | Yes | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |
| VIEW_TRAVEL_DOCUMENTS | Yes | Yes | Yes | Yes | Optional | Yes | Assigned only | Limited | assigned/department |
| VIEW_FINANCIAL_DOCUMENTS | Yes | Yes | Optional | No | Yes | Assigned related only | Assigned related only | No | tenant/assigned |
| ARCHIVE_DOCUMENT | Yes | Yes | Yes | Yes | Yes | Optional | No | No | branch/department |
| CREATE_DOCUMENT_VERSION | Yes | Yes | Yes | Yes | Yes | Yes | Assigned only | No | assigned/department |

Notes:

- Incorrect files are archived, not deleted.
- Financial documents require stricter visibility.
- Placing or releasing a document legal hold reuses `MANAGE_TENANT_SETTINGS`. A hold always overrides retention scanning and claiming; both transitions require a reason and emit critical events.

---

# Marketing Permissions

| Permission | Owner | CEO | Branch Manager | Finance Manager | Scope |
| --- | --- | --- | --- | --- | --- |
| MANAGE_MARKETING_CAMPAIGN | Yes | Yes | Optional | No | tenant |
| VIEW_MARKETING_DASHBOARD | Yes | Yes | Optional | Optional | tenant |

Notes:

- Marketing campaigns are tenant-scoped (no branch/department ownership fields exist on `marketing_campaigns`), consistent with `31_schema_draft.md`.

---

# Organization Permissions

| Permission | Owner | CEO | Branch Manager | Department Manager | Finance Manager | System Administrator | Scope |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MANAGE_TENANT_SETTINGS | Yes | Yes | No | No | No | Optional | tenant |
| MANAGE_BRANCHES | Yes | Yes | No | No | No | Optional | tenant |
| MANAGE_DEPARTMENTS | Yes | Yes | Branch only | No | No | Optional | tenant/branch |
| MANAGE_USERS | Yes | Yes | Branch only | Department only | No | Optional | tenant/branch/department |
| MANAGE_ROLES | Yes | Yes | No | No | No | Optional | tenant |
| MANAGE_PERMISSIONS | Yes | Yes | No | No | No | Optional | tenant |
| VIEW_AUDIT_LOG | Yes | Yes | No | No | No | No | tenant |
| VIEW_ALL_BRANCHES | Yes | Yes | No | No | Finance related | Optional | tenant |
| VIEW_BRANCH_DATA | Yes | Yes | Own branch | Own department | Finance related | Optional | branch |

Notes:

- Department Manager manages only their department inside their branch.
- Branch Manager sees all departments inside their branch.
- CEO sees all branches.
- `VIEW_AUDIT_LOG` reads who did what and when across the company through `public.activity_log`; the event payload is not returned (SPEC-369).
- A `MANAGE_PERMISSIONS` holder can switch a feature off for the whole company (`public.switch_features`, SPEC-369). A feature that is off is refused to every user of that company, whatever their role or personal grant. `MANAGE_PERMISSIONS`, `MANAGE_USERS` and `MANAGE_TENANT_SETTINGS` cannot be switched off.

---

# Subscription Permissions

| Permission | Platform Owner | Owner | CEO | System Administrator | Finance Manager |
| --- | --- | --- | --- | --- | --- |
| MANAGE_SUBSCRIPTION | Yes | Limited | Limited | Optional | No |
| REVIEW_SUBSCRIPTION_PAYMENT | Yes | No | No | No | No |
| VIEW_SUBSCRIPTION_STATUS | Yes | Yes | Yes | Optional | Optional |

Notes:

- Subscription proof review is platform owner action.
- Tenant users may upload proof but cannot approve their own subscription renewal.

---

# API Permissions

| Permission | Starter | Professional | Enterprise |
| --- | --- | --- | --- |
| ACCESS_API_READ_ONLY | No | Yes | Yes |
| ACCESS_API_FULL | No | No | Yes |

API access also requires user-level permission and tenant subscription status.

---

# Authentication Requirements By Role

| Role | Required Additional Verification |
| --- | --- |
| owner | TOTP |
| ceo | TOTP |
| finance_manager | TOTP |
| system_administrator | TOTP |
| branch_manager | Email OTP for new device |
| department_manager | Email OTP for new device |
| senior_employee | Email OTP for new device |
| employee | Email OTP for new device |
| trainee | Email OTP for new device |

---

# Read-Only Subscription Mode

When tenant is in read_only mode:

Allowed:

- Login
- View permitted existing data
- Export/download where permission allows
- Upload subscription renewal proof

Blocked:

- Create lead
- Edit lead
- Create customer
- Create booking
- Create booking item
- Upload business document
- Record payment
- Approve finance
- Create journal entry
- Change operational statuses

Platform owner subscription actions remain allowed.

---

# Event Requirements

The following permission actions always create events:

- Role assigned
- Role removed
- Permission granted
- Permission revoked
- Finance approval
- Locked cost edit
- Exchange rate set
- Exchange rate adjustment
- Negative balance issuance
- Customer identity merge
- Subscription approval
- Document archive
- Lead reassignment

---

# Read Scope Enforcement

Implemented by SPEC-137 (`202607051400_read_scope_model.sql`). Until then the five scope types above
were declarative only: every RLS policy resolved to `tenant_id`, and none of the `VIEW_*` permissions
was enforced anywhere.

A row in a scope-bearing table (`leads`, `bookings`, `booking_items`, `tasks`, `conversations`,
`complaints`, `service_requests`, `quotations`) is readable when **any** of:

| Scope | Condition |
| --- | --- |
| tenant | the caller holds `VIEW_ALL_BRANCHES` |
| assigned | the caller is one of the row's responsible users |
| branch | the row's branch is one the caller works in or governs, **and** the caller holds `VIEW_BRANCH_DATA` |
| department | the row's branch is visible **and** the row's department is one the caller belongs to **and** the caller holds that entity's department-read permission |

Derived children (`conversation_messages`, `quotation_items`, `booking_item_passengers`,
`lead_interactions`, `lead_assignments`) inherit their parent's scope through an `exists` check; they
carry no scope columns, so no second source of truth exists to disagree. Financial records
(`invoices`, `payments`, `receipts`, `refunds`, `payment_allocations`) resolve through
`VIEW_FINANCIAL_DOCUMENTS` **or** a visible related booking, which is the "assigned employee may view
financial documents directly related to their lead/booking" rule in the Finance notes above.

`customers` is branch-scoped since SPEC-356 (register BRANCH-3), under the owner's instruction of
2026-12-08 that each branch is completely independent and only a company-wide manager sees every
branch. This supersedes the earlier rule that the master row stayed tenant-wide. A returning customer
still cannot be duplicated: phone uniqueness stays tenant-wide, so a second branch is refused, which
reveals only that the customer exists (tracked to the G24 review). See §Account Control and Branch
Customers.

## Amendments ratified with this model (owner directives 2026-08-24 and 2026-09-02)

1. **Department visibility is granted to `employee` and `senior_employee` by default.** The CRM table
   above marks Employee "No" for `VIEW_DEPARTMENT_QUEUE`. The owner requires that a colleague in the
   same department can continue serving a customer when the assigned employee is absent, and that
   assignment must never mean sole visibility. The mechanism remains permission-gated exactly as the
   note "Department queue visibility requires explicit permission" specifies — only the default grant
   changed. `trainee` is still excluded, which is what keeps the restricted-user boundary real.
2. **`VIEW_DEPARTMENT_RECORDS` is added.** Canon names a `VIEW_*` permission for leads, tasks,
   conversations, complaints and service requests, and none for bookings, booking items or
   quotations. Rather than stretch `VIEW_DEPARTMENT_QUEUE` (a leads concept) over a booking, this
   permission is the department-read gate for those three. Granted to the same roles.
3. **`VIEW_BRANCH_DATA` is granted to `branch_manager`.** The Organization table records "Own branch"
   for that role, but the seed gave the permission to `owner` and `ceo` only — which would have left
   a branch manager seeing just their own department. Department managers are still excluded, per
   "Department Manager manages only their department inside their branch".
4. **`user_role_assignments.scope_type` is constrained** to `tenant` / `branch` / `department` /
   `platform`, and a branch- or department-scoped assignment must carry its qualifying id. `assigned`
   is excluded: it describes a permission's reach over records, not a scope a role can be granted at.
5. **`MANAGE_SUPPLIER_CREDIT` is added (owner directive 2026-09-02, SUP-3).** Setting a supplier's
   credit limit was an incidental consequence of `ASSIGN_SUPPLIER`, which canon scopes
   "branch/department" for ordinary supplier work. The owner ruled that supplier credit-limit
   management is a Finance authority in its own right, that **`finance_manager` must hold it**, and
   that it must be **independently grantable and revocable** — the general principle being that every
   capability should ultimately be representable by its own permission, so it can be granted per user
   from the administrative dashboard. Granted to **owner, ceo, finance_manager** — the same set this
   matrix already gives `EDIT_LOCKED_COST`, the nearest restricted financial authority. Plan-gated at
   `finance_lite`, matching `VIEW_FINANCIAL_DOCUMENTS`, because a plan that entitled the write without
   the read would reproduce SUP-2 at the plan tier.
   **The three permissions are orthogonal and none implies another:** `ASSIGN_SUPPLIER` administers
   the supplier record and not its ceiling; `MANAGE_SUPPLIER_CREDIT` sets the ceiling and nothing
   else; `VIEW_FINANCIAL_DOCUMENTS` reads the figure and confers no write authority. A statement
   changing the ceiling **and** another column therefore requires both of the first two. Implemented
   by `202607059700`; pinned by `supabase/tests/91_supplier_credit_permission_test.sql`.
   `MANAGE_SUPPLIER_CREDIT` governs **who may set** the limit; whether an operation is refused for
   **exceeding** it is a separate invariant that does not yet exist (register: **SUP-4**).

6. **`MANAGE_CUSTOMER_CREDIT` is added (owner decision 2026-09-04, CUST-3).** The mirror of item 5 on
   the receivable side: the owner ruled that ORVION offers a customer credit ceiling, that it is
   **nullable and tenant-supplied** with no default invented, and that it is **WARNING-ONLY** — no
   operation is ever refused for exceeding it, and no collection or dunning behaviour exists.
   Granted to **owner, ceo, finance_manager**, the same set as `MANAGE_SUPPLIER_CREDIT`, and
   plan-gated at `finance_lite` for the same reason: a plan entitling the write without the read
   would reproduce SUP-2 at the plan tier.
   **It is orthogonal to `CREATE_CUSTOMER` in both directions**, and the asymmetry with suppliers is
   deliberate rather than accidental: `finance_manager` holds neither `CREATE_CUSTOMER` nor any
   customer-administration permission, so the table-door guard treats a write that TOUCHES the
   ceiling as satisfiable by `MANAGE_CUSTOMER_CREDIT` **or** `CREATE_CUSTOMER`, while a dedicated
   guard requires `MANAGE_CUSTOMER_CREDIT` for the credit change itself. A `CREATE_CUSTOMER` holder
   therefore administers the customer and cannot set its ceiling; a `MANAGE_CUSTOMER_CREDIT` holder
   sets the ceiling and cannot rename the customer. `VIEW_FINANCIAL_DOCUMENTS` still reads the figure
   and confers no write authority.
   Unlike SUP-4b, **exposure held in a currency other than the ceiling's is CONVERTED** into the
   ceiling's currency at the tenant's latest manual rate, and any currency with no usable rate is
   REPORTED rather than dropped (register: **SUP-4c**, whose rule this implements). Implemented in
   `202607060300`.

7. **`VOID_INVOICE` is added (owner decision 2026-09-04, VOID-1).** The owner rejected "draft-only"
   as a final answer and required a real internal void architecture, cleanly separated from the
   external Egyptian ETA fiscal lifecycle. Voiding is the counterpart of issuing, so it is granted to
   the same three roles that hold `CREATE_INVOICE` — **owner, ceo, finance_manager** — and plan-gated
   at `finance_lite` for the same reason.
   **It is a bookkeeping act and nothing more.** An internal void asserts nothing about any tax
   authority and performs no external cancellation; conversely an externally recorded `cancelled`
   does not void the ORVION invoice, because no mapping between the two is defined and defining one
   would be inventing tax policy. The single point of contact is a refusal: an invoice the authority
   has **accepted** cannot be voided internally. **No cancellation window of any length is encoded
   anywhere in ORVION.**
   It is refused once payment is ALLOCATED — corrections there go through a refund or a credit note,
   per canon 07 — and it requires a reason, as archiving does. `voided` is terminal. Implemented in
   `202607060400`; the machine is canon 26's new Invoice State Machine.

Write authority over identity, organization and configuration tables is enforced by SPEC-138 — see
`changes/SPEC-138-rbac-write-authority.md`.

---

# Administrative Authority

Implemented by SPEC-353 (`20261207100000`, gap G14). Holding `MANAGE_USERS` or `MANAGE_PERMISSIONS` lets a
user act only within their own authority. The checks live in the table triggers
(`app.guard_role_assignment_change`, `app.guard_permission_grant_authority`, `app.guard_membership_authority`),
so the RPCs and a direct table write are refused alike.

- **No escalation.** A role is granted, reactivated or ended only by a caller who holds every key the role
  carries (`app.holds_all_role_keys`); a per-user grant or deny only by a caller who covers its key
  (`app.caller_covers_key`). `VIEW_ALL_BRANCHES` covers `VIEW_BRANCH_DATA`, `VIEW_DEPARTMENT_QUEUE` and
  `VIEW_DEPARTMENT_RECORDS`. An active key that no active role carries is covered by `MANAGE_PERMISSIONS`.
- **Owner and system administrator are owner acts.** Only a live owner grants, ends or overrides the
  `owner` and `system_administrator` roles, or edits or deactivates an owner. An administrator never denies
  itself or lifts a deny on itself, and only an owner sets an override on an owner.
- **A tenant keeps at least one active owner.** `app.assert_owner_remains`, serialized per tenant by an
  advisory lock, refuses the act that would leave none (`23514` 'a tenant keeps at least one active owner').
- **Scope is bounded.** A tenant grant never carries platform scope; a department-scoped grant names its
  branch and the department must sit in that branch (composite FK).

| Door | Key |
| --- | --- |
| `app.update_tenant_user`, `app.set_user_active`, `app.end_user_branch`, `app.assign_user_role` | MANAGE_USERS |
| `app.update_branch`, `app.set_branch_active` | MANAGE_BRANCHES |
| `app.update_department`, `app.set_department_active` | MANAGE_DEPARTMENTS |
| `app.grant_user_permission`, `app.revoke_user_permission` | MANAGE_PERMISSIONS |
| `app.add_customer_tag`, `app.remove_customer_tag` | CREATE_CUSTOMER |
| `app.add_lead_tag`, `app.remove_lead_tag` | the lead's handler, or ASSIGN_LEAD |
| `app.update_company_details` | MANAGE_TENANT_SETTINGS |
| `app.set_my_phone` | none: the caller's own phone and nothing else |

Every door is SECURITY INVOKER: RLS and the triggers decide; the RPC adds the tenant and name checks. The one
exception is `app.set_my_phone`, SECURITY DEFINER because row security asks MANAGE_USERS for every UPDATE of
`public.users`; the membership guard still refuses any other column (`20261223100000`).

---

# Team Sales Results

Implemented by SPEC-354 (`20261208100000`, gap G6, register PERF-5). `public.team_sales_performance(p_from, p_to,
p_branch_id)` returns each seller's item count, selling, cost, gross profit, commission and company profit per
currency. It reads the cost columns `authenticated` cannot select, so it is SECURITY DEFINER and asks
`VIEW_FINANCIAL_DOCUMENTS` once through `app.authorize` (which also asks the role's MFA), then keeps the caller's
tenant. The key already admits its holder to every booking item in the tenant, so the one check grants nothing
RLS would not. A seller still reads only their own results (`reporting.my_sales_performance`); a department
manager without the key is refused. `public.workspace_dashboard` is SECURITY INVOKER: RLS decides each figure.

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

---

# Account Control and Branch Customers

Implemented by SPEC-356 (`20261209100000`, registers USR-6 and BRANCH-3), under the owner's instructions of
2026-12-08: account control follows the org chart (owner > CEO > branch manager > department manager > staff), and
each branch is independent.

- **Rank.** `app.role_rank`: owner 5; ceo and system_administrator 4; branch_manager and finance_manager 3;
  department_manager 2; every other role 1. A member's rank (`app.user_rank`) counts every role not yet ended,
  scheduled ones too (fail closed).
- **Reach.** `app.can_reach_user(target)` holds only when the target's rank is lower than the caller's and every
  placement and role of the target lies inside the caller's own manager-rank units (`app.caller_units`). A live
  owner reaches everyone. Nobody changes their own roles, placement or suspension, except a live owner for roles
  and placement; one active owner always remains.
- **One check, every path.** The four guards of §Administrative Authority (role assignment, placement, membership,
  permission grant) carry the reach check, so the RPCs, the policies and a direct table write meet it alike.
- **Suspend, password reset, TOTP reset, invitation.** One door, `public.request_user_security_action(user, action, reason)`, asks
  `MANAGE_USERS`, the tenant, not self, reach, and at most 20 requests per actor per 10 minutes (`PT429`), records
  the event (`password_reset`, `totp_reset`, `user_invited`) and returns the target's auth user id. An invitation is only
  for an active member with no sign-in identity, so it returns NULL (`20261224100000`). A password someone typed for
  that address before it was confirmed is cleared first by `public.clear_unclaimed_password` (service role only); one
  the person chose for a confirmed address is kept (`20261227080000`); a password reset does the same. The Auth admin call lives only
  in the `user-security` Edge Function, the only holder of the secret key; no client ever sees it.
- **Branch customers.** `customers.branch_id` is set on insert (the given branch, the registering branch, the
  creator's placement, or the tenant's only branch; otherwise NULL, seen only company-wide). RLS on `customers`,
  `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and
  `customer_identity_merges` admits a caller with a company-wide read or one whose visible branches hold the
  customer; the children follow their customer.
- **Moving a customer.** Only `public.reassign_customer_branch(customer, branch)` under `VIEW_ALL_BRANCHES` moves a
  customer, inside the tenant, with the event `customer_branch_reassigned`; a trigger refuses any other change of
  the branch (`42501`).
- **Branch scope beyond customers (SPEC-361).** A passenger with no customer has its own owning `branch_id` (derived on insert like a customer's) and is seen company-wide, in that branch, or through a visible booking item it travels on; only a company-wide reader moves it (`42501`). An approval request is seen through its booking item's branch, by its requester, company-wide, or, with no booking item, by the reviewer key of its type. Journal entries, their lines and financial accounts are read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read.

| Door | Key |
| --- | --- |
| `public.request_user_security_action` | MANAGE_USERS, and reach over the target |
| `public.correct_quotation_item` | CREATE_QUOTATION, on a draft the caller can open |
| `public.mark_statement_lines` | RECORD_PAYMENT |
| `public.money_posting` | VIEW_FINANCIAL_DOCUMENTS, else nothing |
| `public.hand_over_work` | MANAGE_USERS, reach over the employee, and the key of each move |
| `public.reassign_customer_branch` | VIEW_ALL_BRANCHES |

---

# Plan Gating Enforcement

Implemented by SPEC-146 (`202607052500_plan_gating.sql`). Until then "Plan denial overrides user role
permission" was documented and enforced nowhere: the matrix was seeded and nothing read it.

`permissions.required_feature_code` names the feature a permission depends on (NULL = not
plan-gated), and `app.has_permission` composes `app.plan_allows` after the role check. Because every
RLS policy and every `app.authorize()` already resolve through that one function, the gate covers the
RPC path, direct PostgREST reads and writes, future n8n calls and a future UI without any of them
cooperating.

The plan grants nothing — it only removes. A user still needs the role permission first.

- **Fail-open on absence.** No subscription row, or a feature the matrix does not mention, means no
  denial: a denial requires a plan that denies. Tenants cannot reach this state deliberately —
  `subscriptions` writes need `MANAGE_SUBSCRIPTION`, which no role holds.
- **Terminal states deny.** `suspended` / `cancelled` / `expired` deny every plan-gated permission.
  `read_only` does not: restricting writes for a read-only tenant is subscription-*state* gating,
  which `35 §8` keeps as a separate concern.
- **Ungated on purpose:** `MANAGE_BRANCHES` (Starter excludes `multi_branch` but is entitled to one
  branch — the `max_branches` ceiling is the right control); `crm` / `customers` / `basic_reporting`
  (enabled on every plan); `automation` / `integrations` / `offline_conversion` / `ai_dashboard` (no
  permission exists to attach to).
- **Capability query.** `app.tenant_capabilities()` returns feature, enabled state and ceiling, so a
  client asks rather than inferring capability from a failed write.
- **Ceilings are readable, not enforced.** `app.plan_limit` exposes them; `usage_counters` is empty
  and counting is a separate additive mechanism.

**Archive authority (SPEC-150).** `ARCHIVE_RECORD` extends this table's `ARCHIVE_DOCUMENT` profile
— Owner / CEO / Branch Manager / Department Manager / Finance Manager Yes, Employee **No** — to the
twelve other tables carrying `is_archived`, which canon never enumerated. ORVION grants no DELETE to
any role, so archiving IS removal; it is governed in both directions, and `archived_at`/`archived_by`
are stamped by the system rather than typed by the person. `documents` keeps `ARCHIVE_DOCUMENT`.

**Revocation is complete, not partial (SPEC-148).** Because the `assigned` scope is itself
permission-gated, an employee whose role assignment has expired — or whose role has been
deactivated — loses sight of their OWN records too, not merely of the department queue.
Deactivating the user (`users.is_active = false`) cuts `app.current_tenant_id()` at the root and so
removes access to all 72 tables at once. Expiry (`user_role_assignments.ends_at`), role
deactivation (`roles.is_active`) and user deactivation are three routes to the same result.

`MANAGE_ROLES` has no enforcement point by design: `roles`, `permissions` and `role_permissions` grant
`authenticated` SELECT only, so no tenant user has a writable surface to guard. `MANAGE_PERMISSIONS`
guards only per-user grants (`user_permission_grants`; Administrative Authority above).

---

# Next Step

Create `29_relationship_map.md`.
