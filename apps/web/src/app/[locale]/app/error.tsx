"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/**
 * A failed read shows a plain retry; the error itself stays in the server log, never on the page. A server error carries
 * a reference that finds its line there; an error in the browser has none.
 */
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("Error");
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6" role="alert">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      {error.digest && <p className="text-sm text-muted-foreground">{t("reference", { code: error.digest })}</p>}
      <Button type="button" variant="outline" onClick={() => retry()}>
        {t("retry")}
      </Button>
    </main>
  );
}
