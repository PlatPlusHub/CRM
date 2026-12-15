import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SetPasswordForm } from "@/components/auth/recovery-forms";
import { Busy } from "@/components/crm/busy";
import { redirect } from "@/i18n/navigation";
import { getMfaState, getRecovery, requireUser } from "@/lib/dal";

/** A new password, for a session a recovery link opened within the hour and that has passed its TOTP step. */
export default function SetPasswordPage({ params }: PageProps<"/[locale]/set-password">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Suspense fallback={<main className="min-h-dvh bg-muted/40"><Busy className="min-h-dvh" /></main>}>
      <SetPassword locale={locale} />
    </Suspense>
  );
}

async function SetPassword({ locale }: { locale: string }) {
  await requireUser(locale);
  const recovery = await getRecovery();
  if (!recovery) return redirect({ href: "/app", locale });
  const { step } = await getMfaState();
  if (step !== "ok") redirect({ href: { pathname: "/mfa", query: { next: "set-password" } }, locale });
  const t = await getTranslations({ locale, namespace: "Recovery" });
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <SetPasswordForm minLength={recovery.minLength} />
    </AuthShell>
  );
}
