import "server-only";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { getSession } from "./dal";
import { COMPANY_LISTS, type CompanyNames, companyNamesOf, withCompanyNames } from "./labels";
import { everyRow } from "./rows";

/** The company's own list names, read once per request. With no session there are none: the page itself sends the visitor to sign in. */
export const getCompanyNames = cache(async (): Promise<CompanyNames> => {
  const session = await getSession();
  if (!session) return {};
  const rows = await everyRow(
    "the list names",
    (from, to) =>
      session.supabase
        .from("catalog_values")
        .select("catalog_type_code, code, label, tenant_id", { count: "exact" })
        .in("catalog_type_code", Object.keys(COMPANY_LISTS))
        .order("id")
        .range(from, to),
    Infinity,
  );
  return companyNamesOf(rows);
});

/** The Crm translator for the signed-in pages: every message, with the company's own names for its lists. */
export async function getLabels(locale: string) {
  const [t, names] = await Promise.all([getTranslations({ locale, namespace: "Crm" }), getCompanyNames()]);
  return withCompanyNames(t, names);
}
