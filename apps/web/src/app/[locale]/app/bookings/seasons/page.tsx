import { MoonStar, Plane } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { SeasonPlacesForm, SwitchOffList } from "@/components/crm/settings-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getPriceCapOptions, listSeasonPlaces } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/**
 * The Hajj and Umrah places the company has in a season, beside what its bookings use (pilgrimage_season_board). It informs
 * whoever may quote a trip and never stops a booking; whoever manages the company's settings also types the numbers.
 */
export default function SeasonsPage({ params }: PageProps<"/[locale]/app/bookings/seasons">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Seasons");
  return (
    <Page accent="bookings">
      <PageHeader
        icon={MoonStar}
        title={t("title")}
        description={t("intro")}
        actions={
          <Button asChild variant="outline">
            <Link href="/app/bookings">
              <Plane aria-hidden />
              {t("bookings")}
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Busy />}>
        <Seasons locale={locale} />
      </Suspense>
    </Page>
  );
}

async function Seasons({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [t, crm, format, keys] = await Promise.all([
    getTranslations({ locale, namespace: "Seasons" }),
    getLabels(locale),
    getFormatter({ locale }),
    getPermissionKeys(),
  ]);
  if (!keys.has("CREATE_QUOTATION")) return <Empty icon={MoonStar}>{t("noKey")}</Empty>;
  const manages = keys.has("MANAGE_TENANT_SETTINGS");
  const [seasons, options] = await Promise.all([listSeasonPlaces(), manages ? getPriceCapOptions() : null]);
  const today = zonedDay(new Date().toISOString());
  const rows = seasons.map((season) => {
    const label = [
      codeLabel(crm, "serviceType", season.service_type_code),
      season.program_category_code ? codeLabel(crm, "pilgrimageCategory", season.program_category_code) : t("allCategories"),
      season.season_label,
    ].join(" · ");
    const used = season.confirmed + season.arranging;
    const left = season.places - used;
    const over = left < 0;
    const ended = season.departs_to < today;
    const figures = [
      ["places", format.number(season.places)],
      ["confirmed", format.number(season.confirmed)],
      ["arranging", format.number(season.arranging)],
      ["left", over ? t("over", { count: -left }) : format.number(left)],
    ] as const;
    return {
      id: season.id,
      label,
      content: (
        <div className="flex min-w-60 flex-1 flex-col gap-2 text-sm">
          <div>
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {label}
              {ended ? <Badge variant="secondary">{t("ended")}</Badge> : null}
            </p>
            <p className="text-muted-foreground">
              <Day value={season.departs_from} format={format} /> – <Day value={season.departs_to} format={format} /> · {season.source_reference}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {figures.map(([key, value]) => (
              <div key={key} className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                <dd className={key === "left" && over ? "font-semibold text-destructive" : "font-semibold tabular-nums"} data-testid={`season-${key}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {season.unnamed ? <p className="text-muted-foreground">{t("unnamed", { count: season.unnamed })}</p> : null}
          {season.undated && !ended ? <p className="text-muted-foreground">{t("undated", { count: season.undated })}</p> : null}
        </div>
      ),
    };
  });
  return (
    <>
      <div className="surface p-4">
        <SwitchOffList kind="places" rows={rows} mayEnd={manages} />
      </div>
      {options ? (
        <section className="flex flex-col gap-4 surface p-4">
          <h2 className="text-lg font-semibold">{t("add")}</h2>
          <SeasonPlacesForm categories={options.categories} />
        </section>
      ) : null}
    </>
  );
}
