"use client";

import { Languages } from "lucide-react";
import { useLocale } from "next-intl";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { cn } from "cn";

/** Each language named in itself, so a reader of the other language still finds the way back. */
export const NAMES: Record<string, string> = { ar: "العربية", en: "English" };

/**
 * One click to the other language on the same page, keeping the path and the query. The visible name is the
 * accessible name (WCAG 2.5.3), marked with its own lang. The path and query exist only at request time below a
 * dynamic route, so the link prerenders inert and the live one streams in (Cache Components).
 */
export function LocaleSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const target = locale === "ar" ? "en" : "ar";
  return (
    <Suspense
      fallback={
        <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-60", className)} aria-hidden>
          <Languages aria-hidden />
          <span lang={target}>{NAMES[target]}</span>
        </span>
      }
    >
      <LiveSwitch target={target} className={className} />
    </Suspense>
  );
}

function LiveSwitch({ target, className }: { target: string; className?: string }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return (
    <Link
      href={query ? `${pathname}?${query}` : pathname}
      locale={target}
      hrefLang={target}
      // Not prefetched: the switch is a rare, deliberate act, and its navigation must reach the proxy that remembers it.
      prefetch={false}
      data-testid="locale-switch"
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), className)}
    >
      <Languages aria-hidden />
      <span lang={target}>{NAMES[target]}</span>
    </Link>
  );
}
