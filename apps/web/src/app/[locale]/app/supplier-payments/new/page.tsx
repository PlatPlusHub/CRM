import { Truck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { SupplierPaymentForm } from "@/components/crm/finance-forms";
import { getFinanceOptions, getSupplierChoices } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** A payment to one of the active suppliers, in the company's currency; for RECORD_PAYMENT only. */
export default function NewSupplierPaymentPage({ params }: PageProps<"/[locale]/app/supplier-payments/new">) {
  return (
    <Page accent="finance" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewSupplierPayment params={params} />
      </Suspense>
    </Page>
  );
}

async function NewSupplierPayment({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "SupplierPayments" }), getTranslations({ locale, namespace: "Crm" })]);
  const header = (
    <PageHeader title={t("new")}>
      <BackLink href="/app/supplier-payments">{t("title")}</BackLink>
    </PageHeader>
  );
  if (!options.mayPay) {
    return (
      <>
        {header}
        <Empty>{crm("write.error.denied")}</Empty>
      </>
    );
  }
  const suppliers = await getSupplierChoices();
  // After the dynamic reads, so each visit is a new start for the replay check.
  const since = new Date().toISOString();
  return (
    <>
      {header}
      {suppliers.length === 0 ? (
        <Empty icon={Truck}>{t("noSuppliers")}</Empty>
      ) : (
        <SupplierPaymentForm key={since} since={since} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} />
      )}
    </>
  );
}
