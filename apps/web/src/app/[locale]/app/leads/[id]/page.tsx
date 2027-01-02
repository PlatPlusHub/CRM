import { Inbox } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Facts, Ltr, money, PriorityBadge, Section, StatusBadge, When } from "@/components/crm/display";
import { RecordBookings } from "@/components/crm/booking-list";
import { RecordQuotations } from "@/components/crm/quotation-list";
import { RecordTasks } from "@/components/crm/task-list";
import { Timeline } from "@/components/crm/timeline";
import { AssignForm, CloseForm, ConversionForm, ConvertForm, InteractionForm, MoveForm, Tags } from "@/components/crm/write-forms";
import { WhatsApp } from "@/components/crm/whatsapp";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getInteractionTypes, getLead, getLeadAssignments, getLeadControls, getMarketingOptions, getTenantCurrency, listConversions } from "@/lib/crm";
import { isFinished, LEAD_MOVES } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { customerPhones } from "@/lib/whatsapp";

/** Lead states app.lead_booking_readiness refuses to book from (an archived lead has no page). */
const UNBOOKABLE_LEAD = new Set(["lost", "spam", "duplicate"]);

/**
 * One lead: its facts, its tags, its work (readiness, origin and the moves this user may make), the interactions logged
 * on it and its timeline, all as RLS returns them.
 */
export default function LeadPage({ params }: PageProps<"/[locale]/app/leads/[id]">) {
  return (
    <Page accent="leads">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Lead params={params} />
      </Suspense>
    </Page>
  );
}

async function Lead({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, currency, types, marketing, t, format] = await Promise.all([
    getLead(id),
    getTenantCurrency(),
    getInteractionTypes(),
    getMarketingOptions(),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const showMarketing = marketing.mayView || marketing.mayManage;
  const [controls, history, conversions, m] = await Promise.all([
    getLeadControls(data.lead),
    getLeadAssignments(data.lead.id),
    showMarketing ? listConversions(data.lead.id) : [],
    getTranslations({ locale, namespace: "Marketing" }),
  ]);
  // After the dynamic reads, so each render of the lead (including the one after a logged interaction) is a new key.
  const idempotencyKey = crypto.randomUUID();
  const { lead, interactions, timeline, actors, tags, tagCodes } = data;
  // The database takes tags and interactions from the lead's handler or a holder of ASSIGN_LEAD.
  const mayWork = controls.isHandler || controls.mayAssign;
  const own = lead.customer ? customerPhones(lead.customer) : null;
  const phone = own?.phone ?? lead.customer_phone_snapshot;
  return (
    <>
      <PageHeader
        icon={Inbox}
        title={lead.title}
        description={
          <>
            <StatusBadge t={t} code={lead.lead_status_code} />
            <PriorityBadge t={t} code={lead.priority_code} />
            <span>{codeLabel(t, "serviceType", lead.requested_service_type_code)}</span>
          </>
        }
        actions={
          <WhatsApp
            locale={locale}
            phone={own?.chat ?? phone}
            messages={(["hello", "followUp"] as const).map((key) => [key, { name: lead.customer?.full_name ?? lead.customer_name_snapshot ?? "" }] as const)}
          />
        }
      >
        <BackLink href="/app/leads">{t("leads")}</BackLink>
      </PageHeader>

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [
              t("customer"),
              lead.customer ? (
                <Link key="customer" href={`/app/customers/${lead.customer.id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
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
            [t("followUp"), <When key="follow" value={lead.follow_up_due_at} format={format} />],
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

      <Section id="tags" title={t("tags")}>
        <Tags key={idempotencyKey} on="lead" id={lead.id} tags={tags} codes={tagCodes} mayChange={mayWork} />
      </Section>

      <Section id="work" title={t("work.title")}>
        <Work lead={lead} controls={controls} history={history} t={t} format={format} />
      </Section>

      <Section id="interactions" title={t("interactions")}>
        {mayWork ? (
          <InteractionForm key={idempotencyKey} idempotencyKey={idempotencyKey} leadId={lead.id} types={types} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("interactionsBy")}</p>
        )}
        {interactions.length === 0 ? (
          <Empty>{t("noInteractions")}</Empty>
        ) : (
          <ul className="flex flex-col surface">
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

      {showMarketing ? (
        <Section id="marketing" title={m("recordTitle")}>
          {marketing.mayManage && marketing.conversionTypes.length ? (
            <ConversionForm key={idempotencyKey} leadId={lead.id} since={new Date().toISOString()} options={marketing} clickLinked={!!lead.attribution_click_id} />
          ) : null}
          {conversions.length === 0 ? (
            <Empty>{m("conversionsEmpty")}</Empty>
          ) : (
            <ul aria-label={m("recorded")} className="flex flex-col surface">
              {conversions.map((c) => (
                <li key={c.id} data-testid="conversion" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b px-4 py-3 text-sm last:border-b-0">
                  <span className="font-medium">{codeLabel(m, "conversionType", c.conversion_event_type_code)}</span>
                  <span className="text-muted-foreground">{c.campaign?.campaign_name ?? m("noCampaign")}</span>
                  <span className="tabular-nums">{money(format, c.conversion_value, c.currency_code)}</span>
                  <span className="text-xs text-muted-foreground">
                    <When value={c.conversion_at} format={format} /> · {codeLabel(m, "delivery", c.delivery ?? "none")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      ) : null}

      <RecordQuotations locale={locale} format={format} type="lead" id={lead.id} customerId={lead.customer?.id ?? null} />
      <RecordBookings
        locale={locale}
        format={format}
        type="lead"
        id={lead.id}
        newQuery={lead.customer && !UNBOOKABLE_LEAD.has(lead.lead_status_code) ? { customer: lead.customer.id, lead: lead.id } : null}
      />
      <RecordTasks t={t} format={format} type="lead" id={lead.id} />

      <Section id="timeline" title={t("timeline")}>
        <Timeline t={t} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}

type LeadData = NonNullable<Awaited<ReturnType<typeof getLead>>>["lead"];
type Controls = Awaited<ReturnType<typeof getLeadControls>>;
type History = Awaited<ReturnType<typeof getLeadAssignments>>;
type T = Awaited<ReturnType<typeof getTranslations<"Crm">>>;
type Format = Awaited<ReturnType<typeof getFormatter>>;

/**
 * What can happen to the lead next. Each control shows only where the database would accept it from this user (the
 * same permission keys and transition table the functions check), so the page offers no move the database refuses;
 * the database still decides every move.
 */
function Work({ lead, controls, history, t, format }: { lead: LeadData; controls: Controls; history: History; t: T; format: Format }) {
  const status = lead.lead_status_code;
  const open = !isFinished(status);
  const moves = LEAD_MOVES[status];
  const mayMove = controls.isHandler || controls.mayAssign;
  const forward = open && mayMove ? (moves?.forward ?? []) : [];
  const closeTargets = open && controls.mayClose ? (moves?.close ?? []) : [];
  const canAssign = open && status === "new" && !lead.assigned_user_id && controls.mayAssign;
  const canReassign = open && !!lead.assigned_user_id && controls.mayReassign;
  const canConvert = status === "won" && mayMove;
  const contactHint = status === "assigned" && controls.isHandler;
  const nothing = !forward.length && !closeTargets.length && !canAssign && !canReassign && !canConvert && !contactHint;
  const { readiness, origin } = controls;
  return (
    <>
      <Facts
        items={[
          [t("work.readiness"), readiness ? <span key="ready" data-readiness={readiness.reason_code}>{codeLabel(t, "work.ready", readiness.reason_code)}</span> : null],
          [t("work.firstHandler"), origin ? (origin.name ?? t("system")) : t("unassigned")],
          [t("work.firstAssigned"), origin ? <When key="first" value={origin.at} format={format} /> : null],
          [t("work.assignments"), origin ? format.number(origin.count) : format.number(0)],
        ]}
      />
      {contactHint ? <p className="text-sm text-muted-foreground">{t("work.contactHint")}</p> : null}
      {forward.length ? (
        <div className="flex flex-wrap gap-3">
          {forward.map((to) => (
            <MoveForm key={`${status}-${to}`} leadId={lead.id} from={status} to={to} />
          ))}
        </div>
      ) : null}
      {canConvert ? (
        lead.customer ? (
          <ConvertForm leadId={lead.id} customer={lead.customer.full_name} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("work.needsCustomer")}</p>
        )
      ) : null}
      {canAssign || canReassign ? (
        <AssignForm key={`${status}-${lead.assigned_user_id ?? "none"}`} leadId={lead.id} current={lead.assigned_user_id} assignees={controls.assignees} />
      ) : null}
      {closeTargets.length ? <CloseForm key={status} leadId={lead.id} from={status} targets={closeTargets} reasons={controls.closureReasons} /> : null}
      {nothing ? <Empty>{open ? t("work.nothing") : t("work.finished")}</Empty> : null}
      {history.length ? <AssignmentHistory history={history} t={t} format={format} /> : null}
    </>
  );
}

/** Who has held the lead, newest first: each hand-over with who made it, why, and whether it still stands. */
function AssignmentHistory({ history, t, format }: { history: History; t: T; format: Format }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{t("work.history")}</h3>
      <ul aria-label={t("work.history")} className="flex flex-col surface">
        {history.map((a) => (
          <li key={a.id} data-testid="assignment" data-current={a.is_current} className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{a.assignee ?? t("system")}</span>
              <span className="text-xs text-muted-foreground">
                <When value={a.assigned_at} format={format} />
                {" · "}
                {a.is_current ? t("work.current") : t("work.ended")}
              </span>
            </div>
            {a.assignment_reason ? <p className="whitespace-pre-line break-words">{a.assignment_reason}</p> : null}
            <span className="text-xs text-muted-foreground">{a.by ? t("by", { name: a.by }) : t("system")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
