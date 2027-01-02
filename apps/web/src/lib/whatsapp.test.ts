import { describe, expect, it } from "vitest";
import { customerPhones, whatsappLink, whatsappNumber } from "./whatsapp";

describe("whatsappNumber", () => {
  it.each([
    ["+20 100 123 4567", "201001234567"],
    ["00201001234567", "201001234567"],
    ["01001234567", "201001234567"],
    ["010-0123-4567", "201001234567"],
    ["966501234567", "966501234567"],
    ["+44 7700 900123", "447700900123"],
    ["(+20) 100 123 4567", "201001234567"],
  ])("reads %s", (typed, digits) => expect(whatsappNumber(typed)).toBe(digits));

  it.each([[null], [undefined], [""], ["call the office"], ["0225551234"], ["12345"], ["+0100123456"], ["\uFEFF+01001234567"], ["1234567890123456"]])("refuses %s", (typed) =>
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

describe("customerPhones", () => {
  const listed = (contact_method_type_code: string, value: string, is_primary = false) => ({ contact_method_type_code, value, is_primary });
  it.each([
    ["the customer's own phone", "+201", [], "+201", "+201"],
    ["a number saved as WhatsApp for the chat only", "+201", [listed("whatsapp", "+202")], "+201", "+202"],
    ["the listed phone when the own field is empty", null, [listed("email", "a@b.c"), listed("primary_phone", "+203")], "+203", "+203"],
    ["a listed WhatsApp number beside a listed phone", null, [listed("primary_phone", "+203"), listed("whatsapp", "+202")], "+203", "+202"],
    ["the listed phone marked primary", null, [listed("primary_phone", "+203"), listed("primary_phone", "+204", true)], "+204", "+204"],
    ["nothing when there is none", null, [listed("email", "a@b.c")], null, null],
  ])("answers %s", (_, primary_phone, contacts, phone, chat) => {
    expect(customerPhones({ primary_phone, contacts })).toEqual({ phone, chat });
  });
});
