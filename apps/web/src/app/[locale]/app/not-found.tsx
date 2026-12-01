import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

/** A record that does not exist and a record RLS hides look the same, so neither existence nor access leaks. */
export default function AppNotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-12 md:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      <Button asChild variant="outline">
        <Link href="/app">{t("back")}</Link>
      </Button>
    </main>
  );
}
