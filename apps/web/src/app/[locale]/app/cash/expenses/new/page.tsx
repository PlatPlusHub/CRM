import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { ExpenseForm } from "@/components/crm/expense-forms";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, listBranches } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";
import { getAccountChoices, getCurrencyCodes } from "@/lib/money-accounts";

/** An expense that belongs to no customer, supplier or booking (RECORD_PAYMENT). A supplier is paid as a supplier payment. */
export default function NewExpensePage({ params }: PageProps<"/[locale]/app/cash/expenses/new">) {
  return (
    <Page accent="finance" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewExpense params={params} />
      </Suspense>
    </Page>
  );
}

async function NewExpense({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, t, crm] = await Promise.all([getFinanceOptions(), getTranslations({ locale, namespace: "Expenses" }), getLabels(locale)]);
  const header = (
    <PageHeader title={t("new")} description={t("newIntro")}>
      <BackLink href="/app/cash/expenses">{t("title")}</BackLink>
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
  const [money, currencies, all, view] = await Promise.all([getAccountChoices(null, true), getCurrencyCodes(), listBranches(), getBranchView()]);
  const branches = all.filter((branch) => branch.is_active).map(({ id, name }) => ({ id, name }));
  // One expense per form, however often it is sent.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      {header}
      <ExpenseForm
        key={idempotencyKey}
        idempotencyKey={idempotencyKey}
        categories={options.expenseCategories.filter((code) => code !== "commission")}
        currencies={currencies}
        currency={options.currency ?? ""}
        branches={branches}
        branch={view?.id ?? (branches.length === 1 ? branches[0].id : "")}
        money={money}
      />
    </>
  );
}
