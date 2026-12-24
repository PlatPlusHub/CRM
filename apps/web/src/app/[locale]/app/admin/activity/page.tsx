import { ChevronLeft, ChevronRight, Download, History, Search } from "lucide-react";
import Form from "next/form";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, When } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getPathname, Link } from "@/i18n/navigation";
import { changeOf, isRecordKind, logFilter, RECORD_KINDS, reasonOf } from "@/lib/activity";
import { getLabels } from "@/lib/company-names";
import { getActivity, getEventTypes, listStaff } from "@/lib/crm";
import { compactQuery } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { featureLabel } from "@/lib/features";

const PATH = "/app/admin/activity";

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function ActivityPage({ params, searchParams }: PageProps<"/[locale]/app/admin/activity">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <ActivityLog params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/** The options of one filter, by name in the reader's alphabet. */
const byLabel = (options: { value: string; label: string }[], locale: string) => options.sort((a, b) => a.label.localeCompare(b.label, locale));

/** Every entry of the company's log, newest first, narrowed by person, event, kind of record and days. */
async function ActivityLog({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Search }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [query, keys, t] = await Promise.all([searchParams, getPermissionKeys(), getTranslations({ locale, namespace: "Activity" })]);
  const header = <PageHeader icon={History} title={t("title")} description={t("intro")} />;
  if (!keys.has("VIEW_AUDIT_LOG")) {
    return (
      <>
        {header}
        <Empty icon={History}>{t("noAccess")}</Empty>
      </>
    );
  }

  const filter = logFilter(query);
  const [{ rows, records, changes, older }, staff, events, crm, settings, permissions, format] = await Promise.all([
    getActivity(filter),
    listStaff(),
    getEventTypes(),
    getLabels(locale),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Permissions" }),
    getFormatter({ locale }),
  ]);
  const kept = compactQuery({ person: filter.person, event: filter.event, kind: filter.kind, from: filter.from, to: filter.to });
  const choices = [
    { name: "person", label: t("person"), any: t("anyone"), value: filter.person, options: staff.map((p) => ({ value: p.id, label: p.fullName })) },
    { name: "event", label: t("event"), any: t("anyEvent"), value: filter.event, options: events.map((code) => ({ value: code, label: codeLabel(crm, "event", code) ?? code })) },
    { name: "kind", label: t("record"), any: t("anyRecord"), value: filter.kind, options: Object.keys(RECORD_KINDS).map((kind) => ({ value: kind, label: t(`kind.${kind}`) })) },
  ];

  return (
    <>
      {header}
      <Form
        // A new filter starts from its own address, so the fields follow Clear and Back too.
        key={JSON.stringify(kept)}
        action={getPathname({ href: PATH, locale })}
        aria-label={t("filters")}
        data-print="hide"
        className="grid gap-3 surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        {choices.map(({ name, label, any, value, options }) => (
          <div key={name} className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor={name}>{label}</Label>
            <NativeSelect id={name} name={name} defaultValue={value ?? ""} className="w-full">
              <NativeSelectOption value="">{any}</NativeSelectOption>
              {byLabel(options, locale).map((o) => (
                <NativeSelectOption key={o.value} value={o.value}>
                  {o.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        ))}
        {(["from", "to"] as const).map((name) => (
          <div key={name} className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor={name}>{t(name)}</Label>
            <Input id={name} name={name} type="date" min="2000-01-01" max="2100-12-31" defaultValue={filter[name]} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2 sm:col-span-full">
          <Button type="submit">
            <Search aria-hidden />
            {t("show")}
          </Button>
          {Object.keys(kept).length ? (
            <Button asChild variant="ghost">
              <Link href={PATH}>{t("clear")}</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <a href={getPathname({ href: { pathname: "/app/export/activity", query: kept }, locale })} data-testid="export-csv">
              <Download aria-hidden />
              {t("export")}
            </a>
          </Button>
        </div>
      </Form>

      {rows.length ? (
        <ol aria-label={t("list")} className="flex flex-col surface">
          {rows.map((row) => {
            const record = records.get(row.entity_id ?? "");
            const name = record?.name && row.entity_type === "tenant_feature" ? featureLabel(permissions, record.name) : record?.name;
            const { from, to } = changeOf(row, { crm, log: t, settings });
            const reason = reasonOf(row, crm);
            return (
              <li
                key={row.seq}
                data-testid="activity-entry"
                data-event={row.event_type_code}
                data-seq={row.seq}
                className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{codeLabel(crm, "event", row.event_type_code)}</span>
                  <span className="text-xs text-muted-foreground">
                    <When value={row.created_at} format={format} />
                  </span>
                </div>
                <span className="min-w-0 break-words">
                  <span className="text-muted-foreground">{t(isRecordKind(row.entity_type) ? `kind.${row.entity_type}` : "otherRecord")}</span>
                  {name ? (
                    <>
                      {" · "}
                      {record?.href ? (
                        <Link href={record.href} className="font-medium underline-offset-4 hover:underline">
                          <bdi>{name}</bdi>
                        </Link>
                      ) : (
                        <bdi>{name}</bdi>
                      )}
                    </>
                  ) : null}
                </span>
                {from && to ? <span>{crm("transition", { from, to })}</span> : to || from ? <bdi>{to ?? from}</bdi> : null}
                {changes.get(row.seq)?.map(({ field, from, to }) => (
                  <span key={field} data-testid="activity-field" className="min-w-0 break-words">
                    {t.rich("fieldChange", {
                      field: t(`field.${field}`),
                      from: from ?? t("notSet"),
                      to: to ?? t("notSet"),
                      value: (text) => <bdi>{text}</bdi>,
                    })}
                  </span>
                ))}
                {reason ? <span className="break-words text-muted-foreground">{reason}</span> : null}
                <span className="text-xs text-muted-foreground">{row.actor_name ? crm("by", { name: row.actor_name }) : crm("system")}</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <Empty icon={History}>{t("none")}</Empty>
      )}

      {filter.before || older ? (
        <nav aria-label={t("pages")} data-print="hide" className="flex justify-between gap-2">
          {filter.before ? (
            <Button asChild variant="outline" size="sm">
              <Link href={{ pathname: PATH, query: kept }}>
                <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
                {t("newest")}
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {older ? (
            <Button asChild variant="outline" size="sm">
              <Link href={{ pathname: PATH, query: { ...kept, before: String(older) } }}>
                {t("older")}
                <ChevronRight aria-hidden className="rtl:-scale-x-100" />
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
