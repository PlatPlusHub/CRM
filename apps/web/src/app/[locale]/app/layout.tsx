import { Bell, House, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { signOut } from "@/app/actions/auth";
import { CommandMenu, CommandMenuFallback } from "@/components/app/command-menu";
import { AppSidebar, MenuTrigger, MobileNav, NavigationSkeleton } from "@/components/app/nav-links";
import { LocaleSwitch } from "@/components/app/locale-switch";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "@/i18n/navigation";
import { countMyOpenTasks, countMyUnreadNotifications } from "@/lib/crm";
import { getMemberships, getModules, getStaff, requireStaff } from "@/lib/dal";

/**
 * The signed-in shell shared by every /app page (FE-SPEC section 5): a collapsible side menu on desktop and a bottom tab
 * bar on phones, both showing only the sections the user's permissions open (the database still enforces them), and a
 * sticky top bar with the company and staff name, the command menu (Ctrl K), the notifications bell, the language switch, the theme picker, Home and sign out. Every page
 * renders its own <main>.
 */
export default function AppLayout({ children, params }: LayoutProps<"/[locale]/app">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("App");
  const shell = useTranslations("Shell");
  return (
    <SidebarProvider>
      {/* The first stop for the keyboard: past the menu to the page (Web Interface Guidelines, WCAG 2.4.1). */}
      <a
        href="#content"
        className="sr-only rounded-md bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("skip")}
      </a>
      <Suspense fallback={<NavigationSkeleton />}>
        <Sections locale={locale} />
      </Suspense>
      <SidebarInset className="min-w-0 bg-canvas">
        <header data-print="hide" className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur md:px-4">
          <MenuTrigger className="hidden md:inline-flex" />
          <Separator orientation="vertical" className="me-1 hidden h-5 md:block" />
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground md:hidden"
          >
            O
          </span>
          <Suspense fallback={<div className="h-10 min-w-0 flex-1" aria-hidden />}>
            <Identity locale={locale} />
          </Suspense>
          <div className="flex shrink-0 items-center gap-1">
            <Suspense fallback={<CommandMenuFallback />}>
              <Palette locale={locale} />
            </Suspense>
            <Suspense fallback={null}>
              <Notifications locale={locale} />
            </Suspense>
            <LocaleSwitch />
            <ThemeToggle />
            {/* Home beside sign out on every page (owner vision G1): the workspace start. */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon">
                  <Link href="/app" aria-label={shell("home")} data-testid="home-button">
                    <House aria-hidden />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{shell("home")}</TooltipContent>
            </Tooltip>
            <Suspense fallback={null}>
              <SignOut locale={locale} />
            </Suspense>
          </div>
        </header>
        <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-14 flex-col pb-16 outline-none md:pb-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function Navigation({ modules, taskCount }: { modules: readonly string[]; taskCount?: number | null }) {
  return (
    <>
      <AppSidebar modules={modules} taskCount={taskCount} />
      <MobileNav modules={modules} taskCount={taskCount} />
    </>
  );
}

async function Identity({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [staff, memberships] = await Promise.all([getStaff(), getMemberships()]);
  const current = memberships.find((m) => m.tenant_id === staff?.tenant_id);
  return (
    <div className="min-w-0 flex-1 leading-tight">
      <p className="truncate text-sm font-semibold" data-testid="tenant-name">
        {current?.tenant_name ?? "ORVION"}
      </p>
      {staff ? (
        <p className="truncate text-xs text-muted-foreground" data-testid="staff-name">
          {staff.full_name}
        </p>
      ) : null}
    </div>
  );
}

async function SignOut({ locale }: { locale: string }) {
  await requireStaff(locale);
  const t = await getTranslations({ locale, namespace: "App" });
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button type="submit" variant="ghost" size="icon" aria-label={t("signOut")}>
            <LogOut aria-hidden className="rtl:-scale-x-100" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("signOut")}</TooltipContent>
      </Tooltip>
    </form>
  );
}

/** The bell: a link to the inbox, its badge the caller's unread count (hidden at none). */
async function Notifications({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [unread, t] = await Promise.all([countMyUnreadNotifications(), getTranslations({ locale, namespace: "Notifications" })]);
  const label = unread ? t("bellUnread", { count: unread }) : t("title");
  // The badge sits beside the link, not in it: past 99 it shows "99+", which the link's name (the true count) would not
  // contain, and a visible text missing from the name fails WCAG 2.5.3 (axe label-content-name-mismatch).
  return (
    <span className="relative inline-flex">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button asChild variant="ghost" size="icon">
            <Link href="/app/notifications" aria-label={label} data-testid="notifications-bell">
              <Bell aria-hidden />
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      {unread ? (
        <span
          aria-hidden
          data-testid="notifications-badge"
          className="pointer-events-none absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white tabular-nums"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </span>
  );
}

/** The command menu with the user's modules; until they load, an inert button holds its place. */
async function Palette({ locale }: { locale: string }) {
  await requireStaff(locale);
  const modules = await getModules();
  return <CommandMenu modules={modules.map((m) => m.module)} />;
}

async function Sections({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [modules, taskCount] = await Promise.all([getModules(), countMyOpenTasks()]);
  return <Navigation modules={modules.map((m) => m.module)} taskCount={taskCount} />;
}
