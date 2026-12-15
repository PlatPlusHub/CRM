import { Building2, MessageSquarePlus } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { CustomerPicker } from "@/components/crm/customer-picker";
import { ConversationForm } from "@/components/crm/desk-forms";
import { Empty } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getCaseParties, getDeskOptions } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A new conversation. From a customer page the customer comes in the address and is checked against what the caller may
 * see; from the menu the caller picks the customer, or starts without one (`?customer=none`) for an unknown caller.
 */
export default function NewConversationPage({ params, searchParams }: PageProps<"/[locale]/app/conversations/new">) {
  return (
    <Page accent="service" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewConversation params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewConversation({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const customerId = one(query.customer);
  const [options, t, crm] = await Promise.all([getDeskOptions(), getTranslations({ locale, namespace: "Conversations" }), getTranslations({ locale, namespace: "Crm" })]);
  const pathname = "/app/conversations/new";
  const header = (
    <PageHeader title={t("new")}>
      <BackLink href="/app/conversations">{t("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayConverse) {
    return (
      <>
        {header}
        <Empty>{crm("write.error.denied")}</Empty>
      </>
    );
  }
  if (customerId) {
    const parties = customerId === "none" ? null : await getCaseParties(customerId);
    // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
    const since = new Date().toISOString();
    return (
      <>
        {header}
        {customerId === "none" || parties ? (
          <ConversationForm key={since} since={since} customer={parties?.customer ?? null} channels={options.channels} />
        ) : (
          <Empty icon={Building2}>{t("unknownCustomer")}</Empty>
        )}
      </>
    );
  }
  const without = (
    <Button asChild variant="outline">
      <Link href={`${pathname}?customer=none`}>
        <MessageSquarePlus aria-hidden />
        {t("withoutCustomer")}
      </Link>
    </Button>
  );
  return (
    <>
      {header}
      <CustomerPicker locale={locale} pathname={pathname} term={searchTerm(query.q)} label={t("pick")} empty={t("noCustomers")} testid="conversation-customer" extra={without} />
    </>
  );
}
