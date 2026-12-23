import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import type { Labels } from "@/components/crm/display";
import { byGroup, featureLabel, groupLabel, OTHER_GROUP, type FeatureGroup } from "./features";

const t = createTranslator({ locale: "en", messages: en }) as unknown as Labels;
const group = (code: string, name: string | null = null): FeatureGroup => ({ code, name, sortOrder: 0, isBuiltIn: name === null });
const groups = [group("Finance"), group("custom_1", "Front desk"), group("CRM", "Clients")];

describe("groupLabel", () => {
  it("uses the company's name, then the translation, then the last group's", () => {
    expect(["CRM", "custom_1", "Finance", OTHER_GROUP, "gone"].map((code) => groupLabel(groups, t, code))).toEqual(["Clients", "Front desk", en.Modules.Finance, en.Admin.otherGroup, en.Admin.otherGroup]);
  });
});

describe("byGroup", () => {
  it("keeps the company's order, drops empty groups and puts unlisted rows last", () => {
    const rows = [{ group: "gone", key: "a" }, { group: "CRM", key: "b" }, { group: "Finance", key: "c" }, { group: "CRM", key: "d" }];
    expect(byGroup(rows, groups).map((g) => [g.code, g.rows.map((r) => r.key).join()])).toEqual([["Finance", "c"], ["CRM", "b,d"], [OTHER_GROUP, "a"]]);
  });
});

describe("featureLabel", () => {
  it("names a feature, and shows the key of one without a name", () => {
    expect(featureLabel(t, "CREATE_LEAD")).toBe(en.Permissions.CREATE_LEAD);
    expect(featureLabel(t, "NOT_NAMED")).toBe("NOT_NAMED");
  });
});
