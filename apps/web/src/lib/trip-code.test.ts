import { describe, expect, it } from "vitest";
import { isTripCode, tripAddress } from "@/lib/trip-code";

const CODE = "0123456789abcdef0123456789abcdef";

describe("a trip link's code", () => {
  it("is 32 lower-case hexadecimal characters", () => {
    expect(isTripCode(CODE)).toBe(true);
  });

  it.each(["", CODE.slice(1), `${CODE}0`, CODE.toUpperCase(), `${CODE.slice(1)}g`, `${CODE}\n`, ` ${CODE}`, "../../app/bookings"])(
    "refuses %j",
    (code) => {
      expect(isTripCode(code)).toBe(false);
    },
  );

  it("becomes an address in the customer's language", () => {
    expect(tripAddress("https://agency.test", "ar", CODE)).toBe(`https://agency.test/ar/trip/${CODE}`);
  });
});
