import { LogOut } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { signOut } from "@/app/actions/auth";
import { NavLinks } from "@/components/app/nav-links";
import { Button } from "@/components/ui/button";
import { getMemberships, getStaff, requireStaff } from "@/lib/dal";

/** The signed-in shell: company, staff name, sign out and the section links, shared by every /app page. */
export default function AppLayout({ children, params }: LayoutProps<"/[locale]/app">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 pt-3">
          <Suspense fallback={<div className="h-10" aria-hidden />}>
            <Identity locale={locale} />
          </Suspense>
          <NavLinks />
        </div>
      </header>
      {children}
    </div>
  );
}

async function Identity({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [staff, memberships, t] = await Promise.all([getStaff(), getMemberships(), getTranslations({ locale, namespace: "App" })]);
  const current = memberships.find((m) => m.tenant_id === staff?.tenant_id);
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold" data-testid="tenant-name">
          {current?.tenant_name ?? "ORVION"}
        </p>
        {staff ? <p className="truncate text-xs text-muted-foreground">{staff.full_name}</p> : null}
      </div>
      <form action={signOut}>
        <input type="hidden" name="locale" value={locale} />
        <Button type="submit" variant="outline" size="sm">
          <LogOut aria-hidden className="rtl:-scale-x-100" />
          {t("signOut")}
        </Button>
      </form>
    </div>
  );
}
