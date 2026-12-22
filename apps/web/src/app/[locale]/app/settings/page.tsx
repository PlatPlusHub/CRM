import { Bell, Building2, Gauge, KeyRound, Languages, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { signOutEverywhere } from "@/app/actions/auth";
import { AppearanceChoice } from "@/components/app/appearance-choice";
import { codeLabel, Ltr, money } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyForm, PriceCapEnd, PriceCapForm, RemindersForm } from "@/components/crm/settings-forms";
import { getPathname } from "@/i18n/navigation";
import { getCompanySettings, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { activeRoleCodes, getMemberships, getMfaState, getPermissionKeys, getSession, getStaff, requireStaff } from "@/lib/dal";
import { cn } from "cn";

/**
 * The user's own settings: profile (read-only; an administrator changes it), language, appearance (theme and lighting),
 * the reminders they want, two-step verification and signing out everywhere. With the settings key, the company's own
 * settings too.
 */
export default function SettingsPage({ params, searchParams }: PageProps<"/[locale]/app/settings">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Settings");
  return (
    <Page accent="settings">
      <PageHeader icon={SettingsIcon} title={t("title")} />
      <Suspense fallback={<Busy />}>
        <Settings locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

function Section({ icon: Icon, title, description, children, id, className }: { icon: typeof UserRound; title: string; description?: string; children: ReactNode; id: string; className?: string }) {
  return (
    <Card className={className} aria-labelledby={`${id}-heading`} role="region" data-testid={`settings-${id}`}>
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

async function Settings({ locale, searchParams }: { locale: string } & Pick<PageProps<"/[locale]/app/settings">, "searchParams">) {
  await requireStaff(locale);
  const [{ saved }, keys, choices, session, staff, memberships, mfa, t, ta] = await Promise.all([
    searchParams,
    getPermissionKeys(),
    getReminderChoices(),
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

      <Section id="reminders" icon={Bell} title={t("reminders")} description={t("remindersHint")}>
        {saved === "reminders" ? <Saved text={t("saved")} /> : null}
        <RemindersForm choices={choices} />
      </Section>

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="company" icon={Building2} title={t("companySettings")} description={t("companySettingsHint")}>
          {saved === "company" ? <Saved text={t("saved")} /> : null}
          <CompanySettings />
        </Section>
      ) : null}

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="price-caps" icon={Gauge} title={t("caps")} description={t("capsHint")} className="md:col-span-2">
          {saved === "caps" ? <Saved text={t("saved")} /> : null}
          <PriceCaps locale={locale} />
        </Section>
      ) : null}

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

const Saved = ({ text }: { text: string }) => (
  <p role="status" className="mb-4 text-sm font-medium" data-testid="settings-saved">
    {text}
  </p>
);

/** The company's settings, read only for staff who may change them. A stored logo no longer in the list can be kept. */
async function CompanySettings() {
  const [{ logoPath, licenceNumber, ...values }, images] = await Promise.all([getCompanySettings(), listLogoImages()]);
  const chosen = images.find((image) => image.path === logoPath)?.id;
  return <CompanyForm values={{ ...values, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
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

/** The price caps in use, each with its switch, then the form for a new one in the company's currency. */
async function PriceCaps({ locale }: { locale: string }) {
  const [caps, options, t, crm, format] = await Promise.all([
    listPriceCaps(),
    getPriceCapOptions(),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  const today = zonedDay(new Date().toISOString());
  return (
    <div className="flex flex-col gap-6">
      {caps.length ? (
        <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
          {caps.map((cap) => {
            const label = [codeLabel(crm, "serviceType", cap.service_type_code), codeLabel(crm, "pilgrimageCategory", cap.program_category_code), cap.season_label].filter(Boolean).join(" · ");
            return (
              <li key={cap.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
                <div className="min-w-48 flex-1 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {label}
                    {cap.valid_to < today ? <Badge variant="secondary">{t("capEnded")}</Badge> : null}
                  </p>
                  <p className="text-muted-foreground">
                    <Day value={cap.valid_from} format={format} /> – <Day value={cap.valid_to} format={format} /> · {cap.source_reference}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{money(format, cap.cap_amount, cap.currency_code)}</span>
                <PriceCapEnd capId={cap.id} label={label} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
      )}
      {options.currency ? <PriceCapForm key={caps.length} categories={options.categories} currency={options.currency} /> : <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>}
    </div>
  );
}
