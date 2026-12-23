import { Clock, Mail, Phone, Plus, Truck, Upload } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty, Ltr, money } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getSupplierOptions, listSuppliers } from "@/lib/crm";
import { pageNumber, searchTerm, sortOf, sortQuery, SUPPLIER_TYPES, supplierType } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/**
 * Active suppliers by name, filtered by kind. Credit (limit, exposure, threshold) shows only to holders of
 * VIEW_FINANCIAL_DOCUMENTS and only through supplier_credit: the credit columns are not readable directly.
 */
export default function SuppliersPage({ params, searchParams }: PageProps<"/[locale]/app/suppliers">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="suppliers">
      <Suspense fallback={<Busy />}>
        <Suppliers locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Suppliers({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const type = supplierType(query.type);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("suppliers", query.sort);
  const options = await getSupplierOptions();
  const [{ rows, total }, s, crm, i, format] = await Promise.all([
    listSuppliers({ type, page, credit: options.mayViewCredit, q: term, sort }),
    getTranslations({ locale, namespace: "Suppliers" }),
    getLabels(locale),
    getTranslations({ locale, namespace: "Import" }),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/suppliers";
  // Search and order ride along with the kind filter, and the filter with them.
  const rest = { q: term || undefined, sort: sortQuery("suppliers", sort) };
  return (
    <>
      <PageHeader
        icon={Truck}
        title={s("title")}
        description={s("intro")}
        actions={
          options.mayCreate ? (
            <>
              <Button asChild variant="outline">
                <Link href="/app/import?type=suppliers">
                  <Upload aria-hidden />
                  {i("action")}
                </Link>
              </Button>
              <Button asChild>
                <Link href="/app/suppliers/new">
                  <Plus aria-hidden />
                  {s("new")}
                </Link>
              </Button>
            </>
          ) : null
        }
      />
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ type: type ?? undefined, sort: rest.sort }}
        label={crm("searchList.suppliers")}
        placeholder={crm("searchHint.suppliers")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
      />
      <FilterLinks
        look="chips"
        label={s("typeFilter")}
        pathname={pathname}
        options={[undefined, ...SUPPLIER_TYPES].map((k) => ({
          key: k ?? "any",
          label: k ? (codeLabel(crm, "supplierType", k) ?? k) : s("any"),
          query: { type: k, ...rest },
          current: type === (k ?? null),
        }))}
      />
      <SortLinks t={crm} list="suppliers" pathname={pathname} sort={sort} query={{ type: type ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={Truck}>{term ? crm("noMatch", { q: term }) : type ? s("emptyType") : s("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {s("count", { count: total })}
          </p>
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((row) => (
                <li key={row.id} data-testid="supplier-row" className="flex flex-col gap-1.5 px-4 py-3 md:flex-row md:items-start md:justify-between md:gap-6">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/app/suppliers/${row.id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                        <bdi>{row.name}</bdi>
                      </Link>
                      <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "supplierType", row.supplier_type_code)}</span>
                      {row.is_internal ? <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{s("internal")}</span> : null}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {row.phone ? (
                        <Detail icon={Phone} label={s("phone")}>
                          <Ltr>{row.phone}</Ltr>
                        </Detail>
                      ) : null}
                      {row.email ? (
                        <Detail icon={Mail} label={s("email")}>
                          <Ltr>{row.email}</Ltr>
                        </Detail>
                      ) : null}
                      <Detail icon={Clock} label={s("paymentTerm")}>
                        {row.payment_term_code ? codeLabel(crm, "supplierPaymentTerm", row.payment_term_code) : s("noTerm")}
                      </Detail>
                    </div>
                  </div>
                  {options.mayViewCredit ? (
                    <div data-testid="supplier-credit" className="flex shrink-0 flex-col gap-0.5 text-xs md:items-end">
                      {row.credit ? (
                        <>
                          <span>
                            {s("creditLimitLabel")}:{" "}
                            {row.credit.credit_limit_amount == null ? (
                              <span className="text-muted-foreground">{s("noCredit")}</span>
                            ) : (
                              <span className="font-semibold tabular-nums">{money(format, row.credit.credit_limit_amount, row.credit.credit_limit_currency_code)}</span>
                            )}
                          </span>
                          <span className="text-muted-foreground">
                            {s("exposure")}: <span className="tabular-nums">{money(format, row.credit.exposure_amount, row.credit.credit_limit_currency_code)}</span>
                          </span>
                          {row.credit.threshold_exceeded ? <span className="font-medium text-destructive">{s("threshold")}</span> : null}
                        </>
                      ) : (
                        <span className="text-muted-foreground">{s("noCredit")}</span>
                      )}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Surface>
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ type: type ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
