import { describe, expect, it } from "vitest";
import {
  backPath,
  DISTRIBUTE_MAX,
  echo,
  normalizePhone,
  parseAssignForm,
  parseCampaignForm,
  parseCampaignMoveForm,
  parseConsentForm,
  parseContactForm,
  parseConversionForm,
  parseConvertForm,
  parseCustomerForm,
  parseDistributeForm,
  parseInteractionForm,
  parseLeadForm,
  parseMergeForm,
  parseMoveForm,
  parseNoteForm,
  parseTaskAssignForm,
  parseTaskForm,
  parseTaskMoveForm,
  replaySince,
  writeError,
} from "./crm-forms";

const KEY = "0b5c3a8e-2f4d-4a51-9c6e-7d8f9a0b1c2d";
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

describe("echo", () => {
  it("returns only the named fields, trimmed and bounded", () => {
    expect(echo(form({ title: " t ", idempotencyKey: KEY }), ["title", "missing"])).toEqual({ title: "t", missing: "" });
  });
});

describe("writeError", () => {
  it("sorts the database answers", () => {
    expect(writeError({ code: "22023", message: "idempotency key reused with a different request" })).toBe("conflict");
    expect(writeError({ code: "42501", message: "permission denied: CREATE_LEAD" })).toBe("denied");
    expect(writeError({ code: "42501", message: 'new row violates row-level security policy for table "leads"' })).toBe("denied");
    expect(writeError({ code: "P0001", message: "lead is not in your tenant" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "no active tenant for caller" })).toBe("denied");
    expect(writeError({ code: "P0001", message: "unknown lead_source_code: x" })).toBe("invalid");
    expect(writeError({ code: "P0001", message: "department does not belong to branch" })).toBe("invalid");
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
    const ids = Array.from({ length: DISTRIBUTE_MAX + 1 }, (_, i) => `fe3c0000-0000-0000-0000-${String(i).padStart(12, "0")}`);
    expect(parseDistributeForm(many(ids)).ok).toBe(false);
    expect(parseDistributeForm(many(ids.slice(0, DISTRIBUTE_MAX))).ok).toBe(true);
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

describe("normalizePhone", () => {
  it("strips what app.normalize_phone strips", () => {
    expect(normalizePhone("+20 (100) 555-01.01")).toBe("+201005550101");
    expect(normalizePhone(" - ")).toBeNull();
  });
});

describe("parseCustomerForm", () => {
  const customer = (over: Record<string, string> = {}) => form({ customerType: "person", fullName: " Hala Mahmoud ", since: SINCE, ...over });

  it("reads a minimal customer and every optional field", () => {
    expect(parseCustomerForm(customer(), NOW)).toEqual({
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
        since: SINCE,
      },
    });
    const full = parseCustomerForm(
      customer({ primaryPhone: "+20 100 555 0101", primaryEmail: "hala@example.test", whatsapp: "+201005550101", preferredContact: "whatsapp", marketingOptIn: "on", allowDuplicate: "on" }),
      NOW,
    );
    expect(full.ok && full.value).toMatchObject({ phone: "+20 100 555 0101", email: "hala@example.test", preferredContactCode: "whatsapp", marketingOptIn: true, allowDuplicate: true });
  });

  it("requires a type and a name and bounds every field", () => {
    expect(parseCustomerForm(customer({ customerType: "" }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ fullName: " " }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ fullName: "x".repeat(201) }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ primaryPhone: "1".repeat(41) }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ primaryEmail: "a\nb@x" }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ preferredContact: "E-mail" }), NOW).ok).toBe(false);
    expect(parseCustomerForm(customer({ since: "" }), NOW)).toMatchObject({ ok: true, value: { since: null } });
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
    expect(parseNoteForm(form({ customerId: LEAD, noteText: " Prefers sea view.\nVegetarian. ", isConfidential: "on", since: SINCE }), NOW)).toEqual({
      ok: true,
      value: { customerId: LEAD, text: "Prefers sea view.\nVegetarian.", isPinned: false, isConfidential: true, since: SINCE },
    });
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "" }), NOW).ok).toBe(false);
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "x".repeat(2001) }), NOW).ok).toBe(false);
    expect(parseNoteForm(form({ customerId: LEAD, noteText: "a\u0007" }), NOW).ok).toBe(false);
  });
});

describe("parseConsentForm", () => {
  const consent = (over: Record<string, string> = {}) =>
    form({ customerId: LEAD, purpose: "ad_user_data", consentStatus: "granted", consentChannel: "phone", since: SINCE, ...over });

  it("reads a consent and its optional evidence", () => {
    expect(parseConsentForm(consent({ evidence: " Said yes on the call " }), NOW)).toEqual({
      ok: true,
      value: { customerId: LEAD, purposeCode: "ad_user_data", statusCode: "granted", channelCode: "phone", evidence: "Said yes on the call", since: SINCE },
    });
    const bare = parseConsentForm(consent(), NOW);
    expect(bare.ok && bare.value.evidence).toBeNull();
  });

  it("refuses a missing code and an oversize evidence", () => {
    for (const missing of ["purpose", "consentStatus", "consentChannel"]) expect(parseConsentForm(consent({ [missing]: "" }), NOW).ok, missing).toBe(false);
    expect(parseConsentForm(consent({ evidence: "x".repeat(501) }), NOW).ok).toBe(false);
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
  const NOW = Date.parse("2026-11-30T10:00:00Z");
  const task = (over: Record<string, string> = {}) => form({ title: " Call back ", taskType: "call_customer", ...over });
  it("reads a minimal task", () => {
    expect(parseTaskForm(task(), NOW)).toEqual({
      ok: true,
      value: { title: "Call back", typeCode: "call_customer", priorityCode: null, description: null, dueAt: null, ownerId: null, relatedType: null, relatedId: null, since: null, back: "/app/tasks" },
    });
  });
  it("reads the due time as Cairo wall-clock time and keeps the record link", () => {
    const parsed = parseTaskForm(task({ dueAt: "2026-12-01T09:30", relatedType: "lead", relatedId: KEY, owner: BRANCH, back: `/app/leads/${KEY}` }), NOW);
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
    ]) {
      expect(parseTaskForm(task(over), NOW)).toEqual({ ok: false });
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
