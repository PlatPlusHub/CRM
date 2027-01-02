import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { codeLabel, Ltr, money, Section } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import type { DepartureLine } from "@/lib/crm";

/** What still stands between a booking and its departure, each line read live from the records it checks. */
export async function DepartureChecklist({ locale, checks }: { locale: string; checks: DepartureLine[] }) {
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "Bookings.checklist" }), getFormatter({ locale })]);
  // A line the reader may not see is neither done nor open: it is counted apart, as the readiness light does.
  const unseen = checks.filter((c) => c.reason_code === "not_visible").length;
  const open = checks.filter((c) => !c.is_ok).length - unseen;
  return (
    <Section id="checklist" title={t("title")}>
      {checks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <>
          <p data-testid="checklist-summary" className="text-sm text-muted-foreground">
            {[open ? t("open", { count: open }) : unseen ? null : t("ready"), unseen ? t("unseen", { count: unseen }) : null].filter(Boolean).join(" ")}
          </p>
          <ul className="flex flex-col surface">
            {checks.map((c, i) => (
              <li
                key={`${c.check_code}-${c.booking_item_id}-${c.passenger_id}-${c.currency_code}-${i}`}
                data-testid="check"
                data-ok={c.is_ok}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3 text-sm last:border-b-0"
              >
                {c.is_ok ? (
                  <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                ) : c.reason_code === "not_visible" ? (
                  <CircleHelp aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                ) : (
                  <CircleAlert aria-hidden className="size-5 shrink-0 text-amber-700 dark:text-amber-400" />
                )}
                <span className="min-w-24 font-medium">{codeLabel(t, "check", c.check_code)}</span>
                <span className="flex-1 text-muted-foreground">
                  {c.passenger_name ? <bdi className="text-foreground">{c.passenger_name}</bdi> : null}
                  {c.passenger_name ? " · " : null}
                  {c.is_ok ? t("ok") : codeLabel(t, "reason", c.reason_code)}
                </span>
                {c.reference ? (
                  <span className="text-xs text-muted-foreground">
                    <Ltr>{c.reference}</Ltr>
                  </span>
                ) : null}
                {c.amount != null && c.currency_code ? <span className="font-medium tabular-nums">{money(format, Number(c.amount), c.currency_code)}</span> : null}
                {c.relevant_on ? (
                  <span className="text-xs text-muted-foreground">
                    <Day value={c.relevant_on} format={format} />
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
