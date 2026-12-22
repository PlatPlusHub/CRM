import { UsersRound } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { SegmentForm } from "@/components/crm/segment-forms";
import { segmentCriteria } from "@/components/crm/segment-criteria";
import { Link } from "@/i18n/navigation";
import { getSegmentOptions, listSegments } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** The company's saved customer segments (feature 21) and the form for a new one. MANAGE_MARKETING_CAMPAIGN. */
export default function SegmentsPage({ params }: PageProps<"/[locale]/app/segments">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="marketing">
      <Suspense fallback={<Busy />}>
        <Segments locale={locale} />
      </Suspense>
    </Page>
  );
}

async function Segments({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [t, keys] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getPermissionKeys()]);
  const header = <PageHeader icon={UsersRound} title={t("title")} description={t("intro")} />;
  if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) {
    return (
      <>
        {header}
        <Empty icon={UsersRound}>{t("noKey")}</Empty>
      </>
    );
  }
  const [segments, options] = await Promise.all([listSegments(), getSegmentOptions(locale)]);
  const rows = await Promise.all(segments.map(async (segment) => ({ segment, criteria: await segmentCriteria(locale, segment) })));
  return (
    <>
      {header}
      <Disclosure title={t("new")} open={rows.length === 0}>
        <SegmentForm options={options} />
      </Disclosure>
      {rows.length === 0 ? (
        <Empty icon={UsersRound}>{t("empty")}</Empty>
      ) : (
        <ul className="flex flex-col surface" aria-label={t("title")}>
          {rows.map(({ segment, criteria }) => (
            <li key={segment.id} className="flex flex-col gap-1 border-b px-4 py-3 text-sm last:border-b-0" data-testid="segment-row">
              <Link href={`/app/segments/${segment.id}`} className="w-fit font-medium underline-offset-4 hover:text-mod hover:underline">
                {segment.name}
              </Link>
              <span className="text-muted-foreground">{criteria.length ? criteria.map(([label, value]) => `${label}: ${value}`).join(" · ") : t("everyone")}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
