import "server-only";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { getSession } from "./dal";
import { COMPANY_LISTS, type CompanyNames, companyNamesOf, withCompanyNames } from "./labels";

/** The company's own list names, read once per request. With no session there are none: the page itself sends the visitor to sign in. */
export const getCompanyNames = cache(async (): Promise<CompanyNames> => {
  const session = await getSession();
  if (!session) return {};
  const { data, error } = await session.supabase.from("catalog_values").select("catalog_type_code, code, label, tenant_id").in("catalog_type_code", Object.keys(COMPANY_LISTS));
  if (error) throw new Error("Could not read the list names", { cause: error });
  return companyNamesOf(data);
});

/** The Crm translator for the signed-in pages: every message, with the company's own names for its lists. */
export async function getLabels(locale: string) {
  const [t, names] = await Promise.all([getTranslations({ locale, namespace: "Crm" }), getCompanyNames()]);
  return withCompanyNames(t, names);
}
