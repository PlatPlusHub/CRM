import { Truck } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Facts, Ltr, money, Section, When } from "@/components/crm/display";
import { Timeline } from "@/components/crm/timeline";
import { getSupplier, getSupplierOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * One supplier: how to reach it, how it is paid, its history and, for holders of VIEW_FINANCIAL_DOCUMENTS only, its
 * credit through supplier_credit (the credit columns are not readable directly).
 */
export default function SupplierPage({ params }: PageProps<"/[locale]/app/suppliers/[id]">) {
  return (
    <Page accent="suppliers">
      <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
        <Supplier params={params} />
      </Suspense>
    </Page>
  );
}

async function Supplier({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const options = await getSupplierOptions();
  const [data, s, crm, format] = await Promise.all([
    getSupplier(id, options.mayViewCredit),
    getTranslations({ locale, namespace: "Suppliers" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { supplier, credit, timeline, actors } = data;
  return (
    <>
      <PageHeader
        icon={Truck}
        title={supplier.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "supplierType", supplier.supplier_type_code)}</span>
            {supplier.is_internal ? <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{s("internal")}</span> : null}
          </span>
        }
      >
        <BackLink href="/app/suppliers">{s("title")}</BackLink>
      </PageHeader>

      <Section id="details" title={s("details")}>
        <Facts
          items={[
            [s("phone"), supplier.phone ? <Ltr key="phone">{supplier.phone}</Ltr> : "—"],
            [s("email"), supplier.email ? <Ltr key="email">{supplier.email}</Ltr> : "—"],
            [s("paymentTerm"), supplier.payment_term_code ? codeLabel(crm, "supplierPaymentTerm", supplier.payment_term_code) : s("noTerm")],
            [s("created"), <When key="created" value={supplier.created_at} format={format} />],
          ]}
        />
      </Section>

      {options.mayViewCredit ? (
        <Section id="credit" title={s("credit")}>
          <div data-testid="supplier-credit">
            {credit && credit.credit_limit_amount != null ? (
              <Facts
                items={[
                  [s("creditLimitLabel"), <span key="limit" className="tabular-nums">{money(format, credit.credit_limit_amount, credit.credit_limit_currency_code)}</span>],
                  [s("exposure"), <span key="exposure" className="tabular-nums">{money(format, credit.exposure_amount, credit.credit_limit_currency_code)}</span>],
                  ...(credit.threshold_exceeded ? [[s("status"), <span key="threshold" className="text-destructive">{s("threshold")}</span>] as [string, React.ReactNode]] : []),
                ]}
              />
            ) : (
              <p className="rounded-xl border bg-background p-5 text-sm text-muted-foreground shadow-xs">{s("noCredit")}</p>
            )}
          </div>
        </Section>
      ) : null}

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
