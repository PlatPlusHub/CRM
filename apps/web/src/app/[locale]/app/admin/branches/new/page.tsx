import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { BranchForm } from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { getAdminOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** A new branch (MANAGE_BRANCHES); its short name is unique in the company. */
export default function NewBranchPage({ params }: PageProps<"/[locale]/app/admin/branches/new">) {
  return (
    <Page accent="settings" width="narrow">
      <Suspense fallback={<Busy className="h-80 rounded-lg border bg-background" />}>
        <NewBranch params={params} />
      </Suspense>
    </Page>
  );
}

async function NewBranch({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getTranslations({ locale, namespace: "Crm" })]);
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  return (
    <>
      <PageHeader title={a("newBranch")} description={a("newBranchIntro")}>
        <BackLink href="/app/admin/branches">{a("branchesTitle")}</BackLink>
      </PageHeader>
      {options.mayManageBranches ? <BranchForm key={since} since={since} /> : <Empty>{crm("write.error.denied")}</Empty>}
    </>
  );
}
