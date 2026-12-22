import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { PrintButton } from "@/components/app/print-button";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "cn";

type Step = { href: { pathname: string; query: Record<string, string> }; label: string };

/**
 * One period at a time as plain links (a month, a day): back, forward and "now", then the page's export and print.
 * A missing `prev` or `next` is the edge of the calendar the app accepts.
 */
export function StepNav({
  label,
  prev,
  next,
  home,
  exportFile,
  print,
}: {
  label: string;
  prev: Step | null;
  next: Step | null;
  home: Step;
  exportFile?: { href: string; label: string };
  print: string;
}) {
  const arrow = cn(buttonVariants({ variant: "outline", size: "icon-lg" }));
  return (
    <nav aria-label={label} data-print="hide" className="flex flex-wrap items-center gap-2">
      {prev ? (
        <Link href={prev.href} aria-label={prev.label} className={arrow}>
          <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
        </Link>
      ) : null}
      {next ? (
        <Link href={next.href} aria-label={next.label} className={arrow}>
          <ChevronRight aria-hidden className="rtl:-scale-x-100" />
        </Link>
      ) : null}
      <Link href={home.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
        {home.label}
      </Link>
      <div className="ms-auto flex flex-wrap gap-2">
        {exportFile ? (
          <a href={exportFile.href} data-testid="export-csv" className={cn(buttonVariants({ variant: "outline" }))}>
            <Download aria-hidden />
            {exportFile.label}
          </a>
        ) : null}
        <PrintButton label={print} />
      </div>
    </nav>
  );
}
