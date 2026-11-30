import { describe, expect, it } from "vitest";
import { echo, parseInteractionForm, parseLeadForm, writeError } from "./crm-forms";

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
    expect(writeError({ code: "08006", message: "connection failure" })).toBe("failed");
    expect(writeError(null)).toBe("failed");
  });
});
