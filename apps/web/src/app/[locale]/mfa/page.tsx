import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Busy } from "@/components/crm/busy";
import { AuthShell } from "@/components/auth/auth-shell";
import { ChallengeForm, EnrollForm } from "@/components/auth/totp-forms";
import { redirect } from "@/i18n/navigation";
import { getMfaState, requireUser } from "@/lib/dal";

export default function MfaPage({ params }: PageProps<"/[locale]/mfa">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Suspense fallback={<main className="min-h-dvh bg-muted/40"><Busy className="min-h-dvh" /></main>}>
      <MfaStep locale={locale} />
    </Suspense>
  );
}

async function MfaStep({ locale }: { locale: string }) {
  await requireUser(locale);
  const { step } = await getMfaState();
  if (step === "ok") redirect({ href: "/app", locale });
  const t = await getTranslations({ locale, namespace: "Mfa" });
  return step === "enroll" ? (
    <AuthShell title={t("enrollTitle")} description={t("enrollDescription")}>
      <EnrollForm />
    </AuthShell>
  ) : (
    <AuthShell title={t("challengeTitle")} description={t("challengeDescription")}>
      <ChallengeForm />
    </AuthShell>
  );
}
