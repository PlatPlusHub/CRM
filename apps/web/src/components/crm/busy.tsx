"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

/**
 * A page part still loading: a quiet block on screen, announced by name to screen readers (Web Interface Guidelines:
 * loading states say so). A client part, so it reads the messages the locale layout already sends and needs no locale
 * of its own in a Suspense fallback.
 */
export function Busy({ className = "h-40 rounded-lg border bg-background" }: { className?: string }) {
  const t = useTranslations("App");
  return (
    <div role="status" aria-busy="true" className={cn(className)}>
      <span className="sr-only">{t("loadingPage")}</span>
    </div>
  );
}
