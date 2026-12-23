import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { CompanyFeaturesForm, FeatureGroupForm, MemberFeaturesForm, NewGroupForm, RemoveGroupForm } from "@/components/crm/feature-forms";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm } from "@/components/crm/search-form";
import { Link } from "@/i18n/navigation";
import { getFeatures, listMemberFeatures, mayChangePermission, MEMBERS_PER_PAGE } from "@/lib/crm";
import { pageNumber, searchTerm } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { groupLabel } from "@/lib/features";

const PATH = "/app/admin/features";
type Search = Promise<Record<string, string | string[] | undefined>>;

/**
 * Who can use what: ticks for people side by side, the features the company uses at all, and the groups they are
 * listed in. For holders of MANAGE_PERMISSIONS; the database checks every change again.
 */
export default function FeaturesPage({ params, searchParams }: PageProps<"/[locale]/app/admin/features">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Features params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Features({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [search, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Features" })]);
  const header = <PageHeader icon={SlidersHorizontal} title={t("title")} description={t("intro")} />;
  if (!keys.has("MANAGE_PERMISSIONS"))
    return (
      <>
        {header}
        <Empty icon={SlidersHorizontal}>{t("noAccess")}</Empty>
      </>
    );
  const view = search.view === "company" || search.view === "groups" ? search.view : "members";
  return (
    <>
      {header}
      <FilterLinks
        label={t("view")}
        pathname={PATH}
        look="segmented"
        options={(["members", "company", "groups"] as const).map((key) => ({
          key,
          label: t(key),
          query: { view: key === "members" ? undefined : key },
          current: view === key,
        }))}
      />
      {view === "members" ? (
        <Members locale={locale} search={search} />
      ) : view === "company" ? (
        <Company locale={locale} />
      ) : (
        <Groups locale={locale} code={typeof search.group === "string" ? search.group : null} />
      )}
    </>
  );
}

async function Members({ locale, search }: { locale: string; search: Awaited<Search> }) {
  const q = searchTerm(search.q);
  const page = pageNumber(search.page);
  const [{ features, groups }, { members, total, mayGive }, t, crm] = await Promise.all([
    getFeatures(),
    listMemberFeatures({ page, q }),
    getTranslations({ locale, namespace: "Features" }),
    getTranslations({ locale, namespace: "Crm" }),
  ]);
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("membersIntro")}</p>
      <SearchForm locale={locale} pathname={PATH} q={q ?? ""} label={t("search")} placeholder={t("search")} submit={t("find")} clear={crm("clear")} />
      {members.length === 0 ? (
        <Empty icon={SlidersHorizontal}>{t("noMembers")}</Empty>
      ) : (
        <MemberFeaturesForm
          key={`${page}:${q ?? ""}`}
          members={members}
          features={features.map((f) => ({ ...f, mayChange: mayChangePermission({ ...f, companyOff: !f.isOn }, mayGive) }))}
          groups={groups}
        />
      )}
      <Pagination t={crm} pathname={PATH} query={{ q: q ?? undefined }} page={page} total={total} size={MEMBERS_PER_PAGE} />
    </>
  );
}

async function Company({ locale }: { locale: string }) {
  const [{ features, groups }, t] = await Promise.all([getFeatures(), getTranslations({ locale, namespace: "Features" })]);
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("companyIntro")}</p>
      <CompanyFeaturesForm features={features} groups={groups} />
    </>
  );
}

async function Groups({ locale, code }: { locale: string; code: string | null }) {
  const [{ features, groups }, t, m] = await Promise.all([getFeatures(), getTranslations({ locale, namespace: "Features" }), getTranslations({ locale })]);
  if (code !== null) {
    const group = groups.find((g) => g.code === code);
    if (!group) notFound();
    return (
      <>
        <BackLink href={`${PATH}?view=groups`}>{t("backToGroups")}</BackLink>
        <FeatureGroupForm key={group.code} group={group} features={features} groups={groups} />
        {group.isBuiltIn ? null : <RemoveGroupForm code={group.code} />}
      </>
    );
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("groupsIntro")}</p>
      <Surface>
        <ul className="divide-y">
          {groups.map((g) => (
            <li key={g.code}>
              <Link
                href={{ pathname: PATH, query: { view: "groups", group: g.code } }}
                data-group={g.code}
                className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1 font-medium">{groupLabel(groups, m, g.code)}</span>
                <span className="text-sm text-muted-foreground">{t("groupCount", { count: features.filter((f) => f.group === g.code).length })}</span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      </Surface>
      <NewGroupForm sortOrder={Math.min(1000, Math.max(0, ...groups.map((g) => g.sortOrder)) + 10)} />
    </>
  );
}
