import { PhoneIncoming } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, money, Section, When } from "@/components/crm/display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CampaignForm, CampaignMoves } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getMarketingOptions, listCampaigns, listConversions } from "@/lib/crm";
import { CAMPAIGN_MOVES } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/**
 * The Google Ads call-quality loop: the campaigns that bring calls, and the conversions recorded on leads (the quality
 * signal only, never the caller's identity). Campaign rows need VIEW_MARKETING_DASHBOARD and writes need
 * MANAGE_MARKETING_CAMPAIGN; the page offers controls by those keys, and the database decides every write.
 */
export default function MarketingPage({ params }: PageProps<"/[locale]/app/marketing">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Marketing");
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/app/leads/new?source=call">
            <PhoneIncoming aria-hidden />
            {t("logCall")}
          </Link>
        </Button>
      </div>
      <Suspense fallback={<Busy className="h-64 rounded-lg border bg-background" />}>
        <Marketing locale={locale} />
      </Suspense>
    </main>
  );
}

async function Marketing({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [options, t, format] = await Promise.all([getMarketingOptions(), getTranslations({ locale, namespace: "Marketing" }), getFormatter({ locale })]);
  if (!options.mayView) return <Empty>{t("noAccess")}</Empty>;
  const [campaigns, conversions] = await Promise.all([listCampaigns(), listConversions()]);
  const now = new Date();
  return (
    <>
      <Section id="campaigns" title={t("campaigns")}>
        {options.mayManage && options.platforms.length ? (
          <details className="group rounded-lg border bg-muted/30 p-3" open={campaigns.length === 0}>
            <summary className="cursor-pointer text-sm font-medium">{t("new")}</summary>
            <div className="mt-3">
              <CampaignForm key={now.toISOString()} since={now.toISOString()} platforms={options.platforms} />
            </div>
          </details>
        ) : null}
        <p role="status" className="text-sm text-muted-foreground">
          {t("count", { count: campaigns.length })}
        </p>
        {campaigns.length === 0 ? (
          <Empty>{t("empty")}</Empty>
        ) : (
          <ul aria-label={t("campaigns")} className="flex flex-col rounded-lg border bg-background">
            {campaigns.map((c) => (
              <li key={c.id} data-testid="campaign" className="flex flex-col gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-medium break-words">{c.campaign_name}</span>
                  <Badge variant={c.status_code === "active" ? "default" : c.status_code === "archived" ? "outline" : "secondary"} data-status={c.status_code}>
                    {codeLabel(t, "campaignStatus", c.status_code)}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span>{codeLabel(t, "platformCode", c.platform_code)}</span>
                  {c.external_campaign_id ? <Ltr>{c.external_campaign_id}</Ltr> : null}
                  {c.started_at ? (
                    <span>
                      {t("startedAt")}: <When value={c.started_at} format={format} />
                    </span>
                  ) : null}
                </div>
                {options.mayManage && CAMPAIGN_MOVES[c.status_code]?.length ? <CampaignMoves campaignId={c.id} from={c.status_code} name={c.campaign_name} /> : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="conversions" title={t("conversions")}>
        {conversions.length === 0 ? (
          <Empty>{t("conversionsEmpty")}</Empty>
        ) : (
          <ul aria-label={t("conversions")} className="flex flex-col rounded-lg border bg-background">
            {conversions.map((c) => (
              <li key={c.id} data-testid="conversion" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b px-4 py-3 text-sm last:border-b-0">
                <span className="font-medium">{codeLabel(t, "conversionType", c.conversion_event_type_code)}</span>
                {c.lead ? (
                  <Link href={`/app/leads/${c.lead_id}`} className="text-primary underline-offset-4 hover:underline">
                    {c.lead.title}
                  </Link>
                ) : null}
                <span className="text-muted-foreground">{c.campaign?.campaign_name ?? t("noCampaign")}</span>
                <span className="tabular-nums">{money(format, c.conversion_value, c.currency_code)}</span>
                <span className="text-xs text-muted-foreground">
                  <When value={c.conversion_at} format={format} /> · {codeLabel(t, "delivery", c.delivery ?? "none")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
