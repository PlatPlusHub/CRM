import { LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import { Backdrop, BrandMark } from "@/components/app/brand";
import { LocaleSwitch } from "@/components/app/locale-switch";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Home");
  return (
    <main className="relative flex min-h-dvh flex-col bg-muted/40">
      <Backdrop />
      <div className="relative flex justify-end px-4 py-3 sm:px-6">
        <LocaleSwitch />
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 px-4 pb-16 text-center">
        <BrandMark className="size-14 rounded-2xl text-2xl shadow-lg" />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button asChild size="lg">
          <Link href="/sign-in">
            <LogIn aria-hidden className="rtl:-scale-x-100" />
            {t("signIn")}
          </Link>
        </Button>
      </div>
    </main>
  );
}
