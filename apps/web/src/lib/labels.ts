/**
 * The lists a company can add to and rename (settings, Lists), each with the message group that names its built-in codes.
 * The database decides which they are (catalog_types.ownership_type); e2e/control.spec.ts holds the two together. A list
 * may stand here one version before the database has it, so its page and its names are ready; until then it is not shown.
 */
export const COMPANY_LISTS = {
  lead_source: "leadSource",
  service_type: "serviceType",
  supplier_type: "supplierType",
  payment_method: "paymentMethod",
  record_tag: "tag",
  transfer_vehicle_type: "transferVehicleType",
  visa_type: "visaType",
  pilgrimage_category: "pilgrimageCategory",
  expense_category: "expenseCategory",
} as const;
export type CompanyList = keyof typeof COMPANY_LISTS;
export const isCompanyList = (code: string): code is CompanyList => Object.hasOwn(COMPANY_LISTS, code);

/** The company's own names by message key ("serviceType.cruise"). */
export type CompanyNames = Record<string, string>;
export type ListRow = { catalog_type_code: string; code: string; label: string; tenant_id: string | null };

/**
 * The names a company gave its list values. A built-in value it only reordered or switched off keeps the translated
 * name, so its Arabic is not lost to the English label the database carries.
 */
export function companyNamesOf(rows: ListRow[]): CompanyNames {
  const key = (r: ListRow) => `${r.catalog_type_code}.${r.code}`;
  const builtIn = new Map(rows.filter((r) => !r.tenant_id).map((r) => [key(r), r.label]));
  const names: CompanyNames = {};
  for (const r of rows) {
    if (r.tenant_id && isCompanyList(r.catalog_type_code) && r.label !== builtIn.get(key(r))) names[`${COMPANY_LISTS[r.catalog_type_code]}.${r.code}`] = r.label;
  }
  return names;
}

/** The same translator, answering with the company's own name where it gave one. */
export function withCompanyNames<T extends object>(t: T, names: CompanyNames): T {
  const named = (key: unknown): key is string => typeof key === "string" && Object.hasOwn(names, key);
  return new Proxy(t, {
    apply: (target, self, args) => (named(args[0]) ? names[args[0]] : Reflect.apply(target as never, self, args)),
    get: (target, prop, receiver) => {
      const value = Reflect.get(target, prop, receiver);
      return prop === "has" ? (key: string) => named(key) || (value as (key: string) => boolean)(key) : value;
    },
  });
}

/** One list's codes in the order the company set: its own row speaks for a code, the built-in one where it has none. */
export function orderedCodes(rows: { catalog_type_code: string; code: string; tenant_id: string | null; sort_order: number | null; is_active: boolean }[], types: string[]) {
  const chosen = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const key = `${row.catalog_type_code}.${row.code}`;
    if (row.tenant_id || !chosen.has(key)) chosen.set(key, row);
  }
  const byType = new Map<string, string[]>(types.map((t) => [t, []]));
  const order = (r: (typeof rows)[number]) => r.sort_order ?? 0;
  for (const row of [...chosen.values()].sort((a, b) => order(a) - order(b) || (a.code < b.code ? -1 : 1))) {
    if (row.is_active) byType.get(row.catalog_type_code)?.push(row.code);
  }
  return byType;
}
