import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { PAGE_SIZE } from "@/lib/crm-params";
import type { Labels } from "./display";

type Query = Record<string, string | undefined>;

/** Previous and next as plain links that keep the current filters, so every page of a list is a shareable URL. */
export function Pagination({ t, pathname, query, page, total }: { t: Labels; pathname: string; query: Query; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1 && page <= 1) return null;
  const at = (n: number) => ({ pathname, query: clean({ ...query, page: n > 1 ? String(n) : undefined }) });
  return (
    <nav aria-label={t("pagination")} className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{t("pageOf", { page: Math.min(page, pages), pages })}</span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={at(Math.min(page - 1, pages))} rel="prev">
              <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
              {t("previous")}
            </Link>
          </Button>
        ) : null}
        {page < pages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={at(page + 1)} rel="next">
              {t("next")}
              <ChevronRight aria-hidden className="rtl:-scale-x-100" />
            </Link>
          </Button>
        ) : null}
      </div>
    </nav>
  );
}

function clean(query: Query) {
  return Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])));
}
