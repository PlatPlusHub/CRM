import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { currentConsents, ilikeAny, isUuid, pageNumber, pageRange, priorityFilter, searchTerm, statusView } from "./crm-params";

describe("searchTerm", () => {
  it("keeps names, Arabic, phones and emails", () => {
    expect(searchTerm("  Mona   El-Sayed ")).toBe("Mona El-Sayed");
    expect(searchTerm("هالة")).toBe("هالة");
    expect(searchTerm("+20100")).toBe("+20100");
    expect(searchTerm("mona.elsayed@example.com")).toBe("mona.elsayed@example.com");
  });

  it("removes every character that could leave the quoted ilike operand", () => {
    const hostile = 'x",id.eq.1),or(full_name.ilike.*\\%:';
    const term = searchTerm(hostile);
    expect(term).not.toMatch(/[,()*%\\:"]/);
    expect(term).toBe("x id.eq.1 or full_name.ilike.");
    expect(ilikeAny(["full_name"], term)).toBe('full_name.ilike."*x id.eq.1 or full\\\\_name.ilike.*"');
  });

  it("sends an underscore as a literal, not ILIKE's one-character wildcard", () => {
    expect(ilikeAny(["full_name"], searchTerm("a_b"))).toBe('full_name.ilike."*a\\\\_b*"');
  });

  it("takes the first value, bounds the length and treats a missing value as empty", () => {
    expect(searchTerm(["a", "b"])).toBe("a");
    expect(searchTerm("x".repeat(200))).toHaveLength(80);
    expect(searchTerm(undefined)).toBe("");
  });
});

describe("filters", () => {
  it("accepts only known lead views and priorities", () => {
    expect(statusView(undefined)).toBe("open");
    expect(statusView("closed")).toBe("closed");
    expect(statusView("qualified")).toBe("qualified");
    expect(statusView("drop table")).toBe("open");
    expect(priorityFilter("urgent")).toBe("urgent");
    expect(priorityFilter("x")).toBeNull();
  });

  it("bounds the page number", () => {
    expect(pageNumber("3")).toBe(3);
    for (const bad of ["0", "-1", "1.5", "abc", "1001", undefined]) expect(pageNumber(bad)).toBe(1);
    expect(pageRange(2)).toEqual({ from: 20, to: 39 });
  });

  it("recognises only UUIDs as record ids", () => {
    expect(isUuid("fe1a0000-0000-0000-0000-0000000000d2")).toBe(true);
    expect(isUuid("1 or 1=1")).toBe(false);
    expect(isUuid("fe1a0000-0000-0000-0000-0000000000d2,or(id.neq.0)")).toBe(false);
    expect(isUuid("x fe1a0000-0000-0000-0000-0000000000d2")).toBe(false);
  });
});

describe("currentConsents", () => {
  it("keeps the latest row per purpose and channel", () => {
    const rows = [
      { purpose_code: "ad_user_data", channel_code: "whatsapp", consent_status_code: "denied", seq: 1 },
      { purpose_code: "ad_user_data", channel_code: "whatsapp", consent_status_code: "granted", seq: 3 },
      { purpose_code: "ad_user_data", channel_code: "email", consent_status_code: "denied", seq: 2 },
    ];
    expect(currentConsents(rows).map((r) => `${r.channel_code}:${r.consent_status_code}`)).toEqual(["email:denied", "whatsapp:granted"]);
  });
});

describe("messages", () => {
  const keys = (value: unknown, prefix = ""): string[] =>
    typeof value === "object" && value
      ? Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      : [prefix];

  it("Arabic and English carry the same keys", () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});
