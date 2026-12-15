import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { CustomerForm } from "@/components/crm/write-forms";
import { getCustomerFormOptions } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** A new customer, written through create_customer after the people already holding its phone or email are shown. */
export default function NewCustomerPage({ params }: PageProps<"/[locale]/app/customers/new">) {
  return (
    <Page accent="customers" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewCustomer params={params} />
      </Suspense>
    </Page>
  );
}

async function NewCustomer({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, keys, t] = await Promise.all([getCustomerFormOptions(), getPermissionKeys(), getTranslations({ locale, namespace: "Crm" })]);
  // After the dynamic reads above, so every render (and every return after a success) gives the form a new key.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      <PageHeader title={t("write.newCustomer")}>
        <BackLink href="/app/customers">{t("customers")}</BackLink>
      </PageHeader>
      {keys.has("CREATE_CUSTOMER") ? <CustomerForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} /> : <Empty>{t("write.error.denied")}</Empty>}
    </>
  );
}
