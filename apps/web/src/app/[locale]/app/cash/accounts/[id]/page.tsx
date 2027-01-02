import { Landmark } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, money } from "@/components/crm/display";
import { AccountChangeForm, PlaceMoneyForm, StatementForm, UnmarkForm } from "@/components/crm/money-account-forms";
import { NUMBER } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { salesPeriod, zonedDay } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { getAccountBalances, getAccountChoices, getAccountMovements, getMoneyAccount, getMoneySeen, getUnseenMovements } from "@/lib/money-accounts";

/**
 * One account's money for a month or a chosen period: what was in it, every movement with the balance after it. The id
 * `none` lists the money that names no account. financial_account_movements authorises it and does the sums. With
 * `view=unseen` it is the list to tick against the bank or box statement instead.
 */
export default function AccountPage({ params, searchParams }: PageProps<"/[locale]/app/cash/accounts/[id]">) {
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Account params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Account({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [t, crm, format, keys, query] = await Promise.all([
    getTranslations({ locale, namespace: "Accounts" }),
    getLabels(locale),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
  ]);
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={Landmark}>{t("noKey")}</Empty>;
  const loose = id === "none";
  const account = loose ? null : await getMoneyAccount(id);
  if (!loose && !account) notFound();
  const mayMark = Boolean(account) && keys.has("RECORD_PAYMENT");
  const totals = account ? (await getAccountBalances()).find((row) => row.financial_account_id === account.id) : undefined;
  if (account && totals && mayMark && query.view === "unseen") {
    const unseen = await getUnseenMovements(account.id);
    return (
      <>
        <PageHeader icon={Landmark} title={t("tickTitle", { name: account.name })} description={t("tickIntro")}>
          <BackLink href={`/app/cash/accounts/${account.id}`}>{account.name}</BackLink>
        </PageHeader>
        <Surface className="flex flex-col gap-1 p-4">
          <p data-testid="statement-now">
            {t("statementNow")} <span className="font-semibold tabular-nums">{money(format, totals.statement_balance, account.currency_code)}</span>
          </p>
          {totals.unseen > unseen.length ? <p className="text-sm text-muted-foreground">{t("unseenPart", { shown: unseen.length, count: totals.unseen })}</p> : null}
        </Surface>
        <StatementForm
          accountId={account.id}
          currency={account.currency_code}
          balance={Number(totals.statement_balance)}
          today={zonedDay(new Date().toISOString())}
          lines={unseen.map((line) => ({
            id: line.source_id ?? "",
            version: line.line_version ?? "",
            date: line.entry_date,
            kind: line.kind,
            party: line.party_name,
            reference: line.reference,
            amount: line.account_amount === null ? null : Number(line.account_amount),
          }))}
        />
      </>
    );
  }
  const period = salesPeriod(query);
  // Money with no account: the line the caller chose to put right, when they may. When it was last saved is read before the lines, so
  // a change between the two reads is refused at the save, never taken for the line shown.
  const mayPlace = (kind: string) => loose && keys.has(kind.endsWith("refund") ? "RECORD_REFUND" : "RECORD_PAYMENT");
  const [chosenKind = "", chosenId = ""] = typeof query.line === "string" ? query.line.split(".") : [];
  const seenAt = mayPlace(chosenKind) ? await getMoneySeen(chosenKind, chosenId) : null;
  const lines = await getAccountMovements({ id: account?.id ?? null, from: period.firstDate, to: period.lastDate });
  const path = `/app/cash/accounts/${id}`;
  const which = (line: (typeof lines)[number]) => `${line.kind}.${line.source_id}`;
  const open = lines.find((line) => line.source_id && which(line) === query.line && mayPlace(line.kind));
  const choices = open ? await getAccountChoices(open.currency_code) : null;
  const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  /** Whether the line was found on a statement, and the button that takes the mark off. */
  const seen = (line: (typeof lines)[number]) =>
    line.statement_date ? (
          <span className="flex flex-wrap items-center gap-2 whitespace-nowrap">
            <time dateTime={line.statement_date}>{day(line.statement_date)}</time>
            {account && mayMark ? (
              <UnmarkForm accountId={account.id} line={{ id: line.source_id ?? "", version: line.line_version ?? "" }} what={`${line.party_name ?? ""} ${money(format, line.account_amount, account.currency_code) ?? ""}`.trim()} />
            ) : null}
          </span>
        ) : line.source_id ? (
          <span className="text-muted-foreground">{t("notSeen")}</span>
        ) : null;

  return (
    <>
      <PageHeader
        icon={Landmark}
        title={account?.name ?? t("looseTitle")}
        description={
          account
            ? [codeLabel(crm, "financialAccountType", account.financial_account_type_code), account.currency_code, account.is_active ? null : t("off")].filter(Boolean).join(" · ")
            : t("looseIntro")
        }
      >
        <BackLink href="/app/cash/accounts">{t("title")}</BackLink>
      </PageHeader>
      {account && totals ? (
        <Surface className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p data-testid="statement-now">
            {t("statementNow")} <span className="font-semibold tabular-nums">{money(format, totals.statement_balance, account.currency_code)}</span>
            <span className="block text-sm text-muted-foreground">{totals.unseen ? t("unseen", { count: totals.unseen }) : t("allSeen")}</span>
          </p>
          {mayMark && totals.unseen ? (
            <Link href={{ pathname: path, query: { view: "unseen" } }} className="underline underline-offset-4" data-print="hide">
              {t("tickOpen")}
            </Link>
          ) : null}
        </Surface>
      ) : null}
      <SalesPeriod locale={locale} path={path} period={period} place={account?.currency_code} />
      {open && choices ? (
        <PlaceMoneyForm
          key={which(open)}
          kind={open.kind}
          id={open.source_id ?? ""}
          seen={seenAt ?? ""}
          currency={open.currency_code ?? ""}
          accounts={choices.accounts}
          rates={choices.rates}
        />
      ) : null}
      {lines.length === 0 ? (
        <Empty icon={Landmark}>{t("noMoves")}</Empty>
      ) : (
        <Surface className="overflow-hidden">
          <Table region={account?.name ?? t("looseTitle")}>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden sm:table-cell">{t("date")}</TableHead>
                <TableHead>{t("what")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("who")}</TableHead>
                <TableHead className={NUMBER}>{t("amount")}</TableHead>
                {account ? <TableHead className={NUMBER}>{t("balance")}</TableHead> : <TableHead data-print="hide">{t("account")}</TableHead>}
                {account ? <TableHead className="hidden sm:table-cell">{t("onStatement")}</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((line) => (
                <TableRow key={line.line_no} data-testid="account-line" data-kind={line.kind} className={line.kind === "opening" ? "bg-muted/50 font-semibold" : undefined}>
                  <TableCell className="hidden sm:table-cell">
                    <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {line.kind === "customer_refund" && line.source_id ? (
                      <Link href={`/app/refunds/${line.source_id}`} className="underline underline-offset-4">
                        {t("kind.customer_refund")}
                      </Link>
                    ) : t.has(`kind.${line.kind}`) ? (
                      t(`kind.${line.kind}`)
                    ) : (
                      line.kind
                    )}
                    {line.reference ? (
                      <span className="block break-all text-muted-foreground max-sm:text-xs sm:ms-2 sm:inline">
                        <Ltr>{line.reference}</Ltr>
                      </span>
                    ) : null}
                    <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                      {line.party_name ? (
                        <span className="block">
                          <bdi>{line.party_name}</bdi>
                        </span>
                      ) : null}
                      <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                      {account && line.source_id ? (
                        <span className="block">
                          {t("onStatement")}: {seen(line)}
                        </span>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell whitespace-normal">
                    <bdi>{line.party_name}</bdi>
                  </TableCell>
                  <TableCell className={NUMBER}>
                    {money(format, line.account_amount ?? line.amount, account?.currency_code ?? line.currency_code)}
                    {line.rate ? (
                      <span className="block text-xs text-muted-foreground">
                        {money(format, line.amount, line.currency_code)} <Ltr>{`× ${line.rate}`}</Ltr>
                      </span>
                    ) : null}
                  </TableCell>
                  {account ? (
                    <TableCell className={`${NUMBER} font-semibold`}>{money(format, line.balance, account.currency_code)}</TableCell>
                  ) : (
                    <TableCell data-print="hide">
                      {mayPlace(line.kind) ? (
                        <Link
                          href={{ pathname: path, query: { from: period.firstDate, to: period.lastDate, line: which(line) } }}
                          aria-label={`${t("place")}: ${line.party_name ?? ""} ${money(format, line.amount, line.currency_code) ?? ""}`}
                          className="underline underline-offset-4"
                        >
                          {t("place")}
                        </Link>
                      ) : null}
                    </TableCell>
                  )}
                  {account ? <TableCell className="hidden sm:table-cell">{seen(line)}</TableCell> : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Surface>
      )}
      {account && keys.has("CREATE_JOURNAL_ENTRY") ? (
        <AccountChangeForm key={`${account.name}-${account.is_active}`} id={account.id} name={account.name} active={account.is_active} />
      ) : null}
    </>
  );
}
