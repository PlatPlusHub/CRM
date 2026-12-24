import { Link } from "@/i18n/navigation";
import { compactQuery } from "@/lib/crm-params";
import { cn } from "cn";

type Query = Record<string, string | undefined>;
export type FilterOption = { key: string; label: string; query: Query; current: boolean };

/**
 * One filter as plain links: each option is a shareable URL, works before hydration and with the back button, and
 * the chosen one is marked with aria-current, not only coloured. "segmented" for the few top views, "chips" for the
 * finer choices under them.
 */
export function FilterLinks({ label, pathname, options, look }: { label: string; pathname: string; options: FilterOption[]; look: "segmented" | "chips" }) {
  return (
    <div role="group" aria-label={label} data-slot="filters" data-look={look} className={cn("flex max-w-full flex-wrap items-center", look === "segmented" ? "w-fit gap-0.5 rounded-lg bg-muted p-0.5" : "gap-1.5")}>
      {options.map((o) => (
        <Link
          key={o.key}
          data-slot="filter"
          href={{ pathname, query: compactQuery(o.query) }}
          aria-current={o.current ? "true" : undefined}
          className={cn(
            "inline-flex min-h-8 items-center justify-center text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            look === "segmented"
              ? "rounded-md px-3 text-muted-foreground hover:text-foreground aria-[current]:bg-field aria-[current]:text-foreground aria-[current]:shadow-sm"
              : "rounded-full border bg-field px-3 text-muted-foreground hover:border-foreground/20 hover:text-foreground aria-[current]:border-mod/40 aria-[current]:bg-mod/10 aria-[current]:text-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

