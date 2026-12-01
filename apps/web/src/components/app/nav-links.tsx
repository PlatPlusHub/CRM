"use client";

import { Inbox, LayoutDashboard, ListTodo, Megaphone, Settings, Users, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, Suspense } from "react";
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

type Item = { href: string; key: "workspace" | "customers" | "leads" | "tasks" | "marketing" | "settings"; icon: LucideIcon; exact: boolean; module: string | null };

/** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
const OVERVIEW: readonly Item[] = [{ href: "/app", key: "workspace", icon: LayoutDashboard, exact: true, module: null }];
const CRM: readonly Item[] = [
  { href: "/app/customers", key: "customers", icon: Users, exact: false, module: "CRM" },
  { href: "/app/leads", key: "leads", icon: Inbox, exact: false, module: "CRM" },
  { href: "/app/tasks", key: "tasks", icon: ListTodo, exact: false, module: "CRM" },
];
const MARKETING: readonly Item[] = [{ href: "/app/marketing", key: "marketing", icon: Megaphone, exact: false, module: "Marketing" }];
const SETTINGS: Item = { href: "/app/settings", key: "settings", icon: Settings, exact: false, module: null };

/** taskCount: the caller's own open tasks, shown on the Tasks entry; null or 0 shows nothing. */
type Props = { modules: readonly string[]; taskCount?: number | null };
type Current = { pathname: string | null };

const allowed = (items: readonly Item[], modules: readonly string[]) => items.filter((i) => i.module === null || modules.includes(i.module));
const isCurrent = (pathname: string | null, { href, exact }: Item) =>
  pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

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

/** Desktop and tablet: the collapsible side menu (icons only when collapsed), on the reading side of the locale. */
export const AppSidebar = withPathname(function AppSidebar({ modules, taskCount, pathname }) {
  const t = useTranslations("Nav");
  const s = useTranslations("Shell");
  const side = useLocale() === "ar" ? "right" : "left";
  const crm = allowed(CRM, modules);
  const marketing = allowed(MARKETING, modules);
  const link = (item: Item) => {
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
          <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            O
          </span>
          <div className="grid min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold">{s("brand")}</span>
            <span className="truncate text-xs text-muted-foreground">{s("product")}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t("label")} className="contents">
          <SidebarGroup>
            <SidebarGroupLabel>{s("groupOverview")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{OVERVIEW.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {crm.length > 0 ? (
            <SidebarGroup>
              <SidebarGroupLabel>{s("groupCrm")}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>{crm.map(link)}</SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : null}
          {marketing.length > 0 ? (
            <SidebarGroup>
              <SidebarGroupLabel>{s("groupMarketing")}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>{marketing.map(link)}</SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : null}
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

/** Phones: a bottom tab bar with every section in thumb reach, in place of the side menu. */
export const MobileNav = withPathname(function MobileNav({ modules, taskCount, pathname }) {
  const t = useTranslations("Nav");
  const items = [...OVERVIEW, ...allowed(CRM, modules), ...allowed(MARKETING, modules), SETTINGS];
  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map((item) => {
          const current = isCurrent(pathname, item);
          const count = item.key === "tasks" && taskCount ? taskCount : 0;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  current ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative">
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
            </li>
          );
        })}
      </ul>
    </nav>
  );
});

/** The side menu's show and hide button for the top bar, with its name in the reader's language. */
export function MenuTrigger({ className }: { className?: string }) {
  return <SidebarTrigger label={useTranslations("Shell")("toggleSidebar")} className={className} />;
}
