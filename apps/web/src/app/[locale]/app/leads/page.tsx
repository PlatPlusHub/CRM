import { Filter, PhoneIncoming, Plus } from "lucide-react";
import Form from "next/form";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { LeadTable } from "@/components/crm/lead-table";
import { DistributeForm } from "@/components/crm/write-forms";
import { Pagination } from "@/components/crm/pagination";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { getPathname, Link } from "@/i18n/navigation";
import { listLeads } from "@/lib/crm";
import { CLOSED_STATUSES, OPEN_STATUSES, pageNumber, PRIORITIES, priorityFilter, statusView } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

export default function LeadsPage({ params, searchParams }: PageProps<"/[locale]/app/leads">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Crm");
  const m = useTranslations("Marketing");
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t("leads")}</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/app/leads/new?source=call">
              <PhoneIncoming aria-hidden />
              {m("logCall")}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/app/leads/new">
              <Plus aria-hidden />
              {t("newLead")}
            </Link>
          </Button>
        </div>
      </div>
      <Suspense fallback={<Busy />}>
        <Leads locale={locale} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Leads({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = statusView(query.status);
  const priority = priorityFilter(query.priority);
  const page = pageNumber(query.page);
  const [{ rows, total }, keys, t, format] = await Promise.all([
    listLeads({ status, priority, page }),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/leads";
  // Round-robin offers only what assign_lead_round_robin takes: a new lead nobody holds yet, to an ASSIGN_LEAD holder.
  const waiting = keys.has("ASSIGN_LEAD") ? rows.filter((r) => r.lead_status_code === "new" && !r.assigned_user_id).map((r) => ({ id: r.id, title: r.title })) : [];
  return (
    <>
      <Form action={getPathname({ href: pathname, locale })} aria-label={t("filters")} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">{t("statusFilter")}</Label>
          <NativeSelect id="status" name="status" defaultValue={status}>
            <NativeSelectOption value="open">{t("view.open")}</NativeSelectOption>
            <NativeSelectOption value="closed">{t("view.closed")}</NativeSelectOption>
            <NativeSelectOption value="all">{t("view.all")}</NativeSelectOption>
            <NativeSelectOptGroup label={t("view.open")}>
              {OPEN_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {codeLabel(t, "leadStatus", s)}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
            <NativeSelectOptGroup label={t("view.closed")}>
              {CLOSED_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {codeLabel(t, "leadStatus", s)}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priority">{t("priorityFilter")}</Label>
          <NativeSelect id="priority" name="priority" defaultValue={priority ?? ""}>
            <NativeSelectOption value="">{t("anyPriority")}</NativeSelectOption>
            {PRIORITIES.map((p) => (
              <NativeSelectOption key={p} value={p}>
                {codeLabel(t, "priorityCode", p)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" variant="outline">
          <Filter aria-hidden />
          {t("apply")}
        </Button>
      </Form>
      <p className="text-sm text-muted-foreground" role="status">
        {t("leadsCount", { count: total })}
      </p>
      {waiting.length ? <DistributeForm key={waiting.map((w) => w.id).join()} leads={waiting} /> : null}
      {rows.length === 0 ? <Empty>{t("noLeads")}</Empty> : <LeadTable t={t} format={format} rows={rows} showCustomer />}
      <Pagination t={t} pathname={pathname} query={{ status: status === "open" ? undefined : status, priority: priority ?? undefined }} page={page} total={total} />
    </>
  );
}
