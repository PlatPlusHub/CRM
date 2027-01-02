import { Truck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { SupplierPaymentForm } from "@/components/crm/finance-forms";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, getSupplierChoices } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";
import { getAccountChoices } from "@/lib/money-accounts";

/** A payment to one of the active suppliers, in the company's currency; for RECORD_PAYMENT only. */
export default function NewSupplierPaymentPage({ params }: PageProps<"/[locale]/app/supplier-payments/new">) {
  return (
    <Page accent="finance" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewSupplierPayment params={params} />
      </Suspense>
    </Page>
  );
}

async function NewSupplierPayment({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "SupplierPayments" }), getLabels(locale)]);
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
  const [suppliers, money] = await Promise.all([getSupplierChoices(), getAccountChoices(options.currency)]);
  // After the dynamic reads, so each visit is a new start for the replay check.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      {header}
      {suppliers.length === 0 ? (
        <Empty icon={Truck}>{t("noSuppliers")}</Empty>
      ) : (
        <SupplierPaymentForm key={idempotencyKey} idempotencyKey={idempotencyKey} suppliers={suppliers} methods={options.methods} currency={options.currency ?? ""} money={money} />
      )}
    </>
  );
}
