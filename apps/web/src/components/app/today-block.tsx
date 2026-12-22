import { getFormatter, getTranslations } from "next-intl/server";
import { AgendaBrief } from "@/components/crm/agenda-list";
import { Link } from "@/i18n/navigation";
import { getAgenda } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";

const SHOWN = 6;

/** What is due today, first entries only, with the way to the whole agenda. */
export async function TodayBlock({ locale }: { locale: string }) {
  const today = zonedDay(new Date().toISOString());
  const [entries, t, format] = await Promise.all([
    getAgenda({ from: today, to: today }),
    getTranslations({ locale, namespace: "Today" }),
    getFormatter({ locale }),
  ]);
  return (
    <section aria-labelledby="today-heading" data-testid="today" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="today-heading" className="text-base font-semibold">
          {t("title")}
        </h2>
        <Link href="/app/agenda" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          {entries.length > SHOWN ? t("all", { count: entries.length }) : t("open")}
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="surface px-4 py-3 text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <AgendaBrief locale={locale} format={format} entries={entries.slice(0, SHOWN)} />
      )}
    </section>
  );
}
