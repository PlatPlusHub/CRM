import { ChevronLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { codeLabel, Empty, Facts, Ltr, money, PageTitle, PriorityBadge, Section, StatusBadge, When } from "@/components/crm/display";
import { Timeline } from "@/components/crm/timeline";
import { InteractionForm } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getInteractionTypes, getLead, getTenantCurrency } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One lead: its facts, the interactions logged on it and its timeline, all as RLS returns them. */
export default function LeadPage({ params }: PageProps<"/[locale]/app/leads/[id]">) {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <Suspense fallback={<div className="h-64 rounded-lg border bg-background" aria-busy="true" />}>
        <Lead params={params} />
      </Suspense>
    </main>
  );
}

async function Lead({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, currency, types, t, format] = await Promise.all([
    getLead(id),
    getTenantCurrency(),
    getInteractionTypes(),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  // After the dynamic reads, so each render of the lead (including the one after a logged interaction) is a new key.
  const idempotencyKey = crypto.randomUUID();
  const { lead, interactions, timeline, actors } = data;
  const phone = lead.customer?.primary_phone ?? lead.customer_phone_snapshot;
  return (
    <>
      <PageTitle
        title={lead.title}
        meta={
          <>
            <StatusBadge t={t} code={lead.lead_status_code} />
            <PriorityBadge t={t} code={lead.priority_code} />
            <span>{codeLabel(t, "serviceType", lead.requested_service_type_code)}</span>
          </>
        }
      >
        <Link href="/app/leads" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t("leads")}
        </Link>
      </PageTitle>

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [
              t("customer"),
              lead.customer ? (
                <Link key="customer" href={`/app/customers/${lead.customer.id}`} className="text-primary underline-offset-4 hover:underline">
                  {lead.customer.full_name}
                </Link>
              ) : (
                lead.customer_name_snapshot
              ),
            ],
            [t("phone"), phone ? <Ltr key="phone">{phone}</Ltr> : null],
            [t("assignee"), lead.assignee?.full_name ?? t("unassigned")],
            [t("department"), lead.department?.name],
            [t("branch"), lead.branch?.name],
            [t("source"), codeLabel(t, "leadSource", lead.lead_source_code)],
            [t("expectedValue"), money(format, lead.expected_value, currency)],
            [t("followUp"), <When key="follow" value={lead.next_follow_up_at} format={format} />],
            [t("lastContact"), <When key="contact" value={lead.last_contact_at} format={format} fallback={t("never")} />],
            [t("created"), <When key="created" value={lead.created_at} format={format} />],
            ...(lead.closed_at
              ? ([
                  [t("closed"), <When key="closed" value={lead.closed_at} format={format} />],
                  [t("closureReasonLabel"), codeLabel(t, "closureReason", lead.closure_reason_code)],
                ] as [string, React.ReactNode][])
              : []),
          ]}
        />
      </Section>

      <Section id="interactions" title={t("interactions")}>
        <InteractionForm key={idempotencyKey} idempotencyKey={idempotencyKey} leadId={lead.id} types={types} />
        {interactions.length === 0 ? (
          <Empty>{t("noInteractions")}</Empty>
        ) : (
          <ul className="flex flex-col rounded-lg border bg-background">
            {interactions.map((i) => (
              <li key={i.id} data-testid="interaction" className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{codeLabel(t, "interactionType", i.interaction_type_code)}</span>
                  <span className="text-xs text-muted-foreground">
                    <When value={i.interaction_at} format={format} />
                  </span>
                </div>
                {i.summary ? <p className="whitespace-pre-line break-words">{i.summary}</p> : null}
                <span className="text-xs text-muted-foreground">{i.user?.full_name ? t("by", { name: i.user.full_name }) : t("system")}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="timeline" title={t("timeline")}>
        <Timeline t={t} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
