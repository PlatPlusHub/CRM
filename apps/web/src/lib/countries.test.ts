import { describe, expect, it } from "vitest";
import { countryList, countryName } from "./countries";

describe("countries", () => {
  it("names a country the way its people read it, in both languages", () => {
    expect(countryName("en", "EG")).toBe("Egypt");
    expect(countryName("ar", "PS")).toBe("فلسطين");
    expect(countryName("en", "HK")).toBe("Hong Kong");
    expect(countryName("en", "GB")).toBe("United Kingdom");
  });

  it("sorts by the name, not the code, and keeps an inactive country marked", () => {
    const list = countryList("en", [
      { code: "DE", is_active: true },
      { code: "AT", is_active: false },
      { code: "CH", is_active: true },
    ]);
    expect(list.map((c) => c.name)).toEqual(["Austria", "Germany", "Switzerland"]);
    expect(list[0].active).toBe(false);
  });
});
