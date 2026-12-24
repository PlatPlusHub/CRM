import { ChevronLeft, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "cn";

/** The sections that carry an accent colour (globals.css, [data-accent]); the accent tints icons and tiles only. */
export type Accent = "workspace" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "service" | "bookings" | "suppliers" | "documents" | "marketing" | "finance" | "settings";

/**
 * Every signed-in page's <main>: full width up to its reading measure, the same gutters on every page, and the
 * module's accent for what is inside. "wide" for lists and records, "narrow" for forms.
 */
export function Page({ accent, width = "wide", className, children }: { accent: Accent; width?: "wide" | "narrow"; className?: string; children: React.ReactNode }) {
  return (
    <main
      data-accent={accent}
      className={cn("page-rise mx-auto flex w-full flex-col gap-6 px-4 py-6 md:px-8 md:py-8", width === "wide" ? "max-w-7xl" : "max-w-3xl", className)}
    >
      {children}
    </main>
  );
}

/** The module's icon on a tile of its accent colour; decorative, the heading beside it names the page. */
export function AccentIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span aria-hidden data-slot="page-icon" className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-mod/10 text-mod ring-1 ring-mod/15 ring-inset", className)}>
      <Icon className="size-5" />
    </span>
  );
}

/**
 * The page heading: the module icon, the h1, an optional line under it and the page's main actions, which drop
 * under the heading on a phone. `children` goes above the heading (a back link).
 */
export function PageHeader({
  icon,
  title,
  description,
  actions,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header data-slot="page-header" className="flex flex-col gap-3">
      {children}
      <div data-slot="page-heading" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-3">
          {icon ? <AccentIcon icon={icon} /> : null}
          <div className="flex min-w-0 flex-col gap-1">
            <h1 data-slot="page-title" className="text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
            {description ? <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{description}</div> : null}
          </div>
        </div>
        {actions ? <div data-slot="page-actions" className="flex flex-wrap gap-2 empty:hidden">{actions}</div> : null}
      </div>
    </header>
  );
}

/** The way back to the list a record or form belongs to; the chevron turns with the reading direction. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} data-print="hide" className="inline-flex min-h-8 w-fit items-center gap-1 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
      <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
      {children}
    </Link>
  );
}

/** A raised surface for a list, a form or a block of facts, on the page canvas. */
export function Surface({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("surface", className)} {...props}>
      {children}
    </div>
  );
}
