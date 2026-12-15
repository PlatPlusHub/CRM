import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function SignInPage({ params, searchParams }: PageProps<"/[locale]/sign-in">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("SignIn");
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <Suspense fallback={null}>
        <RecoveryNotice locale={locale} searchParams={searchParams} />
      </Suspense>
      <SignInForm />
    </AuthShell>
  );
}

/** What a password-reset round trip ends with: a spent or stale link, or a changed password. */
async function RecoveryNotice({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const expired = query.link === "expired";
  if (!expired && query.password !== "changed") return null;
  const t = await getTranslations({ locale, namespace: "Recovery" });
  return (
    <Alert variant={expired ? "destructive" : "default"} className="mb-4" role="status">
      <AlertDescription>{expired ? t("linkExpired") : t("passwordChanged")}</AlertDescription>
    </Alert>
  );
}
