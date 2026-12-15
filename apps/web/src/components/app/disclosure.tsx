"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { useStoredSet } from "@/hooks/use-stored-set";

/** `invalid` does not bubble, so it is caught on the way down; the fold opens before the browser reports the field. */
function openOnInvalid(details: HTMLDetailsElement | null) {
  if (!details) return;
  const open = () => {
    details.open = true;
  };
  details.addEventListener("invalid", open, true);
  return () => details.removeEventListener("invalid", open, true);
}

/** Whether a form group must be filled (G21): the open head of a form holds the required fields, its folds the optional ones. */
type Need = "mandatory" | "optional";

/** The group's need in words at the end of its title row, so the label never rests on colour alone. */
function NeedBadge({ need }: { need: Need }) {
  const t = useTranslations("App");
  return (
    <Badge variant={need === "mandatory" ? "secondary" : "outline"} data-need={need} className="ms-auto font-normal">
      {t(need)}
    </Badge>
  );
}

/** The title row of a form group that stays open, labelled like the folds below it (G21). */
export function GroupTitle({ title, need }: { title: React.ReactNode; need: Need }) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      {title}
      <NeedBadge need={need} />
    </div>
  );
}

/** The folds a user opened, kept on this device (G17); every fold starts closed. */
const OPEN_KEY = "orvion.folds.open";

/**
 * A form or a group of fields folded under its title: the native <details> (keyboard, screen readers and no script for
 * free), with a plus in the module's accent that turns to a cross when open, in place of the browser's triangle that
 * points the wrong way in Arabic. With `remember`, the fold keeps the user's choice on this device under that id (G17:
 * essentials first, optional groups folded); `open` then forces it open, as when a refusal returns or it holds values.
 * Required fields stay outside a fold; a field inside that fails the browser's check opens its fold first, since the
 * browser cannot focus and name a field it hides. A form group says whether it is Mandatory or Optional with `need` (G21);
 * a fold that holds a whole action is a menu, not a form group, and carries none.
 */
export function Disclosure({ title, need, open, remember, className, children }: { title: React.ReactNode; need?: Need; open?: boolean; remember?: string; className?: string; children: React.ReactNode }) {
  const { ids, set } = useStoredSet(OPEN_KEY);
  const shown = remember ? !!open || ids.includes(remember) : open;
  // Only the user's own toggle is kept: a toggle that React made (the remembered or forced state) already matches.
  const onToggle = remember ? (event: React.SyntheticEvent<HTMLDetailsElement>) => {
    const now = event.currentTarget.open;
    if (now !== shown) set(remember, now);
  } : undefined;
  return (
    <details className={cn("group rounded-xl border bg-background shadow-xs", className)} open={shown} onToggle={onToggle} ref={openOnInvalid}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
        <Plus aria-hidden className="size-4 shrink-0 text-mod transition-transform group-open:rotate-45 motion-reduce:transition-none" />
        {title}
        {need ? <NeedBadge need={need} /> : null}
      </summary>
      <div className="border-t p-4">{children}</div>
    </details>
  );
}
