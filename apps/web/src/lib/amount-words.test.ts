import { describe, expect, it } from "vitest";
import { amountInWords } from "./amount-words";

describe("amountInWords", () => {
  it.each([
    [0, "EGP", "Zero Egyptian pounds only", "فقط صفر جنيه مصري لا غير"],
    [1, "EGP", "One Egyptian pound only", "فقط جنيه مصري واحد لا غير"],
    [2, "EGP", "Two Egyptian pounds only", "فقط جنيهان مصريان لا غير"],
    [3, "EGP", "Three Egyptian pounds only", "فقط ثلاثة جنيهات مصرية لا غير"],
    [11, "EGP", "Eleven Egyptian pounds only", "فقط أحد عشر جنيهًا مصريًا لا غير"],
    [25, "EGP", "Twenty-five Egyptian pounds only", "فقط خمسة وعشرون جنيهًا مصريًا لا غير"],
    [100, "EGP", "One hundred Egyptian pounds only", "فقط مائة جنيه مصري لا غير"],
    [200, "EGP", "Two hundred Egyptian pounds only", "فقط مائتا جنيه مصري لا غير"],
    [2000, "EGP", "Two thousand Egyptian pounds only", "فقط ألفا جنيه مصري لا غير"],
    [2200, "EGP", "Two thousand two hundred Egyptian pounds only", "فقط ألفان ومائتا جنيه مصري لا غير"],
    [12500.5, "EGP", "Twelve thousand five hundred Egyptian pounds and fifty piastres only", "فقط اثنا عشر ألفًا وخمسمائة جنيه مصري وخمسون قرشًا لا غير"],
    [200000, "EGP", "Two hundred thousand Egyptian pounds only", "فقط مائتا ألف جنيه مصري لا غير"],
    [3000115, "EGP", "Three million one hundred and fifteen Egyptian pounds only", "فقط ثلاثة ملايين ومائة وخمسة عشر جنيهًا مصريًا لا غير"],
    [13, "TRY", "Thirteen Turkish liras only", "فقط ثلاث عشرة ليرة تركية لا غير"],
    [21, "INR", "Twenty-one Indian rupees only", "فقط إحدى وعشرون روبية هندية لا غير"],
    [5.125, "KWD", "Five Kuwaiti dinars and one hundred and twenty-five fils only", "فقط خمسة دنانير كويتية ومائة وخمسة وعشرون فلسًا لا غير"],
    [0.05, "SAR", "Five halalas only", "فقط خمس هللات لا غير"],
    [1500, "JPY", "One thousand five hundred Japanese yen only", "فقط ألف وخمسمائة ين ياباني لا غير"],
  ])("writes %s %s", (amount, code, en, ar) => expect(amountInWords(amount, code)).toEqual({ en, ar }));

  it("rounds to the currency's own smallest unit", () => {
    expect(amountInWords(1.999, "USD")?.en).toBe("Two US dollars only");
    expect(amountInWords(0.1 + 0.2, "USD")?.en).toBe("Thirty cents only");
  });

  it.each([
    [10, "XYZ"],
    [10, null],
    [-1, "EGP"],
    [1e12, "EGP"],
    [Number.NaN, "EGP"],
  ])("writes nothing for %s %s", (amount, code) => expect(amountInWords(amount, code)).toBeNull());
});
