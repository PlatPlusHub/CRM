import { Plus, Search } from "lucide-react";
import Form from "next/form";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, When } from "@/components/crm/display";
import { Pagination } from "@/components/crm/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPathname, Link } from "@/i18n/navigation";
import { listCustomers } from "@/lib/crm";
import { pageNumber, searchTerm } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

export default function CustomersPage({ params, searchParams }: PageProps<"/[locale]/app/customers">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Crm");
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t("customers")}</h1>
        <Button asChild>
          <Link href="/app/customers/new">
            <Plus aria-hidden />
            {t("newCustomer")}
          </Link>
        </Button>
      </div>
      <Suspense fallback={<Busy />}>
        <Customers locale={locale} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Customers({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const q = searchTerm(query.q);
  const page = pageNumber(query.page);
  const [{ rows, total }, t, format] = await Promise.all([
    listCustomers({ q, page }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/customers";
  return (
    <>
      <Form action={getPathname({ href: pathname, locale })} role="search" aria-label={t("search")} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="q">{t("search")}</Label>
          <Input id="q" name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} maxLength={80} autoComplete="off" />
        </div>
        <div className="flex gap-2">
          <Button type="submit">
            <Search aria-hidden />
            {t("searchSubmit")}
          </Button>
          {q ? (
            <Button asChild variant="ghost">
              <Link href={pathname}>{t("clear")}</Link>
            </Button>
          ) : null}
        </div>
      </Form>
      <p className="text-sm text-muted-foreground" role="status">
        {t("customersCount", { count: total })}
      </p>
      {rows.length === 0 ? (
        <Empty>{q ? t("noCustomers") : t("noCustomersYet")}</Empty>
      ) : (
        <div className="rounded-lg border bg-background">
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
                    <Link href={`/app/customers/${c.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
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
        </div>
      )}
      <Pagination t={t} pathname={pathname} query={{ q: q || undefined }} page={page} total={total} />
    </>
  );
}
