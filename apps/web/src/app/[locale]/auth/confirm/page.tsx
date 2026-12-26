import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ConfirmRecoveryForm } from "@/components/auth/recovery-forms";
import { Busy } from "@/components/crm/busy";
import { redirect } from "@/i18n/navigation";
import { isEmailLink } from "@/lib/mfa";

/** Where the password-reset and invitation emails land (supabase/templates): one button opens the session they carry. */
export default function ConfirmPage({ params, searchParams }: PageProps<"/[locale]/auth/confirm">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Suspense fallback={<main className="min-h-dvh bg-muted/40"><Busy className="min-h-dvh" /></main>}>
      <Confirm locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

async function Confirm({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const tokenHash = typeof query.token_hash === "string" ? query.token_hash : "";
  const type = isEmailLink(query.type) ? query.type : null;
  if (!tokenHash || !type) return redirect({ href: { pathname: "/sign-in", query: { link: "expired" } }, locale });
  const t = await getTranslations({ locale, namespace: "Recovery" });
  return (
    <AuthShell
      title={type === "invite" ? t("inviteTitle") : t("confirmTitle")}
      description={type === "invite" ? t("inviteDescription") : t("confirmDescription")}
    >
      <ConfirmRecoveryForm tokenHash={tokenHash} type={type} />
    </AuthShell>
  );
}
