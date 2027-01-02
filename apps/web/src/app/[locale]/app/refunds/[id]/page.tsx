import { Undo2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Facts, FinanceStatusBadge, Ltr, money, Section, When } from "@/components/crm/display";
import { RefundMoves } from "@/components/crm/finance-forms";
import { Timeline } from "@/components/crm/timeline";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, getRefund } from "@/lib/crm";
import { refundHeld } from "@/lib/crm-forms";
import { requireStaff } from "@/lib/dal";
import { getAccountChoices } from "@/lib/money-accounts";

/** One refund: who it returns money to, against which payment, the moves this caller may make, and its history. */
export default function RefundPage({ params }: PageProps<"/[locale]/app/refunds/[id]">) {
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Refund params={params} />
      </Suspense>
    </Page>
  );
}

async function Refund({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, t, a, crm, format] = await Promise.all([
    getRefund(id),
    getFinanceOptions(),
    getTranslations({ locale, namespace: "Refunds" }),
    getTranslations({ locale, namespace: "Accounts" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { refund, posting, timeline, actors } = data;
  const status = refund.refund_status_code;
  const accounts = await getAccountChoices(refund.currency_code);
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  return (
    <>
      <PageHeader
        icon={Undo2}
        title={money(format, refund.amount, refund.currency_code) ?? t("title")}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <FinanceStatusBadge t={crm} group="refundStatus" code={status} />
            <span>{codeLabel(crm, "refundReason", refund.refund_reason_code)}</span>
          </span>
        }
      >
        <BackLink href="/app/refunds">{t("title")}</BackLink>
      </PageHeader>

      <RefundMoves key={status} id={refund.id} from={status} seen={refund.updated_at} held={refundHeld(refund)} mayMove={options.mayRefund} currency={refund.currency_code} money={accounts} />

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("customer"), refund.customer ? link(`/app/customers/${refund.customer.id}`, refund.customer.full_name) : "—"],
            ...optional(
              refund.booking,
              t("bookingFact"),
              refund.booking ? link(`/app/bookings/${refund.booking.id}`, refund.booking.booking_reference ?? refund.booking.title) : null,
            ),
            ...optional(
              refund.payment,
              t("paymentFact"),
              refund.payment ? (
                <span key="payment">
                  {money(format, refund.payment.amount, refund.payment.currency_code)} · <When value={refund.payment.paid_at} format={format} />
                  {refund.payment.reference_number ? (
                    <>
                      {" · "}
                      <Ltr>{refund.payment.reference_number}</Ltr>
                    </>
                  ) : null}
                </span>
              ) : null,
            ),
            [t("amount"), money(format, refund.amount, refund.currency_code)],
            [t("refundReason"), codeLabel(crm, "refundReason", refund.refund_reason_code)],
            [t("requestedAt"), <When key="requested" value={refund.requested_at ?? refund.created_at} format={format} />],
            ...optional(refund.completed_at, t("completedAt"), <When key="completed" value={refund.completed_at} format={format} />),
            ...optional(
              posting?.account_name,
              a("account"),
              posting?.account_name ? (
                <span key="account">
                  <bdi>{posting.account_name}</bdi> · {money(format, posting.account_amount, posting.account_currency_code)}
                </span>
              ) : null,
            ),
            ...optional(refund.author, t("createdBy"), refund.author?.full_name),
            [t("updatedAt"), <When key="updated" value={refund.updated_at} format={format} />],
          ]}
        />
      </Section>

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
