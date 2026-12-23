import { Stamp } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { codeLabel, Empty, Ltr } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { countryName } from "@/lib/countries";
import type { getVisaBoard } from "@/lib/crm";

const COLUMNS = ["to_submit", "submitted", "issued", "expired"] as const;

/** Every visa application by its stage, as cards: the traveller, the visa, the trip and how long it has waited. */
export async function VisaBoard({ locale, rows }: { locale: string; rows: Awaited<ReturnType<typeof getVisaBoard>> }) {
  const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Agenda" }), getLabels(locale), getFormatter({ locale })]);
  if (rows.length === 0) return <Empty icon={Stamp}>{t("visa.empty")}</Empty>;
  return (
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((column) => {
        const cards = rows.filter((r) => r.board_status === column);
        return (
          <section key={column} aria-labelledby={`visa-${column}`} data-testid="visa-column" className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
            <h2 id={`visa-${column}`} className="flex items-center justify-between gap-2 px-1 text-sm font-semibold">
              {t(`visa.status.${column}`)}
              <Badge variant="secondary">{format.number(cards.length)}</Badge>
            </h2>
            {cards.length === 0 ? <p className="px-1 py-2 text-sm text-muted-foreground">{t("visa.none")}</p> : null}
            <ul className="flex flex-col gap-2">
              {cards.map((r) => (
                <li key={r.visa_application_id} data-testid="visa-card" className="flex flex-col gap-1.5 surface p-3 text-sm">
                  <bdi className="font-medium">{r.passenger_name ?? t("visa.noTraveller")}</bdi>
                  <span className="text-muted-foreground">
                    {[codeLabel(crm, "visaType", r.visa_type_code), r.destination_country_code ? countryName(locale, r.destination_country_code) : null].filter(Boolean).join(" · ")}
                  </span>
                  <Link href={`/app/bookings/${r.booking_id}`} className="w-fit font-medium underline-offset-4 hover:text-mod hover:underline">
                    <Ltr>{r.booking_reference}</Ltr>
                  </Link>
                  <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {r.travel_start_date ? (
                      <span>
                        {t("visa.travels")} <Day value={r.travel_start_date} format={format} />
                      </span>
                    ) : null}
                    {r.expires_on ? (
                      <span>
                        {t("visa.expires")} <Day value={r.expires_on} format={format} />
                      </span>
                    ) : null}
                    {r.days_waiting != null ? <span>{t("visa.waiting", { count: Number(r.days_waiting) })}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
