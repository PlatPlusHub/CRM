import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

// Every message the app ships is one it can show: knip finds dead code, this finds dead words. A key counts as read when
// the source names it under a namespace it opens (`useTranslations("Ns")` then `t("a.b")`), builds it from a literal
// prefix (`t(\`move.${code}\`)`), or names its parent as a group (`codeLabel(t, "invoiceStatus", code)`), or
// names the whole key (`label: "Shell.groupCrm"`).

/** Keys the database names at run time, never the source: a function's refusal signal is shown by its own code, and a
 * capability group (Modules.<group>) and a permission (Permissions.<key>) by the catalog the admin pages list. */
const FROM_THE_DATABASE = ["Crm.write.signal.", "Modules.", "Permissions."];

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, path: string[] = []): string[][] {
  return Object.entries(tree).flatMap(([key, value]) => (typeof value === "string" ? [[...path, key]] : leaves(value, [...path, key])));
}

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts") ? [readFileSync(path, "utf8")] : [];
  });
}

const code = sources(join(__dirname, "..")).join("\n");
const literals = new Set([...code.matchAll(/["'`]([\w.]+)["'`]/g)].map((m) => m[1]));
const prefixes = [...new Set([...code.matchAll(/`([\w.]+)\$\{/g)].map((m) => m[1]))];

function read(segments: string[]): boolean {
  const key = segments.join(".");
  if (FROM_THE_DATABASE.some((p) => key.startsWith(p)) || literals.has(key)) return true;
  for (let i = 1; i < segments.length; i++) {
    if (!literals.has(segments.slice(0, i).join("."))) continue;
    const rest = segments.slice(i);
    const name = rest.join(".");
    if (literals.has(name)) return true;
    if (rest.length > 1 && literals.has(rest.slice(0, -1).join("."))) return true;
    if (prefixes.some((p) => name.startsWith(p))) return true;
  }
  return false;
}

describe("messages", () => {
  it("has no key the app never reads", () => {
    expect(leaves(en as Tree).filter((k) => !read(k)).map((k) => k.join("."))).toEqual([]);
  });

  it("has the same keys in Arabic and English", () => {
    const keys = (tree: Tree) => leaves(tree).map((k) => k.join(".")).sort();
    expect(keys(ar as Tree)).toEqual(keys(en as Tree));
  });
});
