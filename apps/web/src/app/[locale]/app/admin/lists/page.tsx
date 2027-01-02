import { ChevronRight, ListChecks } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { type Choice, ListValueForm } from "@/components/crm/list-forms";
import { Link } from "@/i18n/navigation";
import { getLists } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { COMPANY_LISTS, type CompanyList, isCompanyList } from "@/lib/labels";

const PATH = "/app/admin/lists";
type Search = Promise<Record<string, string | string[] | undefined>>;

/**
 * The lists a company words itself: names, order, its own choices and what is offered. For holders of
 * MANAGE_TENANT_SETTINGS; the database checks every change again.
 */
export default function ListsPage({ params, searchParams }: PageProps<"/[locale]/app/admin/lists">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Lists params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Lists({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [{ list }, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Lists" })]);
  if (!keys.has("MANAGE_TENANT_SETTINGS")) {
    return (
      <>
        <PageHeader icon={ListChecks} title={t("title")} description={t("intro")} />
        <Empty icon={ListChecks}>{t("noAccess")}</Empty>
      </>
    );
  }
  if (list === undefined) return <AllLists locale={locale} />;
  if (typeof list !== "string" || !isCompanyList(list)) notFound();
  return <OneList locale={locale} list={list} />;
}

async function AllLists({ locale }: { locale: string }) {
  const [values, t] = await Promise.all([getLists(), getTranslations({ locale, namespace: "Lists" })]);
  return (
    <>
      <PageHeader icon={ListChecks} title={t("title")} description={t("intro")} />
      <Surface>
        <ul className="divide-y">
          {(Object.keys(COMPANY_LISTS) as CompanyList[]).filter((code) => values.some((v) => v.list === code)).map((code) => (
            <li key={code}>
              <Link
                href={{ pathname: PATH, query: { list: code } }}
                data-list={code}
                className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1 font-medium">{t(`list.${code}`)}</span>
                <span className="text-sm text-muted-foreground">{t("inUse", { count: values.filter((v) => v.list === code && v.isActive).length })}</span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      </Surface>
    </>
  );
}

async function OneList({ locale, list }: { locale: string; list: CompanyList }) {
  // The plain translator, not the company's names: the form has to know which name is the translation.
  const [all, t, crm] = await Promise.all([getLists(), getTranslations({ locale, namespace: "Lists" }), getTranslations({ locale, namespace: "Crm" })]);
  const values = all.filter((v) => v.list === list);
  if (values.length === 0) notFound();
  const choices = values.map((v): Choice => {
    const key = `${COMPANY_LISTS[list]}.${v.code}` as Parameters<typeof crm.has>[0];
    const translated = v.original === null ? null : crm.has(key) ? crm(key as Parameters<typeof crm>[0]) : v.original;
    const isRenamed = v.original !== null && v.label !== v.original;
    return {
      code: v.code,
      name: isRenamed || translated === null ? v.label : translated,
      label: v.label,
      original: v.original,
      renamedFrom: isRenamed ? translated : null,
      sortOrder: v.sortOrder,
      isActive: v.isActive,
    };
  });
  return (
    <>
      <BackLink href={PATH}>{t("back")}</BackLink>
      <PageHeader icon={ListChecks} title={t(`list.${list}`)} description={t("hint")} />
      <Surface>
        <ul className="divide-y">
          {choices.map((choice) => (
            <li key={choice.code}>
              <ListValueForm list={list} choice={choice} />
            </li>
          ))}
        </ul>
      </Surface>
      <Surface>
        <h2 className="px-4 pt-4 font-semibold">{t("new")}</h2>
        <ListValueForm list={list} nextPosition={Math.min(10000, Math.max(0, ...values.map((v) => v.sortOrder)) + 10)} />
      </Surface>
    </>
  );
}
