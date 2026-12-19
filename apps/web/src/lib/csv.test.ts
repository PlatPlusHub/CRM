import { describe, expect, it } from "vitest";
import { CSV_MAX_BYTES, CSV_MAX_ROWS, IMPORT_COLUMNS, csvFile, csvFlag, csvTemplate, decodeCsv, importEntity, importKey, parseCsv, readCsv } from "./csv";
import { isUuid } from "./crm-params";

const cells = (text: string) => parseCsv(text)?.map((r) => r.cells);

describe("parseCsv", () => {
  it("reads plain, quoted and escaped fields", () => {
    expect(cells('a,b,c\r\n1,"x, y","say ""hi"""\n')).toEqual([
      ["a", "b", "c"],
      ["1", "x, y", 'say "hi"'],
    ]);
  });

  it("keeps a line break inside quotes and numbers each record by the line it starts on", () => {
    const records = parseCsv('a,b\n"one\r\ntwo",2\n\n3,4');
    expect(records).toEqual([
      { line: 1, cells: ["a", "b"] },
      { line: 2, cells: ["one\r\ntwo", "2"] },
      { line: 5, cells: ["3", "4"] },
    ]);
  });

  it("takes a semicolon separator only when the first line has no comma", () => {
    expect(cells("a;b\n1;2,5")).toEqual([
      ["a", "b"],
      ["1", "2,5"],
    ]);
    expect(cells("a,b\n1;2,3")).toEqual([
      ["a", "b"],
      ["1;2", "3"],
    ]);
  });

  it("keeps empty fields and a quoted empty record, skips blank lines", () => {
    expect(cells(',\n\n""\n')).toEqual([["", ""], [""]]);
  });

  it("refuses an unterminated quote and text after a closing quote", () => {
    expect(parseCsv('a\n"open')).toBeNull();
    expect(parseCsv('a\n"x"y')).toBeNull();
  });

  it("reads a quote inside an unquoted field as itself", () => {
    expect(cells('a\n5"')).toEqual([["a"], ['5"']]);
  });
});

describe("decodeCsv", () => {
  it("strips the byte-order mark and refuses bytes that are not UTF-8", () => {
    expect(decodeCsv(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe("a");
    expect(decodeCsv(new TextEncoder().encode("اسم"))).toBe("اسم");
    expect(decodeCsv(new Uint8Array([0x61, 0xe9, 0x62]))).toBeNull();
  });
});

describe("readCsv", () => {
  const spec = IMPORT_COLUMNS.customers;

  it("maps the header by name, case and spaces ignored, and lower-cases code columns", () => {
    const read = readCsv(" FullName ,customertype,primaryPhone\nSara , Person ,\n", spec);
    expect(read).toEqual({ ok: true, rows: [{ line: 2, values: { fullName: "Sara", customerType: "person", primaryPhone: "" } }] });
  });

  it("refuses unknown, repeated and missing columns by name", () => {
    expect(readCsv("fullName,fullname,colour\nx,y,z", spec)).toEqual({ ok: false, error: "columns", unknown: ["colour"], missing: ["customerType"], repeated: ["fullName"] });
  });

  it("marks a row with more fields than the header and reads missing trailing fields as empty", () => {
    const read = readCsv("fullName,customerType,whatsapp\na,person,1,extra\nb,company", spec);
    expect(read).toEqual({
      ok: true,
      rows: [
        { line: 2, values: null },
        { line: 3, values: { fullName: "b", customerType: "company", whatsapp: "" } },
      ],
    });
  });

  it("refuses a file that is not UTF-8, malformed, header only or over the row limit", () => {
    expect(readCsv(null, spec)).toEqual({ ok: false, error: "encoding" });
    expect(readCsv('fullName\n"x', spec)).toEqual({ ok: false, error: "shape" });
    expect(readCsv("fullName,customerType\n", spec)).toEqual({ ok: false, error: "empty" });
    expect(readCsv("", spec)).toEqual({ ok: false, error: "empty" });
    const rows = Array.from({ length: CSV_MAX_ROWS + 1 }, (_, i) => `n${i},person`).join("\n");
    expect(readCsv(`fullName,customerType\n${rows}`, spec)).toEqual({ ok: false, error: "tooMany" });
    expect(readCsv(`fullName,customerType\n${rows.split("\n").slice(1).join("\n")}`, spec).ok).toBe(true);
  });
});

describe("csvFile", () => {
  it("takes a non-empty .csv within the size limit", () => {
    expect(csvFile(new File(["a"], "list.CSV"))).not.toBeNull();
    expect(csvFile(new File(["a"], "list.txt"))).toBeNull();
    expect(csvFile(new File([], "list.csv"))).toBeNull();
    expect(csvFile(new File([new Uint8Array(CSV_MAX_BYTES + 1)], "list.csv"))).toBeNull();
    expect(csvFile("list.csv")).toBeNull();
    expect(csvFile(null)).toBeNull();
  });
});

describe("the small helpers", () => {
  it("reads yes/no cells and refuses anything else", () => {
    expect(["Yes", "TRUE", "1", "on", "y"].map(csvFlag)).toEqual(["on", "on", "on", "on", "on"]);
    expect(["", "no", "False", "0", "off", undefined].map(csvFlag)).toEqual(["", "", "", "", "", ""]);
    expect(csvFlag("maybe")).toBeNull();
  });

  it("names only the three entities and writes each template's header", () => {
    expect(["customers", "leads", "suppliers", "bookings", null].map(importEntity)).toEqual(["customers", "leads", "suppliers", null, null]);
    expect(csvTemplate(IMPORT_COLUMNS.suppliers.columns)).toBe("supplierName,supplierType,phone,email,paymentTerm,creditLimit\r\n");
  });
});

describe("importKey", () => {
  it("gives the same row the same key, ignores empty values and order, and tells entities and values apart", async () => {
    const one = await importKey("leads", { title: "Umrah", priority: "", placement: "a|b" });
    expect(isUuid(one)).toBe(true);
    expect(one[14]).toBe("8");
    expect(await importKey("leads", { placement: "a|b", title: "Umrah" })).toBe(one);
    expect(await importKey("customers", { placement: "a|b", title: "Umrah" })).not.toBe(one);
    expect(await importKey("leads", { placement: "a|c", title: "Umrah" })).not.toBe(one);
  });
});
