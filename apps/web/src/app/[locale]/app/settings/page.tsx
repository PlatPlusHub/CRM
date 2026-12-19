import { KeyRound, Languages, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { signOutEverywhere } from "@/app/actions/auth";
import { AppearanceChoice } from "@/components/app/appearance-choice";
import { codeLabel, Ltr } from "@/components/crm/display";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPathname } from "@/i18n/navigation";
import { activeRoleCodes, getMemberships, getMfaState, getSession, getStaff, requireStaff } from "@/lib/dal";
import { cn } from "cn";

/**
 * The user's own settings: profile (read-only; an administrator changes it), language, appearance (theme and lighting),
 * two-step verification and signing out everywhere.
 */
export default function SettingsPage({ params }: PageProps<"/[locale]/app/settings">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Settings");
  return (
    <Page accent="settings">
      <PageHeader icon={SettingsIcon} title={t("title")} />
      <Suspense fallback={<Busy />}>
        <Settings locale={locale} />
      </Suspense>
    </Page>
  );
}

function Section({ icon: Icon, title, description, children, id }: { icon: typeof UserRound; title: string; description?: string; children: ReactNode; id: string }) {
  return (
    <Card aria-labelledby={`${id}-heading`} role="region" data-testid={`settings-${id}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon aria-hidden className="size-4 text-mod" />
          <h2 id={`${id}-heading`} className="text-base font-semibold">
            {title}
          </h2>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

async function Settings({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [session, staff, memberships, mfa, t, ta] = await Promise.all([
    getSession(),
    getStaff(),
    getMemberships(),
    getMfaState(),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Appearance" }),
  ]);
  const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name;
  const roles = staff ? activeRoleCodes(staff) : [];
  const aal2 = session?.claims.aal === "aal2";
  const verifiedTotp = (session?.user.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified");
  const empty = <span className="text-muted-foreground">{t("none")}</span>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Section id="profile" icon={UserRound} title={t("profile")} description={t("profileHint")}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">{t("name")}</dt>
          <dd>{staff?.full_name ?? empty}</dd>
          <dt className="text-muted-foreground">{t("email")}</dt>
          <dd>{session?.user.email ? <Ltr>{session.user.email}</Ltr> : empty}</dd>
          <dt className="text-muted-foreground">{t("phone")}</dt>
          <dd>{staff?.phone ? <Ltr>{staff.phone}</Ltr> : empty}</dd>
          <dt className="text-muted-foreground">{t("company")}</dt>
          <dd>{company ?? empty}</dd>
          <dt className="text-muted-foreground">{t("roles")}</dt>
          <dd className="flex flex-wrap gap-1" data-testid="settings-roles">
            {roles.length ? roles.map((code) => <Badge key={code} variant="secondary">{codeLabel(t, "role", code)}</Badge>) : empty}
          </dd>
        </dl>
      </Section>

      <Section id="language" icon={Languages} title={t("language")} description={t("languageHint")}>
        <LanguageChoice locale={locale} />
      </Section>

      <Section id="appearance" icon={Palette} title={ta("title")} description={ta("hint")}>
        <AppearanceChoice />
      </Section>

      <Section id="security" icon={ShieldCheck} title={t("security")}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">{t("twoStep")}</dt>
          <dd data-testid="settings-two-step">
            <Badge variant={verifiedTotp ? "default" : "outline"}>{verifiedTotp ? t("twoStepOn") : t("twoStepOff")}</Badge>
          </dd>
          <dt className="text-muted-foreground">{t("thisSession")}</dt>
          <dd>{aal2 ? t("sessionVerified") : t("sessionPassword")}</dd>
        </dl>
        {mfa.highRisk ? <p className="mt-3 text-sm text-muted-foreground">{t("twoStepRequired")}</p> : null}
      </Section>

      <Section id="sessions" icon={KeyRound} title={t("sessions")} description={t("sessionsHint")}>
        <form action={signOutEverywhere}>
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="destructive" size="sm" data-testid="sign-out-everywhere">
            <LogOut aria-hidden className="rtl:-scale-x-100" />
            {t("signOutEverywhere")}
          </Button>
        </form>
      </Section>
    </div>
  );
}

const LANGUAGES = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
] as const;

/** Both languages as links to this page; the current one is marked, not only coloured. */
function LanguageChoice({ locale }: { locale: string }) {
  return (
    <ul className="flex gap-2" role="list">
      {LANGUAGES.map(({ code, name }) => (
        <li key={code}>
          <SettingsLink code={code} name={name} current={code === locale} />
        </li>
      ))}
    </ul>
  );
}

function SettingsLink({ code, name, current }: { code: string; name: string; current: boolean }) {
  return (
    // A plain anchor: a language change is a page the browser opens, the only request the proxy remembers (proxy.ts).
    <a
      href={getPathname({ href: "/app/settings", locale: code })}
      hrefLang={code}
      lang={code}
      aria-current={current ? "true" : undefined}
      data-testid={`language-${code}`}
      className={cn(buttonVariants({ variant: current ? "default" : "outline", size: "sm" }))}
    >
      {name}
    </a>
  );
}
