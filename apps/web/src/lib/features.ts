import { codeLabel, type Labels } from "@/components/crm/display";

/** The group a feature with none is listed under; the database gives it the same code and it is always last. */
export const OTHER_GROUP = "other";

export type Feature = { key: string; builtIn: string; group: string; isOn: boolean; canSwitchOff: boolean; planAllows: boolean };
export type FeatureGroup = { code: string; name: string | null; sortOrder: number; isBuiltIn: boolean };

/** A group in the company's own words, or in the reader's language when the company never renamed it. */
export function groupLabel(groups: readonly FeatureGroup[], t: Labels, code: string) {
  const name = groups.find((g) => g.code === code)?.name;
  if (name) return name;
  return t.has(`Modules.${code}`) ? t(`Modules.${code}`) : t("Admin.otherGroup");
}

/** Rows by group, in the company's order, without the empty groups; a row whose group is not listed goes to the last one. */
export function byGroup<T extends { group: string }>(rows: readonly T[], groups: readonly FeatureGroup[]) {
  const codes = groups.map((g) => g.code);
  const at = (row: T) => (codes.includes(row.group) ? row.group : OTHER_GROUP);
  return [...codes, OTHER_GROUP].map((code) => ({ code, rows: rows.filter((row) => at(row) === code) })).filter((g) => g.rows.length > 0);
}

export const featureLabel = (t: Labels, key: string) => codeLabel(t, "Permissions", key) ?? key;
