import { Download } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { ImportForm } from "@/components/crm/import-form";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getCustomerFormOptions, getLeadFormOptions, getSupplierOptions } from "@/lib/crm";
import { CSV_MAX_ROWS, IMPORT_COLUMNS, type ImportEntity, csvTemplate, importEntity } from "@/lib/csv";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

const ENTITIES: ImportEntity[] = ["customers", "leads", "suppliers"];

/**
 * S7: customers, leads or suppliers from a CSV file (?type=). Only the kinds the caller may create are offered, as
 * each new-record page decides; the database still decides every row (app/actions/import.ts).
 */
export default function ImportPage({ params, searchParams }: PageProps<"/[locale]/app/import">) {
  return (
    <Suspense
      fallback={
        <Page accent="workspace" width="narrow">
          <Busy className="h-96 surface" />
        </Page>
      }
    >
      <Import params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Import({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const [keys, customer, lead, supplier, t, crm, s] = await Promise.all([
    getPermissionKeys(),
    getCustomerFormOptions(),
    getLeadFormOptions(),
    getSupplierOptions(),
    getTranslations({ locale, namespace: "Import" }),
    getLabels(locale),
    getTranslations({ locale, namespace: "Suppliers" }),
  ]);
  const allowed = ENTITIES.filter((e) => (e === "customers" ? keys.has("CREATE_CUSTOMER") : e === "leads" ? lead.mayCreate : supplier.mayCreate));
  const asked = importEntity(typeof query.type === "string" ? query.type : null);
  const entity = asked && allowed.includes(asked) ? asked : (allowed[0] ?? null);
  const names: Record<ImportEntity, string> = { customers: crm("customers"), leads: crm("leads"), suppliers: s("title") };
  if (!entity) {
    return (
      <Page accent="workspace" width="narrow">
        <PageHeader title={t("title")} />
        <Empty>{crm("write.error.denied")}</Empty>
      </Page>
    );
  }
  // The values a code column takes: the catalog codes the database checks it against, each with its label.
  const codes: Record<string, { group: string; codes: string[] }> = {
    customerType: { group: "customerType", codes: customer.customerTypes },
    preferredContact: { group: "preferredContactCode", codes: customer.preferredContacts },
    serviceType: { group: "serviceType", codes: lead.serviceTypes },
    priority: { group: "priorityCode", codes: lead.priorities },
    supplierType: { group: "supplierType", codes: supplier.types },
    paymentTerm: { group: "supplierPaymentTerm", codes: supplier.terms },
  };
  const spec = IMPORT_COLUMNS[entity];
  // As on the supplier form: a credit limit is offered only to who may set one, in a company that has a currency.
  const columns = spec.columns.filter((column) => column !== "creditLimit" || (supplier.mayManageCredit && supplier.currency));
  const hint = (column: string) => {
    if (codes[column]) return null;
    if (column === "marketingOptIn") return t("hint.flag");
    if (column === "creditLimit") return supplier.currency ? t("hint.amount", { currency: supplier.currency }) : null;
    if (column === "expectedValue") return t("hint.number");
    return null;
  };
  return (
    <Page accent={entity} width="narrow">
      <PageHeader title={t("title")} description={t("intro", { max: CSV_MAX_ROWS })}>
        <BackLink href={`/app/${entity}`}>{names[entity]}</BackLink>
      </PageHeader>
      {allowed.length > 1 ? (
        <nav aria-label={t("kind")} data-slot="filters" className="flex flex-wrap gap-2">
          {allowed.map((e) => (
            <Button key={e} asChild size="sm" variant={e === entity ? "default" : "outline"}>
              <Link data-slot="filter" href={`/app/import?type=${e}`} aria-current={e === entity ? "page" : undefined}>
                {names[e]}
              </Link>
            </Button>
          ))}
        </nav>
      ) : null}
      <Surface className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t("columns")}</h2>
          <Button asChild size="sm" variant="outline">
            <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${csvTemplate(columns)}`)}`} download={`${entity}-template.csv`}>
              <Download aria-hidden />
              {t("template")}
            </a>
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("column")}</TableHead>
              <TableHead>{t("values")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {columns.map((column) => (
              <TableRow key={column}>
                <TableCell className="align-top">
                  <div className="flex flex-col gap-0.5">
                    <code dir="ltr" className="w-fit font-mono text-sm">
                      {column}
                    </code>
                    <span className="text-xs text-muted-foreground">{spec.required.includes(column) ? t("required") : t("optional")}</span>
                  </div>
                </TableCell>
                <TableCell className="align-top whitespace-normal">
                  {codes[column] ? (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      {codes[column].codes.map((code) => (
                        <li key={code}>
                          <code dir="ltr" className="font-mono">
                            {code}
                          </code>{" "}
                          <span className="text-muted-foreground">{codeLabel(crm, codes[column].group, code)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-sm text-muted-foreground">{hint(column) ?? t("hint.text")}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Surface>
      <ImportForm key={entity} entity={entity} lead={entity === "leads" ? { places: lead.places, defaultPlace: lead.defaultPlace, leadSources: lead.leadSources } : null} />
    </Page>
  );
}
