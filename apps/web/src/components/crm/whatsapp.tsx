import { getTranslations } from "next-intl/server";
import { WhatsAppMenu } from "@/components/crm/whatsapp-menu";
import { getMemberships, getStaff } from "@/lib/dal";
import { whatsappLink } from "@/lib/whatsapp";

/** The saved texts (messages WhatsApp.text) and what each needs besides the sender and the company. */
type Texts = { hello: { name: string }; birthday: { name: string }; followUp: { name: string }; confirmed: { name: string; reference: string }; payment: { name: string; reference: string }; documents: { name: string; reference: string }; departure: { name: string; reference: string } };
export type WhatsAppMessage = { [K in keyof Texts]: readonly [K, Texts[K]] }[keyof Texts];

/** Arabic first: most customers write it. */
const LANGUAGES = ["ar", "en"] as const;

/**
 * WhatsApp click-to-chat (W1): each saved text in Arabic and in English, whatever language the app shows. Nothing is
 * sent by the app: WhatsApp opens on the staff member's own account and they press send. No menu without a usable number.
 */
export async function WhatsApp({ locale, phone, messages }: { locale: string; phone: string | null | undefined; messages: WhatsAppMessage[] }) {
  if (!whatsappLink(phone, "")) return null;
  const [t, staff, memberships] = await Promise.all([getTranslations({ locale, namespace: "WhatsApp" }), getStaff(), getMemberships()]);
  const company = memberships.find((m) => m.tenant_id === staff?.tenant_id)?.tenant_name ?? "";
  const groups = await Promise.all(
    LANGUAGES.map(async (language) => {
      const text = await getTranslations({ locale: language, namespace: "WhatsApp.text" });
      return {
        language,
        label: t(`language.${language}`),
        items: messages.map(([key, values]) => ({
          key,
          label: t(`template.${key}`),
          href: whatsappLink(phone, text(key, { ...values, reference: "reference" in values ? values.reference : "", sender: staff?.full_name ?? "", company })) ?? "",
        })),
      };
    }),
  );
  return <WhatsAppMenu label={t("open")} groups={groups} />;
}
