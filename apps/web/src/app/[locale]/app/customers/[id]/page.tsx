import { ChevronLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { codeLabel, Empty, Facts, type Formatter, type Labels, Ltr, money, PageTitle, Section, When } from "@/components/crm/display";
import { LeadTable } from "@/components/crm/lead-table";
import { Timeline } from "@/components/crm/timeline";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { getCustomer360 } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** Customer 360: every block is what RLS returns for this staff member; credit appears only when may_view is true. */
export default function CustomerPage({ params }: PageProps<"/[locale]/app/customers/[id]">) {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <Suspense fallback={<div className="h-64 rounded-lg border bg-background" aria-busy="true" />}>
        <Customer params={params} />
      </Suspense>
    </main>
  );
}

async function Customer({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, t, format] = await Promise.all([getCustomer360(id), getTranslations({ locale, namespace: "Crm" }), getFormatter({ locale })]);
  if (!data) notFound();
  const { customer, contacts, consents, notes, leads, credit, timeline, actors } = data;
  return (
    <>
      <PageTitle
        title={customer.full_name}
        meta={
          <>
            <Badge variant="outline">{codeLabel(t, "customerType", customer.customer_type_code)}</Badge>
            {customer.primary_phone ? <Ltr>{customer.primary_phone}</Ltr> : null}
          </>
        }
      >
        <Link href="/app/customers" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t("customers")}
        </Link>
      </PageTitle>

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("phone"), customer.primary_phone ? <Ltr>{customer.primary_phone}</Ltr> : null],
            [t("email"), customer.primary_email ? <Ltr>{customer.primary_email}</Ltr> : null],
            [t("preferredContact"), codeLabel(t, "preferredContactCode", customer.preferred_contact_method_code)],
            [t("marketingOptIn"), customer.marketing_opt_in ? t("yes") : t("no")],
            [t("lastInteraction"), <When key="last" value={customer.last_interaction_at} format={format} fallback={t("never")} />],
            [t("created"), <When key="created" value={customer.created_at} format={format} />],
          ]}
        />
      </Section>

      {credit?.may_view ? <Credit t={t} format={format} credit={credit} /> : null}

      <Section id="contacts" title={t("contacts")}>
        {contacts.length === 0 ? (
          <Empty>{t("noContacts")}</Empty>
        ) : (
          <ul className="flex flex-col rounded-lg border bg-background">
            {contacts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                <span className="flex min-w-0 flex-col">
                  <span className="text-muted-foreground">{codeLabel(t, "contactType", c.contact_method_type_code)}</span>
                  <span className="font-medium break-all">
                    <Ltr>{c.value}</Ltr>
                  </span>
                </span>
                <span className="flex gap-1">
                  {c.is_primary ? <Badge variant="secondary">{t("primary")}</Badge> : null}
                  {c.is_verified ? <Badge variant="outline">{t("verified")}</Badge> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="leads" title={t("leads")}>
        {leads.length === 0 ? <Empty>{t("noCustomerLeads")}</Empty> : <LeadTable t={t} format={format} rows={leads} showCustomer={false} />}
      </Section>

      <Section id="notes" title={t("notes")}>
        {notes.length === 0 ? (
          <Empty>{t("noNotes")}</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {notes.map((n) => (
              <li key={n.id} data-testid="note" className="flex flex-col gap-2 rounded-lg border bg-background p-4 text-sm">
                <p className="whitespace-pre-line break-words">{n.note_text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {n.is_pinned ? <Badge variant="secondary">{t("pinned")}</Badge> : null}
                  {n.is_confidential ? <Badge variant="outline">{t("confidential")}</Badge> : null}
                  <span>{n.author?.full_name ? t("by", { name: n.author.full_name }) : t("system")}</span>
                  <When value={n.created_at} format={format} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="consents" title={t("consents")}>
        {consents.length === 0 ? (
          <Empty>{t("noConsents")}</Empty>
        ) : (
          <ul className="flex flex-col rounded-lg border bg-background">
            {consents.map((c) => (
              <li key={`${c.purpose_code}:${c.channel_code}`} className="flex items-center justify-between gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                <span>{codeLabel(t, "channel", c.channel_code)}</span>
                <span className="flex items-center gap-2">
                  <Badge variant={c.consent_status_code === "granted" ? "secondary" : "outline"}>
                    {codeLabel(t, "consentStatus", c.consent_status_code)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    <When value={c.created_at} format={format} />
                  </span>
                </span>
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

type Credit = NonNullable<NonNullable<Awaited<ReturnType<typeof getCustomer360>>>["credit"]>;

function Credit({ t, format, credit }: { t: Labels; format: Formatter; credit: Credit }) {
  const currency = credit.credit_limit_currency_code;
  const limit = credit.credit_limit_amount;
  return (
    <Section id="credit" title={t("credit")}>
      <div data-testid="credit" className="flex flex-col gap-2">
        <Facts
          items={[
            [t("creditLimit"), limit == null ? t("noLimit") : money(format, limit, currency)],
            [t("exposure"), money(format, credit.exposure, currency)],
          ]}
        />
        {limit != null ? (
          <Badge variant={credit.over_limit ? "destructive" : "secondary"} className="w-fit">
            {credit.over_limit ? t("overLimit") : t("withinLimit")}
          </Badge>
        ) : null}
        {credit.unconvertible_currencies?.length ? (
          <p className="text-xs text-muted-foreground">{t("unconvertible", { currencies: credit.unconvertible_currencies.join(", ") })}</p>
        ) : null}
      </div>
    </Section>
  );
}
