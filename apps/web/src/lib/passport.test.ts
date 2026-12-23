import { describe, expect, it } from "vitest";
import { checkDigit, readPassport } from "./passport";

const TODAY = "2020-12-22";
const pad = (text: string, length: number) => text.padEnd(length, "<");
const checked = (text: string) => text + checkDigit(text);

/** The two lines of a made-up passport. */
function lines({
  issuer = "EGY",
  nationality = "EGY",
  names = "HASSAN<<LAILA<NOUR",
  number = "A12345678",
  birth = "900214",
  expiry = "250630",
} = {}) {
  const second = [checked(pad(number, 9)), checked(birth), checked(expiry + pad("", 14))];
  const parts = `${second[0]}${pad(nationality, 3)}${second[1]}F${checked(expiry)}${pad("", 14)}0`;
  return [pad(`P<${pad(issuer, 3)}${names}`, 44), parts + checkDigit(second.join(""))];
}
const read = (from?: Parameters<typeof lines>[0]) => readPassport(lines(from).join("\n"), "", TODAY);

const LAILA = {
  firstName: "LAILA NOUR",
  familyName: "HASSAN",
  birthDate: "1990-02-14",
  nationality: "EG",
  passportNumber: "A12345678",
  passportExpiry: "2025-06-30",
};

describe("readPassport", () => {
  it("reads ICAO's own specimen", () => {
    const specimen = [
      "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<",
      "L898902C36UTO7408122F1204159ZE184226B<<<<<10",
    ];
    expect(checkDigit("L898902C3")).toBe("6");
    // Utopia is no country, so its passport is no passport.
    expect(readPassport(specimen.join("\n"), "", TODAY)).toBeNull();
    const german = specimen.map((line) => line.replace("UTO", "D<<")).join("\n");
    expect(readPassport(german, "", TODAY)).toEqual({
      firstName: "ANNA MARIA",
      familyName: "ERIKSSON",
      birthDate: "1974-08-12",
      nationality: "DE",
      passportNumber: "L898902C3",
      passportExpiry: "2012-04-15",
    });
  });

  it("reads the lines however they arrive", () => {
    const [first, second] = lines();
    expect(first).toHaveLength(44);
    expect(second).toHaveLength(44);
    expect(read()).toEqual(LAILA);
    for (const text of [
      `  ${first}\r\n${second}  \r\n`,
      first + second,
      `${first}\n${second}`.toLowerCase(),
      `PASSPORT\nHassan\n${first}\n${second}\n`,
      `${first.replaceAll("<<", "«")}\n${second.replaceAll("<", "‹ ")}`,
    ])
      expect(readPassport(text, "", TODAY), text).toEqual(LAILA);
  });

  it("refuses a number, a birth date or an expiry date whose check digit disagrees", () => {
    const [first, second] = lines();
    for (const at of [3, 9, 15, 19, 23, 27]) {
      const wrong = second.slice(0, at) + ((Number(second[at]) + 1) % 10) + second.slice(at + 1);
      expect(readPassport(`${first}\n${wrong}`, "", TODAY), wrong).toBeNull();
    }
    expect(readPassport(first, "", TODAY)).toBeNull();
    expect(readPassport("", "", TODAY)).toBeNull();
    expect(readPassport("a customer's note", "", TODAY)).toBeNull();
  });

  it("refuses a date that does not exist and a country that is not one", () => {
    expect(read({ birth: "900230" })).toBeNull();
    expect(read({ expiry: "311301" })).toBeNull();
    expect(read({ nationality: "QQQ", issuer: "QQQ" })).toBeNull();
  });

  it("puts a birth in the past and an expiry in this century", () => {
    expect(read({ birth: "201222" })?.birthDate).toBe("2020-12-22");
    expect(read({ birth: "201223" })?.birthDate).toBe("1920-12-23");
    expect(read({ birth: "000101" })?.birthDate).toBe("2000-01-01");
    expect(read({ expiry: "251231" })?.passportExpiry).toBe("2025-12-31");
  });

  it("settles O and 0 by the check digit, and leaves the number out when both readings agree", () => {
    const [first, second] = lines({ number: "L01234567" });
    expect(second.startsWith("L0")).toBe(true);
    for (const wrong of [second.replace("L0", "LO"), second.replace("L0", "LO0")])
      expect(readPassport(`${first}\n${wrong}`, "", TODAY)?.passportNumber).toBe("L01234567");
    // At weights 7 and 3 the two letters add 8 and 2: the check digit cannot tell 00 from OO.
    const twice = lines({ number: "00A234567" });
    const doubled = twice[1].replace("00A", "00OA");
    expect(readPassport(`${twice[0]}\n${doubled}`, "", TODAY)).toMatchObject({
      passportNumber: "",
      birthDate: "1990-02-14",
    });
  });

  it("leaves out a number that keeps a letter O, whose check digit proves too little", () => {
    // Measured on a poor picture: C read as 4 and 00 as OO, and every check digit still agrees.
    const [first, second] = lines({ number: "C59700689" });
    const misread = second.replace("C59700689", "4597OO689");
    expect(checkDigit("4597OO689")).toBe(checkDigit("C59700689"));
    for (const text of [misread, lines({ number: "AO1234567" })[1]])
      expect(readPassport(`${first}\n${text}`, "", TODAY), text).toEqual({ ...LAILA, passportNumber: "" });
  });

  it("takes names and nationality only when both lines name the same country", () => {
    const { firstName, familyName, nationality, ...rest } = LAILA;
    expect([firstName, familyName, nationality].every(Boolean)).toBe(true);
    const none = { ...rest, firstName: "", familyName: "", nationality: "" };
    expect(read({ issuer: "SAU" })).toEqual(none);
    expect(readPassport(lines()[1], "", TODAY)).toEqual(none);
  });

  it("takes a number only when the line's last check digit agrees too", () => {
    const [first, second] = lines();
    expect(readPassport(`${first}\n${second}`, "", TODAY)).toEqual(LAILA);
    const last = (Number(second[43]) + 1) % 10;
    for (const doubtful of [second.slice(0, 43) + last, second.slice(0, 40)])
      expect(readPassport(`${first}\n${doubtful}`, "", TODAY), doubtful).toEqual({
        ...LAILA,
        passportNumber: "",
      });
    // Seen in a poor picture: the first sign lost and the rest moved along, its own check digit agreeing.
    const moved = checked("194638683") + lines({ number: "A19463868" })[1].slice(10);
    expect(readPassport(`${first}\n${moved}`, "", TODAY)?.passportNumber).toBe("");
  });

  it("takes the last check digit from either reading, or a number both readings give", () => {
    const [first, second] = lines();
    const text = `${first}\n${second.slice(0, 28)}<<<K<LKLLK<<K0`;
    const number = (placed: string) => readPassport(text, `${first}\n${placed}`, TODAY)?.passportNumber;
    // The empty places were garbled as text and are clear on the line's pitch.
    expect(number(second)).toBe(LAILA.passportNumber);
    // The last sign is not read anywhere, and both readings still give one number.
    expect(number(second.slice(0, 43) + "?")).toBe(LAILA.passportNumber);
    // Two numbers, and only one of them agrees with the last check digit.
    const other = checked("A12345679") + second.slice(10);
    expect(readPassport(`${first}\n${other}`, `${first}\n${second}`, TODAY)?.passportNumber).toBe(
      LAILA.passportNumber,
    );
    // Two numbers that both agree with it, as an A and a K, or a 1 and an L, count the same: a person settles that.
    for (const lookalike of ["K12345678", "AL2345678"])
      expect(number(checked(lookalike) + second.slice(10)), lookalike).toBe("");
  });

  it("finds the second line behind a few signs read from the picture's edge", () => {
    const [first, second] = lines();
    for (const edge of ["1", "1 ", "4???"])
      expect(readPassport(`${first}\n${edge}${second}`, "", TODAY), edge).toEqual(LAILA);
  });

  it("leaves out a name with an unread sign, and both names when the filler was misread", () => {
    const [first, second] = lines();
    const names = (line: string) => {
      const found = readPassport(`${first}\n${second}`, line, TODAY);
      return [found?.familyName, found?.firstName, found?.nationality];
    };
    expect(names(first)).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
    // The text above reads every name, and still a doubt on the line's pitch wins.
    expect(names(first.replace("LAILA", "LA?LA"))).toEqual(["HASSAN", "", "EG"]);
    expect(names(first.replace("HASSAN", "HAS?AN"))).toEqual(["", "LAILA NOUR", "EG"]);
    expect(names(first.replace("HASSAN<<", "HASSAN<?"))).toEqual(["", "", "EG"]);
    expect(names(first.replace("NOUR<<<<<", "NOUR<<<<C"))).toEqual(["", "", "EG"]);
    // An unread country, or no line on the pitch at all: the text's names are not taken instead.
    for (const line of [first.replace("EGY", "?GY"), second])
      expect(names(line)).toEqual(["", "", ""]);
    // Stray marks before the line, an unread first sign or kind of document: no doubt about names.
    expect(names(`1???${first}`)).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
    expect(names(first.replace("P<", "P??<"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
    expect(names(first.replace("P<", "?<"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
    expect(names(first.replace("P<", "P?"))).toEqual(["HASSAN", "LAILA NOUR", "EG"]);
  });

  it("reads one name, short names and names that fill the line", () => {
    expect(read({ names: "SUKARNO" })).toMatchObject({ familyName: "SUKARNO", firstName: "" });
    expect(read({ names: "LEE<<LEE" })).toMatchObject({ familyName: "LEE", firstName: "LEE" });
    expect(read({ names: "HASSANKLAILA".padEnd(39, "K") })).toMatchObject({
      familyName: "",
      firstName: "",
    });
    expect(read({ names: "EL<SAYED<<ALI" })).toMatchObject({
      familyName: "EL SAYED",
      firstName: "ALI",
    });
    expect(read({ names: "ABDELRAHMAN<<MOHAMED<ABDELMONEIM<ELSAY" })).toMatchObject({
      familyName: "ABDELRAHMAN",
      firstName: "MOHAMED ABDELMONEIM ELSAY",
    });
  });

  it("takes the names read on the line's pitch and the number from the reading that has it", () => {
    const [first, second] = lines();
    const misread = `${first.replace("LAILA<NOUR<<<<", "LAILAKNOURKLKL")}\n${second}`;
    const placed = `${first}\n${second.replace("A1", "A?")}`;
    expect(readPassport(misread, placed, TODAY)).toEqual(LAILA);
    expect(readPassport("nothing here", `${first}\n${second}`, TODAY)).toEqual(LAILA);
  });

  it("knows the codes that are not countries of their own", () => {
    expect(read({ issuer: "GBD", nationality: "GBD" })?.nationality).toBe("GB");
    expect(read({ issuer: "RKS", nationality: "RKS" })?.nationality).toBe("XK");
    expect(read({ issuer: "XXA", nationality: "XXA" })).toMatchObject({
      familyName: "HASSAN",
      nationality: "",
    });
  });
});
