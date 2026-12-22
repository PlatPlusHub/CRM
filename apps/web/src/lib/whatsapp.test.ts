import { describe, expect, it } from "vitest";
import { whatsappLink, whatsappNumber } from "./whatsapp";

describe("whatsappNumber", () => {
  it.each([
    ["+20 100 123 4567", "201001234567"],
    ["00201001234567", "201001234567"],
    ["01001234567", "201001234567"],
    ["010-0123-4567", "201001234567"],
    ["966501234567", "966501234567"],
    ["+44 7700 900123", "447700900123"],
  ])("reads %s", (typed, digits) => expect(whatsappNumber(typed)).toBe(digits));

  it.each([[null], [undefined], [""], ["call the office"], ["0225551234"], ["12345"], ["+0100123456"], ["1234567890123456"]])("refuses %s", (typed) =>
    expect(whatsappNumber(typed)).toBeNull(),
  );
});

describe("whatsappLink", () => {
  it("writes the text into the link and keeps it one value", () => {
    const link = whatsappLink("01001234567", "أهلا & welcome?\n#1");
    expect(link).toBe(`https://wa.me/201001234567?text=${encodeURIComponent("أهلا & welcome?\n#1")}`);
    expect(new URL(link ?? "").searchParams.get("text")).toBe("أهلا & welcome?\n#1");
  });
  it("is null without a number", () => expect(whatsappLink("n/a", "hello")).toBeNull());
});
