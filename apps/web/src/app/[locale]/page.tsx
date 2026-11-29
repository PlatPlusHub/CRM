import { useTranslations } from "next-intl";
import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Home");
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-start gap-4 p-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p>{t("subtitle")}</p>
      <Link href="/" locale={locale === "ar" ? "en" : "ar"} className={buttonVariants()}>
        {t("switch")}
      </Link>
      <Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>
        {t("signIn")}
      </Link>
    </main>
  );
}
