import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import {
  currentConsents,
  dayStart,
  ilikeAny,
  isUuid,
  monthStart,
  pageNumber,
  pageRange,
  priorityFilter,
  searchTerm,
  statusView,
  taskGroup,
  taskView,
  zonedLocalToIso,
} from "./crm-params";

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

describe("monthStart", () => {
  const at = (iso: string, zone?: string) => monthStart(new Date(iso), zone).toISOString();
  it("starts the month at Cairo midnight, winter (UTC+2) and summer (UTC+3)", () => {
    expect(at("2026-11-30T12:00:00Z")).toBe("2026-10-31T22:00:00.000Z");
    expect(at("2026-07-15T09:00:00Z")).toBe("2026-06-30T21:00:00.000Z");
    expect(at("2026-05-20T09:00:00Z")).toBe("2026-04-30T21:00:00.000Z");
  });
  it("follows the Cairo calendar, not the UTC one, near midnight", () => {
    expect(at("2026-11-30T22:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-11-30T21:59:00Z")).toBe("2026-10-31T22:00:00.000Z");
  });
  it("takes another zone", () => {
    expect(at("2026-11-30T12:00:00Z", "UTC")).toBe("2026-11-01T00:00:00.000Z");
  });
});

describe("dayStart", () => {
  const at = (iso: string, add = 0) => dayStart(new Date(iso), add).toISOString();
  it("starts today, tomorrow and next week at Cairo midnight", () => {
    expect(at("2026-11-30T12:00:00Z")).toBe("2026-11-29T22:00:00.000Z");
    expect(at("2026-11-30T12:00:00Z", 1)).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-11-30T23:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-12-30T12:00:00Z", 7)).toBe("2027-01-05T22:00:00.000Z");
  });
});

describe("zonedLocalToIso", () => {
  it("reads a datetime-local value as Cairo wall-clock time, winter and summer", () => {
    expect(zonedLocalToIso("2026-12-01T09:30")).toBe("2026-12-01T07:30:00.000Z");
    expect(zonedLocalToIso("2026-07-01T09:30")).toBe("2026-07-01T06:30:00.000Z");
    expect(zonedLocalToIso("2026-12-01T09:30", "UTC")).toBe("2026-12-01T09:30:00.000Z");
  });
  it("refuses what is not a real date and time", () => {
    for (const bad of ["", "2026-02-30T09:00", "2026-13-01T09:00", "2026-12-01T24:00", "2026-12-01T09:60", "1999-12-01T09:00", "2026-12-01 09:00", "2026-12-01T09:00:00", "2026-12-01T09:00Z"]) {
      expect(zonedLocalToIso(bad), bad).toBeNull();
    }
  });
});

describe("tasks", () => {
  const now = new Date("2026-11-30T12:00:00Z"); // 14:00 in Cairo
  const group = (due: string | null, status = "open") => taskGroup(due, status, now);
  it("groups an open task by its Cairo due day", () => {
    expect(group("2026-11-29T21:59:00Z")).toBe("overdue");
    expect(group("2026-11-29T22:00:00Z")).toBe("today");
    expect(group("2026-11-30T21:59:00Z")).toBe("today");
    expect(group("2026-11-30T22:00:00Z")).toBe("tomorrow");
    expect(group("2026-12-01T22:00:00Z")).toBe("week");
    expect(group("2026-12-06T21:59:00Z")).toBe("week");
    expect(group("2026-12-06T22:00:00Z")).toBe("later");
    expect(group(null)).toBe("none");
    expect(group("not a date")).toBe("none");
  });
  it("puts a task the database marked overdue with the overdue ones", () => {
    expect(group("2026-12-20T10:00:00Z", "overdue")).toBe("overdue");
    expect(group(null, "overdue")).toBe("overdue");
  });
  it("reads only a known view", () => {
    expect(taskView("all")).toBe("all");
    expect(taskView(["done", "all"])).toBe("done");
    expect(taskView("everyone")).toBe("mine");
    expect(taskView(undefined)).toBe("mine");
  });
});
