"use client";

import { BadgeDollarSign, Building2, CalendarDays, ChevronDown, Ellipsis, FileText, HandCoins, ReceiptText, ScrollText, ShieldCheck, Undo2, FolderOpen, Inbox, LayoutDashboard, LifeBuoy, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, Settings, Truck, UserCog, Users, type LucideIcon } from "lucide-react";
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
import { useStoredSet } from "@/hooks/use-stored-set";

type Item = { href: string; key: "workspace" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "documents" | "marketing" | "settings" | "mySales" | "invoices" | "refunds" | "supplierPayments" | "statements" | "adminUsers" | "adminBranches" | "adminRoles"; icon: LucideIcon; exact: boolean; module: string | null };

/** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
const OVERVIEW: readonly Item[] = [{ href: "/app", key: "workspace", icon: LayoutDashboard, exact: true, module: null }];
const CRM: readonly Item[] = [
  { href: "/app/customers", key: "customers", icon: Users, exact: false, module: "CRM" },
  { href: "/app/leads", key: "leads", icon: Inbox, exact: false, module: "CRM" },
  { href: "/app/tasks", key: "tasks", icon: ListTodo, exact: false, module: "CRM" },
  { href: "/app/calendar", key: "calendar", icon: CalendarDays, exact: false, module: "CRM" },
  { href: "/app/quotations", key: "quotations", icon: FileText, exact: false, module: "CRM" },
  // The caller's own sales and commission (owner vision G5); my_sales_performance shows only the caller's rows.
  { href: "/app/my-sales", key: "mySales", icon: BadgeDollarSign, exact: false, module: "CRM" },
];
/** The service desk (FE-6): requests, complaints and conversations; their keys are all in the CRM capability group. */
const SERVICE_DESK: readonly Item[] = [
  { href: "/app/service-requests", key: "serviceRequests", icon: LifeBuoy, exact: false, module: "CRM" },
  { href: "/app/complaints", key: "complaints", icon: MessageSquareWarning, exact: false, module: "CRM" },
  { href: "/app/conversations", key: "conversations", icon: MessagesSquare, exact: false, module: "CRM" },
];
/** Bookings and suppliers sit with the Booking capability group, whose keys their writes need. */
const BOOKING: readonly Item[] = [
  { href: "/app/bookings", key: "bookings", icon: Plane, exact: false, module: "Booking" },
  { href: "/app/suppliers", key: "suppliers", icon: Truck, exact: false, module: "Booking" },
];
/** Finance (FE-7): invoices, refunds, supplier payments and statements; the Finance capability group. */
const FINANCE: readonly Item[] = [
  { href: "/app/invoices", key: "invoices", icon: ReceiptText, exact: false, module: "Finance" },
  { href: "/app/refunds", key: "refunds", icon: Undo2, exact: false, module: "Finance" },
  { href: "/app/supplier-payments", key: "supplierPayments", icon: HandCoins, exact: false, module: "Finance" },
  { href: "/app/statements", key: "statements", icon: ScrollText, exact: false, module: "Finance" },
];
/** Travel documents (passports, visas, vouchers) and their files: the Documents capability group. */
const DOCUMENTS: readonly Item[] = [{ href: "/app/documents", key: "documents", icon: FolderOpen, exact: false, module: "Documents" }];
const MARKETING: readonly Item[] = [{ href: "/app/marketing", key: "marketing", icon: Megaphone, exact: false, module: "Marketing" }];
/** The company admin (FE-9): team, branches and roles; the Organization capability group. Pages read for every member of it,
 * and each form shows only with its own key (MANAGE_USERS, MANAGE_BRANCHES, MANAGE_DEPARTMENTS), which the RPC checks. */
const ADMIN: readonly Item[] = [
  { href: "/app/admin/users", key: "adminUsers", icon: UserCog, exact: false, module: "Organization" },
  { href: "/app/admin/branches", key: "adminBranches", icon: Building2, exact: false, module: "Organization" },
  { href: "/app/admin/roles", key: "adminRoles", icon: ShieldCheck, exact: false, module: "Organization" },
];
const SETTINGS: Item = { href: "/app/settings", key: "settings", icon: Settings, exact: false, module: null };

/** taskCount: the caller's own open tasks, shown on the Tasks entry; null or 0 shows nothing. */
type Props = { modules: readonly string[]; taskCount?: number | null };
type Current = { pathname: string | null };

const allowed = (items: readonly Item[], modules: readonly string[]) => items.filter((i) => i.module === null || modules.includes(i.module));

/** Every section the user's modules open, in menu order: one list for the side menu, the tab bar and the command menu. */
export const sectionsFor = (modules: readonly string[]) => [
  ...allowed(OVERVIEW, modules),
  ...allowed(CRM, modules),
  ...allowed(SERVICE_DESK, modules),
  ...allowed(BOOKING, modules),
  ...allowed(FINANCE, modules),
  ...allowed(DOCUMENTS, modules),
  ...allowed(MARKETING, modules),
  ...allowed(ADMIN, modules),
  SETTINGS,
];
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
          <ChevronDown aria-hidden className={cn("transition-transform duration-200 motion-reduce:transition-none", open ? "" : "-rotate-90 rtl:rotate-90")} />
        </button>
      </SidebarGroupLabel>
      <SidebarGroupContent id={panel} className={open ? undefined : "hidden group-data-[collapsible=icon]:block"}>
        {children}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

/** Desktop and tablet: the collapsible side menu (icons only when collapsed), on the reading side of the locale. */
export const AppSidebar = withPathname(function AppSidebar({ modules, taskCount, pathname }) {
  const t = useTranslations("Nav");
  const s = useTranslations("Shell");
  const side = useLocale() === "ar" ? "right" : "left";
  const { closed, toggle } = useClosedGroups();
  const groups = [
    { id: "overview", label: s("groupOverview"), items: allowed(OVERVIEW, modules) },
    { id: "crm", label: s("groupCrm"), items: allowed(CRM, modules) },
    { id: "service", label: t("serviceDesk"), items: allowed(SERVICE_DESK, modules) },
    { id: "booking", label: s("groupBooking"), items: allowed(BOOKING, modules) },
    { id: "finance", label: s("groupFinance"), items: allowed(FINANCE, modules) },
    { id: "documents", label: s("groupDocuments"), items: allowed(DOCUMENTS, modules) },
    { id: "marketing", label: s("groupMarketing"), items: allowed(MARKETING, modules) },
    { id: "admin", label: s("groupAdmin"), items: allowed(ADMIN, modules) },
  ].filter((g) => g.items.length > 0);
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
          <BrandMark />
          <div className="grid min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold">{s("brand")}</span>
            <span className="truncate text-xs text-muted-foreground">{s("product")}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t("label")} className="contents">
          {groups.map((g) => (
            <MenuGroup key={g.id} id={g.id} label={g.label} open={!closed.includes(g.id)} onToggle={() => toggle(g.id)}>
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
    "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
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
  const entry = (item: Item, inSheet: boolean) => {
    const current = isCurrent(pathname, item);
    const count = item.key === "tasks" && taskCount ? taskCount : 0;
    return (
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        onClick={inSheet ? () => setOpen(false) : undefined}
        className={
          inSheet
            ? cn(
                "flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                current ? "bg-primary/10 text-primary" : "hover:bg-muted",
              )
            : tabClass(current)
        }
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
    );
  };
  return (
    <nav
      aria-label={t("label")}
      data-print="hide"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {tabs.map((item) => (
          <li key={item.href} className="flex-1">
            {entry(item, false)}
          </li>
        ))}
        {more.length > 0 ? (
          <li className="flex-1">
            <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} data-testid="nav-more" className={tabClass(moreCurrent)}>
              <Ellipsis aria-hidden className="size-5" />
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
      <div aria-hidden data-print="hide" className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="mx-auto flex max-w-md">
          {rows.map((w) => (
            <li key={w} className="flex h-14 flex-1 flex-col items-center justify-center gap-1">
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
