import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Busy } from "@/components/crm/busy";
import { AuthShell } from "@/components/auth/auth-shell";
import { ChallengeForm, EnrollForm } from "@/components/auth/totp-forms";
import { redirect } from "@/i18n/navigation";
import { getMfaState, requireUser } from "@/lib/dal";

export default function MfaPage({ params, searchParams }: PageProps<"/[locale]/mfa">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Suspense fallback={<main className="min-h-dvh bg-muted/40"><Busy className="min-h-dvh" /></main>}>
      <MfaStep locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

async function MfaStep({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser(locale);
  // Only one place may follow the TOTP step besides the app: an open redirect target would be a phishing aid.
  const next = (await searchParams).next === "set-password" ? "set-password" : undefined;
  const { step } = await getMfaState();
  if (step === "ok") redirect({ href: next ? "/set-password" : "/app", locale });
  const t = await getTranslations({ locale, namespace: "Mfa" });
  return step === "enroll" ? (
    <AuthShell title={t("enrollTitle")} description={t("enrollDescription")}>
      <EnrollForm next={next} />
    </AuthShell>
  ) : (
    <AuthShell title={t("challengeTitle")} description={t("challengeDescription")}>
      <ChallengeForm next={next} />
    </AuthShell>
  );
}
