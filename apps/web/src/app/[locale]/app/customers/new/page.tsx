import { ChevronLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Busy } from "@/components/crm/busy";
import { Empty, PageTitle } from "@/components/crm/display";
import { CustomerForm } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getCustomerFormOptions } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** A new customer, written through create_customer after the people already holding its phone or email are shown. */
export default function NewCustomerPage({ params }: PageProps<"/[locale]/app/customers/new">) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewCustomer params={params} />
      </Suspense>
    </main>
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
      <PageTitle title={t("write.newCustomer")}>
        <Link href="/app/customers" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t("customers")}
        </Link>
      </PageTitle>
      {keys.has("CREATE_CUSTOMER") ? <CustomerForm key={idempotencyKey} idempotencyKey={idempotencyKey} options={options} /> : <Empty>{t("write.error.denied")}</Empty>}
    </>
  );
}
