import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { SupplierForm } from "@/components/crm/write-forms";
import { getSupplierOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** A new supplier (ASSIGN_SUPPLIER); its credit limit only for MANAGE_SUPPLIER_CREDIT, in the company currency. */
export default function NewSupplierPage({ params }: PageProps<"/[locale]/app/suppliers/new">) {
  return (
    <Page accent="suppliers" width="narrow">
      <Suspense fallback={<Busy className="h-96 rounded-lg border bg-background" />}>
        <NewSupplier params={params} />
      </Suspense>
    </Page>
  );
}

async function NewSupplier({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, s, crm] = await Promise.all([getSupplierOptions(), getTranslations({ locale, namespace: "Suppliers" }), getTranslations({ locale, namespace: "Crm" })]);
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  return (
    <>
      <PageHeader title={s("new")}>
        <BackLink href="/app/suppliers">{s("title")}</BackLink>
      </PageHeader>
      {options.mayCreate ? (
        <SupplierForm key={since} since={since} options={{ types: options.types, terms: options.terms, currency: options.currency, mayManageCredit: options.mayManageCredit }} />
      ) : (
        <Empty>{crm("write.error.denied")}</Empty>
      )}
    </>
  );
}
