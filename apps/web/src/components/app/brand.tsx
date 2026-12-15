import { useTranslations } from "next-intl";
import { cn } from "cn";

/** The product mark: one letter on the primary colour, the same in the menu, on the sign-in steps and on the home page. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-xs", className)}>
      O
    </span>
  );
}

/** The mark with the product's name, for the top of the pages outside the app. */
export function Brand() {
  const s = useTranslations("Shell");
  return (
    <div className="flex items-center gap-2">
      <BrandMark />
      <div className="grid leading-tight">
        <span className="text-sm font-semibold">{s("brand")}</span>
        <span className="text-xs text-muted-foreground">{s("product")}</span>
      </div>
    </div>
  );
}

/** The backdrop of the pages outside the app: a soft wash of the primary colour from the top, quiet in both themes. */
export function Backdrop() {
  return <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(70%_100%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]" />;
}
