import { Bell, Building2, Contact, Gauge, KeyRound, Languages, ListChecks, LogOut, Package, Palette, Percent, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense, use } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { signOutEverywhere } from "@/app/actions/auth";
import { AppearanceChoice } from "@/components/app/appearance-choice";
import { codeLabel, Ltr, money } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyDetailsForm, CompanyForm, MinimumMarkupForm, OwnPhoneForm, PriceCapForm, SwitchOffList, RemindersForm, TripPackageForm } from "@/components/crm/settings-forms";
import { AccessList } from "@/components/crm/feature-forms";
import { getPathname } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getCompanyDetails, getCompanySettings, getMyAccess, getPackageOptions, getPriceCapOptions, getReminderChoices, listLogoImages, listPriceCaps, listTripPackages } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { activeRoleCodes, getMemberships, getMfaState, getPermissionKeys, getSession, getStaff, requireStaff } from "@/lib/dal";
import { cn } from "cn";

/**
 * The user's own settings: profile (read-only; an administrator changes it), language, appearance (theme and lighting),
 * the reminders they want, what they can use, two-step verification and signing out everywhere. With the settings key, the company's own
 * settings too.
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

async function Settings({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [keys, choices, session, staff, memberships, mfa, t, ta] = await Promise.all([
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
          <dt className="text-muted-foreground">{t("company")}</dt>
          <dd>{company ?? empty}</dd>
          <dt className="text-muted-foreground">{t("roles")}</dt>
          <dd className="flex flex-wrap gap-1" data-testid="settings-roles">
            {roles.length ? roles.map((code) => <Badge key={code} variant="secondary">{codeLabel(t, "role", code)}</Badge>) : empty}
          </dd>
        </dl>
        <div className="mt-4 border-t pt-4">
          <OwnPhoneForm phone={staff?.phone ?? ""} />
        </div>
      </Section>

      <Section id="language" icon={Languages} title={t("language")} description={t("languageHint")}>
        <LanguageChoice locale={locale} />
      </Section>

      <Section id="appearance" icon={Palette} title={ta("title")} description={ta("hint")}>
        <AppearanceChoice />
      </Section>

      <Section id="reminders" icon={Bell} title={t("reminders")} description={t("remindersHint")}>
        <RemindersForm choices={choices} />
      </Section>

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="company-details" icon={Contact} title={t("companyDetails")} description={t("companyDetailsHint")}>
          <CompanyIdentity />
        </Section>
      ) : null}

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="company" icon={Building2} title={t("companySettings")} description={t("companySettingsHint")}>
          <CompanySettings />
        </Section>
      ) : null}

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="price-caps" icon={Gauge} title={t("caps")} description={t("capsHint")} className="md:col-span-2">
          <PriceCaps locale={locale} />
        </Section>
      ) : null}

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="packages" icon={Package} title={t("packages")} description={t("packagesHint")} className="md:col-span-2">
          <TripPackages locale={locale} />
        </Section>
      ) : null}

      {keys.has("MANAGE_TENANT_SETTINGS") ? (
        <Section id="markup" icon={Percent} title={t("markup")} description={t("markupHint")}>
          <MinimumMarkup />
        </Section>
      ) : null}

      <Section id="access" icon={ListChecks} title={t("access")} description={t("accessHint")} className="md:col-span-2">
        <MyAccess mayReadFeatures={keys.has("MANAGE_PERMISSIONS")} />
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

/** The company's settings, read only for staff who may change them. A stored logo no longer in the list can be kept. */
async function CompanySettings() {
  const [{ logoPath, licenceNumber, expiryDays, paymentDays, quotationDays }, images] = await Promise.all([getCompanySettings(), listLogoImages()]);
  const chosen = images.find((image) => image.path === logoPath)?.id;
  return <CompanyForm values={{ expiryDays, paymentDays, quotationDays, licenceNumber: licenceNumber ?? "", logo: chosen ?? (logoPath ? "current" : "") }} logos={images.map(({ id, title }) => ({ id, title }))} />;
}

async function CompanyIdentity() {
  const { name, legalName, phone, email } = await getCompanyDetails();
  return <CompanyDetailsForm values={{ companyName: name, legalName, companyPhone: phone, companyEmail: email }} />;
}

async function MinimumMarkup() {
  return <MinimumMarkupForm percent={(await getCompanySettings()).minimumMarkup} />;
}

/** Everything the reader can and cannot use, and why: the count first, the list on demand. */
async function MyAccess({ mayReadFeatures }: { mayReadFeatures: boolean }) {
  const [{ permissions, groups }, t] = await Promise.all([getMyAccess(mayReadFeatures), getTranslations("Settings")]);
  return (
    <Disclosure title={t("accessCount", { usable: permissions.filter((p) => p.effective).length, all: permissions.length })}>
      <AccessList permissions={permissions} groups={groups} />
    </Disclosure>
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

/** The trip packages, each opening into its own form, then the form for a new one in the company's currency. */
async function TripPackages({ locale }: { locale: string }) {
  const [packages, options, t, format] = await Promise.all([
    listTripPackages(),
    getPackageOptions(),
    getTranslations({ locale, namespace: "Settings" }),
    getFormatter({ locale }),
  ]);
  return (
    <div className="flex flex-col gap-3">
      {packages.length === 0 ? <p className="text-sm text-muted-foreground">{t("packagesNone")}</p> : null}
      {packages.map((pack) => (
        <Disclosure
          key={pack.id}
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>{pack.name}</span>
              <span className="text-muted-foreground">{t("packageFacts", { nights: pack.nights, price: money(format, pack.price, pack.currency_code) ?? "" })}</span>
              {pack.is_active ? null : <Badge variant="secondary">{t("packageRetired")}</Badge>}
            </span>
          }
        >
          <TripPackageForm
            pack={{
              id: pack.id,
              name: pack.name,
              nights: pack.nights,
              active: pack.is_active,
              seen: pack.updated_at,
              lines: pack.trip_package_lines.map((row) => ({
                service: row.service_type_code,
                category: row.program_category_code ?? "",
                description: row.description ?? "",
                price: String(row.price_per_person),
              })),
            }}
            services={options.services}
            categories={options.categories}
            currency={pack.currency_code}
            resetKey={pack.updated_at}
          />
        </Disclosure>
      ))}
      {options.currency ? (
        <Disclosure title={t("packageAdd")}>
          <TripPackageForm services={options.services} categories={options.categories} currency={options.currency} resetKey={String(packages.length)} />
        </Disclosure>
      ) : (
        <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>
      )}
    </div>
  );
}

/** The price caps in use, each with its switch, then the form for a new one in the company's currency. */
async function PriceCaps({ locale }: { locale: string }) {
  const [caps, options, t, crm, format] = await Promise.all([
    listPriceCaps(),
    getPriceCapOptions(),
    getTranslations({ locale, namespace: "Settings" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const today = zonedDay(new Date().toISOString());
  return (
    <div className="flex flex-col gap-6">
      <SwitchOffList
        kind="cap"
        rows={caps.map((cap) => {
          const label = [codeLabel(crm, "serviceType", cap.service_type_code), codeLabel(crm, "pilgrimageCategory", cap.program_category_code), cap.season_label].filter(Boolean).join(" · ");
          return {
            id: cap.id,
            label,
            content: (
              <>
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
              </>
            ),
          };
        })}
      />
      {options.currency ? <PriceCapForm categories={options.categories} currency={options.currency} /> : <p className="text-sm text-muted-foreground">{t("capNoCurrency")}</p>}
    </div>
  );
}
