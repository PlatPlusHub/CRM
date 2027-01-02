import { describe, expect, it } from "vitest";
import {
  parseCompanySettingsForm,
  parseCompanyDetailsForm,
  parseMinimumMarkup,
  parseOwnPhone,
  parseListValueForm,
  parseReminderChoices,
  parseSegmentForm,
  backPath,
  BATCH_MAX,
  DOCUMENT_MAX_BYTES,
  parseInstalmentPlanForm,
  parseSettlementForm,
  declaredFile,
  documentFile,
  echo,
  MESSAGE_MAX,
  parseArchiveForm,
  parseAssignForm,
  parseBookingForm,
  parseBranchAssignForm,
  parseBranchEditForm,
  parseBranchForm,
  parseBranchHoursForm,
  parseBookingItemForm,
  parseBookingItemMoveForm,
  parseBookingMoveForm,
  parseBulkAssignForm,
  parseBulkTaskForm,
  parseCampaignForm,
  parseCampaignMoveForm,
  parseComplaintForm,
  parseComplaintMoveForm,
  parseConsentForm,
  parseContactForm,
  parseConversationForm,
  parseConversationMoveForm,
  parseConversionForm,
  parseConvertForm,
  parseCustomerBranchForm,
  parseCustomerForm,
  parseDepartmentEditForm,
  parseDepartmentForm,
  parseDocumentForm,
  parseDistributeForm,
  parseFinanceRequestForm,
  parseFinanceReviewForm,
  priceMoved,
  priceSeen,
  parseFinanceWithdrawForm,
  parseHoldForm,
  parseInternalLinkForm,
  parseInvoiceForm,
  parseInvoiceMoveForm,
  PACKAGE_LINES_MAX,
  packageFields,
  parseItemCostForm,
  parsePackageUseForm,
  parseTripLinkForm,
  parseTripPackageForm,
  parseMoneyAccountChange,
  parseMoneyAccountForm,
  parsePaymentForm,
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
  parseReceiptForm,
  parseRefundForm,
  parseRefundMoveForm,
  parseSalesTargetForm,
  parseSalesTargetRemoval,
  parseSupplierPaymentForm,
  parseAccountSecurityForm,
  parseManifestForm,
  parseHandoverForm,
  parseMemberEditForm,
  parseMessageForm,
  parseReassignForm,
  parseVersionForm,
  parseInteractionForm,
  parseLeadForm,
  parseMergeForm,
  parseMoveForm,
  parseNoteForm,
  parseNotificationReadForm,
  parsePassengerForm,
  parseCopiedLines,
  parseQuotationForm,
  parsePriceCapForm,
  parseSeasonPlacesForm,
  parsePriceCapId,
  parseQuotationItemForm,
  parseQuotationLineForm,
  parseQuotationLinesForm,
  parseQuotationMoveForm,
  parseQuotationRenewalForm,
  parseServiceRequestForm,
  parseServiceRequestMoveForm,
  parseRoleAssignForm,
  parseRoleRevokeForm,
  parseFeatureChanges,
  parseMemberFeatureChanges,
  parseFeatureGroupForm,
  parseGroupCode,
  parseHolidayForm,
  parseHolidayRemoveForm,
  parseServiceDetailForm,
  parseServiceDetailRemoval,
  parseStructureActiveForm,
  parseSupplierForm,
  parseTagForm,
  parseTaskAssignForm,
  parseTaskForm,
  parseTaskMoveForm,
  parseUserForm,
  replaySince,
  writeError,
} from "./crm-forms";

const SEEN = "2026-12-26T10:00:00.123456+00:00";
const KEY = "0b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
/** The key a form carries, made by its page. */
const SEND = "7e6d5c4b-3a29-4180-9f8e-7d6c5b4a3928";
const BRANCH = "fe1c0000-0000-0000-0000-0000000000b1";
const DEPARTMENT = "fe1c0000-0000-0000-0000-0000000000d1";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const lead = (over: Record<string, string> = {}) =>
  form({ idempotencyKey: KEY, placement: `${BRANCH}|${DEPARTMENT}`, title: " Umrah for four ", leadSource: "manual_entry", ...over });

describe("parseLeadForm", () => {
  it("reads a minimal lead and leaves the optional fields null", () => {
    expect(parseLeadForm(lead())).toEqual({
      ok: true,
      value: {
        key: KEY,
        branchId: BRANCH,
        departmentId: DEPARTMENT,
        title: "Umrah for four",
        leadSourceCode: "manual_entry",
        serviceTypeCode: null,
        priorityCode: null,
        customerId: null,
        customerName: null,
        customerPhone: null,
        expectedValue: null,
      },
    });
  });

  it("reads every optional field, Arabic text included", () => {
    const parsed = parseLeadForm(
      lead({ serviceType: "umrah", priority: "high", customerName: "هالة محمود", customerPhone: "+20 100 555 0101", expectedValue: "45000.50" }),
    );
    expect(parsed.ok && parsed.value).toMatchObject({
      serviceTypeCode: "umrah",
      priorityCode: "high",
      customerName: "هالة محمود",
      customerPhone: "+20 100 555 0101",
      expectedValue: 45000.5,
    });
  });

  it("requires a key, a placement pair, a title and a source", () => {
    for (const missing of ["idempotencyKey", "placement", "title", "leadSource"]) {
      expect(parseLeadForm(lead({ [missing]: "" })).ok, missing).toBe(false);
    }
  });

  it("refuses malformed ids and placements", () => {
    expect(parseLeadForm(lead({ idempotencyKey: "not-a-key" })).ok).toBe(false);
    expect(parseLeadForm(lead({ placement: DEPARTMENT })).ok).toBe(false);
    expect(parseLeadForm(lead({ placement: `${BRANCH}|${DEPARTMENT}|${BRANCH}` })).ok).toBe(false);
    expect(parseLeadForm(lead({ placement: `${BRANCH}|x' or 1=1--` })).ok).toBe(false);
    expect(parseLeadForm(lead({ customerId: "1; drop table leads" })).ok).toBe(false);
  });

  it("refuses codes outside the catalog shape", () => {
    expect(parseLeadForm(lead({ leadSource: "Manual Entry" })).ok).toBe(false);
    expect(parseLeadForm(lead({ serviceType: "umrah'--" })).ok).toBe(false);
    expect(parseLeadForm(lead({ priority: "x".repeat(41) })).ok).toBe(false);
  });

  it("bounds text and refuses control characters and line breaks in single-line fields", () => {
    expect(parseLeadForm(lead({ title: "x".repeat(200) })).ok).toBe(true);
    expect(parseLeadForm(lead({ title: "x".repeat(201) })).ok).toBe(false);
    expect(parseLeadForm(lead({ title: "a\u0000b" })).ok).toBe(false);
    expect(parseLeadForm(lead({ title: "a\nb" })).ok).toBe(false);
    expect(parseLeadForm(lead({ customerName: "x".repeat(201) })).ok).toBe(false);
    expect(parseLeadForm(lead({ customerPhone: "1".repeat(41) })).ok).toBe(false);
  });

  it("keeps markup as plain text for React to escape", () => {
    const parsed = parseLeadForm(lead({ title: "<script>alert(1)</script>" }));
    expect(parsed.ok && parsed.value.title).toBe("<script>alert(1)</script>");
  });

  it("accepts only plain decimal amounts", () => {
    for (const bad of ["-1", "1e9", "1,000", "0x10", "1.234", "Infinity", "NaN", "1".repeat(13)]) {
      expect(parseLeadForm(lead({ expectedValue: bad })).ok, bad).toBe(false);
    }
    const parsed = parseLeadForm(lead({ expectedValue: "0" }));
    expect(parsed.ok && parsed.value.expectedValue).toBe(0);
  });
});

describe("parseInteractionForm", () => {
  const interaction = (over: Record<string, string> = {}) =>
    form({ idempotencyKey: KEY, leadId: DEPARTMENT, interactionType: "phone_call", summary: " Called, will confirm.\nTwo adults. ", ...over });

  it("reads an interaction and keeps line breaks in the summary", () => {
    expect(parseInteractionForm(interaction())).toEqual({
      ok: true,
      value: { key: KEY, leadId: DEPARTMENT, typeCode: "phone_call", summary: "Called, will confirm.\nTwo adults." },
    });
    const empty = parseInteractionForm(interaction({ summary: "" }));
    expect(empty.ok && empty.value.summary).toBeNull();
  });

  it("refuses a missing key, lead or type, an oversized summary and control characters", () => {
    expect(parseInteractionForm(interaction({ idempotencyKey: "" })).ok).toBe(false);
    expect(parseInteractionForm(interaction({ leadId: "x" })).ok).toBe(false);
    expect(parseInteractionForm(interaction({ interactionType: "" })).ok).toBe(false);
    expect(parseInteractionForm(interaction({ summary: "x".repeat(2001) })).ok).toBe(false);
    expect(parseInteractionForm(interaction({ summary: "a\u0007b" })).ok).toBe(false);
  });
});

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

describe("echo", () => {
  it("returns only the named fields, trimmed and bounded", () => {
    expect(echo(form({ title: " t ", idempotencyKey: KEY }), ["title", "missing"])).toEqual({ title: "t", missing: "" });
  });
  it("gives a refused message back whole: the longest one allowed is not cut", () => {
    const body = "م".repeat(MESSAGE_MAX);
    expect(echo(form({ body }), ["body"]).body).toBe(body);
  });
});

describe("writeError", () => {
  it("sorts the database answers", () => {
    expect(writeError({ code: "22023", message: "idempotency key reused with a different request" })).toBe("conflict");
    expect(writeError({ code: "42501", message: "permission denied: CREATE_LEAD" })).toBe("denied");
    expect(writeError({ code: "23514", message: "the booking item is closed to new service details" })).toBe("stale");
    expect(writeError({ code: "23514", message: "a removed service detail does not change" })).toBe("stale");
    for (const message of [
      "a hajj line needs a pilgrimage category: a price cap is set for this season",
      "no hajj price cap for category premium in EGP this season",
      "price above the hajj cap for category economy: 300 EGP, cap 200 EGP",
    ]) {
      expect(writeError({ code: "23514", message })).toBe("priceCap");
    }
    expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "pilgrimage_season_places_in_use_key"' })).toBe("seasonTaken");
    expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "customers_pkey"' })).toBe("duplicate");
    expect(writeError({ code: "P0001", message: "execution blocked: finance approval is required and not approved for this booking item" })).toBe("needsApproval");
    expect(writeError({ code: "23514", message: "execution blocked: the price is under the company minimum and is not approved" })).toBe("needsApproval");
    expect(writeError({ code: "23514", message: "the price has changed since this approval was requested: ask for approval again" })).toBe("priceChanged");
    expect(writeError({ code: "42501", message: 'new row violates row-level security policy for table "leads"' })).toBe("denied");
    expect(writeError({ code: "P0001", message: "lead is not in your tenant" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "no active tenant for caller" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "unknown lead_source_code: x" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "department does not belong to branch" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "name is required" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "credit_limit_amount must be non-negative" })).toBe("invalid");
    expect(writeError({ code: "22P02", message: "invalid input syntax for type uuid" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "transition not allowed: contacted -> won" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "closure requires a closure_reason_code" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "assignee is not an active user in your tenant" })).toBe("invalid");
    expect(writeError({ code: "23505", message: "duplicate primary phone for customer 1" })).toBe("duplicate");
    expect(writeError({ code: "P0001", message: "customer x was merged into y" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "contact value is required" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "note_text is required" })).toBe("invalid");
    expect(writeError({ code: "08006", message: "connection failure" })).toBe("failed");
    expect(writeError(null)).toBe("failed");
  });

  it("sorts the routing and merge refusals (FE-4d)", () => {
    expect(writeError({ code: "P0001", message: "no eligible employee for round-robin" })).toBe("noHandler");
    expect(writeError({ code: "P0001", message: "source and target customer must differ" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "source customer is already archived (merged?)" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "source customer was already merged into x" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "target customer was merged into x" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "source customer is not in your tenant" })).toBe("denied");
  });
});

const LEAD = "fe3c0000-0000-0000-0000-00000000aa01";
const STAFF = "FE350000-0000-0000-0000-000000000004";

describe("parseMoveForm", () => {
  it("reads a step forward and a closure with its reason", () => {
    expect(parseMoveForm(form({ leadId: LEAD, from: "contacted", to: "qualified" }))).toEqual({
      ok: true,
      value: { leadId: LEAD, from: "contacted", to: "qualified", closureReasonCode: null, reason: null },
    });
    expect(parseMoveForm(form({ leadId: LEAD, from: "assigned", to: "lost", closureReason: "no_response", reason: " Three calls, no answer " }))).toEqual({
      ok: true,
      value: { leadId: LEAD, from: "assigned", to: "lost", closureReasonCode: "no_response", reason: "Three calls, no answer" },
    });
  });

  it("refuses a missing or malformed field and an oversize or control-character reason", () => {
    const base = { leadId: LEAD, from: "contacted", to: "qualified" };
    expect(parseMoveForm(form({ ...base, leadId: "x" })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, from: "" })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, to: "Won!" })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, closureReason: "drop table" })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, reason: "x".repeat(501) })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, reason: "bell\u0007" })).ok).toBe(false);
    expect(parseMoveForm(form({ ...base, reason: "two\nlines" })).ok).toBe(true);
  });
});

describe("parseConvertForm", () => {
  it("reads the lead and an optional reason", () => {
    expect(parseConvertForm(form({ leadId: LEAD }))).toEqual({ ok: true, value: { leadId: LEAD, reason: null } });
    expect(parseConvertForm(form({ leadId: "nope" })).ok).toBe(false);
  });
});

describe("parseAssignForm", () => {
  it("reads a first assignment and a reassignment, lowercasing ids", () => {
    expect(parseAssignForm(form({ leadId: LEAD, current: "", assignee: STAFF }))).toEqual({
      ok: true,
      value: { leadId: LEAD, current: null, assigneeId: STAFF.toLowerCase(), reason: null },
    });
    expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD, reason: "Covering leave" }))).toEqual({
      ok: true,
      value: { leadId: LEAD, current: STAFF.toLowerCase(), assigneeId: LEAD, reason: "Covering leave" },
    });
  });

  it("refuses a missing assignee or a malformed current handler", () => {
    expect(parseAssignForm(form({ leadId: LEAD, current: "" })).ok).toBe(false);
    expect(parseAssignForm(form({ leadId: LEAD, current: "someone", assignee: STAFF })).ok).toBe(false);
  });

  it("refuses a reassignment without a reason", () => {
    expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD })).ok).toBe(false);
    expect(parseAssignForm(form({ leadId: LEAD, current: STAFF, assignee: LEAD, reason: "   " })).ok).toBe(false);
  });
});

describe("parseDistributeForm", () => {
  const many = (ids: string[]) => {
    const data = new FormData();
    for (const id of ids) data.append("leadId", id);
    return data;
  };

  it("reads the listed leads, lowercased and without repeats", () => {
    expect(parseDistributeForm(many([LEAD, STAFF, ` ${LEAD.toUpperCase()} `]))).toEqual({ ok: true, value: [LEAD, STAFF.toLowerCase()] });
  });

  it("refuses none, a malformed id and more than a page", () => {
    expect(parseDistributeForm(many([])).ok).toBe(false);
    expect(parseDistributeForm(many([LEAD, "x"])).ok).toBe(false);
    const ids = Array.from({ length: BATCH_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}`);
    expect(parseDistributeForm(many(ids)).ok).toBe(false);
    expect(parseDistributeForm(many(ids.slice(0, BATCH_MAX))).ok).toBe(true);
  });
});

/** A bulk form's fields: its ticked rows, then the rest. */
const bulk = (rows: string[], rest: Record<string, string>) => {
  const data = form(rest);
  for (const row of rows) data.append("row", row);
  return data;
};
const manyRows = (tail: string) => Array.from({ length: BATCH_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}${tail}`);

describe("parseBulkAssignForm", () => {
  const person = STAFF.toLowerCase();

  it("reads each ticked lead with the handler the page showed", () => {
    expect(parseBulkAssignForm(bulk([`${LEAD}|`, `${STAFF}|${LEAD}`, ` ${LEAD.toUpperCase()}| `], { assignee: STAFF, reason: " On leave " }))).toEqual({
      ok: true,
      value: [
        { leadId: LEAD, current: null, assigneeId: person, reason: "On leave" },
        { leadId: person, current: LEAD, assigneeId: person, reason: "On leave" },
      ],
    });
  });

  it("asks for a reason only once a ticked lead has a handler", () => {
    expect(parseBulkAssignForm(bulk([`${LEAD}|`], { assignee: STAFF }))).toEqual({ ok: true, value: [{ leadId: LEAD, current: null, assigneeId: person, reason: null }] });
    expect(parseBulkAssignForm(bulk([`${LEAD}|`, `${STAFF}|${LEAD}`], { assignee: STAFF, reason: "  " })).ok).toBe(false);
  });

  it("refuses nobody to assign, no row, a malformed row and more than the limit", () => {
    expect(parseBulkAssignForm(bulk([`${LEAD}|`], {})).ok).toBe(false);
    for (const rows of [[], [LEAD], ["x|"], [`${LEAD}|x`], [`${LEAD}||`], manyRows("|")]) {
      expect(parseBulkAssignForm(bulk(rows, { assignee: STAFF, reason: "r" })).ok, rows[0]).toBe(false);
    }
    expect(parseBulkAssignForm(bulk(manyRows("|").slice(1), { assignee: STAFF })).ok).toBe(true);
  });
});

describe("parseBulkTaskForm", () => {
  const person = STAFF.toLowerCase();

  it("moves every ticked task from the status the page showed", () => {
    expect(parseBulkTaskForm(bulk([`${LEAD}|open|`, `${STAFF}|overdue|${LEAD}`], { do: "status:completed", reason: " Done by phone " }))).toEqual({
      ok: true,
      value: [
        { taskId: LEAD, from: "open", to: "completed", reason: "Done by phone" },
        { taskId: person, from: "overdue", to: "completed", reason: "Done by phone" },
      ],
    });
  });

  it("hands every ticked task from the owner the page showed", () => {
    expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`], { do: `owner:${STAFF}` }))).toEqual({ ok: true, value: [{ taskId: LEAD, current: LEAD, ownerId: person, reason: null }] });
  });

  it("refuses the lot when one task may not make the move", () => {
    expect(parseBulkTaskForm(bulk([`${LEAD}|open|`, `${STAFF}|completed|`], { do: "status:cancelled" })).ok).toBe(false);
    expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`, `${STAFF}|open|`], { do: `owner:${STAFF}` })).ok).toBe(false);
    expect(parseBulkTaskForm(bulk([`${LEAD}|constructor|`], { do: "status:completed" })).ok).toBe(false);
  });

  it("refuses no action, an unknown one, no row and more than the limit", () => {
    for (const what of ["", "status:", "status:archived", "owner:", "owner:x", `delete:${LEAD}`]) {
      expect(parseBulkTaskForm(bulk([`${LEAD}|open|${LEAD}`], { do: what })).ok, what).toBe(false);
    }
    for (const rows of [[], [LEAD], [`${LEAD}|open`], manyRows("|open|")]) {
      expect(parseBulkTaskForm(bulk(rows, { do: "status:completed" })).ok, rows[0]).toBe(false);
    }
  });
});

describe("parseMergeForm", () => {
  const base = { sourceId: STAFF, targetId: LEAD, reason: " Same passport ", confirm: "on" };

  it("reads a confirmed merge with its reason", () => {
    expect(parseMergeForm(form(base))).toEqual({ ok: true, value: { sourceId: STAFF.toLowerCase(), targetId: LEAD, reason: "Same passport" } });
  });

  it("refuses no confirmation, no reason, the same customer twice or a malformed id", () => {
    expect(parseMergeForm(form({ ...base, confirm: "" })).ok).toBe(false);
    expect(parseMergeForm(form({ ...base, reason: "" })).ok).toBe(false);
    expect(parseMergeForm(form({ ...base, sourceId: LEAD })).ok).toBe(false);
    expect(parseMergeForm(form({ ...base, targetId: "x" })).ok).toBe(false);
  });
});

const NOW = Date.parse("2026-11-30T12:00:00.000Z");
const SINCE = "2026-11-30T11:59:00.000Z";

describe("replaySince", () => {
  it("keeps a render time from the last day and drops anything else", () => {
    expect(replaySince(form({ since: SINCE }), NOW)).toBe(SINCE);
    expect(replaySince(form({ since: "2026-11-29T12:00:00Z" }), NOW)).toBe("2026-11-29T12:00:00.000Z");
    for (const bad of ["", "yesterday", "2026-11-29T11:59:59.000Z", "2026-11-30T12:00:01.000Z", "2026-11-30 11:59:00", "2026-13-40T99:99:99Z"]) {
      expect(replaySince(form({ since: bad }), NOW), bad).toBeNull();
    }
  });
});

describe("parseCustomerForm", () => {
  const customer = (over: Record<string, string> = {}) => form({ customerType: "person", fullName: " Hala Mahmoud ", idempotencyKey: KEY, ...over });

  it("reads a minimal customer and every optional field", () => {
    expect(parseCustomerForm(customer())).toEqual({
      ok: true,
      value: {
        typeCode: "person",
        fullName: "Hala Mahmoud",
        phone: null,
        email: null,
        whatsapp: null,
        preferredContactCode: null,
        marketingOptIn: false,
        allowDuplicate: false,
        key: KEY,
      },
    });
    const full = parseCustomerForm(
      customer({ primaryPhone: "+20 100 555 0101", primaryEmail: "hala@example.test", whatsapp: "+201005550101", preferredContact: "whatsapp", marketingOptIn: "on", allowDuplicate: "on" }),
    );
    expect(full.ok && full.value).toMatchObject({ phone: "+20 100 555 0101", email: "hala@example.test", preferredContactCode: "whatsapp", marketingOptIn: true, allowDuplicate: true });
  });

  it("requires a type and a name and bounds every field", () => {
    expect(parseCustomerForm(customer({ customerType: "" })).ok).toBe(false);
    expect(parseCustomerForm(customer({ fullName: " " })).ok).toBe(false);
    expect(parseCustomerForm(customer({ fullName: "x".repeat(201) })).ok).toBe(false);
    expect(parseCustomerForm(customer({ primaryPhone: "1".repeat(41) })).ok).toBe(false);
    expect(parseCustomerForm(customer({ primaryEmail: "a\nb@x" })).ok).toBe(false);
    expect(parseCustomerForm(customer({ preferredContact: "E-mail" })).ok).toBe(false);
    expect(parseCustomerForm(customer({ idempotencyKey: "" })).ok).toBe(false);
    expect(parseCustomerForm(customer({ idempotencyKey: "not-a-key" })).ok).toBe(false);
  });
});

describe("parseContactForm", () => {
  it("reads a contact and refuses a missing type or value", () => {
    expect(parseContactForm(form({ customerId: LEAD, contactType: "email", contactValue: " a@b.test ", isPrimary: "on" }))).toEqual({
      ok: true,
      value: { customerId: LEAD, typeCode: "email", value: "a@b.test", isPrimary: true },
    });
    expect(parseContactForm(form({ customerId: LEAD, contactType: "email", contactValue: "" })).ok).toBe(false);
    expect(parseContactForm(form({ customerId: "x", contactType: "email", contactValue: "a" })).ok).toBe(false);
  });
});

describe("parseNoteForm", () => {
  it("reads a note with its flags and keeps line breaks", () => {
    expect(parseNoteForm(form({ customerId: LEAD, noteText: " Prefers sea view.\nVegetarian. ", isConfidential: "on", idempotencyKey: KEY }))).toEqual({
      ok: true,
      value: { customerId: LEAD, text: "Prefers sea view.\nVegetarian.", isPinned: false, isConfidential: true, key: KEY },
    });
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "", idempotencyKey: KEY })).ok).toBe(false);
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "x".repeat(2001), idempotencyKey: KEY })).ok).toBe(false);
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "a\u0007", idempotencyKey: KEY })).ok).toBe(false);
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "Fine" })).ok).toBe(false);
  });
});

describe("parseConsentForm", () => {
  const consent = (over: Record<string, string> = {}) =>
    form({ customerId: LEAD, purpose: "ad_user_data", consentStatus: "granted", consentChannel: "phone", idempotencyKey: KEY, ...over });

  it("reads a consent and its optional evidence", () => {
    expect(parseConsentForm(consent({ evidence: " Said yes on the call " }))).toEqual({
      ok: true,
      value: { customerId: LEAD, purposeCode: "ad_user_data", statusCode: "granted", channelCode: "phone", evidence: "Said yes on the call", key: KEY },
    });
    const bare = parseConsentForm(consent());
    expect(bare.ok && bare.value.evidence).toBeNull();
  });

  it("refuses a missing code and an oversize evidence", () => {
    for (const missing of ["purpose", "consentStatus", "consentChannel", "idempotencyKey"]) expect(parseConsentForm(consent({ [missing]: "" })).ok, missing).toBe(false);
    expect(parseConsentForm(consent({ evidence: "x".repeat(501) })).ok).toBe(false);
  });
});

describe("backPath", () => {
  it("keeps the task list, its views and a lead or customer page", () => {
    for (const ok of ["/app/tasks", "/app/tasks?view=done", `/app/leads/${KEY}`, `/app/customers/${KEY}`]) expect(backPath(form({ back: ok }))).toBe(ok);
  });
  it("sends anything else to the task list", () => {
    for (const bad of ["", "https://evil.test/app/tasks", "//evil.test", "/app/tasks?view=x", "/app/leads/1", `/app/leads/${KEY}/x`, "/app/settings"]) {
      expect(backPath(form({ back: bad }))).toBe("/app/tasks");
    }
  });
});

describe("parseTaskForm", () => {
  const task = (over: Record<string, string> = {}) => form({ title: " Call back ", taskType: "call_customer", idempotencyKey: KEY, ...over });
  it("reads a minimal task", () => {
    expect(parseTaskForm(task())).toEqual({
      ok: true,
      value: { title: "Call back", typeCode: "call_customer", priorityCode: null, description: null, dueAt: null, ownerId: null, relatedType: null, relatedId: null, key: KEY, back: "/app/tasks" },
    });
  });
  it("reads the due time as Cairo wall-clock time and keeps the record link", () => {
    const parsed = parseTaskForm(task({ dueAt: "2026-12-01T09:30", relatedType: "lead", relatedId: KEY, owner: BRANCH, back: `/app/leads/${KEY}` }));
    expect(parsed).toMatchObject({ ok: true, value: { dueAt: "2026-12-01T07:30:00.000Z", relatedType: "lead", relatedId: KEY, ownerId: BRANCH, back: `/app/leads/${KEY}` } });
  });
  it("refuses a missing title or type, a bad due time, a half or foreign link, and a bad owner", () => {
    for (const over of <Record<string, string>[]>[
      { title: "" },
      { taskType: "" },
      { taskType: "Call!" },
      { dueAt: "2026-13-01T09:30" },
      { dueAt: "tomorrow" },
      { relatedType: "lead" },
      { relatedId: KEY },
      { relatedType: "booking", relatedId: KEY },
      { owner: "me" },
      { description: "x".repeat(2001) },
      { title: "two\nlines" },
      { idempotencyKey: "" },
    ]) {
      expect(parseTaskForm(task(over))).toEqual({ ok: false });
    }
  });
});

describe("parseTaskMoveForm", () => {
  const move = (over: Record<string, string> = {}) => form({ taskId: KEY, from: "open", to: "completed", ...over });
  it("reads a listed move", () => {
    expect(parseTaskMoveForm(move({ reason: " done " }))).toEqual({ ok: true, value: { taskId: KEY, from: "open", to: "completed", reason: "done", back: "/app/tasks" } });
    expect(parseTaskMoveForm(move({ from: "overdue", to: "in_progress" })).ok).toBe(true);
  });
  it("refuses a move the task table does not list", () => {
    for (const over of <Record<string, string>[]>[{ from: "completed", to: "open" }, { from: "open", to: "overdue" }, { from: "cancelled", to: "completed" }, { to: "" }, { taskId: "x" }]) {
      expect(parseTaskMoveForm(move(over))).toEqual({ ok: false });
    }
  });
});

describe("parseTaskAssignForm", () => {
  it("needs the task, the shown owner and the new owner", () => {
    expect(parseTaskAssignForm(form({ taskId: KEY, current: BRANCH, owner: DEPARTMENT }))).toEqual({
      ok: true,
      value: { taskId: KEY, current: BRANCH, ownerId: DEPARTMENT, reason: null, back: "/app/tasks" },
    });
    expect(parseTaskAssignForm(form({ taskId: KEY, owner: DEPARTMENT }))).toEqual({ ok: false });
    expect(parseTaskAssignForm(form({ taskId: KEY, current: BRANCH }))).toEqual({ ok: false });
  });
});

describe("parseNotificationReadForm", () => {
  it("marks one notification or all, and returns to the view shown", () => {
    expect(parseNotificationReadForm(form({ id: KEY, view: "unread" }))).toEqual({ ok: true, value: { id: KEY, view: "unread" } });
    expect(parseNotificationReadForm(form({}))).toEqual({ ok: true, value: { id: null, view: "all" } });
    expect(parseNotificationReadForm(form({ view: "other" }))).toEqual({ ok: true, value: { id: null, view: "all" } });
    expect(parseNotificationReadForm(form({ id: "not-a-uuid" }))).toEqual({ ok: false });
  });
});

describe("writeError for tasks", () => {
  it("sorts the task functions' refusals", () => {
    expect(writeError({ message: "task not found in your tenant" })).toBe("denied");
    expect(writeError({ code: "42501", message: "permission denied: one of CREATE_TASK is required to write tasks" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "invalid task transition completed -> open" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "task is completed and cannot be reassigned" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: 'tasks.related_entity_type: "x" is not an active related_entity_type' })).toBe("invalid");
  });
});

describe("parseLeadForm for a logged call", () => {
  it("keeps the caller's number unless the lead is for a known customer", () => {
    expect(parseLeadForm(lead({ call: "on" }))).toEqual({ ok: false });
    expect(parseLeadForm(lead({ call: "on", customerPhone: "  " }))).toEqual({ ok: false });
    expect(parseLeadForm(lead({ call: "on", customerPhone: "+20 100 555 0101" })).ok).toBe(true);
    expect(parseLeadForm(lead({ call: "on", customerId: KEY })).ok).toBe(true);
    expect(parseLeadForm(lead()).ok).toBe(true);
  });
});

describe("parseCampaignForm", () => {
  const NOW = Date.parse("2026-11-30T10:00:00Z");
  const campaign = (over: Record<string, string> = {}) => form({ campaignName: " Umrah winter ", platform: "google_ads", ...over });
  it("reads a minimal campaign and every optional field", () => {
    expect(parseCampaignForm(campaign(), NOW)).toEqual({ ok: true, value: { name: "Umrah winter", platformCode: "google_ads", externalId: null, startedAt: null, since: null } });
    expect(parseCampaignForm(campaign({ externalId: " 1234567890 ", startedAt: "2026-12-01T09:30" }), NOW)).toMatchObject({
      ok: true,
      value: { externalId: "1234567890", startedAt: "2026-12-01T07:30:00.000Z" },
    });
  });
  it("refuses a missing name or platform, a bad code, an oversize id and a bad start", () => {
    for (const over of <Record<string, string>[]>[
      { campaignName: "" },
      { campaignName: "a".repeat(201) },
      { platform: "" },
      { platform: "Google Ads" },
      { externalId: "x".repeat(101) },
      { externalId: "two\nlines" },
      { startedAt: "2026-02-30T09:30" },
    ]) {
      expect(parseCampaignForm(campaign(over), NOW)).toEqual({ ok: false });
    }
  });
});

describe("parseSupplierForm", () => {
  const supplier = (over: Record<string, string> = {}) => form({ supplierName: " Nile Air ", supplierType: "airline", ...over });
  it("reads a minimal supplier and every optional field", () => {
    expect(parseSupplierForm(supplier())).toEqual({ ok: true, value: { name: "Nile Air", typeCode: "airline", phone: null, email: null, paymentTermCode: null, creditLimit: null, since: null } });
    expect(parseSupplierForm(supplier({ phone: " +20 100 000 0000 ", email: "ops@nile.example", paymentTerm: "net_30", creditLimit: "50000.25" }))).toMatchObject({
      ok: true,
      value: { phone: "+20 100 000 0000", email: "ops@nile.example", paymentTermCode: "net_30", creditLimit: 50000.25 },
    });
    expect(parseSupplierForm(supplier({ creditLimit: "0" }))).toMatchObject({ ok: true, value: { creditLimit: 0 } });
  });
  it("refuses a missing name or type, a forged code, an oversize field and a bad limit", () => {
    for (const over of <Record<string, string>[]>[
      { supplierName: "" },
      { supplierName: "a".repeat(201) },
      { supplierType: "" },
      { supplierType: "Airline" },
      { paymentTerm: "net 30" },
      { phone: "1".repeat(41) },
      { email: "e".repeat(255) },
      { creditLimit: "-1" },
      { creditLimit: "1e5" },
      { creditLimit: "abc" },
    ]) {
      expect(parseSupplierForm(supplier(over))).toEqual({ ok: false });
    }
  });
});

describe("parseCampaignMoveForm", () => {
  const move = (over: Record<string, string> = {}) => form({ campaignId: KEY, from: "draft", to: "active", ...over });
  it("reads a listed move", () => {
    expect(parseCampaignMoveForm(move())).toEqual({ ok: true, value: { campaignId: KEY, from: "draft", to: "active", reason: null } });
    expect(parseCampaignMoveForm(move({ from: "ended", to: "archived" })).ok).toBe(true);
  });
  it("refuses a move the campaign table does not list", () => {
    for (const over of <Record<string, string>[]>[{ from: "draft", to: "paused" }, { from: "archived", to: "active" }, { from: "active", to: "draft" }, { campaignId: "x" }, { to: "" }]) {
      expect(parseCampaignMoveForm(move(over))).toEqual({ ok: false });
    }
  });
});

describe("parseConversionForm", () => {
  const NOW = Date.parse("2026-11-30T10:00:00Z");
  const conversion = (over: Record<string, string> = {}) => form({ leadId: KEY, conversionType: "qualified_phone_call", ...over });
  it("reads a minimal conversion and every optional field", () => {
    expect(parseConversionForm(conversion(), NOW)).toEqual({
      ok: true,
      value: { leadId: KEY, typeCode: "qualified_phone_call", campaignId: null, value: null, conversionAt: null, since: null },
    });
    expect(parseConversionForm(conversion({ conversionType: "qualified_lead", campaign: BRANCH, conversionValue: "1500.50", conversionAt: "2026-11-30T11:00" }), NOW)).toMatchObject({
      ok: true,
      value: { typeCode: "qualified_lead", campaignId: BRANCH, value: 1500.5, conversionAt: "2026-11-30T09:00:00.000Z" },
    });
  });
  it("refuses a type a person may not record, a bad campaign, value or time, and a time in the future", () => {
    for (const over of <Record<string, string>[]>[
      { leadId: "" },
      { conversionType: "payment_received" },
      { conversionType: "ticket_issued" },
      { conversionType: "" },
      { campaign: "x" },
      { conversionValue: "-5" },
      { conversionValue: "1,500" },
      { conversionAt: "today" },
      { conversionAt: "2026-11-30T12:06" },
    ]) {
      expect(parseConversionForm(conversion(over), NOW)).toEqual({ ok: false });
    }
    // Five minutes of clock difference are allowed.
    expect(parseConversionForm(conversion({ conversionAt: "2026-11-30T12:04" }), NOW).ok).toBe(true);
  });
});

describe("writeError for marketing", () => {
  it("sorts the marketing functions' refusals", () => {
    expect(writeError({ code: "P0001", message: "campaign_name is required" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invalid marketing campaign transition draft -> paused" })).toBe("invalid");
    expect(writeError({ code: "23505", message: 'duplicate key value violates unique constraint "marketing_campaigns_external_uq"' })).toBe("duplicate");
  });
});

describe("parseQuotationForm", () => {
  const quotation = (over: Record<string, string> = {}) => form({ customerId: KEY, idempotencyKey: SEND, ...over });
  it("reads a customer alone, and a lead and a validity day ending 23:59 Cairo time", () => {
    expect(parseQuotationForm(quotation())).toEqual({ ok: true, value: { customerId: KEY, from: null, currency: "", leadId: null, validUntil: null, key: SEND } });
    expect(parseQuotationForm(quotation({ leadId: LEAD, validUntil: "2026-12-11" }))).toEqual({
      ok: true,
      value: { customerId: KEY, from: null, currency: "", leadId: LEAD, validUntil: "2026-12-11T21:59:00.000Z", key: SEND },
    });
  });
  it("refuses a missing or forged customer or key, a forged lead and an impossible day", () => {
    for (const over of <Record<string, string>[]>[{ customerId: "" }, { customerId: "x" }, { idempotencyKey: "" }, { idempotencyKey: "x" }, { leadId: "1; drop" }, { validUntil: "2026-02-30" }, { validUntil: "31/12/2026" }]) {
      expect(parseQuotationForm(quotation(over))).toEqual({ ok: false });
    }
  });
});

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

describe("parseQuotationItemForm", () => {
  const item = (over: Record<string, string> = {}) => form({ quotationId: KEY, serviceType: "hotel", unitPrice: "1500.50", ...over });
  it("reads a line with one unit by default, and a quantity and description", () => {
    expect(parseQuotationItemForm(item())).toEqual({ ok: true, value: { quotationId: KEY, serviceTypeCode: "hotel", quantity: 1, unitPrice: 1500.5, description: null, category: null, since: null } });
    expect(parseQuotationItemForm(item({ quantity: "2.5", unitPrice: "0", description: " غرفة مزدوجة " }))).toMatchObject({ ok: true, value: { quantity: 2.5, unitPrice: 0, description: "غرفة مزدوجة" } });
  });
  it("keeps the category of a Hajj or Umrah line only", () => {
    expect(parseQuotationItemForm(item({ serviceType: "hajj", category: "standard" }))).toMatchObject({ ok: true, value: { category: "standard" } });
    expect(parseQuotationItemForm(item({ serviceType: "umrah", category: "" }))).toMatchObject({ ok: true, value: { category: null } });
    expect(parseQuotationItemForm(item({ category: "standard" }))).toMatchObject({ ok: true, value: { category: null } });
    expect(parseQuotationItemForm(item({ serviceType: "hajj", category: "Standard!" }))).toEqual({ ok: false });
  });
  it("refuses a zero or forged quantity, a negative or missing price, a bad service and a long description", () => {
    for (const over of <Record<string, string>[]>[
      { quantity: "0" },
      { quantity: "-1" },
      { quantity: "1e3" },
      { unitPrice: "-5" },
      { unitPrice: "" },
      { serviceType: "Hotel" },
      { serviceType: "" },
      { quotationId: "x" },
      { description: "a".repeat(501) },
      { description: "two\nlines" },
    ]) {
      expect(parseQuotationItemForm(item(over))).toEqual({ ok: false });
    }
  });
});

describe("parseQuotationMoveForm", () => {
  const move = (over: Record<string, string> = {}) => form({ quotationId: KEY, from: "draft", to: "sent", ...over });
  it("reads a listed move", () => {
    expect(parseQuotationMoveForm(move())).toEqual({ ok: true, value: { quotationId: KEY, from: "draft", to: "sent", reason: null } });
    expect(parseQuotationMoveForm(move({ from: "rejected", to: "draft" })).ok).toBe(true);
  });
  it("refuses a move the quotation table does not list", () => {
    for (const over of <Record<string, string>[]>[{ from: "accepted", to: "draft" }, { from: "draft", to: "accepted" }, { from: "cancelled", to: "draft" }, { quotationId: "x" }, { to: "" }]) {
      expect(parseQuotationMoveForm(move(over))).toEqual({ ok: false });
    }
  });
});

describe("parseBookingForm", () => {
  const NOW = Date.parse("2026-12-02T10:00:00Z");
  const booking = (over: Record<string, string> = {}) => form({ customerId: KEY, placement: `${BRANCH}|${DEPARTMENT}`, title: " Dahab week ", ...over });
  it("reads a direct booking, and a quotation's with trip days and a destination", () => {
    expect(parseBookingForm(booking(), NOW)).toEqual({
      ok: true,
      value: { customerId: KEY, quotationId: null, leadId: null, branchId: BRANCH, departmentId: DEPARTMENT, title: "Dahab week", travelStart: null, travelEnd: null, countryCode: null, city: null, since: null },
    });
    expect(parseBookingForm(booking({ quotationId: LEAD, travelStart: "2026-12-10", travelEnd: "2026-12-10", country: "EG", city: "Dahab" }), NOW)).toMatchObject({
      ok: true,
      value: { quotationId: LEAD, travelStart: "2026-12-10", travelEnd: "2026-12-10", countryCode: "EG", city: "Dahab" },
    });
  });
  it("refuses a missing customer, place or title, a forged id, an impossible day, an end before the start and a bad country", () => {
    for (const over of <Record<string, string>[]>[
      { customerId: "" },
      { placement: "" },
      { placement: BRANCH },
      { placement: `${BRANCH}|${DEPARTMENT}|x` },
      { title: "" },
      { title: "a".repeat(201) },
      { quotationId: "x" },
      { leadId: "1; drop" },
      { travelStart: "2027-02-30" },
      { travelStart: "2026-12-10", travelEnd: "2026-12-09" },
      { country: "egy" },
      { city: "two\nlines" },
    ]) {
      expect(parseBookingForm(booking(over), NOW)).toEqual({ ok: false });
    }
  });
});

describe("parseBookingMoveForm", () => {
  const move = (over: Record<string, string> = {}) => form({ bookingId: KEY, from: "draft", to: "pending_approval", ...over });
  it("reads a listed move with an optional reason", () => {
    expect(parseBookingMoveForm(move())).toEqual({ ok: true, value: { bookingId: KEY, from: "draft", to: "pending_approval", reason: null } });
    expect(parseBookingMoveForm(move({ from: "confirmed", to: "cancelled", reason: "Visa refused" }))).toMatchObject({ ok: true, value: { reason: "Visa refused" } });
  });
  it("refuses a move the booking table does not list", () => {
    for (const over of <Record<string, string>[]>[{ from: "draft", to: "issued" }, { from: "cancelled", to: "draft" }, { from: "completed", to: "issued" }, { bookingId: "x" }, { reason: "a".repeat(501) }]) {
      expect(parseBookingMoveForm(move(over))).toEqual({ ok: false });
    }
  });
});

describe("parseBookingItemForm", () => {
  const item = (over: Record<string, string> = {}) => form({ bookingId: KEY, serviceType: "flight_ticket", currency: "EGP", costAmount: "9000", sellingAmount: "10500.50", ...over });
  it("reads a line, with zero amounts by default and an optional supplier", () => {
    expect(parseBookingItemForm(item())).toEqual({
      ok: true,
      value: { bookingId: KEY, serviceTypeCode: "flight_ticket", currencyCode: "EGP", costAmount: 9000, sellingAmount: 10500.5, supplierId: null, financeApproval: false, since: null },
    });
    expect(parseBookingItemForm(item({ costAmount: "", sellingAmount: "", supplier: LEAD, financeApproval: "on" }))).toMatchObject({
      ok: true,
      value: { costAmount: 0, sellingAmount: 0, supplierId: LEAD, financeApproval: true },
    });
  });
  it("refuses a negative or forged amount, a bad currency, service or supplier", () => {
    for (const over of <Record<string, string>[]>[{ costAmount: "-1" }, { sellingAmount: "1e3" }, { currency: "egp" }, { currency: "" }, { serviceType: "Hotel" }, { supplier: "x" }, { bookingId: "" }]) {
      expect(parseBookingItemForm(item(over))).toEqual({ ok: false });
    }
  });
});

describe("parseBookingItemMoveForm", () => {
  const move = (over: Record<string, string> = {}) => form({ bookingId: KEY, itemId: LEAD, from: "pending", to: "confirmed", ...over });
  it("reads a listed move, keeping a cancellation code only for a cancel", () => {
    expect(parseBookingItemMoveForm(move({ cancellationReason: "other" }))).toEqual({
      ok: true,
      value: { bookingId: KEY, itemId: LEAD, from: "pending", to: "confirmed", reason: null, cancellationCode: null },
    });
    expect(parseBookingItemMoveForm(move({ to: "cancelled", cancellationReason: "price_changed" }))).toMatchObject({ ok: true, value: { cancellationCode: "price_changed" } });
  });
  it("refuses a move the item table does not list and a forged code", () => {
    for (const over of <Record<string, string>[]>[{ from: "completed", to: "pending" }, { from: "draft", to: "no_show" }, { cancellationReason: "Other!" }, { itemId: "x" }]) {
      expect(parseBookingItemMoveForm(move(over))).toEqual({ ok: false });
    }
  });
});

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

describe("parsePassengerForm", () => {
  const traveller = (over: Record<string, string> = {}) => form({ bookingId: KEY, itemId: LEAD, customerId: BRANCH, firstName: "Hany", familyName: "Saad", ...over });
  it("reads a new traveller with a passport, and one already on file", () => {
    expect(parsePassengerForm(traveller({ passengerType: "adult", nationality: "EG", passportNumber: "a12 34567", passportExpiry: "2025-05-01", birthDate: "1990-01-31" }))).toEqual({
      ok: true,
      value: {
        bookingId: KEY,
        itemId: LEAD,
        customerId: BRANCH,
        passengerId: null,
        firstName: "Hany",
        familyName: "Saad",
        typeCode: "adult",
        birthDate: "1990-01-31",
        nationality: "EG",
        passportNumber: "A1234567",
        passportExpiry: "2025-05-01",
        since: null,
      },
    });
    expect(parsePassengerForm(traveller({ passengerId: DEPARTMENT, firstName: "", familyName: "" }))).toMatchObject({ ok: true, value: { passengerId: DEPARTMENT, firstName: null } });
  });
  it("refuses a new traveller without both names, a forged passport or country, and an impossible day", () => {
    for (const over of <Record<string, string>[]>[{ firstName: "" }, { familyName: "" }, { passportNumber: "A-1" }, { nationality: "Egypt" }, { birthDate: "1990-13-01" }, { passengerId: "x" }, { passengerType: "Adult" }]) {
      expect(parsePassengerForm(traveller(over))).toEqual({ ok: false });
    }
  });
});

describe("writeError for bookings", () => {
  it("sorts the booking functions' refusals", () => {
    expect(writeError({ code: "P0001", message: "only an accepted quotation can produce a booking" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "cancellation requires a reason" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "booking item is archived" })).toBe("stale");
  });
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
});

const upload = (over: Record<string, string> = {}) =>
  form({ targetType: "passenger", targetId: KEY, documentType: "passport", title: " Passport scan ", expiresOn: "", idempotencyKey: SEND, ...over });

describe("parseDocumentForm", () => {
  it("reads an upload and keeps an expiry day as the end of that day in UTC", () => {
    expect(parseDocumentForm(upload())).toEqual({
      ok: true,
      value: { targetType: "passenger", targetId: KEY, typeCode: "passport", title: "Passport scan", expiresAt: null, isConfidential: false, key: SEND },
    });
    expect(parseDocumentForm(upload({ expiresOn: "2025-02-28", confidential: "on" }))).toMatchObject({ ok: true, value: { expiresAt: "2025-02-28T23:59:59Z", isConfidential: true } });
  });
  it("refuses a pairing upload_document would refuse, an unknown target, no title, no key and an impossible day", () => {
    for (const over of <Record<string, string>[]>[
      { targetType: "supplier" },
      { targetType: "booking", documentType: "ticket" },
      { targetType: "invoice", documentType: "invoice" },
      { targetId: "x" },
      { title: "  " },
      { idempotencyKey: "" },
      { expiresOn: "2031-02-30" },
      { documentType: "Passport" },
    ]) {
      expect(parseDocumentForm(upload(over))).toEqual({ ok: false });
    }
  });
});

describe("documentFile", () => {
  const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type });
  it("takes a pdf or image whose media type matches its extension", () => {
    expect(documentFile(file("Passport.PDF", "application/pdf"))).toMatchObject({ fileName: "Passport.PDF", fileTypeCode: "pdf", size: 10, contentType: "application/pdf" });
    expect(documentFile(file("photo.jpg", "image/jpeg"))).toMatchObject({ fileTypeCode: "jpg" });
  });
  it("refuses text, an empty or oversize file, a mismatched type and a path in the name", () => {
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
    expect(documentFile(file("a.pdf", "application/pdf", 0))).toBeNull();
    expect(documentFile(file("a.pdf", "application/pdf", DOCUMENT_MAX_BYTES + 1))).toBeNull();
    expect(documentFile(file("a.pdf", "image/png"))).toBeNull();
    expect(documentFile(file("a.exe", "application/octet-stream"))).toBeNull();
    expect(documentFile(file("noext", "application/pdf"))).toBeNull();
    expect(documentFile(file("dir\\a.pdf", "application/pdf"))).toBeNull();
    expect(documentFile(file("dir/a.pdf", "application/pdf"))).toBeNull();
    expect(documentFile(file(`${"a".repeat(201)}.pdf`, "application/pdf"))).toBeNull();
  });
});

describe("document record forms", () => {
  it("reads a new version, an archive and a hold, each reason required where the database requires it", () => {
    expect(parseVersionForm(form({ documentId: KEY, idempotencyKey: SEND }))).toEqual({ ok: true, value: { documentId: KEY, key: SEND } });
    expect(parseVersionForm(form({ documentId: "x", idempotencyKey: SEND }))).toEqual({ ok: false });
    expect(parseVersionForm(form({ documentId: KEY }))).toEqual({ ok: false });
    expect(parseArchiveForm(form({ documentId: KEY, reason: " superseded " }))).toEqual({ ok: true, value: { documentId: KEY, reason: "superseded" } });
    expect(parseArchiveForm(form({ documentId: KEY, reason: "  " }))).toEqual({ ok: false });
    expect(parseHoldForm(form({ documentId: KEY, active: "true", reason: "audit" }))).toEqual({ ok: true, value: { documentId: KEY, active: true, reason: "audit" } });
    expect(parseHoldForm(form({ documentId: KEY, active: "false", reason: "closed" }))).toMatchObject({ ok: true, value: { active: false } });
    for (const over of <Record<string, string>[]>[{ active: "yes" }, { reason: "" }, { reason: "a".repeat(501) }, { reason: "a\u0007" }]) {
      expect(parseHoldForm(form({ documentId: KEY, active: "true", reason: "audit", ...over }))).toEqual({ ok: false });
    }
  });
});

describe("booking item action forms", () => {
  const item = { bookingId: KEY, itemId: BRANCH };
  it("reads a reassignment naming at least one owner, keeping the others", () => {
    expect(parseReassignForm(form({ ...item, salesOwner: DEPARTMENT, reason: "leave" }))).toEqual({
      ok: true,
      value: { ...item, ownerId: null, salesOwnerId: DEPARTMENT, operationalOwnerId: null, reason: "leave" },
    });
    for (const over of <Record<string, string>[]>[{ salesOwner: "" }, { reason: "" }, { owner: "x" }]) {
      expect(parseReassignForm(form({ ...item, salesOwner: DEPARTMENT, reason: "leave", ...over }))).toEqual({ ok: false });
    }
  });
  it("reads a manifest correction only with the entry, the passenger and a reason", () => {
    const fix = { ...item, linkId: DEPARTMENT, passengerId: KEY, reason: "typo" };
    expect(parseManifestForm(form(fix))).toEqual({ ok: true, value: fix });
    for (const over of <Record<string, string>[]>[{ linkId: "" }, { passengerId: "x" }, { reason: " " }]) expect(parseManifestForm(form({ ...fix, ...over }))).toEqual({ ok: false });
  });
  it("reads an internal link to a branch and department, the reason optional", () => {
    expect(parseInternalLinkForm(form({ ...item, placement: `${BRANCH}|${DEPARTMENT}` }))).toEqual({
      ok: true,
      value: { ...item, branchId: BRANCH, departmentId: DEPARTMENT, reason: null, since: null },
    });
    expect(parseInternalLinkForm(form({ ...item, placement: BRANCH }))).toEqual({ ok: false });
  });
  it("tells one price from another, and never shows a cost the reader may not see", () => {
    const price = { selling_amount: 3900, cost_amount: 3000, currency_code: "EGP" };
    expect(priceSeen(price)).toBe("3900.00/3000.00/EGP");
    expect(priceSeen({ ...price, selling_amount: "3900.00" })).toBe(priceSeen(price));
    for (const changed of [{ selling_amount: 3900.01 }, { cost_amount: 3000.01 }, { cost_amount: null }, { currency_code: "USD" }])
      expect(priceSeen({ ...price, ...changed })).not.toBe(priceSeen(price));
    expect(priceSeen({ ...price, cost_amount: null })).toBe("3900.00/-/EGP");
  });
  it("knows a finance request made at another price, and says nothing about one that stored no price", () => {
    const item = { selling_amount: 3950, currency_code: "EGP" };
    const request = { requested_selling_amount: 3950, requested_currency_code: "EGP" };
    expect(priceMoved(item, request)).toBe(false);
    expect(priceMoved(item, { ...request, requested_selling_amount: "3950.00" })).toBe(false);
    expect(priceMoved(item, { ...request, requested_selling_amount: 3900 })).toBe(true);
    expect(priceMoved(item, { ...request, requested_selling_amount: 3950.01 })).toBe(true);
    expect(priceMoved(item, { ...request, requested_currency_code: "USD" })).toBe(true);
    expect(priceMoved(item, { requested_selling_amount: null, requested_currency_code: null })).toBe(false);
  });
  it("reads finance requests, reviews and withdrawals", () => {
    expect(parseFinanceRequestForm(form(item))).toEqual({ ok: true, value: { ...item, reason: null } });
    expect(parseFinanceReviewForm(form({ bookingId: KEY, approvalId: DEPARTMENT, decision: "approved", seen: "3900.00/3000.00/EGP" }))).toEqual({
      ok: true,
      value: { bookingId: KEY, approvalId: DEPARTMENT, decision: "approved", reason: null, seen: "3900.00/3000.00/EGP" },
    });
    expect(parseFinanceReviewForm(form({ bookingId: KEY, approvalId: DEPARTMENT, decision: "pending" }))).toEqual({ ok: false });
    expect(parseFinanceWithdrawForm(form({ ...item, reason: "waived" }))).toEqual({ ok: true, value: { ...item, reason: "waived" } });
    expect(parseFinanceWithdrawForm(form(item))).toEqual({ ok: false });
  });
});

describe("writeError for document and item actions", () => {
  it("sorts their refusals", () => {
    expect(writeError({ code: "P0001", message: "archiving a document requires a reason" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "file type exe is not allowed" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "document legal hold is already active" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "cannot add a version to an archived document" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "a finance approval request is already pending for this booking item" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "only a pending finance approval can be reviewed (is approved)" })).toBe("stale");
    expect(writeError({ code: "42501", message: "a finance approval request is scoped to items assigned to you" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "manifest entry is not in your tenant" })).toBe("denied");
  });
});

describe("service desk forms", () => {
  const desk = { customerId: KEY, title: " Seat by the window ", kind: "seat_request", severity: "high", description: "Line one\nLine two", bookingId: DEPARTMENT, since: SINCE };
  it("reads a service request or a complaint, trimmed, with optional severity, description and booking", () => {
    const value = { customerId: KEY, title: "Seat by the window", kindCode: "seat_request", severityCode: "high", description: "Line one\nLine two", bookingId: DEPARTMENT, since: SINCE };
    expect(parseServiceRequestForm(form(desk), NOW)).toEqual({ ok: true, value });
    expect(parseComplaintForm(form({ ...desk, kind: "pricing" }), NOW)).toEqual({ ok: true, value: { ...value, kindCode: "pricing" } });
    expect(parseComplaintForm(form({ customerId: KEY, title: "Late", kind: "other" }), NOW)).toEqual({
      ok: true,
      value: { customerId: KEY, title: "Late", kindCode: "other", severityCode: null, description: null, bookingId: null, since: null },
    });
    for (const over of <Record<string, string>[]>[
      { customerId: "" },
      { title: "  " },
      { title: "two\nlines" },
      { title: "x".repeat(201) },
      { kind: "" },
      { kind: "Seat Request" },
      { severity: "HIGH" },
      { description: "x".repeat(4001) },
      { description: "bell\u0007" },
      { bookingId: "x" },
    ]) {
      expect(parseServiceRequestForm(form({ ...desk, ...over }), NOW), JSON.stringify(over)).toEqual({ ok: false });
    }
  });
  it("reads a conversation on a channel, the customer optional", () => {
    expect(parseConversationForm(form({ channel: "whatsapp", customerId: KEY, since: SINCE }), NOW)).toEqual({ ok: true, value: { channelCode: "whatsapp", customerId: KEY, since: SINCE } });
    expect(parseConversationForm(form({ channel: "phone" }), NOW)).toEqual({ ok: true, value: { channelCode: "phone", customerId: null, since: null } });
    expect(parseConversationForm(form({ channel: "" }), NOW)).toEqual({ ok: false });
    expect(parseConversationForm(form({ channel: "phone", customerId: "x" }), NOW)).toEqual({ ok: false });
  });
  it("reads a message with the sender kind its direction implies", () => {
    const sent = { conversationId: KEY, direction: "outbound", body: " Your seat is 12A.\nSafe travels. ", since: SINCE };
    expect(parseMessageForm(form(sent), NOW)).toEqual({
      ok: true,
      value: { conversationId: KEY, direction: "outbound", senderType: "user", body: "Your seat is 12A.\nSafe travels.", since: SINCE },
    });
    expect(parseMessageForm(form({ ...sent, direction: "inbound" }), NOW)).toMatchObject({ ok: true, value: { senderType: "customer" } });
    expect(parseMessageForm(form({ ...sent, direction: "internal" }), NOW)).toMatchObject({ ok: true, value: { senderType: "user" } });
    expect(parseMessageForm(form({ ...sent, body: "x".repeat(MESSAGE_MAX) }), NOW).ok).toBe(true);
    for (const over of <Record<string, string>[]>[{ direction: "sideways" }, { direction: "" }, { body: "   " }, { body: "x".repeat(MESSAGE_MAX + 1) }, { conversationId: "" }]) {
      expect(parseMessageForm(form({ ...sent, ...over }), NOW), JSON.stringify(over)).toEqual({ ok: false });
    }
  });
  it("reads only the moves each desk lists", () => {
    const move = (from: string, to: string, extra: Record<string, string> = {}) => form({ id: KEY, from, to, ...extra });
    expect(parseServiceRequestMoveForm(move("requested", "in_progress"))).toEqual({ ok: true, value: { id: KEY, from: "requested", to: "in_progress", reason: null } });
    expect(parseServiceRequestMoveForm(move("requested", "closed"))).toEqual({ ok: false });
    expect(parseComplaintMoveForm(move("new", "acknowledged", { reason: "called back" }))).toEqual({ ok: true, value: { id: KEY, from: "new", to: "acknowledged", reason: "called back" } });
    expect(parseComplaintMoveForm(move("new", "in_progress"))).toEqual({ ok: false });
    expect(parseConversationMoveForm(move("closed", "open"))).toMatchObject({ ok: true });
    expect(parseConversationMoveForm(move("open", "closed"))).toEqual({ ok: false });
    expect(parseConversationMoveForm(move("assigned", "escalated", { reason: "x".repeat(501) }))).toEqual({ ok: false });
    expect(parseConversationMoveForm(form({ id: "x", from: "open", to: "assigned" }))).toEqual({ ok: false });
  });
  it("sorts the desk functions' refusals", () => {
    expect(writeError({ code: "P0001", message: "invalid complaint transition new -> closed" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invalid service request transition requested -> closed" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invalid conversation transition open -> closed" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "conversation is closed; reopen it before sending a message" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "conversation not found in your tenant" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "you have no primary branch assignment; a complaint must be filed under a branch" })).toBe("denied");
    expect(writeError({ code: "42501", message: "permission denied: ESCALATE_CONVERSATION" })).toBe("denied");
  });
});

describe("finance forms", () => {
  const NOW_F = Date.parse("2026-12-05T10:00:00Z");
  const OTHER = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";
  it("reads an invoice and refuses a zero, a bad amount or a due day before the invoice day", () => {
    const invoice = { customerId: KEY, totalAmount: "1250.50", invoiceDate: "2026-12-05", dueDate: "2026-12-12", idempotencyKey: SEND };
    expect(parseInvoiceForm(form(invoice))).toEqual({ ok: true, value: { customerId: KEY, bookingId: null, totalAmount: 1250.5, invoiceDate: "2026-12-05", dueDate: "2026-12-12", key: SEND } });
    expect(parseInvoiceForm(form({ customerId: KEY, totalAmount: "10", bookingId: OTHER, idempotencyKey: SEND }))).toEqual({ ok: true, value: { customerId: KEY, bookingId: OTHER, totalAmount: 10, invoiceDate: null, dueDate: null, key: SEND } });
    for (const over of <Record<string, string>[]>[{ totalAmount: "0" }, { totalAmount: "0.00" }, { totalAmount: "-5" }, { totalAmount: "1.234" }, { totalAmount: "" }, { dueDate: "2026-12-01" }, { invoiceDate: "2026-02-30" }, { customerId: "" }, { bookingId: "x" }, { idempotencyKey: "" }]) {
      expect(parseInvoiceForm(form({ ...invoice, ...over })), JSON.stringify(over)).toEqual({ ok: false });
    }
  });
  it("issues only a draft and voids only with a reason", () => {
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "draft", to: "issued" }))).toEqual({ ok: true, value: { invoiceId: KEY, from: "draft", to: "issued", reason: null } });
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "issued", to: "issued" }))).toEqual({ ok: false });
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "issued", to: "voided", reason: "wrong customer" }))).toEqual({ ok: true, value: { invoiceId: KEY, from: "issued", to: "voided", reason: "wrong customer" } });
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "issued", to: "voided" }))).toEqual({ ok: false });
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "voided", to: "voided", reason: "again" }))).toEqual({ ok: false });
    expect(parseInvoiceMoveForm(form({ invoiceId: KEY, from: "draft", to: "paid" }))).toEqual({ ok: false });
  });
  it("reads a payment, its time in Cairo and never in the future", () => {
    const pay = { invoiceId: KEY, amount: "500", method: "bank_transfer", paidAt: "2026-12-05T11:30", reference: " TRX-77 ", idempotencyKey: SEND };
    expect(parsePaymentForm(form(pay), NOW_F)).toEqual({ ok: true, value: { invoiceId: KEY, amount: 500, methodCode: "bank_transfer", paidAt: "2026-12-05T09:30:00.000Z", reference: "TRX-77", key: SEND, accountId: null, rateId: null } });
    expect(parsePaymentForm(form({ invoiceId: KEY, amount: "1", method: "cash", idempotencyKey: SEND }), NOW_F)).toMatchObject({ ok: true, value: { paidAt: null, reference: null } });
    for (const over of <Record<string, string>[]>[{ amount: "0" }, { method: "" }, { method: "Cash!" }, { paidAt: "2026-12-06T12:00" }, { paidAt: "soon" }, { reference: "x".repeat(101) }, { idempotencyKey: "" }]) {
      expect(parsePaymentForm(form({ ...pay, ...over }), NOW_F), JSON.stringify(over)).toEqual({ ok: false });
    }
  });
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
  it("reads a receipt, a refund, a refund move and a supplier payment", () => {
    expect(parseReceiptForm(form({ paymentId: KEY, invoiceId: OTHER }))).toEqual({ ok: true, value: { paymentId: KEY, invoiceId: OTHER } });
    expect(parseReceiptForm(form({ paymentId: "" }))).toEqual({ ok: false });
    const refund = { customerId: KEY, amount: "75", refundReason: "supplier_cancelled", originalPaymentId: OTHER, idempotencyKey: SEND };
    expect(parseRefundForm(form(refund))).toEqual({
      ok: true,
      value: { customerId: KEY, amount: 75, reasonCode: "supplier_cancelled", bookingId: null, originalPaymentId: OTHER, key: SEND },
    });
    expect(parseRefundForm(form({ ...refund, refundReason: "" }))).toEqual({ ok: false });
    expect(parseRefundForm(form({ ...refund, idempotencyKey: "" }))).toEqual({ ok: false });
    expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "requested", to: "approved" }))).toMatchObject({ ok: true, value: { seen: SEEN } });
    expect(parseRefundMoveForm(form({ id: KEY, held: "x", from: "requested", to: "approved" }))).toEqual({ ok: false });
    expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, from: "requested", to: "approved" }))).toEqual({ ok: false });
    expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "processing", to: "completed" }))).toMatchObject({ ok: true });
    expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "completed", to: "cancelled" }))).toEqual({ ok: false });
    expect(parseRefundMoveForm(form({ id: KEY, seen: SEEN, held: "x", from: "requested", to: "processing" }))).toEqual({ ok: false });
    const paid = { supplierId: KEY, amount: "300.25", method: "cash", bookingId: OTHER, idempotencyKey: SEND };
    expect(parseSupplierPaymentForm(form(paid), NOW_F)).toEqual({
      ok: true,
      value: { supplierId: KEY, amount: 300.25, methodCode: "cash", bookingId: OTHER, paidAt: null, reference: null, key: SEND, accountId: null, rateId: null },
    });
    expect(parseSupplierPaymentForm(form({ ...paid, amount: "0" }), NOW_F)).toEqual({ ok: false });
    expect(parseSupplierPaymentForm(form({ ...paid, idempotencyKey: "" }), NOW_F)).toEqual({ ok: false });
  });
  it("sorts the finance functions' refusals", () => {
    expect(writeError({ code: "P0001", message: "payment 900 exceeds invoice outstanding 500 (total 500, already allocated 0)" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invoice total_amount must be greater than zero" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "unknown payment_method: crypto" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invoice INV-2026-3 is already voided" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "only a draft invoice can be issued (is issued)" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "invoice is archived or voided" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "only an issued/partially_paid/overdue invoice can be paid (is draft)" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "a receipt already exists for this payment" })).toBe("stale");
    expect(writeError({ code: "P0001", message: "refund transition not allowed: completed -> cancelled" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "invoice is not in your tenant" })).toBe("denied");
    expect(writeError({ code: "42501", message: "permission denied: RECORD_PAYMENT" })).toBe("denied");
  });
});

describe("parseUserForm", () => {
  const user = (over: Record<string, string> = {}) => form({ fullName: " Mona Adel ", email: " Mona@Example.COM ", ...over });
  it("reads an invitation with a lowercased email and an optional phone", () => {
    expect(parseUserForm(user())).toEqual({ ok: true, value: { fullName: "Mona Adel", email: "mona@example.com", phone: null, since: null } });
    expect(parseUserForm(user({ phone: " +201001234567 " }))).toMatchObject({ ok: true, value: { phone: "+201001234567" } });
  });
  it("refuses a missing name, a malformed email and an overlong value", () => {
    for (const over of <Record<string, string>[]>[{ fullName: " " }, { email: "" }, { email: "mona" }, { email: "mona@example" }, { email: "a b@example.com" }, { fullName: "x".repeat(201) }, { phone: "1".repeat(41) }]) {
      expect(parseUserForm(user(over))).toEqual({ ok: false });
    }
  });
});

describe("parseRoleAssignForm", () => {
  const USER = "fe1c0000-0000-0000-0000-0000000000a1";
  const role = (over: Record<string, string> = {}) => form({ userId: USER, role: "employee", scope: "tenant", ...over });
  it("reads each scope as one select value", () => {
    expect(parseRoleAssignForm(role())).toEqual({ ok: true, value: { userId: USER, roleCode: "employee", scope: { type: "tenant" }, since: null } });
    expect(parseRoleAssignForm(role({ scope: `branch:${BRANCH.toUpperCase()}` }))).toMatchObject({ ok: true, value: { scope: { type: "branch", branchId: BRANCH } } });
    expect(parseRoleAssignForm(role({ scope: `department:${DEPARTMENT}` }))).toMatchObject({ ok: true, value: { scope: { type: "department", departmentId: DEPARTMENT } } });
  });
  it("refuses a missing role, the platform scope and a malformed scope", () => {
    for (const over of <Record<string, string>[]>[{ role: "" }, { role: "Owner!" }, { userId: "nope" }, { scope: "" }, { scope: "platform" }, { scope: "branch:" }, { scope: `branch:${BRANCH}:x` }, { scope: `team:${BRANCH}` }]) {
      expect(parseRoleAssignForm(role(over))).toEqual({ ok: false });
    }
  });
});

describe("parseRoleRevokeForm", () => {
  it("reads the user and the assignment and refuses either missing", () => {
    expect(parseRoleRevokeForm(form({ userId: BRANCH, assignmentId: DEPARTMENT }))).toEqual({ ok: true, value: { userId: BRANCH, assignmentId: DEPARTMENT } });
    expect(parseRoleRevokeForm(form({ userId: BRANCH }))).toEqual({ ok: false });
    expect(parseRoleRevokeForm(form({ assignmentId: DEPARTMENT }))).toEqual({ ok: false });
  });
});

const changesOf = (changes: string[], fields: Record<string, string> = {}) => {
  const data = form(fields);
  for (const change of changes) data.append("change", change);
  return data;
};

describe("parseFeatureChanges", () => {
  it("sorts the changed ticks into on and off, each once", () => {
    expect(parseFeatureChanges(changesOf(["CREATE_LEAD:on", "CREATE_TASK:off", "CREATE_LEAD:on"]))).toEqual({ ok: true, value: { on: ["CREATE_LEAD"], off: ["CREATE_TASK"] } });
  });

  it("refuses nothing, too much, a malformed change and one feature asked for both ways", () => {
    for (const bad of [[], ["CREATE_LEAD"], ["create_lead:on"], ["CREATE_LEAD:maybe"], ["CREATE_LEAD:on", "CREATE_LEAD:off"], Array.from({ length: 1001 }, (_, i) => `KEY_${i}:on`)])
      expect(parseFeatureChanges(changesOf(bad)), bad.slice(0, 2).join()).toEqual({ ok: false });
  });
});

describe("parseMemberFeatureChanges", () => {
  it("gathers the changes per member", () => {
    expect(parseMemberFeatureChanges(changesOf([`${BRANCH}:CREATE_LEAD:on`, `${DEPARTMENT}:CREATE_LEAD:off`, `${BRANCH}:CREATE_TASK:off`]))).toEqual({
      ok: true,
      value: [
        { userId: BRANCH, on: ["CREATE_LEAD"], off: ["CREATE_TASK"] },
        { userId: DEPARTMENT, on: [], off: ["CREATE_LEAD"] },
      ],
    });
  });

  it("refuses the whole save when any part is wrong", () => {
    for (const bad of [[], ["CREATE_LEAD:on"], ["x:CREATE_LEAD:on"], [`${BRANCH}:CREATE_LEAD:on`, `${BRANCH}:CREATE_LEAD:off`], [`${BRANCH}:CREATE_LEAD:on`, `${DEPARTMENT}:`]])
      expect(parseMemberFeatureChanges(changesOf(bad)), bad.join()).toEqual({ ok: false });
  });
});

describe("parseFeatureGroupForm", () => {
  it("reads the name, the place and the features moved", () => {
    expect(parseFeatureGroupForm(changesOf(["CREATE_LEAD:on", "CREATE_TASK:off"], { name: " Front desk ", sortOrder: "15" }))).toEqual({
      ok: true,
      value: { name: "Front desk", sortOrder: 15, on: ["CREATE_LEAD"], off: ["CREATE_TASK"] },
    });
  });

  it("keeps a built-in group translated when its shown name is unchanged or cleared", () => {
    for (const name of ["Bookings", ""])
      expect(parseFeatureGroupForm(form({ name, shown: "Bookings", sortOrder: "1" }))).toEqual({ ok: true, value: { name: null, sortOrder: 1, on: [], off: [] } });
  });

  it("refuses a custom group without a name, a long name, a place out of range and a malformed change", () => {
    for (const bad of [{ name: "", sortOrder: "1" }, { name: "x".repeat(61), sortOrder: "1" }, { name: "A", sortOrder: "1001" }, { name: "A", sortOrder: "-1" }])
      expect(parseFeatureGroupForm(form(bad))).toEqual({ ok: false });
    expect(parseFeatureGroupForm(changesOf(["nope"], { name: "A", sortOrder: "1" }))).toEqual({ ok: false });
  });
});

describe("parseListValueForm", () => {
  const choice = (over: Record<string, string> = {}) =>
    form({ list: "lead_source", code: "walk_in", name: "Walk-in", shown: "Walk-in", label: "Walk in", original: "Walk in", sortOrder: "3", isActive: "on", ...over });
  const saved = (over: Record<string, string> = {}) => parseListValueForm(choice(over));

  it("reads a renamed choice, its place and whether it is offered", () => {
    expect(saved({ name: " Came to the office ", sortOrder: "7" })).toEqual({ ok: true, value: { list: "lead_source", code: "walk_in", label: "Came to the office", sortOrder: 7, isActive: true } });
    expect(parseListValueForm(form({ list: "lead_source", code: "walk_in", name: "Other", shown: "Walk-in", label: "Walk in", original: "Walk in", sortOrder: "3" }))).toMatchObject({ ok: true, value: { isActive: false } });
  });

  it("keeps the stored name when the shown translation is unchanged, so moving a choice never renames it", () => {
    expect(saved({ name: "زيارة", shown: "زيارة", sortOrder: "9" })).toMatchObject({ ok: true, value: { label: "Walk in", sortOrder: 9 } });
  });

  it("returns to the built-in name when the name is cleared, and refuses that for the company's own choice", () => {
    expect(saved({ name: "", label: "Came to the office", shown: "Came to the office" })).toMatchObject({ ok: true, value: { label: "Walk in" } });
    expect(saved({ name: "", original: "" })).toEqual({ ok: false });
  });

  it("reads a new choice without a code", () => {
    expect(parseListValueForm(form({ list: "record_tag", name: "VIP family", sortOrder: "", isActive: "on" }))).toEqual({ ok: true, value: { list: "record_tag", code: null, label: "VIP family", sortOrder: 0, isActive: true } });
  });

  it("refuses a list the company does not own, a malformed code, a long name and a place out of range", () => {
    for (const over of <Record<string, string>[]>[{ list: "" }, { list: "approval_status_code" }, { list: "toString" }, { code: "a;drop" }, { name: "x".repeat(81) }, { sortOrder: "-1" }, { sortOrder: "10001" }, { sortOrder: "1.5" }])
      expect(saved(over), JSON.stringify(over)).toEqual({ ok: false });
  });
});

describe("parseGroupCode", () => {
  it("reads a code and nothing else", () => {
    expect(parseGroupCode(form({ code: "custom_1f" }))).toBe("custom_1f");
    for (const code of ["", "1a", "a b", "a;drop", "x".repeat(61)]) expect(parseGroupCode(form({ code }))).toBeNull();
  });
});

describe("parseBranchAssignForm", () => {
  const USER = "fe1c0000-0000-0000-0000-0000000000a1";
  const place = (over: Record<string, string> = {}) => form({ userId: USER, place: BRANCH, ...over });
  it("reads a branch, a branch with a department, the primary flag and a transfer type", () => {
    expect(parseBranchAssignForm(place())).toEqual({ ok: true, value: { userId: USER, branchId: BRANCH, departmentId: null, isPrimary: false, transferTypeCode: null, since: null } });
    expect(parseBranchAssignForm(place({ place: `${BRANCH}|${DEPARTMENT}`, primary: "on", transferType: "permanent" }))).toMatchObject({
      ok: true,
      value: { branchId: BRANCH, departmentId: DEPARTMENT, isPrimary: true, transferTypeCode: "permanent" },
    });
  });
  it("refuses a malformed place and an unknown transfer type", () => {
    for (const over of <Record<string, string>[]>[{ place: "" }, { place: `${BRANCH}|` }, { place: `${BRANCH}|${DEPARTMENT}|${DEPARTMENT}` }, { place: "b1" }, { transferType: "forever" }, { userId: "" }]) {
      expect(parseBranchAssignForm(place(over))).toEqual({ ok: false });
    }
  });
});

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

describe("parseBranchForm", () => {
  const branch = (over: Record<string, string> = {}) => form({ branchName: " Giza Office ", slug: " Giza-Office ", ...over });
  it("reads a branch with a lowercased slug and the optional phone and address", () => {
    expect(parseBranchForm(branch())).toEqual({ ok: true, value: { name: "Giza Office", slug: "giza-office", phone: null, address: null, since: null } });
    expect(parseBranchForm(branch({ phone: "0233334444", address: " 1 Pyramids St " }))).toMatchObject({ ok: true, value: { phone: "0233334444", address: "1 Pyramids St" } });
  });
  it("refuses a missing name and a malformed or overlong slug", () => {
    for (const over of <Record<string, string>[]>[{ branchName: "" }, { slug: "" }, { slug: "giza office" }, { slug: "-giza" }, { slug: "giza--office" }, { slug: "a".repeat(61) }, { address: "x".repeat(501) }]) {
      expect(parseBranchForm(branch(over))).toEqual({ ok: false });
    }
  });
});

describe("parseDepartmentForm", () => {
  const department = (over: Record<string, string> = {}) => form({ branchId: BRANCH, departmentType: "sales", departmentName: " Sales Floor ", ...over });
  it("reads a department of one branch", () => {
    expect(parseDepartmentForm(department())).toEqual({ ok: true, value: { branchId: BRANCH, typeCode: "sales", name: "Sales Floor", since: null } });
  });
  it("refuses a missing branch, type or name", () => {
    for (const over of <Record<string, string>[]>[{ branchId: "" }, { departmentType: "" }, { departmentName: " " }]) {
      expect(parseDepartmentForm(department(over))).toEqual({ ok: false });
    }
  });
});

describe("parseAccountSecurityForm", () => {
  const ask = (over: Record<string, string>) => parseAccountSecurityForm(form({ userId: KEY, action: "suspend", ...over }));

  it("reads the action and an optional note, trimmed", () => {
    expect(ask({ reason: " Lost laptop " })).toEqual({ ok: true, value: { userId: KEY, action: "suspend", reason: "Lost laptop" } });
    expect(ask({ action: "invite" })).toEqual({ ok: true, value: { userId: KEY, action: "invite", reason: null } });
    expect(ask({ reason: " " })).toEqual({ ok: true, value: { userId: KEY, action: "suspend", reason: null } });
  });

  it("refuses an unknown action, a bad member id and a note too long or with control characters", () => {
    for (const over of [{ action: "delete" }, { action: "" }, { userId: "x" }, { reason: "x".repeat(501) }, { reason: "a\u0007b" }] as Record<string, string>[]) expect(ask(over)).toEqual({ ok: false });
  });
});

describe("the company edit forms", () => {
  it("read a member, a branch and a department, trimmed, a blank optional field as blank", () => {
    const other = "3f0e8a52-1111-4222-8333-444455556666";
    const work = { userId: KEY, toUserId: other, reason: " Leaves on Thursday " };
    expect(parseHandoverForm(form(work))).toEqual({ ok: true, value: { userId: KEY, toUserId: other, reason: "Leaves on Thursday" } });
    for (const over of [{ userId: "x" }, { toUserId: "" }, { toUserId: KEY }, { reason: " " }]) expect(parseHandoverForm(form({ ...work, ...over }))).toEqual({ ok: false });
    expect(parseMemberEditForm(form({ userId: KEY, fullName: " Mona Adel ", phone: "" }))).toEqual({ ok: true, value: { userId: KEY, fullName: "Mona Adel", phone: "" } });
    expect(parseBranchEditForm(form({ branchId: BRANCH, branchName: " Giza ", phone: "0100", address: " 1 Nile St " }))).toEqual({ ok: true, value: { branchId: BRANCH, name: "Giza", phone: "0100", address: "1 Nile St" } });
    expect(parseDepartmentEditForm(form({ departmentId: DEPARTMENT, departmentName: " Visas ", departmentType: "sales" }))).toEqual({ ok: true, value: { departmentId: DEPARTMENT, name: "Visas", typeCode: "sales" } });
  });

  it("refuse a missing id or name and an overlong value", () => {
    const long = "x".repeat(501);
    for (const over of [{ userId: "x" }, { fullName: " " }, { phone: long }]) expect(parseMemberEditForm(form({ userId: KEY, fullName: "Mona", phone: "", ...over }))).toEqual({ ok: false });
    for (const over of [{ branchId: "" }, { branchName: "" }, { phone: long }, { address: long }]) expect(parseBranchEditForm(form({ branchId: BRANCH, branchName: "Giza", phone: "", address: "", ...over }))).toEqual({ ok: false });
    for (const over of [{ departmentId: "" }, { departmentName: "" }, { departmentType: "" }]) expect(parseDepartmentEditForm(form({ departmentId: DEPARTMENT, departmentName: "Visas", departmentType: "sales", ...over }))).toEqual({ ok: false });
  });
});

describe("parseStructureActiveForm", () => {
  it("reads which place closes or reopens", () => {
    expect(parseStructureActiveForm(form({ kind: "branch", id: BRANCH, active: "false" }))).toEqual({ ok: true, value: { kind: "branch", id: BRANCH, active: false } });
    expect(parseStructureActiveForm(form({ kind: "department", id: DEPARTMENT, active: "true" }))).toEqual({ ok: true, value: { kind: "department", id: DEPARTMENT, active: true } });
  });

  it("refuses another kind, a bad id and an unclear state", () => {
    for (const over of [{ kind: "tenant" }, { id: "1" }, { active: "" }, { active: "0" }]) expect(parseStructureActiveForm(form({ kind: "branch", id: BRANCH, active: "true", ...over }))).toEqual({ ok: false });
  });
});

describe("parseTagForm", () => {
  it("reads the tag and the end state asked for", () => {
    expect(parseTagForm(form({ on: "customer", id: KEY, tag: "add:vip" }))).toEqual({ ok: true, value: { on: "customer", id: KEY, tagCode: "vip", add: true } });
    expect(parseTagForm(form({ on: "lead", id: KEY, tag: "remove:price_sensitive" }))).toEqual({ ok: true, value: { on: "lead", id: KEY, tagCode: "price_sensitive", add: false } });
  });

  it("refuses another record, a bad id and a tag without its change", () => {
    for (const over of [{ on: "booking" }, { id: "" }, { tag: "vip" }, { tag: "toggle:vip" }, { tag: "add:" }, { tag: "add:VIP!" }]) expect(parseTagForm(form({ on: "lead", id: KEY, tag: "add:vip", ...over }))).toEqual({ ok: false });
  });
});

describe("parseCustomerBranchForm", () => {
  it("reads the customer and the branch and refuses either missing", () => {
    expect(parseCustomerBranchForm(form({ customerId: KEY, branchId: BRANCH }))).toEqual({ ok: true, value: { customerId: KEY, branchId: BRANCH } });
    for (const over of [{ customerId: "" }, { branchId: "x" }]) expect(parseCustomerBranchForm(form({ customerId: KEY, branchId: BRANCH, ...over }))).toEqual({ ok: false });
  });
});

describe("parseServiceDetailForm", () => {
  const B = "1b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  const I = "2b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  const P = "3b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  const flight = (over: Record<string, string> = {}) =>
    form({ bookingId: B, itemId: I, kind: "flight", segment_number: "1", airline_code: "ms", flight_number: "777", origin_airport_code: "cai", destination_airport_code: "JED", departs_at: "2026-12-20T10:00", ...over });
  const hotel = (over: Record<string, string> = {}) =>
    form({ bookingId: B, itemId: I, kind: "hotel", hotel_name: "Nile View", check_in_on: "2026-12-10", check_out_on: "2026-12-13", room_count: "2", ...over });

  it("reduces a flight segment to its typed values", () => {
    const parsed = parseServiceDetailForm(flight({ cabin_class_code: "economy", passenger_id: P }), NOW);
    expect(parsed).toEqual({
      ok: true,
      value: {
        bookingId: B,
        itemId: I,
        kind: "flight",
        since: null,
        values: {
          segment_number: 1,
          airline_code: "MS",
          flight_number: "777",
          origin_airport_code: "CAI",
          destination_airport_code: "JED",
          departs_at: "2026-12-20T08:00:00.000Z",
          arrives_at: null,
          ticketing_deadline_at: null,
          cabin_class_code: "economy",
          passenger_id: P,
          booking_reference: null,
          ticket_number: null,
        },
      },
    });
  });

  it("refuses a missing required value, a bad pattern, a bad number, an unknown kind and missing ids", () => {
    for (const over of <Record<string, string>[]>[
      { airline_code: "" },
      { airline_code: "M" },
      { flight_number: "77777" },
      { segment_number: "0" },
      { segment_number: "1.5" },
      { departs_at: "" },
      { ticket_number: "12345" },
      { kind: "cruise" },
      { itemId: "" },
      { bookingId: "nope" },
      { passenger_id: "nope" },
    ]) {
      expect(parseServiceDetailForm(flight(over), NOW), JSON.stringify(over)).toEqual({ ok: false });
    }
  });

  it("holds the table's order and differ rules", () => {
    expect(parseServiceDetailForm(flight({ destination_airport_code: "CAI" }), NOW)).toEqual({ ok: false });
    expect(parseServiceDetailForm(flight({ arrives_at: "2026-12-20T09:00" }), NOW)).toEqual({ ok: false });
    expect(parseServiceDetailForm(flight({ arrives_at: "2026-12-20T10:00" }), NOW).ok).toBe(true);
    expect(parseServiceDetailForm(hotel(), NOW).ok).toBe(true);
    expect(parseServiceDetailForm(hotel({ check_out_on: "2026-12-10" }), NOW)).toEqual({ ok: false });
    expect(parseServiceDetailForm(hotel({ check_out_on: "2026-12-09" }), NOW)).toEqual({ ok: false });
    expect(parseServiceDetailForm(hotel({ country_code: "eg" }), NOW)).toMatchObject({ ok: true, value: { values: { country_code: "EG" } } });
    expect(parseServiceDetailForm(hotel({ country_code: "EGY" }), NOW)).toEqual({ ok: false });
  });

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

  it("keeps a fresh replay mark", () => {
    expect(parseServiceDetailForm(hotel({ since: SINCE }), NOW)).toMatchObject({ ok: true, value: { since: SINCE } });
  });
});

describe("parseServiceDetailRemoval", () => {
  const B = "1b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  const I = "2b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  const D = "4b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
  it("names one detail of one item", () => {
    expect(parseServiceDetailRemoval(form({ bookingId: B, itemId: I, kind: "visa", detailId: D }))).toEqual({ ok: true, value: { bookingId: B, itemId: I, kind: "visa", detailId: D } });
    for (const over of <Record<string, string>[]>[{ detailId: "" }, { kind: "cruise" }, { itemId: "x" }]) {
      expect(parseServiceDetailRemoval(form({ bookingId: B, itemId: I, kind: "visa", detailId: D, ...over }))).toEqual({ ok: false });
    }
  });
});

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

  it.each([["", null], [" ", null], ["0", 0], ["12.5", 12.5], ["100", 100], ["100.00", 100]])("reads the lowest markup %j", (markup, value) =>
    expect(parseMinimumMarkup(form({ markup }))).toEqual({ ok: true, value }),
  );
  it.each(["-1", "100.01", "101", "1.234", "1e2", "NaN", "ten"])("refuses the lowest markup %j", (markup) => expect(parseMinimumMarkup(form({ markup }))).toEqual({ ok: false }));

  it.each([["", null], [" +20 (100) 765-4321 ", "+201007654321"], ["01007654321", "01007654321"]] as const)("reads the own phone %j", (ownPhone, value) =>
    expect(parseOwnPhone(form({ ownPhone }))).toEqual({ ok: true, value }),
  );
  it.each(["12345", "1234567890123456", "call me", "+", "20+1007654321"])("refuses the own phone %j", (ownPhone) => expect(parseOwnPhone(form({ ownPhone }))).toEqual({ ok: false }));

  const details = { companyName: " Nile Travel ", legalName: "", companyPhone: "+20 2 2555 0100", companyEmail: "office@nile.example" };
  it("reads the company's details, and refuses one without a name or with a phone or an email that is none", () => {
    expect(parseCompanyDetailsForm(form(details))).toEqual({ ok: true, value: { name: "Nile Travel", legalName: null, phone: "+20225550100", email: "office@nile.example" } });
    for (const [name, wrong] of [["companyName", " "], ["companyPhone", "12"], ["companyEmail", "office"]]) expect(parseCompanyDetailsForm(form({ ...details, [name]: wrong }))).toEqual({ ok: false });
  });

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

describe("parseTripPackageForm", () => {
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
