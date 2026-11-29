import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("SignIn");
  return (
    <AuthShell title={t("title")} description={t("description")}>
      <SignInForm />
    </AuthShell>
  );
}
