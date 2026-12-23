import { Bell, House, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { signOut } from "@/app/actions/auth";
import { BranchSwitch } from "@/components/app/branch-switch";
import { CommandMenu, CommandMenuFallback } from "@/components/app/command-menu";
import { AppSidebar, MenuTrigger, MobileNav, NavigationSkeleton } from "@/components/app/nav-links";
import { LocaleSwitch } from "@/components/app/locale-switch";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { CompanyNamesProvider } from "@/components/crm/labels";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "@/i18n/navigation";
import { getBranchChoices, getBranchView } from "@/lib/branch-view";
import { getCompanyNames } from "@/lib/company-names";
import { countMyOpenTasks, countMyUnreadNotifications } from "@/lib/crm";
import { getMemberships, getModules, getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
import { cn } from "cn";

/**
 * The signed-in shell shared by every /app page (FE-SPEC section 5): a collapsible side menu on desktop and a bottom tab
 * bar on phones, both showing only the sections the user's permissions open (the database still enforces them), and a
 * sticky top bar with the company and staff name (and the branch shown, for those who see them all), the command menu (Ctrl K), Help, the notifications bell, the language
 * switch, the look picker, Home and sign out. On phones the brand tile is Home and the language shows its icon, which
 * leaves the name room. Every page renders its own <main>.
 */
export default function AppLayout({ children, params }: LayoutProps<"/[locale]/app">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("App");
  const shell = useTranslations("Shell");
  // Not awaited: the forms that show a list's names wait for it, inside their own Suspense, never the shell.
  const names = getCompanyNames();
  return (
    <SidebarProvider>
      {/* The first stop for the keyboard: past the menu to the page (Web Interface Guidelines, WCAG 2.4.1). */}
      <a
        href="#content"
        className="sr-only rounded-md pop px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("skip")}
      </a>
      <Suspense fallback={<NavigationSkeleton />}>
        <Sections locale={locale} />
      </Suspense>
      <SidebarInset className="min-w-0">
        <header data-slot="app-bar" data-print="hide" className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bar px-3 md:px-4">
          <MenuTrigger className="hidden md:inline-flex" />
          <Separator orientation="vertical" className="me-1 hidden data-vertical:h-5 data-vertical:self-center md:block" />
          <Link
            href="/app"
            aria-label={shell("home")}
            data-testid="home-tile"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 md:hidden"
          >
            <span aria-hidden>O</span>
          </Link>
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
            <LocaleSwitch className="max-md:[&_span]:sr-only" />
            <ThemeToggle />
            {/* Home beside sign out on every page (owner vision G1): the workspace start. */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon" className="max-md:hidden">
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
        <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-20 flex-col pb-16 outline-none md:pb-0">
          <CompanyNamesProvider names={names}>{children}</CompanyNamesProvider>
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
  const [staff, memberships, branches, shown] = await Promise.all([getStaff(), getMemberships(), getBranchChoices(), getBranchView()]);
  const current = memberships.find((m) => m.tenant_id === staff?.tenant_id);
  return (
    <div className="min-w-0 flex-1 leading-tight">
      <p dir="auto" className="truncate text-sm font-semibold text-align-parent" data-testid="tenant-name">
        {current?.tenant_name ?? "ORVION"}
      </p>
      <div className="flex min-w-0 items-center gap-2">
        {staff ? (
          <p
            dir="auto"
            className={cn("truncate text-xs text-muted-foreground text-align-parent", branches.length > 0 && "max-md:hidden")}
            data-testid="staff-name"
          >
            {staff.full_name}
          </p>
        ) : null}
        {branches.length > 0 ? <BranchSwitch branches={branches} current={shown?.id ?? ""} /> : null}
      </div>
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

/** The command menu and Help with the user's modules; until they load, an inert button holds its place. */
async function Palette({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [modules, keys] = await Promise.all([getModules(), getPermissionKeys()]);
  return <CommandMenu modules={modules.map((m) => m.module)} keys={[...keys]} />;
}

async function Sections({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [modules, taskCount] = await Promise.all([getModules(), countMyOpenTasks()]);
  return <Navigation modules={modules.map((m) => m.module)} taskCount={taskCount} />;
}
