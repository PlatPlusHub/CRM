import { getFormatter, getTranslations } from "next-intl/server";
import { Section } from "@/components/crm/display";
import { TripLinkForm } from "@/components/crm/trip-link";
import { zonedDay } from "@/lib/crm-params";
import { getMemberships, getStaff } from "@/lib/dal";
import { TRIP_LINK_SLOT } from "@/lib/trip-code";
import { whatsappLink } from "@/lib/whatsapp";

/** Arabic first: most customers write it. */
const LANGUAGES = ["ar", "en"] as const;
const DAY_MS = 86_400_000;

/** The booking page's part for the customer's trip link: what is working now, and making or stopping one. */
export async function TripLinkSection({ locale, bookingId, links, mayMake, customer, phone, now }: { locale: string; bookingId: string; links: { ends_at: string }[]; mayMake: boolean; customer: string; phone: string | null | undefined; now: string }) {
  const [t, format, staff, memberships] = await Promise.all([getTranslations({ locale, namespace: "Trip" }), getFormatter({ locale }), getStaff(), getMemberships()]);
  const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
  const messages = await Promise.all(
    LANGUAGES.map(async (language) => {
      const text = await getTranslations({ locale: language, namespace: "Trip" });
      return { language, label: t(`staff.language.${language}`), href: whatsappLink(phone, text("message", { name: customer, company, link: TRIP_LINK_SLOT })) };
    }),
  );
  // ends_at is the first moment after the link's last day, so the day shown is the one just before it.
  const last = links[0] ? new Date(Date.parse(links[0].ends_at) - 1) : null;
  const today = zonedDay(now);
  return (
    <Section id="trip-link" title={t("staff.title")}>
      <p className="max-w-prose text-sm text-muted-foreground" data-print="hide">{t("staff.intro")}</p>
      <TripLinkForm
        bookingId={bookingId}
        mayMake={mayMake}
        working={last ? t("staff.working", { count: links.length, day: format.dateTime(last, { dateStyle: "medium" }) }) : null}
        firstDay={today}
        lastDay={zonedDay(new Date(Date.parse(`${today}T00:00:00Z`) + 366 * DAY_MS).toISOString().slice(0, 10))}
        messages={messages.flatMap(({ href, ...message }) => (href ? [{ ...message, href }] : []))}
      />
    </Section>
  );
}
