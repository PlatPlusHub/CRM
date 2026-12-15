import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { MemberForm } from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { getAdminOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** A new member (MANAGE_USERS): they exist with no sign-in until a login is made with this email. */
export default function NewMemberPage({ params }: PageProps<"/[locale]/app/admin/users/new">) {
  return (
    <Page accent="settings" width="narrow">
      <Suspense fallback={<Busy className="h-80 rounded-lg border bg-background" />}>
        <NewMember params={params} />
      </Suspense>
    </Page>
  );
}

async function NewMember({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [options, a, crm] = await Promise.all([getAdminOptions(), getTranslations({ locale, namespace: "Admin" }), getTranslations({ locale, namespace: "Crm" })]);
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  return (
    <>
      <PageHeader title={a("newMember")} description={a("newMemberIntro")}>
        <BackLink href="/app/admin/users">{a("usersTitle")}</BackLink>
      </PageHeader>
      {options.mayManageUsers ? <MemberForm key={since} since={since} /> : <Empty>{crm("write.error.denied")}</Empty>}
    </>
  );
}
