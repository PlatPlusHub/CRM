import { ArrowLeftRight, Landmark } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, money, Section } from "@/components/crm/display";
import { AccountForm, RateForm } from "@/components/crm/money-account-forms";
import { NUMBER } from "@/components/crm/profit";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getTenantCurrency } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { getAccountBalances, getCurrencyCodes, getExchangeRates } from "@/lib/money-accounts";

const TYPES = ["cash", "bank"];

/** The company's cash boxes and bank accounts with what is in each, and the exchange rates it recorded. */
export default function AccountsPage({ params }: PageProps<"/[locale]/app/cash/accounts">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Accounts locale={locale} />
      </Suspense>
    </Page>
  );
}

async function Accounts({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [t, crm, format, keys] = await Promise.all([getTranslations({ locale, namespace: "Accounts" }), getLabels(locale), getFormatter({ locale }), getPermissionKeys()]);
  const header = (
    <PageHeader icon={Landmark} title={t("title")} description={t("intro")}>
      <BackLink href="/app/cash">{t("cash")}</BackLink>
    </PageHeader>
  );
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        {header}
        <Empty icon={Landmark}>{t("noKey")}</Empty>
      </>
    );
  }
  const [rows, rates, currencies, currency] = await Promise.all([getAccountBalances(), getExchangeRates(), getCurrencyCodes(), getTenantCurrency()]);
  const accounts = rows.filter((row) => row.financial_account_id);
  const loose = rows.filter((row) => !row.financial_account_id);
  return (
    <>
      {header}
      {accounts.length === 0 ? (
        <Empty icon={Landmark}>{t("empty")}</Empty>
      ) : (
        <Surface className="overflow-hidden">
          <Table aria-label={t("title")}>
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("type")}</TableHead>
                <TableHead className={`${NUMBER} hidden sm:table-cell`}>{t("in")}</TableHead>
                <TableHead className={`${NUMBER} hidden sm:table-cell`}>{t("out")}</TableHead>
                <TableHead className={NUMBER}>{t("balance")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((row) => (
                <TableRow key={row.financial_account_id} data-testid="account-row">
                  <TableCell className="whitespace-normal">
                    <Link href={`/app/cash/accounts/${row.financial_account_id}`} className="font-medium underline underline-offset-4">
                      <bdi>{row.name}</bdi>
                    </Link>
                    {row.is_active ? null : (
                      <Badge variant="outline" className="ms-2">
                        {t("off")}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{codeLabel(crm, "financialAccountType", row.financial_account_type_code)}</TableCell>
                  <TableCell className={`${NUMBER} hidden sm:table-cell`}>{money(format, row.money_in, row.currency_code)}</TableCell>
                  <TableCell className={`${NUMBER} hidden sm:table-cell`}>{money(format, row.money_out, row.currency_code)}</TableCell>
                  <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.balance, row.currency_code)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Surface>
      )}
      {loose.length ? (
        <p className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300" data-testid="account-loose">
          {t("loose", { count: loose.reduce((sum, row) => sum + row.movements, 0) })}{" "}
          <Link href="/app/cash/accounts/none" className="underline underline-offset-4">
            {t("looseOpen")}
          </Link>
        </p>
      ) : null}
      {keys.has("CREATE_JOURNAL_ENTRY") ? (
        <Section id="add" title={t("add")}>
          <AccountForm key={accounts.length} types={TYPES} currencies={currencies} currency={currency} />
        </Section>
      ) : null}
      <Section id="rates" title={t("rates")}>
        <p className="text-sm text-muted-foreground">{t("ratesIntro")}</p>
        {rates.length === 0 ? (
          <Empty icon={ArrowLeftRight}>{t("noRates")}</Empty>
        ) : (
          <ul className="divide-y" data-testid="rate-list" aria-label={t("rates")}>
            {rates.map((rate) => (
              <li key={rate.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2 text-sm">
                <span className="font-medium">
                  <Ltr>{`1 ${rate.from_currency_code} = ${rate.rate} ${rate.to_currency_code}`}</Ltr>
                </span>
                <time dateTime={rate.effective_at} className="text-muted-foreground">
                  {format.dateTime(new Date(rate.effective_at), { dateStyle: "medium", timeStyle: "short" })}
                </time>
                <span className="text-muted-foreground">
                  <bdi>{[rate.source_note, rate.setter?.full_name].filter(Boolean).join(" · ")}</bdi>
                </span>
              </li>
            ))}
          </ul>
        )}
        {keys.has("SET_EXCHANGE_RATE") ? <RateForm key={rates[0]?.id ?? "first"} currencies={currencies} idempotencyKey={crypto.randomUUID()} /> : null}
      </Section>
    </>
  );
}
