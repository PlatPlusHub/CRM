import { Users } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Facts, type Formatter, type Labels, Ltr, money, Section, When } from "@/components/crm/display";
import { LeadList } from "@/components/crm/lead-list";
import { RecordBookings } from "@/components/crm/booking-list";
import { RecordDesk } from "@/components/crm/desk-list";
import { RecordQuotations } from "@/components/crm/quotation-list";
import { RecordTasks } from "@/components/crm/task-list";
import { Timeline } from "@/components/crm/timeline";
import { ConsentForm, ContactForm, CustomerBranchForm, MergeForm, NoteForm, Tags } from "@/components/crm/write-forms";
import { WhatsApp } from "@/components/crm/whatsapp";
import { Badge } from "@/components/ui/badge";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { findCustomerDuplicates, getCustomer360, getCustomerFormOptions, getMergeTarget, listBranches } from "@/lib/crm";
import { COLLECT_TASK } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { customerPhones } from "@/lib/whatsapp";

/**
 * Customer 360: every block is what RLS returns for this staff member; credit appears only when may_view is true. A
 * holder of CREATE_CUSTOMER also gets the forms that add a contact method, a note and a consent decision.
 */
export default function CustomerPage({ params, searchParams }: PageProps<"/[locale]/app/customers/[id]">) {
  return (
    <Page accent="customers">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Customer params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Customer({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale, id }, { task }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, keys, options, t, format] = await Promise.all([
    getCustomer360(id),
    getPermissionKeys(),
    getCustomerFormOptions(),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) {
    // A merged customer is archived for good (no merge is undone); its old links lead to the record that kept its
    // history. Permanent on purpose: this redirect is streamed after the shell, where Next answers it twice, by a client
    // navigation and by a refresh meta tag; a temporary one's tag waits a second and then reloads the page the client
    // navigation already showed (found in FE-5: the reload cut an axe scan on the phone project), a permanent one's tag
    // fires at once, so the page opens once.
    const target = await getMergeTarget(id);
    if (target) permanentRedirect({ href: `/app/customers/${target}`, locale });
    notFound();
  }
  const mayWrite = keys.has("CREATE_CUSTOMER");
  const branches = keys.has("VIEW_ALL_BRANCHES") ? (await listBranches()).filter((b) => b.is_active) : [];
  // After the dynamic reads above: each render, and each return after a write, gives the forms new keys and a new mount.
  const since = new Date().toISOString();
  // One idempotency key per keyed form: the database refuses one key for two different requests.
  const noteKey = crypto.randomUUID();
  const consentKey = crypto.randomUUID();
  const { customer, contacts, consents, notes, leads, credit, tags, timeline, actors } = data;
  const whatsapp = contacts.find((c) => c.contact_method_type_code === "whatsapp")?.value ?? null;
  const { phone, chat } = customerPhones({ ...customer, contacts });
  const duplicates = keys.has("MERGE_CUSTOMER_IDENTITY")
    ? ((await findCustomerDuplicates({ phone, email: customer.primary_email, whatsapp })) ?? []).filter((d) => d.customer_id !== customer.id)
    : [];
  return (
    <>
      <PageHeader
        icon={Users}
        title={customer.full_name}
        description={
          <>
            <Badge variant="outline">{codeLabel(t, "customerType", customer.customer_type_code)}</Badge>
            {phone ? <Ltr>{phone}</Ltr> : null}
          </>
        }
        actions={
          <WhatsApp
            locale={locale}
            phone={chat}
            messages={[
              ["hello", { name: customer.full_name }],
              ["birthday", { name: customer.full_name }],
            ]}
          />
        }
      >
        <BackLink href="/app/customers">{t("customers")}</BackLink>
      </PageHeader>

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("phone"), phone ? <Ltr>{phone}</Ltr> : null],
            [t("email"), customer.primary_email ? <Ltr>{customer.primary_email}</Ltr> : null],
            [t("preferredContact"), codeLabel(t, "preferredContactCode", customer.preferred_contact_method_code)],
            [t("marketingOptIn"), customer.marketing_opt_in ? t("yes") : t("no")],
            [t("branch"), customer.branch?.name],
            [t("lastInteraction"), <When key="last" value={customer.last_interaction_at} format={format} fallback={t("never")} />],
            [t("created"), <When key="created" value={customer.created_at} format={format} />],
          ]}
        />
        {branches.some((b) => b.id !== customer.branch_id) ? (
          <Disclosure key={since} title={t("write.moveBranch")}>
            <CustomerBranchForm customerId={customer.id} branchId={customer.branch_id} branches={branches} />
          </Disclosure>
        ) : null}
      </Section>

      <Section id="tags" title={t("tags")}>
        <Tags key={since} on="customer" id={customer.id} tags={tags} codes={options.tags} mayChange={mayWrite} />
      </Section>

      {credit?.may_view ? <Credit t={t} format={format} credit={credit} /> : null}

      <Section id="contacts" title={t("contacts")}>
        {contacts.length === 0 ? (
          <Empty>{t("noContacts")}</Empty>
        ) : (
          <ul className="flex flex-col surface">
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
        {mayWrite ? <ContactForm key={since} customerId={customer.id} types={options.contactTypes} /> : null}
      </Section>

      <Section id="leads" title={t("leads")}>
        {leads.length === 0 ? <Empty>{t("noCustomerLeads")}</Empty> : <LeadList t={t} format={format} rows={leads} showCustomer={false} />}
      </Section>

      <Section id="notes" title={t("notes")}>
        {notes.length === 0 ? (
          <Empty>{t("noNotes")}</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {notes.map((n) => (
              <li key={n.id} data-testid="note" className="flex flex-col gap-2 surface p-4 text-sm">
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
        {mayWrite ? <NoteForm key={noteKey} customerId={customer.id} idempotencyKey={noteKey} /> : null}
      </Section>

      <Section id="consents" title={t("consents")}>
        {consents.length === 0 ? (
          <Empty>{t("noConsents")}</Empty>
        ) : (
          <ul className="flex flex-col surface">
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
        {mayWrite ? <ConsentForm key={consentKey} customerId={customer.id} idempotencyKey={consentKey} channels={options.channels} /> : null}
      </Section>

      {duplicates.length ? (
        <Section id="duplicates" title={t("merge.duplicates")}>
          <ul aria-label={t("merge.duplicates")} className="flex flex-col surface">
            {duplicates.map((d) => (
              <li key={d.customer_id} data-testid="duplicate" className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3 text-sm last:border-b-0">
                <Link href={`/app/customers/${d.customer_id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                  {d.full_name}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {codeLabel(t, "write.signal", d.matched_signal_type)} · <Ltr>{d.matched_value}</Ltr>
                </span>
              </li>
            ))}
          </ul>
          <MergeForm key={since} sourceId={customer.id} name={customer.full_name} candidates={duplicates} />
        </Section>
      ) : null}

      <RecordQuotations locale={locale} format={format} type="customer" id={customer.id} customerId={customer.id} />
      <RecordBookings locale={locale} format={format} type="customer" id={customer.id} newQuery={{ customer: customer.id }} />
      <RecordTasks t={t} format={format} type="customer" id={customer.id} taskType={task === COLLECT_TASK ? COLLECT_TASK : undefined} />
      <RecordDesk locale={locale} format={format} kind="service_requests" customerId={customer.id} />
      <RecordDesk locale={locale} format={format} kind="complaints" customerId={customer.id} />
      <RecordDesk locale={locale} format={format} kind="conversations" customerId={customer.id} />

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
