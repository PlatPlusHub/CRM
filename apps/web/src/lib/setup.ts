export type SetupCounts = Record<"branches" | "staff" | "suppliers" | "caps" | "customers" | "quotations", number | null>;

type SetupStep = { id: keyof SetupCounts; href: string; done: boolean; optional: boolean };

/** Each first step: what must be there for it to be done, and the module and permission its screen asks for. */
const STEPS: readonly { id: keyof SetupCounts; href: string; need: number; module: string; key?: string; optional?: boolean }[] = [
  { id: "branches", href: "/app/admin/branches", need: 1, module: "Organization" },
  { id: "staff", href: "/app/admin/users", need: 2, module: "Organization" },
  { id: "suppliers", href: "/app/suppliers", need: 1, module: "Booking" },
  // Only a company that sells Hajj or Umrah needs price caps, so this step never holds the checklist open.
  { id: "caps", href: "/app/settings#price-caps-heading", need: 1, module: "Organization", key: "MANAGE_TENANT_SETTINGS", optional: true },
  { id: "customers", href: "/app/import?type=customers", need: 1, module: "CRM", key: "CREATE_CUSTOMER" },
  { id: "quotations", href: "/app/quotations", need: 1, module: "CRM" },
];

/**
 * The first steps the caller can take, each ticked by what the company already has. Empty once every step that is not
 * optional is done, and a count that could not be read (null) leaves its step out rather than calling it undone.
 */
export function setupSteps(counts: SetupCounts, modules: readonly string[], keys: ReadonlySet<string>): SetupStep[] {
  const steps = STEPS.flatMap(({ id, href, need, module, key, optional = false }) => {
    const count = counts[id];
    return count === null || !modules.includes(module) || (key && !keys.has(key)) ? [] : [{ id, href, done: count >= need, optional }];
  });
  return steps.some((s) => !s.done && !s.optional) ? steps : [];
}
