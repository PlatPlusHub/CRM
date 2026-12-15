import { MessagesSquare } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ConversationMoves, MessageComposer } from "@/components/crm/desk-forms";
import { codeLabel, DeskStatusBadge, Empty, Facts, Section, When } from "@/components/crm/display";
import { Timeline } from "@/components/crm/timeline";
import { Link } from "@/i18n/navigation";
import { getConversation, getDeskOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One conversation: its customer and channel, the thread oldest first with a composer, the moves this caller may make and its history. */
export default function ConversationPage({ params }: PageProps<"/[locale]/app/conversations/[id]">) {
  return (
    <Page accent="service">
      <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
        <Conversation params={params} />
      </Suspense>
    </Page>
  );
}

async function Conversation({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, t, crm, format] = await Promise.all([
    getConversation(id),
    getDeskOptions(),
    getTranslations({ locale, namespace: "Conversations" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { conversation, messages, timeline, actors } = data;
  // After the dynamic reads, so each render (including the one after a message) gives the composer a new start.
  const since = new Date().toISOString();
  const status = conversation.conversation_status_code;
  const channel = codeLabel(crm, "channel", conversation.channel_code);
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  return (
    <>
      <PageHeader
        icon={MessagesSquare}
        title={conversation.customer ? `${conversation.customer.full_name} · ${channel}` : `${t("noCustomer")} · ${channel}`}
        description={<DeskStatusBadge t={crm} group="conversationStatus" code={status} />}
      >
        <BackLink href="/app/conversations">{t("title")}</BackLink>
      </PageHeader>

      <ConversationMoves key={status} id={conversation.id} from={status} keys={[...options.keys]} />

      <Section id="thread" title={t("thread")}>
        {messages.length ? (
          <ol className="flex flex-col gap-3" data-testid="conversation-thread">
            {messages.map((m) => (
              <li key={m.id} data-testid="conversation-message">
                <Surface className="flex flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      <span className="font-medium text-foreground">{m.sender?.full_name ?? t("unknownSender")}</span>
                      {" · "}
                      {codeLabel(crm, "senderType", m.sender_type_code)}
                      {" · "}
                      {codeLabel(crm, "messageDirection", m.message_direction_code)}
                    </span>
                    <When value={m.sent_at ?? m.received_at ?? m.created_at} format={format} />
                  </div>
                  <p className="whitespace-pre-wrap break-words">
                    <bdi>{m.message_text}</bdi>
                  </p>
                </Surface>
              </li>
            ))}
          </ol>
        ) : (
          <Empty icon={MessagesSquare}>{t("noMessages")}</Empty>
        )}
        <MessageComposer key={since} conversationId={conversation.id} since={since} closed={status === "closed"} maySend={options.mayConverse} />
      </Section>

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("customerFact"), conversation.customer ? link(`/app/customers/${conversation.customer.id}`, conversation.customer.full_name) : t("noCustomer")],
            [t("channel"), channel],
            ...optional(conversation.lead, t("lead"), conversation.lead ? link(`/app/leads/${conversation.lead.id}`, conversation.lead.title) : null),
            ...optional(conversation.booking, t("bookingFact"), conversation.booking ? link(`/app/bookings/${conversation.booking.id}`, conversation.booking.booking_reference ?? conversation.booking.title) : null),
            [t("owner"), conversation.owner?.full_name ?? "—"],
            [t("started"), <When key="started" value={conversation.started_at ?? conversation.created_at} format={format} />],
            ...optional(conversation.closed_at, t("closedAt"), <When key="closed" value={conversation.closed_at} format={format} />),
            [t("updatedAt"), <When key="updated" value={conversation.updated_at} format={format} />],
          ]}
        />
      </Section>

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
