/**
 * S7: the CSV file an import reads (RFC 4180). Pure: the action in app/actions/import.ts reads the file and writes each
 * row through the same write function and parser as its form, so the database still decides every key, code and
 * tenant; this module only bounds the file and turns it into named values.
 */

export const CSV_MAX_ROWS = 200;
export const CSV_MAX_BYTES = 1024 * 1024;

export type ImportEntity = "customers" | "leads" | "suppliers";

/** The columns each import takes, named as its form's fields; the first is the row's label in the results. */
export const IMPORT_COLUMNS: Record<ImportEntity, { columns: readonly string[]; required: readonly string[] }> = {
  customers: { columns: ["fullName", "customerType", "primaryPhone", "primaryEmail", "whatsapp", "preferredContact", "marketingOptIn"], required: ["fullName", "customerType"] },
  leads: { columns: ["title", "serviceType", "priority", "customerName", "customerPhone", "expectedValue"], required: ["title"] },
  suppliers: { columns: ["supplierName", "supplierType", "phone", "email", "paymentTerm", "creditLimit"], required: ["supplierName", "supplierType"] },
};

/** The columns that hold a catalog code; a code is matched in lower case, as the catalog keeps it. */
const CODE_COLUMNS: ReadonlySet<string> = new Set(["customerType", "preferredContact", "serviceType", "priority", "supplierType", "paymentTerm"]);

export function importEntity(value: FormDataEntryValue | string | null | undefined): ImportEntity | null {
  return value === "customers" || value === "leads" || value === "suppliers" ? value : null;
}

/** The uploaded file: a non-empty .csv of at most CSV_MAX_BYTES. Its content is checked by decodeCsv and readCsv. */
export function csvFile(value: FormDataEntryValue | null): File | null {
  if (!value || typeof value === "string") return null;
  return value.name.toLowerCase().endsWith(".csv") && value.size > 0 && value.size <= CSV_MAX_BYTES ? value : null;
}

/** UTF-8 text without its byte-order mark, or null for bytes that are not UTF-8 (a file saved in another encoding). */
export function decodeCsv(bytes: ArrayBuffer | Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export type CsvRecord = { line: number; cells: string[] };

/**
 * The records of a CSV text: quoted fields may hold the separator, line breaks and doubled quotes; CRLF, LF and CR end
 * a record; blank lines are skipped. The separator is a semicolon when the first line has one and no comma (the export
 * of a spreadsheet set to a comma decimal), else a comma. Null for an unterminated quote or text after a closing quote.
 */
export function parseCsv(text: string): CsvRecord[] | null {
  const end = text.search(/[\r\n]/);
  const head = end === -1 ? text : text.slice(0, end);
  const sep = head.includes(";") && !head.includes(",") ? ";" : ",";
  const records: CsvRecord[] = [];
  let cells: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;
  let line = 1;
  let start = 1;
  const finish = () => {
    cells.push(field);
    if (cells.length > 1 || cells[0] !== "" || closed) records.push({ line: start, cells });
    cells = [];
    field = "";
    closed = false;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
        closed = true;
      } else {
        if (ch === "\n" || (ch === "\r" && text[i + 1] !== "\n")) line++;
        field += ch;
      }
      continue;
    }
    if (ch === sep) {
      cells.push(field);
      field = "";
      closed = false;
    } else if (ch === "\r" || ch === "\n") {
      finish();
      if (ch === "\r" && text[i + 1] === "\n") i++;
      line++;
      start = line;
    } else if (closed) {
      return null;
    } else if (ch === '"' && field === "") {
      quoted = true;
    } else {
      field += ch;
    }
  }
  if (quoted) return null;
  if (field !== "" || cells.length > 0 || closed) finish();
  return records;
}

type CsvRow = { line: number; values: Record<string, string> | null };
export type CsvRead =
  | { ok: true; rows: CsvRow[] }
  | { ok: false; error: "encoding" | "shape" | "empty" | "tooMany" }
  | { ok: false; error: "columns"; unknown: string[]; missing: string[]; repeated: string[] };

/**
 * The rows of a decoded file under its header. A header names columns of `spec` (trimmed, case ignored); an unknown or
 * repeated column, or a missing required one, refuses the file by name. A row with more fields than the header has no
 * values (it is reported invalid); a row with fewer reads the missing ones as empty. Values are trimmed; a code column's
 * value is lower-cased.
 */
export function readCsv(text: string | null, spec: { columns: readonly string[]; required: readonly string[] }): CsvRead {
  if (text === null) return { ok: false, error: "encoding" };
  const records = parseCsv(text);
  if (!records) return { ok: false, error: "shape" };
  const [header, ...data] = records;
  if (!header || data.length === 0) return { ok: false, error: "empty" };
  if (data.length > CSV_MAX_ROWS) return { ok: false, error: "tooMany" };
  const byLower = new Map(spec.columns.map((c) => [c.toLowerCase(), c]));
  const names = header.cells.map((cell) => byLower.get(cell.trim().toLowerCase()));
  const unknown = header.cells.filter((_, i) => !names[i]).map((cell) => cell.trim().slice(0, 60));
  const repeated = [...new Set(names.filter((n, i) => n && names.indexOf(n) !== i))] as string[];
  const missing = spec.required.filter((r) => !names.includes(r));
  if (unknown.length || repeated.length || missing.length) return { ok: false, error: "columns", unknown, missing, repeated };
  return {
    ok: true,
    rows: data.map(({ line, cells }) => {
      if (cells.length > names.length) return { line, values: null };
      const values: Record<string, string> = {};
      names.forEach((name, i) => {
        const value = (cells[i] ?? "").trim();
        values[name as string] = CODE_COLUMNS.has(name as string) ? value.toLowerCase() : value;
      });
      return { line, values };
    }),
  };
}

/** A yes/no cell as a form checkbox posts it: "on" or empty; null for a value that is neither. */
export function csvFlag(value: string | undefined): "on" | "" | null {
  const v = (value ?? "").trim().toLowerCase();
  if (["true", "yes", "1", "on", "y"].includes(v)) return "on";
  if (["", "false", "no", "0", "off", "n"].includes(v)) return "";
  return null;
}

/** The header row of an entity's template file. */
export function csvTemplate(entity: ImportEntity) {
  return `${IMPORT_COLUMNS[entity].columns.join(",")}\r\n`;
}

/**
 * The idempotency key of an imported row: a version-8 UUID from the SHA-256 of the entity and its non-empty values
 * (the batch fields included), so the same row sent twice by the same person, a double submit or a file imported again,
 * replays the first write instead of writing a second record. The database scopes a key to (tenant, user), so another
 * person importing the same file writes their own records.
 */
export async function importKey(entity: ImportEntity, values: Record<string, string>) {
  const entries = Object.entries(values)
    .filter(([, v]) => v !== "")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(["orvion-import", entity, entries]))));
  const bytes = digest.slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
