import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { changeOf, type Entry, logFilter, RECORD_KINDS, reasonOf, stateGroup } from "./activity";

const PERSON = "3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b";

/** Looks a dotted key up in one namespace of a message file, as a translator does. */
function words(namespace: object) {
  const find = (key: string) => key.split(".").reduce<unknown>((at, part) => (at && typeof at === "object" && Object.hasOwn(at, part) ? (at as Record<string, unknown>)[part] : undefined), namespace);
  return Object.assign((key: string) => String(find(key)), { has: (key: string) => typeof find(key) === "string" });
}
const EN = { crm: words(en.Crm), log: words(en.Activity), settings: words(en.Settings) };
const entry = (e: Partial<Entry>): Entry => ({ event_type_code: "customer_updated", entity_type: "customer", previous_state: null, new_state: null, reason: null, ...e });

describe("logFilter", () => {
  it("reads every part of the address", () => {
    expect(logFilter({ person: PERSON, event: "lead_created", kind: "lead", from: "2026-12-01", to: "2026-12-22", before: "4512" })).toEqual({
      person: PERSON,
      event: "lead_created",
      kind: "lead",
      from: "2026-12-01",
      to: "2026-12-22",
      before: 4512,
    });
  });

  it("leaves out what cannot be one", () => {
    const nothing = { person: undefined, event: undefined, kind: undefined, from: undefined, to: undefined, before: undefined };
    expect(logFilter({})).toEqual(nothing);
    expect(logFilter({ person: "me", event: "Lead created", kind: "toString", from: "2026-02-30", to: "yesterday", before: "-1" })).toEqual(nothing);
    expect(logFilter({ person: [PERSON, PERSON], event: ["a", "b"], kind: ["lead"], before: ["1"] })).toEqual(nothing);
    expect(logFilter({ before: "0" }).before).toBeUndefined();
    expect(logFilter({ before: "1e3" }).before).toBeUndefined();
    expect(logFilter({ before: "9999999999999999" }).before).toBeUndefined();
  });
});

describe("stateGroup", () => {
  it("knows an approval, then the record's own status, and nothing it was not told", () => {
    expect(stateGroup(entry({ event_type_code: "finance_approval_requested", entity_type: "booking_item" }))).toBe("approvalStatus");
    expect(stateGroup(entry({ entity_type: "task" }))).toBe("taskStatus");
    expect(stateGroup(entry({ entity_type: "constructor" }))).toBeNull();
  });
});

describe("changeOf", () => {
  it("words a change of status", () => {
    const change = changeOf(entry({ event_type_code: "booking_status_changed", entity_type: "booking", previous_state: "draft", new_state: "confirmed" }), EN);
    expect(change).toEqual({ from: en.Crm.bookingStatus.draft, to: en.Crm.bookingStatus.confirmed });
  });

  it("words a switch turned off", () => {
    expect(changeOf(entry({ event_type_code: "feature_switched", entity_type: "tenant_feature", previous_state: "on", new_state: "off" }), EN)).toEqual({
      from: en.Activity.state.on,
      to: en.Activity.state.off,
    });
  });

  it("never shows a raw code, an id, or one end alone", () => {
    const none = { from: null, to: null };
    expect(changeOf(entry({ previous_state: "zz_unknown", new_state: "zz_other" }), EN)).toEqual(none);
    expect(changeOf(entry({ previous_state: PERSON, new_state: PERSON }), EN)).toEqual(none);
    expect(changeOf(entry({ new_state: "active" }), EN)).toEqual(none);
    expect(changeOf(entry({ previous_state: "active", new_state: "active" }), EN)).toEqual(none);
  });

  it("names the role given or taken", () => {
    const role = { entity_type: "user", event_type_code: "role_assigned" };
    expect(changeOf(entry({ ...role, new_state: "ceo" }), EN)).toEqual({ from: null, to: en.Settings.role.ceo });
    expect(changeOf(entry({ ...role, event_type_code: "role_removed", previous_state: "ceo" }), EN)).toEqual({ from: en.Settings.role.ceo, to: null });
    expect(changeOf(entry({ ...role, new_state: "zz_role" }), EN)).toEqual({ from: null, to: null });
  });

  it("shows a list choice in the company's own words", () => {
    const list = { entity_type: "catalog_value", event_type_code: "list_value_changed" };
    expect(changeOf(entry({ ...list, previous_state: "Walk-in", new_state: "Visitor" }), EN)).toEqual({ from: "Walk-in", to: "Visitor" });
    expect(changeOf(entry({ ...list, new_state: "Visitor" }), EN)).toEqual({ from: null, to: "Visitor" });
    expect(changeOf(entry({ ...list, previous_state: "Visitor", new_state: "Visitor" }), EN)).toEqual({ from: null, to: "Visitor" });
    expect(changeOf(entry({ ...list, previous_state: "Visitor", new_state: "Visitor (retired)" }), EN)).toEqual({ from: "Visitor", to: "Visitor (no longer offered)" });
  });
});

describe("reasonOf", () => {
  it("leaves out what a trigger writes for itself", () => {
    for (const reason of ["INSERT", "UPDATE", "DELETE", null]) expect(reasonOf(entry({ reason }), EN.crm)).toBeNull();
  });

  it("words a listed reason, and keeps a person's own", () => {
    expect(reasonOf(entry({ event_type_code: "user_branch_transfer_started", entity_type: "user", reason: "temporary" }), EN.crm)).toBe(en.Crm.transferType.temporary);
    expect(reasonOf(entry({ reason: "Asked by phone" }), EN.crm)).toBe("Asked by phone");
  });
});

describe("the log's words", () => {
  it("name every kind of record in both languages", () => {
    for (const messages of [en, ar]) expect(Object.keys(messages.Activity.kind).sort()).toEqual(Object.keys(RECORD_KINDS).sort());
  });
});
