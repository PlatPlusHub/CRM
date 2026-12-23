import { BadgeDollarSign, Building2, CalendarClock, CalendarDays, ChartNoAxesColumn, FileText, FolderOpen, Funnel, HandCoins, History, Inbox, LayoutDashboard, LifeBuoy, ListChecks, ListTodo, Megaphone, MessageSquareWarning, MessagesSquare, Plane, ReceiptText, ScrollText, Settings, ShieldCheck, SlidersHorizontal, Target, TrendingUp, Truck, Undo2, UserCog, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";

/** module: the capability group a section needs; the server passes the user's modules (effective permissions). */
export type Section = {
  href: string;
  key: "workspace" | "agenda" | "customers" | "leads" | "tasks" | "calendar" | "quotations" | "mySales" | "serviceRequests" | "complaints" | "conversations" | "bookings" | "suppliers" | "invoices" | "refunds" | "supplierPayments" | "statements" | "teamSales" | "targets" | "cash" | "margins" | "documents" | "marketing" | "segments" | "conversion" | "adminUsers" | "adminBranches" | "adminRoles" | "adminFeatures" | "adminLists" | "adminActivity" | "settings";
  icon: LucideIcon;
  module: string | null;
};

/** The menu in order: each group's name (a message key) and its sections. */
const GROUPS = [
  { id: "overview", label: "Shell.groupOverview", items: [{ href: "/app", key: "workspace", icon: LayoutDashboard, module: null }] },
  {
    id: "crm",
    label: "Shell.groupCrm",
    items: [
      { href: "/app/customers", key: "customers", icon: Users, module: "CRM" },
      { href: "/app/leads", key: "leads", icon: Inbox, module: "CRM" },
      { href: "/app/tasks", key: "tasks", icon: ListTodo, module: "CRM" },
      // After the tasks, which keep their place (and their count) in the phone's bar. staff_agenda shows only what each
      // reader's permissions let them see, so every role has it.
      { href: "/app/agenda", key: "agenda", icon: CalendarClock, module: null },
      { href: "/app/calendar", key: "calendar", icon: CalendarDays, module: "CRM" },
      { href: "/app/quotations", key: "quotations", icon: FileText, module: "CRM" },
      // The caller's own sales and commission (owner vision G5); my_sales_performance shows only the caller's rows.
      { href: "/app/my-sales", key: "mySales", icon: BadgeDollarSign, module: "CRM" },
      { href: "/app/targets", key: "targets", icon: Target, module: "CRM" },
    ],
  },
  {
    // The service desk (FE-6): its keys are all in the CRM capability group.
    id: "service",
    label: "Nav.serviceDesk",
    items: [
      { href: "/app/service-requests", key: "serviceRequests", icon: LifeBuoy, module: "CRM" },
      { href: "/app/complaints", key: "complaints", icon: MessageSquareWarning, module: "CRM" },
      { href: "/app/conversations", key: "conversations", icon: MessagesSquare, module: "CRM" },
    ],
  },
  {
    // Suppliers sit with bookings: their writes need the Booking capability group's keys.
    id: "booking",
    label: "Shell.groupBooking",
    items: [
      { href: "/app/bookings", key: "bookings", icon: Plane, module: "Booking" },
      { href: "/app/suppliers", key: "suppliers", icon: Truck, module: "Booking" },
    ],
  },
  {
    id: "finance",
    label: "Shell.groupFinance",
    items: [
      { href: "/app/invoices", key: "invoices", icon: ReceiptText, module: "Finance" },
      { href: "/app/refunds", key: "refunds", icon: Undo2, module: "Finance" },
      { href: "/app/supplier-payments", key: "supplierPayments", icon: HandCoins, module: "Finance" },
      { href: "/app/statements", key: "statements", icon: ScrollText, module: "Finance" },
      { href: "/app/team-sales", key: "teamSales", icon: ChartNoAxesColumn, module: "Finance" },
      { href: "/app/margins", key: "margins", icon: TrendingUp, module: "Finance" },
      { href: "/app/cash", key: "cash", icon: Wallet, module: "Finance" },
    ],
  },
  { id: "documents", label: "Shell.groupDocuments", items: [{ href: "/app/documents", key: "documents", icon: FolderOpen, module: "Documents" }] },
  {
    id: "marketing",
    label: "Shell.groupMarketing",
    items: [
      { href: "/app/marketing", key: "marketing", icon: Megaphone, module: "Marketing" },
      { href: "/app/segments", key: "segments", icon: UsersRound, module: "Marketing" },
      { href: "/app/conversion", key: "conversion", icon: Funnel, module: "Marketing" },
    ],
  },
  {
    // Every member of the Organization group reads these pages; each form shows only with its own key, which the RPC checks.
    id: "admin",
    label: "Shell.groupAdmin",
    items: [
      { href: "/app/admin/users", key: "adminUsers", icon: UserCog, module: "Organization" },
      { href: "/app/admin/branches", key: "adminBranches", icon: Building2, module: "Organization" },
      { href: "/app/admin/roles", key: "adminRoles", icon: ShieldCheck, module: "Organization" },
      { href: "/app/admin/features", key: "adminFeatures", icon: SlidersHorizontal, module: "Organization" },
      { href: "/app/admin/lists", key: "adminLists", icon: ListChecks, module: "Organization" },
      { href: "/app/admin/activity", key: "adminActivity", icon: History, module: "Organization" },
    ],
  },
] as const satisfies readonly { id: string; label: string; items: readonly Section[] }[];

/** Settings stands apart at the foot of the menu. */
export const SETTINGS: Section = { href: "/app/settings", key: "settings", icon: Settings, module: null };

/** The menu groups the user's modules open, without the empty ones. */
export const groupsFor = (modules: readonly string[]) =>
  GROUPS.map(({ id, label, items }) => ({ id, label, items: items.filter((i: Section) => i.module === null || modules.includes(i.module)) as Section[] })).filter((g) => g.items.length > 0);

/** Every section the user's modules open, in menu order: one list for the tab bar, the command menu and the guide. */
export const sectionsFor = (modules: readonly string[]): Section[] => [...groupsFor(modules).flatMap((g) => g.items), SETTINGS];

/** Whether the page belongs to the section; the workspace is only its own page, since every path starts with it. */
export const isCurrent = (pathname: string | null, { href }: Section) =>
  pathname !== null && (pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`)));

/** The section a page belongs to, whoever may open it. */
export const currentSection = (pathname: string): Section | undefined => [...GROUPS.flatMap((g): readonly Section[] => g.items), SETTINGS].find((s) => isCurrent(pathname, s));
