import { getTranslations } from "next-intl/server";
import { Ltr } from "@/components/crm/display";
import { amountInWords } from "@/lib/amount-words";
import { getCompanyLogoUrl, getCompanySettings, listBranches } from "@/lib/crm";
import { getMemberships, getStaff } from "@/lib/dal";

/** The two languages every printed document carries, whatever language the app shows. */
const LANGUAGES = ["en", "ar"] as const;

/**
 * The head of a printed quotation, invoice, receipt, statement or itinerary (feature 22): the company's logo and name, its licence
 * number, the branch and what the paper is, in English and in Arabic. On paper only: the browser prints it or saves it
 * as a PDF. Without a readable logo the name stands alone.
 */
export async function Letterhead({ kind, branchId }: { kind: "quotation" | "invoice" | "receipt" | "statement" | "itinerary"; branchId?: string | null }) {
  const [staff, memberships, settings, logo, branches, ...languages] = await Promise.all([
    getStaff(),
    getMemberships(),
    getCompanySettings(),
    getCompanyLogoUrl(),
    branchId ? listBranches() : [],
    ...LANGUAGES.map((locale) => getTranslations({ locale, namespace: "Letterhead" })),
  ]);
  const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
  const branch = branches.find((b) => b.id === branchId);
  return (
    <div data-testid="letterhead" className="hidden items-start justify-between gap-6 border-b pb-4 print:flex">
      <div className="flex min-w-0 items-center gap-4">
        {logo ? (
          // A signed link to a private file: next/image would fetch it again without the reader's right to it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="max-h-20 max-w-40 object-contain" />
        ) : null}
        <div className="flex min-w-0 flex-col gap-0.5 text-sm">
          <p dir="auto" className="text-lg font-semibold text-align-parent">
            {company}
          </p>
          {branch ? (
            <p>
              <bdi>{branch.name}</bdi>
              {branch.address ? (
                <>
                  {" · "}
                  <bdi>{branch.address}</bdi>
                </>
              ) : null}
            </p>
          ) : null}
          {branch?.primary_phone ? (
            <p>
              <Ltr>{branch.primary_phone}</Ltr>
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 text-end text-sm">
        {languages.map((t, i) => (
          <p key={LANGUAGES[i]} lang={LANGUAGES[i]} className="text-lg font-semibold">
            {t(`kind.${kind}`)}
          </p>
        ))}
        {settings.licenceNumber
          ? languages.map((t, i) => (
              <p key={LANGUAGES[i]} lang={LANGUAGES[i]}>
                {t("licence")} <Ltr>{settings.licenceNumber}</Ltr>
              </p>
            ))
          : null}
      </div>
    </div>
  );
}

/** The document's total in words in both languages, on paper only; nothing where the amount has no words (see amountInWords). */
export function TotalInWords({ amount, currency }: { amount: number; currency: string | null | undefined }) {
  const words = amountInWords(amount, currency);
  if (!words) return null;
  return (
    <div data-testid="total-in-words" className="hidden flex-col gap-1 border-t pt-3 text-sm font-medium print:flex">
      {LANGUAGES.map((language) => (
        <p key={language} lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
          {words[language]}
        </p>
      ))}
    </div>
  );
}
