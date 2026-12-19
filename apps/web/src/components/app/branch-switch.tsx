"use client";

import { ChevronDown, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { setBranchView } from "@/app/actions/branch-view";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "cn";

/**
 * The branch shown, under the company name (G26): all of them, or one at a time. Offered only to those who see every
 * branch. The choice is a cookie the server reads, so every list, figure and export follows it.
 */
export function BranchSwitch({ branches, current }: { branches: { id: string; name: string; isActive: boolean }[]; current: string }) {
  const t = useTranslations("BranchView");
  const closed = useTranslations("Admin")("closed");
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const name = branches.find((b) => b.id === current)?.name ?? t("all");
  const choose = (id: string) =>
    startTransition(async () => {
      await setBranchView(id);
      // A list deep in its pages may not reach that far for another branch: start it again.
      const query = new URLSearchParams(window.location.search);
      if (!query.has("page")) return;
      query.delete("page");
      router.replace(query.size ? `${pathname}?${query}` : pathname);
    });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t("label")}: ${name}`}
        aria-busy={pending || undefined}
        data-testid="branch-switch"
        className={cn(
          "-ms-1 flex h-6 max-w-full min-w-0 items-center gap-1 rounded-md px-1 text-xs outline-none transition-[background-color,color,scale] hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 aria-expanded:bg-accent",
          current ? "font-medium text-primary" : "text-muted-foreground",
        )}
      >
        <Store aria-hidden className="size-3.5 shrink-0" />
        <span dir="auto" className="truncate">
          {name}
        </span>
        <ChevronDown aria-hidden className={cn("size-3.5 shrink-0", pending && "animate-pulse")} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-w-72 min-w-56">
        <DropdownMenuRadioGroup aria-label={t("label")} value={current} onValueChange={choose}>
          <DropdownMenuLabel aria-hidden>{t("label")}</DropdownMenuLabel>
          <DropdownMenuRadioItem value="">{t("all")}</DropdownMenuRadioItem>
          {branches.map((branch) => (
            <DropdownMenuRadioItem key={branch.id} value={branch.id}>
              <span dir="auto" className="min-w-0 truncate">
                {branch.name}
              </span>
              {branch.isActive ? null : <span className="shrink-0 text-xs text-muted-foreground">{closed}</span>}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-pretty text-muted-foreground">{t("hint")}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
