"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "cn";

const ITEMS = [
  { href: "/app", key: "workspace", exact: true },
  { href: "/app/customers", key: "customers", exact: false },
  { href: "/app/leads", key: "leads", exact: false },
] as const;

/**
 * The app sections; the current one is marked with aria-current so it is announced, not only coloured. Below a route
 * with an unknown dynamic param (a customer or lead id) the pathname exists only at request time, so the same links
 * prerender unmarked and the marked ones stream in (Next.js usePathname, Cache Components).
 */
export function NavLinks() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <CurrentNavList />
    </Suspense>
  );
}

function CurrentNavList() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  const t = useTranslations("Nav");
  return (
    <nav aria-label={t("label")} className="-mb-px flex gap-1 overflow-x-auto">
      {ITEMS.map(({ href, key, exact }) => {
        const current = pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
