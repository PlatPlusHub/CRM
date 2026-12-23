import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { COMPANY_LISTS, companyNamesOf, type ListRow, orderedCodes, withCompanyNames } from "./labels";

const row = (code: string, label: string, tenant_id: string | null = null, catalog_type_code = "service_type"): ListRow => ({ catalog_type_code, code, label, tenant_id });

describe("companyNamesOf", () => {
  it("keeps a name only where the company gave one", () => {
    const names = companyNamesOf([
      row("hotel", "Hotel"),
      row("hotel", "Stays", "t1"),
      row("cruise", "Cruise"),
      row("cruise", "Cruise", "t1"), // reordered or switched off, never renamed
      row("custom_1", "Desert camp", "t1"),
    ]);
    expect(names).toEqual({ "serviceType.hotel": "Stays", "serviceType.custom_1": "Desert camp" });
  });

  it("answers the same whichever row comes first, and leaves the lists a company cannot change", () => {
    expect(companyNamesOf([row("hotel", "Stays", "t1"), row("hotel", "Hotel")])).toEqual({ "serviceType.hotel": "Stays" });
    expect(companyNamesOf([row("pending", "Waiting", "t1", "approval_status_code")])).toEqual({});
  });
});

describe("COMPANY_LISTS", () => {
  it.each(Object.values(COMPANY_LISTS))("has a %s message group in both languages", (group) => {
    expect(Object.keys(en.Crm[group]).length).toBeGreaterThan(0);
    expect(Object.keys(ar.Crm[group]).sort()).toEqual(Object.keys(en.Crm[group]).sort());
  });
});

describe("withCompanyNames", () => {
  const messages: Record<string, string> = { "serviceType.hotel": "Hotel", "serviceType.cruise": "Cruise" };
  const t = Object.assign((key: string, values?: { n: number }) => (messages[key] ?? key) + (values ? values.n : ""), { has: (key: string) => Object.hasOwn(messages, key) });
  const named = withCompanyNames(t, { "serviceType.hotel": "Stays", "serviceType.custom_1": "Desert camp" });

  it("answers with the company's name first, then the translation", () => {
    expect(named("serviceType.hotel")).toBe("Stays");
    expect(named("serviceType.custom_1")).toBe("Desert camp");
    expect(named("serviceType.cruise", { n: 2 })).toBe("Cruise2");
  });

  it("knows a code the messages do not", () => {
    expect(named.has("serviceType.custom_1")).toBe(true);
    expect(named.has("serviceType.cruise")).toBe(true);
    expect(named.has("serviceType.unknown")).toBe(false);
    expect(named.has("toString")).toBe(false);
  });
});

describe("orderedCodes", () => {
  const entry = (code: string, sort_order: number | null, tenant_id: string | null = null, is_active = true, catalog_type_code = "visa_type") => ({ catalog_type_code, code, tenant_id, sort_order, is_active });

  it("lets the company's row speak for a code, whichever comes first", () => {
    const rows = [entry("work", 1), entry("tourist", 2), entry("tourist", 0, "t1"), entry("hajj", 9, "t1"), entry("hajj", 0)];
    expect(orderedCodes(rows, ["visa_type"]).get("visa_type")).toEqual(["tourist", "work", "hajj"]);
  });

  it("drops what the company switched off, and orders equal places by code", () => {
    const rows = [entry("work", 1), entry("work", 1, "t1", false), entry("umrah", 1), entry("study", 1), entry("business", null)];
    expect(orderedCodes(rows, ["visa_type"]).get("visa_type")).toEqual(["business", "study", "umrah"]);
  });

  it("answers for every list asked about and no other", () => {
    const codes = orderedCodes([entry("work", 1), entry("vip", 1, null, true, "record_tag")], ["visa_type", "service_type"]);
    expect([...codes]).toEqual([["visa_type", ["work"]], ["service_type", []]]);
  });
});
