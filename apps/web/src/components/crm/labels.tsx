"use client";

import { useTranslations } from "next-intl";
import { createContext, use, useMemo } from "react";
import { type CompanyNames, withCompanyNames } from "@/lib/labels";

const Names = createContext<Promise<CompanyNames> | null>(null);

/** Hands the company's list names to the forms below without holding the page for them. */
export function CompanyNamesProvider({ names, children }: { names: Promise<CompanyNames>; children: React.ReactNode }) {
  return <Names value={names}>{children}</Names>;
}

/** The Crm translator for a form: every message, with the company's own names for its lists. */
export function useLabels() {
  const t = useTranslations("Crm");
  const pending = use(Names);
  const names = pending ? use(pending) : null;
  return useMemo(() => (names ? withCompanyNames(t, names) : t), [t, names]);
}
