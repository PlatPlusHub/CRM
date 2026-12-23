import { Plus, Upload, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, When } from "@/components/crm/display";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listCustomers } from "@/lib/crm";
import { pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

export default function CustomersPage({ params, searchParams }: PageProps<"/[locale]/app/customers">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Crm");
  const i = useTranslations("Import");
  return (
    <Page accent="customers">
      <PageHeader
        icon={Users}
        title={t("customers")}
        actions={
          <Allowed needs="CREATE_CUSTOMER">
            <Button asChild variant="outline">
              <Link href="/app/import?type=customers">
                <Upload aria-hidden />
                {i("action")}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/app/customers/new">
                <Plus aria-hidden />
                {t("newCustomer")}
              </Link>
            </Button>
          </Allowed>
        }
      />
      <Suspense fallback={<Busy />}>
        <Customers locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Customers({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const q = searchTerm(query.q);
  const page = pageNumber(query.page);
  const sort = sortOf("customers", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, t, format] = await Promise.all([listCustomers({ q, page, sort, branch }), getLabels(locale), getFormatter({ locale })]);
  const pathname = "/app/customers";
  const kept = { q: q || undefined, sort: sortQuery("customers", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={q}
        keep={{ sort: sortQuery("customers", sort) }}
        label={t("search")}
        placeholder={t("searchPlaceholder")}
        submit={t("searchSubmit")}
        clear={t("clear")}
        exportLabel={t("exportCsv")}
      />
      <SortLinks t={t} list="customers" pathname={pathname} sort={sort} query={{ q: q || undefined }} />
      {rows.length === 0 ? (
        <Empty icon={Users}>{q ? t("noCustomers") : t("noCustomersYet")}</Empty>
      ) : (
        <>
          {/* The count only above rows: an empty list says so once, in the empty state. */}
          <p className="text-sm text-muted-foreground" role="status">
            {t("customersCount", { count: total })}
          </p>
          <Surface className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("phone")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("email")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("type")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("lastInteraction")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id} data-testid="customer-row">
                    <TableCell className="max-w-56 whitespace-normal">
                      <Link href={`/app/customers/${c.id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                        {c.full_name}
                      </Link>
                      {c.primary_phone ? (
                        <p className="text-xs text-muted-foreground sm:hidden">
                          <Ltr>{c.primary_phone}</Ltr>
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{c.primary_phone ? <Ltr>{c.primary_phone}</Ltr> : "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{c.primary_email ? <Ltr>{c.primary_email}</Ltr> : "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{codeLabel(t, "customerType", c.customer_type_code)}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <When value={c.last_interaction_at} format={format} fallback={t("never")} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Surface>
        </>
      )}
      <Pagination t={t} pathname={pathname} query={kept} page={page} total={total} />
    </>
  );
}
