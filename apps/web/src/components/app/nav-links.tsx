"use client";

import { ChevronDown, Ellipsis } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, Suspense, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "cn";
import { BrandMark } from "@/components/app/brand";
import { groupsFor, isCurrent, sectionsFor, SETTINGS, type Section } from "@/components/app/sections";
import { useStoredSet } from "@/hooks/use-stored-set";

/** taskCount: the caller's own open tasks, shown on the Tasks entry; null or 0 shows nothing. */
type Props = { modules: readonly string[]; taskCount?: number | null };
type Current = { pathname: string | null };

/**
 * The sections the user's permissions open (a section without its module is not shown; the database still enforces
 * it), marked with aria-current so the current one is announced, not only coloured. Below a route with an unknown
 * dynamic param the pathname exists only at request time, so the links prerender unmarked and the marked ones stream
 * in (Next.js usePathname, Cache Components).
 */
function withPathname(View: (props: Props & Current) => ReactNode) {
  function Live(props: Props) {
    return <View {...props} pathname={usePathname()} />;
  }
  return function Nav(props: Props) {
    return (
      <Suspense fallback={<View {...props} pathname={null} />}>
        <Live {...props} />
      </Suspense>
    );
  };
}

/**
 * Which menu groups the user closed, kept on this device (owner vision G3: collapsible menus); the server and the first
 * client render show every group open, and a closed group still shows its icons while the menu is collapsed to icons.
 */
function useClosedGroups() {
  const { ids: closed, set } = useStoredSet("orvion.nav.closed");
  return { closed, toggle: (id: string) => set(id, !closed.includes(id)) };
}

/** A side-menu group whose label opens and closes it; the button names its state (aria-expanded) for screen readers. */
function MenuGroup({ id, label, open, onToggle, children }: { id: string; label: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const panel = `nav-group-${id}`;
  return (
    <SidebarGroup>
      <SidebarGroupLabel asChild className="group-data-[collapsible=icon]:invisible">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} data-testid={`nav-group-${id}`} className="w-full justify-between hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <span>{label}</span>
          <ChevronDown aria-hidden className={cn("transition-transform duration-200", open ? "" : "-rotate-90 rtl:rotate-90")} />
        </button>
      </SidebarGroupLabel>
      <SidebarGroupContent id={panel} className="fold" data-closed={open ? undefined : ""}>
        {children}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

/** Desktop and tablet: the collapsible side menu (icons only when collapsed), on the reading side of the locale. */
export const AppSidebar = withPathname(function AppSidebar({ modules, taskCount, pathname }) {
  const t = useTranslations("Nav");
  const s = useTranslations("Shell");
  const all = useTranslations();
  const side = useLocale() === "ar" ? "right" : "left";
  const { closed, toggle } = useClosedGroups();
  const link = (item: Section) => {
    const current = isCurrent(pathname, item);
    const count = item.key === "tasks" && taskCount ? taskCount : 0;
    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={current} tooltip={t(item.key)}>
          <Link href={item.href} aria-current={current ? "page" : undefined}>
            <item.icon aria-hidden />
            <span>{t(item.key)}</span>
            {count ? <span className="sr-only">{t("openTasks", { count })}</span> : null}
          </Link>
        </SidebarMenuButton>
        {count ? (
          <SidebarMenuBadge aria-hidden data-testid="task-badge">
            {count}
          </SidebarMenuBadge>
        ) : null}
      </SidebarMenuItem>
    );
  };
  return (
    <Sidebar side={side} collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-1.5">
          <BrandMark />
          <div className="grid min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold">{s("brand")}</span>
            <span className="truncate text-xs text-muted-foreground">{s("product")}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t("label")} className="contents">
          {groupsFor(modules).map((g) => (
            <MenuGroup key={g.id} id={g.id} label={all(g.label)} open={!closed.includes(g.id)} onToggle={() => toggle(g.id)}>
              <SidebarMenu>{g.items.map(link)}</SidebarMenu>
            </MenuGroup>
          ))}
          <SidebarGroup className="mt-auto">
            <SidebarGroupContent>
              <SidebarMenu>{link(SETTINGS)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarRail label={s("toggleSidebar")} />
    </Sidebar>
  );
});

/** The most tabs a phone bar holds before the rest move under "More" (thumb reach, labels readable at 360 px). */
const TABS = 5;

const tabClass = (current: boolean) =>
  cn(
    "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none transition-[color,scale] active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50",
    current ? "text-primary" : "text-muted-foreground hover:text-foreground",
  );

/**
 * Phones: a bottom tab bar in thumb reach, in place of the side menu. Up to five sections fit; past that the first four
 * stay and a "More" tab opens the rest as a sheet, marked current when the page is one of them.
 */
export const MobileNav = withPathname(function MobileNav({ modules, taskCount, pathname }) {
  const t = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  const items = sectionsFor(modules);
  const tabs = items.length > TABS ? items.slice(0, TABS - 1) : items;
  const more = items.slice(tabs.length);
  const moreCurrent = more.some((item) => isCurrent(pathname, item));
  const entry = (item: Section, inSheet: boolean) => {
    const current = isCurrent(pathname, item);
    const count = item.key === "tasks" && taskCount ? taskCount : 0;
    return (
      <Link
        href={item.href}
        data-slot={inSheet ? undefined : "tab"}
        aria-current={current ? "page" : undefined}
        onClick={inSheet ? () => setOpen(false) : undefined}
        className={
          inSheet
            ? cn(
                "flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                "transition-colors active:bg-muted",
                current ? "bg-primary/10 text-primary" : "hover:bg-muted",
              )
            : tabClass(current)
        }
      >
        <span data-slot={inSheet ? undefined : "tab-icon"} className="relative">
          <item.icon aria-hidden className="size-5" />
          {count ? (
            <span aria-hidden className="absolute -top-1.5 -end-2.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-primary-foreground tabular-nums">
              {count > 99 ? "99+" : count}
            </span>
          ) : null}
        </span>
        <span>{t(item.key)}</span>
        {count ? <span className="sr-only">{t("openTasks", { count })}</span> : null}
      </Link>
    );
  };
  return (
    <nav
      aria-label={t("label")}
      data-slot="tab-bar"
      data-print="hide"
      className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {tabs.map((item) => (
          <li key={item.href} className="flex-1">
            {entry(item, false)}
          </li>
        ))}
        {more.length > 0 ? (
          <li className="flex-1">
            <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} data-testid="nav-more" data-slot="tab" data-current={moreCurrent || undefined} className={tabClass(moreCurrent)}>
              <span data-slot="tab-icon">
                <Ellipsis aria-hidden className="size-5" />
              </span>
              <span>{t("more")}</span>
            </button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent className="top-auto bottom-0 translate-y-0 rounded-b-none pb-[calc(1rem+env(safe-area-inset-bottom))] sm:max-w-md">
                <DialogTitle>{t("more")}</DialogTitle>
                <DialogDescription className="sr-only">{t("moreHint")}</DialogDescription>
                <ul className="flex flex-col gap-1">
                  {more.map((item) => (
                    <li key={item.href}>{entry(item, true)}</li>
                  ))}
                </ul>
              </DialogContent>
            </Dialog>
          </li>
        ) : null}
      </ul>
    </nav>
  );
});

/**
 * Until the user's modules load: the side menu and the tab bar in their final size, with placeholders and no links. A
 * fallback with links would show a different set of sections (two tabs where the loaded bar has four and "More"), so a
 * tap or click on it could land on a link that moves away the moment the real menu streams in.
 */
export function NavigationSkeleton() {
  const side = useLocale() === "ar" ? "right" : "left";
  const rows = ["w-3/4", "w-2/3", "w-4/5", "w-1/2", "w-3/5"];
  return (
    <>
      <Sidebar side={side} collapsible="icon" aria-busy>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-1 py-1.5">
            <BrandMark />
          </div>
        </SidebarHeader>
        <SidebarContent aria-hidden data-testid="nav-loading" className="gap-1 px-2 pt-2">
          {rows.map((w) => (
            <div key={w} className="flex h-8 items-center gap-2 px-2">
              <Skeleton className="size-4 shrink-0" />
              <Skeleton className={cn("h-4 group-data-[collapsible=icon]:hidden", w)} />
            </div>
          ))}
        </SidebarContent>
      </Sidebar>
      <div aria-hidden data-slot="tab-bar" data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bar pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto flex max-w-md">
          {rows.map((w) => (
            <li key={w} data-slot="tab" className="flex h-14 flex-1 flex-col items-center justify-center gap-1">
              <Skeleton className="size-5" />
              <Skeleton className="h-2.5 w-10" />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** The side menu's show and hide button for the top bar, with its name in the reader's language. */
export function MenuTrigger({ className }: { className?: string }) {
  return <SidebarTrigger label={useTranslations("Shell")("toggleSidebar")} className={className} />;
}
